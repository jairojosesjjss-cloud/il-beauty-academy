// Correos con Resend (plan gratuito).
//   RESEND_API_KEY  clave de Resend (Vercel → Environment Variables, solo Preview por ahora)
//   MAIL_FROM       remitente. Usa "IL Beauty Academy <pedidos@ilbeautyacademy.com>" SOLO cuando
//                   el dominio esté verificado en Resend. Mientras tanto, Resend permite
//                   "onboarding@resend.dev" (solo envía al correo dueño de la cuenta de Resend).
// Cada correo se registra en email_log y nunca se manda dos veces el mismo (tipo + referencia + destino).
// Diseño: encabezado negro con logo dorado, fondo beige, tarjeta blanca; HTML con tablas y estilos en línea
// (Gmail, Outlook y Apple Mail). Todo es texto real: el correo se lee aunque las imágenes estén bloqueadas.
'use strict';
const { money } = require('./http');

function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

function configured() { return !!process.env.RESEND_API_KEY; }
function from() { return process.env.MAIL_FROM || 'IL Beauty Academy <onboarding@resend.dev>'; }
// Las respuestas de las clientas llegan al Gmail de la academia (pedidos@ solo envía)
function replyTo() { return process.env.MAIL_REPLY_TO || 'ilbeautyacademy.com@gmail.com'; }
// Dirección pública del sitio para enlaces y fotos en los correos (null si no se conoce)
function siteUrl() {
  if (process.env.PUBLIC_SITE_URL) return process.env.PUBLIC_SITE_URL.replace(/\/$/, '');
  if (process.env.VERCEL_ENV === 'production' && process.env.VERCEL_PROJECT_PRODUCTION_URL) return 'https://' + process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (process.env.VERCEL_BRANCH_URL) return 'https://' + process.env.VERCEL_BRANCH_URL;
  return null;
}

/* ---------- Piezas del diseño ---------- */
const C = { black: '#0f0e0c', gold: '#C2A468', goldDeep: '#8a6f32', beige: '#F3ECE1', paper: '#FAF7F2', ink: '#141210', soft: '#4a4438', gray: '#7d766a', line: '#e9e1d3', ok: '#1f7a3f', bad: '#a3361b' };
const SERIF = "Georgia,'Times New Roman',serif";
const SANS = "Helvetica,Arial,sans-serif";
const WA_NUM = '19253908288';

function layout(o) {
  const en = o.lang === 'en';
  const L = (es, e) => en ? e : es;
  return `<!doctype html><html lang="${en ? 'en' : 'es'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light only"><meta name="supported-color-schemes" content="light"><title>${esc(o.title)}</title>
<style>@media (max-width:600px){.px{padding-left:20px!important;padding-right:20px!important}.h1{font-size:26px!important}.btn a{display:block!important}}</style></head>
<body style="margin:0;padding:0;background:${C.beige};-webkit-text-size-adjust:100%">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:${C.beige}">${esc(o.preheader || o.title)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${C.beige}"><tr><td align="center" style="padding:24px 10px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;background:#ffffff;border-collapse:separate">
<tr><td align="center" style="background:${C.black};padding:26px 20px 22px;border-bottom:3px solid ${C.gold}">
<div style="font-family:${SERIF};font-size:40px;line-height:40px;color:${C.gold};letter-spacing:1px">IL</div>
<div style="font-family:${SERIF};font-size:13px;line-height:18px;color:#ffffff;letter-spacing:5px;padding-top:6px">BEAUTY ACADEMY</div>
</td></tr>
${o.eyebrow ? `<tr><td class="px" align="center" style="padding:28px 40px 0;font-family:${SANS};font-size:11px;letter-spacing:3px;text-transform:uppercase;color:${C.goldDeep}">${esc(o.eyebrow)}</td></tr>` : ''}
<tr><td class="px" align="center" style="padding:${o.eyebrow ? '8px' : '30px'} 40px 6px"><h1 class="h1" style="margin:0;font-family:${SERIF};font-weight:normal;font-size:30px;line-height:1.2;color:${C.ink}">${esc(o.title)}</h1></td></tr>
<tr><td class="px" style="padding:14px 40px 30px;font-family:${SANS};font-size:15px;line-height:1.6;color:${C.ink}">${o.body}</td></tr>
<tr><td class="px" align="center" style="background:${C.paper};padding:22px 40px;border-top:1px solid ${C.line};font-family:${SANS};font-size:12px;line-height:1.7;color:${C.gray}">
<div style="font-family:${SERIF};font-size:15px;letter-spacing:3px;color:${C.goldDeep}">IL BEAUTY ACADEMY</div>
5065 Deer Valley Rd, Suite 205 · Antioch, CA 94531<br>
${L('Lun–Sáb 9:00 AM – 5:00 PM · Domingo cerrado', 'Mon–Sat 9:00 AM – 5:00 PM · Closed Sunday')}<br>
<a href="https://wa.me/${WA_NUM}" style="color:${C.goldDeep};text-decoration:underline">WhatsApp (925) 390-8288</a> · <a href="https://www.instagram.com/ilbeautyacademy_/" style="color:${C.goldDeep};text-decoration:underline">@ilbeautyacademy_</a>
</td></tr>
</table></td></tr></table></body></html>`;
}

