// The Home Assistant card: <energy-flow-card>, a Lovelace custom card. It reads power sensors, a weather entity
// and Home Assistant's location, and draws them with EnergyFlowView. The lab page drives the same element
// through preview(), without Home Assistant.
import { EnergyFlowView, DEFAULTS, WEATHERS, effectsLevel, validColor, christmasSeason, themed } from "./view.js";
import { energySky } from "./sky.js";
import { normalizeSolarArrays } from "./solar.js";
import { EnergyFlowPopup, POPUP_CSS } from "./popup.js";
import { SVG, VERSION, PULSE_PROFILE, PULSE_WORKER } from "./svg.js";

// Home Assistant's weather states -> the picture's weather
const HA_WEATHER = {
  "clear-night": "clear", sunny: "clear", partlycloudy: "partly", cloudy: "cloudy", fog: "fog", hail: "snow",
  lightning: "storm", "lightning-rainy": "storm", pouring: "heavy", rainy: "rain", snowy: "snow",
  "snowy-rainy": "rain", windy: "partly", "windy-variant": "cloudy", exceptional: "cloudy",
};
const PARTS = ["solar", "home", "grid", "battery1", "battery2", "ev"];
const isEntity = (v) => typeof v === "string" && /^[a-z_]+\.[\w-]+$/i.test(v.trim());
// Entity states that count as open (the garage) or on (the lights). A cover still opening is drawn shut: its shutter
// rolls up, and the car's pulses start, once it is all the way open; closing, it comes down at once.
const OPEN = ["open", "on"], ON = ["on", "open"];
const isOffGrid = (value) => ["yes", "on", "true", "1"].includes(String(value).trim().toLowerCase());

// The config as written (YAML or the editor) -> every option filled in. A part given as a plain string is its entity.
// festive: an easter egg, not in the editor or the README. Decorations from 6 December to 6 January, on unless
// festive (or christmas, its name before 0.8) is false.
export function normalizeConfig(config = {}) {
  const tf = String(config.time_format ?? "").trim();
  const out = { title: config.title || "", weather: config.weather || "", temperature: config.temperature || "", latitude: config.latitude, longitude: config.longitude,
    festive: (config.festive ?? config.christmas) !== false, effects: effectsLevel(config.effects),
    // Custom details popup on tap (default on); set popup: false to open Home Assistant's native more-info dialog.
    popup: config.popup !== false,
    // 12-hour or 24-hour clock in popups and charts, or auto (follows Home Assistant / device locale).
    time_format: tf === "12" || tf === "24" ? tf : "auto",
    // auto, high, medium or low — or an entity (input_select / select) whose state chooses the detail level.
    effectsEntity: isEntity(config.effects) ? config.effects.trim() : "",
    // light or dark, or auto: Home Assistant's own dark mode (outside it, the device's). Or an entity (an input_select,
    // select or input_boolean) whose state says which: light, dark or auto (on = dark).
    theme: ["light", "dark"].includes(config.theme) ? config.theme : "auto",
    themeEntity: isEntity(config.theme) ? config.theme.trim() : "",
    // For trying the picture: an entity holding a date and time (input_datetime, or a timestamp sensor) that the sky and
    // the clock follow instead of now.
    timeEntity: isEntity(config.time) ? config.time.trim() : "",
    offgrid: isOffGrid(config.offgrid),
    offgridEntity: isEntity(config.offgrid) ? config.offgrid.trim() : "",
    // The garage and the house lights: on or off, or an entity (a cover, switch or light) that says which and that a
    // tap on the shutter or the window toggles. Without one a tap toggles the picture alone.
    garage: [true, 1, "1", "open", "on"].includes(config.garage) ? "open" : "closed",
    garageEntity: isEntity(config.garage) ? config.garage.trim() : "",
    lights: [false, 0, "0", "off", "closed"].includes(config.lights) ? "off" : "on",
    lightsEntity: isEntity(config.lights) ? config.lights.trim() : "" };
  for (const key of PARTS) {
    let c = config[key];
    if (typeof c === "string") c = { entity: c };
    if (c === false) c = { show: false };
    c = { ...(c || {}) };
    if (key.startsWith("battery") && c.glass && !c.face) c.face = c.glass;  // the battery's glass front
    delete c.glass;
    const part = { ...DEFAULTS[key], ...c };
    for (const k of ["color", "face"]) if (part[k] && !validColor(part[k])) part[k] = DEFAULTS[key][k];
    if (key === "solar") {
      part.arrays = normalizeSolarArrays(c.arrays);
      part.latitude = Number.isFinite(Number(c.latitude)) && c.latitude !== "" && c.latitude !== null ? Number(c.latitude) : undefined;
      part.longitude = Number.isFinite(Number(c.longitude)) && c.longitude !== "" && c.longitude !== null ? Number(c.longitude) : undefined;
    }
    if ("show" in DEFAULTS[key]) {
      // The batteries are on unless switched off; solar shows once it has a sensor or configured arrays.
      const hasEntity = !!(c.entity || c.power || c.soc || c.charge || c.discharge || (key === "solar" && part.arrays?.length));
      part.show = c.show ?? (config.preview || key.startsWith("battery") ? true : hasEntity);
    }
    out[key] = part;
  }
  // Home's other loads, listed above its label: each a sensor (a plain entity id is fine), with an optional name.
  if (!out.battery1.show) out.battery2.show = false;  // battery 2 only alongside battery 1
  out.home.extras = (Array.isArray(out.home.extras) ? out.home.extras : [])
    .map((e) => (typeof e === "string" ? { entity: e } : { ...(e || {}) }))
    .filter((e) => e.entity || e.name);
  out.look = { ...DEFAULTS.look, ...(config.look || {}) };
  for (const k of Object.keys(out.look)) if (!validColor(out.look[k])) out.look[k] = DEFAULTS.look[k];
  return out;
}

