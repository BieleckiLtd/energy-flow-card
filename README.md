# Energy Flow Card

An animated house for Home Assistant dashboards. Solar, up to two batteries, the grid and the home, with power
pulses running along the pipes, the sun and moon where they really are for your location, and the weather outside
(clear, cloud, fog, rain, snow, storm). Labels stay readable on any sky.

**[Live demo](https://bieleckiltd.github.io/energy-flow-card/)**: pick a place, date, time and weather, play the
built-in cases, rename parts, change colours, hide a battery, then copy the YAML.

<a href="https://bieleckiltd.github.io/energy-flow-card/"><img src="https://raw.githubusercontent.com/BieleckiLtd/energy-flow-card/main/assets/screenshot.webp" width="486" alt="Energy Flow Card's 3D scene: solar, two batteries, home and grid on a cloudy afternoon"></a>

[![Buy me a coffee](https://img.shields.io/badge/Buy%20me%20a%20coffee-635BFF?style=for-the-badge&logo=stripe&logoColor=white)](https://buy.stripe.com/7sY00k9G4f1geDHe5Y8Ra00)

If you enjoy Energy Flow Card, buying me a coffee helps support its development. The button opens **Stripe** checkout.

## It looks like outside

<img src="https://raw.githubusercontent.com/BieleckiLtd/energy-flow-card/main/assets/weather.webp" width="800" alt="The card in eight kinds of weather: sunny noon, summer sunset, cloudy sunrise, partly cloudy, heavy rain, frosty morning, snowy night with a crescent moon, starry night">

It is not a weather app. The sky, sun, moon, rain, snow and frost just show what it is like outside right now, at
your location.

## Graphs and forecasts

<img src="https://raw.githubusercontent.com/BieleckiLtd/energy-flow-card/main/assets/popups.webp" width="800" alt="Details popups: solar today against the forecast, home use, battery charge, and the weather with expected solar">

Tap a label for its power graph (day, week, month or year). Tap the sky for the weather and how much solar to
expect.

## Install

**HACS**: HACS → ⋮ → *Custom repositories* → add `https://github.com/BieleckiLtd/energy-flow-card` with type
*Dashboard* → download *Energy Flow Card* → reload the browser.

**By hand**: copy `dist/energy-flow-card.js` to `/config/www/`, then Settings → Dashboards → ⋮ → Resources →
add `/local/energy-flow-card.js` as a *JavaScript module*.

## Configure

Add the card from the dashboard editor (it has a visual editor), or in YAML:

```yaml
type: custom:energy-flow-card
weather: weather.forecast_home    # see Weather below
solar: sensor.solar_power              # a plain entity id is fine
grid:
  entity: sensor.grid_power            # + import, − export
home:
  entity: sensor.home_power            # optional: worked out from the others when left out
  extras:                              # optional: loads within home, listed above it
    - { name: Pool, entity: sensor.pool_power }
    - sensor.ac_power                  # name taken from the sensor
battery1:
  power: sensor.battery_power          # + discharging, − charging
  soc: sensor.battery_level
  name: Garage
  color: "#4dbd80"                     # flow colour
  face: "#eeeeee"                      # glass cover colour, any #rrggbb
battery2:
  charge: sensor.battery2_charging     # two always-positive sensors work as well
  discharge: sensor.battery2_discharging
  soc: sensor.battery2_level
# battery2: false                      # only one battery (either can go): its label and the grid's are then centred
# garage: on                           # shutter rolled up (or a cover entity): the car and its wall charger
# car: suv                             # the car in the garage: sedan (default) or suv
# offgrid: binary_sensor.gateway_off_grid  # or yes / no
# lights: light.living_room             # house lights: on, off or an entity; tap the window to toggle
# theme: light                        # auto (follows Home Assistant), light or dark, or an input_select / input_boolean entity
# scene: 3d                            # beta: the house in 3D (WebGL 2) instead of the picture
# fill: true                           # with scene: 3d, fill the dashboard (auto in a panel view)
# daily_charts: true                   # daily power and charge history in the 3D scene
# popup: false                         # turn off custom details popups to open Home Assistant's native entity dialog instead
# time_format: "24"                    # auto (default), "12" or "24" for popup charts and forecasts
# ev: sensor.ev_charger_power          # the car's power, + charging, − giving power out
# solar:
#   entity: sensor.solar_power
#   arrays:                            # optional: PVWatts solar forecast (with Open-Meteo)
#     - { name: Roof SW, size: 2.05, tilt: 4/12, azimuth: 225, dc_ac: 1.2, losses: 14 }
```

| Option | For | Meaning |
| --- | --- | --- |
| `entity` | solar, grid, home | Power sensor (W, kW or MW) |
| `import` / `export` | grid | Two positive sensors instead of one signed one |
| `voltage` | grid | Optional utility-side AC voltage sensor in volts. While off-grid, a reading of 0 V turns the grid cross red. A positive or missing reading leaves it amber. |
| `offgrid` | card | Choose Yes or No in the visual editor, or supply a binary sensor or input boolean. Yes or an active sensor draws the open grid connection and stops grid flow. No (default) restores the normal meter and animation. |
| `power`, `soc` | battery1, battery2 | Signed power sensor and charge (%) |
| `discharge` / `charge` | battery1, battery2 | Two positive sensors instead of one signed one |
| `invert` | grid, batteries, ev, extras | Flip the sign if your sensor counts the other way |
| `name` | any part | Label in the picture |
| `color` | solar, grid, batteries, ev | Flow colour, `#rrggbb` |
| `face` (or `glass`) | batteries | Colour of the glass cover, any `#rrggbb` |
| `show` | solar, battery1, battery2 | The batteries are on by default; `show: false` (or `battery1: false`, `battery2: false`) takes one out, and the other's label and the grid's then centre on their leaders. Battery 2 shows only alongside battery 1. Without battery 1 the grid's label moves left into the room, and solar's does without an EV label. Solar shows once it has a sensor |
| `weather` | card | A `weather.*` entity; without one the sky is clear |
| `extras` | home | Loads within the home reading (pool, A/C...), each a power sensor or `{ name, entity, invert }`. Listed above the home label; a load under 0.05 kW folds away, and more than five scroll |
| `garage` | card | `on` (or `open`, `1`) rolls the garage shutter up: a car parked nose in, plugged into an EV charger on the side wall; `off` (`0`, the default) keeps it shut. Or a `cover`, `switch` or `light` entity: the shutter follows it, and a tap on the shutter toggles it. Without an entity a tap opens or shuts it in the picture alone |
| `car` | card | The car parked in the garage: `sedan` (a saloon, the default) or `suv` (in the 3D scene, a modern electric SUV) |
| `car_color` | card | The car's paint in the 3D scene, as `#rrggbb` (a slate blue unless set). The picture's cars are photographs and keep their own |
| `car_finish` | card | That paint's finish: `gloss` (the default) or `satin`, soft and without sharp reflections |
| `lights` | card | The house lights: `on` (default) or `off` (the room behind the window goes dark), or a `light` or `switch` entity that a tap on the window toggles. |
| `ev` | card | The car's power sensor (or `{ entity, soc, name, color, invert }`, `soc` its charge in %): + charging, − the car giving power out (vehicle-to-home or -grid). The EV label shows its power (0 kW when idle) and charge, ▲ charging and ▼ giving out, pointing at the garage door, or with the garage on at the car, with pulses on the charger's cable coloured by what feeds the car (`color` when it gives power out). Without a home sensor, home is worked out with the car's power set aside |
| `temperature` | card | Optional outdoor temperature sensor; without one the weather entity's temperature is used |
| `latitude`, `longitude` | card | Sky location, if not Home Assistant's own |
| `title` | card | Optional heading |
| `effects` | card | Level of detail: `auto` (default), `high`, `medium` or `low`. With `auto`, where the animation stays choppy the card asks which level to use and keeps the answer on that device |
| `theme` | card | `auto` (default) follows Home Assistant's light or dark mode; `light` or `dark` keeps one; or an `input_select` / `select` (options `light`, `dark`, `auto`) or `input_boolean` (on = dark) entity, to switch from the dashboard. Light mode has a pale sky and ground, light walls under a grey roof and dark labels; colours you set yourself are kept |
| `scene` | card | Beta. `2d` (default) draws the picture; `3d` draws the house in 3D with WebGL 2: the Sun and Moon arc over the roofs and glint on the panels, the stars turn and twinkle on a clear night, and the clouds, rain and snow are the scene's own, with the card's snow crystals, frost and raindrops on the glass over it. Each device can also switch it in the card's ⚙ menu (**3D scene**), which outranks this. Without WebGL 2 the picture is drawn |
| `fill` | card | With `scene: 3d`, the card fills the dashboard down to the foot of the window: the house at the left, cut through beside the garage, and empty sky and ground to the right. `auto` (default) does this in a panel view; `true` or `false` always or never. Below about square it stays an ordinary card |
| `popup` | card | `true` (default) opens the card's built-in details popups (interactive Day/Week/Month/Year trend charts, power breakdown, and weather/solar forecasts) when you tap a label or the sky. Set `popup: false` to open Home Assistant's native `more-info` dialog instead |
| `time_format` | card | Clock style for popup charts and weather forecasts: `auto` (default, follows Home Assistant / device locale, with AM/PM in the UK), `"24"` or `"12"` |
| `arrays` | solar | Optional list of solar arrays (`{ name, size, tilt, azimuth, dc_ac, losses }`) for hourly and daily expected solar generation via Open-Meteo and the PVWatts model. `tilt` accepts degrees (`0–90`) or a roof pitch such as `4/12`; `azimuth` is compass degrees (`180` south, `225` SW, `270` west); `dc_ac` defaults to `1.2` and `losses` to `14` %. Optional `solar.latitude` / `solar.longitude` override the card's coordinates |
| `time` | card | For trying the picture: an `input_datetime` (date and time) or timestamp sensor that the sun, moon and clock follow instead of now |
| `look` | card | `glass`, `roof`, `wall`, `window`, `background` colours |

Tap a label to open its details popup (or Home Assistant's entity dialog when `popup: false`), or tap the sky for the weather and solar forecast. Inside any popup, tap the info button in the top-right corner to open the underlying entity in Home Assistant.

## Older devices

The pulses, the sun's glare, the rain, the snow and the heat shimmer are drawn on the GPU, and the picture is detailed. On an old tablet or phone, set
`effects: low` (or `medium`): the card then draws at a lower resolution and leaves the shimmer out, which takes much
less memory, and draws the pulses 20 (or 30) times a second instead of at the screen's rate; on `low` the clouds stand
still. That spares the battery too. `auto` only steps down by itself once it has seen the animation run choppy for a while. If a dashboard
reloads by itself on such a device, this is the setting to try first.

## Weather

The sky follows any `weather.*` entity. Most Home Assistant installs already have one: the Met.no integration is
added during first-time setup, needs no account or API key, works worldwide and gives `weather.forecast_home`. Look
under Settings → Devices & services → Entities and search for `weather.` to see what you have; the card's editor
picks the first one it finds.

No weather entity yet? Settings → Devices & services → Add integration → *Meteorologisk institutt (Met.no)*, and use
your home location. Any other weather integration (OpenWeatherMap, Pirate Weather, AccuWeather, …) works the same way.

Rain, snow, fog and storms come from the entity's state. The sun and moon are worked out from Home Assistant's
location (or `latitude`/`longitude`), so they need nothing. Under a clear sky the sun glows with a soft halo and a
faint lens flare, warming as it sinks; behind cloud only its disc shows. Dawn and dusk tint the sky and the clouds
in pastels, overcast skies are a cool slate blue and nights a deep navy. Wind (the entity's wind speed, gusts and
direction) slants the rain, drives the snow and races the clouds along; past about 45 km/h snow starts to blow
into a blizzard, in full by about 90 km/h: thick snow driven nearly level in passing sheets, a whiteout that hides
the sun and snow streaming over the ground (on `medium` and `high`). In heavy rain on `high` fine drops bead on the glass, and now and
then a heavy one creeps or drips down, leaving a trail. Snow leaves a little on the panels.

The temperature changes the picture too: above 30 °C hot air shimmers over the sky and roofs, and below 3 °C
frost grows over the roofs, panels, wall feet, ground and window corners, fully grown at −10 °C, and creeps in from
the corners of the picture, as on a cold window, further the colder it gets (on `low`, only from the corners).
It comes from the weather entity, or from a `temperature` sensor if you set one (°F works too).

Rain falls in fine streaks at three depths, leaning with the wind, harder in a storm, and splashes on the panels; snow falls as far, middle and near
flakes, some of them crystals that turn as they fall, swaying and leaning in the gusts. On `low` the rain and the
flakes hold still.

## Daily charts

Enable **Daily charts** in the 3D card's settings or set `daily_charts: true` with `scene: 3d`.
The charts sit beside the house in a wide panel and below it on narrow or non-filling cards.
They use Home Assistant recorder history in five-minute intervals. Grid ↓ means imported energy
and green ↑ means exported energy. EV power is positive when charging and negative when discharging.
Without a Home sensor, the card can work out home consumption from the grid and the other
power sensors. Missing inputs leave a gap in the history.

Tap any row to expand or collapse it. Hold and drag across any chart to inspect the same time
on every row. Swipe right for the day before or swipe left on Solar for tomorrow when a solar
forecast is available. The arrows also change the day, and tapping the day opens a calendar.
Home Assistant keeps ten days of this history unless its recorder's `purge_keep_days` is longer.
A long list scrolls vertically.

Each configured battery has a power row and a smaller row with its charge. In YAML, additional packs
such as `battery3` and `battery4` accept the same sensors and colours as `battery1`.
Only the first two batteries appear in the house model.

## 3D scene (beta)

`scene: 3d`, or **3D scene** in the card's ⚙ menu on one device, draws the house in 3D with WebGL 2 instead of the
picture, with the same labels, taps and popups over it. The Sun and Moon rise at the left, arc over the roofs and set
at the right, and glint on whichever panels lie below them; the Moon shows its phase. On a clear night the stars
of the Bright Star Catalogue stand where they are in your sky, turning steadily through the night and twinkling a
little. The clouds, rain, fog and snow are the scene's own, and the wind leans the rain and drives the snow as it does
in the picture; the card's snow crystals, blizzard, frost and the drops on the glass (in rain and storms, on `medium`
and `high`) lie over it. Each label's leader runs to its part of the house. A mouse over it turns the view a little.
On `low` the pulses, rain and snow still move, at a lower frame rate, and the clouds and stars hold still.
Where the browser cannot draw it (no WebGL 2, or no use of the GPU), the card says so in its place.

The Moon is the [NASA SVS CGI Moon Kit](https://science.nasa.gov/svs/cgi-moon-kit/) colour map (Ernie Wright, LRO
and ASU data), in grey; the stars are the [Bright Star Catalogue](https://heasarc.gsfc.nasa.gov/W3Browse/star-catalog/bsc5p.html)
(Hoffleit and Warren, NASA HEASARC), its 2,068 stars to magnitude 5.2.

## Develop

No dependencies. `node build.mjs` bundles `src/` (renderer, sky maths, card and the picture) into
`dist/energy-flow-card.js` and `docs/energy-flow-card.js`; `npm test` builds and runs the tests. The lab is
`docs/index.html` (GitHub Pages serves `docs/`). `test/ha/` has a throwaway Home Assistant with slider-driven fake
sensors: `docker compose -f test/ha/docker-compose.yml up -d`, then http://localhost:8123.

## Licence

MIT