// Botón compatible con Outlook (tabla + enlace con relleno)
function button(href, label, kind) {
  const bg = kind === 'wa' ? '#15803d' : kind === 'gold' ? C.goldDeep : C.black;
  return `<table role="presentation" class="btn" cellpadding="0" cellspacing="0" border="0" style="margin:6px 0"><tr><td align="center" bgcolor="${bg}" style="background:${bg};border-radius:6px">
<a href="${esc(href)}" target="_blank" style="display:inline-block;padding:14px 26px;font-family:${SANS};font-size:15px;font-weight:bold;color:#ffffff;text-decoration:none;border-radius:6px">${esc(label)}</a></td></tr></table>`;
}
const p = (html, extra) => `<p style="margin:0 0 14px;font-family:${SANS};font-size:15px;line-height:1.6;color:${C.ink}${extra ? ';' + extra : ''}">${html}</p>`;
const small = (html) => `<p style="margin:0 0 10px;font-family:${SANS};font-size:13px;line-height:1.6;color:${C.soft}">${html}</p>`;
const h2 = (t) => `<h2 style="margin:22px 0 10px;font-family:${SERIF};font-weight:normal;font-size:20px;color:${C.ink}">${esc(t)}</h2>`;

// Caja de datos (clave → valor)
function infoBox(rows) {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${C.paper};border:1px solid ${C.line};border-radius:8px;margin:6px 0 16px">
${rows.filter(Boolean).map(([k, v]) => `<tr><td style="padding:9px 14px;font-family:${SANS};font-size:13px;color:${C.gray};width:38%;vertical-align:top;border-bottom:1px solid ${C.line}">${esc(k)}</td><td style="padding:9px 14px;font-family:${SANS};font-size:14px;color:${C.ink};vertical-align:top;border-bottom:1px solid ${C.line}">${v}</td></tr>`).join('')}
</table>`;
}

function itemsTable(items, en) {
  const L = (es, e) => en ? e : es;
  const rows = items.map((i) => {
    const disc = i.regular_cents && i.regular_cents > i.unit_cents;
    const img = i.foto
      ? `<img src="${esc(i.foto)}" width="64" height="64" alt="" style="display:block;width:64px;height:64px;border:1px solid ${C.line};border-radius:8px;background:#ffffff">`
      : `<div style="width:64px;height:64px;border:1px solid ${C.line};border-radius:8px;background:${C.paper};font-family:${SERIF};font-size:18px;line-height:64px;text-align:center;color:${C.gold}">IL</div>`;
    return `<tr>
<td width="76" style="padding:12px 0;border-bottom:1px solid ${C.line};vertical-align:top">${img}</td>
<td style="padding:12px 8px;border-bottom:1px solid ${C.line};vertical-align:top;font-family:${SANS};font-size:14px;line-height:1.45;color:${C.ink}"><b>${esc(i.nombre)}</b>${i.variant ? `<br><span style="font-size:12px;color:${C.soft}">${L('Opción', 'Option')}: ${esc(i.variant)}</span>` : ''}
<br><span style="font-size:12px;color:${C.soft}">${i.qty} × ${disc ? `<s style="color:${C.gray}">${money(i.regular_cents)}</s> ` : ''}${money(i.unit_cents)}${i.rule ? ` <span style="color:${C.goldDeep};font-weight:bold">· ${L('precio alumna', 'student price')}</span>` : ''}</span></td>
<td align="right" style="padding:12px 0;border-bottom:1px solid ${C.line};vertical-align:top;font-family:${SANS};font-size:14px;font-weight:bold;color:${C.ink};white-space:nowrap">${money(i.unit_cents * i.qty)}</td></tr>`;
  }).join('');
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-top:1px solid ${C.line};margin:4px 0 8px">${rows}</table>`;
}

