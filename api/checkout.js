// /api/checkout — crea una sesión de pago de Stripe Checkout para el carrito de /tienda/
//   POST { items: [{ id, v, qty }], modo: "recoger" | "entrega", zip, lang: "es" | "en" }
//   → { url }  (página de pago segura de Stripe)
//
// Variables de entorno en Vercel (Settings → Environment Variables):
//   STRIPE_SECRET_KEY   clave de Stripe. En Preview usa una clave de PRUEBA (rk_test_… o sk_test_…).
//                       Nunca pongas la clave en el código ni en el chat.
//
// Los precios SIEMPRE salen de /tienda/productos.js en el servidor, nunca del navegador.
// El sales tax lo calcula Stripe Tax (automatic_tax) con el registro de California.
'use strict';
const crypto = require('crypto');
const Stripe = require('stripe');
const TIENDA = require('../tienda/productos.js');

const MAX_LINES = 30;
const MAX_QTY = 20;
const STORE = { line1: '5065 Deer Valley Rd', line2: 'Suite 205', city: 'Antioch', state: 'CA', postal_code: '94531', country: 'US' };
const SITE = 'https://www.ilbeautyacademy.com';
// Solo devolvemos al cliente a nuestro dominio o a vistas previas de Vercel
const ALLOWED_HOST = /^(www\.)?ilbeautyacademy\.com$|^il-beauty-academy[a-z0-9-]*\.vercel\.app$|^localhost(:\d+)?$|^127\.0\.0\.1(:\d+)?$/;

function send(res, code, obj) {
  res.statusCode = code;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(obj));
}

function readBody(req) {
  if (req.body && typeof req.body === 'object') return Promise.resolve(req.body);
  if (typeof req.body === 'string') { try { return Promise.resolve(JSON.parse(req.body)); } catch (e) { return Promise.resolve(null); } }
  return new Promise((resolve) => {
    let data = '';
    req.on('data', (c) => { data += c; if (data.length > 20000) { data = ''; req.destroy(); } });
    req.on('end', () => { try { resolve(JSON.parse(data)); } catch (e) { resolve(null); } });
    req.on('error', () => resolve(null));
  });
}

function origin(req) {
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || '');
  if (!ALLOWED_HOST.test(host)) return SITE;
  const proto = /^(localhost|127\.0\.0\.1)/.test(host) ? 'http' : 'https';
  return proto + '://' + host;
}

function randomLetters(n) {
  const abc = 'abcdefghijklmnopqrstuvwxyz';
  let s = '';
  const bytes = crypto.randomBytes(n);
  for (let i = 0; i < n; i++) s += abc[bytes[i] % 26];
  return s;
}

// Revisa el carrito contra la lista del servidor. Devuelve { lines, subtotal } o { error }.
function validate(items) {
  if (!Array.isArray(items) || !items.length || items.length > MAX_LINES) return { error: 'items' };
  const byId = {};
  TIENDA.PRODUCTOS.forEach((p) => { byId[p.id] = p; });
  const seen = {};
  const lines = [];
  let subtotal = 0; // centavos
  for (const it of items) {
    const p = it && byId[it.id];
    const qty = it && Number(it.qty);
    const v = it && it.v ? String(it.v) : '';
    if (!p || !Number.isInteger(qty) || qty < 1 || qty > MAX_QTY) return { error: 'item' };
    if (p.disponible === false) return { error: 'sold_out', id: p.id };
    if (p.encargo) return { error: 'special_order', id: p.id };
    if (p.categoria === 'regalos' && !TIENDA.MOSTRAR_NAVIDAD) return { error: 'sold_out', id: p.id };
    const vars = p.variantes || [];
    if (vars.length ? vars.indexOf(v) < 0 : v) return { error: 'variant', id: p.id };
    const key = p.id + '|' + v;
    if (seen[key]) return { error: 'item' };
    seen[key] = true;
    // En pago en línea se cobra el precio regular; el precio de alumna se confirma por WhatsApp.
    const cents = Math.round(p.precio * 100);
    subtotal += cents * qty;
    lines.push({ p, v, qty, cents });
  }
  return { lines, subtotal };
}

// GET /api/checkout?session_id=cs_… → estado del pago para la página de gracias
async function status(req, res, key) {
  const id = String((req.query && req.query.session_id) || new URL(req.url, 'http://x').searchParams.get('session_id') || '');
  if (!/^cs_(test|live)_[A-Za-z0-9]+$/.test(id)) return send(res, 400, { error: 'session' });
  try {
    const s = await new Stripe(key).checkout.sessions.retrieve(id);
    return send(res, 200, { status: s.status, payment_status: s.payment_status, total: s.amount_total, modo: s.metadata && s.metadata.modo, livemode: s.livemode });
  } catch (err) {
    return send(res, 404, { error: 'not_found' });
  }
}

