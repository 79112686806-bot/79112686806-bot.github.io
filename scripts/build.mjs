// Сборка сайта в dist/:
//  - копирует страницы и файлы, создаёт config.js с публичными ключами Supabase;
//  - для поисковиков создаёт готовые HTML-страницы разделов и курсов
//    (/programmy/, /kak-prohodyat-zanyatiya/, /kursy/<slug>/) со своими title,
//    description, заголовками и разметкой Schema.org;
//  - создаёт robots.txt, а при заданном SITE_URL — sitemap.xml и канонические адреса.
// Локально переменные берутся из .env, на Vercel — из настроек проекта.
// В config.js попадают ТОЛЬКО публичные ключи — service role сюда не добавлять.

import { readFileSync, writeFileSync, mkdirSync, rmSync, copyFileSync, cpSync, existsSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
require('../course-page.js'); // шаблоны кладут функции в globalThis (общие файлы для браузера и сборки)
require('../home-blocks.js');
require('../memo.js');
require('../programs.js');
const { coursePageHtml, coursePageStats, HomeBlocks, Memo, programsTreeHtml, programPageHtml, programPath, projectFaq } = globalThis;

const FILES = ['admin.html', 'tutor.html', 'avatar3d.html', 'research-demo.html', 'research-frict.html', 'research-size.html', 'research-strength.html', 'research-motors.html', 'research-lab.html', 'research-shapes.html', 'research-measure.html', 'lab-air.js', 'lab-air-parts.js', 'research-air.html', 'lab-air-demo.html', 'sb-client.js', 'chat.js', 'support.js', 'hero.js', 'path.js', 'world.js', 'shop.js', 'garage.js', 'parts3d.js', 'paper.css', 'city.js', 'brain.js', 'sw.js', 'admin.webmanifest', 'course-page.js', 'programs.js', 'episode.js', 'home-blocks.js', 'memo.js', 'research.js', 'favicon.svg', 'lab-car.js', 'cabinet-tour.js', 'parents-letter.js'];

// Данные продавца — индивидуального предпринимателя (site-info.json) — для документов и подвала. Пустое поле → заметная пометка.
const INFO = JSON.parse(readFileSync('site-info.json', 'utf8'));
if (INFO.address) INFO.address = INFO.address.replace(/,\s*д\.\s*42(?:,\s*лит\.\s*А)?,\s*кв\.\s*(?:154|203)\s*$/iu, '');
const INFO_LABELS = { legalName: 'Фамилия Имя Отчество', legalNameDat: 'Фамилии Имени Отчеству (кому)', legalShort: 'Фамилия И. О.', inn: 'ИНН', ogrnip: 'ОГРНИП', address: 'юридический адрес', email: 'электронная почта', phone: 'телефон', workHours: 'режим работы', docsDate: 'дата редакции', brand: 'название' };
const infoValue = (k) => (k === 'status' ? 'индивидуальный предприниматель' : INFO[k] ? String(INFO[k]).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]) : `<mark class="todo">[${INFO_LABELS[k] || k}]</mark>`);
function requisitesHtml() {
  const rows = [['Продавец', 'legalName'], ['Статус', 'status'], ['ИНН', 'inn'], ['ОГРНИП', 'ogrnip'], ['Юридический адрес', 'address'], ['Электронная почта', 'email'], ['Телефон', 'phone']];
  const bank = ['bankName', 'bankAccount', 'bankCorr', 'bankBik'].some((k) => INFO[k])
    ? [['Банк', 'bankName'], ['Расчётный счёт', 'bankAccount'], ['Корр. счёт', 'bankCorr'], ['БИК', 'bankBik']] : [];
  return `<table class="req-table"><tbody>${[...rows, ...bank].map(([t, k]) => `<tr><th>${t}</th><td>${infoValue(k)}</td></tr>`).join('')}</tbody></table>`;
}
const fillInfo = (html) => html.replace(/\{\{(\w+)\}\}/g, (m, k) => (k === 'requisites' ? requisitesHtml() : infoValue(k)));

// Документы для работы сайта в РФ (тексты — docs/*.html). Кроме контактов — закрыты от индексации:
// одинаковые по смыслу юридические тексты считаются малоценными страницами.
const DOCS = [
  { path: '/kontakty/', file: 'kontakty', title: 'Контакты и реквизиты', index: true,
    description: 'Контакты инженерного клуба для школьников 9+ лет: электронная почта, телефон, режим работы и реквизиты.' },
  { path: '/dokumenty/oferta/', file: 'oferta', title: 'Публичная оферта' },
  { path: '/dokumenty/polzovatelskoe-soglashenie/', file: 'polzovatelskoe-soglashenie', title: 'Пользовательское соглашение' },
  { path: '/dokumenty/politika-konfidencialnosti/', file: 'politika-konfidencialnosti', title: 'Политика обработки персональных данных' },
  { path: '/dokumenty/soglasie-na-obrabotku/', file: 'soglasie-na-obrabotku', title: 'Согласие на обработку персональных данных' },
  { path: '/dokumenty/oplata-i-vozvrat/', file: 'oplata-i-vozvrat', title: 'Оплата, получение услуги и возврат' },
];
const OUT = 'dist';
const SITE_NAME = 'Инженерный клуб';

function loadDotEnv(path) {
  if (!existsSync(path)) return;
  const text = readFileSync(path, 'utf8').replace(/^\uFEFF/, '');
  for (const line of text.split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
    if (!m) continue;
    const value = m[2].replace(/^(['"])(.*)\1$/, '$2');
    if (process.env[m[1]] === undefined) process.env[m[1]] = value;
  }
}

loadDotEnv('.env');

const url = (process.env.NEXT_PUBLIC_SUPABASE_URL || '').trim().replace(/\/+$/, '');
const key = (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || '').trim();
if (!url || !key) {
  console.error('Не заданы NEXT_PUBLIC_SUPABASE_URL и/или NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (.env или настройки Vercel).');
  process.exit(1);
}
// Адрес сайта (https://домен) — для канонических ссылок и sitemap.xml. Можно не задавать.
const SITE_URL = (process.env.SITE_URL || '').replace(/\/+$/, '');
// Необязательный адрес прокси Supabase на своём сервере (например, https://сайт/sb).
// Если задан, браузер обращается к Supabase только через этот адрес, а не напрямую к *.supabase.co.
const SUPABASE_PROXY_URL = (() => {
  const explicit = (process.env.SUPABASE_PROXY_URL || '').trim().replace(/\/+$/, '');
  const pathPart = (process.env.SUPABASE_PROXY_PATH || '').trim().replace(/^\/+|\/+$/g, '');
  if (explicit && pathPart) throw new Error('Задайте только одно: SUPABASE_PROXY_URL или SUPABASE_PROXY_PATH');
  if (explicit) return explicit;
  if (!pathPart) return '';
  if (!SITE_URL) throw new Error('Для SUPABASE_PROXY_PATH нужен SITE_URL (https://ваш-домен)');
  return `${SITE_URL}/${pathPart}`;
})();
// Бакеты, файлы которых лежат уже на VPS (отдаются через /media/* сервисом на сервере).
// Например: LOCAL_MEDIA_BUCKETS=episodes.
const LOCAL_MEDIA_BUCKETS = String(process.env.LOCAL_MEDIA_BUCKETS || '').split(',').map((s) => s.trim()).filter(Boolean);
const LOCAL_MEDIA_BASE = String(process.env.LOCAL_MEDIA_BASE || '/media').trim().replace(/\/+$/, '') || '/media';
// Абсолютные ссылки на файлы Supabase могли сохраниться в базе (старые фото товаров).
// В готовых страницах и JSON-LD сразу заменяем их на прокси, чтобы браузер не шёл на *.supabase.co.
function rewriteNativeUrls(value) {
  if (!SUPABASE_PROXY_URL) return value;
  if (typeof value === 'string') return value.split(url).join(SUPABASE_PROXY_URL);
  if (Array.isArray(value)) return value.map(rewriteNativeUrls);
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, rewriteNativeUrls(v)]));
  return value;
}
// NOINDEX=1 — тестовая копия сайта (например, *.vercel.app): поисковикам индексировать запрещено
const NOINDEX = process.env.NOINDEX === '1';

