#!/bin/bash
set -e

echo "AgroWind: aguardando banco de dados em ${POSTGRES_HOST:-db}:${POSTGRES_PORT:-5432}..."
until pg_isready -h "${POSTGRES_HOST:-db}" -p "${POSTGRES_PORT:-5432}" -U "${POSTGRES_USER}" >/dev/null 2>&1; do
  sleep 1
done
echo "AgroWind: banco de dados disponível."

if [ "$APP_ROLE" = "web" ]; then
  echo "AgroWind: gerando migrations (se necessário)..."
  python manage.py makemigrations --noinput

  echo "AgroWind: aplicando migrations..."
  python manage.py migrate --noinput

  echo "AgroWind: coletando arquivos estáticos..."
  python manage.py collectstatic --noinput --clear

  echo "AgroWind: verificando superusuário..."
  python manage.py createsuperuser_if_not_exists

  echo "AgroWind: executando seed de dados..."
  python manage.py seed
fi

echo "AgroWind: iniciando processo -> $@"
exec "$@"
