import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import {
  parseTilt, normalizeSolarArrays, solarSunPosition, solarArrayWatts,
  solarWattsAt, buildWeatherForecast,
} from "../src/solar.js";
import {
  resolveHour12, localeHour12, fmtPopupClock, fmtPopupHourTick, fmtPopupHm,
  resampleHaDay, mergeAheadPoints, fmtPopupPower, nicePowerScale,
} from "../src/popup.js";

const ts = (iso) => Date.parse(`${iso}Z`) / 1000;
const SOUTH = { name: "Roof", size: 4, tilt: 35, azimuth: 180, dc_ac: 1.2, losses: 14 };

test("parseTilt accepts degrees and roof pitches like 4/12", () => {
  assert.equal(parseTilt(35), 35);
  assert.equal(parseTilt("35°"), 35);
  assert.ok(Math.abs(parseTilt("4/12") - (Math.atan(4 / 12) * 180) / Math.PI) < 1e-6);
  assert.ok(Math.abs(parseTilt("1/12") - (Math.atan(1 / 12) * 180) / Math.PI) < 1e-6);
  assert.ok(Number.isNaN(parseTilt("")));
});

test("normalizeSolarArrays fills defaults and drops invalid rows", () => {
  const arr = normalizeSolarArrays([
    { name: "MP1", size: 2.05, tilt: "4/12", azimuth: 225 },
    { size: 0, tilt: 30, azimuth: 180 },
    { name: "West", size: 3, pitch: 25, facing: -90, dc_ac: 1.3, losses: 10 },
  ]);
  assert.equal(arr.length, 2);
  assert.equal(arr[0].name, "MP1");
  assert.equal(arr[0].dc_ac, 1.2);
  assert.equal(arr[0].losses, 14);
  assert.ok(Math.abs(arr[0].tilt - 18.4349) < 0.001);
  assert.equal(arr[1].azimuth, 270);
  assert.equal(arr[1].dc_ac, 1.3);
  assert.equal(arr[1].losses, 10);
});

test("PVWatts array model matches reference behaviour", () => {
  const [zenith, azimuth] = solarSunPosition(51.48, 0.0, ts("2026-06-21T12:00:00"));
  const clear = { end: ts("2026-06-21T12:30:00"), ghi: 850, dni: 800, dhi: 150, temp: 20, wind: 3 };
  const w = solarArrayWatts(SOUTH, clear, zenith, azimuth, 172);
  assert.ok(w > 2750 && w < 3100, `expected 2750..3100 W, got ${w}`);

  // Hotter panels make less; darkness makes 0.
  const hot = solarArrayWatts(SOUTH, { ...clear, temp: 35, wind: 0 }, zenith, azimuth, 172);
  assert.ok(hot < w);
  assert.equal(solarArrayWatts(SOUTH, { ...clear, ghi: 0, dni: 0, dhi: 0 }, zenith, azimuth, 172), 0);

  // Small inverter clips at AC limit (4000 / 2 = 2000 W).
  assert.equal(solarArrayWatts({ ...SOUTH, dc_ac: 2.0 }, clear, zenith, azimuth, 172), 2000);

  // North-facing array produces substantially less.
  const north = solarArrayWatts({ ...SOUTH, azimuth: 0 }, clear, zenith, azimuth, 172);
  assert.ok(north < w * 0.6);

  // Dusk hour with sun below horizon uses sky light only.
  const [dz, da] = solarSunPosition(51.48, 0.0, ts("2026-12-21T16:30:00"));
  assert.ok(dz > 90);
  const duskW = solarArrayWatts(SOUTH, { end: ts("2026-12-21T17:00:00"), ghi: 5, dni: 40, dhi: 5, temp: 4, wind: 2 }, dz, da, 355);
  assert.ok(duskW >= 0 && duskW < 20);
});

test("solarWattsAt interpolates between hourly means", () => {
  const pts = [[1000, 0], [4600, 360], [8200, 0]];
  assert.equal(solarWattsAt(pts, 2800), 180);
  assert.equal(solarWattsAt(pts, 4600), 360);
  assert.equal(solarWattsAt(pts, 20000), null);
  assert.equal(solarWattsAt([], 1000), null);
});

