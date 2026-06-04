import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { motion } from "framer-motion";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Shield, Loader2, ChevronRight, Info } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import {
  useAnalyzeContract,
  getListAnalysesQueryKey,
  getGetDashboardStatsQueryKey,
  getGetRecentActivityQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";

const formSchema = z.object({
  contractAddress: z
    .string()
    .min(1, "Contract address is required")
    .regex(/^0x[a-fA-F0-9]{40}$/, "Must be a valid EVM address (0x...)"),
  network: z.string().min(1, "Please select a network"),
  sourceCode: z.string().optional(),
});

type FormData = z.infer<typeof formSchema>;

const NETWORKS = [
  { value: "base", label: "Base" },
  { value: "ethereum", label: "Ethereum" },
  { value: "polygon", label: "Polygon" },
  { value: "arbitrum", label: "Arbitrum" },
  { value: "optimism", label: "Optimism" },
  { value: "bsc", label: "BNB Chain" },
];

const container = { hidden: {}, show: { transition: { staggerChildren: 0.08 } } };
const item = { hidden: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0, transition: { duration: 0.3 } } };

export default function Analyze() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [analysisId, setAnalysisId] = useState<number | null>(null);

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      contractAddress: "",
      network: "",
      sourceCode: "",
    },
  });

  const mutation = useAnalyzeContract({
    mutation: {
      onSuccess: (data) => {
        setAnalysisId(data.id);
        toast({ title: "Analysis started", description: "Venice AI is scanning the contract..." });
        queryClient.invalidateQueries({ queryKey: getListAnalysesQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetDashboardStatsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetRecentActivityQueryKey() });
      },
      onError: () => {
        toast({ title: "Failed to start analysis", variant: "destructive" });
      },
    },
  });

  useEffect(() => {
    if (!analysisId) return;
    const interval = setInterval(() => {
      setLocation(`/analysis/${analysisId}`);
    }, 1500);
    return () => clearInterval(interval);
  }, [analysisId, setLocation]);

  const onSubmit = (data: FormData) => {
    mutation.mutate({
      data: {
        contractAddress: data.contractAddress,
        network: data.network,
        sourceCode: data.sourceCode || null,
      },
    });
  };

  return (
    <motion.div variants={container} initial="hidden" animate="show" className="space-y-6 max-w-2xl">
      <motion.div variants={item}>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Analyze Contract</h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Submit a smart contract address for AI-powered security analysis
        </p>
      </motion.div>

      <motion.div variants={item}>
        <Card className="border-border bg-card">
          <CardHeader>
            <CardTitle className="text-base">Contract Details</CardTitle>
            <CardDescription>
              Venice AI will analyze the contract combined with live Forta Network threat data
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
                <FormField
                  control={form.control}
                  name="contractAddress"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Contract Address</FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          placeholder="0x1f9840a85d5aF5bf1D1762F925BDADdC4201F984"
                          className="font-mono text-sm bg-secondary border-input"
                          data-testid="input-contract-address"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="network"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Network</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger className="bg-secondary border-input" data-testid="select-network">
                            <SelectValue placeholder="Select network..." />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {NETWORKS.map((n) => (
                            <SelectItem key={n.value} value={n.value} data-testid={`option-network-${n.value}`}>
                              {n.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="sourceCode"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="flex items-center gap-1.5">
                        Source Code
                        <span className="text-xs text-muted-foreground font-normal">(optional)</span>
                        <Info className="w-3.5 h-3.5 text-muted-foreground" />
                      </FormLabel>
                      <FormControl>
                        <Textarea
                          {...field}
                          placeholder="// Paste Solidity source code for deeper analysis..."
                          className="font-mono text-xs bg-secondary border-input min-h-[140px] resize-y"
                          data-testid="input-source-code"
                        />
                      </FormControl>
                      <p className="text-xs text-muted-foreground">
                        Providing source code enables line-by-line vulnerability detection
                      </p>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <Button
                  type="submit"
                  disabled={mutation.isPending}
                  className="w-full bg-primary text-primary-foreground hover:bg-primary/90 gap-2"
                  data-testid="button-submit-analysis"
                >
                  {mutation.isPending ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Starting analysis...
                    </>
                  ) : (
                    <>
                      <Shield className="w-4 h-4" />
                      Scan Contract
                      <ChevronRight className="w-4 h-4" />
                    </>
                  )}
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>
      </motion.div>

      <motion.div variants={item}>
        <Card className="border-border bg-card">
          <CardContent className="p-4">
            <div className="flex gap-3">
              <div className="w-1 bg-primary rounded-full shrink-0" />
              <div className="space-y-1">
                <p className="text-sm font-medium text-foreground">How it works</p>
                <ul className="text-xs text-muted-foreground space-y-1">
                  <li>1. Forta Network scans for existing threat alerts on the contract</li>
                  <li>2. Venice AI (Llama 3.3 70B) performs deep vulnerability analysis</li>
                  <li>3. Results are scored 0-100 with per-vulnerability recommendations</li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </motion.div>
  );
}
