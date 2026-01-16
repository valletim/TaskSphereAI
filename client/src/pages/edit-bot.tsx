import { useState, useEffect } from "react";
import { useLocation, useParams } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { CaseSelectionBuilder } from "@/components/case-selection-builder";
import { 
  ArrowLeft, 
  Save,
  Loader2,
  Settings,
  FileText,
  Filter,
  Link2,
  Clock,
  History
} from "lucide-react";
import type { Bot, Workflow, Selector } from "@shared/schema";
import { CONNECTORS } from "@shared/schema";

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

export default function EditBot() {
  const { id } = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const { toast } = useToast();
  
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [workflowJson, setWorkflowJson] = useState("");
  const [selector, setSelector] = useState<Selector>(defaultSelector);
  const [selectedConnectors, setSelectedConnectors] = useState<string[]>([]);
  const [status, setStatus] = useState<Bot["status"]>("draft");
  const [expiresAt, setExpiresAt] = useState("");
  const [previewCount, setPreviewCount] = useState<number | undefined>();
  const [totalCases, setTotalCases] = useState<number | undefined>();
  const [activeTab, setActiveTab] = useState("general");

  const { data: bot, isLoading } = useQuery<Bot>({
    queryKey: [`/api/bots/${id}`],
  });

  useEffect(() => {
    if (bot) {
      setName(bot.name);
      setDescription(bot.description);
      setWorkflowJson(JSON.stringify(bot.workflow, null, 2));
      setSelector(bot.selector || defaultSelector);
      setSelectedConnectors(bot.connectors);
      setStatus(bot.status);
      setExpiresAt(bot.expiresAt ? bot.expiresAt.split("T")[0] : "");
    }
  }, [bot]);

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
    if (activeTab === "selection") {
      previewMutation.mutate(selector);
    }
  }, [selector, activeTab]);

  const saveMutation = useMutation({
    mutationFn: async (updates: Partial<Bot>) => {
      const res = await apiRequest("PUT", `/api/bots/${id}`, updates);
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: [`/api/bots/${id}`] });
      queryClient.invalidateQueries({ queryKey: ["/api/bots"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
      queryClient.invalidateQueries({ queryKey: [`/api/audit-logs?botId=${id}`] });
      toast({ 
        title: "Bot updated successfully!",
        description: `Version ${data.version}`,
      });
      navigate(`/bots/${id}`);
    },
    onError: () => {
      toast({ title: "Failed to save bot", description: "Please try again", variant: "destructive" });
    },
  });

  const handleSave = () => {
    if (!name.trim()) {
      toast({ title: "Bot name is required", variant: "destructive" });
      return;
    }

    let workflow: Workflow;
    try {
      workflow = JSON.parse(workflowJson);
    } catch {
      toast({ title: "Invalid workflow JSON", variant: "destructive" });
      return;
    }

    saveMutation.mutate({
      name,
      description,
      workflow,
      selector,
      connectors: selectedConnectors,
      status,
      expiresAt: expiresAt || undefined,
    });
  };

  const toggleConnector = (connector: string) => {
    setSelectedConnectors(prev => 
      prev.includes(connector) 
        ? prev.filter(c => c !== connector) 
        : [...prev, connector]
    );
  };

  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!bot) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-4">
        <p className="text-muted-foreground">Bot not found</p>
        <Button onClick={() => navigate("/bots")}>Back to Library</Button>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-auto p-6 md:p-8">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => navigate(`/bots/${id}`)} data-testid="button-back">
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="text-2xl font-bold">Edit Bot</h1>
              <div className="flex items-center gap-2 text-muted-foreground">
                <span>{bot.name}</span>
                <Badge variant="outline">v{bot.version}</Badge>
              </div>
            </div>
          </div>
          <Button onClick={handleSave} disabled={saveMutation.isPending} data-testid="button-save-bot">
            {saveMutation.isPending ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Save className="h-4 w-4 mr-2" />
            )}
            Save Changes
          </Button>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="general" className="flex items-center gap-1" data-testid="tab-general">
              <Settings className="h-4 w-4" />
              General
            </TabsTrigger>
            <TabsTrigger value="workflow" className="flex items-center gap-1" data-testid="tab-workflow">
              <FileText className="h-4 w-4" />
              Workflow
            </TabsTrigger>
            <TabsTrigger value="selection" className="flex items-center gap-1" data-testid="tab-selection">
              <Filter className="h-4 w-4" />
              Case Selection
            </TabsTrigger>
            <TabsTrigger value="connectors" className="flex items-center gap-1" data-testid="tab-connectors">
              <Link2 className="h-4 w-4" />
              Connectors
            </TabsTrigger>
          </TabsList>

          <TabsContent value="general" className="space-y-4 mt-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Bot Details</CardTitle>
                <CardDescription>Basic information about your bot</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Bot Name *</Label>
                  <Input
                    id="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enter bot name"
                    data-testid="input-bot-name"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Describe what this bot does..."
                    className="min-h-24"
                    data-testid="input-bot-description"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="status">Status</Label>
                    <Select value={status} onValueChange={(v) => setStatus(v as Bot["status"])}>
                      <SelectTrigger data-testid="select-status">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="draft">Draft</SelectItem>
                        <SelectItem value="active">Active</SelectItem>
                        <SelectItem value="inactive">Inactive</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="expiresAt">Expiration Date</Label>
                    <Input
                      id="expiresAt"
                      type="date"
                      value={expiresAt}
                      onChange={(e) => setExpiresAt(e.target.value)}
                      data-testid="input-expires-at"
                    />
                  </div>
                </div>

                <div className="p-4 rounded-lg bg-muted/50 space-y-2">
                  <div className="flex items-center gap-2 text-sm">
                    <History className="h-4 w-4" />
                    <span className="font-medium">Version History</span>
                  </div>
                  <div className="text-sm text-muted-foreground">
                    <p>Current version: {bot.version}</p>
                    <p>Created: {new Date(bot.createdAt).toLocaleString()}</p>
                    {bot.updatedAt && <p>Last updated: {new Date(bot.updatedAt).toLocaleString()}</p>}
                    <p>Created by: {bot.createdBy}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="workflow" className="space-y-4 mt-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Workflow Definition</CardTitle>
                <CardDescription>Edit triggers, actions, and safeguards</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <Label>Workflow JSON</Label>
                  <Textarea
                    value={workflowJson}
                    onChange={(e) => setWorkflowJson(e.target.value)}
                    className="min-h-96 font-mono text-sm"
                    data-testid="input-workflow-json"
                  />
                  <p className="text-sm text-muted-foreground">
                    Edit the workflow structure including triggers, actions, and safeguards
                  </p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="selection" className="space-y-4 mt-4">
            <CaseSelectionBuilder
              value={selector}
              onChange={setSelector}
              previewCount={previewCount}
              totalCases={totalCases}
            />
          </TabsContent>

          <TabsContent value="connectors" className="space-y-4 mt-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Connectors</CardTitle>
                <CardDescription>Select data sources for your bot (simulated)</CardDescription>
              </CardHeader>
              <CardContent>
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
                            Connected
                          </Badge>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
