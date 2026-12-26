// The price of electricity for the grid's daily chart: what a kWh from the grid costs and what one sent to it earns.
// Buying and selling each have a type of their own: dynamic, fixed, by the hour (tou), or off. Either may have periods:
// months of the year, or everything from a date on, with a price of any type of their own. For a dynamic one a source gives the price of any day, straight from a public API or from a sensor in Home
// Assistant, and a formula of your own (price x multiplier + fee, which may go by the hour too) turns it into what you
// pay or get. Both take the same source, unless selling has one of its own.
// Times are epoch seconds, a row is [start, end, price].
import { decimals } from "./locale.js";

// Day-ahead market zones: name, ENTSO-E's code, SMARD's series (the second source, where it has one), currency.
export const PRICE_ZONES = {
  AT: ["Austria", "10YAT-APG------L", 4170], BE: ["Belgium", "10YBE----------2", 4996], BG: ["Bulgaria", "10YCA-BULGARIA-R"],
  HR: ["Croatia", "10YHR-HEP------M"], CZ: ["Czechia", "10YCZ-CEPS-----N", 261, "CZK"],
  DK1: ["Denmark west (DK1)", "10YDK-1--------W", 252, "DKK"], DK2: ["Denmark east (DK2)", "10YDK-2--------M", 253, "DKK"],
  EE: ["Estonia", "10Y1001A1001A39I"], FI: ["Finland", "10YFI-1--------U"], FR: ["France", "10YFR-RTE------C", 254],
  DE_LU: ["Germany and Luxembourg", "10Y1001A1001A82H", 4169], GR: ["Greece", "10YGR-HTSO-----Y"],
  HU: ["Hungary", "10YHU-MAVIR----U", 262, "HUF"], IE_SEM: ["Ireland (the day after)", "10Y1001A1001A59C"],
  "IT-NORTH": ["Italy north", "10Y1001A1001A73I", 255], "IT-CENTRE_NORTH": ["Italy centre-north", "10Y1001A1001A70O"],
  "IT-CENTRE_SOUTH": ["Italy centre-south", "10Y1001A1001A71M"], "IT-SOUTH": ["Italy south", "10Y1001A1001A788"],
  "IT-CALABRIA": ["Italy Calabria", "10Y1001C--00096J"], "IT-SICILY": ["Italy Sicily", "10Y1001A1001A75E"],
  "IT-SARDINIA": ["Italy Sardinia", "10Y1001A1001A74G"], LV: ["Latvia", "10YLV-1001A00074"], LT: ["Lithuania", "10YLT-1001A0008Q"],
  NL: ["Netherlands", "10YNL----------L", 256], NO1: ["Norway Oslo (NO1)", "10YNO-1--------2", 0, "NOK"],
  NO2: ["Norway Kristiansand (NO2)", "10YNO-2--------T", 4997, "NOK"], NO3: ["Norway Trondheim (NO3)", "10YNO-3--------J", 0, "NOK"],
  NO4: ["Norway Tromsø (NO4)", "10YNO-4--------9", 0, "NOK"], NO5: ["Norway Bergen (NO5)", "10Y1001A1001A48H", 0, "NOK"],
  PL: ["Poland", "10YPL-AREA-----S", 257, "PLN"], PT: ["Portugal", "10YPT-REN------W"], RO: ["Romania", "10YRO-TEL------P", 0, "RON"],
  RS: ["Serbia", "10YCS-SERBIATSOV"], SK: ["Slovakia", "10YSK-SEPS-----K"], SI: ["Slovenia", "10YSI-ELES-----O", 260],
  ES: ["Spain", "10YES-REE------0"], SE1: ["Sweden Luleå (SE1)", "10Y1001A1001A44P", 0, "SEK"],
  SE2: ["Sweden Sundsvall (SE2)", "10Y1001A1001A45N", 0, "SEK"], SE3: ["Sweden Stockholm (SE3)", "10Y1001A1001A46L", 0, "SEK"],
  SE4: ["Sweden Malmö (SE4)", "10Y1001A1001A47J", 258, "SEK"], CH: ["Switzerland", "10YCH-SWISSGRIDZ", 259, "CHF"],
};
// Great Britain's 14 areas, the letter before the last part of an MPAN's top line.
export const PRICE_REGIONS = { A: "Eastern England", B: "East Midlands", C: "London", D: "Merseyside and North Wales", E: "West Midlands",
  F: "North East England", G: "North West England", P: "North Scotland", N: "South Scotland", J: "South East England",
  H: "Southern England", K: "South Wales", L: "South West England", M: "Yorkshire" };
