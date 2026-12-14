/* ==========================================================
   FECHAS DE LOS CURSOS · IL Beauty Academy
   ----------------------------------------------------------
   Este es el ÚNICO lugar donde se cambian las fechas.
   El calendario de la página se arma solo con esto.

   1) IL_CURSOS: cada curso
        clases: cuántos días escoge la persona (3)
        desde:  primer día en que se puede empezar ("AAAA-MM-DD")

   2) IL_BLOQUEADOS: días en que NO hay clases
      (vacaciones, días festivos, días ya llenos).
      La gente no los puede escoger.

   3) IL_DIAS_CERRADOS: días de la semana sin clases
      0 = domingo, 1 = lunes ... 6 = sábado.  [] = todos abiertos.

   4) IL_FECHAS: grupos ya armados (sugerencias).
      La persona puede tocar "Elegir este grupo" o escoger sus propios días.
        cupos: lugares que quedan (0 = Lleno)
   ========================================================== */
window.IL_CURSOS = {
  pro:      { es: "Manicura Rusa Pro",       en: "Russian Manicure Pro",      precio: "$1,100", color: "#C9A84C", url: "/manicura-rusa-pro/",      clases: 3, desde: "2027-01-11" },
  completa: { es: "Manicura Rusa Completa",  en: "Complete Russian Manicure", precio: "$1,550", color: "#C77D8F", url: "/manicura-rusa-completa/", clases: 3, desde: "2027-01-11" },
  acrilico: { es: "Acrílico Básico",         en: "Basic Acrylic",             precio: "$850",   color: "#8C6FB3", url: "/acrilico-basico/",        clases: 3, desde: "2027-02-15" },
  pedicura: { es: "Pedicura en Seco",        en: "Dry Pedicure",              precio: "$1,250", color: "#5E9C8F", url: "/pedicura-en-seco/",       clases: 3, desde: "2027-01-11" }
};

window.IL_BLOQUEADOS = [
  // "2027-05-31",   // ejemplo: Memorial Day
];

window.IL_DIAS_CERRADOS = [];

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
