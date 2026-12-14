/* Calendario de cursos · IL Beauty Academy
   Lee las fechas de /cursos-fechas.js y dibuja:
   - <div class="il-cal" data-course="">          calendario completo (sin data-course: todos los cursos con filtro)
   - <div class="il-cal-next" data-course="pro">  las próximas fechas de un curso (resumen)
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
      all: 'Todos', prev: 'Mes anterior', next: 'Mes siguiente',
      start: 'Inicio de curso', classDay: 'Día de clase',
      hint: 'Toca una fecha marcada para ver el curso y reservar.',
      none: 'Ese día no hay cursos. Escoge una fecha marcada.',
      spots: function (n) { return n === 1 ? 'Queda 1 cupo' : 'Quedan ' + n + ' cupos'; },
      full: 'Lleno', past: 'Ya pasó',
      book: 'Reservar esta fecha', waitlist: 'Lista de espera', more: 'Ver el curso',
      upcoming: 'Próximas fechas', noUpcoming: 'Pronto publicaremos nuevas fechas. Escríbenos por WhatsApp.',
      weekly: '¿No puedes 3 días seguidos? Pregúntanos por la opción de 1 clase por semana.',
      seeCal: 'Ver calendario completo →',
      msg: function (c, d) { return 'Hola, quiero reservar mi lugar en ' + c + '. Fechas: ' + d + '. ¿Hay cupo?'; },
      msgWait: function (c, d) { return 'Hola, quiero estar en la lista de espera de ' + c + ' (' + d + ').'; }
    },
    en: {
      months: ['January','February','March','April','May','June','July','August','September','October','November','December'],
      mShort: ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],
      days: ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'],
      dLong: ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'],
      all: 'All', prev: 'Previous month', next: 'Next month',
      start: 'Course start', classDay: 'Class day',
      hint: 'Tap a marked date to see the course and book.',
      none: 'No courses that day. Pick a marked date.',
      spots: function (n) { return n === 1 ? '1 spot left' : n + ' spots left'; },
      full: 'Full', past: 'Past',
      book: 'Book this date', waitlist: 'Join waitlist', more: 'See the course',
      upcoming: 'Upcoming dates', noUpcoming: 'New dates coming soon. Message us on WhatsApp.',
      weekly: "Can't do 3 days in a row? Ask us about the 1-class-per-week option.",
      seeCal: 'See full calendar →',
      msg: function (c, d) { return "Hi, I'd like to save my spot in " + c + '. Dates: ' + d + '. Is there space?'; },
      msgWait: function (c, d) { return "Hi, I'd like to join the waitlist for " + c + ' (' + d + ').'; }
    }
  };

  function lang() { return document.documentElement.lang === 'en' ? 'en' : 'es'; }
  function parse(s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function key(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var today = key(new Date());

  /* Grupos ordenados por fecha de inicio */
  var groups = F.filter(function (g) { return C[g.curso] && g.clases && g.clases.length; })
    .map(function (g, i) {
      var cl = g.clases.slice().sort();
      return { id: i, curso: g.curso, clases: cl, start: cl[0], end: cl[cl.length - 1], cupos: +g.cupos || 0 };
    })
    .sort(function (a, b) { return a.start < b.start ? -1 : a.start > b.start ? 1 : a.curso < b.curso ? -1 : 1; });

  function isPast(g) { return g.end < today; }
  function cname(c, l) { return C[c][l] || C[c].es; }
  function fmtDay(s, l, withMonth) {
    var d = parse(s), t = T[l];
    var w = t.days[(d.getDay() + 6) % 7];
    return w + ' ' + d.getDate() + (withMonth ? ' ' + t.mShort[d.getMonth()] : '');
  }
  function fmtRange(g, l, noMonth) {
    return g.clases.map(function (s, i) {
      if (noMonth) return fmtDay(s, l, false);
      var last = i === g.clases.length - 1;
      var nextSameMonth = !last && parse(g.clases[i + 1]).getMonth() === parse(s).getMonth();
      return fmtDay(s, l, !nextSameMonth);
    }).join(' · ');
  }
  function fmtLong(s, l) {
    var d = parse(s), t = T[l];
    return l === 'en'
      ? t.dLong[d.getDay()] + ', ' + t.months[d.getMonth()] + ' ' + d.getDate() + ', ' + d.getFullYear()
      : t.dLong[d.getDay()] + ' ' + d.getDate() + ' de ' + t.months[d.getMonth()] + ' de ' + d.getFullYear();
  }
  function waLink(g, l) {
    var t = T[l], c = cname(g.curso, l), d = g.clases.map(function (s) { return fmtDay(s, l, true); }).join(', ');
    return 'https://wa.me/' + WA + '?text=' + encodeURIComponent(g.cupos > 0 ? t.msg(c, d) : t.msgWait(c, d));
  }
  function badge(g, l) {
    var t = T[l];
    if (isPast(g)) return '<span class="ilc-badge is-past">' + t.past + '</span>';
    if (g.cupos <= 0) return '<span class="ilc-badge is-full">' + t.full + '</span>';
    return '<span class="ilc-badge' + (g.cupos <= 2 ? ' is-low' : '') + '">' + t.spots(g.cupos) + '</span>';
  }

  /* ---------- Estilos ---------- */
  var css = '' +
  '.il-cal{--ilc-ink:#14110d;--ilc-soft:#4a4438;--ilc-gold:#9c7823;--ilc-line:rgba(20,17,13,.12);--ilc-paper:#faf7f1;max-width:980px;margin:0 auto;font-family:Montserrat,sans-serif;color:var(--ilc-ink);}' +
  '.ilc-chips{display:flex;flex-wrap:wrap;justify-content:center;gap:.45rem;margin:0 0 1.4rem;}' +
  '.ilc-chip{display:inline-flex;align-items:center;gap:.45rem;border:1px solid var(--ilc-line);background:#fff;border-radius:999px;padding:.5rem .95rem;font:600 .72rem/1 Montserrat,sans-serif;letter-spacing:.06em;color:var(--ilc-soft);cursor:pointer;transition:all .2s;}' +
  '.ilc-chip i{width:9px;height:9px;border-radius:50%;background:var(--c);display:inline-block;}' +
  '.ilc-chip[aria-pressed="true"]{background:var(--ilc-ink);border-color:var(--ilc-ink);color:#fff;}' +
  '.ilc-wrap{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);gap:1.4rem;align-items:start;}' +
  '.ilc-card{background:#fff;border:1px solid var(--ilc-line);border-radius:18px;box-shadow:0 18px 50px -30px rgba(20,17,13,.35);padding:1.4rem 1.3rem 1.2rem;}' +
  '.ilc-head{display:flex;align-items:center;justify-content:space-between;margin:0 0 1rem;}' +
  '.ilc-title{font-family:"Cormorant Garamond",Georgia,serif;font-size:1.75rem;font-weight:600;line-height:1;text-transform:capitalize;}' +
  '.ilc-title small{display:block;font-family:Montserrat,sans-serif;font-size:.62rem;letter-spacing:.3em;color:var(--ilc-gold);font-weight:600;margin-top:.35rem;}' +
  '.ilc-nav{width:40px;height:40px;border-radius:50%;border:1px solid var(--ilc-line);background:#fff;color:var(--ilc-ink);font-size:1.2rem;cursor:pointer;transition:all .2s;}' +
  '.ilc-nav:hover:not(:disabled){background:var(--ilc-ink);color:#fff;}' +
  '.ilc-nav:disabled{opacity:.3;cursor:default;}' +
  '.ilc-grid{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px;}' +
  '.ilc-dow{text-align:center;font-size:.62rem;font-weight:600;letter-spacing:.12em;text-transform:uppercase;color:var(--ilc-gold);padding:.3rem 0 .5rem;}' +
  '.ilc-day{position:relative;aspect-ratio:1/1;border:0;background:transparent;border-radius:12px;font:500 .92rem/1 Montserrat,sans-serif;color:#b4ad9f;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;padding:0;}' +
  '.ilc-day.has{color:var(--ilc-ink);background:var(--ilc-paper);cursor:pointer;font-weight:600;}' +
  '.ilc-day.has:hover{background:#f1eadb;}' +
  '.ilc-day.start{color:#fff;background:var(--c);box-shadow:0 6px 16px -8px var(--c);}' +
  '.ilc-day.start.multi{background:var(--ilc-ink);box-shadow:0 6px 16px -8px rgba(20,17,13,.6);}' +
  '.ilc-day.past{opacity:.4;}' +
  '.ilc-day.today::after{content:"";position:absolute;inset:3px;border:1.5px solid var(--ilc-gold);border-radius:10px;pointer-events:none;}' +
  '.ilc-day.sel{outline:2px solid var(--ilc-ink);outline-offset:2px;}' +
  '.ilc-dots{display:flex;gap:3px;height:6px;}' +
  '.ilc-dots i{width:6px;height:6px;border-radius:50%;background:var(--d);}' +
  '.ilc-day.start:not(.multi) .ilc-dots i{background:#fff;}' +
  '.ilc-legend{display:flex;flex-wrap:wrap;gap:.4rem 1rem;margin:1rem 0 0;padding:.8rem 0 0;border-top:1px solid var(--ilc-line);font-size:.72rem;color:var(--ilc-soft);}' +
  '.ilc-legend span{display:inline-flex;align-items:center;gap:.4rem;}' +
  '.ilc-legend b{width:14px;height:14px;border-radius:4px;display:inline-block;}' +
  '.ilc-side{display:flex;flex-direction:column;gap:1rem;}' +
  '.ilc-detail h4,.ilc-list h4{font-family:Montserrat,sans-serif;font-size:.62rem;letter-spacing:.3em;text-transform:uppercase;color:var(--ilc-gold);font-weight:600;margin:0 0 .8rem;}' +
  '.ilc-date{font-family:"Cormorant Garamond",Georgia,serif;font-size:1.45rem;font-weight:600;line-height:1.2;margin:0 0 .9rem;}' +
  '.ilc-date::first-letter{text-transform:uppercase;}' +
  '.ilc-hint{font-size:.86rem;color:var(--ilc-soft);margin:0;line-height:1.55;}' +
  '.ilc-g{border-left:4px solid var(--c);background:var(--ilc-paper);border-radius:10px;padding:.85rem .95rem;margin:0 0 .7rem;}' +
  '.ilc-g-top{display:flex;justify-content:space-between;align-items:flex-start;gap:.6rem;}' +
  '.ilc-g strong{font-family:"Cormorant Garamond",Georgia,serif;font-size:1.25rem;font-weight:600;line-height:1.15;}' +
  '.ilc-price{font-weight:700;font-size:.9rem;white-space:nowrap;}' +
  '.ilc-days{font-size:.82rem;color:var(--ilc-soft);margin:.35rem 0 .55rem;}' +
  '.ilc-badge{display:inline-block;font-size:.62rem;font-weight:700;letter-spacing:.1em;text-transform:uppercase;padding:.3rem .55rem;border-radius:999px;background:#e7f2ea;color:#2f6b45;}' +
  '.ilc-badge.is-low{background:#fdf0dc;color:#9a5b00;}' +
  '.ilc-badge.is-full{background:#f6e1e1;color:#9b2c2c;}' +
  '.ilc-badge.is-past{background:#eee;color:#777;}' +
  '.ilc-actions{display:flex;flex-wrap:wrap;gap:.5rem;margin-top:.75rem;}' +
  '.ilc-btn{display:inline-flex;align-items:center;justify-content:center;gap:.4rem;padding:.7rem 1.1rem;border-radius:999px;background:var(--ilc-ink);color:#fff !important;text-decoration:none;font-size:.7rem;font-weight:700;letter-spacing:.12em;text-transform:uppercase;transition:background .2s;}' +
  '.ilc-btn:hover{background:var(--ilc-gold);}' +
  '.ilc-btn.ghost{background:transparent;color:var(--ilc-ink) !important;border:1px solid var(--ilc-line);}' +
  '.ilc-btn.ghost:hover{border-color:var(--ilc-ink);background:transparent;}' +
  '.ilc-note{font-size:.76rem;color:var(--ilc-soft);margin:.6rem 0 0;line-height:1.5;}' +
  '.ilc-list ul{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:.35rem;}' +
  '.ilc-list button{width:100%;display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:.7rem;text-align:left;background:transparent;border:0;border-bottom:1px solid var(--ilc-line);padding:.6rem .2rem;cursor:pointer;font:inherit;color:inherit;}' +
  '.ilc-list button:hover{background:var(--ilc-paper);}' +
  '.ilc-list i{width:10px;height:10px;border-radius:50%;background:var(--c);}' +
  '.ilc-list .t{font-size:.86rem;font-weight:600;line-height:1.3;}' +
  '.ilc-list .t small{display:block;font-weight:500;font-size:.76rem;color:var(--ilc-soft);}' +
  '.il-cal-next{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:.5rem;margin:0 0 .75rem;}' +
  '.il-cal-next a.opt{background:var(--paper-2,#faf7f1);border-radius:8px;padding:.5rem .7rem;display:flex;flex-direction:column;gap:.15rem;text-decoration:none;color:#14110d;border:1px solid transparent;transition:border-color .2s;}' +
  '.il-cal-next a.opt:hover{border-color:var(--gold,#C9A84C);}' +
  '.il-cal-next a.opt strong{font-size:.62rem;letter-spacing:.16em;text-transform:uppercase;color:var(--gold-deep,#9c7823);}' +
  '.il-cal-next a.opt span{font-size:.86rem;font-weight:600;line-height:1.35;}' +
  '.il-cal-next a.opt em{font-style:normal;font-size:.7rem;color:#4a4438;}' +
  '.il-cal-next .all{grid-column:1/-1;font-size:.78rem;font-weight:600;color:var(--gold-deep,#9c7823);text-decoration:none;}' +
  '@media (max-width:820px){.ilc-wrap{grid-template-columns:1fr;}}' +
  '@media (max-width:480px){.ilc-card{padding:1.1rem .8rem 1rem;border-radius:14px;}.ilc-grid{gap:3px;}.ilc-day{font-size:.82rem;border-radius:9px;}.ilc-title{font-size:1.5rem;}' +
    '.il-cal-next{gap:.4rem;}.il-cal-next a.opt{padding:.45rem .5rem;}.il-cal-next a.opt span{font-size:.76rem;}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  /* ---------- Calendario completo ---------- */
  var instances = [];

  function Cal(el) {
    this.el = el;
    this.fixed = el.getAttribute('data-course') || '';
    this.filter = this.fixed;
    var first = this.visible().filter(function (g) { return !isPast(g); })[0] || this.visible()[0];
    this.sel = first ? first.start : today;
    var d = parse(this.sel);
    this.y = d.getFullYear(); this.m = d.getMonth();
    var self = this;
    el.addEventListener('click', function (e) {
      var b = e.target.closest('[data-act]'); if (!b) return;
      var a = b.getAttribute('data-act');
      if (a === 'prev' || a === 'next') { self.shift(a === 'prev' ? -1 : 1); }
      else if (a === 'day') { self.sel = b.getAttribute('data-day'); self.render(); }
      else if (a === 'filter') { self.filter = b.getAttribute('data-c'); self.jumpFirst(); }
      else if (a === 'go') { self.select(b.getAttribute('data-day')); }
    });
    this.render();
  }
  Cal.prototype.visible = function () {
    var f = this.filter;
    return groups.filter(function (g) { return !f || g.curso === f; });
  };
  Cal.prototype.range = function () {
    /* Desde el mes actual hasta diciembre del último año con fechas (mínimo 12 meses) */
    var now = new Date(), lo = now.getFullYear() * 12 + now.getMonth();
    var hi = lo + 11;
    groups.forEach(function (g) { var d = parse(g.end); hi = Math.max(hi, d.getFullYear() * 12 + 11); });
    return [lo, hi];
  };
  Cal.prototype.shift = function (n) {
    var r = this.range(), v = this.y * 12 + this.m + n;
    if (v < r[0] || v > r[1]) return;
    this.y = Math.floor(v / 12); this.m = v % 12; this.render();
  };
  Cal.prototype.select = function (day) {
    var d = parse(day); this.sel = day; this.y = d.getFullYear(); this.m = d.getMonth(); this.render();
  };
  Cal.prototype.jumpFirst = function () {
    var first = this.visible().filter(function (g) { return !isPast(g); })[0];
    if (first) this.select(first.start); else this.render();
  };
  Cal.prototype.render = function () {
    var l = lang(), t = T[l], self = this, vis = this.visible();
    var byDay = {};
    vis.forEach(function (g) {
      g.clases.forEach(function (s, i) { (byDay[s] = byDay[s] || []).push({ g: g, start: i === 0 }); });
    });
    var r = this.range(), cur = this.y * 12 + this.m;
    var h = '';

    if (!this.fixed) {
      h += '<div class="ilc-chips" role="group">';
      h += '<button type="button" class="ilc-chip" data-act="filter" data-c="" aria-pressed="' + (!this.filter) + '">' + t.all + '</button>';
      Object.keys(C).forEach(function (c) {
        if (!groups.some(function (g) { return g.curso === c; })) return;
        h += '<button type="button" class="ilc-chip" style="--c:' + C[c].color + '" data-act="filter" data-c="' + c + '" aria-pressed="' + (self.filter === c) + '"><i></i>' + esc(cname(c, l)) + '</button>';
      });
      h += '</div>';
    }

    h += '<div class="ilc-wrap"><div class="ilc-card">';
    h += '<div class="ilc-head"><button type="button" class="ilc-nav" data-act="prev" aria-label="' + t.prev + '"' + (cur <= r[0] ? ' disabled' : '') + '>‹</button>';
    h += '<div class="ilc-title" aria-live="polite">' + t.months[this.m] + '<small>' + this.y + '</small></div>';
    h += '<button type="button" class="ilc-nav" data-act="next" aria-label="' + t.next + '"' + (cur >= r[1] ? ' disabled' : '') + '>›</button></div>';
    h += '<div class="ilc-grid">';
    t.days.forEach(function (d) { h += '<div class="ilc-dow">' + d + '</div>'; });
    var first = new Date(this.y, this.m, 1), lead = (first.getDay() + 6) % 7, n = new Date(this.y, this.m + 1, 0).getDate();
    for (var i = 0; i < lead; i++) h += '<span></span>';
    for (var d = 1; d <= n; d++) {
      var k = key(new Date(this.y, this.m, d)), items = byDay[k] || [];
      var starts = items.filter(function (x) { return x.start; });
      var cls = 'ilc-day', style = '';
      if (items.length) cls += ' has';
      if (starts.length) {
        cls += ' start';
        var cols = starts.map(function (x) { return C[x.g.curso].color; }).filter(function (v, i, a) { return a.indexOf(v) === i; });
        style = '--c:' + cols[0] + ';--c2:' + (cols[1] || cols[0]) + ';';
        if (cols.length > 1) cls += ' multi';
      }
      if (k < today) cls += ' past';
      if (k === today) cls += ' today';
      if (k === this.sel && items.length) cls += ' sel';
      var dots = '';
      var seen = {};
      items.forEach(function (x) { if (!seen[x.g.curso]) { seen[x.g.curso] = 1; dots += '<i style="--d:' + C[x.g.curso].color + '"></i>'; } });
      var label = fmtLong(k, l) + (items.length ? ' · ' + Object.keys(seen).map(function (c) { return cname(c, l); }).join(', ') : '');
      h += items.length
        ? '<button type="button" class="' + cls + '" style="' + style + '" data-act="day" data-day="' + k + '" aria-label="' + esc(label) + '">' + d + '<span class="ilc-dots">' + dots + '</span></button>'
        : '<span class="' + cls + '">' + d + '</span>';
    }
    h += '</div>';
    h += '<div class="ilc-legend">';
    var shown = {};
    vis.forEach(function (g) { shown[g.curso] = 1; });
    Object.keys(shown).forEach(function (c) { h += '<span><b style="background:' + C[c].color + '"></b>' + esc(cname(c, l)) + '</span>'; });
    h += '<span><b style="background:#faf7f1;border:1px solid rgba(20,17,13,.15)"></b>' + t.classDay + '</span>';
    h += '</div></div>';

    /* Detalle del día */
    h += '<div class="ilc-side"><div class="ilc-card ilc-detail">';
    var dayItems = byDay[this.sel] || [];
    if (dayItems.length) {
      h += '<h4>' + (dayItems.some(function (x) { return x.start; }) ? t.start : t.classDay) + '</h4>';
      h += '<p class="ilc-date">' + fmtLong(this.sel, l) + '</p>';
      dayItems.forEach(function (x) {
        var g = x.g, past = isPast(g);
        h += '<div class="ilc-g" style="--c:' + C[g.curso].color + '"><div class="ilc-g-top"><strong>' + esc(cname(g.curso, l)) + '</strong><span class="ilc-price">' + C[g.curso].precio + '</span></div>';
        h += '<div class="ilc-days">' + fmtRange(g, l) + '</div>' + badge(g, l);
        if (!past) {
          h += '<div class="ilc-actions"><a class="ilc-btn" href="' + waLink(g, l) + '" target="_blank" rel="noopener">' + (g.cupos > 0 ? t.book : t.waitlist) + '</a>';
          if (!self.fixed && C[g.curso].url) h += '<a class="ilc-btn ghost" href="' + C[g.curso].url + '">' + t.more + '</a>';
          h += '</div>';
        }
        h += '</div>';
      });
      h += '<p class="ilc-note">' + t.weekly + '</p>';
    } else {
      h += '<h4>' + t.upcoming + '</h4><p class="ilc-hint">' + (vis.some(function (g) { return !isPast(g); }) ? t.hint : t.noUpcoming) + '</p>';
    }
    h += '</div>';

    /* Próximas fechas */
    var up = vis.filter(function (g) { return !isPast(g); }).slice(0, 6);
    if (up.length) {
      h += '<div class="ilc-card ilc-list"><h4>' + t.upcoming + '</h4><ul>';
      up.forEach(function (g) {
        h += '<li><button type="button" data-act="go" data-day="' + g.start + '" style="--c:' + C[g.curso].color + '"><i></i><span class="t">' + esc(cname(g.curso, l)) + '<small>' + fmtRange(g, l) + '</small></span>' + badge(g, l) + '</button></li>';
      });
      h += '</ul></div>';
    }
    h += '</div></div>';
    this.el.innerHTML = h;
  };

  /* ---------- Resumen de próximas fechas (páginas de curso) ---------- */
  function renderNext(el) {
    var l = lang(), t = T[l], c = el.getAttribute('data-course'), n = +el.getAttribute('data-count') || 2;
    var target = el.getAttribute('data-target') || '#fechas';
    var up = groups.filter(function (g) { return g.curso === c && !isPast(g); }).slice(0, n);
    var h = '';
    up.forEach(function (g) {
      var d = parse(g.start);
      h += '<a class="opt" href="' + target + '" data-day="' + g.start + '"><strong>' + t.months[d.getMonth()] + ' ' + d.getFullYear() + '</strong><span>' + fmtRange(g, l, true) + '</span><em>' + (g.cupos > 0 ? t.spots(g.cupos) : t.full) + '</em></a>';
    });
    if (!up.length) h += '<span class="all" style="font-weight:500;color:#4a4438">' + t.noUpcoming + '</span>';
    h += '<a class="all" href="' + target + '">📅 ' + t.seeCal + '</a>';
    el.innerHTML = h;
  }

  document.addEventListener('click', function (e) {
    var a = e.target.closest('.il-cal-next a.opt'); if (!a) return;
    var day = a.getAttribute('data-day');
    instances.forEach(function (x) { x.select(day); });
  });

  [].forEach.call(document.querySelectorAll('.il-cal'), function (el) { instances.push(new Cal(el)); });
  var nexts = [].slice.call(document.querySelectorAll('.il-cal-next'));
  nexts.forEach(renderNext);

  /* Volver a dibujar cuando cambia el idioma */
  new MutationObserver(function () {
    instances.forEach(function (x) { x.render(); });
    nexts.forEach(renderNext);
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
})();
