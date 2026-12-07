#!/usr/bin/env node
// Facturas de Stripe para los cursos de IL Beauty Academy (depósito de $200 + saldo, o pago completo).
//
// Uso (con la clave de PRUEBA en la variable STRIPE_SECRET_KEY; nunca la escribas en el código):
//   node scripts/stripe-cursos.js setup
//       Crea (o actualiza) en Stripe los productos y precios de los cursos.
//   node scripts/stripe-cursos.js factura --email alumna@correo.com --nombre "Ana Pérez" \
//        --curso pro|completa|acrilico --tipo deposito|saldo|completo [--dias 7] [--enviar]
//       Crea la factura. Sin --enviar queda como BORRADOR para revisarla en Stripe → Facturas.
//
// También puedes hacer lo mismo sin código desde Stripe → Facturas → Crear factura,
// eligiendo los productos que crea "setup".
//
// Impuestos: las facturas de cursos NO calculan sales tax automáticamente.
// Confirma con tu contador si algún curso (por el kit incluido) debe llevar impuesto.
'use strict';
const Stripe = require('stripe');

const DEPOSITO = 200;
const CURSOS = {
  pro:      { nombre: 'Curso Manicura Rusa Pro', precio: 1100 },
  completa: { nombre: 'Curso Manicura Rusa Completa', precio: 1550 },
  acrilico: { nombre: 'Curso Acrílico Básico', precio: 850 }
};

function client() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) { console.error('Falta STRIPE_SECRET_KEY'); process.exit(1); }
  if (!/^(sk|rk)_test_/.test(key) && process.env.STRIPE_ALLOW_LIVE !== '1') {
    console.error('Fase de prueba: usa una clave de prueba (sk_test_ o rk_test_).'); process.exit(1);
  }
  return new Stripe(key, { httpClient: Stripe.createFetchHttpClient() });
}

function args() {
  const a = {}; const v = process.argv.slice(3);
  for (let i = 0; i < v.length; i++) {
    if (!v[i].startsWith('--')) continue;
    const k = v[i].slice(2);
    if (v[i + 1] && !v[i + 1].startsWith('--')) { a[k] = v[i + 1]; i++; } else a[k] = true;
  }
  return a;
}

// Busca el precio por lookup_key; si no existe o cambió el monto, crea uno nuevo
async function ensurePrice(stripe, lookup, name, dollars) {
  const found = await stripe.prices.list({ lookup_keys: [lookup], active: true, limit: 1 });
  const cents = Math.round(dollars * 100);
  if (found.data[0] && found.data[0].unit_amount === cents) return found.data[0];
  return stripe.prices.create({
    currency: 'usd',
    unit_amount: cents,
    lookup_key: lookup,
    transfer_lookup_key: true,
    product_data: { name, metadata: { origen: 'cursos' } }
  });
}

async function setup(stripe) {
  for (const [id, c] of Object.entries(CURSOS)) {
    const full = await ensurePrice(stripe, 'curso_' + id + '_completo', c.nombre, c.precio);
    const dep = await ensurePrice(stripe, 'curso_' + id + '_deposito', c.nombre + ' — Depósito para apartar lugar', DEPOSITO);
    const bal = await ensurePrice(stripe, 'curso_' + id + '_saldo', c.nombre + ' — Saldo', c.precio - DEPOSITO);
    console.log(id.padEnd(9), 'completo', full.id, '| depósito', dep.id, '| saldo', bal.id);
  }
}

async function factura(stripe, a) {
  const c = CURSOS[a.curso];
  const tipos = ['deposito', 'saldo', 'completo'];
  if (!c || !a.email || tipos.indexOf(a.tipo) < 0) {
    console.error('Faltan datos. Ejemplo: factura --email ana@correo.com --nombre "Ana" --curso pro --tipo deposito'); process.exit(1);
  }
  const lookup = 'curso_' + a.curso + '_' + a.tipo;
  const price = (await stripe.prices.list({ lookup_keys: [lookup], active: true, limit: 1 })).data[0];
  if (!price) { console.error('Primero ejecuta: node scripts/stripe-cursos.js setup'); process.exit(1); }

  const existing = await stripe.customers.list({ email: a.email, limit: 1 });
  const customer = existing.data[0] || await stripe.customers.create({
    email: a.email, name: a.nombre || undefined, preferred_locales: ['es'], metadata: { origen: 'cursos' }
  });

  const invoice = await stripe.invoices.create({
    customer: customer.id,
    collection_method: 'send_invoice',
    days_until_due: Number(a.dias) || 7,
    description: c.nombre + (a.tipo === 'deposito' ? ' — depósito de $' + DEPOSITO + ' para apartar tu lugar.' : a.tipo === 'saldo' ? ' — saldo, a más tardar en tu segunda clase.' : ''),
    footer: 'IL Beauty Academy · 5065 Deer Valley Rd, Suite 205, Antioch, CA 94531 · (925) 390-8288',
    metadata: { curso: a.curso, tipo: a.tipo },
    pending_invoice_items_behavior: 'exclude'
  });
  await stripe.invoiceItems.create({ customer: customer.id, invoice: invoice.id, pricing: { price: price.id } });

  if (a.enviar) {
    await stripe.invoices.finalizeInvoice(invoice.id);
    const sent = await stripe.invoices.sendInvoice(invoice.id);
    console.log('Factura enviada:', sent.id, '$' + (sent.amount_due / 100).toFixed(2), sent.hosted_invoice_url);
  } else {
    const fresh = await stripe.invoices.retrieve(invoice.id);
    console.log('Borrador creado:', fresh.id, '$' + (fresh.amount_due / 100).toFixed(2), '(revísalo en Stripe → Facturas y envíalo)');
  }
}

(async () => {
  const cmd = process.argv[2];
  const stripe = client();
  if (cmd === 'setup') return setup(stripe);
  if (cmd === 'factura') return factura(stripe, args());
  console.log('Comandos: setup | factura (lee las instrucciones al inicio de este archivo)');
})().catch((e) => { console.error(e.type || '', e.message); process.exit(1); });
