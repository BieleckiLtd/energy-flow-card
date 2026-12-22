// Whether the card is on the screen, from an IntersectionObserver's records.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { onScreen } from "../src/gpu-layer.js";

test("of several records in one call the last says whether it is seen now", () => {
  const records = (...seen) => seen.map((isIntersecting) => ({ isIntersecting }));
  assert.equal(onScreen(records(false, true)), true);  // as a slow Mac told it: the scene stood still for good
  assert.equal(onScreen(records(true, false)), false);
  assert.equal(onScreen(records(true)), true);
});

test("every observer of the card goes by it", () => {
  for (const file of ["scene/scene.js", "view.js", "timeline.js"]) {
    const made = readFileSync(new URL(`../src/${file}`, import.meta.url), "utf8").split("new IntersectionObserver(").slice(1);
    assert.ok(made.length, file);
    for (const code of made) assert.match(code.slice(0, 120), /onScreen\(records\)/, file);
  }
});
