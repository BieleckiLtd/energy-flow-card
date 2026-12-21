import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DEFAULTS, batteryColor, colorVars } from "../src/view.js";
import { uniforms } from "../src/scene/scene.js";
import { vertex, surface, glowVertex } from "../src/scene/surfaces.js";
import { shadowVertex } from "../src/scene/shaders.js";

const svg = readFileSync("src/energy-flow.svg", "utf8");

test("no-solar mode hides solar panels, drop, label, lead and roof shadows in 2D and 3D", () => {
  assert.match(svg, /\.ef-no-solar :is\(#ef-solar-drop,#ef-solar-label,#ef-solar-lead,\.ef-pv-roof,\.ef-solar-wall-shadow\)\{display:none\}/);
  assert.equal((svg.match(/class="[^"]*\bef-pv-roof\b[^"]*"/g) || []).length, 3);
  assert.equal(uniforms({ panels: false }).panels, 0);
  assert.equal(uniforms({ panels: true }).panels, 1);
  assert.equal(uniforms({}).panels, 1);
  assert.match(vertex, /if \(panels<\.5/);
  assert.match(glowVertex, /panels<\.5/);
  assert.match(surface, /1\.-\.74\*panels\*shadow/);
  assert.match(shadowVertex, /panels<\.5/);
});

test("EV off hides wallbox, supply pipe, charging cable and wall shadow in 2D and 3D", () => {
  assert.match(svg, /\.ef:not\(\.ef-ev-on\) :is\(#ef-ev-charger,#ef-ev-drop\)\{display:none\}/);
  assert.equal(uniforms({ evBox: false }).evBox, 0);
  assert.equal(uniforms({ evBox: true }).evBox, 1);
  assert.equal(uniforms({}).evBox, 1);
  assert.match(vertex, /if \(evBox<\.5/);
  assert.match(surface, /1\.-\.61\*evBox\*shadow/);
});

test("battery pulse colour matches its SOC indicator and up/down arrow in all modes", () => {
  const base = {
    solar: { ...DEFAULTS.solar },
    grid: { ...DEFAULTS.grid },
    ev: { ...DEFAULTS.ev },
    battery1: { ...DEFAULTS.battery1 },
    battery2: { ...DEFAULTS.battery2 },
    look: { ...DEFAULTS.look },
  };
  const checkMatch = (cfg, n, expected) => {
    const c = batteryColor(cfg, n);
    assert.equal(c, expected);
    const vars = colorVars(cfg);
    assert.equal(vars[`--ef-b${n}-color`], expected);
    assert.equal(vars[`--ef-b${n}-dir`], expected);
    assert.equal(vars[`--ef-b${n}-strip-1`], expected);
    assert.equal(vars[`--ef-b${n}-strip-2`], expected);
  };

  // Defaults
  checkMatch(base, 1, DEFAULTS.battery1.color);
  checkMatch(base, 2, DEFAULTS.battery2.color);

  // Explicit custom colour on battery 2 matching battery 1's default green
  const sameGreen = { ...base, battery2: { ...base.battery2, color: "#4dbd80" } };
  checkMatch(sameGreen, 1, "#4dbd80");
  checkMatch(sameGreen, 2, "#4dbd80");

  // Coloured finish without explicit colour derives pulse, SOC strip and arrow from finish
  const greenBody = { ...base, battery2: { ...base.battery2, body: "#22aa44" } };
  checkMatch(greenBody, 2, "#22aa44");

  // Explicit colour overrides coloured finish
  const overrideFinish = { ...base, battery2: { ...base.battery2, body: "#22aa44", color: "#ff8800" } };
  checkMatch(overrideFinish, 2, "#ff8800");

  // Idle arrow hides glyph and text-shadow so no dark ghost arrow remains at 0 kW
  assert.match(svg, /\.ef-dir\[fill-opacity="0"\]\{visibility:hidden;text-shadow:none\}/);
});
