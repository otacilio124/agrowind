from django.conf import settings
from django.core.management.base import BaseCommand

from accounts.models import User


class Command(BaseCommand):
    help = "Cria o superusuário padrão do AgroWind caso ele ainda não exista."

    def handle(self, *args, **options):
        email = settings.DJANGO_SUPERUSER_EMAIL
        password = settings.DJANGO_SUPERUSER_PASSWORD

        if User.objects.filter(email__iexact=email).exists():
            self.stdout.write(self.style.SUCCESS(f"Superusuário '{email}' já existe."))
            return

        User.objects.create_superuser(email=email, password=password)
        self.stdout.write(self.style.SUCCESS(f"Superusuário '{email}' criado com sucesso."))
