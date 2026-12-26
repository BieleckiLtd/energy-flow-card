"use strict";
// A stand-in for Home Assistant on the lab page, so a tap on a reading opens the card's details popover with charts.
// The lab feeds the picture itself (preview); this only answers what the popover asks Home Assistant for: the
// sensors' units, their history and long-term statistics. A pretend house makes them up: solar follows the sun over
// the lab's place, the home has a morning and an evening peak with appliances switching on, the batteries take the
// surplus or cover the shortfall, the car charges overnight, the grid does the rest. The last half hour bends towards
// the readings set in the lab, so the end of the chart meets the picture.
(() => {
  const STEP = 300;  // s, one sample every 5 minutes
  const BATTERY_MAX = 2500, CAPACITY = 13500;  // W, Wh, each battery
  const SENSORS = {
    solar: "sensor.demo_solar_power", home: "sensor.demo_home_power", grid: "sensor.demo_grid_power",
    b1: "sensor.demo_battery_1_power", b2: "sensor.demo_battery_2_power",
    soc1: "sensor.demo_battery_1_charge", soc2: "sensor.demo_battery_2_charge",
    ev: "sensor.demo_car_power", evsoc: "sensor.demo_car_charge",
  };
  const KEY_OF = Object.fromEntries(Object.entries(SENSORS).map(([k, id]) => [id, k]));
  const PRICE = "sensor.demo_electricity_price";
  const PERCENT = new Set(["soc1", "soc2", "evsoc"]);
  const BLEND = 7200;  // s before now in which the history bends towards the lab's readings

  // The card's config with the pretend sensors in it, which is what makes its parts tappable.
  function withSensors(config) {
    const c = JSON.parse(JSON.stringify(config));
    const put = (part, fields) => { if (c[part] && typeof c[part] === "object") Object.assign(c[part], fields); };
    put("solar", { entity: SENSORS.solar });
    put("home", { entity: SENSORS.home });
    put("grid", { entity: SENSORS.grid });
    put("battery1", { power: SENSORS.b1, soc: SENSORS.soc1 });
    put("battery2", { power: SENSORS.b2, soc: SENSORS.soc2 });
    put("ev", { entity: SENSORS.ev, soc: SENSORS.evsoc });
    c.prices = { source: "entity", entity: PRICE, buy_multiplier: 1.2, buy_offset: 0.11 };
    return c;
  }

  // Repeatable noise: the same moment always gives the same value.
  const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const smooth = (t, period, seed) => {
    const i = Math.floor(t / period), f = t / period - i, w = f * f * (3 - 2 * f);
    return hash(i + seed) * (1 - w) + hash(i + 1 + seed) * w;
  };

  // live(): the lab's readings now, in W and %; place(): { latitude, longitude }.
  function create({ live, place }) {
    const rad = Math.PI / 180;
    let placeKey = "";
    const days = new Map();

    const sunHeight = (sec, lat, lon) => {
      const d = new Date(sec * 1000);
      const day = (Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - Date.UTC(d.getUTCFullYear(), 0, 0)) / 864e5;
      const decl = 23.44 * rad * Math.sin((2 * Math.PI * (284 + day)) / 365);
      const hourAngle = ((d.getUTCHours() + d.getUTCMinutes() / 60 + lon / 15 - 12) * 15) * rad;
      return Math.sin(lat * rad) * Math.sin(decl) + Math.cos(lat * rad) * Math.cos(decl) * Math.cos(hourAngle);
    };
    // Each day its own clouds, drifting through the day.
    const cloudAt = (sec) => (0.3 + 0.7 * hash(Math.floor(sec / 86400) + 7)) * (0.8 + 0.2 * smooth(sec, 1500, 3));
    const homeAt = (sec) => {
      const d = new Date(sec * 1000), h = d.getHours() + d.getMinutes() / 60;
      const bump = (c, w, a) => a * Math.exp(-(((h - c) / w) ** 2));
      let w = 380 + bump(7.5, 1.1, 900) + bump(12.5, 1.5, 350) + bump(19, 2.2, 1500) + 450 * smooth(sec, 900, 11);
      const slot = Math.floor(sec / 1200);  // a 20-minute appliance run: kettle, oven, washer...
      if (h > 6.5 && h < 23 && hash(slot + 5) > 0.86) w += 1200 + 1400 * hash(slot + 9);
      return Math.round(w);
    };

    // A day of samples from local midnight, the batteries' and the car's charge carried through it.
    const dayOf = (sec) => {
      const { latitude, longitude } = place();
      const car = Number.isFinite(live().ev);  // the car charges only when it is in the picture
      const two = Number.isFinite(live().b2);  // and battery 2 takes and gives only when it is there
      const key = `${latitude},${longitude},${car},${two}`;
      if (key !== placeKey) { days.clear(); placeKey = key; }
      const d = new Date(sec * 1000); d.setHours(0, 0, 0, 0);
      const start = Math.floor(d.getTime() / 1000);
      if (days.has(start)) return days.get(start);
      const n = start / 86400;
      let soc1 = 55 + 20 * hash(n + 1), soc2 = 45 + 20 * hash(n + 2), evsoc = 35 + 20 * hash(n + 3);
      const rows = [];
      for (let t = start; t < start + 26 * 3600; t += STEP) {  // daylight saving days can be 25 h
        const h = (t - start) / 3600;
        const solar = Math.max(0, Math.round(5200 * sunHeight(t, latitude, longitude) * cloudAt(t)));
        const home = homeAt(t);
        // The car comes home at 18:30 and charges from 22:00 at 7 kW until it is full
        const ev = car && (h >= 22 || h < 6) && evsoc < 90 ? 7000 : 0;
        let net = solar - home - ev;
        const take = (soc) => {
          // Cheap night tariff: top up from the grid between 01:00 and 05:00, then hold (the grid feeds the home)
          if (h >= 1 && h < 5) { if (soc >= 90) return 0; const p = Math.min(1800, ((90 - soc) / 100) * CAPACITY * 3600 / STEP); net -= p; return -p; }
          if (net > 0 && soc < 100) { const p = Math.min(net, BATTERY_MAX); net -= p; return -p; }
          if (net < 0 && soc > 12) { const p = Math.min(-net, BATTERY_MAX); net += p; return p; }
          return 0;
        };
        const b1 = take(soc1), b2 = two ? take(soc2) : 0;
        rows.push({ t, solar, home, ev, grid: Math.round(-net), b1: Math.round(b1), b2: Math.round(b2),
          soc1: Math.round(soc1), soc2: Math.round(soc2), evsoc: Math.round(evsoc) });
        soc1 = Math.min(100, Math.max(0, soc1 - (b1 * STEP / 3600 / CAPACITY) * 100));
        soc2 = Math.min(100, Math.max(0, soc2 - (b2 * STEP / 3600 / CAPACITY) * 100));
        evsoc = Math.min(100, evsoc + (ev * STEP / 3600 / 75000) * 100);  // a 75 kWh car
      }
      const day = { start, rows };
      if (days.size > 800) days.clear();
      days.set(start, day);
      return day;
    };
    const modelAt = (sec, key) => {
      const day = dayOf(sec);
      return day.rows[Math.min(day.rows.length - 1, Math.max(0, Math.floor((sec - day.start) / STEP)))][key];
    };
    // The model, bent over the last two hours so it ends on the lab's reading.
    const valueAt = (sec, key, now) => {
      const v = modelAt(sec, key), target = live()[key];
      if (!Number.isFinite(target) || sec < now - BLEND) return v;
      const w = Math.min(1, Math.max(0, 1 - (now - sec) / BLEND));
      const bent = Math.round(v + (target - modelAt(now, key)) * w * w * (3 - 2 * w));
      if (PERCENT.has(key)) return Math.min(100, Math.max(0, bent));
      return key === "solar" || key === "home" ? Math.max(0, bent) : bent;  // the others give and take
    };

    // A market price for each hour, in GBP per kWh: cheap at night and under the midday sun, dear in the evening.
    const priceAt = (sec) => {
      const h = new Date(sec * 1000).getHours(), n = Math.floor(sec / 3600);
      const bump = (c, w, a) => a * Math.exp(-(((h - c) / w) ** 2));
      return Math.round(1e4 * (0.075 + bump(8, 1.6, 0.045) - bump(13, 2.4, 0.035) + bump(18.5, 1.8, 0.13) + 0.015 * hash(n + 41))) / 1e4;
    };
    const hoursOf = (start, end) => {
      const list = [];
      for (let t = Math.floor(start / 3600) * 3600; t < end; t += 3600) list.push(t);
      return list;
    };

    const states = () => {
      const now = live(), stamp = new Date().toISOString(), out = {};
      for (const [key, id] of Object.entries(SENSORS)) {
        const v = now[key];
        out[id] = {
          entity_id: id, state: Number.isFinite(v) ? String(v) : "unavailable", last_changed: stamp, last_updated: stamp,
          attributes: { unit_of_measurement: PERCENT.has(key) ? "%" : "W", device_class: PERCENT.has(key) ? "battery" : "power" },
        };
      }
      const midnight = new Date().setHours(0, 0, 0, 0) / 1000;
      out[PRICE] = { entity_id: PRICE, state: String(priceAt(Date.now() / 1000)), last_changed: stamp, last_updated: stamp,
        attributes: { unit_of_measurement: "GBP/kWh", prices: hoursOf(midnight, midnight + 90000).map(t => ({ start: new Date(t * 1000).toISOString(), price: priceAt(t) })) } };
      return out;
    };

    const history = (msg) => {
      const now = Date.now() / 1000;
      const start = Date.parse(msg.start_time) / 1000, end = Math.min(now, msg.end_time ? Date.parse(msg.end_time) / 1000 : now);
      const out = {};
      for (const id of msg.entity_ids || []) {
        if (id === PRICE) out[id] = hoursOf(start, end).map(t => ({ s: String(priceAt(t)), lu: t }));
        const key = KEY_OF[id];
        if (!key) continue;
        const rows = [];
        for (let t = Math.floor(start / STEP) * STEP; t <= end; t += STEP) rows.push({ s: String(valueAt(t, key, now)), lu: t });
        out[id] = rows;
      }
      return out;
    };

    const statistics = (msg) => {
      const now = Date.now() / 1000;
      const start = Date.parse(msg.start_time) / 1000, end = Math.min(now, msg.end_time ? Date.parse(msg.end_time) / 1000 : now);
      const out = {};
      for (const id of msg.statistic_ids || []) {
        const key = KEY_OF[id];
        if (!key) continue;
        const list = [];
        for (let b = start; b < end;) {
          let next;
          if (msg.period === "day" || msg.period === "month") {
            const d = new Date(b * 1000);
            if (msg.period === "day") d.setDate(d.getDate() + 1); else d.setMonth(d.getMonth() + 1);
            d.setHours(0, 0, 0, 0); next = d.getTime() / 1000;
          } else next = b + (msg.period === "5minute" ? 300 : 3600);
          let sum = 0, n = 0, min = Infinity, max = -Infinity;
          for (let t = b; t < Math.min(next, end); t += STEP) {
            const v = valueAt(t, key, now); sum += v; n++; min = Math.min(min, v); max = Math.max(max, v);
          }
          if (n) list.push({ start: b * 1000, end: next * 1000, mean: sum / n, min, max });
          b = next;
        }
        out[id] = list;
      }
      return out;
    };

    return {
      get states() { return states(); },
      get config() {
        const { latitude, longitude } = place();
        return { latitude, longitude, unit_system: { temperature: "°C" }, time_zone: Intl.DateTimeFormat().resolvedOptions().timeZone };
      },
      locale: { time_format: "language" },
      async callWS(msg) {
        await new Promise((r) => setTimeout(r, 60));  // a little like the round trip to Home Assistant
        if (msg?.type === "history/history_during_period") return history(msg);
        if (msg?.type === "recorder/statistics_during_period") return statistics(msg);
        throw new Error("Not in the demo");
      },
      callService: async () => ({ context: { id: "demo" } }),
    };
  }

  window.EnergyFlowDemoHass = { create, withSensors };
})();
