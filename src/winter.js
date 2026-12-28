// Winter, drawn on the GPU and on small canvases instead of in the svg. The snow on Medium and High (Low keeps the
// svg's own flakes, held still); the frost on the glass at every level.
//
// Snow. The svg's flakes are circles moved by CSS, and every frame of them made the browser paint the picture again
// under each flake. Here a flake is a quad whose whole path (fall, sway, gusts, spin and a glint now and then) the
// vertex shader works out from the clock, so a frame is one draw call and no script per flake. Flakes come at three
// depths: many small far ones, the middle ones (in still air a few of them six-armed crystals, no two alike, that rock,
// flutter and now and then tumble over as they fall, catching the light) and a few large ones close to the eye, out of
// focus. Every path repeats exactly over SNOW_PERIOD, so the clock wraps unseen.
//
// Blizzard. Past a gale (see windStorm) the snow turns to a blizzard: two to three times the flakes, driven nearly
// level and streaking, swirled by wilder eddies and coming in bands, thick then thin, that sweep across with the wind;
// and, on a layer of its own under the flakes (Blizzard), the blown snow itself: sheets of it streaming past, a thin
// whiteout over everything and snow running low and fast over the ground. The sheets thicken with the flakes' bands
// and with each gust. Medium and High only, as the GPU snow.
//
// Frost on the glass. When it freezes, rime creeps in from the corners of the picture, as on a cold window, and
// reaches further the colder it gets. It is drawn once (per size, reach and theme) onto four small canvases at the
// corners, which the browser then keeps as still layers: nothing about them is drawn again while the picture moves.
import { FOOT_FADE, GpuLayer, windPush, windStorm, windGusts, WIND_EASE } from "./gpu-layer.js";
import { sharedNoise } from "./skies.js";

const TAU = Math.PI * 2;
export const SNOW_PERIOD = 3600;  // s: every flake's path repeats in this time
const SNOW_FADE = 1400;  // ms for the snow to come or go
const SNOW_MARGIN = 64;  // picture units round the picture where flakes leave and come back
export const SNOW_SPAN = [1170 + 2 * SNOW_MARGIN, 1408 + 2 * SNOW_MARGIN];
// Gusts: the whole fall leans one way and then the other, the near flakes most (parallax). Whole cycles per period.
// In a wind they blow harder and quicker, and eddies swirl the flakes along (never back up: snow does not climb).
const GUSTS = [[56, 25, 0], [22, 97, 1.3]];  // [units, cycles, phase]
const GALE_GUSTS = [[60, 311, .4], [26, 853, 2.1]];  // added in a wind, scaled by its strength
// snow is light: in a gale (push 1) it is carried across nearly three times as fast as it falls
export const SNOW_CARRY = 2.6;
// and in a blizzard (storm 1) about six times: driven nearly level, and down faster too
export const BLIZZARD_CARRY = 3.4, BLIZZARD_FALL = .35;
// The wind is not baked into the flakes: the shader is told how far the snow has been carried and has fallen (clocks
// that run at the wind's pace), how thick it is and how hard it blows, and those ease to a new wind (see WIND_EASE),
// so a change of wind picks the same flakes up and carries them on.
// The most flakes, as a share of still air's: a gale drives more past, a blizzard two to three times as many. All of
// them are laid out once; the wind shows more or fewer.
const SNOW_DENSE = 1 + .8 + 1.6;
// The share of the laid-out flakes that show in a wind (see windPush, windStorm).
export const snowDensity = (push, storm) => (1 + .8 * Math.abs(push) + 1.6 * storm) / SNOW_DENSE;
// A blizzard's bands of thick and thin snow: whole waves across and down the span (they lean, the top ahead, as the
// wind is stronger aloft) and whole passes in the period, about 600 units a second.
const BAND = [2, 1], BAND_TURNS = 3300;
// The bands' phase at a moment (ms): 0 to 1. The flakes and the blown snow's sheets read the same, so they thicken
// together.
export const blizzardBand = (now) => { const t = (now / 1000 % SNOW_PERIOD) / SNOW_PERIOD; return BAND_TURNS * t % 1; };

