// Several batteries as one: the house shows a single battery with their total, and a tap on it (or on its label) lists
// them one under another. How full it is goes by what each can hold; power is what they give or take together.
import { say, headline } from "./locale.js";
import { kw, flow } from "./view.js";

// A capacity in Ah needs a voltage to stand next to one in kWh: that of 16 LiFePO4 cells, unless the config gives one.
export const NOMINAL_VOLTS = 51.2;
const CAPACITY_UNITS = { wh: .001, kwh: 1, mwh: 1000 };

// A capacity in kWh, or null: from a number (kWh, unless `unit` says otherwise) or a text with its unit, such as
// "13.5 kWh", "280 Ah" or "9800 Wh".
export function capacityKwh(value, volts, unit = "") {
  const [, digits, own] = /^\s*(\d*[.,]?\d+)\s*([a-z]*)\s*$/i.exec(String(value ?? "")) || [];
  if (!digits) return null;
  const u = (own || unit || "kWh").trim().toLowerCase(), v = Number(volts) > 0 ? Number(volts) : NOMINAL_VOLTS;
  const kwh = Number(digits.replace(",", ".")) * (u === "ah" ? v / 1000 : u === "mah" ? v / 1e6 : CAPACITY_UNITS[u] ?? NaN);
  return kwh > 0 ? kwh : null;
}

// The config's batteries in the order of their numbers, those not shown left out.
export const BATTERY_KEY = /^battery[1-9]\d*$/;
export const batteryKeys = (cfg) => Object.keys(cfg).filter((key) => BATTERY_KEY.test(key) && cfg[key].show !== false)
  .sort((a, b) => a.slice(7) - b.slice(7));

const read = (v) => Number.isFinite(v ?? NaN);

// Batteries, each { power (W, + gives out), soc (%), capacity (kWh) }, as one. A battery without a charge reading is
// left out of the average; with a capacity missing among the rest they all count the same. partial: a battery's power
// is not known, so neither is what the home uses, where that is worked out from it. between: what some give while others
// take, which their total hides (view.js, batteryToBattery).
export function oneBattery(packs) {
  const powered = packs.filter((p) => read(p.power)), charged = packs.filter((p) => read(p.soc));
  const weighed = charged.every((p) => p.capacity > 0), weight = (p) => (weighed ? p.capacity : 1);
  const all = charged.reduce((sum, p) => sum + weight(p), 0), sum = (way) => powered.reduce((s, p) => s + Math.max(0, way * p.power), 0);
  return {
    power: powered.length ? powered.reduce((sum, p) => sum + p.power, 0) : null,
    soc: all ? charged.reduce((sum, p) => sum + p.soc * weight(p), 0) / all : null,
    partial: powered.length < packs.length,
    between: Math.min(sum(1), sum(-1)),
  };
}

// The config's `batteries`: { separate, name, color }. They are drawn as one; up to two can stand separately instead.
export function batteryGroup(config) {
  const c = config && typeof config === "object" ? config : {};
  return { separate: ["true", "yes", "on"].includes(String(c.separate ?? "").trim().toLowerCase()),
    name: String(c.name ?? "").trim(), color: c.color };
}
export const groupsBatteries = (separate, count) => count > (separate ? 2 : 1);

// "Battery × 3": the config's own name for them, or the word in the card's language, which numbers them otherwise.
export const groupName = (name, count) =>
  `${name || headline(say("Battery {n}", { n: "" }).replace(/^[\s.]+|\s+$/g, ""))} × ${count}`;

const LIST_CSS = `
  :host { position:absolute; left:0; top:0; z-index:11; box-sizing:border-box; overflow:auto; overscroll-behavior:contain;
    max-width:calc(100% - 16px); padding:5px; border-radius:14px; background:#1d2025; border:1px solid #2e3239;
    box-shadow:0 10px 28px rgba(0,0,0,.34); color:#eceae6; font:500 14px/1.2 system-ui,-apple-system,sans-serif;
    animation:open .16s ease-out; -webkit-user-select:none; user-select:none }
  :host([hidden]) { display:none }
  :host([light]) { background:#fff; border-color:#e1e3e8; color:#14171c; box-shadow:0 10px 28px rgba(20,23,28,.18) }
  @keyframes open { from { opacity:0; transform:translateY(-6px) } }
  @media (prefers-reduced-motion:reduce) { :host { animation:none } }
  .rows { display:grid; grid-template-columns:auto minmax(0,1fr) auto auto auto }
  .row { display:grid; grid-column:1/-1; grid-template-columns:subgrid; column-gap:9px; align-items:center; min-height:38px;
    box-sizing:border-box; padding:0 9px; border:0; border-radius:9px; background:none; color:inherit; font:inherit; text-align:left;
    font-variant-numeric:tabular-nums; -webkit-tap-highlight-color:transparent }
  button.row { cursor:pointer; touch-action:manipulation }
  button.row:is(:hover,:focus-visible) { background:rgba(128,128,128,.16); outline:none }
  i { width:9px; height:9px; border-radius:50%; background:var(--c) }
  .name { overflow:hidden; text-overflow:ellipsis; white-space:nowrap }
  .soc, .power { text-align:right; white-space:nowrap }
  .soc { font-weight:600; padding-left:6px }
  .idle { opacity:.62 }
  .way { width:10px; color:var(--c); font-size:10px }`;

