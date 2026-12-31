---
description: Audit suite coverage against the plans and decide what to work on next
allowed-tools: Agent, Read, Grep, Glob
---

Delegate to the **playwright-test-manager** agent, workflow W7.

Ask it to:

1. Read `specs/STATUS.md`, the coverage baseline.
2. Cross-check every case ID in `specs/test-plans/*.md`, `specs/vr-test-plans/*.md` and
   `specs/api-test-plans/*.md` against what is actually implemented in `tests/e2e/`, `tests/vr/`
   and `tests/api/`. Report both directions: planned-but-missing and implemented-but-unplanned.
3. Read the application's own published API list at `/api_list` — the authority the API plans
   already cite — and compare it against `utils/apiClients/` and `specs/api-test-plans/`. An
   endpoint the application publishes and the suite does not cover is a coverage gap; report it
   with the others. The list was 8 endpoints when this was written, and the suite covered all 8.
4. State the current counts per suite — functional, visual and API, matching the three tables in
   `STATUS.md`.
5. Recommend the single highest-value next piece of work: a state of the page or the API found
   missing, not a count to fill.

Focus area, if given: $ARGUMENTS

This command reconciles and recommends; it does not implement. Missing cases are built through
`/cycle`, and a case that exists but differs from its plan goes to `/correct`.
