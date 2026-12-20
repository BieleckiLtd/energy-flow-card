// The sky's weather on the GPU: clouds, the sun's glare, the rain and drops on the glass (see gpu-layer.js for why
// not in the svg).
//
// Clouds. The svg's clouds are four soft ellipses sliding sideways. Here they are a deck of cloud overhead, seen in
// perspective: big billows at the top of the picture that shrink and flatten towards the horizon, in two layers
// drifting at different speeds, slowly changing shape, lit from above (tops pale, bellies darker, darkest in rain).
// The noise they are made of is worked out once into a small texture, so a pixel costs a few texture reads. The
// canvas lies over the picture, so the clouds are drawn only in the sky, outside the house's outer edge (its ridge
// caps and trims too); on Low they are drawn once and held still, like the svg's.
//
// The sun. Its glare as a camera sees it: a white-hot core and a wide bloom that brightens the sky round it (warmer
// as it sinks), faint rays, a halo with a rainbow edge, and lens flare ghosts along the line from the sun through the
// middle of the picture; behind cloud only the soft glow. Drawn once, and again only as the sun moves: it costs nothing while the picture moves.
//
// Rain. Streaks at three depths (many fine far ones, the middle ones and a few large ones close to the eye, out of
// focus), leaning with the wind, each a quad whose fall the vertex shader works out from the clock; and the svg's
// splashes on the roof, rings that spread and fade, drawn with them. On Medium and High; Low keeps the svg's still
// streaks and no splashes.
import { FOOT_FADE, GpuLayer, windPush, windStorm, WIND_EASE } from "./gpu-layer.js";
import { seeded } from "./winter.js";

const fract = (v) => v - Math.floor(v);

// ---- The sky above the roofs

// The roofs' top edges, left to right (picture units), from the svg's roof planes: the back roof's top and right
// edges, then the front roof's top and right edges.
export const SKYLINE = [[0, 268.605], [505, 160.03], [672, 382.14], [763, 361.575], [981, 651.515]];
// The house against the sky, by its outer edge: the back roof's ridge cap and the rest of the skyline, the front
// roof's eave corner down the fascia's metal edge, back under the eave to the wall along the fascia's foot, down the
// wall, along the foot of the house and the gable, and off the picture's left edge. Beside the house (under the
// eave's overhang too) the sky reaches the ground.
export const HOUSE = [[0, 261.605], [505, 153.03], ...SKYLINE.slice(1), [981, 660.515], [946, 668.04], [947.5, 905], [290, 1071], [0, 968],
  [-200, 897], [-200, 304.6]];
const num = (v) => (Number.isInteger(v) ? `${v}.` : `${v}`);
const vec = ([x, y]) => `vec2(${num(x)}, ${num(y)})`;
// For a layer over the picture's sky: where the sky is (outside the house).
const SKY_GLSL = `
float edge(vec2 p, vec2 a, vec2 b) { vec2 pa = p - a, ba = b - a; return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0., 1.)); }
// 1 in the sky, 0 on the house, the edge soft over feather units and held off the house by margin units (the roofs'
// edge lines are drawn a little outside their shapes)
float sky(vec2 p, float feather, float margin) {
  float d = 1e4;
  bool house = false;
  vec2 a, b;
${HOUSE.map((pt, i) => `  a = ${vec(pt)}; b = ${vec(HOUSE[(i + 1) % HOUSE.length])}; d = min(d, edge(p, a, b));
  if ((a.y > p.y) != (b.y > p.y) && p.x < a.x + (b.x - a.x) * (p.y - a.y) / (b.y - a.y)) house = !house;`).join("\n")}
  return clamp(((house ? -d : d) - margin) / feather + .5, 0., 1.);
}`;

// ---- Clouds

export const CLOUD_PERIOD = 2400;  // s: the drift and the change of shape repeat in this time, unseen
const CLOUD_BAND = 720;  // picture units from the top: the clouds' canvas, the sky above the house
const CLOUD_FADE = 2000;  // ms, as the svg's clouds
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
// The noise, worked out on first use and shared by every layer that needs it (the clouds, the blizzard's sheets).
export function sharedNoise() { return noise ??= cloudNoise(); }

