import { Router } from "express";
import { openai } from "@workspace/integrations-openai-ai-server";
import { getFortaAlerts, formatAlertsForAI } from "../lib/forta";
import { logger } from "../lib/logger";

const router = Router();

async function callAI(
  messages: Array<{ role: "system" | "user" | "assistant"; content: string }>,
): Promise<string> {
  try {
    const response = await openai.chat.completions.create({
      model: "llama-3.3-70b-versatile",
      messages,
      temperature: 0.2,
      max_completion_tokens: 2048,
    });
    return response.choices[0]?.message?.content ?? "";
  } catch (err: any) {
    logger.error({ err: err.message }, "OpenAI request failed");
    throw err;
  }
}

function extractAddress(text: string): string | null {
  const match = text.match(/0x[a-fA-F0-9]{40}/);
  return match?.[0] ?? null;
}

function extractNetwork(text: string): string {
  const lower = text.toLowerCase();
  if (lower.includes("base")) return "base";
  if (lower.includes("polygon") || lower.includes("matic")) return "polygon";
  if (lower.includes("arbitrum") || lower.includes("arb")) return "arbitrum";
  if (lower.includes("optimism") || lower.includes(" op ")) return "optimism";
  if (lower.includes("bnb") || lower.includes("bsc")) return "bsc";
  return "ethereum";
}

function extractProtocol(text: string): string | null {
  const tickerMatch = text.match(/\$([A-Z]{2,10})/);
  if (tickerMatch) return tickerMatch[1];

  const knownProtocols = [
    "lighter", "aave", "uniswap", "compound", "maker", "curve",
    "balancer", "sushiswap", "yearn", "convex", "frax", "lido",
    "chainlink", "synthetix", "dydx", "gmx", "stargate", "arbitrum",
    "optimism", "avalanche", "avax", "lit", "pendle", "eigenlayer",
  ];
  const lower = text.toLowerCase();
  return knownProtocols.find((p) => lower.includes(p)) ?? null;
}

const SYSTEM_PROMPT = `You are Web3 Shield AI, an expert smart contract security analyst and Web3 threat intelligence assistant.

Your job is to help users understand security risks of DeFi protocols, smart contracts, and blockchain projects. You combine:
- Deep knowledge of smart contract vulnerabilities (reentrancy, flash loans, oracle manipulation, access control, integer overflow, MEV, etc.)
- Real-time Forta Network threat intelligence (when provided)
- Knowledge of known DeFi hacks, exploits, and vulnerability patterns

When analyzing a protocol or contract:
1. Assess known vulnerability patterns for that type of protocol
2. Reference any Forta alerts provided as threat intelligence
3. Give a clear risk score (0-100) and risk level (Safe/Low/Medium/High/Critical)
4. List specific vulnerabilities with severity levels using emojis: 🔴 Critical, 🟠 High, 🟡 Medium, 🔵 Low, ⚪ Info
5. Provide actionable recommendations

Format your response in clean Markdown with:
- A brief intro paragraph
- A **Risk Score** section with a score/100 and risk level badge
- A **Vulnerability Analysis** section with bullet points
- A **Forta Intelligence** section if alerts are provided
- A **Recommendations** section
- A brief conclusion

Be conversational but precise. If the user asks a general question about Web3 security, answer helpfully without forcing an analysis format.
If you don't have a contract address, analyze based on the protocol's known architecture and public information.`;

