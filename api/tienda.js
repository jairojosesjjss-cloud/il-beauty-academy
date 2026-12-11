// /api/tienda — catálogo, cotización del carrito y verificación de alumnas
//   GET  /api/tienda                         → { ok, pagos, productos, entrega }  (si la base falla: { ok:false, pagos:false })
//   POST /api/tienda { action:'quote', items, student_token }           → cotización (misma que usa el pago)
//   POST /api/tienda { action:'student_start', email, code, lang }      → envía código de 6 dígitos al correo registrado
//   POST /api/tienda { action:'student_verify', email, otp }            → { token, nombre, descuento_pct }
'use strict';
const { db } = require('./_lib/db');
const H = require('./_lib/http');
const S = require('./_lib/shop');
const M = require('./_lib/mail');

module.exports = async (req, res) => {
  let d;
  try { d = await db(); } catch (e) {
    if (e.code !== 'db_not_configured') console.error('tienda db', e && e.message);
    // Sin base: se muestra el catálogo estático y se desactivan los pagos
    return H.send(res, 200, { ok: false, pagos: false, reason: e.code === 'db_not_configured' ? 'not_configured' : 'db_error' });
  }

  try {
    if (req.method === 'GET' && H.query(req).img) {
      // Fotos de la galería: la URL de cada foto nunca cambia (al reemplazarla se crea otra id), por eso se guardan en caché un año
      const id = Number(H.query(req).img);
      if (!Number.isInteger(id) || id <= 0) { res.statusCode = 404; return res.end(); }
      const thumb = H.query(req).s === 't';
      const ph = (await d.query(`SELECT ${thumb ? 'COALESCE(thumb, data)' : 'data'} AS data, mime FROM product_images WHERE id = $1`, [id])).rows[0];
      if (!ph) { res.statusCode = 404; return res.end(); }
      res.setHeader('Content-Type', ph.mime);
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      return res.end(Buffer.from(ph.data));
    }
    if (req.method === 'GET') {
      const [settings, catalog] = await Promise.all([S.getSettings(d), S.getCatalog(d)]);
      const E = settings.entrega || {};
      return H.send(res, 200, {
        ok: true,
        pagos: settings.pago_en_linea !== false && H.stripeKeyAllowed(),
        mostrar_navidad: settings.mostrar_navidad !== false,
        entrega: { minimo: (E.minimo_cents || 5000) / 100, costo: (E.costo_cents || 0) / 100, zips: E.zips || [], zonas: E.zonas, zonas_en: E.zonas_en },
        productos: catalog.map(S.publicProduct)
      });
    }
    if (req.method !== 'POST') return H.send(res, 405, { error: 'method' });
    const b = await H.readBody(req);
    if (!b) return H.send(res, 400, { error: 'body' });

    if (b.action === 'quote') {
      const [settings, catalog, student] = await Promise.all([S.getSettings(d), S.getCatalog(d), S.studentByToken(d, b.student_token)]);
      const q = S.quote(catalog, b.items, student, settings, { online: !!b.online });
      return H.send(res, q.error ? 400 : 200, { ...q, student: student ? { nombre: student.nombre, descuento_pct: student.descuento_pct } : null, student_expired: !!(b.student_token && !student) });
    }

    if (b.action === 'student_start') {
      const ip = H.clientIp(req);
      if (!(await H.rateLimit(d, 'stu-ip:' + ip, 10, 900)) || !(await H.rateLimit(d, 'stu-em:' + S.normEmail(b.email), 5, 900))) {
        return H.send(res, 429, { error: 'too_many' });
      }
      const r = await S.startStudentVerification(d, b.email, b.code);
      if (r) {
        const st = await M.sendDirect(r.student.email, M.T.student_otp({ nombre: r.student.nombre, otp: r.otp, lang: b.lang }));
        if (st !== 'sent') {
          // Solo en pruebas (clave de Stripe de prueba + OTP_DEBUG_LOG=1) se escribe el código en los registros
          if (H.isTestKey() && process.env.OTP_DEBUG_LOG === '1') console.log('OTP PRUEBA', r.student.email, r.otp);
          else return H.send(res, 503, { error: 'email_unavailable' });
        }
      }
      // Misma respuesta si los datos no coinciden (no revela qué correos son de alumnas)
      return H.send(res, 200, { sent: true });
    }

    if (b.action === 'student_verify') {
      if (!(await H.rateLimit(d, 'stv-ip:' + H.clientIp(req), 20, 900))) return H.send(res, 429, { error: 'too_many' });
      const r = await S.finishStudentVerification(d, b.email, b.otp);
      if (!r) return H.send(res, 400, { error: 'invalid_code' });
      return H.send(res, 200, r);
    }

    return H.send(res, 400, { error: 'action' });
  } catch (e) {
    console.error('tienda', e && e.message);
    return H.send(res, 500, { error: 'server' });
  }
};