// Totales: subtotal antes del descuento, descuento, subtotal con descuento, entrega, impuesto y total (sin descontar dos veces)
function totals(o, en, paidLabel) {
  const L = (es, e) => en ? e : es;
  const r = (k, v, opt) => `<tr><td style="padding:4px 0;font-family:${SANS};font-size:${opt && opt.big ? '18px' : '14px'};color:${opt && opt.color || C.ink}${opt && opt.big ? ';font-weight:bold;padding-top:10px;border-top:1px solid ' + C.line : ''}">${k}</td><td align="right" style="padding:4px 0;font-family:${SANS};font-size:${opt && opt.big ? '18px' : '14px'};color:${opt && opt.color || C.ink}${opt && opt.big ? ';font-weight:bold;padding-top:10px;border-top:1px solid ' + C.line : ''}">${v}</td></tr>`;
  const disc = o.discount_cents || 0;
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:6px 0 18px">
${disc ? r(L('Subtotal (precio regular)', 'Subtotal (regular price)'), money(o.subtotal_cents + disc)) + r(L('Descuento de alumna', 'Student discount'), '−' + money(disc), { color: C.goldDeep }) : ''}
${r(disc ? L('Subtotal con descuento', 'Subtotal after discount') : 'Subtotal', money(o.subtotal_cents))}
${r(o.modo === 'entrega' ? L('Entrega local', 'Local delivery') : L('Recogida en Antioch', 'Pickup in Antioch'), o.delivery_cents ? money(o.delivery_cents) : L('Gratis', 'Free'))}
${r('Sales tax', money(o.tax_cents || 0))}
${r(paidLabel || L('Total pagado', 'Total paid'), money(o.total_cents), { big: true })}</table>`;
}

function waLink(phone, text) {
  let d = String(phone || '').replace(/\D/g, '');
  if (d.length === 10) d = '1' + d;
  if (d.length < 11) return null;
  return 'https://wa.me/' + d + '?text=' + encodeURIComponent(text);
}
const first = (n) => esc(String(n || '').trim().split(/\s+/)[0] || '');
const pickupTxt = (L) => L('Recógelo en <b>5065 Deer Valley Rd, Suite 205, Antioch, CA 94531</b>, de lunes a sábado de 9:00 AM a 5:00 PM.', 'Pick it up at <b>5065 Deer Valley Rd, Suite 205, Antioch, CA 94531</b>, Monday to Saturday, 9:00 AM to 5:00 PM.');
// Fotos oficiales de los cursos (las mismas que usa el sitio)
const COURSE_IMG = { 'manicura-rusa-pro': '/img/og-manicura-rusa-pro.jpg', 'acrilico-basico': '/img/og-acrilico-basico.jpg', 'manicura-rusa-completa': '/img/og-manicura-rusa-completa.jpg' };
function courseImg(e) {
  const site = siteUrl(), src = COURSE_IMG[e.course_id];
  return site && src ? `<img src="${esc(site + src)}" width="520" alt="${esc(e.curso)}" style="display:block;width:100%;max-width:520px;height:auto;border-radius:8px;margin:4px 0 16px">` : '';
}
const STATUS_ES = { reserved: 'Lugar apartado', paid: 'Pagado completo', cancelled: 'Cancelada', refunded: 'Reembolsada' };
const STATUS_EN = { reserved: 'Spot reserved', paid: 'Paid in full', cancelled: 'Cancelled', refunded: 'Refunded' };

/* ---------- Plantillas ---------- */
const T = {
  /* Tienda: aviso a Lorena */
  order_owner(o, items) {
    const site = siteUrl();
    const subject = `Nuevo pedido pagado ${o.number} · ${money(o.total_cents)}`;
    const addr = o.address ? [o.address.line1, o.address.line2, o.address.city, o.address.state, o.address.postal_code].filter(Boolean).join(', ') : '';
    const wa = waLink(o.telefono, `Hola ${String(o.nombre || '').split(' ')[0]} 👋 Te escribe Lorena de IL Beauty Academy sobre tu pedido ${o.number}.`);
    const body =
      (o.review_reason ? p(`<b style="color:${C.bad}">REVISAR: ${esc(o.review_reason)}</b>`) : '') +
      infoBox([
        ['Pedido', `<b>${esc(o.number)}</b>`],
        ['Entrega', o.modo === 'entrega' ? 'Entrega local' + (o.zip ? ' · ' + esc(o.zip) : '') : 'Recoger en Antioch'],
        ['Clienta', esc(o.nombre || '—')],
        ['Correo', esc(o.email || '—')],
        ['Teléfono', esc(o.telefono || '—')],
        addr ? ['Dirección', esc(addr)] : null,
        o.student_nombre ? ['Alumna verificada', esc(o.student_nombre)] : null
      ]) +
      itemsTable(items, false) + totals(o, false) +
      (site ? button(site + '/admin/#/pedido/' + o.id, 'Gestionar pedido') : small('Gestiona el pedido en el panel: /admin/')) +
      (wa ? button(wa, 'Escribir a la clienta por WhatsApp', 'wa') : '');
    return { subject, html: layout({ title: 'Nuevo pedido pagado', eyebrow: 'Tienda', preheader: `${o.number} · ${money(o.total_cents)} · ${o.nombre || ''}`, body }) };
  },
  /* Tienda: confirmación de compra */
  order_customer(o, items) {
    const en = o.lang === 'en';
    const L = (es, e) => en ? e : es;
    const subject = L(`Confirmación de tu pedido ${o.number} · IL Beauty Academy`, `Your order ${o.number} is confirmed · IL Beauty Academy`);
    const body =
      p(`${L('Hola', 'Hi')} ${first(o.nombre)}, ${L('recibimos tu pago. Gracias por comprar en IL Beauty Academy.', 'we received your payment. Thank you for shopping at IL Beauty Academy.')}`) +
      infoBox([[L('Número de pedido', 'Order number'), `<b>${esc(o.number)}</b>`], [L('Entrega', 'Delivery'), o.modo === 'entrega' ? L('Entrega local gratis', 'Free local delivery') : L('Recogida gratis en Antioch', 'Free pickup in Antioch')]]) +
      itemsTable(items, en) + totals(o, en) +
      p(o.modo === 'entrega' ? L('Te escribimos para coordinar la entrega local.', 'We will message you to schedule your local delivery.') : L('Te avisamos por correo cuando esté listo para recoger. ', 'We will email you when it is ready for pickup. ') + pickupTxt(L)) +
      button('https://wa.me/' + WA_NUM + '?text=' + encodeURIComponent(L('Hola Lorena 👋 Tengo una pregunta sobre mi pedido ' + o.number, 'Hi Lorena 👋 I have a question about my order ' + o.number)), L('¿Preguntas? Escríbenos por WhatsApp', 'Questions? Message us on WhatsApp'), 'wa');
    return { subject, html: layout({ lang: o.lang, title: L('¡Gracias por tu compra!', 'Thank you for your order!'), eyebrow: L('Pedido confirmado', 'Order confirmed'), preheader: `${o.number} · ${money(o.total_cents)}`, body }) };
  },
  /* Tienda: cambios de estado (listo para recoger, en camino, entregado) */
  order_status(o, items, status) {
    const en = o.lang === 'en';
    const L = (es, e) => en ? e : es;
    const k = {
      ready: o.modo === 'entrega'
        ? { t: L('Tu pedido está listo', 'Your order is ready'), s: L('Listo', 'Ready'), msg: L('tu pedido está listo. Te escribimos para coordinar la entrega local.', 'your order is ready. We will message you to schedule the local delivery.') }
        : { t: L('Tu pedido está listo para recoger', 'Your order is ready for pickup'), s: L('Listo para recoger', 'Ready for pickup'), msg: L('tu pedido está listo. ', 'your order is ready. ') + pickupTxt(L) + ' ' + L('Si alguien más lo recoge, que mencione el número de pedido.', 'If someone else picks it up, they just need the order number.') },
      out_for_delivery: { t: L('Tu pedido va en camino', 'Your order is on its way'), s: L('En camino', 'On its way'), msg: L('tu pedido salió para la entrega local. Si necesitas darnos alguna indicación, escríbenos por WhatsApp.', 'your order is out for local delivery. If you need to give us any directions, message us on WhatsApp.') },
      delivered: { t: L('Tu pedido fue entregado', 'Your order was delivered'), s: L('Entregado', 'Delivered'), msg: L('tu pedido fue entregado. ¡Gracias por tu compra! Esperamos que disfrutes tus productos.', 'your order was delivered. Thank you for your purchase! We hope you enjoy your products.') }
    }[status];
    const subject = `${k.s} · ${L('pedido', 'order')} ${o.number} · IL Beauty Academy`;
    const body = p(`${L('Hola', 'Hi')} ${first(o.nombre)}, ${k.msg}`) +
      infoBox([[L('Número de pedido', 'Order number'), `<b>${esc(o.number)}</b>`], [L('Estado', 'Status'), `<b style="color:${C.ok}">${esc(k.s)}</b>`]]) +
      itemsTable(items, en) +
      button('https://wa.me/' + WA_NUM + '?text=' + encodeURIComponent(L('Hola Lorena 👋 Sobre mi pedido ' + o.number, 'Hi Lorena 👋 About my order ' + o.number)), L('Escribir por WhatsApp', 'Message on WhatsApp'), 'wa');
    return { subject, html: layout({ lang: o.lang, title: k.t, eyebrow: L('Pedido ', 'Order ') + o.number, preheader: k.t, body }) };
  },
  /* Tienda: reembolso (total = pedido cancelado) */
  order_refund(o, amount, full) {
    const en = o.lang === 'en';
    const L = (es, e) => en ? e : es;
    const title = full ? L('Tu pedido fue cancelado y reembolsado', 'Your order was cancelled and refunded') : L('Te enviamos un reembolso', 'We sent you a refund');
    const body = p(`${L('Hola', 'Hi')} ${first(o.nombre)}, ${full ? L('cancelamos tu pedido y te reembolsamos el pago.', 'we cancelled your order and refunded your payment.') : L('te enviamos un reembolso parcial de tu pedido.', 'we sent you a partial refund for your order.')}`) +
      infoBox([[L('Número de pedido', 'Order number'), `<b>${esc(o.number)}</b>`], [L('Reembolso', 'Refund'), `<b>${money(amount)}</b>`], [L('Total del pedido', 'Order total'), money(o.total_cents)]]) +
      small(o.source === 'online' ? L('El reembolso vuelve al mismo método de pago. Según tu banco, puede tardar de 5 a 10 días hábiles en verse en tu estado de cuenta.', 'The refund goes back to the original payment method. Depending on your bank, it may take 5–10 business days to appear on your statement.') : L('Te entregamos el reembolso por el mismo medio con que pagaste.', 'We refunded you through the same method you paid with.')) +
      button('https://wa.me/' + WA_NUM, L('¿Preguntas? Escríbenos por WhatsApp', 'Questions? Message us on WhatsApp'), 'wa');
    return { subject: `${title} · ${o.number}`, html: layout({ lang: o.lang, title, eyebrow: L('Pedido ', 'Order ') + o.number, preheader: money(amount), body }) };
  },
  /* Alumnas: código de verificación */
  student_otp(d) {
    const en = d.lang === 'en';
    const L = (es, e) => en ? e : es;
    const body = p(`${L('Hola', 'Hi')} ${first(d.nombre)}, ${L('usa este código para activar tu beneficio de alumna en la tienda:', 'use this code to activate your student benefit in the shop:')}`) +
      `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 18px"><tr><td align="center" style="background:${C.paper};border:1px dashed ${C.gold};border-radius:8px;padding:18px;font-family:'Courier New',monospace;font-size:34px;letter-spacing:10px;font-weight:bold;color:${C.ink}">${esc(d.otp)}</td></tr></table>` +
      small(L('Vence en 10 minutos. Si no lo pediste, ignora este correo.', 'It expires in 10 minutes. If you did not request it, ignore this email.'));
    return { subject: L('Tu código de verificación · IL Beauty Student Benefits', 'Your verification code · IL Beauty Student Benefits'), html: layout({ lang: d.lang, title: L('Código de verificación', 'Verification code'), eyebrow: 'IL Beauty Student Benefits', preheader: L('Tu código: ', 'Your code: ') + d.otp, body }) };
  },
  /* Alumnas: beneficio activado (código personal) */
  student_benefit(d) {
    const en = d.lang === 'en';
    const L = (es, e) => en ? e : es;
    const site = siteUrl();
    const body = p(`${L('Hola', 'Hi')} ${first(d.nombre)}, ${L('activamos tu beneficio de alumna de IL Beauty Academy para la tienda.', 'we activated your IL Beauty Academy student benefit for the shop.')}`) +
      infoBox([[L('Tu código de alumna', 'Your student code'), `<b style="font-family:'Courier New',monospace;font-size:16px;letter-spacing:1px">${esc(d.code)}</b>`], [L('Correo registrado', 'Registered email'), esc(d.email)], [L('Beneficio', 'Benefit'), L(d.pct + '% en productos sueltos' + (d.kits ? ' y precios especiales en kits' : ''), d.pct + '% off single products' + (d.kits ? ' and special kit prices' : ''))]]) +
      p(L('Para usarlo: en el carrito marca «Soy alumna de IL Beauty», escribe este correo y tu código, y confirma el código de 6 dígitos que te enviaremos. El descuento se aplica solo después de verificar.', 'To use it: in your cart check “I’m an IL Beauty student”, enter this email and your code, and confirm the 6-digit code we email you. The discount applies only after verification.')) +
      small(L('Tu código es personal; no lo compartas.', 'Your code is personal; please do not share it.')) +
      (site ? button(site + '/tienda/', L('Ir a la tienda', 'Go to the shop')) : '');
    return { subject: L('Tu beneficio de alumna está activo · IL Beauty Academy', 'Your student benefit is active · IL Beauty Academy'), html: layout({ lang: d.lang, title: L('Tu beneficio de alumna está activo', 'Your student benefit is active'), eyebrow: 'IL Beauty Student Benefits', preheader: L('Código: ', 'Code: ') + d.code, body }) };
  },
  /* Academia: inscripción, depósito, pago completo, pago de saldo y reenvío */
  enrollment_customer(e) {
    const en = e.lang === 'en';
    const L = (es, x) => en ? x : es;
    const saldo = e.precio_cents - e.pagado_cents;
    const title = e.tipo === 'saldo' ? (saldo > 0 ? L('Recibimos tu pago', 'We received your payment') : L('¡Tu curso está pagado completo!', 'Your course is paid in full!'))
      : saldo > 0 ? L('¡Tu lugar está apartado!', 'Your spot is reserved!') : L('¡Tu inscripción está completa!', 'Your enrollment is complete!');
    const body = p(`${L('Hola', 'Hi')} ${first(e.nombre)}, ${e.tipo === 'saldo' ? L('recibimos tu pago del curso.', 'we received your course payment.') : saldo > 0 ? L('confirmamos tu depósito y tu lugar está apartado.', 'we confirmed your deposit and your spot is reserved.') : L('confirmamos tu inscripción con el pago completo.', 'we confirmed your enrollment, paid in full.')}`) +
      courseImg(e) +
      infoBox([
        [L('Inscripción', 'Enrollment'), `<b>${esc(e.number)}</b>`],
        [L('Curso', 'Course'), `<b>${esc(e.curso)}</b>`],
        [L('Grupo', 'Group'), esc(e.grupo)],
        [L('Fechas', 'Dates'), esc(e.fechas)],
        e.horario ? [L('Horario', 'Schedule'), esc(e.horario)] : null,
        e.monto_cents ? [L('Este pago', 'This payment'), money(e.monto_cents)] : null,
        [L('Total pagado', 'Total paid'), `<b>${money(e.pagado_cents)}</b> ${L('de', 'of')} ${money(e.precio_cents)}`],
        [L('Saldo pendiente', 'Remaining balance'), saldo > 0 ? `<b style="color:${C.goldDeep}">${money(saldo)}</b>` : `<b style="color:${C.ok}">${L('Pagado completo', 'Paid in full')}</b>`]
      ]) +
      (saldo > 0 ? small(L('Puedes pagar tu saldo en la academia o con el enlace de pago que te enviemos.', 'You can pay your balance at the academy or with the payment link we send you.')) : '') +
      small(L('Lugar del curso: 5065 Deer Valley Rd, Suite 205, Antioch, CA 94531.', 'Course location: 5065 Deer Valley Rd, Suite 205, Antioch, CA 94531.')) +
      button('https://wa.me/' + WA_NUM + '?text=' + encodeURIComponent(L('Hola Lorena 👋 Sobre mi inscripción ' + e.number, 'Hi Lorena 👋 About my enrollment ' + e.number)), L('¿Preguntas? Escríbenos por WhatsApp', 'Questions? Message us on WhatsApp'), 'wa');
    return {
      subject: e.tipo === 'saldo'
        ? L(`Pago recibido · ${e.curso} · IL Beauty Academy`, `Payment received · ${e.curso} · IL Beauty Academy`)
        : L(`Inscripción confirmada · ${e.curso} · IL Beauty Academy`, `Enrollment confirmed · ${e.curso} · IL Beauty Academy`),
      html: layout({ lang: e.lang, title, eyebrow: 'IL Beauty Academy · ' + L('Cursos', 'Courses'), preheader: `${e.curso} · ${e.fechas || ''}`, body })
    };
  },
  /* Academia: aviso a Lorena */
  enrollment_owner(e) {
    const site = siteUrl();
    const saldo = e.precio_cents - e.pagado_cents;
    const head = e.tipo === 'saldo' ? 'Pago de curso recibido' : e.tipo === 'reenvio' ? 'Inscripción (reenvío)' : 'Nueva inscripción pagada';
    const wa = waLink(e.telefono, `Hola ${String(e.nombre || '').split(' ')[0]} 👋 Te escribe Lorena de IL Beauty Academy sobre tu inscripción ${e.number}.`);
    const body = infoBox([
      ['Inscripción', `<b>${esc(e.number)}</b>`],
      ['Curso', esc(e.curso)], ['Grupo', esc(e.grupo) + (e.fechas ? ' · ' + esc(e.fechas) : '')],
      e.horario ? ['Horario', esc(e.horario)] : null,
      ['Alumna', esc(e.nombre)], ['Correo', esc(e.email)], ['Teléfono', esc(e.telefono || '—')],
      e.monto_cents ? ['Este pago', money(e.monto_cents)] : null,
      ['Pagado', `<b>${money(e.pagado_cents)}</b> de ${money(e.precio_cents)}`],
      ['Saldo', saldo > 0 ? `<b style="color:${C.goldDeep}">${money(saldo)}</b>` : `<b style="color:${C.ok}">Pagado completo</b>`]
    ]) +
      (site ? button(site + '/admin/#/academia/inscripcion/' + e.id, 'Abrir inscripción') : small('Ábrela en el panel: /admin/ → Academia')) +
      (wa ? button(wa, 'Escribir a la alumna por WhatsApp', 'wa') : '');
    return {
      subject: (e.tipo === 'saldo' ? 'Pago de curso ' : e.tipo === 'reenvio' ? 'Inscripción (reenvío) ' : 'Nueva inscripción ') + `${e.number} · ${e.curso} · pagado ${money(e.pagado_cents)}`,
      html: layout({ title: head, eyebrow: 'Academia', preheader: `${e.nombre} · ${e.curso}`, body })
    };
  },
  /* Academia: cancelación */
  enrollment_cancelled(e) {
    const en = e.lang === 'en';
    const L = (es, x) => en ? x : es;
    const body = p(`${L('Hola', 'Hi')} ${first(e.nombre)}, ${L('te confirmamos que tu inscripción fue cancelada.', 'we confirm that your enrollment was cancelled.')}`) +
      infoBox([[L('Inscripción', 'Enrollment'), `<b>${esc(e.number)}</b>`], [L('Curso', 'Course'), esc(e.curso)], [L('Grupo', 'Group'), esc(e.grupo) + (e.fechas ? ' · ' + esc(e.fechas) : '')], [L('Pagado', 'Paid'), money(e.pagado_cents)]]) +
      small(L('Si te corresponde un reembolso según la política de cancelación que aceptaste, te enviaremos un correo aparte cuando lo procesemos.', 'If a refund applies under the cancellation policy you accepted, we will send you a separate email when we process it.')) +
      button('https://wa.me/' + WA_NUM, L('¿Preguntas? Escríbenos por WhatsApp', 'Questions? Message us on WhatsApp'), 'wa');
    return { subject: L(`Inscripción cancelada · ${e.curso} · IL Beauty Academy`, `Enrollment cancelled · ${e.curso} · IL Beauty Academy`), html: layout({ lang: e.lang, title: L('Tu inscripción fue cancelada', 'Your enrollment was cancelled'), eyebrow: 'IL Beauty Academy · ' + L('Cursos', 'Courses'), body }) };
  },
  /* Academia: reembolso */
  enrollment_refund(e, amount) {
    const en = e.lang === 'en';
    const L = (es, x) => en ? x : es;
    const body = p(`${L('Hola', 'Hi')} ${first(e.nombre)}, ${L('te enviamos un reembolso de tu curso.', 'we sent you a refund for your course.')}`) +
      infoBox([[L('Inscripción', 'Enrollment'), `<b>${esc(e.number)}</b>`], [L('Curso', 'Course'), esc(e.curso)], [L('Reembolso', 'Refund'), `<b>${money(amount)}</b>`], [L('Pagado después del reembolso', 'Paid after the refund'), money(e.pagado_cents)], [L('Estado', 'Status'), esc((en ? STATUS_EN : STATUS_ES)[e.status] || e.status)]]) +
      small(L('Si pagaste en línea, el reembolso vuelve a la misma tarjeta o método; según tu banco, puede tardar de 5 a 10 días hábiles.', 'If you paid online, the refund goes back to the same card or method; depending on your bank, it may take 5–10 business days.')) +
      button('https://wa.me/' + WA_NUM, L('¿Preguntas? Escríbenos por WhatsApp', 'Questions? Message us on WhatsApp'), 'wa');
    return { subject: L(`Reembolso de tu curso · ${e.curso} · IL Beauty Academy`, `Course refund · ${e.curso} · IL Beauty Academy`), html: layout({ lang: e.lang, title: L('Te enviamos un reembolso', 'We sent you a refund'), eyebrow: 'IL Beauty Academy · ' + L('Cursos', 'Courses'), preheader: money(amount), body }) };
  }
};