test("buildWeatherForecast produces daily solar kWh, day pages, and ahead series", () => {
  const days = ["2026-11-27", "2026-11-28", "2026-11-29", "2026-11-30", "2026-12-01", "2026-12-02"];
  const times = [], ghi = [], dni = [], dhi = [], cloud = [], code = [], isDay = [];
  for (const d of days) {
    for (let h = 0; h < 24; h++) {
      times.push(`${d}T${String(h).padStart(2, "0")}:00`);
      const sun = h >= 8 && h <= 16 ? Math.max(0, Math.sin(((h - 0.5 - 7.75) / 8.5) * Math.PI)) : 0;
      ghi.push(Math.round(300 * sun));
      dni.push(Math.round(400 * sun));
      dhi.push(Math.round(120 * sun));
      cloud.push((h % 24) * 4);
      code.push(h === 15 ? 61 : 3);
      isDay.push(h >= 8 && h <= 16 ? 1 : 0);
    }
  }
  const n = times.length;
  const raw = {
    timezone: "Europe/London", utc_offset_seconds: 0, latitude: 52.4, longitude: -1.5,
    current: { time: "2026-11-30T13:15", temperature_2m: 8.0, apparent_temperature: 6.2, relative_humidity_2m: 80, weather_code: 3, wind_speed_10m: 12, is_day: 1 },
    hourly: {
      time: times, temperature_2m: Array(n).fill(8), apparent_temperature: Array(n).fill(6),
      relative_humidity_2m: Array(n).fill(80), precipitation_probability: Array(n).fill(10),
      weather_code: code, is_day: isDay, cloud_cover: cloud,
      shortwave_radiation: ghi, direct_normal_irradiance: dni, diffuse_radiation: dhi, wind_speed_10m: Array(n).fill(6.7),
    },
    daily: {
      time: days, weather_code: Array(days.length).fill(3),
      temperature_2m_max: Array(days.length).fill(9), temperature_2m_min: Array(days.length).fill(3),
      precipitation_probability_max: Array(days.length).fill(20), precipitation_sum: Array(days.length).fill(0.8),
      sunrise: days.map((d) => `${d}T07:40`), sunset: days.map((d) => `${d}T16:03`),
    },
  };
  const v = buildWeatherForecast(raw, { windUnit: "mph", arrays: [SOUTH], latitude: 52.4, longitude: -1.5 });
  assert.deepEqual(v.days.map((d) => d.date), ["2026-11-30", "2026-12-01", "2026-12-02"]);
  assert.equal(v.days[0].label, "Today");
  assert.ok(v.days[0].solar > 1);
  assert.equal(v.dayPages.length, 5);
  assert.deepEqual(v.dayPages.map((p) => p.offset), [-3, -2, -1, 0, 1]);
  assert.equal(v.dayPages[1].sky.length, 24);
  assert.equal(v.solar.size, 4);
  assert.ok(v.ahead.solar.length > 0 && v.ahead.temperature.length > 0);
});

test("12-hour and 24-hour time formatting respects config and HA locale", () => {
  assert.equal(resolveHour12("12", {}), true);
  assert.equal(resolveHour12("24", {}), false);
  assert.equal(resolveHour12("auto", { locale: { time_format: "12" } }), true);
  assert.equal(resolveHour12("auto", { locale: { time_format: "24" } }), false);
  for (const [locale, twelve] of [["en-US", true], ["en-GB", true], ["pl-PL", false], ["de-DE", false], ["fr-FR", false]]) {
    assert.equal(localeHour12(locale), twelve, locale);
  }

  const sample = new Date(2026, 11, 1, 14, 5, 0);
  assert.equal(fmtPopupClock(sample.getTime() / 1000, false), "14:05");
  assert.equal(fmtPopupClock(sample.getTime() / 1000, true), "2:05 PM");
  assert.equal(fmtPopupHourTick(new Date(2026, 11, 1, 6, 0, 0).getTime(), false), "06");
  assert.equal(fmtPopupHourTick(new Date(2026, 11, 1, 6, 0, 0).getTime(), true), "6 AM");
  assert.equal(fmtPopupHourTick(new Date(2026, 11, 1, 18, 0, 0).getTime(), true), "6 PM");
  assert.equal(fmtPopupHm("07:53", false), "07:53");
  assert.equal(fmtPopupHm("07:53", true), "7:53 AM");
  assert.equal(fmtPopupHm("17:00", true, true), "5 PM");
  assert.equal(fmtPopupHm("17:00", false, true), "17:00");
  assert.equal(fmtPopupPower(500), "500 W");
  assert.equal(fmtPopupPower(1450), "1.45 kW");
});

test("resampleHaDay handles constant state carry-forward, steps, scaling and unavailable gaps", () => {
  const start = 1700000000;
  const events = [
    { s: "0.5", lu: start - 100 }, // 0.5 kW = 500 W carried forward
    { s: "1.5", lu: start + 450 }, // midpoint of bucket 1 -> average of 500 & 1500 = 1000 W
    { s: "unavailable", lu: start + 900 },
  ];
  const rows = resampleHaDay(events, start, start + 1500, start + 1500, { scale: 1000 });
  assert.equal(rows.length, 3);
  assert.equal(rows[0][1], 500);
  assert.equal(rows[1][1], 1000);
  assert.equal(rows[2][1], 1500);
});

test("mergeAheadPoints extends day series past now with dashed forecast cut", () => {
  const start = 1700000000;
  const now = start + 600;
  const line = [[start, 100], [start + 300, 200]];
  const ahead = [[start, 100], [start + 1800, 400]];
  const res = mergeAheadPoints(line, [], ahead, start, start + 1800, 300, false, now, true);
  assert.ok(res.cut >= now);
  assert.ok(res.line.length > line.length);
});

test("nicePowerScale picks clean round kW/W ticks", () => {
  const s1 = nicePowerScale([-4800, 1400], true);
  assert.ok(s1.hi >= 1500 && s1.lo <= -5000);
  assert.ok(s1.ticks.includes(0));
  assert.match(s1.fmtTick(s1.hi, true), /kW$/);
  assert.equal(s1.fmtTick(0, false), "0");
  const s2 = nicePowerScale([420], false);
  assert.equal(s2.lo, 0);
  assert.match(s2.fmtTick(s2.hi, true), /W$/);
});

test("bundled dist/energy-flow-card.js parses cleanly without duplicate declarations", () => {
  const code = readFileSync(new URL("../dist/energy-flow-card.js", import.meta.url), "utf8");
  assert.doesNotThrow(() => new vm.Script(code, { filename: "dist/energy-flow-card.js" }));
});
