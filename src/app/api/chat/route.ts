import { NextRequest } from "next/server";
import { findModel, type ModelSpec } from "@/lib/models";
import { computeTokensPerSecond, estimateCostUsd, estimateTokens } from "@/lib/telemetry";

export const runtime = "nodejs";

interface IncomingMessage {
  role: "user" | "assistant" | "system";
  content: string;
}

interface ChatPayload {
  modelId?: string;
  messages?: IncomingMessage[];
  systemPrompt?: string;
  temperature?: number;
  maxTokens?: number;
}

function encodeSse(event: string, data: unknown): Uint8Array {
  return new TextEncoder().encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
}

function buildSandboxResponse(prompt: string, model: ModelSpec, systemPrompt: string): string {
  const shortPrompt = prompt.trim().slice(0, 160) || "empty prompt";
  if (model.id.includes("architect")) {
    return [
      `### Architectural Analysis (\`${model.label}\`)`,
      "",
      `Analyzed request: **"${shortPrompt}"**`,
      "",
      "1. **System Boundary & Modularity:** Isolate provider adapters behind a typed streaming interface so swapping OpenRouter, xAI, OpenAI, or Anthropic never leaks provider-specific JSON into UI state.",
      "2. **Observability & Cost Control:** Compute TTFT, throughput (`tok/s`), and per-turn USD estimates on every stream completion event.",
      "3. **Security Hygiene:** Keep all API keys strictly in server-side environment variables (`.env.local`), never bundled into client assets.",
      "",
      "```ts",
      "export interface StreamChunk { delta: string; ttftMs?: number; }",
      "```",
      "",
      `> *Active system profile:* \`${systemPrompt.slice(0, 72)}...\``,
      "> *Tip:* Add `OPENROUTER_API_KEY`, `XAI_API_KEY`, `ANTHROPIC_API_KEY`, or `OPENAI_API_KEY` in `.env.local` to stream live frontier models.",
    ].join("\n");
  }

  return [
    `### Fast Response (\`${model.label}\`)`,
    "",
    `Received: **"${shortPrompt}"**`,
    "",
    "- **Streaming SSE Pipeline:** Active and emitting live token chunks over `text/event-stream`.",
    "- **Arena Ready:** Switch to **Arena Mode** in the top bar to benchmark two models side-by-side on latency, throughput, and output quality.",
    "- **Zero-Key Sandbox Mode:** Running deterministically offline with zero external credentials required.",
    "",
    "```bash",
    "# Enable live providers in .env.local",
    "OPENROUTER_API_KEY=sk-or-...",
    "```",
  ].join("\n");
}

async function streamOpenAiCompatible(
  endpoint: string,
  apiKey: string,
  upstreamModel: string,
  messages: IncomingMessage[],
  temperature: number,
  maxTokens: number,
  extraHeaders: Record<string, string>,
  onDelta: (chunk: string) => void
): Promise<void> {
  const res = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
      ...extraHeaders,
    },
    body: JSON.stringify({
      model: upstreamModel,
      messages,
      temperature,
      max_tokens: maxTokens,
      stream: true,
    }),
  });

  if (!res.ok || !res.body) {
    const errText = await res.text().catch(() => res.statusText);
    throw new Error(`Upstream provider error (${res.status}): ${errText.slice(0, 240)}`);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const raw of lines) {
      const line = raw.trim();
      if (!line.startsWith("data:")) continue;
      const payload = line.slice(5).trim();
      if (!payload || payload === "[DONE]") continue;
      try {
        const parsed = JSON.parse(payload) as {
          choices?: Array<{ delta?: { content?: string } }>;
        };
        const delta = parsed.choices?.[0]?.delta?.content;
        if (delta) onDelta(delta);
      } catch {
        // Ignore partial keepalive lines
      }
    }
  }
}

async function streamAnthropic(
  apiKey: string,
  upstreamModel: string,
  systemPrompt: string,
  messages: IncomingMessage[],
  temperature: number,
  maxTokens: number,
  onDelta: (chunk: string) => void
): Promise<void> {
  const userMessages = messages.filter((m) => m.role !== "system");
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: upstreamModel,
      system: systemPrompt,
      messages: userMessages,
      temperature,
      max_tokens: maxTokens,
      stream: true,
    }),
  });

  if (!res.ok || !res.body) {
    const errText = await res.text().catch(() => res.statusText);
    throw new Error(`Anthropic API error (${res.status}): ${errText.slice(0, 240)}`);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const raw of lines) {
      const line = raw.trim();
      if (!line.startsWith("data:")) continue;
      const payload = line.slice(5).trim();
      if (!payload) continue;
      try {
        const parsed = JSON.parse(payload) as {
          type?: string;
          delta?: { text?: string };
        };
        if (parsed.type === "content_block_delta" && parsed.delta?.text) {
          onDelta(parsed.delta.text);
        }
      } catch {
        // Ignore non-delta SSE frames
      }
    }
  }
}

