import { useState, useEffect } from "react";
import { useLocation, Link } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
  Check,
  X,
  AlertTriangle,
  Loader2,
  Database,
  Zap,
  Activity
} from "lucide-react";
import type { Bot, MockCase, RunResult } from "@shared/schema";

export default function RunSimulation() {
  const [location] = useLocation();
  const { toast } = useToast();
  const params = new URLSearchParams(location.split("?")[1] || "");
  const preselectedBotId = params.get("botId");

  const [selectedBotId, setSelectedBotId] = useState<string>(preselectedBotId || "");
  const [runResult, setRunResult] = useState<RunResult | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [progress, setProgress] = useState(0);

  const { data: bots, isLoading: botsLoading } = useQuery<Bot[]>({
    queryKey: ["/api/bots"],
  });

  const { data: mockCases, isLoading: casesLoading } = useQuery<MockCase[]>({
    queryKey: ["/api/mock-cases"],
  });

  const runMutation = useMutation({
    mutationFn: async (botId: string) => {
      const res = await apiRequest("POST", "/api/runs/simulate", { botId });
      return res.json();
    },
    onSuccess: (data) => {
      setRunResult(data);
      setIsRunning(false);
      setProgress(100);
      queryClient.invalidateQueries({ queryKey: ["/api/runs"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
      toast({ title: "Simulation complete!" });
    },
    onError: () => {
      setIsRunning(false);
      toast({ title: "Simulation failed", variant: "destructive" });
    },
  });

  const handleRun = () => {
    if (!selectedBotId) {
      toast({ title: "Please select a bot", variant: "destructive" });
      return;
    }
    setRunResult(null);
    setProgress(0);
    setIsRunning(true);
    runMutation.mutate(selectedBotId);
  };

  useEffect(() => {
    if (isRunning && progress < 90) {
      const timer = setTimeout(() => {
        setProgress((p) => Math.min(p + Math.random() * 20, 90));
      }, 200);
      return () => clearTimeout(timer);
    }
  }, [isRunning, progress]);

  const selectedBot = bots?.find((b) => b.id === selectedBotId);

  const getStatusColor = (status: string) => {
    switch (status) {
      case "success": return "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400";
      case "partial": return "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400";
      case "failed": return "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400";
      default: return "";
    }
  };

  return (
    <div className="flex-1 overflow-auto p-6 md:p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center gap-4">
          <Link href={preselectedBotId ? `/bots/${preselectedBotId}` : "/runs"}>
            <Button variant="ghost" size="icon" data-testid="button-back">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold">Run Simulation</h1>
            <p className="text-muted-foreground">Test your bot against mock cases</p>
          </div>
        </div>

        {/* Configuration */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Zap className="h-5 w-5 text-primary" />
              Simulation Setup
            </CardTitle>
            <CardDescription>Select a bot to run against mock case data</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-col sm:flex-row gap-4">
              <Select value={selectedBotId} onValueChange={setSelectedBotId} disabled={botsLoading}>
                <SelectTrigger className="flex-1" data-testid="select-bot">
                  <SelectValue placeholder={botsLoading ? "Loading bots..." : "Select a bot"} />
                </SelectTrigger>
                <SelectContent>
                  {bots?.map((bot) => (
                    <SelectItem key={bot.id} value={bot.id}>
                      {bot.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button
                onClick={handleRun}
                disabled={!selectedBotId || isRunning}
                className="min-w-32"
                data-testid="button-run-simulation"
              >
                {isRunning ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Running...
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4 mr-2" />
                    Run Simulation
                  </>
                )}
              </Button>
            </div>

            {selectedBot && (
              <div className="p-4 rounded-lg bg-muted/50 space-y-2">
                <p className="font-medium">{selectedBot.name}</p>
                <p className="text-sm text-muted-foreground">{selectedBot.description}</p>
                <div className="flex flex-wrap gap-2 mt-2">
                  {selectedBot.connectors.map((c) => (
                    <Badge key={c} variant="outline" className="text-xs">{c}</Badge>
                  ))}
                </div>
              </div>
            )}

            {isRunning && (
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Processing mock cases...</span>
                  <span>{Math.round(progress)}%</span>
                </div>
                <Progress value={progress} className="h-2" />
              </div>
            )}
          </CardContent>
        </Card>

        {/* Mock Cases Preview */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Database className="h-5 w-5" />
              Mock Case Dataset
              {mockCases && <Badge variant="secondary">{mockCases.length} cases</Badge>}
            </CardTitle>
            <CardDescription>Preview of cases that will be processed</CardDescription>
          </CardHeader>
          <CardContent>
            {casesLoading ? (
              <div className="space-y-2">
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-12 w-full" />
                ))}
              </div>
            ) : mockCases && mockCases.length > 0 ? (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Case ID</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Error Code</TableHead>
                      <TableHead>Product</TableHead>
                      <TableHead>Priority</TableHead>
                      <TableHead>Region</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {mockCases.slice(0, 10).map((c) => (
                      <TableRow key={c.caseId}>
                        <TableCell className="font-mono text-sm">{c.caseId}</TableCell>
                        <TableCell>{c.caseType}</TableCell>
                        <TableCell>
                          <Badge variant="outline">{c.errorCode}</Badge>
                        </TableCell>
                        <TableCell>{c.product}</TableCell>
                        <TableCell>
                          <Badge 
                            variant="secondary"
                            className={
                              c.priority === "High" 
                                ? "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400" 
                                : c.priority === "Medium"
                                ? "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400"
                                : ""
                            }
                          >
                            {c.priority}
                          </Badge>
                        </TableCell>
                        <TableCell>{c.region}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                {mockCases.length > 10 && (
                  <p className="text-sm text-muted-foreground mt-4 text-center">
                    Showing 10 of {mockCases.length} cases
                  </p>
                )}
              </div>
            ) : (
              <p className="text-muted-foreground text-center py-8">No mock cases available</p>
            )}
          </CardContent>
        </Card>

        {/* Results */}
        {runResult && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="h-5 w-5" />
                Simulation Results
                <Badge className={getStatusColor(runResult.status)} variant="secondary">
                  {runResult.status}
                </Badge>
              </CardTitle>
              <CardDescription>
                Executed at {new Date(runResult.executedAt).toLocaleString()}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Summary Stats */}
              <div className="grid gap-4 sm:grid-cols-5">
                <div className="p-4 rounded-lg bg-muted/50 text-center">
                  <p className="text-3xl font-bold">{runResult.totalScanned || runResult.totalCases}</p>
                  <p className="text-sm text-muted-foreground">Total Scanned</p>
                </div>
                <div className="p-4 rounded-lg bg-purple-50 dark:bg-purple-900/20 text-center">
                  <p className="text-3xl font-bold text-purple-600 dark:text-purple-400">
                    {runResult.totalMatched || runResult.totalCases}
                  </p>
                  <p className="text-sm text-muted-foreground">Selected by Filters</p>
                </div>
                <div className="p-4 rounded-lg bg-emerald-50 dark:bg-emerald-900/20 text-center">
                  <p className="text-3xl font-bold text-emerald-600 dark:text-emerald-400">
                    {runResult.matchedCases}
                  </p>
                  <p className="text-sm text-muted-foreground">Trigger Matched</p>
                </div>
                <div className="p-4 rounded-lg bg-blue-50 dark:bg-blue-900/20 text-center">
                  <p className="text-3xl font-bold text-blue-600 dark:text-blue-400">
                    {runResult.actionsExecuted}
                  </p>
                  <p className="text-sm text-muted-foreground">Actions Executed</p>
                </div>
                <div className="p-4 rounded-lg bg-amber-50 dark:bg-amber-900/20 text-center">
                  <p className="text-3xl font-bold text-amber-600 dark:text-amber-400">
                    {runResult.blockedActions}
                  </p>
                  <p className="text-sm text-muted-foreground">Blocked</p>
                </div>
              </div>

              {/* Detail Table */}
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Case ID</TableHead>
                      <TableHead>Matched</TableHead>
                      <TableHead>Matched Rules</TableHead>
                      <TableHead>Actions Applied</TableHead>
                      <TableHead>Blocked</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {runResult.details.slice(0, 15).map((detail) => (
                      <TableRow key={detail.caseId}>
                        <TableCell className="font-mono text-sm">{detail.caseId}</TableCell>
                        <TableCell>
                          {detail.matched ? (
                            <Check className="h-5 w-5 text-emerald-500" />
                          ) : (
                            <X className="h-5 w-5 text-muted-foreground" />
                          )}
                        </TableCell>
                        <TableCell>
                          {detail.matchedRules && detail.matchedRules.length > 0 ? (
                            <div className="flex flex-wrap gap-1">
                              {detail.matchedRules.map((r, i) => (
                                <Badge key={i} variant="outline" className="text-xs">{r}</Badge>
                              ))}
                            </div>
                          ) : (
                            <span className="text-muted-foreground">-</span>
                          )}
                        </TableCell>
                        <TableCell>
                          {detail.actionsApplied.length > 0 ? (
                            <div className="flex flex-wrap gap-1">
                              {detail.actionsApplied.map((a, i) => (
                                <Badge key={i} variant="secondary" className="text-xs">{a}</Badge>
                              ))}
                            </div>
                          ) : (
                            <span className="text-muted-foreground">-</span>
                          )}
                        </TableCell>
                        <TableCell>
                          {detail.blocked && detail.blocked.length > 0 ? (
                            <div className="flex flex-wrap gap-1">
                              {detail.blocked.map((b, i) => (
                                <Badge key={i} variant="destructive" className="text-xs">
                                  <AlertTriangle className="h-3 w-3 mr-1" />
                                  {b}
                                </Badge>
                              ))}
                            </div>
                          ) : (
                            <span className="text-muted-foreground">-</span>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                {runResult.details.length > 15 && (
                  <p className="text-sm text-muted-foreground mt-4 text-center">
                    Showing 15 of {runResult.details.length} case results
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
