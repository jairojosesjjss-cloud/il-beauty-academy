// Correos con Resend (plan gratuito).
//   RESEND_API_KEY  clave de Resend (Vercel → Environment Variables, solo Preview por ahora)
//   MAIL_FROM       remitente. Usa "IL Beauty Academy <pedidos@ilbeautyacademy.com>" SOLO cuando
//                   el dominio esté verificado en Resend. Mientras tanto, Resend permite
//                   "onboarding@resend.dev" (solo envía al correo dueño de la cuenta de Resend).
// Cada correo se registra en email_log y nunca se manda dos veces el mismo (tipo + referencia + destino).
'use strict';
const { money } = require('./http');

function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

function configured() { return !!process.env.RESEND_API_KEY; }
function from() { return process.env.MAIL_FROM || 'IL Beauty Academy <onboarding@resend.dev>'; }
// Las respuestas de las clientas llegan al Gmail de la academia (pedidos@ solo envía)
function replyTo() { return process.env.MAIL_REPLY_TO || 'ilbeautyacademy.com@gmail.com'; }

function layout(title, body) {
  return `<!doctype html><html><body style="margin:0;background:#F8F5EF;font-family:Helvetica,Arial,sans-serif;color:#171510">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:1px solid #e7e0d2;border-radius:10px">
<tr><td style="padding:22px 26px;border-bottom:1px solid #eee6d6;font-family:Georgia,serif;font-size:20px;letter-spacing:2px;color:#8f7536">IL BEAUTY ACADEMY</td></tr>
<tr><td style="padding:24px 26px"><h1 style="margin:0 0 14px;font-family:Georgia,serif;font-weight:normal;font-size:24px">${esc(title)}</h1>${body}</td></tr>
<tr><td style="padding:16px 26px;border-top:1px solid #eee6d6;font-size:12px;color:#8a8378">5065 Deer Valley Rd, Suite 205 · Antioch, CA 94531 · (925) 390-8288</td></tr>
</table></td></tr></table></body></html>`;
}

function itemsTable(items, en) {
  const rows = items.map((i) => `<tr><td style="padding:6px 0;font-size:14px">${i.foto ? '<img src="' + esc(i.foto) + '" width="44" height="44" alt="" style="width:44px;height:44px;border:1px solid #eee6d6;border-radius:6px;vertical-align:middle;margin-right:10px;background:#ffffff">' : ''}${i.qty} × ${esc(i.nombre)}${i.variant ? ' (' + esc(i.variant) + ')' : ''}${i.rule ? ' <span style="color:#8f7536;font-size:12px">' + (en ? 'student' : 'alumna') + '</span>' : ''}</td><td align="right" style="padding:6px 0;font-size:14px">${money(i.unit_cents * i.qty)}</td></tr>`).join('');
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #eee6d6;border-bottom:1px solid #eee6d6;margin:12px 0">${rows}</table>`;
}

