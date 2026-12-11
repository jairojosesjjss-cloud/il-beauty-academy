// Academia: inscripciones a cursos con Stripe Checkout (apartado o pago completo), cupos sin sobreventa,
// pagos del saldo, pagos presenciales y administración desde el panel.
//
// Reglas:
// - Las fechas, horarios y cupos los crea el equipo en el panel (no se inventan).
// - El pago en línea solo se habilita si hay política de cancelación/reembolso escrita en Ajustes.
// - La inscripción se confirma únicamente cuando Stripe avisa (webhook) que el pago se completó.
// - El cupo queda apartado mientras la sesión de pago está abierta; si vence o falla, se libera.
// - Los precios se leen siempre de la base, nunca del navegador.
'use strict';
const S = require('./shop');
const M = require('./mail');
const A = require('./auth');
const { randomLetters, money, sha256 } = require('./http');

const HOLD = ['pending_payment', 'processing_payment', 'reserved', 'paid']; // ocupan cupo
const METHODS = ['efectivo', 'tarjeta', 'zelle', 'otro'];
const STORE = { line1: '5065 Deer Valley Rd', line2: 'Suite 205', city: 'Antioch', state: 'CA', postal_code: '94531', country: 'US' };
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const number = (id) => 'CU-' + (1000 + Number(id));
const policyHash = (t) => sha256('politica:' + String(t || '')).slice(0, 16);
const str = (v, max) => String(v == null ? '' : v).trim().slice(0, max || 500);
const int = (v) => (Number.isInteger(Number(v)) ? Number(v) : NaN);
const centsOf = (v) => { const n = Number(v); return Number.isFinite(n) && n >= 0 && n < 100000 ? Math.round(n * 100) : NaN; };
const inList = (arr) => arr.map((s) => `'${s}'`).join(',');

function policyFor(settings, lang) {
  const es = settings.politica_cursos || null;
  return lang === 'en' ? (settings.politica_cursos_en || es) : es;
}
function paymentsBlock(settings) {
  if (settings.pagos_cursos_en_linea === false) return 'disabled';
  if (!settings.politica_cursos) return 'policy_missing';
  return null;
}

async function seatsUsed(q, sessionId) {
  const r = await q(`SELECT count(*)::int AS n FROM enrollments WHERE session_id = $1 AND status IN (${inList(HOLD)})`, [sessionId]);
  return r.rows[0].n;
}

/* ---------- Información pública de un curso ---------- */
async function publicInfo(db, courseId, lang, stripeOk) {
  const settings = await S.getSettings(db);
  const c = (await db.query('SELECT * FROM courses WHERE id = $1 AND activo', [str(courseId, 60)])).rows[0];
  if (!c) return null;
  const rows = (await db.query(
    `SELECT s.*, (SELECT count(*)::int FROM enrollments e WHERE e.session_id = s.id AND e.status IN (${inList(HOLD)})) AS usados
     FROM course_sessions s WHERE s.course_id = $1 AND s.activo AND (s.inicio IS NULL OR s.inicio >= (now() AT TIME ZONE 'America/Los_Angeles')::date)
     ORDER BY s.inicio NULLS LAST, s.id`, [c.id])).rows;
  const politica = policyFor(settings, lang);
  const block = paymentsBlock(settings) || (stripeOk ? null : 'stripe');
  return {
    ok: true,
    pagos: !block, motivo: block,
    impuesto: !!settings.cursos_cobrar_impuesto,
    curso: { id: c.id, nombre: lang === 'en' && c.name_en ? c.name_en : c.nombre, precio_cents: c.precio_cents, deposito_cents: c.deposito_cents },
    sesiones: rows.map((s) => ({
      id: Number(s.id), nombre: lang === 'en' && s.nombre_en ? s.nombre_en : s.nombre, fechas: lang === 'en' && s.fechas_en ? s.fechas_en : s.fechas,
      horario: lang === 'en' && s.horario_en ? s.horario_en : s.horario, inicio: s.inicio,
      disponibles: Math.max(0, s.capacidad - s.usados)
    })),
    politica, politica_hash: settings.politica_cursos ? policyHash(settings.politica_cursos) : null
  };
}