module.exports = async (req, res) => {
  const key = process.env.STRIPE_SECRET_KEY;
  if (req.method === 'GET' && key) return status(req, res, key);
  if (req.method !== 'POST') { res.setHeader('Allow', 'GET, POST'); return send(res, 405, { error: 'method' }); }
  if (!key) return send(res, 503, { error: 'not_configured' });
  // Fase de prueba: solo se aceptan claves de prueba hasta que se autorice cobrar de verdad.
  if (!/^(sk|rk)_test_/.test(key) && process.env.STRIPE_ALLOW_LIVE !== '1') return send(res, 503, { error: 'live_disabled' });

  const body = await readBody(req);
  if (!body) return send(res, 400, { error: 'body' });
  const en = body.lang === 'en';
  const v = validate(body.items);
  if (v.error) return send(res, 400, v);

  const E = TIENDA.ENTREGA;
  const modo = body.modo === 'entrega' ? 'entrega' : 'recoger';
  const zip = String(body.zip || '').trim();
  if (modo === 'entrega') {
    if (v.subtotal < E.minimo * 100) return send(res, 400, { error: 'delivery_minimum' });
    if (E.zips.indexOf(zip) < 0) return send(res, 400, { error: 'delivery_zip' });
  }

  const stripe = new Stripe(key);
  const base = origin(req);
  const tax_code = TIENDA.TAX_CODE || 'txcd_99999999';

  const line_items = v.lines.map(({ p, v: variant, qty, cents }) => ({
    quantity: qty,
    price_data: {
      currency: 'usd',
      unit_amount: cents,
      tax_behavior: 'exclusive', // los precios de la tienda no incluyen sales tax
      product_data: {
        name: (en && p.name_en ? p.name_en : p.nombre) + (variant ? ' — ' + variant : ''),
        tax_code,
        metadata: { product_id: p.id, variant }
      }
    }
  }));

  const params = {
    mode: 'payment',
    line_items,
    automatic_tax: { enabled: true },
    locale: en ? 'en' : 'es',
    phone_number_collection: { enabled: true },
    success_url: base + '/tienda/gracias/?session_id={CHECKOUT_SESSION_ID}' + (en ? '&lang=en' : ''),
    cancel_url: base + '/tienda/?carrito=1' + (en ? '&lang=en' : ''),
    integration_identifier: 'il-tienda-' + randomLetters(8),
    metadata: { modo, zip: modo === 'entrega' ? zip : '', origen: 'tienda' },
    payment_intent_data: {
      description: 'Tienda IL Beauty Academy · ' + (modo === 'entrega' ? 'entrega local ' + zip : 'recoger en Antioch'),
      metadata: { modo, zip: modo === 'entrega' ? zip : '' }
    },
    custom_text: {
      submit: { message: en
        ? (modo === 'entrega' ? 'Local delivery in ' + E.zonas_en + '. We will message you to schedule it.' : 'Pickup at 5065 Deer Valley Rd, Suite 205, Antioch, CA. We will message you when it is ready.')
        : (modo === 'entrega' ? 'Entrega local en ' + E.zonas + '. Te escribimos para coordinarla.' : 'Recoges en 5065 Deer Valley Rd, Suite 205, Antioch, CA. Te avisamos cuando esté listo.') }
    }
  };

  try {
    if (modo === 'entrega') {
      // Stripe Tax usa la dirección de entrega
      params.shipping_address_collection = { allowed_countries: ['US'] };
      params.shipping_options = [{ shipping_rate_data: {
        type: 'fixed_amount',
        fixed_amount: { amount: 0, currency: 'usd' },
        display_name: en ? 'Local delivery (orders $' + E.minimo + '+)' : 'Entrega local (compras desde $' + E.minimo + ')',
        tax_behavior: 'exclusive'
      } }];
    } else {
      // Recoger en tienda: el impuesto se calcula con la dirección de la academia
      const customer = await stripe.customers.create({
        shipping: { name: 'Recoger en IL Beauty Academy', address: STORE },
        metadata: { origen: 'tienda', modo: 'recoger' }
      });
      params.customer = customer.id;
      params.customer_update = { name: 'auto' };
    }
    const session = await stripe.checkout.sessions.create(params);
    return send(res, 200, { url: session.url });
  } catch (err) {
    console.error('checkout error', err && err.type, err && err.code, err && err.message);
    return send(res, 502, { error: 'stripe' });
  }
};

module.exports.validate = validate;
