// Lógica de la tienda: ajustes, catálogo, precios (incluye beneficio de alumna),
// reservas de inventario y estados de los pedidos.
'use strict';
const crypto = require('crypto');
const { sha256, randomToken } = require('./http');

const MAX_LINES = 30;
const MAX_QTY = 20;

/* ---------- Ajustes ---------- */
async function getSettings(db) {
  const r = await db.query('SELECT key, value FROM settings');
  const s = {};
  r.rows.forEach((row) => { s[row.key] = row.value; }); // jsonb ya viene convertido
  return s;
}

/* ---------- Catálogo ---------- */
async function getCatalog(db, opts) {
  const all = opts && opts.all;
  const p = await db.query(`SELECT * FROM products ${all ? '' : 'WHERE activo'} ORDER BY orden, id`);
  const inv = await db.query('SELECT * FROM inventory');
  const imgs = await db.query('SELECT id, product_id, variant, orden, bytes, source FROM product_images ORDER BY product_id, orden, id');
  const byP = {}, imP = {};
  inv.rows.forEach((i) => { (byP[i.product_id] = byP[i.product_id] || []).push(i); });
  imgs.rows.forEach((i) => { (imP[i.product_id] = imP[i.product_id] || []).push({ id: Number(i.id), variant: i.variant || null, orden: i.orden, bytes: i.bytes, source: i.source || null }); });
  return p.rows.map((row) => {
    const variantes = typeof row.variantes === 'string' ? JSON.parse(row.variantes) : (row.variantes || []);
    const stock = {};
    (byP[row.id] || []).forEach((i) => {
      // costo/sku/barcode son internos: publicProduct no los incluye
      const extra = { costo: i.costo_cents, sku: i.sku, barcode: i.barcode };
      stock[i.variant] = i.track ? { track: true, available: Math.max(0, i.stock - i.reserved), stock: i.stock, reserved: i.reserved, low: i.low_threshold, ...extra } : { track: false, low: i.low_threshold, ...extra };
    });
    return { ...row, variantes, stock, images: imP[row.id] || [] };
  });
}

const imgUrl = (id, thumb) => '/api/tienda?img=' + id + (thumb ? '&s=t' : '');

// Versión pública (sin datos internos de inventario)
function publicProduct(p) {
  const st = {};
  Object.entries(p.stock || {}).forEach(([v, s]) => { st[v] = s.track ? { available: s.available } : null; });
  const images = p.images || [];
  const fotosVar = {};
  images.forEach((i) => { if (i.variant && !fotosVar[i.variant]) fotosVar[i.variant] = imgUrl(i.id); });
  return {
    id: p.id, categoria: p.categoria, nombre: p.nombre, name_en: p.name_en, desc: p.descr, desc_en: p.descr_en,
    precio: p.precio_cents / 100, alumna: p.alumna_cents != null ? p.alumna_cents / 100 : undefined,
    curso: p.curso, curso_en: p.curso_en, variantes: p.variantes, encargo: p.encargo,
    foto: images.length ? imgUrl(images[0].id) : p.foto,
    fotos: images.map((i) => ({ src: imgUrl(i.id), thumb: imgUrl(i.id, true), v: i.variant || undefined })),
    fotos_var: fotosVar,
    disponible: p.disponible, stock: st
  };
}

/* ---------- Alumnas ---------- */
function normEmail(e) { return String(e || '').trim().toLowerCase(); }
function normCode(c) { return String(c || '').trim().toUpperCase().replace(/\s+/g, ''); }
function otpHash(studentId, code) { return sha256('otp:' + studentId + ':' + code); }

async function studentByToken(db, token) {
  if (!token || typeof token !== 'string' || token.length > 100) return null;
  const r = await db.query(
    `SELECT s.* FROM student_tokens t JOIN students s ON s.id = t.student_id
     WHERE t.token_hash = $1 AND t.expires_at > now() AND s.activo`, [sha256(token)]);
  return r.rows[0] || null;
}

// Paso 1: correo + código personal → se envía un código de 6 dígitos al correo registrado
async function startStudentVerification(db, email, code) {
  const r = await db.query('SELECT * FROM students WHERE email = $1 AND code = $2 AND activo', [normEmail(email), normCode(code)]);
  const s = r.rows[0];
  if (!s) return null;
  const otp = String(crypto.randomInt(0, 1000000)).padStart(6, '0');
  await db.query('UPDATE student_otps SET used = true WHERE student_id = $1 AND NOT used', [s.id]);
  await db.query(`INSERT INTO student_otps (student_id, code_hash, expires_at) VALUES ($1, $2, now() + interval '10 minutes')`, [s.id, otpHash(s.id, otp)]);
  return { student: s, otp };
}

