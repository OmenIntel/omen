import { pgTable, serial, text, integer, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const vulnerabilitySchema = z.object({
  title: z.string(),
  severity: z.enum(["critical", "high", "medium", "low", "info"]),
  description: z.string(),
  recommendation: z.string(),
  lineNumber: z.number().nullable().optional(),
});

export type Vulnerability = z.infer<typeof vulnerabilitySchema>;

export const analysesTable = pgTable("analyses", {
  id: serial("id").primaryKey(),
  contractAddress: text("contract_address").notNull(),
  network: text("network").notNull(),
  status: text("status").notNull().default("pending"),
  sourceCode: text("source_code"),
  vulnerabilities: jsonb("vulnerabilities"),
  summary: text("summary"),
  riskScore: integer("risk_score"),
  fortaAlertsCount: integer("forta_alerts_count"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  completedAt: timestamp("completed_at"),
});

export const insertAnalysisSchema = createInsertSchema(analysesTable).omit({
  id: true,
  createdAt: true,
  completedAt: true,
  status: true,
  vulnerabilities: true,
  summary: true,
  riskScore: true,
  fortaAlertsCount: true,
});

export type InsertAnalysis = z.infer<typeof insertAnalysisSchema>;
export type Analysis = typeof analysesTable.$inferSelect;
