# Plyglo Admin

Админ-панель Plyglo на Nuxt 4 + Nuxt UI: управление курсами, уроками, диалогами и заданиями через `plyglo-study` (и `plyglo-progress`). Доступ разрешён только пользователям Authentik с группой `admins` и суперпользователям (bootstrap-пользователь Authentik получает `admins` автоматически).

## Что умеет

- Вход через OIDC Authentik (authorization code + PKCE, server-side в Nitro).
- Проверка группы `admins` из userinfo; остальным — `403`.
- Курсы: список с поиском и фильтром статуса, создание, редактирование, удаление.
- Страница курса: табы «Уроки / Диалоги / Задания» с фильтрами; создание, редактирование и удаление уроков, диалогов и заданий.
- Пользователи: список из Authentik с поиском/фильтрами; создание, редактирование профиля, смена пароля, деактивация, удаление.
- Роли пользователей: назначение групп Authentik (`students`, `teachers`, `admins`).
- Прогресс пользователя: записи на курсы, завершённые задания, ручное добавление/удаление заданий, сброс прогресса, отписка от курса.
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
| `NUXT_OIDC_CLIENT_ID` | нет | по умолчанию публичный OIDC-клиент приложения `plyglo-admin` (`plyglo-admin-public-client`) |
| `NUXT_OIDC_ADMIN_GROUP` | нет | по умолчанию `admins` |
| `NUXT_OIDC_AUTHORIZE_URL` | нет | по умолчанию `https://auth.plyglo.com/application/o/authorize/` |
| `NUXT_OIDC_TOKEN_URL` | нет | по умолчанию `https://auth.plyglo.com/application/o/token/` (можно указать внутренний адрес `http://authentik-server:9000/...`) |
| `NUXT_OIDC_USERINFO_URL` | нет | по умолчанию `https://auth.plyglo.com/application/o/userinfo/` |
| `NUXT_OIDC_END_SESSION_URL` | нет | по умолчанию `https://auth.plyglo.com/application/o/plyglo-admin/end-session/` |
| `NUXT_AUTHENTIK_API_URL` | нет | по умолчанию `https://auth.plyglo.com` |
| `NUXT_AUTHENTIK_API_TOKEN` | да (для вкладки «Пользователи») | API-токен Authentik с правами на пользователей и группы (Directory → Tokens and App passwords) |

Callbacks, которые должны быть в Authentik OIDC-провайдере приложения `plyglo-admin` (см. `auth/blueprints/study.yaml`):

- прод: `https://admin.plyglo.com/auth/callback` и `https://admin.plyglo.com/`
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
docker build -t plyglo-admin .
docker run --rm -p 3000:3000 --env-file .env plyglo-admin
```

Продовый compose-сервис описан в корневом репозитории: `frontend/compose.yaml` (`admin`, домен `admin.plyglo.com`), переменные — `ADMIN_TAG` и `ADMIN_SESSION_PASSWORD`.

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

- Возможное расширение работы с прогрессом (история попыток, аналитика).
