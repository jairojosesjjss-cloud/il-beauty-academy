/* Panel privado IL Beauty — tienda y academia. Vanilla JS, rutas por #hash. */
(function () {
  'use strict';
  var app = document.getElementById('app');
  var ME = null, INFO = {}, CACHE = {};

  /* ---------- Utilidades ---------- */
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function ico(n, cls) { return '<svg class="ico ' + (cls || '') + '" aria-hidden="true"><use href="#i-' + n + '"/></svg>'; }
  function money(c) { var n = (Number(c) || 0) / 100; return (n < 0 ? '−$' : '$') + Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function dt(s) { if (!s) return ''; var d = new Date(s); return d.toLocaleDateString('es-US', { day: 'numeric', month: 'short' }) + ' ' + d.toLocaleTimeString('es-US', { hour: 'numeric', minute: '2-digit' }); }
  function day(s) { if (!s) return ''; return new Date(s).toLocaleDateString('es-US', { day: 'numeric', month: 'short', year: 'numeric' }); }
  function $(sel, el) { return (el || document).querySelector(sel); }
  function $$(sel, el) { return Array.prototype.slice.call((el || document).querySelectorAll(sel)); }
  function val(id) { var e = document.getElementById(id); return e ? (e.type === 'checkbox' ? e.checked : e.value.trim()) : ''; }

  var ST = {
    pending_payment: 'Pago pendiente', processing_payment: 'Procesando pago', paid: 'Pagado', preparing: 'Preparando', ready: 'Listo',
    out_for_delivery: 'En camino', delivered: 'Entregado', expired: 'Expirado', payment_failed: 'Pago fallido', cancelled: 'Cancelado',
    refunded: 'Reembolsado', review: 'Revisar'
  };
  var SRC = { online: 'En línea', whatsapp: 'WhatsApp', presencial: 'Presencial' };
  var METH = { stripe: 'Stripe', efectivo: 'Efectivo', tarjeta: 'Tarjeta (terminal)', zelle: 'Zelle', otro: 'Otro' };
  var CATS = { geles: 'Geles', acrilico: 'Acrílico', herramientas: 'Herramientas', kits: 'Kits', cuidado: 'Cuidado', equipos: 'Equipos', regalos: 'Regalos' };
  var ERR = {
    login: 'Usuario o contraseña incorrectos.', too_many: 'Demasiados intentos. Espera 15 minutos.', auth: 'Tu sesión terminó. Inicia sesión otra vez.',
    password: 'La contraseña no es correcta.', amount: 'El monto no es válido.', transition: 'Ese cambio de estado no está permitido.',
    payment_method: 'Elige el método de pago.', out_of_stock: 'No hay existencias suficientes.', item: 'Revisa los productos.', items: 'Agrega al menos un producto.',
    variant: 'Elige una variante.', sold_out: 'Producto agotado o no disponible.', id: 'El identificador solo admite minúsculas, números y guiones.',
    nombre: 'Falta el nombre.', categoria: 'Elige una categoría.', precio: 'El precio no es válido.', alumna: 'El precio de alumna debe ser menor o igual al precio regular.',
    variantes: 'Variantes repetidas o demasiadas.', exists: 'Ya existe un producto con ese identificador.', format: 'Formato de imagen no válido.', too_big: 'La foto pesa demasiado.',
    below_reserved: 'No puedes dejar menos existencias que las apartadas en pagos en curso.', number: 'Revisa los números.', email: 'Correo no válido.',
    email_exists: 'Ya existe una alumna con ese correo.', pct: 'El descuento debe estar entre 0 y 50%.', entrega: 'Revisa la configuración de entregas (montos y ZIPs).',
    aviso_email: 'Correo de avisos no válido.', reserva_minutos: 'La reserva debe durar entre 30 y 120 minutos.', weak: 'La contraseña nueva debe tener al menos 10 caracteres.',
    wrong: 'La contraseña actual no es correcta.', not_paid: 'El pedido no está pagado.', db: 'La base de datos no está disponible.', server: 'Error del servidor. Intenta de nuevo.',
    network: 'Sin conexión. Revisa tu internet.', not_found: 'No encontrado.', academy_pending: 'La sección de academia se activa en la siguiente etapa.'
  };
  function errMsg(e) { return ERR[e && e.error] || ERR[e] || ('Error: ' + (e && e.error || e)); }

  function toast(msg, bad) {
    var t = document.getElementById('toast');
    t.textContent = msg; t.className = bad ? 'err' : ''; t.hidden = false;
    clearTimeout(toast._t); toast._t = setTimeout(function () { t.hidden = true; }, bad ? 4500 : 2600);
  }

  function api(action, data) {
    var body = Object.assign({ action: action }, data || {});
    return fetch('/api/admin', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-IL-Admin': '1' }, body: JSON.stringify(body) })
      .then(function (r) {
        return r.json().catch(function () { return { error: 'server' }; }).then(function (j) {
          if (r.status === 401 && action !== 'login' && action !== 'change_password') { ME = null; renderLogin(); throw j; }
          if (!r.ok || j.error) throw j;
          return j;
        });
      }, function () { throw { error: 'network' }; });
  }
  function fail(e) { if (e && e.error === 'auth') return; toast(errMsg(e), true); }

  function dialog(html, onMount) {
    var bg = document.createElement('div');
    bg.className = 'dlg-bg';
    bg.innerHTML = '<div class="dlg" role="dialog" aria-modal="true">' + html + '</div>';
    document.body.appendChild(bg);
    var close = function () { bg.remove(); };
    bg.addEventListener('click', function (e) { if (e.target === bg || e.target.closest('[data-close]')) close(); });
    if (onMount) onMount(bg, close);
    var f = bg.querySelector('input,select,textarea'); if (f) f.focus();
    return close;
  }
  function confirmDlg(title, text, okLabel, danger) {
    return new Promise(function (res) {
      dialog('<h3>' + esc(title) + '</h3><p class="note">' + esc(text) + '</p><div class="btns"><button class="btn ' + (danger ? 'danger' : '') + '" data-ok>' + esc(okLabel || 'Confirmar') + '</button><button class="btn alt" data-close>Cancelar</button></div>',
        function (bg, close) { bg.querySelector('[data-ok]').onclick = function () { close(); res(true); }; bg.addEventListener('click', function (e) { if (e.target.closest('[data-close]') || e.target === bg) res(false); }); });
    });
  }

  /* ---------- Navegación ---------- */
  var NAV = [
    ['Tienda', [['home', 'Inicio', 'home'], ['pedidos', 'Pedidos', 'bag'], ['venta', 'Nueva venta', 'plus'], ['productos', 'Productos', 'box'], ['inventario', 'Inventario', 'stack'],
      ['alumnas', 'Alumnas', 'users'], ['clientes', 'Clientes', 'users'], ['descuentos', 'Descuentos', 'tag'], ['entregas', 'Entregas', 'truck'], ['reportes', 'Reportes', 'chart']]],
    ['Academia', [['academia', 'Academia', 'cap']]],
    ['Cuenta', [['ajustes', 'Ajustes', 'gear'], ['historial', 'Historial de cambios', 'history']]]
  ];
  function route() { var h = location.hash.replace(/^#\/?/, '') || 'home'; var p = h.split('/'); return { name: p[0], arg: p.slice(1).join('/') }; }
  function go(h) { if (location.hash === '#/' + h) render(); else location.hash = '/' + h; }

  function shell(title, inner, opts) {
    opts = opts || {};
    var r = route();
    var side = NAV.map(function (g) {
      return '<h4>' + esc(g[0]) + '</h4>' + g[1].map(function (n) {
        return '<a class="row" href="#/' + n[0] + '"' + (r.name === n[0] ? ' aria-current="page"' : '') + '>' + ico(n[2]) + '<span class="grow">' + esc(n[1]) + '</span></a>';
      }).join('');
    }).join('');
    app.innerHTML =
      '<header class="top">' + (opts.back ? '<button class="back" data-back="' + esc(opts.back) + '">' + ico('back') + 'Atrás</button>' : '') +
      '<b>IL BEAUTY</b><span class="sub">' + esc(ME.nombre || ME.username) + '<br>' + (INFO.stripe_test ? 'Stripe Sandbox' : '') + '</span></header>' +
      (INFO.stripe_test ? '<div class="test-band">Modo de prueba · los pagos con tarjeta no son reales</div>' : (INFO.stripe ? '' : '<div class="test-band">Pagos en línea desactivados (sin clave de Stripe permitida)</div>')) +
      '<div class="layout"><nav class="side" aria-label="Secciones">' + side + '</nav><main><h1 class="h1">' + title + '</h1>' + inner + '</main></div>';
    var b = $('[data-back]'); if (b) b.onclick = function () { go(b.getAttribute('data-back')); };
    window.scrollTo(0, 0);
  }
  function loading(title, back) { shell(esc(title), '<div class="empty">Cargando…</div>', { back: back }); }

  function render() {
    if (!ME) return renderLogin();
    var r = route();
    var v = VIEWS[r.name] || VIEWS.home;
    try { v(r.arg); } catch (e) { console.error(e); toast('Error al mostrar la página', true); }
  }
  window.addEventListener('hashchange', render);

  /* ---------- Inicio de sesión ---------- */
  function renderLogin() {
    app.innerHTML = '<div class="login"><div class="brand">IL BEAUTY</div><p>Panel privado · tienda y academia</p>' +
      '<form class="card" id="lf"><div class="field"><label for="lu">Usuario</label><select id="lu" class="in"><option value="lorena">Lorena</option><option value="jairo">Jairo</option></select></div>' +
      '<div class="field"><label for="lp">Contraseña</label><input id="lp" class="in" type="password" autocomplete="current-password" required></div>' +
      '<button class="btn block" type="submit">Entrar</button></form></div>';
    $('#lf').onsubmit = function (e) {
      e.preventDefault();
      var btn = $('#lf button'); btn.disabled = true;
      api('login', { username: val('lu'), password: $('#lp').value }).then(boot).catch(function (er) { btn.disabled = false; fail(er); });
    };
  }
  function boot() {
    return api('me').then(function (j) { ME = j.user; INFO = j; render(); }).catch(function (e) { if (e && e.error !== 'auth') { ME = null; renderLogin(); } });
  }

  function statusBadge(s) { return '<span class="badge b-' + esc(s) + '">' + esc(ST[s] || s) + '</span>'; }
  function orderRow(o) {
    return '<li><a class="row" href="#/pedido/' + o.id + '"><span class="grow"><span class="t">' + esc(o.number || ('#' + o.id)) + ' · ' + esc(o.nombre || 'Sin nombre') + '</span>' +
      '<span class="s">' + esc(dt(o.created_at)) + ' · ' + esc(SRC[o.source] || o.source) + (o.modo === 'entrega' ? ' · Entrega' : ' · Recoger') + '</span></span>' +
      '<span class="r">' + money(o.total_cents) + '<br>' + statusBadge(o.status) + '</span>' + ico('chev', 'chev') + '</a></li>';
  }

  var VIEWS = {};

  /* ---------- Inicio ---------- */
  VIEWS.home = function () {
    loading('Inicio');
    api('dashboard').then(function (d) {
      var mobileNav = '<div class="card flush mobile-nav"><ul class="list">' + NAV.reduce(function (a, g) { return a.concat(g[1]); }, []).filter(function (n) { return n[0] !== 'home'; }).map(function (n) {
        return '<li><a class="row" href="#/' + n[0] + '">' + ico(n[2]) + '<span class="grow"><span class="t">' + esc(n[1]) + '</span></span>' + ico('chev', 'chev') + '</a></li>';
      }).join('') + '</ul></div>';
      var alerts = '';
      if (d.revisar) alerts += '<a class="note bad" style="display:block;text-decoration:none" href="#/pedidos/review">' + d.revisar + ' pedido(s) necesitan revisión.</a>';
      if (d.low.length) alerts += '<div class="card"><b>' + ico('alert') + ' Existencias bajas</b><div class="lines" style="margin-top:.5rem">' + d.low.map(function (l) {
        return '<div class="ln"><a href="#/producto/' + encodeURIComponent(l.product_id) + '">' + esc(l.nombre) + (l.variant ? ' · ' + esc(l.variant) : '') + '</a><b>' + l.available + ' disp.</b></div>';
      }).join('') + '</div></div>';
      shell('Hola, ' + esc((ME.nombre || ME.username).split(' ')[0]) + ' <small>' + esc(new Date().toLocaleDateString('es-US', { weekday: 'long', day: 'numeric', month: 'long' })) + '</small>',
        '<div class="kpis"><div class="kpi"><span>Ventas hoy</span><b>' + money(d.hoy.ventas) + '</b></div><div class="kpi"><span>Pedidos hoy</span><b>' + d.hoy.pedidos + '</b></div>' +
        '<div class="kpi' + (d.pendientes ? ' alert' : '') + '"><span>Por preparar / entregar</span><b>' + d.pendientes + '</b></div><div class="kpi"><span>Ventas 30 días</span><b>' + money(d.ventas_30) + '</b></div></div>' +
        alerts +
        '<div class="cols"><div><h2 class="sec">Pedidos recientes</h2><div class="card flush">' + (d.recientes.length ? '<ul class="list">' + d.recientes.map(orderRow).join('') + '</ul>' : '<div class="empty">Aún no hay pedidos.</div>') + '</div></div>' +
        '<div class="only-mobile"><h2 class="sec">Secciones</h2>' + mobileNav + '</div></div>' +
        '<button class="btn fab" onclick="location.hash=\'/venta\'">' + ico('plus') + 'Nueva venta</button>');
    }).catch(fail);
  };

  /* ---------- Pedidos ---------- */
  VIEWS.pedidos = function (arg) {
    var tab = arg || 'activos', q = CACHE.oq || '';
    var tabs = [['activos', 'Por atender'], ['todos', 'Todos'], ['paid', 'Pagados'], ['delivered', 'Entregados'], ['review', 'Revisar'], ['processing_payment', 'Procesando'], ['refunded', 'Reembolsados'], ['payment_failed', 'Fallidos'], ['expired', 'Expirados']];
    shell('Pedidos <span class="spacer"></span><a class="btn small" href="#/venta">' + ico('plus') + 'Venta manual</a>',
      '<div class="searchbar">' + ico('search') + '<input id="oq" type="search" placeholder="Buscar número, nombre, correo o teléfono" value="' + esc(q) + '"></div>' +
      '<div class="tabs">' + tabs.map(function (t) { return '<button data-t="' + t[0] + '" aria-pressed="' + (t[0] === tab) + '">' + t[1] + '</button>'; }).join('') + '</div>' +
      '<div class="card flush" id="ol"><div class="empty">Cargando…</div></div>');
    $$('.tabs button').forEach(function (b) { b.onclick = function () { go('pedidos/' + b.getAttribute('data-t')); }; });
    var load = function () {
      api('orders', { status: tab === 'todos' ? '' : tab, q: CACHE.oq || '' }).then(function (j) {
        $('#ol').innerHTML = j.orders.length ? '<ul class="list">' + j.orders.map(orderRow).join('') + '</ul>' : '<div class="empty">No hay pedidos aquí.</div>';
      }).catch(fail);
    };
    var t; $('#oq').oninput = function (e) { CACHE.oq = e.target.value; clearTimeout(t); t = setTimeout(load, 300); };
    load();
  };

  VIEWS.pedido = function (id) {
    loading('Pedido', 'pedidos');
    api('order', { id: Number(id) }).then(function (d) {
      var o = d.order;
      var NEXT = { paid: ['preparing', 'ready', 'out_for_delivery', 'delivered'], preparing: ['ready', 'out_for_delivery', 'delivered'], ready: ['delivered', 'preparing'], out_for_delivery: ['delivered', 'ready'], review: ['paid', 'preparing', 'ready', 'out_for_delivery', 'delivered'], delivered: [] };
      var nexts = (NEXT[o.status] || []).filter(function (s) { return o.modo === 'entrega' || s !== 'out_for_delivery'; });
      var paidSum = d.payments.reduce(function (a, p) { return a + p.amount_cents; }, 0);
      var addr = o.address ? (typeof o.address === 'string' ? JSON.parse(o.address) : o.address) : null;
      var addrTxt = addr ? [addr.line1, addr.line2, addr.city, addr.state, addr.postal_code].filter(Boolean).join(', ') : '';
      var items = d.items.map(function (i) {
        return '<div class="ln"><span>' + i.qty + ' × ' + esc(i.nombre) + (i.variant ? ' · ' + esc(i.variant) : '') +
          (i.unit_cents < i.regular_cents ? '<small>Regular ' + money(i.regular_cents) + ' · ' + (i.rule === 'alumna_kit' ? 'precio de alumna' : 'descuento de alumna') + '</small>' : '') + '</span><b>' + money(i.unit_cents * i.qty) + '</b></div>';
      }).join('');
      var canRefund = o.paid_at && o.status !== 'refunded' && paidSum > 0;
      shell(esc(o.number || '#' + o.id) + ' ' + statusBadge(o.status) + ' <small>' + esc(SRC[o.source] || o.source) + '</small>',
        (o.review_reason ? '<div class="note bad">' + ico('alert') + ' ' + esc(o.review_reason) + '</div>' : '') +
        (o.status === 'processing_payment' ? '<div class="note warn">El pago está en proceso (por ejemplo, transferencia bancaria). Espera la confirmación de Stripe antes de entregar.</div>' : '') +
        '<div class="cols"><div>' +
        '<div class="card"><b>Productos</b><div class="lines" style="margin-top:.4rem">' + items + '</div>' +
        '<div class="lines"><div class="ln"><span>Subtotal</span><span>' + money(o.subtotal_cents + o.discount_cents) + '</span></div>' +
        (o.discount_cents ? '<div class="ln"><span>Beneficio de alumna</span><span>−' + money(o.discount_cents) + '</span></div>' : '') +
        '<div class="ln"><span>' + (o.modo === 'entrega' ? 'Entrega' : 'Recoger en academia') + '</span><span>' + (o.delivery_cents ? money(o.delivery_cents) : 'Gratis') + '</span></div>' +
        '<div class="ln"><span>Impuesto</span><span>' + money(o.tax_cents) + '</span></div></div>' +
        '<div class="total"><span>Total</span><span>' + money(o.total_cents) + '</span></div></div>' +
        (nexts.length ? '<div class="card"><b>Actualizar estado</b><div class="btns">' + nexts.map(function (s) { return '<button class="btn small alt" data-st="' + s + '">' + esc(ST[s]) + '</button>'; }).join('') +
          (o.status !== 'review' ? '<button class="btn small alt" data-st="review">Marcar para revisar</button>' : '') + '</div></div>' : '') +
        '<div class="card"><b>Pagos</b><div class="lines" style="margin-top:.4rem">' + (d.payments.length ? d.payments.map(function (p) {
          return '<div class="ln"><span>' + esc(p.kind === 'reembolso' ? 'Reembolso' : 'Pago') + ' · ' + esc(METH[p.method] || p.method) + '<small>' + esc(dt(p.at)) + (p.actor ? ' · ' + esc(p.actor) : '') + (p.stripe_ref ? ' · ' + esc(p.stripe_ref) : '') + (p.note ? ' · ' + esc(p.note) : '') + '</small></span><b>' + money(p.amount_cents) + '</b></div>';
        }).join('') : '<div class="ln"><span>Sin pagos registrados.</span></div>') + '</div>' +
        (canRefund ? '<div class="btns"><button class="btn small danger" id="rf">Reembolsar…</button></div>' : '') + '</div>' +
        '</div><div>' +
        '<div class="card"><b>Cliente</b><dl class="kv" style="margin-top:.5rem"><dt>Nombre</dt><dd>' + esc(o.nombre || '—') + '</dd>' +
        '<dt>Correo</dt><dd>' + (o.email ? '<a href="mailto:' + esc(o.email) + '">' + esc(o.email) + '</a>' : '—') + '</dd>' +
        '<dt>Teléfono</dt><dd>' + (o.telefono ? '<a href="tel:' + esc(o.telefono) + '">' + esc(o.telefono) + '</a>' : '—') + '</dd>' +
        (d.student ? '<dt>Alumna</dt><dd>' + esc(d.student.nombre) + '</dd>' : '') +
        '<dt>Modalidad</dt><dd>' + (o.modo === 'entrega' ? 'Entrega local' : 'Recoger') + '</dd>' +
        (o.zip ? '<dt>ZIP</dt><dd>' + esc(o.zip) + '</dd>' : '') + (addrTxt ? '<dt>Dirección</dt><dd>' + esc(addrTxt) + '</dd>' : '') +
        '<dt>Creado</dt><dd>' + esc(dt(o.created_at)) + '</dd>' + (o.paid_at ? '<dt>Pagado</dt><dd>' + esc(dt(o.paid_at)) + '</dd>' : '') +
        '<dt>Método</dt><dd>' + esc(METH[o.payment_method] || o.payment_method || '—') + '</dd></dl>' +
        (o.telefono ? '<div class="btns"><a class="btn small alt" target="_blank" rel="noopener" href="https://wa.me/' + esc(String(o.telefono).replace(/\D/g, '').replace(/^(\d{10})$/, '1$1')) + '">WhatsApp</a></div>' : '') + '</div>' +
        '<div class="card"><div class="field"><label for="on">Nota interna</label><textarea id="on" class="in">' + esc(o.notes || '') + '</textarea></div><button class="btn small alt" id="ons">Guardar nota</button></div>' +
        '<div class="card"><b>Correos</b><div class="lines" style="margin-top:.4rem">' + (d.emails.length ? d.emails.map(function (m) {
          return '<div class="ln"><span>' + esc(m.kind === 'order_owner' ? 'Aviso a la academia' : 'Confirmación a cliente') + '<small>' + esc(m.to_addr) + ' · ' + esc(dt(m.at)) + '</small></span>' + '<span class="badge b-' + (m.status === 'sent' ? 'ok' : 'bad') + '">' + esc(m.status === 'sent' ? 'Enviado' : m.status) + '</span></div>';
        }).join('') : '<div class="ln"><span>Sin correos enviados' + (INFO.email ? '' : ' (correo aún no configurado)') + '.</span></div>') + '</div>' +
        (o.paid_at ? '<div class="btns"><button class="btn small alt" id="rs">Reenviar correos</button></div>' : '') + '</div>' +
        '<div class="card"><b>Historial</b><div class="lines" style="margin-top:.4rem">' + (d.history.length ? d.history.map(histLine).join('') : '<div class="ln"><span>Sin cambios.</span></div>') + '</div></div>' +
        '</div></div>', { back: 'pedidos' });

      $$('[data-st]').forEach(function (b) {
        b.onclick = function () {
          var s = b.getAttribute('data-st');
          var go2 = function (reason) { api('order_status', { id: o.id, status: s, reason: reason }).then(function () { toast('Estado actualizado'); render(); }).catch(fail); };
          if (s === 'review') dialog('<h3>Marcar para revisar</h3><div class="field"><label for="rr">Motivo</label><input id="rr" class="in" maxlength="200"></div><div class="btns"><button class="btn" data-ok>Guardar</button><button class="btn alt" data-close>Cancelar</button></div>',
            function (bg, close) { bg.querySelector('[data-ok]').onclick = function () { close(); go2(val('rr')); }; });
          else go2();
        };
      });
      $('#ons').onclick = function () { api('order_note', { id: o.id, notes: val('on') }).then(function () { toast('Nota guardada'); }).catch(fail); };
      if ($('#rs')) $('#rs').onclick = function () { api('order_resend_emails', { id: o.id }).then(function () { toast(INFO.email ? 'Correos reenviados' : 'El correo aún no está configurado'); render(); }).catch(fail); };
      if ($('#rf')) $('#rf').onclick = function () { refundDialog(o, paidSum); };
    }).catch(function (e) { fail(e); });
  };

  function refundDialog(o, max) {
    var online = o.source === 'online';
    dialog('<h3>Reembolsar ' + esc(o.number) + '</h3>' +
      '<p class="note warn">' + (online ? 'Se devolverá el dinero a la tarjeta del cliente a través de Stripe. Esta acción no se puede deshacer.' : 'Registra la devolución que hiciste en persona. No mueve dinero automáticamente.') + '</p>' +
      '<div class="field"><label for="ra">Monto (máximo ' + money(max) + ')</label><input id="ra" class="in" inputmode="decimal" value="' + (max / 100).toFixed(2) + '"></div>' +
      (online ? '' : '<div class="field"><label for="rm">Método de devolución</label><select id="rm" class="in"><option value="efectivo">Efectivo</option><option value="tarjeta">Tarjeta</option><option value="zelle">Zelle</option><option value="otro">Otro</option></select></div>') +
      '<label class="check"><input type="checkbox" id="rk"> Regresar productos al inventario</label>' +
      '<div class="field"><label for="rn">Motivo</label><input id="rn" class="in" maxlength="300"></div>' +
      '<div class="field"><label for="rp">Confirma con tu contraseña</label><input id="rp" class="in" type="password" autocomplete="current-password"></div>' +
      '<div class="btns"><button class="btn danger" data-ok>Reembolsar</button><button class="btn alt" data-close>Cancelar</button></div>',
    function (bg, close) {
      bg.querySelector('[data-ok]').onclick = function () {
        var btn = this; btn.disabled = true;
        api('order_refund', { id: o.id, amount: val('ra'), method: val('rm') || undefined, restock: val('rk'), note: val('rn'), password: $('#rp').value })
          .then(function (r) { close(); toast('Reembolso de ' + money(r.amount) + ' registrado'); render(); })
          .catch(function (e) { btn.disabled = false; fail(e); });
      };
    });
  }

  function histLine(h) {
    var data = h.data ? (typeof h.data === 'string' ? JSON.parse(h.data) : h.data) : null;
    var txt = '';
    if (data) {
      if (data.de && data.a) txt = (ST[data.de] || data.de) + ' → ' + (ST[data.a] || data.a);
      else txt = Object.keys(data).slice(0, 4).map(function (k) { var v = data[k]; return k + ': ' + (Array.isArray(v) ? v.map(function (x) { return typeof x === 'object' ? JSON.stringify(x) : x; }).join(' → ') : (typeof v === 'object' ? JSON.stringify(v) : v)); }).join(' · ');
    }
    return '<div class="ln"><span>' + esc(h.action.replace(/_/g, ' ')) + (txt ? '<small>' + esc(txt).slice(0, 300) + '</small>' : '') + '</span><small style="text-align:right">' + esc(h.actor) + '<br>' + esc(dt(h.at)) + '</small></div>';
  }

  /* ---------- Venta manual ---------- */
  VIEWS.venta = function () {
    loading('Nueva venta', 'pedidos');
    Promise.all([api('products'), api('students')]).then(function (r) {
      var prods = r[0].products.filter(function (p) { return p.activo; }), studs = r[1].students.filter(function (s) { return s.activo; });
      var cart = [];
      shell('Nueva venta', '<p class="note">Registra una venta presencial o por WhatsApp ya cobrada. El inventario se descuenta al guardar.</p><div class="cols"><div>' +
        '<div class="card"><b>Productos</b><div class="searchbar" style="margin-top:.6rem">' + ico('search') + '<input id="ps" type="search" placeholder="Buscar producto"></div><div class="picker" id="pk"></div></div>' +
        '<div class="card"><b>Venta</b><div class="lines" id="vc" style="margin-top:.4rem"></div><div id="vt"></div></div></div><div>' +
        '<div class="card"><div class="grid2"><div class="field"><label for="vs">Canal</label><select id="vs" class="in"><option value="presencial">Presencial</option><option value="whatsapp">WhatsApp</option></select></div>' +
        '<div class="field"><label for="vm">Cobro</label><select id="vm" class="in"><option value="">Elegir…</option><option value="efectivo">Efectivo</option><option value="tarjeta">Tarjeta (terminal)</option><option value="zelle">Zelle</option><option value="otro">Otro</option></select></div></div>' +
        '<div class="field"><label for="vst">Alumna (opcional)</label><select id="vst" class="in"><option value="">Sin beneficio de alumna</option>' + studs.map(function (s) { return '<option value="' + s.id + '">' + esc(s.nombre) + ' · ' + esc(s.email) + '</option>'; }).join('') + '</select></div>' +
        '<div class="field"><label for="vn">Nombre del cliente</label><input id="vn" class="in" maxlength="120"></div>' +
        '<div class="grid2"><div class="field"><label for="vtel">Teléfono</label><input id="vtel" class="in" inputmode="tel" maxlength="40"></div><div class="field"><label for="ve">Correo</label><input id="ve" class="in" type="email" maxlength="120"></div></div>' +
        '<div class="grid2"><div class="field"><label for="vmo">Modalidad</label><select id="vmo" class="in"><option value="recoger">Recoger / en tienda</option><option value="entrega">Entrega local</option></select></div><div class="field"><label for="vz">ZIP</label><input id="vz" class="in" inputmode="numeric" maxlength="5"></div></div>' +
        '<div class="field"><label for="vtx">Impuesto cobrado ($)</label><input id="vtx" class="in" inputmode="decimal" placeholder="0.00"><small>Escribe el impuesto si lo cobraste aparte.</small></div>' +
        '<div class="field"><label for="vno">Nota</label><textarea id="vno" class="in" maxlength="1000"></textarea></div>' +
        '<button class="btn block" id="vgo">Registrar venta</button></div></div></div>', { back: 'pedidos' });

      var studentSel = function () { var id = Number(val('vst')); return studs.filter(function (s) { return s.id === id; })[0]; };
      var unit = function (p) {
        var s = studentSel(), reg = Math.round(p.precio * 100);
        if (!s) return reg;
        if (p.alumna != null && s.precios_kits) return Math.min(reg, Math.round(p.alumna * 100));
        if (p.categoria !== 'kits' && s.descuento_pct > 0) return reg - Math.round(reg * s.descuento_pct / 100);
        return reg;
      };
      var avail = function (p, v) { var st = p.stock && p.stock[v || '']; return st && st.track ? st.available : null; };
      var drawPicker = function () {
        var q = val('ps').toLowerCase();
        var list = prods.filter(function (p) { return !q || (p.nombre + ' ' + p.id).toLowerCase().indexOf(q) >= 0; }).slice(0, q ? 30 : 8);
        $('#pk').innerHTML = list.map(function (p) {
          var vars = p.variantes && p.variantes.length ? p.variantes : [''];
          return vars.map(function (v) {
            var a = avail(p, v);
            return '<button class="row" data-add="' + esc(p.id) + '" data-v="' + esc(v) + '"' + (a === 0 ? ' disabled' : '') + '><span class="thumb">' + (p.foto ? '<img src="' + esc(p.foto) + '" alt="">' : ico('box')) + '</span><span class="grow"><span class="t">' + esc(p.nombre) + (v ? ' · ' + esc(v) : '') + '</span><span class="s">' + money(p.precio * 100) + (a != null ? ' · ' + a + ' disponibles' : '') + '</span></span>' + ico('plus') + '</button>';
          }).join('');
        }).join('') || '<div class="empty">Sin resultados</div>';
        $$('[data-add]', $('#pk')).forEach(function (b) {
          b.onclick = function () {
            var id = b.getAttribute('data-add'), v = b.getAttribute('data-v');
            var ex = cart.filter(function (c) { return c.id === id && c.v === v; })[0];
            if (ex) ex.qty++; else cart.push({ id: id, v: v, qty: 1 });
            drawCart();
          };
        });
      };
      var drawCart = function () {
        var sub = 0, reg = 0;
        $('#vc').innerHTML = cart.length ? cart.map(function (c, i) {
          var p = prods.filter(function (x) { return x.id === c.id; })[0]; var u = unit(p); sub += u * c.qty; reg += Math.round(p.precio * 100) * c.qty;
          return '<div class="ln"><span>' + esc(p.nombre) + (c.v ? ' · ' + esc(c.v) : '') + '<small>' + money(u) + ' c/u</small></span><span class="qty"><button data-q="' + i + '" data-d="-1" aria-label="Menos">−</button><b>' + c.qty + '</b><button data-q="' + i + '" data-d="1" aria-label="Más">+</button></span></div>';
        }).join('') : '<div class="ln"><span>Agrega productos de la lista.</span></div>';
        $('#vt').innerHTML = cart.length ? ((reg > sub ? '<div class="ln" style="display:flex;justify-content:space-between;font-size:.85rem"><span>Beneficio de alumna</span><span>−' + money(reg - sub) + '</span></div>' : '') + '<div class="total"><span>Subtotal</span><span>' + money(sub) + '</span></div>') : '';
        $$('[data-q]').forEach(function (b) {
          b.onclick = function () { var c = cart[Number(b.getAttribute('data-q'))]; c.qty += Number(b.getAttribute('data-d')); if (c.qty < 1) cart.splice(cart.indexOf(c), 1); drawCart(); };
        });
      };
      $('#ps').oninput = drawPicker; $('#vst').onchange = drawCart;
      drawPicker(); drawCart();
      $('#vgo').onclick = function () {
        if (!cart.length) return toast('Agrega al menos un producto', true);
        if (!val('vm')) return toast('Elige cómo se cobró', true);
        var btn = this; btn.disabled = true;
        api('order_manual', { items: cart, source: val('vs'), payment_method: val('vm'), student_id: val('vst') || null, nombre: val('vn'), telefono: val('vtel'), email: val('ve'), modo: val('vmo'), zip: val('vz'), tax: val('vtx') || 0, notes: val('vno') })
          .then(function (r) { toast('Venta ' + r.number + ' registrada'); go('pedido/' + r.id); })
          .catch(function (e) { btn.disabled = false; if (e && e.error === 'out_of_stock') toast('Sin existencias suficientes (' + e.id + ')', true); else fail(e); });
      };
    }).catch(fail);
  };

  /* ---------- Productos ---------- */
  VIEWS.productos = function () {
    loading('Productos');
    api('products').then(function (j) {
      CACHE.products = j.products;
      var cat = CACHE.pcat || '';
      var draw = function () {
        var q = (CACHE.pq || '').toLowerCase();
        var list = j.products.filter(function (p) { return (!cat || p.categoria === cat) && (!q || (p.nombre + ' ' + p.id).toLowerCase().indexOf(q) >= 0); });
        $('#pl').innerHTML = list.length ? '<ul class="list">' + list.map(function (p) {
          var tracked = Object.keys(p.stock).map(function (k) { return p.stock[k]; }).filter(function (s) { return s.track; });
          var total = tracked.reduce(function (a, s) { return a + s.available; }, 0);
          var stockTxt = tracked.length ? total + ' disponibles' : 'Sin control de inventario';
          var badge = !p.activo ? '<span class="badge b-off">Oculto</span>' : (!p.disponible ? '<span class="badge b-bad">Agotado</span>' : (tracked.length && total === 0 ? '<span class="badge b-bad">Sin existencias</span>' : '<span class="badge b-ok">Activo</span>'));
          return '<li><a class="row" href="#/producto/' + encodeURIComponent(p.id) + '"><span class="thumb">' + (p.foto ? '<img loading="lazy" src="' + esc(p.foto) + '" alt="">' : ico('box')) + '</span><span class="grow"><span class="t">' + esc(p.nombre) + '</span><span class="s">' + esc(CATS[p.categoria] || p.categoria) + ' · ' + stockTxt + '</span></span><span class="r">' + money(p.precio * 100) + '<br>' + badge + '</span>' + ico('chev', 'chev') + '</a></li>';
        }).join('') + '</ul>' : '<div class="empty">No hay productos.</div>';
      };
      shell('Productos <small>' + j.products.length + '</small><span class="spacer"></span><a class="btn small" href="#/producto/nuevo">' + ico('plus') + 'Agregar</a>',
        '<div class="searchbar">' + ico('search') + '<input id="pq" type="search" placeholder="Buscar producto" value="' + esc(CACHE.pq || '') + '"></div>' +
        '<div class="tabs"><button data-c="" aria-pressed="' + !cat + '">Todos</button>' + Object.keys(CATS).map(function (c) { return '<button data-c="' + c + '" aria-pressed="' + (cat === c) + '">' + CATS[c] + '</button>'; }).join('') + '</div>' +
        '<div class="card flush" id="pl"></div>');
      $('#pq').oninput = function (e) { CACHE.pq = e.target.value; draw(); };
      $$('[data-c]').forEach(function (b) { b.onclick = function () { cat = CACHE.pcat = b.getAttribute('data-c'); $$('[data-c]').forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); draw(); }; });
      draw();
    }).catch(fail);
  };

  VIEWS.producto = function (rawId) {
    var id = decodeURIComponent(rawId || ''), isNew = id === 'nuevo';
    loading(isNew ? 'Nuevo producto' : 'Producto', 'productos');
    api('products').then(function (j) {
      var p = isNew ? { id: '', nombre: '', categoria: 'geles', precio: '', alumna: null, variantes: [], stock: {}, disponible: true, activo: true, encargo: false } : j.products.filter(function (x) { return x.id === id; })[0];
      if (!p) { shell('Producto', '<div class="empty">No encontrado.</div>', { back: 'productos' }); return; }
      var vars = p.variantes && p.variantes.length ? p.variantes : [''];
      var inv = isNew ? '' : '<div class="card"><b>Inventario</b><p class="note">Activa el control para descontar existencias con cada venta. Las unidades “apartadas” están en pagos en curso.</p>' + vars.map(function (v, i) {
        var s = p.stock[v] || { track: false };
        return '<div class="inv-row" data-v="' + esc(v) + '"><div><span class="lbl">' + esc(v || 'Producto') + '</span><label class="check" style="padding:.3rem 0"><input type="checkbox" data-k="track"' + (s.track ? ' checked' : '') + '> Controlar existencias</label>' + (s.track && s.reserved ? '<small style="color:var(--gray)">' + s.reserved + ' apartada(s)</small>' : '') + '</div>' +
          '<div class="field" style="margin:0"><label>Existencias</label><input class="in" data-k="stock" inputmode="numeric" value="' + (s.track ? s.stock : '') + '"></div>' +
          '<div class="field" style="margin:0"><label>Alerta</label><input class="in" data-k="low" inputmode="numeric" value="' + (s.track ? s.low : 3) + '"></div></div>';
      }).join('') + '<div class="btns"><button class="btn small" id="isv">Guardar inventario</button><button class="btn small alt" id="imv">Ver movimientos</button></div><div id="mvs"></div></div>';

      shell(isNew ? 'Nuevo producto' : esc(p.nombre),
        '<div class="cols"><div><div class="card">' +
        (isNew ? '<div class="field"><label for="pid">Identificador</label><input id="pid" class="in" placeholder="ej. builder-gel-rosa" maxlength="60"><small>Minúsculas, números y guiones. No se puede cambiar después.</small></div>' : '') +
        '<div class="field"><label for="pn">Nombre</label><input id="pn" class="in" maxlength="120" value="' + esc(p.nombre) + '"></div>' +
        '<div class="field"><label for="pne">Nombre en inglés</label><input id="pne" class="in" maxlength="120" value="' + esc(p.name_en || '') + '"></div>' +
        '<div class="field"><label for="pd">Descripción</label><textarea id="pd" class="in" maxlength="300">' + esc(p.descr || '') + '</textarea></div>' +
        '<div class="field"><label for="pde">Descripción en inglés</label><textarea id="pde" class="in" maxlength="300">' + esc(p.descr_en || '') + '</textarea></div>' +
        '<div class="grid2"><div class="field"><label for="pc">Categoría</label><select id="pc" class="in">' + Object.keys(CATS).map(function (c) { return '<option value="' + c + '"' + (p.categoria === c ? ' selected' : '') + '>' + CATS[c] + '</option>'; }).join('') + '</select></div>' +
        '<div class="field"><label for="pv">Variantes</label><input id="pv" class="in" placeholder="Separadas por coma" value="' + esc((p.variantes || []).join(', ')) + '"></div></div>' +
        '<div class="grid2"><div class="field"><label for="pp">Precio ($)</label><input id="pp" class="in" inputmode="decimal" value="' + (p.precio === '' ? '' : Number(p.precio).toFixed(2)) + '"></div>' +
        '<div class="field"><label for="pa">Precio de alumna ($)</label><input id="pa" class="in" inputmode="decimal" placeholder="Opcional" value="' + (p.alumna == null ? '' : Number(p.alumna).toFixed(2)) + '"><small>Si lo dejas vacío, se aplica el % de descuento de la alumna (excepto kits).</small></div></div>' +
        '<div class="grid2"><div class="field"><label for="pcu">Curso relacionado</label><input id="pcu" class="in" maxlength="80" value="' + esc(p.curso || '') + '"></div><div class="field"><label for="pcue">Curso (inglés)</label><input id="pcue" class="in" maxlength="80" value="' + esc(p.curso_en || '') + '"></div></div>' +
        '<div class="switch"><span>Visible en la tienda<small>Si lo apagas, el producto se oculta.</small></span><input type="checkbox" id="pac"' + (p.activo !== false ? ' checked' : '') + '></div>' +
        '<div class="switch"><span>Disponible<small>Apágalo para mostrarlo como agotado.</small></span><input type="checkbox" id="pdi"' + (p.disponible !== false ? ' checked' : '') + '></div>' +
        '<div class="switch"><span>Por encargo<small>Solo se pide por WhatsApp, no con tarjeta.</small></span><input type="checkbox" id="pen"' + (p.encargo ? ' checked' : '') + '></div>' +
        '<div class="btns"><button class="btn" id="psv">' + (isNew ? 'Crear producto' : 'Guardar cambios') + '</button></div></div>' + inv + '</div>' +
        '<div>' + (isNew ? '<div class="note">Podrás subir la foto y configurar el inventario después de crear el producto.</div>' :
          '<div class="card"><b>Foto</b><div style="margin-top:.6rem"><label class="photo" for="pf">' + (p.foto ? '<img src="' + esc(p.foto) + '" alt="">' : ico('camera') + 'Toca para subir foto') + '</label>' +
          '<input type="file" id="pf" accept="image/*" hidden></div><div class="btns"><label class="btn small alt" for="pf">' + ico('camera') + 'Cambiar foto</label>' + (p.foto ? '<button class="btn small alt" id="pfr">Quitar</button>' : '') + '</div><small style="color:var(--gray);display:block;margin-top:.5rem">Se recorta a cuadrado y se optimiza automáticamente.</small></div>') + '</div></div>',
        { back: 'productos' });

      $('#psv').onclick = function () {
        var btn = this;
        var prod = { id: isNew ? val('pid') : p.id, nombre: val('pn'), name_en: val('pne'), desc: val('pd'), desc_en: val('pde'), categoria: val('pc'), variantes: val('pv'), precio: val('pp'), alumna: val('pa'), curso: val('pcu'), curso_en: val('pcue'), activo: val('pac'), disponible: val('pdi'), encargo: val('pen') };
        var save = function () {
          btn.disabled = true;
          api('product_save', { product: prod, create: isNew }).then(function (r) { toast('Producto guardado'); if (isNew) go('producto/' + encodeURIComponent(r.id)); else render(); }).catch(function (e) { btn.disabled = false; fail(e); });
        };
        if (!isNew && Number(prod.precio) !== Number(p.precio)) confirmDlg('Cambiar precio', 'El precio cambia de ' + money(p.precio * 100) + ' a ' + money(Number(prod.precio) * 100) + '. Se aplica de inmediato en la tienda y en los pagos con tarjeta.', 'Cambiar precio').then(function (ok) { if (ok) save(); });
        else save();
      };
      if (isNew) return;
      $('#pf').onchange = function (e) {
        var f = e.target.files[0]; if (!f) return;
        toast('Optimizando foto…');
        resizeImage(f, 800).then(function (data) { return api('product_photo', { id: p.id, data: data }); }).then(function () { toast('Foto actualizada'); render(); }).catch(fail);
      };
      if ($('#pfr')) $('#pfr').onclick = function () { confirmDlg('Quitar foto', 'El producto se mostrará con el ícono de su categoría.', 'Quitar').then(function (ok) { if (ok) api('product_photo', { id: p.id, remove: true }).then(function () { toast('Foto eliminada'); render(); }).catch(fail); }); };
      $('#isv').onclick = function () {
        var rows = $$('.inv-row'), i = 0, btn = this; btn.disabled = true;
        var next = function () {
          if (i >= rows.length) { toast('Inventario guardado'); render(); return; }
          var r = rows[i++], track = $('[data-k=track]', r).checked;
          var st = $('[data-k=stock]', r).value.trim();
          api('inventory_set', { id: p.id, variant: r.getAttribute('data-v'), track: track, stock: track ? Number(st || 0) : undefined, low_threshold: Number($('[data-k=low]', r).value || 0) }).then(next)
            .catch(function (e) { btn.disabled = false; if (e && e.error === 'below_reserved') toast('Hay ' + e.reserved + ' unidad(es) apartadas; no puedes dejar menos.', true); else fail(e); });
        };
        next();
      };
      $('#imv').onclick = function () {
        api('inventory_moves', { id: p.id }).then(function (r) {
          $('#mvs').innerHTML = '<div class="lines" style="margin-top:.8rem">' + (r.moves.length ? r.moves.map(function (m) {
            return '<div class="ln"><span>' + esc(m.reason) + (m.variant ? ' · ' + esc(m.variant) : '') + '<small>' + esc(dt(m.at)) + (m.actor ? ' · ' + esc(m.actor) : '') + (m.order_id ? ' · pedido ' + m.order_id : '') + '</small></span><b>' + (m.delta > 0 ? '+' : '') + m.delta + '</b></div>';
          }).join('') : '<div class="ln"><span>Sin movimientos.</span></div>') + '</div>';
        }).catch(fail);
      };
    }).catch(fail);
  };

  function resizeImage(file, size) {
    return new Promise(function (res, rej) {
      var img = new Image(), url = URL.createObjectURL(file);
      img.onload = function () {
        var s = Math.min(img.naturalWidth, img.naturalHeight), c = document.createElement('canvas');
        var out = Math.min(size, s); c.width = c.height = out;
        c.getContext('2d').drawImage(img, (img.naturalWidth - s) / 2, (img.naturalHeight - s) / 2, s, s, 0, 0, out, out);
        URL.revokeObjectURL(url);
        var d = c.toDataURL('image/webp', 0.85);
        if (d.indexOf('data:image/webp') !== 0) d = c.toDataURL('image/jpeg', 0.85);
        res(d);
      };
      img.onerror = function () { rej({ error: 'format' }); };
      img.src = url;
    });
  }

  /* ---------- Inventario ---------- */
  VIEWS.inventario = function () {
    loading('Inventario');
    api('products').then(function (j) {
      var rows = [];
      j.products.forEach(function (p) {
        Object.keys(p.stock).forEach(function (v) { var s = p.stock[v]; rows.push({ p: p, v: v, s: s }); });
      });
      var tracked = rows.filter(function (r) { return r.s.track; });
      var low = tracked.filter(function (r) { return r.s.available <= r.s.low; });
      var line = function (r) {
        return '<li><a class="row" href="#/producto/' + encodeURIComponent(r.p.id) + '"><span class="thumb">' + (r.p.foto ? '<img loading="lazy" src="' + esc(r.p.foto) + '" alt="">' : ico('box')) + '</span><span class="grow"><span class="t">' + esc(r.p.nombre) + (r.v ? ' · ' + esc(r.v) : '') + '</span><span class="s">' +
          (r.s.track ? r.s.stock + ' en existencia' + (r.s.reserved ? ' · ' + r.s.reserved + ' apartadas' : '') + ' · alerta en ' + r.s.low : 'Sin control de inventario') + '</span></span>' +
          (r.s.track ? '<span class="r"><span class="badge ' + (r.s.available <= r.s.low ? 'b-bad' : 'b-ok') + '">' + r.s.available + ' disp.</span></span>' : '') + ico('chev', 'chev') + '</a></li>';
      };
      shell('Inventario', '<div class="kpis"><div class="kpi"><span>Con control</span><b>' + tracked.length + '</b></div><div class="kpi' + (low.length ? ' alert' : '') + '"><span>Existencias bajas</span><b>' + low.length + '</b></div></div>' +
        (low.length ? '<h2 class="sec">Reponer pronto</h2><div class="card flush"><ul class="list">' + low.map(line).join('') + '</ul></div>' : '') +
        '<h2 class="sec">Todos</h2><div class="card flush"><ul class="list">' + rows.map(line).join('') + '</ul></div>');
    }).catch(fail);
  };

  /* ---------- Alumnas ---------- */
  VIEWS.alumnas = function () {
    loading('Alumnas');
    api('students').then(function (j) {
      CACHE.students = j.students;
      var draw = function () {
        var q = (CACHE.sq || '').toLowerCase();
        var list = j.students.filter(function (s) { return !q || (s.nombre + ' ' + s.email + ' ' + s.code).toLowerCase().indexOf(q) >= 0; });
        $('#sl').innerHTML = list.length ? '<ul class="list">' + list.map(function (s) {
          return '<li><a class="row" href="#/alumna/' + s.id + '"><span class="grow"><span class="t">' + esc(s.nombre) + '</span><span class="s">' + esc(s.email) + (s.curso ? ' · ' + esc(s.curso) : '') + '</span></span><span class="r"><span class="mono">' + esc(s.code) + '</span><br>' + (s.activo ? '<span class="badge b-ok">' + s.descuento_pct + '% activo</span>' : '<span class="badge b-off">Inactiva</span>') + '</span>' + ico('chev', 'chev') + '</a></li>';
        }).join('') + '</ul>' : '<div class="empty">No hay alumnas registradas.</div>';
      };
      shell('Alumnas <small>' + j.students.length + '</small><span class="spacer"></span><a class="btn small" href="#/alumna/nueva">' + ico('plus') + 'Registrar</a>',
        '<p class="note">Cada alumna recibe un código personal. En la tienda escribe su correo y código, y recibe un código de verificación por correo antes de ver sus precios.</p>' +
        '<div class="searchbar">' + ico('search') + '<input id="sq" type="search" placeholder="Buscar nombre, correo o código" value="' + esc(CACHE.sq || '') + '"></div><div class="card flush" id="sl"></div>');
      $('#sq').oninput = function (e) { CACHE.sq = e.target.value; draw(); };
      draw();
    }).catch(fail);
  };

  VIEWS.alumna = function (id) {
    var isNew = id === 'nueva';
    loading(isNew ? 'Registrar alumna' : 'Alumna', 'alumnas');
    (isNew ? Promise.resolve({ students: [] }) : api('students')).then(function (j) {
      var s = isNew ? { nombre: '', email: '', curso: '', activo: true, descuento_pct: 10, precios_kits: true, notas: '' } : j.students.filter(function (x) { return String(x.id) === id; })[0];
      if (!s) { shell('Alumna', '<div class="empty">No encontrada.</div>', { back: 'alumnas' }); return; }
      shell(isNew ? 'Registrar alumna' : esc(s.nombre),
        '<div class="cols"><div><div class="card">' +
        '<div class="field"><label for="sn">Nombre completo</label><input id="sn" class="in" maxlength="120" value="' + esc(s.nombre) + '"></div>' +
        '<div class="field"><label for="se">Correo</label><input id="se" class="in" type="email" maxlength="120" value="' + esc(s.email) + '"><small>Aquí llega el código de verificación al comprar.</small></div>' +
        '<div class="field"><label for="sc">Curso</label><input id="sc" class="in" maxlength="80" value="' + esc(s.curso || '') + '"></div>' +
        '<div class="field"><label for="sp">Descuento en productos sueltos (%)</label><input id="sp" class="in" inputmode="numeric" value="' + s.descuento_pct + '"></div>' +
        '<div class="switch"><span>Beneficios activos<small>Apágalo para retirar los precios de alumna.</small></span><input type="checkbox" id="sa"' + (s.activo ? ' checked' : '') + '></div>' +
        '<div class="switch"><span>Precios especiales de kits</span><input type="checkbox" id="sk"' + (s.precios_kits ? ' checked' : '') + '></div>' +
        '<div class="field"><label for="sno">Notas</label><textarea id="sno" class="in" maxlength="500">' + esc(s.notas || '') + '</textarea></div>' +
        '<button class="btn block" id="ssv">' + (isNew ? 'Registrar y generar código' : 'Guardar cambios') + '</button></div></div>' +
        (isNew ? '' : '<div><div class="card"><span class="lbl">Código personal</span><div class="mono" style="font-size:1.3rem;margin:.4rem 0" id="scode">' + esc(s.code) + '</div>' +
          '<div class="btns"><button class="btn small alt" id="scp">Copiar</button><button class="btn small alt" id="snc">Generar código nuevo</button></div>' +
          '<p class="note">Compártelo solo con la alumna. Si se comparte con otras personas, genera uno nuevo: el anterior deja de funcionar.</p></div>' +
          '<div class="card"><dl class="kv"><dt>Pedidos pagados</dt><dd>' + (s.pedidos || 0) + '</dd><dt>Registrada</dt><dd>' + esc(day(s.created_at)) + '</dd></dl></div></div>') + '</div>',
        { back: 'alumnas' });
      $('#ssv').onclick = function () {
        var btn = this; btn.disabled = true;
        api('student_save', { student: { id: isNew ? undefined : s.id, nombre: val('sn'), email: val('se'), curso: val('sc'), descuento_pct: Number(val('sp')), activo: val('sa'), precios_kits: val('sk'), notas: val('sno') } })
          .then(function (r) {
            if (isNew) { dialog('<h3>Alumna registrada</h3><p class="note">Su código personal es:</p><div class="mono" style="font-size:1.4rem;margin:.6rem 0">' + esc(r.code) + '</div><div class="btns"><button class="btn" data-close>Listo</button></div>'); go('alumna/' + r.id); }
            else { toast('Cambios guardados'); render(); }
          }).catch(function (e) { btn.disabled = false; fail(e); });
      };
      if (isNew) return;
      $('#scp').onclick = function () { (navigator.clipboard ? navigator.clipboard.writeText(s.code) : Promise.reject()).then(function () { toast('Código copiado'); }, function () { toast('Cópialo manualmente'); }); };
      $('#snc').onclick = function () {
        confirmDlg('Generar código nuevo', 'El código actual dejará de funcionar y se cerrará cualquier sesión de alumna abierta.', 'Generar').then(function (ok) {
          if (ok) api('student_new_code', { id: s.id }).then(function (r) { s.code = r.code; $('#scode').textContent = r.code; toast('Código nuevo: ' + r.code); }).catch(fail);
        });
      };
    }).catch(fail);
  };

  /* ---------- Clientes ---------- */
  VIEWS.clientes = function () {
    shell('Clientes', '<div class="searchbar">' + ico('search') + '<input id="cq" type="search" placeholder="Buscar nombre, correo o teléfono" value="' + esc(CACHE.cq || '') + '"></div><div class="card flush" id="cl"><div class="empty">Cargando…</div></div>');
    var load = function () {
      api('customers', { q: CACHE.cq || '' }).then(function (j) {
        $('#cl').innerHTML = j.customers.length ? '<ul class="list">' + j.customers.map(function (c) {
          return '<li><a class="row" href="#/cliente/' + c.id + '"><span class="grow"><span class="t">' + esc(c.nombre || c.email || 'Cliente') + '</span><span class="s">' + esc(c.email || '') + (c.telefono ? ' · ' + esc(c.telefono) : '') + '</span></span><span class="r">' + money(c.gastado) + '<br><small>' + c.pedidos + ' pedido(s)</small></span>' + ico('chev', 'chev') + '</a></li>';
        }).join('') + '</ul>' : '<div class="empty">Aún no hay clientes.</div>';
      }).catch(fail);
    };
    var t; $('#cq').oninput = function (e) { CACHE.cq = e.target.value; clearTimeout(t); t = setTimeout(load, 300); };
    load();
  };
  VIEWS.cliente = function (id) {
    loading('Cliente', 'clientes');
    api('customer', { id: Number(id) }).then(function (j) {
      var c = j.customer;
      shell(esc(c.nombre || c.email || 'Cliente'), '<div class="card"><dl class="kv"><dt>Correo</dt><dd>' + (c.email ? '<a href="mailto:' + esc(c.email) + '">' + esc(c.email) + '</a>' : '—') + '</dd><dt>Teléfono</dt><dd>' + esc(c.telefono || '—') + '</dd><dt>Desde</dt><dd>' + esc(day(c.created_at)) + '</dd></dl></div>' +
        '<h2 class="sec">Pedidos</h2><div class="card flush">' + (j.orders.length ? '<ul class="list">' + j.orders.map(orderRow).join('') + '</ul>' : '<div class="empty">Sin pedidos.</div>') + '</div>', { back: 'clientes' });
    }).catch(fail);
  };

  /* ---------- Descuentos ---------- */
  VIEWS.descuentos = function () {
    loading('Descuentos');
    Promise.all([api('products'), api('students')]).then(function (r) {
      var kits = r[0].products.filter(function (p) { return p.alumna != null; });
      var act = r[1].students.filter(function (s) { return s.activo; }).length;
      shell('Descuentos', '<div class="card"><b>Beneficio de alumnas</b><p class="note">Las alumnas verificadas reciben su % de descuento (10% por defecto) en productos sueltos y el precio especial en kits. El precio se calcula en el servidor y es el mismo en el carrito y en Stripe.</p>' +
        '<dl class="kv"><dt>Alumnas con beneficio activo</dt><dd>' + act + '</dd><dt>Productos con precio de alumna</dt><dd>' + kits.length + '</dd></dl><div class="btns"><a class="btn small alt" href="#/alumnas">Administrar alumnas</a></div></div>' +
        '<h2 class="sec">Precios especiales de alumna</h2><div class="card flush">' + (kits.length ? '<ul class="list">' + kits.map(function (p) {
          return '<li><a class="row" href="#/producto/' + encodeURIComponent(p.id) + '"><span class="grow"><span class="t">' + esc(p.nombre) + '</span><span class="s">Regular ' + money(p.precio * 100) + '</span></span><span class="r">' + money(p.alumna * 100) + '<br><small>ahorra ' + money((p.precio - p.alumna) * 100) + '</small></span>' + ico('chev', 'chev') + '</a></li>';
        }).join('') + '</ul>' : '<div class="empty">Ningún producto tiene precio especial.</div>') + '</div>');
    }).catch(fail);
  };

  /* ---------- Entregas ---------- */
  VIEWS.entregas = function () {
    loading('Entregas');
    Promise.all([api('orders', { status: 'entregas', modo: 'entrega' }), api('settings')]).then(function (r) {
      var e = r[1].settings.entrega || {};
      shell('Entregas', '<div class="card"><dl class="kv"><dt>Pedido mínimo</dt><dd>' + money(e.minimo_cents) + '</dd><dt>Costo de entrega</dt><dd>' + (e.costo_cents ? money(e.costo_cents) : 'Gratis') + '</dd><dt>Zona</dt><dd>' + esc(e.zonas || '') + '</dd><dt>ZIPs</dt><dd>' + esc((e.zips || []).join(', ')) + '</dd></dl><div class="btns"><a class="btn small alt" href="#/ajustes">Cambiar</a></div></div>' +
        '<h2 class="sec">Entregas pendientes</h2><div class="card flush">' + (r[0].orders.length ? '<ul class="list">' + r[0].orders.map(orderRow).join('') + '</ul>' : '<div class="empty">No hay entregas pendientes.</div>') + '</div>');
    }).catch(fail);
  };

  /* ---------- Reportes ---------- */
  VIEWS.reportes = function (arg) {
    var days = Number(arg) || 30;
    loading('Reportes');
    api('reports', { days: days }).then(function (r) {
      var max = Math.max.apply(null, r.by_day.map(function (d) { return d.total; }).concat([1]));
      var t = r.totals;
      shell('Reportes', '<div class="tabs">' + [7, 30, 90, 365].map(function (n) { return '<button data-d="' + n + '" aria-pressed="' + (n === days) + '">' + (n === 365 ? '12 meses' : n + ' días') + '</button>'; }).join('') + '</div>' +
        '<div class="kpis"><div class="kpi"><span>Ventas</span><b>' + money(t.total) + '</b></div><div class="kpi"><span>Pedidos</span><b>' + t.pedidos + '</b></div><div class="kpi"><span>Ticket promedio</span><b>' + money(t.pedidos ? Math.round(t.total / t.pedidos) : 0) + '</b></div><div class="kpi"><span>Reembolsos</span><b>' + money(t.reembolsos) + '</b></div></div>' +
        '<div class="card"><b>Ventas por día</b>' + (r.by_day.length ? '<div class="bars">' + r.by_day.map(function (d) { return '<i style="height:' + Math.max(2, Math.round(d.total / max * 100)) + '%" title="' + esc(d.dia + ': ' + money(d.total)) + '"></i>'; }).join('') + '</div><small style="color:var(--gray)">' + esc(r.by_day[0].dia) + ' – ' + esc(r.by_day[r.by_day.length - 1].dia) + '</small>' : '<div class="empty">Sin ventas en este periodo.</div>') + '</div>' +
        '<div class="cols"><div class="card"><b>Más vendidos</b><div class="lines" style="margin-top:.4rem">' + (r.top.length ? r.top.map(function (x) { return '<div class="ln"><span>' + esc(x.nombre) + '<small>' + x.unidades + ' unidades</small></span><b>' + money(x.total) + '</b></div>'; }).join('') : '<div class="ln"><span>—</span></div>') + '</div></div>' +
        '<div class="card"><b>Por canal y método</b><div class="lines" style="margin-top:.4rem">' + (r.by_source.length ? r.by_source.map(function (x) { return '<div class="ln"><span>' + esc(SRC[x.source] || x.source) + '<small>' + esc(METH[x.payment_method] || x.payment_method || '—') + ' · ' + x.pedidos + ' pedido(s)</small></span><b>' + money(x.total) + '</b></div>'; }).join('') : '<div class="ln"><span>—</span></div>') + '</div>' +
        '<dl class="kv" style="margin-top:.8rem"><dt>Impuestos cobrados</dt><dd>' + money(t.tax) + '</dd><dt>Descuentos de alumnas</dt><dd>' + money(t.descuentos) + '</dd></dl></div></div>');
      $$('[data-d]').forEach(function (b) { b.onclick = function () { go('reportes/' + b.getAttribute('data-d')); }; });
    }).catch(fail);
  };

  /* ---------- Ajustes ---------- */
  VIEWS.ajustes = function () {
    loading('Ajustes');
    api('settings').then(function (j) {
      var s = j.settings, e = s.entrega || {};
      shell('Ajustes', '<div class="cols"><div>' +
        '<h2 class="sec">Tienda</h2><div class="card">' +
        '<div class="switch"><span>Pagos con tarjeta en la tienda<small>Si lo apagas, solo queda el pedido por WhatsApp.</small></span><input type="checkbox" id="g1"' + (s.pago_en_linea !== false ? ' checked' : '') + '></div>' +
        '<div class="switch"><span>Mostrar categoría Regalos</span><input type="checkbox" id="g2"' + (s.mostrar_navidad !== false ? ' checked' : '') + '></div>' +
        '<div class="field" style="margin-top:.6rem"><label for="g3">Minutos para completar el pago</label><input id="g3" class="in" inputmode="numeric" value="' + esc(s.reserva_minutos || 30) + '"><small>Entre 30 y 120. Las existencias quedan apartadas durante ese tiempo.</small></div>' +
        '<div class="field"><label for="g4">Correo para avisos de pedidos</label><input id="g4" class="in" type="email" value="' + esc(s.aviso_email || '') + '"></div></div>' +
        '<h2 class="sec">Entrega local</h2><div class="card">' +
        '<div class="grid2"><div class="field"><label for="e1">Pedido mínimo ($)</label><input id="e1" class="in" inputmode="decimal" value="' + ((e.minimo_cents || 0) / 100).toFixed(2) + '"></div><div class="field"><label for="e2">Costo de entrega ($)</label><input id="e2" class="in" inputmode="decimal" value="' + ((e.costo_cents || 0) / 100).toFixed(2) + '"><small>0 = gratis</small></div></div>' +
        '<div class="field"><label for="e3">ZIPs autorizados</label><textarea id="e3" class="in">' + esc((e.zips || []).join(', ')) + '</textarea></div>' +
        '<div class="field"><label for="e4">Zona (texto)</label><input id="e4" class="in" value="' + esc(e.zonas || '') + '"></div><div class="field"><label for="e5">Zona (inglés)</label><input id="e5" class="in" value="' + esc(e.zonas_en || '') + '"></div></div>' +
        '<h2 class="sec">Academia</h2><div class="card">' +
        '<div class="switch"><span>Pagos de cursos en línea</span><input type="checkbox" id="a1"' + (s.pagos_cursos_en_linea !== false ? ' checked' : '') + '></div>' +
        '<div class="switch"><span>Cobrar impuesto en cursos<small>Pendiente de confirmar con tu contador. Apagado por defecto.</small></span><input type="checkbox" id="a2"' + (s.cursos_cobrar_impuesto ? ' checked' : '') + '></div>' +
        '<div class="field" style="margin-top:.6rem"><label for="a3">Política de cancelación y reembolso (español)</label><textarea id="a3" class="in" rows="6">' + esc(s.politica_cursos || '') + '</textarea><small>Se muestra antes de pagar un curso. Mientras esté vacía, el pago en línea de cursos queda bloqueado.</small></div>' +
        '<div class="field"><label for="a4">Política (inglés)</label><textarea id="a4" class="in" rows="6">' + esc(s.politica_cursos_en || '') + '</textarea></div></div>' +
        '<button class="btn block" id="gsv">Guardar ajustes</button></div>' +
        '<div><h2 class="sec">Mi cuenta</h2><div class="card"><dl class="kv"><dt>Usuario</dt><dd>' + esc(ME.username) + '</dd><dt>Stripe</dt><dd>' + (INFO.stripe_test ? 'Sandbox (pruebas)' : (INFO.stripe ? 'Activo' : 'Desactivado')) + '</dd><dt>Correo</dt><dd>' + (INFO.email ? 'Configurado' : 'Sin configurar') + '</dd></dl>' +
        '<div class="field" style="margin-top:.8rem"><label for="p1">Contraseña actual</label><input id="p1" class="in" type="password" autocomplete="current-password"></div>' +
        '<div class="field"><label for="p2">Contraseña nueva (mínimo 10 caracteres)</label><input id="p2" class="in" type="password" autocomplete="new-password"></div>' +
        '<div class="btns"><button class="btn small alt" id="pcg">Cambiar contraseña</button><button class="btn small alt" id="lo">' + ico('out') + 'Cerrar sesión</button></div></div></div></div>');

      $('#gsv').onclick = function () {
        var payload = {
          pago_en_linea: val('g1'), mostrar_navidad: val('g2'), reserva_minutos: Number(val('g3')), aviso_email: val('g4'),
          entrega: { minimo: val('e1'), costo: val('e2'), zips: val('e3'), zonas: val('e4'), zonas_en: val('e5') },
          pagos_cursos_en_linea: val('a1'), cursos_cobrar_impuesto: val('a2'), politica_cursos: val('a3'), politica_cursos_en: val('a4')
        };
        var sens = [];
        if (payload.pago_en_linea !== (s.pago_en_linea !== false)) sens.push(payload.pago_en_linea ? 'activar pagos con tarjeta en la tienda' : 'desactivar pagos con tarjeta en la tienda');
        if (payload.cursos_cobrar_impuesto !== !!s.cursos_cobrar_impuesto) sens.push(payload.cursos_cobrar_impuesto ? 'cobrar impuesto en cursos' : 'dejar de cobrar impuesto en cursos');
        if (Math.round(Number(payload.entrega.costo) * 100) !== (e.costo_cents || 0) || Math.round(Number(payload.entrega.minimo) * 100) !== (e.minimo_cents || 0)) sens.push('cambiar montos de entrega');
        var save = function () { api('settings_save', { settings: payload }).then(function () { toast('Ajustes guardados'); render(); }).catch(fail); };
        if (sens.length) confirmDlg('Confirmar cambios', 'Vas a ' + sens.join(', ') + '. Se aplica de inmediato.', 'Guardar').then(function (ok) { if (ok) save(); });
        else save();
      };
      $('#pcg').onclick = function () {
        api('change_password', { current: $('#p1').value, next: $('#p2').value }).then(function () { toast('Contraseña cambiada. Inicia sesión otra vez.'); ME = null; renderLogin(); }).catch(fail);
      };
      $('#lo').onclick = function () { api('logout').then(function () { ME = null; renderLogin(); }).catch(fail); };
    }).catch(fail);
  };

  /* ---------- Historial ---------- */
  VIEWS.historial = function () {
    loading('Historial de cambios');
    api('audit', { limit: 200 }).then(function (j) {
      shell('Historial de cambios', '<div class="card"><div class="lines">' + (j.log.length ? j.log.map(function (h) {
        var link = h.entity === 'order' ? '#/pedido/' + h.entity_id : h.entity === 'product' ? '#/producto/' + encodeURIComponent(h.entity_id) : h.entity === 'student' ? '#/alumna/' + h.entity_id : '';
        var line = histLine(h);
        return link ? line.replace('<span>', '<span><a href="' + link + '">' + esc(h.entity === 'order' ? 'Pedido ' + h.entity_id : h.entity_id) + '</a> · ') : line;
      }).join('') : '<div class="ln"><span>Sin registros.</span></div>') + '</div></div>');
    }).catch(fail);
  };

  /* ---------- Academia (se conecta en la etapa 4) ---------- */
  VIEWS.academia = function (arg) {
    if (window.ILAcademy) return window.ILAcademy(arg, { api: api, shell: shell, esc: esc, ico: ico, money: money, dt: dt, day: day, toast: toast, fail: fail, dialog: dialog, confirmDlg: confirmDlg, go: go, val: val, $: $, $$: $$, histLine: histLine, render: render });
    shell('Academia', '<div class="empty">La sección de academia (cursos, fechas, cupos, inscripciones y pagos) se activa en la siguiente etapa.</div>');
  };

  // Estilos solo para el panel móvil (secciones en inicio)
  var st = document.createElement('style');
  st.textContent = '@media (min-width:900px){.only-mobile{display:none}}';
  document.head.appendChild(st);

  boot();
})();
