import json
import logging

from django.contrib.gis.geos import GEOSGeometry, Point
from django.core.management.base import BaseCommand
from django.db import transaction

from accounts.models import Organization, User
from farms.models import Marker, Plot, Property
from weather.tasks import fetch_weather_for_plot

logger = logging.getLogger(__name__)

DEMO_ORG_NAME = "Fazenda Demo"
DEMO_USER_EMAIL = "produtor@agrowind.com.br"
DEMO_USER_PASSWORD = "demo1234"

PLOT_1_GEOJSON = {
    "type": "Polygon",
    "coordinates": [[
        [-50.950, -17.800],
        [-50.940, -17.800],
        [-50.940, -17.810],
        [-50.950, -17.810],
        [-50.950, -17.800],
    ]],
}

PLOT_2_GEOJSON = {
    "type": "Polygon",
    "coordinates": [[
        [-50.940, -17.800],
        [-50.928, -17.800],
        [-50.928, -17.812],
        [-50.940, -17.812],
        [-50.940, -17.800],
    ]],
}


class Command(BaseCommand):
    help = "Cria os dados de demonstração do AgroWind (organização, usuário, propriedade e talhões)."

    @transaction.atomic
    def handle(self, *args, **options):
        organization, created = Organization.objects.get_or_create(name=DEMO_ORG_NAME)
        if created:
            self.stdout.write(self.style.SUCCESS(f"Organização '{DEMO_ORG_NAME}' criada."))
        else:
            self.stdout.write(f"Organização '{DEMO_ORG_NAME}' já existe.")

        user, created = User.objects.get_or_create(
            email=DEMO_USER_EMAIL,
            defaults={
                "first_name": "Produtor",
                "last_name": "Demo",
                "organization": organization,
            },
        )
        if created:
            user.set_password(DEMO_USER_PASSWORD)
            user.save()
            self.stdout.write(self.style.SUCCESS(f"Usuário demo '{DEMO_USER_EMAIL}' criado."))
        else:
            self.stdout.write(f"Usuário demo '{DEMO_USER_EMAIL}' já existe.")

        property_obj, created = Property.objects.get_or_create(
            organization=organization,
            name="Fazenda Demo - Sede",
            defaults={
                "state": "GO",
                "municipality": "Rio Verde",
                "location": Point(-50.940, -17.805, srid=4326),
            },
        )
        if created:
            self.stdout.write(self.style.SUCCESS(f"Propriedade '{property_obj.name}' criada."))
        else:
            self.stdout.write(f"Propriedade '{property_obj.name}' já existe.")

        marker, created = Marker.objects.get_or_create(
            property=property_obj,
            name="Sede da fazenda",
            defaults={
                "marker_type": Marker.TYPE_HEADQUARTERS,
                "location": Point(-50.940, -17.805, srid=4326),
                "is_primary": True,
            },
        )
        if created:
            self.stdout.write(self.style.SUCCESS(f"Marcador '{marker.name}' criado."))
        else:
            self.stdout.write(f"Marcador '{marker.name}' já existe.")
            if not marker.is_primary:
                marker.is_primary = True
                marker.save(update_fields=["is_primary"])

        plot_defs = [
            ("Talhão 01", "Soja", PLOT_1_GEOJSON),
            ("Talhão 02", "Milho", PLOT_2_GEOJSON),
        ]

        plots = []
        for name, crop, geojson in plot_defs:
            plot, created = Plot.objects.get_or_create(
                property=property_obj,
                name=name,
                defaults={
                    "crop": crop,
                    "geometry": GEOSGeometry(json.dumps(geojson), srid=4326),
                },
            )
            if created:
                self.stdout.write(
                    self.style.SUCCESS(f"Talhão '{name}' criado ({plot.area_ha} ha).")
                )
            else:
                self.stdout.write(f"Talhão '{name}' já existe ({plot.area_ha} ha).")
            plots.append(plot)

        self.stdout.write("Buscando previsão inicial na Open-Meteo para os talhões demo...")
        for plot in plots:
            try:
                count = fetch_weather_for_plot(plot.id)
                self.stdout.write(self.style.SUCCESS(f"  - {plot.name}: {count} leituras salvas."))
            except Exception as exc:  # noqa: BLE001 - não deve interromper o startup
                self.stdout.write(
                    self.style.WARNING(
                        f"  - {plot.name}: não foi possível buscar a previsão agora ({exc})."
                    )
                )

        self.stdout.write(self.style.SUCCESS("Seed concluído."))
