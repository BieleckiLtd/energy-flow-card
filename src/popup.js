// Custom details popups for <energy-flow-card>: an energy-app layout with dual synchronized charts
// (Power + Charge Level / Voltage), kWh KPIs, collapsible Energy Flow breakdown, Weather + PVWatts Solar
// forecast day pages, and a floating bottom navigation pill to switch parts seamlessly.
import { themed } from "./view.js";
import { fetchOpenMeteoForecast, buildHaWeatherFallback, solarWattsAt } from "./solar.js";
import { BATTERY_KEY, batteryKeys } from "./packs.js";
import { say, decimals, plainNumber, dayText, headline, sayInline, theLocale, localeHour12 } from "./locale.js";
export { localeHour12 } from "./locale.js";

export const POPUP_BUCKET_S = 300;
const POPUP_PERIODS = {
  Day: { bucket: 300 },
  Week: { bucket: 3600, parts: 7, statPeriod: "hour" },
  Month: { bucket: 14400, ticks: [7, 14, 21], statPeriod: "hour" },
  Year: { bucket: 86400, parts: 12, statPeriod: "day" },
};
const POPUP_PERIOD_NAMES = Object.keys(POPUP_PERIODS);
const POPUP_UNIT = { w: 1, kw: 1000, mw: 1e6 };
const POPUP_VOLT = { v: 1, mv: 0.001, kv: 1000 };
const POPUP_COLLAPSED_KEY = "energy-flow-card.popup.collapsed";

function loadCollapsed() {
  try {
    const raw = JSON.parse(localStorage.getItem(POPUP_COLLAPSED_KEY) || "[]");
    return new Set(Array.isArray(raw) ? raw.filter((v) => typeof v === "string") : []);
  } catch {
    return new Set();
  }
}

function saveCollapsed(set) {
  try {
    localStorage.setItem(POPUP_COLLAPSED_KEY, JSON.stringify([...set]));
  } catch { /* private mode / storage full */ }
}

export const popEsc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

export function fmtPopupPower(w) {
  if (w === null || w === undefined || !Number.isFinite(w)) return "–";
  return Math.abs(w) >= 1000 ? `${decimals(w / 1000, 2)} kW` : `${Math.round(w)} W`;
}

// Resolve "auto" | "12" | "24" into boolean hour12.
export function resolveHour12(timeFormat, hass) {
  if (timeFormat === "12") return true;
  if (timeFormat === "24") return false;
  const haFmt = hass?.locale?.time_format;
  if (haFmt === "12") return true;
  if (haFmt === "24") return false;
  return haFmt === "system" ? localeHour12() : theLocale().hour12;
}

export function fmtPopupClock(tsSec, hour12) {
  const d = new Date(tsSec * 1000);
  if (hour12) {
    const h = d.getHours(), m = String(d.getMinutes()).padStart(2, "0");
    return `${h % 12 || 12}:${m} ${h < 12 ? "AM" : "PM"}`;
  }
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

export function fmtPopupHourTick(tsMs, hour12) {
  const h = new Date(tsMs).getHours();
  if (hour12) return `${h % 12 || 12} ${h < 12 ? "AM" : "PM"}`;
  return String(h).padStart(2, "0");
}

export function fmtPopupHm(hmStr, hour12, compactZero = false) {
  if (!hmStr) return "";
  const [h, m] = String(hmStr).split(":").map(Number);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return hmStr;
  if (!hour12) return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
  const ap = h < 12 ? "AM" : "PM";
  const hr = h % 12 || 12;
  return compactZero && m === 0 ? `${hr} ${ap}` : `${hr}:${String(m).padStart(2, "0")} ${ap}`;
}

// ---------- Home Assistant history & statistics resampling ----------
function parseHaEventTime(ev) {
  if (typeof ev.lu === "number") return ev.lu;
  if (typeof ev.lc === "number") return ev.lc;
  const s = ev.last_updated || ev.last_changed;
  return s ? Date.parse(s) / 1000 : NaN;
}

function parseHaEventVal(ev, scale, kind) {
  const raw = ev.s ?? ev.state;
  if (raw === null || raw === undefined) return null;
  const v = parseFloat(raw);
  if (!Number.isFinite(v)) return null;
  if (kind === "tempF") return ((v - 32) * 5) / 9;
  return v * scale;
}

export function resampleHaDay(events, startSec, endSec, nowSec, { scale = 1, kind = "raw", invert = false, abs = false } = {}) {
  const limit = Math.min(endSec, nowSec);
  if (!events?.length || limit <= startSec) return [];
  const parsed = [];
  for (const ev of events) {
    const t = parseHaEventTime(ev);
    if (!Number.isFinite(t)) continue;
    parsed.push([t, parseHaEventVal(ev, scale, kind)]);
  }
  if (!parsed.length) return [];
  parsed.sort((a, b) => a[0] - b[0]);

  const out = [];
  let idx = 0;
  let curVal = null;
  while (idx < parsed.length && parsed[idx][0] <= startSec) {
    curVal = parsed[idx][1];
    idx++;
  }
  for (let b = startSec; b < limit; b += POPUP_BUCKET_S) {
    const bEnd = Math.min(b + POPUP_BUCKET_S, limit);
    let t = b, sum = 0, dur = 0;
    while (idx < parsed.length && parsed[idx][0] < bEnd) {
      const [et, ev] = parsed[idx];
      if (curVal !== null && et > t) { sum += curVal * (et - t); dur += et - t; }
      curVal = ev;
      t = et;
      idx++;
    }
    if (curVal !== null && bEnd > t) { sum += curVal * (bEnd - t); dur += bEnd - t; }
    if (dur > 0) {
      let val = sum / dur;
      if (invert) val = -val;
      if (abs) val = Math.abs(val);
      out.push([b, val]);
    }
  }
  return out;
}

export function combineDayPairs(plusRows, minusRows, invert) {
  const map = new Map();
  for (const [t, v] of plusRows) map.set(t, [v, 0]);
  for (const [t, v] of minusRows) {
    const prev = map.get(t);
    if (prev) prev[1] = v; else map.set(t, [0, v]);
  }
  return [...map.entries()].sort((a, b) => a[0] - b[0]).map(([t, [p, m]]) => [t, invert ? m - p : p - m]);
}

function bucketOverviewRows(rows, startSec, bucketSec) {
  const bins = new Map();
  for (const [t, v] of rows) {
    const slot = Math.floor((t - startSec) / bucketSec);
    if (slot < 0) continue;
    const b = bins.get(slot);
    if (b) { b[0] = Math.min(b[0], v); b[1] = Math.max(b[1], v); b[2] += v; b[3] += 1; }
    else bins.set(slot, [v, v, v, 1]);
  }
  const slots = [...bins.keys()].sort((a, b) => a - b);
  return {
    line: slots.map((s) => [startSec + s * bucketSec, bins.get(s)[0], bins.get(s)[1]]),
    averages: slots.map((s) => [startSec + s * bucketSec, bins.get(s)[2] / bins.get(s)[3]]),
  };
}

export function entityScale(hass, entityId, kind) {
  const unit = String(hass?.states?.[entityId]?.attributes?.unit_of_measurement || "").trim();
  if (kind === "power") return { scale: POPUP_UNIT[unit.toLowerCase()] ?? 1, kind: "raw" };
  if (kind === "voltage") return { scale: POPUP_VOLT[unit.toLowerCase()] ?? 1, kind: "raw" };
  if (kind === "temp") return { scale: 1, kind: /F/i.test(unit) ? "tempF" : "raw" };
  return { scale: 1, kind: "raw" };
}

function parseStatTs(v) {
  if (typeof v === "number") return v > 1e12 ? Math.round(v / 1000) : Math.round(v);
  return Math.round(Date.parse(v) / 1000);
}

export function mergeAheadPoints(line, averages, aheadPts, startSec, endSec, bucketSec, isOverview, nowSec, isSolar = false) {
  if (!aheadPts?.length) return { line, averages, cut: null };
  const cut = Math.floor(nowSec / 300) * 300 + 300;
  let loT = Math.max(Math.round(startSec), cut);
  if (!isOverview && line.length) loT = Math.max(loT, Math.round(line[line.length - 1][0]) + 300);
  loT = Math.max(loT, Math.ceil(aheadPts[0][0] / 300) * 300);
  const lastAhead = aheadPts[aheadPts.length - 1][0];
  const hiT = Math.min(Math.round(endSec), lastAhead + 1);
  if (loT >= hiT) return { line, averages, cut: null };

  const grid = [];
  let k = 0;
  for (let t = loT; t < hiT; t += 300) {
    while (k < aheadPts.length && aheadPts[k][0] <= t) k++;
    if (k === 0) continue;
    const [t0, v0] = aheadPts[k - 1];
    const v = k >= aheadPts.length ? v0 : v0 + ((aheadPts[k][1] - v0) * (t - t0)) / (aheadPts[k][0] - t0);
    grid.push([t, isSolar ? Math.round(v) : Math.round(v * 10) / 10]);
  }
  if (!grid.length) return { line, averages, cut: null };
  const firstCut = grid[0][0];
  if (!isOverview) return { line: [...line, ...grid], averages, cut: firstCut };
  const bins = new Map();
  const meanMap = new Map(averages.map(([ts, m]) => [Math.round(ts), m]));
  for (const [ts, lo, hi] of line) {
    const slot = Math.floor((ts - startSec) / bucketSec);
    const have = Math.max(1, Math.floor((Math.min(cut, ts + bucketSec) - ts) / 300));
    const m = meanMap.get(Math.round(ts)) ?? (lo + hi) / 2;
    bins.set(slot, [lo, hi, m * have, have]);
  }
  for (const [t, v] of grid) {
    const slot = Math.floor((t - startSec) / bucketSec);
    if (slot < 0) continue;
    const b = bins.get(slot);
    if (b) { b[0] = Math.min(b[0], v); b[1] = Math.max(b[1], v); b[2] += v; b[3] += 1; }
    else bins.set(slot, [v, v, v, 1]);
  }
  const slots = [...bins.keys()].sort((a, b) => a - b);
  return {
    line: slots.map((s) => [startSec + s * bucketSec, bins.get(s)[0], bins.get(s)[1]]),
    averages: slots.map((s) => [startSec + s * bucketSec, bins.get(s)[2] / bins.get(s)[3]]),
    cut: firstCut,
  };
}

// The area between a line and its base: only the pieces where the line is off the base, each closed where it meets it.
// In one outline a long idle stretch lies flat on the outline's own closing edge, and drawing that takes down the GPU
// process of Chrome and Edge (seen in 159): the page goes blank, and after a few times the browser gives no page any 3D
// until it is restarted. points: [[x, y]] from left to right; format: a number as written.
export function filledPath(points, base, format = (v) => v.toFixed(1)) {
  const num = (v) => +format(v), floor = num(base);
  let out = "", piece = null, last = null;
  const close = (x) => {
    if (x > piece.from) out += `M${format(piece.from)} ${format(floor)}L${piece.line.map((p) => p.map(format).join(" ")).join("L")}L${format(x)} ${format(floor)}Z`;
    piece = null;
  };
  for (const [i, point] of points.entries()) {
    const p = point.map(num), next = points[i + 1];
    if (next && num(next[0]) === p[0]) continue;  // two in one place: the later one
    const side = Math.sign(p[1] - floor);
    if (piece && side !== piece.side) close(side ? num(last[0] + (p[0] - last[0]) * (floor - last[1]) / (p[1] - last[1])) : p[0]);
    if (side) {
      piece ??= { side, from: last ? (last[1] === floor ? last[0] : num(last[0] + (p[0] - last[0]) * (floor - last[1]) / (p[1] - last[1]))) : p[0], line: [] };
      const { line } = piece, n = line.length;
      if (n > 1 && line[n - 1][1] === p[1] && line[n - 2][1] === p[1]) line.pop();  // along a level: its two ends
      line.push(p);
    }
    last = p;
  }
  if (piece) close(last[0]);
  return out;
}

// The band between the lowest and the highest of each bucket, [[x, y, y]] from left to right: only where they differ,
// for the same reason.
export function bandPath(points, format = (v) => v.toFixed(1)) {
  const text = (x, y) => `${format(x)} ${format(y)}`;
  let out = "", top = [], under = [], last = null;
  const close = () => {
    if (top.length + under.length > 2) out += `M${top.join("L")}L${under.reverse().join("L")}Z`;
    top = []; under = [];
  };
  for (const p of points) {
    const apart = format(p[1]) !== format(p[2]);
    if (apart) {
      if (!top.length && last) top.push(text(last[0], last[1]));  // where the two part
      top.push(text(p[0], p[1]));
      under.push(text(p[0], p[2]));
    } else if (top.length) {
      top.push(text(p[0], p[1]));  // and meet again
      close();
    }
    last = apart ? null : p;
  }
  if (top.length) close();
  return out;
}

// Smooth monotonic cubic spline (Fritsch-Carlson).
export function smoothPath(p) {
  if (p.length < 2) return "";
  const n = p.length, d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((p[i + 1][1] - p[i][1]) / (p[i + 1][0] - p[i][0]));
  m.push(d[0]);
  for (let i = 1; i < n - 1; i++) m.push(d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2);
  m.push(d[n - 2]);
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) { m[i] = m[i + 1] = 0; continue; }
    const a = m[i] / d[i], b = m[i + 1] / d[i], s = a * a + b * b;
    if (s > 9) { const t = 3 / Math.sqrt(s); m[i] = t * a * d[i]; m[i + 1] = t * b * d[i]; }
  }
  let path = `M${p[0][0].toFixed(1)},${p[0][1].toFixed(1)}`;
  for (let i = 0; i < n - 1; i++) {
    const h = (p[i + 1][0] - p[i][0]) / 3;
    path += `C${(p[i][0] + h).toFixed(1)},${(p[i][1] + m[i] * h).toFixed(1)} ${(p[i + 1][0] - h).toFixed(1)},${(p[i + 1][1] - m[i + 1] * h).toFixed(1)} ${p[i + 1][0].toFixed(1)},${p[i + 1][1].toFixed(1)}`;
  }
  return path;
}

// Clean round grid ticks (e.g. 3 kW, 0, 3, 6 or 500 W, 0, 500) for a clean chart.
export function nicePowerScale(values, signed) {
  let maxPos = 0, maxNeg = 0;
  for (const v of values) {
    if (v > maxPos) maxPos = v;
    if (v < 0 && -v > maxNeg) maxNeg = -v;
  }
  const peak = Math.max(maxPos, signed ? maxNeg : 0, 100);
  const steps = [100, 200, 250, 500, 1000, 1500, 2000, 2500, 3000, 4000, 5000, 10000, 20000];
  const step = steps.find((s) => (Math.ceil(maxPos / s) + (signed ? Math.ceil(maxNeg / s) : 0)) <= 4) || 25000;
  let hi = Math.max(step, Math.ceil((maxPos * 1.08) / step) * step);
  let lo = signed ? -Math.max(maxNeg > 0 ? step : 0, Math.ceil((maxNeg * 1.08) / step) * step) : 0;
  if (signed && lo === 0 && maxPos === 0) { hi = step; lo = -step; }
  const ticks = [];
  for (let v = lo; v <= hi + 0.1; v += step) ticks.push(Math.round(v));
  const useKw = Math.max(hi, -lo) >= 1000;
  const fmtTick = (v, isTop) => {
    if (v === 0) return "0";
    const mag = Math.abs(v);
    if (useKw) {
      const kw = mag / 1000;
      const num = Number.isInteger(kw) ? String(kw) : decimals(kw, 1);
      return isTop ? `${num} kW` : num;
    }
    return isTop ? `${mag} W` : String(mag);
  };
  return { lo, hi, ticks, fmtTick };
}

// ---------- SVG Icons ----------
const POP_WX_CLOUD = '<path d="M7 15h10a4 4 0 0 0 0-8h-.3A6 6 0 0 0 5.2 9.3 3 3 0 0 0 7 15Z"/>';
const POP_WX_SUN = '<g class="wx-sun"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/></g>';
const POP_WX_MOON = '<path class="wx-moon" d="M19.5 14.2A7.5 7.5 0 0 1 9.8 4.5a7.5 7.5 0 1 0 9.7 9.7Z"/>';
const POP_WX_SMALL_SUN = '<g class="wx-sun"><circle cx="8" cy="7.5" r="2.6"/><path d="M8 2.2v1.1M2.7 7.5h1.1M4.3 3.8l.8.8M11.7 3.8l-.8.8"/></g>';
const POP_WX_SMALL_MOON = '<path class="wx-moon" d="M11 7.4A4.2 4.2 0 0 1 5.6 2a4.2 4.2 0 1 0 5.4 5.4Z"/>';
const POP_WX_BELOW = {
  drizzle: '<path class="wx-drop" d="M8 18.5v1.5M12 19v1.5M16 18.5v1.5"/>',
  "rain-light": '<path class="wx-drop" d="M10 18.2 9.2 20.4M14.6 18.2 13.8 20.4"/>',
  rain: '<path class="wx-drop" d="M8.5 18 7 21.5M12.5 18 11 21.5M16.5 18 15 21.5"/>',
  "rain-heavy": '<path class="wx-drop" d="M7.6 17.6 5.6 22.2M11.1 17.6 9.1 22.2M14.6 17.6 12.6 22.2M18.1 17.6 16.1 22.2"/>',
  sleet: '<path class="wx-drop" d="M8.5 18 7 21.5M16.5 18 15 21.5"/><path class="wx-snow" d="M12 19.5h0"/>',
  snow: '<path class="wx-snow" d="M8 18.5h0M12 18.5h0M16 18.5h0M10 21.5h0M14 21.5h0"/>',
  thunder: '<path class="wx-bolt" d="m13 16-2.5 3.2h3L11 22.5"/>',
};
const POP_IC = {
  back: '<svg class="pop-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="m15 6-6 6 6 6"/></svg>',
  next: '<svg class="pop-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>',
  chevUp: '<svg class="pop-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 14 6-6 6 6"/></svg>',
  chevDown: '<svg class="pop-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 10 6 6 6-6"/></svg>',
  dots: '<svg class="pop-ic pop-ic-fill" viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="19" cy="12" r="1.7"/></svg>',
  up: '<svg class="pop-ic-sm" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 13V3M4.5 6.5 8 3l3.5 3.5"/></svg>',
  down: '<svg class="pop-ic-sm" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3v10M4.5 9.5 8 13l3.5-3.5"/></svg>',
  home: '<svg class="pop-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1z"/></svg>',
  battery: '<svg class="pop-ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="4" width="12" height="16" rx="2.2"/><path d="M13 7.8 9.8 12.2h4.4L11 16.2"/></svg>',
  solar: '<svg class="pop-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v2M6.3 5.3l1.4 1.4M17.7 5.3l-1.4 1.4M9 11a3 3 0 0 1 6 0"/><path d="M4 19h16l-2-7H6zM9 12l-1 7M15 12l1 7M5.5 15.5h13"/></svg>',
  grid: '<svg class="pop-ic" viewBox="0 0 24 24" style="stroke-width:1.6" aria-hidden="true"><path d="M7 21 10.3 7.5 12 3 13.7 7.5 17 21M6.5 7.5h11M6.5 7.5 10.9 5.3M17.5 7.5 13.1 5.3M4.5 12h15M4.5 12 9.7 9.6M19.5 12 14.3 9.6M9.2 12 16.2 19.5M14.8 12 7.8 19.5"/></svg>',
  ev: '<svg class="pop-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 15v-2.5L7.5 7h9L19 12.5V15m-14 0h14m-14 0v2.5a1 1 0 0 0 1 1h1.5a1 1 0 0 0 1-1V16m9 0v1.5a1 1 0 0 0 1 1H18a1 1 0 0 0 1-1V15"/><circle cx="7.5" cy="13" r=".9"/><circle cx="16.5" cy="13" r=".9"/></svg>',
  weather: '<svg class="pop-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 18h10a4 4 0 0 0 0-8h-.3A5.5 5.5 0 0 0 6 11.4 3.2 3.2 0 0 0 7 18Z"/></svg>',
};

