// The sky's weather on the GPU: the sun's glare and the rain (see gpu-layer.js for why not in the svg).
//
// The sun. Its glare as a camera sees it: a white-hot core and a wide bloom that brightens the sky round it (warmer
// as it sinks), faint rays, a halo with a rainbow edge, and lens flare ghosts along the line from the sun through the
// middle of the picture; behind cloud only the soft glow. Drawn once, and again only as the sun moves: it costs nothing while the picture moves.
//
// Rain. Streaks at three depths (many fine far ones, the middle ones and a few large ones close to the eye, out of
// focus), leaning with the wind, each a quad whose fall the vertex shader works out from the clock; and the svg's
// splashes on the roof, rings that spread and fade, drawn with them. On Medium and High; Low keeps the svg's still
// streaks and no splashes.
import { GpuLayer } from "./gpu-layer.js";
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

// The drops as vertices (four per drop, far ones first, then the splashes) and the quads' indices. share: the part of
// each layer drawn. splashes: the svg's, [x, y, rx, ry, seconds, delay] each (every other one on Medium and in drizzle,
// as the svg's).
export function raindrops(kind = "rain", share = 1, seed = 5, splashes = []) {
  const rnd = seeded(seed), pick = ([a, b]) => a + (b - a) * rnd(), how = RAIN_KINDS[kind] || RAIN_KINDS.rain;
  const cycles = (perSecond) => Math.round(perSecond * RAIN_PERIOD);
  const drops = [];
  for (const layer of RAIN_LAYERS) {
    const n = Math.max(1, Math.round(layer.count * share * how.share));
    for (let i = 0; i < n; i++) {
      const speed = pick(layer.fall) * how.speed, lean = how.lean * (.85 + .3 * rnd());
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
uniform float u_t, u_unit;  // through the period (0 to 1); picture units per pixel
varying vec2 v_uv;
varying vec3 v_f;  // alpha, softness, a pixel across in the quad's units
varying vec3 v_r;  // a splash's radii now and its line's width (units); none for a drop
const vec2 SPAN = vec2(${RAIN_SPAN[0]}., ${RAIN_SPAN[1]}.);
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
  vec2 dir = normalize(vec2(a_b.y * SPAN.x, a_b.x * SPAN.y)), side = vec2(-dir.y, dir.x);
  vec2 at = vec2(fract(a_a.x + a_b.y * u_t), fract(a_a.y + a_b.x * u_t)) * SPAN - ${RAIN_MARGIN}.;
  // never thinner than a pixel and a half: a finer streak is drawn wider and fainter instead of flickering
  float w = max(a_a.w, 1.5 * u_unit);
  v_uv = a_c.xy;
  v_f = vec3(a_b.z * a_a.w / w, a_b.w, u_unit / w);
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
    const program = this.program(RAIN_VERTEX, RAIN_FRAGMENT, ["u_t", "u_unit", "u_ink", "u_alpha"]);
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

  // Raining or not, and how hard; fewer drops on Medium.
  show(on, level, weather) {
    if (this.failed) return;
    const kind = on && RAIN_KINDS[weather] ? weather : this.kind || "rain", share = level === "high" ? 1 : .6;
    if (kind !== this.kind || share !== this.share) {
      this.splashes ??= splashesIn(this.svg);
      const { vertices, indices, count } = raindrops(kind, share, 5, this.splashes);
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
    // pale streaks on the dark picture, grey-blue ones on the light picture's pale sky
    if (this.light) gl.uniform3f(u.u_ink, .3, .36, .45); else gl.uniform3f(u.u_ink, .82, .88, .96);
    gl.uniform1f(u.u_alpha, this.fade * (this.light ? 1.1 : 1) * (1 - .2 * this.dark));
    gl.drawElements(gl.TRIANGLES, this.count * 6, gl.UNSIGNED_SHORT, 0);
  }
}
