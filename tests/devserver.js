// Servidor local para pruebas: archivos estáticos + funciones /api con base PGlite en memoria.
'use strict';
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
(async () => {
  await require('./testdb').install();
  const { db } = require('../api/_lib/db');
  const d = await db();
  await d.query(`INSERT INTO students (email, nombre, curso, code) VALUES ('maria@example.com','María García','Manicura Rusa','IL-MARIA-2027') ON CONFLICT DO NOTHING`);
  global.__DB__ = d;
  const apis = {};
  ['tienda', 'checkout', 'stripe-webhook', 'admin', 'academia'].forEach((n) => { try { apis['/api/' + n] = require('../api/' + n); } catch (e) { if (e.code !== 'MODULE_NOT_FOUND') throw e; } });
  http.createServer((req, res) => {
    const u = new URL(req.url, 'http://x');
    if (u.pathname === '/__otp') { res.end(global.__LAST_OTP__ || ''); return; }
    if (apis[u.pathname]) { req.query = Object.fromEntries(u.searchParams); return apis[u.pathname](req, res); }
    let f = path.join(root, decodeURIComponent(u.pathname));
    if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
    if (!fs.existsSync(f)) { res.statusCode = 404; return res.end(); }
    const t = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' }[path.extname(f)] || 'application/octet-stream';
    res.setHeader('Content-Type', t); fs.createReadStream(f).pipe(res);
  }).listen(Number(process.env.PORT || 8765), () => console.log('listo'));
  const log = console.log; console.log = (...a) => { const s = a.join(' '); if (s.startsWith('OTP PRUEBA')) global.__LAST_OTP__ = s.split(' ').pop(); log(...a); };
})();