// The seven United States grid operators on Grid Status: the dataset, its price column and a well-known location.
export const PRICE_GRIDS = {
  caiso: ["California (CAISO)", "caiso_lmp_day_ahead_hourly", "lmp", "TH_SP15_GEN-APND"],
  ercot: ["Texas (ERCOT)", "ercot_spp_day_ahead_hourly", "spp", "HB_HUBAVG"],
  isone: ["New England (ISO-NE)", "isone_lmp_day_ahead_hourly", "lmp", ".H.INTERNAL_HUB"],
  miso: ["Midwest and South (MISO)", "miso_lmp_day_ahead_hourly_ex_post", "lmp", "INDIANA.HUB"],
  nyiso: ["New York (NYISO)", "nyiso_lmp_day_ahead_hourly", "lmp", "N.Y.C."],
  pjm: ["Mid-Atlantic (PJM)", "pjm_lmp_day_ahead_hourly", "lmp", "WESTERN HUB"],
  spp: ["Central Plains (SPP)", "spp_lmp_day_ahead_hourly", "lmp", "SPPNORTH_HUB"],
};

const priceIso = (s) => new Date(s * 1000).toISOString().slice(0, 19) + "Z";
const priceDay = (s, zone) => new Date(s * 1000).toLocaleDateString("sv-SE", zone ? { timeZone: zone } : {});  // 2026-12-25
const priceStamp = (s, zone) => new Date(s * 1000).toLocaleString("sv-SE", { timeZone: zone }).replace(/\D/g, "").slice(0, 12);
const priceTime = (v) => {
  const n = typeof v === "number" || /^\d+$/.test(v) ? Number(v) : Date.parse(String(v).replace(/^(\S+) (\d\d:)/, "$1T$2")) / 1000;
  return n > 1e11 ? n / 1000 : n;
};

// "EUR/MWh", "p/kWh", "öre/kWh"... -> the currency, and what makes it that currency for a kWh.
const PRICE_MINOR = { p: "GBP", "¢": "USD", c: "USD", ct: "EUR", cent: "EUR", "c€": "EUR", "öre": "SEK", "øre": "DKK", gr: "PLN" };
const PRICE_SYMBOL = { "£": "GBP", "€": "EUR", $: "USD", "zł": "PLN", KR: "SEK", "KČ": "CZK", LEI: "RON", FT: "HUF" };
export function priceUnit(text) {
  const [money = "", energy = ""] = String(text || "").split("/").map(s => s.trim());
  const scale = /^mwh$/i.test(energy) ? .001 : 1, minor = PRICE_MINOR[money.toLowerCase()];
  if (minor) return { currency: minor, scale: scale / 100 };
  return { currency: PRICE_SYMBOL[money] || PRICE_SYMBOL[money.toUpperCase()] || money.toUpperCase(), scale };
}

const PRICE_LOOKS = { GBP: ["p", 1, 100], USD: ["¢", 1, 100], EUR: [" €", 3], CHF: [" CHF", 3], PLN: [" zł", 2], SEK: [" kr", 2],
  NOK: [" kr", 2], DKK: [" kr", 2], CZK: [" Kč", 2], RON: [" lei", 2], HUF: [" Ft", 1] };
export function priceText(value, currency) {
  const [sign, digits, times = 1] = PRICE_LOOKS[currency] || [currency ? " " + currency : "", 3];
  return decimals(value * times, digits).replace(/^-(?=[0.,]+$)/, "").replace("-", "−") + sign;
}

// Prices from any list of { start, price } or [start, price], however deep in the answer and under the names the common
// APIs and integrations use. An end that is not given is the next one's start.
const PRICE_STARTS = ["start", "start_time", "startTime", "startsAt", "starts_at", "time_start", "startDate", "valid_from", "from", "timestamp",
  "start_timestamp", "deliveryStart", "readingDate", "datetime", "time", "date", "hour", "interval_start_utc", "startIntervalTimeStamp", "millisUTC"];
