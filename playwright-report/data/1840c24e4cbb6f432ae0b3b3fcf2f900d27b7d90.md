# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: tests/login/login.spec.ts >> Login Page >> TC-08: A registered user can sign in with valid credentials
- Location: tests/login/login.spec.ts:29:3

# Error details

```
Error: expect(locator).toContainText(expected) failed

Locator: getByText('Logged in as')
Expected substring: "Jon Doe"
Received string:    ""
Timeout: 5000ms

Call log:
  - Expect "toContainText" getByText('Logged in as') with timeout 5000ms
  - waiting for getByText('Logged in as')
    - found getByRole('heading', { name: /under heavy load/i }), intercepting action to run the handler
    - locator handler has finished, waiting for getByRole('heading', { name: /under heavy load/i }) to be hidden
    14 × locator resolved to visible <h2>This website is under heavy load (queue full)</h2>

```

# Page snapshot

```yaml
- generic [active] [ref=f5e1]:
  - heading "This website is under heavy load (queue full)" [level=2] [ref=f5e2]
  - paragraph [ref=f5e3]: We're sorry, too many people are accessing this website at the same time. We're working on this problem. Please try again later.
```

# Test source

```ts
  1  | // spec: specs/test-plans/login-test-plan.md
  2  | // seed: specs/seed.spec.ts
  3  | import { expect, test } from "../../utils/fixtures/testFixtures";
  4  | import { AccountApiClient } from "../../utils/apiClients/accountApiClient";
  5  | import { buildAccount } from "../../utils/testData";
  6  | import { url } from "../../utils/url";
  7  | 
  8  | // Every case here proves something about the guest/signed-in boundary itself,
  9  | // which the shared logged-in session every other functional spec depends on
  10 | // would redirect away from.
  11 | test.use({ storageState: { cookies: [], origins: [] } });
  12 | 
  13 | test.describe("Login Page", () => {
  14 |   test("TC-07: Signing in with wrong credentials is rejected", async ({
  15 |     page,
  16 |     loginPage,
  17 |     homePage,
  18 |   }) => {
  19 |     const unregistered = buildAccount();
  20 | 
  21 |     await loginPage.gotoLoginPage();
  22 |     await loginPage.login(unregistered.email, "DefinitelyWrong123!");
  23 | 
  24 |     await expect(loginPage.loginErrorMessage).toBeVisible();
  25 |     await expect(page).toHaveURL(new RegExp(`${url.login}$`));
  26 |     await expect(homePage.loggedInAs).toBeHidden();
  27 |   });
  28 | 
  29 |   test("TC-08: A registered user can sign in with valid credentials", async ({
  30 |     homePage,
  31 |     loginPage,
  32 |     uniqueAccount,
  33 |   }) => {
  34 |     // The fixture's own provisioning leaves the session signed in; back to
  35 |     // guest first so this case proves the login form itself.
  36 |     await homePage.gotoHomePage();
  37 |     await homePage.logout();
  38 | 
  39 |     await loginPage.login(uniqueAccount.email, uniqueAccount.password);
  40 | 
> 41 |     await expect(homePage.loggedInAs).toContainText(uniqueAccount.name);
     |                                       ^ Error: expect(locator).toContainText(expected) failed
  42 |     await expect(homePage.logoutLink).toBeVisible();
  43 |   });
  44 | 
  45 |   test("TC-09: Logging out returns the visitor to the guest state", async ({
  46 |     page,
  47 |     homePage,
  48 |     uniqueAccount,
  49 |   }) => {
  50 |     await homePage.gotoHomePage();
  51 |     await expect(homePage.loggedInAs).toContainText(uniqueAccount.name);
  52 | 
  53 |     await homePage.logout();
  54 | 
  55 |     await expect(page).toHaveURL(new RegExp(`${url.login}$`));
  56 |     await expect(homePage.logoutLink).toBeHidden();
  57 |   });
  58 | 
  59 |   test("TC-10: A signed-in user can delete their account, with the deletion confirmed", async ({
  60 |     request,
  61 |     homePage,
  62 |     confirmationPage,
  63 |     uniqueAccount,
  64 |   }) => {
  65 |     await homePage.gotoHomePage();
  66 |     await homePage.deleteAccount();
  67 | 
  68 |     await expect(confirmationPage.accountDeletedBanner).toBeVisible();
  69 |     await expect(confirmationPage.accountDeletedMessage).toBeVisible();
  70 | 
  71 |     // Tells the fixture teardown the account is already gone.
  72 |     uniqueAccount.deleted = true;
  73 | 
  74 |     await test.step("the deletion is confirmed against the API", async () => {
  75 |       const body = await new AccountApiClient(request).getUserDetailByEmail(
  76 |         uniqueAccount.email,
  77 |       );
  78 |       expect(body.responseCode).toBe(404);
  79 |     });
  80 | 
  81 |     await confirmationPage.continue();
  82 |     await expect(homePage.signupLoginLink).toBeVisible();
  83 |   });
  84 | });
  85 | 
```