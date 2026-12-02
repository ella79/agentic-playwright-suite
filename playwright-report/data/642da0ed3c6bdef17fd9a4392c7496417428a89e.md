# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: vr-tests/signup.vr.spec.ts >> Visual regression - Signup Page >> VR-16: Signup quick form, error
- Location: vr-tests/signup.vr.spec.ts:79:3

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByText('Email Address already exist!')
Expected: visible
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" getByText('Email Address already exist!') with timeout 5000ms
  - waiting for getByText('Email Address already exist!')

```

```yaml
- heading "This website is under heavy load (queue full)" [level=2]
- paragraph: We're sorry, too many people are accessing this website at the same time. We're working on this problem. Please try again later.
```

# Test source

```ts
  1   | // spec: specs/vr-test-plans/signup-vr-test-plan.md
  2   | // seed: specs/seed.spec.ts
  3   | import { expect, test } from "../utils/fixtures/testFixtures";
  4   | import { AccountApiClient } from "../utils/apiClients/accountApiClient";
  5   | import { buildAccount } from "../utils/testData";
  6   | 
  7   | // Starting a signup navigates to the login page's quick form, which the
  8   | // shared logged-in session every other spec depends on would redirect away
  9   | // from.
  10  | test.use({ storageState: { cookies: [], origins: [] } });
  11  | 
  12  | test.describe("Visual regression - Signup Page", () => {
  13  |   test("VR-13: Signup quick form, default", async ({ page, loginPage }) => {
  14  |     await loginPage.gotoLoginPage();
  15  |     await expect(loginPage.signupHeading).toBeVisible();
  16  |     await expect(loginPage.signupForm).toBeVisible();
  17  | 
  18  |     // A clip, not an element screenshot: the heading is the form's own
  19  |     // sibling inside `.signup-form`, not its parent, so no single locator's
  20  |     // own box covers both.
  21  |     const clip = await loginPage.unionBoundingBox([
  22  |       loginPage.signupHeading,
  23  |       loginPage.signupForm,
  24  |     ]);
  25  |     await expect(page).toHaveScreenshot("signup-quick-form.png", { clip });
  26  |   });
  27  | 
  28  |   test("VR-14: Account Information form", async ({
  29  |     page,
  30  |     loginPage,
  31  |     accountInfoPage,
  32  |   }) => {
  33  |     // A fixed, literal email rather than `buildAccount()`: this step never
  34  |     // submits, so nothing is created, and a per-run generated address would
  35  |     // leave the pre-filled Email field's text different on every capture.
  36  |     const account = buildAccount({ email: "signup.form.preview@example.com" });
  37  |     await loginPage.gotoLoginPage();
  38  |     await loginPage.startSignup(account.name, account.email);
  39  |     await accountInfoPage.scrollToTop(accountInfoPage.enterAccountInfoHeading);
  40  |     await expect(accountInfoPage.enterAccountInfoHeading).toBeVisible();
  41  | 
  42  |     // A viewport capture clipped to just above "Address Information", not the
  43  |     // whole form or the full viewport: the full form is 1,375px tall, taller
  44  |     // than the viewport, and at this scroll position the Address Information
  45  |     // heading already sits at y=511, well inside the 1080px viewport, so an
  46  |     // unclipped capture would bleed into the next section. VR-15 anchors
  47  |     // further down for the address fields themselves. Verified live.
  48  |     const addressHeadingBox =
  49  |       await accountInfoPage.addressInformationHeading.boundingBox();
  50  |     if (!addressHeadingBox) {
  51  |       throw new Error("Address Information heading is not rendered.");
  52  |     }
  53  |     await expect(page).toHaveScreenshot("signup-account-info.png", {
  54  |       clip: {
  55  |         x: 0,
  56  |         y: 0,
  57  |         width: page.viewportSize()?.width ?? 0,
  58  |         height: addressHeadingBox.y,
  59  |       },
  60  |     });
  61  |   });
  62  | 
  63  |   test("VR-15: Address Information form", async ({
  64  |     page,
  65  |     loginPage,
  66  |     accountInfoPage,
  67  |   }) => {
  68  |     const account = buildAccount({ email: "signup.form.preview@example.com" });
  69  |     await loginPage.gotoLoginPage();
  70  |     await loginPage.startSignup(account.name, account.email);
  71  |     await accountInfoPage.scrollToTop(
  72  |       accountInfoPage.addressInformationHeading,
  73  |     );
  74  |     await expect(accountInfoPage.addressInformationHeading).toBeVisible();
  75  | 
  76  |     await expect(page).toHaveScreenshot("signup-address-info.png");
  77  |   });
  78  | 
  79  |   test("VR-16: Signup quick form, error", async ({
  80  |     page,
  81  |     request,
  82  |     loginPage,
  83  |   }) => {
  84  |     // Registered directly through the API with a fixed, literal email rather
  85  |     // than `uniqueAccount`: this case only proves what the rejected form
  86  |     // renders, and a per-run generated address would leave the field's own
  87  |     // text different on every capture.
  88  |     const account = buildAccount({
  89  |       email: "signup.form.duplicate@example.com",
  90  |     });
  91  |     const client = new AccountApiClient(request);
  92  |     await client.createAccount(account);
  93  | 
  94  |     await loginPage.gotoLoginPage();
  95  |     await loginPage.startSignup(account.name, account.email);
> 96  |     await expect(loginPage.signupErrorMessage).toBeVisible();
      |                                                ^ Error: expect(locator).toBeVisible() failed
  97  | 
  98  |     const clip = await loginPage.unionBoundingBox([
  99  |       loginPage.signupHeading,
  100 |       loginPage.signupForm,
  101 |     ]);
  102 |     await expect(page).toHaveScreenshot("signup-quick-form-error.png", {
  103 |       clip,
  104 |     });
  105 | 
  106 |     await client.deleteAccount(account.email, account.password);
  107 |   });
  108 | 
  109 |   test("VR-17: Account Created confirmation", async ({
  110 |     homePage,
  111 |     loginPage,
  112 |     accountInfoPage,
  113 |     confirmationPage,
  114 |   }) => {
  115 |     const account = buildAccount();
  116 |     await loginPage.gotoLoginPage();
  117 |     await loginPage.startSignup(account.name, account.email);
  118 |     await accountInfoPage.createAccount(account);
  119 |     await expect(confirmationPage.accountCreatedBanner).toBeVisible();
  120 | 
  121 |     await expect(confirmationPage.confirmationSection).toHaveScreenshot(
  122 |       "signup-confirmation.png",
  123 |     );
  124 | 
  125 |     // Registered outside any fixture, so this case owns its own cleanup.
  126 |     await confirmationPage.continue();
  127 |     await homePage.deleteAccount();
  128 |     await expect(confirmationPage.accountDeletedBanner).toBeVisible();
  129 |   });
  130 | });
  131 | 
```