const UNIT = { w: 1, kw: 1000, mw: 1e6 };
const RELEASE_AFTER = 10000;  // ms off the page before a card counts as thrown away

export class EnergyFlowCard extends HTMLElement {
  // Standalone dashboards can feed the same renderer directly and retain their own layout and interactions.
  static createView(container) {
    return new EnergyFlowView(container, SVG, PULSE_PROFILE, PULSE_WORKER);
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this.shadowRoot.innerHTML = `
      <style>
        :host { display: block; }
        ha-card, .card { overflow: hidden; contain: layout style; background: var(--efc-background, #17181a); border-radius: var(--ha-card-border-radius, 12px); }
        .card { display: block; }
        .picture { contain: layout style paint; touch-action: manipulation; }
        .title { margin: 0; padding: 14px 16px 0; font: 500 16px/1.3 var(--paper-font-body1_-_font-family, system-ui, sans-serif); color: #f1f1f1; }
        .light .title { color: #1d1e20; }
        /* Not an icon: back to SVG's own defaults, whatever the page around it inherits. */
        .picture svg { display: block; width: 100%; height: auto; fill: #000; stroke: none; stroke-width: 1; stroke-linecap: butt; stroke-linejoin: miter; letter-spacing: normal; }
        ${POPUP_CSS}
      </style>
      <div class="card" part="card"><h2 class="title" hidden></h2><div class="picture"></div></div>`;
    this.picture = this.shadowRoot.querySelector(".picture");
    this.titleEl = this.shadowRoot.querySelector(".title");
    this.view = EnergyFlowCard.createView(this.picture);
    this.popup = new EnergyFlowPopup(this);
    this.view.onVisible = () => { if (this.readingsPending) this.queueReadings(); };
    this.view.part("ef-labels").addEventListener("click", (e) => this.openMoreInfo(e));
    this.view.part("ef-tap-sky")?.addEventListener("click", () => this.openWeather());
    this.view.part("ef-tap-garage").addEventListener("click", () => this.toggle("garage"));
    this.view.part("ef-tap-window").addEventListener("click", () => this.tapWindow());
    this.local = {};
    this.config = normalizeConfig({});
    // auto outside Home Assistant (the lab): the device's light or dark setting
    this.scheme = window.matchMedia?.("(prefers-color-scheme: light)");
    // Listened to only while on the page: a query with a listener is never collected, and would keep every card
    // ever made (the editor makes them anew), picture and all (issue #3).
    this.onScheme = () => { if (this.applyTheme()) this.render(); };
  }

