/**
 * Agenda + Sheets maestro — lucianomusella.com/aprende
 * ---------------------------------------------------------------------------
 * Va en el Apps Script del Google Sheets central de leads (creado con
 * admin@getforth.ai). Lo llaman las funciones de Vercel (api/aprende-lead.js,
 * api/aprende-agenda.js, api/admin.js, api/resource-lead.js y api/popup-lead.js)
 * con una clave secreta.
 *
 * Hace cuatro cosas:
 *  1. Guarda cada lead en MAESTRO (todos, el email es la llave única) y en la
 *     pestaña del flujo que le toca, donde trabaja el agente:
 *       "ManyChat - Orgánicos"      ManyChat y pop-up del sitio, para alimentarlos.
 *       "Página - No agendados"     /aprende: calificados sin cita o formulario a medias.
 *       "Página - Agendados"        /aprende: con cita (y luego show / venta).
 *       "Página - No calificados"   /aprende: no pasan el filtro.
 *       "Empresas - No agendados / Agendados / No calificados"  lo mismo para los leads
 *                                   de empresas (getforth.ai, Línea "Empresas").
 *     Un lead de la página está en una sola de esas pestañas y se mueve al avanzar;
 *     cuando entra al formulario de la página sale de "ManyChat - Orgánicos".
 *  2. Calcula los horarios libres de los closers: el horario y quién está habilitado
 *     salen de getforth (Ventas → Configurar calendarios) y lo ocupado, de sus Google Calendar.
 *  3. Agenda la llamada (Google Meet) en el calendario del closer, invita al
 *     lead y avisa por correo al closer y al lead.
 *  4. Mantiene las citas al día con el calendario del closer, cada 15 minutos (función
 *     activarRecordatorios): cancelada → vuelve a "Página - No agendados"; cambiada de hora → se actualiza.
 *     Los correos al lead (confirmación y recordatorios de 24 h y 1 h) los manda desde nov 2026 otro
 *     script, en la cuenta recordatorios@getforth.ai (apps-script-recordatorios.gs), para que admin@
 *     no envíe correos automáticos a los leads. AG.correosAlLead = true los vuelve a mandar desde aquí.
 *
 * importarHistoricos() copia una vez los leads de los Sheets anteriores.
 *
 * Requisitos (una sola vez):
 *  - Servicios (+) → Google Calendar API (identificador "Calendar").
 *  - Configuración del proyecto → Propiedades del script → AGENDA_SECRET.
 *  - Propiedades del script → PANEL_SECRET: el mismo valor que AGENT_INGEST_SECRET en Vercel (proyecto
 *    del panel getforth). Con ella el script lee los calendarios de getforth; sin ella (o con una
 *    mala) usa la última copia buena, y los cambios hechos en el panel no llegan a la agenda.
 *  - Implementar como aplicación web: Ejecutar como "Yo" con admin@getforth.ai,
 *    acceso "Cualquier usuario".
 *  - Cada closer distinto de admin@getforth.ai comparte su calendario con
 *    admin@getforth.ai con permiso "Hacer cambios en eventos".
 *  - Para importarHistoricos: admin@getforth.ai puede ver los Sheets de
 *    SHEETS_ANTERIORES.
 */

var AG = {
  zona: 'America/Bogota',
  offset: '-05:00', // Colombia no tiene horario de verano
  duracionMin: 30,
  diasAdelante: 14, // hasta dónde se busca espacio si la ventana está llena
  diasVentana: 2,   // día de agendamiento + 2 días hábiles; más solo si no hay ningún espacio
  avisoMinimoMin: 120, // no se puede agendar con menos de 2 horas
  diasHabiles: [1, 2, 3, 4, 5, 6], // lunes a sábado; nunca domingos ni festivos de Colombia (festivoCO_)
  // Horarios y closers habilitados se manejan en getforth (Ventas → Configurar calendarios).
  // Los bloques/dias de abajo solo se usan si getforth nunca ha respondido.
  // El panel pide sesión en todo; esta ruta es la que deja leer los calendarios con la clave PANEL_SECRET.
  calendariosPanel: 'https://www.getforth.app/api/agenda/calendarios',
  closers: [
    { email: 'admin@getforth.ai', nombre: 'Luciano', bloques: [['11:00', '19:00']] },
    // dias: los días de la semana en que atiende (1 = lunes); sin dias, todos los de AG.diasHabiles.
    { email: 'info@getforth.ai', nombre: 'Andrea', bloques: [['07:30', '11:30'], ['13:00', '15:00']], dias: [1, 2, 3, 4, 5] }
  ],
  // Leads prioritarios (assets/js/aprende-qualify.js → priority): solo ven sus horarios,
  // y le llega un aviso por correo apenas califican.
  prioritario: 'admin@getforth.ai',
  colorEvento: '11', // rojo ("Tomate") en Google Calendar
  remitente: 'Luciano Musella',
  // false: la confirmación y los recordatorios al lead los manda recordatorios@getforth.ai (apps-script-recordatorios.gs).
  correosAlLead: false,
  whatsappComunidad: 'https://chat.whatsapp.com/FJwqTceWj4gBKpYKBAWEWW'
};

// Respuestas del pop-up del sitio (api/_lib/popup-questions.js), en MAESTRO y en Orgánicos.
var COLUMNAS_POPUP = [
  ['Etapa', 'etapa'], ['¿Dueño de la empresa?', 'dueno'], ['Empleados', 'empleados'], ['Rol', 'rol'],
  ['Ventas mensuales', 'ventas'], ['Industria', 'industria']
];

var HOJA_MAESTRO = 'MAESTRO';
var COLUMNAS_MAESTRO = [
  ['email', 'email'], ['Fecha de registro', 'creado'], ['Última actualización', 'actualizado'],
  ['Nombre', 'nombre'], ['WhatsApp', 'telefono'], ['País', 'pais'], ['Fuente', 'fuente'],
  ['Recursos descargados', 'recursos'], ['Contenidos que lo trajeron', 'contenidos'],
  ['Estado', 'estado'], ['Calificado', 'calificado'], ['Prioridad', 'prioridad'],
  ['¿Dónde aplicará IA?', 'aplica'], ['¿Cuándo quiere empezar?', 'inicio'], ['Inversión $500 USD', 'inversion'],
  ['Principal reto', 'reto'],
  ['Cita (hora Colombia)', 'cita'], ['cita_inicio', 'cita_inicio'], ['Closer', 'closer'],
  ['Link de Meet', 'meet'], ['calendar_event_id', 'evento_calendario'],
  ['Asistencia', 'asistencia'], ['Venta', 'venta'], ['Valor venta', 'valor'], ['Moneda', 'moneda'],
  ['eventos_meta_enviados', 'eventos_meta'], ['Marcado por', 'marcado_por'],
  ['utm_source', 'utm_source'], ['utm_medium', 'utm_medium'], ['utm_campaign', 'utm_campaign'],
  ['utm_content', 'utm_content'], ['utm_term', 'utm_term'], ['ID anuncio', 'utm_id'],
  ['fbp', 'fbp'], ['fbc', 'fbc'], ['recordatorio_24h', 'recordatorio_24h'], ['recordatorio_1h', 'recordatorio_1h'],
  ['Pop-up', 'popup_formulario'], ['Prioridad pop-up', 'prioridad_popup'], ['Agendó desde', 'agendo_desde'],
  ['¿Quién eres?', 'perfil'],
  // Agenda para empresas (getforth.ai): la línea y sus respuestas. "¿Cuándo quiere empezar?" es la misma columna.
  ['Línea', 'linea'], ['Cargo', 'cargo'], ['Inversión mensual (empresas)', 'presupuesto'],
  // Empresas: IP y navegador del formulario, para el Purchase por API de Conversiones (solo en MAESTRO).
  ['IP', 'ip'], ['Navegador', 'ua']
].concat(COLUMNAS_POPUP);

