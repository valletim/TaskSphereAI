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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { RecordSelectionBuilder } from "@/components/record-selection-builder";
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
  Save,
  Bug,
  Layers,
  TrendingDown,
  Calendar,
  Clock,
  UserPlus,
  MessageCircle
} from "lucide-react";
import type { Workflow, ValidationResult, InsertBot, Selector, ObjectType, BotTemplate, Role } from "@shared/schema";
import { CONNECTORS, ROLES, OBJECT_TYPES } from "@shared/schema";

const STEPS = [
  { id: 1, title: "Scope", description: "Choose role & object type" },
  { id: 2, title: "Intent", description: "Describe your automation" },
  { id: 3, title: "Translate", description: "Generate workflow" },
  { id: 4, title: "Validate", description: "Check guardrails" },
  { id: 5, title: "Selection", description: "Define record filters" },
  { id: 6, title: "Connect", description: "Select connectors" },
  { id: 7, title: "Save", description: "Finalize bot" },
];

const ROLE_OBJECT_MAP: Record<string, ObjectType[]> = {
  Support: ["Case"],
  Sales: ["Opportunity", "Lead"],
  CSM: ["Account", "Opportunity"],
  SDR: ["Lead"],
};

const getExamplePrompts = (objectType: ObjectType): string[] => {
  switch (objectType) {
    case "Case":
      return [
        "When case type is Provisioning and error code is E123, attach KB KB-1001, add internal note, and close the case.",
        "If case contains keyword 'refund delay', assign to Premium queue and notify Slack channel #ops.",
        "For bug 'LoginAsAdmin failing', tag incident, attach KB KB-2210, and escalate to TSM.",
      ];
    case "Opportunity":
      return [
        "When opportunity is at risk and no activity in 14 days, create follow-up task and notify #sales-alerts.",
        "For opportunities in Negotiation stage with high risk flag, send reminder email to owner.",
        "If renewal date is within 30 days and stage is not Closed Won, escalate to manager.",
      ];
    case "Lead":
      return [
        "When new lead is created, send welcome email and create follow-up task for next day.",
        "If lead has not been contacted in 48 hours, send reminder and update status to Nurturing.",
        "For leads from Webinar source, assign to SDR queue and schedule intro call.",
      ];
    case "Account":
      return [
        "When health score drops below 40, flag as at-risk and notify CSM team.",
        "For accounts approaching renewal, schedule QBR and send pre-renewal email.",
        "If account tier is Enterprise and no activity in 30 days, create urgent follow-up task.",
      ];
    default:
      return [];
  }
};

const defaultSelector: Selector = {
  mode: "keywords",
  keywords: { include: [], exclude: [], matchType: "contains", operator: "OR" },
  categorization: { operator: "AND" },
  intent: { label: "", minConfidence: 0.5 },
};

const TEMPLATE_ICONS: Record<string, any> = {
  Bug: Bug,
  Layers: Layers,
  AlertTriangle: AlertTriangle,
  Clock: Clock,
  TrendingDown: TrendingDown,
  Calendar: Calendar,
  UserPlus: UserPlus,
  MessageCircle: MessageCircle,
};

