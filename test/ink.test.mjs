import test from "node:test";
import assert from "node:assert/strict";
import { inkBehind, inkContrast, inkOnDark, inkOver, inkRgb, inkSet, INK_LINE, INK_TEXT } from "../src/ink.js";

const NIGHT = [52, 66, 92], DUSKY = [104, 114, 134], GROUND = [207, 210, 215], GREY = [165, 168, 180];
const hue = (colour) => {
  const [r, g, b] = inkRgb(colour), max = Math.max(r, g, b), d = max - Math.min(r, g, b);
  return (60 * (max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4)) % 360;
};

test("words read on every part of a light theme's night, from the dark sky to the pale ground", () => {
  for (const behind of [NIGHT, GROUND, GREY]) {
    const inks = inkSet(behind, true);
    for (const name of ["ink", "quiet", "green", "yellow"])
      assert.ok(inkContrast(inkRgb(inks[name]), behind) >= INK_TEXT - .1, `${name} on ${behind}`);
  }
  assert.equal(inkSet(NIGHT, true).onDark, true);
  assert.equal(inkSet(GROUND, true).onDark, false);
  assert.ok(inkContrast(inkRgb(inkSet(DUSKY, true).ink), DUSKY) >= INK_TEXT - .1);
});

test("a chart's line keeps its colour where it reads and its hue where it has to move", () => {
  assert.equal(inkOver("#00ffff", NIGHT, INK_LINE, true), "#00ffff");
  for (const [colour, behind, onDark] of [["#00ffff", GROUND, false], ["#4dbd80", GROUND, false], ["#d6a62c", GROUND, false], ["#b45213", NIGHT, true]]) {
    const moved = inkOver(colour, behind, INK_LINE, onDark);
    assert.ok(inkContrast(inkRgb(moved), behind) >= INK_LINE - .05, `${colour} on ${behind}: ${moved}`);
    const turn = Math.abs(hue(moved) - hue(colour));
    assert.ok(Math.min(turn, 360 - turn) < 14, `${colour} became ${moved}`);
  }
  assert.equal(inkOver("var(--mine)", GROUND, INK_LINE, false), "var(--mine)");  // not a colour it can read: left alone
});

test("near the turn the theme's own ink stays, and then the one there was", () => {
  const close = [140, 140, 140];  // a luminance of .26
  assert.equal(inkOnDark(close, true), false);
  assert.equal(inkOnDark(close, false), true);
  const edge = [125, 125, 125];  // .205, just past a light theme's turn
  assert.equal(inkOnDark(edge, true, true), true);
  assert.equal(inkOnDark(edge, true, false), false);
});

test("what is behind a box is the median under it, and nothing off the picture", () => {
  const width = 4, height = 2, data = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < width * height; i++) data.set(i < 4 ? (i === 3 ? [255, 255, 255, 255] : [20, 30, 40, 255]) : [200, 200, 200, 255], i * 4);
  const picture = { width, height, data };
  assert.deepEqual(inkBehind(picture, 0, 0, 1, .5), [20, 30, 40]);  // the Sun at one end does not count
  assert.deepEqual(inkBehind(picture, 0, .5, 1, 1), [200, 200, 200]);
  assert.equal(inkBehind(picture, 0, 1.1, 1, 1.4), null);
  assert.equal(inkBehind(picture, 1.2, 0, 1.4, 1), null);
});
