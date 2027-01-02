const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'recursos/index.html'), 'utf8');
const cards = html.match(/<a class="ci[^>]*>/g).map(tag => ({
  slug: tag.match(/href="\/recursos\/([^/"]+)\//)[1],
  cat: tag.match(/data-cat="([^"]*)"/)[1],
  coll: tag.match(/data-coll="([^"]*)"/)[1]
}));

test('cada guía de /recursos/ tiene exactamente una tarjeta en el catálogo', () => {
  const pages = fs.readdirSync(path.join(root, 'recursos'))
    .filter(dir => fs.existsSync(path.join(root, 'recursos', dir, 'index.html')));
  assert.deepEqual(cards.map(c => c.slug).sort(), pages.sort());
});

test('los contadores del catálogo coinciden con las tarjetas', () => {
  const chips = [...html.matchAll(/data-filter="([^"]*)" type="button">[^<]*<small>(\d+)</g)];
  assert.ok(chips.length > 1);
  for (const [, filter, count] of chips) {
    const expected = cards.filter(c => !filter || (filter === 'houston' ? c.coll === 'houston' : c.cat === filter)).length;
    assert.equal(Number(count), expected, `contador de "${filter || 'todos'}"`);
  }
  const totals = [...html.matchAll(/(\d+) recursos (?:prácticos|abiertos)/g)].map(m => Number(m[1]));
  assert.deepEqual(totals, [cards.length, cards.length, cards.length]);
});

test('ningún script agrega tarjetas ni cambia contadores al cargar', () => {
  assert.doesNotMatch(html, /insertBefore|counts\s*=/);
});
