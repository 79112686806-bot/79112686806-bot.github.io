// Оформление покупки курса.
// Новый покупатель: создаём аккаунт с паролем, который он придумал на сайте.
// Уже вошедший пользователь: покупка идёт на его аккаунт.
// Затем создаём заказ. В демо-режиме (DEMO_PAYMENTS=true) заказ сразу считается
// оплаченным: курс открывается и уходит итоговое письмо с логином (без пароля).
//
// Секреты функции (Edge Functions → Secrets):
//   DEMO_PAYMENTS  — 'true' — демо без оплаты. С ЮKassa — удалить или поставить 'false'.
//   YOOKASSA_SHOP_ID, YOOKASSA_SECRET_KEY — ключи магазина ЮKassa (тестового или боевого)
//   SITE_URL       — адрес сайта для ссылки в письме
//   RESEND_API_KEY — ключ Resend; без него письмо не отправляется
//   EMAIL_FROM     — отправитель, например «Инженерный клуб <noreply@engineeringclub.ru>»
//   EMAIL_REPLY_TO — куда приходят ответы на письмо (по умолчанию почта клуба из site-info.json)
// SUPABASE_URL и SUPABASE_SERVICE_ROLE_KEY Supabase подставляет сам.

import { createClient } from 'npm:@supabase/supabase-js@2';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
const fail = (error: string, message: string, status = 400) => json({ error, message }, status);

const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const DEMO = Deno.env.get('DEMO_PAYMENTS') === 'true';
const SITE_URL = Deno.env.get('SITE_URL') ?? 'http://localhost:3000';

