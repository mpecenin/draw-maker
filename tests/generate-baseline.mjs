// Generates the baseline with the legacy DrawMaker:
//   npm run generate-baseline [-- --src=<folder> --fabric=<url>]     (defaults: legacy + Fabric.js 5.5.2)
// Every case builds its drawing with the UI and saves <ID>.json (drawmaker.toJSON()) and <ID>.png (the
// image the legacy DrawMaker produces when it loads that document). npm run compare-baseline then loads
// the documents into the current DrawMaker and compares the images. The baseline is not versioned: it is
// always regenerated from legacy/draw-maker.js, replacing the previous one only when every case passes.
import fs from "node:fs";
import path from "node:path";
import { cases } from "./cases.js";
import { abort, getRunOptions, prepareFabric, runPlaywright, runMain, BASELINE_DEFAULTS, BASELINE_DIR, RESULTS_DIR } from "./run-options.mjs";

await runMain(async () => {
    const opts = getRunOptions(BASELINE_DEFAULTS);
    const version = await prepareFabric(opts.fabricUrl);
    console.log(`\nNew baseline: ${opts.srcPath}/draw-maker.js + Fabric.js ${version} (${opts.fabricUrl})\n`);

    const status = runPlaywright(opts, { DM_MAKE_BASELINE: "1" });
    if (status !== 0) abort(`the run failed (exit code ${status}); the baseline is unchanged`);

    const ids = cases.map(c => c.id).sort();
    const files = ids.flatMap(id => [`${id}.json`, `${id}.png`]);
    const missing = files.filter(f => !fs.existsSync(path.join(RESULTS_DIR, f)));
    if (missing.length) abort(`missing ${missing.length} of ${files.length} files in ${RESULTS_DIR} (${missing.slice(0, 10).join(", ")})`);

    fs.rmSync(BASELINE_DIR, { recursive: true, force: true });
    fs.mkdirSync(BASELINE_DIR, { recursive: true });
    for (const f of files) fs.copyFileSync(path.join(RESULTS_DIR, f), path.join(BASELINE_DIR, f));
    const manifest = {
        description: `Documents (<ID>.json, drawmaker.toJSON()) of the ${ids.length} DrawMaker test cases, built with the UI by ${opts.srcPath}/draw-maker.js on Fabric.js ${version} in Google Chrome, and the images (<ID>.png) it produces when it loads them. Later versions must load each document to the same image.`,
        source: `${opts.srcPath}/draw-maker.js + Fabric.js ${version}`,
        fabricUrl: opts.fabricUrl,
        generatedAt: new Date().toISOString(),
        cases: ids,
    };
    fs.writeFileSync(path.join(BASELINE_DIR, "manifest.json"), JSON.stringify(manifest, null, 1));
    console.log(`baseline written: ${ids.length} cases (${files.length} files) in ${BASELINE_DIR}`);
}, "baseline NOT written");
