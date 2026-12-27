// Expected solar generation (PVWatts v8 / Perez 1990 / Sandia cell temp / physical glass reflectance)
// and Open-Meteo weather forecast shaping. Ported from the author's own dashboard (solar.py and weather.py).
import { say, dayText, headline } from "./locale.js";

const SOLAR_ALBEDO = 0.2;
const SOLAR_GAMMA = -0.0037;
const SOLAR_SAPM_A = -3.344;
const SOLAR_SAPM_B = -0.0594;
const SOLAR_SAPM_DT = 3.0;
const SOLAR_INV_EFF = 0.96;
const SOLAR_INV_EFF_REF = 0.9637;
const SOLAR_GLASS_N = 1.526;
const SOLAR_GLASS_K = 4.0;
const SOLAR_GLASS_L = 0.002;
const SOLAR_COS_85 = Math.cos((85 * Math.PI) / 180);
const SOLAR_DEG = 180 / Math.PI;
const SOLAR_RAD = Math.PI / 180;
const SOLAR_WIND_TO_MS = { mph: 0.44704, kmh: 1 / 3.6, "km/h": 1 / 3.6, ms: 1.0, "m/s": 1.0 };
const SOLAR_WIND_LABELS = { mph: "mph", kmh: "km/h", ms: "m/s" };

const SOLAR_EPS_EDGES = [1.065, 1.23, 1.5, 1.95, 2.8, 4.5, 6.2];
const SOLAR_PEREZ_F1 = [
  [-0.0083117, 0.5877285, -0.0620636], [0.1299457, 0.6825954, -0.1513752],
  [0.3296958, 0.4868735, -0.2210958], [0.5682053, 0.1874525, -0.295129],
  [0.873028, -0.3920403, -0.3616149], [1.1326077, -1.2367284, -0.4118494],
  [1.0601591, -1.5999137, -0.3589221], [0.677747, -0.3272588, -0.2504286],
];
const SOLAR_PEREZ_F2 = [
  [-0.0596012, 0.0721249, -0.0220216], [-0.0189325, 0.065965, -0.0288748],
  [0.055414, -0.0639588, -0.0260542], [0.1088631, -0.1519229, -0.0139754],
  [0.2255647, -0.4620442, 0.0012448], [0.2877813, -0.8230357, 0.0558651],
  [0.2642124, -1.127234, 0.1310694], [0.1561313, -1.3765031, 0.2506212],
];

const WMO_CODES = {
  0: ["Clear", "clear"], 1: ["Mostly clear", "clear"], 2: ["Partly cloudy", "partly"], 3: ["Overcast", "cloud"],
  45: ["Fog", "fog"], 48: ["Freezing fog", "fog"],
  51: ["Light drizzle", "drizzle"], 53: ["Drizzle", "drizzle"], 55: ["Heavy drizzle", "drizzle"],
  56: ["Freezing drizzle", "sleet"], 57: ["Freezing drizzle", "sleet"],
  61: ["Light rain", "rain-light"], 63: ["Rain", "rain"], 65: ["Heavy rain", "rain-heavy"],
  66: ["Freezing rain", "sleet"], 67: ["Freezing rain", "sleet"],
  71: ["Light snow", "snow"], 73: ["Snow", "snow"], 75: ["Heavy snow", "snow"], 77: ["Snow grains", "snow"],
  80: ["Light showers", "rain-light"], 81: ["Showers", "rain"], 82: ["Heavy showers", "rain-heavy"],
  85: ["Snow showers", "snow"], 86: ["Heavy snow showers", "snow"],
  95: ["Thunderstorm", "thunder"], 96: ["Thunderstorm, hail", "thunder"], 99: ["Thunderstorm, hail", "thunder"],
};
const HA_WX_TO_ICON = {
  sunny: ["Clear", "clear"], "clear-night": ["Clear", "clear"], partlycloudy: ["Partly cloudy", "partly"],
  cloudy: ["Overcast", "cloud"], fog: ["Fog", "fog"], rainy: ["Rain", "rain"], pouring: ["Heavy rain", "rain-heavy"],
  snowy: ["Snow", "snow"], "snowy-rainy": ["Sleet", "sleet"], hail: ["Hail", "sleet"],
  lightning: ["Thunderstorm", "thunder"], "lightning-rainy": ["Thunderstorm", "thunder"],
  windy: ["Windy", "partly"], "windy-variant": ["Windy", "cloud"], exceptional: ["Weather", "cloud"],
};
const SOLAR_COMPASS = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
const OPEN_METEO_URL = "https://api.open-meteo.com/v1/forecast";
const OPEN_METEO_TTL = 15 * 60 * 1000;
const OPEN_METEO_CACHE = new Map();

