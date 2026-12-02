# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: tests/checkout/checkout.spec.ts >> Checkout Page >> TC-20: The checkout page shows the order it will place, ready to proceed
- Location: tests/checkout/checkout.spec.ts:8:3

# Error details

```
Test timeout of 30000ms exceeded.
```

```
Error: locator.click: Test timeout of 30000ms exceeded.
Call log:
  - waiting for getByText('Proceed To Checkout')

```

# Page snapshot

```yaml
- generic [active] [ref=f5e1]:
  - heading "This website is under heavy load (queue full)" [level=2] [ref=f5e2]
  - paragraph [ref=f5e3]: We're sorry, too many people are accessing this website at the same time. We're working on this problem. Please try again later.
```

# Test source

```ts
  1   | import { expect, type Locator, type Page } from "@playwright/test";
  2   | import { BaseAppPage } from "../baseAppPage";
  3   | import { CheckoutGuardModal } from "../shared/checkoutGuardModal";
  4   | import { url } from "../../url";
  5   | 
  6   | export class CartPage extends BaseAppPage {
  7   |   readonly cartItemsSection: Locator;
  8   |   readonly cartTable: Locator;
  9   |   readonly cartRows: Locator;
  10  |   readonly emptyCartMessage: Locator;
  11  |   readonly homeBreadcrumbLink: Locator;
  12  |   readonly proceedToCheckoutButton: Locator;
  13  | 
  14  |   constructor(page: Page) {
  15  |     super(page);
  16  |     // CSS: the section and the table wrapper are layout containers with no
  17  |     // role and no accessible name, and `getByRole("table")` resolves to the
  18  |     // <table> nested inside `#cart_info` rather than the wrapper the capture
  19  |     // needs. The rows are reached through the wrapper for the same reason.
  20  |     // Verified live.
  21  |     this.cartItemsSection = page.locator("#cart_items");
  22  |     this.cartTable = page.locator("#cart_info");
  23  |     this.cartRows = page.locator("#cart_info tbody tr");
  24  |     this.emptyCartMessage = page.getByText(
  25  |       "Cart is empty! Click here to buy products.",
  26  |     );
  27  |     // Scoped to the breadcrumb, not the header: both carry a "Home" link, and
  28  |     // this one's accessible name has no leading icon space, unlike the
  29  |     // header's. Verified live.
  30  |     this.homeBreadcrumbLink = page
  31  |       .getByRole("list")
  32  |       .filter({ hasText: "Shopping Cart" })
  33  |       .getByRole("link", { name: "Home" });
  34  |     // Rendered as an anchor without href, so it carries no link role.
  35  |     this.proceedToCheckoutButton = page.getByText("Proceed To Checkout");
  36  |   }
  37  | 
  38  |   async gotoCartPage(): Promise<void> {
  39  |     // `#cart_items` is the landmark for both of this page's states: it wraps
  40  |     // the table when the cart holds something and the empty-cart message when
  41  |     // it does not, which is why VR-25 captures it empty. Verified live.
  42  |     await this.goto(url.cart, this.cartItemsSection);
  43  |     await expect(this.page).toHaveURL(new RegExp(`${url.cart}$`));
  44  |   }
  45  | 
  46  |   getRow(productName: string): Locator {
  47  |     return this.cartRows.filter({ hasText: productName });
  48  |   }
  49  | 
  50  |   /**
  51  |    * The quantity cell is the only one holding a control: the site renders the
  52  |    * number as a disabled button, which is what tells it apart from the price
  53  |    * and total cells. Verified live.
  54  |    */
  55  |   getRowQuantity(productName: string): Locator {
  56  |     return this.getRow(productName)
  57  |       .getByRole("cell")
  58  |       .filter({ has: this.page.getByRole("button") });
  59  |   }
  60  | 
  61  |   /**
  62  |    * CSS: the row holds three paragraphs, price, quantity and total, none of
  63  |    * them named, so `getByRole("paragraph")` cannot pick this one out. Verified
  64  |    * live.
  65  |    */
  66  |   getRowTotal(productName: string): Locator {
  67  |     return this.getRow(productName).locator(".cart_total_price");
  68  |   }
  69  | 
  70  |   async removeProduct(productName: string): Promise<void> {
  71  |     // Icon-only delete control with no accessible name.
  72  |     await this.getRow(productName).locator(".cart_quantity_delete").click();
  73  |   }
  74  | 
  75  |   async proceedToCheckout(): Promise<void> {
> 76  |     await this.proceedToCheckoutButton.click();
      |                                        ^ Error: locator.click: Test timeout of 30000ms exceeded.
  77  |     // waitForURL waits for the load event, not only the new URL. A capture
  78  |     // measured before checkout.css lands comes out 30px short (VR-28).
  79  |     await this.page.waitForURL(new RegExp(`${url.checkout}$`));
  80  |   }
  81  | 
  82  |   /**
  83  |    * A case that changes the cart runs on an account of its own (see
  84  |    * `testFixtures.ts`), so this normally finds the cart empty; it stays so no
  85  |    * case depends on that.
  86  |    */
  87  |   async clearCart(): Promise<void> {
  88  |     await this.gotoCartPage();
  89  |     let remaining = await this.cartRows.count();
  90  | 
  91  |     while (remaining > 0) {
  92  |       await this.cartRows.first().locator(".cart_quantity_delete").click();
  93  |       await expect(this.cartRows).toHaveCount(remaining - 1);
  94  |       remaining -= 1;
  95  |     }
  96  |   }
  97  | 
  98  |   /**
  99  |    * Anonymous visitors get the account guard instead of the checkout page.
  100 |    */
  101 |   async proceedToCheckoutAsGuest(): Promise<CheckoutGuardModal> {
  102 |     // Not proceedToCheckout(): a guest never navigates, so waiting for the
  103 |     // checkout URL would time out.
  104 |     await this.proceedToCheckoutButton.click();
  105 |     const modal = new CheckoutGuardModal(this.page);
  106 |     await modal.waitForVisible();
  107 |     return modal;
  108 |   }
  109 | }
  110 | 
```