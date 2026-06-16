"""Integração com a Open-Meteo e cálculos agronômicos (Delta-T / janela de pulverização)."""

import math
from datetime import datetime
from zoneinfo import ZoneInfo

import requests
from django.conf import settings
from django.utils import timezone

HOURLY_VARIABLES = [
    "temperature_2m",
    "apparent_temperature",
    "relative_humidity_2m",
    "dew_point_2m",
    "precipitation",
    "precipitation_probability",
    "cloud_cover",
    "wind_speed_10m",
    "wind_gusts_10m",
    "wind_direction_10m",
    "weather_code",
    "et0_fao_evapotranspiration",
    "soil_moisture_0_to_1cm",
    "uv_index",
]

SAO_PAULO_TZ = ZoneInfo("America/Sao_Paulo")


def fetch_open_meteo_forecast(lat: float, lon: float) -> dict:
    """Busca a previsão horária (16 dias) da Open-Meteo para uma coordenada."""

    url = f"{settings.OPENMETEO_BASE_URL.rstrip('/')}/forecast"
    params = {
        "latitude": round(lat, 5),
        "longitude": round(lon, 5),
        "hourly": ",".join(HOURLY_VARIABLES),
        "forecast_days": 16,
        "timezone": "America/Sao_Paulo",
    }
    if settings.OPENMETEO_API_KEY:
        params["apikey"] = settings.OPENMETEO_API_KEY

    response = requests.get(url, params=params, timeout=30)
    response.raise_for_status()
    return response.json()


def parse_hourly_readings(data: dict):
    """Transforma o JSON da Open-Meteo em uma lista de dicionários por hora."""

    hourly = data.get("hourly", {})
    times = hourly.get("time", [])

    readings = []
    for index, time_str in enumerate(times):
        naive = datetime.strptime(time_str, "%Y-%m-%dT%H:%M")
        timestamp = naive.replace(tzinfo=SAO_PAULO_TZ)

        def value(key):
            values = hourly.get(key, [])
            return values[index] if index < len(values) else None

        readings.append(
            {
                "timestamp": timestamp,
                "temperature_c": value("temperature_2m"),
                "apparent_temperature_c": value("apparent_temperature"),
                "relative_humidity": value("relative_humidity_2m"),
                "dew_point_c": value("dew_point_2m"),
                "precipitation_mm": value("precipitation"),
                "precipitation_probability": value("precipitation_probability"),
                "cloud_cover": value("cloud_cover"),
                "wind_speed_kmh": value("wind_speed_10m"),
                "wind_gusts_kmh": value("wind_gusts_10m"),
                "wind_direction_deg": value("wind_direction_10m"),
                "weather_code": value("weather_code"),
                "et0_mm": value("et0_fao_evapotranspiration"),
                "soil_moisture_0_1cm": value("soil_moisture_0_to_1cm"),
                "uv_index": value("uv_index"),
            }
        )
    return readings


def delta_t(temp_c: float, rh_percent: float) -> float:
    """Calcula o Delta-T (diferença entre temperatura de bulbo seco e úmido).

    Aproximação de bulbo úmido segundo Stull (2011).
    """

    rh = max(min(rh_percent, 100.0), 0.0001)
    t = temp_c

    tw = (
        t * math.atan(0.151977 * (rh + 8.313659) ** 0.5)
        + math.atan(t + rh)
        - math.atan(rh - 1.676331)
        + 0.00391838 * (rh ** 1.5) * math.atan(0.023101 * rh)
        - 4.686035
    )
    return t - tw


def classify_spray_window(delta_t_value: float, wind_speed_kmh: float, precip_next_hour_mm: float = 0) -> str:
    """Classifica a janela de pulverização para uma hora.

    Retorna "ideal", "atencao" ou "inadequado".
    """

    wind = wind_speed_kmh or 0
    precip_next = precip_next_hour_mm or 0

    if delta_t_value > 10 or delta_t_value < 2 or wind > 15 or wind < 1 or precip_next > 0:
        return "inadequado"

    if 2 <= delta_t_value <= 8 and 3 <= wind <= 10:
        return "ideal"

    return "atencao"


def get_future_readings(plot, limit=None):
    """Retorna as leituras futuras (>= agora) de um talhão, ordenadas por horário."""

    from .models import WeatherReading

    queryset = WeatherReading.objects.filter(plot=plot, timestamp__gte=timezone.now()).order_by("timestamp")
    if limit:
        queryset = queryset[:limit]
    return list(queryset)
