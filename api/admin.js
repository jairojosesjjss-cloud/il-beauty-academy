// /api/admin — panel privado de IL Beauty (tienda + academia). Todo por POST { action, ... }.
// Requiere sesión (cookie HttpOnly) y la cabecera X-IL-Admin: 1 (protección contra sitios ajenos).
'use strict';
const { db } = require('./_lib/db');
const H = require('./_lib/http');
const A = require('./_lib/auth');
const S = require('./_lib/shop');
const O = require('./_lib/orders');

const STATUSES = ['pending_payment', 'processing_payment', 'paid', 'preparing', 'ready', 'out_for_delivery', 'delivered', 'expired', 'payment_failed', 'cancelled', 'refunded', 'review'];
const MANUAL_NEXT = { paid: ['preparing', 'ready', 'out_for_delivery', 'delivered', 'review'], preparing: ['ready', 'out_for_delivery', 'delivered', 'review'], ready: ['delivered', 'preparing', 'review'], out_for_delivery: ['delivered', 'ready', 'review'], review: ['paid', 'preparing', 'ready', 'out_for_delivery', 'delivered'], delivered: ['review'] };
const CATS = ['geles', 'acrilico', 'herramientas', 'kits', 'cuidado', 'equipos', 'regalos'];
const METHODS = ['efectivo', 'tarjeta', 'zelle', 'otro'];

const int = (v) => (Number.isInteger(Number(v)) ? Number(v) : NaN);
const centsOf = (v) => { const n = Number(v); return Number.isFinite(n) && n >= 0 && n < 100000 ? Math.round(n * 100) : NaN; };
const str = (v, max) => String(v == null ? '' : v).trim().slice(0, max || 500);

/* ---------- Tablero ---------- */
async function dashboard(d) {
  const tz = "AT TIME ZONE 'America/Los_Angeles'";
  const q1 = await d.query(`SELECT COALESCE(sum(total_cents),0)::int AS ventas, count(*)::int AS pedidos FROM orders
    WHERE paid_at IS NOT NULL AND status <> 'refunded' AND (paid_at ${tz})::date = (now() ${tz})::date`);
  const q2 = await d.query(`SELECT count(*)::int AS n FROM products WHERE activo`);
  const q3 = await d.query(`SELECT count(*)::int AS n FROM orders WHERE status IN ('paid','preparing','ready','out_for_delivery')`);
  const q4 = await d.query(`SELECT count(*)::int AS n FROM orders WHERE status = 'review'`);
  const low = await d.query(`SELECT i.product_id, i.variant, i.stock - i.reserved AS available, i.low_threshold, p.nombre FROM inventory i JOIN products p ON p.id = i.product_id
    WHERE i.track AND p.activo AND i.stock - i.reserved <= i.low_threshold ORDER BY available, p.nombre LIMIT 20`);
  const q5 = await d.query(`SELECT COALESCE(sum(total_cents),0)::int AS ventas FROM orders WHERE paid_at IS NOT NULL AND status <> 'refunded' AND paid_at > now() - interval '30 days'`);
  const recent = await d.query(`SELECT id, number, status, source, nombre, total_cents, created_at, modo FROM orders WHERE status NOT IN ('pending_payment','expired') ORDER BY created_at DESC LIMIT 8`);
  return { hoy: q1.rows[0], productos: q2.rows[0].n, pendientes: q3.rows[0].n, revisar: q4.rows[0].n, ventas_30: q5.rows[0].ventas, low: low.rows, recientes: recent.rows };
}

/* ---------- Pedidos ---------- */
async function ordersList(d, b) {
  const where = [], params = [];
  if (b.status === 'activos') where.push(`status IN ('paid','preparing','ready','out_for_delivery','review')`);
  else if (b.status === 'entregas') where.push(`status IN ('paid','preparing','ready','out_for_delivery','review')`);
  else if (STATUSES.indexOf(b.status) >= 0) { params.push(b.status); where.push('status = $' + params.length); }
  else where.push(`status NOT IN ('pending_payment','expired')`);
  if (b.q) { params.push('%' + str(b.q, 80).toLowerCase() + '%'); where.push(`(lower(coalesce(number,'')) LIKE $${params.length} OR lower(coalesce(nombre,'')) LIKE $${params.length} OR lower(coalesce(email,'')) LIKE $${params.length} OR coalesce(telefono,'') LIKE $${params.length})`); }
  if (b.modo === 'entrega' || b.modo === 'recoger') { params.push(b.modo); where.push('modo = $' + params.length); }
  params.push(Math.min(100, int(b.limit) || 50)); params.push(Math.max(0, int(b.offset) || 0));
  const r = await d.query(`SELECT id, number, status, source, nombre, email, telefono, modo, zip, total_cents, created_at, paid_at, review_reason,
      (SELECT sum(qty)::int FROM order_items oi WHERE oi.order_id = orders.id) AS unidades
    FROM orders ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY created_at DESC LIMIT $${params.length - 1} OFFSET $${params.length}`, params);
  return { orders: r.rows };
}

async function orderGet(d, id) {
  const o = (await d.query('SELECT * FROM orders WHERE id = $1', [id])).rows[0];
  if (!o) return null;
  const items = (await d.query('SELECT * FROM order_items WHERE order_id = $1 ORDER BY id', [id])).rows;
  const pays = (await d.query('SELECT * FROM payments WHERE order_id = $1 ORDER BY at', [id])).rows;
  const hist = (await d.query(`SELECT at, actor, action, data FROM audit_log WHERE entity = 'order' AND entity_id = $1 ORDER BY at DESC LIMIT 50`, [String(id)])).rows;
  const emails = (await d.query(`SELECT at, kind, to_addr, status FROM email_log WHERE ref = $1 AND kind LIKE 'order_%' ORDER BY at`, [String(id)])).rows;
  let student = null;
  if (o.student_id) student = (await d.query('SELECT nombre, email, curso FROM students WHERE id = $1', [o.student_id])).rows[0];
  return { order: o, items, payments: pays, history: hist, emails, student };
}

