// DM_MAKE_BASELINE=1: builds each case in the UI and writes results/<ID>.json + .png.
// Otherwise: loads baseline/<ID>.json, compares with baseline/<ID>.png, and re-tests after toJSON().
import { test, expect } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { cases } from "./cases.js";
import { RESULTS_DIR, BASELINE_DIR, MAKE_BASELINE } from "./run-options.mjs";
import { T } from "./helpers.js";

// Image comparison (harness.html#pixelDiff): only antialiasing / sub-pixel differences are allowed.
const MAX_PIXEL_MISMATCH = 0;

if (new Set(cases.map(c => c.id)).size !== cases.length) throw new Error("duplicated case id");

fs.mkdirSync(RESULTS_DIR, { recursive: true });
const png = dataURL => Buffer.from(dataURL.split(",")[1], "base64");
const write = (file, data) => fs.writeFileSync(path.join(RESULTS_DIR, file), data);

async function compare(t, refURL, name) {
    const r = await t.eval(u => H.pixelDiff(u), refURL);
    write(`${name}.png`, png(r.image));
    if (r.diff) write(`${name}.diff.png`, png(r.diff));
    const { image, diff, ...counts } = r;
    write(`${name}.diff.json`, JSON.stringify(counts, null, 1));
    expect(r.sizeMismatch, `${name}: image size (baseline width, height, current width, height)`).toBeUndefined();
    expect(r.mismatch, `${name}: pixels different beyond antialiasing (see results/${name}.diff.png)`).toBeLessThanOrEqual(MAX_PIXEL_MISMATCH);
}

for (const c of cases) {
    test(`${c.id} ${c.name}`, async ({ page }) => {
        const t = new T(page);
        if (MAKE_BASELINE) {
            await t.open(c.opts);
            await c.steps(t);
            await t.exportState();
            const json = await t.toJSON();
            // The reference image is the one the legacy version produces when it loads its own document
            // (at export time Fabric 5 could still show a stale text wrap, see K04 / K08).
            await t.open(c.opts);
            await t.loadJSON(json);
            const image = await t.image();
            write(`${c.id}.json`, json);
            write(`${c.id}.png`, png(image));
        } else {
            const json = fs.readFileSync(path.join(BASELINE_DIR, `${c.id}.json`), "utf8");
            const refURL = "data:image/png;base64," + fs.readFileSync(path.join(BASELINE_DIR, `${c.id}.png`)).toString("base64");
            const loadAndCompare = async (doc, name) => {
                await t.open(c.opts);
                await t.loadJSON(doc);
                await compare(t, refURL, name);
            };
            await loadAndCompare(json, c.id);
            const saved = await t.toJSON();
            write(`${c.id}.saved.json`, saved);
            await loadAndCompare(saved, `${c.id}.saved`);
        }
        expect(t.errors, "page errors").toEqual([]);
    });
}
