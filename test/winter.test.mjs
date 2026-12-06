import test from "node:test";
import assert from "node:assert/strict";
import { flakeAt, frostGrain, gust, snowflakes, SNOW_STRIDE } from "../src/winter.js";

// one flake's attributes back out of the vertex array (the first of its four vertices)
const flakes = (share) => {
  const { vertices, count } = snowflakes(share);
  return Array.from({ length: count }, (_, i) => {
    const o = i * 4 * SNOW_STRIDE;
    return [...vertices.slice(o, o + 12), vertices[o + 14], vertices[o + 15]];
  });
};

test("every flake is where it started when the clock wraps, so the snow never jumps", () => {
  for (const f of flakes(1)) {
    const [x0, y0] = flakeAt(f, 0, gust(0)), [x1, y1] = flakeAt(f, 1, gust(1));
    assert.ok(Math.abs(x0 - x1) < 1e-6 && Math.abs(y0 - y1) < 1e-6, `flake moved ${x1 - x0}, ${y1 - y0}`);
    for (const k of [4, 5, 10, 12, 13]) assert.ok(Number.isInteger(f[k]), "whole cycles in the period");
  }
});

test("flakes fall, far ones slowest, and Medium draws fewer", () => {
  const all = flakes(1);
  assert.ok(all.length > 200 && all.length < 300);
  assert.ok(flakes(.6).length < all.length * .7);
  const far = all.filter((f) => f[11] < .5), near = all.filter((f) => f[11] > 1);
  assert.ok(far.length > near.length * 5);
  assert.ok(Math.max(...far.map((f) => f[4])) < Math.min(...near.map((f) => f[4])));
  assert.deepEqual(snowflakes(1).vertices, snowflakes(1).vertices, "the same snow on every load");
});

test("frost on the glass stays in its corner, thickest there", () => {
  const reach = 300, { lines, grains, sparkles } = frostGrain(reach, 3);
  assert.ok(grains.length > 1000 && lines.length > 100 && sparkles.length > 0);
  for (const [x1, y1, x2, y2, w, at] of lines) {
    for (const v of [x1, y1, x2, y2]) assert.ok(v > -20 && v < reach, `out of the corner: ${v}`);  // a little past the edge is cut off there
    assert.ok(w > 0 && at >= 0);
  }
  const near = grains.filter(([x, y]) => Math.hypot(x, y) < reach / 3).length;
  const far = grains.filter(([x, y]) => Math.hypot(x, y) > reach * 2 / 3).length;
  assert.ok(near > far * 2, `${near} near, ${far} far`);
  assert.deepEqual(frostGrain(reach, 3).grains.slice(0, 50), grains.slice(0, 50), "the same frost on every load");
});
