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
  async fetch(request, env) {
    const cors = corsHeaders(request, env);
    if (!cors) return json({ error: 'Origin is not allowed.' }, 403);
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    const url = new URL(request.url);
    try {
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
        if (!validDate(date) || date !== londonDate()) return json({ error: 'Scores can only be submitted for today in Europe/London.' }, 400, cors);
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
