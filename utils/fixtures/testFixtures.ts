import path from "path";
import { expect, test as base, type Page } from "@playwright/test";
import { AccountApiClient } from "../apiClients/accountApiClient";
import { CatalogApiClient } from "../apiClients/catalogApiClient";
import { applyAllureLabels } from "./allureLabels";
import {
  AccountInfoPage,
  CartPage,
  CheckoutPage,
  ConfirmationPage,
  HomePage,
  LoginPage,
  OrderConfirmationPage,
  PaymentPage,
  ProductDetailPage,
  ProductsPage,
} from "../pageObjects";
import { buildAccount, type TestAccount } from "../testData";

export interface ActiveAccount extends TestAccount {
  /** Set by a test that deletes the account itself, so teardown skips cleanup. */
  deleted: boolean;
}

/**
 * Page objects reach a test as fixtures, the shape Playwright's fixtures
 * documentation recommends: built on demand for the tests that name them, so a
 * spec declares the surfaces it touches in its signature.
 */
interface PageObjects {
  homePage: HomePage;
  productsPage: ProductsPage;
  productDetailPage: ProductDetailPage;
  loginPage: LoginPage;
  accountInfoPage: AccountInfoPage;
  confirmationPage: ConfirmationPage;
  cartPage: CartPage;
  checkoutPage: CheckoutPage;
  paymentPage: PaymentPage;
  orderConfirmationPage: OrderConfirmationPage;
}

interface Fixtures extends PageObjects {
  uniqueAccount: ActiveAccount;
  guestPage: Page;
  accountApi: AccountApiClient;
  catalogApi: CatalogApiClient;
}

/** Specs whose cases change the cart; the cart belongs to the account, so each case gets its own. */
const CART_SPECS = new Set([
  "cart.spec.ts",
  "checkout.spec.ts",
  "payment.spec.ts",
  "confirmation.spec.ts",
  "cart.vr.spec.ts",
  "checkout.vr.spec.ts",
  "payment.vr.spec.ts",
  "confirmation.vr.spec.ts",
]);

/**
 * Everything the product itself needs to render: its own origin, plus the two
 * Google Fonts hosts its stylesheets reference. Everything else — ads,
 * analytics, consent management, the Maps embed on Contact Us, which no test
 * depends on — is third-party noise, verified against every host the site
 * actually requests across a full run of every page.
 *
 * An allowlist, not a blocklist of known-bad vendors: a blocklist can only
 * ever cover the hosts someone thought to name, and this one already missed
 * one live. Funding Choices' own dialog root has been seen built without
 * ever requesting `fundingchoicesmessages.google.com`, so naming that host
 * more precisely would not have closed the gap either — verified against a
 * real captured failure, not assumed.
 */
const ALLOWED_HOSTS = new Set([
  "automationexercise.com",
  "fonts.googleapis.com",
  "fonts.gstatic.com",
]);

function isAllowedRequest(rawUrl: string): boolean {
  let requestUrl: URL;
  try {
    requestUrl = new URL(rawUrl);
  } catch {
    return true;
  }
  if (requestUrl.protocol !== "http:" && requestUrl.protocol !== "https:") {
    return true;
  }
  return ALLOWED_HOSTS.has(requestUrl.hostname);
}

/**
 * The cart's AJAX write endpoints. Both are GETs that mutate the session cart,
 * so re-issuing one is safe: it sets the same quantity or removes the same row.
 */
const CART_WRITE_ENDPOINTS =
  /automationexercise\.com\/(add_to_cart|delete_cart)\//;

/**
 * The budget for signing a throwaway account in through the form, separate
 * from the test's own. Playwright's documented route for a slow fixture: the
 * cases keep the default 30s to prove what they assert, and the precondition
 * no longer competes with them for it.
 */
const PROVISIONING_TIMEOUT = 60_000;

