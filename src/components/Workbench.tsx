"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  Check,
  Columns2,
  Copy,
  Download,
  FlaskConical,
  MessageSquare,
  Play,
  Plus,
  Search,
  Send,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Square,
  Trash2,
  Trophy,
  Upload,
} from "lucide-react";
import { MODEL_CATALOG, findModel } from "@/lib/models";
import { PROMPT_PRESETS } from "@/lib/prompts";
import {
  estimateTokens,
  exportConversationMarkdown,
  type ArenaTurn,
  type ChatMessage,
  type Conversation,
  type MessageMetrics,
} from "@/lib/telemetry";

const STORAGE_KEY = "nexus_llm_workbench_v3";

interface EvalLeaderboardRow {
  modelId: string;
  label: string;
  provider: string;
  avgScore: number;
  passRate: number;
  avgLatencyMs: number;
  totalCostUsd: number;
  grades: Array<{
    caseId: string;
    title: string;
    score: number;
    passed: boolean;
    matchedTerms: number;
    totalTerms: number;
    latencyMs: number;
  }>;
}

interface CircuitTelemetry {
  failures: number;
  circuitOpen: boolean;
  totalRequests: number;
  totalSuccess: number;
  avgLatencyMs: number;
}

function createId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function createInitialConversation(mode: "single" | "arena" = "single"): Conversation {
  return {
    id: createId(),
    title: mode === "arena" ? "New Model Arena" : "New Conversation",
    mode,
    primaryModelId: MODEL_CATALOG[0].id,
    secondaryModelId: MODEL_CATALOG[1].id,
    systemPrompt: PROMPT_PRESETS[0].systemPrompt,
    temperature: 0.7,
    maxTokens: 1500,
    updatedAt: Date.now(),
    messages: [],
    arenaPairs: [],
  };
}

function extractTemplateVars(text: string): string[] {
  const matches = text.match(/\{\{([a-zA-Z0-9_-]{1,32})\}\}/g) ?? [];
  return Array.from(new Set(matches.map((m) => m.slice(2, -2))));
}

function substituteTemplateVars(text: string, values: Record<string, string>): string {
  return text.replace(/\{\{([a-zA-Z0-9_-]{1,32})\}\}/g, (full, key: string) =>
    values[key]?.trim() ? values[key].trim() : full
  );
}

function RichMessageContent({ content }: { content: string }) {
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const parts = useMemo(() => content.split(/(```[\s\S]*?```)/g), [content]);

  return (
    <div className="space-y-2.5 text-sm leading-relaxed text-slate-100">
      {parts.map((part, idx) => {
        if (part.startsWith("```") && part.endsWith("```")) {
          const inner = part.slice(3, -3);
          const firstNl = inner.indexOf("\n");
          const lang = firstNl > -1 ? inner.slice(0, firstNl).trim() || "code" : "code";
          const code = firstNl > -1 ? inner.slice(firstNl + 1) : inner;
          return (
            <div key={idx} className="overflow-hidden rounded-xl border border-slate-700/80 bg-[#050811]">
              <div className="flex items-center justify-between border-b border-slate-800 px-3 py-1.5 text-[11px] text-slate-400">
                <span className="font-mono uppercase">{lang}</span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(code).catch(() => {});
                    setCopiedIdx(idx);
                    setTimeout(() => setCopiedIdx(null), 1400);
                  }}
                  className="inline-flex items-center gap-1 hover:text-white"
                >
                  {copiedIdx === idx ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                  {copiedIdx === idx ? "Copied" : "Copy code"}
                </button>
              </div>
              <pre className="overflow-x-auto p-3 font-mono text-xs text-cyan-100">{code}</pre>
            </div>
          );
        }
        return (
          <div key={idx} className="whitespace-pre-wrap">
            {part}
          </div>
        );
      })}
    </div>
  );
}

async function consumeSseStream(
  payload: Record<string, unknown>,
  signal: AbortSignal,
  onDelta: (delta: string) => void,
  onDone: (metrics: MessageMetrics) => void
): Promise<void> {
  const res = await fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    signal,
  });

  if (!res.ok || !res.body) {
    throw new Error(`HTTP ${res.status}`);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let currentEvent = "message";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const raw of lines) {
      const line = raw.trimEnd();
      if (line.startsWith("event:")) {
        currentEvent = line.slice(6).trim();
      } else if (line.startsWith("data:")) {
        const rawData = line.slice(5).trim();
        if (!rawData) continue;
        const parsed = JSON.parse(rawData) as {
          text?: string;
          metrics?: MessageMetrics;
          message?: string;
        };
        if (currentEvent === "delta" && parsed.text) {
          onDelta(parsed.text);
        } else if (currentEvent === "done" && parsed.metrics) {
          onDone(parsed.metrics);
        } else if (currentEvent === "error") {
          throw new Error(parsed.message ?? "Stream error");
        }
      }
    }
  }
}

