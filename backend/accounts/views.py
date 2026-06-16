from rest_framework import generics, permissions, viewsets
from rest_framework_simplejwt.views import TokenObtainPairView

from .models import User
from .permissions import IsManager, IsOrganizationMember
from .serializers import CustomTokenObtainPairSerializer, RegisterSerializer, TeamMemberSerializer, UserSerializer


class RegisterView(generics.CreateAPIView):
    """Cadastro de novo usuário. Cria também a organização (fazenda) do usuário."""

    queryset = User.objects.all()
    serializer_class = RegisterSerializer
    permission_classes = [permissions.AllowAny]


class CustomTokenObtainPairView(TokenObtainPairView):
    """Login via e-mail/senha retornando tokens JWT + dados do usuário."""

    serializer_class = CustomTokenObtainPairSerializer
    permission_classes = [permissions.AllowAny]


class MeView(generics.RetrieveUpdateAPIView):
    """Retorna e atualiza os dados do usuário autenticado (ex: número de WhatsApp)."""

    serializer_class = UserSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_object(self):
        return self.request.user


class TeamViewSet(viewsets.ModelViewSet):
    """Lista os membros da organização e permite que gestores alterem funções (role)."""

    serializer_class = TeamMemberSerializer
    permission_classes = [IsOrganizationMember]
    http_method_names = ["get", "patch", "head", "options"]

    def get_queryset(self):
        return User.objects.filter(organization=self.request.user.organization).order_by("email")

    def get_permissions(self):
        if self.action == "partial_update":
            return [IsOrganizationMember(), IsManager()]
        return super().get_permissions()
