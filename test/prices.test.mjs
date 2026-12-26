import test from "node:test";
import assert from "node:assert/strict";
import { createPrices, normalizePrices, priceEntsoeRows, priceRows, priceSteps, priceText, priceUnit, PRICE_SOURCES, PRICE_ZONES } from "../src/prices.js";
import { dailyPriceScale } from "../src/timeline.js";

const T = Date.UTC(2026, 5, 10) / 1000, DAY = [T, T + 86400];
const iso = (s) => new Date(s * 1000).toISOString();
const near = (rows, wanted) => {
  assert.equal(rows.length, wanted.length);
  rows.forEach((r, i) => r.forEach((v, k) => assert.ok(Math.abs(v - wanted[i][k]) < 1e-9, `${JSON.stringify(r)} is not ${JSON.stringify(wanted[i])}`)));
};
// answers for `get` by the start of the address; everything asked for is kept
const answers = (map) => {
  const asked = [];
  const get = async (url, options) => {
    asked.push([url, options]);
    const key = Object.keys(map).find(k => url.startsWith(k));
    if (!key || map[key] instanceof Error) throw map[key] || new Error("not found " + url);
    return typeof map[key] === "function" ? map[key](url) : map[key];
  };
  return { get, asked };
};

test("units name the currency and what makes it that currency per kWh", () => {
  assert.deepEqual(priceUnit("EUR/MWh"), { currency: "EUR", scale: .001 });
  assert.deepEqual(priceUnit("p/kWh"), { currency: "GBP", scale: .01 });
  assert.deepEqual(priceUnit("öre/kWh"), { currency: "SEK", scale: .01 });
  assert.deepEqual(priceUnit("€/kWh"), { currency: "EUR", scale: 1 });
  assert.deepEqual(priceUnit("zł/kWh"), { currency: "PLN", scale: 1 });
  assert.deepEqual(priceUnit("Kč/kWh"), { currency: "CZK", scale: 1 });
});

test("prices read as people quote them, and only a real loss has a minus", () => {
  assert.equal(priceText(1.304, "PLN"), "1.30 zł");
  assert.equal(priceText(.3127, "GBP"), "31.3p");
  assert.equal(priceText(-.0123, "GBP"), "−1.2p");
  assert.equal(priceText(-.0001, "PLN"), "0.00 zł");
  assert.equal(priceText(.1379, "EUR"), "0.138 €");
  assert.equal(priceText(2.5, "RSD"), "2.500 RSD");
});

test("a list of prices is found under the names integrations use", () => {
  const rows = [[T, T + 3600, 10], [T + 3600, T + 7200, 12]];
  for (const [start, end, price] of [["start", "end", "value"], ["start_time", "end_time", "price_per_kwh"], ["valid_from", "valid_to", "value_inc_vat"], ["time", null, "price"], ["time_start", "time_end", "EUR_per_kWh"]]) {
    const list = rows.map(([a, b, p]) => ({ [start]: iso(a), ...(end ? { [end]: iso(b) } : {}), [price]: p }));
    assert.deepEqual(priceRows({ data: { today: list, tomorrow: null } }), rows, start);
  }
  assert.deepEqual(priceRows(rows.map(([a, , p]) => [a * 1000, p])), rows);
  assert.deepEqual(priceRows({ raw_today: [{ start: iso(T), value: 10 }], prices: [{ time: iso(T), price: 99 }, { time: iso(T + 3600), price: 12 }] }), rows);  // the first wins
  assert.deepEqual(priceRows({ a: [1, 2, 3], b: "x", c: null }), []);
});

test("quarters of an hour are averaged from the start of the day, by how long each lasts", () => {
  const rows = [[T - 900, T, 99], [T, T + 900, 1], [T + 900, T + 3600, 5], [T + 3600, T + 7200, 7]];
  assert.deepEqual(priceSteps(rows, ...DAY, 60), [[T, T + 3600, 4], [T + 3600, T + 7200, 7]]);
  assert.equal(priceSteps(rows, ...DAY, 0).length, 3);
});

