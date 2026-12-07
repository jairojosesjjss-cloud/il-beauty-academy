/* Tienda IL Beauty — catálogo, filtros, carrito y pedido por WhatsApp.
   Los datos están en /tienda/productos.js. No hay pagos en línea: el pedido se envía por WhatsApp. */
(function () {
  var T = window.TIENDA; if (!T) return;
  var WA = '19253908288', SMS = '+19253908288', KEY = 'il-cart';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  function en() { return document.documentElement.lang === 'en'; }
  function L(es, e) { return en() ? e : es; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function money(n) { return '$' + (Math.round(n * 100) / 100).toFixed(2); }
  function icon(id) { return '<svg class="ico" aria-hidden="true"><use href="#i-' + id + '"/></svg>'; }
  function nm(p) { return en() && p.name_en ? p.name_en : p.nombre; }
  function ds(p) { return en() && p.desc_en ? p.desc_en : (p.desc || ''); }
  function catOf(id) { for (var i = 0; i < T.CATEGORIAS.length; i++) if (T.CATEGORIAS[i].id === id) return T.CATEGORIAS[i]; return null; }
  function catName(c) { return en() && c.name_en ? c.name_en : c.nombre; }
  function prod(id) { for (var i = 0; i < T.PRODUCTOS.length; i++) if (T.PRODUCTOS[i].id === id) return T.PRODUCTOS[i]; return null; }
  function unitPrice(p) { return p.alumna ? p.alumna : p.precio; }
  function visible(p) { return T.MOSTRAR_NAVIDAD || p.categoria !== 'regalos'; }
  var cats = T.CATEGORIAS.filter(function (c) { return T.MOSTRAR_NAVIDAD || c.id !== 'regalos'; });

  /* ---------- Estado ---------- */
  var filt = { cat: 'all', price: 'all', avail: false, q: '' };
  var picked = {}; // variante elegida por producto
  var st = { items: [], modo: 'recoger', zip: '', nombre: '', alumna: false, curso: '' };
  try { var saved = JSON.parse(localStorage.getItem(KEY) || 'null'); if (saved && saved.items) st = Object.assign(st, saved); } catch (e) {}
  st.items = st.items.filter(function (it) { var p = prod(it.id); return p && visible(p) && p.disponible !== false && it.qty > 0; });
  function save() { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} }

  /* ---------- Tarjeta de producto ---------- */
  function card(p) {
    var c = catOf(p.categoria) || {icono: 'bag'};
    var out = p.disponible === false;
    var badge = out ? '<span class="pc-badge">' + L('Agotado', 'Sold out') + '</span>'
      : p.alumna ? '<span class="pc-badge gold">' + L('Precio alumna', 'Student price') + '</span>'
      : p.encargo ? '<span class="pc-badge">' + L('Por encargo', 'Special order') + '</span>' : '';
    var img = p.foto
      ? '<img src="' + esc(p.foto) + '" alt="' + esc(nm(p)) + '" width="600" height="600" loading="lazy" decoding="async"/>'
      : '<div class="pc-ph">' + icon(c.icono) + '</div>';
    var vars = '';
    if (p.variantes && p.variantes.length && !out) {
      vars = '<div class="pc-var" role="group" aria-label="' + L('Opciones', 'Options') + '">' + p.variantes.map(function (v) {
        return '<button type="button" data-var="' + esc(v) + '" aria-pressed="' + (picked[p.id] === v) + '">' + esc(v) + '</button>';
      }).join('') + '</div><div class="pc-hint" hidden>' + L('Elige una opción', 'Choose an option') + '</div>';
    }
    var price = out ? '<span class="pc-out">' + L('Agotado – pregúntanos', 'Sold out – ask us') + '</span>'
      : p.alumna ? '<div class="pc-price"><s>' + money(p.precio) + '</s>' + money(p.alumna) + ' <small>' + L('alumna', 'student') + '</small></div>'
      : '<div class="pc-price">' + money(p.precio) + '</div>';
    var btn;
    if (out) {
      var msg = L('Hola Lorena 👋 ¿Cuándo vuelve a estar disponible ' + p.nombre + '?', 'Hi Lorena 👋 When will ' + (p.name_en || p.nombre) + ' be back in stock?');
      btn = '<a class="pc-add alt" href="https://wa.me/' + WA + '?text=' + encodeURIComponent(msg) + '" target="_blank" rel="noopener">' + icon('wa') + L('Preguntar', 'Ask us') + '</a>';
    } else {
      var needs = p.variantes && p.variantes.length && !picked[p.id];
      btn = '<button type="button" class="pc-add" data-add>' + (needs ? L('Seleccionar opciones', 'Select options') : L('Agregar al carrito', 'Add to cart')) + '</button>';
    }
    return '<article class="pc" data-id="' + esc(p.id) + '"><div class="pc-img">' + img + badge + '</div><div class="pc-body">' +
      '<span class="pc-brand">' + (p.categoria === 'kits' ? 'IL Beauty Academy' : 'Legacy Nails') + '</span>' +
      '<h3 class="pc-name">' + esc(nm(p)) + '</h3>' + (ds(p) ? '<p class="pc-desc">' + esc(ds(p)) + '</p>' : '') + vars +
      '<div class="pc-foot">' + price + btn + '</div></div></article>';
  }

  /* ---------- Categorías, temporada, catálogo ---------- */
  function renderCats() {
    $('#cats').innerHTML = cats.map(function (c) {
      var n = T.PRODUCTOS.filter(function (p) { return p.categoria === c.id; }).length;
      return '<button type="button" class="cat" data-cat="' + c.id + '"><span class="cat-img">' +
        (c.foto ? '<img src="' + esc(c.foto) + '" alt="" width="300" height="300" loading="lazy"/>' : icon(c.icono)) +
        '</span><b>' + esc(catName(c)) + '</b><small>' + n + ' ' + (n === 1 ? L('producto', 'product') : L('productos', 'products')) + '</small></button>';
    }).join('');
  }
  function renderSeason() {
    var sec = $('#temporada');
    if (!T.MOSTRAR_NAVIDAD) { sec.hidden = true; return; }
    $('#grid-season').innerHTML = T.PRODUCTOS.filter(function (p) { return p.categoria === 'regalos'; }).map(card).join('');
  }
  function renderChips() {
    var all = [{id: 'all', label: L('Todos', 'All')}].concat(cats.map(function (c) { return {id: c.id, label: catName(c)}; }));
    $('#chips').innerHTML = all.map(function (c) { return '<button type="button" data-chip="' + c.id + '" aria-pressed="' + (filt.cat === c.id) + '">' + esc(c.label) + '</button>'; }).join('');
  }
  function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
  function renderGrid() {
    var q = norm(filt.q);
    var list = T.PRODUCTOS.filter(function (p) {
      if (!visible(p)) return false;
      if (filt.cat !== 'all' && p.categoria !== filt.cat) return false;
      if (filt.avail && p.disponible === false) return false;
      var pr = unitPrice(p);
      if (filt.price === '0-15' && pr >= 15) return false;
      if (filt.price === '15-30' && (pr < 15 || pr > 30)) return false;
      if (filt.price === '30-' && pr <= 30) return false;
      if (q) { var c = catOf(p.categoria) || {}; if (norm([p.nombre, p.name_en, p.desc, p.desc_en, c.nombre, c.name_en, (p.variantes || []).join(' ')].join(' ')).indexOf(q) < 0) return false; }
      return true;
    });
    $('#grid').innerHTML = list.length ? list.map(card).join('')
      : '<p class="empty">' + L('No encontramos productos con esos filtros. ', 'No products match those filters. ') + '<a href="https://wa.me/' + WA + '" target="_blank" rel="noopener">' + L('Pregúntanos por WhatsApp', 'Ask us on WhatsApp') + '</a></p>';
    $('#f-count').textContent = list.length + ' ' + (list.length === 1 ? L('producto', 'product') : L('productos', 'products'));
  }
  function setCat(c, scroll) {
    filt.cat = c; renderChips(); renderGrid();
    if (scroll) $('#catalogo').scrollIntoView({behavior: 'smooth'});
  }

  /* ---------- Carrito ---------- */
  function subtotal() { return st.items.reduce(function (s, it) { return s + unitPrice(prod(it.id)) * it.qty; }, 0); }
  function count() { return st.items.reduce(function (s, it) { return s + it.qty; }, 0); }
  function addItem(id, v) {
    var k = id + '|' + (v || ''), f = null;
    st.items.forEach(function (it) { if (it.id + '|' + (it.v || '') === k) f = it; });
    if (f) f.qty++; else st.items.push({id: id, v: v || '', qty: 1});
    save(); renderCart();
  }
  function minOk() { return subtotal() >= T.ENTREGA.minimo; }
  function zipOk() { return T.ENTREGA.zips.indexOf(String(st.zip).trim()) >= 0; }
  function canSend() { return st.items.length && (st.modo === 'recoger' || (minOk() && zipOk())); }

  function message() {
    var lines = st.items.map(function (it) {
      var p = prod(it.id), name = en() && p.name_en ? p.name_en : p.nombre;
      return '• ' + it.qty + ' × ' + name + (it.v ? ' (' + it.v + ')' : '') + ' — ' + money(unitPrice(p) * it.qty) + (p.alumna ? L(' (precio alumna)', ' (student price)') : '');
    });
    var m = [L('Hola Lorena 👋 Quiero hacer este pedido:', 'Hi Lorena 👋 I\'d like to place this order:'), ''].concat(lines);
    m.push('', L('Subtotal: ', 'Subtotal: ') + money(subtotal()));
    m.push(st.modo === 'entrega' ? L('Entrega: a domicilio, código postal ', 'Delivery: local delivery, ZIP ') + st.zip
      : L('Entrega: recojo en la academia (Antioch)', 'Delivery: pickup at the academy (Antioch)'));
    if (st.nombre.trim()) m.push(L('Nombre: ', 'Name: ') + st.nombre.trim());
    if (st.alumna) m.push(L('Soy alumna de IL Beauty', 'I\'m an IL Beauty student') + (st.curso.trim() ? ' — ' + L('curso: ', 'course: ') + st.curso.trim() : '') + L(' (quiero mi descuento)', ' (I\'d like my discount)'));
    m.push('', L('¿Me confirmas disponibilidad y total?', 'Can you confirm availability and the total?'));
    return m.join('\n');
  }

  function renderCount() {
    var n = count(), b = $('#cart-count');
    b.textContent = n; b.hidden = !n;
    $('#open-cart').setAttribute('aria-label', L('Abrir carrito', 'Open cart') + (n ? ' (' + n + ')' : ''));
  }
  function renderCart() {
    renderCount();
    $('#cart-title').textContent = L('Tu carrito', 'Your cart');
    $$('#cart [data-close].cart-x').forEach(function (b) { b.setAttribute('aria-label', L('Cerrar', 'Close')); });
    var box = $('#cart-items'), foot = $('#cart-foot');
    if (!st.items.length) {
      box.innerHTML = '<div class="cart-empty">' + icon('bag') + '<p>' + L('Tu carrito está vacío.', 'Your cart is empty.') + '</p><button type="button" class="btn btn-dark" data-close data-go="all">' + L('Explorar tienda', 'Shop now') + '</button></div>';
      foot.innerHTML = ''; foot.hidden = true; return;
    }
    foot.hidden = false;
    box.innerHTML = st.items.map(function (it, i) {
      var p = prod(it.id);
      return '<div class="c-line" data-i="' + i + '"><div class="c-name">' + esc(nm(p)) +
        '<small>' + (it.v ? esc(it.v) + ' · ' : '') + money(unitPrice(p)) + (p.alumna ? ' · ' + L('precio alumna, sujeto a verificación', 'student price, subject to verification') : '') + (p.encargo ? ' · ' + L('por encargo', 'special order') : '') + '</small></div>' +
        '<div class="c-sum">' + money(unitPrice(p) * it.qty) + '</div>' +
        '<div class="c-qty"><button type="button" data-q="-1" aria-label="' + L('Quitar uno', 'Remove one') + '">−</button><span>' + it.qty + '</span><button type="button" data-q="1" aria-label="' + L('Agregar uno', 'Add one') + '">+</button></div>' +
        '<button type="button" class="c-del" data-del>' + L('Eliminar', 'Remove') + '</button></div>';
    }).join('');

    var sub = subtotal(), min = T.ENTREGA.minimo, falt = min - sub;
    var prog = falt > 0
      ? L('Te faltan <strong>' + money(falt) + '</strong> para entrega local', '<strong>' + money(falt) + '</strong> away from local delivery')
      : L('Tu pedido califica para entrega local', 'Your order qualifies for local delivery');
    if (!minOk() && st.modo === 'entrega') st.modo = 'recoger';
    var err = '';
    if (st.modo === 'entrega' && st.zip.trim().length === 5 && !zipOk()) err = L('Por ahora solo entregamos en ' + T.ENTREGA.zonas + '. Puedes elegir recoger en Antioch.', 'For now we only deliver to ' + T.ENTREGA.zonas_en + '. You can choose pickup in Antioch.');

    foot.innerHTML =
      '<div class="c-row"><span>' + L('Subtotal', 'Subtotal') + '</span><strong>' + money(sub) + '</strong></div>' +
      '<div class="c-prog">' + icon('truck') + '<span>' + prog + '</span></div>' +
      '<div class="c-bar" aria-hidden="true"><i style="width:' + Math.min(100, sub / min * 100) + '%"></i></div>' +
      '<label class="c-opt"><input type="radio" name="modo" value="recoger"' + (st.modo === 'recoger' ? ' checked' : '') + '/><span><b>' + L('Recoger en Antioch', 'Pickup in Antioch') + '</b><small>5065 Deer Valley Rd, Suite 205</small></span></label>' +
      '<label class="c-opt' + (minOk() ? '' : ' off') + '"><input type="radio" name="modo" value="entrega"' + (st.modo === 'entrega' ? ' checked' : '') + (minOk() ? '' : ' disabled') + '/><span><b>' + L('Entrega local', 'Local delivery') + '</b><small>' + L('Compras desde $' + min + ' · ' + T.ENTREGA.zonas, 'Orders of $' + min + '+ · ' + T.ENTREGA.zonas_en) + '</small></span></label>' +
      (st.modo === 'entrega' ? '<input class="c-in" id="c-zip" inputmode="numeric" maxlength="5" autocomplete="postal-code" placeholder="' + L('Código postal', 'ZIP code') + '" aria-label="' + L('Código postal', 'ZIP code') + '" value="' + esc(st.zip) + '"/>' : '') +
      (err ? '<p class="c-err" role="alert">' + err + '</p>' : '') +
      '<input class="c-in" id="c-name" autocomplete="name" placeholder="' + L('Tu nombre (opcional)', 'Your name (optional)') + '" aria-label="' + L('Tu nombre (opcional)', 'Your name (optional)') + '" value="' + esc(st.nombre) + '"/>' +
      '<label class="c-stu"><input type="checkbox" id="c-alumna"' + (st.alumna ? ' checked' : '') + '/>' + L('Soy alumna de IL Beauty', 'I\'m an IL Beauty student') + '</label>' +
      (st.alumna ? '<input class="c-in" id="c-curso" placeholder="' + L('¿Qué curso tomaste?', 'Which course did you take?') + '" aria-label="' + L('Curso', 'Course') + '" value="' + esc(st.curso) + '"/>' : '') +
      payBlock() +
      '<a class="c-send" id="c-send" target="_blank" rel="noopener" href="#">' + icon('wa') + L('Enviar pedido por WhatsApp', 'Send order on WhatsApp') + '</a>' +
      '<p class="c-sms">' + L('¿Prefieres texto? ', 'Prefer text? ') + '<a id="c-sms" href="#">' + L('Envíalo por SMS', 'Send it by SMS') + '</a></p>' +
      '<p class="c-note">' + (T.PAGO_EN_LINEA ? L('Por WhatsApp no se cobra nada aquí: te confirmamos impuestos, descuentos y total final.', 'On WhatsApp nothing is charged here: we confirm taxes, discounts and your final total.') : L('Tu pedido, impuestos, descuentos y total final se confirman por WhatsApp. No se cobra nada en esta página.', 'Your order, taxes, discounts and final total are confirmed on WhatsApp. Nothing is charged on this page.')) + '</p>';
    updateLinks();
  }
  /* ---------- Pago en línea (Stripe Checkout) ---------- */
  var payErr = '', paying = false;
  function onlineBlock() {
    if (!T.PAGO_EN_LINEA) return null;
    var enc = st.items.some(function (it) { return prod(it.id).encargo; });
    if (enc) return L('Los productos por encargo se confirman por WhatsApp antes de pagar.', 'Special-order items are confirmed on WhatsApp before payment.');
    return '';
  }
  function payBlock() {
    var b = onlineBlock(); if (b === null) return '';
    if (b) return '<p class="c-note">' + b + '</p>';
    var kit = st.items.some(function (it) { return prod(it.id).alumna; });
    return '<button type="button" class="c-pay" id="c-pay"' + (paying ? ' disabled' : '') + '>' + icon('card') + (paying ? L('Abriendo pago seguro…', 'Opening secure checkout…') : L('Pagar con tarjeta', 'Pay by card')) + '</button>' +
      (payErr ? '<p class="c-err" role="alert">' + payErr + '</p>' : '') +
      '<p class="c-note">' + L('Pago seguro con Stripe. El sales tax se calcula al pagar.', 'Secure payment with Stripe. Sales tax is calculated at checkout.') +
      (kit || st.alumna ? ' ' + L('En pago con tarjeta se cobra el precio regular; para tu precio o descuento de alumna, envía tu pedido por WhatsApp.', 'Card payment uses the regular price; for your student price or discount, send your order on WhatsApp.') : '') + '</p>' +
      '<p class="c-or"><span>' + L('o', 'or') + '</span></p>';
  }
  var ERR = {
    delivery_zip: ['Ese código postal está fuera de la zona de entrega.', 'That ZIP code is outside our delivery area.'],
    delivery_minimum: ['La entrega local es en compras desde $' + T.ENTREGA.minimo + '.', 'Local delivery is for orders of $' + T.ENTREGA.minimo + '+.'],
    sold_out: ['Un producto ya no está disponible. Revisa tu carrito.', 'An item is no longer available. Please check your cart.'],
    special_order: ['Los productos por encargo se confirman por WhatsApp.', 'Special-order items are confirmed on WhatsApp.']
  };
  function pay() {
    if (paying) return;
    if (!canSend()) { var z = $('#c-zip'); if (z) z.focus(); return; }
    paying = true; payErr = ''; renderCart();
    fetch('/api/checkout', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items: st.items.map(function (it) { return { id: it.id, v: it.v, qty: it.qty }; }), modo: st.modo, zip: st.zip, lang: en() ? 'en' : 'es' }) })
      .then(function (r) { return r.json().catch(function () { return {}; }); })
      .then(function (d) {
        if (d && d.url) { location.href = d.url; return; }
        var m = d && ERR[d.error];
        payErr = m ? L(m[0], m[1]) : L('No pudimos abrir el pago en este momento. Envía tu pedido por WhatsApp y te ayudamos.', 'We couldn\'t open checkout right now. Send your order on WhatsApp and we\'ll help you.');
        paying = false; renderCart();
      })
      .catch(function () { payErr = L('Sin conexión. Intenta de nuevo o envía tu pedido por WhatsApp.', 'No connection. Try again or send your order on WhatsApp.'); paying = false; renderCart(); });
  }

  function updateLinks() {
    var a = $('#c-send'), s = $('#c-sms'); if (!a) return;
    var ok = canSend(), msg = encodeURIComponent(message());
    a.href = 'https://wa.me/' + WA + '?text=' + msg;
    s.href = 'sms:' + SMS + '?&body=' + msg;
    a.setAttribute('aria-disabled', String(!ok)); a.style.opacity = ok ? '' : '.5';
  }

  /* ---------- Abrir / cerrar carrito ---------- */
  var lastFocus = null;
  function openCart() { lastFocus = document.activeElement; renderCart(); $('#cart').hidden = false; document.body.style.overflow = 'hidden'; var x = $('#cart .cart-x'); if (x) x.focus(); }
  function closeCart() { $('#cart').hidden = true; document.body.style.overflow = ''; if (lastFocus && lastFocus.focus) lastFocus.focus(); }

  /* ---------- Eventos ---------- */
  document.addEventListener('click', function (e) {
    var t = e.target;
    var go = t.closest('[data-go]');
    if (go) {
      var g = go.getAttribute('data-go');
      if (go.closest('#cart')) closeCart();
      if (g === 'alumnas') { e.preventDefault(); $('#alumnas').scrollIntoView({behavior: 'smooth'}); return; }
      e.preventDefault(); setCat(g, true); return;
    }
    var cat = t.closest('[data-cat]'); if (cat) { setCat(cat.getAttribute('data-cat'), true); return; }
    var chip = t.closest('[data-chip]'); if (chip) { setCat(chip.getAttribute('data-chip'), false); return; }
    var vb = t.closest('.pc-var button');
    if (vb) {
      var pc = vb.closest('.pc'), id = pc.getAttribute('data-id'), v = vb.getAttribute('data-var');
      picked[id] = v;
      $$('.pc[data-id="' + id + '"]').forEach(function (el) {
        $$('.pc-var button', el).forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-var') === v)); });
        $('.pc-var', el).classList.remove('need'); $('.pc-hint', el).hidden = true;
        $('[data-add]', el).textContent = L('Agregar al carrito', 'Add to cart');
      });
      return;
    }
    var add = t.closest('[data-add]');
    if (add) {
      var card = add.closest('.pc'), pid = card.getAttribute('data-id'), p = prod(pid);
      if (p.variantes && p.variantes.length && !picked[pid]) {
        $('.pc-var', card).classList.add('need'); $('.pc-hint', card).hidden = false;
        var first = $('.pc-var button', card); if (first) first.focus();
        return;
      }
      addItem(pid, picked[pid]);
      add.classList.add('ok'); add.innerHTML = icon('check') + L('Agregado', 'Added');
      setTimeout(function () { add.classList.remove('ok'); add.textContent = L('Agregar al carrito', 'Add to cart'); }, 1400);
      return;
    }
    if (t.closest('#open-cart')) { openCart(); return; }
    if (t.closest('#c-pay')) { pay(); return; }
    if (t.closest('#cart [data-close]')) { closeCart(); return; }
    var line = t.closest('.c-line');
    if (line) {
      var it = st.items[+line.getAttribute('data-i')];
      var q = t.closest('[data-q]');
      if (q) { it.qty += +q.getAttribute('data-q'); if (it.qty < 1) st.items.splice(st.items.indexOf(it), 1); save(); renderCart(); return; }
      if (t.closest('[data-del]')) { st.items.splice(st.items.indexOf(it), 1); save(); renderCart(); return; }
    }
    var send = t.closest('#c-send, #c-sms');
    if (send && !canSend()) {
      e.preventDefault(); e.stopImmediatePropagation();
      if (st.modo === 'entrega') { var z = $('#c-zip'); if (z) z.focus(); if (z && !z.value) { z.setAttribute('aria-invalid', 'true'); z.placeholder = L('Escribe tu código postal', 'Enter your ZIP code'); } }
    }
  }, true);

  document.addEventListener('change', function (e) {
    var t = e.target;
    if (t.name === 'modo') { st.modo = t.value; save(); renderCart(); var z = $('#c-zip'); if (z) z.focus(); }
    else if (t.id === 'c-alumna') { st.alumna = t.checked; save(); renderCart(); var c = $('#c-curso'); if (c) c.focus(); }
    else if (t.id === 'f-price') { filt.price = t.value; renderGrid(); }
    else if (t.id === 'f-avail') { filt.avail = t.checked; renderGrid(); }
  });
  document.addEventListener('input', function (e) {
    var t = e.target;
    if (t.id === 'q') { filt.q = t.value; if (filt.q && filt.cat !== 'all') { filt.cat = 'all'; renderChips(); } renderGrid(); }
    else if (t.id === 'c-name') { st.nombre = t.value; save(); updateLinks(); }
    else if (t.id === 'c-curso') { st.curso = t.value; save(); updateLinks(); }
    else if (t.id === 'c-zip') {
      t.value = t.value.replace(/\D/g, '').slice(0, 5); st.zip = t.value; save();
      if (st.zip.length === 5 || $('.c-err')) { renderCart(); var z = $('#c-zip'); z.focus(); z.setSelectionRange(5, 5); } else updateLinks();
    }
  });
  $('#q').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); $('#catalogo').scrollIntoView({behavior: 'smooth'}); } });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('#cart').hidden) closeCart(); });
  window.addEventListener('storage', function (e) { if (e.key === KEY) { try { st = Object.assign(st, JSON.parse(e.newValue)); } catch (x) {} renderCart(); } });

  /* ---------- Idioma ---------- */
  function renderLang() {
    $('#q').placeholder = L('Buscar productos', 'Search products');
    $('#chips').setAttribute('aria-label', L('Filtrar por categoría', 'Filter by category'));
    $('#f-price').setAttribute('aria-label', L('Precio', 'Price'));
    $$('.js-wa').forEach(function (a) { a.href = 'https://wa.me/' + WA + '?text=' + encodeURIComponent(a.getAttribute(en() ? 'data-wa-en' : 'data-wa-es')); });
    renderCats(); renderSeason(); renderChips(); renderGrid(); renderCart();
  }
  $$('.lang-switch button').forEach(function (b) { b.addEventListener('click', function () { setTimeout(renderLang, 0); }); });

  /* Altura real de la barra del sitio (para la barra fija de la tienda) */
  function navH() { var n = $('nav'); if (n) document.documentElement.style.setProperty('--navh', n.offsetHeight + 'px'); }
  window.addEventListener('resize', navH); navH();

  renderLang();
  // Al volver de un pago cancelado, se abre el carrito
  if (/[?&]carrito=1/.test(location.search)) { openCart(); try { var u = new URL(location.href); u.searchParams.delete('carrito'); history.replaceState(null, '', u); } catch (e) {} }
})();