export default function Workbench() {
  const [conversations, setConversations] = useState<Conversation[]>(() => [
    createInitialConversation("single"),
  ]);
  const [activeId, setActiveId] = useState<string>("");
  const [workspaceView, setWorkspaceView] = useState<"chat" | "evals">("chat");
  const [input, setInput] = useState("");
  const [varValues, setVarValues] = useState<Record<string, string>>({});
  const [search, setSearch] = useState("");
  const [showSettings, setShowSettings] = useState(true);
  const [streaming, setStreaming] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [providerStatus, setProviderStatus] = useState<Record<string, boolean>>({ sandbox: true });
  const [circuits, setCircuits] = useState<Record<string, CircuitTelemetry>>({});

  // Eval Lab State
  const [evalSuite, setEvalSuite] = useState<string>("all");
  const [evalRunning, setEvalRunning] = useState(false);
  const [evalResults, setEvalResults] = useState<EvalLeaderboardRow[]>([]);

  const abortRef = useRef<AbortController | null>(null);
  const searchRef = useRef<HTMLInputElement | null>(null);
  const importRef = useRef<HTMLInputElement | null>(null);

  const refreshHealth = () => {
    fetch("/api/health")
      .then((r) => r.json())
      .then((d: { providers?: Record<string, boolean>; circuits?: Record<string, CircuitTelemetry> }) => {
        if (d.providers) setProviderStatus(d.providers);
        if (d.circuits) setCircuits(d.circuits);
      })
      .catch(() => {});
  };

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Conversation[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          setConversations(parsed);
          setActiveId(parsed[0].id);
          return;
        }
      }
    } catch {
      // Ignore corrupt local state
    }
    setActiveId((prev) => prev || conversations[0].id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!activeId && conversations[0]) setActiveId(conversations[0].id);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(conversations.slice(0, 50)));
    } catch {
      // Ignore storage quota errors
    }
  }, [conversations, activeId]);

  useEffect(() => {
    refreshHealth();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchRef.current?.focus();
      } else if (e.key === "Escape" && streaming) {
        abortRef.current?.abort();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [streaming]);

  const activeConv = useMemo(
    () => conversations.find((c) => c.id === activeId) ?? conversations[0],
    [conversations, activeId]
  );

  const filteredConversations = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter((c) => c.title.toLowerCase().includes(q));
  }, [conversations, search]);

  const detectedVars = useMemo(() => extractTemplateVars(input), [input]);

  const sessionTotals = useMemo(() => {
    let tokens = 0;
    let cost = 0;
    for (const c of conversations) {
      for (const m of c.messages) {
        if (m.metrics) {
          tokens += m.metrics.promptTokens + m.metrics.completionTokens;
          cost += m.metrics.estimatedCostUsd;
        }
      }
      for (const p of c.arenaPairs ?? []) {
        if (p.leftMetrics) {
          tokens += p.leftMetrics.promptTokens + p.leftMetrics.completionTokens;
          cost += p.leftMetrics.estimatedCostUsd;
        }
        if (p.rightMetrics) {
          tokens += p.rightMetrics.promptTokens + p.rightMetrics.completionTokens;
          cost += p.rightMetrics.estimatedCostUsd;
        }
      }
    }
    return { tokens, cost };
  }, [conversations]);

  const updateActive = (mutator: (c: Conversation) => Conversation) => {
    setConversations((prev) =>
      prev.map((c) => (c.id === activeConv.id ? mutator({ ...c, updatedAt: Date.now() }) : c))
    );
  };

  const handleNewConversation = (mode: "single" | "arena") => {
    const fresh = createInitialConversation(mode);
    setConversations((prev) => [fresh, ...prev]);
    setActiveId(fresh.id);
    setWorkspaceView("chat");
  };

  const handleDelete = (id: string) => {
    setConversations((prev) => {
      const next = prev.filter((c) => c.id !== id);
      if (next.length === 0) {
        const fresh = createInitialConversation("single");
        setActiveId(fresh.id);
        return [fresh];
      }
      if (id === activeId) setActiveId(next[0].id);
      return next;
    });
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const handleExportMarkdown = () => {
    const md = exportConversationMarkdown(activeConv);
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${activeConv.title.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "nexus-chat"}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(conversations, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `nexus-workbench-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    file
      .text()
      .then((txt) => {
        const parsed = JSON.parse(txt) as Conversation[];
        if (Array.isArray(parsed) && parsed.length > 0 && parsed[0].id) {
          setConversations(parsed);
          setActiveId(parsed[0].id);
        }
      })
      .catch(() => {});
    e.target.value = "";
  };

  const handleRunEval = async () => {
    setEvalRunning(true);
    try {
      const res = await fetch("/api/eval", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          suite: evalSuite,
          modelIds: [
            activeConv.primaryModelId,
            activeConv.secondaryModelId,
            "openrouter/anthropic/claude-sonnet-4",
          ],
        }),
      });
      const data = (await res.json()) as { leaderboard?: EvalLeaderboardRow[] };
      setEvalResults(data.leaderboard ?? []);
    } finally {
      setEvalRunning(false);
    }
  };

  const handleSend = async () => {
    const rawPrompt = input.trim();
    if (!rawPrompt || streaming) return;
    const prompt = substituteTemplateVars(rawPrompt, varValues);
    setInput("");
    setStreaming(true);
    setWorkspaceView("chat");

    const controller = new AbortController();
    abortRef.current = controller;
    const isUntitled = activeConv.title.startsWith("New ");
    const nextTitle = isUntitled ? prompt.slice(0, 44) : activeConv.title;

    try {
      if (activeConv.mode === "arena") {
        const turnId = createId();
        const turn: ArenaTurn = {
          id: turnId,
          prompt,
          createdAt: Date.now(),
          leftModelId: activeConv.primaryModelId,
          rightModelId: activeConv.secondaryModelId,
          leftContent: "",
          rightContent: "",
        };

        updateActive((c) => ({
          ...c,
          title: nextTitle,
          arenaPairs: [...(c.arenaPairs ?? []), turn],
        }));

        const baseMessages = [{ role: "user" as const, content: prompt }];
        await Promise.all([
          consumeSseStream(
            {
              modelId: activeConv.primaryModelId,
              messages: baseMessages,
              systemPrompt: activeConv.systemPrompt,
              temperature: activeConv.temperature,
              maxTokens: activeConv.maxTokens,
            },
            controller.signal,
            (delta) =>
              updateActive((c) => ({
                ...c,
                arenaPairs: (c.arenaPairs ?? []).map((p) =>
                  p.id === turnId ? { ...p, leftContent: p.leftContent + delta } : p
                ),
              })),
            (metrics) =>
              updateActive((c) => ({
                ...c,
                arenaPairs: (c.arenaPairs ?? []).map((p) =>
                  p.id === turnId ? { ...p, leftMetrics: metrics } : p
                ),
              }))
          ),
          consumeSseStream(
            {
              modelId: activeConv.secondaryModelId,
              messages: baseMessages,
              systemPrompt: activeConv.systemPrompt,
              temperature: activeConv.temperature,
              maxTokens: activeConv.maxTokens,
            },
            controller.signal,
            (delta) =>
              updateActive((c) => ({
                ...c,
                arenaPairs: (c.arenaPairs ?? []).map((p) =>
                  p.id === turnId ? { ...p, rightContent: p.rightContent + delta } : p
                ),
              })),
            (metrics) =>
              updateActive((c) => ({
                ...c,
                arenaPairs: (c.arenaPairs ?? []).map((p) =>
                  p.id === turnId ? { ...p, rightMetrics: metrics } : p
                ),
              }))
          ),
        ]);
      } else {
        const userMsg: ChatMessage = {
          id: createId(),
          role: "user",
          content: prompt,
          createdAt: Date.now(),
        };
        const assistantId = createId();
        const assistantMsg: ChatMessage = {
          id: assistantId,
          role: "assistant",
          modelId: activeConv.primaryModelId,
          content: "",
          createdAt: Date.now(),
        };

        const history = [...activeConv.messages, userMsg].map((m) => ({
          role: m.role,
          content: m.content,
        }));

        updateActive((c) => ({
          ...c,
          title: nextTitle,
          messages: [...c.messages, userMsg, assistantMsg],
        }));

        await consumeSseStream(
          {
            modelId: activeConv.primaryModelId,
            messages: history,
            systemPrompt: activeConv.systemPrompt,
            temperature: activeConv.temperature,
            maxTokens: activeConv.maxTokens,
          },
          controller.signal,
          (delta) =>
            updateActive((c) => ({
              ...c,
              messages: c.messages.map((m) =>
                m.id === assistantId ? { ...m, content: m.content + delta } : m
              ),
            })),
          (metrics) =>
            updateActive((c) => ({
              ...c,
              messages: c.messages.map((m) => (m.id === assistantId ? { ...m, metrics } : m)),
            }))
        );
      }
    } catch (err) {
      if ((err as Error).name !== "AbortError") {
        const errText = err instanceof Error ? err.message : "Request failed";
        updateActive((c) => ({
          ...c,
          messages: [
            ...c.messages,
            {
              id: createId(),
              role: "assistant",
              content: `⚠️ **Error:** ${errText}`,
              createdAt: Date.now(),
            },
          ],
        }));
      }
    } finally {
      setStreaming(false);
      abortRef.current = null;
      refreshHealth();
    }
  };

  const liveInputTokens = estimateTokens(substituteTemplateVars(input, varValues));
  const configuredCount = Object.entries(providerStatus).filter(([k, v]) => k !== "sandbox" && v).length;

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#07090f] text-slate-100">
      {/* Left Sidebar */}
      <aside className="hidden w-72 shrink-0 flex-col border-r border-slate-800/80 bg-[#0b101d]/90 md:flex">
        <div className="flex items-center justify-between border-b border-slate-800/80 px-4 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-orange-500 to-cyan-400 font-black text-slate-950 text-xs">
              NX
            </div>
            <div>
              <div className="text-sm font-bold tracking-tight">Nexus Workbench v3.0</div>
              <div className="text-[11px] text-slate-400">
                {configuredCount > 0 ? `${configuredCount} live provider(s)` : "Zero-Key Sandbox Ready"}
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 p-3">
          <button
            onClick={() => handleNewConversation("single")}
            className="flex items-center justify-center gap-1.5 rounded-lg bg-cyan-500/15 px-2.5 py-2 text-xs font-semibold text-cyan-200 ring-1 ring-cyan-500/30 hover:bg-cyan-500/25"
          >
            <Plus className="h-3.5 w-3.5" /> New Chat
          </button>
          <button
            onClick={() => handleNewConversation("arena")}
            className="flex items-center justify-center gap-1.5 rounded-lg bg-orange-500/15 px-2.5 py-2 text-xs font-semibold text-orange-200 ring-1 ring-orange-500/30 hover:bg-orange-500/25"
          >
            <Columns2 className="h-3.5 w-3.5" /> New Arena
          </button>
        </div>

        <div className="px-3 pb-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-500" />
            <input
              ref={searchRef}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search chats (Ctrl+K)"
              className="w-full rounded-lg border border-slate-800 bg-slate-950/70 py-1.5 pl-8 pr-2.5 text-xs text-slate-200 placeholder:text-slate-500 focus:border-cyan-500/60 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex-1 space-y-1 overflow-y-auto px-2 py-1">
          {filteredConversations.map((c) => {
            const isActive = c.id === activeConv.id && workspaceView === "chat";
            return (
              <div
                key={c.id}
                onClick={() => {
                  setActiveId(c.id);
                  setWorkspaceView("chat");
                }}
                className={`group flex cursor-pointer items-center justify-between rounded-lg px-2.5 py-2 text-xs transition ${
                  isActive
                    ? "bg-slate-800/80 text-white ring-1 ring-cyan-500/35"
                    : "text-slate-400 hover:bg-slate-900 hover:text-slate-200"
                }`}
              >
                <div className="flex min-w-0 items-center gap-2">
                  {c.mode === "arena" ? (
                    <Columns2 className="h-3.5 w-3.5 shrink-0 text-orange-400" />
                  ) : (
                    <MessageSquare className="h-3.5 w-3.5 shrink-0 text-cyan-400" />
                  )}
                  <span className="truncate font-medium">{c.title}</span>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDelete(c.id);
                  }}
                  title="Delete conversation"
                  className="opacity-0 text-slate-500 hover:text-rose-400 group-hover:opacity-100"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-1 border-t border-slate-800/80 p-3 text-[11px]">
          <button
            onClick={handleExportMarkdown}
            className="flex items-center gap-1 rounded-md border border-slate-800 px-2 py-1.5 text-slate-300 hover:border-slate-700 hover:text-white"
          >
            <Download className="h-3 w-3" /> .md
          </button>
          <button
            onClick={handleExportJson}
            className="flex items-center gap-1 rounded-md border border-slate-800 px-2 py-1.5 text-slate-300 hover:border-slate-700 hover:text-white"
          >
            <Download className="h-3 w-3" /> Backup
          </button>
          <button
            onClick={() => importRef.current?.click()}
            className="flex items-center gap-1 rounded-md border border-slate-800 px-2 py-1.5 text-slate-300 hover:border-slate-700 hover:text-white"
          >
            <Upload className="h-3 w-3" /> Import
          </button>
          <input ref={importRef} type="file" accept=".json" onChange={handleImportJson} className="hidden" />
        </div>
      </aside>

      {/* Main Workspace */}
      <main className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 bg-[#0b101d]/70 px-4 py-2.5 backdrop-blur">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg border border-slate-800 bg-slate-950 p-0.5 text-xs">
              <button
                onClick={() => {
                  setWorkspaceView("chat");
                  updateActive((c) => ({ ...c, mode: "single" }));
                }}
                className={`rounded-md px-2.5 py-1 font-semibold transition ${
                  workspaceView === "chat" && activeConv.mode === "single"
                    ? "bg-cyan-500/20 text-cyan-200"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                Single Chat
              </button>
              <button
                onClick={() => {
                  setWorkspaceView("chat");
                  updateActive((c) => ({ ...c, mode: "arena" }));
                }}
                className={`rounded-md px-2.5 py-1 font-semibold transition ${
                  workspaceView === "chat" && activeConv.mode === "arena"
                    ? "bg-orange-500/20 text-orange-200"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                Model Arena
              </button>
              <button
                onClick={() => setWorkspaceView("evals")}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-semibold transition ${
                  workspaceView === "evals"
                    ? "bg-emerald-500/20 text-emerald-200"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <FlaskConical className="h-3 w-3" /> Eval Lab
              </button>
            </div>

            <select
              value={activeConv.primaryModelId}
              onChange={(e) => updateActive((c) => ({ ...c, primaryModelId: e.target.value }))}
              aria-label="Primary model"
              className="rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-1.5 text-xs font-medium text-slate-200 focus:border-cyan-500 focus:outline-none"
            >
              {MODEL_CATALOG.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>

            {(activeConv.mode === "arena" || workspaceView === "evals") && (
              <>
                <span className="text-xs font-bold text-orange-400">VS</span>
                <select
                  value={activeConv.secondaryModelId}
                  onChange={(e) => updateActive((c) => ({ ...c, secondaryModelId: e.target.value }))}
                  aria-label="Secondary model"
                  className="rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-1.5 text-xs font-medium text-slate-200 focus:border-orange-500 focus:outline-none"
                >
                  {MODEL_CATALOG.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </>
            )}
          </div>

          <div className="flex items-center gap-2">
            <div className="hidden items-center gap-2 rounded-lg border border-slate-800 bg-slate-950/90 px-2.5 py-1 text-[11px] text-slate-400 xl:flex">
              <span>Session: {sessionTotals.tokens.toLocaleString()} tok</span>
              <span className="text-emerald-400">${sessionTotals.cost.toFixed(5)}</span>
            </div>
            <a
              href="/api/openapi"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-1.5 text-xs font-semibold text-cyan-300 hover:border-cyan-500/40 sm:inline-block"
            >
              OpenAPI 3.1
            </a>
            <button
              onClick={() => setShowSettings((s) => !s)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-950 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:border-cyan-500/40 hover:text-white"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" /> Controls
            </button>
          </div>
        </header>

        {/* Eval Lab View */}
        {workspaceView === "evals" ? (
          <div className="flex-1 overflow-y-auto px-4 py-6">
            <div className="mx-auto max-w-5xl space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-emerald-500/25 bg-emerald-950/15 p-5">
                <div>
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-300">
                    <FlaskConical className="h-3.5 w-3.5" /> Automated Multi-Model Eval Harness
                  </div>
                  <h2 className="mt-1 text-lg font-bold">Rubric Benchmark &amp; Latency Leaderboard</h2>
                  <p className="mt-0.5 text-xs text-slate-400">
                    Runs deterministic Architecture, Security, JSON Schema, and Reasoning test cases across selected models via <code className="text-cyan-300">POST /api/eval</code>.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={evalSuite}
                    onChange={(e) => setEvalSuite(e.target.value)}
                    className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-200"
                  >
                    <option value="all">All Suites (5 Cases)</option>
                    <option value="architecture">Architecture</option>
                    <option value="security">Security</option>
                    <option value="json_schema">JSON Schema</option>
                    <option value="reasoning">Reasoning</option>
                  </select>
                  <button
                    onClick={() => void handleRunEval()}
                    disabled={evalRunning}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-black text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
                  >
                    <Play className="h-3.5 w-3.5" /> {evalRunning ? "Running..." : "Run Benchmark"}
                  </button>
                </div>
              </div>

              {evalResults.length > 0 && (
                <div className="space-y-3">
                  {evalResults.map((row, idx) => (
                    <div key={row.modelId} className="rounded-2xl border border-slate-800 bg-slate-900/50 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span className="grid h-7 w-7 place-items-center rounded-lg bg-slate-800 font-mono text-xs font-bold text-cyan-300">
                            #{idx + 1}
                          </span>
                          <div>
                            <div className="text-sm font-bold">{row.label}</div>
                            <div className="text-[11px] text-slate-400">{row.provider}</div>
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-3 text-xs">
                          <span className="rounded-md bg-emerald-500/15 px-2.5 py-1 font-bold text-emerald-300">
                            Score {row.avgScore}/100
                          </span>
                          <span className="rounded-md bg-cyan-500/15 px-2.5 py-1 font-semibold text-cyan-200">
                            Pass {row.passRate}%
                          </span>
                          <span className="rounded-md bg-slate-800 px-2.5 py-1 text-slate-300">
                            Avg {row.avgLatencyMs}ms
                          </span>
                        </div>
                      </div>
                      <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                        {row.grades.map((g) => (
                          <div key={g.caseId} className="rounded-lg border border-slate-800 bg-slate-950/70 p-2.5 text-[11px]">
                            <div className="flex justify-between font-semibold">
                              <span className="truncate text-slate-200">{g.title}</span>
                              <span className={g.passed ? "text-emerald-400" : "text-rose-400"}>{g.score}%</span>
                            </div>
                            <div className="mt-1 text-slate-500">
                              Rubric {g.matchedTerms}/{g.totalTerms} · {g.latencyMs}ms
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : (
          /* Chat / Arena Feed */
          <>
            <div className="flex-1 overflow-y-auto px-4 py-6">
              <div className="mx-auto max-w-5xl space-y-5">
                {activeConv.mode === "single" && activeConv.messages.length === 0 && (
                  <div className="rounded-2xl border border-slate-800/80 bg-slate-900/40 p-6 text-center">
                    <Sparkles className="mx-auto mb-3 h-7 w-7 text-cyan-400" />
                    <h1 className="text-lg font-bold">Nexus LLM Workbench v3.0</h1>
                    <p className="mx-auto mt-1.5 max-w-xl text-xs text-slate-400">
                      Circuit-breaker multi-provider SSE gateway, parallel Side-by-Side Arena, Automated Eval Lab, and live <code className="text-cyan-300">{"{{variable}}"}</code> templates.
                    </p>
                    <div className="mt-4 flex flex-wrap justify-center gap-2">
                      {[
                        "Design a zero-downtime migration for {{database}} at {{scale}} RPS",
                        "Compare SQLite WAL vs Postgres for an edge AI control plane",
                        "Audit a Next.js streaming API route for SSRF & secret leaks",
                      ].map((sample) => (
                        <button
                          key={sample}
                          onClick={() => setInput(sample)}
                          className="rounded-full border border-slate-800 bg-slate-950/80 px-3 py-1.5 text-xs text-slate-300 hover:border-cyan-500/50 hover:text-white"
                        >
                          {sample}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {activeConv.mode === "single" &&
                  activeConv.messages.map((m) => (
                    <article
                      key={m.id}
                      className={`rounded-2xl border p-4 ${
                        m.role === "user"
                          ? "ml-auto max-w-3xl border-cyan-500/30 bg-cyan-950/25"
                          : "border-slate-800/80 bg-slate-900/50"
                      }`}
                    >
                      <div className="mb-2 flex items-center justify-between text-[11px] text-slate-400">
                        <span className="font-semibold uppercase tracking-wider">
                          {m.role === "user" ? "Prompt" : findModel(m.modelId ?? activeConv.primaryModelId).label}
                        </span>
                        <button
                          onClick={() => handleCopy(m.id, m.content)}
                          className="inline-flex items-center gap-1 hover:text-white"
                        >
                          {copiedId === m.id ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                          {copiedId === m.id ? "Copied" : "Copy"}
                        </button>
                      </div>
                      <RichMessageContent content={m.content || "…"} />
                      {m.metrics && (
                        <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-slate-800/70 pt-2 text-[11px] text-slate-400">
                          <span className="inline-flex items-center gap-1">
                            <Activity className="h-3 w-3 text-cyan-400" />
                            TTFT {m.metrics.ttftMs}ms · {m.metrics.tokensPerSec} tok/s
                          </span>
                          <span>
                            {m.metrics.promptTokens} in / {m.metrics.completionTokens} out tok
                          </span>
                          <span>${m.metrics.estimatedCostUsd.toFixed(5)}</span>
                          {m.metrics.simulated && (
                            <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-amber-300">Sandbox</span>
                          )}
                        </div>
                      )}
                    </article>
                  ))}

                {activeConv.mode === "arena" && (activeConv.arenaPairs ?? []).length === 0 && (
                  <div className="rounded-2xl border border-orange-500/25 bg-orange-950/10 p-6 text-center">
                    <Columns2 className="mx-auto mb-3 h-7 w-7 text-orange-400" />
                    <h2 className="text-lg font-bold">Side-by-Side Model Arena</h2>
                    <p className="mx-auto mt-1 max-w-xl text-xs text-slate-400">
                      Stream two models in parallel, compare TTFT &amp; throughput, and vote on the winner.
                    </p>
                  </div>
                )}

                {activeConv.mode === "arena" &&
                  (activeConv.arenaPairs ?? []).map((pair) => (
                    <section key={pair.id} className="space-y-3 rounded-2xl border border-slate-800 bg-slate-900/35 p-4">
                      <div className="text-xs font-semibold text-cyan-300">Prompt: {pair.prompt}</div>
                      <div className="grid gap-3 md:grid-cols-2">
                        {(
                          [
                            { side: "left" as const, modelId: pair.leftModelId, text: pair.leftContent, metrics: pair.leftMetrics },
                            { side: "right" as const, modelId: pair.rightModelId, text: pair.rightContent, metrics: pair.rightMetrics },
                          ] as const
                        ).map((col) => (
                          <div
                            key={col.side}
                            className={`flex flex-col justify-between rounded-xl border p-3.5 ${
                              pair.winner === col.side
                                ? "border-emerald-500/60 bg-emerald-950/20"
                                : "border-slate-800 bg-slate-950/70"
                            }`}
                          >
                            <div>
                              <div className="mb-2 flex items-center justify-between text-[11px] font-bold text-slate-300">
                                <span>{findModel(col.modelId).label}</span>
                                <button
                                  onClick={() =>
                                    updateActive((c) => ({
                                      ...c,
                                      arenaPairs: (c.arenaPairs ?? []).map((p) =>
                                        p.id === pair.id ? { ...p, winner: col.side } : p
                                      ),
                                    }))
                                  }
                                  className="inline-flex items-center gap-1 rounded-md border border-slate-700 px-2 py-0.5 text-[10px] hover:border-emerald-400 hover:text-emerald-300"
                                >
                                  <Trophy className="h-3 w-3" /> {pair.winner === col.side ? "Winner" : "Vote"}
                                </button>
                              </div>
                              <RichMessageContent content={col.text || "…"} />
                            </div>
                            {col.metrics && (
                              <div className="mt-3 border-t border-slate-800 pt-2 text-[10px] text-slate-400">
                                TTFT {col.metrics.ttftMs}ms · {col.metrics.tokensPerSec} tok/s · {col.metrics.completionTokens} tok · $
                                {col.metrics.estimatedCostUsd.toFixed(5)}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </section>
                  ))}
              </div>
            </div>

            {/* Prompt Composer with Dynamic {{variable}} Inputs */}
            <footer className="border-t border-slate-800/80 bg-[#0b101d]/85 p-3">
              <div className="mx-auto max-w-5xl">
                {detectedVars.length > 0 && (
                  <div className="mb-2 flex flex-wrap gap-2 rounded-xl border border-cyan-500/30 bg-cyan-950/20 p-2">
                    {detectedVars.map((v) => (
                      <label key={v} className="flex items-center gap-1.5 text-[11px] text-cyan-200">
                        <span className="font-mono">{`{{${v}}}`}:</span>
                        <input
                          value={varValues[v] ?? ""}
                          onChange={(e) => setVarValues((prev) => ({ ...prev, [v]: e.target.value }))}
                          placeholder={`Value for ${v}`}
                          className="rounded-md border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-white focus:border-cyan-400 focus:outline-none"
                        />
                      </label>
                    ))}
                  </div>
                )}
                <div className="flex items-end gap-2 rounded-2xl border border-slate-800 bg-slate-950/90 p-2 focus-within:border-cyan-500/60">
                  <textarea
                    rows={2}
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => {
                      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
                        e.preventDefault();
                        void handleSend();
                      }
                    }}
                    placeholder="Ask anything or use {{variables}}… (Ctrl+Enter to send)"
                    className="max-h-40 min-h-[44px] flex-1 resize-none bg-transparent px-2 py-1.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none"
                  />
                  {streaming ? (
                    <button
                      onClick={() => abortRef.current?.abort()}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-rose-500"
                    >
                      <Square className="h-3.5 w-3.5" /> Stop
                    </button>
                  ) : (
                    <button
                      onClick={() => void handleSend()}
                      disabled={!input.trim()}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-orange-500 to-cyan-500 px-4 py-2.5 text-xs font-bold text-slate-950 disabled:opacity-40"
                    >
                      <Send className="h-3.5 w-3.5" /> Send
                    </button>
                  )}
                </div>
                <div className="mt-1.5 flex items-center justify-between px-1 text-[11px] text-slate-500">
                  <span>~{liveInputTokens} prompt tokens</span>
                  <span>Ctrl+Enter send · Ctrl+K search · Esc stop</span>
                </div>
              </div>
            </footer>
          </>
        )}
      </main>

      {/* Right Drawer: System Prompts, Hyperparameters & Live Router Circuits */}
      {showSettings && (
        <aside className="hidden w-80 shrink-0 flex-col gap-4 overflow-y-auto border-l border-slate-800/80 bg-[#0b101d]/90 p-4 lg:flex">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-400">System Prompt Presets</div>
          <div className="grid grid-cols-2 gap-1.5">
            {PROMPT_PRESETS.map((preset) => (
              <button
                key={preset.id}
                onClick={() => updateActive((c) => ({ ...c, systemPrompt: preset.systemPrompt }))}
                className="rounded-lg border border-slate-800 bg-slate-950/70 px-2.5 py-1.5 text-left text-[11px] font-medium text-slate-300 hover:border-cyan-500/40 hover:text-white"
              >
                {preset.name}
              </button>
            ))}
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-300">System Prompt</label>
            <textarea
              rows={4}
              value={activeConv.systemPrompt}
              onChange={(e) => updateActive((c) => ({ ...c, systemPrompt: e.target.value }))}
              className="w-full rounded-xl border border-slate-800 bg-slate-950 p-2.5 text-xs text-slate-200 focus:border-cyan-500 focus:outline-none"
            />
          </div>

          <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-950/60 p-3">
            <div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-400">Temperature</span>
                <span className="font-mono text-cyan-300">{activeConv.temperature.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={0}
                max={1.5}
                step={0.05}
                value={activeConv.temperature}
                onChange={(e) => updateActive((c) => ({ ...c, temperature: Number(e.target.value) }))}
                className="mt-1 w-full accent-cyan-400"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-400">Max Tokens</span>
                <span className="font-mono text-cyan-300">{activeConv.maxTokens}</span>
              </div>
              <input
                type="range"
                min={256}
                max={4096}
                step={128}
                value={activeConv.maxTokens}
                onChange={(e) => updateActive((c) => ({ ...c, maxTokens: Number(e.target.value) }))}
                className="mt-1 w-full accent-orange-400"
              />
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3 text-[11px] text-slate-400">
            <div className="mb-1.5 flex items-center gap-1.5 font-semibold text-slate-200">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" /> Router Circuits &amp; Providers
            </div>
            <div className="space-y-1.5">
              {Object.entries(providerStatus).map(([name, ok]) => {
                const c = circuits[name];
                return (
                  <div key={name} className="flex items-center justify-between">
                    <span className="capitalize">{name}</span>
                    <span className={c?.circuitOpen ? "text-rose-400" : ok ? "text-emerald-400" : "text-slate-500"}>
                      {c?.circuitOpen ? "OPEN (Cooldown)" : ok ? `CLOSED${c?.avgLatencyMs ? ` · ${c.avgLatencyMs}ms` : ""}` : "No key"}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </aside>
      )}
    </div>
  );
}
