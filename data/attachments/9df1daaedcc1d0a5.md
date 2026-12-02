# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: tests/cart/cart.spec.ts >> Cart Page >> TC-19: Proceeding to checkout differs for a guest and a signed-in visitor
- Location: tests/cart/cart.spec.ts:55:3

# Error details

```
Test timeout of 30000ms exceeded.
```

```
Error: locator.waitFor: Test timeout of 30000ms exceeded.
Call log:
  - waiting for locator('#cartModal') to be visible
    39 × locator resolved to hidden <div id="cartModal" class="modal fade">…</div>

```

# Page snapshot

```yaml
- generic [active] [ref=f1e1]:
  - banner [ref=f1e2]:
    - generic [ref=f1e5]:
      - link [ref=f1e8]:
        - /url: /
        - img "Website for automation practice" [ref=f1e9]
      - list [ref=f1e12]:
        - listitem [ref=f1e13]:
          - link " Home" [ref=f1e14]:
            - /url: /
            - generic [ref=f1e15]: 
            - text: Home
        - listitem [ref=f1e16]:
          - link " Products" [ref=f1e17]:
            - /url: /products
            - generic [ref=f1e18]: 
            - text: Products
        - listitem [ref=f1e19]:
          - link " Cart" [ref=f1e20]:
            - /url: /view_cart
            - generic [ref=f1e21]: 
            - text: Cart
        - listitem [ref=f1e22]:
          - link " Signup / Login" [ref=f1e23]:
            - /url: /login
            - generic [ref=f1e24]: 
            - text: Signup / Login
        - listitem [ref=f1e25]:
          - link " Test Cases" [ref=f1e26]:
            - /url: /test_cases
            - generic [ref=f1e27]: 
            - text: Test Cases
        - listitem [ref=f1e28]:
          - link " API Testing" [ref=f1e29]:
            - /url: /api_list
            - generic [ref=f1e30]: 
            - text: API Testing
        - listitem [ref=f1e31]:
          - link " Video Tutorials" [ref=f1e32]:
            - /url: https://www.youtube.com/c/AutomationExercise
            - generic [ref=f1e33]: 
            - text: Video Tutorials
        - listitem [ref=f1e34]:
          - link " Contact us" [ref=f1e35]:
            - /url: /contact_us
            - generic [ref=f1e36]: 
            - text: Contact us
  - generic [ref=f1e38]:
    - list [ref=f1e40]:
      - listitem [ref=f1e41]:
        - link "Home" [ref=f1e42]:
          - /url: /
      - listitem [ref=f1e43]: Shopping Cart
    - generic [ref=f1e44]:
      - generic [ref=f1e45]: Proceed To Checkout
      - generic [ref=f1e51]:
        - generic [ref=f1e52]:
          - generic [ref=f1e53]: 
          - heading "Checkout" [level=4] [ref=f1e55]
        - generic [ref=f1e56]:
          - paragraph [ref=f1e57]: Register / Login account to proceed on checkout.
          - paragraph [ref=f1e58]:
            - link "Register / Login" [ref=f1e59]:
              - /url: /login
        - button "Continue On Cart" [ref=f1e61] [cursor=pointer]
    - table [ref=f1e63]:
      - rowgroup [ref=f1e64]:
        - row [ref=f1e65]:
          - cell "Item" [ref=f1e66]
          - cell "Description" [ref=f1e67]
          - cell "Price" [ref=f1e68]
          - cell "Quantity" [ref=f1e69]
          - cell "Total" [ref=f1e70]
          - cell [ref=f1e71]
      - rowgroup [ref=f1e72]:
        - row [ref=f1e73]:
          - cell [ref=f1e74]:
            - link [ref=f1e75]:
              - /url: ""
              - img "Product Image" [ref=f1e76]
          - cell [ref=f1e77]:
            - heading [level=4] [ref=f1e78]:
              - link "Blue Top" [ref=f1e79]:
                - /url: /product_details/1
            - paragraph [ref=f1e80]: Women > Tops
          - cell [ref=f1e81]:
            - paragraph [ref=f1e82]: Rs. 500
          - cell [ref=f1e83]:
            - button "1" [ref=f1e84] [cursor=pointer]
          - cell [ref=f1e85]:
            - paragraph [ref=f1e86]: Rs. 500
          - cell "" [ref=f1e87]
  - contentinfo [ref=f1e90]:
    - generic [ref=f1e95]:
      - heading "Subscription" [level=2] [ref=f1e96]
      - generic [ref=f1e97]:
        - textbox "Your email address" [ref=f1e98]
        - button "" [ref=f1e99] [cursor=pointer]
        - paragraph [ref=f1e101]: Get the most recent updates from our site and be updated your self...
    - paragraph [ref=f1e105]: Copyright © 2021 All rights reserved
  - text: 
```

# Test source

```ts
  1  | import { type Locator, type Page } from "@playwright/test";
  2  | 
  3  | /**
  4  |  * Base for modals and dialogs. Every child locator resolves inside `root`, so
  5  |  * two dialogs sharing a label can never cross-match.
  6  |  */
  7  | export abstract class BaseComponentPage {
  8  |   readonly page: Page;
  9  |   readonly root: Locator;
  10 | 
  11 |   constructor(page: Page, root: Locator) {
  12 |     this.page = page;
  13 |     this.root = root;
  14 |   }
  15 | 
  16 |   async waitForVisible(): Promise<void> {
> 17 |     await this.root.waitFor({ state: "visible" });
     |                     ^ Error: locator.waitFor: Test timeout of 30000ms exceeded.
  18 |   }
  19 | 
  20 |   async waitForHidden(): Promise<void> {
  21 |     await this.root.waitFor({ state: "hidden" });
  22 |   }
  23 | }
  24 | 
```