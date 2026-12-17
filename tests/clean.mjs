// Removes everything that can be generated or downloaded again: npm run clean
import fs from "node:fs";
import path from "node:path";

for (const name of ["baseline", "results", "node_modules", "package-lock.json"]) {
    const p = path.join(import.meta.dirname, name);
    if (!fs.existsSync(p)) continue;
    fs.rmSync(p, { recursive: true, force: true });
    console.log(`removed tests/${name}`);
}
