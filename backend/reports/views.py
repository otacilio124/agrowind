from datetime import datetime, timedelta

from django.db.models import Sum
from django.utils import timezone
from rest_framework import permissions
from rest_framework.response import Response
from rest_framework.views import APIView

from farms.models import Plot
from weather.models import WeatherReading


class IsOrganizationMember(permissions.BasePermission):
    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and request.user.organization_id)


def _parse_date(value, default):
    if not value:
        return default
    try:
        return datetime.strptime(value, "%Y-%m-%d").date()
    except ValueError:
        return default


class RainfallReportView(APIView):
    """Relatório de chuva acumulada por talhão em um período, com ranking."""

    permission_classes = [IsOrganizationMember]

    def get(self, request):
        today = timezone.localdate()
        start_date = _parse_date(request.query_params.get("start"), today - timedelta(days=7))
        end_date = _parse_date(request.query_params.get("end"), today)

        tz = timezone.get_current_timezone()
        start_dt = timezone.make_aware(datetime.combine(start_date, datetime.min.time()), tz)
        end_dt = timezone.make_aware(datetime.combine(end_date + timedelta(days=1), datetime.min.time()), tz)

        plots = Plot.objects.filter(
            property__organization=request.user.organization
        ).select_related("property")

        ranking = []
        for plot in plots:
            total = (
                WeatherReading.objects.filter(
                    plot=plot, timestamp__gte=start_dt, timestamp__lt=end_dt
                ).aggregate(total=Sum("precipitation_mm"))["total"]
                or 0
            )
            ranking.append(
                {
                    "plot_id": plot.id,
                    "plot_name": plot.name,
                    "property_name": plot.property.name,
                    "crop": plot.crop,
                    "area_ha": str(plot.area_ha),
                    "rainfall_mm": round(total, 1),
                }
            )

        ranking.sort(key=lambda item: item["rainfall_mm"], reverse=True)

        return Response(
            {
                "start": start_date.isoformat(),
                "end": end_date.isoformat(),
                "ranking": ranking,
            }
        )
