// One daily history surface for the Home Assistant card and dashboards using createView().
// Adapters supply signed watts and percentages, sampled every five minutes (epoch seconds).
import { resampleHaDay, entityScale, combineDayPairs, popAddDays, popToday, popEsc, fmtPopupClock, fmtPopupHourTick, nicePowerScale, smoothPath, wxIconSvg, POPUP_BUCKET_S } from "./popup.js";

const DAILY_CSS = `
:host {
  display:block; position:absolute; z-index:2; container-type:size; transform:translateZ(0);
  --ink:#f6f7fa; --quiet:#c4cad4; --rule:rgba(226,234,248,.18); --soft:rgba(226,234,248,.1);
  --yellow:#f5c75d; --green:#77db9e; --forecast:#ffb471;
  font-family:inherit; font-variant-numeric:tabular-nums; line-height:1.2; letter-spacing:normal;
  text-align:left; user-select:none; -webkit-user-select:none; -webkit-touch-callout:none;
}
:host([hidden]) { display:none }
:host(.light) {
  --ink:#13253a; --quiet:#34485f; --rule:#263b5938; --soft:#263b591b;
  --yellow:#aa6600; --green:#08784c; --forecast:#b35400;
}
* { box-sizing:border-box }
[hidden] { display:none!important }
.daily {
  height:100%; display:flex; flex-direction:column; color:var(--ink);
  --cap:clamp(104px,24cqw,164px); --fine:clamp(11px,2.52cqw,15px);
  font-size:clamp(12px,2.96cqw,18px);
}
button { padding:0; margin:0; border:0; background:none; border-radius:0; box-shadow:none; cursor:pointer;
  font:inherit; color:inherit; text-align:inherit; touch-action:manipulation; -webkit-tap-highlight-color:transparent }
button:focus-visible { outline:2px solid currentColor; outline-offset:-2px; border-radius:5px }
header { display:flex; align-items:center; gap:.3em; margin:0 0 .65em -.6em; min-height:2.7em }
header button { width:2.2em; height:2.7em; display:grid; place-items:center; font-size:1em }
header button::after { content:""; width:.56em; height:.56em; border:solid currentColor; border-width:0 1.65px 1.65px 0; transform:rotate(-45deg) }
header button:first-child::after { transform:rotate(135deg) }
header button:disabled { opacity:.28; cursor:default }
header strong { font-weight:670; font-size:1.5em; letter-spacing:-.035em }
header time { font-size:.94em; color:var(--quiet); margin-left:.45em }
@container (width < 395px) { :host([readings]) header time { display:none } }
@container (height < 330px) { header { margin-bottom:0 } }
@media (pointer:coarse) { header button { min-width:44px; min-height:44px } }
.pages { position:relative; flex:1; min-height:0; overflow:hidden; margin-inline:-6px; touch-action:pan-y; overscroll-behavior-x:contain }
.page { position:absolute; inset:0 6px; min-width:0; display:flex; flex-direction:column }
.viewport {
  min-height:0; position:relative; margin-inline:-5px; overflow-x:hidden; overflow-y:auto; overflow-anchor:none;
  scrollbar-width:thin; scrollbar-color:color-mix(in srgb,var(--ink) 27%,transparent) transparent;
  mask-image:linear-gradient(transparent,black var(--top,0px),black calc(100% - var(--bottom,0px)),transparent);
}
.viewport:hover { scrollbar-color:color-mix(in srgb,var(--ink) 46%,transparent) transparent }
.viewport::-webkit-scrollbar { width:4px }
.viewport::-webkit-scrollbar-thumb { background:var(--rule); border-radius:8px }
.stack { position:relative; isolation:isolate; margin-inline:5px }
.viewport .stack { overflow:clip }
.guides { position:absolute; inset:5px 0 5px var(--cap); z-index:-1; pointer-events:none }
.guides i,.cursor { position:absolute; top:0; height:100%; width:1px; transform:translateX(-.5px) }
.guides i { background:repeating-linear-gradient(var(--rule) 0 2px,transparent 2px 6px) }
.cursor { background:color-mix(in srgb,var(--ink) 25%,transparent) }
.holding .cursor { background:color-mix(in srgb,var(--ink) 64%,transparent) }
.axis { height:2.1em; flex:none; position:relative; margin-left:var(--cap); font-size:var(--fine); color:var(--quiet) }
.axis span,.axis b { position:absolute; bottom:.35em; transform:translateX(-50%); white-space:nowrap }
.axis span:first-child { transform:none }
.axis .end { transform:translateX(-100%) }
.axis b { color:var(--ink); font-weight:650 }
.row {
  position:relative; width:100%; display:grid; grid-template-columns:var(--cap) minmax(0,1fr);
  touch-action:pan-y; --pad:7px; --lead:-.65em;
}
.row>* { pointer-events:none }
.caption { position:relative; overflow:hidden; white-space:nowrap; line-height:1.16 }
.name,.summary,.focus,.value { position:absolute; left:0; top:50%; max-width:calc(100% - 5px) }
.name { font-weight:610; transform:translateY(calc(-50% + var(--lead))); overflow:hidden; text-overflow:ellipsis }
.soc .name { font-weight:490; color:var(--quiet) }
.summary,.value { color:var(--quiet); font-size:var(--fine); transform:translateY(.2em) }
.soc :is(.summary,.value) { color:var(--tone); font-weight:650 }
.pair { display:inline-flex; gap:.42em; align-items:center; letter-spacing:-.02em }
.pair small { font-size:.94em }
.in { color:var(--ink) }
.out,.grid .low,.grid .detail span:last-child,.grid.exporting :is(.value,.focus b) { color:var(--green) }
.grid:not(.exporting) .detail span:only-child { color:var(--quiet) }
.focus,.limits,.extra,.value { opacity:0 }
.focus { transform:translateY(-.7em) }
.focus b { display:block; font-size:1.22em; letter-spacing:-.02em; color:var(--tone); font-weight:640 }
.focus .detail { display:grid; gap:.15em; margin-top:.42em; font-size:var(--fine); color:var(--quiet) }
.open { --lead:-2.12em; --pad:22px }
.open :is(.focus,.limits,.extra) { opacity:1 }
.open .focus { transform:translateY(-1.1em) }
.signed.open { --lead:-2.35em }
.signed.open .focus { transform:translateY(-1.36em) }
.open .summary,.tight:not(.grid) .summary,.holding .summary { opacity:0 }
.tight { opacity:.75; --pad:5px }
.tight:not(.grid) { --lead:0em }
.tight.grid { font-size:min(1em,14px); --fine:clamp(11px,2.52cqw,12px) }
.tight:hover,.row:focus-visible,.holding .row { opacity:1 }
.holding .row:not(.open) .value { opacity:1 }
.holding .row:not(.open) .name { transform:translateY(-109%); transition:none }
.plot { position:relative; min-height:0; margin-block:var(--pad) }
svg.trace { position:absolute; inset:0; width:100%; height:100%; overflow:visible; display:block; fill:none }
.trace path { vector-effect:non-scaling-stroke; stroke-linecap:round; stroke-linejoin:round }
.zero { position:absolute; left:0; right:0; height:1px; background:var(--soft) }
.signed .zero { background:var(--rule) }
.zero i { position:absolute; transform:translate(-50%,-30%); width:2px; height:2px; border-radius:50%; background:var(--rule) }
.zero .main { background:color-mix(in srgb,var(--ink) 42%,transparent); width:2.5px; height:2.5px }
.limits { position:absolute; inset-inline:0; display:flex; justify-content:space-between; color:var(--quiet); font-size:var(--fine); font-weight:500 }
.high { bottom:calc(100% + 4px) }
.low { top:calc(100% + 4px) }
.forecast-key::before { content:""; display:inline-block; width:1.15em; margin-right:.35em; vertical-align:middle; border-top:1.6px dashed var(--forecast) }
.dot { position:absolute; transform:translate(-50%,-50%); width:6px; height:6px; border-radius:100%; background:white; border:1.5px solid var(--dot); z-index:1 }
.dot::before,.dot::after { content:""; position:absolute; inset:-5px; border-radius:50%; background:var(--dot); opacity:.22; pointer-events:none }
.dot::after { inset:-7px; opacity:0 }
.holding .dot { width:8px; height:8px }
@keyframes ring { 0% { transform:scale(.36); opacity:.5 } 72%,100% { transform:scale(1.75); opacity:0 } }
@keyframes halo { 0%,100% { transform:scale(.78); opacity:.15 } 50% { transform:scale(1.12); opacity:.32 } }
@media (prefers-reduced-motion:no-preference) {
  .today:not(.holding) .dot::after { animation:ring 2.6s cubic-bezier(.16,1,.3,1) var(--beat) infinite }
  .today:not(.holding) .dot::before { animation:halo 2.6s ease-in-out var(--beat) infinite }
  .motion { --ease:440ms cubic-bezier(.36,0,.18,1) }
  .motion .row { transition:height var(--ease),opacity .32s ease }
  .motion .plot { transition:margin var(--ease) }
  .motion .name { transition:transform var(--ease) }
  .motion :is(.focus,.limits,.extra,.summary) { transition:transform var(--ease),opacity .16s ease }
  .motion .open :is(.focus,.limits,.extra),.motion .row:not(.open,.tight) .summary { transition-delay:0s,.16s }
  .motion .holding .summary { transition:none }
}
.forecast { --cap:0px; justify-content:space-evenly }
.forecast .stack { height:46%; display:flex; flex-direction:column }
.forecast .plot { flex:1; --pad:18px }
.forecast .extra,.forecast .limits { opacity:1 }
.forecast .axis { margin-left:0 }
.forecast .guides { bottom:2em }
.forecast .topline,.weather { display:flex; align-items:center; justify-content:space-between; gap:1em }
.topline b { display:block; font-weight:640; font-size:1.9em; color:var(--yellow); letter-spacing:-.03em }
.topline small { font-size:1em; color:var(--quiet); text-align:right; line-height:1.5 }
.weather { justify-content:space-around; font-size:var(--fine); color:var(--quiet) }
.weather span { display:grid; justify-items:center; gap:.45em }
.weather svg { width:1.8em; height:1.8em; stroke:currentColor; fill:none }
.empty { margin:auto; color:var(--quiet) }
`;

