import test from "node:test";
import assert from "node:assert/strict";
import { bandPath, EnergyFlowPopup, filledPath } from "../src/popup.js";

const short = (v) => String(Math.round(v * 10) / 10);
// Every outline's corners, its closing edge left out.
const outlines = (path) => path.split("Z").filter(Boolean).map((piece) => piece.slice(1).split("L").map((p) => p.split(" ").map(Number)));

test("a filled area holds only where its line is off the base: an idle stretch on it takes Edge's GPU process down", () => {
  const idle = Array.from({ length: 60 }, (_, i) => [3.5 + 3.5 * i, 4.8]);
  assert.equal(filledPath([[0, 81], ...idle, [229.2, 1.1], [229.2, 1.6]], 4.8, short),
    "M0 4.8L0 81L3.5 4.8ZM210 4.8L229.2 1.6L229.2 4.8Z");
  assert.equal(filledPath(idle, 4.8, short), "");
  assert.equal(filledPath([], 100), "");
  assert.equal(filledPath([[5, 40]], 100), "", "one reading has no width");
});

test("a line through its base makes a piece on each side, and a level run keeps its two ends", () => {
  assert.equal(filledPath([[0, 40], [10, 60]], 50, short), "M0 50L0 40L5 50ZM5 50L10 60L10 50Z");
  assert.equal(filledPath([[0, 80], [1, 80], [2, 80], [3, 80], [4, 70]], 100, short), "M0 100L0 80L3 80L4 70L4 100Z");
});

test("no outline ever runs along its own base, whatever the readings", () => {
  let seed = 7;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let round = 0; round < 400; round++) {
    const base = [0, 4.8, 50, 100][round % 4];
    const points = Array.from({ length: 2 + Math.floor(random() * 80) }, (_, i) => [Math.round(i * 34.7) / 10, random() < .6 ? base : Math.round(random() * 1000) / 10]);
    for (const outline of outlines(filledPath(points, base, short))) {
      assert.ok(outline.length > 2 && outline[0][1] === base && outline.at(-1)[1] === base);
      assert.ok(outline.slice(1, -1).every((p) => p[1] !== base), "only its two ends are on the base");
      assert.ok(outline.every((p, i) => !i || p[0] >= outline[i - 1][0]), "left to right");
    }
  }
});

test("a band of lowest to highest is left out where the two are the same", () => {
  assert.equal(bandPath([[0, 5, 5], [1, 5, 5], [2, 3, 8], [3, 5, 5], [4, 5, 5]], short), "M1 5L2 3L3 5L2 8Z");
  assert.equal(bandPath([[0, 5, 5], [1, 5, 5]], short), "");
  assert.equal(bandPath([[0, 2, 6], [1, 2, 7]], short), "M0 2L1 2L1 7L0 6Z");
});

test("every part's details can be described: the car's pop-up once failed on a colour that was gone", () => {
  const part = { entity: "sensor.x", power: "sensor.x", soc: "sensor.y", extras: [], sensors: [] };
  const cfg = { solar: part, home: part, grid: part, ev: part, battery1: part, battery2: part, weather: "weather.x" };
  for (const name of ["solar", "home", "grid", "ev", "battery1", "battery2"]) {
    const spec = EnergyFlowPopup.prototype.buildSpec.call({ active: { part: name }, card: { config: cfg } }, {});
    assert.ok(spec.primary.color, name);
  }
});