/* ---------- Pago en línea ---------- */
async function createCheckout(db, stripe, input) {
  const settings = await S.getSettings(db);
  const block = paymentsBlock(settings);
  if (block) return { code: 503, body: { error: block === 'disabled' ? 'payments_disabled' : block } };
  const attempt = String(input.attempt || '');
  if (!/^[A-Za-z0-9_-]{12,64}$/.test(attempt)) return { code: 400, body: { error: 'attempt' } };

  const prev = (await db.query('SELECT id, status, stripe_session_id FROM enrollments WHERE attempt_id = $1', [attempt])).rows[0];
  if (prev) {
    if (prev.status === 'pending_payment' && prev.stripe_session_id) {
      const s = await stripe.checkout.sessions.retrieve(prev.stripe_session_id);
      if (s.status === 'open') return { code: 200, body: { url: s.url, number: number(prev.id) } };
    }
    return { code: 409, body: { error: 'attempt_used' } };
  }

  await sweepStale(db, stripe);

  const lang = input.lang === 'en' ? 'en' : 'es';
  const course = (await db.query('SELECT * FROM courses WHERE id = $1 AND activo', [str(input.curso, 60)])).rows[0];
  if (!course) return { code: 404, body: { error: 'course' } };
  const plan = input.plan === 'deposito' ? 'deposito' : input.plan === 'completo' ? 'completo' : null;
  if (!plan || (plan === 'deposito' && !course.deposito_cents)) return { code: 400, body: { error: 'plan' } };
  const nombre = str(input.nombre, 120), email = S.normEmail(input.email), telefono = str(input.telefono, 40);
  if (nombre.length < 3) return { code: 400, body: { error: 'nombre' } };
  if (!EMAIL_RE.test(email) || email.length > 120) return { code: 400, body: { error: 'email' } };
  if (telefono.replace(/\D/g, '').length < 10) return { code: 400, body: { error: 'telefono' } };
  // La política que vio la alumna debe ser la vigente
  if (input.accept_policy !== true || input.politica_hash !== policyHash(settings.politica_cursos)) return { code: 409, body: { error: 'policy_changed' } };
  const amount = plan === 'deposito' ? course.deposito_cents : course.precio_cents;
  if (Number(input.expected_cents) !== amount) return { code: 409, body: { error: 'price_changed', amount, precio_cents: course.precio_cents, deposito_cents: course.deposito_cents } };

  const minutes = Math.max(31, Number(settings.reserva_minutos) || 30);
  let e, sess;
  try {
    const r = await db.tx(async (tq) => {
      const s = (await tq(`SELECT * FROM course_sessions WHERE id = $1 AND course_id = $2 AND activo
        AND (inicio IS NULL OR inicio >= (now() AT TIME ZONE 'America/Los_Angeles')::date) FOR UPDATE`, [int(input.session_id), course.id])).rows[0];
      if (!s) throw Object.assign(new Error('session'), { code: 'session' });
      const dup = (await tq(`SELECT status FROM enrollments WHERE session_id = $1 AND lower(email) = $2 AND status IN (${inList(HOLD)})`, [s.id, email])).rows[0];
      if (dup) throw Object.assign(new Error('dup'), { code: dup.status === 'pending_payment' ? 'in_progress' : 'already_enrolled' });
      if ((await seatsUsed(tq, s.id)) >= s.capacidad) throw Object.assign(new Error('full'), { code: 'full' });
      const row = (await tq(
        `INSERT INTO enrollments (session_id, course_id, nombre, email, telefono, status, plan, precio_cents, attempt_id, expires_at, lang, politica_hash, politica_at, source)
         VALUES ($1,$2,$3,$4,$5,'pending_payment',$6,$7,$8, now() + make_interval(mins => $9),$10,$11, now(),'online') RETURNING *`,
        [s.id, course.id, nombre, email, telefono, plan, course.precio_cents, attempt, minutes, lang, policyHash(settings.politica_cursos)])).rows[0];
      await tq('UPDATE enrollments SET number = $2 WHERE id = $1', [row.id, number(row.id)]);
      return { e: row, s };
    });
    e = r.e; sess = r.s;
  } catch (err) {
    if (['session', 'full', 'in_progress', 'already_enrolled'].indexOf(err.code) >= 0) return { code: 409, body: { error: err.code } };
    throw err;
  }

  const name = (lang === 'en' && course.name_en ? course.name_en : course.nombre);
  const fechas = lang === 'en' && sess.fechas_en ? sess.fechas_en : sess.fechas;
  const horario = lang === 'en' && sess.horario_en ? sess.horario_en : sess.horario;
  const saldo = course.precio_cents - amount;
  const params = baseParams(settings, {
    lang, amount, email, base: input.base, back: course.url || '/cursos/',
    name: name + ' — ' + (plan === 'deposito' ? (lang === 'en' ? 'Spot reservation' : 'Apartado de cupo') : (lang === 'en' ? 'Full payment' : 'Pago completo')),
    description: [sess.nombre, fechas, horario].filter(Boolean).join(' · ') + (saldo > 0 ? (lang === 'en' ? ' · Remaining balance ' : ' · Saldo pendiente ') + money(saldo) : ''),
    metadata: { kind: 'curso', enrollment_id: String(e.id), pago: plan, course_id: course.id, session_id: String(sess.id) },
    piDescription: 'Curso IL Beauty ' + number(e.id) + ' · ' + course.nombre + ' · ' + (plan === 'deposito' ? 'apartado' : 'pago completo'),
    minutes
  });
  if (settings.cursos_cobrar_impuesto) {
    const c = await stripe.customers.create({ email, name: nombre, shipping: { name: nombre, address: STORE }, metadata: { origen: 'curso' } }, { idempotencyKey: 'il-ccust-' + attempt });
    params.customer = c.id; delete params.customer_email;
  }
  let session;
  try {
    session = await stripe.checkout.sessions.create(params, { idempotencyKey: 'il-enroll-' + e.id + '-' + attempt });
  } catch (err) {
    await db.query(`UPDATE enrollments SET status = 'cancelled', review_reason = 'stripe_error', updated_at = now() WHERE id = $1`, [e.id]);
    throw err;
  }
  await db.query('UPDATE enrollments SET stripe_session_id = $2 WHERE id = $1', [e.id, session.id]);
  return { code: 200, body: { url: session.url, number: number(e.id) } };
}

function baseParams(settings, o) {
  const tax = !!settings.cursos_cobrar_impuesto;
  const pd = { name: o.name, description: o.description || undefined };
  if (tax && settings.cursos_tax_code) pd.tax_code = settings.cursos_tax_code;
  const p = {
    mode: 'payment',
    line_items: [{ quantity: 1, price_data: { currency: 'usd', unit_amount: o.amount, product_data: pd } }],
    customer_email: o.email,
    locale: o.lang,
    expires_at: Math.floor(Date.now() / 1000) + o.minutes * 60,
    success_url: o.base + '/cursos/gracias/?session_id={CHECKOUT_SESSION_ID}' + (o.lang === 'en' ? '&lang=en' : ''),
    cancel_url: o.base + o.back + '?inscripcion=cancelada' + (o.lang === 'en' ? '&lang=en' : '') + '#inscripcion',
    integration_identifier: 'il-curso-' + randomLetters(8),
    client_reference_id: o.metadata.enrollment_id,
    metadata: o.metadata,
    payment_intent_data: { description: o.piDescription, metadata: o.metadata },
    custom_text: { submit: { message: o.lang === 'en'
      ? 'Your payment confirms that you accepted the IL Beauty Academy cancellation and refund policy.'
      : 'Al pagar confirmas que aceptaste la política de cancelación y reembolso de IL Beauty Academy.' } }
  };
  if (tax) { p.automatic_tax = { enabled: true }; p.line_items[0].price_data.tax_behavior = 'exclusive'; }
  return p;
}

