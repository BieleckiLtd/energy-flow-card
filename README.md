# Energy Flow Card

Animated 3D house card for Home Assistant showing solar, batteries, grid, home and EV power flows under your local sky and weather.

**[Live demo](https://bieleckiltd.github.io/energy-flow-card/)**: test locations, dates, weather and presets, then copy the YAML.

<a href="https://bieleckiltd.github.io/energy-flow-card/"><img src="https://raw.githubusercontent.com/BieleckiLtd/energy-flow-card/main/assets/screenshot.webp" width="800" alt="Energy Flow Card on a tablet: the 3D house at the left with solar running the home and charging two batteries, the daily charts at the right"></a>

## Weather and popups

<img src="https://raw.githubusercontent.com/BieleckiLtd/energy-flow-card/main/assets/weather.webp" width="800" alt="Eight skies over the 3D house, each with its day in charts: sunny noon, summer sunset, partly cloudy, foggy morning, heavy rain, frosty midday, snowy evening and moonlit night">

The sun, moon phases and starfield follow your Home Assistant location, with pointer and device-tilt parallax. Add any `weather.*` entity for clouds, fog, rain, snow, storms, wind and frost. Snow lies at 0 °C and below; without snow, frost settles on the ground and the panels below 0 °C, fully at -10 °C. Icicles hang from -5 °C. Most installs already have `weather.forecast_home` from Met.no (no API key); otherwise add *Met.no* under Settings → Devices & services.

<img src="https://raw.githubusercontent.com/BieleckiLtd/energy-flow-card/main/assets/popups.webp" width="800" alt="Details popups over the 3D house and charts: solar today vs forecast, home use, battery power and charge, and weather with expected solar">

Tap a label, or the part itself (a battery, the panels, the house, the grid's meter or its pipe, the car while its label shows), for Day, Week, Month or Year charts, or tap the sky for weather and expected solar. Tap `...` in the top-right corner of a popup to open Home Assistant's entity dialog.

## Install

- **HACS**: HACS → ⋮ → *Custom repositories* → add `https://github.com/BieleckiLtd/energy-flow-card` (*Dashboard*) → download *Energy Flow Card* → reload the browser.
- **Manual**: copy `dist/energy-flow-card.js` to `/config/www/`, then Settings → Dashboards → ⋮ → Resources → add `/local/energy-flow-card.js` as a *JavaScript module*.

## Configure

Use the dashboard visual editor, or YAML:

```yaml
type: custom:energy-flow-card
weather: weather.forecast_home
solar: sensor.solar_power              # entity id or object
grid:
  entity: sensor.grid_power            # + import, - export
home:
  entity: sensor.home_power            # optional: calculated if omitted
  extras:                              # optional sub-loads above Home
    - { name: Pool, entity: sensor.pool_power }
    - sensor.ac_power
battery1:
  power: sensor.battery_power          # + discharging, - charging
  soc: sensor.battery_level
  name: Battery 1
  color: "#4dbd80"
  face: "#eeeeee"
battery2:
  charge: sensor.battery2_charging     # separate positive sensors also work
  discharge: sensor.battery2_discharging
  soc: sensor.battery2_level
# battery2: false                      # hide battery 2
# batteries: { separate: yes }         # two batteries side by side: see Several batteries
# ev: sensor.ev_charger_power          # + charging, - discharging (V2H/V2G)
# garage: on                           # open shutter, or a cover/switch/light entity
# daily_charts: true                   # 5-minute daily history charts
# prices: { source: spot, zone: PL }   # import and export rates over the grid's daily chart
```

### Options

| Option | For | Notes |
| --- | --- | --- |
| `entity` | solar, grid, home | Power sensor (`W`, `kW`, `MW`). |
| `import`, `export` | grid | Two positive sensors instead of one signed sensor. |
| `voltage` | grid | Utility AC voltage (`V`, `mV`, `kV`). While off-grid, `0 V` shows *Grid outage*. |
| `offgrid` | card | `yes`/`no` (default `no`), `binary_sensor` or `input_boolean`. Stops grid flow and draws an open connection. |
| `power`, `soc` | batteries | Signed power sensor and charge (`%`). |
| `discharge`, `charge` | batteries | Two positive sensors instead of one signed sensor. |
| `invert` | grid, batteries, ev, extras | Flip the sign if your sensor counts the other way. |
| `name`, `color` | parts | Custom label text and flow colour (`#rrggbb`). |
| `face` (`glass`), `body` | batteries | Glass cover and casing colours (`#rrggbb`). |
| `show` | solar, battery1, battery2 | Hide `battery2` (`battery2: false`) or `solar` (`solar: false`). Solar shows once it has a sensor or `arrays`. |
| `capacity`, `capacity_sensor`, `capacity_voltage` | batteries | What a battery holds: see [Several batteries](#several-batteries). |
| `extras` | home | Sub-loads (`sensor.*` or `{ name, entity, invert }`) above Home. Loads under `0.05 kW` hide; more than five scroll. |
| `ev` | card | Power sensor or `{ entity, soc, name, color, invert }`. Shows `▲` charging, `▼` discharging. Excluded when Home is calculated. |
| `garage`, `lights` | card | `garage`: `on`/`off` (default `off`) or `cover`/`switch`/`light`. `lights`: `on` (default), `off`, or `light`/`switch`. Tap shutter or window to toggle. |
| `car`, `car_color`, `car_finish` | card | `suv` (default), `sedan` or one of the 3D-only models (`executive` for a larger saloon, `hatchback`, `mpv` for a people carrier), paint colour (`#rrggbb`, silver unless set), and paint type (`metallic` default, `solid` or `satin`). In the 3D scene the car that was there reverses out before another drives in. |
| `weather`, `temperature` | card | `weather.*` entity (clear sky if omitted) and optional outdoor temperature sensor (`°C` or `°F`). |
| `latitude`, `longitude` | card | Override Home Assistant's coordinates. |
| `arrays` | solar | `{ name, size, tilt, azimuth, dc_ac, losses }` for Open-Meteo + PVWatts forecasts. `tilt`: `0-90` degrees or roof pitch (`4/12`); `azimuth`: compass degrees (`180` south); defaults `dc_ac: 1.2`, `losses: 14`. Optional `solar.latitude` / `solar.longitude`. |
| `fill`, `daily_charts` | card | `fill` fills viewport height (`auto` in panel views, `true`, `false`). `daily_charts: true` adds 5-minute history (also in the `⚙` menu). |
| `prices` | card | Import and export rates over the grid's daily chart: see [Energy prices](#energy-prices). |
| `effects`, `theme` | card | `effects`: `auto` (prompts if choppy), `high`, `medium`, `low`, or `input_select`/`select`. `theme`: `auto`, `light`, `dark`, or `input_select`/`select`/`input_boolean` (`on` = dark). |
| `popup`, `time_format` | card | `popup: false` opens Home Assistant's entity dialog. `time_format`: `auto` (HA/device locale, 12-hour in the UK), `"24"` or `"12"`. |
| `language` | card | Language of the words, dates and numbers, such as `pl` or `de-AT`. Without it: Home Assistant's language and number format. Words come in 23 languages; others get English words with their own dates and numbers. |
| `title`, `time` | card | Optional heading, and an `input_datetime`/timestamp entity to preview another date/time. |

### Several batteries

Several batteries (`battery1`, `battery2`, `battery3`...) are drawn as one, labelled *Battery × 3*, with their average charge and the power they give or take together. While one charges another, which that total would hide, the label shows how much: `⇄ 1.2 kW`. Tap it, or its label, to list them one under another, and one of the list for its charts; a tap anywhere else folds the list away. Two batteries can stand side by side instead, each with its own label: `separate: yes`.

```yaml
batteries:
  separate: no            # yes: two batteries side by side; three or more are always one
  name: Battery           # the label adds × 3
battery1:
  power: sensor.battery_power
  soc: sensor.battery_level
  capacity: 13.5 kWh      # or 280 Ah
battery2:
  power: sensor.battery2_power
  soc: sensor.battery2_level
  capacity_sensor: sensor.bms2_total_capacity    # kWh, Wh or Ah
```

The average goes by capacity, so a large battery counts for more than a small one. Without a capacity for every battery they all count the same. `Ah` is turned into energy at 51.2 V, or at the battery's `capacity_voltage`. A battery with no reading shows `–` in the list and is left out of the average.

## Daily charts

Enable `daily_charts: true` (or **Daily charts** in the top-right `⚙` menu) to show 5-minute Home Assistant recorder history beside the house on wide panels and below it on narrow cards. Tap a row to expand, hold and drag to scrub all rows together, use arrows or swipe to change day (swipe left on Solar for tomorrow's forecast), or tap the date for a calendar. Home Assistant keeps 10 days of history unless `purge_keep_days` is higher. Extra packs (`battery3`, `battery4`, etc.) work here in YAML; only batteries 1 and 2 appear on the house.

A dashed line carries each battery's charge on from now to the end of the day. It sets off at the battery's power of the last 30 seconds and within an hour or so turns into what the battery usually does at that time, by its last 7 days. Charging in the cheap hours of your [`prices`](#energy-prices) goes on until they are over or the battery is full. What the inverter takes for itself is learned from today's and yesterday's history, best with the battery's `capacity` set. Hold a chart and drag past now to read the forecast.

### Energy prices

`prices` draws the import rate (neutral), what a kWh from the grid costs you, and the export rate (green), what one sent to it earns you, as two dashed lines over the grid's row. Tap the row to enlarge it, then hold it to read both prices for that hour, up to the end of the day. It needs `daily_charts: true`, and those need the 3D house.

```yaml
prices:
  source: spot            # where the prices come from
  zone: PL
  buy_multiplier: 1.23    # you pay: price × multiplier + offset (VAT, network fees, margin)
  buy_offset: 0.45
  sell_offset: -0.02      # you get: the same formula for what you sell
```

In the options, `buy` is what you import from the grid and `sell` what you export to it. Each has a type: `dynamic` (follows a price source, as above), `fixed`, `tou` (time-of-use: by the hour) or `off` (no line). Without a dynamic one, no `source` is needed:

```yaml
prices:
  currency: PLN
  buy: tou
  buy_fixed: 0.65         # at any other time
  buy_times:              # the first line that fits an hour sets its price
    - { days: workdays, start: "15:00", end: "21:00", price: 1.20 }
    - { days: workdays, start: "06:00", end: "13:00", price: 1.05 }
  sell: fixed
  sell_fixed: 0.30
```

A season, or a new price from a date on, is a period with a type of its own. Here the import rate is time-of-use in January and February and dynamic for the rest of the year, and the export rate goes up on 1 January:

```yaml
prices:
  source: spot
  zone: PL
  buy: dynamic
  buy_multiplier: 1.23
  buy_offset: 0.45
  buy_periods:
    - months: 1-2
      type: tou
      price: 0.65         # at any other time
      times:
        - { start: "15:00", end: "21:00", price: 1.20 }
  sell: fixed
  sell_fixed: 0.30
  sell_periods:
    - { since: 2027-01-01, type: fixed, price: 0.35 }
```

A fee that goes by the hour, such as a network tariff, is added to a dynamic price with `buy_fees`: the same list, with `fee` instead of `price`. If the export rate is dynamic too but follows another market, give it a source of its own with `sell_from`:

```yaml
prices:
  source: tibber
  key: your-token
  buy_offset: 0.10        # the fee at any other time
  buy_fees:
    - { start: "17:00", end: "21:00", fee: 0.35 }
  sell_from:
    source: spot
    zone: DK1
```

| `source` | Where | Needs |
| --- | --- | --- |
| `spot` | Day-ahead market in every EU country except Cyprus and Malta, plus Norway, Switzerland and Serbia. Ireland only the day after. | `zone`: `AT`, `BE`, `BG`, `CH`, `CZ`, `DE_LU` (Germany, Luxembourg), `DK1`, `DK2`, `EE`, `ES`, `FI`, `FR`, `GR`, `HR`, `HU`, `IE_SEM`, `IT-NORTH`, `IT-CENTRE_NORTH`, `IT-CENTRE_SOUTH`, `IT-SOUTH`, `IT-CALABRIA`, `IT-SICILY`, `IT-SARDINIA`, `LT`, `LV`, `NL`, `NO1`-`NO5`, `PL`, `PT`, `RO`, `RS`, `SE1`-`SE4`, `SI`, `SK` |
| `entity` | Any price sensor in Home Assistant, such as Nord Pool, ENTSO-E, EPEX Spot, Tibber, EnergyZero or Amber: the prices it lists, else its recorder history | `entity`, and `sell_entity` if the export rate has a sensor of its own |
| `octopus` | UK: Octopus Agile, with Agile Outgoing for export | `region`: your area's letter, `A`-`P`; optional `product`, `sell_product` codes |
| `edf_uk` | UK: EDF FreePhase Dynamic | `region`; optional `product` |
| `eon_next` | UK: E.ON Next | `region`, `product` |
| `elexon` | UK: wholesale price, as it happens | |
| `pse` | Poland: RCE, the price paid for solar export | |
| `ree` | Spain: PVPC, and the market price for export | |
| `tempo` | France: EDF Tempo | |
| `tibber` | Tibber customers | `key`: your token |
| `comed` | USA: ComEd hourly pricing (Illinois), as it happens | |
| `pge_us` | USA: PG&E hourly flex pricing (California) | optional `product` (rate), `location` (circuit) |
| `gridstatus` | USA: day-ahead market of the seven grid operators | `key` from [Grid Status](https://www.gridstatus.io), `grid`: `caiso`, `ercot`, `isone`, `miso`, `nyiso`, `pjm`, `spp`; optional `location` |
| `url` | Your own API | `url`, `unit` such as `EUR/MWh`; optional `key` |

| Option | Notes |
| --- | --- |
| `buy_multiplier`, `buy_offset`, `sell_multiplier`, `sell_offset` | Price × multiplier + offset. Offsets are in the currency's main unit per kWh: `0.05` is 5 cents or 5p. |
| `buy_fixed`, `sell_fixed` | The `fixed` price, such as a fixed export rate. With `tou`: the price at any other time. |
| `buy_times`, `sell_times` | For `tou`: a list of `price` with `start` and `end` (`"22:00"` to `"06:00"` is overnight) and `days` (`all`, `workdays` for Monday to Friday, `weekend`). Hours are the device's. Public holidays count as the weekday they fall on. |
| `buy_fees`, `sell_fees` | For `dynamic`: a list of `fee` with `start`, `end` and `days` as above. The offset is the fee at any other time. |
| `buy_periods`, `sell_periods` | A list of periods, each with `months` (`10-3` is October to March), a date it starts on (`since`) or both, and a `type` with `price`, `times`, or `multiplier`, `offset`, `fees` and `zero_floor`. A dynamic one uses the same source, and what it leaves out of the formula is as at any other time. The last to start of those that fit a day counts. |
| `sell_from` | A `source` only for the export rate, with the options that go with it (`zone`, `entity`, `key`, `resolution`...). Without it: the same source. |
| `sell_zero_floor` | `true` if your contract pays nothing, rather than charging you, when the price is negative (as Polish net-billing usually does). Default `false`. |
| `currency` | A three-letter code. Prices are converted at the European Central Bank's rate of the day. |
| `resolution` | Minutes per price: `60`, `30` or `15`. |

Your own API answers with JSON: a list of `{ "start": "2026-12-25T00:00:00Z", "price": 0.12 }`, or with `buy` and `sell` instead of `price`. `{date}`, `{start}`, `{end}` and `{key}` in its `url` are filled in; without `{key}`, the key is sent as a `Bearer` token. It has to allow requests from web pages (CORS).

A `key` in the card's configuration can be read by anyone who can open the dashboard. To keep it private, use the integration's sensor (`entity`) instead. Parts of the USA without a market of their own (much of the Southeast and the West), Cyprus and Malta have no public hourly price: use a sensor or your own API there.

## Older devices

Change quality per device in the top-right `⚙` menu, or set `effects: medium` or `low` in YAML. Lower levels reduce resolution and cap the frame rate (30 fps on `medium`, 20 fps on `low`); `low` also disables floor reflections, lens flare and tilt parallax. Try `low` first if an older wall tablet reloads the dashboard.

## Develop

No dependencies.

- `node build.mjs` bundles `src/` into `dist/energy-flow-card.js` and `docs/energy-flow-card.js`
- `npm test` builds and runs the tests
- `docs/index.html` is the live demo (served by GitHub Pages)
- `docker compose -f test/ha/docker-compose.yml up -d` runs a local Home Assistant with mock sliders at `http://localhost:8123`

## Credits and licence

Moon map from the [NASA SVS CGI Moon Kit](https://science.nasa.gov/svs/cgi-moon-kit/) (Ernie Wright, LRO/ASU); 2,068 stars to magnitude 5.2 from the [Bright Star Catalogue](https://heasarc.gsfc.nasa.gov/W3Browse/star-catalog/bsc5p.html) (Hoffleit & Warren, NASA HEASARC). European market prices from [Utilitarian Spot](https://spot.utilitarian.io/) (ENTSO-E data, CC BY 4.0) and [Bundesnetzagentur | SMARD.de](https://www.smard.de/en) (CC BY 4.0). MIT licence.

[![Buy me a coffee](https://img.shields.io/badge/Buy%20me%20a%20coffee-635BFF?style=for-the-badge&logo=stripe&logoColor=white)](https://buy.stripe.com/7sY00k9G4f1geDHe5Y8Ra00)

Support development via **Stripe** above.
