import { useLocation } from "wouter";
import { motion } from "framer-motion";
import {
  Shield, AlertTriangle, Activity, TrendingUp, ChevronRight, Clock, Zap
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell
} from "recharts";
import {
  useGetDashboardStats,
  useGetSeverityBreakdown,
  useGetRecentActivity,
} from "@workspace/api-client-react";

const SEVERITY_COLORS: Record<string, string> = {
  critical: "#ef4444",
  high: "#f97316",
  medium: "#eab308",
  low: "#3b82f6",
  info: "#6b7280",
};

function SeverityBadge({ severity }: { severity: string }) {
  const colors: Record<string, string> = {
    critical: "bg-red-500/15 text-red-400 border-red-500/30",
    high: "bg-orange-500/15 text-orange-400 border-orange-500/30",
    medium: "bg-yellow-500/15 text-yellow-400 border-yellow-500/30",
    low: "bg-blue-500/15 text-blue-400 border-blue-500/30",
    info: "bg-muted/40 text-muted-foreground border-muted/60",
    pending: "bg-muted/40 text-muted-foreground border-muted/60",
    running: "bg-primary/10 text-primary border-primary/30 animate-pulse",
    completed: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
    failed: "bg-red-500/15 text-red-400 border-red-500/30",
  };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${colors[severity] ?? colors.info}`}>
      {severity}
    </span>
  );
}

const container = { hidden: {}, show: { transition: { staggerChildren: 0.07 } } };
const item = { hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0, transition: { duration: 0.3 } } };

export default function Dashboard() {
  const [, setLocation] = useLocation();
  const { data: stats, isLoading: statsLoading } = useGetDashboardStats();
  const { data: severity, isLoading: severityLoading } = useGetSeverityBreakdown();
  const { data: recent, isLoading: recentLoading } = useGetRecentActivity();

  const statCards = [
    {
      label: "Total Analyses",
      value: stats?.totalAnalyses ?? 0,
      icon: Shield,
      color: "text-primary",
      bg: "bg-primary/10",
      testId: "stat-total-analyses",
    },
    {
      label: "Critical Vulnerabilities",
      value: stats?.criticalVulnerabilities ?? 0,
      icon: AlertTriangle,
      color: "text-red-400",
      bg: "bg-red-500/10",
      testId: "stat-critical-vulns",
    },
    {
      label: "Avg Risk Score",
      value: stats ? `${stats.averageRiskScore}/100` : "—",
      icon: TrendingUp,
      color: "text-orange-400",
      bg: "bg-orange-500/10",
      testId: "stat-avg-risk",
    },
    {
      label: "Forta Alerts",
      value: stats?.fortaAlertsMonitored ?? 0,
      icon: Activity,
      color: "text-blue-400",
      bg: "bg-blue-500/10",
      testId: "stat-forta-alerts",
    },
  ];

  return (
    <motion.div variants={container} initial="hidden" animate="show" className="space-y-6">
      <motion.div variants={item} className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Security Dashboard</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Real-time Web3 threat intelligence powered by Venice AI + Forta</p>
        </div>
        <Button
          onClick={() => setLocation("/analyze")}
          data-testid="button-new-scan"
          className="bg-primary text-primary-foreground hover:bg-primary/90 gap-2"
        >
          <Zap className="w-4 h-4" />
          New Scan
        </Button>
      </motion.div>

      {/* Stats */}
      <motion.div variants={item} className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((s) => (
          <Card key={s.label} className="border-border bg-card" data-testid={s.testId}>
            <CardContent className="p-4">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs text-muted-foreground">{s.label}</p>
                  {statsLoading ? (
                    <Skeleton className="h-7 w-16 mt-1" />
                  ) : (
                    <p className="text-2xl font-bold text-foreground mt-1">{s.value}</p>
                  )}
                </div>
                <div className={`p-2 rounded-md ${s.bg}`}>
                  <s.icon className={`w-4 h-4 ${s.color}`} />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </motion.div>

      <div className="grid lg:grid-cols-5 gap-4">
        {/* Severity Breakdown Chart */}
        <motion.div variants={item} className="lg:col-span-2">
          <Card className="border-border bg-card h-full">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Vulnerability Breakdown</CardTitle>
            </CardHeader>
            <CardContent>
              {severityLoading ? (
                <Skeleton className="h-48 w-full" />
              ) : (
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={severity} barSize={28}>
                    <XAxis dataKey="severity" tick={{ fontSize: 11, fill: "#6b7280" }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: "#6b7280" }} axisLine={false} tickLine={false} />
                    <Tooltip
                      contentStyle={{ background: "hsl(222 47% 9%)", border: "1px solid hsl(217 33% 16%)", borderRadius: 6, fontSize: 12 }}
                      cursor={{ fill: "rgba(255,255,255,0.03)" }}
                    />
                    <Bar dataKey="count" radius={[3, 3, 0, 0]}>
                      {(severity ?? []).map((entry) => (
                        <Cell key={entry.severity} fill={SEVERITY_COLORS[entry.severity] ?? "#6b7280"} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Recent Activity */}
        <motion.div variants={item} className="lg:col-span-3">
          <Card className="border-border bg-card h-full">
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-medium text-muted-foreground">Recent Analyses</CardTitle>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setLocation("/history")}
                className="text-xs text-muted-foreground hover:text-foreground gap-1 h-7 px-2"
                data-testid="button-view-history"
              >
                View all <ChevronRight className="w-3 h-3" />
              </Button>
            </CardHeader>
            <CardContent className="p-0">
              {recentLoading ? (
                <div className="p-4 space-y-3">
                  {[1, 2, 3].map((i) => <Skeleton key={i} className="h-12 w-full" />)}
                </div>
              ) : recent && recent.length > 0 ? (
                <div className="divide-y divide-border">
                  {recent.slice(0, 6).map((a) => (
                    <div
                      key={a.id}
                      className="flex items-center justify-between px-4 py-3 hover:bg-secondary/50 cursor-pointer transition-colors"
                      onClick={() => setLocation(`/analysis/${a.id}`)}
                      data-testid={`row-analysis-${a.id}`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <Shield className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                        <div className="min-w-0">
                          <p className="text-sm font-mono text-foreground truncate">
                            {a.contractAddress.slice(0, 10)}...{a.contractAddress.slice(-6)}
                          </p>
                          <p className="text-xs text-muted-foreground flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {new Date(a.createdAt).toLocaleDateString()}
                            <span className="mx-1">·</span>
                            {a.network}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {a.riskScore != null && (
                          <span className="text-xs font-mono" data-testid={`text-risk-${a.id}`}>
                            <span className={a.riskScore >= 70 ? "text-red-400" : a.riskScore >= 40 ? "text-orange-400" : "text-emerald-400"}>
                              {a.riskScore}
                            </span>
                            <span className="text-muted-foreground">/100</span>
                          </span>
                        )}
                        <SeverityBadge severity={a.status} />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                  <Shield className="w-8 h-8 mb-2 opacity-30" />
                  <p className="text-sm">No analyses yet</p>
                  <Button
                    variant="link"
                    size="sm"
                    onClick={() => setLocation("/analyze")}
                    className="mt-1 text-primary"
                    data-testid="button-start-first-scan"
                  >
                    Start your first scan
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </motion.div>
  );
}
