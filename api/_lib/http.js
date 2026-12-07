'use strict';
const crypto = require('crypto');

function send(res, code, obj, headers) {
  res.statusCode = code;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Robots-Tag', 'noindex');
  if (headers) Object.entries(headers).forEach(([k, v]) => res.setHeader(k, v));
  res.end(JSON.stringify(obj));
}

function readBody(req, max) {
  max = max || 200000;
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) return Promise.resolve(req.body);
  if (typeof req.body === 'string') { try { return Promise.resolve(JSON.parse(req.body)); } catch (e) { return Promise.resolve(null); } }
  return new Promise((resolve) => {
    let data = '';
    req.on('data', (c) => { data += c; if (data.length > max) { data = ''; req.destroy(); } });
    req.on('end', () => { try { resolve(data ? JSON.parse(data) : {}); } catch (e) { resolve(null); } });
    req.on('error', () => resolve(null));
  });
}

function query(req) {
  if (req.query && Object.keys(req.query).length) return req.query;
  try { return Object.fromEntries(new URL(req.url, 'http://x').searchParams); } catch (e) { return {}; }
}

function sha256(s) { return crypto.createHash('sha256').update(String(s)).digest('hex'); }
function randomToken(bytes) { return crypto.randomBytes(bytes || 32).toString('base64url'); }
function randomLetters(n) {
  const abc = 'abcdefghijklmnopqrstuvwxyz'; const b = crypto.randomBytes(n); let s = '';
  for (let i = 0; i < n; i++) s += abc[b[i] % 26];
  return s;
}

function clientIp(req) {
  return String(req.headers['x-forwarded-for'] || req.headers['x-real-ip'] || '').split(',')[0].trim() || 'local';
}

// Límite de intentos guardado en la base: max intentos por ventana de "seconds"
async function rateLimit(db, key, max, seconds) {
  const r = await db.query(
    `INSERT INTO rate_limits (key, count, window_start) VALUES ($1, 1, now())
     ON CONFLICT (key) DO UPDATE SET
       count = CASE WHEN rate_limits.window_start < now() - make_interval(secs => $2) THEN 1 ELSE rate_limits.count + 1 END,
       window_start = CASE WHEN rate_limits.window_start < now() - make_interval(secs => $2) THEN now() ELSE rate_limits.window_start END
     RETURNING count`, [key, seconds]);
  return r.rows[0].count <= max;
}

const SITE = 'https://www.ilbeautyacademy.com';
const ALLOWED_HOST = /^(www\.)?ilbeautyacademy\.com$|^il-beauty-academy[a-z0-9-]*\.vercel\.app$|^localhost(:\d+)?$|^127\.0\.0\.1(:\d+)?$/;
function origin(req) {
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || '');
  if (!ALLOWED_HOST.test(host)) return SITE;
  return (/^(localhost|127\.0\.0\.1)/.test(host) ? 'http' : 'https') + '://' + host;
}

function isTestKey() { return /^(sk|rk)_test_/.test(process.env.STRIPE_SECRET_KEY || ''); }
// Fase de prueba: claves reales bloqueadas hasta autorización explícita
function stripeKeyAllowed() {
  const k = process.env.STRIPE_SECRET_KEY || '';
  return !!k && (isTestKey() || process.env.STRIPE_ALLOW_LIVE === '1');
}

function money(c) { return '$' + (c / 100).toFixed(2); }

module.exports = { send, readBody, query, sha256, randomToken, randomLetters, clientIp, rateLimit, origin, isTestKey, stripeKeyAllowed, money, SITE };
