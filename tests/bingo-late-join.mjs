import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { webcrypto } from 'node:crypto';

if (!globalThis.crypto) Object.defineProperty(globalThis, 'crypto', { value: webcrypto });
const workerSource = await readFile(new URL('../leaderboard-worker/src/index.js', import.meta.url), 'utf8');
const { default: worker } = await import(`data:text/javascript;base64,${Buffer.from(workerSource).toString('base64')}`);
const room = { code: 'ABC234', grid_size: 4, draw_order_json: JSON.stringify(Array.from({ length: 20 }, (_, index) => `item ${index + 1}`)), draw_count: 5, late_join_policy: 'all', status: 'open', expires_at: '2999-01-01T00:00:00.000Z' };
const db = {
  withSession() { return this; },
  prepare(sql) {
    const query = { bind() { return query; }, async first() { if (sql.includes('FROM bingo_rooms')) return room; if (sql.includes('COUNT(*)')) return { count: 0 }; return null; }, async run() { return { success: true }; } };
    return query;
  }
};
const env = { ALLOWED_ORIGINS: 'https://ifm2.github.io', DB: db };
async function join(policy) {
  room.late_join_policy = policy;
  const response = await worker.fetch(new Request('https://worker.test/api/bingo/join', { method: 'POST', headers: { Origin: 'https://ifm2.github.io', 'Content-Type': 'application/json' }, body: JSON.stringify({ code: room.code, name: 'Taylor' }) }), env);
  return { status: response.status, body: await response.json() };
}
const called = new Set(JSON.parse(room.draw_order_json).slice(0, room.draw_count));
for (const policy of ['all', 'half', 'none']) {
  const result = await join(policy), body = result.body;
  assert.equal(result.status, 201);
  assert.equal(body.lateJoin, true);
  assert.equal(body.lateJoinPolicy, policy);
  assert.equal(body.card.length, room.grid_size * room.grid_size, 'late joiners keep the standard card size');
  const matching = body.card.flatMap((item, index) => called.has(item) ? [index] : []);
  if (policy === 'all') assert.deepEqual(body.preMarkedIndices, matching);
  if (policy === 'half') {
    assert.equal(body.preMarkedIndices.length, Math.round(matching.length / 2));
    assert.ok(body.preMarkedIndices.every(index => matching.includes(index)));
  }
  if (policy === 'none') assert.deepEqual(body.preMarkedIndices, []);
}
room.draw_count = 0;
const beforeStart = await join('half');
assert.equal(beforeStart.body.lateJoin, false);
assert.deepEqual(beforeStart.body.preMarkedIndices, []);
console.log('PASS: all, half and no pre-mark policies apply only to late joiners, who keep full-size cards.');