const CLOUD_VERTEX = `attribute vec2 a;varying vec2 v_p;
void main(){v_p=vec2((a.x*.5+.5)*1170.,(.5-a.y*.5)*${CLOUD_BAND}.);gl_Position=vec4(a,0.,1.);}`;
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
  float open = sky(p, u_unit, 1.);  // anti-aliased over a pixel, a unit off the roofs' edge lines
  if (open <= 0.) { gl_FragColor = vec4(0.); return; }
  vec2 q = plane(p);
  vec2 far = layer(q, u_drift.xy, u_warp.xy, .9), near = layer(q, u_drift.zw, u_warp.zw, .45);
  float reach = 1. - smoothstep(u_look.z * .45, u_look.z, p.y);  // thinning out towards the horizon
  float af = far.x * .55 * reach, an = near.x * reach;
  vec3 cf = mix(u_shade, u_lit, far.y), cn = mix(u_shade, u_lit, near.y);
  vec3 c = cn * an + cf * af * (1. - an);  // the near layer over the far one, premultiplied
  float a = an + af * (1. - an);
  float k = u_alpha * open;
  float grain = (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255.;  // no banding
  gl_FragColor = vec4((c + grain * a) * k, a * k);
}`;

// The clouds' canvas over the top of the picture.
export class CloudSky extends GpuLayer {
  constructor(view) {
    super(view, CLOUD_FADE);
  }

  build(gl) {
    const program = this.program(CLOUD_VERTEX, CLOUD_FRAGMENT,
      ["u_noise", "u_drift", "u_warp", "u_look", "u_lit", "u_shade", "u_alpha", "u_unit"]);
    if (!program) return false;
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const at = gl.getAttribLocation(program, "a");
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, sharedNoise());
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
    gl.uniform1i(this.u.u_noise, 0);
    return true;
  }

  // Cloudy or not, what weather (the reading's own: "partly" has fewer clouds than "cloudy") and what wind: a gale
  // races the deck along with it, and a storm thickens it.
  show(on, level, weather, wind) {
    if (this.failed) return;
    if (on) {
      this.weather = CLOUD_LOOKS[weather] ? weather : "cloudy";
      this.push = windPush(wind);
      this.storm = windStorm(wind);
    }
    // read here, after each reading, not on every frame
    this.dark = parseFloat(this.svg.style.getPropertyValue("--ef-darkness")) || 0;
    this.light = this.svg.classList.contains("ef-light");
    super.show(on, level);
  }

  attach() { this.view.overlay(this.canvas, .5); }
  // Soft clouds need no more than the CSS pixels; Medium and Low fewer.
  fit() {
    const width = { high: 1170, medium: 900, low: 600 }[this.level] || 600;
    return this.view.fit(this.canvas, Math.min(this.view.densityCap, 1), width, CLOUD_BAND / 1408);
  }
  // drifting at a calm rate; held still on Low, as the svg's clouds are
  fps() { return this.level === "high" ? 30 : this.level === "medium" ? 20 : 0; }
  look() { return `${this.weather}|${this.dark}|${this.light}|${this.storm}`; }
  lost() { this.view.cloudsLost(); }
  gone() { this.view.cloudsGone(); }

  paint(now) {
    const gl = this.gl, u = this.u, look = CLOUD_LOOKS[this.weather] || CLOUD_LOOKS.cloudy;
    // The deck drifts on clocks of its own: across (signed, the way the wind blows) and on (towards the eye), each
    // run faster in a wind, so a change of wind changes their pace and nothing jumps. Calm, it drifts as it always
    // did, slowly to the left.
    // Their paces ease to a new wind over a few seconds (at once while held still).
    const push = this.push || 0, storm = this.storm || 0;
    if (this.clockAt === undefined) this.across = this.on = now / 1000 % CLOUD_PERIOD;
    const live = this.running(), dt = live && this.clockAt !== undefined ? Math.min(.25, Math.max(0, now - this.clockAt) / 1000) : 0;
    this.clockAt = now;
    const pace = 1 + 9 * Math.abs(push) + 6 * storm, k = live ? 1 - Math.exp(-dt / WIND_EASE) : 1;
    const aimX = push ? -Math.sign(push) * pace : 1;
    this.paceX = (this.paceX ?? aimX) + (aimX - (this.paceX ?? aimX)) * k;
    this.thick = (this.thick ?? storm) + (storm - (this.thick ?? storm)) * k;  // a storm's thickening, eased too
    this.paceY = (this.paceY ?? pace) + (pace - (this.paceY ?? pace)) * k;
    this.across = (this.across + dt * this.paceX) % CLOUD_PERIOD;
    this.on = (this.on + dt * this.paceY) % CLOUD_PERIOD;
    const tx = this.across / CLOUD_PERIOD, ty = this.on / CLOUD_PERIOD, warp = (now / 1000 % CLOUD_PERIOD) / CLOUD_PERIOD;
    gl.uniform4fv(u.u_drift, CLOUD_DRIFT.map((n, i) => fract(n * (i % 2 ? ty : tx))));
    gl.uniform4fv(u.u_warp, CLOUD_WARP.map((n) => fract(n * warp)));
    // a storm lowers the deck into one thick, dark sheet
    const thick = this.thick;
    gl.uniform4f(u.u_look, look.cover - .1 * thick, look.core + .12 * thick, look.reach + 80 * thick, look.soft);
    const inks = CLOUD_INKS[this.light ? "light" : "dark"];
    const [lit, shade] = RAINY.has(this.weather) ? inks.rain : this.weather === "snow" ? inks.snow : inks.day;
    const mix = (a, b) => a.map((v, i) => v + (b[i] - v) * this.dark);
    gl.uniform3fv(u.u_lit, mix(lit, inks.night[0]));
    gl.uniform3fv(u.u_shade, mix(shade, inks.night[1]));
    gl.uniform1f(u.u_alpha, this.fade * Math.min(.95, look.alpha + .2 * thick) * (1 - .2 * this.dark));
    gl.uniform1f(u.u_unit, 1170 / this.width);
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
  float open = sky(p, 12., 0.);  // the glow is in the sky: the house stands in front of it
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
// A gale (push ±1) tilts the rain by this much more across for each unit down (about 12°): even a gale's rain still
// falls mostly down. It eases to a new wind (see WIND_EASE).
export const RAIN_WIND = .22;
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
// as the svg's). Each drop also says how far across the wind carries it (at a push of one; see RAIN_WIND).
export function raindrops(kind = "rain", share = 1, seed = 5, splashes = []) {
  const rnd = seeded(seed), pick = ([a, b]) => a + (b - a) * rnd(), how = RAIN_KINDS[kind] || RAIN_KINDS.rain;
  const cycles = (perSecond) => Math.round(perSecond * RAIN_PERIOD);
  const drops = [];
  for (const layer of RAIN_LAYERS) {
    const n = Math.max(1, Math.round(layer.count * share * how.share));
    for (let i = 0; i < n; i++) {
      // leaning with the wind, a little: push (−1 to 1, strong wind from the right or the left) tilts it up to about
      // 12° more, so even a gale's rain still falls mostly down
      // (the wind's share is not baked in: the shader is told how far the wind has carried the rain, see paint)
      const speed = pick(layer.fall) * how.speed, lean = how.lean * (.85 + .3 * rnd());
      drops.push([rnd(), rnd(), pick(layer.length) * how.length, pick(layer.width),
        Math.max(1, cycles(speed / RAIN_SPAN[1])), cycles(lean * speed / RAIN_SPAN[0]), pick(layer.alpha), layer.soft,
        cycles(RAIN_WIND * speed / RAIN_SPAN[0])]);
    }
  }
  splashes.forEach(([x, y, rx, ry, seconds, delay], i) => {
    if (i % 2 && (share < 1 || kind === "drizzle")) return;
    const n = Math.max(1, cycles(1 / seconds));  // whole splashes in the period, each about as long as the svg's
    drops.push([x, y, rx, ry, n, fract(-delay / seconds), .42, -1, 0]);
  });
  const vertices = new Float32Array(drops.length * 4 * RAIN_STRIDE), indices = new Uint16Array(drops.length * 6);
  drops.forEach((d, i) => {
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([cx, cy], k) => vertices.set([...d.slice(0, 8), cx, cy, d[8], 0], (i * 4 + k) * RAIN_STRIDE));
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

// Where a drop's middle is at a time t (0 to 1 through the period), with the wind's carry so far (0 to 1, the
// shader's clock): the vertex shader's sums, for the tests.
export function dropAt(d, t, carried = 0) {
  return [fract(d[0] + d[5] * t + (d[8] || 0) * carried) * RAIN_SPAN[0] - RAIN_MARGIN, fract(d[1] + d[4] * t) * RAIN_SPAN[1] - RAIN_MARGIN];
}

const RAIN_VERTEX = `
attribute vec4 a_a;  // where it starts (0 to 1 across and down), length, width (units); a splash: where, its radii
attribute vec4 a_b;  // falls and drifts across (whole cycles in the period), alpha, softness; a splash: splashes in
                     // the period, phase, alpha, -1