// Envía una vez. Devuelve 'sent' | 'duplicate' | 'not_configured' | 'error'
async function sendOnce(db, kind, ref, to, payload) {
  if (!to) return 'no_recipient';
  const ins = await db.query(
    `INSERT INTO email_log (kind, ref, to_addr, status) VALUES ($1,$2,$3,'sending') ON CONFLICT (kind, ref, to_addr) DO NOTHING RETURNING id`,
    [kind, String(ref), to]);
  if (!ins.rows.length) {
    // Reintento solo si el anterior falló
    const prev = await db.query(`UPDATE email_log SET status = 'sending', at = now() WHERE kind = $1 AND ref = $2 AND to_addr = $3 AND status IN ('error','not_configured') RETURNING id`, [kind, String(ref), to]);
    if (!prev.rows.length) return 'duplicate';
  }
  const mark = (status, error) => db.query('UPDATE email_log SET status = $4, error = $5 WHERE kind = $1 AND ref = $2 AND to_addr = $3', [kind, String(ref), to, status, error || null]);
  if (!configured()) { await mark('not_configured'); return 'not_configured'; }
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + process.env.RESEND_API_KEY, 'Content-Type': 'application/json', 'Idempotency-Key': (kind + '-' + ref + '-' + to).slice(0, 256) },
      body: JSON.stringify({ from: from(), to: [to], reply_to: replyTo(), subject: payload.subject, html: payload.html })
    });
    if (!r.ok) { const t = await r.text(); await mark('error', ('HTTP ' + r.status + ' ' + t).slice(0, 500)); return 'error'; }
    await mark('sent');
    return 'sent';
  } catch (e) {
    await mark('error', String(e && e.message).slice(0, 500));
    return 'error';
  }
}

// Correo sin registro de duplicados (código de verificación: cada uno es distinto)
async function sendDirect(to, payload) {
  if (!configured()) return 'not_configured';
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + process.env.RESEND_API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: from(), to: [to], reply_to: replyTo(), subject: payload.subject, html: payload.html })
    });
    return r.ok ? 'sent' : 'error';
  } catch (e) { return 'error'; }
}

module.exports = { T, sendOnce, sendDirect, configured, siteUrl };
