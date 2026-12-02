# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: tests/home/home.spec.ts >> Home Page >> TC-04: Selecting a category or a brand filters the catalog accordingly
- Location: tests/home/home.spec.ts:128:3

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByRole('heading', { name: /Women\s*-\s*Dress products/i })
Expected: visible
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" getByRole('heading', { name: /Women\s*-\s*Dress products/i }) with timeout 5000ms
  - waiting for getByRole('heading', { name: /Women\s*-\s*Dress products/i })

```

```yaml
- heading "This website is under heavy load (queue full)" [level=2]
- paragraph: We're sorry, too many people are accessing this website at the same time. We're working on this problem. Please try again later.
```

# Test source

```ts
  40  |         ).toBeVisible();
  41  |       }
  42  |     });
  43  | 
  44  |     await test.step("the first featured item is a complete card", async () => {
  45  |       const firstCard = homePage.getProductCard(products.blueTop.name);
  46  |       await expect(firstCard.getByRole("img").first()).toBeVisible();
  47  |       await expect(
  48  |         firstCard.getByText(products.blueTop.price).first(),
  49  |       ).toBeVisible();
  50  |       await expect(
  51  |         firstCard.getByText(products.blueTop.name).first(),
  52  |       ).toBeVisible();
  53  |       // Rendered as an anchor without href, so it carries no link role.
  54  |       await expect(firstCard.getByText("Add to cart").first()).toBeVisible();
  55  |       await expect(
  56  |         firstCard.getByRole("link", { name: "View Product" }),
  57  |       ).toBeVisible();
  58  |     });
  59  | 
  60  |     await test.step("recommended items and the footer are visible", async () => {
  61  |       await expect(homePage.recommendedItemsHeading).toBeVisible();
  62  |       await expect(homePage.copyrightText).toBeVisible();
  63  |     });
  64  | 
  65  |     await test.step("subscribing to the newsletter succeeds", async () => {
  66  |       const subscriber = buildAccount();
  67  |       await homePage.subscribeToNewsletter(subscriber.email);
  68  |       await expect(homePage.subscriptionSuccessMessage).toBeVisible();
  69  |     });
  70  |   });
  71  | 
  72  |   test("TC-02: The header shows a different menu and account state for a guest and a signed-in visitor", async ({
  73  |     guestPage,
  74  |     homePage,
  75  |   }) => {
  76  |     await test.step("the signed-in visitor's header shows the full menu and the account state", async () => {
  77  |       await homePage.gotoHomePage();
  78  |       await expect(homePage.homeLink).toBeVisible();
  79  |       await expect(homePage.productsLink).toBeVisible();
  80  |       await expect(homePage.cartLink).toBeVisible();
  81  |       await expect(homePage.logoutLink).toBeVisible();
  82  |       await expect(homePage.deleteAccountLink).toBeVisible();
  83  |       await expect(homePage.testCasesLink).toBeVisible();
  84  |       await expect(homePage.apiTestingLink).toBeVisible();
  85  |       await expect(homePage.videoTutorialsLink).toBeVisible();
  86  |       await expect(homePage.contactUsLink).toBeVisible();
  87  |       await expect(homePage.loggedInAs).toBeVisible();
  88  |     });
  89  | 
  90  |     await test.step("a guest's header offers the same menu, minus the signed-in-only links", async () => {
  91  |       const guestHome = new HomePage(guestPage);
  92  | 
  93  |       await guestHome.gotoHomePage();
  94  |       await expect(guestHome.homeLink).toBeVisible();
  95  |       await expect(guestHome.productsLink).toBeVisible();
  96  |       await expect(guestHome.cartLink).toBeVisible();
  97  |       await expect(guestHome.signupLoginLink).toBeVisible();
  98  |       await expect(guestHome.testCasesLink).toBeVisible();
  99  |       await expect(guestHome.apiTestingLink).toBeVisible();
  100 |       // Verified live: Video Tutorials is present for a guest too, unlike
  101 |       // Logout and Delete Account.
  102 |       await expect(guestHome.videoTutorialsLink).toBeVisible();
  103 |       await expect(guestHome.contactUsLink).toBeVisible();
  104 |       await expect(guestHome.logoutLink).toBeHidden();
  105 |       await expect(guestHome.deleteAccountLink).toBeHidden();
  106 |       await expect(guestHome.loggedInAs).toBeHidden();
  107 |     });
  108 |   });
  109 | 
  110 |   test("TC-03: The hero's Test Cases and API Testing buttons open their own pages", async ({
  111 |     page,
  112 |     homePage,
  113 |   }) => {
  114 |     await homePage.gotoHomePage();
  115 | 
  116 |     await test.step("Test Cases opens its own page", async () => {
  117 |       await homePage.testCasesButton.click();
  118 |       await expect(page).toHaveURL(/\/test_cases$/);
  119 |     });
  120 | 
  121 |     await test.step("API Testing opens its own page", async () => {
  122 |       await homePage.gotoHomePage();
  123 |       await homePage.apiTestingButton.click();
  124 |       await expect(page).toHaveURL(/\/api_list$/);
  125 |     });
  126 |   });
  127 | 
  128 |   test("TC-04: Selecting a category or a brand filters the catalog accordingly", async ({
  129 |     page,
  130 |     request,
  131 |     homePage,
  132 |     productsPage,
  133 |   }) => {
  134 |     await test.step("a category opens a listing of matching products", async () => {
  135 |       await homePage.gotoHomePage();
  136 |       await homePage.openCategory("Women", "Dress");
  137 |       await expect(page).toHaveURL(/\/category_products\/1$/);
  138 |       await expect(
  139 |         productsPage.getCategoryResultsHeading("Women", "Dress"),
> 140 |       ).toBeVisible();
      |         ^ Error: expect(locator).toBeVisible() failed
  141 | 
  142 |       const catalog = await new CatalogApiClient(request).getProductsList();
  143 |       const expectedCount = catalog.products.filter(
  144 |         (product) =>
  145 |           product.category.usertype.usertype === "Women" &&
  146 |           product.category.category === "Dress",
  147 |       ).length;
  148 |       expect(expectedCount).toBeGreaterThan(0);
  149 |       await expect(productsPage.productCards).toHaveCount(expectedCount);
  150 |     });
  151 | 
  152 |     await test.step("a brand opens a listing of matching products", async () => {
  153 |       await homePage.gotoHomePage();
  154 |       await homePage.openBrand("Madame");
  155 |       await expect(page).toHaveURL(/\/brand_products\/Madame$/);
  156 |       await expect(productsPage.getBrandResultsHeading("Madame")).toBeVisible();
  157 | 
  158 |       const catalog = await new CatalogApiClient(request).getProductsList();
  159 |       const expectedCount = catalog.products.filter(
  160 |         (product) => product.brand === "Madame",
  161 |       ).length;
  162 |       expect(expectedCount).toBeGreaterThan(0);
  163 |       await expect(productsPage.productCards).toHaveCount(expectedCount);
  164 |     });
  165 |   });
  166 | 
  167 |   test("TC-05: The main navigation reaches every page it links to", async ({
  168 |     page,
  169 |     homePage,
  170 |   }) => {
  171 |     await homePage.gotoHomePage();
  172 | 
  173 |     const destinations: Array<[Locator, RegExp]> = [
  174 |       [homePage.productsLink, new RegExp(`${url.products}$`)],
  175 |       [homePage.cartLink, new RegExp(`${url.cart}$`)],
  176 |       [homePage.testCasesLink, /\/test_cases$/],
  177 |       [homePage.apiTestingLink, /\/api_list$/],
  178 |       [homePage.contactUsLink, new RegExp(`${url.contactUs}$`)],
  179 |     ];
  180 | 
  181 |     for (const [link, pattern] of destinations) {
  182 |       await homePage.gotoHomePage();
  183 |       await link.click();
  184 |       await expect(page).toHaveURL(pattern);
  185 |     }
  186 |   });
  187 | 
  188 |   test("TC-06: Adding a product to the cart from the home page shows a confirmation notification", async ({
  189 |     homePage,
  190 |   }) => {
  191 |     await homePage.gotoHomePage();
  192 | 
  193 |     await test.step("adding Blue Top shows the confirmation", async () => {
  194 |       const modal = await homePage.addProductToCartFromListing(
  195 |         products.blueTop.id,
  196 |       );
  197 |       await expect(modal.heading).toBeVisible();
  198 |       await modal.continueShoppingButton.click();
  199 |     });
  200 | 
  201 |     await test.step("adding Men Tshirt shows the confirmation", async () => {
  202 |       const modal = await homePage.addProductToCartFromListing(
  203 |         products.menTshirt.id,
  204 |       );
  205 |       await expect(modal.heading).toBeVisible();
  206 |     });
  207 |   });
  208 | });
  209 | 
```