const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
// короткий анонс описания товара (полный текст — в окне «Подробнее» по кнопке)
const descTeaser = (t, n = 220) => {
  const first = String(t || '').replace(/\r/g, '').split(/\n\s*\n/)[0]
    .replace(/^#{1,3}\s+/gm, '').replace(/^[-—•]\s+/gm, '').replace(/\*\*/g, '').replace(/\s+/g, ' ').trim();
  return first.length > n ? first.slice(0, n).replace(/\s+\S*$/, '') + '…' : first;
};
const abs = (path) => (SITE_URL ? SITE_URL + path : null);
const cut = (t, n) => (t.length <= n ? t : t.slice(0, n - 1).replace(/\s+\S*$/, '') + '…');
// поисковики показывают ~60 знаков заголовка и ~160 знаков описания — длиннее обрезают на полуслове
const TITLE_MAX = 65, DESC_MAX = 160;
const fitTitle = (...variants) => variants.find((t) => t.length <= TITLE_MAX) || variants[variants.length - 1];

// ---------- Курсы из базы (публичные данные каталога) ----------
async function loadCourses() {
  const program = (s) => `modules(sort,title,lessons(sort,title,${s ? 'summary,' : ''}research_task))`;
  const prices = 'id,slug,title,subtitle,description,price,price_trial,price_trial_base,price_block,price_lesson,status,sort';
  // с вариантами цен и кратким содержанием модулей; если миграции ещё не выполнены — без них (цены возьмутся по умолчанию)
  for (const [fields, s] of [[prices, 1], [prices, 0], ['id,slug,title,subtitle,description,price,status,sort', 0]]) {
    try {
      const res = await fetch(`${url}/rest/v1/courses?select=${fields},${program(s)}&order=sort`, { headers: { apikey: key } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return rewriteNativeUrls(await res.json());
    } catch (e) {
      console.warn('⚠ Не удалось получить курсы из Supabase' + (s ? ' с кратким содержанием модулей — пробую без него' : fields.includes('price_trial') ? ' с вариантами цен — пробую без них' : ' — страницы курсов не созданы') + ':', e.message);
    }
  }
  return [];
}

// ---------- Видео и одобренные отзывы для главной (публичные данные) ----------
async function loadPublic(path) {
  try {
    const res = await fetch(`${url}/rest/v1/${path}`, { headers: { apikey: key } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return rewriteNativeUrls(await res.json());
  } catch (e) {
    console.warn(`⚠ Не удалось получить ${path.split('?')[0]}:`, e.message, '(таблица ещё не создана?)');
    return [];
  }
}


// ---------- Страница товара /tovary/<slug>/ ----------
function productPageHtml(p) {
  const imgs = (Array.isArray(p.images) && p.images.length ? p.images : p.image_url ? [p.image_url] : []).filter(Boolean);
  const main = imgs.length
    ? `<img src="${esc(imgs[0])}" alt="${esc(p.title)}" id="pMainImg" loading="lazy">`
    : '<div class="pnoimg">Фото скоро появится</div>';
  const thumbs = imgs.length > 1
    ? `<div class="p-thumbs">${imgs.map((u, i) => `<button type="button" class="${i === 0 ? 'on' : ''}" aria-label="Фото ${i + 1}" onclick="productThumb(this,'${esc(u)}')"><img src="${esc(u)}" alt="" loading="lazy"></button>`).join('')}</div>`
    : '';
  const price = p.price != null ? Number(p.price).toLocaleString('ru-RU') + ' ₽' : 'Цена по запросу';
  const old = p.old_price ? ` <s>${Number(p.old_price).toLocaleString('ru-RU')} ₽</s>` : '';
  const stock = p.stock > 0 ? 'Есть в наличии' : 'Нет в наличии — спросите, когда будет';
  const fullDesc = p.description || '';
  const descHtml = fullDesc
    ? `<p class="pdesc">${esc(descTeaser(fullDesc, 240))}</p><button type="button" class="btn p-more" onclick="productDesc()">Подробнее</button>`
    : '';
  const descTpl = fullDesc ? `<template id="pdesc">${esc(fullDesc)}</template>` : '';
  return `<nav class="crumbs" aria-label="Навигация"><a href="/">Главная</a> › <a href="/tovary/">Товары</a> › <span>${esc(p.title)}</span></nav>
<div class="p-page"><div class="p-media">${main}${thumbs}</div><div class="p-info">
${p.category ? `<span class="gcat">${esc(p.category)}</span>` : ''}<h1 class="course-title">${esc(p.title)}</h1>
${descHtml}
<div class="pprice">${price}${old}</div><p class="pstock">${stock}</p>
<div class="p-actions"><button type="button" class="btn primary" onclick="orderProduct(${p.id},${JSON.stringify(p.title).replace(/"/g, '&quot;')},${p.price ?? 'null'},${p.weight || 1500},${p.length || 30},${p.width || 20},${p.height || 15},${JSON.stringify(imgs[0] || '').replace(/"/g, '&quot;')})">Купить</button><a class="btn" href="/tovary/">Все товары</a></div>
<p class="note">Доставка СДЭК: выберем пункт выдачи и рассчитаем стоимость после оформления.</p>
${descTpl}
</div></div>`;
}
// ---------- SEO-блок <head> ----------
// hide=true — страница закрыта от индексации (малоценная: черновой курс без программы, документы)
function seoHead({ title, description, path, jsonld, hide }) {
  const u = abs(path);
  return `<!--seo-->
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="robots" content="${NOINDEX ? 'noindex, nofollow' : hide ? 'noindex, follow' : 'index, follow'}">
${u ? `<link rel="canonical" href="${u}">\n<meta property="og:url" content="${u}">\n` : ''}<meta property="og:type" content="website">
<meta property="og:site_name" content="${SITE_NAME}">
<meta property="og:locale" content="ru_RU">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
${SITE_URL ? `<meta property="og:image" content="${SITE_URL}/assets/og.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">\n` : ''}<meta name="twitter:card" content="summary">
${(jsonld || []).map((j) => `<script type="application/ld+json">${JSON.stringify(j).replace(/</g, '\\u003c')}</script>`).join('\n')}
<!--/seo-->`;
}

const organization = {
  '@context': 'https://schema.org',
  '@type': 'EducationalOrganization',
  name: SITE_NAME,
  description: 'Онлайн-занятия по инженерному мышлению для школьников 9+ лет: исследования, опыты и собственные проекты с преподавателем.',
  ...(SITE_URL ? { url: SITE_URL + '/', logo: SITE_URL + '/favicon.svg' } : {}),
  areaServed: 'RU',
  availableLanguage: 'ru',
};
const breadcrumbs = (items) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: items.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, ...(abs(path) ? { item: abs(path) } : {}) })),
});