attribute vec4 a_c;  // the quad's corner, carried by the wind (whole cycles in the period at a push of one)
uniform float u_t, u_unit, u_gust;  // through the period (0 to 1); picture units per pixel; gustiness
uniform vec2 u_wind;  // how far the wind has carried the rain (0 to 1, a clock at its pace) and its push now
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
  vec2 f = vec2(fract(a_a.x + a_b.y * u_t + a_c.z * u_wind.x), fract(a_a.y + a_b.x * u_t));
  // the gusts (see rainGust): shifted across, and the streak turned along its path, d(across)/d(down) and /d(time)
  float across = 0., slope = 0., drift = 0., surge = 0.;
  if (u_gust > 0.) {
${RAIN_LEAN.map(([u, n, ph]) => `    { float k = TAU * ${num(n)} * u_t + ${num(ph)}; across += ${num(u)} * f.y * sin(k); slope += ${num(u)} * sin(k); drift += ${num(u)} * f.y * TAU * ${num(n)} * cos(k); }`).join("\n")}
${RAIN_BEND.map(([u, m, n, ph]) => `    { float k = TAU * (${num(m)} * f.y + ${num(n)} * u_t) + ${num(ph)}; across += ${num(u)} * sin(k); slope += ${num(u)} * TAU * ${num(m)} * cos(k); drift += ${num(u)} * TAU * ${num(n)} * cos(k); }`).join("\n")}
${RAIN_SURGE.map(([m, n, ph]) => `    surge += sin(TAU * (${num(m)} * f.x + ${num(n)} * u_t) + ${num(ph)}) / ${num(RAIN_SURGE.length)};`).join("\n")}
  }
  vec2 dir = normalize(vec2((a_b.y + a_c.z * u_wind.y) * SPAN.x + u_gust * (slope * a_b.x + drift), a_b.x * SPAN.y)), side = vec2(-dir.y, dir.x);
  vec2 at = f * SPAN - ${RAIN_MARGIN}. + vec2(u_gust * across, 0.);
  // never thinner than a pixel and a half: a finer streak is drawn wider and fainter instead of flickering
  float w = max(a_a.w, 1.5 * u_unit);
  // in a lull some drops fade out, each at its own point (a hash of where it starts), so the rain thins and thickens
  float share = 1. - u_gust * ${num(RAIN_LULL)} * (.5 - .5 * surge);
  float mark = fract(sin(dot(a_a.xy, vec2(12.9898, 78.233))) * 43758.5453);
  v_uv = a_c.xy;
  v_f = vec3(a_b.z * a_a.w / w * smoothstep(mark - .06, mark + .06, share), a_b.w, u_unit / w);
  vec2 p = at + dir * a_c.y * a_a.z * .5 + side * a_c.x * w;
  v_f.x *= 1. - smoothstep(${(1 - FOOT_FADE).toFixed(3)}, 1., p.y / 1408.);  // fading out near the bottom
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
    const program = this.program(RAIN_VERTEX, RAIN_FRAGMENT, ["u_t", "u_unit", "u_gust", "u_wind", "u_ink", "u_alpha"]);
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
    if (on) this.push = windPush(wind);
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
  look() { return `${this.kind}|${this.share}|${this.push}|${this.dark}|${this.light}`; }
  lost() { this.view.rainLost(); }
  gone() { this.view.rainGone(); }

  paint(now) {
    const gl = this.gl, u = this.u;
    gl.uniform1f(u.u_t, (now / 1000 % RAIN_PERIOD) / RAIN_PERIOD);
    gl.uniform1f(u.u_unit, 1170 / this.width);
    // the wind now, easing to the reading's (at once while held still), and how far it has carried the rain
    const live = this.running(), aim = this.push || 0;
    const dt = live && this.clockAt !== undefined ? Math.min(.25, Math.max(0, now - this.clockAt) / 1000) : 0;
    this.clockAt = now;
    this.blow = live && this.blow !== undefined ? this.blow + (aim - this.blow) * (1 - Math.exp(-dt / WIND_EASE)) : aim;
    this.carried = (((this.carried ?? 0) + dt * this.blow) % RAIN_PERIOD + RAIN_PERIOD) % RAIN_PERIOD;
    gl.uniform2f(u.u_wind, this.carried / RAIN_PERIOD, this.blow);
    // held still, no gusts: the streaks stand as they were laid out
    gl.uniform1f(u.u_gust, live ? gustiness(this.kind, this.blow) : 0);
    // pale streaks on the dark picture, grey-blue ones on the light picture's pale sky
    if (this.light) gl.uniform3f(u.u_ink, .3, .36, .45); else gl.uniform3f(u.u_ink, .82, .88, .96);
    gl.uniform1f(u.u_alpha, this.fade * (this.light ? 1.1 : 1) * (1 - .2 * this.dark));
    gl.drawElements(gl.TRIANGLES, this.count * 6, gl.UNSIGNED_SHORT, 0);
  }
}

// ---- Drops on the glass