const clean = (v: unknown, max = 200) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return fail('method', 'Метод не поддерживается', 405);

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return fail('bad_request', 'Неверный запрос');
  }

  // Оплата возможна только после принятия оферты и согласия на обработку персональных данных
  if (body.offer_accepted !== true) {
    return fail('offer_required', 'Чтобы продолжить, примите условия оферты и дайте согласие на обработку персональных данных');
  }

  const parentName = clean(body.parent_name);
  const contact = clean(body.contact);

  const { data: course } = await admin
    .from('courses')
    .select('id, title, price, status')
    .eq('slug', clean(body.course_slug, 50))
    .maybeSingle();
  if (!course || course.status !== 'available') {
    return fail('course_unavailable', 'Этот курс пока недоступен для покупки');
  }

  // Что покупают: пробное занятие, блоки и темы или весь курс. Сумму считает база (quote_order),
  // цену из браузера не берём.
  const kind = body.kind === 'trial' || body.kind === 'custom' || body.kind === 'light' ? body.kind : 'full';
  const ids = (v: unknown) => (Array.isArray(v) ? v.map(Number).filter((n) => Number.isInteger(n) && n > 0).slice(0, 200) : []);
  const moduleIds = kind === 'custom' ? ids(body.module_ids) : [];
  const lessonIds = kind === 'custom' ? ids(body.lesson_ids) : [];
  const quote = async (uid: string | null) => {
    const { data, error } = await admin.rpc('quote_order', {
      p_user_id: uid, p_course_id: course.id, p_kind: kind, p_module_ids: moduleIds, p_lesson_ids: lessonIds,
    });
    if (error) {
      console.error('quote_order', error);
      return { error: 'server' } as { amount?: number; lesson_ids?: number[] | null; error: string | null };
    }
    return (data && data[0]) || { error: 'server' };
  };
  const QUOTE_ERRORS: Record<string, [string, number]> = {
    already_full: ['Этот курс уже полностью открыт в вашем личном кабинете', 409],
    trial_used: ['Пробное занятие доступно только при первой покупке курса', 409],
    module_partially_owned: ['Часть тем этого блока у вас уже куплена — выберите оставшиеся темы по отдельности', 409],
    nothing_selected: ['Выберите блоки или темы', 400],
    bad_module: ['Блок не найден — обновите страницу', 400],
    no_lessons: ['В курсе пока нет тем', 400],
    course_unavailable: ['Этот курс пока недоступен для покупки', 400],
  };
  const quoteFail = (code: string) => {
    const [message, status] = QUOTE_ERRORS[code] ?? ['Не удалось рассчитать стоимость', 500];
    return fail(code, message, status);
  };

  // Кто покупает: вошедший пользователь или новый аккаунт
  let userId: string | null = null;
  let email = '';
  const token = req.headers.get('Authorization')?.replace(/^Bearer\s+/i, '');
  if (token) {
    const { data } = await admin.auth.getUser(token);
    if (data?.user) {
      userId = data.user.id;
      email = data.user.email ?? '';
    }
  }

  if (!userId) {
    email = clean(body.email, 254).toLowerCase();
    const password = typeof body.password === 'string' ? body.password : '';
    if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email)) return fail('bad_email', 'Проверьте email');
    if (password.length < 8 || password.length > 72) {
      return fail('weak_password', 'Пароль должен быть от 8 до 72 символов');
    }
    // проверяем выбор до создания аккаунта, чтобы не создавать его зря
    const pre = await quote(null);
    if (pre.error) return quoteFail(pre.error);

    const { data, error } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { parent_name: parentName, contact },
    });
    if (error) {
      if (error.code === 'email_exists' || /already/i.test(error.message)) {
        return fail('already_registered', 'Аккаунт с этим email уже есть — войдите, чтобы продолжить', 409);
      }
      if (error.code === 'weak_password') return fail('weak_password', 'Пароль слишком простой — придумайте посложнее');
      console.error('createUser', error);
      return fail('server', 'Не удалось создать аккаунт', 500);
    }
    userId = data.user.id;
  }

  const q = await quote(userId);
  if (q.error) return quoteFail(q.error);

  // Доп. товары к курсу: цену и наличие берём из базы, не из браузера.
  const addonIds = ids(body.addons);
  const addons: { id: number; title: string; price: number; qty: number }[] = [];
  let addonsTotal = 0;
  if (addonIds.length) {
    const { data: list, error } = await admin.from('products').select('id,title,price,stock,is_published,course_id').in('id', addonIds);
    if (error) {
      console.error('addons', error);
      return fail('server', 'Не удалось проверить товары в заказе', 500);
    }
    for (const p of list ?? []) {
      if (!p.is_published || p.course_id !== course.id) continue;
      if ((p.stock ?? 0) < 1) return fail('out_of_stock', `Товара «${p.title}» нет в наличии`, 409);
      addons.push({ id: p.id, title: p.title, price: p.price ?? 0, qty: 1 });
    }
    addonsTotal = addons.reduce((n, a) => n + a.price * a.qty, 0);
  }
  const address = clean(body.address, 300);
  if (addons.length && address.length < 10) return fail('address_required', 'Укажите адрес доставки — в заказе есть товары', 400);
  const total = (q.amount ?? 0) + addonsTotal;

  const { data: order, error: orderError } = await admin
    .from('orders')
    .insert({
      user_id: userId, course_id: course.id, amount: total, provider: DEMO ? 'demo' : 'yookassa',
      kind, items: { module_ids: moduleIds, lesson_ids: q.lesson_ids ?? [], addons, ...(addons.length ? { address } : {}) },
      address: addons.length ? address : null,
      offer_accepted_at: new Date().toISOString(),
    })
    .select('id')
    .single();
  if (orderError) {
    console.error('order', orderError);
    return fail('server', 'Не удалось создать заказ', 500);
  }

  // ЮKassa: создаём платёж с чеком (54-ФЗ, «Чеки от ЮKassa») и отдаём сайту ссылку на страницу оплаты.
  // Заказ откроется функцией yookassa — по уведомлению ЮKassa или когда покупатель вернётся на сайт.
  if (!DEMO) {
    const shop = Deno.env.get('YOOKASSA_SHOP_ID'), key = Deno.env.get('YOOKASSA_SECRET_KEY');
    const amount = total;
    if (!shop || !key || amount <= 0) {
      console.error('yookassa: нет ключей или сумма 0', amount);
      return fail('payments_disabled', 'Оплата временно недоступна — напишите нам', 503);
    }
    const what = kind === 'trial' ? 'пробное занятие' : kind === 'custom' ? `модули (${(q.lesson_ids ?? []).length})` : 'весь курс';
    const desc = `Онлайн-курс «${course.title}»: ${what}`.slice(0, 128);
    const value = amount.toFixed(2);
    const courseAmount = (q.amount ?? 0);
    const receiptItems = [
      ...(courseAmount > 0 ? [{
        description: desc, quantity: '1.00', amount: { value: courseAmount.toFixed(2), currency: 'RUB' },
        vat_code: 1, payment_mode: 'full_payment', payment_subject: 'service',
      }] : []),
      ...addons.map((a) => ({
        description: a.title.slice(0, 128), quantity: a.qty.toFixed(2),
        amount: { value: (a.price * a.qty).toFixed(2), currency: 'RUB' },
        vat_code: 1, payment_mode: 'full_payment', payment_subject: 'commodity',
      })),
    ];
    const res = await fetch('https://api.yookassa.ru/v3/payments', {
      method: 'POST',
      headers: { Authorization: 'Basic ' + btoa(shop + ':' + key), 'Idempotence-Key': order.id, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        amount: { value, currency: 'RUB' },
        capture: true,
        confirmation: { type: 'redirect', return_url: `${SITE_URL}/?pay=${order.id}` },
        description: desc,
        metadata: { order_id: order.id },
        receipt: {
          customer: { email },
          tax_system_code: 3, // УСН «доходы минус расходы»
          items: receiptItems,
        },
      }),
    });
    const p = await res.json().catch(() => ({}));
    if (!res.ok || !p.confirmation?.confirmation_url) {
      console.error('yookassa create', res.status, p);
      await admin.from('orders').update({ status: 'canceled' }).eq('id', order.id);
      return fail('payment_create', 'Не удалось перейти к оплате. Попробуйте ещё раз или напишите нам', 502);
    }
    await admin.from('orders').update({ provider_payment_id: p.id }).eq('id', order.id);
    return json({ ok: true, confirmation_url: p.confirmation.confirmation_url, order_id: order.id });
  }

  const { error: paidError } = await admin.rpc('mark_order_paid', { p_order_id: order.id });
  if (paidError) {
    console.error('mark_order_paid', paidError);
    return fail('server', 'Не удалось открыть курс', 500);
  }

  try {
    const what = kind === 'trial' ? 'пробное занятие' : kind === 'custom' ? `выбранные модули (${(q.lesson_ids ?? []).length})` : 'весь курс и набор для исследований';
    await sendWelcomeEmail(email, course.title, what);
  } catch (e) {
    console.error('email', e); // курс уже открыт — ошибку письма покупателю не показываем
  }
  return json({ ok: true, demo: true });
});