export function wxIconSvg(icon, day = true) {
  let body;
  if (icon === "clear") body = day ? POP_WX_SUN : POP_WX_MOON;
  else if (icon === "partly") body = `${day ? POP_WX_SMALL_SUN : POP_WX_SMALL_MOON}<g transform="translate(2.5 4) scale(.85)">${POP_WX_CLOUD}</g>`;
  else if (icon === "fog") body = '<path d="M7 13h10a4 4 0 0 0 0-8h-.3A6 6 0 0 0 5.2 7.3 3 3 0 0 0 7 13Z"/><path class="wx-fog" d="M4 17h16M6 20.5h12"/>';
  else if (icon === "cloud") body = `<g transform="translate(0 2.5)">${POP_WX_CLOUD}</g>`;
  else body = POP_WX_CLOUD + (POP_WX_BELOW[icon] || "");
  return `<svg class="wx-ic" viewBox="0 0 24 24" aria-hidden="true">${body}</svg>`;
}

// ---------- CSS ----------
export const POPUP_CSS = `
dialog.ef-dialog {
  --bg: #0c0e11; --surface: #131518; --surface-2: #1c1f24; --border: #25282f;
  --text: #f1f2f4; --muted: #8a8f98; --accent: #3f7ae6; --on: #3cc485; --on-soft: #163526;
  --heat: #f38a3a; --sun: #f5b942; --attention: #f5b14c; --heat-soft: #3d2816;
  --danger: #ef6b6b; --danger-soft: #3d1f1f; --track: #343942;
  --pill-bg: #1d2026; --pill-border: rgba(255, 255, 255, .1);
  --pill-shadow: 0 12px 32px rgba(0, 0, 0, .72), 0 4px 12px rgba(0, 0, 0, .55), 0 1px 0 rgba(255, 255, 255, .06) inset;
  --dock-fade: linear-gradient(to bottom, rgba(19, 21, 24, 0) 0%, rgba(19, 21, 24, .82) 45%, #131518 100%);
  color-scheme: dark;
  margin: auto; padding: 0; border: 0; background: transparent; color: var(--text);
  width: min(470px, calc(100vw - 16px)); max-width: calc(100vw - 16px);
  max-height: calc(100dvh - 16px); overflow: visible;
  font: 15px/1.45 var(--paper-font-body1_-_font-family, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif);
  -webkit-tap-highlight-color: transparent; touch-action: manipulation;
}
dialog.ef-dialog.wide { width: min(620px, calc(100vw - 16px)); }
dialog.ef-dialog.light {
  --bg: #eef0f4; --surface: #f8f9fb; --surface-2: #eaedf2; --border: #dfe3ea;
  --text: #14171c; --muted: #5d6470; --accent: #1f5fd0; --on: #0f7b6c; --on-soft: #d7efe9;
  --heat: #e3701a; --sun: #d98a00; --attention: #8a4b00; --heat-soft: #fde9d7;
  --danger: #c93b3b; --danger-soft: #fbe3e3; --track: #b8bfc9;
  --pill-bg: #ffffff; --pill-border: rgba(0, 0, 0, .1);
  --pill-shadow: 0 12px 28px rgba(15, 20, 30, .2), 0 4px 10px rgba(15, 20, 30, .12);
  --dock-fade: linear-gradient(to bottom, rgba(248, 249, 251, 0) 0%, rgba(248, 249, 251, .84) 45%, #f8f9fb 100%);
  color-scheme: light;
}
dialog.ef-dialog::backdrop {
  background: rgba(6, 8, 12, .62);
  touch-action: none;
  animation: ef-bd-in .12s ease-out forwards;
}
dialog.ef-dialog.closing::backdrop, dialog.ef-dialog.folding::backdrop {
  animation: ef-bd-out .1s ease-in forwards;
}
dialog.ef-dialog { overscroll-behavior: contain; }
/* Shown as a popover (see show()) the backdrop lets taps through to the page: this takes them, as the dialog itself. */
dialog.ef-dialog::before { content: ""; position: fixed; inset: 0; touch-action: none; }
dialog.ef-dialog * { box-sizing: border-box; }
dialog.ef-dialog button, dialog.ef-dialog select { font: inherit; color: inherit; touch-action: manipulation; }
.wx-ic, .pop-ic, .pop-ic-sm, .wx-dv-go svg { fill: none; stroke: currentColor; stroke-width: 1.9; stroke-linecap: round; stroke-linejoin: round; }
.pop-ic-fill { fill: currentColor; stroke: none; }
.pop-ic { display: block; width: 20px; height: 20px; }
.pop-ic-sm { display: inline-block; width: 14px; height: 14px; vertical-align: -2px; }
.muted { color: var(--muted); }

.ef-sheet {
  position: relative; display: flex; flex-direction: column;
  max-height: calc(100dvh - 16px);
  background: var(--surface); border: 1px solid var(--border); border-radius: 24px;
  box-shadow: 0 20px 56px rgba(0, 0, 0, .42); overflow: hidden;
  will-change: transform, opacity;
  animation: ef-sd-rise .13s cubic-bezier(.2, .9, .3, 1);
}
dialog.ef-dialog.closing .ef-sheet {
  animation: ef-sd-fall .1s cubic-bezier(.4, 0, 1, 1) forwards;
  pointer-events: none;
}
.ef-grab { display: none; }

/* Top bar */
.ef-topbar {
  display: grid; grid-template-columns: 40px 1fr 40px; align-items: center;
  padding: 12px 14px 6px; flex: none; touch-action: none;
}
.ef-topbar h3 {
  margin: 0; text-align: center; font-size: 17px; font-weight: 650; letter-spacing: -.01em;
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.ef-top-btn {
  display: grid; place-items: center; width: 36px; height: 36px; padding: 0; border: 0;
  border-radius: 50%; background: transparent; color: var(--text); cursor: pointer;
}
@media (hover: hover) { .ef-top-btn:hover { background: var(--surface-2); } }
.ef-top-btn[hidden] { visibility: hidden; display: grid !important; }

.ef-sheet-body {
  display: grid; grid-template-columns: minmax(0, 1fr); grid-auto-rows: max-content; gap: 16px; align-content: start;
  padding: 4px 18px 86px; overflow-y: auto; overscroll-behavior: contain; scrollbar-width: none;
  will-change: transform, opacity;
}
.ef-sheet-body.scrubbing { overflow-y: hidden; touch-action: none; }
.ef-sheet-body::-webkit-scrollbar { display: none; }

/* Period bar + KPI row */
.ef-period-row { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.ef-date-nav { display: flex; align-items: center; gap: 2px; min-width: 0; }
.ef-date-nav button {
  display: grid; place-items: center; width: 28px; height: 28px; padding: 0; border: 0;
  border-radius: 50%; background: transparent; color: var(--muted); cursor: pointer;
}
.ef-date-nav button:disabled { opacity: .25; cursor: default; }
@media (hover: hover) { .ef-date-nav button:not(:disabled):hover { background: var(--surface-2); color: var(--text); } }
.ef-date-title { font-size: 20px; font-weight: 650; letter-spacing: -.02em; white-space: nowrap; padding: 0 2px; }
.ef-period-wrap {
  position: relative; display: inline-flex; align-items: center;
  border: 1px solid var(--border); border-radius: 10px; background: var(--surface-2);
}
.ef-period-select {
  appearance: none; -webkit-appearance: none; border: 0; background: transparent;
  padding: 6px 30px 6px 12px; font-size: 13px; font-weight: 600; cursor: pointer; outline: none;
}
.ef-period-select option { background: var(--surface); color: var(--text); }
.ef-period-wrap .pop-ic { position: absolute; right: 8px; width: 15px; height: 15px; pointer-events: none; color: var(--muted); }

.ef-kpis { display: flex; flex-wrap: wrap; gap: 12px 32px; align-items: flex-end; min-height: 52px; }
.ef-kpi { display: grid; gap: 2px; }
.ef-kpi-lbl { display: inline-flex; align-items: center; gap: 4px; font-size: 13px; color: var(--muted); font-weight: 500; }
.ef-kpi-val { font-size: 26px; font-weight: 650; line-height: 1.1; letter-spacing: -.02em; font-variant-numeric: tabular-nums; }
.ef-kpi-val small { font-size: 14px; font-weight: 500; color: var(--muted); margin-left: 3px; }
.ef-kpi-sub { font-size: 13px; color: var(--muted); font-variant-numeric: tabular-nums; }
.sd-tags { display: flex; flex-wrap: wrap; gap: 6px; margin-top: -6px; }
.ef-tag { display: inline-flex; align-items: center; padding: 3px 10px; border-radius: 99px; font-size: 12px; font-weight: 600; background: var(--surface-2); color: var(--muted); }
.ef-tag.warn { background: var(--heat-soft); color: var(--attention); }
.ef-tag.err { background: var(--danger-soft); color: var(--danger); }

/* Charts (minimal left/right margins inside the sheet) */
.ef-chart-wrap { position: relative; margin: 0 -8px; padding: 0; overflow: hidden; touch-action: pan-y; -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; cursor: crosshair; }
.ef-chart-track { position: relative; will-change: transform; pointer-events: none; }
.ef-chart-cur { position: relative; }
.ef-chart-adj { position: absolute; top: 0; left: 0; width: 100%; height: 100%; pointer-events: none; }
.ef-chart-wrap svg { display: block; width: 100%; fill: none; stroke: none; }
.ef-chart-primary { height: 240px; min-height: 240px; }
.ef-chart-sub { height: 92px; min-height: 92px; }
.ef-chart-primary svg { height: 240px; }
.ef-chart-sub svg { height: 92px; }
.c-rule { stroke: var(--border); stroke-width: 1; }
.c-grid-v { stroke: var(--track); stroke-width: 1; stroke-dasharray: 2 4; opacity: .65; }
.c-dot { fill: var(--track); opacity: .75; }
.c-dot-major { opacity: 1; }
.c-tick { fill: var(--muted); font-size: 11px; font-weight: 600; font-variant-numeric: tabular-nums; }
.c-scale { fill: var(--muted); font-size: 11px; font-weight: 600; font-variant-numeric: tabular-nums; }
.c-corner { fill: var(--muted); font-size: 11.5px; font-weight: 600; opacity: .85; }
.c-line { fill: none; stroke: var(--c); stroke-width: 1.2; stroke-linejoin: round; stroke-linecap: round; }
.c-area { fill: var(--fill); }
.c-band { fill: var(--fill); opacity: .45; }
.c-ref { fill: none; stroke: var(--heat); stroke-width: 1.6; stroke-dasharray: 4 3; opacity: .88; }
.c-ahead { stroke-dasharray: 4 3; opacity: .85; }
.c-ahead-band { opacity: .25; }
.c-cursor { stroke: var(--text); stroke-width: 1.25; opacity: .7; }
.c-mark-halo { fill: var(--c); opacity: .28; }
.c-mark-core { fill: #ffffff; stroke: var(--c); stroke-width: 2; }
.c-now-ring { fill: var(--c); transform-box: fill-box; transform-origin: center; animation: ef-pulse-ring 2.6s cubic-bezier(.16, 1, .3, 1) infinite; }
.c-now-halo { fill: var(--c); transform-box: fill-box; transform-origin: center; animation: ef-pulse-halo 2.6s ease-in-out infinite; }
.c-now-core { fill: #ffffff; stroke: var(--c); stroke-width: 1.4; }
.c-empty { position: absolute; inset: 0 0 24px; display: grid; place-items: center; padding: 0 24px; text-align: center; font-size: 13px; color: var(--muted); }
@keyframes ef-pulse-ring {
  0% { transform: scale(.36); opacity: .5; }
  72% { transform: scale(1.75); opacity: 0; }
  100% { transform: scale(1.75); opacity: 0; }
}
@keyframes ef-pulse-halo {
  0%, 100% { transform: scale(.86); opacity: .2; }
  38% { transform: scale(1.16); opacity: .34; }
}
@keyframes ef-bd-in { from { opacity: 0; } to { opacity: 1; } }
@keyframes ef-bd-out { from { opacity: 1; } to { opacity: 0; } }
@keyframes ef-sd-rise { from { opacity: 0; transform: translateY(12px) scale(.98); } }
@keyframes ef-sd-fall { to { opacity: 0; transform: translateY(10px) scale(.98); } }
@keyframes ef-sd-up { from { opacity: 0; transform: translateY(44px); } }
@keyframes ef-sd-down { to { opacity: 0; transform: translateY(44px); } }
@keyframes ef-shimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }
.ef-skel {
  background: linear-gradient(90deg, var(--surface-2) 20%, color-mix(in srgb, var(--text) 10%, var(--surface-2)) 50%, var(--surface-2) 80%);
  background-size: 220% 100%;
  animation: ef-shimmer 1.35s ease-in-out infinite;
}
.ef-skel-val { display: inline-block; width: 68px; height: 26px; border-radius: 8px; vertical-align: middle; }
.ef-skel-chart { position: absolute; inset: 14px 12px 26px; border-radius: 12px; opacity: .75; pointer-events: none; }
.ef-skel-wx { display: grid; gap: 14px; }
.ef-skel-row { display: flex; gap: 10px; align-items: center; }
.ef-skel-box { border-radius: 12px; }

/* Collapsible sections (Charge Level, Energy Flow, Forecast) */
.ef-section { display: grid; gap: 10px; padding-top: 12px; border-top: 1px solid var(--border); }
.ef-sec-head {
  display: flex; align-items: center; justify-content: space-between; gap: 10px;
  padding: 2px 0; border: 0; background: none; cursor: pointer; text-align: left; width: 100%;
}
.ef-sec-title { display: flex; align-items: baseline; gap: 10px; font-size: 15px; font-weight: 650; }
.ef-sec-val { font-size: 15px; font-weight: 500; color: var(--muted); font-variant-numeric: tabular-nums; }
.ef-sec-chev { color: var(--muted); transition: transform .18s ease; }
.ef-section.collapsed .ef-sec-chev { transform: rotate(180deg); }
.ef-section.collapsed .ef-sec-body { display: none; }

/* Energy Flow breakdown cards */
.bt-flow { display: grid; gap: 10px; }
.bt-bar { display: flex; gap: 2px; height: 8px; border-radius: 99px; overflow: hidden; background: var(--surface-2); }
.bt-bar i { min-width: 3px; }
.ef-flow-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(136px, 1fr)); gap: 8px; }
.ef-flow-tile {
  display: flex; align-items: center; gap: 10px; padding: 10px 12px;
  border-radius: 14px; background: var(--surface-2); border: 1px solid transparent;
  min-width: 0; text-align: left;
}
button.ef-flow-tile { cursor: pointer; }
button.ef-flow-tile.active { border-color: var(--c, var(--accent)); }
@media (hover: hover) { button.ef-flow-tile:hover { border-color: var(--border); } }
.ef-flow-dot { width: 10px; height: 10px; border-radius: 50%; flex: none; background: var(--c); }
.ef-flow-meta { min-width: 0; }
.ef-flow-meta small { display: block; font-size: 11px; color: var(--muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ef-flow-meta b { display: block; font-size: 14px; font-weight: 650; font-variant-numeric: tabular-nums; white-space: nowrap; }

/* Sub-tabs (Weather Trend / Home extras) */
.ef-pills { display: flex; flex-wrap: wrap; gap: 6px; }
.ef-pills button {
  padding: 5px 12px; border: 0; border-radius: 99px; background: var(--surface-2);
  color: var(--muted); font-size: 12px; font-weight: 600; cursor: pointer;
}
.ef-pills button[aria-pressed="true"] { background: var(--text); color: var(--surface); }

/* Stats cards */
.sd-stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(108px, 1fr)); gap: 8px; }
.sd-stats div { padding: 9px 12px; border-radius: 12px; background: var(--surface-2); min-width: 0; }
.sd-stats small { display: block; font-size: 11px; color: var(--muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sd-stats b { display: block; font-weight: 650; font-variant-numeric: tabular-nums; font-size: 14px; margin-top: 1px; }

/* Floating bottom nav pill */
.ef-nav-dock {
  position: absolute; left: 0; right: 0; bottom: 0; display: flex; justify-content: center;
  padding: 28px 16px 14px; background: var(--dock-fade);
  pointer-events: none; z-index: 4;
}
.ef-nav-pill {
  pointer-events: auto; display: inline-flex; align-items: center; gap: 4px;
  padding: 6px 10px; border-radius: 999px;
  background: var(--pill-bg); border: 1px solid var(--pill-border);
  box-shadow: var(--pill-shadow);
}
.ef-nav-btn {
  position: relative; display: grid; place-items: center; width: 44px; height: 40px; padding: 0;
  border: 0; border-radius: 999px; background: transparent; color: var(--muted); cursor: pointer;
  transition: color .15s ease, background .15s ease;
}
.ef-nav-btn[aria-current="page"] { color: var(--text); }
.ef-nav-btn[aria-current="page"]::after {
  content: ""; position: absolute; bottom: 2px; width: 5px; height: 5px; border-radius: 50%;
  background: var(--c, var(--text));
}
.ef-nav-btn .ef-nav-badge {
  position: absolute; top: 5px; right: 6px; font-size: 9px; font-weight: 700;
  line-height: 1; color: var(--c, var(--muted));
}
@media (hover: hover) { .ef-nav-btn:hover { color: var(--text); background: rgba(128,128,128,.12); } }

/* Weather & Solar day-page section */
.wx-block { display: grid; gap: 14px; }
.wx-ic { display: block; color: var(--muted); }
.wx-ic .wx-sun { stroke: var(--sun); }
.wx-ic .wx-moon { stroke: var(--muted); }
.wx-ic .wx-drop { stroke: var(--accent); }
.wx-ic .wx-snow { stroke: var(--accent); stroke-width: 2.6; }
.wx-ic .wx-bolt { stroke: var(--sun); }
.wx-now { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px 20px; }
.wx-main { display: flex; align-items: center; gap: 12px; min-width: 0; }
.wx-big .wx-ic { width: 48px; height: 48px; flex: none; stroke-width: 1.6; color: var(--text); }
.zone-temp { font-size: 40px; font-weight: 650; line-height: 1; letter-spacing: -.03em; font-variant-numeric: tabular-nums; }
.zone-temp small { font-size: 18px; font-weight: 500; margin-left: 2px; color: var(--muted); }
.wx-text { font-size: 14px; color: var(--muted); margin-top: 2px; }
.wx-facts { display: grid; grid-template-columns: repeat(2, minmax(0, auto)); gap: 4px 18px; margin: 0; font-size: 12.5px; }
.wx-facts div { display: flex; align-items: baseline; gap: 6px; white-space: nowrap; }
.wx-facts dt { color: var(--muted); }
.wx-facts dd { margin: 0; font-variant-numeric: tabular-nums; font-weight: 500; }
.wx-day { display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 6px 2px; border-radius: 10px; font-size: 13px; font-variant-numeric: tabular-nums; transition: background .15s ease; }
.wx-day.active { background: var(--surface-2); }
.wx-day .wx-ic { width: 26px; height: 26px; flex: none; stroke-width: 1.8; }
.wx-when { color: var(--muted); font-size: 12px; line-height: 1.25; white-space: nowrap; }
.wx-day.active .wx-when { color: var(--text); font-weight: 600; }
.wx-rain { color: var(--accent); font-size: 11px; line-height: 1.25; font-weight: 600; height: 14px; }
.wx-days { display: grid; grid-template-columns: repeat(var(--wx-days, 6), minmax(0, 1fr)); align-items: start; gap: 4px; padding-top: 12px; border-top: 1px solid var(--border); }
.wx-day[data-wx-jump] { cursor: pointer; }
@media (hover: hover) { .wx-day[data-wx-jump]:hover { background: var(--surface-2); } }
.wx-range { display: flex; gap: 5px; line-height: 1.25; }
.wx-pv-day { color: var(--sun); font-size: 11px; line-height: 1.25; font-weight: 600; white-space: nowrap; }
.wx-pv-day span { font-weight: 400; opacity: .8; }
.wx-pv { display: grid; gap: 6px; padding-top: 12px; border-top: 1px solid var(--border); }
.wx-pv-head { display: flex; justify-content: space-between; align-items: baseline; gap: 10px; font-size: 13px; }
.wx-pv-title { color: var(--muted); }
.wx-pv-sum { font-variant-numeric: tabular-nums; text-align: right; }
.wx-pv-chart { position: relative; padding-bottom: 18px; }
.wx-pv-chart svg { display: block; width: 100%; height: 96px; overflow: hidden; fill: none; stroke: none; }
.wx-pv-grid { stroke: var(--border); stroke-width: 1; fill: none; vector-effect: non-scaling-stroke; }
.wx-pv-made { stroke: var(--sun); stroke-width: 1.5; stroke-linejoin: round; vector-effect: non-scaling-stroke; }
.wx-pv-expected { fill: none; stroke: var(--heat); stroke-width: 2; stroke-dasharray: 5 4; stroke-linecap: round; vector-effect: non-scaling-stroke; }
.wx-pv-cloud { fill: none; stroke: color-mix(in srgb, var(--text) 45%, transparent); stroke-width: 1.5; stroke-linejoin: round; vector-effect: non-scaling-stroke; }
.wx-pv-now { stroke: var(--muted); stroke-width: 1; stroke-dasharray: 2 3; opacity: .6; vector-effect: non-scaling-stroke; }
.wx-pv-scale { position: absolute; right: 0; transform: translateY(-115%); font-size: 11px; color: var(--muted); font-variant-numeric: tabular-nums; }
.wx-pv-ticks { position: absolute; left: 0; right: 0; bottom: 0; height: 14px; font-size: 11px; color: var(--muted); font-variant-numeric: tabular-nums; }
.wx-pv-ticks span { position: absolute; transform: translateX(-50%); white-space: nowrap; }
.wx-pv-key { display: flex; flex-wrap: wrap; gap: 6px 14px; font-size: 11px; color: var(--muted); }
.wx-pv-key span::before { content: ""; display: inline-block; width: 14px; height: 0; margin-right: 5px; vertical-align: middle; }
.wx-pv-key-made::before { border-top: 6px solid color-mix(in srgb, var(--sun) 35%, transparent); }
.wx-pv-key-expected::before { border-top: 2px dashed var(--heat); }
.wx-pv-key-cloud::before { border-top: 2px solid color-mix(in srgb, var(--text) 45%, transparent); }
.wx-sky { display: grid; gap: 4px; }
.wx-sky-icons { position: relative; height: 24px; }
.wx-sky-ic { position: absolute; top: 0; transform: translateX(-50%); }
.wx-sky-ic .wx-ic { width: 24px; height: 24px; flex: none; stroke-width: 1.7; }
.wx-sky-ic.now .wx-ic { color: var(--text); filter: drop-shadow(0 0 5px color-mix(in srgb, var(--sun) 55%, transparent)); }
.wx-bands { position: relative; height: 5px; }
.wx-band { position: absolute; top: 0; bottom: 0; border-radius: 3px; background: var(--muted); opacity: .5; }
.wx-band.now { opacity: 1; }
.wx-band-clear { background: var(--sun); opacity: .75; }
.wx-band-partly { background: color-mix(in srgb, var(--sun) 50%, var(--muted)); opacity: .7; }
.wx-band-fog { opacity: .3; }
.wx-band-drizzle { background: var(--accent); opacity: .4; }
.wx-band-rain-light { background: var(--accent); opacity: .55; }
.wx-band-rain { background: var(--accent); opacity: .75; }
.wx-band-rain-heavy { background: var(--accent); opacity: 1; }
.wx-band-sleet { background: color-mix(in srgb, var(--accent) 55%, var(--text)); opacity: .75; }
.wx-band-snow { background: var(--text); opacity: .7; }
.wx-band-thunder { background: var(--heat); opacity: .85; }
.wx-band-clear.night, .wx-band-partly.night { background: color-mix(in srgb, var(--accent) 30%, var(--muted)); opacity: .45; }
.wx-dv { min-width: 0; margin: 0 -18px; padding-top: 10px; border-top: 1px solid var(--border); }
.wx-dv-pages { display: flex; overflow-x: auto; scroll-snap-type: x mandatory; overscroll-behavior-x: contain; scrollbar-width: none; }
.wx-dv-pages::-webkit-scrollbar { display: none; }
.wx-dv-page { flex: 0 0 100%; min-width: 0; display: grid; gap: 10px; align-content: start; padding: 0 18px; scroll-snap-align: start; scroll-snap-stop: always; }
.wx-dv-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.wx-dv-title { display: flex; align-items: baseline; justify-content: center; flex-wrap: wrap; gap: 0 8px; min-width: 0; font-size: 15px; }
.wx-dv-title .muted { font-size: 13px; }
.wx-dv-go { flex: none; display: grid; place-items: center; width: 32px; height: 32px; padding: 0; border: 1px solid var(--border); border-radius: 50%; background: transparent; cursor: pointer; }
.wx-dv-go svg { width: 17px; height: 17px; }
.wx-dv-go:disabled { opacity: .3; cursor: default; }
.wx-dv-sum { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 4px 12px; font-size: 13px; font-variant-numeric: tabular-nums; }
.wx-dv-sum .wx-ic { width: 22px; height: 22px; flex: none; stroke-width: 1.8; margin-right: -6px; }
.wx-dv-sum .wx-rain { font-size: 13px; }
.wx-dv-page .wx-pv { padding-top: 0; border-top: 0; }
.wx-loading { font-size: 13px; color: var(--muted); padding: 8px 0; text-align: center; }
@media (max-width: 639px) {
  dialog.ef-dialog, dialog.ef-dialog.wide {
    width: 100vw; max-width: 100vw;
    margin: auto 0 0;
    max-height: calc(100dvh - max(16px, env(safe-area-inset-top)));
  }
  .ef-sheet {
    max-height: calc(100dvh - max(16px, env(safe-area-inset-top)));
    border-width: 1px 0 0; border-radius: 24px 24px 0 0;
    box-shadow: 0 -12px 40px rgba(0, 0, 0, .36);
    animation: ef-sd-up .14s cubic-bezier(.2, .9, .3, 1);
  }
  .ef-sheet-body { padding-bottom: calc(86px + env(safe-area-inset-bottom)); }
  .ef-nav-dock { padding-bottom: calc(14px + env(safe-area-inset-bottom)); }
  dialog.ef-dialog.closing .ef-sheet {
    animation: ef-sd-down .11s cubic-bezier(.4, 0, 1, 1) forwards;
  }
  .ef-grab { display: grid; place-items: center; padding: 8px 0 2px; flex: none; touch-action: none; }
  .ef-grab::before { content: ""; width: 38px; height: 4px; border-radius: 99px; background: var(--track); }
  .ef-topbar { padding-top: 2px; }
  .ef-chart-wrap { margin: 0 -18px; }
}
@media (prefers-reduced-motion: reduce) {
  dialog.ef-dialog::backdrop, dialog.ef-dialog.closing::backdrop, dialog.ef-dialog.folding::backdrop,
  .ef-sheet, dialog.ef-dialog.closing .ef-sheet, .c-now-halo, .c-now-ring, .ef-skel { animation: none; }
  .c-now-ring { display: none; }
}
`;