test("what you pay and get are the market's price through your own two formulas", async () => {
  const { get } = answers({ "https://api.raporty.pse.pl": { value: [{ dtime_utc: "2026-06-10 00:15:00", rce_pln: 400 }, { dtime_utc: "2026-06-10 01:00:00", rce_pln: -100 }] } });
  const day = await createPrices({ source: "pse", resolution: 15, buy_multiplier: 1.23, buy_offset: .5, sell_offset: "-0.02" }, { get })(...DAY);
  assert.equal(day.currency, "PLN");
  near(day.buy, [[T, T + 900, .992], [T + 2700, T + 3600, .377]]);
  near(day.sell, [[T, T + 900, .38], [T + 2700, T + 3600, -.12]]);
  const floor = { source: "pse", sell_offset: -.02, sell_zero_floor: true };
  near((await createPrices({ ...floor, resolution: 15 }, { get })(...DAY)).sell, [[T, T + 900, .38], [T + 2700, T + 3600, 0]]);
  near((await createPrices({ ...floor, resolution: 60 }, { get })(...DAY)).sell, [[T, T + 3600, .19]]);  // each price first, then the hour
  const fixed = await createPrices({ source: "pse", buy_fixed: 1.1 }, { get })(...DAY);
  assert.deepEqual(fixed.buy, [[...DAY, 1.1]]);
  assert.equal(fixed.sell.length, 1);
});

test("a zone's prices are in its own currency, and come from SMARD when the first source is down", async () => {
  const { get, asked } = answers({ "https://spot.utilitarian.io": new Error("down"), "https://www.smard.de/app/chart_data/257/DE/index_quarterhour.json": { timestamps: [(T - 14 * 86400) * 1000, (T - 2 * 86400) * 1000, (T + 5 * 86400) * 1000] },
    "https://www.smard.de/app/chart_data/257/DE/257_DE_quarterhour_": { series: [[T * 1000, 100], [(T + 900) * 1000, 200], [(T + 1800) * 1000, null]] }, "https://api.frankfurter.dev": { rates: { PLN: 4 } } });
  const day = await createPrices({ source: "spot", zone: "PL", resolution: 15 }, { get })(...DAY);
  assert.equal(day.currency, "PLN");
  near(day.buy, [[T, T + 900, .4], [T + 900, T + 1800, .8]]);
  assert.equal(asked.filter(([u]) => u.includes("257_DE_quarterhour_")).length, 1);  // only the week the day is in
  await assert.rejects(createPrices({ source: "spot", zone: "PL", currency: "XYZ" }, { get })(...DAY), /no exchange rate/);
});

test("a UK supplier's tariff is looked up by its product and area", async () => {
  const base = "https://api.octopus.energy/v1/products/";
  const product = (code) => ({ single_register_electricity_tariffs: { _E: { direct_debit_monthly: { code } } } });
  const { get } = answers({ [base + "AGILE-24-10-01/electricity-tariffs/E-1R-AGILE-24-10-01-E/standard-unit-rates/"]: { results: [
    { value_inc_vat: 30, valid_from: iso(T + 1800), valid_to: null, payment_method: "DIRECT_DEBIT" }, { value_inc_vat: 33, valid_from: iso(T + 1800), valid_to: null, payment_method: "NON_DIRECT_DEBIT" },
    { value_inc_vat: 10, valid_from: iso(T - 1800), valid_to: iso(T + 1800), payment_method: null }] }, [base + "AGILE-24-10-01/"]: product("E-1R-AGILE-24-10-01-E") });
  const day = await createPrices({ source: "octopus", region: "e", product: "AGILE-24-10-01", resolution: 0, sell_fixed: .15 }, { get })(...DAY);
  near(day.buy, [[T, T + 1800, .1], [T + 1800, T + 86400, .3]]);
  assert.deepEqual(day.sell, [[...DAY, .15]]);
  await assert.rejects(createPrices({ source: "octopus", region: "A", product: "AGILE-24-10-01" }, { get })(...DAY), /not sold in area A/);
});

test("ENTSO-E leaves out a position whose price is the one before it", () => {
  const period = (start, end, step, points) => `<TimeSeries><Period><timeInterval><start>${start}</start><end>${end}</end></timeInterval><resolution>${step}</resolution>${points.map(([n, p]) =>
    `<Point><position>${n}</position><price.amount>${p}</price.amount></Point>`).join("")}</Period></TimeSeries>`;
  const rows = priceEntsoeRows(period("2026-06-10T00:00Z", "2026-06-10T01:00Z", "PT15M", [[1, 50], [3, -4.5]]) + period("2026-06-10T00:00Z", "2026-06-10T01:00Z", "PT60M", [[1, 999]]));
  assert.deepEqual(rows.map(r => r[2]), [50, 50, -4.5, -4.5]);
  assert.deepEqual(rows[0].slice(0, 2), [T, T + 900]);
});

