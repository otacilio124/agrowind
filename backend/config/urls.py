from django.contrib import admin
from django.urls import include, path

from .views import health_view

urlpatterns = [
    path("api/health/", health_view, name="health"),
    path("admin/", admin.site.urls),
    path("api/auth/", include("accounts.urls")),
    path("api/", include("farms.urls")),
    path("api/", include("weather.urls")),
    path("api/", include("alerts.urls")),
    path("api/", include("reports.urls")),
]
