<div align="center">

# Omen

### The intelligence layer for smart contract security.

Audits are static. **Risk is dynamic.** Omen ships structured, real-time security signals to protocols, treasuries, and funds — the format that risk managers plug into automated circuit breakers.

[![Status: v0.x](https://img.shields.io/badge/status-v0.x-blue)](#what-ships-today)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](./LICENSE)
[![React 19](https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white)](https://react.dev)
[![Vite](https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white)](https://vitejs.dev)
[![Venice AI](https://img.shields.io/badge/Venice-AI-cyan)](https://venice.ai)
[![Forta Network](https://img.shields.io/badge/Forta-Network-blue)](https://forta.org)
[![Drizzle ORM](https://img.shields.io/badge/Drizzle-ORM-C5F74F)](https://orm.drizzle.team)
[![Built on Base](https://img.shields.io/badge/built%20on-Base-0052ff)](https://base.org)

**[Live →](https://omen-intel.app)**  ·  [Web app](./artifacts/web-app)  ·  [API Server](./artifacts/api-server)  ·  [Database](./lib/db)  ·  [API Spec](./lib/api-spec)

</div>

---

## Why now

Web3 security is the single biggest bottleneck to the next trillion dollars of on-chain value. Current solutions are either slow manual audits or noisy, disconnected alerts. **Nothing turns raw threat data into a backtestable, real-time risk score with a verifiable audit trail.**

Omen is that layer. Four specialized agents crawl venues, source threat context, extract vulnerabilities, and synthesize a risk score for every analyzed contract — paired with live Forta alerts to surface the gap between theoretical safety and live exploits. Built with privacy-first AI via Venice, ensuring source code analysis doesn't leak sensitive data.

Open infrastructure. Intelligent security on top.

---

## What ships today

A working security dashboard, an AI-powered conversational auditor, real-time Forta monitoring, and a Postgres schema designed for security telemetry — all wired through a shared TypeScript monorepo.

| Surface | What you can do |
|---|---|
| **Security Dashboard** &nbsp;[`artifacts/web-app`](./artifacts/web-app) | Connect a wallet on Base. Browse recent security analyses with **risk scores, vulnerability counts, and live Forta alerts**. Click any analysis to **deep-dive into AI-generated findings**. |
| **AI Auditor** &nbsp;[`artifacts/web-app`](./artifacts/web-app) | Conversational security interface. Paste a contract address or source code → **Omen performs a privacy-preserving audit via Venice AI**. Get immediate feedback on critical bugs and logic flaws. |
| **Threat Monitoring** &nbsp;[`artifacts/api-server`](./artifacts/api-server) | Real-time integration with **Forta Network**. Omen pulls live alerts for specific addresses, surfacing "Red Alerts" directly in the analysis flow. |
| **API Server** &nbsp;[`artifacts/api-server`](./artifacts/api-server) | `/api/analysis`, `/api/chat`, `/api/alerts`, `/api/stats` — **RESTful security surface** for automated risk management. |
| **Drizzle Schema** &nbsp;[`lib/db`](./lib/db) | Optimized for security history. Track vulnerability severity trends, risk score averages, and monitor Forta alert volume over time. |

> **A note on the model.** Omen uses **Venice AI** for all security analysis. This ensures that your source code is analyzed using state-of-the-art LLMs (like Llama-3-70B) in a privacy-preserving environment, preventing front-running of discovered vulnerabilities.

---

## Engineering invariants

These are encoded in the database and the TypeScript types — not promises, **constraints**:

1. **Privacy-first Analysis** — Source code is processed via Venice AI's non-custodial API. Your alpha stays yours.
2. **Contextual Integrity** — Every analysis is grounded in live on-chain data from Forta. We don't just look at the code; we look at the reality.
3. **Audit Trail** — Every vulnerability report carries a severity, description, and recommendation with an immutable timestamp.
4. **Structured Security** — Risk scores (0-100) are computed deterministically from vulnerability counts and severity weights.

Security isn't an opinion. It's an invariant.

---

## Architecture

```
                                   ┌──────────────┐
                                   │ user wallet  │
                                   │   on Base    │
                                   └──────┬───────┘
                                          │ SIWE auth · Token Gate
              ┌────────────── artifacts/web-app ─────────────┐
              │  React 19 Security Dashboard                 │
              │  • AI Auditor Chat                           │
              │  • Analysis History                          │
              │  • Forta Alert Monitor                       │
              │  • Risk Score Visualizer                     │
              └─────────────────────┬────────────────────────┘
                                    │
                        ┌───────────┴───────────┐
                        │    Shared SDK/Types    │
                        └───────────┬───────────┘
                                    │
                        artifacts/api-server (Express)
                                    │
                  ┌─────────────────┴─────────────────┐
                  │          packages/agents          │
                  ├──────────────┬─────────────┬──────┴─────────┐
                  │ Threat       │ Audit       │ Signal        │
                  │ Hunter       │ Engine      │ Extractor     │
                  │ (Forta)      │ (Venice)    │ (Norm)        │
                  └──────┬───────┴──────┬──────┴────────┬───────┘
                         │              │               │
                         ▼              ▼               ▼
                  Postgres / Drizzle  (Security Telemetry · Analysis History)


                  External, official: Venice AI · Forta Network · Base
```

---

## Repo

```
omen/
├── artifacts/
│   ├── web-app/      React 19 dashboard (Vite)
│   ├── api-server/   Express API server
│   └── mockup-sandbox/ UI component playground
├── lib/
│   ├── api-client-react/ Generated hooks (Orval)
│   ├── api-spec/      OpenAPI 3.1 spec
│   ├── api-zod/       Zod schemas (shared)
│   └── db/            Drizzle ORM · Schema · Migrations
├── scripts/           Development utilities
├── package.json       pnpm monorepo config
└── tsconfig.json      TypeScript base config
```

~8,500 lines of source. Modern Stack: **TypeScript · React 19 · Express · Drizzle · Postgres**.

---

## Getting started

```bash
# Prerequisites: node ≥20, pnpm ≥10

pnpm install
pnpm run build

# Set up environment
cp .env.example .env

# Run development environment
pnpm --filter "@workspace/api-server" dev
pnpm --filter "@workspace/web-app" dev
```

The app requires a **Venice AI API Key** and **Forta API** access for full functionality.

---

## Roadmap

**Phase 1 — shipped (this repo, v0.x).** Core infrastructure: Security dashboard, AI Auditor chat, Forta integration, Venice AI analysis, Drizzle schema, monorepo setup.

**Phase 2 — next.** Automated "Honey-Pot" detection, gas optimization auditing, support for Polygon and Ethereum Mainnet, and real-time WebSocket alerts for Forta.

**Phase 3.** Cross-chain risk bridging, automated exploit simulation, and deep-integration with Safe (Gnosis) for automated treasury locking on threat detection.

---

<div align="center">

**Built for protocols, by security enthusiasts.**

[MIT](./LICENSE)

</div>






