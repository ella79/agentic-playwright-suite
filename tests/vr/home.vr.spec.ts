// spec: specs/vr-test-plans/home-vr-test-plan.md
// seed: specs/seed.spec.ts
import { expect, test } from "../../utils/fixtures/testFixtures";
import { products } from "../../utils/testData";

test.describe("Visual regression - Home Page", () => {
  test.beforeEach(async ({ homePage }) => {
    await homePage.gotoHomePage();
  });

  test("VR-01: Hero section", async ({ homePage }) => {
    await expect(homePage.heroHeading).toBeVisible();
    // Otherwise Bootstrap's own auto-rotation can flip the resolved slide's
    // `.active` class mid-capture, since the carousel is not driven by CSS
    // animations and so isn't reached by Playwright's `animations: "disabled"`.
    await homePage.pauseHeroCarousel();

    await expect(homePage.heroSection).toHaveScreenshot("home-hero.png");
  });

  test("VR-02: Category sidebar", async ({ page, homePage }) => {
    await expect(homePage.categoryHeading).toBeVisible();
    await expect(homePage.categorySidebar).toBeVisible();

    // A clip, not an element screenshot: the heading is `#accordian`'s own
    // sibling, not its parent, so no single locator's own box covers both.
    const clip = await homePage.unionBoundingBox([
      homePage.categoryHeading,
      homePage.categorySidebar,
    ]);
    await expect(page).toHaveScreenshot("home-category-sidebar.png", {
      clip,
    });
  });

  test("VR-03: Category sidebar, expanded", async ({ page, homePage }) => {
    await expect(homePage.categoryHeading).toBeVisible();
    await homePage.getCategoryLink("Women").click();
    await expect(homePage.getSubCategoryLink("Women", "Saree")).toBeVisible();
    // "Saree" being visible is not enough: the panel's growing height keeps
    // pushing "Men" and "Kids" down for a moment afterward, so a clip taken
    // right here can still miss "Kids" entirely. Confirmed in CI, where the
    // sidebar's own height landed between the collapsed and fully-open
    // values. Wait for the sidebar's own box to stop changing first.
    await homePage.waitForStableBoundingBox(homePage.categorySidebar);

    // A clip, not an element screenshot, and recomputed after expanding: the
    // panel's own height grows once "Women" opens, and the heading is still
    // `#accordian`'s sibling rather than its parent.
    const clip = await homePage.unionBoundingBox([
      homePage.categoryHeading,
      homePage.categorySidebar,
    ]);
    await expect(page).toHaveScreenshot("home-category-sidebar-expanded.png", {
      clip,
    });
  });

  test("VR-04: Brands sidebar", async ({ homePage }) => {
    await expect(homePage.brandsSidebar).toBeVisible();

    await expect(homePage.brandsSidebar).toHaveScreenshot(
      "home-brands-sidebar.png",
    );
  });

  test("VR-05: Featured product card", async ({ homePage }) => {
    const card = homePage.getProductCard(products.blueTop.name);
    await expect(card).toBeVisible();
    await homePage.waitForImagesLoaded(card);

    await expect(card).toHaveScreenshot("home-product-card.png", {
      maxDiffPixelRatio: 0.05, // VR: product photography compresses inconsistently
    });
  });

  test("VR-06: Recommended items section", async ({ page, homePage }) => {
    await expect(homePage.recommendedItemsHeading).toBeVisible();
    // This strip is a Bootstrap carousel too, so it needs the same pause VR-01
    // gives the hero one: left rotating, a run that reaches the capture more
    // than five seconds after load holds the other slide's products entirely.
    await homePage.pauseRecommendedItemsCarousel();
    await homePage.scrollToTop(homePage.recommendedItemsHeading);
    await homePage.waitForImagesLoaded(homePage.recommendedItemsSection);

    // A clip, not an element screenshot, for the reason `pixelAlignedClip`
    // gives: the section's own height is fractional, and an element capture
    // rounds it against its document position, so the image came out 467 pixels
    // tall on one run and 468 on the next.
    const clip = await homePage.pixelAlignedClip(
      homePage.recommendedItemsSection,
    );
    await expect(page).toHaveScreenshot("home-recommended-items.png", {
      clip,
      maxDiffPixelRatio: 0.05, // VR: product photography compresses inconsistently
    });
  });

  test("VR-07: Subscription widget", async ({ homePage }) => {
    await homePage.subscriptionSection.scrollIntoViewIfNeeded();
    await expect(homePage.subscriptionHeading).toBeVisible();

    await expect(homePage.subscriptionSection).toHaveScreenshot(
      "home-subscription.png",
      { maxDiffPixelRatio: 0.03 }, // VR: the widget is small, so its text's own antialiasing alone clears the default
    );
  });

  test("VR-08: Subscription widget, subscribed", async ({ page, homePage }) => {
    // Literal, not `buildAccount()`: the address is read back from the field
    // in the capture, so a generated one would differ on every run.
    const email = "vr.subscriber@example.com";

    await homePage.subscribeToNewsletter(email);
    await expect(homePage.subscriptionSuccessMessage).toBeVisible();

    // Before the clip, not after: a box measured against the retracted
    // layout frames the section above the widget.
    await homePage.pinSubscriptionSuccess(email);

    // A clip, not an element screenshot: the success banner (`#success-subscribe`)
    // is the widget's sibling, not its parent, so no single locator's own box
    // covers both. Verified live.
    const clip = await homePage.unionBoundingBox([
      homePage.subscriptionSuccessMessage,
      homePage.subscriptionSection,
    ]);
    await expect(page).toHaveScreenshot("home-subscription-success.png", {
      clip,
    });
  });

  test("VR-09: Footer bar", async ({ homePage }) => {
    await homePage.footerBottom.scrollIntoViewIfNeeded();
    await expect(homePage.copyrightText).toBeVisible();

    await expect(homePage.footerBottom).toHaveScreenshot("home-footer.png");
  });

  test("VR-10: Add-to-cart confirmation modal", async ({ page, homePage }) => {
    const modal = await homePage.addProductToCartFromListing(
      products.blueTop.id,
    );
    await expect(modal.heading).toBeVisible();

    await expect(page).toHaveScreenshot("home-add-to-cart-modal.png", {
      maxDiffPixelRatio: 0.03, // VR: full-page capture over the page's own product imagery
    });
  });
});
