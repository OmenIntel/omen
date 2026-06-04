// Token gate configuration — easy to update before launch
export const TOKEN_CONFIG = {
  // Base chain token contract address
  contractAddress: (import.meta.env.VITE_TOKEN_CONTRACT as string) || "0x0000000000000000000000000000000000000000",
  // Minimum token balance required (in token units, NOT wei)
  // e.g. 1000 means user needs 1000 tokens
  minBalance: Number(import.meta.env.VITE_MIN_TOKEN_BALANCE || "1000"),
  // Token decimals — ERC20 standard, usually 18
  decimals: 18,
  // Chain: Base mainnet
  chainId: 8453,
  // Base chain native currency symbol
  chainName: "Base",
};
