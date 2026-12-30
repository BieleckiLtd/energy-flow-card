// The Home Assistant card: <energy-flow-card>, a Lovelace custom card. It reads power sensors, a weather entity
// and Home Assistant's location, and draws them with EnergyFlowView. The lab page drives the same element
// through preview(), without Home Assistant.
import { EnergyFlowView, DEFAULTS, WEATHERS, batteryColor, effectsLevel, validColor, christmasSeason, themed, DEVICE_PREFS_KEY, readDevicePrefs, writeDevicePrefs } from "./view.js";
import { energySky } from "./sky.js";
import { normalizeSolarArrays } from "./solar.js";
import { EnergyFlowPopup, POPUP_CSS } from "./popup.js";
import { DailyTimeline, dailyHaHistory } from "./timeline.js";
import { inkRgb } from "./ink.js";
import { createPrices, priceText, PRICE_SOURCES, PRICE_ZONES, PRICE_REGIONS, PRICE_GRIDS } from "./prices.js";
import { SVG, VERSION, PULSE_PROFILE, PULSE_WORKER } from "./svg.js";
import { createEnergyScene } from "./scene/scene.js";
import { BATTERY_KEY, BatteryList, batteryGroup, batteryKeys, capacityKwh, groupName, groupsBatteries, oneBattery } from "./packs.js";
import { say, sayInline, localeFor, localeChoices, useLocale } from "./locale.js";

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
  const car = String(config.car ?? "").trim().toLowerCase();
  const tf = String(config.time_format ?? "").trim();
  const out = { title: config.title || "", weather: config.weather || "", temperature: config.temperature || "", latitude: config.latitude, longitude: config.longitude,
    festive: (config.festive ?? config.christmas) !== false, effects: effectsLevel(config.effects),
    // Custom details popup on tap (default on); set popup: false to open Home Assistant's native more-info dialog.
    popup: config.popup !== false,
    daily_charts: config.daily_charts === true,
    // What electricity costs and earns, over the grid's daily chart (prices.js).
    prices: config.prices && typeof config.prices === "object" ? { ...config.prices } : null,
    // 12-hour or 24-hour clock in popups and charts, or auto (follows Home Assistant / device locale).
    time_format: tf === "12" || tf === "24" ? tf : "auto",
    // The card's language, such as pl or de-AT; without one it follows Home Assistant (locale.js).
    language: /^[a-z]{2,3}([-_]\w+)*$/i.test(config.language ?? "") ? String(config.language) : "",
    // The picture as a 3D scene (beta): a WebGL 2 model of the house under the same sky and weather. 2d by default.
    scene: String(config.scene ?? "").trim().toLowerCase() === "3d" ? "3d" : "2d",
    // With the 3D scene, fill the dashboard down to the foot of the window: the scene at the left, cut through the
    // house, and empty sky and ground to the right. auto: in a panel view. true or false: always or never.
    fill: config.fill === true || config.fill === false ? config.fill : "auto",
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
    // The car parked in it: the hatchback, the MPV and the executive saloon are in the 3D scene only.
    car: ["hatchback", "mpv", "executive"].includes(car) ? car : ["sedan", "saloon"].includes(car) ? "sedan" : "suv",
    // its paint in the 3D scene, silver unless another is chosen
    car_color: validColor(config.car_color ?? "") ? String(config.car_color).trim() : "#b9bec4",
    // and the kind of paint: metallic, unless solid or satin ("gloss", as it was called, is metallic)
    car_finish: ["solid", "satin"].find((kind) => kind === String(config.car_finish ?? "").trim().toLowerCase()) ?? "metallic",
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
    for (const k of ["color", "body", "face"]) if (part[k] && !validColor(part[k])) part[k] = DEFAULTS[key][k];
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
  // Additional numbered batteries have history, and a place on the house only among the batteries drawn as one.
  for (const key of Object.keys(config).filter(k => BATTERY_KEY.test(k) && !PARTS.includes(k))) {
    const battery = config[key];
    if (!battery || typeof battery !== "object" || battery.show === false) continue;
    out[key] = { ...battery, name: battery.name || "Battery " + key.slice(7),
      color: validColor(battery.color) ? battery.color : "#91bbbf" };
  }
  // One battery on the house for all of them (packs.js), unless two are to stand separately. A battery without a
  // sensor is not one of them.
  out.batteries = batteryGroup(config.batteries);
  if (!validColor(out.batteries.color)) out.batteries.color = "";
  const grouped = out.battery1.show ? batteryKeys(out).filter((key) =>
    ["power", "soc", "charge", "discharge", "entity"].some((k) => out[key][k]) || (config.preview && PARTS.includes(key))) : [];
  out.batteries.keys = groupsBatteries(out.batteries.separate, grouped.length) ? grouped : [];
  out.home.extras = (Array.isArray(out.home.extras) ? out.home.extras : [])
    .map((e) => (typeof e === "string" ? { entity: e } : { ...(e || {}) }))
    .filter((e) => e.entity || e.name);
  out.look = { ...DEFAULTS.look, ...(config.look || {}) };
  for (const k of Object.keys(out.look)) if (!validColor(out.look[k])) out.look[k] = DEFAULTS.look[k];
  return out;
}

const UNIT = { w: 1, kw: 1000, mw: 1e6 };
// What a part is called when its config doesn't say.
const partName = (key) => key.startsWith("battery") ? say("Battery {n}", { n: key.slice(7) }) : say(DEFAULTS[key].name);
const RELEASE_AFTER = 10000;  // ms off the page before a card counts as thrown away
const CARD_EFFECTS_STORAGE_KEY = "energy-flow-card.effects";
const CARD_LEVEL_LABELS = { high: "High|quality", medium: "Med", low: "Low|quality" };
const CARD_COG_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"/></svg>';

export class EnergyFlowCard extends HTMLElement {
  // Standalone dashboards can feed the same renderer directly and retain their own layout and interactions.
  // Their words are in the page's language (its <html lang>).
  static createView(container) {
    const view = new EnergyFlowView(container, SVG, PULSE_PROFILE, PULSE_WORKER);
    view.cfg = { ...view.cfg, ...Object.fromEntries(PARTS.map(key => [key, { ...view.cfg[key], name: partName(key) }])) };
    return view;
  }

  static createTimeline(host, load) {
    return new DailyTimeline(host, load);
  }

  // Several batteries as one, for a dashboard that feeds createView() itself: their shared reading, what one holds in
  // kWh, the name for them all, and their list (host: over the whole picture; stage: createView's own container).
  static get batteries() {
    return { one: oneBattery, capacity: capacityKwh, name: groupName };
  }
  static createBatteryList(host, stage, anchor, pick) {
    return new BatteryList(host, stage, anchor, pick);
  }

