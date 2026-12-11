// /api/checkout — pago con Stripe Checkout para la tienda
//   POST { action:'create', attempt, items:[{id,v,qty}], modo, zip, lang, student_token, expected_subtotal_cents } → { url }
//   POST { action:'cancel', attempt }      → libera lo apartado si la clienta volvió sin pagar
//   GET  ?session_id=cs_…                  → estado del pago (página de gracias)
// Variables en Vercel (solo Preview mientras dure la fase de prueba):
//   STRIPE_SECRET_KEY  clave de prueba (rk_test_… recomendado). Claves reales bloqueadas sin STRIPE_ALLOW_LIVE=1.
//   DATABASE_URL       base Neon de prueba. Sin base, los pagos se desactivan.
'use strict';
const { db } = require('./_lib/db');
const H = require('./_lib/http');
const O = require('./_lib/orders');

module.exports = async (req, res) => {
  if (!H.stripeKeyAllowed()) return H.send(res, 503, { error: process.env.STRIPE_SECRET_KEY ? 'live_disabled' : 'not_configured' });
  let d;
  try { d = await db(); } catch (e) { return H.send(res, 503, { error: 'payments_disabled', reason: 'db' }); }
  const stripe = O.stripeClient();

  try {
    if (req.method === 'GET') {
      const id = String(H.query(req).session_id || '');
      if (!/^cs_(test|live)_[A-Za-z0-9]+$/.test(id)) return H.send(res, 400, { error: 'session' });
      const o = (await d.query('SELECT number, status, total_cents, modo FROM orders WHERE stripe_session_id = $1', [id])).rows[0];
      if (!o) return H.send(res, 404, { error: 'not_found' });
      let status = o.status;
      if (status === 'pending_payment') {
        const s = await stripe.checkout.sessions.retrieve(id);
        status = s.status === 'complete' ? 'confirming' : s.status === 'open' ? 'open' : 'expired';
      }
      return H.send(res, 200, { number: o.number, status, total: o.total_cents, modo: o.modo });
    }
    if (req.method !== 'POST') { res.setHeader('Allow', 'GET, POST'); return H.send(res, 405, { error: 'method' }); }
    const b = await H.readBody(req);
    if (!b) return H.send(res, 400, { error: 'body' });
    if (!(await H.rateLimit(d, 'co-ip:' + H.clientIp(req), 20, 600))) return H.send(res, 429, { error: 'too_many' });

    if (b.action === 'cancel') return H.send(res, 200, await O.cancelAttempt(d, stripe, b.attempt));
    const r = await O.createCheckout(d, stripe, { ...b, base: H.origin(req) });
    return H.send(res, r.code, r.body);
  } catch (e) {
    console.error('checkout', e && e.type, e && e.code, e && e.message);
    return H.send(res, 502, { error: 'stripe' });
  }
};
