#!/usr/bin/env bash
# Деплой на сервере: cd /var/www/zareen && ./deploy/deploy.sh
# С рабочего компьютера — npm run deploy
set -euo pipefail

APP="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
HOST=zareen.vdf.by
PORT=3015
SITE="/etc/nginx/sites-available/$HOST"
cd "$APP"

# После обновления запускаем уже новую версию этого скрипта
if [ -z "${DEPLOY_UPDATED:-}" ]; then
  echo "==> Забираю изменения"
  git pull --ff-only
  DEPLOY_UPDATED=1 exec bash "$APP/deploy/deploy.sh"
fi

[ -s .env ] || { echo "Нет файла .env с паролем"; exit 1; }

# Приложение в контейнере работает не от root
mkdir -p data backups
chown -R 1000:1000 data backups
chmod 700 data backups

echo "==> Собираю образ"
docker compose build -q

if [ -s data/zareen.db ] && [ -n "$(docker compose ps -q zareen)" ]; then
  echo "==> Копия базы перед обновлением"
  docker compose exec -T zareen node server/backup.ts /app/backups
fi

echo "==> Запускаю"
docker compose up -d
for attempt in $(seq 1 30); do
  curl -fs --max-time 2 -o /dev/null "http://127.0.0.1:$PORT/api/health" && break
  if [ "$attempt" = 30 ]; then
    echo "Приложение не поднялось:"; docker compose logs --tail 40 zareen; exit 1
  fi
  sleep 1
done
code="$(curl -s -o /dev/null -w '%{http_code}' "http://127.0.0.1:$PORT/api/orders")"
[ "$code" = 401 ] || { echo "ВНИМАНИЕ: заказы без пароля отвечают $code вместо 401"; exit 1; }
echo "    работает, без пароля данные закрыты"

echo "==> Ночная копия базы (04:10)"
cat > /etc/cron.d/zareen-backup <<CRON
SHELL=/bin/bash
10 4 * * * root cd $APP && docker compose exec -T zareen node server/backup.ts /app/backups >> /var/log/zareen-backup.log 2>&1
CRON
chmod 644 /etc/cron.d/zareen-backup

echo "==> HTTPS"
if [ ! -f "/etc/letsencrypt/live/$HOST/fullchain.pem" ]; then
  if ! getent ahostsv4 "$HOST" >/dev/null; then
    echo "    $HOST ещё не виден в DNS. Добавьте A-запись и запустите деплой снова."
    exit 1
  fi
  certbot certonly --webroot -w /var/www/html -d "$HOST" -n --deploy-hook "systemctl reload nginx"
fi
if ! cmp -s deploy/nginx.conf "$SITE"; then
  cp "$SITE" "/tmp/$HOST.prev"
  cp deploy/nginx.conf "$SITE"
  if ! nginx -t 2>/dev/null; then
    nginx -t || true
    cp "/tmp/$HOST.prev" "$SITE"
    echo "Конфиг nginx не прошёл проверку, вернул прежний"; exit 1
  fi
  systemctl reload nginx
fi
curl -fsS --max-time 15 --retry 3 --retry-all-errors -o /dev/null "https://$HOST/api/health"
echo "==> Готово: https://$HOST"
