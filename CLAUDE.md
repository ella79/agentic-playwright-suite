# Agentic Playwright Suite

End to end, API and visual regression test suite for [Automation Exercise](https://automationexercise.com), built with Playwright and TypeScript.

## Tech Stack

- **Node.js 20+** + **Yarn 4** via Corepack (`yarn.lock` is the only lockfile; CI runs `yarn install --immutable`)
- **TypeScript 5**: strict mode
- **Playwright**: Chromium and WebKit for the functional suite, Chromium only for visual regression, fully parallel runs
- **Allure**: reporting, published to GitHub Pages with trend history

## Environment

Yarn 4 through Corepack; there is no global install. Invoke everything with `yarn`. Browser
interaction during development goes through the two MCP servers in `.mcp.json`
(`playwright-test` for authoring, `playwright` for exploration), not a direct
`yarn playwright <args>` invocation; see `.claude/skills/playwright-mcp/SKILL.md`.

## Commands

| Command                                          | Purpose                                          |
| ------------------------------------------------ | ------------------------------------------------ |
| `yarn test:e2e`                                  | Run all functional E2E tests                     |
| `yarn test:api`                                  | Run all API tests                                |
| `yarn test:vr`                                   | Run all visual regression tests                  |
| `yarn docker:vr` / `yarn docker:vr:update`       | Run or regenerate baselines in the image CI uses |
| `yarn typecheck`, `yarn lint`, `yarn stylecheck` | The three static checks. All must be clean       |

The full list, with the headed, UI, debug and report variants, is in
[`docs/architecture.md`](docs/architecture.md).

Base URL defaults to `https://automationexercise.com`. Override with `E2E_BASE_URL`.

## Project Structure

```
tests/e2e/           Functional E2E spec files (*.spec.ts), one directory per feature area
tests/api/           API spec files (*.api.spec.ts), one per resource area, no browser
tests/vr/            Visual regression spec files (*.vr.spec.ts) + baseline snapshots
specs/               Test plans (Markdown) + STATUS.md + seed.spec.ts
utils/
  pageObjects/        Page object classes, BaseAppPage (pages) / BaseComponentPage (modals)
  apiClients/         API client classes, one per resource area, wraps `request`
  fixtures/           Custom Playwright fixtures (account lifecycle, third party blocking)
  testData.ts         Unique data generators
  url.ts              URL constants
playwright.config.ts  Playwright configuration (e2e-chromium, e2e-webkit, api, seed, visual-regression projects)
.github/workflows/    CI pipeline: resolve-pr-run, prepare-playwright-image, static-checks,
                       e2e-chromium, e2e-webkit, visual-regression, api, publish-dashboard, ci-gate
```

## Writing Tests

The coding standard is in the skills, not here. Each loads automatically for the files it governs:
[page objects, specs and API clients](.claude/skills/playwright-pageobject-testing/SKILL.md),
[screenshots](.claude/skills/playwright-visual-regression/SKILL.md), and
[the published API contract](.claude/skills/playwright-api-contract/SKILL.md), which decides what the
API suite should cover rather than how it is written.

## Persistent State

`specs/STATUS.md` — coverage, findings, open decisions. Read it at the start of any session.
Reasoning behind the architecture is in [`docs/decisions.md`](docs/decisions.md).

## Agent System

Start with **playwright-test-manager** for any session or coverage question: it owns the cycle and
delegates to the four specialists.

| Agent                       | Role                                | Source        |
| --------------------------- | ----------------------------------- | ------------- |
| `playwright-test-manager`   | Scope, gates, the whole cycle       | hand-written  |
| `playwright-test-planner`   | Explores the live app, writes plans | `init-agents` |
| `playwright-test-generator` | Implements one case at a time       | `init-agents` |
| `playwright-test-reviewer`  | Read-only convention audit          | hand-written  |
| `playwright-test-healer`    | Diagnoses failures, edits specs     | `init-agents` |

Planner, generator and healer are regenerated after a Playwright upgrade with
`npx playwright init-agents --loop=claude`, which rewrites everything above each one's
`# Project rules for this repository` divider. The block below that divider is this repository's
own, so it is kept in `.claude/agent-rules/<agent>.md` rather than retyped from memory:

- `yarn agents:restore` re-attaches every block after a regeneration, and is idempotent.
- `yarn agents:check` fails if an agent lost its block or it drifted from `.claude/agent-rules/`,
  and if a `SKILL.md` lost the project section that identifies it. It runs in `static-checks`, so a
  forgotten restore fails the gate instead of shipping an agent stripped of this repo's conventions.
- Anything that must survive regeneration belongs **below** the divider. A correction written above
  it is overwritten by the next `init-agents`, so state it below as an override instead.

What `init-agents --loop=claude` actually writes, from `playwright/lib/agents/generateAgents.js`:
`.claude/agents/<agent>.md` and **`.mcp.json`**, both unconditionally; `specs/README.md` and the
seed file only when they are absent. It never writes `.claude/skills/`, so the four skills here are
safe. `.mcp.json` is the one file nothing can restore — recover it with
`git checkout -- .mcp.json`, which `yarn agents:check` tells you to do if either server is gone.

Slash commands in `.claude/commands/` invoke them: `/coverage`, `/plan`, `/implement`, `/review`, `/heal`, `/cycle`, `/baseline`, `/triage`, `/correct`, `/health`.

## CI/CD

GitHub Actions (`.github/workflows/ci.yml`), stages `build` → `check` → `end2end`:

0. `resolve-pr-run` — on push to `main`, finds the pull request run that already tested the same files
1. `prepare-playwright-image` — builds and pushes the execution image every later job runs inside
2. `static-checks` — typecheck, lint, format; gates everything after it
3. `e2e-chromium`, `e2e-webkit`, `visual-regression`, `api` — in parallel on pull requests; on `main` only when `resolve-pr-run` finds nothing to reuse
4. `publish-dashboard` — merges the reports, from the reused run or this one, and deploys to Pages, `main` only
5. `ci-gate` — reads every other job's result; the only check branch protection requires

A failed run is repeated with Re-run failed jobs on a pull request, and with Run workflow on `main`,
never a partial re-run there. `main` takes no direct pushes. Adding a job means adding it to the
gate's `needs`. The reasoning behind each of these is in [`docs/pipeline.md`](docs/pipeline.md).
