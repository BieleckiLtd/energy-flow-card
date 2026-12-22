// Weather drawn with WebGL on a canvas of its own over the picture: the snow, the rain and the clouds. The svg's own
// weather is moved by CSS, and every frame of it made the browser paint the picture again under each raindrop, flake
// or cloud; a layer here is one draw call a frame and no script per drop.
//
// A layer comes and goes with a fade, draws only while the picture may move, at most at its own rate (none: drawn
// once and held still), and once more when it stops. A subclass builds its program (build), puts its canvas in place
// (attach), sizes it (fit), says what a still frame shows (look) and draws a frame (paint).
import { compileProgram } from "./pulse-painter.js";

// How hard the wind blows the rain, the drops and the snow sideways: 0 in a breeze, 1 (or −1, to the left) in a gale. wind:
// { speed (m/s), from (degrees) }; a westerly blows to the right.
export function windPush(wind) {
  if (!wind || !Number.isFinite(wind.speed)) return 0;
  const strength = Math.min(1, Math.max(0, (wind.speed - 4) / 14));
  return Math.round((Math.sin((wind.from ?? 270) * Math.PI / 180) > 0 ? -1 : 1) * strength * 10) / 10;
}

// The share of a layer's height, at its foot, over which the snow, the rain and the drops on the glass fade out as
// they near the bottom, so they do not vanish at the edge (the 3D scene's rain and snow too: scene/shaders.js).
export const FOOT_FADE = .25;

// A new wind is eased to, not jumped to: the snow, the rain and the clouds move on at its pace over a few seconds.
// The ease's time constant (s).
export const WIND_EASE = 2.5;

// How far past a gale the wind is: 0 up to about 45 km/h, 1 from about 90 km/h (a storm), where snow turns to a
// blizzard. Gusts (wind.gust, m/s, when the weather gives them) count for a little.
export function windStorm(wind) {
  if (!wind || !Number.isFinite(wind.speed)) return 0;
  const gust = Number.isFinite(wind.gust) ? Math.max(0, wind.gust - wind.speed) : 0;
  const k = Math.min(1, Math.max(0, (wind.speed + .3 * gust - 12.5) / 12.5));
  return Math.round(k * k * (3 - 2 * k) * 10) / 10;
}

// How gusty the wind is, from the gusts over its mean speed: 0 (steady, or no gusts given) to 1 (8 m/s or more over).
export function windGusts(wind) {
  if (!wind || !Number.isFinite(wind.speed) || !Number.isFinite(wind.gust)) return 0;
  return Math.round(Math.min(1, Math.max(0, (wind.gust - wind.speed) / 8)) * 10) / 10;
}

// Whether what an IntersectionObserver watches is on the screen, from what it is told: the last record is how things
// are now. On a slow page one call can carry two, unseen before the page was laid out and then seen; going by the first,
// the 3D scene took itself for unseen and stood still for good.
export const onScreen = (records) => records.at(-1).isIntersecting;

