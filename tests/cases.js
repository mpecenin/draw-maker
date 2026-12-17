// DrawMaker test cases: { id, name, opts, steps(t) } (built mostly through the real UI).
//
//   A. drawing shapes        D. properties of selected objects    G. styles / document variety
//   B. free drawing (pencil) E. duplicate                         H. move     I. resize    J. rotate
//   C. default properties    F. fullscreen, loaded JSON           K. typed text and mixed documents
import { ZIGZAG } from "./helpers.js";

const BG_CAR = "../samples/assets/images/car-engine.jpg";
const q = (color) => JSON.stringify(color);

const SAMPLE_JSON = '{"objects":[{"drawmaker":{"type":"RectMaker"},"type":"rect","left":9,"top":9,"width":50,"height":50,"fill":null,"stroke":"#ff0000","strokeWidth":2}]}';
const GREEN = q("#00ff00"), BLUE = q("#0000ff"), GRAY = q("#909090"), NONE = "null";

// One object of each kind.
async function drawAll(t) {
    await t.draw("RectMaker", 20, 20, 80, 70);
    await t.draw("EllipseMaker", 100, 20, 180, 80);
    await t.draw("TriangleMaker", 200, 20, 260, 90);
    await t.draw("LineMaker", 20, 120, 120, 180);
    await t.draw("ArrowMaker", 150, 120, 250, 190);
    await t.draw("DoubleArrowMaker", 280, 120, 380, 120);
    await t.text(60, 260);
    await t.pencil([[200, 250], [250, 300], [300, 260], [350, 350]]);
}

// One object of the given tool at a standard place (index = order of creation).
async function one(t, tool) {
    switch (tool) {
        case "rect": return t.draw("RectMaker", 60, 60, 180, 140);
        case "ellipse": return t.draw("EllipseMaker", 60, 60, 200, 150);
        case "triangle": return t.draw("TriangleMaker", 60, 60, 180, 170);
        case "line": return t.draw("LineMaker", 60, 80, 220, 160);
        case "arrow": return t.draw("ArrowMaker", 60, 80, 220, 160);
        case "double": return t.draw("DoubleArrowMaker", 60, 120, 230, 120);
        case "text": return t.text(130, 110);
        case "pencil": return t.pencil([[60, 70], [100, 130], [140, 80], [180, 140], [220, 90]]);
    }
}
const TOOLS = ["rect", "ellipse", "triangle", "line", "arrow", "double", "text", "pencil"];

// One object of the given maker at a standard place.
async function drawWith(t, maker) {
    if (maker === "PencilBrushMaker") await t.pencil();
    else if (maker === "TextboxMaker") await t.text(150, 150);
    else await t.draw(maker, 40, 50, 260, 210);
}

// The same box dragged in the four directions.
const DIRECTIONS = ([x1, y1, x2, y2]) => [[x1, y1, x2, y2], [x2, y2, x1, y1], [x1, y2, x2, y1], [x2, y1, x1, y2]];

const S = (id, name, steps, opts = {}) => ({ id, name, steps, opts });

