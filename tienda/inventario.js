/* =====================================================================
   INVENTARIO DE LA TIENDA IL BEAUTY — una sola lista de datos.
   Para editar:
   - precio / precioAlumna / precioAntes: números en dólares (sin sales tax).
   - disponible: true o false (false muestra "Agotado – pregúntanos").
   - mensaje (solo kits): texto exacto que se abre en WhatsApp.
   - caracteristicas / caracteristicas_en: lista opcional que se ve en «Ver características».
   - tonos (opcional): lista de tonos; la clienta elige uno y va en el mensaje de WhatsApp.
     Para marcar un tono agotado: { nombre: 'Susy', disponible: false }.
   - fotos: lista opcional de varias imágenes; se pasan hacia los lados y se abren en grande al tocarlas.
   - foto: deja '' hasta tener la imagen; luego pon la ruta, por ejemplo
     '/img/tienda/monomero-2oz.jpg' (cuadrada, mínimo 800×800).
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
    { id: 'acrilico', es: 'Acrílico', en: 'Acrylic' },
    { id: 'gel', es: 'Gel', en: 'Gel' },
    { id: 'preparacion', es: 'Preparación y acabado', en: 'Prep & finish' },
    { id: 'pinceles', es: 'Pinceles y limpieza', en: 'Brushes & cleaning' },
    { id: 'tips', es: 'Tips y limas', en: 'Tips & files' },
    { id: 'brocas', es: 'Brocas para torno', en: 'Drill bits' },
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

    /* ---------- ACRÍLICO ---------- */
    { id: 'monomero-2oz', categoria: 'acrilico', icono: 'botella', foto: '', disponible: true, precio: 8.95, precioAlumna: null,
      nombre: 'Monómero líquido 2 oz', nombre_en: 'Liquid monomer 2 oz', descripcion: '', descripcion_en: '' },
    { id: 'polvo-clear-1oz', categoria: 'acrilico', icono: 'polvo', foto: '', disponible: true, precio: 7.75, precioAlumna: null,
      nombre: 'Polvo acrílico Clear 1 oz', nombre_en: 'Clear acrylic powder 1 oz', descripcion: '', descripcion_en: '' },
    { id: 'polvo-white-1oz', categoria: 'acrilico', icono: 'polvo', foto: '', disponible: true, precio: 8.00, precioAlumna: null,
      nombre: 'Polvo acrílico White 1 oz', nombre_en: 'White acrylic powder 1 oz', descripcion: '', descripcion_en: '' },
    { id: 'polvo-cover-almond-1oz', categoria: 'acrilico', icono: 'polvo', foto: '', disponible: true, precio: 8.00, precioAlumna: null,
      nombre: 'Polvo acrílico Cover Almond 1 oz', nombre_en: 'Cover Almond acrylic powder 1 oz', descripcion: '', descripcion_en: '' },
    { id: 'polvo-cover-nude-1oz', categoria: 'acrilico', icono: 'polvo', foto: '', disponible: true, precio: 8.95, precioAlumna: null,
      nombre: 'Polvo acrílico Cover Nude 1 oz', nombre_en: 'Cover Nude acrylic powder 1 oz', descripcion: '', descripcion_en: '' },
    { id: 'acrylic-top-coat', categoria: 'acrilico', icono: 'botella', foto: '', disponible: true, precio: 7.00, precioAlumna: null,
      nombre: 'Acrylic Top Coat ½ oz', nombre_en: 'Acrylic Top Coat ½ oz', descripcion: 'Brillo para acrílico.', descripcion_en: 'High shine for acrylic.' },

    /* ---------- GEL ---------- */
    { id: 'hard-gel', categoria: 'gel', icono: 'frasco', foto: '', disponible: true, precio: 11.50, precioAlumna: null,
      nombre: 'Hard Gel ½ oz', nombre_en: 'Hard Gel ½ oz', descripcion: '', descripcion_en: '',
      tonos: [{ nombre: 'Cristy' }, { nombre: 'Blush Aura' }, { nombre: 'Esmeralda' }, { nombre: 'Susy' }, { nombre: 'Golden Sand' }, { nombre: 'Princess' }] },
    { id: 'builder-gel-plus', categoria: 'gel', icono: 'botella', foto: '', disponible: true, precio: 11.50, precioAlumna: null,
      nombre: 'Builder Gel+ Bottle Edition', nombre_en: 'Builder Gel+ Bottle Edition', descripcion: '', descripcion_en: '',
      tonos: [{ nombre: 'Classy' }, { nombre: 'Silk' }, { nombre: 'Moni' }, { nombre: 'Blush' }, { nombre: 'Bloom' }, { nombre: 'Dream' }] },
    { id: 'rubber-gel-base', categoria: 'gel', icono: 'botella', foto: '', disponible: true, precio: 11.25, precioAlumna: null,
      nombre: 'Rubber Gel Base Coat', nombre_en: 'Rubber Gel Base Coat', descripcion: '', descripcion_en: '',
      tonos: [{ nombre: 'Bare Cloud' }, { nombre: 'Silk Blossom' }, { nombre: 'Soft Peony' }, { nombre: 'Petal Bloom' }, { nombre: 'Terracota Blush' }, { nombre: 'Angela Luisa' }] },

    /* ---------- PREPARACIÓN Y ACABADO ---------- */
    { id: 'nail-prep-dehydrator', categoria: 'preparacion', icono: 'botella', disponible: true, precio: 6.25, precioAlumna: null,
      foto: '/img/tienda/productos/hybrid-dehydrator.webp',
      fotos: ['/img/tienda/productos/hybrid-dehydrator.webp', '/img/tienda/productos/hybrid-dehydrator-info-en.webp', '/img/tienda/productos/hybrid-dehydrator-info-es.webp'],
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
    { id: 'primer-sin-acido', categoria: 'preparacion', icono: 'botella', foto: '', disponible: true, precio: 6.25, precioAlumna: null,
      nombre: 'Primer sin ácido ½ oz', nombre_en: 'Acid-free primer ½ oz', descripcion: '', descripcion_en: '' },
    { id: 'wipe-finish-solution', categoria: 'preparacion', icono: 'botella', foto: '', disponible: true, precio: 10.00, precioAlumna: null,
      nombre: 'Wipe Finish Solution 4 oz', nombre_en: 'Wipe Finish Solution 4 oz', descripcion: '', descripcion_en: '' },

    /* ---------- PINCELES Y LIMPIEZA ---------- */
    { id: 'pincel-acrilico-8', categoria: 'pinceles', icono: 'pincel', foto: '', disponible: true, precio: 19.00, precioAlumna: null,
      nombre: 'Pincel acrílico #8, serie principiante', nombre_en: '#8 acrylic brush, beginner series', descripcion: '', descripcion_en: '' },
    { id: 'limpiador-pinceles', categoria: 'pinceles', icono: 'botella', foto: '', disponible: true, precio: 10.00, precioAlumna: null,
      nombre: 'Limpiador y acondicionador de pinceles 4 oz', nombre_en: 'Brush cleaner & conditioner 4 oz', descripcion: '', descripcion_en: '' },

    /* ---------- TIPS Y LIMAS ---------- */
    { id: 'tips-xxl-coffin', categoria: 'tips', icono: 'tips', foto: '', disponible: true, precio: 14.95, precioAlumna: null,
      nombre: 'Tips Smart Shape XXL C-Curve Coffin (320 pzas)', nombre_en: 'Smart Shape XXL C-Curve Coffin tips (320 pcs)', descripcion: '', descripcion_en: '' },
    { id: 'tips-xxl-square', categoria: 'tips', icono: 'tips', foto: '', disponible: true, precio: 14.95, precioAlumna: null,
      nombre: 'Tips Smart Shape XXL C-Curve Square (320 pzas)', nombre_en: 'Smart Shape XXL C-Curve Square tips (320 pcs)', descripcion: '', descripcion_en: '' },
    { id: 'lima-zebra-100', categoria: 'tips', icono: 'lima', foto: '', disponible: true, precio: 1.60, precioAlumna: null,
      nombre: 'Lima Zebra 100/100', nombre_en: 'Zebra file 100/100', descripcion: '', descripcion_en: '' },
    { id: 'lima-zebra-150', categoria: 'tips', icono: 'lima', foto: '', disponible: true, precio: 1.60, precioAlumna: null,
      nombre: 'Lima Zebra 150/180', nombre_en: 'Zebra file 150/180', descripcion: '', descripcion_en: '' },
    { id: 'xtendpro-gel', categoria: 'tips', icono: 'botella', foto: '', disponible: true, precio: 11.95, precioAlumna: null,
      nombre: 'XtendPro Gel – adhesivo para tips 0.5 oz', nombre_en: 'XtendPro Gel – nail tip adhesive 0.5 oz', descripcion: '', descripcion_en: '' },

    /* ---------- BROCAS PARA TORNO ---------- */
    { id: 'broca-precision-round', categoria: 'brocas', icono: 'broca', foto: '', disponible: true, precio: 21.95, precioAlumna: null,
      nombre: 'Broca de carburo Precision Round', nombre_en: 'Precision Round carbide drill bit', descripcion: '', descripcion_en: '' },
    { id: 'broca-precision-cuticle', categoria: 'brocas', icono: 'broca', foto: '', disponible: true, precio: 19.95, precioAlumna: null,
      nombre: 'Broca de carburo Precision Cuticle', nombre_en: 'Precision Cuticle carbide drill bit', descripcion: '', descripcion_en: '' },

    /* ---------- PARA CLIENTAS ---------- */
    { id: 'aceite-cuticula-pina', categoria: 'clientas', icono: 'gotero', foto: '', disponible: true, precio: 6.75, precioAlumna: null,
      nombre: 'Aceite de cutícula de piña 1 oz', nombre_en: 'Pineapple cuticle oil 1 oz',
      descripcion: 'Hidrata tus cutículas y mantiene tu manicura linda por más tiempo.',
      descripcion_en: 'Hydrates your cuticles and keeps your manicure looking beautiful for longer.' },
    { id: 'serum-cuticula-peach', categoria: 'clientas', icono: 'gotero', foto: '', disponible: true, precio: 9.99, precioAlumna: null,
      nombre: 'Sérum de cutícula Peach', nombre_en: 'Peach cuticle serum', descripcion: '', descripcion_en: '' },
    { id: 'serum-cuticula-aloe', categoria: 'clientas', icono: 'gotero', foto: '', disponible: true, precio: 9.99, precioAlumna: null,
      nombre: 'Sérum de cutícula con extracto de aloe vera', nombre_en: 'Aloe vera extract cuticle serum', descripcion: '', descripcion_en: '' }
  ]
};
