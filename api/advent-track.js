// POST /api/advent-track  { event, day, source, lang }
// Cuenta visitas, aperturas, tarjetas guardadas, compartidos y clics a Booksy (no son reservas confirmadas).
// Sin base de datos configurada, responde 204 y no guarda nada. No guarda datos personales.
// Límite: 40 eventos por minuto por visitante (evita inflar las estadísticas).
'use strict';
const L = require('./_advent/lib');

const EVENTS = ['visit', 'open', 'view', 'save', 'share', 'whatsapp', 'booking_click'];
const SOURCES = ['instagram', 'facebook', 'whatsapp', 'direct', 'other'];

module.exports = async (req, res) => {
  if (req.method !== 'POST') return L.send(res, 405, { error: 'method' });
  let b;
  try { b = await L.readBody(req); } catch (e) { return L.send(res, 400, { error: 'body' }); }
  const event = EVENTS.includes(b.event) ? b.event : null;
  if (!event) return L.send(res, 400, { error: 'event' });
  if (!L.redisConfigured()) { res.statusCode = 204; return res.end(); }
  if (!(await L.rateLimit(req, 'track', 40, 60))) { res.statusCode = 204; return res.end(); } // se descarta en silencio
  const source = SOURCES.includes(b.source) ? b.source : 'other';
  const day = Number.isInteger(b.day) && b.day >= 1 && b.day <= 31 ? b.day : null;
  try {
    const p = L.partsAt(Date.now());
    const y = p.y, today = L.dateKey(p);
    const cmds = [
      ['HINCRBY', `advent:${y}:events`, event, 1],
      ['HINCRBY', `advent:${y}:daily:${today}`, event, 1],
      ['HINCRBY', `advent:${y}:sources`, `${source}:${event}`, 1]
    ];
    if (day) cmds.push(['HINCRBY', `advent:${y}:surprise:${day}`, event, 1]);
    await L.redisPipeline(cmds);
  } catch (e) { /* las estadísticas nunca deben romper la página */ }
  res.statusCode = 204; res.end();
};
