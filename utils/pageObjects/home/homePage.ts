import { type Locator, type Page } from "@playwright/test";
import { BaseAppPage } from "../baseAppPage";
import { AddToCartModal } from "../shared/addToCartModal";
import { url } from "../../url";

export class HomePage extends BaseAppPage {
  readonly heroSection: Locator;
  readonly heroHeading: Locator;
  readonly heroSubheading: Locator;
  readonly heroDescription: Locator;
  readonly testCasesButton: Locator;
  readonly apiTestingButton: Locator;
  readonly categoryHeading: Locator;
  readonly categorySidebar: Locator;
  readonly brandsSidebar: Locator;
  readonly featuresItemsHeading: Locator;
  readonly featuredProductsGrid: Locator;
  readonly productCards: Locator;
  readonly recommendedItemsHeading: Locator;
  readonly recommendedItemsSection: Locator;
  readonly subscriptionHeading: Locator;
  readonly subscriptionSection: Locator;
  readonly subscriptionEmailInput: Locator;
  readonly subscriptionSubmitButton: Locator;
  readonly subscriptionSuccessMessage: Locator;
  readonly footerBottom: Locator;
  readonly copyrightText: Locator;

  constructor(page: Page) {
    super(page);
    // Scoped to whichever slide currently carries `.active`, not the first in
    // DOM order: Bootstrap hides the other two, so a screenshot of a merely
    // present-but-inactive slide times out waiting to become visible.
    // Heading, subheading and description are identical markup across all
    // three slides, verified live, so whichever one is active stands in for
    // all of them without racing the carousel's own rotation.
    const heroSlide = page.locator("#slider-carousel .item.active");
    // The screenshot target is the carousel wrapper, not the slide itself:
    // `.item`'s own two `.col-sm-6` children are floated with no clearfix, so
    // the item's own box collapses to zero height, verified live, the same
    // class of Bootstrap layout bug already documented elsewhere in this
    // suite. The wrapper has its own fixed height in the site's CSS and shows
    // only the active slide, since the other two are `display: none`.
    this.heroSection = page.locator("#slider-carousel");
    this.heroHeading = heroSlide.getByRole("heading", { level: 1 });
    this.heroSubheading = heroSlide.getByRole("heading", { level: 2 });
    this.heroDescription = heroSlide.getByRole("paragraph");
    this.testCasesButton = heroSlide.getByRole("link", { name: "Test Cases" });
    this.apiTestingButton = heroSlide.getByRole("link", {
      name: "APIs list for practice",
    });
    // Shared markup with the products page: same ids and classes, verified live.
    // The heading sits as `#accordian`'s own sibling rather than its parent,
    // unlike Brands below, whose `<h2>` is a genuine child of `.brands_products`
    // and so is already part of that one screenshot. Verified live.
    this.categoryHeading = page
      .locator(".left-sidebar")
      .getByRole("heading", { name: "Category" });
    // CSS: both sidebars are plain divs with no role and no accessible name.
    // The page renders 37 lists, so no role based query singles either out.
    // Verified live.
    this.categorySidebar = page.locator("#accordian");
    this.brandsSidebar = page.locator(".brands_products");
    this.featuresItemsHeading = page.getByRole("heading", {
      name: "Features Items",
    });
    // CSS: the grid is a layout wrapper with no role and no accessible
    // name, so nothing semantic addresses it. It is a capture boundary, not
    // something a user interacts with.
    this.featuredProductsGrid = page.locator(".features_items");
    // CSS: the cards are layout wrappers, like the grid holding them.
    this.productCards = page.locator(".features_items .product-image-wrapper");
    this.recommendedItemsHeading = page.getByRole("heading", {
      name: "recommended items",
    });
    // CSS: a layout wrapper, addressed the same way as the featured grid.
    this.recommendedItemsSection = page.locator(".recommended_items");
    this.subscriptionHeading = page.getByRole("heading", {
      name: "Subscription",
    });
    // The widget wrapping the Subscription heading and its form, distinct
    // from the footer's copyright bar even though both sit inside <footer>.
    this.subscriptionSection = page.locator(".single-widget");
    this.subscriptionEmailInput = page.getByPlaceholder("Your email address");
    // Icon-only submit control with no accessible name.
    this.subscriptionSubmitButton = page.locator("#subscribe");
    this.subscriptionSuccessMessage = page.getByText(
      "You have been successfully subscribed!",
    );
    // CSS: the copyright bar is a div inside <footer>; the contentinfo role
    // belongs to the footer itself, not to this strip. Verified live.
    this.footerBottom = page.locator(".footer-bottom");
    this.copyrightText = this.footer.getByText("Copyright");
  }

  async gotoHomePage(): Promise<void> {
    await this.goto(url.home, this.featuresItemsHeading);
  }

  async pauseHeroCarousel(): Promise<void> {
    await this.pauseCarousel("#slider-carousel");
  }

  /**
   * The recommended items strip is a second Bootstrap carousel, the same
   * mechanism as the hero one above and with the same 5 second interval,
   * verified live. Its second slide is the one the markup ships `.active`, so a
   * capture taken before the first tick holds that slide and the baseline is of
   * it; a run that reaches the screenshot later than five seconds after load —
   * which CI does under parallel load — captures the first slide's products
   * instead, a different set of photographs in the same frame. That is the 13%
   * of pixels VR-06 reported differing before it passed on the retry.
   */
  async pauseRecommendedItemsCarousel(): Promise<void> {
    await this.pauseCarousel("#recommended-item-carousel");
  }