// In heavy rain, on High only: water on the glass in front of the picture, a seasoning and never the dish. Most of it
// is fine beads, hardly there but for a glint; now and then a heavy splat lands. A drop that has grown too heavy to
// cling (each clings a little differently) sets off down the glass. Most creep: slowly at first, wandering side to
// side, catching on dry patches. Some (the heavier, the likelier) let go and fall like a drip, rushing down nearly
// straight with a long streak behind them until they have shed too much and drag back to a creep. Either way a drop
// sweeps up the beads in its way and draws out a tail behind it. It leaves a line of tiny beads
// where it went, and the water they take from it slows it, until it clings again or runs off the glass. Beads dry and
// shrink away. Each drop is a lens: it shows the picture behind it small and upside down, a little brighter for the
// light it gathers, with a thin edge, a little of the sky reflected round its rim and a soft glint, so it reads as
// clear water and not as a bead of glass; none sits on a reading. The picture it refracts is a snapshot: the svg
// drawn into a small texture once, and again at most once a minute while it changes. The drops are few, so they are
// worked out here, a frame at a time.
const GLASS_FADE = 2500;  // ms
const GLASS_SHOT = 1024;  // px: the snapshot's side (a power of two, for its mip levels)
// for each kind of rain: beads landing a second, the most on the glass at once (trails left aside), the share of them
// that are heavy splats (big enough, some, to run at once)
// (rain: over the 3D scene only)
const GLASS_KINDS = { rain: { rate: 1.9, most: 50, big: .05 }, heavy: { rate: 3.4, most: 80, big: .08 }, storm: { rate: 5, most: 105, big: .11 } };
export const GLASS_CAP = 240;  // drops of every sort on the glass over the picture, at the very most
// Filling a dashboard the glass goes on over the whole scene, with as many drops for its size (GlassWater.cover), up to
// this many times the picture's.
const GLASS_SPREAD = 3;
const GLASS_PIN = 8;  // units: the least a drop clings at; each holds on until 8 to 10.5
const GLASS_STOP = 5.5;  // units: a running drop shed down to this clings again
export const GLASS_STRIDE = 12;  // floats per vertex
// The readings the drops keep off, so the figures stay clear.
const GLASS_LABELS = ["ef-solar-label", "ef-home-name", "ef-home", "ef-extras", "ef-ev-label", "ef-b1-label", "ef-b2-label", "ef-grid-name", "ef-grid"];

// The water on the glass: drops as { x, y, r (units), age, life (s), seed, pin (units: too heavy to cling from here),
// run (it is running), v (units/s), snag (s held back), dx, dy (the way it runs), tail (units), next (units to its
// next trail bead), wob (a merger's wobble, 1 to 0), trail (one left by a runner), dash (units/s: the speed it falls
// at, 0 while it creeps), fall (units/s/s: how fast it gets up to it) }.
export class GlassWater {
  constructor(kind = "heavy", seed = 9) {
    this.rnd = seeded(seed);
    this.kind = GLASS_KINDS[kind] ? kind : "heavy";
    this.drops = [];
    this.due = 0;
    this.push = 0;
    this.avoid = null;  // the readings' boxes, [left, top, right, bottom] each (units)
    this.moving = false;
    this.cover([0, 0, 1170, 1408]);
    // not a dry glass when the rain is already on: beads landed some time ago, none of them running yet
    for (let i = 0; i < GLASS_KINDS[this.kind].most * .6; i++) this.land(this.rnd() * 20, false);
    this.sweep();
  }

  bead(x, y, r, age, life) {
    const rnd = this.rnd;
    return { x, y, r, age, life, seed: rnd() * 100, pin: GLASS_PIN + 2.5 * rnd(), run: false, v: 0, snag: 0, dx: 0, dy: 1, tail: 0, next: 0, wob: 0, trail: false, dash: 0, fall: 0, forced: false };
  }

  // A pointer passing over the glass from (ax, ay) to (bx, by) (units) sends every drop it touches (reach: units round
  // the pointer) down the glass, however small: each lets go with a shake and falls like a drip, and keeps falling
  // till it runs off the glass (forced).
  touch(ax, ay, bx, by, reach) {
    const rnd = this.rnd, ex = bx - ax, ey = by - ay, along = ex * ex + ey * ey;
    for (const d of this.drops) {
      if (d.gone || d.forced) continue;
      const t = along ? Math.max(0, Math.min(1, ((d.x - ax) * ex + (d.y - ay) * ey) / along)) : 0;
      if (Math.hypot(d.x - ax - ex * t, d.y - ay - ey * t) > d.r + reach) continue;
      if (!d.run) Object.assign(d, { run: true, v: 0, dx: 0, dy: 1, next: 3 + 6 * rnd() });
      Object.assign(d, { forced: true, snag: 0, trail: false, wob: Math.min(1, d.wob + .6), life: Math.max(d.life, d.age + 12) });
      if (!d.dash) this.drip(d, 1);
    }
  }

  // The glass the drops lie on (picture units: left, top, width, height): the picture, or filling a dashboard the
  // whole scene round it, with as many drops for its size (share: of the picture's).
  cover(area) {
    this.area = area;
    this.share = Math.max(1, Math.min(GLASS_SPREAD, area[2] * area[3] / (1170 * 1408)));
    this.cap = Math.round(GLASS_CAP * this.share);
  }

  // Whether a drop letting go falls like a drip (and if so, how fast) rather than creeping.
  drip(d, odds) {
    const rnd = this.rnd;
    if (rnd() < odds) Object.assign(d, { dash: 380 + 470 * rnd(), fall: 900 + 700 * rnd() });
  }

  // Whether a drop this far round (x, y) would sit on a reading.
  covers(x, y, margin) {
    const b = this.avoid;
    if (!b) return false;
    for (let i = 0; i < b.length; i += 4) if (x > b[i] - margin && x < b[i + 2] + margin && y > b[i + 1] - margin && y < b[i + 3] + margin) return true;
    return false;
  }

