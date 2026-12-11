/* Tienda IL Beauty — catálogo, filtros, carrito, pago con tarjeta (Stripe) y pedido por WhatsApp.
   El catálogo base está en /tienda/productos.js; si la base de datos responde (/api/tienda), se usan
   sus precios, existencias y disponibilidad. Los precios del carrito se calculan igual que en el servidor. */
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
  function cents(n) { return Math.round(n * 100); }
  // Beneficio de alumna verificado (token del servidor, 12 h)
  function stu() { return st.stu && st.stu.exp > Date.now() ? st.stu : null; }
  // Precio por unidad en centavos: mismas reglas que el servidor (api/_lib/shop.js → quote)
  function unitCents(p) {
    var reg = cents(p.precio), s = stu();
    if (!s) return reg;
    if (p.alumna != null && s.kits) return Math.min(reg, cents(p.alumna));
    if (p.categoria !== 'kits' && s.pct > 0) return reg - Math.round(reg * s.pct / 100);
    return reg;
  }
  function unitPrice(p) { return unitCents(p) / 100; }
  function isOut(p) {
    if (p.disponible === false) return true;
    var stk = p.stock; if (!stk) return false;
    var keys = (p.variantes && p.variantes.length) ? p.variantes : [''];
    return keys.every(function (v) { return stk[v] && stk[v].available <= 0; });
  }
  function availFor(p, v) { var x = p.stock && p.stock[v || '']; return x ? x.available : Infinity; }
  function visible(p) { return T.MOSTRAR_NAVIDAD || p.categoria !== 'regalos'; }
  var cats = T.CATEGORIAS.filter(function (c) { return T.MOSTRAR_NAVIDAD || c.id !== 'regalos'; });

  var VISTA = /[?&]vista=1/.test(location.search) && window.parent !== window;
  /* ---------- Estado ---------- */
  var filt = { cat: 'all', price: 'all', avail: false, q: '', sort: 'rel' };
  var picked = {}; // variante elegida por producto
  var st = { items: [], modo: 'recoger', zip: '', nombre: '', alumna: false, curso: '' };
  try { var saved = JSON.parse(localStorage.getItem(KEY) || 'null'); if (saved && saved.items) st = Object.assign(st, saved); } catch (e) {}
  function cleanItems() { st.items = st.items.filter(function (it) { var p = prod(it.id); return p && visible(p) && p.disponible !== false && it.qty > 0; }); }
  cleanItems();
  function save() { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} }

  /* ---------- Tarjeta de producto ---------- */
  // Marca solo cuando se conoce: Legacy Nails (geles, acrílico, cuidado) o IL Beauty Academy (kits y sets propios)
  function brand(p) {
    if (p.categoria === 'kits' || p.categoria === 'regalos') return 'IL Beauty Academy';
    if (p.categoria === 'geles' || p.categoria === 'acrilico' || p.categoria === 'cuidado') return 'Legacy Nails';
    return '';
  }
  // Foto general (sin variante) o la de la variante elegida; nunca la de otra variante
  function genPhoto(p) {
    var f = p.fotos || [];
    if (!f.length) return p.foto || '';
    var g = f.filter(function (x) { return !x.v; })[0];
    return g ? g.src : '';
  }
  function photoFor(p, v) { return (v && p.fotos_var && p.fotos_var[v]) || genPhoto(p) || ''; }
  // Si el producto solo tiene fotos de variantes, la tarjeta muestra la de una variante con su nombre (sin elegirla)
  function varPhoto(p) {
    var vs = p.variantes || [];
    for (var i = 0; i < vs.length; i++) if (p.fotos_var && p.fotos_var[vs[i]]) return { src: p.fotos_var[vs[i]], v: vs[i] };
    return null;
  }
  // Miniatura de 400 px para pantallas pequeñas; la foto de 1200 px solo cuando hace falta
  function srcset(src) { return src && src.indexOf('img=') >= 0 && src.indexOf('&s=t') < 0 ? ' srcset="' + esc(src) + '&s=t 400w, ' + esc(src) + ' 1200w" sizes="(max-width:860px) 46vw, 280px"' : ''; }
  function thumbOf(src) { return src && src.indexOf('img=') >= 0 && src.indexOf('&s=t') < 0 ? src + '&s=t' : src; }
  // Precio en tarjeta: regular para todas; con beneficio verificado se muestra el precio de alumna (mismas reglas del servidor)
  function priceHtml(p) {
    var reg = cents(p.precio), u = unitCents(p);
    if (u < reg) return '<div class="pc-price"><s>' + money(p.precio) + '</s>' + money(u / 100) + ' <span class="tag">' + L('Alumna', 'Student') + '</span></div>';
    return '<div class="pc-price">' + money(p.precio) + '</div>' +
      (p.alumna != null && !stu() ? '<div class="pc-stu">' + L('Alumnas verificadas: ', 'Verified students: ') + money(p.alumna) + '</div>' : '');
  }
  function pUrl(id) { return '/tienda/?p=' + encodeURIComponent(id); }
  function card(p) {
    var c = catOf(p.categoria) || {icono: 'bag'};
    var out = isOut(p);
    var badge = out ? '<span class="pc-badge">' + L('Agotado', 'Sold out') + '</span>'
      : p.encargo ? '<span class="pc-badge">' + L('Por encargo', 'Special order') + '</span>'
      : p.alumna != null ? '<span class="pc-badge gold">' + L('Precio alumna', 'Student price') + '</span>' : '';
    var src = photoFor(p, picked[p.id]), vp = !src && !picked[p.id] ? varPhoto(p) : null;
    if (vp) src = vp.src;
    var img = src
      ? '<img src="' + esc(src) + '"' + srcset(src) + ' alt="' + esc(nm(p) + (vp ? ' · ' + vp.v : '')) + '" width="600" height="600" loading="lazy" decoding="async"/>' + (vp ? '<span class="pc-vlab">' + L('Foto: ', 'Photo: ') + esc(vp.v) + '</span>' : '')
      : '<div class="pc-ph">' + icon(c.icono) + '<small>' + esc(brand(p) || 'IL Beauty') + '</small></div>';
    var vars = '';
    if (p.variantes && p.variantes.length && !out) {
      vars = '<div class="pc-var" role="group" aria-label="' + L('Opciones', 'Options') + '">' + p.variantes.map(function (v) {
        return '<button type="button" data-var="' + esc(v) + '" aria-pressed="' + (picked[p.id] === v) + '">' + esc(v) + '</button>';
      }).join('') + '</div><div class="pc-hint" hidden>' + L('Elige una opción', 'Choose an option') + '</div>';
    }
    var price = out ? '<span class="pc-out">' + L('Agotado – pregúntanos', 'Sold out – ask us') + '</span>' : priceHtml(p);
    var btn;
    if (out) {
      var msg = L('Hola Lorena 👋 ¿Cuándo vuelve a estar disponible ' + p.nombre + '?', 'Hi Lorena 👋 When will ' + (p.name_en || p.nombre) + ' be back in stock?');
      btn = '<a class="pc-add alt" href="https://wa.me/' + WA + '?text=' + encodeURIComponent(msg) + '" target="_blank" rel="noopener">' + icon('wa') + L('Preguntar', 'Ask us') + '</a>';
    } else {
      var needs = p.variantes && p.variantes.length && !picked[p.id];
      btn = '<button type="button" class="pc-add" data-add>' + (needs ? L('Seleccionar opciones', 'Select options') : icon('bag') + L('Agregar al carrito', 'Add to cart')) + '</button>';
    }
    var b = brand(p);
    var href = pUrl(p.id);
    return '<article class="pc" data-id="' + esc(p.id) + '"><a class="pc-img" href="' + href + '" data-pdp="' + esc(p.id) + '" tabindex="-1" aria-hidden="true">' + img + badge + '</a><div class="pc-body">' +
      (b ? '<span class="pc-brand">' + esc(b) + '</span>' : '') +
      '<h3 class="pc-name"><a href="' + href + '" data-pdp="' + esc(p.id) + '">' + esc(nm(p)) + '</a></h3>' + (ds(p) ? '<p class="pc-desc">' + esc(ds(p)) + '</p>' : '') + vars +
      '<div class="pc-foot">' + price + btn + '</div></div></article>';
  }

  /* ---------- Categorías, temporada, catálogo ---------- */
  // Producto cuya foto representa mejor cada categoría (si tiene foto oficial)
  var CAT_PH = { geles: 'smart-builder-gel', acrilico: 'monomero', cuidado: 'hydrating-cream' };
  function inCat(c) { return T.PRODUCTOS.filter(function (p) { return p.categoria === c.id && visible(p); }); }
  function liveCats() { return cats.filter(function (c) { return inCat(c).length; }); }
  function renderCats() {
    $('#cats').innerHTML = liveCats().map(function (c) {
      var list = inCat(c), n = list.length, ph = '';
      var pref = prod(CAT_PH[c.id]); if (pref && visible(pref)) ph = genPhoto(pref) || (varPhoto(pref) || {}).src || '';
      for (var i = 0; i < list.length && !ph; i++) ph = genPhoto(list[i]) || (varPhoto(list[i]) || {}).src || '';
      ph = ph || c.foto;
      return '<button type="button" class="cat" data-cat="' + c.id + '"><span class="cat-img">' +
        (ph ? '<img src="' + esc(thumbOf(ph)) + '" alt="" width="400" height="400" loading="lazy" decoding="async"/>' : icon(c.icono)) +
        '</span><b>' + esc(catName(c)) + '</b><small>' + n + ' ' + (n === 1 ? L('producto', 'product') : L('productos', 'products')) + '</small></button>';
    }).join('');
  }
  // Destacados: productos disponibles con foto oficial (no es un ranking de ventas)
  function renderFeat() {
    var list = T.PRODUCTOS.filter(function (p) { return visible(p) && p.categoria !== 'regalos' && !isOut(p) && (genPhoto(p) || varPhoto(p)); });
    if (list.length < 4) list = list.concat(T.PRODUCTOS.filter(function (p) { return visible(p) && p.categoria !== 'regalos' && !isOut(p) && list.indexOf(p) < 0; })).slice(0, 8);
    $('#destacados').hidden = !list.length;
    $('#grid-feat').innerHTML = list.slice(0, 10).map(card).join('');
    railState();
  }
  function railState() {
    var t = $('#grid-feat'); if (!t) return;
    var pv = $('.rail-btn.prev'), nx = $('.rail-btn.next');
    pv.disabled = t.scrollLeft < 8; nx.disabled = t.scrollLeft + t.clientWidth >= t.scrollWidth - 8;
  }
  // Promociones: precios de kits para alumnas y entrega local, siempre desde la base de datos
  function renderPromos() {
    var kits = T.PRODUCTOS.filter(function (p) { return p.categoria === 'kits' && p.alumna != null && visible(p) && p.disponible !== false; });
    $('#kit-prices').innerHTML = kits.map(function (p) { return '<li><span>' + esc(nm(p)) + '</span><span><s>' + money(p.precio) + '</s><b>' + money(p.alumna) + '</b></span></li>'; }).join('');
    $('#promo-min').textContent = '$' + T.ENTREGA.minimo;
    $('#promo-zonas').textContent = L(T.ENTREGA.zonas, T.ENTREGA.zonas_en);
  }
  function renderSeason() {
    var sec = $('#temporada');
    sec.hidden = !T.MOSTRAR_NAVIDAD; if (!T.MOSTRAR_NAVIDAD) return;
    $('#grid-season').innerHTML = T.PRODUCTOS.filter(function (p) { return p.categoria === 'regalos'; }).map(card).join('');
  }
  function renderChips() {
    var all = [{id: 'all', label: L('Todos', 'All')}].concat(liveCats().map(function (c) { return {id: c.id, label: catName(c)}; }));
    $('#chips').innerHTML = all.map(function (c) { return '<button type="button" data-chip="' + c.id + '" aria-pressed="' + (filt.cat === c.id) + '">' + esc(c.label) + '</button>'; }).join('');
  }
  function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
  function renderGrid() {
    var q = norm(filt.q);
    var list = T.PRODUCTOS.filter(function (p) {
      if (!visible(p)) return false;
      if (filt.cat !== 'all' && p.categoria !== filt.cat) return false;
      if (filt.avail && isOut(p)) return false;
      var pr = p.precio;
      if (filt.price === '0-15' && pr >= 15) return false;
      if (filt.price === '15-30' && (pr < 15 || pr > 30)) return false;
      if (filt.price === '30-' && pr <= 30) return false;
      if (q) { var c = catOf(p.categoria) || {}; if (norm([p.nombre, p.name_en, p.desc, p.desc_en, c.nombre, c.name_en, (p.variantes || []).join(' ')].join(' ')).indexOf(q) < 0) return false; }
      return true;
    });
    var pos = {}; T.PRODUCTOS.forEach(function (p, i) { pos[p.id] = i; });
    var cmp = {
      'price-asc': function (a, b) { return a.precio - b.precio; },
      'price-desc': function (a, b) { return b.precio - a.precio; },
      'name': function (a, b) { return nm(a).localeCompare(nm(b), en() ? 'en' : 'es'); },
      'avail': function (a, b) { return (isOut(a) - isOut(b)) || ((a.encargo ? 1 : 0) - (b.encargo ? 1 : 0)); }
    }[filt.sort];
    list.sort(function (a, b) { return (cmp ? cmp(a, b) : 0) || pos[a.id] - pos[b.id]; });
    $('#grid').innerHTML = list.length ? list.map(card).join('')
      : '<p class="empty">' + L('No encontramos productos con esos filtros. ', 'No products match those filters. ') + '<a href="https://wa.me/' + WA + '" target="_blank" rel="noopener">' + L('Pregúntanos por WhatsApp', 'Ask us on WhatsApp') + '</a></p>';
    $('#f-count').textContent = list.length + ' ' + (list.length === 1 ? L('producto', 'product') : L('productos', 'products'));
  }
  function setCat(c, scroll) {
    filt.cat = c; renderChips(); renderGrid();
    if (scroll) $('#catalogo').scrollIntoView({behavior: 'smooth'});
  }

  /* ---------- Página de producto ---------- */
  var pd = { id: null, img: 0, qty: 1, err: '' };
  var HOME_TITLE = document.title, META = document.querySelector('meta[name="description"]'), HOME_DESC = META ? META.content : '';
  var HOME_TITLE_EN = 'Legacy Nails professional products in Antioch, CA | IL Beauty Academy', HOME_DESC_EN = 'Professional nail supplies: Legacy Nails gels, acrylics, treatments and kits. Pick up at IL Beauty Academy in Antioch, CA, or get free local delivery on orders of $50+.';
  function homeMeta() { document.title = L(HOME_TITLE, HOME_TITLE_EN); if (META) META.content = L(HOME_DESC, HOME_DESC_EN); }
  function curId() { try { return new URLSearchParams(location.search).get('p'); } catch (e) { return null; } }
  function gallery(p) {
    var v = picked[p.id], f = (p.fotos || []).slice();
    if (!f.length && p.foto) f = [{ src: p.foto }];
    // Fotos de la ficha: generales + la de la variante elegida (las de otras variantes se muestran con su nombre)
    return f;
  }
  function availTxt(p) {
    if (isOut(p)) return '<p class="pd-av out"><i></i>' + L('Agotado', 'Sold out') + '</p>';
    if (p.encargo) return '<p class="pd-av enc"><i></i>' + L('Por encargo · te confirmamos el tiempo de entrega por WhatsApp', 'Special order · we confirm the lead time on WhatsApp') + '</p>';
    var v = picked[p.id], needs = p.variantes && p.variantes.length;
    if (needs && !v) return '<p class="pd-av"><i></i>' + L('Elige una opción para ver la disponibilidad', 'Choose an option to see availability') + '</p>';
    var a = availFor(p, v || '');
    if (a <= 0) return '<p class="pd-av out"><i></i>' + L('Esta opción está agotada', 'This option is sold out') + '</p>';
    return '<p class="pd-av ok"><i></i>' + L('Disponible', 'In stock') + (a !== Infinity && a <= 5 ? ' · ' + L('quedan ' + a, a + ' left') : '') + ' <small>' + L('(listo para recoger o entrega local)', '(ready for pickup or local delivery)') + '</small></p>';
  }
  function renderPdp() {
    var box = $('#pdp'), p = prod(pd.id);
    if (!p || !visible(p)) { box.innerHTML = '<div class="wrap pd-miss"><h1 class="display">' + L('Producto no disponible', 'Product not available') + '</h1><p><a class="btn btn-dark" href="/tienda/" data-home>' + L('Volver a la tienda', 'Back to the shop') + '</a></p></div>'; return; }
    var c = catOf(p.categoria) || { icono: 'bag', nombre: '' }, out = isOut(p), v = picked[p.id];
    var fotos = gallery(p);
    // Foto principal: la de la variante elegida si existe; si no, la que tocó la clienta; si no, la general
    var vi = -1;
    if (v) fotos.forEach(function (f, i) { if (vi < 0 && f.v === v) vi = i; });
    var gi = -1; fotos.forEach(function (f, i) { if (gi < 0 && !f.v) gi = i; });
    var cur = pd.img != null && fotos[pd.img] ? pd.img : (vi >= 0 ? vi : gi >= 0 ? gi : 0);
    var main = fotos[cur];
    var mainHtml = main ? '<img src="' + esc(main.src) + '" alt="' + esc(nm(p) + (main.v ? ' · ' + main.v : '')) + '" width="1200" height="1200" decoding="async"/>' + (main.v ? '<span class="pc-vlab">' + L('Foto: ', 'Photo: ') + esc(main.v) + '</span>' : '')
      : '<div class="pc-ph">' + icon(c.icono) + '<small>' + esc(brand(p) || 'IL Beauty') + '</small></div>';
    var thumbs = fotos.length > 1 ? '<div class="pd-thumbs" role="list">' + fotos.map(function (f, i) {
      return '<button type="button" role="listitem" data-img="' + i + '" aria-current="' + (i === cur) + '" aria-label="' + L('Ver foto ', 'View photo ') + (i + 1) + (f.v ? ' · ' + esc(f.v) : '') + '"><img src="' + esc(f.thumb || thumbOf(f.src)) + '" alt="" width="120" height="120" loading="lazy"/></button>';
    }).join('') + '</div>' : '';
    var vars = '';
    if (p.variantes && p.variantes.length) {
      vars = '<div class="pd-blk"><p class="pd-lbl">' + L('Opción', 'Option') + ': <b>' + esc(v || L('elige una', 'choose one')) + '</b></p><div class="pd-vars' + (pd.err ? ' need' : '') + '" role="group" aria-label="' + L('Opciones', 'Options') + '">' +
        p.variantes.map(function (x) {
          var sold = availFor(p, x) <= 0;
          return '<button type="button" data-pvar="' + esc(x) + '" aria-pressed="' + (v === x) + '"' + (sold ? ' class="sold"' : '') + '>' + (p.fotos_var && p.fotos_var[x] ? '<img src="' + esc(thumbOf(p.fotos_var[x])) + '" alt="" width="40" height="40"/>' : '') + esc(x) + (sold ? ' <small>' + L('agotado', 'sold out') + '</small>' : '') + '</button>';
        }).join('') + '</div>' + (pd.err ? '<p class="pc-hint">' + pd.err + '</p>' : '') + '</div>';
    }
    var max = Math.max(1, Math.min(20, availFor(p, v || '')));
    if (pd.qty > max) pd.qty = max;
    var buy;
    if (out) {
      buy = '<a class="pd-add alt" href="https://wa.me/' + WA + '?text=' + encodeURIComponent(L('Hola Lorena 👋 ¿Cuándo vuelve a estar disponible ' + p.nombre + '?', 'Hi Lorena 👋 When will ' + (p.name_en || p.nombre) + ' be back in stock?')) + '" target="_blank" rel="noopener">' + icon('wa') + L('Preguntar por WhatsApp', 'Ask on WhatsApp') + '</a>';
    } else {
      buy = '<div class="pd-buy"><div class="qty" role="group" aria-label="' + L('Cantidad', 'Quantity') + '"><button type="button" data-pq="-1" aria-label="' + L('Quitar uno', 'Remove one') + '"' + (pd.qty <= 1 ? ' disabled' : '') + '>' + icon('minus') + '</button><span aria-live="polite">' + pd.qty + '</span><button type="button" data-pq="1" aria-label="' + L('Agregar uno', 'Add one') + '"' + (pd.qty >= max ? ' disabled' : '') + '>' + icon('plus') + '</button></div>' +
        '<button type="button" class="pd-add" id="pd-add">' + icon('bag') + L('Agregar al carrito', 'Add to cart') + '</button></div>';
    }
    var s = stu();
    var stuBox = p.alumna != null
      ? L('Precio especial para alumnas verificadas: <b>' + money(p.alumna) + '</b>.', 'Special price for verified students: <b>' + money(p.alumna) + '</b>.')
      : p.categoria !== 'kits' ? L('Las alumnas verificadas de IL Beauty Academy reciben su descuento en productos sueltos.', 'Verified IL Beauty Academy students get their discount on single products.') : '';
    var rel = T.PRODUCTOS.filter(function (x) { return x.id !== p.id && visible(x) && x.categoria === p.categoria && !isOut(x); });
    if (rel.length < 4) rel = rel.concat(T.PRODUCTOS.filter(function (x) { return x.id !== p.id && visible(x) && x.categoria !== 'regalos' && !isOut(x) && rel.indexOf(x) < 0 && (genPhoto(x) || varPhoto(x)); }));
    rel = rel.slice(0, 4);
    var b = brand(p);
    box.innerHTML = '<div class="wrap">' +
      '<nav class="crumbs" aria-label="' + L('Ruta', 'Breadcrumb') + '"><a href="/tienda/" data-home>' + L('Tienda', 'Shop') + '</a>' + icon('right') + '<a href="/tienda/#catalogo" data-go="' + esc(p.categoria) + '">' + esc(catName(c)) + '</a>' + icon('right') + '<span aria-current="page">' + esc(nm(p)) + '</span></nav>' +
      '<div class="pd-grid">' +
        '<div class="pd-gal">' + thumbs + '<div class="pd-main">' + mainHtml + (out ? '<span class="pc-badge">' + L('Agotado', 'Sold out') + '</span>' : p.encargo ? '<span class="pc-badge">' + L('Por encargo', 'Special order') + '</span>' : '') + '</div></div>' +
        '<div class="pd-info">' +
          (b ? '<p class="pd-brand">' + esc(b) + '</p>' : '') +
          '<h1 class="display">' + esc(nm(p)) + '</h1>' +
          (ds(p) ? '<p class="pd-sub">' + esc(ds(p)) + '</p>' : '') +
          '<div class="pd-price">' + (out ? '<span class="pc-out">' + L('Agotado', 'Sold out') + '</span>' : priceHtml(p)) + '</div>' +
          '<p class="pd-tax">' + L('Precio sin sales tax · el impuesto se calcula al pagar', 'Price before sales tax · tax is calculated at checkout') + '</p>' +
          vars + availTxt(p) + buy +
          '<div class="pd-cards">' +
            '<div class="pd-card">' + icon('store') + '<div><b>' + L('Recogida gratis en Antioch', 'Free pickup in Antioch') + '</b><span>5065 Deer Valley Rd, Suite 205 · ' + L('Lun–Sáb 9:00 AM – 5:00 PM', 'Mon–Sat 9:00 AM – 5:00 PM') + '</span></div><a href="https://maps.app.goo.gl/nbDPUWKwXdyxn8jh6" target="_blank" rel="noopener">' + L('Ver ubicación', 'View map') + '</a></div>' +
            '<div class="pd-card">' + icon('truck') + '<div><b>' + L('Entrega local gratis desde $' + T.ENTREGA.minimo, 'Free local delivery from $' + T.ENTREGA.minimo) + '</b><span>' + esc(L(T.ENTREGA.zonas, T.ENTREGA.zonas_en)) + '</span></div></div>' +
          '</div>' +
          (stuBox ? '<div class="pd-stu">' + icon('cap') + '<div><b>' + (s ? L('Beneficio de alumna activo', 'Student benefit active') : L('Precio especial para alumnas', 'Special student pricing')) + '</b><span>' + (s ? L('Tus precios de alumna ya se muestran aplicados.', 'Your student prices are already applied.') : stuBox + ' ' + L('Se aplica después de verificar tu código en el carrito.', 'Applied after verifying your code in the cart.')) + '</span></div>' + (s ? icon('check') : '<button type="button" class="c-link" id="promo-stu">' + L('Verificar', 'Verify') + '</button>') + '</div>' : '') +
          (navigator.share ? '<button type="button" class="pd-share" id="pd-share">' + icon('arrow') + L('Compartir producto', 'Share product') + '</button>' : '') +
          '<a class="pd-ask js-pd-wa" href="https://wa.me/' + WA + '?text=' + encodeURIComponent(L('Hola Lorena 👋 Tengo una pregunta sobre ' + p.nombre, 'Hi Lorena 👋 I have a question about ' + (p.name_en || p.nombre))) + '" target="_blank" rel="noopener">' + icon('wa') + L('¿Dudas? Pregúntale a Lorena por WhatsApp', 'Questions? Ask Lorena on WhatsApp') + '</a>' +
        '</div>' +
      '</div>' +
      (ds(p) ? '<div class="pd-desc"><h2 class="display">' + L('Descripción', 'Description') + '</h2><p>' + esc(ds(p)) + '</p>' + (p.variantes && p.variantes.length ? '<p><b>' + L('Opciones: ', 'Options: ') + '</b>' + esc(p.variantes.join(', ')) + '</p>' : '') + '</div>' : '') +
      (rel.length ? '<div class="pd-rel"><h2 class="ttl display">' + L('También te puede interesar', 'You may also like') + '</h2><div class="grid">' + rel.map(card).join('') + '</div></div>' : '') +
    '</div>';
    document.title = nm(p) + ' | ' + L('Tienda IL Beauty Academy', 'IL Beauty Academy Shop');
    if (META) META.content = (ds(p) || nm(p)) + ' · ' + L('Recoge en Antioch, CA o entrega local gratis desde $', 'Pick up in Antioch, CA or free local delivery from $') + T.ENTREGA.minimo + '.';
  }
  function route(scroll) {
    setTimeout(fab, 0);
    var cartOn = !VISTA && /[?&]carrito=1/.test(location.search);
    document.body.classList.toggle('v-cart', cartOn); $('#cartv').hidden = !cartOn;
    if (cartOn) { renderCart(); document.title = L('Tu carrito', 'Your cart') + ' | IL Beauty Academy'; if (scroll) window.scrollTo(0, 0); }
    var id = VISTA || cartOn ? null : curId(), on = !!id;
    document.body.classList.toggle('v-pdp', on);
    $('#pdp').hidden = !on;
    if (on) {
      if (pd.id !== id) { pd = { id: id, img: null, qty: 1, err: '' }; }
      renderPdp();
      if (scroll) window.scrollTo(0, 0);
    } else if (!cartOn) {
      pd.id = null; homeMeta();
    }
  }
  function fab() {
    var f = $('#wa-fab'); if (!f) return;
    var p = pd.id && prod(pd.id);
    var m = p ? L('Hola Lorena 👋 Tengo una pregunta sobre ' + p.nombre, 'Hi Lorena 👋 I have a question about ' + (p.name_en || p.nombre)) : L('Hola Lorena 👋 Tengo una pregunta sobre la tienda.', 'Hi Lorena 👋 I have a question about the shop.');
    f.href = 'https://wa.me/' + WA + '?text=' + encodeURIComponent(m);
    f.setAttribute('aria-label', L('Escribir por WhatsApp', 'Message on WhatsApp'));
  }
  function navTo(url, scroll) { try { history.pushState(null, '', url); } catch (e) { location.href = url; return; } route(scroll); }
  window.addEventListener('popstate', function () { route(false); });

  /* ---------- Carrito ---------- */
  function subtotalCents() { return st.items.reduce(function (s, it) { return s + unitCents(prod(it.id)) * it.qty; }, 0); }
  function subtotal() { return subtotalCents() / 100; }
  function regularCents() { return st.items.reduce(function (s, it) { return s + cents(prod(it.id).precio) * it.qty; }, 0); }
  function count() { return st.items.reduce(function (s, it) { return s + it.qty; }, 0); }
  function addItem(id, v, n) {
    var k = id + '|' + (v || ''), f = null; n = n || 1;
    st.items.forEach(function (it) { if (it.id + '|' + (it.v || '') === k) f = it; });
    var cap = Math.min(20, availFor(prod(id), v));
    if (f) f.qty = Math.min(cap, f.qty + n); else st.items.push({id: id, v: v || '', qty: Math.min(cap, n)});
    save(); renderCart();
    var sc = $('#open-cart'); sc.classList.remove('bump'); void sc.offsetWidth; sc.classList.add('bump');
  }
  function minOk() { return subtotal() >= T.ENTREGA.minimo; }
  function zipOk() { return T.ENTREGA.zips.indexOf(String(st.zip).trim()) >= 0; }
  function canSend() { return st.items.length && (st.modo === 'recoger' || (minOk() && zipOk())); }

  function message() {
    var lines = st.items.map(function (it) {
      var p = prod(it.id), name = en() && p.name_en ? p.name_en : p.nombre;
      var disc = unitCents(p) < cents(p.precio);
      return '• ' + it.qty + ' × ' + name + (it.v ? ' (' + it.v + ')' : '') + ' — ' + money(unitPrice(p) * it.qty) + (disc ? L(' (precio alumna)', ' (student price)') : '');
    });
    var m = [L('Hola Lorena 👋 Quiero hacer este pedido:', 'Hi Lorena 👋 I\'d like to place this order:'), ''].concat(lines);
    m.push('', L('Subtotal: ', 'Subtotal: ') + money(subtotal()));
    m.push(st.modo === 'entrega' ? L('Entrega: a domicilio, código postal ', 'Delivery: local delivery, ZIP ') + st.zip
      : L('Entrega: recojo en la academia (Antioch)', 'Delivery: pickup at the academy (Antioch)'));
    if (st.nombre.trim()) m.push(L('Nombre: ', 'Name: ') + st.nombre.trim());
    if (stu()) m.push(L('Alumna verificada: ', 'Verified student: ') + stu().nombre);
    else if (st.alumna) m.push(L('Soy alumna de IL Beauty', 'I\'m an IL Beauty student') + (st.curso.trim() ? ' — ' + L('curso: ', 'course: ') + st.curso.trim() : '') + L(' (quiero mi descuento)', ' (I\'d like my discount)'));
    m.push('', L('¿Me confirmas disponibilidad y total?', 'Can you confirm availability and the total?'));
    return m.join('\n');
  }

  function renderCount() {
    var n = count(), b = $('#cart-count');
    b.textContent = n; b.hidden = !n;
    $('#open-cart').setAttribute('aria-label', L('Abrir carrito', 'Open cart') + (n ? ' (' + n + ')' : ''));
  }
  function lineImg(p, v) {
    // Foto de la línea: la de su variante o una general; nunca la de otra variante
    var cf = (v && p.fotos_var && p.fotos_var[v]) || genPhoto(p);
    return cf ? '<img src="' + esc(thumbOf(cf)) + '" alt="" width="96" height="96" loading="lazy"/>' : icon((catOf(p.categoria) || {icono: 'bag'}).icono);
  }
  function renderCart() {
    renderCount();
    var n = count();
    $('#cart-title').textContent = L('Tu carrito', 'Your cart') + (n ? ' (' + n + ')' : '');
    $('#cv-sum-h').textContent = L('Resumen del pedido', 'Order summary');
    var box = $('#cart-items'), foot = $('#cart-foot'), act = $('#cv-actions');
    document.body.classList.toggle('cart-empty-on', !st.items.length);
    if (!st.items.length) {
      box.innerHTML = '<div class="cart-empty">' + icon('bag') + '<p>' + L('Tu carrito está vacío.', 'Your cart is empty.') + '</p><a class="btn btn-dark" href="/tienda/" data-home>' + L('Explorar la tienda', 'Shop now') + '</a></div>';
      foot.innerHTML = ''; act.innerHTML = ''; return;
    }
    box.innerHTML = '<div class="cv-head" aria-hidden="true"><span>' + L('Producto', 'Product') + '</span><span>' + L('Precio', 'Price') + '</span><span>' + L('Cantidad', 'Quantity') + '</span><span>' + L('Subtotal', 'Subtotal') + '</span><span></span></div>' +
      st.items.map(function (it, i) {
        var p = prod(it.id), disc = unitCents(p) < cents(p.precio), max = Math.min(20, availFor(p, it.v));
        return '<div class="c-line" data-i="' + i + '">' +
          '<a class="c-im" href="' + pUrl(p.id) + '" data-pdp="' + esc(p.id) + '" tabindex="-1" aria-hidden="true">' + lineImg(p, it.v) + '</a>' +
          '<div class="c-info"><a class="c-name" href="' + pUrl(p.id) + '" data-pdp="' + esc(p.id) + '">' + esc(nm(p)) + '</a>' +
            (it.v ? '<span class="c-var">' + L('Opción: ', 'Option: ') + esc(it.v) + '</span>' : '') +
            (p.encargo ? '<small>' + L('Por encargo', 'Special order') + '</small>' : '') +
            (availFor(p, it.v) < it.qty ? '<small class="c-warn">' + L('Solo quedan ', 'Only ') + Math.max(0, availFor(p, it.v)) + L('', ' left') + '</small>' : '') + '</div>' +
          '<div class="c-unit"><span class="c-lbl">' + L('Precio', 'Price') + '</span>' + (disc ? '<s>' + money(p.precio) + '</s>' : '') + '<b>' + money(unitPrice(p)) + '</b>' + (disc ? '<span class="tag">' + L('Alumna', 'Student') + '</span>' : '') + '</div>' +
          '<div class="c-qty qty" role="group" aria-label="' + L('Cantidad', 'Quantity') + '"><button type="button" data-q="-1" aria-label="' + L('Quitar uno', 'Remove one') + '">' + icon('minus') + '</button><span>' + it.qty + '</span><button type="button" data-q="1" aria-label="' + L('Agregar uno', 'Add one') + '"' + (it.qty >= max ? ' disabled' : '') + '>' + icon('plus') + '</button></div>' +
          '<div class="c-sum"><span class="c-lbl">' + L('Subtotal', 'Subtotal') + '</span>' + money(unitPrice(p) * it.qty) + '</div>' +
          '<button type="button" class="c-del" data-del aria-label="' + L('Eliminar ', 'Remove ') + esc(nm(p)) + '">' + icon('trash') + '</button></div>';
      }).join('');
    act.innerHTML = '<a class="cv-link" href="/tienda/" data-home>' + icon('left') + L('Seguir comprando', 'Continue shopping') + '</a>' +
      '<button type="button" class="cv-link" id="cv-empty">' + icon('trash') + L('Vaciar carrito', 'Empty cart') + '</button>';

    var reg = regularCents(), subC = subtotalCents(), sub = subC / 100, min = T.ENTREGA.minimo, falt = min - sub;
    var prog = falt > 0
      ? L('Te faltan <strong>' + money(falt) + '</strong> para la entrega local gratis', '<strong>' + money(falt) + '</strong> away from free local delivery')
      : L('¡Tu pedido califica para entrega local gratis!', 'Your order qualifies for free local delivery!');
    if (!minOk() && st.modo === 'entrega') st.modo = 'recoger';
    var err = '';
    if (st.modo === 'entrega' && st.zip.trim().length === 5 && !zipOk()) err = L('Por ahora solo entregamos en ' + T.ENTREGA.zonas + '. Puedes elegir recoger en Antioch.', 'For now we only deliver to ' + T.ENTREGA.zonas_en + '. You can choose pickup in Antioch.');

    foot.innerHTML =
      '<div class="c-row"><span>' + L('Subtotal (' + n + (n === 1 ? ' producto' : ' productos') + ')', 'Subtotal (' + n + (n === 1 ? ' item' : ' items') + ')') + '</span><span>' + money(reg / 100) + '</span></div>' +
      (reg > subC ? '<div class="c-row c-disc"><span>' + icon('cap') + L('Descuento de alumna', 'Student discount') + '</span><span>−' + money((reg - subC) / 100) + '</span></div>' +
        '<div class="c-row"><span>' + L('Subtotal con descuento', 'Subtotal after discount') + '</span><span>' + money(sub) + '</span></div>' : '') +
      '<div class="c-row"><span>' + (st.modo === 'entrega' ? L('Entrega local', 'Local delivery') : L('Recogida en Antioch', 'Pickup in Antioch')) + '</span><span class="c-free">' + L('Gratis', 'Free') + '</span></div>' +
      '<div class="c-row"><span>' + L('Impuestos (sales tax)', 'Sales tax') + '</span><span class="c-muted">' + L('Se calcula al pagar', 'Calculated at checkout') + '</span></div>' +
      '<div class="c-row c-total"><span>' + L('Total', 'Total') + '<small>' + L('antes de impuestos', 'before tax') + '</small></span><strong>' + money(sub) + '</strong></div>' +
      '<div class="c-deliv' + (falt > 0 ? '' : ' ok') + '"><div class="c-prog">' + icon(falt > 0 ? 'truck' : 'check') + '<span>' + prog + '</span></div>' +
      '<div class="c-bar" role="progressbar" aria-valuemin="0" aria-valuemax="' + min + '" aria-valuenow="' + Math.min(min, sub).toFixed(2) + '" aria-label="' + L('Progreso hacia la entrega local gratis', 'Progress toward free local delivery') + '"><i style="width:' + Math.min(100, sub / min * 100) + '%"></i></div></div>' +
      '<fieldset class="c-fs"><legend>' + L('¿Cómo lo recibes?', 'How do you want it?') + '</legend>' +
      '<label class="c-opt"><input type="radio" name="modo" value="recoger"' + (st.modo === 'recoger' ? ' checked' : '') + '/><span><b>' + L('Recoger gratis en Antioch', 'Free pickup in Antioch') + '</b><small>5065 Deer Valley Rd, Suite 205 · ' + L('Lun–Sáb 9:00 AM – 5:00 PM', 'Mon–Sat 9:00 AM – 5:00 PM') + '</small></span></label>' +
      '<label class="c-opt' + (minOk() ? '' : ' off') + '"><input type="radio" name="modo" value="entrega"' + (st.modo === 'entrega' ? ' checked' : '') + (minOk() ? '' : ' disabled') + '/><span><b>' + L('Entrega local gratis', 'Free local delivery') + '</b><small>' + L('Compras desde $' + min + ' · ' + T.ENTREGA.zonas, 'Orders of $' + min + '+ · ' + T.ENTREGA.zonas_en) + '</small></span></label>' +
      (st.modo === 'entrega' ? '<input class="c-in" id="c-zip" inputmode="numeric" maxlength="5" autocomplete="postal-code" placeholder="' + L('Código postal', 'ZIP code') + '" aria-label="' + L('Código postal', 'ZIP code') + '" value="' + esc(st.zip) + '"/>' : '') +
      (st.modo === 'entrega' && zipOk() ? '<p class="c-okmsg">' + icon('check') + L('Entregamos en ese código postal.', 'We deliver to that ZIP code.') + '</p>' : '') +
      (err ? '<p class="c-err" role="alert">' + err + '</p>' : '') + '</fieldset>' +
      '<input class="c-in" id="c-name" autocomplete="name" placeholder="' + L('Tu nombre (opcional)', 'Your name (optional)') + '" aria-label="' + L('Tu nombre (opcional)', 'Your name (optional)') + '" value="' + esc(st.nombre) + '"/>' +
      studentBlock() +
      payBlock() +
      '<a class="c-send" id="c-send" target="_blank" rel="noopener" href="#">' + icon('wa') + L('Enviar pedido por WhatsApp', 'Send order on WhatsApp') + '</a>' +
      '<p class="c-sms">' + L('¿Prefieres texto? ', 'Prefer text? ') + '<a id="c-sms" href="#">' + L('Envíalo por SMS', 'Send it by SMS') + '</a></p>' +
      '<p class="c-note">' + (T.PAGO_EN_LINEA ? L('Por WhatsApp o SMS no se cobra nada aquí: te confirmamos existencia, impuestos y total final.', 'On WhatsApp or SMS nothing is charged here: we confirm availability, taxes and your final total.') : L('Tu pedido, impuestos, descuentos y total final se confirman por WhatsApp. No se cobra nada en esta página.', 'Your order, taxes, discounts and final total are confirmed on WhatsApp. Nothing is charged on this page.')) + '</p>';
    updateLinks();
  }
  /* ---------- Beneficio de alumna (código personal + correo + verificación por correo) ---------- */
  var sv = { step: st.stuEmail ? 'code' : 'start', busy: false, msg: '', err: '' };
  function studentBlock() {
    var h = '<label class="c-stu"><input type="checkbox" id="c-alumna"' + (st.alumna || stu() ? ' checked' : '') + '/>' + L('Soy alumna de IL Beauty', 'I\'m an IL Beauty student') + '</label>';
    if (!(st.alumna || stu())) return h;
    if (stu()) {
      return h + '<div class="c-sv ok">' + icon('check') + '<span><b>' + L('Beneficio de alumna activo', 'Student benefit active') + '</b> · ' + esc(stu().nombre) +
        '<small>' + L(stu().pct + '% en productos sueltos' + (stu().kits ? ' y precios especiales en kits' : ''), stu().pct + '% off single products' + (stu().kits ? ' and special kit prices' : '')) + '</small></span>' +
        '<button type="button" class="c-link" id="sv-off">' + L('Quitar', 'Remove') + '</button></div>';
    }
    h += '<input class="c-in" id="c-curso" placeholder="' + L('¿Qué curso tomaste?', 'Which course did you take?') + '" aria-label="' + L('Curso', 'Course') + '" value="' + esc(st.curso) + '"/>';
    if (!T.DB_OK) return h + '<p class="c-note">' + L('Te confirmamos tu descuento por WhatsApp.', 'We will confirm your discount on WhatsApp.') + '</p>';
    h += '<div class="c-sv"><p class="c-sv-t">' + L('Activa tu beneficio para verlo aplicado aquí y pagar con tarjeta:', 'Activate your benefit to see it applied here and pay by card:') + '</p>';
    if (sv.step === 'start') {
      h += '<input class="c-in" id="sv-email" type="email" autocomplete="email" placeholder="' + L('Correo registrado en la academia', 'Email registered at the academy') + '" aria-label="' + L('Correo', 'Email') + '" value="' + esc(st.stuEmail || '') + '"/>' +
        '<input class="c-in" id="sv-code" autocomplete="off" autocapitalize="characters" placeholder="' + L('Código de alumna (ej. IL-MARIA-2027)', 'Student code (e.g. IL-MARIA-2027)') + '" aria-label="' + L('Código de alumna', 'Student code') + '"/>' +
        '<button type="button" class="c-sv-btn" id="sv-send"' + (sv.busy ? ' disabled' : '') + '>' + L('Enviarme código de verificación', 'Email me a verification code') + '</button>';
    } else {
      h += '<p class="c-sv-t">' + L('Si tus datos coinciden, enviamos un código de 6 dígitos a ', 'If your details match, we sent a 6-digit code to ') + '<b>' + esc(st.stuEmail) + '</b>.</p>' +
        '<input class="c-in" id="sv-otp" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="' + L('Código de 6 dígitos', '6-digit code') + '" aria-label="' + L('Código de verificación', 'Verification code') + '"/>' +
        '<button type="button" class="c-sv-btn" id="sv-verify"' + (sv.busy ? ' disabled' : '') + '>' + L('Verificar', 'Verify') + '</button>' +
        '<button type="button" class="c-link" id="sv-back">' + L('Cambiar correo o código', 'Change email or code') + '</button>';
    }
    if (sv.err) h += '<p class="c-err" role="alert">' + sv.err + '</p>';
    return h + '</div>';
  }
  function post(body, url) {
    return fetch(url || '/api/tienda', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { d._status = r.status; return d; }); });
  }
  function svSend() {
    var em = ($('#sv-email') || {}).value || '', code = ($('#sv-code') || {}).value || '';
    if (!/^\S+@\S+\.\S+$/.test(em.trim()) || code.trim().length < 4) { sv.err = L('Escribe tu correo y tu código de alumna.', 'Enter your email and student code.'); renderCart(); return; }
    sv.busy = true; sv.err = ''; renderCart();
    post({ action: 'student_start', email: em.trim(), code: code.trim(), lang: en() ? 'en' : 'es' }).then(function (d) {
      sv.busy = false;
      if (d.sent) { st.stuEmail = em.trim(); save(); sv.step = 'code'; }
      else sv.err = d.error === 'too_many' ? L('Demasiados intentos. Espera 15 minutos.', 'Too many attempts. Please wait 15 minutes.') : L('No pudimos enviar el código. Escríbenos por WhatsApp.', 'We couldn\'t send the code. Message us on WhatsApp.');
      renderCart(); var o = $('#sv-otp'); if (o) o.focus();
    }).catch(function () { sv.busy = false; sv.err = L('Sin conexión.', 'No connection.'); renderCart(); });
  }
  function svVerify() {
    var otp = (($('#sv-otp') || {}).value || '').trim();
    if (!/^\d{6}$/.test(otp)) { sv.err = L('Escribe los 6 dígitos.', 'Enter the 6 digits.'); renderCart(); return; }
    sv.busy = true; sv.err = ''; renderCart();
    post({ action: 'student_verify', email: st.stuEmail, otp: otp }).then(function (d) {
      sv.busy = false;
      if (d.token) { st.stu = { token: d.token, nombre: d.nombre, pct: d.descuento_pct, kits: d.precios_kits, exp: Date.now() + 11.5 * 3600e3 }; st.alumna = true; sv.step = 'start'; save(); refresh(); }
      else sv.err = d.error === 'too_many' ? L('Demasiados intentos. Espera 15 minutos.', 'Too many attempts. Please wait 15 minutes.') : L('Código incorrecto o vencido.', 'Wrong or expired code.');
      renderCart();
    }).catch(function () { sv.busy = false; sv.err = L('Sin conexión.', 'No connection.'); renderCart(); });
  }

  /* ---------- Pago en línea (Stripe Checkout) ---------- */
  var payErr = '', paying = false;
  function onlineBlock() {
    if (!T.PAGO_EN_LINEA) return null;
    if (!T.PAGOS) return L('El pago con tarjeta no está disponible en este momento. Envía tu pedido por WhatsApp y te ayudamos.', 'Card payment is not available right now. Send your order on WhatsApp and we\'ll help you.');
    var enc = st.items.some(function (it) { return prod(it.id).encargo; });
    if (enc) return L('Los productos por encargo se confirman por WhatsApp antes de pagar.', 'Special-order items are confirmed on WhatsApp before payment.');
    return '';
  }
  function payBlock() {
    var b = onlineBlock(); if (b === null) return '';
    if (b) return '<p class="c-note">' + b + '</p>';
    return '<button type="button" class="c-pay" id="c-pay"' + (paying ? ' disabled' : '') + '>' + icon('lock') + (paying ? L('Abriendo pago seguro…', 'Opening secure checkout…') : L('Finalizar compra', 'Checkout') + ' · ' + money(subtotal())) + '</button>' +
      (payErr ? '<p class="c-err" role="alert">' + payErr + '</p>' : '') +
      '<p class="c-note c-secure">' + icon('lock') + L('Pago seguro procesado por Stripe. Tarjeta, Apple Pay y más opciones al pagar. El sales tax se calcula al pagar.', 'Secure payment processed by Stripe. Card, Apple Pay and more options at checkout. Sales tax is calculated at checkout.') +
      (st.alumna && !stu() ? ' ' + L('Sin verificar tu beneficio se cobra el precio regular.', 'Without verifying your benefit, the regular price applies.') : '') + '</p>' +
      '<p class="c-or"><span>' + L('o', 'or') + '</span></p>';
  }
  var ERR = {
    delivery_zip: ['Ese código postal está fuera de la zona de entrega.', 'That ZIP code is outside our delivery area.'],
    delivery_minimum: ['La entrega local es en compras desde $' + T.ENTREGA.minimo + '.', 'Local delivery is for orders of $' + T.ENTREGA.minimo + '+.'],
    sold_out: ['Un producto ya no está disponible. Revisa tu carrito.', 'An item is no longer available. Please check your cart.'],
    out_of_stock: ['No hay suficientes unidades de un producto. Revisa tu carrito.', 'Not enough units of an item. Please check your cart.'],
    special_order: ['Los productos por encargo se confirman por WhatsApp.', 'Special-order items are confirmed on WhatsApp.'],
    price_changed: ['Los precios se actualizaron. Revisa el total y vuelve a tocar Pagar.', 'Prices were updated. Check the total and tap Pay again.'],
    student_expired: ['Tu verificación de alumna venció. Actívala de nuevo.', 'Your student verification expired. Please activate it again.'],
    payments_disabled: ['El pago con tarjeta no está disponible en este momento. Envía tu pedido por WhatsApp.', 'Card payment is not available right now. Send your order on WhatsApp.'],
    too_many: ['Demasiados intentos. Espera unos minutos.', 'Too many attempts. Please wait a few minutes.']
  };
  function rid() { var a = new Uint8Array(18); (window.crypto || {}).getRandomValues ? crypto.getRandomValues(a) : a.forEach(function (_, i) { a[i] = Math.random() * 256; }); return Array.prototype.map.call(a, function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); }
  function cartSig() { return JSON.stringify([st.items, st.modo, st.zip, stu() && stu().token, en()]); }
  function pay() {
    if (paying) return;
    if (!canSend()) { var z = $('#c-zip'); if (z) z.focus(); return; }
    // Mismo intento mientras no cambie el carrito: un doble toque nunca crea dos pagos
    if (!st.att || st.att.sig !== cartSig()) { st.att = { id: rid(), sig: cartSig() }; save(); }
    paying = true; payErr = ''; renderCart();
    post({ action: 'create', attempt: st.att.id, items: st.items.map(function (it) { return { id: it.id, v: it.v, qty: it.qty }; }),
      modo: st.modo, zip: st.zip, lang: en() ? 'en' : 'es', student_token: stu() ? stu().token : undefined, expected_subtotal_cents: subtotalCents() }, '/api/checkout')
      .then(function (d) {
        if (d && d.url) { location.href = d.url; return; }
        if (d.error === 'attempt_used') { st.att = null; save(); paying = false; pay(); return; }
        if (d.error === 'student_expired') { st.stu = null; save(); }
        var m = d && ERR[d.error];
        payErr = m ? L(m[0], m[1]) : L('No pudimos abrir el pago en este momento. Envía tu pedido por WhatsApp y te ayudamos.', 'We couldn\'t open checkout right now. Send your order on WhatsApp and we\'ll help you.');
        paying = false; st.att = null; save();
        if (d.error === 'price_changed' || d.error === 'out_of_stock' || d.error === 'sold_out') refresh(); else renderCart();
      })
      .catch(function () { payErr = L('Sin conexión. Intenta de nuevo o envía tu pedido por WhatsApp.', 'No connection. Try again or send your order on WhatsApp.'); paying = false; renderCart(); });
  }

  /* ---------- Catálogo en vivo (precios, existencias, pagos) ---------- */
  T.PAGOS = false; T.DB_OK = false;
  function refresh() {
    return fetch('/api/tienda', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (d) {
      if (!d || !d.ok) { T.PAGOS = false; T.DB_OK = false; renderAll(); return; }
      T.DB_OK = true; T.PAGOS = !!d.pagos; T.MOSTRAR_NAVIDAD = d.mostrar_navidad;
      if (d.entrega) { T.ENTREGA.minimo = d.entrega.minimo; T.ENTREGA.zips = d.entrega.zips; if (d.entrega.zonas) T.ENTREGA.zonas = d.entrega.zonas; if (d.entrega.zonas_en) T.ENTREGA.zonas_en = d.entrega.zonas_en; }
      T.PRODUCTOS = d.productos;
      cats = T.CATEGORIAS.filter(function (c) { return T.MOSTRAR_NAVIDAD || c.id !== 'regalos'; });
      cleanItems(); save(); renderAll();
    }).catch(function () { T.PAGOS = false; T.DB_OK = false; renderAll(); });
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
  function openCart() { if (!document.body.classList.contains('v-cart')) navTo('/tienda/?carrito=1', true); var h = $('#cart-title'); if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); } }
  function closeCart() { if (document.body.classList.contains('v-cart')) navTo('/tienda/', false); }

  /* ---------- Eventos ---------- */
  document.addEventListener('click', function (e) {
    var t = e.target;
    var pl = t.closest('[data-pdp]');
    if (pl && !e.metaKey && !e.ctrlKey && !e.shiftKey && !VISTA) { e.preventDefault(); navTo(pUrl(pl.getAttribute('data-pdp')), true); return; }
    if (t.closest('[data-home]') && !e.metaKey && !e.ctrlKey) { e.preventDefault(); navTo("/tienda/", true); return; }
    var pq = t.closest('[data-pq]'); if (pq) { pd.qty = Math.max(1, pd.qty + +pq.getAttribute('data-pq')); renderPdp(); return; }
    var im = t.closest('[data-img]'); if (im) { pd.img = +im.getAttribute('data-img'); renderPdp(); return; }
    var pv2 = t.closest('[data-pvar]');
    if (pv2) {
      var pp = prod(pd.id), vv = pv2.getAttribute('data-pvar');
      picked[pd.id] = vv; pd.err = ''; pd.img = null;
      // Cambia la foto solo si existe una foto auténtica de esa variante
      if (!(pp.fotos_var && pp.fotos_var[vv])) { var fs = gallery(pp), keep = -1; fs.forEach(function (f, i) { if (keep < 0 && !f.v) keep = i; }); pd.img = keep >= 0 ? keep : null; }
      renderPdp(); renderGrid(); return;
    }
    if (t.closest('#pd-share')) { var sp = prod(pd.id); navigator.share({ title: nm(sp), text: nm(sp) + ' · IL Beauty Academy', url: location.origin + pUrl(sp.id) }).catch(function () {}); return; }
    if (t.closest('#pd-add')) {
      var ap = prod(pd.id);
      if (ap.variantes && ap.variantes.length && !picked[pd.id]) { pd.err = L('Elige una opción', 'Choose an option'); renderPdp(); var fb = $('.pd-vars button'); if (fb) fb.focus(); return; }
      if (availFor(ap, picked[pd.id] || '') <= 0) return;
      addItem(pd.id, picked[pd.id], pd.qty);
      var btn2 = $('#pd-add'); btn2.classList.add('ok'); btn2.innerHTML = icon('check') + L('Agregado al carrito', 'Added to cart');
      setTimeout(function () { var b3 = $('#pd-add'); if (b3) { b3.classList.remove('ok'); b3.innerHTML = icon('bag') + L('Agregar al carrito', 'Add to cart'); } }, 1600);
      return;
    }
    var go2 = t.closest('[data-go]');
    if (go2 && (document.body.classList.contains('v-pdp') || document.body.classList.contains('v-cart'))) { e.preventDefault(); history.pushState(null, '', '/tienda/'); route(false); }
    var go = go2;
    if (go) {
      var g = go.getAttribute('data-go');
      closeMenu();
      if (g === 'alumnas' || g === 'promos') { e.preventDefault(); $(g === 'promos' ? '#promociones' : '#alumnas').scrollIntoView({behavior: 'smooth'}); return; }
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
        $('[data-add]', el).innerHTML = icon('bag') + L('Agregar al carrito', 'Add to cart');
        // Foto de la variante elegida (si existe)
        var pv = prod(id), im = $('.pc-img img', el), ns = photoFor(pv, v);
        if (im && ns) im.src = ns;
        var lab = $('.pc-vlab', el); if (lab) lab.remove();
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
      setTimeout(function () { add.classList.remove('ok'); add.innerHTML = icon('bag') + L('Agregar al carrito', 'Add to cart'); }, 1400);
      return;
    }
    if (t.closest('#open-cart')) { openCart(); return; }
    if (t.closest('#promo-stu')) { st.alumna = true; save(); openCart(); var em = $('#sv-email'); if (em) em.focus(); return; }
    if (t.closest('#sh-menu')) { openMenu(); return; }
    if (t.closest('[data-menu-close]')) { closeMenu(); if (!t.closest('a')) return; }
    if (t.closest('#sh-find')) { var h = $('#sh'), o = !h.classList.contains('find-open'); h.classList.toggle('find-open', o); $('#sh-find').setAttribute('aria-expanded', String(o)); if (o) $('#q').focus(); return; }
    var rb = t.closest('[data-rail]'); if (rb) { var tr = $('#grid-feat'); tr.scrollBy({ left: +rb.getAttribute('data-rail') * tr.clientWidth * .8, behavior: 'smooth' }); return; }
    if (t.closest('#c-pay')) { pay(); return; }
    if (t.closest('#sv-send')) { svSend(); return; }
    if (t.closest('#sv-verify')) { svVerify(); return; }
    if (t.closest('#sv-back')) { sv.step = 'start'; sv.err = ''; renderCart(); return; }
    if (t.closest('#sv-off')) { st.stu = null; st.alumna = false; save(); renderAll(); return; }
    if (t.closest('#cv-empty')) { if (window.confirm(L('¿Vaciar el carrito?', 'Empty your cart?'))) { st.items = []; st.att = null; save(); renderCart(); } return; }
    var line = t.closest('.c-line');
    if (line) {
      var it = st.items[+line.getAttribute('data-i')];
      var q = t.closest('[data-q]');
      if (q) { if (+q.getAttribute('data-q') > 0 && it.qty >= Math.min(20, availFor(prod(it.id), it.v))) return; it.qty += +q.getAttribute('data-q'); if (it.qty < 1) st.items.splice(st.items.indexOf(it), 1); save(); renderCart(); return; }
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
    else if (t.id === 'c-alumna') { st.alumna = t.checked; if (!t.checked) st.stu = null; save(); renderAll(); }
    else if (t.id === 'f-price') { filt.price = t.value; renderGrid(); }
    else if (t.id === 'f-avail') { filt.avail = t.checked; renderGrid(); }
    else if (t.id === 'f-sort') { filt.sort = t.value; renderGrid(); }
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
  $('#q').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); $('#q').blur(); $('#catalogo').scrollIntoView({behavior: 'smooth'}); } });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeMenu(); });
  /* Menú móvil */
  function openMenu() { $('#sh-drawer').hidden = false; $('#sh-menu').setAttribute('aria-expanded', 'true'); document.body.style.overflow = 'hidden'; var x = $('#sh-drawer [data-menu-close].sh-ico'); if (x) x.focus(); }
  function closeMenu() { var d = $('#sh-drawer'); if (!d || d.hidden) return; d.hidden = true; $('#sh-menu').setAttribute('aria-expanded', 'false'); document.body.style.overflow = ''; }
  $('#grid-feat').addEventListener('scroll', function () { railState(); }, { passive: true });
  window.addEventListener('resize', railState);
  window.addEventListener('storage', function (e) { if (e.key === KEY) { try { st = Object.assign(st, JSON.parse(e.newValue)); } catch (x) {} renderCart(); } });

  /* ---------- Idioma ---------- */
  function renderLang() {
    if (/[?&]carrito=/.test(location.search)) document.title = L('Tu carrito', 'Your cart') + ' | IL Beauty Academy'; else if (!pd.id) homeMeta();
    $('#q').placeholder = L('Buscar productos', 'Search products');
    $('#chips').setAttribute('aria-label', L('Filtrar por categoría', 'Filter by category'));
    $('#f-price').setAttribute('aria-label', L('Precio', 'Price'));
    $('#f-sort').setAttribute('aria-label', L('Ordenar por', 'Sort by'));
    $('#sh-find').setAttribute('aria-label', L('Buscar', 'Search'));
    $('#sh-menu').setAttribute('aria-label', L('Menú', 'Menu'));
    $$('.rail-btn.prev').forEach(function (b) { b.setAttribute('aria-label', L('Anteriores', 'Previous')); });
    $$('.rail-btn.next').forEach(function (b) { b.setAttribute('aria-label', L('Siguientes', 'Next')); });
    $$('.js-wa').forEach(function (a) { a.href = 'https://wa.me/' + WA + '?text=' + encodeURIComponent(a.getAttribute(en() ? 'data-wa-en' : 'data-wa-es')); });
    renderAll();
  }
  function renderAll() { fab(); renderCats(); renderFeat(); renderPromos(); renderSeason(); renderChips(); renderGrid(); renderCart(); if (pd.id) renderPdp(); }
  $$('.lang-switch button').forEach(function (b) { b.addEventListener('click', function () { setTimeout(renderLang, 0); }); });


  route(false);
  renderLang();
  // Vista previa desde el panel (/tienda/?vista=1): muestra el producto en edición tal como se vería, sin carrito ni pagos
  if (VISTA) {
    T.PAGOS = false; T.MOSTRAR_NAVIDAD = true; save = function () {};
    var bar = document.createElement('div');
    bar.style.cssText = 'position:sticky;top:0;z-index:400;background:#14110d;color:#fff;text-align:center;font:600 .78rem Montserrat,sans-serif;padding:.55rem 1rem';
    bar.textContent = 'Vista previa del panel · el diseño final de la tienda aún no está aprobado';
    document.body.insertBefore(bar, document.body.firstChild);
    document.addEventListener('click', function (e) { if (e.target.closest('[data-add], .s-cart, #c-send, .c-pay')) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
    window.addEventListener('message', function (e) {
      if (e.origin !== location.origin || !e.data || e.data.type !== 'il-vista' || !e.data.producto) return;
      T.PRODUCTOS = [e.data.producto];
      cats = T.CATEGORIAS.slice();
      renderAll();
      var el = document.querySelector('#grid .pc') || document.querySelector('.pc');
      if (el) el.scrollIntoView({ block: 'center' });
    });
    window.parent.postMessage({ type: 'il-vista-lista' }, location.origin);
  } else refresh();
  // Al volver de un pago cancelado: se libera lo apartado y se abre el carrito
  if (/[?&]carrito=1/.test(location.search)) {
    if (st.att) { post({ action: 'cancel', attempt: st.att.id }, '/api/checkout').catch(function () {}); st.att = null; save(); }
    route(false);
  }
})();