const dailyEmpty = [];
const dailyClamp = (x, lo, hi) => Math.max(lo, Math.min(x, hi));
const dailyWatts = (v) => Math.abs(v) < 1000 ? Math.round(Math.abs(v)) + " W" : (Math.abs(v) / 1000).toFixed(1) + " kW";
const dailyKwh = (v) => v.toFixed(1) + " kWh";
const dailySigned = (kind) => ["ev", "battery", "grid"].includes(kind);
const dailySides = { grid: ["Import", "Export"], battery: ["Discharge", "Charge"], ev: ["Charge", "Discharge"] };
const dailyDirection = (kind, v) => !Number.isFinite(v) ? "–" : Math.abs(v) < 25 ? "Idle" :
  ({ grid: ["Importing", "Exporting"], battery: ["Discharging", "Charging"], ev: ["Charging", "Discharging"] })[kind][Number(v < 0)];
const dailyReduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export function dailyTotals(points, end) {
  let pos = 0, neg = 0, peak = 0;
  for (const [t, v] of points) {
    const hours = dailyClamp(end - t, 0, POPUP_BUCKET_S) / 3600;
    pos += Math.max(0, v) * hours / 1000;
    neg += Math.max(0, -v) * hours / 1000;
    peak = Math.max(peak, Math.abs(v));
  }
  return { pos, neg, peak };
}

