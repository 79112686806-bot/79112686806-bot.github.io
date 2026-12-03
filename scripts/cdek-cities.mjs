// Справочник городов с пунктами выдачи СДЭК для подсказок в форме заказа.
// СДЭК не умеет искать города по началу названия, поэтому список собираем заранее:
// npm run cdek:cities  → assets/cdek-cities.json
// Формат: [["Москва","Москва",44], ...] — город, регион, код города СДЭК.
import fs from 'node:fs';

const env = {};
for (const line of fs.readFileSync('.env', 'utf8').split(/\r?\n/)) {
  const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
  if (m) env[m[1]] = m[2];
}

const API = (env.CDEK_API_URL || 'https://api.cdek.ru/v2').replace(/\/+$/, '');
const ACCOUNT = env.CDEK_ACCOUNT;
const SECRET = env.CDEK_SECURE_PASSWORD;
if (!ACCOUNT || !SECRET) {
  console.error('В .env нет CDEK_ACCOUNT / CDEK_SECURE_PASSWORD');
  process.exit(1);
}

const token = await (async () => {
  const body = new URLSearchParams({ grant_type: 'client_credentials', client_id: ACCOUNT, client_secret: SECRET });
  const r = await fetch(`${API}/oauth/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });
  if (!r.ok) throw new Error('auth ' + r.status);
  return (await r.json()).access_token;
})();

const res = await fetch(`${API}/deliverypoints?size=10000&type=PVZ`, {
  headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
});
if (!res.ok) throw new Error('deliverypoints ' + res.status);
const points = await res.json();

const byCode = new Map();
for (const p of points) {
  const loc = p.location || {};
  const code = loc.city_code;
  const city = (loc.city || '').trim();
  if (!code || !city) continue;
  const cur = byCode.get(code);
  if (cur) {
    cur.n += 1;
    continue;
  }
  byCode.set(code, { city, region: (loc.region || '').trim(), code, n: 1 });
}

// оставляем города, где есть хотя бы один пункт выдачи; крупные — выше в подсказках
const rows = [...byCode.values()]
  .sort((a, b) => b.n - a.n || a.city.localeCompare(b.city, 'ru'))
  .map((x) => [x.city, x.region, x.code, x.n]);

fs.writeFileSync('assets/cdek-cities.json', JSON.stringify(rows));
const size = fs.statSync('assets/cdek-cities.json').size;
console.log(`городов: ${rows.length}, файл: ${(size / 1024).toFixed(0)} КБ`);
