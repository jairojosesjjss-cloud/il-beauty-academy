// Calendario de Adviento IL Beauty Academy: funciones compartidas del servidor.
// Las sorpresas viven cifradas en content.enc.json (el repositorio es público).
// Variables en Vercel:
//   ADVENT_CONTENT_KEY     clave para descifrar las sorpresas (64 caracteres hex) — obligatoria
//   ADVENT_ADMIN_PASSWORD  contraseña del panel /navidad/admin — obligatoria para el panel
//   KV_REST_API_URL / KV_REST_API_TOKEN (o UPSTASH_REDIS_REST_URL / _TOKEN) — opcional:
//     base de datos Upstash Redis (gratis) para guardar cambios del panel y estadísticas.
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

// Estado de la campaña en un instante dado.
function campaignState(nowMs, campaign) {
  const c = campaign;
  const tz = c.timeZone || TZ;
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

/* ---------- Contenido cifrado ---------- */
function decryptDefault() {
  const hex = process.env.ADVENT_CONTENT_KEY || '';
  if (!/^[0-9a-f]{64}$/i.test(hex)) { const e = new Error('ADVENT_CONTENT_KEY no configurada'); e.code = 'NO_KEY'; throw e; }
  const key = Buffer.from(hex, 'hex');
  const d = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(ENCRYPTED.iv, 'base64'));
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
  out.generalConditions = Object.assign({}, base.generalConditions, out.generalConditions || {});
  const byDay = {};
  (out.surprises || []).forEach(s => { byDay[s.day] = s; });
  out.surprises = base.surprises.map(b => {
    const s = Object.assign({ active: true, validUntil: null, image: null, decor: 'stars' }, b, byDay[b.day] || {});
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

/* ---------- Upstash Redis (opcional) ---------- */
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

/* ---------- Administración ---------- */
function isAdmin(req) {
  const pass = process.env.ADVENT_ADMIN_PASSWORD || '';
  if (pass.length < 8) return false;
  const h = req.headers || {};
  const auth = (h.authorization || '').replace(/^Bearer\s+/i, '') || h['x-advent-admin'] || '';
  const a = Buffer.from(String(auth)), b = Buffer.from(pass);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

/* ---------- HTTP ---------- */
function send(res, status, obj) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  res.setHeader('CDN-Cache-Control', 'no-store');
  res.setHeader('Vercel-CDN-Cache-Control', 'no-store');
  res.setHeader('X-Robots-Tag', 'noindex');
  res.end(JSON.stringify(obj));
}
async function readBody(req) {
  if (req.body !== undefined) return typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body;
  const chunks = []; for await (const c of req) chunks.push(c);
  const raw = Buffer.concat(chunks).toString('utf8');
  return raw ? JSON.parse(raw) : {};
}
function query(req) {
  if (req.query) return req.query;
  return Object.fromEntries(new URL(req.url, 'http://x').searchParams);
}

module.exports = { TZ, partsAt, midnightAt, dateKey, campaignState, decryptDefault, loadContent, publicSurprise,
  redisConfigured, redis, redisPipeline, isAdmin, send, readBody, query };
