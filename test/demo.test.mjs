import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

// The demo page's pretend house (docs/demo-hass.js), run on its own.
function demo() {
  const window = { fetch: async () => { throw new Error("The demo asked a server"); } };
  const context = vm.createContext({ window, Intl, Response, console });
  vm.runInContext("window.Date = Date;" + readFileSync(new URL("../docs/demo-hass.js", import.meta.url), "utf8").replaceAll("Date.now() / 1000", "window.Date.now() / 1000").replaceAll("new Date(", "new window.Date("), context);
  return { ...window.EnergyFlowDemo, window };
}
const LONDON = [51.5072, -0.1276];

function house(scene, [latitude, longitude] = LONDON, more = {}) {
  const d = demo(), at = new d.RealDate(2026, scene.month - 1, scene.day, ...scene.clock).getTime();
  d.setNow(at);
  const behind = (d.RealDate.UTC(2026, scene.month - 1, scene.day, ...scene.clock) - at) / 1000 - Math.round(longitude / 15) * 3600;
  const h = d.create({ byHand: () => null, setting: () => ({ latitude, longitude, behind, sky: scene.sky, temp: scene.temp, charge: scene.charge, wind: scene.wind, solar: true, battery2: scene.battery2, ev: scene.ev, ...more }) });
  return { ...h, at: at / 1000, midnight: new d.RealDate(2026, scene.month - 1, scene.day).getTime() / 1000, d };
}
const say = (r) => JSON.stringify(r);

// The user's rules for a pretend house: only what makes sense.
function sensible(r, hour, name) {
  const at = `${name} ${hour.toFixed(2)} ${say(r)}`, cheap = hour < 5.5 || hour >= 23.5;
  assert.equal(r.solar + r.grid + r.b1 + r.b2, r.home + r.ev, `the readings add up: ${at}`);
  assert.ok(!(r.b1 > 0 && r.b2 < 0 || r.b1 < 0 && r.b2 > 0), `no battery charges while the other gives: ${at}`);
  if (r.grid < 0) assert.ok(r.solar > r.home && r.b1 <= 0 && r.b2 <= 0, `only spare sun is exported: ${at}`);
  if (r.grid < 0 && !cheap) assert.ok(Math.min(r.soc1, r.soc2 || 100) >= 89, `the batteries fill up before the grid takes any: ${at}`);
  if (r.grid > 0 && !cheap) assert.ok(Math.max(r.soc1, r.soc2) <= 12, `the grid helps out only once the batteries are empty: ${at}`);
}

test("every scene of the demo makes sense all day long", () => {
  for (const scene of demo().SCENES) {
    const h = house(scene);
    for (let m = 0; m < 1440; m += 5) sensible(h.readings(h.midnight + m * 60), m / 60, scene.key);
  }
});

test("the demo's scenes show what they say", () => {
  const [summer, snow, rain] = demo().SCENES.map((s) => { const h = house(s); return h.readings(h.at); });
  if (process.env.SHOW) console.log(summer, snow, rain);
  assert.ok(summer.solar > 3500 && summer.b1 < 0 && summer.b2 < 0 && summer.grid === 0, `solar charges both: ${say(summer)}`);
  assert.ok(summer.soc1 > 50 && summer.soc1 < 90, say(summer));
  assert.ok(snow.solar === 0 && snow.b1 > 0 && snow.b2 > 0 && snow.grid === 0 && snow.soc1 > 20, `the batteries carry the home: ${say(snow)}`);
  assert.ok(rain.solar === 0 && rain.ev > 0 && rain.b1 < 0 && rain.grid > 5000, `the night tariff fills battery and car: ${say(rain)}`);
});

test("the pretend house makes sense in other weather and places too", () => {
  const [summer] = demo().SCENES;
  for (const [name, place] of Object.entries({ london: LONDON, sydney: [-33.8688, 151.2093], tromso: [69.6492, 18.9553], singapore: [1.3521, 103.8198] })) {
    for (const kind of ["clear", "partly", "rain", "storm"]) {
      const h = house({ ...summer, sky: [[0, kind]] }, place);
      for (let m = 0; m < 1440; m += 15) sensible(h.readings(h.midnight + m * 60), m / 60, `${name} ${kind}`);
    }
  }
});

test("clouds dim the panels, and the night has none", () => {
  const [summer] = demo().SCENES, noon = (kind) => { const h = house({ ...summer, sky: [[0, kind]] }); return h.readings(h.midnight + 13 * 3600).solar; };
  assert.ok(noon("clear") > noon("cloudy") && noon("cloudy") > noon("heavy") && noon("heavy") > 0, `${noon("clear")} ${noon("cloudy")} ${noon("heavy")}`);
  const h = house(summer);
  assert.equal(h.readings(h.midnight + 3600).solar, 0);
});

test("the history the card reads ends on the reading, also on one set by hand", async () => {
  const [summer] = demo().SCENES, h = house(summer), iso = (t) => new Date(t * 1000).toISOString(), id = "sensor.demo_solar_power";
  const ask = (hass) => hass.callWS({ type: "history/history_during_period", entity_ids: [id], start_time: iso(h.midnight), end_time: iso(h.at) });
  const rows = (await ask(h.hass))[id];
  assert.equal(rows[0].lu, h.midnight);
  assert.ok(Math.abs(rows.at(-1).s - h.readings(h.at).solar) < 60);
  assert.ok(rows.every((r) => Number.isFinite(+r.s)));
});

test("the forecast comes from the pretend house, never from a server", async () => {
  const [summer] = demo().SCENES, h = house(summer), raw = await (await h.d.window.fetch("https://api.open-meteo.com/v1/forecast?x=1")).json();
  assert.equal(raw.hourly.time.length, 11 * 24);
  assert.equal(raw.daily.time.length, 11);
  assert.ok(raw.hourly.shortwave_radiation.every(Number.isFinite));
  assert.ok(raw.hourly.time.includes("2026-06-21T12:00"));
});
