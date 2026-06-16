from rest_framework.routers import DefaultRouter

from .views import MarkerViewSet, PlotOperationViewSet, PlotViewSet, PropertyViewSet

router = DefaultRouter()
router.register("properties", PropertyViewSet, basename="property")
router.register("plots", PlotViewSet, basename="plot")
router.register("markers", MarkerViewSet, basename="marker")
router.register("plot-operations", PlotOperationViewSet, basename="plot-operation")

urlpatterns = router.urls