// Paso 2: código de 6 dígitos → token del beneficio (12 horas)
async function finishStudentVerification(db, email, otp) {
  const r = await db.query(
    `SELECT o.*, s.nombre, s.descuento_pct, s.precios_kits FROM student_otps o JOIN students s ON s.id = o.student_id
     WHERE s.email = $1 AND s.activo AND NOT o.used AND o.expires_at > now() ORDER BY o.id DESC LIMIT 1`, [normEmail(email)]);
  const o = r.rows[0];
  if (!o) return null;
  if (o.attempts >= 5) { await db.query('UPDATE student_otps SET used = true WHERE id = $1', [o.id]); return null; }
  await db.query('UPDATE student_otps SET attempts = attempts + 1 WHERE id = $1', [o.id]);
  const a = Buffer.from(otpHash(o.student_id, String(otp || '').trim()));
  const b = Buffer.from(o.code_hash);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  await db.query('UPDATE student_otps SET used = true WHERE id = $1', [o.id]);
  const token = randomToken(32);
  await db.query(`INSERT INTO student_tokens (token_hash, student_id, expires_at) VALUES ($1, $2, now() + interval '12 hours')`, [sha256(token), o.student_id]);
  return { token, nombre: o.nombre, descuento_pct: o.descuento_pct, precios_kits: o.precios_kits };
}

/* ---------- Precios ---------- */
// Calcula el precio final de cada línea. Lo usan el carrito (cotización) y el pago, así siempre coinciden.
// opts.online = true: excluye productos por encargo (se confirman por WhatsApp).
function quote(catalog, items, student, settings, opts) {
  opts = opts || {};
  if (!Array.isArray(items) || !items.length || items.length > MAX_LINES) return { error: 'items' };
  const byId = {};
  catalog.forEach((p) => { byId[p.id] = p; });
  const seen = {};
  const lines = [];
  let subtotal = 0, regularTotal = 0;
  for (const it of items) {
    const p = it && byId[it.id];
    const qty = it && Number(it.qty);
    const v = it && it.v ? String(it.v) : '';
    if (!p || !p.activo || !Number.isInteger(qty) || qty < 1 || qty > MAX_QTY) return { error: 'item', id: it && it.id };
    if (!p.disponible) return { error: 'sold_out', id: p.id };
    if (p.categoria === 'regalos' && settings.mostrar_navidad === false) return { error: 'sold_out', id: p.id };
    if (opts.online && p.encargo) return { error: 'special_order', id: p.id };
    const vars = p.variantes || [];
    if (vars.length ? vars.indexOf(v) < 0 : v) return { error: 'variant', id: p.id };
    const key = p.id + '|' + v;
    if (seen[key]) return { error: 'item', id: p.id };
    seen[key] = true;
    const st = p.stock && p.stock[v];
    if (st && st.track && st.available < qty) return { error: 'out_of_stock', id: p.id, v, available: st.available };

    const regular = p.precio_cents;
    let unit = regular, rule = null;
    if (student) {
      if (p.alumna_cents != null && student.precios_kits) { unit = Math.min(regular, p.alumna_cents); rule = 'alumna_kit'; }
      else if (p.categoria !== 'kits' && student.descuento_pct > 0) {
        unit = regular - Math.round(regular * student.descuento_pct / 100); rule = 'alumna_' + student.descuento_pct;
      }
    }
    subtotal += unit * qty;
    regularTotal += regular * qty;
    const vc = p.stock && p.stock[v] && p.stock[v].costo;
    lines.push({ id: p.id, v, qty, regular_cents: regular, unit_cents: unit, rule, nombre: p.nombre, name_en: p.name_en, encargo: p.encargo, alumna_cents: p.alumna_cents,
      costo_cents: vc != null ? vc : (p.costo_cents != null ? p.costo_cents : null) });
  }
  return { lines, subtotal_cents: subtotal, discount_cents: regularTotal - subtotal, regular_cents: regularTotal };
}

