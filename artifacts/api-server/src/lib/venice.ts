import { logger } from "./logger";
import { openai } from "@workspace/integrations-openai-ai-server";
import type { Vulnerability } from "@workspace/db";

async function callAI(
  messages: Array<{ role: "system" | "user" | "assistant"; content: string }>,
): Promise<string> {
  try {
    const response = await openai.chat.completions.create({
      model: "llama-3.3-70b-versatile",
      messages,
      temperature: 0.1,
      max_completion_tokens: 4096,
    });
    return response.choices[0]?.message?.content ?? "";
  } catch (err: any) {
    logger.error({ err: err.message }, "OpenAI request failed");
    throw err;
  }
}

export interface AnalysisResult {
  vulnerabilities: Vulnerability[];
  summary: string;
  riskScore: number;
}

export async function analyzeSmartContract(
  contractAddress: string,
  network: string,
  sourceCode?: string | null,
  fortaAlertsContext?: string,
): Promise<AnalysisResult> {
  const systemPrompt = `You are an expert Web3 smart contract security auditor. Your job is to analyze smart contracts for security vulnerabilities. 
You have deep knowledge of common vulnerabilities including: reentrancy attacks, integer overflow/underflow, access control issues, front-running, oracle manipulation, flash loan attacks, uninitialized storage, delegatecall risks, and more.

Always respond with a valid JSON object matching this exact structure:
{
  "vulnerabilities": [
    {
      "title": "string",
      "severity": "critical" | "high" | "medium" | "low" | "info",
      "description": "string",
      "recommendation": "string",
      "lineNumber": number | null
    }
  ],
  "summary": "string (2-3 sentences overall security assessment)",
  "riskScore": number (0-100, where 0 is perfectly safe and 100 is critically dangerous)
}

Be thorough but precise. Only report real vulnerabilities, not theoretical ones without evidence.`;

  const userContent = sourceCode
    ? `Analyze this smart contract at address ${contractAddress} on ${network}:\n\n\`\`\`solidity\n${sourceCode}\n\`\`\`${fortaAlertsContext ? `\n\nForta Network has detected the following alerts related to this contract:\n${fortaAlertsContext}` : ""}`
    : `Analyze the smart contract at address ${contractAddress} on ${network} network. Based on the address and any available context, identify potential security risks.${fortaAlertsContext ? `\n\nForta Network has detected the following alerts:\n${fortaAlertsContext}` : ""}\n\nSince no source code is provided, focus on known patterns for this type of contract and the Forta alert data.`;

  const raw = await callAI([
    { role: "system", content: systemPrompt },
    { role: "user", content: userContent },
  ]);

  const jsonMatch = raw.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    logger.error({ raw }, "Failed to extract JSON from AI response");
    return {
      vulnerabilities: [],
      summary: "Analysis completed but could not parse results.",
      riskScore: 50,
    };
  }

  try {
    const parsed = JSON.parse(jsonMatch[0]) as AnalysisResult;
    return {
      vulnerabilities: Array.isArray(parsed.vulnerabilities) ? parsed.vulnerabilities : [],
      summary: parsed.summary ?? "No summary available.",
      riskScore: typeof parsed.riskScore === "number" ? Math.min(100, Math.max(0, parsed.riskScore)) : 50,
    };
  } catch (e) {
    logger.error({ err: e, raw }, "Failed to parse AI JSON response");
    return {
      vulnerabilities: [],
      summary: "Analysis completed but could not parse results.",
      riskScore: 50,
    };
  }
}
