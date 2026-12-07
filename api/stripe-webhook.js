// /api/stripe-webhook — recibe los avisos (eventos) de Stripe sobre los pagos de la tienda.
//
// Variables de entorno en Vercel:
//   STRIPE_SECRET_KEY       la misma clave de prueba que usa /api/checkout
//   STRIPE_WEBHOOK_SECRET   "Signing secret" (whsec_…) del endpoint creado en
//                           Stripe → Developers → Webhooks, apuntando a <dominio>/api/stripe-webhook
//
// Eventos que maneja:
//   checkout.session.completed               → pedido pagado (o en espera si el pago es diferido)
//   checkout.session.async_payment_succeeded → pago diferido confirmado
//   checkout.session.async_payment_failed    → pago diferido rechazado
// Cada pedido pagado queda registrado en los logs de Vercel y en Stripe → Payments.
'use strict';
const Stripe = require('stripe');

function readRaw(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

async function fulfill(stripe, sessionId) {
  // Volvemos a pedir la sesión a Stripe para usar datos confirmados
  const s = await stripe.checkout.sessions.retrieve(sessionId, { expand: ['line_items'] });
  if (s.payment_status === 'unpaid') return { skipped: 'unpaid' };
  const order = {
    session: s.id,
    pago: s.payment_status,
    total: (s.amount_total / 100).toFixed(2),
    impuesto: ((s.total_details && s.total_details.amount_tax || 0) / 100).toFixed(2),
    modo: s.metadata && s.metadata.modo,
    zip: s.metadata && s.metadata.zip,
    cliente: s.customer_details && { nombre: s.customer_details.name, email: s.customer_details.email, tel: s.customer_details.phone },
    entrega: s.collected_information && s.collected_information.shipping_details || null,
    productos: (s.line_items && s.line_items.data || []).map((li) => li.quantity + ' × ' + li.description)
  };
  // Aquí se puede agregar un aviso por email/WhatsApp a Lorena en una fase siguiente.
  console.log('PEDIDO PAGADO', JSON.stringify(order));
  return order;
}

async function handler(req, res) {
  if (req.method !== 'POST') { res.statusCode = 405; res.setHeader('Allow', 'POST'); return res.end(); }
  const key = process.env.STRIPE_SECRET_KEY;
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!key || !secret) { res.statusCode = 503; return res.end('not configured'); }

  const stripe = new Stripe(key);
  let event;
  try {
    const raw = await readRaw(req);
    event = stripe.webhooks.constructEvent(raw, req.headers['stripe-signature'], secret);
  } catch (err) {
    console.error('webhook signature', err && err.message);
    res.statusCode = 400;
    return res.end('bad signature');
  }

  try {
    const obj = event.data.object;
    switch (event.type) {
      case 'checkout.session.completed':
      case 'checkout.session.async_payment_succeeded':
        await fulfill(stripe, obj.id);
        break;
      case 'checkout.session.async_payment_failed':
        console.log('PAGO RECHAZADO', obj.id);
        break;
      default:
        break;
    }
  } catch (err) {
    console.error('webhook handler', event.type, err && err.message);
    res.statusCode = 500; // Stripe reintentará
    return res.end('error');
  }
  res.statusCode = 200;
  res.setHeader('Content-Type', 'application/json');
  res.end('{"received":true}');
}

module.exports = handler;
// Stripe necesita el cuerpo original para verificar la firma
module.exports.config = { api: { bodyParser: false } };
module.exports.fulfill = fulfill;
