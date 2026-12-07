// Carga inicial: si la base está vacía, copia el catálogo de /tienda/productos.js,
// los precios oficiales de los cursos y los ajustes por defecto.
'use strict';
const TIENDA = require('../../tienda/productos.js');

// Precios oficiales confirmados (páginas de cursos). Depósito $200 confirmado para todos.
const COURSES = [
  { id: 'acrilico-basico', nombre: 'Acrílico Básico', name_en: 'Basic Acrylic', precio: 850, deposito: 200, url: '/acrilico-basico/', orden: 1 },
  { id: 'manicura-rusa-pro', nombre: 'Manicura Rusa Pro', name_en: 'Russian Manicure Pro', precio: 1100, deposito: 200, url: '/manicura-rusa-pro/', orden: 2 },
  { id: 'pedicura-en-seco', nombre: 'Pedicura en Seco', name_en: 'Dry Pedicure', precio: 1250, deposito: 200, url: '/cursos/', orden: 3 },
  { id: 'manicura-rusa-completa', nombre: 'Manicura Rusa Completa', name_en: 'Complete Russian Manicure', precio: 1550, deposito: 200, url: '/manicura-rusa-completa/', orden: 4 }
];

const DEFAULT_SETTINGS = {
  pago_en_linea: true,
  mostrar_navidad: TIENDA.MOSTRAR_NAVIDAD !== false,
  entrega: {
    minimo_cents: (TIENDA.ENTREGA.minimo || 50) * 100,
    costo_cents: 0, // confirmado: entrega local gratis desde $50
    zips: TIENDA.ENTREGA.zips,
    zonas: TIENDA.ENTREGA.zonas,
    zonas_en: TIENDA.ENTREGA.zonas_en
  },
  tax_code_productos: TIENDA.TAX_CODE || 'txcd_99999999',
  cursos_cobrar_impuesto: false, // pendiente de confirmar con el contador
  cursos_tax_code: null,
  pagos_cursos_en_linea: true,
  politica_cursos: null, // texto aprobado de cancelación y reembolso (pendiente)
  politica_cursos_en: null,
  aviso_email: 'ilbeautyacademy.com@gmail.com',
  reserva_minutos: 30
};

async function seedIfEmpty(db) {
  for (const [k, v] of Object.entries(DEFAULT_SETTINGS)) {
    await db.query('INSERT INTO settings (key, value) VALUES ($1, $2) ON CONFLICT (key) DO NOTHING', [k, JSON.stringify(v)]);
  }
  const r = await db.query('SELECT count(*)::int AS n FROM products');
  if (!r.rows[0].n) {
    let i = 0;
    for (const p of TIENDA.PRODUCTOS) {
      await db.query(
        `INSERT INTO products (id, categoria, nombre, name_en, descr, descr_en, precio_cents, alumna_cents, curso, curso_en, variantes, encargo, foto, disponible, orden)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15) ON CONFLICT (id) DO NOTHING`,
        [p.id, p.categoria, p.nombre, p.name_en || null, p.desc || null, p.desc_en || null,
          Math.round(p.precio * 100), p.alumna ? Math.round(p.alumna * 100) : null, p.curso || null, p.curso_en || null,
          JSON.stringify(p.variantes || []), !!p.encargo, p.foto || '', p.disponible !== false, i++]);
      const vars = (p.variantes && p.variantes.length) ? p.variantes : [''];
      for (const v of vars) {
        await db.query('INSERT INTO inventory (product_id, variant) VALUES ($1,$2) ON CONFLICT DO NOTHING', [p.id, v]);
      }
    }
  }
  for (const c of COURSES) {
    await db.query(
      `INSERT INTO courses (id, nombre, name_en, precio_cents, deposito_cents, url, orden) VALUES ($1,$2,$3,$4,$5,$6,$7) ON CONFLICT (id) DO NOTHING`,
      [c.id, c.nombre, c.name_en, c.precio * 100, c.deposito * 100, c.url, c.orden]);
  }
}

module.exports = { seedIfEmpty, COURSES, DEFAULT_SETTINGS };
