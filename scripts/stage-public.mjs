import { cpSync, mkdirSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "public");

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

for (const name of ["index.html", "styles.css", "game.js", "creatures.js", "online.js", "story.js", "config.js", "manifest.webmanifest", "sw.js", ".nojekyll"]) {
  cpSync(join(root, name), join(out, name));
}
cpSync(join(root, "data"), join(out, "data"), { recursive: true });
cpSync(join(root, "assets"), join(out, "assets"), { recursive: true });

console.log("Staged public files in public/");
