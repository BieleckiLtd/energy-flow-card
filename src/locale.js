// The language of the card's words, and how its numbers, dates and hours are written: the card's `language`, else Home
// Assistant's, else the page's, else the device's. Each card sets its own before it draws (useLocale).
import { WORDS, WORD_KEYS, WORD_SAME } from "./words.js";

const deviceLanguages = () => typeof navigator === "object" ? [...(navigator.languages || []), navigator.language].filter(Boolean) : [];
const languageOf = (tag) => {
  const base = String(tag || "").trim().toLowerCase().split(/[-_]/)[0];
  return base === "no" || base === "nn" ? "nb" : base;
};

// The device's own clock. The UK's locale data says 24 hours, but AM and PM is how people there read a chart's hours.
export function localeHour12(locale) {
  try {
    const own = new Intl.DateTimeFormat(locale, { hour: "numeric" }).resolvedOptions();
    return !!own.hour12 || new Intl.Locale(own.locale).region === "GB";
  } catch {
    return false;
  }
}

// How the language is written here: as given if it names a region, else as on this device ("en" on a British phone is
// en-GB), else as it is. A device in another language is not in America: English on it has its day before the month.
function writtenAs(wanted, device) {
  const tag = String(wanted).trim().replace(/_/g, "-"), base = languageOf(tag);
  const own = device.find(l => languageOf(l) === base);
  const pick = tag.includes("-") ? tag : own || (base === "en" ? "en-GB" : base);
  try { return new Intl.Locale(pick).toString(); } catch { return "en-GB"; }
}

// A word inside a line starts small, except a German noun.
const NOUNS = new Set(["Importing", "Exporting", "Charging", "Discharging", "Idle", "Peak", "Home", "Charge Level"]);
const small = (language, key, text) => language === "de" && NOUNS.has(key) ? text : text[0].toLocaleLowerCase(language || "en") + text.slice(1);

function wordsFor(language) {
  const table = WORDS[language];
  if (!table) return null;
  const words = {};
  for (const [group, keys] of Object.entries(WORD_KEYS)) {
    const texts = table[group].split("|");
    keys.forEach((key, i) => { words[key] = texts[i]; });
  }
  for (const [key, same] of Object.entries(WORD_SAME)) words[key] = words[same];
  const low = (key) => small(language, key, words[key]);
  return Object.assign(words, {
    "{power} peak": low("Peak") + " {power}", "{power} home": low("Home") + " {power}",
    "{name} charge level": "{name}: " + low("Charge Level"),
    "{kwh} kWh made": low("Generated") + " {kwh} kWh", "{kwh} kWh so far": low("Generated") + " {kwh} kWh",
    "{kwh} kWh expected": low("Expected") + " {kwh} kWh", "{kwh} expected": low("Expected") + " {kwh}",
  });
}

// Home Assistant's own choice of number format, as a locale that writes them so.
const NUMBERS = { comma_decimal: "en-US", decimal_comma: "de", space_comma: "fr", quote_decimal: "de-CH", none: "en-US" };
const LOCALES = new Map();
export function localeFor(wanted = "", numbers = "language") {
  const device = deviceLanguages(), key = [wanted, numbers, ...device].join();
  let locale = LOCALES.get(key);
  if (locale) return locale;
  const asked = wanted || device[0] || "en", tag = writtenAs(asked, device);
  const writes = numbers === "system" ? device[0] : NUMBERS[numbers] || tag;
  let decimal = ".";
  try { decimal = new Intl.NumberFormat(writes).formatToParts(1.1).find(p => p.type === "decimal").value; } catch { /* a dot */ }
  locale = { key, language: languageOf(asked), tag, decimal, words: wordsFor(languageOf(asked)), dates: new Map(),
    // Hours count to 24 where either the language or the device counts so.
    hour12: localeHour12(tag) && localeHour12() };
  LOCALES.set(key, locale);
  return locale;
}

let speaking = null;
export const useLocale = (locale) => { speaking = locale; };
export const theLocale = () => speaking ??= localeFor(typeof document === "object" ? document.documentElement?.lang : "en");

// A text in the card's language; {name} is filled in.
export function say(text, values = null) {
  const words = theLocale().words?.[text] ?? text.split("|")[0];
  return values ? words.replace(/\{(\w+)\}/g, (all, name) => values[name] ?? all) : words;
}
// A number with its decimals: 1.4, or 1,4.
export const decimals = (v, digits = 0) => v.toFixed(digits).replace(".", theLocale().decimal);
// A number as it is, such as 3.6 or 4.
export const plainNumber = (v) => String(v ?? "–").replace(".", theLocale().decimal);

export function dayText(date, options) {
  const locale = theLocale(), key = JSON.stringify(options);
  let format = locale.dates.get(key);
  if (!format) locale.dates.set(key, format = new Intl.DateTimeFormat(locale.tag, options));
  return format.format(date);
}
// say(), for a word inside a line: "1.5 kW charging".
export const sayInline = (text) => small(theLocale().words && theLocale().language, text, say(text));
// The first letter large, for a date standing as a heading.
export const headline = (text) => text ? text[0].toLocaleUpperCase(theLocale().tag) + text.slice(1) : text;
export const capitals = (text) => String(text ?? "").toLocaleUpperCase(theLocale().tag);

// The languages to choose from, each by its own name.
export const localeChoices = () => ["en", ...Object.keys(WORDS)].map(code => {
  let name = code;
  try { name = new Intl.DisplayNames([code], { type: "language" }).of(code); } catch { /* the code */ }
  return [code, name[0].toUpperCase() + name.slice(1)];
}).sort((a, b) => a[1].localeCompare(b[1]));
