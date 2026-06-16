from django.contrib import admin
from django.contrib.gis.admin import GISModelAdmin

from .models import Marker, Plot, PlotOperation, Property


@admin.register(Property)
class PropertyAdmin(GISModelAdmin):
    list_display = ["id", "name", "state", "municipality", "organization", "created_at"]
    list_filter = ["organization", "state"]
    search_fields = ["name", "municipality"]


@admin.register(Plot)
class PlotAdmin(GISModelAdmin):
    list_display = [
        "id",
        "name",
        "property",
        "crop",
        "area_ha",
        "planted_at",
        "estimated_harvest_at",
        "last_spray_at",
        "created_at",
    ]
    list_filter = ["property__organization", "crop"]
    search_fields = ["name"]


@admin.register(Marker)
class MarkerAdmin(GISModelAdmin):
    list_display = ["id", "name", "marker_type", "is_primary", "property", "created_at"]
    list_filter = ["marker_type", "is_primary", "property__organization"]
    search_fields = ["name"]


@admin.register(PlotOperation)
class PlotOperationAdmin(admin.ModelAdmin):
    list_display = ["id", "plot", "operation_type", "date", "product", "cost", "created_by"]
    list_filter = ["operation_type", "plot__property__organization"]
    search_fields = ["plot__name", "product"]
