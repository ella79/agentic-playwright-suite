# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: vr-tests/login.vr.spec.ts >> Visual regression - Login Page >> VR-12: Login form, error
- Location: vr-tests/login.vr.spec.ts:29:3

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator:  getByText('Your email or password is incorrect!')
Expected: visible
Received: undefined
Timeout:  5000ms

Call log:
  - Expect "toBeVisible" getByText('Your email or password is incorrect!') with timeout 5000ms
  - waiting for getByText('Your email or password is incorrect!')
    - found getByRole('heading', { name: /under heavy load/i }), intercepting action to run the handler
    - locator handler has finished, waiting for getByRole('heading', { name: /under heavy load/i }) to be hidden
    14 × locator resolved to visible <h2>This website is under heavy load (queue full)</h2>

```

# Page snapshot

```yaml
- generic [active] [ref=f2e1]:
  - heading "This website is under heavy load (queue full)" [level=2] [ref=f2e2]
  - paragraph [ref=f2e3]: We're sorry, too many people are accessing this website at the same time. We're working on this problem. Please try again later.
```

# Test source

```ts
  1  | // spec: specs/vr-test-plans/login-vr-test-plan.md
  2  | // seed: specs/seed.spec.ts
  3  | import { expect, test } from "../utils/fixtures/testFixtures";
  4  | 
  5  | // Every case here proves what the login form itself looks like, which the
  6  | // shared logged-in session every other spec depends on would redirect away
  7  | // from.
  8  | test.use({ storageState: { cookies: [], origins: [] } });
  9  | 
  10 | test.describe("Visual regression - Login Page", () => {
  11 |   test.beforeEach(async ({ loginPage }) => {
  12 |     await loginPage.gotoLoginPage();
  13 |   });
  14 | 
  15 |   test("VR-11: Login form, default", async ({ page, loginPage }) => {
  16 |     await expect(loginPage.loginHeading).toBeVisible();
  17 |     await expect(loginPage.loginForm).toBeVisible();
  18 | 
  19 |     // A clip, not an element screenshot: the heading is the form's own
  20 |     // sibling inside `.login-form`, not its parent, so no single locator's
  21 |     // own box covers both.
  22 |     const clip = await loginPage.unionBoundingBox([
  23 |       loginPage.loginHeading,
  24 |       loginPage.loginForm,
  25 |     ]);
  26 |     await expect(page).toHaveScreenshot("login-default.png", { clip });
  27 |   });
  28 | 
  29 |   test("VR-12: Login form, error", async ({ page, loginPage }) => {
  30 |     // A fixed, literal email rather than `buildAccount()`: this case only
  31 |     // proves what the error state renders, and a per-run generated address
  32 |     // would leave the field's own text different on every capture.
  33 |     await loginPage.login("nobody@example.com", "DefinitelyWrong123!");
> 34 |     await expect(loginPage.loginErrorMessage).toBeVisible();
     |                                               ^ Error: expect(locator).toBeVisible() failed
  35 | 
  36 |     const clip = await loginPage.unionBoundingBox([
  37 |       loginPage.loginHeading,
  38 |       loginPage.loginForm,
  39 |     ]);
  40 |     await expect(page).toHaveScreenshot("login-error.png", { clip });
  41 |   });
  42 | });
  43 | 
```