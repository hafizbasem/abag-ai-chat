import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function GET() {
  return NextResponse.json({
    openapi: "3.1.0",
    info: {
      title: "Nexus LLM Workbench API",
      version: "2.5.0",
      description:
        "Multi-provider SSE streaming LLM gateway, Side-by-Side Arena engine, circuit-breaker failover router, and automated evaluation harness.",
    },
    paths: {
      "/api/chat": {
        post: {
          summary: "Stream a multi-provider completion over Server-Sent Events (SSE)",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    modelId: { type: "string", example: "openrouter/anthropic/claude-sonnet-4" },
                    systemPrompt: { type: "string" },
                    temperature: { type: "number", minimum: 0, maximum: 2 },
                    maxTokens: { type: "integer", minimum: 64, maximum: 8192 },
                    messages: { type: "array", items: { type: "object" } },
                  },
                },
              },
            },
          },
          responses: {
            "200": { description: "SSE stream emitting delta, done (with TTFT/tok-s/USD metrics), and error events" },
          },
        },
      },
      "/api/eval": {
        post: {
          summary: "Execute automated multi-model evaluation harness and return ranked leaderboard",
          responses: { "200": { description: "Scored model leaderboard with pass rates and latency telemetry" } },
        },
      },
      "/api/models": {
        get: {
          summary: "List supported models, context windows, USD pricing, and live provider readiness",
          responses: { "200": { description: "Model catalog array" } },
        },
      },
      "/api/health": {
        get: {
          summary: "Service health, provider key readiness booleans, and circuit-breaker telemetry",
          responses: { "200": { description: "Health & router circuit snapshot" } },
        },
      },
    },
  });
}
