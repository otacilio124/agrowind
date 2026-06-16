from django.contrib.auth.models import AbstractUser
from django.db import models

from .managers import UserManager


class Organization(models.Model):
    """Organização (fazenda/empresa) que agrupa usuários e propriedades."""

    WEATHER_FETCH_INTERVAL_MIN_MINUTES = 15
    WEATHER_FETCH_INTERVAL_MAX_MINUTES = 1440

    name = models.CharField("Nome", max_length=255)
    weather_fetch_interval_minutes = models.PositiveIntegerField(
        "Intervalo de atualização do clima (minutos)", default=180
    )
    weather_last_fetched_at = models.DateTimeField("Última atualização do clima", null=True, blank=True)
    created_at = models.DateTimeField("Criado em", auto_now_add=True)

    class Meta:
        verbose_name = "Organização"
        verbose_name_plural = "Organizações"
        ordering = ["name"]

    def __str__(self):
        return self.name


class User(AbstractUser):
    """Usuário do AgroWind, autenticado por e-mail."""

    ROLE_MANAGER = "gestor"
    ROLE_OPERATOR = "operador"

    ROLE_CHOICES = [
        (ROLE_MANAGER, "Gestor"),
        (ROLE_OPERATOR, "Operador de campo"),
    ]

    username = None
    email = models.EmailField("E-mail", unique=True)
    organization = models.ForeignKey(
        Organization,
        verbose_name="Organização",
        related_name="users",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    role = models.CharField("Função", max_length=20, choices=ROLE_CHOICES, default=ROLE_MANAGER)

    whatsapp_number = models.CharField(
        "Número do WhatsApp",
        max_length=20,
        blank=True,
        default="",
        help_text="Formato internacional, somente números (ex: 5511999998888).",
    )

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = []

    objects = UserManager()

    class Meta:
        verbose_name = "Usuário"
        verbose_name_plural = "Usuários"

    def __str__(self):
        return self.email
