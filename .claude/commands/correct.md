---
description: Correct or retire an existing case that is wrong or obsolete, in any of the three suites
argument-hint: <case id or spec file>
allowed-tools: Agent, Read, Edit, Write, Grep, Glob, Bash
---

Delegate to the **playwright-test-manager** agent, workflow W6.

Case: $ARGUMENTS

Send the planner to re-explore the area first. A correction written from the old plan repeats
whatever made it wrong, so establish what the application does now before deciding anything.

The healer edits the spec, since it is the only specialist holding `Edit`. The plan and
`STATUS.md` are the manager's: update the plan first when the change contradicts it, or
traceability becomes a lie. A changed capture means a new baseline, so W4 applies before the commit.

A correction never adds a case. If one is needed you are in W1, not here.

Report: what the plan claimed, what the application does, which of the two outcomes applied —
corrected or retired — and the `STATUS.md` row as it now reads.
