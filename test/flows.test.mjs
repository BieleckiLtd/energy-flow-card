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

test("solar goes out first: batteries and the car power the house, and join the export only when solar cannot cover it", () => {
  const steps = [0, 300, 900, 2400];
  for (const solar of steps) for (const b1 of steps) for (const b2 of steps) for (const car of steps) for (const home of steps) {
    const grid = home - solar - b1 - b2 - car;
    if (grid >= 0) continue;
    const { fed, exporters } = allocateFlows({ solar, b1, b2, ev: -car, grid, home });
    const others = exporters.filter((k) => k !== "solar"), at = JSON.stringify({ solar, b1, b2, car, home });
    assert.equal(exporters.includes("solar"), solar > Math.max(0, home - b1 - b2 - car), at);
    assert.equal(others.length > 0, -grid > solar, at);
    assert.ok(!(fed.solar && others.length), at);
  }
});

test("a few watts of export beyond solar are not shown as the battery's", () => {
  const res = allocateFlows({ solar: 150, b1: 437, grid: -218, home: 379 });
  assert.deepEqual(res.fed, { solar: false, b1: true, b2: false, grid: false, ev: false });
  assert.deepEqual(res.exporters, ["solar"]);
  assert.deepEqual(res.lineFrom.grid, ["solar"]);
  assert.deepEqual(allocateFlows({ solar: 0, b1: 460, grid: -80, home: 380 }).exporters, ["b1"]);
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

test("a few watts of the grid beyond the house do not charge a battery that solar charges", () => {
  // the 50 W an inverter keeps drawing beyond the house, once shown as the grid charging battery 2
  const res = allocateFlows({ solar: 107, b1: -86, b2: -83, grid: 404, ev: 0, home: 358 });
  assert.deepEqual(res.fed, { solar: false, b1: false, b2: false, grid: true, ev: false });
  assert.deepEqual(res.lineFrom, { b1: ["solar"], b2: ["solar"], grid: [] });
  assert.equal(res.toB2.color, DEFAULTS.solar.color);
  // one battery takes it all, and one with a bigger charge where the meters differ by more
  assert.deepEqual(allocateFlows({ solar: 107, b2: -190, grid: 404, home: 350 }).lineFrom.b2, ["solar"]);
  assert.deepEqual(allocateFlows({ solar: 2800, b1: -1500, b2: -1500, grid: 700, home: 500 }).lineFrom.b1, ["solar"]);
});

test("both batteries show the grid beside solar when it clearly charges them too", () => {
  const res = allocateFlows({ solar: 1000, b1: -1000, b2: -500, grid: 900, ev: 0, home: 400 });
  assert.deepEqual(res.fed, { solar: false, b1: false, b2: false, grid: true, ev: false });
  assert.deepEqual(res.toB1.from, ["solar", "grid"]);
  assert.deepEqual(res.toB2.from, ["solar", "grid"]);
});

test("without solar the grid charges a battery, however little it takes", () => {
  const res = allocateFlows({ solar: 0, b1: 0, b2: -60, grid: 410, ev: 0, home: 350 });
  assert.deepEqual(res.lineFrom, { b1: [], b2: ["grid"], grid: [] });
  assert.equal(allocateFlows({ b2: -60, home: 0 }).toB2.color, DEFAULTS.battery2.color);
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
