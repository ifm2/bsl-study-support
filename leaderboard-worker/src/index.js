const BLOCKED_NAME_WORDS = [
  'arsehole', 'asshole', 'bastard', 'bitch', 'bollocks', 'bullshit',
  'dickhead', 'fuck', 'motherfucker', 'prick', 'shit', 'twat', 'wanker', 'wank'
];
const encoder = new TextEncoder();

function londonDate(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/London', year: 'numeric', month: '2-digit', day: '2-digit'
  }).formatToParts(now);
  const get = type => parts.find(part => part.type === type)?.value || '';
  return `${get('year')}-${get('month')}-${get('day')}`;
}
function validDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value || ''))) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}
function json(body, status = 200, headers = {}) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers } });
}
function corsHeaders(request, env) {
  const origin = request.headers.get('Origin') || '';
  const allowed = String(env.ALLOWED_ORIGINS || '').split(',').map(value => value.trim()).filter(Boolean);
  if (!origin || allowed.includes(origin)) return {
    ...(origin ? { 'Access-Control-Allow-Origin': origin, 'Vary': 'Origin' } : {}),
    'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Max-Age': '600'
  };
  return null;
}
function normalisedForModeration(value) {
  return value.normalize('NFKD').toLowerCase().replace(/[\u0300-\u036f\u200b-\u200f\ufeff]/g, '')
    .replace(/[@4]/g, 'a').replace(/[3]/g, 'e').replace(/[1!|]/g, 'i')
    .replace(/[0]/g, 'o').replace(/[5$]/g, 's').replace(/[7]/g, 't');
}
function validDisplayName(value) {
  if (typeof value !== 'string') return null;
  const name = value.normalize('NFKC').replace(/[\u0000-\u001f\u007f]/g, '').trim().replace(/\s+/g, ' ');
  const normalised = normalisedForModeration(name);
  const rude = BLOCKED_NAME_WORDS.some(word => new RegExp(`(^|[^a-z])${word}([^a-z]|$)`, 'i').test(normalised));
  if (!name || [...name].length > 24 || /[<>]/.test(name) || rude) return null;
  return name;
}
async function sha256(value) {
  const digest = await crypto.subtle.digest('SHA-256', encoder.encode(value));
  return [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, '0')).join('');
}
function safeScores(rows) {
  return rows.map(row => ({ id: row.id, name: row.display_name, score: Number(row.score), correct: Math.max(0, Number(row.correct_count) - 1), total: 5, date: row.challenge_date, createdAt: row.created_at }));
}
function constantTimeMatch(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || !a || !b) return false;
  const left = encoder.encode(a), right = encoder.encode(b);
  let diff = left.length ^ right.length;
  for (let i = 0; i < Math.max(left.length, right.length); i++) diff |= (left[i] || 0) ^ (right[i] || 0);
  return diff === 0;
}
function isAdmin(request, env) {
  const auth = request.headers.get('Authorization') || '';
  return auth.startsWith('Bearer ') && constantTimeMatch(auth.slice(7), env.ADMIN_TOKEN);
}
async function publicScores(env, date) {
  const rows = await env.DB.prepare('SELECT id, challenge_date, display_name, score, correct_count, total_count, created_at FROM daily_scores WHERE challenge_date = ? ORDER BY score DESC, correct_count DESC, created_at ASC LIMIT 100').bind(date).all();
  return safeScores(rows.results || []);
}
function weekStartDate(date) {
  const value = new Date(`${date}T00:00:00Z`);
  const daysSinceMonday = (value.getUTCDay() + 6) % 7;
  value.setUTCDate(value.getUTCDate() - daysSinceMonday);
  return value.toISOString().slice(0, 10);
}
async function publicWeeklyScores(env, date) {
  const startDate = weekStartDate(date);
  const rows = await env.DB.prepare('SELECT id, challenge_date, display_name, score, correct_count, total_count, created_at FROM daily_scores WHERE challenge_date BETWEEN ? AND ? ORDER BY score DESC, correct_count DESC, created_at ASC LIMIT 5').bind(startDate, date).all();
  return { startDate, scores: safeScores(rows.results || []) };
}
function randomToken(bytes = 32) {
  const values = new Uint8Array(bytes); crypto.getRandomValues(values);
  return [...values].map(value => value.toString(16).padStart(2, '0')).join('');
}
function shuffled(values) {
  const result = [...values];
  for (let i = result.length - 1; i > 0; i--) { const j = crypto.getRandomValues(new Uint32Array(1))[0] % (i + 1); [result[i], result[j]] = [result[j], result[i]]; }
  return result;
}
function bingoLines(size) {
  const lines = [];
  for (let row = 0; row < size; row++) lines.push({ key: `row:${row + 1}`, label: `row ${row + 1}`, cells: Array.from({ length: size }, (_, col) => row * size + col) });
  for (let col = 0; col < size; col++) lines.push({ key: `column:${col + 1}`, label: `column ${col + 1}`, cells: Array.from({ length: size }, (_, row) => row * size + col) });
  lines.push({ key: 'diagonal:main', label: 'diagonal', cells: Array.from({ length: size }, (_, i) => i * size + i) });
  lines.push({ key: 'diagonal:anti', label: 'diagonal', cells: Array.from({ length: size }, (_, i) => i * size + size - 1 - i) });
  return lines;
}
async function bingoRoomStats(db, room) {
  const order = JSON.parse(room.draw_order_json), drawn = order.slice(0, Number(room.draw_count));
  const [players, claims] = await Promise.all([
    db.prepare('SELECT player_id AS id, display_name AS name, card_json, joined_after_start AS joinedAfterStart FROM bingo_players WHERE room_code = ? ORDER BY created_at ASC').bind(room.code).all(),
    db.prepare('SELECT c.id, c.player_id AS playerId, c.line_key AS lineKey, p.display_name AS name, c.line_label AS line, c.created_at AS createdAt FROM bingo_claims c JOIN bingo_players p ON p.player_id = c.player_id WHERE c.room_code = ? ORDER BY c.created_at ASC').bind(room.code).all()
  ]);
  const playerRows = players.results || [], claimRows = claims.results || [], called = new Set(drawn.map(String));
  const unclaimedBingos = playerRows.flatMap(player => {
    const playerClaims = claimRows.filter(claim => claim.playerId === player.id), claimedKeys = new Set(playerClaims.map(claim => claim.lineKey).filter(Boolean));
    const legacyLabels = new Set(playerClaims.filter(claim => !claim.lineKey).map(claim => claim.line));
    const card = JSON.parse(player.card_json), lines = bingoLines(room.grid_size).filter(line => line.cells.every(index => index < card.length && called.has(String(card[index]))) && !claimedKeys.has(line.key) && !(legacyLabels.has(line.label) && !line.key.startsWith('diagonal:')));
    return lines.length ? [{ name: player.name, lines: lines.map(line => line.label), lineCount: lines.length }] : [];
  });
  const lateJoins = playerRows.filter(player => Number(player.joinedAfterStart) === 1).map(player => ({ id: player.id, name: player.name }));
  return { drawn, playerCount: playerRows.length, claims: claimRows, unclaimedBingos, lateJoins };
}
async function readBody(request) { try { return await request.json(); } catch { return null; } }
function bearer(request) { const value = request.headers.get('Authorization') || ''; return value.startsWith('Bearer ') ? value.slice(7) : ''; }
async function authorisedRoom(request, env, code) {
  const db = env.DB.withSession('first-primary');
  const room = await db.prepare('SELECT code, mode, grid_size, draw_order_json, draw_count, late_join_policy, host_token_hash, status, expires_at FROM bingo_rooms WHERE code = ?').bind(code).first();
  if (!room || room.status !== 'open' || room.expires_at <= new Date().toISOString()) return { error: 'That game code is not active.', status: 404 };
  const token = bearer(request);
  if (!token || !constantTimeMatch(room.host_token_hash, await sha256(token))) return { error: 'Host authorisation is missing or invalid.', status: 401 };
  return { room };
}
async function createBingoRoom(request, env) {
  const body = await readBody(request), size = Number(body?.size), mode = body?.mode, lateJoinPolicy = body?.lateJoinPolicy ?? 'all';
  if (!body || !Number.isInteger(size) || size < 3 || size > 5 || !['words', 'numbers'].includes(mode)) return json({ error: 'Choose words or numbers and a 3×3, 4×4 or 5×5 card.' }, 400);
  if (!['all', 'half', 'none'].includes(lateJoinPolicy)) return json({ error: 'Choose all, half or no previously called items for late-join cards.' }, 400);
  let pool;
  if (mode === 'words') {
    if (!Array.isArray(body.words)) return json({ error: 'Add a word list.' }, 400);
    pool = [...new Map(body.words.map(value => typeof value === 'string' ? value.normalize('NFKC').trim().replace(/\s+/g, ' ') : '').filter(value => value && [...value].length <= 60).map(value => [value.toLocaleLowerCase(), value])).values()];
    if (pool.length < size * size || pool.length > 500) return json({ error: `Add between ${size * size} and 500 different words or phrases for this grid.` }, 400);
  } else {
    const min = Number(body.min), max = Number(body.max);
    if (!Number.isInteger(min) || !Number.isInteger(max) || min < 0 || max > 999 || max < min || max - min + 1 < size * size) return json({ error: `Choose a whole-number range with at least ${size * size} numbers (maximum 999).` }, 400);
    const range = Array.from({ length: max - min + 1 }, (_, i) => String(min + i));
    const poolSize = body.poolSize === undefined ? range.length : Number(body.poolSize);
    if (!Number.isInteger(poolSize) || poolSize < size * size || poolSize > range.length) return json({ error: `Choose a game pace that uses between ${size * size} and ${range.length} numbers from this range.` }, 400);
    pool = shuffled(range).slice(0, poolSize);
  }
  const drawOrder = shuffled(pool), now = new Date(), createdAt = now.toISOString(), expiresAt = new Date(now.getTime() + 3 * 60 * 60 * 1000).toISOString();
  await env.DB.prepare('DELETE FROM bingo_rooms WHERE expires_at <= ?').bind(createdAt).run();
  let code = '';
  for (let attempt = 0; attempt < 6; attempt++) {
    code = [...crypto.getRandomValues(new Uint8Array(6))].map(value => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[value % 32]).join('');
    if (!await env.DB.prepare('SELECT code FROM bingo_rooms WHERE code = ?').bind(code).first()) break;
    code = '';
  }
  if (!code) return json({ error: 'Could not create a game code. Please try again.' }, 503);
  const hostToken = randomToken();
  await env.DB.prepare('INSERT INTO bingo_rooms (code, mode, grid_size, draw_order_json, draw_count, late_join_policy, host_token_hash, status, created_at, expires_at) VALUES (?, ?, ?, ?, 0, ?, ?, \'open\', ?, ?)').bind(code, mode, size, JSON.stringify(drawOrder), lateJoinPolicy, await sha256(hostToken), createdAt, expiresAt).run();
  return json({ code, hostToken, mode, size, lateJoinPolicy, poolSize: pool.length, expiresAt }, 201);
}
async function joinBingoRoom(request, env) {
  const db = env.DB.withSession('first-primary');
  const body = await readBody(request), code = String(body?.code || '').toUpperCase(), name = validDisplayName(body?.name);
  if (!/^[A-HJ-NP-Z2-9]{6}$/.test(code)) return json({ error: 'Enter the six-character game code.' }, 400);
  if (!name) return json({ error: 'Enter a name or nickname of up to 24 characters without rude words or angle brackets.' }, 400);
  const room = await db.prepare('SELECT code, grid_size, draw_order_json, draw_count, late_join_policy, status, expires_at FROM bingo_rooms WHERE code = ?').bind(code).first();
  if (!room || room.status !== 'open' || room.expires_at <= new Date().toISOString()) return json({ error: 'That game code is not active. Ask the caller to check it.' }, 404);
  const pool = JSON.parse(room.draw_order_json), drawn = pool.slice(0, Number(room.draw_count)), called = new Set(drawn.map(String)), policy = room.late_join_policy || 'all';
  const card = shuffled(pool).slice(0, room.grid_size * room.grid_size), matchingIndices = card.flatMap((item, index) => called.has(String(item)) ? [index] : []);
  const preMarkedIndices = !drawn.length || policy === 'none' ? [] : policy === 'half' ? shuffled(matchingIndices).slice(0, Math.round(matchingIndices.length / 2)).sort((a, b) => a - b) : matchingIndices;
  const playerToken = randomToken(), playerId = crypto.randomUUID(), joinedAfterStart = drawn.length > 0;
  await db.prepare('INSERT INTO bingo_players (player_id, room_code, display_name, card_json, player_token_hash, created_at, joined_after_start) VALUES (?, ?, ?, ?, ?, ?, ?)').bind(playerId, code, name, JSON.stringify(card), await sha256(playerToken), new Date().toISOString(), Number(joinedAfterStart)).run();
  const priorClaims = await db.prepare('SELECT COUNT(*) AS count FROM bingo_claims WHERE room_code = ?').bind(code).first();
  return json({ code, playerId, playerToken, name, size: room.grid_size, card, preMarkedIndices, lateJoin: joinedAfterStart, lateJoinPolicy: policy, otherClaimCount: Number(priorClaims?.count || 0) }, 201);
}
async function hostBingoStatus(request, env, code) {
  const db = env.DB.withSession('first-primary');
  const authorised = await authorisedRoom(request, env, code);
  if (authorised.error) return json({ error: authorised.error }, authorised.status);
  const { room } = authorised, stats = await bingoRoomStats(db, room);
  return json({ code, mode: room.mode, size: room.grid_size, lateJoinPolicy: room.late_join_policy || 'all', ...stats, allItems: JSON.parse(room.draw_order_json), poolSize: JSON.parse(room.draw_order_json).length });
}
async function drawBingoItem(request, env, code) {
  const authorised = await authorisedRoom(request, env, code);
  if (authorised.error) return json({ error: authorised.error }, authorised.status);
  const { room } = authorised, order = JSON.parse(room.draw_order_json), count = Number(room.draw_count);
  if (count >= order.length) return json({ error: 'Every item in this game has been called.' }, 409);
  const result = await env.DB.prepare('UPDATE bingo_rooms SET draw_count = ? WHERE code = ? AND draw_count = ? AND status = \'open\'').bind(count + 1, code, count).run();
  if (!Number(result.meta?.changes || 0)) return json({ error: 'Another draw just happened. Refreshing the caller list.' }, 409);
  return json({ item: order[count], drawn: order.slice(0, count + 1), poolSize: order.length });
}
async function playerBingoStatus(request, env, code) {
  const db = env.DB.withSession('first-primary');
  const room = await db.prepare('SELECT code, status, expires_at FROM bingo_rooms WHERE code = ?').bind(code).first();
  if (!room || room.status !== 'open' || room.expires_at <= new Date().toISOString()) return json({ active: false, ended: true });
  const token = bearer(request);
  if (!token) return json({ error: 'Your player session is no longer active.' }, 401);
  const players = await db.prepare('SELECT player_id, player_token_hash FROM bingo_players WHERE room_code = ?').bind(code).all();
  let playerId = '';
  for (const player of players.results || []) if (await constantTimeMatch(player.player_token_hash, await sha256(token))) { playerId = player.player_id; break; }
  if (!playerId) return json({ error: 'Your player session is no longer active.' }, 401);
  const claims = await db.prepare('SELECT c.id, c.player_id AS playerId, c.line_key AS lineKey, c.line_label AS line, p.display_name AS name FROM bingo_claims c JOIN bingo_players p ON p.player_id = c.player_id WHERE c.room_code = ? ORDER BY c.created_at ASC').bind(code).all();
  const allClaims = claims.results || [], ownClaims = allClaims.filter(claim => claim.playerId === playerId).map(({ id, lineKey, line }) => ({ id, lineKey, line }));
  const otherClaims = allClaims.filter(claim => claim.playerId !== playerId).map(({ id, name, line }) => ({ id, name, line }));
  return json({ active: true, ended: false, ownClaims, otherClaimCount: otherClaims.length, otherClaims });
}
async function submitBingoClaim(request, env, code) {
  const body = await readBody(request), token = bearer(request);
  // Claims must see the caller's latest committed draw, not a lagging D1 replica.
  const db = env.DB.withSession('first-primary');
  const requestedLines = Array.isArray(body?.lines) ? body.lines : Array.isArray(body?.line) ? [body.line] : [];
  const wantsFullHouse = body?.fullHouse === true;
  if ((!requestedLines.length && !wantsFullHouse) || requestedLines.length > 12 || requestedLines.some(candidate => !Array.isArray(candidate) || candidate.length > 5 || candidate.some(value => !Number.isInteger(value)))) return json({ error: 'Choose a row, column, diagonal or full house from your card.' }, 400);
  const room = await db.prepare('SELECT code, grid_size, draw_order_json, draw_count, status, expires_at FROM bingo_rooms WHERE code = ?').bind(code).first();
  if (!room || room.status !== 'open' || room.expires_at <= new Date().toISOString()) return json({ error: 'That game is no longer active.' }, 404);
  const player = await db.prepare('SELECT player_id, display_name, card_json, player_token_hash FROM bingo_players WHERE room_code = ?').bind(code).all();
  let selected = null;
  for (const candidate of player.results || []) if (constantTimeMatch(candidate.player_token_hash, await sha256(token))) { selected = candidate; break; }
  if (!selected) return json({ error: 'Your player session has expired. Please rejoin the game.' }, 401);
  const allLines = bingoLines(room.grid_size), checkedLines = requestedLines.map(values => { const requested = [...values].sort((a, b) => a - b); return allLines.find(candidate => JSON.stringify([...candidate.cells].sort((a, b) => a - b)) === JSON.stringify(requested)); });
  if (checkedLines.some(line => !line)) return json({ error: 'That is not a complete line on this card.' }, 400);
  const card = JSON.parse(selected.card_json), called = new Set(JSON.parse(room.draw_order_json).slice(0, room.draw_count).map(String));
  const missedByLine = checkedLines.map(line => ({ line, missed: line.cells.filter(index => index < 0 || index >= card.length || !called.has(String(card[index]))) }));
  let winning = missedByLine.find(item => item.missed.length === 0);
  if (wantsFullHouse) {
    const missed = card.map((value, index) => called.has(String(value)) ? -1 : index).filter(index => index >= 0);
    if (missed.length) return json({ valid: false, message: 'Signs not yet called.', missedIndices: missed });
    winning = { line: { key: 'full-house', label: 'full house' }, missed: [] };
  }
  if (!winning) return json({ valid: false, message: 'Signs not yet called.', missedIndices: [...new Set(missedByLine.flatMap(item => item.missed))] });
  const priorClaims = await db.prepare('SELECT id, line_key AS lineKey, line_label AS line FROM bingo_claims WHERE room_code = ? AND player_id = ?').bind(code, selected.player_id).all();
  const prior = (priorClaims.results || []).find(claim => claim.lineKey === winning.line.key || (!claim.lineKey && !winning.line.key.startsWith('diagonal:') && claim.line === winning.line.label));
  if (prior) return json({ valid: true, alreadySubmitted: true, id: prior.id, line: prior.line, lineKey: prior.lineKey || winning.line.key });
  const id = crypto.randomUUID(), createdAt = new Date().toISOString();
  try {
    await db.prepare('INSERT INTO bingo_claims (id, room_code, player_id, line_key, line_label, created_at) VALUES (?, ?, ?, ?, ?, ?)').bind(id, code, selected.player_id, winning.line.key, winning.line.label, createdAt).run();
  } catch (error) {
    if (!/unique|constraint/i.test(String(error?.message || error))) throw error;
    const racedClaim = await db.prepare('SELECT id, line_key AS lineKey, line_label AS line FROM bingo_claims WHERE room_code = ? AND player_id = ? AND line_key = ?').bind(code, selected.player_id, winning.line.key).first();
    if (!racedClaim) throw error;
    return json({ valid: true, alreadySubmitted: true, id: racedClaim.id, line: racedClaim.line, lineKey: racedClaim.lineKey });
  }
  return json({ valid: true, id, line: winning.line.label, lineKey: winning.line.key }, 201);
}
async function withinRateLimit(request, env) {
  const ip = request.headers.get('CF-Connecting-IP');
  if (!ip) return true;
  const ipHash = await sha256(`${env.ADMIN_TOKEN}|${ip}`);
  const bucket = Math.floor(Date.now() / 600000);
  await env.DB.prepare('DELETE FROM request_limits WHERE window_bucket < ?').bind(bucket - 6).run();
  const row = await env.DB.prepare('INSERT INTO request_limits (ip_hash, window_bucket, request_count) VALUES (?, ?, 1) ON CONFLICT(ip_hash, window_bucket) DO UPDATE SET request_count = request_count + 1 RETURNING request_count').bind(ipHash, bucket).first();
  return Number(row?.request_count || 0) <= 60;
}