// Pestañas donde trabaja el agente (ver encabezado).
var HOJA_ORGANICOS = 'ManyChat - Orgánicos';
var COLUMNAS_ORGANICOS = [
  ['Fecha de registro', 'creado'], ['Última actividad', 'actualizado'], ['Nombre', 'nombre'], ['Email', 'email'],
  ['WhatsApp', 'telefono'], ['Fuente', 'fuente'], ['Recursos descargados', 'recursos'], ['Estado', 'estado'],
  ['Contenidos que lo trajeron', 'contenidos'],
  ['utm_source', 'utm_source'], ['utm_medium', 'utm_medium'], ['utm_campaign', 'utm_campaign'],
  ['utm_content', 'utm_content'], ['utm_term', 'utm_term'], ['ID anuncio', 'utm_id'], ['Prioridad', 'prioridad_popup'],
  ['¿Quién eres?', 'perfil']
].concat(COLUMNAS_POPUP);
var HOJA_AGENDADOS = 'Página - Agendados';
var HOJA_NO_AGENDADOS = 'Página - No agendados';
var HOJA_NO_CALIFICADOS = 'Página - No calificados';
var HOJAS_PAGINA = [HOJA_NO_AGENDADOS, HOJA_AGENDADOS, HOJA_NO_CALIFICADOS];
// Leads de empresas (getforth.ai, Línea "Empresas"): mismo flujo, en pestañas propias para el agente de empresas.
var HOJA_EMP_AGENDADOS = 'Empresas - Agendados';
var HOJA_EMP_NO_AGENDADOS = 'Empresas - No agendados';
var HOJA_EMP_NO_CALIFICADOS = 'Empresas - No calificados';
var HOJAS_EMPRESAS = [HOJA_EMP_NO_AGENDADOS, HOJA_EMP_AGENDADOS, HOJA_EMP_NO_CALIFICADOS];
var HOJAS_FLUJO = HOJAS_PAGINA.concat(HOJAS_EMPRESAS);

// Pestaña real según la línea del lead: la de "Página - …" o su par de "Empresas - …".
function hojaFlujo_(base, linea) {
  if (linea !== 'Empresas') return base;
  return HOJAS_EMPRESAS[HOJAS_PAGINA.indexOf(base)] || base;
}

// Actualiza la fila de un lead con cita en la pestaña de Agendados donde esté (página o empresas).
function actualizarAgendado_(email, campos) {
  [HOJA_AGENDADOS, HOJA_EMP_AGENDADOS].forEach(function (h) { escribirFila_(h, COLUMNAS_PAGINA, email, campos, true); });
}
var COLUMNAS_PAGINA = [
  ['Fecha de registro', 'creado'], ['Última actualización', 'actualizado'], ['Nombre', 'nombre'], ['Email', 'email'],
  ['WhatsApp', 'telefono'], ['País', 'pais'], ['Estado', 'estado'], ['Prioridad', 'prioridad'],
  ['¿Dónde aplicará IA?', 'aplica'], ['¿Cuándo quiere empezar?', 'inicio'], ['Inversión $500 USD', 'inversion'],
  ['Principal reto', 'reto'], ['Cita (hora Colombia)', 'cita'], ['Closer', 'closer'], ['Link de Meet', 'meet'],
  ['Asistencia', 'asistencia'], ['Venta', 'venta'], ['Valor venta', 'valor'], ['Moneda', 'moneda'],
  ['utm_source', 'utm_source'], ['utm_medium', 'utm_medium'], ['utm_campaign', 'utm_campaign'],
  ['utm_content', 'utm_content'], ['utm_term', 'utm_term'], ['ID anuncio', 'utm_id'], ['Fuente', 'fuente'], ['Agendó desde', 'agendo_desde'],
  ['Línea', 'linea'], ['Cargo', 'cargo'], ['Inversión mensual (empresas)', 'presupuesto']
];

// Estados que una nueva visita al formulario no debe pisar.
var ESTADOS_AVANZADOS = ['Agendado', 'Show', 'No show', 'No show sin mensajes', 'Venta', 'No venta'];

function doPost(e) {
  var datos;
  try { datos = JSON.parse(e.postData.contents); } catch (err) { return respuesta_({ ok: false, error: 'json' }); }
  if (!claveValida_(datos.secret)) return respuesta_({ ok: false, error: 'no_autorizado' });
  try {
    var acciones = { organico: organico_, contacto: contacto_, calificacion: calificacion_, horarios: horarios_, agendar: agendar_, avisar_cita: avisarCita_, listar: listar_, lead: leadPorEmail_, marcar: marcar_ };
    if (!acciones[datos.action]) return respuesta_({ ok: false, error: 'accion' });
    return respuesta_(acciones[datos.action](datos));
  } catch (err) {
    console.error(datos.action, err);
    return respuesta_({ ok: false, error: String(err && err.message || err) });
  }
}

// ?accion=instalar&clave=<AGENDA_SECRET>: corre instalar() sin abrir el editor.
// ?accion=pestanas_empresas&clave=<AGENDA_SECRET>: crea vacías las pestañas de empresas.
function doGet(e) {
  var p = (e && e.parameter) || {};
  if (p.accion === 'instalar') {
    if (!claveValida_(p.clave)) return respuesta_({ ok: false, error: 'no_autorizado' });
    try { return respuesta_({ ok: true, resultado: instalar() }); }
    catch (err) { return respuesta_({ ok: false, error: String(err && err.message || err) }); }
  }
  if (p.accion === 'pestanas_empresas') {
    if (!claveValida_(p.clave)) return respuesta_({ ok: false, error: 'no_autorizado' });
    return respuesta_({ ok: true, pestanas: crearPestanasEmpresas() });
  }
  return ContentService.createTextOutput('Agenda Acelera activa ✅');
}

// La clave va en Propiedades del script o en un archivo Secreto.gs que solo existe en
// Apps Script (var AGENDA_SECRET_ARCHIVO = '...'): nunca en el repo, que es público.
function claveValida_(recibida) {
  var clave = PropertiesService.getScriptProperties().getProperty('AGENDA_SECRET') ||
    (typeof AGENDA_SECRET_ARCHIVO !== 'undefined' ? AGENDA_SECRET_ARCHIVO : '');
  return Boolean(recibida && clave && recibida === clave);
}

/* ----------------------------- leads ----------------------------- */

// ManyChat (links /acceso/) y pop-up del sitio. El pop-up manda formulario "Incompleto" (solo dejó
// sus datos) o "Completo" (con respuestas y prioridad A/B/C). En Orgánicos el incompleto queda con
// Estado "Pop-up incompleto" hasta que responda; en MAESTRO el Estado sigue siendo "Orgánico"
// (es el que decide el flujo de /aprende) y el avance del pop-up va en la columna "Pop-up".
function organico_(d) {
  if (!d.email) return { ok: false, error: 'email' };
  // utm_content (o utm_campaign) del link = el reel o publicación que trajo al lead.
  var utm = d.utm || {};
  var contenido = utm.utm_content || utm.utm_campaign || '';
  var popup = {};
  if (d.formulario === 'Completo') {
    popup.popup_formulario = 'Completo';
    popup.prioridad_popup = d.prioridad_popup;
    COLUMNAS_POPUP.forEach(function (c) { popup[c[1]] = (d.respuestas && d.respuestas[c[1]]) || ''; });
  } else if (d.formulario === 'Incompleto') {
    popup.popup_formulario = 'Incompleto';
  }
  conLock_(function () {
    var actual = leerFila_(HOJA_MAESTRO, COLUMNAS_MAESTRO, d.email);
    // Un contacto nuevo del pop-up nunca deshace uno que ya respondió las preguntas.
    if (popup.popup_formulario === 'Incompleto' && actual && actual.popup_formulario === 'Completo') popup = {};
    // perfil = respuesta a "¿Quién eres?" de los accesos de ManyChat que la piden.
    var campos = { nombre: d.nombre, telefono: d.telefono, pais: d.pais, perfil: d.perfil || undefined, recursos_agregar: d.recurso, contenidos_agregar: contenido };
    Object.assign(campos, popup);
    // En MAESTRO los UTM son los del primer contacto: no se pisan los de un anuncio.
    if (!actual) { campos.fuente = d.fuente; campos.estado = 'Orgánico'; Object.assign(campos, utm); }
    escribirFila_(HOJA_MAESTRO, COLUMNAS_MAESTRO, d.email, campos);
    // Si ya está en el flujo de la página, no se le abre un segundo flujo.
    if (actual && actual.estado && actual.estado !== 'Orgánico') return;
    var previo = leerFila_(HOJA_ORGANICOS, COLUMNAS_ORGANICOS, d.email);
    var organico = { nombre: d.nombre, telefono: d.telefono, fuente: d.fuente, perfil: d.perfil || undefined, recursos_agregar: d.recurso, contenidos_agregar: contenido };
    Object.assign(organico, popup);
    // Solo un lead que entra por primera vez queda como incompleto; responder (o ManyChat) lo deja en "Orgánico".
    organico.estado = popup.popup_formulario === 'Incompleto' ? (previo ? undefined : 'Pop-up incompleto') : 'Orgánico';
    ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'utm_id'].forEach(function (k) { organico[k] = utm[k] || ''; });
    escribirFila_(HOJA_ORGANICOS, COLUMNAS_ORGANICOS, d.email, organico);
  });
  return { ok: true };
}