test("your own API gets the day and the key, and may give both prices itself", async () => {
  const { get, asked } = answers({ "https://prices.example/": [{ start: iso(T), buy: .3, sell: .1 }, { start: iso(T + 3600), buy: .4, sell: .2 }] });
  const day = await createPrices({ source: "url", url: "https://prices.example/{start}?k={key}", key: "a b", unit: "EUR/kWh", sell_multiplier: 2 }, { get })(...DAY);
  assert.equal(asked[0][0], "https://prices.example/2026-06-10T00%3A00%3A00Z?k=a%20b");
  near(day.sell, [[T, T + 3600, .2], [T + 3600, T + 7200, .4]]);
  await createPrices({ source: "url", url: "https://prices.example/", key: "abc" }, { get })(...DAY);
  assert.deepEqual(asked[1][1].headers, { Authorization: "Bearer abc" });
});

test("a Home Assistant sensor gives its list, its integration's own answer, or what the recorder kept", async () => {
  const calls = [], list = (n, p) => Array.from({ length: n }, (_, i) => ({ start: iso(T + i * 3600), end: iso(T + i * 3600 + 3600), price: p }));
  const hass = {
    entities: { "sensor.nordpool": { platform: "nordpool" }, "sensor.plain": { platform: "template" } },
    states: { "sensor.list": { attributes: { unit_of_measurement: "EUR/MWh", data: list(24, 80) } }, "sensor.nordpool": { attributes: { unit_of_measurement: "SEK/kWh" } }, "sensor.plain": { attributes: { unit_of_measurement: "c€/kWh" } } },
    async callWS(msg) {
      calls.push(msg);
      if (msg.type === "config/entity_registry/get") return { config_entry_id: "abc", unique_id: "SE3-current_price" };
      if (msg.type === "call_service") return { response: { SE4: list(24, 1), SE3: list(24, 500) } };
      return { "sensor.plain": [{ lu: T - 50, s: "20" }, { lu: T + 7200, s: "unavailable" }, { lu: T + 10800, s: "30" }] };
    },
  };
  const read = (config) => createPrices({ source: "entity", ...config }, { hass: () => hass })(...DAY);
  const listed = await read({ entity: "sensor.list" });
  assert.equal(listed.buy.length, 24);
  near(listed.buy.slice(0, 1), [[T, T + 3600, .08]]);
  assert.equal(calls.length, 0);  // nothing left to ask
  const nordpool = await read({ entity: "sensor.nordpool" });
  assert.equal(nordpool.currency, "SEK");
  near(nordpool.buy.slice(0, 1), [[T, T + 3600, .5]]);
  assert.equal(calls.find(c => c.type === "call_service").service_data.config_entry, "abc");
  const kept = await read({ entity: "sensor.list", sell_entity: "sensor.plain" });
  near(kept.sell.slice(0, 3), [[T, T + 3600, .2], [T + 3600, T + 7200, .2], [T + 10800, T + 14400, .3]]);
  await assert.rejects(read({ entity: "sensor.gone" }), /is not there/);
});

test("nothing is drawn until a source has what it needs", () => {
  assert.equal(createPrices(null), null);
  assert.equal(createPrices({ source: "nope" }), null);
  assert.equal(createPrices({ source: "spot" }), null);
  assert.equal(createPrices({ source: "tibber", key: " " }), null);
  assert.equal(normalizePrices({ source: "pse", buy_multiplier: "" }).buy.plans[0].times, 1);
});

test("every country of the EU with an hourly market has a zone", () => {
  const names = Object.values(PRICE_ZONES).map(z => z[0]).join();
  for (const country of ["Austria", "Belgium", "Bulgaria", "Croatia", "Czechia", "Denmark", "Estonia", "Finland", "France", "Germany", "Greece", "Hungary", "Ireland",
    "Italy", "Latvia", "Lithuania", "Luxembourg", "Netherlands", "Poland", "Portugal", "Romania", "Slovakia", "Slovenia", "Spain", "Sweden"]) assert.match(names, new RegExp(country));
  assert.ok(Object.values(PRICE_ZONES).every(z => z[1].length === 16));
  assert.ok(Object.values(PRICE_SOURCES).every(s => s.name && s.read));
});

test("the price lines stand on zero with room at the top, and a negative price goes below it", () => {
  const y = dailyPriceScale({ buy: [[0, 1, 1], [1, 2, .5]], sell: [[0, 1, .25]] });
  assert.equal(y(0), 100);
  assert.equal(y(1.2), 0);
  assert.ok(Math.abs(y(1) - 16.7) < .1);
  assert.equal(dailyPriceScale({ buy: [[0, 1, 1]] }, .3)(1), 30);  // a low chart: the words take more of it
  const below = dailyPriceScale({ buy: [[0, 1, 1]], sell: [[0, 1, -.2]] });
  assert.ok(below(0) < 100 && below(-.2) < 100 && below(-.2) > below(0));
});