// ---------- Программы «Путь инженера» (content/programs.json) ----------
// Один источник данных: дерево на /programmy/ и отдельные страницы тем /temy/<адрес>/.
// Цены здесь только для показа — оплату считает сервер (courses.price* в базе).
const PROGRAMS = (() => {
  try {
    return JSON.parse(readFileSync('content/programs.json', 'utf8'));
  } catch (e) {
    console.warn('⚠ content/programs.json не прочитан — каталог программ останется прежним:', e.message);
    return [];
  }
})();
// «от 30 000 до 150 000 ₽» → 30000 (первое число — нижняя граница)
const money = (s) => Number((String(s || '').match(/\d[\d\s]*/) || [''])[0].replace(/[^\d]/g, '')) || 0;

// Значок программы — встроенный SVG: по наведению линии дорисовываются (нужен pathLength у фигур)
function programSvg(slug) {
  try {
    const svg = readFileSync(`assets/programs/${slug}.svg`, 'utf8').trim().replace(/<\?xml[^>]*\?>\s*/, '');
    return svg.replace(/<(path|circle|rect|line|ellipse|polyline|polygon)\b/gi, '<$1 pathLength="1"');
  } catch (e) {
    console.warn('⚠ не прочитан значок программы', slug, '—', e.message);
    return '';
  }
}
PROGRAMS.forEach((p) => { p.svg = programSvg(p.slug); });

// ---------- Страницы ----------
function pageHtml(template, { head, show, courseBody, courseSlug, docBody, docPath, topicBody, topicPath, productBody, productPath }) {
  let h = template.replace(/<!--seo-->[\s\S]*?<!--\/seo-->/, head);
  if (show !== 'home') {
    h = h.replace('<main id="homePage">', '<main id="homePage" style="display:none">');
    h = h.replace(`id="${show}Page" style="display:none"`, `id="${show}Page"`);
  }
  if (courseBody) h = h.replace('<div id="coursePageBody"></div>', `<div id="coursePageBody" data-slug="${esc(courseSlug)}">${courseBody}</div>`);
  if (docBody) h = h.replace('<div id="docBody" class="doc"></div>', `<div id="docBody" class="doc" data-path="${esc(docPath)}">${docBody}</div>`);
  if (topicBody) h = h.replace('<div id="topicBody" data-path=""></div>', `<div id="topicBody" data-path="${esc(topicPath)}">${topicBody}</div>`);
  if (productBody) h = h.replace('<div id="productBody" data-path=""></div>', `<div id="productBody" data-path="${esc(productPath)}">${productBody}</div>`);
  // один H1 на страницу: заголовки скрытых разделов становятся H2 (стили у них те же).
  // Скрипты прячем: в их строках тоже бывает <h1>, и замена ломала HTML, который рисуется на лету.
  const scripts = [];
  h = h.replace(/<script\b[\s\S]*?<\/script>/gi, (m) => {
    scripts.push(m);
    return `\u0000S${scripts.length - 1}\u0000`;
  });
  h = h.replace(/<h1([\s>][\s\S]*?)<\/h1>/g, (m, rest, off, all) => {
    const before = all.slice(0, off);
    const i = Math.max(before.lastIndexOf('<main id="homePage"'), before.lastIndexOf('<section class="section page"'));
    return i >= 0 && /display:none/.test(all.slice(i, all.indexOf('>', i))) ? `<h2${rest}</h2>` : m;
  });
  h = h.replace(/\u0000S(\d+)\u0000/g, (m, i) => scripts[+i]);
  return h;
}

// Частые вопросы с главной → разметка FAQPage (ответы могут показываться прямо в выдаче)
function faqJsonLd(template) {
  const strip = (t) => t.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
  const items = [...template.matchAll(/<details class="faq-item"><summary>([\s\S]*?)<\/summary><div class="faq-a">([\s\S]*?)<\/div><\/details>/g)];
  return items.length ? {
    '@context': 'https://schema.org', '@type': 'FAQPage',
    mainEntity: items.map(([, q, a]) => ({ '@type': 'Question', name: strip(q), acceptedAnswer: { '@type': 'Answer', text: strip(a) } })),
  } : null;
}

function catalogGrid(courses) {
  // Каталог в готовом HTML (для поисковиков); на сайте скрипт заменит его карточками с иконками
  return courses.map((c, i) => `<a class="course" href="/kursy/${esc(c.slug)}/"><span class="num">${String(i + 1).padStart(2, '0')}</span><h3>${esc(c.title)}</h3><small>${esc(c.subtitle)}</small></a>`).join('');
}

function write(path, html) {
  const dir = `${OUT}${path}`;
  mkdirSync(dir, { recursive: true });
  writeFileSync(`${dir}index.html`, html);
}

