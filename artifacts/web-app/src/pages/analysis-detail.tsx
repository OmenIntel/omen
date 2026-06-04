import { useEffect } from "react";
import { useRoute, useLocation } from "wouter";
import { motion } from "framer-motion";
import { ArrowLeft, Shield, AlertTriangle, Clock, ExternalLink, RefreshCw, CheckCircle2, XCircle, Loader2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useGetAnalysis, getGetAnalysisQueryKey, useGetFortaAlerts, getGetFortaAlertsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import type { Vulnerability } from "@workspace/api-client-react";

const SEVERITY_COLORS: Record<string, string> = {
  critical: "bg-red-500/15 text-red-400 border-red-500/30",
  high: "bg-orange-500/15 text-orange-400 border-orange-500/30",
  medium: "bg-yellow-500/15 text-yellow-400 border-yellow-500/30",
  low: "bg-blue-500/15 text-blue-400 border-blue-500/30",
  info: "bg-muted/40 text-muted-foreground border-muted/60",
};

function SeverityBadge({ severity }: { severity: string }) {
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${SEVERITY_COLORS[severity] ?? SEVERITY_COLORS.info}`}>
      {severity.toUpperCase()}
    </span>
  );
}

function RiskGauge({ score }: { score: number }) {
  const angle = -135 + (score / 100) * 270;
  const color = score >= 70 ? "#ef4444" : score >= 40 ? "#f97316" : "#10b981";
  return (
    <div className="flex flex-col items-center gap-1">
      <div className="relative w-28 h-16 overflow-hidden">
        <svg viewBox="0 0 120 70" className="w-full h-full">
          <path d="M10 65 A 50 50 0 0 1 110 65" fill="none" stroke="hsl(30 8% 88%)" strokeWidth="8" strokeLinecap="round" />
          <path
            d="M10 65 A 50 50 0 0 1 110 65"
            fill="none"
            stroke={color}
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={`${(score / 100) * 157} 157`}
          />
          <circle cx="60" cy="65" r="3" fill={color} />
          <line
            x1="60" y1="65"
            x2={60 + 35 * Math.cos(((angle - 90) * Math.PI) / 180)}
            y2={65 + 35 * Math.sin(((angle - 90) * Math.PI) / 180)}
            stroke={color} strokeWidth="2.5" strokeLinecap="round"
          />
        </svg>
      </div>
      <span className="text-3xl font-bold tabular-nums" style={{ color }} data-testid="text-risk-score">{score}</span>
      <span className="text-xs text-muted-foreground">Risk Score / 100</span>
    </div>
  );
}

const container = { hidden: {}, show: { transition: { staggerChildren: 0.07 } } };
const item = { hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0, transition: { duration: 0.3 } } };

export default function AnalysisDetail() {
  const [, params] = useRoute("/analysis/:id");
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const id = params?.id ? parseInt(params.id, 10) : 0;

  const { data: analysis, isLoading } = useGetAnalysis(id, {
    query: {
      enabled: !!id,
      queryKey: getGetAnalysisQueryKey(id),
      refetchInterval: (query) => {
        const status = (query.state.data as { status?: string } | undefined)?.status;
        return status === "running" || status === "pending" ? 2000 : false;
      },
    },
  });

  const { data: fortaAlerts } = useGetFortaAlerts(
    { address: analysis?.contractAddress ?? undefined },
    {
      query: {
        enabled: !!analysis?.contractAddress,
        queryKey: getGetFortaAlertsQueryKey({ address: analysis?.contractAddress ?? undefined }),
      },
    },
  );

  const vulns = (analysis?.vulnerabilities ?? []) as Vulnerability[];

  return (
    <motion.div variants={container} initial="hidden" animate="show" className="space-y-6">
      <motion.div variants={item} className="flex items-center gap-3">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setLocation("/history")}
          className="gap-1.5 text-muted-foreground hover:text-foreground"
          data-testid="button-back"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </Button>
        <div className="h-4 w-px bg-border" />
        <h1 className="text-lg font-bold text-foreground truncate">Analysis #{id}</h1>
        {analysis && (
          <span className={`text-xs px-2 py-0.5 rounded border font-medium ${
            analysis.status === "completed" ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30" :
            analysis.status === "running" ? "bg-primary/10 text-primary border-primary/30 animate-pulse" :
            analysis.status === "failed" ? "bg-red-500/15 text-red-400 border-red-500/30" :
            "bg-muted/40 text-muted-foreground border-muted/60"
          }`} data-testid="status-analysis">
            {analysis.status}
          </span>
        )}
      </motion.div>

      {isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-48 w-full" />
        </div>
      ) : !analysis ? (
        <Card className="border-border bg-card">
          <CardContent className="py-12 flex flex-col items-center gap-2 text-muted-foreground">
            <XCircle className="w-8 h-8 opacity-40" />
            <p>Analysis not found</p>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Overview */}
          <motion.div variants={item}>
            <Card className="border-border bg-card">
              <CardContent className="p-5">
                <div className="flex flex-col sm:flex-row gap-6">
                  <div className="flex-1 space-y-3">
                    <div>
                      <p className="text-xs text-muted-foreground mb-0.5">Contract Address</p>
                      <p className="font-mono text-sm text-foreground break-all" data-testid="text-contract-address">{analysis.contractAddress}</p>
                    </div>
                    <div className="flex gap-6">
                      <div>
                        <p className="text-xs text-muted-foreground mb-0.5">Network</p>
                        <p className="text-sm text-foreground capitalize" data-testid="text-network">{analysis.network}</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground mb-0.5">Scanned</p>
                        <p className="text-sm text-foreground flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {new Date(analysis.createdAt).toLocaleString()}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground mb-0.5">Forta Alerts</p>
                        <p className="text-sm text-foreground" data-testid="text-forta-count">{analysis.fortaAlertsCount ?? 0} found</p>
                      </div>
                    </div>
                    {analysis.summary && (
                      <div className="border-l-2 border-primary pl-3">
                        <p className="text-xs text-muted-foreground mb-1">AI Summary</p>
                        <p className="text-sm text-foreground leading-relaxed" data-testid="text-summary">{analysis.summary}</p>
                      </div>
                    )}
                    {(analysis.status === "running" || analysis.status === "pending") && (
                      <div className="flex items-center gap-2 text-primary text-sm">
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Analysis in progress — Venice AI is scanning...
                      </div>
                    )}
                  </div>
                  {analysis.riskScore != null && (
                    <div className="flex items-center justify-center sm:border-l border-border sm:pl-6">
                      <RiskGauge score={analysis.riskScore} />
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Vulnerabilities */}
          {vulns.length > 0 && (
            <motion.div variants={item}>
              <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
                Vulnerabilities Found ({vulns.length})
              </h2>
              <div className="space-y-3">
                {vulns.map((v, i) => (
                  <Card key={i} className="border-border bg-card" data-testid={`card-vuln-${i}`}>
                    <CardContent className="p-4">
                      <div className="flex items-start gap-3">
                        <AlertTriangle className={`w-4 h-4 mt-0.5 shrink-0 ${
                          v.severity === "critical" ? "text-red-400" :
                          v.severity === "high" ? "text-orange-400" :
                          v.severity === "medium" ? "text-yellow-400" :
                          "text-blue-400"
                        }`} />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap mb-1.5">
                            <span className="text-sm font-semibold text-foreground">{v.title}</span>
                            <SeverityBadge severity={v.severity} />
                            {v.lineNumber != null && (
                              <span className="text-xs text-muted-foreground font-mono">Line {v.lineNumber}</span>
                            )}
                          </div>
                          <p className="text-sm text-muted-foreground mb-3">{v.description}</p>
                          <div className="border-l-2 border-primary/40 pl-3">
                            <p className="text-xs text-muted-foreground mb-0.5">Recommendation</p>
                            <p className="text-xs text-foreground">{v.recommendation}</p>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </motion.div>
          )}

          {analysis.status === "completed" && vulns.length === 0 && (
            <motion.div variants={item}>
              <Card className="border-emerald-500/20 bg-emerald-500/5">
                <CardContent className="py-8 flex flex-col items-center gap-2">
                  <CheckCircle2 className="w-8 h-8 text-emerald-400" />
                  <p className="text-sm font-medium text-emerald-400">No vulnerabilities detected</p>
                  <p className="text-xs text-muted-foreground">This contract passed AI security analysis</p>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {/* Forta Alerts */}
          {fortaAlerts && fortaAlerts.length > 0 && (
            <motion.div variants={item}>
              <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">
                Forta Network Alerts ({fortaAlerts.length})
              </h2>
              <div className="space-y-2">
                {fortaAlerts.slice(0, 5).map((alert) => (
                  <Card key={alert.alertId} className="border-border bg-card" data-testid={`card-alert-${alert.alertId}`}>
                    <CardContent className="p-3">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-sm font-medium text-foreground">{alert.name}</p>
                          {alert.description && (
                            <p className="text-xs text-muted-foreground mt-0.5">{alert.description}</p>
                          )}
                          <p className="text-xs text-muted-foreground mt-1">
                            {new Date(alert.createdAt).toLocaleString()}
                            {alert.protocol && <> · {alert.protocol}</>}
                          </p>
                        </div>
                        <SeverityBadge severity={alert.severity.toLowerCase()} />
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </motion.div>
          )}
        </>
      )}
    </motion.div>
  );
}
