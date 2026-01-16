import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { CaseSelectionBuilder } from "@/components/case-selection-builder";
import { 
  ArrowLeft, 
  ArrowRight, 
  Sparkles, 
  RefreshCw,
  Check,
  X,
  AlertTriangle,
  Info,
  Loader2,
  Zap,
  Save
} from "lucide-react";
import type { Workflow, ValidationResult, InsertBot, Selector } from "@shared/schema";
import { CONNECTORS } from "@shared/schema";

const STEPS = [
  { id: 1, title: "Intent", description: "Describe your automation" },
  { id: 2, title: "Translate", description: "Generate workflow" },
  { id: 3, title: "Validate", description: "Check guardrails" },
  { id: 4, title: "Selection", description: "Define case filters" },
  { id: 5, title: "Connect", description: "Select connectors" },
  { id: 6, title: "Save", description: "Finalize bot" },
];

const EXAMPLE_PROMPTS = [
  "When case type is Provisioning and error code is E123, attach KB KB-1001, add internal note, and close the case.",
  "If case contains keyword 'refund delay', assign to Premium queue and notify Slack channel #ops.",
  "For bug 'LoginAsAdmin failing', tag incident, attach KB KB-2210, and escalate to TSM.",
];

const defaultSelector: Selector = {
  mode: "keywords",
  keywords: { include: [], exclude: [], matchType: "contains", operator: "OR" },
  categorization: {
    productFamily: [],
    issueType: [],
    subIssueType: [],
    caseOrigin: [],
    queue: [],
    segment: [],
    region: [],
    priority: [],
    operator: "AND",
  },
  intent: { label: "", minConfidence: 0.5 },
};

