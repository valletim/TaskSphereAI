import { useParams, useLocation, Link } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import {
  ArrowLeft,
  Play,
  Pause,
  Settings,
  Clock,
  User,
  Shield,
  Link2,
  FileText,
  Activity
} from "lucide-react";
import type { Bot, AuditLog, RunResult } from "@shared/schema";

export default function BotDetail() {
  const { id } = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const { toast } = useToast();

  const { data: bot, isLoading: botLoading } = useQuery<Bot>({
    queryKey: [`/api/bots/${id}`],
  });

  const { data: auditLogs } = useQuery<AuditLog[]>({
    queryKey: [`/api/audit-logs?botId=${id}`],
  });

  const { data: runs } = useQuery<RunResult[]>({
    queryKey: [`/api/runs?botId=${id}`],
  });

  const updateStatusMutation = useMutation({
    mutationFn: async (status: Bot["status"]) => {
      const res = await apiRequest("PATCH", `/api/bots/${id}`, { status });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/bots/${id}`] });
      queryClient.invalidateQueries({ queryKey: ["/api/bots"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
      queryClient.invalidateQueries({ queryKey: [`/api/audit-logs?botId=${id}`] });
      toast({ title: "Bot status updated" });
    },
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case "active": return "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400";
      case "draft": return "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400";
      case "inactive": return "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-400";
      default: return "";
    }
  };

  const getRunStatusColor = (status: string) => {
    switch (status) {
      case "success": return "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400";
      case "partial": return "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400";
      case "failed": return "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400";
      default: return "";
    }
  };

  if (botLoading) {
    return (
      <div className="flex-1 overflow-auto p-6 md:p-8">
        <div className="max-w-5xl mx-auto space-y-6">
          <div className="flex items-center gap-4">
            <Skeleton className="h-10 w-10" />
            <div className="space-y-2">
              <Skeleton className="h-8 w-48" />
              <Skeleton className="h-4 w-32" />
            </div>
          </div>
          <Skeleton className="h-96 w-full" />
        </div>
      </div>
    );
  }

  if (!bot) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center">
          <p className="text-lg font-medium">Bot not found</p>
          <Link href="/bots">
            <Button variant="ghost">Back to Bot Library</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-auto p-6 md:p-8">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => navigate("/bots")} data-testid="button-back">
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <div className="flex items-center gap-3 flex-wrap">
                <h1 className="text-2xl font-bold">{bot.name}</h1>
                <Badge className={getStatusColor(bot.status)} variant="secondary">
                  {bot.status}
                </Badge>
              </div>
              <p className="text-muted-foreground">{bot.description}</p>
            </div>
          </div>
          <div className="flex gap-2">
            <Link href={`/bots/${bot.id}/edit`}>
              <Button variant="outline" data-testid="button-edit-bot">
                <Settings className="h-4 w-4 mr-2" />
                Edit
              </Button>
            </Link>
            <Link href={`/runs/simulate?botId=${bot.id}`}>
              <Button variant="outline" data-testid="button-run-simulation">
                <Play className="h-4 w-4 mr-2" />
                Run Simulation
              </Button>
            </Link>
            <Button
              variant={bot.status === "active" ? "outline" : "default"}
              onClick={() => updateStatusMutation.mutate(bot.status === "active" ? "inactive" : "active")}
              data-testid="button-toggle-status"
            >
              {bot.status === "active" ? (
                <>
                  <Pause className="h-4 w-4 mr-2" />
                  Deactivate
                </>
              ) : (
                <>
                  <Play className="h-4 w-4 mr-2" />
                  Activate
                </>
              )}
            </Button>
          </div>
        </div>

        {/* Info Cards */}
        <div className="grid gap-4 md:grid-cols-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-100 dark:bg-blue-900/30">
                  <User className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Created By</p>
                  <p className="font-medium">{bot.createdBy}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-100 dark:bg-emerald-900/30">
                  <Clock className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Created At</p>
                  <p className="font-medium">{new Date(bot.createdAt).toLocaleDateString()}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-purple-100 dark:bg-purple-900/30">
                  <Link2 className="h-5 w-5 text-purple-600 dark:text-purple-400" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Connectors</p>
                  <p className="font-medium">{bot.connectors.length || "None"}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-100 dark:bg-amber-900/30">
                  <Shield className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Rate Limit</p>
                  <p className="font-medium">{bot.workflow.safeguards.maxCasesPerRun}/run</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="workflow" className="space-y-4">
          <TabsList>
            <TabsTrigger value="workflow" className="flex items-center gap-2" data-testid="tab-workflow">
              <Settings className="h-4 w-4" />
              Workflow
            </TabsTrigger>
            <TabsTrigger value="runs" className="flex items-center gap-2" data-testid="tab-runs">
              <Activity className="h-4 w-4" />
              Recent Runs
            </TabsTrigger>
            <TabsTrigger value="audit" className="flex items-center gap-2" data-testid="tab-audit">
              <FileText className="h-4 w-4" />
              Audit Log
            </TabsTrigger>
          </TabsList>

          <TabsContent value="workflow">
            <Card>
              <CardHeader>
                <CardTitle>Workflow Definition</CardTitle>
                <CardDescription>The structured automation workflow</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  {/* Trigger */}
                  <div className="space-y-2">
                    <h3 className="font-medium flex items-center gap-2">
                      <Badge variant="secondary">Trigger</Badge>
                      Conditions
                    </h3>
                    <div className="p-4 rounded-lg bg-muted/50 font-mono text-sm">
                      <pre className="whitespace-pre-wrap">
                        {JSON.stringify(bot.workflow.trigger, null, 2)}
                      </pre>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="space-y-2">
                    <h3 className="font-medium flex items-center gap-2">
                      <Badge variant="secondary">Actions</Badge>
                      {bot.workflow.actions.length} action(s)
                    </h3>
                    <div className="space-y-2">
                      {bot.workflow.actions.map((action, i) => (
                        <div key={i} className="flex items-center gap-3 p-3 rounded-lg border bg-card">
                          <Badge>{action.type}</Badge>
                          <span className="text-muted-foreground">{action.value}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Safeguards */}
                  <div className="space-y-2">
                    <h3 className="font-medium flex items-center gap-2">
                      <Badge variant="secondary">Safeguards</Badge>
                      Guardrails
                    </h3>
                    <div className="p-4 rounded-lg bg-muted/50 font-mono text-sm">
                      <pre className="whitespace-pre-wrap">
                        {JSON.stringify(bot.workflow.safeguards, null, 2)}
                      </pre>
                    </div>
                  </div>

                  {/* Connectors */}
                  {bot.connectors.length > 0 && (
                    <div className="space-y-2">
                      <h3 className="font-medium flex items-center gap-2">
                        <Badge variant="secondary">Connectors</Badge>
                        {bot.connectors.length} connected
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {bot.connectors.map((c) => (
                          <Badge key={c} variant="outline">
                            {c} (Simulated)
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="runs">
            <Card>
              <CardHeader>
                <CardTitle>Recent Runs</CardTitle>
                <CardDescription>Simulation execution history</CardDescription>
              </CardHeader>
              <CardContent>
                {runs && runs.length > 0 ? (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Executed</TableHead>
                        <TableHead>Total Cases</TableHead>
                        <TableHead>Matched</TableHead>
                        <TableHead>Actions</TableHead>
                        <TableHead>Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {runs.map((run) => (
                        <TableRow key={run.id}>
                          <TableCell>{new Date(run.executedAt).toLocaleString()}</TableCell>
                          <TableCell>{run.totalCases}</TableCell>
                          <TableCell>{run.matchedCases}</TableCell>
                          <TableCell>{run.actionsExecuted}</TableCell>
                          <TableCell>
                            <Badge className={getRunStatusColor(run.status)} variant="secondary">
                              {run.status}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    <Activity className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>No runs yet</p>
                    <Link href={`/runs/simulate?botId=${bot.id}`}>
                      <Button variant="ghost">Run a simulation</Button>
                    </Link>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="audit">
            <Card>
              <CardHeader>
                <CardTitle>Audit Log</CardTitle>
                <CardDescription>Activity history for this bot</CardDescription>
              </CardHeader>
              <CardContent>
                {auditLogs && auditLogs.length > 0 ? (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Timestamp</TableHead>
                        <TableHead>User Role</TableHead>
                        <TableHead>Action</TableHead>
                        <TableHead>Outcome</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {auditLogs.map((log) => (
                        <TableRow key={log.id}>
                          <TableCell className="text-muted-foreground text-sm">
                            {new Date(log.timestamp).toLocaleString()}
                          </TableCell>
                          <TableCell>{log.userRole}</TableCell>
                          <TableCell>
                            <Badge variant="outline">{log.action.replace("_", " ")}</Badge>
                          </TableCell>
                          <TableCell>{log.outcome}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>No audit entries yet</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
