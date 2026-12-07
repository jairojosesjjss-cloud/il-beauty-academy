// /api/stripe-webhook — avisos de Stripe (tienda y cursos).
//   URL en Stripe (Preview protegida por Vercel):
//   https://<preview>/api/stripe-webhook?x-vercel-protection-bypass=<secreto de Vercel>
// Eventos: checkout.session.completed, checkout.session.async_payment_succeeded,
//          checkout.session.async_payment_failed, checkout.session.expired
// Variables: STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET (whsec_…), DATABASE_URL
// Cada evento se guarda en la base y se procesa una sola vez.
'use strict';
const { db } = require('./_lib/db');
const O = require('./_lib/orders');

function readRaw(req) {
  if (Buffer.isBuffer(req.body)) return Promise.resolve(req.body);
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

const HANDLED = ['checkout.session.completed', 'checkout.session.async_payment_succeeded', 'checkout.session.async_payment_failed', 'checkout.session.expired'];

async function handler(req, res) {
  const end = (code, msg) => { res.statusCode = code; res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(msg)); };
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return end(405, { error: 'method' }); }
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!process.env.STRIPE_SECRET_KEY || !secret) return end(503, { error: 'not_configured' });

  const stripe = O.stripeClient();
  let event;
  try {
    event = stripe.webhooks.constructEvent(await readRaw(req), req.headers['stripe-signature'], secret);
  } catch (err) {
    console.error('webhook signature', err && err.message);
    return end(400, { error: 'signature' });
  }
  if (HANDLED.indexOf(event.type) < 0) return end(200, { received: true, ignored: true });

  let d;
  try { d = await db(); } catch (e) { return end(503, { error: 'db' }); } // Stripe reintentará

  try {
    const ins = await d.query('INSERT INTO stripe_events (id, type) VALUES ($1,$2) ON CONFLICT (id) DO NOTHING RETURNING id', [event.id, event.type]);
    if (!ins.rows.length) {
      const prev = (await d.query('SELECT processed_at FROM stripe_events WHERE id = $1', [event.id])).rows[0];
      if (prev && prev.processed_at) return end(200, { received: true, duplicate: true });
    }
    const s = event.data.object;
    const kind = s.metadata && s.metadata.kind;
    let result;
    if (kind === 'curso') result = await require('./_lib/academy').handleSessionEvent(d, stripe, event.type, s);
    else result = await O.handleSessionEvent(d, stripe, event.type, s);
    await d.query('UPDATE stripe_events SET processed_at = now(), error = NULL WHERE id = $1', [event.id]);
    return end(200, { received: true, result });
  } catch (e) {
    console.error('webhook handler', event.type, e && e.message);
    try { await d.query('UPDATE stripe_events SET error = $2 WHERE id = $1', [event.id, String(e && e.message).slice(0, 500)]); } catch (x) { /* nada */ }
    return end(500, { error: 'handler' }); // Stripe reintentará
  }
}

module.exports = handler;
module.exports.config = { api: { bodyParser: false } };
