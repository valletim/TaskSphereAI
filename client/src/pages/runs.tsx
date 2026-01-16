import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  ArrowLeft,
  Play,
  Activity
} from "lucide-react";
import type { RunResult } from "@shared/schema";

export default function Runs() {
  const { data: runs, isLoading } = useQuery<RunResult[]>({
    queryKey: ["/api/runs"],
  });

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
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Link href="/">
              <Button variant="ghost" size="icon" data-testid="button-back">
                <ArrowLeft className="h-5 w-5" />
              </Button>
            </Link>
            <div>
              <h1 className="text-2xl font-bold">Runs</h1>
              <p className="text-muted-foreground">View simulation execution history</p>
            </div>
          </div>
          <Link href="/runs/simulate">
            <Button data-testid="button-new-simulation">
              <Play className="h-4 w-4 mr-2" />
              New Simulation
            </Button>
          </Link>
        </div>

        {/* Run History */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-5 w-5" />
              Run History
              {runs && <Badge variant="secondary">{runs.length} runs</Badge>}
            </CardTitle>
            <CardDescription>All simulation executions</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-4">
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-16 w-full" />
                ))}
              </div>
            ) : runs && runs.length > 0 ? (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Bot</TableHead>
                      <TableHead>Executed</TableHead>
                      <TableHead>Total Cases</TableHead>
                      <TableHead>Matched</TableHead>
                      <TableHead>Actions</TableHead>
                      <TableHead>Blocked</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {runs.map((run) => (
                      <TableRow key={run.id} data-testid={`row-run-${run.id}`}>
                        <TableCell>
                          <Link href={`/bots/${run.botId}`}>
                            <span className="font-medium hover:text-primary transition-colors cursor-pointer">
                              {run.botName}
                            </span>
                          </Link>
                        </TableCell>
                        <TableCell className="text-muted-foreground text-sm">
                          {new Date(run.executedAt).toLocaleString()}
                        </TableCell>
                        <TableCell>{run.totalCases}</TableCell>
                        <TableCell>
                          <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                            {run.matchedCases}
                          </span>
                        </TableCell>
                        <TableCell>{run.actionsExecuted}</TableCell>
                        <TableCell>
                          {run.blockedActions > 0 ? (
                            <span className="text-amber-600 dark:text-amber-400">
                              {run.blockedActions}
                            </span>
                          ) : (
                            <span className="text-muted-foreground">0</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <Badge className={getStatusColor(run.status)} variant="secondary">
                            {run.status}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            ) : (
              <div className="text-center py-12">
                <Activity className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <p className="text-lg font-medium">No runs yet</p>
                <p className="text-muted-foreground mb-4">Run your first simulation to see results here</p>
                <Link href="/runs/simulate">
                  <Button>
                    <Play className="h-4 w-4 mr-2" />
                    New Simulation
                  </Button>
                </Link>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
