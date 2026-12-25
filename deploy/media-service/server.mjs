// Локальное медиахранилище сайта: видео уроков и другие файлы, перенесённые из Supabase Storage.
// Слушает только 127.0.0.1; снаружи его отдаёт Caddy по /media/*.
//
// Доступ к файлам приватных бакетов:
//   1. Браузер просит /media/sign, передавая JWT вошедшего пользователя.
//   2. Сервис проверяет его обычным запросом в Supabase под тем же JWT — RLS сам решает,
//      открыт ли урок (lesson_content) или материал (materials).
//   3. Сервис выдаёт ссылку /media/<bucket>/<path>?exp=...&sig=... на 1–4 часа.
// Публичный бакет products можно запрашивать без подписи.
import http from 'node:http';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';

const PORT = Math.max(1, Number(process.env.PORT || 8787));
const MEDIA_ROOT = path.resolve(process.env.MEDIA_ROOT || '/srv/engineeringclub/media');
const MEDIA_BASE = (process.env.MEDIA_BASE || '/media').replace(/\/+$/, '');
const SUPABASE_URL = (process.env.SUPABASE_URL || '').replace(/\/+$/, '');
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || '';
const MEDIA_SECRET = process.env.MEDIA_SECRET || '';
const LOCAL_BUCKETS = new Set(String(process.env.LOCAL_MEDIA_BUCKETS || 'episodes').split(',').map((s) => s.trim()).filter(Boolean));
const PUBLIC_BUCKETS = new Set(String(process.env.PUBLIC_MEDIA_BUCKETS || 'products').split(',').map((s) => s.trim()).filter(Boolean));
const MAX_TTL = 4 * 3600;
const MAX_SIGN_PATHS = 500;
const MAX_BODY = 128 * 1024;

if (!MEDIA_SECRET || MEDIA_SECRET.length < 24) throw new Error('MEDIA_SECRET must be at least 24 characters');
if (!SUPABASE_URL || !SUPABASE_ANON_KEY) throw new Error('SUPABASE_URL and SUPABASE_ANON_KEY are required');

class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

function cleanRel(raw) {
  if (typeof raw !== 'string' || !raw || raw.length > 1000 || raw.includes('\0') || raw.includes('\\')) return null;
  const parts = raw.split('/');
  if (parts.some((p) => !p || p === '.' || p === '..')) return null;
  return parts.join('/');
}

function encodeRel(rel) {
  return rel.split('/').map(encodeURIComponent).join('/');
}

function resolveFile(bucket, rel) {
  if (!LOCAL_BUCKETS.has(bucket) && !PUBLIC_BUCKETS.has(bucket)) return null;
  const root = path.resolve(MEDIA_ROOT, bucket);
  const file = path.resolve(root, rel);
  if (file !== root && !file.startsWith(root + path.sep)) return null;
  return file;
}

function sign(bucket, rel, exp) {
  const sig = crypto.createHmac('sha256', MEDIA_SECRET).update(`${bucket}\n${rel}\n${exp}`).digest('base64url');
  return `${MEDIA_BASE}/${encodeURIComponent(bucket)}/${encodeRel(rel)}?exp=${exp}&sig=${sig}`;
}

function verifySign(bucket, rel, expStr, sig) {
  const exp = Number(expStr);
  if (!Number.isInteger(exp) || exp < Math.floor(Date.now() / 1000) - 5) return false;
  const expected = crypto.createHmac('sha256', MEDIA_SECRET).update(`${bucket}\n${rel}\n${exp}`).digest('base64url');
  const a = Buffer.from(expected), b = Buffer.from(String(sig || ''));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function sendJson(res, status, data) {
  const body = Buffer.from(JSON.stringify(data));
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': body.length,
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(body);
}

function sendText(res, status, text) {
  const body = Buffer.from(text);
  res.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8', 'Content-Length': body.length, 'Cache-Control': 'no-store' });
  res.end(body);
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY) { reject(new HttpError(413, 'request too large')); req.destroy(); return; }
      chunks.push(chunk);
    });
    req.on('end', () => { try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))); } catch { reject(new HttpError(400, 'invalid json')); } });
    req.on('error', reject);
  });
}

