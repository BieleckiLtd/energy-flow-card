export { dashPattern } from "./pulse-painter.js";
import { compileProgram, fadeLevel, PULSE_BOX, PULSE_FADE, PULSE_SPEED, PulsePainter } from "./pulse-painter.js";
import { Blizzard, GlassFrost, WinterSnow } from "./winter.js";
import { CloudSky, GlassDrops, RainFall, SunGlare } from "./skies.js";
import { onScreen, windStorm } from "./gpu-layer.js";
import { createEnergyScene } from "./scene/scene.js";
import { packBody, packGlass } from "./pack-colours.js";
import { say, decimals, capitals, theLocale } from "./locale.js";
import { inkBehind, inkLuminance, inkOnDark } from "./ink.js";
// The picture of the house and what it does: readings in, moving pulses, labels, sky and weather out.
// One view per card. It owns the inlined SVG and updates it in place, so its animations run on between updates.

const FLOW_MIN = 50;  // watts: less than this reads as "0 kW" and draws no flow
// What solar goes to first (the batteries' charge, the export) shows a second source only when solar leaves it at least
// this many watts, or this share of it if that is more: less is the little an inverter keeps drawing, or meters that do
// not quite agree.
const SPARE_MIN = 100, SPARE_SHARE = .1;
const beyondSolar = (spare, total) => spare >= Math.max(SPARE_MIN, total * SPARE_SHARE);
const SHORTEST_CYCLE = 275;  // very short routes should not flash rapidly
const LANE_FADE = 700;  // ms: a lane going away has faded (.ef-line's .55 s slide and .4 s fade in the svg)
const LANE_GAP = 19;  // between neighbouring lanes on the wall, in the picture's own units
const MOON_RADIUS = 22;
const NO_SCENE = "This browser can't show the 3D scene";
const LOAD_LIMIT = 10000;  // ms: the 3D scene's readings show by then even if it has not drawn
const ARRANGE_EVERY = 100;  // ms: how often the labels over the 3D scene are rearranged while its camera moves
const HORIZON = -.27;  // the apparent centre is just below the horizon when the upper edge rises
const GRID_FLOWS = ["grid", "grid2", "grid3", "grid4"];
const EV_FLOWS = ["ev", "ev2", "ev3", "ev4"];
const B1_FLOWS = ["b1", "b1-2", "b1-3", "b1-4"], B2_FLOWS = ["b2", "b2-2", "b2-3", "b2-4"];
const HOT = 30;  // °C: above this the air shimmers
const FROST_START = 3;  // °C: frost begins to form here...
const FROST_FULL = -10;  // ...and is fully grown here; on the ground it starts at 0 °C
const GARAGE_MOVES = 1800;  // ms the shutter takes to roll up or down, with its delay
const EXTRA_ROW = 38;  // picture units between the rows of home's other loads (the list's line-height)
const EXTRA_ROWS = 5.5;  // rows in sight at most, up into the sky above home: the half row shows the list goes on
const EXTRA_BOTTOM = 252;  // where the list ends, just above the home label

// The weather the picture can draw, and how much of the sky (sun, moon, twilight) shows through each.
export const WEATHERS = ["clear", "partly", "cloudy", "fog", "drizzle", "rain", "heavy", "snow", "storm"];
const PICTURE_WEATHER = { clear: "clear", partly: "cloudy", cloudy: "cloudy", fog: "fog", drizzle: "drizzle", rain: "rain", heavy: "heavy", snow: "snow", storm: "storm" };
// Snow showers let some sky through, so a winter moon still shows.
const SKY_VISIBILITY = { clear: 1, partly: .62, cloudy: .12, snow: .5 };

// Where each lane into the house sits (LANE_GAP apart, 0 = in line with battery 1's pipe), given which sources feed
// the house; b2Alone: battery 2 busy and battery 1 not, so a lone line runs in line with battery 2's pipe. Lanes that
// do not run get the place they would take, for their fade. Five lanes do not fit (places -1 to 2): with both
// batteries feeding and one lane too many, the batteries share battery 1's line and the car takes battery 2's place.
export function housePlaces(fed, b2Alone) {
  const ORDER = ["solar", "b1", "b2", "grid", "ev"], SHARED = ["solar", "b1", "ev", "grid"];
  const plan = (share) => {
    const order = share ? SHARED : ORDER, list = order.filter((k) => fed[k]);
    const count = list.length;
    let anchor = 0, at = count <= 1 && b2Alone ? 1 : 0;  // the first lane, at the top place
    if (list.includes("b1")) [anchor, at] = [list.indexOf("b1"), 0];
    else if (list.includes("b2")) [anchor, at] = [list.indexOf("b2"), 1];
    const places = {};
    list.forEach((k, i) => { places[k] = at + i - anchor; });
    if (share) places.b2 = places.b1;
    return places;
  };
  let share = false, places = plan(false);
  const lowest = () => Math.max(0, ...Object.values(places));
  if (lowest() > 2 && fed.b1 && fed.b2) { share = true; places = plan(true); }
  const shift = Math.max(0, lowest() - 2);  // still too low: all up
  for (const k of Object.keys(places)) places[k] -= shift;
  // the rest, where they would come and go: solar on top, the batteries at their pipes, the grid and the car below
  const top = Math.min(0, ...Object.values(places)), bottom = Math.min(2, lowest() + 1);
  const idle = Object.keys(places).length ? null : (b2Alone ? 1 : 0);
  places.solar ??= Math.max(-1, top - 1);
  places.b1 ??= 0;
  places.b2 ??= 1;
  places.grid ??= idle ?? bottom;
  places.ev ??= idle ?? bottom;
  return { places, share };
}

// Who feeds what. The house is supplied first so readings that do not quite add up still show what powers it,
// taking discharging batteries and V2H first, then the grid, then solar. That leaves solar for export and charging:
// a battery or the car powers the house while solar exports to the street, joining it only with what solar clearly
// cannot give (beyondSolar); while the grid imports it powers the house and solar charges the batteries, the grid
// joining it the same way. Batteries charging together get the same mix. With no home reading, the house gets whatever
// is left over at the end.
export function allocateFlows({ solar = 0, b1 = 0, b2 = 0, grid = 0, ev = 0, home = null }, color = {
  solar: DEFAULTS.solar.color, grid: DEFAULTS.grid.color, b1: DEFAULTS.battery1.color, b2: DEFAULTS.battery2.color, ev: DEFAULTS.ev.color,
}) {
  const left = { solar, b1: Math.max(0, b1), b2: Math.max(0, b2), grid: Math.max(0, grid), ev: Math.max(0, -ev) };
  // Takes what `need` asks for from the sources in order: the colour of the one that gave most (`own`, the taker's
  // colour, when none could: readings that do not add up), and every source that gave at least FLOW_MIN, in order.
  const feed = (need, order, own) => {
    let most = null, best = 0;
    const from = [];
    for (const k of order) {
      const got = Math.min(need, left[k]);
      if (got <= 0) continue;
      left[k] -= got;
      need -= got;
      if (got > best) [most, best] = [k, got];
      if (got >= FLOW_MIN) from.push(k);
    }
    return { color: most ? color[most] : own, from, names: from.length || !most ? from : [most] };
  };
  const house = { solar: 0, b1: 0, b2: 0, ev: 0, grid: 0 };
  if (!missing(home)) {
    let need = Math.max(0, home);
    for (const k of ["b1", "b2", "ev", "grid", "solar"]) {
      const got = Math.min(need, left[k]);
      left[k] -= got;
      need -= got;
      house[k] = got;
    }
  }
  const before = { ...left };
  const out = Math.max(0, -grid), sunOut = Math.min(out, left.solar);
  const { color: toGrid, names } = feed(out,
    !sunOut || beyondSolar(out - sunOut, out) ? ["solar", "b2", "b1", "ev"] : ["solar"], color.grid);
  // Every source that sends at least FLOW_MIN out to the street gets its own grid lane (the biggest always does),
  // up to the four the grid pipe can carry.
  const exporters = grid < 0 ? ["solar", "b1", "b2", "ev"].filter((k) => before[k] - left[k] >= FLOW_MIN) : [];
  const charge = Math.max(0, -b1) + Math.max(0, -b2), others = Math.min(charge, left.solar + left.ev);
  const spare = Math.min(charge - others, left.grid);
  const gridToo = !others || beyondSolar(spare, charge);
  const packs = feed(charge, ["solar", "ev", ...(gridToo ? ["grid"] : []), "b1", "b2"], null);
  const [toB1, toB2] = [[b1, color.b1], [b2, color.b2]].map(([w, own]) =>
    (w < 0 ? { ...packs, color: packs.color ?? own } : { color: own, from: [], names: [] }));
  // The car, apart from the house: charging, it takes solar first, then the batteries, then the grid; giving power
  // out, its pulses are its own colour.
  const toEv = ev > 0 ? feed(ev, ["solar", "b1", "b2", "grid"], color.ev) : null;
  const used = missing(home) || home >= FLOW_MIN;
  const feeds = (k) => used && (missing(home) ? left[k] : house[k]) >= FLOW_MIN;
  const fed = Object.fromEntries(["solar", "b1", "b2", "grid", "ev"].map((k) => [k, feeds(k)]));
  // The sources on the grid's line out and on each battery's line in, by name, for the 3D scene
  const lineFrom = { b1: toB1.names, b2: toB2.names, grid: exporters.length ? exporters : names };
  return { fed, exporters, lineFrom, toGrid, toB1, toB2, toEv };
}

// What one battery charges another with, where several are drawn as one (packs.js: `between` is what they give and take
// at the same time): only what neither the sun, the grid nor the car can be charging them with, as above. 0 unless it
// is more than what they give or take together, which their label shows otherwise.
export function batteryToBattery({ power, between } = {}, { solar = 0, grid = 0, ev = 0 } = {}) {
  const both = between || 0, net = power || 0, charging = both + Math.max(0, -net);
  const passed = Math.min(both, charging - Math.max(0, solar) - Math.max(0, grid) - Math.max(0, -ev));
  return passed >= FLOW_MIN && passed > Math.abs(net) ? passed : 0;
}

// 6 December to 6 January
export function christmasSeason(time) {
  const day = new Date(time ?? Date.now()), md = (day.getMonth() + 1) * 100 + day.getDate();
  return md >= 1206 || md <= 106;
}

const festiveLights = sky => sky?.sun?.altitude < -3;

export const DEFAULTS = {
  solar: { show: true, name: "Solar", color: "#d6a62c" },
  home: { name: "Home" },
  ev: { name: "EV", color: "#9b7bea" },
  grid: { name: "Grid", color: "#cfd3d6" },
  // Leave the finishes unset so the SVG and the 3D scene keep their own theme defaults.
  battery1: { show: true, name: "Battery 1", color: "#4dbd80" },
  battery2: { show: true, name: "Battery 2", color: "#4aa5f2" },
  look: { glass: "#2d334d", roof: "#333333", wall: "#0a0a0a", window: "#d6d3ca", background: "#17181a" },
};
// Light mode: what replaces a default colour the owner left as it is. The house's own light colours are in the
// svg's .ef-light rule; these are the ones the card itself sets.
export const LIGHT = { grid: { color: "#8a9097" }, look: { background: "#e8e9eb" } };
// The colour a part is drawn in: the owner's, or in light mode the light one where theirs is the default.
export function themed(cfg, part, key) {
  const value = cfg[part]?.[key];
  return cfg.light && LIGHT[part]?.[key] && (!value || value.toLowerCase() === DEFAULTS[part][key]) ? LIGHT[part][key] : value;
}

const missing = (v) => v === null || v === undefined || Number.isNaN(v);
export const flow = (v) => (missing(v) || Math.abs(v) < FLOW_MIN ? 0 : v);
export const kw = (v) => (missing(v) ? "–" : Math.abs(v) < FLOW_MIN ? "0 kW" : `${decimals(Math.abs(v) / 1000, 1)} kW`);
const skyX = (progress) => 65 + progress * 1040;

function smoothstep(low, high, value) {
  const x = Math.max(0, Math.min(1, (value - low) / (high - low)));
  return x * x * (3 - 2 * x);
}

function linearLight(channel) {
  const srgb = channel / 255;
  return srgb <= .04045 ? srgb / 12.92 : ((srgb + .055) / 1.055) ** 2.4;
}

// Colours: "#rgb" / "#rrggbb" in, mixes out, so one chosen colour can drive a part's whole gradient.
function rgb(hex) {
  let h = String(hex).trim().replace(/^#/, "");
  if (h.length === 3) h = [...h].map((c) => c + c).join("");
  if (!/^[0-9a-f]{6}$/i.test(h)) return null;
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
}
function mix(hex, other, t) {
  const a = rgb(hex), b = rgb(other);
  if (!a || !b) return hex;
  return "#" + a.map((v, i) => Math.round(v + (b[i] - v) * t).toString(16).padStart(2, "0")).join("");
}
export const validColor = (hex) => !!rgb(hex);
// The colour of a battery's pulses in the 3D scene: the more colourful of its chosen body and glass, so a pack painted
// green sends green pulses. Grey, black or white names no colour; then (null) the battery's own colour stays.
function packPulse(pack) {
  const chroma = (c) => Math.max(...c) - Math.min(...c);
  return [pack.body, pack.face].map(rgb).filter((c) => c && chroma(c) >= 64)
    .sort((a, b) => chroma(b) - chroma(a))[0] || null;
}
// A battery's effective colour: an explicit flow colour if chosen, else a coloured finish's tint, else its default.
// Shared by its pulses, its SOC indicator bar and its charge/discharge arrow so all three always match.
export function batteryColor(cfg, n) {
  const pack = cfg[`battery${n}`] || {};
  const picked = String(pack.color ?? "").toLowerCase() !== DEFAULTS[`battery${n}`].color;
  const own = picked ? null : packPulse(pack);
  if (own) return "#" + own.map((c) => c.toString(16).padStart(2, "0")).join("");
  return themed(cfg, `battery${n}`, "color") || DEFAULTS[`battery${n}`].color;
}
// A light wall tinted by moonlight as the sky darkens (see .ef-light in the svg), where the browser has color-mix.
const DUSK = typeof CSS !== "undefined" && CSS.supports?.("color", "color-mix(in srgb, red, blue 10%)");
const dusk = (c) => (DUSK ? `color-mix(in srgb, ${c}, var(--ef-n-wall, #8e9cc4) calc(var(--ef-darkness, 0) * var(--ef-n-wall-p, 26%)))` : c);

// Every colour the picture takes from the config, as the SVG's custom properties. Only colours that differ from
// the drawing's own are set, so an untouched card looks exactly as drawn (in light mode, as the .ef-light rule has it).
export function colorVars(cfg) {
  const vars = {};
  const set = (part, key, fn) => {
    const value = cfg[part]?.[key];
    if (value && validColor(value) && value.toLowerCase() !== DEFAULTS[part][key]) Object.assign(vars, fn(value));
  };
  set("solar", "color", (c) => ({ "--ef-solar-color": c }));
  set("grid", "color", (c) => ({ "--ef-grid-color": c }));
  const light = !!cfg.light;
  set("ev", "color", (c) => ({ "--ef-ev-color": c, "--ef-ev-dir": mix(c, "#ffffff", .25) }));
  for (const n of [1, 2]) {
    const c = batteryColor(cfg, n);
    if (validColor(c)) {
      Object.assign(vars, {
        [`--ef-b${n}-color`]: c, [`--ef-b${n}-dir`]: c,
        [`--ef-b${n}-strip-1`]: c, [`--ef-b${n}-strip-2`]: c,
      });
    }
    set(`battery${n}`, "face", (c) => ({
      [`--ef-b${n}-face-1`]: c, [`--ef-b${n}-face-2`]: mix(c, "#000000", .14), [`--ef-b${n}-mirror`]: mix(c, "#808080", .1),
    }));
  }
  set("look", "glass", (c) => ({ "--ef-glass-1": c, "--ef-glass-2": mix(c, "#000000", .27), "--ef-glass-3": mix(c, "#000000", .52) }));
  set("look", "window", (c) => ({ "--ef-window-1": c, "--ef-window-2": mix(c, "#000000", .19), "--ef-window-mirror": mix(c, "#000000", .04) }));
  // In light mode the side walls are the wall's colour in shade, dimming after dark; dark, they take the roof's (as drawn).
  set("look", "wall", (c) => (light ? {
    "--ef-wall-1": dusk(c), "--ef-wall-2": dusk(mix(c, "#000000", .03)), "--ef-gable-1": dusk(mix(c, "#000000", .1)),
    "--ef-gable-2": dusk(mix(c, "#000000", .15)), "--ef-garage-wall": dusk(mix(c, "#000000", .11)), "--ef-jamb": dusk(mix(c, "#000000", .21)),
  } : { "--ef-wall-1": c, "--ef-wall-2": mix(c, "#ffffff", .02) }));
  set("look", "roof", (c) => (light ? {
    "--ef-roof-1": c, "--ef-roof-2": mix(c, "#000000", .14), "--ef-roof-3": mix(c, "#000000", .2),
    "--ef-roof-back-1": mix(c, "#ffffff", .03), "--ef-roof-back-2": mix(c, "#000000", .05),
    "--ef-roof-edge": mix(c, "#ffffff", .15), "--ef-roof-line": mix(c, "#000000", .12), "--ef-fascia": mix(c, "#ffffff", .18),
    "--ef-roof-ridge": mix(c, "#ffffff", .28),
  } : {
    "--ef-roof-1": c, "--ef-roof-2": mix(c, "#000000", .14), "--ef-roof-3": mix(c, "#000000", .2),
    "--ef-roof-back-1": mix(c, "#ffffff", .03), "--ef-roof-back-2": mix(c, "#000000", .05),
    "--ef-gable-1": mix(c, "#000000", .25), "--ef-gable-2": mix(c, "#000000", .45),
  }));
  return vars;
}

// Heat shimmer. The SVG displacement filter this replaces ran at about 1 fps on an iPhone: Safari computes SVG
// filters on the CPU, at full screen density, on every frame. Here the picture's still parts (.ef-bake) are
// rasterized onto a canvas behind it, and a fragment shader bends them through rising noise on the GPU. The picture
// hides its own copies of those parts (.ef-baked) only once the canvas shows them; everything that moves stays live
// on top. The snapshot is taken again when the still parts change (sky, sun, colours) and cross-faded in.
const SHIMMER_VERTEX = "attribute vec2 a;varying vec2 v;void main(){v=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}";
const SHIMMER_FRAGMENT = `precision highp float;
varying vec2 v;
uniform sampler2D u_a,u_b;
uniform float u_mix,u_t,u_scale;
uniform vec2 u_cableStart;
const vec2 SIZE=vec2(1170.,1408.);
vec2 hash(vec2 p){p=vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3)));return fract(sin(p)*43758.5453)*2.-1.;}
float noise(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*(3.-2.*f);
  return mix(mix(dot(hash(i),f),dot(hash(i+vec2(1.,0.)),f-vec2(1.,0.)),u.x),
             mix(dot(hash(i+vec2(0.,1.)),f-vec2(0.,1.)),dot(hash(i+vec2(1.,1.)),f-vec2(1.,1.)),u.x),u.y);}
float fbm(vec2 p){return noise(p)+.5*noise(p*2.+vec2(17.3,5.9));}
void main(){
  vec2 p=v*SIZE;
  float fade=1.-clamp((p.y-560.)/200.,0.,1.);  // only the sky and roofs shimmer: from the eaves down it fades out
  // The live cable meets the lower frame here. Keep the contact steady as the surrounding roof shimmers.
  fade*=smoothstep(20.,42.,distance(p,u_cableStart));
  vec2 d=vec2(0.);
  if(fade>0.){
    vec2 q=vec2(p.x*.011,(p.y+u_t*75.)*.042);  // stretched sideways, rising 75 units a second
    d=u_scale*.5*fade*vec2(fbm(q),fbm(q+vec2(31.7,11.1)));
  }
  vec2 uv=clamp((p+d)/SIZE,0.,1.);
  gl_FragColor=mix(texture2D(u_a,uv),texture2D(u_b,uv),u_mix);
}`;
const SHIMMER_FADE = 600;  // ms to cross-fade a new snapshot in
// A snapshot of the picture costs time (a hitch in every animation) and memory (a whole copy of the picture, which
// the browser keeps until it next collects garbage: issue #3). None is taken on a timer: only when what it shows
// has changed.
const TRANSIENT = new Set(["ef-paused", "ef-baked", "ef-still", "ef-restart", "ef-garage-moving", "ef-relabel", "ef-swap", "ef-gl-snow", "ef-gl-clouds", "ef-gl-rain"]);
const lookKey = (svg) => [...svg.classList].filter((c) => !TRANSIENT.has(c)).join(" ")
  + "|" + svg.getAttribute("data-weather") + "|" + svg.getAttribute("data-time");
// Classes that change only what is drawn live over the shimmer canvas (the garage and its shutter, the lights, the
// lanes, the labels, the Christmas lights) or how the pulses are drawn.
const LIVE_OVER_SHIMMER = new Set(["ef-garage-open", "ef-lights-off", "ef-ev-on", "ef-shared", "ef-gl", "ef-no-gl",
  "ef-xmas-off", "ef-xmas-lit"]);
// Still parts that are drawn live even so (see .ef-baked in the svg), and so are left out of the snapshot.
const LIVE_PARTS = "#ef-garage, #ef-shutter, .ef-open-jamb, .ef-window-wall-bounce";

class HeatShimmer {
  constructor(svg, view) {
    this.svg = svg;
    this.view = view;
    this.scale = 3;
    this.markup = null;
    this.busy = false;
    this.dirty = false;
    this.shown = false;
    this.raf = 0;
    this.fadeStart = -1;
    const canvas = this.canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    canvas.style.cssText = "position:absolute;pointer-events:none;visibility:hidden";  // laid out even while hidden
    const gl = this.gl = canvas.getContext("webgl", { alpha: false, antialias: false, depth: false, stencil: false });
    if (!gl || !this.build()) { this.failed = true; return; }
    canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); this.destroy(); });
    this.frame = (now) => {
      this.raf = 0;
      this.draw(now);
      if (this.running()) this.raf = requestAnimationFrame(this.frame);
    };
    this.resizer = typeof ResizeObserver === "function" ? new ResizeObserver(() => this.place()) : null;
  }

  build() {
    const gl = this.gl;
    const shader = (type, source) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, source);
      gl.compileShader(s);
      return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
    };
    const vs = shader(gl.VERTEX_SHADER, SHIMMER_VERTEX), fs = shader(gl.FRAGMENT_SHADER, SHIMMER_FRAGMENT);
    if (!vs || !fs) return false;
    const program = gl.createProgram();
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return false;
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(program, "a");
    gl.enableVertexAttribArray(a);
    gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    this.u = Object.fromEntries(["u_a", "u_b", "u_mix", "u_t", "u_scale"].map((n) => [n, gl.getUniformLocation(program, n)]));
    const cableStart = this.svg.getElementById("ef-route-solar-eave").getPointAtLength(0);
    gl.uniform2f(gl.getUniformLocation(program, "u_cableStart"), cableStart.x, cableStart.y);
    gl.uniform1i(this.u.u_a, 0);
    gl.uniform1i(this.u.u_b, 1);
    this.textures = [0, 1].map(() => {
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE);
      for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.LINEAR);
      return t;
    });
    return true;
  }

  // Shown above HOT; scale is how far the air bends the picture, in its own units.
  show(scale) {
    if (this.failed) return;
    this.scale = scale;
    if (!this.canvas.isConnected) {
      const host = this.svg.parentNode;
      positioned(host);
      positioned(this.svg);  // stays above the canvas
      host.insertBefore(this.canvas, this.svg);
      this.resizer?.observe(this.svg);
    }
    this.place();
    this.refresh();
  }

  hide() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.shown = false;
    this.markup = null;
    this.look = null;
    this.fadeStart = -1;
    this.svg.classList.remove("ef-baked");
    this.canvas.style.visibility = "hidden";
  }

  destroy() {
    if (this.dead) return;  // once: a lost context fires again on a renderer already gone
    this.dead = true;
    this.hide();
    this.failed = true;
    this.resizer?.disconnect();
    this.gl?.getExtension("WEBGL_lose_context")?.loseContext();
    this.canvas.remove();
  }

  running() {
    return this.shown && this.view.pulsesRun();
  }

  // Lines the canvas up with the picture's drawing area inside the svg box.
  place() {
    if (this.failed || !this.canvas.isConnected) return;
    const size = fitCanvas(this.canvas, this.svg, this.view.densityCap);
    if (!size) return;
    const { w, h } = size;
    if (w !== this.canvas.width || h !== this.canvas.height) {
      this.canvas.width = w;
      this.canvas.height = h;
      this.gl.viewport(0, 0, w, h);
      if (this.shown) { this.markup = null; this.refresh(); }
    }
  }

  // The still parts alone, as they look now, at the canvas's size.
  stillMarkup() {
    const clone = this.svg.cloneNode(true);
    clone.classList.remove("ef-baked", "ef-paused", "ef-still");
    clone.style.removeProperty("position");
    const scene = clone.querySelector("#ef-scene");
    for (const el of [...scene.children]) if (!el.classList.contains("ef-bake")) el.remove();
    for (const el of [...clone.children]) if (el.localName !== "defs" && el !== scene) el.remove();
    for (const el of scene.querySelectorAll(LIVE_PARTS)) el.remove();
    clone.setAttribute("width", this.canvas.width);
    clone.setAttribute("height", this.canvas.height);
    return new XMLSerializer().serializeToString(clone);
  }

  // A new snapshot, once things settle, if the still parts look any different. The shimmer is decoration and can
  // wait: when the look changes (weather, day or night, theme) it stops, the picture draws its own still parts at
  // once, and it starts again when the new snapshot is in. The sky creeping on cross-fades instead, as does a
  // snapshot asked for again (new colours, a new size).
  refresh() {
    if (this.failed || !this.canvas.width || !this.svg.classList.contains("ef-hot")) return;
    const look = this.view.shimmerLook();
    if (this.markup && this.look === look && this.sky === this.view.skyKey) return;
    if (this.shown && this.look != null && this.look !== look) this.hide();
    this.dirty = true;
    if (this.busy || (this.shown && !this.running())) return;
    this.busy = true;
    setTimeout(async () => {
      try {
        while (this.dirty && !this.failed && this.svg.classList.contains("ef-hot")) {
          this.dirty = false;
          const look = this.view.shimmerLook(), sky = this.view.skyKey;
          const markup = this.stillMarkup();
          if (markup === this.markup) { this.look = look; this.sky = sky; continue; }
          const url = URL.createObjectURL(new Blob([markup], { type: "image/svg+xml" }));
          const image = new Image();
          try {
            image.src = url;
            await image.decode();
            // drawn into a bitmap away from the frame being shown, where the browser can; the upload is then quick
            let source = image;
            if (typeof createImageBitmap === "function") source = await createImageBitmap(image).catch(() => image);
            if (this.failed || !this.svg.classList.contains("ef-hot")) break;
            this.upload(source);
            source.close?.();
            this.markup = markup;
            this.look = look;
            this.sky = sky;
          } finally {
            URL.revokeObjectURL(url);
            releaseImage(image);
          }
        }
      } catch {
        this.destroy();  // no shimmer where the browser cannot rasterize the picture; it keeps its own still parts
      } finally {
        this.busy = false;
      }
    }, 250);
  }

  // Snapshot again on the next update, e.g. after new colours.
  // The snapshot in use stays: one that comes out the same (a name changed, say) is not drawn and uploaded again.
  invalidate() { this.look = null; }

  upload(image) {
    const gl = this.gl;
    if (!this.shown) {
      gl.bindTexture(gl.TEXTURE_2D, this.textures[0]);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
      this.shown = true;
      this.canvas.style.visibility = "inherit";  // hidden with its host
      this.draw(performance.now());
      this.svg.classList.add("ef-baked");
    } else {
      if (this.fadeStart >= 0) this.draw(this.fadeStart + SHIMMER_FADE);  // finish the previous cross-fade first
      gl.bindTexture(gl.TEXTURE_2D, this.textures[1]);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
      this.fadeStart = performance.now();
    }
    this.sync();
  }

  // The air moves only while the picture is on screen.
  sync() {
    if (!this.shown) return;
    if (this.running()) {
      if (!this.raf) this.raf = requestAnimationFrame(this.frame);
      if (this.dirty) this.refresh();
    } else {
      cancelAnimationFrame(this.raf);
      this.raf = 0;
      if (this.fadeStart >= 0) this.draw(this.fadeStart + SHIMMER_FADE);
    }
  }

  draw(now) {
    const gl = this.gl, u = this.u;
    let blend = 0;
    if (this.fadeStart >= 0) {
      blend = Math.min(1, (now - this.fadeStart) / SHIMMER_FADE);
      if (blend >= 1) { this.textures.reverse(); this.fadeStart = -1; blend = 0; }
    }
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.textures[0]);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.textures[1]);
    gl.uniform1f(u.u_mix, blend);
    gl.uniform1f(u.u_t, (now / 1000) % 600);
    gl.uniform1f(u.u_scale, this.scale);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
}

