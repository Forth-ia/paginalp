const aprende = require('../../assets/js/aprende-qualify.js');
const empresas = require('../../assets/js/empresas-qualify.js');
const { COUNTRIES } = aprende;

// Preguntas y regla de cada línea: el programa (/aprende, /agenda) o la agenda para empresas.
const rulesFor = linea => (linea === 'empresas' ? empresas : aprende);

const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'utm_id'];
const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const clip = (value, max) => (typeof value === 'string' ? value.trim().slice(0, max) : '');

// Lee un parámetro de la URL sin req.query: en Vercel ese atajo usa url.parse(),
// que Node marca como obsoleto y llena los registros de avisos.
function queryParam(req, name) {
  if (req.url) return new URL(req.url, 'http://localhost').searchParams.get(name) || '';
  return (req.query && req.query[name]) || '';
}

function readBody(req) {
  try { return typeof req.body === 'string' ? JSON.parse(req.body) : req.body; } catch (_) { return undefined; }
}

// Datos de contacto + atribución. null si algo no es válido.
function parseContact(data) {
  if (!data || typeof data !== 'object') return null;
  const lead = {
    nombre: clip(data.nombre, 120),
    email: clip(data.email, 254).toLowerCase(),
    telefono: typeof data.telefono === 'string' ? data.telefono.replace(/\D/g, '') : '',
    pais: '',
    event_id: clip(data.event_id, 80),
    source_url: /^https:\/\/(www\.)?(lucianomusella\.com|getforth\.ai)\//.test(data.source_url) ? clip(data.source_url, 500) : '',
    fbp: /^fb\.\d\.\d+\.\d+$/.test(data.fbp) ? data.fbp : '',
    fbc: /^fb\.\d\.\d+\.[\w-]+$/.test(data.fbc) ? clip(data.fbc, 500) : '',
    utm: {}
  };
  lead.utm = parseUtm(data.utm);
  // El Sheets guarda el número sin indicativo; Meta lo necesita con el del país elegido.
  // Sin país (página en caché de antes del selector) el número se usa tal como llegó.
  lead.telefonoMeta = lead.telefono;
  if (data.pais !== undefined) {
    const country = COUNTRIES.find(c => c[0] === data.pais);
    if (!country) return null;
    if (lead.telefono.startsWith(country[1]) && lead.telefono.length > 10) lead.telefono = lead.telefono.slice(country[1].length);
    lead.telefonoMeta = country[1] + lead.telefono;
    lead.pais = country[0];
  }
  const valid = lead.nombre.length >= 2 && !/^[=+@-]/.test(lead.nombre) &&
    EMAIL_RE.test(lead.email) && !/^[=+@-]/.test(lead.email) &&
    typeof data.telefono === 'string' && /^[+\d\s().-]+$/.test(data.telefono) &&
    lead.telefono.length >= 6 && lead.telefonoMeta.length <= 15 &&
    /^[\w-]{8,80}$/.test(lead.event_id);
  return valid ? lead : null;
}

// UTMs que llegan del navegador (anuncios, links de ManyChat). Solo texto corto y seguro.
function parseUtm(value) {
  const utm = {};
  if (!value || typeof value !== 'object') return utm;
  UTM_KEYS.forEach(key => {
    const v = clip(value[key], 200);
    if (v && !/^[=+@-]/.test(v)) utm[key] = v;
  });
  return utm;
}

// Agrega las respuestas de calificación al lead. false si faltan o no son válidas.
// lead.linea queda en "empresas" o vacío (programa).
function addAnswers(lead, data) {
  lead.linea = data.linea === 'empresas' ? 'empresas' : '';
  const { QUESTIONS } = rulesFor(lead.linea);
  Object.keys(QUESTIONS).forEach(key => { lead[key] = data[key]; });
  lead.reto = clip(data.reto, 1000);
  return Object.keys(QUESTIONS).every(key => Object.prototype.hasOwnProperty.call(QUESTIONS[key].options, lead[key])) &&
    lead.reto.length >= 3;
}

// Textos de las respuestas para el Sheets.
function answerLabels(lead) {
  const { QUESTIONS } = rulesFor(lead.linea);
  const labels = {};
  Object.keys(QUESTIONS).forEach(key => { labels[key] = QUESTIONS[key].options[lead[key]]; });
  return labels;
}

// Lo que se guarda en el Sheets (sin event_id ni URL).
const sheetFields = lead => ({
  email: lead.email, nombre: lead.nombre, telefono: lead.telefono, pais: lead.pais,
  fbp: lead.fbp, fbc: lead.fbc, utm: lead.utm
});

module.exports = { queryParam, readBody, parseContact, parseUtm, addAnswers, answerLabels, sheetFields, rulesFor, COUNTRIES, EMAIL_RE };
