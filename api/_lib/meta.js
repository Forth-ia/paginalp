const crypto = require('node:crypto');

const GRAPH_VERSION = 'v25.0';
const sha256 = value => crypto.createHash('sha256').update(value).digest('hex');

// person: { email, nombre, telefonoMeta, fbp, fbc, ip, ua }. Los eventos de la web llevan la IP
// y el navegador de la petición; los del panel (system_generated), los que se guardaron con el lead.
function userData(person, req) {
  const email = String(person.email || '').trim().toLowerCase();
  const [first, ...rest] = String(person.nombre || '').trim().toLowerCase().split(/\s+/);
  const data = {
    em: [sha256(email)],
    external_id: [sha256(email)],
    fbp: person.fbp || undefined,
    fbc: person.fbc || undefined
  };
  if (person.telefonoMeta) data.ph = [sha256(person.telefonoMeta)];
  if (first) data.fn = [sha256(first)];
  if (rest.length) data.ln = [sha256(rest.join(' '))];
  const client = req ? clientOf(req) : { ip: person.ip, ua: person.ua };
  data.client_ip_address = client.ip || undefined;
  data.client_user_agent = client.ua || undefined;
  return data;
}

// IP y navegador de quien hace la petición (se guardan con el lead para el Purchase).
function clientOf(req) {
  const headers = (req && req.headers) || {};
  return {
    ip: String(headers['x-forwarded-for'] || headers['x-real-ip'] || '').split(',')[0].trim().slice(0, 64),
    ua: String(headers['user-agent'] || '').slice(0, 400)
  };
}

// Cada línea tiene su pixel: el programa (lucianomusella.com) usa META_PIXEL_ID / META_CAPI_TOKEN
// y empresas (getforth.ai), el pixel "Forth" (1004359055664061, el mismo del navegador) con
// META_CAPI_TOKEN_EMPRESAS. Sin ese token no se manda nada (nunca cae al pixel del programa).
const PIXEL_EMPRESAS = '1004359055664061';
function configFor(linea) {
  const sfx = linea === 'empresas' ? '_EMPRESAS' : '';
  return {
    pixel: process.env['META_PIXEL_ID' + sfx] || (sfx ? PIXEL_EMPRESAS : undefined),
    token: process.env['META_CAPI_TOKEN' + sfx],
    testCode: process.env['META_TEST_EVENT_CODE' + sfx]
  };
}

async function sendEvent({ name, id, person, req, url, custom, linea }) {
  const { pixel, token, testCode } = configFor(linea);
  if (!pixel || !token) throw new Error('meta_not_configured');
  const event = {
    event_name: name,
    event_time: Math.floor(Date.now() / 1000),
    event_id: id,
    action_source: req ? 'website' : 'system_generated',
    user_data: userData(person, req),
    custom_data: custom || undefined
  };
  if (req) event.event_source_url = url || (linea === 'empresas' ? 'https://getforth.ai/agenda/' : 'https://www.lucianomusella.com/aprende');
  const body = { data: [event] };
  // META_TEST_EVENT_CODE(_EMPRESAS) solo se define en Vercel durante una prueba en "Probar eventos".
  if (testCode) body.test_event_code = testCode;
  const response = await fetch(`https://graph.facebook.com/${GRAPH_VERSION}/${pixel}/events?access_token=${encodeURIComponent(token)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(10000)
  });
  if (!response.ok) throw new Error('meta_http_' + response.status);
}

module.exports = { sendEvent, sha256, clientOf };
