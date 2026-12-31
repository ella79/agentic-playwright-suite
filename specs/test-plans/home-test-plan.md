# Home Test Plan

## Metadata

| Field        | Value                                                                                    |
| ------------ | ---------------------------------------------------------------------------------------- |
| Page URL     | `/`                                                                                      |
| Page Title   | `Automation Exercise`                                                                    |
| Spec File    | `tests/e2e/home/home.spec.ts`                                                            |
| Page Object  | `utils/pageObjects/home/homePage.ts`                                                     |
| Precondition | Login (shared account), except TC-02, which compares the Guest and Login states directly |

## Scope

The landing page's own layout and the entry points it hands off from: the category and brand
sidebars, the featured and recommended catalogs, the hero's two navigation buttons, the header's
guest/signed-in states, the newsletter subscription, and the footer. Category and brand filtering
are covered here because the home page is where a visitor starts them; the resulting listing page
itself belongs to `products-test-plan.md`.

## Preconditions

Seed: `specs/seed.spec.ts`

- The shared account signs in automatically via `login.setup.ts`; every case here starts already
  signed in unless stated otherwise.
- TC-02 is the exception: it takes `guestHomePage`, built on the signed-out `guestPage`, for one
  half of its comparison.

## Test Cases

| ID    | Name                                                                                    | Type  | Scenario                                                                                                                   | Expected                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| ----- | --------------------------------------------------------------------------------------- | ----- | -------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| TC-01 | Every section of the home page renders, and the newsletter subscription works           | happy | A visitor lands on the home page, then subscribes to the newsletter from the footer                                        | The page title is `Automation Exercise`; the hero shows its heading, subheading and description text; the category list shows Women, Men and Kids; the brands list shows exactly the brands `GET /api/brandsList` names; the first featured item is a card with an image, a price, the name Blue Top, an Add to Cart action and a View Product link; the recommended items are shown; the footer's copyright line is visible; subscribing shows the subscription success message |
| TC-02 | The header shows a different menu and account state for a guest and a signed-in visitor | happy | A guest visitor and a signed-in visitor both view the home page                                                            | Both headers show Home, Products, Cart, Test Cases, API Testing, Video Tutorials and Contact us; the signed-in header also shows Logout, Delete Account and Logged in as \<name\>; the guest header shows Signup / Login instead, with no Logout, Delete Account or Logged in as banner                                                                                                                                                                                          |
| TC-03 | The hero's Test Cases and API Testing buttons open their own pages                      | happy | A visitor presses each of the hero section's two buttons                                                                   | The Test Cases button opens `/test_cases`; the API Testing button opens `/api_list`                                                                                                                                                                                                                                                                                                                                                                                              |
| TC-04 | Selecting a category or a brand filters the catalog accordingly                         | happy | A visitor opens Women, then Dress, from the category sidebar; separately, a visitor selects Madame from the brands sidebar | The category path shows the heading "Women - Dress Products" at `/category_products/1`; the brand path shows the heading "Brand - Madame Products" at `/brand_products/Madame`; each listing shows as many cards as `GET /api/productsList` holds for that category or brand                                                                                                                                                                                                     |
| TC-05 | The main navigation reaches every page it links to                                      | happy | A visitor follows each link in the header from the home page: Products, Cart, Test Cases, API Testing, Contact us          | Each link lands on its own page, identified by URL and heading                                                                                                                                                                                                                                                                                                                                                                                                                   |
| TC-06 | Adding a product to the cart from the home page shows a confirmation notification       | happy | A visitor adds Blue Top, then Men Tshirt, to the cart from the home page's featured grid                                   | Each addition shows the "Added! Your product has been added to cart." notification                                                                                                                                                                                                                                                                                                                                                                                               |

## Locator Notes

- The hero's heading, subheading and description are identical across all three carousel slides —
  verified live: only the slide's background differs, not its text. Asserting on that text is safe
  and does not race the carousel's timer; only the rotating background is out of scope.
- The subscription section is shared markup: it also renders on the login page. The locator lives on
  `BaseAppPage` or a shared component, not duplicated per page object.
- "Featured item" and "recommended item" cards share the same card markup and carry no subcategory
  label — verified live in the rendered DOM. TC-01 scopes its assertion to the first card only, by
  name, rather than asserting the full grid.
- TC-04 groups the category and brand filters into one case, run as two `test.step`s, since both are
  the same interaction against a different sidebar and neither needs its own page load to prove.
- TC-01's brands assertion is cross-validated against `GET /api/brandsList`
  (`catalogApi.getBrandsList()`) rather than a hardcoded list, since that endpoint carries duplicate brand names under different
  ids — the UI collapses them into one entry each, so the assertion dedupes the same way.
- TC-04 counts each listing's cards against `GET /api/productsList` (`catalogApi.getProductsList()`),
  filtered by the same category or brand, rather than a hardcoded number.

## Out of Scope

- The hero carousel's rotating background image.
- The product detail page a `View Product` link opens: covered by `product-detail-test-plan.md`.
- The full products listing a category or brand filter lands on: covered by `products-test-plan.md`.
- Viewing, changing or removing what is in the cart once something is in it: covered by
  `cart-test-plan.md`.
