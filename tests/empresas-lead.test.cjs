// Agenda para empresas (getforth.ai): misma API que /aprende con linea "empresas".
const { test } = require('node:test');
const assert = require('node:assert/strict');
const empresas = require('../assets/js/empresas-qualify.js');
const leadHandler = require('../api/aprende-lead.js');

const AGENDA_URL = 'https://script.example/agenda';
Object.assign(process.env, { META_PIXEL_ID: '123', META_CAPI_TOKEN: 'token', META_PIXEL_ID_EMPRESAS: '999', META_CAPI_TOKEN_EMPRESAS: 'token-emp', AGENDA_SCRIPT_URL: AGENDA_URL, AGENDA_SECRET: 's3cret' });

const contact = {
  nombre: 'Ana María Pérez', email: 'ana@ejemplo.co', telefono: '321 405 6645', pais: 'Colombia',
  event_id: 'lead-abc12345', source_url: 'https://getforth.ai/empresas/agenda/?utm_source=fb',
  fbp: 'fb.1.1700000000000.123456', utm: { utm_source: 'fb' }
};
const empresa = { cargo: 'dueno', presupuesto: '1000_3000', inicio: 'ya' };
const lead = { ...contact, ...empresa, reto: 'Conciliaciones bancarias', linea: 'empresas' };

function response() {
  return { headers: {}, statusCode: 200, setHeader(k, v) { this.headers[k] = v; }, status(c) { this.statusCode = c; return this; }, json(b) { this.body = b; return this; } };
}
async function run(body) {
  const original = global.fetch, originalError = console.error;
  const calls = [];
  global.fetch = async (url, options) => {
    calls.push({ url, body: JSON.parse(options.body) });
    return { ok: true, json: async () => ({ ok: true }) };
  };
  console.error = () => {};
  try {
    const res = response();
    await leadHandler({ method: 'POST', headers: { 'x-forwarded-for': '1.2.3.4', 'user-agent': 'UA' }, query: {}, body }, res);
    res.meta = calls.filter(c => c.url.includes('graph.facebook.com')).map(c => c.body.data[0]);
    res.pixels = calls.filter(c => c.url.includes('graph.facebook.com')).map(c => c.url.split('/')[4]);
    res.agenda = calls.filter(c => c.url === AGENDA_URL).map(c => c.body);
    return res;
  } finally { global.fetch = original; console.error = originalError; }
}

test('"just exploring" or under USD 1.000/month disqualifies; deciders starting soon are priority', () => {
  assert.equal(empresas.qualify(empresa), true);
  assert.equal(empresas.qualify({ ...empresa, cargo: 'otro', inicio: '2_3_meses' }), true);
  assert.equal(empresas.qualify({ ...empresa, presupuesto: 'mas_5000' }), true);
  assert.equal(empresas.qualify({ ...empresa, inicio: 'explorando' }), false);
  assert.equal(empresas.qualify({ ...empresa, presupuesto: 'menos_1000' }), false);
  assert.equal(empresas.priority(empresa), true);
  assert.equal(empresas.priority({ ...empresa, cargo: 'gerente', inicio: 'este_mes' }), true);
  assert.equal(empresas.priority({ ...empresa, presupuesto: 'menos_1000' }), false);
  assert.equal(empresas.priority({ ...empresa, cargo: 'lider' }), false);
  assert.equal(empresas.priority({ ...empresa, inicio: '2_3_meses' }), false);
});

test('qualified company lead is saved with its line, labels and getforth.ai source', async () => {
  const res = await run({ ...lead, step: 'calificacion' });
  assert.deepEqual(res.body, { ok: true, qualified: true });
  assert.equal(res.meta[0].event_name, 'Lead');
  assert.equal(res.meta[0].custom_data.content_name, 'empresas');
  assert.equal(res.meta[0].event_source_url, contact.source_url);
  assert.deepEqual(res.pixels, ['999']);
  assert.equal(res.meta[0].user_data.client_ip_address, '1.2.3.4');
  const saved = res.agenda[0];
  assert.equal(saved.action, 'calificacion');
  assert.equal(saved.linea, 'Empresas');
  assert.equal(saved.fuente, 'Web · Empresas (getforth.ai)');
  assert.equal(saved.cargo, 'Dueño, socio o CEO');
  assert.equal(saved.presupuesto, 'USD 1.000 a 3.000 al mes');
  assert.equal(saved.tamano, undefined);
  assert.equal(saved.inicio, 'Lo antes posible');
  assert.equal(saved.calificado, true);
  assert.equal(saved.prioridad, true);
  assert.equal(saved.aplica, undefined);
  assert.equal(saved.ip, '1.2.3.4');
  assert.equal(saved.ua, 'UA');
});

test('exploring company is LeadNoCalificado; program answers are rejected on this line', async () => {
  const res = await run({ ...lead, inicio: 'explorando', step: 'calificacion' });
  assert.deepEqual(res.body, { ok: true, qualified: false });
  assert.equal(res.meta[0].event_name, 'LeadNoCalificado');
  const bad = await run({ ...contact, aplica: 'dueno', inicio: 'ya', inversion: 'listo', reto: 'abc', linea: 'empresas', step: 'calificacion' });
  assert.equal(bad.statusCode, 400);
});

test('contact step is tagged with the line', async () => {
  const res = await run({ ...lead, step: 'contacto' });
  assert.equal(res.meta[0].custom_data.content_name, 'empresas');
  assert.equal(res.agenda[0].linea, 'Empresas');
  assert.equal(res.agenda[0].fuente, 'Web · Empresas (getforth.ai)');
});

test('program leads keep their old shape (no line, no fuente)', async () => {
  const res = await run({ ...contact, source_url: 'https://www.lucianomusella.com/aprende', aplica: 'dueno', inicio: 'ya', inversion: 'listo', reto: 'Responder correos', step: 'calificacion' });
  assert.deepEqual(res.body, { ok: true, qualified: true });
  assert.equal(res.meta[0].custom_data.content_name, 'aprende');
  assert.equal(res.agenda[0].linea, undefined);
  assert.equal(res.agenda[0].fuente, undefined);
  assert.equal(res.agenda[0].aplica, 'Soy dueño y en mi propia empresa');
  assert.deepEqual(res.pixels, ['123']);
  assert.equal(res.agenda[0].ip, undefined);
});

test('without the Forth token configured, company events are not sent to the program pixel', async () => {
  const saved = { id: process.env.META_CAPI_TOKEN_EMPRESAS };
  delete process.env.META_CAPI_TOKEN_EMPRESAS;
  try {
    const res = await run({ ...lead, step: 'calificacion' });
    assert.deepEqual(res.body, { ok: true, qualified: true });
    assert.deepEqual(res.pixels, []);
    assert.equal(res.agenda[0].evento_meta, undefined);
  } finally { process.env.META_CAPI_TOKEN_EMPRESAS = saved.id; }
});

test('empresas: la pregunta abierta es opcional', async () => {
  const res = await run({ ...contact, ...empresa, reto: '', linea: 'empresas', step: 'calificacion' });
  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.body, { ok: true, qualified: true });
  const program = await run({ ...contact, aplica: 'dueno', inicio: 'ya', inversion: 'listo', reto: '', step: 'calificacion' });
  assert.equal(program.statusCode, 400);
});