export async function POST(req: NextRequest) {
  let body: ChatPayload;
  try {
    body = (await req.json()) as ChatPayload;
  } catch {
    return new Response(JSON.stringify({ error: "Invalid JSON payload" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const model = findModel(body.modelId ?? "sandbox/nexus-sim-fast");
  const systemPrompt = (body.systemPrompt ?? "You are a helpful AI assistant.").slice(0, 8000);
  const temperature = Math.min(2, Math.max(0, Number(body.temperature ?? 0.7)));
  const maxTokens = Math.min(8192, Math.max(64, Number(body.maxTokens ?? 1500)));
  const incoming = Array.isArray(body.messages) ? body.messages.slice(-24) : [];
  const lastUserPrompt = [...incoming].reverse().find((m) => m.role === "user")?.content ?? "";

  const fullMessages: IncomingMessage[] = [
    { role: "system", content: systemPrompt },
    ...incoming.filter((m) => m.role !== "system"),
  ];
  const promptTokens = estimateTokens(fullMessages.map((m) => m.content).join("\n"));

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const startMs = Date.now();
      let ttftMs = 0;
      let outputText = "";
      let simulated = false;

      const emitDelta = (chunk: string) => {
        if (!ttftMs) ttftMs = Math.max(1, Date.now() - startMs);
        outputText += chunk;
        controller.enqueue(encodeSse("delta", { text: chunk }));
      };

      try {
        const openRouterKey = process.env.OPENROUTER_API_KEY;
        const xaiKey = process.env.XAI_API_KEY;
        const anthropicKey = process.env.ANTHROPIC_API_KEY;
        const openaiKey = process.env.OPENAI_API_KEY;

        if (model.provider === "openrouter" && openRouterKey) {
          const upstreamId = model.id.replace(/^openrouter\//, "");
          await streamOpenAiCompatible(
            "https://openrouter.ai/api/v1/chat/completions",
            openRouterKey,
            upstreamId,
            fullMessages,
            temperature,
            maxTokens,
            {
              "HTTP-Referer": process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
              "X-Title": "Nexus LLM Workbench",
            },
            emitDelta
          );
        } else if (model.provider === "xai" && xaiKey) {
          const upstreamId = model.id.replace(/^xai\//, "");
          await streamOpenAiCompatible(
            "https://api.x.ai/v1/chat/completions",
            xaiKey,
            upstreamId,
            fullMessages,
            temperature,
            maxTokens,
            {},
            emitDelta
          );
        } else if (model.provider === "openai" && openaiKey) {
          const upstreamId = model.id.replace(/^openai\//, "");
          await streamOpenAiCompatible(
            "https://api.openai.com/v1/chat/completions",
            openaiKey,
            upstreamId,
            fullMessages,
            temperature,
            maxTokens,
            {},
            emitDelta
          );
        } else if (model.provider === "anthropic" && anthropicKey) {
          const upstreamId = model.id.replace(/^anthropic\//, "");
          await streamAnthropic(
            anthropicKey,
            upstreamId,
            systemPrompt,
            fullMessages,
            temperature,
            maxTokens,
            emitDelta
          );
        } else {
          // Zero-key fallback / Sandbox streaming simulator
          simulated = true;
          const text = buildSandboxResponse(lastUserPrompt, model, systemPrompt);
          const tokens = text.split(/(\s+)/);
          for (const tok of tokens) {
            emitDelta(tok);
            await new Promise((r) => setTimeout(r, 14));
          }
        }

        const totalMs = Math.max(1, Date.now() - startMs);
        const completionTokens = estimateTokens(outputText);
        controller.enqueue(
          encodeSse("done", {
            metrics: {
              promptTokens,
              completionTokens,
              ttftMs: ttftMs || totalMs,
              totalMs,
              tokensPerSec: computeTokensPerSecond(completionTokens, totalMs),
              estimatedCostUsd: simulated ? 0 : estimateCostUsd(promptTokens, completionTokens, model),
              simulated,
            },
          })
        );
      } catch (err) {
        const message = err instanceof Error ? err.message : "Streaming request failed";
        controller.enqueue(encodeSse("error", { message }));
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
