# AgroWind

Plataforma de clima por talhão e apoio à decisão agronômica. Permite cadastrar propriedades rurais, desenhar talhões no mapa de satélite, acompanhar previsão horária do tempo por talhão, configurar alertas automáticos (geada, pressão de doenças, déficit hídrico) e registrar operações de campo — com notificações via WhatsApp e e-mail.

Desenvolvido com Python/Django no backend, React no frontend e dados climáticos gratuitos da [Open-Meteo](https://open-meteo.com/).

> **Projeto de estudo** — construído para explorar o uso de IA (Claude Code / Anthropic) como ferramenta de desenvolvimento e aprofundar conhecimentos em agronomia de precisão.

---

## Funcionalidades

- **Mapa de talhões** — mapa de satélite (MapLibre GL + ESRI World Imagery) com desenho de polígonos, importação de KML/KMZ e escala visual de risco de chuva por talhão
- **Previsão por talhão** — dados horários (16 dias) da Open-Meteo: temperatura, chuva, umidade, vento, UV, ET₀, umidade do solo
- **Marcadores de propriedade** — sede, estação meteorológica, silo, poço, outros
- **Alertas agronômicos** — regras configuráveis de geada, pressão de doenças e déficit hídrico com notificação via WhatsApp (Evolution API) e e-mail
- **Livro de campo** — registro de operações por talhão (pulverização, adubação, plantio, colheita, irrigação, outros)
- **Relatórios de chuva** — chuva acumulada por talhão em período selecionado
- **Mapa de clima interativo** — embed do Windy para acompanhamento macro
- **Atualização configurável do clima** — intervalo automático por organização (15 min a 24 h) com botão de atualização manual
- **Gestão de equipe** — papéis por usuário (gestor / operador de campo)
- **Multi-tenant** — cada organização tem seus próprios dados isolados
- **PWA** — aplicativo instalável no celular e desktop, com cache offline

---

## Stack

| Camada | Tecnologias |
|---|---|
| **Backend** | Python 3.12, Django 5, Django REST Framework, GeoDjango (PostGIS), SimpleJWT, Celery + Redis, Gunicorn |
| **Frontend** | React 18, Vite 5, Tailwind CSS, React Router, MapLibre GL JS, Recharts, Axios, vite-plugin-pwa |
| **Banco** | PostgreSQL 16 com PostGIS |
| **Mensageria** | Redis (broker Celery) |
| **WhatsApp** | Evolution API |
| **Clima** | [Open-Meteo](https://open-meteo.com/) (gratuita, sem chave para uso não comercial) |
| **Municípios** | IBGE API |
| **Mapa** | MapLibre GL JS + ESRI World Imagery tiles + Windy embed |
| **IA de desenvolvimento** | Claude Code (Anthropic) |

---

## Pré-requisitos

- [Docker](https://docs.docker.com/get-docker/) e [Docker Compose](https://docs.docker.com/compose/)
- Conexão com a internet (para download das imagens e dados climáticos)

---

## Como rodar

### 1. Configurar variáveis de ambiente

```bash
cp .env.example .env
```

*(Windows/PowerShell: `Copy-Item .env.example .env`)*

Edite o `.env` conforme necessário. Para rodar localmente sem WhatsApp, os valores padrão já funcionam.

### 2. Subir a aplicação

```bash
docker compose up --build
```

Na primeira execução, o backend aplica as migrations, coleta estáticos e cria o superusuário automaticamente. Aguarde até o Vite exibir a URL pronta.

---

## URLs

| Serviço | URL |
|---|---|
| Frontend (App) | http://localhost:5173 |
| API (Backend) | http://localhost:8000/api |
| Django Admin | http://localhost:8000/admin/ |
| Evolution API (WhatsApp) | http://localhost:8080 |

---

## Credenciais de demonstração

O seed cria automaticamente uma organização com propriedade e talhões de exemplo.

| Tipo | E-mail | Senha |
|---|---|---|
| Usuário produtor | `produtor@agrowind.com.br` | `demo1234` |
| Superusuário Django | `admin@agrowind.com.br` | `admin123` |

> As credenciais do superusuário são definidas em `.env` (`DJANGO_SUPERUSER_EMAIL` / `DJANGO_SUPERUSER_PASSWORD`).

---

## Fluxo de navegação sugerido

1. Acesse http://localhost:5173 e faça login (ou crie uma nova conta/organização)
2. Em **Propriedades**, abra a fazenda de exemplo ou crie uma nova
3. No mapa, desenhe um talhão (polígono) ou importe um arquivo KML/KMZ do Google Earth
4. Clique em **"Ver previsão"** para ver a previsão horária do talhão
5. Em **Alertas**, configure regras de geada, déficit hídrico ou pressão de doenças
6. Em **Operações**, registre atividades de campo por talhão
7. Em **Relatórios**, veja a chuva acumulada por talhão em um período
8. Em **Configurações**, ajuste o intervalo de atualização climática e gerencie a equipe

---

## Variáveis de ambiente

Veja `.env.example` para a lista completa e comentada.

| Variável | Descrição |
|---|---|
| `POSTGRES_*` | Conexão com o banco de dados |
| `DJANGO_SECRET_KEY` | Chave secreta do Django |
| `DJANGO_DEBUG` | `1` para desenvolvimento, `0` para produção |
| `DJANGO_SUPERUSER_EMAIL/PASSWORD` | Credenciais do admin criado na inicialização |
| `REDIS_URL` | URL do Redis (broker Celery) |
| `OPENMETEO_BASE_URL` | Endpoint da API Open-Meteo |
| `OPENMETEO_API_KEY` | Chave para planos comerciais (deixe vazio para o tier gratuito) |
| `VITE_API_URL` | URL da API usada pelo frontend |
| `EVOLUTION_API_KEY` | Chave global da Evolution API (WhatsApp) |
| `EVOLUTION_SERVER_URL` | URL pública da Evolution API |
| `EVOLUTION_INTERNAL_URL` | URL interna (rede Docker) da Evolution API |
| `EVOLUTION_INSTANCE_NAME` | Nome da instância WhatsApp |

---

## Serviços Docker Compose

| Serviço | Descrição |
|---|---|
| `db` | PostgreSQL 16 + PostGIS |
| `redis` | Broker/result backend do Celery |
| `backend` | API Django — migrations, seed e superusuário na inicialização |
| `worker` | Worker Celery — tasks de clima e alertas |
| `beat` | Scheduler Celery — tarefas periódicas |
| `frontend` | React + Vite (dev server) |
| `evolution-api` | Evolution API para envio de alertas via WhatsApp |
| `evolution-db` | PostgreSQL da Evolution API |

---

## Comandos úteis

```bash
# Ver logs de um serviço
docker compose logs -f backend
docker compose logs -f worker

# Rodar comandos Django
docker compose exec backend python manage.py <comando>

# Parar tudo
docker compose down

# Parar e remover volumes (reseta o banco)
docker compose down -v

# Reiniciar backend após alterações no código
docker compose restart backend worker beat
```

---

## Aviso — Open-Meteo

O AgroWind usa a API gratuita da [Open-Meteo](https://open-meteo.com/en/pricing), destinada **apenas a uso não comercial**. Para produção/uso comercial, assine um plano e configure `OPENMETEO_API_KEY` no `.env`.

---

## Licença

Projeto de estudo — uso livre para fins educacionais e não comerciais.