// ---------- Date & math helpers ----------
const popMidnight = (t) => new Date(t).setHours(0, 0, 0, 0);
export const popAddDays = (day, n) => { const d = new Date(day); d.setDate(d.getDate() + n); return d.setHours(0, 0, 0, 0); };
export const popToday = () => popMidnight(Date.now());
const popShortDate = (date) => dayText(date, { day: "numeric", month: "short" });

function popBounds(day, period) {
  const date = new Date(day), year = date.getFullYear(), month = date.getMonth();
  if (period === "Month") return [new Date(year, month, 1).getTime(), new Date(year, month + 1, 1).getTime()];
  if (period === "Year") return [new Date(year, 0, 1).getTime(), new Date(year + 1, 0, 1).getTime()];
  if (period === "Week") {
    const monday = popAddDays(day, -((date.getDay() + 6) % 7));
    return [monday, popAddDays(monday, 7)];
  }
  return [day, popAddDays(day, 1)];
}

function popRangeLabel(day, period) {
  const date = new Date(day), t = popToday();
  if (period === "Month") return headline(dayText(date, { month: "long" }));
  if (period === "Year") return String(date.getFullYear());
  if (period === "Week") {
    const [s, e] = popBounds(day, "Week");
    return `${popShortDate(s)} – ${popShortDate(popAddDays(e, -1))}`;
  }
  if (day === t) return say("Today");
  if (day === popAddDays(t, -1)) return say("Yesterday");
  if (day === popAddDays(t, 1)) return say("Tomorrow");
  return headline(dayText(date, { weekday: "short", day: "numeric", month: "short" }));
}

function popPointAt(points, ts) {
  let lo = 0, hi = points.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (points[mid][0] === ts) return points[mid];
    if (points[mid][0] < ts) lo = mid + 1; else hi = mid - 1;
  }
  return null;
}

function integratePeriodKwh(data, period) {
  if (!data) return { pos: null, neg: null, peak: null };
  const bucketSec = POPUP_PERIODS[period].bucket;
  const rows = period === "Day" ? (data.line || []) : (data.averages || []);
  const nowSec = Date.now() / 1000;
  let pos = 0, neg = 0, peak = 0, count = 0;
  for (const r of rows) {
    const ts = r[0], v = r[1];
    if (ts > nowSec || !Number.isFinite(v)) continue;
    count++;
    if (v > 0) { pos += (v * bucketSec) / 3600000; if (v > peak) peak = v; }
    else if (v < 0) { neg += (-v * bucketSec) / 3600000; if (-v > peak) peak = -v; }
  }
  if (period !== "Day" && data.line?.length) {
    for (const [ts, lo, hi] of data.line) {
      if (ts > nowSec) continue;
      peak = Math.max(peak, Math.abs(lo), Math.abs(hi));
    }
  }
  return count ? { pos, neg, peak } : { pos: null, neg: null, peak: null };
}

// ---------- EnergyFlowPopup controller ----------
export class EnergyFlowPopup {
  constructor(card) {
    this.card = card;
    this.dialog = document.createElement("dialog");
    this.dialog.className = "ef-dialog";
    this.dialog.innerHTML = `<div class="ef-sheet">
      <div class="ef-grab" aria-hidden="true"></div>
      <header class="ef-topbar">
        <button type="button" class="ef-top-btn" data-popup-close>${POP_IC.back}</button>
        <h3 class="ef-top-title"></h3>
        <button type="button" class="ef-top-btn" data-popup-more="">${POP_IC.dots}</button>
      </header>
      <div class="ef-sheet-body"></div>
      <nav class="ef-nav-dock"><div class="ef-nav-pill"></div></nav>
    </div>`;
    this.sheet = this.dialog.querySelector(".ef-sheet");
    this.titleEl = this.dialog.querySelector(".ef-top-title");
    this.closeBtn = this.dialog.querySelector("[data-popup-close]");
    this.navDock = this.dialog.querySelector(".ef-nav-dock");
    this.moreBtn = this.dialog.querySelector("[data-popup-more]");
    this.body = this.dialog.querySelector(".ef-sheet-body");
    this.navPill = this.dialog.querySelector(".ef-nav-pill");
    // Shown as a top-layer popover where the browser has them. showModal() makes the page behind inert, and restyling
    // the picture's two thousand nodes for that held the sheet back: a tenth of a second on a desktop, far longer on a
    // phone. A popover opens in a few milliseconds; the history and forecast then fill their skeletons.
    this.usePopover = typeof this.dialog.showPopover === "function";
    if (this.usePopover) {
      this.dialog.setAttribute("popover", "manual");
      this.dialog.setAttribute("aria-modal", "true");
    }
    this.shown = false;
    card.shadowRoot.appendChild(this.dialog);

    this.active = null; // { part, extraEntity, wxTab }
    this.day = popToday();
    this.period = "Day";
    this.scrub = null; // epoch ms (shared across primary & secondary charts!)
    this.collapsed = loadCollapsed();
    this.cache = new Map();
    this.solarMadeCache = new Map();
    this.weatherData = null;
    this.weatherError = "";
    this.weatherPending = false;
    this.wxDayDate = null;
    this.wxTouching = false;
    this.drag = null;
    this.scrollLockPrev = null;
    this.touchOrigin = null;
    this.animating = false;
    this.chartAnimDay = null;

    this.bindEvents();
  }

  get open() { return this.shown; }
  hour12() { return resolveHour12(this.card.config.time_format, this.card._hass); }
  isFahrenheit() { return /F/i.test(this.card._hass?.config?.unit_system?.temperature || ""); }
  tempUnit() { return this.isFahrenheit() ? "°F" : "°C"; }
  fmtTemp(c, digits = 1) {
    if (c === null || c === undefined || !Number.isFinite(c)) return "–";
    const v = this.isFahrenheit() ? (c * 9) / 5 + 32 : c;
    return digits === 0 ? `${Math.round(v)}°` : decimals(v, digits);
  }
  windUnitPref() {
    const len = this.card._hass?.config?.unit_system?.length;
    const wEnt = this.card.config.weather && this.card._hass?.states?.[this.card.config.weather];
    const wu = String(wEnt?.attributes?.wind_speed_unit || "").toLowerCase();
    if (wu.includes("mph")) return "mph";
    if (wu === "m/s" || wu === "ms") return "ms";
    if (wu.includes("km")) return "kmh";
    return len === "mi" ? "mph" : "kmh";
  }
  location() {
    const cfg = this.card.config, hc = this.card._hass?.config;
    const latitude = Number(cfg.latitude ?? hc?.latitude);
    const longitude = Number(cfg.longitude ?? hc?.longitude);
    const panelsLatitude = cfg.solar.latitude !== undefined ? Number(cfg.solar.latitude) : latitude;
    const panelsLongitude = cfg.solar.longitude !== undefined ? Number(cfg.solar.longitude) : longitude;
    return { latitude, longitude, panelsLatitude, panelsLongitude };
  }

