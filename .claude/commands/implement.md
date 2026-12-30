---
description: Implement one test case from an existing plan
argument-hint: <case id, e.g. "TC-21" or "VR-21">
allowed-tools: Agent, Read, Write, Edit, Grep, Glob, Bash
---

Delegate to the **playwright-test-generator** agent.

Case to implement: $ARGUMENTS

**An API case does not come here.** The generator's pipeline opens with `generator_setup_page` and
writes from the browser log it produces, so a case with no page stops at its first tool. Send an
`API-` case to the **playwright-test-manager** agent for W10 instead, which authors it from the
published contract. The rest of this file -- the static checks, the healer for the run, the
`STATUS.md` row -- applies to it unchanged.

Requirements:

- Read the plan the case belongs to first. Implement exactly that case, nothing adjacent.
- Follow `.claude/skills/playwright-pageobject-testing/SKILL.md`. For a visual case, also follow
  `.claude/skills/playwright-visual-regression/SKILL.md`.
- Reuse existing page objects before writing new ones. Any new class extends `BaseAppPage` or
  `BaseComponentPage` and is exported from `utils/pageObjects/index.ts`.

When it returns, run `yarn typecheck && yarn lint` yourself: the generator holds no shell, and neither
does any of Playwright's three agents.

Then give the case to the **playwright-test-healer** agent for the run. It is the only agent that runs
tests, which is Playwright's own division -- the generator writes the files, the healer executes them
-- and its documentation says in as many words that generated tests "may include initial errors that
can be healed automatically by the healer agent". The generator proved each step live, one at a time,
but never ran the file as a file, so this is the first time the case runs as one. Ask for the whole
suite, not the case alone: a new page object or fixture is shared from the moment it exists. A case
that only passed on a retry is reported as flaky, not as done.

Then hand the result to the **playwright-test-manager** agent, so the case reaches
`specs/STATUS.md`. Its row gains one in `Test Cases` and one in `Implemented`, in that suite's table
only, and the result columns carry the numbers of the run you just made. The generator cannot do
this and is told not to try: those counts come from a run it has no shell to execute. A case
implemented but absent from `STATUS.md` is coverage the next reader cannot see.
