import { useState } from "react";
import { useConnect } from "wagmi";
import { base } from "wagmi/chains";
import { X, Loader2 } from "lucide-react";

type WalletOption = {
  id: string;
  name: string;
  logo: string;
  isDetected: boolean;
};

function getWallets(): WalletOption[] {
  const w = window as any;
  const eth = w.ethereum;

  // Detection flags
  const hasMetaMask = !!(eth?.isMetaMask && !eth?.isPhantom && !eth?.isRabby);
  const hasPhantom = !!(w.phantom?.ethereum || eth?.isPhantom);
  const hasRabby = !!(eth?.isRabby);

  // Order: Rabby, Phantom, MetaMask
  return [
    {
      id: "rabby",
      name: "Rabby",
      logo: "/wallet-rabby.png",
      isDetected: hasRabby,
    },
    {
      id: "phantom",
      name: "Phantom",
      logo: "/wallet-phantom.png",
      isDetected: hasPhantom,
    },
    {
      id: "metaMask",
      name: "MetaMask",
      logo: "/wallet-metamask.png",
      isDetected: hasMetaMask,
    },
  ];
}

export function WalletSelector({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { connect, connectors, isPending } = useConnect();
  const [connectingId, setConnectingId] = useState<string | null>(null);
  const wallets = getWallets();

  if (!open) return null;

  const handleConnect = (walletId: string) => {
    setConnectingId(walletId);

    // MetaMask uses its specific connector
    if (walletId === "metaMask") {
      const mm = connectors.find((c) => c.id === "metaMaskInjected");
      if (mm) {
        connect({ chainId: base.id, connector: mm });
        return;
      }
    }

    // Phantom / Rabby / others use the generic injected connector
    const generic = connectors.find((c) => c.id === "injected");
    if (generic) {
      connect({ chainId: base.id, connector: generic });
      return;
    }

    // Fallback: any available connector
    if (connectors[0]) {
      connect({ chainId: base.id, connector: connectors[0] });
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/30 backdrop-blur-sm px-4">
      <div className="bg-card border border-border rounded-2xl shadow-xl w-full max-w-sm p-6 relative animate-in fade-in zoom-in-95 duration-200">
        <button
          onClick={onClose}
          className="absolute top-3 right-3 text-muted-foreground hover:text-foreground transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        <h2 className="text-lg font-bold text-foreground mb-1">Connect Wallet</h2>
        <p className="text-xs text-muted-foreground mb-5">Select your wallet on Base</p>

        <div className="space-y-2.5">
          {wallets.map((w) => (
            <button
              key={w.id}
              onClick={() => handleConnect(w.id)}
              disabled={isPending}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl border transition-all text-left ${
                w.isDetected
                  ? "border-border bg-secondary hover:bg-accent hover:border-primary/30"
                  : "border-border/50 bg-secondary/50 opacity-60 cursor-not-allowed"
              }`}
            >
              <div className="w-9 h-9 rounded-lg overflow-hidden shrink-0 flex items-center justify-center">
                {connectingId === w.id && isPending ? (
                  <Loader2 className="w-4 h-4 animate-spin text-primary" />
                ) : (
                  <img
                    src={w.logo}
                    alt={w.name}
                    className="w-full h-full object-cover"
                  />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-foreground">{w.name}</p>
                <p className="text-[11px] text-muted-foreground">
                  {w.isDetected ? "Detected" : "Not installed"}
                </p>
              </div>
              {w.isDetected && connectingId !== w.id && (
                <span className="text-xs text-primary font-medium">Connect</span>
              )}
            </button>
          ))}
        </div>

        <p className="text-[11px] text-muted-foreground/60 text-center mt-4">
          Base network required
        </p>
      </div>
    </div>
  );
}
