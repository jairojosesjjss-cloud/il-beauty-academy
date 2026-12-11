// Prueba integral de Academia (Manicura Rusa Pro) contra Stripe Sandbox real y una base PGlite en memoria.
// Las sesiones de Checkout y los pagos se crean de verdad en Stripe Sandbox; el aviso del webhook se firma localmente.
// Los correos se capturan antes de llegar a Resend para revisar destinatario, idioma y contenido.
// Ejecutar: STRIPE_SECRET_KEY=sk_test_… STRIPE_WEBHOOK_SECRET=whsec_local node tests/academia-e2e.test.js
'use strict';
const RUN = Math.random().toString(36).slice(2, 10);
const A = (x) => 'prueba-' + x + '-' + RUN;
const assert = require('assert');
const { Readable } = require('stream');

// Captura de correos (no se envía nada)
process.env.RESEND_API_KEY = 're_prueba_local';
const MAILS = [];
const realFetch = global.fetch;
global.fetch = async (url, opts) => {
  if (String(url).indexOf('api.resend.com') >= 0) { MAILS.push(JSON.parse(opts.body)); return new Response(JSON.stringify({ id: 'email_' + MAILS.length }), { status: 200, headers: { 'Content-Type': 'application/json' } }); }
  return realFetch(url, opts);
};

