from django.db import connection
from django.http import JsonResponse


def health_view(request):
    """Endpoint de readiness usado pelo healthcheck do Docker.

    Retorna 200 somente quando o banco de dados responde, garantindo que o
    backend só seja considerado "saudável" após migrations/seed concluídos
    (o entrypoint só inicia o gunicorn depois dessas etapas).
    """

    with connection.cursor() as cursor:
        cursor.execute("SELECT 1")

    return JsonResponse({"status": "ok"})
