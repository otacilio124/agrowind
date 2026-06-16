from django.urls import path

from .views import RainfallReportView

urlpatterns = [
    path("reports/rainfall/", RainfallReportView.as_view(), name="report-rainfall"),
]
