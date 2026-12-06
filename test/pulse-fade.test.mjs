import test from "node:test";
import assert from "node:assert/strict";
import { fadeLevel, PULSE_FADE } from "../src/pulse-painter.js";

test("no fade is full strength", () => {
  assert.equal(fadeLevel(null, 123), 1);
});

test("a flow fades in from nothing and out to nothing, eased at both ends", () => {
  const fadeIn = [1000, PULSE_FADE, 0, 1], fadeOut = [1000, PULSE_FADE, 1, 1];
  assert.equal(fadeLevel(fadeIn, 1000), 0);
  assert.equal(fadeLevel(fadeIn, 1000 + PULSE_FADE), 1);
  assert.equal(fadeLevel(fadeIn, 1000 + PULSE_FADE / 2), 0.5);
  assert.ok(fadeLevel(fadeIn, 1000 + PULSE_FADE * .1) < .1);  // starts gently
  assert.equal(fadeLevel(fadeOut, 1000), 1);
  assert.equal(fadeLevel(fadeOut, 1000 + PULSE_FADE), 0);
  assert.equal(fadeLevel(fadeOut, 99999), 0);
  // the old way out and the new way in add up to one all through the cross-fade
  for (let t = 0; t <= PULSE_FADE; t += 50) {
    assert.ok(Math.abs(fadeLevel(fadeIn, 1000 + t) + fadeLevel(fadeOut, 1000 + t) - 1) < 1e-9);
  }
});

test("a flow still fading in leaves from where it had got to", () => {
  assert.equal(fadeLevel([0, PULSE_FADE, 1, .4], 0), .4);
  assert.equal(fadeLevel([0, PULSE_FADE, 1, .4], PULSE_FADE / 2), .2);
});