const PRICE_ENDS = ["end", "end_time", "endTime", "time_end", "endDate", "valid_to", "till", "to", "end_timestamp", "deliveryEnd", "interval_end_utc"];
const PRICE_VALUES = ["price", "value", "value_inc_vat", "total", "price_per_kwh", "per_kwh", "marketprice", "electricity_price", "intervalPrice", "rate"];
export function priceRows(data, names = PRICE_VALUES) {
  const rows = [], of = (item, keys) => { const key = keys.find(k => item[k] != null); return key && item[key]; };
  const add = (start, end, price) => {
    const a = priceTime(start), b = end == null ? 0 : priceTime(end), p = typeof price === "string" ? parseFloat(price) : price;
    if (a > 1e9 && Number.isFinite(p)) rows.push([a, b > a ? Math.round(b) : 0, p]);
  };
  const visit = (x, depth) => {
    if (!x || typeof x !== "object" || depth > 6) return;
    if (!Array.isArray(x)) return Object.values(x).forEach(v => visit(v, depth + 1));
    for (const item of x) {
      if (!item || typeof item !== "object") continue;
      if (Array.isArray(item) && item.length > 1 && !item.some(v => v && typeof v === "object")) { if (names === PRICE_VALUES) add(item[0], null, item[1]); continue; }
      const start = Array.isArray(item) ? null : of(item, PRICE_STARTS);
      if (start == null) visit(item, depth + 1);
      else add(start, of(item, PRICE_ENDS), of(item, names) ?? (names === PRICE_VALUES ? item[Object.keys(item).find(k => /price|kwh/i.test(k))] : null));
    }
  };
  visit(data, 0);
  return priceEnds(rows);
}

// In order, each time once (the first wins), and an end for the rows without one.
function priceEnds(rows) {
  const seen = new Set();
  rows = rows.filter(r => !seen.has(r[0]) && seen.add(r[0])).sort((a, b) => a[0] - b[0]);
  let step = 3600;
  rows.forEach((r, i) => {
    const gap = i + 1 < rows.length ? rows[i + 1][0] - r[0] : Infinity;
    if (!r[1]) r[1] = r[0] + Math.min(gap, step = gap <= 10800 ? gap : step);
    else r[1] = Math.min(r[1], r[0] + gap);
  });
  return rows;
}

// The rows of one day, averaged into steps of so many minutes from its start (0: as they came).
export function priceSteps(rows, start, end, minutes) {
  const own = rows.filter(r => r[1] > start && r[0] < end).map(([a, b, p]) => [Math.max(a, start), Math.min(b, end), p]);
  if (!minutes) return own;
  const size = minutes * 60, sums = new Map();
  for (const [a, b, p] of own) {
    for (let i = Math.floor((a - start) / size); start + i * size < b; i++) {
      const sum = sums.get(i) || [0, 0], secs = Math.min(b, start + (i + 1) * size) - Math.max(a, start + i * size);
      sums.set(i, [sum[0] + secs, sum[1] + secs * p]);
    }
  }
  return [...sums].sort((a, b) => a[0] - b[0]).map(([i, [secs, sum]]) => [start + i * size, Math.min(end, start + (i + 1) * size), sum / secs]);
}

export async function priceGet(url, { headers, body, text } = {}) {
  const r = await fetch(url, { headers: body ? { ...headers, "Content-Type": "application/json" } : headers, body, method: body ? "POST" : "GET", credentials: "omit" });
  if (!r.ok) throw new Error(`Prices: ${new URL(url).host} answered ${r.status}`);
  return text ? r.text() : r.json();
}

const priceQuery = (o) => Object.entries(o).map(([k, v]) => encodeURIComponent(k) + "=" + encodeURIComponent(v)).join("&");
const priceAll = async (list) => {  // several files of one day: what can be read, if any can
  const got = await Promise.allSettled(list), good = got.filter(r => r.status === "fulfilled");
  if (!good.length) throw got[0].reason;
  return good.map(r => r.value);
};

// The market of an EU country or a neighbour, from ENTSO-E's data: Utilitarian Spot, or SMARD if that has nothing.
async function priceSpot({ zone }, start, end, { get }) {
  if (zone === "IE_SEM") return priceIreland(start, end, get);
  const days = [];
  for (let t = Math.floor(start / 86400) * 86400; t < end; t += 86400) days.push(priceIso(t).slice(0, 10).replaceAll("-", "/"));
  const rows = await priceAll(days.map(d => get(`https://spot.utilitarian.io/electricity/${encodeURIComponent(zone)}/${d}/`))).then(d => priceRows(d), () => []);
  if (rows.some(r => r[1] > start && r[0] < end)) return { unit: "EUR/MWh", market: rows };
  const series = PRICE_ZONES[zone]?.[2], base = `https://www.smard.de/app/chart_data/${series}/DE/`;
  if (!series) return { unit: "EUR/MWh", market: [] };
  const weeks = (await get(base + "index_quarterhour.json")).timestamps.filter((t, i, all) => t / 1000 < end && !(all[i + 1] / 1000 <= start));
  const files = await Promise.all(weeks.map(t => get(`${base}${series}_DE_quarterhour_${t}.json`)));
  return { unit: "EUR/MWh", market: priceRows(files.map(f => f.series.filter(p => p[1] !== null))) };
}

