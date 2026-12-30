---
description: Run a full plan to implement to review to validate cycle for a feature area
argument-hint: <feature area, or a single case>
allowed-tools: Agent, Read, Write, Edit, Grep, Glob, Bash, TodoWrite
---

Delegate to the **playwright-test-manager** agent.

Feature area: $ARGUMENTS

The manager owns the cycle. For a whole feature it runs W9, which chains the suites in order:
functional to green first, then the visual pass on the page object that pass built, and the API pass
where the feature has endpoints of its own. For a single case it runs W2, W3 or W10 alone, by its
suite. Either way it starts at W1, which answers an already covered state with its ID.

Step order is planner, generator one case at a time, reviewer on the changed files, static checks,
the case, the suite, healer on failure, then `specs/STATUS.md`.

The API pass changes one step of that order, and W10 says which: the planner still writes the plan,
exploring `/api_list` where the contract is published instead of the feature's own page, but the
generator cannot write the spec, because its pipeline writes from a browser log an API call never
reaches. The client and the spec come from the manager. Everything else, from the reviewer onward,
is unchanged.

The review step is not optional because the tests pass. Report the cycle as a table: file, cases
added, review findings, final run result.