const solarMod = (x, m) => ((x % m) + m) % m;
const solarNum = (v, fallback = null) => (typeof v === "number" && Number.isFinite(v) ? v : fallback);
const solarRound = (v, digits = 0) => {
  const n = solarNum(v);
  if (n === null) return null;
  if (digits === 0) return Math.round(n);
  const f = 10 ** digits;
  return Math.round(n * f) / f;
};
const solarCompass = (deg) => (typeof deg === "number" && Number.isFinite(deg) ? SOLAR_COMPASS[solarMod(Math.round(deg / 45), 8)] : null);
export const describeWmo = (code) => (typeof code === "number" && WMO_CODES[code] ? WMO_CODES[code] : ["", "cloud"]);

// Tilt takes degrees (0..90) or a roof pitch such as "4/12".
export function parseTilt(value) {
  if (typeof value === "number") return Number.isFinite(value) ? value : NaN;
  const text = String(value ?? "").trim();
  const pitch = /^(\d+(?:\.\d+)?)\s*\/\s*12$/.exec(text);
  if (pitch) return Math.atan(Number(pitch[1]) / 12) * SOLAR_DEG;
  const cleaned = text.replace(/°/g, "").trim();
  return cleaned === "" ? NaN : Number(cleaned);
}

export function normalizeSolarArrays(raw) {
  if (!Array.isArray(raw)) return [];
  const out = [];
  for (let i = 0; i < raw.length; i++) {
    const a = raw[i];
    if (!a || typeof a !== "object") continue;
    const size = Number(a.size);
    const tilt = parseTilt(a.tilt ?? a.pitch ?? 30);
    const azimuth = Number(a.azimuth ?? a.facing ?? 180);
    const dc_ac = Number(a.dc_ac ?? 1.2);
    const losses = Number(a.losses ?? 14);
    if (!(size > 0) || !(tilt >= 0 && tilt <= 90) || !Number.isFinite(azimuth)) continue;
    out.push({
      name: String(a.name || `Array ${i + 1}`).trim() || `Array ${i + 1}`,
      size,
      tilt,
      azimuth: solarMod(azimuth, 360),
      dc_ac: Number.isFinite(dc_ac) && dc_ac >= 0.1 && dc_ac <= 3 ? dc_ac : 1.2,
      losses: Number.isFinite(losses) && losses >= 0 && losses <= 99 ? losses : 14,
    });
  }
  return out;
}