  bindEvents() {
    this.dialog.addEventListener("click", (ev) => {
      if (ev.target === this.dialog) this.close();
    });
    this.dialog.addEventListener("cancel", (ev) => {
      ev.preventDefault();
      this.close();
    });

    // Prevent wheel and touch overscroll from chaining to Home Assistant's background view.
    this.dialog.addEventListener("wheel", (ev) => {
      const hScroll = ev.target.closest?.(".wx-hours, .wx-dv-pages");
      if (hScroll && Math.abs(ev.deltaX) > Math.abs(ev.deltaY)) return;
      const inBody = !!ev.target.closest?.(".ef-sheet-body");
      const b = this.body;
      const canScroll = inBody && b.scrollHeight > b.clientHeight + 1;
      if (!canScroll
        || (ev.deltaY < 0 && b.scrollTop <= 0)
        || (ev.deltaY > 0 && b.scrollTop + b.clientHeight >= b.scrollHeight - 1)) {
        ev.preventDefault();
      }
    }, { passive: false });
    const HOLD_MS = 280, MOVE_PX = 10;
    this.dialog.addEventListener("touchstart", (ev) => {
      if (this.animating) return;
      if (ev.touches.length === 1) {
        if (this.touchOrigin) endTouch(ev, true);
        if (this.slideTimer) {
          clearTimeout(this.slideTimer);
          this.slideTimer = null;
          this.resetChartTracks();
          this.body.style.transition = "";
          this.body.style.transform = "";
          this.body.style.opacity = "";
        }
        const t0 = ev.touches[0];
        const now = Date.now(), x = t0.clientX, y = t0.clientY;
        const items = this.navItems();
        const curIdx = items.findIndex(([part]) => part === this.active?.part);
        const chartWrap = ev.target.closest?.(".ef-chart-wrap") || null;
        const o = {
          touchId: t0.identifier,
          x, y, t: now, lastX: x, lastY: y, lastT: now,
          samples: [[now, x, y]],
          inHScroll: !!ev.target.closest?.(".wx-hours, .wx-dv-pages"),
          inChart: !!chartWrap,
          chartWrap,
          chartRect: chartWrap ? chartWrap.getBoundingClientRect() : null,
          chartW: chartWrap ? (chartWrap.clientWidth || this.body.clientWidth || 360) : 0,
          chartAdjDir: 0,
          chartAdjDay: null,
          inSheet: !!ev.target.closest?.(".ef-sheet"),
          inHeader: !!ev.target.closest?.(".ef-grab, .ef-topbar"),
          atTop: this.body.scrollTop <= 1,
          curIdx, navLen: items.length,
          scrubbed: false,
          holdTimer: null,
          pulling: false,
          horizontal: false,
          lastDx: 0, lastDy: 0,
        };
        if (chartWrap && this.active) {
          o.holdTimer = setTimeout(() => {
            if (this.touchOrigin !== o || o.horizontal || o.pulling) return;
            o.holdTimer = null;
            o.scrubbed = true;
            o.chartRect = chartWrap.getBoundingClientRect();
            this.body.classList.add("scrubbing");
            navigator.vibrate?.(8);
            this.scrubAtRect(o.chartRect, o.lastX);
          }, HOLD_MS);
        }
        this.touchOrigin = o;
      } else if (this.touchOrigin && !this.touchOrigin.scrubbed) {
        endTouch(ev, true);
      }
    }, { passive: true });
    this.onWinTouchMove = (ev) => {
      const o = this.touchOrigin;
      if (!o || !o.scrubbed) return;
      const t = [...ev.touches].find((item) => item.identifier === o.touchId) || ev.touches[0];
      if (!t) return;
      ev.preventDefault();
      o.lastX = t.clientX; o.lastY = t.clientY; o.lastT = Date.now();
      this.scrubAtRect(o.chartRect, t.clientX);
    };
    this.dialog.addEventListener("touchmove", (ev) => {
      const o = this.touchOrigin;
      if (!o) return;
      if (o.scrubbed) { ev.preventDefault(); return; }
      if (ev.touches.length !== 1) return;
      const cx = ev.touches[0].clientX, cy = ev.touches[0].clientY, now = Date.now();
      o.lastX = cx; o.lastY = cy; o.lastT = now;
      o.samples.push([now, cx, cy]);
      while (o.samples.length > 2 && now - o.samples[0][0] > 110) o.samples.shift();
      const dx = cx - o.x, dy = cy - o.y;
      if (o.holdTimer && (Math.abs(dx) > MOVE_PX || Math.abs(dy) > MOVE_PX)) {
        clearTimeout(o.holdTimer);
        o.holdTimer = null;
      }
      if (!o.pulling && !o.horizontal) {
        const horizMin = o.inChart ? 10 : 14;
        const horizRatio = o.inChart ? 1.2 : 1.25;
        if (!o.inHScroll && o.inSheet && Math.abs(dx) > horizMin && Math.abs(dx) > Math.abs(dy) * horizRatio) {
          o.horizontal = true;
          if (o.holdTimer) { clearTimeout(o.holdTimer); o.holdTimer = null; }
          clearTimeout(this.slideTimer);
          this.slideTimer = null;
          if (o.inChart) {
            o.chartW = o.chartWrap?.clientWidth || this.body.clientWidth || 360;
            for (const tr of this.body.querySelectorAll(".ef-chart-track")) tr.style.transition = "none";
            this.mountChartNeighbor(dx < 0 ? 1 : -1, o);
          } else {
            this.body.style.transition = "none";
          }
        } else if (o.inSheet && (o.inHeader || o.atTop) && dy > 18 && dy > Math.abs(dx) * 1.6) {
          o.pulling = true;
          if (o.holdTimer) { clearTimeout(o.holdTimer); o.holdTimer = null; }
          clearTimeout(this.dismissTimer);
          clearTimeout(this.heightTimer);
          this.sheet.style.height = "";
          this.sheet.style.transition = "none";
        }
      }
      if (o.pulling) {
        ev.preventDefault();
        const pull = Math.max(0, dy - 18);
        o.lastDy = pull;
        const sc = 1 - Math.min(0.035, pull / 3200);
        this.sheet.style.transform = `translateY(${pull.toFixed(1)}px) scale(${sc.toFixed(4)})`;
        return;
      }
      if (o.horizontal) {
        ev.preventDefault();
        o.lastDx = dx;
        if (o.inChart) {
          if (dx !== 0) {
            const dir = dx < 0 ? 1 : -1;
            if (dir !== o.chartAdjDir) this.mountChartNeighbor(dir, o);
          }
          const w = o.chartW || 360;
          const shift = o.chartAdjDay != null
            ? Math.max(-w, Math.min(w, dx))
            : Math.max(-w * 0.25, Math.min(w * 0.25, dx * 0.2));
          for (const tr of this.body.querySelectorAll(".ef-chart-track")) {
            tr.style.transform = `translateX(${shift.toFixed(1)}px)`;
          }
          return;
        }
        const canStep = (dx < 0 && o.curIdx >= 0 && o.curIdx < o.navLen - 1) || (dx > 0 && o.curIdx > 0);
        const shift = canStep ? dx * 0.82 : dx * 0.2;
        this.body.style.transform = `translateX(${shift.toFixed(1)}px)`;
        if (canStep) this.body.style.opacity = Math.max(0.55, 1 - Math.abs(dx) / 720).toFixed(3);
        return;
      }
      if (o.inHScroll && Math.abs(dx) > Math.abs(dy)) return;
      const inBody = !!ev.target.closest?.(".ef-sheet-body");
      const b = this.body;
      const canScroll = inBody && b.scrollHeight > b.clientHeight + 1;
      if (!canScroll
        || (dy > 0 && b.scrollTop <= 0)
        || (dy < 0 && b.scrollTop + b.clientHeight >= b.scrollHeight - 1)) {
        ev.preventDefault();
      }
    }, { passive: false });
    const endTouch = (ev, cancelled) => {
      const o = this.touchOrigin;
      this.touchOrigin = null;
      if (!o) return;
      if (o.holdTimer) { clearTimeout(o.holdTimer); o.holdTimer = null; }
      if (o.scrubbed) {
        this.body.classList.remove("scrubbing");
        this.scrub = null;
        this.redrawChartsAndKpis();
        return;
      }
      const now = Date.now();
      const tMatch = [...(ev.changedTouches || [])].find((item) => item.identifier === o.touchId) || ev.changedTouches?.[0];
      const endX = tMatch ? tMatch.clientX : o.lastX;
      const endY = tMatch ? tMatch.clientY : o.lastY;
      const stale = now - o.lastT > 80;
      let recentVx = 0, recentVy = 0;
      if (!stale && o.samples.length) {
        const ref = o.samples[0];
        const dt = Math.max(16, now - ref[0]);
        recentVx = (endX - ref[1]) / dt;
        recentVy = (endY - ref[2]) / dt;
      }

      if (o.pulling) {
        const sheetH = this.sheet.offsetHeight || 520;
        const farEnough = o.lastDy > Math.max(180, sheetH * 0.34);
        const fastFlick = o.lastDy > 90 && recentVy > 1.15;
        if (!cancelled && (farEnough || fastFlick)) {
          this.dialog.classList.add("folding");
          this.sheet.style.transition = "transform .16s cubic-bezier(.4, 0, 1, 1), opacity .14s ease";
          this.sheet.style.transform = "translateY(105%) scale(.96)";
          this.sheet.style.opacity = "0";
          clearTimeout(this.dismissTimer);
          this.dismissTimer = setTimeout(() => this.close(true), 155);
        } else {
          this.sheet.style.transition = "transform .3s cubic-bezier(.2, .9, .3, 1.04)";
          this.sheet.style.transform = "translateY(0px) scale(1)";
          clearTimeout(this.dismissTimer);
          this.dismissTimer = setTimeout(() => {
            if (this.sheet) { this.sheet.style.transition = ""; this.sheet.style.transform = ""; }
          }, 310);
        }
        return;
      }
      if (o.horizontal) {
        const dx = endX - o.x;
        const dir = dx < 0 ? 1 : -1;
        if (o.inChart) {
          const w = o.chartW || 360;
          const dirMatch = o.chartAdjDir === dir && o.chartAdjDay != null;
          const overHalf = Math.abs(dx) > w * 0.5;
          const decisiveFlick = Math.abs(dx) > Math.max(60, w * 0.16) && Math.abs(recentVx) > 0.75 && Math.sign(recentVx) === Math.sign(dx);
          const tracks = [...this.body.querySelectorAll(".ef-chart-track")];
          if (!cancelled && dirMatch && (overHalf || decisiveFlick)) {
            const targetDay = o.chartAdjDay;
            const targetX = o.chartAdjDir > 0 ? -w : w;
            const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
            if (reduced) {
              const st = this.body.scrollTop;
              this.day = targetDay;
              this.scrub = null;
              this.renderSheet();
              this.body.scrollTop = st;
            } else {
              this.animating = true;
              this.chartAnimDay = targetDay;
              for (const tr of tracks) {
                tr.style.transition = "transform .17s cubic-bezier(.22, 1, .36, 1)";
                tr.style.transform = `translateX(${targetX}px)`;
              }
              clearTimeout(this.slideTimer);
              this.slideTimer = setTimeout(() => {
                this.slideTimer = null;
                const st = this.body.scrollTop;
                this.day = targetDay;
                this.scrub = null;
                this.animating = false;
                this.chartAnimDay = null;
                this.renderSheet();
                this.body.scrollTop = st;
              }, 175);
            }
          } else {
            for (const tr of tracks) {
              tr.style.transition = "transform .2s cubic-bezier(.22, 1, .36, 1)";
              tr.style.transform = "translateX(0px)";
            }
            clearTimeout(this.slideTimer);
            this.slideTimer = setTimeout(() => {
              this.slideTimer = null;
              this.resetChartTracks();
            }, 210);
          }
          return;
        }
        const items = this.navItems();
        const nextIdx = o.curIdx + dir;
        const sheetW = this.sheet.offsetWidth || 380;
        const canStep = o.curIdx >= 0 && nextIdx >= 0 && nextIdx < items.length;
        const farEnough = Math.abs(dx) > Math.max(68, sheetW * 0.2);
        const fastFlick = Math.abs(dx) > 34 && Math.abs(recentVx) > 0.65 && Math.sign(recentVx) === Math.sign(dx);
        if (!cancelled && canStep && (farEnough || fastFlick)) {
          this.switchPart(items[nextIdx][0], dir, true);
        } else {
          this.body.style.transition = "transform .28s cubic-bezier(.22, 1, .36, 1), opacity .22s ease";
          this.body.style.transform = "translateX(0px)";
          this.body.style.opacity = "1";
          clearTimeout(this.slideTimer);
          this.slideTimer = setTimeout(() => {
            this.slideTimer = null;
            this.body.style.transition = "";
            this.body.style.transform = "";
            this.body.style.opacity = "";
          }, 290);
        }
      }
    };
    this.onWinTouchEnd = (ev) => {
      const o = this.touchOrigin;
      if (!o) return;
      const stillHeld = ev.touches && [...ev.touches].some((item) => item.identifier === o.touchId);
      if (!stillHeld || !ev.touches?.length) endTouch(ev, false);
    };
    this.onWinTouchCancel = (ev) => {
      const o = this.touchOrigin;
      if (!o) return;
      const stillHeld = ev.touches && [...ev.touches].some((item) => item.identifier === o.touchId);
      if (!o.scrubbed || !stillHeld || !ev.touches?.length) endTouch(ev, true);
    };
    this.dialog.addEventListener("keydown", (ev) => {
      if (!this.open || !this.active) return;
      // A popover has no Escape or focus trap of its own, as a modal dialog does.
      if (this.usePopover && ev.key === "Tab") {
        const stops = [...this.dialog.querySelectorAll("button, select")].filter((el) => !el.disabled && !el.hidden && el.getClientRects().length);
        const at = stops.indexOf(this.dialog.getRootNode().activeElement);
        const to = ev.shiftKey ? (at <= 0 ? stops.length - 1 : -1) : (at === stops.length - 1 ? 0 : -1);
        if (to >= 0 && stops[to]) { ev.preventDefault(); stops[to].focus(); }
        return;
      }
      if (ev.target?.tagName === "SELECT" || ev.target?.tagName === "INPUT") return;
      if (this.usePopover && ev.key === "Escape") { ev.preventDefault(); this.close(); return; }
      if (ev.key === "ArrowLeft") { ev.preventDefault(); this.stepPart(-1); }
      else if (ev.key === "ArrowRight") { ev.preventDefault(); this.stepPart(1); }
    });

    this.dialog.querySelector(".ef-topbar").addEventListener("click", (ev) => {
      if (ev.target.closest("[data-popup-close]")) { this.close(); return; }
      const more = ev.target.closest("[data-popup-more]");
      if (more && more.dataset.popupMore) {
        const entityId = more.dataset.popupMore;
        this.close(true);
        this.card.dispatchEvent(new CustomEvent("hass-more-info", { detail: { entityId }, bubbles: true, composed: true }));
      }
    });

    this.navPill.addEventListener("click", (ev) => {
      const btn = ev.target.closest("[data-nav-part]");
      if (!btn || !this.active) return;
      const nextPart = btn.dataset.navPart;
      if (nextPart === this.active.part && !this.active.extraEntity) return;
      const items = this.navItems();
      const fromIdx = items.findIndex(([p]) => p === this.active.part);
      const toIdx = items.findIndex(([p]) => p === nextPart);
      const dir = fromIdx >= 0 && toIdx >= 0 && fromIdx !== toIdx ? Math.sign(toIdx - fromIdx) : 0;
      this.switchPart(nextPart, dir, false);
    });

    this.body.addEventListener("change", (ev) => {
      const sel = ev.target.closest("[data-period-select]");
      if (sel) {
        this.period = sel.value;
        this.scrub = null;
        this.renderSheet();
      }
    });

    this.body.addEventListener("click", (ev) => {
      const shiftBtn = ev.target.closest("[data-day-shift]");
      if (shiftBtn && !shiftBtn.disabled) { this.shiftDay(Number(shiftBtn.dataset.dayShift), true); return; }

      const toggleSec = ev.target.closest("[data-sec-toggle]");
      if (toggleSec) {
        const fromH = this.sheet.getBoundingClientRect().height;
        const id = toggleSec.dataset.secToggle;
        if (this.collapsed.has(id)) this.collapsed.delete(id); else this.collapsed.add(id);
        saveCollapsed(this.collapsed);
        toggleSec.closest(".ef-section")?.classList.toggle("collapsed", this.collapsed.has(id));
        this.animateSheetHeight(fromH);
        return;
      }

      const extraBtn = ev.target.closest("[data-extra-select]");
      if (extraBtn && this.active) {
        this.active.extraEntity = extraBtn.dataset.extraSelect;
        this.scrub = null;
        this.renderSheet();
        return;
      }

      const go = ev.target.closest("[data-wx-go]");
      if (go && !go.disabled) {
        const el = go.closest(".wx-dv-pages");
        if (!el) return;
        const i = Math.round(el.scrollLeft / el.clientWidth) + Number(go.dataset.wxGo);
        el.scrollTo({ left: Math.max(0, Math.min(el.children.length - 1, i)) * el.clientWidth, behavior: "smooth" });
        return;
      }

      const jump = ev.target.closest("[data-wx-jump]");
      if (jump) {
        const targetDate = jump.dataset.wxJump;
        const pagesEl = this.body.querySelector(".wx-dv-pages");
        if (!pagesEl) return;
        const idx = [...pagesEl.children].findIndex((p) => p.dataset.wxDate === targetDate);
        if (idx >= 0) {
          this.wxDayDate = targetDate;
          pagesEl.scrollTo({ left: idx * pagesEl.clientWidth, behavior: "smooth" });
        }
      }
    });

    // Synchronized mouse scrubbing across primary and secondary charts (touch scrubbing is handled above).
    this.body.addEventListener("pointerdown", (ev) => {
      if (ev.pointerType !== "mouse" || ev.button !== 0 || !this.active) return;
      const wrap = ev.target.closest(".ef-chart-wrap");
      if (!wrap) return;
      const rect = wrap.getBoundingClientRect();
      this.drag = { id: ev.pointerId, rect };
      this.scrubAtRect(rect, ev.clientX);
    });
    this.onWinPointerMove = (ev) => {
      if (!this.drag || ev.pointerId !== this.drag.id) return;
      this.scrubAtRect(this.drag.rect, ev.clientX);
    };
    this.onWinPointerUp = (ev) => {
      if (!this.drag || ev.pointerId !== this.drag.id) return;
      this.drag = null;
      this.scrub = null;
      this.redrawChartsAndKpis();
    };
    this.dialog.addEventListener("contextmenu", (ev) => { if (this.touchOrigin?.inChart || this.drag) ev.preventDefault(); });
    this.body.addEventListener("touchstart", (ev) => {
      if (ev.target.closest?.(".wx-dv-pages")) this.wxTouching = true;
    }, { passive: true });
    for (const type of ["touchend", "touchcancel"]) {
      this.body.addEventListener(type, (ev) => {
        if (this.wxTouching && !ev.touches.length) this.wxTouching = false;
      }, { passive: true });
    }
    if (typeof ResizeObserver === "function") {
      this.resizer = new ResizeObserver(() => {
        if (this.open && this.active && !this.drag && !this.touchOrigin && !this.animating) this.redrawChartsAndKpis();
      });
      this.resizer.observe(this.body);
    }
  }

  show(part, { extraEntity = "" } = {}) {
    clearTimeout(this.dismissTimer);
    this.dialog.classList.remove("closing", "folding");
    this.collapsed = loadCollapsed();
    this.active = { part, extraEntity, wxTab: 0 };
    this.day = popToday();
    this.period = "Day";
    this.scrub = null;
    this.wxDayDate = null;
    this.dialog.classList.toggle("light", !!this.card.light);
    this.dialog.classList.toggle("wide", part === "weather");
    if (part === "weather" || (part === "solar" && this.card.config.solar.arrays?.length)) this.ensureWeather();
    this.renderSheet();
    this.body.scrollTop = 0;
    if (!this.shown) {
      window.addEventListener("touchmove", this.onWinTouchMove, { capture: true, passive: false });
      window.addEventListener("touchend", this.onWinTouchEnd, { capture: true, passive: true });
      window.addEventListener("touchcancel", this.onWinTouchCancel, { capture: true, passive: true });
      window.addEventListener("pointermove", this.onWinPointerMove, { capture: true });
      window.addEventListener("pointerup", this.onWinPointerUp, { capture: true });
      window.addEventListener("pointercancel", this.onWinPointerUp, { capture: true });
      if (this.usePopover) this.dialog.showPopover();
      else this.dialog.showModal();
      this.shown = true;
    }
    this.placeDayPages();
  }