function totals(o, en) {
  const L = (es, e) => en ? e : es;
  const r = (k, v, b) => `<tr><td style="padding:3px 0;font-size:14px${b ? ';font-weight:bold' : ''}">${k}</td><td align="right" style="padding:3px 0;font-size:14px${b ? ';font-weight:bold' : ''}">${v}</td></tr>`;
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0">
${o.discount_cents ? r(L('Descuento de alumna', 'Student discount'), '−' + money(o.discount_cents)) : ''}
${r('Subtotal', money(o.subtotal_cents))}
${r(o.modo === 'entrega' ? L('Entrega local', 'Local delivery') : L('Recogida en Antioch', 'Pickup in Antioch'), o.delivery_cents ? money(o.delivery_cents) : L('Gratis', 'Free'))}
${r('Sales tax', money(o.tax_cents))}
${r('Total', money(o.total_cents), true)}</table>`;
}

const T = {
  order_owner(o, items) {
    const subject = `Nuevo pedido pagado ${o.number} · ${money(o.total_cents)}`;
    const addr = o.address ? [o.address.line1, o.address.line2, o.address.city, o.address.state, o.address.postal_code].filter(Boolean).join(', ') : '';
    const html = layout('Nuevo pedido pagado', `
<p style="font-size:14px;line-height:1.6;margin:0 0 6px"><b>${esc(o.number)}</b> · ${o.modo === 'entrega' ? 'Entrega local' : 'Recoger en Antioch'}${o.review_reason ? ' · <b style="color:#a3361b">REVISAR: ' + esc(o.review_reason) + '</b>' : ''}</p>
<p style="font-size:14px;line-height:1.6;margin:0">${esc(o.nombre || '')} · ${esc(o.email || '')} · ${esc(o.telefono || '')}${addr ? '<br>' + esc(addr) : ''}${o.student_nombre ? '<br>Alumna verificada: ' + esc(o.student_nombre) : ''}</p>
${itemsTable(items, false)}${totals(o, false)}
<p style="font-size:13px;color:#4a4438;margin-top:16px">Gestiona el pedido en el panel: /admin/</p>`);
    return { subject, html };
  },
  order_customer(o, items) {
    const en = o.lang === 'en';
    const L = (es, e) => en ? e : es;
    const subject = L(`Confirmación de tu pedido ${o.number} · IL Beauty Academy`, `Your order ${o.number} is confirmed · IL Beauty Academy`);
    const html = layout(L('¡Gracias por tu compra!', 'Thank you for your order!'), `
<p style="font-size:14px;line-height:1.7;margin:0">${L('Hola', 'Hi')} ${esc((o.nombre || '').split(' ')[0])}, ${L('recibimos tu pago. Número de pedido:', 'we received your payment. Order number:')} <b>${esc(o.number)}</b>.</p>
${itemsTable(items, en)}${totals(o, en)}
<p style="font-size:14px;line-height:1.7">${o.modo === 'entrega'
    ? L('Te escribimos para coordinar la entrega local.', 'We will message you to schedule your local delivery.')
    : L('Te avisamos cuando esté listo para recoger en 5065 Deer Valley Rd, Suite 205, Antioch, CA 94531 (Lun–Sáb 9:00 AM – 5:00 PM).', 'We will let you know when it is ready for pickup at 5065 Deer Valley Rd, Suite 205, Antioch, CA 94531 (Mon–Sat 9:00 AM – 5:00 PM).')}</p>
<p style="font-size:14px;line-height:1.7">${L('¿Preguntas? Escríbenos por WhatsApp al (925) 390-8288.', 'Questions? Message us on WhatsApp at (925) 390-8288.')}</p>`);
    return { subject, html };
  },
  student_otp(d) {
    const en = d.lang === 'en';
    const L = (es, e) => en ? e : es;
    return {
      subject: L('Tu código de verificación · IL Beauty Student Benefits', 'Your verification code · IL Beauty Student Benefits'),
      html: layout(L('Código de verificación', 'Verification code'), `
<p style="font-size:14px;line-height:1.7">${L('Hola', 'Hi')} ${esc(d.nombre.split(' ')[0])}, ${L('usa este código para activar tu beneficio de alumna en la tienda:', 'use this code to activate your student benefit in the shop:')}</p>
<p style="font-size:32px;letter-spacing:8px;font-weight:bold;margin:16px 0">${esc(d.otp)}</p>
<p style="font-size:13px;color:#4a4438">${L('Vence en 10 minutos. Si no lo pediste, ignora este correo.', 'It expires in 10 minutes. If you did not request it, ignore this email.')}</p>`)
    };
  },
  enrollment_customer(e) {
    const en = e.lang === 'en';
    const L = (es, x) => en ? x : es;
    const saldo = e.precio_cents - e.pagado_cents;
    return {
      subject: e.tipo === 'saldo'
        ? L(`Pago recibido · ${e.curso} · IL Beauty Academy`, `Payment received · ${e.curso} · IL Beauty Academy`)
        : L(`Inscripción confirmada · ${e.curso} · IL Beauty Academy`, `Enrollment confirmed · ${e.curso} · IL Beauty Academy`),
      html: layout(e.tipo === 'saldo' ? L('Recibimos tu pago', 'We received your payment') : (saldo > 0 ? L('¡Tu lugar está apartado!', 'Your spot is reserved!') : L('¡Tu inscripción está completa!', 'Your enrollment is complete!')), `
<p style="font-size:14px;line-height:1.7">${L('Hola', 'Hi')} ${esc(e.nombre.split(' ')[0])}, ${L('confirmamos tu inscripción', 'we confirmed your enrollment')} <b>${esc(e.number)}</b>.</p>
<p style="font-size:14px;line-height:1.7"><b>${esc(e.curso)}</b><br>${esc(e.grupo)} · ${esc(e.fechas)}${e.horario ? '<br>' + esc(e.horario) : ''}</p>
<p style="font-size:14px;line-height:1.7">${L('Pagado', 'Paid')}: <b>${money(e.pagado_cents)}</b> ${L('de', 'of')} ${money(e.precio_cents)}${saldo > 0 ? '<br>' + L('Saldo pendiente', 'Remaining balance') + ': <b>' + money(saldo) + '</b>' : ''}</p>
<p style="font-size:14px;line-height:1.7">${L('¿Preguntas? Escríbenos por WhatsApp al (925) 390-8288.', 'Questions? Message us on WhatsApp at (925) 390-8288.')}</p>`)
    };
  },
  enrollment_owner(e) {
    return {
      subject: (e.tipo === 'saldo' ? 'Pago de curso ' : e.tipo === 'reenvio' ? 'Inscripción (reenvío) ' : 'Nueva inscripción ') + `${e.number} · ${e.curso} · pagado ${money(e.pagado_cents)}`,
      html: layout('Nueva inscripción pagada', `<p style="font-size:14px;line-height:1.7"><b>${esc(e.number)}</b> · ${esc(e.curso)} · ${esc(e.grupo)} (${esc(e.fechas)})<br>${esc(e.nombre)} · ${esc(e.email)} · ${esc(e.telefono || '')}<br>Pagado ${money(e.pagado_cents)} de ${money(e.precio_cents)} · Saldo ${money(e.precio_cents - e.pagado_cents)}</p>`)
    };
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

module.exports = { T, sendOnce, sendDirect, configured };
