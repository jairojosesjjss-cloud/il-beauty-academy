/* Calendario de cursos · IL Beauty Academy
   Lee /cursos-fechas.js. La persona escoge el curso y sus días de clase (3)
   tocando el calendario, o elige un grupo ya armado, y reserva por WhatsApp.
   - <div class="il-cal" data-course="">          calendario (sin data-course: botones para escoger curso)
   - <div class="il-cal-next" data-course="pro">  grupos ya armados de un curso (resumen)
   Idioma: sigue el atributo lang de <html> que cambia lang.js. */
(function () {
  var C = window.IL_CURSOS || {}, F = window.IL_FECHAS || [];
  var WA = '19253908288';
  var T = {
    es: {
      months: ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'],
      mShort: ['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'],
      days: ['Lun','Mar','Mié','Jue','Vie','Sáb','Dom'],
      dLong: ['domingo','lunes','martes','miércoles','jueves','viernes','sábado'],
      prev: 'Mes anterior', next: 'Mes siguiente',
      pickCourse: '1. Escoge tu curso',
      yourDays: function (n) { return '2. Escoge tus ' + n + ' días de clase'; },
      left: function (n) { return n === 1 ? 'Te falta 1 día' : 'Te faltan ' + n + ' días'; },
      ready: '¡Listo! Ya escogiste tus días.',
      noDates: 'Pronto publicaremos nuevas fechas para este curso. Escríbenos por WhatsApp.',
      tapHint: 'Toca los días marcados en el calendario: son los días en que hay clase de este curso.',
      maxed: function (n) { return 'Ya escogiste ' + n + ' días. Quita uno para cambiarlo.'; },
      day: 'Día', empty: 'Sin escoger', remove: 'Quitar',
      book: 'Reservar estos días', clear: 'Borrar',
      groups: 'Grupos ya armados', groupsHint: 'O elige un grupo con fechas ya puestas:',
      useGroup: 'Elegir este grupo', chosen: 'Elegido',
      legendPick: 'Tus días', legendGroup: 'Día con clase', legendOff: 'Sin clase',
      spots: function (n) { return n >= 3 ? 'Cupos limitados' : n === 1 ? 'Queda 1 cupo' : 'Quedan ' + n + ' cupos'; },
      full: 'Lleno', more: 'Ver el curso',
      confirm: 'Te confirmamos el cupo por WhatsApp.',
      seeCal: 'Escoger mis días en el calendario →',
      msg: function (c, d) { return 'Hola, quiero reservar mi lugar en ' + c + '. Mis días de clase: ' + d + '. ¿Hay cupo?'; }
    },
    en: {
      months: ['January','February','March','April','May','June','July','August','September','October','November','December'],
      mShort: ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],
      days: ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'],
      dLong: ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'],
      prev: 'Previous month', next: 'Next month',
      pickCourse: '1. Choose your course',
      yourDays: function (n) { return '2. Choose your ' + n + ' class days'; },
      left: function (n) { return n === 1 ? '1 day left to choose' : n + ' days left to choose'; },
      ready: 'All set! You chose your days.',
      noDates: 'New dates for this course are coming soon. Message us on WhatsApp.',
      tapHint: 'Tap the highlighted days on the calendar: those are the days this course has classes.',
      maxed: function (n) { return 'You already chose ' + n + ' days. Remove one to change it.'; },
      day: 'Day', empty: 'Not chosen', remove: 'Remove',
      book: 'Book these days', clear: 'Clear',
      groups: 'Ready-made groups', groupsHint: 'Or pick a group with dates already set:',
      useGroup: 'Choose this group', chosen: 'Chosen',
      legendPick: 'Your days', legendGroup: 'Class day', legendOff: 'No class',
      spots: function (n) { return n >= 3 ? 'Limited spots' : n === 1 ? '1 spot left' : n + ' spots left'; },
      full: 'Full', more: 'See the course',
      confirm: "We'll confirm your spot on WhatsApp.",
      seeCal: 'Choose my days on the calendar →',
      msg: function (c, d) { return "Hi, I'd like to save my spot in " + c + '. My class days: ' + d + '. Is there space?'; }
    }
  };

  function lang() { return document.documentElement.lang === 'en' ? 'en' : 'es'; }
  function parse(s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function key(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var now = new Date(), today = key(now);
  var tomorrow = key(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1));
  var courseKeys = Object.keys(C);

  /* Grupos ya armados, ordenados por fecha */
  var groups = F.filter(function (g) { return C[g.curso] && g.clases && g.clases.length; })
    .map(function (g, i) {
      var cl = g.clases.slice().sort();
      return { id: i, curso: g.curso, clases: cl, start: cl[0], end: cl[cl.length - 1], cupos: +g.cupos || 0 };
    })
    .sort(function (a, b) { return a.start < b.start ? -1 : a.start > b.start ? 1 : 0; });
  function upcoming(c) { return groups.filter(function (g) { return g.curso === c && g.start >= tomorrow; }); }

  function cname(c, l) { return C[c][l] || C[c].es; }
  function nClases(c) { return +C[c].clases || 3; }
  /* Solo se pueden escoger los días en que hay clase de ese curso (con cupo) */
  function classDays(c) {
    var o = {};
    groups.forEach(function (g) { if (g.curso === c && g.cupos > 0) g.clases.forEach(function (d) { if (d >= tomorrow) o[d] = 1; }); });
    return o;
  }
  function firstDay(c) { var k = Object.keys(classDays(c)).sort()[0]; return k || tomorrow; }
  function available(c, k) { return !!classDays(c)[k]; }
  function fmtDay(s, l) { var d = parse(s), t = T[l]; return t.days[(d.getDay() + 6) % 7] + ' ' + d.getDate() + ' ' + t.mShort[d.getMonth()]; }
  function fmtRange(list, l, noMonth) {
    return list.map(function (s, i) {
      var last = i === list.length - 1;
      var same = !last && parse(list[i + 1]).getMonth() === parse(s).getMonth();
      var d = parse(s), t = T[l];
      return t.days[(d.getDay() + 6) % 7] + ' ' + d.getDate() + (noMonth || same ? '' : ' ' + t.mShort[d.getMonth()]);
    }).join(' · ');
  }
  function fmtLong(s, l, withYear) {
    var d = parse(s), t = T[l];
    return l === 'en'
      ? t.dLong[d.getDay()] + ', ' + t.months[d.getMonth()] + ' ' + d.getDate() + (withYear ? ', ' + d.getFullYear() : '')
      : t.dLong[d.getDay()] + ' ' + d.getDate() + ' de ' + t.months[d.getMonth()] + (withYear ? ' de ' + d.getFullYear() : '');
  }
  function waLink(c, picks, l) {
    var parts = picks.map(function (s, i) { return fmtLong(s, l, i === picks.length - 1); });
    var d = parts.length > 1 ? parts.slice(0, -1).join(', ') + (l === 'en' ? ' and ' : ' y ') + parts[parts.length - 1] : parts.join('');
    return 'https://wa.me/' + WA + '?text=' + encodeURIComponent(T[l].msg(cname(c, l), d));
  }
  function badge(g, l) {
    var t = T[l];
    if (g.cupos <= 0) return '<span class="ilc-badge is-full">' + t.full + '</span>';
    return '<span class="ilc-badge' + (g.cupos <= 2 ? ' is-low' : '') + '">' + t.spots(g.cupos) + '</span>';
  }

  /* ---------- Estilos ---------- */
  var css = '' +
  '.il-cal{--ilc-ink:#14110d;--ilc-soft:#4a4438;--ilc-gold:#9c7823;--ilc-line:rgba(20,17,13,.12);--ilc-paper:#faf7f1;max-width:980px;margin:0 auto;font-family:Montserrat,sans-serif;color:var(--ilc-ink);}' +
  '.ilc-step{text-align:center;font-size:.62rem;letter-spacing:.3em;text-transform:uppercase;color:var(--ilc-gold);font-weight:600;margin:0 0 .8rem;}' +
  '.ilc-chips{display:flex;flex-wrap:wrap;justify-content:center;gap:.45rem;margin:0 0 1.6rem;}' +
  '.ilc-chip{display:inline-flex;align-items:center;gap:.45rem;border:1px solid var(--ilc-line);background:#fff;border-radius:999px;padding:.55rem 1rem;font:600 .74rem/1 Montserrat,sans-serif;letter-spacing:.04em;color:var(--ilc-soft);cursor:pointer;transition:all .2s;}' +
  '.ilc-chip i{width:9px;height:9px;border-radius:50%;background:var(--c);display:inline-block;}' +
  '.ilc-chip[aria-pressed="true"]{background:var(--ilc-ink);border-color:var(--ilc-ink);color:#fff;}' +
  '.ilc-wrap{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);gap:1.4rem;align-items:start;}' +
  '.ilc-card{background:#fff;border:1px solid var(--ilc-line);border-radius:18px;box-shadow:0 18px 50px -30px rgba(20,17,13,.35);padding:1.4rem 1.3rem 1.2rem;}' +
  '.ilc-head{display:flex;align-items:center;justify-content:space-between;margin:0 0 1rem;}' +
  '.ilc-title{font-family:"Cormorant Garamond",Georgia,serif;font-size:1.75rem;font-weight:600;line-height:1;text-transform:capitalize;text-align:center;}' +
  '.ilc-title small{display:block;font-family:Montserrat,sans-serif;font-size:.62rem;letter-spacing:.3em;color:var(--ilc-gold);font-weight:600;margin-top:.35rem;}' +
  '.ilc-nav{width:40px;height:40px;border-radius:50%;border:1px solid var(--ilc-line);background:#fff;color:var(--ilc-ink);font-size:1.2rem;cursor:pointer;transition:all .2s;}' +
  '.ilc-nav:hover:not(:disabled){background:var(--ilc-ink);color:#fff;}' +
  '.ilc-nav:disabled{opacity:.3;cursor:default;}' +
  '.ilc-grid{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px;}' +
  '.ilc-dow{text-align:center;font-size:.62rem;font-weight:600;letter-spacing:.12em;text-transform:uppercase;color:var(--ilc-gold);padding:.3rem 0 .5rem;}' +
  '.ilc-day{position:relative;aspect-ratio:1/1;border:0;background:transparent;border-radius:12px;font:500 .92rem/1 Montserrat,sans-serif;color:#c5bfb3;display:flex;align-items:center;justify-content:center;padding:0;}' +
  '.ilc-day.off{text-decoration:line-through;text-decoration-color:rgba(20,17,13,.18);}' +
  '.ilc-day.ok{color:var(--ilc-ink);background:var(--ilc-paper);cursor:pointer;font-weight:600;transition:background .15s,transform .15s;}' +
  '.ilc-day.ok:hover{background:#efe6d2;}' +
  '.ilc-day.ok:active{transform:scale(.94);}' +
  '.ilc-day.grp::after{content:"";position:absolute;left:50%;bottom:6px;width:6px;height:6px;margin-left:-3px;border-radius:50%;background:var(--c);}' +
  '.ilc-day.pick{color:#fff;background:var(--c);box-shadow:0 6px 16px -8px var(--c);}' +
  '.ilc-day.pick::after{display:none;}' +
  '.ilc-day.pick b{position:absolute;top:3px;right:4px;font-size:.58rem;font-weight:700;width:15px;height:15px;line-height:15px;border-radius:50%;background:#fff;color:var(--ilc-ink);}' +
  '.ilc-day.today::before{content:"";position:absolute;inset:3px;border:1.5px solid var(--ilc-gold);border-radius:10px;pointer-events:none;}' +
  '.ilc-legend{display:flex;flex-wrap:wrap;gap:.4rem 1rem;margin:1rem 0 0;padding:.8rem 0 0;border-top:1px solid var(--ilc-line);font-size:.72rem;color:var(--ilc-soft);}' +
  '.ilc-legend span{display:inline-flex;align-items:center;gap:.4rem;}' +
  '.ilc-legend b{width:14px;height:14px;border-radius:4px;display:inline-block;}' +
  '.ilc-legend b.dot{width:8px;height:8px;border-radius:50%;}' +
  '.ilc-side{display:flex;flex-direction:column;gap:1rem;}' +
  '.ilc-side h4{font-family:Montserrat,sans-serif;font-size:.62rem;letter-spacing:.3em;text-transform:uppercase;color:var(--ilc-gold);font-weight:600;margin:0 0 .7rem;}' +
  '.ilc-course{display:flex;justify-content:space-between;align-items:baseline;gap:.6rem;border-left:4px solid var(--c);padding:.1rem 0 .1rem .8rem;margin:0 0 1rem;}' +
  '.ilc-course strong{font-family:"Cormorant Garamond",Georgia,serif;font-size:1.4rem;font-weight:600;line-height:1.15;}' +
  '.ilc-price{font-weight:700;font-size:.95rem;white-space:nowrap;}' +
  '.ilc-slots{list-style:none;margin:0 0 .8rem;padding:0;display:flex;flex-direction:column;gap:.4rem;}' +
  '.ilc-slot{display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:.7rem;background:var(--ilc-paper);border-radius:10px;padding:.55rem .7rem;font-size:.86rem;}' +
  '.ilc-slot .n{width:24px;height:24px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:.72rem;font-weight:700;background:#fff;border:1px dashed rgba(20,17,13,.25);color:var(--ilc-soft);}' +
  '.ilc-slot.on .n{background:var(--c);border:0;color:#fff;}' +
  '.ilc-slot .d{font-weight:600;}' +
  '.ilc-slot .d::first-letter{text-transform:uppercase;}' +
  '.ilc-slot:not(.on) .d{font-weight:500;color:#9b9486;}' +
  '.ilc-x{border:0;background:transparent;font-size:1.1rem;line-height:1;color:var(--ilc-soft);cursor:pointer;padding:.2rem .35rem;border-radius:6px;}' +
  '.ilc-x:hover{background:#fff;color:var(--ilc-ink);}' +
  '.ilc-status{font-size:.82rem;color:var(--ilc-soft);margin:0 0 .9rem;line-height:1.5;}' +
  '.ilc-status.done{color:#2f6b45;font-weight:600;}' +
  '.ilc-status.warn{color:#9a5b00;font-weight:600;}' +
  '.ilc-actions{display:flex;flex-wrap:wrap;gap:.5rem;}' +
  '.ilc-btn{display:inline-flex;align-items:center;justify-content:center;gap:.4rem;padding:.8rem 1.2rem;border-radius:999px;border:0;background:var(--ilc-ink);color:#fff !important;text-decoration:none;font:700 .7rem/1 Montserrat,sans-serif;letter-spacing:.12em;text-transform:uppercase;cursor:pointer;transition:background .2s;}' +
  '.ilc-btn:hover{background:var(--ilc-gold);}' +
  '.ilc-btn.big{flex:1 1 100%;padding:1rem 1.2rem;font-size:.74rem;}' +
  '.ilc-btn.is-off{background:#d9d3c7;pointer-events:none;}' +
  '.ilc-btn.ghost{background:transparent;color:var(--ilc-ink) !important;border:1px solid var(--ilc-line);}' +
  '.ilc-btn.ghost:hover{border-color:var(--ilc-ink);background:transparent;}' +
  '.ilc-btn.sm{padding:.55rem .9rem;font-size:.62rem;}' +
  '.ilc-note{font-size:.76rem;color:var(--ilc-soft);margin:.8rem 0 0;line-height:1.5;}' +
  '.ilc-g{display:flex;justify-content:space-between;align-items:center;gap:.6rem;border-bottom:1px solid var(--ilc-line);padding:.7rem 0;}' +
  '.ilc-g:last-child{border-bottom:0;}' +
  '.ilc-g .t{font-size:.86rem;font-weight:600;line-height:1.35;}' +
  '.ilc-g .t small{display:block;margin-top:.25rem;}' +
  '.ilc-g .ilc-btn{white-space:nowrap;flex:none;}' +
  '.ilc-g .ilc-btn.is-chosen{background:#e7f2ea;color:#2f6b45 !important;pointer-events:none;}' +
  '.ilc-sub{font-size:.8rem;color:var(--ilc-soft);margin:-.3rem 0 .2rem;}' +
  '.ilc-badge{display:inline-block;font-size:.58rem;font-weight:700;letter-spacing:.1em;text-transform:uppercase;padding:.28rem .5rem;border-radius:999px;background:#e7f2ea;color:#2f6b45;}' +
  '.ilc-badge.is-low{background:#fde4e1;color:#b42318;}' +
  '.ilc-badge.is-full{background:#ece9e3;color:#6b655a;}' +
  '.il-cal-next{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:.5rem;margin:0 0 .75rem;}' +
  '.il-cal-next a.opt{background:var(--paper-2,#faf7f1);border-radius:8px;padding:.5rem .7rem;display:flex;flex-direction:column;gap:.15rem;text-decoration:none;color:#14110d;border:1px solid transparent;transition:border-color .2s;}' +
  '.il-cal-next a.opt:hover{border-color:var(--gold,#C9A84C);}' +
  '.il-cal-next a.opt strong{font-size:.62rem;letter-spacing:.16em;text-transform:uppercase;color:var(--gold-deep,#9c7823);}' +
  '.il-cal-next a.opt span{font-size:.86rem;font-weight:600;line-height:1.35;}' +
  '.il-cal-next a.opt em{font-style:normal;font-size:.7rem;color:#4a4438;}' +
  '.il-cal-next a.opt em.is-low{color:#b42318;font-weight:700;}' +
  '.il-cal-next a.opt em.is-full{color:#6b655a;font-weight:700;}' +
  '.il-cal-next .all{grid-column:1/-1;font-size:.8rem;font-weight:700;color:var(--gold-deep,#9c7823);text-decoration:none;}' +
  '@keyframes ilcShake{0%,100%{transform:none}25%{transform:translateX(-4px)}75%{transform:translateX(4px)}}' +
  '.ilc-shake{animation:ilcShake .3s;}' +
  '@media (max-width:820px){.ilc-wrap{grid-template-columns:1fr;}}' +
  '@media (max-width:480px){.ilc-card{padding:1.1rem .8rem 1rem;border-radius:14px;}.ilc-grid{gap:3px;}.ilc-day{font-size:.82rem;border-radius:9px;}.ilc-title{font-size:1.5rem;}' +
    '.il-cal-next{gap:.4rem;}.il-cal-next a.opt{padding:.45rem .5rem;}.il-cal-next a.opt span{font-size:.76rem;}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  /* ---------- Calendario ---------- */
  var instances = [];

  function Cal(el) {
    this.el = el;
    this.fixed = el.getAttribute('data-course') || '';
    this.course = this.fixed || courseKeys[0];
    this.picks = [];
    this.msg = '';
    this.goStart();
    var self = this;
    el.addEventListener('click', function (e) {
      var b = e.target.closest('[data-act]'); if (!b) return;
      var a = b.getAttribute('data-act');
      self.msg = '';
      if (a === 'prev' || a === 'next') self.shift(a === 'prev' ? -1 : 1);
      else if (a === 'day') self.toggle(b.getAttribute('data-day'), b);
      else if (a === 'course') { self.course = b.getAttribute('data-c'); self.picks = []; self.goStart(); self.render(); }
      else if (a === 'rm') { self.picks.splice(+b.getAttribute('data-i'), 1); self.render(); }
      else if (a === 'clear') { self.picks = []; self.render(); }
      else if (a === 'group') self.useGroup(+b.getAttribute('data-g'));
    });
    this.render();
  }
  Cal.prototype.goStart = function () {
    var up = upcoming(this.course).filter(function (g) { return g.cupos > 0; })[0];
    var d = parse(up ? up.start : firstDay(this.course));
    this.y = d.getFullYear(); this.m = d.getMonth();
  };
  Cal.prototype.range = function () {
    var lo = now.getFullYear() * 12 + now.getMonth(), hi = lo + 12;
    groups.forEach(function (g) { var d = parse(g.end); hi = Math.max(hi, d.getFullYear() * 12 + d.getMonth()); });
    return [lo, hi];
  };
  Cal.prototype.shift = function (n) {
    var r = this.range(), v = this.y * 12 + this.m + n;
    if (v < r[0] || v > r[1]) return;
    this.y = Math.floor(v / 12); this.m = v % 12; this.render();
  };
  Cal.prototype.toggle = function (k) {
    var i = this.picks.indexOf(k), n = nClases(this.course);
    if (i >= 0) this.picks.splice(i, 1);
    else if (this.picks.length >= n) { this.msg = 'max'; }
    else { this.picks.push(k); this.picks.sort(); }
    this.render();
  };
  Cal.prototype.useGroup = function (id) {
    var g = groups.filter(function (x) { return x.id === id; })[0]; if (!g) return;
    this.course = g.curso;
    this.picks = g.clases.slice(0, nClases(g.curso));
    var d = parse(g.start); this.y = d.getFullYear(); this.m = d.getMonth();
    this.render();
  };
  Cal.prototype.render = function () {
    var l = lang(), t = T[l], self = this, c = this.course, n = nClases(c), col = C[c].color;
    var r = this.range(), cur = this.y * 12 + this.m;
    var h = '';

    if (!this.fixed) {
      h += '<p class="ilc-step">' + t.pickCourse + '</p><div class="ilc-chips" role="group">';
      courseKeys.forEach(function (k) {
        h += '<button type="button" class="ilc-chip" style="--c:' + C[k].color + '" data-act="course" data-c="' + k + '" aria-pressed="' + (c === k) + '"><i></i>' + esc(cname(k, l)) + '</button>';
      });
      h += '</div>';
    }
    h += '<p class="ilc-step">' + t.yourDays(n) + '</p>';

    h += '<div class="ilc-wrap" style="--c:' + col + '"><div class="ilc-card">';
    h += '<div class="ilc-head"><button type="button" class="ilc-nav" data-act="prev" aria-label="' + t.prev + '"' + (cur <= r[0] ? ' disabled' : '') + '>‹</button>';
    h += '<div class="ilc-title" aria-live="polite">' + t.months[this.m] + '<small>' + this.y + '</small></div>';
    h += '<button type="button" class="ilc-nav" data-act="next" aria-label="' + t.next + '"' + (cur >= r[1] ? ' disabled' : '') + '>›</button></div>';
    h += '<div class="ilc-grid">';
    t.days.forEach(function (d) { h += '<div class="ilc-dow">' + d + '</div>'; });
    var first = new Date(this.y, this.m, 1), lead = (first.getDay() + 6) % 7, dim = new Date(this.y, this.m + 1, 0).getDate();
    for (var i = 0; i < lead; i++) h += '<span></span>';
    for (var d = 1; d <= dim; d++) {
      var k = key(new Date(this.y, this.m, d)), ok = available(c, k), pi = this.picks.indexOf(k);
      var cls = 'ilc-day' + (ok ? ' ok' : ' off') + (pi >= 0 ? ' pick' : '') + (k === today ? ' today' : '');
      h += ok
        ? '<button type="button" class="' + cls + '" data-act="day" data-day="' + k + '" aria-pressed="' + (pi >= 0) + '" aria-label="' + esc(fmtLong(k, l, true)) + '">' + d + (pi >= 0 ? '<b>' + (pi + 1) + '</b>' : '') + '</button>'
        : '<span class="' + cls + '">' + d + '</span>';
    }
    h += '</div><div class="ilc-legend">';
    h += '<span><b style="background:' + col + '"></b>' + t.legendPick + '</span>';
    h += '<span><b style="background:#faf7f1;border:1px solid rgba(20,17,13,.15)"></b>' + t.legendGroup + '</span>';
    h += '<span><b style="background:#fff;border:1px dashed rgba(20,17,13,.15)"></b>' + t.legendOff + '</span>';
    h += '</div></div>';

    /* Panel: tus días */
    var have = this.picks.length, ready = have === n;
    h += '<div class="ilc-side"><div class="ilc-card">';
    h += '<div class="ilc-course"><strong>' + esc(cname(c, l)) + '</strong><span class="ilc-price">' + C[c].precio + '</span></div>';
    h += '<ul class="ilc-slots">';
    for (var s = 0; s < n; s++) {
      var p = this.picks[s];
      h += '<li class="ilc-slot' + (p ? ' on' : '') + '"><span class="n">' + (s + 1) + '</span><span class="d">' + (p ? fmtLong(p, l, true) : t.day + ' ' + (s + 1) + ' · ' + t.empty) + '</span>' +
        (p ? '<button type="button" class="ilc-x" data-act="rm" data-i="' + s + '" aria-label="' + t.remove + '">✕</button>' : '<span></span>') + '</li>';
    }
    h += '</ul>';
    var stCls = this.msg === 'max' ? ' warn' : ready ? ' done' : '';
    var none = !Object.keys(classDays(c)).length;
    var stTxt = this.msg === 'max' ? t.maxed(n) : ready ? t.ready : (have ? t.left(n - have) : none ? t.noDates : t.tapHint);
    h += '<p class="ilc-status' + stCls + '" aria-live="polite">' + stTxt + '</p>';
    h += '<div class="ilc-actions"><a class="ilc-btn big' + (ready ? '' : ' is-off') + '"' + (ready ? ' href="' + waLink(c, this.picks, l) + '" target="_blank" rel="noopener"' : ' aria-disabled="true"') + '>' + t.book + '</a>';
    if (have) h += '<button type="button" class="ilc-btn ghost sm" data-act="clear">' + t.clear + '</button>';
    if (!this.fixed && C[c].url) h += '<a class="ilc-btn ghost sm" href="' + C[c].url + '">' + t.more + '</a>';
    h += '</div><p class="ilc-note">' + t.confirm + '</p></div>';

    /* Grupos ya armados */
    var up = upcoming(c).slice(0, 4);
    if (up.length) {
      h += '<div class="ilc-card"><h4>' + t.groups + '</h4><p class="ilc-sub">' + t.groupsHint + '</p>';
      up.forEach(function (g) {
        var chosen = self.picks.join() === g.clases.slice(0, n).join();
        h += '<div class="ilc-g"><span class="t">' + fmtRange(g.clases, l) + '<small>' + badge(g, l) + '</small></span>' +
          (g.cupos > 0 ? '<button type="button" class="ilc-btn ghost sm' + (chosen ? ' is-chosen' : '') + '" data-act="group" data-g="' + g.id + '">' + (chosen ? '✓ ' + t.chosen : t.useGroup) + '</button>' : '') + '</div>';
      });
      h += '</div>';
    }
    h += '</div></div>';
    this.el.innerHTML = h;
    if (this.msg === 'max') { var x = this.el.querySelector('.ilc-status'); if (x) x.classList.add('ilc-shake'); }
  };

  /* ---------- Resumen de grupos (páginas de curso) ---------- */
  function renderNext(el) {
    var l = lang(), t = T[l], c = el.getAttribute('data-course'), n = +el.getAttribute('data-count') || 2;
    var target = el.getAttribute('data-target') || '#fechas';
    var up = upcoming(c).slice(0, n), h = '';
    up.forEach(function (g) {
      var d = parse(g.start);
      h += '<a class="opt" href="' + target + '" data-g="' + g.id + '"><strong>' + t.months[d.getMonth()] + ' ' + d.getFullYear() + '</strong><span>' + fmtRange(g.clases, l, true) + '</span><em class="' + (g.cupos <= 0 ? 'is-full' : g.cupos <= 2 ? 'is-low' : '') + '">' + (g.cupos > 0 ? t.spots(g.cupos) : t.full) + '</em></a>';
    });
    h += '<a class="all" href="' + target + '">📅 ' + t.seeCal + '</a>';
    el.innerHTML = h;
  }

  document.addEventListener('click', function (e) {
    var a = e.target.closest('.il-cal-next a.opt'); if (!a) return;
    var id = +a.getAttribute('data-g');
    instances.forEach(function (x) { x.useGroup(id); });
  });

  [].forEach.call(document.querySelectorAll('.il-cal'), function (el) { instances.push(new Cal(el)); });
  var nexts = [].slice.call(document.querySelectorAll('.il-cal-next'));
  nexts.forEach(renderNext);

  new MutationObserver(function () {
    instances.forEach(function (x) { x.render(); });
    nexts.forEach(renderNext);
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
})();
