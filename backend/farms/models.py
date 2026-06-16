from decimal import Decimal

from django.contrib.gis.db import models as gis_models
from django.db import models

# SIRGAS 2000 / Brazil Polyconic - projeção adequada para cálculo de área em todo o Brasil (metros)
AREA_SRID = 5880


CROP_CHOICES = [
    ("soja", "Soja"),
    ("milho", "Milho"),
    ("algodao", "Algodão"),
    ("cafe", "Café"),
    ("cana", "Cana-de-açúcar"),
    ("trigo", "Trigo"),
    ("arroz", "Arroz"),
    ("feijao", "Feijão"),
    ("sorgo", "Sorgo"),
    ("girassol", "Girassol"),
    ("pastagem", "Pastagem"),
    ("outro", "Outro"),
]


BRAZIL_STATE_CHOICES = [
    ("AC", "Acre"), ("AL", "Alagoas"), ("AP", "Amapá"), ("AM", "Amazonas"),
    ("BA", "Bahia"), ("CE", "Ceará"), ("DF", "Distrito Federal"), ("ES", "Espírito Santo"),
    ("GO", "Goiás"), ("MA", "Maranhão"), ("MT", "Mato Grosso"), ("MS", "Mato Grosso do Sul"),
    ("MG", "Minas Gerais"), ("PA", "Pará"), ("PB", "Paraíba"), ("PR", "Paraná"),
    ("PE", "Pernambuco"), ("PI", "Piauí"), ("RJ", "Rio de Janeiro"), ("RN", "Rio Grande do Norte"),
    ("RS", "Rio Grande do Sul"), ("RO", "Rondônia"), ("RR", "Roraima"), ("SC", "Santa Catarina"),
    ("SP", "São Paulo"), ("SE", "Sergipe"), ("TO", "Tocantins"),
]


class Property(models.Model):
    """Propriedade rural (fazenda) pertencente a uma organização."""

    organization = models.ForeignKey(
        "accounts.Organization",
        verbose_name="Organização",
        related_name="properties",
        on_delete=models.CASCADE,
    )
    name = models.CharField("Nome", max_length=255)
    state = models.CharField("UF", max_length=2, choices=BRAZIL_STATE_CHOICES, blank=True)
    municipality = models.CharField("Município", max_length=255)
    location = gis_models.PointField("Localização", srid=4326, null=True, blank=True)
    created_at = models.DateTimeField("Criado em", auto_now_add=True)

    class Meta:
        verbose_name = "Propriedade"
        verbose_name_plural = "Propriedades"
        ordering = ["name"]

    def __str__(self):
        return f"{self.name} ({self.municipality})"


class Marker(models.Model):
    """Marcador de ponto de interesse dentro de uma propriedade (sede, estação, silo etc.)."""

    TYPE_HEADQUARTERS = "sede"
    TYPE_WEATHER_STATION = "estacao"
    TYPE_SILO = "silo"
    TYPE_WELL = "poco"
    TYPE_OTHER = "outro"
    MARKER_TYPE_CHOICES = [
        (TYPE_HEADQUARTERS, "Sede"),
        (TYPE_WEATHER_STATION, "Estação meteorológica"),
        (TYPE_SILO, "Silo / Armazém"),
        (TYPE_WELL, "Poço / Reservatório"),
        (TYPE_OTHER, "Outro"),
    ]

    property = models.ForeignKey(
        Property,
        verbose_name="Propriedade",
        related_name="markers",
        on_delete=models.CASCADE,
    )
    name = models.CharField("Nome", max_length=255)
    marker_type = models.CharField(
        "Tipo", max_length=20, choices=MARKER_TYPE_CHOICES, default=TYPE_OTHER
    )
    location = gis_models.PointField("Localização", srid=4326)
    is_primary = models.BooleanField("Marcador principal", default=False)
    created_at = models.DateTimeField("Criado em", auto_now_add=True)

    class Meta:
        verbose_name = "Marcador"
        verbose_name_plural = "Marcadores"
        ordering = ["name"]

    def __str__(self):
        return f"{self.name} ({self.get_marker_type_display()})"

    def save(self, *args, **kwargs):
        if self.is_primary:
            Marker.objects.filter(property_id=self.property_id, is_primary=True).exclude(pk=self.pk).update(
                is_primary=False
            )
        super().save(*args, **kwargs)


class Plot(models.Model):
    """Talhão: subdivisão de uma propriedade com geometria poligonal."""

    property = models.ForeignKey(
        Property,
        verbose_name="Propriedade",
        related_name="plots",
        on_delete=models.CASCADE,
    )
    name = models.CharField("Nome", max_length=255)
    crop = models.CharField("Cultura", max_length=20, choices=CROP_CHOICES, null=True, blank=True)
    geometry = gis_models.PolygonField("Geometria", srid=4326)
    area_ha = models.DecimalField(
        "Área (ha)", max_digits=10, decimal_places=2, editable=False, default=Decimal("0")
    )
    planted_at = models.DateField("Data de plantio", null=True, blank=True)
    estimated_harvest_at = models.DateField("Estimativa de colheita", null=True, blank=True)
    last_spray_at = models.DateTimeField("Última pulverização", null=True, blank=True)
    created_at = models.DateTimeField("Criado em", auto_now_add=True)

    class Meta:
        verbose_name = "Talhão"
        verbose_name_plural = "Talhões"
        ordering = ["name"]

    def __str__(self):
        return f"{self.name} - {self.property.name}"

    def save(self, *args, **kwargs):
        if self.geometry:
            projected = self.geometry.transform(AREA_SRID, clone=True)
            self.area_ha = Decimal(projected.area / 10000).quantize(Decimal("0.01"))
        super().save(*args, **kwargs)


class PlotOperation(models.Model):
    """Registro de uma operação de campo (plantio, adubação, pulverização, colheita, irrigação etc.)."""

    OP_PLANTING = "plantio"
    OP_FERTILIZATION = "adubacao"
    OP_SPRAY = "pulverizacao"
    OP_HARVEST = "colheita"
    OP_IRRIGATION = "irrigacao"
    OP_OTHER = "outro"

    OPERATION_TYPE_CHOICES = [
        (OP_PLANTING, "Plantio"),
        (OP_FERTILIZATION, "Adubação"),
        (OP_SPRAY, "Pulverização"),
        (OP_HARVEST, "Colheita"),
        (OP_IRRIGATION, "Irrigação"),
        (OP_OTHER, "Outro"),
    ]

    plot = models.ForeignKey(
        Plot,
        verbose_name="Talhão",
        related_name="operations",
        on_delete=models.CASCADE,
    )
    operation_type = models.CharField("Tipo", max_length=20, choices=OPERATION_TYPE_CHOICES)
    date = models.DateField("Data")
    product = models.CharField("Produto/Insumo", max_length=255, blank=True)
    dose = models.CharField("Dose/Quantidade", max_length=100, blank=True)
    cost = models.DecimalField("Custo (R$)", max_digits=12, decimal_places=2, null=True, blank=True)
    notes = models.TextField("Observações", blank=True)
    created_by = models.ForeignKey(
        "accounts.User",
        verbose_name="Registrado por",
        related_name="plot_operations",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    created_at = models.DateTimeField("Criado em", auto_now_add=True)

    class Meta:
        verbose_name = "Operação de campo"
        verbose_name_plural = "Operações de campo"
        ordering = ["-date", "-created_at"]

    def __str__(self):
        return f"{self.get_operation_type_display()} - {self.plot.name} ({self.date})"