// Venta presencial o por WhatsApp: se registra pagada y se descuenta el inventario al momento
async function orderManual(d, user, b) {
  const settings = await S.getSettings(d);
  const catalog = await S.getCatalog(d, { all: true });
  let student = null;
  if (b.student_id) student = (await d.query('SELECT * FROM students WHERE id = $1 AND activo', [int(b.student_id)])).rows[0] || null;
  const q = S.quote(catalog.map((p) => ({ ...p, activo: true, disponible: true })), b.items, student, settings, {});
  if (q.error) return { error: q.error, id: q.id };
  const source = b.source === 'whatsapp' ? 'whatsapp' : 'presencial';
  const method = METHODS.indexOf(b.payment_method) >= 0 ? b.payment_method : null;
  if (!method) return { error: 'payment_method' };
  const modo = b.modo === 'entrega' ? 'entrega' : 'recoger';
  const delivery = modo === 'entrega' ? ((settings.entrega || {}).costo_cents || 0) : 0;
  const tax = Number.isFinite(centsOf(b.tax)) ? centsOf(b.tax) : 0;
  const email = b.email ? S.normEmail(b.email) : null;
  return d.tx(async (tq) => {
    let customerId = null;
    if (email) customerId = (await tq(`INSERT INTO customers (email, nombre, telefono) VALUES ($1,$2,$3) ON CONFLICT (email) DO UPDATE SET nombre = COALESCE(EXCLUDED.nombre, customers.nombre), telefono = COALESCE(EXCLUDED.telefono, customers.telefono) RETURNING id`, [email, str(b.nombre, 120) || null, str(b.telefono, 40) || null])).rows[0].id;
    const o = (await tq(
      `INSERT INTO orders (source, status, student_id, customer_id, email, nombre, telefono, modo, zip, subtotal_cents, discount_cents, delivery_cents, tax_cents, total_cents, payment_method, notes, paid_at)
       VALUES ($1,'paid',$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15, now()) RETURNING id`,
      [source, student ? student.id : null, customerId, email, str(b.nombre, 120) || null, str(b.telefono, 40) || null, modo, str(b.zip, 10) || null,
        q.subtotal_cents, q.discount_cents, delivery, tax, q.subtotal_cents + delivery + tax, method, str(b.notes, 1000) || null])).rows[0];
    await tq('UPDATE orders SET number = $2 WHERE id = $1', [o.id, S.orderNumber(o.id)]);
    for (const l of q.lines) await tq('INSERT INTO order_items (order_id, product_id, variant, nombre, qty, regular_cents, unit_cents, rule, costo_cents) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)', [o.id, l.id, l.v, l.nombre, l.qty, l.regular_cents, l.unit_cents, l.rule, l.costo_cents]);
    const inv = await S.commitInventory(tq, o.id, user.username);
    if (inv.short) await tq(`UPDATE orders SET review_reason = 'Inventario quedó en negativo; revisa existencias' WHERE id = $1`, [o.id]);
    await tq(`INSERT INTO payments (order_id, kind, amount_cents, method, actor) VALUES ($1,'tienda',$2,$3,$4)`, [o.id, q.subtotal_cents + delivery + tax, method, user.username]);
    await tq('INSERT INTO audit_log (actor, action, entity, entity_id, data) VALUES ($1,$2,$3,$4,$5)', [user.username, 'venta_' + source, 'order', String(o.id), JSON.stringify({ total: q.subtotal_cents + delivery + tax, method })]);
    return { id: o.id, number: S.orderNumber(o.id) };
  });
}

async function orderRefund(d, user, b) {
  const id = int(b.id);
  if (!(await A.verifyPassword(d, user.id, b.password))) return { error: 'password' };
  const o = (await d.query('SELECT * FROM orders WHERE id = $1', [id])).rows[0];
  if (!o) return { error: 'not_found' };
  const refunded = (await d.query(`SELECT COALESCE(-sum(amount_cents),0)::int AS r FROM payments WHERE order_id = $1 AND kind = 'reembolso'`, [id])).rows[0].r;
  const max = o.total_cents - refunded;
  const amount = b.amount == null || b.amount === '' ? max : centsOf(b.amount);
  if (!Number.isFinite(amount) || amount <= 0 || amount > max) return { error: 'amount', max };
  let ref = null;
  if (o.source === 'online' && o.stripe_payment_intent) {
    const stripe = O.stripeClient();
    const r = await stripe.refunds.create({ payment_intent: o.stripe_payment_intent, amount, metadata: { order_id: String(id), by: user.username } },
      { idempotencyKey: 'il-refund-' + o.stripe_payment_intent + '-' + amount + '-' + (refunded) });
    ref = r.id;
  } else if (!METHODS.includes(b.method || 'efectivo')) return { error: 'method' };
  const full = amount === max;
  await d.tx(async (tq) => {
    await tq(`INSERT INTO payments (order_id, kind, amount_cents, method, stripe_ref, note, actor) VALUES ($1,'reembolso',$2,$3,$4,$5,$6)`,
      [id, -amount, ref ? 'stripe' : (b.method || 'efectivo'), ref, str(b.note, 300) || null, user.username]);
    if (full) await tq(`UPDATE orders SET status = 'refunded', updated_at = now() WHERE id = $1`, [id]);
    if (b.restock) {
      for (const l of (await tq('SELECT product_id, variant, qty FROM order_items WHERE order_id = $1', [id])).rows) {
        await tq('UPDATE inventory SET stock = stock + $3, updated_at = now() WHERE product_id = $1 AND variant = $2 AND track', [l.product_id, l.variant, l.qty]);
        await tq(`INSERT INTO inventory_moves (product_id, variant, delta, reason, order_id, actor) VALUES ($1,$2,$3,'devolución',$4,$5)`, [l.product_id, l.variant, l.qty, id, user.username]);
      }
    }
    await tq('INSERT INTO audit_log (actor, action, entity, entity_id, data) VALUES ($1,$2,$3,$4,$5)', [user.username, 'reembolso', 'order', String(id), JSON.stringify({ amount, full, restock: !!b.restock, stripe: ref })]);
  });
  let email = 'error';
  try { email = await O.sendRefundEmail(d, id, amount, full, refunded + amount); } catch (x) { console.error('correo reembolso', x && x.message); }
  return { ok: true, amount, full, stripe_refund: ref, email };
}

