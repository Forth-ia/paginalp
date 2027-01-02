const { test } = require('node:test');
const assert = require('node:assert/strict');
const handler = require('../api/resource-lead.js');

process.env.AGENDA_SCRIPT_URL = 'https://script.example/agenda';
process.env.AGENDA_SECRET = 's3cret';

const valid = { nombre: 'Prueba', email: 'prueba@example.com', telefono: '+57 300 000 0000' };
test('Sales Coach requires all fields and confirmed storage before returning the public guide', async () => {
  const original = global.fetch;
  const sent = [];
  let confirmed = true;
  global.fetch = async (_, options) => {
    sent.push(JSON.parse(options.body));
    return { ok: true, json: async () => ({ ok: confirmed }) };
  };
  try {
    const body = { ...valid, resource: 'sales-coach-assistant' };
    for (const field of ['nombre', 'email', 'telefono']) {
      const res = response();
      await handler({ method: 'POST', body: { ...body, [field]: '' } }, res);
      assert.equal(res.statusCode, 400);
    }
    assert.equal(sent.length, 0);
    const res = response();
    await handler({ method: 'POST', body }, res);
    assert.equal(res.statusCode, 200);
    assert.equal(sent[0].fuente, 'ManyChat · Sales Coach Assistant');
    assert.equal(res.body.redirect, '/recursos/sales-coach-assistant/');
    confirmed = false;
    const failed = response();
    await handler({ method: 'POST', body }, failed);
    assert.equal(failed.statusCode, 502);
    assert.equal(failed.body.ok, false);
    assert.equal(failed.body.redirect, undefined);
  } finally { global.fetch = original; }
});
function response() {
  return { headers: {}, statusCode: 200, setHeader(key, value) { this.headers[key] = value; }, status(code) { this.statusCode = code; return this; }, json(body) { this.body = body; return this; } };
}
test('rejects unsupported methods and invalid submissions without contacting the collector', async () => {
  const original = global.fetch;
  global.fetch = () => { throw new Error('Must not contact collector'); };
  try {
    const res = response();
    await handler({ method: 'GET' }, res);
    assert.equal(res.statusCode, 405);
    for (const body of [null, '{', {}, { ...valid, nombre: ' ' }, { ...valid, nombre: '=IMPORTXML()' }, { ...valid, email: 'invalid' }, { ...valid, telefono: '123' }, { ...valid, telefono: 'abc3000000000' }]) {
      const res = response();
      await handler({ method: 'POST', body }, res);
      assert.equal(res.statusCode, 400);
    }
  } finally { global.fetch = original; }
});
test('opens the guide only after confirmed storage and fixes attribution on the server', async () => {
  const original = global.fetch;
  let sent;
  global.fetch = async (_, options) => { sent = JSON.parse(options.body); return { ok: true, json: async () => ({ ok: true }) }; };
  try {
    const res = response();
    await handler({ method: 'POST', body: JSON.stringify({ ...valid, fuente: 'spoofed' }) }, res);
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.redirect, '/recursos/claude-productivity/');
    assert.equal(sent.fuente, 'ManyChat · Claude Productivity');
    assert.equal(sent.telefono, '573000000000');
    assert.equal(res.headers['Cache-Control'], 'no-store');
  } finally { global.fetch = original; }
});
test('does not grant access on collector, network or malformed-response failures', async () => {
  const original = global.fetch;
  try {
    for (const failure of [async () => { throw new Error('offline'); }, async () => ({ ok: false }), async () => ({ ok: true, json: async () => ({ ok: false }) }), async () => ({ ok: true, json: async () => { throw new Error('HTML response'); } })]) {
      global.fetch = failure;
      const res = response();
      await handler({ method: 'POST', body: valid }, res);
      assert.equal(res.statusCode, 502);
      assert.equal(res.body.ok, false);
      assert.equal(res.body.redirect, undefined);
    }
  } finally { global.fetch = original; }
});

test('retries the Google confirmation without sending the lead twice', async () => {
  const original = global.fetch;
  let posts = 0, gets = 0;
  global.fetch = async (url, options) => {
    if (options.method === 'POST') {
      posts++;
      assert.equal(options.redirect, 'manual');
      return { status: 302, headers: new Headers({ location: 'https://script.googleusercontent.com/macros/echo?test=1' }) };
    }
    gets++;
    assert.equal(url, 'https://script.googleusercontent.com/macros/echo?test=1');
    if (gets === 1) throw new Error('Transient connection failure');
    return { ok: true, json: async () => ({ ok: true }) };
  };
  try {
    const res = response();
    await handler({ method: 'POST', body: valid }, res);
    assert.equal(res.statusCode, 200);
    assert.equal(posts, 1);
    assert.equal(gets, 2);
  } finally { global.fetch = original; }
});
test('keeps the guide locked after exhausted confirmation retries', async () => {
  const original = global.fetch;
  let posts = 0, gets = 0;
  global.fetch = async (_, options) => {
    if (options.method === 'POST') {
      posts++;
      return { status: 302, headers: new Headers({ location: 'https://script.googleusercontent.com/macros/echo?test=1' }) };
    }
    gets++;
    return { ok: false, status: 503 };
  };
  try {
    const res = response();
    await handler({ method: 'POST', body: valid }, res);
    assert.equal(res.statusCode, 502);
    assert.equal(res.body.code, 'collector_http_503');
    assert.equal(posts, 1);
    assert.equal(gets, 3);
  } finally { global.fetch = original; }
});
test('rejects a redirect outside Google confirmation service', async () => {
  const original = global.fetch;
  let calls = 0;
  global.fetch = async () => { calls++; return { status: 302, headers: new Headers({ location: 'https://accounts.google.com/login' }) }; };
  try {
    const res = response();
    await handler({ method: 'POST', body: valid }, res);
    assert.equal(res.statusCode, 502);
    assert.equal(res.body.code, 'collector_unexpected_redirect');
    assert.equal(calls, 1);
  } finally { global.fetch = original; }
});

test('attributes Legal leads correctly and opens the Legal guide', async () => {
  const original = global.fetch;
  let sent;
  global.fetch = async (_, options) => { sent = JSON.parse(options.body); return { ok: true, json: async () => ({ ok: true }) }; };
  try {
    const res = response();
    await handler({ method: 'POST', body: { ...valid, resource: 'claude-for-legal', fuente: 'spoofed' } }, res);
    assert.equal(res.statusCode, 200);
    assert.equal(sent.fuente, 'ManyChat · Claude for Legal');
    assert.equal(res.body.redirect, '/recursos/claude-for-legal/');
  } finally { global.fetch = original; }
});
test('rejects unknown resources without saving a lead', async () => {
  const original = global.fetch;
  let called = false;
  global.fetch = async () => { called = true; };
  try {
    for (const resource of ['https://example.com', '../other', '', null, 'constructor']) {
      const res = response();
      await handler({ method: 'POST', body: { ...valid, resource } }, res);
      assert.equal(res.statusCode, 400);
    }
    assert.equal(called, false);
  } finally { global.fetch = original; }
});

test('saves SkillSpector attribution and redirects to the right guide', async () => {
  const original = global.fetch;
  let sent;
  global.fetch = async (_, options) => { sent = JSON.parse(options.body); return { ok: true, json: async () => ({ ok: true }) }; };
  try {
    const res = response();
    await handler({ method: 'POST', body: { ...valid, resource: 'skillspector' } }, res);
    assert.equal(res.statusCode, 200);
    assert.equal(sent.fuente, 'ManyChat · SkillSpector');
    assert.equal(res.body.redirect, '/recursos/skillspector/');
  } finally { global.fetch = original; }
});

test('saves 63 agentes de AI · ECC attribution and redirects to the right guide', async () => {
  const original = global.fetch;
  let sent;
  global.fetch = async (_, options) => { sent = JSON.parse(options.body); return { ok: true, json: async () => ({ ok: true }) }; };
  try {
    const res = response();
    await handler({ method: 'POST', body: { ...valid, resource: 'everything-claude-code' } }, res);
    assert.equal(res.statusCode, 200);
    assert.equal(sent.fuente, 'ManyChat · 63 agentes de AI · ECC');
    assert.equal(res.body.redirect, '/recursos/everything-claude-code/');
  } finally { global.fetch = original; }
});

test('Lead machine requires all fields and confirmed storage before returning the public guide', async () => {
  const original = global.fetch;
  const sent = [];
  let confirmed = true;
  global.fetch = async (_, options) => {
    sent.push(JSON.parse(options.body));
    return { ok: true, json: async () => ({ ok: confirmed }) };
  };
  try {
    const body = { ...valid, resource: 'claude-maquina-de-leads' };
    for (const field of ['nombre', 'email', 'telefono']) {
      const res = response();
      await handler({ method: 'POST', body: { ...body, [field]: '' } }, res);
      assert.equal(res.statusCode, 400);
    }
    assert.equal(sent.length, 0);
    const res = response();
    await handler({ method: 'POST', body }, res);
    assert.equal(res.statusCode, 200);
    assert.equal(sent[0].fuente, 'ManyChat · Convierte Claude en una máquina de leads');
    assert.equal(res.body.redirect, '/recursos/claude-maquina-de-leads/');
    confirmed = false;
    const failed = response();
    await handler({ method: 'POST', body }, failed);
    assert.equal(failed.statusCode, 502);
    assert.equal(failed.body.ok, false);
    assert.equal(failed.body.redirect, undefined);
  } finally { global.fetch = original; }
});

test('La máquina de UNO requires confirmed registration before opening its public guide', async () => {
  const original = global.fetch;
  let sent;
  global.fetch = async (_, options) => { sent = JSON.parse(options.body); return { ok: true, json: async () => ({ ok: true }) }; };
  try {
    const res = response();
    await handler({ method: 'POST', body: { ...valid, resource: 'la-maquina-de-uno' } }, res);
    assert.equal(res.statusCode, 200);
    assert.equal(sent.fuente, 'ManyChat · La máquina de UNO');
    assert.equal(res.body.redirect, '/recursos/la-maquina-de-uno/');
  } finally { global.fetch = original; }
});