export class GpuLayer {
  constructor(view, fade) {
    this.view = view;
    this.svg = view.svg;
    this.fadeTime = fade;
    this.raf = this.wait = 0;
    this.fade = 0;
    this.target = 0;
    this.fadeAt = 0;
    const canvas = this.canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    canvas.style.cssText = "position:absolute;pointer-events:none;visibility:hidden";
    const gl = this.gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false });
    if (!gl || !this.build(gl)) { this.failed = true; gl?.getExtension("WEBGL_lose_context")?.loseContext(); return; }
    canvas.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      if (this.dead) return;  // let go of on purpose (see destroy)
      this.destroy();
      this.lost();
    });
    this.frame = (now) => {
      this.raf = 0;
      const start = performance.now();
      this.draw(now);
      if (this.running()) this.next(start);
    };
    this.resizer = typeof ResizeObserver === "function" ? new ResizeObserver(() => this.place()) : null;
  }

  program(vertex, fragment, uniforms) {
    const gl = this.gl, program = compileProgram(gl, vertex, fragment);
    if (!program) return null;
    gl.useProgram(program);
    this.u = Object.fromEntries(uniforms.map((n) => [n, gl.getUniformLocation(program, n)]));
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0);
    return program;
  }

  // Frames a second while the picture moves: on High every screen refresh, else the pulses' rate. 0: held still.
  fps() { return this.level === "high" ? Infinity : 30; }
  lost() {}  // the GPU took the context back
  gone() {}  // faded away
  look() { return ""; }  // what a still frame shows, past the fade and the size: drawn again only when it changes

  show(on, level) {
    if (this.failed) return;
    const relevel = this.level !== undefined && level !== this.level;
    this.level = level;
    if (relevel) this.place();  // a new density cap
    const target = on ? 1 : 0;
    if (target !== this.target) {
      this.target = target;
      this.fadeFrom = this.fade;
      // still (off screen, Reduce Motion or held still), it comes or goes at once
      this.fadeAt = this.view.pulsesRun() && this.fps() ? performance.now() : 0;
      if (!this.fadeAt) this.fade = target;
    }
    if (on && !this.canvas.isConnected) {
      this.attach();
      this.resizer?.observe(this.svg);
      this.width = 0;
      this.place();
    }
    this.sync();
  }

  place() {
    if (this.failed || !this.canvas.isConnected) return;
    const size = this.fit();
    if (!size || !size.w || !size.h || (size.w === this.canvas.width && size.h === this.canvas.height && this.width)) return;
    this.canvas.width = this.width = size.w;
    this.canvas.height = size.h;
    this.gl.viewport(0, 0, size.w, size.h);
    this.drawn = null;
    this.draw(performance.now());
  }

  running() {
    return !this.failed && this.fps() > 0 && this.view.pulsesRun() && (this.target > 0 || this.fade > 0);
  }

  // At once at every refresh, else on a timer (so the page is not woken every screen refresh).
  next(drawnAt) {
    if (this.raf || this.wait) return;
    const fps = this.fps();
    if (fps === Infinity) { this.raf = requestAnimationFrame(this.frame); return; }
    const spent = drawnAt ? Math.max(0, performance.now() - drawnAt) : 0;
    this.wait = setTimeout(() => { this.wait = 0; this.raf = requestAnimationFrame(this.frame); }, Math.max(0, 1000 / fps - spent - 10));
  }

  stopFrames() {
    cancelAnimationFrame(this.raf);
    clearTimeout(this.wait);
    this.raf = this.wait = 0;
  }

  sync() {
    if (this.failed) return;
    if (this.running()) { this.drawn = null; this.next(); return; }
    this.stopFrames();
    if (this.fadeAt) { this.fade = this.target; this.fadeAt = 0; }
    // held still: drawn again only when it would look different (readings come in far more often than that)
    const drawn = `${this.fade}|${this.width}|${this.look()}`;
    if (drawn === this.drawn) return;
    this.drawn = drawn;
    this.draw(performance.now());
  }

  draw(now) {
    if (this.failed || !this.width) return;
    if (this.fadeAt) {
      const k = Math.min(1, (now - this.fadeAt) / this.fadeTime);
      this.fade = this.fadeFrom + (this.target - this.fadeFrom) * k * k * (3 - 2 * k);
      if (k >= 1) this.fadeAt = 0;
    }
    const gl = this.gl;
    gl.clear(gl.COLOR_BUFFER_BIT);
    const shown = this.fade > 0;
    if (shown !== this.shown) {
      this.shown = shown;
      this.canvas.style.visibility = shown ? "inherit" : "hidden";  // inherit: hidden with its host
    }
    if (!shown) {
      if (!this.target) this.gone();
      return;
    }
    this.paint(now);
  }

  destroy() {
    if (this.dead) return;
    this.dead = true;
    this.stopFrames();
    this.failed = true;
    this.resizer?.disconnect();
    this.gl?.getExtension("WEBGL_lose_context")?.loseContext();
    this.canvas.remove();
  }
}