// Match the house's power balance when there is no dedicated home meter.
// A charging car consumes power separately from the home. V2H contributes it.
export function dailyHome(inputs, read) {
  let watts = 0;
  for (const { id, kind } of inputs) {
    const value = read(id);
    if (!Number.isFinite(value)) return null;
    watts += kind === "ev" ? -value : value;
  }
  return Math.max(0, watts);
}

// One HA recorder query for all visible series, even with separate import/export sensors.
export async function dailyHaHistory(hass, rows, start, end) {
  const ids = [...new Set(rows.flatMap(r => [r.entity, r.plus, r.minus]).filter(Boolean))];
  if (!ids.length || !hass || end <= start) return {};
  const result = await hass.callWS({ type: "history/history_during_period", entity_ids: ids,
    start_time: new Date(start * 1000).toISOString(), end_time: new Date(end * 1000).toISOString(),
    minimal_response: true, no_attributes: true, significant_changes_only: false });
  const data = Object.fromEntries(rows.map(r => {
    const series = (id, invert = false) => id ? resampleHaDay(result?.[id], start, end, end,
      { ...entityScale(hass, id, r.kind === "soc" ? "raw" : "power"), invert, abs: r.kind === "solar" }) : [];
    return [r.id, r.entity ? series(r.entity, r.invert) : combineDayPairs(series(r.plus), series(r.minus), r.invert)];
  }));
  const home = rows.find(r => r.derived);
  if (home) {
    const inputs = rows.filter(r => r.kind !== "soc" && r !== home);
    const byTime = Object.fromEntries(inputs.map(r => [r.id, new Map(data[r.id])]));
    for (const [t] of data.grid) {
      const value = dailyHome(inputs, id => byTime[id].get(t));
      if (value !== null) data[home.id].push([t, value]);
    }
  }
  return data;
}

function dailyForecast(weather, start, end) {
  const pts = (weather?.solar?.points || []).filter(([t, v]) => t >= start && t < end && Number.isFinite(v));
  const d = new Date(start * 1000);
  const date = [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, "0")).join("-");
  const page = weather?.dayPages?.find(p => p.date === date);
  return { pts, sky: page?.sky || [], kwh: page?.solar ?? weather?.solar?.days?.[date], text: page?.text };
}

function dailySummary(row, forecast, end) {
  const { spec, points, live } = row, { kind } = spec;
  const { pos, neg, peak } = dailyTotals(points, end);
  const value = live ?? points.at(-1)?.[1];
  const level = v => Number.isFinite(v) ? Math.round(v) + "%" : "–";
  if (kind === "soc") {
    const details = points.length ? ["Low " + level(Math.min(...points.map(p => p[1]))), "High " + level(Math.max(...points.map(p => p[1])))] : [];
    return [level(value), level(value), details];
  }
  if (!points.length) return ["–", Number.isFinite(live) ? dailyWatts(live) : "–", ["No history"]];
  if (dailySigned(kind)) {
    const direction = dailyDirection(kind, value);
    const summary = kind === "grid"
      ? `<span class="pair" aria-label="Imported ${dailyKwh(pos)}, exported ${dailyKwh(neg)}"><span class="in">↓${pos.toFixed(1)}</span><span class="out">↑${neg.toFixed(1)}</span><small>kWh</small></span>`
      : direction;
    const [incoming, outgoing] = kind === "battery" ? [neg, pos] : [pos, neg];
    return [summary, dailyWatts(value), [direction, "↓ " + dailyKwh(incoming), "↑ " + dailyKwh(outgoing)]];
  }
  return [dailyKwh(pos), dailyKwh(pos), kind === "solar" && Number.isFinite(forecast.kwh)
    ? ["Forecast", dailyKwh(forecast.kwh)] : ["Peak", dailyWatts(peak)]];
}

