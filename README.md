# Plyglo Dashboard

Админ-панель Plyglo на Nuxt 4 + Nuxt UI: управление курсами, уроками, диалогами и заданиями через `plyglo-study` (и `plyglo-progress`). Доступ разрешён только пользователям Authentik с группой `admins`.

## Что умеет

- Вход через OIDC Authentik (authorization code + PKCE, server-side в Nitro).
- Проверка группы `admins` из userinfo; остальным — `403`.
- Обзор: количество курсов, уроков, диалогов, заданий.
- Курсы: список, создание, редактирование, удаление.
- Уроки внутри курса: создание, редактирование, удаление.
- Диалоги и задания внутри урока: создание, редактирование, удаление.
- Все запросы к бэкенду идут через Nuxt server (BFF) с cookie-сессией; браузер не видит токены.
- При редактировании задания поле «Правильные ответы» можно оставить пустым — `plyglo-study` сохранит прежние ответы.

## Переменные окружения

Скопируйте `.env.example` в `.env`:

```bash
cp .env.example .env
openssl rand -hex 32   # → NUXT_SESSION_PASSWORD
```

| Переменная | Обязательна | Назначение |
|---|---|---|
| `NUXT_SESSION_PASSWORD` | да | секрет шифрования cookie сессии, минимум 32 символа |
| `NUXT_PUBLIC_SITE_URL` | да | публичный URL; из него собирается `redirect_uri = <siteUrl>/auth/callback` и флаг `secure` cookie |
| `NUXT_STUDY_URL` | да | адрес `plyglo-study` для server-side запросов (локально `http://localhost:6060`) |
| `NUXT_PROGRESS_URL` | да | адрес `plyglo-progress` (локально `http://localhost:8002`) |
| `NUXT_OIDC_CLIENT_ID` | нет | по умолчанию публичный OIDC-клиент `plyglo` |
| `NUXT_OIDC_ADMIN_GROUP` | нет | по умолчанию `admins` |
| `NUXT_OIDC_AUTHORIZE_URL` | нет | по умолчанию `https://auth.plyglo.com/application/o/authorize/` |
| `NUXT_OIDC_TOKEN_URL` | нет | по умолчанию `https://auth.plyglo.com/application/o/token/` (можно указать внутренний адрес `http://authentik-server:9000/...`) |
| `NUXT_OIDC_USERINFO_URL` | нет | по умолчанию `https://auth.plyglo.com/application/o/userinfo/` |
| `NUXT_OIDC_END_SESSION_URL` | нет | по умолчанию `https://auth.plyglo.com/application/o/plyglo/end-session/` |

Callbacks, которые должны быть в Authentik OIDC-провайдере `plyglo` (см. `auth/blueprints/study.yaml`):

- прод: `https://dashboard.plyglo.com/auth/callback` и `https://dashboard.plyglo.com/`
- локально: regex уже разрешает `http://localhost:3000/...`

## Локальный запуск

1. Поднимите локально `plyglo-study` на `http://localhost:6060` (или укажите другой URL в `NUXT_STUDY_URL`).
2. Заполните `.env` (`NUXT_SESSION_PASSWORD` минимум 32 символа).
3. Запустите:

```bash
pnpm install
pnpm dev
```

Откройте `http://localhost:3000` — произойдёт редирект на Authentik. Нужен пользователь в группе `admins`.

## Проверки и сборка

```bash
pnpm run lint
pnpm run typecheck
pnpm run build
```

## Docker

```bash
docker build -t plyglo-dashboard .
docker run --rm -p 3000:3000 --env-file .env plyglo-dashboard
```

Продовый compose-сервис описан в корневом репозитории: `frontend/compose.yaml` (`dashboard`, домен `dashboard.plyglo.com`), переменные — `DASHBOARD_TAG` и `DASHBOARD_SESSION_PASSWORD`.

## Маршруты

| Маршрут | Назначение |
|---|---|
| `GET /auth/login` | старт OIDC (PKCE, state в сессии) |
| `GET /auth/callback` | обмен кода, проверка группы `admins`, создание сессии |
| `GET /auth/logout` | очистка сессии и выход из Authentik |
| `GET /api/me` | текущий пользователь |
| `ANY /api/backend/<study\|progress>/<path>` | server-side прокси к бэкендам |

`server/middleware/auth.ts` закрывает все страницы и `/api/*` (кроме `/auth/*`), проверяет сессию и группу `admins`.

## Дальнейшие шаги

- Управление пользователями Authentik (список, редактирование) через Authentik API.
- Раздел `plyglo-progress` в дашборде (просмотр и сброс прогресса пользователей).
