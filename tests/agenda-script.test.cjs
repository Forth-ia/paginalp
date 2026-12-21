// Reservas en apps-script-agenda.gs, con Calendar y Sheets simulados.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const H = 3600000, base = Math.ceil(Date.now() / H) * H + 24 * H;
const A = new Date(base).toISOString(), B = new Date(base + H).toISOString();

function script(lead, evento) {
  const log = [];
  const ctx = vm.createContext({
    console, Date, Object, String, Number, JSON,
    Utilities: { formatDate: d => d.toISOString(), getUuid: () => 'u' },
    CacheService: { getScriptCache: () => ({ removeAll: () => log.push('cache') }) },
    Calendar: { Events: {
      get: () => { if (evento instanceof Error) throw evento; return evento; },
      insert: e => { log.push('insert ' + e.start.dateTime); return { id: 'nuevo', hangoutLink: 'meet' }; },
      patch: (e, cal, id) => { log.push('patch ' + id + ' ' + e.start.dateTime); return {}; }
    } }
  });
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../apps-script-agenda.gs'), 'utf8'), ctx);
  Object.assign(ctx, {
    conLock_: fn => fn(), leerFila_: () => ({ ...lead }),
    escribirFila_: (h, c, e, campos) => { log.push('fila'); Object.assign(lead, campos); },
    actualizarAgendado_: () => {}, ubicarEnPagina_: () => log.push('ubicar'),
    ventana_: () => ({ libres: { [A]: ['admin@getforth.ai'], [B]: ['admin@getforth.ai'] } })
  });
  return { log, agendar: d => ctx.agendar_({ email: 'a@b.co', avisos_aparte: true, ubicar_aparte: true, cambiar_hora: true, ...d }) };
}
const nuevo = () => ({ nombre: 'Ana', email: 'a@b.co', calificado: 'Sí', linea: 'Empresas', estado: 'No agendado', cita_inicio: '' });
const agendado = () => ({ ...nuevo(), estado: 'Agendado', cita_inicio: A, closer: 'admin@getforth.ai', evento_calendario: 'ev1' });
const creados = s => s.log.filter(x => x.startsWith('insert')).length;

test('a retry of the same booking never creates a second event', () => {
  const s = script(nuevo(), { status: 'confirmed' });
  assert.equal(s.agendar({ inicio: A }).ya_agendado, undefined);
  const otra = s.agendar({ inicio: A });
  assert.equal(otra.ya_agendado, true);
  assert.equal(otra.cita.inicio, A);
  assert.equal(creados(s), 1);
  assert.equal(s.log.includes('ubicar'), false);
});

test('choosing another time moves the existing event', () => {
  const s = script(agendado(), { status: 'confirmed' });
  const r = s.agendar({ inicio: B });
  assert.equal(r.cambiada, true);
  assert.equal(r.cita.inicio, B);
  assert.ok(s.log.includes('patch ev1 ' + B));
  assert.equal(creados(s), 0);
});

test('the personal link keeps its booking, and a taken time is refused', () => {
  assert.equal(script(agendado(), { status: 'confirmed' }).agendar({ inicio: B, directo: true }).cita.inicio, A);
  assert.equal(script(agendado(), { status: 'confirmed' }).agendar({ inicio: new Date(base + 5 * H).toISOString() }).error, 'no_disponible');
});

test('if the old event was cancelled in Calendar, a new one is created', () => {
  for (const ev of [{ status: 'cancelled' }, new Error('Not Found')]) {
    const s = script(agendado(), ev);
    assert.equal(s.agendar({ inicio: A }).ok, true);
    assert.equal(creados(s), 1);
  }
});
