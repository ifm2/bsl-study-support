'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const localHost = ['localhost', '127.0.0.1'].includes(location.hostname);
  const dateParts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/London', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  $('score-date').value = dateParts;
  const status = message => { $('moderator-status').textContent = message; };
  if (!localHost) {
    status('This moderator tool only runs from localhost. Start the local server described in LEADERBOARD_SETUP.md.');
    document.querySelectorAll('input,button').forEach(control => { control.disabled = true; });
    return;
  }
  function credentials() {
    const base = $('api-base').value.trim().replace(/\/+$/, ''), token = $('admin-token').value;
    if (!/^https:\/\/[a-z0-9.-]+(?::\d+)?$/i.test(base)) throw new Error('Enter the deployed HTTPS Worker URL.');
    if (!token) throw new Error('Enter the admin token you created in Cloudflare.');
    return { base, token };
  }
  async function api(path, options = {}) {
    const { base, token } = credentials();
    const response = await fetch(`${base}${path}`, { cache: 'no-store', credentials: 'omit', ...options, headers: { Authorization: `Bearer ${token}`, ...(options.headers || {}) } });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.error || 'The leaderboard request failed.');
    return result;
  }
  function render(scores) {
    const host = $('scores-table-wrap'); host.replaceChildren();
    if (!scores.length) { const p = document.createElement('p'); p.className = 'empty'; p.textContent = 'No scores for this date.'; host.append(p); return; }
    const table = document.createElement('table'), head = document.createElement('thead'), headerRow = document.createElement('tr');
    for (const value of ['Name', 'Score', 'Correct', 'Submitted', 'Action']) { const th = document.createElement('th'); th.scope = 'col'; th.textContent = value; headerRow.append(th); }
    head.append(headerRow); const body = document.createElement('tbody');
    for (const score of scores) {
      const row = document.createElement('tr');
      const values = [score.name, `${Number(score.score).toFixed(2)} / 6`, `${score.correct} / ${score.total}`, new Date(score.createdAt).toLocaleString('en-GB')];
      values.forEach((value, index) => { const td = document.createElement('td'); td.dataset.label = ['Name', 'Score', 'Correct', 'Submitted'][index]; td.textContent = value; row.append(td); });
      const action = document.createElement('td'); action.dataset.label = 'Action'; const button = document.createElement('button'); button.className = 'delete-entry'; button.type = 'button'; button.textContent = 'Delete';
      button.addEventListener('click', async () => {
        if (!confirm(`Remove the score from “${score.name}”?`)) return;
        button.disabled = true;
        try { await api(`/api/admin/scores/${encodeURIComponent(score.id)}`, { method: 'DELETE' }); status('Entry removed.'); await load(); }
        catch (error) { button.disabled = false; status(error.message); }
      });
      action.append(button); row.append(action); body.append(row);
    }
    table.append(head, body); host.append(table);
  }
  async function load() {
    status('Loading scores…');
    try { const result = await api(`/api/admin/scores?date=${encodeURIComponent($('score-date').value)}`); render(result.scores || []); status(`${(result.scores || []).length} score${(result.scores || []).length === 1 ? '' : 's'} loaded.`); }
    catch (error) { $('scores-table-wrap').replaceChildren(); status(error.message); }
  }
  $('load-scores').addEventListener('click', load);
  $('clear-day').addEventListener('click', async () => {
    const date = $('score-date').value;
    if (!date || !confirm(`Permanently delete every leaderboard score for ${date}?`)) return;
    try { const result = await api(`/api/admin/scores?date=${encodeURIComponent(date)}`, { method: 'DELETE' }); $('scores-table-wrap').replaceChildren(); status(`${result.removed} score${result.removed === 1 ? '' : 's'} removed.`); }
    catch (error) { status(error.message); }
  });
})();
