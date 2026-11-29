// GET /api/advent?lang=es|en
// Estado del calendario según la hora del servidor (California). Solo devuelve la sorpresa del día actual;
// las futuras y las expiradas nunca salen del servidor.
// Vista previa del administrador: ?simulate=2026-12-10T09:30 con la cabecera x-advent-admin.
'use strict';
const L = require('./_advent/lib');

module.exports = async (req, res) => {
  if (req.method !== 'GET') return L.send(res, 405, { error: 'method' });
  const q = L.query(req);
  const lang = q.lang === 'en' ? 'en' : 'es';
  let content;
  try { content = await L.loadContent(); }
  catch (e) { return L.send(res, 503, { error: 'not_configured' }); }

  let now = Date.now(), simulated = false;
  if (q.simulate) {
    if (!L.isAdmin(req)) return L.send(res, 401, { error: 'auth' });
    const m = String(q.simulate).match(/^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?$/);
    if (!m) return L.send(res, 400, { error: 'simulate' });
    const c = content.campaign;
    now = L.midnightAt(+m[1], +m[2], +m[3], c.timeZone) + ((+m[4] || 0) * 60 + (+m[5] || 0)) * 60000;
    simulated = true;
  }

  const c = content.campaign;
  const st = L.campaignState(now, c);
  const total = c.endDay - c.startDay + 1;
  const states = [];
  for (let d = c.startDay; d <= c.endDay; d++) {
    let s;
    if (st.phase === 'before' || st.phase === 'off') s = 'future';
    else if (st.phase === 'after') s = 'expired';
    else s = d < st.day ? 'expired' : d > st.day ? 'future' : 'available';
    if (s === 'available') {
      const sur = content.surprises.find(x => x.day === d);
      if (!sur || sur.active === false) s = 'inactive';
    }
    states.push({ day: d, state: s });
  }
  let surprise = null;
  if (st.phase === 'active') {
    const sur = content.surprises.find(x => x.day === st.day);
    if (sur && sur.active !== false) surprise = L.publicSurprise(sur, lang);
  }
  L.send(res, 200, {
    phase: st.phase, now, target: st.target, day: st.day, today: st.today,
    year: c.year, month: c.month, startDay: c.startDay, endDay: c.endDay, total,
    states, surprise, conditions: content.generalConditions[lang], lang, simulated
  });
};
