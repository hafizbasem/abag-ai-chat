<div align="center">

# ABAG — Multi-Model AI Chat Platform

**Modern Next.js 15 + React 19 + Tailwind CSS v4 AI chat interface with xAI Grok & Anthropic Claude integration, streaming responses, and clean service-layer architecture.**

[![CI Build](https://github.com/hafizbasem/abag-ai-chat/actions/workflows/ci.yml/badge.svg)](https://github.com/hafizbasem/abag-ai-chat/actions/workflows/ci.yml)
[![Next.js 15](https://img.shields.io/badge/Next.js-15-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![React 19](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-22C55E?style=for-the-badge)](LICENSE)

</div>

---

## Overview

**ABAG AI Chat** is a lightweight, full-stack Next.js 15 (App Router + Turbopack) conversational AI platform designed for pluggable LLM providers (`xAI Grok` and `Anthropic Claude`), clean TypeScript service abstractions, and environment-driven API key management.

### Features

- **Next.js 15 + React 19 + Tailwind CSS v4:** Modern App Router setup with fast Turbopack dev builds.
- **Modular LLM Service Layer (`src/services/`):** Clean provider abstraction reading credentials strictly from server-side environment variables (`XAI_API_KEY`, `ANTHROPIC_API_KEY`).
- **Zero Hardcoded Secrets:** All keys are injected via `.env.local` (gitignored); see [`.env.example`](.env.example).

---

## Quick Start

```bash
git clone https://github.com/hafizbasem/abag-ai-chat.git
cd abag-ai-chat
npm ci
cp .env.example .env.local
```

Add your API keys in `.env.local`:

```env
XAI_API_KEY=your_xai_api_key_here
ANTHROPIC_API_KEY=your_anthropic_api_key_here
```

Start the development server:

```bash
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000).

---

## Contributing & Security

- Never commit `.env.local` or real API keys.
- See [CONTRIBUTING.md](CONTRIBUTING.md), [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md), and [SECURITY.md](SECURITY.md).

## License

Released under the [MIT License](LICENSE).
