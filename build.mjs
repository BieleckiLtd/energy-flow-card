// Builds dist/energy-flow-card.js: the card, its renderer, the sky maths and the picture in one file, which is what
// Home Assistant (and HACS) load. Also copies it next to the lab page in docs/. No dependencies: node build.mjs
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

const pkg = JSON.parse(readFileSync("package.json", "utf8"));
// Build the same release bytes from Windows and Unix checkouts.
const readText = (file) => readFileSync(file, "utf8").replace(/\r\n/g, "\n");
const src = (name) => readText(`src/${name}`)
  .replace(/^(?:import .*|export \{.*\} from .*);\r?\n/gm, "")
  .replace(/^export (?=(const|function|class|async) )/gm, "");
const svg = readText("src/energy-flow.svg")
  .replace(/<!--[\s\S]*?-->/g, "")
  .replace(/<style><!\[CDATA\[[\s\S]*?\]\]><\/style>/, (css) => css.replace(/\/\*[\s\S]*?\*\//g, ""))
  .replace(/\n\s*\n/g, "\n")
  // The pictures (the garage car's in src/cars, made by tools/car-pictures.py, and the festive window's in src/festive)
  // go in as data URIs: the card's snapshots draw the svg as an image, and an image loads nothing from outside.
  .replace(/href="((?:festive\/)?[\w-]+\.webp)"/g, (m, file) =>
    `href="data:image/webp;base64,${readFileSync(file.includes("/") ? `src/${file}` : `src/cars/${file}`).toString("base64")}"`);

// WebGL uses the complete pulse profile. Only the four SVG fallback dashes need to be in the initial picture.
const stops = [...svg.matchAll(/\.ef-p(\d+)\{--ef-length:([\d.]+);opacity:([\d.]+)\}/g)];
if (stops.length !== 51 || stops.some((m, i) => Number(m[1]) !== i + 1)) throw new Error("Incomplete SVG pulse profile");
const pulseProfile = { lengths: stops.map((m) => Number(m[2])), opacities: stops.map((m) => Number(m[3])) };
const compactSvg = svg.replace(/<use class="ef-pulse ef-p(\d+)" href="[^"]+"\/>/g,
  (tag, n) => [10, 25, 40, 51].includes(Number(n)) ? tag : "");

// The 3D scene (beta) in a closure of its own, so its shaders and helpers keep their short names apart from the
// card's. The Moon's picture and the star catalogue go in as base64.
const sceneAsset = (file) => JSON.stringify(readFileSync(`src/scene/${file}`).toString("base64"));
const sceneCode = ["vectors.js", "cars.js", "model.js", "shaders.js", "surfaces.js", "paintwork.js", "stars.js", "valet.js", "scene.js"].map((file) => src(`scene/${file}`)).join("\n");
// The scene draws in a worker of its own where the browser can (scene.js, sceneWorker), so nothing else on the page
// holds up its frames. The worker's script is the scene's code again, with what it takes from the rest of the card
// written in (the wind's push and strength and its ease, the rain's lean, the snow's carry, the pulses' speed, the
// packs' colours), and the worker's side started; without its whole-line comments or indents.
const gpu = await import("./src/gpu-layer.js"), skies = await import("./src/skies.js");
const winter = await import("./src/winter.js"), pulses = await import("./src/pulse-painter.js");
const shared = { WIND_EASE: gpu.WIND_EASE, FOOT_FADE: gpu.FOOT_FADE, RAIN_WIND: skies.RAIN_WIND, SNOW_CARRY: winter.SNOW_CARRY,
  BLIZZARD_CARRY: winter.BLIZZARD_CARRY, BLIZZARD_FALL: winter.BLIZZARD_FALL, PULSE_SPEED: pulses.PULSE_SPEED };
if (Object.values(shared).some((v) => typeof v !== "number")) throw new Error("The scene's worker is missing a constant");
const sceneWorker = ['"use strict";',
  `const ${Object.entries(shared).map(([name, value]) => `${name} = ${JSON.stringify(value)}`).join(", ")};`,
  String(gpu.windPush), String(gpu.windStorm), src("pack-colours.js"), sceneCode, "sceneWorker(self);",
].join("\n").replace(/^[ \t]*\/\/.*\n/gm, "").replace(/^[ \t]+/gm, "");
const scene = `const createEnergyScene = (() => {
const SCENE_LUNAR = ${sceneAsset("lroc.webp")};
const SCENE_STARS = ${sceneAsset("bright-stars.bin")};
const SCENE_WORKER = ${JSON.stringify(sceneWorker)};
${sceneCode}
return createEnergyScene;
})();`;

const painter = src("pulse-painter.js");
const worker = painter + "\n" + src("pulse-worker.js");
const out = `/*! energy-flow-card ${pkg.version} | MIT License | https://github.com/BieleckiLtd/energy-flow-card */
(() => {
"use strict";
const VERSION = ${JSON.stringify(pkg.version)};
const SVG = ${JSON.stringify(compactSvg)};
const PULSE_PROFILE = ${JSON.stringify(pulseProfile)};
const PULSE_WORKER = ${JSON.stringify(worker)};
${painter}
${src("words.js")}
${src("locale.js")}
${src("sky.js")}
${src("solar.js")}
${src("gpu-layer.js")}
${src("winter.js")}
${src("skies.js")}
${src("ink.js")}
${src("pack-colours.js").trimEnd()}
${scene}
${src("view.js")}
${src("packs.js")}
${src("popup.js")}
${src("prices.js")}
${src("timeline.js")}

${src("card.js")}
})();
`;
mkdirSync("dist", { recursive: true });
writeFileSync("dist/energy-flow-card.js", out);
writeFileSync("docs/energy-flow-card.js", out);
console.log(`dist/energy-flow-card.js ${(out.length / 1024).toFixed(0)} KB`);

// Cache-busting: the lab page loads its files with a hash of their contents, so a browser (or GitHub Pages' cache)
// never mixes a new page with an old script.
const { createHash } = await import("node:crypto");
const hash = (file) => createHash("sha256").update(readText(file)).digest("hex").slice(0, 10);
let page = readFileSync("docs/index.html", "utf8");
for (const file of ["energy-flow-card.js", "demo-hass.js", "lab.js", "lab.css"]) {
  const pattern = new RegExp('"' + file.replace(".", "\\.") + '(\\?v=[0-9a-f]+)?"', "g");
  page = page.replace(pattern, `"${file}?v=${hash(`docs/${file}`)}"`);
}
writeFileSync("docs/index.html", page);