// Geometry lives in a fixed coordinate space. Resizing rows only changes the viewport,
// never the paths, the cursor, the pulse phase, or the DOM under a captured pointer.
function dailyPlot(row, page, index) {
  const { spec, points, live, plot } = row;
  const { kind } = spec, { start, end, forecast, future } = page;
  const signed = dailySigned(kind), solar = kind === "solar", soc = kind === "soc";
  const expected = solar ? forecast.pts : [];
  const samples = points.slice();
  if (Number.isFinite(live)) samples.push([page.now, live]);
  const values = [...samples, ...expected].map(p => p[1]);
  const { lo, hi } = soc ? { lo: 0, hi: 100 } : nicePowerScale(values, signed);
  const x = t => Math.round((t - start) / (end - start) * 10000) / 10;
  const y = v => Math.round(1000 * dailyClamp((hi - v) / (hi - lo), 0, 1)) / 10;
  const zero = y(0), id = "day-" + start + "-" + index;
  row.y = y;
  const neg = kind === "grid" || kind === "ev" ? "var(--green)" : "var(--tone)";
  row.negative = neg;
  const split = zero + "%";
  const grad = (name, stops) => `<linearGradient id="${id}${name}" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="0" y2="100">${stops.map(([at, ink, o]) => `<stop offset="${at}" stop-color="${ink}" stop-opacity="${o}"/>`).join("")}</linearGradient>`;
  const tone = "var(--tone)";
  const defs = grad("fill", [[0, tone, .38], [split, tone, .03], [split, neg, .03], [1, neg, .38]]) +
    grad("line", [[split, tone, 1], [split, neg, 1]]);
  let trace = "", area = "", last, lastV;
  for (const [t, raw] of samples) {
    const v = !soc && Math.abs(raw) < 25 ? 0 : raw;
    const xy = x(t) + " " + y(v), gap = last == null || t - last > POPUP_BUCKET_S * 1.5;
    if (gap && last != null) area += "L" + x(last) + " " + zero + "Z";
    area += (gap ? "M" + x(t) + " " + zero : "") + "L" + xy;
    trace += (gap || (!soc && !v && !lastV) ? "M" : "L") + xy;
    last = t; lastV = v;
  }
  if (last != null) area += "L" + x(last) + " " + zero + "Z";
  const curve = smoothPath(expected.map(([t, v]) => [x(t), y(v)]));
  const clouds = solar ? smoothPath(forecast.sky.filter(([, c]) => Number.isFinite(c)).map(([t, c]) => [x(t), 100 - c])) : "";
  const sides = dailySides[kind];
  const upper = sides?.[0] ?? (curve ? '<span class="forecast-key">Forecast</span>' : "");
  const lower = sides?.[1] ?? (clouds ? "Cloud cover" : "");
  const ticks = [];
  for (let t = start + 3600; t < end; t += 3600) {
    ticks.push(`<i class="${new Date(t * 1000).getHours() % 6 ? "" : "main"}" style="left:${x(t)/10}%"></i>`);
  }
  // Keep the marker attached so frequent live updates never restart its animation.
  if (!row.graph) {
    row.graph = document.createElement("span");
    plot.append(row.graph, row.dot);
  }
  row.graph.innerHTML = `<span class="zero" style="top:${zero}%">${ticks.join("")}</span>
    <svg class="trace" viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true">
      <defs>${defs}</defs>
      <g class="extra"><path d="M0 0H1000${signed ? "M0 100H1000" : "M0 50H1000"}" stroke="var(--soft)"/>
        ${clouds ? `<path d="${clouds}" stroke="currentColor" opacity=".32"/>` : ""}</g>
      ${area ? `<path d="${area}" fill="url(#${id}fill)"/>` : ""}
      ${curve ? `<path d="${curve}" stroke="var(--forecast)" stroke-width="1.6" stroke-dasharray="4 3" opacity=".86"/>` : ""}
      ${trace ? `<path d="${trace}" stroke="url(#${id}line)" stroke-width="1.45"/>` : ""}
    </svg>
    <span class="limits high"><span>${upper}</span><span>${soc ? "100%" : dailyWatts(hi)}</span></span>
    <span class="limits low"><span>${lower}</span><span>${soc ? "0%" : lo ? "−" + dailyWatts(lo) : "0"}</span></span>`;
}

export class DailyTimeline {
  constructor(host, load) {
    this.host = host;
    this.load = load;
    this.root = host.shadowRoot || host.attachShadow({ mode: "open" });
    this.root.innerHTML = `<style>${DAILY_CSS}</style><section class="daily" aria-label="Daily energy history">
      <header><button type="button" aria-label="Previous day"></button><strong aria-live="polite"></strong>
        <button type="button" aria-label="Next day"></button><time></time></header>
      <div class="pages"></div></section>`;
    this.pages = this.root.querySelector(".pages");
    this.head = this.root.querySelector("header");
    this.cache = new Map();
    this.offset = 0;
    this.today = popToday();
    this.head.firstElementChild.onclick = () => this.change(-1);
    this.head.querySelector("button:last-of-type").onclick = () => this.change(1);
    this.bind();
    this.observer = new ResizeObserver(() => this.layout(this.page));
    this.observer.observe(this.pages);
    this.visibility = new IntersectionObserver(([e]) => {
      this.visible = e.isIntersecting;
      if (this.visible) this.refresh();
    });
    this.visibility.observe(host);
  }

  destroy() {
    this.destroyed = true;
    this.cancel();
    this.visibility.disconnect();
    this.observer.disconnect();
    this.cache.clear();
    this.root.replaceChildren();
  }