async function main() {
  rmSync(OUT, { recursive: true, force: true });
  mkdirSync(OUT);
  for (const f of FILES) copyFileSync(f, `${OUT}/${f}`);
  // серии мультфильмов (episodes/<серия>.js): плеер грузит их сам, метки версий — внутрь episode.js
  if (existsSync('episodes')) {
    cpSync('episodes', `${OUT}/episodes`, { recursive: true });
    const epv = Object.fromEntries(readdirSync('episodes').filter((f) => f.endsWith('.js')).map((f) => [f.slice(0, -3), createHash('sha1').update(readFileSync(`episodes/${f}`)).digest('hex').slice(0, 8)]));
    writeFileSync(`${OUT}/episode.js`, readFileSync(`${OUT}/episode.js`, 'utf8').replace('{/*EPV*/}', JSON.stringify(epv)));
  }
  if (existsSync('assets')) cpSync('assets', `${OUT}/assets`, { recursive: true });
  cpSync('tests', `${OUT}/tests`, {recursive:true});
  cpSync('vendor', `${OUT}/vendor`, { recursive: true });   // supabase-js со своего сайта, без внешнего CDN
  // supabaseOrigin — настоящий адрес Supabase: по нему sb-client.js узнаёт ссылки на storage,
  // которые Supabase возвращает в ответах, и переписывает их на прокси SUPABASE_PROXY_URL.
  writeFileSync(`${OUT}/config.js`, `window.APP_CONFIG=${JSON.stringify({ supabaseUrl: SUPABASE_PROXY_URL || url, supabaseOrigin: SUPABASE_PROXY_URL ? url : '', supabaseKey: key, localMediaBuckets: LOCAL_MEDIA_BUCKETS, localMediaBase: LOCAL_MEDIA_BASE, siteEmail: INFO.email || '', ymapsKey: process.env.YANDEX_MAPS_KEY || INFO.ymapsKey || '' })};\n`);

  const [courses, videos, reviews, memoVideoList, products] = await Promise.all([
    loadCourses(),
    loadPublic('site_videos?select=title,description,url,thumbnail_url,created_at&published=eq.true&order=sort,id'),
    loadPublic('reviews?select=author_name,author_role,text,courses(title)&status=eq.approved&order=approved_at.desc&limit=12'),
    loadPublic('memo_videos?select=slug,url'),
    loadPublic('products?select=*&is_published=eq.true&order=sort,id'),
  ]);
  let template = fillInfo(readFileSync('index.html', 'utf8')); // реквизиты в подвале
  // каталог на /programmy/ — дерево «Путь инженера» в готовом HTML (видят поисковики и телефоны без JS);
  // без content/programs.json остаётся прежний список курсов из базы
  template = template.replace('<div class="courses" id="courseGrid"></div>',
    PROGRAMS.length ? `<div class="courses" id="courseGrid">${programsTreeHtml(PROGRAMS)}</div>` : courses.length ? `<div class="courses" id="courseGrid">${catalogGrid(courses)}</div>` : '<div class="courses" id="courseGrid"></div>');
  // видео и отзывы — в готовый HTML главной (видят поисковики); пустые блоки остаются скрытыми
  const videosHtml = HomeBlocks.videosHtml(videos), reviewsHtml = HomeBlocks.reviewsHtml(reviews);
  if (videosHtml) template = template.replace('<section class="home-block" id="homeVideos" hidden>', '<section class="home-block" id="homeVideos">').replace('<div class="video-grid" id="homeVideoList"></div>', `<div class="video-grid" id="homeVideoList">${videosHtml}</div>`);
  if (reviewsHtml) template = template.replace('<section class="home-block" id="homeReviews" hidden>', '<section class="home-block" id="homeReviews">').replace('<div class="reviews" id="homeReviewList"></div>', `<div class="reviews" id="homeReviewList">${reviewsHtml}</div>`);
  // видео с превью → разметка VideoObject
  const videoLd = videos.filter((v) => HomeBlocks.thumbUrl(v) && HomeBlocks.embedUrl(v.url)).map((v) => ({
    '@context': 'https://schema.org', '@type': 'VideoObject', name: HomeBlocks.publicText(v.title), description: HomeBlocks.publicText(v.description || v.title),
    thumbnailUrl: HomeBlocks.thumbUrl(v), uploadDate: v.created_at, embedUrl: HomeBlocks.embedUrl(v.url),
  }));

  const pages = {
    home: {
      path: '/',
      title: 'Инженерный клуб — онлайн-курсы для школьников 9+ лет',
      description: 'Школьники изучают устройство машин, проводят опыты и создают свои проекты. Видеоуроки, встречи с преподавателем и развивающие игры без регистрации.',
      jsonld: [organization, faqJsonLd(template), ...videoLd].filter(Boolean),
    },
    courses: {
      path: '/programmy/',
      title: 'Курсы инженерии для школьников 9+ лет — Инженерный клуб',
      description: 'Сравните пять направлений от механики до робототехники. Узнайте, как проходит пробное занятие, выберите число встреч или индивидуальный проект.',
      jsonld: [breadcrumbs([['Главная', '/'], ['Программы', '/programmy/']]), {
        '@context': 'https://schema.org', '@type': 'ItemList', name: 'Курсы инженерного клуба',
        itemListElement: (PROGRAMS.length ? PROGRAMS : courses).map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.title, ...(abs(PROGRAMS.length ? programPath(c) : `/kursy/${c.slug}/`) ? { url: abs(PROGRAMS.length ? programPath(c) : `/kursy/${c.slug}/`) } : {}) })),
      }],
    },
    goods: {
      path: '/tovary/',
      title: fitTitle('Товары клуба — наборы и детали для юных инженеров — Инженерный клуб', 'Товары клуба — наборы для юных инженеров', 'Товары инженерного клуба'),
      description: cut('Наборы для исследований, детали и мелочи для проектов юных инженеров. Витрина инженерного клуба: что можно докупить к курсу и чем собрать свой проект.', DESC_MAX),
      jsonld: [breadcrumbs([['Главная', '/'], ['Товары', '/tovary/']])],
    },
    how: {
      path: '/kak-prohodyat-zanyatiya/',
      title: 'Как проходят занятия по инженерии — Инженерный клуб',
      description: 'Узнайте, как школьники изучают материалы, проводят исследования, обсуждают идеи с преподавателем и создают собственное устройство.',
      jsonld: [breadcrumbs([['Главная', '/'], ['Как проходят занятия', '/kak-prohodyat-zanyatiya/']])],
    },
    help: {
      path: '/pomoshch/',
      title: 'Помощь родителям: запись, вход, занятия — Инженерный клуб',
      description: 'Ответы для родителей: как записаться на пробное занятие, где взять логин и пароль, почему тема закрыта, как попасть на встречу с преподавателем.',
      jsonld: [breadcrumbs([['Главная', '/'], ['Помощь', '/pomoshch/']])],
    },
    gorod: {
      path: '/gorod/',
      title: 'Город изобретателя — бесплатная игра для детей — Инженерный клуб',
      description: 'Бесплатная игра для детей 9+ лет: задачки на смекалку и Мемо приносят шестерёнки, на них строится свой город — от каменного века до города будущего.',
      jsonld: [breadcrumbs([['Главная', '/'], ['Город изобретателя', '/gorod/']]), {
        '@context': 'https://schema.org', '@type': 'VideoGame', name: 'Город изобретателя', genre: ['Educational', 'City building'],
        description: 'Бесплатная развивающая игра для детей 9+ лет: задачки на смекалку, игра на память и свой город изобретателя.',
        inLanguage: 'ru', isAccessibleForFree: true, playMode: 'SinglePlayer', gamePlatform: 'Web browser', applicationCategory: 'Game',
        audience: { '@type': 'PeopleAudience', suggestedMinAge: 9, suggestedMaxAge: 14 },
        ...(abs('/gorod/') ? { url: abs('/gorod/') } : {}),
      }],
    },
  };

  // Страница «Такой страницы нет»: GitHub Pages отдаёт 404.html на любой неизвестный адрес.
  // Пока роутер не решил, есть ли по этому адресу товар, страницу 404 не показываем —
  // иначе при переходе на новый товар она мелькает на секунду.
  const nfHtml = pageHtml(template, { head: seoHead({ title: `Такой страницы нет — ${SITE_NAME}`, description: 'Такой страницы нет. Перейдите на главную или в каталог программ инженерного клуба для детей 9+ лет.', path: '/404.html', hide: true }), show: 'notFound' })
    .replace('<body>', '<body class="nf-pending">')
    .replace('</body>', '<script>setTimeout(function(){document.body.classList.remove("nf-pending")},3500)</script></body>');
  writeFileSync(`${OUT}/404.html`, nfHtml);

  // Данные для смены title/description при переходах без перезагрузки
  const seoPages = {};
  for (const [k, p] of Object.entries(pages)) {
    seoPages[k] = { title: p.title, description: p.description };
    write(p.path, pageHtml(template, { head: seoHead(p), show: k }));
  }

  for (const [i, c] of courses.entries()) {
    const st = coursePageStats(c);
    // курс без программы — малоценная страница: не индексируем, пока программа не появится
    const thin = !st.lessons;
    const path = `/kursy/${c.slug}/`;
    const title = fitTitle(`Курс «${c.title}» для детей 9+ лет онлайн — ${SITE_NAME}`, `Курс «${c.title}» для детей 9+ лет — ${SITE_NAME}`, `Курс «${c.title}» для детей 9+ лет онлайн`);
    const description = cut(`${String(c.description ?? '').replaceAll('9–14 лет', '9+ лет')} Онлайн-курс для школьников 9+ лет${st.lessons ? `: ${st.lessons} модулей, исследования и собственный проект` : ''}. Весь курс — ${Number(c.price || 9500).toLocaleString('ru-RU')} ₽.`, DESC_MAX);
    const course = {
      '@context': 'https://schema.org', '@type': 'Course', name: `Курс «${c.title}»`, description: `${c.subtitle}. ${String(c.description ?? '').replaceAll('9–14 лет', '9+ лет')}`,
      inLanguage: 'ru', provider: { '@type': 'Organization', name: SITE_NAME, ...(SITE_URL ? { sameAs: SITE_URL + '/' } : {}) },
      audience: { '@type': 'EducationalAudience', educationalRole: 'student', audienceType: 'Школьники 9+ лет' },
      hasCourseInstance: { '@type': 'CourseInstance', courseMode: 'online' },
      offers: { '@type': 'Offer', category: 'Paid', price: c.price || 9500, priceCurrency: 'RUB', availability: c.status === 'available' ? 'https://schema.org/InStock' : 'https://schema.org/PreOrder', ...(abs(path) ? { url: abs(path) } : {}) },
    };
    seoPages['course:' + c.slug] = { title, description };
    write(path, pageHtml(template, {
      head: seoHead({ title, description, path, hide: thin, jsonld: [course, breadcrumbs([['Главная', '/'], ['Программы', '/programmy/'], [c.title, path]])] }),
      show: 'course', courseBody: coursePageHtml(c, i), courseSlug: c.slug,
    }));
    // та же программа отдельным файлом: сайт берёт её с GitHub Pages, а не из базы (быстро и без замедления Cloudflare)
    writeFileSync(`${OUT}${path}body.html`, coursePageHtml(c, i));
  }


  // Товары: у каждого своя страница /tovary/<slug>/ с SEO и Schema.org Product
  for (const productRow of (products || [])) {
    const p = { ...productRow, description: HomeBlocks.publicText(productRow.description) };
    const slug = p.slug || 'tovar-' + p.id;
    const path = '/tovary/' + slug + '/';
    const title = fitTitle(p.title + ' — купить в Инженерном клубе', p.title + ' — Инженерный клуб', p.title);
    const description = cut((p.description || p.title) + (p.category ? ' · ' + p.category : '') + '. Доставка по России, наличие и цена на сайте.', DESC_MAX);
    const product = {
      '@context': 'https://schema.org', '@type': 'Product', name: p.title, description: p.description || p.title,
      ...(p.image_url ? { image: [p.image_url] } : {}), ...(p.category ? { category: p.category } : {}),
      brand: { '@type': 'Brand', name: SITE_NAME },
      offers: { '@type': 'Offer', price: p.price ?? 0, priceCurrency: 'RUB', availability: p.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock', ...(abs(path) ? { url: abs(path) } : {}) },
    };
    write(path, pageHtml(template, {
      head: seoHead({ title, description, path, jsonld: [product, breadcrumbs([['Главная', '/'], ['Товары', '/tovary/'], [p.title, path]])] }),
      show: 'product', productBody: productPageHtml(p), productPath: path,
    }));
  }
  // Страницы тем «Пути инженера»: /temy/<адрес>/ — про каждую программу из content/programs.json
  for (const p of PROGRAMS) {
    const path = programPath(p);
    const soon = p.status === 'soon';
    // длинное название в заголовке выдачи сокращаем до первой части
    const short = p.title.split(/\.\s/)[0];
    const title = fitTitle(
      `${p.title} — программа для детей 9+ лет`,
      `${short} — программа для детей 9+ лет — ${SITE_NAME}`,
      `${short} — программа для детей 9+ лет`,
    );
    const description = cut(p.kind === 'project'
      ? `${p.description} Цена — от 30 000 до 150 000 ₽, зависит от темы и числа встреч.`
      : `${p.description} ${soon ? 'Программа в разработке.' : 'Занятия онлайн, с преподавателем и своим проектом.'}`, DESC_MAX);
    const price = money(p.price);
    // у пробного есть страница курса — на неё и указываем канонический адрес
    const canonical = p.slug === 'intro' ? '/kursy/intro/' : path;
    seoPages['topic:' + p.slug] = { title, description };
    write(path, pageHtml(template, {
      head: seoHead({
        title, description, path: canonical,
        jsonld: [breadcrumbs([['Главная', '/'], ['Программы', '/programmy/'], [p.title, path]]), ...(p.kind === 'project' ? [{
          '@context': 'https://schema.org', '@type': 'FAQPage',
          mainEntity: (projectFaq || []).map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
        }] : []), p.kind === 'project' ? {
          // индивидуальный проект — услуга, не курс: цена зависит от объёма работ
          '@context': 'https://schema.org', '@type': 'Service', name: 'Индивидуальный проект', serviceType: 'Индивидуальный инженерный проект для школьника',
          description: p.description, inLanguage: 'ru',
          provider: { '@type': 'EducationalOrganization', name: SITE_NAME, ...(SITE_URL ? { url: SITE_URL + '/', sameAs: SITE_URL + '/' } : {}) },
          audience: { '@type': 'EducationalAudience', educationalRole: 'student', audienceType: 'Школьники 9+ лет' },
          areaServed: 'RU',
          offers: { '@type': 'AggregateOffer', category: 'Paid', lowPrice: price, highPrice: 150000, priceCurrency: 'RUB', availability: 'https://schema.org/InStock', ...(abs(path) ? { url: abs(path) } : {}) },
        } : {
          '@context': 'https://schema.org', '@type': 'Course', name: p.title, description: p.description,
          inLanguage: 'ru', provider: { '@type': 'Organization', name: SITE_NAME, ...(SITE_URL ? { sameAs: SITE_URL + '/' } : {}) },
          audience: { '@type': 'EducationalAudience', educationalRole: 'student', audienceType: 'Школьники 9+ лет' },
          hasCourseInstance: { '@type': 'CourseInstance', courseMode: 'online' },
          offers: { '@type': 'Offer', category: 'Paid', price, priceCurrency: 'RUB', availability: soon ? 'https://schema.org/PreOrder' : 'https://schema.org/InStock', ...(abs(path) ? { url: abs(path) } : {}) },
        }],
      }),
      show: 'topic', topicBody: programPageHtml(p), topicPath: path,
    }));
  }

  // статусы и цены курсов на момент сборки: сайт открывает курс сразу, не дожидаясь базы (свежие данные подгрузит сам)
  const pre = courses.map(({ id, sort, status, slug, price, price_trial, price_trial_base, price_block, price_lesson }) => ({ id, sort, status, slug, price, price_trial, price_trial_base, price_block, price_lesson }));
  writeFileSync(`${OUT}/seo.js`, `window.SEO_PAGES=${JSON.stringify(seoPages)};\nwindow.COURSES_PRE=${JSON.stringify(pre)};\nwindow.PROGRAMS=${JSON.stringify(PROGRAMS)};\n`);

  // Документы и контакты
  for (const d of DOCS) {
    const crumbs = `<nav class="crumbs" aria-label="Навигация"><a href="/" onclick="return go(event,'home')">Главная</a> › <span>${esc(d.title)}</span></nav>`;
    const body = crumbs + fillInfo(readFileSync(`docs/${d.file}.html`, 'utf8'));
    write(d.path, pageHtml(template, {
      head: seoHead({ title: `${d.title} — ${SITE_NAME}`, description: d.description || `${d.title} сайта «${SITE_NAME}».`, path: d.path, hide: !d.index,
        jsonld: [breadcrumbs([['Главная', '/'], [d.title, d.path]])] }),
      show: 'doc', docBody: body, docPath: d.path,
    }));
  }
  const todo = Object.keys(INFO_LABELS).filter((k) => !INFO[k]);
  if (todo.length) console.warn('⚠ В site-info.json не заполнено:', todo.map((k) => INFO_LABELS[k]).join(', '));

  const memoPaths = buildMemo(Object.fromEntries(memoVideoList.map((v) => [v.slug, v.url])));

  // robots.txt и sitemap.xml
  writeFileSync(`${OUT}/robots.txt`, NOINDEX
    ? 'User-agent: *\nDisallow: /\n'
    : `User-agent: *\nAllow: /\nDisallow: /admin.html\nDisallow: /tutor.html\nDisallow: /research-\nDisallow: /kursy/*/body.html\n${SITE_URL ? `\nSitemap: ${SITE_URL}/sitemap.xml\n` : ''}`);
  if (SITE_URL && !NOINDEX) {
    const today = new Date().toISOString().slice(0, 10);
    const urls = [['/', '1.0', 'weekly'], ...(products || []).map(p => ['/tovary/' + (p.slug || 'tovar-' + p.id) + '/', '0.6', 'weekly']), ['/programmy/', '0.9', 'weekly'], ['/tovary/', '0.6', 'weekly'], ['/kak-prohodyat-zanyatiya/', '0.7', 'monthly'], ['/pomoshch/', '0.5', 'monthly'], ['/gorod/', '0.7', 'weekly'], ['/kontakty/', '0.5', 'monthly'], ...memoPaths,
      // у пробного канонический адрес — страница курса, поэтому в sitemap его нет
      ...PROGRAMS.filter((p) => p.slug !== 'intro').map((p) => [programPath(p), p.status === 'available' ? '0.8' : '0.6', 'monthly']),
      ...courses.filter((c) => coursePageStats(c).lessons).map((c) => [`/kursy/${c.slug}/`, c.status === 'available' ? '0.8' : '0.5', 'weekly'])];
    writeFileSync(`${OUT}/sitemap.xml`, `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(([p, pr, cf]) => `  <url><loc>${SITE_URL}${p}</loc><lastmod>${today}</lastmod><changefreq>${cf}</changefreq><priority>${pr}</priority></url>`).join('\n')}\n</urlset>\n`);
  }

  stampVersions();

  if (NOINDEX) console.log('Режим NOINDEX: сайт закрыт от поисковиков (тестовая копия).');
  console.log(`Готово: ${OUT}/ — главная, программы (${PROGRAMS.length ? `тем: ${PROGRAMS.length}` : 'каталог курсов'}), «как проходят занятия», курсов: ${courses.length}` +
    `${SITE_URL ? `, sitemap.xml (${SITE_URL})` : ' (SITE_URL не задан — sitemap.xml и канонические адреса появятся после его указания)'}`);
}

