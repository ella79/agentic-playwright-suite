# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: tests/signup/signup.spec.ts >> Signup Page >> TC-12: Signing up with an already registered email is rejected
- Location: tests/signup/signup.spec.ts:52:3

# Error details

```
Error: Test timeout of 30000ms exceeded
```

# Page snapshot

```yaml
- generic [active] [ref=e1]:
  - heading "This website is under heavy load (queue full)" [level=2] [ref=e2]
  - paragraph [ref=e3]: We're sorry, too many people are accessing this website at the same time. We're working on this problem. Please try again later.
```

# Test source

```ts
  1   | import { expect, type Locator, type Page } from "@playwright/test";
  2   | import { BaseAppPage } from "../baseAppPage";
  3   | import { url } from "../../url";
  4   | 
  5   | /**
  6   |  * The application serves login and signup entry from one route, as two separate
  7   |  * forms. Both are modelled here because a user sees a single page.
  8   |  */
  9   | export class LoginPage extends BaseAppPage {
  10  |   readonly loginHeading: Locator;
  11  |   readonly loginEmailInput: Locator;
  12  |   readonly loginPasswordInput: Locator;
  13  |   readonly loginButton: Locator;
  14  |   readonly loginErrorMessage: Locator;
  15  | 
  16  |   readonly signupHeading: Locator;
  17  |   readonly signupNameInput: Locator;
  18  |   readonly signupEmailInput: Locator;
  19  |   readonly signupButton: Locator;
  20  |   readonly signupErrorMessage: Locator;
  21  | 
  22  |   readonly loginForm: Locator;
  23  |   readonly signupForm: Locator;
  24  | 
  25  |   constructor(page: Page) {
  26  |     super(page);
  27  |     // CSS: a form has no role until it carries an accessible name, and these
  28  |     // carry none. Scoped by action because the page holds two of them, and the
  29  |     // scope is what lets the fields inside be addressed by placeholder: both
  30  |     // forms have a field placeheld "Email Address".
  31  |     this.loginForm = page.locator('form[action="/login"]');
  32  |     this.signupForm = page.locator('form[action="/signup"]');
  33  | 
  34  |     this.loginHeading = page.getByRole("heading", {
  35  |       name: "Login to your account",
  36  |     });
  37  |     this.loginEmailInput = this.loginForm.getByPlaceholder("Email Address");
  38  |     this.loginPasswordInput = this.loginForm.getByPlaceholder("Password");
  39  |     this.loginButton = page.getByRole("button", { name: "Login" });
  40  |     this.loginErrorMessage = page.getByText(
  41  |       "Your email or password is incorrect!",
  42  |     );
  43  | 
  44  |     this.signupHeading = page.getByRole("heading", {
  45  |       name: "New User Signup!",
  46  |     });
  47  |     this.signupNameInput = this.signupForm.getByPlaceholder("Name");
  48  |     this.signupEmailInput = this.signupForm.getByPlaceholder("Email Address");
  49  |     this.signupButton = page.getByRole("button", { name: "Signup" });
  50  |     this.signupErrorMessage = page.getByText("Email Address already exist!");
  51  |   }
  52  | 
  53  |   async gotoLoginPage(): Promise<void> {
  54  |     await this.goto(url.login, this.loginHeading);
  55  |     await expect(this.page).toHaveURL(new RegExp(`${url.login}$`));
  56  |   }
  57  | 
  58  |   async login(email: string, password: string): Promise<void> {
  59  |     await this.loginEmailInput.fill(email);
  60  |     await this.loginPasswordInput.fill(password);
  61  |     await this.loginButton.click();
  62  |     // The submit replaces the document whichever way it goes: a session lands
  63  |     // on the home page, a rejection re-renders the form carrying its error.
  64  |     // Neither is a new address in both cases, so there is no URL to wait for —
  65  |     // the document itself is what the caller needs, and returning on the click
  66  |     // alone left it asserting against whatever was still on screen. TC-07 and
  67  |     // TC-08 both failed that way, on an error message and a header that were
  68  |     // never missing, only late.
  69  |     await this.page.waitForLoadState("domcontentloaded");
  70  |   }
  71  | 
  72  |   /**
  73  |    * Signs in as a precondition, for a caller that needs a session rather than
  74  |    * proof that the form works; a case about the form itself drives
  75  |    * `gotoLoginPage` and `login` directly, and asserts its own outcome.
  76  |    *
  77  |    * Submitted again rather than waited on. The host sheds load on this POST
  78  |    * too, and what comes back then is a page instead of a session: the form
  79  |    * submits, and the header never gains the link an assertion could wait for.
  80  |    * Arriving at the form is part of the retry because that page is gone once
  81  |    * the submission lands somewhere else. Credentials that are genuinely wrong
  82  |    * fail every attempt, so this cannot turn a real failure into a pass.
  83  |    *
  84  |    * The session is asserted, not merely waited for, and the assertion's own
  85  |    * cap is the point rather than an oversight. An uncapped wait here was
  86  |    * tried: it waits out a slow submission, but a shed one has nothing to
  87  |    * wait for, and the wait then spends the test's whole budget without the
  88  |    * retry around it ever taking a turn. Waiting and retrying cannot both have
  89  |    * the budget; the cap is what hands it from one to the other, and the host
  90  |    * this suite runs against sheds submissions rather than merely delaying
  91  |    * them. Measured, not assumed: the uncapped version left the sign-in
  92  |    * reporting a bare test timeout with neither a session nor a rejection on
  93  |    * the page, which is the shed answer and the one only a resubmission
  94  |    * reaches.
  95  |    */
  96  |   async signIn(email: string, password: string): Promise<void> {
  97  |     await expect(async () => {
  98  |       await this.navigate(url.login);
  99  |       await this.login(email, password);
  100 |       await expect(this.logoutLink).toBeVisible();
> 101 |     }).toPass();
      |        ^ Error: Test timeout of 30000ms exceeded
  102 |   }
  103 | 
  104 |   async startSignup(name: string, email: string): Promise<void> {
  105 |     await this.signupNameInput.fill(name);
  106 |     await this.signupEmailInput.fill(email);
  107 |     await this.signupButton.click();
  108 |     // Either the account information form or this one again carrying its
  109 |     // error: both replace the document, neither is a single address to wait
  110 |     // for.
  111 |     await this.page.waitForLoadState("domcontentloaded");
  112 |   }
  113 | }
  114 | 
```