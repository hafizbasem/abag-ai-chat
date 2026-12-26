import { NextResponse } from "next/server";
import { getRouterHealthSnapshot } from "@/lib/router";

export const runtime = "nodejs";

export async function GET() {
  return NextResponse.json({
    ok: true,
    service: "nexus-llm-workbench",
    version: "2.5.0",
    timestamp: new Date().toISOString(),
    providers: {
      sandbox: true,
      openrouter: Boolean(process.env.OPENROUTER_API_KEY),
      xai: Boolean(process.env.XAI_API_KEY),
      anthropic: Boolean(process.env.ANTHROPIC_API_KEY),
      openai: Boolean(process.env.OPENAI_API_KEY),
    },
    circuits: getRouterHealthSnapshot(),
  });
}