// ---------- Игра «Мемо»: /igra/, истории карточек /igra/<slug>/, форма идеи /igra/ideya/ ----------
function buildMemo(memoVideos) {
  if (!existsSync('content/memo.json')) return [];
  const cards = JSON.parse(readFileSync('content/memo.json', 'utf8'));
  const tpl = readFileSync('memo.html', 'utf8');
  const scripts = (extra = '') => `<script src="/config.js"></script>\n<script src="/home-blocks.js"></script>\n${extra}<script src="/memo.js"></script>`;
  const page = (head, main, extra) => tpl.replace(/<!--seo-->[\s\S]*?<!--\/seo-->/, head).replace('<!--memo-main-->', main).replace('<!--memo-scripts-->', scripts(extra));
  const crumbs = (items) => `<nav class="crumbs" aria-label="Навигация">${items.map(([t, p]) => (p ? `<a href="${p}">${esc(t)}</a>` : `<span>${esc(t)}</span>`)).join(' › ')}</nav>`;
  // мягкие переносы в длинных словах (по слогам): «Самовосстанавливающиеся» не вылезает из узкой подписи
  const shy = (t) => esc(t).replace(/[А-Яа-яЁё]{12,}/g, (w) => w.replace(/([аеёиоуыэюя])(?=[бвгджзйклмнпрстфхцчшщ][аеёиоуыэюя])/gi, '$1&shy;'));
  const grid = `<ul class="memo-grid">${cards.map((c) => `<li><a href="/igra/${c.slug}/" data-memo-card="${c.slug}"><img src="${Memo.img(c.slug, true)}" alt="Карточка «${esc(c.title)}»" width="240" height="360" loading="lazy"><span class="mg-t">${shy(c.title)}</span></a></li>`).join('')}</ul>`;

  // данные для игры: тексты карточек + ссылки на видео на момент сборки
  mkdirSync(`${OUT}/igra`, { recursive: true });
  writeFileSync(`${OUT}/igra/memo-data.js`, `window.MEMO_CARDS=${JSON.stringify(cards)};\nwindow.MEMO_VIDEOS=${JSON.stringify(memoVideos)};\n`);

  // Игра
  write('/igra/', page(seoHead({
    title: 'Мемо «Инженерия» — игра на пары для детей — Инженерный клуб',
    description: 'Найди пары карточек и узнай 25 историй великих изобретений: от колеса до квантовых технологий. Бесплатная игра на память для детей 9+ лет.',
    path: '/igra/',
    jsonld: [breadcrumbs([['Главная', '/'], ['Игра «Мемо»', '/igra/']]), {
      '@context': 'https://schema.org', '@type': 'ItemList', name: 'Истории карточек мемо «Инженерия»',
      itemListElement: cards.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.title, ...(abs(`/igra/${c.slug}/`) ? { url: abs(`/igra/${c.slug}/`) } : {}) })),
    }],
  }), `<main>${crumbs([['Главная', '/'], ['Игра «Мемо»']])}
<h1>Мемо «Инженерия»</h1>
<p class="lead">Найди пары — открой истории изобретений. Победы приносят шестерёнки для твоего города.</p>
<div class="memo-profile" id="memoProfile" hidden><span class="mp-ico" id="mpIco">${Memo.ico('nut')}</span><div class="mp-info"><b id="mpRank">Новичок</b><div class="mp-xp"><i id="mpXpBar"></i><span id="mpXpText"></span></div></div><span class="mp-streak" id="mpStreak" title="Дней подряд"></span><a class="mp-btn mp-gears" href="/gorod/" title="Шестерёнки: за победы в игре «Один». На них строят свой город">${Memo.ico('gear')} <b id="memoGearsN">0</b><span class="mp-l">в город</span></a><a class="mp-btn" href="#kollekciya" title="Найденные карточки и их истории">${Memo.ico('book')} <b id="memoCollN">0</b>/${cards.length}<span class="mp-l">коллекция</span></a><button type="button" class="mp-btn" id="mpHint" title="Подсказка: на пару секунд показать все карточки">${Memo.ico('bulb')} <b id="mpHints">0</b><span class="mp-l">подсказки</span></button><button type="button" class="mp-btn" id="mpPrizes" title="Призы и достижения">${Memo.ico('trophy')}<span class="mp-l">призы</span></button><button type="button" class="mp-btn mp-sound" id="mpSound" title="Звук">${Memo.ico('sound')}</button></div>
<div class="memo-quests" id="memoQuests" hidden></div>
<div class="memo-bar"><div class="memo-levels" role="group" aria-label="Режим"><button type="button" data-mode="solo">Один</button><button type="button" data-mode="duel">Вдвоём</button></div>
<div class="memo-levels" role="group" aria-label="Сложность"><button type="button" data-level="easy">6 пар<small>+4</small></button><button type="button" data-level="mid">10 пар<small>+8</small></button><button type="button" data-level="hard">15 пар<small>+14</small></button></div>
<button type="button" class="btn memo-again" data-memo-again title="Новая раздача">${Memo.ico('refresh')}<span> Заново</span></button></div>
<div class="memo-score" id="memoSolo" aria-live="polite"><span class="ms-points" title="Очки">${Memo.ico('star', 'fill')} <b id="memoPoints">0</b></span><span class="ms-combo" id="memoComboWrap" title="Комбо"><b id="memoCombo">×1</b></span><span class="ms-pairs" title="Найдено пар">${Memo.ico('cards')} <b id="memoPairs">0</b>/<b id="memoTotal">6</b></span><span class="ms-lives" id="memoMiss" title="Промахи"></span><span class="ms-time" id="memoTimeWrap" title="Время">${Memo.ico('hourglass')} <b id="memoTime">0:00</b></span><span hidden><b id="memoMoves">0</b><span id="memoMissWrap"></span></span></div>
<div class="memo-duel" id="memoDuel" hidden aria-live="polite"><div class="pl" data-p="0"><input value="Игрок 1" maxlength="16" aria-label="Имя первого игрока"><b data-pairs>0</b></div><span class="vs">VS</span><div class="pl" data-p="1"><input value="Игрок 2" maxlength="16" aria-label="Имя второго игрока"><b data-pairs>0</b></div></div>
<p class="memo-tip" id="memoTip">${Memo.ico('arrow')} <span><b>Нажми на любую карточку</b>, потом найди ей пару — вторую такую же.</span></p>
<p class="memo-note" id="memoNote" role="status"></p>
<div class="memo-stage"><div class="memo-burst" id="memoBurst" aria-live="polite"></div><div class="memo-win" id="memoWin" hidden></div><div class="memo-board" id="memoBoard"><noscript>Для игры включите JavaScript. Истории карточек можно прочитать ниже.</noscript></div></div>
<section class="memo-coll" id="kollekciya"><div class="mc-head"><h2>Твоя коллекция: <span id="memoCount">0</span> из ${cards.length}</h2><p class="coll-hint" id="memoCollHint">Каждая найденная пара попадает сюда. Нажми на открытую карточку — прочитаешь её историю: видео, факты и опыты.</p></div>
${grid}</section>
<h2>Как играть</h2>
<ol class="memo-how"><li>${Memo.ico('cards')}<b>Открывай по две карточки</b><span>Ищи одинаковые. Пары подряд без промаха — комбо и больше очков.</span></li>
<li>${Memo.ico('book')}<b>Пара — история</b><span>Каждая пара открывает историю изобретения: с видео, фактами и опытами.</span></li>
<li>${Memo.ico('gear')}<b>Победа — шестерёнки</b><span>В игре «Один»: 6 пар — 4, 10 пар — 8, 15 пар — 14 шестерёнок.</span></li>
<li>${Memo.ico('duo')}<b>Вдвоём с другом</b><span>На одном экране, по очереди: кто найдёт больше пар. Собери все ${cards.length} карточек.</span></li></ol>
<div class="memo-city"><span class="mc-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 20.5h18"/><path d="M4.5 20.5v-8l4-3.5 4 3.5v8"/><path d="M12.5 20.5V9.5L17 6l3 2.5v12"/><path d="M7.3 20.5v-3.5h2.4v3.5M15 11h1.6M15 14h1.6M7.5 13.5h1.8"/></svg></span><div><b>Построй свой город</b><p>На шестерёнки из Мемо и <a href="/gorod/?razminka">Разминки ума</a> строят город изобретателя: поля, мельницы, мастерские, мосты. Новые эпохи открываются на <a href="/programmy/">курсах</a>.</p></div><a class="btn primary" href="/gorod/">В мой город</a></div>
<h2>Придумал свою карточку?</h2>
<p>Предложи идею для следующего набора. Если идея нам понравится — пришлём подарок, а карточка может попасть в новую игру.</p>
<p><a class="btn primary" href="/igra/ideya/">Предложить свою идею</a></p>
</main>
<dialog class="memo-prizes" id="memoPrizes" aria-labelledby="memoPrizesTitle"><div class="story-scroll"><form method="dialog"><button class="story-close" aria-label="Закрыть">✕</button></form><div class="prizes-body"></div></div></dialog>
<div class="memo-toasts" id="memoToasts" aria-live="polite"></div>
<dialog class="memo-story" id="memoStory" aria-labelledby="memoStoryTitle"><div class="story-scroll"><form method="dialog"><button class="story-close" aria-label="Закрыть">✕</button></form><div class="story-body"></div><form method="dialog" class="story-cta"><button class="btn primary">Играть дальше</button></form></div></dialog>`,
  '<script src="/igra/memo-data.js"></script>\n<script src="/vendor/supabase.js"></script>\n<script src="/sb-client.js"></script>\n'));

  // Истории карточек
  for (const [i, c] of cards.entries()) {
    const path = `/igra/${c.slug}/`;
    const short = (c.sections.find((s) => s.key === 'short') || {}).text || c.hook;
    const prev = cards[(i + cards.length - 1) % cards.length], next = cards[(i + 1) % cards.length];
    write(path, page(seoHead({
      title: fitTitle(`${c.title}${c.years ? ` (${c.years})` : ''} — история для детей | Мемо «Инженерия»`, `${c.title}${c.years ? ` (${c.years})` : ''} — история для детей`, `${c.title} — история для детей`),
      description: cut(`${c.hook} ${short}`, DESC_MAX), path,
      jsonld: [breadcrumbs([['Главная', '/'], ['Игра «Мемо»', '/igra/'], [c.title, path]]), {
        '@context': 'https://schema.org', '@type': 'Article', headline: c.title, description: cut(short, 200), inLanguage: 'ru',
        audience: { '@type': 'EducationalAudience', educationalRole: 'student', audienceType: 'Дети 9+ лет' },
        timeRequired: `PT${Memo.readMinutes(c)}M`, publisher: { '@type': 'Organization', name: SITE_NAME },
        ...(SITE_URL ? { image: `${SITE_URL}${Memo.img(c.slug)}`, mainEntityOfPage: abs(path) } : {}),
      }],
    }), `<main class="story" data-memo-page="${c.slug}">${crumbs([['Главная', '/'], ['Игра «Мемо»', '/igra/'], [c.title]])}
<div class="story-top"><img src="${Memo.img(c.slug)}" alt="Карточка мемо «${esc(c.title)}»" width="640" height="960"><div><p class="eyebrow">Карточка ${c.n} из ${cards.length}</p><h1>${esc(c.title)}</h1>${Memo.storyHtml(c, cards, { video: memoVideos[c.slug] })}</div></div>
${c.slug === 'tvoya-ideya' ? '<p class="story-cta"><a class="btn primary" href="/igra/ideya/">Предложить свою идею</a></p>' : ''}
<nav class="story-nav" aria-label="Другие карточки"><a class="btn" href="/igra/${prev.slug}/">← ${esc(prev.title)}</a><a class="btn primary" href="/igra/">Играть в мемо</a><a class="btn" href="/igra/${next.slug}/">${esc(next.title)} →</a></nav>
</main>`));
  }

  // Форма идеи (QR на коробке). Закрыта от индексации — служебная страница.
  write('/igra/ideya/', page(seoHead({
    title: 'Предложи идею для новой карточки мемо — Инженерный клуб',
    description: 'Придумай изобретение или героя для следующего набора мемо «Инженерия». Лучшие идеи получат подарки и призы.',
    path: '/igra/ideya/', hide: true,
    jsonld: [breadcrumbs([['Главная', '/'], ['Игра «Мемо»', '/igra/'], ['Предложить идею', '/igra/ideya/']])],
  }), `<main class="idea">${crumbs([['Главная', '/'], ['Игра «Мемо»', '/igra/'], ['Предложить идею']])}
<p class="eyebrow">Твоя карточка может стать следующей</p>
<h1>Предложи свою идею</h1>
<p class="lead">Какое изобретение, учёного или технологию будущего ты бы добавил в мемо «Инженерия»? Расскажи — мы читаем каждую идею.</p>
<ul class="idea-gifts"><li><b>${Memo.ico('bulb')}</b>Придумай карточку: что это и почему это важно</li><li><b>${Memo.ico('scroll')}</b>Мы прочитаем и свяжемся со взрослым</li><li><b>${Memo.ico('gift')}</b>Если идея понравится — подарки и призы</li></ul>
<form class="idea-form" id="ideaForm">
<div class="idea-row"><label>Как тебя зовут<input name="child_name" required maxlength="60" autocomplete="given-name"></label><label>Сколько лет<input name="age" type="number" min="4" max="18" inputmode="numeric"></label></div>
<label>Название карточки <small>— изобретение, человек или технология</small><input name="idea_title" required minlength="2" maxlength="120" placeholder="Например: лифт"></label>
<label>Расскажи об идее <small>— что это, как работает, чем удивляет</small><textarea name="idea_text" required minlength="10" maxlength="3000"></textarea></label>
<label>Телефон или почта взрослого <small>— чтобы сообщить о подарке</small><input name="contact" required minlength="3" maxlength="200"></label>
<input class="hp" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
<label class="idea-consent"><input type="checkbox" required> <span>Я родитель (законный представитель) и даю <a href="/dokumenty/soglasie-na-obrabotku/" target="_blank">согласие на обработку персональных данных</a> — своих и школьника — по <a href="/dokumenty/politika-konfidencialnosti/" target="_blank">политике</a>.</span></label>
<p class="idea-msg" id="ideaMsg" role="status"></p>
<button class="btn primary" type="submit">Отправить идею</button>
</form>
<div class="idea-done" id="ideaDone" hidden><h2>${Memo.ico('star', 'fill')} Спасибо! Идея у нас</h2><p>Мы прочитаем её и напишем взрослому, если она попадёт в следующий набор.</p><p><a class="btn primary" href="/igra/">Вернуться к игре</a></p></div>
</main>`));

  console.log(`Игра «Мемо»: /igra/, историй — ${cards.length}, форма идеи /igra/ideya/`);
  return [['/igra/', '0.7', 'monthly'], ...cards.map((c) => [`/igra/${c.slug}/`, '0.5', 'monthly'])];
}