test('recovers from transient Google 404 and HTML confirmation without another write', async () => {
  const original = global.fetch;
  let posts = 0, gets = 0;
  global.fetch = async (_, options) => {
    if (options.method === 'POST') {
      posts++;
      return { status: 302, headers: new Headers({ location: 'https://script.googleusercontent.com/macros/echo?test=1' }) };
    }
    gets++;
    assert.equal(options.cache, 'no-store');
    if (gets === 1) return { ok: false, status: 404 };
    if (gets === 2) return { ok: true, json: async () => { throw new SyntaxError('HTML'); } };
    return { ok: true, json: async () => ({ ok: true }) };
  };
  try {
    const res = response();
    await handler({ method: 'POST', body: { ...valid, resource: 'claude-maquina-de-leads' } }, res);
    assert.equal(res.statusCode, 200);
    assert.equal(posts, 1);
    assert.equal(gets, 3);
  } finally { global.fetch = original; }
});

test('a save timeout is not retried and does not grant access', async () => {
  const original = global.fetch;
  let posts = 0;
  global.fetch = async () => { posts++; throw new DOMException('Slow collector', 'TimeoutError'); };
  try {
    const res = response();
    await handler({ method: 'POST', body: valid }, res);
    assert.equal(posts, 1);
    assert.equal(res.statusCode, 502);
    assert.equal(res.body.code, 'collector_timeout');
    assert.equal(res.body.redirect, undefined);
  } finally { global.fetch = original; }
});

test('Claude tricks requires every field and confirmed storage for the ManyChat route', async () => {
  const original = global.fetch;
  let sent, calls = 0, confirmed = true;
  global.fetch = async (_, options) => { calls++; sent = JSON.parse(options.body); return { ok: true, json: async () => ({ ok: confirmed }) }; };
  try {
    const body = { ...valid, resource: '5-trucos-ocultos-claude' };
    for (const field of ['nombre', 'email', 'telefono']) {
      const res = response();
      await handler({ method: 'POST', body: { ...body, [field]: '' } }, res);
      assert.equal(res.statusCode, 400);
      assert.equal(res.body.redirect, undefined);
    }
    assert.equal(calls, 0);
    const success = response();
    await handler({ method: 'POST', body }, success);
    assert.equal(success.statusCode, 200);
    assert.equal(sent.fuente, 'ManyChat · 5 trucos ocultos de Claude: los prompts');
    assert.equal(success.body.redirect, '/recursos/5-trucos-ocultos-claude/');
    confirmed = false;
    const failed = response();
    await handler({ method: 'POST', body }, failed);
    assert.equal(failed.statusCode, 502);
    assert.equal(failed.body.redirect, undefined);
  } finally { global.fetch = original; }
});

test('Dots requires all contact fields and confirmed storage before unlocking', async () => {
  const original = global.fetch;
  const sent = [];
  let confirmed = true;
  global.fetch = async (_, options) => {
    sent.push(JSON.parse(options.body));
    return { ok: true, json: async () => ({ ok: confirmed }) };
  };
  try {
    const body = { ...valid, resource: 'chatgpt-dots', fuente: 'spoofed' };
    for (const field of ['nombre', 'email', 'telefono']) {
      const res = response();
      await handler({ method: 'POST', body: { ...body, [field]: '' } }, res);
      assert.equal(res.statusCode, 400);
    }
    assert.equal(sent.length, 0);
    const success = response();
    await handler({ method: 'POST', body }, success);
    assert.equal(success.statusCode, 200);
    assert.equal(sent[0].fuente, 'ManyChat · ChatGPT Dots');
    assert.equal(success.body.redirect, '/recursos/chatgpt-dots/');
    confirmed = false;
    const failure = response();
    await handler({ method: 'POST', body }, failure);
    assert.equal(failure.statusCode, 502);
    assert.equal(failure.body.ok, false);
    assert.equal(failure.body.redirect, undefined);
  } finally { global.fetch = original; }
});

test('Obscura requires all contact fields and confirmed storage before unlocking', async () => {
  const original = global.fetch;
  const sent = [];
  let confirmed = true;
  global.fetch = async (_, options) => {
    sent.push(JSON.parse(options.body));
    return { ok: true, json: async () => ({ ok: confirmed }) };
  };
  try {
    const body = { ...valid, resource: 'obscura-claude-code', fuente: 'spoofed' };
    for (const field of ['nombre', 'email', 'telefono']) {
      const res = response();
      await handler({ method: 'POST', body: { ...body, [field]: '' } }, res);
      assert.equal(res.statusCode, 400);
    }
    assert.equal(sent.length, 0);
    const success = response();
    await handler({ method: 'POST', body }, success);
    assert.equal(success.statusCode, 200);
    assert.equal(sent[0].fuente, 'ManyChat · Obscura + Claude Code');
    assert.equal(success.body.redirect, '/recursos/obscura-claude-code/');
    confirmed = false;
    const failure = response();
    await handler({ method: 'POST', body }, failure);
    assert.equal(failure.statusCode, 502);
    assert.equal(failure.body.ok, false);
    assert.equal(failure.body.redirect, undefined);
  } finally { global.fetch = original; }
});

test('Mods requires all contact fields and confirmed storage before unlocking', async () => {
  const original = global.fetch;
  const sent = [];
  let confirmed = true;
  global.fetch = async (_, options) => {
    sent.push(JSON.parse(options.body));
    return { ok: true, json: async () => ({ ok: confirmed }) };
  };
  try {
    const body = { ...valid, resource: 'mods-claude-code', fuente: 'spoofed' };
    for (const field of ['nombre', 'email', 'telefono']) {
      const res = response();
      await handler({ method: 'POST', body: { ...body, [field]: '' } }, res);
      assert.equal(res.statusCode, 400);
    }
    assert.equal(sent.length, 0);
    const success = response();
    await handler({ method: 'POST', body }, success);
    assert.equal(success.statusCode, 200);
    assert.equal(sent[0].fuente, 'ManyChat · Mods para Claude Code');
    assert.equal(success.body.redirect, '/recursos/mods-claude-code/');
    confirmed = false;
    const failure = response();
    await handler({ method: 'POST', body }, failure);
    assert.equal(failure.statusCode, 502);
    assert.equal(failure.body.ok, false);
    assert.equal(failure.body.redirect, undefined);
  } finally { global.fetch = original; }
});

test('Roast Room requires all contact fields and confirmed storage before unlocking', async () => {
  const original = global.fetch;
  const sent = [];
  let confirmed = true;
  global.fetch = async (_, options) => {
    sent.push(JSON.parse(options.body));
    return { ok: true, json: async () => ({ ok: confirmed }) };
  };
  try {
    const body = { ...valid, resource: 'roast-room', fuente: 'spoofed' };
    for (const field of ['nombre', 'email', 'telefono']) {
      const res = response();
      await handler({ method: 'POST', body: { ...body, [field]: '' } }, res);
      assert.equal(res.statusCode, 400);
    }
    assert.equal(sent.length, 0);
    const success = response();
    await handler({ method: 'POST', body }, success);
    assert.equal(success.statusCode, 200);
    assert.equal(sent[0].fuente, 'ManyChat · Roast Room');
    assert.equal(success.body.redirect, '/recursos/roast-room/');
    confirmed = false;
    const failure = response();
    await handler({ method: 'POST', body }, failure);
    assert.equal(failure.statusCode, 502);
    assert.equal(failure.body.ok, false);
    assert.equal(failure.body.redirect, undefined);
  } finally { global.fetch = original; }
});
test('sends ManyChat leads to the central sheet as organic leads', async () => {
  const original = global.fetch;
  let call;
  global.fetch = async (url, options) => { call = { url, body: JSON.parse(options.body) }; return { ok: true, json: async () => ({ ok: true }) }; };
  try {
    const res = response();
    await handler({ method: 'POST', body: { ...valid, resource: 'roast-room' } }, res);
    assert.equal(res.statusCode, 200);
    assert.equal(call.url, 'https://script.example/agenda');
    assert.equal(call.body.action, 'organico');
    assert.equal(call.body.secret, 's3cret');
    assert.equal(call.body.recurso, 'Roast Room');
    assert.equal(call.body.fuente, 'ManyChat · Roast Room');
  } finally { global.fetch = original; }
});

test('Alternativa a Adobe con Claude requires all contact fields and confirmed storage before unlocking', async () => {
  const original = global.fetch;
  const sent = [];
  let confirmed = true;
  global.fetch = async (_, options) => {
    sent.push(JSON.parse(options.body));
    return { ok: true, json: async () => ({ ok: confirmed }) };
  };
  try {
    const body = { ...valid, resource: 'alternativa-adobe-craft', fuente: 'spoofed' };
    for (const field of ['nombre', 'email', 'telefono']) {
      const res = response();
      await handler({ method: 'POST', body: { ...body, [field]: '' } }, res);
      assert.equal(res.statusCode, 400);
    }
    assert.equal(sent.length, 0);
    const success = response();
    await handler({ method: 'POST', body }, success);
    assert.equal(success.statusCode, 200);
    assert.equal(sent[0].fuente, 'ManyChat · Alternativa a Adobe con Claude');
    assert.equal(success.body.redirect, '/recursos/alternativa-adobe-craft/');
    confirmed = false;
    const failure = response();
    await handler({ method: 'POST', body }, failure);
    assert.equal(failure.statusCode, 502);
    assert.equal(failure.body.ok, false);
    assert.equal(failure.body.redirect, undefined);
  } finally { global.fetch = original; }
});

test('Video explicativo con HyperFrames requires all contact fields and confirmed storage before unlocking', async () => {
  const original = global.fetch;
  const sent = [];
  let confirmed = true;
  global.fetch = async (_, options) => {
    sent.push(JSON.parse(options.body));
    return { ok: true, json: async () => ({ ok: confirmed }) };
  };
  try {
    const body = { ...valid, resource: 'video-explicativo-hyperframes', fuente: 'spoofed' };
    for (const field of ['nombre', 'email', 'telefono']) {
      const res = response();
      await handler({ method: 'POST', body: { ...body, [field]: '' } }, res);
      assert.equal(res.statusCode, 400);
    }
    assert.equal(sent.length, 0);
    const success = response();
    await handler({ method: 'POST', body }, success);
    assert.equal(success.statusCode, 200);
    assert.equal(sent[0].fuente, 'ManyChat · Video explicativo con HyperFrames');
    assert.equal(success.body.redirect, '/recursos/video-explicativo-hyperframes/');
    confirmed = false;
    const failure = response();
    await handler({ method: 'POST', body }, failure);
    assert.equal(failure.statusCode, 502);
    assert.equal(failure.body.ok, false);
    assert.equal(failure.body.redirect, undefined);
  } finally { global.fetch = original; }
});

