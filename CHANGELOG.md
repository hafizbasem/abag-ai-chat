# Changelog

## v3.0.0 — Interactive Eval Lab, Wired Failover Router, Prompt Variables & Live Playground
- **Wired Circuit-Breaker Failover into `/api/chat`:** Upstream provider errors now increment failure streaks, open 60s circuit breakers, and seamlessly fail over through the healthy chain (`resolveFailoverChain`).
- **Interactive Eval Lab Mode (`Workbench.tsx`):** Run automated rubric benchmarks across Architecture, Security, JSON Schema, and Reasoning suites right inside the UI with live ranked leaderboards.
- **Dynamic `{{variable}}` Prompt Templates:** Typing `{{key}}` in the composer automatically spawns inline parameter fields with live token recalculation.
- **Rich Code-Block Renderer & Session Cost Meter:** Fenced code blocks render with language headers and 1-click copy buttons; header tracks cumulative session tokens and USD spend.
- **Live GitHub Pages Interactive Playground (`docs/index.html`):** Zero-install browser preview of the Arena, Eval Lab, and Circuit-Breaker Simulator.
- **Automated Release Packaging (`.github/workflows/release.yml`):** Auto-attaches signed SHA-256 ZIP bundles to every `v*` GitHub Release.

## v2.5.0 — Failover Router, Automated Eval API & OpenAPI 3.1
- Added `src/lib/router.ts`, `src/lib/evals.ts`, `POST /api/eval`, `GET /api/openapi`, and `docs/ARCHITECTURE.md`.

## v2.0.0 — Next.js 15 + React 19 Rebuild
- Rebuilt from scratch with strict TypeScript, true SSE streaming, Side-by-Side Model Arena, 8 System Prompt presets, and standalone Docker support.
