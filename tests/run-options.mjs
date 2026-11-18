// Shared by generate-baseline.mjs and compare-baseline.mjs: the folders, the options of a run, the
// Fabric.js download and the Playwright run. Optional arguments (after `--` in npm run):
//   --src=<folder>   DrawMaker source folder, relative to the project root
//   --fabric=<url>   Fabric.js UMD build
// Fabric.js is downloaded once per run to results/fabric.js (served by server.mjs); the choices reach the
// test workers in DM_FABRIC_URL and DM_SRC (see helpers.js).
import fs from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { spawnSync } from "node:child_process";
import { chromium } from "@playwright/test";

// The baseline is made by the legacy DrawMaker on Fabric.js 5.5.2; the comparison runs the current one.
export const BASELINE_DEFAULTS = { fabricUrl: "https://cdn.jsdelivr.net/npm/fabric@5.5.2/dist/fabric.min.js", srcPath: "legacy" };
export const TEST_DEFAULTS = { fabricUrl: "https://cdn.jsdelivr.net/npm/fabric/dist/index.js", srcPath: "src" };

const TESTS_DIR = import.meta.dirname;
const PROJECT_ROOT = path.resolve(TESTS_DIR, "..");
// Saved baseline: the documents and images produced by the legacy DrawMaker.
export const BASELINE_DIR = path.join(TESTS_DIR, "baseline");
// Output of the last run (cleared at its start).
export const RESULTS_DIR = path.join(TESTS_DIR, "results");
// Set by generate-baseline.mjs for the test workers.
export const MAKE_BASELINE = process.env.DM_MAKE_BASELINE === "1";

// A refusal with a message for the user (no stack trace).
export class Abort extends Error { }
export const abort = msg => { throw new Abort(msg); };

export function getRunOptions(defaults) {
    let values;
    try {
        ({ values } = parseArgs({ options: { src: { type: "string" }, fabric: { type: "string" } } }));
    } catch (e) { abort(e.message); }
    const fabricUrl = values.fabric || defaults.fabricUrl;
    if (!/^https:\/\//.test(fabricUrl)) abort(`the Fabric.js URL must use https: ${fabricUrl}`);
    const srcPath = (values.src || defaults.srcPath).replace(/\\/g, "/").replace(/\/+$/, "");
    const dir = path.resolve(PROJECT_ROOT, srcPath);
    if (!dir.startsWith(PROJECT_ROOT + path.sep) || !fs.existsSync(path.join(dir, "draw-maker.js")))
        abort(`no draw-maker.js in ${srcPath} (--src must be a folder inside the project, relative to its root)`);
    return { fabricUrl, srcPath };
}

// Clears the results, downloads Fabric.js to results/fabric.js and returns its version.
export async function prepareFabric(fabricUrl) {
    fs.rmSync(RESULTS_DIR, { recursive: true, force: true });
    fs.mkdirSync(RESULTS_DIR, { recursive: true });
    console.log(`downloading ${fabricUrl} ...`);
    let res;
    try { res = await fetch(fabricUrl); } catch (e) { abort(`could not download Fabric.js: ${e.message}`); }
    if (!res.ok) abort(`could not download Fabric.js: HTTP ${res.status} ${res.statusText}`);
    const file = path.join(RESULTS_DIR, "fabric.js");
    fs.writeFileSync(file, Buffer.from(await res.arrayBuffer()));

    // Loads it in a blank page and reads fabric.version.
    const browser = await chromium.launch({ channel: "chrome" });
    try {
        const page = await browser.newPage();
        await page.addScriptTag({ path: file }).catch(e => abort(`the downloaded Fabric.js failed to load: ${e.message}`));
        const version = await page.evaluate(() => typeof fabric === "object" && fabric ? fabric.version : undefined);
        if (!version) abort("the downloaded script does not define the global `fabric` (a UMD build is required)");
        return version;
    } finally {
        await browser.close();
    }
}

// Runs every case with Playwright; returns its exit code.
export function runPlaywright({ srcPath }, extraEnv = {}) {
    const cli = path.join(TESTS_DIR, "node_modules", "@playwright", "test", "cli.js");
    const run = spawnSync(process.execPath, [cli, "test"], {
        cwd: TESTS_DIR, stdio: "inherit",
        env: { ...process.env, ...extraEnv, DM_FABRIC_URL: "/tests/results/fabric.js", DM_SRC: srcPath },
    });
    return run.status ?? 1;
}

// Runs main(), turning an Abort into a message and exit code 1.
export async function runMain(main, failure) {
    try {
        process.exitCode = (await main()) ?? 0;
    } catch (e) {
        if (!(e instanceof Abort)) throw e;
        console.error(`\n${failure}: ${e.message}`);
        process.exitCode = 1;
    }
}