// A small seeded generator, so the snow and the frost look the same on every device and every load.
export function seeded(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// count at High; half the quad's width, alpha, fall (units/s), sway (units, Hz), softness (1 out of focus), parallax,
// one in how many is a crystal (0 none: a few to look at, more distract) and the share that glint now and then
const SNOW_LAYERS = [
  { count: 140, size: [2.2, 3.4], alpha: [.35, .6], fall: [42, 68], sway: [3, 9], hz: [.12, .3], soft: .35, parallax: .45, crystal: 0, glint: .05 },
  { count: 80, size: [4, 6.2], alpha: [.6, .9], fall: [72, 115], sway: [8, 22], hz: [.08, .22], soft: .2, parallax: .75, crystal: 16, glint: .12 },
  { count: 10, size: [16, 28], alpha: [.09, .16], fall: [135, 190], sway: [18, 40], hz: [.05, .14], soft: 1, parallax: 1.25, crystal: 0, glint: 0 },
];
export const SNOW_STRIDE = 32;  // floats per vertex

// Crystals and glints keep to the picture: they fade out towards here (picture units across and down), so behind the
// charts beside it or over its foot, and past them, only plain flakes fall.
const CRYSTALS_TO = [1150, 1270], CRYSTALS_FADE = 90;

// A crystal of its own: side branches [where on the arm, how long] twice, then [the middle plate, the arms' width,
// their length, the plates at their tips], all as shares of its radius. Three habits, as snow grows them: ferny
// dendrites (long thin arms, two pairs of branches), stellar plates (a small hexagon, broad arms ending in little
// plates) and sectored plates (one wide hexagon ridged by its arms).
export function crystalShape(rnd) {
  const pick = (a, b) => a + (b - a) * rnd(), habit = rnd();
  if (habit < .45) return [pick(.26, .42), pick(.2, .36), pick(.54, .7), pick(.12, .26), pick(.06, .13), pick(.04, .058), pick(.86, .96), 0];
  if (habit < .75) return [pick(.34, .5), rnd() < .5 ? pick(.07, .16) : 0, .7, 0, pick(.13, .24), pick(.055, .08), pick(.7, .86), pick(.08, .14)];
  return [pick(.3, .45), 0, .7, 0, pick(.4, .56), pick(.032, .048), pick(.74, .9), rnd() < .5 ? pick(.05, .09) : 0];
}

// The flakes as vertices (four per flake, far ones first so the near ones blend over them) and the quads' indices.
// share: the part of each layer drawn (Medium draws fewer). Laid out for the thickest snow; each flake's rank in its
// layer says from what thickness on it shows (see snowDensity), so still air shows the first share of each layer.
export function snowflakes(share = 1, seed = 7) {
  // the crystals' shapes and tumbles from a generator of their own, so the flakes' paths stay as they were
  const rnd = seeded(seed), pick = ([a, b]) => a + (b - a) * rnd(), habit = seeded(seed * 31 + 5);
  const cycles = (perSecond) => Math.round(perSecond * SNOW_PERIOD);
  const flakes = [];
  for (const layer of SNOW_LAYERS) {
    const n = Math.max(1, Math.round(layer.count * share * SNOW_DENSE));
    for (let i = 0; i < n; i++) {
      const crystal = layer.crystal > 0 && i % layer.crystal === 3;  // crystals only in still air: the shader fades them out in a wind
      const speed = pick(layer.fall) * (crystal ? .8 : 1);  // a crystal is light for its size
      // across for each unit down in still air, and how readily the wind carries it (at a carry of one)
      const slant = .07 + (rnd() - .5) * .06, carry = .85 + .3 * habit();
      const fall = Math.max(1, cycles(speed / SNOW_SPAN[1]));
      const spin = crystal ? (rnd() < .5 ? -1 : 1) * Math.max(1, cycles(.03 + .09 * rnd())) : 0;
      const glint = rnd() < layer.glint ? Math.max(1, cycles(.05 + .07 * rnd())) : 0;
      flakes.push([
        rnd(), rnd(), crystal ? 10 + 7 * rnd() : pick(layer.size), crystal ? .75 + .2 * rnd() : pick(layer.alpha),
        fall, Math.max(1, cycles(pick(layer.hz))), pick(layer.sway), rnd() * TAU,
        crystal ? 0 : layer.soft, crystal ? 1 : 0, spin, layer.parallax,
        cycles(slant * speed / SNOW_SPAN[0]), glint,
        ...(crystal ? crystalShape(habit) : [0, 0, .7, 0, 0, 0, 0, 0]),
        // its tumble: it rocks with its sway (radians), turns right over whole times in the period (most never), the
        // axis it tilts about (from upright) and a quick flutter (whole cycles)
        ...(crystal ? [.45 + .8 * habit(), habit() < .3 ? (habit() < .5 ? -1 : 1) * Math.max(1, cycles(.08 + .17 * habit())) : 0,
          (habit() - .5) * 1.6, Math.max(1, cycles(.5 + .5 * habit()))] : [0, 0, 0, 0]),
        // carried across in a wind (whole cycles in the period at a carry of one) and its rank in the layer
        cycles(carry * speed / SNOW_SPAN[0]), (i + .5) / n,
      ]);
    }
  }
  const vertices = new Float32Array(flakes.length * 4 * SNOW_STRIDE), indices = new Uint16Array(flakes.length * 6);
  flakes.forEach((f, i) => {
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([cx, cy], k) => {
      const o = (i * 4 + k) * SNOW_STRIDE;
      vertices.set(f.slice(0, 12), o);
      vertices.set([cx, cy, f[12], f[13]], o + 12);
      vertices.set(f.slice(14, 26), o + 16);
      vertices.set([f[26], f[27], 0, 0], o + 28);
    });
    indices.set([0, 1, 2, 1, 3, 2].map((k) => i * 4 + k), i * 6);
  });
  return { vertices, indices, count: flakes.length };
}

// Where a flake is at a time t (0 to 1 through the period), with the gust's shift, how far the wind has carried the
// snow and how far it has fallen (the shader's clocks, 0 to 1): the vertex shader's sums, for the tests. f: its first
// twelve numbers, then its drift, glints and carry (as the vertices hold them).
export function flakeAt(f, t, wind = 0, carry = 0, fall = t) {
  const fract = (v) => v - Math.floor(v);
  const sway = f[6] * Math.sin(TAU * f[5] * t + f[7]);
  return [fract(f[0] + f[12] * t + (f[14] || 0) * carry + (sway + wind * f[11]) / SNOW_SPAN[0]) * SNOW_SPAN[0] - SNOW_MARGIN,
    fract(f[1] + f[4] * fall) * SNOW_SPAN[1] - SNOW_MARGIN];
}

// Where the copies of the flakes' span lie (picture units) to cover from..from+length along an axis (0 across, 1
// down): a copy at k spans k-SNOW_MARGIN to k+SNOW_SPAN-SNOW_MARGIN, so over the picture alone there is one, at 0.
export function snowTiles(from, length, axis) {
  const span = SNOW_SPAN[axis], first = Math.floor((from + SNOW_MARGIN) / span);
  const last = Math.max(first, Math.ceil((from + length + SNOW_MARGIN) / span) - 1);
  return Array.from({ length: last - first + 1 }, (_, i) => (first + i) * span);
}

export function gust(t, gale = 0) {
  const sum = (list) => list.reduce((s, [units, n, phase]) => s + units * Math.sin(TAU * n * t + phase), 0);
  return sum(GUSTS) * (1 + 1.5 * gale) + gale * sum(GALE_GUSTS);
}