function contacto_(d) {
  conLock_(function () {
    var actual = leerFila_(HOJA_MAESTRO, COLUMNAS_MAESTRO, d.email);
    var campos = camposBase_(d);
    var nuevo = !actual || !actual.estado || actual.estado === 'Orgánico';
    if (nuevo) campos.estado = 'Formulario incompleto';
    if (d.evento_meta) campos.eventos_meta_agregar = d.evento_meta;
    escribirFila_(HOJA_MAESTRO, COLUMNAS_MAESTRO, d.email, campos);
    if (nuevo) ubicarEnPagina_(d.email, HOJA_NO_AGENDADOS);
  });
  return { ok: true };
}

function calificacion_(d) {
  conLock_(function () {
    var actual = leerFila_(HOJA_MAESTRO, COLUMNAS_MAESTRO, d.email);
    var campos = camposBase_(d);
    if (d.linea === 'Empresas') {
      campos.cargo = d.cargo; campos.presupuesto = d.presupuesto;
    } else {
      campos.aplica = d.aplica; campos.inversion = d.inversion;
    }
    campos.inicio = d.inicio; campos.reto = d.reto;
    campos.calificado = d.calificado ? 'Sí' : 'No';
    campos.prioridad = d.prioridad ? 'Alta' : '';
    var avanzado = actual && ESTADOS_AVANZADOS.indexOf(actual.estado) !== -1;
    if (!avanzado) campos.estado = d.calificado ? 'No agendado' : 'No calificado';
    if (d.evento_meta) campos.eventos_meta_agregar = d.evento_meta;
    escribirFila_(HOJA_MAESTRO, COLUMNAS_MAESTRO, d.email, campos);
    // Con cita ya agendada se queda en "Agendados"; solo se actualizan sus respuestas.
    if (avanzado) actualizarAgendado_(d.email, campos);
    else ubicarEnPagina_(d.email, d.calificado ? HOJA_NO_AGENDADOS : HOJA_NO_CALIFICADOS);
    if (d.prioridad && !avanzado) {
      try { avisarPrioritario_(leerFila_(HOJA_MAESTRO, COLUMNAS_MAESTRO, d.email)); } catch (err) { console.error('correo prioritario', err); }
    }
  });
  return { ok: true };
}

// Deja el lead (con lo que hay en MAESTRO) en una sola pestaña del flujo: la de la página o, si su
// Línea es "Empresas", la equivalente de "Empresas - …".
function ubicarEnPagina_(email, destino) {
  var lead = leerFila_(HOJA_MAESTRO, COLUMNAS_MAESTRO, email);
  if (!lead) return;
  destino = hojaFlujo_(destino, lead.linea);
  HOJAS_FLUJO.concat([HOJA_ORGANICOS]).forEach(function (h) { if (h !== destino) borrarFila_(h, email); });
  var campos = {};
  COLUMNAS_PAGINA.forEach(function (c) { if (c[1] !== 'email' && lead[c[1]] !== '') campos[c[1]] = lead[c[1]]; });
  escribirFila_(destino, COLUMNAS_PAGINA, email, campos);
}

function camposBase_(d) {
  var c = { nombre: d.nombre, telefono: d.telefono, pais: d.pais, fuente: d.fuente || 'Web · /aprende', fbp: d.fbp, fbc: d.fbc };
  if (d.linea) c.linea = d.linea;
  if (d.ip) c.ip = d.ip;
  if (d.ua) c.ua = d.ua;
  var utm = d.utm || {};
  ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'utm_id'].forEach(function (k) { if (utm[k]) c[k] = utm[k]; });
  return c;
}

function leadPorEmail_(d) {
  var fila = leerFila_(HOJA_MAESTRO, COLUMNAS_MAESTRO, d.email);
  return fila ? { ok: true, lead: fila } : { ok: false, error: 'no_existe' };
}

// Campos que el panel /admin puede cambiar.
var CAMPOS_ADMIN = ['asistencia', 'venta', 'valor', 'moneda', 'estado', 'marcado_por'];
function marcar_(d) {
  var campos = {};
  CAMPOS_ADMIN.forEach(function (k) { if (d.campos && d.campos[k] !== undefined) campos[k] = d.campos[k]; });
  if (d.evento_meta) campos.eventos_meta_agregar = d.evento_meta;
  var fila;
  conLock_(function () {
    if (!leerFila_(HOJA_MAESTRO, COLUMNAS_MAESTRO, d.email)) throw new Error('no_existe');
    escribirFila_(HOJA_MAESTRO, COLUMNAS_MAESTRO, d.email, campos);
    actualizarAgendado_(d.email, campos);
    fila = leerFila_(HOJA_MAESTRO, COLUMNAS_MAESTRO, d.email);
  });
  return { ok: true, lead: fila };
}

function listar_() {
  var hoja = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(HOJA_MAESTRO);
  if (!hoja || hoja.getLastRow() < 2) return { ok: true, leads: [] };
  var valores = hoja.getDataRange().getValues();
  var mapa = mapaColumnas_(valores[0], COLUMNAS_MAESTRO);
  var leads = [];
  for (var i = valores.length - 1; i >= 1 && leads.length < 500; i--) {
    var fila = objetoFila_(valores[i], mapa);
    if (fila.calificado === 'Sí' || fila.cita_inicio) leads.push(fila);
  }
  return { ok: true, leads: leads };
}

/* ---------------------------- horarios ---------------------------- */

function horarios_(d) {
  // soloPrincipal: empresas (getforth.ai), las llamadas son solo con el closer principal (Luciano).
  var soloPrincipal = Boolean(d && d.soloPrincipal);
  var prioridad = soloPrincipal || Boolean(d && d.prioridad);
  var clave = soloPrincipal ? 'horarios_principal' : prioridad ? 'horarios_prioridad' : 'horarios';
  var cache = CacheService.getScriptCache();
  var guardado = cache.get(clave);
  if (guardado) return JSON.parse(guardado);
  var libres = ventana_(new Date()).libres;
  var slots = Object.keys(libres).filter(function (s) { return !prioridad || libres[s].indexOf(AG.prioritario) !== -1; }).sort();
  // Si el closer principal no tiene espacio en la ventana, el prioritario ve los de todos.
  if (prioridad && !soloPrincipal && !slots.length) slots = Object.keys(libres).sort();
  var resultado = { ok: true, zona: AG.zona, duracion: AG.duracionMin, slots: slots };
  cache.put(clave, JSON.stringify(resultado), 60);
  return resultado;
}

// Ventana de agenda: el día en que la persona agenda + los AG.diasVentana días hábiles
// siguientes. Solo si ningún closer tiene espacio en esos días se abre el siguiente
// día hábil, uno a la vez. Devuelve { dias: ['yyyy-MM-dd'], libres: { ISO: [closers] } }.
function ventana_(ahora) {
  var desde = new Date(ahora.getTime() + AG.avisoMinimoMin * 60000);
  var hasta = new Date(ahora.getTime() + AG.diasAdelante * 86400000);
  var todos = libresPorSlot_(ahora, hasta, desde);
  var hoy = Utilities.formatDate(ahora, AG.zona, 'yyyy-MM-dd');
  var habiles = [];
  for (var i = 1; i <= AG.diasAdelante; i++) {
    var dia = new Date(ahora.getTime() + i * 86400000);
    if (diaDeAgenda_(dia)) habiles.push(Utilities.formatDate(dia, AG.zona, 'yyyy-MM-dd'));
  }
  var claves = Object.keys(todos);
  var libres = {}, dias = [hoy];
  for (var n = AG.diasVentana; n <= habiles.length; n++) {
    dias = [hoy].concat(habiles.slice(0, n));
    libres = {};
    claves.forEach(function (s) { if (dias.indexOf(Utilities.formatDate(new Date(s), AG.zona, 'yyyy-MM-dd')) !== -1) libres[s] = todos[s]; });
    if (Object.keys(libres).length) break;
  }
  return { dias: dias, libres: libres };
}

