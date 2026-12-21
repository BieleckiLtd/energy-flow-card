import test from "node:test";
import assert from "node:assert/strict";
import { dailyTotals, dailyHaHistory } from "../src/timeline.js";

test("energy keeps import and export separate and counts only the elapsed part of the last bucket", () => {
  const points = [[0, 1200], [300, -2400], [900, 2400]];
  const { pos, neg, peak } = dailyTotals(points, 1050);
  assert.equal(pos, .2);
  assert.equal(neg, .2);
  assert.equal(peak, 2400);
});

test("one recorder request serves all rows with their own scaling, directions and charge percentages", async () => {
  const queries = [];
  const hass = {
    states: { car: { attributes: { unit_of_measurement: "kW" } } },
    async callWS(query) {
      queries.push(query);
      const events = (a, b) => [{ lu: 0, s: String(a) }, { lu: 300, s: String(b) }];
      return { car: events(3.2, -1.3), level: events(73, 75), incoming: events(1000, 0), outgoing: events(0, 2000) };
    },
  };
  const series = await dailyHaHistory(hass, [
    { id: "ev", entity: "car", kind: "ev" },
    { id: "soc", entity: "level", kind: "soc" },
    { id: "grid", plus: "incoming", minus: "outgoing", kind: "grid" },
    { id: "reverse", entity: "car", kind: "battery", invert: true },
  ], 0, 600);
  assert.equal(queries.length, 1);
  assert.deepEqual(queries[0].entity_ids, ["car", "level", "incoming", "outgoing"]);
  assert.deepEqual(series.ev, [[0, 3200], [300, -1300]]);
  assert.deepEqual(series.soc, [[0, 73], [300, 75]]);
  assert.deepEqual(series.grid, [[0, 1000], [300, -2000]]);
  assert.deepEqual(series.reverse, [[0, -3200], [300, 1300]]);
});

test("derived home subtracts EV charging, adds EV discharge and skips missing intervals", async () => {
  const events = (...values) => values.map((s, i) => ({ lu: 300 * i, s: String(s) }));
  const hass = { states: {}, callWS: async () => ({
    grid: events(1000, -500, 300), pv: events(1500, 0, 0), car: events(1200, -1600, "unavailable"),
    pack: events(-400, 300, 300), level: events(55, 54, 53),
  }) };
  const rows = [
    { id: "solar", kind: "solar", entity: "pv" },
    { id: "home", kind: "home", derived: true },
    { id: "ev", kind: "ev", entity: "car" },
    { id: "battery1", kind: "battery", entity: "pack" },
    { id: "battery1-soc", kind: "soc", entity: "level" },
    { id: "grid", kind: "grid", entity: "grid" },
  ];
  const series = await dailyHaHistory(hass, rows, 0, 900);
  assert.deepEqual(series.home, [[0, 900], [300, 1400]]);
});