// NOAA solar position equations: (zenith, compass azimuth) in degrees at epoch seconds.
export function solarSunPosition(latitude, longitude, tsSec) {
  const t = (tsSec / 86400 + 2440587.5 - 2451545) / 36525;
  const l0 = solarMod(280.46646 + t * (36000.76983 + t * 0.0003032), 360);
  const m = (357.52911 + t * (35999.05029 - 0.0001537 * t)) * SOLAR_RAD;
  const e = 0.016708634 - t * (0.000042037 + 0.0000001267 * t);
  const c = Math.sin(m) * (1.914602 - t * (0.004817 + 0.000014 * t))
    + Math.sin(2 * m) * (0.019993 - 0.000101 * t)
    + Math.sin(3 * m) * 0.000289;
  const omega = (125.04 - 1934.136 * t) * SOLAR_RAD;
  const lam = (l0 + c - 0.00569 - 0.00478 * Math.sin(omega)) * SOLAR_RAD;
  const eps = (23 + (26 + (21.448 - t * (46.815 + t * (0.00059 - t * 0.001813))) / 60) / 60
    + 0.00256 * Math.cos(omega)) * SOLAR_RAD;
  const decl = Math.asin(Math.sin(eps) * Math.sin(lam));
  const y = Math.tan(eps / 2) ** 2;
  const l0r = l0 * SOLAR_RAD;
  const eot = 4 * SOLAR_DEG * (
    y * Math.sin(2 * l0r) - 2 * e * Math.sin(m) + 4 * e * y * Math.sin(m) * Math.cos(2 * l0r)
    - 0.5 * y * y * Math.sin(4 * l0r) - 1.25 * e * e * Math.sin(2 * m)
  );
  const solarMinutes = solarMod((solarMod(tsSec, 86400) / 60) + eot + 4 * longitude, 1440);
  const ha = (solarMinutes / 4 - 180) * SOLAR_RAD;
  const lat = latitude * SOLAR_RAD;
  const cosZ = Math.sin(lat) * Math.sin(decl) + Math.cos(lat) * Math.cos(decl) * Math.cos(ha);
  const zenith = Math.acos(Math.max(-1, Math.min(1, cosZ))) * SOLAR_DEG;
  const azimuth = solarMod(
    Math.atan2(Math.sin(ha), Math.cos(ha) * Math.sin(lat) - Math.tan(decl) * Math.cos(lat)) * SOLAR_DEG + 180,
    360,
  );
  return [zenith, azimuth];
}

function solarPerezParts(tilt, dhi, dni, zenith, cosAoi, dayOfYear) {
  if (dhi <= 0) return [0, 0, 0];
  const z = zenith * SOLAR_RAD;
  const i0 = 1367 * (1 + 0.033 * Math.cos((2 * Math.PI * dayOfYear) / 365));
  const airmass = 1 / (Math.cos(z) + 0.50572 * (96.07995 - zenith) ** -1.6364);
  const z3 = 1.041 * z * z * z;
  const eps = ((dhi + dni) / dhi + z3) / (1 + z3);
  const delta = (dhi * airmass) / i0;
  let k = 0;
  while (k < SOLAR_EPS_EDGES.length && eps >= SOLAR_EPS_EDGES[k]) k++;
  const [f11, f12, f13] = SOLAR_PEREZ_F1[k];
  const [f21, f22, f23] = SOLAR_PEREZ_F2[k];
  const f1 = Math.max(0, f11 + f12 * delta + f13 * z);
  const f2 = f21 + f22 * delta + f23 * z;
  const t = tilt * SOLAR_RAD;
  return [
    (dhi * (1 - f1) * (1 + Math.cos(t))) / 2,
    (dhi * f1 * Math.max(0, cosAoi)) / Math.max(SOLAR_COS_85, Math.cos(z)),
    dhi * f2 * Math.sin(t),
  ];
}

function solarGlass(aoi) {
  if (aoi >= 90) return 0;
  if (aoi < 1e-3) return 1;
  const th = aoi * SOLAR_RAD;
  const thr = Math.asin(Math.sin(th) / SOLAR_GLASS_N);
  const tau = Math.exp((-SOLAR_GLASS_K * SOLAR_GLASS_L) / Math.cos(thr)) * (
    1 - 0.5 * ((Math.sin(thr - th) / Math.sin(thr + th)) ** 2 + (Math.tan(thr - th) / Math.tan(thr + th)) ** 2)
  );
  const tau0 = Math.exp(-SOLAR_GLASS_K * SOLAR_GLASS_L) * (1 - ((SOLAR_GLASS_N - 1) / (SOLAR_GLASS_N + 1)) ** 2);
  return tau / tau0;
}