async function cancelAttempt(db, stripe, attempt) {
  const e = (await db.query('SELECT id, stripe_session_id, status FROM enrollments WHERE attempt_id = $1', [String(attempt || '')])).rows[0];
  if (!e || e.status !== 'pending_payment') return { cancelled: false };
  if (e.stripe_session_id) {
    try { await stripe.checkout.sessions.expire(e.stripe_session_id); } catch (x) { /* ya vencida o pagada */ }
    const s = await stripe.checkout.sessions.retrieve(e.stripe_session_id);
    if (s.status === 'complete') return { cancelled: false };
  }
  await db.query(`UPDATE enrollments SET status = 'expired', updated_at = now() WHERE id = $1 AND status = 'pending_payment'`, [e.id]);
  return { cancelled: true };
}

// Red de seguridad: libera cupos de pagos vencidos si el aviso de Stripe no llegó
async function sweepStale(db, stripe) {
  const r = await db.query(`SELECT id, stripe_session_id FROM enrollments WHERE status = 'pending_payment' AND expires_at < now() - interval '5 minutes' ORDER BY id LIMIT 5`);
  for (const e of r.rows) {
    try {
      if (e.stripe_session_id) {
        const s = await stripe.checkout.sessions.retrieve(e.stripe_session_id);
        if (s.status === 'complete') { await handleSessionEvent(db, stripe, 'checkout.session.completed', s); continue; }
        if (s.status === 'open') continue;
      }
      await db.query(`UPDATE enrollments SET status = 'expired', updated_at = now() WHERE id = $1 AND status = 'pending_payment'`, [e.id]);
    } catch (x) { console.error('sweep curso', e.id, x && x.message); }
  }
  await db.query(`UPDATE enrollment_links SET status = 'expired' WHERE status = 'open' AND expires_at < now()`);
}

/* ---------- Confirmación por webhook ---------- */
async function applyPayment(tq, enrollmentId, p) {
  const e = (await tq('SELECT * FROM enrollments WHERE id = $1 FOR UPDATE', [enrollmentId])).rows[0];
  if (!e) return null;
  const ins = await tq(
    `INSERT INTO payments (enrollment_id, kind, amount_cents, method, stripe_ref, note, actor) VALUES ($1,$2,$3,$4,$5,$6,$7)
     ON CONFLICT (stripe_ref) DO NOTHING RETURNING id`,
    [e.id, p.kind, p.amount, p.method, p.ref || null, p.note || null, p.actor || null]);
  if (!ins.rows.length) return { enrollment: e, already: true };
  const pagado = e.pagado_cents + p.amount;
  const notes = [];
  if (['expired', 'cancelled', 'payment_failed', 'refunded'].indexOf(e.status) >= 0) notes.push('Pago recibido para una inscripción ' + e.status + '; revisa el cupo');
  if (pagado > e.precio_cents) notes.push('Pagado de más: ' + money(pagado - e.precio_cents));
  const status = pagado >= e.precio_cents ? 'paid' : 'reserved';
  const row = (await tq(
    `UPDATE enrollments SET pagado_cents = $2, status = $3, confirmed_at = COALESCE(confirmed_at, now()), updated_at = now(),
       stripe_payment_intent = COALESCE(stripe_payment_intent, $4), review_reason = COALESCE($5, review_reason), telefono = COALESCE(telefono, $6)
     WHERE id = $1 RETURNING *`,
    [e.id, pagado, status, p.pi || null, notes.length ? notes.join('; ') : null, p.telefono || null])).rows[0];
  return { enrollment: row, paymentId: ins.rows[0].id, already: false };
}

async function handleSessionEvent(db, stripe, type, s) {
  const md = s.metadata || {};
  const isBalance = md.pago === 'saldo';
  // La sesión debe ser la que esta base guardó. Así se ignoran sesiones de otro entorno
  // (pruebas locales u otro Preview) que comparten la misma cuenta de Stripe.
  let id, linkId = null;
  if (isBalance) {
    const l = (await db.query('SELECT id, enrollment_id FROM enrollment_links WHERE stripe_session_id = $1', [s.id])).rows[0];
    if (l) { id = Number(l.enrollment_id); linkId = Number(l.id); }
  } else {
    id = Number(((await db.query('SELECT id FROM enrollments WHERE stripe_session_id = $1', [s.id])).rows[0] || {}).id);
  }
  if (!id) return { ignored: 'unknown_session' };
  if (md.enrollment_id && Number(md.enrollment_id) !== id) return { ignored: 'metadata_mismatch' };
  if (type === 'checkout.session.completed' || type === 'checkout.session.async_payment_succeeded') {
    if (s.payment_status === 'unpaid') {
      if (!isBalance) await db.query(`UPDATE enrollments SET status = 'processing_payment', updated_at = now() WHERE id = $1 AND status = 'pending_payment'`, [id]);
      return { status: 'processing_payment' };
    }
    const pi = typeof s.payment_intent === 'string' ? s.payment_intent : (s.payment_intent && s.payment_intent.id) || null;
    const cd = s.customer_details || {};
    const tax = (s.total_details && s.total_details.amount_tax) || 0;
    const amount = s.amount_subtotal != null ? s.amount_subtotal : (s.amount_total || 0) - tax;
    const r = await db.tx(async (tq) => {
      const out = await applyPayment(tq, id, { kind: isBalance ? 'saldo' : (md.pago === 'deposito' ? 'deposito' : 'completo'), amount, method: 'stripe', ref: pi || s.id, pi, telefono: cd.phone, note: tax ? 'Impuesto ' + money(tax) : null });
      if (linkId) await tq(`UPDATE enrollment_links SET status = 'paid' WHERE id = $1`, [linkId]);
      return out;
    });
    if (r && !r.already) await sendEmails(db, r.enrollment, r.paymentId, isBalance ? 'saldo' : 'inscripcion');
    return { status: r && r.enrollment.status, already: r && r.already };
  }
  if (type === 'checkout.session.async_payment_failed') {
    if (isBalance) { await db.query(`UPDATE enrollment_links SET status = 'expired' WHERE stripe_session_id = $1`, [s.id]); return { status: 'balance_failed' }; }
    await db.query(`UPDATE enrollments SET status = 'payment_failed', updated_at = now() WHERE id = $1 AND status IN ('pending_payment','processing_payment')`, [id]);
    return { status: 'payment_failed' };
  }
  if (type === 'checkout.session.expired') {
    if (isBalance) { await db.query(`UPDATE enrollment_links SET status = 'expired' WHERE stripe_session_id = $1 AND status = 'open'`, [s.id]); return { status: 'link_expired' }; }
    await db.query(`UPDATE enrollments SET status = 'expired', updated_at = now() WHERE id = $1 AND status = 'pending_payment'`, [id]);
    return { status: 'expired' };
  }
  return { ignored: type };
}

