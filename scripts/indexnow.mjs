#!/usr/bin/env node
// IndexNow para www.ilbeautyacademy.com
//
// Lo ejecuta .github/workflows/indexnow.yml después de cada despliegue de
// producción exitoso en Vercel. Compara el commit desplegado con el del
// despliegue de producción anterior, detecta las URL públicas afectadas y las
// envía a IndexNow en una sola solicitud POST JSON.
//
// Uso:
//   node scripts/indexnow.mjs --mode diff --base <sha> --head <sha> [--dry-run]
//   node scripts/indexnow.mjs --mode full --head <sha> [--dry-run]
//   node scripts/indexnow.mjs --mode auto --head <sha>   (busca la base en la API de GitHub)
// Sin dependencias: Node 20+ (fetch nativo) y git.

import { execFileSync } from 'node:child_process';
import { appendFileSync, writeFileSync } from 'node:fs';

const SITE = 'https://www.ilbeautyacademy.com';
const HOST = 'www.ilbeautyacademy.com';
const KEY = 'fea33228b16743c49a8189abe3bc5924';
const KEY_FILE = `${KEY}.txt`;
const KEY_LOCATION = `${SITE}/${KEY_FILE}`;
const ENDPOINT = 'https://api.indexnow.org/indexnow';
const UA = 'IL-Beauty-Academy-IndexNow/1.0';