  // Home Assistant wraps cards in <ha-card> for the theme's shadow and radius; outside it we keep our own box.
  connectedCallback() {
    const card = this.shadowRoot.querySelector(".card");
    if (customElements.get("ha-card") && card.tagName !== "HA-CARD") {
      const haCard = document.createElement("ha-card");
      haCard.className = card.className;  // "card", and "light" in light mode
      haCard.append(...card.childNodes);
      card.replaceWith(haCard);
    }
    clearTimeout(this.leaving);
    this.scheme?.addEventListener?.("change", this.onScheme);
    this.applyTheme();  // the device's setting may have changed while the card was off the page
    if (this._hass) this.startClock();
    if (this.view.suspended) this.view.resume();
    // The readings that came in before it was on the page. Inside a fresh <ha-card> the picture is not drawn (no slot
    // yet, so no computed styles) until ha-card has rendered: measured before that, every pulse came out as nothing
    // and the lines never moved (issue #1 again in 0.8.0).
    const haCard = this.shadowRoot.querySelector("ha-card");
    if (haCard?.updateComplete && !haCard.hasUpdated) haCard.updateComplete.then(() => { if (this.isConnected) this.render(); });
    else this.render();
  }

  disconnectedCallback() {
    cancelAnimationFrame(this.readingsFrame);
    this.readingsFrame = 0;
    clearInterval(this.clock);
    this.clock = null;
    this.scheme?.removeEventListener?.("change", this.onScheme);
    this.popup?.close();
    this.view.suspend();
    // Moved on the dashboard or back on a view switch, it carries on as it was. Still off the page after a while, it
    // was thrown away (the editor makes cards anew): its GPU memory goes at once, which older devices need.
    clearTimeout(this.leaving);
    this.leaving = setTimeout(() => { if (!this.isConnected) this.view.release(); }, RELEASE_AFTER);
  }

  setConfig(config) {
    if (!config || typeof config !== "object") throw new Error("Invalid configuration");
    this.rawConfig = config;
    this.watchedFor = null;  // the same object may come back changed: its entities are read again
    this.config = normalizeConfig(config);
    this.local = {};  // taps without an entity last until the config changes
    this.titleEl.textContent = this.config.title;
    this.titleEl.hidden = !this.config.title;
    this.light = null;
    this.effectsMode = null;
    this.applyEffects();
    this.applyTheme();
    this.popup?.resetWeather();
    for (const [id, part] of [["ef-solar-label", "solar"], ["ef-home-name", "home"], ["ef-home", "home"],
      ["ef-grid-name", "grid"], ["ef-grid", "grid"], ["ef-ev-label", "ev"], ["ef-b1-label", "battery1"], ["ef-b2-label", "battery2"]]) {
      this.view.part(id).classList.toggle("ef-clickable", this.partClickable(part));
    }
    this.view.part("ef-tap-sky")?.classList.toggle("ef-clickable", !!(this.config.weather || this.config.temperature || this.config.solar.arrays.length));
    this.render();
  }

  // Home Assistant sets hass on every state change in the house, many a second in a big one. The picture is drawn
  // again only when one of the card's own entities (or HA's location and units) changed: drawing on each of them
  // kept older devices busy and the whole dashboard sluggish (issue #3).
  set hass(hass) {
    const old = this._hass;
    this._hass = hass;
    if (!this.clock && this.isConnected) this.startClock();
    const themeChanged = this.applyTheme(), effectsChanged = this.applyEffects();
    if (!themeChanged && !effectsChanged && old && old.config === hass.config && this.watched().every((e) => old.states[e] === hass.states[e])) return;
    this.queueReadings();
  }

  // HA may deliver several readings before the screen paints. Keep the latest state while offscreen, too.
  queueReadings() {
    this.readingsPending = true;
    if (this.readingsFrame || !this.isConnected || this.view.paused || document.hidden) return;
    this.readingsFrame = requestAnimationFrame(() => {
      this.readingsFrame = 0;
      if (this.readingsPending && !this.view.paused && !document.hidden) this.render();
    });
  }

