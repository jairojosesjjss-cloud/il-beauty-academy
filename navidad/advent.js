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
      xmasTitle: '¡Feliz Navidad!', xmasMsg: 'Gracias por acompañarnos en estos 24 días de belleza. Que esta Navidad te llene de amor, luz y momentos para consentirte. Con cariño, IL Beauty Academy.',
      after: '<strong>¡Gracias por vivir esta Navidad con nosotras!</strong>', afterSmall: 'Esperamos que hayas disfrutado cada sorpresa. Te esperamos en el salón para consentirte.',
      off: 'El calendario no está disponible por ahora.', soon: 'El calendario estará disponible muy pronto.',
      error: 'No pudimos cargar el calendario. Revisa tu conexión e inténtalo de nuevo.', retry: 'Reintentar',
      dayOf: 'Día {d} de {t}', days: 'Días', hours: 'Horas', mins: 'Min', secs: 'Seg',
      future: 'La magia todavía está por llegar. Regresa el día indicado.',
      expired: 'Esta sorpresa ya expiró. ¡No te pierdas la próxima!',
      inactive: 'Esta sorpresa no está disponible.',
      envAria: 'Sobre del día {d}: {s}', sAvailable: 'disponible hoy', sFuture: 'bloqueado', sExpired: 'expirado', sOpened: 'abierto hoy', sInactive: 'no disponible',
      kindGift: 'Tu regalo de hoy', kindMessage: 'Mensaje del día', kindGrand: 'Gran regalo de Navidad',
      dayDate: 'Día {d} · {date}', discovered: 'Descubierta el {date}', validUntil: 'Canjeable hasta el {date}, previa reserva y sujeto a disponibilidad.',
      book: 'Reservar mi cita', save: 'Guardar mi tarjeta', share: 'Compartir mi sorpresa', wa: 'Compartir por WhatsApp', back: 'Volver al árbol',
      saved: 'Tu tarjeta se guardó como imagen.', copied: 'Enlace copiado. ¡Compártelo!',
      shareText: 'Abrí mi sorpresa del día {d} en el calendario de Navidad de IL Beauty Academy 🎄✨ Descubre la tuya:',
      shareTitle: '24 Días de Belleza y Navidad · IL Beauty Academy',
      imgTitle: '24 DÍAS DE BELLEZA Y NAVIDAD', presentCard: 'Presenta esta tarjeta al reservar tu cita.',
      preview: 'Vista previa privada · fecha simulada: {d}',
      shareCal: 'Compartir el calendario por WhatsApp', shareShort: 'Compartir calendario', launchIn: 'Falta para el lanzamiento', bookBooksy: 'Reserva tu cita en Booksy', merry: '¡Feliz Navidad!', prevCard: 'Día anterior', nextCard: 'Día siguiente',
      shareCalText: '🎄✨ IL Beauty Academy tiene un calendario de Navidad con 24 sorpresas de belleza. ¡Descubre la de hoy!',
      launchNote: '1 de diciembre · 12:00 a. m. (hora de California)',
      testTitle: 'Modo de prueba privado', testIntro: 'Escribe la contraseña de tu panel para abrir los sobres y probar la animación.',
      testPw: 'Contraseña del panel', testEnter: 'Entrar al modo de prueba', testBad: 'Contraseña incorrecta.', testNoCfg: 'Primero configura las claves del calendario en Vercel.',
      testOn: 'Toca cualquier sobre para ver la animación y su tarjeta.', testLocked: 'Demasiados intentos. Espera 15 minutos e inténtalo de nuevo.',
      codeLbl: 'Código de canje', codeHint: 'Muéstralo en el salón al canjear tu regalo.', codeSample: 'Ejemplo de prueba: no válido para canjear.', codeWait: 'Generando tu código…', codeErr: 'No pudimos generar tu código. Toca para reintentar.',
      testBanner: 'Modo de prueba privado · solo tú lo ves · no cambia el calendario público', testExit: 'Salir'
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
      xmasTitle: 'Merry Christmas!', xmasMsg: 'Thank you for joining us for these 24 days of beauty. May this Christmas fill you with love, light and moments to pamper yourself. With love, IL Beauty Academy.',
      after: '<strong>Thank you for spending this Christmas with us!</strong>', afterSmall: 'We hope you enjoyed every surprise. We look forward to pampering you at the salon.',
      off: 'The calendar is not available right now.', soon: 'The calendar will be available very soon.',
      error: 'We couldn\'t load the calendar. Check your connection and try again.', retry: 'Try again',
      dayOf: 'Day {d} of {t}', days: 'Days', hours: 'Hours', mins: 'Min', secs: 'Sec',
      future: 'The magic is still on its way. Come back on the right day.',
      expired: 'This surprise has expired. Don\'t miss the next one!',
      inactive: 'This surprise is not available.',
      envAria: 'Envelope for day {d}: {s}', sAvailable: 'available today', sFuture: 'locked', sExpired: 'expired', sOpened: 'opened today', sInactive: 'not available',
      kindGift: 'Your gift of the day', kindMessage: 'Message of the day', kindGrand: 'Grand Christmas gift',
      dayDate: 'Day {d} · {date}', discovered: 'Discovered on {date}', validUntil: 'Redeemable until {date} with a prior booking and subject to availability.',
      book: 'Book my appointment', save: 'Save my card', share: 'Share my surprise', wa: 'Share on WhatsApp', back: 'Back to the tree',
      saved: 'Your card was saved as an image.', copied: 'Link copied. Share it!',
      shareText: 'I opened my day {d} surprise on the IL Beauty Academy Christmas calendar 🎄✨ Discover yours:',
      shareTitle: '24 Days of Beauty & Christmas Magic · IL Beauty Academy',
      imgTitle: '24 DAYS OF BEAUTY & CHRISTMAS MAGIC', presentCard: 'Show this card when you book your appointment.',
      preview: 'Private preview · simulated date: {d}',
      shareCal: 'Share the calendar on WhatsApp', shareShort: 'Share calendar', launchIn: 'Time until launch', bookBooksy: 'Book your appointment on Booksy', merry: 'Merry Christmas!', prevCard: 'Previous day', nextCard: 'Next day',
      shareCalText: '🎄✨ IL Beauty Academy has a Christmas calendar with 24 beauty surprises. Discover today\'s!',
      launchNote: 'December 1 · 12:00 a.m. (California time)',
      testTitle: 'Private test mode', testIntro: 'Enter your panel password to open the envelopes and test the animation.',
      testPw: 'Panel password', testEnter: 'Enter test mode', testBad: 'Wrong password.', testNoCfg: 'Set up the calendar keys in Vercel first.',
      testOn: 'Tap any envelope to see the animation and its card.', testLocked: 'Too many attempts. Wait 15 minutes and try again.',
      codeLbl: 'Redemption code', codeHint: 'Show it at the salon to redeem your gift.', codeSample: 'Test sample: not valid for redemption.', codeWait: 'Generating your code…', codeErr: 'We couldn\'t generate your code. Tap to retry.',
      testBanner: 'Private test mode · only you can see it · the public calendar is unchanged', testExit: 'Exit'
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
  var SKEY = 'il-advent-admin';
  function readSession() { try { var o = JSON.parse(localStorage.getItem(SKEY) || 'null'); if (o && o.token && o.exp > Date.now()) return o.token; localStorage.removeItem(SKEY); } catch (e) { try { localStorage.removeItem(SKEY); } catch (x) {} } return null; }
  function clearSession() { adminToken = null; try { localStorage.removeItem(SKEY); } catch (e) {} }
  var adminToken = readSession();
  var testMode = params.has('prueba') || params.has('test');
  // Se activan solo después de que el servidor confirme la sesión.
  var previewMode = false, testOn = false, privateMode = false;
  function verifySession() {
    if (!adminToken || !(simulate || testMode)) return Promise.resolve();
    return fetch('/api/advent-admin?check=1', { cache: 'no-store', headers: { Authorization: 'Bearer ' + adminToken } })
      .then(function (r) { if (r.ok) { previewMode = !!simulate; testOn = testMode; privateMode = previewMode || testOn; } else clearSession(); })
      .catch(function () {});
  }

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
    if (privateMode) return;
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
    { c1: '#0e0c0a', c2: '#2a2520' }, { c1: '#a9832f', c2: '#f0d88f' },
    { c1: '#cdb68c', c2: '#f3e6cb' }, { c1: '#e7dcc6', c2: '#fffcf4' }
  ];
  var ROWS = [[150, 0, [1]], [230, 80, [2, 3]], [310, 80, [4, 5, 6]], [390, 95, [7, 8, 9]], [470, 90, [10, 11, 12, 13]], [550, 84, [14, 15, 16, 17, 18]], [630, 98, [19, 20, 21, 22, 23]]];
  var LIGHTS = [[303.5,119.8],[304.6,119],[305.6,118],[306.7,117.1],[307.7,116.1],[308.7,115.1],[309.8,114.1],[310.8,113],[311.8,111.9],[220.4,186],[222.3,187.4],[224.2,188.7],[226.1,190],[228,191.3],[229.9,192.6],[231.8,193.8],[233.8,194.9],[348.6,279.4],[351.5,278],[146.4,353],[150.7,354.8],[155,356.5],[159.3,358.2],[163.6,359.9],[226.1,378.5],[230.8,379.5],[235.4,380.4],[321.1,390],[325.5,390.1],[330,390.1],[192.2,476.3],[277.6,472.6],[283.5,472],[369,457.1],[428.2,439.5],[433.4,437.6],[438.6,435.6],[89,516],[95.1,518.1],[101.2,520.2],[406.7,561.8],[490.7,556.6],[36.2,636],[131,640.9],[139.4,641.1],[229.5,639.4],[237.5,638.9],[322.8,630.6],[330.4,629.6],[425.2,611.4],[432.2,609.6],[466.8,600.1],[487.2,593.8],[331.1,622],[348.4,276.8],[319.9,277],[201.8,589.5],[291.1,105.3],[234.8,269.1],[193,257.3],[222.5,349.8],[225,280.1],[203.9,516.4],[301.4,94.8],[349.2,581.8],[334.2,430.1],[279,102],[136.2,624.6],[275.5,95.1],[404.3,597.8],[411.4,423.2],[282,102.6],[362.1,431.3],[310.4,199.7],[218,512.3],[261.6,109.7],[415.7,519.8],[255.6,261.8],[325.3,356.1],[289.9,269.9],[426.3,501.6],[216.6,503.4],[326.2,178.9],[341.9,359.1],[311.2,185.6],[353.1,425.8],[326.9,509.7],[364.9,438.5],[333.3,517.4],[290.6,106.2],[210.2,340.2],[330.4,387.2],[407.1,508.3],[265,279.4],[381.5,580.4]];
  var W = 560, H = 820;
  function positions() {
    var pos = {};
    ROWS.forEach(function (r) { var n = r[2].length; r[2].forEach(function (day, i) { pos[day] = { x: 280 + (i - (n - 1) / 2) * r[1], y: r[0] }; }); });
    pos[24] = { x: 280, y: 742 };
    return pos;
  }
  function defs() {
    var pts = [], n = 30;
    for (var i = 0; i < n; i++) { var a = i / n * Math.PI * 2, rr = 45 + (i % 2 ? 1.8 : -1.2) + Math.sin(i * 2.7) * 1.6; pts.push((50 + Math.cos(a) * rr).toFixed(1) + ' ' + (50 + Math.sin(a) * rr).toFixed(1)); }
    $('#defs').innerHTML =
      '<radialGradient id="waxg" cx=".36" cy=".3" r=".75"><stop offset="0" stop-color="#fff4c8"/><stop offset=".22" stop-color="#efd389"/><stop offset=".58" stop-color="#c49b43"/><stop offset=".86" stop-color="#86621f"/><stop offset="1" stop-color="#5a400e"/></radialGradient>' +
      '<symbol id="wax" viewBox="0 0 100 100"><path d="M' + pts.join(' L') + ' Z" fill="url(#waxg)"/>' +
      '<circle cx="50" cy="50" r="33" fill="none" stroke="#6b4c15" stroke-opacity=".55" stroke-width="2.4"/><circle cx="50" cy="50" r="30" fill="none" stroke="#fff0b8" stroke-opacity=".35"/>' +
      '<text x="51" y="62" text-anchor="middle" font-family="Cormorant Garamond,Georgia,serif" font-weight="700" font-size="34" fill="#fff3c4" fill-opacity=".6">IL</text>' +
      '<text x="50" y="61" text-anchor="middle" font-family="Cormorant Garamond,Georgia,serif" font-weight="700" font-size="34" fill="#6b4c15">IL</text></symbol>';
  }
  function fxSVG() {
    var s = '<svg class="t-fx" viewBox="0 0 560 820" aria-hidden="true"><defs>' +
      '<radialGradient id="lgt"><stop offset="0" stop-color="#fffbe6"/><stop offset=".25" stop-color="#ffd98a" stop-opacity=".9"/><stop offset="1" stop-color="#e0a040" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="sgl"><stop offset="0" stop-color="#fff6d0" stop-opacity=".9"/><stop offset=".35" stop-color="#E9CF7A" stop-opacity=".45"/><stop offset="1" stop-color="#C9A84C" stop-opacity="0"/></radialGradient></defs>';
    LIGHTS.forEach(function (l, i) { s += '<circle class="tw" cx="' + l[0] + '" cy="' + l[1] + '" r="' + (i % 3 ? 6 : 8) + '" fill="url(#lgt)" style="animation-delay:' + ((i * 0.37) % 3.2).toFixed(2) + 's"/>'; });
    // estrella facetada
    var cx = 280, cy = 50, R = 30, r = 12, o = [], inn = [];
    for (var k = 0; k < 5; k++) { var a = -Math.PI / 2 + k * Math.PI * 2 / 5, b = a + Math.PI / 5; o.push([cx + Math.cos(a) * R, cy + Math.sin(a) * R]); inn.push([cx + Math.cos(b) * r, cy + Math.sin(b) * r]); }
    s += '<g class="rays">';
    for (var q = 0; q < 16; q++) { var an = q * Math.PI / 8, len = q % 2 ? 62 : 92; s += '<path d="M' + cx + ' ' + cy + ' L' + (cx + Math.cos(an - 0.03) * len).toFixed(1) + ' ' + (cy + Math.sin(an - 0.03) * len).toFixed(1) + ' L' + (cx + Math.cos(an + 0.03) * len).toFixed(1) + ' ' + (cy + Math.sin(an + 0.03) * len).toFixed(1) + 'Z" fill="#F3D98A" fill-opacity=".1"/>'; }
    s += '</g><circle class="star-glow" cx="' + cx + '" cy="' + cy + '" r="58" fill="url(#sgl)"/>';
    var P = function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); };
    for (var k2 = 0; k2 < 5; k2++) {
      var prev = inn[(k2 + 4) % 5];
      s += '<polygon points="' + cx + ',' + cy + ' ' + P(prev) + ' ' + P(o[k2]) + '" fill="#fff0b8"/>';
      s += '<polygon points="' + cx + ',' + cy + ' ' + P(o[k2]) + ' ' + P(inn[k2]) + '" fill="#b88d30"/>';
    }
    s += '<circle cx="' + cx + '" cy="' + cy + '" r="2.2" fill="#fff"/></svg>';
    return s;
  }
  var BOW = '<svg class="bow" viewBox="0 0 120 60" aria-hidden="true"><defs><linearGradient id="bowg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff0b8"/><stop offset=".5" stop-color="#C9A84C"/><stop offset="1" stop-color="#7a5a1e"/></linearGradient></defs>' +
    '<path d="M60 40 C40 6 8 8 12 30 C15 46 42 46 60 40Z M60 40 C80 6 112 8 108 30 C105 46 78 46 60 40Z" fill="url(#bowg)" stroke="#6b4c15" stroke-width="1"/>' +
    '<path d="M54 42 L40 60 L48 60 L58 46Z M66 42 L80 60 L72 60 L62 46Z" fill="url(#bowg)" stroke="#6b4c15" stroke-width="1"/><ellipse cx="60" cy="40" rx="8" ry="7" fill="url(#bowg)" stroke="#6b4c15"/></svg>';
  var LOCK = '<svg viewBox="0 0 24 24" fill="none" stroke="#E9CF7A" stroke-width="2.2" stroke-linecap="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';
  var CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="#14110d" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5 9-10"/></svg>';

  var POS = positions();
  function buildTree() {
    defs();
    var wrap = $('#tree');
    var html = '<img class="t-img" src="/img/navidad/arbol.webp" alt="" decoding="async" fetchpriority="high"/>' + fxSVG();
    for (var d = 1; d <= 24; d++) {
      var pi = d === 24 ? 0 : [1, 3, 0, 2][(d + Math.floor((d - 1) / 4)) % 4], p = POS[d], big = d === 24;
      html += '<button type="button" class="env pal-' + pi + (big ? ' big' : '') + '" data-day="' + d + '" data-color="' + pi + '" style="left:' + (p.x / W * 100).toFixed(2) + '%;top:' + (p.y / H * 100).toFixed(2) + '%;--d:-' + ((d * 0.73) % 6).toFixed(2) + 's">' +
        '<span class="hang"><span class="cord"></span><span class="eb"><span class="fold"></span>' + (big ? '<span class="ribbon"></span>' : '') +
        '<span class="flapw"><span class="flap"></span></span><svg class="seal" viewBox="0 0 100 100" aria-hidden="true"><use href="#wax"/></svg><span class="n">' + d + '</span></span>' + (big ? BOW : '') + '</span>' +
        '<span class="badge" hidden></span></button>';
    }
    html += '<img class="t-front" src="/img/navidad/arbol-frente.webp" alt="" decoding="async"/>';
    wrap.innerHTML = html;
    wrap.addEventListener('click', function (e) { var b = e.target.closest('.env'); if (b) onEnvelope(b); });
  }

  /* ---------- Estado desde el servidor ---------- */
  var state = null, offset = 0, tick = null;
  function load() {
    var url = '/api/advent?lang=' + lang + (previewMode ? '&simulate=' + encodeURIComponent(simulate) : '');
    var headers = previewMode ? { Authorization: 'Bearer ' + adminToken } : {};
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
    if (testOn) { var b2 = $('#preview-banner'); b2.hidden = false; b2.innerHTML = esc(t('testBanner')) + ' <a href="/navidad/">' + esc(t('testExit')) + '</a>'; document.body.classList.add('test-mode'); }
    $('#legal').textContent = state.conditions || t('legal');
    var openedToday = state.phase === 'active' && wasOpened(state.today);
    state.states.forEach(function (x) {
      var el = document.querySelector('.env[data-day="' + x.day + '"]');
      if (!el) return;
      var s = x.state;
      el.className = 'env pal-' + el.getAttribute('data-color') + (x.day === 24 ? ' big' : '') + ' is-' + s + (s === 'available' && openedToday ? ' is-opened' : '');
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
    var u = function (k, l) { return '<div><b data-u="' + k + '">00</b><span>' + l + '</span></div>'; };
    return '<div class="count" role="timer" aria-hidden="true">' + (withDays ? u('d', t('days')) + '<i>:</i>' : '') +
      u('h', t('hours')) + '<i>:</i>' + u('m', t('mins')) + '<i>:</i>' + u('s', t('secs')) + '</div>';
  }
  function renderStatus() {
    var st = $('#status'), s = state, h = '', c = '';
    if (s.phase === 'off') h = '<p class="msg">' + esc(t('off')) + '</p>';
    else if (s.phase === 'before') c = '<span class="lbl">' + esc(t('launchIn')) + '</span>' + countHTML(true);
    else if (s.phase === 'after') h = '<p class="msg">' + t('after') + '</p><p class="small">' + esc(t('afterSmall')) + '</p>';
    else {
      var opened = wasOpened(s.today), avail = !!s.surprise;
      c = '<span class="lbl">' + esc(t('dayOf', { d: s.day, t: s.total })) + '</span><div class="bar"><i style="width:' + (s.day / s.total * 100) + '%"></i></div>' +
        (s.day < s.endDay ? '<span class="lbl sm">' + esc(t('nextIn')) + '</span>' + countHTML(false) : '<span class="merry">' + esc(t('merry')) + '</span>');
      if (!opened && avail) h = '<p class="msg"><strong>' + esc(t('ready')) + '</strong></p><button class="cta" type="button" id="open-today">' + esc(t('openToday')) + '</button>';
      else if (opened && s.day >= s.endDay) h = '<p class="msg">' + esc(t('lastDay')) + '</p><button class="cta ghost" type="button" id="open-today">' + esc(t('seeAgain')) + '</button>';
      else if (opened) h = '<p class="msg">' + esc(t('tomorrow')) + '</p>' + (avail ? '<button class="cta ghost" type="button" id="open-today">' + esc(t('seeAgain')) + '</button>' : '');
    }
    var corner = $('#corner'); corner.innerHTML = c; corner.hidden = !c;
    if (testMode && !adminToken) h = '<p class="msg"><strong>' + esc(t('testTitle')) + '</strong></p><p class="small">' + esc(t('testIntro')) + '</p><form class="test-box" id="test-form"><input type="password" id="test-pw" autocomplete="current-password" placeholder="' + esc(t('testPw')) + '" aria-label="' + esc(t('testPw')) + '"/><button class="cta" type="submit">' + esc(t('testEnter')) + '</button><p class="err" id="test-err" role="alert"></p></form>';
    else if (testOn) h = '<p class="msg"><strong>' + esc(t('testTitle')) + '</strong></p><p class="small">' + esc(t('testOn')) + '</p>' + h;
    st.innerHTML = h; st.hidden = !h;
    var tf = $('#test-form');
    if (tf) tf.onsubmit = function (e) {
      e.preventDefault(); var pw = $('#test-pw').value;
      fetch('/api/advent-admin', { method: 'POST', cache: 'no-store', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'login', password: pw }) })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { return [r.status, j]; }); })
        .then(function (x) {
          if (x[0] === 200 && x[1].token) { try { localStorage.setItem(SKEY, JSON.stringify({ token: x[1].token, exp: x[1].exp })); } catch (y) {} location.reload(); }
          else $('#test-err').textContent = x[0] === 503 ? t('testNoCfg') : x[0] === 429 ? t('testLocked') : t('testBad');
        }).catch(function () { $('#test-err').textContent = t('error'); });
    };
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

  function testFetch(day) {
    var dk = state.year + '-' + pad(state.month) + '-' + pad(day) + 'T09:00';
    return fetch('/api/advent?lang=' + lang + '&simulate=' + encodeURIComponent(dk), { cache: 'no-store', headers: { Authorization: 'Bearer ' + adminToken } })
      .then(function (r) { return r.ok ? r.json() : Promise.reject(r.status); })
      .catch(function () { toast(t('error')); return null; });
  }
  /* ---------- Toque en un sobre ---------- */
  var lastEnv = null;
  function onEnvelope(el) {
    if (!state) return;
    var day = +el.getAttribute('data-day'), x = state.states.find(function (s) { return s.day === day; });
    if (!x) return;
    if (testOn) {
      lastEnv = el;
      testFetch(day).then(function (d) { if (!d) return; if (!d.surprise) return toast(t('inactive')); d.surprise._ctx = d; openSequence(el, d.surprise, false); });
      return;
    }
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
  var DECOR = [
    BRANCH,
    '<svg class="branch" viewBox="0 0 260 46" fill="none" stroke="currentColor" aria-hidden="true"><path d="M30 4 Q130 20 230 4" stroke-width="1.2"/>' +
      '<path d="M80 9v12M130 12v18M180 9v12" stroke-width=".9"/><circle cx="80" cy="26" r="5" fill="currentColor"/><circle cx="130" cy="36" r="7.5" fill="currentColor"/><circle cx="180" cy="26" r="5" fill="currentColor"/>' +
      '<circle cx="128" cy="33" r="1.8" fill="#fff" opacity=".7" stroke="none"/><path d="M52 12 l1.4 3 3 .4-2.2 2.1.5 3-2.7-1.4-2.7 1.4.5-3-2.2-2.1 3-.4z M208 12 l1.4 3 3 .4-2.2 2.1.5 3-2.7-1.4-2.7 1.4.5-3-2.2-2.1 3-.4z" fill="currentColor" stroke="none"/></svg>',
    '<svg class="branch" viewBox="0 0 260 46" fill="none" stroke="currentColor" stroke-linecap="round" aria-hidden="true"><g stroke-width="1.3">' +
      (function () { var o = ''; [[130, 23, 15], [82, 23, 9], [178, 23, 9], [44, 23, 5], [216, 23, 5]].forEach(function (f) { for (var k = 0; k < 6; k++) { var a = k * Math.PI / 3; o += '<path d="M' + f[0] + ' ' + f[1] + ' l' + (Math.cos(a) * f[2]).toFixed(1) + ' ' + (Math.sin(a) * f[2]).toFixed(1) + '"/>'; } }); return o; })() +
      '</g><path d="M96 23h20M144 23h20" stroke-width=".8"/></svg>',
    '<svg class="branch" viewBox="0 0 260 46" aria-hidden="true"><path d="M130 24 C108 2 76 6 82 22 C86 34 112 32 130 24Z M130 24 C152 2 184 6 178 22 C174 34 148 32 130 24Z M126 26 L112 44 L119 44 L129 30Z M134 26 L148 44 L141 44 L131 30Z" fill="currentColor"/><ellipse cx="130" cy="24" rx="7" ry="6" fill="currentColor"/>' +
      '<path d="M20 24 H70 M190 24 H240" stroke="currentColor" stroke-width=".9"/></svg>',
    '<svg class="branch" viewBox="0 0 260 46" fill="currentColor" aria-hidden="true">' +
      (function () { var o = ''; [[130, 22, 11], [100, 26, 6], [160, 26, 6], [72, 30, 4], [188, 30, 4], [48, 32, 2.6], [212, 32, 2.6]].forEach(function (f) { var pts = []; for (var k = 0; k < 10; k++) { var a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? f[2] * 0.42 : f[2]; pts.push((f[0] + Math.cos(a) * rr).toFixed(1) + ',' + (f[1] + Math.sin(a) * rr).toFixed(1)); } o += '<polygon points="' + pts.join(' ') + '"/>'; }); return o; })() + '</svg>'
  ];
  function kindLabel(type) { return type === 'grand' ? t('kindGrand') : type === 'message' ? t('kindMessage') : t('kindGift'); }
  var current = null, cardCtx = null;
  function showCard(sur) {
    current = sur; cardCtx = sur._ctx || state;
    var dateStr = fmtDate(cardCtx.today);
    var h = '<article class="xcard ' + esc(sur.type) + '" aria-live="polite">' + DECOR[(sur.day - 1) % DECOR.length] + '<span class="cx tl"></span><span class="cx tr"></span><span class="cx bl"></span><span class="cx br"></span>' +
      '<img class="logo" src="/img/logo-il.png?v=2" alt="IL Beauty Academy" width="44" height="44"/>' +
      '<div class="bname">IL BEAUTY ACADEMY</div><div class="date">' + esc(t('dayDate', { d: sur.day, date: dateStr })) + '</div>' +
      '<div class="kind">' + esc(kindLabel(sur.type)) + '</div>' +
      (sur.title ? '<p class="note" style="margin:0 0 8px">' + esc(sur.title) + '</p>' : '') +
      '<p class="main">' + esc(sur.text) + '</p>' +
      (sur.note ? '<p class="note">' + esc(sur.note) + '</p>' : '') +
      (sur.image ? '<img class="img" src="' + esc(sur.image) + '" alt=""/>' : '') +
      (sur.conditions ? '<p class="cond">' + esc(sur.conditions) + '</p>' : '') +
      (sur.type !== 'message' ? '<p class="cond">' + esc(t('presentCard')) + '</p>' : '') +
      (sur.type !== 'message' && (testOn || (state.codes && !sur._ctx)) ? '<div class="rcode" id="rcode"><span class="rl">' + esc(t('codeLbl')) + '</span><b id="rcode-v">' + (testOn ? 'IL' + pad(sur.day) + '-PRUE-BA00' : '······') + '</b><small id="rcode-h">' + esc(testOn ? t('codeSample') : t('codeWait')) + '</small></div>' : '') +
      (sur.validUntil ? '<p class="valid">' + esc(t('validUntil', { date: fmtDate(sur.validUntil) })) + '</p>' : '') +
      (sur.type !== 'message' ? '<p class="legal">' + esc(cardCtx.conditions || t('legal')) + '</p>' : '') +
      '<div class="stars">★ ★ ★</div></article>' +
      '<div class="actions">' +
      '<a class="cta" id="a-book" href="' + BOOKSY + '" target="_blank" rel="noopener">' + esc(t('book')) + '</a>' +
      '<div class="row"><button class="cta ghost sm" type="button" id="a-save">' + esc(t('save')) + '</button><button class="cta ghost sm" type="button" id="a-share">' + esc(t('share')) + '</button></div>' +
      '<a class="cta wa" id="a-wa" href="' + waLink(sur.day) + '" target="_blank" rel="noopener">' + esc(t('wa')) + '</a>' +
      (testOn ? '<div class="row"><button class="cta ghost sm" type="button" id="a-prev"' + (sur.day <= 1 ? ' disabled' : '') + '>← ' + esc(t('prevCard')) + '</button><button class="cta ghost sm" type="button" id="a-next"' + (sur.day >= 24 ? ' disabled' : '') + '>' + esc(t('nextCard')) + ' →</button></div>' : '') +
      '<button class="cta ghost" type="button" id="a-back">' + esc(t('back')) + '</button>' +
      (cardCtx.day >= cardCtx.endDay ? '<div class="xmas"><span class="xs">✦</span><p class="xt">' + esc(t('xmasTitle')) + '</p><p class="xm">' + esc(t('xmasMsg')) + '</p></div>' : '<p class="after-msg">' + esc(t('tomorrow')) + '</p>') + '</div>';
    cardView.innerHTML = h; cardView.hidden = false;
    requestAnimationFrame(function () { cardView.classList.add('on'); });
    track('view', sur.day);
    $('#a-book').onclick = function () { track('booking_click', sur.day); };
    $('#a-wa').onclick = function () { track('whatsapp', sur.day); };
    $('#a-share').onclick = function () { shareLink(sur.day); };
    $('#a-save').onclick = function () { saveCard(sur); };
    $('#a-back').onclick = closeOverlay;
    current.code = null;
    if (!testOn && $('#rcode')) getCode(sur);
    if (testOn) {
      var go = function (d) { testFetch(d).then(function (x) { if (x && x.surprise) { x.surprise._ctx = x; cardView.classList.remove('on'); setTimeout(function () { showCard(x.surprise); cardView.scrollTop = 0; }, 150); } }); };
      $('#a-prev').onclick = function () { go(sur.day - 1); };
      $('#a-next').onclick = function () { go(sur.day + 1); };
    }
    setTimeout(function () { var b = $('#a-book'); if (b) b.focus({ preventScroll: true }); }, 50);
  }
  /* ---------- Código único de canje (lo emite el servidor) ---------- */
  function codeKey(day) { return 'il-advent-code-' + state.year + '-' + day; }
  function getCode(sur) {
    var box = $('#rcode'), v = $('#rcode-v'), hint = $('#rcode-h');
    var show = function (c) { current.code = c; v.textContent = c; hint.textContent = t('codeHint'); box.classList.add('ok'); };
    try { var saved = JSON.parse(localStorage.getItem(codeKey(sur.day)) || 'null'); if (saved && saved.today === state.today && /^IL\d{2}-[2-9A-HJ-NP-Z]{4}-[2-9A-HJ-NP-Z]{4}$/.test(saved.code)) return show(saved.code); } catch (e) {}
    fetch('/api/advent-code', { method: 'POST', cache: 'no-store', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ day: sur.day }) })
      .then(function (r) { return r.ok ? r.json() : Promise.reject(r.status); })
      .then(function (j) { try { localStorage.setItem(codeKey(sur.day), JSON.stringify({ code: j.code, today: state.today })); } catch (e) {} show(j.code); })
      .catch(function (st) {
        if (st === 503) { box.remove(); return; }
        hint.textContent = t('codeErr'); box.onclick = function () { box.onclick = null; hint.textContent = t('codeWait'); getCode(sur); };
      });
  }
  function shareUrl(src) { return SITE + '?utm_source=' + src + '&utm_medium=share'; }
  function waLink(day) { return 'https://wa.me/?text=' + encodeURIComponent(t('shareText', { d: day }) + ' ' + shareUrl('whatsapp')); }
  function shareLink(day) {
    track('share', day);
    var data = { title: t('shareTitle'), text: t('shareText', { d: day }) + ' ' + shareUrl('share') };
    if (navigator.share) { navigator.share(data).catch(function () {}); return; }
    var txt = data.text;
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
      var logo = res[0], W2 = 1080, H2 = 1350, LAYER = document.createElement('canvas'); LAYER.width = W2; LAYER.height = 2000;
      var x = LAYER.getContext('2d');
      x.textAlign = 'left'; x.textBaseline = 'alphabetic';
      var ink = grand ? '#FAF5EA' : '#14110d', gold = grand ? '#E9CF7A' : '#8C6A2A', muted = grand ? '#b9ad97' : '#6f695f';
      if (logo) x.drawImage(logo, W2 / 2 - 70, 110, 140, 140);
      x.fillStyle = gold; x.font = '700 30px Montserrat, Arial'; spaced(x, 'IL BEAUTY ACADEMY', W2 / 2, 300, 10);
      x.font = '600 24px Montserrat, Arial'; spaced(x, t('imgTitle'), W2 / 2, 345, 5);
      x.fillStyle = muted; x.font = '500 28px Montserrat, Arial'; x.textAlign = 'center'; x.fillText(t('dayDate', { d: sur.day, date: fmtDate(cardCtx.today) }), W2 / 2, 400);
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
      y = Math.max(y + 105, 1075);
      x.font = '500 26px Montserrat, Arial'; x.fillStyle = muted;
      if (sur.type !== 'message') { wrap(x, t('presentCard'), W2 - 240).forEach(function (l) { x.fillText(l, W2 / 2, y); y += 36; }); }
      if (sur.type !== 'message' && current && current.code) {
        y += 6; x.strokeStyle = gold; x.lineWidth = 2; x.setLineDash([8, 6]); roundRect(x, W2 / 2 - 260, y - 4, 520, 108, 16); x.stroke(); x.setLineDash([]);
        x.fillStyle = muted; x.font = '600 20px Montserrat, Arial'; x.fillText(t('codeLbl').toUpperCase(), W2 / 2, y + 30);
        x.fillStyle = grand ? '#E9CF7A' : ink; x.font = '700 40px Montserrat, Arial'; x.fillText(current.code, W2 / 2, y + 80); y += 134;
      }
      if (sur.validUntil) { x.fillStyle = gold; x.font = '600 25px Montserrat, Arial'; wrap(x, t('validUntil', { date: fmtDate(sur.validUntil) }), W2 - 240).forEach(function (l) { x.fillText(l, W2 / 2, y); y += 34; }); y += 6; }
      if (sur.type !== 'message') { x.font = '400 21px Montserrat, Arial'; x.fillStyle = muted; wrap(x, cardCtx.conditions || t('legal'), W2 - 260).forEach(function (l) { x.fillText(l, W2 / 2, y); y += 30; }); }
      H2 = Math.max(1350, Math.ceil(y + 150));
      var cv = document.createElement('canvas'); cv.width = W2; cv.height = H2;
      var z = cv.getContext('2d'), g = z.createRadialGradient(W2 / 2, 0, 50, W2 / 2, H2 * 0.6, H2);
      if (grand) { g.addColorStop(0, '#2a2219'); g.addColorStop(1, '#0f0c09'); } else { g.addColorStop(0, '#fffdf6'); g.addColorStop(.7, '#f4e8cf'); g.addColorStop(1, '#e8d6b0'); }
      z.fillStyle = g; z.fillRect(0, 0, W2, H2);
      z.strokeStyle = grand ? '#E9CF7A' : '#8C6A2A'; z.lineWidth = 4; z.strokeRect(36, 36, W2 - 72, H2 - 72);
      z.strokeStyle = grand ? 'rgba(233,207,122,.5)' : 'rgba(201,168,76,.6)'; z.lineWidth = 2; z.strokeRect(54, 54, W2 - 108, H2 - 108);
      z.drawImage(LAYER, 0, 0);
      z.textAlign = 'center'; z.fillStyle = gold; z.font = '600 26px Montserrat, Arial'; z.fillText('ilbeautyacademy.com/navidad', W2 / 2, H2 - 92);
      cv.toBlob(function (blob) {
        var name = 'IL-Beauty-Navidad-dia-' + sur.day + '.png';
        var file = typeof File === 'function' ? new File([blob], name, { type: 'image/png' }) : null;
        if (file && navigator.canShare && navigator.canShare({ files: [file] }) && /iphone|ipad|android/i.test(navigator.userAgent)) {
          navigator.share({ files: [file], title: t('shareTitle'), text: t('shareText', { d: sur.day }) + ' ' + shareUrl('share') }).catch(function () {});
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
      applyLang(); updateShareCal(); if (!ov.hidden) closeOverlay(); load();
    });
  });
  document.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('a[data-track]'); if (a) track(a.getAttribute('data-track'), state && state.day); });
  function updateShareCal() { var a = $('#share-cal'); if (a) a.href = 'https://wa.me/?text=' + encodeURIComponent(t('shareCalText') + ' ' + shareUrl('whatsapp')); }
  $('#share-cal').addEventListener('click', function () { track('whatsapp', null); });
  applyLang(); updateShareCal(); buildTree(); verifySession().then(load).then(function () { track('visit', state && state.day); });
})();
