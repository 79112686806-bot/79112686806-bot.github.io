// Клиент Supabase для сайта и админки, с настройками под телефоны:
// - вход хранится в localStorage, а если он недоступен (приватный режим, встроенный браузер) — в памяти вкладки;
// - без межвкладочной блокировки navigator.locks: на iOS и во встроенных браузерах она зависала,
//   и войти получалось только после очистки данных сайта;
// - у запросов есть предельное время ожидания, при обрыве связи внизу появляется подсказка;
// - токен обновляется, только пока вкладка открыта, и сразу при возвращении к ней.
(function () {
  function safeStorage() {
    const mem = {};
    let ls = null;
    try { ls = window.localStorage; const k = '__sb_test'; ls.setItem(k, '1'); ls.removeItem(k); } catch (e) { ls = null; }
    return {
      getItem: (k) => { try { return ls ? ls.getItem(k) : (k in mem ? mem[k] : null); } catch (e) { return k in mem ? mem[k] : null; } },
      setItem: (k, v) => { mem[k] = v; try { ls && ls.setItem(k, v); } catch (e) {} },
      removeItem: (k) => { delete mem[k]; try { ls && ls.removeItem(k); } catch (e) {} },
    };
  }

  // очередь внутри вкладки вместо navigator.locks
  const queues = {};
  function lock(name, _timeout, fn) {
    const prev = queues[name] || Promise.resolve();
    const run = prev.catch(() => {}).then(() => fn());
    queues[name] = run.catch(() => {});
    return run;
  }

  // подсказка «нет связи»: показывается при сетевой ошибке, прячется после первого удачного запроса
  let toast = null;
  function netToast(on) {
    if (!on) { if (toast) toast.hidden = true; return; }
    if (!toast) {
      toast = document.createElement('div'); toast.className = 'net-toast'; toast.setAttribute('role', 'status');
      toast.innerHTML = '<span>Нет связи с сервером. Проверьте интернет — или переключитесь между Wi‑Fi и мобильной сетью.</span><button type="button">Обновить</button>';
      toast.querySelector('button').onclick = () => location.reload();
      document.body.append(toast);
    }
    toast.hidden = false;
  }

  // Абсолютные адреса на *.supabase.co могут лежать и в базе (например, старые фото товаров),
  // поэтому переписываем их не только в методах Storage, но и в JSON-ответах Supabase.
  function proxiedText(text) {
    const cfg = window.APP_CONFIG || {};
    const origin = String(cfg.supabaseOrigin || '').replace(/\/+$/, '');
    const base = String(cfg.supabaseUrl || '').replace(/\/+$/, '');
    if (!origin || !base || origin === base || !text.includes(origin)) return text;
    return text.split(origin).join(base);
  }
  async function rewriteJsonResponse(res) {
    const cfg = window.APP_CONFIG || {};
    if (!cfg.supabaseOrigin || cfg.supabaseOrigin === cfg.supabaseUrl) return res;
    const type = String(res.headers.get('content-type') || '').toLowerCase();
    if (!type.includes('json') || [204, 205, 304].includes(res.status)) return res;
    const text = await res.text();
    const headers = new Headers(res.headers);
    headers.delete('content-length');
    headers.delete('content-encoding');
    headers.delete('transfer-encoding');
    return new Response(proxiedText(text), { status: res.status, statusText: res.statusText, headers });
  }

  function timedFetch(input, init = {}) {
    const method = (init.method || 'GET').toUpperCase();
    const limit = method === 'GET' || method === 'HEAD' ? 25000 : 90000;   // загрузка файлов в админке идёт дольше
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), limit);
    if (init.signal) { if (init.signal.aborted) ctrl.abort(); else init.signal.addEventListener('abort', () => ctrl.abort()); }
    return fetch(input, { ...init, signal: ctrl.signal })
      .then((r) => rewriteJsonResponse(r))
      .then((r) => { netToast(false); return r; })
      .catch((e) => { if (!init.signal || !init.signal.aborted) netToast(true); throw e; })
      .finally(() => clearTimeout(timer));
  }

  // Когда Supabase подключён не напрямую, а через прокси сайта (например, /sb → *.supabase.co),
  // storage-методы всё равно возвращают абсолютные ссылки на *.supabase.co. Переписываем их на
  // прокси, иначе видео, PDF и картинки снова пойдут через недоступный из РФ Cloudflare.
  function proxyStorageUrl(cfg, raw) {
    const origin = String(cfg.supabaseOrigin || '').replace(/\/+$/, '');
    const base = String(cfg.supabaseUrl || '').replace(/\/+$/, '');
    if (!raw || !origin || !base || origin === base) return raw;
    const s = String(raw);
    return s.startsWith(origin + '/') ? base + s.slice(origin.length) : s;
  }
  function mapStorageResult(cfg, res) {
    const data = res && res.data;
    if (!data) return res;
    for (const item of (Array.isArray(data) ? data : [data])) {
      if (item && item.signedUrl) item.signedUrl = proxyStorageUrl(cfg, item.signedUrl);
      if (item && item.publicUrl) item.publicUrl = proxyStorageUrl(cfg, item.publicUrl);
    }
    return res;
  }
  function encodeLocalPath(p) {
    return String(p).replace(/^\/+/, '').split('/').map(encodeURIComponent).join('/');
  }
  // Бакеты, переехавшие на диск VPS (сейчас это episodes): подписанные ссылки выдаёт
  // сервис /media/sign после проверки доступа через RLS Supabase под токеном ученика.
  async function localSignUrls(client, cfg, bucket, paths, expiresIn) {
    const base = String(cfg.localMediaBase || '/media').replace(/\/+$/, '');
    let token = '';
    try { const { data } = await client.auth.getSession(); token = (data && data.session && data.session.access_token) || ''; } catch (e) {}
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = 'Bearer ' + token;
    const res = await fetch(base + '/sign', { method: 'POST', headers, body: JSON.stringify({ bucket, paths, expiresIn }) });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) return {};
    return body && body.urls && typeof body.urls === 'object' ? body.urls : {};
  }
  function useStorageProxy(client, cfg) {
    const storage = client.storage;
    if (!storage || storage.__proxyUrls) return;
    const hasProxy = !!(cfg.supabaseOrigin && cfg.supabaseOrigin !== cfg.supabaseUrl);
    const localBuckets = new Set(Array.isArray(cfg.localMediaBuckets) ? cfg.localMediaBuckets : []);
    const localBase = String(cfg.localMediaBase || '/media').replace(/\/+$/, '');
    if (!hasProxy && !localBuckets.size) return;
    const from = storage.from.bind(storage);
    storage.from = (id) => {
      const bucket = from(id);
      if (localBuckets.has(id)) {
        bucket.createSignedUrl = async (path, expiresIn) => {
          try {
            const urls = await localSignUrls(client, cfg, id, [path], expiresIn);
            return urls[path] ? { data: { signedUrl: urls[path], path }, error: null } : { data: null, error: new Error('Нет доступа к файлу') };
          } catch (e) { return { data: null, error: e }; }
        };
        bucket.createSignedUrls = async (paths, expiresIn) => {
          const list = Array.isArray(paths) ? paths : [];
          if (!list.length) return { data: [], error: null };
          try {
            const urls = await localSignUrls(client, cfg, id, list, expiresIn);
            return { data: list.map((path) => ({ path, signedUrl: urls[path] || null, error: urls[path] ? null : new Error('Нет доступа к файлу') })), error: null };
          } catch (e) {
            return { data: list.map((path) => ({ path, signedUrl: null, error: e })), error: e };
          }
        };
        bucket.getPublicUrl = (path) => ({ data: { publicUrl: `${localBase}/${encodeURIComponent(id)}/${encodeLocalPath(path)}` } });
        return bucket;
      }
      if (hasProxy) {
        for (const method of ['createSignedUrl', 'createSignedUrls']) {
          const call = bucket[method].bind(bucket);
          bucket[method] = (...args) => call(...args).then((res) => mapStorageResult(cfg, res));
        }
        const publicUrl = bucket.getPublicUrl.bind(bucket);
        bucket.getPublicUrl = (...args) => mapStorageResult(cfg, publicUrl(...args));
      }
      return bucket;
    };
    storage.__proxyUrls = true;
  }

  // opts.storageKey — отдельный вход в той же вкладке (чат «Вопросы» для гостя: анонимный вход не должен
  // выглядеть на сайте как вход в личный кабинет)
  window.makeSupabase = function (opts = {}) {
    const cfg = window.APP_CONFIG;
    const auth = { storage: safeStorage(), lock, persistSession: true, autoRefreshToken: true, detectSessionInUrl: !opts.storageKey };
    if (opts.storageKey) auth.storageKey = opts.storageKey;
    const client = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseKey, {
      auth,
      global: { fetch: timedFetch },
    });
    useStorageProxy(client, cfg);
    // вкладка в фоне — таймеры на телефоне засыпают; обновляем токен при возвращении
    const onVis = () => {
      if (document.visibilityState === 'visible') { client.auth.startAutoRefresh(); client.auth.getSession().catch(() => {}); }
      else client.auth.stopAutoRefresh();
    };
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('pageshow', (e) => { if (e.persisted) onVis(); });   // возврат «назад» из кэша Safari
    return client;
  };

  // Гостевой вход (анонимный) — один на вкладку, общий для чата «Написать нам» и игр (Мемо, город, разминка ума)
  let guest = null;
  window.guestSupabase = () => guest || (guest = window.makeSupabase({ storageKey: 'sb-support' }));

  // Кто играет: ученик — своим входом (main — клиент страницы), иначе гость.
  // Play.who(main) → { c, user, guest } (user = null, если гость ещё не входил);
  // Play.ensure(main) — то же, но гостю сразу создаёт анонимный вход, а профиль заводит play_start (миграция 20261029000037)
  // → { c, user, guest, student }
  let started = null;
  async function who(main) {
    if (main) {
      const { data: { session } } = await main.auth.getSession().catch(() => ({ data: {} }));
      if (session && !session.user.is_anonymous) return { c: main, user: session.user, guest: false };
    }
    const c = window.guestSupabase();
    const { data: { session } } = await c.auth.getSession().catch(() => ({ data: {} }));
    return { c, user: session ? session.user : null, guest: true };
  }
  async function ensure(main) {
    const w = await who(main);
    if (!w.user) {
      const { data, error } = await w.c.auth.signInAnonymously();
      if (error) throw error;
      w.user = data.user;
    }
    if (!started || started.id !== w.user.id) {
      const id = w.user.id;
      started = { id, p: w.c.rpc('play_start').then(({ data, error }) => { if (error) { started = null; throw error; } return data || {}; }) };
    }
    const r = await started.p;
    return { ...w, guest: !!w.user.is_anonymous, student: !!r.student };
  }
  window.Play = { who, ensure };
})();
