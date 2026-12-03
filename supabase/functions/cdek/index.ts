// СДЭК: подсказки городов и пункты выдачи для формы заказа товара.
// Ключи API живут только в секретах функции (Edge Functions → Secrets):
//   CDEK_ACCOUNT           — account из личного кабинета СДЭК
//   CDEK_SECURE_PASSWORD   — secure password
//   CDEK_API_URL           — по умолчанию https://api.cdek.ru/v2 (боевой контур)
// Функция публичная: проверка JWT выключена при деплое (--no-verify-jwt),
// данные справочные, персональных данных не отдаём.
//
// GET ?action=cities&q=Мос  → { items: [{ code, city, region, sub_region }] }
// GET ?action=pvz&city=44   → { items: [{ code, name, address, work }] }
// GET ?action=tariffs&city=44&to=pvz|door → { sum, daysMin, daysMax, tariff }

const API = (Deno.env.get('CDEK_API_URL') ?? 'https://api.cdek.ru/v2').replace(/\/+$/, '');
const ACCOUNT = Deno.env.get('CDEK_ACCOUNT') ?? '';
const SECRET = Deno.env.get('CDEK_SECURE_PASSWORD') ?? '';
// откуда отправляем и что за посылка по умолчанию: «вес,длина,ширина,высота»
const FROM_CITY = Number(Deno.env.get('CDEK_FROM_CITY') ?? 137);
const PARCEL = (Deno.env.get('CDEK_PARCEL') ?? '1500,30,20,15').split(',').map((x) => Number(x) || 0);

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=60' },
  });

const text = (v: unknown, max = 120) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

// токен живёт час — держим его в памяти изолята и обновляем заранее
let token = { value: '', until: 0 };

async function auth(): Promise<string> {
  if (token.value && Date.now() < token.until) return token.value;
  const body = new URLSearchParams({
    grant_type: 'client_credentials',
    client_id: ACCOUNT,
    client_secret: SECRET,
  });
  const r = await fetch(`${API}/oauth/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });
  if (!r.ok) throw new Error('auth_failed');
  const j = await r.json();
  if (!j.access_token) throw new Error('auth_failed');
  token = { value: j.access_token, until: Date.now() + Math.max(60, (j.expires_in ?? 3600) - 90) * 1000 };
  return token.value;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'GET') return json({ error: 'method' }, 405);
  if (!ACCOUNT || !SECRET) return json({ error: 'no_keys', message: 'Не заданы ключи СДЭК' }, 500);

  const url = new URL(req.url);
  const action = url.searchParams.get('action') ?? '';
  let t: string;
  try {
    t = await auth();
  } catch {
    return json({ error: 'auth', message: 'СДЭК не принял ключи' }, 502);
  }
  const headers = { Authorization: `Bearer ${t}`, Accept: 'application/json' };

  try {
    if (action === 'cities') {
      const q = text(url.searchParams.get('q'), 60);
      if (q.length < 2) return json({ items: [] });
      const r = await fetch(
        `${API}/location/cities?country_codes=RU&city=${encodeURIComponent(q)}&size=8&lang=rus`,
        { headers },
      );
      if (!r.ok) return json({ error: 'cdek', status: r.status }, 502);
      const list = await r.json();
      const items = (Array.isArray(list) ? list : []).map((c: Record<string, unknown>) => ({
        code: c.code,
        city: c.city,
        region: c.region,
        sub_region: c.sub_region,
      }));
      return json({ items });
    }

    if (action === 'pvz') {
      const city = Number(url.searchParams.get('city'));
      if (!city) return json({ error: 'city', message: 'Не указан город' }, 400);
      const r = await fetch(`${API}/deliverypoints?city_code=${city}&type=PVZ&size=200&is_handout=true`, {
        headers,
      });
      if (!r.ok) return json({ error: 'cdek', status: r.status }, 502);
      const list = await r.json();
      const items = (Array.isArray(list) ? list : []).map((p: Record<string, unknown>) => {
        const loc = (p.location ?? {}) as Record<string, unknown>;
        const address = [loc.city, loc.address].filter(Boolean).join(', ');
        return {
          code: p.code,
          name: p.name,
          address,
          full: loc.address_full ?? '',
          work: p.work_time ?? '',
          coords: loc.latitude && loc.longitude ? [Number(loc.latitude), Number(loc.longitude)] : null,
        };
      });
      return json({ items });
    }

    if (action === 'tariffs') {
      const city = Number(url.searchParams.get('city'));
      if (!city) return json({ error: 'city', message: 'Не указан город' }, 400);
      const toPvz = url.searchParams.get('to') === 'pvz';
      const tariff = toPvz ? 136 : 137; // 136 — склад-склад (ПВЗ), 137 — дверь-дверь
      // вес и габариты конкретного товара (если не передали — берём значения по умолчанию)
      const num = (v: string | null, min: number, max: number, def: number) => {
        const n = Number(v);
        return Number.isFinite(n) && n >= min && n <= max ? Math.round(n) : def;
      };
      const pack = [
        num(url.searchParams.get('w'), 100, 50000, PARCEL[0]),
        num(url.searchParams.get('l'), 1, 200, PARCEL[1]),
        num(url.searchParams.get('a'), 1, 200, PARCEL[2]),
        num(url.searchParams.get('b'), 1, 200, PARCEL[3]),
      ];
      const date = new Date(Date.now() + 86400000);
      const day = date.toISOString().slice(0, 10);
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
      if (!r.ok) return json({ error: 'cdek', status: r.status }, 502);
      const res = await r.json();
      if (Array.isArray(res.errors) && res.errors.length) {
        return json({ error: 'cdek', message: res.errors[0]?.message ?? '' }, 502);
      }
      return json({
        sum: Math.round(res.total_sum ?? res.delivery_sum ?? 0),
        daysMin: res.period_min ?? 0,
        daysMax: res.period_max ?? 0,
        tariff,
      });
    }

    return json({ error: 'action', message: 'Неизвестное действие' }, 400);
  } catch {
    return json({ error: 'upstream' }, 502);
  }
});