test('keeps the ManyChat link UTMs so we know which reel brought the lead', async () => {
  const original = global.fetch;
  let call;
  global.fetch = async (url, options) => { call = JSON.parse(options.body); return { ok: true, json: async () => ({ ok: true }) }; };
  try {
    const res = response();
    await handler({ method: 'POST', body: { ...valid, resource: 'roast-room', utm: { utm_source: 'instagram', utm_content: 'reel-28oct', utm_term: '=HACK()', otro: 'x' } } }, res);
    assert.equal(res.statusCode, 200);
    assert.deepEqual(call.utm, { utm_source: 'instagram', utm_content: 'reel-28oct' });
  } finally { global.fetch = original; }
});

test('AI Index 2026 de Stanford requires all contact fields and confirmed storage before unlocking', async () => {
  const original = global.fetch;
  const sent = [];
  let confirmed = true;
  global.fetch = async (_, options) => {
    sent.push(JSON.parse(options.body));
    return { ok: true, json: async () => ({ ok: confirmed }) };
  };
  try {
    const body = { ...valid, resource: 'stanford-ai-index-2026', fuente: 'spoofed' };
    for (const field of ['nombre', 'email', 'telefono']) {
      const res = response();
      await handler({ method: 'POST', body: { ...body, [field]: '' } }, res);
      assert.equal(res.statusCode, 400);
    }
    assert.equal(sent.length, 0);
    const success = response();
    await handler({ method: 'POST', body }, success);
    assert.equal(success.statusCode, 200);
    assert.equal(sent[0].fuente, 'ManyChat · AI Index 2026 de Stanford');
    assert.equal(success.body.redirect, '/recursos/stanford-ai-index-2026/');
    confirmed = false;
    const failure = response();
    await handler({ method: 'POST', body }, failure);
    assert.equal(failure.statusCode, 502);
    assert.equal(failure.body.ok, false);
    assert.equal(failure.body.redirect, undefined);
  } finally { global.fetch = original; }
});

test('keeps the ManyChat link UTMs so we know which reel brought the lead', async () => {
  const original = global.fetch;
  let call;
  global.fetch = async (url, options) => { call = JSON.parse(options.body); return { ok: true, json: async () => ({ ok: true }) }; };
  try {
    const res = response();
    await handler({ method: 'POST', body: { ...valid, resource: 'roast-room', utm: { utm_source: 'instagram', utm_content: 'reel-28oct', utm_term: '=HACK()', otro: 'x' } } }, res);
    assert.equal(res.statusCode, 200);
    assert.deepEqual(call.utm, { utm_source: 'instagram', utm_content: 'reel-28oct' });
  } finally { global.fetch = original; }
});

test('4 MCPs que convierten a Claude en un agente real requires all contact fields and confirmed storage before unlocking', async () => {
  const original = global.fetch;
  const sent = [];
  let confirmed = true;
  global.fetch = async (_, options) => {
    sent.push(JSON.parse(options.body));
    return { ok: true, json: async () => ({ ok: confirmed }) };
  };
  try {
    const body = { ...valid, resource: '4-mcps-agente-real', fuente: 'spoofed' };
    for (const field of ['nombre', 'email', 'telefono']) {
      const res = response();
      await handler({ method: 'POST', body: { ...body, [field]: '' } }, res);
      assert.equal(res.statusCode, 400);
    }
    assert.equal(sent.length, 0);
    const success = response();
    await handler({ method: 'POST', body }, success);
    assert.equal(success.statusCode, 200);
    assert.equal(sent[0].fuente, 'ManyChat · 4 MCPs que convierten a Claude en un agente real');
    assert.equal(success.body.redirect, '/recursos/4-mcps-agente-real/');
    confirmed = false;
    const failure = response();
    await handler({ method: 'POST', body }, failure);
    assert.equal(failure.statusCode, 502);
    assert.equal(failure.body.ok, false);
    assert.equal(failure.body.redirect, undefined);
  } finally { global.fetch = original; }
});

test('keeps the ManyChat link UTMs so we know which reel brought the lead', async () => {
  const original = global.fetch;
  let call;
  global.fetch = async (url, options) => { call = JSON.parse(options.body); return { ok: true, json: async () => ({ ok: true }) }; };
  try {
    const res = response();
    await handler({ method: 'POST', body: { ...valid, resource: 'roast-room', utm: { utm_source: 'instagram', utm_content: 'reel-28oct', utm_term: '=HACK()', otro: 'x' } } }, res);
    assert.equal(res.statusCode, 200);
    assert.deepEqual(call.utm, { utm_source: 'instagram', utm_content: 'reel-28oct' });
  } finally { global.fetch = original; }
});

test('Skill Debrief en Claude (Notion + Google Calendar) requires all contact fields and confirmed storage before unlocking', async () => {
  const original = global.fetch;
  const sent = [];
  let confirmed = true;
  global.fetch = async (_, options) => {
    sent.push(JSON.parse(options.body));
    return { ok: true, json: async () => ({ ok: confirmed }) };
  };
  try {
    const body = { ...valid, resource: 'skill-debrief-claude', fuente: 'spoofed' };
    for (const field of ['nombre', 'email', 'telefono']) {
      const res = response();
      await handler({ method: 'POST', body: { ...body, [field]: '' } }, res);
      assert.equal(res.statusCode, 400);
    }
    assert.equal(sent.length, 0);
    const success = response();
    await handler({ method: 'POST', body }, success);
    assert.equal(success.statusCode, 200);
    assert.equal(sent[0].fuente, 'ManyChat · Skill Debrief en Claude (Notion + Google Calendar)');
    assert.equal(success.body.redirect, '/recursos/skill-debrief-claude/');
    confirmed = false;
    const failure = response();
    await handler({ method: 'POST', body }, failure);
    assert.equal(failure.statusCode, 502);
    assert.equal(failure.body.ok, false);
    assert.equal(failure.body.redirect, undefined);
  } finally { global.fetch = original; }
});

test('keeps the ManyChat link UTMs so we know which reel brought the lead', async () => {
  const original = global.fetch;
  let call;
  global.fetch = async (url, options) => { call = JSON.parse(options.body); return { ok: true, json: async () => ({ ok: true }) }; };
  try {
    const res = response();
    await handler({ method: 'POST', body: { ...valid, resource: 'roast-room', utm: { utm_source: 'instagram', utm_content: 'reel-28oct', utm_term: '=HACK()', otro: 'x' } } }, res);
    assert.equal(res.statusCode, 200);
    assert.deepEqual(call.utm, { utm_source: 'instagram', utm_content: 'reel-28oct' });
  } finally { global.fetch = original; }
});

test('Skill de escritura para LinkedIn requires all contact fields and confirmed storage before unlocking', async () => {
  const original = global.fetch;
  const sent = [];
  let confirmed = true;
  global.fetch = async (_, options) => {
    sent.push(JSON.parse(options.body));
    return { ok: true, json: async () => ({ ok: confirmed }) };
  };
  try {
    const body = { ...valid, resource: 'skill-escritura-linkedin', fuente: 'spoofed' };
    for (const field of ['nombre', 'email', 'telefono']) {
      const res = response();
      await handler({ method: 'POST', body: { ...body, [field]: '' } }, res);
      assert.equal(res.statusCode, 400);
    }
    assert.equal(sent.length, 0);
    const success = response();
    await handler({ method: 'POST', body }, success);
    assert.equal(success.statusCode, 200);
    assert.equal(sent[0].fuente, 'ManyChat · Skill de escritura para LinkedIn');
    assert.equal(success.body.redirect, '/recursos/skill-escritura-linkedin/');
    confirmed = false;
    const failure = response();
    await handler({ method: 'POST', body }, failure);
    assert.equal(failure.statusCode, 502);
    assert.equal(failure.body.ok, false);
    assert.equal(failure.body.redirect, undefined);
  } finally { global.fetch = original; }
});

test('keeps the ManyChat link UTMs so we know which reel brought the lead', async () => {
  const original = global.fetch;
  let call;
  global.fetch = async (url, options) => { call = JSON.parse(options.body); return { ok: true, json: async () => ({ ok: true }) }; };
  try {
    const res = response();
    await handler({ method: 'POST', body: { ...valid, resource: 'roast-room', utm: { utm_source: 'instagram', utm_content: 'reel-28oct', utm_term: '=HACK()', otro: 'x' } } }, res);
    assert.equal(res.statusCode, 200);
    assert.deepEqual(call.utm, { utm_source: 'instagram', utm_content: 'reel-28oct' });
  } finally { global.fetch = original; }
});

test('AI Stack de Tyler Denk (beehiiv) requires all contact fields and confirmed storage before unlocking', async () => {
  const original = global.fetch;
  const sent = [];
  let confirmed = true;
  global.fetch = async (_, options) => {
    sent.push(JSON.parse(options.body));
    return { ok: true, json: async () => ({ ok: confirmed }) };
  };
  try {
    const body = { ...valid, resource: 'ai-stack-tyler-denk', fuente: 'spoofed' };
    for (const field of ['nombre', 'email', 'telefono']) {
      const res = response();
      await handler({ method: 'POST', body: { ...body, [field]: '' } }, res);
      assert.equal(res.statusCode, 400);
    }
    assert.equal(sent.length, 0);
    const success = response();
    await handler({ method: 'POST', body }, success);
    assert.equal(success.statusCode, 200);
    assert.equal(sent[0].fuente, 'ManyChat · AI Stack de Tyler Denk (beehiiv)');
    assert.equal(success.body.redirect, '/recursos/ai-stack-tyler-denk/');
    confirmed = false;
    const failure = response();
    await handler({ method: 'POST', body }, failure);
    assert.equal(failure.statusCode, 502);
    assert.equal(failure.body.ok, false);
    assert.equal(failure.body.redirect, undefined);
  } finally { global.fetch = original; }
});

test('keeps the ManyChat link UTMs so we know which reel brought the lead', async () => {
  const original = global.fetch;
  let call;
  global.fetch = async (url, options) => { call = JSON.parse(options.body); return { ok: true, json: async () => ({ ok: true }) }; };
  try {
    const res = response();
    await handler({ method: 'POST', body: { ...valid, resource: 'roast-room', utm: { utm_source: 'instagram', utm_content: 'reel-28oct', utm_term: '=HACK()', otro: 'x' } } }, res);
    assert.equal(res.statusCode, 200);
    assert.deepEqual(call.utm, { utm_source: 'instagram', utm_content: 'reel-28oct' });
  } finally { global.fetch = original; }
});