async function emailData(db, e) {
  const x = (await db.query(`SELECT c.nombre AS curso, c.name_en, s.nombre AS grupo, s.nombre_en AS grupo_en, s.fechas, s.fechas_en, s.horario, s.horario_en
    FROM course_sessions s JOIN courses c ON c.id = s.course_id WHERE s.id = $1`, [e.session_id])).rows[0] || {};
  const en = e.lang === 'en';
  return { ...e, curso: en && x.name_en ? x.name_en : x.curso, grupo: en && x.grupo_en ? x.grupo_en : x.grupo, fechas: en && x.fechas_en ? x.fechas_en : x.fechas, horario: en && x.horario_en ? x.horario_en : x.horario };
}
async function sendEmails(db, e, ref, kind) {
  const data = await emailData(db, e);
  data.tipo = kind;
  if (/^\d+$/.test(String(ref))) { const pay = (await db.query('SELECT amount_cents FROM payments WHERE id = $1 AND enrollment_id = $2', [ref, e.id])).rows[0]; if (pay && pay.amount_cents > 0) data.monto_cents = pay.amount_cents; }
  const settings = await S.getSettings(db);
  const owner = settings.aviso_email || 'ilbeautyacademy.com@gmail.com';
  await M.sendOnce(db, 'enrollment_owner', e.id + ':' + ref, owner, M.T.enrollment_owner(data));
  await M.sendOnce(db, 'enrollment_customer', e.id + ':' + ref, e.email, M.T.enrollment_customer(data));
}

async function publicStatus(db, stripe, sessionId) {
  let e = (await db.query('SELECT * FROM enrollments WHERE stripe_session_id = $1', [sessionId])).rows[0];
  let balance = false;
  if (!e) {
    const l = (await db.query('SELECT enrollment_id FROM enrollment_links WHERE stripe_session_id = $1', [sessionId])).rows[0];
    if (!l) return null;
    e = (await db.query('SELECT * FROM enrollments WHERE id = $1', [l.enrollment_id])).rows[0];
    balance = true;
  }
  let status = e.status;
  if (status === 'pending_payment' || balance) {
    const s = await stripe.checkout.sessions.retrieve(sessionId);
    if (s.status === 'complete' && s.payment_status !== 'paid') status = 'processing_payment';
    else if (s.status === 'complete' && (status === 'pending_payment' || balance)) status = balance ? status : 'confirming';
    else if (s.status === 'open') status = 'open';
    else if (status === 'pending_payment') status = 'expired';
  }
  const d = await emailData(db, e);
  return { number: e.number, status, balance, curso: d.curso, grupo: d.grupo, fechas: d.fechas, horario: d.horario, plan: e.plan,
    precio_cents: e.precio_cents, pagado_cents: e.pagado_cents, saldo_cents: Math.max(0, e.precio_cents - e.pagado_cents), lang: e.lang };
}

/* ---------- Panel: sección Academia ---------- */
async function audit(d, user, action, id, data) { await A.audit(d, user.username, action, 'enrollment', id, data); }

async function overview(d) {
  const settings = await S.getSettings(d);
  const courses = (await d.query('SELECT * FROM courses ORDER BY orden, id')).rows;
  const sessions = (await d.query(`SELECT s.*,
      (SELECT count(*)::int FROM enrollments e WHERE e.session_id = s.id AND e.status IN (${inList(HOLD)})) AS usados,
      (SELECT count(*)::int FROM enrollments e WHERE e.session_id = s.id AND e.status = 'paid') AS pagadas,
      (SELECT count(*)::int FROM enrollments e WHERE e.session_id = s.id AND e.status = 'reserved') AS apartadas
    FROM course_sessions s ORDER BY s.inicio NULLS LAST, s.id`)).rows;
  const tot = (await d.query(`SELECT
      (SELECT count(*)::int FROM enrollments WHERE status IN ('reserved','paid')) AS activas,
      (SELECT COALESCE(sum(precio_cents - pagado_cents),0)::int FROM enrollments WHERE status = 'reserved') AS saldo,
      (SELECT COALESCE(sum(amount_cents),0)::int FROM payments WHERE enrollment_id IS NOT NULL AND kind = 'deposito') AS depositos,
      (SELECT COALESCE(sum(amount_cents),0)::int FROM payments WHERE enrollment_id IS NOT NULL) AS cobrado`)).rows[0];
  const pend = (await d.query(`SELECT e.id, e.number, e.nombre, e.precio_cents, e.pagado_cents, e.status, c.nombre AS curso, s.nombre AS grupo, s.fechas
    FROM enrollments e JOIN courses c ON c.id = e.course_id JOIN course_sessions s ON s.id = e.session_id
    WHERE e.status = 'reserved' ORDER BY s.inicio NULLS LAST, e.id LIMIT 50`)).rows;
  const review = (await d.query(`SELECT count(*)::int AS n FROM enrollments WHERE review_reason IS NOT NULL AND status IN ('reserved','paid','processing_payment')`)).rows[0].n;
  return {
    courses: courses.map((c) => ({ ...c, sesiones: sessions.filter((s) => s.course_id === c.id) })),
    totals: tot, pendientes: pend, revisar: review,
    flags: { pagos: settings.pagos_cursos_en_linea !== false, politica: !!settings.politica_cursos, impuesto: !!settings.cursos_cobrar_impuesto }
  };
}

