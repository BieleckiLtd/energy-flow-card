import test from "node:test";
import assert from "node:assert/strict";
import { allocateFlows, DEFAULTS } from "../src/view.js";

test("battery powers home while solar exports to grid", () => {
  const res = allocateFlows({ solar: 200, b1: 400, b2: 0, grid: -200, ev: 0, home: 400 });
  assert.deepEqual(res.fed, { solar: false, b1: true, b2: false, grid: false, ev: false });
  assert.deepEqual(res.exporters, ["solar"]);
  assert.equal(res.toGrid, DEFAULTS.solar.color);
});

test("slight metering skew still keeps solar exporting and battery powering home", () => {
  const res = allocateFlows({ solar: 200, b1: 400, b2: 0, grid: -231, ev: 0, home: 400 });
  assert.deepEqual(res.fed, { solar: false, b1: true, b2: false, grid: false, ev: false });
  assert.deepEqual(res.exporters, ["solar"]);
  assert.equal(res.toGrid, DEFAULTS.solar.color);
});

test("surplus solar above export feeds home alongside the discharging battery", () => {
  const res = allocateFlows({ solar: 500, b1: 400, b2: 0, grid: -200, ev: 0, home: 700 });
  assert.deepEqual(res.fed, { solar: true, b1: true, b2: false, grid: false, ev: false });
  assert.deepEqual(res.exporters, ["solar"]);
});

test("export exceeding solar shows both solar and battery exporting while battery feeds home", () => {
  const res = allocateFlows({ solar: 200, b1: 1000, b2: 0, grid: -500, ev: 0, home: 700 });
  assert.deepEqual(res.fed, { solar: false, b1: true, b2: false, grid: false, ev: false });
  assert.deepEqual(res.exporters, ["solar", "b1"]);
  assert.deepEqual(res.lineFrom.grid, ["solar", "b1"]);
});

test("solar charges a second battery while the discharging battery powers home", () => {
  const res = allocateFlows({ solar: 1000, b1: 400, b2: -1000, grid: 0, ev: 0, home: 400 });
  assert.deepEqual(res.fed, { solar: false, b1: true, b2: false, grid: false, ev: false });
  assert.deepEqual(res.toB2.from, ["solar"]);
  assert.deepEqual(res.lineFrom, { b1: [], b2: ["solar"], grid: [] });
  assert.equal(res.toB2.color, DEFAULTS.solar.color);
});

test("grid powers home first, the rest of it and solar charge the battery", () => {
  const res = allocateFlows({ solar: 500, b1: -3000, b2: 0, grid: 3000, ev: 0, home: 500 });
  assert.deepEqual(res.fed, { solar: false, b1: false, b2: false, grid: true, ev: false });
  assert.deepEqual(res.toB1.from, ["solar", "grid"]);
  assert.deepEqual(res.lineFrom.b1, ["solar", "grid"]);
  assert.equal(res.toB1.color, DEFAULTS.grid.color);
});

test("importing a little, grid feeds the house and solar charges both batteries with the grid's leftover", () => {
  const res = allocateFlows({ solar: 1000, b1: -600, b2: -500, grid: 500, ev: 0, home: 400 });
  assert.deepEqual(res.fed, { solar: false, b1: false, b2: false, grid: true, ev: false });
  assert.deepEqual(res.toB1.from, ["solar"]);
  assert.deepEqual(res.toB2.from, ["solar", "grid"]);
});

test("missing home reading still leaves battery for home and solar for export", () => {
  const res = allocateFlows({ solar: 200, b1: 400, b2: 0, grid: -200, ev: 0, home: null });
  assert.deepEqual(res.fed, { solar: false, b1: true, b2: false, grid: false, ev: false });
  assert.deepEqual(res.exporters, ["solar"]);
});

test("mismatched readings never starve home of its source", () => {
  const res = allocateFlows({ solar: 0, b1: 400, b2: 0, grid: -400, ev: 0, home: 400 });
  assert.deepEqual(res.fed, { solar: false, b1: true, b2: false, grid: false, ev: false });
  assert.deepEqual(res.exporters, []);
  assert.deepEqual(res.lineFrom.grid, []);
  assert.equal(res.toGrid, DEFAULTS.grid.color);
});

test("a little solar going out while the battery powers home is solar's in the 3D scene too", () => {
  const res = allocateFlows({ solar: 135, b1: 504, b2: 0, grid: -121, ev: 0, home: 512 });
  assert.deepEqual(res.lineFrom.grid, ["solar"]);
  assert.deepEqual(allocateFlows({ solar: 0, b1: 0, b2: 0, grid: 500, ev: 0, home: 500 }).lineFrom.grid, []);
});
