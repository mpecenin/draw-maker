import { defineConfig } from "@playwright/test";

export default defineConfig({
    testDir: ".",
    testMatch: "drawmaker.spec.js",
    fullyParallel: true,
    workers: 4,
    // Retry once for occasional Chromium page-setup hangs under load.
    retries: 1,
    timeout: 90000,
    reporter: "list",
    outputDir: "results/playwright",
    use: {
        baseURL: "http://127.0.0.1:8765",
        browserName: "chromium",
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
