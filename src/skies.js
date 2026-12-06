// The sky's weather on the GPU: clouds and rain (see gpu-layer.js for why not in the svg).
//
// Clouds. The svg's clouds are four soft ellipses sliding sideways. Here they are a deck of cloud overhead, seen in
// perspective: big billows at the top of the picture that shrink and flatten towards the horizon, in two layers
// drifting at different speeds, slowly changing shape, lit from above (tops pale, bellies darker, darkest in rain).
// The noise they are made of is worked out once into a small texture, so a pixel costs a few texture reads. The
// canvas lies over the picture, so the clouds are drawn only above the roofs' skyline, and thin out round the labels
// over the sky; on Low they are drawn once and held still, like the svg's.
//
// The sun. Its glare as a camera sees it: a white-hot core and a wide bloom that brightens the sky round it (warmer
// as it sinks), faint rays, a halo with a rainbow edge, and lens flare ghosts along the line from the sun through the
// middle of the picture. Drawn once, and again only as the sun moves: it costs nothing while the picture moves.
//
// Rain. Streaks at three depths (many fine far ones, the middle ones and a few large ones close to the eye, out of
// focus), leaning with the wind, each a quad whose fall the vertex shader works out from the clock; and the svg's
// splashes on the roof, rings that spread and fade, drawn with them. On Medium and High; Low keeps the svg's still
// streaks and no splashes.
import { GpuLayer } from "./gpu-layer.js";
import { seeded } from "./winter.js";

const fract = (v) => v - Math.floor(v);

// ---- Clouds

export const CLOUD_PERIOD = 2400;  // s: the drift and the change of shape repeat in this time, unseen
const CLOUD_BAND = 720;  // picture units from the top: the clouds' canvas, the sky above the house
const CLOUD_FADE = 2000;  // ms, as the svg's clouds
const CLOUD_HOLES = 6;  // labels and leaders over the sky that the clouds thin out round
// The roofs' top edges, left to right (picture units), from the svg's roof planes: the back roof's top and right
// edges, then the front roof's top and right edges. Past the front roof's corner there is no house below the band.
export const SKYLINE = [[0, 268.605], [505, 160.03], [672, 382.14], [763, 361.575], [981, 651.515]];
// Whole turns of the noise texture in the period: [far x, far y, near x, near y] for the drift, and the same for the
// slower drift of the warp that changes the clouds' shapes.
const CLOUD_DRIFT = [7, -2, 11, -3];
const CLOUD_WARP = [3, 2, -4, 3];
// cover: the noise level where cloud starts (lower is more cloud); soft: how gradually; core: how dark the thickest
// parts grow; reach: how far down (picture units) before they thin out; alpha: how opaque at most
const CLOUD_LOOKS = {
  partly: { cover: .55, soft: .2, core: 0, reach: 500, alpha: .55 },
  cloudy: { cover: .47, soft: .24, core: .08, reach: 620, alpha: .62 },
  fog: { cover: .42, soft: .36, core: .04, reach: 700, alpha: .55 },
  drizzle: { cover: .45, soft: .26, core: .2, reach: 640, alpha: .68 },
  rain: { cover: .43, soft: .26, core: .3, reach: 680, alpha: .74 },
  heavy: { cover: .4, soft: .26, core: .42, reach: 700, alpha: .82 },
  storm: { cover: .38, soft: .26, core: .5, reach: 720, alpha: .86 },
  snow: { cover: .5, soft: .26, core: .06, reach: 620, alpha: .6 },
};
// Lit and shaded cloud by day and by night, for the dark and the light picture: [lit, shade] each.
const CLOUD_INKS = {
  dark: { day: [[.66, .69, .73], [.25, .27, .31]], rain: [[.5, .53, .58], [.16, .18, .21]], snow: [[.8, .83, .88], [.38, .42, .48]],
    night: [[.31, .35, .43], [.08, .09, .12]] },
  light: { day: [[.985, .99, .995], [.62, .66, .72]], rain: [[.84, .86, .89], [.45, .49, .55]], snow: [[.99, .995, 1], [.68, .72, .78]],
    night: [[.44, .49, .6], [.2, .24, .33]] },
};
const RAINY = new Set(["drizzle", "rain", "heavy", "storm"]);

