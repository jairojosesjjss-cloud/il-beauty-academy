/* =====================================================================
   TIENDA IL BEAUTY — LISTA DE PRODUCTOS
   Aquí se cambian precios, fotos, disponibilidad y la entrega a domicilio.
   La página /tienda/ y el cobro en línea (/api/checkout) usan esta misma lista,
   así que el precio que se cobra siempre es el que está aquí.

   Campos de cada producto:
     id         : código único, sin espacios ni acentos (no lo cambies una vez publicado)
     cat        : "navidad" | "kit" | "alumna" | "encargo" | "clienta"
     nombre / name_en : nombre en español / inglés
     desc / desc_en   : descripción de 1 línea
     precio     : precio normal en dólares (número)
     alumna     : precio alumna (solo kits)
     curso / curso_en : curso del kit, para el mensaje de WhatsApp
     foto       : ruta de la foto, p. ej. "/img/tienda/builder-gel.jpg" ("" = sin foto)
     disponible : true / false  (false muestra "Agotado – pregúntanos")
     enLinea    : true = se puede pagar en la página · false = solo por WhatsApp
   ===================================================================== */
(function (root) {
var TIENDA = {

  // Sets de regalo de Navidad: cambia a false después de Navidad para ocultarlos
  MOSTRAR_NAVIDAD: true,

  // Entrega a domicilio
  ENTREGA: {
    minimo: 50,      // compra mínima en dólares para entrega a domicilio
    costo: 0,        // costo de la entrega en dólares (0 = gratis)
    zonas: "Antioch, Pittsburg, Bay Point, Oakley, Brentwood, Clayton y Concord",
    zips: ["94509", "94531", "94565", "94561", "94513", "94517", "94518", "94519", "94520", "94521"]
  },

  PRODUCTOS: [
    // ---- Sets de regalo de Navidad ----
    {id:"set-mini-spa", cat:"navidad", nombre:"Set Mini Spa", name_en:"Mini Spa Set", desc:"Cuticle Serum + Hydrating Cream", desc_en:"Cuticle Serum + Hydrating Cream", precio:25, foto:"", disponible:true, enLinea:true},
    {id:"set-unas-fuertes", cat:"navidad", nombre:"Set Uñas Fuertes", name_en:"Strong Nails Set", desc:"FORTIGROW + Cuticle Serum + Mineral Sea Salt Soak", desc_en:"FORTIGROW + Cuticle Serum + Mineral Sea Salt Soak", precio:30, foto:"", disponible:true, enLinea:true},
    {id:"set-navidad-deluxe", cat:"navidad", nombre:"Set Navidad Deluxe", name_en:"Christmas Deluxe Set", desc:"Hydrating Cream + Exfoliating Sugar Scrub + Aceite de cutícula", desc_en:"Hydrating Cream + Exfoliating Sugar Scrub + Cuticle Oil", precio:35, foto:"", disponible:true, enLinea:true},

    // ---- Kits para alumnas (precio normal tachado + precio alumna; solo por WhatsApp para confirmar que es alumna) ----
    {id:"kit-manicura-rusa", cat:"kit", nombre:"Kit Reposición Manicura Rusa", name_en:"Russian Manicure Restock Kit", desc:"Smart Builder Gel + Rubber Base + Brilliant Finish Gel + set de 6 fresas de manicura rusa + 2 limas", desc_en:"Smart Builder Gel + Rubber Base + Brilliant Finish Gel + 6-piece Russian manicure bit set + 2 files", precio:71.45, alumna:60, curso:"Manicura Rusa", curso_en:"Russian Manicure", foto:"", disponible:true, enLinea:false},
    {id:"kit-acrilico", cat:"kit", nombre:"Kit Reposición Acrílico", name_en:"Acrylic Restock Kit", desc:"Monómero 4 oz + polvo acrílico Clear 2 oz + 2 limas", desc_en:"4 oz Monomer + 2 oz Clear acrylic powder + 2 files", precio:28.74, alumna:24, curso:"Acrílico", curso_en:"Acrylic", foto:"", disponible:true, enLinea:false},
    {id:"kit-herramientas", cat:"kit", nombre:"Kit Herramientas", name_en:"Tool Kit", desc:"Alicate + empujador de cutícula", desc_en:"Nipper + cuticle pusher", precio:18, alumna:15, curso:"IL Beauty Academy", curso_en:"IL Beauty Academy", foto:"", disponible:true, enLinea:false},

    // ---- Productos sueltos ----
    {id:"smart-builder-gel", cat:"alumna", nombre:"Smart Builder Gel 1 oz", name_en:"Smart Builder Gel 1 oz", desc:"Colores: Clear, Nude, Light Blush", desc_en:"Colors: Clear, Nude, Light Blush", precio:15.00, foto:"", disponible:true, enLinea:true},
    {id:"rubber-base", cat:"alumna", nombre:"Rubber Gel Base Coat 0.5 oz", name_en:"Rubber Gel Base Coat 0.5 oz", desc:"Colores: Clear, Nude, Rose", desc_en:"Colors: Clear, Nude, Rose", precio:11.25, foto:"", disponible:true, enLinea:true},
    {id:"brilliant-finish", cat:"alumna", nombre:"Brilliant Finish Gel 0.5 oz", name_en:"Brilliant Finish Gel 0.5 oz", desc:"Top coat de gel con brillo intenso", desc_en:"High-shine gel top coat", precio:12.00, foto:"", disponible:true, enLinea:true},
    {id:"fresas-rusa", cat:"alumna", nombre:"Set de fresas de manicura rusa", name_en:"Russian manicure bit set", desc:"6 piezas para preparar cutícula y uña", desc_en:"6 pieces to prep cuticle and nail", precio:30.00, foto:"", disponible:true, enLinea:true},
    {id:"precision-cuticle-bit", cat:"alumna", nombre:"Precision Cuticle Bit", name_en:"Precision Cuticle Bit", desc:"Fresa de cutícula para un acabado limpio", desc_en:"Cuticle bit for a clean finish", precio:19.95, foto:"", disponible:true, enLinea:true},
    {id:"alicate", cat:"alumna", nombre:"Alicate de cutícula profesional", name_en:"Professional cuticle nipper", desc:"Corte preciso y cómodo", desc_en:"Precise, comfortable cut", precio:10.00, foto:"", disponible:true, enLinea:true},
    {id:"empujador", cat:"alumna", nombre:"Empujador de cutícula 2 en 1", name_en:"2-in-1 cuticle pusher", desc:"Empuja y limpia la cutícula", desc_en:"Pushes back and cleans the cuticle", precio:8.00, foto:"", disponible:true, enLinea:true},
    {id:"lima-zebra", cat:"alumna", nombre:"Lima Zebra 150/180", name_en:"Zebra file 150/180", desc:"Lima de doble grano para dar forma", desc_en:"Double-grit file for shaping", precio:1.60, foto:"", disponible:true, enLinea:true},
    // El monómero es líquido inflamable: solo para recoger, por WhatsApp
    {id:"monomero", cat:"alumna", nombre:"Monómero 4 oz", name_en:"Monomer 4 oz", desc:"Líquido para sistema acrílico (solo para recoger)", desc_en:"Liquid for the acrylic system (pickup only)", precio:13.78, foto:"", disponible:true, enLinea:false},
    {id:"polvo-clear", cat:"alumna", nombre:"Polvo acrílico Clear 2 oz", name_en:"Clear acrylic powder 2 oz", desc:"Polvo transparente para estructuras", desc_en:"Clear powder for structures", precio:11.76, foto:"", disponible:true, enLinea:true},

    // ---- Por encargo (solo por WhatsApp) ----
    {id:"smart-nail-drill", cat:"encargo", nombre:"Smart Nail Drill (torno)", name_en:"Smart Nail Drill", desc:"Torno profesional para manicura rusa", desc_en:"Professional e-file for Russian manicure", precio:120, foto:"", disponible:true, enLinea:false},
    {id:"lampara-54w", cat:"encargo", nombre:"Lámpara UV/LED 54W", name_en:"UV/LED Lamp 54W", desc:"Para curar geles y rubber base", desc_en:"For curing gels and rubber base", precio:89.95, foto:"", disponible:true, enLinea:false},

    // ---- Para clientas: cuidado en casa ----
    {id:"cuticle-serum", cat:"clienta", nombre:"Cuticle Serum", name_en:"Cuticle Serum", desc:"Hidrata cutículas y hace que tu manicura luzca más tiempo.", desc_en:"Hydrates cuticles and helps your manicure look great for longer.", precio:9.99, foto:"", disponible:true, enLinea:true},
    {id:"aceite-cuticula", cat:"clienta", nombre:"Aceite de cutícula 1 oz", name_en:"Cuticle oil 1 oz", desc:"Cutículas suaves y uñas con brillo natural.", desc_en:"Soft cuticles and naturally shiny nails.", precio:6.75, foto:"", disponible:true, enLinea:true},
    {id:"fortigrow", cat:"clienta", nombre:"FORTIGROW", name_en:"FORTIGROW", desc:"Aceite para uñas más fuertes.", desc_en:"Oil for stronger-looking nails.", precio:9.95, foto:"", disponible:true, enLinea:true},
    {id:"hydrating-cream", cat:"clienta", nombre:"Hydrating Cream 8 oz", name_en:"Hydrating Cream 8 oz", desc:"Crema hidratante para manos y pies.", desc_en:"Moisturizing cream for hands and feet.", precio:14.95, foto:"", disponible:true, enLinea:true},
    {id:"sugar-scrub", cat:"clienta", nombre:"Exfoliating Sugar Scrub 8 oz", name_en:"Exfoliating Sugar Scrub 8 oz", desc:"Exfoliante de azúcar para una piel más suave.", desc_en:"Sugar scrub for softer-feeling skin.", precio:15.95, foto:"", disponible:true, enLinea:true},
    {id:"sea-salt-soak", cat:"clienta", nombre:"Mineral Sea Salt Soak 8 oz", name_en:"Mineral Sea Salt Soak 8 oz", desc:"Sales minerales para un remojo relajante.", desc_en:"Mineral salts for a relaxing soak.", precio:14.50, foto:"", disponible:true, enLinea:true}
  ]
};
if (typeof module !== 'undefined' && module.exports) module.exports = TIENDA;
else root.TIENDA = TIENDA;
})(this);