  close(immediate = false) {
    if (!this.shown) return;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    if (immediate || reduced || !this.dialog.isConnected) {
      this.hide();
      return;
    }
    if (this.dialog.classList.contains("closing") || this.dialog.classList.contains("folding")) return;
    clearTimeout(this.heightTimer);
    this.dialog.classList.add("closing");
    const ms = window.innerWidth < 640 ? 110 : 100;
    this.dismissTimer = setTimeout(() => this.hide(), ms);
  }

  hide() {
    if (!this.shown) return;
    this.shown = false;
    try {
      if (this.usePopover) this.dialog.hidePopover();
      else this.dialog.close();
    } catch { /* taken off the page, the browser has hidden it already */ }
    this.cleanup();
  }

  cleanup() {
    window.removeEventListener("touchmove", this.onWinTouchMove, { capture: true });
    window.removeEventListener("touchend", this.onWinTouchEnd, { capture: true });
    window.removeEventListener("touchcancel", this.onWinTouchCancel, { capture: true });
    window.removeEventListener("pointermove", this.onWinPointerMove, { capture: true });
    window.removeEventListener("pointerup", this.onWinPointerUp, { capture: true });
    window.removeEventListener("pointercancel", this.onWinPointerUp, { capture: true });
    clearTimeout(this.dismissTimer);
    clearTimeout(this.slideTimer);
    this.slideTimer = null;
    clearTimeout(this.heightTimer);
    clearTimeout(this.prefetchTimer);
    if (this.touchOrigin?.holdTimer) clearTimeout(this.touchOrigin.holdTimer);
    this.dialog.classList.remove("closing", "folding");
    this.animating = false;
    this.chartAnimDay = null;
    if (this.sheet) {
      this.sheet.style.height = "";
      this.sheet.style.transform = "";
      this.sheet.style.transition = "";
      this.sheet.style.opacity = "";
    }
    if (this.body) {
      this.body.classList.remove("scrubbing");
      this.body.style.transform = "";
      this.body.style.transition = "";
      this.body.style.opacity = "";
      this.resetChartTracks();
    }
    this.drag = null;
    this.touchOrigin = null;
    this.scrub = null;
    this.active = null;
  }

  resetWeather() {
    this.weatherData = null;
    this.weatherError = "";
    this.cache.clear();
  }

  refresh() {
    if (!this.open || !this.active || this.drag || this.wxTouching || this.touchOrigin || this.animating) return;
    this.dialog.classList.toggle("light", !!this.card.light);
    const scrollTop = this.body.scrollTop;
    this.renderSheet();
    this.body.scrollTop = scrollTop;
  }

  // ---------- Weather + Solar fetching ----------
  async ensureWeather() {
    if (this.weatherPending) return;
    const { latitude, longitude, panelsLatitude, panelsLongitude } = this.location();
    const arrays = this.card.config.solar.arrays || [];
    const windUnit = this.windUnitPref();
    this.weatherPending = true;
    this.weatherError = "";
    try {
      this.weatherData = await fetchOpenMeteoForecast({ latitude, longitude, panelsLatitude, panelsLongitude, arrays, windUnit });
    } catch (err) {
      const fallback = await buildHaWeatherFallback(this.card._hass, this.card.config.weather);
      if (fallback) this.weatherData = fallback;
      else this.weatherError = err.message || "Could not load weather forecast";
    } finally {
      this.weatherPending = false;
      if (this.open && !this.drag && !this.touchOrigin && !this.animating) {
        if (this.active?.part === "weather") {
          const fromH = this.sheet.getBoundingClientRect().height;
          this.renderSheet();
          this.animateSheetHeight(fromH);
        } else if (this.active?.part === "solar") {
          this.redrawChartsAndKpis();
        }
      }
    }
  }

  // ---------- HA History & Statistics fetchers ----------
  async fetchSeries(tab, day, period) {
    const hass = this.card._hass;
    const [startMs, endMs] = popBounds(day, period);
    const startSec = Math.floor(startMs / 1000);
    const endSec = Math.floor(endMs / 1000);
    const nowSec = Math.floor(Date.now() / 1000);
    const isOverview = period !== "Day";
    const bucketSec = POPUP_PERIODS[period].bucket;

    let line = [], averages = [];
    const fetchDayEntity = async (entityId, opts) => {
      if (!entityId || !hass || startSec >= nowSec) return [];
      const res = await hass.callWS({
        type: "history/history_during_period",
        start_time: new Date(startMs).toISOString(),
        end_time: new Date(Math.min(endMs, Date.now())).toISOString(),
        entity_ids: [entityId],
        minimal_response: true, no_attributes: true, significant_changes_only: false,
      });
      const sc = entityScale(hass, entityId, opts.kind);
      return resampleHaDay(res?.[entityId] || [], startSec, endSec, nowSec, { ...sc, invert: opts.invert, abs: opts.abs });
    };

    const fetchOverviewEntity = async (entityId, opts) => {
      if (!entityId || !hass || startSec >= nowSec) return { line: [], averages: [] };
      const sc = entityScale(hass, entityId, opts.kind);
      const statPeriod = POPUP_PERIODS[period].statPeriod;
      try {
        const res = await hass.callWS({
          type: "recorder/statistics_during_period",
          start_time: new Date(startMs).toISOString(),
          end_time: new Date(Math.min(endMs, Date.now())).toISOString(),
          statistic_ids: [entityId], period: statPeriod, types: ["mean", "min", "max"],
        });
        const list = res?.[entityId] || [];
        if (list.length) {
          const xf = (v) => {
            if (typeof v !== "number" || !Number.isFinite(v)) return null;
            let n = sc.kind === "tempF" ? ((v - 32) * 5) / 9 : v * sc.scale;
            if (opts.invert) n = -n;
            if (opts.abs) n = Math.abs(n);
            return n;
          };
          const bins = new Map();
          for (const item of list) {
            const ts = parseStatTs(item.start);
            const m = xf(item.mean), mn = xf(item.min ?? item.mean), mx = xf(item.max ?? item.mean);
            if (m === null) continue;
            const lo = Math.min(mn ?? m, mx ?? m), hi = Math.max(mn ?? m, mx ?? m);
            const slot = Math.floor((ts - startSec) / bucketSec);
            if (slot < 0) continue;
            const b = bins.get(slot);
            if (b) { b[0] = Math.min(b[0], lo); b[1] = Math.max(b[1], hi); b[2] += m; b[3] += 1; }
            else bins.set(slot, [lo, hi, m, 1]);
          }
          const slots = [...bins.keys()].sort((a, b) => a - b);
          return {
            line: slots.map((s) => [startSec + s * bucketSec, bins.get(s)[0], bins.get(s)[1]]),
            averages: slots.map((s) => [startSec + s * bucketSec, bins.get(s)[2] / bins.get(s)[3]]),
          };
        }
      } catch { /* fall through to history */ }
      if (period === "Week" || period === "Month") {
        const raw = await fetchDayEntity(entityId, opts);
        return bucketOverviewRows(raw, startSec, bucketSec);
      }
      return { line: [], averages: [] };
    };

    if (tab.entity || tab.plus || tab.minus) {
      if (!isOverview) {
        if (tab.entity) line = await fetchDayEntity(tab.entity, tab);
        else {
          const [p, m] = await Promise.all([
            tab.plus ? fetchDayEntity(tab.plus, { ...tab, invert: false }) : [],
            tab.minus ? fetchDayEntity(tab.minus, { ...tab, invert: false }) : [],
          ]);
          line = combineDayPairs(p, m, !!tab.invert);
        }
      } else if (tab.entity) {
        ({ line, averages } = await fetchOverviewEntity(tab.entity, tab));
      } else {
        const [p, m] = await Promise.all([
          tab.plus ? fetchOverviewEntity(tab.plus, { ...tab, invert: false }) : { line: [], averages: [] },
          tab.minus ? fetchOverviewEntity(tab.minus, { ...tab, invert: false }) : { line: [], averages: [] },
        ]);
        const pMap = new Map(p.averages), mMap = new Map(m.averages);
        const allT = [...new Set([...pMap.keys(), ...mMap.keys()])].sort((a, b) => a - b);
        averages = allT.map((t) => {
          const val = (pMap.get(t) || 0) - (mMap.get(t) || 0);
          return [t, tab.invert ? -val : val];
        });
        line = averages.map(([t, v]) => [t, v, v]);
      }
    }

    const aheadPts = tab.aheadKey ? this.weatherData?.ahead?.[tab.aheadKey] : null;
    if (!tab.entity && !tab.plus && !tab.minus && aheadPts?.length) {
      const inRange = aheadPts.filter(([t]) => t >= startSec && t < Math.min(endSec, nowSec + 300));
      if (!isOverview) line = inRange;
      else ({ line, averages } = bucketOverviewRows(inRange, startSec, bucketSec));
    }

    let ref = [], refAverages = [];
    const refPts = tab.refAheadKey ? this.weatherData?.ahead?.[tab.refAheadKey] : null;
    if (refPts?.length) {
      const inRange = refPts.filter(([t]) => t >= startSec - 3600 && t <= endSec);
      if (!isOverview) ref = inRange;
      else {
        const b = bucketOverviewRows(inRange.filter(([t]) => t >= startSec && t < endSec), startSec, bucketSec);
        ref = b.line; refAverages = b.averages;
      }
    }

    let cut = null;
    if (aheadPts?.length) {
      const merged = mergeAheadPoints(line, averages, aheadPts, startSec, endSec, bucketSec, isOverview, nowSec, tab.aheadKey === "solar");
      line = merged.line; averages = merged.averages; cut = merged.cut;
    }

    return { line, averages, ref, refAverages, cut };
  }

  cacheEntry(tab, day, period, quiet = false) {
    if (!tab) return null;
    const [start, end] = popBounds(day, period);
    const wTag = tab.aheadKey || tab.refAheadKey ? (this.weatherData ? "w1" : "w0") : "";
    const key = `${tab.id}|${period}|${start}|${wTag}`;
    let e = this.cache.get(key);
    const fresh = e && (e.data || e.error) && (end <= popToday() || Date.now() - e.at < 60000);
    if (!fresh && !e?.pending) {
      e = e || {};
      e.pending = true;
      this.cache.set(key, e);
      this.fetchSeries(tab, day, period)
        .then((data) => { e.data = data; e.error = null; })
        .catch((err) => { e.error = err?.message || "Could not load history"; })
        .finally(() => {
          e.pending = false;
          e.at = Date.now();
          if (!this.open || !this.active) return;
          const adjDay = this.touchOrigin?.chartAdjDay ?? this.chartAnimDay;
          if (adjDay != null && this.period === period && popBounds(adjDay, this.period)[0] === start) {
            this.refreshChartNeighbor(adjDay);
          }
          if (this.period === period && popBounds(this.day, this.period)[0] === start) {
            this.redrawChartsAndKpis();
          }
        });
    }
    return e;
  }

  fetchSolarMade(ymd, isToday) {
    const entityId = this.card.config.solar.entity;
    if (!entityId || !this.card._hass) return null;
    let m = this.solarMadeCache.get(ymd);
    if (!m) { m = { at: 0, rows: null, pending: false }; this.solarMadeCache.set(ymd, m); }
    if (m.pending || Date.now() - m.at < (isToday ? 120000 : 1800000)) return m;
    m.pending = true;
    const start = new Date(`${ymd}T00:00:00`), next = new Date(start);
    next.setDate(next.getDate() + 1);
    const startMs = start.getTime(), endMs = Math.min(next.getTime(), Date.now());
    if (endMs <= startMs) { m.rows = []; m.at = Date.now(); m.pending = false; return m; }
    this.card._hass.callWS({
      type: "history/history_during_period",
      start_time: new Date(startMs).toISOString(),
      end_time: new Date(endMs).toISOString(),
      entity_ids: [entityId],
      minimal_response: true, no_attributes: true, significant_changes_only: false,
    }).then((res) => {
      const sc = entityScale(this.card._hass, entityId, "power");
      m.rows = resampleHaDay(res?.[entityId] || [], Math.floor(startMs / 1000), Math.floor(next.getTime() / 1000), Math.floor(Date.now() / 1000), { ...sc, abs: true });
    }).catch(() => { m.rows = m.rows || []; })
      .finally(() => {
        m.at = Date.now();
        m.pending = false;
        if (this.open && (this.active?.part === "solar" || this.active?.part === "weather")) this.renderSheet();
      });
    return m;
  }

  // ---------- Part specs ----------
  buildSpec(state) {
    const cfg = this.card.config;
    const { part, extraEntity, wxTab = 0 } = this.active;
    const solarColor = themed(cfg, "solar", "color") || "#d6a62c";
    const gridColor = themed(cfg, "grid", "color") || "#cfd3d6";
    const evColor = themed(cfg, "ev", "color") || "#9b7bea";
    const homeColor = "#4aa5f2";

    if (BATTERY_KEY.test(part)) {
      const c = cfg[part], s = state[part] || {}, color = themed(cfg, part, "color") || "#4dbd80";
      const primary = (c.power || c.discharge || c.charge) ? {
        id: `${part}-power`, label: say("Power"), entity: c.power, plus: c.discharge, minus: c.charge,
        invert: !!c.invert, kind: "power", signed: true, color,
        topCorner: say("Discharge"), bottomCorner: say("Charge"),
        posLabel: say("Discharging"), negLabel: say("Charging"),
      } : null;
      const secondary = c.soc ? {
        id: `${part}-soc`, label: say("Charge Level"), entity: c.soc, kind: "raw",
        unit: "%", digits: 0, min: 0, max: 100, color, live: s.soc,
      } : null;
      return {
        part, title: c.name || say("Battery {n}", { n: part.slice(7) }),
        color, primary, secondary, kpiKind: "battery", showFlow: true,
        moreInfo: c.power || c.soc || c.discharge || c.charge || "",
      };
    }

    if (part === "grid") {
      const c = cfg.grid;
      const primary = (c.entity || c.import || c.export) ? {
        id: "grid-power", label: say("Power"), entity: c.entity, plus: c.import, minus: c.export,
        invert: !!c.invert, kind: "power", signed: true, color: gridColor, negColor: "var(--on)",
        topCorner: say("Import"), bottomCorner: say("Export"),
        posLabel: say("Importing"), negLabel: say("Exporting"),
      } : null;
      const secondary = c.voltage ? {
        id: "grid-voltage", label: say("AC Voltage"), entity: c.voltage, kind: "voltage",
        unit: " V", digits: 1, color: "var(--accent)", live: state.gridVoltage,
      } : null;
      return {
        part, title: c.name || say("Grid"), color: gridColor, primary, secondary,
        kpiKind: "grid", showFlow: true,
        tags: state.offgrid ? `<div class="sd-tags"><span class="ef-tag ${state.gridVoltage === 0 ? "err" : "warn"}">${state.gridVoltage === 0 ? `${say("Off-grid")} · ${say("Grid voltage lost")}` : say("Off-grid")}</span></div>` : "",
        moreInfo: c.entity || c.import || c.export || c.voltage || "",
      };
    }

    if (part === "home") {
      const c = cfg.home;
      const clickedExtra = extraEntity ? c.extras.find((e) => e.entity === extraEntity) : null;
      const primary = clickedExtra ? {
        id: `extra-${clickedExtra.entity}`, label: clickedExtra.name || clickedExtra.entity,
        entity: clickedExtra.entity, invert: !!clickedExtra.invert, kind: "power", signed: false,
        color: "var(--accent)", posLabel: say("Drawing"),
      } : c.entity ? {
        id: "home-power", label: c.name || say("Home"), entity: c.entity,
        invert: !!c.invert, kind: "power", signed: false, color: homeColor, posLabel: say("Using"),
      } : null;
      return {
        part, title: clickedExtra ? (clickedExtra.name || this.card._hass?.states?.[clickedExtra.entity]?.attributes?.friendly_name || clickedExtra.entity) : (c.name || say("Home")),
        color: homeColor, primary, secondary: null, kpiKind: "home", showFlow: true, showExtras: c.extras.length > 0,
        moreInfo: clickedExtra?.entity || c.entity || c.extras[0]?.entity || "",
      };
    }

    if (part === "ev") {
      const c = cfg.ev;
      const primary = c.entity ? {
        id: "ev-power", label: say("Power"), entity: c.entity, invert: !!c.invert,
        kind: "power", signed: true, color: evColor, negColor: themed(cfg, "battery1", "color") || "#4dbd80",
        topCorner: say("Charge"), bottomCorner: say("Discharge"),
        posLabel: say("Charging"), negLabel: say("Feeding home"),
      } : null;
      const secondary = c.soc ? {
        id: "ev-soc", label: say("Charge Level"), entity: c.soc, kind: "raw",
        unit: "%", digits: 0, min: 0, max: 100, color: evColor, live: state.evSoc,
      } : null;
      return {
        part, title: c.name || say("EV"), color: evColor, primary, secondary,
        kpiKind: "ev", showFlow: true,
        moreInfo: c.entity || c.soc || "",
      };
    }

    if (part === "solar") {
      const c = cfg.solar;
      const primary = c.entity ? {
        id: "solar-power", label: say("Solar"), entity: c.entity, abs: true, kind: "power", signed: false,
        color: solarColor, posLabel: say("Generating"),
      } : null;
      return {
        part, title: c.name || say("Solar"), color: solarColor, primary, secondary: null,
        kpiKind: "solar", showFlow: true,
        moreInfo: c.entity || "",
      };
    }

    // Weather view (full weather + solar/sky day pages).
    return {
      part: "weather", title: say("Weather"), color: "var(--accent)",
      primary: null, secondary: null, kpiKind: "weather", showWeatherPanel: true,
      moreInfo: cfg.weather || cfg.temperature || "",
    };
  }

  lastAllowedDay() {
    const u = this.activeSpec?.until;
    return u ? Math.max(popToday(), popMidnight(u * 1000)) : popToday();
  }

  stepDate(day, period, dir) {
    const [start, end] = popBounds(day, period);
    const next = dir < 0 ? popAddDays(start, -1) : end;
    if (next > this.lastAllowedDay()) return null;
    const t = popToday();
    return dir > 0 && next <= t && popBounds(next, period)[1] > t ? t : next;
  }