// Four octaves of smooth noise, one in each channel (4, 8, 16 and 32 cells across), that tile seamlessly: what the
// clouds are made of. Worked out once a page.
export function cloudNoise(size = 256, seed = 11) {
  const rnd = seeded(seed), data = new Uint8Array(size * size * 4);
  const ease = (t) => t * t * t * (t * (t * 6 - 15) + 10);
  [4, 8, 16, 32].forEach((n, ch) => {
    const gx = new Float32Array(n * n), gy = new Float32Array(n * n);
    for (let i = 0; i < n * n; i++) {
      const a = rnd() * Math.PI * 2;
      gx[i] = Math.cos(a);
      gy[i] = Math.sin(a);
    }
    const cell = size / n;
    for (let y = 0; y < size; y++) {
      const fy = y / cell, iy = Math.floor(fy), ty = fy - iy, v = ease(ty);
      const r0 = (iy % n) * n, r1 = ((iy + 1) % n) * n;
      for (let x = 0; x < size; x++) {
        const fx = x / cell, ix = Math.floor(fx), tx = fx - ix, u = ease(tx);
        const c0 = ix % n, c1 = (ix + 1) % n;
        const a = gx[r0 + c0] * tx + gy[r0 + c0] * ty, b = gx[r0 + c1] * (tx - 1) + gy[r0 + c1] * ty;
        const c = gx[r1 + c0] * tx + gy[r1 + c0] * (ty - 1), d = gx[r1 + c1] * (tx - 1) + gy[r1 + c1] * (ty - 1);
        const value = a + (b - a) * u + (c - a + (a - b - c + d) * u) * v;  // within about ±0.7
        data[(y * size + x) * 4 + ch] = Math.max(0, Math.min(255, Math.round((value * .7 + .5) * 255)));
      }
    }
  });
  return data;
}
let noise = null;

