from django.utils import timezone
from rest_framework import serializers
from rest_framework_gis.serializers import GeoFeatureModelSerializer, GeometryField

from weather.models import WeatherReading

from .models import Marker, Plot, PlotOperation, Property


RAIN_THRESHOLD_MM = 0.2


def compute_hours_until_rain(plot):
    """Retorna quantas horas faltam até a próxima chuva prevista para um talhão (ou None)."""

    reading = (
        WeatherReading.objects.filter(
            plot=plot,
            timestamp__gte=timezone.now(),
            precipitation_mm__gte=RAIN_THRESHOLD_MM,
        )
        .order_by("timestamp")
        .first()
    )
    if not reading:
        return None
    delta = reading.timestamp - timezone.now()
    return round(delta.total_seconds() / 3600, 1)


class PropertySerializer(serializers.ModelSerializer):
    location = GeometryField(required=False, allow_null=True)
    plot_count = serializers.IntegerField(source="plots.count", read_only=True)
    marker_count = serializers.IntegerField(source="markers.count", read_only=True)
    center = serializers.SerializerMethodField()
    hours_until_rain = serializers.SerializerMethodField()

    class Meta:
        model = Property
        fields = [
            "id",
            "organization",
            "name",
            "state",
            "municipality",
            "location",
            "center",
            "plot_count",
            "marker_count",
            "hours_until_rain",
            "created_at",
        ]
        read_only_fields = ["organization", "created_at"]

    def get_center(self, obj):
        if obj.location:
            return {"lat": obj.location.y, "lon": obj.location.x}

        markers = list(obj.markers.all())
        marker = next((m for m in markers if m.is_primary), None) or next(iter(markers), None)
        if marker:
            return {"lat": marker.location.y, "lon": marker.location.x}

        plot = next(iter(obj.plots.all()), None)
        if plot:
            centroid = plot.geometry.centroid
            return {"lat": centroid.y, "lon": centroid.x}

        return None

    def get_hours_until_rain(self, obj):
        values = [
            value
            for value in (compute_hours_until_rain(plot) for plot in obj.plots.all())
            if value is not None
        ]
        return min(values) if values else None


class PlotSerializer(GeoFeatureModelSerializer):
    property_name = serializers.CharField(source="property.name", read_only=True)
    crop_display = serializers.CharField(source="get_crop_display", read_only=True)
    last_rain_at = serializers.SerializerMethodField()
    last_rain_mm = serializers.SerializerMethodField()
    current_wind_speed_kmh = serializers.SerializerMethodField()
    current_wind_direction_deg = serializers.SerializerMethodField()
    hours_until_rain = serializers.SerializerMethodField()

    class Meta:
        model = Plot
        geo_field = "geometry"
        fields = [
            "id",
            "property",
            "property_name",
            "name",
            "crop",
            "crop_display",
            "area_ha",
            "planted_at",
            "estimated_harvest_at",
            "last_spray_at",
            "last_rain_at",
            "last_rain_mm",
            "current_wind_speed_kmh",
            "current_wind_direction_deg",
            "hours_until_rain",
            "created_at",
        ]
        read_only_fields = ["area_ha", "created_at"]

    def get_last_rain_at(self, obj):
        reading = (
            WeatherReading.objects.filter(plot=obj, precipitation_mm__gt=0, timestamp__lte=timezone.now())
            .order_by("-timestamp")
            .first()
        )
        return reading.timestamp if reading else None

    def get_last_rain_mm(self, obj):
        reading = (
            WeatherReading.objects.filter(plot=obj, precipitation_mm__gt=0, timestamp__lte=timezone.now())
            .order_by("-timestamp")
            .first()
        )
        return reading.precipitation_mm if reading else None

    def get_current_wind_speed_kmh(self, obj):
        reading = (
            WeatherReading.objects.filter(plot=obj, timestamp__gte=timezone.now())
            .order_by("timestamp")
            .first()
        )
        return reading.wind_speed_kmh if reading else None

    def get_current_wind_direction_deg(self, obj):
        reading = (
            WeatherReading.objects.filter(plot=obj, timestamp__gte=timezone.now())
            .order_by("timestamp")
            .first()
        )
        return reading.wind_direction_deg if reading else None

    def get_hours_until_rain(self, obj):
        return compute_hours_until_rain(obj)


class PlotOperationSerializer(serializers.ModelSerializer):
    plot_name = serializers.CharField(source="plot.name", read_only=True)
    property_name = serializers.CharField(source="plot.property.name", read_only=True)
    operation_type_display = serializers.CharField(source="get_operation_type_display", read_only=True)
    created_by_name = serializers.SerializerMethodField()

    class Meta:
        model = PlotOperation
        fields = [
            "id",
            "plot",
            "plot_name",
            "property_name",
            "operation_type",
            "operation_type_display",
            "date",
            "product",
            "dose",
            "cost",
            "notes",
            "created_by",
            "created_by_name",
            "created_at",
        ]
        read_only_fields = ["created_by", "created_at"]

    def get_created_by_name(self, obj):
        if not obj.created_by:
            return None
        return obj.created_by.first_name or obj.created_by.email


class MarkerSerializer(GeoFeatureModelSerializer):
    property_name = serializers.CharField(source="property.name", read_only=True)
    marker_type_display = serializers.CharField(source="get_marker_type_display", read_only=True)

    class Meta:
        model = Marker
        geo_field = "location"
        fields = [
            "id",
            "property",
            "property_name",
            "name",
            "marker_type",
            "marker_type_display",
            "is_primary",
            "created_at",
        ]
        read_only_fields = ["created_at"]
