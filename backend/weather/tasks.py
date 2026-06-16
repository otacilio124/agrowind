import logging
from datetime import timedelta

from celery import shared_task
from django.utils import timezone

from farms.models import Plot

from .models import WeatherReading
from .services import fetch_open_meteo_forecast, parse_hourly_readings

logger = logging.getLogger(__name__)


@shared_task
def fetch_weather_for_plot(plot_id: int) -> int:
    """Busca e persiste a previsão Open-Meteo para um talhão específico."""

    try:
        plot = Plot.objects.get(pk=plot_id)
    except Plot.DoesNotExist:
        logger.warning("Talhão %s não encontrado para busca de clima.", plot_id)
        return 0

    centroid = plot.geometry.centroid
    lon, lat = centroid.x, centroid.y

    data = fetch_open_meteo_forecast(lat, lon)
    readings = parse_hourly_readings(data)

    saved = 0
    for item in readings:
        WeatherReading.objects.update_or_create(
            plot=plot,
            timestamp=item["timestamp"],
            source="open-meteo",
            defaults={
                "temperature_c": item["temperature_c"],
                "apparent_temperature_c": item["apparent_temperature_c"],
                "relative_humidity": item["relative_humidity"],
                "dew_point_c": item["dew_point_c"],
                "precipitation_mm": item["precipitation_mm"],
                "precipitation_probability": item["precipitation_probability"],
                "cloud_cover": item["cloud_cover"],
                "wind_speed_kmh": item["wind_speed_kmh"],
                "wind_gusts_kmh": item["wind_gusts_kmh"],
                "wind_direction_deg": item["wind_direction_deg"],
                "weather_code": item["weather_code"],
                "et0_mm": item["et0_mm"],
                "soil_moisture_0_1cm": item["soil_moisture_0_1cm"],
                "uv_index": item["uv_index"],
            },
        )
        saved += 1

    logger.info("AgroWind: %s leituras salvas para o talhão '%s'.", saved, plot.name)
    return saved


@shared_task
def fetch_weather_for_organization(organization_id: int) -> int:
    """Busca e persiste o clima de todos os talhões de uma organização."""

    from accounts.models import Organization

    try:
        organization = Organization.objects.get(pk=organization_id)
    except Organization.DoesNotExist:
        logger.warning("Organização %s não encontrada para busca de clima.", organization_id)
        return 0

    plot_ids = Plot.objects.filter(property__organization_id=organization_id).values_list("id", flat=True)

    total = 0
    for plot_id in plot_ids:
        total += fetch_weather_for_plot(plot_id)

    organization.weather_last_fetched_at = timezone.now()
    organization.save(update_fields=["weather_last_fetched_at"])

    logger.info(
        "AgroWind: busca de clima concluída para a organização '%s'. Total de leituras: %s",
        organization.name,
        total,
    )
    return total


@shared_task
def fetch_weather_for_all_plots() -> int:
    """Tarefa agendada: verifica organizações cujo intervalo configurado já passou e busca o clima."""

    from accounts.models import Organization

    now = timezone.now()
    total = 0
    for organization in Organization.objects.all():
        interval = timedelta(minutes=organization.weather_fetch_interval_minutes)
        last_fetched = organization.weather_last_fetched_at
        if last_fetched is not None and now - last_fetched < interval:
            continue
        total += fetch_weather_for_organization(organization.id)

    logger.info("AgroWind: tick de busca de clima concluído. Total de leituras: %s", total)
    return total