  // Electricity prices for createTimeline(): the sources to choose from, and a reader for the one configured.
  static get priceSources() {
    return { sources: PRICE_SOURCES, zones: PRICE_ZONES, regions: PRICE_REGIONS, grids: PRICE_GRIDS };
  }
  static createPrices(config, options) {
    return createPrices(config, options);
  }
  static priceText(value, currency) {
    return priceText(value, currency);
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this.shadowRoot.innerHTML = `
      <style>
        :host { display: block; }
        ha-card, .card { overflow: hidden; contain: layout style; background: var(--efc-background, #17181a); border-radius: var(--ha-card-border-radius, 12px); }
        .card { display: block; }
        .picture { position: relative; contain: layout style paint; touch-action: manipulation; }
        .stage { position: relative; }
        /* Under the picture the charts start on its empty foot, close below the readings, and the scene fades into the
           card's background behind them. */
        .timeline { position:relative; isolation:isolate; margin:-11% 16px 10px; height:clamp(350px,52vh,560px); font-family:system-ui,sans-serif }
        .timeline::before { content:""; position:absolute; z-index:-1; inset:0 -16px auto; padding-top:calc(11% + 5px); background:linear-gradient(transparent, var(--efc-background, #17181a) 92%); pointer-events:none }
        :host(.efc-fill) .timeline::before { display:none }
        :host(.efc-fill) .timeline { position:absolute; margin:0; inset:calc(var(--efc-fill-top, 0px) + 4px)
          calc(var(--efc-fill-room, 0px) + 24px) calc(var(--efc-fill-foot, 0px) + 18px) calc(var(--efc-lead) + var(--efc-box) + 18px); height:auto }
        :host(.efc-fill.efc-stack) .timeline { inset:calc(var(--efc-top) + var(--efc-box-h) * .91) calc(var(--efc-fill-room, 0px) + 16px) calc(var(--efc-fill-foot, 0px) + 10px) 16px }
        .title { margin: 0; padding: 14px 16px 0; font: 500 16px/1.3 var(--paper-font-body1_-_font-family, system-ui, sans-serif); color: #f1f1f1; }
        .light .title { color: #1d1e20; }
        /* Not an icon: back to SVG's own defaults, whatever the page around it inherits. */
        .stage > svg { display: block; width: 100%; height: auto; fill: #000; stroke: none; stroke-width: 1; stroke-linecap: butt; stroke-linejoin: miter; letter-spacing: normal; }
        .efc-cog { position: absolute; top: 6px; right: 6px; z-index: 4; width: 28px; height: 28px; padding: 0;
          display: grid; place-items: center; border: 0; border-radius: 50%; background: transparent;
          color: rgba(255, 255, 255, .13);
          cursor: pointer; transition: background .16s, color .16s; }
        .efc-cog::after { content: ""; position: absolute; inset: -8px; }
        .efc-cog svg { width: 15px; height: 15px; fill: none; stroke: currentColor; stroke-width: 1.65; stroke-linecap: round; stroke-linejoin: round; }
        .light .efc-cog { color: rgba(20, 23, 28, .13); }
        .efc-cog:hover, .efc-cog:focus-visible, .efc-cog[aria-expanded="true"] {
          background: rgba(8, 10, 13, .36); backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px);
          color: rgba(255, 255, 255, .9); filter: none; outline: none; }
        .light .efc-cog:hover, .light .efc-cog:focus-visible, .light .efc-cog[aria-expanded="true"] {
          background: rgba(255, 255, 255, .52); color: rgba(20, 23, 28, .88); filter: none; }
        .efc-menu { --m-bg: rgba(29, 32, 37, .96); --m-seg: #262a30; --m-border: #2e3239; --m-text: #eceae6; --m-muted: #9a978f;
          --m-accent: #3f7ae6; --m-on: #3cc485; --m-track: #3a3f47;
          position: absolute; top: 38px; right: 6px; z-index: 12; width: 224px; max-width: calc(100% - 12px); box-sizing: border-box;
          padding: 12px; border-radius: 14px; background: var(--m-bg); border: 1px solid var(--m-border);
          box-shadow: 0 10px 28px rgba(0, 0, 0, .34); display: grid; gap: 11px; color: var(--m-text);
          font: 13px/1.3 system-ui, -apple-system, sans-serif; cursor: default; }
        .light .efc-menu { --m-bg: rgba(255, 255, 255, .96); --m-seg: #e8eaee; --m-border: #e1e3e8; --m-text: #14171c; --m-muted: #59606b;
          --m-accent: #1f5fd0; --m-on: #0f7b6c; --m-track: #b4bac3; box-shadow: 0 10px 28px rgba(20, 23, 28, .18); }
        .efc-menu[hidden] { display: none; }
        .efc-group { display: grid; gap: 5px; }
        .efc-label { display: flex; align-items: center; justify-content: space-between; gap: 8px;
          font-size: 12px; font-weight: 600; color: var(--m-muted); padding: 0 2px; }
        .efc-note { font-weight: 500; opacity: .85; }
        .efc-seg { display: grid; grid-template-columns: repeat(3, 1fr); gap: 2px; padding: 3px; border-radius: 10px; background: var(--m-seg); }
        .efc-seg-4 { grid-template-columns: repeat(4, 1fr); }
        .efc-seg button { border: 0; border-radius: 7px; background: transparent; color: var(--m-text); font: inherit;
          font-size: 12px; font-weight: 600; padding: 5px 4px; cursor: pointer; transition: background .12s, color .12s; }
        .efc-seg button:hover:not(.on) { background: rgba(128, 128, 128, .14); }
        .efc-seg button.on { background: var(--m-accent); color: #fff; }
        .efc-row { display: flex; align-items: center; justify-content: space-between; gap: 10px;
          padding-top: 10px; border-top: 1px solid var(--m-border); font-size: 13px; font-weight: 500; cursor: pointer; }
        .efc-row[hidden] { display: none; }
        .efc-row + .efc-row { padding-top: 2px; border-top: 0; }
        .efc-sw { position: relative; width: 40px; height: 24px; border-radius: 99px; border: 0; padding: 0;
          background: var(--m-track); cursor: pointer; flex: none; transition: background .2s; touch-action: manipulation; }
        .efc-sw::before { content: ""; position: absolute; inset: -6px -2px; }
        .efc-sw::after { content: ""; position: absolute; top: 3px; left: 3px; width: 18px; height: 18px; border-radius: 50%;
          background: #fff; box-shadow: 0 1px 3px rgba(0, 0, 0, .25); transition: transform .2s; }
        .efc-sw[aria-checked="true"] { background: var(--m-on); }
        .efc-beta { margin-left: 3px; padding: 1px 5px; border: 1px solid var(--m-border); border-radius: 6px; color: var(--m-muted);
          font-size: 10px; letter-spacing: .4px; text-transform: uppercase; vertical-align: 1px; }
        .efc-sw[aria-checked="true"]::after { transform: translateX(16px); }
        /* Filling the dashboard (fill): the card's box at full height, --efc-lead in from the left, the 3D scene across
           the whole picture behind it (scene.js, fillFrame), so what is right of the box stays empty sky and ground. */
        :host(.efc-fill) { height: var(--efc-fill-height); }
        :host(.efc-fill) ha-card, :host(.efc-fill) .card { height: 100%; display: flex; flex-direction: column; }
        :host(.efc-fill) .picture { flex: 1; min-height: 0; }
        :host(.efc-fill) .stage { position: absolute; top: var(--efc-top, 0px); left: var(--efc-lead); height: var(--efc-box-h, 100%); width: var(--efc-box); }
        :host(.efc-fill) .stage > svg { width: 100%; height: 100%; }
        :host(.efc-fill) canvas.ef-scene { left: calc(-1 * var(--efc-lead)) !important; top: calc(-1 * var(--efc-top, 0px)) !important;
          width: var(--efc-width) !important; height: var(--efc-picture, 100%) !important; }
        /* the page keeping room at the right (--efc-fill-room) or a bar at the top (--efc-fill-top): the ⚙ and its menu at
           the scene's top right, clear of both */
        :host(.efc-room) .efc-cog { top: calc(var(--efc-fill-top, 0px) + 6px); right: calc(var(--efc-fill-room, 0px) + 6px); }
        :host(.efc-room) .efc-menu { top: calc(var(--efc-fill-top, 0px) + 38px); right: calc(var(--efc-fill-room, 0px) + 6px); }
        /* beside the daily charts, in line with their day */
        :host(.efc-fill:not(.efc-stack)) .timeline:not([hidden]) { --head: 46px }
        :host(.efc-fill:not(.efc-stack)) .timeline:not([hidden]) ~ .efc-cog { top: calc(var(--efc-fill-top, 0px) + 13px); right: calc(var(--efc-fill-room, 0px) + 16px); }
        :host(.efc-fill:not(.efc-stack)) .timeline:not([hidden]) ~ .efc-menu { top: calc(var(--efc-fill-top, 0px) + 48px); right: calc(var(--efc-fill-room, 0px) + 16px); }
        ${POPUP_CSS}
      </style>
      <div class="card" part="card"><h2 class="title" hidden></h2><div class="picture">
        <div class="stage"></div>
        <div class="timeline" hidden></div>
        <button type="button" class="efc-cog" aria-haspopup="menu" aria-expanded="false" data-say-label="Display settings" title="">${CARD_COG_ICON}</button>
        <div class="efc-menu" role="menu" data-say-label="Display settings" hidden>
          <div class="efc-group">
            <div class="efc-label"><span data-say="Quality"></span><span class="efc-note" data-efc-quality-note hidden></span></div>
            <div class="efc-seg efc-seg-4" role="group" data-say-label="Animation quality">
              <button type="button" data-efc-effects="auto" data-say="Auto"></button>
              <button type="button" data-efc-effects="low" data-say="Low|quality"></button>
              <button type="button" data-efc-effects="medium" data-say="Med"></button>
              <button type="button" data-efc-effects="high" data-say="High|quality"></button>
            </div>
          </div>
          <div class="efc-group">
            <div class="efc-label"><span data-say="Theme"></span><span class="efc-note" data-efc-theme-note hidden></span></div>
            <div class="efc-seg" role="group" data-say-label="Theme">
              <button type="button" data-efc-theme="auto" data-say="Auto"></button>
              <button type="button" data-efc-theme="light" data-say="Light"></button>
              <button type="button" data-efc-theme="dark" data-say="Dark"></button>
            </div>
          </div>
          <div class="efc-row" data-efc-row="weather">
            <span data-say="Weather"></span>
            <button type="button" class="efc-sw" role="switch" data-say-label="Weather" aria-checked="true" data-efc-toggle="weather"></button>
          </div>
          <div class="efc-row" data-efc-row="scene" hidden>
            <span><span data-say="3D scene"></span> <span class="efc-beta">Beta</span></span>
            <button type="button" class="efc-sw" role="switch" data-say-label="3D scene" aria-checked="false" data-efc-toggle="scene"></button>
          </div>
          <div class="efc-row" data-efc-row="daily_charts" hidden>
            <span data-say="Daily charts"></span>
            <button type="button" class="efc-sw" role="switch" data-say-label="Daily charts" aria-checked="false" data-efc-toggle="daily_charts"></button>
          </div>
          <div class="efc-row" data-efc-row="festive" hidden>
            <span data-say="Seasonal decorations"></span>
            <button type="button" class="efc-sw" role="switch" data-say-label="Seasonal decorations" aria-checked="true" data-efc-toggle="festive"></button>
          </div>
        </div>
      </div></div>`;
    this.picture = this.shadowRoot.querySelector(".picture");
    this.stage = this.shadowRoot.querySelector(".stage");
    this.timelineHost = this.shadowRoot.querySelector(".timeline");
    this.cogBtn = this.shadowRoot.querySelector(".efc-cog");
    this.menuEl = this.shadowRoot.querySelector(".efc-menu");
    this.titleEl = this.shadowRoot.querySelector(".title");
    this.view = EnergyFlowCard.createView(this.stage);
    this.popup = new EnergyFlowPopup(this);
    this.batteryList = new BatteryList(this.picture, this.stage, () => this.view.part("ef-b1-label"), (part) => this.openDetails(part));
    this.menuOpen = false;
    this.devicePrefs = readDevicePrefs();
    this.view.onShades = () => this.timeline?.shade();
    this.view.onVisible = () => { if (this.readingsPending) this.queueReadings(); };
    this.stage.addEventListener("click", (e) => this.tap(e));
    this.cogBtn.addEventListener("click", (e) => { e.stopPropagation(); this.setMenuOpen(!this.menuOpen); });
    this.onFillResize = () => this.syncFill();
    this.fillObserver = typeof ResizeObserver === "function" ? new ResizeObserver(this.onFillResize) : null;
    this.menuEl.addEventListener("click", (e) => this.onMenuClick(e));
    this.stage.addEventListener("click", (e) => {
      if (this.menuOpen) { this.setMenuOpen(false); e.stopPropagation(); }
    }, true);
    this.onDocClick = (e) => {
      if (!this.menuOpen) return;
      const path = e.composedPath?.() || [];
      if (!path.includes(this.menuEl) && !path.includes(this.cogBtn)) this.setMenuOpen(false);
    };
    this.onKeyDown = (e) => {
      if (e.key === "Escape" && this.menuOpen) { this.setMenuOpen(false); this.cogBtn.focus(); }
    };
    this.onPrefsSync = () => this.reloadDevicePrefs();
    this.onStorage = (e) => { if (e.key === DEVICE_PREFS_KEY || e.key === CARD_EFFECTS_STORAGE_KEY) this.reloadDevicePrefs(); };
    this.onEffectsSync = () => { if (this.menuOpen) this.syncMenu(); };
    this.local = {};
    this.config = normalizeConfig({});
    this.speak();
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
    document.addEventListener("click", this.onDocClick);
    document.addEventListener("keydown", this.onKeyDown);
    window.addEventListener(DEVICE_PREFS_KEY, this.onPrefsSync);
    window.addEventListener(CARD_EFFECTS_STORAGE_KEY, this.onEffectsSync);
    window.addEventListener("storage", this.onStorage);
    window.addEventListener("resize", this.onFillResize);
    this.fillObserver?.observe(this);
    this.devicePrefs = readDevicePrefs();
    this.applyEffects();
    if (!this.applyTheme() && this.view.cfg) this.view.cfg = { ...this.view.cfg, festive: this.effectiveFestive() };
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
    this.clearTimeline();
    cancelAnimationFrame(this.readingsFrame);
    this.readingsFrame = 0;
    clearInterval(this.clock);
    this.clock = null;
    this.scheme?.removeEventListener?.("change", this.onScheme);
    document.removeEventListener("click", this.onDocClick);
    document.removeEventListener("keydown", this.onKeyDown);
    window.removeEventListener(DEVICE_PREFS_KEY, this.onPrefsSync);
    window.removeEventListener(CARD_EFFECTS_STORAGE_KEY, this.onEffectsSync);
    window.removeEventListener("storage", this.onStorage);
    window.removeEventListener("resize", this.onFillResize);
    this.fillObserver?.disconnect();
    this.setMenuOpen(false);
    this.batteryList.close();
    this.popup?.close();
    this.view.suspend();
    // Moved on the dashboard or back on a view switch, it carries on as it was. Still off the page after a while, it
    // was thrown away (the editor makes cards anew): its GPU memory goes at once, which older devices need.
    clearTimeout(this.leaving);
    this.leaving = setTimeout(() => { if (!this.isConnected) this.view.release(); }, RELEASE_AFTER);
  }