  resetChartTracks() {
    if (!this.body) return;
    for (const tr of this.body.querySelectorAll(".ef-chart-track")) {
      tr.style.transition = "";
      tr.style.transform = "";
      const adj = tr.querySelector(".ef-chart-adj");
      if (adj) { adj.innerHTML = ""; adj.style.left = ""; }
    }
  }

  mountChartNeighbor(dir, o) {
    o.chartAdjDir = dir;
    this.card.speak();
    const spec = this.activeSpec;
    const targetDay = spec ? this.stepDate(this.day, this.period, dir) : null;
    o.chartAdjDay = targetDay;
    const leftCss = dir > 0 ? "100%" : "-100%";
    const pairs = [
      ['[data-chart="primary"]', spec?.primary, true, "main-adj"],
      ['[data-chart="secondary"]', spec?.secondary, false, "sub-adj"],
    ];
    for (const [sel, tab, isPrimary, chartId] of pairs) {
      const adj = this.body.querySelector(`${sel} .ef-chart-adj`);
      if (!adj) continue;
      if (targetDay == null || !tab) {
        adj.innerHTML = "";
        adj.style.left = "";
        continue;
      }
      const entry = this.cacheEntry(tab, targetDay, this.period, true);
      adj.style.left = leftCss;
      adj.innerHTML = this.renderChart(tab, entry, { isPrimary, chartId, dayOverride: targetDay });
    }
  }

  refreshChartNeighbor(targetDay) {
    const spec = this.activeSpec;
    if (!spec || targetDay == null) return;
    this.card.speak();
    const pairs = [
      ['[data-chart="primary"]', spec.primary, true, "main-adj"],
      ['[data-chart="secondary"]', spec.secondary, false, "sub-adj"],
    ];
    for (const [sel, tab, isPrimary, chartId] of pairs) {
      const adj = this.body.querySelector(`${sel} .ef-chart-adj`);
      if (!adj || !tab) continue;
      const entry = this.cacheEntry(tab, targetDay, this.period, true);
      adj.innerHTML = this.renderChart(tab, entry, { isPrimary, chartId, dayOverride: targetDay });
    }
  }

  prefetchAdjacentPeriods(spec, pEntry, sEntry) {
    if (!spec) return;
    for (const dir of [-1, 1]) {
      const target = this.stepDate(this.day, this.period, dir);
      if (target == null) continue;
      if (pEntry?.data && spec.primary) this.cacheEntry(spec.primary, target, this.period, true);
      if (sEntry?.data && spec.secondary) this.cacheEntry(spec.secondary, target, this.period, true);
    }
  }

  shiftDay(dir, animate = false) {
    const target = this.stepDate(this.day, this.period, dir);
    if (target == null) return;
    const st = this.body.scrollTop;
    this.day = target;
    this.scrub = null;
    this.renderSheet();
    this.body.scrollTop = st;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    if (animate && !reduced) {
      const tracks = [...this.body.querySelectorAll(".ef-chart-track")];
      const enterX = dir > 0 ? 48 : -48;
      for (const tr of tracks) {
        tr.style.transition = "none";
        tr.style.transform = `translateX(${enterX}px)`;
      }
      if (tracks[0]) void tracks[0].offsetWidth;
      for (const tr of tracks) {
        tr.style.transition = "transform .18s cubic-bezier(.22, 1, .36, 1)";
        tr.style.transform = "translateX(0px)";
      }
      clearTimeout(this.slideTimer);
      this.slideTimer = setTimeout(() => {
        this.slideTimer = null;
        for (const tr of tracks) { tr.style.transition = ""; tr.style.transform = ""; }
      }, 190);
    }
  }

  scrubAtRect(rect, clientX) {
    if (!rect || !rect.width) return;
    const { bucket } = POPUP_PERIODS[this.period];
    const [start, end] = popBounds(this.day, this.period);
    const frac = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    const at = start + frac * (end - start);
    const step = bucket * 1000;
    const offset = this.period === "Day" ? Math.round((at - start) / step) : Math.floor((at - start) / step);
    let ts = start + offset * step;

    const spec = this.activeSpec;
    const pLine = spec?.primary ? (this.cacheEntry(spec.primary, this.day, this.period, true)?.data?.line || []) : [];
    const sLine = spec?.secondary ? (this.cacheEntry(spec.secondary, this.day, this.period, true)?.data?.line || []) : [];
    const firsts = [pLine[0]?.[0], sLine[0]?.[0]].filter((v) => typeof v === "number");
    const lasts = [pLine[pLine.length - 1]?.[0], sLine[sLine.length - 1]?.[0]].filter((v) => typeof v === "number");
    if (firsts.length && lasts.length) {
      ts = Math.min(Math.max(...lasts) * 1000, Math.max(Math.min(...firsts) * 1000, ts));
    } else {
      const maxAt = spec?.until ? end - 1 : Math.min(Date.now(), end - 1);
      const maxTs = start + Math.max(0, Math.floor((maxAt - start) / step)) * step;
      ts = Math.min(maxTs, Math.max(start, ts));
    }
    if (ts !== this.scrub) {
      this.scrub = ts;
      this.redrawChartsAndKpis();
    }
  }

  // ---------- Chart SVG Renderer ----------
  renderChart(tab, entry, { isPrimary, chartId, dayOverride } = {}) {
    if (!tab) return "";
    const fallbackW = Math.min(this.active?.part === "weather" ? 620 : 470, (window.innerWidth || 440) - 16);
    const W = Math.max(280, Math.round((this.open ? this.body.clientWidth : 0) || fallbackW));
    const H = isPrimary ? 240 : 92;
    const TOP = isPrimary ? 14 : 10, BOTTOM = H - 24;
    const isAdj = dayOverride !== undefined;
    const day = isAdj ? dayOverride : this.day;
    const { period } = this;
    const { bucket, ticks, parts } = POPUP_PERIODS[period];
    const [start, end] = popBounds(day, period);
    const overview = period !== "Day";
    const line = entry?.data?.line || [];
    const averages = entry?.data?.averages || [];
    const ref = entry?.data?.ref || [];
    const refAverages = entry?.data?.refAverages || [];
    const cut = entry?.data?.cut ?? null;

    const values = overview ? line.flatMap(([, l, h]) => [l, h]) : line.map((p) => p[1]);
    const refs = overview ? ref.flatMap(([, l, h]) => [l, h]) : ref.map((p) => p[1]);
    const isPower = tab.kind === "power";
    const signed = Boolean(tab.signed);

    let lo, hi, yTicks, fmtYTick;
    if (isPower) {
      const sc = nicePowerScale([...values, ...refs], signed);
      lo = sc.lo; hi = sc.hi; yTicks = sc.ticks; fmtYTick = sc.fmtTick;
    } else if (tab.min !== undefined && tab.max !== undefined) {
      lo = tab.min; hi = tab.max;
      yTicks = [lo, hi];
      fmtYTick = (v, isTop) => (isTop ? `${v}${tab.unit || ""}` : String(v));
    } else {
      const all = [...values, ...refs];
      const rawLo = all.length ? Math.min(...all) : 0;
      const rawHi = all.length ? Math.max(...all) : 1;
      const pad = Math.max((rawHi - rawLo) * 0.14, 0.5);
      lo = tab.min ?? Math.floor(rawLo - pad);
      hi = tab.max ?? Math.ceil(rawHi + pad);
      if (!(hi > lo)) hi = lo + 1;
      yTicks = [lo, hi];
      fmtYTick = (v) => (tab.format ? tab.format(v) : `${Math.round(v)}${tab.unit || ""}`);
    }

    const x = (ts) => ((ts * 1000 - start) / (end - start)) * W;
    const bucketEnd = (ts) => Math.min(ts + bucket, end / 1000);
    const bucketMid = (ts) => (ts + bucketEnd(ts)) / 2;
    const plotX = overview ? (ts) => x(bucketMid(ts)) : x;
    const y = (v) => BOTTOM - ((v - lo) / (hi - lo)) * (BOTTOM - TOP);
    const f = (n) => n.toFixed(1);
    const zeroY = signed ? y(0) : BOTTOM;
    const baseY = f(zeroY);

    const zeroTol = isPower ? (tab.id?.startsWith("extra-") ? 1 : 25) : 0;
    const hideZero = zeroTol > 0;
    const rawSamples = overview ? line.map(([at, l, h]) => [at, popPointAt(averages, at)?.[1] ?? (l + h) / 2, l, h]) : line;
    const samples = hideZero
      ? rawSamples.map((p) => (overview
        ? (Math.abs(p[1]) < zeroTol && Math.abs(p[2]) < zeroTol && Math.abs(p[3]) < zeroTol ? [p[0], 0, 0, 0] : p)
        : (Math.abs(p[1]) < zeroTol ? [p[0], 0] : p)))
      : rawSamples;
    const gapLimit = (overview ? 1 : 2) * bucket;
    const past = cut === null ? samples : samples.filter((p) => p[0] < cut);
    const ahead = cut === null ? [] : samples.filter((p) => p[0] >= cut);
    if (ahead.length && past.length && ahead[0][0] - past[past.length - 1][0] <= gapLimit) ahead.unshift(past[past.length - 1]);

    const buildPaths = (list) => {
      const runs = [];
      for (const p of list) {
        const run = runs[runs.length - 1];
        if (run && p[0] - run[run.length - 1][0] <= gapLimit) run.push(p);
        else runs.push([p]);
      }
      const linePath = runs.map((r) => {
        const steps = r.slice(1).map(([at, v], i) => {
          const cmd = hideZero && v === 0 && r[i][1] === 0 ? "M" : "L";
          return `${cmd}${f(plotX(at))} ${f(y(v))}`;
        }).join("");
        const lone = r.length === 1 && (!hideZero || r[0][1] !== 0) ? "h1" : "";
        return `M${f(plotX(r[0][0]))} ${f(y(r[0][1]))}${steps}${lone}`;
      }).join("");
      const connected = runs.filter((r) => r.length > 1);
      const areaPath = connected.map((r) => filledPath(r.map((p) => [plotX(p[0]), y(p[1])]), zeroY, f)).join("");
      const spread = overview ? connected.map((r) => bandPath(r.map((p) => [plotX(p[0]), y(p[3]), y(p[2])]), f)).join("") : "";
      return { linePath, areaPath, bandPath: spread };
    };
    const main = buildPaths(past);
    const fut = buildPaths(ahead);

    const refSamples = overview ? refAverages : ref;
    const refPath = refSamples.length > 1 ? smoothPath(refSamples.map(([at, v]) => [plotX(at), y(v)])) : "";

    // Horizontal gridlines & right-side scale labels.
    const hGrid = [];
    for (let i = 0; i < yTicks.length; i++) {
      const tv = yTicks[i], py = y(tv), isTop = i === yTicks.length - 1;
      if (tv !== 0 || !signed) hGrid.push(`<line class="c-rule" x1="0" x2="${W}" y1="${f(py)}" y2="${f(py)}"/>`);
      const labelY = isTop ? py + 12 : py - 4;
      hGrid.push(`<text class="c-scale" x="${W - 8}" y="${f(labelY)}" text-anchor="end">${popEsc(fmtYTick(tv, isTop))}</text>`);
    }

    // Time axis vertical dashed lines, baseline dots, and labels.
    const h12 = this.hour12();
    const partStart = (i) => (period === "Year" ? new Date(new Date(start).getFullYear(), i, 1).getTime() : popAddDays(start, i));
    const partNames = overview && parts ? Array.from({ length: parts }, (_, i) => {
      const names = period === "Year" ? { month: W / 12 >= 30 ? "short" : "narrow" } : { weekday: "short" };
      return [(partStart(i) + partStart(i + 1)) / 2, dayText(partStart(i), names)];
    }) : [];
    const timeTicks = overview && parts
      ? Array.from({ length: parts - 1 }, (_, i) => [partStart(i + 1), "", true])
      : overview
        ? ticks.map((offset) => { const dt = popAddDays(start, offset); return [dt, popShortDate(dt)]; })
        : Array.from({ length: 23 }, (_, i) => {
          const hour = i + 1, dt = new Date(day).setHours(hour, 0, 0, 0);
          return [dt, hour % 6 === 0 ? fmtPopupHourTick(dt, h12) : ""];
        });
    const axis = [];
    for (const [at, label, drawLine] of timeTicks) {
      if (at >= end) break;
      const hx = f(x(at / 1000));
      if (label || drawLine) axis.push(`<line class="c-grid-v" x1="${hx}" x2="${hx}" y1="${TOP}" y2="${BOTTOM}"/>`);
      if (label) axis.push(`<text class="c-tick" x="${hx}" y="${H - 6}" text-anchor="middle">${popEsc(label)}</text>`);
      axis.push(`<circle class="c-dot${label ? " c-dot-major" : ""}" cx="${hx}" cy="${baseY}" r="${label ? 1.4 : 1.1}"/>`);
    }
    for (const [at, label] of partNames) {
      axis.push(`<text class="c-tick" x="${f(x(at / 1000))}" y="${H - 6}" text-anchor="middle">${popEsc(label)}</text>`);
    }

    // Corner labels for signed charts ("Discharge" / "Charge", "Import" / "Export").
    let corners = "";
    if (signed && tab.topCorner && tab.bottomCorner) {
      corners = `<text class="c-corner" x="8" y="${TOP + 12}">${popEsc(tab.topCorner)}</text>
        <text class="c-corner" x="8" y="${BOTTOM - 5}">${popEsc(tab.bottomCorner)}</text>`;
    }

    // Scrub cursor or live halo dot.
    let marker = "";
    if (!isAdj && this.scrub !== null) {
      const ts = this.scrub / 1000;
      const mx = f(overview ? plotX(ts) : x(ts));
      marker = `<line class="c-cursor" x1="${mx}" x2="${mx}" y1="${TOP}" y2="${BOTTOM}"/>`;
      const pt = popPointAt(samples, ts);
      if (pt) {
        const my = f(y(pt[1]));
        const negStyle = signed && tab.negColor && pt[1] < 0 ? ` style="--c:${tab.negColor}"` : "";
        marker += `<circle class="c-mark-halo" cx="${mx}" cy="${my}" r="11"${negStyle}/><circle class="c-mark-core" cx="${mx}" cy="${my}" r="3.5"${negStyle}/>`;
      }
    } else if (past.length && !overview && day === popToday()) {
      const last = past[past.length - 1];
      if (Date.now() - last[0] * 1000 <= 3 * POPUP_BUCKET_S * 1000) {
        const lx = f(x(last[0])), ly = f(y(last[1]));
        const negStyle = signed && tab.negColor && last[1] < 0 ? ` style="--c:${tab.negColor}"` : "";
        marker = `<circle class="c-now-ring" cx="${lx}" cy="${ly}" r="10"${negStyle}/><circle class="c-now-halo" cx="${lx}" cy="${ly}" r="7.5"${negStyle}/><circle class="c-now-core" cx="${lx}" cy="${ly}" r="3.4"${negStyle}/>`;
      }
    }

    // Gradient defs (unique per chartId).
    const fillId = `ef-g-${chartId}`, lineGradId = `ef-lg-${chartId}`;
    let defs;
    const negColor = tab.negColor || tab.color;
    if (signed) {
      const split = Math.max(0, Math.min(1, (zeroY - TOP) / (BOTTOM - TOP)));
      const vert = `gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${TOP}" y2="${BOTTOM}"`;
      defs = `<linearGradient id="${fillId}" ${vert}>
        <stop offset="0" style="stop-color:var(--c);stop-opacity:.38"/>
        <stop offset="${split}" style="stop-color:var(--c);stop-opacity:.04"/>
        <stop offset="${split}" style="stop-color:var(--neg);stop-opacity:.04"/>
        <stop offset="1" style="stop-color:var(--neg);stop-opacity:.38"/>
      </linearGradient>${tab.negColor ? `<linearGradient id="${lineGradId}" ${vert}>
        <stop offset="${split}" style="stop-color:var(--c)"/><stop offset="${split}" style="stop-color:var(--neg)"/>
      </linearGradient>` : ""}`;
    } else {
      defs = `<linearGradient id="${fillId}" x1="0" x2="0" y1="0" y2="1">
        <stop offset="0" style="stop-color:var(--c);stop-opacity:.36"/><stop offset="1" style="stop-color:var(--c);stop-opacity:.03"/>
      </linearGradient>`;
    }
    const strokeStyle = signed && tab.negColor ? ` style="stroke:url(#${lineGradId})"` : "";
    const loading = !line.length && !refs.length && entry?.pending && !entry.data;
    const empty = !loading && !line.length && !refs.length
      ? popEsc(say(entry?.error || "No data for this period"))
      : "";

    return `<svg viewBox="0 0 ${W} ${H}" style="--c:${tab.color || "var(--accent)"};--neg:${negColor};--fill:url(#${fillId})" role="img" aria-label="${popEsc(tab.label)}">
      <defs>${defs}</defs>
      ${hGrid.join("")}
      ${axis.join("")}
      ${main.bandPath ? `<path class="c-band" d="${main.bandPath}"/>` : ""}
      ${main.areaPath ? `<path class="c-area" d="${main.areaPath}"/>` : ""}
      ${refPath ? `<path class="c-ref" d="${refPath}"/>` : ""}
      ${main.linePath ? `<path class="c-line" d="${main.linePath}"${strokeStyle}/>` : ""}
      ${fut.bandPath ? `<path class="c-band c-ahead-band" d="${fut.bandPath}"/>` : ""}
      ${fut.linePath ? `<path class="c-line c-ahead" d="${fut.linePath}"/>` : ""}
      ${corners}
      ${marker}
    </svg>${loading ? '<div class="ef-skel ef-skel-chart" aria-hidden="true"></div>' : empty ? `<div class="c-empty">${empty}</div>` : ""}`;
  }

