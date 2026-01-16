import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  Bot, 
  Library, 
  Play, 
  Shield, 
  Plus,
  Zap,
  CheckCircle2,
  TrendingUp,
  ArrowRight,
  Bug,
  Layers,
  AlertTriangle,
  Clock,
  TrendingDown,
  Calendar,
  UserPlus,
  MessageCircle,
  Beaker
} from "lucide-react";
import type { Stats, BotTemplate } from "@shared/schema";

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

const ROLE_COLORS: Record<string, string> = {
  Support: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
  Sales: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400",
  CSM: "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400",
  SDR: "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400",
};

export default function Dashboard() {
  const { data: stats, isLoading: statsLoading } = useQuery<Stats>({
    queryKey: ["/api/stats"],
  });

  const { data: templates = [], isLoading: templatesLoading } = useQuery<BotTemplate[]>({
    queryKey: ["/api/templates"],
  });

  const navCards = [
    {
      title: "Create Bot",
      description: "Build a new automation bot using natural language",
      icon: Plus,
      href: "/create-bot",
      gradient: "from-blue-500 to-purple-600",
    },
    {
      title: "Bot Library",
      description: "Manage and configure your existing bots",
      icon: Library,
      href: "/bots",
      gradient: "from-emerald-500 to-teal-600",
    },
    {
      title: "Runs",
      description: "View execution history and simulation results",
      icon: Play,
      href: "/runs",
      gradient: "from-orange-500 to-amber-600",
    },
    {
      title: "Governance",
      description: "Audit logs and compliance monitoring",
      icon: Shield,
      href: "/governance",
      gradient: "from-rose-500 to-pink-600",
    },
  ];

  const statCards = [
    {
      title: "Bots Created",
      value: stats?.botsCreated ?? 0,
      icon: Bot,
      color: "text-blue-500",
    },
    {
      title: "Active Bots",
      value: stats?.activeBots ?? 0,
      icon: Zap,
      color: "text-emerald-500",
    },
    {
      title: "Runs Today",
      value: stats?.runsToday ?? 0,
      icon: Play,
      color: "text-orange-500",
    },
    {
      title: "Success Rate",
      value: `${stats?.successRate ?? 0}%`,
      icon: TrendingUp,
      color: "text-purple-500",
    },
  ];

  const groupedTemplates = templates.reduce((acc, template) => {
    if (!acc[template.role]) {
      acc[template.role] = [];
    }
    acc[template.role].push(template);
    return acc;
  }, {} as Record<string, BotTemplate[]>);

  return (
    <div className="flex-1 overflow-auto p-6 md:p-8">
      <div className="max-w-7xl mx-auto space-y-8">
        <div className="flex items-center gap-3 p-3 rounded-lg bg-amber-50 border border-amber-200 dark:bg-amber-900/20 dark:border-amber-800">
          <Beaker className="h-5 w-5 text-amber-600 dark:text-amber-400 shrink-0" />
          <div className="flex-1">
            <p className="text-sm font-medium text-amber-700 dark:text-amber-300">
              Prototype Mode - Using Mock Data
            </p>
            <p className="text-xs text-amber-600 dark:text-amber-400">
              This hackathon demo uses simulated datasets for Cases (30), Opportunities (35), Leads (40), and Accounts (30).
            </p>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-lg bg-gradient-to-br from-blue-600 via-purple-600 to-indigo-700 p-8 md:p-12">
          <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmYiIGZpbGwtb3BhY2l0eT0iMC4wNSI+PGNpcmNsZSBjeD0iMzAiIGN5PSIzMCIgcj0iMiIvPjwvZz48L2c+PC9zdmc+')] opacity-50" />
          <div className="relative z-10">
            <div className="flex items-center gap-3 mb-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-white/20 backdrop-blur-sm">
                <Zap className="h-6 w-6 text-white" />
              </div>
              <h1 className="text-3xl md:text-4xl font-bold text-white">
                AutoFlow AI
              </h1>
            </div>
            <p className="text-xl md:text-2xl text-white/90 font-medium mb-2">
              Build, Deploy, and Fix in Minutes. Not Weeks.
            </p>
            <p className="text-white/70 max-w-2xl">
              AI-powered automation platform for LinkedIn multi-role operations. Create intelligent bots 
              for Support, Sales, CSM, and SDR teams using natural language.
            </p>
            <div className="mt-6">
              <Link href="/create-bot">
                <Button size="lg" className="bg-white text-blue-600 hover:bg-white/90" data-testid="button-create-bot-hero">
                  <Plus className="h-5 w-5 mr-2" />
                  Create Your First Bot
                  <ArrowRight className="h-5 w-5 ml-2" />
                </Button>
              </Link>
            </div>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {statCards.map((stat) => (
            <Card key={stat.title} className="hover-elevate">
              <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {stat.title}
                </CardTitle>
                <stat.icon className={`h-5 w-5 ${stat.color}`} />
              </CardHeader>
              <CardContent>
                {statsLoading ? (
                  <Skeleton className="h-8 w-20" />
                ) : (
                  <div className="text-3xl font-bold" data-testid={`text-stat-${stat.title.toLowerCase().replace(/\s/g, '-')}`}>
                    {stat.value}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {navCards.map((card) => (
            <Link key={card.title} href={card.href}>
              <Card className="group cursor-pointer transition-all hover-elevate h-full" data-testid={`card-nav-${card.title.toLowerCase().replace(/\s/g, '-')}`}>
                <CardHeader className="flex flex-row items-start gap-4">
                  <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br ${card.gradient}`}>
                    <card.icon className="h-6 w-6 text-white" />
                  </div>
                  <div className="space-y-1 flex-1 min-w-0">
                    <CardTitle className="flex items-center gap-2">
                      {card.title}
                      <ArrowRight className="h-4 w-4 opacity-0 -translate-x-2 transition-all group-hover:opacity-100 group-hover:translate-x-0" />
                    </CardTitle>
                    <CardDescription>{card.description}</CardDescription>
                  </div>
                </CardHeader>
              </Card>
            </Link>
          ))}
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Zap className="h-5 w-5 text-primary" />
              Quick Start Templates
            </CardTitle>
            <CardDescription>
              Pre-built automation templates organized by role. Click to start with a template.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {templatesLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {[1, 2, 3, 4].map((i) => (
                  <Skeleton key={i} className="h-32" />
                ))}
              </div>
            ) : (
              Object.entries(groupedTemplates).map(([role, roleTemplates]) => (
                <div key={role} className="space-y-3">
                  <div className="flex items-center gap-2">
                    <Badge className={ROLE_COLORS[role]}>{role}</Badge>
                    <span className="text-sm text-muted-foreground">({roleTemplates.length} templates)</span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                    {roleTemplates.map((template) => {
                      const Icon = (template.icon && TEMPLATE_ICONS[template.icon]) || Zap;
                      return (
                        <Link key={template.id} href="/create-bot">
                          <Card className="h-full cursor-pointer hover-elevate" data-testid={`template-tile-${template.id}`}>
                            <CardContent className="p-4">
                              <div className="flex items-start gap-3">
                                <div className="p-2 rounded-md bg-muted shrink-0">
                                  <Icon className="h-4 w-4" />
                                </div>
                                <div className="min-w-0">
                                  <p className="font-medium text-sm">{template.name}</p>
                                  <p className="text-xs text-muted-foreground line-clamp-2 mt-1">{template.description}</p>
                                  <Badge variant="outline" className="mt-2 text-xs">{template.objectType}</Badge>
                                </div>
                              </div>
                            </CardContent>
                          </Card>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-emerald-500" />
              Quick Start Tips
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-3 text-muted-foreground">
              <li className="flex items-start gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-100 text-blue-600 text-sm font-medium dark:bg-blue-900/30 dark:text-blue-400">1</span>
                <span>Select your role and object type, then describe your automation in natural language</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-purple-100 text-purple-600 text-sm font-medium dark:bg-purple-900/30 dark:text-purple-400">2</span>
                <span>Review and edit the generated workflow, then validate against guardrails</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 text-sm font-medium dark:bg-emerald-900/30 dark:text-emerald-400">3</span>
                <span>Define record selection criteria and run simulations before going live</span>
              </li>
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
