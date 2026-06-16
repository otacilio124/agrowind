from django.contrib import admin

from .models import WeatherReading


@admin.register(WeatherReading)
class WeatherReadingAdmin(admin.ModelAdmin):
    list_display = [
        "id",
        "plot",
        "timestamp",
        "temperature_c",
        "precipitation_mm",
        "precipitation_probability",
        "wind_speed_kmh",
        "source",
    ]
    list_filter = ["source", "plot"]
    date_hierarchy = "timestamp"