  // Parts arrive in display order. A charge level follows its own power trace.
  update(parts, weather, { light = false, hour12 = false } = {}) {
    const rows = [], live = {};
    for (const { id, kind, name, color, entity, plus, minus, invert, power, soc, level, derived, forecast } of parts) {
      if (entity || plus || minus || derived || forecast) {
        rows.push({ id, kind, name, color, entity, plus, minus, invert, derived });
        live[id] = power;
      }
      if (soc) {
        const key = id + "-soc";
        rows.push({ id: key, kind: "soc", name: entity || plus || minus ? "Charge level" : name + " %", title: name + " charge level", color, entity: soc });
        live[key] = level;
      }
    }
    const home = rows.find(r => r.derived);
    if (home) live[home.id] ??= dailyHome(rows.filter(r => r.kind !== "soc" && r !== home), id => live[id]);
    this.host.classList.toggle("light", light);
    this.live = live;
    this.weather = weather;
    const key = JSON.stringify([rows, hour12]);
    if (key !== this.key || this.today !== popToday()) {
      this.cancel();
      this.key = key;
      this.hour12 = hour12;
      this.rows = rows;
      this.today = popToday();
      this.cache.clear();
      this.offset = 0;
      this.page = null;
      if (!rows.some(r => r.id === this.active)) this.active = null;
    }
    this.refresh();
  }

  refresh() {
    if (!this.visible || !this.rows || this.destroyed || document.hidden || this.drag || this.moving) return;
    const now = Date.now();
    if (this.solar && now - (this.forecastAt || 0) > 1800000) {
      this.forecastAt = now;
      this.solar();
    }
    const tomorrow = popAddDays(this.today, 1) / 1000;
    this.ahead = !!this.rows.some(r => r.kind === "solar") && !!dailyForecast(this.weather, tomorrow, popAddDays(this.today, 2)/1000).pts.length;
    if (this.offset === 1 && !this.ahead) this.offset = 0;
    if (!this.page || this.page.offset !== this.offset) {
      this.pages.replaceChildren();
      this.page = this.build(this.offset);
    }
    this.heading();
    this.request(this.page);
    this.paint(this.page);
  }

  request(page) {
    if (page.future) return;
    const { start, end } = page;
    const entry = this.cache.get(start) || { series: {}, at: 0 };
    this.cache.set(start, entry);
    const now = Date.now();
    if (entry.pending || (entry.at && (!entry.error && page.offset < 0 || now - entry.at < (entry.error ? 60000 : 300000)))) return;
    // Refresh the open bucket and any that arrived while the card was hidden.
    const from = entry.until ? Math.max(start, (Math.floor(entry.until / POPUP_BUCKET_S) - 1) * POPUP_BUCKET_S) : start;
    const until = Math.min(now / 1000, end);
    entry.pending = true;
    Promise.resolve().then(() => this.load(this.rows, from, until)).then(series => {
      if (this.cache.get(start) !== entry) return;
      for (const row of this.rows) {
        const prefix = (entry.series[row.id] || []).filter(([t]) => t < from);
        entry.series[row.id] = prefix.concat((series[row.id] || []).filter(([t, v]) => Number.isFinite(t) && Number.isFinite(v) && t >= from && t < until));
      }
      entry.until = until;
      entry.error = false;
    }).catch(() => { entry.error = true; }).finally(() => {
      entry.pending = false;
      entry.at = Date.now();
      if (this.cache.get(start) !== entry || this.drag || this.moving) return;
      if (this.page?.start === start) this.paint(this.page);
    });
  }

  heading() {
    const offset = this.offset;
    if (this.headingPage === this.page && this.headingAhead === this.ahead) return;
    this.headingPage = this.page;
    this.headingAhead = this.ahead;
    const d = new Date(this.page.start * 1000);
    const title = ["Yesterday", "Today", "Tomorrow"][offset + 1];
    if (this.head.querySelector("strong").textContent !== title) this.head.querySelector("strong").textContent = title;
    this.head.querySelector("time").textContent = d.toLocaleDateString([], { weekday: "short", day: "numeric", month: "short" });
    const [prev, next] = this.head.querySelectorAll("button");
    prev.disabled = offset < 0;
    next.disabled = offset > 0 || (offset === 0 && !this.ahead);
    next.setAttribute("aria-label", offset < 0 ? "Today" : "Tomorrow’s solar forecast");
  }

