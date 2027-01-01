'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const base = String(window.BSL_LEADERBOARD_API_BASE || '').trim().replace(/\/+$/, '');
  let pendingResult = null;
  const configured = /^https:\/\/[a-z0-9.-]+(?::\d+)?$/i.test(base);
  function londonDate() {
    const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
    const get = key => parts.find(part => part.type === key)?.value || '';
    return `${get('year')}-${get('month')}-${get('day')}`;
  }
  function displayDate(value) {
    const match = String(value || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
    return match ? `${match[3]}-${match[2]}-${match[1]}` : String(value || '');
  }
  function browserId() {
    const key = 'bslDailyLeaderboardBrowserId';
    try {
      let value = localStorage.getItem(key);
      if (!value) {
        value = crypto.randomUUID ? crypto.randomUUID() : [...crypto.getRandomValues(new Uint8Array(24))].map(byte => byte.toString(16).padStart(2, '0')).join('');
        localStorage.setItem(key, value);
      }
      return value;
    } catch {
      return crypto.randomUUID ? crypto.randomUUID() : [...crypto.getRandomValues(new Uint8Array(24))].map(byte => byte.toString(16).padStart(2, '0')).join('');
    }
  }
  async function request(path, options = {}) {
    const response = await fetch(`${base}${path}`, { cache: 'no-store', credentials: 'omit', ...options });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.error || 'The leaderboard request failed.');
    return result;
  }
  function renderScores(list, scores, emptyMessage, includeDate = false) {
    if (!list) return;
    list.replaceChildren();
    if (!scores.length) {
      const item = document.createElement('li'); item.textContent = emptyMessage; list.append(item); return;
    }
    scores.forEach(score => {
      const item = document.createElement('li');
      const name = document.createElement('strong'); name.textContent = score.name;
      const date = includeDate && score.date ? ` · ${displayDate(score.date)}` : '';
      const detail = document.createElement('span'); detail.textContent = ` — ${Number(score.score).toFixed(1)} points${date}`;
      item.append(name, detail); list.append(item);
    });
  }
  function showScores(scores) {
    renderScores($('daily-public-board-list'), scores, 'No scores submitted yet today.');
    renderScores($('daily-results-board-list'), scores, 'No scores submitted yet today.');
  }
  function showWeeklyScores(scores) {
    renderScores($('daily-weekly-board-list'), scores, 'No scores submitted this week yet.', true);
  }
  function setStatuses(message) {
    for (const id of ['daily-public-board-status', 'daily-results-board-status']) if ($(id)) $(id).textContent = message;
  }
  async function refresh(date = londonDate()) {
    if (!configured) return;
    setStatuses('Loading today’s scores…');
    try {
      const result = await request(`/api/leaderboard?date=${encodeURIComponent(date)}`);
      if (date === londonDate()) { showScores(result.scores || []); setStatuses(''); }
      else { renderScores($('daily-results-board-list'), result.scores || [], 'No scores submitted for this date yet.'); $('daily-results-board-status').textContent = ''; }
    } catch (error) {
      setStatuses(error.message || 'Could not load the leaderboard.');
    }
  }
  async function refreshWeekly(date = londonDate()) {
    const status = $('daily-weekly-board-status');
    if (!configured || !$('daily-weekly-board-list')) return;
    status.textContent = 'Loading this week’s scores…';
    try {
      const result = await request(`/api/leaderboard/weekly?date=${encodeURIComponent(date)}`);
      const scores = result.scores || [];
      showWeeklyScores(scores); status.textContent = '';
      return scores;
    } catch (error) {
      status.textContent = error.message || 'Could not load the weekly leaderboard.';
      return null;
    }
  }
  function prepare(result) {
    pendingResult = result;
    const panel = $('daily-leaderboard-submit');
    if (!panel) return;
    panel.hidden = !configured;
    if (!configured) return;
    $('daily-score-submit-status').textContent = '';
    const isToday = result.date === londonDate();
    $('daily-leaderboard-submit-heading').textContent = isToday ? 'Add your score to today’s leaderboard' : `Add your score for ${displayDate(result.date)}`;
    $('daily-results-board-heading').textContent = isToday ? 'Today’s leaderboard' : `Leaderboard · ${displayDate(result.date)}`;
    $('daily-results-weekly-board').hidden = true;
    $('daily-results-weekly-list').replaceChildren();
    $('daily-results-weekly-status').textContent = '';
    $('daily-score-name').value = '';
    refresh(result.date);
  }
  async function submit(event) {
    event.preventDefault();
    if (!configured || !pendingResult) return;
    const name = $('daily-score-name').value.trim();
    const button = $('daily-score-form').querySelector('button[type="submit"]');
    button.disabled = true; $('daily-score-submit-status').textContent = 'Submitting score…';
    try {
      const result = await request('/api/scores', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...pendingResult, name, browserId: browserId() }) });
      const isToday = pendingResult.date === londonDate();
      if (isToday) { showScores(result.scores || []); setStatuses(''); }
      else { renderScores($('daily-results-board-list'), result.scores || [], 'No scores submitted for this date yet.'); $('daily-results-board-status').textContent = ''; }
      const form = $('daily-score-form');
      form.hidden = true;
      form.previousElementSibling.hidden = true;
      form.previousElementSibling.previousElementSibling.textContent = 'Leaderboard updated';
      const weeklyScores = await refreshWeekly(londonDate());
      const weeklyPanel = $('daily-results-weekly-board');
      weeklyPanel.hidden = false;
      if (weeklyScores) {
        renderScores($('daily-results-weekly-list'), weeklyScores, 'No scores submitted this week yet.', true);
        const onWeeklyBoard = weeklyScores.some(score => score.name === name && Number(score.score) === Number(pendingResult.score) && score.date === pendingResult.date);
        const dailyBoardLabel = isToday ? 'today’s leaderboard' : `the leaderboard for ${displayDate(pendingResult.date)}`;
        $('daily-score-submit-status').textContent = onWeeklyBoard
          ? `Your score is on ${dailyBoardLabel} and the Weekly Top 5. The Weekly Top 5 is also shown below.`
          : `Your score is on ${dailyBoardLabel}, but not in the Weekly Top 5. The Weekly Top 5 is shown below.`;
      } else {
        $('daily-results-weekly-status').textContent = 'Could not load the weekly leaderboard. Scroll up to view the scoreboard.';
        $('daily-score-submit-status').textContent = `Your score is on the leaderboard for ${displayDate(pendingResult.date)}. Scroll up to view the leaderboard and Weekly Top 5.`;
      }
      $('daily-public-board').open = true;
    } catch (error) {
      $('daily-score-submit-status').textContent = error.message || 'Could not submit the score.';
    } finally { button.disabled = false; }
  }
  function init() {
    if (!configured) return;
    const date = londonDate();
    $('daily-public-board').hidden = false;
    $('daily-public-board').open = true;
    $('daily-public-board-date').textContent = `· ${displayDate(date)}`;
    $('daily-score-form').addEventListener('submit', submit);
    refresh(date);
    refreshWeekly(date);
  }
  window.BSLDailyLeaderboard = { init, prepare, refresh, isConfigured: configured };
})();