export const test = base.extend<Fixtures & { allureLabels: void }>({
  /**
   * Labels every result so the dashboard can group and filter it: the two
   * suites separate, each area becomes its own branch, and a case links to the
   * plan that justifies it. Automatic, because a label applied only where
   * someone remembered is a label the report cannot rely on.
   */
  allureLabels: [
    // The empty pattern is Playwright's own signature for a fixture that
    // depends on nothing; naming a dependency here would force it to be built.
    async ({}, use, testInfo) => {
      await applyAllureLabels(testInfo);
      await use();
    },
    { auto: true },
  ],

  /**
   * Provisioning is setup, not the case, so it gets a budget of its own rather
   * than spending the test's. Playwright counts fixture setup against the test
   * timeout by default, and this fixture signs a throwaway account in through
   * the form for every cart spec: measured at 8.3-12.6s of the 30s budget in
   * the chromium run of #163, where it left TC-21 with 21.7s to reach the
   * payment page instead of 30, and the case timed out holding a click. A
   * separate fixture timeout is Playwright's own answer to a slow fixture, and
   * the number the case is judged by stays 30s, so one that is genuinely slow
   * still fails.
   */
  page: [
    async ({ page, request }, use, testInfo) => {
      await hardenPage(page);

      if (!CART_SPECS.has(path.basename(testInfo.file))) {
        await use(page);
        return;
      }

      const account = buildAccount();
      const accounts = new AccountApiClient(request);

      // Drop the shared account's session before signing in as this one.
      await page.context().clearCookies();
      await signInAsNewAccount(page, accounts, account);

      await use(page);

      await removeAccount(accounts, account);
    },
    { scope: "test", timeout: PROVISIONING_TIMEOUT },
  ],

  homePage: async ({ page }, use) => {
    await use(new HomePage(page));
  },

  productsPage: async ({ page }, use) => {
    await use(new ProductsPage(page));
  },

  productDetailPage: async ({ page }, use) => {
    await use(new ProductDetailPage(page));
  },

  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },

  accountInfoPage: async ({ page }, use) => {
    await use(new AccountInfoPage(page));
  },

  confirmationPage: async ({ page }, use) => {
    await use(new ConfirmationPage(page));
  },

  cartPage: async ({ page }, use) => {
    await use(new CartPage(page));
  },

  checkoutPage: async ({ page }, use) => {
    await use(new CheckoutPage(page));
  },

  paymentPage: async ({ page }, use) => {
    await use(new PaymentPage(page));
  },

  orderConfirmationPage: async ({ page }, use) => {
    await use(new OrderConfirmationPage(page));
  },

  /** A throwaway account per test, created and deleted through the API. */
  uniqueAccount: [
    async ({ page, request }, use) => {
      const account: ActiveAccount = { ...buildAccount(), deleted: false };
      const accounts = new AccountApiClient(request);

      await signInAsNewAccount(page, accounts, account);

      await use(account);

      if (!account.deleted) {
        await removeAccount(accounts, account);
      }
    },
    // Same reasoning as `page` above: the sign-in this performs is the
    // precondition, and the cases that depend on it ran 18-25s of their 30s
    // before reaching an assertion.
    { timeout: PROVISIONING_TIMEOUT },
  ],

  /**
   * The two API clients, built on the `request` fixture the same way a page
   * object is built on `page`. A spec that needs one asks for it by name
   * instead of taking `request` and constructing it: the signature then states
   * what the case actually uses, and `request` stays out of specs that never
   * touch it for themselves. Both are stateless wrappers, so there is nothing
   * to tear down.
   */
  accountApi: async ({ request }, use) => {
    await use(new AccountApiClient(request));
  },

  catalogApi: async ({ request }, use) => {
    await use(new CatalogApiClient(request));
  },

  /** A signed-out page, for a case that compares a guest with the signed-in visitor. */
  guestPage: async ({ browser }, use) => {
    const context = await browser.newContext({
      storageState: { cookies: [], origins: [] },
    });
    const page = await context.newPage();
    await hardenPage(page);
    await use(page);
    await context.close();
  },
});

