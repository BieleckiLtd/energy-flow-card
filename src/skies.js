// The sky's weather on the GPU: the sun's glare, the rain and drops on the glass (see gpu-layer.js for why not in
// the svg).
//
// The sun. Its glare as a camera sees it: a white-hot core and a wide bloom that brightens the sky round it (warmer
// as it sinks), faint rays, a halo with a rainbow edge, and lens flare ghosts along the line from the sun through the
// middle of the picture; behind cloud only the soft glow. Drawn once, and again only as the sun moves: it costs nothing while the picture moves.
//
// Rain. Streaks at three depths (many fine far ones, the middle ones and a few large ones close to the eye, out of
// focus), leaning with the wind, each a quad whose fall the vertex shader works out from the clock; and the svg's
// splashes on the roof, rings that spread and fade, drawn with them. On Medium and High; Low keeps the svg's still
// streaks and no splashes.
import { GpuLayer, windPush } from "./gpu-layer.js";
import { seeded } from "./winter.js";

const fract = (v) => v - Math.floor(v);

// ---- The sky above the roofs

// The roofs' top edges, left to right (picture units), from the svg's roof planes: the back roof's top and right
// edges, then the front roof's top and right edges. Past the front roof's corner the sky reaches the ground.
export const SKYLINE = [[0, 268.605], [505, 160.03], [672, 382.14], [763, 361.575], [981, 651.515]];
const seg = (i) => `vec2(${SKYLINE[i][0]}.,${SKYLINE[i][1]})`;
// For a layer over the picture's sky: where the sky is (above the roofs).
const SKY_GLSL = `
float edge(vec2 p, vec2 a, vec2 b) { vec2 pa = p - a, ba = b - a; return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0., 1.)); }
// 1 above the roofs, 0 on them, the edge soft over feather units
float sky(vec2 p, float feather) {
  vec2 s0 = ${seg(0)}, s1 = ${seg(1)}, s2 = ${seg(2)}, s3 = ${seg(3)}, s4 = ${seg(4)};
  float d = min(min(edge(p, s0, s1), edge(p, s1, s2)), min(edge(p, s2, s3), edge(p, s3, s4)));
  float line = p.x < s1.x ? mix(s0.y, s1.y, p.x / s1.x) : p.x < s2.x ? mix(s1.y, s2.y, (p.x - s1.x) / (s2.x - s1.x))
    : p.x < s3.x ? mix(s2.y, s3.y, (p.x - s2.x) / (s3.x - s2.x)) : mix(s3.y, s4.y, (p.x - s3.x) / (s4.x - s3.x));
  bool roof = p.x < s4.x && p.y > line;
  return clamp((roof ? -d : d) / feather + .5, 0., 1.);
}`;

// ---- The sun