/* ---------- Productos e inventario ---------- */
async function productSave(d, user, b) {
  const p = b.product || {};
  const id = str(p.id, 60).toLowerCase();
  if (!/^[a-z0-9][a-z0-9-]{1,59}$/.test(id)) return { error: 'id' };
  if (!str(p.nombre, 120)) return { error: 'nombre' };
  if (CATS.indexOf(p.categoria) < 0) return { error: 'categoria' };
  const precio = centsOf(p.precio);
  if (!Number.isFinite(precio) || precio <= 0) return { error: 'precio' };
  const alumna = p.alumna === '' || p.alumna == null ? null : centsOf(p.alumna);
  if (alumna !== null && (!Number.isFinite(alumna) || alumna > precio)) return { error: 'alumna' };
  const costo = p.costo === '' || p.costo == null ? null : centsOf(p.costo);
  if (costo !== null && !Number.isFinite(costo)) return { error: 'costo' };
  const sku = str(p.sku, 40) || null, barcode = str(p.barcode, 14) || null;
  if (sku && !SKU_RE.test(sku)) return { error: 'sku' };
  if (barcode && !BAR_RE.test(barcode)) return { error: 'barcode' };
  if (sku && (await codeTaken(d, 'sku', sku, id, null))) return { error: 'sku_exists' };
  if (barcode && (await codeTaken(d, 'barcode', barcode, id, null))) return { error: 'barcode_exists' };
  const variantes = (Array.isArray(p.variantes) ? p.variantes : String(p.variantes || '').split(',')).map((v) => str(v, 40)).filter(Boolean);
  if (new Set(variantes).size !== variantes.length || variantes.length > 20) return { error: 'variantes' };
  const before = (await d.query('SELECT * FROM products WHERE id = $1', [id])).rows[0];
  if (b.create && before) return { error: 'exists' };
  if (!b.create && !before) return { error: 'not_found' };
  await d.tx(async (tq) => {
    await tq(`INSERT INTO products (id, categoria, nombre, name_en, descr, descr_en, precio_cents, alumna_cents, curso, curso_en, variantes, encargo, foto, disponible, activo, orden)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,COALESCE($13,''),$14,$15,COALESCE($16,(SELECT COALESCE(max(orden),0)+1 FROM products)))
      ON CONFLICT (id) DO UPDATE SET categoria=$2, nombre=$3, name_en=$4, descr=$5, descr_en=$6, precio_cents=$7, alumna_cents=$8, curso=$9, curso_en=$10, variantes=$11,
        encargo=$12, disponible=$14, activo=$15, updated_at=now()`,
    [id, p.categoria, str(p.nombre, 120), str(p.name_en, 120) || null, str(p.desc, 300) || null, str(p.desc_en, 300) || null, precio, alumna,
      str(p.curso, 80) || null, str(p.curso_en, 80) || null, JSON.stringify(variantes), !!p.encargo, before ? null : '', p.disponible !== false, p.activo !== false, before ? before.orden : null]);
    await tq('UPDATE products SET costo_cents = $2, sku = $3, barcode = $4 WHERE id = $1', [id, costo, sku, barcode]);
    const keys = variantes.length ? variantes : [''];
    for (const v of keys) await tq('INSERT INTO inventory (product_id, variant) VALUES ($1,$2) ON CONFLICT DO NOTHING', [id, v]);
    // Variantes eliminadas: solo si no tienen unidades apartadas
    await tq(`DELETE FROM inventory WHERE product_id = $1 AND NOT (variant = ANY($2::text[])) AND reserved = 0`, [id, keys]);
    const changes = {};
    if (before) {
      [['precio_cents', precio], ['alumna_cents', alumna], ['costo_cents', costo], ['sku', sku], ['barcode', barcode], ['nombre', str(p.nombre, 120)], ['disponible', p.disponible !== false], ['activo', p.activo !== false], ['encargo', !!p.encargo]].forEach(([k, v]) => { if (before[k] !== v) changes[k] = [before[k], v]; });
    }
    await tq('INSERT INTO audit_log (actor, action, entity, entity_id, data) VALUES ($1,$2,$3,$4,$5)', [user.username, before ? 'producto_editado' : 'producto_creado', 'product', id, JSON.stringify(before ? changes : { precio })]);
  });
  return { ok: true, id };
}

const SKU_RE = /^[A-Za-z0-9._-]{1,40}$/;
const BAR_RE = /^[0-9]{8,14}$/; // UPC / EAN / GTIN
// Un SKU o código de barras no puede repetirse en otro producto ni en otra variante
async function codeTaken(q, col, value, productId, variant) {
  const v = String(value).toLowerCase();
  const a = await q.query(`SELECT 1 FROM products WHERE lower(${col}) = $1 AND id <> $2 LIMIT 1`, [v, productId]);
  if (a.rows.length) return true;
  const b = await q.query(`SELECT 1 FROM inventory WHERE lower(${col}) = $1 AND NOT (product_id = $2 AND ($3::text IS NULL OR variant = $3)) LIMIT 1`, [v, productId, variant == null ? null : variant]);
  return b.rows.length > 0;
}

