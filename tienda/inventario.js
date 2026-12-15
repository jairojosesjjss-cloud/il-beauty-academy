/* =====================================================================
   INVENTARIO DE LA TIENDA IL BEAUTY — una sola lista de datos.
   Para editar:
   - precio / precioAlumna / precioAntes: números en dólares (sin sales tax).
   - disponible: true o false (false muestra "Agotado – pregúntanos").
   - mensaje (solo kits): texto exacto que se abre en WhatsApp.
   - caracteristicas / caracteristicas_en: lista opcional que se ve en «Ver características».
   - tonos (opcional): circulitos de color; la clienta toca uno y va en el mensaje de WhatsApp.
     Cada tono: { nombre, color: '#hex', desc, desc_en }. Para marcarlo agotado agrega
     disponible: false (el circulito sale tachado). Los nombres de los tonos no se traducen.
   - aromas (opcional): igual que tonos pero sin color, con nombre y nombre_en.
   - fotos: lista opcional de varias imágenes; se pasan hacia los lados y se abren en grande al tocarlas.
   - foto: foto principal (la "-1"). Deja '' si no hay foto y sale el cuadro de color.
     Las fotos oficiales de Legacy están en /tienda/fotos/ (cuadradas, 800×800, fondo blanco).
   - En geles con tonos: cada tono lleva sus propias fotos (fotos: [...]); al tocar el tono
     cambia la foto. fotosExtra se agrega al final de las fotos de cualquier tono (la infografía)
     y tonoFoto es el tono que se ve antes de elegir uno.
   - activo: false archiva el producto: no sale en la tienda ni se puede pedir, pero se conservan
     sus fotos y datos para reactivarlo (cámbialo a true o borra la línea).
   - sku: código del fabricante (opcional, no se muestra).
   - mostrarKits: false oculta la sección de kits (y su banner). Ponlo en true para volver a mostrarla.
   - Para ocultar el banner de temporada: temporada.mostrar = false
     (también se oculta solo después de la fecha "hasta").
   ===================================================================== */
