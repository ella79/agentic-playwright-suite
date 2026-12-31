import {
  expect,
  type Locator,
  type Page,
  type Response,
} from "@playwright/test";
import { url } from "../url";

/**
 * Navigations stop at DOMContentLoaded, not `load`: the host can leave an image
 * unanswered and hold `load` open. A landmark proves the page arrived; cases
 * that need the images wait through `waitForImagesLoaded`.
 */
const DOCUMENT_READY = "domcontentloaded" as const;

interface BoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export abstract class BaseAppPage {
  readonly page: Page;
  readonly header: Locator;
  readonly footer: Locator;
  readonly homeLink: Locator;
  readonly productsLink: Locator;
  readonly cartLink: Locator;
  readonly signupLoginLink: Locator;
  readonly testCasesLink: Locator;
  readonly apiTestingLink: Locator;
  readonly contactUsLink: Locator;
  readonly videoTutorialsLink: Locator;
  readonly logoutLink: Locator;
  readonly deleteAccountLink: Locator;
  readonly loggedInAs: Locator;

  constructor(page: Page) {
    this.page = page;
    this.header = page.getByRole("banner");
    this.footer = page.getByRole("contentinfo");
    this.homeLink = this.header.getByRole("link", { name: "Home" });
    this.productsLink = this.header.getByRole("link", { name: "Products" });
    this.cartLink = this.header.getByRole("link", { name: "Cart" });
    this.signupLoginLink = this.header.getByRole("link", {
      name: "Signup / Login",
    });
    this.testCasesLink = this.header.getByRole("link", { name: "Test Cases" });
    this.apiTestingLink = this.header.getByRole("link", {
      name: "API Testing",
    });
    this.contactUsLink = this.header.getByRole("link", { name: "Contact us" });
    this.videoTutorialsLink = this.header.getByRole("link", {
      name: "Video Tutorials",
    });
    this.logoutLink = this.header.getByRole("link", { name: "Logout" });
    this.deleteAccountLink = this.header.getByRole("link", {
      name: "Delete Account",
    });
    this.loggedInAs = page.getByText("Logged in as");
  }

  protected async goto(path: string, landmark: Locator): Promise<void> {
    await expect(async () => {
      const response = await this.navigate(path);

      if (response && !response.ok()) {
        throw new Error(`GET ${path} answered HTTP ${response.status()}`);
      }
    }).toPass();

    await expect(landmark).toBeVisible();
  }

  protected async navigate(path: string): Promise<Response | null> {
    return this.page.goto(path, { waitUntil: DOCUMENT_READY });
  }

  /**
   * Waits for the images in a visual capture to settle before Playwright
   * takes its screenshot. `complete` is the browser's settled-state signal:
   * it covers both successful loads and failed/aborted loads. Listening for
   * load/error after `complete` is too late for an image that already settled,
   * and can leave the Promise pending until the test timeout.
   */
  async waitForImagesLoaded(scope?: Locator): Promise<void> {
    await (scope ?? this.page.locator("body")).evaluate(
      async (element: HTMLElement) => {
        const images = Array.from(element.querySelectorAll("img"));

        await Promise.all(
          images.map((image) => {
            if (image.complete) {
              return Promise.resolve();
            }

            return new Promise<void>((resolve) => {
              image.addEventListener("load", () => resolve(), { once: true });
              image.addEventListener("error", () => resolve(), { once: true });
            });
          }),
        );
      },
    );
  }

  async scrollToTop(target: Locator): Promise<void> {
    await this.settledBoundingBoxes([target]);
    await target.evaluate((element: Element) =>
      element.scrollIntoView({ block: "start", behavior: "instant" }),
    );
  }

  async unionBoundingBox(locators: Locator[]): Promise<BoundingBox> {
    let boxes = await this.settledBoundingBoxes(locators);
    if (!this.fitsInViewport(this.union(boxes))) {
      for (const locator of [...locators].reverse()) {
        await locator.scrollIntoViewIfNeeded();
      }
      boxes = await this.settledBoundingBoxes(locators);
    }
    return this.union(boxes);
  }

  private union(boxes: BoundingBox[]): BoundingBox {
    const left = Math.min(...boxes.map((box) => box.x));
    const top = Math.min(...boxes.map((box) => box.y));
    const right = Math.max(...boxes.map((box) => box.x + box.width));
    const bottom = Math.max(...boxes.map((box) => box.y + box.height));
    return { x: left, y: top, width: right - left, height: bottom - top };
  }

  private fitsInViewport(box: BoundingBox): boolean {
    const viewport = this.page.viewportSize();
    if (!viewport) {
      return true;
    }
    return (
      box.x >= 0 &&
      box.y >= 0 &&
      box.x + box.width <= viewport.width &&
      box.y + box.height <= viewport.height
    );
  }

  private async settledBoundingBoxes(
    locators: Locator[],
  ): Promise<BoundingBox[]> {
    let previous = "";
    let settled: BoundingBox[] = [];
    await expect(async () => {
      const boxes = await Promise.all(
        locators.map((locator) => locator.boundingBox()),
      );
      const resolved = boxes.filter((box) => box !== null);
      expect(resolved.length).toBeGreaterThan(0);
      const reading = JSON.stringify(resolved);
      const agrees = reading === previous;
      previous = reading;
      settled = resolved;
      expect(agrees).toBe(true);
    }).toPass();
    return settled;
  }

  async waitForStableBoundingBox(locator: Locator): Promise<void> {
    await this.settledBoundingBoxes([locator]);
  }

  /**
   * The clip rectangle for a capture of one element, snapped to whole pixels.
   *
   * A whole-pixel clip for an element whose box is fractional. An element
   * screenshot's height is `ceil(y + height) - floor(y)`, so it can differ by a
   * pixel between runs, and `toHaveScreenshot` rejects a size mismatch before
   * comparing. Playwright never rounds a clip, so whole numbers give the same
   * size every run; `ceil(height)` alone keeps position out of it. The content
   * may still sit a pixel off, which the callers' thresholds cover.
   */
  async pixelAlignedClip(locator: Locator): Promise<BoundingBox> {
    const box = await this.unionBoundingBox([locator]);
    const width = Math.ceil(box.width);
    const height = Math.ceil(box.height);
    const viewport = this.page.viewportSize();
    // Snapping outward can push the frame a pixel past the viewport's own edge,
    // and a clip that leaves the viewport is clamped — which would change the
    // size this exists to pin. Sliding it back keeps both.
    const limit = (origin: number, extent: number, available?: number) =>
      available === undefined
        ? Math.max(0, origin)
        : Math.max(0, Math.min(origin, available - extent));
    return {
      x: limit(Math.floor(box.x), width, viewport?.width),
      y: limit(Math.floor(box.y), height, viewport?.height),
      width,
      height,
    };
  }

  /** Both navigate away, so both wait for the page they reach to load. */
  async logout(): Promise<void> {
    await this.logoutLink.click();
    await this.page.waitForURL(new RegExp(`${url.login}$`));
  }

  async deleteAccount(): Promise<void> {
    await this.deleteAccountLink.click();
    await this.page.waitForURL(new RegExp(`${url.deleteAccount}$`));
  }
}
