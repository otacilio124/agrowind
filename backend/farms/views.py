from collections import defaultdict

from django.utils import timezone
from rest_framework import permissions, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from accounts.permissions import IsManager, IsOrganizationMember
from weather.services import classify_spray_window, delta_t, get_future_readings

from .models import Marker, Plot, PlotOperation, Property
from .serializers import MarkerSerializer, PlotOperationSerializer, PlotSerializer, PropertySerializer


class PropertyViewSet(viewsets.ModelViewSet):
    serializer_class = PropertySerializer
    permission_classes = [IsOrganizationMember]

    def get_permissions(self):
        if self.action == "destroy":
            return [IsOrganizationMember(), IsManager()]
        return super().get_permissions()

    def get_queryset(self):
        return (
            Property.objects.filter(organization=self.request.user.organization)
            .prefetch_related("plots", "markers")
            .order_by("name")
        )

    def perform_create(self, serializer):
        serializer.save(organization=self.request.user.organization)

    @action(detail=True, methods=["get"])
    def forecast(self, request, pk=None):
        property_obj = self.get_object()
        plot = property_obj.plots.first()

        if not plot:
            return Response(
                {
                    "property": {"id": property_obj.id, "name": property_obj.name},
                    "plot": None,
                    "hourly": [],
                }
            )

        hourly = [
            {
                "timestamp": reading.timestamp,
                "temperature_c": reading.temperature_c,
                "precipitation_mm": reading.precipitation_mm,
                "precipitation_probability": reading.precipitation_probability,
                "weather_code": reading.weather_code,
            }
            for reading in get_future_readings(plot, limit=24)
        ]

        return Response(
            {
                "property": {"id": property_obj.id, "name": property_obj.name},
                "plot": {"id": plot.id, "name": plot.name},
                "hourly": hourly,
            }
        )


class PlotViewSet(viewsets.ModelViewSet):
    serializer_class = PlotSerializer
    permission_classes = [IsOrganizationMember]

    def get_permissions(self):
        if self.action == "destroy":
            return [IsOrganizationMember(), IsManager()]
        return super().get_permissions()

    def get_queryset(self):
        queryset = Plot.objects.filter(
            property__organization=self.request.user.organization
        ).select_related("property").order_by("name")

        property_id = self.request.query_params.get("property")
        if property_id:
            queryset = queryset.filter(property_id=property_id)

        return queryset

    def perform_create(self, serializer):
        plot = serializer.save()
        property_org = plot.property.organization_id
        if property_org != self.request.user.organization_id:
            plot.delete()
            raise permissions.PermissionDenied("Talhão não pertence à sua organização.")

    @action(detail=True, methods=["post"])
    def register_spray(self, request, pk=None):
        plot = self.get_object()
        plot.last_spray_at = timezone.now()
        plot.save(update_fields=["last_spray_at"])
        return Response(self.get_serializer(plot).data)

    @action(detail=True, methods=["get"])
    def forecast(self, request, pk=None):
        plot = self.get_object()

        readings = get_future_readings(plot)

        hourly = []
        for index, reading in enumerate(readings):
            dt_value = None
            spray_window = None
            if reading.temperature_c is not None and reading.relative_humidity is not None:
                dt_value = round(delta_t(reading.temperature_c, reading.relative_humidity), 2)
                next_reading = readings[index + 1] if index + 1 < len(readings) else None
                precip_next = next_reading.precipitation_mm if next_reading else 0
                spray_window = classify_spray_window(
                    dt_value,
                    reading.wind_speed_kmh or 0,
                    precip_next or 0,
                )

            hourly.append(
                {
                    "timestamp": reading.timestamp,
                    "temperature_c": reading.temperature_c,
                    "apparent_temperature_c": reading.apparent_temperature_c,
                    "relative_humidity": reading.relative_humidity,
                    "dew_point_c": reading.dew_point_c,
                    "precipitation_mm": reading.precipitation_mm,
                    "precipitation_probability": reading.precipitation_probability,
                    "cloud_cover": reading.cloud_cover,
                    "wind_speed_kmh": reading.wind_speed_kmh,
                    "wind_gusts_kmh": reading.wind_gusts_kmh,
                    "wind_direction_deg": reading.wind_direction_deg,
                    "weather_code": reading.weather_code,
                    "et0_mm": reading.et0_mm,
                    "soil_moisture_0_1cm": reading.soil_moisture_0_1cm,
                    "uv_index": reading.uv_index,
                    "delta_t": dt_value,
                    "spray_window": spray_window,
                }
            )

        daily_map = defaultdict(list)
        for item in hourly:
            day_key = item["timestamp"].astimezone(timezone.get_current_timezone()).date().isoformat()
            daily_map[day_key].append(item)

        daily = []
        for day, items in sorted(daily_map.items()):
            temps = [i["temperature_c"] for i in items if i["temperature_c"] is not None]
            precs = [i["precipitation_mm"] for i in items if i["precipitation_mm"] is not None]
            probs = [i["precipitation_probability"] for i in items if i["precipitation_probability"] is not None]
            et0s = [i["et0_mm"] for i in items if i["et0_mm"] is not None]
            uvs = [i["uv_index"] for i in items if i["uv_index"] is not None]
            soil_moistures = [i["soil_moisture_0_1cm"] for i in items if i["soil_moisture_0_1cm"] is not None]
            daily.append(
                {
                    "date": day,
                    "temp_min": min(temps) if temps else None,
                    "temp_max": max(temps) if temps else None,
                    "precipitation_sum": round(sum(precs), 1) if precs else 0,
                    "precipitation_probability_max": max(probs) if probs else 0,
                    "et0_sum": round(sum(et0s), 1) if et0s else None,
                    "uv_index_max": max(uvs) if uvs else None,
                    "soil_moisture_0_1cm_avg": round(sum(soil_moistures) / len(soil_moistures), 3)
                    if soil_moistures
                    else None,
                }
            )

        current = hourly[0] if hourly else None

        return Response(
            {
                "plot": {
                    "id": plot.id,
                    "name": plot.name,
                    "crop": plot.crop,
                    "area_ha": str(plot.area_ha),
                },
                "current": current,
                "hourly": hourly,
                "daily": daily,
            }
        )