const SNOW_VERTEX = `
attribute vec4 a_a;  // where it starts (0 to 1 across and down), half its quad's width, alpha
attribute vec4 a_b;  // falls and sways (whole cycles in the period), sway (units), phase
attribute vec4 a_c;  // softness, crystal, turns in the period, parallax
attribute vec4 a_d;  // the quad's corner, drift across (whole cycles), glints (whole cycles)
attribute vec4 a_e;  // a crystal's side branches: where on the arm, how long, twice
attribute vec4 a_f;  // its middle plate, arms' width, arms' length, tip plates
attribute vec4 a_g;  // its tumble: rocking (radians), turns over (whole), tilt axis, flutter (whole cycles)
attribute vec4 a_h;  // carried in a wind (whole cycles in the period at a carry of one), its rank in the layer
uniform float u_t, u_wind, u_unit;  // through the period (0 to 1), the gust's shift now, picture units per pixel
uniform vec4 u_frame;  // the part of the picture's plane the canvas covers (picture units: left, top, width, height)
uniform vec2 u_tile;  // where this copy of the span lies (picture units): the frame may take more than one
uniform float u_fall, u_carry;  // how far the snow has fallen and been carried: clocks at the wind's pace (0 to 1)
uniform vec2 u_rate;  // how fast it is carried across and falls now (the carry, the fall's pace)
uniform float u_density;  // the share of the flakes that show (more in a wind)
uniform float u_gale;  // the wind's strength (0 to 1): eddies, wilder sway and tumbling
uniform float u_storm;  // past a gale (0 to 1): a blizzard, with wilder eddies and bands of thick and thin snow
uniform vec2 u_band;  // the bands' phase now (0 to 1) and the way the wind blows (1 to the right, -1 to the left)
varying vec2 v_uv;
varying vec4 v_f;  // softness, crystal, alpha, angle
varying vec2 v_g;  // a pixel in the quad's units, glint
varying vec4 v_s, v_k;  // a crystal's shape (a_e, a_f)
varying vec3 v_t;  // how much of its face it shows, the tilt axis, the light off its face
const float TAU = 6.2831853;
const vec2 SPAN = vec2(${SNOW_SPAN[0]}., ${SNOW_SPAN[1]}.);
void main() {
  // in a wind more flakes show, and crystals break up (a flake past the snow's thickness is not drawn at all)
  float shown = 1. - smoothstep(u_density - .04, u_density, a_h.y);
  if (a_c.y > .5) shown *= 1. - smoothstep(.03, .15, u_gale);
  if (shown <= 0.) { gl_Position = vec4(2., 2., 2., 1.); return; }
  float ys = fract(a_a.y + a_b.x * u_fall), fx = fract(a_a.x + a_d.z * u_t + a_h.x * u_carry);
  // eddies in a wind swirl it along, faster and slower (whole cycles in the period and round the span, so nothing
  // jumps); they never lift it back up
  float eddy = u_gale * (1. + 1.2 * u_storm) * a_c.w;
  float swirl = eddy * 26. * sin(TAU * (3. * ys - 211. * u_t) + a_b.w * 2.);
  float y = ys * SPAN.y - ${SNOW_MARGIN}.;
  float sway = a_b.z * (1. + 1.5 * u_gale) * sin(TAU * a_b.y * u_t + a_b.w);
  float xs = fract(fx + (sway + swirl + u_wind * a_c.w) / SPAN.x), x = xs * SPAN.x - ${SNOW_MARGIN}.;
  // crystals and glints only over the picture, never behind the charts (CRYSTALS_TO)
  vec2 past = smoothstep(vec2(${CRYSTALS_TO[0] - CRYSTALS_FADE}., ${CRYSTALS_TO[1] - CRYSTALS_FADE}.), vec2(${CRYSTALS_TO[0]}., ${CRYSTALS_TO[1]}.), vec2(x, y) + u_tile);
  float pictured = (1. - past.x) * (1. - past.y);
  if (a_c.y > .5) shown *= pictured;
  // never less than two pixels across: a smaller flake is drawn bigger and fainter instead of flickering
  float size = max(a_a.z, 2. * u_unit);
  float alpha = a_a.w * a_a.z * a_a.z / (size * size) * shown;
  // in a blizzard, the band it is in: thick or thin snow sweeping past (on average as many flakes as without)
  float band = .5 + .5 * sin(TAU * (${BAND[0]}. * xs + u_band.y * (${BAND[1]}. * ys - u_band.x)));
  alpha *= mix(1., .2 + 1.6 * band, u_storm);
  float glint = a_d.w > 0. ? pow(max(0., sin(TAU * a_d.w * u_t + a_b.w * 3.)), 40.) * pictured : 0.;
  float reach = 1. + glint * 2.;  // the quad grows to hold the glint's rays
  // carried fast by the wind, a flake blurs into a short streak along its path (a crystal keeps its shape)
  vec2 vel = vec2((a_d.z + a_h.x * u_rate.x) * SPAN.x, a_b.x * u_rate.y * SPAN.y) / ${SNOW_PERIOD}.;  // units a second
  float streak = (1. - a_c.y) * u_gale * length(vel) / 28.;
  vec2 along = streak > 0. ? normalize(vel) : vec2(0., 1.), across = vec2(along.y, -along.x);
  alpha *= sqrt(size / (size + streak));  // the light spread along it, a little brighter than a true blur
  alpha *= 1. - smoothstep(${(1 - FOOT_FADE).toFixed(3)}, 1., (y + u_tile.y - u_frame.y) / u_frame.w);  // fading out near the bottom
  v_uv = a_d.xy * reach;
  v_f = vec4(a_c.x, a_c.y, alpha, TAU * a_c.z * u_t + a_b.w);
  v_g = vec2(u_unit / size, glint);
  // tilted, a crystal shows its face foreshortened, edge on a thin sliver; turned to the light it flashes
  float tilt = a_g.x * (1. + u_gale) * cos(TAU * a_b.y * u_t + a_b.w) + .22 * sin(TAU * a_g.w * u_t + a_b.w * 2.) + TAU * a_g.y * u_t;
  v_s = a_e;
  v_k = a_f;
  v_t = vec3(max(abs(cos(tilt)), .08), a_g.z, a_c.y * pow(max(0., cos(tilt - .7)), 30.));
  vec2 p = vec2(x, y) + u_tile - u_frame.xy + across * a_d.x * size * reach + along * a_d.y * (size * reach + streak);
  gl_Position = vec4(p.x / u_frame.z * 2. - 1., 1. - p.y / u_frame.w * 2., 0., 1.);
}`;
const SNOW_FRAGMENT = `
precision mediump float;
varying vec2 v_uv;
varying vec4 v_f;
varying vec2 v_g;
varying vec4 v_s, v_k;
varying vec3 v_t;
uniform vec3 u_ink, u_rim;
uniform float u_alpha;
const vec2 BRANCH = vec2(.5, .866);  // side branches leave an arm at 60 degrees
float line(float d, float w, float e) { return 1. - smoothstep(w - e, w + e, d); }
// how far q is from a side branch that leaves the arm at x = at and runs len along BRANCH
float branch(vec2 q, float at, float len) { vec2 b = q - vec2(at, 0.); return length(b - BRANCH * clamp(dot(b, BRANCH), 0., len)); }
void main() {
  float r = length(v_uv), e = max(v_g.x, .02), a, rim = 0.;
  if (v_f.y > .5) {
    // undo the tilt: squashed across its axis, so stretch the pixel back out to find it on the flat crystal
    float ca = cos(v_t.y), sa = sin(v_t.y);
    vec2 p = vec2(ca * v_uv.x + sa * v_uv.y, (ca * v_uv.y - sa * v_uv.x) / v_t.x);
    r = length(p);
    e /= sqrt(v_t.x);
    // six arms folded onto one: q.x along the arm, q.y off it
    float th = atan(p.y, p.x) + v_f.w;
    float seg = mod(th + .5236, 1.0472) - .5236;
    vec2 q = r * vec2(cos(seg), abs(sin(seg)));
    float w = v_k.y;
    a = line(q.y, w, e) * (1. - smoothstep(v_k.z - .08, v_k.z, q.x));
    if (v_s.y > 0.) a = max(a, line(branch(q, v_s.x, v_s.y), w * .8, e));
    if (v_s.w > 0.) a = max(a, line(branch(q, v_s.z, v_s.w), w * .7, e));
    // the middle plate, a hexagon with its corners on the arms: a faint face inside a brighter rim
    float hex = dot(q, vec2(.866, .5));
    a = max(a, max(.4 * line(hex, v_k.x, e), .8 * line(abs(hex - v_k.x), w * .45, e)));
    if (v_k.x > .3) a = max(a, .5 * line(abs(hex - v_k.x * .6), w * .4, e));  // a broad plate grew in rings
    a = max(a, line(r, .09, e));
    if (v_k.w > 0.) {  // a little plate at each arm's tip
      vec2 d = abs(q - vec2(v_k.z - v_k.w, 0.));
      a = max(a, line(max(d.y, dot(d, vec2(.866, .5))), v_k.w, e));
    }
    a = max(a, .16 * (1. - smoothstep(0., 1., r)));  // a faint halo
    a = min(1., a * (1. + 1.6 * v_t.z) + .5 * v_t.z * (1. - r));  // its face turned to the light
  } else {
    // a bright core that softens outwards; out of focus it is all soft, with a faint rim
    float c = mix(.5, 0., v_f.x);
    a = max(line(r, c, e), mix(.4, 1., v_f.x) * (1. - r) * (1. - r));
    a += v_f.x * .12 * smoothstep(.62, .86, r) * (1. - smoothstep(.86, 1., r));
    rim = smoothstep(.2, 1., r);
  }
  a *= 1. - smoothstep(1. - e, 1., r);
  if (v_g.y > 0.) {
    // a glint: the flake catches the light, with four thin rays
    vec2 d = abs(v_uv);
    float rays = (line(d.y, .06, e) + line(d.x, .06, e)) * max(0., 1. - r / 3.);
    a = max(a, v_g.y * max(rays, 1. - smoothstep(0., 1.2, r)));
  }
  a = clamp(a * v_f.z, 0., 1.) * u_alpha;
  gl_FragColor = vec4(mix(u_ink, u_rim, rim) * a, a);
}`;

