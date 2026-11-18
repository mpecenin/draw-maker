// Test driver used by every case. It drives the real UI (mouse on the canvas, clicks on the shadow-DOM
// menu) through harness.html (window.H).
import { TEST_DEFAULTS, BASELINE_DEFAULTS, MAKE_BASELINE } from "./run-options.mjs";

export const BG_CAR = "../samples/assets/images/car-engine.jpg";
export const BG_MOTO = "../samples/assets/images/motorcycle-engine.jpg";

// Value of a color button in the property modals.
export const q = (color) => JSON.stringify(color);
export const ZIGZAG = [[40, 60], [80, 120], [120, 60], [160, 120], [200, 60], [240, 120]];

const DROPDOWN_OPS = ["bringForwards", "sendBackwards", "bringToFront", "sendToBack"];

export class T {
    constructor(page) {
        this.page = page;
        this.errors = [];
        page.on("pageerror", e => this.errors.push(e.message));
    }

    async open(opts = {}) {
        // Fabric.js and DrawMaker source folder chosen in compare-baseline.mjs / generate-baseline.mjs (the defaults
        // when Playwright is run directly).
        const defaults = MAKE_BASELINE ? BASELINE_DEFAULTS : TEST_DEFAULTS;
        const query = new URLSearchParams({
            opts: JSON.stringify(opts),
            fabric: process.env.DM_FABRIC_URL || defaults.fabricUrl,
            src: process.env.DM_SRC || defaults.srcPath,
        });
        // Navigation is retried: with many parallel browsers the first load is occasionally aborted.
        for (let attempt = 1; ; attempt++) {
            try { await this.page.goto("/tests/harness.html?" + query.toString()); break; }
            catch (e) { if (attempt >= 3 || !/ERR_ABORTED|Timeout/.test(e.message)) throw e; }
        }
        try { await this.page.waitForFunction(() => window.__ready === true); }
        catch (e) { throw new Error(`harness not ready (page errors: ${JSON.stringify(this.errors)}): ${e.message}`); }
        if (opts.backgroundImage) await this.eval(() => H.waitBg());
        await this.settle();
    }

    async box() {
        return this.page.locator("#host canvas.upper-canvas").first().boundingBox();
    }

    // ---- menu -------------------------------------------------------------------------------
    async maker(name) {
        await this.page.locator(`#host .dm-menu [data-dm-maker="${name}"]`).click();
    }

    // Items of the settings dropdown are only visible while the mouse hovers it. Under heavy load
    // the hover can be lost before the click, so hover + click is retried instead of waiting forever.
    async dropdownClick(item) {
        for (let attempt = 1; ; attempt++) {
            await this.page.locator("#host .dm-dropdown-trigger").hover();
            try {
                await item.click({ timeout: 3000 });
                return;
            } catch (e) {
                if (attempt >= 5) throw e;
            }
        }
    }

    async op(name) {
        const button = this.page.locator(`#host .dm-menu [data-dm-operation="${name}"]`);
        if (DROPDOWN_OPS.includes(name)) await this.dropdownClick(button);
        else await button.click();
        await this.settle();
    }

    // name: fill|stroke|strokeWidth|strokeDashArray|opacity ; value: the button value (JSON text).
    async setProp(name, value) {
        await this.dropdownClick(this.page.locator(`#host .dm-dropdown-list [data-dm-property="${name}"]`));
        const v = value.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
        await this.page.locator(`#host .dm-modal.dm-modal-display button[value="${v}"]`).click();
        await this.settle();
        await this.page.locator(`#host .dm-modal.dm-modal-display button[value="__hide__"]`).click();
        await this.page.mouse.move(1, 1); // leave the dropdown hover area
        await this.settle();
    }

    // ---- canvas mouse ---------------------------------------------------------------------
    async drag(x1, y1, x2, y2, { button = "left", steps = 8 } = {}) {
        const b = await this.box();
        await this.page.mouse.move(b.x + x1, b.y + y1);
        await this.page.mouse.down({ button });
        await this.page.mouse.move(b.x + x2, b.y + y2, { steps });
        await this.page.mouse.up({ button });
        await this.settle();
    }

    async polyline(points) {
        const b = await this.box();
        await this.page.mouse.move(b.x + points[0][0], b.y + points[0][1]);
        await this.page.mouse.down();
        for (const [x, y] of points.slice(1)) await this.page.mouse.move(b.x + x, b.y + y, { steps: 4 });
        await this.page.mouse.up();
        await this.settle();
    }

