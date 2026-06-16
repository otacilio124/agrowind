from rest_framework import permissions

from .models import User


class IsOrganizationMember(permissions.BasePermission):
    """Garante que o usuário pertença a uma organização."""

    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and request.user.organization_id)


class IsManager(permissions.BasePermission):
    """Restringe a ação a usuários com função de gestor (ou superusuário)."""

    def has_permission(self, request, view):
        user = request.user
        return bool(
            user
            and user.is_authenticated
            and (user.role == User.ROLE_MANAGER or user.is_superuser)
        )