// The list itself, over the picture (host) at the label it opens from (anchor gives it). A tap on a battery picks it; a
// tap anywhere else, or Escape, folds the list away, and one on the picture itself (stage) does nothing more than that.
export class BatteryList {
  constructor(host, stage, anchor, pick) {
    Object.assign(this, { host, stage, anchor, pick, open: false });
    this.el = document.createElement("div");
    this.el.hidden = true;
    this.el.attachShadow({ mode: "open" }).innerHTML = `<style>${LIST_CSS}</style><div class="rows" role="group"></div>`;
    this.rows = this.el.shadowRoot.querySelector(".rows");
    this.rows.addEventListener("click", (e) => {
      e.stopPropagation();  // the picture under the list has taps of its own
      const id = e.target.closest("button")?.dataset.id;
      if (!id) return;
      this.close();
      this.pick(id);
    });
    host.append(this.el);
    // A finger that moves on scrolls the page or swipes a chart: not a tap. Safari sends no click for a tap on empty
    // page, so the pointer itself is watched, and a click for what the keyboard presses.
    this.outside = (e) => {
      if (e.type === "pointerdown") { this.down = [e.clientX, e.clientY]; return; }
      const path = e.composedPath(), picture = path.includes(this.stage);
      if (path.includes(this.el) || (picture && e.type === "pointerup")) return;  // its click follows
      if (picture) e.stopPropagation();
      if (e.type === "pointerup" && this.down && Math.hypot(e.clientX - this.down[0], e.clientY - this.down[1]) > 10) return;
      this.close();
    };
    this.key = (e) => { if (e.key === "Escape") this.close(); };
    this.resizer = typeof ResizeObserver === "function" ? new ResizeObserver(() => this.place()) : null;
  }

  // batteries: { id, name, color, power, soc, opens }
  show(title, batteries, light) {
    this.update(title, batteries, light);
    if (this.open) return;
    this.open = true;
    this.down = null;
    this.el.hidden = false;
    this.el.scrollTop = 0;
    this.place();
    for (const type of ["pointerdown", "pointerup", "click"]) window.addEventListener(type, this.outside, true);
    window.addEventListener("keydown", this.key);
    this.resizer?.observe(this.host);
  }

  close() {
    if (!this.open) return;
    this.open = false;
    this.el.hidden = true;
    for (const type of ["pointerdown", "pointerup", "click"]) window.removeEventListener(type, this.outside, true);
    window.removeEventListener("keydown", this.key);
    this.resizer?.disconnect();
  }

  // The rows are kept while the batteries are the same ones, so a reading that comes in never takes one from under a finger.
  update(title, batteries, light) {
    this.el.toggleAttribute("light", !!light);
    this.rows.setAttribute("aria-label", title);
    const key = JSON.stringify(batteries.map((b) => [b.id, b.opens]));
    if (key !== this.rowsKey) {
      this.rowsKey = key;
      this.rows.replaceChildren(...batteries.map((b) => {
        const row = document.createElement(b.opens ? "button" : "div");
        row.className = "row";
        if (b.opens) { row.type = "button"; row.dataset.id = b.id; }
        row.innerHTML = '<i></i><span class="name"></span><span class="soc"></span><span class="power"></span><span class="way"></span>';
        return row;
      }));
    }
    batteries.forEach((b, i) => {
      const row = this.rows.children[i], [, name, soc, power, way] = row.children, w = flow(b.power);
      row.style.setProperty("--c", b.color);
      for (const [el, text] of [[name, b.name], [soc, read(b.soc) ? `${Math.round(b.soc)}%` : "–"], [power, kw(b.power)],
        [way, w ? (w < 0 ? "▲" : "▼") : ""]]) if (el.textContent !== text) el.textContent = text;  // as on the label: ▲ charges
      power.classList.toggle("idle", !w);
    });
  }

  // Under the label, or over it where the picture ends too soon below. It stays put while it is open: the label may
  // drift with the camera, a row under a finger must not.
  place() {
    const label = this.anchor()?.getBoundingClientRect(), box = this.host.getBoundingClientRect();
    if (!label?.width || !box.width) return;
    const style = getComputedStyle(this.host), edge = 8;
    const foot = box.height - edge - (parseFloat(style.getPropertyValue("--efc-fill-foot")) || 0);
    this.el.style.maxHeight = `${Math.max(80, foot - edge)}px`;
    const { offsetWidth: w, offsetHeight: h } = this.el, top = label.top - box.top, below = label.bottom - box.top + 4;
    const left = (label.left + label.right) / 2 - box.left - w / 2;
    this.el.style.left = `${Math.round(Math.max(edge, Math.min(left, box.width - w - edge)))}px`;
    this.el.style.top = `${Math.round(Math.max(edge, below + h <= foot ? below : Math.min(foot - h, top - 4)))}px`;
  }
}
