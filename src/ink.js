// Ink for what is written over the 3D scene. The sky behind the labels and the daily charts goes from dark to pale
// within one picture (a light-themed night above all), so each piece takes light or dark ink from what is right behind
// it, and a colour keeps its hue and only moves as far lighter or darker as it takes to be read there.
// Light and dark ink read alike at a luminance of some .22. Near it the theme's own stays, then the one there was.
const INK_TURN = { light: .2, dark: .33 }, INK_KEEP = .025;
const INKS = {
  dark: { ink: "#f6f7fa", quiet: "#c4cad4", green: "#77db9e", forecast: "#ffb471", yellow: "#f5c75d" },  // on dark
  light: { ink: "#13253a", quiet: "#34485f", green: "#08784c", forecast: "#b35400", yellow: "#aa6600" },
};
export const INK_TEXT = 4.5, INK_LINE = 2.5;  // contrast (WCAG): words, and a line of a chart, which keeps more of its colour

export function inkRgb(colour) {
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(colour ?? "").trim())?.[1];
  if (!hex) return null;
  const full = hex.length === 3 ? [...hex].map(c => c + c).join("") : hex;
  return [0, 2, 4].map(i => parseInt(full.slice(i, i + 2), 16));
}
const inkLinear = c => (c /= 255) <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4;
const inkCoded = c => 255 * (c <= .0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - .055);
export const inkLuminance = rgb => { const [r, g, b] = rgb.map(inkLinear); return .2126 * r + .7152 * g + .0722 * b; };
export function inkContrast(a, b) {
  const [x, y] = [inkLuminance(a), inkLuminance(b)];
  return (Math.max(x, y) + .05) / (Math.min(x, y) + .05);
}

// Whether what is behind is dark, so it takes light ink. `light`: the theme; `was`: the last answer.
export function inkOnDark(behind, light, was = null) {
  return inkLuminance(behind) < INK_TURN[light ? "light" : "dark"] + (was === null ? 0 : was ? INK_KEEP : -INK_KEEP);
}

// OKLCH: the same hue at another lightness.
function inkLch(rgb) {
  const [r, g, b] = rgb.map(inkLinear);
  const l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b),
    s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
  const a = 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, c = .0259040371 * l + .7827717662 * m - .808675766 * s;
  return [.2104542553 * l + .793617785 * m - .0040720468 * s, Math.hypot(a, c), Math.atan2(c, a)];
}
function inkFromLch(L, C, h) {
  const at = c => {
    const a = c * Math.cos(h), b = c * Math.sin(h);
    const l = (L + .3963377774 * a + .2158037573 * b) ** 3, m = (L - .1055613458 * a - .0638541728 * b) ** 3, s = (L - .0894841775 * a - 1.291485548 * b) ** 3;
    return [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s,
      -.0041960863 * l - .7034186147 * m + 1.707614701 * s];
  };
  const fits = rgb => rgb.every(v => v > -.0005 && v < 1.0005);
  let lo = 0, hi = C;
  if (!fits(at(C))) {  // as colourful as the screen can show it there
    for (let i = 0; i < 12; i++) { const mid = (lo + hi) / 2; if (fits(at(mid))) lo = mid; else hi = mid; }
    C = lo;
  }
  return at(C).map(v => Math.round(inkCoded(Math.max(0, Math.min(1, v)))));
}

// The colour as it is if it reads on what is behind, else as much lighter (on dark) or darker as it takes.
export function inkOver(colour, behind, contrast, onDark) {
  const own = inkRgb(colour);
  if (!own || inkContrast(own, behind) >= contrast) return colour;
  const [L, C, h] = inkLch(own);
  let near = L, far = onDark ? .985 : .16;
  if (onDark ? near > far : near < far) return colour;
  for (let i = 0; i < 12; i++) {
    const mid = (near + far) / 2, reads = inkContrast(inkFromLch(mid, C, h), behind) >= contrast;
    // (on its way it may first pass what is behind)
    if (reads && (inkLuminance(inkFromLch(mid, C, h)) > inkLuminance(behind)) === onDark) far = mid; else near = mid;
  }
  return "#" + inkFromLch(far, C, h).map(v => v.toString(16).padStart(2, "0")).join("");
}

// The charts' inks on what is behind them.
export function inkSet(behind, light, was = null) {
  const onDark = inkOnDark(behind, light, was), base = INKS[onDark ? "dark" : "light"];
  return { onDark, ...Object.fromEntries(Object.entries(base).map(([name, colour]) =>
    [name, inkOver(colour, behind, name === "forecast" ? INK_LINE : INK_TEXT, onDark)])) };
}

// The colour of a small picture ({ width, height, data }) under a box of it, in shares from 0 to 1: the median of its
// pixels, so the Sun behind one end of a line of words does not speak for all of it. Null where the box is outside it.
export function inkBehind({ width, height, data }, left, top, right, bottom) {
  if (!(right > 0 && bottom > 0 && left < 1 && top < 1)) return null;
  const span = (from, to, size) => {
    const a = Math.max(0, Math.min(size - 1, Math.floor(from * size)));
    return [a, Math.max(a + 1, Math.min(size, Math.ceil(to * size)))];
  };
  const [x0, x1] = span(left, right, width), [y0, y1] = span(top, bottom, height), channels = [[], [], []];
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) for (let c = 0; c < 3; c++) channels[c].push(data[(y * width + x) * 4 + c]);
  return channels.map(list => { list.sort((a, b) => a - b); return (list[list.length - 1 >> 1] + list[list.length >> 1]) / 2; });
}
