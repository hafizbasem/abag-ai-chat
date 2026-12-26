import { NextRequest } from "next/server";
import { findModel, type ModelSpec, type ProviderId } from "@/lib/models";
import {
  recordProviderFailure,
  recordProviderSuccess,
  resolveFailoverChain,
} from "@/lib/router";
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

function buildSandboxResponse(
  prompt: string,
  model: ModelSpec,
  systemPrompt: string,
  failoverNote?: string
): string {
  const shortPrompt = prompt.trim().slice(0, 180) || "empty prompt";
  const prefix = failoverNote ? `> ⚡ **Failover Notice:** ${failoverNote}\n\n` : "";

  if (model.id.includes("architect")) {
    return [
      `${prefix}### Architectural Blueprint (\`${model.label}\`)`,
      "",
      `Analyzed prompt: **"${shortPrompt}"**`,
      "",
      "1. **Resilient Multi-Provider Routing:** Requests resolve through a 3-strike Circuit-Breaker failover chain (`src/lib/router.ts`) with 60s automatic recovery.",
      "2. **Streaming SSE Telemetry:** Emits granular `delta` chunks plus final `TTFT`, `tok/s`, and exact per-million-token USD pricing.",
      "3. **Zero-Trust Secret Boundary:** Provider tokens stay strictly inside Node.js route handlers (`process.env.*`) and are never serialized to client bundles.",
      "",
      "```ts",
      "const chain = resolveFailoverChain(model.provider, configuredProviders);",
      "// Automatic fallback preserves streaming UX even during upstream outages",
      "```",
      "",
      `> *Active system profile:* \`${systemPrompt.slice(0, 80)}...\``,
    ].join("\n");
  }

  return [
    `${prefix}### Rapid Engineering Synthesis (\`${model.label}\`)`,
    "",
    `Prompt: **"${shortPrompt}"**`,
    "",
    "- **Streaming Pipeline:** Live `text/event-stream` over Web `ReadableStream`.",
    "- **Eval Lab & Arena:** Switch tabs above to benchmark models side-by-side or run automated rubric evaluations (`/api/eval`).",
    "- **Prompt Variables:** Use `{{variable}}` anywhere in the composer to generate instant parameterized inputs.",
    "",
    "```bash",
    "# Inspect live OpenAPI 3.1 schema",
    "curl http://localhost:3000/api/openapi | jq .paths",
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
    throw new Error(`Upstream error (${res.status}): ${errText.slice(0, 200)}`);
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
    throw new Error(`Anthropic API error (${res.status}): ${errText.slice(0, 200)}`);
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

  const configured: Record<ProviderId, boolean> = {
    sandbox: true,
    openrouter: Boolean(process.env.OPENROUTER_API_KEY),
    xai: Boolean(process.env.XAI_API_KEY),
    anthropic: Boolean(process.env.ANTHROPIC_API_KEY),
    openai: Boolean(process.env.OPENAI_API_KEY),
  };

  const chain = resolveFailoverChain(model.provider, configured);

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const startMs = Date.now();
      let ttftMs = 0;
      let outputText = "";
      let simulated = false;
      let usedProvider: ProviderId = chain[0] ?? "sandbox";
      let failoverNote: string | undefined;

      const emitDelta = (chunk: string) => {
        if (!ttftMs) ttftMs = Math.max(1, Date.now() - startMs);
        outputText += chunk;
        controller.enqueue(encodeSse("delta", { text: chunk }));
      };

      try {
        let succeeded = false;
        for (const provider of chain) {
          usedProvider = provider;
          if (provider === "sandbox") {
            simulated = true;
            const text = buildSandboxResponse(lastUserPrompt, model, systemPrompt, failoverNote);
            for (const tok of text.split(/(\s+)/)) {
              emitDelta(tok);
              await new Promise((r) => setTimeout(r, 12));
            }
            recordProviderSuccess("sandbox", Date.now() - startMs);
            succeeded = true;
            break;
          }

          try {
            const upstreamId = model.id.replace(/^(openrouter|xai|anthropic|openai)\//, "");
            if (provider === "openrouter" && process.env.OPENROUTER_API_KEY) {
              await streamOpenAiCompatible(
                "https://openrouter.ai/api/v1/chat/completions",
                process.env.OPENROUTER_API_KEY,
                model.provider === "openrouter" ? upstreamId : "openai/gpt-4o-mini",
                fullMessages,
                temperature,
                maxTokens,
                {
                  "HTTP-Referer": process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
                  "X-Title": "Nexus LLM Workbench",
                },
                emitDelta
              );
            } else if (provider === "xai" && process.env.XAI_API_KEY) {
              await streamOpenAiCompatible(
                "https://api.x.ai/v1/chat/completions",
                process.env.XAI_API_KEY,
                model.provider === "xai" ? upstreamId : "grok-3-mini",
                fullMessages,
                temperature,
                maxTokens,
                {},
                emitDelta
              );
            } else if (provider === "openai" && process.env.OPENAI_API_KEY) {
              await streamOpenAiCompatible(
                "https://api.openai.com/v1/chat/completions",
                process.env.OPENAI_API_KEY,
                model.provider === "openai" ? upstreamId : "gpt-4.1",
                fullMessages,
                temperature,
                maxTokens,
                {},
                emitDelta
              );
            } else if (provider === "anthropic" && process.env.ANTHROPIC_API_KEY) {
              await streamAnthropic(
                process.env.ANTHROPIC_API_KEY,
                model.provider === "anthropic" ? upstreamId : "claude-sonnet-4-20250514",
                systemPrompt,
                fullMessages,
                temperature,
                maxTokens,
                emitDelta
              );
            }
            recordProviderSuccess(provider, Date.now() - startMs);
            succeeded = true;
            break;
          } catch (providerErr) {
            recordProviderFailure(provider);
            failoverNote = `Provider '${provider}' failed (${providerErr instanceof Error ? providerErr.message.slice(0, 60) : "upstream error"}); routed via failover chain.`;
          }
        }

        if (!succeeded) {
          throw new Error("All providers in failover chain failed");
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
              routedProvider: usedProvider,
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
