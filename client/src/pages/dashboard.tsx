import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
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
  ArrowRight
} from "lucide-react";
import type { Stats } from "@shared/schema";

export default function Dashboard() {
  const { data: stats, isLoading } = useQuery<Stats>({
    queryKey: ["/api/stats"],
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

  return (
    <div className="flex-1 overflow-auto p-6 md:p-8">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Hero Section */}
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
              AI-powered automation platform for LinkedIn Support Ops. Create intelligent bots 
              using natural language, validate against guardrails, and simulate runs on mock cases.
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

        {/* Stats Section */}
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
                {isLoading ? (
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

        {/* Navigation Cards */}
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

        {/* Quick Tips */}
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
                <span>Describe your automation in natural language - our AI will convert it to a structured workflow</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-purple-100 text-purple-600 text-sm font-medium dark:bg-purple-900/30 dark:text-purple-400">2</span>
                <span>Review and edit the generated workflow, then validate against guardrails</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 text-sm font-medium dark:bg-emerald-900/30 dark:text-emerald-400">3</span>
                <span>Connect to your systems and run simulations before going live</span>
              </li>
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