test('Tu primer REPO con GitHub requires all contact fields and confirmed storage before unlocking', async () => {
  const original = global.fetch;
  const sent = [];
  let confirmed = true;
  global.fetch = async (_, options) => {
    sent.push(JSON.parse(options.body));
    return { ok: true, json: async () => ({ ok: confirmed }) };
  };
  try {
    const body = { ...valid, resource: 'github-primer-repo', fuente: 'spoofed' };
    for (const field of ['nombre', 'email', 'telefono']) {
      const res = response();
      await handler({ method: 'POST', body: { ...body, [field]: '' } }, res);
      assert.equal(res.statusCode, 400);
    }
    assert.equal(sent.length, 0);
    const success = response();
    await handler({ method: 'POST', body }, success);
    assert.equal(success.statusCode, 200);
    assert.equal(sent[0].fuente, 'ManyChat · Tu primer REPO con GitHub');
    assert.equal(success.body.redirect, '/recursos/github-primer-repo/');
    confirmed = false;
    const failure = response();
    await handler({ method: 'POST', body }, failure);
    assert.equal(failure.statusCode, 502);
    assert.equal(failure.body.ok, false);
    assert.equal(failure.body.redirect, undefined);
  } finally { global.fetch = original; }
});

test('Anuncios UGC con Claude Code y Arcads requires all contact fields and confirmed storage before unlocking', async () => {
  const original = global.fetch;
  const sent = [];
  let confirmed = true;
  global.fetch = async (_, options) => {
    sent.push(JSON.parse(options.body));
    return { ok: true, json: async () => ({ ok: confirmed }) };
  };
  try {
    const body = { ...valid, resource: 'ugc-arcads-claude-code', fuente: 'spoofed' };
    for (const field of ['nombre', 'email', 'telefono']) {
      const res = response();
      await handler({ method: 'POST', body: { ...body, [field]: '' } }, res);
      assert.equal(res.statusCode, 400);
    }
    assert.equal(sent.length, 0);
    const success = response();
    await handler({ method: 'POST', body }, success);
    assert.equal(success.statusCode, 200);
    assert.equal(sent[0].fuente, 'ManyChat · Anuncios UGC con Claude Code y Arcads');
    assert.equal(success.body.redirect, '/recursos/ugc-arcads-claude-code/');
    confirmed = false;
    const failure = response();
    await handler({ method: 'POST', body }, failure);
    assert.equal(failure.statusCode, 502);
    assert.equal(failure.body.ok, false);
    assert.equal(failure.body.redirect, undefined);
  } finally { global.fetch = original; }
});

test('Claude + Firecrawl requires all contact fields and confirmed storage before unlocking', async () => {
  const original = global.fetch;
  const sent = [];
  let confirmed = true;
  global.fetch = async (_, options) => {
    sent.push(JSON.parse(options.body));
    return { ok: true, json: async () => ({ ok: confirmed }) };
  };
  try {
    const body = { ...valid, resource: 'firecrawl-claude', fuente: 'spoofed' };
    for (const field of ['nombre', 'email', 'telefono']) {
      const res = response();
      await handler({ method: 'POST', body: { ...body, [field]: '' } }, res);
      assert.equal(res.statusCode, 400);
    }
    assert.equal(sent.length, 0);
    const success = response();
    await handler({ method: 'POST', body }, success);
    assert.equal(success.statusCode, 200);
    assert.equal(sent[0].fuente, 'ManyChat · Claude + Firecrawl');
    assert.equal(success.body.redirect, '/recursos/firecrawl-claude/');
    confirmed = false;
    const failure = response();
    await handler({ method: 'POST', body }, failure);
    assert.equal(failure.statusCode, 502);
    assert.equal(failure.body.ok, false);
    assert.equal(failure.body.redirect, undefined);
  } finally { global.fetch = original; }
});

test('120 apps para construir con IA requires all contact fields and confirmed storage before unlocking', async () => {
  const original = global.fetch;
  const sent = [];
  let confirmed = true;
  global.fetch = async (_, options) => {
    sent.push(JSON.parse(options.body));
    return { ok: true, json: async () => ({ ok: confirmed }) };
  };
  try {
    const body = { ...valid, resource: '120-apps-con-ia', fuente: 'spoofed' };
    for (const field of ['nombre', 'email', 'telefono']) {
      const res = response();
      await handler({ method: 'POST', body: { ...body, [field]: '' } }, res);
      assert.equal(res.statusCode, 400);
    }
    assert.equal(sent.length, 0);
    const success = response();
    await handler({ method: 'POST', body }, success);
    assert.equal(success.statusCode, 200);
    assert.equal(sent[0].fuente, 'ManyChat · 120 apps para construir con IA');
    assert.equal(success.body.redirect, '/recursos/120-apps-con-ia/');
    confirmed = false;
    const failure = response();
    await handler({ method: 'POST', body }, failure);
    assert.equal(failure.statusCode, 502);
    assert.equal(failure.body.ok, false);
    assert.equal(failure.body.redirect, undefined);
  } finally { global.fetch = original; }
});

test('5 MCPs para Claude requires all contact fields and confirmed storage before unlocking', async () => {
  const original = global.fetch;
  const sent = [];
  let confirmed = true;
  global.fetch = async (_, options) => {
    sent.push(JSON.parse(options.body));
    return { ok: true, json: async () => ({ ok: confirmed }) };
  };
  try {
    const body = { ...valid, resource: '5-mcps-claude', fuente: 'spoofed' };
    for (const field of ['nombre', 'email', 'telefono']) {
      const res = response();
      await handler({ method: 'POST', body: { ...body, [field]: '' } }, res);
      assert.equal(res.statusCode, 400);
    }
    assert.equal(sent.length, 0);
    const success = response();
    await handler({ method: 'POST', body }, success);
    assert.equal(success.statusCode, 200);
    assert.equal(sent[0].fuente, 'ManyChat · 5 MCPs que vuelven a Claude un agente');
    assert.equal(success.body.redirect, '/recursos/5-mcps-claude/');
    confirmed = false;
    const failure = response();
    await handler({ method: 'POST', body }, failure);
    assert.equal(failure.statusCode, 502);
    assert.equal(failure.body.ok, false);
    assert.equal(failure.body.redirect, undefined);
  } finally { global.fetch = original; }
});

test('Gestión de archivos con AI requires all contact fields and confirmed storage before unlocking', async () => {
  const original = global.fetch;
  const sent = [];
  let confirmed = true;
  global.fetch = async (_, options) => {
    sent.push(JSON.parse(options.body));
    return { ok: true, json: async () => ({ ok: confirmed }) };
  };
  try {
    const body = { ...valid, resource: 'gestion-archivos-ia', fuente: 'spoofed' };
    for (const field of ['nombre', 'email', 'telefono']) {
      const res = response();
      await handler({ method: 'POST', body: { ...body, [field]: '' } }, res);
      assert.equal(res.statusCode, 400);
    }
    assert.equal(sent.length, 0);
    const success = response();
    await handler({ method: 'POST', body }, success);
    assert.equal(success.statusCode, 200);
    assert.equal(sent[0].fuente, 'ManyChat · Gestión de archivos con AI');
    assert.equal(success.body.redirect, '/recursos/gestion-archivos-ia/');
    confirmed = false;
    const failure = response();
    await handler({ method: 'POST', body }, failure);
    assert.equal(failure.statusCode, 502);
    assert.equal(failure.body.ok, false);
    assert.equal(failure.body.redirect, undefined);
  } finally { global.fetch = original; }
});

test('Virality Predictor de Higgsfield requires all contact fields and confirmed storage before unlocking', async () => {
  const original = global.fetch;
  const sent = [];
  let confirmed = true;
  global.fetch = async (_, options) => {
    sent.push(JSON.parse(options.body));
    return { ok: true, json: async () => ({ ok: confirmed }) };
  };
  try {
    const body = { ...valid, resource: 'virality-predictor-higgsfield', fuente: 'spoofed' };
    for (const field of ['nombre', 'email', 'telefono']) {
      const res = response();
      await handler({ method: 'POST', body: { ...body, [field]: '' } }, res);
      assert.equal(res.statusCode, 400);
    }
    assert.equal(sent.length, 0);
    const success = response();
    await handler({ method: 'POST', body }, success);
    assert.equal(success.statusCode, 200);
    assert.equal(sent[0].fuente, 'ManyChat · Virality Predictor de Higgsfield + Claude');
    assert.equal(success.body.redirect, '/recursos/virality-predictor-higgsfield/');
    confirmed = false;
    const failure = response();
    await handler({ method: 'POST', body }, failure);
    assert.equal(failure.statusCode, 502);
    assert.equal(failure.body.ok, false);
    assert.equal(failure.body.redirect, undefined);
  } finally { global.fetch = original; }
});

test('Presentaciones con Claude + Lovable requires all contact fields and confirmed storage before unlocking', async () => {
  const original = global.fetch;
  const sent = [];
  let confirmed = true;
  global.fetch = async (_, options) => {
    sent.push(JSON.parse(options.body));
    return { ok: true, json: async () => ({ ok: confirmed }) };
  };
  try {
    const body = { ...valid, resource: 'presentaciones-claude-lovable', fuente: 'spoofed' };
    for (const field of ['nombre', 'email', 'telefono']) {
      const res = response();
      await handler({ method: 'POST', body: { ...body, [field]: '' } }, res);
      assert.equal(res.statusCode, 400);
    }
    assert.equal(sent.length, 0);
    const success = response();
    await handler({ method: 'POST', body }, success);
    assert.equal(success.statusCode, 200);
    assert.equal(sent[0].fuente, 'ManyChat · Cómo crear presentaciones increíbles con Claude + Lovable');
    assert.equal(success.body.redirect, '/recursos/presentaciones-claude-lovable/');
    confirmed = false;
    const failure = response();
    await handler({ method: 'POST', body }, failure);
    assert.equal(failure.statusCode, 502);
    assert.equal(failure.body.ok, false);
    assert.equal(failure.body.redirect, undefined);
  } finally { global.fetch = original; }
});