// Se agenda en AG.diasHabiles (hora Colombia) salvo festivos de Colombia.
function diaDeAgenda_(dia) {
  if (AG.diasHabiles.indexOf(Number(Utilities.formatDate(dia, AG.zona, 'u'))) === -1) return false;
  return !festivoCO_(Utilities.formatDate(dia, AG.zona, 'yyyy-MM-dd'));
}

// Festivos de Colombia (Ley 51 de 1983, "Ley Emiliani"): fijos, los que se pasan al lunes
// siguiente y los que dependen de la Pascua. fecha: 'yyyy-MM-dd'.
var FESTIVOS_CO_ = {};
function festivoCO_(fecha) {
  var anio = Number(fecha.slice(0, 4));
  if (!FESTIVOS_CO_[anio]) FESTIVOS_CO_[anio] = festivosCO_(anio);
  return FESTIVOS_CO_[anio].indexOf(fecha) !== -1;
}

function festivosCO_(anio) {
  var dia = function (mes, d) { return new Date(Date.UTC(anio, mes - 1, d)); };
  var sumar = function (fecha, n) { return new Date(fecha.getTime() + n * 86400000); };
  var alLunes = function (fecha) { return sumar(fecha, (8 - fecha.getUTCDay()) % 7); };
  // Domingo de Pascua (algoritmo de Meeus/Jones/Butcher, calendario gregoriano)
  var a = anio % 19, b = Math.floor(anio / 100), c = anio % 100, d = Math.floor(b / 4), e = b % 4;
  var f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  var i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  var pascua = dia(Math.floor((h + l - 7 * m + 114) / 31), ((h + l - 7 * m + 114) % 31) + 1);
  var fijos = [dia(1, 1), dia(5, 1), dia(7, 20), dia(8, 7), dia(12, 8), dia(12, 25), sumar(pascua, -3), sumar(pascua, -2)];
  var trasladables = [dia(1, 6), dia(3, 19), dia(6, 29), dia(8, 15), dia(10, 12), dia(11, 1), dia(11, 11),
    sumar(pascua, 39), sumar(pascua, 60), sumar(pascua, 68)]; // Ascensión, Corpus Christi, Sagrado Corazón
  return fijos.concat(trasladables.map(alLunes)).map(function (x) { return x.toISOString().slice(0, 10); });
}

// { 'ISO inicio': [emails de closers libres] }
function libresPorSlot_(ahora, hasta, desde) {
  var ocupado = ocupadoPorCloser_(ahora, hasta);
  var panel = calendariosPanel_();
  var libres = {};
  for (var i = 0; i <= AG.diasAdelante; i++) {
    var dia = new Date(ahora.getTime() + i * 86400000);
    var fecha = Utilities.formatDate(dia, AG.zona, 'yyyy-MM-dd');
    if (!diaDeAgenda_(dia)) continue;
    var diaSemana = Number(Utilities.formatDate(dia, AG.zona, 'u'));
    AG.closers.forEach(function (closer) {
      if (!ocupado[closer.email]) return; // sin acceso a su calendario: no se ofrece
      bloquesDelDia_(closer, diaSemana, panel).forEach(function (bloque) {
        var inicio = new Date(fecha + 'T' + bloque[0] + ':00' + AG.offset);
        var fin = new Date(fecha + 'T' + bloque[1] + ':00' + AG.offset);
        for (var t = inicio.getTime(); t + AG.duracionMin * 60000 <= fin.getTime(); t += AG.duracionMin * 60000) {
          if (t < desde.getTime() || t > hasta.getTime()) continue;
          var finSlot = t + AG.duracionMin * 60000;
          var choca = ocupado[closer.email].some(function (b) { return b[0] < finSlot && b[1] > t; });
          if (choca) continue;
          var clave = new Date(t).toISOString();
          (libres[clave] = libres[clave] || []).push(closer.email);
        }
      });
    });
  }
  return libres;
}

// Bloques ['HH:mm', 'HH:mm'] en que el closer recibe llamadas ese día (diaSemana: 1 = lunes).
// Manda lo configurado en getforth (Ventas → Configurar calendarios): apagado = sin bloques.
// Si el closer no está en el panel, o el panel no responde, se usa AG.closers.
function bloquesDelDia_(closer, diaSemana, panel) {
  var config = panel && panel[closer.email];
  if (!config) return closer.dias && closer.dias.indexOf(diaSemana) === -1 ? [] : closer.bloques;
  var dia = config.enabled && config.schedule && config.schedule[diaSemana - 1];
  if (!dia || !dia.enabled) return [];
  return (dia.ranges || []).map(function (r) { return [r.start, r.end]; });
}

// { email: { enabled, schedule } } de getforth. Se guarda 1 minuto en caché y la última respuesta
// buena en las propiedades del script, por si getforth no responde.
function calendariosPanel_() {
  var cache = CacheService.getScriptCache();
  var guardado = cache.get('calendarios_panel');
  if (guardado) return JSON.parse(guardado);
  var props = PropertiesService.getScriptProperties();
  var mapa = null;
  try {
    var clave = props.getProperty('PANEL_SECRET') ||
      (typeof PANEL_SECRET_ARCHIVO !== 'undefined' ? PANEL_SECRET_ARCHIVO : '');
    if (!clave) throw new Error('Falta PANEL_SECRET (propiedades del script o Secreto.gs)');
    var respuesta = UrlFetchApp.fetch(AG.calendariosPanel, { muteHttpExceptions: true, headers: { 'x-ingest-secret': clave } });
    if (respuesta.getResponseCode() !== 200) throw new Error('getforth respondió ' + respuesta.getResponseCode());
    mapa = {};
    (JSON.parse(respuesta.getContentText()).calendars || []).forEach(function (c) {
      mapa[String(c.email).toLowerCase()] = { enabled: Boolean(c.enabled), schedule: c.schedule || [] };
    });
    props.setProperty('CALENDARIOS_PANEL', JSON.stringify(mapa));
  } catch (err) {
    console.warn('No se pudieron leer los calendarios de getforth; se usa la última copia.', err);
    var copia = props.getProperty('CALENDARIOS_PANEL');
    mapa = copia ? JSON.parse(copia) : null;
  }
  if (mapa) cache.put('calendarios_panel', JSON.stringify(mapa), 60);
  return mapa;
}

function ocupadoPorCloser_(desde, hasta) {
  var respuesta = Calendar.Freebusy.query({
    timeMin: desde.toISOString(), timeMax: hasta.toISOString(), timeZone: AG.zona,
    items: AG.closers.map(function (c) { return { id: c.email }; })
  });
  var ocupado = {};
  AG.closers.forEach(function (c) {
    var cal = respuesta.calendars[c.email];
    if (!cal || (cal.errors && cal.errors.length)) { console.warn('Sin acceso al calendario de ' + c.email, cal && cal.errors); return; }
    ocupado[c.email] = (cal.busy || []).map(function (b) { return [new Date(b.start).getTime(), new Date(b.end).getTime()]; });
  });
  return ocupado;
}

/* ----------------------------- agendar ----------------------------- */

