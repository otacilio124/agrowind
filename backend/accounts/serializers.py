import re

from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

from .models import Organization, User

WHATSAPP_NUMBER_RE = re.compile(r"^\d{10,15}$")


class OrganizationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Organization
        fields = [
            "id",
            "name",
            "created_at",
            "weather_fetch_interval_minutes",
            "weather_last_fetched_at",
        ]
        read_only_fields = ["id", "name", "created_at", "weather_last_fetched_at"]

    def validate_weather_fetch_interval_minutes(self, value):
        if not (
            Organization.WEATHER_FETCH_INTERVAL_MIN_MINUTES
            <= value
            <= Organization.WEATHER_FETCH_INTERVAL_MAX_MINUTES
        ):
            raise serializers.ValidationError(
                "O intervalo deve estar entre "
                f"{Organization.WEATHER_FETCH_INTERVAL_MIN_MINUTES} e "
                f"{Organization.WEATHER_FETCH_INTERVAL_MAX_MINUTES} minutos."
            )
        return value


class UserSerializer(serializers.ModelSerializer):
    organization = OrganizationSerializer(read_only=True)
    role_display = serializers.CharField(source="get_role_display", read_only=True)

    class Meta:
        model = User
        fields = [
            "id",
            "email",
            "first_name",
            "last_name",
            "whatsapp_number",
            "role",
            "role_display",
            "organization",
        ]
        read_only_fields = ["email", "role"]

    def validate_whatsapp_number(self, value):
        value = re.sub(r"\D", "", value or "")
        if value and len(value) in (10, 11):
            # Número brasileiro sem DDI (DDD + número) -> assume Brasil (55).
            value = f"55{value}"
        if value and not WHATSAPP_NUMBER_RE.match(value):
            raise serializers.ValidationError(
                "Informe o número com DDI e DDD, apenas dígitos (ex: 5511999998888)."
            )
        return value


class TeamMemberSerializer(serializers.ModelSerializer):
    role_display = serializers.CharField(source="get_role_display", read_only=True)

    class Meta:
        model = User
        fields = ["id", "email", "first_name", "last_name", "role", "role_display"]
        read_only_fields = ["id", "email", "first_name", "last_name"]


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, validators=[validate_password])
    organization_name = serializers.CharField(write_only=True, max_length=255)

    class Meta:
        model = User
        fields = ["id", "email", "password", "first_name", "last_name", "organization_name"]

    def validate_email(self, value):
        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError("Já existe um usuário cadastrado com este e-mail.")
        return value

    def create(self, validated_data):
        organization_name = validated_data.pop("organization_name")
        password = validated_data.pop("password")

        organization = Organization.objects.create(name=organization_name)

        user = User(organization=organization, **validated_data)
        user.set_password(password)
        user.save()
        return user


class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    """Serializer de login que também retorna os dados do usuário autenticado."""

    def validate(self, attrs):
        data = super().validate(attrs)
        data["user"] = UserSerializer(self.user).data
        return data
