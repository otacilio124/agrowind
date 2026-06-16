import logging
from datetime import timedelta

from celery import shared_task
from django.utils import timezone

from weather.models import WeatherReading
from weather.services import classify_spray_window, delta_t

from .models import AlertRule, Notification
from .notifications import send_notification

logger = logging.getLogger(__name__)

FROST_DEFAULT_THRESHOLD_C = 3.0
DISEASE_DEFAULT_HUMIDITY_THRESHOLD = 80.0
DISEASE_MIN_CONSECUTIVE_HOURS = 4
DISEASE_TEMP_RANGE_C = (15.0, 30.0)
WATER_DEFICIT_DEFAULT_MM = 20.0
WATER_DEFICIT_LOOKBACK_DAYS = 7


def _evaluate_rain_threshold(rule: AlertRule, readings: list[WeatherReading]) -> str | None:
    now_local = timezone.localtime()
    start_hour = rule.start_hour if rule.start_hour is not None else now_local.hour

    relevant = [
        r
        for r in readings
        if timezone.localtime(r.timestamp).date() == now_local.date()
        and timezone.localtime(r.timestamp).hour >= start_hour
    ]
    if not relevant:
        relevant = readings[:24]

    total_precip = sum(r.precipitation_mm or 0 for r in relevant)

    if total_precip >= (rule.threshold or 0):
        return (
            f"Chuva acumulada prevista de {total_precip:.1f} mm a partir das "
            f"{start_hour:02d}h no talhão '{rule.plot.name}' "
            f"(limite configurado: {rule.threshold:.1f} mm)."
        )
    return None


def _evaluate_wind_high(rule: AlertRule, readings: list[WeatherReading]) -> str | None:
    next_24h = readings[:24]
    for reading in next_24h:
        gust = reading.wind_gusts_kmh or 0
        if gust >= (rule.threshold or 0):
            local_time = timezone.localtime(reading.timestamp)
            return (
                f"Vento forte previsto no talhão '{rule.plot.name}': rajada de "
                f"{gust:.0f} km/h às {local_time.strftime('%d/%m %Hh')} "
                f"(limite configurado: {rule.threshold:.0f} km/h)."
            )
    return None


def _evaluate_spray_window(rule: AlertRule, readings: list[WeatherReading]) -> str | None:
    next_24h = readings[:24]
    for index, reading in enumerate(next_24h):
        if reading.temperature_c is None or reading.relative_humidity is None:
            continue

        dt_value = delta_t(reading.temperature_c, reading.relative_humidity)
        next_reading = next_24h[index + 1] if index + 1 < len(next_24h) else None
        precip_next = next_reading.precipitation_mm if next_reading else 0

        classification = classify_spray_window(dt_value, reading.wind_speed_kmh or 0, precip_next or 0)

        if classification == "ideal":
            local_time = timezone.localtime(reading.timestamp)
            return (
                f"Janela ideal para pulverização no talhão '{rule.plot.name}': "
                f"{local_time.strftime('%d/%m às %Hh')} "
                f"(Delta-T {dt_value:.1f}, vento {reading.wind_speed_kmh:.0f} km/h)."
            )
    return None


def _evaluate_frost_risk(rule: AlertRule, readings: list[WeatherReading]) -> str | None:
    threshold = rule.threshold if rule.threshold is not None else FROST_DEFAULT_THRESHOLD_C
    next_48h = readings[:48]

    for reading in next_48h:
        if reading.temperature_c is None:
            continue
        if reading.temperature_c <= threshold:
            local_time = timezone.localtime(reading.timestamp)
            return (
                f"Risco de geada no talhão '{rule.plot.name}': temperatura mínima prevista de "
                f"{reading.temperature_c:.1f}°C em {local_time.strftime('%d/%m às %Hh')} "
                f"(limite configurado: {threshold:.1f}°C)."
            )
    return None