class PlotOperationViewSet(viewsets.ModelViewSet):
    serializer_class = PlotOperationSerializer
    permission_classes = [IsOrganizationMember]

    def get_queryset(self):
        queryset = (
            PlotOperation.objects.filter(plot__property__organization=self.request.user.organization)
            .select_related("plot", "plot__property", "created_by")
        )

        plot_id = self.request.query_params.get("plot")
        if plot_id:
            queryset = queryset.filter(plot_id=plot_id)

        property_id = self.request.query_params.get("property")
        if property_id:
            queryset = queryset.filter(plot__property_id=property_id)

        operation_type = self.request.query_params.get("operation_type")
        if operation_type:
            queryset = queryset.filter(operation_type=operation_type)

        return queryset

    def perform_create(self, serializer):
        operation = serializer.save(created_by=self.request.user)
        property_org = operation.plot.property.organization_id
        if property_org != self.request.user.organization_id:
            operation.delete()
            raise permissions.PermissionDenied("Talhão não pertence à sua organização.")


class MarkerViewSet(viewsets.ModelViewSet):
    serializer_class = MarkerSerializer
    permission_classes = [IsOrganizationMember]

    def get_permissions(self):
        if self.action == "destroy":
            return [IsOrganizationMember(), IsManager()]
        return super().get_permissions()

    def get_queryset(self):
        queryset = Marker.objects.filter(
            property__organization=self.request.user.organization
        ).select_related("property").order_by("name")

        property_id = self.request.query_params.get("property")
        if property_id:
            queryset = queryset.filter(property_id=property_id)

        return queryset

    def perform_create(self, serializer):
        marker = serializer.save()
        property_org = marker.property.organization_id
        if property_org != self.request.user.organization_id:
            marker.delete()
            raise permissions.PermissionDenied("Marcador não pertence à sua organização.")
