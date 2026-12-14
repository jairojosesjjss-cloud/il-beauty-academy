/* ==========================================================
   FECHAS DE LOS CURSOS · IL Beauty Academy
   ----------------------------------------------------------
   Este es el ÚNICO lugar donde se ponen los días de clase.
   En el calendario la gente SOLO puede escoger estos días;
   todos los demás salen tachados.

   IL_CURSOS: cada curso
     clases: cuántos días escoge la persona (3)

   IL_FECHAS: los grupos / días de clase del año
     curso:  "pro" | "completa" | "acrilico" | "pedicura"
     clases: los días de clase, en formato "AAAA-MM-DD"
     cupos:  lugares REALES que quedan libres en ese grupo.
             Bájalo a mano cada vez que alguien pague su depósito de $200
             (4 -> 3 -> 2 ...). En la página se ve así:
               3 o más  = "Cupos limitados" (no se muestra el número)
               2        = "Quedan 2 cupos" (en rojo)
               1        = "Queda 1 cupo"   (en rojo)
               0        = "Lleno" (esos días ya no se pueden escoger)

   Para agregar días, copia una línea y cambia los datos.
   ========================================================== */
window.IL_CURSOS = {
  pro:      { es: "Manicura Rusa Pro",       en: "Russian Manicure Pro",      precio: "$1,100", color: "#C9A84C", url: "/manicura-rusa-pro/",      clases: 3 },
  completa: { es: "Manicura Rusa Completa",  en: "Complete Russian Manicure", precio: "$1,550", color: "#C77D8F", url: "/manicura-rusa-completa/", clases: 3 },
  acrilico: { es: "Acrílico Básico",         en: "Basic Acrylic",             precio: "$850",   color: "#8C6FB3", url: "/acrilico-basico/",        clases: 3 },
  pedicura: { es: "Pedicura en Seco",        en: "Dry Pedicure",              precio: "$1,250", color: "#5E9C8F", url: "/pedicura-en-seco/",       clases: 3 }
};

window.IL_FECHAS = [
  // ENERO 2027
  { curso: "pro",      clases: ["2027-01-11", "2027-01-12", "2027-01-13"], cupos: 4 },
  { curso: "completa", clases: ["2027-01-11", "2027-01-12", "2027-01-13"], cupos: 4 },
  { curso: "pedicura", clases: ["2027-01-11", "2027-01-12", "2027-01-13"], cupos: 4 },
  { curso: "pro",      clases: ["2027-01-15", "2027-01-16", "2027-01-17"], cupos: 4 },
  { curso: "completa", clases: ["2027-01-15", "2027-01-16", "2027-01-17"], cupos: 4 },
  { curso: "pedicura", clases: ["2027-01-15", "2027-01-16", "2027-01-17"], cupos: 4 },

  // FEBRERO 2027
  { curso: "acrilico", clases: ["2027-02-15", "2027-02-16", "2027-02-17"], cupos: 4 },
  { curso: "acrilico", clases: ["2027-02-19", "2027-02-20", "2027-02-21"], cupos: 4 }
];