function agendar_(d) {
  var resultado;
  conLock_(function () {
    var lead = leerFila_(HOJA_MAESTRO, COLUMNAS_MAESTRO, d.email);
    if (!lead) { resultado = { ok: false, error: 'no_lead' }; return; }
    // directo: llegó con su link personal (/agendar/?t=…) que le mandó el agente; ya no se le
    // exige calificar. Desde /aprende sí.
    if (!d.directo && lead.calificado !== 'Sí') { resultado = { ok: false, error: 'no_calificado' }; return; }
    var contacto = { nombre: lead.nombre, telefono: String(lead.telefono || ''), pais: lead.pais };
    var inicio = new Date(d.inicio);
    var vigente = lead.cita_inicio && new Date(lead.cita_inicio).getTime() > Date.now() && lead.estado === 'Agendado' && citaViva_(lead);
    // Misma hora (o reintento de Vercel porque se perdió la respuesta): la cita ya está hecha.
    // Con otra hora se mueve la cita (cambiar_hora); el link personal conserva la que tenía.
    if (vigente && (!d.cambiar_hora || d.directo || new Date(lead.cita_inicio).getTime() === inicio.getTime())) {
      resultado = Object.assign({ ok: true, ya_agendado: true, cita: citaDe_(lead) }, contacto); return;
    }
    var minimo = Date.now() + AG.avisoMinimoMin * 60000;
    if (isNaN(inicio.getTime()) || inicio.getTime() < minimo) { resultado = { ok: false, error: 'no_disponible' }; return; }
    // Solo dentro de la ventana de agenda (día de hoy + 2 hábiles, o la que se abrió por falta de
    // espacio) y con algún closer libre: una sola consulta al calendario para las dos cosas.
    var libres = ventana_(new Date()).libres[inicio.toISOString()] || [];
    if (!libres.length) { resultado = { ok: false, error: 'no_disponible' }; return; }

    // Empresas: la llamada es solo con el closer principal (Luciano).
    if (lead.linea === 'Empresas' && libres.indexOf(AG.prioritario) === -1) { resultado = { ok: false, error: 'no_disponible' }; return; }
    if (vigente) {
      if (libres.indexOf(lead.closer) === -1) { resultado = { ok: false, error: 'no_disponible' }; return; }
      Calendar.Events.patch({
        start: { dateTime: inicio.toISOString(), timeZone: AG.zona },
        end: { dateTime: new Date(inicio.getTime() + AG.duracionMin * 60000).toISOString(), timeZone: AG.zona }
      }, lead.closer, lead.evento_calendario, { sendUpdates: 'all' });
      var cambio = {
        cita: Utilities.formatDate(inicio, AG.zona, 'dd/MM/yyyy HH:mm'), cita_inicio: inicio.toISOString(),
        recordatorio_24h: '', recordatorio_1h: ''
      };
      escribirFila_(HOJA_MAESTRO, COLUMNAS_MAESTRO, d.email, cambio);
      actualizarAgendado_(d.email, cambio);
      CacheService.getScriptCache().removeAll(['horarios', 'horarios_prioridad', 'horarios_principal']);
      Object.keys(cambio).forEach(function (k) { lead[k] = cambio[k]; });
      resultado = Object.assign({ ok: true, cambiada: true, cita: citaDe_(lead) }, contacto); return;
    }
    var closer = (lead.prioridad === 'Alta' || lead.linea === 'Empresas') && libres.indexOf(AG.prioritario) !== -1
      ? AG.closers.filter(function (c) { return c.email === AG.prioritario; })[0]
      : elegirCloser_(libres);
    var fin = new Date(inicio.getTime() + AG.duracionMin * 60000);
    var evento = Calendar.Events.insert({
      summary: lead.nombre + (lead.linea === 'Empresas' ? ' - Diagnóstico empresa' : ' - Inteligencia Artificial'),
      colorId: AG.colorEvento,
      description: descripcionCita_(lead),
      start: { dateTime: inicio.toISOString(), timeZone: AG.zona },
      end: { dateTime: fin.toISOString(), timeZone: AG.zona },
      attendees: [{ email: lead.email, displayName: lead.nombre }],
      conferenceData: { createRequest: { requestId: Utilities.getUuid(), conferenceSolutionKey: { type: 'hangoutsMeet' } } },
      guestsCanModify: false
    }, closer.email, { conferenceDataVersion: 1, sendUpdates: 'all' });

    var campos = {
      estado: 'Agendado', cita: Utilities.formatDate(inicio, AG.zona, 'dd/MM/yyyy HH:mm'),
      cita_inicio: inicio.toISOString(), closer: closer.email, meet: evento.hangoutLink || '',
      evento_calendario: evento.id, recordatorio_24h: '', recordatorio_1h: '',
      agendo_desde: d.directo ? 'Link directo' : lead.linea === 'Empresas' ? 'getforth.ai/agenda' : '/aprende'
    };
    if (d.evento_meta) campos.eventos_meta_agregar = d.evento_meta;
    escribirFila_(HOJA_MAESTRO, COLUMNAS_MAESTRO, d.email, campos);
    // ubicar_aparte: mover el lead de pestaña es lo más lento; se hace en "avisar_cita", ya respondido el lead.
    if (!d.ubicar_aparte) ubicarEnPagina_(d.email, HOJA_AGENDADOS);
    CacheService.getScriptCache().removeAll(['horarios', 'horarios_prioridad', 'horarios_principal']);
    Object.keys(campos).forEach(function (k) { lead[k] = campos[k]; });
    resultado = Object.assign({ ok: true, cita: citaDe_(lead) }, contacto);
    // avisos_aparte: Vercel responde al lead primero y pide los correos con "avisar_cita".
    if (!d.avisos_aparte) avisarCita_({ email: d.email });
  });
  return resultado;
}

// false solo si el evento ya no existe o se canceló en Google Calendar (la sincronización tarda hasta 15 min).
function citaViva_(lead) {
  if (!lead.evento_calendario || !lead.closer) return true;
  try { return Calendar.Events.get(lead.closer, lead.evento_calendario).status !== 'cancelled'; }
  catch (err) { return !/not found|deleted|404|410/i.test(String(err)); }
}

// Correos de la cita recién agendada (closer y lead). Va aparte para no hacer esperar al lead.
function avisarCita_(d) {
  // Si falla, lo corrige sincronizarCitas_ y el aviso sale igual.
  try { if (d.ubicar) conLock_(function () {
    var actual = leerFila_(HOJA_MAESTRO, COLUMNAS_MAESTRO, d.email);
    if (actual && actual.estado === 'Agendado') ubicarEnPagina_(d.email, HOJA_AGENDADOS);
  }); } catch (err) { console.error('ubicar cita', err); }
  var lead = leerFila_(HOJA_MAESTRO, COLUMNAS_MAESTRO, d.email);
  if (!lead || lead.estado !== 'Agendado') return { ok: false, error: 'sin_cita' };
  var closer = AG.closers.filter(function (c) { return c.email === lead.closer; })[0];
  try { if (closer) avisarCloser_(closer, lead); if (AG.correosAlLead) avisarLead_(lead, closer); } catch (err) { console.error('correo cita', err); }
  return { ok: true };
}

// A quién va la cita: siempre al closer principal (admin@getforth.ai, Luciano) si está libre en ese
// horario; a los demás (info@getforth.ai) solo cuando el principal está ocupado o no trabaja a esa hora.
function elegirCloser_(libres) {
  var candidatos = AG.closers.filter(function (c) { return libres.indexOf(c.email) !== -1; });
  return candidatos.filter(function (c) { return c.email === AG.prioritario; })[0] || candidatos[0];
}

function citaDe_(lead) {
  var closer = AG.closers.filter(function (c) { return c.email === lead.closer; })[0];
  return { inicio: lead.cita_inicio, duracion: AG.duracionMin, meet: lead.meet, closer: closer ? closer.nombre : '' };
}

function descripcionCita_(lead) {
  var contacto = ['Nombre: ' + lead.nombre, 'Email: ' + lead.email, 'WhatsApp: ' + lead.telefono + (lead.pais ? ' (' + lead.pais + ')' : ''), ''];
  var respuestas = lead.linea === 'Empresas'
    ? ['Cargo: ' + lead.cargo, 'Inversión mensual: ' + lead.presupuesto,
       '¿Cuándo pueden empezar? ' + lead.inicio, 'Qué quiere implementar con IA: ' + lead.reto, '']
    : ['¿Dónde aplicará IA? ' + lead.aplica, '¿Cuándo quiere empezar? ' + lead.inicio,
       'Inversión: ' + lead.inversion, 'Principal reto: ' + lead.reto, ''];
  return [lead.linea === 'Empresas' ? 'Lead de empresa (getforth.ai)' : 'Lead de lucianomusella.com/aprende', '']
    .concat(contacto, respuestas, ['utm_campaign: ' + (lead.utm_campaign || '-') + ' · utm_content: ' + (lead.utm_content || '-')])
    .join('\n');
}

/* ----------------------------- correos ----------------------------- */

