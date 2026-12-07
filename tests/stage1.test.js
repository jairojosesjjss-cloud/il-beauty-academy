// Prueba de la etapa 1 contra Stripe en modo prueba y una base PGlite en memoria.
// Ejecutar: STRIPE_SECRET_KEY=sk_test_… STRIPE_WEBHOOK_SECRET=whsec_local node tests/stage1.test.js
'use strict';
const assert = require('assert');
const { Readable } = require('stream');
(async () => {
  const tdb = await require('./testdb').install();
  const { db } = require('../api/_lib/db');
  const d = await db();
  const Stripe = require('stripe');
  const tienda = require('../api/tienda');
  const checkout = require('../api/checkout');
  const webhook = require('../api/stripe-webhook');
  const call = (h, method, body, url) => new Promise((resolve) => {
    const req = Readable.from(body && Buffer.isBuffer(body) ? [body] : []);
    req.method = method; req.url = url || '/'; req.headers = { host: 'localhost:8765', 'x-forwarded-for': '1.2.3.' + Math.floor(Math.random() * 200) };
    if (body && !Buffer.isBuffer(body)) req.body = body;
    if (body && Buffer.isBuffer(body)) req.headers['stripe-signature'] = body.sig;
    req.query = Object.fromEntries(new URL(req.url, 'http://x').searchParams);
    const res = { statusCode: 200, h: {}, setHeader(k, v) { this.h[k] = v; }, end(b) { resolve([this.statusCode, b ? JSON.parse(b) : null]); } };
    h(req, res);
  });
  const ok = (m) => console.log('  ✔', m);

  // Catálogo desde la base
  let [c, r] = await call(tienda, 'GET');
  assert.equal(r.ok, true); assert.equal(r.productos.length, 24); ok('catálogo desde la base: 24 productos, pagos=' + r.pagos);

  // Alumna: registro, código + correo, verificación
  await d.query(`INSERT INTO students (email, nombre, curso, code) VALUES ('maria@example.com','María García','Manicura Rusa','IL-MARIA-2027')`);
  process.env.OTP_DEBUG_LOG = '1';
  const logs = []; const orig = console.log; console.log = (...a) => { logs.push(a.join(' ')); };
  [c, r] = await call(tienda, 'POST', { action: 'student_start', email: 'MARIA@example.com ', code: 'il-maria-2027' });
  [c] = await call(tienda, 'POST', { action: 'student_start', email: 'otra@example.com', code: 'IL-MARIA-2027' });
  console.log = orig;
  const otpLine = logs.find((l) => l.startsWith('OTP PRUEBA'));
  assert(otpLine && logs.filter((l) => l.startsWith('OTP PRUEBA')).length === 1); ok('código enviado solo si correo + código coinciden');
  const otp = otpLine.split(' ').pop();
  [c, r] = await call(tienda, 'POST', { action: 'student_verify', email: 'maria@example.com', otp: '000000' === otp ? '111111' : '000000' });
  assert.equal(c, 400); ok('código equivocado rechazado');
  [c, r] = await call(tienda, 'POST', { action: 'student_verify', email: 'maria@example.com', otp });
  assert.equal(c, 200); const token = r.token; ok('alumna verificada, token emitido');
  [c, r] = await call(tienda, 'POST', { action: 'student_verify', email: 'maria@example.com', otp });
  assert.equal(c, 400); ok('el mismo código no se puede reutilizar');

  // Cotización: kit a precio alumna, 10% en sueltos; sin token = precio regular
  const items = [{ id: 'kit-manicura-rusa', qty: 1 }, { id: 'smart-builder-gel', v: 'Nude', qty: 2 }];
  [c, r] = await call(tienda, 'POST', { action: 'quote', items });
  assert.equal(r.subtotal_cents, 7145 + 3000); ok('sin verificar: precio regular $' + r.subtotal_cents / 100);
  [c, r] = await call(tienda, 'POST', { action: 'quote', items, student_token: token });
  assert.equal(r.subtotal_cents, 6000 + 2 * 1350); ok('alumna: kit $60 + gel $13.50 c/u = $' + r.subtotal_cents / 100);
  const expected = r.subtotal_cents;

  // Inventario: controlar stock del gel Nude = 3
  await d.query(`UPDATE inventory SET track = true, stock = 3 WHERE product_id = 'smart-builder-gel' AND variant = 'Nude'`);

  // Precio distinto al del carrito → rechazado
  [c, r] = await call(checkout, 'POST', { action: 'create', attempt: 'attempt-aaaaaaaaaaaa', items, student_token: token, expected_subtotal_cents: expected + 100, modo: 'recoger' });
  assert.equal(r.error, 'price_changed'); ok('si el precio del carrito no coincide, no se cobra');

  // Crear pago → reserva
  [c, r] = await call(checkout, 'POST', { action: 'create', attempt: 'attempt-bbbbbbbbbbbb', items, student_token: token, expected_subtotal_cents: expected, modo: 'recoger' });
  assert.equal(c, 200, JSON.stringify(r)); const url1 = r.url;
  let inv = (await d.query(`SELECT stock, reserved FROM inventory WHERE product_id='smart-builder-gel' AND variant='Nude'`)).rows[0];
  assert.deepEqual([inv.stock, inv.reserved], [3, 2]); ok('sesión creada y 2 unidades apartadas');
  // Doble clic → misma sesión
  [c, r] = await call(checkout, 'POST', { action: 'create', attempt: 'attempt-bbbbbbbbbbbb', items, student_token: token, expected_subtotal_cents: expected, modo: 'recoger' });
  assert.equal(r.url, url1); ok('doble clic devuelve la misma sesión (sin duplicar)');
  // Sin existencias suficientes para otra
  [c, r] = await call(checkout, 'POST', { action: 'create', attempt: 'attempt-cccccccccccc', items, student_token: token, expected_subtotal_cents: expected, modo: 'recoger' });
  assert.equal(r.error, 'out_of_stock'); ok('evita sobreventa: no hay existencias para otro pedido');

  // Monto en Stripe = carrito
  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, { httpClient: Stripe.createFetchHttpClient() });
  const sid = url1.match(/cs_test_[A-Za-z0-9]+/)[0];
  const sess = await stripe.checkout.sessions.retrieve(sid, { expand: ['line_items'] });
  assert.equal(sess.amount_subtotal, expected); ok('Stripe recibe exactamente $' + sess.amount_subtotal / 100 + ' antes de impuestos');

  // Webhook firmado: pago completado (simulado con la sesión real marcada como pagada)
  const order = (await d.query('SELECT id FROM orders WHERE stripe_session_id = $1', [sid])).rows[0];
  const fake = { ...sess, status: 'complete', payment_status: 'paid', payment_intent: 'pi_test_local', amount_total: expected + 584,
    total_details: { amount_tax: 584 }, customer_details: { email: 'maria@example.com', name: 'María García', phone: '+19255550000' } };
  const send = async (id, type, obj) => {
    const payload = JSON.stringify({ id, object: 'event', type, data: { object: obj } });
    const sig = stripe.webhooks.generateTestHeaderString({ payload, secret: process.env.STRIPE_WEBHOOK_SECRET });
    const buf = Buffer.from(payload); buf.sig = sig;
    return call(webhook, 'POST', buf);
  };
  [c, r] = await send('evt_1', 'checkout.session.completed', fake);
  assert.equal(c, 200); assert.equal(r.result.status, 'paid');
  inv = (await d.query(`SELECT stock, reserved FROM inventory WHERE product_id='smart-builder-gel' AND variant='Nude'`)).rows[0];
  assert.deepEqual([inv.stock, inv.reserved], [1, 0]); ok('pago confirmado: stock 3 → 1, reserva liberada');
  [c, r] = await send('evt_1', 'checkout.session.completed', fake);
  assert.equal(r.duplicate, true); ok('mismo evento repetido: ignorado');
  [c, r] = await send('evt_2', 'checkout.session.async_payment_succeeded', fake);
  inv = (await d.query(`SELECT stock FROM inventory WHERE product_id='smart-builder-gel' AND variant='Nude'`)).rows[0];
  assert.equal(inv.stock, 1); ok('otro evento del mismo pago: no descuenta dos veces');
  const pays = (await d.query('SELECT count(*)::int n FROM payments WHERE order_id = $1', [order.id])).rows[0].n;
  assert.equal(pays, 1); ok('un solo registro de pago');
  const o = (await d.query('SELECT * FROM orders WHERE id = $1', [order.id])).rows[0];
  assert.equal(o.status, 'paid'); assert.equal(o.tax_cents, 584); ok('pedido ' + o.number + ' guardado: pagado, impuesto $5.84, cliente ' + o.email);
  const mails = (await d.query('SELECT kind, to_addr, status FROM email_log ORDER BY id')).rows;
  ok('correos: ' + mails.map((m) => m.kind + '→' + m.to_addr + ' (' + m.status + ')').join(', '));

  // Vencimiento: crear otra con 1 unidad, luego expired → se libera
  const items2 = [{ id: 'smart-builder-gel', v: 'Nude', qty: 1 }];
  [c, r] = await call(tienda, 'POST', { action: 'quote', items: items2 });
  [c, r] = await call(checkout, 'POST', { action: 'create', attempt: 'attempt-dddddddddddd', items: items2, expected_subtotal_cents: r.subtotal_cents, modo: 'recoger' });
  assert.equal(c, 200, JSON.stringify(r));
  const sid2 = r.url.match(/cs_test_[A-Za-z0-9]+/)[0];
  inv = (await d.query(`SELECT reserved FROM inventory WHERE product_id='smart-builder-gel' AND variant='Nude'`)).rows[0];
  assert.equal(inv.reserved, 1);
  const s2 = await stripe.checkout.sessions.expire(sid2);
  [c, r] = await send('evt_3', 'checkout.session.expired', s2);
  inv = (await d.query(`SELECT stock, reserved FROM inventory WHERE product_id='smart-builder-gel' AND variant='Nude'`)).rows[0];
  assert.deepEqual([inv.stock, inv.reserved], [1, 0]); ok('sesión vencida: reserva liberada, stock intacto');

  // Cancelar al volver del pago
  [c, r] = await call(tienda, 'POST', { action: 'quote', items: items2 });
  [c, r] = await call(checkout, 'POST', { action: 'create', attempt: 'attempt-eeeeeeeeeeee', items: items2, expected_subtotal_cents: r.subtotal_cents, modo: 'recoger' });
  [c, r] = await call(checkout, 'POST', { action: 'cancel', attempt: 'attempt-eeeeeeeeeeee' });
  inv = (await d.query(`SELECT reserved FROM inventory WHERE product_id='smart-builder-gel' AND variant='Nude'`)).rows[0];
  assert.equal(r.cancelled, true); assert.equal(inv.reserved, 0); ok('cancelado al volver: se libera al instante');

  // Entrega: fuera de zona / mínimo / dentro de zona gratis
  const big = [{ id: 'smart-builder-gel', v: 'Clear', qty: 4 }];
  [c, r] = await call(checkout, 'POST', { action: 'create', attempt: 'attempt-ffffffffffff', items: big, expected_subtotal_cents: 6000, modo: 'entrega', zip: '90210' });
  assert.equal(r.error, 'delivery_zip');
  [c, r] = await call(checkout, 'POST', { action: 'create', attempt: 'attempt-gggggggggggg', items: [{ id: 'lima-zebra', qty: 1 }], expected_subtotal_cents: 160, modo: 'entrega', zip: '94519' });
  assert.equal(r.error, 'delivery_minimum');
  [c, r] = await call(checkout, 'POST', { action: 'create', attempt: 'attempt-hhhhhhhhhhhh', items: big, expected_subtotal_cents: 6000, modo: 'entrega', zip: '94519' });
  assert.equal(c, 200, JSON.stringify(r));
  const s3 = await stripe.checkout.sessions.retrieve(r.url.match(/cs_test_[A-Za-z0-9]+/)[0]);
  assert.equal(s3.shipping_options[0].shipping_amount, 0); ok('entrega local: fuera de zona y menos de $50 rechazados; dentro de zona gratis');

  // Base caída → pagos desactivados, catálogo responde
  global.__IL_TEST_DB__ = null; require('../api/_lib/db').resetForTests();
  const saved = process.env.DATABASE_URL; delete process.env.DATABASE_URL;
  [c, r] = await call(tienda, 'GET'); assert.equal(r.pagos, false);
  [c, r] = await call(checkout, 'POST', { action: 'create' }); assert.equal(r.error, 'payments_disabled');
  ok('sin base de datos: catálogo responde con pagos desactivados');
  console.log('\nETAPA 1: todas las pruebas pasaron');
})().catch((e) => { console.error('FALLÓ:', e); process.exit(1); });
