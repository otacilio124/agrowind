import { weatherCodeInfo } from "../utils/weatherCodes";

function formatHour(timestamp) {
  return new Date(timestamp).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
}

export default function HourlyForecastPanel({ hourly = [] }) {
  if (hourly.length === 0) {
    return (
      <p className="text-sm text-slate-400">
        Ainda não há dados de previsão horária para esta propriedade.
      </p>
    );
  }

  return (
    <div className="flex gap-2 overflow-x-auto pb-1">
      {hourly.map((item) => {
        const { icon: Icon, label, className } = weatherCodeInfo(item.weather_code);
        return (
          <div
            key={item.timestamp}
            title={label}
            className="flex shrink-0 flex-col items-center gap-1 rounded-xl border border-slate-700 bg-slate-900/60 px-3 py-2"
          >
            <span className="text-xs font-semibold text-slate-300">{formatHour(item.timestamp)}</span>
            <Icon size={22} className={className} />
            <span className="text-xs text-slate-300">
              {item.temperature_c != null ? `${Math.round(item.temperature_c)}°C` : "—"}
            </span>
            <span className="text-[10px] text-atmosfera">
              {item.precipitation_probability != null ? `${Math.round(item.precipitation_probability)}%` : "—"}
            </span>
          </div>
        );
      })}
    </div>
  );
}