  // Both carousels carry `data-ride="carousel"`, verified live, so Bootstrap's
  // own data-api auto-initializes them on the window `load` event and starts
  // rotating them on a timer; left running, the slide a screenshot resolved to
  // can lose its `.active` class mid-capture. jQuery's own `.carousel("pause")`
  // doesn't help: called while a transition is already under way, it forces
  // that transition to finish through a synthetic event rather than waiting for
  // it, which leaves the slide invisible for good instead of just paused.
  // Verified live. Clearing the plugin instance's own interval handle directly,
  // the moment the instance exists and before its first tick, avoids ever
  // touching an in-progress transition.
  private async pauseCarousel(selector: string): Promise<void> {
    type CarouselInstance = { interval: number | null };
    type CarouselJQuery = (selector: string) => {
      data(key: string): CarouselInstance | undefined;
    };
    await this.page.waitForFunction((carousel) => {
      const jq = (window as unknown as { jQuery?: CarouselJQuery }).jQuery;
      return jq?.(carousel).data("bs.carousel") !== undefined;
    }, selector);
    await this.page.evaluate((carousel) => {
      const jq = (window as unknown as { jQuery: CarouselJQuery }).jQuery;
      const instance = jq(carousel).data("bs.carousel");
      if (instance?.interval) {
        clearInterval(instance.interval);
        instance.interval = null;
      }
    }, selector);
  }

  /**
   * The confirmation this reveals is local and short lived. `subscription.js`
   * answers the submit with `return false`, so nothing is sent, shows the
   * banner at once and hides it again after 1.5 seconds. Whatever reads that
   * banner has to read it immediately: a longer timeout cannot make a banner
   * that is never late arrive sooner, it only delays the verdict.
   */
  async subscribeToNewsletter(email: string): Promise<void> {
    await this.subscriptionHeading.scrollIntoViewIfNeeded();
    await this.subscriptionEmailInput.fill(email);
    await this.subscriptionSubmitButton.click();
  }

  /**
   * Holds the subscribed state still for the capture. A second after the submit
   * the site adds `.hide` to `#success-subscribe` and empties the input, inside
   * the window `toHaveScreenshot` needs and 87 pixels of layout. Verified live:
   * no fade, no navigation. The id out-specifies `.hide`, so the class can land
   * and change nothing; the address goes back once that one-shot routine ran.
   */
  async pinSubscriptionSuccess(email: string): Promise<void> {
    await this.page.addStyleTag({
      content: "#success-subscribe.hide { display: block !important; }",
    });
    await this.page.waitForFunction(
      () =>
        document
          .querySelector("#success-subscribe")
          ?.classList.contains("hide") === true,
    );
    await this.subscriptionEmailInput.fill(email);
  }

  getProductCard(productName: string): Locator {
    return this.productCards.filter({ hasText: productName }).first();
  }

  /**
   * By href rather than accessible name, measured rather than assumed: a loose
   * name finds one link for "Women" and "Kids" but two for "Men", which also
   * matches inside "Women"; exact matching finds none of the three, because the
   * name carries the panel's own layout whitespace. An anchored regex finds
   * none either, so the name holds more than whitespace around the label.
   */
  getCategoryLink(parentCategory: "Women" | "Men" | "Kids"): Locator {
    return this.categorySidebar.locator(`a[href="#${parentCategory}"]`);
  }

  /**
   * Subcategory links live in collapsed panels keyed by the parent category
   * name, and the same subcategory label appears under several parents, so the
   * panel must be scoped rather than matched globally.
   *
   * CSS for the panel itself: it is a Bootstrap collapse div carrying no role
   * and no accessible name. Verified live.
   */
  getSubCategoryLink(
    parentCategory: "Women" | "Men" | "Kids",
    subCategory: string,
  ): Locator {
    return this.categorySidebar
      .locator(`#${parentCategory}`)
      .getByRole("link", { name: subCategory });
  }

  async openCategory(
    parentCategory: "Women" | "Men" | "Kids",
    subCategory: string,
  ): Promise<void> {
    await this.getCategoryLink(parentCategory).click();
    await this.getSubCategoryLink(parentCategory, subCategory).click();
    // The same reason `CartPage.proceedToCheckout` waits: `waitForURL` waits
    // for the load event, not only for the new address, so the caller asserts
    // against a listing that has rendered rather than against one that has
    // merely been asked for.
    await this.page.waitForURL(/\/category_products\/\d+$/);
  }

  async openBrand(brandName: string): Promise<void> {
    await this.brandsSidebar
      .getByRole("link", { name: brandName })
      .first()
      .click();
    await this.page.waitForURL(/\/brand_products\/.+$/);
  }

  /**
   * The listing renders each card twice (base state plus hover overlay) with the
   * same product id, so both instances trigger the same request.
   *
   * Adding is an XHR: returning the confirmation modal forces callers to wait
   * for it to land instead of navigating away mid-request.
   */
  async addProductToCartFromListing(
    productId: number,
  ): Promise<AddToCartModal> {
    await this.page
      .locator(`.add-to-cart[data-product-id="${productId}"]`)
      .first()
      .click();

    const modal = new AddToCartModal(this.page);
    await modal.waitForVisible();
    return modal;
  }
}