const local = (y, m, d, h = 0, min = 0) => new Date(y, m - 1, d, h, min).getTime() / 1000;
const clock = (rows) => rows.map(([a, b, p]) => [a, b].map(t => new Date(t * 1000).toTimeString().slice(0, 5)).join("-") + " " + p);

test("buying and selling each have a type of their own, and need no source without a dynamic one", async () => {
  const get = () => assert.fail("nothing to fetch");
  const day = [local(2026, 12, 23), local(2026, 12, 24)];  // a Wednesday
  const both = await createPrices({ currency: "pln", buy: "fixed", buy_fixed: 1.1, sell: "tou", sell_fixed: .3, sell_times: [{ start: "17:00", end: "21:00", price: .9 }] }, { get })(...day);
  assert.equal(both.currency, "PLN");
  assert.deepEqual(clock(both.buy), ["00:00-00:00 1.1"]);
  assert.deepEqual(clock(both.sell), ["00:00-17:00 0.3", "17:00-21:00 0.9", "21:00-00:00 0.3"]);
  const one = await createPrices({ buy: "fixed", buy_fixed: 1.1, sell: "off" }, { get, hass: () => ({ config: { currency: "GBP" } }) })(...day);
  assert.deepEqual([one.currency, one.sell], ["GBP", []]);
  // Off, or nothing to go by: no prices at all.
  for (const none of [{ buy: "off", sell: "off", source: "pse" }, { buy: false, sell: false }, { buy: "tou", sell: "fixed" }, { buy: "dynamic", sell: "off" }, {}]) assert.equal(createPrices(none), null);
  const { get: pse } = answers({ "https://api.raporty.pse.pl": { value: [{ dtime_utc: "2026-06-10 00:15:00", rce_pln: 400 }] } });
  const half = await createPrices({ source: "pse", buy: "off", sell: "dynamic", resolution: 15 }, { get: pse })(...DAY);
  assert.deepEqual(half.buy, []);
  near(half.sell, [[T, T + 900, .4]]);
});

test("a price by the clock: working days, over midnight, over New Year, the first line first", async () => {
  const winter = [{ months: "10-3", days: "workdays", start: "15:00", end: "21:00", price: 2 }, { days: "workdays", start: "06:00:00", end: "13:00", price: 1 }, { start: 1320, end: "06:00", price: .5 }];
  const read = (y, m, d, type = "tou") => createPrices({ buy: type, buy_fixed: .8, buy_times: winter, sell: "off", currency: "PLN" })(local(y, m, d), local(y, m, d + 1)).then(day => clock(day.buy));
  assert.deepEqual(await read(2026, 1, 14), ["00:00-06:00 0.5", "06:00-13:00 1", "13:00-15:00 0.8", "15:00-21:00 2", "21:00-22:00 0.8", "22:00-00:00 0.5"]);
  assert.deepEqual(await read(2026, 7, 15), ["00:00-06:00 0.5", "06:00-13:00 1", "13:00-22:00 0.8", "22:00-00:00 0.5"]);
  assert.deepEqual(await read(2026, 1, 17), ["00:00-06:00 0.5", "06:00-22:00 0.8", "22:00-00:00 0.5"]);
  assert.deepEqual(await read(2026, 1, 14, "seasonal"), await read(2026, 1, 14));  // its name in 0.17
});

