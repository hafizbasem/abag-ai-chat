import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

test("core source files and API routes exist", () => {
  const required = [
    "src/lib/models.ts",
    "src/lib/prompts.ts",
    "src/lib/telemetry.ts",
    "src/app/api/chat/route.ts",
    "src/app/api/models/route.ts",
    "src/app/api/health/route.ts",
    "src/components/Workbench.tsx",
    "Dockerfile",
    "docker-compose.yml",
  ];
  for (const rel of required) {
    assert.equal(fs.existsSync(path.resolve(rel)), true, `Missing required file: ${rel}`);
  }
});

test("model catalog defines sandbox + live frontier providers without hardcoded secrets", () => {
  const content = fs.readFileSync(path.resolve("src/lib/models.ts"), "utf8");
  assert.match(content, /sandbox\/nexus-sim-fast/);
  assert.match(content, /openrouter\//);
  assert.match(content, /xai\/grok-4/);
  assert.match(content, /anthropic\//);
  assert.match(content, /openai\//);
  assert.doesNotMatch(content, /xai-[A-Za-z0-9_-]{12,}|sk-[A-Za-z0-9_-]{20,}|AIza[0-9A-Za-z_-]{30,}/);
});

test("chat route streams SSE and reads API keys strictly from process.env", () => {
  const route = fs.readFileSync(path.resolve("src/app/api/chat/route.ts"), "utf8");
  assert.match(route, /text\/event-stream/);
  assert.match(route, /process\.env\.OPENROUTER_API_KEY/);
  assert.match(route, /process\.env\.XAI_API_KEY/);
  assert.match(route, /process\.env\.ANTHROPIC_API_KEY/);
  assert.match(route, /process\.env\.OPENAI_API_KEY/);
});