test('Jev para analizar anuncios requires all contact fields and confirmed storage before unlocking', async () => {
  const original = global.fetch;
  const sent = [];
  let confirmed = true;
  global.fetch = async (_, options) => {
    sent.push(JSON.parse(options.body));
    return { ok: true, json: async () => ({ ok: confirmed }) };
  };
  try {
    const body = { ...valid, resource: 'jev-analizar-anuncios-competencia', fuente: 'spoofed' };
    for (const field of ['nombre', 'email', 'telefono']) {
      const res = response();
      await handler({ method: 'POST', body: { ...body, [field]: '' } }, res);
      assert.equal(res.statusCode, 400);
    }
    assert.equal(sent.length, 0);
    const success = response();
    await handler({ method: 'POST', body }, success);
    assert.equal(success.statusCode, 200);
    assert.equal(sent[0].fuente, 'ManyChat · Cómo usar Jev para analizar los anuncios de tu competencia');
    assert.equal(success.body.redirect, '/recursos/jev-analizar-anuncios-competencia/');
    confirmed = false;
    const failure = response();
    await handler({ method: 'POST', body }, failure);
    assert.equal(failure.statusCode, 502);
    assert.equal(failure.body.ok, false);
    assert.equal(failure.body.redirect, undefined);
  } finally { global.fetch = original; }
});

test('3 automatizaciones para recuperar tiempo requires all contact fields and confirmed storage before unlocking', async () => {
  const original = global.fetch;
  const sent = [];
  let confirmed = true;
  global.fetch = async (_, options) => {
    sent.push(JSON.parse(options.body));
    return { ok: true, json: async () => ({ ok: confirmed }) };
  };
  try {
    const body = { ...valid, resource: '3-automatizaciones-recuperar-tiempo', fuente: 'spoofed' };
    for (const field of ['nombre', 'email', 'telefono']) {
      const res = response();
      await handler({ method: 'POST', body: { ...body, [field]: '' } }, res);
      assert.equal(res.statusCode, 400);
    }
    assert.equal(sent.length, 0);
    const success = response();
    await handler({ method: 'POST', body }, success);
    assert.equal(success.statusCode, 200);
    assert.equal(sent[0].fuente, 'ManyChat · 3 automatizaciones para recuperar tiempo');
    assert.equal(success.body.redirect, '/recursos/3-automatizaciones-recuperar-tiempo/');
    confirmed = false;
    const failure = response();
    await handler({ method: 'POST', body }, failure);
    assert.equal(failure.statusCode, 502);
    assert.equal(failure.body.ok, false);
    assert.equal(failure.body.redirect, undefined);
  } finally { global.fetch = original; }
});

test('Skills de marketing para Claude requires all contact fields and confirmed storage before unlocking', async () => {
  const original = global.fetch;
  const sent = [];
  let confirmed = true;
  global.fetch = async (_, options) => {
    sent.push(JSON.parse(options.body));
    return { ok: true, json: async () => ({ ok: confirmed }) };
  };
  try {
    const body = { ...valid, resource: 'skills-marketing-claude', fuente: 'spoofed' };
    for (const field of ['nombre', 'email', 'telefono']) {
      const res = response();
      await handler({ method: 'POST', body: { ...body, [field]: '' } }, res);
      assert.equal(res.statusCode, 400);
    }
    assert.equal(sent.length, 0);
    const success = response();
    await handler({ method: 'POST', body }, success);
    assert.equal(success.statusCode, 200);
    assert.equal(sent[0].fuente, 'ManyChat · 6 habilidades que hacen de Claude un genio del Marketing');
    assert.equal(success.body.redirect, '/recursos/skills-marketing-claude/');
    confirmed = false;
    const failure = response();
    await handler({ method: 'POST', body }, failure);
    assert.equal(failure.statusCode, 502);
    assert.equal(failure.body.ok, false);
    assert.equal(failure.body.redirect, undefined);
  } finally { global.fetch = original; }
});

test('Oficina virtual requires all contact fields and confirmed storage before unlocking', async () => {
  const original = global.fetch;
  const sent = [];
  let confirmed = true;
  global.fetch = async (_, options) => {
    sent.push(JSON.parse(options.body));
    return { ok: true, json: async () => ({ ok: confirmed }) };
  };
  try {
    const body = { ...valid, resource: 'oficina-virtual-claude-code', fuente: 'spoofed' };
    for (const field of ['nombre', 'email', 'telefono']) {
      const res = response();
      await handler({ method: 'POST', body: { ...body, [field]: '' } }, res);
      assert.equal(res.statusCode, 400);
    }
    assert.equal(sent.length, 0);
    const success = response();
    await handler({ method: 'POST', body }, success);
    assert.equal(success.statusCode, 200);
    assert.equal(sent[0].fuente, 'ManyChat · Cómo crear tu propia oficina virtual');
    assert.equal(success.body.redirect, '/recursos/oficina-virtual-claude-code/');
    confirmed = false;
    const failure = response();
    await handler({ method: 'POST', body }, failure);
    assert.equal(failure.statusCode, 502);
    assert.equal(failure.body.ok, false);
    assert.equal(failure.body.redirect, undefined);
  } finally { global.fetch = original; }
});

test('Diseño web con Claude requires all contact fields and confirmed storage before unlocking', async () => {
  const original = global.fetch;
  const sent = [];
  let confirmed = true;
  global.fetch = async (_, options) => {
    sent.push(JSON.parse(options.body));
    return { ok: true, json: async () => ({ ok: confirmed }) };
  };
  try {
    const body = { ...valid, resource: 'diseno-web-claude', fuente: 'spoofed' };
    for (const field of ['nombre', 'email', 'telefono']) {
      const res = response();
      await handler({ method: 'POST', body: { ...body, [field]: '' } }, res);
      assert.equal(res.statusCode, 400);
    }
    assert.equal(sent.length, 0);
    const success = response();
    await handler({ method: 'POST', body }, success);
    assert.equal(success.statusCode, 200);
    assert.equal(sent[0].fuente, 'ManyChat · Diseño Web con Claude: Los 3 Recursos que Eliminan los Resultados Genéricos');
    assert.equal(success.body.redirect, '/recursos/diseno-web-claude/');
    confirmed = false;
    const failure = response();
    await handler({ method: 'POST', body }, failure);
    assert.equal(failure.statusCode, 502);
    assert.equal(failure.body.ok, false);
    assert.equal(failure.body.redirect, undefined);
  } finally { global.fetch = original; }
});

test('Small Business con Claude requires all contact fields and confirmed storage before unlocking', async () => {
  const original = global.fetch;
  const sent = [];
  let confirmed = true;
  global.fetch = async (_, options) => {
    sent.push(JSON.parse(options.body));
    return { ok: true, json: async () => ({ ok: confirmed }) };
  };
  try {
    const body = { ...valid, resource: 'small-business-claude', fuente: 'spoofed' };
    for (const field of ['nombre', 'email', 'telefono']) {
      const res = response();
      await handler({ method: 'POST', body: { ...body, [field]: '' } }, res);
      assert.equal(res.statusCode, 400);
    }
    assert.equal(sent.length, 0);
    const success = response();
    await handler({ method: 'POST', body }, success);
    assert.equal(success.statusCode, 200);
    assert.equal(sent[0].fuente, 'ManyChat · Small Business: El plugin de Claude que gestiona tu negocio completo');
    assert.equal(success.body.redirect, '/recursos/small-business-claude/');
    confirmed = false;
    const failure = response();
    await handler({ method: 'POST', body }, failure);
    assert.equal(failure.statusCode, 502);
    assert.equal(failure.body.ok, false);
    assert.equal(failure.body.redirect, undefined);
  } finally { global.fetch = original; }
});

test('Los 3 sistemas de IA requires all contact fields and confirmed storage before unlocking', async () => {
  const original = global.fetch;
  const sent = [];
  let confirmed = true;
  global.fetch = async (_, options) => {
    sent.push(JSON.parse(options.body));
    return { ok: true, json: async () => ({ ok: confirmed }) };
  };
  try {
    const body = { ...valid, resource: '3-sistemas-ia-contenido', fuente: 'spoofed' };
    for (const field of ['nombre', 'email', 'telefono']) {
      const res = response();
      await handler({ method: 'POST', body: { ...body, [field]: '' } }, res);
      assert.equal(res.statusCode, 400);
    }
    assert.equal(sent.length, 0);
    const success = response();
    await handler({ method: 'POST', body }, success);
    assert.equal(success.statusCode, 200);
    assert.equal(sent[0].fuente, 'ManyChat · Los 3 sistemas de IA que tienes que construir');
    assert.equal(success.body.redirect, '/recursos/3-sistemas-ia-contenido/');
    confirmed = false;
    const failure = response();
    await handler({ method: 'POST', body }, failure);
    assert.equal(failure.statusCode, 502);
    assert.equal(failure.body.ok, false);
    assert.equal(failure.body.redirect, undefined);
  } finally { global.fetch = original; }
});

test('Los 5 agentes de Meta Ads requires all contact fields and confirmed storage before unlocking', async () => {
  const original = global.fetch;
  const sent = [];
  let confirmed = true;
  global.fetch = async (_, options) => {
    sent.push(JSON.parse(options.body));
    return { ok: true, json: async () => ({ ok: confirmed }) };
  };
  try {
    const body = { ...valid, resource: '5-agentes-meta-ads', fuente: 'spoofed' };
    for (const field of ['nombre', 'email', 'telefono']) {
      const res = response();
      await handler({ method: 'POST', body: { ...body, [field]: '' } }, res);
      assert.equal(res.statusCode, 400);
    }
    assert.equal(sent.length, 0);
    const success = response();
    await handler({ method: 'POST', body }, success);
    assert.equal(success.statusCode, 200);
    assert.equal(sent[0].fuente, 'ManyChat · El prompt de los 5 agentes que vigilan tu pauta');
    assert.equal(success.body.redirect, '/recursos/5-agentes-meta-ads/');
    confirmed = false;
    const failure = response();
    await handler({ method: 'POST', body }, failure);
    assert.equal(failure.statusCode, 502);
    assert.equal(failure.body.ok, false);
    assert.equal(failure.body.redirect, undefined);
  } finally { global.fetch = original; }
});

