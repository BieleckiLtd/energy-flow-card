// One daily history surface for the Home Assistant card and dashboards using createView().
// Adapters supply signed watts and percentages, sampled every five minutes (epoch seconds).
import { onScreen } from "./gpu-layer.js";
import { resampleHaDay, entityScale, combineDayPairs, popAddDays, popToday, popEsc, fmtPopupClock, fmtPopupHourTick, filledPath, smoothPath, wxIconSvg, POPUP_BUCKET_S } from "./popup.js";
import { say, decimals, dayText, headline, sayInline, theLocale, useLocale } from "./locale.js";
import { priceText } from "./prices.js";
import { inkSet, inkOver, INK_TEXT, INK_LINE } from "./ink.js";

const DAILY_CSS = `
:host {
  display:block; position:absolute; z-index:2; container-type:size; transform:translateZ(0);
  --ink:#f6f7fa; --quiet:#c4cad4; --rule:rgba(226,234,248,.18); --soft:rgba(226,234,248,.1);
  --panel:#25282e; --yellow:#f5c75d; --green:#77db9e; --forecast:#ffb471;
  font-family:inherit; font-variant-numeric:tabular-nums; line-height:1.2; letter-spacing:normal;
  text-align:left; user-select:none; -webkit-user-select:none; -webkit-touch-callout:none;
}
:host([hidden]) { display:none }
:host(.light) {
  --ink:#13253a; --quiet:#34485f; --rule:#263b5938; --soft:#263b591b;
  --panel:#fbfcfd; --yellow:#aa6600; --green:#08784c; --forecast:#b35400;
}
* { box-sizing:border-box }
[hidden] { display:none!important }
.daily {
  height:100%; display:flex; flex-direction:column; color:var(--ink);
  --cap:clamp(112px,24cqw,168px); --fine:clamp(11px,2.52cqw,15px);
  font-size:clamp(12px,2.96cqw,18px);
}
.inked { color:var(--ink) }  /* its own inks, by what is behind it (shade) */
button { padding:0; margin:0; border:0; background:none; border-radius:0; box-shadow:none; cursor:pointer;
  font:inherit; color:inherit; text-align:inherit; touch-action:manipulation; -webkit-tap-highlight-color:transparent }
button:focus-visible { outline:2px solid currentColor; outline-offset:-2px; border-radius:5px }
header { display:flex; align-items:center; margin:0 0 .5em -.6em; height:var(--head,2.7em); flex:none }
.step { width:2.2em; height:100%; display:grid; place-items:center; font-size:1em }
.step::after { content:""; width:.56em; height:.56em; border:solid currentColor; border-width:0 1.65px 1.65px 0; transform:rotate(-45deg) }
.step:first-child::after { transform:rotate(135deg) }
.step:disabled { opacity:.28; cursor:default }
.day { display:flex; align-items:baseline; gap:.5em; padding:.3em .55em; border-radius:.6em; white-space:nowrap; transition:background .16s }
.day strong { font-weight:670; font-size:1.5em; letter-spacing:-.035em }
.day time { font-size:.94em; color:var(--quiet) }
.day[aria-expanded="true"] { background:var(--soft) }
@media (hover:hover) { .day:hover { background:var(--soft) } }
/* readings: the page lays a reading of its own over the header's right, "cog" with a settings button after it */
@container (width < 345px) { :host([readings]) .day time { display:none } }
@container (width < 390px) { :host([readings="cog"]) .day time { display:none } }
/* spread: nothing beside the day, so it stands in the middle with its arrows at the charts' edges */
:host([spread]) header { justify-content:space-between; margin-left:0 }
:host([spread]) .step:first-child { justify-items:start; padding-left:.2em }
:host([spread]) .step:last-child { justify-items:end; padding-right:.2em }
.calendar {
  position:absolute; z-index:5; top:calc(var(--head,2.7em) + 2px); left:0; width:min(19em,100%);
  max-height:calc(100cqh - var(--head,2.7em) - 6px); overflow:auto; overscroll-behavior:contain; padding:.7em; border-radius:14px;
  font-size:clamp(13px,2.5cqw,15px); touch-action:pan-y; background:var(--panel); border:1px solid var(--rule);
  box-shadow:0 12px 34px rgba(0,0,0,.34); transform-origin:3em 0;
}
:host([spread]) .calendar { right:0; margin-inline:auto; transform-origin:50% 0 }
.months { display:flex; align-items:center }
.months b { flex:1; text-align:center; font-weight:640 }
.months .step { height:2.4em }
.grid7 { display:grid; grid-template-columns:repeat(7,1fr); gap:2px; text-align:center }
.grid7 span { color:var(--quiet); font-size:.8em; padding:.35em 0 }
.grid7 button { height:2.3em; text-align:center; border-radius:.6em }
.grid7 button:disabled { opacity:.28; cursor:default }
.grid7 [aria-current] { box-shadow:inset 0 0 0 1px var(--quiet) }
.grid7 [aria-pressed="true"] { background:var(--ink); color:var(--panel); font-weight:640 }
.back { display:block; width:100%; height:2.5em; margin-top:.4em; text-align:center; border-radius:.6em; font-weight:600 }
@media (hover:hover) { .grid7 button:not(:disabled,[aria-pressed="true"]):hover,.back:hover { background:var(--soft) } }
@media (pointer:coarse) { .grid7 button { height:max(2.3em,38px) } }
@container (height < 330px) { header { margin-bottom:0 } }
@media (pointer:coarse) { .step { min-width:44px; min-height:44px } .day { min-height:44px; align-items:center } }
.pages { position:relative; flex:1; min-height:0; overflow:hidden; margin-inline:-6px; touch-action:pan-y; overscroll-behavior-x:contain }
.page { position:absolute; inset:0 6px; min-width:0; display:flex; flex-direction:column }
.viewport {
  min-height:0; position:relative; margin-inline:-5px; overflow-x:hidden; overflow-y:auto; overflow-anchor:none;
  scrollbar-width:thin; scrollbar-color:color-mix(in srgb,var(--ink) 27%,transparent) transparent;
}
.viewport.more { mask-image:linear-gradient(transparent,black var(--top,0px),black calc(100% - var(--bottom,0px)),transparent) }
.viewport:hover { scrollbar-color:color-mix(in srgb,var(--ink) 46%,transparent) transparent }
.viewport::-webkit-scrollbar { width:4px }
.viewport::-webkit-scrollbar-thumb { background:var(--rule); border-radius:8px }
.stack { position:relative; isolation:isolate; margin-inline:5px; --shrink:0 }
.viewport .stack { overflow:clip }
.guides { position:absolute; inset:5px 0 5px var(--cap); z-index:-1; pointer-events:none }
.guides i,.cursor { position:absolute; top:0; height:100%; width:1px; transform:translateX(-.5px) }
/* --through: the rows' inks one under the other, for the lines that cross them all (shade) */
.guides i,.cursor { background:var(--through,var(--ink)) }
.guides i { opacity:.24; -webkit-mask:repeating-linear-gradient(#000 0 2px,transparent 2px 6px); mask:repeating-linear-gradient(#000 0 2px,transparent 2px 6px) }
.cursor { opacity:.3 }
.holding .cursor { opacity:.64 }
.axis { height:2.1em; flex:none; position:relative; margin-left:var(--cap); font-size:var(--fine); color:var(--quiet) }
.axis span,.axis b { position:absolute; bottom:.35em; transform:translateX(-50%); white-space:nowrap }
.axis span:first-child { transform:none }
.axis .end { transform:translateX(-100%) }
.axis b { color:var(--ink); font-weight:650 }
/* Rows are placed by script (pose): --h height, --p plot margin, and two shares from 0 to 1, --o enlarged and
   --t squeezed beside an enlarged one. Everything that moves is a transform, so text glides between pixels. */
.row { position:absolute; left:0; top:0; width:100%; display:block; touch-action:pan-y; contain:layout; --tt:var(--t); opacity:calc(1 - .25*var(--tt)) }
.row>* { pointer-events:none }
.caption { position:absolute; left:0; top:0; width:var(--cap); white-space:nowrap; line-height:1.16; --half:calc(var(--h)*.5) }
.name,.summary,.focus,.value { position:absolute; left:0; top:0; max-width:calc(100% - 5px); transform-origin:0 50% }
.name { font-weight:610; overflow:hidden; text-overflow:ellipsis; --lift:2.12em;
  transform:translateY(calc(var(--half) - 50% - .65em*(1 - var(--o) - var(--tt)) - var(--lift)*var(--o))) }
.signed .name { --lift:2.35em }
.summary,.value { color:var(--quiet); font-size:var(--fine); transform:translateY(calc(var(--half) + .2em)) }
.summary { opacity:calc(1 - 2.4*var(--o) - 2.4*var(--tt)) }
.focus,.limit,.extra { opacity:calc(2.2*var(--o) - 1.2) }
.value { opacity:0 }
.focus { transform:translateY(calc(var(--half) - 1.1em + .5em*(1 - var(--o)))) }
.signed .focus { transform:translateY(calc(var(--half) - 1.36em + .5em*(1 - var(--o)))) }
.grid .name { --lift:2.7em }  /* its three lines below the number, centred with it */
.grid .focus { transform:translateY(calc(var(--half) - 1.71em + .5em*(1 - var(--o)))) }
.focus b { display:block; font-size:1.22em; letter-spacing:-.02em; color:var(--word,var(--tone)); font-weight:640 }
.focus .detail { display:grid; gap:.15em; margin-top:.42em; font-size:var(--fine); color:var(--quiet) }
/* A charge level is one line, just the percentage under its battery's power. Only a battery without a power
   reading has its name here too. */
.soc .name { font-weight:490; font-size:.86em; color:var(--quiet); max-width:calc(100% - 3.6em);
  transform:translateY(calc(var(--half) - 50% - 2.3em*var(--o))) }
.soc :is(.summary,.value) { left:auto; right:12px; color:var(--word,var(--tone)); font-weight:650; transform:translateY(calc(var(--half) - 50%)) }
.soc.bare :is(.summary,.value) { left:0; right:auto }
.soc.bare .focus { transform:translateY(calc(var(--half) - 50%)) }
.soc .summary { opacity:calc(1 - 2.4*var(--o)) }
/* The grid keeps both its totals while squeezed, a little smaller where the rows are short (--shrink). */
.grid .name { transform:translateY(calc(var(--half) - 50% - .65em*(1 - var(--o)) - var(--lift)*var(--o) + .06em*var(--tt)*var(--shrink))) scale(calc(1 - .2*var(--tt)*var(--shrink))) }
.grid .summary { opacity:calc(1 - 2.4*var(--o)); transform:translateY(calc(var(--half) + .2em - .12em*var(--tt)*var(--shrink))) scale(calc(1 - .2*var(--tt)*var(--shrink))) }
.pair { display:inline-flex; gap:.42em; align-items:center; letter-spacing:-.02em }
.pair small { font-size:.94em }
.grid .in { color:var(--ink) }
.grid .out,.grid .low,.grid .detail span:last-child,.grid.exporting :is(.value,.focus b) { color:var(--green) }
/* "757 W" and "Discharging" are one reading. */
.signed .detail span:first-child { color:var(--word,var(--tone)) }
.grid.exporting .detail span:first-child { color:var(--green) }
.holding .row,.row:focus-visible { --tt:0 }
.tight:hover { opacity:1 }
.holding .row:not(.open) .value { opacity:1 }
.holding .row .summary { opacity:0 }
.plot { position:absolute; left:var(--cap); right:0; top:0; height:100%; min-width:0 }
/* Changing day slides only what is drawn (.slip), cut off where the names begin. The names stay, and the readings
   under them fade over from one day to the other. */
.slip { position:absolute; inset:0 }
.sliding :is(.plot,.guides,.axis) { clip-path:inset(-30px -6px -30px 0) }
.sliding .slip { will-change:transform }
.under .caption,.coming .name { visibility:hidden }
svg.trace { position:absolute; inset:0; width:100%; height:100%; overflow:visible; display:block; fill:none }
.trace path { vector-effect:non-scaling-stroke; stroke-linecap:round; stroke-linejoin:round }
.zero { stroke:var(--soft) }
.signed .zero { stroke:var(--rule) }
.page:not(.motion) .zero { shape-rendering:crispEdges }
.hours { stroke:var(--rule); stroke-width:2 }
.quarters { stroke:color-mix(in srgb,var(--ink) 42%,transparent); stroke-width:2.6 }
/* An enlarged chart's scale, inside its top and bottom lines. */
.limit { position:absolute; top:0; left:.5em; display:flex; gap:.6em; white-space:nowrap; line-height:1; color:var(--quiet); font-size:calc(var(--fine)*.78); font-weight:600; letter-spacing:.05em;
  text-shadow:0 0 2px var(--panel),0 0 3px var(--panel),0 0 5px var(--panel) }  /* readable where the trace runs through */
.limit i { font-style:normal; text-transform:uppercase }
.limit b { font-weight:600; letter-spacing:.01em }
/* Halfway to the zero line where a side is too low for more (--up and --down: the sides' shares). */
.limit { --box:calc(var(--h) - 2*var(--p)) }
.high { transform:translateY(calc(var(--p) + min(.55em,(var(--box)*var(--up) - 1em)/2))) }
.low { transform:translateY(calc(var(--h) - var(--p) - 1em - min(.55em,(var(--box)*var(--down) - 1em)/2))) }
.key { margin-left:.6em }
.key::before { content:""; display:inline-block; width:1.15em; margin-right:.35em; vertical-align:middle; border-top:1.6px dashed var(--forecast) }
.key.level::before { border-color:var(--tone) }
.key.clouds::before { border-top:1.5px solid currentColor; opacity:.6 }
.key.buy::before { border-color:var(--quiet) }
.key.sell::before { border-color:var(--green) }
.grid .low { text-shadow:0 0 1px var(--panel),0 0 2px var(--panel),0 0 2px var(--panel),0 0 3px var(--panel),0 0 3px var(--panel),0 0 4px var(--panel),0 0 6px var(--panel) }  /* cheap hours run through it */
.keys { left:auto; right:.5em }  /* every chart: its scale at the left, what its lines are at the right */
.keys .key:first-child { margin-left:0 }
.tariff .short { display:none }
@container (width < 480px) { .tariff .key span { display:none } .tariff .key .short { display:inline } }
.grid .detail span.buy { color:var(--quiet) }
.grid .detail span.sell { color:var(--green) }
.price { position:absolute; left:-3px; top:-3px; width:6px; height:6px; border-radius:100%; background:var(--quiet); opacity:var(--o); z-index:1 }
.price.sell { background:var(--green) }
.dot { position:absolute; left:-3px; top:-3px; width:6px; height:6px; border-radius:100%; background:white; border:1.5px solid var(--dot); z-index:1 }
.dot::before,.dot::after { content:""; position:absolute; inset:-5px; border-radius:50%; background:var(--dot); opacity:.22; pointer-events:none }
.dot::after { inset:-7px; opacity:0 }
.holding .dot { left:-4px; top:-4px; width:8px; height:8px }
.motion :is(.row,.name,.summary,.focus,.dot,.price) { will-change:transform }
@keyframes ring { 0% { transform:scale(.36); opacity:.5 } 72%,100% { transform:scale(1.75); opacity:0 } }
@keyframes halo { 0%,100% { transform:scale(.78); opacity:.15 } 50% { transform:scale(1.12); opacity:.32 } }
@keyframes drop { from { transform:scale(.96) translateY(-6px); opacity:0 } }
@media (prefers-reduced-motion:no-preference) {
  .today:not(.holding) .dot::after { animation:ring 2.6s cubic-bezier(.16,1,.3,1) var(--beat) infinite }
  .today:not(.holding) .dot::before { animation:halo 2.6s ease-in-out var(--beat) infinite }
  .page:not(.motion) .row { transition:opacity .2s ease }
  .calendar { animation:drop .19s cubic-bezier(.2,.8,.2,1) }
}
.forecast { --cap:0px; justify-content:space-evenly }
.forecast .stack { height:46% }
.forecast .plot { left:0 }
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
const dailyWatts = (v) => Math.abs(v) < 1000 ? Math.round(Math.abs(v)) + " W" : decimals(Math.abs(v) / 1000, 1) + " kW";
const dailyKwh = (v) => decimals(v, 1) + " kWh";
const dailySigned = (kind) => ["ev", "battery", "grid"].includes(kind);
const dailySides = { grid: ["Import", "Export"], battery: ["Discharge", "Charge"], ev: ["Charge", "Discharge"] };
const dailyMoved = { grid: ["Imported", "Exported"], battery: ["Discharged", "Charged"], ev: ["Charged", "Discharged"] };
const dailyDirection = (kind, v, word = say) => !Number.isFinite(v) ? "–" : word(Math.abs(v) < 25 ? "Idle" :
  ({ grid: ["Importing", "Exporting"], battery: ["Discharging", "Charging"], ev: ["Charging", "Discharging"] })[kind][Number(v < 0)]);
// A reading in words rather than signs: "5.0 kW charging", "Idle".
export const dailyReading = (kind, v) => !Number.isFinite(v) ? "–" : kind === "soc" ? Math.round(v) + "%" :
  !dailySigned(kind) ? dailyWatts(v) : Math.abs(v) < 25 ? say("Idle") : dailyWatts(v) + " " + dailyDirection(kind, v, sayInline);
const DAILY_BACK = 400;  // days the calendar goes back
// A chart's top and bottom in watts: each side a round number just over its own peak, so a small export gets a small
// share. A side with next to nothing is left out, and one in use keeps at least a sliver of the height.
export function dailyScale(values, signed) {
  const round = v => {
    const unit = 10 ** Math.floor(Math.log10(v));
    return [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 7.5, 10].find(m => m * unit >= v - 1e-6) * unit;
  };
  const up = values.reduce((m, v) => Math.max(m, v), 0), down = signed ? values.reduce((m, v) => Math.max(m, -v), 0) : 0;
  const side = (peak, other) => peak < 25 ? 0 : round(Math.max(100, peak * 1.05, other / 16));
  const hi = side(up, down), lo = side(down, up);
  return hi || lo ? { hi, lo: lo && -lo } : { hi: 100, lo: signed ? -100 : 0 };
}

// The reading under a finger at `ts`: the nearest point, if there is one within `reach` seconds.
export function dailyAt(points, ts, reach) {
  const near = points.reduce((best, p) => !best || Math.abs(p[0] - ts) < Math.abs(best[0] - ts) ? p : best, null);
  return near && Math.abs(near[0] - ts) <= reach ? near[1] : null;
}
const dailyReduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

// Zooming a chart runs on critically damped springs, solved exactly for any frame time. A tap halfway through
// carries on from the speed the rows already have. All share one stiffness, so the rows' heights always add up.
const DAILY_SPRING = 15;  // rad/s: all but settled after 0.4 s
export function dailySpring(s, dt) {
  const d = s.x - s.to, c = s.v + DAILY_SPRING * d, fade = Math.exp(-DAILY_SPRING * dt);
  s.x = s.to + (d + c * dt) * fade;
  s.v = (s.v - c * DAILY_SPRING * dt) * fade;
}
const dailyRest = () => ({ x: 0, v: 0, to: 0 });

// The rows' heights in whole pixels, with row `selected` enlarged (-1: none). A charge level gets half the height of
// a power chart. The total stays the same whichever row is enlarged, so nothing below the rows moves.
export function dailyHeights(kinds, available, coarse, selected) {
  const sum = list => list.reduce((a, b) => a + b, 0);
  const share = kinds.map(k => k === "soc" ? .5 : 1);
  const least = kinds.map(k => k === "soc" ? (coarse ? 34 : 24) : (coarse ? 44 : 32));
  // They share all the room there is, a few charts up to a taller row than many.
  const unit = Math.max(coarse ? 52 : 42, Math.min(sum(share) < 4 ? 200 : 120, available / sum(share)));
  const normal = share.map((s, i) => Math.max(least[i], s * unit));
  // Spend spare space before introducing a scrollbar. Reserve enough height to enlarge a row even on a short display.
  const total = Math.round(Math.max(sum(normal), sum(least) - Math.min(...least) + 112));
  let heights = normal.map(h => h * total / sum(normal));
  if (selected >= 0 && kinds.length > 1) {
    const others = sum(least) - least[selected], spare = sum(share) - share[selected];
    const want = Math.max(Math.min(220, Math.max(122, available * .43)) * (kinds[selected] === "soc" ? .8 : 1), 1.3 * normal[selected]);
    const big = Math.min(total - others, Math.max(normal[selected], 112, want));
    heights = least.map((h, i) => i === selected ? big : h + (total - big - others) * share[i] / spare);
  }
  let at = 0;
  return heights.map(h => { const from = Math.round(at); at += h; return Math.round(at) - from; });
}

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

// The mean of a reading over the last half a minute. `samples`, [seconds, value], stays from one call to the next.
const DAILY_RECENT = 30;
export function dailyRecent(samples, now, value) {
  samples.push([now, value]);
  while (samples[0][0] < now - DAILY_RECENT) samples.shift();
  const span = now - samples[0][0];
  const sum = samples.reduce((all, [t, v], i) => i ? all + (v + samples[i - 1][1]) / 2 * (t - samples[i - 1][0]) : 0, 0);
  return span > 0 ? sum / span : value;
}

// How a battery's charge level moves at `watts` (+ gives out), in % an hour, or null where nothing tells. A level
// falls faster than the power alone explains: the inverter takes its share too, idle ones as well. What that comes to
// is in the history (`power` and `levels`, five minutes apart), from when the battery did the same as now.
export function dailyDrain(power, levels, watts, kwh) {
  const does = v => Math.abs(v) < 25 ? 0 : Math.sign(v), now = does(watts), by = new Map(power);
  let hours = 0, energy = 0, drop = 0;
  levels.forEach(([t, level], i) => {
    const next = levels[i + 1], a = by.get(t), b = by.get(next?.[0]);
    if (!next || next[0] - t !== POPUP_BUCKET_S || !Number.isFinite(a) || !Number.isFinite(b) || does(a) !== now || does(b) !== now) return;
    hours += POPUP_BUCKET_S / 3600;
    energy += (a + b) / 2 * POPUP_BUCKET_S / 3600;
    drop += level - next[1];
  });
  const whole = kwh > 0 ? kwh * 10 : null;  // Wh in one per cent
  const seen = now && drop * now >= 2 ? energy / drop : null;  // and what one took, all in all
  if (whole && now >= 0) {
    const lost = hours >= 1 ? dailyClamp((drop * whole - energy) / hours, 0, 150 + Math.abs(energy / hours) / 4) : 0;
    return -Math.max(0, watts + lost) / whole;
  }
  if (!now) return 0;
  const each = whole && seen ? dailyClamp(seen, whole * .9, whole * 1.5) : seen || whole;
  return each ? -watts / each : null;
}

// What a charge level usually does at each time of the day: its change over every five minutes from midnight, the mean
// of the days whose midnights are `starts`. Null where there is no history of it.
const DAILY_WEEK = 7;
export function dailyUsual(levels, starts) {
  const at = new Map(levels), slots = 86400 / POPUP_BUCKET_S;
  let any = false;
  const usual = Array.from({ length: slots }, (_, i) => {
    const moves = starts.map(t => at.get(t + (i + 1) * POPUP_BUCKET_S) - at.get(t + i * POPUP_BUCKET_S))
      .filter(v => Math.abs(v) < 10);  // more than that is a BMS correcting itself
    any ||= moves.length > 0;
    return moves.length ? moves.reduce((a, b) => a + b, 0) / moves.length : 0;
  });
  return any ? usual : null;
}

// When the cheap hours that `now` is in are over, by the day's import rates [from, to, price]; null outside them.
export function dailyCheapUntil(rows, now) {
  const prices = (rows || []).map(r => r[2]), low = Math.min(...prices);
  let i = (rows || []).findIndex(([a, b, price]) => now >= a && now < b && price === low);
  if (i < 0 || Math.max(...prices) === low) return null;
  while (rows[i + 1]?.[0] === rows[i][1] && rows[i + 1][2] === low) i++;
  return rows[i][1];
}

// The charge level from now to the day's end. It sets off at `rate` (% an hour) and within an hour or so turns into what
// is `usual` at that time. Charging in the cheap hours goes on until they are over, or until the battery is full, and
// says nothing about the time after them. The line ends where the battery stays empty.
export function dailyAhead({ now, level, rate, start, end, usual = null, until = null }) {
  const points = [[now, level]];
  for (let t = now, v = level; t < end;) {
    const slot = Math.floor((t - start) / POPUP_BUCKET_S), next = Math.min(end, start + (slot + 1) * POPUP_BUCKET_S);
    const own = until && t >= until ? 0 : !usual || (until && rate > 0) ? 1 : Math.exp((now - t) / 3600);
    const often = (usual?.[slot] || 0) * 3600 / POPUP_BUCKET_S;
    v = dailyClamp(v + (own * rate + (1 - own) * often) * (next - t) / 3600, 0, 100);
    points.push([t = next, v]);
  }
  while (points.length > 2 && !points.at(-1)[1] && !points.at(-2)[1]) points.pop();
  return points;
}

// A line's value at `ts`, between the two points beside it; null past its ends.
export function dailyBetween(points, ts) {
  const i = (points || []).findIndex(p => p[0] >= ts);
  if (i < 0 || (!i && points[0][0] > ts)) return null;
  if (!i) return points[0][1];
  const [[a, v], [b, w]] = [points[i - 1], points[i]];
  return v + (w - v) * (ts - a) / (b - a);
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
    const details = points.length ? [say("Low|level") + " " + level(Math.min(...points.map(p => p[1]))), say("High|level") + " " + level(Math.max(...points.map(p => p[1])))] : [];
    return [level(value), level(value), details];
  }
  if (!points.length) return ["–", Number.isFinite(live) ? dailyWatts(live) : "–", [say("No history")]];
  if (dailySigned(kind)) {
    const up = say(dailyMoved[kind][0]), down = sayInline(dailyMoved[kind][1]), [incoming, outgoing] = kind === "battery" ? [neg, pos] : [pos, neg];
    const totals = `<span class="pair" aria-label="${up} ${dailyKwh(pos)}, ${down} ${dailyKwh(neg)}"><span class="in">↓${decimals(incoming, 1)}</span><span class="out">↑${decimals(outgoing, 1)}</span><small>kWh</small></span>`;
    // A day gone by has only its totals: what flowed at its last minute says nothing.
    if (!Number.isFinite(live)) return [totals, dailyKwh(pos), [up, dailyKwh(neg) + " " + down]];
    return [kind === "grid" ? totals : dailyReading(kind, value), dailyWatts(value),
      [dailyDirection(kind, value), "↓ " + dailyKwh(incoming), "↑ " + dailyKwh(outgoing)]];
  }
  return [dailyKwh(pos), dailyKwh(pos), kind === "solar" && Number.isFinite(forecast.kwh)
    ? [say("Forecast"), dailyKwh(forecast.kwh)] : [say("Peak"), dailyWatts(peak)]];
}

// The price lines' own scale: nothing at the bottom (or the lowest price, once that is negative), and over the dearest
// hour the share of the height that the words at the top need.
export function dailyPriceScale({ buy = [], sell = [] } = {}, words = 1 / 6) {
  const values = [...buy, ...sell].map(r => r[2]), low = Math.min(0, ...values) * 1.1;
  const top = (Math.max(0, ...values) - low * words) / (1 - words);
  return v => top > low ? Math.round(1000 * (top - v) / (top - low)) / 10 : 100;
}
const dailyPriceAt = (rows, ts) => rows?.find(r => ts >= r[0] && ts < r[1])?.[2];

// Hourly values within the day drawn: cut at its midnights (the weather's day is the home's, which a page read in another
// time zone draws shifted), and the last hour's value held to its end.
export function dailyWithin(points, start, end) {
  const rows = points.filter(([, v]) => Number.isFinite(v)), out = [];
  const at = (a, b, t) => [t, a[1] + (b[1] - a[1]) * (t - a[0]) / (b[0] - a[0])];
  rows.forEach((p, i) => {
    const next = rows[i + 1];
    if (p[0] >= start && p[0] <= end) out.push(p);
    for (const edge of [start, end]) if (next && p[0] < edge && next[0] > edge) out.push(at(p, next, edge));
  });
  const last = out.at(-1);
  if (last && last[0] < end && end - last[0] <= 3600) out.push([end, last[1]]);
  return out;
}

// Geometry lives in a fixed coordinate space. Resizing rows only changes the matrix it is drawn with
// (pose), never the paths, the cursor, the pulse phase, or the DOM under a captured pointer.
function dailyPlot(row, page, index) {
  const { spec, points, live, plot } = row;
  const { kind } = spec, { start, end, forecast, future } = page;
  const signed = dailySigned(kind), solar = kind === "solar", soc = kind === "soc";
  const expected = solar ? forecast.pts : [];
  const samples = points.slice();
  if (Number.isFinite(live)) samples.push([page.now, live]);
  const values = [...samples, ...expected].map(p => p[1]);
  const { lo, hi } = soc ? { lo: 0, hi: 100 } : dailyScale(values, signed);
  const x = t => Math.round((t - start) / (end - start) * 10000) / 10;
  const y = v => Math.round(1000 * dailyClamp((hi - v) / (hi - lo), 0, 1)) / 10;
  const zero = y(0), id = "day-" + start + "-" + index;
  row.y = y;
  const neg = kind === "grid" || kind === "ev" ? "var(--green)" : "var(--tone)";
  row.negative = neg;
  const split = zero + "%";
  const grad = (name, stops) => `<linearGradient id="${id}${name}" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="0" y2="100">${stops.map(([at, ink, o]) => `<stop offset="${at}" stop-color="${ink}" stop-opacity="${o}"/>`).join("")}</linearGradient>`;
  const tone = "var(--tone)";
  const wash = "var(--wash,var(--tone))", under = neg === tone ? wash : neg;  // the fill keeps the part's own colour
  const defs = grad("fill", [[0, wash, .38], [split, wash, .03], [split, under, .03], [1, under, .38]]) +
    grad("line", [[split, tone, 1], [split, neg, 1]]);
  const tenths = v => String(Math.round(v * 10) / 10);
  let trace = "", area = "", run = [], last, lastV;
  for (const [t, raw] of samples) {
    const v = !soc && Math.abs(raw) < 25 ? 0 : raw;
    const xy = x(t) + " " + y(v), gap = last == null || t - last > POPUP_BUCKET_S * 1.5;
    if (gap) { area += filledPath(run, zero, tenths); run = []; }
    run.push([x(t), y(v)]);
    trace += (gap || (!soc && !v && !lastV) ? "M" : "L") + xy;
    last = t; lastV = v;
  }
  area += filledPath(run, zero, tenths);
  const curve = smoothPath(expected.map(([t, v]) => [x(t), y(v)]));
  row.ahead = Number.isFinite(row.rate) && Number.isFinite(live) ?
    dailyAhead({ now: page.now, level: live, rate: row.rate, start, end, usual: row.usual, until: row.until }) : null;
  const ahead = row.ahead ? "M" + row.ahead.map(([t, v]) => x(t) + " " + y(v)).join("L") : "";
  const clouds = solar ? smoothPath(dailyWithin(forecast.sky, start, end).map(([t, c]) => [x(t), 100 - c])) : "";
  // What a kWh costs and earns, hour by hour, over the grid's own trace.
  const prices = kind === "grid" ? row.prices : null, priceY = row.priceY = prices && dailyPriceScale(prices, row.words);
  const steps = (rows = []) => rows.map(([a, b, v], i) => (i && rows[i - 1][1] === a ? "V" : "M" + x(a) + " ") + priceY(v) + "H" + x(b)).join("");
  const tariff = prices ? [["buy", "var(--quiet)"], ["sell", "var(--green)"]].filter(([side]) => prices[side]?.length) : [];
  const [upper, lower] = (dailySides[kind] || ["", ""]).map(s => s && `<i>${say(s)}</i>`);
  const up = `--up:${zero / 100 || 1}`;
  const keys = (curve || ahead ? `<i class="key${ahead ? " level" : ""}">${say("Forecast")}</i>` : "") + (clouds ? `<i class="key clouds">${say("Cloud cover")}</i>` : "") +
    tariff.map(([side], i) => `<i class="key ${side}"><span>${say(side === "buy" ? "Import rate" : "Export rate")}</span><span class="short">${i < tariff.length - 1 ? "" : say("Rate")}</span></i>`).join("");
  let hours = "", quarters = "";
  for (let t = start + 3600; t < end; t += 3600) {
    const tick = "M" + x(t) + " " + zero + "h.01";  // a dot: the round ends of next to nothing
    if (new Date(t * 1000).getHours() % 6) hours += tick; else quarters += tick;
  }
  // Keep the marker attached so frequent live updates never restart its animation.
  if (!row.graph) {
    row.graph = document.createElement("span");
    plot.append(row.graph, ...row.tags || [], row.dot);
  }
  row.graph.innerHTML = `<svg class="trace" aria-hidden="true"><defs>${defs}</defs><g class="space">
      <path class="zero" d="M0 ${zero}H1000"/><path class="hours" d="${hours}"/><path class="quarters" d="${quarters}"/>
      <g class="extra"><path d="M0 0H1000${signed ? "M0 100H1000" : "M0 50H1000"}" stroke="var(--soft)"/>
        ${clouds ? `<path d="${clouds}" stroke="currentColor" opacity=".32"/>` : ""}</g>
      ${area ? `<path d="${area}" fill="url(#${id}fill)"/>` : ""}
      ${curve ? `<path d="${curve}" stroke="var(--forecast)" stroke-width="1.6" stroke-dasharray="4 3" opacity=".86"/>` : ""}
      ${ahead ? `<path class="ahead" d="${ahead}" stroke="${tone}" stroke-width="1.6" stroke-dasharray="4 3" opacity=".86"/>` : ""}
      ${tariff.length ? `<g class="extra">${tariff.map(([side, ink]) => `<path d="${steps(prices[side])}" stroke="${ink}" stroke-width="1.6" stroke-dasharray="4 3" stroke-opacity=".9" style="stroke-linecap:butt"/>`).join("")}</g>` : ""}
      ${trace ? `<path d="${trace}" stroke="url(#${id}line)" stroke-width="1.45"/>` : ""}
    </g></svg>
    <span class="limit high" style="${up}">${hi ? upper : ""}<b>${soc ? "100%" : hi ? dailyWatts(hi) : "0"}</b></span>
    <span class="limit low" style="--down:${1 - zero / 100 || 1}">${lo ? lower : ""}<b>${soc ? "0%" : lo ? dailyWatts(lo) : "0"}</b></span>
    ${keys ? `<span class="limit high keys${tariff.length ? " tariff" : ""}" style="${up}">${keys}</span>` : ""}`;
  row.space = row.graph.querySelector(".space");
}

export class DailyTimeline {
  constructor(host, load) {
    this.host = host;
    this.load = load;
    this.root = host.shadowRoot || host.attachShadow({ mode: "open" });
    this.root.innerHTML = `<style>${DAILY_CSS}</style><section class="daily">
      <header><button type="button" class="step"></button>
        <button type="button" class="day" aria-haspopup="dialog" aria-expanded="false"><strong aria-live="polite"></strong><time></time></button>
        <button type="button" class="step"></button></header>
      <div class="calendar" role="dialog" hidden></div>
      <div class="pages"></div></section>`;
    this.pages = this.root.querySelector(".pages");
    this.head = this.root.querySelector("header");
    this.cache = new Map();
    this.costs = new Map();  // each day's prices
    this.recent = new Map();  // each battery's power in the last half a minute
    this.week = { at: 0 };  // what the batteries usually do
    this.offset = 0;
    this.today = popToday();
    [this.prev, this.day, this.next] = this.head.children;
    this.prev.onclick = () => this.change(-1);
    this.next.onclick = () => this.change(1);
    this.calendar = this.root.querySelector(".calendar");
    this.day.onclick = () => this.pick(this.calendar.hidden);
    this.bindCalendar();
    this.bind();
    this.observer = new ResizeObserver(() => this.layout(this.page));
    this.observer.observe(this.pages);
    this.visibility = new IntersectionObserver((records) => {
      this.visible = onScreen(records);
      if (this.visible) this.refresh();
    });
    this.visibility.observe(host);
  }

  destroy() {
    this.destroyed = true;
    this.cancel();
    this.pick(false);
    this.visibility.disconnect();
    this.observer.disconnect();
    this.cache.clear();
    this.costs.clear();
    this.root.replaceChildren();
  }

  // Parts arrive in display order. A charge level follows its own power trace.
  // `behind` gives the colour [r, g, b] behind a box of the window, or null where it is not known (view.behind).
  // `capacity`: what a battery holds in kWh, where it is known, for the forecast of its charge level.
  // `prices` reads a day's prices for the grid's chart: createPrices() in prices.js, or null.
  update(parts, weather, { light = false, hour12 = null, prices = null, locale = theLocale(), behind = null } = {}) {
    this.speak(locale);
    this.behind = behind;
    hour12 ??= locale.hour12;
    if (prices !== this.prices) {
      this.prices = prices;
      this.costs.clear();
    }
    const rows = [], live = {}, pace = {}, now = Date.now() / 1000;
    for (const { id, kind, name, color, entity, plus, minus, invert, power, soc, level, capacity, derived, forecast } of parts) {
      if (entity || plus || minus || derived || forecast) {
        rows.push({ id, kind, name, color, entity, plus, minus, invert, derived });
        live[id] = power;
      }
      if (soc) {
        const key = id + "-soc";
        rows.push({ id: key, kind: "soc", name: entity || plus || minus ? "" : name, title: say("{name} charge level", { name }), color, entity: soc, battery: kind === "battery" });
        live[key] = level;
        if (kind === "battery" && Number.isFinite(power)) {
          if (!this.recent.has(id)) this.recent.set(id, []);
          pace[key] = { id, capacity, watts: dailyRecent(this.recent.get(id), now, power) };
        }
      }
    }
    const home = rows.find(r => r.derived);
    if (home) live[home.id] ??= dailyHome(rows.filter(r => r.kind !== "soc" && r !== home), id => live[id]);
    this.host.classList.toggle("light", light);
    this.live = live;
    this.pace = pace;
    this.weather = weather;
    const key = JSON.stringify([rows, hour12, locale.key]);
    if (key !== this.key || this.today !== popToday()) {
      this.cancel();
      this.key = key;
      this.hour12 = hour12;
      this.rows = rows;
      this.today = popToday();
      this.cache.clear();
      this.week = { at: 0 };
      this.offset = 0;
      this.page = null;
      if (!rows.some(r => r.id === this.active)) this.active = null;
    }
    this.refresh();
  }

  // Everything the charts write is in the language of the card they belong to.
  speak(locale = this.locale) {
    useLocale(locale);
    if (this.locale === locale) return;
    this.locale = locale;
    this.headingPage = null;
    this.root.querySelector(".daily").setAttribute("aria-label", say("Daily energy history"));
    this.prev.setAttribute("aria-label", say("Previous day"));
    this.calendar.setAttribute("aria-label", say("Choose a day"));
    this.pick(false);
  }

  refresh() {
    if (!this.visible || !this.rows || this.destroyed || document.hidden || this.drag || this.moving || this.page?.frame) return;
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
    this.price(this.page);
    this.paint(this.page);
    // Yesterday tells the charge levels' forecast how fast they move. It waits for today's charts.
    if (!this.offset && this.cache.get(this.page.start)?.until && this.rows.some(r => r.battery)) {
      this.request(this.span(-1));
      this.habits();
    }
    if (this.offset < 0 && this.can(this.offset - 1)) {  // ready for the next step back
      this.request(this.span(this.offset - 1));
      this.price(this.span(this.offset - 1));
    }
  }

  span(offset) {
    return { offset, future: offset === 1, start: popAddDays(this.today, offset) / 1000, end: popAddDays(this.today, offset + 1) / 1000 };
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
      if (this.cache.get(start) !== entry || this.drag || this.moving || this.page?.frame) return;
      if (this.page?.start === start) this.paint(this.page);
    });
  }

  // The charge levels of the last week, once a day.
  habits() {
    const { week } = this, rows = this.rows.filter(r => r.battery);
    if (week.pending || week.usual || Date.now() - week.at < 60000) return;
    const starts = Array.from({ length: DAILY_WEEK }, (_, i) => popAddDays(this.today, i - DAILY_WEEK) / 1000);
    week.pending = true;
    Promise.resolve().then(() => this.load(rows, starts[0], this.today / 1000)).then(series => {
      week.usual = Object.fromEntries(rows.map(r => [r.id, dailyUsual(series[r.id] || [], starts)]));
    }).catch(() => {}).finally(() => {
      week.pending = false;
      week.at = Date.now();
      if (this.week !== week || this.destroyed || this.drag || this.moving || this.page?.frame) return;
      if (this.page && !this.page.offset) this.paint(this.page);
    });
  }

  // The day's prices. A day is asked for once, unless some of it was still missing.
  price(page) {
    if (page.future || !this.prices || !this.rows.some(r => r.kind === "grid")) return;
    const { start, end, offset } = page, now = Date.now();
    const entry = this.costs.get(start) || { at: 0 };
    this.costs.set(start, entry);
    const whole = entry.data && !entry.data.missing && ["buy", "sell"].every(side => !entry.data[side].length || entry.data[side].at(-1)[1] >= end) && entry.data.buy.length + entry.data.sell.length;
    if (entry.pending || whole || (entry.at && now - entry.at < (entry.error ? 60000 : offset ? 3600000 : 300000))) return;
    entry.pending = true;
    Promise.resolve().then(() => this.prices(start, end)).then(data => {
      entry.data = data;
      entry.error = !!data.missing;
    }).catch(() => { entry.error = true; }).finally(() => {
      entry.pending = false;
      entry.at = Date.now();
      if (this.costs.get(start) !== entry || this.drag || this.moving || this.page?.frame) return;
      if (this.page?.start === start) this.paint(this.page);
    });
  }

  heading(page = this.page) {
    this.speak();
    if (this.headingPage === page && this.headingAhead === this.ahead) return;
    this.headingPage = page;
    this.headingAhead = this.ahead;
    const { offset } = page, d = new Date(page.start * 1000);
    const date = dayText(d, { weekday: "short", day: "numeric", month: "short",
      year: d.getFullYear() === new Date(this.today).getFullYear() ? undefined : "numeric" });
    const near = offset < -1 ? "" : say(["Yesterday", "Today", "Tomorrow"][offset + 1]), title = near || headline(date);
    const [strong, time] = this.day.children;
    if (strong.textContent !== title) strong.textContent = title;
    time.textContent = near ? date : "";
    time.hidden = !near;
    this.day.setAttribute("aria-label", (near ? near + ", " : "") + date + ". " + say("Choose a day"));
    this.prev.disabled = !this.can(offset - 1);
    this.next.disabled = !this.can(offset + 1);
    this.next.setAttribute("aria-label", say(offset < -1 ? "Next day" : offset < 0 ? "Today" : "Tomorrow’s solar forecast"));
  }

  build(offset) {
    this.speak();
    const { start, end, future } = this.span(offset), el = document.createElement("div");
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
    const inner = `<div class="stack"><div class="guides"><div class="slip">${guides}<b class="cursor"></b></div></div></div>`;
    el.innerHTML = (future ? '<div class="topline"></div>' + inner : '<div class="viewport">' + inner + '</div>') +
      `<div class="axis"><div class="slip">${labels}<b></b></div></div>` + (future ? '<div class="weather"></div>' : "");
    page.stack = el.querySelector(".stack");
    page.axis = el.querySelector(".axis");
    page.em = 12;
    page.cursor = el.querySelector(".cursor");
    page.viewport = el.querySelector(".viewport");
    if (page.viewport) page.viewport.onscroll = () => { this.fade(page); if (!page.frame) this.shade(page); };
    page.rows = (future ? this.rows.filter(r => r.kind === "solar") : this.rows).map(spec => {
      const btn = document.createElement(future ? "div" : "button");
      btn.className = future ? "plot" : "row " + spec.kind + (dailySigned(spec.kind) ? " signed" : "") + (spec.name ? "" : " bare");
      btn.dataset.id = spec.id;
      btn.style.setProperty("--tone", spec.color);
      page.stack.append(btn);
      const dot = document.createElement("i");
      dot.className = "dot";
      const motion = { h: dailyRest(), o: dailyRest(), t: dailyRest() };
      if (future) return { btn, spec, plot: btn, dot, motion };
      btn.type = "button";
      btn.innerHTML = `<span class="caption"><span class="name">${popEsc(spec.name)}</span><span class="summary"></span>
        <span class="value"></span><span class="focus"><b></b><span class="detail"></span></span></span><span class="plot"><span class="slip"></span></span>`;
      btn.onclick = e => { if (e.detail === 0) this.focus(spec.id); };
      const tags = spec.kind === "grid" ? ["buy", "sell"].map(side => {
        const tag = document.createElement("i");
        tag.className = "price " + side;
        return tag;
      }) : [];
      return { btn, spec, dot, tags, motion, plot: btn.lastElementChild.firstElementChild, summary: btn.querySelector(".summary"),
        value: btn.querySelector(".value"), big: btn.querySelector("b"), detail: btn.querySelector(".detail") };
    });
    page.slips = [...el.querySelectorAll(".slip")];
    if (!page.rows.length) page.stack.innerHTML = `<div class="empty">${say("No energy sensors configured")}</div>`;
    this.pages.append(el);
    this.layout(page);
    if (page.viewport && this.page?.viewport) page.viewport.scrollTop = this.page.viewport.scrollTop;
    this.request(page);
    this.price(page);
    this.paint(page);
    return page;
  }

  // The height for the rows, in whole pixels that fit: rounded up, it would leave a pixel to scroll.
  room({ el, axis }) {
    const height = e => parseFloat(getComputedStyle(e).height) || 0;
    return Math.floor(height(el) - height(axis) + .01);
  }

  layout(page, animate = false) {
    if (!page?.rows.length || !page.el.clientWidth) return;
    const { rows, viewport, stack, axis } = page;
    page.scroll = null;
    page.em = parseFloat(getComputedStyle(axis).fontSize) || 12;
    if (page.future) {
      rows[0].motion.h.to = stack.clientHeight;
      rows[0].motion.o.to = 1;
    } else {
      const sum = list => list.reduce((a, b) => a + b, 0);
      const available = this.room(page);
      const selected = rows.findIndex(r => r.spec.id === this.active);
      const heights = dailyHeights(rows.map(r => r.spec.kind), available, matchMedia("(pointer:coarse)").matches, selected);
      const total = sum(heights);
      viewport.style.height = Math.min(total, available) + "px";
      stack.style.height = total + "px";
      if (selected >= 0) stack.style.setProperty("--shrink", Number(rows.some((r, i) => r.spec.kind === "grid" && heights[i] < 48)));
      rows.forEach((row, i) => {
        if (row.spec.kind !== "grid") return;
        // How much of the enlarged chart its key takes (.limit): the price lines stay below it.
        const height = dailyHeights(rows.map(r => r.spec.kind), available, matchMedia("(pointer:coarse)").matches, i)[i] - 20;
        const words = Math.round(100 * dailyClamp((1.21 * page.em + 5) / height, 1 / 6, .4)) / 100;
        if (row.words === words) return;
        row.words = words;
        if (page.painted && row.prices) dailyPlot(row, page, i);
      });
      for (const [i, { btn, motion }] of rows.entries()) {
        const open = i === selected, tight = !open && selected >= 0;
        motion.h.to = heights[i];
        motion.o.to = Number(open);
        motion.t.to = Number(tight);
        btn.classList.toggle("open", open);
        btn.classList.toggle("tight", tight);
        btn.setAttribute("aria-expanded", String(open));
      }
      axis.style.marginRight = viewport.offsetWidth - viewport.clientWidth + "px";
      if (selected >= 0 && available < total) {
        const top = sum(heights.slice(0, selected)), high = top - 17, low = top + heights[selected] + 17 - available;
        const x = viewport.scrollTop;
        page.scroll = { x, v: 0, to: dailyClamp(dailyClamp(x, Math.min(low, high), high), 0, total - available) };
      }
    }
    page.width = rows[0].plot.clientWidth;
    this.shade(page);
    if (page.painted) this.indicate(page, this.inspect);
    if (animate && !dailyReduced()) return this.animate(page);
    cancelAnimationFrame(page.frame);
    page.frame = 0;
    this.rest(page);
  }

  // Every piece in the ink that reads on what is behind it: the header, each row where it comes to rest, the hours.
  // Again whenever that changes (the caller: the sky's light, the page scrolled).
  shade(page = this.page) {
    if (!page?.el.isConnected) return;
    const { left, right } = this.host.getBoundingClientRect();
    const on = (top, bottom) => bottom > top && this.behind?.({ left, right, top, bottom }) || null;
    const box = el => { const { top, bottom } = el.getBoundingClientRect(); return on(top, bottom); };
    if (page === this.page || !this.page) this.tint(this.head, box(this.head));
    this.tint(page.axis, box(page.axis));
    for (const el of page.el.querySelectorAll(".topline,.weather")) this.tint(el, box(el));
    let { top, height } = page.stack.getBoundingClientRect(), at = 0;
    const total = page.rows.reduce((sum, { motion }) => sum + motion.h.to, 0) || height, bands = [];
    for (const { btn, spec, motion } of page.rows) {
      const h = motion.h.to, behind = on(top + at, top + at + h), inks = this.tint(btn, behind);
      btn.style.setProperty("--tone", inks ? inkOver(spec.color, behind, INK_LINE, inks.onDark) : spec.color);
      this.put(btn, "--word", inks && inkOver(spec.color, behind, INK_TEXT, inks.onDark));
      this.put(btn, "--wash", inks && spec.color);
      if (inks) bands.push(`${inks.ink} ${(100 * at / total).toFixed(1)}% ${(100 * (at + h) / total).toFixed(1)}%`);
      at += h;
    }
    this.put(page.stack, "--through", bands.length === page.rows.length && bands.length && `linear-gradient(${bands.join()})`);
  }

  put({ style }, name, value) {
    if (!value) style.removeProperty(name);
    else if (style.getPropertyValue(name) !== value) style.setProperty(name, value);
  }

  // The inks an element and what is in it take over `behind` (null: the theme's own).
  tint(el, behind) {
    const was = el.classList.contains("inked") ? el.classList.contains("on-dark") : null;
    const inks = behind && inkSet(behind, this.host.classList.contains("light"), was);
    el.classList.toggle("inked", !!inks);
    el.classList.toggle("on-dark", !!inks?.onDark);
    for (const name of ["ink", "quiet", "green", "forecast", "yellow"]) this.put(el, "--" + name, inks?.[name]);
    this.put(el, "--panel", inks && `rgb(${behind.map(Math.round).join(" ")})`);  // what a glow round words blends into
    this.put(el, "--rule", inks && (inks.onDark ? "rgba(226,234,248,.26)" : "#263b5945"));
    this.put(el, "--soft", inks && (inks.onDark ? "rgba(226,234,248,.13)" : "#263b591f"));
    return inks;
  }

  springs(page) {
    return page.rows.flatMap(({ motion }) => [motion.h, motion.o, motion.t]).concat(page.scroll || []);
  }

  rest(page) {
    for (const s of this.springs(page)) { s.x = s.to; s.v = 0; }
    page.el.classList.remove("motion");
    this.pose(page);
    if (page.scroll) this.shade(page);
    page.scroll = null;
    if (page.viewport) this.fade(page);
  }

  // One frame loop moves the rows, their text, the traces and the scroll together.
  animate(page) {
    page.el.classList.add("motion");
    if (page.frame) return;
    let last = 0;
    const step = now => {
      page.frame = 0;
      if (this.destroyed || !page.el.isConnected) return;
      const dt = last ? Math.min(.064, Math.max(0, now - last) / 1000) : 1 / 60;
      last = now;
      let busy = false;
      for (const s of this.springs(page)) {
        dailySpring(s, dt);
        const fine = Math.max(s.to, s.x) > 1.01 ? .15 : .003;
        if (Math.abs(s.x - s.to) > fine || Math.abs(s.v) > fine * 20) busy = true;
      }
      if (busy) {
        this.pose(page);
        page.frame = requestAnimationFrame(step);
      } else {
        this.rest(page);
        this.refresh();  // history may have arrived meanwhile
      }
    };
    page.frame = requestAnimationFrame(step);
  }

  pose(page) {
    let top = 0;
    for (const row of page.rows) {
      const { btn: { style }, motion } = row, h = motion.h.x, o = motion.o.x, t = motion.t.x;
      if (!page.future) {
        style.height = h.toFixed(2) + "px";
        style.transform = `translate3d(0,${top.toFixed(2)}px,0)`;
      }
      style.setProperty("--h", h.toFixed(2) + "px");
      style.setProperty("--o", o.toFixed(4));
      style.setProperty("--t", t.toFixed(4));
      this.scale(page, row);
      top += h;
    }
    if (page.scroll) page.viewport.scrollTop = page.scroll.x;
  }

  scale({ width, future }, row) {
    if (!width) return;
    const { h, o, t } = row.motion;  // room above and below the trace
    const pad = future ? 18 : (row.spec.kind === "soc" ? 6 : 7) - 2 * t.x + 3 * o.x, high = Math.max(1, h.x - 2 * pad) / 100;
    row.btn.style.setProperty("--p", pad.toFixed(2) + "px");
    row.space?.setAttribute("transform", `matrix(${width / 1000} 0 0 ${high} 0 ${pad})`);
    const put = (dot, [left, top]) => { dot.style.transform = `translate3d(${(left * width).toFixed(2)}px,${(pad + top * high).toFixed(2)}px,0)`; };
    if (row.mark) put(row.dot, row.mark);
    for (const tag of row.tags || []) if (tag.mark) put(tag, tag.mark);
  }

  fade({ viewport }) {
    const { scrollTop, scrollHeight, clientHeight } = viewport;
    viewport.classList.toggle("more", scrollHeight > clientHeight + 1);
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
    this.speak();
    if (this.destroyed || !page.el.isConnected) return;
    const { start, end, offset, future } = page;
    const entry = this.cache.get(start);
    page.now = Date.now() / 1000;
    const forecast = page.forecast = dailyForecast(this.weather, start, end);
    const forecastKey = JSON.stringify([forecast.pts, forecast.sky, forecast.kwh, forecast.text]);
    let changed = !page.painted || forecastKey !== page.forecastKey;
    if (future && page.forecastKey !== forecastKey) {
      const peak = forecast.pts.reduce((m, p) => p[1] > m[1] ? p : m, [start, 0]);
      page.el.querySelector(".topline").innerHTML = `<span>${say("Solar forecast")}<b></b></span><small>${say("{power} peak", { power: dailyWatts(peak[1]) })}<br>${fmtPopupClock(peak[0], this.hour12)}</small>`;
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
      const prices = spec.kind === "grid" && this.prices && this.costs.get(start)?.data || null;
      const rate = offset || !spec.battery ? null : this.rate(spec.id);
      const usual = rate === null ? null : this.week.usual?.[spec.id] || null;
      const until = rate === null ? null : dailyCheapUntil(this.costs.get(start)?.data?.buy, page.now);
      if (row.y && row.points === points && row.live === live && row.rate === rate && row.usual === usual && row.until === until && row.minute === minute && row.error === entry?.error && row.prices === prices &&
        (spec.kind !== "solar" || page.forecastKey === forecastKey)) continue;
      changed = true;
      row.error = entry?.error;
      row.live = live;
      row.rate = rate;
      row.usual = usual;
      row.until = until;
      row.minute = minute;
      row.points = points;
      row.prices = prices;
      dailyPlot(row, page, index);
      this.scale(page, row);
      if (future) continue;
      const [summary, value, details] = dailySummary(row, forecast, Math.min(end, page.now));
      row.summary.innerHTML = summary;
      row.reading = value;
      row.details = details;
      if (!row.points.length && entry?.error) row.details = [say("Unavailable")];
      else if (!row.points.length && !entry?.until) row.details = [say("Loading…")];
      const name = spec.title || spec.name;
      row.btn.setAttribute("aria-label", name + ", " + (row.summary.firstElementChild?.getAttribute("aria-label") || row.summary.textContent));
    }
    page.forecastKey = forecastKey;
    page.painted = true;
    if (changed || page.el.classList.contains("holding")) this.indicate(page, this.inspect);
  }

  // How today's charge level moves from here, by the battery's last half a minute, in tenths of a per cent an hour.
  rate(key) {
    const { id, capacity, watts } = this.pace[key] || {};
    if (!id) return null;
    const days = [-1, 0].map(offset => this.cache.get(this.span(offset).start)?.series || {});
    const rate = dailyDrain(days.flatMap(d => d[id] || []), days.flatMap(d => d[key] || []), watts, capacity);
    return rate === null ? null : Math.round(rate * 10) / 10;
  }

  indicate(page, at) {
    this.speak();
    const { axis, cursor, start, end, future, offset, forecast } = page;
    const held = at != null, show = held || offset === 0;
    const ts = held ? at : page.now, pos = dailyClamp((ts - start) / (end - start), 0, 1);
    const stamp = axis.querySelector("b"), w = Math.max(1, axis.clientWidth);
    page.el.classList.toggle("holding", held);
    stamp.hidden = cursor.hidden = !show;
    cursor.style.left = pos * 100 + "%";
    const half = text => (text.length * .56 + .2) * page.em / 2;  // half a label's width
    const text = held || w > 230 ? fmtPopupClock(ts, this.hour12) : say("Now"), width = half(text);
    const left = dailyClamp(pos * w, width, w - width);
    stamp.style.left = left + "px";
    stamp.textContent = text;
    const ticks = [...axis.querySelectorAll("span")], gap = page.em * .45;
    for (const [i, tick] of ticks.entries()) {
      const own = half(tick.textContent), x = dailyClamp(parseFloat(tick.style.left) / 100 * w, own, w - own);
      // a chart too narrow for 6 AM beside midnight goes without it
      tick.hidden = show && Math.abs(x - left) < width + own + gap || i % 2 === 1 && w / 4 < 2 * half(ticks[0].textContent) + own + gap;
    }
    for (const row of page.rows) {
      const { spec, dot, points } = row;
      let value = row.live;
      const coming = held && !offset && ts > page.now;  // only what is forecast has a reading there
      if (coming) value = spec.kind === "solar" ? dailyBetween(forecast.pts, ts) ?? dailyAt(forecast.pts, ts, 3600) : dailyBetween(row.ahead, ts);
      else if (held) {
        // Today's trace ends in the live reading: saved history is always some minutes behind it.
        const series = future ? forecast.pts : value === null ? points : [...points, [page.now, value]];
        value = dailyAt(series, ts, future ? 3600 : 300);
      }
      // Without a live reading the last saved one stands for now.
      if (value === null && !coming && !offset && points.length && ts >= points.at(-1)[0] && ts - points.at(-1)[0] < 600) value = points.at(-1)[1];
      const known = Number.isFinite(value);
      dot.hidden = !known || !show;
      if (!dot.hidden) {
        row.mark = [pos, row.y(value)];
        this.scale(page, row);
        dot.style.setProperty("--dot", value < 0 ? row.negative : coming && spec.kind === "solar" ? "var(--forecast)" : "var(--tone)");
      }
      if (future) {
        page.el.querySelector(".topline b").textContent = held ? (known ? dailyWatts(value) : "–") :
          Number.isFinite(forecast.kwh) ? dailyKwh(forecast.kwh) : forecast.text ? say(forecast.text) : "–";
        continue;
      }
      const text = dailyReading(spec.kind, value);
      if (spec.kind === "grid") row.btn.classList.toggle("exporting", (held ? value : row.live ?? points.at(-1)?.[1]) < 0);
      if (row.value.textContent !== text) row.value.textContent = text;
      const current = !held ? row.reading : known && dailySigned(spec.kind) ? dailyWatts(value) : text;
      if (row.big.textContent !== current) row.big.textContent = current;
      const details = coming ? known ? [say("Forecast")] : [] : held ? (dailySigned(spec.kind) && (known || !row.prices) ? [dailyDirection(spec.kind, value)] : []) : row.details;
      let markup = details.map(s => `<span>${popEsc(s)}</span>`).join("");
      for (const [i, side] of ["buy", "sell"].entries()) {
        const tag = row.tags[i], price = held && tag ? dailyPriceAt(row.prices?.[side], ts) : undefined;
        if (!tag) continue;
        tag.hidden = !Number.isFinite(price);
        if (tag.hidden) continue;
        tag.mark = [pos, row.priceY(price)];
        this.scale(page, row);
        markup += `<span class="${side}">${say(i ? "Export" : "Import")} ${popEsc(priceText(price, row.prices.currency))}</span>`;
      }
      if (row.detail.innerHTML !== markup) row.detail.innerHTML = markup;
    }
  }

  // Keep page navigation, vertical scroll and history inspection mutually exclusive.
  can(offset, solar = true) {
    return offset >= -DAILY_BACK && (offset <= 0 || (offset === 1 && solar && !!this.ahead));
  }

  preview(offset, solar) {
    if (this.adj?.offset === offset) return;
    this.adj?.el.remove();
    this.adj = this.can(offset, solar) ? this.build(offset) : null;
    if (!this.adj) return;
    this.adj.el.inert = true;
    this.adj.el.classList.toggle("under", !this.whole);
  }

  // The forecast page has no names beside its chart, so it slides as a whole, and so does the day it takes over from.
  get whole() { return !!(this.page.future || this.adj?.future); }

  // From one day to the next. The charts are a strip of days, with a little space between them.
  get pitch() { return this.whole ? this.pages.clientWidth : this.page.width + 28; }

  shift(dx) {
    this.dx = dx;
    this.place(this.page, dx);
    if (this.adj) this.place(this.adj, dx + Math.sign(this.adj.offset - this.offset) * this.pitch);
  }

  place(page, x) {
    const { whole } = this, at = x === null ? "" : `translate3d(${x}px,0,0)`;
    page.el.classList.toggle("sliding", !!at && !whole);
    page.el.style.transform = whole ? at : "";
    for (const slip of page.slips) slip.style.transform = whole ? "" : at;
  }

  change(dir) {
    this.done?.();  // tapping on through the days: finish the last slide at once
    this.go(this.offset + dir);
  }

  // Any day slides in from its own side, however far away it is.
  go(offset) {
    this.done?.();
    if (this.drag || !this.page || offset === this.offset || !this.can(offset)) return;
    this.inspect = null;
    this.preview(offset);
    this.shift(0);
    this.settle(true);
  }

  // `speed`: the finger's, in px/ms, when it threw the day.
  settle(commit, speed = 0) {
    const target = commit ? Math.sign(this.offset - this.adj.offset) * this.pitch : 0;
    // A thrown day keeps the finger's speed: the easing below starts at some 3.6 times its average.
    const duration = speed ? dailyClamp(3.6 * Math.abs(target - this.dx) / Math.abs(speed), 180, 340) : 300;
    const nodes = [this.page, this.adj].filter(Boolean).flatMap(p => this.whole ? p.el : p.slips);
    const from = nodes.map(el => el.style.transform || "none");
    this.shift(target);
    if (commit) this.heading(this.adj);
    const finish = this.done = () => {
      if (this.done !== finish) return;
      this.done = null;
      const moving = this.moving || [];
      this.moving = null;
      if (commit) {
        this.page.el.remove();
        this.page = this.adj;
        this.page.el.inert = false;
        this.offset = this.page.offset;
      } else this.adj?.el.remove();
      this.adj = null;
      this.page.el.classList.remove("under", "coming");
      this.place(this.page, null);
      for (const a of moving) a.cancel();
      this.refresh();
    };
    if (dailyReduced()) return finish();
    const timing = { duration, easing: "cubic-bezier(.22,.8,.24,1)" };
    this.moving = nodes.map((el, i) => el.animate([{ transform: from[i] }, { transform: el.style.transform }], timing));
    if (commit) {
      const readings = page => page.rows.filter(r => r.summary).flatMap(r => [r.summary, r.big.parentNode]);
      this.adj.el.classList.replace("under", "coming");
      if (!this.whole) this.moving.push(...readings(this.page).map(el => el.animate([{}, { opacity: 0 }], timing)),
        ...readings(this.adj).map(el => el.animate([{ opacity: 0 }, {}], timing)));
    }
    this.moving[0].finished.then(finish, () => {});
  }

  cancel() {
    this.done = null;
    for (const a of this.moving || []) a.cancel();
    this.moving = null;
    clearTimeout(this.drag?.timer);
    this.drag = null;
    this.inspect = null;
    this.adj?.el.remove();
    this.adj = null;
    if (this.page) this.place(this.page, null);
  }

  // The day button's calendar.
  pick(open) {
    if (this.calendar.hidden === !open) return;
    this.day.setAttribute("aria-expanded", String(open));
    if (open) {
      this.calendar.hidden = false;
      addEventListener("pointerdown", this.outside, true);
      this.month(new Date(this.page ? this.page.start * 1000 : this.today), this.offset);
      return;
    }
    removeEventListener("pointerdown", this.outside, true);
    if (this.calendar.contains(this.root.activeElement)) this.day.focus({ preventScroll: true });
    this.calendar.hidden = true;
    this.calendar.replaceChildren();
  }

  month(date, focus = null) {
    this.speak();
    const y = date.getFullYear(), m = date.getMonth(), first = new Date(y, m, 1), lead = (first.getDay() + 6) % 7;
    const offsetOf = ms => Math.round((ms - this.today) / 86400000);
    const text = (d, options) => popEsc(dayText(d, options));
    let cells = "";
    for (let i = 0; i < 7; i++) cells += `<span aria-hidden="true">${text(new Date(2024, 0, 1 + i), { weekday: "narrow" })}</span>`;
    for (let i = 1, count = new Date(y, m + 1, 0).getDate(); i <= count; i++) {
      const day = new Date(y, m, i), offset = offsetOf(day);
      cells += `<button type="button" data-offset="${offset}"${i === 1 ? ` style="grid-column:${lead + 1}"` : ""}
        aria-label="${text(day, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}"
        aria-pressed="${offset === this.offset}"${offset ? "" : ' aria-current="date"'}${this.can(offset) ? "" : " disabled"}>${i}</button>`;
    }
    const turn = (dir, name, edge) => `<button type="button" class="step" data-month="${dir}" aria-label="${name}"${this.can(offsetOf(edge)) ? "" : " disabled"}></button>`;
    this.shown = first;
    this.calendar.innerHTML = `<div class="months">${turn(-1, say("Previous month"), new Date(y, m, 0))}
      <b aria-live="polite">${headline(text(first, { month: "long", year: "numeric" }))}</b>${turn(1, say("Next month"), new Date(y, m + 1, 1))}</div>
      <div class="grid7">${cells}</div>` + (this.offset ? `<button type="button" class="back" data-offset="0">${say("Back to today")}</button>` : "");
    if (focus !== null) this.calendar.querySelector(`.grid7 [data-offset="${focus}"]`)?.focus({ preventScroll: true });
  }

  bindCalendar() {
    this.outside = e => {
      const path = e.composedPath();
      if (path.includes(this.calendar) || path.includes(this.day)) return;
      this.pick(false);
      if (path.includes(this.pages)) e.stopPropagation();  // that tap only closes the calendar
    };
    this.calendar.onclick = e => {
      const { month, offset } = e.target.closest("button")?.dataset || {};
      if (month) {
        this.month(new Date(this.shown.getFullYear(), this.shown.getMonth() + Number(month), 1));
        const same = this.calendar.querySelector(`[data-month="${month}"]`);
        (same.disabled ? this.calendar.querySelector("[data-month]:not(:disabled)") : same)?.focus({ preventScroll: true });
      } else if (offset) {
        this.pick(false);
        this.go(Number(offset));
      }
    };
    this.calendar.onkeydown = e => {
      const at = this.root.activeElement, step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
      if (e.key === "Escape") this.pick(false);
      else if (step && at?.closest(".grid7")) {
        const next = Number(at.dataset.offset) + step;
        if (this.can(next)) this.month(new Date(popAddDays(this.today, next)), next);
      } else return;
      e.preventDefault();
      e.stopPropagation();
    };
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
      const ahead = offset || this.page.forecast?.pts.length || this.page.rows.some(r => r.prices || r.ahead);  // known to the day's end
      const next = dailyClamp(t, start, ahead ? end - 300 : Date.now() / 1000);
      if (next === this.inspect) return;
      this.inspect = next;
      this.indicate(this.page, next);
    };
    pages.onpointerdown = e => {
      this.done?.();  // a touch while a day slides in: finish it at once
      if (this.page) this.page.scroll = null;
      if (!this.page || this.drag || e.button !== 0 || !e.isPrimary) return;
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
      this.preview(this.offset + (dx < 0 ? 1 : -1), p.solar);
      const w = this.pitch;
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
        const w = this.pitch, far = Math.abs(p.dx);
        const flick = far > Math.max(60, w * .16) && Math.abs(speed) > .75 && Math.sign(speed) === Math.sign(p.dx);
        this.settle(up && this.adj && (far > w * .4 || flick), flick ? speed : 0);
      } else {
        if (up && p.key) this.focus(p.key);
        this.refresh(); // history may have arrived between pointerdown and release
      }
    };
    pages.onpointerup = pages.onpointercancel = pages.onlostpointercapture = release;
    pages.addEventListener("wheel", () => { if (this.page) this.page.scroll = null; }, { passive: true });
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
