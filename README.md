<div align="center">

# Nexus LLM Workbench v2.0

**Multi-model AI chat studio & side-by-side LLM Arena built with Next.js 15, React 19, TypeScript (strict), Tailwind CSS v4, true Server-Sent Events (SSE) streaming, live token/cost telemetry, and zero-key Sandbox Mode.**

[![CI Build & Tests](https://github.com/hafizbasem/nexus-llm-workbench/actions/workflows/ci.yml/badge.svg)](https://github.com/hafizbasem/nexus-llm-workbench/actions/workflows/ci.yml)
[![Next.js 15](https://img.shields.io/badge/Next.js-15-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![React 19](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![TypeScript Strict](https://img.shields.io/badge/TypeScript-Strict-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Docker Ready](https://img.shields.io/badge/Docker-Standalone-2496ED?style=for-the-badge&logo=docker&logoColor=white)](Dockerfile)
[![License: MIT](https://img.shields.io/badge/License-MIT-22C55E?style=for-the-badge)](LICENSE)

</div>

---

## Key Features

| Feature | Details |
| :--- | :--- |
| **True SSE Streaming Multi-Provider Router** | Unified `/api/chat` streaming adapter supporting **OpenRouter**, **xAI Grok**, **Anthropic Claude**, and **OpenAI** over native `text/event-stream` |
| **Side-by-Side Model Arena** | Stream two models in parallel on the exact same prompt, compare **TTFT latency**, **tokens/sec**, and **USD cost**, and vote on the winner |
| **Zero-Key Sandbox Mode** | Works immediately out of the box with built-in streaming simulation models — no API key needed to evaluate the UI, Arena, or telemetry |
| **8 Engineered System Prompt Presets** | Instant switching between Systems Architect, Staff Code Reviewer, AppSec Auditor, Pure-Rust Engineer, SQL Optimizer, Deep Researcher, Tech Writer & General |
| **Live Token & Cost Telemetry** | Per-turn prompt/completion token counts, time-to-first-token (`TTFT`), throughput (`tok/s`), and real model-priced USD cost estimation |
| **Conversation Management & Portability** | Local persistence, instant `Ctrl+K` search, `.md` Markdown export, and full `.json` backup/restore |
| **Production Infrastructure** | Strict TypeScript (`tsc --noEmit`), standalone multi-stage `Dockerfile`, `docker-compose.yml`, `/api/health`, `/api/models`, and automated GitHub Actions CI |

---

## Architecture

```mermaid
flowchart LR
    UI["React 19 Workbench<br/>(Single Chat & Side-by-Side Arena)"] -->|POST /api/chat| SSE["Next.js 15 SSE Stream Router"]
    SSE -->|OPENROUTER_API_KEY| OR["OpenRouter"]
    SSE -->|XAI_API_KEY| XAI["xAI Grok"]
    SSE -->|ANTHROPIC_API_KEY| ANT["Anthropic Claude"]
    SSE -->|OPENAI_API_KEY| OAI["OpenAI"]
    SSE -->|No key set| SB["Built-in Sandbox Simulator"]
    UI -->|GET /api/health| H["Provider Readiness API"]
```

---

## Quick Start

```bash
git clone https://github.com/hafizbasem/nexus-llm-workbench.git
cd nexus-llm-workbench
npm ci
cp .env.example .env.local   # Optional: add provider keys, or run immediately in Sandbox Mode
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Docker Deployment

```bash
docker compose up --build
```

---

## Verification

```bash
npm run typecheck   # Strict tsc --noEmit
npm test            # Node native test runner
npm run build       # Production Next.js standalone build
```

---

## Contributing & Security

- Never commit `.env.local` or real API keys.
- See [CONTRIBUTING.md](CONTRIBUTING.md), [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md), and [SECURITY.md](SECURITY.md).

## License

Released under the [MIT License](LICENSE).
