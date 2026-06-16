const WIND_DIRECTIONS = ["N", "NE", "L", "SE", "S", "SO", "O", "NO"];

export function windDirectionLabel(deg) {
  if (deg === null || deg === undefined) return null;
  const index = Math.round(deg / 45) % 8;
  return WIND_DIRECTIONS[index];
}

export function rainForecastLine(hoursUntilRain) {
  if (hoursUntilRain == null) {
    return "☀️ Sem previsão de chuva nos próximos 16 dias";
  }
  if (hoursUntilRain < 1) {
    return "🌧️ Chuva a qualquer momento";
  }
  const hours = Math.round(hoursUntilRain);
  if (hours < 24) {
    return `🌧️ Chuva prevista em ${hours}h`;
  }
  const days = Math.round(hours / 24);
  return `🌧️ Chuva prevista em ${days} dia${days > 1 ? "s" : ""}`;
}
