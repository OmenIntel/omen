import { Router, type IRouter } from "express";
import { db, analysesTable } from "@workspace/db";
import { eq, desc, sql } from "drizzle-orm";
import {
  AnalyzeContractBody,
  GetAnalysisParams,
} from "@workspace/api-zod";
import { analyzeSmartContract } from "../lib/venice";
import { getFortaAlerts, formatAlertsForAI } from "../lib/forta";
import { logger } from "../lib/logger";

const router: IRouter = Router();

router.post("/analysis", async (req, res): Promise<void> => {
  const parsed = AnalyzeContractBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { contractAddress, network, sourceCode } = parsed.data;

  const [analysis] = await db
    .insert(analysesTable)
    .values({
      contractAddress,
      network,
      sourceCode: sourceCode ?? null,
      status: "running",
    })
    .returning();

  req.log.info({ id: analysis.id, contractAddress, network }, "Analysis started");

  (async () => {
    try {
      const fortaAlerts = await getFortaAlerts(contractAddress, 10);
      const fortaContext = formatAlertsForAI(fortaAlerts);

      const result = await analyzeSmartContract(
        contractAddress,
        network,
        sourceCode,
        fortaContext,
      );

      await db
        .update(analysesTable)
        .set({
          status: "completed",
          vulnerabilities: result.vulnerabilities,
          summary: result.summary,
          riskScore: result.riskScore,
          fortaAlertsCount: fortaAlerts.length,
          completedAt: new Date(),
        })
        .where(eq(analysesTable.id, analysis.id));

      logger.info({ id: analysis.id }, "Analysis completed");
    } catch (err) {
      logger.error({ err, id: analysis.id }, "Analysis failed");
      await db
        .update(analysesTable)
        .set({ status: "failed", completedAt: new Date() })
        .where(eq(analysesTable.id, analysis.id));
    }
  })();

  const responseData = {
    ...analysis,
    vulnerabilities: null,
    createdAt: analysis.createdAt.toISOString(),
    completedAt: null,
  };

  res.status(201).json(responseData);
});

router.get("/analysis", async (_req, res): Promise<void> => {
  const analyses = await db
    .select()
    .from(analysesTable)
    .orderBy(desc(analysesTable.createdAt));

  res.json(
    analyses.map((a) => ({
      ...a,
      createdAt: a.createdAt.toISOString(),
      completedAt: a.completedAt?.toISOString() ?? null,
    })),
  );
});

router.get("/analysis/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = GetAnalysisParams.safeParse({ id: raw });
  if (!params.success) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  const [analysis] = await db
    .select()
    .from(analysesTable)
    .where(eq(analysesTable.id, params.data.id));

  if (!analysis) {
    res.status(404).json({ error: "Analysis not found" });
    return;
  }

  res.json({
    ...analysis,
    createdAt: analysis.createdAt.toISOString(),
    completedAt: analysis.completedAt?.toISOString() ?? null,
  });
});

router.get("/stats", async (_req, res): Promise<void> => {
  const [totals] = await db
    .select({
      totalAnalyses: sql<number>`count(*)::int`,
      completedAnalyses: sql<number>`count(*) filter (where status = 'completed')::int`,
      totalVulnerabilities: sql<number>`coalesce(sum(jsonb_array_length(vulnerabilities)), 0)::int`,
      averageRiskScore: sql<number>`coalesce(avg(risk_score) filter (where status = 'completed'), 0)::float`,
      fortaAlertsMonitored: sql<number>`coalesce(sum(forta_alerts_count), 0)::int`,
    })
    .from(analysesTable);

  const criticalRows = await db
    .select({
      count: sql<number>`count(*)::int`,
    })
    .from(
      db
        .select({
          vuln: sql`jsonb_array_elements(vulnerabilities)`.as("vuln"),
        })
        .from(analysesTable)
        .where(sql`vulnerabilities is not null`)
        .as("vulns"),
    )
    .where(sql`vulns.vuln->>'severity' = 'critical'`);

  res.json({
    totalAnalyses: totals?.totalAnalyses ?? 0,
    completedAnalyses: totals?.completedAnalyses ?? 0,
    totalVulnerabilities: totals?.totalVulnerabilities ?? 0,
    criticalVulnerabilities: criticalRows[0]?.count ?? 0,
    averageRiskScore: Math.round((totals?.averageRiskScore ?? 0) * 10) / 10,
    fortaAlertsMonitored: totals?.fortaAlertsMonitored ?? 0,
  });
});

router.get("/stats/severity-breakdown", async (_req, res): Promise<void> => {
  const rows = await db
    .select({
      severity: sql<string>`vulns.vuln->>'severity'`,
      count: sql<number>`count(*)::int`,
    })
    .from(
      db
        .select({
          vuln: sql`jsonb_array_elements(vulnerabilities)`.as("vuln"),
        })
        .from(analysesTable)
        .where(sql`vulnerabilities is not null`)
        .as("vulns"),
    )
    .groupBy(sql`vulns.vuln->>'severity'`);

  const severities = ["critical", "high", "medium", "low", "info"];
  const result = severities.map((s) => ({
    severity: s,
    count: rows.find((r) => r.severity === s)?.count ?? 0,
  }));

  res.json(result);
});

router.get("/stats/recent-activity", async (_req, res): Promise<void> => {
  const analyses = await db
    .select()
    .from(analysesTable)
    .orderBy(desc(analysesTable.createdAt))
    .limit(10);

  res.json(
    analyses.map((a) => ({
      ...a,
      createdAt: a.createdAt.toISOString(),
      completedAt: a.completedAt?.toISOString() ?? null,
    })),
  );
});

export default router;