const MAX_IMAGES = 15;
function parseImage(dataUrl, maxBytes) {
  const m = String(dataUrl || '').match(/^data:(image\/(?:webp|jpeg|png));base64,([A-Za-z0-9+/=]+)$/);
  if (!m) return { error: 'format' };
  const buf = Buffer.from(m[2], 'base64');
  if (!buf.length || buf.length > maxBytes) return { error: 'too_big' };
  return { mime: m[1], buf };
}
// La foto principal (la primera de la galería) también queda en products.foto
async function syncMainPhoto(q, id) {
  const first = (await q('SELECT id FROM product_images WHERE product_id = $1 ORDER BY orden, id LIMIT 1', [id])).rows[0];
  await q('UPDATE products SET foto = $2, updated_at = now() WHERE id = $1', [id, first ? S.imgUrl(first.id) : '']);
}
async function imageAdd(d, user, b) {
  const id = str(b.id, 60);
  const prod = (await d.query('SELECT variantes FROM products WHERE id = $1', [id])).rows[0];
  if (!prod) return { error: 'not_found' };
  const main = parseImage(b.data, 700 * 1024);
  if (main.error) return main;
  const th = b.thumb ? parseImage(b.thumb, 150 * 1024) : null;
  if (th && th.error) return th;
  const vars = typeof prod.variantes === 'string' ? JSON.parse(prod.variantes) : (prod.variantes || []);
  const variant = b.variant ? str(b.variant, 40) : null;
  if (variant && vars.indexOf(variant) < 0) return { error: 'variant' };
  const source = b.source ? str(b.source, 80) : null;
  if (source && !/^[a-z0-9:._-]{3,80}$/.test(source)) return { error: 'source' };
  return d.tx(async (tq) => {
    await tq('SELECT 1 FROM products WHERE id = $1 FOR UPDATE', [id]);
    if (source) {
      const had = (await tq('SELECT id FROM product_images WHERE product_id = $1 AND source = $2', [id, source])).rows[0];
      if (had) return { ok: true, image_id: Number(had.id), skipped: true };
    }
    const n = (await tq('SELECT count(*)::int AS n, COALESCE(max(orden), -1)::int AS m FROM product_images WHERE product_id = $1', [id])).rows[0];
    if (n.n >= MAX_IMAGES) return { error: 'max_images', max: MAX_IMAGES };
    const r = (await tq('INSERT INTO product_images (product_id, variant, data, thumb, mime, bytes, orden, actor, source) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id',
      [id, variant, main.buf, th ? th.buf : null, main.mime, main.buf.length + (th ? th.buf.length : 0), b.principal ? -1 - n.n : n.m + 1, user.username, source])).rows[0];
    await syncMainPhoto(tq, id);
    await tq('INSERT INTO audit_log (actor, action, entity, entity_id, data) VALUES ($1,$2,$3,$4,$5)', [user.username, 'foto_agregada', 'product', id, JSON.stringify({ foto: Number(r.id), variante: variant, kb: Math.round(main.buf.length / 1024), origen: source || undefined, principal: !!b.principal })]);
    return { ok: true, image_id: Number(r.id) };
  });
}
async function imageDelete(d, user, b) {
  const img = (await d.query('SELECT id, product_id, variant FROM product_images WHERE id = $1', [int(b.image_id)])).rows[0];
  if (!img) return { error: 'not_found' };
  await d.tx(async (tq) => {
    await tq('DELETE FROM product_images WHERE id = $1', [img.id]);
    await syncMainPhoto(tq, img.product_id);
    await tq('INSERT INTO audit_log (actor, action, entity, entity_id, data) VALUES ($1,$2,$3,$4,$5)', [user.username, 'foto_eliminada', 'product', img.product_id, JSON.stringify({ foto: Number(img.id), variante: img.variant })]);
  });
  return { ok: true };
}
async function imageOrder(d, user, b) {
  const id = str(b.id, 60);
  const order = Array.isArray(b.order) ? b.order.map(int) : [];
  const cur = (await d.query('SELECT id FROM product_images WHERE product_id = $1', [id])).rows.map((r) => Number(r.id));
  if (order.length !== cur.length || cur.some((x) => order.indexOf(x) < 0)) return { error: 'order' };
  await d.tx(async (tq) => {
    for (let i = 0; i < order.length; i++) await tq('UPDATE product_images SET orden = $3 WHERE id = $1 AND product_id = $2', [order[i], id, i]);
    await syncMainPhoto(tq, id);
    await tq('INSERT INTO audit_log (actor, action, entity, entity_id, data) VALUES ($1,$2,$3,$4,$5)', [user.username, 'fotos_ordenadas', 'product', id, JSON.stringify({ principal: order[0] })]);
  });
  return { ok: true };
}
async function imageVariant(d, user, b) {
  const img = (await d.query('SELECT i.id, i.product_id, p.variantes FROM product_images i JOIN products p ON p.id = i.product_id WHERE i.id = $1', [int(b.image_id)])).rows[0];
  if (!img) return { error: 'not_found' };
  const vars = typeof img.variantes === 'string' ? JSON.parse(img.variantes) : (img.variantes || []);
  const variant = b.variant ? str(b.variant, 40) : null;
  if (variant && vars.indexOf(variant) < 0) return { error: 'variant' };
  await d.query('UPDATE product_images SET variant = $2 WHERE id = $1', [img.id, variant]);
  await A.audit(d, user.username, 'foto_variante', 'product', img.product_id, { foto: Number(img.id), variante: variant });
  return { ok: true };
}