const CLOUD_VERTEX = `attribute vec2 a;varying vec2 v_p;
void main(){v_p=vec2((a.x*.5+.5)*1170.,(.5-a.y*.5)*${CLOUD_BAND}.);gl_Position=vec4(a,0.,1.);}`;
const seg = (i) => `vec2(${SKYLINE[i][0]}.,${SKYLINE[i][1]})`;
// For a layer over the picture's sky: where the sky is (above the roofs) and how far from the labels over it.
const SKY_GLSL = `
uniform vec4 u_holes[${CLOUD_HOLES}];
float edge(vec2 p, vec2 a, vec2 b) { vec2 pa = p - a, ba = b - a; return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0., 1.)); }
// 1 above the roofs, 0 on them, the edge soft over feather units
float sky(vec2 p, float feather) {
  vec2 s0 = ${seg(0)}, s1 = ${seg(1)}, s2 = ${seg(2)}, s3 = ${seg(3)}, s4 = ${seg(4)};
  float d = min(min(edge(p, s0, s1), edge(p, s1, s2)), min(edge(p, s2, s3), edge(p, s3, s4)));
  float line = p.x < s1.x ? mix(s0.y, s1.y, p.x / s1.x) : p.x < s2.x ? mix(s1.y, s2.y, (p.x - s1.x) / (s2.x - s1.x))
    : p.x < s3.x ? mix(s2.y, s3.y, (p.x - s2.x) / (s3.x - s2.x)) : mix(s3.y, s4.y, (p.x - s3.x) / (s4.x - s3.x));
  bool roof = p.x < s4.x && p.y > line;
  return clamp((roof ? -d : d) / feather + .5, 0., 1.);
}
// least by the labels' text, rising to 1 over reach units away from it, so the text stays crisp
float labels(vec2 p, float least, float reach) {
  float keep = 1.;
  for (int i = 0; i < ${CLOUD_HOLES}; i++) {
    vec4 h = u_holes[i];
    vec2 o = max(h.xy - p, p - h.zw);
    float d = length(max(o, 0.)) + min(max(o.x, o.y), 0.);  // from the label's box, rounded at its corners
    keep = min(keep, mix(least, 1., smoothstep(-6., reach, d)));
  }
  return keep;
}`;
const CLOUD_FRAGMENT = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 v_p;  // picture units
uniform sampler2D u_noise;
uniform vec4 u_drift, u_warp;  // where each layer's noise and its warp have drifted to: far xy, near xy
uniform vec4 u_look;  // cover, core, reach, soft
uniform vec3 u_lit, u_shade;
uniform float u_alpha, u_unit;  // fade times opacity; picture units per pixel
${SKY_GLSL}
const float HORIZON = 760.;
float fbm(vec2 uv) { return dot(texture2D(u_noise, uv), vec4(.56, .25, .12, .07)); }
// a cloud deck overhead in perspective: across and into the distance
vec2 plane(vec2 p) { float z = HORIZON / max(HORIZON - p.y, 60.); return vec2((p.x - 585.) / 1170. * z, z); }
// how much cloud there is and how much of it is lit, for one layer
vec2 layer(vec2 q, vec2 drift, vec2 warp, float scale) {
  vec2 uv = q * scale + drift;
  uv += (texture2D(u_noise, q * scale * .5 + warp).rg - .5) * .12;  // slow swells that change the shapes
  float n = fbm(uv), up = fbm(uv - vec2(0., .05));
  float d = smoothstep(u_look.x, u_look.x + u_look.w, n);
  // facing the light above (denser here than just above) it is pale; under a denser part it is in shade; the
  // thickest parts darken in rain
  float lit = clamp(.66 + (n - up) * 3., 0., 1.) * (1. - u_look.y * smoothstep(u_look.x + .05, u_look.x + .3, n));
  return vec2(d, lit);
}
void main() {
  vec2 p = v_p;
  float open = sky(p, u_unit);  // the edge anti-aliased over a pixel
  if (open <= 0.) { gl_FragColor = vec4(0.); return; }
  vec2 q = plane(p);
  vec2 far = layer(q, u_drift.xy, u_warp.xy, .9), near = layer(q, u_drift.zw, u_warp.zw, .45);
  float reach = 1. - smoothstep(u_look.z * .45, u_look.z, p.y);  // thinning out towards the horizon
  float af = far.x * .55 * reach, an = near.x * reach;
  vec3 cf = mix(u_shade, u_lit, far.y), cn = mix(u_shade, u_lit, near.y);
  vec3 c = cn * an + cf * af * (1. - an);  // the near layer over the far one, premultiplied
  float a = an + af * (1. - an);
  float k = u_alpha * open * labels(p, .2, 56.);
  float grain = (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255.;  // no banding
  gl_FragColor = vec4((c + grain * a) * k, a * k);
}`;

// Where the labels and leaders over the sky are, in picture units. Measured again only when one could have moved
// or changed size (a measure waits for the layout).
function measureLabels(layer) {
  const svg = layer.svg, parts = ["ef-solar-label", "ef-home-name", "ef-home", "ef-home-lead", "ef-extras", "ef-ev-label"];
  const els = parts.map((id) => svg.querySelector(`#${id}`));
  const key = [...svg.classList].join(" ") + "|" + els.map((el) => el ? `${el.textContent.length}:${el.getAttribute("height")}:${el.getAttribute("display")}` : "").join();
  if (key === layer.labelKey) return;
  layer.labelKey = key;
  const box = svg.getBoundingClientRect();
  if (!box.width || !box.height) { layer.labelKey = null; return; }
  let { left, top, width, height } = box;
  if (width / height > 1170 / 1408) { left += (width - height * 1170 / 1408) / 2; width = height * 1170 / 1408; }
  else top += (height - width * 1408 / 1170) / 2;
  const k = 1170 / width, pad = 8;
  layer.holes.fill(-1000);
  els.forEach((el, i) => {
    const r = el?.getBoundingClientRect();
    if (!r || !r.width || !r.height) return;
    layer.holes.set([(r.left - left) * k - pad, (r.top - top) * k - pad, (r.right - left) * k + pad, (r.bottom - top) * k + pad], i * 4);
  });
  layer.sync();
}

// The clouds' canvas over the top of the picture.
export class CloudSky extends GpuLayer {
  constructor(view) {
    super(view, CLOUD_FADE);
  }

