// Prueba de la etapa 5 (costos, márgenes, SKU, galería, variantes) con PGlite en memoria.
// Ejecutar: node tests/stage5.test.js   (no usa Stripe ni red)
'use strict';
const assert = require('assert');
const { Readable } = require('stream');
(async () => {
  await require('./testdb').install();
  process.env.ADMIN_PASS_LORENA = 'prueba-lorena-123';
  const { db } = require('../api/_lib/db');
  const d = await db();
  const admin = require('../api/admin');
  const tienda = require('../api/tienda');
  const S = require('../api/_lib/shop');
  const { SQL } = require('../api/_lib/schema');
  const ok = (m) => console.log('  ✔', m);
  let cookie = '';
  const call = (h, method, body, url, extra) => new Promise((resolve) => {
    const req = Readable.from([]);
    req.method = method; req.url = url || '/';
    req.headers = Object.assign({ host: 'localhost:8765', 'x-forwarded-for': '10.0.0.' + Math.floor(Math.random() * 200), 'x-il-admin': '1', cookie }, extra || {});
    if (body) req.body = body;
    req.query = Object.fromEntries(new URL(req.url, 'http://x').searchParams);
    const res = { statusCode: 200, h: {}, setHeader(k, v) { this.h[k] = v; }, end(b) {
      const ct = String(this.h['Content-Type'] || '');
      resolve([this.statusCode, ct.indexOf('json') >= 0 && b ? JSON.parse(b) : b, this.h]);
    } };
    h(req, res);
  });
  const adm = (b) => call(admin, 'POST', b);

  let [c, r, h] = await adm({ action: 'login', username: 'lorena', password: 'prueba-lorena-123' });
  assert.equal(c, 200, JSON.stringify(r));
  cookie = String(h['Set-Cookie']).split(';')[0];
  ok('inicio de sesión con la única cuenta (Lorena)');

  [c, r] = await adm({ action: 'products' });
  const conVar = r.products.find((p) => p.variantes && p.variantes.length >= 2);
  const sinVar = r.products.find((p) => !p.variantes || !p.variantes.length);
  assert(conVar && sinVar, 'el catálogo existente debe tener productos con y sin variantes');
  const totalAntes = r.products.length;

  // Costo, SKU y código de barras a nivel producto
  const base = { ...sinVar, desc: sinVar.descr, desc_en: sinVar.descr_en, variantes: '' };
  [c, r] = await adm({ action: 'product_save', product: { ...base, costo: '7.50', sku: 'LN-TEST-1', barcode: '012345678905' } });
  assert.equal(c, 200, JSON.stringify(r));
  [c, r] = await adm({ action: 'product_save', product: { ...base, sku: 'mal sku!' } }); assert.equal(r.error, 'sku');
  [c, r] = await adm({ action: 'product_save', product: { ...base, barcode: '12ab' } }); assert.equal(r.error, 'barcode');
  [c, r] = await adm({ action: 'product_save', product: { ...base, costo: 'abc' } }); assert.equal(r.error, 'costo');
  ok('costo, SKU y código de barras se guardan y se validan');

  // Variantes: SKU único entre productos y dentro del mismo producto
  const v0 = conVar.variantes[0], v1 = conVar.variantes[1];
  const row = (v, o) => Object.assign({ variant: v, track: true, stock: 5, low_threshold: 2, costo: '', sku: '', barcode: '' }, o);
  [c, r] = await adm({ action: 'variants_save', id: conVar.id, variants: [row(v0, { sku: 'LN-TEST-1' }), row(v1)] });
  assert.equal(r.error, 'sku_exists'); assert.equal(r.variant, v0);
  [c, r] = await adm({ action: 'variants_save', id: conVar.id, variants: [row(v0, { sku: 'LN-A' }), row(v1, { sku: 'ln-a' })] });
  assert.equal(r.error, 'sku_exists');
  [c, r] = await adm({ action: 'variants_save', id: conVar.id, variants: [row(v0, { sku: 'LN-A', costo: '6.00', stock: 3 }), row(v1, { sku: 'LN-B', barcode: '0123456789012', stock: 0 })] });
  assert.equal(c, 200, JSON.stringify(r));
  [c, r] = await adm({ action: 'products' });
  const pv = r.products.find((p) => p.id === conVar.id);
  assert.equal(pv.stock[v0].costo, 600); assert.equal(pv.stock[v0].sku, 'LN-A'); assert.equal(pv.stock[v0].available, 3); assert.equal(pv.stock[v1].available, 0);
  const moves = (await d.query('SELECT count(*)::int n FROM inventory_moves WHERE product_id = $1', [conVar.id])).rows[0].n;
  assert(moves >= 1, 'los cambios de existencias quedan en movimientos');
  await d.query('UPDATE inventory SET reserved = 2 WHERE product_id = $1 AND variant = $2', [conVar.id, v1]);
  [c, r] = await adm({ action: 'variants_save', id: conVar.id, variants: [row(v0, { sku: 'LN-A', costo: '6.00', stock: 9 }), row(v1, { sku: 'LN-B', barcode: '0123456789012', stock: 1 })] });
  assert.equal(r.error, 'below_reserved'); assert.equal(r.variant, v1);
  assert.equal((await d.query('SELECT stock FROM inventory WHERE product_id = $1 AND variant = $2', [conVar.id, v0])).rows[0].stock, 3, 'error en una variante no guarda las demás');
  await d.query('UPDATE inventory SET reserved = 0 WHERE product_id = $1 AND variant = $2', [conVar.id, v1]);
  ok('variantes: SKU/código únicos, costo por variante, existencias y movimientos');

  // Galería
  const px = 'data:image/png;base64,' + Buffer.from('89504e470d0a1a0a' + '00'.repeat(40), 'hex').toString('base64');
  const ids = [];
  for (let i = 0; i < 3; i++) { [c, r] = await adm({ action: 'image_add', id: conVar.id, data: px, thumb: px }); assert.equal(c, 200, JSON.stringify(r)); ids.push(r.image_id); }
  [c, r] = await adm({ action: 'image_add', id: conVar.id, data: 'data:text/html;base64,PGI+' }); assert.equal(r.error, 'format');
  [c, r] = await adm({ action: 'image_order', id: conVar.id, order: [ids[2], ids[0], ids[1]] }); assert.equal(c, 200);
  [c, r] = await adm({ action: 'image_order', id: conVar.id, order: [ids[2], ids[0]] }); assert.equal(r.error, 'order');
  [c, r] = await adm({ action: 'image_variant', image_id: ids[1], variant: v1 }); assert.equal(c, 200);
  [c, r] = await adm({ action: 'image_variant', image_id: ids[1], variant: 'No existe' }); assert.equal(r.error, 'variant');
  let foto = (await d.query('SELECT foto FROM products WHERE id = $1', [conVar.id])).rows[0].foto;
  assert.equal(foto, '/api/tienda?img=' + ids[2]);
  [c, r] = await adm({ action: 'image_delete', image_id: ids[2] }); assert.equal(c, 200);
  foto = (await d.query('SELECT foto FROM products WHERE id = $1', [conVar.id])).rows[0].foto;
  assert.equal(foto, '/api/tienda?img=' + ids[0]);
  ok('galería: subir, ordenar (la primera es la principal), asignar variante, eliminar');

  // Tienda pública: fotos y nada privado
  [c, r] = await call(tienda, 'GET');
  const pub = r.productos.find((p) => p.id === conVar.id);
  assert.equal(pub.foto, '/api/tienda?img=' + ids[0]);
  assert.equal(pub.fotos.length, 2); assert.equal(pub.fotos_var[v1], '/api/tienda?img=' + ids[1]);
  const txt = JSON.stringify(r.productos);
  ['costo', 'LN-A', 'LN-B', 'LN-TEST-1', '0123456789012', '012345678905', 'barcode', 'sku'].forEach((k) => assert(txt.indexOf(k) < 0, 'la tienda no debe exponer ' + k));
  assert.equal(r.productos.length >= totalAntes - 5, true);
  ok('tienda pública: galería y foto por color, sin costo/SKU/código');

  [c, r, h] = await call(tienda, 'GET', null, '/?img=' + ids[0] + '&s=t');
  assert.equal(c, 200); assert.equal(h['Content-Type'], 'image/png'); assert(/immutable/.test(h['Cache-Control']));
  [c] = await call(tienda, 'GET', null, '/?img=999999'); assert.equal(c, 404);
  ok('fotos servidas desde Neon con caché de un año');

  // Costo en la línea del pedido (para el reporte de ganancia)
  const cat = await S.getCatalog(d);
  const q = S.quote(cat, [{ id: conVar.id, v: v0, qty: 1 }], null, {});
  assert(q.lines, JSON.stringify(q)); assert.equal(q.lines[0].costo_cents, 600);
  const q2 = S.quote(cat, [{ id: sinVar.id, qty: 1 }], null, {});
  assert.equal(q2.lines[0].costo_cents, 750);
  [c, r] = await adm({ action: 'reports', days: 30 });
  assert.equal(c, 200); assert('ganancia' in r);
  ok('el costo viaja a la línea del pedido; reporte con ganancia bruta');

  // Migración de fotos antiguas (product_photos → product_images), idempotente
  await d.query('INSERT INTO product_photos (product_id, data, mime) VALUES ($1, $2, $3) ON CONFLICT (product_id) DO UPDATE SET data = $2', [sinVar.id, Buffer.from('abc'), 'image/webp']);
  await d.query(SQL); await d.query(SQL);
  const mig = (await d.query('SELECT id FROM product_images WHERE product_id = $1', [sinVar.id])).rows;
  assert.equal(mig.length, 1);
  foto = (await d.query('SELECT foto FROM products WHERE id = $1', [sinVar.id])).rows[0].foto;
  assert.equal(foto, '/api/tienda?img=' + mig[0].id);
  assert.equal((await d.query('SELECT count(*)::int n FROM product_photos')).rows[0].n, 0);
  ok('migración de la foto anterior a la galería, sin duplicados');

  [c, r] = await adm({ action: 'products' });
  assert.equal(r.products.length, totalAntes);
  ok('catálogo existente intacto (' + totalAntes + ' productos)');

  // Importación de fotos del catálogo oficial: principal, sin duplicar, por variante
  const fs = require('fs');
  const wb = (k, t) => 'data:image/webp;base64,' + fs.readFileSync(__dirname + '/../tienda/fotos-legacy-2026/' + k + (t ? '-t' : '') + '.webp').toString('base64');
  const imp = { action: 'image_add', id: conVar.id, data: wb('smart-builder-gel-clear'), thumb: wb('smart-builder-gel-clear', 1), variant: v0, source: 'legacy2026:prueba', principal: true };
  [c, r] = await adm(imp); assert.equal(c, 200, JSON.stringify(r)); const impId = r.image_id;
  [c, r] = await adm(imp); assert.equal(r.skipped, true); assert.equal(r.image_id, impId);
  [c, r] = await adm({ ...imp, source: 'mal origen!' }); assert.equal(r.error, 'source');
  foto = (await d.query('SELECT foto FROM products WHERE id = $1', [conVar.id])).rows[0].foto;
  assert.equal(foto, '/api/tienda?img=' + impId, 'la foto importada queda como principal');
  [c, r] = await adm({ action: 'products' });
  assert.equal(r.products.find((p) => p.id === conVar.id).images.filter((i) => i.source === 'legacy2026:prueba').length, 1);
  [c, r] = await call(tienda, 'GET');
  assert(JSON.stringify(r.productos).indexOf('legacy2026') < 0, 'el origen no se publica');
  ok('importación del catálogo: queda como principal, no se duplica y el origen no se publica');

  // Foto en el correo: la de la variante comprada o una general, nunca la de otra variante
  process.env.VERCEL_BRANCH_URL = 'preview.example.com';
  const O = require('../api/_lib/orders');
  process.env.RESEND_API_KEY = 're_prueba';
  const sent = []; const rf = global.fetch;
  global.fetch = async (u, o) => { if (String(u).indexOf('resend') >= 0) { sent.push(JSON.parse(o.body)); return new Response('{"id":"x"}', { status: 200 }); } return rf(u, o); };
  const ord = (await d.query(`INSERT INTO orders (attempt_id, status, source, nombre, email, subtotal_cents, total_cents, paid_at, lang) VALUES ('ord-foto-${Date.now()}','paid','online','Prueba Foto','foto@example.com',3000,3000,now(),'es') RETURNING *`)).rows[0];
  await d.query('INSERT INTO order_items (order_id, product_id, variant, nombre, qty, regular_cents, unit_cents) VALUES ($1,$2,$3,$4,1,1500,1500),($1,$2,$5,$4,1,1500,1500)', [ord.id, conVar.id, v0, conVar.nombre, v1]);
  await O.sendOrderEmails(d, { ...ord, number: 'P-TEST' });
  global.fetch = rf;
  const html = sent.map((m) => m.html).join('');
  const lines = html.split('</tr>').filter((x) => x.indexOf(conVar.nombre) >= 0 && x.indexOf(' × ') >= 0);
  assert(lines.some((x) => x.indexOf('Opción: ' + v0 + '<') >= 0 && x.indexOf('https://preview.example.com/api/tienda?img=' + impId + '&amp;s=t') >= 0), 'la línea ' + v0 + ' lleva su foto');
  assert(lines.filter((x) => x.indexOf('Opción: ' + v1 + '<') >= 0).every((x) => x.indexOf('img=' + impId) < 0), 'la línea ' + v1 + ' no usa la foto de ' + v0);
  ok('correo de confirmación: miniatura de la variante comprada; otra variante no usa esa foto');
  console.log('Etapa 5: todo OK');
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