  setConfig(config) {
    if (!config || typeof config !== "object") throw new Error("Invalid configuration");
    this.clearTimeline();
    this.rawConfig = config;
    this.watchedFor = null;  // the same object may come back changed: its entities are read again
    this.config = normalizeConfig(config);
    if (!this.config.batteries.keys.length) this.batteryList.close();
    this.locale = null;
    this.speak();
    this.local = {};  // taps without an entity last until the config changes
    this.titleEl.textContent = this.config.title;
    this.titleEl.hidden = !this.config.title;
    this.light = null;
    this.effectsMode = null;
    this.applyEffects();
    this.applyTheme();
    this.popup?.resetWeather();
    this.markClickable();
    this.render();
  }

  // Home Assistant sets hass on every state change in the house, many a second in a big one. The picture is drawn
  // again only when one of the card's own entities (or HA's location and units) changed: drawing on each of them
  // kept older devices busy and the whole dashboard sluggish (issue #3).
  set hass(hass) {
    const old = this._hass;
    this._hass = hass;
    if (!this.clock && this.isConnected) this.startClock();
    if (old?.config !== hass.config) this.markClickable();  // home's place, for the weather
    const said = this.speak(), themeChanged = this.applyTheme(), effectsChanged = this.applyEffects();
    if (!said && !themeChanged && !effectsChanged && old && old.config === hass.config && this.watched().every((e) => old.states[e] === hass.states[e])) return;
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

  // Per-device display menu (quality, theme, weather, and seasonal decorations when in season).
  effectiveFestive() {
    return typeof this.devicePrefs?.festive === "boolean" ? this.devicePrefs.festive : this.config.festive;
  }

  effectiveWeatherEnabled() {
    return this.devicePrefs?.weather !== false;
  }

  // 2d or 3d: the picture or the 3D scene (beta), on this device or by the config.
  effectiveScene() {
    return this.devicePrefs?.scene ?? this.config.scene;
  }

  dailyEnabled() {
    return this.effectiveScene() === "3d" && (this.devicePrefs?.daily_charts ?? this.config.daily_charts);
  }

  // The card's own language, for all that is written next (and by its charts and popup): the config's, else Home
  // Assistant's, else the page's. True when it changed: names and menu are written again, and the light or dark
  // picture that follows (applyTheme) is configured anew.
  speak() {
    const ha = this._hass?.locale;
    const locale = localeFor(this.config.language || ha?.language || this._hass?.language || document.documentElement.lang, ha?.number_format);
    useLocale(locale);
    if (locale === this.locale) return false;
    this.locale = locale;
    // Parts the config gives no name of their own
    for (const key of Object.keys(this.config).filter(k => PARTS.includes(k) || BATTERY_KEY.test(k))) {
      if (this.rawConfig?.[key]?.name != null) continue;
      this.config[key] = { ...this.config[key], name: partName(key) };
    }
    for (const el of this.shadowRoot.querySelectorAll("[data-say]")) el.textContent = say(el.dataset.say);
    for (const el of this.shadowRoot.querySelectorAll("[data-say-label]")) el.setAttribute("aria-label", say(el.dataset.sayLabel));
    this.cogBtn.title = say("Display settings");
    this.light = null;
    this.popup?.resetWeather();
    return true;
  }

  effectiveThemeMode() {
    if (this.devicePrefs?.theme) return this.devicePrefs.theme;
    const chosen = this.config.themeEntity && this._hass?.states[this.config.themeEntity]?.state;
    if (chosen) {
      return chosen === "on" ? "dark" : chosen === "off" ? "light"
        : ["light", "dark"].includes(String(chosen).toLowerCase()) ? String(chosen).toLowerCase() : "auto";
    }
    return this.config.theme;
  }

  effectiveEffectsMode() {
    if (this.devicePrefs?.effects) return this.devicePrefs.effects;
    const chosen = this.config.effectsEntity && this._hass?.states[this.config.effectsEntity]?.state;
    return chosen ? effectsLevel(String(chosen).toLowerCase()) : this.config.effects;
  }

  setMenuOpen(open) {
    this.menuOpen = Boolean(open);
    if (!this.menuEl) return;
    this.menuEl.hidden = !this.menuOpen;
    this.cogBtn.setAttribute("aria-expanded", String(this.menuOpen));
    if (this.menuOpen) this.syncMenu();
  }

  syncMenu() {
    if (!this.menuEl) return;
    this.speak();
    const effects = this.effectiveEffectsMode();
    for (const btn of this.menuEl.querySelectorAll("[data-efc-effects]")) {
      const active = btn.dataset.efcEffects === effects;
      btn.classList.toggle("on", active);
      btn.setAttribute("aria-pressed", String(active));
    }
    const qNote = this.menuEl.querySelector("[data-efc-quality-note]");
    if (qNote) {
      const text = effects === "auto" && this.view?.level ? sayInline(CARD_LEVEL_LABELS[this.view.level] || this.view.level) : "";
      qNote.textContent = text;
      qNote.hidden = !text;
    }
    const theme = this.effectiveThemeMode();
    for (const btn of this.menuEl.querySelectorAll("[data-efc-theme]")) {
      const active = btn.dataset.efcTheme === theme;
      btn.classList.toggle("on", active);
      btn.setAttribute("aria-pressed", String(active));
    }
    const tNote = this.menuEl.querySelector("[data-efc-theme-note]");
    if (tNote) {
      const text = theme === "auto" ? sayInline(this.light ? "Light" : "Dark") : "";
      tNote.textContent = text;
      tNote.hidden = !text;
    }
    const weatherSw = this.menuEl.querySelector('[data-efc-toggle="weather"]');
    if (weatherSw) weatherSw.setAttribute("aria-checked", String(this.effectiveWeatherEnabled()));
    const sceneRow = this.menuEl.querySelector('[data-efc-row="scene"]');
    if (sceneRow) sceneRow.hidden = typeof WebGL2RenderingContext !== "function";
    this.menuEl.querySelector('[data-efc-toggle="scene"]')?.setAttribute("aria-checked", String(this.effectiveScene() === "3d"));
    this.menuEl.querySelector('[data-efc-row="daily_charts"]').hidden = this.effectiveScene() !== "3d";
    this.menuEl.querySelector('[data-efc-toggle="daily_charts"]').setAttribute("aria-checked", String(this.dailyEnabled()));
    const festiveRow = this.menuEl.querySelector('[data-efc-row="festive"]');
    const festiveSw = this.menuEl.querySelector('[data-efc-toggle="festive"]');
    const time = this.previewState?.time ?? this.now();
    if (festiveRow) festiveRow.hidden = !christmasSeason(time);
    if (festiveSw) festiveSw.setAttribute("aria-checked", String(this.effectiveFestive()));
  }

  onMenuClick(e) {
    e.stopPropagation();
    const qBtn = e.target.closest("[data-efc-effects]");
    if (qBtn) {
      this.devicePrefs = writeDevicePrefs({ effects: qBtn.dataset.efcEffects });
      if (!this.isConnected) this.reloadDevicePrefs();
      return;
    }
    const tBtn = e.target.closest("[data-efc-theme]");
    if (tBtn) {
      this.devicePrefs = writeDevicePrefs({ theme: tBtn.dataset.efcTheme });
      if (!this.isConnected) this.reloadDevicePrefs();
      return;
    }
    const toggle = e.target.closest("[data-efc-toggle], [data-efc-row]");
    if (toggle) {
      const key = toggle.dataset.efcToggle || toggle.dataset.efcRow;
      if (key === "weather") this.devicePrefs = writeDevicePrefs({ weather: !this.effectiveWeatherEnabled() });
      else if (key === "daily_charts") this.devicePrefs = writeDevicePrefs({ daily_charts: !this.dailyEnabled() });
      else if (key === "scene") this.devicePrefs = writeDevicePrefs({ scene: this.effectiveScene() === "3d" ? "2d" : "3d" });
      else if (key === "festive") {
        const next = !this.effectiveFestive();
        if (next) delete this.local.decorations;
        this.devicePrefs = writeDevicePrefs({ festive: next });
      }
      if (!this.isConnected) this.reloadDevicePrefs();
    }
  }

  reloadDevicePrefs() {
    this.devicePrefs = readDevicePrefs();
    this.effectsMode = null;
    this.applyEffects();
    const prevLight = this.light;
    this.light = null;
    this.applyTheme();
    if (prevLight === this.light && this.view.cfg) {
      this.view.cfg = { ...this.view.cfg, festive: this.effectiveFestive(), effects: this.effectsMode ?? this.config.effects,
        scene: this.effectiveScene() };
      this.view.applyEffects();
    }
    this.render();
    this.syncMenu();
  }

  // Light or dark, from the device setting, config or (auto) Home Assistant's dark mode. The picture is configured again
  // only when it changes; true when it did.
  applyTheme() {
    const theme = this.effectiveThemeMode();
    const dark = this._hass?.themes?.darkMode;
    const light = theme === "auto" ? (typeof dark === "boolean" ? !dark : !!this.scheme?.matches) : theme === "light";
    if (light === this.light) return false;
    this.light = light;
    const cfg = { ...this.config, ...this.drawnBatteries(), light, festive: this.effectiveFestive(), effects: this.effectsMode ?? this.config.effects,
        scene: this.effectiveScene() },
      background = themed(cfg, "look", "background");
    this.picture.style.background = background;
    this.shadowRoot.host.style.setProperty("--efc-background", background);
    this.shadowRoot.querySelector(".card").classList.toggle("light", light);
    this.view.configure(cfg);
    if (this.menuOpen) this.syncMenu();
    return true;
  }

  // The batteries as the picture has them: as they are, or one in the first one's looks standing for all.
  drawnBatteries() {
    const { battery1, battery2, batteries } = this.config;
    if (!batteries.keys.length) return { battery1, battery2 };
    return { battery2: { ...battery2, show: false },
      battery1: { ...battery1, name: groupName(batteries.name, batteries.keys.length), color: batteries.color || battery1.color, opens: true } };
  }

  // Their readings, all as one: how full by what each holds, and the power they give or take together.
  drawnReadings(state) {
    const { keys } = this.config.batteries;
    if (!keys.length) return null;
    return { battery1: oneBattery(keys.map((key) => ({ ...state[key], capacity: this.capacityOf(key) }))), battery2: {} };
  }

  // What a battery holds, in kWh: from its sensor (a BMS's), else as the config has it; null when neither says.
  capacityOf(key) {
    const { capacity_sensor: sensor, capacity, capacity_voltage: volts } = this.config[key];
    for (const value of [sensor, capacity]) {
      const s = isEntity(value) && this._hass?.states[value.trim()];
      const kwh = isEntity(value) ? s && capacityKwh(s.state, volts, s.attributes?.unit_of_measurement) : capacityKwh(value, volts);
      if (kwh) return kwh;
    }
    return null;
  }

  // One under another, each with its own readings.
  listedBatteries(state) {
    return this.config.batteries.keys.map((id) => ({ id, name: this.config[id].name, opens: this.partClickable(id),
      color: PARTS.includes(id) ? batteryColor(this.config, id.slice(7)) : this.config[id].color, power: state[id]?.power, soc: state[id]?.soc }));
  }

  // Detail level, from the device setting, config or an entity (input_select / select). Applied only when it changes; true when it did.
  applyEffects() {
    const effects = this.effectiveEffectsMode();
    if (effects === this.effectsMode) return false;
    this.effectsMode = effects;
    if (this.view.cfg) {
      this.view.cfg = { ...this.view.cfg, effects };
      this.view.applyEffects();
    }
    if (this.menuOpen) this.syncMenu();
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
    if (!this.effectiveFestive() || !christmasSeason(time)) { this.toggle("lights"); return; }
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

  // Whether a tap on a part opens its details: without the card's own popup, only Home Assistant's of its sensor.
  partClickable(part) {
    if (this.entityOf(part)) return true;
    if (!this.config.popup) return false;
    if (part === "solar" && this.config.solar.arrays?.length) return true;
    if (part === "home" && this.config.home.extras?.length) return true;
    return false;
  }

  weatherClickable() {
    if (this.config.weather || this.config.temperature) return true;
    if (!this.config.popup) return false;
    return !!this.config.solar.arrays?.length
      || Number.isFinite(Number(this.config.latitude ?? this._hass?.config?.latitude))
      && Number.isFinite(Number(this.config.longitude ?? this._hass?.config?.longitude));
  }

  // The parts of the picture whose taps do something, which the pointer shows with a hand.
  markClickable() {
    for (const part of PARTS) this.view.clickable(part, this.partClickable(part));
    if (this.config.batteries.keys.length) this.view.clickable("battery1");  // opens their list
    this.view.clickable("sky", this.weatherClickable());
    this.view.clickable("garage");
    this.view.clickable("window");
  }

  tap(event) {
    const part = this.view.tapped(event);
    if (part === "garage") this.toggle("garage");
    else if (part === "window") this.tapWindow();
    else if (part === "sky") this.openWeather();
    else if (part === "battery1" && this.config.batteries.keys.length) this.openBatteries();
    else this.openMoreInfo(event, part);
  }

  readings() {
    return this.previewState || (this._hass ? this.readHass() : null);
  }

  openBatteries() {
    const state = this.readings();
    if (state) this.batteryList.show(this.view.cfg.battery1.name, this.listedBatteries(state), this.light);
  }

  openWeather() {
    if (!this._hass || !this.weatherClickable()) return;
    if (this.config.popup) {
      this.popup.show("weather");
      return;
    }
    const entityId = this.config.weather || this.config.temperature;
    if (entityId) this.dispatchEvent(new CustomEvent("hass-more-info", { detail: { entityId }, bubbles: true, composed: true }));
  }

  openMoreInfo(event, part) {
    if (!this._hass) return;
    const extra = event.target.closest?.("[data-entity]")?.dataset.entity;
    if (extra) {
      if (this.config.popup) this.popup.show("home", { extraEntity: extra });
      else this.dispatchEvent(new CustomEvent("hass-more-info", { detail: { entityId: extra }, bubbles: true, composed: true }));
      return;
    }
    if (part) this.openDetails(part);
  }

  openDetails(part) {
    if (!this._hass) return;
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
      ...Object.fromEntries(Object.keys(cfg).filter((key) => BATTERY_KEY.test(key)).map((key) =>
        [key, { power: this.signed(cfg[key], "power", "discharge", "charge"), soc: this.number(cfg[key].soc) }])),
      weather: HA_WEATHER[weatherState] || (cfg.weather ? "cloudy" : "clear"),
      sky: this.skyAt(latitude, longitude, time),
      temperature: this.celsius(),
      wind: this.wind(),
      time,
    };
  }

  // The weather entity's wind: its speed in m/s, the bearing it blows from (degrees) and its gusts (m/s, when the
  // entity gives them), or null.
  wind() {
    const attrs = this.config.weather && this._hass.states[this.config.weather]?.attributes;
    const speed = parseFloat(attrs?.wind_speed);
    if (!Number.isFinite(speed)) return null;
    const unit = String(attrs.wind_speed_unit || this._hass.config?.unit_system?.wind_speed || "km/h").toLowerCase();
    const ms = (v) => unit.includes("m/s") ? v : unit.includes("mph") ? v * .44704 : unit.includes("kn") ? v * .514444
      : unit.includes("ft/s") ? v * .3048 : v / 3.6;
    const from = parseFloat(attrs.wind_bearing), gust = parseFloat(attrs.wind_gust_speed);
    const wind = { speed: ms(speed), from: Number.isFinite(from) ? from : 270 };
    if (Number.isFinite(gust)) wind.gust = ms(gust);
    return wind;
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

  // Whether the card is the one card of a panel view, through the shadow roots it sits in.
  inPanel() {
    for (let node = this.parentNode; node; node = node.parentNode || node.host) {
      if (node.localName === "hui-panel-view") return true;
    }
    return false;
  }

  // Fill (config fill): with the 3D scene, as tall as the window below the card's top. The card's box stands at the
  // left at full height where the frame is wide enough for it (scene.js, FILL_ASPECT); in a narrower frame (a phone
  // held upright) it goes across the whole width, in the middle top to bottom, with more sky above and ground below.
  // A page that lays something of its own over the scene at the right (the lab's controls) keeps room for it with
  // --efc-fill-room (CSS pixels): the box then stands as tall as fits left of that room, in the middle top to bottom,
  // the scene going on all round it (scene.js, boxFrame), and the ⚙ keeps to the scene's top right, left of the room.
  // One with a bar of its own over the scene's top (the lab's title on a phone) keeps that with --efc-fill-top: the box
  // stands just below it, the sky going on under the bar, and the ⚙ below it too. And one with a bar over its foot (the
  // demo's controls) keeps that with --efc-fill-foot: the box and the charts end above it, the ground going on under it.
  syncFill() {
    const want = this.effectiveScene() === "3d" && (this.config.fill === "auto" ? this.inPanel() : this.config.fill);
    let fill = false, placed = null, kept = false, stack = false;
    if (want && this.isConnected) {
      // from where the card stands on the page, not where it has been scrolled to (the lab's page scrolls on a phone)
      const rect = this.getBoundingClientRect(), height = Math.round(window.innerHeight - Math.max(0, rect.top + (window.scrollY || 0)));
      const title = this.titleEl && !this.titleEl.hidden ? this.titleEl.offsetHeight : 0, picture = height - title;
      const style = getComputedStyle(this), keep = (name) => Math.max(0, parseFloat(style.getPropertyValue(name)) || 0);
      const room = keep("--efc-fill-room"), bar = keep("--efc-fill-top"), foot = keep("--efc-fill-foot");
      kept = room > 0 || bar > 0 || foot > 0;  // the page's own room or bar: the ⚙ keeps clear of them
      const { lead: leadShare, aspect } = createEnergyScene.fillShape;
      const available = rect.width - room;
      const daily = this.dailyEnabled();
      stack = daily && available < 620;
      const reserve = daily && !stack ? Math.max(330, available * .46) : 0;
      const tall = Math.min(picture - bar - foot - (stack ? Math.max(275, (picture - foot) * .44) : 0), Math.round((available - reserve) / aspect));
      fill = rect.width > 0 && picture > 200 && tall > 200;
      if (fill) {
        const lead = Math.round(tall * leadShare), box = tall * 1170 / 1408, top = stack ? bar : bar || Math.round((picture - foot - tall) / 2);
        this.style.setProperty("--efc-fill-height", `${height}px`);
        this.style.setProperty("--efc-lead", `${lead}px`);
        this.style.setProperty("--efc-box", `${box}px`);
        this.style.setProperty("--efc-width", `${rect.width}px`);
        this.style.setProperty("--efc-top", `${top}px`);
        this.style.setProperty("--efc-box-h", `${tall}px`);
        this.style.setProperty("--efc-picture", `${picture}px`);
        this.view.fillArea = { left: -lead, top: -top, width: rect.width, height: picture, boxHeight: tall };
        if (tall < picture) placed = [lead / rect.width, box / rect.width, top / picture, tall / picture];
      }
    }
    if (!fill) this.view.fillArea = null;
    const box = placed ? JSON.stringify(placed) : "";
    const key = fill ? `${this.style.getPropertyValue("--efc-width")}x${this.style.getPropertyValue("--efc-fill-height")}:${box}` : "";
    const scene = this.view.scene, synced = !!scene?.filled === fill && (scene?.placed ?? "") === box;
    this.classList.toggle("efc-room", fill && (kept || !!placed));
    this.classList.toggle("efc-stack", fill && stack);
    this.timelineHost.toggleAttribute("spread", !fill || stack);  // the day's arrows at the edges, unless the ⚙ stands there
    if (this.classList.contains("efc-fill") === fill && this.fillKey === key && synced) return;
    this.fillKey = key;
    this.classList.toggle("efc-fill", fill);
    if (scene && !synced) {
      scene.filled = fill;
      scene.placed = box;
      scene.update({ fill, fillBox: placed });
    }
    requestAnimationFrame(() => { this.view.placeLeads?.(); this.view.glass?.place(); });
  }

  clearTimeline() {
    this.timeline?.destroy();
    this.timeline = null;
    this.timelineHost.hidden = true;
  }

  updateTimeline(state) {
    if (!this.dailyEnabled() || !this.isConnected || !state) {
      if (this.timeline) this.clearTimeline();
      return;
    }
    if (!this.timeline) {
      this.timelineHost.hidden = false;
      this.timeline = EnergyFlowCard.createTimeline(this.timelineHost, (rows, start, end) => dailyHaHistory(this._hass, rows, start, end));
      if (this.config.solar.arrays.length) {
        this.timeline.solar = async () => {
          const current = this.timeline;
          await this.popup.ensureWeather();
          if (this.timeline === current) this.queueReadings();
        };
      }
    }
    const cfg = this.config;
    const parts = [];
    const add = (id, kind, power, level) => {
      const part = cfg[id];
      if (part.show === false) return;
      const battery = kind === "battery", grid = kind === "grid";
      const color = kind === "home" ? (this.light ? "#b45213" : "#ff9f66") :
        grid ? themed(this.view.cfg, "grid", "color") : part.color;
      parts.push({ id, kind, power, level, color, capacity: battery ? this.capacityOf(id) : null, name: part.name, invert: !!part.invert, soc: part.soc,
        forecast: kind === "solar" && !!part.arrays.length,
        entity: battery ? part.power : part.entity, plus: battery ? part.discharge : grid ? part.import : null,
        minus: battery ? part.charge : grid ? part.export : null });
    };
    add("solar", "solar", state.solar);
    add("home", "home", state.home);
    add("ev", "ev", state.ev, state.evSoc);
    for (const id of batteryKeys(cfg)) {
      const part = cfg[id];
      add(id, "battery", state[id]?.power ?? this.signed(part, "power", "discharge", "charge"), state[id]?.soc ?? this.number(part.soc));
    }
    add("grid", "grid", state.offgrid ? 0 : state.grid);
    const home = parts.find(p => p.kind === "home");
    if (home && !home.entity) {
      const metered = p => p.entity || p.plus || p.minus;
      home.derived = parts.some(p => p.kind === "grid" && metered(p)) &&
        parts.every(p => p === home || p.kind === "ev" || metered(p));
    }
    const wanted = JSON.stringify(cfg.prices);
    if (wanted !== this.pricesKey) {
      this.pricesKey = wanted;
      this.prices = createPrices(cfg.prices, { hass: () => this._hass });
    }
    this.timeline.update(parts, this.popup.weatherData, { light: this.light, hour12: this.popup.hour12(), prices: this.prices, locale: this.locale,
      behind: (box) => this.classList.contains("efc-fill") ? this.view.behind(box) : inkRgb(themed(this.view.cfg, "look", "background")) });
  }

  render() {
    if (this.view.suspended) return;  // off the page: drawn again when it is back (connectedCallback)
    this.speak();
    this.syncFill();
    this.readingsPending = false;
    const state = this.readings();
    this.updateTimeline(state);
    if (state) {
      const weatherOn = this.effectiveWeatherEnabled();
      this.view.update({
        ...state, ...this.drawnReadings(state),
        home: state.home ?? this.timeline?.live?.home, // includes any extra metered packs
        weather: weatherOn ? state.weather : "clear",
        temperature: weatherOn ? state.temperature : null,
        wind: weatherOn ? state.wind : null,
        garage: this.switchedOn("garage"),
        lights: this.switchedOn("lights"),
        decorations: this.switchedOn("lights") && (this.local.decorations ?? true),
      });
    }
    if (this.batteryList.open && state) this.batteryList.update(this.view.cfg.battery1.name, this.listedBatteries(state), this.light);
    if (this.menuOpen) this.syncMenu();
    if (this.popup?.open) this.popup.refresh();
  }

  getCardSize() { return this.dailyEnabled() && !this.classList.contains("efc-fill") ? 15 : 7; }

  getGridOptions() { return { columns: 12, min_columns: 6, rows: "auto" }; }

  static getConfigForm() {
    const power = { entity: { domain: "sensor" } };
    const text = { text: {} };
    const color = (name) => ({ name, selector: text });
    const number = { number: { mode: "box", step: "any" } };
    const choice = (name, options) => ({ name, selector: { select: { mode: "dropdown", options: options.map(([value, label]) => ({ value, label })) } } });
    const named = (table) => Object.entries(table).map(([value, [label]]) => [value, label]);
    const time = { time: { no_second: true } };
    const times = (name, value, label) => ({ name, selector: { object: { multiple: true, label_field: "start", description_field: value, fields: {
      start: { label: "From", selector: time }, end: { label: "To", selector: time },
      days: { label: "Days", selector: { select: { mode: "dropdown", options: [{ value: "all", label: "Every day" }, { value: "workdays", label: "Monday to Friday" }, { value: "weekend", label: "Weekends" }] } } },
      [value]: { label, required: true, selector: number } } } } });
    const types = [["dynamic", "Dynamic: follows a price source"], ["fixed", "Fixed: one price"], ["tou", "Time-of-use: by the hour"], ["off", "Don't show"]];
    const inside = ({ name, selector }, label) => [name, { label, selector }];
    const periods = (name) => ({ name, selector: { object: { multiple: true, label_field: "type", description_field: "months", fields: Object.fromEntries([
      ["months", { label: "Months, such as 10-3 for October to March", selector: text }],
      ["since", { label: "Starting on a date (without months: for good)", selector: { date: {} } }],
      inside(choice("type", types), "Price type"), ["price", { label: LABELS.buy_fixed, selector: number }],
      inside(times("times", "price", "Price per kWh"), LABELS.buy_times),
      ["multiplier", { label: LABELS.buy_multiplier, selector: number }], ["offset", { label: LABELS.buy_offset, selector: number }],
      inside(times("fees", "fee", "Fee per kWh"), LABELS.buy_fees)]) } } });
    const more = (title, schema) => ({ type: "expandable", name: "", flatten: true, title, schema });
    const source = [choice("source", Object.entries(PRICE_SOURCES).filter(([, s]) => !s.server).map(([value, s]) => [value, s.name])),
      choice("zone", named(PRICE_ZONES)),
      choice("region", Object.entries(PRICE_REGIONS).map(([value, name]) => [value, `${name} (${value})`])),
      { name: "entity", label: "Price sensor", selector: { entity: { domain: ["sensor", "event", "input_number"] } } },
      { name: "sell_entity", selector: { entity: { domain: ["sensor", "event", "input_number"] } } },
      { name: "key", selector: { text: { type: "password" } } },
      more("Tariff, grid or your own API", [{ name: "product", selector: text }, { name: "sell_product", selector: text },
        choice("grid", named(PRICE_GRIDS)), { name: "location", selector: text }, { name: "url", selector: text }, { name: "unit", selector: text }]),
      choice("resolution", [["60", "Every hour"], ["30", "Every half hour"], ["15", "Every quarter of an hour"]])];
    return {
      schema: [
        { name: "title", selector: text },
        { name: "weather", selector: { entity: { domain: "weather" } } },
        { name: "temperature", selector: { entity: { domain: "sensor", device_class: "temperature" } } },
        { name: "offgrid", default: "no", selector: { select: { mode: "dropdown", custom_value: true, options: [
          { value: "no", label: "No" }, { value: "yes", label: "Yes" }] } } },
        { name: "garage", selector: { select: { mode: "dropdown", custom_value: true, options: [
          { value: "closed", label: "Off: shutter down" }, { value: "open", label: "On: the car and its wall charger" }] } } },
        { name: "car", default: "suv", selector: { select: { mode: "dropdown", options: [
          { value: "suv", label: "SUV" }, { value: "sedan", label: "Saloon (sedan)" }, { value: "executive", label: "Executive saloon (3D)" },
          { value: "hatchback", label: "Hatchback (3D)" }, { value: "mpv", label: "MPV / people carrier (3D)" }] } } },
        color("car_color"),
        { name: "car_finish", default: "metallic", selector: { select: { mode: "dropdown", options: [
          { value: "metallic", label: "Metallic" }, { value: "solid", label: "Solid" }, { value: "satin", label: "Satin" }] } } },
        { name: "lights", default: "on", selector: { select: { mode: "dropdown", custom_value: true, options: [
          { value: "on", label: "On" }, { value: "off", label: "Off" }] } } },
        { name: "effects", selector: { select: { mode: "dropdown", options: [
          { value: "auto", label: "Auto: asks on devices that struggle" }, { value: "high", label: "High" },
          { value: "medium", label: "Medium" }, { value: "low", label: "Low" }] } } },
        { name: "theme", selector: { select: { mode: "dropdown", options: [
          { value: "auto", label: "Auto: follows Home Assistant" }, { value: "dark", label: "Dark" }, { value: "light", label: "Light" }] } } },
        { name: "scene", default: "2d", selector: { select: { mode: "dropdown", options: [
          { value: "2d", label: "Picture" }, { value: "3d", label: "3D scene (beta, WebGL 2)" }] } } },
        { name: "popup", default: true, selector: { boolean: {} } },
        { name: "daily_charts", default: false, selector: { boolean: {} } },
        { name: "time_format", default: "auto", selector: { select: { mode: "dropdown", options: [
          { value: "auto", label: "Auto: follows Home Assistant" }, { value: "24", label: "24-hour (14:00)" }, { value: "12", label: "12-hour (2:00 PM)" }] } } },
        { ...choice("language", [["auto", "Auto: follows Home Assistant"], ...localeChoices()]), default: "auto" },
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
        { type: "expandable", name: "prices", title: "Energy prices (in the daily charts)", schema: [
          ...["buy", "sell"].map(side => choice(side, types)),
          ...source,
          ...["buy", "sell"].map(side => more(side === "buy" ? "From grid: what you pay" : "To grid: what you get", [
            ...["multiplier", "offset"].map(name => ({ name: `${side}_${name}`, selector: number })), times(`${side}_fees`, "fee", "Fee per kWh"),
            ...(side === "sell" ? [{ name: "sell_zero_floor", default: false, selector: { boolean: {} } }] : []),
            { name: `${side}_fixed`, selector: number }, times(`${side}_times`, "price", "Price per kWh"), periods(`${side}_periods`),
            ...(side === "sell" ? [{ type: "expandable", name: "sell_from", title: "Dynamic: a source of its own (without one, the same)", schema: source }] : [])])),
          { name: "currency", selector: text }] },
        { type: "expandable", name: "home", title: "Home", schema: [
          { name: "entity", selector: power }, { name: "name", selector: text },
          { name: "extras", selector: { object: { multiple: true, label_field: "name", description_field: "entity", fields: {
            name: { label: "Name", selector: text }, entity: { label: "Power sensor", required: true, selector: power },
            invert: { label: "Flip the sign", selector: { boolean: {} } } } } } }] },
        { type: "expandable", name: "ev", title: "EV (the car behind the garage door)", schema: [
          { name: "entity", selector: power }, { name: "soc", selector: power }, { name: "invert", selector: { boolean: {} } },
          { name: "name", selector: text }, color("color")] },
        { type: "expandable", name: "batteries", title: "Several batteries", schema: [
          { name: "separate", default: false, selector: { boolean: {} } },
          { name: "name", label: "Name (shown as Name × 3)", selector: text }, color("color")] },
        ...[1, 2, 3, 4].map((n) => ({ type: "expandable", name: `battery${n}`, title: `Battery ${n}`, schema: [
          { name: "show", selector: { boolean: {} } }, { name: "power", selector: power }, { name: "soc", selector: power },
          { name: "discharge", selector: power }, { name: "charge", selector: power },
          { name: "invert", selector: { boolean: {} } }, { name: "name", selector: text },
          { name: "capacity", selector: text }, { name: "capacity_sensor", selector: power }, { name: "capacity_voltage", selector: number },
          color("color"), ...(n > 2 ? [] : [color("body"), color("face")])] })),
        { type: "expandable", name: "look", title: "House colours", schema: [
          color("glass"), color("roof"), color("wall"), color("window"), color("background")] },
      ],
      computeLabel: (s) => s.label ?? LABELS[s.name] ?? undefined,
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
  separate: "Show two batteries separately", capacity: "Capacity (kWh or Ah)", capacity_sensor: "Capacity sensor, such as the BMS's", capacity_voltage: "Nominal voltage, for a capacity in Ah",
  source: "Where the prices come from", zone: "Country or zone (Europe)", region: "Area (UK suppliers)", sell_entity: "To grid: a price sensor of its own (without one, the same price)",
  key: "API key or token", product: "Tariff's product code (UK suppliers), or PG&E's rate", sell_product: "Export tariff's product code (UK suppliers)",
  grid: "Grid operator (Grid Status)", location: "Pricing location (Grid Status), or PG&E's circuit", url: "Address of your own API", unit: "Its unit, such as EUR/MWh",
  currency: "Currency, such as PLN (without one, the country's)", resolution: "A price for", buy_multiplier: "Dynamic: multiplier", buy_offset: "Dynamic: fixed fee per kWh",
  buy: "From grid", sell: "To grid", buy_times: "Time-of-use: the times and their prices", sell_times: "Time-of-use: the times and their prices",
  buy_periods: "Seasons, or a new price from a date", sell_periods: "Seasons, or a new price from a date",
  buy_fees: "Dynamic: fees that go by the hour", sell_fees: "Dynamic: fees that go by the hour",
  buy_fixed: "Fixed price, or the price at any other time", sell_multiplier: "Dynamic: multiplier", sell_offset: "Dynamic: fixed fee per kWh", sell_fixed: "Fixed price, or the price at any other time", sell_zero_floor: "Dynamic: never below zero",
  daily_charts: "Daily charts", language: "Language",
  offgrid: "Off-grid",
  voltage: "Utility-side AC voltage sensor (V)",
  title: "Title", weather: "Weather entity", temperature: "Outdoor temperature sensor (optional)", garage: "Garage (or a cover, switch or light entity; tap the shutter to toggle)", car: "Car in the garage", car_color: "Car colour (#rrggbb, in the 3D scene)", car_finish: "Car paint type (in the 3D scene)", lights: "House lights (or a light or switch entity; tap the window to toggle)", scene: "Picture or 3D scene", effects: "Detail", theme: "Theme", popup: "Details popup", time_format: "Time format", arrays: "Solar arrays (for expected generation)", entity: "Power sensor", import: "Import sensor (instead of one signed sensor)",
  export: "Export sensor", invert: "Flip the sign", name: "Name", color: "Flow colour (#rrggbb)", show: "Show in picture",
  power: "Power sensor", soc: "Charge (%) sensor", discharge: "Discharge sensor (instead of one signed sensor)",
  charge: "Charge sensor", body: "Body colour (#rrggbb)", face: "Glass cover colour (#rrggbb)", glass: "Solar glass", roof: "Roof", wall: "Wall",
  window: "Window", background: "Background", extras: "Other loads (listed above home)",
};
const HELPERS = {
  separate: "Otherwise one battery stands for all, with their average charge and total power, and a tap on it lists them. Three or more are always one.",
  capacity: "Such as 13.5 kWh or 280 Ah. The average charge of several batteries goes by it.",
  capacity_sensor: "What the battery holds when full, not what is left in it. Used instead of the capacity above while it has a reading.",
  capacity_voltage: "51.2 V without one.",
  source: "Shown as two dashed lines over the grid's daily chart. For Nord Pool, ENTSO-E, EPEX Spot, Amber and others, pick their price sensor.",
  key: "Tibber, Grid Status or your own API. Anyone who can open this dashboard can read it.",
  buy_multiplier: "You pay: price × multiplier + fixed fee. VAT of 23% is 1.23.",
  buy_offset: "Network fees and the seller's margin, in the currency's main unit: 0.05 is 5 cents or 5p. A negative one is taken off.",
  buy_fees: "Such as a network fee by the time of day, instead of the fixed one. The first line that fits an hour sets its fee.",
  buy_times: "The first line that fits an hour sets its price.", sell_times: "The first line that fits an hour sets its price.",
  buy_periods: "A price of any type for some months of the year, or from a date on. For a dynamic one, what you leave empty is as above.",
  sell_periods: "A price of any type for some months of the year, or from a date on. For a dynamic one, what you leave empty is as above.",
  sell_zero_floor: "For a contract that pays nothing, rather than charging you, when the price is negative.",
  url: "Answers with JSON: a list of { start, price } or { start, buy, sell }. {date}, {start}, {end} and {key} are filled in.",
  daily_charts: "Show daily energy history in the 3D scene. Tap a chart to enlarge it, hold to inspect or swipe to change day.",
  offgrid: "Choose Yes to show the grid disconnected, or enter a binary sensor that turns on while off-grid.",
  temperature: "Above 30 °C the air shimmers; snow lies at 0 °C and below; without snow, frost settles on the ground and the panels below 0 °C, fully at -10 °C. Icicles hang from -5 °C. Without a sensor the weather entity's temperature is used.",
  effects: "Auto asks on a device where the animation is choppy, and keeps the answer there.",
  popup: "Show history charts and weather/solar forecasts when you tap a label or the sky. Turn off to open Home Assistant's own entity dialog.",
  time_format: "Clock style used in popup charts and weather forecasts.",
  language: "Of the words on the card, its dates and its numbers. This editor stays in English.",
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
