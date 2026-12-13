/* Tienda IL Beauty: pinta la lista de /tienda/inventario.js. Pedidos solo por WhatsApp o texto (sin carrito ni pago en línea). */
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

  function msgProducto(p, tono) {
    if (p.tonos && p.tonos.length) {
      return tono
        ? L('Hola Lorena 👋 Quiero pedir: ' + p.nombre + ', tono ' + tono + ' (' + usd(p.precio) + '). ¿Lo tienes disponible?',
            'Hi Lorena 👋 I\'d like to order: ' + nom(p) + ', shade ' + tono + ' (' + usd(p.precio) + '). Do you have it available?')
        : L('Hola Lorena 👋 Quiero pedir: ' + p.nombre + ' (' + usd(p.precio) + '). Tono: ',
            'Hi Lorena 👋 I\'d like to order: ' + nom(p) + ' (' + usd(p.precio) + '). Shade: ');
    }
    return L('Hola Lorena 👋 Quiero pedir: ' + p.nombre + ' (' + usd(p.precio) + '). ¿Lo tienes disponible?',
      'Hi Lorena 👋 I\'d like to order: ' + nom(p) + ' (' + usd(p.precio) + '). Do you have it available?');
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
    gotero: '<path d="M12 3s5 6 5 10a5 5 0 0 1-10 0c0-4 5-10 5-10z"/>'
  };
  function fotosDe(p) { return p.fotos && p.fotos.length ? p.fotos : (p.foto ? [p.foto] : []); }
  function foto(p) {
    var f = fotosDe(p);
    if (f.length === 1) return '<div class="t-ph has-img"><button type="button" class="t-zoom" data-zoom="' + p.id + '" data-i="0" aria-label="' + esc(L('Ver foto en grande: ', 'View larger photo: ') + nom(p)) + '"><img src="' + esc(f[0]) + '" alt="' + esc(nom(p)) + '" loading="lazy" width="600" height="600"></button></div>';
    if (f.length > 1) return '<div class="t-ph has-img t-gal" data-gal="' + p.id + '"><div class="t-track">' +
      f.map(function (src, i) { return '<button type="button" class="t-slide" data-zoom="' + p.id + '" data-i="' + i + '" aria-label="' + esc(L('Ver imagen ', 'View image ') + (i + 1) + L(' de ', ' of ') + f.length + ' · ' + nom(p)) + '"><img src="' + esc(src) + '" alt="' + esc(nom(p) + ' · ' + (i + 1) + '/' + f.length) + '" loading="lazy"></button>'; }).join('') +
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
      '<div class="t-lb-track">' + f.map(function (src, i) { return '<div class="t-lb-s"><img src="' + esc(src) + '" alt="' + esc(nom(p) + ' · ' + (i + 1) + '/' + f.length) + '"></div>'; }).join('') + '</div>' +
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
  function tonos(p) {
    if (!(p.tonos && p.tonos.length)) return '';
    return '<label class="t-tono"><span>' + L('Tono', 'Shade') + '</span><select data-tono="' + p.id + '">' +
      '<option value="">' + L('Elige un tono', 'Choose a shade') + '</option>' +
      p.tonos.map(function (t) {
        var off = t.disponible === false;
        return '<option value="' + esc(t.nombre) + '"' + (off ? ' disabled' : '') + '>' + esc(t.nombre) + (off ? L(' (agotado)', ' (sold out)') : '') + '</option>';
      }).join('') + '</select></label>';
  }
  document.addEventListener('change', function (e) {
    var sel = e.target.closest && e.target.closest('select[data-tono]'); if (!sel) return;
    var p = T.productos.filter(function (x) { return x.id === sel.getAttribute('data-tono'); })[0]; if (!p) return;
    var a = document.querySelector('#' + p.id + ' .t-wa'); if (a) a.href = wa(msgProducto(p, sel.value));
  });
  function prodCard(p) {
    return '<article class="t-item' + (p.disponible ? '' : ' off') + '" id="' + p.id + '">' + foto(p) +
      '<div class="t-body"><h3>' + esc(nom(p)) + '</h3>' + (desc(p) ? '<p class="t-desc">' + esc(desc(p)) + '</p>' : '') +
      mas(p) + tonos(p) + '<p class="t-price">' + usd(p.precio) + '</p>' + agotado(p) + botones(p, msgProducto(p)) + '</div></article>';
  }

  function render() {
    var verKits = T.mostrarKits !== false;
    var kits = verKits ? T.productos.filter(function (p) { return p.categoria === 'kits'; }) : [];
    $('#kits').hidden = !kits.length;
    $('#t-kits').innerHTML = kits.map(kitCard).join('');
    $('#t-cats').innerHTML = T.categorias.filter(function (c) { return c.id !== 'kits'; }).map(function (c) {
      var items = T.productos.filter(function (p) { return p.categoria === c.id; });
      if (!items.length) return '';
      return '<section class="t-cat" id="cat-' + c.id + '"><h3 class="t-cat-h">' + esc(L(c.es, c.en)) + '</h3><div class="t-grid">' + items.map(prodCard).join('') + '</div></section>';
    }).join('');
    $('#t-chips').innerHTML = T.categorias.filter(function (c) { return c.id !== 'kits' || kits.length; }).map(function (c) {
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
    document.title = L('Productos de acrílico Legacy Nails en Antioch, CA | IL Beauty Academy', 'Legacy Nails acrylic products in Antioch, CA | IL Beauty Academy');
    var m = document.querySelector('meta[name="description"]');
    if (m) m.content = L('Monómero, polvos acrílicos, pinceles, tips y kits para manicuristas y alumnas. Pide por WhatsApp y recoge en IL Beauty Academy, Antioch, CA.',
      'Monomer, acrylic powders, brushes, tips and kits for nail techs and students. Order on WhatsApp and pick up at IL Beauty Academy, Antioch, CA.');
  }
  function paint() { render(); bindGal(); }
  paint();
  new MutationObserver(paint).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
})();
