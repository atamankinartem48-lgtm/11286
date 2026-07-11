# Публикация TVWave на Railway

Это руководство описывает деплой TVWave на [Railway](https://railway.app).

## Что нужно

- Аккаунт на [Railway](https://railway.app) (бесплатная пробная версия)
- Код проекта на GitHub (нужен для подключения к Railway)

## Шаг 1. Загрузите код на GitHub

```bash
cd /home/z/my-project
git init
git add -A
git commit -m "TVWave — готов к публикации"
# Создайте репозиторий на github.com, затем:
git remote add origin https://github.com/ВАШ_ЛОГИН/tvwave.git
git branch -M main
git push -u origin main
```

## Шаг 2. Создайте проект на Railway

1. Зайдите на [railway.app](https://railway.app) → **New Project**
2. Выберите **Deploy from GitHub repo** → выберите репозиторий `tvwave`
3. Railway автоматически определит Next.js + Bun по `nixpacks.toml` и `railway.json`

## Шаг 3. Добавьте PostgreSQL

1. В проекте на Railway нажмите **+ New** → **Database** → **PostgreSQL**
2. Railway создаст БД и даст переменную `DATABASE_URL` автоматически
3. Перейдите в настройки вашего Next.js-сервиса → **Variables** → добавьте ссылку на `DATABASE_URL` из PostgreSQL-сервиса (Railway предложит это автоматически через **Reference Variable**)

### Переменные окружения (Variables) для сервиса

| Переменная | Значение |
|------------|----------|
| `DATABASE_URL` | `${{Postgres.DATABASE_URL}}` (ссылка на PostgreSQL-сервис) |
| `NODE_ENV` | `production` |
| `PORT` | Railway вставит автоматически |

## Шаг 4. Настройте домен

1. В настройках сервиса → **Settings** → **Networking** → **Generate Domain**
2. Railway выдаст URL вида `tvwave-production.up.railway.app`
3. HTTPS включён автоматически

## Шаг 5. Первый деплой

Railway запустит автоматически:
1. **Build**: `bun install` → `bun run railway:build` (prisma generate + next build)
2. **Start**: `bash scripts/railway-start.sh`:
   - Определяет PostgreSQL по `DATABASE_URL` и копирует `prisma/schema.postgres.prisma`
   - Запускает `prisma db push` (создаёт таблицы в пустой БД)
   - Запускает Next.js standalone-сервер
3. **Healthcheck**: `GET /api/health` → `{"status":"ok","db":"connected"}`

Следите за логами в Railway → **Deploy Logs**. Первый деплой займёт ~3-5 минут.

## Как это работает

### Конфигурация Railway
- **`railway.json`** — основные настройки (build/start команды, healthcheck, restart policy)
- **`nixpacks.toml`** — указывает Railway использовать Bun как runtime
- **`scripts/railway-start.sh`** — стартовый скрипт: выбирает схему по DATABASE_URL, применяет миграции, запускает сервер

### Автопереключение БД
Стартовый скрипт определяет тип БД по `DATABASE_URL`:
- `postgresql://...` → использует `prisma/schema.postgres.prisma` (PostgreSQL)
- `file:...` → использует `prisma/schema.prisma` (SQLite, локально)

Вам **не нужно** вручную менять `provider` в схеме — скрипт делает это автоматически.

### Хранение файлов
Все изображения хранятся в БД (таблица `FileAsset`, поле `data` типа `Bytes`/`BYTEA`). Это значит:
- Бэкап БД = полный бэкап всех данных (фото + посты + каналы + пользователи)
- Нет файловой системы для обслуживания
- Railway PostgreSQL-том хранит всё

### Healthcheck
`GET /api/health` проверяет соединение с БД (`SELECT 1`) и возвращает `{"status":"ok","db":"connected"}`. Railway использует это для мониторинга и авто-рестарта.

## Управление

### Обновление сайта
```bash
git push  # Railway автоматически пересоберёт и задеплоит
```

### Логи
Railway → ваш сервис → **Deploy Logs** / **Logs**

### Бэкапы БД
Railway → PostgreSQL-сервис → **Backup** (создаёт snapshot)

### Переменные окружения
Railway → ваш сервис → **Variables**

## Локальная разработка

```bash
bun install
bun run db:push   # SQLite локально
bun run dev       # http://localhost:3000
```

## Чек-лист публикации

- [ ] Код залит на GitHub
- [ ] Проект создан на Railway (Deploy from GitHub)
- [ ] PostgreSQL добавлен как сервис
- [ ] `DATABASE_URL` привязан к Next.js-сервису (Reference Variable)
- [ ] Домен сгенерирован (Networking → Generate Domain)
- [ ] Первый деплой прошёл успешно
- [ ] `https://ваш-домен.up.railway.app/api/health` → `{"status":"ok"}`
- [ ] Регистрация работает (создайте тестовый аккаунт)

## Цены Railway

- **Hobby plan**: $5/мес — 500 часов выполнения, 1 ГБ RAM, безлимитный трафик
- PostgreSQL включён в план (до 1 ГБ хранилища на Hobby)
- При превышении — pay-as-you-go ($0.000233/GB-час RAM)

Для старта этого более чем достаточно. При росте трафика можно масштабировать горизонтально (несколько инстансов).