function bearer(req) {
  const m = /^Bearer\s+(.+)$/i.exec(String(req.headers.authorization || '').trim());
  return m ? m[1] : '';
}

async function supabaseRows(table, params, token) {
  const url = `${SUPABASE_URL}/rest/v1/${table}?${params}`;
  let res;
  try {
    res = await fetch(url, {
      headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(10000),
    });
  } catch (e) {
    throw new HttpError(502, 'Supabase is unavailable');
  }
  if (res.status === 401) throw new HttpError(401, 'invalid or expired session');
  if (!res.ok) throw new HttpError(502, `Supabase access check failed (${res.status})`);
  try { return await res.json(); } catch { throw new HttpError(502, 'Supabase returned invalid JSON'); }
}

// Проверяет доступ через RLS Supabase: запрос идёт под JWT ученика, поэтому видны только открытые ему уроки/материалы.
async function allowedPaths(bucket, paths, token) {
  const allowed = new Set();
  if (PUBLIC_BUCKETS.has(bucket)) return new Set(paths);
  if (!token) throw new HttpError(401, 'login required');

  if (bucket === 'episodes') {
    const series = new Set(paths.map((p) => p.split('/')[0]).filter((s) => /^[a-z0-9_-]+$/i.test(s)));
    for (const id of series) {
      const rows = await supabaseRows('lesson_content', `select=lesson_id&video_url=eq.${encodeURIComponent('episode:' + id)}&limit=1`, token);
      if (Array.isArray(rows) && rows.length) allowed.add(id);
    }
    return new Set([...paths].filter((p) => allowed.has(p.split('/')[0])));
  }

  if (bucket === 'materials') {
    for (const rel of paths) {
      const rows = await supabaseRows('materials', `select=id&storage_path=eq.${encodeURIComponent(rel)}&limit=1`, token);
      if (Array.isArray(rows) && rows.length) allowed.add(rel);
    }
    return allowed;
  }

  return allowed;
}

const MIME = {
  '.mp4': 'video/mp4', '.webm': 'video/webm', '.mov': 'video/quicktime', '.m4v': 'video/x-m4v',
  '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.ogg': 'audio/ogg', '.m4a': 'audio/mp4',
  '.pdf': 'application/pdf', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png',
  '.webp': 'image/webp', '.gif': 'image/gif', '.svg': 'image/svg+xml',
};

async function serveFile(req, res, bucket, rel, url) {
  const file = resolveFile(bucket, rel);
  if (!file) return sendText(res, 404, 'not found');
  const isPublic = PUBLIC_BUCKETS.has(bucket);
  if (!isPublic && !verifySign(bucket, rel, url.searchParams.get('exp'), url.searchParams.get('sig'))) return sendText(res, 403, 'link expired or invalid');
  if (req.method !== 'GET' && req.method !== 'HEAD') return sendText(res, 405, 'method not allowed');

  let stat;
  try { stat = await fsp.stat(file); } catch { return sendText(res, 404, 'not found'); }
  if (!stat.isFile()) return sendText(res, 404, 'not found');

  let start = 0, end = stat.size - 1, status = 200;
  const range = String(req.headers.range || '').trim();
  if (range) {
    const m = /^bytes=(\d*)-(\d*)$/.exec(range);
    if (!m || (m[1] === '' && m[2] === '')) return sendRangeError(res, stat.size);
    if (m[1] === '') { start = Math.max(0, stat.size - Number(m[2])); }
    else { start = Number(m[1]); if (m[2] !== '') end = Math.min(stat.size - 1, Number(m[2])); }
    if (!Number.isFinite(start) || !Number.isFinite(end) || start > end || start >= stat.size) return sendRangeError(res, stat.size);
    status = 206;
  }

  const headers = {
    'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream',
    'Content-Length': end - start + 1,
    'Accept-Ranges': 'bytes',
    'Cache-Control': isPublic ? 'public, max-age=3600' : 'private, max-age=600',
    'X-Content-Type-Options': 'nosniff',
    'Cross-Origin-Resource-Policy': 'same-origin',
  };
  if (status === 206) headers['Content-Range'] = `bytes ${start}-${end}/${stat.size}`;
  res.writeHead(status, headers);
  if (req.method === 'HEAD') return res.end();
  const stream = fs.createReadStream(file, { start, end });
  stream.on('error', () => { try { res.destroy(); } catch {} });
  stream.pipe(res);
}