// Guarda todas las variantes de un producto: existencias, alerta, costo, SKU y código de barras
async function variantsSave(d, user, b) {
  const id = str(b.id, 60);
  const rows = Array.isArray(b.variants) ? b.variants : [];
  const prod = (await d.query('SELECT id FROM products WHERE id = $1', [id])).rows[0];
  if (!prod) return { error: 'not_found' };
  const seen = { sku: {}, barcode: {} };
  const clean = [];
  for (const r of rows) {
    const v = str(r.variant, 40);
    const track = r.track === true;
    const stock = track ? int(r.stock) : null;
    const low = int(r.low_threshold == null || r.low_threshold === '' ? 2 : r.low_threshold);
    if ((track && (!Number.isInteger(stock) || stock < 0 || stock > 100000)) || !Number.isInteger(low) || low < 0 || low > 10000) return { error: 'number', variant: v };
    const costo = r.costo === '' || r.costo == null ? null : centsOf(r.costo);
    if (costo !== null && !Number.isFinite(costo)) return { error: 'costo', variant: v };
    const sku = str(r.sku, 40) || null, barcode = str(r.barcode, 14) || null;
    if (sku && !SKU_RE.test(sku)) return { error: 'sku', variant: v };
    if (barcode && !BAR_RE.test(barcode)) return { error: 'barcode', variant: v };
    for (const [k, val] of [['sku', sku], ['barcode', barcode]]) {
      if (!val) continue;
      if (seen[k][val.toLowerCase()]) return { error: k + '_exists', variant: v };
      seen[k][val.toLowerCase()] = true;
      if (await codeTaken(d, k, val, id, v)) return { error: k + '_exists', variant: v };
    }
    clean.push({ v, track, stock, low, costo, sku, barcode });
  }
  return d.tx(async (tq) => {
    const changes = [];
    for (const r of clean) {
      const cur = (await tq('SELECT * FROM inventory WHERE product_id = $1 AND variant = $2 FOR UPDATE', [id, r.v])).rows[0];
      // Lanzar (no devolver) para que la transacción se deshaga completa
      if (!cur) throw { ret: { error: 'variant', variant: r.v } };
      const stock = r.track ? r.stock : cur.stock;
      if (r.track && stock < cur.reserved) throw { ret: { error: 'below_reserved', reserved: cur.reserved, variant: r.v } };
      await tq('UPDATE inventory SET track = $3, stock = $4, low_threshold = $5, costo_cents = $6, sku = $7, barcode = $8, updated_at = now() WHERE product_id = $1 AND variant = $2',
        [id, r.v, r.track, stock, r.low, r.costo, r.sku, r.barcode]);
      if (stock !== cur.stock) await tq('INSERT INTO inventory_moves (product_id, variant, delta, reason, actor) VALUES ($1,$2,$3,$4,$5)', [id, r.v, stock - cur.stock, str(b.reason, 80) || 'ajuste', user.username]);
      const ch = {};
      if (cur.track !== r.track) ch.control = [cur.track, r.track];
      if (stock !== cur.stock) ch.existencias = [cur.stock, stock];
      if (cur.costo_cents !== r.costo) ch.costo = [cur.costo_cents, r.costo];
      if ((cur.sku || null) !== r.sku) ch.sku = [cur.sku, r.sku];
      if ((cur.barcode || null) !== r.barcode) ch.codigo_barras = [cur.barcode, r.barcode];
      if (Object.keys(ch).length) changes.push({ variante: r.v || '(única)', ...ch });
    }
    if (changes.length) await tq('INSERT INTO audit_log (actor, action, entity, entity_id, data) VALUES ($1,$2,$3,$4,$5)', [user.username, 'variantes', 'product', id, JSON.stringify({ cambios: changes })]);
    return { ok: true };
  }).catch((e) => { if (e && e.ret) return e.ret; throw e; });
}

async function inventorySet(d, user, b) {
  const id = str(b.id, 60), v = str(b.variant, 40);
  const cur = (await d.query('SELECT * FROM inventory WHERE product_id = $1 AND variant = $2', [id, v])).rows[0];
  if (!cur) return { error: 'not_found' };
  const track = b.track !== false;
  const stock = b.stock == null ? cur.stock : int(b.stock);
  const low = b.low_threshold == null ? cur.low_threshold : int(b.low_threshold);
  if (!Number.isInteger(stock) || stock < 0 || stock > 100000 || !Number.isInteger(low) || low < 0) return { error: 'number' };
  if (track && stock < cur.reserved) return { error: 'below_reserved', reserved: cur.reserved };
  await d.tx(async (tq) => {
    await tq('UPDATE inventory SET track = $3, stock = $4, low_threshold = $5, updated_at = now() WHERE product_id = $1 AND variant = $2', [id, v, track, stock, low]);
    if (stock !== cur.stock) await tq(`INSERT INTO inventory_moves (product_id, variant, delta, reason, actor) VALUES ($1,$2,$3,$4,$5)`, [id, v, stock - cur.stock, str(b.reason, 80) || 'ajuste', user.username]);
    await tq('INSERT INTO audit_log (actor, action, entity, entity_id, data) VALUES ($1,$2,$3,$4,$5)', [user.username, 'inventario', 'product', id, JSON.stringify({ variant: v, track: [cur.track, track], stock: [cur.stock, stock], low })]);
  });
  return { ok: true };
}