// SEMOpx publishes the Irish auction's result for free once its day is over. That day ends at 23:00, so ours needs two.
async function priceIreland(start, end, get) {
  const base = "https://reports.semopx.com/api/v1/documents/";
  const read = async (eve) => {
    const list = await get(base + "static-reports?" + priceQuery({ page: 1, page_size: 5,
      ResourceName: "MarketResult_SEM-DA_PWR-MRC-D+1_" + priceDay(eve, "Europe/Dublin").replaceAll("-", "") }));
    const doc = list.items?.[0] && await get(base + encodeURIComponent(list.items[0]._id));
    const lines = doc?.rows?.find(r => /ROI/.test(r[0]?.[1])) || doc?.rows?.[0] || [];
    const at = lines.findIndex(l => l[0] === "Index prices" && l[2] === "EUR");
    return at < 0 ? [] : lines[at + 1].map((t, i) => [priceTime(t), 0, Number(lines[at + 2][i])]);
  };
  return { unit: "EUR/MWh", market: priceEnds((await priceAll([read(start - 43200), read(start + 43200)])).flat()) };
}

// Suppliers in Great Britain on the Kraken platform publish every tariff they have, half hour by half hour.
const priceKraken = (base, buy, sell) => async ({ region, product, sell_product }, start, end, { get }) => {
  const read = async (code) => {
    const at = `${base}/v1/products/${encodeURIComponent(code)}/`, areas = (await get(at)).single_register_electricity_tariffs;
    const terms = areas?.["_" + region] || {}, tariff = (terms.direct_debit_monthly || Object.values(terms)[0])?.code;
    if (!tariff) throw new Error(`Prices: ${code} is not sold in area ${region}`);
    const got = await get(`${at}electricity-tariffs/${encodeURIComponent(tariff)}/standard-unit-rates/?` +
      priceQuery({ period_from: priceIso(start), period_to: priceIso(end), page_size: 200 }));
    return got.results.filter(r => r.payment_method !== "NON_DIRECT_DEBIT").map(r => [priceTime(r.valid_from), r.valid_to ? priceTime(r.valid_to) : end, r.value_inc_vat]).sort((a, b) => a[0] - b[0]);
  };
  const codes = [product || buy, sell_product || (product ? "" : sell)];
  if (!codes[0]) throw new Error("Prices: name the tariff's product code");
  const [bought, sold] = await Promise.all(codes.map(code => code ? read(code) : null));
  return { unit: "p/kWh", buy: bought, sell: sold };
};

async function priceEntsoe({ zone, key }, start, end, { get }) {
  const eic = PRICE_ZONES[zone]?.[1] || zone, time = s => priceIso(s).replace(/\D/g, "").slice(0, 12);
  const xml = await get("https://web-api.tp.entsoe.eu/api?" + priceQuery({ documentType: "A44", in_Domain: eic, out_Domain: eic,
    periodStart: time(start), periodEnd: time(end), securityToken: key }), { text: true });
  return { unit: "EUR/MWh", market: priceEntsoeRows(xml) };
}
// A position left out has the price of the one before it. A zone with several auctions lists the main one first.
export function priceEntsoeRows(xml) {
  const rows = [], value = (s, tag) => s.match(new RegExp(`<${tag}>([^<]+)</${tag}>`))?.[1];
  for (const [, period] of xml.matchAll(/<Period>([\s\S]*?)<\/Period>/g)) {
    const from = priceTime(value(period, "start")), to = priceTime(value(period, "end")), step = value(period, "resolution") === "PT15M" ? 900 : value(period, "resolution") === "PT30M" ? 1800 : 3600;
    const points = new Map([...period.matchAll(/<Point>([\s\S]*?)<\/Point>/g)].map(([, p]) => [Number(value(p, "position")), Number(value(p, "price.amount"))]));
    for (let i = 1, last; from + (i - 1) * step < to; i++) {
      last = points.get(i) ?? last;
      if (Number.isFinite(last)) rows.push([from + (i - 1) * step, from + i * step, last]);
    }
  }
  return priceEnds(rows);
}

// EDF Tempo: a day is blue, white or red from 6:00 to 6:00, dearer from 6:00 to 22:00.
async function priceTempo(c, start, end, { get }) {
  const at = (day, hour) => new Date(start * 1000).setHours(24 * day + hour, 0, 0, 0) / 1000, base = "https://www.api-couleur-tempo.fr/api/";
  const [tariff, before, today] = await Promise.all([get(base + "tarifs"), ...[at(-1, 12), at(0, 12)].map(t => get(base + "jourTempo/" + priceDay(t)))]);
  const colour = day => ["", "bleu", "blanc", "rouge"][day.codeJour];
  return { unit: "EUR/kWh", buy: [[at(0, 0), at(0, 6), tariff[colour(before) + "HC"]], [at(0, 6), at(0, 22), tariff[colour(today) + "HP"]],
    [at(0, 22), end, tariff[colour(today) + "HC"]]].filter(r => Number.isFinite(r[2])) };
}

