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

/** Page objects as fixtures, built only for the tests that name them. */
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
  guestHomePage: HomePage;
  guestProductDetailPage: ProductDetailPage;
  guestCartPage: CartPage;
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
 * The hosts the product needs to render; every other request (ads, analytics,
 * consent, Maps) is aborted. An allowlist, because a blocklist only covers the
 * hosts someone thought to name.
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

/** The cart's write endpoints: idempotent GETs, so re-sending one is safe. */
const CART_WRITE_ENDPOINTS =
  /automationexercise\.com\/(add_to_cart|delete_cart)\//;

/** Budget for signing a throwaway account in, separate from the test's own 30s. */
const PROVISIONING_TIMEOUT = 60_000;

export const test = base.extend<Fixtures & { allureLabels: void }>({
  /** Labels every result with its suite, area and plan; automatic, so none is missed. */
  allureLabels: [
    // `{}`: depends on no other fixture.
    async ({}, use, testInfo) => {
      await applyAllureLabels(testInfo);
      await use();
    },
    { auto: true },
  ],

  /**
   * A hardened page; in the cart specs, signed into an account of its own.
   * The sign-in is setup, so it runs on the provisioning budget, not the test's.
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
    // The sign-in is setup, as in `page`.
    { timeout: PROVISIONING_TIMEOUT },
  ],

  /** API clients, built on `request` as page objects are on `page`; stateless. */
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

  /** Page objects on `guestPage`, for the guest half of such a case. */
  guestHomePage: async ({ guestPage }, use) => {
    await use(new HomePage(guestPage));
  },

  guestProductDetailPage: async ({ guestPage }, use) => {
    await use(new ProductDetailPage(guestPage));
  },

  guestCartPage: async ({ guestPage }, use) => {
    await use(new CartPage(guestPage));
  },
});

/** Every page the suite drives gets the same protection from third-party noise. */
async function hardenPage(page: Page): Promise<void> {
  await page.route(
    (url) => !isAllowedRequest(url.href),
    (route) => route.abort(),
  );

  // Accept the consent dialog, or remove its empty container, which still
  // intercepts clicks.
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
   * Under load the host answers 200 with a "heavy load" page instead of the
   * real one; reload until it is gone, or let the case time out. A handler, not
   * a route: it runs before every action and assertion, and a reload keeps the
   * session cookie that `route.fulfill` would drop.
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
  // "Already exists" counts as created: the client may have re-sent the signup.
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
  // 404 counts as deleted: the client may have re-sent the deletion.
  const deleted = await accounts.deleteAccount(account.email, account.password);

  if (deleted.responseCode !== 200 && deleted.responseCode !== 404) {
    throw new Error(
      `DELETE /api/deleteAccount answered ${deleted.responseCode}: ${deleted.message}`,
    );
  }

  // Wait until the lookup confirms the account is gone.
  await expect(async () => {
    const lookup = await accounts.getUserDetailByEmail(account.email);
    expect(lookup.responseCode).toBe(404);
  }).toPass();
}

export { expect } from "@playwright/test";
