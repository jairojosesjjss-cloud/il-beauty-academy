// /api/checkout — crea una sesión de pago de Stripe para el carrito de /tienda/
//   POST { items: [{ id, qty }], entrega: "recoger" | "domicilio", zip, lang: "es" | "en" }
//   → { url }  (página de pago segura de Stripe)
// Variables de entorno en Vercel:
//   STRIPE_SECRET_KEY      (obligatoria) clave secreta de Stripe, empieza con sk_live_ o sk_test_
//   STRIPE_AUTOMATIC_TAX   (opcional) "1" para que Stripe Tax calcule el sales tax
//   STRIPE_TAX_RATE_ID     (opcional) id de una tasa de impuesto creada en Stripe (txr_...), si no usas Stripe Tax
'use strict';
const TIENDA = require('../tienda/productos.js');

const MAX_LINES = 30;
const MAX_QTY = 20;
const ALLOWED_HOST = /^(www\.)?ilbeautyacademy\.com$|\.vercel\.app$|^localhost(:\d+)?$/;
const ADDRESS = '5065 Deer Valley Rd, Suite 205, Antioch, CA 94531';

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

module.exports = async (req, res) => {
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return send(res, 405, { error: 'method' }); }
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return send(res, 503, { error: 'not_configured' });

  const body = await readBody(req);
  if (!body || !Array.isArray(body.items) || !body.items.length || body.items.length > MAX_LINES) return send(res, 400, { error: 'items' });
  const en = body.lang === 'en';

  // Los precios siempre salen de la lista del servidor, nunca del navegador
  const byId = {};
  TIENDA.PRODUCTOS.forEach((p) => { byId[p.id] = p; });
  const lines = [];
  const seen = {};
  let subtotal = 0; // en centavos
  for (const it of body.items) {
    const p = it && byId[it.id];
    const qty = it && Number(it.qty);
    if (!p || !Number.isInteger(qty) || qty < 1 || qty > MAX_QTY || seen[p.id]) return send(res, 400, { error: 'item' });
    if (!p.disponible || p.enLinea === false) return send(res, 400, { error: 'not_online', id: p.id });
    if (p.cat === 'navidad' && !TIENDA.MOSTRAR_NAVIDAD) return send(res, 400, { error: 'not_online', id: p.id });
    seen[p.id] = true;
    const cents = Math.round(p.precio * 100);
    subtotal += cents * qty;
    lines.push({ p, qty, cents });
  }

  const E = TIENDA.ENTREGA;
  const delivery = body.entrega === 'domicilio';
  if (delivery) {
    const zip = String(body.zip || '').trim();
    if (subtotal < Math.round(E.minimo * 100)) return send(res, 400, { error: 'min_delivery' });
    if (!E.zips.includes(zip)) return send(res, 400, { error: 'zip' });
  }

  const host = String(req.headers['x-forwarded-host'] || req.headers.host || '');
  const origin = ALLOWED_HOST.test(host) ? (host.startsWith('localhost') ? 'http://' : 'https://') + host : 'https://www.ilbeautyacademy.com';

  const f = new URLSearchParams();
  f.append('mode', 'payment');
  f.append('locale', en ? 'en' : 'es');
  f.append('success_url', origin + '/tienda/?pago=ok&session_id={CHECKOUT_SESSION_ID}');
  f.append('cancel_url', origin + '/tienda/?pago=cancelado');
  f.append('phone_number_collection[enabled]', 'true');
  f.append('billing_address_collection', 'auto');
  lines.forEach((l, i) => {
    const pre = 'line_items[' + i + ']';
    f.append(pre + '[quantity]', String(l.qty));
    f.append(pre + '[price_data][currency]', 'usd');
    f.append(pre + '[price_data][unit_amount]', String(l.cents));
    f.append(pre + '[price_data][product_data][name]', en ? l.p.name_en : l.p.nombre);
    f.append(pre + '[price_data][product_data][metadata][id]', l.p.id);
    if (process.env.STRIPE_TAX_RATE_ID && process.env.STRIPE_AUTOMATIC_TAX !== '1') f.append(pre + '[tax_rates][0]', process.env.STRIPE_TAX_RATE_ID);
    if (process.env.STRIPE_AUTOMATIC_TAX === '1') f.append(pre + '[price_data][tax_behavior]', 'exclusive');
  });
  if (process.env.STRIPE_AUTOMATIC_TAX === '1') f.append('automatic_tax[enabled]', 'true');

  if (delivery) {
    f.append('shipping_address_collection[allowed_countries][0]', 'US');
    f.append('shipping_options[0][shipping_rate_data][type]', 'fixed_amount');
    f.append('shipping_options[0][shipping_rate_data][fixed_amount][amount]', String(Math.round(E.costo * 100)));
    f.append('shipping_options[0][shipping_rate_data][fixed_amount][currency]', 'usd');
    f.append('shipping_options[0][shipping_rate_data][display_name]', en ? 'Home delivery (' + E.zonas + ')' : 'Entrega a domicilio (' + E.zonas + ')');
    if (process.env.STRIPE_AUTOMATIC_TAX === '1') f.append('shipping_options[0][shipping_rate_data][tax_behavior]', 'exclusive');
    f.append('custom_text[shipping_address][message]', en
      ? 'We deliver only in ' + E.zonas + '. We will message you to schedule the delivery.'
      : 'Solo entregamos en ' + E.zonas + '. Te escribiremos para coordinar la entrega.');
  } else {
    f.append('custom_text[submit][message]', en
      ? 'Pickup at ' + ADDRESS + '. We will message you when your order is ready.'
      : 'Recoges en ' + ADDRESS + '. Te avisamos cuando tu pedido esté listo.');
  }
  f.append('metadata[entrega]', delivery ? 'domicilio' : 'recoger');
  if (delivery) f.append('metadata[zip]', String(body.zip).trim());
  f.append('payment_intent_data[description]', 'Tienda IL Beauty · ' + (delivery ? 'Entrega a domicilio' : 'Recoger en el salón'));

  try {
    const r = await fetch('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/x-www-form-urlencoded' },
      body: f.toString()
    });
    const j = await r.json();
    if (!r.ok || !j.url) {
      console.error('stripe', r.status, j && j.error && j.error.message);
      return send(res, 502, { error: 'stripe' });
    }
    return send(res, 200, { url: j.url });
  } catch (e) {
    console.error('stripe fetch', e && e.message);
    return send(res, 502, { error: 'stripe' });
  }
};