// Rutas que nunca se envían: funciones, administración, pagos y páginas privadas.
const PRIVATE = [/^\/api(\/|$)/, /(^|\/)admin(\/|$)/i, /checkout/i, /(^|\/)gracias(\/|$)/i,
  /(^|\/)pedido(s)?(\/|$)/i, /(^|\/)cuenta(\/|$)/i, /^\/scripts\//, /^\/\.github\//];

// Todos los productos se muestran en la misma página: cualquier cambio del
// catálogo que llegue con un despliegue se notifica como /tienda/.
const CATALOG = [/^tienda\//, /^api\/tienda\.js$/, /^api\/_lib\/(shop|seed)\.js$/];
const CATALOG_URL = `${SITE}/tienda/`;

// Cambios que no alteran el contenido de ninguna página pública (diseño,
// imágenes, configuración y código de servidor).
const IGNORE = [/\.css$/i, /\.(jpe?g|png|webp|gif|svg|ico|mp4|mov|webm|zip|pdf)$/i, /^api\//,
  /^\.github\//, /^scripts\//, /^(robots\.txt|vercel\.json|\.vercelignore|package(-lock)?\.json)$/,
  /\.md$/i, new RegExp(`^${KEY_FILE.replace('.', '\\.')}$`)];

// ---------- utilidades ----------
const args = Object.fromEntries(process.argv.slice(2).reduce((acc, a, i, arr) => {
  if (a.startsWith('--')) acc.push([a.slice(2), arr[i + 1] && !arr[i + 1].startsWith('--') ? arr[i + 1] : true]);
  return acc;
}, []));
const DRY = args['dry-run'] === true || args['dry-run'] === 'true';
const OUT = args.out || 'indexnow-result.json';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const git = (...a) => execFileSync('git', a, { encoding: 'utf8', maxBuffer: 64 << 20, stdio: ['ignore', 'pipe', 'pipe'] });
const show = (sha, path) => { try { return git('show', `${sha}:${path}`); } catch { return null; } };
const log = (...a) => console.log(...a);
const notice = (msg) => console.log(`::notice title=IndexNow::${msg.replace(/\n/g, '%0A')}`);
const warn = (msg) => console.log(`::warning title=IndexNow::${msg.replace(/\n/g, '%0A')}`);
const fail = (msg) => { console.log(`::error title=IndexNow::${msg.replace(/\n/g, '%0A')}`); };

const isPrivate = (url) => { const p = new URL(url).pathname; return PRIVATE.some((r) => r.test(p)); };
const sameHost = (url) => { try { const u = new URL(url); return u.protocol === 'https:' && u.host === HOST; } catch { return false; } };

function sitemapSet(sha) {
  const xml = show(sha, 'sitemap.xml') || '';
  return new Set([...xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map((m) => m[1]).filter(sameHost));
}

function fileToUrl(path) {
  if (path === 'index.html') return `${SITE}/`;
  const m = path.match(/^(.+)\/index\.html$/);
  if (m) return `${SITE}/${m[1]}/`;
  if (/\.html$/.test(path)) return `${SITE}/${path}`;
  return null;
}

// Páginas (del commit desplegado) que cargan un archivo compartido, p. ej. cursos-fechas.js.
function pagesUsing(sha, path) {
  let out = '';
  try { out = git('grep', '-l', '-F', '-e', `/${path}`, '-e', `"${path}`, sha, '--', '*.html'); } catch { return []; }
  return out.split('\n').filter(Boolean).map((l) => l.slice(sha.length + 1)).map(fileToUrl).filter(Boolean);
}

// ---------- base del despliegue anterior (API de GitHub) ----------
async function gh(path) {
  const r = await fetch(`https://api.github.com/repos/${process.env.GITHUB_REPOSITORY}${path}`, {
    headers: { Authorization: `Bearer ${process.env.GITHUB_TOKEN}`, Accept: 'application/vnd.github+json', 'User-Agent': UA },
  });
  if (!r.ok) throw new Error(`GitHub ${path} → HTTP ${r.status}`);
  return r.json();
}

async function resolveBase(head) {
  const env = process.env.DEPLOY_ENV;
  const depId = Number(process.env.DEPLOY_ID);
  const statusId = Number(process.env.DEPLOY_STATUS_ID);
  // Vercel publica varios estados "success" para un mismo despliegue (uno por
  // proyecto conectado). Solo el primero dispara el envío, para no duplicar.
  if (depId && statusId) {
    const sts = await gh(`/deployments/${depId}/statuses?per_page=100`);
    const first = sts.filter((s) => s.state === 'success').sort((a, b) => a.id - b.id)[0];
    if (first && first.id !== statusId) return { skip: `estado duplicado del despliegue ${depId} (ya se procesó el estado ${first.id})` };
  }
  const deps = await gh(`/deployments?environment=${encodeURIComponent(env)}&per_page=50`);
  for (const d of deps.sort((a, b) => b.id - a.id)) {
    if (d.id >= depId) continue;
    const sts = await gh(`/deployments/${d.id}/statuses?per_page=100`);
    if (sts.some((s) => s.state === 'success')) {
      if (d.sha === head) return { skip: `el commit ${head.slice(0, 7)} ya se había desplegado (redeploy)` };
      try { git('cat-file', '-e', `${d.sha}^{commit}`); } catch { continue; }
      return { base: d.sha };
    }
  }
  return { base: null };
}

// ---------- comprobación en vivo ----------
async function liveCheck(url) {
  const r = await fetch(url, { redirect: 'manual', headers: { 'User-Agent': UA } });
  const xr = r.headers.get('x-robots-tag') || '';
  let body = '';
  if (r.status === 200) body = await r.text();
  const metaNoindex = /<meta[^>]+name=["']robots["'][^>]+noindex/i.test(body);
  const canon = (body.match(/<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']+)/i) || [])[1];
  return { status: r.status, noindex: /noindex/i.test(xr) || metaNoindex, canonical: canon || null };
}

async function verifyUpdated(urls) {
  const ok = []; const skipped = [];
  for (const url of urls) {
    let res;
    for (let i = 0; i < 4; i++) { // el dominio puede tardar unos segundos en apuntar al nuevo despliegue
      try { res = await liveCheck(url); } catch (e) { res = { status: 0, error: String(e) }; }
      if (res.status === 200) break;
      await sleep(15000);
    }
    if (res.status === 200 && !res.noindex && (!res.canonical || res.canonical === url)) ok.push(url);
    else skipped.push({ url, ...res });
  }
  return { ok, skipped };
}

// ---------- envío ----------
async function submit(urlList) {
  const payload = { host: HOST, key: KEY, keyLocation: KEY_LOCATION, urlList };
  let last;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const r = await fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json; charset=utf-8', 'User-Agent': UA },
        body: JSON.stringify(payload),
      });
      const text = (await r.text()).slice(0, 2000);
      last = { attempt, status: r.status, body: text };
      log(`IndexNow intento ${attempt}: HTTP ${r.status} ${text}`);
      if (r.status === 200 || r.status === 202) return { ok: true, ...last };
      if (r.status !== 429 && r.status < 500) return { ok: false, ...last }; // 400/403/422: error de datos, no reintentar
    } catch (e) {
      last = { attempt, status: 0, body: String(e) };
      log(`IndexNow intento ${attempt}: error de red ${e}`);
    }
    await sleep(30000 * attempt);
  }
  return { ok: false, ...last };
}

const MEANING = {
  200: 'OK: URL recibidas', 202: 'Aceptado: clave pendiente de validar', 400: 'Formato inválido',
  403: 'Clave no válida o archivo de clave no encontrado', 422: 'URL no pertenecen al host o la clave no coincide',
  429: 'Demasiadas solicitudes',
};

// ---------- principal ----------
async function main() {
  const head = args.head || git('rev-parse', 'HEAD').trim();
  let mode = args.mode || 'auto';
  let base = args.base && args.base !== true ? args.base : null;
  const result = { head, mode, base: null, dryRun: DRY, updated: [], removed: [], skipped: [], response: null, reason: null };
  const finish = (code) => {
    writeFileSync(OUT, JSON.stringify(result, null, 2));
    if (process.env.GITHUB_STEP_SUMMARY) {
      const lines = [`## IndexNow`, `- Commit: \`${head.slice(0, 7)}\` · modo: **${result.mode}**${result.base ? ` · base: \`${result.base.slice(0, 7)}\`` : ''}${DRY ? ' · prueba (sin envío)' : ''}`];
      if (result.reason) lines.push(`- ${result.reason}`);
      if (result.response) lines.push(`- Respuesta: **HTTP ${result.response.status}** ${MEANING[result.response.status] || ''}`);
      for (const u of [...result.updated, ...result.removed]) lines.push(`  - ${u}`);
      for (const s of result.skipped) lines.push(`- Omitida: ${s.url} (HTTP ${s.status}${s.noindex ? ', noindex' : ''}${s.canonical && s.canonical !== s.url ? `, canonical ${s.canonical}` : ''})`);
      appendFileSync(process.env.GITHUB_STEP_SUMMARY, lines.join('\n') + '\n');
    }
    process.exit(code);
  };

  if (mode === 'auto') {
    const r = await resolveBase(head);
    if (r.skip) { result.reason = `Sin envío: ${r.skip}.`; notice(result.reason); return finish(0); }
    base = r.base; mode = base ? 'diff' : 'full';
  }
  result.mode = mode; result.base = base;

  const now = sitemapSet(head);
  let updated = new Set(); let removed = new Set();

  if (mode === 'full') {
    updated = new Set(now);
  } else {
    if (!base) throw new Error('El modo diff necesita --base');
    const before = sitemapSet(base);
    const changes = git('diff', '--name-status', '-M', base, head).split('\n').filter(Boolean).map((l) => l.split('\t'));
    // Si este despliegue publica por primera vez el archivo de clave, se envía todo el sitemap (envío inicial).
    if (changes.some(([st, p]) => st.startsWith('A') && p === KEY_FILE) && !show(base, KEY_FILE)) {
      updated = new Set(now); result.mode = mode = 'full (envío inicial: se publicó el archivo de clave)';
    } else {
      for (const [st, a, b] of changes) {
        const entries = st.startsWith('R') ? [['D', a], ['A', b]] : [[st[0], a]];
        for (const [s, path] of entries) {
          if (s === 'D') { const u = fileToUrl(path); if (u) removed.add(u); continue; }
          if (CATALOG.some((r) => r.test(path))) { updated.add(CATALOG_URL); continue; }
          const u = fileToUrl(path);
          if (u) { updated.add(u); continue; }
          if (IGNORE.some((r) => r.test(path))) continue;
          for (const p of pagesUsing(head, path)) updated.add(p); // JS compartido (fechas de cursos, traducciones…)
        }
      }
      for (const u of now) if (!before.has(u)) updated.add(u);       // página nueva en el sitemap
      for (const u of before) if (!now.has(u)) removed.add(u);       // página retirada o redirigida
      for (const u of [...removed]) if (!before.has(u) || now.has(u)) removed.delete(u);
    }
  }

  // Solo URL canónicas e indexables del sitemap, del dominio público y no privadas.
  updated = [...updated].filter((u) => now.has(u) && sameHost(u) && !isPrivate(u)).sort();
  removed = [...removed].filter((u) => sameHost(u) && !isPrivate(u)).sort();

  if (!updated.length && !removed.length) {
    result.reason = 'Sin envío: el despliegue no cambió páginas públicas.'; notice(result.reason); return finish(0);
  }

  let key;
  for (let i = 0; i < 8; i++) { // el dominio público puede tardar en servir el despliegue nuevo
    key = await fetch(KEY_LOCATION, { headers: { 'User-Agent': UA } }).then(async (r) => ({ s: r.status, t: (await r.text()).trim() })).catch((e) => ({ s: 0, t: String(e) }));
    if (DRY || (key.s === 200 && key.t === KEY)) break;
    await sleep(15000);
  }
  if (!DRY && (key.s !== 200 || key.t !== KEY)) { result.reason = `El archivo de clave no responde bien (${KEY_LOCATION} → HTTP ${key.s}).`; fail(result.reason); return finish(1); }

  const v = await verifyUpdated(updated);
  result.updated = v.ok; result.skipped = v.skipped; result.removed = removed;
  for (const s of v.skipped) warn(`Omitida ${s.url}: HTTP ${s.status}${s.noindex ? ', noindex' : ''}`);
  const urlList = [...v.ok, ...removed];
  if (!urlList.length) { result.reason = 'Sin envío: ninguna URL pasó la comprobación en vivo.'; warn(result.reason); return finish(0); }

  log(`URL a enviar (${urlList.length}):\n${urlList.join('\n')}`);
  if (DRY) { result.reason = 'Prueba: no se envió nada.'; notice(`${result.reason}\n${urlList.join('\n')}`); return finish(0); }

  const resp = await submit(urlList);
  result.response = resp;
  const summary = `HTTP ${resp.status} (${MEANING[resp.status] || 'sin descripción'}) · ${urlList.length} URL\n${urlList.join('\n')}`;
  if (resp.ok) { notice(summary); return finish(0); }
  result.reason = `IndexNow devolvió un error. ${resp.body || ''}`; fail(summary); return finish(1);
}

main().catch((e) => { fail(`Error inesperado: ${e.message}`); process.exit(1); });