  // Every entity in the config, as written: the parts' sensors, extras, weather, temperature, garage and lights.
  watched() {
    if (this.watchedFor === this.rawConfig) return this.watchedList;
    const found = new Set();
    const walk = (v) => {
      if (isEntity(v)) found.add(v.trim());
      else if (Array.isArray(v)) v.forEach(walk);
      else if (v && typeof v === "object") Object.values(v).forEach(walk);
    };
    walk(this.rawConfig);
    this.watchedFor = this.rawConfig;
    return (this.watchedList = [...found]);
  }

  get hass() { return this._hass; }

  // Light or dark, from the config or (auto) Home Assistant's dark mode. The picture is configured again only when it
  // changes; true when it did.
  applyTheme() {
    let theme = this.config.theme;
    const chosen = this.config.themeEntity && this._hass?.states[this.config.themeEntity]?.state;
    if (chosen) theme = chosen === "on" ? "dark" : chosen === "off" ? "light" : ["light", "dark"].includes(String(chosen).toLowerCase()) ? String(chosen).toLowerCase() : "auto";
    const dark = this._hass?.themes?.darkMode;
    const light = theme === "auto" ? (typeof dark === "boolean" ? !dark : !!this.scheme?.matches) : theme === "light";
    if (light === this.light) return false;
    this.light = light;
    const cfg = { ...this.config, light, effects: this.effectsMode ?? this.config.effects }, background = themed(cfg, "look", "background");
    this.picture.style.background = background;
    this.shadowRoot.host.style.setProperty("--efc-background", background);
    this.shadowRoot.querySelector(".card").classList.toggle("light", light);
    this.view.configure(cfg);
    return true;
  }

  // Detail level, from the config or an entity (input_select / select). Applied only when it changes; true when it did.
  applyEffects() {
    const chosen = this.config.effectsEntity && this._hass?.states[this.config.effectsEntity]?.state;
    const effects = chosen ? effectsLevel(String(chosen).toLowerCase()) : this.config.effects;
    if (effects === this.effectsMode) return false;
    this.effectsMode = effects;
    if (this.view.cfg) {
      this.view.cfg = { ...this.view.cfg, effects };
      this.view.applyEffects();
    }
    return true;
  }

  // Now, or the moment the `time` entity holds (its own states are local time, as input_datetime's are).
  now() {
    const s = this.config.timeEntity && this._hass?.states[this.config.timeEntity]?.state;
    const t = s ? new Date(/^\d{4}-\d\d-\d\d \d/.test(s) ? s.replace(" ", "T") : s).getTime() : NaN;
    return Number.isFinite(t) ? t : Date.now();
  }

  // The sky moves on even when no sensor changes.
  startClock() {
    clearInterval(this.clock);
    this.clock = setInterval(() => this.queueReadings(), 60000);
  }

  // Garage open, lights on: the entity's state if there is one, else a tap's, else the config's.
  switchedOn(part) {
    const entity = this.config[`${part}Entity`], s = entity && this._hass?.states[entity]?.state;
    if (entity && s !== undefined && !this.previewState) return (part === "garage" ? OPEN : ON).includes(s);
    return this.local[part] ?? (part === "garage" ? this.config.garage === "open" : this.config.lights === "on");
  }

  // A tap on the shutter or the window: the entity toggles in Home Assistant, or the picture alone. The lab hears it
  // as an energy-flow-toggle event.
  toggle(part) {
    const entity = this.config[`${part}Entity`], on = !this.switchedOn(part);
    if (entity && this._hass && !this.previewState) {
      const cover = entity.startsWith("cover.");
      this._hass.callService(cover ? "cover" : "homeassistant", "toggle", { entity_id: entity });
      return;
    }
    this.local[part] = on;
    this.render();
    this.dispatchEvent(new CustomEvent("energy-flow-toggle", { detail: { part, on }, bubbles: true, composed: true }));
  }

  // In the festive season a tap on the window steps through three: all on, the decorations off with the room still lit,
  // everything off. The decorations show only with the lights on, and then light up after sunset by themselves.
  tapWindow() {
    const time = this.previewState?.time ?? this.now();
    if (!this.config.festive || !christmasSeason(time)) { this.toggle("lights"); return; }
    const lights = this.switchedOn("lights"), decorations = this.local.decorations ?? true;
    const next = lights && decorations ? [true, false] : lights ? [false, false] : [true, true];
    this.local.decorations = next[1];
    if (next[0] !== lights) this.toggle("lights");
    else this.render();
  }

