export interface EvalCase {
  id: string;
  suite: "architecture" | "security" | "json_schema" | "reasoning";
  title: string;
  prompt: string;
  mustInclude: readonly string[];
  requireCodeBlock?: boolean;
  requireJson?: boolean;
}

export interface EvalGrade {
  caseId: string;
  title: string;
  score: number;
  passed: boolean;
  matchedTerms: number;
  totalTerms: number;
  latencyMs: number;
  tokens: number;
  estimatedCostUsd: number;
}

export const EVAL_SUITES: readonly EvalCase[] = [
  {
    id: "arch-01",
    suite: "architecture",
    title: "Zero-Downtime Schema Migration",
    prompt: "Outline a zero-downtime expand-and-contract database migration strategy with rollback guardrails.",
    mustInclude: ["expand", "contract", "backfill", "rollback"],
  },
  {
    id: "arch-02",
    suite: "architecture",
    title: "Circuit Breaker & Failover Design",
    prompt: "Design a multi-provider LLM router with circuit breaker cooldown and streaming SSE backpressure.",
    mustInclude: ["circuit", "failover", "stream", "latency"],
    requireCodeBlock: true,
  },
  {
    id: "sec-01",
    suite: "security",
    title: "Secret Hygiene & SSRF Defense",
    prompt: "List critical controls to prevent SSRF and API key exfiltration in a Next.js AI gateway.",
    mustInclude: ["env", "allowlist", "redaction", "server"],
  },
  {
    id: "json-01",
    suite: "json_schema",
    title: "Strict JSON Structured Output",
    prompt: 'Return strict JSON with keys "status", "riskLevel", and "controls" (array of strings).',
    mustInclude: ["status", "riskLevel", "controls"],
    requireJson: true,
  },
  {
    id: "reas-01",
    suite: "reasoning",
    title: "Tail-Latency Trade-Off Analysis",
    prompt: "Compare p99 tail latency of SQLite WAL vs PostgreSQL connection pooling for edge workloads.",
    mustInclude: ["wal", "p99", "pool", "concurrency"],
  },
];

export function gradeEvalOutput(
  testCase: EvalCase,
  output: string,
  latencyMs: number,
  tokens: number,
  estimatedCostUsd: number
): EvalGrade {
  const low = output.toLowerCase();
  let matched = 0;
  for (const term of testCase.mustInclude) {
    if (low.includes(term.toLowerCase())) matched += 1;
  }
  const termRatio = testCase.mustInclude.length ? matched / testCase.mustInclude.length : 1;
  let bonusPenalty = 0;
  if (testCase.requireCodeBlock && !output.includes("```")) bonusPenalty -= 0.15;
  if (testCase.requireJson) {
    const jsonMatch = output.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      bonusPenalty -= 0.25;
    } else {
      try {
        JSON.parse(jsonMatch[0]);
      } catch {
        bonusPenalty -= 0.2;
      }
    }
  }
  const score = Math.max(0, Math.min(100, Math.round((termRatio + bonusPenalty) * 100)));
  return {
    caseId: testCase.id,
    title: testCase.title,
    score,
    passed: score >= 75,
    matchedTerms: matched,
    totalTerms: testCase.mustInclude.length,
    latencyMs,
    tokens,
    estimatedCostUsd,
  };
}
