import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const svg = readFileSync(new URL("../src/energy-flow.svg", import.meta.url), "utf8");

test("the built card carries its pictures inline (both cars, the festive window): its snapshots draw the svg as an image, which loads nothing", () => {
  const bundle = readFileSync(new URL("../dist/energy-flow-card.js", import.meta.url), "utf8");
  assert.equal(bundle.match(/href=\\"data:image\/webp;base64,/g)?.length, 5);
  assert.ok(!/href=\\"[\w-]+\.webp/.test(bundle));
});

test("each car has its picture and its shadow, and only the sedan shows before the card configures it", () => {
  for (const car of ["sedan", "suv"]) {
    const group = svg.match(new RegExp(`<g data-car="${car}"[^>]*>([\\s\\S]*?)</g>`));
    assert.ok(group, car);
    assert.equal(/display="none"/.test(group[0].split(">")[0]), car !== "sedan", car);
    for (const file of [`${car}.webp`, `${car}-shadow.webp`]) {
      assert.ok(group[1].includes(`href="${file}"`), file);
      assert.ok(existsSync(new URL(`../src/cars/${file}`, import.meta.url)), file);
    }
  }
});

test("the garage has no left jamb: the doorway runs off the card's left edge", () => {
  assert.ok(!svg.includes("ef-jamb-l"));
  assert.ok(!svg.includes('class="ef-open-jamb" d="M0 711'));
});
