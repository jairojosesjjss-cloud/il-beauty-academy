// Conexión a la base de datos (Neon PostgreSQL).
//   DATABASE_URL  la crea Vercel al conectar Neon (Storage). En Preview debe ser la base de PRUEBA.
// Si la base no responde, la tienda sigue mostrando el catálogo pero se desactivan los pagos.
'use strict';
const SCHEMA = require('./schema');

let pool = null;
let ready = null;

function adapter() {
  // Pruebas locales: se inyecta una base en memoria (PGlite)
  if (global.__IL_TEST_DB__) return global.__IL_TEST_DB__;
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL || '';
  if (!url) return null;
  if (!pool) {
    const { Pool, neonConfig } = require('@neondatabase/serverless');
    if (typeof WebSocket !== 'undefined') neonConfig.webSocketConstructor = WebSocket;
    pool = new Pool({ connectionString: url, max: 3 });
    pool.on('error', (e) => console.error('db pool', e && e.message));
  }
  return {
    query: (text, params) => pool.query(text, params),
    tx: async (fn) => {
      const c = await pool.connect();
      try {
        await c.query('BEGIN');
        const out = await fn((t, p) => c.query(t, p));
        await c.query('COMMIT');
        return out;
      } catch (e) {
        try { await c.query('ROLLBACK'); } catch (x) { /* ignorar */ }
        throw e;
      } finally { c.release(); }
    }
  };
}

function configured() { return !!(global.__IL_TEST_DB__ || process.env.DATABASE_URL || process.env.POSTGRES_URL); }

// Devuelve la base lista (con tablas creadas). Lanza error si no hay base o no responde.
async function db() {
  const a = adapter();
  if (!a) { const e = new Error('db_not_configured'); e.code = 'db_not_configured'; throw e; }
  if (!ready) {
    ready = (async () => {
      await a.query(SCHEMA.SQL);
      await require('./seed').seedIfEmpty(a);
    })().catch((e) => { ready = null; throw e; });
  }
  await ready;
  return a;
}

function resetForTests() { ready = null; }

module.exports = { db, configured, resetForTests };
