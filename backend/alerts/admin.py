from django.contrib import admin

from .models import AlertRule, Notification


@admin.register(AlertRule)
class AlertRuleAdmin(admin.ModelAdmin):
    list_display = ["id", "plot", "rule_type", "threshold", "start_hour", "enabled", "channel"]
    list_filter = ["rule_type", "enabled", "channel"]


@admin.register(Notification)
class NotificationAdmin(admin.ModelAdmin):
    list_display = ["id", "alert_rule", "sent_at", "delivered"]
    list_filter = ["delivered"]
    date_hierarchy = "sent_at"
