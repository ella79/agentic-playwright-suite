import { expect, type Locator, type Page } from "@playwright/test";
import { BaseAppPage } from "../baseAppPage";
import { AddToCartModal } from "../shared/addToCartModal";
import { url } from "../../url";

export class ProductDetailPage extends BaseAppPage {
  readonly productInformation: Locator;
  readonly productImage: Locator;
  readonly productName: Locator;
  readonly productPrice: Locator;
  readonly category: Locator;
  readonly availability: Locator;
  readonly condition: Locator;
  readonly brand: Locator;
  readonly quantityInput: Locator;
  readonly addToCartButton: Locator;
  readonly writeYourReviewTab: Locator;
  readonly reviewSection: Locator;
  readonly reviewNameInput: Locator;
  readonly reviewEmailInput: Locator;
  readonly reviewTextarea: Locator;
  readonly reviewSubmitButton: Locator;
  readonly reviewSuccessMessage: Locator;

  constructor(page: Page) {
    super(page);
    // CSS: the information column is a div with no role and no accessible
    // name. It is the scope the fields below are read through. Verified live.
    this.productInformation = page.locator(".product-information");
    // Sibling column to .product-information, not inside it — verified live.
    this.productImage = page.locator(".view-product img");
    this.productName = this.productInformation.getByRole("heading").first();
    this.productPrice = this.productInformation.getByText(/^Rs\. \d+/);
    // Each label sits in its own <b>; scope to the paragraph to get label +
    // value. Category's paragraph also carries an unrelated ad link appended
    // after the text, verified live, so assertions on it use `toContainText`.
    this.category = this.productInformation
      .getByRole("paragraph")
      .filter({ hasText: "Category:" });
    this.availability = this.productInformation
      .getByRole("paragraph")
      .filter({ hasText: "Availability:" });
    this.condition = this.productInformation
      .getByRole("paragraph")
      .filter({ hasText: "Condition:" });
    this.brand = this.productInformation
      .getByRole("paragraph")
      .filter({ hasText: "Brand:" });
    this.quantityInput = page.getByRole("spinbutton");
    this.addToCartButton = page.getByRole("button", { name: "Add to cart" });
    this.writeYourReviewTab = page.getByRole("link", {
      name: "Write Your Review",
    });
    // `.category-tab.shop-details-tab`, not `#review-form` or `#reviews`: the
    // latter two are both zero-height tab wrappers (floated children with no
    // clearfix, the same Bootstrap bug documented on VR-19), and neither
    // includes the "WRITE YOUR REVIEW" tab label, which is `#reviews`'s own
    // sibling rather than its parent. This one has a real height and holds
    // both. Verified live.
    this.reviewSection = page.locator(".category-tab.shop-details-tab");
    this.reviewNameInput = page.getByPlaceholder("Your Name");
    // Exact match: the footer's "Your email address" field would otherwise
    // match this placeholder as a substring.
    this.reviewEmailInput = page.getByPlaceholder("Email Address", {
      exact: true,
    });
    this.reviewTextarea = page.getByPlaceholder("Add Review Here!");
    this.reviewSubmitButton = page.getByRole("button", { name: "Submit" });
    this.reviewSuccessMessage = page.getByText("Thank you for your review.");
  }

  async gotoProductDetailPage(productId: number): Promise<void> {
    await this.goto(url.productDetail(productId), this.productName);
    await expect(this.page).toHaveURL(
      new RegExp(`${url.productDetail(productId)}$`),
    );
  }

  async setQuantity(quantity: number): Promise<void> {
    await this.quantityInput.fill(String(quantity));
  }

  /**
   * The click and the modal are retried as one pair, rather than clicking once
   * and waiting on what follows.
   *
   * The button opens the modal from the success callback of its own request,
   * so a request the host turns down leaves the modal closed with nothing on
   * the way to open it, and waiting longer cannot help. VR-29 failed exactly
   * there: the trace of run 50103004805 records `GET /add_to_cart/1?quantity=1`
   * answered 503, twice, and `#cartModal` polled 61 times, hidden every time,
   * until the test's own budget ended it. Asking again is what clears it.
   *
   * Re-clicking cannot double the line: the request the host sheds never
   * reaches the cart, so the attempt that failed added nothing. The modal
   * appearing is a web-first assertion, so an attempt is bounded by the expect
   * timeout rather than by the test's, and no deadline is named here.
   */
  async addToCart(): Promise<AddToCartModal> {
    const modal = new AddToCartModal(this.page);

    await expect(async () => {
      await this.addToCartButton.click();
      await expect(modal.root).toBeVisible();
    }).toPass();

    return modal;
  }

  /**
   * The confirmation behaves like the newsletter's: the inline handler on
   * `#review-form` returns false, reveals the banner at once and hides it
   * again after 2 seconds. Nothing is sent, and nothing stays.
   */
  async submitReview(
    name: string,
    email: string,
    review: string,
  ): Promise<void> {
    await this.reviewNameInput.fill(name);
    await this.reviewEmailInput.fill(email);
    await this.reviewTextarea.fill(review);
    await this.reviewSubmitButton.click();
  }
}
