/* Tienda IL Beauty: pinta la lista de /tienda/inventario.js. Lista de pedido guardada en el navegador;
   el pedido se envía por WhatsApp o texto (sin pago en línea). */
(function () {
  'use strict';
  var T = window.IL_TIENDA;
  if (!T) return;
  var $ = function (s) { return document.querySelector(s); };
  function en() { return document.documentElement.lang === 'en'; }
  function L(es, e) { return en() ? e : es; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function usd(n) { return '$' + Number(n).toFixed(2); }
  function nom(p) { return en() && p.nombre_en ? p.nombre_en : p.nombre; }
  function desc(p) { return en() && p.descripcion_en ? p.descripcion_en : p.descripcion; }
  function wa(text) { return 'https://wa.me/' + T.whatsapp + '?text=' + encodeURIComponent(text); }

  // Opciones (tonos con color o aromas): selección guardada por producto
  var SEL = {};
  function opc(p) {
    if (p.tonos && p.tonos.length) return { lista: p.tonos, color: true, uno: L('tono', 'shade'), varios: L('tonos', 'shades'), titulo: L('Tono', 'Shade') };
    if (p.aromas && p.aromas.length) return { lista: p.aromas, color: false, uno: L('aroma', 'scent'), varios: L('aromas', 'scents'), titulo: L('Aroma', 'Scent') };
    return null;
  }
  function onom(o) { return en() && o.nombre_en ? o.nombre_en : o.nombre; }
  function msgProducto(p) {
    var o = opc(p), pr = ' (' + usd(p.precio) + ')';
    if (o) {
      var t = SEL[p.id] != null ? o.lista[SEL[p.id]] : null;
      if (t) return L('Hola Lorena 👋 Quiero pedir: ' + p.nombre + ' – ' + o.uno + ' ' + t.nombre + pr + '. ¿Lo tienes disponible?',
        'Hi Lorena 👋 I\'d like to order: ' + nom(p) + ' – ' + o.uno + ' ' + onom(t) + pr + '. Do you have it available?');
      return L('Hola Lorena 👋 Quiero pedir: ' + p.nombre + pr + '. ¿Qué ' + o.varios + ' tienes disponibles?',
        'Hi Lorena 👋 I\'d like to order: ' + nom(p) + pr + '. Which ' + o.varios + ' do you have available?');
    }
    return L('Hola Lorena 👋 Quiero pedir: ' + p.nombre + pr + '. ¿Lo tienes disponible?',
      'Hi Lorena 👋 I\'d like to order: ' + nom(p) + pr + '. Do you have it available?');
  }
  function msgKit(p) {
    if (p.mensaje) return L(p.mensaje, p.mensaje_en || p.mensaje);
    return L('Hola Lorena 👋 Quiero el ' + p.nombre + '. ¿Soy alumna IL Beauty? (Sí/No): ',
      'Hi Lorena 👋 I\'d like the ' + nom(p) + '. Am I an IL Beauty student? (Yes/No): ');
  }

  var ICON = {
    kit: '<path d="M5 9h14l-1 11H6L5 9z"/><path d="M9 9V7a3 3 0 0 1 6 0v2"/>',
    botella: '<path d="M10 3h4v3h-4z"/><path d="M9 6h6l1 3v11a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V9l1-3z"/><path d="M8 13h8"/>',
    polvo: '<rect x="6" y="9" width="12" height="11" rx="2"/><path d="M7 9V6h10v3"/><path d="M9 14h6"/>',
    pincel: '<path d="M14 4l6 6-7 7-6-6 7-7z"/><path d="M7 11l-3 3 3 3 3-3"/><path d="M4 20l3-3"/>',
    tips: '<path d="M8 21V10a4 4 0 0 1 8 0v11"/><path d="M8 16h8"/>',
    lima: '<rect x="9" y="2.5" width="6" height="19" rx="3" transform="rotate(30 12 12)"/>',
    frasco: '<rect x="6" y="11" width="12" height="9" rx="2"/><rect x="7" y="6" width="10" height="5" rx="1"/>',
    broca: '<path d="M10 2h4v6h-4z"/><path d="M10 8h4l-.5 3 .5 3-.5 3-1.5 5-1.5-5-.5-3 .5-3z"/>',
    gotero: '<path d="M12 3s5 6 5 10a5 5 0 0 1-10 0c0-4 5-10 5-10z"/>',
    herramienta: '<path d="M7 21l6-12"/><path d="M17 21l-6-12"/><path d="M11 9l1-6 1 6"/>'
  };
  /* Tono elegido con fotos propias: sus fotos + las extra (infografía). Si no, las fotos del producto. */
  function tonoSel(p) { return p.tonos && SEL[p.id] != null ? p.tonos[SEL[p.id]] : null; }
  function fotosDe(p) {
    var t = tonoSel(p);
    if (t && t.fotos && t.fotos.length) return t.fotos.concat(p.fotosExtra || []);
    return p.fotos && p.fotos.length ? p.fotos : (p.foto ? [p.foto] : []);
  }
  /* Texto alternativo: nombre del producto y, si aplica, el tono de la foto */
  function altDe(p) {
    var t = tonoSel(p), tn = t && t.fotos ? t.nombre : p.tonoFoto;
    return nom(p) + (tn ? L(' – tono ', ' – shade ') + tn : '');
  }
  function foto(p) {
    var f = fotosDe(p);
    if (f.length === 1) return '<div class="t-ph has-img"><button type="button" class="t-zoom" data-zoom="' + p.id + '" data-i="0" aria-label="' + esc(L('Ver foto en grande: ', 'View larger photo: ') + altDe(p)) + '"><img src="' + esc(f[0]) + '" alt="' + esc(altDe(p)) + '" loading="lazy" width="600" height="600"></button></div>';
    if (f.length > 1) return '<div class="t-ph has-img t-gal" data-gal="' + p.id + '"><div class="t-track">' +
      f.map(function (src, i) { return '<button type="button" class="t-slide" data-zoom="' + p.id + '" data-i="' + i + '" aria-label="' + esc(L('Ver imagen ', 'View image ') + (i + 1) + L(' de ', ' of ') + f.length + ' · ' + altDe(p)) + '"><img src="' + esc(src) + '" alt="' + esc(altDe(p) + ' · ' + (i + 1) + '/' + f.length) + '" loading="lazy"></button>'; }).join('') +
      '</div><button type="button" class="t-nav prev" data-dir="-1" aria-label="' + L('Anterior', 'Previous') + '">‹</button><button type="button" class="t-nav next" data-dir="1" aria-label="' + L('Siguiente', 'Next') + '">›</button>' +
      '<div class="t-dots" aria-hidden="true">' + f.map(function (_, i) { return '<i' + (i ? '' : ' class="on"') + '></i>'; }).join('') + '</div></div>';
    return '<div class="t-ph" aria-hidden="true"><svg viewBox="0 0 24 24">' + (ICON[p.icono] || ICON.botella) + '</svg><span>' + esc(nom(p)) + '</span><small>Legacy Nails</small></div>';
  }

  /* Galería: puntos, flechas y vista en grande */
  function galSync(g) {
    var t = g.querySelector('.t-track'), i = Math.round(t.scrollLeft / Math.max(1, t.clientWidth));
    Array.prototype.forEach.call(g.querySelectorAll('.t-dots i'), function (d, k) { d.className = k === i ? 'on' : ''; });
  }
  function bindGal() {
    Array.prototype.forEach.call(document.querySelectorAll('.t-gal .t-track'), function (t) {
      t.addEventListener('scroll', function () { galSync(t.parentNode); }, { passive: true });
    });
  }
  var lb = null;
  function openLb(id, start) {
    var p = T.productos.filter(function (x) { return x.id === id; })[0]; if (!p) return;
    var f = fotosDe(p);
    if (!lb) { lb = document.createElement('div'); lb.className = 't-lb'; lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true'); document.body.appendChild(lb); }
    lb.innerHTML = '<button type="button" class="t-lb-x" aria-label="' + L('Cerrar', 'Close') + '">×</button>' +
      '<div class="t-lb-track">' + f.map(function (src, i) { return '<div class="t-lb-s"><img src="' + esc(src) + '" alt="' + esc(altDe(p) + ' · ' + (i + 1) + '/' + f.length) + '"></div>'; }).join('') + '</div>' +
      (f.length > 1 ? '<button type="button" class="t-lb-nav prev" data-dir="-1" aria-label="' + L('Anterior', 'Previous') + '">‹</button><button type="button" class="t-lb-nav next" data-dir="1" aria-label="' + L('Siguiente', 'Next') + '">›</button><p class="t-lb-n"></p>' : '');
    lb.setAttribute('aria-label', nom(p));
    lb.hidden = false; document.body.style.overflow = 'hidden';
    var tr = lb.querySelector('.t-lb-track'), n = lb.querySelector('.t-lb-n');
    var upd = function () { if (n) n.textContent = (Math.round(tr.scrollLeft / Math.max(1, tr.clientWidth)) + 1) + ' / ' + f.length; };
    tr.addEventListener('scroll', upd, { passive: true });
    requestAnimationFrame(function () { tr.scrollLeft = start * tr.clientWidth; upd(); });
    lb.querySelector('.t-lb-x').focus();
  }
  function closeLb() { if (lb && !lb.hidden) { lb.hidden = true; document.body.style.overflow = ''; } }
  document.addEventListener('click', function (e) {
    var nav = e.target.closest('.t-nav');
    if (nav) { var t = nav.parentNode.querySelector('.t-track'); t.scrollBy({ left: Number(nav.getAttribute('data-dir')) * t.clientWidth, behavior: 'smooth' }); return; }
    var z = e.target.closest('[data-zoom]');
    if (z) { openLb(z.getAttribute('data-zoom'), Number(z.getAttribute('data-i')) || 0); return; }
    if (lb && !lb.hidden) {
      var ln = e.target.closest('.t-lb-nav');
      if (ln) { var tr = lb.querySelector('.t-lb-track'); tr.scrollBy({ left: Number(ln.getAttribute('data-dir')) * tr.clientWidth, behavior: 'smooth' }); return; }
      if (e.target.closest('.t-lb-x') || !e.target.closest('img')) closeLb();
    }
  });
  document.addEventListener('keydown', function (e) {
    if (!lb || lb.hidden) return;
    if (e.key === 'Escape') closeLb();
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { var tr = lb.querySelector('.t-lb-track'); tr.scrollBy({ left: (e.key === 'ArrowRight' ? 1 : -1) * tr.clientWidth, behavior: 'smooth' }); }
  });

  var WA_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.4.1-.7.3-.2.3-.9.9-.9 2.2s1 2.5 1.1 2.7c.1.2 1.9 2.9 4.6 4 1.7.7 2.4.8 3.2.7.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3z"/></svg>';
  function botones(p, msg) {
    return '<div class="t-btns"><a class="t-wa" href="' + wa(msg) + '" target="_blank" rel="noopener">' +
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.4.1-.7.3-.2.3-.9.9-.9 2.2s1 2.5 1.1 2.7c.1.2 1.9 2.9 4.6 4 1.7.7 2.4.8 3.2.7.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3z"/></svg>' +
      L('Pedir por WhatsApp', 'Order on WhatsApp') + '</a>' +
      '<a class="t-sms" href="sms:' + T.sms + '">' + L('o envía un texto', 'or send a text') + '</a></div>';
  }
  function agotado(p) { return p.disponible ? '' : '<p class="t-out">' + L('Agotado – pregúntanos', 'Sold out – ask us') + '</p>'; }

  function kitCard(p) {
    return '<article class="t-kit' + (p.disponible ? '' : ' off') + '" id="' + p.id + '"><div class="t-kit-top">' + foto(p) +
      '<div class="t-kit-name">' + (p.etiqueta ? '<span class="t-tag">' + esc(L(p.etiqueta, p.etiqueta_en)) + '</span>' : '') +
      '<h3>' + esc(nom(p)) + '</h3></div></div><div class="t-body"><p class="t-desc">' + esc(desc(p)) + '</p>' +
      '<div class="t-prices">' +
        '<span class="t-before">' + L('Antes', 'Was') + ' <s>' + usd(p.precioAntes) + '</s></span>' +
        (p.precio ? '<span class="t-public">' + L('Público', 'Regular') + ' <b>' + usd(p.precio) + '</b></span>' : '') +
        '<span class="t-student"><small>' + L('Precio alumna IL Beauty', 'IL Beauty student price') + '</small><b>' + usd(p.precioAlumna) + '</b></span>' +
      '</div>' + agotado(p) + botones(p, msgKit(p)) + '</div></article>';
  }
  function mas(p) {
    var list = en() && p.caracteristicas_en ? p.caracteristicas_en : p.caracteristicas;
    if (!(list && list.length)) return '';
    return '<details class="t-more"><summary>' + L('Ver características', 'See features') + '</summary>' +
      '<ul>' + list.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></details>';
  }
  function opcInfo(p, o) {
    var i = SEL[p.id], t = i != null ? o.lista[i] : null;
    if (!t) return '<span class="t-op-hint">' + L('Toca un ' + o.uno + ' para verlo.', 'Tap a ' + o.uno + ' to see it.') + '</span>';
    var d = en() ? t.desc_en : t.desc;
    return '<b>' + esc(onom(t)) + '</b>' + (d ? ' — ' + esc(d) : '') +
      (t.disponible === false ? ' <span class="t-op-out">' + L('Agotado – pregúntanos', 'Sold out – ask us') + '</span>' : '');
  }
  function opciones(p) {
    var o = opc(p); if (!o) return '';
    var btns = o.lista.map(function (t, i) {
      var off = t.disponible === false, on = SEL[p.id] === i;
      var lbl = onom(t) + (o.color && (en() ? t.desc_en : t.desc) ? ', ' + (en() ? t.desc_en : t.desc) : '') + (off ? L(' (agotado)', ' (sold out)') : '');
      return o.color
        ? '<button type="button" class="t-sw' + (off ? ' x' : '') + '" data-op="' + p.id + '" data-i="' + i + '" aria-pressed="' + on + '" aria-label="' + esc(lbl) + '" title="' + esc(lbl) + '" style="--c:' + esc(t.color) + '"></button>'
        : '<button type="button" class="t-pill' + (off ? ' x' : '') + '" data-op="' + p.id + '" data-i="' + i + '" aria-pressed="' + on + '">' + esc(onom(t)) + (off ? L(' (agotado)', ' (sold out)') : '') + '</button>';
    }).join('');
    return '<div class="t-op" role="group" aria-label="' + esc(o.titulo + ' · ' + nom(p)) + '"><span class="t-op-t">' + o.titulo + '</span>' +
      '<div class="t-op-list">' + btns + '</div><p class="t-op-info" aria-live="polite">' + opcInfo(p, o) + '</p>' +
      (o.color ? '<p class="t-op-note">' + L('Los colores pueden variar según la pantalla.', 'Colors may vary depending on your screen.') + '</p>' : '') + '</div>';
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-op]'); if (!b) return;
    var id = b.getAttribute('data-op'), i = +b.getAttribute('data-i');
    var p = T.productos.filter(function (x) { return x.id === id; })[0]; if (!p) return;
    SEL[id] = SEL[id] === i ? null : i;
    var card = document.getElementById(id), o = opc(p);
    Array.prototype.forEach.call(card.querySelectorAll('[data-op]'), function (x) { x.setAttribute('aria-pressed', String(+x.getAttribute('data-i') === SEL[id])); });
    card.querySelector('.t-op-info').innerHTML = opcInfo(p, o);
    var av = card.querySelector('.t-add-msg'); if (av) av.textContent = '';
    /* Cambia la foto al tono elegido */
    if (p.tonos && p.fotosExtra) {
      var ph = card.querySelector('.t-ph'), tmp = document.createElement('div');
      tmp.innerHTML = foto(p); ph.parentNode.replaceChild(tmp.firstChild, ph);
      var tr = card.querySelector('.t-gal .t-track');
      if (tr) tr.addEventListener('scroll', function () { galSync(tr.parentNode); }, { passive: true });
    }
  });

  /* ================= LISTA DE PEDIDO (se guarda en el navegador) ================= */
  var KEY = 'il_tienda_pedido_v1', CART = [];
  function prod(id) { return T.productos.filter(function (x) { return x.id === id; })[0]; }
  function okLinea(l) {
    var p = prod(l.id); if (!p || p.activo === false || !p.disponible || p.categoria === 'kits') return false;
    var o = opc(p);
    if (o) { var t = o.lista[l.op]; return !!t && t.disponible !== false; }
    return l.op == null;
  }
  function cargar() {
    try { var a = JSON.parse(localStorage.getItem(KEY) || '[]'); if (Array.isArray(a)) CART = a.filter(function (l) { return l && okLinea(l) && l.q > 0; }).map(function (l) { return { id: l.id, op: l.op == null ? null : +l.op, q: Math.min(99, Math.max(1, Math.floor(l.q))) }; }); } catch (e) { CART = []; }
  }
  function guardar() { try { localStorage.setItem(KEY, JSON.stringify(CART)); } catch (e) {} }
  function cuenta() { return CART.reduce(function (n, l) { return n + l.q; }, 0); }
  function subtotal() { return CART.reduce(function (n, l) { return n + prod(l.id).precio * l.q; }, 0); }
  function lineaOp(l, esp) {
    var p = prod(l.id), o = opc(p); if (!o || l.op == null) return '';
    var t = o.lista[l.op];
    return esp ? (p.tonos ? 'tono ' : 'aroma ') + t.nombre : o.uno + ' ' + onom(t);
  }
  function msgPedido() {
    var es = !en();
    var lineas = CART.map(function (l) {
      var p = prod(l.id), op = lineaOp(l, es);
      return '• ' + l.q + ' x ' + (es ? p.nombre : nom(p)) + (op ? ' – ' + op : '') + ' (' + usd(p.precio * l.q) + ')';
    }).join('\n');
    return es
      ? 'Hola Lorena 👋 Quiero hacer este pedido:\n' + lineas + '\nSubtotal: ' + usd(subtotal()) + ' (sin tax)\n¿Soy alumna IL Beauty? (Sí/No):\nMi nombre:'
      : 'Hi Lorena 👋 I\'d like to place this order:\n' + lineas + '\nSubtotal: ' + usd(subtotal()) + ' (before tax)\nAm I an IL Beauty student? (Yes/No):\nMy name:';
  }
  function addBtn(p) {
    if (!p.disponible) return '<div class="t-btns"><button type="button" class="t-add" disabled>' + L('No disponible', 'Not available') + '</button></div>';
    return '<div class="t-btns"><button type="button" class="t-add" data-add="' + p.id + '">' +
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>' + L('Agregar al pedido', 'Add to order') + '</button>' +
      '<p class="t-add-msg" aria-live="polite"></p></div>';
  }
  function agregar(p, card) {
    var o = opc(p), op = o ? SEL[p.id] : null, msg = card.querySelector('.t-add-msg');
    if (o && op == null) {
      msg.className = 't-add-msg warn'; msg.textContent = L('Escoge un ' + o.uno + ' antes de agregar.', 'Choose a ' + o.uno + ' before adding.');
      var box = card.querySelector('.t-op'); if (box) { box.classList.remove('pide'); void box.offsetWidth; box.classList.add('pide'); }
      return;
    }
    if (o && o.lista[op].disponible === false) { msg.className = 't-add-msg warn'; msg.textContent = L('Ese ' + o.uno + ' está agotado.', 'That ' + o.uno + ' is sold out.'); return; }
    var l = CART.filter(function (x) { return x.id === p.id && x.op === (op == null ? null : op); })[0];
    if (l) l.q = Math.min(99, l.q + 1); else CART.push({ id: p.id, op: op == null ? null : op, q: 1 });
    guardar(); pintarPedido(true);
    msg.className = 't-add-msg ok'; msg.textContent = L('✓ Agregado a tu pedido', '✓ Added to your order');
  }
  var fab, panel, lastFocus;
  function crearPedido() {
    fab = document.createElement('button'); fab.type = 'button'; fab.className = 't-fab'; fab.setAttribute('aria-haspopup', 'dialog');
    panel = document.createElement('div'); panel.className = 't-cart'; panel.hidden = true;
    document.body.appendChild(fab); document.body.appendChild(panel); document.body.classList.add('con-pedido');
    fab.addEventListener('click', abrirPedido);
  }
  function pintarPedido(bump) {
    var n = cuenta();
    fab.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 7h12l-1 13H7L6 7z"/><path d="M9 7V5a3 3 0 0 1 6 0v2"/></svg>' +
      '<span>' + L('Mi pedido', 'My order') + ' (' + n + ')' + (n ? ' · ' + usd(subtotal()) : '') + '</span>';
    if (bump) { fab.classList.remove('bump'); void fab.offsetWidth; fab.classList.add('bump'); }
    var m = msgPedido();
    panel.innerHTML = '<div class="t-cart-bg" data-cart-x></div><div class="t-cart-in" role="dialog" aria-modal="true" aria-labelledby="t-cart-h">' +
      '<div class="t-cart-top"><h2 id="t-cart-h">' + L('Mi pedido', 'My order') + '</h2><button type="button" class="t-cart-x" data-cart-x aria-label="' + L('Cerrar', 'Close') + '">×</button></div>' +
      (n ? '<ul class="t-cart-list">' + CART.map(function (l, i) {
        var p = prod(l.id), op = lineaOp(l, false);
        return '<li><div class="t-cl-info"><b>' + esc(nom(p)) + '</b>' + (op ? '<span>' + esc(op.charAt(0).toUpperCase() + op.slice(1)) + '</span>' : '') + '<small>' + usd(p.precio) + L(' c/u', ' each') + '</small></div>' +
          '<div class="t-cl-act"><div class="t-qty"><button type="button" data-q="' + i + '" data-d="-1" aria-label="' + esc(L('Quitar uno: ', 'One less: ') + nom(p)) + '">−</button><span aria-live="polite">' + l.q + '</span><button type="button" data-q="' + i + '" data-d="1" aria-label="' + esc(L('Agregar uno: ', 'One more: ') + nom(p)) + '">+</button></div>' +
          '<b class="t-cl-tot">' + usd(p.precio * l.q) + '</b><button type="button" class="t-cl-rm" data-rm="' + i + '">' + L('Quitar', 'Remove') + '</button></div></li>';
      }).join('') + '</ul>' : '<p class="t-cart-empty">' + L('Tu pedido está vacío. Toca «Agregar al pedido» en los productos que quieras.', 'Your order is empty. Tap “Add to order” on the products you want.') + '</p>') +
      '<div class="t-cart-foot"><p class="t-cart-sub"><span>Subtotal</span><b>' + usd(subtotal()) + '</b></p>' +
      '<p class="t-cart-note">' + L('Precios sin sales tax · Alumnas IL Beauty: 10% de descuento', 'Prices before sales tax · IL Beauty students: 10% off') + '</p>' +
      (n ? '<a class="t-wa t-cart-send" href="' + wa(m) + '" target="_blank" rel="noopener">' + WA_SVG + L('Enviar pedido por WhatsApp', 'Send order on WhatsApp') + '</a>' +
        '<a class="t-sms" href="sms:' + T.sms + '?&body=' + encodeURIComponent(m) + '">' + L('o envía un texto', 'or send a text') + '</a>'
        : '<button type="button" class="t-add" data-cart-x>' + L('Ver productos', 'See products') + '</button>') +
      '</div></div>';
  }
  function abrirPedido() {
    lastFocus = document.activeElement; panel.hidden = false; document.body.style.overflow = 'hidden';
    var x = panel.querySelector('.t-cart-x'); if (x) x.focus();
  }
  function cerrarPedido() { if (panel.hidden) return; panel.hidden = true; document.body.style.overflow = ''; if (lastFocus && lastFocus.focus) lastFocus.focus(); }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('[data-add]');
    if (a) { var p = prod(a.getAttribute('data-add')); if (p && p.disponible && p.activo !== false) agregar(p, document.getElementById(p.id)); return; }
    if (!panel || panel.hidden || !panel.contains(e.target)) return;
    var q = e.target.closest('[data-q]'), rm = e.target.closest('[data-rm]');
    if (q) {
      var l = CART[+q.getAttribute('data-q')]; if (!l) return;
      l.q += +q.getAttribute('data-d'); if (l.q < 1) CART.splice(CART.indexOf(l), 1); if (l.q > 99) l.q = 99;
      guardar(); pintarPedido(); var f = panel.querySelector('[data-q="' + q.getAttribute('data-q') + '"][data-d="' + q.getAttribute('data-d') + '"]') || panel.querySelector('.t-cart-x'); f.focus(); return;
    }
    if (rm) { CART.splice(+rm.getAttribute('data-rm'), 1); guardar(); pintarPedido(); panel.querySelector('.t-cart-x').focus(); return; }
    if (e.target.closest('[data-cart-x]')) cerrarPedido();
  });
  document.addEventListener('keydown', function (e) {
    if (!panel || panel.hidden) return;
    if (e.key === 'Escape') { cerrarPedido(); return; }
    if (e.key === 'Tab') { // mantiene el foco dentro del panel
      var f = panel.querySelectorAll('button,a[href]'); if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  window.addEventListener('storage', function (e) { if (e.key === KEY) { cargar(); pintarPedido(); } });

  /* ================= BARRA DE CATEGORÍAS FIJA ================= */
  function navH() { var n = document.querySelector('nav'); return n ? n.offsetHeight : 0; }
  function ajustarBarra() {
    var c = $('#t-chips'); if (!c) return;
    c.style.top = navH() + 'px';
    // La página ya deja espacio para el menú (scroll-padding-top); aquí se suma solo lo que falta
    var pad = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    document.documentElement.style.setProperty('--t-off', Math.max(0, navH() + c.offsetHeight + 12 - pad) + 'px');
  }
  var actual = null;
  function marcarCat() {
    var c = $('#t-chips'); if (!c) return;
    var lim = navH() + c.offsetHeight + 24, id = null;
    Array.prototype.forEach.call(document.querySelectorAll('#kits:not([hidden]), .t-cat'), function (s) { if (s.getBoundingClientRect().top <= lim) id = s.id; });
    var fin = $('#t-cats'); if (fin && fin.getBoundingClientRect().bottom < lim) id = null;
    if (id === actual) return; actual = id;
    Array.prototype.forEach.call(c.querySelectorAll('a'), function (a) {
      var on = a.getAttribute('href') === '#' + id;
      a.classList.toggle('on', on); if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
      if (on && c.scrollWidth > c.clientWidth) c.scrollTo({ left: a.offsetLeft - (c.clientWidth - a.offsetWidth) / 2, behavior: 'smooth' });
    });
  }
  window.addEventListener('scroll', marcarCat, { passive: true });
  window.addEventListener('resize', function () { ajustarBarra(); actual = undefined; marcarCat(); });

  function prodCard(p) {
    return '<article class="t-item' + (p.disponible ? '' : ' off') + '" id="' + p.id + '">' + foto(p) +
      '<div class="t-body"><h3>' + esc(nom(p)) + '</h3>' + (desc(p) ? '<p class="t-desc">' + esc(desc(p)) + '</p>' : '') +
      mas(p) + opciones(p) + '<p class="t-price">' + usd(p.precio) + '</p>' + agotado(p) + addBtn(p) + '</div></article>';
  }

  function render() {
    var verKits = T.mostrarKits !== false;
    var VIS = T.productos.filter(function (p) { return p.activo !== false; }); // activo:false = archivado
    var kits = verKits ? VIS.filter(function (p) { return p.categoria === 'kits'; }) : [];
    $('#kits').hidden = !kits.length;
    $('#t-kits').innerHTML = kits.map(kitCard).join('');
    $('#t-cats').innerHTML = T.categorias.filter(function (c) { return c.id !== 'kits'; }).map(function (c) {
      var items = VIS.filter(function (p) { return p.categoria === c.id; });
      if (!items.length) return '';
      return '<section class="t-cat" id="cat-' + c.id + '"><h3 class="t-cat-h">' + esc(L(c.es, c.en)) + '</h3><div class="t-grid">' + items.map(prodCard).join('') + '</div></section>';
    }).join('');
    $('#t-chips').innerHTML = T.categorias.filter(function (c) { return c.id === 'kits' ? kits.length : VIS.some(function (p) { return p.categoria === c.id; }); }).map(function (c) {
      return '<a href="#' + (c.id === 'kits' ? 'kits' : 'cat-' + c.id) + '">' + esc(L(c.es, c.en).replace(/:.*/, '')) + '</a>';
    }).join('');
    // Banner de temporada: se oculta solo después de la fecha "hasta"
    var t = T.temporada, ban = $('#t-season');
    var vigente = kits.length && t && t.mostrar && new Date() < new Date(t.hasta + 'T23:59:59-08:00');
    ban.hidden = !vigente;
    var kit = T.productos.filter(function (p) { return p.id === (t && t.kit); })[0];
    if (vigente && kit) $('#t-season-btn').setAttribute('href', '#' + kit.id);
    // Botón general del hero y del cierre
    var gen = wa(L('Hola Lorena 👋 Vi la tienda en la página web y quiero pedir productos Legacy Nails. ¿Me ayudas?', 'Hi Lorena 👋 I saw the shop on the website and I\'d like to order Legacy Nails products. Can you help me?'));
    Array.prototype.forEach.call(document.querySelectorAll('[data-wa-general]'), function (a) { a.href = gen; });
    var ask = wa(L('Hola Lorena 👋 No sé qué necesito, ¿me ayudas a armar mi kit?', 'Hi Lorena 👋 I\'m not sure what I need. Can you help me put together my kit?'));
    Array.prototype.forEach.call(document.querySelectorAll('[data-wa-ayuda]'), function (a) { a.href = ask; });
    document.title = L('Productos Legacy Nails en Antioch, CA | IL Beauty Academy', 'Legacy Nails Products in Antioch, CA | IL Beauty Academy');
    var m = document.querySelector('meta[name="description"]');
    if (m) m.content = L('Monómero, polvos acrílicos, preparación, pinceles, tips y herramientas para manicuristas y alumnas. Pide por WhatsApp y recoge en IL Beauty Academy, Antioch, CA.',
      'Monomer, acrylic powders, prep, brushes, tips and tools for nail techs and students. Order on WhatsApp and pick up at IL Beauty Academy, Antioch, CA.');
  }
  function paint() { render(); bindGal(); pintarPedido(); ajustarBarra(); actual = undefined; marcarCat(); }
  cargar(); crearPedido(); paint();
  new MutationObserver(paint).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
})();
