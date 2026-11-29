// Calendario de Adviento IL Beauty Academy: funciones compartidas del servidor.
// Las sorpresas viven cifradas en content.enc.json (el repositorio es público).
// Variables en Vercel (nunca llegan al navegador):
//   ADVENT_CONTENT_KEY     clave para descifrar las sorpresas (64 caracteres hex) — obligatoria
//   ADVENT_ADMIN_PASSWORD  contraseña del panel /navidad/admin (mínimo 8, recomendado 12+) — obligatoria para el panel
//   KV_REST_API_URL / KV_REST_API_TOKEN (o UPSTASH_REDIS_REST_URL / _TOKEN) — base de datos Upstash Redis:
//     necesaria para los códigos de canje, los límites de intentos, las estadísticas y guardar cambios del panel.
//   ADVENT_SESSION_SECRET  opcional: secreto para firmar las sesiones del panel (si no, se deriva de la contraseña).
'use strict';
const crypto = require('crypto');
const ENCRYPTED = require('./content.enc.json');

const TZ = 'America/Los_Angeles';

/* ---------- Fechas en California ---------- */
function partsAt(ms, tz) {
  const f = new Intl.DateTimeFormat('en-US', { timeZone: tz || TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
  const o = {};
  for (const p of f.formatToParts(new Date(ms))) if (p.type !== 'literal') o[p.type] = parseInt(p.value, 10);
  return { y: o.year, m: o.month, d: o.day, h: o.hour, mi: o.minute, s: o.second };
}
// Epoch (ms) de la medianoche de y-m-d en la zona horaria indicada.
function midnightAt(y, m, d, tz) {
  const guess = Date.UTC(y, m - 1, d, 12);
  const p = partsAt(guess, tz);
  const offset = Date.UTC(p.y, p.m - 1, p.d, p.h, p.mi, p.s) - guess; // zona - UTC
  return Date.UTC(y, m - 1, d) - offset;
}
function dateKey(p) { return `${p.y}-${String(p.m).padStart(2, '0')}-${String(p.d).padStart(2, '0')}`; }

// Estado de la campaña en un instante dado. Siempre con la hora del servidor y la zona de California.
function campaignState(nowMs, campaign) {
  const c = campaign;
  const tz = TZ;
  const p = partsAt(nowMs, tz);
  const start = midnightAt(c.year, c.month, c.startDay, tz);
  const end = midnightAt(c.year, c.month, c.endDay + 1, tz); // fin del último día
  let phase, day = null, target = null;
  if (!c.enabled) phase = 'off';
  else if (nowMs < start) { phase = 'before'; target = start; }
  else if (nowMs >= end) phase = 'after';
  else {
    phase = 'active';
    day = p.d;
    target = midnightAt(c.year, c.month, p.d + 1, tz);
  }
  return { phase, day, target, today: dateKey(p), parts: p };
}
// Fin (exclusivo) del día validUntil en California.
function endOfDay(key) { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key || ''); return m ? midnightAt(+m[1], +m[2], +m[3] + 1, TZ) : null; }

/* ---------- Contenido cifrado ---------- */
function contentKey() {
  const hex = process.env.ADVENT_CONTENT_KEY || '';
  if (!/^[0-9a-f]{64}$/i.test(hex)) { const e = new Error('not_configured'); e.code = 'NO_KEY'; throw e; }
  return Buffer.from(hex, 'hex');
}
function decryptDefault() {
  const d = crypto.createDecipheriv('aes-256-gcm', contentKey(), Buffer.from(ENCRYPTED.iv, 'base64'));
  d.setAuthTag(Buffer.from(ENCRYPTED.tag, 'base64'));
  const out = Buffer.concat([d.update(Buffer.from(ENCRYPTED.data, 'base64')), d.final()]);
  return JSON.parse(out.toString('utf8'));
}
// Contenido vigente: lo guardado desde el panel (Redis) o, si no hay, el contenido cifrado del repositorio.
async function loadContent() {
  const base = decryptDefault();
  if (redisConfigured()) {
    try {
      const saved = await redis(['GET', 'advent:content']);
      if (saved) return normalize(JSON.parse(saved), base);
    } catch (e) { /* si Redis falla, se usa el contenido base */ }
  }
  return normalize(base, base);
}
function normalize(c, base) {
  const out = JSON.parse(JSON.stringify(c));
  out.campaign = Object.assign({}, base.campaign, out.campaign || {});
  out.campaign.timeZone = TZ; // la zona horaria no se puede cambiar
  out.generalConditions = Object.assign({}, base.generalConditions, out.generalConditions || {});
  const byDay = {};
  (out.surprises || []).forEach(s => { if (s && Number.isInteger(s.day)) byDay[s.day] = s; });
  out.surprises = base.surprises.map(b => {
    const s = Object.assign({ active: true, validUntil: null, image: null, decor: 'stars' }, b, byDay[b.day] || {});
    s.day = b.day;
    s.es = Object.assign({}, b.es, (byDay[b.day] || {}).es || {});
    s.en = Object.assign({}, b.en, (byDay[b.day] || {}).en || {});
    return s;
  });
  return out;
}
// Sorpresa pública (solo un idioma y solo los campos visibles).
function publicSurprise(s, lang) {
  const t = s[lang] || s.es;
  return { day: s.day, type: s.type, title: t.title || null, text: t.text, note: t.note || null, conditions: t.conditions || null,
    validUntil: s.validUntil || null, image: s.image || null, decor: s.decor || 'stars' };
}

/* ---------- Upstash Redis ---------- */
function redisEnv() {
  return { url: process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || '', token: process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || '' };
}
function redisConfigured() { const r = redisEnv(); return !!(r.url && r.token); }
async function redis(cmd) {
  const r = redisEnv();
  const res = await fetch(r.url, { method: 'POST', headers: { Authorization: `Bearer ${r.token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(cmd) });
  if (!res.ok) throw new Error('redis ' + res.status);
  const j = await res.json();
  if (j.error) throw new Error(j.error);
  return j.result;
}
async function redisPipeline(cmds) {
  const r = redisEnv();
  const res = await fetch(r.url.replace(/\/$/, '') + '/pipeline', { method: 'POST', headers: { Authorization: `Bearer ${r.token}`, 'Content-Type': 'application/json' }, body: JSON.stringify(cmds) });
  if (!res.ok) throw new Error('redis ' + res.status);
  return (await res.json()).map(x => x.result);
}

/* ---------- Límites de solicitudes ---------- */
// Identificador anónimo del cliente (hash de la IP; nunca se guarda la IP).
function clientId(req) {
  const h = req.headers || {};
  const ip = String(h['x-real-ip'] || (h['x-forwarded-for'] || '').split(',')[0] || (req.socket && req.socket.remoteAddress) || 'x').trim();
  return crypto.createHash('sha256').update('il-advent|' + ip).digest('hex').slice(0, 20);
}
const memRL = new Map(); // respaldo por instancia si no hay Redis
function memIncr(key, ttlSec) {
  const now = Date.now(), e = memRL.get(key);
  if (!e || e.exp < now) { memRL.set(key, { n: 1, exp: now + ttlSec * 1000 }); if (memRL.size > 5000) memRL.clear(); return 1; }
  return ++e.n;
}
async function incr(key, ttlSec) {
  if (redisConfigured()) {
    try { const r = await redisPipeline([['INCR', key], ['EXPIRE', key, ttlSec, 'NX']]); return +r[0]; } catch (e) { /* cae al respaldo */ }
  }
  return memIncr(key, ttlSec);
}
async function peek(key) {
  if (redisConfigured()) { try { return +(await redis(['GET', key])) || 0; } catch (e) {} }
  const e = memRL.get(key); return e && e.exp > Date.now() ? e.n : 0;
}
// Devuelve true si la solicitud está permitida.
async function rateLimit(req, bucket, limit, windowSec) {
  const slot = Math.floor(Date.now() / 1000 / windowSec);
  const n = await incr(`advent:rl:${bucket}:${clientId(req)}:${slot}`, windowSec + 5);
  return n <= limit;
}
function tooMany(res, retrySec) { res.setHeader('Retry-After', String(retrySec || 60)); return send(res, 429, { error: 'rate_limited' }); }

/* ---------- Administración: sesiones firmadas ---------- */
const SESSION_TTL = 8 * 3600 * 1000;
function sessionSecret() {
  const pass = process.env.ADVENT_ADMIN_PASSWORD || '';
  const extra = process.env.ADVENT_SESSION_SECRET || '';
  return crypto.createHmac('sha256', 'il-advent-session-v1|' + extra).update(pass).digest();
}
function b64u(buf) { return Buffer.from(buf).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
function adminConfigured() { return (process.env.ADVENT_ADMIN_PASSWORD || '').length >= 8; }
function checkPassword(given) {
  const pass = process.env.ADVENT_ADMIN_PASSWORD || '';
  if (pass.length < 8 || typeof given !== 'string') return false;
  const a = crypto.createHash('sha256').update(given).digest(), b = crypto.createHash('sha256').update(pass).digest();
  return crypto.timingSafeEqual(a, b);
}
function issueSession() {
  const payload = b64u(JSON.stringify({ exp: Date.now() + SESSION_TTL, n: crypto.randomBytes(9).toString('hex') }));
  const sig = b64u(crypto.createHmac('sha256', sessionSecret()).update(payload).digest());
  return { token: payload + '.' + sig, exp: Date.now() + SESSION_TTL };
}
function verifySession(token) {
  if (!adminConfigured() || typeof token !== 'string' || token.length > 400) return false;
  const i = token.indexOf('.'); if (i < 1) return false;
  const payload = token.slice(0, i), sig = token.slice(i + 1);
  const good = b64u(crypto.createHmac('sha256', sessionSecret()).update(payload).digest());
  const a = Buffer.from(sig), b = Buffer.from(good);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;
  try { const p = JSON.parse(Buffer.from(payload.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString()); return typeof p.exp === 'number' && p.exp > Date.now(); } catch (e) { return false; }
}
function adminToken(req) {
  const h = req.headers || {};
  return String((h.authorization || '').replace(/^Bearer\s+/i, '') || h['x-advent-admin'] || '');
}
// Solo sesiones firmadas (la contraseña nunca se acepta fuera del inicio de sesión con límite de intentos).
function isAdmin(req) { return verifySession(adminToken(req)); }

/* ---------- Códigos de canje ---------- */
const CODE_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'; // sin 0/O ni 1/I
function newCode(day) {
  const bytes = crypto.randomBytes(8); let s = '';
  for (let i = 0; i < 8; i++) s += CODE_ALPHABET[bytes[i] % 32];
  return `IL${String(day).padStart(2, '0')}-${s.slice(0, 4)}-${s.slice(4)}`;
}
function normCode(c) {
  const raw = String(c || '').toUpperCase().replace(/[^0-9A-Z]/g, '').slice(0, 20);
  const m = /^IL(\d{2})([2-9A-HJ-NP-Z]{8})$/.exec(raw);
  if (!m || +m[1] < 1 || +m[1] > 31) return null;
  return `IL${m[1]}-${m[2].slice(0, 4)}-${m[2].slice(4)}`;
}

/* ---------- HTTP ---------- */
function send(res, status, obj) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.setHeader('CDN-Cache-Control', 'no-store');
  res.setHeader('Vercel-CDN-Cache-Control', 'no-store');
  res.setHeader('X-Robots-Tag', 'noindex');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.end(JSON.stringify(obj));
}
const MAX_BODY = 64 * 1024;
async function readBody(req) {
  if (req.body !== undefined) {
    const raw = typeof req.body === 'string' ? req.body : JSON.stringify(req.body);
    if (raw.length > MAX_BODY) throw new Error('too_large');
    return typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  }
  const chunks = []; let size = 0;
  for await (const c of req) { size += c.length; if (size > MAX_BODY) throw new Error('too_large'); chunks.push(c); }
  const raw = Buffer.concat(chunks).toString('utf8');
  return raw ? JSON.parse(raw) : {};
}
function query(req) {
  if (req.query) return req.query;
  return Object.fromEntries(new URL(req.url, 'http://x').searchParams);
}

module.exports = { TZ, partsAt, midnightAt, dateKey, campaignState, endOfDay, decryptDefault, loadContent, publicSurprise,
  redisConfigured, redis, redisPipeline, clientId, rateLimit, incr, peek, tooMany,
  adminConfigured, checkPassword, issueSession, verifySession, isAdmin, newCode, normCode, send, readBody, query };
