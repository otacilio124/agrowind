"""Camada de envio de notificações.

Mantém a interface de envio isolada da lógica de avaliação de alertas,
permitindo trocar facilmente o canal de e-mail (SMTP) ou WhatsApp
(Evolution API) sem afetar o restante do código.
"""

import logging

import requests
from django.conf import settings
from django.core.mail import send_mail

logger = logging.getLogger("agrowind.notifications")


class NotificationChannel:
    """Interface base de um canal de notificação."""

    name = "base"

    def send(self, alert_rule, message: str) -> bool:
        raise NotImplementedError


class EmailChannel(NotificationChannel):
    """Canal de e-mail: envia para os usuários da organização do talhão."""

    name = "email"

    def send(self, alert_rule, message: str) -> bool:
        organization = alert_rule.plot.property.organization
        recipients = list(
            organization.users.exclude(email="").values_list("email", flat=True)
        )
        if not recipients:
            logger.warning("Nenhum e-mail configurado para %s", organization.name)
            return False

        try:
            send_mail(
                subject="AgroWind - Alerta",
                message=message,
                from_email=settings.DEFAULT_FROM_EMAIL,
                recipient_list=recipients,
                fail_silently=False,
            )
            return True
        except Exception:
            logger.exception("Falha ao enviar e-mail para %s", recipients)
            return False


class EvolutionWhatsAppChannel(NotificationChannel):
    """Canal de WhatsApp via Evolution API."""

    name = "whatsapp"

    def send(self, alert_rule, message: str) -> bool:
        organization = alert_rule.plot.property.organization
        numbers = list(
            organization.users.exclude(whatsapp_number="").values_list("whatsapp_number", flat=True)
        )
        if not numbers:
            logger.warning("Nenhum número de WhatsApp configurado para %s", organization.name)
            return False

        base_url = settings.EVOLUTION_INTERNAL_URL
        api_key = settings.EVOLUTION_API_KEY
        if not base_url or not api_key:
            logger.info("[WHATSAPP mock -> %s] %s", numbers, message)
            return True

        instance = settings.EVOLUTION_INSTANCE_NAME
        url = f"{base_url.rstrip('/')}/message/sendText/{instance}"
        headers = {"apikey": api_key}

        delivered = False
        for number in numbers:
            try:
                response = requests.post(
                    url,
                    headers=headers,
                    json={"number": number, "text": message},
                    timeout=10,
                )
                response.raise_for_status()
                delivered = True
            except requests.RequestException:
                logger.exception("Falha ao enviar WhatsApp para %s", number)

        return delivered


CHANNELS = {
    "email": EmailChannel(),
    "whatsapp": EvolutionWhatsAppChannel(),
}


def send_notification(alert_rule, message: str) -> bool:
    """Envia a mensagem usando o canal configurado na regra de alerta."""

    channel = CHANNELS.get(alert_rule.channel, CHANNELS["email"])
    return channel.send(alert_rule, message)