// The snow's canvas over the picture (and its pulses).
export class WinterSnow extends GpuLayer {
  constructor(view) {
    super(view, SNOW_FADE);
    this.share = 0;
  }

  build(gl) {
    const program = this.program(SNOW_VERTEX, SNOW_FRAGMENT, ["u_t", "u_fall", "u_carry", "u_rate", "u_density", "u_wind", "u_gale",
      "u_storm", "u_band", "u_unit", "u_frame", "u_tile", "u_ink", "u_rim", "u_alpha"]);
    if (!program) return false;
    this.buffer = gl.createBuffer();
    this.elements = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.elements);
    ["a_a", "a_b", "a_c", "a_d", "a_e", "a_f", "a_g", "a_h"].forEach((name, i) => {
      const at = gl.getAttribLocation(program, name);
      gl.enableVertexAttribArray(at);
      gl.vertexAttribPointer(at, 4, gl.FLOAT, false, SNOW_STRIDE * 4, i * 16);
    });
    return true;
  }

  // Snowing or not, and in what wind (eased to over a few seconds, see paint); fewer flakes on Medium.
  show(on, level, wind) {
    if (this.failed) return;
    const share = level === "high" ? 1 : .6;
    if (on) {
      this.aim = { push: windPush(wind), storm: windStorm(wind) };
      this.gusts = windGusts(wind);
    }
    if (share !== this.share) {
      const { vertices, indices, count } = snowflakes(share, 7);
      const gl = this.gl;
      gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
      gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
      this.count = count;
      this.share = share;
      this.drawn = null;
    }
    // read here, after each reading, not on every frame
    this.dark = parseFloat(this.svg.style.getPropertyValue("--ef-darkness")) || 0;
    this.light = this.svg.classList.contains("ef-light");
    super.show(on, level);
  }

  attach() { this.view.overlay(this.canvas, 1); }
  // Soft flakes need no more than twice the CSS pixels, and Medium less. Filling a dashboard, over all of the scene.
  fit() {
    const size = this.view.fitFrame(this.canvas, Math.min(this.view.densityCap, 2), this.level === "high" ? 2048 : 1280);
    if (size) this.covers = size.frame;  // (this.frame is the layer's frame callback)
    return size;
  }
  look() { return `${this.share}|${this.aim?.push}|${this.aim?.storm}|${this.dark}|${this.light}|${this.covers}`; }
  lost() { this.view.snowLost(); }
  gone() { this.view.snowGone(); }

  paint(now) {
    const gl = this.gl, u = this.u, aim = this.aim || { push: 0, storm: 0 };
    // the wind now, easing to the reading's (at once while held still); its way (−1 to 1) keeps the last when calm
    const live = this.running(), w = this.blow ??= { push: aim.push, storm: aim.storm, dir: Math.sign(aim.push || 1) };
    const dt = live && this.clockAt !== undefined ? Math.min(.25, Math.max(0, now - this.clockAt) / 1000) : 0;
    this.clockAt = now;
    const k = live ? 1 - Math.exp(-dt / WIND_EASE) : 1;
    if (aim.push) this.way = Math.sign(aim.push);
    w.push += (aim.push - w.push) * k;
    w.storm += (aim.storm - w.storm) * k;
    w.dir += ((this.way || 1) - w.dir) * k;
    // the clocks: how far the snow has fallen (faster in a blizzard) and been carried across
    const pace = 1 + BLIZZARD_FALL * w.storm, carry = w.push * (SNOW_CARRY + BLIZZARD_CARRY * w.storm) * pace;
    this.fallen = ((this.fallen ?? now / 1000 % SNOW_PERIOD) + dt * pace) % SNOW_PERIOD;
    this.carried = (((this.carried ?? 0) + dt * carry) % SNOW_PERIOD + SNOW_PERIOD) % SNOW_PERIOD;
    const t = (now / 1000 % SNOW_PERIOD) / SNOW_PERIOD;
    gl.uniform1f(u.u_t, t);
    gl.uniform1f(u.u_fall, this.fallen / SNOW_PERIOD);
    gl.uniform1f(u.u_carry, this.carried / SNOW_PERIOD);
    gl.uniform2f(u.u_rate, carry, pace);
    gl.uniform1f(u.u_density, snowDensity(w.push, w.storm));
    const gale = Math.abs(w.push);
    // a gusty wind (the weather's gusts well over its mean) swings the fall further
    gl.uniform1f(u.u_wind, gust(t, gale) * w.dir * (1 + .6 * (this.gusts || 0)));
    gl.uniform1f(u.u_gale, gale);
    gl.uniform1f(u.u_storm, w.storm);
    gl.uniform2f(u.u_band, blizzardBand(now), w.dir < 0 ? -1 : 1);
    const frame = this.covers ?? [0, 0, 1170, 1408];
    gl.uniform1f(u.u_unit, frame[2] / this.width);
    gl.uniform4fv(u.u_frame, frame);
    gl.uniform3f(u.u_ink, .96, .98, 1);
    // on a pale sky the flakes take a grey edge, as the svg's do
    if (this.light) gl.uniform3f(u.u_rim, .55, .6, .66); else gl.uniform3f(u.u_rim, .86, .9, .96);
    gl.uniform1f(u.u_alpha, this.fade * (1 - .3 * this.dark));
    // the flakes' span over and over across the frame (only once over the box): a flake leaving one copy at an edge
    // comes into the next at the same place, so the copies meet without a seam
    for (const ty of snowTiles(frame[1], frame[3], 1)) {
      for (const tx of snowTiles(frame[0], frame[2], 0)) {
        gl.uniform2f(u.u_tile, tx, ty);
        gl.drawElements(gl.TRIANGLES, this.count * 6, gl.UNSIGNED_SHORT, 0);
      }
    }
  }
}