  build(offset) {
    const start = popAddDays(this.today, offset) / 1000, end = popAddDays(this.today, offset + 1) / 1000;
    const el = document.createElement("div"), future = offset === 1;
    el.className = "page" + (future ? " forecast" : offset === 0 ? " today" : "");
    el.style.setProperty("--beat", -(performance.now() % 2600) + "ms");
    const page = { el, offset, future, start, end, now: Date.now()/1000 };
    let guides = "", labels = "";
    for (const hour of [0, 6, 12, 18, 24]) {
      const ms = new Date(start * 1000).setHours(hour, 0, 0, 0);
      const left = (ms / 1000 - start) / (end - start) * 100;
      if (hour && hour < 24) guides += `<i style="left:${left}%"></i>`;
      const text = hour === 24 && !this.hour12 ? "24" : fmtPopupHourTick(ms, this.hour12);
      labels += `<span class="${hour === 24 ? "end" : ""}" style="left:${left}%">${text}</span>`;
    }
    const inner = `<div class="stack"><div class="guides">${guides}<b class="cursor"></b></div></div>`;
    el.innerHTML = (future ? '<div class="topline"></div>' + inner : '<div class="viewport">' + inner + '</div>') +
      `<div class="axis">${labels}<b></b></div>` + (future ? '<div class="weather"></div>' : "");
    page.stack = el.querySelector(".stack");
    page.axis = el.querySelector(".axis");
    page.cursor = el.querySelector(".cursor");
    page.viewport = el.querySelector(".viewport");
    if (page.viewport) page.viewport.onscroll = () => this.fade(page);
    page.rows = (future ? this.rows.filter(r => r.kind === "solar") : this.rows).map(spec => {
      const btn = document.createElement(future ? "div" : "button");
      btn.className = future ? "plot" : "row " + spec.kind + (dailySigned(spec.kind) ? " signed" : "");
      btn.dataset.id = spec.id;
      btn.style.setProperty("--tone", spec.color);
      page.stack.append(btn);
      const dot = document.createElement("i");
      dot.className = "dot";
      if (future) return { btn, spec, plot: btn, dot };
      btn.type = "button";
      btn.innerHTML = `<span class="caption"><span class="name">${popEsc(spec.name)}</span><span class="summary"></span>
        <span class="value"></span><span class="focus"><b></b><span class="detail"></span></span></span><span class="plot"></span>`;
      btn.onclick = e => { if (e.detail === 0) this.focus(spec.id); };
      return { btn, spec, dot, plot: btn.lastElementChild, summary: btn.querySelector(".summary"),
        value: btn.querySelector(".value"), big: btn.querySelector("b"), detail: btn.querySelector(".detail") };
    });
    if (!page.rows.length) page.stack.innerHTML = '<div class="empty">No energy sensors configured</div>';
    this.pages.append(el);
    this.layout(page);
    if (page.viewport && this.page?.viewport) page.viewport.scrollTop = this.page.viewport.scrollTop;
    this.request(page);
    this.paint(page);
    return page;
  }

  layout(page, animate = false) {
    if (!page?.viewport || !page.rows.length || !page.el.clientWidth) return;
    const { rows, viewport, stack, axis } = page;
    const available = page.el.clientHeight - axis.offsetHeight;
    const coarse = matchMedia("(pointer:coarse)").matches;
    const n = rows.length, min = coarse ? 44 : 32;
    // Spend spare space before introducing a scrollbar. Reserve enough height to
    // enlarge a row without having to grow the document, even on a short display.
    const normal = Math.max(coarse ? 52 : 42, Math.min(82, available / Math.max(7.7, n)));
    const total = Math.round(Math.max(n * normal, (n - 1) * min + 112));
    const big = Math.min(total - (n - 1) * min, Math.max(total / n, Math.min(220, Math.max(122, available * .43))));
    const small = (total - big) / Math.max(1, n - 1);
    const selected = rows.findIndex(r => r.spec.id === this.active);
    page.el.classList.toggle("motion", animate);
    viewport.style.height = Math.min(total, available) + "px";
    stack.style.height = total + "px";
    for (const [i, { btn }] of rows.entries()) {
      const open = i === selected;
      btn.style.height = (selected < 0 ? total / n : open ? big : small) + "px";
      btn.classList.toggle("open", open);
      btn.classList.toggle("tight", !open && selected >= 0);
      btn.setAttribute("aria-expanded", String(open));
    }
    const gap = viewport.offsetWidth - viewport.clientWidth;
    axis.style.marginRight = gap + "px";
    if (selected >= 0 && available < total) {
      const top = selected * small, y = viewport.scrollTop;
      const low = top + big + 17 - available, high = top - 17;
      viewport.scrollTo({ top: dailyClamp(y, Math.min(low, high), high), behavior: !animate || dailyReduced() ? "instant" : "smooth" });
    }
    this.fade(page);
    if (page.painted) this.indicate(page, this.inspect);
  }

  fade({ viewport }) {
    const { scrollTop, scrollHeight, clientHeight } = viewport;
    viewport.style.setProperty("--top", dailyClamp(scrollTop, 0, 21) + "px");
    viewport.style.setProperty("--bottom", dailyClamp(scrollHeight - clientHeight - scrollTop, 0, 21) + "px");
  }

  focus(id) {
    if (this.moving || this.page.future) return;
    this.inspect = null;
    this.active = this.active === id ? null : id;
    this.layout(this.page, true);
  }

