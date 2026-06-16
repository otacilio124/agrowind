# A previsão por talhão é exposta via /api/plots/{id}/forecast/ (ver farms.urls).
from django.urls import path

from .views import WeatherRefreshView, WeatherSettingsView

urlpatterns = [
    path("weather/settings/", WeatherSettingsView.as_view(), name="weather-settings"),
    path("weather/refresh/", WeatherRefreshView.as_view(), name="weather-refresh"),
]
