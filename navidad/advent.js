/* IL Beauty Academy · Calendario de Adviento (/navidad)
   La fecha y las sorpresas las decide el servidor (/api/advent, hora de California).
   Este archivo no contiene ninguna sorpresa. */
(function () {
  'use strict';
  var BOOKSY = 'https://booksy.com/en-us/1698446_il-beauty-academy_nail-salon_103886_antioch';
  var SITE = 'https://ilbeautyacademy.com/navidad';
  var TZ = 'America/Los_Angeles';
  var reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Textos ---------- */
  var T = {
    es: {
      home: '← ilbeautyacademy.com', title: '24 DÍAS DE BELLEZA Y NAVIDAD',
      subtitle: '24 días · 24 sorpresas · Una Navidad para consentirte.',
      intro: 'Descubre una nueva sorpresa cada día y déjate consentir por la magia de la Navidad.',
      loading: 'Preparando la magia…', treeTitle: 'Árbol con 24 sobres',
      lgAvailable: 'Disponible hoy', lgFuture: 'Próximamente', lgExpired: 'Expirado', lgOpened: 'Ya abierto',
      legal: 'Promociones sujetas a disponibilidad y condiciones del salón. No acumulables con otras ofertas.',
      bookLink: 'Reservar mi cita en Booksy', ovTitle: 'Tu sorpresa de hoy', tapToReveal: 'Toca para descubrir tu sorpresa',
      before: 'La magia comienza el <strong>1 de diciembre</strong>.', beforeSmall: 'Cada día se abrirá un nuevo sobre. ¡Prepárate para consentirte!',
      startsIn: 'La magia comienza en', nextIn: 'Próxima sorpresa en',
      ready: '¡Tu sorpresa de hoy está lista!', openToday: 'Abrir mi sorpresa de hoy',
      tomorrow: 'Mañana tenemos otra sorpresa para ti. ¡No olvides regresar!', seeAgain: 'Ver mi sorpresa de hoy',
      lastDay: '¡Feliz Navidad! Gracias por acompañarnos estos 24 días.',
      after: '<strong>¡Gracias por vivir esta Navidad con nosotras!</strong>', afterSmall: 'Esperamos que hayas disfrutado cada sorpresa. Te esperamos en el salón para consentirte.',
      off: 'El calendario no está disponible por ahora.', soon: 'El calendario estará disponible muy pronto.',
      error: 'No pudimos cargar el calendario. Revisa tu conexión e inténtalo de nuevo.', retry: 'Reintentar',
      dayOf: 'Día {d} de {t}', days: 'Días', hours: 'Horas', mins: 'Min', secs: 'Seg',
      future: 'La magia todavía está por llegar. Regresa el día indicado.',
      expired: 'Esta sorpresa ya expiró. ¡No te pierdas la próxima!',
      inactive: 'Esta sorpresa no está disponible.',
      envAria: 'Sobre del día {d}: {s}', sAvailable: 'disponible hoy', sFuture: 'bloqueado', sExpired: 'expirado', sOpened: 'abierto hoy', sInactive: 'no disponible',
      kindGift: 'Tu regalo de hoy', kindMessage: 'Mensaje del día', kindGrand: 'Gran regalo de Navidad',
      dayDate: 'Día {d} · {date}', discovered: 'Descubierta el {date}', validUntil: 'Válida hasta el {date}',
      book: 'Reservar mi cita', save: 'Guardar mi tarjeta', share: 'Compartir mi sorpresa', wa: 'Compartir por WhatsApp', back: 'Volver al árbol',
      saved: 'Tu tarjeta se guardó como imagen.', copied: 'Enlace copiado. ¡Compártelo!',
      shareText: 'Abrí mi sorpresa del día {d} en el calendario de Navidad de IL Beauty Academy 🎄✨ Descubre la tuya:',
      shareTitle: '24 Días de Belleza y Navidad · IL Beauty Academy',
      imgTitle: '24 DÍAS DE BELLEZA Y NAVIDAD', presentCard: 'Presenta esta tarjeta al reservar tu cita.',
      preview: 'Vista previa privada · fecha simulada: {d}'
    },
    en: {
      home: '← ilbeautyacademy.com', title: '24 DAYS OF BEAUTY & CHRISTMAS MAGIC',
      subtitle: '24 days · 24 surprises · A Christmas to pamper yourself.',
      intro: 'Discover a new surprise every day and let the magic of Christmas pamper you.',
      loading: 'Preparing the magic…', treeTitle: 'Tree with 24 envelopes',
      lgAvailable: 'Available today', lgFuture: 'Coming soon', lgExpired: 'Expired', lgOpened: 'Opened',
      legal: 'Promotions subject to availability and salon conditions. Cannot be combined with other offers.',
      bookLink: 'Book my appointment on Booksy', ovTitle: 'Your surprise of the day', tapToReveal: 'Tap to discover your surprise',
      before: 'The magic begins on <strong>December 1</strong>.', beforeSmall: 'A new envelope opens every day. Get ready to pamper yourself!',
      startsIn: 'The magic begins in', nextIn: 'Next surprise in',
      ready: 'Your surprise of the day is ready!', openToday: 'Open today\'s surprise',
      tomorrow: 'We have another surprise for you tomorrow. Don\'t forget to come back!', seeAgain: 'See today\'s surprise',
      lastDay: 'Merry Christmas! Thank you for joining us these 24 days.',
      after: '<strong>Thank you for spending this Christmas with us!</strong>', afterSmall: 'We hope you enjoyed every surprise. We look forward to pampering you at the salon.',
      off: 'The calendar is not available right now.', soon: 'The calendar will be available very soon.',
      error: 'We couldn\'t load the calendar. Check your connection and try again.', retry: 'Try again',
      dayOf: 'Day {d} of {t}', days: 'Days', hours: 'Hours', mins: 'Min', secs: 'Sec',
      future: 'The magic is still on its way. Come back on the right day.',
      expired: 'This surprise has expired. Don\'t miss the next one!',
      inactive: 'This surprise is not available.',
      envAria: 'Envelope for day {d}: {s}', sAvailable: 'available today', sFuture: 'locked', sExpired: 'expired', sOpened: 'opened today', sInactive: 'not available',
      kindGift: 'Your gift of the day', kindMessage: 'Message of the day', kindGrand: 'Grand Christmas gift',
      dayDate: 'Day {d} · {date}', discovered: 'Discovered on {date}', validUntil: 'Valid until {date}',
      book: 'Book my appointment', save: 'Save my card', share: 'Share my surprise', wa: 'Share on WhatsApp', back: 'Back to the tree',
      saved: 'Your card was saved as an image.', copied: 'Link copied. Share it!',
      shareText: 'I opened my day {d} surprise on the IL Beauty Academy Christmas calendar 🎄✨ Discover yours:',
      shareTitle: '24 Days of Beauty & Christmas Magic · IL Beauty Academy',
      imgTitle: '24 DAYS OF BEAUTY & CHRISTMAS MAGIC', presentCard: 'Show this card when you book your appointment.',
      preview: 'Private preview · simulated date: {d}'
    }
  };
  function t(k, v) { var s = (T[lang] || T.es)[k] || k; if (v) for (var x in v) s = s.split('{' + x + '}').join(v[x]); return s; }

  /* ---------- Idioma ---------- */
  var lang = (function () {
    var q = new URLSearchParams(location.search).get('lang');
    if (q === 'en' || q === 'es') return q;
    try { var s = localStorage.getItem('il-lang'); if (s === 'en' || s === 'es') return s; } catch (e) {}
    return (navigator.language || 'es').toLowerCase().indexOf('en') === 0 ? 'en' : 'es';
  })();
  function applyLang() {
    document.documentElement.lang = lang;
    document.title = lang === 'en' ? '24 Days of Beauty & Christmas Magic · IL Beauty Academy' : '24 Días de Belleza y Navidad · IL Beauty Academy';
    document.querySelectorAll('[data-i18n]').forEach(function (el) { el.textContent = t(el.getAttribute('data-i18n')); });
    document.querySelectorAll('.lang button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-lang') === lang)); });
  }

  /* ---------- Vista previa del administrador ---------- */
  var params = new URLSearchParams(location.search);
  var simulate = params.get('simulate');
  var adminToken = null;
  try { adminToken = localStorage.getItem('il-advent-admin'); } catch (e) {}
  var previewMode = !!(simulate && adminToken);

  /* ---------- Procedencia y estadísticas ---------- */
  var source = (function () {
    var s = (params.get('utm_source') || params.get('src') || params.get('ref') || '').toLowerCase();
    var r = (document.referrer || '').toLowerCase();
    var out = 'direct';
    if (/insta|^ig$/.test(s) || /instagram\./.test(r)) out = 'instagram';
    else if (/face|^fb$|meta/.test(s) || /facebook\.|fb\.com|fb\.me/.test(r)) out = 'facebook';
    else if (/whats|^wa$/.test(s) || /whatsapp|wa\.me/.test(r)) out = 'whatsapp';
    else if (s || (r && r.indexOf(location.host) < 0)) out = 'other';
    try { var prev = sessionStorage.getItem('il-advent-src'); if (prev && out === 'direct') out = prev; sessionStorage.setItem('il-advent-src', out); } catch (e) {}
    return out;
  })();
  var PIXEL = { visit: 'AdventVisit', open: 'AdventOpen', view: 'AdventView', save: 'AdventSaveCard', share: 'AdventShare', whatsapp: 'AdventShareWhatsApp', booking_click: 'AdventBookingClick' };
  function track(event, day) {
    if (previewMode) return;
    try { if (typeof fbq === 'function') fbq('trackCustom', PIXEL[event], { day: day || null, source: source, lang: lang }); } catch (e) {}
    try {
      var body = JSON.stringify({ event: event, day: day || null, source: source, lang: lang });
      if (navigator.sendBeacon) navigator.sendBeacon('/api/advent-track', new Blob([body], { type: 'application/json' }));
      else fetch('/api/advent-track', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: body, keepalive: true });
    } catch (e) {}
  }

  /* ---------- Utilidades ---------- */
  function $(s) { return document.querySelector(s); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function fmtDate(key) {
    var p = key.split('-');
    var d = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2], 12));
    return new Intl.DateTimeFormat(lang === 'en' ? 'en-US' : 'es-US', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(d);
  }
  var toastTimer;
  function toast(msg) { var el = $('#toast'); el.textContent = msg; el.classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(function () { el.classList.remove('on'); }, 3200); }
  function openedKey() { return 'il-advent-' + (state ? state.year : '2026') + '-opened'; }
  function wasOpened(key) { try { return !!JSON.parse(localStorage.getItem(openedKey()) || '{}')[key]; } catch (e) { return false; } }
  function markOpened(key) { try { var o = JSON.parse(localStorage.getItem(openedKey()) || '{}'); o[key] = 1; localStorage.setItem(openedKey(), JSON.stringify(o)); } catch (e) {} }

  /* ---------- Árbol y sobres ---------- */
  var COLORS = [
    { name: 'black', c1: '#14110d', c2: '#2c241a', ink: '#E9CF7A', line: '#C9A84C' },
    { name: 'gold', c1: '#b38a2e', c2: '#E9CF7A', ink: '#14110d', line: '#fff3c7' },
    { name: 'champagne', c1: '#d8c197', c2: '#f2e4c6', ink: '#6b4c15', line: '#8C6A2A' },
    { name: 'ivory', c1: '#ece2cd', c2: '#fffaf0', ink: '#8C6A2A', line: '#C9A84C' }
  ];
  var ROWS = [[150, 0, [7]], [230, 80, [14, 2]], [310, 80, [19, 11, 5]], [390, 95, [9, 21, 16]], [470, 90, [3, 23, 12, 18]], [550, 84, [10, 1, 20, 6, 15]], [630, 98, [17, 8, 22, 13, 4]]];
  var W = 560, H = 820;
  function positions() {
    var pos = {};
    ROWS.forEach(function (r) { var n = r[2].length; r[2].forEach(function (day, i) { pos[day] = { x: 280 + (i - (n - 1) / 2) * r[1], y: r[0] }; }); });
    pos[24] = { x: 280, y: 742 };
    return pos;
  }
  function rnd(seed) { return function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }

  function treeSVG(pos) {
    var r = rnd(42), s = '';
    s += '<svg class="tree" viewBox="0 0 560 820" aria-hidden="true"><defs>' +
      '<linearGradient id="tg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1d3326"/><stop offset="1" stop-color="#0a140e"/></linearGradient>' +
      '<linearGradient id="tg2" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".35"/><stop offset=".5" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></linearGradient>' +
      '<radialGradient id="lg"><stop offset="0" stop-color="#fff8d6"/><stop offset=".35" stop-color="#F3D98A"/><stop offset="1" stop-color="#C9A84C" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="og"><stop offset="0" stop-color="#fff0b8"/><stop offset=".45" stop-color="#C9A84C"/><stop offset="1" stop-color="#6b4c15"/></radialGradient>' +
      '<radialGradient id="ob"><stop offset="0" stop-color="#4a4036"/><stop offset=".55" stop-color="#14110d"/><stop offset="1" stop-color="#000"/></radialGradient>' +
      '<radialGradient id="sg"><stop offset="0" stop-color="#fff6d0" stop-opacity=".95"/><stop offset=".4" stop-color="#E9CF7A" stop-opacity=".5"/><stop offset="1" stop-color="#C9A84C" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="st" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3c7"/><stop offset=".5" stop-color="#E9CF7A"/><stop offset="1" stop-color="#9c7823"/></linearGradient>' +
      '<radialGradient id="gr"><stop offset="0" stop-color="#C9A84C" stop-opacity=".35"/><stop offset="1" stop-color="#C9A84C" stop-opacity="0"/></radialGradient>' +
      '</defs>';
    s += '<ellipse cx="280" cy="760" rx="250" ry="34" fill="url(#gr)"/>';
    s += '<rect x="262" y="640" width="36" height="78" rx="4" fill="#2b1d12" stroke="#5a4426" stroke-width="1"/>';
    // Capas del árbol, con borde inferior dentado y agujas
    for (var i = 0; i < 6; i++) {
      var ay = 70 + i * 85, by = ay + 130 + i * 6, hw = 70 + i * 40, n = 10 + i * 3;
      var d = 'M280 ' + ay + ' Q' + (280 - hw * 0.35) + ' ' + (ay + (by - ay) * 0.55) + ' ' + (280 - hw) + ' ' + by;
      for (var k = 1; k <= n; k++) { var x = 280 - hw + (2 * hw * k) / n; d += ' L' + (x - hw / n).toFixed(1) + ' ' + (by - 12 - r() * 6).toFixed(1) + ' L' + x.toFixed(1) + ' ' + (by + r() * 4).toFixed(1); }
      d += ' Q' + (280 + hw * 0.35) + ' ' + (ay + (by - ay) * 0.55) + ' 280 ' + ay + 'Z';
      s += '<path d="' + d + '" fill="url(#tg)" stroke="#C9A84C" stroke-opacity=".28" stroke-width="1.2"/>';
      s += '<path d="' + d + '" fill="url(#tg2)"/>';
      for (var q = 0; q < 26 + i * 8; q++) {
        var yy = ay + 20 + r() * (by - ay - 24), span = hw * (yy - ay) / (by - ay), xx = 280 + (r() * 2 - 1) * span * 0.9;
        var len = 8 + r() * 12, ang = (xx < 280 ? 1 : -1) * (0.5 + r() * 0.6);
        s += '<line x1="' + xx.toFixed(1) + '" y1="' + yy.toFixed(1) + '" x2="' + (xx - Math.cos(ang) * len).toFixed(1) + '" y2="' + (yy + Math.abs(Math.sin(ang)) * len * 0.6).toFixed(1) + '" stroke="' + (r() < 0.25 ? '#C9A84C' : '#2f4a37') + '" stroke-opacity="' + (0.25 + r() * 0.35).toFixed(2) + '" stroke-width="1"/>';
      }
    }
    // Guirnaldas con luces doradas
    [[180, 74], [282, 118], [392, 160], [500, 204], [598, 246]].forEach(function (g, gi) {
      var y = g[0], hw = g[1], sag = 18;
      s += '<path d="M' + (280 - hw) + ' ' + (y - 8) + ' Q280 ' + (y + sag) + ' ' + (280 + hw) + ' ' + (y - 8) + '" fill="none" stroke="#E9CF7A" stroke-opacity=".35" stroke-width="1.2"/>';
      var cnt = Math.round(hw / 18);
      for (var k = 0; k <= cnt; k++) {
        var tt = k / cnt, x = (1 - tt) * (1 - tt) * (280 - hw) + 2 * (1 - tt) * tt * 280 + tt * tt * (280 + hw), yy = (1 - tt) * (1 - tt) * (y - 8) + 2 * (1 - tt) * tt * (y + sag) + tt * tt * (y - 8);
        s += '<circle class="tw" cx="' + x.toFixed(1) + '" cy="' + yy.toFixed(1) + '" r="7" fill="url(#lg)" style="animation-delay:' + (r() * 2.6).toFixed(2) + 's"/>';
        s += '<circle cx="' + x.toFixed(1) + '" cy="' + yy.toFixed(1) + '" r="1.7" fill="#fff6d0"/>';
      }
    });
    // Adornos negros y dorados (lejos de los sobres)
    var placed = 0, guard = 0;
    while (placed < 18 && guard++ < 400) {
      var yy2 = 120 + r() * 520, span2 = (yy2 - 70) / 590 * 255 * 0.85, xx2 = 280 + (r() * 2 - 1) * span2, ok = true;
      for (var dd in pos) { var p = pos[dd]; if (Math.abs(p.x - xx2) < 46 && Math.abs(p.y - yy2) < 40) { ok = false; break; } }
      if (!ok) continue;
      var gold = placed % 2 === 0, rr = 6 + r() * 4;
      s += '<line x1="' + xx2.toFixed(1) + '" y1="' + (yy2 - rr - 6).toFixed(1) + '" x2="' + xx2.toFixed(1) + '" y2="' + (yy2 - rr).toFixed(1) + '" stroke="#C9A84C" stroke-opacity=".6"/>';
      s += '<circle cx="' + xx2.toFixed(1) + '" cy="' + yy2.toFixed(1) + '" r="' + rr.toFixed(1) + '" fill="url(#' + (gold ? 'og' : 'ob') + ')" stroke="#C9A84C" stroke-opacity="' + (gold ? '.3' : '.8') + '"/>';
      s += '<circle cx="' + (xx2 - rr * 0.35).toFixed(1) + '" cy="' + (yy2 - rr * 0.35).toFixed(1) + '" r="' + (rr * 0.22).toFixed(1) + '" fill="#fff" fill-opacity=".55"/>';
      placed++;
    }
    // Estrella
    s += '<g class="rays">';
    for (var a = 0; a < 12; a++) { var an = a * Math.PI / 6; s += '<path d="M280 62 L' + (280 + Math.cos(an - 0.04) * 70).toFixed(1) + ' ' + (62 + Math.sin(an - 0.04) * 70).toFixed(1) + ' L' + (280 + Math.cos(an + 0.04) * 70).toFixed(1) + ' ' + (62 + Math.sin(an + 0.04) * 70).toFixed(1) + 'Z" fill="#E9CF7A" fill-opacity=".12"/>'; }
    s += '</g><circle class="star-glow" cx="280" cy="62" r="46" fill="url(#sg)"/>';
    var pts = [];
    for (var j = 0; j < 10; j++) { var rad = j % 2 ? 13 : 32, aa = -Math.PI / 2 + j * Math.PI / 5; pts.push((280 + Math.cos(aa) * rad).toFixed(1) + ',' + (62 + Math.sin(aa) * rad).toFixed(1)); }
    s += '<polygon points="' + pts.join(' ') + '" fill="url(#st)" stroke="#fff3c7" stroke-width="1"/>';
    s += '</svg>';
    return s;
  }
  function envSVG(c, big) {
    var h = big ? 86 : 72;
    return '<svg viewBox="0 0 100 ' + h + '" aria-hidden="true">' +
      '<rect x="1.5" y="1.5" width="97" height="' + (h - 3) + '" rx="5" fill="' + c.c1 + '" stroke="' + c.line + '" stroke-width="1.4"/>' +
      '<path d="M1.5 ' + (h - 1.5) + ' L40 ' + (h * 0.5) + ' M98.5 ' + (h - 1.5) + ' L60 ' + (h * 0.5) + '" stroke="' + c.line + '" stroke-opacity=".4" stroke-width="1"/>' +
      '<path d="M2 3 L50 ' + (h * 0.56) + ' L98 3 Z" fill="' + c.c2 + '" stroke="' + c.line + '" stroke-width="1.2" stroke-linejoin="round"/>' +
      (big ? '<path d="M50 4 v' + (h * 0.5) + '" stroke="#C9A84C" stroke-width="5" stroke-opacity=".75"/><path d="M2 ' + (h * 0.33) + ' h96" stroke="#C9A84C" stroke-width="5" stroke-opacity=".55"/>' : '') +
      '<g class="seal"><circle cx="50" cy="' + (h * 0.56) + '" r="' + (big ? 11 : 9) + '" fill="url(#esg)"/>' +
      '<text x="50" y="' + (h * 0.56 + (big ? 3.6 : 3)) + '" text-anchor="middle" font-family="Cormorant Garamond,Georgia,serif" font-weight="700" font-size="' + (big ? 10 : 8.5) + '" fill="#6b4c15">IL</text></g>' +
      '<defs><radialGradient id="esg" cx=".35" cy=".3"><stop offset="0" stop-color="#fff0b8"/><stop offset=".3" stop-color="#E9CF7A"/><stop offset=".7" stop-color="#B8902F"/><stop offset="1" stop-color="#7a5a1e"/></radialGradient></defs></svg>';
  }
  var LOCK = '<svg viewBox="0 0 24 24" fill="none" stroke="#E9CF7A" stroke-width="2.2" stroke-linecap="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';
  var CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="#14110d" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5 9-10"/></svg>';

  var POS = positions();
  function buildTree() {
    var wrap = $('#tree');
    var html = treeSVG(POS);
    for (var d = 1; d <= 24; d++) {
      var c = d === 24 ? COLORS[0] : COLORS[(d * 7) % 4], p = POS[d], big = d === 24;
      html += '<button type="button" class="env' + (big ? ' big' : '') + '" data-day="' + d + '" data-color="' + COLORS.indexOf(c) + '" style="left:' + (p.x / W * 100).toFixed(2) + '%;top:' + (p.y / H * 100).toFixed(2) + '%">' +
        '<span class="eb">' + envSVG(c, big) + '<span class="n" style="color:' + c.ink + '">' + d + '</span></span><span class="badge" hidden></span></button>';
    }
    wrap.innerHTML = html;
    wrap.addEventListener('click', function (e) { var b = e.target.closest('.env'); if (b) onEnvelope(b); });
  }

  /* ---------- Estado desde el servidor ---------- */
  var state = null, offset = 0, tick = null;
  function load() {
    var url = '/api/advent?lang=' + lang + (previewMode ? '&simulate=' + encodeURIComponent(simulate) : '');
    var headers = previewMode ? { 'x-advent-admin': adminToken } : {};
    return fetch(url, { cache: 'no-store', headers: headers }).then(function (r) {
      if (r.status === 503) { renderMessage(t('soon')); throw 'soon'; }
      if (!r.ok) throw r.status;
      return r.json();
    }).then(function (data) {
      state = data;
      offset = previewMode ? 0 : data.now - Date.now();
      if (previewMode) { simStart = Date.now(); }
      render();
      return data;
    }).catch(function (e) {
      if (e === 'soon') return;
      $('#status').innerHTML = '<p class="msg">' + esc(t('error')) + '</p><button class="cta ghost" type="button" id="retry">' + esc(t('retry')) + '</button>';
      $('#retry').onclick = load;
    });
  }
  var simStart = 0;
  function serverNow() { return previewMode ? state.now + (Date.now() - simStart) : Date.now() + offset; }
  function renderMessage(msg) { $('#status').innerHTML = '<p class="msg">' + esc(msg) + '</p>'; }

  function render() {
    if (previewMode) { var b = $('#preview-banner'); b.hidden = false; b.textContent = t('preview', { d: simulate }); }
    $('#legal').textContent = state.conditions || t('legal');
    var openedToday = state.phase === 'active' && wasOpened(state.today);
    state.states.forEach(function (x) {
      var el = document.querySelector('.env[data-day="' + x.day + '"]');
      if (!el) return;
      var s = x.state;
      el.className = 'env' + (x.day === 24 ? ' big' : '') + ' is-' + s + (s === 'available' && openedToday ? ' is-opened' : '');
      var badge = el.querySelector('.badge');
      if (s === 'future') { badge.hidden = false; badge.className = 'badge lock'; badge.innerHTML = LOCK; }
      else if (s === 'available' && openedToday) { badge.hidden = false; badge.className = 'badge done'; badge.innerHTML = CHECK; }
      else { badge.hidden = true; badge.innerHTML = ''; }
      var sk = s === 'available' ? (openedToday ? 'sOpened' : 'sAvailable') : s === 'future' ? 'sFuture' : s === 'expired' ? 'sExpired' : 'sInactive';
      el.setAttribute('aria-label', t('envAria', { d: x.day, s: t(sk) }));
    });
    renderStatus();
    clearInterval(tick); tick = setInterval(updateCount, 1000); updateCount();
  }
  function countHTML(withDays) {
    return '<div class="count" aria-hidden="true">' + (withDays ? '<div><b data-u="d">00</b><span>' + t('days') + '</span></div>' : '') +
      '<div><b data-u="h">00</b><span>' + t('hours') + '</span></div><div><b data-u="m">00</b><span>' + t('mins') + '</span></div><div><b data-u="s">00</b><span>' + t('secs') + '</span></div></div>';
  }
  function renderStatus() {
    var st = $('#status'), s = state, h = '';
    if (s.phase === 'off') h = '<p class="msg">' + esc(t('off')) + '</p>';
    else if (s.phase === 'before') h = '<p class="msg">' + t('before') + '</p><div class="progress"><span class="lbl">' + esc(t('startsIn')) + '</span></div>' + countHTML(true) + '<p class="small">' + esc(t('beforeSmall')) + '</p>';
    else if (s.phase === 'after') h = '<p class="msg">' + t('after') + '</p><p class="small">' + esc(t('afterSmall')) + '</p><a class="cta" data-track="booking_click" href="' + BOOKSY + '" target="_blank" rel="noopener">' + esc(t('book')) + '</a>';
    else {
      var opened = wasOpened(s.today), avail = !!s.surprise;
      h = '<div class="progress"><span class="lbl">' + esc(t('dayOf', { d: s.day, t: s.total })) + '</span><div class="bar"><i style="width:' + (s.day / s.total * 100) + '%"></i></div></div>';
      if (!opened && avail) h += '<p class="msg"><strong>' + esc(t('ready')) + '</strong></p><button class="cta" type="button" id="open-today">' + esc(t('openToday')) + '</button>';
      else if (opened && s.day >= s.endDay) h += '<p class="msg">' + esc(t('lastDay')) + '</p><button class="cta ghost" type="button" id="open-today">' + esc(t('seeAgain')) + '</button>';
      else h += (opened ? '<p class="msg">' + esc(t('tomorrow')) + '</p>' : '') + (avail && opened ? '<button class="cta ghost" type="button" id="open-today">' + esc(t('seeAgain')) + '</button>' : '');
      if (s.day < s.endDay) h += '<div class="progress" style="margin-top:14px"><span class="lbl">' + esc(t('nextIn')) + '</span></div>' + countHTML(false);
    }
    st.innerHTML = h;
    var ot = $('#open-today');
    if (ot) ot.onclick = function () { var el = document.querySelector('.env[data-day="' + s.day + '"]'); if (el) { el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' }); setTimeout(function () { onEnvelope(el); }, reduced ? 0 : 450); } };
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function updateCount() {
    if (!state || !state.target) return;
    var left = state.target - serverNow();
    if (left <= 0) { clearInterval(tick); setTimeout(load, 1200); return; }
    var sec = Math.floor(left / 1000), d = Math.floor(sec / 86400), hasDays = !!document.querySelector('.count [data-u="d"]');
    var hh = hasDays ? Math.floor(sec % 86400 / 3600) : Math.floor(sec / 3600);
    var set = function (u, v) { var el = document.querySelector('.count [data-u="' + u + '"]'); if (el) el.textContent = pad(v); };
    set('d', d); set('h', hh); set('m', Math.floor(sec % 3600 / 60)); set('s', sec % 60);
  }

  /* ---------- Toque en un sobre ---------- */
  var lastEnv = null;
  function onEnvelope(el) {
    if (!state) return;
    var day = +el.getAttribute('data-day'), x = state.states.find(function (s) { return s.day === day; });
    if (!x) return;
    if (x.state === 'future') return toast(t('future'));
    if (x.state === 'expired') return toast(t('expired'));
    if (x.state === 'inactive' || !state.surprise) return toast(t('inactive'));
    lastEnv = el;
    var first = !wasOpened(state.today);
    if (first) { markOpened(state.today); track('open', day); }
    openSequence(el, state.surprise, !first);
  }

  /* ---------- Animación de apertura ---------- */
  var ov = $('#ov'), big = $('#big-env'), hint = $('#hint'), cardView = $('#card-view'), revealFn = null;
  function openSequence(src, sur, quick) {
    var c = COLORS[+src.getAttribute('data-color')] || COLORS[0];
    big.style.setProperty('--c1', c.c1); big.style.setProperty('--c2', c.c2);
    big.className = 'big-env'; big.style.transform = ''; hint.classList.remove('on');
    cardView.hidden = true; cardView.classList.remove('on'); cardView.innerHTML = '';
    $('#stage').style.display = '';
    ov.hidden = false; document.body.style.overflow = 'hidden';
    requestAnimationFrame(function () { ov.classList.add('on'); });
    if (reduced || quick) { $('#stage').style.display = 'none'; showCard(sur); return; }
    var sr = src.getBoundingClientRect(), tr = big.getBoundingClientRect();
    var dx = (sr.left + sr.width / 2) - (tr.left + tr.width / 2), dy = (sr.top + sr.height / 2) - (tr.top + tr.height / 2), sc = sr.width / tr.width;
    big.style.transform = 'translate(' + dx + 'px,' + dy + 'px) scale(' + sc + ')';
    src.style.visibility = 'hidden';
    big.getBoundingClientRect();
    big.classList.add('flying'); big.style.transform = 'none';
    setTimeout(function () { hint.classList.add('on'); big.focus({ preventScroll: true }); }, 1000);
    revealFn = function () {
      revealFn = null; hint.classList.remove('on');
      big.classList.add('broken');
      setTimeout(function () { big.classList.add('open'); }, 450);
      setTimeout(function () { var r = big.getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height * 0.1, sur.type === 'grand'); }, 1750);
      setTimeout(function () { big.classList.add('fade'); }, 2300);
      setTimeout(function () { $('#stage').style.display = 'none'; showCard(sur); }, 2700);
      if (sur.type === 'grand') { setTimeout(function () { burst(innerWidth * 0.25, innerHeight * 0.3, true); }, 2900); setTimeout(function () { burst(innerWidth * 0.75, innerHeight * 0.25, true); }, 3400); }
    };
  }
  big.addEventListener('click', function () { if (revealFn && hint.classList.contains('on')) revealFn(); });
  big.addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && revealFn) { e.preventDefault(); if (!hint.classList.contains('on')) hint.classList.add('on'); revealFn(); } });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !ov.hidden) closeOverlay(); });
  function closeOverlay() {
    ov.classList.remove('on'); revealFn = null;
    setTimeout(function () { ov.hidden = true; document.body.style.overflow = ''; if (lastEnv) { lastEnv.style.visibility = ''; lastEnv.focus({ preventScroll: true }); } render(); }, reduced ? 0 : 400);
  }

  /* ---------- Tarjeta ---------- */
  var BRANCH = '<svg class="branch" viewBox="0 0 260 40" fill="none" stroke="currentColor" stroke-linecap="round" aria-hidden="true">' +
    '<path d="M20 22 Q130 8 240 22" stroke-width="1.4"/>' +
    (function () { var s = ''; for (var i = 0; i < 16; i++) { var x = 30 + i * 13, y = 22 - Math.sin((x - 20) / 220 * Math.PI) * 13; s += '<path d="M' + x + ' ' + y.toFixed(1) + ' l-6 -7 M' + x + ' ' + y.toFixed(1) + ' l-6 7" stroke-width="1.1" opacity=".8"/>'; } return s; })() +
    '<circle cx="130" cy="20" r="4" fill="currentColor"/><circle cx="96" cy="26" r="2.6" fill="currentColor" opacity=".7"/><circle cx="164" cy="26" r="2.6" fill="currentColor" opacity=".7"/>' +
    '<path d="M60 6 l1.6 3.4 3.6.5-2.6 2.5.6 3.6-3.2-1.7-3.2 1.7.6-3.6-2.6-2.5 3.6-.5z" fill="currentColor" stroke="none" opacity=".8"/>' +
    '<path d="M200 6 l1.6 3.4 3.6.5-2.6 2.5.6 3.6-3.2-1.7-3.2 1.7.6-3.6-2.6-2.5 3.6-.5z" fill="currentColor" stroke="none" opacity=".8"/></svg>';
  function kindLabel(type) { return type === 'grand' ? t('kindGrand') : type === 'message' ? t('kindMessage') : t('kindGift'); }
  var current = null;
  function showCard(sur) {
    current = sur;
    var dateStr = fmtDate(state.today);
    var h = '<article class="xcard ' + esc(sur.type) + '" aria-live="polite">' + BRANCH +
      '<img class="logo" src="/img/logo-il.png?v=2" alt="IL Beauty Academy" width="44" height="44"/>' +
      '<div class="bname">IL BEAUTY ACADEMY</div><div class="date">' + esc(t('dayDate', { d: sur.day, date: dateStr })) + '</div>' +
      '<div class="kind">' + esc(kindLabel(sur.type)) + '</div>' +
      (sur.title ? '<p class="note" style="margin:0 0 8px">' + esc(sur.title) + '</p>' : '') +
      '<p class="main">' + esc(sur.text) + '</p>' +
      (sur.note ? '<p class="note">' + esc(sur.note) + '</p>' : '') +
      (sur.image ? '<img class="img" src="' + esc(sur.image) + '" alt=""/>' : '') +
      (sur.conditions ? '<p class="cond">' + esc(sur.conditions) + '</p>' : '') +
      (sur.type !== 'message' ? '<p class="cond">' + esc(t('presentCard')) + '</p>' : '') +
      (sur.validUntil ? '<p class="valid">' + esc(t('validUntil', { date: fmtDate(sur.validUntil) })) + '</p>' : '') +
      (sur.type !== 'message' ? '<p class="legal">' + esc(state.conditions || t('legal')) + '</p>' : '') +
      '<div class="stars">★ ★ ★</div></article>' +
      '<div class="actions">' +
      '<a class="cta" id="a-book" href="' + BOOKSY + '" target="_blank" rel="noopener">' + esc(t('book')) + '</a>' +
      '<div class="row"><button class="cta ghost sm" type="button" id="a-save">' + esc(t('save')) + '</button><button class="cta ghost sm" type="button" id="a-share">' + esc(t('share')) + '</button></div>' +
      '<a class="cta wa" id="a-wa" href="' + waLink(sur.day) + '" target="_blank" rel="noopener">' + esc(t('wa')) + '</a>' +
      '<button class="cta ghost" type="button" id="a-back">' + esc(t('back')) + '</button>' +
      '<p class="after-msg">' + esc(state.day >= state.endDay ? t('lastDay') : t('tomorrow')) + '</p></div>';
    cardView.innerHTML = h; cardView.hidden = false;
    requestAnimationFrame(function () { cardView.classList.add('on'); });
    track('view', sur.day);
    $('#a-book').onclick = function () { track('booking_click', sur.day); };
    $('#a-wa').onclick = function () { track('whatsapp', sur.day); };
    $('#a-share').onclick = function () { shareLink(sur.day); };
    $('#a-save').onclick = function () { saveCard(sur); };
    $('#a-back').onclick = closeOverlay;
    setTimeout(function () { var b = $('#a-book'); if (b) b.focus({ preventScroll: true }); }, 50);
  }
  function shareUrl(src) { return SITE + '?utm_source=' + src + '&utm_medium=share'; }
  function waLink(day) { return 'https://wa.me/?text=' + encodeURIComponent(t('shareText', { d: day }) + ' ' + shareUrl('whatsapp')); }
  function shareLink(day) {
    track('share', day);
    var data = { title: t('shareTitle'), text: t('shareText', { d: day }), url: shareUrl('share') };
    if (navigator.share) { navigator.share(data).catch(function () {}); return; }
    var txt = data.text + ' ' + data.url;
    if (navigator.clipboard) navigator.clipboard.writeText(txt).then(function () { toast(t('copied')); }, function () { prompt('', txt); });
    else prompt('', txt);
  }

  /* ---------- Guardar la tarjeta como imagen ---------- */
  function loadImg(src) { return new Promise(function (ok) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = function () { ok(null); }; i.src = src; }); }
  function spaced(ctx, text, x, y, sp) { var w = 0, i; for (i = 0; i < text.length; i++) w += ctx.measureText(text[i]).width + sp; w -= sp; var cx = x - w / 2; for (i = 0; i < text.length; i++) { ctx.fillText(text[i], cx, y); cx += ctx.measureText(text[i]).width + sp; } }
  function wrap(ctx, text, maxW) { var words = String(text).split(/\s+/), lines = [], line = ''; words.forEach(function (w) { var test = line ? line + ' ' + w : w; if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = w; } else line = test; }); if (line) lines.push(line); return lines; }
  function saveCard(sur) {
    track('save', sur.day);
    var grand = sur.type === 'grand';
    Promise.all([loadImg('/img/logo-il.png?v=2'), document.fonts ? document.fonts.load('600 64px "Cormorant Garamond"').then(function () { return document.fonts.load('700 30px "Montserrat"'); }).catch(function () {}) : null]).then(function (res) {
      var logo = res[0], W2 = 1080, H2 = 1350, cv = document.createElement('canvas'); cv.width = W2; cv.height = H2;
      var x = cv.getContext('2d'), g = x.createRadialGradient(W2 / 2, 0, 50, W2 / 2, H2 * 0.6, H2);
      if (grand) { g.addColorStop(0, '#2a2219'); g.addColorStop(1, '#0f0c09'); } else { g.addColorStop(0, '#fffdf6'); g.addColorStop(.7, '#f4e8cf'); g.addColorStop(1, '#e8d6b0'); }
      x.fillStyle = g; x.fillRect(0, 0, W2, H2);
      x.strokeStyle = grand ? '#E9CF7A' : '#8C6A2A'; x.lineWidth = 4; x.strokeRect(36, 36, W2 - 72, H2 - 72);
      x.strokeStyle = grand ? 'rgba(233,207,122,.5)' : 'rgba(201,168,76,.6)'; x.lineWidth = 2; x.strokeRect(54, 54, W2 - 108, H2 - 108);
      x.textAlign = 'left'; x.textBaseline = 'alphabetic';
      var ink = grand ? '#FAF5EA' : '#14110d', gold = grand ? '#E9CF7A' : '#8C6A2A', muted = grand ? '#b9ad97' : '#6f695f';
      if (logo) x.drawImage(logo, W2 / 2 - 70, 110, 140, 140);
      x.fillStyle = gold; x.font = '700 30px Montserrat, Arial'; spaced(x, 'IL BEAUTY ACADEMY', W2 / 2, 300, 10);
      x.font = '600 24px Montserrat, Arial'; spaced(x, t('imgTitle'), W2 / 2, 345, 5);
      x.fillStyle = muted; x.font = '500 28px Montserrat, Arial'; x.textAlign = 'center'; x.fillText(t('dayDate', { d: sur.day, date: fmtDate(state.today) }), W2 / 2, 400);
      var label = kindLabel(sur.type).toUpperCase(); x.font = '700 26px Montserrat, Arial'; var lw = 70 + (label.length - 1) * 4; for (var li = 0; li < label.length; li++) lw += x.measureText(label[li]).width;
      x.fillStyle = grand ? '#C9A84C' : '#14110d'; roundRect(x, W2 / 2 - lw / 2, 450, lw, 62, 31); x.fill();
      x.fillStyle = grand ? '#14110d' : '#E9CF7A'; x.textAlign = 'left'; spaced(x, label, W2 / 2, 491, 4);
      x.textAlign = 'center'; x.fillStyle = grand ? '#E9CF7A' : ink;
      var size = grand ? 86 : 74, lines;
      do { x.font = (sur.type === 'message' ? 'italic 500 ' : '600 ') + size + 'px "Cormorant Garamond", Georgia, serif'; lines = wrap(x, sur.text, W2 - 220); size -= 4; } while (lines.length > 4 && size > 44);
      var mainFont = x.font, noteLines = [];
      if (sur.note) { x.font = 'italic 500 40px "Cormorant Garamond", Georgia, serif'; noteLines = wrap(x, sur.note, W2 - 240); x.font = mainFont; }
      var blockH = lines.length * size * 1.18 + (noteLines.length ? 20 + noteLines.length * 54 : 0);
      var y = Math.max(590, 545 + (430 - blockH) / 2) + size * 0.85;
      lines.forEach(function (l) { x.fillText(l, W2 / 2, y); y += size * 1.18; });
      if (noteLines.length) { x.font = 'italic 500 40px "Cormorant Garamond", Georgia, serif'; x.fillStyle = grand ? '#E8D7B4' : '#3b352c'; y += 10; noteLines.forEach(function (l) { x.fillText(l, W2 / 2, y); y += 54; }); }
      x.fillStyle = gold; x.font = '400 34px Georgia, serif'; x.fillText('\u2605   \u2605   \u2605', W2 / 2, Math.max(y + 20, 1010));
      y = Math.max(y + 90, 1080);
      x.font = '500 26px Montserrat, Arial'; x.fillStyle = muted;
      if (sur.type !== 'message') { wrap(x, t('presentCard'), W2 - 240).forEach(function (l) { x.fillText(l, W2 / 2, y); y += 36; }); }
      if (sur.validUntil) { x.fillStyle = gold; x.font = '600 26px Montserrat, Arial'; x.fillText(t('validUntil', { date: fmtDate(sur.validUntil) }), W2 / 2, y); y += 40; }
      if (sur.type !== 'message') { x.font = '400 21px Montserrat, Arial'; x.fillStyle = muted; wrap(x, state.conditions || t('legal'), W2 - 260).forEach(function (l) { x.fillText(l, W2 / 2, y); y += 30; }); }
      x.fillStyle = gold; x.font = '600 26px Montserrat, Arial'; x.fillText('ilbeautyacademy.com/navidad', W2 / 2, H2 - 100);
      cv.toBlob(function (blob) {
        var name = 'IL-Beauty-Navidad-dia-' + sur.day + '.png';
        var file = typeof File === 'function' ? new File([blob], name, { type: 'image/png' }) : null;
        if (file && navigator.canShare && navigator.canShare({ files: [file] }) && /iphone|ipad|android/i.test(navigator.userAgent)) {
          navigator.share({ files: [file], title: t('shareTitle') }).catch(function () {});
        } else {
          var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
          setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500); toast(t('saved'));
        }
      }, 'image/png');
    });
  }
  function roundRect(x, a, b, w, h, r) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }

  /* ---------- Destellos y partículas ---------- */
  var fx = $('#fx-burst'), fctx = fx.getContext('2d'), parts = [], fxRun = false;
  function burst(cx, cy, grand) {
    if (reduced) return;
    var dpr = Math.min(2, devicePixelRatio || 1); fx.width = innerWidth * dpr; fx.height = innerHeight * dpr; fctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var n = grand ? 170 : 110;
    for (var i = 0; i < n; i++) { var a = Math.random() * Math.PI * 2, sp = 2 + Math.random() * (grand ? 7 : 5.5);
      parts.push({ x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 2.5, life: 1, d: 0.008 + Math.random() * 0.012, s: 1.5 + Math.random() * 3, star: Math.random() < 0.3, c: ['#fff6d0', '#E9CF7A', '#C9A84C', '#F3D98A', '#ffffff'][i % 5] }); }
    if (!fxRun) { fxRun = true; requestAnimationFrame(stepFx); }
  }
  function stepFx() {
    fctx.clearRect(0, 0, fx.width, fx.height);
    parts = parts.filter(function (p) { return p.life > 0; });
    parts.forEach(function (p) {
      p.x += p.vx; p.y += p.vy; p.vy += 0.07; p.vx *= 0.99; p.life -= p.d;
      fctx.globalAlpha = Math.max(0, p.life); fctx.fillStyle = p.c;
      if (p.star) { fctx.beginPath(); for (var k = 0; k < 8; k++) { var r = k % 2 ? p.s * 0.6 : p.s * 2.4, a = k * Math.PI / 4; fctx.lineTo(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r); } fctx.fill(); }
      else { fctx.beginPath(); fctx.arc(p.x, p.y, p.s, 0, Math.PI * 2); fctx.fill(); }
    });
    fctx.globalAlpha = 1;
    if (parts.length) requestAnimationFrame(stepFx); else { fxRun = false; fctx.clearRect(0, 0, fx.width, fx.height); }
  }

  /* ---------- Nieve suave y partículas doradas de fondo ---------- */
  (function bg() {
    var c = $('#fx-bg'), x = c.getContext('2d'), flakes = [], dpr = Math.min(2, devicePixelRatio || 1), W3, H3, running = true;
    function size() { W3 = innerWidth; H3 = innerHeight; c.width = W3 * dpr; c.height = H3 * dpr; x.setTransform(dpr, 0, 0, dpr, 0, 0); }
    size(); addEventListener('resize', size);
    var n = reduced ? 0 : Math.round(Math.min(90, W3 / 9));
    for (var i = 0; i < n; i++) flakes.push({ x: Math.random() * W3, y: Math.random() * H3, r: Math.random() < 0.18 ? 1 + Math.random() * 1.6 : 0.6 + Math.random() * 1.8, gold: Math.random() < 0.18, vy: 0.2 + Math.random() * 0.6, ph: Math.random() * 6 });
    document.addEventListener('visibilitychange', function () { running = !document.hidden; if (running) requestAnimationFrame(step); });
    function step() {
      if (!running) return;
      x.clearRect(0, 0, W3, H3);
      flakes.forEach(function (f) {
        f.ph += 0.01; f.y += f.gold ? -f.vy * 0.4 : f.vy; f.x += Math.sin(f.ph) * 0.3;
        if (f.y > H3 + 5) { f.y = -5; f.x = Math.random() * W3; } if (f.y < -5) { f.y = H3 + 5; f.x = Math.random() * W3; }
        x.globalAlpha = f.gold ? 0.35 + Math.sin(f.ph * 3) * 0.25 : 0.55;
        x.fillStyle = f.gold ? '#E9CF7A' : '#ffffff';
        x.beginPath(); x.arc(f.x, f.y, f.r, 0, Math.PI * 2); x.fill();
      });
      x.globalAlpha = 1;
      requestAnimationFrame(step);
    }
    if (n) requestAnimationFrame(step);
  })();

  /* ---------- Inicio ---------- */
  document.querySelectorAll('.lang button').forEach(function (b) {
    b.addEventListener('click', function () {
      var l = b.getAttribute('data-lang'); if (l === lang) return;
      lang = l; try { localStorage.setItem('il-lang', l); } catch (e) {}
      applyLang(); if (!ov.hidden) closeOverlay(); load();
    });
  });
  document.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('a[data-track]'); if (a) track(a.getAttribute('data-track'), state && state.day); });
  applyLang(); buildTree(); load().then(function () { track('visit', state && state.day); });
})();