test('Second Brain Obsidian requires all contact fields and confirmed storage before unlocking', async () => {
  const original = global.fetch;
  const sent = [];
  let confirmed = true;
  global.fetch = async (_, options) => {
    sent.push(JSON.parse(options.body));
    return { ok: true, json: async () => ({ ok: confirmed }) };
  };
  try {
    const body = { ...valid, resource: 'second-brain-obsidian-claude', fuente: 'spoofed', perfil: 'dueno' };
    for (const field of ['nombre', 'email', 'telefono', 'perfil']) {
      const res = response();
      await handler({ method: 'POST', body: { ...body, [field]: '' } }, res);
      assert.equal(res.statusCode, 400);
    }
    assert.equal(sent.length, 0);
    const success = response();
    await handler({ method: 'POST', body }, success);
    assert.equal(success.statusCode, 200);
    assert.equal(sent[0].fuente, 'ManyChat · Obsidian + Nexus + Claude: Construye un Second Brain que realmente recuerda tu trabajo');
    assert.equal(sent[0].perfil, 'Dueño de negocio');
    assert.equal(success.body.redirect, '/recursos/second-brain-obsidian-claude/');
    confirmed = false;
    const failure = response();
    await handler({ method: 'POST', body }, failure);
    assert.equal(failure.statusCode, 502);
    assert.equal(failure.body.ok, false);
    assert.equal(failure.body.redirect, undefined);
  } finally { global.fetch = original; }
});

test('Seguimiento de leads con IA requires all contact fields and confirmed storage before unlocking', async () => {
  const original = global.fetch;
  const sent = [];
  let confirmed = true;
  global.fetch = async (_, options) => {
    sent.push(JSON.parse(options.body));
    return { ok: true, json: async () => ({ ok: confirmed }) };
  };
  try {
    const body = { ...valid, resource: 'seguimiento-leads-ia', fuente: 'spoofed' };
    for (const field of ['nombre', 'email', 'telefono']) {
      const res = response();
      await handler({ method: 'POST', body: { ...body, [field]: '' } }, res);
      assert.equal(res.statusCode, 400);
    }
    assert.equal(sent.length, 0);
    const success = response();
    await handler({ method: 'POST', body }, success);
    assert.equal(success.statusCode, 200);
    assert.equal(sent[0].fuente, 'ManyChat · Cómo automatizar el seguimiento de tus leads con IA (sistema de 14 días)');
    assert.equal(success.body.redirect, '/recursos/seguimiento-leads-ia/');
    confirmed = false;
    const failure = response();
    await handler({ method: 'POST', body }, failure);
    assert.equal(failure.statusCode, 502);
    assert.equal(failure.body.ok, false);
    assert.equal(failure.body.redirect, undefined);
  } finally { global.fetch = original; }
});

test('Claude Meetings requires contact fields, a valid "¿Quién eres?" answer and confirmed storage', async () => {
  const original = global.fetch;
  const sent = [];
  let confirmed = true;
  global.fetch = async (_, options) => {
    sent.push(JSON.parse(options.body));
    return { ok: true, json: async () => ({ ok: confirmed }) };
  };
  try {
    const body = { ...valid, resource: 'claude-meetings-google-meet', perfil: 'empresa', fuente: 'spoofed' };
    for (const field of ['nombre', 'email', 'telefono', 'perfil']) {
      const res = response();
      await handler({ method: 'POST', body: { ...body, [field]: '' } }, res);
      assert.equal(res.statusCode, 400);
    }
    const invalid = response();
    await handler({ method: 'POST', body: { ...body, perfil: '=HACK()' } }, invalid);
    assert.equal(invalid.statusCode, 400);
    assert.equal(sent.length, 0);
    const success = response();
    await handler({ method: 'POST', body }, success);
    assert.equal(success.statusCode, 200);
    assert.equal(sent[0].fuente, 'ManyChat · Cómo meter a Claude en tus reuniones de Google Meet');
    assert.equal(sent[0].perfil, 'Trabajo en una empresa y quiero implementar IA en sus procesos');
    assert.equal(success.body.redirect, '/recursos/claude-meetings-google-meet/');
    confirmed = false;
    const failure = response();
    await handler({ method: 'POST', body }, failure);
    assert.equal(failure.statusCode, 502);
    assert.equal(failure.body.redirect, undefined);
  } finally { global.fetch = original; }
});

test('Other guides still unlock without "¿Quién eres?"', async () => {
  const original = global.fetch;
  const sent = [];
  global.fetch = async (_, options) => { sent.push(JSON.parse(options.body)); return { ok: true, json: async () => ({ ok: true }) }; };
  try {
    const res = response();
    await handler({ method: 'POST', body: { ...valid, resource: 'seguimiento-leads-ia' } }, res);
    assert.equal(res.statusCode, 200);
    assert.equal(sent[0].perfil, undefined);
  } finally { global.fetch = original; }
});

test('Instagram Agent Skill requires contact fields, a valid "¿Quién eres?" answer and confirmed storage', async () => {
  const original = global.fetch;
  const sent = [];
  global.fetch = async (_, options) => { sent.push(JSON.parse(options.body)); return { ok: true, json: async () => ({ ok: true }) }; };
  try {
    const body = { ...valid, resource: 'instagram-agent-skill-claude', perfil: 'dueno' };
    for (const field of ['nombre', 'email', 'telefono', 'perfil']) {
      const res = response();
      await handler({ method: 'POST', body: { ...body, [field]: '' } }, res);
      assert.equal(res.statusCode, 400);
    }
    assert.equal(sent.length, 0);
    const success = response();
    await handler({ method: 'POST', body }, success);
    assert.equal(success.statusCode, 200);
    assert.equal(sent[0].fuente, 'ManyChat · Instagram Agent Skill en Claude');
    assert.equal(sent[0].perfil, 'Dueño de negocio');
    assert.equal(success.body.redirect, '/recursos/instagram-agent-skill-claude/');
  } finally { global.fetch = original; }
});

test('Jarvis requires contact fields, a valid "¿Quién eres?" answer and confirmed storage', async () => {
  const original = global.fetch;
  const sent = [];
  global.fetch = async (_, options) => { sent.push(JSON.parse(options.body)); return { ok: true, json: async () => ({ ok: true }) }; };
  try {
    const body = { ...valid, resource: 'jarvis-claude-code', perfil: 'aprendiendo' };
    for (const field of ['nombre', 'email', 'telefono', 'perfil']) {
      const res = response();
      await handler({ method: 'POST', body: { ...body, [field]: '' } }, res);
      assert.equal(res.statusCode, 400);
    }
    assert.equal(sent.length, 0);
    const success = response();
    await handler({ method: 'POST', body }, success);
    assert.equal(success.statusCode, 200);
    assert.equal(sent[0].fuente, 'ManyChat · Cómo construir tu propio Jarvis con Claude Code y ElevenLabs');
    assert.equal(sent[0].perfil, 'Estoy aprendiendo IA');
    assert.equal(success.body.redirect, '/recursos/jarvis-claude-code/');
  } finally { global.fetch = original; }
});

test('3 skills de diseño requires contact fields, a valid "¿Quién eres?" answer and confirmed storage', async () => {
  const original = global.fetch;
  const sent = [];
  global.fetch = async (_, options) => { sent.push(JSON.parse(options.body)); return { ok: true, json: async () => ({ ok: true }) }; };
  try {
    const body = { ...valid, resource: '3-skills-diseno-web', perfil: 'dueno' };
    for (const field of ['nombre', 'email', 'telefono', 'perfil']) {
      const res = response();
      await handler({ method: 'POST', body: { ...body, [field]: '' } }, res);
      assert.equal(res.statusCode, 400);
    }
    assert.equal(sent.length, 0);
    const success = response();
    await handler({ method: 'POST', body }, success);
    assert.equal(success.statusCode, 200);
    assert.equal(sent[0].fuente, 'ManyChat · 3 skills de diseño para mejorar tus páginas web');
    assert.equal(sent[0].perfil, 'Dueño de negocio');
    assert.equal(success.body.redirect, '/recursos/3-skills-diseno-web/');
  } finally { global.fetch = original; }
});

test('Empresa operada por agentes requires contact fields, a valid "¿Quién eres?" answer and confirmed storage', async () => {
  const original = global.fetch;
  const sent = [];
  global.fetch = async (_, options) => { sent.push(JSON.parse(options.body)); return { ok: true, json: async () => ({ ok: true }) }; };
  try {
    const body = { ...valid, resource: 'empresa-agentes-ia-relay', perfil: 'empresa' };
    for (const field of ['nombre', 'email', 'telefono', 'perfil']) {
      const res = response();
      await handler({ method: 'POST', body: { ...body, [field]: '' } }, res);
      assert.equal(res.statusCode, 400);
    }
    assert.equal(sent.length, 0);
    const success = response();
    await handler({ method: 'POST', body }, success);
    assert.equal(success.statusCode, 200);
    assert.equal(sent[0].fuente, 'ManyChat · Cómo montar tu propia empresa operada por agentes de IA');
    assert.equal(sent[0].perfil, 'Trabajo en una empresa y quiero implementar IA en sus procesos');
    assert.equal(success.body.redirect, '/recursos/empresa-agentes-ia-relay/');
  } finally { global.fetch = original; }
});

test('Servicio con IA en 3 piezas requires contact fields, a valid "¿Quién eres?" answer and confirmed storage', async () => {
  const original = global.fetch;
  const sent = [];
  global.fetch = async (_, options) => { sent.push(JSON.parse(options.body)); return { ok: true, json: async () => ({ ok: true }) }; };
  try {
    const body = { ...valid, resource: 'servicio-con-ia-3-piezas', perfil: 'dueno' };
    for (const field of ['nombre', 'email', 'telefono', 'perfil']) {
      const res = response();
      await handler({ method: 'POST', body: { ...body, [field]: '' } }, res);
      assert.equal(res.statusCode, 400);
    }
    assert.equal(sent.length, 0);
    const success = response();
    await handler({ method: 'POST', body }, success);
    assert.equal(success.statusCode, 200);
    assert.equal(sent[0].fuente, 'ManyChat · Cómo convertir lo que ya haces en un servicio con IA');
    assert.equal(sent[0].perfil, 'Dueño de negocio');
    assert.equal(success.body.redirect, '/recursos/servicio-con-ia-3-piezas/');
  } finally { global.fetch = original; }
});