  // The lab's way in: readings, weather and sky set by hand instead of read from Home Assistant.
  preview(state) {
    this.previewState = state;
    this.render();
  }

  entityOf(part) {
    const c = this.config[part];
    return c.entity || c.power || c.soc || c.import || c.discharge || "";
  }

  partClickable(part) {
    if (this.entityOf(part)) return true;
    if (part === "solar" && this.config.solar.arrays?.length) return true;
    if (part === "home" && this.config.home.extras?.length) return true;
    return false;
  }

  openWeather() {
    if (!this._hass) return;
    const hasLoc = Number.isFinite(Number(this.config.latitude ?? this._hass.config?.latitude))
      && Number.isFinite(Number(this.config.longitude ?? this._hass.config?.longitude));
    if (!this.config.weather && !this.config.temperature && !this.config.solar.arrays?.length && !hasLoc) return;
    if (this.config.popup) {
      this.popup.show("weather");
      return;
    }
    const entityId = this.config.weather || this.config.temperature;
    if (entityId) this.dispatchEvent(new CustomEvent("hass-more-info", { detail: { entityId }, bubbles: true, composed: true }));
  }

  openMoreInfo(event) {
    if (!this._hass) return;
    const extra = event.target.closest?.("[data-entity]")?.dataset.entity;
    if (extra) {
      if (this.config.popup) this.popup.show("home", { extraEntity: extra });
      else this.dispatchEvent(new CustomEvent("hass-more-info", { detail: { entityId: extra }, bubbles: true, composed: true }));
      return;
    }
    const target = event.target.closest("[id]");
    const map = { "ef-solar": "solar", "ef-solar-name": "solar", "ef-home": "home", "ef-home-name": "home",
      "ef-grid": "grid", "ef-grid-name": "grid", "ef-ev": "ev", "ef-ev-name": "ev" };
    let part = map[target?.id];
    if (!part) part = event.target.closest("#ef-b1-label") ? "battery1" : event.target.closest("#ef-b2-label") ? "battery2" : "";
    if (!part || !this.partClickable(part)) return;
    if (this.config.popup) {
      this.popup.show(part);
      return;
    }
    const entityId = this.entityOf(part);
    if (!entityId) return;
    this.dispatchEvent(new CustomEvent("hass-more-info", { detail: { entityId }, bubbles: true, composed: true }));
  }

  number(entityId) {
    const s = entityId && this._hass?.states[entityId];
    if (!s) return null;
    const v = parseFloat(s.state);
    return Number.isFinite(v) ? v : null;
  }

  watts(entityId) {
    const v = this.number(entityId);
    if (v === null) return null;
    const unit = String(this._hass.states[entityId].attributes?.unit_of_measurement || "W").toLowerCase();
    return v * (UNIT[unit] ?? 1);
  }

  gridVolts(entityId) {
    const sensor = this._hass?.states[entityId];
    if (!sensor || !String(sensor.state ?? "").trim()) return null;
    const value = Number(sensor.state);
    const scale = { V: 1, mV: 0.001, kV: 1000 }[sensor.attributes?.unit_of_measurement ?? "V"];
    return Number.isFinite(value) && scale ? value * scale : null;
  }

  // One signed reading from either a signed sensor or a pair of always-positive ones.
  signed(c, single, plus, minus) {
    let v;
    if (c[single]) v = this.watts(c[single]);
    else if (c[plus] || c[minus]) {
      const p = this.watts(c[plus]), m = this.watts(c[minus]);
      v = p === null && m === null ? null : (p || 0) - (m || 0);
    } else return null;
    return v !== null && c.invert ? -v : v;
  }

  skyAt(latitude, longitude, time) {
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
    // The wall clock advances the sky once per minute. An explicit time entity can also specify seconds.
    const instant = this.config.timeEntity ? time : Math.floor(time / 60000) * 60000;
    const cached = this.skyCache;
    if (cached?.instant === instant && cached.latitude === latitude && cached.longitude === longitude) return cached.sky;
    const sky = energySky(latitude, longitude, instant);
    this.skyCache = { instant, latitude, longitude, sky };
    return sky;
  }