export default function CreateBot() {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [currentStep, setCurrentStep] = useState(1);
  const [selectedRole, setSelectedRole] = useState<Role>("Support");
  const [selectedObjectType, setSelectedObjectType] = useState<ObjectType>("Case");
  const [selectedTemplate, setSelectedTemplate] = useState<BotTemplate | null>(null);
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
  const [totalRecords, setTotalRecords] = useState<number | undefined>();

  const { data: templates = [] } = useQuery<BotTemplate[]>({
    queryKey: ["/api/templates"],
  });

  const filteredTemplates = templates.filter(t => t.role === selectedRole);

  const previewMutation = useMutation({
    mutationFn: async (sel: Selector) => {
      const res = await apiRequest("POST", "/api/preview-cases", { selector: sel, objectType: selectedObjectType });
      return res.json();
    },
    onSuccess: (data) => {
      setPreviewCount(data.count);
      setTotalRecords(data.total);
    },
  });

  useEffect(() => {
    if (currentStep === 5) {
      previewMutation.mutate(selector);
    }
  }, [selector, currentStep]);

  useEffect(() => {
    const validObjects = ROLE_OBJECT_MAP[selectedRole] || ["Case"];
    if (!validObjects.includes(selectedObjectType)) {
      setSelectedObjectType(validObjects[0]);
    }
    setSelectedTemplate(null);
  }, [selectedRole]);

  const translateMutation = useMutation({
    mutationFn: async (prompt: string) => {
      const res = await apiRequest("POST", "/api/translate", { prompt, objectType: selectedObjectType });
      return res.json();
    },
    onSuccess: (data) => {
      setWorkflow(data.workflow);
      setWorkflowJson(JSON.stringify(data.workflow, null, 2));
      setCurrentStep(3);
    },
    onError: () => {
      toast({ title: "Translation failed", description: "Please try again", variant: "destructive" });
    },
  });

  const validateMutation = useMutation({
    mutationFn: async (wf: Workflow) => {
      const res = await apiRequest("POST", "/api/validate", { workflow: wf, userRole, objectType: selectedObjectType });
      return res.json();
    },
    onSuccess: (data) => {
      setValidation(data);
      setCurrentStep(4);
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
      scope: { role: selectedRole, objectType: selectedObjectType },
      workflow,
      selector,
      status: "draft",
      connectors: selectedConnectors,
      createdBy: userRole,
      expiresAt: expiresAt || undefined,
    };

    saveMutation.mutate(bot);
  };

  const handleTemplateSelect = (template: BotTemplate) => {
    setSelectedTemplate(template);
    setSelectedObjectType(template.objectType);
    setBotName(template.name);
    setBotDescription(template.description);
    if (template.defaultWorkflow) {
      setWorkflow(template.defaultWorkflow);
      setWorkflowJson(JSON.stringify(template.defaultWorkflow, null, 2));
    }
    if (template.defaultSelector) {
      setSelector({ ...defaultSelector, ...template.defaultSelector });
    }
    setIntent(template.description);
    setCurrentStep(2);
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
      case 1: return selectedRole && selectedObjectType;
      case 2: return intent.trim().length > 0;
      case 3: return workflow !== null;
      case 4: return validation?.valid === true;
      case 5: return true;
      case 6: return true;
      case 7: return botName.trim().length > 0;
      default: return false;
    }
  };

  const progress = (currentStep / STEPS.length) * 100;
  const examplePrompts = getExamplePrompts(selectedObjectType);
  const availableObjectTypes = ROLE_OBJECT_MAP[selectedRole] || ["Case"];

  return (
    <div className="flex-1 overflow-auto p-6 md:p-8">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate("/")} data-testid="button-back">
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold">Create Bot</h1>
            <p className="text-muted-foreground">Build your automation in {STEPS.length} easy steps</p>
          </div>
        </div>

        <div className="space-y-4">
          <Progress value={progress} className="h-2" />
          <div className="flex justify-between overflow-x-auto pb-2">
            {STEPS.map((step) => (
              <div 
                key={step.id}
                className={`flex flex-col items-center gap-1 min-w-[60px] ${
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
              <div className="space-y-6">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Your Role</Label>
                    <Select value={selectedRole} onValueChange={(v) => setSelectedRole(v as Role)}>
                      <SelectTrigger data-testid="select-role">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {ROLES.map((role) => (
                          <SelectItem key={role} value={role}>{role}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Object Type</Label>
                    <Select value={selectedObjectType} onValueChange={(v) => setSelectedObjectType(v as ObjectType)}>
                      <SelectTrigger data-testid="select-object-type">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {availableObjectTypes.map((type) => (
                          <SelectItem key={type} value={type}>{type}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {filteredTemplates.length > 0 && (
                  <div className="space-y-3">
                    <Label>Quick Start Templates</Label>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {filteredTemplates.map((template) => {
                        const Icon = (template.icon && TEMPLATE_ICONS[template.icon]) || Sparkles;
                        return (
                          <div
                            key={template.id}
                            className={`p-4 rounded-lg border cursor-pointer transition-colors ${
                              selectedTemplate?.id === template.id
                                ? "border-primary bg-primary/5"
                                : "border-border hover:border-muted-foreground/50"
                            }`}
                            onClick={() => handleTemplateSelect(template)}
                            data-testid={`template-${template.id}`}
                          >
                            <div className="flex items-start gap-3">
                              <div className="p-2 rounded-md bg-muted">
                                <Icon className="h-5 w-5" />
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="font-medium">{template.name}</p>
                                <p className="text-sm text-muted-foreground line-clamp-2">{template.description}</p>
                                <Badge variant="outline" className="mt-2">{template.objectType}</Badge>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                <p className="text-sm text-muted-foreground">
                  Select a template to get started quickly, or continue to describe your automation from scratch.
                </p>
              </div>
            )}

            {currentStep === 2 && (
              <div className="space-y-4">
                <div className="flex items-center gap-2 flex-wrap">
                  <Badge variant="secondary">{selectedRole}</Badge>
                  <Badge variant="outline">{selectedObjectType}</Badge>
                  {selectedTemplate && (
                    <Badge>Using template: {selectedTemplate.name}</Badge>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="intent">Describe your automation</Label>
                  <Textarea
                    id="intent"
                    placeholder={`Describe what you want the bot to do for ${selectedObjectType}s...`}
                    value={intent}
                    onChange={(e) => setIntent(e.target.value)}
                    className="min-h-32"
                    data-testid="input-intent"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-sm text-muted-foreground">Quick examples for {selectedObjectType}</Label>
                  <div className="flex flex-wrap gap-2">
                    {examplePrompts.map((prompt, i) => (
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

            {currentStep === 3 && (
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

            {currentStep === 4 && validation && (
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
                    <Button variant="outline" onClick={() => setCurrentStep(3)} data-testid="button-edit-workflow">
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

            {currentStep === 5 && (
              <RecordSelectionBuilder
                value={selector}
                onChange={setSelector}
                objectType={selectedObjectType}
                previewCount={previewCount}
                totalRecords={totalRecords}
              />
            )}

            {currentStep === 6 && (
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

            {currentStep === 7 && (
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
                    <div className="flex items-center gap-2">
                      <span>Scope:</span>
                      <Badge variant="secondary">{selectedRole}</Badge>
                      <Badge variant="outline">{selectedObjectType}</Badge>
                    </div>
                    <div>Created by: {userRole}</div>
                    <div>Connectors: {selectedConnectors.length > 0 ? selectedConnectors.join(", ") : "None"}</div>
                    <div>Record Selection: {selector.mode} mode</div>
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
              onClick={() => setCurrentStep(2)}
              disabled={!canProceed()}
              data-testid="button-next-step"
            >
              Continue
              <ArrowRight className="h-4 w-4 ml-2" />
            </Button>
          )}

          {currentStep === 2 && (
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

          {currentStep === 3 && (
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

          {currentStep === 4 && validation?.valid && (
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
            <Button onClick={() => setCurrentStep(7)} data-testid="button-next-step">
              Continue
              <ArrowRight className="h-4 w-4 ml-2" />
            </Button>
          )}

          {currentStep === 7 && (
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