window.IL_TIENDA = {
  whatsapp: '19253908288',
  sms: '+19253908288',
  mostrarKits: false,
  temporada: { mostrar: true, hasta: '2026-12-25', kit: 'kit-acrilico-basico' },

  categorias: [
    { id: 'kits', es: 'Kits', en: 'Kits' },
    { id: 'geles', es: 'Geles', en: 'Gels' },
    { id: 'acrilico', es: 'Acrílico', en: 'Acrylic' },
    { id: 'preparacion', es: 'Preparación y acabado', en: 'Prep & finish' },
    { id: 'pinceles', es: 'Pinceles y limpieza', en: 'Brushes & cleaning' },
    { id: 'herramientas', es: 'Herramientas de manicura', en: 'Manicure tools' },
    { id: 'tips', es: 'Tips y limas', en: 'Tips & files' },
    { id: 'fresas', es: 'Fresas', en: 'Drill bits' },
    { id: 'torno', es: 'Accesorios para torno', en: 'E-file accessories' },
    { id: 'clientas', es: 'Para clientas: cuidado en casa', en: 'For clients: at-home care' }
  ],

  productos: [
    /* ---------- KITS ---------- */
    {
      id: 'kit-acrilico-basico', categoria: 'kits', icono: 'kit', foto: '', disponible: true,
      mensaje: "Hola Lorena 👋 Quiero el Kit Acrílico Básico. ¿Soy alumna IL Beauty? (Sí/No): ",
      mensaje_en: "Hi Lorena 👋 I'd like the Basic Acrylic Kit. Am I an IL Beauty student? (Yes/No): ",
      nombre: 'Kit Acrílico Básico', nombre_en: 'Basic Acrylic Kit',
      precioAntes: 78.35, precio: 70, precioAlumna: 65,
      etiqueta: 'Ideal para el curso de Acrílico Básico', etiqueta_en: 'Perfect for the Basic Acrylic course',
      descripcion: 'Incluye: Monómero 2 oz, polvo acrílico Clear 1 oz, White 1 oz y Cover Nude 1 oz, pincel acrílico #8, Hybrid Dehydrator, primer sin ácido, limpiador de pinceles, 2 limas Zebra y bolsa Legacy Nails Education.',
      descripcion_en: 'Includes: 2 oz monomer, 1 oz Clear, White and Cover Nude acrylic powders, #8 acrylic brush, Hybrid Dehydrator, acid-free primer, brush cleaner, 2 Zebra files and a Legacy Nails Education bag.'
    },
    {
      id: 'kit-reposicion-acrilico', categoria: 'kits', icono: 'kit', foto: '', disponible: true,
      mensaje: "Hola Lorena 👋 Quiero el Kit Reposición Acrílico. Color del Cover (Nude o Almond): . ¿Soy alumna IL Beauty? (Sí/No): ",
      mensaje_en: "Hi Lorena 👋 I'd like the Acrylic Refill Kit. Cover color (Nude or Almond): . Am I an IL Beauty student? (Yes/No): ",
      nombre: 'Kit Reposición Acrílico', nombre_en: 'Acrylic Refill Kit',
      precioAntes: 28.85, precio: 27, precioAlumna: 25,
      descripcion: 'Incluye: Monómero 2 oz + polvo Clear 1 oz + polvo Cover (Nude o Almond, a elegir) + 2 limas Zebra.',
      descripcion_en: 'Includes: 2 oz monomer + 1 oz Clear powder + Cover powder (Nude or Almond, your choice) + 2 Zebra files.'
    },
    {
      id: 'kit-tips', categoria: 'kits', icono: 'kit', foto: '', disponible: true,
      mensaje: "Hola Lorena 👋 Quiero el Kit Tips. Forma (Coffin o Square): . ¿Soy alumna IL Beauty? (Sí/No): ",
      mensaje_en: "Hi Lorena 👋 I'd like the Tips Kit. Shape (Coffin or Square): . Am I an IL Beauty student? (Yes/No): ",
      nombre: 'Kit Tips', nombre_en: 'Tips Kit',
      precioAntes: 25.15, precio: 24, precioAlumna: 22,
      descripcion: 'Incluye: Tips Smart Shape XXL (Coffin o Square, 320 pzas) + Acrylic Top Coat + 2 limas Zebra.',
      descripcion_en: 'Includes: Smart Shape XXL tips (Coffin or Square, 320 pcs) + Acrylic Top Coat + 2 Zebra files.'
    },
    {
      id: 'kit-preparacion', categoria: 'kits', icono: 'kit', foto: '', disponible: true,
      mensaje: "Hola Lorena 👋 Quiero el Kit Preparación. ¿Soy alumna IL Beauty? (Sí/No): ",
      mensaje_en: "Hi Lorena 👋 I'd like the Prep Kit. Am I an IL Beauty student? (Yes/No): ",
      nombre: 'Kit Preparación', nombre_en: 'Prep Kit',
      precioAntes: 12.50, precio: 12, precioAlumna: 11,
      descripcion: 'Incluye: Hybrid Dehydrator + primer sin ácido.',
      descripcion_en: 'Includes: Hybrid Dehydrator + acid-free primer.'
    },

    /* ---------- GELES ---------- */
    { id: 'hard-gel', activo: false, /* archivado 15-dic-2026: no está en el inventario físico */ categoria: 'geles', icono: 'frasco', foto: '/tienda/fotos/geles/hard-gel-cristy-1.webp', fotos: ['/tienda/fotos/geles/hard-gel-cristy-1.webp', '/tienda/fotos/geles/hard-gel-cristy-2.webp', '/tienda/fotos/geles/hard-gel-info.webp'], fotosExtra: ['/tienda/fotos/geles/hard-gel-info.webp'], tonoFoto: 'Cristy', disponible: true, precio: 11.50, precioAlumna: null,
      nombre: 'Hard Gel ½ oz', nombre_en: 'Hard Gel ½ oz',
      descripcion: 'Gel duro para extensiones y refuerzo de uña natural.',
      descripcion_en: 'Hard gel for extensions and natural nail reinforcement.',
      tonos: [
        { nombre: 'Cristy', color: '#EDEFF2', desc: 'transparente con glitter plateado', desc_en: 'clear with silver glitter', fotos: ['/tienda/fotos/geles/hard-gel-cristy-1.webp', '/tienda/fotos/geles/hard-gel-cristy-2.webp'] },
        { nombre: 'Blush Aura', color: '#F5B5C8', desc: 'rosa bebé', desc_en: 'baby pink', fotos: ['/tienda/fotos/geles/hard-gel-blush-aura-1.webp', '/tienda/fotos/geles/hard-gel-blush-aura-2.webp'] },
        { nombre: 'Esmeralda', color: '#E9A9B8', desc: 'rosa con brillo', desc_en: 'pink with shimmer', fotos: ['/tienda/fotos/geles/hard-gel-esmeralda-1.webp', '/tienda/fotos/geles/hard-gel-esmeralda-2.webp'] },
        { nombre: 'Susy', color: '#FF9F6E', desc: 'coral melón', desc_en: 'melon coral', fotos: ['/tienda/fotos/geles/hard-gel-susy-1.webp', '/tienda/fotos/geles/hard-gel-susy-2.webp'] },
        { nombre: 'Golden Sand', color: '#C9A27E', desc: 'nude dorado con glitter', desc_en: 'golden nude with glitter', fotos: ['/tienda/fotos/geles/hard-gel-golden-sand-1.webp', '/tienda/fotos/geles/hard-gel-golden-sand-2.webp'] },
        { nombre: 'Princess', color: '#D9B8DC', desc: 'lila rosado con brillo', desc_en: 'pinkish lilac with shimmer', fotos: ['/tienda/fotos/geles/hard-gel-princess-1.webp', '/tienda/fotos/geles/hard-gel-princess-2.webp'] }
      ] },
    { id: 'builder-gel-plus', activo: false, /* archivado 15-dic-2026: no está en el inventario físico */ categoria: 'geles', icono: 'botella', foto: '/tienda/fotos/geles/builder-gel-classy-1.webp', fotos: ['/tienda/fotos/geles/builder-gel-classy-1.webp', '/tienda/fotos/geles/builder-gel-classy-2.webp', '/tienda/fotos/geles/builder-gel-info.webp'], fotosExtra: ['/tienda/fotos/geles/builder-gel-info.webp'], tonoFoto: 'Classy', disponible: true, precio: 11.50, precioAlumna: null,
      nombre: 'Builder Gel+ Bottle Edition', nombre_en: 'Builder Gel+ Bottle Edition',
      descripcion: 'Builder gel en frasco con pincel: construye, nivela y fortalece.',
      descripcion_en: 'Brush-on builder gel in a bottle: builds, levels and strengthens.',
      tonos: [
        { nombre: 'Classy', color: '#F6C9C4', desc: 'rosa nude pálido', desc_en: 'pale nude pink', fotos: ['/tienda/fotos/geles/builder-gel-classy-1.webp', '/tienda/fotos/geles/builder-gel-classy-2.webp'] },
        { nombre: 'Silk', color: '#D8735E', desc: 'terracota', desc_en: 'terracotta', fotos: ['/tienda/fotos/geles/builder-gel-silk-1.webp', '/tienda/fotos/geles/builder-gel-silk-2.webp'] },
        { nombre: 'Moni', color: '#E2705F', desc: 'coral salmón', desc_en: 'salmon coral', fotos: ['/tienda/fotos/geles/builder-gel-moni-1.webp', '/tienda/fotos/geles/builder-gel-moni-2.webp'] },
        { nombre: 'Blush', color: '#E8737E', desc: 'rosa coral', desc_en: 'coral pink', fotos: ['/tienda/fotos/geles/builder-gel-blush-1.webp', '/tienda/fotos/geles/builder-gel-blush-2.webp'] },
        { nombre: 'Bloom', color: '#D9666F', desc: 'rosa frambuesa', desc_en: 'raspberry pink', fotos: ['/tienda/fotos/geles/builder-gel-bloom-1.webp', '/tienda/fotos/geles/builder-gel-bloom-2.webp'] },
        { nombre: 'Dream', color: '#B87397', desc: 'malva', desc_en: 'mauve', fotos: ['/tienda/fotos/geles/builder-gel-dream-1.webp', '/tienda/fotos/geles/builder-gel-dream-2.webp'] }
      ] },
    { id: 'rubber-base', activo: false, /* archivado 15-dic-2026: no está en el inventario físico */ categoria: 'geles', icono: 'botella', foto: '/tienda/fotos/geles/rubber-base-bare-cloud-1.webp', fotos: ['/tienda/fotos/geles/rubber-base-bare-cloud-1.webp', '/tienda/fotos/geles/rubber-base-bare-cloud-2.webp', '/tienda/fotos/geles/rubber-base-info.webp'], fotosExtra: ['/tienda/fotos/geles/rubber-base-info.webp'], tonoFoto: 'Bare Cloud', disponible: true, precio: 11.25, precioAlumna: null,
      nombre: 'Rubber Base ½ oz', nombre_en: 'Rubber Base ½ oz',
      descripcion: 'Base y gel nivelador en uno, ideal para manicura rusa.',
      descripcion_en: 'Base and leveling gel in one, ideal for Russian manicure.',
      tonos: [
        { nombre: 'Bare Cloud', color: '#D8A48E', desc: 'nude durazno', desc_en: 'peach nude', fotos: ['/tienda/fotos/geles/rubber-base-bare-cloud-1.webp', '/tienda/fotos/geles/rubber-base-bare-cloud-2.webp'] },
        { nombre: 'Silk Blossom', color: '#C9A08F', desc: 'nude beige rosado', desc_en: 'rosy beige nude', fotos: ['/tienda/fotos/geles/rubber-base-silk-blossom-1.webp', '/tienda/fotos/geles/rubber-base-silk-blossom-2.webp'] },
        { nombre: 'Soft Peony', color: '#CF8F9F', desc: 'rosa viejo claro', desc_en: 'light dusty rose', fotos: ['/tienda/fotos/geles/rubber-base-soft-peony-1.webp', '/tienda/fotos/geles/rubber-base-soft-peony-2.webp'] },
        { nombre: 'Petal Bloom', color: '#C9707F', desc: 'rosa antiguo', desc_en: 'antique rose', fotos: ['/tienda/fotos/geles/rubber-base-petal-bloom-1.webp', '/tienda/fotos/geles/rubber-base-petal-bloom-2.webp'] },
        { nombre: 'Terracota Blush', color: '#7A4545', desc: 'marrón vino', desc_en: 'wine brown', fotos: ['/tienda/fotos/geles/rubber-base-terracota-blush-1.webp', '/tienda/fotos/geles/rubber-base-terracota-blush-2.webp'] },
        { nombre: 'Angela Luisa', color: '#8E5E55', desc: 'café mocha', desc_en: 'mocha brown', fotos: ['/tienda/fotos/geles/rubber-base-angela-luisa-1.webp', '/tienda/fotos/geles/rubber-base-angela-luisa-2.webp'] }
      ] },
    { id: 'xtendpro-gel', activo: false, /* archivado 15-dic-2026: no está en el inventario físico */ categoria: 'geles', icono: 'botella', foto: '/tienda/fotos/geles/xtendpro-pegamento-tips-1.webp', fotos: ['/tienda/fotos/geles/xtendpro-pegamento-tips-1.webp', '/tienda/fotos/geles/xtendpro-pegamento-tips-2.webp', '/tienda/fotos/geles/xtendpro-pegamento-tips-3.webp'], disponible: true, precio: 11.95, precioAlumna: null,
      nombre: 'XtendPro Gel – pegamento para tips ½ oz', nombre_en: 'XtendPro Gel – tip glue ½ oz',
      descripcion: 'Adhesivo en gel extra fuerte para tips de soft gel, sin ardor.',
      descripcion_en: 'Extra-strong gel adhesive for soft gel tips, with no burning.' },

    /* ---------- ACRÍLICO ---------- */
    { id: 'monomero-2oz', categoria: 'acrilico', icono: 'botella', foto: '/tienda/fotos/acrilico/monomero-1.webp', fotos: ['/tienda/fotos/acrilico/monomero-1.webp', '/tienda/fotos/acrilico/monomero-2.webp', '/tienda/fotos/acrilico/monomero-3.webp'], disponible: true, precio: 8.95, precioAlumna: null,
      nombre: 'Monómero líquido 2 oz', nombre_en: 'Liquid monomer 2 oz', descripcion: '', descripcion_en: '' },
    { id: 'polvo-clear-1oz', sku: 'LNC-01', categoria: 'acrilico', icono: 'polvo', foto: '/tienda/fotos/acrilico/polvo-clear-1.webp', fotos: ['/tienda/fotos/acrilico/polvo-clear-1.webp', '/tienda/fotos/acrilico/polvo-clear-2.webp', '/tienda/fotos/acrilico/polvo-clear-3.webp'], disponible: true, precio: 7.75, precioAlumna: null,
      nombre: 'Polvo acrílico Clear 1 oz', nombre_en: 'Clear acrylic powder 1 oz', descripcion: '', descripcion_en: '' },
    { id: 'polvo-white-1oz', sku: 'LNW-01', categoria: 'acrilico', icono: 'polvo', foto: '/tienda/fotos/acrilico/polvo-white-1.webp', fotos: ['/tienda/fotos/acrilico/polvo-white-1.webp', '/tienda/fotos/acrilico/polvo-white-2.webp', '/tienda/fotos/acrilico/polvo-white-3.webp'], disponible: true, precio: 8.00, precioAlumna: null,
      nombre: 'Polvo acrílico White 1 oz', nombre_en: 'White acrylic powder 1 oz', descripcion: '', descripcion_en: '' },
    { id: 'polvo-cover-almond-1oz', sku: 'LNCA-01', categoria: 'acrilico', icono: 'polvo', foto: '/tienda/fotos/acrilico/polvo-cover-almond-1.webp', fotos: ['/tienda/fotos/acrilico/polvo-cover-almond-1.webp', '/tienda/fotos/acrilico/polvo-cover-almond-2.webp'], disponible: true, precio: 8.00, precioAlumna: null,
      nombre: 'Polvo acrílico Cover Almond 1 oz', nombre_en: 'Cover Almond acrylic powder 1 oz', descripcion: '', descripcion_en: '' },
    { id: 'polvo-cover-nude-1oz', sku: 'LNCN-01', categoria: 'acrilico', icono: 'polvo', foto: '/tienda/fotos/acrilico/polvo-cover-nude-1.webp', fotos: ['/tienda/fotos/acrilico/polvo-cover-nude-1.webp', '/tienda/fotos/acrilico/polvo-cover-nude-2.webp', '/tienda/fotos/acrilico/polvo-cover-nude-3.webp'], disponible: true, precio: 8.95, precioAlumna: null,
      nombre: 'Polvo acrílico Cover Nude 1 oz', nombre_en: 'Cover Nude acrylic powder 1 oz', descripcion: '', descripcion_en: '' },
    { id: 'acrylic-top-coat', activo: false, /* archivado 15-dic-2026: no está en el inventario físico */ categoria: 'acrilico', icono: 'botella', foto: '/tienda/fotos/acrilico/acrylic-top-coat-1.webp', fotos: ['/tienda/fotos/acrilico/acrylic-top-coat-1.webp', '/tienda/fotos/acrilico/acrylic-top-coat-2.webp', '/tienda/fotos/acrilico/acrylic-top-coat-3.webp'], disponible: true, precio: 7.00, precioAlumna: null,
      nombre: 'Acrylic Top Coat ½ oz', nombre_en: 'Acrylic Top Coat ½ oz', descripcion: 'Brillo para acrílico.', descripcion_en: 'High shine for acrylic.' },

    /* ---------- PREPARACIÓN Y ACABADO ---------- */
    { id: 'nail-prep-dehydrator', categoria: 'preparacion', icono: 'botella', disponible: true, precio: 6.25, precioAlumna: null,
      foto: '/tienda/fotos/acrilico/dehydrator-1.webp',
      fotos: ['/tienda/fotos/acrilico/dehydrator-1.webp', '/tienda/fotos/acrilico/dehydrator-2.webp', '/tienda/fotos/acrilico/dehydrator-3.webp'],
      nombre: 'Hybrid Dehydrator ½ oz', nombre_en: 'Hybrid Dehydrator ½ oz',
      descripcion: 'Deshidratador de uñas Legacy Nails (Nail Prep), 0.5 fl oz (15 ml).', descripcion_en: 'Legacy Nails nail prep dehydrator, 0.5 fl oz (15 ml).',
      caracteristicas: [
        'Deshidrata la uña natural: elimina aceites y humedad para que el producto se adhiera mejor.',
        'Ayuda a la adhesión del acrílico o gel hasta por 4 semanas, sin levantamientos.',
        'Fórmula libre de ácido, suave con la uña natural.',
        'Evaporación rápida, sin dejar residuos pegajosos ni grasosos.',
        'Compatible con todos los sistemas de acrílico y gel.'
      ],
      caracteristicas_en: [
        'Dehydrates the natural nail: removes oils and moisture for better product adhesion.',
        'Helps acrylic or gel adhesion for up to 4 weeks, without lifting.',
        'Acid-free formula, gentle on the natural nail.',
        'Fast-evaporating, with no sticky or oily residue.',
        'Compatible with all acrylic and gel systems.'
      ] },
    { id: 'primer-sin-acido', categoria: 'preparacion', icono: 'botella', foto: '/tienda/fotos/acrilico/primer-sin-acido-1.webp', fotos: ['/tienda/fotos/acrilico/primer-sin-acido-1.webp', '/tienda/fotos/acrilico/primer-sin-acido-2.webp', '/tienda/fotos/acrilico/primer-sin-acido-3.webp'], disponible: true, precio: 6.25, precioAlumna: null,
      nombre: 'Primer sin ácido ½ oz', nombre_en: 'Acid-free primer ½ oz', descripcion: '', descripcion_en: '' },
    { id: 'wipe-finish-solution', categoria: 'preparacion', icono: 'botella', foto: '/tienda/fotos/acrilico/wipe-finish-1.webp', fotos: ['/tienda/fotos/acrilico/wipe-finish-1.webp', '/tienda/fotos/acrilico/wipe-finish-2.webp', '/tienda/fotos/acrilico/wipe-finish-3.webp'], disponible: true, precio: 10.00, precioAlumna: null,
      nombre: 'Wipe Finish Solution 4 oz', nombre_en: 'Wipe Finish Solution 4 oz', descripcion: '', descripcion_en: '' },

    { id: 'brilliant-finish-gel', categoria: 'preparacion', icono: 'botella', foto: '/tienda/fotos-legacy-2026/brilliant-finish-gel.webp', disponible: true, precio: 12.00, precioAlumna: null,
      nombre: 'Brilliant Finish Gel ½ oz', nombre_en: 'Brilliant Finish Gel ½ oz',
      descripcion: 'Gel de acabado ultra brillante, 15 ml.', descripcion_en: 'Ultra-shine finish gel, 15 ml.' },

    /* ---------- PINCELES Y LIMPIEZA ---------- */
    { id: 'pincel-acrilico-8', categoria: 'pinceles', icono: 'pincel', foto: '/tienda/fotos/acrilico/pincel-acrilico-8-1.webp', fotos: ['/tienda/fotos/acrilico/pincel-acrilico-8-1.webp', '/tienda/fotos/acrilico/pincel-acrilico-8-2.webp', '/tienda/fotos/acrilico/pincel-acrilico-8-3.webp'], disponible: true, precio: 19.00, precioAlumna: null,
      nombre: 'Pincel acrílico #8, serie principiante', nombre_en: '#8 acrylic brush, beginner series', descripcion: '', descripcion_en: '' },
    { id: 'limpiador-pinceles', categoria: 'pinceles', icono: 'botella', foto: '/tienda/fotos/acrilico/limpiador-pinceles-1.webp', fotos: ['/tienda/fotos/acrilico/limpiador-pinceles-1.webp', '/tienda/fotos/acrilico/limpiador-pinceles-2.webp', '/tienda/fotos/acrilico/limpiador-pinceles-3.webp'], disponible: true, precio: 10.00, precioAlumna: null,
      nombre: 'Limpiador y acondicionador de pinceles 4 oz', nombre_en: 'Brush cleaner & conditioner 4 oz', descripcion: '', descripcion_en: '' },

    { id: 'pinceles-liner-set-5', categoria: 'pinceles', icono: 'pincel', foto: '', disponible: true, precio: 9.99, precioAlumna: null,
      nombre: 'Set de pinceles liner – 5 piezas', nombre_en: 'Nail liner brush set – 5 pieces',
      descripcion: 'Paquete de 5 pinceles metálicos para decoración y líneas finas.', descripcion_en: 'Pack of 5 metal brushes for nail art and fine lines.' },
    { id: 'pincel-metalico', categoria: 'pinceles', icono: 'pincel', foto: '', disponible: true, precio: 8.99, precioAlumna: null,
      nombre: 'Pincel metálico individual', nombre_en: 'Individual metal nail brush',
      descripcion: 'Pincel metálico individual con tapa protectora.', descripcion_en: 'Individual metal brush with protective cap.' },

    /* ---------- HERRAMIENTAS DE MANICURA ---------- */
    { id: 'pinza-ys', categoria: 'herramientas', icono: 'herramienta', foto: '', disponible: true, precio: 16.50, precioAlumna: null,
      nombre: 'Pinza profesional YS Products', nombre_en: 'YS Products professional tweezer',
      descripcion: 'Pinza profesional de la marca YS Products.', descripcion_en: 'Professional tweezer by YS Products.' },
    { id: 'rounded-pusher-ys', categoria: 'herramientas', icono: 'herramienta', foto: '/tienda/fotos/herramientas/rounded-pusher-ys-1.webp', disponible: true, precio: 18.99, precioAlumna: null,
      nombre: 'Rounded Pusher YS Products', nombre_en: 'YS Products Rounded Pusher',
      descripcion: 'Empujador de cutículas de doble extremo.', descripcion_en: 'Double-ended cuticle pusher.' },

    /* ---------- TIPS Y LIMAS ---------- */
    { id: 'tips-xxl-coffin', categoria: 'tips', icono: 'tips', foto: '/tienda/fotos/acrilico/tips-xxl-1.webp', disponible: true, precio: 14.95, precioAlumna: null,
      nombre: 'Tips Smart Shape XXL C-Curve Coffin (320 pzas)', nombre_en: 'Smart Shape XXL C-Curve Coffin tips (320 pcs)', descripcion: '', descripcion_en: '' },
    { id: 'tips-xxl-square', categoria: 'tips', icono: 'tips', foto: '/tienda/fotos/acrilico/tips-xxl-1.webp', disponible: true, precio: 14.95, precioAlumna: null,
      nombre: 'Tips Smart Shape XXL C-Curve Square (320 pzas)', nombre_en: 'Smart Shape XXL C-Curve Square tips (320 pcs)', descripcion: '', descripcion_en: '' },
    { id: 'lima-zebra-100', categoria: 'tips', icono: 'lima', foto: '/tienda/fotos/acrilico/lima-zebra-100-100-1.webp', fotos: ['/tienda/fotos/acrilico/lima-zebra-100-100-1.webp', '/tienda/fotos/acrilico/lima-zebra-100-100-2.webp', '/tienda/fotos/acrilico/lima-zebra-100-100-3.webp'], disponible: true, precio: 1.60, precioAlumna: null,
      nombre: 'Lima Zebra 100/100', nombre_en: 'Zebra file 100/100', descripcion: '', descripcion_en: '' },
    { id: 'lima-zebra-150', categoria: 'tips', icono: 'lima', foto: '/tienda/fotos/acrilico/lima-zebra-150-180-1.webp', fotos: ['/tienda/fotos/acrilico/lima-zebra-150-180-1.webp', '/tienda/fotos/acrilico/lima-zebra-150-180-2.webp', '/tienda/fotos/acrilico/lima-zebra-150-180-3.webp'], disponible: true, precio: 1.60, precioAlumna: null,
      nombre: 'Lima Zebra 150/180', nombre_en: 'Zebra file 150/180', descripcion: '', descripcion_en: '' },
    { id: 'ultra-short-soft-gel-tips', categoria: 'tips', icono: 'tips', foto: '', disponible: true, precio: 8.99, precioAlumna: null,
      nombre: 'Tips de soft gel ultracortos Clear', nombre_en: 'Ultra short soft gel tips – Clear',
      descripcion: 'Caja de 600 tips transparentes ultracortos en 12 tallas.', descripcion_en: 'Box of 600 clear ultra-short tips in 12 sizes.' },
    { id: 'mini-buffer-rosa', categoria: 'tips', icono: 'lima', foto: '', disponible: true, precio: 6.99, precioAlumna: null,
      nombre: 'Mini pulidores rosados (paquete)', nombre_en: 'Mini pink nail buffers (pack)',
      descripcion: 'Paquete de mini pulidores rosados, aprox. 20 piezas.', descripcion_en: 'Pack of mini pink buffers, approx. 20 pieces.' },

    /* ---------- FRESAS ---------- */
    { id: 'fresa-precision-round', activo: false, /* archivado 15-dic-2026: no está en el inventario físico */ categoria: 'fresas', icono: 'broca', foto: '/tienda/fotos/fresas/fresa-precision-round-1.webp', fotos: ['/tienda/fotos/fresas/fresa-precision-round-1.webp', '/tienda/fotos/fresas/fresa-precision-round-2.webp', '/tienda/fotos/fresas/fresa-precision-round-3.webp'], disponible: true, precio: 21.95, precioAlumna: null,
      nombre: 'Fresa Precision Round (carburo)', nombre_en: 'Precision Round bit (carbide)',
      descripcion: 'Fresa redonda para limpieza y preparación.', descripcion_en: 'Round bit for cleaning and prep.' },
    { id: 'fresa-precision-cuticle', activo: false, /* archivado 15-dic-2026: no está en el inventario físico */ categoria: 'fresas', icono: 'broca', foto: '/tienda/fotos/fresas/fresa-precision-cuticle-1.webp', fotos: ['/tienda/fotos/fresas/fresa-precision-cuticle-1.webp', '/tienda/fotos/fresas/fresa-precision-cuticle-2.webp', '/tienda/fotos/fresas/fresa-precision-cuticle-3.webp'], disponible: true, precio: 19.95, precioAlumna: null,
      nombre: 'Fresa Precision Cuticle (carburo)', nombre_en: 'Precision Cuticle bit (carbide)',
      descripcion: 'Fresa para cutícula, ideal para manicura rusa.', descripcion_en: 'Cuticle bit, ideal for Russian manicure.' },

    /* ---------- ACCESORIOS PARA TORNO ---------- */
    { id: 'sanding-bands-240', categoria: 'torno', icono: 'broca', foto: '', disponible: true, precio: 7.99, precioAlumna: null,
      nombre: 'Mini bandas de lija 240 – 3 mm', nombre_en: 'Mini sanding bands 240 grit – 3 mm',
      descripcion: 'Caja de 100 bandas de lija para torno, grano 240, 3 mm.', descripcion_en: 'Box of 100 e-file sanding bands, 240 grit, 3 mm.' },


    /* ---------- PARA CLIENTAS ---------- */
    { id: 'aceite-cuticula-pina', categoria: 'clientas', icono: 'gotero', foto: '/tienda/fotos-legacy-2026/cuticle-oil-pineapple.webp', disponible: true, precio: 6.75, precioAlumna: null,
      nombre: 'Aceite de cutícula de piña 35 ml', nombre_en: 'Pineapple cuticle oil 35 ml',
      descripcion: 'Hidrata tus cutículas y mantiene tu manicura linda por más tiempo.',
      descripcion_en: 'Hydrates your cuticles and keeps your manicure looking beautiful for longer.' },
    { id: 'cuticle-serum', activo: false, /* archivado 15-dic-2026: no está en el inventario físico */ categoria: 'clientas', icono: 'gotero', foto: '/tienda/fotos/clientas/cuticle-serum-1.webp', fotos: ['/tienda/fotos/clientas/cuticle-serum-1.webp', '/tienda/fotos/clientas/cuticle-serum-2.webp', '/tienda/fotos/clientas/cuticle-serum-3.webp'], disponible: true, precio: 9.99, precioAlumna: null,
      nombre: 'Cuticle Serum', nombre_en: 'Cuticle Serum',
      descripcion: 'Sérum de rápida absorción que hidrata y repara las cutículas.',
      descripcion_en: 'Fast-absorbing serum that hydrates and repairs cuticles.',
      aromas: [{ nombre: 'Durazno', nombre_en: 'Peach' }, { nombre: 'Aloe Vera', nombre_en: 'Aloe Vera' }] }
  ]
};
