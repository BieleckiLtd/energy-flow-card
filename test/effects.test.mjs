import test from "node:test";
import assert from "node:assert/strict";
import { choppy, effectsLevel, motionSettingsPath, christmasSeason, parseDevicePrefs, readDevicePrefs, writeDevicePrefs, DEVICE_PREFS_KEY } from "../src/view.js";

const frames = (pattern, n = 600) => Array.from({ length: n }, (_, i) => pattern(i));

test("even frames are smooth, at any rate the browser allows", () => {
  assert.equal(choppy(frames(() => 16.7)), false);
  assert.equal(choppy(frames(() => 8.3)), false);
  assert.equal(choppy(frames(() => 33.3)), false);  // capped at 30 fps
  assert.equal(choppy(frames((i) => (i % 40 ? 16.7 : 33.4))), false);  // the odd dropped frame
});

test("frequently dropped or very slow frames are choppy", () => {
  assert.equal(choppy(frames((i) => (i % 3 ? 16.7 : 50))), true);
  assert.equal(choppy(frames((i) => (i % 2 ? 16.7 : 33.4))), true);
  assert.equal(choppy(frames(() => 60)), true);
});

test("detail levels, with the names 0.4.0 used", () => {
  assert.equal(effectsLevel(undefined), "auto");
  assert.equal(effectsLevel("medium"), "medium");
  assert.equal(effectsLevel("full"), "high");
  assert.equal(effectsLevel("reduced"), "low");
  assert.equal(effectsLevel("nonsense"), "auto");
});

test("the Reduce Motion switch is named for each system", () => {
  const ios = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15";
  assert.equal(motionSettingsPath(ios, "iPhone", 5), "Settings → Accessibility → Motion → Reduce Motion");
  assert.equal(motionSettingsPath("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", "MacIntel", 5),
    "Settings → Accessibility → Motion → Reduce Motion");  // an iPad
  assert.equal(motionSettingsPath("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", "MacIntel", 0),
    "System Settings → Accessibility → Display → Reduce motion");
  assert.equal(motionSettingsPath("Mozilla/5.0 (Linux; Android 14)", "Linux armv8l", 5),
    "Settings → Accessibility → Remove animations");
  assert.equal(motionSettingsPath("Mozilla/5.0 (Windows NT 10.0; Win64; x64)", "Win32", 0),
    "Settings → Accessibility → Visual effects → Animation effects");
  assert.equal(motionSettingsPath("Mozilla/5.0 (X11; Linux x86_64)", "Linux x86_64", 0), "");
});

test("light mode swaps only the colours left at their defaults", async () => {
  const { themed, DEFAULTS, LIGHT } = await import("../src/view.js");
  const cfg = (light, grid = DEFAULTS.grid.color, background = DEFAULTS.look.background) => ({ light, grid: { color: grid }, look: { background } });
  assert.equal(themed(cfg(false), "grid", "color"), DEFAULTS.grid.color);
  assert.equal(themed(cfg(true), "grid", "color"), LIGHT.grid.color);
  assert.equal(themed(cfg(true), "look", "background"), LIGHT.look.background);
  assert.equal(themed(cfg(true, "#ff0000"), "grid", "color"), "#ff0000");
  assert.equal(themed(cfg(true, undefined, "#123456"), "look", "background"), "#123456");
});

test("seasonal period spans 6 December to 6 January", () => {
  assert.equal(christmasSeason(new Date(2026, 11, 5).getTime()), false);
  assert.equal(christmasSeason(new Date(2026, 11, 6).getTime()), true);
  assert.equal(christmasSeason(new Date(2026, 11, 25).getTime()), true);
  assert.equal(christmasSeason(new Date(2027, 0, 6).getTime()), true);
  assert.equal(christmasSeason(new Date(2027, 0, 7).getTime()), false);
  assert.equal(christmasSeason(new Date(2026, 6, 15).getTime()), false);
});

test("device prefs persist across localStorage and cookie backup, and Auto clears stale downgrades", () => {
  const store = new Map();
  const prevStorage = globalThis.localStorage;
  const prevDoc = globalThis.document;
  const prevDispatch = globalThis.dispatchEvent;
  const events = [];
  let cookieJar = "";
  globalThis.localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => { store.set(k, String(v)); },
    removeItem: (k) => { store.delete(k); },
  };
  globalThis.document = {
    get cookie() { return cookieJar; },
    set cookie(v) { cookieJar = String(v).split(";")[0]; },
  };
  globalThis.dispatchEvent = (ev) => { events.push(ev.type); return true; };
  try {
    assert.deepEqual(parseDevicePrefs({ effects: "high", theme: "light", weather: false, festive: false, junk: 1 }), {
      effects: "high", theme: "light", weather: false, festive: false,
    });
    assert.deepEqual(parseDevicePrefs({ effects: "invalid", theme: "nope", weather: "yes" }), {});

    // Persist choices and verify recovery from cookie if localStorage is wiped
    writeDevicePrefs({ effects: "medium", theme: "dark", weather: false, festive: false });
    assert.deepEqual(readDevicePrefs(), { effects: "medium", theme: "dark", weather: false, festive: false });
    store.delete(DEVICE_PREFS_KEY);
    assert.deepEqual(readDevicePrefs(), { effects: "medium", theme: "dark", weather: false, festive: false });
    assert.ok(store.has(DEVICE_PREFS_KEY));  // re-hydrated

    // Selecting Auto clears any cached auto-downgrade in energy-flow-card.effects
    store.set("energy-flow-card.effects", JSON.stringify({ level: "low", density: 1.5, motionHintSeen: true }));
    writeDevicePrefs({ effects: "auto" });
    assert.deepEqual(JSON.parse(store.get("energy-flow-card.effects")), { motionHintSeen: true });
    assert.ok(events.includes(DEVICE_PREFS_KEY));
    assert.ok(events.includes("energy-flow-card.effects"));
  } finally {
    globalThis.localStorage = prevStorage;
    globalThis.document = prevDoc;
    globalThis.dispatchEvent = prevDispatch;
  }
});
