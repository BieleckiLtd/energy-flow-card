# Energy Flow Card

Animated 3D house card for Home Assistant showing solar, batteries, grid, home and EV power flows under your local sky and weather.

**[Live demo](https://bieleckiltd.github.io/energy-flow-card/)**: test locations, dates, weather and presets, then copy the YAML.

<a href="https://bieleckiltd.github.io/energy-flow-card/"><img src="https://raw.githubusercontent.com/BieleckiLtd/energy-flow-card/main/assets/screenshot.webp" width="800" alt="Energy Flow Card on a tablet: the 3D house at the left with solar running the home and charging two batteries, the daily charts at the right"></a>

## Weather and popups

<img src="https://raw.githubusercontent.com/BieleckiLtd/energy-flow-card/main/assets/weather.webp" width="800" alt="Eight skies over the 3D house, each with its day in charts: sunny noon, summer sunset, partly cloudy, foggy morning, heavy rain, frosty midday, snowy evening and moonlit night">

The sun, moon phases and starfield follow your Home Assistant location, with pointer and device-tilt parallax. Add any `weather.*` entity for clouds, fog, rain, snow, storms, wind and frost (below 3 °C, full at -10 °C). Most installs already have `weather.forecast_home` from Met.no (no API key); otherwise add *Met.no* under Settings → Devices & services.

<img src="https://raw.githubusercontent.com/BieleckiLtd/energy-flow-card/main/assets/popups.webp" width="800" alt="Details popups over the 3D house and charts: solar today vs forecast, home use, battery power and charge, and weather with expected solar">

Tap a label for Day, Week, Month or Year charts, or tap the sky for weather and expected solar. Tap `...` in the top-right corner of a popup to open Home Assistant's entity dialog.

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
# ev: sensor.ev_charger_power          # + charging, - discharging (V2H/V2G)
# garage: on                           # open shutter, or a cover/switch/light entity
# daily_charts: true                   # 5-minute daily history charts
```

### Options

| Option | For | Notes |
| --- | --- | --- |
| `entity` | solar, grid, home | Power sensor (`W`, `kW`, `MW`). |
| `import`, `export` | grid | Two positive sensors instead of one signed sensor. |
| `voltage` | grid | Utility AC voltage (`V`, `mV`, `kV`). While off-grid, `0 V` shows *Grid outage*. |
| `offgrid` | card | `yes`/`no` (default `no`), `binary_sensor` or `input_boolean`. Stops grid flow and draws an open connection. |
| `power`, `soc` | battery1, battery2 | Signed power sensor and charge (`%`). |
| `discharge`, `charge` | battery1, battery2 | Two positive sensors instead of one signed sensor. |
| `invert` | grid, batteries, ev, extras | Flip the sign if your sensor counts the other way. |
| `name`, `color` | parts | Custom label text and flow colour (`#rrggbb`). |
| `face` (`glass`), `body` | batteries | Glass cover and casing colours (`#rrggbb`). |
| `show` | solar, battery1, battery2 | Hide `battery2` (`battery2: false`) or `solar` (`solar: false`). Solar shows once it has a sensor or `arrays`. |
| `extras` | home | Sub-loads (`sensor.*` or `{ name, entity, invert }`) above Home. Loads under `0.05 kW` hide; more than five scroll. |
| `ev` | card | Power sensor or `{ entity, soc, name, color, invert }`. Shows `▲` charging, `▼` discharging. Excluded when Home is calculated. |
| `garage`, `lights` | card | `garage`: `on`/`off` (default `off`) or `cover`/`switch`/`light`. `lights`: `on` (default), `off`, or `light`/`switch`. Tap shutter or window to toggle. |
| `car`, `car_color`, `car_finish` | card | `sedan` (default) or `suv`, paint colour (`#rrggbb`), and finish (`gloss` default, or `satin`). |
| `weather`, `temperature` | card | `weather.*` entity (clear sky if omitted) and optional outdoor temperature sensor (`°C` or `°F`). |
| `latitude`, `longitude` | card | Override Home Assistant's coordinates. |
| `arrays` | solar | `{ name, size, tilt, azimuth, dc_ac, losses }` for Open-Meteo + PVWatts forecasts. `tilt`: `0-90` degrees or roof pitch (`4/12`); `azimuth`: compass degrees (`180` south); defaults `dc_ac: 1.2`, `losses: 14`. Optional `solar.latitude` / `solar.longitude`. |
| `fill`, `daily_charts` | card | `fill` fills viewport height (`auto` in panel views, `true`, `false`). `daily_charts: true` adds 5-minute history (also in the `⚙` menu). |
| `effects`, `theme` | card | `effects`: `auto` (prompts if choppy), `high`, `medium`, `low`, or `input_select`/`select`. `theme`: `auto`, `light`, `dark`, or `input_select`/`select`/`input_boolean` (`on` = dark). |
| `popup`, `time_format` | card | `popup: false` opens Home Assistant's entity dialog. `time_format`: `auto` (HA/device locale, 12-hour in the UK), `"24"` or `"12"`. |
| `title`, `time` | card | Optional heading, and an `input_datetime`/timestamp entity to preview another date/time. |

## Daily charts

Enable `daily_charts: true` (or **Daily charts** in the top-right `⚙` menu) to show 5-minute Home Assistant recorder history beside the house on wide panels and below it on narrow cards. Tap a row to expand, hold and drag to scrub all rows together, use arrows or swipe to change day (swipe left on Solar for tomorrow's forecast), or tap the date for a calendar. Home Assistant keeps 10 days of history unless `purge_keep_days` is higher. Extra packs (`battery3`, `battery4`, etc.) work here in YAML; only batteries 1 and 2 appear on the house.

## Older devices

Change quality per device in the top-right `⚙` menu, or set `effects: medium` or `low` in YAML. Lower levels reduce resolution and cap the frame rate (30 fps on `medium`, 20 fps on `low`); `low` also disables floor reflections, lens flare and tilt parallax. Try `low` first if an older wall tablet reloads the dashboard.

## Develop

No dependencies.

- `node build.mjs` bundles `src/` into `dist/energy-flow-card.js` and `docs/energy-flow-card.js`
- `npm test` builds and runs the tests
- `docs/index.html` is the live demo (served by GitHub Pages)
- `docker compose -f test/ha/docker-compose.yml up -d` runs a local Home Assistant with mock sliders at `http://localhost:8123`

## Credits and licence

Moon map from the [NASA SVS CGI Moon Kit](https://science.nasa.gov/svs/cgi-moon-kit/) (Ernie Wright, LRO/ASU); 2,068 stars to magnitude 5.2 from the [Bright Star Catalogue](https://heasarc.gsfc.nasa.gov/W3Browse/star-catalog/bsc5p.html) (Hoffleit & Warren, NASA HEASARC). MIT licence.

[![Buy me a coffee](https://img.shields.io/badge/Buy%20me%20a%20coffee-635BFF?style=for-the-badge&logo=stripe&logoColor=white)](https://buy.stripe.com/7sY00k9G4f1geDHe5Y8Ra00)

Support development via **Stripe** above.
