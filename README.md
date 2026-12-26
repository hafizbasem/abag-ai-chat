<div align="center">

<img src="docs/assets/hero.svg" alt="Nexus LLM Workbench v2.5 — Multi-Model Streaming Studio, Arena & Eval Harness" width="100%" />

<br />

[![Live Playground](https://img.shields.io/badge/Live_Playground-GitHub_Pages-0EA5E9?style=for-the-badge&logo=githubpages&logoColor=white)](https://hafizbasem.github.io/nexus-llm-workbench/)
[![CI Build & Tests](https://github.com/hafizbasem/nexus-llm-workbench/actions/workflows/ci.yml/badge.svg)](https://github.com/hafizbasem/nexus-llm-workbench/actions/workflows/ci.yml)
[![Release v3.0.0](https://img.shields.io/badge/Release-v3.0.0-F97316?style=for-the-badge)](https://github.com/hafizbasem/nexus-llm-workbench/releases/latest)
[![Next.js 15](https://img.shields.io/badge/Next.js-15-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![TypeScript Strict](https://img.shields.io/badge/TypeScript-Strict-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](tsconfig.json)
[![OpenAPI 3.1](https://img.shields.io/badge/OpenAPI-3.1-38BDF8?style=for-the-badge)](src/app/api/openapi/route.ts)
[![Docker Ready](https://img.shields.io/badge/Docker-Standalone-2496ED?style=for-the-badge&logo=docker&logoColor=white)](Dockerfile)
[![License: MIT](https://img.shields.io/badge/License-MIT-22C55E?style=for-the-badge)](LICENSE)

</div>

---

## Why Nexus LLM Workbench?

Most open-source LLM UIs require heavy Python/Docker database stacks just to test two prompts side-by-side or evaluate model latency. **Nexus LLM Workbench** delivers a **single-container, strict-TypeScript Next.js 15 engineering workstation** with true SSE streaming, a parallel **Side-by-Side Model Arena**, an **Automated Multi-Model Eval Harness**, a **Circuit-Breaker Failover Router**, and **OpenAPI 3.1** endpoints — running in **Zero-Key Sandbox Mode** in under 5 seconds.

### Comparison Matrix

| Capability | Nexus LLM Workbench v2.5 | Generic Chat Wrapper | Heavy Self-Hosted WebUI |
| :--- | :---: | :---: | :---: |
| **True Multi-Provider SSE (`OpenRouter / xAI / Claude / OpenAI`)** | ✅ Native `ReadableStream` | ⚠️ Single vendor | ✅ Requires backend DB |
| **Parallel Side-by-Side Model Arena + Winner Voting** | ✅ Built-in | ❌ No | ⚠️ Plugin / extra setup |
| **Automated Multi-Model Eval Harness (`/api/eval`)** | ✅ Built-in Rubric Grader | ❌ No | ❌ Separate tool |
| **Circuit-Breaker Failover Router (`router.ts`)** | ✅ 3-Strike + 60s Cooldown | ❌ No | ⚠️ Manual config |
| **TTFT, Tokens/Sec & Real USD Cost Telemetry** | ✅ Every turn | ❌ No | ⚠️ Partial |
| **Zero-Key Instant Sandbox Mode** | ✅ Runs in 5 seconds | ❌ Fails without key | ❌ Requires auth + keys |
| **OpenAPI 3.1 Spec (`/api/openapi`) & Standalone Docker** | ✅ Built-in | ❌ No | ⚠️ Heavy image |

---

## Architecture & Core Subsystems

> Full deep-dive: [**docs/ARCHITECTURE.md**](docs/ARCHITECTURE.md)

| Subsystem | File | Responsibility |
| :--- | :--- | :--- |
| **SSE Stream Gateway** | [`src/app/api/chat/route.ts`](src/app/api/chat/route.ts) | Streams live deltas across OpenRouter, xAI, Anthropic, OpenAI, and Sandbox with TTFT & throughput metrics |
| **Failover & Circuit Router** | [`src/lib/router.ts`](src/lib/router.ts) | Tracks per-provider failure streaks, opens circuit breakers on outages, and resolves healthy failover chains |
| **Automated Eval Harness** | [`src/lib/evals.ts`](src/lib/evals.ts) & [`src/app/api/eval/route.ts`](src/app/api/eval/route.ts) | Benchmarks models across Architecture, Security, JSON Schema, and Reasoning suites with ranked scoreboards |
| **OpenAPI 3.1 & Health API** | [`src/app/api/openapi/route.ts`](src/app/api/openapi/route.ts) & [`src/app/api/health/route.ts`](src/app/api/health/route.ts) | Machine-readable API spec + boolean provider readiness & circuit telemetry |
| **Interactive Workbench UI** | [`src/components/Workbench.tsx`](src/components/Workbench.tsx) | Single Chat, Side-by-Side Arena, Batch Eval Runner, 8 Prompt Presets, `Ctrl+K` Search, `.md` & `.json` export |

---

## REST & SSE API Reference

| Endpoint | Method | Description |
| :--- | :---: | :--- |
| `/api/chat` | `POST` | Server-Sent Events stream (`delta`, `done` with TTFT/tok-s/cost, `error`) |
| `/api/eval` | `POST` | Run automated evaluation suite across selected models and return ranked leaderboard |
| `/api/models` | `GET` | Return model catalog with context windows, $/1M pricing, and readiness flags |
| `/api/health` | `GET` | Live service health, provider configuration booleans, and circuit-breaker state |
| `/api/openapi` | `GET` | Full **OpenAPI 3.1.0** JSON schema |

---

## Quick Start

```bash
git clone https://github.com/hafizbasem/nexus-llm-workbench.git
cd nexus-llm-workbench
npm ci
cp .env.example .env.local   # Optional: add API keys, or evaluate immediately in Zero-Key Sandbox Mode
npm run dev
```

### Docker Production Deployment

```bash
docker compose up --build
# Open http://localhost:3000 · API Spec: http://localhost:3000/api/openapi
```

### Verification Suite

```bash
npm run typecheck   # Strict tsc --noEmit
npm test            # Automated Node test runner
npm run build       # Standalone Next.js 15 production build
```

---

## Contributing & Security

- Never commit `.env.local` or real API keys.
- See [CONTRIBUTING.md](CONTRIBUTING.md), [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md), and [SECURITY.md](SECURITY.md).

## License

Released under the [MIT License](LICENSE).