function solarLight(a, h, zenith, azimuth, dayOfYear) {
  const ghi = Math.max(0, h.ghi);
  const tilt = a.tilt * SOLAR_RAD;
  const ground = (ghi * SOLAR_ALBEDO * (1 - Math.cos(tilt))) / 2;
  const dhi = Math.min(Math.max(0, h.dhi), ghi);
  if (zenith >= 90) return [0, 0, (ghi * (1 + Math.cos(tilt))) / 2 + ground];
  const cosZ = Math.cos(zenith * SOLAR_RAD);
  const dni = Math.min(Math.max(0, h.dni), cosZ > 0.01 ? (ghi - dhi) / cosZ : 0);
  const cosAoi = cosZ * Math.cos(tilt)
    + Math.sin(zenith * SOLAR_RAD) * Math.sin(tilt) * Math.cos((azimuth - a.azimuth) * SOLAR_RAD);
  const beam = dni * Math.max(0, cosAoi);
  const [even, rawRing, band] = solarPerezParts(a.tilt, dhi, dni, zenith, cosAoi, dayOfYear);
  const sky = Math.max(0, even + rawRing + band);
  const ring = Math.min(Math.max(0, rawRing), sky);
  const aoi = Math.acos(Math.max(-1, Math.min(1, cosAoi))) * SOLAR_DEG;
  return [beam + ring, beam * solarGlass(aoi) + ring, sky - ring + ground];
}

function solarAc(a, h, poa, effective) {
  const cell = poa * Math.exp(SOLAR_SAPM_A + SOLAR_SAPM_B * Math.max(0, h.wind)) + h.temp + (poa / 1000) * SOLAR_SAPM_DT;
  const size = a.size * 1000;
  const dc = size * (effective / 1000) * (1 + SOLAR_GAMMA * (cell - 25)) * (1 - a.losses / 100);
  if (dc <= 0) return 0;
  const acMax = size / a.dc_ac;
  const zeta = dc / (acMax / SOLAR_INV_EFF);
  const eff = (SOLAR_INV_EFF / SOLAR_INV_EFF_REF) * (-0.0162 * zeta - 0.0059 / zeta + 0.9858);
  return Math.max(0, Math.min(eff * dc, acMax));
}

export function solarArrayWatts(a, h, zenith, azimuth, dayOfYear) {
  if (Math.max(0, h.ghi) <= 0 || a.size <= 0) return 0;
  const [poaDirect, cellsDirect, rest] = solarLight(a, h, zenith, azimuth, dayOfYear);
  return solarAc(a, h, poaDirect + rest, cellsDirect + rest);
}

function utcDayOfYear(tsSec) {
  const d = new Date(tsSec * 1000);
  return Math.floor((Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - Date.UTC(d.getUTCFullYear(), 0, 1)) / 86400000) + 1;
}

export function solarEstimate(arrays, latitude, longitude, hours) {
  const out = arrays.map(() => []);
  for (const h of hours) {
    const mid = h.end - 1800;
    const [zenith, azimuth] = solarSunPosition(latitude, longitude, mid);
    const doy = utcDayOfYear(mid);
    for (let i = 0; i < arrays.length; i++) {
      out[i].push(h.ghi > 0 ? solarArrayWatts(arrays[i], h, zenith, azimuth, doy) : 0);
    }
  }
  return out;
}

export function solarWattsAt(points, tsSec) {
  if (!points?.length || tsSec < points[0][0] - 1800 || tsSec > points[points.length - 1][0] + 1800) return null;
  let lo = 0, hi = points.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (points[mid][0] <= tsSec) lo = mid + 1; else hi = mid;
  }
  if (lo === 0) return Number(points[0][1]);
  if (lo === points.length) return Number(points[points.length - 1][1]);
  const [t0, w0] = points[lo - 1], [t1, w1] = points[lo];
  return t1 > t0 ? w0 + ((w1 - w0) * (tsSec - t0)) / (t1 - t0) : Number(w0);
}

