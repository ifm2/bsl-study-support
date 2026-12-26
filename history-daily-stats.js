'use strict';
((root) => {
  const DEFAULT_SITE_URL = 'https://ifm2.github.io/bsl-study-support/history.html';

  function validDateKey(value) {
    const key = String(value || '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) return '';
    const [year, month, day] = key.split('-').map(Number);
    const date = new Date(Date.UTC(year, month - 1, day, 12));
    return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === key ? key : '';
  }

  function shiftDateKey(dateKey, offset) {
    const key = validDateKey(dateKey);
    if (!key || !Number.isInteger(offset)) return '';
    const date = new Date(`${key}T12:00:00.000Z`);
    date.setUTCDate(date.getUTCDate() + offset);
    return date.toISOString().slice(0, 10);
  }

  function normalizeResult(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    const score = Number(raw.score);
    const total = Number(raw.total);
    if (!Number.isFinite(score) || !Number.isFinite(total) || total <= 0 || score < 0) return null;
    return {
      score,
      correct: Number.isFinite(Number(raw.correct)) ? Number(raw.correct) : score,
      total,
      completedAt: typeof raw.completedAt === 'string' ? raw.completedAt : ''
    };
  }

  function summarize(progress, dateKey) {
    const date = validDateKey(dateKey);
    const dailyResults = progress && progress.dailyResults && typeof progress.dailyResults === 'object' && !Array.isArray(progress.dailyResults)
      ? progress.dailyResults
      : {};
    const today = date ? normalizeResult(dailyResults[date]) : null;
    const yesterdayKey = date ? shiftDateKey(date, -1) : '';
    const yesterday = yesterdayKey ? normalizeResult(dailyResults[yesterdayKey]) : null;
    const week = [];
    if (date) {
      for (let offset = -6; offset <= 0; offset++) {
        const key = shiftDateKey(date, offset);
        const result = normalizeResult(dailyResults[key]);
        if (result) week.push(result);
      }
    }
    const scoreTotal = week.reduce((sum, result) => sum + result.score, 0);
    const streak = Number(progress?.currentDailyStreak);
    return {
      date,
      today,
      yesterday,
      sevenDayCompletedDays: week.length,
      sevenDayAverage: week.length ? scoreTotal / week.length : null,
      currentStreak: Number.isInteger(streak) && streak > 0 ? streak : 0
    };
  }

  function scoreLine(result) {
    return result ? `${result.score}/${result.total}` : 'no result';
  }

  function shareText(progress, dateKey, siteUrl) {
    const summary = summarize(progress, dateKey);
    const today = summary.today;
    const total = today?.total || summary.yesterday?.total || 5;
    const weekly = summary.sevenDayAverage === null
      ? 'not available yet'
      : `${summary.sevenDayAverage.toFixed(1)}/${total} (${summary.sevenDayCompletedDays} day${summary.sevenDayCompletedDays === 1 ? '' : 's'} played)`;
    const url = String(siteUrl || DEFAULT_SITE_URL).trim();
    return [
      'Deaf History Challenge · Daily Challenge',
      `Date: ${summary.date || String(dateKey || '')}`,
      `Today: ${scoreLine(today)}`,
      `Yesterday: ${scoreLine(summary.yesterday)}`,
      `7-day average: ${weekly}`,
      `Current streak: ${summary.currentStreak} day${summary.currentStreak === 1 ? '' : 's'}`,
      url
    ].filter(Boolean).join('\n');
  }

  root.BSLHistoryDailyStats = Object.freeze({ summarize, shareText, shiftDateKey });
})(typeof window !== 'undefined' ? window : globalThis);