async function priceTibber({ key }, start, end, { get }) {
  const ask = async (inner) => (await get("https://api.tibber.com/v1-beta/gql", { headers: { Authorization: "Bearer " + key },
    body: JSON.stringify({ query: `{viewer{homes{currentSubscription{${inner}}}}}` }) })).data?.viewer?.homes?.find(h => h.currentSubscription)?.currentSubscription;
  const row = "{total energy startsAt currency}";
  const past = end < Date.now() / 1000 - 3600;
  const got = past ? (await ask(`priceInfoRange(resolution:HOURLY,first:25,after:"${btoa(priceIso(start - 3600))}"){nodes${row}}`))?.priceInfoRange?.nodes
    : (await ask(`priceInfo{today${row} tomorrow${row}}`))?.priceInfo;
  const list = past ? got || [] : [...got?.today || [], ...got?.tomorrow || []];
  return { unit: (list[0]?.currency || "EUR") + "/kWh", buy: priceRows(list, ["total"]), sell: priceRows(list, ["energy"]) };
}

async function priceGridStatus({ grid, location, key }, start, end, { get }) {
  const [, dataset, column, usual] = PRICE_GRIDS[grid] || PRICE_GRIDS.caiso;
  const got = await get(`https://api.gridstatus.io/v1/datasets/${dataset}/query?` + priceQuery({ start_time: priceIso(start), end_time: priceIso(end),
    filter_column: "location", filter_value: location || usual, columns: "interval_start_utc,interval_end_utc," + column, limit: 100 }), { headers: { "x-api-key": key } });
  return { unit: "USD/MWh", market: priceRows(got.data, [column]) };
}

async function priceOwn({ url, unit, key }, start, end, { get }) {
  const at = { date: priceDay(start), start: priceIso(start), end: priceIso(end), key };
  const got = await get(url.replace(/\{(date|start|end|key)\}/g, (m, name) => encodeURIComponent(at[name] ?? "")),
    key && !url.includes("{key}") ? { headers: { Authorization: "Bearer " + key } } : {});
  const buy = priceRows(got, ["buy", "import"]), sell = priceRows(got, ["sell", "export"]);
  return buy.length || sell.length ? { unit, buy, sell } : { unit, market: priceRows(got) };
}

// A price sensor in Home Assistant: the day's prices from its integration's own action where that has one, else from
// the list in its attributes, and what the recorder kept for the days (and hours) those leave out.
async function priceSensor(id, start, end, hass) {
  const state = hass?.states?.[id];
  if (!state) throw new Error(`Prices: ${id} is not there`);
  const { attributes } = state, unit = attributes.unit_of_measurement || (attributes.currency || "") + "/kWh", own = priceUnit(unit);
  const scaled = (rows, from) => rows.map(([a, b, p]) => [a, b, p * priceUnit(from).scale / own.scale]);
  const act = async (service, data) => (await hass.callWS({ type: "call_service", domain: service.split(".")[0], service: service.split(".")[1], service_data: data, return_response: true })).response;
  const day = priceDay((start + end) / 2), iso = s => new Date(s * 1000).toISOString();
  const actions = {
    nordpool: async () => {
      const { config_entry_id: entry, unique_id: unique } = await hass.callWS({ type: "config/entity_registry/get", entity_id: id });
      const got = await act("nordpool.get_prices_for_date", { config_entry: entry, date: day });
      return scaled(priceRows(got[String(unique).split("-")[0]] || Object.values(got)[0]), own.currency + "/MWh");
    },
    tibber: async () => priceRows(await act("tibber.get_prices", { start: iso(start), end: iso(end) })),
    energyzero: async () => {
      const { config_entry_id: entry } = await hass.callWS({ type: "config/entity_registry/get", entity_id: id });
      return priceRows(await act("energyzero.get_energy_prices", { config_entry: entry, incl_vat: true, start: iso(start), end: iso(end) }));
    },
  };
  let rows = await actions[hass.entities?.[id]?.platform]?.().catch(() => null) || [];
  const covered = () => priceSteps(rows, start, end, 0).reduce((s, r) => s + r[1] - r[0], 0) > end - start - 3600;
  if (!covered()) rows = [...rows, ...priceRows(attributes)];
  const now = Date.now() / 1000;
  if (!covered() && start < now) {
    const got = await hass.callWS({ type: "history/history_during_period", entity_ids: [id], start_time: iso(start), end_time: iso(Math.min(now, end)),
      minimal_response: true, no_attributes: true, significant_changes_only: false }).catch(() => null);
    const states = (got?.[id] || []).map(s => [Math.max(start, s.lu ?? s.lc), parseFloat(s.s)]);
    const known = priceSteps(rows, start, end, 0);
    rows = [...known, ...states.map(([t, p], i) => [t, states[i + 1]?.[0] ?? Math.min(now, end), p])
      .filter(([a, b, p]) => Number.isFinite(p) && !known.some(r => r[0] < b && r[1] > a))];
  }
  return { unit, rows: priceEnds(rows) };
}

