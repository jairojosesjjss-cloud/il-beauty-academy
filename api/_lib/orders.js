// Pedidos de la tienda con Stripe Checkout: reserva de inventario, pago y confirmación por webhook.
'use strict';
const Stripe = require('stripe');
const S = require('./shop');
const M = require('./mail');
const { randomLetters, money } = require('./http');

function stripeClient() {
  // En Vercel se usa el cliente normal; createFetchHttpClient respeta proxies en pruebas locales
  return new Stripe(process.env.STRIPE_SECRET_KEY, process.env.IL_STRIPE_FETCH ? { httpClient: Stripe.createFetchHttpClient() } : undefined);
}

const STORE = { line1: '5065 Deer Valley Rd', line2: 'Suite 205', city: 'Antioch', state: 'CA', postal_code: '94531', country: 'US' };
const OPEN = ['pending_payment'];

// Crea el pedido (pendiente), aparta inventario y abre Stripe Checkout.
async function createCheckout(db, stripe, input) {
  const settings = await S.getSettings(db);
  if (settings.pago_en_linea === false) return { code: 503, body: { error: 'payments_disabled' } };
  const attempt = String(input.attempt || '');
  if (!/^[A-Za-z0-9_-]{12,64}$/.test(attempt)) return { code: 400, body: { error: 'attempt' } };

  // Doble clic / reintento: se devuelve la misma sesión, nunca se crea otra
  const prev = (await db.query('SELECT id, status, stripe_session_id FROM orders WHERE attempt_id = $1', [attempt])).rows[0];
  if (prev) {
    if (prev.status === 'pending_payment' && prev.stripe_session_id) {
      const s = await stripe.checkout.sessions.retrieve(prev.stripe_session_id);
      if (s.status === 'open') return { code: 200, body: { url: s.url, order: S.orderNumber(prev.id) } };
    }
    return { code: 409, body: { error: 'attempt_used' } };
  }

  await sweepStale(db, stripe);

  const student = await S.studentByToken(db, input.student_token);
  if (input.student_token && !student) return { code: 401, body: { error: 'student_expired' } };
  const catalog = await S.getCatalog(db);
  const q = S.quote(catalog, input.items, student, settings, { online: true });
  if (q.error) return { code: 400, body: q };
  // El carrito debe mostrar exactamente lo que se cobra (antes de impuestos)
  if (Number(input.expected_subtotal_cents) !== q.subtotal_cents) return { code: 409, body: { error: 'price_changed', quote: q } };
  const modo = input.modo === 'entrega' ? 'entrega' : 'recoger';
  const d = S.deliveryCheck(settings, q, modo, input.zip);
  if (d.error) return { code: 400, body: { error: d.error } };

  const minutes = Math.max(31, Number(settings.reserva_minutos) || 30);
  const lang = input.lang === 'en' ? 'en' : 'es';
  let order;
  try {
    order = await db.tx(async (tq) => {
      const o = (await tq(
        `INSERT INTO orders (source, status, attempt_id, student_id, modo, zip, subtotal_cents, discount_cents, delivery_cents, total_cents, payment_method, lang, expires_at)
         VALUES ('online','pending_payment',$1,$2,$3,$4,$5,$6,$7,$8,'stripe',$9, now() + make_interval(mins => $10)) RETURNING id`,
        [attempt, student ? student.id : null, modo, modo === 'entrega' ? String(input.zip) : null, q.subtotal_cents, q.discount_cents, d.delivery_cents, q.subtotal_cents + d.delivery_cents, lang, minutes])).rows[0];
      await tq('UPDATE orders SET number = $2 WHERE id = $1', [o.id, S.orderNumber(o.id)]);
      for (const l of q.lines) {
        await tq('INSERT INTO order_items (order_id, product_id, variant, nombre, qty, regular_cents, unit_cents, rule, costo_cents) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)',
          [o.id, l.id, l.v, l.nombre, l.qty, l.regular_cents, l.unit_cents, l.rule, l.costo_cents]);
      }
      const any = await S.reserve(tq, o.id, q.lines);
      if (any) await tq(`UPDATE orders SET inventory_state = 'reserved' WHERE id = $1`, [o.id]);
      return o;
    });
  } catch (e) {
    if (e.code === 'out_of_stock') return { code: 409, body: { error: 'out_of_stock', id: e.id } };
    throw e;
  }

  const E = settings.entrega || {};
  const taxCode = settings.tax_code_productos || 'txcd_99999999';
  const params = {
    mode: 'payment',
    line_items: q.lines.map((l) => ({
      quantity: l.qty,
      price_data: {
        currency: 'usd', unit_amount: l.unit_cents, tax_behavior: 'exclusive',
        product_data: {
          name: (lang === 'en' && l.name_en ? l.name_en : l.nombre) + (l.v ? ' — ' + l.v : ''),
          description: l.rule ? (lang === 'en' ? 'Student price (regular ' + money(l.regular_cents) + ')' : 'Precio alumna (regular ' + money(l.regular_cents) + ')') : undefined,
          tax_code: taxCode,
          metadata: { product_id: l.id, variant: l.v }
        }
      }
    })),
    automatic_tax: { enabled: true },
    locale: lang,
    phone_number_collection: { enabled: true },
    expires_at: Math.floor(Date.now() / 1000) + minutes * 60,
    success_url: input.base + '/tienda/gracias/?session_id={CHECKOUT_SESSION_ID}' + (lang === 'en' ? '&lang=en' : ''),
    cancel_url: input.base + '/tienda/?carrito=1' + (lang === 'en' ? '&lang=en' : ''),
    integration_identifier: 'il-tienda-' + randomLetters(8),
    client_reference_id: String(order.id),
    metadata: { order_id: String(order.id), kind: 'tienda', modo },
    payment_intent_data: { description: 'Tienda IL Beauty ' + S.orderNumber(order.id), metadata: { order_id: String(order.id), kind: 'tienda' } },
    custom_text: { submit: { message: modo === 'entrega'
      ? (lang === 'en' ? 'Free local delivery in ' + E.zonas_en + '. We will message you to schedule it.' : 'Entrega local gratis en ' + E.zonas + '. Te escribimos para coordinarla.')
      : (lang === 'en' ? 'Free pickup at 5065 Deer Valley Rd, Suite 205, Antioch, CA.' : 'Recogida gratis en 5065 Deer Valley Rd, Suite 205, Antioch, CA.') } }
  };
  if (modo === 'entrega') {
    params.shipping_address_collection = { allowed_countries: ['US'] };
    params.shipping_options = [{ shipping_rate_data: {
      type: 'fixed_amount', fixed_amount: { amount: d.delivery_cents, currency: 'usd' }, tax_behavior: 'exclusive',
      display_name: lang === 'en' ? 'Local delivery' : 'Entrega local'
    } }];
  } else {
    // Recogida: el impuesto se calcula con la dirección de la academia
    const c = await stripe.customers.create({ shipping: { name: 'Recoger en IL Beauty Academy', address: STORE }, metadata: { origen: 'tienda' } }, { idempotencyKey: 'il-cust-' + attempt });
    params.customer = c.id;
    params.customer_update = { name: 'auto' };
  }

  let session;
  try {
    session = await stripe.checkout.sessions.create(params, { idempotencyKey: 'il-order-' + order.id + '-' + attempt });
  } catch (e) {
    await db.tx((tq) => S.release(tq, order.id, 'cancelled'));
    await db.query(`UPDATE orders SET review_reason = 'stripe_error' WHERE id = $1`, [order.id]);
    throw e;
  }
  await db.query('UPDATE orders SET stripe_session_id = $2 WHERE id = $1', [order.id, session.id]);
  return { code: 200, body: { url: session.url, order: S.orderNumber(order.id) } };
}

