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

  function formatDate(dateKey) {
    const key = validDateKey(dateKey);
    return key ? `${key.slice(8, 10)}-${key.slice(5, 7)}-${key.slice(0, 4)}` : String(dateKey || '');
  }

  function normalizeResult(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    const score = Number(raw.score);
    const originalTotal = Number(raw.total);
    if (!Number.isFinite(score) || !Number.isFinite(originalTotal) || originalTotal <= 0 || score < 0) return null;
    const legacySixCardCount = originalTotal === 6;
    const total = legacySixCardCount ? 5 : originalTotal;
    const rawCorrect = Number(raw.correct);
    return {
      score,
      correct: Number.isFinite(rawCorrect) ? Math.max(0, rawCorrect - (legacySixCardCount ? 1 : 0)) : score,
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
    if (!result) return 'no result';
    const score = Number(result.score);
    return `${score.toFixed(1)} / ${Number(result.total).toFixed(1)}`;
  }

  function scoreBoard(result) {
    if (!result) return '';
    const total = Math.max(1, Math.min(10, Math.floor(Number(result.total) || 5)));
    const score = Math.max(0, Math.min(total, Number(result.score) || 0));
    const whole = Math.floor(score);
    const partial = score - whole >= 0.05 && whole < total;
    return '🟩'.repeat(whole) + (partial ? '🟨' : '') + '⬜'.repeat(Math.max(0, total - whole - (partial ? 1 : 0)));
  }

  function shareText(progress, dateKey, siteUrl) {
    const summary = summarize(progress, dateKey);
    const today = summary.today;
    const total = today?.total || summary.yesterday?.total || 5;
    const weekly = summary.sevenDayAverage === null
      ? 'not available yet'
      : `${summary.sevenDayAverage.toFixed(1)} / ${Number(total).toFixed(1)} (${summary.sevenDayCompletedDays} day${summary.sevenDayCompletedDays === 1 ? '' : 's'} played)`;
    const url = String(siteUrl || DEFAULT_SITE_URL).trim();
    return [
      'Deaf History Challenge · Daily Challenge',
      `Date: ${formatDate(summary.date || dateKey)}`,
      `Today: ${scoreLine(today)}`,
      scoreBoard(today) ? `Score board: ${scoreBoard(today)}` : '',
      `Yesterday: ${scoreLine(summary.yesterday)}`,
      `7-day average: ${weekly}`,
      `Current streak: ${summary.currentStreak} day${summary.currentStreak === 1 ? '' : 's'}`,
      url
    ].filter(Boolean).join('\n');
  }

  function whatsappUrl(progress, dateKey, siteUrl) {
    return `https://wa.me/?text=${encodeURIComponent(shareText(progress, dateKey, siteUrl))}`;
  }

  function xmlEscape(value) {
    return String(value ?? '').replace(/[&<>\"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '\"': '&quot;', "'": '&apos;' }[character]));
  }

  function storySvg(progress, dateKey, siteUrl) {
    const summary = summarize(progress, dateKey);
    const result = summary.today;
    const score = result ? scoreLine(result) : 'not played';
    const average = summary.sevenDayAverage === null ? '—' : `${summary.sevenDayAverage.toFixed(1)} / ${Number(result?.total || 5).toFixed(1)}`;
    const safeUrl = xmlEscape(String(siteUrl || DEFAULT_SITE_URL).trim());
    const squares = scoreBoard(result);
    const blocks = [...squares].map((square, index) => {
      const colour = square === '🟩' ? '#27764f' : square === '🟨' ? '#d49a24' : '#e7eeeb';
      return `<rect x="${120 + index * 176}" y="880" width="136" height="136" rx="24" fill="${colour}"/>`;
    }).join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920" viewBox="0 0 1080 1920"><rect width="1080" height="1920" fill="#f3f7f5"/><rect x="48" y="48" width="984" height="1824" rx="48" fill="#fff" stroke="#cbded7" stroke-width="4"/><text x="96" y="210" fill="#173e4c" font-family="Arial, sans-serif" font-size="42" font-weight="700">DEAF HISTORY CHALLENGE</text><text x="96" y="310" fill="#167678" font-family="Arial, sans-serif" font-size="34">DAILY CHALLENGE · ${xmlEscape(formatDate(summary.date || dateKey))}</text><text x="96" y="610" fill="#173e4c" font-family="Arial, sans-serif" font-size="52" font-weight="700">TODAY’S SCORE</text><text x="96" y="770" fill="#167678" font-family="Arial, sans-serif" font-size="118" font-weight="800">${xmlEscape(score)}</text>${blocks}<text x="96" y="1160" fill="#31535a" font-family="Arial, sans-serif" font-size="38">7-day average: ${xmlEscape(average)}</text><text x="96" y="1240" fill="#31535a" font-family="Arial, sans-serif" font-size="38">Streak: ${summary.currentStreak} day${summary.currentStreak === 1 ? '' : 's'}</text><text x="96" y="1580" fill="#173e4c" font-family="Arial, sans-serif" font-size="30">Play today’s challenge:</text><text x="96" y="1640" fill="#167678" font-family="Arial, sans-serif" font-size="25">${safeUrl}</text><text x="96" y="1745" fill="#657b78" font-family="Arial, sans-serif" font-size="24">No card answers included · Share your result</text></svg>`;
  }

  root.BSLHistoryDailyStats = Object.freeze({ summarize, shareText, shiftDateKey, formatDate, whatsappUrl, storySvg });
})(typeof window !== 'undefined' ? window : globalThis);