async function priceSensors({ entity, sell_entity }, start, end, { hass }) {
  const [buy, sell] = await Promise.all([entity, sell_entity].map(id => id ? priceSensor(id, start, end, hass) : null));
  if (!sell) return { unit: buy.unit, market: buy.rows };
  const ratio = buy ? priceUnit(sell.unit).scale / priceUnit(buy.unit).scale : 1;
  return { unit: (buy || sell).unit, buy: buy?.rows, sell: sell.rows.map(([a, b, p]) => [a, b, p * ratio]) };
}

// name; what it needs; minutes a price lasts in the chart unless set; `server`: it turns browsers away.
export const PRICE_SOURCES = {
  spot: { name: "Europe: day-ahead market price", needs: ["zone"], minutes: 60, read: priceSpot },
  entity: { name: "A price sensor in Home Assistant", needs: ["entity"], minutes: 60, home: true, read: priceSensors },
  octopus: { name: "UK: Octopus Energy (Agile)", needs: ["region"], minutes: 30, read: priceKraken("https://api.octopus.energy", "AGILE-24-10-01", "AGILE-OUTGOING-19-05-13") },
  edf_uk: { name: "UK: EDF (FreePhase Dynamic)", needs: ["region"], minutes: 30, read: priceKraken("https://api.edfgb-kraken.energy", "EDF_FREEPHASE_DYNAMIC_12M_V2_HH") },
  eon_next: { name: "UK: E.ON Next", needs: ["region", "product"], minutes: 30, read: priceKraken("https://api.eonnext-kraken.energy") },
  elexon: { name: "UK: wholesale price (Elexon)", minutes: 30, read: async (c, start, end, { get }) => ({ unit: "GBP/MWh",
    market: priceRows(await get("https://data.elexon.co.uk/bmrs/api/v1/balancing/pricing/market-index?" + priceQuery({ from: priceIso(start), to: priceIso(end), dataProviders: "APXMIDP" }))) }) },
  pse: { name: "Poland: RCE (PSE)", minutes: 60, read: async (c, start, end, { get }) => {
    const time = s => priceIso(s).slice(0, 19).replace("T", " ");  // the end of its quarter of an hour, in UTC
    const got = await get("https://api.raporty.pse.pl/api/rce-pln?" + priceQuery({ $filter: `dtime_utc gt '${time(start)}' and dtime_utc le '${time(end)}'`, $select: "dtime_utc,rce_pln", $first: 200 }));
    return { unit: "PLN/MWh", market: got.value.map(r => { const t = priceTime(r.dtime_utc.replace(" ", "T") + "Z"); return [t - 900, t, Number(r.rce_pln)]; }) };
  } },
  ree: { name: "Spain: PVPC (REE)", minutes: 60, read: async (c, start, end, { get }) => {
    const got = await get("https://apidatos.ree.es/es/datos/mercados/precios-mercados-tiempo-real?" + priceQuery({ start_date: priceDay(start) + "T00:00", end_date: priceDay(start) + "T23:59", time_trunc: "hour" }));
    const of = id => priceRows(got.included?.find(s => s.id === id)?.attributes.values || []);
    return { unit: "EUR/MWh", buy: of("1001"), sell: of("600") };
  } },
  tempo: { name: "France: EDF Tempo", minutes: 0, read: priceTempo },
  tibber: { name: "Tibber", needs: ["key"], minutes: 60, read: priceTibber },
  comed: { name: "USA: ComEd hourly pricing", minutes: 60, read: async (c, start, end, { get }) => ({ unit: "¢/kWh",
    market: priceRows(await get("https://hourlypricing.comed.com/api?" + priceQuery({ type: "5minutefeed", datestart: priceStamp(start, "America/Chicago"), dateend: priceStamp(end, "America/Chicago") }))) }) },
  pge_us: { name: "USA: PG&E hourly flex pricing", minutes: 60, read: async ({ product, location }, start, end, { get }) => {
    const day = priceStamp(start, "America/Los_Angeles").slice(0, 8);
    const got = await get("https://pge-pe-api.gridx.com/v1/getPricing?" + priceQuery({ utility: "PGE", market: "DAM", startdate: day, enddate: day, ratename: product || "EELEC",
      representativeCircuitId: location || "013532223", program: "CalFUSE" }));
    return { unit: "USD/kWh", market: priceRows(got.data?.[0]?.priceDetails.map(({ startIntervalTimeStamp: start, intervalPrice: price }) => ({ start: start.replace(/(\d\d)(\d\d)$/, "$1:$2"), price }))) };
  } },
  gridstatus: { name: "USA: day-ahead market (Grid Status)", needs: ["grid", "key"], minutes: 60, read: priceGridStatus },
  entsoe: { name: "Europe: ENTSO-E", needs: ["zone", "key"], minutes: 60, server: true, read: priceEntsoe },
  url: { name: "Your own API", needs: ["url"], minutes: 0, read: priceOwn },
};

