import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { webcrypto } from 'node:crypto';

if (!globalThis.crypto) Object.defineProperty(globalThis, 'crypto', { value: webcrypto });
const workerSource = await readFile(new URL('../leaderboard-worker/src/index.js', import.meta.url), 'utf8');
const { default: worker } = await import(`data:text/javascript;base64,${Buffer.from(workerSource).toString('base64')}`);
const room = { code: 'ABC234', grid_size: 4, draw_order_json: JSON.stringify(Array.from({ length: 20 }, (_, index) => `item ${index + 1}`)), draw_count: 5, status: 'open', expires_at: '2999-01-01T00:00:00.000Z' };
const db = {
  withSession() { return this; },
  prepare(sql) {
    const query = { bind() { return query; }, async first() { if (sql.includes('FROM bingo_rooms')) return room; if (sql.includes('COUNT(*)')) return { count: 0 }; return null; }, async run() { return { success: true }; } };
    return query;
  }
};
const env = { ALLOWED_ORIGINS: 'https://ifm2.github.io', DB: db };
async function join() {
  const response = await worker.fetch(new Request('https://worker.test/api/bingo/join', { method: 'POST', headers: { Origin: 'https://ifm2.github.io', 'Content-Type': 'application/json' }, body: JSON.stringify({ code: room.code, name: 'Taylor' }) }), env);
  return { status: response.status, body: await response.json() };
}
let result = await join();
assert.equal(result.status, 201);
assert.equal(result.body.lateJoin, true);
assert.equal(result.body.preMarkedIndices.length, result.body.card.filter(item => Number(item.slice(5)) <= room.draw_count).length);
assert.ok(result.body.preMarkedIndices.every(index => Number(result.body.card[index].slice(5)) <= room.draw_count));
assert.equal(result.body.card.length, room.grid_size * room.grid_size, 'late joiners keep the standard card size');
room.draw_count = 0;
result = await join();
assert.equal(result.status, 201);
assert.equal(result.body.lateJoin, false);
assert.deepEqual(result.body.preMarkedIndices, []);
console.log('PASS: late joiners keep a full card and only previously called matching items are pre-marked.');