function sendRangeError(res, size) {
  res.writeHead(416, { 'Content-Range': `bytes */${size}`, 'Cache-Control': 'no-store' });
  res.end();
}

async function handleSign(req, res) {
  if (req.method !== 'POST') return sendJson(res, 405, { error: 'POST only' });
  let body;
  try { body = await readJson(req); } catch (e) { return sendJson(res, e.status || 400, { error: e.message }); }
  const bucket = String(body.bucket || '');
  if (!LOCAL_BUCKETS.has(bucket) && !PUBLIC_BUCKETS.has(bucket)) return sendJson(res, 404, { error: 'unknown bucket' });
  if (!Array.isArray(body.paths) || !body.paths.length || body.paths.length > MAX_SIGN_PATHS) return sendJson(res, 400, { error: 'paths must be a non-empty array' });
  const paths = [...new Set(body.paths.map(cleanRel).filter(Boolean))];
  if (!paths.length) return sendJson(res, 400, { error: 'no valid paths' });
  const ttl = Math.min(MAX_TTL, Math.max(30, Number(body.expiresIn) || 3600));
  const token = bearer(req);
  const allower = await allowedPaths(bucket, paths, token);
  const exp = Math.floor(Date.now() / 1000) + ttl;
  const urls = {};
  for (const rel of paths) if (allower.has(rel)) urls[body.paths.find((p) => cleanRel(p) === rel) || rel] = sign(bucket, rel, exp);
  if (!Object.keys(urls).length) return sendJson(res, 403, { error: 'no access to requested files' });
  return sendJson(res, 200, { urls, exp });
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url || '/', 'http://localhost');
    if (url.pathname === '/media/health') return sendJson(res, 200, { ok: true, buckets: [...LOCAL_BUCKETS], public: [...PUBLIC_BUCKETS] });
    if (url.pathname === '/media/sign') return await handleSign(req, res);
    if (!url.pathname.startsWith(MEDIA_BASE + '/')) return sendText(res, 404, 'not found');
    const rest = url.pathname.slice(MEDIA_BASE.length + 1);
    const firstSlash = rest.indexOf('/');
    if (firstSlash < 1) return sendText(res, 404, 'not found');
    const bucket = decodeURIComponent(rest.slice(0, firstSlash));
    const rawRel = rest.slice(firstSlash + 1);
    let rel;
    try { rel = cleanRel(decodeURIComponent(rawRel)); } catch { rel = null; }
    if (!rel) return sendText(res, 400, 'invalid path');
    await serveFile(req, res, bucket, rel, url);
  } catch (e) {
    const status = e instanceof HttpError ? e.status : 500;
    if (status >= 500) console.error(new Date().toISOString(), req.method, req.url, e);
    if (!res.headersSent) sendJson(res, status, { error: status >= 500 ? 'internal error' : e.message });
    else try { res.destroy(); } catch {}
  }
});

server.listen(PORT, '127.0.0.1', () => console.log(`engineeringclub-media listening on 127.0.0.1:${PORT}, root=${MEDIA_ROOT}, buckets=${[...LOCAL_BUCKETS].join(',')}`));
process.on('SIGTERM', () => server.close(() => process.exit(0)));
