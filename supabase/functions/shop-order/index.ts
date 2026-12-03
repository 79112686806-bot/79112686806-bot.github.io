// Заказ товара с доставкой СДЭК: сумма = цена товара + доставка, платёж — ЮKassa.
// Секреты функции (Edge Functions → Secrets):
//   YOOKASSA_SHOP_ID, YOOKASSA_SECRET_KEY — магазин ЮKassa (как у checkout)
//   SITE_URL        — адрес сайта для возврата после оплаты
//   CDEK_ACCOUNT, CDEK_SECURE_PASSWORD, CDEK_API_URL — ключи СДЭК (как у функции cdek)
//   CDEK_FROM_CITY  — откуда шлём (код города СДЭК, по умолчанию 137 — Санкт-Петербург)
// Проверку JWT можно выключить: заказ создаёт любой посетитель, персональные данные
// попадают только в service-role таблицу.
import { createClient } from 'npm:@supabase/supabase-js@2';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json; charset=utf-8' } });
const fail = (error: string, message: string, status = 400) => json({ error, message }, status);

const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const SHOP = Deno.env.get('YOOKASSA_SHOP_ID') ?? '';
const KEY = Deno.env.get('YOOKASSA_SECRET_KEY') ?? '';
const SITE_URL = Deno.env.get('SITE_URL') ?? 'http://localhost:3000';
const CDEK_API = (Deno.env.get('CDEK_API_URL') ?? 'https://api.cdek.ru/v2').replace(/\/+$/, '');
const CDEK_ACCOUNT = Deno.env.get('CDEK_ACCOUNT') ?? '';
const CDEK_SECRET = Deno.env.get('CDEK_SECURE_PASSWORD') ?? '';
const FROM_CITY = Number(Deno.env.get('CDEK_FROM_CITY') ?? 137);

const clean = (v: unknown, max = 200) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
// телефон для чека: +7XXXXXXXXXX
const phone = (v: string) => {
  const d = v.replace(/\D/g, '');
  if (d.length === 11 && d[0] === '8') return '+7' + d.slice(1);
  if (d.length === 11 && d[0] === '7') return '+' + d;
  if (d.length === 10) return '+7' + d;
  return '';
};

