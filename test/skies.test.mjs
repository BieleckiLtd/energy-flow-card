import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { cloudNoise, dropAt, raindrops, RAIN_STRIDE, SKYLINE } from "../src/skies.js";

// one drop's attributes back out of the vertex array (the first of its four vertices)
const drops = (...args) => {
  const { vertices, count } = raindrops(...args);
  return Array.from({ length: count }, (_, i) => [...vertices.slice(i * 4 * RAIN_STRIDE, i * 4 * RAIN_STRIDE + 8)]);
};

test("every raindrop is where it started when the clock wraps, so the rain never jumps", () => {
  for (const d of drops("storm", 1)) {
    if (d[7] < 0) continue;  // a splash
    const [x0, y0] = dropAt(d, 0), [x1, y1] = dropAt(d, 1);
    assert.ok(Math.abs(x0 - x1) < 1e-6 && Math.abs(y0 - y1) < 1e-6, `drop moved ${x1 - x0}, ${y1 - y0}`);
    assert.ok(Number.isInteger(d[4]) && d[4] > 0 && Number.isInteger(d[5]), "whole cycles in the period");
  }
});

test("heavier rain has more drops, Medium and drizzle fewer, the same on every load", () => {
  const rain = drops("rain", 1).length;
  assert.ok(drops("heavy", 1).length > rain * 1.5);
  assert.ok(drops("rain", .6).length < rain * .7);
  assert.ok(drops("drizzle", 1).length < rain * .5);
  assert.deepEqual(raindrops("rain", 1).vertices, raindrops("rain", 1).vertices);
});

test("the svg's splashes come along, every other one on Medium, each repeating whole times", () => {
  const splashes = [[145, 273, 6, 2.3, 2.1, -1.12], [204, 305, 6, 2.3, 2.13, -.04], [321, 349, 6, 2.3, 2.03, -.37]];
  const high = drops("rain", 1, 5, splashes).filter((d) => d[7] < 0);
  assert.equal(high.length, 3);
  high[0].slice(0, 4).forEach((v, i) => assert.ok(Math.abs(v - [145, 273, 6, 2.3][i]) < 1e-5));
  for (const s of high) assert.ok(Number.isInteger(s[4]) && s[4] > 0 && s[5] >= 0 && s[5] < 1);
  assert.equal(drops("rain", .6, 5, splashes).filter((d) => d[7] < 0).length, 2);
});

test("the clouds' skyline is the roofs' top edge in the picture", () => {
  const svg = readFileSync(new URL("../src/energy-flow.svg", import.meta.url), "utf8");
  const points = (fill) => {
    const d = svg.match(new RegExp(`<path d="M([^"]+?)Z?" fill="url\\(#${fill}\\)"/>`))[1];
    const n = d.trim().split(/[\s,]+/).map(Number);
    return Array.from({ length: n.length / 2 }, (_, i) => [n[2 * i], n[2 * i + 1]]);
  };
  const back = points("ef-roof-back"), front = points("ef-roof");
  const has = (shape, [x, y]) => shape.some(([a, b]) => Math.abs(a - x) < .01 && Math.abs(b - y) < .01);
  assert.ok(has(back, SKYLINE[0]) && has(back, SKYLINE[1]) && has(back, SKYLINE[2]), "the back roof's top and right edges");
  assert.ok(has(front, SKYLINE[3]) && has(front, SKYLINE[4]), "the front roof's right edge");
});

test("the clouds' noise tiles seamlessly and is the same on every load", () => {
  const size = 64, data = cloudNoise(size, 11);
  const at = (x, y, ch) => data[(((y + size) % size) * size + ((x + size) % size)) * 4 + ch];
  for (let ch = 0; ch < 4; ch++) {
    let inside = 0, across = 0;
    for (let i = 0; i < size; i++) {
      for (let j = 1; j < size; j++) inside = Math.max(inside, Math.abs(at(j, i, ch) - at(j - 1, i, ch)), Math.abs(at(i, j, ch) - at(i, j - 1, ch)));
      across = Math.max(across, Math.abs(at(0, i, ch) - at(-1, i, ch)), Math.abs(at(i, 0, ch) - at(i, -1, ch)));
    }
    assert.ok(across <= inside + 2, `channel ${ch}: a step of ${across} where it wraps, ${inside} elsewhere`);
    const values = Array.from({ length: size * size }, (_, i) => data[i * 4 + ch]);
    assert.ok(Math.max(...values) - Math.min(...values) > 120, "the noise spreads");
  }
  assert.deepEqual(cloudNoise(size, 11), data);
});