// Метка версии у своих скриптов и стилей (/chat.js?v=1a2b3c4d): после публикации телефон не возьмёт из кэша
// старый скрипт к новой странице (GitHub Pages разрешает кэшировать файлы 10 минут, Safari — иногда дольше).
function stampVersions() {
  const hashes = {};
  const ver = (file) => (hashes[file] ??= existsSync(file) ? createHash('sha1').update(readFileSync(file)).digest('hex').slice(0, 8) : null);
  const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? walk(`${dir}/${d.name}`) : d.name.endsWith('.html') ? [`${dir}/${d.name}`] : []));
  let n = 0;
  // модули кабинета страница грузит сама (need в index.html) — их метки версий кладём в JSV
  const jsv = JSON.stringify(Object.fromEntries(['hero', 'path', 'world', 'chat', 'research', 'episode', 'city', 'brain', 'shop', 'garage', 'parts3d', 'lab-car', 'lab-air', 'lab-air-parts', 'cabinet-tour', 'parents-letter'].map((m) => [m, ver(`${OUT}/${m}.js`)])));
  // Сначала проставляем версии ресурсов самой панели, затем версию ссылки на неё.
  const adminPage = `${OUT}/admin.html`;
  const pages = walk(OUT);
  for (const page of [adminPage, ...pages.filter(path => path !== adminPage)]) {
    const html = readFileSync(page, 'utf8');
    const out = html.replace('href="/admin.html" id="navAdmin"', () => `href="/admin.html?v=${ver(adminPage)}" id="navAdmin"`).replace('{/*JSV*/}', jsv).replace(/(<(?:script|link)\b[^>]*?\s(?:src|href)=")(\/?[\w./-]+\.(?:js|css))(")/g, (m, a, url, b) => {
      const file = url.startsWith('/') ? OUT + url : page.slice(0, page.lastIndexOf('/') + 1) + url;
      const v = ver(file); if (!v) return m; n++;
      return a + url + '?v=' + v + b;
    });
    if (out !== html) writeFileSync(page, out);
  }
  console.log(`Метки версий у скриптов: ${n}`);
}

main().catch((e) => { console.error(e); process.exitCode = 1; });