function deliveryCheck(settings, q, modo, zip) {
  const E = settings.entrega || {};
  if (modo !== 'entrega') return { delivery_cents: 0 };
  if (q.subtotal_cents < (E.minimo_cents || 5000)) return { error: 'delivery_minimum' };
  if ((E.zips || []).indexOf(String(zip || '').trim()) < 0) return { error: 'delivery_zip' };
  return { delivery_cents: E.costo_cents || 0 };
}

/* ---------- Inventario ---------- */
// Aparta existencias de los productos con control de stock. Debe correr dentro de una transacción.
async function reserve(q, orderId, lines, actor) {
  let any = false;
  for (const l of lines) {
    const r = await q(
      `UPDATE inventory SET reserved = reserved + $3, updated_at = now()
       WHERE product_id = $1 AND variant = $2 AND track AND stock - reserved >= $3 RETURNING product_id`,
      [l.id, l.v, l.qty]);
    if (r.rows.length) { any = true; continue; }
    const t = await q('SELECT track FROM inventory WHERE product_id = $1 AND variant = $2', [l.id, l.v]);
    if (t.rows[0] && t.rows[0].track) { const e = new Error('out_of_stock'); e.code = 'out_of_stock'; e.id = l.id; throw e; }
  }
  return any;
}

async function orderLines(q, orderId) {
  return (await q('SELECT product_id AS id, variant AS v, qty FROM order_items WHERE order_id = $1', [orderId])).rows;
}

// Libera lo apartado (sesión vencida, cancelada o pago rechazado). Solo una vez por pedido.
async function release(q, orderId, newStatus) {
  const cur = await q('SELECT inventory_state, status FROM orders WHERE id = $1 FOR UPDATE', [orderId]);
  const o = cur.rows[0];
  if (!o || ['pending_payment', 'processing_payment'].indexOf(o.status) < 0) return false; // ya pagado o ya cerrado
  await q(`UPDATE orders SET status = $2, inventory_state = CASE WHEN inventory_state = 'reserved' THEN 'released' ELSE inventory_state END, updated_at = now() WHERE id = $1`, [orderId, newStatus]);
  if (o.inventory_state !== 'reserved') return false;
  for (const l of await orderLines(q, orderId)) {
    await q('UPDATE inventory SET reserved = GREATEST(0, reserved - $3), updated_at = now() WHERE product_id = $1 AND variant = $2 AND track', [l.id, l.v, l.qty]);
  }
  return true;
}

// Descuenta definitivamente al confirmarse el pago. Solo una vez por pedido.
async function commitInventory(q, orderId, actor) {
  // Bloquea la fila del pedido: dos avisos simultáneos de Stripe no pueden descontar dos veces
  const cur = await q('SELECT inventory_state FROM orders WHERE id = $1 FOR UPDATE', [orderId]);
  const prev = cur.rows[0] && cur.rows[0].inventory_state;
  if (!prev || prev === 'committed') return { already: true };
  await q(`UPDATE orders SET inventory_state = 'committed', updated_at = now() WHERE id = $1`, [orderId]);
  let short = false;
  for (const l of await orderLines(q, orderId)) {
    const inv = (await q('SELECT track, stock FROM inventory WHERE product_id = $1 AND variant = $2', [l.id, l.v])).rows[0];
    if (!inv || !inv.track) continue;
    if (prev === 'reserved') {
      await q('UPDATE inventory SET stock = stock - $3, reserved = GREATEST(0, reserved - $3), updated_at = now() WHERE product_id = $1 AND variant = $2', [l.id, l.v, l.qty]);
    } else {
      await q('UPDATE inventory SET stock = stock - $3, updated_at = now() WHERE product_id = $1 AND variant = $2', [l.id, l.v, l.qty]);
    }
    if (inv.stock - l.qty < 0) short = true;
    await q('INSERT INTO inventory_moves (product_id, variant, delta, reason, order_id, actor) VALUES ($1,$2,$3,$4,$5,$6)', [l.id, l.v, -l.qty, 'venta', orderId, actor || 'stripe']);
  }
  return { short };
}

function orderNumber(id) { return 'IL-' + (1000 + Number(id)); }

module.exports = {
  imgUrl, getSettings, getCatalog, publicProduct, quote, deliveryCheck,
  studentByToken, startStudentVerification, finishStudentVerification, normEmail, normCode,
  reserve, release, commitInventory, orderNumber, MAX_QTY
};