  paint(page) {
    if (this.destroyed || !page.el.isConnected) return;
    const { start, end, offset, future } = page;
    const entry = this.cache.get(start);
    page.now = Date.now() / 1000;
    const forecast = page.forecast = dailyForecast(this.weather, start, end);
    const forecastKey = JSON.stringify([forecast.pts, forecast.sky, forecast.kwh, forecast.text]);
    let changed = !page.painted || forecastKey !== page.forecastKey;
    if (future && page.forecastKey !== forecastKey) {
      const peak = forecast.pts.reduce((m, p) => p[1] > m[1] ? p : m, [start, 0]);
      page.el.querySelector(".topline").innerHTML = `<span>Solar forecast<b></b></span><small>${dailyWatts(peak[1])} peak<br>${fmtPopupClock(peak[0], this.hour12)}</small>`;
      page.el.querySelector(".weather").innerHTML = forecast.sky.filter(([t]) => {
        const h = new Date(t * 1000).getHours();
        return h >= 6 && h <= 18 && h % 3 === 0;
      }).map(([t, c, icon, day]) => `<span>${fmtPopupHourTick(t * 1000, this.hour12)}${wxIconSvg(icon, !!day)}${Number.isFinite(c) ? c + "%" : ""}</span>`).join("");
    }
    for (const [index, row] of page.rows.entries()) {
      const { spec } = row;
      const points = entry?.series[spec.id] || dailyEmpty;
      const live = !offset && Number.isFinite(this.live[spec.id]) ? this.live[spec.id] : null;
      const minute = offset ? 0 : Math.floor(page.now / 60);
      if (row.y && row.points === points && row.live === live && row.minute === minute && row.error === entry?.error &&
        (spec.kind !== "solar" || page.forecastKey === forecastKey)) continue;
      changed = true;
      row.error = entry?.error;
      row.live = live;
      row.minute = minute;
      row.points = points;
      dailyPlot(row, page, index);
      if (future) continue;
      const [summary, value, details] = dailySummary(row, forecast, Math.min(end, page.now));
      row.summary.innerHTML = summary;
      row.reading = value;
      row.details = details;
      if (!row.points.length && entry?.error) row.details = ["Unavailable"];
      const name = spec.title || spec.name;
      row.btn.setAttribute("aria-label", name + ", " + (row.summary.firstElementChild?.getAttribute("aria-label") || row.summary.textContent));
    }
    page.forecastKey = forecastKey;
    page.painted = true;
    if (changed || page.el.classList.contains("holding")) this.indicate(page, this.inspect);
  }

  indicate(page, at) {
    const { axis, cursor, start, end, future, offset, forecast } = page;
    const held = at != null, show = held || offset === 0;
    const ts = held ? at : page.now, pos = dailyClamp((ts - start) / (end - start), 0, 1);
    const stamp = axis.querySelector("b"), w = Math.max(1, axis.clientWidth);
    page.el.classList.toggle("holding", held);
    stamp.hidden = cursor.hidden = !show;
    cursor.style.left = pos * 100 + "%";
    const width = this.hour12 ? 35 : 21;
    const left = dailyClamp(pos * w, width, w - width);
    stamp.style.left = left + "px";
    stamp.textContent = held || w > 230 ? fmtPopupClock(ts, this.hour12) : "Now";
    for (const tick of axis.querySelectorAll("span")) {
      const x = parseFloat(tick.style.left) / 100 * w;
      tick.hidden = show && Math.abs(x - left) < width + (x === 0 || x === w ? 20 : 9);
    }
    for (const row of page.rows) {
      const { spec, dot, points } = row;
      let value = row.live;
      if (held) {
        const series = future ? forecast.pts : points;
        const near = series.reduce((best, p) => !best || Math.abs(p[0] - ts) < Math.abs(best[0] - ts) ? p : best, null);
        value = near && Math.abs(near[0] - ts) <= (future ? 3600 : 300) ? near[1] : null;
      } else if (value === null && points.length && ts - points.at(-1)[0] < 600) value = points.at(-1)[1];
      const known = Number.isFinite(value);
      dot.hidden = !known || !show;
      if (!dot.hidden) {
        dot.style.left = pos * 100 + "%";
        dot.style.top = row.y(value) + "%";
        dot.style.setProperty("--dot", value < 0 ? row.negative : "var(--tone)");
      }
      if (future) {
        page.el.querySelector(".topline b").textContent = held ? (known ? dailyWatts(value) : "–") :
          Number.isFinite(forecast.kwh) ? dailyKwh(forecast.kwh) : forecast.text || "–";
        continue;
      }
      const sign = !dailySigned(spec.kind) || Math.abs(value) < 25 ? "" :
        spec.kind === "grid" ? (value > 0 ? "↓ " : "↑ ") : (value > 0 ? "+" : "−");
      const text = !known ? "–" : spec.kind === "soc" ? Math.round(value) + "%" : sign + dailyWatts(value);
      if (spec.kind === "grid") row.btn.classList.toggle("exporting", (held ? value : row.live ?? points.at(-1)?.[1]) < 0);
      if (row.value.textContent !== text) row.value.textContent = text;
      const current = held ? text : row.reading;
      if (row.big.textContent !== current) row.big.textContent = current;
      const details = held ? (dailySigned(spec.kind) ? [dailyDirection(spec.kind, value)] : []) : row.details;
      const markup = details.map(s => `<span>${popEsc(s)}</span>`).join("");
      if (row.detail.innerHTML !== markup) row.detail.innerHTML = markup;
    }
  }

  // Keep page navigation, vertical scroll and history inspection mutually exclusive.
  can(dir, solar) {
    return this.offset + dir >= -1 && (this.offset + dir <= 0 || (this.offset === 0 && solar && this.ahead));
  }

  preview(dir, solar) {
    if (this.adj?.offset === this.offset + dir) return;
    this.adj?.el.remove();
    this.adj = this.can(dir, solar) ? this.build(this.offset + dir) : null;
    if (this.adj) this.adj.el.inert = true;
  }

