from django.db import models


class AlertRule(models.Model):
    """Regra de alerta configurada pelo produtor para um talhão."""

    RULE_RAIN_THRESHOLD = "rain_threshold"
    RULE_WIND_HIGH = "wind_high"
    RULE_SPRAY_WINDOW = "spray_window"
    RULE_FROST_RISK = "frost_risk"
    RULE_DISEASE_RISK = "disease_risk"
    RULE_WATER_DEFICIT = "water_deficit"

    RULE_TYPE_CHOICES = [
        (RULE_RAIN_THRESHOLD, "Limite de chuva"),
        (RULE_WIND_HIGH, "Vento forte"),
        (RULE_SPRAY_WINDOW, "Janela de pulverização"),
        (RULE_FROST_RISK, "Risco de geada"),
        (RULE_DISEASE_RISK, "Risco de doenças fúngicas"),
        (RULE_WATER_DEFICIT, "Déficit hídrico (irrigação)"),
    ]

    CHANNEL_EMAIL = "email"
    CHANNEL_WHATSAPP = "whatsapp"

    CHANNEL_CHOICES = [
        (CHANNEL_EMAIL, "E-mail"),
        (CHANNEL_WHATSAPP, "WhatsApp"),
    ]

    plot = models.ForeignKey(
        "farms.Plot",
        verbose_name="Talhão",
        related_name="alert_rules",
        on_delete=models.CASCADE,
    )
    rule_type = models.CharField("Tipo de regra", max_length=20, choices=RULE_TYPE_CHOICES)
    threshold = models.FloatField("Limite", null=True, blank=True)
    start_hour = models.IntegerField("Hora de início", null=True, blank=True)
    enabled = models.BooleanField("Ativo", default=True)
    channel = models.CharField("Canal", max_length=20, choices=CHANNEL_CHOICES, default=CHANNEL_EMAIL)
    created_at = models.DateTimeField("Criado em", auto_now_add=True)

    class Meta:
        verbose_name = "Regra de alerta"
        verbose_name_plural = "Regras de alerta"
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.get_rule_type_display()} - {self.plot.name}"


class Notification(models.Model):
    """Notificação disparada a partir de uma regra de alerta."""

    alert_rule = models.ForeignKey(
        AlertRule,
        verbose_name="Regra de alerta",
        related_name="notifications",
        on_delete=models.CASCADE,
    )
    message = models.TextField("Mensagem")
    sent_at = models.DateTimeField("Enviado em", auto_now_add=True)
    delivered = models.BooleanField("Entregue", default=False)

    class Meta:
        verbose_name = "Notificação"
        verbose_name_plural = "Notificações"
        ordering = ["-sent_at"]

    def __str__(self):
        return f"{self.alert_rule} @ {self.sent_at.isoformat()}"
