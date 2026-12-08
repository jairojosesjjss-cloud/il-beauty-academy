# Auditoría final · Rediseño de tienda, correos y Academia (Etapa 7)

Todo se trabajó solo en **Vercel Preview** (rama `claude/booksy-widget-nextjs-vk2o2u`) con **Stripe Sandbox**.
Nada se publicó en producción. No se cambiaron precios, datos de Neon, claves ni webhooks de Resend o Stripe.

## Pruebas automáticas (base de datos local en memoria, nunca Neon)

| Prueba | Qué cubre | Resultado |
|---|---|---|
| `tests/stage1.test.js` | carrito, precios, descuento de alumna, entrega/recogida y ZIP, inventario, Stripe Checkout, webhook firmado, pedidos duplicados | 22/22 ✔ |
| `tests/stage4.test.js` | inscripciones, apartado de $200, pago completo, saldo, reembolsos con contraseña, beneficios de alumna | 22/22 ✔ |
| `tests/stage5.test.js` | costos, SKU, galería y fotos por variante, foto correcta en el correo | 11/11 ✔ |
| `tests/academia-e2e.test.js` | flujo completo de Academia con Stripe Sandbox, cupos llenos, reembolso parcial y total | 14/14 ✔ |

Cómo correrlas: `node tests/stage5.test.js`. Las demás necesitan las variables de Stripe Sandbox (ver el encabezado de cada archivo).

## Revisión de páginas (escritorio 1280 px y iPhone 13)

Revisé `/`, `/cursos/`, las 3 páginas de curso, `/citas/`, `/tienda/` (inicio, producto y carrito) y las 2 páginas de gracias.

- Errores de JavaScript: ninguno.
- Desborde horizontal en celular: ninguno.
- Enlaces internos: 31 revisados, ninguno roto.
- Español / inglés: todas las páginas cambian de idioma. Además, el título de la tienda, del carrito y de los cursos ahora también cambia.
- Peso por página: entre 100 y 320 KB.
- SEO:
  - todas las páginas tienen título y descripción;
  - todas las imágenes tienen texto alternativo;
  - la tienda tiene un solo h1 por vista.
- Correos: 15 plantillas en español e inglés, revisadas en computadora y celular. Usan tablas y estilos en línea para Gmail, Outlook y Apple Mail.

## Pendiente de su aprobación o de una acción manual

1. **Fecha límite del saldo (necesito su confirmación).**
   - Las páginas de los cursos y la descripción en Stripe dicen «a más tardar en tu segunda clase».
   - La página de inicio decía «el primer día de clase».
   - No cambié la política: la página de inicio ahora remite a la página de cada curso y a la política que la alumna acepta.
   - Confirmen cuál es la fecha correcta y que el texto de la política en el panel (Ajustes → Academia) diga lo mismo.
2. **Grupos en Neon.**
   - Cuando un curso tiene grupos activos en Neon, su página muestra esos grupos con fechas, horario y cupos.
   - Si no tiene grupos, la página conserva el texto anterior (por ejemplo, «Inicia el 15 de febrero»).
   - Para que todo salga de Neon, Lorena debe crear los grupos de cada curso en Panel → Academia → Grupos.
3. **Fecha de práctica escrita a mano.** La frase «a más tardar el 7 de febrero» (práctica con modelo) sigue en las páginas de los cursos. Confirmen si se mantiene o se retira.
4. **Prueba en el Preview real.**
   - El Preview está protegido por el inicio de sesión de Vercel, así que no pude probarlo desde aquí.
   - Pasos sugeridos, con tarjeta de prueba 4242 4242 4242 4242:
     - hacer una compra en la tienda;
     - hacer una inscripción con apartado de $200;
     - pagar el saldo con el enlace del panel;
     - hacer un reembolso.
   - Después, revisar en Stripe (Webhooks → el endpoint de Preview) que los eventos respondan 200, y que lleguen los correos.
5. **Producción.** Sigue sin publicarse hasta que ustedes aprueben el diseño y las funciones.
6. **Archivo antiguo.** `il-beauty-academy.html` es una copia vieja de la página de inicio, sin enlaces que lleven a ella, pero se puede abrir con la URL directa. Tiene información anterior (clases «una vez por semana», saldo «el primer día»). Recomiendo eliminarlo cuando lo aprueben.
7. **SEO menor (sin cambios, para no tocar otras páginas).** `/cursos/` no tiene h1, y las páginas fuera de la tienda no tienen etiqueta canonical.
8. **Fotos y SKU.**
   - Faltan por confirmar 4 casos de fotos:
     - polvo Clear;
     - aceite de cutícula;
     - aromas del sérum;
     - Rubber Silk Blossom y Soft Peony.
   - También falta el archivo de SKU.
9. **Reseñas de Google** (`/api/reviews`): dependen de la clave de Google Places configurada en Vercel. No se prueban en local.
