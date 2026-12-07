/* =====================================================================
   TIENDA IL BEAUTY — LISTA DE PRODUCTOS
   Aquí se cambian precios, fotos, variantes, disponibilidad y la entrega local.
   La página /tienda/ se dibuja sola a partir de esta lista.

   Campos de cada producto:
     id         : código único, sin espacios ni acentos (no lo cambies una vez publicado)
     categoria  : "geles" | "acrilico" | "herramientas" | "kits" | "cuidado" | "equipos" | "regalos"
     nombre / name_en : nombre en español / inglés
     desc / desc_en   : descripción de 1 línea
     precio     : precio normal en dólares (número)
     alumna     : precio especial para alumnas (solo kits; se confirma por WhatsApp)
     curso / curso_en : curso del kit (para el mensaje de WhatsApp)
     variantes  : lista de opciones, p. ej. ["Clear","Nude","Rose"] (o no se pone)
     encargo    : true si es por encargo
     foto       : ruta de la foto cuadrada, p. ej. "/img/tienda/builder-gel.webp" ("" = sin foto)
     disponible : true / false  (false muestra "Agotado – pregúntanos")
   ===================================================================== */
(function (root) {
var TIENDA = {

  // Colección de Navidad: cambia a false después de la temporada para ocultarla
  MOSTRAR_NAVIDAD: true,

  // Pago en línea con tarjeta (Stripe). false = solo pedido por WhatsApp
  PAGO_EN_LINEA: true,
  // Código de impuesto de Stripe Tax para los productos físicos (General - Tangible Goods).
  // Confírmalo con tu contador: https://docs.stripe.com/tax/tax-codes
  TAX_CODE: "txcd_99999999",

  // Entrega local
  ENTREGA: {
    minimo: 50,
    zonas: "Antioch, Pittsburg, Bay Point, Oakley, Brentwood, Clayton y Concord",
    zonas_en: "Antioch, Pittsburg, Bay Point, Oakley, Brentwood, Clayton and Concord",
    zips: ["94509", "94531", "94565", "94561", "94513", "94517", "94518", "94519", "94520", "94521"]
  },

  // Categorías (foto = imagen cuadrada de la categoría; "" = solo ícono)
  CATEGORIAS: [
    {id:"geles", nombre:"Geles y bases", name_en:"Gels & bases", icono:"bottle", foto:""},
    {id:"acrilico", nombre:"Sistema acrílico", name_en:"Acrylic system", icono:"jar", foto:""},
    {id:"herramientas", nombre:"Herramientas", name_en:"Tools", icono:"tools", foto:""},
    {id:"kits", nombre:"Kits profesionales", name_en:"Professional kits", icono:"box", foto:""},
    {id:"cuidado", nombre:"Cuidado personal", name_en:"Personal care", icono:"drop", foto:""},
    {id:"equipos", nombre:"Equipos", name_en:"Equipment", icono:"device", foto:""},
    {id:"regalos", nombre:"Sets de regalo", name_en:"Gift sets", icono:"gift", foto:""}
  ],

  PRODUCTOS: [
    // ---- Sets de regalo (colección de Navidad) ----
    {id:"set-mini-spa", categoria:"regalos", nombre:"Set Mini Spa", name_en:"Mini Spa Set", desc:"Cuticle Serum + Hydrating Cream", desc_en:"Cuticle Serum + Hydrating Cream", precio:25, foto:"", disponible:true},
    {id:"set-unas-fuertes", categoria:"regalos", nombre:"Set Uñas Fuertes", name_en:"Strong Nails Set", desc:"FORTIGROW + Cuticle Serum + Mineral Sea Salt Soak", desc_en:"FORTIGROW + Cuticle Serum + Mineral Sea Salt Soak", precio:30, foto:"", disponible:true},
    {id:"set-navidad-deluxe", categoria:"regalos", nombre:"Set Navidad Deluxe", name_en:"Christmas Deluxe Set", desc:"Hydrating Cream + Exfoliating Sugar Scrub + Aceite de cutícula", desc_en:"Hydrating Cream + Exfoliating Sugar Scrub + Cuticle Oil", precio:35, foto:"", disponible:true},

    // ---- Kits profesionales (precio normal + precio alumna) ----
    {id:"kit-manicura-rusa", categoria:"kits", nombre:"Kit Reposición Manicura Rusa", name_en:"Russian Manicure Restock Kit", desc:"Smart Builder Gel + Rubber Base + Brilliant Finish Gel + set de 6 fresas de manicura rusa + 2 limas", desc_en:"Smart Builder Gel + Rubber Base + Brilliant Finish Gel + 6-piece Russian manicure bit set + 2 files", precio:71.45, alumna:60, curso:"Manicura Rusa", curso_en:"Russian Manicure", foto:"", disponible:true},
    {id:"kit-acrilico", categoria:"kits", nombre:"Kit Reposición Acrílico", name_en:"Acrylic Restock Kit", desc:"Monómero 4 oz + polvo acrílico Clear 2 oz + 2 limas", desc_en:"4 oz Monomer + 2 oz Clear acrylic powder + 2 files", precio:28.74, alumna:24, curso:"Acrílico", curso_en:"Acrylic", foto:"", disponible:true},
    {id:"kit-herramientas", categoria:"kits", nombre:"Kit Herramientas", name_en:"Tool Kit", desc:"Alicate + empujador de cutícula", desc_en:"Nipper + cuticle pusher", precio:18, alumna:15, curso:"IL Beauty Academy", curso_en:"IL Beauty Academy", foto:"", disponible:true},

    // ---- Geles y bases ----
    {id:"smart-builder-gel", categoria:"geles", nombre:"Smart Builder Gel 1 oz", name_en:"Smart Builder Gel 1 oz", desc:"Gel de construcción para nivelar y dar estructura", desc_en:"Builder gel for leveling and structure", precio:15.00, variantes:["Clear","Nude","Light Blush"], foto:"", disponible:true},
    {id:"rubber-base", categoria:"geles", nombre:"Rubber Gel Base Coat 0.5 oz", name_en:"Rubber Gel Base Coat 0.5 oz", desc:"Base flexible y niveladora", desc_en:"Flexible, self-leveling base", precio:11.25, variantes:["Clear","Nude","Rose"], foto:"", disponible:true},
    {id:"brilliant-finish", categoria:"geles", nombre:"Brilliant Finish Gel 0.5 oz", name_en:"Brilliant Finish Gel 0.5 oz", desc:"Top coat de gel con brillo intenso", desc_en:"High-shine gel top coat", precio:12.00, foto:"", disponible:true},

    // ---- Sistema acrílico ----
    {id:"monomero", categoria:"acrilico", nombre:"Monómero 4 oz", name_en:"Monomer 4 oz", desc:"Líquido para sistema acrílico", desc_en:"Liquid for the acrylic system", precio:13.78, foto:"", disponible:true},
    {id:"polvo-clear", categoria:"acrilico", nombre:"Polvo acrílico Clear 2 oz", name_en:"Clear acrylic powder 2 oz", desc:"Polvo transparente para estructuras", desc_en:"Clear powder for structures", precio:11.76, foto:"", disponible:true},

    // ---- Herramientas ----
    {id:"fresas-rusa", categoria:"herramientas", nombre:"Set de fresas de manicura rusa", name_en:"Russian manicure bit set", desc:"6 piezas para preparar cutícula y uña", desc_en:"6 pieces to prep cuticle and nail", precio:30.00, foto:"", disponible:true},
    {id:"precision-cuticle-bit", categoria:"herramientas", nombre:"Precision Cuticle Bit", name_en:"Precision Cuticle Bit", desc:"Fresa de cutícula para un acabado limpio", desc_en:"Cuticle bit for a clean finish", precio:19.95, foto:"", disponible:true},
    {id:"alicate", categoria:"herramientas", nombre:"Alicate de cutícula profesional", name_en:"Professional cuticle nipper", desc:"Corte preciso y cómodo", desc_en:"Precise, comfortable cut", precio:10.00, foto:"", disponible:true},
    {id:"empujador", categoria:"herramientas", nombre:"Empujador de cutícula 2 en 1", name_en:"2-in-1 cuticle pusher", desc:"Empuja y limpia la cutícula", desc_en:"Pushes back and cleans the cuticle", precio:8.00, foto:"", disponible:true},
    {id:"lima-zebra", categoria:"herramientas", nombre:"Lima Zebra 150/180", name_en:"Zebra file 150/180", desc:"Lima de doble grano para dar forma", desc_en:"Double-grit file for shaping", precio:1.60, foto:"", disponible:true},

    // ---- Equipos (por encargo) ----
    {id:"smart-nail-drill", categoria:"equipos", nombre:"Smart Nail Drill (torno)", name_en:"Smart Nail Drill", desc:"Torno profesional para manicura rusa", desc_en:"Professional e-file for Russian manicure", precio:120, encargo:true, foto:"", disponible:true},
    {id:"lampara-54w", categoria:"equipos", nombre:"Lámpara UV/LED 54W", name_en:"UV/LED Lamp 54W", desc:"Para curar geles y rubber base", desc_en:"For curing gels and rubber base", precio:89.95, encargo:true, foto:"", disponible:true},

    // ---- Cuidado personal ----
    {id:"cuticle-serum", categoria:"cuidado", nombre:"Cuticle Serum", name_en:"Cuticle Serum", desc:"Hidrata cutículas y hace que tu manicura luzca más tiempo", desc_en:"Hydrates cuticles and helps your manicure look great for longer", precio:9.99, foto:"", disponible:true},
    {id:"aceite-cuticula", categoria:"cuidado", nombre:"Aceite de cutícula 1 oz", name_en:"Cuticle oil 1 oz", desc:"Cutículas suaves y uñas con brillo natural", desc_en:"Soft cuticles and naturally shiny nails", precio:6.75, foto:"", disponible:true},
    {id:"fortigrow", categoria:"cuidado", nombre:"FORTIGROW", name_en:"FORTIGROW", desc:"Aceite para uñas más fuertes", desc_en:"Oil for stronger-looking nails", precio:9.95, foto:"", disponible:true},
    {id:"hydrating-cream", categoria:"cuidado", nombre:"Hydrating Cream 8 oz", name_en:"Hydrating Cream 8 oz", desc:"Crema hidratante para manos y pies", desc_en:"Moisturizing cream for hands and feet", precio:14.95, foto:"", disponible:true},
    {id:"sugar-scrub", categoria:"cuidado", nombre:"Exfoliating Sugar Scrub 8 oz", name_en:"Exfoliating Sugar Scrub 8 oz", desc:"Exfoliante de azúcar para una piel más suave", desc_en:"Sugar scrub for softer-feeling skin", precio:15.95, foto:"", disponible:true},
    {id:"sea-salt-soak", categoria:"cuidado", nombre:"Mineral Sea Salt Soak 8 oz", name_en:"Mineral Sea Salt Soak 8 oz", desc:"Sales minerales para un remojo relajante", desc_en:"Mineral salts for a relaxing soak", precio:14.50, foto:"", disponible:true}
  ]
};
if (typeof module !== 'undefined' && module.exports) module.exports = TIENDA;
else root.TIENDA = TIENDA;
})(this);