test('Agente de IA en WhatsApp requires contact fields, a valid "¿Quién eres?" answer and confirmed storage', async () => {
  const original = global.fetch;
  const sent = [];
  global.fetch = async (_, options) => { sent.push(JSON.parse(options.body)); return { ok: true, json: async () => ({ ok: true }) }; };
  try {
    const body = { ...valid, resource: 'agente-ia-whatsapp-prompt', perfil: 'dueno' };
    for (const field of ['nombre', 'email', 'telefono', 'perfil']) {
      const res = response();
      await handler({ method: 'POST', body: { ...body, [field]: '' } }, res);
      assert.equal(res.statusCode, 400);
    }
    assert.equal(sent.length, 0);
    const success = response();
    await handler({ method: 'POST', body }, success);
    assert.equal(success.statusCode, 200);
    assert.equal(sent[0].fuente, 'ManyChat · Ten tu propio agente de IA en WhatsApp: prompt');
    assert.equal(sent[0].perfil, 'Dueño de negocio');
    assert.equal(success.body.redirect, '/recursos/agente-ia-whatsapp-prompt/');
  } finally { global.fetch = original; }
});

test('Checklist GEO requires contact fields, a valid "¿Quién eres?" answer and confirmed storage', async () => {
  const original = global.fetch;
  const sent = [];
  global.fetch = async (_, options) => { sent.push(JSON.parse(options.body)); return { ok: true, json: async () => ({ ok: true }) }; };
  try {
    const body = { ...valid, resource: 'checklist-geo-chatgpt', perfil: 'dueno' };
    for (const field of ['nombre', 'email', 'telefono', 'perfil']) {
      const res = response();
      await handler({ method: 'POST', body: { ...body, [field]: '' } }, res);
      assert.equal(res.statusCode, 400);
    }
    assert.equal(sent.length, 0);
    const success = response();
    await handler({ method: 'POST', body }, success);
    assert.equal(success.statusCode, 200);
    assert.equal(sent[0].fuente, 'ManyChat · Checklist GEO: cómo aparecer en las recomendaciones de ChatGPT');
    assert.equal(sent[0].perfil, 'Dueño de negocio');
    assert.equal(success.body.redirect, '/recursos/checklist-geo-chatgpt/');
  } finally { global.fetch = original; }
});

test('Mapa de 5 agentes de contenido requires contact fields, a valid "¿Quién eres?" answer and confirmed storage', async () => {
  const original = global.fetch;
  const sent = [];
  global.fetch = async (_, options) => { sent.push(JSON.parse(options.body)); return { ok: true, json: async () => ({ ok: true }) }; };
  try {
    const body = { ...valid, resource: 'mapa-5-agentes-contenido', perfil: 'dueno' };
    for (const field of ['nombre', 'email', 'telefono', 'perfil']) {
      const res = response();
      await handler({ method: 'POST', body: { ...body, [field]: '' } }, res);
      assert.equal(res.statusCode, 400);
    }
    assert.equal(sent.length, 0);
    const success = response();
    await handler({ method: 'POST', body }, success);
    assert.equal(success.statusCode, 200);
    assert.equal(sent[0].fuente, 'ManyChat · El mapa de mis 5 agentes de contenido');
    assert.equal(sent[0].perfil, 'Dueño de negocio');
    assert.equal(success.body.redirect, '/recursos/mapa-5-agentes-contenido/');
  } finally { global.fetch = original; }
});

test('Editar Reels con Claude requires contact fields, a valid "¿Quién eres?" answer and confirmed storage', async () => {
  const original = global.fetch;
  const sent = [];
  global.fetch = async (_, options) => { sent.push(JSON.parse(options.body)); return { ok: true, json: async () => ({ ok: true }) }; };
  try {
    const body = { ...valid, resource: 'editar-reels-claude', perfil: 'aprendiendo' };
    for (const field of ['nombre', 'email', 'telefono', 'perfil']) {
      const res = response();
      await handler({ method: 'POST', body: { ...body, [field]: '' } }, res);
      assert.equal(res.statusCode, 400);
    }
    assert.equal(sent.length, 0);
    const success = response();
    await handler({ method: 'POST', body }, success);
    assert.equal(success.statusCode, 200);
    assert.equal(sent[0].fuente, 'ManyChat · Instala y usa el skill para Editar Reels con Claude');
    assert.equal(sent[0].perfil, 'Estoy aprendiendo IA');
    assert.equal(success.body.redirect, '/recursos/editar-reels-claude/');
  } finally { global.fetch = original; }
});

test('Automatizar tu trabajo con Claude requires contact fields, a valid "¿Quién eres?" answer and confirmed storage', async () => {
  const original = global.fetch;
  const sent = [];
  global.fetch = async (_, options) => { sent.push(JSON.parse(options.body)); return { ok: true, json: async () => ({ ok: true }) }; };
  try {
    const body = { ...valid, resource: 'automatizar-trabajo-claude', perfil: 'empresa' };
    for (const field of ['nombre', 'email', 'telefono', 'perfil']) {
      const res = response();
      await handler({ method: 'POST', body: { ...body, [field]: '' } }, res);
      assert.equal(res.statusCode, 400);
    }
    assert.equal(sent.length, 0);
    const success = response();
    await handler({ method: 'POST', body }, success);
    assert.equal(success.statusCode, 200);
    assert.equal(sent[0].fuente, 'ManyChat · Cómo automatizar tu trabajo con Claude');
    assert.equal(sent[0].perfil, 'Trabajo en una empresa y quiero implementar IA en sus procesos');
    assert.equal(success.body.redirect, '/recursos/automatizar-trabajo-claude/');
  } finally { global.fetch = original; }
});

test('El ejército de 7 agentes requires contact fields, a valid "¿Quién eres?" answer and confirmed storage', async () => {
  const original = global.fetch;
  const sent = [];
  global.fetch = async (_, options) => { sent.push(JSON.parse(options.body)); return { ok: true, json: async () => ({ ok: true }) }; };
  try {
    const body = { ...valid, resource: 'ejercito-7-agentes-contenido', perfil: 'dueno' };
    for (const field of ['nombre', 'email', 'telefono', 'perfil']) {
      const res = response();
      await handler({ method: 'POST', body: { ...body, [field]: '' } }, res);
      assert.equal(res.statusCode, 400);
    }
    assert.equal(sent.length, 0);
    const success = response();
    await handler({ method: 'POST', body }, success);
    assert.equal(success.statusCode, 200);
    assert.equal(sent[0].fuente, 'ManyChat · El ejército de 7 agentes que crea contenido por ti');
    assert.equal(sent[0].perfil, 'Dueño de negocio');
    assert.equal(success.body.redirect, '/recursos/ejercito-7-agentes-contenido/');
  } finally { global.fetch = original; }
});

test('Sistema operativo de agentes de IA requires contact fields, a valid "¿Quién eres?" answer and confirmed storage', async () => {
  const original = global.fetch;
  const sent = [];
  global.fetch = async (_, options) => { sent.push(JSON.parse(options.body)); return { ok: true, json: async () => ({ ok: true }) }; };
  try {
    const body = { ...valid, resource: 'sistema-operativo-agentes-ia', perfil: 'empresa' };
    for (const field of ['nombre', 'email', 'telefono', 'perfil']) {
      const res = response();
      await handler({ method: 'POST', body: { ...body, [field]: '' } }, res);
      assert.equal(res.statusCode, 400);
    }
    assert.equal(sent.length, 0);
    const success = response();
    await handler({ method: 'POST', body }, success);
    assert.equal(success.statusCode, 200);
    assert.equal(sent[0].fuente, 'ManyChat · Cómo crear tu propio sistema operativo de agentes de IA (Content OS)');
    assert.equal(sent[0].perfil, 'Trabajo en una empresa y quiero implementar IA en sus procesos');
    assert.equal(success.body.redirect, '/recursos/sistema-operativo-agentes-ia/');
  } finally { global.fetch = original; }
});

test('Jefe de operaciones con IA requires contact fields, a valid "¿Quién eres?" answer and confirmed storage', async () => {
  const original = global.fetch;
  const sent = [];
  global.fetch = async (_, options) => { sent.push(JSON.parse(options.body)); return { ok: true, json: async () => ({ ok: true }) }; };
  try {
    const body = { ...valid, resource: 'jefe-operaciones-ia', perfil: 'dueno' };
    for (const field of ['nombre', 'email', 'telefono', 'perfil']) {
      const res = response();
      await handler({ method: 'POST', body: { ...body, [field]: '' } }, res);
      assert.equal(res.statusCode, 400);
    }
    assert.equal(sent.length, 0);
    const success = response();
    await handler({ method: 'POST', body }, success);
    assert.equal(success.statusCode, 200);
    assert.equal(sent[0].fuente, 'ManyChat · Construye tu jefe de operaciones con IA en Code');
    assert.equal(sent[0].perfil, 'Dueño de negocio');
    assert.equal(success.body.redirect, '/recursos/jefe-operaciones-ia/');
  } finally { global.fetch = original; }
});

test('ARM CRM con agente de IA requires contact fields, a valid "¿Quién eres?" answer and confirmed storage', async () => {
  const original = global.fetch;
  const sent = [];
  global.fetch = async (_, options) => { sent.push(JSON.parse(options.body)); return { ok: true, json: async () => ({ ok: true }) }; };
  try {
    const body = { ...valid, resource: 'arm-crm-agente-ia', perfil: 'dueno' };
    for (const field of ['nombre', 'email', 'telefono', 'perfil']) {
      const res = response();
      await handler({ method: 'POST', body: { ...body, [field]: '' } }, res);
      assert.equal(res.statusCode, 400);
    }
    assert.equal(sent.length, 0);
    const success = response();
    await handler({ method: 'POST', body }, success);
    assert.equal(success.statusCode, 200);
    assert.equal(sent[0].fuente, 'ManyChat · ARM: un CRM con un agente de IA que lee tus chats y ordena tus leads solo');
    assert.equal(sent[0].perfil, 'Dueño de negocio');
    assert.equal(success.body.redirect, '/recursos/arm-crm-agente-ia/');
  } finally { global.fetch = original; }
});

test('Róbale clientes a tu competencia requires contact fields, a valid "¿Quién eres?" answer and confirmed storage', async () => {
  const original = global.fetch;
  const sent = [];
  global.fetch = async (_, options) => { sent.push(JSON.parse(options.body)); return { ok: true, json: async () => ({ ok: true }) }; };
  try {
    const body = { ...valid, resource: 'robale-clientes-competencia-ia', perfil: 'dueno' };
    for (const field of ['nombre', 'email', 'telefono', 'perfil']) {
      const res = response();
      await handler({ method: 'POST', body: { ...body, [field]: '' } }, res);
      assert.equal(res.statusCode, 400);
    }
    assert.equal(sent.length, 0);
    const success = response();
    await handler({ method: 'POST', body }, success);
    assert.equal(success.statusCode, 200);
    assert.equal(sent[0].fuente, 'ManyChat · Róbale clientes a tu competencia con IA');
    assert.equal(sent[0].perfil, 'Dueño de negocio');
    assert.equal(success.body.redirect, '/recursos/robale-clientes-competencia-ia/');
  } finally { global.fetch = original; }
});

