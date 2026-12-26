import test from "node:test";
import assert from "node:assert/strict";
import { dailyAt, dailyScale, dailyTotals, dailyHaHistory, dailyHeights, dailyReading, dailySpring, dailyWithin } from "../src/timeline.js";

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

test("a drag to now reads the live value that ends the trace, not a gap after the saved history", () => {
  const saved = [[0, 100], [300, 200]], now = 960;
  assert.equal(dailyAt(saved, now, 300), null);
  const drawn = [...saved, [now, 450]];
  assert.equal(dailyAt(drawn, now, 300), 450);
  assert.equal(dailyAt(drawn, 900, 300), 450);
  assert.equal(dailyAt(drawn, 600, 300), 200);
  assert.equal(dailyAt([[0, 100], [3000, 5]], 1500, 300), null);
});

test("each side of a chart is sized by its own peak", () => {
  assert.deepEqual(dailyScale([7000, 0, -433], true), { hi: 7500, lo: -500 });
  assert.deepEqual(dailyScale([2300, -5000], true), { hi: 2500, lo: -6000 });
  assert.deepEqual(dailyScale([7000, -60], true), { hi: 7500, lo: -500 });  // still room to see it
  assert.deepEqual(dailyScale([800, -10], true), { hi: 1000, lo: 0 });
  assert.deepEqual(dailyScale([-1500], true), { hi: 0, lo: -2000 });
  assert.deepEqual(dailyScale([560, 300], false), { hi: 600, lo: 0 });
  assert.deepEqual(dailyScale([], false), { hi: 100, lo: 0 });
  assert.deepEqual(dailyScale([3, -8], true), { hi: 100, lo: -100 });
});

test("charge levels take half a power row, and enlarging any row keeps the total height", () => {
  const kinds = ["solar", "home", "battery", "soc", "battery", "soc", "grid"], sum = list => list.reduce((a, b) => a + b, 0);
  for (const [available, coarse] of [[650, false], [400, false], [300, true], [900, true]]) {
    const closed = dailyHeights(kinds, available, coarse, -1);
    assert.ok(closed[3] <= closed[2] * .67, `${closed}`);
    for (const i of kinds.keys()) {
      const open = dailyHeights(kinds, available, coarse, i);
      assert.equal(sum(open), sum(closed));
      assert.ok(open[i] >= 111 && open[i] > closed[i]);
      assert.ok(open.every((h, j) => h >= (kinds[j] === "soc" ? 23 : 31)));
    }
  }
  assert.equal(sum(dailyHeights(kinds, 650, false, -1)), 650);  // fills the room it has
  assert.deepEqual(dailyHeights(["grid"], 400, false, 0), dailyHeights(["grid"], 400, false, -1));
  for (const few of [["solar", "grid"], ["solar", "home", "grid"], ["solar", "home", "battery", "soc", "grid"]]) {
    assert.ok(sum(dailyHeights(few, 400, false, -1)) >= 320, `${few}`);  // also with a few charts
    assert.ok(dailyHeights(few, 400, false, few.length - 1).at(-1) >= 160, `${few}`);
  }
});

test("a spring settles without overshoot, the same at any frame rate, and turns round without a jump in speed", () => {
  const at = (hz) => { const s = { x: 0, v: 0, to: 100 }; for (let i = 0; i < hz * .2; i++) dailySpring(s, 1 / hz); return s; };
  assert.ok(Math.abs(at(30).x - at(120).x) < 1e-6);
  const s = at(60), { v } = s;
  s.to = 0;
  dailySpring(s, 1e-6);
  assert.ok(Math.abs(s.v - v) < .1);
  s.to = 100;
  for (let i = 0; i < 60; i++) { dailySpring(s, 1 / 60); assert.ok(s.x <= 100.001); }
  assert.ok(Math.abs(s.x - 100) < .1);
});

test("directions are words, never signs", () => {
  assert.equal(dailyReading("battery", -5000), "5.0 kW charging");
  assert.equal(dailyReading("battery", 533), "533 W discharging");
  assert.equal(dailyReading("ev", 7200), "7.2 kW charging");
  assert.equal(dailyReading("grid", -900), "900 W exporting");
  assert.equal(dailyReading("grid", 10), "Idle");
  assert.equal(dailyReading("home", 536), "536 W");
  assert.equal(dailyReading("soc", 46.2), "46%");
  assert.equal(dailyReading("battery", null), "–");
});

test("the weather's hours stay inside the day drawn, also when the home's day starts in another time zone", () => {
  const H = 3600, sky = Array.from({ length: 24 }, (_, i) => [(i - 1) * H, i * 4]);  // 23:00 the day before to 22:00
  const drawn = dailyWithin(sky, 0, 24 * H);
  assert.deepEqual([drawn[0], drawn.at(-1)], [[0, 4], [22 * H, 92]]);
  const own = dailyWithin(sky.map(([t, v]) => [t + H, v]), 0, 24 * H);  // midnight to 23:00: that hour lasts to midnight
  assert.deepEqual([own[0], own.at(-1)], [[0, 0], [24 * H, 92]]);
  assert.deepEqual(dailyWithin([[-H, 10], [H, 30], [2 * H, null]], 0, 24 * H), [[0, 20], [H, 30]]);  // cut between two hours
  assert.deepEqual(dailyWithin([], 0, 24 * H), []);
});
