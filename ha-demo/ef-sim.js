// Moves the demo's energy sensors like a real house: solar follows the clock, the home's load wanders,
// the batteries take the surplus or cover the shortfall, and the grid makes up the rest.
(() => {
  const BATTERY_MAX = 2500; // W each
  let soc1 = 64, soc2 = 48, load = 1400;

  const hassOf = () => document.querySelector("ha-demo")?.hass;

  const tick = () => {
    const hass = hassOf();
    if (!hass?.updateStates || !hass.states["sensor.ef_solar_power"]) return;

    const now = new Date();
    // The sun over Home Assistant's own location, which is where the card draws it
    const rad = Math.PI / 180, lat = (hass.config?.latitude ?? 52.37) * rad, lon = hass.config?.longitude ?? 4.89;
    const day = (Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) - Date.UTC(now.getUTCFullYear(), 0, 0)) / 864e5;
    const decl = 23.44 * rad * Math.sin((2 * Math.PI * (284 + day)) / 365);
    const hourAngle = ((now.getUTCHours() + now.getUTCMinutes() / 60 + lon / 15 - 12) * 15) * rad;
    const sunHeight = Math.sin(lat) * Math.sin(decl) + Math.cos(lat) * Math.cos(decl) * Math.cos(hourAngle);
    const weather = hass.states["weather.forecast_home"]?.state;
    const cloud = { sunny: 1, partlycloudy: 0.7, cloudy: 0.35, fog: 0.25, rainy: 0.25, snowy: 0.2 }[weather] ?? 0.6;
    const solar = Math.max(0, Math.round(5000 * sunHeight * cloud * (0.92 + Math.random() * 0.08)));

    load += (Math.random() - 0.5) * 300;
    if (Math.random() < 0.05) load += 1500; // kettle, oven...
    load = Math.min(5000, Math.max(350, load * 0.97 + 1100 * 0.03));
    const home = Math.round(load);

    let net = solar - home;
    const battery = (soc) => {
      if (net > 0 && soc < 100) { const p = Math.min(net, BATTERY_MAX); net -= p; return -p; }
      if (net < 0 && soc > 8) { const p = Math.min(-net, BATTERY_MAX); net += p; return p; }
      return 0;
    };
    const b1 = Math.round(battery(soc1)), b2 = Math.round(battery(soc2)), grid = Math.round(-net);
    // A few hours of charge in a few minutes, so it visibly moves
    soc1 = Math.min(100, Math.max(0, soc1 - b1 / 5000));
    soc2 = Math.min(100, Math.max(0, soc2 - b2 / 5000));

    const stamp = now.toISOString();
    const set = (id, value) => {
      const old = hass.states[id];
      return [id, { ...old, state: String(value), last_changed: stamp, last_updated: stamp }];
    };
    hass.updateStates(Object.fromEntries([
      set("sensor.ef_solar_power", solar),
      set("sensor.ef_home_power", home),
      set("sensor.ef_grid_power", grid),
      set("sensor.ef_battery_1_power", b1),
      set("sensor.ef_battery_2_power", b2),
      set("sensor.ef_battery_1_level", Math.round(soc1)),
      set("sensor.ef_battery_2_level", Math.round(soc2)),
    ]));
  };

  setInterval(tick, 3000);
})();
