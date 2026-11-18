// Loads every baseline document into the DrawMaker under test and compares the images:
//   npm run compare-baseline [-- --src=<folder> --fabric=<url>]     (defaults: src + latest Fabric.js)
import fs from "node:fs";
import path from "node:path";
import { abort, getRunOptions, prepareFabric, runPlaywright, runMain, TEST_DEFAULTS, BASELINE_DIR } from "./run-options.mjs";

await runMain(async () => {
    const manifestFile = path.join(BASELINE_DIR, "manifest.json");
    if (!fs.existsSync(manifestFile)) abort(`no baseline in ${BASELINE_DIR}: run npm run generate-baseline first`);
    const manifest = JSON.parse(fs.readFileSync(manifestFile, "utf8"));
    const opts = getRunOptions(TEST_DEFAULTS);
    const version = await prepareFabric(opts.fabricUrl);
    console.log(`\ntesting ${opts.srcPath}/draw-maker.js + Fabric.js ${version} (${opts.fabricUrl})`);
    console.log(`against the baseline of ${manifest.source} (generated ${manifest.generatedAt})\n`);
    return runPlaywright(opts);
}, "tests NOT run");
