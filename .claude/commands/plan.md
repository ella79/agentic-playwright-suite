---
description: Explore a feature area on the live site via MCP and write a test plan
argument-hint: <feature area, e.g. "recommended items carousel">
allowed-tools: Agent, Read, Write, Grep, Glob, mcp__playwright-test__planner_setup_page, mcp__playwright-test__planner_save_plan, mcp__playwright-test__browser_navigate, mcp__playwright-test__browser_snapshot, mcp__playwright-test__browser_click, mcp__playwright-test__browser_type, mcp__playwright-test__browser_evaluate
---

Delegate to the **playwright-test-planner** agent.

Feature area to plan: $ARGUMENTS

Requirements:

- Call `planner_setup_page` first, then explore through the browser tools. Locators in the plan must
  come from an actual accessibility snapshot, not from memory.
- Record every state the area can be in, including empty, error, and unauthenticated states.
- Write the plan where its suite keeps them, in the format its agent definition specifies, including
  the "Out of Scope" section and confirmed accessible names: `specs/test-plans/<area>-test-plan.md`
  for a functional plan, `specs/vr-test-plans/<area>-vr-test-plan.md` for a visual one,
  `specs/api-test-plans/<area>-api-test-plan.md` for an API one. For that last, the page to explore
  is `/api_list`, where the application publishes its contract: read the entries there rather than a
  feature's own page, and propose a case only for an endpoint the list carries.
- Propose a case only for a state no plan covers and exploration confirmed live.