function avisarCloser_(closer, lead) {
  MailApp.sendEmail({
    to: closer.email,
    subject: 'Nueva llamada agendada: ' + lead.nombre + ' · ' + lead.cita,
    htmlBody: '<p>Hola ' + esc_(closer.nombre) + ', tienes una nueva llamada desde la página.</p>' +
      '<p><b>' + esc_(lead.cita) + ' (hora Colombia)</b> · ' + AG.duracionMin + ' min<br>' +
      'Meet: <a href="' + esc_(lead.meet) + '">' + esc_(lead.meet) + '</a></p>' +
      '<pre style="font-family:inherit">' + esc_(descripcionCita_(lead)) + '</pre>' +
      '<p>Después de la llamada marca asistencia y venta en <a href="https://www.lucianomusella.com/admin/">lucianomusella.com/admin</a>.</p>'
  });
}

// Lead prioritario recién calificado (aún sin cita): aviso inmediato al closer principal.
function avisarPrioritario_(lead) {
  var wa = String(lead.telefono || '').replace(/\D/g, '');
  MailApp.sendEmail({
    to: AG.prioritario,
    subject: '🔥 Lead prioritario: ' + lead.nombre + ' (listo para invertir)',
    htmlBody: '<p><b>' + esc_(lead.nombre) + '</b> acaba de calificar como prioritario en la página. Puede agendar contigo ahora mismo; si no lo hace, escríbele.</p>' +
      '<p>Email: ' + esc_(lead.email) + '<br>WhatsApp: ' + esc_(lead.telefono) + (lead.pais ? ' (' + esc_(lead.pais) + ')' : '') + '</p>' +
      '<pre style="font-family:inherit">' + esc_(descripcionCita_(lead)) + '</pre>'
  });
}

function avisarLead_(lead, closer) {
  var nombre = String(lead.nombre).split(' ')[0];
  MailApp.sendEmail({
    to: lead.email, name: AG.remitente,
    subject: 'Tu llamada quedó agendada · ' + lead.cita + ' (hora Colombia)',
    htmlBody: '<p>Hola ' + esc_(nombre) + ',</p>' +
      '<p>Tu conversación de ' + AG.duracionMin + ' minutos con el equipo de Luciano Musella quedó agendada para el <b>' +
      esc_(lead.cita) + ' (hora Colombia)</b>.</p>' +
      '<p>Entra a la llamada desde este link: <a href="' + esc_(lead.meet) + '">' + esc_(lead.meet) + '</a><br>' +
      'También te llegó la invitación de Google Calendar para que la guardes.</p>' +
      '<p>Mientras tanto, únete a la comunidad: <a href="' + AG.whatsappComunidad + '">grupo de WhatsApp</a>.</p>' +
      '<p>Nos vemos pronto.</p>'
  });
}

// Disparador cada 15 minutos (activarRecordatorios): pone las citas al día con el
// calendario y manda el recordatorio 24 h y 1 h antes.
function enviarRecordatorios() {
  try { sincronizarCitas_(); } catch (err) { console.error('sincronizar citas', err); }
  if (!AG.correosAlLead) return; // los manda recordatorios@getforth.ai
  var hoja = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(HOJA_MAESTRO);
  if (!hoja || hoja.getLastRow() < 2) return;
  var valores = hoja.getDataRange().getValues();
  var mapa = mapaColumnas_(valores[0], COLUMNAS_MAESTRO);
  var ahora = Date.now();
  for (var i = 1; i < valores.length; i++) {
    var lead = objetoFila_(valores[i], mapa);
    if (lead.estado !== 'Agendado' || !lead.cita_inicio || !lead.meet) continue;
    var falta = new Date(lead.cita_inicio).getTime() - ahora;
    if (falta <= 0) continue;
    var tipo = falta <= 75 * 60000 && !lead.recordatorio_1h ? '1h' : (falta <= 24 * 3600000 && falta > 3 * 3600000 && !lead.recordatorio_24h ? '24h' : '');
    if (!tipo) continue;
    MailApp.sendEmail({
      to: lead.email, name: AG.remitente,
      subject: (tipo === '1h' ? 'En 1 hora: ' : 'Mañana: ') + 'tu llamada con el equipo de Luciano Musella',
      htmlBody: '<p>Hola ' + esc_(String(lead.nombre).split(' ')[0]) + ', te recordamos tu llamada del <b>' + esc_(lead.cita) +
        ' (hora Colombia)</b>.</p><p>Entra aquí: <a href="' + esc_(lead.meet) + '">' + esc_(lead.meet) + '</a></p>'
    });
    hoja.getRange(i + 1, mapa[tipo === '1h' ? 'recordatorio_1h' : 'recordatorio_24h'] + 1).setValue(new Date());
  }
}

// Espejo del calendario: si la cita se borra o se cancela en el calendario del closer (o el
// lead rechaza la invitación), el lead vuelve a "Página - No agendados" sin cita; si el closer
// la cambia de hora, se actualiza. Así el admin, los recordatorios y el agente de WhatsApp no
// siguen con una cita que ya no existe.
function sincronizarCitas_() {
  var hoja = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(HOJA_MAESTRO);
  if (!hoja || hoja.getLastRow() < 2) return;
  var valores = hoja.getDataRange().getValues();
  var mapa = mapaColumnas_(valores[0], COLUMNAS_MAESTRO);
  var desde = Date.now() - 3600000; // solo citas que no han terminado
  var cambios = [], sinUbicar = [], ubicados = correosEn_([HOJA_AGENDADOS, HOJA_EMP_AGENDADOS]);
  for (var i = 1; i < valores.length; i++) {
    var lead = objetoFila_(valores[i], mapa);
    if (lead.estado !== 'Agendado' || !lead.evento_calendario || !lead.closer || !lead.cita_inicio) continue;
    if (new Date(lead.cita_inicio).getTime() < desde) continue;
    if (!ubicados[String(lead.email).trim().toLowerCase()]) sinUbicar.push(lead.email);
    var evento = null;
    try {
      evento = Calendar.Events.get(lead.closer, lead.evento_calendario);
    } catch (err) {
      // Un evento borrado del todo responde "Not Found"; cualquier otro error se reintenta en 15 minutos.
      if (!/not found|deleted|404|410/i.test(String(err))) { console.warn('No pude leer la cita de ' + lead.email, err); continue; }
    }
    var email = String(lead.email).trim().toLowerCase();
    var invitado = evento && (evento.attendees || []).filter(function (a) { return String(a.email).toLowerCase() === email; })[0];
    if (!evento || evento.status === 'cancelled' || (invitado && invitado.responseStatus === 'declined')) {
      cambios.push({ email: email, cancelada: true });
    } else if (evento.start && evento.start.dateTime && new Date(evento.start.dateTime).getTime() !== new Date(lead.cita_inicio).getTime()) {
      cambios.push({ email: email, inicio: new Date(evento.start.dateTime), meet: evento.hangoutLink || lead.meet });
    }
  }
  // Con cita pero fuera de "Agendados" (no alcanzó a correr "avisar_cita"): se ubica aquí.
  sinUbicar.forEach(function (email) {
    conLock_(function () {
      var actual = leerFila_(HOJA_MAESTRO, COLUMNAS_MAESTRO, email);
      if (actual && actual.estado === 'Agendado') ubicarEnPagina_(email, HOJA_AGENDADOS);
    });
  });
  cambios.forEach(function (c) {
    conLock_(function () {
      if (c.cancelada) {
        escribirFila_(HOJA_MAESTRO, COLUMNAS_MAESTRO, c.email, {
          estado: 'No agendado', cita: '', cita_inicio: '', closer: '', meet: '', evento_calendario: '',
          recordatorio_24h: '', recordatorio_1h: ''
        });
        ubicarEnPagina_(c.email, HOJA_NO_AGENDADOS);
      } else {
        var campos = {
          cita: Utilities.formatDate(c.inicio, AG.zona, 'dd/MM/yyyy HH:mm'), cita_inicio: c.inicio.toISOString(),
          meet: c.meet, recordatorio_24h: '', recordatorio_1h: ''
        };
        escribirFila_(HOJA_MAESTRO, COLUMNAS_MAESTRO, c.email, campos);
        actualizarAgendado_(c.email, campos);
      }
    });
  });
  if (cambios.length) CacheService.getScriptCache().removeAll(['horarios', 'horarios_prioridad', 'horarios_principal']);
  console.log('Citas al día con el calendario: ' + cambios.length + ' cambios');
}

