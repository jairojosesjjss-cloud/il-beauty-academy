// Acceso al panel /admin/: usuarias/os con contraseña propia y sesiones seguras.
//
// Primer acceso: en Vercel (solo Preview por ahora) se crean dos variables temporales
//   ADMIN_PASS_LORENA   contraseña inicial de Lorena (usuario: lorena)
//   ADMIN_PASS_JAIRO    opcional: contraseña inicial de Jairo (usuario: jairo); sin ella esa cuenta no existe
// Al entrar por primera vez se guarda solo un hash (scrypt) en la base. Luego cada quien
// cambia su contraseña en el panel y las variables se pueden borrar.
'use strict';
const crypto = require('crypto');
const { sha256, randomToken } = require('./http');

const USERS = [{ username: 'lorena', nombre: 'Lorena', env: 'ADMIN_PASS_LORENA' }, { username: 'jairo', nombre: 'Jairo', env: 'ADMIN_PASS_JAIRO' }];
const COOKIE = 'il_admin';
const HOURS = 12;

function hashPassword(pw) {
  const salt = crypto.randomBytes(16);
  const key = crypto.scryptSync(String(pw), salt, 64, { N: 16384, r: 8, p: 1 });
  return 'scrypt$' + salt.toString('base64') + '$' + key.toString('base64');
}
function checkPassword(pw, stored) {
  const parts = String(stored || '').split('$');
  if (parts[0] !== 'scrypt' || parts.length !== 3) return false;
  const key = crypto.scryptSync(String(pw), Buffer.from(parts[1], 'base64'), 64, { N: 16384, r: 8, p: 1 });
  const want = Buffer.from(parts[2], 'base64');
  return key.length === want.length && crypto.timingSafeEqual(key, want);
}
function safeEq(a, b) { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); }

async function ensureUsers(db) {
  // Solo se crea la cuenta cuya contraseña inicial existe en Vercel (la de Jairo es opcional)
  for (const u of USERS) {
    if (!process.env[u.env]) continue;
    await db.query('INSERT INTO admin_users (username, nombre) VALUES ($1,$2) ON CONFLICT (username) DO NOTHING', [u.username, u.nombre]);
  }
}

async function login(db, username, password) {
  await ensureUsers(db);
  const u = (await db.query('SELECT * FROM admin_users WHERE username = $1 AND activo', [String(username || '').trim().toLowerCase()])).rows[0];
  if (!u || !password) return null;
  if (u.pass_hash) { if (!checkPassword(password, u.pass_hash)) return null; }
  else {
    const def = USERS.find((x) => x.username === u.username);
    const initial = def && process.env[def.env];
    if (!initial || initial.length < 10 || !safeEq(password, initial)) return null;
    await db.query('UPDATE admin_users SET pass_hash = $2 WHERE id = $1', [u.id, hashPassword(password)]);
  }
  const token = randomToken(32);
  await db.query(`INSERT INTO admin_sessions (token_hash, user_id, expires_at) VALUES ($1,$2, now() + make_interval(hours => $3))`, [sha256(token), u.id, HOURS]);
  await db.query(`DELETE FROM admin_sessions WHERE expires_at < now()`);
  return { token, user: { id: u.id, username: u.username, nombre: u.nombre } };
}

function cookieToken(req) {
  const m = String(req.headers.cookie || '').match(new RegExp('(?:^|;\\s*)' + COOKIE + '=([^;]+)'));
  return m ? decodeURIComponent(m[1]) : null;
}
function sessionCookie(token, req) {
  const secure = !/^(localhost|127\.0\.0\.1)/.test(String(req.headers.host || ''));
  return `${COOKIE}=${encodeURIComponent(token)}; Path=/api/admin; HttpOnly; SameSite=Strict; Max-Age=${HOURS * 3600}${secure ? '; Secure' : ''}`;
}
function clearCookie() { return `${COOKIE}=; Path=/api/admin; HttpOnly; SameSite=Strict; Max-Age=0`; }

async function currentUser(db, req) {
  const t = cookieToken(req);
  if (!t) return null;
  const r = await db.query(
    `SELECT u.id, u.username, u.nombre FROM admin_sessions s JOIN admin_users u ON u.id = s.user_id
     WHERE s.token_hash = $1 AND s.expires_at > now() AND u.activo`, [sha256(t)]);
  return r.rows[0] || null;
}

async function logout(db, req) { const t = cookieToken(req); if (t) await db.query('DELETE FROM admin_sessions WHERE token_hash = $1', [sha256(t)]); }

async function verifyPassword(db, userId, pw) {
  const u = (await db.query('SELECT pass_hash FROM admin_users WHERE id = $1', [userId])).rows[0];
  return !!(u && u.pass_hash && checkPassword(pw, u.pass_hash));
}

async function changePassword(db, userId, current, next) {
  if (!next || String(next).length < 10) return 'weak';
  if (!(await verifyPassword(db, userId, current))) return 'wrong';
  await db.query('UPDATE admin_users SET pass_hash = $2 WHERE id = $1', [userId, hashPassword(next)]);
  await db.query('DELETE FROM admin_sessions WHERE user_id = $1', [userId]); // cierra otras sesiones
  return 'ok';
}

async function audit(db, actor, action, entity, entityId, data) {
  await db.query('INSERT INTO audit_log (actor, action, entity, entity_id, data) VALUES ($1,$2,$3,$4,$5)',
    [actor, action, entity || null, entityId != null ? String(entityId) : null, data ? JSON.stringify(data) : null]);
}

module.exports = { login, logout, currentUser, sessionCookie, clearCookie, verifyPassword, changePassword, audit, hashPassword, ensureUsers };