/* ---------- Alumnas ---------- */
function makeCode(nombre) {
  const first = String(nombre || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/[^A-Z]/g, ' ').trim().split(/\s+/)[0] || 'ALUMNA';
  const n = require('crypto').randomInt(100, 1000);
  return 'IL-' + first.slice(0, 10) + '-' + n;
}
async function studentSave(d, user, b) {
  const s = b.student || {};
  const email = S.normEmail(s.email);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: 'email' };
  if (!str(s.nombre, 120)) return { error: 'nombre' };
  const pct = s.descuento_pct == null ? 10 : int(s.descuento_pct);
  if (!Number.isInteger(pct) || pct < 0 || pct > 50) return { error: 'pct' };
  if (s.id) {
    const before = (await d.query('SELECT * FROM students WHERE id = $1', [int(s.id)])).rows[0];
    if (!before) return { error: 'not_found' };
    try {
      await d.query(`UPDATE students SET email=$2, nombre=$3, curso=$4, activo=$5, descuento_pct=$6, precios_kits=$7, notas=$8, updated_at=now() WHERE id=$1`,
        [before.id, email, str(s.nombre, 120), str(s.curso, 80) || null, s.activo !== false, pct, s.precios_kits !== false, str(s.notas, 500) || null]);
    } catch (e) { return { error: 'email_exists' }; }
    if (s.activo === false || email !== before.email) await d.query('DELETE FROM student_tokens WHERE student_id = $1', [before.id]); // corta beneficios activos
    await A.audit(d, user.username, 'alumna_editada', 'student', before.id, { activo: [before.activo, s.activo !== false], pct: [before.descuento_pct, pct] });
    return { ok: true, id: before.id };
  }
  for (let i = 0; i < 5; i++) {
    const code = makeCode(s.nombre);
    try {
      const r = await d.query(`INSERT INTO students (email, nombre, curso, code, descuento_pct, precios_kits, notas) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id, code`,
        [email, str(s.nombre, 120), str(s.curso, 80) || null, code, pct, s.precios_kits !== false, str(s.notas, 500) || null]);
      await A.audit(d, user.username, 'alumna_registrada', 'student', r.rows[0].id, { email });
      return { ok: true, id: r.rows[0].id, code: r.rows[0].code };
    } catch (e) {
      if (/email/.test(String(e.message)) || /students_email_key/.test(String(e.constraint || e.message))) return { error: 'email_exists' };
    }
  }
  return { error: 'code' };
}

/* ---------- Reportes ---------- */
async function reports(d, b) {
  const days = Math.min(365, Math.max(7, int(b.days) || 30));
  const tz = "AT TIME ZONE 'America/Los_Angeles'";
  const byDay = await d.query(`SELECT to_char((paid_at ${tz})::date, 'YYYY-MM-DD') AS dia, sum(total_cents)::int AS total, count(*)::int AS pedidos
    FROM orders WHERE paid_at > now() - make_interval(days => $1) AND status <> 'refunded' GROUP BY 1 ORDER BY 1`, [days]);
  const top = await d.query(`SELECT oi.product_id, oi.nombre, sum(oi.qty)::int AS unidades, sum(oi.qty * oi.unit_cents)::int AS total,
      sum(oi.qty * (oi.unit_cents - oi.costo_cents)) FILTER (WHERE oi.costo_cents IS NOT NULL)::int AS ganancia
    FROM order_items oi JOIN orders o ON o.id = oi.order_id WHERE o.paid_at > now() - make_interval(days => $1) AND o.status <> 'refunded'
    GROUP BY 1,2 ORDER BY total DESC LIMIT 10`, [days]);
  const bySource = await d.query(`SELECT source, payment_method, count(*)::int AS pedidos, sum(total_cents)::int AS total FROM orders
    WHERE paid_at > now() - make_interval(days => $1) AND status <> 'refunded' GROUP BY 1,2 ORDER BY total DESC`, [days]);
  const sums = await d.query(`SELECT COALESCE(sum(total_cents),0)::int AS total, COALESCE(sum(tax_cents),0)::int AS tax, COALESCE(sum(discount_cents),0)::int AS descuentos, count(*)::int AS pedidos
    FROM orders WHERE paid_at > now() - make_interval(days => $1) AND status <> 'refunded'`, [days]);
  const refunds = await d.query(`SELECT COALESCE(-sum(amount_cents),0)::int AS r FROM payments WHERE kind = 'reembolso' AND at > now() - make_interval(days => $1)`, [days]);
  const prof = await d.query(`SELECT COALESCE(sum(oi.qty * (oi.unit_cents - oi.costo_cents)) FILTER (WHERE oi.costo_cents IS NOT NULL),0)::int AS ganancia,
      COALESCE(sum(oi.qty * oi.unit_cents) FILTER (WHERE oi.costo_cents IS NOT NULL),0)::int AS ventas_con_costo, COALESCE(sum(oi.qty * oi.unit_cents),0)::int AS ventas_productos
    FROM order_items oi JOIN orders o ON o.id = oi.order_id WHERE o.paid_at > now() - make_interval(days => $1) AND o.status <> 'refunded'`, [days]);
  return { days, by_day: byDay.rows, top: top.rows, by_source: bySource.rows, totals: { ...sums.rows[0], reembolsos: refunds.rows[0].r }, ganancia: prof.rows[0] };
}