/** Every page the suite drives gets the same protection from third-party noise. */
async function hardenPage(page: Page): Promise<void> {
  await page.route(
    (url) => !isAllowedRequest(url.href),
    (route) => route.abort(),
  );

  // Google's consent dialog can cover the page: accept it when it renders, and
  // remove the empty container it leaves, which still intercepts clicks, when
  // its script is blocked.
  await page.addLocatorHandler(
    page.locator(".fc-consent-root"),
    async (root) => {
      const consent = root.getByRole("button", { name: "Consent" });
      if (await consent.isVisible()) {
        await consent.click();
      } else {
        await root.evaluate((el) => el.remove());
      }
    },
  );

  /**
   * The host answers HTTP 200 with "This website is under heavy load (queue
   * full)" in place of the page it was asked for while it is shedding load, so
   * `response.ok()` cannot see it and a case goes on to assert against an
   * error page: 3 of the 4 failures in the WebKit run of 169, and why the
   * suite failed a different case on every run while the assertions themselves
   * were never wrong.
   *
   * A handler rather than a route: Playwright runs it before every
   * actionability check and before every auto-waiting assertion, which is what
   * reaches a listing arrived at by clicking, where no `goto` of ours runs.
   * And `reload` is a real navigation, so the session the application
   * establishes survives it — replacing the response instead, through
   * `route.fulfill`, drops its `Set-Cookie` and breaks every case that signs
   * in through the form.
   *
   * Playwright waits for the notice to be gone before letting the assertion
   * continue, so a reload that lands on the real page ends the handler; a host
   * that keeps shedding fails the case on its own timeout, which is the honest
   * outcome.
   */
  await page.addLocatorHandler(
    page.getByRole("heading", { name: /under heavy load/i }),
    async () => {
      await page.reload({ waitUntil: "domcontentloaded" });
    },
  );

  // One retry on a cart write the host sheds with a 5xx; a broken endpoint
  // still fails twice.
  await page.route(CART_WRITE_ENDPOINTS, async (route, request) => {
    if (request.method() !== "GET") {
      return route.fallback();
    }

    let response = await route.fetch();
    if (response.status() >= 500) {
      response = await route.fetch();
    }

    await route.fulfill({ response });
  });
}

/** The login API sets no session cookie, so the browser signs in through the form. */
async function signInAsNewAccount(
  page: Page,
  accounts: AccountApiClient,
  account: TestAccount,
): Promise<void> {
  // No retry of its own: the client re-sends what the host sheds, so what
  // arrives here is the application's own answer and a second retry around it
  // would only re-ask a question already answered. A re-sent signup is why the
  // account already existing counts as created here.
  const created = await accounts.createAccount(account);
  const exists =
    created.responseCode === 400 && created.message.includes("already exists");

  if (created.responseCode !== 201 && !exists) {
    throw new Error(
      `POST /api/createAccount answered ${created.responseCode}: ${created.message}`,
    );
  }

  await new LoginPage(page).signIn(account.email, account.password);
}

/** Confirms the deletion, so a failed cleanup surfaces instead of leaking accounts. */
async function removeAccount(
  accounts: AccountApiClient,
  account: TestAccount,
): Promise<void> {
  // No retry here either, for the reason the signup carries. A re-sent
  // deletion answers 404 once the first one landed, which is the outcome this
  // wants either way. The lookup below is what proves the account is gone.
  const deleted = await accounts.deleteAccount(account.email, account.password);

  if (deleted.responseCode !== 200 && deleted.responseCode !== 404) {
    throw new Error(
      `DELETE /api/deleteAccount answered ${deleted.responseCode}: ${deleted.message}`,
    );
  }

  // The one retry left, and the only one here that is not about the host: it
  // waits for the account to actually be gone, a state the application reaches
  // on its own schedule. The client's own re-send sits under it and answers a
  // different question, so neither stands in for the other.
  await expect(async () => {
    const lookup = await accounts.getUserDetailByEmail(account.email);
    expect(lookup.responseCode).toBe(404);
  }).toPass();
}

export { expect } from "@playwright/test";