  build(gl) {
    const program = this.program(CLOUD_VERTEX, CLOUD_FRAGMENT,
      ["u_noise", "u_drift", "u_warp", "u_look", "u_lit", "u_shade", "u_alpha", "u_unit", "u_holes"]);
    if (!program) return false;
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const at = gl.getAttribLocation(program, "a");
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
    noise ??= cloudNoise();
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, noise);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
    gl.uniform1i(this.u.u_noise, 0);
    this.holes = new Float32Array(CLOUD_HOLES * 4).fill(-1000);  // none yet
    return true;
  }

  // Cloudy or not, and what weather (the reading's own: "partly" has fewer clouds than "cloudy").
  show(on, level, weather) {
    if (this.failed) return;
    if (on) this.weather = CLOUD_LOOKS[weather] ? weather : "cloudy";
    // read here, after each reading, not on every frame
    this.dark = parseFloat(this.svg.style.getPropertyValue("--ef-darkness")) || 0;
    this.light = this.svg.classList.contains("ef-light");
    super.show(on, level);
    if (on) this.measure();
  }

  attach() { this.view.overlay(this.canvas, .5); }
  // Soft clouds need no more than the CSS pixels; Medium and Low fewer.
  fit() {
    const width = { high: 1170, medium: 900, low: 600 }[this.level] || 600;
    return this.view.fit(this.canvas, Math.min(this.view.densityCap, 1), width, CLOUD_BAND / 1408);
  }
  // drifting at a calm rate; held still on Low, as the svg's clouds are
  fps() { return this.level === "high" ? 30 : this.level === "medium" ? 20 : 0; }
  look() { return `${this.weather}|${this.dark}|${this.light}|${this.holes.join()}`; }
  lost() { this.view.cloudsLost(); }
  gone() { this.view.cloudsGone(); }

  measure() { measureLabels(this); }

  paint(now) {
    const gl = this.gl, u = this.u, look = CLOUD_LOOKS[this.weather] || CLOUD_LOOKS.cloudy;
    const t = (now / 1000 % CLOUD_PERIOD) / CLOUD_PERIOD;
    gl.uniform4fv(u.u_drift, CLOUD_DRIFT.map((n) => fract(n * t)));
    gl.uniform4fv(u.u_warp, CLOUD_WARP.map((n) => fract(n * t)));
    gl.uniform4f(u.u_look, look.cover, look.core, look.reach, look.soft);
    const inks = CLOUD_INKS[this.light ? "light" : "dark"];
    const [lit, shade] = RAINY.has(this.weather) ? inks.rain : this.weather === "snow" ? inks.snow : inks.day;
    const mix = (a, b) => a.map((v, i) => v + (b[i] - v) * this.dark);
    gl.uniform3fv(u.u_lit, mix(lit, inks.night[0]));
    gl.uniform3fv(u.u_shade, mix(shade, inks.night[1]));
    gl.uniform1f(u.u_alpha, this.fade * look.alpha * (1 - .2 * this.dark));
    gl.uniform1f(u.u_unit, 1170 / this.width);
    gl.uniform4fv(u.u_holes, this.holes);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
}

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
  float keep = labels(p, .55, 170.);  // gently: a sharper hole would show as a box in the glow
  vec3 sun = mix(vec3(1., .97, .92), vec3(1., .8, .52), warm);
  // a white-hot core, a wide soft bloom, and a faint veil over the whole picture: light scattered in the lens
  float core = exp(-r * r / 1100.);
  float bloom = exp(-r / 110.) * .5 + exp(-r / 290.) * .2;
  float veil = exp(-r / 620.) * .09;
  float a = atan(d.y, d.x);  // and the faintest rays
  float rays = (pow(abs(cos(a * 6. + .7)), 24.) + .6 * pow(abs(cos(a * 9. + 2.1)), 30.)) * exp(-r / 120.) * smoothstep(18., 40., r);
  vec3 c = sun * ((core + bloom + rays * .1) * open * keep + veil);
  // a halo round the sun, its edge split into colours, red inside and blue outside
  float x = (r - 300.) / 9.;
  vec3 ring = vec3(exp(-(x + 1.7) * (x + 1.7)), exp(-x * x), exp(-(x - 1.7) * (x - 1.7))) * .6 + .4 * exp(-x * x / 16.);
  c += ring * .055 * clear * open * keep;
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
    const program = this.program(GLARE_VERTEX, GLARE_FRAGMENT, ["u_sun", "u_glare", "u_holes"]);
    if (!program) return false;
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const at = gl.getAttribLocation(program, "a");
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
    this.holes = new Float32Array(CLOUD_HOLES * 4).fill(-1000);
    return true;
  }

  // sun: { x, y } where the disc is, light (0 to 1), warm (0 high, 1 low on the horizon), clear (the sky's clarity)
  show(on, level, sun) {
    if (this.failed) return;
    if (on) this.sun = sun;
    super.show(on, level);
    if (on) this.measure();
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
    return [Math.round(s.x), Math.round(s.y), s.light?.toFixed(2), s.warm?.toFixed(2), s.clear?.toFixed(2), this.holes.join()].join("|");
  }
  measure() { measureLabels(this); }
  lost() { this.view.glareLost(); }
  gone() { this.view.glareGone(); }

  paint() {
    const gl = this.gl, u = this.u, s = this.sun;
    gl.uniform2f(u.u_sun, s.x, s.y);
    gl.uniform4f(u.u_glare, s.light, s.warm, s.clear, this.fade);
    gl.uniform4fv(u.u_holes, this.holes);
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

// The rain's canvas over the picture (and its pulses and clouds).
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