    async click(x, y, opts) {
        const b = await this.box();
        await this.page.mouse.click(b.x + x, b.y + y, opts);
        await this.settle();
    }

    async draw(makerName, x1, y1, x2, y2) {
        await this.maker(makerName);
        await this.drag(x1, y1, x2, y2);
    }

    // ---- state ------------------------------------------------------------------------------
    eval(fn, arg) { return this.page.evaluate(fn, arg); }
    settle(ms) { return this.page.evaluate(ms => H.settle(ms), ms); }
    select(indices) { return this.page.evaluate(ix => H.select(ix), indices); }
    discard() { return this.page.evaluate(() => { H.canvas().discardActiveObject(); H.canvas().requestRenderAll(); }); }
    // drawmaker.toJSON() (it also resets the zoom).
    toJSON() { return this.page.evaluate(() => H.maker().toJSON()); }
    // await drawmaker.loadJSON(json), waiting until the objects are on the canvas.
    loadJSON(json) { return this.page.evaluate(j => H.loadJSON(j), json); }
    // PNG data URL of the canvas (see harness.html#image).
    image() { return this.page.evaluate(() => H.image()); }

    // ---- object manipulation with the mouse / keyboard -------------------------------------------
    // A painted pixel of object k, nearest to its centre (viewport coordinates).
    grab(k) { return this.eval(k => H.grabPoint(k), k); }

    async move(k, dx, dy) {
        await this.discard();
        const [x, y] = await this.grab(k);
        await this.drag(x, y, x + dx, y + dy, { steps: 10 });
    }

    async moveSel(ix, dx, dy) {
        await this.discard();
        const [x, y] = await this.grab(ix[0]); // computed before selecting (scene position of the object)
        await this.select(ix);
        await this.drag(x, y, x + dx, y + dy, { steps: 10 });
    }

    // Drags a control (tl, br, mr, mb...) of the selection of the objects ix.
    async scale(ix, corner, dx, dy) {
        await this.select(ix);
        const [x, y] = await this.eval(n => H.controlPoint(n), corner);
        await this.drag(x, y, x + dx, y + dy, { steps: 10 });
    }

    async rotate(ix, deg) {
        await this.select(ix);
        const [c, m] = await this.eval(() => [H.activeCenter(), H.controlPoint("mtr")]);
        const b = await this.box();
        const vx = m[0] - c[0], vy = m[1] - c[1];
        await this.page.mouse.move(b.x + m[0], b.y + m[1]);
        await this.page.mouse.down();
        for (let k = 1; k <= 12; k++) {
            const a = (deg * Math.PI / 180) * k / 12;
            await this.page.mouse.move(b.x + c[0] + vx * Math.cos(a) - vy * Math.sin(a), b.y + c[1] + vx * Math.sin(a) + vy * Math.cos(a));
        }
        await this.page.mouse.up();
        await this.settle();
    }

    // Replaces the text of textbox k by typing it ("\n" = Enter).
    async type(k, text) {
        await this.select([k]);
        const [x, y] = await this.grab(k);
        await this.click(x, y);
        const editing = await this.eval(k => !!H.canvas().getObjects()[k].isEditing, k);
        if (!editing) await this.eval(k => { const o = H.canvas().getObjects()[k]; H.canvas().setActiveObject(o); o.enterEditing(); }, k);
        await this.page.keyboard.press("Control+A");
        const lines = text.split("\n");
        for (let n = 0; n < lines.length; n++) {
            if (n) await this.page.keyboard.press("Enter");
            await this.page.keyboard.type(lines[n], { delay: 5 });
        }
        await this.page.keyboard.press("Escape");
        await this.settle();
    }

    // One pencil stroke, leaving the pencil deselected.
    async pencil(points = ZIGZAG) {
        await this.maker("PencilBrushMaker");
        await this.polyline(points);
        await this.maker("PencilBrushMaker");
    }

    // A textbox created with a click.
    async text(x, y) { await this.draw("TextboxMaker", x, y, x, y); }

    // Leaves the drawing as a user saves it: no tool active, nothing selected.
    async exportState() {
        await this.eval(() => {
            const ctrl = H.ctrl();
            if (ctrl._selected) ctrl._onMakerDeselect();
            H.canvas().discardActiveObject();
            H.canvas().requestRenderAll();
        });
        await this.settle();
    }
}
