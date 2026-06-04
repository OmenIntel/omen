import { useState } from "react";
import { motion } from "framer-motion";
import { RefreshCw, AlertTriangle, ExternalLink, Activity } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useGetFortaAlerts, getGetFortaAlertsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";

const SEVERITY_COLORS: Record<string, string> = {
  critical: "bg-red-500/15 text-red-400 border-red-500/30",
  high: "bg-orange-500/15 text-orange-400 border-orange-500/30",
  medium: "bg-yellow-500/15 text-yellow-400 border-yellow-500/30",
  low: "bg-blue-500/15 text-blue-400 border-blue-500/30",
  info: "bg-muted/40 text-muted-foreground border-muted/60",
};

const container = { hidden: {}, show: { transition: { staggerChildren: 0.05 } } };
const item = { hidden: { opacity: 0, y: 8 }, show: { opacity: 1, y: 0, transition: { duration: 0.25 } } };

export default function Alerts() {
  const [address, setAddress] = useState("");
  const [filterAddress, setFilterAddress] = useState("");
  const queryClient = useQueryClient();

  const params = filterAddress ? { address: filterAddress, limit: 50 } : { limit: 50 };
  const { data: alerts, isLoading, refetch } = useGetFortaAlerts(params, {
    query: { queryKey: getGetFortaAlertsQueryKey(params), refetchInterval: 30000 },
  });

  const handleFilter = () => setFilterAddress(address.trim());
  const handleClear = () => { setAddress(""); setFilterAddress(""); };
  const handleRefresh = () => {
    queryClient.invalidateQueries({ queryKey: getGetFortaAlertsQueryKey(params) });
    refetch();
  };

  return (
    <motion.div variants={container} initial="hidden" animate="show" className="space-y-6">
      <motion.div variants={item} className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Forta Network Alerts</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Live threat intelligence from the Forta Network</p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={handleRefresh}
          className="gap-1.5 border-border text-muted-foreground hover:text-foreground"
          data-testid="button-refresh-alerts"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Refresh
        </Button>
      </motion.div>

      <motion.div variants={item} className="flex gap-2">
        <Input
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          placeholder="Filter by contract address 0x..."
          className="font-mono text-sm bg-secondary border-input max-w-md"
          data-testid="input-filter-address"
          onKeyDown={(e) => e.key === "Enter" && handleFilter()}
        />
        <Button
          onClick={handleFilter}
          className="bg-primary text-primary-foreground hover:bg-primary/90"
          data-testid="button-filter-alerts"
        >
          Filter
        </Button>
        {filterAddress && (
          <Button variant="ghost" onClick={handleClear} className="text-muted-foreground" data-testid="button-clear-filter">
            Clear
          </Button>
        )}
      </motion.div>

      <motion.div variants={item}>
        <Card className="border-border bg-card">
          <CardHeader className="pb-2 flex flex-row items-center justify-between">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Activity className="w-4 h-4" />
              {isLoading ? "Loading alerts..." : `${alerts?.length ?? 0} alerts`}
              {!isLoading && (
                <span className="inline-flex w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {isLoading ? (
              <div className="p-4 space-y-3">
                {[1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-16 w-full" />)}
              </div>
            ) : !alerts || alerts.length === 0 ? (
              <div className="py-16 flex flex-col items-center gap-2 text-muted-foreground">
                <AlertTriangle className="w-8 h-8 opacity-30" />
                <p className="text-sm">No alerts found</p>
                {filterAddress && <p className="text-xs">Try clearing the address filter</p>}
              </div>
            ) : (
              <div className="divide-y divide-border">
                {alerts.map((alert, idx) => (
                  <motion.div
                    key={alert.alertId}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: idx * 0.03 }}
                    className="px-4 py-3 hover:bg-secondary/40 transition-colors"
                    data-testid={`row-alert-${alert.alertId}`}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap mb-1">
                          <span className="text-sm font-medium text-foreground">{alert.name}</span>
                          <span className={`text-xs px-1.5 py-0.5 rounded border ${SEVERITY_COLORS[alert.severity.toLowerCase()] ?? SEVERITY_COLORS.info}`} data-testid={`badge-severity-${alert.alertId}`}>
                            {alert.severity}
                          </span>
                          {alert.protocol && (
                            <span className="text-xs text-muted-foreground border border-border rounded px-1.5 py-0.5">{alert.protocol}</span>
                          )}
                        </div>
                        {alert.description && (
                          <p className="text-xs text-muted-foreground mb-1 line-clamp-2">{alert.description}</p>
                        )}
                        <div className="flex items-center gap-3 text-xs text-muted-foreground flex-wrap">
                          <span>{new Date(alert.createdAt).toLocaleString()}</span>
                          {alert.txHash && (
                            <span className="font-mono">
                              tx: {alert.txHash.slice(0, 8)}...{alert.txHash.slice(-6)}
                            </span>
                          )}
                          {alert.addresses && alert.addresses.length > 0 && (
                            <span className="font-mono">
                              {alert.addresses[0]?.slice(0, 8)}...
                            </span>
                          )}
                        </div>
                      </div>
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
