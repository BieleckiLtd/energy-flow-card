"use strict";
// The demo page's pretend house, and a stand-in for Home Assistant over it. One model gives every reading at any
// moment (sun and clouds over the place, a home with appliances, batteries, a car), so the picture, the daily charts,
// the details popups and the solar forecast all tell the same story. Nothing is asked of any server.
//
// The page has its own clock: the card believes it is the moment on the time slider, so "Today" is the day pictured
// and the charts end there. The card writes hours in the device's time zone, so its clock reads the hour it is at the
// place chosen; `behind` is how far that is from the real instant, which the sun goes by.
(() => {
  const STEP = 300;                               // s, one sample every 5 minutes
  const CAPACITY = [13500, 10000], FLOW = 5000;   // Wh of each battery, W
  const ROOF = { size: 7, tilt: 35 };             // kWp, degrees
  const CHEAP = { from: 23.5, to: 5.5, charge: 3000, car: 7000 };  // the night tariff's hours, and what fills up then
  const RAD = Math.PI / 180;

  // ---------- the scenes that play ----------
  // sky: the weather from each hour on. temp: the day's low and high. charge: the batteries' at midnight before, in %.
  const SCENES = [
    { key: "summer", title: "Summer afternoon", note: "Solar runs the home and charges both batteries",
      month: 6, day: 21, clock: [14, 0], sky: [[0, "cloudy"], [11, "clear"]], temp: [14, 25], wind: 0, charge: [12, 18],
      battery2: true, ev: false, garage: "closed" },
    { key: "snow", title: "Snowy evening", note: "The batteries carry the home after dark",
      month: 1, day: 23, clock: [17, 30], sky: [[0, "clear"], [11, "partly"], [13, "cloudy"], [15, "snow"]], temp: [-6, 1], wind: 0, charge: [58, 47],
      battery2: true, ev: false, garage: "closed" },
    { key: "rain", title: "Rainy night", note: "Cheap night power fills the battery and the car",
      month: 10, day: 24, clock: [23, 50], sky: [[0, "partly"], [13, "cloudy"], [18, "rain"]], temp: [8, 14], wind: 20, charge: [64, 0],
      battery2: false, ev: true, garage: "open" },
  ];

  // ---------- the page's clock ----------
  const RealDate = Date;
  let shift = 0;
  window.Date = class Date extends RealDate {
    constructor(...args) { if (args.length) super(...args); else super(RealDate.now() + shift); }
    static now() { return RealDate.now() + shift; }
  };
  const setNow = (ms) => { shift = ms - RealDate.now(); };

  // ---------- sun, clouds and panels ----------
  // Repeatable noise: the same moment always gives the same value.
  const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const smooth = (t, period, seed) => {
    const i = Math.floor(t / period), f = t / period - i, w = f * f * (3 - 2 * f);
    return hash(i % 9973 + seed) * (1 - w) + hash((i + 1) % 9973 + seed) * w;
  };
  const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));

  // Where the sun stands: how much of it is up, north and east. `sec` is a real instant.
  function sunAt(sec, latitude, longitude) {
    const year = new RealDate(sec * 1000).getUTCFullYear(), day = Math.floor((sec - RealDate.UTC(year, 0, 0) / 1000) / 86400);
    const b = 2 * Math.PI * (day - 81) / 364, equation = 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b);
    const tilt = 23.44 * RAD * Math.sin(2 * Math.PI * (284 + day) / 365), at = latitude * RAD;
    const hour = ((((sec % 86400) + 86400) % 86400) / 3600 + equation / 60 + longitude / 15 - 12) * 15 * RAD;
    return { up: Math.sin(at) * Math.sin(tilt) + Math.cos(at) * Math.cos(tilt) * Math.cos(hour),
      north: Math.cos(at) * Math.sin(tilt) - Math.sin(at) * Math.cos(tilt) * Math.cos(hour), east: -Math.cos(tilt) * Math.sin(hour) };
  }
  const COVER = { clear: 5, partly: 45, cloudy: 86, fog: 94, drizzle: 93, rain: 96, heavy: 99, snow: 95, storm: 98 };  // %
  const DIM = { fog: .55, drizzle: .75, rain: .6, heavy: .45, snow: .6, storm: .4 };
  const CODE = { clear: 0, partly: 2, cloudy: 3, fog: 45, drizzle: 53, rain: 63, heavy: 65, snow: 73, storm: 95 };  // WMO

  // Global, direct and diffuse sunlight (W/m2) under a share of cloud.
  function lightAt(up, cloud, dim) {
    if (up <= .01) return { ghi: 0, dni: 0, dhi: 0 };
    const ghi = 1098 * up * Math.exp(-.057 / up) * (1 - .78 * cloud ** 3.2) * dim, kt = Math.min(1, ghi / (1361 * up));
    const diffuse = kt <= .22 ? 1 - .09 * kt : kt > .8 ? .165 : .9511 - .1604 * kt + 4.388 * kt ** 2 - 16.638 * kt ** 3 + 12.336 * kt ** 4;
    return { ghi, dhi: ghi * diffuse, dni: up > .02 ? ghi * (1 - diffuse) / up : 0 };
  }
  // What the roof makes of it, much as the card's own PVWatts forecast works it out. It faces the equator.
  function panelsAt(sun, light, temperature, latitude) {
    const c = Math.cos(ROOF.tilt * RAD), s = Math.sin(ROOF.tilt * RAD) * (latitude < 0 ? 1 : -1);
    const on = light.dni * Math.max(0, c * sun.up + s * sun.north) + light.dhi * (1 + c) / 2 + light.ghi * .2 * (1 - c) / 2;
    return clamp(ROOF.size * on * (1 - .0037 * (temperature + on * .028 - 25)) * .82, 0, ROOF.size / 1.2 * 1000);
  }

  // ---------- the house ----------
  const SENSORS = {
    solar: "sensor.demo_solar_power", home: "sensor.demo_home_power", grid: "sensor.demo_grid_power",
    b1: "sensor.demo_battery_1_power", b2: "sensor.demo_battery_2_power",
    soc1: "sensor.demo_battery_1_charge", soc2: "sensor.demo_battery_2_charge",
    ev: "sensor.demo_car_power", evsoc: "sensor.demo_car_charge",
    pool: "sensor.demo_pool_power", ac: "sensor.demo_ac_power", heat: "sensor.demo_heat_pump_power",
  };
  const EXTRAS = { pool: "Pool", ac: "A/C", heat: "Heat pump" };
  const KEY_OF = Object.fromEntries(Object.entries(SENSORS).map(([k, id]) => [id, k]));
  const PERCENT = new Set(["soc1", "soc2", "evsoc"]);
  const BEND = 7200;  // s before now in which the history bends towards readings set by hand
  const APPLIANCES = [[7.2, 8, 2100], [7.6, 25, 700], [12.4, 20, 1300], [18.4, 45, 1700], [19.6, 20, 900]];
  const midnightOf = (sec) => { const d = new RealDate(sec * 1000); d.setHours(0, 0, 0, 0); return d.getTime() / 1000; };

  // setting(): { latitude, longitude, behind (s), sky, temp, charge, solar, battery2, ev }, as set on the page.
  // byHand(): readings set there by hand (W and %, by sensor key), or null while they follow the model.
  function create({ setting, byHand }) {
    let key = "", version = 0, now = setting();
    const days = new Map(), ends = new Map();
    // Anything set differently is another house: forget its days.
    const fresh = () => {
      now = setting();
      const today = midnightOf(Date.now() / 1000), k = JSON.stringify([now, today]);
      if (k !== key) { key = k; version++; days.clear(); ends.clear(); }
      now.today = today;
      return now;
    };

    const season = (start) => -7 * Math.cos(2 * Math.PI * (start / 86400 - 20) / 365.25) * (now.latitude < 0 ? -1 : 1);
    const tempOn = (start) => {
      if (start === now.today) return now.temp;
      const d = season(start) - season(now.today) + 4 * (hash(start / 86400 + 21) - .5);
      return now.temp.map((t) => t + d);
    };
    const warmth = (h) => Math.max(0, Math.sin(Math.PI * (h - 5) / 19));
    const degrees = (start, h) => { const [lo, hi] = tempOn(start); return lo + (hi - lo) * warmth(h); };
    // The weather by the hour: the page's own on the day pictured, each other day some of its own.
    const weatherOn = (start, h) => {
      if (start === now.today) return now.sky.findLast(([from]) => h >= from)?.[1] ?? now.sky[0][1];
      const r = hash(Math.round(start / 86400) + 7);
      return r < .34 ? "clear" : r < .7 ? "partly" : r < .84 ? "cloudy" : tempOn(start)[1] < 2 ? "snow" : "rain";
    };
    // Weather comes in over an hour or two, not at the stroke of one.
    const mean = (table, start, h, none) => {
      let sum = 0;
      for (const d of [-1, -.5, 0, .5, 1]) sum += table[weatherOn(start, clamp(h + d, 0, 23.99))] ?? none;
      return sum / 5;
    };
    const cloudsOn = (start, h) => mean(COVER, start, h, 0) / 100;
    const sunOf = (sec) => sunAt(sec + now.behind, now.latitude, now.longitude);

    const solarAt = (start, t, h) => {
      const sun = sunOf(t);
      if (!now.solar || sun.up <= .01) return 0;
      const c = cloudsOn(start, h), drift = clamp(c + (smooth(t, 1500, 3) - .5) * 3.4 * c * (1 - c), 0, 1);
      return panelsAt(sun, lightAt(sun.up, drift, mean(DIM, start, h, 1)), degrees(start, h), now.latitude);
    };
    const loadsAt = (start, t, h) => {
      const temperature = degrees(start, h), waking = h > 6.5 && h < 23;
      let base = 230 + 150 * smooth(t, 900, 11) + 80 * smooth(t, 300, 5) + (waking ? 110 : 0) + (h > 17 && h < 23 ? 190 : 0);
      for (const [i, [at, minutes, watts]] of APPLIANCES.entries()) {
        const from = at + (start === now.today ? 0 : hash(start / 86400 + i) - .5);
        if (h >= from && h < from + minutes / 60) base += watts * (.92 + .16 * hash(t / STEP % 997 + i));
      }
      const pool = tempOn(start)[1] >= 20 && h >= 10 && h < 16 ? 780 + 40 * smooth(t, 600, 31) : 0;
      const ac = temperature >= 21 && h >= 12 && h < 21 ? 1060 + 120 * smooth(t, 1200, 37) : 0;
      const heat = temperature < 13 ? (380 + 85 * (13 - temperature)) * (.86 + .28 * smooth(t, 1800, 41)) : 0;
      return { home: base + pool + ac + heat, pool, ac, heat };
    };

    // A day from midnight to midnight, the charge carried through it.
    function run(start, { soc1, soc2, evsoc }) {
      const rows = [], soc = [soc1, soc2], batteries = now.battery2 ? 2 : 1;
      // A sunny day ahead leaves room for it; a dark one fills up at night.
      const target = sunOf(start + 43200).up < .6 || !now.solar ? 90 : 20;
      for (let t = start; t < start + 86400 + 3600; t += STEP) {  // to spare for a day of 25 hours
        const h = (t - start) / 3600, cheap = h < CHEAP.to || h >= CHEAP.from;
        const solar = solarAt(start, t, h), { home, pool, ac, heat } = loadsAt(start, t, h);
        const ev = now.ev && cheap && evsoc < 80 ? CHEAP.car : 0, p = [0, 0];
        if (cheap) {  // the grid runs the home and tops up the batteries, which wait for the day
          for (let i = 0; i < batteries; i++) if (soc[i] < target) p[i] = -Math.min(CHEAP.charge, (target - soc[i]) / 100 * CAPACITY[i] * 3600 / STEP);
        } else {      // what is spare charges them all and what is missing is taken from them all, by the room or charge each has
          const net = solar - home;
          const limit = p.map((_, i) => i >= batteries ? 0 : net > 0 ? FLOW * clamp((100 - soc[i]) / 9, 0, 1) : soc[i] > 10 ? FLOW : 0);
          const all = limit[0] + limit[1];
          if (Math.abs(net) >= 25 && all > 0) for (let i = 0; i < batteries; i++) p[i] = -Math.sign(net) * Math.min(Math.abs(net), all) * limit[i] / all;
        }
        rows.push({ t, solar, home, ev, grid: home + ev - solar - p[0] - p[1], b1: p[0], b2: p[1], soc1: soc[0], soc2: soc[1], evsoc, pool, ac, heat });
        for (let i = 0; i < batteries; i++) soc[i] = clamp(soc[i] - p[i] * STEP / 36 / CAPACITY[i], 10, 100);
        if (ev) evsoc = Math.min(80, evsoc + ev * STEP / 36 / 75000);          // a 75 kWh car
        else if (now.ev && h >= 8 && h < 18) evsoc = Math.max(12, evsoc - .3);  // out on the road
        if (t === start + 86400 - STEP) ends.set(start, { soc1: soc[0], soc2: soc[1], evsoc });
      }
      return rows;
    }
    // Each day starts with the charge the one before left (that one from a middling start, which a night evens out).
    const dayOf = (sec) => {
      const start = midnightOf(sec);
      if (days.has(start)) return days.get(start);
      const before = midnightOf(start - 43200);
      if (!ends.has(before)) run(before, { soc1: 52, soc2: 48, evsoc: 50 });
      const [soc1, soc2] = start === now.today && now.charge || [], from = { ...ends.get(before), ...soc1 != null && { soc1, soc2 } }, day = { start, rows: run(start, from) };
      if (days.size > 800) days.clear();
      days.set(start, day);
      return day;
    };
    const rowAt = (sec) => {
      const { start, rows } = dayOf(sec);
      return rows[clamp(Math.floor((sec - start) / STEP), 0, rows.length - 1)];
    };
    const rounded = (v, k) => Math.round(v) || 0;

    // The readings at a moment, in whole tenths of a kW, so what the picture shows adds up to the last digit.
    function readings(sec = Date.now() / 1000) {
      fresh();
      const row = rowAt(sec), r = {}, tenth = (v) => Math.round(v / 100) * 100 || 0;
      for (const k of Object.keys(SENSORS)) r[k] = PERCENT.has(k) ? Math.round(row[k]) : tenth(row[k]);
      const rest = () => r.home + r.ev - r.solar - r.b1 - r.b2 - r.grid;
      if (Math.abs(row.grid) >= 50) r.grid += rest();
      else {
        r.grid = 0;
        if (r.b1 || r.b2) r[Math.abs(row.b1) >= Math.abs(row.b2) ? "b1" : "b2"] += rest();
        else r.home -= rest();
      }
      return r;
    }

    // The model, bent over the last two hours so it ends on a reading set by hand.
    const valueAt = (sec, k, at, hand) => {
      const v = rowAt(sec)[k], to = hand?.[k];
      if (!Number.isFinite(to) || sec < at - BEND) return rounded(v);
      const w = clamp(1 - (at - sec) / BEND, 0, 1), bent = v + (to - rowAt(at)[k]) * w * w * (3 - 2 * w);
      return rounded(PERCENT.has(k) ? clamp(bent, 0, 100) : ["solar", "home", "pool", "ac", "heat"].includes(k) ? Math.max(0, bent) : bent);
    };

    const states = () => {
      const live = { ...readings(), ...byHand() }, stamp = new Date().toISOString(), out = {};
      for (const [k, id] of Object.entries(SENSORS)) {
        out[id] = { entity_id: id, state: String(live[k]), last_changed: stamp, last_updated: stamp,
          attributes: { unit_of_measurement: PERCENT.has(k) ? "%" : "W", device_class: PERCENT.has(k) ? "battery" : "power", friendly_name: EXTRAS[k] } };
      }
      return out;
    };
    const span = (msg) => {
      fresh();
      const at = Date.now() / 1000, start = Date.parse(msg.start_time) / 1000;
      return { at, start, end: Math.min(at, msg.end_time ? Date.parse(msg.end_time) / 1000 : at), hand: byHand() };
    };
    const history = (msg) => {
      const { at, start, end, hand } = span(msg), out = {};
      for (const id of msg.entity_ids || []) {
        const k = KEY_OF[id];
        if (!k) continue;
        out[id] = [];
        for (let t = Math.floor(start / STEP) * STEP; t <= end; t += STEP) out[id].push({ s: String(valueAt(t, k, at, hand)), lu: t });
      }
      return out;
    };
    const statistics = (msg) => {
      const { at, start, end, hand } = span(msg), out = {};
      for (const id of msg.statistic_ids || []) {
        const k = KEY_OF[id];
        if (!k) continue;
        out[id] = [];
        for (let b = start; b < end;) {
          let next;
          if (msg.period === "day" || msg.period === "month") {
            const d = new Date(b * 1000);
            if (msg.period === "day") d.setDate(d.getDate() + 1); else d.setMonth(d.getMonth() + 1);
            d.setHours(0, 0, 0, 0); next = d.getTime() / 1000;
          } else next = b + (msg.period === "5minute" ? 300 : 3600);
          let sum = 0, n = 0, min = Infinity, max = -Infinity;
          for (let t = b; t < Math.min(next, end); t += STEP) {
            const v = valueAt(t, k, at, hand); sum += v; n++; min = Math.min(min, v); max = Math.max(max, v);
          }
          if (n) out[id].push({ start: b * 1000, end: next * 1000, mean: sum / n, min, max });
          b = next;
        }
      }
      return out;
    };

    // The forecast, as Open-Meteo would answer it for this sky: three days back and the days ahead.
    function forecast() {
      fresh();
      const at = Date.now() / 1000, pad = (n) => String(n).padStart(2, "0");
      const day = (sec) => { const d = new Date(sec * 1000); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
      const iso = (sec) => { const d = new Date(sec * 1000); return `${day(sec)}T${pad(d.getHours())}:${pad(d.getMinutes())}`; };
      const H = { time: [], temperature_2m: [], precipitation_probability: [], weather_code: [], is_day: [], cloud_cover: [], apparent_temperature: [],
        relative_humidity_2m: [], wind_speed_10m: [], shortwave_radiation: [], direct_normal_irradiance: [], diffuse_radiation: [] };
      const D = { time: [], weather_code: [], temperature_2m_max: [], temperature_2m_min: [], precipitation_probability_max: [], precipitation_sum: [], sunrise: [], sunset: [] };
      for (let n = -3; n < 8; n++) {
        const noon = new Date(now.today * 1000); noon.setDate(noon.getDate() + n); noon.setHours(12);
        const start = midnightOf(noon.getTime() / 1000);
        let rise = null, set = null;
        for (let m = 0; m < 1440; m += 2) if (sunOf(start + m * 60).up > -.0145) { rise ??= start + m * 60; set = start + m * 60; }
        for (let h = 0; h < 24; h++) {
          const t = start + h * 3600, mid = Math.max(0, h - .5), sun = sunOf(t - 1800), kind = weatherOn(start, h), wet = CODE[kind] >= 50;
          const light = lightAt(sun.up, cloudsOn(start, mid), mean(DIM, start, mid, 1)), temperature = degrees(start, h);
          H.time.push(iso(t)); H.temperature_2m.push(temperature); H.apparent_temperature.push(temperature - 1 - now.wind / 15);
          H.relative_humidity_2m.push(wet ? 88 : 64); H.wind_speed_10m.push(now.wind || 4); H.weather_code.push(CODE[kind]);
          H.precipitation_probability.push(wet ? 85 : 5); H.is_day.push(rise !== null && t >= rise && t < set ? 1 : 0);
          H.cloud_cover.push(Math.round(cloudsOn(start, h) * 100));
          H.shortwave_radiation.push(light.ghi); H.diffuse_radiation.push(light.dhi); H.direct_normal_irradiance.push(light.dni);
        }
        const codes = H.weather_code.slice(-24), worst = Math.max(...codes.slice(7, 22)), wet = codes.filter((c) => c >= 50).length, [low, high] = tempOn(start);
        D.time.push(day(start + 43200)); D.weather_code.push(worst); D.temperature_2m_max.push(high); D.temperature_2m_min.push(low);
        D.precipitation_probability_max.push(wet ? 85 : 5); D.precipitation_sum.push(wet * .6);
        D.sunrise.push(iso(rise ?? start)); D.sunset.push(iso(set ?? start));
      }
      const h = (at - now.today) / 3600, kind = weatherOn(now.today, h), temperature = degrees(now.today, h);
      return { latitude: now.latitude, longitude: now.longitude, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        utc_offset_seconds: -new Date().getTimezoneOffset() * 60, hourly: H, daily: D,
        current: { time: iso(at), temperature_2m: temperature, apparent_temperature: temperature - 1 - now.wind / 15, relative_humidity_2m: CODE[kind] >= 50 ? 88 : 64,
          is_day: sunOf(at).up > -.0145 ? 1 : 0, weather_code: CODE[kind], precipitation: CODE[kind] >= 50 ? .6 : 0,
          wind_speed_10m: now.wind || 4, wind_gusts_10m: (now.wind || 4) * 1.4, wind_direction_10m: 240 } };
    }
    // The card asks Open-Meteo for it; here the pretend house answers.
    const send = window.fetch?.bind(window);
    window.fetch = (input, init) => String(input?.url ?? input).startsWith("https://api.open-meteo.com/")
      ? Promise.resolve(new Response(JSON.stringify(forecast()), { headers: { "Content-Type": "application/json" } })) : send(input, init);

    const hass = {
      get states() { return states(); },
      // The card works out the sun over the panels from its own clock: this many degrees further round it stands as at
      // the place. It keeps a forecast by its place, so a nudge too small to matter makes it ask again for another sky.
      get config() {
        fresh();
        return { latitude: now.latitude + (version % 90) * .01 * (now.latitude > 0 ? -1 : 1), longitude: ((now.longitude + now.behind / 240 + 180) % 360 + 360) % 360 - 180,
          unit_system: { temperature: "°C" }, time_zone: Intl.DateTimeFormat().resolvedOptions().timeZone };
      },
      locale: { time_format: "language" },
      async callWS(msg) {
        if (msg?.type === "history/history_during_period") return history(msg);
        if (msg?.type === "recorder/statistics_during_period") return statistics(msg);
        throw new Error("Not in the demo");
      },
      callService: async () => ({ context: { id: "demo" } }),
    };
    return {
      hass, readings,
      weatherAt: (h) => { fresh(); return weatherOn(now.today, h); },
      temperatureAt: (h) => { fresh(); return degrees(now.today, h); },
      warmth,
      // Which of the home's other loads this day has.
      extras: () => { fresh(); return now.temp[1] >= 20 ? ["pool", "ac"] : now.temp[0] < 10 ? ["heat"] : []; },
    };
  }

  // The card's config with the pretend sensors in it, which is what makes its parts tappable.
  function withSensors(config, latitude, extras) {
    const c = JSON.parse(JSON.stringify(config));
    const put = (part, fields) => { if (c[part] && typeof c[part] === "object") Object.assign(c[part], fields); };
    put("solar", { entity: SENSORS.solar, arrays: [{ name: "Roof", ...ROOF, azimuth: latitude < 0 ? 0 : 180 }] });
    put("home", { entity: SENSORS.home, extras: extras.map((k) => ({ name: EXTRAS[k], entity: SENSORS[k] })) });
    put("grid", { entity: SENSORS.grid });
    put("battery1", { power: SENSORS.b1, soc: SENSORS.soc1, capacity: CAPACITY[0] / 1000 });
    put("battery2", { power: SENSORS.b2, soc: SENSORS.soc2, capacity: CAPACITY[1] / 1000 });
    put("ev", { entity: SENSORS.ev, soc: SENSORS.evsoc });
    c.prices = { currency: "GBP", buy: "tou", buy_fixed: .27, buy_times: [{ days: "all", start: "23:30", end: "05:30", price: .08 }], sell: "fixed", sell_fixed: .15 };
    return c;
  }

  window.EnergyFlowDemo = { create, withSensors, setNow, sunAt, SCENES, SENSORS, EXTRAS, RealDate };
})();