  readHass() {
    const hass = this._hass, cfg = this.config;
    const weatherState = cfg.weather && hass.states[cfg.weather]?.state;
    const latitude = Number(cfg.latitude ?? hass.config?.latitude), longitude = Number(cfg.longitude ?? hass.config?.longitude);
    const time = this.now();
    const solar = this.signed(cfg.solar, "entity");
    return {
      solar: solar === null ? null : Math.abs(solar),
      home: this.signed(cfg.home, "entity"),
      extras: cfg.home.extras.map((e) => ({ name: e.name || hass.states[e.entity]?.attributes?.friendly_name || e.entity,
        power: this.signed(e, "entity"), entity: e.entity })),
      grid: this.signed(cfg.grid, "entity", "import", "export"),
      gridVoltage: this.gridVolts(cfg.grid.voltage),
      offgrid: cfg.offgridEntity ? isOffGrid(hass.states[cfg.offgridEntity]?.state) : cfg.offgrid,
      ev: this.signed(cfg.ev, "entity"),
      evSoc: this.number(cfg.ev.soc),
      battery1: { power: this.signed(cfg.battery1, "power", "discharge", "charge"), soc: this.number(cfg.battery1.soc) },
      battery2: { power: this.signed(cfg.battery2, "power", "discharge", "charge"), soc: this.number(cfg.battery2.soc) },
      weather: HA_WEATHER[weatherState] || (cfg.weather ? "cloudy" : "clear"),
      sky: this.skyAt(latitude, longitude, time),
      temperature: this.celsius(),
      wind: this.wind(),
      time,
    };
  }

  // The weather entity's wind: its speed in m/s and the bearing it blows from (degrees), or null.
  wind() {
    const attrs = this.config.weather && this._hass.states[this.config.weather]?.attributes;
    const speed = parseFloat(attrs?.wind_speed);
    if (!Number.isFinite(speed)) return null;
    const unit = String(attrs.wind_speed_unit || this._hass.config?.unit_system?.wind_speed || "km/h").toLowerCase();
    const ms = unit.includes("m/s") ? speed : unit.includes("mph") ? speed * .44704 : unit.includes("kn") ? speed * .514444
      : unit.includes("ft/s") ? speed * .3048 : speed / 3.6;
    const from = parseFloat(attrs.wind_bearing);
    return { speed: ms, from: Number.isFinite(from) ? from : 270 };
  }

  // A temperature sensor if one is set, else the weather entity's own temperature; °F is converted.
  celsius() {
    const cfg = this.config, hass = this._hass;
    let value, unit;
    if (cfg.temperature) {
      value = this.number(cfg.temperature);
      unit = hass.states[cfg.temperature]?.attributes?.unit_of_measurement;
    } else {
      const attrs = cfg.weather && hass.states[cfg.weather]?.attributes;
      value = attrs ? parseFloat(attrs.temperature) : NaN;
      unit = attrs?.temperature_unit ?? hass.config?.unit_system?.temperature;
    }
    if (!Number.isFinite(value)) return null;
    return /F/i.test(unit || "") ? (value - 32) * 5 / 9 : value;
  }

  render() {
    if (this.view.suspended) return;  // off the page: drawn again when it is back (connectedCallback)
    this.readingsPending = false;
    const state = this.previewState || (this._hass ? this.readHass() : null);
    if (state) this.view.update({ ...state, garage: this.switchedOn("garage"), lights: this.switchedOn("lights"),
      decorations: this.switchedOn("lights") && (this.local.decorations ?? true) });
    if (this.popup?.open) this.popup.refresh();
  }

  getCardSize() { return 7; }

  getGridOptions() { return { columns: 12, min_columns: 6, rows: "auto" }; }