async function sessionSave(d, user, b) {
  const s = b.session || {};
  const course = (await d.query('SELECT id FROM courses WHERE id = $1', [str(s.course_id, 60)])).rows[0];
  if (!course) return { error: 'course' };
  const nombre = str(s.nombre, 80), fechas = str(s.fechas, 200);
  if (!nombre) return { error: 'nombre' };
  if (!fechas) return { error: 'fechas' };
  const cap = int(s.capacidad);
  if (!Number.isInteger(cap) || cap < 1 || cap > 100) return { error: 'capacidad' };
  const inicio = s.inicio ? String(s.inicio).slice(0, 10) : null;
  if (inicio && !/^\d{4}-\d{2}-\d{2}$/.test(inicio)) return { error: 'inicio' };
  const vals = [course.id, nombre, fechas, str(s.fechas_en, 200) || null, str(s.horario, 200) || null, str(s.horario_en, 200) || null, inicio, cap, s.activo !== false, str(s.notas, 500) || null, str(s.nombre_en, 80) || null];
  if (s.id) {
    return d.tx(async (tq) => {
      const before = (await tq('SELECT * FROM course_sessions WHERE id = $1 FOR UPDATE', [int(s.id)])).rows[0];
      if (!before) return { error: 'not_found' };
      const used = await seatsUsed(tq, before.id);
      if (cap < used) return { error: 'below_used', used };
      await tq(`UPDATE course_sessions SET course_id=$2, nombre=$3, fechas=$4, fechas_en=$5, horario=$6, horario_en=$7, inicio=$8, capacidad=$9, activo=$10, notas=$11, nombre_en=$12, updated_at=now() WHERE id=$1`, [before.id].concat(vals));
      await tq('INSERT INTO audit_log (actor, action, entity, entity_id, data) VALUES ($1,$2,$3,$4,$5)', [user.username, 'grupo_editado', 'course_session', String(before.id),
        JSON.stringify({ nombre: [before.nombre, nombre], fechas: [before.fechas, fechas], capacidad: [before.capacidad, cap], activo: [before.activo, s.activo !== false] })]);
      return { ok: true, id: Number(before.id) };
    });
  }
  const r = await d.query(`INSERT INTO course_sessions (course_id, nombre, fechas, fechas_en, horario, horario_en, inicio, capacidad, activo, notas, nombre_en) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING id`, vals);
  await A.audit(d, user.username, 'grupo_creado', 'course_session', r.rows[0].id, { course: course.id, fechas, capacidad: cap });
  return { ok: true, id: Number(r.rows[0].id) };
}

async function courseSave(d, user, b) {
  const c = b.course || {};
  const before = (await d.query('SELECT * FROM courses WHERE id = $1', [str(c.id, 60)])).rows[0];
  if (!before) return { error: 'not_found' };
  const precio = centsOf(c.precio);
  if (!Number.isFinite(precio) || precio <= 0) return { error: 'precio' };
  const dep = c.deposito === '' || c.deposito == null ? null : centsOf(c.deposito);
  if (dep !== null && (!Number.isFinite(dep) || dep <= 0 || dep >= precio)) return { error: 'deposito' };
  await d.query('UPDATE courses SET precio_cents = $2, deposito_cents = $3, activo = $4, updated_at = now() WHERE id = $1', [before.id, precio, dep, c.activo !== false]);
  await A.audit(d, user.username, 'curso_editado', 'course', before.id, { precio: [before.precio_cents, precio], deposito: [before.deposito_cents, dep], activo: [before.activo, c.activo !== false] });
  return { ok: true };
}

async function enrollmentsList(d, b) {
  const where = [], params = [];
  if (b.status === 'activas') where.push(`e.status IN ('reserved','paid','processing_payment')`);
  else if (b.status === 'saldo') where.push(`e.status = 'reserved'`);
  else if (b.status) { params.push(str(b.status, 30)); where.push('e.status = $' + params.length); }
  else where.push(`e.status NOT IN ('pending_payment','expired')`);
  if (b.session_id) { params.push(int(b.session_id)); where.push('e.session_id = $' + params.length); }
  if (b.q) { params.push('%' + str(b.q, 80).toLowerCase() + '%'); where.push(`(lower(e.nombre) LIKE $${params.length} OR lower(e.email) LIKE $${params.length} OR lower(coalesce(e.number,'')) LIKE $${params.length} OR coalesce(e.telefono,'') LIKE $${params.length})`); }
  const r = await d.query(`SELECT e.id, e.number, e.nombre, e.email, e.telefono, e.status, e.plan, e.precio_cents, e.pagado_cents, e.source, e.created_at, e.review_reason,
      c.nombre AS curso, s.nombre AS grupo, s.fechas
    FROM enrollments e JOIN courses c ON c.id = e.course_id JOIN course_sessions s ON s.id = e.session_id
    WHERE ${where.join(' AND ')} ORDER BY e.created_at DESC LIMIT 200`, params);
  return { enrollments: r.rows };
}

