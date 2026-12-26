export type ProviderId = "sandbox" | "openrouter" | "xai" | "anthropic" | "openai";

export interface ModelSpec {
  id: string;
  label: string;
  provider: ProviderId;
  providerName: string;
  contextWindow: number;
  inputPerMillionUsd: number;
  outputPerMillionUsd: number;
  tier: "sandbox" | "fast" | "flagship" | "reasoning";
  capabilities: readonly string[];
  description: string;
}

export const MODEL_CATALOG: readonly ModelSpec[] = [
  {
    id: "sandbox/nexus-sim-fast",
    label: "Nexus Sandbox Fast (Zero-Key)",
    provider: "sandbox",
    providerName: "Built-in Sandbox",
    contextWindow: 128_000,
    inputPerMillionUsd: 0,
    outputPerMillionUsd: 0,
    tier: "sandbox",
    capabilities: ["streaming", "code", "offline-demo"],
    description: "Instant deterministic SSE simulator for testing Arena, streaming, and telemetry with zero API keys.",
  },
  {
    id: "sandbox/nexus-sim-architect",
    label: "Nexus Sandbox Architect (Zero-Key)",
    provider: "sandbox",
    providerName: "Built-in Sandbox",
    contextWindow: 200_000,
    inputPerMillionUsd: 0,
    outputPerMillionUsd: 0,
    tier: "sandbox",
    capabilities: ["streaming", "architecture", "offline-demo"],
    description: "Structured engineering & architecture response simulator ideal for side-by-side Arena comparisons.",
  },
  {
    id: "openrouter/anthropic/claude-sonnet-4",
    label: "Claude Sonnet 4 (OpenRouter)",
    provider: "openrouter",
    providerName: "OpenRouter",
    contextWindow: 200_000,
    inputPerMillionUsd: 3.0,
    outputPerMillionUsd: 15.0,
    tier: "flagship",
    capabilities: ["streaming", "code", "reasoning"],
    description: "Balanced frontier engineering and writing model routed through OpenRouter.",
  },
  {
    id: "openrouter/google/gemini-2.5-pro",
    label: "Gemini 2.5 Pro (OpenRouter)",
    provider: "openrouter",
    providerName: "OpenRouter",
    contextWindow: 1_000_000,
    inputPerMillionUsd: 1.25,
    outputPerMillionUsd: 10.0,
    tier: "reasoning",
    capabilities: ["streaming", "reasoning", "long-context"],
    description: "Long-context reasoning powerhouse routed through OpenRouter.",
  },
  {
    id: "openrouter/deepseek/deepseek-r1",
    label: "DeepSeek R1 (OpenRouter)",
    provider: "openrouter",
    providerName: "OpenRouter",
    contextWindow: 128_000,
    inputPerMillionUsd: 0.55,
    outputPerMillionUsd: 2.19,
    tier: "reasoning",
    capabilities: ["streaming", "reasoning", "code"],
    description: "High-efficiency open-weights reasoning model via OpenRouter.",
  },
  {
    id: "xai/grok-4",
    label: "Grok 4 (xAI)",
    provider: "xai",
    providerName: "xAI",
    contextWindow: 256_000,
    inputPerMillionUsd: 3.0,
    outputPerMillionUsd: 15.0,
    tier: "flagship",
    capabilities: ["streaming", "reasoning", "code"],
    description: "Direct xAI Grok endpoint with high-speed reasoning and coding capability.",
  },
  {
    id: "xai/grok-3-mini",
    label: "Grok 3 Mini (xAI)",
    provider: "xai",
    providerName: "xAI",
    contextWindow: 131_072,
    inputPerMillionUsd: 0.3,
    outputPerMillionUsd: 0.5,
    tier: "fast",
    capabilities: ["streaming", "fast"],
    description: "Low-latency, cost-efficient xAI model for rapid iteration.",
  },
  {
    id: "anthropic/claude-sonnet-4-20250514",
    label: "Claude Sonnet 4 (Direct)",
    provider: "anthropic",
    providerName: "Anthropic",
    contextWindow: 200_000,
    inputPerMillionUsd: 3.0,
    outputPerMillionUsd: 15.0,
    tier: "flagship",
    capabilities: ["streaming", "code", "reasoning"],
    description: "Direct Anthropic Messages API with native SSE streaming.",
  },
  {
    id: "openai/gpt-4.1",
    label: "GPT-4.1 (OpenAI)",
    provider: "openai",
    providerName: "OpenAI",
    contextWindow: 1_000_000,
    inputPerMillionUsd: 2.0,
    outputPerMillionUsd: 8.0,
    tier: "flagship",
    capabilities: ["streaming", "code", "long-context"],
    description: "Direct OpenAI Chat Completions API with million-token context.",
  },
];

export function findModel(modelId: string): ModelSpec {
  return MODEL_CATALOG.find((m) => m.id === modelId) ?? MODEL_CATALOG[0];
}
