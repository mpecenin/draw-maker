import { defineConfig } from "@playwright/test";

export default defineConfig({
    testDir: ".",
    testMatch: "drawmaker.spec.js",
    fullyParallel: true,
    workers: 4,
    // One retry only for infrastructure hangs (Chrome occasionally hangs creating the page of a test
    // under load: "timeout while setting up page"); such tests are reported as "flaky".
    retries: 1,
    timeout: 90000,
    reporter: "list",
    // Playwright's own output (error context of failed tests) goes with the results of the run.
    outputDir: "results/playwright",
    use: {
        baseURL: "http://127.0.0.1:8765",
        browserName: "chromium",
        // Bundled Playwright browsers are blocked by group policy on this machine; use the installed Chrome (Chromium).
        channel: "chrome",
        viewport: { width: 1280, height: 900 },
        deviceScaleFactor: 1,
        actionTimeout: 15000,
    },
    webServer: {
        command: "node server.mjs",
        url: "http://127.0.0.1:8765/tests/harness.html",
        reuseExistingServer: true,
    },
});