const GLARE_FADE = 1500;  // ms
// Lens flare ghosts along the line from the sun through the middle of the picture: how far along (1: the middle),
// radius (units), strength and tint.
const GHOSTS = [
  [.36, 15, .16, [.8, .88, 1]], [.6, 46, .07, [.55, .78, 1]], [.88, 24, .11, [.6, 1, .78]],
  [1.16, 72, .06, [1, .84, .58]], [1.4, 34, .09, [.82, .68, 1]], [1.62, 112, .04, [.62, .8, 1]],
];
const num = (v) => (Number.isInteger(v) ? `${v}.` : `${v}`);
const GLARE_VERTEX = `attribute vec2 a;varying vec2 v_p;
void main(){v_p=vec2((a.x*.5+.5)*1170.,(.5-a.y*.5)*1408.);gl_Position=vec4(a,0.,1.);}`;
const GLARE_FRAGMENT = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 v_p;  // picture units
uniform vec2 u_sun;  // where the disc is
uniform vec4 u_glare;  // sunlight, how low (warmer), how clear the sky (the ring and the ghosts), fade
${SKY_GLSL}
const vec2 MIDDLE = vec2(585., 640.);
void main() {
  vec2 p = v_p, d = p - u_sun;
  float r = length(d), warm = u_glare.y, clear = u_glare.z;
  float open = sky(p, 12.);  // the glow is in the sky: the house stands in front of it
  vec3 sun = mix(vec3(1., .97, .92), vec3(1., .8, .52), warm);
  // a white-hot core, a wide soft bloom, and a faint veil over the whole picture: light scattered in the lens
  // behind a veil of cloud the disc can be looked at: little core or bloom over it, so its edge shows
  float core = exp(-r * r / 1100.) * mix(.35, 1., clear);
  float bloom = (exp(-r / 110.) * .5 + exp(-r / 290.) * .2) * mix(.55, 1., clear);
  float veil = exp(-r / 620.) * .09;
  float a = atan(d.y, d.x);  // and the faintest rays, only under a clear sky: behind cloud the sun is a soft glow
  float rays = (pow(abs(cos(a * 6. + .7)), 24.) + .6 * pow(abs(cos(a * 9. + 2.1)), 30.)) * exp(-r / 120.) * smoothstep(18., 40., r) * clear;
  vec3 c = sun * ((core + bloom + rays * .1) * open + veil);
  // a halo round the sun, its edge split into colours, red inside and blue outside
  float x = (r - 300.) / 9.;
  vec3 ring = vec3(exp(-(x + 1.7) * (x + 1.7)), exp(-x * x), exp(-(x - 1.7) * (x - 1.7))) * .6 + .4 * exp(-x * x / 16.);
  c += ring * .055 * clear * open;
  // lens flare ghosts: soft discs along the line through the middle, a little brighter at their rims
  vec2 axis = MIDDLE - u_sun;
  float q;
${GHOSTS.map(([k, r, s, t]) => `  q = length(p - u_sun - axis * ${num(k)}) / ${num(r)};
  c += vec3(${t.map(num).join(", ")}) * ${num(s)} * clear * (1. - smoothstep(.8, 1., q)) * (.3 + .7 * smoothstep(.5, .97, q));`).join("\n")}
  c *= u_glare.x * u_glare.w;
  float lum = max(c.r, max(c.g, c.b));
  float grain = (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255.;
  gl_FragColor = vec4(c + grain * lum, lum * .25);  // mostly added light: what is under it brightens
}`;

// The sun's glare over the whole picture: drawn once, and again only as the sun moves.
export class SunGlare extends GpuLayer {
  constructor(view) {
    super(view, GLARE_FADE);
  }

  build(gl) {
    const program = this.program(GLARE_VERTEX, GLARE_FRAGMENT, ["u_sun", "u_glare"]);
    if (!program) return false;
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const at = gl.getAttribLocation(program, "a");
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
    return true;
  }

  // sun: { x, y } where the disc is, light (0 to 1), warm (0 high, 1 low on the horizon), clear (the sky's clarity)
  show(on, level, sun) {
    if (this.failed) return;
    if (on) this.sun = sun;
    super.show(on, level);
  }

  attach() { this.view.overlay(this.canvas, .6); }
  fit() {
    const width = { high: 900, medium: 700, low: 500 }[this.level] || 500;
    return this.view.fit(this.canvas, Math.min(this.view.densityCap, 1), width);
  }
  fps() { return 20; }
  running() { return super.running() && this.fadeAt > 0; }  // frames only to fade: otherwise it is still
  look() {
    const s = this.sun || {};
    return [Math.round(s.x), Math.round(s.y), s.light?.toFixed(2), s.warm?.toFixed(2), s.clear?.toFixed(2)].join("|");
  }
  lost() { this.view.glareLost(); }
  gone() { this.view.glareGone(); }

  paint() {
    const gl = this.gl, u = this.u, s = this.sun;
    gl.uniform2f(u.u_sun, s.x, s.y);
    gl.uniform4f(u.u_glare, s.light, s.warm, s.clear, this.fade);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
}

// ---- Rain

export const RAIN_PERIOD = 60;  // s: every drop's fall repeats in this time
const RAIN_FADE = 1200;  // ms for the rain to come or go
const RAIN_MARGIN = 140;  // picture units round the picture where drops leave and come back
export const RAIN_SPAN = [1170 + 2 * RAIN_MARGIN, 1408 + 2 * RAIN_MARGIN];
// count at High; length and width (units), alpha, fall (units/s), softness (1 out of focus)
const RAIN_LAYERS = [
  { count: 230, length: [16, 28], width: [.9, 1.2], alpha: [.16, .3], fall: [760, 980], soft: .3 },
  { count: 110, length: [32, 52], width: [1.3, 1.8], alpha: [.22, .36], fall: [1050, 1350], soft: .15 },
  { count: 12, length: [80, 130], width: [4, 6], alpha: [.05, .09], fall: [1500, 1900], soft: 1 },
];
// share of the drops, lean (across for each unit down), speed and length for each kind of rain
const RAIN_KINDS = {
  drizzle: { share: .45, lean: .06, speed: .72, length: .6 },
  rain: { share: 1, lean: .09, speed: 1, length: 1 },
  heavy: { share: 1.7, lean: .13, speed: 1.1, length: 1.15 },
  storm: { share: 1.8, lean: .18, speed: 1.15, length: 1.2 },
};
export const RAIN_STRIDE = 12;  // floats per vertex
// Gusts in heavy rain: the fall swings to a steeper and a shallower slant now and then, bends a little on its way
// down, and comes in curtains, heavier and lighter as they sweep across. Never by much and never quickly; every
// term repeats whole times in the period, so the clock still wraps unseen.
const RAIN_LEAN = [[70, 3, 0], [30, 7, 1.7]];  // the slant's swing: [units more across by the bottom, cycles, phase]
const RAIN_BEND = [[9, 1, 3, .6], [5, 2, 7, 2.9]];  // bends: [units across, waves down the picture, cycles, phase]
const RAIN_SURGE = [[1, 4, 0], [-2, 9, 1.3]];  // curtains: [waves across the picture, cycles, phase]
const RAIN_LULL = .45;  // the most of the drops a lull takes away
// how gusty each kind of rain is (a strong wind makes any of it gustier)
const RAIN_GUSTY = { drizzle: 0, rain: .35, heavy: .75, storm: 1 };
export const gustiness = (kind, push = 0) => Math.min(1, (RAIN_GUSTY[kind] ?? .35) + .4 * Math.abs(push));

// What the gusts do at a place in the fall (x, y: 0 to 1 across and down the span) and time t (0 to 1 through the
// period), at a gustiness: units across, and the share of the drops that fall there. The vertex shader's sums.
export function rainGust(x, y, t, gusty) {
  const TAU = Math.PI * 2;
  let across = 0, surge = 0;
  for (const [units, n, phase] of RAIN_LEAN) across += units * y * Math.sin(TAU * n * t + phase);
  for (const [units, m, n, phase] of RAIN_BEND) across += units * Math.sin(TAU * (m * y + n * t) + phase);
  for (const [m, n, phase] of RAIN_SURGE) surge += Math.sin(TAU * (m * x + n * t) + phase) / RAIN_SURGE.length;
  return gusty ? [gusty * across, 1 - gusty * RAIN_LULL * (.5 - .5 * surge)] : [0, 1];
}

// The drops as vertices (four per drop, far ones first, then the splashes) and the quads' indices. share: the part of
// each layer drawn. splashes: the svg's, [x, y, rx, ry, seconds, delay] each (every other one on Medium and in drizzle,
// as the svg's). push: the wind (see windPush).
export function raindrops(kind = "rain", share = 1, seed = 5, splashes = [], push = 0) {
  const rnd = seeded(seed), pick = ([a, b]) => a + (b - a) * rnd(), how = RAIN_KINDS[kind] || RAIN_KINDS.rain;
  const cycles = (perSecond) => Math.round(perSecond * RAIN_PERIOD);
  const drops = [];
  for (const layer of RAIN_LAYERS) {
    const n = Math.max(1, Math.round(layer.count * share * how.share));
    for (let i = 0; i < n; i++) {
      // leaning with the wind: push (−1 to 1, strong wind from the right or the left) tilts it up to about 30° more
      const speed = pick(layer.fall) * how.speed, lean = how.lean * (.85 + .3 * rnd()) + .55 * push;
      drops.push([rnd(), rnd(), pick(layer.length) * how.length, pick(layer.width),
        Math.max(1, cycles(speed / RAIN_SPAN[1])), cycles(lean * speed / RAIN_SPAN[0]), pick(layer.alpha), layer.soft]);
    }
  }
  splashes.forEach(([x, y, rx, ry, seconds, delay], i) => {
    if (i % 2 && (share < 1 || kind === "drizzle")) return;
    const n = Math.max(1, cycles(1 / seconds));  // whole splashes in the period, each about as long as the svg's
    drops.push([x, y, rx, ry, n, fract(-delay / seconds), .42, -1]);
  });
  const vertices = new Float32Array(drops.length * 4 * RAIN_STRIDE), indices = new Uint16Array(drops.length * 6);
  drops.forEach((d, i) => {
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([cx, cy], k) => vertices.set([...d, cx, cy, 0, 0], (i * 4 + k) * RAIN_STRIDE));
    indices.set([0, 1, 2, 1, 3, 2].map((k) => i * 4 + k), i * 6);
  });
  return { vertices, indices, count: drops.length };
}

// The svg's splashes, read from the picture: [x, y, rx, ry, seconds, delay] each.
export function splashesIn(svg) {
  return [...svg.querySelectorAll("#ef-ripples ellipse")].map((el) => [
    ...["cx", "cy", "rx", "ry"].map((a) => Number(el.getAttribute(a))),
    parseFloat(el.style.animationDuration) || 2, parseFloat(el.style.animationDelay) || 0]);
}

// Where a drop's middle is at a time t (0 to 1 through the period): the vertex shader's sums, for the tests.
export function dropAt(d, t) {
  return [fract(d[0] + d[5] * t) * RAIN_SPAN[0] - RAIN_MARGIN, fract(d[1] + d[4] * t) * RAIN_SPAN[1] - RAIN_MARGIN];
}

const RAIN_VERTEX = `
attribute vec4 a_a;  // where it starts (0 to 1 across and down), length, width (units); a splash: where, its radii
attribute vec4 a_b;  // falls and drifts across (whole cycles in the period), alpha, softness; a splash: splashes in
                     // the period, phase, alpha, -1
attribute vec4 a_c;  // the quad's corner
uniform float u_t, u_unit, u_gust;  // through the period (0 to 1); picture units per pixel; gustiness
varying vec2 v_uv;
varying vec3 v_f;  // alpha, softness, a pixel across in the quad's units
varying vec3 v_r;  // a splash's radii now and its line's width (units); none for a drop
const vec2 SPAN = vec2(${RAIN_SPAN[0]}., ${RAIN_SPAN[1]}.);
const float TAU = 6.2831853;
void main() {
  if (a_b.w < 0.) {
    // the svg's ripple: grows from .15 to full size over the first 55%, in by 8%, gone by 55%
    float k = fract(a_b.x * u_t + a_b.y), g = clamp(k / .55, 0., 1.);
    float s = mix(.15, 1., g * g * (3. - 2. * g));
    float alpha = a_b.z * (k < .08 ? k / .08 : max(0., 1. - (k - .08) / .47));
    vec2 r = a_a.zw * s, reach = r + 2. * u_unit;
    v_uv = a_c.xy * reach;
    v_f = vec3(alpha, 0., 0.);
    v_r = vec3(r, max(1.2, 1.5 * u_unit));
    vec2 q = a_a.xy + a_c.xy * reach;
    gl_Position = vec4(q.x / 585. - 1., 1. - q.y / 704., 0., 1.);
    return;
  }
  v_r = vec3(0.);
  vec2 f = vec2(fract(a_a.x + a_b.y * u_t), fract(a_a.y + a_b.x * u_t));
  // the gusts (see rainGust): shifted across, and the streak turned along its path, d(across)/d(down) and /d(time)
  float across = 0., slope = 0., drift = 0., surge = 0.;
  if (u_gust > 0.) {
${RAIN_LEAN.map(([u, n, ph]) => `    { float k = TAU * ${num(n)} * u_t + ${num(ph)}; across += ${num(u)} * f.y * sin(k); slope += ${num(u)} * sin(k); drift += ${num(u)} * f.y * TAU * ${num(n)} * cos(k); }`).join("\n")}
${RAIN_BEND.map(([u, m, n, ph]) => `    { float k = TAU * (${num(m)} * f.y + ${num(n)} * u_t) + ${num(ph)}; across += ${num(u)} * sin(k); slope += ${num(u)} * TAU * ${num(m)} * cos(k); drift += ${num(u)} * TAU * ${num(n)} * cos(k); }`).join("\n")}
${RAIN_SURGE.map(([m, n, ph]) => `    surge += sin(TAU * (${num(m)} * f.x + ${num(n)} * u_t) + ${num(ph)}) / ${num(RAIN_SURGE.length)};`).join("\n")}
  }
  vec2 dir = normalize(vec2(a_b.y * SPAN.x + u_gust * (slope * a_b.x + drift), a_b.x * SPAN.y)), side = vec2(-dir.y, dir.x);
  vec2 at = f * SPAN - ${RAIN_MARGIN}. + vec2(u_gust * across, 0.);
  // never thinner than a pixel and a half: a finer streak is drawn wider and fainter instead of flickering
  float w = max(a_a.w, 1.5 * u_unit);
  // in a lull some drops fade out, each at its own point (a hash of where it starts), so the rain thins and thickens
  float share = 1. - u_gust * ${num(RAIN_LULL)} * (.5 - .5 * surge);
  float mark = fract(sin(dot(a_a.xy, vec2(12.9898, 78.233))) * 43758.5453);
  v_uv = a_c.xy;
  v_f = vec3(a_b.z * a_a.w / w * smoothstep(mark - .06, mark + .06, share), a_b.w, u_unit / w);
  vec2 p = at + dir * a_c.y * a_a.z * .5 + side * a_c.x * w;
  gl_Position = vec4(p.x / 585. - 1., 1. - p.y / 704., 0., 1.);
}`;
const RAIN_FRAGMENT = `
precision mediump float;
varying vec2 v_uv;
varying vec3 v_f;
varying vec3 v_r;
uniform vec3 u_ink;
uniform float u_alpha;
void main() {
  if (v_r.x > 0.) {
    // a splash's ring: the distance to the ellipse, in picture units
    vec2 q = v_uv / v_r.xy;
    float l = max(length(q), .001), d = (l - 1.) / length(q / (v_r.xy * l));
    float a = (1. - smoothstep(v_r.z * .5 - .5, v_r.z * .5 + .5, abs(d))) * v_f.x * u_alpha;
    gl_FragColor = vec4(u_ink * a, a);
    return;
  }
  // across: a fine line, wider and softer out of focus; along: brightest at the head, the tail fading behind it
  float across = exp(-v_uv.x * v_uv.x * mix(7., 2.2, v_f.y));
  float along = smoothstep(-1., .5, v_uv.y) * (1. - smoothstep(.72, 1., v_uv.y));
  float a = clamp(across * along * v_f.x, 0., 1.) * u_alpha;
  gl_FragColor = vec4(u_ink * a, a);
}`;

// The rain's canvas over the picture (and its pulses).
export class RainFall extends GpuLayer {
  constructor(view) {
    super(view, RAIN_FADE);
  }

  build(gl) {
    const program = this.program(RAIN_VERTEX, RAIN_FRAGMENT, ["u_t", "u_unit", "u_gust", "u_ink", "u_alpha"]);
    if (!program) return false;
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    ["a_a", "a_b", "a_c"].forEach((name, i) => {
      const at = gl.getAttribLocation(program, name);
      gl.enableVertexAttribArray(at);
      gl.vertexAttribPointer(at, 4, gl.FLOAT, false, RAIN_STRIDE * 4, i * 16);
    });
    return true;
  }

  // Raining or not, how hard and in what wind; fewer drops on Medium.
  show(on, level, weather, wind) {
    if (this.failed) return;
    const kind = on && RAIN_KINDS[weather] ? weather : this.kind || "rain", share = level === "high" ? 1 : .6;
    const push = on ? windPush(wind) : this.push ?? 0;
    if (kind !== this.kind || share !== this.share || push !== this.push) {
      this.splashes ??= splashesIn(this.svg);
      const { vertices, indices, count } = raindrops(kind, share, 5, this.splashes, push);
      this.push = push;
      const gl = this.gl;
      gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
      this.count = count;
      this.kind = kind;
      this.share = share;
      this.drawn = null;
    }
    this.dark = parseFloat(this.svg.style.getPropertyValue("--ef-darkness")) || 0;
    this.light = this.svg.classList.contains("ef-light");
    super.show(on, level);
  }

  attach() { this.view.overlay(this.canvas, 1); }
  fit() { return this.view.fit(this.canvas, Math.min(this.view.densityCap, 2), this.level === "high" ? 2048 : 1280); }
  look() { return `${this.kind}|${this.share}|${this.dark}|${this.light}`; }
  lost() { this.view.rainLost(); }
  gone() { this.view.rainGone(); }

  paint(now) {
    const gl = this.gl, u = this.u;
    gl.uniform1f(u.u_t, (now / 1000 % RAIN_PERIOD) / RAIN_PERIOD);
    gl.uniform1f(u.u_unit, 1170 / this.width);
    // held still, no gusts: the streaks stand as they were laid out
    gl.uniform1f(u.u_gust, this.running() ? gustiness(this.kind, this.push) : 0);
    // pale streaks on the dark picture, grey-blue ones on the light picture's pale sky
    if (this.light) gl.uniform3f(u.u_ink, .3, .36, .45); else gl.uniform3f(u.u_ink, .82, .88, .96);
    gl.uniform1f(u.u_alpha, this.fade * (this.light ? 1.1 : 1) * (1 - .2 * this.dark));
    gl.drawElements(gl.TRIANGLES, this.count * 6, gl.UNSIGNED_SHORT, 0);
  }
}

// ---- Drops on the glass

// In heavy rain, on High only: water on the glass over the picture, as on a car's windscreen in a racing game, and no
// more than a seasoning. Beads land, many small and a few large; drops that touch run together, and one grown heavy
// enough slides down by fits and starts, gathering the beads in its way and leaving tiny ones behind, until it has
// shed enough to stop or runs off the glass. Small beads dry up. Each drop is a lens: it shows the picture round it,
// small and upside down, with a darker rim and a glint, so it reads as water without hiding what is under it; none
// sits on a reading. The picture it refracts is a snapshot: the svg drawn into a small texture once, and again at most
// once a minute while it changes. The drops are few, so they are worked out here, a frame at a time.
const GLASS_FADE = 2500;  // ms
const GLASS_SHOT = 1024;  // px: the snapshot's side (a power of two, for its mip levels)
// beads landing a second and the most on the glass at once, for each kind of rain
const GLASS_KINDS = { heavy: { rate: 3.5, most: 120 }, storm: { rate: 5, most: 150 } };
const GLASS_SLIDE = 10;  // units: a drop this big is too heavy to cling and slides
const GLASS_STOP = 7.5;  // units: a sliding drop that has shed down to this clings again
export const GLASS_STRIDE = 12;  // floats per vertex
// The readings the drops keep off, so the figures stay clear.
const GLASS_LABELS = ["ef-solar-label", "ef-home-name", "ef-home", "ef-extras", "ef-ev-label", "ef-b1-label", "ef-b2-label", "ef-grid-name", "ef-grid"];

// The water on the glass: drops as { x, y, r (units), age, life (s), seed, v (units/s down), run, rest (s) }.
export class GlassWater {
  constructor(kind = "heavy", seed = 9) {
    this.rnd = seeded(seed);
    this.kind = GLASS_KINDS[kind] ? kind : "heavy";
    this.drops = [];
    this.due = 0;
    this.push = 0;
    // not an empty glass when the rain is already on: most of what it holds, landed some time ago
    for (let i = 0; i < GLASS_KINDS[this.kind].most * .65; i++) this.land(this.rnd() * 30);
  }

  // A bead lands somewhere (many small, few large) and runs into any it touches.
  land(age = 0) {
    const rnd = this.rnd, r = 3 + 10.5 * rnd() ** 2;
    const drop = { x: rnd() * 1170, y: rnd() * 1408, r, age, life: 25 + 70 * rnd() * (r < 5 ? 1 : 2), seed: rnd() * 100, v: 0, run: 0, rest: 0 };
    this.drops.push(drop);
    this.gather(drop);
  }

  // Every drop that touches this one runs into it: the water's area kept, its middle weighted by it.
  gather(drop) {
    for (let i = this.drops.length - 1; i >= 0; i--) {
      const o = this.drops[i];
      if (o === drop || Math.hypot(o.x - drop.x, o.y - drop.y) > (o.r + drop.r) * .85) continue;
      const a = drop.r * drop.r, b = o.r * o.r;
      drop.x = (drop.x * a + o.x * b) / (a + b);
      drop.y = (drop.y * a + o.y * b) / (a + b);
      drop.r = Math.sqrt(a + b);
      drop.age = Math.max(drop.age, .3);
      drop.life = Math.max(drop.life, o.life);
      this.drops.splice(i, 1);
    }
  }

  // dt seconds on: beads land, heavy drops slide (in fits and starts, aslant in the wind), the small dry up.
  step(dt) {
    dt = Math.min(dt, .1);
    const how = GLASS_KINDS[this.kind], rnd = this.rnd;
    for (this.due += dt * how.rate; this.due >= 1; this.due--) if (this.drops.length < how.most) this.land();
    const gale = this.push * Math.max(0, Math.abs(this.push) - .35);
    for (let i = this.drops.length - 1; i >= 0; i--) {
      const d = this.drops[i];
      d.age += dt;
      if (d.r >= GLASS_SLIDE || d.v > 0) {
        // a surge, then held back a moment: heavier drops surge longer and faster
        if (d.rest > 0) { d.rest -= dt; d.v = .001; }
        else {
          d.v = 45 + (d.r - GLASS_SLIDE) * 16;
          d.run -= dt;
          if (d.run <= 0) { d.run = .3 + rnd() * (d.r / 14); d.rest = .15 + rnd() * .6; }
        }
        const dy = d.v * dt;
        d.y += dy;
        d.x += dy * this.push * 1.1;
        // shedding a tiny bead now and then, it grows lighter; light enough, it clings again
        if (d.rest <= 0 && rnd() < dy / 26) {
          const r = d.r * (.2 + .15 * rnd());
          d.r = Math.sqrt(d.r * d.r - r * r);
          this.drops.push({ x: d.x + (rnd() - .5) * d.r * .6, y: d.y - d.r * 1.3, r, age: .3, life: 10 + 25 * rnd(), seed: rnd() * 100, v: 0, run: 0, rest: 0 });
        }
        if (d.r < GLASS_STOP) d.v = 0;
        this.gather(d);
      } else if (gale) d.x += gale * 30 * dt;  // in a gale even the beads creep along the glass
      if (d.age > d.life || d.y - d.r > 1408 || d.x < -40 || d.x > 1210) this.drops.splice(i, 1);
    }
  }

  // The drops as quads for the shader: [x, y, rx, ry] and [alpha, seed, sliding, 0] each, and the quads' indices.
  vertices(out) {
    const n = this.drops.length;
    if (!out || out.length < n * 4 * GLASS_STRIDE) out = new Float32Array(Math.max(n, 64) * 8 * GLASS_STRIDE);
    this.drops.forEach((d, i) => {
      const grow = Math.min(1, d.age / .15), dry = Math.min(1, (d.life - d.age) / 3), moving = d.v > 1;
      const stretch = moving ? 1 + Math.min(.3, d.v / 300) : 1;
      const rx = d.r * grow * (moving ? .92 : 1), ry = d.r * grow * stretch;
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([cx, cy], k) =>
        out.set([d.x, d.y, rx, ry, Math.max(0, dry), d.seed, moving ? 1 : 0, 0, cx, cy, 0, 0], (i * 4 + k) * GLASS_STRIDE));
    });
    return out;
  }
}
const GLASS_VERTEX = `
attribute vec4 a_a;  // where (units), radii (units)
attribute vec4 a_b;  // alpha, its shape's seed, sliding (1)
attribute vec4 a_c;  // the quad's corner
uniform float u_unit;  // picture units per pixel
uniform vec4 u_labels[${GLASS_LABELS.length}];  // the readings' boxes (units)
varying vec2 v_q;  // across the drop, 1 at its edge
varying vec2 v_c, v_r;  // its middle and radii in the snapshot (0 to 1)
varying vec2 v_f;  // alpha, the edge's width in v_q
varying vec4 v_s1, v_s2;  // its outline's wobbles: [size, phase] for 2, 3 and 5 lobes, and how much fuller at the bottom
const vec2 PIC = vec2(1170., 1408.);
const float TAU = 6.2831853;
float hash(float n) { return fract(sin(n) * 43758.5453); }
void main() {
  vec2 at = a_a.xy, radii = max(a_a.zw, vec2(.001));
  float r = radii.x, alpha = a_b.x, shape = a_b.y;
  // none over a reading: a drop fades as it nears one (a sliding one passes by faintly)
  for (int i = 0; i < ${GLASS_LABELS.length}; i++) {
    vec4 b = u_labels[i];
    vec2 o = max(b.xy - at, at - b.zw);
    float d = length(max(o, 0.)) + min(max(o.x, o.y), 0.);
    alpha *= mix(a_b.z * .2, 1., smoothstep(r, r + 14., d));
  }
  // no two alike: an outline wobbling by up to a fifth, fuller at the bottom (the water sags), less so when tiny
  float wobble = smoothstep(2., 9., r);
  v_s1 = vec4(.1 * hash(shape + .1) * wobble, TAU * hash(shape + .2), .08 * hash(shape + .3) * wobble, TAU * hash(shape + .4));
  v_s2 = vec4(.05 * hash(shape + .5) * wobble, TAU * hash(shape + .6), .1 + .06 * hash(shape + .7), 0.);
  float grow = 1.35 + u_unit / r;  // room for the wobbles and the edge's anti-aliasing
  v_q = a_c.xy * grow;
  v_c = at / PIC;
  v_r = radii / PIC;
  v_f = vec2(alpha, u_unit / r);
  vec2 p = at + a_c.xy * grow * radii;
  gl_Position = vec4(p.x / 585. - 1., 1. - p.y / 704., 0., 1.);
}`;
const GLASS_FRAGMENT = `
precision mediump float;
varying vec2 v_q, v_c, v_r, v_f;
varying vec4 v_s1, v_s2;
uniform sampler2D u_pic;
uniform vec4 u_look;  // glint, rim, fade, the lens's lift
void main() {
  float t = atan(v_q.y, v_q.x);
  float edge = 1. + v_s1.x * sin(2. * t + v_s1.y) + v_s1.z * sin(3. * t + v_s1.w) + v_s2.x * sin(5. * t + v_s2.y)
    + v_s2.z * sin(t);  // sin(t) is largest straight down
  vec2 q = v_q / edge;  // inside the outline, 1 at its edge
  float l = length(q);
  float a = (1. - smoothstep(1. - v_f.y, 1., l)) * v_f.x * u_look.z * .85;
  if (a <= 0.) { gl_FragColor = vec4(0.); return; }
  vec3 n = normalize(vec3(q, 1.1 * sqrt(max(0., 1. - l * l))));
  // the picture round it, small, upside down and sharp, a little more contrasty: the lens gathers light
  vec3 c = texture2D(u_pic, v_c - q * v_r * 2.6).rgb;
  c = clamp((c - .5) * 1.15 + u_look.w, 0., 1.);
  c *= 1. - u_look.y * smoothstep(.45, .95, l) * (.5 + .5 * q.y);  // darker towards the rim, most at the bottom
  c *= 1. - .55 * smoothstep(.84, .98, l);  // a fine dark edge
  // light through the drop gathers in a bright crescent at its bottom; a small glint at its top
  c += .38 * u_look.x * smoothstep(.55, .85, l) * (1. - smoothstep(.86, .96, l)) * smoothstep(.15, .85, q.y);
  float glint = pow(max(dot(n, normalize(vec3(-.42, -.6, .68))), 0.), 160.);  // light from above, to the left
  c += vec3(min(1., glint * 2.2) * u_look.x);
  gl_FragColor = vec4(c * a, a);
}`;
// The drops' canvas over the picture, its rain and pulses (under the frost on the glass).
export class GlassDrops extends GpuLayer {
  constructor(view) {
    super(view, GLASS_FADE);
  }

  build(gl) {
    const program = this.program(GLASS_VERTEX, GLASS_FRAGMENT, ["u_unit", "u_pic", "u_look", "u_labels"]);
    if (!program) return false;
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    ["a_a", "a_b", "a_c"].forEach((name, i) => {
      const at = gl.getAttribLocation(program, name);
      gl.enableVertexAttribArray(at);
      gl.vertexAttribPointer(at, 4, gl.FLOAT, false, GLASS_STRIDE * 4, i * 16);
    });
    const most = Math.max(...Object.values(GLASS_KINDS).map((k) => k.most)) * 2;  // room for the beads trails leave
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, Uint16Array.from({ length: most * 6 }, (_, i) => Math.floor(i / 6) * 4 + [0, 1, 2, 1, 3, 2][i % 6]), gl.STATIC_DRAW);
    this.most = most;
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.uniform1i(this.u.u_pic, 0);
    this.labels = new Float32Array(GLASS_LABELS.length * 4).fill(-1000);  // none yet
    return true;
  }

  show(on, level, weather, wind) {
    if (this.failed) return;
    if (on) {
      const kind = GLASS_KINDS[weather] ? weather : "heavy";
      if (!this.water) this.water = new GlassWater(kind);
      this.water.kind = kind;
      this.water.push = windPush(wind);
    }
    this.light = this.svg.classList.contains("ef-light");
    this.wanted = on;
    if (on) { this.snapshot(); this.measure(); }
    super.show(on && !!this.shot, level);
  }
  // Where the readings are, in picture units: measured again only when one could have moved or changed size.
  measure() {
    const svg = this.svg, els = GLASS_LABELS.map((id) => svg.querySelector(`#${id}`));
    const key = [...svg.classList].join(" ") + "|" + els.map((el) => el ? `${el.textContent.length}:${el.getAttribute("display")}` : "").join();
    if (key === this.labelKey) return;
    const box = svg.getBoundingClientRect();
    if (!box.width || !box.height) return;
    this.labelKey = key;
    let { left, top, width, height } = box;
    if (width / height > 1170 / 1408) { left += (width - height * 1170 / 1408) / 2; width = height * 1170 / 1408; }
    else top += (height - width * 1408 / 1170) / 2;
    const k = 1170 / width;
    this.labels.fill(-1000);
    els.forEach((el, i) => {
      const r = el?.getBoundingClientRect();
      if (r?.width && r.height) this.labels.set([(r.left - left) * k, (r.top - top) * k, (r.right - left) * k, (r.bottom - top) * k], i * 4);
    });
    this.drawn = null;
  }

  // The picture under the glass, drawn small into the texture the drops refract: first at once, then again at most
  // once a minute, when it has changed (the sky, the lights, the theme). Without it (a browser that will not draw the
  // svg into a texture) there are no drops.
  snapshot() {
    const svg = this.svg, key = [svg.getAttribute("class"), svg.getAttribute("style"), svg.getAttribute("data-weather"), svg.getAttribute("data-time")].join("|");
    if (this.taking || key === this.shotKey || (this.shot && performance.now() - this.shotAt < 60000)) return;
    this.taking = true;
    const clone = svg.cloneNode(true);
    clone.querySelectorAll("foreignObject").forEach((el) => el.remove());  // HTML in it would taint the snapshot
    clone.setAttribute("width", GLASS_SHOT);
    clone.setAttribute("height", GLASS_SHOT);
    clone.setAttribute("preserveAspectRatio", "none");
    const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(clone)], { type: "image/svg+xml" }));
    const img = new Image(GLASS_SHOT, GLASS_SHOT);
    const done = (ok) => {
      URL.revokeObjectURL(url);
      this.taking = false;
      if (this.dead) return;
      if (!ok) { this.shotFailed = true; return; }
      this.shot = true;
      this.shotKey = key;
      this.shotAt = performance.now();
      this.drawn = null;
      if (this.wanted) super.show(true, this.level);
    };
    img.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = canvas.height = GLASS_SHOT;
        canvas.getContext("2d").drawImage(img, 0, 0, GLASS_SHOT, GLASS_SHOT);
        const gl = this.gl;
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
        gl.generateMipmap(gl.TEXTURE_2D);
        done(true);
      } catch { done(false); }
    };
    img.onerror = () => done(false);
    img.src = url;
  }

  attach() { this.view.overlay(this.canvas, 1.5); }
  fit() { return this.view.fit(this.canvas, Math.min(this.view.densityCap, 2), 2048); }
  fps() { return 30; }  // the drops creep: 30 frames a second is plenty
  look() { return `${this.light}|${this.shotAt}|${this.labels.join()}`; }  // held still, the water waits
  lost() { this.view.dropsLost(); }
  gone() { this.view.dropsGone(); }

  paint(now) {
    const gl = this.gl, u = this.u, water = this.water;
    if (!water) return;
    if (this.running() && this.at) water.step((now - this.at) / 1000);
    this.at = now;
    this.verts = water.vertices(this.verts);
    const n = Math.min(water.drops.length, this.most);
    gl.bufferData(gl.ARRAY_BUFFER, this.verts.subarray(0, n * 4 * GLASS_STRIDE), gl.DYNAMIC_DRAW);
    gl.uniform1f(u.u_unit, 1170 / this.width);
    // on the light picture's pale sky a brighter lens would read as milky blobs: darker there, a smaller glint
    gl.uniform4f(u.u_look, this.light ? .25 : .6, this.light ? .3 : .38, this.fade, this.light ? .44 : .52);
    gl.uniform4fv(u.u_labels, this.labels);
    gl.drawElements(gl.TRIANGLES, n * 6, gl.UNSIGNED_SHORT, 0);
  }
}
