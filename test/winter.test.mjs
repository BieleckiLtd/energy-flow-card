import test from "node:test";
import assert from "node:assert/strict";
import { cornerFrost, flakeAt, frostGrain, gust, snowDensity, snowflakes, snowTiles, SNOW_SPAN, SNOW_STRIDE } from "../src/winter.js";
import { windStorm } from "../src/gpu-layer.js";

// one flake's attributes back out of the vertex array (the first of its four vertices): its first twelve numbers,
// drift, glints, carry, then its rank
const flakes = (share) => {
  const { vertices, count } = snowflakes(share);
  return Array.from({ length: count }, (_, i) => {
    const o = i * 4 * SNOW_STRIDE;
    return [...vertices.slice(o, o + 12), vertices[o + 14], vertices[o + 15], vertices[o + 28], vertices[o + 29]];
  });
};
// the flakes still air shows
const calm = (share) => flakes(share).filter((f) => f[15] < snowDensity(0, 0));

test("every flake is where it started when the clocks wrap, so the snow never jumps", () => {
  for (const f of flakes(1)) {
    const [x0, y0] = flakeAt(f, 0, gust(0)), [x1, y1] = flakeAt(f, 1, gust(1));
    assert.ok(Math.abs(x0 - x1) < 1e-6 && Math.abs(y0 - y1) < 1e-6, `flake moved ${x1 - x0}, ${y1 - y0}`);
    // and with the wind's clocks wrapping too (how far it has been carried and has fallen)
    const [x2, y2] = flakeAt(f, 0, gust(0, 1), 0, 0), [x3, y3] = flakeAt(f, 1, gust(1, 1), 1, 1);
    assert.ok(Math.abs(x2 - x3) < 1e-6 && Math.abs(y2 - y3) < 1e-6, `flake moved ${x3 - x2}, ${y3 - y2} in a wind`);
    for (const k of [4, 5, 10, 12, 13, 14]) assert.ok(Number.isInteger(f[k]), "whole cycles in the period");
  }
});

test("flakes fall, far ones slowest, and Medium draws fewer", () => {
  const all = calm(1);
  assert.ok(all.length > 200 && all.length < 300, `${all.length} in still air`);
  assert.ok(calm(.6).length < all.length * .7);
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

test("still air shows only a few crystals, so they do not distract", () => {
  for (const [share, most] of [[1, 6], [.6, 4]]) {
    const crystals = calm(share).filter((f) => f[9] === 1).length;
    assert.ok(crystals >= 2 && crystals <= most, `${crystals} crystals at ${share}`);
  }
});

test("a wind carries the snow across, a gale nearly three times as fast as it falls, a blizzard about six", () => {
  let across = 0, down = 0;
  for (const f of flakes(1)) {
    across += f[14] * SNOW_SPAN[0];  // at a carry of one
    down += f[4] * SNOW_SPAN[1];
  }
  const gale = 2.6 * across / down, blizzard = 6 * across / down;  // the carry at push 1, and with storm 1 too
  assert.ok(gale > 2.2 && gale < 3.1, `a gale carries it ${gale} across for each unit down`);
  assert.ok(blizzard > 5 && blizzard < 7, `a blizzard ${blizzard}`);
});

test("a wind shows more snow, a blizzard all of it, and only past about 45 km/h", () => {
  assert.ok(Math.abs(snowDensity(0, 0) - 1 / 3.4) < 1e-9);
  assert.ok(snowDensity(1, 0) > snowDensity(.5, 0) && snowDensity(.5, 0) > snowDensity(0, 0));
  assert.equal(snowDensity(-1, 1), 1);
  const kmh = (v) => windStorm({ speed: v / 3.6, from: 270 });
  assert.equal(kmh(40), 0);
  assert.ok(kmh(65) > 0 && kmh(65) < 1);
  assert.equal(kmh(90), 1);
  assert.ok(windStorm({ speed: 15, from: 270, gust: 25 }) > windStorm({ speed: 15, from: 270 }), "gusts count");
  // the ranks spread evenly through each layer, so a thicker snow adds flakes at every depth
  const all = flakes(1), far = all.filter((f) => f[11] < .5);
  const share = (list, d) => list.filter((f) => f[15] < d).length / list.length;
  assert.ok(Math.abs(share(far, .5) - .5) < .02 && Math.abs(share(all, .5) - .5) < .02);
});

test("the flakes' span covers the picture once and a filled dashboard's frame without a gap", () => {
  assert.deepEqual(snowTiles(0, 1170, 0), [0]);
  assert.deepEqual(snowTiles(0, 1408, 1), [0]);
  for (const [from, length, axis] of [[-58, 1955, 0], [-217, 1843, 1], [-30, 1228, 0], [-363, 2659, 1]]) {
    const tiles = snowTiles(from, length, axis), span = SNOW_SPAN[axis], margin = (span - [1170, 1408][axis]) / 2;
    assert.ok(tiles[0] - margin <= from, `${axis}: starts by ${from}`);
    assert.ok(tiles.at(-1) + span - margin >= from + length, `${axis}: reaches ${from + length}`);
    tiles.slice(1).forEach((tile, i) => assert.equal(tile - tiles[i], span));
  }
});