  // A bead lands somewhere off the readings (most of them fine, now and then a heavy splat, which throws a few specks
  // round it) and runs into any it touches.
  land(age = 0, splats = true) {
    const rnd = this.rnd, big = splats && rnd() < GLASS_KINDS[this.kind].big;
    const r = big ? 6.5 + 5 * rnd() : 1 + 5.5 * rnd() ** 2.3;
    let x = 0, y = 0, free = false;
    const [left, top, width, height] = this.area;
    for (let k = 0; k < 4 && !free; k++) { x = left + rnd() * width; y = top + rnd() * height; free = !this.covers(x, y, r + 8); }
    if (!free) return;
    const drop = this.bead(x, y, r, age, big ? 30 + 30 * rnd() : 14 + 22 * rnd());
    this.drops.push(drop);
    if (big && rnd() < .6) {
      for (let n = 2 + Math.floor(rnd() * 4); n > 0; n--) {
        const a = rnd() * 6.283, far = r * (1.6 + 2.2 * rnd());
        if (this.drops.length < this.cap) this.drops.push(this.bead(x + Math.cos(a) * far, y + Math.sin(a) * far, .5 + .8 * rnd(), age, 5 + 12 * rnd()));
      }
    }
    this.gather(drop);
  }

  // Every drop this one touches runs into it: the water's area kept, its middle weighted by it, and a wobble as the
  // two settle into one. A running drop takes only what lies ahead of it (not the trail it leaves).
  gather(drop) {
    for (const o of this.drops) {
      if (o === drop || o.gone) continue;
      const ox = o.x - drop.x, oy = o.y - drop.y;
      if (Math.hypot(ox, oy) > (o.r + drop.r) * .9) continue;
      if (drop.run && ox * drop.dx + oy * drop.dy < -drop.r * .2) continue;
      const a = drop.r * drop.r, b = o.r * o.r;
      if (!drop.run) {
        drop.x = (drop.x * a + o.x * b) / (a + b);
        drop.y = (drop.y * a + o.y * b) / (a + b);
      }
      drop.r = Math.sqrt(a + b);
      drop.wob = Math.min(1, drop.wob + 3 * b / (a + b));
      drop.life = Math.max(drop.life, o.life, drop.age + 15);
      if (drop.run) {  // a lurch forward; a creeper that swallows a good deal may let go and fall
        drop.v += 30 * b / (a + b);
        if (!drop.dash && b > a * .35) this.drip(drop, .5);
      } else if (o.run) Object.assign(drop, { run: true, v: o.v, dx: o.dx, dy: o.dy, tail: o.tail, next: o.next, pin: Math.min(drop.pin, o.pin), dash: o.dash, fall: o.fall, forced: o.forced });
      drop.trail = false;
      o.gone = true;
    }
  }

  sweep() { this.drops = this.drops.filter((d) => !d.gone); }

  // dt seconds on: beads land, heavy drops run down the glass, the rest dry up.
  step(dt) {
    dt = Math.min(dt, .1);
    const how = GLASS_KINDS[this.kind], rnd = this.rnd;
    for (this.due += dt * how.rate * this.share; this.due >= 1; this.due--) {
      if (this.drops.length < this.cap && this.drops.reduce((n, d) => n + (d.trail ? 0 : 1), 0) < how.most * this.share) this.land();
    }
    let moving = false;
    for (let i = 0, n = this.drops.length; i < n; i++) {
      const d = this.drops[i];
      if (d.gone) continue;
      d.age += dt;
      d.wob = Math.max(0, d.wob - dt * 2.5);
      if (!d.run && d.r >= d.pin) {
        Object.assign(d, { run: true, v: 0, snag: 0, dx: 0, dy: 1, next: 3 + 6 * rnd(), dash: 0 });
        this.drip(d, .3 + .3 * Math.min(1, Math.max(0, (d.r - GLASS_PIN) / 5)));
      }
      if (d.run) {
        moving = true;
        // pulled down by its weight, held back by the glass. A creeper eases up to its pace, the heavier the faster; a
        // drip gets up to speed at once, as if falling, until it has shed too much and drags back to a creep
        const creep = Math.min(200, 40 + 26 * (d.r - GLASS_STOP));
        if (d.dash && d.r < GLASS_STOP + 1.5 && !d.forced) d.dash = 0;
        if (d.snag > 0) { d.snag -= dt; d.v += (creep * .1 - d.v) * Math.min(1, dt * 12); }
        else if (d.dash) d.v = Math.min(d.dash, d.v + d.fall * dt * Math.max(.05, 1 - (d.v / d.dash) ** 2));
        else d.v += (creep - d.v) * Math.min(1, dt * (d.v > creep ? 5 : 1.8));
        // fast, it goes in steps no longer than its own size, so it misses nothing in its way
        const fast = Math.min(1, d.v / 400), go = d.v * dt, steps = Math.min(8, Math.ceil(go / Math.max(2, d.r * .6)) || 1);
        for (let s = 0; s < steps; s++) {
          const dy = go / steps;
          // it wanders side to side along the glass (the faster, the straighter) and the wind leans it a little: at
          // most about 14° in a gale, as its weight still pulls it down
          const dx = dy * ((.22 * Math.sin(d.seed + d.y / 53) + .1 * Math.sin(d.seed * 1.7 + d.y / 17)) * (1 - .7 * fast) + this.push * .25 * (1 - .4 * fast));
          d.x += dx;
          d.y += dy;
          const way = Math.hypot(dx, dy);
          if (way > 1e-6) {
            const k = Math.min(1, dt / steps * 8);
            d.dx += (dx / way - d.dx) * k;
            d.dy += (dy / way - d.dy) * k;
            const len = Math.hypot(d.dx, d.dy) || 1;
            d.dx /= len;
            d.dy /= len;
          }
          // a dry patch: the smaller it is, the likelier it snags; a drip is seldom caught, but may stop falling if it is
          if (d.snag <= 0 && !d.forced && rnd() < dy / (d.dash ? 500 + 50 * d.r : 90 + 24 * d.r)) {
            d.snag = d.dash ? .03 + .08 * rnd() : .06 + .28 * rnd();
            if (d.dash && rnd() < .4) d.dash = 0;
          }
          // the trail: a fine bead left behind every so often, its water taken from the drop (finer and further apart
          // behind a fast one, which leaves less of itself on the glass; none behind a small one sent down, or it
          // would wear away to nothing on its way)
          d.next -= way;
          for (let k = 0; d.next <= 0 && k < 3; k++) {
            const r = d.r * (.09 + .16 * rnd() ** 2) * (1 - .3 * fast), back = d.r * 1.05 + r + 1 - d.next;
            d.next += r * (4 + 7 * rnd()) * (1 + .8 * fast);
            const x = d.x - d.dx * back + (rnd() - .5) * d.r * .45 * (1 - .5 * fast), y = d.y - d.dy * back;
            if (this.drops.length < this.cap && !(d.forced && d.r < 3) && !this.covers(x, y, r + 4)) {
              d.r = Math.sqrt(d.r * d.r - r * r);
              const t = this.bead(x, y, r, 0, 10 + 22 * rnd());
              t.trail = true;
              this.drops.push(t);
            }
          }
          if (d.next <= 0) d.next = 1;
          this.gather(d);
        }
        if (d.r < GLASS_STOP && !d.forced) {  // too little left to run on: it clings again, and must grow a little more to go on
          Object.assign(d, { run: false, v: 0, snag: 0, dash: 0, pin: d.r + 1.5 + 2 * rnd() });
          d.life = Math.max(d.life, d.age + 15 + 20 * rnd());
        }
      }  // a bead holds still where it landed, whatever the wind
      // the tail draws out with speed (a falling drip's into a long streak) and draws back in as the drop slows
      const tail = d.run ? d.r * (.4 + Math.min(1.6, d.v / 80) + Math.min(2.2, Math.max(0, d.v - 200) / 180)) : 0;
      d.tail += (tail - d.tail) * Math.min(1, dt * 6);
      if (d.tail < .05) d.tail = 0;
      const [left, top, width, height] = this.area;
      if (d.age > d.life || d.y - d.r - d.tail > top + height || d.x < left - 40 || d.x > left + width + 40) d.gone = true;
    }
    this.moving = moving;
    this.sweep();
  }

