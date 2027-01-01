import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { webcrypto } from 'node:crypto';

if (!globalThis.crypto) Object.defineProperty(globalThis, 'crypto', { value: webcrypto });
const workerSource = await readFile(new URL('../leaderboard-worker/src/index.js', import.meta.url), 'utf8');
const { default: worker } = await import(`data:text/javascript;base64,${Buffer.from(workerSource).toString('base64')}`);
const env = { ALLOWED_ORIGINS: 'https://ifm2.github.io', DB: { withSession() { return this; }, prepare(sql) { const query = { bind() { return query; }, async first() { if (sql.includes('FROM bingo_rooms')) return { code: 'ABC234', grid_size: 3, draw_order_json: JSON.stringify(Array.from({ length: 9 }, (_, index) => String(index + 1))), status: 'open', expires_at: '2999-01-01T00:00:00.000Z' }; if (sql.includes('COUNT(*)')) return { count: 0 }; return null; }, async run() { return { success: true }; } }; return query; } } };
async function join(name) {
  const response = await worker.fetch(new Request('https://worker.test/api/bingo/join', {
    method: 'POST',
    headers: { Origin: 'https://ifm2.github.io', 'Content-Type': 'application/json' },
    body: JSON.stringify({ code: 'ABC234', name })
  }), env);
  return { status: response.status, body: await response.json() };
}
for (const name of ['fuck', 'Bitch', 'b!tch', '  shit  ']) {
  const result = await join(name);
  assert.equal(result.status, 400, `should reject rude display name ${name}`);
  assert.match(result.body.error, /rude words/i);
}
assert.equal((await join('Taylor')).status, 201);
console.log('PASS: Bingo join rejects blocked and leetspeak swear names before database access.');
