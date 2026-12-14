/* ==========================================================
   FECHAS DE LOS CURSOS · IL Beauty Academy
   ----------------------------------------------------------
   Este es el ÚNICO lugar donde se ponen las fechas del año.
   El calendario de la página se arma solo con esta lista.

   Cada fecha es un grupo:
     curso:  "pro" | "completa" | "acrilico" | "pedicura"
     clases: los días de clase, en formato "AAAA-MM-DD"
     cupos:  lugares que quedan (0 = Lleno)

   Para agregar un grupo, copia una línea y cambia los datos.
   ========================================================== */
window.IL_CURSOS = {
  pro:      { es: "Manicura Rusa Pro",       en: "Russian Manicure Pro",      precio: "$1,100", color: "#C9A84C", url: "/manicura-rusa-pro/" },
  completa: { es: "Manicura Rusa Completa",  en: "Complete Russian Manicure", precio: "$1,550", color: "#C77D8F", url: "/manicura-rusa-completa/" },
  acrilico: { es: "Acrílico Básico",         en: "Basic Acrylic",             precio: "$850",   color: "#8C6FB3", url: "/acrilico-basico/" },
  pedicura: { es: "Pedicura en Seco",        en: "Dry Pedicure",              precio: "$1,250", color: "#5E9C8F", url: "/cursos/#curso-pedicura" }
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