const zoneClocks = {};  // by time zone: one takes longer to make than a day of hours to read off it
// Convert Open-Meteo's local "YYYY-MM-DDTHH:MM" string in `timeZone` to epoch seconds, handling DST accurately.
function parseZoneIso(iso, timeZone, fallbackOffsetSec = 0) {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?/.exec(String(iso || ""));
  if (!m) return NaN;
  const [, yr, mo, da, hr, mi, sc = "0"] = m;
  const utcGuess = Date.UTC(Number(yr), Number(mo) - 1, Number(da), Number(hr), Number(mi), Number(sc));
  if (timeZone) {
    try {
      const fmt = zoneClocks[timeZone] ??= new Intl.DateTimeFormat("en-US", {
        timeZone, hour12: false, year: "numeric", month: "2-digit", day: "2-digit",
        hour: "2-digit", minute: "2-digit", second: "2-digit",
      });
      const offsetAt = (ms) => {
        const parts = Object.fromEntries(fmt.formatToParts(new Date(ms)).map((p) => [p.type, p.value]));
        const h = Number(parts.hour) % 24;
        return Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day), h, Number(parts.minute), Number(parts.second)) - ms;
      };
      const off1 = offsetAt(utcGuess);
      const off2 = offsetAt(utcGuess - off1);
      return (utcGuess - off2) / 1000;
    } catch { /* fall back to utc_offset_seconds */ }
  }
  return (utcGuess / 1000) - (fallbackOffsetSec || 0);
}