// La clienta volvió sin pagar: se cierra la sesión y se libera lo apartado.
async function cancelAttempt(db, stripe, attempt) {
  const o = (await db.query('SELECT id, stripe_session_id, status FROM orders WHERE attempt_id = $1', [String(attempt || '')])).rows[0];
  if (!o || o.status !== 'pending_payment') return { cancelled: false };
  if (o.stripe_session_id) {
    try { await stripe.checkout.sessions.expire(o.stripe_session_id); } catch (e) { /* ya vencida o pagada */ }
    const s = await stripe.checkout.sessions.retrieve(o.stripe_session_id);
    if (s.status === 'complete') return { cancelled: false };
  }
  await db.tx((tq) => S.release(tq, o.id, 'expired'));
  return { cancelled: true };
}

// Red de seguridad si un aviso de vencimiento no llegó: revisa pedidos pendientes ya vencidos.
async function sweepStale(db, stripe) {
  const r = await db.query(`SELECT id, stripe_session_id FROM orders WHERE status = 'pending_payment' AND expires_at < now() - interval '5 minutes' ORDER BY id LIMIT 5`);
  for (const o of r.rows) {
    try {
      if (o.stripe_session_id) {
        const s = await stripe.checkout.sessions.retrieve(o.stripe_session_id);
        if (s.status === 'complete') { await handleSessionEvent(db, stripe, 'checkout.session.completed', s); continue; }
        if (s.status === 'open') continue;
      }
      await db.tx((tq) => S.release(tq, o.id, 'expired'));
    } catch (e) { console.error('sweep', o.id, e && e.message); }
  }
}