/* ---------- Ajustes ---------- */
const SETTING_KEYS = ['pago_en_linea', 'mostrar_navidad', 'entrega', 'aviso_email', 'cursos_cobrar_impuesto', 'pagos_cursos_en_linea', 'politica_cursos', 'politica_cursos_en', 'reserva_minutos'];
async function settingsSave(d, user, b) {
  const v = b.settings || {};
  const out = {};
  for (const k of Object.keys(v)) {
    if (SETTING_KEYS.indexOf(k) < 0) continue;
    let val = v[k];
    if (['pago_en_linea', 'mostrar_navidad', 'cursos_cobrar_impuesto', 'pagos_cursos_en_linea'].indexOf(k) >= 0) val = !!val;
    if (k === 'aviso_email') { val = S.normEmail(val); if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) return { error: 'aviso_email' }; }
    if (k === 'reserva_minutos') { val = int(val); if (!(val >= 30 && val <= 120)) return { error: 'reserva_minutos' }; }
    if (k === 'politica_cursos' || k === 'politica_cursos_en') val = val ? str(val, 4000) : null;
    if (k === 'entrega') {
      const minimo = centsOf(val.minimo), costo = centsOf(val.costo);
      const zips = String(Array.isArray(val.zips) ? val.zips.join(',') : val.zips || '').split(/[\s,]+/).filter((z) => /^\d{5}$/.test(z));
      if (!Number.isFinite(minimo) || !Number.isFinite(costo) || !zips.length) return { error: 'entrega' };
      val = { minimo_cents: minimo, costo_cents: costo, zips, zonas: str(val.zonas, 300), zonas_en: str(val.zonas_en, 300) };
    }
    out[k] = val;
  }
  const before = await S.getSettings(d);
  for (const [k, val] of Object.entries(out)) {
    await d.query(`INSERT INTO settings (key, value, updated_by, updated_at) VALUES ($1,$2,$3, now()) ON CONFLICT (key) DO UPDATE SET value = $2, updated_by = $3, updated_at = now()`, [k, JSON.stringify(val), user.username]);
  }
  const diff = {}; Object.keys(out).forEach((k) => { if (JSON.stringify(before[k]) !== JSON.stringify(out[k])) diff[k] = [before[k], out[k]]; });
  if (Object.keys(diff).length) await A.audit(d, user.username, 'ajustes', 'settings', null, diff);
  return { ok: true };
}

