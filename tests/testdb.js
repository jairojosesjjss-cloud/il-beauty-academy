// Base de datos en memoria para pruebas locales (PGlite). No se usa en Vercel.
'use strict';
const { PGlite } = require('@electric-sql/pglite');
async function install() {
  const pg = new PGlite();
  const wrap = (runner) => async (text, params) => {
    if ((!params || !params.length) && /;\s*\S/.test(text)) { await runner.exec(text); return { rows: [] }; }
    return runner.query(text, params || []);
  };
  global.__IL_TEST_DB__ = {
    query: wrap(pg),
    tx: (fn) => pg.transaction((t) => fn(wrap(t))),
    raw: pg
  };
  return global.__IL_TEST_DB__;
}
module.exports = { install };
