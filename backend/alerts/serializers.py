from rest_framework import serializers

from .models import AlertRule, Notification


class AlertRuleSerializer(serializers.ModelSerializer):
    plot_name = serializers.CharField(source="plot.name", read_only=True)
    rule_type_display = serializers.CharField(source="get_rule_type_display", read_only=True)

    class Meta:
        model = AlertRule
        fields = [
            "id",
            "plot",
            "plot_name",
            "rule_type",
            "rule_type_display",
            "threshold",
            "start_hour",
            "enabled",
            "channel",
            "created_at",
        ]
        read_only_fields = ["created_at"]

    def validate(self, attrs):
        rule_type = attrs.get("rule_type", getattr(self.instance, "rule_type", None))

        if rule_type == AlertRule.RULE_RAIN_THRESHOLD:
            threshold = attrs.get("threshold", getattr(self.instance, "threshold", None))
            if threshold is None:
                raise serializers.ValidationError(
                    {"threshold": "Informe o limite de chuva (mm) para este tipo de alerta."}
                )

        start_hour = attrs.get("start_hour", getattr(self.instance, "start_hour", None))
        if start_hour is not None and not (0 <= start_hour <= 23):
            raise serializers.ValidationError({"start_hour": "A hora deve estar entre 0 e 23."})

        return attrs


class NotificationSerializer(serializers.ModelSerializer):
    plot_name = serializers.CharField(source="alert_rule.plot.name", read_only=True)
    rule_type = serializers.CharField(source="alert_rule.rule_type", read_only=True)

    class Meta:
        model = Notification
        fields = ["id", "alert_rule", "plot_name", "rule_type", "message", "sent_at", "delivered"]
