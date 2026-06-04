import { useEffect, useState } from "react";
import { useAccount, useConnect, useDisconnect, useReadContract } from "wagmi";
import { parseUnits } from "viem";
import { base } from "wagmi/chains";
import { TOKEN_CONFIG } from "@/config/tokenGate";
import { Button } from "@/components/ui/button";
import { Wallet, LogOut, AlertTriangle, Loader2 } from "lucide-react";
import { WalletSelector } from "./WalletSelector";

const ERC20_ABI = [
  {
    type: "function",
    name: "balanceOf",
    inputs: [{ name: "account", type: "address" }],
    outputs: [{ name: "balance", type: "uint256" }],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "decimals",
    inputs: [],
    outputs: [{ name: "", type: "uint8" }],
    stateMutability: "view",
  },
] as const;

export function ConnectWalletButton() {
  const { address, isConnected } = useAccount();
  const { disconnect } = useDisconnect();
  const [showSelector, setShowSelector] = useState(false);

  if (isConnected && address) {
    return (
      <button
        onClick={() => disconnect()}
        className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
        title={address}
      >
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
        {address.slice(0, 6)}...{address.slice(-4)}
        <LogOut className="w-3 h-3" />
      </button>
    );
  }

  return (
    <>
      <Button
        onClick={() => setShowSelector(true)}
        size="sm"
        className="h-7 px-2.5 text-xs bg-primary text-primary-foreground hover:bg-primary/90 gap-1.5"
      >
        <Wallet className="w-3 h-3" />
        Connect
      </Button>
      <WalletSelector open={showSelector} onClose={() => setShowSelector(false)} />
    </>
  );
}

export function TokenGate({ children }: { children: React.ReactNode }) {
  const { address, isConnected, isConnecting } = useAccount();
  const [hasChecked, setHasChecked] = useState(false);
  const [showSelector, setShowSelector] = useState(false);

  const { data: balanceData, isLoading: balanceLoading } = useReadContract({
    address: TOKEN_CONFIG.contractAddress as `0x${string}`,
    abi: ERC20_ABI,
    functionName: "balanceOf",
    args: address ? [address] : undefined,
    query: {
      enabled: isConnected && !!address && TOKEN_CONFIG.contractAddress !== "0x0000000000000000000000000000000000000000",
    },
  });

  const { data: decimalsData } = useReadContract({
    address: TOKEN_CONFIG.contractAddress as `0x${string}`,
    abi: ERC20_ABI,
    functionName: "decimals",
    query: {
      enabled: isConnected && TOKEN_CONFIG.contractAddress !== "0x0000000000000000000000000000000000000000",
    },
  });

  useEffect(() => {
    if (!balanceLoading) setHasChecked(true);
  }, [balanceLoading]);

  // Not connected — show connect screen
  if (!isConnected) {
    return (
      <>
        <div className="min-h-[100dvh] flex flex-col items-center justify-center bg-background px-4">
          <div className="w-20 h-20 rounded-2xl bg-primary/10 flex items-center justify-center mb-6 border border-primary/20 overflow-hidden">
            <img src="/omen-logo.png" alt="Web3 Shield AI" className="w-12 h-12 object-contain" />
          </div>
          <h1 className="text-2xl font-bold text-foreground mb-2 tracking-tight">Web3 Shield AI</h1>
          <p className="text-muted-foreground text-sm text-center max-w-md mb-8 leading-relaxed">
            Connect your wallet on Base to access the AI security scanner. You need at least{" "}
            <strong className="text-foreground">{TOKEN_CONFIG.minBalance.toLocaleString()} tokens</strong> to use the tool.
          </p>
          <Button
            onClick={() => setShowSelector(true)}
            disabled={isConnecting}
            className="h-11 px-6 bg-primary text-primary-foreground hover:bg-primary/90 gap-2 text-sm"
          >
            {isConnecting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wallet className="w-4 h-4" />}
            Connect Wallet
          </Button>
          <p className="text-[11px] text-muted-foreground/50 mt-4">Base network required</p>
        </div>
        <WalletSelector open={showSelector} onClose={() => setShowSelector(false)} />
      </>
    );
  }

  // Connected but still checking balance
  if (!hasChecked || balanceLoading) {
    return (
      <div className="min-h-[100dvh] flex flex-col items-center justify-center bg-background px-4">
        <Loader2 className="w-8 h-8 text-primary animate-spin mb-4" />
        <p className="text-sm text-muted-foreground">Verifying token balance...</p>
      </div>
    );
  }

  const decimals = decimalsData ?? TOKEN_CONFIG.decimals;
  const minBalanceWei = parseUnits(TOKEN_CONFIG.minBalance.toString(), decimals);
  // Open mode: if contract is not configured (placeholder), allow everyone
  const isConfigured = TOKEN_CONFIG.contractAddress !== "0x0000000000000000000000000000000000000000";
  const hasEnough = !isConfigured || (balanceData !== undefined && balanceData >= minBalanceWei);

  // Connected but insufficient balance
  if (!hasEnough) {
    const displayBalance = balanceData
      ? (Number(balanceData) / 10 ** decimals).toLocaleString(undefined, { maximumFractionDigits: 4 })
      : "0";
    return (
      <div className="min-h-[100dvh] flex flex-col items-center justify-center bg-background px-4">
        <div className="w-16 h-16 rounded-xl bg-orange-500/10 flex items-center justify-center mb-5 border border-orange-500/20">
          <AlertTriangle className="w-8 h-8 text-orange-500" />
        </div>
        <h1 className="text-xl font-bold text-foreground mb-2">Access Restricted</h1>
        <p className="text-muted-foreground text-sm text-center max-w-sm mb-6 leading-relaxed">
          You need at least{" "}
          <strong className="text-foreground">{TOKEN_CONFIG.minBalance.toLocaleString()} tokens</strong> to use Web3 Shield AI. Buy more on Base.
        </p>
        <div className="bg-card border border-border rounded-xl px-6 py-4 mb-6 text-center w-full max-w-xs">
          <p className="text-xs text-muted-foreground mb-1">Your balance</p>
          <p className="text-2xl font-bold text-foreground">{displayBalance}</p>
          <p className="text-xs text-muted-foreground mt-0.5">tokens</p>
        </div>
        <Button
          onClick={() => setShowSelector(true)}
          variant="outline"
          className="h-10 px-5 text-sm border-border hover:bg-secondary"
        >
          <Wallet className="w-4 h-4 mr-1.5" />
          Switch Wallet
        </Button>
        <WalletSelector open={showSelector} onClose={() => setShowSelector(false)} />
      </div>
    );
  }

  // Has enough tokens — grant access
  return <>{children}</>;
}