function dateYmdAdd(ymd, deltaDays) {
  const [y, m, d] = ymd.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, "0")}-${String(dt.getUTCDate()).padStart(2, "0")}`;
}

function ymdPartsDate(ymd) {
  const [y, m, d] = ymd.split("-").map(Number);
  return new Date(y, m - 1, d, 12, 0, 0);
}

// Build the full weather + solar forecast view the way that dashboard's weather.py does.
export function buildWeatherForecast(raw, { windUnit = "kmh", arrays = [], latitude, longitude, panelsLatitude, panelsLongitude } = {}) {
  const tz = raw?.timezone || "";
  const utcOffset = solarNum(raw?.utc_offset_seconds, 0) || 0;
  const cur = raw?.current || {};
  const nowStr = String(cur.time || "");
  const code = cur.weather_code;
  const [text, icon] = describeWmo(code);
  const current = {
    temperature: solarRound(cur.temperature_2m, 1),
    feelsLike: solarRound(cur.apparent_temperature),
    humidity: solarRound(cur.relative_humidity_2m),
    wind: solarRound(cur.wind_speed_10m),
    gusts: solarRound(cur.wind_gusts_10m),
    windFrom: solarCompass(cur.wind_direction_10m),
    precipitation: solarRound(cur.precipitation, 1),
    code, text, icon, day: cur.is_day !== 0,
  };

  const hourly = raw?.hourly || {};
  const times = Array.isArray(hourly.time) ? hourly.time : [];
  const thisHour = nowStr.slice(0, 13);
  let startIdx = 0;
  if (thisHour) {
    startIdx = times.findIndex((t) => String(t).slice(0, 13) >= thisHour);
    if (startIdx < 0) startIdx = times.length;
  }
  const hours = [];
  for (let i = startIdx; i < Math.min(startIdx + 12, times.length); i++) {
    const tStr = String(times[i]);
    const hcode = hourly.weather_code?.[i];
    hours.push({
      time: tStr.slice(11, 16),
      epoch: parseZoneIso(tStr, tz, utcOffset),
      temperature: solarRound(hourly.temperature_2m?.[i]),
      rain: solarRound(hourly.precipitation_probability?.[i]),
      code: hcode,
      icon: describeWmo(hcode)[1],
      day: hourly.is_day?.[i] !== 0,
    });
  }

  const daily = raw?.daily || {};
  const today = nowStr.slice(0, 10) || new Date().toISOString().slice(0, 10);

  const allDays = [];
  const precipSum = {};
  const dailyTimes = Array.isArray(daily.time) ? daily.time : [];
  for (let i = 0; i < dailyTimes.length; i++) {
    const dStr = String(dailyTimes[i]);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dStr)) continue;
    const dcode = daily.weather_code?.[i];
    const [dtext, dicon] = describeWmo(dcode);
    const dt = ymdPartsDate(dStr);
    const sr = String(daily.sunrise?.[i] || "").slice(11, 16) || null;
    const ss = String(daily.sunset?.[i] || "").slice(11, 16) || null;
    precipSum[dStr] = solarRound(daily.precipitation_sum?.[i], 1);
    allDays.push({
      date: dStr,
      label: dStr === today ? say("Today") : dayText(dt, { weekday: "short" }),
      high: solarRound(daily.temperature_2m_max?.[i]),
      low: solarRound(daily.temperature_2m_min?.[i]),
      rain: solarRound(daily.precipitation_probability_max?.[i]),
      code: dcode, text: dtext, icon: dicon,
      sunrise: sr, sunset: ss,
      sunriseEpoch: sr ? parseZoneIso(`${dStr}T${sr}`, tz, utcOffset) : NaN,
      sunsetEpoch: ss ? parseZoneIso(`${dStr}T${ss}`, tz, utcOffset) : NaN,
    });
  }
  const days = allDays.filter((d) => d.date >= today).slice(0, 6);

  // Day pages: 3 days back to 1 day ahead, each with hourly sky = [epoch, cloudCover%, icon, isDay].
  const byDate = Object.fromEntries(allDays.map((d) => [d.date, d]));
  const skyByDay = {};
  const stamps = [];
  for (let i = 0; i < times.length; i++) {
    const tStr = String(times[i]);
    const at = parseZoneIso(tStr, tz, utcOffset);
    stamps.push(Number.isFinite(at) ? Math.round(at) : null);
    if (!Number.isFinite(at)) continue;
    const dKey = tStr.slice(0, 10);
    const hcode = hourly.weather_code?.[i];
    (skyByDay[dKey] ??= []).push([
      Math.round(at),
      solarRound(hourly.cloud_cover?.[i]),
      describeWmo(hcode)[1],
      hourly.is_day?.[i] === 0 ? 0 : 1,
    ]);
  }

  const dayPages = [];
  for (let k = -3; k <= 1; k++) {
    const key = dateYmdAdd(today, k);
    const d = byDate[key];
    if (!d) continue;
    const dt = ymdPartsDate(key);
    const label = k === 0 ? say("Today") : k === -1 ? say("Yesterday") : k === 1 ? say("Tomorrow") : headline(dayText(dt, { weekday: "long" }));
    const long = `${dayText(dt, { weekday: "short" })} ${dt.getDate()} ${dayText(dt, { month: "short" })}`;
    dayPages.push({ ...d, label, long, offset: k, precip: precipSum[key] ?? null, sky: skyByDay[key] || [] });
  }

  // Solar forecast (PVWatts model) when arrays are configured.
  const normArrays = normalizeSolarArrays(arrays);
  const pLat = panelsLatitude ?? latitude ?? raw?.latitude;
  const pLon = panelsLongitude ?? longitude ?? raw?.longitude;
  let solar = null;
  if (normArrays.length && Number.isFinite(pLat) && Number.isFinite(pLon)) {
    const toMs = SOLAR_WIND_TO_MS[windUnit] ?? 1.0;
    const rows = [];
    for (let i = 0; i < times.length; i++) {
      const ghi = solarNum(hourly.shortwave_radiation?.[i]);
      const end = stamps[i];
      if (ghi === null || end === null) continue;
      const dni = solarNum(hourly.direct_normal_irradiance?.[i], 0) || 0;
      const dhi = solarNum(hourly.diffuse_radiation?.[i], ghi);
      const temp = solarNum(hourly.temperature_2m?.[i], 10);
      const wind = (solarNum(hourly.wind_speed_10m?.[i], 0) || 0) * toMs;
      // Local date of the hour's midpoint (30 min before end).
      const tStr = String(times[i]);
      const hr = Number(tStr.slice(11, 13));
      const dayKey = hr === 0 ? dateYmdAdd(tStr.slice(0, 10), -1) : tStr.slice(0, 10);
      rows.push({ dayKey, hour: { end, ghi, dni, dhi, temp, wind } });
    }
    if (rows.length) {
      const perArray = solarEstimate(normArrays, pLat, pLon, rows.map((r) => r.hour));
      const dayTotals = {};
      const allPoints = [];
      for (let i = 0; i < rows.length; i++) {
        let total = 0;
        for (const w of perArray) total += w[i];
        const dk = rows[i].dayKey;
        dayTotals[dk] = (dayTotals[dk] || 0) + total / 1000;
        allPoints.push([Math.round(rows[i].hour.end - 1800), Math.round(total), dk]);
      }
      const roundedDays = Object.fromEntries(Object.entries(dayTotals).map(([k, v]) => [k, solarRound(v, 1)]));
      for (const d of days) d.solar = roundedDays[d.date] ?? null;
      for (const p of dayPages) p.solar = roundedDays[p.date] ?? null;
      solar = {
        size: solarRound(normArrays.reduce((s, a) => s + a.size, 0), 2),
        days: roundedDays,
        points: allPoints, // [epochSec, watts, localDate]
      };
    }
  }

  // Ahead series for Trend charts (past now -> dashed forecast line).
  const ahead = {};
  const aheadMap = [
    ["temperature", "temperature_2m"],
    ["feelsLike", "apparent_temperature"],
    ["humidity", "relative_humidity_2m"],
    ["wind", "wind_speed_10m"],
    ["cloud", "cloud_cover"],
  ];
  let aheadUntil = 0;
  for (const [name, field] of aheadMap) {
    const col = hourly[field] || [];
    const pts = [];
    for (let i = 0; i < stamps.length; i++) {
      const ts = stamps[i], v = solarNum(col[i]);
      if (ts !== null && v !== null) {
        pts.push([ts, v]);
        if (ts > aheadUntil) aheadUntil = ts;
      }
    }
    if (pts.length) ahead[name] = pts;
  }
  if (solar?.points?.length) {
    ahead.solar = solar.points.map(([t, w]) => [t, w]);
    const lastT = solar.points[solar.points.length - 1][0];
    if (lastT > aheadUntil) aheadUntil = lastT;
  }

  return {
    source: "open-meteo",
    timezone: tz,
    utcOffset,
    current,
    hours,
    days,
    dayPages,
    windUnit: SOLAR_WIND_LABELS[windUnit] || windUnit,
    solar,
    ahead,
    aheadUntil: aheadUntil || null,
  };
}

export async function fetchOpenMeteoForecast({ latitude, longitude, panelsLatitude, panelsLongitude, arrays = [], windUnit = "kmh", tempUnit = "C" }) {
  const lat = Number(panelsLatitude ?? latitude);
  const lon = Number(panelsLongitude ?? longitude);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) throw new Error("Location not set");
  const normArrays = normalizeSolarArrays(arrays);
  const hasArrays = normArrays.length > 0;
  const omWind = windUnit === "mph" ? "mph" : windUnit === "ms" || windUnit === "m/s" ? "ms" : "kmh";
  const key = `${lat.toFixed(2)},${lon.toFixed(2)}|${hasArrays ? 1 : 0}|${omWind}|${tempUnit}`;
  const cached = OPEN_METEO_CACHE.get(key);
  if (cached?.raw && Date.now() - cached.at < OPEN_METEO_TTL) {
    return buildWeatherForecast(cached.raw, { windUnit: omWind, arrays: normArrays, latitude, longitude, panelsLatitude, panelsLongitude });
  }
  if (cached?.promise) {
    const raw = await cached.promise;
    return buildWeatherForecast(raw, { windUnit: omWind, arrays: normArrays, latitude, longitude, panelsLatitude, panelsLongitude });
  }
  const hourlyFields = [
    "temperature_2m", "precipitation_probability", "weather_code", "is_day",
    "cloud_cover", "apparent_temperature", "relative_humidity_2m", "wind_speed_10m",
    ...(hasArrays ? ["shortwave_radiation", "direct_normal_irradiance", "diffuse_radiation"] : []),
  ].join(",");
  const params = new URLSearchParams({
    latitude: lat.toFixed(2),
    longitude: lon.toFixed(2),
    current: "temperature_2m,apparent_temperature,relative_humidity_2m,is_day,weather_code,precipitation,wind_speed_10m,wind_gusts_10m,wind_direction_10m",
    hourly: hourlyFields,
    daily: "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,sunrise,sunset",
    timezone: "auto",
    forecast_days: "16",
    past_days: "3",
    wind_speed_unit: omWind,
  });
  const promise = fetch(`${OPEN_METEO_URL}?${params}`)
    .then(async (r) => {
      if (!r.ok) throw new Error(`Open-Meteo answered ${r.status}`);
      return r.json();
    })
    .then((raw) => {
      OPEN_METEO_CACHE.set(key, { raw, at: Date.now() });
      return raw;
    })
    .catch((err) => {
      OPEN_METEO_CACHE.delete(key);
      throw err;
    });
  OPEN_METEO_CACHE.set(key, { promise, at: Date.now() });
  const raw = await promise;
  return buildWeatherForecast(raw, { windUnit: omWind, arrays: normArrays, latitude, longitude, panelsLatitude, panelsLongitude });
}

// Offline/fallback weather builder from Home Assistant's weather entity + weather.get_forecasts.
export async function buildHaWeatherFallback(hass, weatherEntity) {
  const s = weatherEntity && hass?.states?.[weatherEntity];
  if (!s) return null;
  const attrs = s.attributes || {};
  const [text, icon] = HA_WX_TO_ICON[s.state] || [s.state || "Weather", "cloud"];
  const isF = /F/i.test(attrs.temperature_unit || hass.config?.unit_system?.temperature || "");
  const toC = (v) => (typeof v === "number" && Number.isFinite(v) ? (isF ? ((v - 32) * 5) / 9 : v) : null);
  const current = {
    temperature: solarRound(toC(attrs.temperature), 1),
    feelsLike: solarRound(toC(attrs.apparent_temperature)),
    humidity: solarRound(attrs.humidity),
    wind: solarRound(attrs.wind_speed),
    gusts: solarRound(attrs.wind_gust_speed),
    windFrom: solarCompass(attrs.wind_bearing),
    precipitation: null,
    code: null, text, icon, day: s.state !== "clear-night",
  };
  const callForecast = async (type) => {
    try {
      const res = await hass.callWS({
        type: "call_service", domain: "weather", service: "get_forecasts",
        service_data: { type }, target: { entity_id: weatherEntity }, return_response: true,
      });
      return res?.response?.[weatherEntity]?.forecast || [];
    } catch { return []; }
  };
  const [hourlyList, dailyList] = await Promise.all([callForecast("hourly"), callForecast("daily")]);
  const hours = hourlyList.slice(0, 12).map((item) => {
    const dt = new Date(item.datetime);
    const [, ic] = HA_WX_TO_ICON[item.condition] || ["", "cloud"];
    return {
      time: `${String(dt.getHours()).padStart(2, "0")}:${String(dt.getMinutes()).padStart(2, "0")}`,
      epoch: Math.round(dt.getTime() / 1000),
      temperature: solarRound(toC(item.temperature)),
      rain: solarRound(item.precipitation_probability),
      code: null, icon: ic, day: item.condition !== "clear-night",
    };
  });
  const today = new Date();
  const todayYmd = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  const days = dailyList.slice(0, 6).map((item) => {
    const dt = new Date(item.datetime);
    const ymd = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
    const [tx, ic] = HA_WX_TO_ICON[item.condition] || ["", "cloud"];
    return {
      date: ymd, label: ymd === todayYmd ? say("Today") : dayText(dt, { weekday: "short" }),
      high: solarRound(toC(item.temperature)), low: solarRound(toC(item.templow)),
      rain: solarRound(item.precipitation_probability), code: null, text: tx, icon: ic,
      sunrise: null, sunset: null, sunriseEpoch: NaN, sunsetEpoch: NaN, solar: null,
    };
  });
  return {
    source: "ha",
    timezone: "", utcOffset: 0,
    current, hours, days, dayPages: [],
    windUnit: attrs.wind_speed_unit || "km/h",
    solar: null, ahead: {}, aheadUntil: null,
  };
}
