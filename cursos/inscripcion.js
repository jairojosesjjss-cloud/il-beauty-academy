/* Inscripción en línea a los cursos (Stripe Checkout).
   Uso: <div class="ins" id="inscripcion" data-curso="acrilico-basico" hidden></div> + este script.
   Solo aparece si hay grupos creados en el panel, política de cancelación escrita y pagos activos.
   Si no, la página queda igual que siempre (WhatsApp). Nunca muestra fechas que no vengan del panel. */
(function () {
  'use strict';
  var box = document.querySelector('.ins[data-curso]');
  if (!box || !window.fetch) return;
  var curso = box.getAttribute('data-curso');
  var info = null, st = { session: null, plan: 'deposito', open: false, busy: false };
  var KEY = 'il-ins-' + curso;

  var css = '' +
    '.ins-open{margin-top:.8rem}' +
    '.ins-panel{font-family:"Montserrat",sans-serif;margin-top:1.4rem;border:1px solid var(--gold-line,rgba(156,120,35,.28));background:#fff;padding:1.6rem 1.5rem;text-align:left;max-width:560px}' +
    '.ins-panel h3{font-family:"Cormorant Garamond",serif;font-weight:400;font-size:1.7rem;line-height:1.1;margin:.3rem 0 1.1rem}' +
    '.ins-panel h3 em{font-style:italic;color:var(--gold-deep,#9c7823)}' +
    '.ins-step{font-size:.62rem;letter-spacing:.26em;text-transform:uppercase;color:var(--gold-deep,#9c7823);font-weight:600;margin:1.3rem 0 .6rem}' +
    '.ins-opts{display:grid;gap:.55rem}' +
    '.ins-opt{display:flex;gap:.8rem;align-items:flex-start;border:1px solid var(--line,rgba(20,17,13,.12));padding:.85rem 1rem;cursor:pointer;background:#fff;transition:border-color .2s,background .2s}' +
    '.ins-opt:hover{border-color:var(--gold,#C9A84C)}' +
    '.ins-opt input{margin-top:.25rem;accent-color:var(--ink,#14110d);width:18px;height:18px;flex:none}' +
    '.ins-opt.sel{border-color:var(--ink,#14110d);background:var(--paper-2,#faf7f1)}' +
    '.ins-opt.off{opacity:.5;cursor:not-allowed}' +
    '.ins-opt b{display:block;font-size:.9rem;font-weight:600}' +
    '.ins-opt span{display:block;font-size:.8rem;color:var(--ink-soft,#4a4438);line-height:1.5}' +
    '.ins-opt .ins-seat{font-size:.72rem;font-weight:600;color:var(--gold-deep,#9c7823);margin-top:.2rem}' +
    '.ins-sum{background:var(--paper-2,#faf7f1);padding:1rem 1.1rem;margin-top:1rem;font-size:.86rem}' +
    '.ins-sum div{display:flex;justify-content:space-between;gap:1rem;padding:.25rem 0}' +
    '.ins-sum .ins-today{font-weight:700;font-size:1rem;border-top:1px solid var(--line,rgba(20,17,13,.12));margin-top:.35rem;padding-top:.55rem}' +
    '.ins-sum small{display:block;color:var(--gray,#8a8378);font-size:.74rem;margin-top:.4rem}' +
    '.ins-f{display:grid;gap:.6rem}' +
    '.ins-f label{display:grid;gap:.25rem;font-size:.74rem;font-weight:600;color:var(--ink-soft,#4a4438)}' +
    '.ins-f input{font:16px "Montserrat",sans-serif;border:1px solid rgba(20,17,13,.2);padding:.75rem .8rem;background:#fff;color:var(--ink,#14110d);border-radius:0;width:100%}' +
    '.ins-f input:focus{outline:2px solid var(--gold,#C9A84C);outline-offset:0}' +
    '.ins-pol{max-height:180px;overflow:auto;border:1px solid var(--line,rgba(20,17,13,.12));padding:.8rem .9rem;font-size:.78rem;line-height:1.6;white-space:pre-wrap;color:var(--ink-soft,#4a4438);background:#fff}' +
    '.ins-acc{display:flex;gap:.6rem;align-items:flex-start;font-size:.82rem;margin-top:.7rem;cursor:pointer}' +
    '.ins-acc input{width:18px;height:18px;margin-top:.15rem;accent-color:var(--ink,#14110d);flex:none}' +
    '.ins-pay{width:100%;margin-top:1.1rem;text-align:center}' +
    '.ins-pay[disabled]{opacity:.45;cursor:not-allowed;transform:none!important}' +
    '.ins-sec{display:flex;align-items:center;justify-content:center;gap:.45rem;font-size:.72rem;color:var(--ink-soft,#4a4438);margin-top:.7rem;text-align:center}' +
    '.ins-sec svg{width:15px;height:15px;flex:none}' +
    '.ins-msg{font-size:.8rem;padding:.7rem .9rem;margin-top:.8rem;background:#fbf1dc;color:#6b4b00}' +
    '.ins-msg.bad{background:#fbe9e4;color:#a3361b}' +
    '.ins-wa{display:block;text-align:center;font-size:.74rem;margin-top:.8rem;color:var(--ink-soft,#4a4438)}' +
    '@media (max-width:600px){.ins-panel{padding:1.3rem 1.05rem}.ins-panel h3{font-size:1.5rem}}';
  var styleEl = document.createElement('style'); styleEl.textContent = css; document.head.appendChild(styleEl);

  function lang() { return document.documentElement.lang === 'en' ? 'en' : 'es'; }
  function L(es, en) { return lang() === 'en' ? en : es; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function money(c) { var n = c / 100; return '$' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }); }
  function rnd() { var a = new Uint8Array(12); (window.crypto || window.msCrypto).getRandomValues(a); return Array.prototype.map.call(a, function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); }
  function store(k, v) { try { if (v === undefined) return JSON.parse(sessionStorage.getItem(KEY + k) || 'null'); if (v === null) sessionStorage.removeItem(KEY + k); else sessionStorage.setItem(KEY + k, JSON.stringify(v)); } catch (e) { return null; } }
  var LOCK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="1.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';

  function load() {
    return fetch('/api/academia?curso=' + encodeURIComponent(curso) + '&lang=' + lang(), { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (j) { info = j; render(); })
      .catch(function () { info = null; render(); });
  }

  function avail() { return info && info.ok && info.pagos && info.sesiones && info.sesiones.some(function (s) { return s.disponibles > 0; }); }

  function render() {
    var ctas = box.parentNode.querySelector('.bf-ctas');
    var opener = document.getElementById('ins-opener');
    if (!avail()) { box.hidden = true; if (opener) opener.remove(); return; }
    if (!opener) {
      opener = document.createElement('button');
      opener.type = 'button'; opener.id = 'ins-opener'; opener.className = 'btn btn-dark ins-open';
      opener.onclick = function () { st.open = true; render(); setTimeout(function () { box.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 30); };
      if (ctas) ctas.insertBefore(opener, ctas.firstChild); else box.parentNode.insertBefore(opener, box);
    }
    var c = info.curso;
    opener.textContent = c.deposito_cents ? L('Inscríbete en línea · aparta con ' + money(c.deposito_cents), 'Enroll online · reserve with ' + money(c.deposito_cents)) : L('Inscríbete y paga en línea', 'Enroll and pay online');
    box.hidden = !st.open;
    if (!st.open) return;
    if (!c.deposito_cents) st.plan = 'completo';
    var ses = info.sesiones;
    if (st.session && !ses.some(function (s) { return s.id === st.session && s.disponibles > 0; })) st.session = null;
    if (!st.session) { var first = ses.filter(function (s) { return s.disponibles > 0; })[0]; st.session = first ? first.id : null; }
    var amount = st.plan === 'deposito' ? c.deposito_cents : c.precio_cents;
    var f = store('f') || {};
    var msg = store('msg');

    box.innerHTML = '<div class="ins-panel">' +
      '<span class="eyebrow">' + L('Inscripción en línea', 'Online enrollment') + '</span>' +
      '<h3>' + esc(c.nombre) + ' · <em>' + L('aparta tu lugar', 'save your spot') + '</em></h3>' +
      (msg ? '<p class="ins-msg' + (msg.bad ? ' bad' : '') + '">' + esc(lang() === 'en' ? msg.en : msg.es) + '</p>' : '') +
      '<p class="ins-step">1 · ' + L('Elige tu grupo', 'Choose your group') + '</p><div class="ins-opts" role="radiogroup">' +
      ses.map(function (s) {
        var off = s.disponibles <= 0, sel = s.id === st.session;
        return '<label class="ins-opt' + (sel ? ' sel' : '') + (off ? ' off' : '') + '"><input type="radio" name="ins-ses" value="' + s.id + '"' + (sel ? ' checked' : '') + (off ? ' disabled' : '') + '>' +
          '<div><b>' + esc(s.nombre) + '</b><span>' + esc(s.fechas) + '</span>' + (s.horario ? '<span>' + esc(s.horario) + '</span>' : '') +
          '<span class="ins-seat">' + (off ? L('Grupo lleno', 'Group full') : (s.disponibles === 1 ? L('Queda 1 cupo', '1 spot left') : L('Quedan ' + s.disponibles + ' cupos', s.disponibles + ' spots left'))) + '</span></div></label>';
      }).join('') + '</div>' +
      '<p class="ins-step">2 · ' + L('¿Cómo quieres pagar?', 'How would you like to pay?') + '</p><div class="ins-opts" role="radiogroup">' +
      (c.deposito_cents ? '<label class="ins-opt' + (st.plan === 'deposito' ? ' sel' : '') + '"><input type="radio" name="ins-plan" value="deposito"' + (st.plan === 'deposito' ? ' checked' : '') + '><div><b>' + L('Apartar con ' + money(c.deposito_cents), 'Reserve with ' + money(c.deposito_cents)) + '</b><span>' + L('Hoy pagas ' + money(c.deposito_cents) + ' · saldo pendiente ' + money(c.precio_cents - c.deposito_cents), 'Pay ' + money(c.deposito_cents) + ' today · remaining balance ' + money(c.precio_cents - c.deposito_cents)) + '</span></div></label>' : '') +
      '<label class="ins-opt' + (st.plan === 'completo' ? ' sel' : '') + '"><input type="radio" name="ins-plan" value="completo"' + (st.plan === 'completo' ? ' checked' : '') + '><div><b>' + L('Pago completo', 'Pay in full') + '</b><span>' + L('Hoy pagas ' + money(c.precio_cents) + ' · sin saldo pendiente', 'Pay ' + money(c.precio_cents) + ' today · no remaining balance') + '</span></div></label></div>' +
      '<div class="ins-sum"><div><span>' + L('Total del curso', 'Course total') + '</span><span>' + money(c.precio_cents) + '</span></div>' +
      '<div><span>' + L('Saldo pendiente', 'Remaining balance') + '</span><span>' + money(c.precio_cents - amount) + '</span></div>' +
      '<div class="ins-today"><span>' + L('Pagas hoy', 'You pay today') + '</span><span>' + money(amount) + '</span></div>' +
      (info.impuesto ? '<small>' + L('Más impuestos aplicables, calculados al pagar.', 'Plus applicable taxes, calculated at checkout.') + '</small>' : '') + '</div>' +
      '<p class="ins-step">3 · ' + L('Tus datos', 'Your details') + '</p><div class="ins-f">' +
      '<label>' + L('Nombre completo', 'Full name') + '<input id="ins-n" autocomplete="name" maxlength="120" value="' + esc(f.n || '') + '"></label>' +
      '<label>' + L('Correo electrónico', 'Email') + '<input id="ins-e" type="email" autocomplete="email" maxlength="120" value="' + esc(f.e || '') + '"></label>' +
      '<label>' + L('Teléfono (WhatsApp)', 'Phone (WhatsApp)') + '<input id="ins-t" type="tel" autocomplete="tel" maxlength="40" value="' + esc(f.t || '') + '"></label></div>' +
      '<p class="ins-step">4 · ' + L('Política de cancelación y reembolso', 'Cancellation and refund policy') + '</p>' +
      '<div class="ins-pol" tabindex="0">' + esc(info.politica) + '</div>' +
      '<label class="ins-acc"><input type="checkbox" id="ins-a"> <span>' + L('He leído y acepto la política de cancelación y reembolso.', 'I have read and accept the cancellation and refund policy.') + '</span></label>' +
      '<button type="button" class="btn btn-gold ins-pay" id="ins-go" disabled>' + L('Pagar ' + money(amount) + ' de forma segura', 'Pay ' + money(amount) + ' securely') + '</button>' +
      '<p class="ins-sec">' + LOCK + L('Pago seguro procesado por Stripe · Tarjeta y otros métodos disponibles. Financiamiento con Affirm o Klarna cuando Stripe lo ofrezca, sujeto a aprobación.', 'Secure payment processed by Stripe · Card and other available methods. Financing with Affirm or Klarna when offered by Stripe, subject to approval.') + '</p>' +
      '<p class="ins-wa">' + L('¿Prefieres pagar en persona? Escríbenos por WhatsApp al (925) 390-8288.', 'Prefer to pay in person? Message us on WhatsApp at (925) 390-8288.') + '</p>' +
      '</div>';

    var check = function () {
      var okName = document.getElementById('ins-n').value.trim().length >= 3;
      var okMail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(document.getElementById('ins-e').value.trim());
      var okTel = document.getElementById('ins-t').value.replace(/\D/g, '').length >= 10;
      document.getElementById('ins-go').disabled = st.busy || !(okName && okMail && okTel && st.session && document.getElementById('ins-a').checked);
      store('f', { n: document.getElementById('ins-n').value, e: document.getElementById('ins-e').value, t: document.getElementById('ins-t').value });
    };
    Array.prototype.forEach.call(box.querySelectorAll('input[name=ins-ses]'), function (i) { i.onchange = function () { st.session = Number(i.value); store('msg', null); render(); }; });
    Array.prototype.forEach.call(box.querySelectorAll('input[name=ins-plan]'), function (i) { i.onchange = function () { st.plan = i.value; store('msg', null); render(); }; });
    ['ins-n', 'ins-e', 'ins-t'].forEach(function (id) { document.getElementById(id).oninput = check; });
    document.getElementById('ins-a').onchange = check;
    document.getElementById('ins-go').onclick = function () { pay(amount); };
    check();
  }

  var ERR = {
    full: ['Ese grupo acaba de llenarse. Elige otro grupo.', 'That group just filled up. Please choose another.'],
    session: ['Ese grupo ya no está disponible. Elige otro.', 'That group is no longer available. Please choose another.'],
    already_enrolled: ['Ya tienes una inscripción en este grupo con ese correo. Escríbenos por WhatsApp si necesitas ayuda.', 'You are already enrolled in this group with that email. Message us on WhatsApp if you need help.'],
    in_progress: ['Ya hay un pago en curso con ese correo para este grupo. Espera unos minutos o escríbenos por WhatsApp.', 'There is already a payment in progress with that email for this group. Wait a few minutes or message us on WhatsApp.'],
    price_changed: ['El precio se actualizó. Revisa el resumen y vuelve a intentarlo.', 'The price was updated. Please review the summary and try again.'],
    policy_changed: ['La política se actualizó. Léela de nuevo y acéptala para continuar.', 'The policy was updated. Please read and accept it again to continue.'],
    email: ['Revisa tu correo electrónico.', 'Please check your email.'], telefono: ['Revisa tu número de teléfono.', 'Please check your phone number.'], nombre: ['Escribe tu nombre completo.', 'Please enter your full name.'],
    too_many: ['Demasiados intentos. Espera unos minutos.', 'Too many attempts. Please wait a few minutes.']
  };

  function pay(amount) {
    if (st.busy) return;
    var data = { curso: curso, session_id: st.session, plan: st.plan, nombre: document.getElementById('ins-n').value.trim(), email: document.getElementById('ins-e').value.trim(), telefono: document.getElementById('ins-t').value.trim(), lang: lang() };
    var sig = [data.session_id, data.plan, data.email.toLowerCase(), amount].join('|');
    var att = store('att');
    if (!att || att.sig !== sig) { att = { id: 'ins-' + rnd(), sig: sig }; store('att', att); }
    st.busy = true;
    var btn = document.getElementById('ins-go'); btn.disabled = true; btn.textContent = L('Conectando con Stripe…', 'Connecting to Stripe…');
    fetch('/api/academia', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign(data, { action: 'create', attempt: att.id, accept_policy: true, politica_hash: info.politica_hash, expected_cents: amount })) })
      .then(function (r) { return r.json().then(function (j) { return { s: r.status, j: j }; }); })
      .then(function (x) {
        if (x.j && x.j.url) { location.href = x.j.url; return; }
        st.busy = false;
        var e = x.j && x.j.error;
        if (e === 'attempt_used') { store('att', null); }
        var m = ERR[e] || ['No pudimos iniciar el pago. No se realizó ningún cobro. Intenta de nuevo o escríbenos por WhatsApp.', 'We could not start the payment. You were not charged. Try again or message us on WhatsApp.'];
        store('msg', { es: m[0], en: m[1], bad: true });
        if (['full', 'session', 'price_changed', 'policy_changed'].indexOf(e) >= 0) { store('att', null); load(); } else render();
      })
      .catch(function () { st.busy = false; store('msg', { es: 'Sin conexión. No se realizó ningún cobro.', en: 'No connection. You were not charged.', bad: true }); render(); });
  }

  // Volvió de Stripe sin pagar: se libera el cupo apartado
  var qs = new URLSearchParams(location.search);
  if (qs.get('inscripcion') === 'cancelada') {
    st.open = true;
    var att = store('att');
    var after = function () { store('msg', { es: 'No se completó el pago y no se realizó ningún cobro. Puedes intentarlo de nuevo.', en: 'The payment was not completed and you were not charged. You can try again.' }); load(); };
    if (att) fetch('/api/academia', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'cancel', attempt: att.id }) }).then(function () { store('att', null); after(); }, after);
    else after();
    try { qs.delete('inscripcion'); history.replaceState(null, '', location.pathname + (qs.toString() ? '?' + qs : '') + location.hash); } catch (e) { /* nada */ }
  } else load();

  // Cambio de idioma: se recargan textos, fechas y política en el idioma elegido
  new MutationObserver(function () { load(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
})();
