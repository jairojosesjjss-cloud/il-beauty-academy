// POST /api/advent-code  { day }
// Emite un código único de canje para la promoción de HOY (hora de California, validada en el servidor).
// Solo para promociones (no para mensajes). El código se guarda en Redis y se verifica/canjea desde el panel.
// Límites: 10 solicitudes por minuto y 4 códigos por día y promoción por visitante. No guarda datos personales.
'use strict';
const L = require('./_advent/lib');

module.exports = async (req, res) => {
  if (req.method !== 'POST') return L.send(res, 405, { error: 'method' });
  if (!(await L.rateLimit(req, 'code', 10, 60))) return L.tooMany(res, 60);
  if (!L.redisConfigured()) return L.send(res, 503, { error: 'no_storage' });
  let b;
  try { b = await L.readBody(req); } catch (e) { return L.send(res, 400, { error: 'body' }); }
  let content;
  try { content = await L.loadContent(); } catch (e) { return L.send(res, 503, { error: 'not_configured' }); }

  const now = Date.now();
  const st = L.campaignState(now, content.campaign);
  const day = b.day;
  if (st.phase !== 'active' || !Number.isInteger(day) || day !== st.day) return L.send(res, 403, { error: 'not_today' });
  const sur = content.surprises.find(x => x.day === day);
  if (!sur || sur.active === false || sur.type === 'message') return L.send(res, 403, { error: 'not_promo' });
  const until = L.endOfDay(sur.validUntil);
  if (until && now >= until) return L.send(res, 403, { error: 'expired' });

  const y = content.campaign.year;
  const perDay = await L.incr(`advent:rl:codeday:${L.clientId(req)}:${st.today}`, 2 * 86400);
  if (perDay > 4) return L.tooMany(res, 3600);

  const ttl = Math.ceil(((until || L.midnightAt(y + 1, 1, 31, L.TZ)) - now) / 1000) + 45 * 86400;
  try {
    for (let i = 0; i < 5; i++) {
      const code = L.newCode(day);
      const rec = JSON.stringify({ day, type: sur.type, issuedAt: now, validUntil: sur.validUntil || null });
      const ok = await L.redis(['SET', `advent:${y}:code:${code}`, rec, 'NX', 'EX', ttl]);
      if (ok === 'OK') {
        L.redisPipeline([['HINCRBY', `advent:${y}:events`, 'code_issued', 1], ['HINCRBY', `advent:${y}:surprise:${day}`, 'code_issued', 1]]).catch(() => {});
        return L.send(res, 200, { code, day, validUntil: sur.validUntil || null });
      }
    }
  } catch (e) { /* abajo */ }
  return L.send(res, 500, { error: 'code' });
};
