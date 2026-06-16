from django.utils import timezone
from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.permissions import IsManager, IsOrganizationMember
from accounts.serializers import OrganizationSerializer

from .tasks import fetch_weather_for_organization

REFRESH_COOLDOWN_SECONDS = 60


class WeatherSettingsView(generics.RetrieveUpdateAPIView):
    """Consulta e atualiza as configurações de clima da organização do usuário logado."""

    serializer_class = OrganizationSerializer
    permission_classes = [IsOrganizationMember]

    def get_object(self):
        return self.request.user.organization

    def get_permissions(self):
        if self.request.method in ("PUT", "PATCH"):
            return [permissions.IsAuthenticated(), IsOrganizationMember(), IsManager()]
        return super().get_permissions()


class WeatherRefreshView(APIView):
    """Dispara imediatamente uma nova busca de clima na Open-Meteo para a organização do usuário."""

    permission_classes = [IsOrganizationMember]

    def post(self, request):
        organization = request.user.organization

        last_fetched = organization.weather_last_fetched_at
        if last_fetched is not None:
            elapsed = (timezone.now() - last_fetched).total_seconds()
            if elapsed < REFRESH_COOLDOWN_SECONDS:
                return Response(
                    {
                        "detail": "Aguarde um momento antes de atualizar novamente.",
                        "retry_after_seconds": int(REFRESH_COOLDOWN_SECONDS - elapsed),
                    },
                    status=status.HTTP_429_TOO_MANY_REQUESTS,
                )

        updated_readings = fetch_weather_for_organization(organization.id)
        organization.refresh_from_db()

        return Response(
            {
                "updated_readings": updated_readings,
                "weather_last_fetched_at": organization.weather_last_fetched_at,
            }
        )
