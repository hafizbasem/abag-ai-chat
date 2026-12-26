# Architecture — Nexus LLM Workbench v2.5

## Design Philosophy

Nexus LLM Workbench is engineered as a **zero-bloat, strict-TypeScript LLM gateway & evaluation studio** built on Next.js 15 App Router. Rather than hiding provider calls behind heavy third-party SDK abstractions, every upstream provider streams through native `fetch()` + Web `ReadableStream` over standardized `text/event-stream` (SSE) frames.

## System Topology

```mermaid
flowchart TB
    subgraph Client["Browser Client (React 19 + Tailwind v4)"]
        SC["Single Chat Mode"]
        AR["Side-by-Side Arena Mode"]
        EV["Batch Eval Harness"]
        LS["Local Persistence & MD/JSON Export"]
    end

    subgraph Edge["Next.js 15 Route Handlers (Node 22)"]
        CHAT["POST /api/chat<br/>SSE Streamer"]
        EVAL["POST /api/eval<br/>Rubric Grader"]
        MOD["GET /api/models"]
        HLTH["GET /api/health<br/>Circuit Telemetry"]
        OAPI["GET /api/openapi<br/>OpenAPI 3.1"]
    end

    subgraph Core["Core Libraries (src/lib/)"]
        RTR["router.ts<br/>Circuit Breaker & Failover"]
        TEL["telemetry.ts<br/>TTFT, Tok/s & Cost Estimator"]
        CAT["models.ts & prompts.ts"]
    end

    Client --> Edge
    Edge --> Core
    CHAT --> OR["OpenRouter"]
    CHAT --> XAI["xAI Grok"]
    CHAT --> ANT["Anthropic Claude"]
    CHAT --> OAI["OpenAI"]
    CHAT --> SB["Zero-Key Sandbox"]
```

## Key Engineering Invariants

1. **Zero Client-Side Secret Exposure:** API keys are read strictly inside Node.js route handlers (`process.env.*`). `/api/health` exposes only boolean readiness flags.
2. **Circuit-Breaker Failover (`src/lib/router.ts`):** After 3 consecutive upstream errors, a provider's circuit opens for 60 seconds and routes cleanly through the failover chain without hanging the UI.
3. **Deterministic Zero-Key Sandbox:** Evaluators and CI runners can verify full SSE streaming, Side-by-Side Arena voting, and Batch Evals without provisioning paid API credentials.
4. **Standalone Containerization:** `next.config.ts` sets `output: "standalone"` with a non-root Alpine Docker image.
