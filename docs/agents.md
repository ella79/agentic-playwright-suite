# The Agent Workflow

`.claude/` holds five agents, four skills, two MCP server registrations and the slash commands that
connect them. They were used to build and audit this suite, not written as decoration.

Planner, generator and healer are generated rather than hand written. `npx playwright init-agents
--loop=claude` produces definitions matched to the installed Playwright version, carrying the exact
tool names and call protocol of its authoring MCP server. Each then gains a project rules section,
because the official definitions know nothing about this codebase: the generator's own example
writes `page.click(...)` directly, which this repository does not allow. Manager and reviewer are hand
written, since the official set has no equivalent.

That project rules section is the part a regeneration destroys, so it does not live only in the
agent file. Each one is kept in `.claude/agent-rules/<agent>.md` and re-attached by
`yarn agents:restore`, which is idempotent; `yarn agents:check` fails when an agent has lost its
block or the block has drifted from the canonical file. The check runs in `static-checks`, so a
forgotten restore fails the pipeline instead of shipping an agent stripped of this repository's
conventions. Anything that must survive belongs **below** the `# Project rules for this repository`
divider: a correction written above it is overwritten by the next `init-agents`.

What `init-agents --loop=claude` writes, read from `playwright/lib/agents/generateAgents.js` rather
than inferred: `.claude/agents/<agent>.md` and **`.mcp.json`**, both unconditionally; `specs/README.md`
and the seed file only when they are absent. It never writes `.claude/skills/`, so the four skills
here are untouched by it. `.mcp.json` is the one file nothing can restore, which is why
`yarn agents:check` also asserts both servers are still configured and tells you to run
`git checkout -- .mcp.json`.

One entry in the healer's generated tool list, `MultiEdit`, names a tool Claude Code no longer
documents: it appears nowhere in the subagent reference or the tool reference. It comes from
Playwright's own generator — `generateAgents.js` emits `["edit", ["Edit", "MultiEdit", "Write"]]` —
so deleting it by hand returns it at the next regeneration. A tool name that does not resolve is
dropped, and the agent still launches as long as something in the list does, so the healer keeps
`Edit` and `Write` and loses nothing. The repository leaves it rather than pinning the whole tool
list in frontmatter, which would freeze the list and withhold tools a later Playwright adds.

A separate `npx playwright init-skills` does write into `.claude/skills/<name>`, but only for the
three skills Playwright ships (`playwright-cli`, `playwright-component-testing`,
`playwright-trace`). None of those names collides with the three here, so it adds directories rather
than overwriting any. The marker assertions in `yarn agents:check` cover the day a future version
ships a name that does collide.

| Agent                       | Responsibility                            | Source        |
| --------------------------- | ----------------------------------------- | ------------- |
| `playwright-test-manager`   | Scope, the gates, and the whole cycle     | hand written  |
| `playwright-test-planner`   | Live exploration, then a written plan     | `init-agents` |
| `playwright-test-generator` | One case at a time, from an existing plan | `init-agents` |
| `playwright-test-reviewer`  | Read only convention audit                | hand written  |
| `playwright-test-healer`    | Root cause diagnosis of failures          | `init-agents` |

| Command             | Effect                                                                      |
| ------------------- | --------------------------------------------------------------------------- |
| `/coverage`         | The manager audits plans against implementations and proposes the next move |
| `/plan <area>`      | The planner explores the live site and writes a plan                        |
| `/implement <case>` | The generator implements exactly that case                                  |
| `/review [files]`   | The reviewer audits against the checklist                                   |
| `/heal <case>`      | The healer diagnoses before touching anything                               |
| `/cycle <area>`     | The manager runs the whole loop                                             |
| `/baseline [case]`  | The manager triages a failing visual case before any baseline changes       |
| `/triage [run]`     | The manager separates an infrastructure failure from a test failure         |
| `/correct <case>`   | The manager corrects or retires a case that is wrong or obsolete            |
| `/health [suite]`   | The manager reads pass rate, flaky rate and repeat offenders per suite      |

Two MCP servers are registered in `.mcp.json`. `playwright-test`
(`npx playwright run-test-mcp-server`) is the authoring server the generated agents use. It reads
`playwright.config.ts`, so an agent inherits the base URL, the `data-qa` test id attribute and the
viewport instead of being told them twice, and it exposes generation tools that a general browser
server does not have. [`@playwright/mcp`](https://github.com/microsoft/playwright-mcp) stays
registered for exploration outside test authoring.

Both servers run from pinned local installs rather than `npx -y ...@latest`. An unpinned launcher
resolves and executes a package on every start with no lockfile behind it, which is the documented
supply-chain risk for MCP servers, and it also hides version changes from Renovate. `@playwright/mcp`
is a dependency like any other; the authoring server ships inside `@playwright/test`.

The skills are enforced rather than suggested. Four rules from
`.claude/skills/playwright-pageobject-testing/SKILL.md`, namely no hard waits, no skipped tests, no
forced clicks and every test must assert, are configured as ESLint errors scoped to spec files. A
violation fails `static-checks` before any test runs, because a standard that lives only in prose is
a standard that erodes.

## The Loop

The agents are not five ways to ask for a test. They are one chain, and each link hands the next
something narrower than it received.

1. **Explore.** The planner opens the application through MCP and reads the accessibility tree, so
   the locators that end up in code were seen rather than guessed.
2. **Plan.** It explores and reports; `/plan` writes the file into `specs/test-plans/`, because the
   planner holds no `Write` and a subagent's results return to the conversation that invoked it.
   The plan carries the cases, the states worth
   covering, and an explicit list of what it is leaving out.
3. **Implement one case.** The generator takes a single case from that plan, walks it in the
   browser, and writes the spec, whose `// spec:` header points back at the plan that justifies it.
4. **Page object first.** If a locator it needs does not exist, it goes into the page object before
   it is used. The generated agent's own example writes `page.click(...)` directly, which is exactly
   why the project rules section overrides it.
5. **Review.** The reviewer audits the result against the coding standard and reports. It cannot
   edit, so it cannot quietly fix what it should be reporting.
6. **Heal.** If a case fails, the healer establishes the cause before changing anything, then
   classifies it under the policy in the [README](../README.md#when-a-test-goes-flaky).

**The API suite joins that chain at step 5.** Steps 1 to 4 all assume a page: the planner reads an
accessibility tree, the generator walks the scenario in the browser and writes from its log, and a
missing locator goes into a page object first. An API case has no page to read and no locator to
prove, and the generator's own pipeline opens with `generator_setup_page`, so it stops at its first
tool. The manager's W10 says what replaces those four steps -- the plan comes from the contract the
application publishes rather than a live page, an API client under `utils/apiClients/` takes the page
object's place, and the manager authors the spec. From the reviewer onward nothing changes: the
reviewer audits API plans and specs by the same standard, and the healer's `test_run` takes the `api`
project like any other.

The manager runs that chain for one area and decides which area is next. Its
workflows cover the cases a suite actually meets: a coverage request, a new
functional, visual or API case, a failing baseline, a red pipeline, an existing case that is wrong, a
plan implemented only in part, and a health check.

Three of the four skills are standards rather than steps: they load from the `paths` they declare,
so the agent does not choose them and they are what each step is measured against. The fourth,
`playwright-api-contract`, is a check instead of a standard. It compares the API suite against the
list the application publishes at `/api_list` — which endpoints exist, what each answers, what the
suite covers — so a new endpoint, a changed status code and a withdrawn one are found by comparison
rather than when a test eventually fails. It decides _what_ the API suite should cover; the
page-object skill decides _how_ each case is written.