// Lines a canvas up with the picture's drawing area inside the svg box; returns its size in device pixels, at
// most cap pixels per CSS pixel.
// An element that what is laid over it is placed against. Home Assistant makes a card (and the first readings go in)
// before it is on the page, when nothing has a computed position yet: anything but a known one counts as static.
// Otherwise the canvases are placed against some element outside the card and stay behind when the card moves.
// The 3D scene in small, for the ink of what is written over it (sampleScene): its size, and how often it is looked at.
const SHADES_ACROSS = 24, SHADES_DOWN = 48, SHADES_EVERY = 15000, SHADES_AGAIN = 1500;
// The labels over the 3D scene fade out and back as the view turns far or zooms (fadeWithLines), rather than at once
// when the camera jumps; hidden (no taps) only once faded, shown again at once.
const LABEL_FADE = "opacity .25s,visibility .25s";
// The labels' svg as a plain layer over the picture: SVG's own defaults, whatever the page's rules for svg say.
const LABEL_LAYER = "position:absolute;left:0;top:0;width:100%;height:100%;display:block;overflow:visible;pointer-events:none;"
  + "fill:#000;stroke:none;stroke-width:1;stroke-linecap:butt;stroke-linejoin:miter;letter-spacing:normal";

// The leaders over the 3D scene: each from its label's end of the picture's own leader (picture units) to its part
// of the model (one of the scene's ANCHORS). A leader stays upright: as the pointer's orbit swings the house, its
// label slides across with its part (`label`, the label's parts), so the labels drift with the house over the sky
// behind it. A label the svg slides aside (by `by` units, when `slid` says so) takes its leader along: the leader is
// then written as far the other way, so it meets its part there (the `aside` anchor).
export const LEADS_3D = {
  "ef-solar-lead": { from: [540, 244], to: "solar", label: ["ef-solar-label"], aside: "solarSlid", by: -99,
    slid: (c) => !c.contains("ef-ev-on") },
  "ef-home-lead": { from: [844.5, 369], to: "home", label: ["ef-home-label", "ef-extras"] },
  "ef-b1-lead": { from: [388, 1132], to: "battery1", label: ["ef-b1-label"] },
  "ef-b2-lead": { from: [495, 1132], to: "battery2", label: ["ef-b2-label"] },
  "ef-grid-lead": { from: [895, 1132], to: "grid", label: ["ef-grid-label"], aside: "gridSlid", by: -135,
    slid: (c) => c.contains("ef-no-b1") },
  "ef-ev-lead": { from: [102, 369], to: "ev", label: ["ef-ev-label"] },
};

// What a tap can land on: the parts the labels name, each by its label and by the part itself (an unseen shape over it
// in the picture), and the sky, the garage door and the window by theirs alone. They do nothing, and show no hand,
// until the page makes them clickable.
const TAPS = { solar: "ef-solar-label", home: "ef-home-label", grid: "ef-grid-label", ev: "ef-ev-label",
  battery1: "ef-b1-label", battery2: "ef-b2-label", sky: "", garage: "", window: "" };

const LEAD_SLATE = "rgb(104, 121, 150)";  // the leaders over the light theme's sky, walls and ground (inkLeads)

// Where a leader meets its part over the 3D scene (picture units, before the svg's slide aside) and how far its
// label slides across with it (`shift`): anchors are the scene's (shares of the frame), classes the picture's root's.
export function leadPlace(lead, anchors, classes) {
  const aside = !!lead.slid?.(classes), [u, v] = anchors[aside ? lead.aside : lead.to];
  const x = Math.round((1170 * u - (aside ? lead.by : 0)) * 10) / 10, y = Math.round(1408 * v * 10) / 10;
  return { x, y, shift: Math.round((x - lead.from[0]) * 10) / 10 };
}

// Where a leader coming down at `x` from `from` to `to` lies over the shapes given (outlines of [x, y]): [start, end]
// spans down the picture, in order.
export function leadOver(x, from, to, outlines) {
  const spans = [];
  for (const outline of outlines) {
    const cuts = outline.flatMap(([ax, ay], i) => {
      const [bx, by] = outline[(i + 1) % outline.length];
      return (ax <= x) === (bx <= x) ? [] : [ay + (by - ay) * (x - ax) / (bx - ax)];
    });
    const top = Math.max(from, Math.min(...cuts)), bottom = Math.min(to, Math.max(...cuts));
    if (bottom > top) spans.push([top, bottom]);
  }
  return spans.sort((a, b) => a[0] - b[0]);
}

// Each row of a label (a text, or the home's list of loads) has its own nudge, by its label's leader and its place.
const rowIds = new WeakMap();
let rowCount = 0;
function rowKey(id, row) {
  if (!rowIds.has(row)) rowIds.set(row, ++rowCount);
  return `${id}:${rowIds.get(row)}`;
}

// A label slides across with its part over the 3D scene. The home's list of loads is HTML in a foreignObject, which
// Safari will not draw moved by a style, so that one moves by its own x.
function slideLabel(label, shift, up) {
  if (label.tagName.toLowerCase() === "foreignobject") {
    label.dataset.x ??= label.getAttribute("x");
    const x = String(Math.round((Number(label.dataset.x) + (up ? shift : 0)) * 10) / 10);
    if (label.getAttribute("x") !== x) label.setAttribute("x", x);
    return;
  }
  const across = up && shift ? `${shift}px 0` : "";
  if (label.style.translate !== across) label.style.translate = across;
}

// The rects of a foreignObject's elements, cut to what it shows.
function clipped(box, elements) {
  const b = box.getBoundingClientRect();
  // a range over the words: the spans themselves stretch across the row
  const words = (e) => { const range = document.createRange(); range.selectNodeContents(e); return range.getBoundingClientRect(); };
  return elements.map(words).map((r) => {
    const top = Math.max(r.top, b.top), bottom = Math.min(r.bottom, b.bottom);
    return { left: r.left, right: r.right, top, bottom, width: r.width, height: Math.max(0, bottom - top) };
  });
}

// A leader's path over the 3D scene: straight down (or up) from its label, slid across, to its part.
export function leadPath(lead, anchors, classes) {
  const { x, y } = leadPlace(lead, anchors, classes);
  return `M${x} ${lead.from[1]}L${x} ${y}`;
}

function positioned(el) {
  if (!/^(relative|absolute|fixed|sticky)$/.test(getComputedStyle(el).position)) el.style.position = "relative";
}

// part: the share of the picture's height from the top that the canvas covers.
function fitCanvas(canvas, svg, cap = Infinity, maxWidth = 2048, part = 1) {
  const parent = canvas.offsetParent;
  if (!parent) return null;
  const box = svg.getBoundingClientRect(), host = parent.getBoundingClientRect();
  if (!box.width || !box.height) return null;
  let width = box.width, height = box.height;
  let left = box.left - host.left - parent.clientLeft, top = box.top - host.top - parent.clientTop;
  if (width / height > 1170 / 1408) { left += (width - height * 1170 / 1408) / 2; width = height * 1170 / 1408; }
  else { top += (height - width * 1408 / 1170) / 2; height = width * 1408 / 1170; }
  height *= part;
  // In percentages of the host, so the canvas keeps to the picture through a resize before this runs again: turning
  // an iPhone holds back the resize callbacks for the length of the turn, and pixels left the pulses behind.
  const pw = parent.clientWidth || host.width, ph = parent.clientHeight || host.height;
  const pct = (v, of) => `${(v / of * 100).toFixed(4)}%`;
  Object.assign(canvas.style, { left: pct(left, pw), top: pct(top, ph), width: pct(width, pw), height: pct(height, ph) });
  const density = Math.min(devicePixelRatio || 1, cap, maxWidth / width);
  return { w: Math.round(width * density), h: Math.round(height * density) };
}

// A snapshot's <img> lets go of its decoded picture now. Each holds a whole SVG document of its own, and waiting for
// the garbage collector let them pile up, which Safari answers by reloading the page (issue #3).
function releaseImage(image) {
  if (typeof HTMLImageElement === "function" && image instanceof HTMLImageElement) image.removeAttribute("src");
}