  static getConfigForm() {
    const power = { entity: { domain: "sensor" } };
    const text = { text: {} };
    const color = (name) => ({ name, selector: text });
    return {
      schema: [
        { name: "title", selector: text },
        { name: "weather", selector: { entity: { domain: "weather" } } },
        { name: "temperature", selector: { entity: { domain: "sensor", device_class: "temperature" } } },
        { name: "offgrid", default: "no", selector: { select: { mode: "dropdown", custom_value: true, options: [
          { value: "no", label: "No" }, { value: "yes", label: "Yes" }] } } },
        { name: "garage", selector: { select: { mode: "dropdown", custom_value: true, options: [
          { value: "closed", label: "Off: shutter down" }, { value: "open", label: "On: the car and its wall charger" }] } } },
        { name: "lights", default: "on", selector: { select: { mode: "dropdown", custom_value: true, options: [
          { value: "on", label: "On" }, { value: "off", label: "Off" }] } } },
        { name: "effects", selector: { select: { mode: "dropdown", options: [
          { value: "auto", label: "Auto: asks on devices that struggle" }, { value: "high", label: "High" },
          { value: "medium", label: "Medium" }, { value: "low", label: "Low" }] } } },
        { name: "theme", selector: { select: { mode: "dropdown", options: [
          { value: "auto", label: "Auto: follows Home Assistant" }, { value: "dark", label: "Dark" }, { value: "light", label: "Light" }] } } },
        { name: "popup", default: true, selector: { boolean: {} } },
        { name: "time_format", default: "auto", selector: { select: { mode: "dropdown", options: [
          { value: "auto", label: "Auto: follows Home Assistant" }, { value: "24", label: "24-hour (14:00)" }, { value: "12", label: "12-hour (2:00 PM)" }] } } },
        { type: "expandable", name: "solar", title: "Solar", schema: [
          { name: "entity", selector: power }, { name: "name", selector: text }, color("color"),
          { name: "show", selector: { boolean: {} } },
          { name: "arrays", selector: { object: { multiple: true, label_field: "name", description_field: "size", fields: {
            name: { label: "Name", selector: text },
            size: { label: "Size (kW)", required: true, selector: { number: { min: 0.1, max: 200, step: 0.01, mode: "box" } } },
            tilt: { label: "Tilt (degrees or roof pitch like 4/12)", selector: text },
            azimuth: { label: "Facing (° — 180 south, 225 SW, 270 west)", selector: { number: { min: 0, max: 359, step: 1, mode: "box" } } },
            dc_ac: { label: "DC/AC ratio (panel kW ÷ inverter kW)", selector: { number: { min: 0.1, max: 3, step: 0.05, mode: "box" } } },
            losses: { label: "Losses (%, usually 14)", selector: { number: { min: 0, max: 99, step: 1, mode: "box" } } } } } } }] },
        { type: "expandable", name: "grid", title: "Grid", schema: [
          { name: "entity", selector: power }, { name: "import", selector: power }, { name: "export", selector: power },
          { name: "voltage", selector: { entity: { domain: "sensor", device_class: "voltage" } } },
          { name: "invert", selector: { boolean: {} } }, { name: "name", selector: text }, color("color")] },
        { type: "expandable", name: "home", title: "Home", schema: [
          { name: "entity", selector: power }, { name: "name", selector: text },
          { name: "extras", selector: { object: { multiple: true, label_field: "name", description_field: "entity", fields: {
            name: { label: "Name", selector: text }, entity: { label: "Power sensor", required: true, selector: power },
            invert: { label: "Flip the sign", selector: { boolean: {} } } } } } }] },
        { type: "expandable", name: "ev", title: "EV (the car behind the garage door)", schema: [
          { name: "entity", selector: power }, { name: "soc", selector: power }, { name: "invert", selector: { boolean: {} } },
          { name: "name", selector: text }, color("color")] },
        ...[1, 2].map((n) => ({ type: "expandable", name: `battery${n}`, title: `Battery ${n}`, schema: [
          { name: "show", selector: { boolean: {} } }, { name: "power", selector: power }, { name: "soc", selector: power },
          { name: "discharge", selector: power }, { name: "charge", selector: power },
          { name: "invert", selector: { boolean: {} } }, { name: "name", selector: text },
          color("color"), color("face")] })),
        { type: "expandable", name: "look", title: "House colours", schema: [
          color("glass"), color("roof"), color("wall"), color("window"), color("background")] },
      ],
      computeLabel: (s) => LABELS[s.name] ?? undefined,
      computeHelper: (s) => HELPERS[s.name] ?? undefined,
    };
  }

