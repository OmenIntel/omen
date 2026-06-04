# Web3 Shield AI

AI-powered smart contract security scanner that detects vulnerabilities using Venice AI (LLM) + Forta Network (real-time Web3 threat data).

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm --filter @workspace/web-app run dev` — run the frontend (port 22965)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string
- Required env: `VENICE_API_KEY` — Venice AI API key (from https://venice.ai/settings/api)

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite, Tailwind CSS, shadcn/ui, Recharts, Framer Motion, wouter
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- AI: Venice AI (Llama 3.3 70B, OpenAI-compatible SDK, base_url: https://api.venice.ai/api/v1)
- Threat data: Forta Network GraphQL API (https://api.forta.network/graphql)
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — OpenAPI source of truth
- `lib/db/src/schema/analyses.ts` — DB schema for analyses table
- `artifacts/api-server/src/lib/venice.ts` — Venice AI analysis service
- `artifacts/api-server/src/lib/forta.ts` — Forta Network GraphQL client
- `artifacts/api-server/src/routes/analysis.ts` — analysis + stats endpoints
- `artifacts/api-server/src/routes/alerts.ts` — Forta alerts endpoint
- `artifacts/web-app/src/pages/` — all frontend pages (dashboard, analyze, analysis-detail, alerts, history)
- `artifacts/web-app/src/index.css` — light stone/copper theme (warm cream bg, copper-orange primary, Space Grotesk typography) inspired by OMEN

## Architecture decisions

- Venice AI is called as an OpenAI-compatible API (`llama-3.3-70b` model); analysis runs async after the HTTP response so the UI never blocks
- Forta Network alerts are fetched via public GraphQL API (no auth required) and passed as context to Venice AI for richer analysis
- Analysis runs fire-and-forget: POST /analysis returns immediately with status "running", then the client polls via GET /analysis/:id (auto-refresh every 2s when running)
- Token-gating on Base is intended to be added at the smart contract level or via a middleware that checks the user's wallet holdings before granting access

## Product

- Dashboard with real-time stats (total analyses, critical vulns, avg risk score, Forta alerts)
- Analyze page: submit contract address + network + optional source code
- Analysis detail: per-vulnerability breakdown with severity/recommendation, risk score gauge, Forta alerts
- Live Forta alerts feed with address filtering
- History: searchable/filterable list of all past analyses

## User preferences

- Language: French (user communicates in French)
- Token-gating on Base blockchain is a planned feature for production

## Gotchas

- Always run `pnpm --filter @workspace/api-spec run codegen` after editing openapi.yaml
- Venice AI returns JSON inside markdown; the parser strips the code fence before parsing
- Forta GraphQL returns `null` addresses array sometimes — handled defensively
- Analysis route uses fire-and-forget async IIFE; errors are caught and set status to "failed"

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
