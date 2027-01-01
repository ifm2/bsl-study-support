import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { webcrypto } from 'node:crypto';

if (!globalThis.crypto) Object.defineProperty(globalThis, 'crypto', { value: webcrypto });
const workerSource = await readFile(new URL('../leaderboard-worker/src/index.js', import.meta.url), 'utf8');
const { default: worker } = await import(`data:text/javascript;base64,${Buffer.from(workerSource).toString('base64')}`);

const code = 'ABC234';
const token = 'bingo-player-token';
const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token));
const tokenHash = [...new Uint8Array(digest)].map(value => value.toString(16).padStart(2, '0')).join('');
const drawOrder = Array.from({ length: 16 }, (_, index) => String(index + 1));
const room = { code, grid_size: 4, draw_order_json: JSON.stringify(drawOrder), draw_count: 0, status: 'open', expires_at: '2999-01-01T00:00:00.000Z' };
const player = { player_id: 'player-1', display_name: 'Test', card_json: JSON.stringify(drawOrder), player_token_hash: tokenHash };
const sessionChoices = [];
const claimRows = [];
const dbView = primary => ({
  withSession(bookmark) {
    sessionChoices.push(bookmark);
    return dbView(bookmark === 'first-primary');
  },
  prepare(sql) {
    let values = [];
    const query = {
      bind(...args) { values = args; return query; },
      async first() {
        if (sql.includes('FROM bingo_rooms')) return { ...room, draw_count: primary ? room.draw_count : 0 };
        if (sql.includes('FROM bingo_claims')) return claimRows.find(claim => claim.room_code === values[0] && claim.player_id === values[1] && claim.line_key === values[2]) || null;
        return null;
      },
      async all() {
        if (sql.includes('FROM bingo_players')) return { results: [player] };
        if (sql.includes('FROM bingo_claims')) return { results: claimRows.filter(claim => claim.room_code === values[0] && (!values[1] || claim.player_id === values[1])) };
        return { results: [] };
      },
      async run() {
        if (sql.includes('INSERT INTO bingo_claims')) {
          const [id, room_code, player_id, line_key, line_label, created_at] = values;
          if (claimRows.some(claim => claim.room_code === room_code && claim.player_id === player_id && claim.line_key === line_key)) throw new Error('UNIQUE constraint failed');
          claimRows.push({ id, room_code, player_id, line_key, line_label, created_at });
        }
        return { meta: { changes: sql.includes('INSERT INTO bingo_claims') ? 1 : 0 }, values };
      }
    };
    return query;
  }
});
const env = { ALLOWED_ORIGINS: 'https://ifm2.github.io', DB: dbView(false) };
async function claim(lines, fullHouse = false) {
  const response = await worker.fetch(new Request(`https://worker.test/api/bingo/player/${code}/claim`, {
    method: 'POST',
    headers: { Origin: 'https://ifm2.github.io', Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ lines: lines ? [lines] : [], fullHouse })
  }), env);
  return { status: response.status, body: await response.json() };
}

room.draw_count = 3;
const early = await claim([0, 1, 2, 3]);
assert.equal(early.status, 200);
assert.equal(early.body.valid, false);
assert.deepEqual(early.body.missedIndices, [3]);

room.draw_count = 16;
for (const [kind, line] of [['row', [0, 1, 2, 3]], ['column', [0, 4, 8, 12]], ['diagonal', [0, 5, 10, 15]]]) {
  const result = await claim(line);
  assert.equal(result.status, 201, `${kind} should be accepted after all its signs are called`);
  assert.equal(result.body.valid, true, `${kind} should be valid`);
}
const duplicateLine = await claim([0, 1, 2, 3]);
assert.equal(duplicateLine.status, 200);
assert.equal(duplicateLine.body.alreadySubmitted, true, 'the same player cannot submit the same line twice');
const fullHouse = await claim(null, true);
assert.equal(fullHouse.status, 201);
assert.equal(fullHouse.body.line, 'full house', 'the whole card can be claimed after every card item has been called');
assert.equal(claimRows.length, 4, 'one player can submit several distinct lines plus a full house');
assert.ok(sessionChoices.length >= 4 && sessionChoices.every(choice => choice === 'first-primary'));
console.log('PASS: uncalled lines are rejected; multiple distinct Bingo lines and a Full House are accepted using fresh D1 state.');
