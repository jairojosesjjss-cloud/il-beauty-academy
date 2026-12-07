// /api/academia — inscripción en línea a los cursos
//   GET  ?curso=acrilico-basico&lang=es  → grupos con cupos disponibles, precio, apartado y política
//   GET  ?session_id=cs_…                → estado del pago (página /cursos/gracias/)
//   POST { action:'create', attempt, curso, session_id, plan:'deposito'|'completo', nombre, email, telefono,
//          accept_policy:true, politica_hash, expected_cents, lang } → { url }
//   POST { action:'cancel', attempt }    → libera el cupo si la alumna volvió sin pagar
// Sin base de datos o sin clave de Stripe de prueba, la página sigue funcionando con WhatsApp.
'use strict';
const { db } = require('./_lib/db');
const H = require('./_lib/http');
const AC = require('./_lib/academy');

module.exports = async (req, res) => {
  let d;
  try { d = await db(); } catch (e) {
    if (req.method === 'GET') return H.send(res, 200, { ok: false, pagos: false });
    return H.send(res, 503, { error: 'payments_disabled', reason: 'db' });
  }
  const stripeOk = H.stripeKeyAllowed();
  try {
    if (req.method === 'GET') {
      const q = H.query(req);
      if (q.session_id) {
        if (!stripeOk) return H.send(res, 503, { error: 'not_configured' });
        const id = String(q.session_id);
        if (!/^cs_(test|live)_[A-Za-z0-9]+$/.test(id)) return H.send(res, 400, { error: 'session' });
        const r = await AC.publicStatus(d, require('./_lib/orders').stripeClient(), id);
        return r ? H.send(res, 200, r) : H.send(res, 404, { error: 'not_found' });
      }
      const r = await AC.publicInfo(d, q.curso, q.lang === 'en' ? 'en' : 'es', stripeOk);
      return r ? H.send(res, 200, r) : H.send(res, 404, { ok: false, error: 'course' });
    }
    if (req.method !== 'POST') { res.setHeader('Allow', 'GET, POST'); return H.send(res, 405, { error: 'method' }); }
    if (!stripeOk) return H.send(res, 503, { error: 'payments_disabled', reason: 'stripe' });
    const b = await H.readBody(req);
    if (!b) return H.send(res, 400, { error: 'body' });
    if (!(await H.rateLimit(d, 'ac-ip:' + H.clientIp(req), 15, 600))) return H.send(res, 429, { error: 'too_many' });
    const stripe = require('./_lib/orders').stripeClient();
    if (b.action === 'cancel') return H.send(res, 200, await AC.cancelAttempt(d, stripe, b.attempt));
    if (b.action !== 'create') return H.send(res, 400, { error: 'action' });
    const r = await AC.createCheckout(d, stripe, { ...b, base: H.origin(req) });
    return H.send(res, r.code, r.body);
  } catch (e) {
    console.error('academia', e && e.type, e && e.code, e && e.message);
    return H.send(res, 502, { error: 'stripe' });
  }
};
