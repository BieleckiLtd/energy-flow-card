// The Home Assistant frontend demo's "Home Demo", with the Energy Flow Card on its first view.
// CI copies this folder into home-assistant/frontend as demo/src/configs/energyflow and makes it the default demo.
import type { EntityInput } from "../../../../src/fake_data/entities/types";
import { demoSections } from "../sections";
import type { DemoConfig } from "../types";

const power = (id: string, name: string, watts: number): EntityInput => ({
  entity_id: id,
  state: String(watts),
  attributes: { friendly_name: name, unit_of_measurement: "W", device_class: "power", state_class: "measurement" },
});

const level = (id: string, name: string, percent: number): EntityInput => ({
  entity_id: id,
  state: String(percent),
  attributes: { friendly_name: name, unit_of_measurement: "%", device_class: "battery", state_class: "measurement" },
});

// Starting values; ef-sim.js moves them through the day.
const energyFlowEntities = (): EntityInput[] => [
  power("sensor.ef_solar_power", "Solar power", 3200),
  power("sensor.ef_home_power", "Home power", 1400),
  power("sensor.ef_grid_power", "Grid power", -300),
  power("sensor.ef_battery_1_power", "Garage battery power", -1000),
  power("sensor.ef_battery_2_power", "Basement battery power", -500),
  level("sensor.ef_battery_1_level", "Garage battery", 64),
  level("sensor.ef_battery_2_level", "Basement battery", 48),
  {
    entity_id: "weather.forecast_home",
    state: "partlycloudy",
    attributes: {
      friendly_name: "Forecast Home",
      temperature: 18,
      temperature_unit: "°C",
      humidity: 62,
      pressure: 1014,
      pressure_unit: "hPa",
      wind_speed: 11,
      wind_speed_unit: "km/h",
      wind_bearing: 230,
      visibility_unit: "km",
      precipitation_unit: "mm",
      supported_features: 3,
    },
  },
];

const energyFlowSection = {
  type: "grid",
  column_span: 2,
  cards: [
    { type: "heading", heading: "Energy", icon: "mdi:lightning-bolt" },
    {
      type: "custom:energy-flow-card",
      scene: "3d",
      daily_charts: true,
      grid_options: { columns: "full" },
      weather: "weather.forecast_home",
      temperature: "sensor.outdoor_temperature",
      solar: "sensor.ef_solar_power",
      grid: "sensor.ef_grid_power",
      home: "sensor.ef_home_power",
      battery1: { power: "sensor.ef_battery_1_power", soc: "sensor.ef_battery_1_level", name: "Garage" },
      battery2: { power: "sensor.ef_battery_2_power", soc: "sensor.ef_battery_2_level", name: "Basement" },
    },
  ],
};

export const demoEnergyFlow: DemoConfig = {
  ...demoSections,
  name: "Home Demo",
  theme: { theme: "default", dark: true },
  lovelace: (localize) => {
    const base = demoSections.lovelace(localize);
    const [home, ...rest] = base.views as any[];
    return { ...base, views: [{ ...home, sections: [energyFlowSection, ...(home.sections ?? [])] }, ...rest] };
  },
  entities: (localize) => [...demoSections.entities(localize), ...energyFlowEntities()],
};
