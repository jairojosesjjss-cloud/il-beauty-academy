// /api/advent-admin
//   POST { action:'login', password }      inicia sesión (máx. 5 intentos fallidos cada 15 min por visitante) → { token, exp }
//   GET  ?check=1                          comprueba la sesión
//   GET                                    contenido, configuración, estado de la base de datos y estadísticas
//   GET  ?code=IL07-XXXX-XXXX              verifica un código de canje
//   POST { action:'redeem', code }         marca un código como canjeado (una sola vez)
//   POST { content }                       guarda cambios (necesita Upstash Redis)
//   POST { reset: true }                   vuelve al contenido original
// Todo, excepto el inicio de sesión, requiere una sesión firmada válida (Authorization: Bearer <token>).
'use strict';
const L = require('./_advent/lib');

function hashToObj(arr) { const o = {}; if (Array.isArray(arr)) for (let i = 0; i < arr.length; i += 2) o[arr[i]] = parseInt(arr[i + 1], 10) || 0; return o; }
const sleep = ms => new Promise(r => setTimeout(r, ms));
const DATE = /^\d{4}-\d{2}-\d{2}$/;

function validate(c) {
  if (!c || typeof c !== 'object' || !Array.isArray(c.surprises) || c.surprises.length > 31) return 'formato';
  const cp = c.campaign || {};
  if (!Number.isInteger(cp.year) || cp.year < 2025 || cp.year > 2100) return 'año';
  if (!Number.isInteger(cp.month) || cp.month < 1 || cp.month > 12) return 'mes';
  if (!Number.isInteger(cp.startDay) || !Number.isInteger(cp.endDay) || cp.startDay < 1 || cp.endDay > 31 || cp.startDay > cp.endDay) return 'días';
  if (cp.timeZone != null && cp.timeZone !== L.TZ) return 'zona horaria (debe ser America/Los_Angeles)';
  if (typeof cp.enabled !== 'boolean') return 'activo';
  const gc = c.generalConditions || {};
  for (const lg of ['es', 'en']) if (gc[lg] != null && (typeof gc[lg] !== 'string' || gc[lg].length > 600)) return 'condiciones generales';
  const seen = new Set();
  for (const s of c.surprises) {
    if (!s || !Number.isInteger(s.day) || s.day < 1 || s.day > 31) return 'día';
    if (seen.has(s.day)) return 'día repetido ' + s.day; seen.add(s.day);
    if (!['gift', 'message', 'grand'].includes(s.type)) return 'tipo día ' + s.day;
    if (s.active != null && typeof s.active !== 'boolean') return 'activa día ' + s.day;
    if (s.decor != null && !['stars', 'branches', 'ornaments'].includes(s.decor)) return 'decoración día ' + s.day;
    for (const lg of ['es', 'en']) {
      const t = s[lg] || {};
      if (typeof t.text !== 'string' || !t.text.trim() || t.text.length > 400) return `texto ${lg} día ${s.day}`;
      for (const k of ['title', 'note', 'conditions']) if (t[k] != null && (typeof t[k] !== 'string' || t[k].length > 600)) return `${k} ${lg} día ${s.day}`;
    }
    if (s.validUntil != null && (!DATE.test(s.validUntil) || !L.endOfDay(s.validUntil))) return 'vigencia día ' + s.day;
    if (s.image != null && s.image !== '' && !/^(https:\/\/|\/(?!\/))[^\s"'<>()\\]+$/.test(s.image)) return 'imagen día ' + s.day;
  }
  return null;
}
// Solo los campos conocidos (descarta cualquier campo extra).
function clean(c) {
  const pick = (o, ks) => { const r = {}; ks.forEach(k => { if (o && o[k] !== undefined) r[k] = o[k]; }); return r; };
  return {
    campaign: Object.assign(pick(c.campaign, ['year', 'month', 'startDay', 'endDay', 'enabled']), { timeZone: L.TZ }),
    generalConditions: pick(c.generalConditions, ['es', 'en']),
    surprises: c.surprises.map(s => Object.assign(pick(s, ['day', 'type', 'active', 'validUntil', 'image', 'decor']),
      { es: pick(s.es, ['title', 'text', 'note', 'conditions']), en: pick(s.en, ['title', 'text', 'note', 'conditions']) }))
  };
}

async function login(req, res) {
  if (!L.adminConfigured()) return L.send(res, 503, { error: 'not_configured' });
  const cid = L.clientId(req), failKey = `advent:rl:loginfail:${cid}`, globalKey = `advent:rl:loginfail:all:${Math.floor(Date.now() / 3600000)}`;
  if ((await L.peek(failKey)) >= 5 || (await L.peek(globalKey)) >= 300) return L.tooMany(res, 900);
  let b;
  try { b = await L.readBody(req); } catch (e) { return L.send(res, 400, { error: 'body' }); }
  if (L.checkPassword(b.password)) {
    if (L.redisConfigured()) L.redis(['DEL', failKey]).catch(() => {});
    return L.send(res, 200, L.issueSession());
  }
  await L.incr(failKey, 900); await L.incr(globalKey, 3700);
  await sleep(500);
  return L.send(res, 401, { error: 'auth' });
}

async function lookup(y, code) {
  const [rec, red] = await L.redisPipeline([['GET', `advent:${y}:code:${code}`], ['GET', `advent:${y}:redeemed:${code}`]]);
  return { rec: rec ? JSON.parse(rec) : null, red: red ? JSON.parse(red) : null };
}

module.exports = async (req, res) => {
  if (!(await L.rateLimit(req, 'admin', 120, 60))) return L.tooMany(res, 60);
  const q = L.query(req);
  if (req.method === 'POST' && q.action === 'login') return login(req, res);
  let body = null;
  if (req.method === 'POST') {
    try { body = await L.readBody(req); } catch (e) { return L.send(res, 400, { error: 'body' }); }
    if (body && body.action === 'login') { req.body = body; return login(req, res); }
  }
  if (!L.isAdmin(req)) return L.send(res, 401, { error: 'auth' });
  if (req.method === 'GET' && q.check) return L.send(res, 200, { ok: true });

  let content;
  try { content = await L.loadContent(); } catch (e) { return L.send(res, 503, { error: 'not_configured' }); }
  const storage = L.redisConfigured();
  const y = content.campaign.year;

  // Verificar un código de canje
  if (req.method === 'GET' && q.code != null) {
    const code = L.normCode(q.code);
    if (!code) return L.send(res, 200, { valid: false, reason: 'format' });
    if (!storage) return L.send(res, 409, { error: 'no_storage' });
    const { rec, red } = await lookup(y, code);
    if (!rec) return L.send(res, 200, { valid: false, reason: 'not_found', code });
    const sur = content.surprises.find(s => s.day === rec.day) || {};
    const until = L.endOfDay(rec.validUntil);
    return L.send(res, 200, { valid: true, code, day: rec.day, type: rec.type, text: (sur.es || {}).text || '', conditions: (sur.es || {}).conditions || null,
      issuedAt: rec.issuedAt, validUntil: rec.validUntil, expired: !!(until && Date.now() >= until), redeemed: red });
  }

  if (req.method === 'GET') {
    let stats = null;
    if (storage) {
      try {
        const days = [];
        for (let d = 20; d <= 30; d++) days.push(`${y}-11-${String(d).padStart(2, '0')}`);
        for (let d = 1; d <= 31; d++) days.push(`${y}-12-${String(d).padStart(2, '0')}`);
        for (let d = 1; d <= 15; d++) days.push(`${y + 1}-01-${String(d).padStart(2, '0')}`);
        const cmds = [['HGETALL', `advent:${y}:events`], ['HGETALL', `advent:${y}:sources`]]
          .concat(days.map(k => ['HGETALL', `advent:${y}:daily:${k}`]))
          .concat(content.surprises.map(s => ['HGETALL', `advent:${y}:surprise:${s.day}`]));
        const r = await L.redisPipeline(cmds);
        const daily = {};
        days.forEach((k, i) => { const o = hashToObj(r[2 + i]); if (Object.keys(o).length) daily[k] = o; });
        const bySurprise = {};
        content.surprises.forEach((s, i) => { bySurprise[s.day] = hashToObj(r[2 + days.length + i]); });
        stats = { events: hashToObj(r[0]), sources: hashToObj(r[1]), daily, bySurprise };
      } catch (e) { stats = { error: 'No se pudieron leer las estadísticas.' }; }
    }
    const st = L.campaignState(Date.now(), content.campaign);
    return L.send(res, 200, { content, storage, stats, server: { now: Date.now(), phase: st.phase, day: st.day, today: st.today } });
  }

  if (req.method === 'POST') {
    const b = body || {};
    if (!storage) return L.send(res, 409, { error: 'no_storage' });
    try {
      if (b.action === 'redeem') {
        const code = L.normCode(b.code);
        if (!code) return L.send(res, 400, { error: 'format' });
        const { rec, red } = await lookup(y, code);
        if (!rec) return L.send(res, 404, { error: 'not_found' });
        if (red) return L.send(res, 409, { error: 'already_redeemed', redeemed: red });
        const until = L.endOfDay(rec.validUntil);
        if (until && Date.now() >= until) return L.send(res, 410, { error: 'expired' });
        const mark = { at: Date.now() };
        const ok = await L.redis(['SET', `advent:${y}:redeemed:${code}`, JSON.stringify(mark), 'NX', 'EX', 400 * 86400]);
        if (ok !== 'OK') { const again = await lookup(y, code); return L.send(res, 409, { error: 'already_redeemed', redeemed: again.red }); }
        L.redisPipeline([['HINCRBY', `advent:${y}:events`, 'code_redeemed', 1], ['HINCRBY', `advent:${y}:surprise:${rec.day}`, 'code_redeemed', 1]]).catch(() => {});
        return L.send(res, 200, { ok: true, code, day: rec.day, redeemed: mark });
      }
      if (b.reset === true) { await L.redis(['DEL', 'advent:content']); return L.send(res, 200, { ok: true }); }
      const err = validate(b.content);
      if (err) return L.send(res, 400, { error: 'invalid', detail: err });
      await L.redis(['SET', 'advent:content', JSON.stringify(clean(b.content))]);
      return L.send(res, 200, { ok: true });
    } catch (e) { return L.send(res, 500, { error: 'save' }); }
  }
  L.send(res, 405, { error: 'method' });
};
