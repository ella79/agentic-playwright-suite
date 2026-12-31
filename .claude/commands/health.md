---
description: Read the suite's health from the runs on disk or the published trend, per suite
argument-hint: [suite, defaults to all three]
allowed-tools: Agent, Read, Grep, Glob, Bash
---

Delegate to the **playwright-test-manager** agent, workflow W8.

Suite: $ARGUMENTS

Know which file holds the run you mean before reading a number from it. `reports/results.json` is
written by the JSON reporter, which the config enables only under `CI`, so locally it is stale and
reports someone else's run. A local run writes `allure-results/` and a junit file named for the
suite. Each run overwrites its own, so read it immediately after the run you care about. The
published `metrics/` page holds the pipeline trend.

Report pass rate, flaky rate, p50, p95 and repeat offenders, per suite. A case that only passes on a
retry is a failing case. Propose actions, not numbers.