const priceNumber = (v, otherwise) => v === "" || v == null || !Number.isFinite(Number(v)) ? otherwise : Number(v);
// A time of day in minutes: "22:00", or 1320, which is what some YAML readers make of it.
const priceMinute = (v, otherwise) => {
  if (typeof v === "number") return v;
  const at = /^(\d{1,2}):(\d{2})/.exec(v ?? "");
  return at ? at[1] * 60 + Number(at[2]) : otherwise;
};
// "10-3" is October to March: an end before its start is past New Year. Without months it is all year.
const priceMonths = (v) => { const [from = 1, to = from] = String(v ?? "").match(/\d+/g)?.map(Number) || [1, 12]; return { from, to }; };
const priceInMonths = ({ from, to }, month) => from <= to ? month >= from && month <= to : month >= from || month <= to;
const priceDate = (v) => (v instanceof Date ? v.toISOString() : String(v ?? "")).match(/\d{4}-\d\d-\d\d/)?.[0] || "";  // YAML makes a Date of it
function priceTimes(rows) {
  return (Array.isArray(rows) ? rows : []).map(row => ({ ...priceMonths(row?.months), days: row?.days, start: priceMinute(row?.start, 0),
    end: priceMinute(row?.end, 1440), price: priceNumber(row?.price ?? row?.fee, null) })).filter(row => row.price !== null);
}
// The prices from start to end by the clock here: the first row that fits an hour sets its price, `base` is for the rest.
// An end before its start is past midnight.
export function priceTimetable(rows, base, start, end) {
  const out = [];
  for (let at = start; at < end; at += 300) {
    const d = new Date(at * 1000), minute = d.getHours() * 60 + d.getMinutes(), month = d.getMonth() + 1, weekend = d.getDay() % 6 === 0;
    const row = rows.find(r => priceInMonths(r, month) &&
      (r.days === "workdays" ? !weekend : r.days === "weekend" ? weekend : true) &&
      (r.start < r.end ? minute >= r.start && minute < r.end : minute >= r.start || minute < r.end));
    const price = row ? row.price : base, last = out.at(-1), until = Math.min(end, at + 300);
    if (price === null) continue;
    if (last?.[1] === at && last[2] === price) last[1] = until;
    else out.push([at, until, price]);
  }
  return out;
}

// A source with all it needs, or null.
function priceSource(config) {
  const text = (k) => String(config[k] ?? "").trim(), source = PRICE_SOURCES[config?.source];
  if (!source || source.needs?.some(k => !text(k))) return null;
  return { source: config.source, zone: text("zone"), region: text("region").toUpperCase(), product: text("product"), sell_product: text("sell_product"),
    grid: text("grid"), location: text("location"), key: text("key"), url: text("url"), unit: text("unit") || "EUR/kWh", entity: text("entity"), sell_entity: text("sell_entity"),
    minutes: priceNumber(config.resolution, source.minutes) };
}

