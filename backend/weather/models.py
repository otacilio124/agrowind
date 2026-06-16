from django.db import models


class WeatherReading(models.Model):
    """Leitura horária de clima para um talhão, vinda da fonte Open-Meteo."""

    plot = models.ForeignKey(
        "farms.Plot",
        verbose_name="Talhão",
        related_name="weather_readings",
        on_delete=models.CASCADE,
    )
    timestamp = models.DateTimeField("Data/Hora")
    source = models.CharField("Fonte", max_length=50, default="open-meteo")

    temperature_c = models.FloatField("Temperatura (°C)", null=True, blank=True)
    apparent_temperature_c = models.FloatField("Sensação térmica (°C)", null=True, blank=True)
    relative_humidity = models.FloatField("Umidade relativa (%)", null=True, blank=True)
    dew_point_c = models.FloatField("Ponto de orvalho (°C)", null=True, blank=True)
    precipitation_mm = models.FloatField("Precipitação (mm)", null=True, blank=True)
    precipitation_probability = models.FloatField("Prob. de precipitação (%)", null=True, blank=True)
    cloud_cover = models.FloatField("Cobertura de nuvens (%)", null=True, blank=True)
    wind_speed_kmh = models.FloatField("Vel. do vento (km/h)", null=True, blank=True)
    wind_gusts_kmh = models.FloatField("Rajadas de vento (km/h)", null=True, blank=True)
    wind_direction_deg = models.FloatField("Direção do vento (graus)", null=True, blank=True)
    weather_code = models.IntegerField("Código do tempo (WMO)", null=True, blank=True)
    et0_mm = models.FloatField("Evapotranspiração ET₀ (mm)", null=True, blank=True)
    soil_moisture_0_1cm = models.FloatField("Umidade do solo 0-1cm (m³/m³)", null=True, blank=True)
    uv_index = models.FloatField("Índice UV", null=True, blank=True)

    created_at = models.DateTimeField("Criado em", auto_now_add=True)

    class Meta:
        verbose_name = "Leitura de clima"
        verbose_name_plural = "Leituras de clima"
        unique_together = ("plot", "timestamp", "source")
        ordering = ["timestamp"]
        indexes = [
            models.Index(fields=["plot", "timestamp"]),
        ]

    def __str__(self):
        return f"{self.plot.name} @ {self.timestamp.isoformat()}"
