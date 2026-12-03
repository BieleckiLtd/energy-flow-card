// A pretend house for the Home Assistant demo. One model gives every energy sensor's value at any moment:
// solar follows the sun over Home Assistant's location, the home's load has a morning and an evening peak
// with appliances switching on, the batteries take the surplus or cover the shortfall, the grid the rest.
// The live sensors read the model now; the history, statistics and forecasts the card's popups ask for read
// it at other times, so the charts and the picture agree.
(() => {
  const STEP = 300; // s, one sample every 5 minutes
  const BATTERY_MAX = 2500, CAPACITY = 13500; // W, Wh, each battery
  const IDS = {
    solar: "sensor.ef_solar_power", home: "sensor.ef_home_power", grid: "sensor.ef_grid_power",
    b1: "sensor.ef_battery_1_power", b2: "sensor.ef_battery_2_power",
    soc1: "sensor.ef_battery_1_level", soc2: "sensor.ef_battery_2_level",
  };
  const KEY_OF = Object.fromEntries(Object.entries(IDS).map(([k, id]) => [id, k]));
  const WEATHER = "weather.forecast_home";

  let hass = null;
  const lat = () => (hass?.config?.latitude ?? 52.37) * (Math.PI / 180);
  const lon = () => hass?.config?.longitude ?? 4.89;

  // Repeatable noise: the same moment always gives the same value.
  const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const smooth = (t, period, seed) => {
    const i = Math.floor(t / period), f = t / period - i, w = f * f * (3 - 2 * f);
    return hash(i + seed) * (1 - w) + hash(i + 1 + seed) * w;
  };

  const sunHeight = (sec) => {
    const d = new Date(sec * 1000), rad = Math.PI / 180;
    const day = (Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - Date.UTC(d.getUTCFullYear(), 0, 0)) / 864e5;
    const decl = 23.44 * rad * Math.sin((2 * Math.PI * (284 + day)) / 365);
    const hourAngle = ((d.getUTCHours() + d.getUTCMinutes() / 60 + lon() / 15 - 12) * 15) * rad;
    return Math.sin(lat()) * Math.sin(decl) + Math.cos(lat()) * Math.cos(decl) * Math.cos(hourAngle);
  };

  // Today's sky comes from the weather entity; other days get their own clouds.
  const CLOUD = { sunny: 1, partlycloudy: 0.7, cloudy: 0.35, fog: 0.25, rainy: 0.25, pouring: 0.15, snowy: 0.2, "lightning-rainy": 0.2 };
  const cloudAt = (sec) => {
    const today = Math.floor(Date.now() / 864e5) === Math.floor(sec / 86400);
    const base = today ? CLOUD[hass?.states?.[WEATHER]?.state] ?? 0.7 : 0.3 + 0.7 * hash(Math.floor(sec / 86400) + 7);
    return base * (0.82 + 0.18 * smooth(sec, 1500, 3));
  };

  const solarAt = (sec) => Math.max(0, Math.round(5200 * sunHeight(sec) * cloudAt(sec)));

  const homeAt = (sec) => {
    const d = new Date(sec * 1000), h = d.getHours() + d.getMinutes() / 60;
    const bump = (c, w, a) => a * Math.exp(-(((h - c) / w) ** 2));
    let w = 380 + bump(7.5, 1.1, 900) + bump(12.5, 1.5, 350) + bump(19, 2.2, 1500) + 450 * smooth(sec, 900, 11);
    const slot = Math.floor(sec / 1200); // a 20-minute appliance run: kettle, oven, washer...
    if (h > 6.5 && h < 23 && hash(slot + 5) > 0.86) w += 1200 + 1400 * hash(slot + 9);
    return Math.round(w);
  };

  // A day of samples from local midnight, with the batteries' charge carried through it.
  const days = new Map();
  const dayOf = (sec) => {
    const d = new Date(sec * 1000); d.setHours(0, 0, 0, 0);
    const start = Math.floor(d.getTime() / 1000);
    if (days.has(start)) return days.get(start);
    let soc1 = 55 + 20 * hash(start / 86400 + 1), soc2 = 45 + 20 * hash(start / 86400 + 2);
    const rows = [];
    for (let t = start; t < start + 26 * 3600; t += STEP) { // DST days can be 25 h
      const solar = solarAt(t), home = homeAt(t), h = (t - start) / 3600;
      let net = solar - home;
      const take = (soc) => {
        // Cheap night tariff: top up from the grid between 01:00 and 05:00, then hold (the grid feeds the home)
        if (h >= 1 && h < 5) { if (soc >= 90) return 0; const p = Math.min(1800, ((90 - soc) / 100) * CAPACITY * 3600 / STEP); net -= p; return -p; }
        if (net > 0 && soc < 100) { const p = Math.min(net, BATTERY_MAX); net -= p; return -p; }
        if (net < 0 && soc > 12) { const p = Math.min(-net, BATTERY_MAX); net += p; return p; }
        return 0;
      };
      const b1 = take(soc1), b2 = take(soc2);
      rows.push({ t, solar, home, grid: Math.round(-net), b1: Math.round(b1), b2: Math.round(b2), soc1: Math.round(soc1), soc2: Math.round(soc2) });
      soc1 = Math.min(100, Math.max(0, soc1 - (b1 * STEP / 3600 / CAPACITY) * 100));
      soc2 = Math.min(100, Math.max(0, soc2 - (b2 * STEP / 3600 / CAPACITY) * 100));
    }
    const day = { start, rows };
    if (days.size > 800) days.clear();
    days.set(start, day);
    return day;
  };
  const sampleAt = (sec) => {
    const day = dayOf(sec);
    return day.rows[Math.min(day.rows.length - 1, Math.max(0, Math.floor((sec - day.start) / STEP)))];
  };

  // ---- The live sensors ----
  const tick = () => {
    if (!hass?.updateStates || !hass.states[IDS.solar]) return;
    const now = Date.now() / 1000, s = sampleAt(now), stamp = new Date().toISOString();
    const jitter = (v) => (v ? Math.round(v * (0.97 + Math.random() * 0.06)) : v);
    const live = { ...s, solar: jitter(s.solar), home: jitter(s.home) };
    live.grid = live.home - live.solar - live.b1 - live.b2;
    hass.updateStates(Object.fromEntries(Object.entries(IDS).map(([k, id]) =>
      [id, { ...hass.states[id], state: String(live[k]), last_changed: stamp, last_updated: stamp }])));
  };

  // ---- What the popups ask Home Assistant for ----
  const history = (msg) => {
    const start = Date.parse(msg.start_time) / 1000, end = msg.end_time ? Date.parse(msg.end_time) / 1000 : Date.now() / 1000;
    const out = {};
    for (const id of msg.entity_ids || []) {
      const key = KEY_OF[id], rows = [];
      const state = hass.states[id];
      for (let t = Math.floor(start / STEP) * STEP; t <= end; t += STEP) {
        let v;
        if (key) v = sampleAt(t)[key];
        else if (state && Number.isFinite(parseFloat(state.state))) {
          // Other numeric sensors (the outdoor temperature): a daily swing ending at the current value
          const h = new Date(t * 1000).getHours() + new Date(t * 1000).getMinutes() / 60;
          const hn = new Date().getHours() + new Date().getMinutes() / 60;
          const swing = (x) => 3 * Math.sin(((x - 9) / 24) * 2 * Math.PI);
          v = Math.round((parseFloat(state.state) + swing(h) - swing(hn) + (smooth(t, 3600, 21) - 0.5)) * 10) / 10;
        } else v = state?.state ?? "unknown";
        rows.push({ s: String(v), lu: t });
      }
      out[id] = rows;
    }
    return out;
  };

  const statistics = (msg) => {
    const start = Date.parse(msg.start_time) / 1000, end = msg.end_time ? Date.parse(msg.end_time) / 1000 : Date.now() / 1000;
    const out = {};
    for (const id of msg.statistic_ids) {
      const key = KEY_OF[id], list = [];
      for (let b = start; b < end;) {
        let next;
        if (msg.period === "day" || msg.period === "month") {
          const d = new Date(b * 1000);
          if (msg.period === "day") d.setDate(d.getDate() + 1); else d.setMonth(d.getMonth() + 1);
          d.setHours(0, 0, 0, 0); next = d.getTime() / 1000;
        } else next = b + (msg.period === "5minute" ? 300 : 3600);
        let sum = 0, n = 0, min = Infinity, max = -Infinity;
        for (let t = b; t < Math.min(next, end); t += STEP) {
          const v = sampleAt(t)[key]; sum += v; n++; min = Math.min(min, v); max = Math.max(max, v);
        }
        if (n) list.push({ start: b * 1000, end: next * 1000, mean: sum / n, min, max });
        b = next;
      }
      out[id] = list;
    }
    return out;
  };

  const CONDITIONS = ["sunny", "partlycloudy", "cloudy", "rainy", "partlycloudy", "sunny"];
  const forecasts = (msg) => {
    const id = msg.target?.entity_id, w = hass.states[id], t0 = parseFloat(w?.attributes?.temperature ?? 15);
    const hourly = msg.service_data?.type === "hourly", now = new Date(); now.setMinutes(0, 0, 0);
    const forecast = Array.from({ length: hourly ? 24 : 7 }, (_, i) => {
      const at = hourly ? new Date(now.getTime() + (i + 1) * 3600e3) : new Date(now.getFullYear(), now.getMonth(), now.getDate() + i, 12);
      const h = at.getHours(), sec = at.getTime() / 1000;
      const condition = i === 0 && !hourly ? w?.state : hourly
        ? (sunHeight(sec) < 0 && (w?.state === "sunny" || w?.state === "partlycloudy") ? "clear-night" : w?.state)
        : CONDITIONS[Math.floor(hash(Math.floor(sec / 86400)) * CONDITIONS.length)];
      return {
        datetime: at.toISOString(), condition,
        temperature: Math.round((t0 + (hourly ? 3 * Math.sin(((h - 9) / 24) * 2 * Math.PI) : 4 * (hash(i + 3) - 0.5))) * 10) / 10,
        templow: hourly ? undefined : Math.round((t0 - 6 + 2 * hash(i + 8)) * 10) / 10,
        precipitation_probability: /rain|pour|light/.test(condition || "") ? 60 + Math.round(30 * hash(i)) : Math.round(15 * hash(i + 2)),
        precipitation: /rain|pour/.test(condition || "") ? 1.2 : 0,
        wind_speed: Math.round(8 + 10 * hash(i + 4)), wind_bearing: 230, humidity: 60,
      };
    });
    return { context: { id: "demo" }, response: { [id]: { forecast } } };
  };

  const intercept = (connection) => {
    if (connection.__efSim) return;
    connection.__efSim = true;
    const send = connection.sendMessagePromise.bind(connection);
    connection.sendMessagePromise = async (msg) => {
      if (msg?.type === "history/history_during_period") return history(msg);
      if (msg?.type === "recorder/statistics_during_period" && msg.statistic_ids?.length && msg.statistic_ids.every((id) => KEY_OF[id])) return statistics(msg);
      if (msg?.type === "call_service" && msg.domain === "weather" && msg.service === "get_forecasts") return forecasts(msg);
      if (msg?.type === "call_service") {
        // The demo answers services through callService; the card's popups send them as a message.
        const res = await hass.callService(msg.domain, msg.service, msg.service_data, msg.target, false, msg.return_response);
        return res ?? { context: { id: "demo" } };
      }
      return send(msg);
    };
  };

  setInterval(() => {
    const h = document.querySelector("ha-demo")?.hass;
    if (!h) return;
    hass = h;
    if (h.connection) intercept(h.connection);
    tick();
  }, 3000);
  const early = setInterval(() => { // set up as soon as the app is there, before the first tick
    const h = document.querySelector("ha-demo")?.hass;
    if (h?.connection) { hass = h; intercept(h.connection); tick(); clearInterval(early); }
  }, 200);
})();
