import logging

from rest_framework import permissions, viewsets

from accounts.permissions import IsManager

from .models import AlertRule, Notification
from .notifications import send_notification
from .serializers import AlertRuleSerializer, NotificationSerializer

logger = logging.getLogger(__name__)


class IsOrganizationMember(permissions.BasePermission):
    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and request.user.organization_id)


class AlertRuleViewSet(viewsets.ModelViewSet):
    serializer_class = AlertRuleSerializer
    permission_classes = [IsOrganizationMember]

    def get_permissions(self):
        if self.action == "destroy":
            return [IsOrganizationMember(), IsManager()]
        return super().get_permissions()

    def get_queryset(self):
        return AlertRule.objects.filter(
            plot__property__organization=self.request.user.organization
        ).select_related("plot", "plot__property")

    def perform_create(self, serializer):
        alert_rule = serializer.save()

        channel_label = dict(AlertRule.CHANNEL_CHOICES).get(alert_rule.channel, alert_rule.channel)
        message = (
            f"Alerta '{alert_rule.get_rule_type_display()}' criado com sucesso para o talhão "
            f"'{alert_rule.plot.name}'. Você receberá notificações por {channel_label} quando "
            f"as condições configuradas forem atendidas."
        )

        notification = Notification.objects.create(alert_rule=alert_rule, message=message)
        try:
            delivered = send_notification(alert_rule, message)
        except Exception:
            logger.exception("Falha ao enviar notificação de teste para o alerta %s", alert_rule.id)
            delivered = False

        if delivered:
            notification.delivered = True
            notification.save(update_fields=["delivered"])


class NotificationViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = NotificationSerializer
    permission_classes = [IsOrganizationMember]

    def get_queryset(self):
        return Notification.objects.filter(
            alert_rule__plot__property__organization=self.request.user.organization
        ).select_related("alert_rule", "alert_rule__plot")
