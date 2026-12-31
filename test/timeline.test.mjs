import test from "node:test";
import assert from "node:assert/strict";
import { dailyAhead, dailyAt, dailyBetween, dailyCheapUntil, dailyDrain, dailyRecent, dailyUsual, dailyScale, dailyTotals, dailyHaHistory, dailyHeights, dailyReading, dailySpring, dailyWithin } from "../src/timeline.js";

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

test("a battery's power counts for the last half a minute only", () => {
  const samples = [];
  assert.equal(dailyRecent(samples, 1000, 400), 400);
  assert.equal(dailyRecent(samples, 1010, 600), 500);
  assert.equal(dailyRecent(samples, 1030, 600), (10 * 500 + 20 * 600) / 30);
  assert.equal(dailyRecent(samples, 1035, 600), 600);  // the 400 W are gone
  assert.equal(dailyRecent(samples, 2000, -900), -900);  // nobody was looking for a while
  assert.equal(samples.length, 1);
});

test("a charge level's forecast goes by the power, and by what the history says is lost on the way", () => {
  const day = (watts, perHour, from = 50, hours = 4) => Array.from({ length: hours * 12 + 1 }, (_, i) => i).reduce((all, i) => {
    all.power.push([300 * i, watts]);
    all.levels.push([300 * i, from + perHour * i / 12]);
    return all;
  }, { power: [], levels: [] });
  const near = (a, b) => assert.ok(Math.abs(a - b) < .02, `${a} is not ${b}`);
  near(dailyDrain([], [], 1350, 13.5), -10);
  near(dailyDrain([], [], -1350, 13.5), 10);
  assert.equal(dailyDrain([], [], 500, null), null);  // nothing to go by
  // 500 W and 4.5 % an hour out of 13.5 kWh: 107 W more than the meter sees, at any power.
  const out = day(500, -4.5);
  near(dailyDrain(out.power, out.levels, 500, 13.5), -4.5);
  near(dailyDrain(out.power, out.levels, 3000, 13.5), -(3000 + 107.5) / 135);
  near(dailyDrain(out.power, out.levels, 500, null), -4.5);
  near(dailyDrain(out.power, out.levels, -1350, 13.5), 10);  // charging is not judged by it
  const full = day(-5000, 32, 5, 2);
  near(dailyDrain(full.power, full.levels, -2500, 13.5), 16);
  const idle = day(-8, -.4);
  near(dailyDrain(idle.power, idle.levels, -8, 14.3), -.4);
  near(dailyDrain([], [], 0, 13.5), 0);
  // A BMS that corrects its level by half is no loss.
  const jump = day(300, -20);
  assert.ok(dailyDrain(jump.power, jump.levels, 300, 13.5) > -4);
});

test("the forecast sets off at the present pace and turns into what is usual at each time of the day", () => {
  const noon = 43200, end = 86400, last = p => p.at(-1), day = v => Array(288).fill(v / 12);
  const go = more => dailyAhead({ now: noon, level: 50, rate: -5, start: 0, end, ...more });
  assert.ok(Math.abs(last(go({}))[1]) < 1e-9);  // nothing usual is known: the pace alone, here 60 % in 12 h
  assert.ok(Math.abs(last(go({}))[0] - (noon + 36000)) <= 300);  // and the line ends where the battery is empty
  const eased = go({ usual: day(-1) });
  assert.ok(Math.abs(dailyBetween(eased, noon + 300) - (50 - 5 / 12)) < .05, "as fast as now at first");
  assert.ok(Math.abs(last(eased)[1] - (50 - 12 - 4)) < .3, `${last(eased)}`);  // 4 % an hour more for about an hour
  assert.equal(last(eased)[0], end);
  assert.equal(last(go({ rate: 0 }))[1], 50);
  assert.equal(last(go({ level: 99, rate: 5 }))[1], 100);  // a full one stays full
});

test("charging in the cheap hours stops when they do, and what follows is the usual day", () => {
  const usual = Array.from({ length: 288 }, (_, i) => i < 72 ? 3 / 12 : i < 204 ? 0 : -2 / 12);  // rests from 6 to 17
  const line = (level, rate) => dailyAhead({ now: 1800, level, rate, start: 0, end: 86400, usual, until: 21600 });
  const slow = line(24, 3.4);
  assert.ok(Math.abs(dailyBetween(slow, 21600) - (24 + 5.5 * 3.4)) < .01);
  assert.ok(Math.abs(dailyBetween(slow, 61200) - (24 + 5.5 * 3.4)) < .01, "not a bit more after six");
  assert.ok(Math.abs(slow.at(-1)[1] - (24 + 5.5 * 3.4 - 14)) < .01);
  const quick = line(20, 32);
  assert.equal(dailyBetween(quick, 14400), 100);
  assert.ok(Math.abs(quick.at(-1)[1] - 86) < .01);
});

test("the usual day is the mean of the days before, without gaps and leaps", () => {
  const starts = [0, 86400, 172800];
  const levels = starts.flatMap((s, d) => Array.from({ length: 288 }, (_, i) => [s + 300 * i, d === 2 && i > 100 ? 90 : 50 + (d + 1) * i / 100]));
  const usual = dailyUsual(levels, starts);
  assert.equal(usual.length, 288);
  assert.ok(Math.abs(usual[10] - .02) < 1e-9);
  assert.ok(Math.abs(usual[100] - .015) < 1e-9);  // the third day leaps there
  assert.equal(dailyUsual([], starts), null);
});

test("the cheap hours end where the day's lowest import rate does", () => {
  const tou = [[0, 21600, .06], [21600, 86400, .27]], hourly = [[0, 3600, .06], [3600, 7200, .06], [7200, 10800, .2], [10800, 14400, .06]];
  assert.equal(dailyCheapUntil(tou, 1800), 21600);
  assert.equal(dailyCheapUntil(tou, 21600), null);
  assert.equal(dailyCheapUntil(hourly, 100), 7200);
  assert.equal(dailyCheapUntil(hourly, 11000), 14400);
  assert.equal(dailyCheapUntil([[0, 86400, .25]], 100), null);  // one price all day
  for (const none of [undefined, null, []]) assert.equal(dailyCheapUntil(none, 100), null);
});

test("a held line reads the forecast between its points", () => {
  const line = [[100, 50], [400, 40], [700, 40]];
  assert.equal(dailyBetween(line, 250), 45);
  assert.equal(dailyBetween(line, 100), 50);
  assert.equal(dailyBetween(line, 700), 40);
  assert.equal(dailyBetween(line, 50), null);
  assert.equal(dailyBetween(line, 701), null);
  assert.equal(dailyBetween(null, 100), null);
});