export function normalizePrices(config) {
  if (!config || typeof config !== "object") return null;
  const main = priceSource(config), own = config.sell_from?.source ? priceSource(config.sell_from) : main;
  const side = (name, from) => {
    const of = (key) => config[`${name}_${key}`];
    const plan = (p) => {
      const fixed = priceNumber(p.price, null), rows = priceTimes(p.times), clocked = rows.length || fixed !== null;
      let type = p.type === false ? "off" : String(p.type ?? "").trim() || (rows.length ? "tou" : fixed !== null ? "fixed" : "dynamic");
      if (type === "seasonal") type = "tou";  // its name in 0.17, whose times had the months
      if (!{ dynamic: from, fixed: fixed !== null, tou: clocked }[type]) type = "off";
      return { ...priceMonths(p.months), since: priceDate(p.since), type, fixed, rows, times: priceNumber(p.multiplier, 1), plus: priceNumber(p.offset, 0),
        fees: priceTimes(p.fees), least: p.zero_floor === true ? 0 : -Infinity };
    };
    // What a period leaves out of its formula is as at any other time.
    const formula = Object.fromEntries(["multiplier", "offset", "fees", "zero_floor"].map(key => [key, of(key)]));
    const usual = plan({ ...formula, type: config[name], price: of("fixed"), times: of("times") });
    const periods = (Array.isArray(of("periods")) ? of("periods") : []).filter(p => p && typeof p === "object")
      .map(p => plan({ ...formula, ...Object.fromEntries(Object.entries(p).filter(([, v]) => v != null && v !== "")) }));
    // Those with a date in its order, after those without one: the last that fits a day holds.
    periods.sort((a, b) => a.since < b.since ? -1 : a.since > b.since ? 1 : 0);
    return { from, plans: config[name] === false || config[name] === "off" ? [] : [usual, ...periods] };
  };
  const buy = side("buy", main), sell = side("sell", own);
  if ([...buy.plans, ...sell.plans].every(p => p.type === "off")) return null;
  return { currency: String(config.currency ?? "").trim().toUpperCase(), buy, sell };
}

// What holds on the day of `start`.
function pricePlan({ plans }, start) {
  const day = priceDay(start), month = Number(day.slice(5, 7));
  return plans.filter(p => p.since <= day && priceInMonths(p, month)).at(-1) || { type: "off" };
}

// A reader of one day's prices, (start, end) => { currency, buy, sell }, or null when the config is not enough for one.
// `get` fetches a URL (with `sell: true` among its options for a source that only selling has) and `hass` gives Home
// Assistant: a dashboard with a server of its own passes its own `get`.
export function createPrices(config, { get = priceGet, hass = () => null } = {}) {
  const c = normalizePrices(config);
  if (!c) return null;
  const shared = c.buy.from === c.sell.from;
  return async (start, end) => {
    const plans = { buy: pricePlan(c.buy, start), sell: pricePlan(c.sell, start) };
    const dynamic = ["buy", "sell"].filter(name => plans[name].type === "dynamic");
    // Without a dynamic price a source is only asked for its currency, when none is given.
    const asked = [...new Set(dynamic.length ? dynamic.map(name => c[name].from) : c.currency || !c.buy.from ? [] : [c.buy.from])];
    const read = async (from) => {
      const own = !shared && from === c.sell.from ? (url, options) => get(url, { ...options, sell: true }) : get;
      const got = await PRICE_SOURCES[from.source].read(from, start, end, { get: own, hass: hass() }), { currency, scale } = priceUnit(got.unit);
      return { got, scale, currency, wanted: (["spot", "entsoe"].includes(from.source) && PRICE_ZONES[from.zone]?.[3]) || currency };
    };
    // One source that is down leaves the other's line; `missing` has the day asked for again.
    const all = await Promise.allSettled(asked.map(read)), found = new Map();
    all.forEach((a, i) => a.status === "fulfilled" && found.set(asked[i], a.value));
    if (all.length && !found.size) throw all[0].reason;
    const currency = c.currency || [...found.values()][0]?.wanted || hass()?.config?.currency || "";
    for (const f of dynamic.length ? found.values() : []) {
      f.rate = 1;
      if (!f.currency || f.currency === currency) continue;  // else at the European Central Bank's rate of the day
      const day = priceDay(Math.min(start, Date.now() / 1000));
      f.rate = (await get(`https://api.frankfurter.dev/v1/${day}?` + priceQuery({ base: f.currency, symbols: currency }))).rates[currency];
      if (!f.rate) throw new Error(`Prices: no exchange rate from ${f.currency} to ${currency}`);
    }
    const side = (name) => {
      const { type, fixed, rows, times, plus, fees, least } = plans[name], { from } = c[name];
      if (type === "off") return [];
      if (type === "fixed") return [[start, end, fixed]];
      if (type !== "dynamic") return priceTimetable(rows, fixed, start, end);
      const f = found.get(from);
      if (!f) return [];
      // A floor holds for each price as it was published, before they are averaged over the chart's hours.
      const extra = priceTimetable(fees, plus, start, end), k = f.scale * f.rate * times;
      return priceSteps((f.got[name] || f.got.market || []).flatMap(([a, b, p]) => extra.filter(e => e[0] < b && e[1] > a)
        .map(([from, to, fee]) => [Math.max(a, from), Math.min(b, to), Math.max(least, p * k + fee)])), start, end, from.minutes);
    };
    return { currency, buy: side("buy"), sell: side("sell"), ...(found.size < asked.length ? { missing: true } : {}) };
  };
}
