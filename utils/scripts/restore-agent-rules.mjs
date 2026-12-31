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

import { readFileSync, readdirSync, writeFileSync, existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const HEADING = "# Project rules for this repository";

/**
 * Lines of the generated half that instruct the opposite of this repository's rules, and what
 * replaces them. Naming them in an override below the divider left them on the page, where the agent
 * still reads them and a person still has to work out which half wins; they are cut from the
 * composed file instead, which the restore can do because it writes that file.
 *
 * Each pattern is asserted against Playwright's own definition, not against the agent: if an upgrade
 * rewords one of these lines the pattern stops matching there, and `--check` fails saying so, rather
 * than letting the instruction back in unnoticed. Asserting the source rather than the result is
 * also what keeps the restore idempotent, since a redacted line is already gone from the agent.
 */
const OVERRIDES = JSON.parse(
  readFileSync(resolve(root, ".claude/agent-rules/overrides.json"), "utf8"),
);

function upstreamPath(name) {
  return resolve(root, `node_modules/playwright/lib/agents/${name}.agent.md`);
}

// tools is expressed as a difference, not as a pinned list. Pinning it meant a tool Playwright adds
// in a later release never reached the agent, which is the whole reason for regenerating at all.
// `remove` drops names this repository does not want -- LS and MultiEdit no longer resolve to a tool
// at all, and the healer repairs existing files, so Write is more than it needs -- and `add` grants
// what Playwright's own definition withholds. Anything else upstream writes flows through untouched.
function applyToolsDelta(text, name) {
  const delta = OVERRIDES[name]?.tools;
  if (!delta) return text;

  const line = /^tools: (.*)$/m.exec(text);
  if (line === null) return text;

  const remove = new Set(delta.remove ?? []);
  const kept = line[1].split(", ").filter((tool) => !remove.has(tool));
  for (const tool of delta.add ?? []) if (!kept.includes(tool)) kept.push(tool);

  return text.replace(line[0], `tools: ${kept.join(", ")}`);
}

function redact(text, name) {
  const items = OVERRIDES[name]?.lines ?? [];
  if (items.length === 0) return { text, stale: [] };

  const upstream = upstreamPath(name);
  const source = existsSync(upstream) ? readFileSync(upstream, "utf8") : null;

  const stale = [];
  let out = text;
  for (const { find, replace } of items) {
    // A missing node_modules is not a reworded upstream, so only a source we can read is judged.
    if (source !== null && !source.includes(find)) {
      stale.push(find);
      continue;
    }
    out = out.split(find).join(replace);
  }
  return { text: out, stale };
}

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
  "playwright-api-contract": "## Repository Conventions",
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
const frontmatterPath = (name) =>
  resolve(root, ".claude/agent-rules", `${name}.frontmatter.yml`);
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

// A generated half that already ends with a separator would meet the one compose adds and leave
// two. init-agents writes none, so this only bites a file cut by hand — but the restore has to
// survive that too, or a botched edit leaves an agent that no longer parses. The count guard keeps
// the frontmatter safe: its opening and closing `---` are the first two, so a file cut down to
// frontmatter alone has exactly two and nothing is stripped.
const stripTrailingDivider = (text) => {
  const trimmed = text.trimEnd();
  if ((trimmed.match(/^---$/gm) ?? []).length < 3) return trimmed;
  return trimmed.replace(/\n+---$/, "").trimEnd();
};

const compose = (generated, rules) =>
  `${stripTrailingDivider(generated)}\n\n---\n\n${rules.trim()}\n`;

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

/**
 * What an agent file should contain: the generated half it currently has, plus the canonical rules
 * block. Returns null, having said why, when the canonical file is missing — shared by both modes
 * so they cannot disagree about what "in sync" means.
 */
/**
 * Frontmatter cannot live below the divider — YAML has to be the first thing in the file — so a
 * field this repository sets on a generated agent, such as `skills` preloading, sits in the half
 * `init-agents` rewrites. Restoring the rules block alone leaves that field gone, and comparing
 * only that block does not notice. Each such field is kept beside the rules, in
 * `<agent>.frontmatter.md`, and re-applied here so restore and check both see it.
 */
// init-agents writes `model: sonnet` into all three. Claude Code reads a definition's own `model`
// field above the conversation's model, so that one line pins every agent to Sonnet whatever model
// the session runs on. This repository names no model and lets each agent inherit the session's, so
// the key is removed rather than replaced: ensureFrontmatter can only set a key, never drop one.
const FORBIDDEN_KEYS = ["model"];

function removeFrontmatterKey(text, key) {
  const lines = text.split("\n");
  if (lines[0].trim() !== "---") return text;
  const closingAt = lines.findIndex(
    (line, i) => i > 0 && line.trim() === "---",
  );
  if (closingAt === -1) return text;

  const at = lines.findIndex(
    (line, i) => i < closingAt && line.startsWith(`${key}:`),
  );
  if (at === -1) return text;

  // Consume to the next root key, as ensureFrontmatter does, so a key written as a block takes its
  // indented values with it instead of orphaning them at the root.
  let end = at + 1;
  while (end < closingAt && !/^\S+:/.test(lines[end])) end += 1;
  lines.splice(at, end - at);
  return lines.join("\n");
}

// The frontmatter file holds more than one key, so each top-level block is applied on its own:
// ensureFrontmatter derives the key from the block's first line and would otherwise read the whole
// file as a single key named after whichever happened to be written first.
function topLevelBlocks(text) {
  const blocks = [];
  for (const line of text.split("\n")) {
    if (/^\S+:/.test(line)) blocks.push([line]);
    else if (blocks.length > 0 && line.trim() !== "")
      blocks[blocks.length - 1].push(line);
  }
  return blocks.map((block) => block.join("\n"));
}

function ensureFrontmatter(text, block) {
  const wanted = block.trim().split("\n");
  const key = `${wanted[0].split(":")[0]}:`;

  const lines = text.split("\n");
  if (lines[0].trim() !== "---") return text;
  const closingAt = lines.findIndex(
    (line, i) => i > 0 && line.trim() === "---",
  );
  if (closingAt === -1) return text;

  // Replace the key where it already exists rather than inserting beside it: a second `skills:`
  // in one frontmatter block is not an addition, it is two keys with the same name.
  const existingAt = lines.findIndex(
    (line, i) => i < closingAt && line.startsWith(key),
  );
  if (existingAt !== -1) {
    // Consume to the next root key, not just the indented lines: a blank line inside the block
    // would otherwise end it early and leave its remaining items orphaned at the root, which is
    // invalid YAML and stops the agent from loading at all.
    let end = existingAt + 1;
    while (end < closingAt && !/^\S+:/.test(lines[end])) end += 1;
    lines.splice(existingAt, end - existingAt, ...wanted);
    return lines.join("\n");
  }

  lines.splice(closingAt, 0, ...wanted);
  return lines.join("\n");
}

function reconcile(name) {
  if (!existsSync(rulesPath(name))) {
    console.error(`✗ ${name}: .claude/agent-rules/${name}.md is missing`);
    return null;
  }
  const current = readFileSync(agentPath(name), "utf8");
  const rules = readFileSync(rulesPath(name), "utf8");
  let wanted = compose(split(current).generated, rules);

  for (const key of FORBIDDEN_KEYS) wanted = removeFrontmatterKey(wanted, key);

  const extra = frontmatterPath(name);
  if (existsSync(extra))
    for (const block of topLevelBlocks(readFileSync(extra, "utf8")))
      wanted = ensureFrontmatter(wanted, block);

  wanted = applyToolsDelta(wanted, name);

  const redacted = redact(wanted, name);
  for (const find of redacted.stale)
    console.error(
      `✗ ${name}: Playwright no longer writes ${JSON.stringify(find.trim().slice(0, 60))} — ` +
        `update .claude/agent-rules/overrides.json`,
    );
  if (redacted.stale.length > 0) return null;

  return { current, wanted: redacted.text };
}

// init-agents rewrites .mcp.json unconditionally and writes only its own playwright-test server, so
// the playwright server this repository explores with is dropped at every regeneration. Nothing used
// to put it back. The saved copy is merged in, server by server: a server init-agents wrote keeps
// what it wrote, so an upstream change to playwright-test's command survives, and only a server that
// went missing is restored.
function restoreMcpServers() {
  const saved = resolve(root, ".claude/agent-rules/mcp.json");
  const live = resolve(root, ".mcp.json");
  if (!existsSync(saved) || !existsSync(live)) return false;

  const want = JSON.parse(readFileSync(saved, "utf8")).mcpServers ?? {};
  const config = JSON.parse(readFileSync(live, "utf8"));
  config.mcpServers ??= {};

  const added = [];
  for (const [key, server] of Object.entries(want)) {
    const live = config.mcpServers[key];
    if (live === undefined) {
      config.mcpServers[key] = server;
      added.push(key);
      continue;
    }
    // A server init-agents wrote keeps every field it wrote, so an upstream change to its command or
    // arguments survives; only a field it leaves out, such as the transport type, is filled back in.
    for (const [field, value] of Object.entries(server))
      if (!(field in live)) {
        live[field] = value;
        added.push(`${key}.${field}`);
      }
  }
  if (added.length === 0) return false;
  writeFileSync(live, `${JSON.stringify(config, null, 2)}\n`);
  console.log(`✓ .mcp.json: restored ${added.join(", ")}`);
  return true;
}

function restore() {
  restoreMcpServers();

  for (const name of AGENTS) {
    const state = reconcile(name);
    if (state === null) {
      process.exitCode = 1;
      continue;
    }
    if (state.current === state.wanted) {
      console.log(`· ${name}: already in sync`);
      continue;
    }
    writeFileSync(agentPath(name), state.wanted, "utf8");
    console.log(`✓ ${name}: project rules re-attached`);
  }
}

// `agents:check` compared each file against its canonical copy, which says nothing about whether
// the file still parses. A frontmatter block corrupted identically in both passed the gate while
// the agent had stopped loading. This asserts the shape the loader needs.
function checkFrontmatter(name) {
  const lines = readFileSync(agentPath(name), "utf8").split("\n");
  if (lines[0].trim() !== "---") return `${name}: no frontmatter block`;
  const closingAt = lines.findIndex(
    (line, i) => i > 0 && line.trim() === "---",
  );
  if (closingAt === -1) return `${name}: frontmatter is never closed`;

  const body = lines.slice(1, closingAt);
  const stray = body.findIndex((line) => line.startsWith("- "));
  if (stray !== -1)
    return `${name}: line ${stray + 2} is a list item at the root of the frontmatter, which is not valid YAML`;
  for (const required of ["name:", "description:"])
    if (!body.some((line) => line.startsWith(required)))
      return `${name}: frontmatter has no ${required.slice(0, -1)}, which the subagent reference requires`;
  return null;
}

function checkAgents() {
  let failed = false;

  // Every agent, not only the three that are regenerated: the hand-written two carry frontmatter
  // the loader has to parse just the same.
  for (const file of readdirSync(resolve(root, ".claude/agents"))) {
    const problem = checkFrontmatter(file.replace(/\.md$/, ""));
    if (problem !== null) {
      console.error(`✗ ${problem}`);
      failed = true;
    }
  }

  for (const name of AGENTS) {
    const state = reconcile(name);
    if (state === null) {
      failed = true;
      continue;
    }
    if (state.current === state.wanted) {
      console.log(`✓ ${name}`);
      continue;
    }
    console.error(
      split(state.current).rules === null
        ? `✗ ${name}: the project rules block is gone — run \`yarn agents:restore\``
        : `✗ ${name}: the project rules block differs from .claude/agent-rules/${name}.md`,
    );
    failed = true;
  }
  return failed;
}

function checkSkills() {
  let failed = false;

  for (const dir of readdirSync(resolve(root, ".claude/skills"), {
    withFileTypes: true,
  })) {
    if (dir.isDirectory() && !(dir.name in SKILL_MARKERS)) {
      console.error(
        `✗ skill ${dir.name}: not listed in SKILL_MARKERS, so nothing checks it`,
      );
      failed = true;
    }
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
  return failed;
}

function checkMcp() {
  const mcpPath = resolve(root, ".mcp.json");
  const recover = "recover it with `git checkout -- .mcp.json`";
  if (!existsSync(mcpPath)) {
    console.error(`✗ .mcp.json is missing — ${recover}`);
    return true;
  }
  const mcp = readFileSync(mcpPath, "utf8");
  const lost = MCP_SERVERS.filter((name) => !mcp.includes(`"${name}"`));
  if (lost.length > 0) {
    console.error(
      `✗ .mcp.json no longer configures ${lost.join(", ")} — init-agents rewrites ` +
        `this file, so ${recover}`,
    );
    return true;
  }
  console.log("✓ .mcp.json");
  return false;
}

function check() {
  // Collected into an array, not chained with `||`: every check runs, so one command reports
  // everything that is wrong rather than only the first thing.
  const results = [checkAgents(), checkSkills(), checkMcp()];
  if (results.includes(true)) {
    console.error(
      "\nProject content is missing. See CLAUDE.md § Agent System.",
    );
    process.exitCode = 1;
  }
}

const MODES = { "--extract": extract, "--check": check, "--restore": restore };
const mode = process.argv[2] ?? "--restore";
const run = MODES[mode];

if (!run) {
  console.error(
    `unknown mode: ${mode} (expected ${Object.keys(MODES).join(", ")})`,
  );
  process.exitCode = 1;
} else {
  // One guard for every file this reads: an unreadable or malformed file should fail the gate with
  // a line someone can act on, not a stack trace.
  try {
    run();
  } catch (error) {
    console.error(`✗ ${error.message}`);
    process.exitCode = 1;
  }
}
