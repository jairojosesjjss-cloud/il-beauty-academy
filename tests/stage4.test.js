// Prueba de la etapa 4 (academia) contra Stripe Sandbox y una base PGlite en memoria.
// Ejecutar: STRIPE_SECRET_KEY=sk_test_… STRIPE_WEBHOOK_SECRET=whsec_local node tests/stage4.test.js
'use strict';
const RUN = Math.random().toString(36).slice(2, 10);
const A = (x) => 'attempt-' + x + '-' + RUN;
const assert = require('assert');
const { Readable } = require('stream');
(async () => {
  await require('./testdb').install();
  const { db } = require('../api/_lib/db');
  const d = await db();
  const academia = require('../api/academia');
  const webhook = require('../api/stripe-webhook');
  const AC = require('../api/_lib/academy');
  const Auth = require('../api/_lib/auth');
  const stripe = require('../api/_lib/orders').stripeClient();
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
  const send = async (id, type, obj) => {
    const payload = JSON.stringify({ id, object: 'event', type, data: { object: obj } });
    const buf = Buffer.from(payload); buf.sig = stripe.webhooks.generateTestHeaderString({ payload, secret: process.env.STRIPE_WEBHOOK_SECRET });
    return call(webhook, 'POST', buf);
  };
  const hash = Auth.hashPassword('clave-prueba-123');
  const u = (await d.query(`INSERT INTO admin_users (username, nombre, pass_hash) VALUES ('lorena','Lorena',$1) RETURNING id, username`, [hash])).rows[0];
  const studentSave = async (dd, user, b) => {
    const s = b.student; const code = 'IL-' + s.nombre.split(' ')[0].toUpperCase() + '-123';
    const r = await dd.query('INSERT INTO students (email, nombre, curso, code) VALUES ($1,$2,$3,$4) RETURNING id', [s.email, s.nombre, s.curso, code]);
    return { ok: true, id: r.rows[0].id, code };
  };
  const adm = (b) => AC.adminAction(d, u, b, { studentSave, base: 'http://localhost:8765' });

  // Sin grupos ni política: no se cobra
  let [c, r] = await call(academia, 'GET', null, '/?curso=acrilico-basico');
  assert.equal(r.ok, true); assert.equal(r.sesiones.length, 0); assert.equal(r.pagos, false); assert.equal(r.motivo, 'policy_missing');
  assert.equal(r.curso.precio_cents, 85000); assert.equal(r.curso.deposito_cents, 20000);
  ok('sin política escrita: pago en línea bloqueado; precio $850, apartado $200 desde la base');

  await d.query(`INSERT INTO settings (key, value) VALUES ('politica_cursos', $1) ON CONFLICT (key) DO UPDATE SET value = $1`, [JSON.stringify('Política de prueba (texto escrito por la academia).')]);
  let x = await adm({ action: 'ac_session_save', session: { course_id: 'acrilico-basico', nombre: 'Grupo prueba', fechas: 'Fechas de prueba', horario: '9:00–2:00', capacidad: 2 } });
  const sid = x.id;
  [c, r] = await call(academia, 'GET', null, '/?curso=acrilico-basico');
  assert.equal(r.pagos, true); assert.equal(r.sesiones[0].disponibles, 2);
  const pol = r.politica_hash;
  await adm({ action: 'ac_session_save', session: { id: sid, course_id: 'acrilico-basico', nombre: 'Grupo prueba', nombre_en: 'Test group', fechas: 'Fechas de prueba', horario: '9:00–2:00', capacidad: 2 } });
  [c, r] = await call(academia, 'GET', null, '/?curso=acrilico-basico&lang=en');
  assert.equal(r.sesiones[0].nombre, 'Test group');
  [c, r] = await call(academia, 'GET', null, '/?curso=acrilico-basico');
  assert.equal(r.sesiones[0].nombre, 'Grupo prueba');
  ok('nombre del grupo en inglés en la versión en inglés');
  ok('grupo creado en el panel: 2 cupos visibles, pago habilitado');

  const base = { action: 'create', curso: 'acrilico-basico', session_id: sid, plan: 'deposito', nombre: 'Ana Prueba', email: 'ana@example.com', telefono: '(925) 555-0101', accept_policy: true, politica_hash: pol, expected_cents: 20000 };
  [c, r] = await call(academia, 'POST', { ...base, attempt: A('a'), expected_cents: 85000 });
  assert.equal(c, 409); assert.equal(r.error, 'price_changed');
  [c, r] = await call(academia, 'POST', { ...base, attempt: A('b'), accept_policy: false });
  assert.equal(r.error, 'policy_changed');
  [c, r] = await call(academia, 'POST', { ...base, attempt: A('c'), politica_hash: 'otra' });
  assert.equal(r.error, 'policy_changed');
  ok('monto distinto al de la base o política no aceptada: no se cobra');

  [c, r] = await call(academia, 'POST', { ...base, attempt: A('d') });
  assert.equal(c, 200, JSON.stringify(r)); assert(/^https:\/\/checkout\.stripe\.com\//.test(r.url));
  const e1 = (await d.query(`SELECT * FROM enrollments WHERE attempt_id = $1`, [A('d')])).rows[0];
  const s1 = await stripe.checkout.sessions.retrieve(e1.stripe_session_id);
  assert.equal(s1.amount_total, 20000); assert.equal(s1.metadata.kind, 'curso');
  ok('apartado: sesión de Stripe por $200.00 (' + e1.number + ')');
  [c, r] = await call(academia, 'POST', { ...base, attempt: A('d') });
  assert.equal(r.url, s1.url); ok('doble clic: misma sesión de pago');
  [c, r] = await call(academia, 'POST', { ...base, attempt: A('e') });
  assert.equal(r.error, 'in_progress'); ok('mismo correo en el mismo grupo: no se duplica');

  [c, r] = await call(academia, 'POST', { ...base, attempt: A('f'), nombre: 'Bea Prueba', email: 'bea@example.com', plan: 'completo', expected_cents: 85000 });
  assert.equal(c, 200);
  const e2 = (await d.query(`SELECT * FROM enrollments WHERE attempt_id = $1`, [A('f')])).rows[0];
  [c, r] = await call(academia, 'POST', { ...base, attempt: A('g'), nombre: 'Caro Prueba', email: 'caro@example.com' });
  assert.equal(r.error, 'full');
  [c, r] = await call(academia, 'GET', null, '/?curso=acrilico-basico');
  assert.equal(r.sesiones[0].disponibles, 0);
  ok('cupo lleno (2 de 2, incluidos pagos en curso): la tercera no puede pagar');

  // Webhook: apartado pagado
  const paid1 = { ...s1, status: 'complete', payment_status: 'paid', payment_intent: 'pi_test_curso1', amount_subtotal: 20000, amount_total: 20000, total_details: { amount_tax: 0 }, customer_details: { email: 'ana@example.com', name: 'Ana Prueba' } };
  [c, r] = await send('evt_c1', 'checkout.session.completed', paid1);
  assert.equal(c, 200); assert.equal(r.result.status, 'reserved');
  [c, r] = await send('evt_c1', 'checkout.session.completed', paid1);
  assert.equal(r.duplicate, true);
  [c, r] = await send('evt_c2', 'checkout.session.async_payment_succeeded', paid1);
  let e = (await d.query('SELECT * FROM enrollments WHERE id = $1', [e1.id])).rows[0];
  assert.equal(e.pagado_cents, 20000); assert.equal(e.status, 'reserved');
  ok('webhook: apartado confirmado una sola vez ($200 pagado, saldo $650)');
  const mails = (await d.query(`SELECT kind, to_addr FROM email_log WHERE kind LIKE 'enrollment_%'`)).rows;
  assert.equal(mails.length, 2); ok('correos de inscripción registrados: ' + mails.map((m) => m.kind + '→' + m.to_addr).join(', '));

  // Sesión de Bea vence: se libera el cupo
  const s2 = await stripe.checkout.sessions.retrieve(e2.stripe_session_id);
  [c, r] = await send('evt_c3', 'checkout.session.expired', { ...s2, status: 'expired' });
  assert.equal(r.result.status, 'expired');
  [c, r] = await call(academia, 'POST', { ...base, attempt: A('h'), nombre: 'Caro Prueba', email: 'caro@example.com' });
  assert.equal(c, 200); ok('pago vencido: cupo liberado y otra alumna pudo apartar');
  [c, r] = await call(academia, 'POST', { action: 'cancel', attempt: A('h') });
  assert.equal(r.cancelled, true); ok('volvió sin pagar: cupo liberado al instante');

  // Página de gracias
  [c, r] = await call(academia, 'GET', null, '/?session_id=' + s1.id);
  assert.equal(r.number, e1.number); assert.equal(r.saldo_cents, 65000); ok('estado público: ' + r.status + ', saldo $650');

  // Panel: pago presencial, link de saldo, pago del saldo por webhook
  x = await adm({ action: 'ac_payment', id: e1.id, amount: '700', method: 'efectivo' });
  assert.equal(x.error, 'amount');
  x = await adm({ action: 'ac_payment', id: e1.id, amount: '300', method: 'efectivo' });
  assert.equal(x.saldo, 35000); ok('pago en efectivo de $300 registrado; no permite pagar de más');
  x = await adm({ action: 'ac_link', id: e1.id });
  assert(x.url && x.amount === 35000);
  const l1 = (await d.query('SELECT * FROM enrollment_links WHERE enrollment_id = $1 ORDER BY id', [e1.id])).rows;
  x = await adm({ action: 'ac_link', id: e1.id });
  const links = (await d.query('SELECT status FROM enrollment_links WHERE enrollment_id = $1 ORDER BY id', [e1.id])).rows.map((l) => l.status);
  assert.deepEqual(links, ['cancelled', 'open']); ok('link de saldo por $350 en Stripe; al generar otro, el anterior se cierra');
  const lk = (await d.query(`SELECT * FROM enrollment_links WHERE status = 'open' AND enrollment_id = $1`, [e1.id])).rows[0];
  const s3 = await stripe.checkout.sessions.retrieve(lk.stripe_session_id);
  assert.equal(s3.amount_total, 35000); assert.equal(s3.metadata.pago, 'saldo');
  [c, r] = await send('evt_c4', 'checkout.session.completed', { ...s3, status: 'complete', payment_status: 'paid', payment_intent: 'pi_test_saldo1', amount_subtotal: 35000, total_details: { amount_tax: 0 } });
  e = (await d.query('SELECT * FROM enrollments WHERE id = $1', [e1.id])).rows[0];
  assert.equal(e.status, 'paid'); assert.equal(e.pagado_cents, 85000);
  assert.equal((await d.query('SELECT status FROM enrollment_links WHERE id = $1', [lk.id])).rows[0].status, 'paid');
  ok('saldo pagado por el link: inscripción completa ($850)');
  x = await adm({ action: 'ac_link', id: e1.id }); assert.equal(x.error, 'status'); ok('sin saldo: no se generan más links');
  assert.equal(l1.length, 1);

  // Inscripción manual y sobrecupo
  x = await adm({ action: 'ac_enroll_manual', session_id: sid, nombre: 'Dani Presencial', email: 'dani@example.com', pagado: '200', method: 'zelle' });
  assert.equal(x.ok, true);
  x = await adm({ action: 'ac_enroll_manual', session_id: sid, nombre: 'Eva Extra', email: 'eva@example.com', pagado: '0' });
  assert.equal(x.error, 'full');
  x = await adm({ action: 'ac_enroll_manual', session_id: sid, nombre: 'Dani Presencial', email: 'dani@example.com', pagado: '0', sobrecupo: true });
  assert.equal(x.error, 'already_enrolled');
  ok('inscripción presencial con Zelle; grupo lleno y duplicados bloqueados');
  x = await adm({ action: 'ac_session_save', session: { id: sid, course_id: 'acrilico-basico', nombre: 'Grupo prueba', fechas: 'Fechas de prueba', capacidad: 1 } });
  assert.equal(x.error, 'below_used'); ok('no se puede bajar la capacidad por debajo de las inscritas');

  // Reembolso con contraseña
  const cash = (await d.query(`SELECT id FROM payments WHERE enrollment_id = $1 AND method = 'efectivo'`, [e1.id])).rows[0];
  x = await adm({ action: 'ac_refund', id: e1.id, payment_id: cash.id, password: 'mala' });
  assert.equal(x.error, 'password');
  x = await adm({ action: 'ac_refund', id: e1.id, payment_id: cash.id, amount: '100', method: 'efectivo', password: 'clave-prueba-123' });
  e = (await d.query('SELECT * FROM enrollments WHERE id = $1', [e1.id])).rows[0];
  assert.equal(e.pagado_cents, 75000); assert.equal(e.status, 'reserved');
  ok('reembolso pide contraseña; devolución de $100 deja saldo de $100');

  // Beneficios de tienda
  x = await adm({ action: 'ac_benefit', id: e1.id });
  assert(x.code); ok('beneficios de tienda activados: código ' + x.code);
  const det = await adm({ action: 'ac_enrollment', id: e1.id });
  assert.equal(det.student.code, x.code); assert(det.payments.length >= 4);
  const ov = await adm({ action: 'ac_overview' });
  assert.equal(ov.totals.activas, 2); ok('resumen: ' + ov.totals.activas + ' inscritas activas, saldo pendiente $' + ov.totals.saldo / 100);

  console.log('ETAPA 4: todas las pruebas pasaron');
  process.exit(0);
})().catch((e) => { console.error('FALLÓ:', e); process.exit(1); });
