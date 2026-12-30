#!/usr/bin/env node
// Keeps this repository's project rules alive across `npx playwright init-agents --loop=claude`.
//
// init-agents rewrites the planner, generator and healer definitions from scratch. Everything below
// the `# Project rules for this repository` divider is ours, so it lives in .claude/agent-rules/
// and is re-attached from there instead of being retyped from memory.
//
//   node scripts/restore-agent-rules.mjs            re-attach every rules block (idempotent)
//   node scripts/restore-agent-rules.mjs --extract  refresh .claude/agent-rules/ from the agents
//   node scripts/restore-agent-rules.mjs --check     fail if an agent or skill lost its content

import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const HEADING = "# Project rules for this repository";

/** Generated agents: init-agents owns the part above the divider, we own the part below. */
const AGENTS = [
  "playwright-test-planner",
  "playwright-test-generator",
  "playwright-test-healer",
];

/**
 * Hand-written skills. `generateAgents.js` writes only `.claude/agents/*.md` and `.mcp.json` on the
 * claude loop, never `.claude/skills/`, so these should survive untouched — assert a marker anyway.
 */
const SKILL_MARKERS = {
  "playwright-mcp": "## Known Traps In This Application",
  "playwright-pageobject-testing": "## Page Object Structure",
  "playwright-visual-regression": "## Repository Conventions",
};

/**
 * `.mcp.json` IS rewritten unconditionally by init-agents, and this repository configures two
 * servers in it that `CLAUDE.md` depends on. Nothing here can restore it — a regeneration drops
 * whatever it held — so the check asserts both server names are still present and says to recover
 * the file from git. Only the names are read; the file's contents are never printed.
 */
const MCP_SERVERS = ["playwright-test", "playwright"];

const agentPath = (name) => resolve(root, ".claude/agents", `${name}.md`);
const rulesPath = (name) => resolve(root, ".claude/agent-rules", `${name}.md`);
const skillPath = (name) => resolve(root, ".claude/skills", name, "SKILL.md");

/** Split an agent file into the generated part and its project-rules block. */
function split(text) {
  const lines = text.split("\n");
  const headingAt = lines.findIndex((line) => line.trim() === HEADING);
  if (headingAt === -1) return { generated: text, rules: null };

  let dividerAt = -1;
  for (let i = headingAt - 1; i >= 0; i -= 1) {
    if (lines[i].trim() === "---") {
      dividerAt = i;
      break;
    }
  }
  if (dividerAt === -1) return { generated: text, rules: null };

  return {
    generated: lines.slice(0, dividerAt).join("\n"),
    rules: lines.slice(headingAt).join("\n"),
  };
}

const compose = (generated, rules) =>
  `${generated.trimEnd()}\n\n---\n\n${rules.trim()}\n`;

function extract() {
  for (const name of AGENTS) {
    const { rules } = split(readFileSync(agentPath(name), "utf8"));
    if (rules === null) {
      console.error(`✗ ${name}: no "${HEADING}" block to extract`);
      process.exitCode = 1;
      continue;
    }
    writeFileSync(rulesPath(name), `${rules.trim()}\n`, "utf8");
    console.log(`✓ extracted .claude/agent-rules/${name}.md`);
  }
}

function restore() {
  for (const name of AGENTS) {
    if (!existsSync(rulesPath(name))) {
      console.error(`✗ ${name}: .claude/agent-rules/${name}.md is missing`);
      process.exitCode = 1;
      continue;
    }
    const current = readFileSync(agentPath(name), "utf8");
    const wanted = compose(
      split(current).generated,
      readFileSync(rulesPath(name), "utf8"),
    );
    if (current === wanted) {
      console.log(`· ${name}: already in sync`);
      continue;
    }
    writeFileSync(agentPath(name), wanted, "utf8");
    console.log(`✓ ${name}: project rules re-attached`);
  }
}

function check() {
  let failed = false;

  for (const name of AGENTS) {
    if (!existsSync(rulesPath(name))) {
      console.error(`✗ ${name}: .claude/agent-rules/${name}.md is missing`);
      failed = true;
      continue;
    }
    const current = readFileSync(agentPath(name), "utf8");
    const wanted = compose(
      split(current).generated,
      readFileSync(rulesPath(name), "utf8"),
    );
    if (current === wanted) {
      console.log(`✓ ${name}`);
      continue;
    }
    const { rules } = split(current);
    console.error(
      rules === null
        ? `✗ ${name}: the project rules block is gone — run \`yarn agents:restore\``
        : `✗ ${name}: the project rules block differs from .claude/agent-rules/${name}.md`,
    );
    failed = true;
  }

  for (const [name, marker] of Object.entries(SKILL_MARKERS)) {
    const path = skillPath(name);
    if (!existsSync(path)) {
      console.error(`✗ skill ${name}: SKILL.md is missing`);
      failed = true;
      continue;
    }
    if (!readFileSync(path, "utf8").includes(marker)) {
      console.error(`✗ skill ${name}: lost its "${marker}" section`);
      failed = true;
      continue;
    }
    console.log(`✓ skill ${name}`);
  }

  const mcpPath = resolve(root, ".mcp.json");
  if (!existsSync(mcpPath)) {
    console.error(
      "✗ .mcp.json is missing — restore it with `git checkout -- .mcp.json`",
    );
    failed = true;
  } else {
    const mcp = readFileSync(mcpPath, "utf8");
    const lost = MCP_SERVERS.filter((name) => !mcp.includes(`"${name}"`));
    if (lost.length > 0) {
      console.error(
        `✗ .mcp.json no longer configures ${lost.join(", ")} — init-agents rewrites this file, ` +
          "so recover it with `git checkout -- .mcp.json`",
      );
      failed = true;
    } else {
      console.log("✓ .mcp.json");
    }
  }

  if (failed) {
    console.error(
      "\nProject content is missing. See CLAUDE.md § Agent System.",
    );
    process.exitCode = 1;
  }
}

const mode = process.argv[2] ?? "--restore";
if (mode === "--extract") extract();
else if (mode === "--check") check();
else if (mode === "--restore") restore();
else {
  console.error(`unknown mode: ${mode}`);
  process.exitCode = 1;
}
