import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { batteryGroup, batteryKeys, capacityKwh, groupName, groupsBatteries, oneBattery } from "../src/packs.js";
import { batteryToBattery } from "../src/view.js";
import { WORDS } from "../src/words.js";
import { localeFor, useLocale } from "../src/locale.js";

const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} is not ${b}`);

test("a capacity is read in kWh, Wh or Ah, from a text or from a sensor with its unit", () => {
  near(capacityKwh(13.5), 13.5);
  near(capacityKwh("13,5 kWh"), 13.5);
  near(capacityKwh("9800Wh"), 9.8);
  near(capacityKwh("280 Ah"), 14.336);
  near(capacityKwh("100 ah", 48), 4.8);
  near(capacityKwh("280", 51.2, "Ah"), 14.336);
  near(capacityKwh("280000", undefined, "mAh"), 14.336);
  for (const none of [undefined, null, "", "unavailable", "0", "-5", "12 V", "sensor.bms"]) assert.equal(capacityKwh(none), null, String(none));
});

test("the charge goes by what each battery holds, the power is their sum", () => {
  const one = oneBattery([{ power: -1200, soc: 90, capacity: 15 }, { power: 400, soc: 10, capacity: 5 }]);
  near(one.soc, 70);
  assert.equal(one.power, -800);
  assert.equal(one.partial, false);
});

test("without every capacity they count the same", () => {
  near(oneBattery([{ power: 0, soc: 90, capacity: 15 }, { power: 0, soc: 10, capacity: null }]).soc, 50);
});

test("a battery with no reading is left out of the average, and the home is then not worked out", () => {
  const one = oneBattery([{ power: 500, soc: 80, capacity: 10 }, { power: null, soc: null, capacity: null }]);
  assert.deepEqual(one, { power: 500, soc: 80, partial: true, between: 0 });
  assert.deepEqual(oneBattery([{}, {}]), { power: null, soc: null, partial: true, between: 0 });
  assert.match(readFileSync("src/view.js", "utf8"), /b1\.partial \? null : b1\.power/);
});

test("one battery charging another is seen though their total hides it", () => {
  const passed = (powers, others) => batteryToBattery(oneBattery(powers.map((power) => ({ power }))), others);
  assert.equal(passed([1250, -1200]), 1200);
  assert.equal(passed([1500, -1200], { solar: 0, grid: 0 }), 1200);      // 0.3 kW of it runs the house
  assert.equal(passed([800, 700, -1500]), 1500);
  assert.equal(passed([1200, -1200], { grid: -300 }), 1200);
  assert.equal(passed([3000, -500]), 0);                                 // mostly the house: the total says so
  assert.equal(passed([1200, -1200], { solar: 3000 }), 0);               // the sun charges the one, the other runs the house
  assert.equal(passed([2000, -3000], { grid: 2000 }), 0);                // no more than what they take from the grid
  assert.equal(passed([1200, -1200], { ev: -1200 }), 0);                 // the car charges it
  assert.equal(passed([600, -1200, null], { solar: 100 }), 0);
  for (const none of [[40, -40], [900, 300], [-900, -300], [], [null, null]]) assert.equal(passed(none), 0);
  assert.equal(batteryToBattery({ power: 500, soc: 40 }), 0);            // a battery of its own
  assert.equal(batteryToBattery(), 0);
});

test("batteries are drawn as one, and up to two separately if the config says so", () => {
  const drawn = (config, count) => groupsBatteries(batteryGroup(config).separate, count);
  for (const config of [undefined, {}, { separate: false }, { separate: "no", name: "Pack" }])
    assert.deepEqual([1, 2, 3].map((n) => drawn(config, n)), [false, true, true]);
  for (const config of [{ separate: true }, { separate: "yes" }]) assert.deepEqual([1, 2, 3].map((n) => drawn(config, n)), [false, false, true]);
  assert.deepEqual(batteryKeys({ battery10: {}, battery2: {}, battery1: { show: false }, batteries: {}, home: {} }), ["battery2", "battery10"]);
});

test("the label is the given name, or the language's own word, and how many", () => {
  assert.equal(groupName("Powerbank", 3), "Powerbank × 3");
  for (const [language, name] of [["en-GB", "Battery × 3"], ["pl", "Bateria × 3"], ["hu", "Akkumulátor × 3"]]) {
    useLocale(localeFor(language));
    assert.equal(groupName("", 3), name);
  }
  for (const language of Object.keys(WORDS)) {
    useLocale(localeFor(language));
    assert.match(groupName("", 2), /^\p{Lu}\p{L}+ × 2$/u, language);
  }
  useLocale(localeFor("en-GB"));
});