async function enrollmentGet(d, id) {
  const e = (await d.query('SELECT * FROM enrollments WHERE id = $1', [id])).rows[0];
  if (!e) return null;
  const s = (await d.query('SELECT * FROM course_sessions WHERE id = $1', [e.session_id])).rows[0];
  const c = (await d.query('SELECT * FROM courses WHERE id = $1', [e.course_id])).rows[0];
  const pays = (await d.query('SELECT * FROM payments WHERE enrollment_id = $1 ORDER BY at', [id])).rows;
  const links = (await d.query('SELECT id, url, amount_cents, status, actor, expires_at, created_at FROM enrollment_links WHERE enrollment_id = $1 ORDER BY id DESC LIMIT 10', [id])).rows;
  const hist = (await d.query(`SELECT at, actor, action, data FROM audit_log WHERE entity = 'enrollment' AND entity_id = $1 ORDER BY at DESC LIMIT 50`, [String(id)])).rows;
  const emails = (await d.query(`SELECT at, kind, to_addr, status FROM email_log WHERE ref LIKE $1 AND kind LIKE 'enrollment_%' ORDER BY at`, [id + ':%'])).rows;
  const student = (await d.query('SELECT id, code, activo, descuento_pct, precios_kits FROM students WHERE email = $1', [S.normEmail(e.email)])).rows[0] || null;
  const sessions = (await d.query(`SELECT s.id, s.nombre, s.fechas, s.capacidad, (SELECT count(*)::int FROM enrollments x WHERE x.session_id = s.id AND x.status IN (${inList(HOLD)})) AS usados
    FROM course_sessions s WHERE s.course_id = $1 AND s.activo ORDER BY s.inicio NULLS LAST, s.id`, [e.course_id])).rows;
  return { enrollment: e, session: s, course: c, payments: pays, links, history: hist, emails, student, sessions };
}

async function enrollManual(d, user, b) {
  const nombre = str(b.nombre, 120), email = S.normEmail(b.email), telefono = str(b.telefono, 40);
  if (nombre.length < 3) return { error: 'nombre' };
  if (!EMAIL_RE.test(email)) return { error: 'email' };
  const pagado = b.pagado === '' || b.pagado == null ? 0 : centsOf(b.pagado);
  if (!Number.isFinite(pagado)) return { error: 'amount' };
  const method = METHODS.indexOf(b.method) >= 0 ? b.method : null;
  if (pagado > 0 && !method) return { error: 'payment_method' };
  const source = b.source === 'whatsapp' ? 'whatsapp' : 'presencial';
  const r = await d.tx(async (tq) => {
    const s = (await tq('SELECT * FROM course_sessions WHERE id = $1 FOR UPDATE', [int(b.session_id)])).rows[0];
    if (!s) return { error: 'session' };
    const c = (await tq('SELECT * FROM courses WHERE id = $1', [s.course_id])).rows[0];
    if (pagado > c.precio_cents) return { error: 'amount' };
    const dup = (await tq(`SELECT id FROM enrollments WHERE session_id = $1 AND lower(email) = $2 AND status IN (${inList(HOLD)})`, [s.id, email])).rows[0];
    if (dup) return { error: 'already_enrolled', id: Number(dup.id) };
    const used = await seatsUsed(tq, s.id);
    if (used >= s.capacidad && b.sobrecupo !== true) return { error: 'full', used, capacidad: s.capacidad };
    const plan = pagado >= c.precio_cents ? 'completo' : 'deposito';
    const status = pagado >= c.precio_cents ? 'paid' : 'reserved';
    const e = (await tq(`INSERT INTO enrollments (session_id, course_id, nombre, email, telefono, status, plan, precio_cents, pagado_cents, source, notes, confirmed_at)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11, CASE WHEN $9 > 0 THEN now() END) RETURNING *`,
    [s.id, c.id, nombre, email, telefono || null, status, plan, c.precio_cents, pagado, source, str(b.notes, 1000) || null])).rows[0];
    await tq('UPDATE enrollments SET number = $2 WHERE id = $1', [e.id, number(e.id)]);
    e.number = number(e.id);
    let payId = null;
    if (pagado > 0) payId = (await tq(`INSERT INTO payments (enrollment_id, kind, amount_cents, method, note, actor) VALUES ($1,$2,$3,$4,$5,$6) RETURNING id`,
      [e.id, plan === 'completo' ? 'completo' : 'deposito', pagado, method, str(b.payment_note, 300) || null, user.username])).rows[0].id;
    await tq('INSERT INTO audit_log (actor, action, entity, entity_id, data) VALUES ($1,$2,$3,$4,$5)', [user.username, 'inscripcion_' + source, 'enrollment', String(e.id),
      JSON.stringify({ grupo: s.nombre, pagado, method, sobrecupo: used >= s.capacidad })]);
    return { e, payId };
  });
  if (r.error) return r;
  if (r.payId && b.enviar !== false) await sendEmails(d, r.e, r.payId, 'inscripcion');
  return { ok: true, id: Number(r.e.id), number: r.e.number };
}

async function recordPayment(d, user, b) {
  const id = int(b.id);
  const amount = centsOf(b.amount);
  const method = METHODS.indexOf(b.method) >= 0 ? b.method : null;
  if (!method) return { error: 'payment_method' };
  const r = await d.tx(async (tq) => {
    const e = (await tq('SELECT * FROM enrollments WHERE id = $1 FOR UPDATE', [id])).rows[0];
    if (!e) return { error: 'not_found' };
    if (['reserved', 'paid'].indexOf(e.status) < 0) return { error: 'status' };
    const saldo = e.precio_cents - e.pagado_cents;
    if (!Number.isFinite(amount) || amount <= 0 || amount > saldo) return { error: 'amount', max: saldo };
    return applyPayment(tq, id, { kind: e.pagado_cents > 0 ? 'saldo' : 'deposito', amount, method, note: str(b.note, 300), actor: user.username });
  });
  if (r.error) return r;
  await audit(d, user, 'pago_registrado', id, { amount, method });
  if (b.enviar !== false) await sendEmails(d, r.enrollment, r.paymentId, 'saldo');
  return { ok: true, status: r.enrollment.status, saldo: r.enrollment.precio_cents - r.enrollment.pagado_cents };
}