// { email: true } de los leads que están en esas pestañas.
function correosEn_(nombres) {
  var correos = {};
  nombres.forEach(function (nombre) {
    var hoja = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(nombre);
    if (!hoja || hoja.getLastRow() < 2) return;
    var valores = hoja.getDataRange().getValues(), col = valores[0].indexOf('Email');
    if (col === -1) return;
    valores.slice(1).forEach(function (f) { correos[String(f[col]).trim().toLowerCase()] = true; });
  });
  return correos;
}

function activarRecordatorios() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'enviarRecordatorios') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('enviarRecordatorios').timeBased().everyMinutes(15).create();
}

// Instalación en un clic: autoriza el script, revisa calendarios, activa recordatorios
// e importa los históricos. Ejecútala una vez desde el editor.
// Crea (vacías, solo con encabezados) las pestañas de empresas, junto a las de la página.
function crearPestanasEmpresas() {
  var libro = SpreadsheetApp.getActiveSpreadsheet();
  var ultima = HOJAS_PAGINA.map(function (h) { return libro.getSheetByName(h); }).filter(Boolean)
    .reduce(function (m, h) { return Math.max(m, h.getIndex()); }, 0) || libro.getNumSheets();
  return HOJAS_EMPRESAS.map(function (nombre, i) {
    var existia = Boolean(libro.getSheetByName(nombre));
    if (!existia) libro.insertSheet(nombre, Math.min(ultima + i, libro.getNumSheets()));
    hoja_(nombre, COLUMNAS_PAGINA);
    return nombre + (existia ? ' (ya existía)' : ' (creada)');
  });
}

function instalar() {
  var calendarios = probarCalendarios();
  activarRecordatorios();
  var importados = importarHistoricos();
  console.log('Importados: ' + JSON.stringify(importados));
  return { calendarios: calendarios, recordatorios: 'activos', importados: importados };
}

// Ejecútala desde el editor para comprobar el acceso a los calendarios y a getforth
// (la primera vez pide autorizar la conexión a getforth).
function probarCalendarios() {
  var ocupado = ocupadoPorCloser_(new Date(), new Date(Date.now() + 7 * 86400000));
  CacheService.getScriptCache().removeAll(['calendarios_panel', 'horarios', 'horarios_prioridad', 'horarios_principal']);
  var panel = calendariosPanel_();
  var estado = {};
  AG.closers.forEach(function (c) {
    var config = panel && panel[c.email];
    var getforth = !config ? 'no está en getforth (usa el horario de AG)' : config.enabled ? 'habilitado en getforth' : 'DESHABILITADO en getforth';
    estado[c.email] = (ocupado[c.email] ? 'OK, ' + ocupado[c.email].length + ' bloques ocupados' : 'SIN ACCESO') + ' · ' + getforth;
    console.log(c.email + ': ' + estado[c.email]);
  });
  estado.horarios_libres_14_dias = horarios_().slots.length;
  console.log('Horarios libres próximos 14 días: ' + estado.horarios_libres_14_dias);
  return estado;
}

/* ------------------------- importar históricos ------------------------- */

var SHEETS_ANTERIORES = {
  manychat: '1nkNG9buhWsLM7ADuG9VOyZbWE6P2z7PAAXt3FCr_tDU', // "Leads - Manychat - Página" (pestaña Leads)
  pagina: '1XDJwH0i-jech5NN9QmqDP7-ev9YmL4ga47FCU6okO8M'    // "Leads - Octubre 1" (pestaña Web - Aprende)
};

// Ejecútala una vez desde el editor. Se puede repetir: el email es la llave, no duplica.
function importarHistoricos() {
  var maestro = tabla_(HOJA_MAESTRO, COLUMNAS_MAESTRO), organicos = tabla_(HOJA_ORGANICOS, COLUMNAS_ORGANICOS);
  var pagina = {};
  HOJAS_PAGINA.forEach(function (h) { pagina[h] = tabla_(h, COLUMNAS_PAGINA); });
  var cuenta = { organicos: 0, agendados: 0, noAgendados: 0, omitidos: 0 };

  // 1. ManyChat + pop-up -> "ManyChat - Orgánicos"
  var libroMc = SpreadsheetApp.openById(SHEETS_ANTERIORES.manychat);
  filasDe_(libroMc.getSheetByName('Leads') || libroMc.getSheets()[0]).forEach(function (r) {
    var email = correo_(r['Email']);
    if (!email) { cuenta.omitidos++; return; }
    var fuente = String(r['Fuente'] || 'Página Web');
    var recurso = fuente.replace(/^ManyChat · /, '').replace(/^Recurso: /, '');
    var previo = maestro.get(email);
    var campos = { creado: r['Fecha y hora'], nombre: r['Nombre'], telefono: String(r['Teléfono'] || ''), recursos_agregar: recurso };
    if (!previo) { campos.fuente = fuente; campos.estado = 'Orgánico'; }
    maestro.set(email, campos);
    if (previo && previo.estado && previo.estado !== 'Orgánico') return;
    organicos.set(email, { creado: r['Fecha y hora'], nombre: r['Nombre'], telefono: String(r['Teléfono'] || ''), fuente: fuente, recursos_agregar: recurso, estado: 'Orgánico' });
    cuenta.organicos++;
  });

  // 2. Leads calificados de la página -> Agendados / No agendados (según los calendarios)
  var citas = citasPorInvitado_();
  var anterior = SpreadsheetApp.openById(SHEETS_ANTERIORES.pagina).getSheetByName('Web - Aprende');
  filasDe_(anterior).forEach(function (r) {
    var email = correo_(r['Email']);
    if (!email || /prueba/i.test(r['Nombre'] + ' ' + email)) { cuenta.omitidos++; return; }
    var cita = citas[email];
    var previo = maestro.get(email);
    var campos = {
      creado: r['Fecha y hora'], nombre: r['Nombre'], telefono: String(r['WhatsApp'] || ''), pais: r['País'],
      aplica: r['¿Dónde vas a aplicar lo que aprendas de IA?'], inicio: r['¿Cuándo quieres empezar?'],
      inversion: r['Inversión $500 USD'], reto: r['Principal reto'], calificado: 'Sí', fuente: 'Aprende · histórico',
      utm_source: r['utm_source'], utm_medium: r['utm_medium'], utm_campaign: r['utm_campaign'], utm_content: r['utm_content'], utm_term: r['utm_term']
    };
    if (!previo || ESTADOS_AVANZADOS.indexOf(previo.estado) === -1) {
      campos.estado = cita ? 'Agendado' : 'No agendado';
      if (cita) {
        campos.cita = Utilities.formatDate(cita.inicio, AG.zona, 'dd/MM/yyyy HH:mm');
        campos.cita_inicio = cita.inicio.toISOString(); campos.closer = cita.closer;
      }
    }
    maestro.set(email, campos);
    var lead = maestro.get(email);
    var destino = ESTADOS_AVANZADOS.indexOf(lead.estado) !== -1 ? HOJA_AGENDADOS : HOJA_NO_AGENDADOS;
    organicos.del(email);
    HOJAS_PAGINA.forEach(function (h) { if (h !== destino) pagina[h].del(email); });
    var datos = {};
    COLUMNAS_PAGINA.forEach(function (c) { if (c[1] !== 'email' && lead[c[1]] !== '') datos[c[1]] = lead[c[1]]; });
    pagina[destino].set(email, datos);
    cuenta[destino === HOJA_AGENDADOS ? 'agendados' : 'noAgendados']++;
  });

  [maestro, organicos].concat(HOJAS_PAGINA.map(function (h) { return pagina[h]; })).forEach(function (t) { t.save(); });
  console.log(JSON.stringify(cuenta));
  return cuenta;
}

