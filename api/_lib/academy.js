// Academia: inscripciones a cursos con Stripe (etapa 4, en construcción).
'use strict';
async function handleSessionEvent() { return { ignored: 'academy_pending' }; }
async function adminAction() { return { error: 'academy_pending' }; }
module.exports = { handleSessionEvent, adminAction };