async function balanceLink(d, stripe, user, b, base) {
  const id = int(b.id);
  const e = (await d.query('SELECT * FROM enrollments WHERE id = $1', [id])).rows[0];
  if (!e) return { error: 'not_found' };
  if (e.status !== 'reserved') return { error: 'status' };
  const saldo = e.precio_cents - e.pagado_cents;
  if (saldo <= 0) return { error: 'no_balance' };
  const settings = await S.getSettings(d);
  // Cierra links anteriores para que nunca existan dos cobros del mismo saldo
  for (const l of (await d.query(`SELECT id, stripe_session_id FROM enrollment_links WHERE enrollment_id = $1 AND status = 'open'`, [id])).rows) {
    try { if (l.stripe_session_id) await stripe.checkout.sessions.expire(l.stripe_session_id); } catch (x) { /* ya cerrado */ }
    const s = l.stripe_session_id ? await stripe.checkout.sessions.retrieve(l.stripe_session_id) : null;
    if (s && s.status === 'complete') return { error: 'link_paid' };
    await d.query(`UPDATE enrollment_links SET status = 'cancelled' WHERE id = $1`, [l.id]);
  }
  const x = await emailData(d, e);
  const course = (await d.query('SELECT url FROM courses WHERE id = $1', [e.course_id])).rows[0] || {};
  const link = (await d.query(`INSERT INTO enrollment_links (enrollment_id, amount_cents, actor, expires_at) VALUES ($1,$2,$3, now() + interval '23 hours') RETURNING id`, [id, saldo, user.username])).rows[0];
  const lang = e.lang === 'en' ? 'en' : 'es';
  const params = baseParams(settings, {
    lang, amount: saldo, email: e.email, base, back: course.url || '/cursos/', minutes: 23 * 60,
    name: x.curso + ' — ' + (lang === 'en' ? 'Remaining balance' : 'Saldo del curso'),
    description: [e.number, x.grupo, x.fechas].filter(Boolean).join(' · '),
    metadata: { kind: 'curso', enrollment_id: String(id), pago: 'saldo', link_id: String(link.id) },
    piDescription: 'Curso IL Beauty ' + e.number + ' · saldo'
  });
  params.cancel_url = base + (course.url || '/cursos/');
  delete params.custom_text;
  let s;
  try { s = await stripe.checkout.sessions.create(params, { idempotencyKey: 'il-saldo-' + link.id + '-' + e.id + '-' + randomLetters(10) }); }
  catch (err) { await d.query(`UPDATE enrollment_links SET status = 'cancelled' WHERE id = $1`, [link.id]); throw err; }
  await d.query('UPDATE enrollment_links SET stripe_session_id = $2, url = $3 WHERE id = $1', [link.id, s.id, s.url]);
  await audit(d, user, 'link_saldo', id, { amount: saldo });
  return { ok: true, url: s.url, amount: saldo, expires_at: new Date(s.expires_at * 1000).toISOString() };
}

async function changeStatus(d, stripe, user, b) {
  const id = int(b.id);
  const e = (await d.query('SELECT * FROM enrollments WHERE id = $1', [id])).rows[0];
  if (!e) return { error: 'not_found' };
  if (b.status !== 'cancelled') return { error: 'transition' };
  if (['cancelled', 'refunded', 'expired'].indexOf(e.status) >= 0) return { error: 'transition' };
  if (e.status === 'pending_payment' && e.stripe_session_id) { try { await stripe.checkout.sessions.expire(e.stripe_session_id); } catch (x) { /* nada */ } }
  for (const l of (await d.query(`SELECT stripe_session_id FROM enrollment_links WHERE enrollment_id = $1 AND status = 'open'`, [id])).rows) {
    try { await stripe.checkout.sessions.expire(l.stripe_session_id); } catch (x) { /* nada */ }
  }
  await d.query(`UPDATE enrollment_links SET status = 'cancelled' WHERE enrollment_id = $1 AND status = 'open'`, [id]);
  await d.query(`UPDATE enrollments SET status = 'cancelled', updated_at = now() WHERE id = $1`, [id]);
  await audit(d, user, 'inscripcion_cancelada', id, { de: e.status, motivo: str(b.reason, 200) || null, pagado: e.pagado_cents });
  // Aviso a la alumna solo si su inscripción estaba confirmada (no para intentos de pago sin terminar)
  let email = 'skip';
  if (['reserved', 'paid', 'review'].indexOf(e.status) >= 0) {
    try { const x = await emailData(d, { ...e, status: 'cancelled' }); email = await M.sendOnce(d, 'enrollment_cancelled', id, e.email, M.T.enrollment_cancelled(x)); } catch (x) { console.error('correo cancelación', x && x.message); email = 'error'; }
  }
  return { ok: true, email };
}

async function moveSession(d, user, b) {
  const id = int(b.id);
  return d.tx(async (tq) => {
    const e = (await tq('SELECT * FROM enrollments WHERE id = $1 FOR UPDATE', [id])).rows[0];
    if (!e) return { error: 'not_found' };
    const s = (await tq('SELECT * FROM course_sessions WHERE id = $1 AND course_id = $2 FOR UPDATE', [int(b.session_id), e.course_id])).rows[0];
    if (!s) return { error: 'session' };
    if (Number(s.id) === Number(e.session_id)) return { ok: true };
    if ((await seatsUsed(tq, s.id)) >= s.capacidad && b.sobrecupo !== true) return { error: 'full' };
    await tq('UPDATE enrollments SET session_id = $2, updated_at = now() WHERE id = $1', [id, s.id]);
    await tq('INSERT INTO audit_log (actor, action, entity, entity_id, data) VALUES ($1,$2,$3,$4,$5)', [user.username, 'cambio_grupo', 'enrollment', String(id), JSON.stringify({ de: e.session_id, a: s.nombre })]);
    return { ok: true };
  });
}