// { email del invitado: { inicio, closer } } con las citas de los últimos 90 días y próximos 60.
function citasPorInvitado_() {
  var citas = {};
  var desde = new Date(Date.now() - 90 * 86400000), hasta = new Date(Date.now() + 60 * 86400000);
  AG.closers.forEach(function (c) {
    var cal = CalendarApp.getCalendarById(c.email);
    if (!cal) { console.warn('Sin acceso al calendario de ' + c.email); return; }
    cal.getEvents(desde, hasta).forEach(function (ev) {
      ev.getGuestList().forEach(function (g) {
        var email = correo_(g.getEmail());
        if (email && email !== c.email) citas[email] = { inicio: ev.getStartTime(), closer: c.email };
      });
    });
  });
  return citas;
}

function filasDe_(hoja) {
  if (!hoja || hoja.getLastRow() < 2) return [];
  var valores = hoja.getDataRange().getValues(), titulos = valores[0];
  return valores.slice(1).map(function (fila) {
    var o = {};
    titulos.forEach(function (t, i) { o[t] = fila[i]; });
    return o;
  });
}

function correo_(valor) {
  var email = String(valor || '').trim().toLowerCase();
  return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) ? email : '';
}

// Pestaña completa en memoria (para importar miles de filas sin pasarse del tiempo de Apps Script).
function tabla_(nombre, columnas) {
  var hoja = hoja_(nombre, columnas);
  var mapa = asegurarColumnas_(hoja, columnas);
  var ancho = hoja.getLastColumn();
  var filas = hoja.getLastRow() > 1 ? hoja.getRange(2, 1, hoja.getLastRow() - 1, ancho).getValues() : [];
  var indice = {};
  filas.forEach(function (f, i) { indice[String(f[mapa.email]).trim().toLowerCase()] = i; });
  var cambio = false;
  return {
    get: function (email) { return email in indice ? objetoFila_(filas[indice[email]], mapa) : null; },
    set: function (email, campos) {
      var nueva = !(email in indice);
      if (nueva) { indice[email] = filas.length; filas.push(new Array(ancho).fill('')); }
      aplicarCampos_(filas[indice[email]], mapa, email, campos, nueva);
      cambio = true;
    },
    del: function (email) {
      if (!(email in indice)) return;
      filas.splice(indice[email], 1);
      indice = {};
      filas.forEach(function (f, i) { indice[String(f[mapa.email]).trim().toLowerCase()] = i; });
      cambio = true;
    },
    save: function () {
      if (!cambio) return;
      if (hoja.getLastRow() > 1) hoja.getRange(2, 1, hoja.getLastRow() - 1, ancho).clearContent();
      if (filas.length) hoja.getRange(2, 1, filas.length, ancho).setValues(filas.map(textoPlano_));
    }
  };
}

/* ------------------------- Sheets: utilidades ------------------------- */

function conLock_(fn) {
  var lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try { fn(); } finally { lock.releaseLock(); }
}

function hoja_(nombre, columnas) {
  var libro = SpreadsheetApp.getActiveSpreadsheet();
  var hoja = libro.getSheetByName(nombre);
  if (!hoja) hoja = libro.insertSheet(nombre);
  if (hoja.getLastRow() === 0) {
    hoja.appendRow(columnas.map(function (c) { return c[0]; }));
    hoja.getRange(1, 1, 1, columnas.length).setBackground('#e07a54').setFontColor('#ffffff').setFontWeight('bold').setWrap(true);
    hoja.setFrozenRows(1);
  }
  return hoja;
}

// Lee los encabezados; agrega al final las columnas que falten.
function asegurarColumnas_(hoja, columnas) {
  var ancho = Math.max(hoja.getLastColumn(), 1);
  var titulos = hoja.getRange(1, 1, 1, ancho).getValues()[0];
  var faltan = columnas.filter(function (c) { return titulos.indexOf(c[0]) === -1; }).map(function (c) { return c[0]; });
  if (faltan.length) {
    hoja.getRange(1, titulos.length + 1, 1, faltan.length).setValues([faltan])
      .setBackground('#e07a54').setFontColor('#ffffff').setFontWeight('bold').setWrap(true);
    titulos = titulos.concat(faltan);
  }
  return mapaColumnas_(titulos, columnas);
}

function mapaColumnas_(titulos, columnas) {
  var mapa = {};
  columnas.forEach(function (c) { var i = titulos.indexOf(c[0]); if (i !== -1) mapa[c[1]] = i; });
  return mapa;
}

function objetoFila_(fila, mapa) {
  var o = {};
  Object.keys(mapa).forEach(function (k) {
    var v = fila[mapa[k]];
    o[k] = v instanceof Date ? v.toISOString() : (v === null || v === undefined ? '' : String(v));
  });
  return o;
}

function buscarFila_(hoja, mapa, email) {
  if (hoja.getLastRow() < 2 || mapa.email === undefined) return -1;
  var correos = hoja.getRange(2, mapa.email + 1, hoja.getLastRow() - 1, 1).getValues();
  var buscado = String(email).trim().toLowerCase();
  for (var i = correos.length - 1; i >= 0; i--) {
    if (String(correos[i][0]).trim().toLowerCase() === buscado) return i + 2;
  }
  return -1;
}

function leerFila_(nombre, columnas, email) {
  var hoja = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(nombre);
  if (!hoja) return null;
  var mapa = asegurarColumnas_(hoja, columnas);
  var n = buscarFila_(hoja, mapa, email);
  if (n === -1) return null;
  return objetoFila_(hoja.getRange(n, 1, 1, hoja.getLastColumn()).getValues()[0], mapa);
}

// Crea o actualiza la fila de ese email. soloSiExiste: no crea filas nuevas.
function escribirFila_(nombre, columnas, email, campos, soloSiExiste) {
  var hoja = hoja_(nombre, columnas);
  var mapa = asegurarColumnas_(hoja, columnas);
  var n = buscarFila_(hoja, mapa, email);
  if (n === -1 && soloSiExiste) return;
  var ancho = hoja.getLastColumn();
  var fila = n === -1 ? new Array(ancho).fill('') : hoja.getRange(n, 1, 1, ancho).getValues()[0];
  aplicarCampos_(fila, mapa, email, campos, n === -1);
  fila = textoPlano_(fila);
  if (n === -1) hoja.appendRow(fila);
  else hoja.getRange(n, 1, 1, ancho).setValues([fila]);
}

function aplicarCampos_(fila, mapa, email, campos, nueva) {
  var ahora = new Date();
  if (nueva) {
    if (mapa.creado !== undefined) fila[mapa.creado] = ahora;
    fila[mapa.email] = String(email).trim().toLowerCase();
  }
  if (mapa.actualizado !== undefined) fila[mapa.actualizado] = ahora;
  Object.keys(campos).forEach(function (k) {
    var v = campos[k];
    if (v === undefined || v === null || v === '' && /_agregar$/.test(k)) return;
    // "<campo>_agregar": suma el valor a la lista separada por comas de esa columna.
    var lista = /^(.+)_agregar$/.exec(k);
    if (lista) {
      var col = lista[1];
      if (mapa[col] === undefined) return;
      var previos = String(fila[mapa[col]] || '').split(',').map(function (x) { return x.trim(); }).filter(String);
      if (previos.indexOf(v) === -1) previos.push(v);
      fila[mapa[col]] = previos.join(', ');
      return;
    }
    if (mapa[k] === undefined) return;
    // Las fechas llegan como texto ISO cuando se copian de otra pestaña.
    fila[mapa[k]] = (k === 'creado' || k === 'actualizado') && typeof v === 'string' && v ? new Date(v) : v;
  });
}

// El apóstrofo inicial hace que Sheets guarde cada texto tal cual: no convierte
// el WhatsApp en número, ni la cita en fecha, ni ejecuta fórmulas del texto libre.
function textoPlano_(fila) {
  return fila.map(function (v) { return typeof v === 'string' && v !== '' ? "'" + v : v; });
}

function borrarFila_(nombre, email) {
  var hoja = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(nombre);
  if (!hoja || hoja.getLastRow() < 2) return;
  var titulos = hoja.getRange(1, 1, 1, hoja.getLastColumn()).getValues()[0];
  var mapa = { email: titulos.indexOf('Email') !== -1 ? titulos.indexOf('Email') : titulos.indexOf('email') };
  if (mapa.email === -1) return;
  for (var n = buscarFila_(hoja, mapa, email); n !== -1; n = buscarFila_(hoja, mapa, email)) hoja.deleteRow(n);
}

function esc_(s) {
  return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
}

function respuesta_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
