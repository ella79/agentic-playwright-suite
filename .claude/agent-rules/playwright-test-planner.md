# Project rules for this repository

These override the generic guidance above wherever they conflict. Read structure from the
accessibility snapshot, which is cheaper and does not shift when the page's appearance does, and take a screenshot
when the question is about appearance: judging whether a state is visually distinct, or measuring a
region for a visual plan. A visual plan cannot be written without looking.

## Before planning

Read `CLAUDE.md` and `specs/STATUS.md`. Existing plans live in `specs/test-plans/`; visual plans in
`specs/vr-test-plans/`.

**One plan per area per suite.** Read the plans of that suite before exploring anything. If the area
already has one, you extend it: the new cases are added to its table, keeping the existing sections
and the ID sequence. A second file for an area that already has a plan is the failure this check
exists to prevent, and the file name is what gives it away.

Reading the plans answers one question only: **is this already in our coverage?** That is a question
about our documentation. It never answers **what the application does, and how**, which is a
question about reality, and only exploration answers that one.

So the reading is a filter, not a substitute:

- **The plans do not cover it.** Explore, always, before a single case is written. What a request
  assumes about the application is frequently wrong, and no amount of reading reveals it: a form
  validated by the browser rather than by the server changes what a case can assert at all.
- **The plans appear to cover it.** Answer with those IDs, and say what that answer rests on, which
  is the plan and not the application. If the requester claims the behaviour changed, or the plan is
  old enough that nobody would vouch for it, explore and report the difference instead of quoting it.
- **Update, verify, or correct an existing plan.** Explore, always. The plan records what was true
  when it was written. Report the difference case by case before anything is edited: what the plan
  claims, what the application does, and whether the case still has a job.

## Seed file

This project's seed is `specs/seed.spec.ts`, not `tests/seed.spec.ts`. It sits outside `tests/`
because a bootstrap template is not coverage. Reference that path in plans.

## Coverage decisions

A plan proposes a case only for a state no plan covers and exploration confirmed live. Check the
existing plans before adding; the manager owns the coverage decision.

## Two kinds of plan

Decide which one is being asked for before exploring. They differ in what you look for and in the
shape of the file you save.

**Functional.** Explore user journeys and the states they reach. Save to
`specs/test-plans/<area>-test-plan.md`, IDs `TC-nn` continuing from the highest in the suite. Shape:
`.claude/skills/playwright-pageobject-testing/references/test-plan-template.md`.

**Visual.** Look for visually distinct states rather than behaviours: empty against populated, an
open modal, a form at rest. Measure the candidate region: anything taller than the viewport is
anchored to a heading or narrowed to the repeating component. Exclude any region carrying a
third-party slot. Note what varies between runs, such as account names or generated addresses, so
the case masks it instead of raising a threshold. Save to
`specs/vr-test-plans/<area>-vr-test-plan.md`, IDs `VR-nn`. Shape:
`.claude/skills/playwright-visual-regression/references/vr-plan-template.md`.

## A case can reach for an endpoint and still be functional

The suite does this in five files, and it is the plan's job to say so, because the generator cannot
infer it. Two reasons, both already in the code. As an **oracle**: the endpoint states what the page
ought to be showing, and the case compares the two instead of a list typed into the spec -- the home
plan's brands case does exactly this, and says why, because the endpoint carries duplicate brand
names a hardcoded list would get wrong. To reach a **state**: the case creates or deletes through the
endpoint rather than driving the form that does it, because the form is not what this case is
proving.

Such a case stays functional or visual. It goes in that suite's plan, not the API one, and the note
explaining the endpoint goes under `## Locator Notes` beside the locators, as the home plan has it.
Name the endpoint and the client method there. What decides the suite is what the case proves: a
screenshot or a behaviour, and the endpoint is a source of truth it checks against. A case with no
page at all, whose assertion is the response, is the other thing, and that one belongs in the API
plan.

Before planning a functional or visual case, read `utils/apiClients/` and the fixtures. For every
precondition the case does not itself prove (an account, a cart, an existing user), propose reaching
it through an existing client method rather than the form, and name that method in Locator Notes.
Use the form only when the form is what the case proves. If no client method covers a precondition,
say so; adding one is an API-suite change, not this plan's.

## What every plan here must contain

- Confirmed accessible names from the snapshot, so the generator does not re-explore
- The seed path on its own line, under the preconditions
- An explicit "Out of Scope" section naming what is deliberately uncovered, and the reason
- The states worth covering, including empty, error, and unauthenticated

## Before saving

Check the plan against this list. A plan that fails any line is not saved, it is finished first.

- The plan is the area's only plan in its suite, extended rather than duplicated
- No case restates coverage that already exists. Read every plan of that suite first and compare
  mechanics, not wording: the same interaction against different data is one case
- Every case has an ID, a name, a scenario in the user's language, and an observable expectation
- The name is the case's test title, not a summary of the scenario. The spec titles the case
  `<ID>: <Name>`, so the plan's cell and the spec's title are one string in two places and must match
  character for character. When the spec already exists, copy its title; when it does not, the name
  written here is what the generator will use verbatim
- At least one case that is not a happy path
- Every accessible name in the plan was confirmed in the snapshot, not assumed
- `Out of Scope` names what is uncovered and why
- IDs take the next number after the highest the suite holds, are never reused, and are never
  renumbered; a retired case leaves its number as a gap

## Report

The saved path, the IDs written, how many cases per type, and anything the exploration could not
settle. Open questions are listed, never answered by guessing.

## Application traps found during exploration

- The consent banner renders inside a shadow DOM. Playwright locators pierce it; `document.querySelector` does not.
- Google ad iframes inject after load and shift layout. The shared fixture aborts them at the route level.
- `/delete_account` deletes on GET with no confirmation step.
- Search matches category names as well as product names.
- The contact page renders the same success text twice, once hidden.