// ---- The blizzard's blown snow

const BLIZZARD_FADE = 2400;  // ms
// Whole turns of the noise texture in the period, along the wind: the big sheets across and down, the fine ones
// across and down (about 450 and 650 units a second across), and the snow streaming over the ground (about 800).
const SHEET_TURNS = [620, 140, 1800, 380], GROUND_TURNS = [3000, 40];
// what the blown snow catches of the light: by day and by night, in the dark and the light picture
const BLIZZARD_INKS = { dark: [[.74, .77, .82], [.3, .34, .42]], light: [[.95, .965, .98], [.93, .95, .98]] };
const BLIZZARD_VERTEX = `attribute vec2 a;varying vec2 v_p;varying float v_down;uniform vec4 u_frame;
void main(){v_down=.5-a.y*.5;v_p=u_frame.xy+vec2(a.x*.5+.5,v_down)*u_frame.zw;gl_Position=vec4(a,0.,1.);}`;
const BLIZZARD_FRAGMENT = `
precision mediump float;
varying vec2 v_p;  // picture units
varying float v_down;  // how far down the canvas (0 to 1)
uniform sampler2D u_noise;
uniform vec4 u_sheet;  // the sheets' drift (texture turns): big across and down, fine across and down
uniform vec2 u_ground;  // the ground streaks' drift: across, down
uniform vec3 u_band;  // the bands' phase (see blizzardBand), the way the wind blows (±1), the gust's surge (0 to 1)
uniform vec3 u_ink;
uniform float u_storm, u_alpha;
const float TAU = 6.2831853;
void main() {
  vec2 q = v_p / vec2(1170., 1408.);
  float x = q.x * u_band.y;  // along the wind
  float y = q.y - .14 * x;  // the sheets slant down a little with it
  // sheets of blown snow, long along the wind, with finer streaks in them, thickest in the flakes' bands
  float big = texture2D(u_noise, vec2(x * .45 - u_sheet.x, y * 1.3 - u_sheet.y)).g;
  float fine = texture2D(u_noise, vec2(x * .9 - u_sheet.z, y * 4. - u_sheet.w)).b;
  vec2 s = (v_p + ${SNOW_MARGIN}.) / vec2(${SNOW_SPAN[0]}., ${SNOW_SPAN[1]}.);
  float band = .5 + .5 * sin(TAU * (${BAND[0]}. * s.x + u_band.y * (${BAND[1]}. * s.y - u_band.x)));
  float sheet = smoothstep(.42, .86, big * .75 + fine * .35 + .25 * band - .14 + .14 * u_band.z);
  // snow running low over the ground, fast, in long thin streaks
  float streak = texture2D(u_noise, vec2(x * 1.2 - u_ground.x, y * 11. - u_ground.y)).a;
  float drift = smoothstep(880., 1408., v_p.y) * smoothstep(.48, .8, streak + .2 * (fine - .5));
  // and a thin whiteout over everything, thicker up in the sky (further off)
  float veil = .08 + .08 * (1. - smoothstep(100., 900., v_p.y));
  float a = clamp(u_storm * (veil + .34 * sheet + .42 * drift) * (.8 + .2 * u_band.z), 0., 1.) * u_alpha;
  a *= 1. - smoothstep(${(1 - FOOT_FADE).toFixed(3)}, 1., v_down);  // fading out near the bottom, as the flakes do
  gl_FragColor = vec4(u_ink * a, a);
}`;

