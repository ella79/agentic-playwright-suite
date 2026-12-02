import {
  defineConfig,
  devices,
  type ReporterDescription,
} from "@playwright/test";

// CI sets E2E_LOGIN_EMAIL/E2E_LOGIN_PASSWORD as GitHub Actions secrets, so
// there is nothing to load there. Locally they come from a gitignored .env
// (see .env.example); its absence before the file is ever created is
// expected, not an error.
try {
  process.loadEnvFile();
} catch {
  // no .env file yet
}

const BASE_URL = process.env.E2E_BASE_URL || "https://automationexercise.com";

/** Suffix that keeps each suite's local report in its own folder. */
const SUITE = process.env.E2E_REPORT_SUFFIX ?? "";

/** The API suite runs no browser, so its report records neither one nor a viewport. */
const IS_API = SUITE === "-api";

/**
 * The published dashboard is built from these results. environmentInfo fills
 * the report's Environment widget, so a run says what it executed against
 * instead of leaving a reader to guess which branch or host produced it.
 */
const REPO_URL = "https://github.com/ella79/agentic-playwright-suite";

const REPO_BLOB = `${REPO_URL}/blob/main`;

const allureReporter: ReporterDescription = [
  "allure-playwright",
  {
    resultsDir: "allure-results",
    // So a test names an identifier and nothing repeats this repository's URL.
    links: {
      tms: {
        nameTemplate: "Test plan",
        urlTemplate: `${REPO_BLOB}/%s`,
      },
      issue: {
        nameTemplate: "#%s",
        urlTemplate: `${REPO_URL}/issues/%s`,
      },
    },
    environmentInfo: {
      "Base URL": BASE_URL,
      // What actually ran. The WebKit job overrides these, because a report
      // saying Chromium while it holds WebKit results is worse than one that
      // says nothing.
      ...(IS_API
        ? {}
        : {
            Browser: process.env.E2E_BROWSERS || "Chromium",
            Viewport: process.env.E2E_VIEWPORT || "1920x1080",
          }),
      Node: process.version,
      OS: `${process.platform} ${process.arch}`,
      CI: process.env.CI ? "GitHub Actions" : "local",
      Commit: process.env.GITHUB_SHA?.slice(0, 8) ?? "working tree",
      Branch: process.env.GITHUB_REF_NAME ?? "local",
    },
  },
];

export default defineConfig({
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : undefined,
  // CI uses the blob reporter because the functional and visual jobs each
  // produce one, and only blobs merge into a single correct HTML report;
  // locally the HTML report is more useful directly. Allure runs in both,
  // since the published dashboard is built from its results.
  reporter: process.env.CI
    ? [
        ["blob"],
        allureReporter,
        ["junit", { outputFile: "reports/junit/results.xml" }],
        // The metrics page is built from this. It is the only reporter that
        // states flaky as a first class outcome, which is the number the page
        // exists to track.
        ["json", { outputFile: "reports/results.json" }],
      ]
    : [
        // Local reports are written per suite. Both suites used to share one
        // folder, so running the visual suite overwrote the functional report
        // and `test:e2e:report` opened the wrong one.
        ["html", { open: "never", outputFolder: `playwright-report${SUITE}` }],
        allureReporter,
        ["junit", { outputFile: `reports/junit/results${SUITE}.xml` }],
      ],
  use: {
    baseURL: BASE_URL,
    testIdAttribute: "data-qa",
    // Kept for the failed attempt on every run, CI included. `on-first-retry`
    // recorded only the retry, so a test that failed and then passed kept the
    // trace of the run that passed and lost the one that failed.
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: process.env.CI ? "retain-on-failure" : "off",
  },
  expect: {
    /**
     * `toPass` defaults to `timeout: 0`, which is unbounded: the loop is capped
     * only by whatever is left of the test's budget, and it does not inherit
     * `expect.timeout`. Every retry in this suite — the navigation in
     * `BaseAppPage.goto`, the sign-in in `LoginPage.signIn`, the deletion
     * lookup in the account fixtures — is one of those loops, so a host that
     * keeps answering badly spends the whole test on retries and the case dies
     * reporting a bare timeout with nothing about what it was waiting for.
     * TC-10 did exactly that at 60s, locally, with the budget already raised.
     * Capped here rather than at each call site, so there is one place to tune
     * it, and below the test timeout on purpose: the gap is what lets the case
     * stop retrying and report what it actually found.
     */
    toPass: { timeout: 20_000 },
    toHaveScreenshot: {
      maxDiffPixelRatio: 0.01,
      animations: "disabled",
    },
  },
  projects: [
    // Signs the shared account into the application once and saves the
    // session, so every project below starts already logged in instead of
    // paying for a signup on every test that has no reason to prove one. Its
    // own trace, video and screenshot are off: fill() records what it typed
    // into the trace's action log verbatim, and that trace is published
    // alongside the rest of this suite's reports.
    {
      name: "setup",
      testDir: "./utils/setup",
      // This project's one test is the sign-in itself, in its body rather than
      // in a fixture, so the fixture timeout below cannot cover it and the
      // test timeout is the only budget it has. Measured at 10.7s and 11.9s
      // against a healthy host, and it has exceeded 30s when the host
      // degraded, which fails every project that depends on it.
      timeout: 60_000,
      testMatch: /.*\.setup\.ts/,
      use: {
        trace: "off",
        video: "off",
        screenshot: "off",
      },
    },
    {
      name: "e2e-chromium",
      testDir: "./tests",
      dependencies: ["setup"],
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1920, height: 1080 },
        storageState: ".auth/user.json",
      },
    },
    // The same functional cases replayed on the engine Chromium cannot speak for.
    // WebKit is the only route to Safari, and it is a project rather than extra
    // cases: same coverage, different surface. Visual stays on Chromium, since
    // a second engine would double the baselines a human has to review.
    {
      name: "e2e-webkit",
      testDir: "./tests",
      dependencies: ["setup"],
      use: {
        ...devices["Desktop Safari"],
        viewport: { width: 1920, height: 1080 },
        storageState: ".auth/user.json",
      },
    },
    {
      // The agent seed: the template generated tests start from, not coverage.
      // Inside the functional project it would run as an extra case, but
      // the planner still has to execute it to prove the environment
      // initialises, so it gets a project of its own. It lives in specs/ beside
      // the plans it bootstraps, matched by name. It stays a guest: the seed
      // proves the environment initialises, not that a logged-in session does.
      name: "seed",
      testDir: "./specs",
      testMatch: /seed\.spec\.ts/,
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1920, height: 1080 },
      },
    },
    {
      name: "visual-regression",
      testDir: "./vr-tests",
      dependencies: ["setup"],
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1920, height: 1080 },
        storageState: ".auth/user.json",
      },
    },
    // No browser and no dependency on setup: every case here calls the
    // public API directly through the `request` fixture, with its own
    // throwaway account where one is needed.
    {
      name: "api",
      testDir: "./api-tests",
    },
  ],
});