async function sendWelcomeEmail(to: string, courseTitle: string, what: string) {
  const key = Deno.env.get('RESEND_API_KEY');
  if (!key) {
    console.log('RESEND_API_KEY не задан — письмо не отправлено');
    return;
  }
  const from = Deno.env.get('EMAIL_FROM') ?? 'Инженерный клуб <onboarding@resend.dev>';
  // у noreply@ нет почтового ящика — ответы родителей уходят на почту клуба
  const replyTo = Deno.env.get('EMAIL_REPLY_TO') ?? 'engineeringclub@yandex.com';
  const html = `
<h2>Добро пожаловать в Инженерный клуб!</h2>
<p>Оплата прошла: курс «${escapeHtml(courseTitle)}», ${escapeHtml(what)}. Доступ открыт в личном кабинете.</p>
<p><b>Логин для входа:</b> ${escapeHtml(to)}<br>
<b>Пароль:</b> тот, который вы придумали при оформлении.</p>
<p><a href="${SITE_URL}">Перейти на сайт</a> → «Личный кабинет».</p>
<p>Забыли пароль? В окне входа нажмите «Забыли пароль?» — пришлём ссылку для нового.</p>
<p>Есть вопрос? Просто ответьте на это письмо — мы прочитаем и поможем.</p>`;

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from, to, reply_to: replyTo, subject: 'Доступ к курсу открыт — Инженерный клуб', html }),
  });
  if (!res.ok) throw new Error(`Resend ${res.status}: ${await res.text()}`);
}