def _evaluate_disease_risk(rule: AlertRule, readings: list[WeatherReading]) -> str | None:
    humidity_threshold = rule.threshold if rule.threshold is not None else DISEASE_DEFAULT_HUMIDITY_THRESHOLD
    temp_min, temp_max = DISEASE_TEMP_RANGE_C
    next_48h = readings[:48]

    consecutive = 0
    for reading in next_48h:
        humidity = reading.relative_humidity
        temp = reading.temperature_c
        favorable = (
            humidity is not None
            and temp is not None
            and humidity >= humidity_threshold
            and temp_min <= temp <= temp_max
        )
        if favorable:
            consecutive += 1
            if consecutive >= DISEASE_MIN_CONSECUTIVE_HOURS:
                local_time = timezone.localtime(reading.timestamp)
                return (
                    f"Risco de doenças fúngicas no talhão '{rule.plot.name}': "
                    f"{consecutive}h consecutivas com umidade ≥ {humidity_threshold:.0f}% e "
                    f"temperatura entre {temp_min:.0f}°C e {temp_max:.0f}°C, até "
                    f"{local_time.strftime('%d/%m %Hh')}. Condições favoráveis ao avanço de fungos."
                )
        else:
            consecutive = 0
    return None


def _evaluate_water_deficit(rule: AlertRule) -> str | None:
    threshold = rule.threshold if rule.threshold is not None else WATER_DEFICIT_DEFAULT_MM
    now = timezone.now()
    lookback_start = now - timedelta(days=WATER_DEFICIT_LOOKBACK_DAYS)

    past_readings = WeatherReading.objects.filter(plot=rule.plot, timestamp__gte=lookback_start, timestamp__lt=now)
    total_et0 = sum(reading.et0_mm or 0 for reading in past_readings)
    total_precip = sum(reading.precipitation_mm or 0 for reading in past_readings)
    deficit = total_et0 - total_precip

    if deficit >= threshold:
        return (
            f"Déficit hídrico no talhão '{rule.plot.name}': ET₀ acumulada de {total_et0:.1f} mm "
            f"contra {total_precip:.1f} mm de chuva nos últimos {WATER_DEFICIT_LOOKBACK_DAYS} dias "
            f"(déficit de {deficit:.1f} mm, limite configurado: {threshold:.1f} mm). "
            f"Considere irrigar o talhão."
        )
    return None


@shared_task
def evaluate_alerts() -> int:
    """Tarefa agendada (a cada hora): avalia as regras de alerta ativas."""

    now = timezone.now()
    notifications_created = 0

    rules = AlertRule.objects.filter(enabled=True).select_related("plot", "plot__property")

    for rule in rules:
        readings = list(
            WeatherReading.objects.filter(plot=rule.plot, timestamp__gte=now).order_by("timestamp")
        )
        if not readings:
            continue

        message = None
        if rule.rule_type == AlertRule.RULE_RAIN_THRESHOLD:
            message = _evaluate_rain_threshold(rule, readings)
        elif rule.rule_type == AlertRule.RULE_WIND_HIGH:
            message = _evaluate_wind_high(rule, readings)
        elif rule.rule_type == AlertRule.RULE_SPRAY_WINDOW:
            message = _evaluate_spray_window(rule, readings)
        elif rule.rule_type == AlertRule.RULE_FROST_RISK:
            message = _evaluate_frost_risk(rule, readings)
        elif rule.rule_type == AlertRule.RULE_DISEASE_RISK:
            message = _evaluate_disease_risk(rule, readings)
        elif rule.rule_type == AlertRule.RULE_WATER_DEFICIT:
            message = _evaluate_water_deficit(rule)

        if message:
            notification = Notification.objects.create(alert_rule=rule, message=message)
            delivered = send_notification(rule, message)
            if delivered:
                notification.delivered = True
                notification.save(update_fields=["delivered"])
            notifications_created += 1

    logger.info("AgroWind: avaliação de alertas concluída. %s notificações criadas.", notifications_created)
    return notifications_created