test("a season has a price of any type, and so has everything from a date on", async () => {
  const pse = "https://api.raporty.pse.pl", noon = (y, m, d) => iso(local(y, m, d, 12, 15)).replace("T", " ").slice(0, 19);
  const read = async (config, y, m, d) => {
    const { get, asked } = answers({ [pse]: { value: [{ dtime_utc: noon(y, m, d), rce_pln: 400 }] } });
    const day = await createPrices({ currency: "PLN", source: "pse", resolution: 15, sell: "off", ...config }, { get })(local(y, m, d), local(y, m, d + 1));
    return [clock(day.buy.length ? day.buy : day.sell), asked.length > 0];
  };
  // By the hour in January and February, else dynamic; the source is only asked when its prices are wanted.
  const winter = { buy: "dynamic", buy_multiplier: 2, buy_offset: .1, buy_periods: [{ months: "1-2", type: "tou", price: .5, times: [{ start: "15:00", end: "21:00", price: 1.5 }] }] };
  assert.deepEqual(await read(winter, 2026, 2, 28), [["00:00-15:00 0.5", "15:00-21:00 1.5", "21:00-00:00 0.5"], false]);
  assert.deepEqual(await read(winter, 2026, 3, 1), [["12:00-12:15 0.9"], true]);
  // The other way round: a formula of its own, and what it leaves out is as at any other time.
  const summer = { buy: "fixed", buy_fixed: .8, buy_multiplier: 2, buy_offset: .1, buy_periods: [{ months: "4-9", type: "dynamic", offset: .3 }] };
  assert.deepEqual((await read(summer, 2026, 4, 1))[0], ["12:00-12:15 1.1"]);
  assert.deepEqual((await read(summer, 2026, 10, 1))[0], ["00:00-00:00 0.8"]);
  // Rates that change on a date, in any order; a season with a date starts with the first of its months after it.
  const dated = { buy: "off", sell: "fixed", sell_fixed: .13, sell_periods: [{ since: "2027-04-01", price: .14 }, { since: new Date("2027-01-01"), price: .135 }, { since: "2027-06-01", months: "7", type: "off" }] };
  for (const [y, m, d, want] of [[2026, 12, 31, .13], [2027, 1, 1, .135], [2027, 3, 31, .135], [2027, 4, 1, .14], [2027, 8, 1, .14]]) assert.deepEqual((await read(dated, y, m, d))[0], ["00:00-00:00 " + want]);
  assert.deepEqual((await read(dated, 2027, 7, 1))[0], []);
  // A side that is off stays off, and one with nothing but a period still has that.
  assert.equal(createPrices({ buy: "off", buy_periods: [{ months: "1", price: 1 }], sell: "off" }), null);
  assert.ok(createPrices({ buy_periods: [{ months: "1", price: 1 }], sell: "off" }));
});

test("a dynamic price has fees by the hour on top, before the floor and the hour's average", async () => {
  const day = [local(2026, 12, 23), local(2026, 12, 24)], at = (h, m = 0) => iso(local(2026, 12, 23, h, m));
  const { get } = answers({ "https://api.raporty.pse.pl": { value: [{ dtime_utc: at(17, 15).replace("T", " ").slice(0, 19), rce_pln: 400 }, { dtime_utc: at(12, 15).replace("T", " ").slice(0, 19), rce_pln: -500 }] } });
  const config = { source: "pse", resolution: 15, buy_multiplier: 2, buy_offset: .1, buy_fees: [{ start: "17:10", end: "21:00", fee: .4 }], sell_fees: [{ days: "workdays", start: "10:00", end: "14:00", fee: .2 }], sell_zero_floor: true };
  const { buy, sell } = await createPrices(config, { get })(...day);
  near([buy.at(-1)], [[local(2026, 12, 23, 17), local(2026, 12, 23, 17, 15), .8 + (.1 * 10 + .4 * 5) / 15]]);
  assert.deepEqual(sell.map(r => +r[2].toFixed(3)).sort(), [0, .4]);
});

test("selling may have a source of its own; one that is down leaves the other's line", async () => {
  const spot = "https://spot.utilitarian.io", pse = "https://api.raporty.pse.pl", options = [];
  const rows = { [pse]: { value: [{ dtime_utc: "2026-06-10 00:15:00", rce_pln: 400 }] }, [spot]: [{ timestamp: iso(T), value: 100 }], "https://api.frankfurter.dev": { rates: { PLN: 4 } } };
  const config = { source: "spot", zone: "PL", resolution: 15, sell_from: { source: "pse", resolution: 15 } };
  const { get } = answers(rows), seen = (url, o) => { options.push([new URL(url).host, !!o?.sell]); return get(url, o); };
  const both = await createPrices(config, { get: seen })(...DAY);
  assert.equal(both.currency, "PLN");
  assert.ok(Math.abs(both.buy[0][2] - .4) < 1e-9 && !both.missing);
  near(both.sell, [[T, T + 900, .4]]);
  assert.deepEqual([...new Set(options.filter(([, sell]) => sell).map(([host]) => host))], ["api.raporty.pse.pl"]);
  const half = await createPrices(config, { get: answers({ ...rows, [pse]: new Error("down") }).get })(...DAY);
  assert.ok(half.missing && half.buy.length && !half.sell.length);
  await assert.rejects(createPrices({ source: "pse" }, { get: answers({ [pse]: new Error("down") }).get })(...DAY), /down/);
  assert.equal(createPrices({ sell: "off", sell_from: { source: "pse" } }), null);  // buying has none
});