async function refund(d, stripe, user, b) {
  const id = int(b.id);
  if (!(await A.verifyPassword(d, user.id, b.password))) return { error: 'password' };
  const p = (await d.query('SELECT * FROM payments WHERE id = $1 AND enrollment_id = $2', [int(b.payment_id), id])).rows[0];
  if (!p || p.amount_cents <= 0) return { error: 'not_found' };
  const prev = (await d.query(`SELECT COALESCE(-sum(amount_cents),0)::int AS r FROM payments WHERE enrollment_id = $1 AND kind = 'reembolso' AND note LIKE $2`, [id, 'pago#' + p.id + '%'])).rows[0].r;
  const max = p.amount_cents - prev;
  const amount = b.amount == null || b.amount === '' ? max : centsOf(b.amount);
  if (!Number.isFinite(amount) || amount <= 0 || amount > max) return { error: 'amount', max };
  let ref = null;
  if (p.method === 'stripe' && /^pi_/.test(p.stripe_ref || '')) {
    const r = await stripe.refunds.create({ payment_intent: p.stripe_ref, amount, metadata: { enrollment_id: String(id), by: user.username } }, { idempotencyKey: 'il-crefund-' + p.stripe_ref + '-' + amount + '-' + prev });
    ref = r.id;
  }
  const method = ref ? 'stripe' : (METHODS.indexOf(b.method) >= 0 ? b.method : p.method === 'stripe' ? 'otro' : p.method);
  await d.tx(async (tq) => {
    const e = (await tq('SELECT * FROM enrollments WHERE id = $1 FOR UPDATE', [id])).rows[0];
    await tq(`INSERT INTO payments (enrollment_id, kind, amount_cents, method, stripe_ref, note, actor) VALUES ($1,'reembolso',$2,$3,$4,$5,$6)`,
      [id, -amount, method, ref, 'pago#' + p.id + (b.note ? ' · ' + str(b.note, 250) : ''), user.username]);
    const pagado = e.pagado_cents - amount;
    const status = b.cancelar ? (pagado <= 0 ? 'refunded' : 'cancelled') : (pagado >= e.precio_cents ? 'paid' : e.status === 'paid' ? 'reserved' : e.status);
    await tq('UPDATE enrollments SET pagado_cents = $2, status = $3, updated_at = now() WHERE id = $1', [id, pagado, status]);
    await tq('INSERT INTO audit_log (actor, action, entity, entity_id, data) VALUES ($1,$2,$3,$4,$5)', [user.username, 'reembolso', 'enrollment', String(id), JSON.stringify({ amount, pago: p.id, stripe: ref, cancelar: !!b.cancelar })]);
  });
  let email = 'error';
  try {
    const e2 = (await d.query('SELECT * FROM enrollments WHERE id = $1', [id])).rows[0];
    email = await M.sendOnce(d, 'enrollment_refund', id + ':' + p.id + ':' + (prev + amount), e2.email, M.T.enrollment_refund(await emailData(d, e2), amount));
  } catch (x) { console.error('correo reembolso curso', x && x.message); }
  return { ok: true, amount, stripe_refund: ref, email };
}

async function benefit(d, user, b, helpers) {
  const id = int(b.id);
  const e = (await d.query('SELECT e.*, c.nombre AS curso FROM enrollments e JOIN courses c ON c.id = e.course_id WHERE e.id = $1', [id])).rows[0];
  if (!e) return { error: 'not_found' };
  if (['reserved', 'paid'].indexOf(e.status) < 0) return { error: 'status' };
  const email = S.normEmail(e.email);
  let st = (await d.query('SELECT * FROM students WHERE email = $1', [email])).rows[0];
  if (st) {
    if (!st.activo) await d.query('UPDATE students SET activo = true, updated_at = now() WHERE id = $1', [st.id]);
  } else {
    const r = await helpers.studentSave(d, user, { student: { nombre: e.nombre, email, curso: e.curso } });
    if (r.error) return r;
    st = (await d.query('SELECT * FROM students WHERE id = $1', [r.id])).rows[0];
  }
  await d.query('UPDATE enrollments SET student_id = $2 WHERE id = $1', [id, st.id]);
  await audit(d, user, 'beneficio_tienda', id, { student: st.id });
  let mailSt = 'error';
  try { mailSt = await M.sendOnce(d, 'student_benefit', st.id + ':' + st.code, st.email, M.T.student_benefit({ nombre: st.nombre, email: st.email, code: st.code, pct: st.descuento_pct, kits: st.precios_kits, lang: e.lang })); } catch (x) { console.error('correo beneficio', x && x.message); }
  return { ok: true, student_id: Number(st.id), code: st.code, email: mailSt };
}

async function adminAction(d, user, b, helpers) {
  const stripe = () => require('./orders').stripeClient();
  switch (b.action) {
    case 'ac_overview': return overview(d);
    case 'ac_course_save': return courseSave(d, user, b);
    case 'ac_session_save': return sessionSave(d, user, b);
    case 'ac_enrollments': return enrollmentsList(d, b);
    case 'ac_enrollment': { const r = await enrollmentGet(d, int(b.id)); return r || { error: 'not_found' }; }
    case 'ac_enroll_manual': return enrollManual(d, user, b);
    case 'ac_payment': return recordPayment(d, user, b);
    case 'ac_link': return balanceLink(d, stripe(), user, b, helpers.base);
    case 'ac_status': return changeStatus(d, stripe(), user, b);
    case 'ac_move': return moveSession(d, user, b);
    case 'ac_refund': return refund(d, stripe(), user, b);
    case 'ac_benefit': return benefit(d, user, b, helpers);
    case 'ac_resend': {
      const e = (await d.query('SELECT * FROM enrollments WHERE id = $1', [int(b.id)])).rows[0];
      if (!e || ['reserved', 'paid'].indexOf(e.status) < 0) return { error: 'status' };
      await sendEmails(d, e, 'reenvio-' + Date.now(), 'reenvio');
      await audit(d, user, 'confirmacion_reenviada', e.id);
      return { ok: true };
    }
    default: return { error: 'action' };
  }
}

module.exports = { publicInfo, createCheckout, cancelAttempt, handleSessionEvent, publicStatus, adminAction, sweepStale, policyHash, number };
