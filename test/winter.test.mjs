import test from "node:test";
import assert from "node:assert/strict";
import { cornerFrost, flakeAt, frostGrain, gust, snowflakes, SNOW_SPAN, SNOW_STRIDE } from "../src/winter.js";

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

test("frost on the glass grows up from the ground: the top corners only from −3 °C", () => {
  const at = (c) => (3 - c) / 13;  // the card's frost share at c °C
  assert.equal(cornerFrost(at(0), false), at(0));
  assert.equal(cornerFrost(at(0), true), 0);
  assert.equal(cornerFrost(at(-3), true), 0);
  assert.ok(cornerFrost(at(-5), true) > 0 && cornerFrost(at(-5), true) < cornerFrost(at(-5), false));
  assert.equal(cornerFrost(at(-10), true), 1);
});

test("no two snow crystals are alike, and each one's tumble repeats whole times in the period", () => {
  const { vertices, count } = snowflakes(1);
  const crystals = [];
  for (let i = 0; i < count; i++) {
    const o = i * 4 * SNOW_STRIDE;
    if (vertices[o + 9] === 1) crystals.push([...vertices.slice(o + 16, o + 28)]);
  }
  assert.ok(crystals.length >= 12, `${crystals.length} crystals`);
  for (let i = 0; i < crystals.length; i++) {
    const [, turns, , flutter] = crystals[i].slice(8);
    assert.ok(Number.isInteger(turns) && Number.isInteger(flutter) && flutter > 0, "whole cycles");
    for (let j = 0; j < i; j++) {
      assert.ok(crystals[i].slice(0, 8).some((v, k) => Math.abs(v - crystals[j][k]) > .01), `crystals ${i} and ${j} alike`);
    }
  }
  assert.ok(crystals.some((c) => c[9] !== 0) && crystals.some((c) => c[9] === 0), "some turn right over, most only rock");
});

test("a wind carries the snow across, a gale nearly three times as fast as it falls, still wrapping unseen", () => {
  const { vertices, count } = snowflakes(1, 7, 1);
  let across = 0, down = 0;
  for (let i = 0; i < count; i++) {
    const o = i * 4 * SNOW_STRIDE, f = [...vertices.slice(o, o + 12), vertices[o + 14], vertices[o + 15]];
    for (const k of [4, 12]) assert.ok(Number.isInteger(f[k]), "whole cycles in the period");
    const [x0, y0] = flakeAt(f, 0, gust(0, 1)), [x1, y1] = flakeAt(f, 1, gust(1, 1));
    assert.ok(Math.abs(x0 - x1) < 1e-6 && Math.abs(y0 - y1) < 1e-6);
    across += f[12] * SNOW_SPAN[0];
    down += f[4] * SNOW_SPAN[1];
  }
  assert.ok(across / down > 2.2 && across / down < 3.1, `carried ${across / down} across for each unit down`);
  for (const push of [.1, -.5, 1]) {
    const snow = snowflakes(1, 7, push);
    for (let i = 0; i < snow.count; i++) assert.equal(snow.vertices[i * 4 * SNOW_STRIDE + 9], 0, "no crystals in a wind");
  }
});
