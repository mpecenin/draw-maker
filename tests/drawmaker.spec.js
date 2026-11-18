// Generate run (DM_MAKE_BASELINE=1, legacy DrawMaker): builds each drawing with the UI and saves
//   results/<ID>.json   the document, drawmaker.toJSON()
//   results/<ID>.png    the image the same DrawMaker produces when it loads that document
// (generate-baseline.mjs copies them to baseline/).
// Compare run (current DrawMaker): loads baseline/<ID>.json with drawmaker.loadJSON() and compares the
// image produced with baseline/<ID>.png; writes results/<ID>.png (image), results/<ID>.diff.png
// (differences) and results/<ID>.diff.json (counts). Then saves the document again with the current
// drawmaker.toJSON() (results/<ID>.saved.json), reloads it and compares again (results/<ID>.saved.*).
import { test, expect } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { cases } from "./cases.js";
import { RESULTS_DIR, BASELINE_DIR, MAKE_BASELINE } from "./run-options.mjs";
import { T } from "./helpers.js";

// Image comparison (harness.html#pixelDiff): only antialiasing / sub-pixel differences are allowed.
const PIXEL_TOLERANCE = { mismatch: 0 };

if (new Set(cases.map(c => c.id)).size !== cases.length) throw new Error("duplicated case id");

const png = dataURL => Buffer.from(dataURL.split(",")[1], "base64");
const write = (file, data) => {
    fs.mkdirSync(RESULTS_DIR, { recursive: true });
    fs.writeFileSync(path.join(RESULTS_DIR, file), data);
};

// Compares the current image with the legacy one; writes results/<name>.png, .diff.png and .diff.json.
async function compare(t, refURL, name) {
    const r = await t.eval(u => H.pixelDiff(u), refURL);
    write(`${name}.png`, png(r.image));
    if (r.diff) write(`${name}.diff.png`, png(r.diff));
    const { image, diff, ...counts } = r;
    write(`${name}.diff.json`, JSON.stringify(counts, null, 1));
    expect(r.sizeMismatch, `${name}: image size (baseline width, height, current width, height)`).toBeUndefined();
    expect(r.mismatch, `${name}: pixels different beyond antialiasing (see results/${name}.diff.png)`).toBeLessThanOrEqual(PIXEL_TOLERANCE.mismatch);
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
            // (at export time Fabric 5 could still show a stale text wrap, see O04 / O08).
            await t.open(c.opts);
            await t.loadJSON(json);
            const image = await t.image();
            expect(t.errors, "page errors").toEqual([]);
            write(`${c.id}.json`, json);
            write(`${c.id}.png`, png(image));
        } else {
            const json = fs.readFileSync(path.join(BASELINE_DIR, `${c.id}.json`), "utf8");
            const refURL = "data:image/png;base64," + fs.readFileSync(path.join(BASELINE_DIR, `${c.id}.png`)).toString("base64");
            // the document saved by the legacy version
            await t.open(c.opts);
            await t.loadJSON(json);
            await compare(t, refURL, c.id);
            // saved again by the current version and reopened: still the same drawing
            const saved = await t.toJSON();
            write(`${c.id}.saved.json`, saved);
            await t.open(c.opts);
            await t.loadJSON(saved);
            await compare(t, refURL, `${c.id}.saved`);
            expect(t.errors, "page errors").toEqual([]);
        }
    });
}
