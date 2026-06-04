import { createConfig, http } from "wagmi";
import { base } from "wagmi/chains";
import { injected } from "wagmi/connectors";

export const wagmiConfig = createConfig({
  chains: [base],
  connectors: [
    injected({ target: "metaMask" }),
    injected(), // generic EIP-6963: catches Phantom, Rabby, etc.
  ],
  transports: {
    [base.id]: http("https://mainnet.base.org"),
  },
});