  // ---------- KPI Row (shows period totals or live scrub reading) ----------
  renderKpis(spec, primaryEntry, secondaryEntry, state) {
    const kpi = (lbl, val, unit = "", icon = "", exported = false) =>
      `<div class="ef-kpi"><span class="ef-kpi-lbl">${icon}${popEsc(lbl)}</span><div class="ef-kpi-val"${exported ? ' style="color:var(--on)"' : ""}>${popEsc(val)}${unit ? `<small>${popEsc(unit)}</small>` : ""}</div></div>`;

    if (this.scrub !== null && spec.primary) {
      const ts = this.scrub / 1000;
      const pData = primaryEntry?.data;
      const pList = this.period === "Day" ? (pData?.line || []) : (pData?.averages || []);
      const pPt = popPointAt(pList, ts);
      const val = pPt?.[1] ?? null;
      const clock = this.period === "Day" ? fmtPopupClock(ts, this.hour12())
        : `${popShortDate(ts * 1000)} ${fmtPopupClock(ts, this.hour12())}`;
      let pText = "–", dirLbl = spec.primary.label;
      if (val !== null) {
        if (spec.primary.kind === "power") {
          pText = fmtPopupPower(Math.abs(val));
          if (spec.primary.signed) dirLbl = Math.abs(val) < 20 ? say("Idle") : val > 0 ? spec.primary.posLabel : spec.primary.negLabel;
        } else if (spec.primary.format) {
          pText = spec.primary.format(val);
        } else {
          pText = `${decimals(val, spec.primary.digits ?? 1)}${spec.primary.unit || ""}`;
        }
      }
      const items = [kpi(`${dirLbl} · ${clock}`, pText, "", "", spec.kpiKind === "grid" && val < 0)];
      if (spec.secondary && secondaryEntry?.data) {
        const sList = this.period === "Day" ? (secondaryEntry.data.line || []) : (secondaryEntry.data.averages || []);
        const sPt = popPointAt(sList, ts);
        if (sPt) items.push(kpi(spec.secondary.label, `${decimals(sPt[1], spec.secondary.digits ?? 0)}${spec.secondary.unit || ""}`));
      }
      return items.join("");
    }

    const loading = primaryEntry?.pending && !primaryEntry.data;
    const tot = integratePeriodKwh(primaryEntry?.data, this.period);
    const fmtKwh = (v) => (v === null ? "–" : decimals(v, v >= 100 ? 0 : 1));
    const skelKpi = (lbl, icon = "") =>
      `<div class="ef-kpi"><span class="ef-kpi-lbl">${icon}${popEsc(lbl)}</span><div class="ef-kpi-val"><span class="ef-skel ef-skel-val" aria-hidden="true"></span></div></div>`;

    if (spec.kpiKind === "battery") {
      if (loading) return skelKpi(say("Discharged"), POP_IC.up) + skelKpi(say("Charged"), POP_IC.down);
      return kpi(say("Discharged"), fmtKwh(tot.pos), "kWh", POP_IC.up)
        + kpi(say("Charged"), fmtKwh(tot.neg), "kWh", POP_IC.down);
    }
    if (spec.kpiKind === "grid") {
      if (loading) return skelKpi(say("Imported"), POP_IC.down) + skelKpi(say("Exported"), POP_IC.up);
      return kpi(say("Imported"), fmtKwh(tot.pos), "kWh", POP_IC.down)
        + kpi(say("Exported"), fmtKwh(tot.neg), "kWh", POP_IC.up, true);
    }
    if (spec.kpiKind === "solar") {
      const wantExp = this.period === "Day" && this.day === popToday() && (this.card.config.solar.arrays || []).length > 0;
      if (loading) return skelKpi(say("Generated"), POP_IC.up) + skelKpi(say(wantExp ? "Expected" : "Peak"));
      const items = [kpi(say("Generated"), fmtKwh(tot.pos), "kWh", POP_IC.up)];
      const exp = wantExp ? this.weatherData?.solar?.days?.[this.dayYmd()] : null;
      if (exp != null) items.push(kpi(say("Expected"), plainNumber(exp), "kWh"));
      else items.push(kpi(say("Peak"), tot.peak !== null ? fmtPopupPower(tot.peak) : "–"));
      return items.join("");
    }
    if (spec.kpiKind === "home") {
      if (loading) return skelKpi(say("Consumed"), POP_IC.up) + skelKpi(say("Peak"));
      return kpi(say("Consumed"), fmtKwh(tot.pos), "kWh", POP_IC.up)
        + kpi(say("Peak"), tot.peak !== null ? fmtPopupPower(tot.peak) : "–");
    }
    if (spec.kpiKind === "ev") {
      if (loading) return skelKpi(say("Charged"), POP_IC.down);
      const items = [kpi(say("Charged"), fmtKwh(tot.pos), "kWh", POP_IC.down)];
      if (tot.neg !== null && tot.neg >= 0.05) items.push(kpi(say("Discharged"), fmtKwh(tot.neg), "kWh", POP_IC.up));
      else if (state.evSoc !== null) items.push(kpi(say("Charge|level"), String(Math.round(state.evSoc)), "%"));
      return items.join("");
    }
    if (spec.kpiKind === "weather" && spec.primary) {
      const pData = primaryEntry?.data;
      const vals = this.period === "Day" ? (pData?.line || []).map((p) => p[1]) : (pData?.line || []).flatMap(([, l, h]) => [l, h]);
      if (!vals.length) return kpi(spec.primary.label, "–");
      const lo = Math.min(...vals), hi = Math.max(...vals);
      const fmtV = (v) => (spec.primary.kind === "power" ? fmtPopupPower(v)
        : spec.primary.format ? spec.primary.format(v) : `${decimals(v, spec.primary.digits ?? 1)}${spec.primary.unit || ""}`);
      return kpi(say("Low|level"), fmtV(lo)) + kpi(say("High|level"), fmtV(hi));
    }
    return "";
  }

  dayYmd() {
    const d = new Date(this.day);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  // ---------- Energy Flow & Extras Sections ----------
  renderEnergyFlow(state) {
    const cfg = this.card.config;
    const rows = [
      [cfg.solar.name || say("Solar"), state.solar, themed(cfg, "solar", "color"), "solar", ""],
      ...batteryKeys(cfg).map((key) => [cfg[key].name, state[key]?.power, themed(cfg, key, "color"), key, "Charging"]),
      [cfg.grid.name || say("Grid"), state.offgrid ? 0 : state.grid, themed(cfg, "grid", "color"), "grid", "Exporting"],
      state.ev !== null && [cfg.ev.name || say("EV"), state.ev !== null ? -state.ev : null, themed(cfg, "ev", "color"), "ev", "Charging"],
    ].filter((r) => r && r[1] !== null && r[1] !== undefined && Math.abs(r[1]) >= 20);
    const sources = rows.filter(([, v]) => v > 0);
    const total = sources.reduce((s, [, v]) => s + v, 0);
    const house = state.home ?? (total || null);
    if (house === null && !rows.length) return "";
    const bar = sources.map(([n, v, c]) => `<i style="flex:${v};background:${c}" title="${popEsc(n)} ${fmtPopupPower(v)}"></i>`).join("");
    const tiles = rows.map(([n, v, c, , away]) => `
      <div class="ef-flow-tile" style="--c:${c}">
        <span class="ef-flow-dot"></span>
        <div class="ef-flow-meta"><small>${popEsc(n)}${v < 0 && away ? ` · ${popEsc(sayInline(away))}` : ""}</small><b>${fmtPopupPower(Math.abs(v))}</b></div>
      </div>`).join("");
    const isCol = this.collapsed.has("flow");
    return `<section class="ef-section${isCol ? " collapsed" : ""}">
      <button type="button" class="ef-sec-head" data-sec-toggle="flow">
        <span class="ef-sec-title">${say("Energy Flow")} <span class="ef-sec-val">${house !== null ? say("{power} home", { power: fmtPopupPower(house) }) : ""}</span></span>
        <span class="ef-sec-chev">${POP_IC.chevUp}</span>
      </button>
      <div class="ef-sec-body bt-flow">
        ${total ? `<div class="bt-bar" role="img" aria-label="${say("Power sources")}">${bar}</div>` : ""}
        ${tiles ? `<div class="ef-flow-grid">${tiles}</div>` : ""}
      </div>
    </section>`;
  }

  renderExtrasSection(state) {
    const cfg = this.card.config;
    if (!cfg.home.extras.length) return "";
    const cur = this.active.extraEntity;
    const tiles = [
      cfg.home.entity && `<button type="button" class="ef-flow-tile${!cur ? " active" : ""}" data-extra-select="" style="--c:#4aa5f2">
        <span class="ef-flow-dot"></span>
        <div class="ef-flow-meta"><small>${popEsc(cfg.home.name || say("Home"))}</small><b>${fmtPopupPower(state.home)}</b></div>
      </button>`,
      ...state.extras.map((ex) => `<button type="button" class="ef-flow-tile${cur === ex.entity ? " active" : ""}" data-extra-select="${popEsc(ex.entity)}" style="--c:var(--accent)">
        <span class="ef-flow-dot"></span>
        <div class="ef-flow-meta"><small>${popEsc(ex.name)}</small><b>${fmtPopupPower(ex.power)}</b></div>
      </button>`),
    ].filter(Boolean).join("");
    const isCol = this.collapsed.has("extras");
    return `<section class="ef-section${isCol ? " collapsed" : ""}">
      <button type="button" class="ef-sec-head" data-sec-toggle="extras">
        <span class="ef-sec-title">${say("Loads")} <span class="ef-sec-val">${state.extras.length}</span></span>
        <span class="ef-sec-chev">${POP_IC.chevUp}</span>
      </button>
      <div class="ef-sec-body"><div class="ef-flow-grid">${tiles}</div></div>
    </section>`;
  }

  // ---------- Weather & Solar Forecast Panels (Screenshot 3) ----------
  renderSkyRow(sky, from, to, now) {
    const runs = [];
    for (const [t, , icon, day] of sky || []) {
      if (t + 1800 <= from || t - 1800 >= to) continue;
      const key = icon === "clear" || icon === "partly" ? icon + day : icon;
      const last = runs[runs.length - 1];
      if (last?.key === key && last.end === t - 1800) last.end = t + 1800;
      else runs.push({ key, icon, day: !!day, start: t - 1800, end: t + 1800 });
    }
    if (!runs.length) return "";
    const pct = (t) => ((Math.min(to, Math.max(from, t)) - from) / (to - from)) * 100;
    const icons = [], bands = [];
    for (const r of runs) {
      const a = pct(r.start), b = pct(r.end), mid = (a + b) / 2, isNow = now >= r.start && now < r.end;
      const cls = `wx-band-${r.icon}${r.day ? "" : " night"}${isNow ? " now" : ""}`;
      bands.push(`<span class="wx-band ${cls}" style="left:calc(${a.toFixed(2)}% + 1.5px);width:calc(${(b - a).toFixed(2)}% - 3px)"></span>`);
      const ic = { mid, rank: isNow ? 1000 : b - a, html: `<span class="wx-sky-ic${isNow ? " now" : ""}" style="left:clamp(12px, ${mid.toFixed(2)}%, calc(100% - 12px))">${wxIconSvg(r.icon, r.day)}</span>` };
      const before = icons[icons.length - 1];
      if (before && mid - before.mid < 8) { if (ic.rank > before.rank) icons[icons.length - 1] = ic; continue; }
      icons.push(ic);
    }
    return `<div class="wx-sky" aria-hidden="true"><div class="wx-sky-icons">${icons.map((i) => i.html).join("")}</div><div class="wx-bands">${bands.join("")}</div></div>`;
  }

  renderPvChart(w, day, state, title = say("Solar")) {
    const date = day?.date;
    if (!date) return "";
    const W = 1000, H = 96;
    const hasSolarForecast = !!w.solar, hasSolarSensor = !!this.card.config.solar.entity, isToday = day.offset === 0;
    const m = hasSolarSensor && !(day.offset > 0) ? this.fetchSolarMade(date, isToday) : null;
    const now = Date.now() / 1000;
    const pts = hasSolarForecast ? w.solar.points.filter(([, , dk]) => dk === date) : [];
    const lit = pts.filter(([, v]) => v > 0);
    const expected = day.solar;
    const live = isToday ? state.solar : null;
    const rows = m?.rows ? m.rows.filter(([t]) => t <= now) : [];
    let wh = 0;
    for (const [t, v] of rows) wh += (Math.max(0, v) * Math.min(300, Math.max(0, now - t))) / 3600;
    const actual = rows.map(([t, v]) => [t + 150, Math.max(0, v)]);
    if (typeof live === "number" && Number.isFinite(live) && actual.length) actual.push([now, Math.max(0, live)]);
    const over = !isToday || (lit.length && now > lit[lit.length - 1][0] + 1800);
    let sumHtml = "";
    const bold = (v) => ({ kwh: `<b>${v}</b>` }), made = () => say(over ? "{kwh} kWh made" : "{kwh} kWh so far", bold(decimals(wh / 1000, 1)));
    if (rows.length && hasSolarForecast) sumHtml = `${made()} · ${say("{kwh} expected", bold(plainNumber(expected)))}`;
    else if (rows.length) sumHtml = made();
    else if (hasSolarForecast) sumHtml = say("{kwh} kWh expected", bold(plainNumber(expected)));
    const headHtml = (hasSolarForecast || hasSolarSensor)
      ? `<div class="wx-pv-head"><span class="wx-pv-title">${popEsc(title)}</span><span class="wx-pv-sum">${sumHtml}</span></div>` : "";

    const rise = day.sunriseEpoch, set = day.sunsetEpoch;
    const maxLit = lit.length ? Math.max(...lit.map(([, e]) => e)) : 0;
    const gen = lit.filter(([, v]) => v >= Math.max(5, 0.02 * maxLit));
    const light = rows.filter(([, v]) => v > 0).map(([t]) => t + 150);
    let lo, hi;
    if (gen.length) [lo, hi] = [gen[0][0] - 3600, gen[gen.length - 1][0] + 3600];
    else if (Number.isFinite(rise) && Number.isFinite(set)) [lo, hi] = [rise - 1800, set + 1800];
    else if (light.length) [lo, hi] = [Math.min(...light) - 1800, Math.max(...light) + 1800];
    else return headHtml ? `<div class="wx-pv">${headHtml}</div>` : "";
    if (!(hi > lo)) return headHtml ? `<div class="wx-pv">${headHtml}</div>` : "";

    const from = Math.floor(lo / 1800) * 1800, to = Math.ceil(hi / 1800) * 1800;
    const peak = Math.max(100, ...pts.map(([, v]) => v), ...actual.map(([, v]) => v));
    const step = [100, 200, 250, 500, 1000, 2000, 2500, 5000, 10000].find((s) => peak / s <= 4) || 20000;
    const grid = (hasSolarForecast || hasSolarSensor) ? Math.floor(peak / step) * step : 0;
    const top = peak * 1.12;
    const x = (t) => ((t - from) / (to - from)) * W, y = (v) => H - (v / top) * (H - 4);
    const curve = smoothPath(pts.filter(([t]) => t >= from - 3600 && t <= to + 3600).map(([t, v]) => [x(t), y(v)]));
    const area = actual.length > 1 ? filledPath(actual.map(([t, v]) => [x(t), y(v)]), H) : "";
    const sky = day.sky || [];
    const clouds = sky.filter(([t, c]) => typeof c === "number" && t >= from - 7200 && t <= to + 7200).map(([t, c]) => [x(t), H - (c / 100) * (H - 4)]);
    const cloudLine = smoothPath(clouds);
    // closed a little under the chart's foot: a clear sky's line lies on the foot itself (see filledPath)
    const cloudArea = cloudLine ? `${cloudLine}L${clouds[clouds.length - 1][0].toFixed(1)},${H + 2}L${clouds[0][0].toFixed(1)},${H + 2}Z` : "";
    const fade = (id, color) => `<linearGradient id="${id}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" style="stop-color:${color};stop-opacity:.32"/><stop offset="1" style="stop-color:${color};stop-opacity:.04"/></linearGradient>`;
    const madeFill = `ef-pv-made-${date}`, cloudFill = `ef-pv-cloud-${date}`;
    const h12 = this.hour12(), ticks = [], every = to - from > 12 * 3600 ? 3 : 2;
    for (let t = Math.floor(from / 3600) * 3600 + 3600; t < to; t += 3600) {
      const hr = new Date(t * 1000).getHours();
      if (hr % every === 0 && x(t) > 0.05 * W && x(t) < 0.95 * W) {
        ticks.push(`<span style="left:${((x(t) / W) * 100).toFixed(2)}%">${popEsc(fmtPopupHm(`${String(hr).padStart(2, "0")}:00`, h12, true))}</span>`);
      }
    }
    const nowX = now > from && now < to ? x(now) : null;
    return `<div class="wx-pv">
      ${headHtml}
      ${this.renderSkyRow(sky, from, to, isToday ? now : -1)}
      <div class="wx-pv-chart">
        <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">
          <defs>${area ? fade(madeFill, "var(--sun)") : ""}${cloudArea ? fade(cloudFill, "var(--muted)") : ""}</defs>
          ${cloudArea ? `<path class="wx-pv-cloud-fill" fill="url(#${cloudFill})" d="${cloudArea}"/><path class="wx-pv-cloud" d="${cloudLine}"/>` : ""}
          ${grid ? `<path class="wx-pv-grid" d="M0,${y(grid).toFixed(1)}H${W}"/>` : ""}
          <path class="wx-pv-grid" d="M0,${H - 0.5}H${W}"/>
          ${area ? `<path class="wx-pv-made" fill="url(#${madeFill})" d="${area}"/>` : ""}
          ${nowX !== null ? `<path class="wx-pv-now" d="M${nowX.toFixed(1)},0V${H}"/>` : ""}
          ${curve ? `<path class="wx-pv-expected" d="${curve}"/>` : ""}
        </svg>
        ${grid ? `<span class="wx-pv-scale" style="top:${((y(grid) / H) * 100).toFixed(1)}%">${grid >= 1000 ? `${plainNumber(grid / 1000)} kW` : `${grid} W`}</span>` : ""}
        <div class="wx-pv-ticks">${ticks.join("")}</div>
      </div>
      <div class="wx-pv-key">${area ? `<span class="wx-pv-key-made">${say("Made")}</span>` : ""}${curve ? `<span class="wx-pv-key-expected">${say("Expected")}</span>` : ""}${cloudArea ? `<span class="wx-pv-key-cloud">${say("Cloud cover")}</span>` : ""}</div>
    </div>`;
  }

  renderDayPages(w, state) {
    const pages = w?.dayPages;
    if (!pages?.length) return "";
    const h12 = this.hour12();
    const stripDates = new Set((w.days || []).map((d) => d.date));
    const arrow = (step, off, d, label) => `<button type="button" class="wx-dv-go" data-wx-go="${step}" aria-label="${label}" ${off ? "disabled" : ""}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg></button>`;
    const html = pages.map((p, i) => {
      const rain = p.offset < 0 ? (p.precip >= 0.1 ? `<span class="wx-rain">${plainNumber(p.precip)} mm</span>` : "") : p.rain >= 10 ? `<span class="wx-rain">${p.rain}%</span>` : "";
      const sunStr = p.sunrise && p.sunset ? `${fmtPopupHm(p.sunrise, h12)}–${fmtPopupHm(p.sunset, h12)}` : "";
      // Today's condition, range, rain and daylight are already in the hero and days strip above.
      // Future days in the strip only add their condition text and daylight; past days show the full summary.
      let sumHtml = "";
      if (p.offset > 0 && stripDates.has(p.date)) {
        sumHtml = `<div class="wx-dv-sum" title="${popEsc(say(p.text))}">
          <span>${popEsc(say(p.text))}</span>
          ${sunStr ? `<span class="muted">${say("Sun")} ${popEsc(sunStr)}</span>` : ""}
        </div>`;
      } else if (p.offset < 0 || !stripDates.has(p.date)) {
        sumHtml = `<div class="wx-dv-sum" title="${popEsc(say(p.text))}">
          ${wxIconSvg(p.icon)}<span>${popEsc(say(p.text))}</span>
          <span class="wx-range"><b>${this.fmtTemp(p.high, 0)}</b><span class="muted">${this.fmtTemp(p.low, 0)}</span></span>
          ${rain}
          ${sunStr ? `<span class="muted">${say("Sun")} ${popEsc(sunStr)}</span>` : ""}
        </div>`;
      }
      return `<section class="wx-dv-page${p.offset === 0 ? " today" : ""}" data-wx-date="${popEsc(p.date)}" aria-label="${popEsc(p.label)}">
        <div class="wx-dv-head">
          ${arrow(-1, i === 0, "m14.5 6-6 6 6 6", say("Day before"))}
          <div class="wx-dv-title"><b>${popEsc(p.label)}</b><span class="muted">${popEsc(p.long)}</span></div>
          ${arrow(1, i === pages.length - 1, "m9.5 6 6 6-6 6", say("Day after"))}
        </div>
        ${sumHtml}
        ${this.renderPvChart(w, p, state)}
      </section>`;
    }).join("");
    return `<div class="wx-dv"><div class="wx-dv-pages">${html}</div></div>`;
  }

  renderDaysStrip(w) {
    if (!w?.days?.length) return "";
    const pageDates = new Set((w.dayPages || []).map((p) => p.date));
    const showRain = w.days.some((d) => d.rain >= 10);
    const rain = (p) => (showRain ? `<small class="wx-rain">${p >= 10 ? `${p}%` : "&nbsp;"}</small>` : "");
    return `<div class="wx-days" style="--wx-days:${w.days.length}" aria-label="${say("Next days")}">${w.days.map((d) => `
      <div class="wx-day" data-wx-strip="${popEsc(d.date)}" title="${popEsc(say(d.text))}"${pageDates.has(d.date) ? ` data-wx-jump="${popEsc(d.date)}"` : ""}>
        <span class="wx-when">${popEsc(d.label)}</span>
        ${wxIconSvg(d.icon)}
        <span class="wx-range"><b>${this.fmtTemp(d.high, 0)}</b><span class="muted">${this.fmtTemp(d.low, 0)}</span></span>
        ${rain(d.rain)}
        ${w.solar ? `<small class="wx-pv-day" title="${say("Solar expected")}">${plainNumber(d.solar)}<span> kWh</span></small>` : ""}
      </div>`).join("")}</div>`;
  }

  renderWeatherHero(state) {
    const w = this.weatherData;
    if (!w) {
      if (this.weatherPending) {
        return `<div class="ef-skel-wx" aria-busy="true" aria-label="${say("Loading forecast")}">
          <div class="ef-skel-row">
            <div class="ef-skel ef-skel-box" style="width:52px;height:52px;border-radius:50%"></div>
            <div class="ef-skel ef-skel-box" style="width:140px;height:46px"></div>
          </div>
          <div class="ef-skel ef-skel-box" style="height:88px"></div>
          <div class="ef-skel ef-skel-box" style="height:150px"></div>
        </div>`;
      }
      return `<div class="wx-loading">${popEsc(say(this.weatherError || "No forecast available"))}</div>`;
    }
    const c = w.current, today = w.days?.[0], h12 = this.hour12();
    const shownTemp = state.temperature ?? c.temperature;
    const hasStrip = Boolean(w.days?.length);
    const wind = c.wind !== null && c.wind !== undefined
      ? `${c.wind} ${popEsc(w.windUnit || "km/h")}${c.windFrom ? ` ${popEsc(c.windFrom)}` : ""}` : "";
    const sunStr = today?.sunrise && today?.sunset ? `${fmtPopupHm(today.sunrise, h12)}–${fmtPopupHm(today.sunset, h12)}` : "";
    const facts = [
      c.feelsLike !== null && c.feelsLike !== undefined ? [say("Feels like"), this.fmtTemp(c.feelsLike, 0)] : null,
      wind ? [say("Wind"), wind] : null,
      c.humidity !== null && c.humidity !== undefined ? [say("Humidity"), `${c.humidity}%`] : null,
      sunStr ? [say("Sun"), popEsc(sunStr)] : null,
    ].filter(Boolean);
    return `<div class="wx-block">
      <div class="wx-now">
        <div class="wx-main">
          <span class="wx-big">${wxIconSvg(c.icon, c.day)}</span>
          <div>
            <div class="zone-temp">${this.fmtTemp(shownTemp, 1)}<small>${this.tempUnit()}</small></div>
            <div class="wx-text">${popEsc(say(c.text))}${!hasStrip && today ? ` · <span class="muted">${say("High|level")} ${this.fmtTemp(today.high, 0)} ${say("Low|level")} ${this.fmtTemp(today.low, 0)}</span>` : ""}</div>
          </div>
        </div>
        ${facts.length ? `<dl class="wx-facts">${facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("")}</dl>` : ""}
      </div>
      ${this.renderDaysStrip(w)}
      ${this.renderDayPages(w, state)}
    </div>`;
  }

  syncActiveStripDay(date) {
    for (const el of this.body.querySelectorAll(".wx-day[data-wx-strip]")) {
      el.classList.toggle("active", el.dataset.wxStrip === date);
    }
  }

  placeDayPages() {
    const el = this.body.querySelector(".wx-dv-pages");
    if (!el || !el.clientWidth) return;
    const pages = [...el.children];
    let i = pages.findIndex((p) => p.dataset.wxDate === this.wxDayDate);
    if (i < 0) i = pages.findIndex((p) => p.classList.contains("today"));
    el.scrollLeft = Math.max(0, i) * el.clientWidth;
    if (pages[Math.max(0, i)]) this.syncActiveStripDay(pages[Math.max(0, i)].dataset.wxDate);
    el.onscroll = () => {
      const page = el.children[Math.round(el.scrollLeft / el.clientWidth)];
      if (page) {
        this.wxDayDate = page.classList.contains("today") ? null : page.dataset.wxDate;
        this.syncActiveStripDay(page.dataset.wxDate);
      }
    };
  }

  // ---------- Floating Bottom Nav Pill ----------
  navItems() {
    const cfg = this.card.config, card = this.card;
    const items = [];
    if (card.partClickable("home")) items.push(["home", cfg.home.name || say("Home"), POP_IC.home, "#4aa5f2", ""]);
    const batteries = batteryKeys(cfg);
    for (const key of batteries) {
      if (card.partClickable(key)) items.push([key, cfg[key].name, POP_IC.battery, themed(cfg, key, "color"), batteries.length > 1 ? key.slice(7) : ""]);
    }
    if (cfg.solar.show && card.partClickable("solar")) items.push(["solar", cfg.solar.name || say("Solar"), POP_IC.solar, themed(cfg, "solar", "color"), ""]);
    if (card.partClickable("grid")) items.push(["grid", cfg.grid.name || say("Grid"), POP_IC.grid, themed(cfg, "grid", "color"), ""]);
    if (card.partClickable("ev")) items.push(["ev", cfg.ev.name || say("EV"), POP_IC.ev, themed(cfg, "ev", "color"), ""]);
    items.push(["weather", say("Weather"), POP_IC.weather, "var(--accent)", ""]);
    return items;
  }

  animateSheetHeight(fromH) {
    if (!this.sheet || !(fromH > 0)) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches) return;
    clearTimeout(this.heightTimer);
    this.sheet.style.transition = "none";
    this.sheet.style.height = "";
    const toH = this.sheet.getBoundingClientRect().height;
    if (!(toH > 0) || Math.abs(toH - fromH) < 2) {
      this.sheet.style.transition = "";
      return;
    }
    this.sheet.style.height = `${fromH.toFixed(1)}px`;
    void this.sheet.offsetHeight;
    this.sheet.style.transition = "height .2s cubic-bezier(.22, 1, .36, 1)";
    this.sheet.style.height = `${toH.toFixed(1)}px`;
    this.heightTimer = setTimeout(() => {
      if (this.sheet) {
        this.sheet.style.transition = "";
        this.sheet.style.height = "";
      }
    }, 210);
  }