function sessionDetails(s) {
  const cd = s.customer_details || {};
  const ship = (s.collected_information && s.collected_information.shipping_details) || s.shipping_details || null;
  return {
    email: cd.email || null, nombre: cd.name || (ship && ship.name) || null, telefono: cd.phone || null,
    address: ship ? ship.address : null,
    tax: (s.total_details && s.total_details.amount_tax) || 0, total: s.amount_total || 0,
    pi: typeof s.payment_intent === 'string' ? s.payment_intent : (s.payment_intent && s.payment_intent.id) || null
  };
}

async function markPaid(db, orderId, s) {
  const det = sessionDetails(s);
  const settings = await S.getSettings(db);
  return db.tx(async (tq) => {
    const cur = (await tq('SELECT * FROM orders WHERE id = $1 FOR UPDATE', [orderId])).rows[0];
    if (!cur) return null;
    if (['paid', 'preparing', 'ready', 'out_for_delivery', 'delivered', 'review', 'refunded'].indexOf(cur.status) >= 0) return { order: cur, already: true };
    let review = null;
    if (cur.modo === 'entrega') {
      const zip = det.address && String(det.address.postal_code || '').slice(0, 5);
      if (((settings.entrega || {}).zips || []).indexOf(zip) < 0) review = 'Dirección de entrega fuera de la zona (' + (zip || 'sin ZIP') + ')';
    }
    let customerId = null;
    if (det.email) {
      customerId = (await tq(
        `INSERT INTO customers (email, nombre, telefono) VALUES ($1,$2,$3)
         ON CONFLICT (email) DO UPDATE SET nombre = COALESCE(EXCLUDED.nombre, customers.nombre), telefono = COALESCE(EXCLUDED.telefono, customers.telefono)
         RETURNING id`, [S.normEmail(det.email), det.nombre, det.telefono])).rows[0].id;
    }
    const inv = await S.commitInventory(tq, orderId, 'stripe');
    if (inv.short) review = (review ? review + '; ' : '') + 'Inventario insuficiente al confirmar el pago';
    const o = (await tq(
      `UPDATE orders SET status = $2, paid_at = now(), updated_at = now(), email = $3, nombre = $4, telefono = $5, address = $6,
         tax_cents = $7, total_cents = $8, stripe_payment_intent = $9, customer_id = $10, review_reason = $11
       WHERE id = $1 RETURNING *`,
      [orderId, review ? 'review' : 'paid', det.email, det.nombre, det.telefono, det.address ? JSON.stringify(det.address) : null, det.tax, det.total, det.pi, customerId, review])).rows[0];
    await tq(`INSERT INTO payments (order_id, kind, amount_cents, method, stripe_ref) VALUES ($1,'tienda',$2,'stripe',$3) ON CONFLICT (stripe_ref) DO NOTHING`, [orderId, det.total, det.pi || s.id]);
    return { order: o, already: false };
  });
}

