from rest_framework.routers import DefaultRouter

from .views import AlertRuleViewSet, NotificationViewSet

router = DefaultRouter()
router.register("alerts", AlertRuleViewSet, basename="alert")
router.register("notifications", NotificationViewSet, basename="notification")

urlpatterns = router.urls
