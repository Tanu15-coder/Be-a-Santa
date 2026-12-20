const test = require('node:test');
const assert = require('node:assert');
const { rank, allocate } = require('../src/priority');

const org = (id, o) => ({ id, name: id, children: 20, urgency: 3, last_round: null, media_count: 0, created_at: '2026-01-01', needs: [], ...o });

test('basic-need homes always outrank extras-only homes', () => {
  const r = rank([
    org('extras', { urgency: 5, children: 200, needs: [{ id: 'e', item: 'trip', category: 'extra', cost: 9000 }] }),
    org('basic', { urgency: 1, children: 5, needs: [{ id: 'b', item: 'rice', category: 'basic', cost: 500 }] }),
  ], 0);
  assert.deepStrictEqual(r.map((x) => x.org.id), ['basic', 'extras']);
});

test('home that received last round drops below one that missed it', () => {
  const needs = [{ id: 'n', item: 'blankets', category: 'basic', cost: 5000 }];
  const r = rank([
    org('gotLast', { last_round: 3, needs: needs.map((n) => ({ ...n, id: 'a' })) }),
    org('missed', { last_round: 1, needs: needs.map((n) => ({ ...n, id: 'b' })) }),
  ], 3);
  assert.strictEqual(r[0].org.id, 'missed');
  assert.strictEqual(r.find((x) => x.org.id === 'gotLast').parts.wait, 0);
});

test('allocation pays basic items first and spills over to the next home', () => {
  const { plan, unspent } = allocate([
    org('A', { urgency: 5, needs: [
      { id: 'a1', item: 'toys', category: 'extra', cost: 3000 },
      { id: 'a2', item: 'food', category: 'basic', cost: 6000 },
    ] }),
    org('B', { urgency: 1, needs: [{ id: 'b1', item: 'shoes', category: 'basic', cost: 4000 }] }),
  ], 0, 10000);
  assert.strictEqual(unspent, 0);
  // A ranks first; within A, basic 'food' is paid before 'toys'; then B gets the rest
  assert.deepStrictEqual(plan[0].paid.map((p) => p.item), ['food']);
  assert.strictEqual(plan[1].org_id, 'B');
  assert.strictEqual(plan[1].paid[0].amount, 4000);
});
