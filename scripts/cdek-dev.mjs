// Локальный прокси СДЭК для разработки: тот же контракт, что у Edge Function cdek.
// Ключи берутся из .env (CDEK_ACCOUNT, CDEK_SECURE_PASSWORD, CDEK_API_URL).
// Запуск: npm run cdek:dev  → http://localhost:3001
// Нужен только локально: на сайте запросы идут в Supabase → functions/v1/cdek.
import http from 'node:http';
import fs from 'node:fs';

const env = {};
for (const line of fs.readFileSync('.env', 'utf8').split(/\r?\n/)) {
  const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
  if (m) env[m[1]] = m[2];
}

const API = (env.CDEK_API_URL || 'https://api.cdek.ru/v2').replace(/\/+$/, '');
const ACCOUNT = env.CDEK_ACCOUNT || '';
const SECRET = env.CDEK_SECURE_PASSWORD || '';
const FROM_CITY = Number(env.CDEK_FROM_CITY || 137);
const PARCEL = (env.CDEK_PARCEL || '1500,30,20,15').split(',').map((x) => Number(x) || 0);
const PORT = Number(process.env.PORT || 3001);

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
};

let token = { value: '', until: 0 };

async function auth() {
  if (token.value && Date.now() < token.until) return token.value;
  const body = new URLSearchParams({ grant_type: 'client_credentials', client_id: ACCOUNT, client_secret: SECRET });
  const r = await fetch(`${API}/oauth/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });
  if (!r.ok) throw new Error('auth_failed ' + r.status);
  const j = await r.json();
  token = { value: j.access_token, until: Date.now() + Math.max(60, (j.expires_in ?? 3600) - 90) * 1000 };
  return token.value;
}

const json = (res, body, status = 200) => {
  res.writeHead(status, { ...cors, 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(body));
};

http
  .createServer(async (req, res) => {
    if (req.method === 'OPTIONS') {
      res.writeHead(204, cors);
      return res.end();
    }
    const url = new URL(req.url, 'http://localhost');
    const action = url.searchParams.get('action') || '';
    if (!ACCOUNT || !SECRET) return json(res, { error: 'no_keys' }, 500);
    try {
      const t = await auth();
      const headers = { Authorization: `Bearer ${t}`, Accept: 'application/json' };
      if (action === 'cities') {
        const q = (url.searchParams.get('q') || '').trim().slice(0, 60);
        if (q.length < 2) return json(res, { items: [] });
        const r = await fetch(`${API}/location/cities?country_codes=RU&city=${encodeURIComponent(q)}&size=8&lang=rus`, { headers });
        const list = await r.json().catch(() => []);
        return json(res, {
          items: (Array.isArray(list) ? list : []).map((c) => ({ code: c.code, city: c.city, region: c.region, sub_region: c.sub_region })),
        });
      }
      if (action === 'pvz') {
        const city = Number(url.searchParams.get('city'));
        if (!city) return json(res, { error: 'city' }, 400);
        const r = await fetch(`${API}/deliverypoints?city_code=${city}&type=PVZ&size=200&is_handout=true`, { headers });
        const list = await r.json().catch(() => []);
        return json(res, {
          items: (Array.isArray(list) ? list : []).map((p) => ({
            code: p.code,
            name: p.name,
            address: [p.location?.city, p.location?.address].filter(Boolean).join(', '),
            full: p.location?.address_full || '',
            work: p.work_time || '',
            coords: p.location?.latitude && p.location?.longitude ? [Number(p.location.latitude), Number(p.location.longitude)] : null,
          })),
        });
      }
      if (action === 'tariffs') {
        const city = Number(url.searchParams.get('city'));
        if (!city) return json(res, { error: 'city' }, 400);
        const toPvz = url.searchParams.get('to') === 'pvz';
        const tariff = toPvz ? 136 : 137;
        const num = (v, min, max, def) => {
          const n = Number(v);
          return Number.isFinite(n) && n >= min && n <= max ? Math.round(n) : def;
        };
        const pack = [
          num(url.searchParams.get('w'), 100, 50000, PARCEL[0]),
          num(url.searchParams.get('l'), 1, 200, PARCEL[1]),
          num(url.searchParams.get('a'), 1, 200, PARCEL[2]),
          num(url.searchParams.get('b'), 1, 200, PARCEL[3]),
        ];
        const day = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
        const r = await fetch(`${API}/calculator/tariff`, {
          method: 'POST',
          headers: { ...headers, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            type: 1,
            date: `${day}T00:00:00+0300`,
            currency: 1,
            tariff_code: tariff,
            from_location: { code: FROM_CITY },
            to_location: { code: city },
            packages: [{ weight: pack[0], length: pack[1], width: pack[2], height: pack[3] }],
          }),
        });
        if (!r.ok) return json(res, { error: 'cdek', status: r.status }, 502);
        const j = await r.json();
        if (Array.isArray(j.errors) && j.errors.length) return json(res, { error: 'cdek', message: j.errors[0]?.message || '' }, 502);
        return json(res, {
          sum: Math.round(j.total_sum ?? j.delivery_sum ?? 0),
          daysMin: j.period_min ?? 0,
          daysMax: j.period_max ?? 0,
          tariff,
        });
      }
      return json(res, { error: 'action' }, 400);
    } catch (e) {
      return json(res, { error: 'upstream', message: String(e) }, 502);
    }
  })
  .listen(PORT, () => console.log(`СДЭК прокси: http://localhost:${PORT}`));
