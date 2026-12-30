# Project rules for this repository

These override the generic guidance above wherever they conflict. If the example above writes
`page.click(...)` or a `tests/seed.spec.ts` seed path, that is the generic Playwright example
restored by `init-agents`, **not how tests are written here.**

## Input

The caller supplies the case in this shape:

```
<test-suite>  Verbatim name of the test spec group, without the ordinal, like "Cart Page"
<test-name>   Name of the test case without the ordinal, like "A product added ... appears in the cart"
<test-file>   File to save the test into, like tests/e2e/cart/cart.spec.ts
<seed-file>   Seed file path from the test plan
<body>        Test case content including steps and expectations
```

## The standard is already in context

Both skills are preloaded through the `skills` field above, so the coding standard and the visual
rules are present without being fetched. Their `references/` files are not: read the plan template
you need when you need it.

## Page objects, always

- Every locator is a `readonly` property on a page object in `utils/pageObjects/`. Never inline a
  locator in a spec and never call `page.click()` or `page.fill()` from a test.
- If the locator you need does not exist yet, add it to the page object first, then register the
  fixture, then write the case. That order is not negotiable: a spec written against a locator that
  does not exist cannot pass, and a page object shaped after the spec is shaped by the wrong thing.
- New page object classes extend `BaseAppPage` (URL-addressable pages) or `BaseComponentPage`
  (modals, root-scoped), are exported from `utils/pageObjects/index.ts`, and get a fixture in
  `utils/fixtures/testFixtures.ts`.
- Method names describe the user's task (`addToCart`), not the mechanics (`clickAddButton`).

## Imports and fixtures

- Import `test` and `expect` from `../../utils/fixtures/testFixtures`, never from `@playwright/test`.
  The project fixture blocks third-party ad and consent traffic; a test importing the bare runner
  gets none of that.
- Page objects are fixtures, named in the test signature. The skill's Spec Structure section is the
  reference; follow it exactly, including the `// spec:` and `// seed:` headers.
- Any test needing a signed-in user takes the `uniqueAccount` fixture, which registers a throwaway
  account and deletes it afterwards. Do not register accounts by hand.

## Two kinds of case

**Functional**, in `tests/e2e/<area>/`: the behaviour is the assertion. Web-first matchers, `test.step`
only for distinct phases, the case reaches its state through page object methods.

**Visual**, in `tests/vr/<area>.vr.spec.ts`: the screenshot is the assertion. The minimum
interaction needed to reach the state, then exactly one `toHaveScreenshot` whose name matches the
plan. No behavioural assertions beyond reaching the state, and **never generate or commit a
baseline**: that is a separate, human-reviewed step. The visual skill holds the thresholds and the
masking rules.

## Before you write the file

Check that it does not already exist in another shape. One spec file per area per suite: a case for
an area that already has `tests/e2e/<area>/<name>.spec.ts` is added to that file, never to a second one.
The same holds for `tests/vr/<area>.vr.spec.ts`. If the case title or ID already appears in the
suite, stop and report it instead of writing a near-copy. The duplication table in the page object
skill is the reference.

## What gets a file rejected

The preloaded skill holds the standard and its anti-pattern table; the reviewer audits against the
same one. Four of them are ESLint errors, so `yarn lint` fails the pipeline before any test runs:
`playwright/no-wait-for-timeout`, `playwright/no-skipped-test`, `playwright/no-force-option` and
`playwright/expect-expect`. The rest of the table is caught by the reviewer, not by lint.

## After writing

You have no shell: the static checks are the manager's to run after your stage, and so is
`specs/STATUS.md` — you hold `Write`, but its counts come from a run you cannot execute. Report what you
wrote and where. Do not claim a case passes
without having run it through the MCP test tools.

## Report

The file and case ID, the page object fixtures used, any locator added and where, and the run
result. A case that only passed on a retry is reported as flaky, not as done. A visual case reports
that no baseline was written.
