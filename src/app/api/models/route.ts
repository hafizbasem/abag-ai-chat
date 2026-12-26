import { NextResponse } from "next/server";
import { MODEL_CATALOG } from "@/lib/models";

export const runtime = "nodejs";

export async function GET() {
  const configured = {
    sandbox: true,
    openrouter: Boolean(process.env.OPENROUTER_API_KEY),
    xai: Boolean(process.env.XAI_API_KEY),
    anthropic: Boolean(process.env.ANTHROPIC_API_KEY),
    openai: Boolean(process.env.OPENAI_API_KEY),
  };

  const models = MODEL_CATALOG.map((m) => ({
    ...m,
    available: configured[m.provider],
  }));

  return NextResponse.json({ models, configured });
}