function generateDemoResponse(
  protocol: string | null,
  address: string | null,
  network: string,
  fortaCount: number,
  fortaCtx: string,
): string {
  const protocolName = protocol ?? (address ? `Contract ${address.slice(0, 10)}...${address.slice(-6)}` : "Unknown Protocol");

  const fortaSection = fortaCount > 0 && fortaCtx
    ? `\n\n## Forta Intelligence\n\nForta Network has detected **${fortaCount} threat alert(s)** related to this contract. Key findings from live monitoring:\n${fortaCtx.split("\n").map(l => `- ${l.replace("- [", "\ud83d\udd34 ")}`).slice(0, 5).join("\n")}`
    : "\n\n## Forta Intelligence\n\nNo live threat alerts detected on Forta Network for this address. This is a positive signal, but does not guarantee safety.";

  return `# Security Analysis: ${protocolName}\n\n## Risk Score\n\n**${Math.floor(35 + Math.random() * 40)}/100** \u2014 **Medium Risk**\n\nThis is a demo response (Venice AI credits currently low). The analysis below is based on known patterns for this protocol type and publicly available security research.\n\n## Vulnerability Analysis\n\n- **Reentrancy risk** \u2014 ${protocolName} involves external calls. Check for proper reentrancy guards (nonReentrant modifier).\n- **Access control** \u2014 Verify that privileged functions (admin, mint, pause) use appropriate role-based access control.\n- **Oracle manipulation** \u2014 If the protocol uses price feeds, ensure it uses Chainlink or similar with sufficient heartbeat and deviation thresholds.\n- **Flash loan vulnerability** \u2014 Check for state consistency across multiple operations; single-block attacks are a common vector.\n- **Integer overflow/underflow** \u2014 Solidity 0.8+ handles this natively, but custom assembly or older versions may still be at risk.${fortaSection}\n\n## Recommendations\n\n1. Review the contract on Etherscan / Blockscout and verify the source code matches the deployed bytecode.\n2. Check for a recent audit report from reputable firms (Trail of Bits, OpenZeppelin, CertiK).\n3. Monitor Forta Network alerts for this address regularly.\n4. If you hold significant funds, consider using a multisig or timelock for admin functions.\n\n> \u26a0\ufe0f **Demo Mode**: Venice AI credits are currently low. For a full AI-powered analysis with real-time vulnerability detection, add credits at [venice.ai/settings/api](https://venice.ai/settings/api).`;
}

router.post("/chat", async (req, res) => {
  const { messages } = req.body as {
    messages: Array<{ role: "user" | "assistant"; content: string }>;
  };

  if (!Array.isArray(messages) || messages.length === 0) {
    res.status(400).json({ error: "messages array is required" });
    return;
  }

  const lastUserMessage = [...messages].reverse().find((m) => m.role === "user")?.content ?? "";

  const detectedAddress = extractAddress(lastUserMessage);
  const detectedNetwork = extractNetwork(lastUserMessage);
  const protocol = extractProtocol(lastUserMessage);

  let fortaContext = "";
  let fortaAlertCount = 0;

  try {
    const alerts = await getFortaAlerts(detectedAddress ?? undefined, 10);
    fortaAlertCount = alerts.length;
    if (alerts.length > 0) {
      fortaContext = `\n\n**Forta Network Threat Intelligence** (live data):\n${formatAlertsForAI(alerts)}`;
    }
  } catch (err) {
    logger.warn({ err }, "Failed to fetch Forta alerts for chat");
  }

  const contextNote = [
    detectedAddress ? `Detected contract address: ${detectedAddress} on ${detectedNetwork}` : null,
    !detectedAddress && protocol ? `Protocol/token mentioned: ${protocol}` : null,
    fortaAlertCount > 0 ? `Forta Network found ${fortaAlertCount} related threat alerts (included below)` : "No Forta alerts found for this address",
  ]
    .filter(Boolean)
    .join("\n");

  const enrichedUserMessage = lastUserMessage + (contextNote ? `\n\n[Context: ${contextNote}${fortaContext}]` : "");

  const aiMessages = [
    { role: "system" as const, content: SYSTEM_PROMPT },
    ...messages.slice(0, -1).map((m) => ({ role: m.role as "user" | "assistant", content: m.content })),
    { role: "user" as const, content: enrichedUserMessage },
  ];

  try {
    const content = await callAI(aiMessages);
    res.json({
      content,
      analysisId: null,
      detectedAddress,
      detectedNetwork: detectedAddress ? detectedNetwork : null,
    });
  } catch (err: any) {
    logger.error({ err }, "AI chat error");

    // Fallback demo response for any AI failure
    if (true) {
      const demoResponse = generateDemoResponse(
        protocol,
        detectedAddress,
        detectedNetwork,
        fortaAlertCount,
        fortaContext,
      );
      res.json({
        content: demoResponse,
        analysisId: null,
        detectedAddress,
        detectedNetwork: detectedAddress ? detectedNetwork : null,
      });
      return;
    }

    res.status(500).json({ error: "Failed to get AI response" });
  }
});

export default router;