export const cases = [
    // ---- A. drawing shapes with the mouse ----------------------------------------------------
    ...[["A01", "rectangle", "RectMaker", [50, 50, 150, 120]], ["A02", "ellipse", "EllipseMaker", [60, 60, 200, 140]],
        ["A03", "triangle", "TriangleMaker", [40, 40, 140, 160]]].map(([id, name, maker, box]) =>
        S(id, `${name} dragged in the four directions`, async (t) => {
            for (const [x1, y1, x2, y2] of DIRECTIONS(box)) await t.draw(maker, x1, y1, x2, y2);
        })),
    S("A04", "lines diagonal, horizontal and vertical upwards", async (t) => {
        for (const [x1, y1, x2, y2] of [[30, 30, 200, 150], [30, 100, 250, 100], [100, 250, 100, 30]]) await t.draw("LineMaker", x1, y1, x2, y2);
    }),
    S("A05", "arrows diagonal, pointing left and pointing up", async (t) => {
        for (const [x1, y1, x2, y2] of [[30, 30, 200, 150], [250, 200, 50, 200], [120, 300, 120, 60]]) await t.draw("ArrowMaker", x1, y1, x2, y2);
    }),
    S("A06", "double arrows diagonal and vertical", async (t) => {
        for (const [x1, y1, x2, y2] of [[40, 40, 220, 180], [300, 40, 300, 300]]) await t.draw("DoubleArrowMaker", x1, y1, x2, y2);
    }),
    S("A07", "textbox dragged while created", async (t) => t.draw("TextboxMaker", 100, 100, 200, 250)),
    S("A08", "drawn while zoomed (1.75 and 3.25)", async (t) => {
        await t.op("zoomIn");
        await t.draw("RectMaker", 70, 70, 175, 175);
        await t.op("zoomIn"); await t.op("zoomIn");
        await t.draw("EllipseMaker", 130, 130, 455, 325);
    }),
    S("A09", "one shape of each kind", drawAll),

    // ---- B. free drawing (pencil) ------------------------------------------------------------
    S("B01", "pencil stroke", async (t) => {
        await t.maker("PencilBrushMaker");
        await t.polyline([[50, 50], [100, 80], [150, 60], [200, 120], [220, 200]]);
    }),
    S("B02", "pencil strokes of different shapes", async (t) => {
        await t.maker("PencilBrushMaker");
        for (const pts of [
            ZIGZAG,
            [[200, 100], [270, 130], [300, 200], [270, 270], [200, 300], [130, 270], [100, 200], [130, 130], [200, 100]],
            [[30, 200], [130, 200], [230, 200], [330, 200]],
            [[200, 30], [200, 130], [200, 230], [200, 330]],
            [[30, 30], [130, 130], [230, 230], [330, 330]],
            [[200, 200], [220, 200], [220, 220], [180, 220], [180, 170], [250, 170], [250, 250], [150, 250], [150, 140], [290, 140]],
        ]) await t.polyline(pts);
        await t.maker("PencilBrushMaker");
    }),
    S("B03", "pencil with styles chosen in the modals", async (t) => {
        await t.setProp("stroke", BLUE);
        await t.setProp("strokeWidth", "8");
        await t.setProp("strokeDashArray", "[5,5]");
        await t.setProp("opacity", "0.7");
        await t.maker("PencilBrushMaker");
        await t.polyline([[60, 60], [120, 90], [180, 70], [240, 160]]);
    }),
    S("B04", "pencil with zero width and no stroke falls back to the defaults", async (t) => {
        await t.setProp("strokeWidth", "0");
        await t.setProp("stroke", NONE);
        await t.pencil();
    }),
    S("B05", "properties changed while the pencil is active", async (t) => {
        await t.maker("PencilBrushMaker");
        await t.polyline([[30, 60], [100, 90], [170, 60]]);
        await t.setProp("stroke", BLUE);
        await t.setProp("strokeWidth", "5");
        await t.polyline([[30, 200], [100, 230], [170, 200]]);
    }),
    S("B06", "pencil while zoomed", async (t) => {
        await t.op("zoomIn");
        await t.maker("PencilBrushMaker");
        await t.polyline([[70, 70], [175, 140], [280, 105], [350, 280]]);
    }),
    S("B07", "selected path restyled", async (t) => {
        await t.pencil();
        await t.select([0]);
        await t.setProp("stroke", GREEN);
        await t.setProp("strokeWidth", "7");
        await t.setProp("fill", BLUE);
    }),

    // ---- C. default properties ---------------------------------------------------------------
    S("C01", "every default changed in the modals", async (t) => {
        await t.setProp("fill", q("#ffff00"));
        await t.setProp("stroke", q("#000000"));
        await t.setProp("strokeWidth", "4");
        await t.setProp("strokeDashArray", "[20,10]");
        await t.setProp("opacity", "0.8");
        await t.draw("RectMaker", 40, 40, 240, 200);
    }),
    S("C02", "no fill and no stroke falls back to the default stroke", async (t) => {
        await t.setProp("stroke", NONE);
        await t.draw("RectMaker", 30, 30, 130, 100);
        await t.draw("LineMaker", 30, 200, 300, 330);
    }),
    S("C03", "fill without stroke", async (t) => {
        await t.setProp("fill", BLUE);
        await t.setProp("stroke", NONE);
        await t.setProp("strokeWidth", "0");
        await t.draw("EllipseMaker", 30, 30, 130, 100);
    }),
    S("C04", "thick line and arrow head", async (t) => {
        await t.setProp("strokeWidth", "6");
        await t.draw("LineMaker", 20, 20, 200, 20);
        await t.draw("ArrowMaker", 20, 100, 200, 160);
    }),
    S("C05", "stroke color on every maker", async (t) => {
        for (const [maker, color] of [
            ["RectMaker", "#000000"], ["EllipseMaker", "#900000"], ["TriangleMaker", "#009000"], ["LineMaker", "#000090"],
            ["ArrowMaker", "#909000"], ["DoubleArrowMaker", "#ff00ff"], ["PencilBrushMaker", "#00ffff"],
        ]) {
            await t.setProp("stroke", q(color));
            await drawWith(t, maker);
        }
    }),
    S("C06", "fill color on every fillable maker", async (t) => {
        for (const [maker, color] of [["RectMaker", "#ff9000"], ["EllipseMaker", "#90ff90"], ["TriangleMaker", "#0090ff"], ["TextboxMaker", "#ff0090"]]) {
            await t.setProp("fill", q(color));
            await drawWith(t, maker);
        }
        await t.setProp("fill", NONE);
        await t.text(250, 320);
    }),
    S("C07", "rectangles with stroke widths 1, 3, 5, 7 and 9", async (t) => {
        for (const w of [1, 3, 5, 7, 9]) {
            await t.setProp("strokeWidth", String(w));
            await t.draw("RectMaker", 50, 50, 250, 200);
        }
    }),

    // ---- D. properties of selected objects ---------------------------------------------------
    S("D01", "fill of a rectangle selected with the mouse", async (t) => {
        await t.draw("RectMaker", 50, 50, 150, 150);
        await t.click(51, 100); // centre of the 2px stroke
        await t.setProp("fill", GRAY);
    }),
    S("D02", "stroke of an arrow", async (t) => {
        await t.draw("ArrowMaker", 50, 50, 250, 50);
        await t.select([0]);
        await t.setProp("stroke", GREEN);
    }),
    S("D03", "stroke width of an arrow", async (t) => {
        await t.draw("ArrowMaker", 50, 50, 250, 150);
        await t.select([0]);
        await t.setProp("strokeWidth", "10");
    }),
    S("D04", "dash of a double arrow", async (t) => {
        await t.draw("DoubleArrowMaker", 50, 80, 300, 80);
        await t.select([0]);
        await t.setProp("strokeDashArray", "[5,5]");
    }),
    S("D05", "stroke of a selection of rectangle, ellipse, arrow and line", async (t) => {
        await t.draw("RectMaker", 20, 20, 100, 100);
        await t.draw("EllipseMaker", 150, 20, 250, 100);
        await t.draw("ArrowMaker", 40, 200, 240, 280);
        await t.draw("LineMaker", 40, 340, 300, 340);
        await t.select([0, 1, 2, 3]);
        await t.setProp("stroke", BLUE);
    }),
    S("D06", "opacity of a rubber-band selection", async (t) => {
        await t.draw("RectMaker", 40, 40, 100, 100);
        await t.draw("ArrowMaker", 140, 140, 220, 220);
        await t.drag(10, 10, 260, 260);
        await t.setProp("opacity", "0.4");
    }),
    S("D07", "textbox fill, stroke and stroke width", async (t) => {
        await t.text(150, 150);
        await t.select([0]);
        await t.setProp("fill", BLUE);
        await t.setProp("stroke", GREEN);
        await t.setProp("strokeWidth", "8");
    }),
    S("D08", "dash set on a rectangle and removed from a line", async (t) => {
        await t.draw("RectMaker", 50, 50, 250, 200);
        await t.draw("LineMaker", 30, 300, 330, 300);
        await t.select([0]);
        await t.setProp("strokeDashArray", "[5,5]");
        await t.select([1]);
        await t.setProp("strokeDashArray", NONE);
    }, { strokeDashArray: [20, 10] }),
    S("D09", "stroke width 0 on a filled ellipse", async (t) => {
        await t.draw("EllipseMaker", 50, 50, 250, 200);
        await t.select([0]);
        await t.setProp("strokeWidth", "0");
    }, { fill: "#00ff00" }),

    // ---- E. duplicate ------------------------------------------------------------------------
    S("E01", "duplicate of every kind of object", async (t) => {
        await drawAll(t);
        for (let i = 0; i < 8; i++) { await t.select([i]); await t.op("duplicate"); }
    }),
    S("E02", "duplicate keeps the styles", async (t) => {
        await t.draw("TriangleMaker", 40, 40, 200, 180);
        await t.select([0]);
        await t.op("duplicate");
    }, { fill: "#90ff00", stroke: "#0000ff", strokeWidth: 4, strokeDashArray: [5, 5], opacity: 0.6 }),
    S("E03", "chain of five duplicates", async (t) => {
        await t.draw("EllipseMaker", 20, 20, 80, 60);
        await t.select([0]);
        for (let i = 0; i < 5; i++) await t.op("duplicate");
    }),
    S("E04", "duplicate goes on top of the stack", async (t) => {
        await t.draw("RectMaker", 20, 20, 150, 150);
        await t.draw("EllipseMaker", 60, 60, 220, 220);
        await t.select([0]);
        await t.op("duplicate");
    }, { fill: "#909090" }),
    S("E05", "duplicate of a selection of three objects", async (t) => {
        await t.draw("RectMaker", 20, 20, 100, 80);
        await t.draw("LineMaker", 150, 40, 300, 40);
        await t.draw("ArrowMaker", 40, 200, 200, 300);
        await t.select([0, 1, 2]);
        await t.op("duplicate");
    }),
    S("E06", "duplicate while zoomed", async (t) => {
        await t.draw("RectMaker", 40, 40, 140, 140);
        await t.op("zoomIn");
        await t.select([0]);
        await t.op("duplicate");
    }),
    S("E07", "duplicate restyled", async (t) => {
        await t.draw("RectMaker", 40, 40, 160, 140);
        await t.select([0]);
        await t.op("duplicate");
        await t.setProp("stroke", GREEN);
    }),
    S("E08", "duplicate of an object loaded from JSON", async (t) => {
        await t.loadJSON(SAMPLE_JSON);
        await t.select([0]);
        await t.op("duplicate");
    }),

    // ---- F. fullscreen, loaded JSON ----------------------------------------------------------
    S("F01", "drawn in fullscreen", async (t) => {
        await t.op("fullscreen");
        await t.draw("EllipseMaker", 50, 50, 250, 150);
        await t.op("fullscreen");
    }),
    S("F02", "main sample document over a background image", async (t) => t.loadJSON(SAMPLE_JSON),
        { width: 300, height: 300, backgroundImage: BG_CAR }),
    S("F03", "dash, opacity and fill", async (t) => {
        await t.draw("EllipseMaker", 20, 20, 200, 150);
        await t.setProp("fill", BLUE);
        await t.draw("TriangleMaker", 220, 20, 380, 200);
    }, { strokeDashArray: [5, 5], opacity: 0.5, fill: "#00ff00" }),
    S("F04", "double arrow restyled", async (t) => {
        await t.draw("DoubleArrowMaker", 40, 100, 300, 200);
        await t.select([0]);
        await t.setProp("stroke", q("#009000"));
        await t.setProp("strokeWidth", "6");
        await t.setProp("strokeDashArray", "[5,5]");
        await t.setProp("opacity", "0.7");
    }),
    S("F05", "hand-written JSON with styles", async (t) => t.loadJSON(JSON.stringify({
        objects: [
            { drawmaker: { type: "EllipseMaker" }, type: "ellipse", left: 30, top: 40, rx: 50, ry: 25, fill: "#00ff00", stroke: "#0000ff", strokeWidth: 4, strokeDashArray: [5, 5], opacity: 0.6 },
            { drawmaker: { type: "LineMaker" }, type: "line", originX: "center", originY: "center", left: 155, top: 225, x1: 10, y1: 200, x2: 300, y2: 250, stroke: "#909090", strokeWidth: 3 },
        ]
    }))),
    S("F06", "hand-written textbox with custom text", async (t) => t.loadJSON(JSON.stringify({
        objects: [{ drawmaker: { type: "TextboxMaker" }, type: "textbox", left: 50, top: 60, width: 150, text: "Hello DrawMaker", fontSize: 24, fill: "#0000ff", styles: {} }]
    }))),
    S("F07", "twenty rectangles", async (t) => t.loadJSON(JSON.stringify({
        objects: Array.from({ length: 20 }, (_, i) => ({ drawmaker: { type: "RectMaker" }, type: "rect", left: 10 + (i % 5) * 70, top: 10 + Math.floor(i / 5) * 70, width: 50, height: 50, fill: null, stroke: "#ff0000", strokeWidth: 2 }))
    }))),

    // ---- G. styles / document variety --------------------------------------------------------
    S("G01", "styled rectangle", async (t) => t.draw("RectMaker", 50, 50, 250, 200), { fill: "#00ff00", stroke: "#0000ff", strokeWidth: 4, strokeDashArray: [5, 5], opacity: 0.7 }),
    S("G02", "styled ellipse", async (t) => t.draw("EllipseMaker", 50, 50, 300, 220), { fill: "#ffff00", stroke: "#900090", strokeWidth: 6, opacity: 0.5 }),
    S("G03", "filled triangle without border", async (t) => t.draw("TriangleMaker", 60, 40, 300, 300), { fill: "#009090", stroke: "#000000", strokeWidth: 0 }),
    S("G04", "thick dashed line", async (t) => t.draw("LineMaker", 30, 300, 350, 60), { stroke: "#0000ff", strokeWidth: 8, strokeDashArray: [20, 10] }),
    S("G05", "thick arrow", async (t) => t.draw("ArrowMaker", 40, 40, 330, 280), { stroke: "#009000", strokeWidth: 10 }),
    S("G06", "thin dashed translucent double arrow", async (t) => t.draw("DoubleArrowMaker", 40, 330, 340, 50), { stroke: "#ff9000", strokeWidth: 1, strokeDashArray: [5, 5], opacity: 0.6 }),
    S("G07", "colored translucent textbox", async (t) => t.text(150, 150), { fill: "#900000", opacity: 0.8 }),
    S("G08", "styled pencil", async (t) => t.pencil(), { stroke: "#0000ff", strokeWidth: 6, strokeDashArray: [20, 10], opacity: 0.5 }),
    S("G09", "palette of 27 fill colors", async (t) => {
        const v = ["00", "90", "ff"]; let n = 0;
        for (const g of v) for (const b of v) for (const r of v) {
            await t.setProp("fill", q("#" + r + g + b));
            const x = 10 + (n % 9) * 42, y = 20 + Math.floor(n / 9) * 60;
            await t.draw("RectMaker", x, y, x + 34, y + 45);
            n++;
        }
    }, { stroke: "#000000", strokeWidth: 1 }),
    S("G10", "lines with nine stroke colors", async (t) => {
        const colors = ["#000000", "#900000", "#ff0000", "#009000", "#00ff00", "#000090", "#0000ff", "#909090", "#ff90ff"];
        for (let n = 0; n < colors.length; n++) {
            await t.setProp("stroke", q(colors[n]));
            await t.draw("LineMaker", 30, 30 + n * 40, 370, 50 + n * 40);
        }
    }, { strokeWidth: 4 }),
    S("G11", "lines with every stroke width", async (t) => {
        for (let w = 0; w <= 10; w++) {
            await t.setProp("strokeWidth", String(w));
            await t.draw("LineMaker", 30, 20 + w * 34, 370, 20 + w * 34);
        }
    }),
    S("G12", "small canvas", async (t) => {
        await t.draw("RectMaker", 10, 10, 80, 60);
        await t.draw("EllipseMaker", 90, 20, 190, 100);
        await t.draw("ArrowMaker", 20, 130, 180, 90);
    }, { width: 200, height: 150 }),
    S("G13", "large canvas", async (t) => {
        await t.draw("RectMaker", 20, 20, 280, 200);
        await t.draw("EllipseMaker", 300, 40, 580, 260);
        await t.draw("DoubleArrowMaker", 40, 400, 560, 300);
        await t.text(300, 330);
    }, { width: 600, height: 450 }),
    S("G14", "drawing over a background image", async (t) => {
        await t.draw("EllipseMaker", 40, 30, 140, 110);
        await t.draw("ArrowMaker", 250, 260, 120, 90);
        await t.text(180, 40);
    }, { width: 300, height: 300, backgroundImage: BG_CAR }),
    S("G15", "drawn at zoom 1.75", async (t) => {
        await t.op("zoomIn");
        await t.draw("RectMaker", 70, 70, 300, 250);
        await t.draw("ArrowMaker", 350, 100, 600, 400);
        await t.pencil([[100, 450], [200, 520], [300, 460], [400, 600]]);
    }),
    S("G16", "drawn at zoom 2.5", async (t) => {
        await t.op("zoomIn"); await t.op("zoomIn");
        await t.draw("EllipseMaker", 100, 100, 400, 300);
        await t.draw("LineMaker", 450, 100, 650, 600);
        await t.text(250, 500);
    }),
    S("G17", "long pencil spiral", async (t) => {
        const pts = [];
        for (let k = 0; k < 40; k++) { const a = k * 0.45, r = 10 + k * 4.2; pts.push([200 + r * Math.cos(a), 200 + r * Math.sin(a)]); }
        await t.pencil(pts.map(p => p.map(Math.round)));
    }),
    S("G18", "eight pencil strokes", async (t) => {
        await t.maker("PencilBrushMaker");
        for (let n = 0; n < 8; n++) await t.polyline([[30, 30 + n * 45], [130, 50 + n * 45], [230, 25 + n * 45], [360, 55 + n * 45]]);
        await t.maker("PencilBrushMaker");
    }, { stroke: "#000090", strokeWidth: 3 }),
    S("G19", "fifty objects", async (t) => {
        for (let n = 0; n < 50; n++) {
            const x = 8 + (n % 10) * 39, y = 10 + Math.floor(n / 10) * 78;
            await t.draw(n % 2 ? "EllipseMaker" : "RectMaker", x, y, x + 30, y + 60);
        }
    }, { strokeWidth: 1 }),
    S("G20", "stacking order changed", async (t) => {
        await t.setProp("fill", q("#ff0000")); await t.draw("RectMaker", 40, 40, 200, 200);
        await t.setProp("fill", GREEN); await t.draw("EllipseMaker", 120, 120, 300, 300);
        await t.setProp("fill", BLUE); await t.draw("TriangleMaker", 80, 150, 260, 360);
        await t.setProp("fill", q("#ffff00")); await t.draw("RectMaker", 200, 60, 360, 220);
        await t.select([0]); await t.op("bringToFront");
        await t.select([3]); await t.op("sendToBack");
        await t.select([2]); await t.op("bringForwards");
    }, { stroke: "#000000" }),

    // ---- H. objects moved with the mouse -----------------------------------------------------
    ...TOOLS.map((tool, n) => S(`H0${n + 1}`, `${tool} moved`, async (t) => {
        await one(t, tool);
        await t.move(0, 70, 50);
    })),
    S("H09", "selection of two objects moved", async (t) => {
        await t.draw("RectMaker", 30, 30, 120, 100);
        await t.draw("EllipseMaker", 150, 60, 250, 140);
        await t.moveSel([0, 1], 60, 120);
    }),
    S("H10", "selection with an arrow moved", async (t) => {
        await t.draw("RectMaker", 30, 30, 120, 100);
        await t.draw("ArrowMaker", 150, 40, 300, 130);
        await t.draw("LineMaker", 40, 180, 300, 200);
        await t.moveSel([0, 1, 2], 40, 90);
    }),
    S("H11", "rubber-band selection moved", async (t) => {
        await t.draw("TriangleMaker", 40, 40, 120, 120);
        await t.draw("DoubleArrowMaker", 150, 60, 280, 60);
        await t.drag(10, 10, 300, 150);
        const [x, y] = await t.grab(0);
        await t.drag(x, y, x + 50, y + 150, { steps: 10 });
    }),
    S("H12", "everything moved together", async (t) => {
        await drawAll(t);
        await t.moveSel([0, 1, 2, 3, 4, 5, 6, 7], -15, 20);
    }),
    S("H13", "moved while zoomed", async (t) => {
        await t.draw("RectMaker", 40, 40, 150, 120);
        await t.op("zoomIn");
        await t.move(0, 120, 200);
    }),
    S("H14", "selection moved while zoomed", async (t) => {
        await t.draw("EllipseMaker", 40, 40, 150, 120);
        await t.draw("ArrowMaker", 180, 60, 300, 160);
        await t.op("zoomIn");
        await t.moveSel([0, 1], 100, 150);
    }),
    S("H15", "moved partly outside top-left", async (t) => {
        await t.draw("EllipseMaker", 60, 60, 200, 160);
        await t.move(0, -110, -90);
    }),
    S("H16", "moved partly outside bottom-right", async (t) => {
        await t.draw("RectMaker", 200, 200, 330, 330);
        await t.draw("LineMaker", 100, 300, 300, 380);
        await t.move(0, 120, 100);
        await t.move(1, 60, 40);
    }),
    S("H17", "moved then restyled", async (t) => {
        await t.draw("TriangleMaker", 60, 60, 180, 170);
        await t.move(0, 90, 60);
        await t.setProp("stroke", BLUE);
        await t.setProp("strokeWidth", "6");
    }),
    S("H18", "arrow moved then thicker", async (t) => {
        await t.draw("ArrowMaker", 60, 80, 220, 160);
        await t.move(0, 80, 120);
        await t.setProp("strokeWidth", "9");
    }),
    S("H19", "duplicate moved", async (t) => {
        await t.draw("DoubleArrowMaker", 40, 60, 250, 140);
        await t.select([0]);
        await t.op("duplicate");
        await t.move(1, 60, 150);
    }),
    S("H20", "moved three times", async (t) => {
        await t.draw("EllipseMaker", 40, 40, 120, 100);
        await t.move(0, 100, 0);
        await t.move(0, 0, 120);
        await t.move(0, -60, 90);
    }),

    // ---- I. objects resized with the handles -------------------------------------------------
    ...TOOLS.map((tool, n) => S(`I0${n + 1}`, `${tool} resized by the corner`, async (t) => {
        await one(t, tool);
        await t.scale([0], "br", 70, 50);
    })),
    S("I09", "rectangle stretched to the right", async (t) => { await one(t, "rect"); await t.scale([0], "mr", 90, 0); }),
    S("I10", "rectangle stretched down", async (t) => { await one(t, "rect"); await t.scale([0], "mb", 0, 110); }),
    S("I11", "ellipse resized from the top-left", async (t) => {
        await t.draw("EllipseMaker", 120, 120, 260, 220);
        await t.scale([0], "tl", -70, -60);
    }),
    S("I12", "rectangle shrunk", async (t) => {
        await t.draw("RectMaker", 60, 60, 300, 260);
        await t.scale([0], "br", -110, -90);
    }),
    S("I13", "selection resized", async (t) => {
        await t.draw("RectMaker", 30, 30, 120, 100);
        await t.draw("EllipseMaker", 150, 60, 250, 140);
        await t.scale([0, 1], "br", 80, 90);
    }),
    S("I14", "selection with arrow resized", async (t) => {
        await t.draw("ArrowMaker", 30, 30, 160, 120);
        await t.draw("TriangleMaker", 180, 40, 260, 140);
        await t.scale([0, 1], "br", 60, 120);
    }),
    S("I15", "resized while zoomed", async (t) => {
        await t.draw("TriangleMaker", 40, 40, 150, 140);
        await t.op("zoomIn");
        await t.scale([0], "br", 120, 80);
    }),
    S("I16", "resized then thicker border", async (t) => {
        await t.draw("RectMaker", 60, 60, 160, 140);
        await t.scale([0], "br", 100, 120);
        await t.setProp("strokeWidth", "7");
    }),
    S("I17", "arrow resized then thicker", async (t) => {
        await t.draw("ArrowMaker", 60, 60, 200, 160);
        await t.scale([0], "br", 80, 60);
        await t.setProp("strokeWidth", "6");
    }),
    S("I18", "textbox narrowed (text wraps)", async (t) => {
        await t.text(150, 150);
        await t.scale([0], "mr", -35, 0);
    }),
    S("I19", "resized then dashed", async (t) => {
        await t.draw("EllipseMaker", 60, 60, 160, 140);
        await t.scale([0], "br", 120, 100);
        await t.setProp("strokeDashArray", "[20,10]");
    }),

    // ---- J. objects rotated with the handle --------------------------------------------------
    ...TOOLS.map((tool, n) => S(`J0${n + 1}`, `${tool} rotated 30 degrees`, async (t) => {
        await one(t, tool);
        await t.rotate([0], 30);
    })),
    S("J09", "rectangle rotated 45 degrees", async (t) => { await t.draw("RectMaker", 120, 120, 280, 220); await t.rotate([0], 45); }),
    S("J10", "rectangle rotated 90 degrees", async (t) => { await t.draw("RectMaker", 120, 120, 280, 220); await t.rotate([0], 90); }),
    S("J11", "rectangle rotated 180 degrees", async (t) => { await t.draw("RectMaker", 120, 140, 280, 220); await t.rotate([0], 180); }),
    S("J12", "ellipse rotated -60 degrees", async (t) => { await t.draw("EllipseMaker", 110, 140, 290, 230); await t.rotate([0], -60); }),
    S("J13", "selection rotated", async (t) => {
        await t.draw("RectMaker", 100, 100, 180, 160);
        await t.draw("EllipseMaker", 200, 180, 300, 260);
        await t.rotate([0, 1], 30);
    }),
    S("J14", "selection with arrow rotated", async (t) => {
        await t.draw("ArrowMaker", 100, 120, 220, 200);
        await t.draw("LineMaker", 120, 250, 300, 250);
        await t.rotate([0, 1], 45);
    }),
    S("J15", "rectangle rotated, resized and moved", async (t) => {
        await t.draw("RectMaker", 120, 120, 220, 190);
        await t.rotate([0], 25);
        await t.scale([0], "br", 40, 30);
        await t.move(0, -40, 60);
    }),
    S("J16", "arrow rotated, resized and moved", async (t) => {
        await t.draw("ArrowMaker", 120, 120, 240, 180);
        await t.rotate([0], -40);
        await t.scale([0], "br", 50, 20);
        await t.move(0, 30, 80);
    }),
    S("J17", "textbox rotated and moved", async (t) => {
        await t.text(160, 150);
        await t.rotate([0], 20);
        await t.move(0, 40, 90);
    }),
    S("J18", "rotated while zoomed", async (t) => {
        await t.draw("TriangleMaker", 60, 60, 150, 150);
        await t.op("zoomIn");
        await t.rotate([0], 50);
    }),
    S("J19", "arrow rotated then thicker", async (t) => {
        await t.draw("ArrowMaker", 100, 150, 280, 150);
        await t.rotate([0], 60);
        await t.setProp("strokeWidth", "8");
    }),
    S("J20", "pencil rotated then duplicated", async (t) => {
        await t.pencil([[80, 100], [130, 160], [180, 110], [230, 170]]);
        await t.rotate([0], -35);
        await t.select([0]);
        await t.op("duplicate");
    }),

    // ---- K. typed text and mixed documents ---------------------------------------------------
    S("K01", "typed word", async (t) => { await t.text(150, 150); await t.type(0, "Hello"); }),
    S("K02", "typed long text", async (t) => { await t.text(150, 150); await t.type(0, "The quick brown fox jumps over the lazy dog"); }),
    S("K03", "typed multi-line text", async (t) => { await t.text(150, 150); await t.type(0, "Line one\nLine two\nLine three"); }),
    S("K04", "typed accented text", async (t) => { await t.text(150, 150); await t.type(0, "Ação – ñandú çé ÁÉÍÓÚ"); }),
    S("K05", "typed symbols", async (t) => { await t.text(150, 150); await t.type(0, "Valve #3: 25% @ 90° (x2) & <ok>"); }),
    S("K06", "typed text recolored", async (t) => { await t.text(150, 150); await t.type(0, "Recolored"); await t.select([0]); await t.setProp("fill", BLUE); }),
    S("K07", "typed text translucent", async (t) => { await t.text(150, 150); await t.type(0, "Faded"); await t.select([0]); await t.setProp("opacity", "0.4"); }),
    S("K08", "typed text narrowed", async (t) => { await t.text(150, 150); await t.type(0, "Narrow box with wrapping text"); await t.scale([0], "mr", -40, 0); }),
    S("K09", "typed text rotated", async (t) => { await t.text(160, 160); await t.type(0, "Rotated label"); await t.rotate([0], -25); }),
    S("K10", "typed text resized", async (t) => { await t.text(120, 120); await t.type(0, "Big"); await t.scale([0], "br", 80, 60); }),
    S("K11", "two typed textboxes", async (t) => {
        await t.text(100, 80); await t.type(0, "First");
        await t.setProp("fill", q("#009000"));
        await t.text(220, 260); await t.type(1, "Second label");
    }),
    S("K12", "text typed with blue default color", async (t) => { await t.text(150, 150); await t.type(0, "Blue text"); }, { fill: "#0000ff" }),
    S("K13", "mixed document with transforms", async (t) => {
        await drawAll(t);
        await t.move(0, 20, 10);
        await t.rotate([3], 30);
        await t.scale([2], "br", 20, 20);
        await t.rotate([4], -20);
        await t.type(6, "Engine");
    }),
    S("K14", "three duplicates spread out", async (t) => {
        await t.draw("ArrowMaker", 40, 40, 160, 100);
        await t.select([0]); await t.op("duplicate"); await t.op("duplicate"); await t.op("duplicate");
        await t.move(1, 0, 100); await t.move(2, 150, 0); await t.move(3, 150, 150);
    }),
    S("K15", "overlapping translucent shapes", async (t) => {
        await t.setProp("fill", q("#ff0000")); await t.setProp("opacity", "0.5"); await t.draw("EllipseMaker", 60, 60, 260, 260);
        await t.setProp("fill", GREEN); await t.setProp("opacity", "0.6"); await t.draw("RectMaker", 150, 100, 340, 300);
        await t.setProp("fill", BLUE); await t.setProp("opacity", "0.7"); await t.draw("TriangleMaker", 80, 180, 280, 380);
        await t.select([0]); await t.op("bringToFront");
    }, { stroke: "#000000" }),
    S("K16", "sample document extended", async (t) => {
        await t.loadJSON(SAMPLE_JSON);
        await t.draw("ArrowMaker", 200, 200, 70, 70);
        await t.text(220, 220); await t.type(2, "Check here");
    }, { width: 300, height: 300, backgroundImage: BG_CAR }),
    S("K17", "visualize sample style document", async (t) => {
        await t.loadJSON(null);
        await t.draw("EllipseMaker", 40, 40, 160, 120);
        await t.draw("ArrowMaker", 260, 260, 150, 120);
        await t.text(200, 40); await t.type(2, "Leak");
    }, { width: 300, height: 300, backgroundImage: BG_CAR }),
    S("K18", "everything dashed", drawAll, { strokeDashArray: [5, 5], strokeWidth: 3 }),
    S("K19", "rotated selection restyled", async (t) => {
        await t.draw("RectMaker", 100, 100, 180, 160);
        await t.draw("ArrowMaker", 200, 200, 300, 260);
        await t.rotate([0, 1], 40);
        await t.setProp("stroke", q("#900090"));
        await t.setProp("strokeWidth", "5");
    }),
    S("K20", "large transformed document", async (t) => {
        await drawAll(t);
        await t.select([0, 3]); await t.op("duplicate");
        await t.rotate([9], 15);
        await t.scale([1], "br", -20, 30);
        await t.move(5, -60, 160);
        await t.type(6, "Pump A\nPump B");
        await t.draw("RectMaker", 300, 200, 390, 260);
        await t.rotate([10], 70);
    }),
];