(async () => {
  await require('./testdb').install();
  const { db } = require('../api/_lib/db');
  const d = await db();
  const academia = require('../api/academia');
  const webhook = require('../api/stripe-webhook');
  const AC = require('../api/_lib/academy');
  const Auth = require('../api/_lib/auth');
  const stripe = require('../api/_lib/orders').stripeClient();
  const ok = (m) => console.log('  ✔', m);
  const call = (h, method, body, url) => new Promise((resolve) => {
    const req = Readable.from(body && Buffer.isBuffer(body) ? [body] : []);
    req.method = method; req.url = url || '/'; req.headers = { host: 'localhost:8765', 'x-forwarded-for': '1.2.3.' + Math.floor(Math.random() * 250) };
    if (body && !Buffer.isBuffer(body)) req.body = body;
    if (body && Buffer.isBuffer(body)) req.headers['stripe-signature'] = body.sig;
    req.query = Object.fromEntries(new URL(req.url, 'http://x').searchParams);
    const res = { statusCode: 200, h: {}, setHeader(k, v) { this.h[k] = v; }, end(b) { resolve([this.statusCode, b ? JSON.parse(b) : null]); } };
    h(req, res);
  });
  let evn = 0;
  const send = async (type, obj) => {
    const payload = JSON.stringify({ id: 'evt_prueba_' + RUN + '_' + (++evn), object: 'event', type, data: { object: obj } });
    const buf = Buffer.from(payload); buf.sig = stripe.webhooks.generateTestHeaderString({ payload, secret: process.env.STRIPE_WEBHOOK_SECRET });
    return call(webhook, 'POST', buf);
  };
  // Pago real en Sandbox (tarjeta de prueba) para obtener un payment_intent reembolsable
  const realPI = async (amount, md) => (await stripe.paymentIntents.create({ amount, currency: 'usd', payment_method: 'pm_card_visa', confirm: true, automatic_payment_methods: { enabled: true, allow_redirects: 'never' }, description: 'PRUEBA academia ' + RUN, metadata: md || {} })).id;
  const paid = async (sessionId, pi) => {
    const s = await stripe.checkout.sessions.retrieve(sessionId);
    return send('checkout.session.completed', { ...s, status: 'complete', payment_status: 'paid', payment_intent: pi, customer_details: { email: s.customer_email, phone: '+19255550199' } });
  };
  const sidOf = (url) => null; // la URL de Checkout no incluye el id; se toma de la base
  const enr = async (num) => (await d.query('SELECT * FROM enrollments WHERE id = $1', [Number(String(num).replace('CU-', '')) - 1000])).rows[0];

  const hash = Auth.hashPassword('clave-prueba-123');
  const u = (await d.query(`INSERT INTO admin_users (username, nombre, pass_hash) VALUES ('lorena','Lorena',$1) RETURNING id, username`, [hash])).rows[0];
  const adm = (b) => AC.adminAction(d, u, b, { studentSave: async () => ({ ok: true }), base: 'http://localhost:8765' });

  // Políticas escritas por la academia (en esta prueba, texto de ejemplo)
  await d.query(`INSERT INTO settings (key, value) VALUES ('politica_cursos', $1), ('politica_cursos_en', $2) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`,
    [JSON.stringify('PRUEBA: texto de política de ejemplo.'), JSON.stringify('TEST: sample policy text.')]);

  // 1-2. Grupo de PRUEBA con 6 cupos y fechas futuras; precio oficial sin cambios
  const cur0 = (await d.query(`SELECT precio_cents, deposito_cents FROM courses WHERE id = 'manicura-rusa-pro'`)).rows[0];
  assert.equal(cur0.precio_cents, 110000); assert.equal(cur0.deposito_cents, 20000);
  let x = await adm({ action: 'ac_session_save', session: { course_id: 'manicura-rusa-pro', nombre: 'PRUEBA — no inscribirse', nombre_en: 'TEST — do not enroll', fechas: 'PRUEBA · fechas de prueba (marzo 2027)', fechas_en: 'TEST · test dates (March 2027)', horario: 'PRUEBA', horario_en: 'TEST', inicio: '2027-03-01', capacidad: 6 } });
  assert(x.ok, JSON.stringify(x)); const gid = x.id;
  ok('grupo PRUEBA de Manicura Rusa Pro: 6 cupos, inicio 2027-03-01; precio $1,100 y apartado $200 intactos');

  // 3. Página pública en español e inglés
  let [c, r] = await call(academia, 'GET', null, '/?curso=manicura-rusa-pro');
  assert.equal(r.pagos, true); assert.equal(r.curso.precio_cents, 110000); assert.equal(r.curso.deposito_cents, 20000);
  let g = r.sesiones.find((s) => s.id === gid); assert.equal(g.nombre, 'PRUEBA — no inscribirse'); assert.equal(g.disponibles, 6);
  const polEs = r.politica_hash; assert(/PRUEBA: texto/.test(r.politica));
  [c, r] = await call(academia, 'GET', null, '/?curso=manicura-rusa-pro&lang=en');
  g = r.sesiones.find((s) => s.id === gid); assert.equal(g.nombre, 'TEST — do not enroll'); assert.equal(g.fechas, 'TEST · test dates (March 2027)');
  const polEn = r.politica_hash; assert(/TEST: sample/.test(r.politica));
  ok('página pública: grupo, fechas y política en español e inglés');

  const base = (o) => Object.assign({ action: 'create', curso: 'manicura-rusa-pro', session_id: gid, plan: 'deposito', nombre: 'Prueba Ana', email: 'ana.prueba@example.com', telefono: '(925) 555-0101', accept_policy: true, politica_hash: polEs, expected_cents: 20000 }, o);
  const seats = async () => (await call(academia, 'GET', null, '/?curso=manicura-rusa-pro'))[1].sesiones.find((s) => s.id === gid).disponibles;

  // 4. Depósito ($200) y pago completo ($1,100) con sesiones reales de Stripe Sandbox
  [c, r] = await call(academia, 'POST', base({ attempt: A('dep') }));
  assert.equal(c, 200, JSON.stringify(r)); assert(/^https:\/\/checkout\.stripe\.com\//.test(r.url));
  const eDep = await enr(r.number);
  let ss = await stripe.checkout.sessions.retrieve(eDep.stripe_session_id, { expand: ['line_items'] });
  assert.equal(ss.amount_subtotal, 20000); assert.equal(ss.mode, 'payment'); assert.equal(ss.metadata.pago, 'deposito');
  assert(ss.payment_method_types.indexOf('card') >= 0);
  const finDep = ['affirm', 'klarna'].filter((m) => ss.payment_method_types.indexOf(m) >= 0);
  [c, r] = await call(academia, 'POST', base({ attempt: A('full'), plan: 'completo', expected_cents: 110000, nombre: 'Test Beth', email: 'beth.test@example.com', lang: 'en', politica_hash: polEn }));
  assert.equal(c, 200, JSON.stringify(r));
  const eFull = await enr(r.number);
  ss = await stripe.checkout.sessions.retrieve(eFull.stripe_session_id);
  assert.equal(ss.amount_subtotal, 110000); assert.equal(ss.locale, 'en');
  const finFull = ['affirm', 'klarna'].filter((m) => ss.payment_method_types.indexOf(m) >= 0);
  assert.equal(await seats(), 4);
  ok('Stripe Sandbox: sesión de $200 (apartado) y de $1,100 (completo, en inglés); métodos ofrecidos por Stripe: ' + ss.payment_method_types.join(', '));
  ok('financiación gestionada por Stripe: apartado → ' + (finDep.join(' + ') || 'ninguna') + ' · completo → ' + (finFull.join(' + ') || 'ninguna'));
  ok('cupos: 6 → 4 mientras los dos pagos están en curso');

  // Precio cambiado o política cambiada: no se cobra
  [c, r] = await call(academia, 'POST', base({ attempt: A('pc'), expected_cents: 15000 })); assert.equal(r.error, 'price_changed');
  [c, r] = await call(academia, 'POST', base({ attempt: A('pol'), politica_hash: 'x' })); assert.equal(r.error, 'policy_changed');
  [c, r] = await call(academia, 'POST', base({ attempt: A('dup'), email: 'ANA.prueba@example.com' })); assert.equal(c, 409); assert.equal(r.error, 'in_progress');
  ok('protecciones: precio distinto, política distinta y doble inscripción bloqueados');

  // Pagos confirmados (webhook firmado con objetos reales de Stripe)
  const piDep = await realPI(20000, { enrollment_id: String(eDep.id) });
  [c, r] = await paid(eDep.stripe_session_id, piDep); assert.equal(c, 200, JSON.stringify(r));
  let e = await enr(eDep.id + 1000); assert.equal(e.status, 'reserved'); assert.equal(e.pagado_cents, 20000); assert.equal(e.precio_cents - e.pagado_cents, 90000);
  const piFull = await realPI(110000, { enrollment_id: String(eFull.id) });
  [c, r] = await paid(eFull.stripe_session_id, piFull);
  e = await enr(eFull.id + 1000); assert.equal(e.status, 'paid'); assert.equal(e.pagado_cents, 110000);
  [c, r] = await paid(eFull.stripe_session_id, piFull);
  assert.equal((await d.query('SELECT count(*)::int n FROM payments WHERE enrollment_id = $1', [eFull.id])).rows[0].n, 1);
  ok('apartado pagado → "reservado", saldo pendiente $900; completo → "pagado"; aviso repetido no duplica el pago');
  assert.equal(await seats(), 4);

  // 7. Correos (capturados)
  const to = (addr) => MAILS.filter((m) => [].concat(m.to).indexOf(addr) >= 0);
  const anaMail = to('ana.prueba@example.com'), bethMail = to('beth.test@example.com');
  const ownerMail = to('ilbeautyacademy.com@gmail.com');
  assert.equal(anaMail.length, 1); assert.equal(bethMail.length, 1); assert(ownerMail.length >= 2);
  assert(/\$900|900\.00/.test(anaMail[0].html), 'el correo del apartado indica el saldo');
  assert(/[Ii]nscripci|[Cc]urso/.test(anaMail[0].subject)); assert(/[Ee]nroll|[Cc]ourse|[Rr]egistration/.test(bethMail[0].subject), 'correo en inglés: ' + bethMail[0].subject);
  assert(anaMail[0].reply_to);
  ok('correos: alumna (ES "' + anaMail[0].subject + '"), alumna (EN "' + bethMail[0].subject + '") y aviso a la academia; con responder-a');

  // 6. Enlace para pagar el saldo
  x = await adm({ action: 'ac_link', id: eDep.id });
  assert(x.ok, JSON.stringify(x)); assert.equal(x.amount, 90000);
  const link = (await d.query('SELECT * FROM enrollment_links WHERE enrollment_id = $1 ORDER BY id DESC LIMIT 1', [eDep.id])).rows[0];
  ss = await stripe.checkout.sessions.retrieve(link.stripe_session_id);
  assert.equal(ss.amount_subtotal, 90000); assert.equal(ss.metadata.pago, 'saldo');
  const x2 = await adm({ action: 'ac_link', id: eDep.id });
  assert.equal((await stripe.checkout.sessions.retrieve(link.stripe_session_id)).status, 'expired', 'el enlace anterior se vence al crear uno nuevo');
  const link2 = (await d.query('SELECT * FROM enrollment_links WHERE enrollment_id = $1 ORDER BY id DESC LIMIT 1', [eDep.id])).rows[0];
  const piBal = await realPI(90000, { enrollment_id: String(eDep.id) });
  MAILS.length = 0;
  [c, r] = await paid(link2.stripe_session_id, piBal);
  e = await enr(eDep.id + 1000); assert.equal(e.status, 'paid'); assert.equal(e.pagado_cents, 110000);
  assert.equal((await d.query('SELECT status FROM enrollment_links WHERE id = $1', [link2.id])).rows[0].status, 'paid');
  assert.equal(to('ana.prueba@example.com').length, 1);
  ok('enlace de saldo: $900 en Stripe, el anterior queda vencido; pagado → inscripción "pagado" + correo de saldo');

  // Sesión ajena (otro entorno con la misma cuenta de Stripe): se ignora
  const foreign = await stripe.checkout.sessions.retrieve(eFull.stripe_session_id);
  [c, r] = await send('checkout.session.completed', { ...foreign, id: 'cs_test_otro_entorno_' + RUN, payment_status: 'paid', payment_intent: piFull });
  assert.equal((await d.query('SELECT count(*)::int n FROM payments WHERE enrollment_id = $1', [eFull.id])).rows[0].n, 1);
  ok('aviso de una sesión de otro entorno: ignorado (corrección de seguridad aplicada)');

  // Vencimiento y pago fallido (p. ej. Klarna/Affirm rechazado) liberan el cupo
  [c, r] = await call(academia, 'POST', base({ attempt: A('exp'), email: 'cami.prueba@example.com', nombre: 'Prueba Cami' }));
  const eExp = await enr(r.number); assert.equal(await seats(), 3);
  await stripe.checkout.sessions.expire(eExp.stripe_session_id);
  await send('checkout.session.expired', await stripe.checkout.sessions.retrieve(eExp.stripe_session_id));
  assert.equal((await enr(eExp.id + 1000)).status, 'expired'); assert.equal(await seats(), 4);
  [c, r] = await call(academia, 'POST', base({ attempt: A('asy'), email: 'dani.prueba@example.com', nombre: 'Prueba Dani' }));
  const eAsy = await enr(r.number);
  const sa = await stripe.checkout.sessions.retrieve(eAsy.stripe_session_id);
  await send('checkout.session.completed', { ...sa, status: 'complete', payment_status: 'unpaid' });
  assert.equal((await enr(eAsy.id + 1000)).status, 'processing_payment'); assert.equal(await seats(), 3);
  await send('checkout.session.async_payment_failed', { ...sa, status: 'complete', payment_status: 'unpaid' });
  assert.equal((await enr(eAsy.id + 1000)).status, 'payment_failed'); assert.equal(await seats(), 4);
  await stripe.checkout.sessions.expire(eAsy.stripe_session_id).catch(() => {});
  ok('pago vencido y pago diferido fallido: cupo recuperado (4 libres)');

  // Grupo lleno
  const extra = [];
  for (let i = 0; i < 4; i++) {
    [c, r] = await call(academia, 'POST', base({ attempt: A('f' + i), email: 'lleno' + i + '.prueba@example.com', nombre: 'Prueba Lleno ' + i }));
    assert.equal(c, 200, JSON.stringify(r)); extra.push(await enr(r.number));
  }
  assert.equal(await seats(), 0);
  [c, r] = await call(academia, 'POST', base({ attempt: A('over'), email: 'sobra.prueba@example.com', nombre: 'Prueba Sobra' }));
  assert.equal(r.error, 'full');
  ok('grupo lleno (0 de 6): una séptima inscripción se rechaza');

  // 8. Cancelación y reembolsos con recuperación de cupo
  x = await adm({ action: 'ac_status', id: extra[0].id, status: 'cancelled', reason: 'PRUEBA' });
  assert(x.ok); assert.equal(await seats(), 1);
  assert.equal((await stripe.checkout.sessions.retrieve(extra[0].stripe_session_id)).status, 'expired', 'al cancelar se vence la sesión de pago abierta');
  const payFull = (await d.query('SELECT id FROM payments WHERE enrollment_id = $1 AND amount_cents > 0', [eFull.id])).rows[0];
  x = await adm({ action: 'ac_refund', id: eFull.id, payment_id: payFull.id, amount: '100', password: 'incorrecta' }); assert.equal(x.error, 'password');
  x = await adm({ action: 'ac_refund', id: eFull.id, payment_id: payFull.id, amount: '100', password: 'clave-prueba-123' });
  assert(x.ok && /^re_/.test(x.stripe_refund), JSON.stringify(x));
  e = await enr(eFull.id + 1000); assert.equal(e.pagado_cents, 100000); assert.equal(e.status, 'reserved'); assert.equal(await seats(), 1);
  x = await adm({ action: 'ac_refund', id: eFull.id, payment_id: payFull.id, password: 'clave-prueba-123', cancelar: true });
  assert(x.ok && x.amount === 100000, JSON.stringify(x));
  e = await enr(eFull.id + 1000); assert.equal(e.pagado_cents, 0); assert.equal(e.status, 'refunded'); assert.equal(await seats(), 2);
  const refunds = await stripe.refunds.list({ payment_intent: piFull });
  assert.equal(refunds.data.reduce((a, rf) => a + rf.amount, 0), 110000);
  ok('reembolso pide contraseña; $100 parcial (saldo vuelve a $100) y luego el resto con cancelación: $1,100 devueltos en Stripe, cupo recuperado');

  // Resumen en el panel
  x = await adm({ action: 'ac_overview' });
  const og = JSON.stringify(x).indexOf('PRUEBA — no inscribirse') >= 0; assert(og);
  x = await adm({ action: 'ac_enrollments', session_id: gid, status: '' });
  assert.deepEqual(x.enrollments.map((y) => y.status).sort(), ['cancelled', 'paid', 'payment_failed', 'refunded']);
  const cur1 = (await d.query(`SELECT precio_cents, deposito_cents FROM courses WHERE id = 'manicura-rusa-pro'`)).rows[0];
  assert.deepEqual(cur1, cur0);
  ok('panel: grupo e inscripciones visibles; precios oficiales sin cambios');

  // Limpieza en Stripe: vencer sesiones abiertas de esta prueba
  for (const t of extra.slice(1)) await stripe.checkout.sessions.expire(t.stripe_session_id).catch(() => {});
  console.log('ACADEMIA: todas las pruebas pasaron');
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