/* ---------- Router ---------- */
module.exports = async (req, res) => {
  res.setHeader('X-Frame-Options', 'DENY');
  if (req.method !== 'POST') return H.send(res, 405, { error: 'method' });
  if (req.headers['x-il-admin'] !== '1') return H.send(res, 403, { error: 'header' });
  let d;
  try { d = await db(); } catch (e) { return H.send(res, 503, { error: 'db' }); }
  const b = await H.readBody(req, 1200000);
  if (!b) return H.send(res, 400, { error: 'body' });

  try {
    if (b.action === 'login') {
      const ip = H.clientIp(req);
      if (!(await H.rateLimit(d, 'adm-ip:' + ip, 10, 900)) || !(await H.rateLimit(d, 'adm-u:' + str(b.username, 40).toLowerCase(), 6, 900))) return H.send(res, 429, { error: 'too_many' });
      const r = await A.login(d, b.username, b.password);
      if (!r) return H.send(res, 401, { error: 'login' });
      await A.audit(d, r.user.username, 'inicio_sesion', null, null, { ip });
      return H.send(res, 200, { user: r.user }, { 'Set-Cookie': A.sessionCookie(r.token, req) });
    }
    const user = await A.currentUser(d, req);
    if (!user) return H.send(res, 401, { error: 'auth' });
    const u = user.username;

    switch (b.action) {
      case 'me': return H.send(res, 200, { user, stripe_test: H.isTestKey(), stripe: H.stripeKeyAllowed(), email: require('./_lib/mail').configured() });
      case 'logout': await A.logout(d, req); return H.send(res, 200, { ok: true }, { 'Set-Cookie': A.clearCookie() });
      case 'change_password': {
        const r = await A.changePassword(d, user.id, b.current, b.next);
        if (r === 'ok') await A.audit(d, u, 'contraseña_cambiada');
        return H.send(res, r === 'ok' ? 200 : 400, r === 'ok' ? { ok: true } : { error: r }, r === 'ok' ? { 'Set-Cookie': A.clearCookie() } : undefined);
      }
      case 'dashboard': return H.send(res, 200, await dashboard(d));
      case 'orders': return H.send(res, 200, await ordersList(d, b));
      case 'order': { const r = await orderGet(d, int(b.id)); return r ? H.send(res, 200, r) : H.send(res, 404, { error: 'not_found' }); }
      case 'order_status': {
        const o = (await d.query('SELECT status FROM orders WHERE id = $1', [int(b.id)])).rows[0];
        if (!o) return H.send(res, 404, { error: 'not_found' });
        if (!(MANUAL_NEXT[o.status] || []).includes(b.status)) return H.send(res, 400, { error: 'transition' });
        await d.query('UPDATE orders SET status = $2, updated_at = now(), review_reason = CASE WHEN $2 = \'review\' THEN COALESCE($3, review_reason) ELSE review_reason END WHERE id = $1', [int(b.id), b.status, str(b.reason, 200) || null]);
        await A.audit(d, u, 'estado', 'order', b.id, { de: o.status, a: b.status });
        // Aviso a la clienta (listo, en camino, entregado). Se informa el resultado real del envío.
        let email = 'skip';
        try { email = await O.sendStatusEmail(d, int(b.id), b.status); } catch (x) { console.error('correo estado', x && x.message); email = 'error'; }
        return H.send(res, 200, { ok: true, email });
      }
      case 'order_note': {
        await d.query('UPDATE orders SET notes = $2, updated_at = now() WHERE id = $1', [int(b.id), str(b.notes, 1000) || null]);
        await A.audit(d, u, 'nota', 'order', b.id);
        return H.send(res, 200, { ok: true });
      }
      case 'order_manual': { const r = await orderManual(d, user, b); return H.send(res, r.error ? 400 : 200, r); }
      case 'order_refund': { const r = await orderRefund(d, user, b); return H.send(res, r.error ? 400 : 200, r); }
      case 'order_resend_emails': {
        const o = (await d.query('SELECT * FROM orders WHERE id = $1', [int(b.id)])).rows[0];
        if (!o || !o.paid_at) return H.send(res, 400, { error: 'not_paid' });
        await d.query(`UPDATE email_log SET status = 'error' WHERE ref = $1 AND kind LIKE 'order_%' AND status <> 'sent'`, [String(o.id)]);
        await O.sendOrderEmails(d, o);
        return H.send(res, 200, { ok: true });
      }
      case 'products': {
        const catalog = await S.getCatalog(d, { all: true });
        const settings = await S.getSettings(d);
        return H.send(res, 200, {
          products: catalog.map((p) => ({ ...p, precio: p.precio_cents / 100, alumna: p.alumna_cents == null ? null : p.alumna_cents / 100, costo: p.costo_cents == null ? null : p.costo_cents / 100, publico: S.publicProduct(p) })),
          mostrar_navidad: settings.mostrar_navidad !== false
        });
      }
      case 'product_save': { const r = await productSave(d, user, b); return H.send(res, r.error ? 400 : 200, r); }
      case 'image_add': { const r = await imageAdd(d, user, b); return H.send(res, r.error ? 400 : 200, r); }
      case 'image_delete': { const r = await imageDelete(d, user, b); return H.send(res, r.error ? 400 : 200, r); }
      case 'image_order': { const r = await imageOrder(d, user, b); return H.send(res, r.error ? 400 : 200, r); }
      case 'image_variant': { const r = await imageVariant(d, user, b); return H.send(res, r.error ? 400 : 200, r); }
      case 'variants_save': { const r = await variantsSave(d, user, b); return H.send(res, r.error ? 400 : 200, r); }
      case 'inventory_set': { const r = await inventorySet(d, user, b); return H.send(res, r.error ? 400 : 200, r); }
      case 'inventory_moves': {
        const r = await d.query('SELECT * FROM inventory_moves WHERE product_id = $1 ORDER BY at DESC LIMIT 50', [str(b.id, 60)]);
        return H.send(res, 200, { moves: r.rows });
      }
      case 'students': {
        const r = await d.query(`SELECT s.*, (SELECT count(*)::int FROM orders o WHERE o.student_id = s.id AND o.paid_at IS NOT NULL) AS pedidos FROM students s ORDER BY s.created_at DESC`);
        return H.send(res, 200, { students: r.rows });
      }
      case 'student_save': { const r = await studentSave(d, user, b); return H.send(res, r.error ? 400 : 200, r); }
      case 'student_new_code': {
        const s = (await d.query('SELECT * FROM students WHERE id = $1', [int(b.id)])).rows[0];
        if (!s) return H.send(res, 404, { error: 'not_found' });
        const code = makeCode(s.nombre);
        await d.query('UPDATE students SET code = $2, updated_at = now() WHERE id = $1', [s.id, code]);
        await d.query('DELETE FROM student_tokens WHERE student_id = $1', [s.id]);
        await A.audit(d, u, 'alumna_codigo_nuevo', 'student', s.id);
        return H.send(res, 200, { ok: true, code });
      }
      case 'customers': {
        const params = [];
        let where = '';
        if (b.q) { params.push('%' + str(b.q, 80).toLowerCase() + '%'); where = 'WHERE lower(coalesce(c.email,\'\')) LIKE $1 OR lower(coalesce(c.nombre,\'\')) LIKE $1 OR coalesce(c.telefono,\'\') LIKE $1'; }
        const r = await d.query(`SELECT c.*, count(o.id)::int AS pedidos, COALESCE(sum(o.total_cents) FILTER (WHERE o.paid_at IS NOT NULL AND o.status <> 'refunded'),0)::int AS gastado, max(o.paid_at) AS ultimo
          FROM customers c LEFT JOIN orders o ON o.customer_id = c.id ${where} GROUP BY c.id ORDER BY ultimo DESC NULLS LAST LIMIT 200`, params);
        return H.send(res, 200, { customers: r.rows });
      }
      case 'customer': {
        const c = (await d.query('SELECT * FROM customers WHERE id = $1', [int(b.id)])).rows[0];
        if (!c) return H.send(res, 404, { error: 'not_found' });
        const o = await d.query(`SELECT id, number, status, total_cents, created_at, source FROM orders WHERE customer_id = $1 ORDER BY created_at DESC LIMIT 100`, [c.id]);
        return H.send(res, 200, { customer: c, orders: o.rows });
      }
      case 'reports': return H.send(res, 200, await reports(d, b));
      case 'settings': return H.send(res, 200, { settings: await S.getSettings(d) });
      case 'settings_save': { const r = await settingsSave(d, user, b); return H.send(res, r.error ? 400 : 200, r); }
      case 'audit': {
        const r = await d.query('SELECT * FROM audit_log ORDER BY at DESC LIMIT $1', [Math.min(200, int(b.limit) || 100)]);
        return H.send(res, 200, { log: r.rows });
      }
      default: {
        if (String(b.action || '').startsWith('ac_')) {
          if (['ac_link', 'ac_refund'].indexOf(b.action) >= 0 && !H.stripeKeyAllowed()) return H.send(res, 503, { error: 'stripe_disabled' });
          const r = await require('./_lib/academy').adminAction(d, user, b, { studentSave, base: H.origin(req) });
          return H.send(res, r && r.error ? 400 : 200, r);
        }
        return H.send(res, 400, { error: 'action' });
      }
    }
  } catch (e) {
    console.error('admin', b.action, e && e.message);
    return H.send(res, 500, { error: 'server' });
  }
};
