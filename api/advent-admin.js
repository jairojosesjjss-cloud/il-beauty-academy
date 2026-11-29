// /api/advent-admin  (requiere la contraseña ADVENT_ADMIN_PASSWORD)
//   GET                      contenido completo, configuración, estado de la base de datos y estadísticas
//   POST { content }         guarda cambios (necesita Upstash Redis)
//   POST { reset: true }     vuelve al contenido original
'use strict';
const L = require('./_advent/lib');

function hashToObj(arr) { const o = {}; if (Array.isArray(arr)) for (let i = 0; i < arr.length; i += 2) o[arr[i]] = parseInt(arr[i + 1], 10) || 0; return o; }

function validate(c) {
  if (!c || typeof c !== 'object' || !Array.isArray(c.surprises)) return 'formato';
  const cp = c.campaign || {};
  if (!Number.isInteger(cp.year) || cp.year < 2025 || cp.year > 2100) return 'año';
  if (!Number.isInteger(cp.month) || cp.month < 1 || cp.month > 12) return 'mes';
  if (!Number.isInteger(cp.startDay) || !Number.isInteger(cp.endDay) || cp.startDay < 1 || cp.endDay > 31 || cp.startDay > cp.endDay) return 'días';
  for (const s of c.surprises) {
    if (!Number.isInteger(s.day) || s.day < 1 || s.day > 31) return 'día ' + s.day;
    if (!['gift', 'message', 'grand'].includes(s.type)) return 'tipo día ' + s.day;
    for (const lg of ['es', 'en']) {
      const t = s[lg] || {};
      if (typeof t.text !== 'string' || !t.text.trim() || t.text.length > 400) return `texto ${lg} día ${s.day}`;
      for (const k of ['title', 'note', 'conditions']) if (t[k] != null && (typeof t[k] !== 'string' || t[k].length > 600)) return `${k} ${lg} día ${s.day}`;
    }
    if (s.validUntil != null && !/^\d{4}-\d{2}-\d{2}$/.test(s.validUntil)) return 'vigencia día ' + s.day;
    if (s.image != null && s.image !== '' && !/^(https:\/\/|\/)[^\s"'<>]+$/.test(s.image)) return 'imagen día ' + s.day;
  }
  return null;
}

module.exports = async (req, res) => {
  if (!L.isAdmin(req)) return L.send(res, 401, { error: 'auth' });
  let content;
  try { content = await L.loadContent(); } catch (e) { return L.send(res, 503, { error: 'not_configured', detail: e.message }); }
  const storage = L.redisConfigured();

  if (req.method === 'GET') {
    let stats = null;
    if (storage) {
      try {
        const y = content.campaign.year;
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
    if (!storage) return L.send(res, 409, { error: 'no_storage' });
    let b;
    try { b = await L.readBody(req); } catch (e) { return L.send(res, 400, { error: 'body' }); }
    try {
      if (b.reset) { await L.redis(['DEL', 'advent:content']); return L.send(res, 200, { ok: true }); }
      const err = validate(b.content);
      if (err) return L.send(res, 400, { error: 'invalid', detail: err });
      await L.redis(['SET', 'advent:content', JSON.stringify(b.content)]);
      return L.send(res, 200, { ok: true });
    } catch (e) { return L.send(res, 500, { error: 'save' }); }
  }
  L.send(res, 405, { error: 'method' });
};
