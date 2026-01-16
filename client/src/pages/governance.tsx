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
  Shield,
  FileText,
  Bot,
  Play,
  Pause,
  Trash2,
  Edit,
  PlusCircle
} from "lucide-react";
import type { AuditLog } from "@shared/schema";

const ACTION_ICONS: Record<string, typeof Bot> = {
  bot_created: PlusCircle,
  bot_edited: Edit,
  bot_activated: Play,
  bot_deactivated: Pause,
  bot_deleted: Trash2,
  run_executed: Play,
};

const ACTION_COLORS: Record<string, string> = {
  bot_created: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
  bot_edited: "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400",
  bot_activated: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400",
  bot_deactivated: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
  bot_deleted: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
  run_executed: "bg-cyan-100 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-400",
};

export default function Governance() {
  const { data: auditLogs, isLoading } = useQuery<AuditLog[]>({
    queryKey: ["/api/audit-logs"],
  });

  return (
    <div className="flex-1 overflow-auto p-6 md:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center gap-4">
          <Link href="/">
            <Button variant="ghost" size="icon" data-testid="button-back">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold">Governance</h1>
            <p className="text-muted-foreground">Audit logs and compliance monitoring</p>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-purple-600">
                  <Shield className="h-6 w-6 text-white" />
                </div>
                <div>
                  <p className="text-2xl font-bold">
                    {auditLogs?.length ?? 0}
                  </p>
                  <p className="text-sm text-muted-foreground">Total Audit Entries</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600">
                  <Bot className="h-6 w-6 text-white" />
                </div>
                <div>
                  <p className="text-2xl font-bold">
                    {auditLogs?.filter(l => l.action === "bot_created").length ?? 0}
                  </p>
                  <p className="text-sm text-muted-foreground">Bots Created</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-gradient-to-br from-cyan-500 to-blue-600">
                  <Play className="h-6 w-6 text-white" />
                </div>
                <div>
                  <p className="text-2xl font-bold">
                    {auditLogs?.filter(l => l.action === "run_executed").length ?? 0}
                  </p>
                  <p className="text-sm text-muted-foreground">Runs Executed</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Audit Log Table */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Audit Log
              {auditLogs && <Badge variant="secondary">{auditLogs.length} entries</Badge>}
            </CardTitle>
            <CardDescription>Complete activity history</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-4">
                {[1, 2, 3, 4, 5].map((i) => (
                  <Skeleton key={i} className="h-16 w-full" />
                ))}
              </div>
            ) : auditLogs && auditLogs.length > 0 ? (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Timestamp</TableHead>
                      <TableHead>User Role</TableHead>
                      <TableHead>Action</TableHead>
                      <TableHead>Bot</TableHead>
                      <TableHead>Outcome</TableHead>
                      <TableHead className="hidden md:table-cell">Details</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {auditLogs.map((log) => {
                      const Icon = ACTION_ICONS[log.action] || FileText;
                      return (
                        <TableRow key={log.id} data-testid={`row-audit-${log.id}`}>
                          <TableCell className="text-muted-foreground text-sm whitespace-nowrap">
                            {new Date(log.timestamp).toLocaleString()}
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">{log.userRole}</Badge>
                          </TableCell>
                          <TableCell>
                            <Badge 
                              className={`${ACTION_COLORS[log.action] || ""} flex items-center gap-1 w-fit`}
                              variant="secondary"
                            >
                              <Icon className="h-3 w-3" />
                              {log.action.replace(/_/g, " ")}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {log.botName ? (
                              <Link href={`/bots/${log.botId}`}>
                                <span className="hover:text-primary transition-colors cursor-pointer font-medium">
                                  {log.botName}
                                </span>
                              </Link>
                            ) : (
                              <span className="text-muted-foreground">-</span>
                            )}
                          </TableCell>
                          <TableCell>
                            <span className={
                              log.outcome.toLowerCase().includes("success") 
                                ? "text-emerald-600 dark:text-emerald-400" 
                                : log.outcome.toLowerCase().includes("fail")
                                ? "text-red-600 dark:text-red-400"
                                : ""
                            }>
                              {log.outcome}
                            </span>
                          </TableCell>
                          <TableCell className="hidden md:table-cell text-muted-foreground text-sm max-w-xs truncate">
                            {log.details || "-"}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            ) : (
              <div className="text-center py-12">
                <FileText className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <p className="text-lg font-medium">No audit entries yet</p>
                <p className="text-muted-foreground">Activity will appear here as you use the platform</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
