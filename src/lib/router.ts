import type { ProviderId } from "./models";

export interface CircuitState {
  failures: number;
  openedAt: number | null;
  totalRequests: number;
  totalSuccess: number;
  avgLatencyMs: number;
}

const FAILURE_THRESHOLD = 3;
const COOLDOWN_MS = 60_000;

const circuits: Record<ProviderId, CircuitState> = {
  sandbox: { failures: 0, openedAt: null, totalRequests: 0, totalSuccess: 0, avgLatencyMs: 28 },
  openrouter: { failures: 0, openedAt: null, totalRequests: 0, totalSuccess: 0, avgLatencyMs: 0 },
  xai: { failures: 0, openedAt: null, totalRequests: 0, totalSuccess: 0, avgLatencyMs: 0 },
  anthropic: { failures: 0, openedAt: null, totalRequests: 0, totalSuccess: 0, avgLatencyMs: 0 },
  openai: { failures: 0, openedAt: null, totalRequests: 0, totalSuccess: 0, avgLatencyMs: 0 },
};

export function isProviderHealthy(provider: ProviderId, now = Date.now()): boolean {
  const st = circuits[provider];
  if (!st.openedAt) return true;
  if (now - st.openedAt >= COOLDOWN_MS) {
    st.openedAt = null;
    st.failures = 0;
    return true;
  }
  return false;
}

export function recordProviderSuccess(provider: ProviderId, latencyMs: number): void {
  const st = circuits[provider];
  st.failures = 0;
  st.openedAt = null;
  st.totalRequests += 1;
  st.totalSuccess += 1;
  st.avgLatencyMs =
    st.totalSuccess === 1
      ? Math.round(latencyMs)
      : Math.round(st.avgLatencyMs * 0.75 + latencyMs * 0.25);
}

export function recordProviderFailure(provider: ProviderId, now = Date.now()): void {
  const st = circuits[provider];
  st.totalRequests += 1;
  st.failures += 1;
  if (st.failures >= FAILURE_THRESHOLD) {
    st.openedAt = now;
  }
}

export function getRouterHealthSnapshot(): Record<ProviderId, CircuitState & { circuitOpen: boolean }> {
  const now = Date.now();
  return {
    sandbox: { ...circuits.sandbox, circuitOpen: !isProviderHealthy("sandbox", now) },
    openrouter: { ...circuits.openrouter, circuitOpen: !isProviderHealthy("openrouter", now) },
    xai: { ...circuits.xai, circuitOpen: !isProviderHealthy("xai", now) },
    anthropic: { ...circuits.anthropic, circuitOpen: !isProviderHealthy("anthropic", now) },
    openai: { ...circuits.openai, circuitOpen: !isProviderHealthy("openai", now) },
  };
}

/**
 * Resolves the highest-priority healthy provider for a requested model, falling back cleanly
 * to OpenRouter or built-in Sandbox if credentials are missing or a circuit breaker is open.
 */
export function resolveFailoverChain(
  preferred: ProviderId,
  configured: Record<ProviderId, boolean>
): ProviderId[] {
  const order: ProviderId[] = [preferred, "openrouter", "openai", "anthropic", "xai", "sandbox"];
  const seen = new Set<ProviderId>();
  const chain: ProviderId[] = [];
  for (const p of order) {
    if (seen.has(p)) continue;
    seen.add(p);
    if (configured[p] && isProviderHealthy(p)) {
      chain.push(p);
    }
  }
  if (!chain.includes("sandbox")) chain.push("sandbox");
  return chain;
}

export function resetCircuitsForTest(): void {
  (Object.keys(circuits) as ProviderId[]).forEach((k) => {
    circuits[k] = {
      failures: 0,
      openedAt: null,
      totalRequests: 0,
      totalSuccess: 0,
      avgLatencyMs: k === "sandbox" ? 28 : 0,
    };
  });
}