  // The drops as quads for the shader: [x, y, rx, ry], [alpha, seed, tail, running] and [corner, the way it runs]
  // each. A bead lands in a blink, wobbles a moment after a merger, and shrinks away in its last seconds as it dries.
  vertices(out) {
    const n = this.drops.length;
    if (!out || out.length < n * 4 * GLASS_STRIDE) out = new Float32Array(Math.max(n, 64) * 8 * GLASS_STRIDE);
    this.drops.forEach((d, i) => {
      const dry = Math.max(0, Math.min(1, (d.life - d.age) / 4)), size = d.r * Math.min(1, d.age / .06) * (.5 + .5 * dry);
      const wob = d.wob * .14 * Math.sin(d.age * 26), stretch = d.run ? Math.min(.24, d.v / 1500) : 0;
      const rx = size * (1 + wob - stretch * .6), ry = size * (1 - wob + stretch);
      for (let k = 0; k < 4; k++) {
        let o = (i * 4 + k) * GLASS_STRIDE;
        out[o++] = d.x; out[o++] = d.y; out[o++] = rx; out[o++] = ry;
        out[o++] = dry; out[o++] = d.seed; out[o++] = d.tail; out[o++] = d.run ? 1 : 0;
        out[o++] = k & 1 ? 1 : -1; out[o++] = k & 2 ? 1 : -1; out[o++] = d.dx; out[o] = d.dy;
      }
    });
    return out;
  }
}
const GLASS_VERTEX = `
attribute vec4 a_a;  // where (units), radii (units)
attribute vec4 a_b;  // alpha, its shape's seed, its tail's length (units), running (1)
attribute vec4 a_c;  // the quad's corner, the way it runs
uniform float u_unit;  // picture units per pixel
uniform vec4 u_frame;  // the part of the picture's plane the canvas and the snapshot cover (units: left, top, width, height)
uniform vec4 u_labels[${GLASS_LABELS.length}];  // the readings' boxes (units)
varying vec2 v_p;  // where in the drop (units from its middle)
varying vec2 v_c;  // its middle in the snapshot (0 to 1)
varying vec2 v_span;  // the snapshot's size (units)
varying vec2 v_dir;  // the way it runs
varying vec4 v_d;  // its radii, its tail's length, alpha
varying vec4 v_s1, v_s2;  // its outline's wobbles: [size, phase] for 2, 3 and 5 lobes, and how much fuller at the bottom
varying float v_px;  // units per pixel
const float TAU = 6.2831853;
float hash(float n) { return fract(sin(n) * 43758.5453); }
void main() {
  vec2 at = a_a.xy, radii = max(a_a.zw, vec2(.001));
  float r = max(radii.x, radii.y), alpha = a_b.x, tail = a_b.z, shape = a_b.y;
  // none over a reading: a drop fades as it nears one (a running one passes by faintly)
  for (int i = 0; i < ${GLASS_LABELS.length}; i++) {
    vec4 b = u_labels[i];
    vec2 o = max(b.xy - at, at - b.zw);
    float d = length(max(o, 0.)) + min(max(o.x, o.y), 0.);
    alpha *= mix(a_b.w * .2, 1., smoothstep(r, r + 14., d));
  }
  // the finest beads, a pixel or two across, are only just there
  alpha *= .45 + .55 * smoothstep(.8, 3., r / max(u_unit, .001));
  // running down to the foot of the glass, it fades out before it runs off
  alpha *= 1. - smoothstep(${(1 - FOOT_FADE).toFixed(3)}, 1., (at.y - u_frame.y) / u_frame.w);
  // no two alike: an outline wobbling a little, fuller at the bottom (the water sags); round when tiny or running
  float wobble = smoothstep(2., 8., r) * (1. - .6 * a_b.w);
  v_s1 = vec4(.07 * hash(shape + .1) * wobble, TAU * hash(shape + .2), .06 * hash(shape + .3) * wobble, TAU * hash(shape + .4));
  v_s2 = vec4(.035 * hash(shape + .5) * wobble, TAU * hash(shape + .6), .06 + .05 * hash(shape + .7), 0.);
  vec2 dir = length(a_c.zw) > .01 ? normalize(a_c.zw) : vec2(0., 1.), side = vec2(-dir.y, dir.x);
  // the quad: round the drop and back along its tail, with room for the wobbles and the edge's anti-aliasing
  float pad = r * .3 + 1.5 * u_unit;
  float along = a_c.y > 0. ? r + pad : -(r + tail + pad);
  v_p = dir * along + side * a_c.x * (r + pad);
  v_c = (at - u_frame.xy) / u_frame.zw;
  v_span = u_frame.zw;
  v_dir = dir;
  v_d = vec4(radii, tail, alpha);
  v_px = u_unit;
  vec2 p = (at + v_p - u_frame.xy) / u_frame.zw;
  gl_Position = vec4(p.x * 2. - 1., 1. - p.y * 2., 0., 1.);
}`;
const GLASS_FRAGMENT = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 v_p, v_c, v_dir, v_span;
varying vec4 v_d, v_s1, v_s2;
varying float v_px;
uniform sampler2D u_pic;
uniform vec4 u_look;  // glint, edge, fade, how many times smaller a drop shows the picture round it (in its middle)
uniform vec3 u_sky;  // the light its rim reflects
// The drop's outline as a distance (units, below 0 inside), how wide the water is there (units) and how far down
// its tail (0 in the head, 1 at the tail's end): a round head whose edge wobbles by w, run together with a narrow
// film of water drawn out behind it.
vec3 shape(vec2 p, float w) {
  float rh = min(v_d.x, v_d.y), dh = (length(p / v_d.xy) / w - 1.) * rh, len = v_d.z;
  if (len < .05) return vec3(dh, rh, 0.);
  vec2 q = vec2(abs(dot(p, vec2(-v_dir.y, v_dir.x))), -dot(p, v_dir));  // across, and back along the tail
  float r1 = rh * .48, r2 = rh * .26, b = (r1 - r2) / len, a = sqrt(max(0., 1. - b * b)), k = dot(q, vec2(-b, a)), dt;
  if (k < 0.) dt = length(q) - r1;
  else if (k > a * len) dt = length(q - vec2(0., len)) - r2;
  else dt = dot(q, vec2(a, b)) - r1;
  float s = rh * .45, h = clamp(.5 + .5 * (dt - dh) / s, 0., 1.), down = clamp(q.y / len, 0., 1.);
  return vec3(mix(dt, dh, h) - s * h * (1. - h), mix(mix(r1, r2, down), rh, h), (1. - h) * down);
}
void main() {
  float t = atan(v_p.y, v_p.x);
  float w = 1. + v_s1.x * sin(2. * t + v_s1.y) + v_s1.z * sin(3. * t + v_s1.w) + v_s2.x * sin(5. * t + v_s2.y)
    + v_s2.z * sin(t);  // sin(t) is largest straight down
  vec3 s = shape(v_p, w);
  // the tail is a thin film, thinning out the further back it reaches
  float a = clamp(.5 - s.x / v_px, 0., 1.) * v_d.w * u_look.z * (1. - .7 * s.z);
  if (a <= 0.) { gl_FragColor = vec4(0.); return; }
  // its slope: steep at the edge and flat on top, facing out across the outline
  float e = max(v_px * .5, .2);
  vec2 g = vec2(shape(v_p + vec2(e, 0.), w).x - shape(v_p - vec2(e, 0.), w).x, shape(v_p + vec2(0., e), w).x - shape(v_p - vec2(0., e), w).x);
  g /= length(g) + 1e-5;
  float top = clamp(-s.x / max(s.y, .001), 0., 1.);  // 0 at the edge, 1 on top
  vec3 n = vec3(g * (1. - top) * .9 * (1. - .5 * s.z), 0.);
  n.z = sqrt(1. - dot(n.xy, n.xy));
  // through it, the picture round it: a wide view, small, sharp and upside down, whatever the drop's size (a tiny
  // wide-angle lens, squeezing more in towards its rim), a little brighter for the light the lens gathers
  float rho = 1. - top, look = s.y * (1. + u_look.w) / .9 * (1. + .8 * rho * rho);
  vec3 c = texture2D(u_pic, v_c + (v_p - n.xy * look) / v_span, -1.).rgb * (1.05 + .1 * top);
  // round the rim, a little of the sky behind the onlooker, most along the top
  float rim = pow(1. - n.z, 3.);
  c = mix(c, u_sky, clamp(rim * (.45 - .3 * g.y), 0., 1.));
  // a thin darker edge, a little heavier at the bottom where the water meets the glass
  float edge = 1. - clamp(-s.x / max(v_px * 1.2, s.y * .14), 0., 1.);
  c *= 1. - u_look.y * edge * (.7 + .3 * max(0., g.y));
  // light through it gathers low inside it; up top a small, sharp glint (the surface is smooth water), the light
  // being above and to the left, with a faint sheen round it; on a drop a few pixels across it softens, so it never
  // sparkles
  c += .12 * u_look.x * u_sky * smoothstep(.08, .4, top) * (1. - smoothstep(.4, .75, top)) * max(0., g.y);
  vec3 hv = normalize(normalize(vec3(-.35, -.75, .55)) + vec3(0., 0., 1.));
  float spec = max(dot(n, hv), 0.), soft = clamp(v_px / max(s.y, .001) * .04, .0015, .02);
  c += vec3(u_look.x * (1.7 * smoothstep(.993 - soft, .993 + soft, spec) + .18 * pow(spec, 40.)));
  gl_FragColor = vec4(c * a, a);
}`;
// The drops' canvas over the picture, its rain and pulses (under the frost on the glass).
export class GlassDrops extends GpuLayer {
  constructor(view) {
    super(view, GLASS_FADE);
  }

  build(gl) {
    const program = this.program(GLASS_VERTEX, GLASS_FRAGMENT, ["u_unit", "u_frame", "u_pic", "u_look", "u_sky", "u_labels"]);
    if (!program) return false;
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    ["a_a", "a_b", "a_c"].forEach((name, i) => {
      const at = gl.getAttribLocation(program, name);
      gl.enableVertexAttribArray(at);
      gl.vertexAttribPointer(at, 4, gl.FLOAT, false, GLASS_STRIDE * 4, i * 16);
    });
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, Uint16Array.from({ length: GLASS_CAP * GLASS_SPREAD * 6 }, (_, i) => Math.floor(i / 6) * 4 + [0, 1, 2, 1, 3, 2][i % 6]), gl.STATIC_DRAW);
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
      if (this.covers) this.water.cover(this.covers);
      this.water.kind = kind;
      this.water.avoid = this.labels;
      this.water.push = windPush(wind);
      this.listen();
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

  // A pointer moved over a drop sends it down the glass (see GlassWater.touch). Where it went is kept here, as strokes
  // in client pixels from where it was a moment before, and the drops it passed over set off at the next frame. The
  // window hears it wherever it is, over the readings and whatever else lies over the picture too.
  listen() {
    if (this.hand || typeof window === "undefined") return;
    this.hand = new AbortController();
    this.strokes = [];
    const move = (e) => {
      if (this.target <= 0 || this.strokes.length >= 64) return;
      const at = [e.clientX, e.clientY], near = e.type === "pointermove" && this.cursor && e.timeStamp - this.cursorAt < 150;
      const from = near ? this.cursor : at;  // a fresh start when it has been away a while, or just came down
      this.cursor = at;
      this.cursorAt = e.timeStamp;
      this.strokes.push([from[0], from[1], at[0], at[1], e.pointerType === "touch" ? 16 : 6]);
    };
    for (const type of ["pointermove", "pointerdown"]) window.addEventListener(type, move, { passive: true, signal: this.hand.signal });
  }

  destroy() {
    this.hand?.abort();
    super.destroy();
  }

  // The picture under the glass, drawn small into the texture the drops refract: first at once, then again at most
  // once a minute, when it has changed (the sky, the lights, the theme). Without it (a browser that will not draw the
  // svg into a texture) there are no drops.
  snapshot() {
    const svg = this.svg, key = [svg.getAttribute("class"), svg.getAttribute("style"), svg.getAttribute("data-weather"), svg.getAttribute("data-time")].join("|");
    if (this.taking || key === this.shotKey || (this.shot && performance.now() - this.shotAt < 60000)) return;
    // Over the 3D scene, the scene is what lies under the glass: a frame of it, copied at once.
    if (this.view.scene) {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = GLASS_SHOT;
      if (!this.view.scene.capture(canvas.getContext("2d"), GLASS_SHOT, GLASS_SHOT)) {
        clearTimeout(this.retry);  // not drawn yet: in a moment
        this.retry = setTimeout(() => { if (this.wanted && !this.dead) this.snapshot(); }, 500);
        return;
      }
      const gl = this.gl;
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
      gl.generateMipmap(gl.TEXTURE_2D);
      this.shot = true;
      this.shotKey = key;
      this.shotAt = performance.now();
      this.drawn = null;
      if (this.wanted) super.show(true, this.level);
      return;
    }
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
      if (this.stale) { this.stale = false; this.retake(); }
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

  // The picture under the glass changed altogether (the 3D scene came or went, or the theme turned light or dark): a
  // new snapshot now, not up to a minute on, and the drops' look for the theme. A snapshot still being taken is of
  // the picture before: another follows it.
  retake() {
    this.light = this.svg.classList.contains("ef-light");
    this.shotKey = null;
    this.shotAt = -Infinity;  // not 0: in a page's first minute that is still too recent to take another
    this.drawn = null;
    if (this.taking) this.stale = true;
    else if (this.wanted) this.snapshot();
  }

  attach() { this.view.overlay(this.canvas, 1.5); }
  // Filling a dashboard, over all of the scene (the glass goes on over it, and the snapshot is of all of it).
  fit() {
    const size = this.view.fitFrame(this.canvas, Math.min(this.view.densityCap, 2), 2048);
    if (size) {
      this.covers = size.frame;  // (this.frame is the layer's frame callback)
      this.water?.cover(size.frame);
    }
    return size;
  }
  fps() { return this.water?.moving ? Infinity : 30; }  // beads only land and dry: 30 frames a second, unless one runs
  look() { return `${this.light}|${this.shotAt}|${this.labels.join()}|${this.covers}`; }  // held still, the water waits
  lost() { this.view.dropsLost(); }
  gone() { this.view.dropsGone(); }

  paint(now) {
    const gl = this.gl, u = this.u, water = this.water;
    if (!water) return;
    // the pointer's strokes since the last frame, in picture units (the canvas lies exactly over the part it covers)
    const strokes = this.strokes, frame = this.covers ?? [0, 0, 1170, 1408];
    if (strokes?.length) {
      const box = this.running() ? this.canvas.getBoundingClientRect() : null;
      if (box?.width && box.height) {
        const kx = frame[2] / box.width, ky = frame[3] / box.height, x = (v) => frame[0] + (v - box.left) * kx, y = (v) => frame[1] + (v - box.top) * ky;
        for (const [ax, ay, bx, by, reach] of strokes) water.touch(x(ax), y(ay), x(bx), y(by), reach * kx);
      }
      strokes.length = 0;
    }
    if (this.running() && this.at) water.step((now - this.at) / 1000);
    this.at = now;
    this.verts = water.vertices(this.verts);
    const n = Math.min(water.drops.length, GLASS_CAP * GLASS_SPREAD);
    gl.bufferData(gl.ARRAY_BUFFER, this.verts.subarray(0, n * 4 * GLASS_STRIDE), gl.DYNAMIC_DRAW);
    gl.uniform1f(u.u_unit, frame[2] / this.width);
    gl.uniform4fv(u.u_frame, frame);
    // on the light picture's pale sky a bright rim would read as a milky blob: there a smaller glint, and the rim
    // reflects a sky only a little lighter than the one behind
    gl.uniform4f(u.u_look, this.light ? .3 : .42, this.light ? .22 : .28, this.fade, 9);
    if (this.light) gl.uniform3f(u.u_sky, .86, .9, .95);
    else gl.uniform3f(u.u_sky, .36, .41, .5);
    gl.uniform4fv(u.u_labels, this.labels);
    gl.drawElements(gl.TRIANGLES, n * 6, gl.UNSIGNED_SHORT, 0);
  }
}
