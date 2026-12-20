import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dropAt, GLASS_CAP, GlassWater, gustiness, rainGust, raindrops, RAIN_SPAN, RAIN_STRIDE, SKYLINE, HOUSE, cloudNoise } from "../src/skies.js";
import { windPush } from "../src/gpu-layer.js";

// one drop's attributes back out of the vertex array (the first of its four vertices)
const drops = (...args) => {
  const { vertices, count } = raindrops(...args);
  return Array.from({ length: count }, (_, i) => [...vertices.slice(i * 4 * RAIN_STRIDE, i * 4 * RAIN_STRIDE + 8), vertices[i * 4 * RAIN_STRIDE + 10]]);
};

test("every raindrop is where it started when the clock wraps, so the rain never jumps", () => {
  for (const d of drops("storm", 1)) {
    if (d[7] < 0) continue;  // a splash
    const [x0, y0] = dropAt(d, 0), [x1, y1] = dropAt(d, 1);
    assert.ok(Math.abs(x0 - x1) < 1e-6 && Math.abs(y0 - y1) < 1e-6, `drop moved ${x1 - x0}, ${y1 - y0}`);
    const [x2] = dropAt(d, 0, 0), [x3] = dropAt(d, 0, 1);  // the wind's clock wraps unseen too
    assert.ok(Math.abs(x2 - x3) < 1e-6);
    assert.ok(Number.isInteger(d[4]) && d[4] > 0 && Number.isInteger(d[5]) && Number.isInteger(d[8]), "whole cycles in the period");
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

test("the sky's skyline (the glare's edge) is the roofs' top edge in the picture", () => {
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

test("the sky's house is the house's outer edge: ridge cap, skyline, the eave's fascia, under it to the wall, the wall, the foot", () => {
  const svg = readFileSync(new URL("../src/energy-flow.svg", import.meta.url), "utf8");
  const shape = (start) => {
    const at = svg.indexOf(`d="M${start}`) + 4;
    const d = svg.slice(at, svg.indexOf('"', at)).replace(/Z$/, "");
    const n = d.trim().split(/[\s,]+/).map(Number);
    return Array.from({ length: n.length / 2 }, (_, i) => [n[2 * i], n[2 * i + 1]]);
  };
  const cap = shape("0 261.605 505 153.03"), metal = shape("286 800.94 981 651.515 981 660.515");
  const wall = shape("289 806 946 664.745 947.5 905"), gable = shape("0 568 70 513.5 289 806 290 1071");
  const on = (pts, [x, y]) => pts.some(([a, b]) => Math.abs(a - x) < .01 && Math.abs(b - y) < .01);
  assert.ok(on(cap, HOUSE[0]) && on(cap, HOUSE[1]) && on(cap, HOUSE[2]), "the back roof's ridge cap, not the roof under it");
  assert.deepEqual(HOUSE.slice(2, 6), SKYLINE.slice(1), "then the skyline");
  assert.ok(on(metal, HOUSE[5]) && on(metal, HOUSE[6]), "down the eave's corner to the fascia's metal foot");
  const [[x0, y0], [x1, y1]] = [metal[2], metal[3]];
  assert.ok(Math.abs(y0 + (HOUSE[7][0] - x0) * (y1 - y0) / (x1 - x0) - HOUSE[7][1]) < .01 && HOUSE[7][0] === wall[1][0], "under the eave, to the wall");
  assert.ok(on(wall, HOUSE[8]) && on(wall, HOUSE[9]) && on(gable, HOUSE[9]) && on(gable, HOUSE[10]), "down the wall and along the foot");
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

test("the wind leans the rain: calm none, a gale fully, westerlies to the right", () => {
  assert.equal(windPush(null), 0);
  assert.equal(windPush({ speed: 3, from: 270 }), 0);
  assert.equal(windPush({ speed: 25, from: 270 }), 1);
  assert.equal(windPush({ speed: 25, from: 90 }), -1);
  assert.ok(windPush({ speed: 11, from: 250 }) > 0 && windPush({ speed: 11, from: 250 }) < 1);
  // across for each unit down at a push: the kind's own lean plus the wind's (the shader adds push times d[8])
  const rain = drops("storm", 1).filter((d) => d[7] >= 0);
  const lean = (push) => rain.reduce((a, d) => a + (d[5] + push * d[8]) * RAIN_SPAN[0] / (d[4] * RAIN_SPAN[1]), 0) / rain.length;
  assert.ok(lean(1) > lean(0) * 2 && lean(-1) < 0, "a gale tilts the streaks, either way");
  assert.ok(lean(1) - lean(0) < .26, `but only a little: ${lean(1) - lean(0)} more across for each unit down`);
});

test("drops on the glass run together when they touch, and a runner takes only what lies ahead of it", () => {
  const water = new GlassWater("storm", 3);
  water.drops = [water.bead(100, 100, 8, 1, 99), water.bead(110, 100, 8, 1, 99), water.bead(600, 100, 4, 1, 99)];
  water.gather(water.drops[0]);
  water.sweep();
  assert.equal(water.drops.length, 2, "the two touching beads are one");
  assert.ok(Math.abs(water.drops[0].r - Math.hypot(8, 8)) < 1e-9 && Math.abs(water.drops[0].x - 105) < 1e-9, "the water kept");
  const runner = Object.assign(water.bead(300, 300, 10, 1, 99), { run: true, v: 80 });
  const ahead = water.bead(300, 311, 3, 1, 99), behind = water.bead(300, 288, 3, 1, 99);
  water.drops = [runner, ahead, behind];
  water.gather(runner);
  water.sweep();
  assert.deepEqual(water.drops, [runner, behind], "the bead in its way is swept up, the one behind it left");
  assert.ok(runner.x === 300 && runner.y === 300 && runner.v > 80, "it keeps its line and lurches on");
});

test("a heavy drop creeps down the glass, leaving a trail of fine beads, until it has shed too much to go on", () => {
  const water = new GlassWater("heavy", 3);
  water.due = -1e9;  // no new beads in this test
  water.drip = () => {};  // a creeper, never a drip
  const heavy = water.bead(500, 100, 10.5, 1, 999), light = water.bead(900, 100, 4, 1, 999);
  water.drops = [heavy, light];
  let ran = 0, most = 0;
  for (let i = 0; i < 1200 && heavy.run !== false || i < 5; i++) {
    water.step(1 / 30);
    if (heavy.run) ran++;
    most = Math.max(most, heavy.v);
  }
  assert.ok(ran > 0 && heavy.y > 250, `it ran (to ${heavy.y.toFixed(0)})`);
  assert.ok(most > 30 && most <= 200, `at a drop's pace (${most.toFixed(0)} units/s at most)`);
  assert.equal(light.y, 100, "the small one clings");
  const trail = water.drops.filter((d) => d.trail);
  assert.ok(trail.length > 5, `a trail of ${trail.length} beads`);
  assert.ok(trail.every((d) => d.r < 3 && d.y < heavy.y && Math.abs(d.x - 500) < 200), "fine, behind it, along its way");
  if (heavy.y - heavy.r < 1408) assert.ok(!heavy.run && heavy.r < 6, "it clings again once it has shed enough");
});

test("some drops letting go fall like a drip: up to speed at once, then dragging back to a creep once shed", () => {
  const water = new GlassWater("heavy", 3);
  water.due = -1e9;
  water.drip = (d) => Object.assign(d, { dash: 600, fall: 1200 });
  const drop = water.bead(500, 40, 11, 1, 999);
  water.drops = [drop];
  let quick = 0, most = 0, streak = 0, dropped = null;
  for (let i = 0; i < 1800 && (drop.run || i < 5) && !drop.gone; i++) {
    water.step(1 / 60);
    if (drop.run && !quick && drop.v > 300) quick = i / 60;
    most = Math.max(most, drop.v);
    streak = Math.max(streak, drop.tail / drop.r);
    if (dropped === null && drop.run && !drop.dash) dropped = { r: drop.r, y: drop.y };
  }
  assert.ok(quick > 0 && quick < .5, `up to speed at once (300 units/s in ${quick.toFixed(2)} s)`);
  assert.ok(most <= 600, `no faster than it falls (${most.toFixed(0)})`);
  assert.ok(streak > 3, `a long streak behind it (${streak.toFixed(1)} times its size)`);
  assert.ok(dropped && dropped.y > 400, `it fell a long way (${dropped?.y.toFixed(0)}) before it dragged`);
  assert.ok(!drop.run && drop.r < 6, "and clings again once it has shed enough");
  const trail = water.drops.filter((d) => d.trail);
  assert.ok(trail.length > 10 && trail.every((d) => d.r < 2.5 && Math.abs(d.x - 500) < 150), `a fine, straight trail of ${trail.length} beads`);
});

test("a pointer passed over the glass sends the drops it touches down and off it, however small, and no others", () => {
  const water = new GlassWater("heavy", 3);
  water.due = -1e9;
  const tiny = water.bead(400, 300, 1.2, 1, 999), big = water.bead(500, 310, 7, 1, 999), aside = water.bead(800, 300, 3, 1, 999);
  water.drops = [tiny, big, aside];
  water.touch(380, 305, 520, 305, 6);
  assert.ok(tiny.run && tiny.forced && big.run && big.forced && !aside.run, "the two under its path let go, the one aside clings");
  for (let i = 0; i < 600 && !(tiny.gone && big.gone); i++) water.step(1 / 60);
  assert.ok(tiny.gone && big.gone, "both ran off the bottom of the glass");
  assert.ok(!aside.gone && aside.y === 300, "the other stayed put");
});

test("the glass starts wet, keeps off the readings, holds no more than it can, and is the same on every load", () => {
  const a = new GlassWater("heavy", 9), b = new GlassWater("heavy", 9);
  assert.ok(a.drops.length > 20 && a.drops.every((d) => !d.run), "wet, none running yet");
  const avoid = new Float32Array([300, 300, 800, 700]);
  a.avoid = b.avoid = avoid;
  let ran = false;
  for (let i = 0; i < 1800; i++) {
    a.step(1 / 30);
    b.step(1 / 30);
    ran ||= a.moving;
    assert.ok(a.drops.length <= GLASS_CAP);
  }
  assert.ok(ran, "some ran in a minute");
  const landed = a.drops.filter((d) => !d.trail && d.age < 55 && !d.run);
  assert.ok(landed.every((d) => !(d.x > 300 && d.x < 800 && d.y > 300 && d.y < 700)), "none landed on a reading");
  assert.deepEqual(a.vertices().slice(0, 240), b.vertices().slice(0, 240));
});

test("gusts swing and bend the rain a little and thin it in lulls, repeating whole times, none in drizzle", () => {
  assert.equal(gustiness("drizzle"), 0);
  assert.ok(gustiness("storm") === 1 && gustiness("rain") < gustiness("heavy") && gustiness("rain", 1) > gustiness("rain"));
  for (const [x, y] of [[0, 0], [.3, .5], [.9, 1]]) {
    const [a0, s0] = rainGust(x, y, 0, 1), [a1, s1] = rainGust(x, y, 1, 1);
    assert.ok(Math.abs(a0 - a1) < 1e-9 && Math.abs(s0 - s1) < 1e-9, "the same when the clock wraps");
  }
  let most = 0, least = 1;
  for (let t = 0; t < 1; t += .001) {
    // the slant's change over the fall: never more than about 6 degrees
    most = Math.max(most, Math.abs(rainGust(.5, .6, t, 1)[0] - rainGust(.5, .5, t, 1)[0]) / (.1 * RAIN_SPAN[1]));
    least = Math.min(least, rainGust(.5, .5, t, 1)[1]);
  }
  assert.ok(most > .03 && most < .11, `slant swings by ${most}`);
  assert.ok(least > .5 && least < .8, `a lull keeps ${least} of the drops`);
  assert.deepEqual(rainGust(.5, .5, .3, 0), [0, 1], "no gusts: as laid out");
});

test("filling a dashboard, the drops land over the whole scene, as many for its size", () => {
  const box = new GlassWater("heavy", 4), wide = new GlassWater("heavy", 4);
  const area = [-58, -289, 1954, 1983];  // the lab's frame round the box, in picture units
  wide.cover(area);
  for (let i = 0; i < 1800; i++) { box.step(1 / 30); wide.step(1 / 30); }
  const outside = wide.drops.filter((d) => d.x > 1210 || d.y < -10);
  assert.ok(outside.length > 20, `drops off the box too (${outside.length})`);
  assert.ok(wide.drops.every((d) => d.x >= area[0] - 40 && d.x <= area[0] + area[2] + 40), "none past the frame's sides");
  assert.ok(wide.drops.length > box.drops.length * 1.5 && wide.drops.length <= wide.cap, `more of them (${wide.drops.length} to ${box.drops.length})`);
  assert.ok(wide.cap <= GLASS_CAP * 3);
});
