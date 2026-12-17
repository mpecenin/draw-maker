# draw-maker
Fabric.js visual editor to draw over images.

## Samples (Demos)
1. [main](samples/main/index.html) [(preview)](https://mpecenin.github.io/draw-maker/samples/main/index.html)
2. [visualize](samples/visualize/index.html) [(preview)](https://mpecenin.github.io/draw-maker/samples/visualize/index.html)
3. [element](samples/element/index.html) [(preview)](https://mpecenin.github.io/draw-maker/samples/element/index.html)
4. [translation](samples/translation/index.html) [(preview)](https://mpecenin.github.io/draw-maker/samples/translation/index.html)

## Usage
DrawMaker is plain JavaScript wrapped in an IIFE (no modules, no build), but it creates one global object,
`drawmaker`, with its classes (`drawmaker.DrawMaker`, `drawmaker.RectMaker`...). It needs the latest
Fabric.js (UMD build, global `fabric`):
```html
<script src="https://cdn.jsdelivr.net/npm/fabric/dist/index.js"></script>
<script src="src/draw-maker.js"></script>
<script>
    const maker = new drawmaker.DrawMaker(container, { width: 300, height: 300 });
</script>
```
* DrawMaker sets the global Fabric default origin back to `left`/`top` (Fabric 7 changed to `center`/`center`).
* `loadJSON()`, `clear()`, and `reset()` are `async` since the migration to Fabric 7; use `await` to wait for completion.

## Tests
Each case in [tests/cases.js](tests/cases.js) builds a drawing mostly through the UI (Playwright).
```
cd tests
npm install
npx playwright install --with-deps chromium
npm run generate-baseline   # legacy DrawMaker: saves each drawing (toJSON), reloads it, and saves its image in baseline/
npm run compare-baseline    # current DrawMaker: loads each saved drawing (loadJSON), saves and reloads it, and compares the images
npm run clean               # removes everything generated or downloaded (baseline/, results/, node_modules/...)
```
* The baseline is generated from [legacy/draw-maker.js](legacy/draw-maker.js) with Fabric.js 5.5.2.
* `compare-baseline` uses the current `src` with the latest Fabric.js.
* Both accept `-- --src=<folder> --fabric=<url>`.
* Differences are written to `results/<ID>.diff.png`.
