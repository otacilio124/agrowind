import { Cloud, CloudDrizzle, CloudFog, CloudLightning, CloudRain, CloudSnow, CloudSun, Sun } from "lucide-react";

// Códigos de tempo da Open-Meteo (padrão WMO).
export function weatherCodeInfo(code) {
  if (code === 0) {
    return { icon: Sun, label: "Céu limpo", className: "text-safra" };
  }
  if (code === 1 || code === 2) {
    return { icon: CloudSun, label: "Poucas nuvens", className: "text-safra" };
  }
  if (code === 3) {
    return { icon: Cloud, label: "Nublado", className: "text-slate-300" };
  }
  if (code === 45 || code === 48) {
    return { icon: CloudFog, label: "Neblina", className: "text-slate-400" };
  }
  if ([51, 53, 55, 56, 57].includes(code)) {
    return { icon: CloudDrizzle, label: "Garoa", className: "text-atmosfera animate-rain-drop" };
  }
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) {
    return { icon: CloudRain, label: "Chuva", className: "text-atmosfera animate-rain-drop" };
  }
  if ([71, 73, 75, 77, 85, 86].includes(code)) {
    return { icon: CloudSnow, label: "Neve", className: "text-sky-200" };
  }
  if ([95, 96, 99].includes(code)) {
    return { icon: CloudLightning, label: "Tempestade", className: "text-alerta animate-storm-flash" };
  }
  return { icon: Cloud, label: "Sem dados", className: "text-slate-500" };
}
