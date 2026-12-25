# Сайт без VPN: перенос на VPS с прокси Supabase

Сейчас браузер пользователя обращается к двум внешним площадкам:

* `engineeringclub.ru` — это GitHub Pages (IP `185.199.108–111.153`);
* `*.supabase.co` — Supabase Cloud за сетью Cloudflare.

В России оба направления периодически ограничиваются. VPN помогает, потому что браузер идёт другим маршрутом. Код сайта тут ни при чём: нужно поменять маршрут, а не «оптимизировать картинки».

## Что даёт эта схема

Один VPS с Caddy:

* отдаёт статические файлы сайта с домена `engineeringclub.ru`;
* проксирует `/sb/*` на Supabase Cloud;
* сам получает и продлевает HTTPS-сертификат.

Браузер больше не открывает ни GitHub Pages, ни `*.supabase.co`: для него весь сайт и все его запросы идут на один домен и один IP. Внутренние данные (база, пользователи, файлы) остаются в том же Supabase, миграция базы не нужна. Адреса возврата ЮKassa, вебхуки и письма продолжают работать как раньше, потому что домен сайта не меняется.

## Что нужно

1. VPS с публичным IPv4 и доступом по SSH (подойдёт недорогой тариф; важны достаточная скорость и большой лимит трафика — видео идут через сервер).
2. Доступ к DNS домена `engineeringclub.ru` (сейчас DNS у Cloudflare).
3. Доступ к репозиторию GitHub, где лежат Actions Secrets.

> Сервер должен уметь исходящим HTTPS-соединением достать `lvidjigqmqbyygbkqbyv.supabase.co`. Проверьте на нём:
> `curl -sS -o /dev/null -w '%{http_code} %{time_total}\n' https://lvidjigqmqbyygbkqbyv.supabase.co/storage/v1/status`
> Должен быть `200`. Если из РФ-сервера это не работает, берите VPS в стране с нормальным доступом к Cloudflare либо переходите к варианту с собственным бэкендом.

## Установка сервера

Ниже — Ubuntu 22.04/24.04. Команды выполняются на сервере под пользователем с `sudo`.

1. Установите Caddy:

   ```bash
   sudo apt update
   sudo apt install -y debian-keyring debian-archive-keyring apt-transport-https curl
   curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | sudo gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
   curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' | sudo tee /etc/apt/sources.list.d/caddy-stable.list
   sudo apt update && sudo apt install -y caddy
   ```

2. Создайте каталог сайта:

   ```bash
   sudo mkdir -p /srv/engineeringclub/dist
   sudo chown -R "$USER":"$USER" /srv/engineeringclub
   ```

3. Скопируйте `deploy/Caddyfile` в `/etc/caddy/Caddyfile`:

   ```bash
   sudo cp deploy/Caddyfile /etc/caddy/Caddyfile
   sudo systemctl reload caddy
   ```

4. Откройте порты 80 и 443 в firewall/панели VPS.

5. В DNS (в панели Cloudflare) у корня `engineeringclub.ru` удалите четыре A-записи GitHub Pages (`185.199.108–111.153`) и добавьте одну A-запись на IP VPS. У `www` замените CNAME на `engineeringclub.ru` (либо удалите его и создайте A на тот же IP). У обеих записей должен быть выключен оранжевый прокси Cloudflare — только **DNS only / серое облако**.

6. Проверьте, что домен уже отдаёт сайт по HTTPS. Caddy выпустит сертификат после того, как DNS указывает на VPS. Если сайт ещё не загружен — появится 404, это нормально.

## Автодеплой из GitHub Actions

В репозитории уже есть `.github/workflows/deploy-vps.yml`. Он запускается, только если в Settings → Secrets and variables → Actions → Variables добавить:

* `DEPLOY_TARGET` = `vps`.

И в Secrets добавить:

* `VPS_HOST` — IP или DNS-имя сервера;
* `VPS_USER` — пользователь SSH (например, `deploy`);
* `VPS_SSH_KEY` — приватный SSH-ключ этого пользователя (новый ключ только для деплоя, без пароля).

Переменные Supabase (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`) и `SITE_URL` уже используются существующей сборкой. Workflow сам передаёт сборке `SUPABASE_PROXY_PATH=/sb`, поэтому в `dist/config.js` попадает адрес `https://engineeringclub.ru/sb`.

Первый запуск: Actions → «Публикация на VPS» → Run workflow. Дальше каждый push в `main`, если включён `DEPLOY_TARGET=vps`, будет раскладывать свежую сборку.

Если GitHub Actions не нужен, папку `dist/` можно копировать на сервер вручную:

```bash
rsync -az --delete -e ssh dist/ deploy@IP-СЕРВЕРА:/srv/engineeringclub/dist/
```

## Что уже изменено в коде

* Google Fonts и PDF.js перенесены в проект — внешние `fonts.googleapis.com` и `cdnjs.cloudflare.com` больше не нужны.
* `scripts/build.mjs` умеет подменять адрес Supabase на `SUPABASE_PROXY_URL` или `SUPABASE_PROXY_PATH` (по умолчанию поведение прежнее).
* `sb-client.js` переписывает ссылки, которые Supabase Storage возвращает для видео/PDF/картинок, на адрес прокси. Без этого видео пошло бы мимо прокси прямо на `*.supabase.co`.
* `deploy/Caddyfile` и `.github/workflows/deploy-vps.yml` — конфигурация сервера и доставки.

## Важно проверить после включения

1. Главная и вход в кабинет без VPN.
2. Открытие урока с видео (включая перемотку и продолжение просмотра).
3. Скачивание PDF-материала.
4. Оплату: ЮKassa → возврат на сайт → статус заказа.
5. Оплату товара с картой СДЭК.
6. Чат и уведомления (Realtime).
7. Загрузку файлов из админки.

Если видео всё ещё идёт медленно, следующий шаг — перенести бакет `episodes` в Object Storage российского провайдера (или на диск VPS) и отдавать его тем же Caddy. Это уже отдельная миграция файлов, код плеера менять почти не придётся.