export default {
  async scheduled(_controller, env, context) {
    context.waitUntil(env.DB.prepare('DELETE FROM bingo_rooms WHERE expires_at <= ?').bind(new Date().toISOString()).run());
  },
  async fetch(request, env) {
    const cors = corsHeaders(request, env);
    if (!cors) return json({ error: 'Origin is not allowed.' }, 403);
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    const url = new URL(request.url);
    try {
      if (request.method === 'POST' && url.pathname === '/api/bingo/games') {
        const response = await createBingoRoom(request, env); return new Response(response.body, { status: response.status, headers: { ...Object.fromEntries(response.headers), ...cors } });
      }
      if (request.method === 'POST' && url.pathname === '/api/bingo/join') {
        const response = await joinBingoRoom(request, env); return new Response(response.body, { status: response.status, headers: { ...Object.fromEntries(response.headers), ...cors } });
      }
      let bingoMatch = url.pathname.match(/^\/api\/bingo\/host\/([A-HJ-NP-Z2-9]{6})$/);
      if (bingoMatch && request.method === 'GET') {
        const response = await hostBingoStatus(request, env, bingoMatch[1]); return new Response(response.body, { status: response.status, headers: { ...Object.fromEntries(response.headers), ...cors } });
      }
      if (bingoMatch && request.method === 'DELETE') {
        const auth = await authorisedRoom(request, env, bingoMatch[1]); if (auth.error) return json({ error: auth.error }, auth.status, cors);
        const db = env.DB.withSession('first-primary'), stats = await bingoRoomStats(db, auth.room);
        await env.DB.batch([env.DB.prepare("UPDATE bingo_rooms SET status = 'closed' WHERE code = ?").bind(bingoMatch[1]), env.DB.prepare('DELETE FROM bingo_claims WHERE room_code = ?').bind(bingoMatch[1]), env.DB.prepare('DELETE FROM bingo_players WHERE room_code = ?').bind(bingoMatch[1])]); return json({ ok: true, ...stats }, 200, cors);
      }
      bingoMatch = url.pathname.match(/^\/api\/bingo\/host\/([A-HJ-NP-Z2-9]{6})\/draw$/);
      if (bingoMatch && request.method === 'POST') {
        const response = await drawBingoItem(request, env, bingoMatch[1]); return new Response(response.body, { status: response.status, headers: { ...Object.fromEntries(response.headers), ...cors } });
      }
      bingoMatch = url.pathname.match(/^\/api\/bingo\/player\/([A-HJ-NP-Z2-9]{6})\/status$/);
      if (bingoMatch && request.method === 'GET') {
        const response = await playerBingoStatus(request, env, bingoMatch[1]); return new Response(response.body, { status: response.status, headers: { ...Object.fromEntries(response.headers), ...cors } });
      }
      bingoMatch = url.pathname.match(/^\/api\/bingo\/player\/([A-HJ-NP-Z2-9]{6})\/claim$/);
      if (bingoMatch && request.method === 'POST') {
        const response = await submitBingoClaim(request, env, bingoMatch[1]); return new Response(response.body, { status: response.status, headers: { ...Object.fromEntries(response.headers), ...cors } });
      }
      if (request.method === 'GET' && url.pathname === '/api/leaderboard') {
        const date = url.searchParams.get('date') || londonDate();
        if (!validDate(date)) return json({ error: 'Choose a valid date.' }, 400, cors);
        return json({ date, scores: await publicScores(env, date) }, 200, cors);
      }
      if (request.method === 'GET' && url.pathname === '/api/leaderboard/weekly') {
        const date = url.searchParams.get('date') || londonDate();
        if (!validDate(date)) return json({ error: 'Choose a valid date.' }, 400, cors);
        const weekly = await publicWeeklyScores(env, date);
        return json({ date, startDate: weekly.startDate, scores: weekly.scores }, 200, cors);
      }
      if (request.method === 'POST' && url.pathname === '/api/scores') {
        let body;
        try { body = await request.json(); } catch { return json({ error: 'Send a valid score.' }, 400, cors); }
        const date = body.date;
        const name = validDisplayName(body.name);
        const score = Number(body.score), correct = Number(body.correct), total = Number(body.total);
        // Older clients report the five scored placements only. Count the fixed
        // starting event as correct so stored leaderboard rows represent all six events.
        const placementOnlyTotal = total === 5;
        const storedCorrect = correct + (placementOnlyTotal ? 1 : 0);
        const browserId = typeof body.browserId === 'string' ? body.browserId : '';
        const today = londonDate();
        if (!validDate(date) || date < weekStartDate(today) || date > today) return json({ error: 'Scores can only be submitted for a date in the current Weekly Top 5 period.' }, 400, cors);
        if (!name) return json({ error: 'Use a display name of up to 24 characters without rude words or angle brackets.' }, 400, cors);
        const validCounts = Number.isInteger(correct) && (placementOnlyTotal ? correct >= 0 && correct <= 5 : total === 6 && correct >= 1 && correct <= 6);
        if (!Number.isFinite(score) || score < 0 || score > 5 || !validCounts || (total !== 5 && total !== 6) || score > correct + 0.001) return json({ error: 'That score is not valid for this six-event challenge.' }, 400, cors);
        if (!/^[a-zA-Z0-9-]{20,80}$/.test(browserId)) return json({ error: 'The browser ID is missing. Reload the page and try again.' }, 400, cors);
        if (!await withinRateLimit(request, env)) return json({ error: 'Too many attempts from this network. Try again in a few minutes.' }, 429, cors);
        const browserHash = await sha256(browserId);
        const id = crypto.randomUUID();
        const createdAt = new Date().toISOString();
        try {
          await env.DB.prepare('INSERT INTO daily_scores (id, challenge_date, display_name, score, correct_count, total_count, browser_hash, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').bind(id, date, name, Math.round(score * 100) / 100, storedCorrect, 6, browserHash, createdAt).run();
        } catch (error) {
          if (/unique|constraint/i.test(String(error?.message || error))) return json({ error: 'This browser has already submitted a score today.' }, 409, cors);
          throw error;
        }
        return json({ ok: true, date, scores: await publicScores(env, date) }, 201, cors);
      }
      if (url.pathname.startsWith('/api/admin/')) {
        if (!isAdmin(request, env)) return json({ error: 'Admin authorisation required.' }, 401, cors);
        if (request.method === 'GET' && url.pathname === '/api/admin/scores') {
          const date = url.searchParams.get('date') || londonDate();
          if (!validDate(date)) return json({ error: 'Choose a valid date.' }, 400, cors);
          const rows = await env.DB.prepare('SELECT id, challenge_date, display_name, score, correct_count, total_count, created_at FROM daily_scores WHERE challenge_date = ? ORDER BY score DESC, correct_count DESC, created_at ASC LIMIT 500').bind(date).all();
          return json({ date, scores: (rows.results || []).map(row => ({ id: row.id, date: row.challenge_date, name: row.display_name, score: Number(row.score), correct: Math.max(0, Number(row.correct_count) - 1), total: 5, createdAt: row.created_at })) }, 200, cors);
        }
        if (request.method === 'DELETE' && url.pathname.startsWith('/api/admin/scores/')) {
          const id = decodeURIComponent(url.pathname.slice('/api/admin/scores/'.length));
          if (!/^[0-9a-f-]{36}$/i.test(id)) return json({ error: 'Invalid entry ID.' }, 400, cors);
          const result = await env.DB.prepare('DELETE FROM daily_scores WHERE id = ?').bind(id).run();
          return json({ ok: true, removed: Number(result.meta?.changes || 0) }, 200, cors);
        }
        if (request.method === 'DELETE' && url.pathname === '/api/admin/scores') {
          const date = url.searchParams.get('date');
          if (!validDate(date || '')) return json({ error: 'Choose a valid date.' }, 400, cors);
          const result = await env.DB.prepare('DELETE FROM daily_scores WHERE challenge_date = ?').bind(date).run();
          return json({ ok: true, removed: Number(result.meta?.changes || 0) }, 200, cors);
        }
      }
      return json({ error: 'Not found.' }, 404, cors);
    } catch {
      return json({ error: 'The leaderboard service could not complete that request.' }, 500, cors);
    }
  }
};