export default function CreateBot() {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [currentStep, setCurrentStep] = useState(1);
  const [intent, setIntent] = useState("");
  const [workflow, setWorkflow] = useState<Workflow | null>(null);
  const [workflowJson, setWorkflowJson] = useState("");
  const [validation, setValidation] = useState<ValidationResult | null>(null);
  const [selector, setSelector] = useState<Selector>(defaultSelector);
  const [selectedConnectors, setSelectedConnectors] = useState<string[]>([]);
  const [botName, setBotName] = useState("");
  const [botDescription, setBotDescription] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [userRole, setUserRole] = useState("Lead");
  const [previewCount, setPreviewCount] = useState<number | undefined>();
  const [totalCases, setTotalCases] = useState<number | undefined>();

  const previewMutation = useMutation({
    mutationFn: async (sel: Selector) => {
      const res = await apiRequest("POST", "/api/preview-cases", { selector: sel });
      return res.json();
    },
    onSuccess: (data) => {
      setPreviewCount(data.count);
      setTotalCases(data.total);
    },
  });

  useEffect(() => {
    if (currentStep === 4) {
      previewMutation.mutate(selector);
    }
  }, [selector, currentStep]);

  const translateMutation = useMutation({
    mutationFn: async (prompt: string) => {
      const res = await apiRequest("POST", "/api/translate", { prompt });
      return res.json();
    },
    onSuccess: (data) => {
      setWorkflow(data.workflow);
      setWorkflowJson(JSON.stringify(data.workflow, null, 2));
      setCurrentStep(2);
    },
    onError: () => {
      toast({ title: "Translation failed", description: "Please try again", variant: "destructive" });
    },
  });

  const validateMutation = useMutation({
    mutationFn: async (wf: Workflow) => {
      const res = await apiRequest("POST", "/api/validate", { workflow: wf, userRole });
      return res.json();
    },
    onSuccess: (data) => {
      setValidation(data);
      setCurrentStep(3);
    },
    onError: () => {
      toast({ title: "Validation failed", description: "Please try again", variant: "destructive" });
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (bot: InsertBot) => {
      const res = await apiRequest("POST", "/api/bots", bot);
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/bots"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
      toast({ title: "Bot created successfully!" });
      navigate(`/bots/${data.id}`);
    },
    onError: () => {
      toast({ title: "Failed to save bot", description: "Please try again", variant: "destructive" });
    },
  });

  const handleGenerate = () => {
    if (!intent.trim()) {
      toast({ title: "Please describe your automation", variant: "destructive" });
      return;
    }
    translateMutation.mutate(intent);
  };

  const handleRegenerate = () => {
    translateMutation.mutate(intent);
  };

  const handleValidate = () => {
    try {
      const parsed = JSON.parse(workflowJson);
      setWorkflow(parsed);
      validateMutation.mutate(parsed);
    } catch {
      toast({ title: "Invalid JSON", description: "Please check your workflow syntax", variant: "destructive" });
    }
  };

  const handleSave = () => {
    if (!botName.trim()) {
      toast({ title: "Please enter a bot name", variant: "destructive" });
      return;
    }
    if (!workflow) {
      toast({ title: "No workflow defined", variant: "destructive" });
      return;
    }

    const bot: InsertBot = {
      name: botName,
      description: botDescription || intent,
      workflow,
      selector,
      status: "draft",
      connectors: selectedConnectors,
      createdBy: userRole,
      expiresAt: expiresAt || undefined,
    };

    saveMutation.mutate(bot);
  };

  const toggleConnector = (connector: string) => {
    setSelectedConnectors(prev => 
      prev.includes(connector) 
        ? prev.filter(c => c !== connector) 
        : [...prev, connector]
    );
  };

  const canProceed = () => {
    switch (currentStep) {
      case 1: return intent.trim().length > 0;
      case 2: return workflow !== null;
      case 3: return validation?.valid === true;
      case 4: return true;
      case 5: return true;
      case 6: return botName.trim().length > 0;
      default: return false;
    }
  };

  const progress = (currentStep / STEPS.length) * 100;

  return (
    <div className="flex-1 overflow-auto p-6 md:p-8">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate("/")} data-testid="button-back">
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold">Create Bot</h1>
            <p className="text-muted-foreground">Build your automation in 6 easy steps</p>
          </div>
        </div>

        <div className="space-y-4">
          <Progress value={progress} className="h-2" />
          <div className="flex justify-between">
            {STEPS.map((step) => (
              <div 
                key={step.id}
                className={`flex flex-col items-center gap-1 ${
                  step.id <= currentStep ? "text-foreground" : "text-muted-foreground"
                }`}
              >
                <div className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-medium ${
                  step.id < currentStep 
                    ? "bg-primary text-primary-foreground" 
                    : step.id === currentStep 
                    ? "bg-primary text-primary-foreground ring-2 ring-primary/20 ring-offset-2 ring-offset-background"
                    : "bg-muted text-muted-foreground"
                }`}>
                  {step.id < currentStep ? <Check className="h-4 w-4" /> : step.id}
                </div>
                <span className="text-xs font-medium hidden sm:block">{step.title}</span>
              </div>
            ))}
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-primary" />
              Step {currentStep}: {STEPS[currentStep - 1].title}
            </CardTitle>
            <CardDescription>{STEPS[currentStep - 1].description}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {currentStep === 1 && (
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="intent">Describe your automation</Label>
                  <Textarea
                    id="intent"
                    placeholder="Describe what you want the bot to do..."
                    value={intent}
                    onChange={(e) => setIntent(e.target.value)}
                    className="min-h-32"
                    data-testid="input-intent"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-sm text-muted-foreground">Quick examples</Label>
                  <div className="flex flex-wrap gap-2">
                    {EXAMPLE_PROMPTS.map((prompt, i) => (
                      <Button
                        key={i}
                        variant="outline"
                        size="sm"
                        className="h-auto text-left whitespace-normal py-2"
                        onClick={() => setIntent(prompt)}
                        data-testid={`button-example-${i}`}
                      >
                        {prompt.slice(0, 60)}...
                      </Button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {currentStep === 2 && (
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <Label>Generated Workflow</Label>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleRegenerate}
                    disabled={translateMutation.isPending}
                    data-testid="button-regenerate"
                  >
                    <RefreshCw className={`h-4 w-4 mr-2 ${translateMutation.isPending ? "animate-spin" : ""}`} />
                    Regenerate
                  </Button>
                </div>
                <Textarea
                  value={workflowJson}
                  onChange={(e) => setWorkflowJson(e.target.value)}
                  className="min-h-80 font-mono text-sm"
                  data-testid="input-workflow-json"
                />
                <p className="text-sm text-muted-foreground">
                  Edit the JSON above to customize the workflow
                </p>
              </div>
            )}

            {currentStep === 3 && validation && (
              <div className="space-y-4">
                <div className={`flex items-center gap-3 p-4 rounded-lg ${
                  validation.valid 
                    ? "bg-emerald-50 dark:bg-emerald-900/20" 
                    : "bg-red-50 dark:bg-red-900/20"
                }`}>
                  {validation.valid ? (
                    <>
                      <Check className="h-6 w-6 text-emerald-600 dark:text-emerald-400" />
                      <div>
                        <p className="font-medium text-emerald-700 dark:text-emerald-300">
                          Validation Passed
                        </p>
                        <p className="text-sm text-emerald-600 dark:text-emerald-400">
                          All guardrails satisfied
                        </p>
                      </div>
                    </>
                  ) : (
                    <>
                      <X className="h-6 w-6 text-red-600 dark:text-red-400" />
                      <div>
                        <p className="font-medium text-red-700 dark:text-red-300">
                          Validation Failed
                        </p>
                        <p className="text-sm text-red-600 dark:text-red-400">
                          Please fix the issues below
                        </p>
                      </div>
                    </>
                  )}
                </div>

                {validation.errors.length > 0 && (
                  <div className="space-y-3">
                    {validation.errors.map((error, i) => (
                      <div 
                        key={i}
                        className={`flex items-start gap-3 p-4 rounded-lg ${
                          error.severity === "error" 
                            ? "bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800" 
                            : "bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800"
                        }`}
                      >
                        {error.severity === "error" ? (
                          <X className="h-5 w-5 text-red-500 shrink-0 mt-0.5" />
                        ) : (
                          <AlertTriangle className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
                        )}
                        <div className="space-y-1 min-w-0">
                          <p className={`font-medium ${
                            error.severity === "error" 
                              ? "text-red-700 dark:text-red-300" 
                              : "text-amber-700 dark:text-amber-300"
                          }`}>
                            {error.message}
                          </p>
                          <p className={`text-sm ${
                            error.severity === "error"
                              ? "text-red-600 dark:text-red-400"
                              : "text-amber-600 dark:text-amber-400"
                          }`}>
                            <Info className="h-4 w-4 inline mr-1" />
                            Fix: {error.fix}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {!validation.valid && (
                  <div className="flex gap-2">
                    <Button variant="outline" onClick={() => setCurrentStep(2)} data-testid="button-edit-workflow">
                      Edit Workflow
                    </Button>
                    <Button onClick={handleValidate} disabled={validateMutation.isPending} data-testid="button-revalidate">
                      {validateMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                      Re-validate
                    </Button>
                  </div>
                )}
              </div>
            )}

            {currentStep === 4 && (
              <CaseSelectionBuilder
                value={selector}
                onChange={setSelector}
                previewCount={previewCount}
                totalCases={totalCases}
              />
            )}

            {currentStep === 5 && (
              <div className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  Select the connectors your bot will use (mock/simulated)
                </p>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  {CONNECTORS.map((connector) => (
                    <div
                      key={connector}
                      className={`flex items-center gap-3 p-4 rounded-lg border cursor-pointer transition-colors ${
                        selectedConnectors.includes(connector)
                          ? "border-primary bg-primary/5"
                          : "border-border hover:border-muted-foreground/50"
                      }`}
                      onClick={() => toggleConnector(connector)}
                      data-testid={`checkbox-connector-${connector.toLowerCase()}`}
                    >
                      <Checkbox
                        checked={selectedConnectors.includes(connector)}
                        onCheckedChange={() => toggleConnector(connector)}
                      />
                      <div>
                        <p className="font-medium">{connector}</p>
                        {selectedConnectors.includes(connector) && (
                          <Badge variant="secondary" className="mt-1">
                            Connected (Simulated)
                          </Badge>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {currentStep === 6 && (
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="botName">Bot Name *</Label>
                  <Input
                    id="botName"
                    placeholder="Enter a name for your bot"
                    value={botName}
                    onChange={(e) => setBotName(e.target.value)}
                    data-testid="input-bot-name"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="botDescription">Description</Label>
                  <Textarea
                    id="botDescription"
                    placeholder="Optional description..."
                    value={botDescription}
                    onChange={(e) => setBotDescription(e.target.value)}
                    data-testid="input-bot-description"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="expiresAt">Expiration Date (for incident bots)</Label>
                  <Input
                    id="expiresAt"
                    type="date"
                    value={expiresAt}
                    onChange={(e) => setExpiresAt(e.target.value)}
                    data-testid="input-expires-at"
                  />
                </div>

                <div className="p-4 rounded-lg bg-muted/50 space-y-2">
                  <p className="text-sm font-medium">Summary</p>
                  <div className="text-sm text-muted-foreground space-y-1">
                    <div className="flex items-center gap-2">
                      <span>Status:</span>
                      <Badge>Draft</Badge>
                    </div>
                    <div>Created by: {userRole}</div>
                    <div>Connectors: {selectedConnectors.length > 0 ? selectedConnectors.join(", ") : "None"}</div>
                    <div>Case Selection: {selector.mode} mode</div>
                    {expiresAt && <div>Expires: {new Date(expiresAt).toLocaleDateString()}</div>}
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="flex justify-between gap-4">
          <Button
            variant="outline"
            onClick={() => setCurrentStep(Math.max(1, currentStep - 1))}
            disabled={currentStep === 1}
            data-testid="button-prev-step"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Previous
          </Button>

          {currentStep === 1 && (
            <Button
              onClick={handleGenerate}
              disabled={!canProceed() || translateMutation.isPending}
              data-testid="button-generate"
            >
              {translateMutation.isPending ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Zap className="h-4 w-4 mr-2" />
              )}
              Generate Workflow
            </Button>
          )}

          {currentStep === 2 && (
            <Button
              onClick={handleValidate}
              disabled={validateMutation.isPending}
              data-testid="button-validate"
            >
              {validateMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Validate
              <ArrowRight className="h-4 w-4 ml-2" />
            </Button>
          )}

          {currentStep === 3 && validation?.valid && (
            <Button onClick={() => setCurrentStep(4)} data-testid="button-next-step">
              Continue
              <ArrowRight className="h-4 w-4 ml-2" />
            </Button>
          )}

          {currentStep === 4 && (
            <Button onClick={() => setCurrentStep(5)} data-testid="button-next-step">
              Continue
              <ArrowRight className="h-4 w-4 ml-2" />
            </Button>
          )}

          {currentStep === 5 && (
            <Button onClick={() => setCurrentStep(6)} data-testid="button-next-step">
              Continue
              <ArrowRight className="h-4 w-4 ml-2" />
            </Button>
          )}

          {currentStep === 6 && (
            <Button
              onClick={handleSave}
              disabled={!canProceed() || saveMutation.isPending}
              data-testid="button-save-bot"
            >
              {saveMutation.isPending ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Save className="h-4 w-4 mr-2" />
              )}
              Save Bot
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
