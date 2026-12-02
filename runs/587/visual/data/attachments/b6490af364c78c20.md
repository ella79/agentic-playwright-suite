# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: vr-tests/cart.vr.spec.ts >> Visual regression - Cart Page >> VR-26: Cart, with a product
- Location: vr-tests/cart.vr.spec.ts:15:3

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: locator('#cart_info tbody tr').filter({ hasText: 'Blue Top' })
Expected: visible
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" locator('#cart_info tbody tr').filter({ hasText: 'Blue Top' }) with timeout 5000ms
  - waiting for locator('#cart_info tbody tr').filter({ hasText: 'Blue Top' })

```

```yaml
- heading "This website is under heavy load (queue full)" [level=2]
- paragraph: We're sorry, too many people are accessing this website at the same time. We're working on this problem. Please try again later.
```

# Test source

```ts
  1  | // spec: specs/vr-test-plans/cart-vr-test-plan.md
  2  | // seed: specs/seed.spec.ts
  3  | import { expect, test } from "../utils/fixtures/testFixtures";
  4  | import { CartPage, ProductDetailPage } from "../utils/pageObjects";
  5  | import { products } from "../utils/testData";
  6  | 
  7  | test.describe("Visual regression - Cart Page", () => {
  8  |   test("VR-25: Cart, empty", async ({ cartPage }) => {
  9  |     await cartPage.clearCart();
  10 |     await expect(cartPage.emptyCartMessage).toBeVisible();
  11 | 
  12 |     await expect(cartPage.cartItemsSection).toHaveScreenshot("cart-empty.png");
  13 |   });
  14 | 
  15 |   test("VR-26: Cart, with a product", async ({
  16 |     cartPage,
  17 |     productDetailPage,
  18 |   }) => {
  19 |     await cartPage.clearCart();
  20 |     await productDetailPage.gotoProductDetailPage(products.blueTop.id);
  21 |     const modal = await productDetailPage.addToCart();
  22 |     await modal.viewCart();
> 23 |     await expect(cartPage.getRow(products.blueTop.name)).toBeVisible();
     |                                                          ^ Error: expect(locator).toBeVisible() failed
  24 |     await cartPage.waitForImagesLoaded(cartPage.cartTable);
  25 | 
  26 |     await expect(cartPage.cartTable).toHaveScreenshot("cart-with-item.png", {
  27 |       maxDiffPixelRatio: 0.05, // VR: product photography compresses inconsistently
  28 |     });
  29 |   });
  30 | 
  31 |   test("VR-27: Checkout guard modal", async ({ guestPage }) => {
  32 |     const guestProductDetail = new ProductDetailPage(guestPage);
  33 |     const guestCart = new CartPage(guestPage);
  34 | 
  35 |     await guestProductDetail.gotoProductDetailPage(products.blueTop.id);
  36 |     const modal = await guestProductDetail.addToCart();
  37 |     await modal.viewCart();
  38 | 
  39 |     const guardModal = await guestCart.proceedToCheckoutAsGuest();
  40 |     await expect(guardModal.message).toBeVisible();
  41 | 
  42 |     const clip = await guestCart.unionBoundingBox([
  43 |       guestCart.header,
  44 |       guestCart.footer,
  45 |     ]);
  46 |     await expect(guestPage).toHaveScreenshot("cart-checkout-guard.png", {
  47 |       clip,
  48 |       maxDiffPixelRatio: 0.03, // VR: header-to-footer capture over the page's own product imagery
  49 |     });
  50 |   });
  51 | });
  52 | 
```