  shift(dx) {
    this.page.el.style.transform = `translate3d(${dx}px,0,0)`;
    if (this.adj) this.adj.el.style.transform = `translate3d(${dx + (this.adj.offset - this.offset) * this.pages.clientWidth}px,0,0)`;
  }

  change(dir) {
    if (this.moving || this.drag || !this.can(dir, true)) return;
    this.inspect = null;
    this.preview(dir, true);
    this.shift(0);
    this.settle(true);
  }

  settle(commit) {
    const target = commit ? (this.offset - this.adj.offset) * this.pages.clientWidth : 0;
    const nodes = [this.page.el, this.adj?.el].filter(Boolean);
    const from = nodes.map(el => el.style.transform || "none");
    this.shift(target);
    const finish = () => {
      if (commit) {
        this.page.el.remove();
        this.page = this.adj;
        this.page.el.inert = false;
        this.offset = this.page.offset;
      } else this.adj?.el.remove();
      this.adj = null;
      this.moving = null;
      this.page.el.style.transform = "";
      this.refresh();
    };
    if (dailyReduced()) return finish();
    this.moving = nodes.map((el, i) => el.animate([{ transform: from[i] }, { transform: el.style.transform }],
      { duration: 245, easing: "cubic-bezier(.2,.78,.22,1)" }));
    this.moving[0].finished.then(finish, () => {});
  }

  cancel() {
    for (const a of this.moving || []) a.cancel();
    this.moving = null;
    clearTimeout(this.drag?.timer);
    this.drag = null;
    this.inspect = null;
    this.adj?.el.remove();
    this.adj = null;
    if (this.page) this.page.el.style.transform = "";
  }

  bind() {
    const pages = this.pages;
    // Once the chart owns a horizontal drag or hold, prevent the surrounding
    // dashboard from starting a fling and swallowing the next tap.
    pages.addEventListener("touchmove", e => {
      if ((this.drag?.swipe || this.drag?.held) && e.cancelable) e.preventDefault();
    }, { passive: false });
    const inspect = x => {
      const { start, end, offset, axis } = this.page;
      const rect = axis.getBoundingClientRect();
      const t = start + Math.round((x - rect.left) / rect.width * (end - start) / 300) * 300;
      const next = dailyClamp(t, start, offset ? end - 300 : Date.now() / 1000);
      if (next === this.inspect) return;
      this.inspect = next;
      this.indicate(this.page, next);
    };
    pages.onpointerdown = e => {
      if (!this.page || this.moving || this.drag || e.button !== 0 || !e.isPrimary) return;
      const row = e.target.closest(".row");
      if (e.target.closest(".viewport") && !row) return; // browser scrollbar
      const p = this.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, key: row?.dataset.id,
        solar: row?.classList.contains("solar"), samples: [[e.clientX, e.timeStamp]] };
      p.timer = setTimeout(() => {
        p.held = true;
        inspect(p.x);
      }, 280);
      try { pages.setPointerCapture(p.id); } catch { /* already released */ }
    };
    pages.onpointermove = e => {
      const p = this.drag;
      if (!p || p.id !== e.pointerId) return;
      if (p.held) return inspect(e.clientX);
      const dx = e.clientX - p.x, dy = e.clientY - p.y;
      if (!p.swipe) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 10) return;
        clearTimeout(p.timer);
        if (Math.abs(dx) < 1.2 * Math.abs(dy)) { this.drag = null; this.refresh(); return; }
        p.swipe = true;
      }
      this.preview(dx < 0 ? 1 : -1, p.solar);
      const w = pages.clientWidth;
      p.dx = this.adj ? dailyClamp(dx, -w, w) : Math.sign(dx) * w * .25 * (1 - 1 / (1 + Math.abs(dx) / w));
      p.samples.push([e.clientX, e.timeStamp]);
      while (p.samples.length > 2 && e.timeStamp - p.samples[0][1] > 100) p.samples.shift();
      this.shift(p.dx);
    };
    const release = e => {
      const p = this.drag;
      if (!p || p.id !== e.pointerId) return;
      this.drag = null;
      clearTimeout(p.timer);
      const up = e.type === "pointerup";
      if (p.held) {
        this.inspect = null;
        this.refresh();
      } else if (p.swipe) {
        const [x, t] = p.samples[0], speed = (e.clientX - x) / Math.max(1, e.timeStamp - t);
        const w = pages.clientWidth, far = Math.abs(p.dx);
        const flick = far > Math.max(60, w * .16) && Math.abs(speed) > .75 && Math.sign(speed) === Math.sign(p.dx);
        this.settle(up && this.adj && (far > w / 2 || flick));
      } else {
        if (up && p.key) this.focus(p.key);
        this.refresh(); // history may have arrived between pointerdown and release
      }
    };
    pages.onpointerup = pages.onpointercancel = pages.onlostpointercapture = release;
    pages.oncontextmenu = e => e.preventDefault();
    pages.onkeydown = e => {
      if (e.key === "Escape" && this.active) this.focus(this.active);
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        e.preventDefault();
        this.change(e.key === "ArrowLeft" ? -1 : 1);
      }
    };
  }
}