  static getStubConfig(hass) {
    const sensors = Object.keys(hass?.states || {}).filter((id) => id.startsWith("sensor.")
      && hass.states[id].attributes?.device_class === "power");
    const find = (...words) => sensors.find((id) => words.some((w) => id.includes(w))) || "";
    const socs = Object.keys(hass?.states || {}).filter((id) => id.startsWith("sensor.")
      && hass.states[id].attributes?.device_class === "battery");
    const weather = Object.keys(hass?.states || {}).find((id) => id.startsWith("weather.")) || "";
    // Only what was found goes in, so a new card's YAML has no empty entries. The batteries and the lights are on by
    // default; written out so the editor shows it.
    const config = { lights: "on", battery1: { show: true }, battery2: { show: true } };
    if (weather) config.weather = weather;
    for (const [part, key, id] of [["solar", "entity", find("solar", "pv")], ["grid", "entity", find("grid")],
      ["home", "entity", find("home", "house", "load", "consumption")], ["battery1", "power", find("battery")],
      ["battery1", "soc", socs[0]]]) {
      if (id) (config[part] ??= {})[key] = id;
    }
    return config;
  }
}

const LABELS = {
  offgrid: "Off-grid",
  voltage: "Utility-side AC voltage sensor (V)",
  title: "Title", weather: "Weather entity", temperature: "Outdoor temperature sensor (optional)", garage: "Garage (or a cover, switch or light entity; tap the shutter to toggle)", lights: "House lights (or a light or switch entity; tap the window to toggle)", effects: "Detail", theme: "Theme", popup: "Details popup", time_format: "Time format", arrays: "Solar arrays (for expected generation)", entity: "Power sensor", import: "Import sensor (instead of one signed sensor)",
  export: "Export sensor", invert: "Flip the sign", name: "Name", color: "Flow colour (#rrggbb)", show: "Show in picture",
  power: "Power sensor", soc: "Charge (%) sensor", discharge: "Discharge sensor (instead of one signed sensor)",
  charge: "Charge sensor", face: "Glass cover colour (#rrggbb, any colour)", glass: "Solar glass", roof: "Roof", wall: "Wall",
  window: "Window", background: "Background", extras: "Other loads (listed above home)",
};
const HELPERS = {
  offgrid: "Choose Yes to show the grid disconnected, or enter a binary sensor that turns on while off-grid.",
  temperature: "Above 30 °C the air shimmers; below 3 °C frost grows, fully at -10 °C. Without a sensor the weather entity's temperature is used.",
  effects: "Auto asks on a device where the animation is choppy, and keeps the answer there.",
  popup: "Show history charts and weather/solar forecasts when you tap a label or the sky. Turn off to open Home Assistant's own entity dialog.",
  time_format: "Clock style used in popup charts and weather forecasts.",
  arrays: "One entry per set of panels facing one way. Uses Open-Meteo and the PVWatts model to predict hourly and daily solar output.",
  extras: "Pool, A/C, dishwasher... each with its own power sensor. Shown above the home reading; more than three scroll.",
  invert: "Grid: + is import. Batteries: + is discharging. EV: + is charging the car. Turn on if your sensor uses the other sign.",
};

if (!customElements.get("energy-flow-card")) {
  // The pulses move by animating --ef-beat, which must be a registered number. The picture's own @property rule is
  // ignored inside a shadow root, so it is registered for the whole page here.
  try {
    CSS.registerProperty({ name: "--ef-beat", syntax: "<number>", inherits: true, initialValue: "0" });
  } catch { /* already registered (another copy of the card) or not supported */ }
  customElements.define("energy-flow-card", EnergyFlowCard);
  window.customCards = window.customCards || [];
  window.customCards.push({
    type: "energy-flow-card", name: "Energy Flow Card", preview: true,
    description: "An animated house showing solar, batteries, grid and home power under the real sky and weather.",
    documentationURL: "https://github.com/BieleckiLtd/energy-flow-card",
  });
  console.info(`%c ENERGY-FLOW-CARD %c ${VERSION} `, "background:#d6a62c;color:#000", "background:#17181a;color:#fff");
}

// The lab page uses the card's own sky maths.
window.EnergyFlowSky ??= energySky;