let cdekToken = { value: '', until: 0 };
async function cdekAuth() {
  if (cdekToken.value && Date.now() < cdekToken.until) return cdekToken.value;
  const r = await fetch(`${CDEK_API}/oauth/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'client_credentials', client_id: CDEK_ACCOUNT, client_secret: CDEK_SECRET }),
  });
  if (!r.ok) throw new Error('cdek_auth');
  const j = await r.json();
  cdekToken = { value: j.access_token, until: Date.now() + Math.max(60, (j.expires_in ?? 3600) - 90) * 1000 };
  return cdekToken.value;
}

// Стоимость доставки считает сервер — сумму с сайта не принимаем
async function delivery(cityCode: number, toPvz: boolean, parcel: number[]) {
  const t = await cdekAuth();
  const tariff = toPvz ? 136 : 137;
  const day = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  const r = await fetch(`${CDEK_API}/calculator/tariff`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${t}`, 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      type: 1,
      date: `${day}T00:00:00+0300`,
      currency: 1,
      tariff_code: tariff,
      from_location: { code: FROM_CITY },
      to_location: { code: cityCode },
      packages: [{ weight: parcel[0], length: parcel[1], width: parcel[2], height: parcel[3] }],
    }),
  });
  if (!r.ok) throw new Error('cdek_calc_' + r.status);
  const j = await r.json();
  if (Array.isArray(j.errors) && j.errors.length) throw new Error('cdek_calc');
  return { sum: Math.round(Number(j.total_sum ?? 0)), days: Number(j.period_max ?? 0), tariff };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return fail('method', 'Метод не поддерживается', 405);

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return fail('bad_request', 'Неверный запрос');
  }
  if (body.offer_accepted !== true) {
    return fail('offer_required', 'Примите условия оферты и согласие на обработку данных');
  }
  if (!SHOP || !KEY) return fail('payments_disabled', 'Оплата временно недоступна — напишите нам', 503);

  const productId = Number(body.product_id);
  const cityCode = Number(body.city_code);
  const contact = clean(body.contact, 200);
  const name = clean(body.name, 100);
  const email = clean(body.email, 120);
  const tel = phone(contact);
  const emailOk = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email);
  if (!productId || !cityCode) return fail('bad_request', 'Выберите город доставки');
  if (!tel) return fail('phone_required', 'Укажите телефон — он нужен для чека и доставки');

  const { data: product } = await admin
    .from('products')
    .select('id, title, price, stock, is_published, weight, length, width, height')
    .eq('id', productId)
    .maybeSingle();
  if (!product || !product.is_published || product.price == null) return fail('product', 'Товар недоступен');
  if (product.stock === 0) return fail('stock', 'Товара нет в наличии');

  const parcel = [
    Math.max(100, Number(product.weight) || 1500),
    Math.max(1, Number(product.length) || 30),
    Math.max(1, Number(product.width) || 20),
    Math.max(1, Number(product.height) || 15),
  ];

  let deliv;
  try {
    deliv = await delivery(cityCode, !!clean(body.pvz_code, 40), parcel);
  } catch (e) {
    console.error('delivery', e);
    return fail('delivery', 'Не удалось посчитать доставку. Попробуйте другой город или напишите нам', 502);
  }

  const price = Math.round(Number(product.price));
  const amount = price + deliv.sum;

  const { data: order, error: orderError } = await admin
    .from('product_orders')
    .insert({
      product_id: product.id,
      title: product.title,
      price,
      delivery_sum: deliv.sum,
      amount,
      name: name || null,
      contact,
      city: clean(body.city, 120) || null,
      city_code: cityCode,
      pvz_code: clean(body.pvz_code, 40) || null,
      address: clean(body.address, 300) || null,
      status: 'pending',
      provider: 'yookassa',
    })
    .select('id')
    .single();
  if (orderError || !order) {
    console.error('order', orderError);
    return fail('order', 'Не удалось создать заказ', 500);
  }

  const receipt = {
    // чек уйдёт на почту, если покупатель её указал, иначе на телефон
    customer: emailOk ? { email, phone: tel } : { phone: tel },
    items: [
      {
        description: product.title.slice(0, 128),
        quantity: '1.00',
        amount: { value: price.toFixed(2), currency: 'RUB' },
        vat_code: 1,
        payment_mode: 'full_payment',
        payment_subject: 'commodity',
      },
      {
        description: 'Доставка СДЭК',
        quantity: '1.00',
        amount: { value: deliv.sum.toFixed(2), currency: 'RUB' },
        vat_code: 1,
        payment_mode: 'full_payment',
        payment_subject: 'service',
      },
    ],
  };

  const res = await fetch('https://api.yookassa.ru/v3/payments', {
    method: 'POST',
    headers: {
      Authorization: 'Basic ' + btoa(SHOP + ':' + KEY),
      'Idempotence-Key': order.id,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      amount: { value: amount.toFixed(2), currency: 'RUB' },
      capture: true,
      description: `Заказ товара: ${product.title}`.slice(0, 128),
      confirmation: { type: 'redirect', return_url: `${SITE_URL}/?goods_pay=${order.id}` },
      metadata: { order_id: order.id, kind: 'product' },
      receipt,
    }),
  });
  const p = await res.json().catch(() => null);
  if (!res.ok || !p?.confirmation?.confirmation_url) {
    console.error('payment', res.status, p);
    await admin.from('product_orders').update({ status: 'canceled' }).eq('id', order.id);
    return fail('payment_create', 'Не удалось перейти к оплате. Попробуйте ещё раз или напишите нам', 502);
  }
  await admin.from('product_orders').update({ provider_payment_id: p.id }).eq('id', order.id);

  return json({ ok: true, confirmation_url: p.confirmation.confirmation_url, order_id: order.id, amount });
});