// The blown snow's canvas: over the clouds and the sun, under the flakes.
export class Blizzard extends GpuLayer {
  constructor(view) {
    super(view, BLIZZARD_FADE);
    this.strength = 0;
  }

  build(gl) {
    const program = this.program(BLIZZARD_VERTEX, BLIZZARD_FRAGMENT, ["u_noise", "u_sheet", "u_ground", "u_band", "u_ink", "u_storm", "u_alpha",
      "u_frame"]);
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

  // Snowing or not, and in what wind: shown only past a gale. Fading away it keeps the strength it had.
  show(on, level, wind) {
    if (this.failed) return;
    const storm = on ? windStorm(wind) : 0;
    if (storm > 0) {
      this.strength = storm;
      this.push = windPush(wind);
      this.gusts = windGusts(wind);
    }
    // read here, after each reading, not on every frame
    this.dark = parseFloat(this.svg.style.getPropertyValue("--ef-darkness")) || 0;
    this.light = this.svg.classList.contains("ef-light");
    super.show(storm > 0, level);
  }

  attach() { this.view.overlay(this.canvas, .9); }
  // Soft: no more than the CSS pixels, and fewer on Medium. Filling a dashboard, over all of the scene.
  fit() {
    const size = this.view.fitFrame(this.canvas, Math.min(this.view.densityCap, 1), this.level === "high" ? 1170 : 800);
    if (size) this.covers = size.frame;  // (this.frame is the layer's frame callback)
    return size;
  }
  look() { return `${this.strength}|${Math.sign(this.push || 1)}|${this.dark}|${this.light}|${this.covers}`; }
  lost() { this.view.blizzardLost(); }
  gone() { this.view.blizzardGone(); }

  paint(now) {
    const gl = this.gl, u = this.u;
    const t = (now / 1000 % SNOW_PERIOD) / SNOW_PERIOD, turn = (n) => n * t % 1;
    // the wind now, easing to the reading's as the flakes' does (at once while held still)
    const live = this.running(), dt = live && this.clockAt !== undefined ? Math.min(.25, Math.max(0, now - this.clockAt) / 1000) : 0;
    this.clockAt = now;
    const k = live ? 1 - Math.exp(-dt / WIND_EASE) : 1;
    this.eased = (this.eased ?? this.strength) + (this.strength - (this.eased ?? this.strength)) * k;
    this.gale = (this.gale ?? Math.abs(this.push || 0)) + (Math.abs(this.push || 0) - (this.gale ?? 0)) * k;
    const dir = Math.sign(this.push || 1), gale = this.gale;
    gl.uniform4fv(u.u_frame, this.covers ?? [0, 0, 1170, 1408]);
    gl.uniform4fv(u.u_sheet, SHEET_TURNS.map(turn));
    gl.uniform2fv(u.u_ground, GROUND_TURNS.map(turn));
    // a gust that blows with the wind thickens the sheets, a lull thins them (the flakes swing with the same gust)
    const reach = (list) => list.reduce((sum, [units]) => sum + units, 0);
    const most = reach(GUSTS) * (1 + 1.5 * gale) + gale * reach(GALE_GUSTS);
    const surge = Math.min(1, Math.max(0, .5 + .5 * gust(t, gale) / most * (1 + .6 * (this.gusts || 0))));
    gl.uniform3f(u.u_band, blizzardBand(now), dir, surge);
    const inks = BLIZZARD_INKS[this.light ? "light" : "dark"];
    gl.uniform3fv(u.u_ink, inks[0].map((v, i) => v + (inks[1][i] - v) * this.dark));
    gl.uniform1f(u.u_storm, this.eased);
    // on the pale picture the white would wash out the labels' dark text: lighter there
    gl.uniform1f(u.u_alpha, this.fade * (this.light ? .55 : 1));
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
}

// Frost on the glass, one corner of it, in the corner's own frame (the corner at 0,0, the picture towards +x and +y),
// out to reach: what a cold window shows. Mostly grains of rime, thickest in the corner and creeping along both
// edges; short needles that grow in from the edges, barbed; and in the corner itself a crust of small crystals lying
// across each other. Each piece carries how far from the corner it is (at), so less cold shows less of it.
// Lines are [x1, y1, x2, y2, width, at], grains [x, y, radius, alpha, at], sparkles [x, y, size, at].
export function frostGrain(reach, seed) {
  const rnd = seeded(seed), lines = [], grains = [], sparkles = [];
  const smooth = (v) => { const k = Math.min(1, Math.max(0, v)); return k * k * (3 - 2 * k); };
  // how thick the frost lies at a point: most in the corner, some along the edges
  const thick = (x, y) => {
    const corner = Math.pow(1 - smooth(Math.hypot(x, y) / reach), 2);
    const edge = (1 - smooth(Math.min(x, y) / (reach * .1))) * (1 - smooth(Math.max(x, y) / reach)) * .55;
    return Math.max(corner, edge);
  };
  const count = Math.round(reach * reach * .018);
  for (let tries = 0; grains.length < count && tries < count * 10; tries++) {
    const x = rnd() * reach, y = rnd() * reach;
    if (rnd() > thick(x, y)) continue;
    const big = rnd() < .05;
    grains.push([x, y, big ? .8 + .7 * rnd() : .3 + .55 * rnd() * rnd(), .18 + .5 * rnd(), Math.hypot(x, y)]);
  }
  // needles in from both edges, more of them near the corner, with barbs leaning back towards the edge
  const needle = (x, y, angle, length, width) => {
    const at = Math.hypot(x, y), cos = Math.cos(angle), sin = Math.sin(angle);
    lines.push([x, y, x + cos * length, y + sin * length, width, at]);
    for (let t = .25 + .1 * rnd(); t < .85; t += .18 + .12 * rnd()) {
      const bx = x + cos * length * t, by = y + sin * length * t, len = length * .3 * (1 - t) * (.7 + .6 * rnd());
      for (const side of [-1, 1]) {
        if (rnd() < .35) continue;
        const turn = angle + side * (.6 + .5 * rnd());
        lines.push([bx, by, bx + Math.cos(turn) * len, by + Math.sin(turn) * len, width * .7, at + length * t]);
      }
    }
  };
  for (let i = 0; i < 28; i++) {
    const along = reach * .95 * Math.pow(rnd(), 1.4), length = (7 + 26 * rnd()) * (1 - .55 * along / reach);
    const lean = (rnd() - .5) * .5;
    if (i % 2) needle(along, rnd(), Math.PI / 2 + lean, length, .55 + .25 * rnd());
    else needle(rnd(), along, lean, length, .55 + .25 * rnd());
  }
  // the crust in the corner: crystals that share the ice's grain, so they cross at 60 degrees
  const grain = rnd() * Math.PI;
  for (let i = 0; i < 140; i++) {
    const r = reach * .3 * Math.pow(rnd(), 1.3), a = rnd() * Math.PI / 2;
    const x = r * Math.cos(a), y = r * Math.sin(a), length = (2.5 + 8 * rnd()) * (1 - .5 * r / (reach * .3));
    const angle = grain + Math.floor(rnd() * 3) * Math.PI / 3 + (rnd() - .5) * .12;
    const dx = Math.cos(angle) * length / 2, dy = Math.sin(angle) * length / 2;
    lines.push([x - dx, y - dy, x + dx, y + dy, .3 + .2 * rnd(), r]);
    if (rnd() < .5) {
      const turn = angle + (rnd() < .5 ? -1 : 1) * Math.PI / 3, len = length * (.3 + .3 * rnd()), t = rnd() * 2 - 1;
      lines.push([x + dx * t, y + dy * t, x + dx * t + Math.cos(turn) * len, y + dy * t + Math.sin(turn) * len, .28, r]);
    }
  }
  // a few grains that catch the light
  for (let i = 0; i < 7; i++) {
    const r = reach * .55 * Math.pow(rnd(), .8), a = rnd() * Math.PI / 2;
    sparkles.push([r * Math.cos(a), r * Math.sin(a), 2.5 + 3.5 * rnd(), r]);
  }
  return { lines, grains, sparkles };
}

// corner, the frost's reach at full frost (picture units; less at the bottom, where the labels are) and their seed.
// It grows up from the ground first: the bottom corners from the first frost, the top ones only from FROST_TOP on.
const FROST_CORNERS = [
  { x: 0, y: 0, reach: 300, seed: 3 },
  { x: 1170, y: 0, reach: 360, seed: 5 },
  { x: 0, y: 1408, reach: 200, seed: 8 },
  { x: 1170, y: 1408, reach: 230, seed: 13 },
];
export const FROST_TOP = 6 / 13;  // the share of frost (0 at 3 °C, 1 at −10 °C) a top corner waits for: −3 °C
// How grown a corner's frost is, for the frost overall (0 to 1).
export const cornerFrost = (frost, top) => top ? Math.max(0, Math.min(1, (frost - FROST_TOP) / (1 - FROST_TOP))) : frost;
const FROST_SHADES = 8;  // alpha steps the pieces are batched in: one stroke or fill per step (and width)

export class GlassFrost {
  constructor(view) {
    this.view = view;
    this.svg = view.svg;
    this.level = -1;
    const box = this.box = document.createElement("div");
    box.setAttribute("aria-hidden", "true");
    box.style.cssText = "position:absolute;pointer-events:none;opacity:0;transition:opacity 2.4s ease";
    this.corners = FROST_CORNERS.map((c) => {
      const canvas = document.createElement("canvas");
      const w = c.reach / 1170 * 100, h = c.reach / 1408 * 100;
      canvas.style.cssText = `position:absolute;width:${w}%;height:${h}%;${c.x ? "right" : "left"}:0;${c.y ? "bottom" : "top"}:0`;
      box.append(canvas);
      return { ...c, canvas, frost: frostGrain(c.reach, c.seed) };
    });
    this.resizer = typeof ResizeObserver === "function" ? new ResizeObserver(() => this.place()) : null;
  }

  // frost: 0 (none) to 1 (fully grown, at FROST_FULL)
  show(frost) {
    const level = Math.round(frost * 20) / 20;
    if (level > 0 && !this.box.isConnected) {
      this.view.overlay(this.box, 2);
      this.resizer?.observe(this.svg);
    }
    const dark = parseFloat(this.svg.style.getPropertyValue("--ef-darkness")) || 0;
    const opacity = level > 0 ? (1 - .3 * dark).toFixed(2) : "0";
    if (this.box.style.opacity !== opacity) this.box.style.opacity = opacity;
    const light = this.svg.classList.contains("ef-light");
    if (level > 0 && (level !== this.level || light !== this.light)) {
      this.level = level;
      this.light = light;
      this.place(true);
    }
  }

  // again: drawn afresh at the size it has (a new reach or theme), without measuring the page, which would force the
  // browser to lay it all out there and then
  place(again = false) {
    if (!this.box.isConnected) return;
    const cap = Math.min(this.view.densityCap, 2);
    const area = this.view.fillArea, key = area ? `${area.left},${area.top ?? 0},${area.width},${area.height},${area.boxHeight ?? ""}` : "";
    if (!again || !this.width || cap !== this.cap || key !== this.area) {
      this.cap = cap;
      this.area = key;
      if (!area && this.covering) {
        this.covering = false;
        for (const { canvas, reach } of this.corners) Object.assign(canvas.style, { width: `${reach / 1170 * 100}%`, height: `${reach / 1408 * 100}%` });
      }
      const size = area ? this.cover(area, cap) : this.view.fit(this.box, cap);
      if (!size || !size.w) return;
      if (size.w === this.width && !again) return;
      this.width = size.w;
    }
    const scale = this.width / 1170;
    for (const corner of this.corners) this.paint(corner, scale);
  }

  // Filling a dashboard (view.fillArea, CSS pixels from the card's box): the frost keeps to the corners of the whole
  // picture, each corner as big as on the card's box (the box's height: area.boxHeight, or the picture's). Back in
  // the card, its corners are shares of the box again. Returns the box's width in device pixels, as fit does.
  cover(area, cap) {
    const unit = (area.boxHeight ?? area.height) / 1408;
    Object.assign(this.box.style, { left: `${area.left}px`, top: `${area.top ?? 0}px`, width: `${area.width}px`, height: `${area.height}px` });
    for (const { canvas, reach } of this.corners) Object.assign(canvas.style, { width: `${reach * unit}px`, height: `${reach * unit}px` });
    this.covering = true;
    return { w: Math.round(1170 * unit * Math.min(devicePixelRatio || 1, cap)) };
  }

  paint(corner, scale) {
    const { canvas, reach, frost } = corner;
    const px = Math.max(1, Math.round(reach * scale));
    if (canvas.width !== px) { canvas.width = px; canvas.height = px; }
    const g = canvas.getContext("2d");
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, px, px);
    const grown = cornerFrost(this.level, !corner.y);
    if (grown <= 0) return;
    // the corner at 0,0 and the picture towards +x, +y, in picture units
    const sx = corner.x ? -1 : 1, sy = corner.y ? -1 : 1;
    g.setTransform(sx * scale, 0, 0, sy * scale, corner.x ? px : 0, corner.y ? px : 0);
    const front = reach * (.35 + .65 * grown);  // how far the frost has grown
    const fade = (v, from, to) => { const k = Math.min(1, Math.max(0, (v - from) / (to - from))); return 1 - k * k * (3 - 2 * k); };
    const shown = (at, x, y) => fade(at, front * .5, front) * fade(Math.hypot(x, y), reach * .6, reach * .98);
    // a frosted veil, thickest in the corner
    const veil = g.createRadialGradient(0, 0, 0, 0, 0, front * .7);
    veil.addColorStop(0, this.light ? "rgba(236,243,252,.5)" : "rgba(214,228,246,.13)");
    veil.addColorStop(.4, this.light ? "rgba(236,243,252,.16)" : "rgba(214,228,246,.04)");
    veil.addColorStop(1, "rgba(214,228,246,0)");
    g.fillStyle = veil;
    g.fillRect(0, 0, reach, reach);
    const ink = this.light ? "112,132,160" : "232,242,255";
    // the grains, never less than about a pixel across (a smaller one is drawn bigger and fainter)
    const least = .55 / scale, dots = new Map();
    for (const [x, y, r, alpha, at] of frost.grains) {
      if (at > front) continue;
      const size = Math.max(r, least), shade = Math.round(alpha * (r * r) / (size * size) * shown(at, x, y) * FROST_SHADES);
      if (!shade) continue;
      let path = dots.get(shade);
      if (!path) dots.set(shade, path = new Path2D());
      path.moveTo(x + size, y);
      path.arc(x, y, size, 0, TAU);
    }
    for (const [shade, path] of dots) {
      g.fillStyle = `rgba(${ink},${(shade / FROST_SHADES).toFixed(3)})`;
      g.fill(path);
    }
    // needles and crust, batched by shade and width
    const strokes = new Map();
    for (const [x1, y1, x2, y2, w, at] of frost.lines) {
      if (at > front) continue;
      const shade = Math.round(.8 * shown(at, x2, y2) * FROST_SHADES);
      if (!shade) continue;
      const key = shade * 100 + Math.round(w * 20);
      let path = strokes.get(key);
      if (!path) strokes.set(key, path = new Path2D());
      path.moveTo(x1, y1);
      path.lineTo(x2, y2);
    }
    g.lineCap = "round";
    const pass = (color, width, alpha) => {
      for (const [key, path] of strokes) {
        g.strokeStyle = `rgba(${color},${(Math.floor(key / 100) / FROST_SHADES * alpha).toFixed(3)})`;
        g.lineWidth = Math.max(least, width((key % 100) / 20));
        g.stroke(path);
      }
    };
    pass(this.light ? "150,170,196" : "190,215,250", (w) => w * 3, .12);  // a faint glow round each
    pass(ink, (w) => w, 1);
    // a few grains that catch the light
    for (const [x, y, size, at] of frost.sparkles) {
      const a = shown(at, x, y);
      if (a < .05) continue;
      const halo = g.createRadialGradient(x, y, 0, x, y, size);
      halo.addColorStop(0, `rgba(255,255,255,${(.85 * a).toFixed(3)})`);
      halo.addColorStop(.2, `rgba(225,238,255,${(.3 * a).toFixed(3)})`);
      halo.addColorStop(1, "rgba(225,238,255,0)");
      g.fillStyle = halo;
      g.fillRect(x - size, y - size, size * 2, size * 2);
      g.strokeStyle = `rgba(255,255,255,${(.6 * a).toFixed(3)})`;
      g.lineWidth = Math.max(least, .4);
      g.beginPath();
      g.moveTo(x - size * 1.3, y);
      g.lineTo(x + size * 1.3, y);
      g.moveTo(x, y - size * 1.3);
      g.lineTo(x, y + size * 1.3);
      g.stroke();
    }
  }

  destroy() {
    this.resizer?.disconnect();
    this.box.remove();
  }
}
