import test from 'node:test';
import assert from 'node:assert/strict';
import middleware from '../middleware.js';

const run = (path, { host = 'getforth.ai', cookie } = {}) =>
  middleware(new Request('https://' + host + path, { headers: { host, ...(cookie ? { cookie } : {}) } }));
const destino = r => new URL(r.headers.get('x-middleware-rewrite')).pathname;

test('la cookie mantiene a cada persona en su versión, sin volver a ponerla', () => {
  for (const [v, ruta] of [['A', '/empresas/'], ['B', '/empresas/b/']]) {
    const r = run('/', { cookie: 'x=1; fv=' + v });
    assert.equal(destino(r), ruta);
    assert.equal(r.headers.get('set-cookie'), null);
  }
});

test('sin cookie reparte entre A y B y la guarda', () => {
  const vistas = new Set();
  for (let i = 0; i < 60; i++) {
    const r = run('/');
    vistas.add(destino(r));
    assert.match(r.headers.get('set-cookie'), /^fv=[AB]; Path=\/; Max-Age=\d+/);
  }
  assert.deepEqual([...vistas].sort(), ['/empresas/', '/empresas/b/']);
});

test('?v= fija la versión y conserva los parámetros', () => {
  const r = run('/?v=b&utm_source=ig', { cookie: 'fv=A' });
  assert.equal(destino(r), '/empresas/b/');
  assert.match(r.headers.get('x-middleware-rewrite'), /utm_source=ig/);
  assert.match(r.headers.get('set-cookie'), /^fv=B/);
});

test('la agenda y lucianomusella.com no cambian', () => {
  assert.equal(destino(run('/agenda/', { cookie: 'fv=B' })), '/empresas/agenda/');
  assert.equal(run('/agenda/').headers.get('set-cookie'), null);
  const r = run('/', { host: 'lucianomusella.com' });
  assert.equal(r.headers.get('x-middleware-next'), '1');
  assert.equal(r.headers.get('x-middleware-rewrite'), null);
});
