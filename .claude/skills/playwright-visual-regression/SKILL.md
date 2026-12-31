---
name: playwright-visual-regression
description: Create and maintain visual regression tests, what to screenshot, how to stabilize state first, threshold selection, masking third-party noise, and baseline management. Use when adding VR coverage or diagnosing a flaky screenshot.
paths:
  - tests/vr/**
  - specs/vr-test-plans/**
---

# Visual Regression Skill

## Outcome

Screenshots that fail when the product's appearance changes and at no other time. A VR suite that
cries wolf gets ignored, which is worse than having none.

## Repository Conventions

| Path                                    | Purpose                                               |
| --------------------------------------- | ----------------------------------------------------- |
| `tests/vr/`                             | VR spec files, one per feature area                   |
| `tests/vr/<name>.vr.spec.ts-snapshots/` | Baseline PNGs, created by Playwright next to the spec |
| `specs/vr-test-plans/`                  | VR test plans                                         |

| Item       | Pattern              | Example                     |
| ---------- | -------------------- | --------------------------- |
| Spec file  | `<area>.vr.spec.ts`  | `cart.vr.spec.ts`           |
| Screenshot | `<area>-<state>.png` | `cart-with-single-item.png` |

Playwright appends the project name and the platform (`-visual-regression-linux.png`) itself. Baselines are generated on
Linux to match CI. A baseline captured on Windows or macOS will not match and must not be
committed.

## Plan shape

`specs/vr-test-plans/` follows [references/vr-plan-template.md](references/vr-plan-template.md).

## Before adding a capture

Four questions, and a no to any of them means the case does not exist. Answer the first and the
third by **taking one throwaway capture and looking at it**, never by reasoning about what the
browser probably does: native validation bubbles, for instance, do appear in a Playwright screenshot
and do persist, which is the opposite of what most people assume.

1. Is this state **visually distinct** from one already captured, or does it merely repeat it?
2. Does the region **fit the viewport**, or does it need anchoring to a heading?
3. What **varies per run** in it, so it can be masked instead of tolerated by a threshold?
4. Does it carry any **third-party slot**, in which case it is not capturable here at all?

## Config that a capture depends on

| Setting                     | Value                                             |
| --------------------------- | ------------------------------------------------- |
| Default `maxDiffPixelRatio` | `0.01`, set globally in `expect.toHaveScreenshot` |
| `animations`                | `disabled`, also global                           |
| Viewport                    | 1920x1080                                         |
| Project                     | `visual-regression`, Chromium only                |
| Baselines                   | `tests/vr/<area>.vr.spec.ts-snapshots/`, Linux    |

## Spec Structure

```typescript
// spec: specs/vr-test-plans/cart-vr-test-plan.md
// seed: specs/seed.spec.ts
import { expect, test } from "../utils/fixtures/testFixtures";

test.describe("Visual regression - Cart Page", () => {
  test.beforeEach(async ({ cartPage }) => {
    await cartPage.gotoCartPage();
  });

  test("VR-10: Empty cart state", async ({ cartPage }) => {
    await expect(cartPage.emptyCartMessage).toBeVisible();

    await expect(cartPage.cartItemsSection).toHaveScreenshot("cart-empty.png");
  });
});
```

Headers, fixtures and the rest of the coding standard, Sentence case for a case's `Name` included,
are in `.claude/skills/playwright-pageobject-testing/SKILL.md`. What follows here is only what is
specific to a screenshot.

One difference from the functional side: `test.describe` here carries the `Visual regression -`
prefix ahead of the same `<Feature> Page` name, so a reader can tell which suite a describe block
belongs to without opening the file: `Visual regression - Cart Page`.

## What To Screenshot

**Do:** the states a component actually renders differently. The list the field agrees on is default,
empty, error, success, and signed-in against signed-out, plus an open modal and a form's layout. An
error state qualifies even though it carries text: what breaks there is the banner's colour, its
placement and the reflow it causes, and no assertion notices any of that.

**Do not:** every data permutation, a change of wording in the same rendered state, hover states
(cursor position varies), or anything containing a third-party ad slot.

The test is whether the **rendering** differs, not whether the **text** does. A filtered listing that
draws the same grid with different products is one state; a listing that turns into an empty result
block is another.

## The VR / E2E Boundary

| Question              | Where it belongs |
| --------------------- | ---------------- |
| Does it look right?   | VR test          |
| Does it work?         | Functional E2E   |
| Is the label correct? | Functional E2E   |

A VR test contains the minimum interaction needed to reach the state, then one screenshot. If a VR
test has five assertions, it is a functional test wearing a costume.

## State Preparation

Screenshots are only meaningful once the UI has settled:

```typescript
await productsPage.gotoProductsPage();
await expect(productsPage.productGrid).toBeVisible();
await productsPage.productGrid.scrollIntoViewIfNeeded();
await expect(productsPage.firstProductCard).toBeVisible();

await expect(productsPage.firstProductCard).toHaveScreenshot(
  "products-card-default.png",
);
```

1. Navigate.
2. Wait for the target to be **visible**: never screenshot on hope.
3. Scroll into view if the element lazy-loads.
4. Reach the target state through the page object.
5. Capture.

A precondition the capture does not show, such as an account that must already exist, is reached
through a client fixture (`accountApi`) rather than the form, and named in the plan's Notes, as
VR-16 does.

`animations: "disabled"` is set globally in `playwright.config.ts`.

## Element vs Page Screenshots

Prefer element-level captures. They isolate the component from page chrome and, critically in this
application, from ad iframes that inject at unpredictable offsets.

```typescript
// Preferred, scoped to the component
await expect(cartPage.cartTable).toHaveScreenshot("cart-with-single-item.png");

// Only when the visual genuinely spans the viewport (modal over the page)
await expect(page).toHaveScreenshot("checkout-guard-modal.png", {
  maxDiffPixelRatio: 0.03,
});
```

## Two Site-Specific Gotchas, Verified Live

Both recur across this application rather than in one page, so check for them before trusting a
locator's own bounding box.

**Zero-height Bootstrap rows.** This site pairs Bootstrap 3 CSS with markup that assumes a clearfix
it does not have: a `.row` or `.form-row` whose children are floated collapses to its own zero
height, even while its content paints real, visible pixels on the page. An element screenshot of
that row itself captures nothing — Playwright treats it as not visible, or crops to an empty box.
Confirmed on the hero carousel's active slide, the product showcase row, the review success banner's
row, and the newsletter success banner's row. The fix is never to wait longer: find the nearest
ancestor with a real, non-collapsed height (verify with `locator.boundingBox()` before trusting it)
and capture that instead, or fall back to a full-page capture when no such ancestor exists.

**A heading that is a sibling, not a parent.** A section's title and its content are often two
separate elements next to each other, not one wrapping the other — unlike this suite's own Brands
sidebar, where the heading genuinely is the first child of the container. Screenshotting the content
locator alone then omits the title, which reads as an incomplete capture even though nothing is
technically wrong with it. `BaseAppPage.unionBoundingBox(locators)` computes the smallest rectangle
covering several locators' own boxes for exactly this case:

```typescript
const clip = await homePage.unionBoundingBox([
  homePage.categoryHeading,
  homePage.categorySidebar,
]);
await expect(page).toHaveScreenshot("home-category-sidebar.png", { clip });
```

Reach for this only when no existing element already wraps both — check the live DOM first, since
sometimes it does (Brands' own `<h2>`, the review form's `.category-tab.shop-details-tab` wrapper).
A locator change that fixes the frame is always preferable to a clip that works around it.

## Thresholds

| Content                        | `maxDiffPixelRatio` | Why                                 |
| ------------------------------ | ------------------- | ----------------------------------- |
| Static layout, no images       | `0.01` (default)    | Any change is meaningful            |
| Layout with text               | `0.01`–`0.03`       | Font rendering varies slightly      |
| Product images, gradients      | `0.05`–`0.08`       | Image decoding and compression vary |
| Full-page with dynamic regions | `0.03`              | Surrounding content adds noise      |

Start at the default. Raise only after a test has actually proven flaky, and document why inline:

```typescript
await expect(productCard).toHaveScreenshot("products-card-default.png", {
  maxDiffPixelRatio: 0.06, // VR: product imagery is served with varying compression
});
```

## Masking Third-Party Noise

This application serves Google ad iframes and a consent banner. Mask anything that is not ours:

```typescript
await expect(page).toHaveScreenshot("home-hero.png", {
  mask: [page.locator("iframe"), page.locator("ins")],
});
```

The banner itself never renders: the shared fixture aborts every host outside the product's
allowlist, the banner's included, and removes the empty consent container that can still appear. If
one shows in a diff, something is loading that should be blocked, not a missing dismiss step.

## Baseline Management

```bash
yarn test:vr            # run against committed baselines
yarn docker:vr          # run in the Linux image CI uses
yarn docker:vr:update   # regenerate with rendering identical to CI
yarn test:vr:report     # open the last report, with the diffs
```

Baselines are Chromium on Linux. A set written on the host is gitignored, so regeneration goes
through Docker locally, or through the `Update VR baselines` workflow, which takes a mandatory
reason, commits it with the baselines, and uploads the regenerated set for review.

- Baselines are committed. They are the reference the suite is judged against.
- Update them only when the visual change is intentional **and verified**: look at the diff image in
  the HTML report before regenerating.
- After regenerating, review `git diff --stat`. Only the files you expected should have changed. A
  surprise baseline change is a finding.
- Delete orphaned baselines when a test is renamed or removed.

## Size Rule

No baseline may be taller than the viewport. A capture a reviewer cannot scan in one screen is not a
regression check. A diff in it gets approved without being read, which is worse than no test.

The application's `.features_items` grid is 13,347 pixels tall and demonstrates both failure modes:
the baseline is unreviewable, and the capture expires on the stability check under parallel load
because product photography is still streaming in. When a region is genuinely larger than the
viewport, anchor its heading with `scrollToTop` and capture the viewport instead, or scope the
capture to the repeating component.

## Page objects are shared

Both suites use the same page objects, and that is the point: a capture often needs an element no
functional case ever had a reason to address, most often a wrapper that gives the shot its frame.
**Add it to the shared page object like any other locator.** A locator used by one visual case and no
functional case is normal and correct.

What is forbidden is a parallel structure: a VR-only page object class beside the real one, a
locator written inline in a `.vr.spec.ts`, or a second name for an element the page object already
exposes. The class is shared; which suite happens to use a given member is not a property of it.

## Vendor documentation

[references/playwright-vr-best-practices.md](references/playwright-vr-best-practices.md) maps this
guidance onto the repository, with the commands, the thresholds and the departures spelled out.

- [Visual comparisons](https://playwright.dev/docs/test-snapshots)
- [`toHaveScreenshot` on a page](https://playwright.dev/docs/api/class-pageassertions#page-assertions-to-have-screenshot-2)
- [`toHaveScreenshot` on a locator](https://playwright.dev/docs/api/class-locatorassertions#locator-assertions-to-have-screenshot-2)
- [`snapshotPathTemplate`](https://playwright.dev/docs/api/class-testconfig#test-config-snapshot-path-template)

## Anti-Patterns

- Screenshotting without a preceding visibility assertion
- Raising a threshold above `0.08` to silence a diff instead of investigating it
- Committing a baseline generated on a developer machine rather than the CI platform
- Full-page screenshots of a component that fits in a box
- Updating baselines as a reflex when CI goes red
