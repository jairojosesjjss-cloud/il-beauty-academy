/* Panel IL Beauty — sección Academia: cursos, grupos (fechas, horarios, cupos), inscripciones y pagos. */
(function () {
  'use strict';
  var ES = {
    pending_payment: 'Pago pendiente', processing_payment: 'Procesando pago', reserved: 'Apartado', paid: 'Pagado completo',
    expired: 'Expirado', cancelled: 'Cancelada', refunded: 'Reembolsada', payment_failed: 'Pago fallido'
  };
  var KIND = { deposito: 'Apartado', completo: 'Pago completo', saldo: 'Saldo', reembolso: 'Reembolso' };
  var METH = { stripe: 'Stripe', efectivo: 'Efectivo', tarjeta: 'Tarjeta (terminal)', zelle: 'Zelle', otro: 'Otro' };
  var SRC = { online: 'En línea', presencial: 'Presencial', whatsapp: 'WhatsApp' };
  var ERR = {
    full: 'El grupo está lleno.', below_used: 'No puedes dejar menos cupos que alumnas inscritas.', already_enrolled: 'Esa alumna ya está inscrita en este grupo.',
    no_balance: 'No hay saldo pendiente.', link_paid: 'El link anterior ya se pagó. Recarga la página.', status: 'No se puede hacer en el estado actual.',
    fechas: 'Escribe las fechas.', capacidad: 'La capacidad debe ser entre 1 y 100.', inicio: 'Fecha de inicio no válida.', deposito: 'El apartado debe ser menor que el precio.',
    session: 'Grupo no válido.', course: 'Curso no válido.', stripe_disabled: 'Stripe no está configurado.', amount: 'Monto no válido.', password: 'La contraseña no es correcta.',
    payment_method: 'Elige el método de pago.', email: 'Correo no válido.', nombre: 'Escribe el nombre completo.', precio: 'Precio no válido.', transition: 'No se puede cambiar a ese estado.'
  };
  var H;
  function badge(s) { return '<span class="badge b-' + H.esc(s) + '">' + H.esc(ES[s] || s) + '</span>'; }
  function fail(e) { if (e && ERR[e.error]) H.toast(ERR[e.error] + (e.max != null ? ' Máximo ' + H.money(e.max) + '.' : ''), true); else H.fail(e); }
  function api(a, d) { return H.api(a, d); }
  function seats(s) { var free = s.capacidad - s.usados; return '<span class="badge ' + (free <= 0 ? 'b-bad' : free === 1 ? 'b-reserved' : 'b-ok') + '">' + s.usados + '/' + s.capacidad + ' cupos</span>'; }
  function eRow(e) {
    var saldo = e.precio_cents - e.pagado_cents;
    return '<li><a class="row" href="#/academia/inscripcion/' + e.id + '"><span class="grow"><span class="t">' + H.esc(e.nombre) + '</span><span class="s">' + H.esc(e.number || '') + ' · ' + H.esc(e.curso || '') + (e.grupo ? ' · ' + H.esc(e.grupo) : '') + '</span></span>' +
      '<span class="r">' + H.money(e.pagado_cents) + (saldo > 0 && e.status === 'reserved' ? '<br><small style="color:var(--bad)">saldo ' + H.money(saldo) + '</small>' : '') + '<br>' + badge(e.status) + '</span>' + H.ico('chev', 'chev') + '</a></li>';
  }

  var V = {};

  V.home = function () {
    H.shell('Academia', '<div class="empty">Cargando…</div>');
    api('ac_overview').then(function (d) {
      var f = d.flags, t = d.totals;
      var warn = '';
      if (!f.politica) warn += '<a class="note bad" style="display:block;text-decoration:none" href="#/ajustes">Falta la política de cancelación y reembolso. Mientras no la escribas en Ajustes, el pago de cursos en línea está bloqueado (WhatsApp sigue funcionando).</a>';
      if (!f.pagos) warn += '<div class="note warn">Los pagos de cursos en línea están apagados en Ajustes.</div>';
      if (d.revisar) warn += '<a class="note bad" style="display:block;text-decoration:none" href="#/academia/inscripciones/activas">' + d.revisar + ' inscripción(es) necesitan revisión.</a>';
      var courses = d.courses.map(function (c) {
        return '<div class="card flush"><a class="row" href="#/academia/curso/' + encodeURIComponent(c.id) + '"><span class="grow"><span class="t">' + H.esc(c.nombre) + (c.activo ? '' : ' <span class="badge b-off">Oculto</span>') + '</span><span class="s">' + H.money(c.precio_cents) + (c.deposito_cents ? ' · apartado ' + H.money(c.deposito_cents) : ' · sin apartado') + '</span></span><span class="r"><small>Editar</small></span>' + H.ico('chev', 'chev') + '</a>' +
          '<ul class="list" style="border-top:1px solid var(--line)">' + (c.sesiones.length ? c.sesiones.map(function (s) {
            return '<li><a class="row" href="#/academia/grupo/' + s.id + '">' + H.ico('cal') + '<span class="grow"><span class="t">' + H.esc(s.nombre) + (s.activo ? '' : ' · oculto') + '</span><span class="s">' + H.esc(s.fechas) + (s.horario ? ' · ' + H.esc(s.horario) : '') + '</span></span><span class="r">' + seats(s) + '<br><small>' + s.pagadas + ' pagadas · ' + s.apartadas + ' apartadas</small></span>' + H.ico('chev', 'chev') + '</a></li>';
          }).join('') : '<li><div class="row" style="cursor:default"><span class="grow"><span class="s">Sin grupos. Las fechas de la página no se publican para pago hasta que crees el grupo aquí.</span></span></div></li>') +
          '<li><a class="row" href="#/academia/grupo/nuevo/' + encodeURIComponent(c.id) + '">' + H.ico('plus') + '<span class="grow"><span class="t">Agregar grupo</span></span></a></li></ul></div>';
      }).join('');
      H.shell('Academia <span class="spacer"></span><a class="btn small" href="#/academia/nueva">' + H.ico('plus') + 'Inscribir alumna</a>',
        warn +
        '<div class="kpis"><div class="kpi"><span>Inscritas activas</span><b>' + t.activas + '</b></div><div class="kpi"><span>Cobrado en cursos</span><b>' + H.money(t.cobrado) + '</b></div>' +
        '<div class="kpi"><span>Apartados cobrados</span><b>' + H.money(t.depositos) + '</b></div><div class="kpi' + (t.saldo ? ' alert' : '') + '"><span>Saldos pendientes</span><b>' + H.money(t.saldo) + '</b></div></div>' +
        '<div class="tabs"><button onclick="location.hash=\'/academia/inscripciones/activas\'">Inscripciones</button><button onclick="location.hash=\'/academia/inscripciones/saldo\'">Con saldo</button><button onclick="location.hash=\'/academia/inscripciones/todas\'">Historial</button></div>' +
        '<div class="cols"><div><h2 class="sec">Cursos y grupos</h2>' + courses + '</div>' +
        '<div><h2 class="sec">Saldos pendientes</h2><div class="card flush">' + (d.pendientes.length ? '<ul class="list">' + d.pendientes.map(eRow).join('') + '</ul>' : '<div class="empty">Sin saldos pendientes.</div>') + '</div></div></div>' +
        '<button class="btn fab" onclick="location.hash=\'/academia/nueva\'">' + H.ico('plus') + 'Inscribir</button>');
    }).catch(fail);
  };

  V.curso = function (id) {
    H.shell('Curso', '<div class="empty">Cargando…</div>', { back: 'academia' });
    api('ac_overview').then(function (d) {
      var c = d.courses.filter(function (x) { return x.id === id; })[0];
      if (!c) return H.shell('Curso', '<div class="empty">No encontrado.</div>', { back: 'academia' });
      H.shell(H.esc(c.nombre), '<div class="card"><div class="grid2"><div class="field"><label for="cp">Precio del curso ($)</label><input id="cp" class="in" inputmode="decimal" value="' + (c.precio_cents / 100).toFixed(2) + '"></div>' +
        '<div class="field"><label for="cd">Apartado ($)</label><input id="cd" class="in" inputmode="decimal" placeholder="Sin apartado" value="' + (c.deposito_cents ? (c.deposito_cents / 100).toFixed(2) : '') + '"></div></div>' +
        '<div class="switch"><span>Inscripción en línea visible<small>Si lo apagas, la página del curso solo muestra WhatsApp.</small></span><input type="checkbox" id="ca"' + (c.activo ? ' checked' : '') + '></div>' +
        '<p class="note">El precio cambia lo que se cobra en línea desde ese momento. Las inscripciones existentes conservan su precio. Recuerda actualizar también el texto de la página del curso.</p>' +
        '<button class="btn block" id="cs">Guardar</button></div>', { back: 'academia' });
      H.$('#cs').onclick = function () {
        var p = Number(H.val('cp')), dep = H.val('cd');
        var save = function () { api('ac_course_save', { course: { id: c.id, precio: p, deposito: dep, activo: H.val('ca') } }).then(function () { H.toast('Curso guardado'); H.go('academia'); }).catch(fail); };
        var changed = Math.round(p * 100) !== c.precio_cents || (dep === '' ? null : Math.round(Number(dep) * 100)) !== c.deposito_cents;
        if (changed) H.confirmDlg('Cambiar precio del curso', 'Nuevo precio ' + H.money(Math.round(p * 100)) + (dep ? ' con apartado de ' + H.money(Math.round(Number(dep) * 100)) : ' sin apartado') + '. Se aplica de inmediato a los pagos en línea.', 'Guardar').then(function (ok) { if (ok) save(); });
        else save();
      };
    }).catch(fail);
  };

  V.grupo = function (arg) {
    var parts = arg.split('/'), isNew = parts[0] === 'nuevo';
    H.shell('Grupo', '<div class="empty">Cargando…</div>', { back: 'academia' });
    Promise.all([api('ac_overview'), isNew ? Promise.resolve({ enrollments: [] }) : api('ac_enrollments', { session_id: Number(parts[0]), status: '' })]).then(function (r) {
      var d = r[0], s = null, c = null;
      d.courses.forEach(function (x) { x.sesiones.forEach(function (y) { if (String(y.id) === parts[0]) { s = y; c = x; } }); });
      if (isNew) { c = d.courses.filter(function (x) { return x.id === parts[1]; })[0]; s = { nombre: '', nombre_en: '', fechas: '', fechas_en: '', horario: '', horario_en: '', inicio: '', capacidad: 4, activo: true, notas: '', usados: 0 }; }
      if (!c || !s) return H.shell('Grupo', '<div class="empty">No encontrado.</div>', { back: 'academia' });
      var list = r[1].enrollments;
      H.shell((isNew ? 'Nuevo grupo' : H.esc(s.nombre)) + ' <small>' + H.esc(c.nombre) + '</small>',
        '<div class="cols"><div><div class="card">' +
        '<p class="note">Escribe el nombre, las fechas y los horarios tal como están confirmados, en español y en inglés. Así se muestran a la alumna antes de pagar. Si un campo en inglés queda vacío, se muestra el texto en español.</p>' +
        '<div class="grid2"><div class="field"><label for="gn">Nombre del grupo (español)</label><input id="gn" class="in" maxlength="80" placeholder="Ej. Grupo 1 · Febrero" value="' + H.esc(s.nombre) + '"></div>' +
        '<div class="field"><label for="gne">Nombre del grupo (inglés)</label><input id="gne" class="in" maxlength="80" placeholder="Ej. Group 1 · February" value="' + H.esc(s.nombre_en || '') + '"></div></div>' +
        '<div class="field"><label for="gf">Fechas (español)</label><input id="gf" class="in" maxlength="200" placeholder="Ej. Lun 15 · Mar 16 · Mié 17 de febrero" value="' + H.esc(s.fechas) + '"></div>' +
        '<div class="field"><label for="gfe">Fechas (inglés)</label><input id="gfe" class="in" maxlength="200" value="' + H.esc(s.fechas_en || '') + '"></div>' +
        '<div class="grid2"><div class="field"><label for="gh">Horario</label><input id="gh" class="in" maxlength="200" value="' + H.esc(s.horario || '') + '"></div><div class="field"><label for="ghe">Horario (inglés)</label><input id="ghe" class="in" maxlength="200" value="' + H.esc(s.horario_en || '') + '"></div></div>' +
        '<div class="grid2"><div class="field"><label for="gi">Primer día de clase</label><input id="gi" class="in" type="date" value="' + H.esc(s.inicio ? String(s.inicio).slice(0, 10) : '') + '"><small>Desde ese día se cierra la inscripción en línea.</small></div>' +
        '<div class="field"><label for="gc">Cupos</label><input id="gc" class="in" inputmode="numeric" value="' + s.capacidad + '"><small>' + s.usados + ' ocupados</small></div></div>' +
        '<div class="switch"><span>Visible para inscripción en línea</span><input type="checkbox" id="ga"' + (s.activo !== false ? ' checked' : '') + '></div>' +
        '<div class="field" style="margin-top:.6rem"><label for="gno">Notas internas</label><textarea id="gno" class="in" maxlength="500">' + H.esc(s.notas || '') + '</textarea></div>' +
        '<button class="btn block" id="gs">' + (isNew ? 'Crear grupo' : 'Guardar grupo') + '</button></div></div>' +
        (isNew ? '' : '<div><h2 class="sec">Alumnas del grupo</h2><div class="card flush">' + (list.length ? '<ul class="list">' + list.map(eRow).join('') + '</ul>' : '<div class="empty">Sin inscripciones.</div>') + '</div>' +
          '<a class="btn alt block" href="#/academia/nueva/' + s.id + '">' + H.ico('plus') + 'Inscribir en este grupo</a></div>') + '</div>', { back: 'academia' });
      H.$('#gs').onclick = function () {
        var body = { session: { id: isNew ? undefined : s.id, course_id: c.id, nombre: H.val('gn'), nombre_en: H.val('gne'), fechas: H.val('gf'), fechas_en: H.val('gfe'), horario: H.val('gh'), horario_en: H.val('ghe'), inicio: H.val('gi'), capacidad: Number(H.val('gc')), activo: H.val('ga'), notas: H.val('gno') } };
        api('ac_session_save', body).then(function (x) { H.toast(isNew ? 'Grupo creado' : 'Grupo guardado'); H.go('academia/grupo/' + x.id); }).catch(function (e) { if (e && e.error === 'below_used') H.toast('Hay ' + e.used + ' alumnas inscritas; no puedes dejar menos cupos.', true); else fail(e); });
      };
    }).catch(fail);
  };

  V.inscripciones = function (tab) {
    tab = tab || 'activas';
    var tabs = [['activas', 'Activas'], ['saldo', 'Con saldo'], ['paid', 'Pagadas'], ['cancelled', 'Canceladas'], ['refunded', 'Reembolsadas'], ['todas', 'Historial']];
    H.shell('Inscripciones', '<div class="searchbar">' + H.ico('search') + '<input id="eq" type="search" placeholder="Buscar nombre, correo, teléfono o número"></div>' +
      '<div class="tabs">' + tabs.map(function (t) { return '<button data-t="' + t[0] + '" aria-pressed="' + (t[0] === tab) + '">' + t[1] + '</button>'; }).join('') + '</div><div class="card flush" id="el"><div class="empty">Cargando…</div></div>', { back: 'academia' });
    H.$$('[data-t]').forEach(function (b) { b.onclick = function () { H.go('academia/inscripciones/' + b.getAttribute('data-t')); }; });
    var load = function () {
      api('ac_enrollments', { status: tab === 'todas' ? '' : tab, q: H.val('eq') }).then(function (j) {
        H.$('#el').innerHTML = j.enrollments.length ? '<ul class="list">' + j.enrollments.map(eRow).join('') + '</ul>' : '<div class="empty">Sin inscripciones.</div>';
      }).catch(fail);
    };
    var t; H.$('#eq').oninput = function () { clearTimeout(t); t = setTimeout(load, 300); };
    load();
  };

  V.inscripcion = function (id) {
    H.shell('Inscripción', '<div class="empty">Cargando…</div>', { back: 'academia' });
    api('ac_enrollment', { id: Number(id) }).then(function (d) {
      var e = d.enrollment, s = d.session, c = d.course, saldo = e.precio_cents - e.pagado_cents;
      var active = e.status === 'reserved' || e.status === 'paid';
      var refunded = {};
      d.payments.forEach(function (p) { var m = p.kind === 'reembolso' && /^pago#(\d+)/.exec(p.note || ''); if (m) refunded[m[1]] = (refunded[m[1]] || 0) - p.amount_cents; });
      var link = d.links.filter(function (l) { return l.status === 'open'; })[0];
      H.shell(H.esc(e.nombre) + ' ' + badge(e.status) + ' <small>' + H.esc(e.number) + '</small>',
        (e.review_reason ? '<div class="note bad">' + H.ico('alert') + ' ' + H.esc(e.review_reason) + '</div>' : '') +
        (e.status === 'processing_payment' ? '<div class="note warn">El pago está en proceso. La inscripción se confirma cuando Stripe lo complete.</div>' : '') +
        '<div class="cols"><div>' +
        '<div class="card"><b>' + H.esc(c.nombre) + '</b><dl class="kv" style="margin-top:.5rem"><dt>Grupo</dt><dd>' + H.esc(s.nombre) + '</dd><dt>Fechas</dt><dd>' + H.esc(s.fechas) + '</dd>' + (s.horario ? '<dt>Horario</dt><dd>' + H.esc(s.horario) + '</dd>' : '') +
        '<dt>Plan</dt><dd>' + (e.plan === 'deposito' ? 'Apartado' : 'Pago completo') + '</dd><dt>Canal</dt><dd>' + H.esc(SRC[e.source] || e.source) + '</dd>' +
        (e.politica_at ? '<dt>Política aceptada</dt><dd>' + H.esc(H.dt(e.politica_at)) + '</dd>' : '') + '</dl>' +
        '<div class="lines" style="margin-top:.6rem"><div class="ln"><span>Precio del curso</span><span>' + H.money(e.precio_cents) + '</span></div><div class="ln"><span>Pagado</span><span>' + H.money(e.pagado_cents) + '</span></div></div>' +
        '<div class="total"><span>Saldo pendiente</span><span>' + H.money(Math.max(0, saldo)) + '</span></div>' +
        (active && d.sessions.length > 1 ? '<div class="btns"><button class="btn small alt" id="mv">Cambiar de grupo</button></div>' : '') + '</div>' +
        (active && saldo > 0 ? '<div class="card"><b>Cobrar saldo</b><div class="btns"><button class="btn small" id="pay">' + H.ico('wallet') + 'Registrar pago</button><button class="btn small alt" id="lnk">' + (link ? 'Generar link nuevo' : 'Link de pago con Stripe') + '</button></div>' +
          (link ? '<div class="note" style="word-break:break-all">Link activo por ' + H.money(link.amount_cents) + ' · vence ' + H.esc(H.dt(link.expires_at)) + '<br><a href="' + H.esc(link.url) + '" target="_blank" rel="noopener">' + H.esc(link.url.slice(0, 60)) + '…</a></div><div class="btns"><button class="btn small alt" id="lcp">Copiar link</button>' + (e.telefono ? '<a class="btn small alt" target="_blank" rel="noopener" id="lwa">Enviar por WhatsApp</a>' : '') + '</div>' : '') + '</div>' : '') +
        '<div class="card"><b>Pagos</b><div class="lines" style="margin-top:.4rem">' + (d.payments.length ? d.payments.map(function (p) {
          var can = p.amount_cents > 0 && (p.amount_cents - (refunded[p.id] || 0)) > 0;
          return '<div class="ln"><span>' + H.esc(KIND[p.kind] || p.kind) + ' · ' + H.esc(METH[p.method] || p.method) + '<small>' + H.esc(H.dt(p.at)) + (p.actor ? ' · ' + H.esc(p.actor) : '') + (p.note ? ' · ' + H.esc(p.note) : '') + '</small>' +
            (can ? '<button class="btn small alt" style="margin-top:.35rem;min-height:30px" data-rf="' + p.id + '" data-max="' + (p.amount_cents - (refunded[p.id] || 0)) + '" data-m="' + H.esc(p.method) + '">Reembolsar…</button>' : '') + '</span><b>' + H.money(p.amount_cents) + '</b></div>';
        }).join('') : '<div class="ln"><span>Sin pagos.</span></div>') + '</div></div>' +
        '</div><div>' +
        '<div class="card"><b>Alumna</b><dl class="kv" style="margin-top:.5rem"><dt>Correo</dt><dd><a href="mailto:' + H.esc(e.email) + '">' + H.esc(e.email) + '</a></dd><dt>Teléfono</dt><dd>' + (e.telefono ? '<a href="tel:' + H.esc(e.telefono) + '">' + H.esc(e.telefono) + '</a>' : '—') + '</dd><dt>Inscrita</dt><dd>' + H.esc(H.dt(e.created_at)) + '</dd></dl>' +
        (e.telefono ? '<div class="btns"><a class="btn small alt" target="_blank" rel="noopener" href="https://wa.me/' + H.esc(waNum(e.telefono)) + '">WhatsApp</a></div>' : '') + '</div>' +
        '<div class="card"><b>Beneficios en la tienda</b>' + (d.student ? '<p class="note">Código <span class="mono">' + H.esc(d.student.code) + '</span> · ' + (d.student.activo ? d.student.descuento_pct + '% activo' : 'inactivo') + '</p><div class="btns"><a class="btn small alt" href="#/alumna/' + d.student.id + '">Administrar</a>' + (!d.student.activo && active ? '<button class="btn small" id="bn">Activar</button>' : '') + '</div>'
          : (active ? '<p class="note">Activa su código personal para comprar en la tienda con precio de alumna.</p><div class="btns"><button class="btn small" id="bn">Activar beneficios</button></div>' : '<p class="note">Disponible cuando la inscripción esté pagada o apartada.</p>')) + '</div>' +
        '<div class="card"><b>Correos</b><div class="lines" style="margin-top:.4rem">' + (d.emails.length ? d.emails.map(function (m) {
          return '<div class="ln"><span>' + (m.kind === 'enrollment_owner' ? 'Aviso a la academia' : 'Confirmación a la alumna') + '<small>' + H.esc(m.to_addr) + ' · ' + H.esc(H.dt(m.at)) + '</small></span><span class="badge b-' + (m.status === 'sent' ? 'ok' : 'bad') + '">' + H.esc(m.status === 'sent' ? 'Enviado' : m.status === 'not_configured' ? 'Sin configurar' : m.status) + '</span></div>';
        }).join('') : '<div class="ln"><span>Sin correos.</span></div>') + '</div>' + (active ? '<div class="btns"><button class="btn small alt" id="rs">Enviar confirmación</button></div>' : '') + '</div>' +
        '<div class="card"><b>Historial</b><div class="lines" style="margin-top:.4rem">' + (d.history.length ? d.history.map(H.histLine).join('') : '<div class="ln"><span>Sin cambios.</span></div>') + '</div></div>' +
        (['reserved', 'paid', 'pending_payment', 'processing_payment'].indexOf(e.status) >= 0 ? '<div class="btns"><button class="btn small danger" id="cx">Cancelar inscripción…</button></div>' : '') +
        '</div></div>', { back: 'academia' });

      var R = function () { H.render(); };
      if (H.$('#pay')) H.$('#pay').onclick = function () {
        H.dialog('<h3>Registrar pago</h3><p class="note">Saldo pendiente: ' + H.money(saldo) + '</p><div class="field"><label for="pa">Monto ($)</label><input id="pa" class="in" inputmode="decimal" value="' + (saldo / 100).toFixed(2) + '"></div>' +
          '<div class="field"><label for="pm">Método</label><select id="pm" class="in"><option value="">Elegir…</option><option value="efectivo">Efectivo</option><option value="tarjeta">Tarjeta (terminal)</option><option value="zelle">Zelle</option><option value="otro">Otro</option></select></div>' +
          '<div class="field"><label for="pn">Nota</label><input id="pn" class="in" maxlength="300"></div><label class="check"><input type="checkbox" id="pe" checked> Enviar comprobante por correo</label>' +
          '<div class="btns"><button class="btn" data-ok>Registrar</button><button class="btn alt" data-close>Cancelar</button></div>', function (bg, close) {
          bg.querySelector('[data-ok]').onclick = function () {
            api('ac_payment', { id: e.id, amount: H.val('pa'), method: H.val('pm'), note: H.val('pn'), enviar: H.val('pe') }).then(function (x) { close(); H.toast('Pago registrado' + (x.saldo > 0 ? ' · saldo ' + H.money(x.saldo) : ' · curso pagado')); R(); }).catch(fail);
          };
        });
      };
      if (H.$('#lnk')) H.$('#lnk').onclick = function () {
        var go = function () { api('ac_link', { id: e.id }).then(function () { H.toast('Link generado (válido 23 horas)'); R(); }).catch(fail); };
        if (link) H.confirmDlg('Generar link nuevo', 'El link actual dejará de funcionar.', 'Generar').then(function (ok) { if (ok) go(); }); else go();
      };
      if (H.$('#lcp')) H.$('#lcp').onclick = function () { (navigator.clipboard ? navigator.clipboard.writeText(link.url) : Promise.reject()).then(function () { H.toast('Link copiado'); }, function () { H.toast('Cópialo manualmente'); }); };
      if (H.$('#lwa')) H.$('#lwa').href = 'https://wa.me/' + waNum(e.telefono) + '?text=' + encodeURIComponent('Hola ' + e.nombre.split(' ')[0] + ', aquí está el link para pagar el saldo de tu curso ' + c.nombre + ' (' + H.money(link.amount_cents) + '): ' + link.url);
      if (H.$('#rs')) H.$('#rs').onclick = function () { api('ac_resend', { id: e.id }).then(function () { H.toast('Confirmación enviada'); R(); }).catch(fail); };
      if (H.$('#bn')) H.$('#bn').onclick = function () { api('ac_benefit', { id: e.id }).then(function (x) { H.toast('Beneficios activos · código ' + x.code + H.mailNote(x), x.email === 'error' || x.email === 'not_configured'); R(); }).catch(fail); };
      if (H.$('#mv')) H.$('#mv').onclick = function () {
        H.dialog('<h3>Cambiar de grupo</h3><div class="field"><label for="ms">Grupo</label><select id="ms" class="in">' + d.sessions.map(function (x) {
          return '<option value="' + x.id + '"' + (x.id === s.id ? ' selected' : '') + '>' + H.esc(x.nombre + ' · ' + x.fechas + ' (' + x.usados + '/' + x.capacidad + ')') + '</option>';
        }).join('') + '</select></div><label class="check"><input type="checkbox" id="mo"> Permitir sobrecupo</label><div class="btns"><button class="btn" data-ok>Cambiar</button><button class="btn alt" data-close>Cancelar</button></div>', function (bg, close) {
          bg.querySelector('[data-ok]').onclick = function () { api('ac_move', { id: e.id, session_id: Number(H.val('ms')), sobrecupo: H.val('mo') }).then(function () { close(); H.toast('Grupo cambiado'); R(); }).catch(fail); };
        });
      };
      if (H.$('#cx')) H.$('#cx').onclick = function () {
        H.dialog('<h3>Cancelar inscripción</h3><p class="note warn">Se libera el cupo. ' + (e.pagado_cents > 0 ? 'Los pagos no se devuelven automáticamente: usa “Reembolsar” en cada pago si corresponde según la política.' : '') + '</p><div class="field"><label for="cr">Motivo</label><input id="cr" class="in" maxlength="200"></div><div class="btns"><button class="btn danger" data-ok>Cancelar inscripción</button><button class="btn alt" data-close>Volver</button></div>', function (bg, close) {
          bg.querySelector('[data-ok]').onclick = function () { api('ac_status', { id: e.id, status: 'cancelled', reason: H.val('cr') }).then(function (x) { close(); H.toast('Inscripción cancelada' + H.mailNote(x), x && (x.email === 'error' || x.email === 'not_configured')); R(); }).catch(fail); };
        });
      };
      H.$$('[data-rf]').forEach(function (b) {
        b.onclick = function () {
          var max = Number(b.getAttribute('data-max')), stripe = b.getAttribute('data-m') === 'stripe';
          H.dialog('<h3>Reembolsar pago</h3><p class="note warn">' + (stripe ? 'Se devolverá el dinero a la tarjeta a través de Stripe. No se puede deshacer.' : 'Registra la devolución que hiciste en persona. No mueve dinero automáticamente.') + ' Revisa antes la política de cancelación.</p>' +
            '<div class="field"><label for="ra">Monto (máximo ' + H.money(max) + ')</label><input id="ra" class="in" inputmode="decimal" value="' + (max / 100).toFixed(2) + '"></div>' +
            (stripe ? '' : '<div class="field"><label for="rm">Método de devolución</label><select id="rm" class="in"><option value="efectivo">Efectivo</option><option value="zelle">Zelle</option><option value="tarjeta">Tarjeta</option><option value="otro">Otro</option></select></div>') +
            '<label class="check"><input type="checkbox" id="rc"> Cancelar la inscripción y liberar el cupo</label><div class="field"><label for="rn">Motivo</label><input id="rn" class="in" maxlength="250"></div>' +
            '<div class="field"><label for="rp">Confirma con tu contraseña</label><input id="rp" class="in" type="password" autocomplete="current-password"></div>' +
            '<div class="btns"><button class="btn danger" data-ok>Reembolsar</button><button class="btn alt" data-close>Cancelar</button></div>', function (bg, close) {
            bg.querySelector('[data-ok]').onclick = function () {
              var btn = this; btn.disabled = true;
              api('ac_refund', { id: e.id, payment_id: Number(b.getAttribute('data-rf')), amount: H.val('ra'), method: H.val('rm') || undefined, cancelar: H.val('rc'), note: H.val('rn'), password: H.$('#rp').value })
                .then(function (x) { close(); H.toast('Reembolso de ' + H.money(x.amount) + ' registrado' + H.mailNote(x), x.email === 'error' || x.email === 'not_configured'); R(); }).catch(function (er) { btn.disabled = false; fail(er); });
            };
          });
        };
      });
    }).catch(fail);
  };

  V.nueva = function (pre) {
    H.shell('Inscribir alumna', '<div class="empty">Cargando…</div>', { back: 'academia' });
    api('ac_overview').then(function (d) {
      var opts = '';
      d.courses.forEach(function (c) {
        if (!c.sesiones.length) return;
        opts += '<optgroup label="' + H.esc(c.nombre + ' · ' + H.money(c.precio_cents)) + '">' + c.sesiones.map(function (s) {
          return '<option value="' + s.id + '"' + (String(s.id) === pre ? ' selected' : '') + '>' + H.esc(s.nombre + ' · ' + s.fechas + ' (' + s.usados + '/' + s.capacidad + ')') + '</option>';
        }).join('') + '</optgroup>';
      });
      if (!opts) return H.shell('Inscribir alumna', '<div class="empty">Primero crea un grupo con sus fechas y cupos en la sección Academia.</div>', { back: 'academia' });
      H.shell('Inscribir alumna', '<div class="card" style="max-width:640px"><p class="note">Para inscripciones presenciales o por WhatsApp. Si ya pagó, registra el monto y el método.</p>' +
        '<div class="field"><label for="ns">Grupo</label><select id="ns" class="in">' + opts + '</select></div>' +
        '<div class="field"><label for="nn">Nombre completo</label><input id="nn" class="in" maxlength="120"></div>' +
        '<div class="grid2"><div class="field"><label for="ne">Correo</label><input id="ne" class="in" type="email" maxlength="120"></div><div class="field"><label for="nt">Teléfono</label><input id="nt" class="in" inputmode="tel" maxlength="40"></div></div>' +
        '<div class="grid2"><div class="field"><label for="np">Monto pagado ($)</label><input id="np" class="in" inputmode="decimal" placeholder="0.00"></div><div class="field"><label for="nm">Método</label><select id="nm" class="in"><option value="">—</option><option value="efectivo">Efectivo</option><option value="tarjeta">Tarjeta (terminal)</option><option value="zelle">Zelle</option><option value="otro">Otro</option></select></div></div>' +
        '<div class="field"><label for="nc">Canal</label><select id="nc" class="in"><option value="presencial">Presencial</option><option value="whatsapp">WhatsApp</option></select></div>' +
        '<div class="field"><label for="nno">Nota</label><textarea id="nno" class="in" maxlength="1000"></textarea></div>' +
        '<label class="check"><input type="checkbox" id="nen" checked> Enviar confirmación por correo (si hay pago)</label>' +
        '<button class="btn block" id="ngo">Inscribir</button></div>', { back: 'academia' });
      var submit = function (sobrecupo) {
        api('ac_enroll_manual', { session_id: Number(H.val('ns')), nombre: H.val('nn'), email: H.val('ne'), telefono: H.val('nt'), pagado: H.val('np'), method: H.val('nm'), source: H.val('nc'), notes: H.val('nno'), enviar: H.val('nen'), sobrecupo: sobrecupo })
          .then(function (x) { H.toast('Inscripción ' + x.number + ' registrada'); H.go('academia/inscripcion/' + x.id); })
          .catch(function (e) {
            if (e && e.error === 'full') H.confirmDlg('Grupo lleno', 'El grupo tiene ' + e.used + ' de ' + e.capacidad + ' cupos ocupados. ¿Inscribir de todas formas (sobrecupo)?', 'Inscribir con sobrecupo').then(function (ok) { if (ok) submit(true); });
            else if (e && e.error === 'already_enrolled') { H.toast('Ya está inscrita en este grupo', true); H.go('academia/inscripcion/' + e.id); }
            else fail(e);
          });
      };
      H.$('#ngo').onclick = function () { submit(false); };
    }).catch(fail);
  };

  function waNum(t) { var n = String(t || '').replace(/\D/g, ''); return n.length === 10 ? '1' + n : n; }

  window.ILAcademy = function (arg, helpers) {
    H = helpers;
    var p = String(arg || '').split('/');
    var name = p.shift();
    var rest = p.join('/');
    if (name === 'curso') return V.curso(decodeURIComponent(rest));
    if (name === 'grupo') return V.grupo(rest);
    if (name === 'inscripciones') return V.inscripciones(rest);
    if (name === 'inscripcion') return V.inscripcion(rest);
    if (name === 'nueva') return V.nueva(rest);
    return V.home();
  };
})();