// Dirección pública del sitio para las imágenes de los correos (Vercel la define en cada despliegue)
const siteUrl = M.siteUrl;
// Líneas del pedido con foto: la de su variante si existe, si no la principal del producto (miniatura)
async function orderItems(db, orderId) {
  const items = (await db.query(`SELECT oi.nombre, oi.variant, oi.qty, oi.unit_cents, oi.regular_cents, oi.rule,
      (SELECT pi.id FROM product_images pi WHERE pi.product_id = oi.product_id AND (pi.variant IS NULL OR pi.variant = oi.variant) ORDER BY (pi.variant IS NULL), pi.orden, pi.id LIMIT 1) AS img
    FROM order_items oi WHERE oi.order_id = $1 ORDER BY oi.id`, [orderId])).rows;
  const site = siteUrl();
  items.forEach((i) => { i.foto = i.img && site ? site + S.imgUrl(i.img, true) : null; });
  return items;
}
async function sendOrderEmails(db, order) {
  if (!order) return;
  const items = await orderItems(db, order.id);
  if (order.student_id) {
    const st = (await db.query('SELECT nombre FROM students WHERE id = $1', [order.student_id])).rows[0];
    order.student_nombre = st && st.nombre;
  }
  const settings = await S.getSettings(db);
  const owner = settings.aviso_email || 'ilbeautyacademy.com@gmail.com';
  await M.sendOnce(db, 'order_owner', order.id, owner, M.T.order_owner(order, items));
  if (order.email) await M.sendOnce(db, 'order_customer', order.id, order.email, M.T.order_customer(order, items));
}
// Aviso a la clienta cuando el pedido está listo, va en camino o fue entregado (una sola vez por estado)
async function sendStatusEmail(db, orderId, status) {
  if (['ready', 'out_for_delivery', 'delivered'].indexOf(status) < 0) return 'skip';
  const o = (await db.query('SELECT * FROM orders WHERE id = $1', [orderId])).rows[0];
  if (!o || !o.email) return 'no_recipient';
  return M.sendOnce(db, 'order_' + status, o.id, o.email, M.T.order_status(o, await orderItems(db, o.id), status));
}
async function sendRefundEmail(db, orderId, amount, full, ref) {
  const o = (await db.query('SELECT * FROM orders WHERE id = $1', [orderId])).rows[0];
  if (!o || !o.email) return 'no_recipient';
  return M.sendOnce(db, 'order_refund', o.id + ':' + ref, o.email, M.T.order_refund(o, amount, full));
}

// Procesa eventos de sesiones de Checkout de la tienda (idempotente)
async function handleSessionEvent(db, stripe, type, s) {
  // La sesión debe ser la que esta base guardó (ignora sesiones de otro entorno con la misma cuenta de Stripe)
  const orderId = Number(((await db.query('SELECT id FROM orders WHERE stripe_session_id = $1', [s.id])).rows[0] || {}).id);
  if (!orderId) return { ignored: 'unknown_session' };
  if (s.metadata && s.metadata.order_id && Number(s.metadata.order_id) !== orderId) return { ignored: 'metadata_mismatch' };
  if (type === 'checkout.session.completed' || type === 'checkout.session.async_payment_succeeded') {
    if (s.payment_status === 'unpaid') {
      await db.query(`UPDATE orders SET status = 'processing_payment', updated_at = now() WHERE id = $1 AND status = 'pending_payment'`, [orderId]);
      return { status: 'processing_payment' };
    }
    const r = await markPaid(db, orderId, s);
    if (r && r.order) await sendOrderEmails(db, r.order);
    return { status: r && r.order && r.order.status, already: r && r.already };
  }
  if (type === 'checkout.session.async_payment_failed') {
    await db.tx((tq) => S.release(tq, orderId, 'payment_failed'));
    return { status: 'payment_failed' };
  }
  if (type === 'checkout.session.expired') {
    await db.tx((tq) => S.release(tq, orderId, 'expired'));
    return { status: 'expired' };
  }
  return { ignored: type };
}

module.exports = { stripeClient, createCheckout, cancelAttempt, handleSessionEvent, sendOrderEmails, sendStatusEmail, sendRefundEmail, sweepStale, markPaid };