test('Astra 6.3 vs. Opus 5.6 requires contact fields, a valid "¿Quién eres?" answer and confirmed storage', async () => {
  const original = global.fetch;
  const sent = [];
  global.fetch = async (_, options) => { sent.push(JSON.parse(options.body)); return { ok: true, json: async () => ({ ok: true }) }; };
  try {
    const body = { ...valid, resource: 'astra-vs-opus-comparaciones', perfil: 'aprendiendo' };
    for (const field of ['nombre', 'email', 'telefono', 'perfil']) {
      const res = response();
      await handler({ method: 'POST', body: { ...body, [field]: '' } }, res);
      assert.equal(res.statusCode, 400);
    }
    assert.equal(sent.length, 0);
    const success = response();
    await handler({ method: 'POST', body }, success);
    assert.equal(success.statusCode, 200);
    assert.equal(sent[0].fuente, 'ManyChat · Astra 6.3 vs. Opus 5.6: las comparaciones completas');
    assert.equal(sent[0].perfil, 'Estoy aprendiendo IA');
    assert.equal(success.body.redirect, '/recursos/astra-vs-opus-comparaciones/');
  } finally { global.fetch = original; }
});

test('El loop productivo requires contact fields, a valid "¿Quién eres?" answer and confirmed storage', async () => {
  const original = global.fetch;
  const sent = [];
  global.fetch = async (_, options) => { sent.push(JSON.parse(options.body)); return { ok: true, json: async () => ({ ok: true }) }; };
  try {
    const body = { ...valid, resource: 'loop-productivo-panel-equipo', perfil: 'dueno' };
    for (const field of ['nombre', 'email', 'telefono', 'perfil']) {
      const res = response();
      await handler({ method: 'POST', body: { ...body, [field]: '' } }, res);
      assert.equal(res.statusCode, 400);
    }
    assert.equal(sent.length, 0);
    const success = response();
    await handler({ method: 'POST', body }, success);
    assert.equal(success.statusCode, 200);
    assert.equal(sent[0].fuente, 'ManyChat · El loop productivo: guía para montar el panel de tu equipo con Claude');
    assert.equal(sent[0].perfil, 'Dueño de negocio');
    assert.equal(success.body.redirect, '/recursos/loop-productivo-panel-equipo/');
  } finally { global.fetch = original; }
});

test('Cómo dirigir un video con IA requires contact fields, a valid "¿Quién eres?" answer and confirmed storage', async () => {
  const original = global.fetch;
  const sent = [];
  global.fetch = async (_, options) => { sent.push(JSON.parse(options.body)); return { ok: true, json: async () => ({ ok: true }) }; };
  try {
    const body = { ...valid, resource: 'dirigir-video-ia-astra-happywan', perfil: 'dueno' };
    for (const field of ['nombre', 'email', 'telefono', 'perfil']) {
      const res = response();
      await handler({ method: 'POST', body: { ...body, [field]: '' } }, res);
      assert.equal(res.statusCode, 400);
    }
    assert.equal(sent.length, 0);
    const success = response();
    await handler({ method: 'POST', body }, success);
    assert.equal(success.statusCode, 200);
    assert.equal(sent[0].fuente, 'ManyChat · Cómo dirigir un video con IA: Astra + C++ + HappyWan');
    assert.equal(sent[0].perfil, 'Dueño de negocio');
    assert.equal(success.body.redirect, '/recursos/dirigir-video-ia-astra-happywan/');
  } finally { global.fetch = original; }
});

test('Cómo crear tu propio widget con Claude requires contact fields, a valid "¿Quién eres?" answer and confirmed storage', async () => {
  const original = global.fetch;
  const sent = [];
  global.fetch = async (_, options) => { sent.push(JSON.parse(options.body)); return { ok: true, json: async () => ({ ok: true }) }; };
  try {
    const body = { ...valid, resource: 'widget-claude', perfil: 'dueno' };
    for (const field of ['nombre', 'email', 'telefono', 'perfil']) {
      const res = response();
      await handler({ method: 'POST', body: { ...body, [field]: '' } }, res);
      assert.equal(res.statusCode, 400);
    }
    assert.equal(sent.length, 0);
    const success = response();
    await handler({ method: 'POST', body }, success);
    assert.equal(success.statusCode, 200);
    assert.equal(sent[0].fuente, 'ManyChat · Cómo crear tu propio widget con Claude');
    assert.equal(sent[0].perfil, 'Dueño de negocio');
    assert.equal(success.body.redirect, '/recursos/widget-claude/');
  } finally { global.fetch = original; }
});

test('Astra 6.3: las demos y los prompts para empezar requires contact fields, a valid "¿Quién eres?" answer and confirmed storage', async () => {
  const original = global.fetch;
  const sent = [];
  global.fetch = async (_, options) => { sent.push(JSON.parse(options.body)); return { ok: true, json: async () => ({ ok: true }) }; };
  try {
    const body = { ...valid, resource: 'astra-demos-prompts', perfil: 'dueno' };
    for (const field of ['nombre', 'email', 'telefono', 'perfil']) {
      const res = response();
      await handler({ method: 'POST', body: { ...body, [field]: '' } }, res);
      assert.equal(res.statusCode, 400);
    }
    assert.equal(sent.length, 0);
    const success = response();
    await handler({ method: 'POST', body }, success);
    assert.equal(success.statusCode, 200);
    assert.equal(sent[0].fuente, 'ManyChat · Astra 6.3: las demos y los prompts para empezar');
    assert.equal(sent[0].perfil, 'Dueño de negocio');
    assert.equal(success.body.redirect, '/recursos/astra-demos-prompts/');
  } finally { global.fetch = original; }
});

test('Cómo hacer mejor tu propia app con Claude requires contact fields, a valid "¿Quién eres?" answer and confirmed storage', async () => {
  const original = global.fetch;
  const sent = [];
  global.fetch = async (_, options) => { sent.push(JSON.parse(options.body)); return { ok: true, json: async () => ({ ok: true }) }; };
  try {
    const body = { ...valid, resource: 'mejorar-app-claude', perfil: 'dueno' };
    for (const field of ['nombre', 'email', 'telefono', 'perfil']) {
      const res = response();
      await handler({ method: 'POST', body: { ...body, [field]: '' } }, res);
      assert.equal(res.statusCode, 400);
    }
    assert.equal(sent.length, 0);
    const success = response();
    await handler({ method: 'POST', body }, success);
    assert.equal(success.statusCode, 200);
    assert.equal(sent[0].fuente, 'ManyChat · Cómo hacer mejor tu propia app con Claude');
    assert.equal(sent[0].perfil, 'Dueño de negocio');
    assert.equal(success.body.redirect, '/recursos/mejorar-app-claude/');
  } finally { global.fetch = original; }
});

test('Claude Duet: guía completa para instalarlo y ponerlo a trabajar requires contact fields, a valid "¿Quién eres?" answer and confirmed storage', async () => {
  const original = global.fetch;
  const sent = [];
  global.fetch = async (_, options) => { sent.push(JSON.parse(options.body)); return { ok: true, json: async () => ({ ok: true }) }; };
  try {
    const body = { ...valid, resource: 'claude-duet', perfil: 'dueno' };
    for (const field of ['nombre', 'email', 'telefono', 'perfil']) {
      const res = response();
      await handler({ method: 'POST', body: { ...body, [field]: '' } }, res);
      assert.equal(res.statusCode, 400);
    }
    assert.equal(sent.length, 0);
    const success = response();
    await handler({ method: 'POST', body }, success);
    assert.equal(success.statusCode, 200);
    assert.equal(sent[0].fuente, 'ManyChat · Claude Duet: guía completa para instalarlo y ponerlo a trabajar');
    assert.equal(sent[0].perfil, 'Dueño de negocio');
    assert.equal(success.body.redirect, '/recursos/claude-duet/');
  } finally { global.fetch = original; }
});

test('Cómo vender más utilizando Claude requires contact fields, a valid "¿Quién eres?" answer and confirmed storage', async () => {
  const original = global.fetch;
  const sent = [];
  global.fetch = async (_, options) => { sent.push(JSON.parse(options.body)); return { ok: true, json: async () => ({ ok: true }) }; };
  try {
    const body = { ...valid, resource: 'vender-mas-claude', perfil: 'dueno' };
    for (const field of ['nombre', 'email', 'telefono', 'perfil']) {
      const res = response();
      await handler({ method: 'POST', body: { ...body, [field]: '' } }, res);
      assert.equal(res.statusCode, 400);
    }
    assert.equal(sent.length, 0);
    const success = response();
    await handler({ method: 'POST', body }, success);
    assert.equal(success.statusCode, 200);
    assert.equal(sent[0].fuente, 'ManyChat · Cómo vender más utilizando Claude');
    assert.equal(sent[0].perfil, 'Dueño de negocio');
    assert.equal(success.body.redirect, '/recursos/vender-mas-claude/');
  } finally { global.fetch = original; }
});

test('ChatGPT Skydive: qué es, cómo activarlo y qué pedirle para tu negocio requires contact fields, a valid "¿Quién eres?" answer and confirmed storage', async () => {
  const original = global.fetch;
  const sent = [];
  global.fetch = async (_, options) => { sent.push(JSON.parse(options.body)); return { ok: true, json: async () => ({ ok: true }) }; };
  try {
    const body = { ...valid, resource: 'chatgpt-skydive', perfil: 'dueno' };
    for (const field of ['nombre', 'email', 'telefono', 'perfil']) {
      const res = response();
      await handler({ method: 'POST', body: { ...body, [field]: '' } }, res);
      assert.equal(res.statusCode, 400);
    }
    assert.equal(sent.length, 0);
    const success = response();
    await handler({ method: 'POST', body }, success);
    assert.equal(success.statusCode, 200);
    assert.equal(sent[0].fuente, 'ManyChat · ChatGPT Skydive: qué es, cómo activarlo y qué pedirle para tu negocio');
    assert.equal(sent[0].perfil, 'Dueño de negocio');
    assert.equal(success.body.redirect, '/recursos/chatgpt-skydive/');
  } finally { global.fetch = original; }
});
