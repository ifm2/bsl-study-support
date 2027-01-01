'use strict';
(() => {
  const START_MONTH = '2026-12';
  let shownMonth = '';
  const $ = id => document.getElementById(id);
  const monthDate = key => new Date(`${key}-01T12:00:00.000Z`);
  const monthKey = date => `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
  const monthLabel = key => new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(monthDate(key));
  const dateLabel = key => new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${key}T12:00:00.000Z`));
  function scoreBand(score) {
    if (score >= 5) return { className: 'archive-green', label: 'Perfect score' };
    if (score >= 4) return { className: 'archive-yellow', label: 'High score' };
    if (score >= 2.5) return { className: 'archive-orange', label: 'Mid-range score' };
    return { className: 'archive-red', label: 'More practice suggested' };
  }
  function render(progress, currentDate) {
    const archive = $('daily-archive');
    if (!archive) return;
    const results = progress?.dailyResults && typeof progress.dailyResults === 'object' ? progress.dailyResults : {};
    const recorded = Object.entries(results).filter(([key, value]) => /^\d{4}-\d{2}-\d{2}$/.test(key) && key >= '2026-12-01' && key <= currentDate && Number.isFinite(Number(value?.score)));
    archive.hidden = recorded.length === 0;
    if (archive.hidden) return;
    const currentMonth = currentDate.slice(0, 7);
    const latestPlayedMonth = recorded.reduce((latest, [key]) => key.slice(0, 7) > latest ? key.slice(0, 7) : latest, START_MONTH);
    const maxMonth = currentMonth >= START_MONTH ? currentMonth : START_MONTH;
    if (!shownMonth) shownMonth = latestPlayedMonth;
    if (shownMonth < START_MONTH) shownMonth = START_MONTH;
    if (shownMonth > maxMonth) shownMonth = maxMonth;
    $('daily-archive-month').textContent = monthLabel(shownMonth);
    $('daily-archive-prev').disabled = shownMonth <= START_MONTH;
    $('daily-archive-next').disabled = shownMonth >= maxMonth;
    const date = monthDate(shownMonth), year = date.getUTCFullYear(), month = date.getUTCMonth();
    const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    const mondayOffset = (date.getUTCDay() + 6) % 7;
    const cells = [];
    for (let i = 0; i < mondayOffset; i++) cells.push('<span class="daily-archive-empty" aria-hidden="true"></span>');
    for (let day = 1; day <= daysInMonth; day++) {
      const key = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const result = key >= '2026-12-01' && key <= currentDate ? results[key] : null;
      if (result && Number.isFinite(Number(result.score))) {
        const score = Math.max(0, Math.min(5, Number(result.score)));
        const band = scoreBand(score);
        cells.push(`<button class="daily-archive-day ${band.className}" type="button" data-date="${key}" aria-label="${dateLabel(key)}: ${score.toFixed(1)} out of 5.0. ${band.label}. Activate to play this date’s archive challenge." title="${dateLabel(key)} · ${score.toFixed(1)} / 5.0 · Play archive challenge">${day}</button>`);
      } else if (key <= currentDate && key >= '2026-12-01') {
        cells.push(`<button class="daily-archive-day archive-unplayed" type="button" data-date="${key}" aria-label="Play the archived Daily Challenge for ${dateLabel(key)}. Not played yet." title="Play archived challenge · ${dateLabel(key)}">${day}</button>`);
      } else {
        cells.push('<span class="daily-archive-day archive-future" aria-hidden="true"></span>');
      }
    }
    const trailing = (7 - cells.length % 7) % 7;
    for (let i = 0; i < trailing; i++) cells.push('<span class="daily-archive-empty" aria-hidden="true"></span>');
    $('daily-archive-days').innerHTML = cells.join('');
    $('daily-archive-detail').textContent = '';
    $('daily-archive-days').querySelectorAll('button[data-date]').forEach(button => button.addEventListener('click', () => {
      const key = button.dataset.date, result = results[key];
      const scoreText = result && Number.isFinite(Number(result.score)) ? `${Number(result.score).toFixed(1)} / 5.0 · ${scoreBand(Number(result.score)).label}.` : 'Not played yet.';
      $('daily-archive-detail').textContent = `${dateLabel(key)} · Opening this date’s challenge for archive practice. ${scoreText}`;
      window.dispatchEvent(new CustomEvent('bsl-daily-archive-select', { detail: { date: key } }));
    }));
  }
  function moveMonth(offset) {
    if (!shownMonth) return;
    const date = monthDate(shownMonth); date.setUTCMonth(date.getUTCMonth() + offset); shownMonth = monthKey(date);
    const game = window.BSLHistoryGame;
    render(game.getProgress(), game.getLondonDate());
  }
  $('daily-archive-prev')?.addEventListener('click', () => moveMonth(-1));
  $('daily-archive-next')?.addEventListener('click', () => moveMonth(1));
  window.BSLHistoryArchive = { render };
})();
