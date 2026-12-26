import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { WORDS, WORD_KEYS, WORD_SAME } from "../src/words.js";
import { localeFor, localeChoices, useLocale, say, decimals, plainNumber, dayText, headline, sayInline, capitals } from "../src/locale.js";
import { priceText } from "../src/prices.js";
import { dailyReading } from "../src/timeline.js";
import { fmtPopupPower, resolveHour12 } from "../src/popup.js";

const speak = (language, numbers) => useLocale(localeFor(language, numbers));
test.afterEach(() => speak("en-GB"));
const holes = (text) => (text.match(/\{\w+\}/g) || []).sort().join();

test("every language is whole: all words, none empty, with the same blanks to fill in", () => {
  for (const [language, table] of Object.entries(WORDS)) {
    assert.deepEqual(Object.keys(table), Object.keys(WORD_KEYS), language);
    for (const [group, keys] of Object.entries(WORD_KEYS)) {
      const texts = table[group].split("|");
      assert.equal(texts.length, keys.length, `${language} ${group}`);
      texts.forEach((text, i) => {
        assert.ok(text.trim() && text === text.trim(), `${language} ${keys[i]}`);
        assert.equal(holes(text), holes(keys[i]), `${language} ${keys[i]}`);
      });
    }
  }
  const all = Object.values(WORD_KEYS).flat();
  assert.equal(new Set(all).size, all.length);
  for (const [text, same] of Object.entries(WORD_SAME)) assert.ok(all.includes(same) && !all.includes(text), text);
});

test("every text the card says has a translation", () => {
  const words = localeFor("pl").words, missing = [];
  for (const file of readdirSync(new URL("../src/", import.meta.url)).filter(f => f.endsWith(".js") && f !== "locale.js")) {
    const source = readFileSync(new URL("../src/" + file, import.meta.url), "utf8");
    for (const [, text] of source.matchAll(/\bsay(?:Inline)?\("((?:[^"\\]|\\.)+)"/g)) if (!(text in words)) missing.push(`${file}: ${text}`);
    for (const [, text] of source.matchAll(/data-say(?:-label)?="([^"]+)"/g)) if (!(text in words)) missing.push(`${file}: ${text}`);
  }
  const solar = readFileSync(new URL("../src/solar.js", import.meta.url), "utf8");
  const tables = solar.slice(solar.indexOf("const WMO_CODES"), solar.indexOf("export const describeWmo"));
  const sky = [...tables.matchAll(/"([A-Z][a-z]+[^"]*)"/g)].map(m => m[1]);
  for (const text of sky) if (!(text in words)) missing.push(`sky: ${text}`);
  assert.ok(sky.length > 20, `${sky.length} skies`);
  assert.deepEqual(missing, []);
});

test("Polish: words, a decimal comma, its dates and a 24-hour clock", () => {
  speak("pl");
  assert.equal(say("Today"), "Dzisiaj");
  assert.equal(say("{power} home", { power: "1,2 kW" }), "dom 1,2 kW");
  assert.equal(decimals(1.234, 2), "1,23");
  assert.equal(plainNumber(3.6), "3,6");
  assert.equal(plainNumber(null), "–");
  assert.equal(dayText(new Date(2026, 11, 24), { weekday: "long", day: "numeric", month: "long" }), "czwartek, 24 grudnia");
  assert.equal(headline("czwartek"), "Czwartek");
  assert.equal(capitals("sieć"), "SIEĆ");
  assert.equal(priceText(1.43, "PLN"), "1,43 zł");
  assert.equal(priceText(-.02, "PLN"), "−0,02 zł");
  assert.equal(priceText(-.001, "PLN"), "0,00 zł");
  assert.equal(dailyReading("grid", -1500), "1,5 kW eksport");
  assert.equal(fmtPopupPower(1500), "1,50 kW");
  assert.equal(resolveHour12("auto", {}), false);
});

test("English is as it was", () => {
  for (const language of ["en", "en-GB", "en-US"]) {
    speak(language);
    assert.equal(say("Low|level"), "Low");
    assert.equal(say("{kwh} kWh so far", { kwh: 3.2 }), "3.2 kWh so far");
    assert.equal(decimals(1234.5, 1), "1234.5");
    assert.equal(dailyReading("battery", 1500), "1.5 kW discharging");
  }
  speak("en-US");
  assert.equal(dayText(new Date(2026, 11, 24), { day: "numeric", month: "short" }), "Dec 24");
  speak("en-GB");
  assert.equal(dayText(new Date(2026, 11, 24), { day: "numeric", month: "short" }), "24 Dec");
});

test("a German noun stays capital inside a line, others don't", () => {
  speak("de");
  assert.equal(sayInline("Idle"), "Ruhe");
  assert.equal(sayInline("Exported"), "eingespeist");
  assert.equal(say("{kwh} kWh expected", { kwh: 3 }), "erwartet 3 kWh");
  speak("fr");
  assert.equal(sayInline("Idle"), "au repos");
});

test("Home Assistant's number format is kept, and any language has its own numbers and dates", () => {
  speak("pl", "comma_decimal");
  assert.equal(decimals(1.5, 1), "1.5");
  speak("en", "decimal_comma");
  assert.equal(decimals(1.5, 1), "1,5");
  speak("uk");
  assert.equal(say("Today"), "Today");
  assert.equal(decimals(1.5, 1), "1,5");
  assert.equal(dayText(new Date(2026, 11, 24), { weekday: "long" }), "четвер");
  for (const odd of ["xx-yy-zz-1", "not a language", "pt_BR", "no", "zh-Hans"]) { speak(odd); assert.ok(dayText(new Date(), { month: "short" }) && say("Today"), odd); }
  speak("no");
  assert.equal(say("Today"), "I dag");
});

test("the editor offers every language by its own name", () => {
  const choices = Object.fromEntries(localeChoices());
  assert.equal(Object.keys(choices).length, Object.keys(WORDS).length + 1);
  assert.equal(choices.pl, "Polski");
});
