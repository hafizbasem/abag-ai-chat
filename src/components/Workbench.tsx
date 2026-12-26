"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  Check,
  Columns2,
  Copy,
  Download,
  MessageSquare,
  Plus,
  Search,
  Send,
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

const STORAGE_KEY = "nexus_llm_workbench_v2";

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
  const [input, setInput] = useState("");
  const [search, setSearch] = useState("");
  const [showSettings, setShowSettings] = useState(true);
  const [streaming, setStreaming] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [providerStatus, setProviderStatus] = useState<Record<string, boolean>>({ sandbox: true });

  const abortRef = useRef<AbortController | null>(null);
  const searchRef = useRef<HTMLInputElement | null>(null);
  const importRef = useRef<HTMLInputElement | null>(null);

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
    fetch("/api/health")
      .then((r) => r.json())
      .then((d: { providers?: Record<string, boolean> }) => {
        if (d.providers) setProviderStatus(d.providers);
      })
      .catch(() => {});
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

  const updateActive = (mutator: (c: Conversation) => Conversation) => {
    setConversations((prev) =>
      prev.map((c) => (c.id === activeConv.id ? mutator({ ...c, updatedAt: Date.now() }) : c))
    );
  };

  const handleNewConversation = (mode: "single" | "arena") => {
    const fresh = createInitialConversation(mode);
    setConversations((prev) => [fresh, ...prev]);
    setActiveId(fresh.id);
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

  const handleSend = async () => {
    const prompt = input.trim();
    if (!prompt || streaming) return;
    setInput("");
    setStreaming(true);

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
    }
  };

  const liveInputTokens = estimateTokens(input);
  const configuredCount = Object.entries(providerStatus).filter(
    ([k, v]) => k !== "sandbox" && v
  ).length;

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#07090f] text-slate-100">
      {/* Left Sidebar: Conversations */}
      <aside className="hidden w-72 shrink-0 flex-col border-r border-slate-800/80 bg-[#0b101d]/90 md:flex">
        <div className="flex items-center justify-between border-b border-slate-800/80 px-4 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-orange-500 to-cyan-400 font-black text-slate-950 text-xs">
              NX
            </div>
            <div>
              <div className="text-sm font-bold tracking-tight">Nexus Workbench</div>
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
            const isActive = c.id === activeConv.id;
            return (
              <div
                key={c.id}
                onClick={() => setActiveId(c.id)}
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
                onClick={() => updateActive((c) => ({ ...c, mode: "single" }))}
                className={`rounded-md px-2.5 py-1 font-semibold transition ${
                  activeConv.mode === "single" ? "bg-cyan-500/20 text-cyan-200" : "text-slate-400 hover:text-white"
                }`}
              >
                Single Chat
              </button>
              <button
                onClick={() => updateActive((c) => ({ ...c, mode: "arena" }))}
                className={`rounded-md px-2.5 py-1 font-semibold transition ${
                  activeConv.mode === "arena" ? "bg-orange-500/20 text-orange-200" : "text-slate-400 hover:text-white"
                }`}
              >
                Side-by-Side Arena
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

            {activeConv.mode === "arena" && (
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

          <button
            onClick={() => setShowSettings((s) => !s)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-950 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:border-cyan-500/40 hover:text-white"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" /> Controls
          </button>
        </header>

        {/* Conversation Feed */}
        <div className="flex-1 overflow-y-auto px-4 py-6">
          <div className="mx-auto max-w-5xl space-y-5">
            {activeConv.mode === "single" && activeConv.messages.length === 0 && (
              <div className="rounded-2xl border border-slate-800/80 bg-slate-900/40 p-6 text-center">
                <Sparkles className="mx-auto mb-3 h-7 w-7 text-cyan-400" />
                <h1 className="text-lg font-bold">Nexus LLM Workbench v2.0</h1>
                <p className="mx-auto mt-1.5 max-w-xl text-xs text-slate-400">
                  Stream from OpenRouter, xAI Grok, Anthropic Claude, OpenAI, or test immediately in Zero-Key Sandbox Mode. Switch to Side-by-Side Arena to benchmark two models in parallel.
                </p>
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  {[
                    "Design a zero-downtime PostgreSQL migration strategy",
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
                  <div className="whitespace-pre-wrap text-sm leading-relaxed text-slate-100">{m.content || "…"}</div>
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
                  Send one prompt to stream both selected models in parallel, compare TTFT latency &amp; throughput, and vote on the winner.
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
                          <div className="whitespace-pre-wrap text-xs leading-relaxed text-slate-200">{col.text || "…"}</div>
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

        {/* Prompt Composer */}
        <footer className="border-t border-slate-800/80 bg-[#0b101d]/85 p-3">
          <div className="mx-auto max-w-5xl">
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
                placeholder="Ask anything… (Ctrl+Enter to send)"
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
      </main>

      {/* Right Drawer: Hyperparameters & System Prompt Presets */}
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
              rows={5}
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
            <div className="mb-1.5 font-semibold text-slate-200">Configured Providers</div>
            <div className="space-y-1">
              {Object.entries(providerStatus).map(([name, ok]) => (
                <div key={name} className="flex items-center justify-between">
                  <span className="capitalize">{name}</span>
                  <span className={ok ? "text-emerald-400" : "text-slate-500"}>{ok ? "Ready" : "Key not set"}</span>
                </div>
              ))}
            </div>
          </div>
        </aside>
      )}
    </div>
  );
}