const MASK_WAIT = 700;  // ms after a change before the masks are drawn again (lanes slide for .55 s)
const CONFIG_SETTLE = 400;  // ms without a config change before the picture is sampled again
class PulseRenderer {
  constructor(view) {
    this.view = view;
    this.svg = view.svg;
    this.ready = false;
    this.raf = 0;
    const canvas = this.canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    canvas.style.cssText = "position:absolute;pointer-events:none;visibility:hidden";
    this.width = this.height = 0;
    // Drawn by a worker on its own clock wherever it can, at every detail: on the page's thread each reading (the
    // restyle and repaint of the picture behind it) held the pulses up, and they stuttered with every poll.
    if (!view.workerFailed && canvas.transferControlToOffscreen && typeof Worker === "function" && typeof createImageBitmap === "function") {
      let url;
      try {
        url = URL.createObjectURL(new Blob([view.pulseWorkerSource], { type: "text/javascript" }));
        this.worker = new Worker(url);
        this.worker.onerror = (event) => { event.preventDefault(); this.workerFallback(); };
        this.worker.onmessage = ({ data }) => { if (data === "lost") this.workerFallback(); };
        const surface = canvas.transferControlToOffscreen();
        this.worker.postMessage({ type: "init", surface, profile: view.pulseProfile }, [surface]);
      } catch {
        this.worker?.terminate();
        this.worker = null;
        view.workerFailed = true;
      } finally { if (url) URL.revokeObjectURL(url); }
    }
    if (!this.worker) {
      try { this.painter = new PulsePainter(canvas, view.pulseProfile); }
      catch { this.failed = true; return; }
      canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); this.destroy(); });
    }
    this.frame = (now) => {
      this.raf = 0;
      const start = performance.now();
      this.draw(now);
      if (!this.worker && this.view.pulsesRun() && this.moving()) this.next(start);
    };
    this.routeCache = new Map();
    this.ghosts = [];  // flows on their way out, fading (see crossFade)
    this.pieces = this.findPieces();
    this.pieces.forEach((piece, id) => { piece.id = id; });
    this.levels.forEach((level, id) => { level.id = id; });
    this.resizer = typeof ResizeObserver === "function" ? new ResizeObserver(() => this.place()) : null;
  }

  workerFallback() {
    if (this.dead) return;
    const view = this.view;
    view.workerFailed = true;
    this.destroy();
    view.pulses = null;
    if (!view.suspended && view.svg.isConnected) view.updatePulses();
  }

  // Every group of stacked dashes is one piece: same route, frame, colour and width.
  findPieces() {
    const pieces = [], levels = new Map();
    for (const flow of this.svg.querySelectorAll(".ef-flow")) {
      const groups = new Map();
      for (const dash of flow.querySelectorAll(".ef-pulse")) {
        if (!groups.has(dash.parentNode)) groups.set(dash.parentNode, []);
        groups.get(dash.parentNode).push(dash);
      }
      // Pulses at one depth in the picture share a mask: everything drawn after the first of them.
      const level = flow.closest("#ef-lines, .ef-grid-pipe, #ef-solar-drop, #ef-ev-drop, #ef-l-b1, #ef-l-b2") || flow;
      if (!levels.has(level)) levels.set(level, { first: flow, texture: null });
      for (const [group, dashes] of groups) {
        const clipHost = group.closest("[clip-path]");
        pieces.push({ group, dashes, flow, line: flow.closest(".ef-line"), level: levels.get(level),
          route: this.svg.getElementById(dashes[0].getAttribute("href").slice(1)),
          clipHost: clipHost && this.svg.contains(clipHost) ? clipHost : null });
      }
    }
    this.levels = [...levels.values()];
    return pieces;
  }

  // Sampled points along a route, cached so pieces sharing a route reuse the same SVG path measurements.
  routePoints(route) {
    let cached = this.routeCache.get(route);
    if (cached) return cached;
    const total = route.getTotalLength(), steps = Math.max(2, Math.ceil(total / 3));
    const points = [];
    for (let i = 0; i <= steps; i++) {
      const s = total * i / steps, p = route.getPointAtLength(s);
      points.push({ x: p.x, y: p.y, s });
    }
    cached = { total, points };
    this.routeCache.set(route, cached);
    return cached;
  }

  // Fixed per piece: the route as a strip, the dashes' lengths and opacities, the clip. Measured lazily when shown.
  measure(piece) {
    // Read strokeWidth from piece.group (never display:none), not piece.dashes[0]: Safari 15 returns "" -> 1px on display:none <use>.
    piece.width = parseFloat(getComputedStyle(piece.group).strokeWidth) || 1;
    const { total, points } = this.routePoints(piece.route);
    // Across the stroke: its two edges, or more columns where the head turns into a face that is cut on a slant
    // (data-head-skew="offset:lead ...", offsets across the stroke on the route's left-hand normal, leads in route
    // units, reached over the last data-head-ramp units). The grid riser's head leans that way through its bend,
    // so it meets the slanted head of the top face beyond the seam without a gap.
    const half = piece.width / 2, data = [], host = piece.group.closest("[data-head-skew]");
    let columns = [{ p: -half, lead: 0 }, { p: half, lead: 0 }], ramp = 0;
    if (host) {
      columns = host.dataset.headSkew.trim().split(/\s+/).map((t) => { const [p, lead] = t.split(":").map(Number); return { p, lead }; })
        .sort((a, b) => a.p - b.p);
      ramp = Number(host.dataset.headRamp) || 0;
    }
    // per vertex: x, y, the left-hand normal (the outer columns are pushed out along it in the shader), the distance
    // to each long edge, s, and which edge it is on
    const left = columns[0].p, right = columns[columns.length - 1].p;
    const rows = points.map((p, i) => {
      const a = points[Math.max(0, i - 1)], b = points[Math.min(points.length - 1, i + 1)];
      const dx = b.x - a.x, dy = b.y - a.y, n = Math.hypot(dx, dy) || 1, nx = -dy / n, ny = dx / n;
      const turn = ramp ? smoothstep(total - ramp, total, p.s) : 0;
      return columns.map((c, j) => [p.x + nx * c.p, p.y + ny * c.p, nx, ny, c.p - left, right - c.p, p.s - c.lead * turn,
        j === 0 ? -1 : j === columns.length - 1 ? 1 : 0]);
    });
    for (let i = 0; i + 1 < rows.length; i++) {
      for (let j = 0; j + 1 < columns.length; j++) {
        const [a, b, c, d] = [rows[i][j], rows[i][j + 1], rows[i + 1][j], rows[i + 1][j + 1]];
        data.push(...a, ...b, ...c, ...b, ...d, ...c);
      }
    }
    const vertices = new Float32Array(data);
    if (this.worker) this.worker.postMessage({ type: "geometry", id: piece.id, vertices }, [vertices.buffer]);
    else this.painter.geometry(piece.id, vertices);
    piece.measured = true;
    piece.clip = null;
    const shape = piece.clipHost && this.svg.getElementById(piece.clipHost.getAttribute("clip-path").match(/#([^)"']+)/)?.[1])?.firstElementChild;
    if (shape) {
      let corners;
      if (shape.localName === "rect") {
        const [x, y, w, h] = ["x", "y", "width", "height"].map((k) => parseFloat(shape.getAttribute(k)) || 0);
        corners = [x, y, x + w, y, x + w, y + h, x, y + h];
      } else {
        corners = (shape.getAttribute("d").match(/-?\d*\.?\d+(?:e-?\d+)?/g) || []).slice(0, 8).map(Number);
      }
      // the clip's own frame, in the picture's units
      const m = this.toPicture(piece.clipHost) || new DOMMatrix();
      const out = [];
      for (let i = 0; i < 8; i += 2) out.push(m.a * corners[i] + m.c * corners[i + 1] + m.e, m.b * corners[i] + m.d * corners[i + 1] + m.f);
      // the shader wants the corners clockwise on screen (inside on the positive side of every edge)
      let area = 0;
      for (let i = 0; i < 8; i += 2) area += out[i] * out[(i + 3) % 8] - out[(i + 2) % 8] * out[i + 1];
      if (area < 0) for (let i = 0; i < 4; i += 2) { const j = 6 - i; [out[i], out[j], out[i + 1], out[j + 1]] = [out[j], out[i], out[j + 1], out[i + 1]]; }
      piece.clip = new Float32Array(out);
    }
  }

  // An element's own units to the picture's (viewBox) units.
  toPicture(el) {
    const root = this.svg.getScreenCTM(), own = el.getScreenCTM();
    if (!root || !own) return null;
    return DOMMatrix.fromMatrix(root).inverse().multiply(DOMMatrix.fromMatrix(own));
  }

  // After each reading: which pieces run, which way, in what colour, on which beat.
  update() {
    if (this.failed || !this.svg.isConnected) return;  // off the page nothing has a computed style to read
    this.lineStates = null;  // lanes may start to slide: draw() reads them again
    const view = this.view, cd = view.cycleDistance, svg = this.svg;
    // Computed styles are read only for pieces whose flow, colours or lane changed: after the readings went in,
    // the first such read makes the browser restyle the whole picture, which on a tablet took ~350 ms every poll
    // and stalled the animation.
    const shared = [cd, [...svg.classList].filter((c) => !TRANSIENT.has(c)).join(" "),
      view.colorKeys.map((k) => svg.style.getPropertyValue(k)).join()].join("|");
    let changed = !this.canvas.isConnected;
    const faded = [];  // [piece, its state before]
    for (const piece of this.pieces) {
      const flow = piece.flow, way = flow.dataset.flow;
      const key = [shared, way, flow.getAttribute("style"), piece.line?.getAttribute("class"), piece.line?.getAttribute("style")].join("|");
      if (key === piece.key) continue;
      piece.key = key;
      changed = true;
      const before = piece.shown ? { lead: piece.lead, direction: piece.direction, period: piece.period, fixed: piece.fixed,
        color: piece.color, origin: piece.origin } : null;
      faded.push([piece, before]);
      let shown = way !== "off" && !!cd;
      for (let el = piece.group; shown && el && el !== this.svg; el = el.parentNode) if (getComputedStyle(el).display === "none") shown = false;
      piece.shown = shown;
      if (!shown) continue;
      if (!piece.measured) this.measure(piece);
      const turns = Number(flow.style.getPropertyValue("--ef-turns")) || 1;
      piece.lead = way === "in" ? 0 : 1;
      piece.direction = way === "in" ? 1 : -1;
      piece.period = cd * turns;
      piece.origin = view.beatStart;
      // Read --ef-junction and stroke from piece.group (never display:none), not piece.dashes[0] (hidden by .ef-gl).
      const gs = getComputedStyle(piece.group);
      piece.fixed = -(parseFloat(gs.getPropertyValue("--ef-junction")) || 0)
        + (Number(flow.style.getPropertyValue("--ef-turn")) || 0) * cd;
      piece.color = this.rgb(gs.stroke);
      piece.matrix = this.toPicture(piece.group);
      if (!piece.matrix) piece.shown = false;
      // taken where the lane is now, which may be the start of its slide: drawn frames take it again (below)
      piece.moving = true;
    }
    for (const [piece, before] of faded) this.crossFade(piece, before);
    if (!this.canvas.isConnected) {
      const host = this.svg.parentNode;
      positioned(host);
      positioned(this.svg);
      this.svg.after(this.canvas);  // over the picture
      this.resizer?.observe(this.svg);
    }
    this.hasShown = this.pieces.some((p) => p.shown);
    this.svg.classList.remove("ef-no-gl");
    this.svg.classList.add("ef-gl");
    if (changed) this.place();
    this.scheduleMasks();
    this.sync();
  }

  // A piece whose pulses changed (turned round, stopped, started, changed colour or spacing) cross-fades: its old
  // pulses run on as they were, fading out, while the new ones fade in, all at the one speed. Readings around zero
  // flip a flow every poll or two; cut over in one frame, that read as a new clip starting. Nothing fades before the
  // layer is first shown or while the pulses stand still.
  crossFade(piece, before) {
    if (!this.ready || !this.view.pulsesRun()) { piece.fadeIn = 0; return; }
    const after = piece.shown;
    if (before && after && before.lead === piece.lead && before.direction === piece.direction && before.period === piece.period
      && before.fixed === piece.fixed && before.color.join() === piece.color.join()) return;
    if (!before && !after) return;
    const now = performance.timeOrigin + performance.now();
    // what was still fading in leaves from where it had got to
    if (before) this.ghosts.push({ piece, ...before, start: now, from: piece.fadeIn ? fadeLevel([piece.fadeIn, PULSE_FADE, 0], now) : 1 });
    piece.fadeIn = after ? now : 0;
    // and once all is faded, the layer stops drawing frames if nothing else moves
    clearTimeout(this.fadeTimer);
    this.fadeTimer = setTimeout(() => { this.fadeTimer = 0; this.sync(); }, PULSE_FADE + 50);
  }

  // Whether anything on the layer moves: a running flow or one fading out.
  moving() { return this.hasShown || this.ghosts.length > 0; }

  rgb(color) {
    this.ink ??= document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    const g = this.ink;
    g.clearRect(0, 0, 1, 1);
    g.fillStyle = "#000";
    g.fillStyle = color;
    g.fillRect(0, 0, 1, 1);
    const [r, gr, b] = g.getImageData(0, 0, 1, 1).data;
    return [r / 255, gr / 255, b / 255];
  }

  place() {
    if (this.failed || !this.canvas.isConnected) return;
    const maxWidth = LEVELS[this.view.level]?.maxWidth ?? 2048;
    const size = fitCanvas(this.canvas, this.svg, this.view.densityCap, maxWidth);
    if (!size || !size.w || !size.h || (size.w === this.width && size.h === this.height)) return;
    this.width = size.w;
    this.height = size.h;
    if (this.worker) this.worker.postMessage({ type: "resize", ...size });
    else this.painter.resize(size.w, size.h);
    this.maskKey = null;
    this.scheduleMasks();
    if (this.ready) this.draw(performance.now());
  }

  // The masks: for each depth, the alpha of everything the svg draws over its pulses (except other pulses, rain,
  // snow and the labels, which never cover a pipe), over the area the pulses can reach. Drawn again only when an
  // occluder changes (theme, parts, shutter, the car, fog or canvas size); never on a timer.
  scheduleMasks() {
    const svg = this.svg;
    const fog = svg.getAttribute("data-weather") === "fog";
    const occluders = ["ef-light", "ef-no-solar", "ef-no-b1", "ef-no-b2", "ef-garage-open", "ef-offgrid"]
      .filter((c) => svg.classList.contains(c)).join(" ");
    const key = `${occluders}|${this.view.cfg?.car}|${fog}|${this.width}`;
    if (key === this.maskKey) return;
    this.maskKey = key;
    // One redraw waits or runs at a time and draws the picture as it is when it runs: readings coming in meanwhile
    // (Home Assistant sends one for every state change in the house) do not put it off; one during a run asks for
    // one more after it.
    if (this.maskBusy) { this.maskAgain = true; return; }
    if (this.maskTimer) return;
    this.maskTimer = setTimeout(async () => {
      this.maskTimer = 0;
      this.maskBusy = true;
      try { await this.drawMasks(); } catch { this.destroy(); return; } finally { this.maskBusy = false; }
      if (this.maskAgain) { this.maskAgain = false; this.maskKey = null; this.scheduleMasks(); }
    }, this.ready ? MASK_WAIT : 0);
  }

  async drawMasks() {
    if (this.failed || !this.width) return;
    const run = this.maskRun = (this.maskRun || 0) + 1;  // a later run supersedes this one
    const low = this.svg.classList.contains("ef-low");
    const box = PULSE_BOX, scale = Math.min(this.width, low ? 512 : 2048) / 1170;
    const width = Math.max(1, Math.round(box[2] * scale)), height = Math.max(1, Math.round(box[3] * scale));
    // One copy of the picture serves every depth (a copy each was a lot of memory on a small device). The depths
    // come in the picture's own order, so each drops all that the one before dropped and more: the copy is stripped
    // further for each. What goes is settled from the elements' places in the whole copy, taken before any is gone.
    const clone = this.svg.cloneNode(true);
    clone.classList.remove("ef-baked", "ef-gl", "ef-no-gl", "ef-paused", "ef-still");
    clone.classList.add("ef-masking");  // parts drawn only to fade the pulses (the grid pipe's end in light mode)
    clone.style.removeProperty("position");
    clone.setAttribute("viewBox", box.join(" "));
    clone.setAttribute("width", width);
    clone.setAttribute("height", height);
    const live = [...this.svg.querySelectorAll("*")], all = [...clone.querySelectorAll("*")];
    const defs = clone.querySelector("defs");
    const used = new Set([...clone.querySelectorAll("use")].map((u) => u.getAttribute("href")?.slice(1)));
    const kept = all.map((el) => !!el.closest("defs, clipPath, mask, linearGradient, radialGradient, filter, pattern, style"));
    const fog = this.svg.getAttribute("data-weather") === "fog";
    // what never covers a pipe: pipe bodies, pulses, weather particles, labels, reflections, frost, seasonal lights,
    // procedural grain overlays, and soft blurred shadows
    const neverSel = ".ef-flow, .ef-pulse, .ef-lane, .ef-line .ef-pipe-shade, #ef-grid-switch, #ef-rain, #ef-snow, #ef-labels, .ef-lead, #ef-flash, "
      + ".ef-frost, .ef-xmas, .ef-reflection, .ef-garage-spill, .ef-pane-spill, #ef-window-spill, #ef-b1-spill, #ef-b2-spill, .ef-tap, "
      + '[fill="url(#ef-stucco-relief)"], [fill="url(#ef-render-grain)"], [fill="url(#ef-polished-grain)"], '
      + '[filter="url(#ef-wall-shadow)"], [filter="url(#ef-eave-penumbra)"], [filter="url(#ef-ao-blur)"], [filter="url(#ef-rim-shadow)"], '
      + '[filter="url(#ef-contact-shadow)"], .ef-car-shadow, '
      + '[filter="url(#ef-pane-inner-shade)"]' + (fog ? "" : ", #ef-fog");
    const never = all.map((el) => el.matches(neverSel));
    const pulse = all.map((el) => el.matches(".ef-flow, .ef-pulse"));
    const firsts = this.levels.map((level) => {
      const at = live.indexOf(level.first), holders = new Set();
      for (let el = all[at]; el; el = el.parentNode) holders.add(el);
      return { at, holders };
    });
    // Masks only need crisp alpha silhouettes: stripping filters, noise patterns and unused pulse templates makes
    // mask rasterization an order of magnitude faster without changing what covers the pipes.
    for (const el of clone.querySelectorAll("filter, #ef-house-pulse, #ef-stucco-relief, #ef-render-grain, #ef-polished-grain")) el.remove();
    for (const el of clone.querySelectorAll("[filter]")) el.removeAttribute("filter");
    const noFx = document.createElementNS("http://www.w3.org/2000/svg", "style");
    noFx.textContent = "*{filter:none!important;animation:none!important}";
    defs.append(noFx);
    const gone = new Set(), jobs = [];
    const ser = new XMLSerializer();
    for (const [n, level] of this.levels.entries()) {
      const { at, holders } = firsts[n];
      all.forEach((el, i) => {
        if (kept[i] || gone.has(el)) return;
        // before the pulses (and not holding any of them), or pulses themselves, or what never covers a pipe
        if (!((i < at && !holders.has(el)) || i === at || never[i])) return;
        gone.add(el);
        // something a later <use> draws stays, out of sight in <defs>
        if (el.id && used.has(el.id) && !pulse[i]) defs.append(el); else el.remove();
      });
      if (!clone.querySelector("#ef-scene :is(path,rect,circle,ellipse,polygon,polyline,line,use)")) {
        this.uploadMask(level.id, null);
        continue;
      }
      jobs.push({ level, markup: ser.serializeToString(clone) });
    }
    // Decode and upload depth masks two at a time: faster than sequential without spiking peak RAM on small iPhones.
    for (let i = 0; i < jobs.length; i += 2) {
      const batch = await Promise.all(jobs.slice(i, i + 2).map(async ({ level, markup }) => {
        const url = URL.createObjectURL(new Blob([markup], { type: "image/svg+xml" }));
        const image = new Image();
        let source = image;
        try {
          image.src = url;
          await image.decode();
          if (typeof createImageBitmap === "function") source = await createImageBitmap(image).catch(() => image);
          return { level, source };
        } finally {
          URL.revokeObjectURL(url);
          if (source !== image) releaseImage(image);  // the bitmap has its pixels; else it is uploaded as it is
        }
      }));
      if (this.failed || run !== this.maskRun) {
        for (const { source } of batch) { source.close?.(); releaseImage(source); }
        return;
      }
      for (const { level, source } of batch) {
        if (this.worker && !(source instanceof ImageBitmap)) { this.workerFallback(); return; }
        this.uploadMask(level.id, source);
      }
    }
    if (!this.ready) {
      this.ready = true;
      this.canvas.style.visibility = "inherit";
      this.svg.classList.add("ef-gl");
    }
    this.draw(performance.now());
    this.sync();
  }

  uploadMask(id, image) {
    if (this.worker) this.worker.postMessage({ type: "mask", id, image }, image ? [image] : []);
    else {
      this.painter.mask(id, image);
      image?.close?.();
      releaseImage(image);
    }
  }

  // The next frame: at once on high, else after a pause (a timer, so the page is not woken every screen refresh).
  next(drawnAt) {
    if (this.raf || this.wait) return;
    const fps = LEVELS[this.view.level]?.fps ?? Infinity;
    if (!Number.isFinite(fps)) { this.raf = requestAnimationFrame(this.frame); return; }
    const spent = drawnAt ? Math.max(0, performance.now() - drawnAt) : 0;
    this.wait = setTimeout(() => { this.wait = 0; this.raf = requestAnimationFrame(this.frame); }, Math.max(0, 1000 / fps - spent - 10));
  }

  stopFrames() {
    cancelAnimationFrame(this.raf);
    clearTimeout(this.wait);
    this.raf = this.wait = 0;
  }

  sync() {
    if (!this.ready) return;
    if (this.worker) { this.draw(performance.now()); return; }
    if (this.view.pulsesRun() && this.moving()) this.next();
    else { this.stopFrames(); this.draw(performance.now()); }
  }

  destroy() {
    if (this.dead) return;  // once: a lost context fires again on a renderer already gone
    this.dead = true;
    this.stopFrames();
    clearTimeout(this.maskTimer);
    clearTimeout(this.fadeTimer);
    this.failed = true;
    this.worker?.terminate();
    this.painter?.gl?.getExtension("WEBGL_lose_context")?.loseContext();
    this.svg.classList.remove("ef-gl");  // the svg's own pulses again, started in step
    this.svg.classList.add("ef-no-gl");
    this.view.syncFallbackDashes();
    this.view.restartBeats();
    this.view.flushBeats();
    this.view.alignBeats();
    this.resizer?.disconnect();
    this.canvas.remove();
  }

  draw(now) {
    if (!this.ready || this.failed) return;
    const view = this.view, pieces = [], time = performance.timeOrigin + now;
    let sliding = false;
    // the flows fading out, by piece
    const ghosts = new Map();
    this.ghosts = this.ghosts.filter((g) => time - g.start < PULSE_FADE);
    for (const g of this.ghosts) {
      if (!ghosts.has(g.piece)) ghosts.set(g.piece, []);
      ghosts.get(g.piece).push(g);
    }
    // Each lane's [moving, opacity], read once after a reading and then only while it slides: a style read every
    // frame made the browser bring the picture's styles up to date every frame.
    const lines = this.lineStates ??= new Map();
    for (const piece of this.pieces) {
      if (!piece.shown && !ghosts.has(piece)) continue;
      let alpha = 1;
      if (piece.line) {
        // a lane that comes or goes fades and slides (CSS transitions): follow it while it moves, and once more
        // after a reading, as a slide that ran while no frames were drawn (tab in the background) is over by now
        if (!lines.has(piece.line) || lines.get(piece.line)[0]) {
          const ls = getComputedStyle(piece.line);
          lines.set(piece.line, [piece.line.getAnimations?.().length > 0, ls.visibility === "hidden" ? 0 : parseFloat(ls.opacity)]);
        }
        const [moving, opacity] = lines.get(piece.line);
        if (moving || piece.moving) piece.matrix = this.toPicture(piece.group) || piece.matrix;
        piece.moving = moving;
        sliding ||= moving;
        alpha = opacity;
        if (!alpha) continue;
      }
      const m = piece.matrix;
      if (!m) continue;
      const matrix = [m.a, m.b, 0, m.c, m.d, 0, m.e, m.f, 1];
      // the old pulses under the new, each on the beat it ran on
      for (const g of ghosts.get(piece) || []) {
        pieces.push({ id: piece.id, level: piece.level.id, matrix, alpha, color: g.color, lead: g.lead, direction: g.direction,
          period: g.period, fixed: g.fixed, clip: piece.clip, fade: [g.start, PULSE_FADE, 1, g.from],
          skew: (view.beatStart - g.origin) * PULSE_SPEED / 1000 });
      }
      if (!piece.shown) continue;
      pieces.push({ id: piece.id, level: piece.level.id, matrix, alpha, color: piece.color, lead: piece.lead,
        direction: piece.direction, period: piece.period, fixed: piece.fixed, clip: piece.clip,
        fade: piece.fadeIn && time - piece.fadeIn < PULSE_FADE ? [piece.fadeIn, PULSE_FADE, 0, 1] : null });
    }
    if (this.worker) {
      const run = view.pulsesRun() && this.moving();
      this.worker.postMessage({ type: "scene", pieces, origin: performance.timeOrigin + view.beatStart,
        fps: run ? LEVELS[view.level].fps : 0 });
      // Only a sliding SVG lane needs fresh DOM measurements between readings.
      if (sliding && run && !this.raf) this.raf = requestAnimationFrame(this.frame);
    } else this.painter.paint(pieces, (now - view.beatStart) * PULSE_SPEED / 1000, time);
  }
}

// Detail. With "auto" the view watches how evenly the picture moves while it is on screen. Where frames keep
// dropping, the GPU canvases first draw at a lower density (hard to see on a sharp screen); if that is not enough,
// the card asks which level of detail to use, trying each one out as it is picked. The lower density and the
// answer are remembered on the device. "high", "medium" and "low" fix the level for every device.
export const EFFECTS = ["auto", "high", "medium", "low"];
const LEVELS = {
  // fps: how often the pulse layer draws. The pulses move slowly, and each frame costs a phone's GPU and battery.
  high: { cap: Infinity, maxWidth: 2048, shimmer: true, fps: Infinity, label: "High|quality" },
  medium: { cap: 1.5, maxWidth: 1280, shimmer: false, fps: 30, label: "Medium" },
  low: { cap: 1, maxWidth: 640, shimmer: false, fps: 30, label: "Low|quality" },
};
const OLD_EFFECTS = { full: "high", reduced: "low" };  // the names in 0.4.0
// The svg's own snow and rain, which stand still on Low (.ef-low in the svg's style).
const LOW_STILL = new Set(["ef-snow-a", "ef-snow-b", "ef-fall"]);
export const effectsLevel = (value) => OLD_EFFECTS[value] ?? (EFFECTS.includes(value) ? value : "auto");
const EFFECTS_KEY = "energy-flow-card.effects";
const WATCH_TIME = 60000;  // ms of moving picture per verdict
const LOW_DENSITY = 1.5;
const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";
// The readings that roll when they change (power, and the charge beside a battery's or the car's power)
const ROLLING = /^ef-(solar|home|grid|ev|b1|b2)(-soc)?$/;
// ms; how far the characters travel, in font sizes; their motion blur at full speed, in SVG units
const ROLL_MS = 400, ROLL_SHIFT = 1.2, ROLL_BLUR = 6;
// The window the characters roll through, in font sizes from the line's baseline: clear at its top, solid from just
// above the characters (digits stand about .72 of a font size tall) to just below them, clear again at its bottom.
// Its top stays below the caption above.
const ROLL_WINDOW = [-1.12, -0.8, 0.08, 0.44];
// The roll's easing, cubic-bezier(.4,0,.2,1): how far along it is at a share of its time, and how fast it moves
// then as a share of its fastest (the motion blur follows the speed, none at the start and the end).
function rollEase(p) {
  const bez = (s, a, b) => 3 * (1 - s) * (1 - s) * s * a + 3 * (1 - s) * s * s * b + s * s * s;
  let lo = 0, hi = 1, s = p;
  for (let i = 0; i < 24; i++) { s = (lo + hi) / 2; if (bez(s, .4, .2) < p) lo = s; else hi = s; }
  return bez(s, 0, 1);
}
const rollPace = (p) => rollEase(Math.min(1, p + .01)) - rollEase(Math.max(0, p - .01));
const ROLL_PEAK = Math.max(...Array.from({ length: 101 }, (_, i) => rollPace(i / 100)));

// Where the system's Reduce Motion switch lives, for the hint shown while it keeps the pulses still.
export function motionSettingsPath(userAgent = "", platform = "", touchPoints = 0) {
  if (/iPhone|iPad|iPod/.test(userAgent) || (platform === "MacIntel" && touchPoints > 1)) {
    return "Settings → Accessibility → Motion → Reduce Motion";  // iPadOS reports itself as a Mac
  }
  if (/Android/.test(userAgent)) return "Settings → Accessibility → Remove animations";
  if (/Mac/.test(platform) || /Macintosh/.test(userAgent)) return "System Settings → Accessibility → Display → Reduce motion";
  if (/Win/.test(platform) || /Windows/.test(userAgent)) return "Settings → Accessibility → Visual effects → Animation effects";
  return "";
}
function remembered() {
  try { return JSON.parse(localStorage.getItem(EFFECTS_KEY)) || {}; } catch { return {}; }
}
function remember(patch) {
  try { localStorage.setItem(EFFECTS_KEY, JSON.stringify({ ...remembered(), ...patch })); } catch { /* private mode */ }
  dispatchEvent(new Event(EFFECTS_KEY));  // every card on the page follows
}

// Per-device display preferences (quality, theme, weather, seasonal decorations). Stored in localStorage and mirrored
// in a long-lived first-party cookie so choices survive browser, PWA/WebView and device restarts.
export const DEVICE_PREFS_KEY = "energy-flow-card.prefs";
const DEVICE_PREFS_COOKIE = "energy_flow_card_prefs";
const DEVICE_THEMES = ["auto", "light", "dark"];

function readPrefsCookie() {
  try {
    const cookie = typeof document === "object" ? document.cookie || "" : "";
    const prefix = `${DEVICE_PREFS_COOKIE}=`;
    for (const part of cookie.split(";")) {
      const s = part.trim();
      if (s.startsWith(prefix)) return decodeURIComponent(s.slice(prefix.length));
    }
  } catch { /* ignore */ }
  return null;
}

function writePrefsCookie(serialized) {
  try {
    if (typeof document !== "object") return;
    const secure = typeof location === "object" && location.protocol === "https:" ? "; Secure" : "";
    document.cookie = `${DEVICE_PREFS_COOKIE}=${encodeURIComponent(serialized)}; max-age=31536000; path=/; SameSite=Lax${secure}`;
  } catch { /* ignore */ }
}

export function parseDevicePrefs(raw) {
  const out = {};
  if (!raw || typeof raw !== "object") return out;
  if (EFFECTS.includes(raw.effects)) out.effects = raw.effects;
  if (DEVICE_THEMES.includes(raw.theme)) out.theme = raw.theme;
  if (typeof raw.weather === "boolean") out.weather = raw.weather;
  if (typeof raw.daily_charts === "boolean") out.daily_charts = raw.daily_charts;
  if (typeof raw.festive === "boolean") out.festive = raw.festive;
  if (raw.scene === "2d" || raw.scene === "3d") out.scene = raw.scene;
  return out;
}

export function readDevicePrefs() {
  let text = null;
  try { text = typeof localStorage === "object" ? localStorage.getItem(DEVICE_PREFS_KEY) : null; } catch { /* private mode */ }
  if (!text) {
    text = readPrefsCookie();
    if (text) {
      try { if (typeof localStorage === "object") localStorage.setItem(DEVICE_PREFS_KEY, text); } catch { /* private mode */ }
    }
  }
  try { return parseDevicePrefs(text ? JSON.parse(text) : null); } catch { return {}; }
}

export function clearRememberedEffects() {
  try {
    if (typeof localStorage !== "object") return;
    const kept = JSON.parse(localStorage.getItem(EFFECTS_KEY)) || {};
    if (!("level" in kept) && !("choice" in kept) && !("density" in kept)) return;
    delete kept.level;
    delete kept.choice;
    delete kept.density;
    if (Object.keys(kept).length) localStorage.setItem(EFFECTS_KEY, JSON.stringify(kept));
    else localStorage.removeItem(EFFECTS_KEY);
    if (typeof dispatchEvent === "function" && typeof Event === "function") dispatchEvent(new Event(EFFECTS_KEY));
  } catch { /* private mode */ }
}

export function writeDevicePrefs(patch) {
  const next = parseDevicePrefs({ ...readDevicePrefs(), ...patch });
  const serialized = JSON.stringify(next);
  try { if (typeof localStorage === "object") localStorage.setItem(DEVICE_PREFS_KEY, serialized); } catch { /* private mode */ }
  writePrefsCookie(serialized);
  if (patch.effects === "auto") clearRememberedEffects();
  if (typeof dispatchEvent === "function" && typeof Event === "function") dispatchEvent(new Event(DEVICE_PREFS_KEY));
  return next;
}

// Whether frame times show a struggling page. The screen's own frame time is taken from the quickest frames, so a
// browser that caps the page at 30 fps (iPhone Low Power Mode) reads as smooth while it is even; what counts is
// time lost to frames that came late.
export function choppy(times) {
  if (times.length < 30) return false;
  const sorted = [...times].sort((a, b) => a - b);
  const base = sorted[Math.floor(sorted.length * .1)];
  let lost = 0, total = 0;
  for (const t of times) { total += t; if (t > base * 1.7) lost += t - base; }
  return base > 45 || lost / total > .2;
}

class FrameWatch {
  constructor(verdict) {
    this.verdict = verdict;
    this.raf = 0;
    this.reset();
    this.frame = (now) => {
      this.raf = requestAnimationFrame(this.frame);
      const dt = now - this.last;
      if (this.last && dt < 1000) { this.times.push(dt); this.total += dt; }  // not the gap after a pause
      this.last = now;
      if (this.total >= WATCH_TIME) { const poor = choppy(this.times); this.reset(); this.verdict(poor); }
    };
  }
  reset() { this.times = []; this.total = 0; this.last = 0; }
  start() { if (!this.raf) { this.last = 0; this.raf = requestAnimationFrame(this.frame); } }
  stop() { cancelAnimationFrame(this.raf); this.raf = 0; }
}

export class EnergyFlowView {
  constructor(container, svgText, pulseProfile, pulseWorkerSource) {
    this.pulseWorkerSource = pulseWorkerSource;
    this.pulseProfile = pulseProfile;
    container.innerHTML = svgText;
    this.svg = container.querySelector("svg");
    this.liftLabels();
    this.cfg = DEFAULTS;
    this.cadenceRoutes = [];
    this.cycleDistance = 0;
    this.beatStart = 0;
    this.gridTurns = 0;
    this.colorKeys = [];
    this.seen = true;
    this.densityCap = Infinity;
    this.level = "high";
    this.chosen = null;  // the level picked in the config or by the viewer on this device
    this.trial = null;   // the level being tried out in the question
    this.fine = 0;
    this.watch = new FrameWatch((poor) => this.frameVerdict(poor));
    this.onEffects = () => { this.applyEffects(); this.motionHint(); };
    addEventListener(EFFECTS_KEY, this.onEffects);

    const svg = this.svg;
    // Flows drawn as <use> copies of a shared pulse (the house lanes) become real copies, so that every dash is an
    // element of its own that the pulse renderer can measure.
    for (const use of [...svg.querySelectorAll("use.ef-flow")]) {
      const flow = document.createElementNS("http://www.w3.org/2000/svg", "g");
      for (const { name, value } of use.attributes) if (name !== "href") flow.setAttribute(name, value);
      const pulse = this.part(use.getAttribute("href").slice(1)).cloneNode(true);
      pulse.removeAttribute("id");
      flow.append(pulse);
      use.replaceWith(flow);
    }
    const lengths = {};
    for (const lane of svg.querySelectorAll("[data-route]")) {
      const route = lane.dataset.route;
      const length = lengths[route] ??= this.part(route).getTotalLength();
      // The grid can carry several pulses. It follows the beat set by the shorter wires.
      if (lane.id.startsWith("ef-f-grid")) continue;
      const junctionEnd = lane.hasAttribute("data-junction-end");
      if (junctionEnd) lane.style.setProperty("--ef-junction", length);
      // Parts of a pulse drawn in their own frame start part-way along the route.
      for (const piece of lane.querySelectorAll("[data-junction-shift]")) {
        piece.style.setProperty("--ef-junction", length + Number(piece.dataset.junctionShift));
      }
      this.cadenceRoutes.push({ lane, length, junctionEnd });
    }
    // The EV cable skips the hidden run through the wallbox, just as in the picture.
    const cable = this.part("ef-f-ev").querySelector('[href="#ef-route-ev-cable"]').parentNode;
    this.sceneRoutes = {
      solar: lengths["ef-route-solar"], home: lengths["ef-route-house"], grid: lengths["ef-route-grid"],
      pack1: lengths["ef-route-b1"], pack2: lengths["ef-route-b2"],
      ev: Number(cable.style.getPropertyValue("--ef-junction")),
    };
    svg.classList.add("ef-still");  // the first readings go in as they are; lanes animate only on later changes

    // Nothing moves while the picture is off the screen or the page is in the background.
    this.onVisibility = () => { this.restWhenUnseen(); if (!document.hidden) this.sampleSoon(); };
    document.addEventListener("visibilitychange", this.onVisibility);
    if (typeof IntersectionObserver === "function") {
      this.observer = new IntersectionObserver((records) => { this.seen = onScreen(records); this.restWhenUnseen(); });
      this.observer.observe(svg);
    }

    // The system's Reduce Motion stops the pulses; switched while the page is open, they follow.
    this.motion = matchMedia(REDUCED_MOTION);
    this.onMotion = () => {
      this.restWhenUnseen();
      if ("celsius" in this) this.temperature(this.celsius);
      this.motionHint();
    };
    this.motion.addEventListener?.("change", this.onMotion);
    this.motionHint();
  }

  // Off the page (Home Assistant keeps cards it may show again): everything pauses, and the page's events stop
  // holding on to the picture, so a card that is thrown away can go, GPU contexts and all. resume() carries on with
  // the same renderers.
  suspend() {
    if (this.suspended) return;
    this.suspended = true;
    clearTimeout(this.reflectionTimer);
    this.lastSkyWeather = null;
    document.removeEventListener("visibilitychange", this.onVisibility);
    this.observer?.disconnect();
    removeEventListener(EFFECTS_KEY, this.onEffects);
    this.motion.removeEventListener?.("change", this.onMotion);
    this.watch.stop();
    this.paused = true;
    this.syncAnimations();
    this.shimmer?.sync();
    this.pulses?.sync();
    this.snow?.sync();
    this.blizzard?.sync();
    this.clouds?.sync();
    this.rain?.sync();
    this.glare?.sync();
    this.drops?.sync();
    this.scene?.pause(true);  // covered (a details sheet) or off the page: the 3D scene draws nothing either
    clearTimeout(this.shadesTimer);
  }

  resume() {
    if (!this.suspended) return;
    this.suspended = false;
    this.scene?.pause(false);
    this.sampleSoon();
    document.addEventListener("visibilitychange", this.onVisibility);
    this.observer?.observe(this.svg);
    addEventListener(EFFECTS_KEY, this.onEffects);
    this.motion.addEventListener?.("change", this.onMotion);
    this.applyEffects();
    this.restWhenUnseen();  // pauses again only if off screen or hidden
    this.motionHint();
  }

  destroy() {
    clearTimeout(this.reflectionTimer);
    clearTimeout(this.garageMoving);
    clearTimeout(this.relabel);
    clearTimeout(this.settle);
    for (const timer of Object.values(this.goneTimers || {})) clearTimeout(timer);
    document.removeEventListener("visibilitychange", this.onVisibility);
    this.observer?.disconnect();
    this.labelMirror?.disconnect();
    this.labelResizer?.disconnect();
    this.labelBox?.remove();
    removeEventListener(EFFECTS_KEY, this.onEffects);
    this.motion.removeEventListener?.("change", this.onMotion);
    this.watch.stop();
    this.offer?.remove();
    this.hint?.remove();
    this.shimmer?.destroy();
    this.pulses?.destroy();
    this.snow?.destroy();
    this.blizzard?.destroy();
    this.clouds?.destroy();
    this.rain?.destroy();
    this.glare?.destroy();
    this.drops?.destroy();
    this.glass?.destroy();
    this.sceneGone();
  }

  // Whether anything in the picture may move now.
  pulsesRun() {
    return !this.paused && !matchMedia(REDUCED_MOTION).matches;
  }

  // Pauses or resumes the picture's own CSS animations through the Web Animations API. A class on the svg with a
  // rule for every element did this before, and toggling it restyled the whole picture (30-60 ms on a fast PC, far
  // more on a tablet) each time the card scrolled in or out of view (issue #3). force: also animations started since.
  syncAnimations(force = false) {
    const run = this.pulsesRun() && !this.scene;  // under the 3D scene the picture is unseen
    if (!force && run === this.animationsRun) return;
    this.animationsRun = run;
    // Without the API, the old rule on every element (slow to switch, but nothing keeps running off screen).
    if (!this.svg.getAnimations) { this.svg.classList.toggle("ef-paused", !run); return; }
    // Only the ones it paused are played again (play() would start a finished one over), and without a look at
    // playState: reading it settles the styles again for each animation in turn (30 ms).
    if (run) {
      // only those still there: CSS cancels one whose rule went while it rested (the stars when rain came)
      const still = this.level === "low" ? LOW_STILL : null;
      if (this.held) for (const a of this.svg.getAnimations({ subtree: true })) if (this.held.has(a) && !still?.has(a.animationName)) a.play();
      this.held = null;
      return;
    }
    this.held ??= new Set();
    const low = this.level === "low";
    for (const a of this.svg.getAnimations({ subtree: true })) {
      if (!a.animationName || this.held.has(a)) continue;  // CSS animations only: transitions finish as they would
      // held still by CSS on Low: play() later would set them falling for good (it outranks animation-play-state)
      if (low && LOW_STILL.has(a.animationName)) continue;
      a.pause();
      this.held.add(a);
    }
  }

  part(id) { return this.svg.getElementById(id) || this.labelSvg?.getElementById(id) || null; }

  // Whether a tap on a part of the picture (see TAPS), its label too, does something: the pointer shows the hand over
  // it. A part that takes no taps lets them through to what lies behind it.
  clickable(name, on = true) {
    for (const id of [TAPS[name], `ef-tap-${name}`]) if (id) this.part(id)?.classList.toggle("ef-clickable", !!on);
  }

  // The clickable part an event on the picture belongs to, by its label or by the part itself: its name, or "".
  tapped(event) {
    const id = event.target.closest?.(".ef-clickable")?.id;
    return (id && Object.keys(TAPS).find((name) => TAPS[name] === id || `ef-tap-${name}` === id)) || "";
  }

  // The labels on an svg of their own over every layer (the pulses, the clouds, the sun's glare, the snow, the rain,
  // the drops and the frost on the glass), so nothing is ever drawn over them. It lies exactly over the picture with
  // the same view box, and copies the picture's root (classes, data and style) so the labels' rules and colours
  // apply as they did inside it.
  liftLabels() {
    const labels = this.svg.getElementById("ef-labels");
    if (!labels) return;
    const box = this.labelBox = document.createElement("div");
    box.setAttribute("aria-hidden", "true");
    box.style.cssText = "position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none";
    box.style.transition = LABEL_FADE;
    const top = this.labelSvg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    top.setAttribute("viewBox", "0 0 1170 1408");
    labels.style.pointerEvents = "auto";  // a tap on a label still opens its details
    top.append(labels);
    box.append(top);
    this.overlay(box, 3);
    this.mirrorLabels();
    this.labelMirror = typeof MutationObserver === "function" ? new MutationObserver(() => this.mirrorLabels()) : null;
    this.labelMirror?.observe(this.svg, { attributes: true, attributeFilter: ["class", "style", "data-weather", "data-time"] });
    this.labelResizer = typeof ResizeObserver === "function" ? new ResizeObserver(() => this.fitLabels()) : null;
    this.labelResizer?.observe(this.svg);
  }

  // At once where the labels must not animate (the first readings, a swap), else as the root changes (above).
  mirrorLabels() {
    const top = this.labelSvg;
    if (!top) return;
    for (const name of ["class", "data-weather", "data-time"]) {
      const value = this.svg.getAttribute(name);
      if (value === null) top.removeAttribute(name);
      else if (top.getAttribute(name) !== value) top.setAttribute(name, value);
    }
    // the picture's own custom properties, then what makes it a plain layer (a page's own svg rules kept off it)
    const style = `${this.svg.getAttribute("style") || ""};${LABEL_LAYER}`;
    if (top.getAttribute("style") !== style) top.setAttribute("style", style);
    this.layLabelsSoon();  // a label slid aside (or back) takes its leader to another place on its part
  }

  // The leaders and the labels laid out once, when this task is done with them (readings, the root's classes, the
  // labels' widths): each lay-out reads the page's layout, and one set of readings alone asked for three or four.
  // Still before the page is drawn. The camera's own moves lay them out at once (placeLeads, from the scene's onView).
  layLabelsSoon() {
    if (this.labelsQueued) return;
    this.labelsQueued = true;
    queueMicrotask(() => {
      this.labelsQueued = false;
      if (!this.placeLeads()) this.arrangeLabels();
    });
  }

  fitLabels() { if (this.labelBox?.offsetParent) this.fit(this.labelBox); }

  // Writes only real changes: parts of the picture are mirrored by <use> copies, which the browser rebuilds
  // (restarting their animations) on every attribute write, even one that sets the same value.
  attr(el, name, value) { value = String(value); if (el.getAttribute(name) !== value) el.setAttribute(name, value); }

  text(id, value, idle = false) {
    const el = this.part(id);
    if (el.textContent !== value) {
      if (ROLLING.test(id)) this.roll(el, id, el.textContent);
      el.textContent = value;
    }
    if (idle !== null) el.classList.toggle("ef-idle", idle);
  }

  // A reading that changes rolls like an odometer at medium and high detail: only the characters that changed move,
  // the old ones sliding out as the new ones slide in, up when the number grew and down when it fell, blurred along
  // their path as they move. They roll through a window of their own line that fades them softly in and out at its
  // top and bottom, so nothing is cut off and nothing crosses the caption above. A battery's or the car's power and
  // charge share a line and each rolls on its own. At low detail, with Reduce Motion or with the picture still, the
  // value just changes. The line is copied before the update's first change; the rolls start once the update has
  // written the rest of it.
  roll(el, id, before) {
    const rolls = (this.rolls ??= new Map());
    rolls.get(id)?.stop();  // changed again mid-roll: it rolls on from what it shows now
    const line = el.closest("text");
    if (this.level === "low" || !this.pulsesRun() || this.suspended || !line?.isConnected
      || this.svg.classList.contains("ef-still")) return;
    const batches = (this.rollBatches ??= new Map());
    let batch = batches.get(line);
    if (!batch) {
      batch = { before: line.cloneNode(true), changes: new Map() };
      batches.set(line, batch);
      queueMicrotask(() => { batches.delete(line); this.startRolls(line, batch); });
    }
    if (!batch.changes.has(id)) batch.changes.set(id, before);
  }

  startRolls(line, batch) {
    if (!line.isConnected) return;
    let box;
    try { box = line.getBBox(); } catch { return; }
    if (!box.height) return;
    const ns = "http://www.w3.org/2000/svg", rolls = (this.rolls ??= new Map());
    const make = (tag, attrs = {}) => {
      const n = document.createElementNS(ns, tag);
      for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
      return n;
    };
    const number = (s) => parseFloat(String(s).replace(",", ".").replace(/[^\d.-]+/g, " ").trim());
    // The window, from the line's baseline and font size (the box's height depends on the font's ascent and descent)
    const size = parseFloat(getComputedStyle(line).fontSize) || box.height / 1.25;
    const baseline = parseFloat(line.getAttribute("y"));
    const [top, solid, until, bottom] = ROLL_WINDOW.map(k => (Number.isFinite(baseline) ? baseline : box.y + box.height * .8) + k * size);
    const span = bottom - top, left = box.x - 40, width = box.width + 80;
    // The value as three runs: what stays before, what changed, what stays after (shown or hidden).
    const runs = (target, text, keep, mid, show) => {
      target.textContent = "";
      [text.slice(0, keep), text.slice(keep, keep + mid), text.slice(keep + mid)].forEach((t, i) => {
        if (!t) return;
        const run = document.createElementNS(ns, "tspan");
        run.textContent = t;
        run.style.visibility = show[i] ? "visible" : "hidden";
        target.append(run);
      });
    };
    for (const [id, before] of batch.changes) {
      const el = this.part(id), after = el.textContent;
      if (before === after) continue;
      let keep = 0, tail = 0;
      while (keep < before.length && keep < after.length && before[keep] === after[keep]) keep++;
      while (tail < before.length - keep && tail < after.length - keep
        && before[before.length - 1 - tail] === after[after.length - 1 - tail]) tail++;
      const sign = number(after) < number(before) ? -1 : 1;  // grew (or not a number): rolls up
      // Copies of the line with only this value's changed characters showing: the old ones and the new ones.
      const copy = (source, text, mid) => {
        const c = source.cloneNode(true);
        const part = c.id === id ? c : c.querySelector(`#${id}`);
        for (const n of c.querySelectorAll("*")) n.style.visibility = "";  // another value's roll may be under way
        c.style.visibility = "hidden";
        for (const n of [c, ...c.querySelectorAll("[id]")]) n.removeAttribute("id");
        runs(part, text, keep, mid, [false, true, false]);
        return c;
      };
      const key = `ef-roll-${(this.rollCount = (this.rollCount || 0) + 1)}`;
      // The window: a mask that eases from clear to solid over the characters and back (smoothstep), so they fade in
      // and out at its edges rather than being cut off
      const fade = make("linearGradient", { id: `${key}-fade`, gradientUnits: "userSpaceOnUse", x1: 0, x2: 0, y1: top, y2: bottom });
      for (const [from, to, rising] of [[top, solid, true], [until, bottom, false]]) {
        for (const f of [0, .25, .5, .75, 1]) {
          const o = f * f * (3 - 2 * f);
          fade.append(make("stop", { offset: ((from + (to - from) * f - top) / span).toFixed(4), "stop-color": "#fff", "stop-opacity": (rising ? o : 1 - o).toFixed(3) }));
        }
      }
      const mask = make("mask", { id: `${key}-mask`, maskUnits: "userSpaceOnUse", x: left, y: top, width, height: span });
      mask.append(make("rect", { x: left, y: top, width, height: span, fill: `url(#${key}-fade)` }));
      // Motion blur: a blur along the path only, as strong as the characters are fast
      const blur = make("filter", { id: `${key}-blur`, filterUnits: "userSpaceOnUse", x: left, y: top - 20, width, height: span + 40, "color-interpolation-filters": "sRGB" });
      const smear = make("feGaussianBlur", { in: "SourceGraphic", stdDeviation: "0 0" });
      blur.append(smear);
      const frame = make("g", { filter: `url(#${key}-blur)`, mask: `url(#${key}-mask)` });
      const out = copy(batch.before, before, before.length - keep - tail), into = copy(line, after, after.length - keep - tail);
      frame.append(out, into);
      const defs = make("defs");
      defs.append(fade, mask, blur);
      const wrap = make("g", { "aria-hidden": "true" });
      wrap.append(defs, frame);
      wrap.style.pointerEvents = "none";
      line.after(wrap);
      runs(el, after, keep, after.length - keep - tail, [true, false, true]);  // the line itself keeps what stayed
      const shift = size * ROLL_SHIFT, timing = { duration: ROLL_MS, easing: "cubic-bezier(.4,0,.2,1)" };
      const slides = [
        out.animate([{ translate: "0 0" }, { translate: `0 ${-sign * shift}px` }], timing),
        into.animate([{ translate: `0 ${sign * shift}px` }, { translate: "0 0" }], timing),
      ];
      let tick = 0;
      const pace = () => {
        const p = Math.min(1, Math.max(0, (Number(slides[1].currentTime) || 0) / ROLL_MS));
        smear.setAttribute("stdDeviation", `0 ${(ROLL_BLUR * rollPace(p) / ROLL_PEAK).toFixed(2)}`);
        if (p < 1) tick = requestAnimationFrame(pace);
      };
      tick = requestAnimationFrame(pace);
      const entry = {
        stop: () => {
          if (rolls.get(id) !== entry) return;
          rolls.delete(id);
          cancelAnimationFrame(tick);
          for (const a of slides) a.cancel();
          wrap.remove();
          el.textContent = el.textContent;  // one plain run again
        },
      };
      rolls.set(id, entry);
      slides[1].finished.then(entry.stop, () => {});
    }
  }

  // Base colour for a picker, before the scene's lighting or the picture's shading.
  batteryColour(n, key) {
    const chosen = this.cfg[`battery${n}`][key];
    if (chosen) return chosen;
    if (this.scene) {
      const pair = key === "body" ? packBody : packGlass;
      return "#" + pair[+!!this.cfg.light].toString(16).padStart(6, "0");
    }
    const stop = this.part(`ef-b${n}-${key}`).firstElementChild;
    const colour = getComputedStyle(stop).stopColor;
    const channels = colour.match(/^rgb\((\d+), (\d+), (\d+)\)$/);
    return channels ? "#" + channels.slice(1).map(c => Number(c).toString(16).padStart(2, "0")).join("") : "#000000";
  }

  // Names, colours and which parts are there. Takes the card's config, filled in from DEFAULTS.
  configure(cfg) {
    this.cfg = cfg;
    const svg = this.svg;
    if (theLocale().words) svg.setAttribute("aria-label", say("Energy Flow"));
    svg.classList.toggle("ef-no-solar", !cfg.solar.show);
    svg.classList.toggle("ef-no-b1", !cfg.battery1.show);
    svg.classList.toggle("ef-no-b2", !cfg.battery2.show);
    this.sceneUpdate({ pack2: !!cfg.battery2.show, panels: !!cfg.solar.show,  // 3D scene parts leave too
      car: cfg.car, carPaint: rgb(cfg.car_color)?.map(c => c/255) ?? null,
      carFinish: cfg.car_finish });
    const relit = !!cfg.light !== svg.classList.contains("ef-light");
    svg.classList.toggle("ef-light", !!cfg.light);  // changes seldom: restyling the whole picture once is fine
    // The 2D picture has two cut-outs. Keep the saloon as its fallback for 3D-only models.
    const car = cfg.car === "suv" ? "suv" : "sedan";
    for (const g of svg.querySelectorAll("#ef-car > [data-car]")) {
      const display = g.dataset.car === car ? "inline" : "none";
      if (g.getAttribute("display") !== display) g.setAttribute("display", display);
    }
    this.placeLabels(cfg.battery1.show && cfg.battery2.show);
    const name = (id, value) => this.text(id, capitals(value), null);
    name("ef-solar-name", cfg.solar.name);
    name("ef-home-name", cfg.home.name);
    name("ef-ev-name", cfg.ev.name);
    name("ef-grid-name", cfg.grid.name);
    name("ef-b1-name", cfg.battery1.name);
    name("ef-b2-name", cfg.battery2.name);
    this.attr(this.part("ef-b1-more"), "display", cfg.battery1.opens ? "inline" : "none");  // a list of them (packs.js)
    const vars = colorVars(cfg);
    for (const key of this.colorKeys) if (!(key in vars)) svg.style.removeProperty(key);
    for (const [key, value] of Object.entries(vars)) svg.style.setProperty(key, value);
    this.colorKeys = Object.keys(vars);
    this.packColours = {};
    const bColors = {};
    for (const n of [1, 2]) {
      const pack = cfg[`battery${n}`];
      for (const key of ["body", "face"]) {
        const channels = rgb(pack[key]);
        if (channels) this.packColours[key+n] = channels.map(c => c/255);
      }
      const hex = batteryColor(cfg, n);
      bColors[n] = hex;
      const pulse = rgb(hex);
      if (pulse) {
        this.packColours[`pulse${n}`] = pulse.map(c => c/255);
        this.packColours[`led${n}`] = this.packColours[`pulse${n}`];
      }
      // The light theme sets these directly on the gradient, below the SVG root.
      const body = this.part(`ef-b${n}-body`);
      const c = validColor(pack.body) ? pack.body : "";
      body.style.setProperty(`--ef-b${n}-body-top`, c);
      body.style.setProperty(`--ef-b${n}-body-rim`, c && mix(c, "#ffffff", .32));
      body.style.setProperty(`--ef-b${n}-body-side`, c && mix(c, "#000000", .24));
    }
    this.colors = {
      solar: cfg.solar.color, grid: themed(cfg, "grid", "color"), b1: bColors[1], b2: bColors[2], ev: cfg.ev.color,
    };
    this.alignLabels();  // names change the widths
    this.applyEffects();
    // the drops on the glass refract a snapshot of the picture: one in its new look at once, as the theme turns
    if (relit) this.drops?.retake();
    // The editor sends the config again on every keystroke, and each snapshot of the picture costs a small device
    // dearly: after the first config they are taken again only once the changes stop coming.
    clearTimeout(this.settle);
    if (this.configured) this.settle = setTimeout(() => this.resample(), CONFIG_SETTLE);
    else { this.configured = true; this.resample(); }
  }

  // The shimmer's snapshot of the still parts again, after new names or colours.
  resample() {
    this.shimmer?.invalidate();
    if (this.svg.classList.contains("ef-hot")) this.shimmer?.refresh();
  }

  // Thrown away (off the page for good): the GPU contexts go now, not when the browser gets round to collecting
  // them. Should the picture come back after all, the renderers are made again with the next readings.
  release() {
    clearTimeout(this.settle);
    this.sceneGone();
    this.shimmer?.destroy();
    this.shimmer = null;
    this.pulses?.destroy();
    this.pulses = null;
    this.snow?.destroy();
    this.snow = null;
    this.blizzard?.destroy();
    this.blizzard = null;
    this.clouds?.destroy();
    this.clouds = null;
    this.rain?.destroy();
    this.rain = null;
    this.glare?.destroy();
    this.glare = null;
    this.drops?.destroy();
    this.drops = null;
    this.svg.classList.remove("ef-gl-snow", "ef-gl-clouds", "ef-gl-rain");
    this.glass?.destroy();
    this.glass = null;
  }

  // Two batteries share the bottom row: battery 1 right of its leader, battery 2 and the grid left of theirs.
  // With one battery or none there is room, so each label is centred on its leader, as solar and home are.
  // The texts stay where they are drawn and slide (a transform, so it can animate) to their centres; the slide
  // animates only when the layout changes, not when a reading changes a label's width.
  placeLabels(both) {
    this.labelPlaces ??= [...(this.labelSvg || this.svg).querySelectorAll("#ef-b1-label text, #ef-b2-label text, #ef-grid-name, #ef-grid")]
      .map((el) => ({ el, x: Number(el.getAttribute("x")), anchor: el.getAttribute("text-anchor") || "start",
        centre: el.closest("#ef-b1-label") ? 388 : el.closest("#ef-b2-label") ? 495 : 895 }));
    if (this.bothBatteries !== undefined && this.bothBatteries !== both && !this.svg.classList.contains("ef-still")) {
      this.svg.classList.add("ef-relabel");
      clearTimeout(this.relabel);
      this.relabel = setTimeout(() => { this.svg.classList.remove("ef-relabel"); this.restAgain(); }, 700);
    }
    this.bothBatteries = both;
    this.alignLabels();
  }

  alignLabels() {
    for (const place of this.labelPlaces || []) {
      const { el, x, anchor, centre } = place;
      let shift = 0;
      if (!this.bothBatteries || (this.leadsUp && centre === 895)) {
        const w = el.getClientRects().length ? el.getBBox().width : 0;
        shift = anchor === "end" ? centre + w / 2 - x : anchor === "middle" ? centre - x : centre - w / 2 - x;
      }
      shift = Math.round(shift * 10) / 10;
      if (place.shift === shift) continue;
      place.shift = shift;
      el.style.transform = shift ? `translateX(${shift}px)` : "";
    }
    this.layLabelsSoon();
  }

  applyEffects() {
    const kept = remembered(), mode = effectsLevel(this.cfg.effects);
    this.chosen = mode !== "auto" ? mode : kept.level ?? OLD_EFFECTS[kept.choice] ?? null;
    if (this.chosen) this.closeOffer();
    const level = this.trial ?? this.chosen;
    this.setLevel(level ?? "high", level ? 0 : kept.density);
    this.watchFrames();
    this.stage3d();
  }

  // ---- The 3D scene (beta)
  // With cfg.scene "3d" a WebGL 2 model of the house, under the same sky and weather, takes the picture's place. The
  // card's labels, its snow (crystals and all), a blizzard, the drops and the frost on the glass stay laid over it;
  // the picture's own pulses, clouds, rain, glare and heat shimmer give way to the scene's. The svg stays underneath,
  // unseen and still: it keeps the layout, the labels' places and the taps. Where the browser cannot draw the scene, a
  // line saying so stands in its place (sceneDraws), never the picture.
  stage3d() {
    const want = this.cfg?.scene === "3d";
    if (want && !this.scene) {
      const canvas = document.createElement("canvas");
      canvas.className = "ef-scene";
      canvas.setAttribute("aria-hidden", "true");
      canvas.style.cssText = "position:absolute;pointer-events:none";
      this.startLoading(canvas);
      // The pointer is followed over the whole frame the scene fills, the box's container (the card's picture, the
      // app's tile): filling a dashboard, the box is only part of it and the canvas takes no pointer, so over the strip
      // left of the box or the sky and ground round it the camera would snap back as if the pointer had left.
      const frame = this.svg.parentNode.parentNode ?? this.svg.parentNode;
      this.scene = createEnergyScene(canvas, { light: !!this.cfg.light, pointer: frame, routes: this.sceneRoutes,
        onView: () => this.placeLeads(true), onProgress: (f) => this.loadProgress(f),
        onDraws: (draws) => this.sceneDraws(draws), ...this.sceneState, detail: this.level });
      this.sceneCanvas = canvas;
      this.tapPaths ??= Object.fromEntries(Object.keys(TAPS).map((name) => [name, this.part(`ef-tap-${name}`).getAttribute("d")]));
      this.overlay(canvas, .1);
      this.sceneResizer = typeof ResizeObserver === "function" ? new ResizeObserver(() => this.fit(canvas)) : null;
      this.sceneResizer?.observe(this.svg);
      this.fit(canvas);
      this.liftLeads(true);
      this.sceneSwap();
      if (this.turned) this.scene.hold(...this.turned);
      if (this.suspended) this.scene.pause(true);
      this.sampleSoon();
    } else if (!want && this.scene) {
      this.sceneGone();
      this.sceneSwap();
    }
    this.scene?.update({ light: !!this.cfg.light, detail: this.level, packColours: this.packColours });
    if (this.shades?.light !== !!this.cfg.light) this.sampleSoon();
    if (this.sceneNote) this.sceneNote.style.color = this.noteInk();
  }

  // Whether the browser can draw the 3D scene. Where it cannot (no WebGL 2, or it took the GPU away and did not give it
  // back) a line says so in the scene's place, without the labels, their leaders and the picture's taps, which would
  // point at nothing.
  sceneDraws(draws) {
    if (!this.scene || draws === !this.sceneNote) return;
    if (draws) {
      this.sceneNote.remove();
      this.sceneNote = null;
    } else {
      const note = this.sceneNote = document.createElement("div");
      note.className = "ef-no-scene";
      note.setAttribute("role", "status");
      note.style.cssText = "position:absolute;left:0;top:0;width:100%;height:100%;box-sizing:border-box;padding:0 24px;"
        + "display:flex;align-items:center;justify-content:center;text-align:center;pointer-events:none;"
        + "font:500 15px/1.4 system-ui,-apple-system,sans-serif;opacity:.75";
      note.style.color = this.noteInk();
      note.textContent = say(NO_SCENE);
      this.overlay(note, 4);
      this.endLoading(true);
    }
    this.sceneCanvas.style.visibility = draws ? "" : "hidden";
    this.svg.style.pointerEvents = draws ? "" : "none";
    this.fadeWithLines(this.lineShown ?? 1);
    this.watchFrames();
    this.motionHint();
  }

  // The scene's colours, in a few pixels: now and then (the sky's light drifts), and soon after a change of theme or
  // weather. Whoever writes over the scene hears of new ones (onShades) and asks for what is behind a box (behind).
  // After a change it is looked at once more shortly: the readings and the sky come in one after the other.
  sampleSoon(wait = 0, again = true) {
    clearTimeout(this.shadesTimer);
    this.shadesTimer = this.scene && !this.suspended && setTimeout(() => {
      if (!this.sampleScene()) this.sampleSoon(250, again);
      else this.sampleSoon(again ? SHADES_AGAIN : SHADES_EVERY, false);
    }, wait);
  }

  // Whether there is nothing to try again for: read, or unseen (seen again, it is read at once).
  sampleScene() {
    const { scene } = this;
    if (!scene || scene.failed || this.suspended || document.hidden) return true;
    if (!scene.ready) return false;
    const canvas = this.shadesCanvas ??= Object.assign(document.createElement("canvas"), { width: SHADES_ACROSS, height: SHADES_DOWN });
    const context = canvas.getContext("2d", { willReadFrequently: true });
    context.clearRect(0, 0, SHADES_ACROSS, SHADES_DOWN);
    if (!scene.capture(context, SHADES_ACROSS, SHADES_DOWN)) return false;
    const { data } = context.getImageData(0, 0, SHADES_ACROSS, SHADES_DOWN);
    if (!data[3]) return false;  // not drawn yet
    this.shades = { width: SHADES_ACROSS, height: SHADES_DOWN, data, light: !!this.cfg.light };
    this.inkLabels();
    this.onShades?.(this.shades);
    return true;
  }

  // The scene's colour [r, g, b] behind a box of the window ({ left, top, right, bottom }); null off the scene or
  // while it is not known.
  behind(box) {
    if (!this.shades || !this.sceneCanvas) return null;
    const { left, top, width, height } = this.sceneCanvas.getBoundingClientRect();
    return width && height ? inkBehind(this.shades, (box.left - left) / width, (box.top - top) / height,
      (box.right - left) / width, (box.bottom - top) / height) : null;
  }

  // Whether it is dark there, so what is written on it takes light ink; null where it is not known. was: the last answer,
  // kept while it is a close call.
  onDark(box, was = null) {
    const behind = this.behind(box);
    return behind && inkOnDark(behind, !!this.cfg.light, was);
  }

  // The labels' ink: the theme's, or the other where a label stands on what is too near it (a light theme's night sky);
  // and the brighter light ink on a dark theme's daytime sky.
  inkLabels() {
    const light = !!this.cfg.light, inks = [];
    for (const { label } of Object.values(LEADS_3D)) for (const id of label) {
      const part = this.part(id), box = part?.getBoundingClientRect();
      if (!box?.width || !box.height) continue;
      const behind = this.behind(box);
      inks.push([part, this.onDark(box, part.inkOnDark ?? null), behind && inkLuminance(behind) > .06]);
    }
    for (const [part, onDark, bright] of inks) {
      part.inkOnDark = onDark;
      part.classList.toggle("ef-over-dark", onDark === true && (light || bright));
      part.classList.toggle("ef-over-light", !light && onDark === false);
    }
  }

  noteInk() { return this.cfg.light ? "#1c1d1f" : "#f1f1f1"; }

  // The lab's turn and tilt of the 3D scene (degrees past the resting view), held beyond the pointer's parallax; null
  // gives the camera back to the pointer.
  orbit(turn, tilt = 0) {
    this.turned = turn == null ? null : [turn, tilt];
    this.scene?.hold(...(this.turned || [null]));
  }

  // The picture's own layers make way for the scene, or come back after it.
  sceneSwap() {
    this.attr(this.svg, "opacity", this.scene ? 0 : 1);
    // not drawn at all under the scene: unseen, its 3,000 shapes were still styled and painted with every change
    this.part("ef-scene").style.display = this.scene ? "none" : "";
    this.syncAnimations(true);
    if (this.svg.isConnected) this.updatePulses();
    this.flushBeats();  // held back while the scene was up
    this.alignBeats();
    if ("celsius" in this) this.temperature(this.celsius);
    this.drops?.retake();
  }

  // While the 3D scene loads, a thin bar shows how far it has got; the scene, the labels and their leaders stay
  // unseen until its first frame is drawn and the first readings are in, then all fade in together (at the latest
  // after LOAD_LIMIT, so a scene that never draws still shows the readings).
  startLoading(canvas) {
    this.endLoading(true);
    this.loadScene = 0;
    const box = this.loader = document.createElement("div");
    box.setAttribute("role", "progressbar");
    box.setAttribute("aria-label", say("Loading"));
    box.style.cssText = "position:absolute;left:0;top:0;width:100%;height:100%;display:flex;align-items:center;"
      + "justify-content:center;pointer-events:none;transition:opacity .3s";
    const track = document.createElement("div");
    track.style.cssText = "position:relative;width:28%;height:3px;border-radius:2px;overflow:hidden;"
      + "background:color-mix(in srgb,currentColor 15%,transparent)";
    const fill = this.loaderFill = document.createElement("div");
    fill.style.cssText = "position:absolute;inset:0;border-radius:2px;background:currentColor;opacity:.6;"
      + "transform-origin:left;transform:scaleX(0);transition:transform .4s ease-out";
    track.append(fill);
    box.append(track);
    this.overlay(box, 4);
    canvas.style.opacity = "0";
    this.fadeWithLines(this.lineShown ?? 1);
    this.loadTimer = setTimeout(() => this.endLoading(), LOAD_LIMIT);
  }

  loadProgress(f) {
    this.loadScene = Math.max(this.loadScene ?? 0, f);
    this.showLoad();
  }

  showLoad() {
    if (!this.loader) return;
    const done = .85 * this.loadScene + (this.readingsIn ? .15 : 0);
    this.loaderFill.style.transform = `scaleX(${done.toFixed(3)})`;
    if (this.loadScene >= 1 && this.readingsIn) this.endLoading();
  }

  endLoading(now = false) {
    clearTimeout(this.loadTimer);
    const box = this.loader;
    if (!box) return;
    this.loader = this.loaderFill = null;
    const fade = now ? "" : "opacity .5s", faded = [this.sceneCanvas, this.labelBox].filter(Boolean);
    for (const el of faded) el.style.transition = fade;
    if (this.sceneCanvas) this.sceneCanvas.style.opacity = "";
    this.fadeWithLines(this.lineShown ?? 1);
    if (now) box.remove();
    else {
      box.style.opacity = "0";
      setTimeout(() => {
        box.remove();
        for (const el of faded) el.style.transition = el === this.labelBox ? LABEL_FADE : "";
      }, 500);
    }
  }

  sceneGone() {
    this.endLoading(true);
    clearTimeout(this.shadesTimer);
    this.shades = null;
    clearTimeout(this.arrangeTimer);
    this.arrangeTimer = 0;
    if (!this.scene) return;
    this.sceneDraws(true);
    this.scene.destroy();
    this.sceneResizer?.disconnect();
    this.sceneCanvas.remove();
    this.scene = this.sceneCanvas = this.sceneResizer = null;
    for (const [name, d] of Object.entries(this.tapPaths)) this.attr(this.part(`ef-tap-${name}`), "d", d);
    this.liftLeads(false);
    this.unfadeLeads();
    this.fadeWithLines(1);
    this.inkLabels();
    this.alignLabels();
  }

  // The leaders from the labels to their parts. The svg is unseen under the 3D scene, so they go up into the labels'
  // layer and each runs from its label to its part of the model where the scene's camera shows it now (LEADS_3D),
  // following the pointer's orbit and the frame's size. They keep their ids, so the picture's rules (copied with the
  // root's classes) still colour them for the theme, hide them with their parts and slide them with their labels.
  // Back in the picture they are its own again.
  liftLeads(up) {
    if (!this.labelSvg) return;
    if (!this.leads) {
      const leads = [...this.svg.querySelectorAll(".ef-lead")];
      if (!leads.length) return;
      this.leads = leads.map((el) => ({ el, d: el.getAttribute("d") }));
      this.leadsHome = { parent: leads[0].parentNode, before: leads[leads.length - 1].nextSibling };
    }
    if (!!this.leadsUp === up) return;
    this.leadsUp = up;
    if (up) this.labelSvg.prepend(...this.leads.map((lead) => lead.el));
    for (const { el, d } of this.leads) {
      // over the scene the grid's leader runs all the way up to its pipe (the picture shows only a stub of it)
      el.style.strokeDasharray = up ? "none" : "";
      if (up) continue;
      if (!el.getAttribute("style")) el.removeAttribute("style");
      this.leadsHome.parent.insertBefore(el, this.leadsHome.before);
      el.setAttribute("d", d);
      for (const id of LEADS_3D[el.id]?.label || []) { const label = this.part(id); if (label) slideLabel(label, 0, false); }
    }
    if (up) this.alignLabels();
    this.inkLeads();
    this.placeLeads();
  }

  // Whether it laid them out (over the 3D scene, once it has its size). turning: for the camera as it moves (the
  // scene's onView), every frame of the move: the leaders and labels follow it at once, but which way round its leader
  // each label sits is looked at again only every ARRANGE_EVERY ms of the move and as it comes to rest
  // (arrangeLabels measures the labels, which makes the browser lay the page out there and then).
  placeLeads(turning = false) {
    const anchors = this.leadsUp && this.scene?.anchors();
    if (!anchors) return false;
    const taps = this.scene.taps();
    this.panelsAt = (taps.solar || []).map((outline) => outline.map(([x, y]) => [1170 * x, 1408 * y]));
    for (const [name, outlines] of Object.entries(taps)) {
      this.attr(this.part(`ef-tap-${name}`), "d", outlines.map((outline) =>
        `M${outline.map(([x, y]) => `${(1170 * x).toFixed(1)} ${(1408 * y).toFixed(1)}`).join("L")}Z`).join(""));
    }
    for (const { el } of this.leads) {
      const lead = LEADS_3D[el.id];
      if (!lead) continue;
      const { x, y, shift } = leadPlace(lead, anchors, this.svg.classList);
      this.attr(el, "d", `M${x} ${lead.from[1]}L${x} ${y}`);
      // the label slides with its part (`translate`, apart from the svg's own slide aside in `transform`), plus any
      // nudge that turns it the other way round its leader (arrangeLabels)
      (this.leadShift ??= {})[el.id] = shift;
      this.slideWith(el.id);
    }
    this.inkLeads();
    if (turning) this.arrangeSoon();
    else this.arrangeLabels();
    this.fadeWithLines(this.scene.labelFade ?? 1);
    return true;
  }

  // The light theme's sky and ground are pale: there the leaders are slate, and white only where they cross the dark
  // panels. In the dark theme they are as the picture's rules have them.
  inkLeads() {
    const pale = !!this.leadsUp && !!this.cfg.light;
    for (const { el } of this.leads || []) {
      const lead = LEADS_3D[el.id];
      if (!lead) continue;
      let ink = "";
      if (pale) {
        const [, x, from, to] = el.getAttribute("d").match(/^M(\S+) (\S+)L\S+ (\S+)$/)?.map(Number) || [];
        const over = leadOver(x + (lead.slid?.(this.svg.classList) ? lead.by : 0), from, to, this.panelsAt || []);
        ink = over.length ? this.leadGradient(el.id, over) : LEAD_SLATE;
      }
      if (el.style.stroke !== ink) el.style.stroke = ink;
      const solid = pale ? "1" : "";
      if (el.style.strokeOpacity !== solid) el.style.strokeOpacity = solid;
    }
  }

  leadGradient(id, over) {
    const name = id + "-ink";
    let gradient = this.labelSvg.getElementById(name);
    if (!gradient) {
      gradient = document.createElementNS("http://www.w3.org/2000/svg", "linearGradient");
      for (const [key, value] of Object.entries({ id: name, gradientUnits: "userSpaceOnUse", x1: 0, x2: 0, y1: 0, y2: 1408 })) gradient.setAttribute(key, value);
      this.labelSvg.append(gradient);
    }
    const stop = (y, white) => `<stop offset="${(y / 1408).toFixed(4)}" stop-color="${white ? "#fff" : LEAD_SLATE}" stop-opacity="${white ? .85 : 1}"/>`;
    const stops = over.map(([a, b]) => stop(a, false) + stop(a, true) + stop(b, true) + stop(b, false)).join("");
    if (gradient.stops !== stops) gradient.innerHTML = gradient.stops = stops;
    return `url("#${name}")`;
  }

  arrangeSoon() {
    const wait = ARRANGE_EVERY - (performance.now() - (this.arrangedAt ?? -Infinity));
    if (wait <= 0) this.arrangeLabels();
    else this.arrangeTimer ||= setTimeout(() => { this.arrangeTimer = 0; this.arrangeLabels(); }, wait);
  }

  // Turned or tilted far enough that the scene fades its power lines out (scene.js, lineFade), the labels and their
  // leaders fade with them, as far; zoomed in or out, they fade too, the lines staying (labelFade). Fully faded, they
  // take no taps. 1: shown as they are.
  fadeWithLines(fade) {
    const box = this.labelBox;
    if (!box) return;
    this.lineShown = fade;
    if (this.loader || this.sceneNote) fade = 0;  // unseen until the 3D scene has loaded (startLoading), or without it
    const opacity = fade >= 1 ? "" : String(Math.round(fade * 100) / 100);
    if (box.style.opacity !== opacity) box.style.opacity = opacity;
    const hidden = fade <= 0 ? "hidden" : "";
    if (box.style.visibility !== hidden) box.style.visibility = hidden;
  }

  // A label slides with its part; each of its rows (its texts, the home's list of loads) is then nudged on its own,
  // so that on another side of the leader every row ends at it, is centred on it or starts from it alike.
  slideWith(id) {
    const shift = this.leadShift?.[id] ?? 0;
    for (const part of LEADS_3D[id].label) {
      const label = this.part(part);
      if (!label) continue;
      const nudge = (row) => this.nudge?.[rowKey(id, row)]?.now ?? 0;
      if (label.tagName.toLowerCase() === "foreignobject") { slideLabel(label, shift + nudge(label), true); continue; }
      slideLabel(label, shift, true);
      for (const row of label.querySelectorAll("text")) {
        const across = nudge(row) ? `${nudge(row)}px 0` : "";
        if (row.style.translate !== across) row.style.translate = across;
      }
    }
  }

  // Turned far enough, labels over the scene would run into each other. Each may then sit the other way round its
  // leader: ending at it, centred on it or starting from it, as long as it stays in the frame. Of the ways that leave
  // every label clear of the others, the one that moves the fewest (then the least) wins. When no way does, every label
  // fades out with its leader, not just some; they come back once there is room again. Room means 2 px between labels
  // for the way they sit now and 10 px for any other, so they neither flicker nor hop to and fro.
  arrangeLabels() {
    clearTimeout(this.arrangeTimer);
    this.arrangeTimer = 0;
    this.arrangedAt = performance.now();
    if (!this.leadsUp) return;
    const scale = this.labelSvg?.getScreenCTM?.()?.a || 1, frame = this.svg.getBoundingClientRect(), margin = 3 * scale;
    const shown = [];
    for (const { el } of this.leads) {
      const lead = LEADS_3D[el.id];
      if (!lead || !el.getClientRects().length) continue;  // its part is not shown
      const parts = lead.label.map((id) => this.part(id)).filter(Boolean);
      // its rows where they would be with no nudge: each text, and the home's loads by their words, not the whole
      // width their list may take
      const rows = parts.flatMap((p) => {
        const fo = p.tagName.toLowerCase() === "foreignobject";
        if (fo && p.getAttribute("display") === "none") return [];
        const seen = (rects) => rects.filter((r) => r.width > 0 && r.height > 0);
        return (fo ? [[p, seen(clipped(p, [...p.querySelectorAll(".ef-extra span")]))]]
          : [...p.querySelectorAll("text")].map((t) => [t, seen([t.getBoundingClientRect()])]))
          .filter(([, r]) => r.length).map(([row, r]) => {
            const now = (this.nudge?.[rowKey(el.id, row)]?.now ?? 0) * scale;
            return { row, left: Math.min(...r.map((q) => q.left)) - now, right: Math.max(...r.map((q) => q.right)) - now,
              top: Math.min(...r.map((q) => q.top)), bottom: Math.max(...r.map((q) => q.bottom)) };
          });
      });
      if (!rows.length) continue;
      const box = rows.reduce((a, r) => ({ left: Math.min(a.left, r.left), top: Math.min(a.top, r.top),
        right: Math.max(a.right, r.right), bottom: Math.max(a.bottom, r.bottom) }), { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity });
      const line = el.getBoundingClientRect(), x = (line.left + line.right) / 2;
      const ways = [["", 0]];
      for (const [way, dx] of [["start", x - margin - box.left], ["middle", x - (box.left + box.right) / 2], ["end", x + margin - box.right]]) {
        if (box.left + dx < frame.left || box.right + dx > frame.right) continue;
        if (ways.every(([, d]) => Math.abs(d - dx) > 1)) ways.push([way, dx]);
      }
      shown.push({ el, parts, rows, x, box, ways, way: this.labelWay?.[el.id] ?? "" });
    }
    const clear = (a, da, b, db, gap) => a.left + da >= b.right + db + gap || b.left + db >= a.right + da + gap
      || a.top >= b.bottom + gap || b.top >= a.bottom + gap;
    // the best ways with 10 px of room, by depth-first search
    let best = null;
    const pick = [], search = (i, moved, distance) => {
      if (best && (moved > best.moved || (moved === best.moved && distance >= best.distance))) return;
      if (i === shown.length) { best = { ways: [...pick], moved, distance }; return; }
      for (const way of shown[i].ways) {
        if (!pick.every((w, j) => clear(shown[i].box, way[1], shown[j].box, w[1], 10))) continue;
        pick.push(way);
        search(i + 1, moved + (way[0] ? 1 : 0), distance + Math.abs(way[1]));
        pick.pop();
      }
    };
    search(0, 0, 0);
    // the way they sit now, with 2 px
    const kept = this.labelsHidden ? null : shown.map((s) => s.ways.find(([w]) => w === s.way));
    const keeps = kept?.every(Boolean) && kept.every((a, i) => kept.every((b, j) => j <= i || clear(shown[i].box, a[1], shown[j].box, b[1], 2)));
    const keptMoved = keeps ? kept.filter(([w]) => w).length : Infinity;
    const chosen = best && best.moved < keptMoved ? best.ways : keeps ? kept : best?.ways;
    this.labelsHidden = !chosen;
    this.labelWay = {};
    shown.forEach((s, i) => {
      const [way] = chosen?.[i] ?? [""];
      this.labelWay[s.el.id] = way;
      // every row lines up the same way on the leader
      for (const r of s.rows) {
        const dx = way === "start" ? s.x - margin - r.left : way === "middle" ? s.x - (r.left + r.right) / 2
          : way === "end" ? s.x + margin - r.right : 0;
        this.nudgeTo(s.el.id, rowKey(s.el.id, r.row), dx / scale);
      }
      const opacity = chosen ? "" : "0";
      if (s.el.style.opacity === opacity) return;
      for (const part of [s.el, ...s.parts]) {
        part.style.transition = "opacity .3s";
        part.style.opacity = opacity;
      }
    });
  }

  // A label eases to its new side of its leader (picture units), apart from its slide with the part.
  nudgeTo(id, key, to) {
    const n = (this.nudge ??= {})[key] ??= { now: 0, to: 0, id };
    n.to = Math.round(to * 10) / 10;
    if (Math.abs(n.to - n.now) < .2 || this.nudging) { if (!this.nudging) { n.now = n.to; this.slideWith(id); } return; }
    let last = performance.now();
    const step = (t) => {
      const k = 1 - Math.exp(-Math.max(0, t - last) / 70);
      last = t;
      let moving = false;
      for (const [key, m] of Object.entries(this.nudge || {})) {
        if (m.now === m.to) continue;
        m.now = Math.abs(m.to - m.now) < .2 ? m.to : m.now + (m.to - m.now) * k;
        moving ||= m.now !== m.to;
        if (this.leadsUp) this.slideWith(m.id);
      }
      this.nudging = moving ? requestAnimationFrame(step) : 0;
    };
    this.nudging = requestAnimationFrame(step);
  }

  // Unfaded and back in the picture's own layout.
  unfadeLeads() {
    cancelAnimationFrame(this.nudging);
    this.nudging = 0;
    this.nudge = {};
    for (const { el } of this.leads || []) for (const id of LEADS_3D[el.id]?.label || [])
      for (const row of this.part(id)?.querySelectorAll?.("text") || []) row.style.translate = "";
    this.labelWay = {};
    this.labelsHidden = false;
    for (const { el } of this.leads || []) for (const id of [el.id, ...(LEADS_3D[el.id]?.label || [])]) {
      const part = this.part(id);
      if (part) part.style.opacity = part.style.transition = "";
    }
  }

  // The readings, the weather and the sky, for the scene (kept for one made later). Watts; positive battery power
  // gives out, positive grid power comes in. The snow falls from the card's own layer when it can.
  sceneUpdate(patch) {
    const { weather } = this.sceneState ?? {};
    this.sceneState = { ...this.sceneState, ...patch };
    this.scene?.update(patch);
    if (this.scene && ("fillBox" in patch || "weather" in patch && patch.weather !== weather)) this.sampleSoon(50);
  }

  // density: the lower density "auto" settled on before asking, if any
  setLevel(level, density) {
    const prev = this.level;
    this.level = level;
    const cap = level === "high" && density ? density : LEVELS[level].cap;
    this.svg.classList.toggle("ef-lite", level !== "high");
    this.svg.classList.toggle("ef-low", level === "low");
    if (cap !== this.densityCap || prev !== level) {
      this.densityCap = cap;
      this.shimmer?.place();
      this.pulses?.place();
      this.pulses?.sync();  // the frame rate goes with the detail
    }
    this.syncFallbackDashes();
    if ("celsius" in this) this.temperature(this.celsius);
  }

  // Materialize the full stack only for the higher-detail SVG fallback. The GPU uses the shared profile.
  syncFallbackDashes() {
    const full = !this.suspended && this.level !== "low" && this.svg.classList.contains("ef-no-gl");
    if (full === !!this.fullDashes) return;
    this.fullDashes = full;
    for (const seed of this.svg.querySelectorAll(".ef-flow .ef-p10")) {
      const parent = seed.parentNode;
      if (full) {
        const retained = [...parent.querySelectorAll(".ef-pulse")];
        let next = 0;
        for (let n = 1; n <= this.pulseProfile.lengths.length; n++) {
          if (retained[next]?.classList.contains(`ef-p${n}`)) { next++; continue; }
          const dash = seed.cloneNode(false);
          dash.setAttribute("class", `ef-pulse ef-p${n}`);
          parent.insertBefore(dash, retained[next] || null);
        }
      } else {
        for (const dash of parent.querySelectorAll(".ef-pulse:not(.ef-p10):not(.ef-p25):not(.ef-p40):not(.ef-p51)")) dash.remove();
      }
    }
  }

  // Watched only while there is something to judge and nothing chosen yet.
  watchFrames() {
    const on = !this.chosen && !this.offer && !this.sceneNote && this.fine < 3 && this.pulsesRun();
    if (on) this.watch.start();
    else this.watch.stop();
  }

  frameVerdict(poor) {
    if (!poor) { this.fine++; this.watchFrames(); return; }
    this.fine = 0;
    if ((devicePixelRatio || 1) > LOW_DENSITY && !(this.densityCap <= LOW_DENSITY)) remember({ density: LOW_DENSITY });
    else this.offerLevels();
  }

  // The question: three levels of detail, each tried on the picture as it is picked, kept with OK.
  offerLevels() {
    if (this.offer || this.chosen) return;
    const el = (tag, css, text) => {
      const e = document.createElement(tag);
      if (css) e.style.cssText = css;
      if (text) e.textContent = text;
      return e;
    };
    const offer = this.offer = el("div", "position:absolute;left:50%;top:10px;transform:translateX(-50%);z-index:2;"
      + "width:max-content;max-width:calc(100% - 20px);box-sizing:border-box;padding:9px 10px 9px 14px;border-radius:14px;"
      + "background:rgba(18,19,21,.92);color:#f1f1f1;font:13px/1.3 system-ui,-apple-system,sans-serif;"
      + "text-align:left;box-shadow:0 3px 14px rgba(0,0,0,.45)");
    offer.setAttribute("role", "dialog");
    offer.setAttribute("aria-label", say("Animation detail"));
    offer.append(el("div", "margin:0 0 6px", say("Animation looks choppy. Try less detail?")));
    const row = el("div", "display:flex;align-items:center;gap:12px;white-space:nowrap");
    const name = "ef-detail-" + Math.random().toString(36).slice(2);
    for (const level of ["high", "medium", "low"]) {
      const option = el("label", "display:flex;align-items:center;gap:5px;cursor:pointer");
      const radio = el("input", "margin:0;accent-color:#f1f1f1;width:15px;height:15px");
      Object.assign(radio, { type: "radio", name, value: level, checked: level === "medium" });
      option.append(radio, say(LEVELS[level].label));
      row.append(option);
    }
    const ok = el("button", "margin-left:4px;border:0;border-radius:12px;padding:5px 16px;"
      + "font:inherit;font-weight:600;cursor:pointer;background:#f1f1f1;color:#111", "OK");
    ok.type = "button";
    row.append(ok);
    offer.append(row);
    // its own taps: not a tap on the picture
    for (const type of ["click", "pointerdown", "pointerup", "mousedown", "mouseup", "touchstart", "touchend"]) {
      offer.addEventListener(type, (e) => e.stopPropagation());
    }
    offer.addEventListener("change", (e) => { this.trial = e.target.value; this.applyEffects(); });
    ok.addEventListener("click", () => {
      const level = this.trial;
      this.closeOffer();
      remember({ level });
    });
    const host = this.svg.parentNode;
    positioned(host);
    host.append(offer);
    this.trial = "medium";
    this.applyEffects();
  }

  closeOffer() {
    this.offer?.remove();
    this.offer = null;
    this.trial = null;
  }

  // While the system asks for reduced motion the pulses stand still, which looks broken unless it is said why.
  // Shown until it is dismissed on this device (every card on the page follows) or Reduce Motion is switched off.
  motionHint() {
    const wanted = this.motion?.matches && !remembered().motionHintSeen && !this.sceneNote;
    if (!wanted) { this.hint?.remove(); this.hint = null; return; }
    if (this.hint) return;
    const hint = this.hint = document.createElement("div");
    hint.style.cssText = "position:absolute;left:50%;bottom:10px;transform:translateX(-50%);z-index:2;"
      + "width:max-content;max-width:calc(100% - 20px);box-sizing:border-box;padding:9px 10px 9px 14px;border-radius:14px;"
      + "background:rgba(18,19,21,.92);color:#f1f1f1;font:13px/1.35 system-ui,-apple-system,sans-serif;"
      + "text-align:left;box-shadow:0 3px 14px rgba(0,0,0,.45);display:flex;align-items:center;gap:12px";
    hint.setAttribute("role", "note");
    const text = document.createElement("div");
    const path = theLocale().language === "en" && motionSettingsPath(navigator.userAgent, navigator.platform, navigator.maxTouchPoints);
    const where = document.createElement("b");
    where.textContent = path || say("your device's accessibility settings");
    where.style.fontWeight = "600";
    const [before, after] = say("Energy pulses are paused because Reduce Motion is on. To see them move, turn it off in {where}.").split("{where}");
    text.append(before, where, after);
    const ok = document.createElement("button");
    ok.type = "button";
    ok.textContent = say("Got it");
    ok.style.cssText = "flex:none;border:0;border-radius:12px;padding:5px 14px;font:inherit;font-weight:600;"
      + "cursor:pointer;background:#f1f1f1;color:#111";
    hint.append(text, ok);
    // its own taps: not a tap on the picture
    for (const type of ["click", "pointerdown", "pointerup", "mousedown", "mouseup", "touchstart", "touchend"]) {
      hint.addEventListener(type, (e) => e.stopPropagation());
    }
    ok.addEventListener("click", () => remember({ motionHintSeen: true }));
    const host = this.svg.parentNode;
    positioned(host);
    host.append(hint);
  }

  // A battery's line: power, which way it flows (▼ out of the battery, ▲ into it) and its charge. One that stands for
  // several shows instead what one of them charges another with (`passed`), with ⇄ before it.
  battery(key, watts, soc, passed = 0) {
    const w = passed ? 0 : flow(watts), swap = this.part(`ef-${key}-swap`);
    if (swap) {
      this.attr(swap, "display", passed ? "inline" : "none");
      this.attr(this.part(`ef-${key}-dir`), "display", passed ? "none" : "inline");
      // What follows a mark goes back down to the line by as much as the mark stands above it.
      for (const [id, dx, dy] of [[`ef-${key}`, passed ? 9 : 0, passed ? 4 : 0], [`ef-${key}-soc`, passed ? 16 : 7, passed ? 0 : 6]]) {
        this.attr(this.part(id), "dx", dx);
        this.attr(this.part(id), "dy", dy);
      }
    }
    this.text(`ef-${key}`, kw(passed || watts), !w && !passed);
    const dir = this.part(`ef-${key}-dir`);
    const arrow = w < 0 ? "▲" : "▼";
    if (dir.textContent !== arrow) dir.textContent = arrow;
    this.attr(dir, "fill-opacity", w ? 1 : 0);  // kept in the line, so the numbers don't jump sideways
    this.text(`ef-${key}-soc`, missing(soc) ? "–" : `${Math.round(soc)}%`, null);
    // The lit strip on the battery's side is as tall as its charge.
    const strip = this.part(`ef-${key}-level`);
    const [backFoot, frontFoot, frontTop, backTop] = strip.dataset.full.split(" ").map((p) => p.split(",").map(Number));
    const share = Math.max(0, Math.min(1, (soc ?? 0) / 100));
    const up = (a, b) => `${(a[0] + (b[0] - a[0]) * share).toFixed(1)},${(a[1] + (b[1] - a[1]) * share).toFixed(1)}`;
    this.attr(strip, "points", `${backFoot} ${frontFoot} ${up(frontFoot, frontTop)} ${up(backFoot, backTop)}`);
  }

  // A lane's moving pulse: "out" runs away from the source (towards the house), "in" back into it; none = idle.
  pulse(lane, way, color) {
    const el = this.part(`ef-f-${lane}`);
    this.attr(el, "data-flow", way || "off");
    if (color) el.style.setProperty("--ef-flow-color", color);
    else el.style.removeProperty("--ef-flow-color");
  }

  // A lane on the wall is there only while power runs in it. It fades and slides half a place as it comes and
  // goes (CSS transitions in the svg); `place` is how many lanes down from its drawn position it sits.
  // stay: the lane is drawn when idle too (the batteries'), with no pulses on it. withPulse false: the caller sets
  // the lane's pulses itself (turnLanes).
  line(lane, way, place = 0, color, stay = false, withPulse = true) {
    const el = this.part(`ef-l-${lane}`), gone = !way && !stay;
    el.classList.toggle("ef-gone", gone);
    el.style.transform = `translateY(${(gone ? place - 0.5 : place) * LANE_GAP}px)`;
    if (!gone && withPulse) this.pulse(lane, way, color);
    // A lane on its way out keeps its pulses while it fades, then they stop: hidden, they would still be animated
    // (and drawn, at no opacity, on the pulse layer).
    // Armed once as the lane goes, so readings coming in while it fades do not keep putting it off.
    this.goneTimers ??= {};
    if (!gone) {
      clearTimeout(this.goneTimers[lane]);
      delete this.goneTimers[lane];
    } else if (!this.goneTimers[lane] && this.part(`ef-f-${lane}`).dataset.flow !== "off") {
      this.goneTimers[lane] = setTimeout(() => {
        delete this.goneTimers[lane];
        if (!el.classList.contains("ef-gone")) return;
        this.pulse(lane, false);
        this.pulses?.update();
        this.restAgain();
      }, LANE_FADE);
    }
  }

  // The grid pipe's sources, [way, colour] each. Up to four share the one lane by taking turns: each flow carries
  // every n-th pulse (--ef-turns in the svg). A change in their number restarts the beat, as iOS Safari would
  // otherwise keep the old timing.
  gridLanes(flows) {
    GRID_FLOWS.forEach((name, i) => {
      const [way, color] = flows[i] || [];
      const el = this.part(`ef-f-${name}`);
      el.style.setProperty("--ef-turns", flows.length);
      el.style.setProperty("--ef-turn", i);
      this.pulse(name, i < flows.length && way, color);
    });
    if (flows.length === this.gridTurns) return;
    this.gridTurns = flows.length;
    this.restartBeats();
  }

  // A flow taking turns with others on one line: every `turns`-th pulse, shifted by `turn`.
  turnStyle(name, turns, turn) {
    const el = this.part(`ef-f-${name}`);
    if (turns > 1) { el.style.setProperty("--ef-turns", turns); el.style.setProperty("--ef-turn", turn); }
    else { el.style.removeProperty("--ef-turns"); el.style.removeProperty("--ef-turn"); }
  }

  // Something charged from several sources (the car, a battery): one flow per source (up to four), taking turns on
  // its line, in their colours.
  turnLanes(names, way, colors) {
    const flows = way ? colors.slice(0, names.length) : [];
    names.forEach((name, i) => {
      this.turnStyle(name, flows.length, i);
      this.pulse(name, i < Math.max(1, flows.length) && way, flows[i] || colors[0]);
    });
    this.turns ??= {};
    const turns = Math.max(1, flows.length);  // none or one: the same timing
    if (turns === this.turns[names[0]]) return;
    this.turns[names[0]] = turns;
    this.restartBeats();
  }

  updatePulseCadence() {
    let incoming = 0, outgoing = 0;
    for (const { lane, length, junctionEnd } of this.cadenceRoutes) {
      const way = lane.dataset.flow;
      if (way === "off" || lane.closest(".ef-gone")) continue;
      if ((way === "out") === junctionEnd) incoming = Math.max(incoming, length);
      else outgoing = Math.max(outgoing, length);
    }
    // The longest incoming run starts as the longest outgoing run finishes its trip.
    const distance = Math.max(SHORTEST_CYCLE, incoming + outgoing);
    if (distance === this.cycleDistance) return;
    const now = document.timeline?.currentTime ?? performance.now();
    // Keep the pulses where they are: the beat is PULSE_SPEED units a second since beatStart. Where it is within the
    // cycle stays, and so does which cycle it is, counted up to 12 (every turn count, 2 to 4, divides it), so a pipe
    // whose sources take turns does not jump to its first colour.
    if (this.cycleDistance) {
      const beat = (now - this.beatStart) * PULSE_SPEED / 1000, cycles = Math.floor(beat / this.cycleDistance) % 12;
      const kept = cycles * distance + (beat % this.cycleDistance) % distance;
      this.beatStart = now - kept * 1000 / PULSE_SPEED;
    }
    this.svg.style.setProperty("--ef-cycle-distance", distance);
    this.svg.style.setProperty("--ef-cycle-period", `${distance / PULSE_SPEED}s`);
    // Restarted, not just retimed: iOS Safari keeps a running animation's old duration and end value when the
    // custom properties behind them change.
    this.cycleDistance = distance;
    this.restartBeats();
  }

  // The svg's own beat animations start again (see updatePulseCadence): once per update, however many asked, and
  // not at all while the pulse layer draws the pulses (each restart restyles the whole picture).
  restartBeats() { this.beatsDirty = true; }

  // Not while the 3D scene is up: the picture is unseen and still under it, and a restart restyles all of it. Left to
  // do, it is done as the picture comes back (sceneSwap).
  flushBeats() {
    if (!this.beatsDirty || this.scene) return;
    this.beatsDirty = false;
    if (this.svg.classList.contains("ef-gl")) return;
    this.svg.classList.add("ef-restart");
    this.svg.getBoundingClientRect();
    this.svg.classList.remove("ef-restart");
  }

  // Every wire runs its own beat animation (cheaper than one on the whole picture); they all take their time from
  // the one clock, so a wire that appears joins in step with the others.
  alignBeats() {
    if (this.scene || this.svg.classList.contains("ef-gl")) return;  // nothing of the picture's moves under the scene
    if (!this.svg.getAnimations || !this.cycleDistance) return;
    const now = document.timeline?.currentTime ?? performance.now();
    for (const a of this.svg.getAnimations({ subtree: true })) {
      if (!a.animationName?.endsWith("-beat")) continue;
      // a flow taking turns (the grid pipe, the car's cable, a battery's pipe, a shared house line) has its own count
      const turns = a.animationName === "ef-grid-beat" ? Number(a.effect?.target?.style.getPropertyValue("--ef-turns")) || 1 : 1;
      a.currentTime = (now - this.beatStart) % (turns * this.cycleDistance * 1000 / PULSE_SPEED);
    }
  }

  light(name, body, brightness) {
    const el = this.part(`ef-${name}`);
    el.style.opacity = brightness;
    if (!body || !brightness) return;
    const height = Math.sin(Math.max(0, body.altitude) * Math.PI / 180);
    this.attr(el, "transform", `translate(${skyX(body.progress)} ${125 - height * 89})`);
  }

  panelReflection(name, body, reflection) {
    this.attr(this.part(`ef-${name}-shine`), "opacity", reflection);
    const coating = this.part(`ef-${name}-coating-glint`);
    const fold = this.part(`ef-${name}-fold-glint`);
    this.attr(coating, "opacity", Math.min(1, reflection * 1.28));
    this.attr(fold, "opacity", Math.min(1, reflection * 1.10));
    if (!body || !reflection) return;
    const height = Math.sin(Math.max(0, body.altitude) * Math.PI / 180);
    const bodyX = skyX(body.progress);
    // Project the moving light onto the inclined glass, then onto the lower metal fold.
    const glintX = bodyX + 117;
    const glassY = 610 - .202 * glintX - 49 * height;
    const foldX = glintX + 42;
    const foldY = 855 - .22334 * foldX;
    this.attr(coating, "transform", `translate(${glintX} ${glassY})`);
    this.attr(fold, "transform", `translate(${foldX} ${foldY})`);
    // Follow the front array's centre line, with the solar glint just to the right of the disc.
    const solar = name === "sun";
    const x = solar ? bodyX + 10 : bodyX;
    const y = 682.55 - .215 * x - 10 * height;
    const centre = `translate(${x} ${y})`;
    const softShape = "matrix(1 -.215 .33 .52 0 0)";
    const shape = solar ? `rotate(86) scale(.67 ${.16 + .05 * height})` : softShape;
    this.attr(this.part(`ef-${name}-reflection`), "gradientTransform", `${centre} ${shape}`);
    if (solar) this.attr(this.part("ef-sun-sheen"), "gradientTransform", `${centre} ${softShape}`);
  }

  updateSky(sky, weather) {
    const { sun, moon } = sky || {};
    const day = sun ? sun.altitude >= HORIZON : true;
    if (day) this.svg.removeAttribute("data-time");
    else this.attr(this.svg, "data-time", "night");

    const visibility = (SKY_VISIBILITY[weather] || 0) * (1 - .9 * (this.storm || 0));
    const altitude = sun?.altitude ?? 90;
    this.svg.style.setProperty("--ef-darkness", 1 - smoothstep(-13, 10, altitude));
    // Christmas lights are either on or off: on once the sun is a few degrees down, like a timer switch.
    this.svg.classList.toggle("ef-xmas-lit", festiveLights(sky));
    this.svg.style.setProperty("--ef-starlight", 1 - smoothstep(-14, -5, altitude));
    const twilight = smoothstep(-13, -3, altitude) * (1 - smoothstep(-2, 8, altitude));
    this.svg.style.setProperty("--ef-twilight", twilight * visibility);
    // the dawn and dusk colours across the sky: through cloud too, fainter, and caught by the clouds themselves; little
    // in rain
    const rainy = ["drizzle", "rain", "heavy", "storm"].includes(weather);
    this.svg.style.setProperty("--ef-dusk", twilight * Math.min(1, .35 + visibility));
    const veil = weather === "clear" ? 0 : twilight * (rainy ? .35 : 1 - .5 * visibility);
    this.svg.style.setProperty("--ef-dusk-veil", veil);
    // over the drifting clouds it would be painted again with them every frame: out of the way while it is not seen
    this.attr(this.part("ef-dusk-veil"), "display", veil > .005 ? "inline" : "none");
    if (sun && twilight) this.attr(this.part("ef-twilight"), "cx", skyX(sun.progress));

    const sunlight = sun ? visibility * smoothstep(HORIZON, 4, altitude) : 0;
    const sunHeight = Math.sin(Math.max(0, altitude) * Math.PI / 180);
    this.light("sun", sun, sunlight);
    // its glare (see skies.js): warmer as it sinks; the rays, the halo and the lens's ghosts only under a clear sky
    this.sunGlare = sun && sunlight > .02 ? { x: skyX(sun.progress), y: 125 - sunHeight * 89, light: sunlight,
      warm: 1 - smoothstep(2, 24, altitude), clear: smoothstep(.5, 1, visibility) } : null;

    const fraction = moon?.illuminated ?? 0;
    const moonlightKey = () => moon ? `${Math.round(skyX(moon.progress) / 8)},${Math.round(moon.altitude / 2)}` : "";
    const moonlight = moon ? visibility * (1 - smoothstep(-6, HORIZON, altitude)) * smoothstep(HORIZON, 2, moon.altitude) : 0;
    const moonBrightness = moonlight * Math.min(1, fraction * 45);
    this.light("moon", moon, moonBrightness);
    // Both arrays reference the same glints. Repainting their gradients at every slider step is costly.
    const reflect = () => {
      this.panelReflection("sun", sun, sunlight * (.45 + .35 * sunHeight));
      this.panelReflection("moon", moon, moonlight * fraction ** 1.5 * .2);
    };
    clearTimeout(this.reflectionTimer);
    if (this.level === "low" && this.skyKey !== undefined) this.reflectionTimer = setTimeout(reflect, 400);
    else reflect();
    // The shimmer's snapshot is taken again once the sky looks different: the sun or moon a few units on, or the
    // light a step brighter or darker. Coarse enough that a live card, whose sky creeps, takes a new one about
    // every five minutes at the most; a jump in time (the lab's slider) takes one at once.
    const step = (v) => Math.round(v * 20);
    this.skyKey = [step(1 - smoothstep(-13, 10, altitude)), step(twilight * visibility), step(sunlight),
      sun && sunlight ? `${Math.round(skyX(sun.progress) / 8)},${Math.round(altitude / 2)}` : "",
      step(moonBrightness), moonBrightness ? moonlightKey() : ""].join(",");
    if (!moonBrightness) return;

    // The limb is a semicircle, and the terminator is an ellipse whose width follows the illuminated fraction.
    const r = MOON_RADIUS, terminator = r * Math.abs(1 - 2 * fraction);
    const phase = this.part("ef-moon-phase");
    this.attr(phase, "d", `M0 ${-r}A${r} ${r} 0 0 1 0 ${r}A${terminator} ${r} 0 0 ${+(fraction > .5)} 0 ${-r}Z`);
    this.attr(phase, "transform", `rotate(${moon.tilt})`);
    this.attr(this.part("ef-moon-halo"), "opacity", .3 * fraction ** .65);
    const title = this.part("ef-moon-title");
    const label = say("Moon, {percent} illuminated", { percent: `${Math.round(fraction * 100)}%` });
    if (title.textContent !== label) title.textContent = label;
  }

  // Readings in watts: solar, home, grid (+ import, − export), battery1/battery2 { power (+ gives out, − charges), soc }.
  // weather is one of WEATHERS; sky is energySky()'s result, or null for a plain daytime sky; time (ms) is the moment
  // shown, for the seasonal decorations; temperature (°C) brings heat shimmer or frost. noReadings: the host has asked
  // and there are none, so a loading 3D scene shows with dashes rather than waiting for them.
  update(state) {
    if (!this.readingsIn && (state.noReadings
      || [state.solar, state.grid, state.home, state.battery1?.power, state.battery2?.power].some((v) => !missing(v)))) {
      this.readingsIn = true;
      this.showLoad();
    }
    const cfg = this.cfg, color = this.colors;
    const b1 = cfg.battery1.show ? state.battery1 || {} : {}, b2 = cfg.battery2.show ? state.battery2 || {} : {};
    const solar = cfg.solar.show ? Math.max(0, flow(state.solar)) : 0;
    const offgrid = state.offgrid ?? cfg.offgrid ?? false;
    this.svg.classList.toggle("ef-offgrid", offgrid);
    const outage = offgrid && state.gridVoltage === 0;
    this.svg.classList.toggle("ef-grid-outage", outage);
    const gridPower = offgrid ? 0 : state.grid;
    const b1w = flow(b1.power), b2w = flow(b2.power), grid = flow(gridPower);
    let home = state.home;
    // Home worked out from the others only when every part in the picture has a reading: with one sensor unavailable
    // the sum would be wrong, so home shows a dash too. The car is apart from home: what it takes (+) or gives (−)
    // is set aside first, when there is a reading for it.
    const evEnabled = cfg.ev?.show !== false;
    const evReading = evEnabled ? state.ev : null;
    const evSoc = evEnabled ? state.evSoc : null;
    // A car with a sensor set up counts even when its reading is unavailable (then home is unknown too).
    const carIn = evEnabled && (cfg.ev?.entity || !missing(evReading)) ? (missing(evReading) ? null : -evReading) : false;
    const inputs = [gridPower, cfg.solar.show && state.solar, cfg.battery1.show && (b1.partial ? null : b1.power),
      cfg.battery2.show && b2.power,
      carIn].filter((v) => v !== false);
    if (missing(home) && inputs.every((v) => !missing(v))) {
      home = Math.max(0, inputs.reduce((sum, v) => sum + v, 0));
    }
    this.text("ef-solar", kw(missing(state.solar) ? null : Math.max(0, state.solar)), !solar);
    this.text("ef-home", kw(home), !flow(home));
    this.text("ef-grid", outage ? say("Grid outage") : offgrid ? say("Off-grid") : kw(gridPower), !grid && !offgrid);
    // The garage is on or off in the config: on, its shutter is up and the car shows, charging or not. The EV label
    // shows whenever there is a power or charge reading for the car (0 kW still shows its charge), the garage shut
    // too: then it points at the door.
    const ev = missing(evReading) ? 0 : flow(evReading);
    const evShow = !(missing(evReading) && missing(evSoc));
    const open = state.garage ?? cfg.garage === "open";
    this.svg.classList.toggle("ef-lights-off", state.lights === false);
    if (open !== this.svg.classList.contains("ef-garage-open") && !this.svg.classList.contains("ef-still")) {
      this.svg.classList.add("ef-garage-moving");  // drawn live while it moves (see .ef-baked)
      clearTimeout(this.garageMoving);
      this.garageMoving = setTimeout(() => {
        this.svg.classList.remove("ef-garage-moving");
        // the cable's pulses were held back while the shutter moved: the pulse layer looks again
        for (const piece of this.pulses?.pieces || []) piece.key = null;
        this.pulses?.update();
        this.alignBeats();  // the svg's own pulses, where they draw them, start in step
        this.restAgain();
      }, GARAGE_MOVES);
    }
    this.svg.classList.toggle("ef-garage-open", open);
    this.svg.classList.toggle("ef-ev-on", evShow);
    this.text("ef-ev", kw(evReading), !ev);
    const evDir = this.part("ef-ev-dir"), evArrow = ev < 0 ? "▼" : "▲";  // as on the batteries: ▲ charges, ▼ gives out
    if (evDir.textContent !== evArrow) evDir.textContent = evArrow;
    this.attr(evDir, "fill-opacity", ev ? 1 : 0);  // kept in the line, so the charge doesn't jump sideways
    this.text("ef-ev-soc", missing(evSoc) ? "" : `${Math.round(evSoc)}%`, null);
    this.battery("b1", b1.power, b1.soc, batteryToBattery(b1, { solar, grid, ev }));
    this.battery("b2", b2.power, b2.soc);
    this.extras(state.extras || []);

    // Who feeds what (see allocateFlows): the house takes discharging batteries, V2H and the grid before solar so
    // solar goes to export and charging first.
    const evOn = !missing(evReading) && ev !== 0;
    const { fed, exporters, lineFrom, toGrid, toB1, toB2, toEv } = allocateFlows(
      { solar, b1: b1w, b2: b2w, grid, ev: evOn ? ev : 0, home }, color);
    // Charging from several sources, their pulses take turns on the line, as on the grid pipe; giving power out, its
    // own colour.
    const mix = (fed) => (fed.from.length > 1 ? fed.from.map((k) => color[k]) : [fed.color]);
    // The car is like a battery: "in" charges it. Its cable shows only with the shutter up (hidden while it moves);
    // what it gives out still shows where it goes (the house, the street, a battery), the shutter down or not.
    this.turnLanes(EV_FLOWS, evOn && open && (ev > 0 ? "in" : "out"), toEv ? mix(toEv) : [false]);
    this.pulse("solar", solar && "out");
    const bWay = (w) => (w > 0 ? "out" : w < 0 && "in");
    this.line("b1", bWay(b1w), 0, null, true, false);
    this.line("b2", bWay(b2w), 0, null, true, false);
    this.turnLanes(B1_FLOWS, bWay(b1w), b1w < 0 ? mix(toB1) : [false]);
    this.turnLanes(B2_FLOWS, bWay(b2w), b2w < 0 ? mix(toB2) : [false]);
    if (grid < 0) this.gridLanes(exporters.length ? exporters.map((k) => ["out", color[k]]) : [["out", toGrid]]);
    else this.gridLanes([[grid > 0 && "in"]]);  // the grid's "in" is into the house
    // From the meter box on to the house, top to bottom: solar, battery 1, battery 2, grid, the car - one lane for
    // each that feeds it, in places -1 (above battery 1's pipe) to 2 (the lowest the box's face covers). The
    // batteries' lanes run straight through the box (battery 1 place 0, battery 2 place 1), the others stack on
    // them. With nothing feeding the house its line still shows: the grid's lane, idle.
    const count = Object.values(fed).filter(Boolean).length;
    const { places, share } = housePlaces(fed, !b1w && !!b2w);
    // Idle and one source feeding the house swap with no fade or slide, either way.
    const swap = (this.houseCount === 0 && count === 1) || (this.houseCount === 1 && count === 0);
    this.svg.classList.toggle("ef-swap", swap && !this.svg.classList.contains("ef-still"));
    this.houseCount = count;
    // Sharing: the batteries take turns on battery 1's line, battery 2's own rail hidden. Battery 2's line keeps that
    // while it fades out, so its rail does not flash up over battery 1's.
    if (share !== this.sharedHouse) {
      this.sharedHouse = share;
      this.turnStyle("h1", share ? 2 : 1, 0);
      this.restartBeats();
    }
    if (fed.b2) {
      this.turnStyle("h3", share ? 2 : 1, 1);
      this.part("ef-l-h3").classList.toggle("ef-shared", share);
    }
    this.line("h1", fed.b1 && "out", places.b1, color.b1);
    this.line("h2", fed.solar && "out", places.solar, color.solar);
    this.line("h3", fed.b2 && "out", places.b2, color.b2);
    this.line("h4", fed.grid && "out", places.grid, color.grid, count === 0);
    this.line("h5", fed.ev && "out", places.ev, color.ev);
    this.updatePulseCadence();
    this.flushBeats();
    this.alignBeats();

    // Festive decorations from 6 December to 6 January, unless switched off in the config (festive) or by a tap.
    const festive = cfg.festive !== false && christmasSeason(state.time);
    this.svg.classList.toggle("ef-christmas", festive);
    this.svg.classList.toggle("ef-xmas-off", state.decorations === false);  // fades away (see the svg)

    const weather = WEATHERS.includes(state.weather) ? state.weather : "cloudy";
    this.rawWeather = weather;
    this.attr(this.svg, "data-weather", PICTURE_WEATHER[weather]);
    this.sceneUpdate({
      festive, bulbs: festive && state.decorations !== false && state.lights !== false && festiveLights(state.sky),
      beatStart: this.beatStart, cycleDistance: this.cycleDistance,
      garage: open, ev: carIn === false && missing(evSoc) ? null : ev, evBox: evShow,
      evColor: rgb(toEv?.color ?? color.ev)?.map(c => c/255),
      weather, sky: state.sky || undefined, solar, grid, lineFrom, offgrid,
      fed, home: count ? (missing(home) ? FLOW_MIN : home) : 0,
      battery1: { soc: b1.soc ?? 0, power: b1w }, battery2: { soc: b2.soc ?? 0, power: b2w }, wind: state.wind || null,
    });
    // { speed (m/s), from (degrees), gust (m/s, if given) }: leans the rain, blows the drops on the glass, drives the
    // snow and the clouds; past a gale, snow is a blizzard that hides the sun and the moon
    this.wind = state.wind || null;
    const storm = weather === "snow" ? windStorm(this.wind) : 0;
    // by what it says, not which object: a page that works the sky out afresh for every reading sends a new one each time
    const sky = state.sky ? JSON.stringify(state.sky) : "";
    if (sky !== this.lastSky || weather !== this.lastSkyWeather || storm !== this.storm) {
      this.storm = storm;
      this.updateSky(state.sky, weather);
      this.lastSky = sky;
      this.lastSkyWeather = weather;
    }
    this.temperature(state.temperature);
    // The pulses on the GPU where the browser can; otherwise the svg's own stay.
    // Made once the picture is on the page: Home Assistant sends the first readings before that, when the dashes have
    // no computed lengths, opacities or colours yet and the pulses would be measured as nothing (issue #1).
    if (this.svg.isConnected) this.updatePulses();
    // A new look (weather, heat) is judged afresh.
    const look = lookKey(this.svg);
    if (look !== this.watchedLook) { this.watchedLook = look; this.fine = 0; this.watchFrames(); }

    this.mirrorLabels();  // the labels take the root's classes now, before the layout below
    this.alignLabels();  // the readings changed the labels' widths
    if (this.svg.classList.contains("ef-swap")) {
      this.svg.getBoundingClientRect();  // the house lines swapped with transitions off
      this.svg.classList.remove("ef-swap");
    }
    if (this.svg.classList.contains("ef-still")) {
      this.svg.getBoundingClientRect();  // lays the lanes out where they are before transitions are switched on
      this.svg.classList.remove("ef-still");
    }
    this.mirrorLabels();
    this.restAgain();
  }

  updatePulses() {
    if (this.scene) {  // the scene draws its own
      this.pulses?.destroy();
      this.pulses = null;
      return;
    }
    if (!this.pulses && typeof WebGLRenderingContext === "function") {
      this.svg.classList.remove("ef-no-gl");
      this.syncFallbackDashes();
      this.pulses = new PulseRenderer(this);
    }
    this.svg.classList.toggle("ef-no-gl", !this.pulses || !!this.pulses.failed);
    this.syncFallbackDashes();
    this.pulses?.update();
  }

  // Animations started while the picture rests (by readings, or by a timer below once a slide is over) pause too.
  restAgain() {
    if (!this.pulsesRun() || this.scene) this.syncAnimations(true);  // under the 3D scene the picture is unseen
  }

  // Home's other loads (pool, A/C...), listed above its label: [{ name, power (W), entity }]. A load drawing less than
  // FLOW_MIN folds away and unfolds again when it starts (an unavailable one stays, with a dash). More than EXTRA_ROWS
  // scroll; scrolling past either end goes on to the page. The edge with more rows beyond it fades out.
  extras(list) {
    const box = this.part("ef-extras"), rows = box.firstElementChild;
    const key = JSON.stringify(list.map((e) => [e.name, e.entity || ""]));
    const fresh = key !== this.extrasKey;
    if (fresh) {
      this.extrasKey = key;
      rows.replaceChildren(...list.map((e) => {
        const row = document.createElement("div"), name = document.createElement("span"), value = document.createElement("span");
        row.className = "ef-extra";
        if (e.entity) row.dataset.entity = e.entity;
        name.className = "ef-extra-name";
        name.textContent = capitals(e.name);
        name.title = String(e.name ?? "");
        value.className = "ef-extra-val";
        row.append(name, value);
        return row;
      }));
      const height = Math.min(list.length, EXTRA_ROWS) * EXTRA_ROW;
      this.attr(box, "y", EXTRA_BOTTOM - height);
      this.attr(box, "height", height);
      if (list.length) box.removeAttribute("display");
      else box.setAttribute("display", "none");
      if (!this.extrasScroll) {
        this.extrasScroll = () => this.fadeExtras();
        rows.addEventListener("scroll", this.extrasScroll, { passive: true });
        rows.addEventListener("transitionend", this.extrasScroll);
        this.scrollExtrasBy(rows);
      }
    }
    list.forEach((e, i) => {
      const value = rows.children[i].lastElementChild, text = kw(e.power);
      if (value.textContent !== text) value.textContent = text;
      rows.children[i].classList.toggle("ef-extra-off", !missing(e.power) && !flow(e.power));
    });
    // New rows start folded or not, with no animation: nothing above reads the layout before this.
    if (fresh) rows.scrollTop = 0;
    this.fadeExtras();
  }

  // The list is overflow:hidden (Safari draws nothing of a natively scrolling foreignObject), so wheel and touch move
  // it here. At an end the gesture goes on to the page; a touch settles on a whole row.
  scrollExtrasBy(rows) {
    const room = (dy) => dy < 0 ? rows.scrollTop > 0 : rows.scrollTop < rows.scrollHeight - rows.clientHeight - 1;
    const units = () => rows.clientHeight / (rows.getBoundingClientRect().height || rows.clientHeight || 1);
    rows.addEventListener("wheel", (e) => {
      const dy = e.deltaY * (e.deltaMode === 1 ? EXTRA_ROW : 1);
      if (!dy || !room(dy)) return;
      e.preventDefault();
      rows.scrollTop += dy * units();
    }, { passive: false });
    let lastY = null;
    rows.addEventListener("touchstart", (e) => { lastY = e.touches[0].clientY; }, { passive: true });
    rows.addEventListener("touchmove", (e) => {
      if (lastY === null) return;
      const y = e.touches[0].clientY, dy = lastY - y;
      if (!room(dy)) { lastY = null; return; }  // the rest of this touch scrolls the page
      e.preventDefault();
      lastY = y;
      rows.scrollTop += dy * units();
    }, { passive: false });
    rows.addEventListener("touchend", () => {
      lastY = null;
      rows.scrollTo?.({ top: Math.round(rows.scrollTop / EXTRA_ROW) * EXTRA_ROW, behavior: "smooth" });
    }, { passive: true });
  }

  fadeExtras() {
    const rows = this.part("ef-extras").firstElementChild;
    // The row cut by an edge with more beyond it fades (a mask did this, which Safari cannot draw in a foreignObject).
    // Measured on screen from the rows that are there: Safari loses a positioned list in a foreignObject (no offsetTop
    // to count from), and the folded rows' slide adds scroll room below that holds nothing.
    const box = rows.getBoundingClientRect();
    const shown = [...rows.children].map((row) => ({ row, r: row.getBoundingClientRect() })).filter((x) => x.r.height > 1);
    const above = shown.length > 0 && shown[0].r.top < box.top - 1;
    const below = shown.length > 0 && shown[shown.length - 1].r.bottom > box.bottom + 1;
    for (const row of rows.children) row.classList.remove("ef-extra-edge");
    for (const { row, r } of shown) {
      if ((above && r.top < box.top - 1) || (below && r.bottom > box.bottom + 1)) row.classList.add("ef-extra-edge");
    }
  }

  // Air temperature in °C, or nothing. The shimmer grows a little stronger with the heat.
  temperature(celsius) {
    this.celsius = celsius;
    const hot = !missing(celsius) && celsius > HOT && LEVELS[this.level].shimmer && !matchMedia(REDUCED_MOTION).matches && !this.scene;
    this.svg.classList.toggle("ef-hot", hot);
    const frost = missing(celsius) ? 0 : Math.max(0, Math.min(1, (FROST_START - celsius) / (FROST_START - FROST_FULL)));
    this.svg.classList.toggle("ef-frosty", frost > 0);
    // on the frost's own parts, not the root: a custom property on the root restyles every element of the picture
    const level = frost.toFixed(2), ground = missing(celsius) ? 0 : Math.max(0, Math.min(1, celsius / FROST_FULL)).toFixed(2);
    if (level !== this.frostShown) {
      this.frostShown = level;
      this.frostParts ??= [...this.svg.querySelectorAll(".ef-frost")];
      for (const el of this.frostParts) el.style.setProperty("--ef-frost", el.classList.contains("ef-rime") ? ground : level);
    }
    this.svg.classList.toggle("ef-thaw", !missing(celsius) && celsius > 0);  // snow melts as it lands
    this.frostLevel = frost;
    if (hot) {
      this.shimmer ??= new HeatShimmer(this.svg, this);
      this.shimmer.show(Math.min(8, 3 + (celsius - HOT) * .4));
    } else {
      this.shimmer?.hide();
    }
    this.winter();
    this.skies();
  }

  // Snow on the GPU on Medium and High (Low keeps the svg's still flakes).
  // The 3D scene uses the cold for the halo and panel sheen. Only the 2D picture frosts the glass.
  winter() {
    if (!this.svg.isConnected) return;
    const fancy = this.level !== "low";
    const snowing = fancy && this.svg.getAttribute("data-weather") === "snow";
    if (!fancy && this.snow) this.snowGone();
    if (snowing && !this.snow && !this.snowFailed && typeof WebGLRenderingContext === "function") {
      const snow = new WinterSnow(this);
      if (snow.failed) this.snowFailed = true;
      else this.snow = snow;
    }
    this.snow?.show(snowing, this.level, this.wind);
    this.sceneUpdate({ snowfall: this.snow && snowing ? 0 : 1, frost: this.frostLevel || 0, celsius: missing(this.celsius) ? null : this.celsius });
    // the svg's own flakes stop (and their animations with them) while the canvas draws the snow
    this.svg.classList.toggle("ef-gl-snow", !!this.snow && snowing);
    // past a gale, the blown snow of a blizzard under the flakes
    const blowing = !!this.snow && snowing && windStorm(this.wind) > 0;
    if (!fancy && this.blizzard) this.blizzardGone();
    if (blowing && !this.blizzard && !this.blizzardFailed) {
      const blizzard = new Blizzard(this);
      if (blizzard.failed) this.blizzardFailed = true;
      else this.blizzard = blizzard;
    }
    this.blizzard?.show(blowing, this.level, this.wind);
    const frost = this.scene ? 0 : this.frostLevel || 0;
    if (frost > 0 && !this.glass) this.glass = new GlassFrost(this);
    this.glass?.show(frost);
  }

  // The snow has faded away: its GPU context goes with it.
  snowGone() {
    this.snow?.destroy();
    this.snow = null;
    this.svg.classList.remove("ef-gl-snow");
  }

  // The blizzard's blown snow has faded away, or the GPU took its context back (then none again).
  blizzardGone() { this.blizzard?.destroy(); this.blizzard = null; }
  blizzardLost() { this.blizzard = null; this.blizzardFailed = true; }

  // The GPU took the snow's context back: the svg's flakes again, for good.
  snowLost() {
    this.snow = null;
    this.snowFailed = true;
    this.svg.classList.remove("ef-gl-snow");
  }

  // Clouds, rain and the sun's glare on the GPU (see skies.js): the clouds at every level (held still on Low, as the
  // svg's are), the rain and the glare on Medium and High only: Low keeps the svg's still streaks and its plain sun.
  // The glare is drawn once and held still.
  skies() {
    if (!this.svg.isConnected) return;
    const weather = this.svg.getAttribute("data-weather"), gl = typeof WebGLRenderingContext === "function";
    const cloudy = weather !== "clear" && !this.scene;  // the scene has clouds, rain and a Sun of its own
    if (cloudy && !this.clouds && !this.cloudsFailed && gl) {
      const clouds = new CloudSky(this);
      if (clouds.failed) this.cloudsFailed = true;
      else this.clouds = clouds;
    }
    this.clouds?.show(cloudy, this.level, this.lastSkyWeather, this.wind);
    // the svg's own clouds go (and their drift with them) while the canvas draws the sky's
    this.svg.classList.toggle("ef-gl-clouds", !!this.clouds && cloudy);
    const raining = this.level !== "low" && ["drizzle", "rain", "heavy", "storm"].includes(weather) && !this.scene;
    if (this.level === "low" && this.rain) this.rainGone();
    if (raining && !this.rain && !this.rainFailed && gl) {
      const rain = new RainFall(this);
      if (rain.failed) this.rainFailed = true;
      else this.rain = rain;
    }
    this.rain?.show(raining, this.level, weather, this.wind);
    this.svg.classList.toggle("ef-gl-rain", !!this.rain && raining);
    // Low gets none of it: no canvas, no context, nothing held in memory
    const sun = this.level === "low" || this.scene ? null : this.sunGlare;
    if (this.level === "low" && this.glare) this.glareGone();
    if (sun && !this.glare && !this.glareFailed && gl) {
      const glare = new SunGlare(this);
      if (glare.failed) this.glareFailed = true;
      else this.glare = glare;
    }
    this.glare?.show(!!sun, this.level, sun);
    // drops on the glass in heavy rain, on High only; over the 3D scene in any rain but drizzle, on Medium too
    const drops = this.scene ? this.level !== "low" && ["rain", "heavy", "storm"].includes(weather)
      : this.level === "high" && (weather === "heavy" || weather === "storm");
    if (drops && !this.drops && !this.dropsFailed && gl) {
      const layer = new GlassDrops(this);
      if (layer.failed) this.dropsFailed = true;
      else this.drops = layer;
    }
    this.drops?.show(drops, this.level, this.scene ? this.rawWeather : weather, this.wind);
  }

  // A GPU layer has faded away: its context goes with it. Or the GPU took it back: the svg's own weather, for good.
  cloudsGone() { this.clouds?.destroy(); this.clouds = null; this.svg.classList.remove("ef-gl-clouds"); }
  cloudsLost() { this.clouds = null; this.cloudsFailed = true; this.svg.classList.remove("ef-gl-clouds"); }
  rainGone() { this.rain?.destroy(); this.rain = null; this.svg.classList.remove("ef-gl-rain"); }
  rainLost() { this.rain = null; this.rainFailed = true; this.svg.classList.remove("ef-gl-rain"); }
  glareGone() { this.glare?.destroy(); this.glare = null; }
  glareLost() { this.glare = null; this.glareFailed = true; }
  dropsGone() { this.drops?.destroy(); this.drops = null; }
  dropsLost() { this.drops = null; this.dropsFailed = true; }

  // A layer over the picture lined up with its drawing area (see fitCanvas).
  fit(el, cap, maxWidth, part) { return fitCanvas(el, this.svg, cap, maxWidth, part); }

  // A layer that goes on over the whole scene where the card fills a dashboard (fillArea): over all of the fill's
  // frame, at the density it would have over the box alone; elsewhere over the picture, as fit. Also returns frame:
  // the part of the picture's plane it covers, in picture units (left, top, width, height; the box: 0, 0, 1170, 1408).
  fitFrame(el, cap, maxWidth) {
    const area = this.fillArea;
    if (!area) {
      const size = this.fit(el, cap, maxWidth);
      return size && { ...size, frame: [0, 0, 1170, 1408] };
    }
    const unit = (area.boxHeight ?? area.height) / 1408, top = area.top ?? 0;  // CSS pixels a picture unit
    Object.assign(el.style, { left: `${area.left}px`, top: `${top}px`, width: `${area.width}px`, height: `${area.height}px` });
    const density = Math.min(devicePixelRatio || 1, cap, maxWidth / (1170 * unit));
    return { w: Math.round(area.width * density), h: Math.round(area.height * density),
      frame: [area.left / unit, top / unit, area.width / unit, area.height / unit] };
  }

  // Where the card fills a dashboard (card.js, syncFill): the frame round the box, in CSS pixels from the box's top
  // left ({ left, top, width, height, boxHeight }), or null. The snow, the drops and the frost on the glass go on over
  // all of it.
  get fillArea() { return this.fillFrame ?? null; }
  set fillArea(area) {
    this.fillFrame = area;
    const key = area ? JSON.stringify(area) : "";
    if (key === (this.fillFrameKey ?? "")) return;
    this.fillFrameKey = key;
    for (const layer of [this.snow, this.blizzard, this.drops]) if (layer) { layer.place(); layer.drawn = null; layer.sync(); }
    this.glass?.place();
  }

  // Layers over the picture, in order: the pulses' canvas, the clouds (depth .5), the sun's glare (.6), a blizzard's
  // blown snow (.9), the snow and rain (depth 1), the drops on the glass (1.5), the frost on the glass (depth 2) and
  // the labels over everything (3).
  overlay(el, depth) {
    positioned(this.svg.parentNode);
    positioned(this.svg);
    el.dataset.efDepth = depth;
    let after = this.pulses?.canvas?.isConnected ? this.pulses.canvas : this.svg;
    for (let next = after.nextElementSibling; next && Number(next.dataset?.efDepth) < depth; next = next.nextElementSibling) after = next;
    after.after(el);
  }

  restWhenUnseen() {
    const wasPaused = this.paused;
    this.paused = !this.seen || document.hidden || !!this.suspended;
    this.syncAnimations();
    this.shimmer?.sync();
    this.pulses?.sync();
    this.snow?.sync();
    this.blizzard?.sync();
    this.clouds?.sync();
    this.rain?.sync();
    this.glare?.sync();
    this.drops?.sync();
    this.watchFrames();
    this.alignBeats();
    if (wasPaused && !this.paused) this.onVisible?.();
  }

  // What the shimmer snapshot shows: the look of the still parts and the sky. What stays live over the snapshot
  // (garage, shutter, lights, lanes) is left out, so a tap on the shutter or the window takes no new one.
  shimmerLook() {
    return [...this.svg.classList].filter((c) => !TRANSIENT.has(c) && !LIVE_OVER_SHIMMER.has(c)).join(" ")
      + "|" + this.svg.getAttribute("data-weather") + "|" + this.svg.getAttribute("data-time");
  }
}
