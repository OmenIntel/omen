import { useState } from "react";
import { useLocation } from "wouter";
import { motion } from "framer-motion";
import { Shield, Clock, Search, ChevronRight } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useListAnalyses } from "@workspace/api-client-react";

const STATUS_COLORS: Record<string, string> = {
  completed: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
  running: "bg-primary/10 text-primary border-primary/30",
  pending: "bg-muted/40 text-muted-foreground border-muted/60",
  failed: "bg-red-500/15 text-red-400 border-red-500/30",
};

const container = { hidden: {}, show: { transition: { staggerChildren: 0.05 } } };
const item = { hidden: { opacity: 0, y: 8 }, show: { opacity: 1, y: 0, transition: { duration: 0.25 } } };

export default function History() {
  const [, setLocation] = useLocation();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [networkFilter, setNetworkFilter] = useState("all");

  const { data: analyses, isLoading } = useListAnalyses();

  const filtered = (analyses ?? []).filter((a) => {
    if (search && !a.contractAddress.toLowerCase().includes(search.toLowerCase())) return false;
    if (statusFilter !== "all" && a.status !== statusFilter) return false;
    if (networkFilter !== "all" && a.network !== networkFilter) return false;
    return true;
  });

  const networks = [...new Set((analyses ?? []).map((a) => a.network))];

  return (
    <motion.div variants={container} initial="hidden" animate="show" className="space-y-6">
      <motion.div variants={item}>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Analysis History</h1>
        <p className="text-sm text-muted-foreground mt-0.5">All past smart contract security scans</p>
      </motion.div>

      <motion.div variants={item} className="flex flex-wrap gap-2">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by address..."
            className="pl-8 font-mono text-sm bg-secondary border-input"
            data-testid="input-search"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-36 bg-secondary border-input" data-testid="select-status-filter">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="completed">Completed</SelectItem>
            <SelectItem value="running">Running</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="failed">Failed</SelectItem>
          </SelectContent>
        </Select>
        <Select value={networkFilter} onValueChange={setNetworkFilter}>
          <SelectTrigger className="w-36 bg-secondary border-input" data-testid="select-network-filter">
            <SelectValue placeholder="Network" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Networks</SelectItem>
            {networks.map((n) => (
              <SelectItem key={n} value={n}>{n}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </motion.div>

      <motion.div variants={item}>
        <Card className="border-border bg-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              {isLoading ? "Loading..." : `${filtered.length} analyses`}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="p-4 space-y-3">
                {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-16 w-full" />)}
              </div>
            ) : filtered.length === 0 ? (
              <div className="py-16 flex flex-col items-center gap-2 text-muted-foreground">
                <Shield className="w-8 h-8 opacity-30" />
                <p className="text-sm">No analyses found</p>
                <Button
                  variant="link"
                  size="sm"
                  onClick={() => setLocation("/analyze")}
                  className="text-primary mt-1"
                  data-testid="button-start-scan"
                >
                  Start a scan
                </Button>
              </div>
            ) : (
              <div className="divide-y divide-border">
                {filtered.map((a, idx) => (
                  <motion.div
                    key={a.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: idx * 0.04 }}
                    className="flex items-center justify-between px-4 py-3 hover:bg-secondary/40 cursor-pointer transition-colors group"
                    onClick={() => setLocation(`/analysis/${a.id}`)}
                    data-testid={`row-history-${a.id}`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Shield className="w-4 h-4 text-muted-foreground shrink-0" />
                      <div className="min-w-0">
                        <p className="text-sm font-mono text-foreground truncate" data-testid={`text-address-${a.id}`}>
                          {a.contractAddress.slice(0, 14)}...{a.contractAddress.slice(-8)}
                        </p>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
                          <Clock className="w-3 h-3" />
                          {new Date(a.createdAt).toLocaleDateString()}
                          <span>·</span>
                          <span className="capitalize">{a.network}</span>
                          {a.fortaAlertsCount != null && a.fortaAlertsCount > 0 && (
                            <>
                              <span>·</span>
                              <span className="text-orange-400">{a.fortaAlertsCount} alerts</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      {a.riskScore != null && (
                        <div className="text-right">
                          <span className={`text-sm font-bold tabular-nums ${
                            a.riskScore >= 70 ? "text-red-400" :
                            a.riskScore >= 40 ? "text-orange-400" : "text-emerald-400"
                          }`} data-testid={`text-score-${a.id}`}>{a.riskScore}</span>
                          <span className="text-xs text-muted-foreground">/100</span>
                        </div>
                      )}
                      <span className={`text-xs px-2 py-0.5 rounded border font-medium ${STATUS_COLORS[a.status] ?? STATUS_COLORS.pending}`} data-testid={`badge-status-${a.id}`}>
                        {a.status}
                      </span>
                      <ChevronRight className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </motion.div>
  );
}
