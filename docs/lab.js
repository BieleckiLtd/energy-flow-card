"use strict";
// The demo page: the real card over a pretend house (demo-hass.js). Its scenes play until someone takes hold of
// anything; from then on what they see is theirs to change, and the YAML below carries the same look away.
(() => {
  const $ = (id) => document.getElementById(id), root = document.documentElement, { body } = document;
  const card = $("card"), demo = window.EnergyFlowDemo, { SCENES, RealDate } = demo;
  const STORE = "energy-flow-demo", PREFS = "energy-flow-card.prefs";
  const clone = (o) => JSON.parse(JSON.stringify(o)), clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
  const calm = matchMedia("(prefers-reduced-motion: reduce)"), narrow = matchMedia("(max-width: 899px) and (orientation: portrait)");

  const PLACES = [
    ["london", "London", 51.5072, -0.1276, "Europe/London"],
    ["warsaw", "Warsaw", 52.2297, 21.0122, "Europe/Warsaw"],
    ["newyork", "New York", 40.7128, -74.006, "America/New_York"],
    ["losangeles", "Los Angeles", 34.0522, -118.2437, "America/Los_Angeles"],
    ["sydney", "Sydney", -33.8688, 151.2093, "Australia/Sydney"],
    ["tokyo", "Tokyo", 35.6762, 139.6503, "Asia/Tokyo"],
    ["singapore", "Singapore", 1.3521, 103.8198, "Asia/Singapore"],
    ["capetown", "Cape Town", -33.9249, 18.4241, "Africa/Johannesburg"],
    ["reykjavik", "Reykjavík", 64.1466, -21.9426, "Atlantic/Reykjavik"],
    ["tromso", "Tromsø", 69.6492, 18.9553, "Europe/Oslo"],
  ];
  const WEATHER = { clear: "Clear", partly: "Partly cloudy", cloudy: "Cloudy", fog: "Fog", drizzle: "Drizzle", rain: "Rain", heavy: "Heavy rain", snow: "Snow", storm: "Storm" };
  // The dock's six skies, each standing for its kind.
  const SKIES = { clear: ["clear"], partly: ["partly", "cloudy"], fog: ["fog"], rain: ["rain", "drizzle", "heavy"], snow: ["snow"], storm: ["storm"] };
  const LANGUAGES = ["en", "bg", "cs", "da", "de", "el", "es", "et", "fi", "fr", "hr", "hu", "it", "lt", "lv", "nb", "nl", "pl", "pt", "ro", "sk", "sl", "sv"];
  const LOOK = {
    solar: { name: "Solar", color: "#d6a62c" }, home: { name: "Home" }, grid: { name: "Grid", color: "#cfd3d6" },
    battery1: { name: "Battery 1", color: "#4dbd80", face: "#eeeeee" }, battery2: { name: "Battery 2", color: "#4aa5f2", face: "#4b4e54" },
    ev: { name: "EV", color: "#9b7bea" }, car: "suv", car_color: "#b9bec4", car_finish: "metallic",
  };

  const state = {
    scene: "", place: "london", latitude: 51.5072, longitude: -0.1276, zone: "Europe/London",
    date: "2026-06-21", minute: 840, sky: [[0, "clear"]], temp: [14, 25], charge: null, wind: 0,
    solar: true, battery2: true, separate: false, ev: false, garage: "closed", lights: "on", offgrid: false,
    look: clone(LOOK), theme: "", effects: "auto", language: "en", view: "page",
    hand: null, derive: "grid",  // the readings set by hand (kW and %), and the one worked out from the rest
  };
  // Only a visitor who changed something finds it again; anyone else sees the scenes play.
  let mine = false;
  try {
    const saved = JSON.parse(localStorage.getItem(STORE) || "null");
    if (saved?.look && Array.isArray(saved.sky)) {
      for (const k of Object.keys(state)) if (k in saved && k !== "look") state[k] = saved[k];
      for (const k of Object.keys(LOOK)) {
        if (typeof LOOK[k] === "object") Object.assign(state.look[k], saved.look[k]);
        else if (typeof saved.look[k] === "string") state.look[k] = saved.look[k];
      }
      mine = true;
    }
  } catch { /* a private window: start fresh */ }
  let saving = 0;
  function save() {
    if (!mine) return;
    clearTimeout(saving);
    saving = setTimeout(() => { try { localStorage.setItem(STORE, JSON.stringify(state)); } catch { /* not kept, still works */ } }, 300);
  }

  // ---------- the moment: hours at the place <-> instants, daylight saving included ----------
  const formats = new Map();
  function parts(zone, ms) {
    let f = formats.get(zone);
    if (!f) formats.set(zone, f = new Intl.DateTimeFormat("en-US", { timeZone: zone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }));
    const o = {};
    for (const p of f.formatToParts(new RealDate(ms))) o[p.type] = +p.value;
    return o;
  }
  const ahead = (zone, ms) => {
    const p = parts(zone, ms);
    return RealDate.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(ms / 1000) * 1000;
  };
  const validZone = (zone) => { try { new Intl.DateTimeFormat("en", { timeZone: zone }); return true; } catch { return false; } };
  // The real instant it is `minute` minutes past midnight at the place, and the card's own clock for it (this device's
  // time zone, see demo-hass.js).
  function moment(minute = state.minute) {
    const [y, m, d] = state.date.split("-").map(Number), wall = RealDate.UTC(y, m - 1, d, 0, minute);
    let real = wall;
    for (let i = 0; i < 3; i++) real = wall - ahead(state.zone, real);
    return { real, clock: new RealDate(y, m - 1, d, 0, minute).getTime() };
  }
  const hour = () => state.minute / 60;
  const sunUp = (ms) => Math.asin(demo.sunAt(ms / 1000, state.latitude, state.longitude).up) * 180 / Math.PI;  // degrees over the horizon
  // Light by day and dark by night, as a dashboard on automatic would be, unless one of them was chosen.
  const theme = () => state.theme || (sunUp(moment().real) > -3 ? "light" : "dark");
  function setDate(ms) {
    const p = parts(state.zone, ms), two = (n) => String(n).padStart(2, "0");
    state.date = `${p.year}-${two(p.month)}-${two(p.day)}`;
    state.minute = Math.floor((p.hour * 60 + p.minute) / 5) * 5;
  }

  // ---------- the house ----------
  let behind = 0;
  const house = demo.create({
    setting: () => ({ latitude: state.latitude, longitude: state.longitude, behind, sky: state.sky, temp: state.temp, charge: state.charge,
      wind: state.wind, solar: state.solar, battery2: state.battery2, ev: state.ev }),
    byHand: () => {
      if (!state.hand && !state.offgrid) return null;
      const p = power(), w = (kw) => Math.round(kw * 1000);
      return { solar: w(p.solar), home: w(p.home), grid: w(p.grid), b1: w(p.b1), b2: w(p.b2), ev: w(p.ev), soc1: p.soc1, soc2: p.soc2, evsoc: p.evsoc,
        ...Object.fromEntries(extras(p).map((e) => [e.key, e.power])) };
    },
  });
  card.hass = house.hass;

  const tenth = (v) => Math.round(v * 10) / 10 || 0;
  // The readings now, in kW. They always add up, as in a real house: what comes in (solar, the batteries and the car
  // giving out, the grid importing) is what goes out. Set by hand, one is worked out from the rest: the grid, or the
  // home once the grid was moved.
  function power() {
    const r = house.readings(), p = { ...r };
    for (const k of ["solar", "home", "grid", "b1", "b2", "ev", "pool", "ac", "heat"]) p[k] = r[k] / 1000;
    if (state.hand) Object.assign(p, state.hand);
    if (!state.solar) p.solar = 0;
    if (!state.battery2) p.b2 = 0;
    if (!state.ev) p.ev = 0;
    if (state.offgrid) {  // the batteries carry what the sun does not, and take what it has to spare
      p.grid = 0;
      if (state.hand) p.home = Math.max(0, tenth(p.solar + p.b1 + p.b2 - p.ev));
      else {
        p.ev = 0;
        const give = p.home - p.solar, share = state.battery2 ? p.soc1 / Math.max(1, p.soc1 + p.soc2) : 1;
        p.b1 = tenth(give * share); p.b2 = tenth(give - p.b1);
      }
    } else if (state.hand) {
      const net = p.solar + p.b1 + p.b2 - p.ev;
      if (state.derive === "grid") p.grid = tenth(p.home - net);
      else {
        p.home = Math.max(0, tenth(net + p.grid));
        if (net + p.grid < 0) p.grid = tenth(-net);  // more than the home could take: the rest goes out to the street
      }
    }
    return p;
  }
  // The home's other loads: part of its reading, so never more than it.
  function extras(p) {
    const list = house.extras(), sum = list.reduce((a, k) => a + p[k], 0), fit = sum ? Math.min(1, .85 * p.home / sum) : 1;
    return list.map((key) => ({ key, name: demo.EXTRAS[key], entity: demo.SENSORS[key], power: Math.round(tenth(p[key] * fit) * 1000) }));
  }

  // ---------- the card ----------
  // The page view needs the 3D scene, which the card's ⚙ menu can turn off on a device.
  const view = () => narrow.matches ? "phone" : card.devicePrefs?.scene !== "2d" && state.view === "page" ? "page" : "card";
  function cardConfig() {
    const named = (key) => {
      const { name, ...rest } = state.look[key];
      return name === LOOK[key].name && state.language !== "en" ? rest : { name, ...rest };  // else in the card's language
    };
    const { car, car_color, car_finish } = state.look, show = view();
    return demo.withSensors({
      preview: true, scene: "3d", effects: state.effects, theme: theme(), language: state.language,
      fill: show === "page", daily_charts: show !== "card",
      solar: { ...named("solar"), show: state.solar }, home: named("home"), grid: named("grid"),
      battery1: { ...named("battery1"), show: true }, battery2: { ...named("battery2"), show: state.battery2 },
      batteries: { separate: state.separate }, ev: { ...named("ev"), show: state.ev },
      garage: state.garage, lights: state.lights, offgrid: state.offgrid, car, car_color, car_finish,
    }, state.latitude, house.extras());
  }
  let configured = "", skyKey = "", asking = 0;
  function render() {
    const { real, clock } = moment();
    behind = (real - clock) / 1000;
    demo.setNow(clock);
    // Another sky, place or day: the forecast is asked for again, once the slider rests.
    const key = JSON.stringify([state.sky, state.temp, state.wind, state.latitude, state.longitude, state.date, state.solar]);
    if (key !== skyKey) {
      skyKey = key;
      clearTimeout(asking);
      asking = setTimeout(() => {
        card.popup.resetWeather();
        if (card.timeline) card.timeline.forecastAt = 0;
        card.render();
      }, configured ? 160 : 0);
    }
    layout();
    // The day's charts are read again from the house, up to the moment pictured.
    card.timeline?.cache.clear();
    const p = power(), w = (kw) => Math.round(kw * 1000), kind = house.weatherAt(hour());
    card.preview({
      solar: w(p.solar), home: w(p.home), grid: w(p.grid), battery1: { power: w(p.b1), soc: p.soc1 }, battery2: { power: w(p.b2), soc: p.soc2 },
      ev: state.ev ? w(p.ev) : null, evSoc: state.ev ? p.evsoc : null, extras: extras(p), offgrid: state.offgrid,
      weather: kind, temperature: Math.round(house.temperatureAt(hour())), wind: state.wind ? { speed: state.wind / 3.6, from: 270 } : null,
      sky: window.EnergyFlowSky(state.latitude, state.longitude, real), time: clock,
    });
    sync(p, kind);
    save();
    sampleSoon();
  }
  function configure() {
    const config = cardConfig(), key = JSON.stringify(config);
    if (key === configured) return;
    configured = key;
    card.setConfig(config);
  }

  // Where everything stands: the card fills the window between the bar and the dock, or is a card on a page.
  function layout() {
    const show = view(), foot = $("dock").offsetHeight + 2 * parseFloat(getComputedStyle(root).getPropertyValue("--gap"));
    body.dataset.view = show;
    root.style.setProperty("--foot", `${foot}px`);
    const room = !$("panel").hidden && !narrow.matches && innerHeight > 560 ? "calc(var(--side) + var(--gap))" : "0px";
    root.style.setProperty("--room", room);
    card.style.setProperty("--efc-fill-room", room === "0px" ? "0px" : `${$("panel").offsetWidth + 16}px`);
    card.style.setProperty("--efc-fill-foot", show === "page" ? `${foot}px` : "0px");
    configure();
    body.classList.toggle("charts", card.dailyEnabled());
    // A card's charts at full height: the page scrolls, never the charts inside it.
    if (card.timelineHost) card.timelineHost.style.height = show === "page" ? "" : state.ev ? "600px" : "510px";
    card.syncFill();
  }

  // ---------- the page takes its colours from the scene ----------
  let sampler = null, sampleTimer = 0;
  const mix = (px) => [0, 1, 2].map((c) => { let s = 0; for (let i = c; i < px.length; i += 4) s += px[i]; return Math.round(s / (px.length / 4)); });
  const bright = ([r, g, b]) => (.2126 * r + .7152 * g + .0722 * b) / 255;
  let sky = null, far = null, ground = null, across = "", pale = true, tinted = false;
  function sample() {
    const scene = card.view?.scene, W = 16, H = 32;
    if (!scene?.ready || document.hidden) return false;
    sampler ??= Object.assign(document.createElement("canvas"), { width: W, height: H }).getContext("2d", { willReadFrequently: true });
    if (!scene.capture(sampler, W, H)) return false;
    const top = sampler.getImageData(0, 0, W, 2).data, foot = sampler.getImageData(0, H - 2, W, 2).data;
    if (!top[3]) return false;
    sky = mix(top);
    const under = mix(foot);  // drifting clouds alone are no reason to repaint the page
    if (!ground || under.some((c, i) => Math.abs(c - ground[i]) > 3)) ground = under;
    // the bar above the picture on a phone goes on with the sky, brighter towards the sun
    const bands = Array.from({ length: W }, (_, i) => mix(Array.from({ length: 8 }, (_, k) => top[(k < 4 ? 0 : W * 4) + i * 4 + k % 4])));
    across = `linear-gradient(90deg, ${bands.map((c, i) => `rgb(${c.join(" ")}) ${((i + .5) / W * 100).toFixed(1)}%`).join(", ")})`;
    bands.sort((a, b) => bright(a) - bright(b));
    far = bands[0];
    pale = bright(bands[W / 4]) > .55;  // the words over it stand clear of the sun
    paint();
    return true;
  }
  const grounds = [body, document.querySelector(".stage"), $("dock")], bar = document.querySelector(".top");  // who wears them (lab.css)
  function paint() {
    const light = !!card.light, tone = light ? "light" : "dark";
    // from light to dark or back, what was read off the scene no longer goes with it
    if (root.dataset.tone !== tone) { sky = ground = null; for (const el of [...grounds, bar]) for (const k of ["--ground", "--sky", "--sky-top"]) el.style.removeProperty(k); }
    root.dataset.tone = tone;
    root.dataset.sky = view() === "card" || !sky ? tone : pale ? "light" : "dark";
    // the ground's own colour, as light or as dark as the words on it need
    const colour = (c) => `rgb(${c.join(" ")})`, at = ground && bright(ground);
    const floor = ground && (light && at < .76 ? ground.map((c) => Math.round(c + (255 - c) * (.76 - at) / (1 - at))) : !light && at > .3 ? ground.map((c) => Math.round(c * .3 / at)) : ground);
    if (floor) for (const el of grounds) el.style.setProperty("--ground", colour(floor));
    if (sky) { bar.style.setProperty("--sky", across); bar.style.setProperty("--sky-top", colour(far)); }
    // on a phone the card has no edge: it stands on the page's ground
    if (view() === "phone" && floor) {
      tinted = true;
      card.picture.style.background = colour(floor);
      card.style.setProperty("--efc-background", colour(floor));
    } else if (tinted) { tinted = false; card.light = null; card.applyTheme(); }
    const old = document.querySelector("meta[name=theme-color]"), theme = view() === "card" || !sky ? (light ? "#eceef1" : "#111214") : colour(sky);
    if (old.content !== theme) { const meta = old.cloneNode(); meta.content = theme; old.replaceWith(meta); }  // iOS misses a change in place
  }
  // A frame is asked for and comes a moment later, so each look takes two tries; quick after a change, then now and then.
  let looks = [];
  function sampleSoon() {
    paint();
    const at = performance.now();
    looks = [150, 600, 1400, 2600].map((d) => at + d);
    if (!sampleTimer) look();
  }
  function look() {
    const at = performance.now(), due = !looks.length || at >= looks[0];
    const done = due && sample();
    if (done) while (looks.length && looks[0] <= performance.now()) looks.shift();
    sampleTimer = setTimeout(look, done && !looks.length ? 5000 : 120);
  }

  // ---------- playing ----------
  const play = { on: false };
  function setScene(key) {
    const s = SCENES.find((x) => x.key === key) || SCENES[0];
    Object.assign(state, { scene: s.key, place: "london", latitude: 51.5072, longitude: -0.1276, zone: "Europe/London",
      date: `2026-${String(s.month).padStart(2, "0")}-${String(s.day).padStart(2, "0")}`, minute: s.clock[0] * 60 + s.clock[1],
      sky: s.sky, temp: s.temp, charge: s.charge, wind: s.wind, solar: true, battery2: s.battery2, ev: s.ev, garage: s.garage,
      lights: "on", offgrid: false, hand: null });
    showPlace();
    buildParts();
    render();
  }
  function setPlay(on) {
    play.on = on;
    $("dock").classList.toggle("playing", on);
    $("play").setAttribute("aria-pressed", on);
    $("play").setAttribute("aria-label", on ? "Pause" : "Play the scenes");
    $("play").title = on ? "Pause" : "Play the scenes";
  }
  // Someone took hold of the demo: it stops, and from here what is shown is theirs.
  let told = false;
  function take() {
    if (play.on) setPlay(false);
    mine = true;
    if (told) return;
    told = true;
    toast("Tap a reading for its history, or the sky, the garage or the window.");
  }
  let toasting = 0;
  function toast(text) {
    clearTimeout(toasting);
    $("toast").textContent = text;
    $("toast").hidden = false;
    toasting = setTimeout(() => { $("toast").hidden = true; }, 6000);
  }
  for (const s of SCENES) {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.key = s.key;
    b.title = s.note;
    b.innerHTML = `<span class="long">${s.title}</span><span class="short">${{ summer: "Summer", snow: "Snow", rain: "Rain" }[s.key]}</span>`;
    b.onclick = () => { setPlay(false); setScene(s.key); };
    // the line under the scene's name is its clock
    b.addEventListener("animationend", () => { if (play.on) setScene(SCENES[(SCENES.indexOf(s) + 1) % SCENES.length].key); });
    $("scenes").append(b);
  }
  $("play").onclick = () => {
    const on = !play.on;
    setPlay(on);
    if (on) setScene(state.scene || SCENES[0].key);
  };
  // It waits while the scene loads or is out of sight, and while someone looks into a chart.
  let seen = true;
  new IntersectionObserver((records) => { seen = records.at(-1).intersectionRatio > .3; }, { threshold: [0, .3, .6] }).observe($("top"));
  setInterval(() => {
    const t = card.timeline;
    $("dock").classList.toggle("held", !seen || !!card.view?.loader || !!card.popup?.shown || !!card.menuOpen || !!card.batteryList?.open || !!(t?.active || t?.drag || t?.moving || t?.offset || t?.inspect != null));
  }, 300);

  // ---------- the dock ----------
  const button = (box, key, label, press, html) => {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.key = key;
    if (html) { b.className = "icon"; b.innerHTML = html; b.title = label; b.setAttribute("aria-label", label); } else b.textContent = label;
    b.onclick = press;
    box.append(b);
    return b;
  };
  const press = (box, key) => { for (const b of box.children) b.setAttribute("aria-pressed", b.dataset.key === key); };
  let frame = 0;
  const soon = () => { frame ||= requestAnimationFrame(() => { frame = 0; render(); }); };  // sliders: once a frame

  $("minute").addEventListener("input", () => {
    take();
    state.minute = +$("minute").value;
    state.hand = null;  // the readings follow the day again
    if (card.timeline?.offset) card.timeline.offset = 0;
    soon();
  });
  function setWeather(kind) {
    take();
    // The temperature follows where it would make no sense: snow does not lie above 0 °C, rain freezes.
    const now = house.temperatureAt(hour()), to = kind === "snow" && now > 0 ? -2 : ["drizzle", "rain", "heavy", "storm"].includes(kind) && now < 2 ? 8 : now;
    state.sky = [[0, kind]];
    state.temp = state.temp.map((t) => t + to - now);
    render();
  }
  for (const key of Object.keys(SKIES)) button($("skies"), key, WEATHER[key], () => setWeather(key), `<svg><use href="#i-${key}"/></svg>`);
  for (const [key, label] of Object.entries(WEATHER)) button($("weather"), key, label, () => setWeather(key));
  for (const b of $("views").children) {
    b.dataset.key = b.dataset.view;
    b.removeAttribute("data-view");
    b.onclick = () => {
      state.view = b.dataset.key;
      // the card's ⚙ menu may have the 3D scene off on this device: the page needs it
      if (state.view === "page" && card.effectiveScene() !== "3d") devicePref("scene");
      render();
    };
  }
  function devicePref(name) {
    try {
      const prefs = JSON.parse(localStorage.getItem(PREFS) || "{}");
      delete prefs[name];
      localStorage.setItem(PREFS, JSON.stringify(prefs));
    } catch { /* nothing kept */ }
    window.dispatchEvent(new Event(PREFS));  // the card reads them again
  }
  window.addEventListener(PREFS, () => requestAnimationFrame(render));

  // ---------- customise ----------
  const TABS = ["scene", "energy", "look"];
  function tab(name) {
    for (const t of TABS) {
      $(`tab-${t}`).setAttribute("aria-selected", t === name);
      $(`tab-${t}`).tabIndex = t === name ? 0 : -1;
      $(`pane-${t}`).hidden = t !== name;
    }
  }
  for (const [i, t] of TABS.entries()) {
    $(`tab-${t}`).onclick = () => tab(t);
    $(`tab-${t}`).onkeydown = (e) => {
      const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (step) { const next = TABS[(i + step + 3) % 3]; tab(next); $(`tab-${next}`).focus(); }
    };
  }
  function openPanel(open) {
    if (open === !$("panel").hidden) return;
    $("panel").hidden = !open;
    body.classList.toggle("open", open);
    $("customise").setAttribute("aria-expanded", open);
    if (open) {
      setPlay(false);
      // on a phone the readings stay in sight above the sheet
      if (narrow.matches) {
        const box = card.getBoundingClientRect(), readings = box.top + scrollY + box.width * 1408 / 1170 * .9;
        window.scrollTo({ top: Math.max(0, Math.min(box.top + scrollY, readings - innerHeight * .46)), behavior: calm.matches ? "auto" : "smooth" });
      }
      $("close").focus({ preventScroll: true });
    } else $("customise").focus({ preventScroll: true });
    render();
  }
  $("customise").onclick = () => openPanel($("panel").hidden);
  $("close").onclick = () => openPanel(false);
  $("panel").addEventListener("keydown", (e) => { if (e.key === "Escape") openPanel(false); });
  document.querySelector(".top nav [href='#install']").addEventListener("click", () => openPanel(false));

  // place, date, temperature, wind
  for (const [key, label] of PLACES) $("place").add(new Option(label, key));
  $("place").add(new Option("My location", "here"));
  $("place").add(new Option("Another place…", "custom"));
  for (const zone of ["UTC", ...(Intl.supportedValuesOf?.("timeZone") ?? [])]) $("zones").append(new Option(zone));
  function showPlace() {
    $("place").value = state.place;
    $("custom-place").hidden = state.place !== "custom";
    for (const k of ["latitude", "longitude", "zone"]) $(k).value = state[k];
  }
  $("place").addEventListener("change", () => {
    take();
    state.place = $("place").value;
    const place = PLACES.find(([key]) => key === state.place);
    if (place) [, , state.latitude, state.longitude, state.zone] = place;
    if (state.place === "here") {
      navigator.geolocation?.getCurrentPosition(({ coords }) => {
        state.latitude = +coords.latitude.toFixed(2);
        state.longitude = +coords.longitude.toFixed(2);
        state.zone = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
        showPlace();
        render();
      }, () => { state.place = "custom"; showPlace(); toast("Your location was not shared. Set it here instead."); });
    }
    showPlace();
    render();
  });
  for (const [id, limit] of [["latitude", 90], ["longitude", 180]]) {
    $(id).addEventListener("change", () => {
      const v = parseFloat($(id).value);
      if (Math.abs(v) <= limit) { state[id] = v; render(); } else showPlace();
    });
  }
  $("zone").addEventListener("change", () => { const z = $("zone").value.trim(); if (z && validZone(z)) { state.zone = z; render(); } else showPlace(); });
  $("date").addEventListener("change", () => { if ($("date").value) { take(); state.date = $("date").value; state.charge = null; render(); } });
  $("now").onclick = () => { take(); setDate(RealDate.now()); state.charge = null; state.hand = null; render(); };
  $("temperature").addEventListener("input", () => {
    take();
    const by = +$("temperature").value - Math.round(house.temperatureAt(hour()));
    state.temp = state.temp.map((t) => t + by);
    soon();
  });
  $("wind").addEventListener("input", () => { take(); state.wind = +$("wind").value; soon(); });

  // ---------- energy ----------
  // Each a moment that makes sense: [label, hour, readings in kW, more]. Without readings the house runs as it would.
  const CASES = [
    ["Sun runs the home", 11, { solar: 2.2, home: 2.2, b1: 0, b2: 0 }],
    ["Sun fills the batteries", 12, { solar: 4.8, home: 1.2, b1: -1.8, b2: -1.8, soc1: 46, soc2: 52 }],
    ["Exporting to the grid", 14, { solar: 5, home: 1.1, b1: 0, b2: 0, soc1: 100, soc2: 100 }],
    ["Batteries at night", 21, { solar: 0, home: 1.8, b1: 1, b2: .8, soc1: 68, soc2: 61 }],
    ["Cheap night power", 2, { solar: 0, home: .4, b1: -3, b2: -3, soc1: 42, soc2: 38 }],
    ["Grid only", 22, { solar: 0, home: 1.6, b1: 0, b2: 0, soc1: 10, soc2: 10 }],
    ["Power cut", 19.5, { solar: 0, home: 1.4, b1: .8, b2: .6, soc1: 74, soc2: 69 }, { offgrid: true }],
    ["Car charging", 1, { solar: 0, home: .4, b1: 0, b2: 0, ev: 7, evsoc: 48, soc1: 90, soc2: 90 }, { ev: true, garage: "open" }],
    ["Car runs the home", 20, { solar: 0, home: 1.9, b1: 0, b2: 0, ev: -1.9, evsoc: 71, soc1: 12, soc2: 12 }, { ev: true, garage: "open" }],
  ];
  for (const [label, at, hand, more] of CASES) {
    button($("cases"), label, label, () => {
      take();
      Object.assign(state, { minute: at * 60, offgrid: false, solar: true, battery2: true, derive: "grid" }, more);
      // this much sun wants a summer's day (where it is one) and no clouds
      if (hand.solar > 1) { state.date = state.date.slice(0, 5) + (state.latitude < 0 ? "12-21" : "06-21"); state.sky = [[0, "clear"]]; state.temp = [14, 25]; }
      state.hand = { ev: 0, evsoc: 62, soc1: 64, soc2: 48, ...hand };
      buildParts();
      render();
    });
  }
  $("follow").onclick = () => { state.hand = null; render(); };

  const ROWS = [
    { key: "solar", on: "solar", power: ["solar", 0, 6] },
    { key: "home", power: ["home", 0, 12], toggle: ["lights", "Lights", "on", "off"] },
    { key: "battery1", power: ["b1", -5, 5], charge: "soc1" },
    { key: "battery2", on: "battery2", power: ["b2", -5, 5], charge: "soc2", toggle: ["separate", "Separate from Battery 1", true, false], below: true },
    { key: "grid", power: ["grid", -15, 20], toggle: ["offgrid", "Power cut", true, false] },
    { key: "ev", on: "ev", power: ["ev", -3, 7], charge: "evsoc", toggle: ["garage", "Garage open", "open", "closed"] },
  ];
  const sliders = {};
  const range = (min, max, step, label, input) => {
    const el = Object.assign(document.createElement("input"), { type: "range", min, max, step });
    el.setAttribute("aria-label", label);
    el.addEventListener("input", input);
    return el;
  };
  function byHand(key, value) {
    take();
    if (!state.hand) {  // from the readings as they stand
      const p = power();
      state.hand = Object.fromEntries(["solar", "home", "grid", "b1", "b2", "ev", "soc1", "soc2", "evsoc"].map((k) => [k, p[k]]));
    }
    // The reading moved stays as set: the grid makes up the difference; once the grid is moved, the home does.
    if (!key.includes("soc")) state.derive = key === "grid" ? "home" : "grid";
    else Object.assign(state.hand, { home: power().home, grid: power().grid });
    state.hand[key] = value;
    soon();
  }
  function buildParts() {
    const box = $("parts");
    box.replaceChildren();
    for (const k of Object.keys(sliders)) delete sliders[k];
    for (const row of ROWS) {
      const { name } = state.look[row.key], on = !row.on || state[row.on], el = document.createElement("div"), head = document.createElement("div"), below = new DocumentFragment();
      el.className = "part";
      head.className = "part-head";
      if (row.on) {
        const s = Object.assign(document.createElement("input"), { type: "checkbox", className: "switch", checked: on });
        s.setAttribute("role", "switch");
        s.setAttribute("aria-label", `Show ${name}`);
        s.onchange = () => {
          take();
          state[row.on] = s.checked;
          if (row.key === "ev" && s.checked) state.garage = "open";
          buildParts();
          render();
          box.querySelector(`[aria-label="Show ${CSS.escape(name)}"]`)?.focus();
        };
        head.append(s);
      }
      head.append(Object.assign(document.createElement("b"), { textContent: name }));
      const values = Object.assign(document.createElement("span"), { className: "values" });
      if (on) head.append(values);
      if (row.toggle && on) {
        const [key, label, yes, no] = row.toggle, t = Object.assign(document.createElement("label"), { className: "toggle", textContent: label });
        const s = Object.assign(document.createElement("input"), { type: "checkbox", className: "switch", checked: state[key] === yes });
        s.setAttribute("role", "switch");
        s.onchange = () => { take(); state[key] = s.checked ? yes : no; buildParts(); render(); };
        t.append(s);
        (row.below ? below : head).append(t);
      }
      el.append(head);
      if (on) {
        const [key, min, max] = row.power, input = range(min, max, .1, `${name} power`, () => byHand(key, +input.value));
        input.disabled = state.offgrid && (key === "grid" || key === "home");
        sliders[key] = { input, values };
        el.append(input);
        if (row.charge) {
          const sub = Object.assign(document.createElement("label"), { className: "sub", textContent: "Charge" });
          const level = range(0, 100, 1, `${name} charge`, () => byHand(row.charge, +level.value));
          sliders[row.charge] = { input: level };
          sub.append(level);
          el.append(sub);
        }
        el.append(below);
      }
      box.append(el);
    }
  }
  // A slider's line runs from zero to the reading.
  function fill(input) {
    const at = (v) => clamp((v - input.min) / (input.max - input.min), 0, 1) * 100, zero = clamp(0, +input.min, +input.max), v = +input.value;
    input.style.setProperty("--a", `${at(Math.min(zero, v))}%`);
    input.style.setProperty("--b", `${at(Math.max(zero, v))}%`);
  }
  const moving = { b1: ["charging", "discharging"], b2: ["charging", "discharging"], ev: ["giving", "charging"], grid: ["export", "import"] };

  // ---------- look ----------
  const colour = (value, label, set) => {
    const c = Object.assign(document.createElement("input"), { type: "color", value, title: label });
    c.setAttribute("aria-label", label);
    c.addEventListener("input", () => { take(); set(c.value); soon(); });
    return c;
  };
  function buildLook() {
    $("names").replaceChildren(...["solar", "home", "battery1", "battery2", "grid", "ev"].map((key) => {
      const part = state.look[key], row = document.createElement("div");
      const name = Object.assign(document.createElement("input"), { type: "text", value: part.name, maxLength: 24, spellcheck: false });
      name.setAttribute("aria-label", `Name of ${LOOK[key].name}`);
      name.addEventListener("input", () => { take(); part.name = name.value; soon(); });
      name.addEventListener("change", () => { if (!name.value.trim()) { name.value = part.name = LOOK[key].name; render(); } buildParts(); sync(power()); });
      row.append(name);
      if (part.color) row.append(colour(part.color, `${LOOK[key].name}: flow`, (v) => { part.color = v; }));
      if (part.face) row.append(colour(part.face, `${LOOK[key].name}: glass`, (v) => {
        part.face = v;
        if (key === "battery2" && !state.separate) { state.separate = state.battery2 = true; buildParts(); }  // seen only beside the first
      }));
      return row;
    }));
    const choice = (label, chosen, options) => {
      const select = document.createElement("select");
      select.setAttribute("aria-label", label);
      for (const [value, name] of options) select.add(new Option(name, value));
      select.value = chosen;
      return select;
    };
    const body = choice("Car", state.look.car, [["suv", "SUV"], ["sedan", "Saloon"], ["executive", "Executive saloon (3D)"], ["hatchback", "Hatchback (3D)"], ["mpv", "MPV / people carrier (3D)"]]);
    const paint = choice("Paint type", state.look.car_finish, [["solid", "Solid"], ["metallic", "Metallic"], ["satin", "Satin"]]);
    // a car is seen with its garage open
    const show = () => { take(); state.ev = true; state.garage = "open"; buildParts(); };
    body.onchange = () => { show(); state.look.car = body.value; render(); };
    paint.onchange = () => { show(); state.look.car_finish = paint.value; render(); };
    $("car").replaceChildren(body, colour(state.look.car_color, "Paint", (v) => { if (!state.ev || state.garage !== "open") show(); state.look.car_color = v; }), paint);
  }
  for (const [key, label] of [["auto", "Auto"], ["light", "Light"], ["dark", "Dark"]]) button($("theme"), key, label, () => { take(); devicePref("theme"); state.theme = key === "auto" ? "" : key; render(); });
  for (const [key, label] of [["auto", "Auto"], ["high", "High"], ["medium", "Medium"], ["low", "Low"]]) button($("effects"), key, label, () => { mine = true; devicePref("effects"); state.effects = key; render(); });
  for (const code of LANGUAGES) {
    const name = new Intl.DisplayNames(code, { type: "language" }).of(code);
    $("language").add(new Option(name[0].toLocaleUpperCase(code) + name.slice(1), code));
  }
  $("language").onchange = () => { take(); state.language = $("language").value; render(); };
  function orbit() {
    const turn = +$("turn").value, tilt = +$("tilt").value;
    for (const id of ["turn", "tilt"]) { $(`${id}-out`).textContent = `${$(id).value}°`; fill($(id)); }
    card.view?.orbit?.(turn || tilt ? turn : null, tilt);
  }
  for (const id of ["turn", "tilt"]) $(id).addEventListener("input", () => { setPlay(false); orbit(); });

  $("reset").onclick = () => {
    clearTimeout(saving);
    try { localStorage.removeItem(STORE); localStorage.removeItem(PREFS); } catch { /* nothing kept */ }
    document.cookie = "energy_flow_card_prefs=; max-age=0; path=/";
    location.reload();
  };

  // a tap on the shutter or the window in the picture
  card.addEventListener("energy-flow-toggle", ({ detail: { part, on } }) => {
    take();
    if (part === "garage") state.garage = on ? "open" : "closed"; else state.lights = on ? "on" : "off";
    buildParts();
    render();
  });

  // ---------- everything on the page as it stands ----------
  let dayKey = "";
  function sync(p, kind = house.weatherAt(hour())) {
    for (const b of $("scenes").children) b.setAttribute("aria-pressed", b.dataset.key === state.scene);
    const minute = $("minute"), at = moment();
    minute.value = state.minute;
    const label = new Intl.DateTimeFormat("en-GB", { hour: "numeric", minute: "2-digit", hour12: card.popup.hour12(), timeZone: "UTC" })
      .format(state.minute * 60000).replace(/ ?([ap]m)/i, (_, half) => ` ${half.toUpperCase()}`);
    $("clock").textContent = label;
    minute.setAttribute("aria-valuetext", label);
    minute.classList.toggle("night", sunUp(at.real) < -1);
    const key = [state.date, state.latitude, state.longitude, state.zone].join();
    if (key !== dayKey) {
      dayKey = key;
      const start = moment(0).real, tone = (h) => h > 12 ? "#7dbdf2" : h > 4 ? "#a9d0ee" : h > -.5 ? "#f7c37b" : h > -5 ? "#c9809a" : h > -11 ? "#4b4a7c" : "#1d2543";
      minute.style.setProperty("--day", `linear-gradient(90deg, ${Array.from({ length: 73 }, (_, i) => `${tone(sunUp(start + i * 1200000))} ${(i / .72).toFixed(1)}%`).join(", ")})`);
    }
    press($("skies"), Object.keys(SKIES).find((k) => SKIES[k].includes(kind)));
    press($("weather"), kind);
    press($("views"), view() === "phone" ? state.view : view());
    press($("theme"), card.devicePrefs?.theme || state.theme || "auto");
    press($("effects"), card.effectiveEffectsMode());
    body.classList.toggle("clear-sky", !card.effectiveWeatherEnabled());
    $("date").value = state.date;
    const degrees = Math.round(house.temperatureAt(hour()));
    $("temperature").value = degrees;
    $("temperature-out").textContent = `${degrees} °C`.replace("-", "−");
    $("wind").value = state.wind;
    $("wind-out").textContent = state.wind ? `${state.wind} km/h` : "Calm";
    for (const id of ["temperature", "wind"]) fill($(id));
    $("language").value = state.language;
    $("follow").hidden = !state.hand;
    $("follow-note").textContent = state.hand ? "Set by hand. The rest adds up around it." : "The readings follow the time of day. Move any of them to set it by hand.";
    for (const [k, { input, values }] of Object.entries(sliders)) {
      input.value = p[k];
      fill(input);
      if (!values) continue;
      const v = p[k], way = moving[k] && v ? ` ${moving[k][+(v > 0)]}` : "", soc = { b1: "soc1", b2: "soc2", ev: "evsoc" }[k];
      values.textContent = `${Math.abs(v).toFixed(1)} kW${way}${soc ? ` · ${p[soc]}%` : ""}`;
    }
    $("yaml").textContent = yaml();
  }

  // ---------- Home Assistant YAML ----------
  const q = (s) => (/^[\w .-]+$/.test(s) && !/^(yes|no|true|false|on|off|null)$/i.test(s.trim()) && s.trim() === s && !/^[\d.-]/.test(s) ? s : JSON.stringify(s));
  function yaml() {
    const lines = ["type: custom:energy-flow-card", "scene: 3d", "weather: weather.forecast_home"];
    if (view() !== "card" || card.dailyEnabled()) lines.push("daily_charts: true");
    if (state.theme) lines.push(`theme: ${state.theme}`);
    if (state.effects !== "auto") lines.push(`effects: ${state.effects}`);
    if (state.language !== "en") lines.push(`language: ${state.language}`);
    const part = (key, entities) => {
      lines.push(`${key}:`, ...entities.map(([k, v]) => `  ${k}: ${v}`));
      for (const prop of ["name", "color", "face"]) if (state.look[key][prop] !== LOOK[key][prop]) lines.push(`  ${prop}: ${q(state.look[key][prop])}`);
    };
    if (state.solar) part("solar", [["entity", "sensor.solar_power"]]);
    part("grid", [["entity", "sensor.grid_power          # + import, - export"]]);
    part("home", [["entity", "sensor.home_power"]]);
    part("battery1", [["power", "sensor.battery_1_power      # + discharging, - charging"], ["soc", "sensor.battery_1_level"], ["capacity", "13.5 kWh"]]);
    if (state.battery2) {
      part("battery2", [["power", "sensor.battery_2_power"], ["soc", "sensor.battery_2_level"], ["capacity", "10 kWh"]]);
      if (state.separate) lines.push("batteries:", "  separate: true");
    } else lines.push("battery2: false");
    if (state.ev) {
      part("ev", [["entity", "sensor.ev_charger_power"], ["soc", "sensor.ev_battery_level"]]);
      if (state.look.car !== LOOK.car) lines.push(`car: ${state.look.car}`);
      if (state.look.car_color !== LOOK.car_color) lines.push(`car_color: ${q(state.look.car_color)}`);
      if (state.look.car_finish !== LOOK.car_finish) lines.push(`car_finish: ${state.look.car_finish}`);
      lines.push("garage: cover.garage_door    # tap the shutter to open it");
    }
    return lines.join("\n") + "\n";
  }
  for (const b of document.querySelectorAll("[data-copy]")) {
    b.onclick = async () => {
      try {
        await navigator.clipboard.writeText(yaml());
        b.textContent = "Copied";
      } catch {
        getSelection().selectAllChildren($("yaml"));
        b.textContent = "Press Ctrl+C";
      }
      setTimeout(() => { b.textContent = "Copy YAML"; }, 1600);
    };
  }

  // ---------- pinch to zoom: only the picture (a wrapper clips it), never the page ----------
  (() => {
    const frame = document.createElement("div");
    frame.className = "zoom";
    card.before(frame);
    frame.append(card);
    let s = 1, tx = 0, ty = 0;
    const apply = () => {
      const r = frame.getBoundingClientRect(), lx = (s - 1) * r.width / 2, ly = (s - 1) * r.height / 2;  // how far it may travel and still fill the frame
      tx = clamp(tx, -lx, lx);
      ty = clamp(ty, -ly, ly);
      if (s <= 1.001) { s = 1; tx = ty = 0; }
      card.style.transform = s === 1 ? "" : `translate(${tx}px, ${ty}px) scale(${s})`;
      frame.classList.toggle("zoomed", s > 1);
    };
    // to scale `next`, keeping the picture's point under (cx, cy) where it is
    const zoomAt = (next, cx, cy) => {
      next = clamp(next, 1, 5);
      const r = frame.getBoundingClientRect(), fx = cx - (r.left + r.width / 2), fy = cy - (r.top + r.height / 2);
      tx = fx - (fx - tx) * next / s;
      ty = fy - (fy - ty) * next / s;
      s = next;
      apply();
    };
    frame.addEventListener("wheel", (e) => {  // a trackpad's pinch, or ctrl + wheel
      if (!e.ctrlKey) return;
      e.preventDefault();
      zoomAt(s * Math.exp(-e.deltaY * (e.deltaMode ? .05 : .01)), e.clientX, e.clientY);
    }, { passive: false });
    const pointers = new Map();
    let last = null;
    const pinch = () => { const [a, b] = [...pointers.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; };
    frame.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "mouse" && s === 1) return;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 2) last = pinch();
    });
    frame.addEventListener("pointermove", (e) => {
      const p = pointers.get(e.pointerId);
      if (!p) return;
      const dx = e.clientX - p.x, dy = e.clientY - p.y;
      p.x = e.clientX; p.y = e.clientY;
      if (pointers.size === 2) {
        const now = pinch();
        if (last?.d) { tx += now.x - last.x; ty += now.y - last.y; zoomAt(s * now.d / last.d, now.x, now.y); }
        last = now;
      } else if (pointers.size === 1 && s > 1) { tx += dx; ty += dy; apply(); }
    });
    const lift = (e) => { pointers.delete(e.pointerId); last = pointers.size === 2 ? pinch() : null; };
    frame.addEventListener("pointerup", lift);
    frame.addEventListener("pointercancel", lift);
    // Safari on iOS reports pinches as gestures and would zoom the whole page
    let base = 1;
    frame.addEventListener("gesturestart", (e) => { e.preventDefault(); base = s; });
    frame.addEventListener("gesturechange", (e) => { e.preventDefault(); zoomAt(base * e.scale, e.clientX, e.clientY); });
    frame.addEventListener("gestureend", (e) => e.preventDefault());
    frame.addEventListener("dblclick", () => { if (s > 1) { s = 1; apply(); } });
    window.addEventListener("resize", apply);
  })();

  // ---------- start ----------
  narrow.addEventListener("change", render);
  window.addEventListener("resize", () => { layout(); paint(); });
  matchMedia("(prefers-color-scheme: light)").addEventListener("change", () => requestAnimationFrame(paint));
  tab("scene");
  buildLook();
  orbit();
  setPlay(false);
  if (mine) {
    told = true;
    showPlace();
    buildParts();
    render();
  } else {
    setScene(SCENES[0].key);
    if (!calm.matches) setPlay(true);
  }
})();