  switchPart(nextPart, dir = 0, fromSwipe = false) {
    clearTimeout(this.slideTimer);
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    const finish = () => {
      this.animating = false;
      this.body.style.transition = "";
      this.body.style.transform = "";
      this.body.style.opacity = "";
    };
    const commit = () => {
      const fromH = this.sheet.getBoundingClientRect().height;
      this.active = { part: nextPart, extraEntity: "" };
      this.scrub = null;
      this.dialog.classList.toggle("wide", nextPart === "weather");
      if (nextPart === "weather" || (nextPart === "solar" && this.card.config.solar.arrays?.length)) this.ensureWeather();
      this.body.scrollTop = 0;
      this.renderSheet();
      this.animateSheetHeight(fromH);
      if (!dir || reduced) { finish(); return; }
      const enterX = dir > 0 ? 56 : -56;
      this.body.style.transition = "none";
      this.body.style.transform = `translateX(${enterX}px)`;
      this.body.style.opacity = "0";
      void this.body.offsetWidth;
      this.body.style.transition = "transform .19s cubic-bezier(.22, 1, .36, 1), opacity .16s cubic-bezier(.22, 1, .36, 1)";
      this.body.style.transform = "translateX(0)";
      this.body.style.opacity = "1";
      this.slideTimer = setTimeout(finish, 200);
    };

    if (!dir || reduced) { commit(); return; }
    this.animating = true;
    const exitX = dir > 0 ? -72 : 72;
    const exitMs = fromSwipe ? 75 : 85;
    this.body.style.transition = `transform ${exitMs}ms cubic-bezier(.4, 0, 1, 1), opacity ${exitMs}ms ease-in`;
    this.body.style.transform = `translateX(${exitX}px)`;
    this.body.style.opacity = "0";
    this.slideTimer = setTimeout(commit, exitMs);
  }

  prefetchNeighbors(state) {
    const items = this.navItems();
    const cur = items.findIndex(([p]) => p === this.active?.part);
    if (cur < 0) return;
    for (const idx of [cur - 1, cur + 1]) {
      if (idx < 0 || idx >= items.length) continue;
      const part = items[idx][0];
      if (part === "weather") {
        if (!this.weatherData && !this.weatherPending) this.ensureWeather();
        continue;
      }
      const saved = this.active;
      this.active = { part, extraEntity: "" };
      const spec = this.buildSpec(state);
      this.active = saved;
      if (spec.primary) this.cacheEntry(spec.primary, this.day, this.period, true);
      if (spec.secondary) this.cacheEntry(spec.secondary, this.day, this.period, true);
    }
  }

  stepPart(dir) {
    const items = this.navItems();
    const cur = items.findIndex(([part]) => part === this.active?.part);
    if (cur < 0) return;
    const next = cur + dir;
    if (next < 0 || next >= items.length) {
      this.body.animate([{ transform: "none" }, { transform: `translateX(${dir * -10}px)` }, { transform: "none" }], { duration: 220 });
      return;
    }
    this.switchPart(items[next][0], dir);
  }

  renderNavPill() {
    this.navPill.innerHTML = this.navItems().map(([part, title, icon, color, badge]) => `
      <button type="button" class="ef-nav-btn" data-nav-part="${part}" aria-label="${popEsc(title)}" title="${popEsc(title)}"
        ${this.active?.part === part ? 'aria-current="page"' : ""} style="--c:${color}">
        ${icon}${badge ? `<span class="ef-nav-badge">${badge}</span>` : ""}
      </button>`).join("");
  }

  // ---------- Sheet Render & Live Chart Updates ----------
  renderSheet() {
    if (!this.active) return;
    this.card.speak();
    for (const [el, text] of [[this.closeBtn, "Close"], [this.moreBtn, "Open in Home Assistant"], [this.navDock, "Views"]]) el.setAttribute("aria-label", say(text));
    this.moreBtn.title = say("Open in Home Assistant");
    const state = this.card.previewState || (this.card._hass ? this.card.readHass() : null);
    if (!state) return;
    const spec = this.buildSpec(state);
    this.activeSpec = spec;
    this.activeState = state;

    this.titleEl.textContent = spec.title;
    this.moreBtn.dataset.popupMore = spec.moreInfo || "";
    this.moreBtn.hidden = !spec.moreInfo;
    this.renderNavPill();

    const pEntry = this.cacheEntry(spec.primary, this.day, this.period);
    const sEntry = this.cacheEntry(spec.secondary, this.day, this.period);
    this.prefetchAdjacentPeriods(spec, pEntry, sEntry);

    const [, end] = popBounds(this.day, this.period);
    const periodBar = `<div class="ef-period-row">
      <div class="ef-date-nav">
        <button type="button" data-day-shift="-1" aria-label="${say("Previous")}">${POP_IC.back}</button>
        <span class="ef-date-title">${popEsc(popRangeLabel(this.day, this.period))}</span>
        <button type="button" data-day-shift="1" aria-label="${say("Next")}"${end > this.lastAllowedDay() ? " disabled" : ""}>${POP_IC.next}</button>
      </div>
      <div class="ef-period-wrap">
        <select class="ef-period-select" data-period-select aria-label="${say("Period")}">
          ${POPUP_PERIOD_NAMES.map((p) => `<option value="${p}"${p === this.period ? " selected" : ""}>${say(p)}</option>`).join("")}
        </select>
        ${POP_IC.chevDown}
      </div>
    </div>`;

    const secHeaderVal = (sec) => {
      if (this.scrub !== null && sEntry?.data) {
        const list = this.period === "Day" ? (sEntry.data.line || []) : (sEntry.data.averages || []);
        const pt = popPointAt(list, this.scrub / 1000);
        if (pt) return `${decimals(pt[1], sec.digits ?? 0)} ${sec.unit?.trim() || ""}`.trim();
      }
      return sec.live !== null && sec.live !== undefined ? `${decimals(sec.live, sec.digits ?? 0)}${sec.unit || ""}` : "";
    };

    const secondarySection = spec.secondary ? `<section class="ef-section${this.collapsed.has("sec") ? " collapsed" : ""}">
      <button type="button" class="ef-sec-head" data-sec-toggle="sec">
        <span class="ef-sec-title">${popEsc(spec.secondary.label)} <span class="ef-sec-val" data-sec-val>${popEsc(secHeaderVal(spec.secondary))}</span></span>
        <span class="ef-sec-chev">${POP_IC.chevUp}</span>
      </button>
      <div class="ef-sec-body">
        <div class="ef-chart-wrap ef-chart-sub" data-chart="secondary"><div class="ef-chart-track"><div class="ef-chart-cur">${this.renderChart(spec.secondary, sEntry, { isPrimary: false, chartId: "sub" })}</div><div class="ef-chart-adj"></div></div></div>
      </div>
    </section>` : "";

    const wxTabsBar = spec.wxTabs?.length > 1
      ? `<div class="ef-pills">${spec.wxTabs.map((t, i) => `<button type="button" data-wx-tab="${i}" aria-pressed="${i === spec.wxTab}">${popEsc(t.label)}</button>`).join("")}</div>` : "";

    const kpiHtml = spec.kpiKind !== "weather" ? `<div class="ef-kpis" data-kpis>${this.renderKpis(spec, pEntry, sEntry, state)}</div>` : "";
    const primaryChart = spec.primary
      ? `<div class="ef-chart-wrap ef-chart-primary" data-chart="primary"><div class="ef-chart-track"><div class="ef-chart-cur">${this.renderChart(spec.primary, pEntry, { isPrimary: true, chartId: "main" })}</div><div class="ef-chart-adj"></div></div></div>` : "";

    if (spec.showWeatherPanel) {
      this.body.innerHTML = this.renderWeatherHero(state);
    } else {
      this.body.innerHTML = `
        ${periodBar}
        ${kpiHtml}
        ${spec.tags || ""}
        ${primaryChart}
        ${secondarySection}
        ${spec.showExtras ? this.renderExtrasSection(state) : ""}
        ${spec.showFlow ? this.renderEnergyFlow(state) : ""}`;
    }

    this.placeDayPages();
    clearTimeout(this.prefetchTimer);
    this.prefetchTimer = setTimeout(() => { if (this.open && this.activeState) this.prefetchNeighbors(this.activeState); }, 180);
  }

  // Fast in-place redraw when history finishes loading or user scrubs (keeps scroll & sections untouched!).
  redrawChartsAndKpis() {
    if (!this.open || !this.activeSpec || !this.activeState || this.touchOrigin?.horizontal || this.touchOrigin?.pulling) return;
    this.card.speak();
    const spec = this.activeSpec, state = this.activeState;
    const pEntry = this.cacheEntry(spec.primary, this.day, this.period, true);
    const sEntry = this.cacheEntry(spec.secondary, this.day, this.period, true);
    if (!this.touchOrigin && !this.drag) this.prefetchAdjacentPeriods(spec, pEntry, sEntry);

    const kpiEl = this.body.querySelector("[data-kpis]");
    if (kpiEl) kpiEl.innerHTML = this.renderKpis(spec, pEntry, sEntry, state);

    const pEl = this.body.querySelector('[data-chart="primary"] .ef-chart-cur');
    if (pEl && spec.primary) pEl.innerHTML = this.renderChart(spec.primary, pEntry, { isPrimary: true, chartId: "main" });

    const sEl = this.body.querySelector('[data-chart="secondary"] .ef-chart-cur');
    if (sEl && spec.secondary) {
      sEl.innerHTML = this.renderChart(spec.secondary, sEntry, { isPrimary: false, chartId: "sub" });
      const valEl = this.body.querySelector("[data-sec-val]");
      if (valEl) {
        let txt = spec.secondary.live !== null && spec.secondary.live !== undefined
          ? `${decimals(spec.secondary.live, spec.secondary.digits ?? 0)}${spec.secondary.unit || ""}` : "";
        if (this.scrub !== null && sEntry?.data) {
          const list = this.period === "Day" ? (sEntry.data.line || []) : (sEntry.data.averages || []);
          const pt = popPointAt(list, this.scrub / 1000);
          if (pt) txt = `${decimals(pt[1], spec.secondary.digits ?? 0)}${spec.secondary.unit || ""}`;
        }
        valEl.textContent = txt;
      }
    }
  }
}
