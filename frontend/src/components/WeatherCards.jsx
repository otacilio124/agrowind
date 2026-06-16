import { Cloud, CloudRain, Droplets, Sprout, Sun, Thermometer, ThermometerSun, Wind } from "lucide-react";

import { windDirectionLabel } from "../utils/weather";

const CARD_DEFINITIONS = [
  { key: "temperature_c", label: "Temperatura", unit: "°C", accent: "text-safra", icon: Thermometer },
  { key: "apparent_temperature_c", label: "Sensação térmica", unit: "°C", accent: "text-atmosfera", icon: ThermometerSun },
  { key: "relative_humidity", label: "Umidade relativa", unit: "%", accent: "text-atmosfera", icon: Droplets },
  { key: "dew_point_c", label: "Ponto de orvalho", unit: "°C", accent: "text-atmosfera", icon: Droplets },
  {
    key: "wind_speed_kmh",
    label: "Vento",
    unit: "km/h",
    accent: "text-slate-200",
    icon: Wind,
    formatValue: (current) => {
      const speed = formatValue(current.wind_speed_kmh);
      const direction = windDirectionLabel(current.wind_direction_deg);
      return direction ? `${speed} (${direction})` : speed;
    },
  },
  { key: "wind_gusts_kmh", label: "Rajada de vento", unit: "km/h", accent: "text-alerta", icon: Wind },
  { key: "cloud_cover", label: "Cobertura de nuvens", unit: "%", accent: "text-slate-200", icon: Cloud },
  { key: "precipitation_probability", label: "Prob. de chuva", unit: "%", accent: "text-atmosfera", icon: CloudRain },
  { key: "et0_mm", label: "Evapotranspiração (ET₀)", unit: "mm", accent: "text-safra", icon: Sprout },
  {
    key: "soil_moisture_0_1cm",
    label: "Umidade do solo (0-1cm)",
    unit: "%",
    accent: "text-safra",
    icon: Droplets,
    formatValue: (current) =>
      current.soil_moisture_0_1cm != null ? formatValue(current.soil_moisture_0_1cm * 100) : "—",
  },
  { key: "uv_index", label: "Índice UV", unit: "", accent: "text-alerta", icon: Sun },
];

function formatValue(value) {
  if (value === null || value === undefined) return "—";
  return Math.round(value * 10) / 10;
}

export default function WeatherCards({ current }) {
  if (!current) {
    return (
      <p className="text-sm text-slate-400">
        Ainda não há dados de previsão para este talhão. A busca inicial pode levar alguns minutos.
      </p>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {CARD_DEFINITIONS.map((card) => {
        const Icon = card.icon;
        return (
          <div key={card.key} className="card flex items-start gap-3 p-4">
            <div className={`rounded-xl bg-slate-900/5 p-2 dark:bg-slate-800/60 ${card.accent}`}>
              <Icon size={20} />
            </div>
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
                {card.label}
              </p>
              <p className={`mt-1 font-display text-2xl font-bold ${card.accent}`}>
                {card.formatValue ? card.formatValue(current) : formatValue(current[card.key])}
                <span className="ml-1 text-sm font-medium text-slate-500 dark:text-slate-400">{card.unit}</span>
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
