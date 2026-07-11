# TVWave — Руководство по публикации в сеть

Это руководство описывает, как перевести платформу из режима разработки в production и опубликовать её в сеть.

## 1. Требования к серверу

- **OS**: Linux (Debian/Ubuntu)
- **Runtime**: Node.js 18+ или Bun 1.1+
- **База данных**: PostgreSQL 14+ (рекомендуется для 24/7 и нагрузки) или SQLite (для небольших инсталляций)
- **RAM**: от 512 МБ (минимум), рекомендуется 1–2 ГБ
- **Диск**: от 5 ГБ (БД + изображения хранятся вместе)

## 2. Переключение на PostgreSQL (рекомендуется)

Сейчас проект работает на SQLite — это удобно для разработки. Для production с нагрузкой переключите на PostgreSQL:

```bash
# 1. Установите PostgreSQL на сервере
sudo apt-get install -y postgresql postgresql-client

# 2. Создайте пользователя и БД
sudo -u postgres createuser tvwave -P
sudo -u postgres createdb tvwave -O tvwave

# 3. В .env укажите connection string:
#    DATABASE_URL=postgresql://tvwave:ПАРОЛЬ@localhost:5432/tvwave?schema=public

# 4. В prisma/schema.prisma смените provider:
#    datasource db {
#      provider = "postgresql"   # было "sqlite"
#      url      = env("DATABASE_URL")
#    }

# 5. Примените схему
bun run db:push
```

Prisma совместима с обоими движками — код менять не нужно. Хранение изображений в БД (`Bytes`/`BYTEA`) работает идентично.

## 3. Production-сборка

```bash
# Установить зависимости
bun install

# Создать оптимизированный standalone-билд
bun run build
# Результат: .next/standalone/ — автономный сервер со всеми зависимостями

# Применить схему БД
bun run db:push
```

## 4. Запуск как сервис (systemd)

Шаблон юнита: `deploy/tvwave.service`.

```bash
# Скопируйте проект в /opt/tvwave
sudo mkdir -p /opt/tvwave
sudo cp -r . /opt/tvwave/
sudo chown -R tvwave:tvwave /opt/tvwave

# Создайте пользователя
sudo useradd -r -s /bin/false -d /opt/tvwave tvwave

# Установите .env
sudo cp .env.example /opt/tvwave/.env
sudo nano /opt/tvwave/.env   # укажите DATABASE_URL и пароли

# Установите сервис
sudo cp deploy/tvwave.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now tvwave

# Проверка
sudo systemctl status tvwave
curl http://localhost:3000/api/health   # → {"status":"ok","db":"connected"}
```

systemd автоматически:
- **перезапускает** процесс при падении (`Restart=always`)
- **поднимает** сервис при загрузке сервера
- **логирует** в journalctl (`journalctl -u tvwave -f`)

## 5. Reverse-proxy (Caddy / Nginx)

Поскольку Next.js слушает только localhost, поставьте reverse-proxy для TLS и домена.

### Caddy (проще всего, авто-HTTPS):

```Caddyfile
tvwave.example.com {
    reverse_proxy localhost:3000
}
```

### Nginx:

```nginx
server {
    listen 80;
    server_name tvwave.example.com;
    location / {
        proxy_pass http://localhost:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

Затем certbot для HTTPS: `sudo certbot --nginx -d tvwave.example.com`.

## 6. Бэкапы

### БД (PostgreSQL):
```bash
# Ежедневный дамп через cron:
0 3 * * *  pg_dump -U tvwave tvwave | gzip > /backup/tvwave-$(date +\%F).sql.gz
```

Поскольку **все изображения хранятся в БД**, бэкап БД = полный бэкап всех данных.

### Автоочистка старых бэкапов:
```bash
find /backup -name "tvwave-*.sql.gz" -mtime +30 -delete
```

## 7. Мониторинг

- **Healthcheck**: `GET /api/health` — возвращает `{status:"ok", db:"connected"}`. Используйте uptime-мониторинг (UptimeRobot, BetterStack) на этот URL.
- **Логи**: `journalctl -u tvwave -f` (через systemd) или `/opt/tvwave/server.log`.
- **Метрики БД**: `pg_stat_activity`, `pg_stat_statements` в PostgreSQL.

## 8. Обновление

```bash
cd /opt/tvwave
git pull
bun install
bun run build
bun run db:push        # если менялась схема
sudo systemctl restart tvwave
```

## 9. Производительность

- **Кэширование изображений**: `/api/files/[id]` отдаёт `Cache-Control: public, max-age=31536000, immutable` — браузеры и CDN кэшируют навсегда (каждый файл имеет уникальный id).
- **Соединения БД**: Prisma держит пул соединений (по умолчанию `?connection_limit=10` для Postgres).
- **Sharp** обрабатывает изображения один раз при загрузке, далее отдаются готовые байты.
- Истёкшие сессии автоматически чистятся (раз в час).

## 10. Безопасность

- Пароли хешируются **scrypt** (Node crypto, 16384 итераций).
- Сессии — **httpOnly cookies**, 30 дней, удаляются при выходе.
- Все API записи проверяют владельца через сессию.
- Загрузка изображений: только JPG/PNG/WEBP/GIF, до 8 МБ, Sharp-валидация.
- **Перед публикацией**: установите сильный пароль для БД, ограничьте доступ к порту 3000 только localhost (через reverse-proxy), настройте firewall (`ufw`).

## Чек-лист публикации

- [ ] PostgreSQL установлен, БД создана
- [ ] `DATABASE_URL` указан в `.env`
- [ ] `prisma/schema.prisma` → `provider = "postgresql"`
- [ ] `bun run db:push` выполнен
- [ ] `bun run build` выполнен
- [ ] systemd-сервис установлен и запущен
- [ ] `curl localhost:3000/api/health` → `{"status":"ok"}`
- [ ] Reverse-proxy настроен (Caddy/Nginx + HTTPS)
- [ ] Бэкапы БД в cron
- [ ] Uptime-мониторинг на `/api/health`
