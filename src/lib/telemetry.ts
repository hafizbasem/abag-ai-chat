import type { ModelSpec } from "./models";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  modelId?: string;
  createdAt: number;
  metrics?: MessageMetrics;
}

export interface MessageMetrics {
  promptTokens: number;
  completionTokens: number;
  ttftMs: number;
  totalMs: number;
  tokensPerSec: number;
  estimatedCostUsd: number;
  simulated?: boolean;
}

export interface Conversation {
  id: string;
  title: string;
  mode: "single" | "arena";
  primaryModelId: string;
  secondaryModelId: string;
  systemPrompt: string;
  temperature: number;
  maxTokens: number;
  pinned?: boolean;
  updatedAt: number;
  messages: ChatMessage[];
  arenaPairs?: ArenaTurn[];
}

export interface ArenaTurn {
  id: string;
  prompt: string;
  createdAt: number;
  leftModelId: string;
  rightModelId: string;
  leftContent: string;
  rightContent: string;
  leftMetrics?: MessageMetrics;
  rightMetrics?: MessageMetrics;
  winner?: "left" | "right" | "tie";
}

/**
 * Fast, dependency-free token estimator (~4 chars/token for English/code, adjusted for Unicode).
 */
export function estimateTokens(text: string): number {
  if (!text) return 0;
  const trimmed = text.trim();
  if (!trimmed) return 0;
  const words = trimmed.split(/\s+/).length;
  const charEst = Math.ceil(trimmed.length / 4);
  return Math.max(words, charEst);
}

export function estimateCostUsd(
  promptTokens: number,
  completionTokens: number,
  model: Pick<ModelSpec, "inputPerMillionUsd" | "outputPerMillionUsd">
): number {
  const inputCost = (promptTokens / 1_000_000) * model.inputPerMillionUsd;
  const outputCost = (completionTokens / 1_000_000) * model.outputPerMillionUsd;
  return Number((inputCost + outputCost).toFixed(6));
}

export function computeTokensPerSecond(completionTokens: number, totalMs: number): number {
  if (completionTokens <= 0 || totalMs <= 0) return 0;
  return Number((completionTokens / (totalMs / 1000)).toFixed(1));
}

export function exportConversationMarkdown(conv: Conversation): string {
  const lines: string[] = [
    `# ${conv.title}`,
    "",
    `- **Mode:** ${conv.mode === "arena" ? "Side-by-Side Arena" : "Single Chat"}`,
    `- **Primary Model:** \`${conv.primaryModelId}\``,
    conv.mode === "arena" ? `- **Secondary Model:** \`${conv.secondaryModelId}\`` : "",
    `- **Temperature:** ${conv.temperature} · **Max Tokens:** ${conv.maxTokens}`,
    `- **Exported:** ${new Date(conv.updatedAt).toISOString()}`,
    "",
    "---",
    "",
  ].filter(Boolean);

  if (conv.mode === "arena" && conv.arenaPairs?.length) {
    for (const pair of conv.arenaPairs) {
      lines.push(`## Prompt`, "", pair.prompt, "");
      lines.push(`### Left — \`${pair.leftModelId}\``, "", pair.leftContent, "");
      lines.push(`### Right — \`${pair.rightModelId}\``, "", pair.rightContent, "");
      if (pair.winner) lines.push(`> **Selected Winner:** ${pair.winner.toUpperCase()}`, "");
      lines.push("---", "");
    }
  } else {
    for (const m of conv.messages) {
      const heading = m.role === "user" ? "## User" : `## Assistant (\`${m.modelId ?? conv.primaryModelId}\`)`;
      lines.push(heading, "", m.content, "");
      if (m.metrics) {
        lines.push(
          `> *${m.metrics.completionTokens} tok · ${m.metrics.tokensPerSec} tok/s · TTFT ${m.metrics.ttftMs}ms · $${m.metrics.estimatedCostUsd.toFixed(5)}*`,
          ""
        );
      }
    }
  }
  return lines.join("\n");
}
