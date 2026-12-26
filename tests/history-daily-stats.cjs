const assert = require('node:assert/strict');
require('../history-daily-stats.js');
const stats = globalThis.BSLHistoryDailyStats;

assert.equal(stats.shiftDateKey('2026-01-01', -1), '2025-12-31', 'day shifting crosses a year boundary');
assert.equal(stats.shiftDateKey('2024-03-01', -1), '2024-02-29', 'day shifting respects leap years');
assert.equal(stats.shiftDateKey('2026-02-30', -1), '', 'invalid dates are rejected');

const empty = stats.summarize({}, '2026-01-01');
assert.equal(empty.date, '2026-01-01');
assert.equal(empty.today, null);
assert.equal(empty.yesterday, null);
assert.equal(empty.sevenDayCompletedDays, 0);
assert.equal(empty.sevenDayAverage, null);
assert.equal(empty.currentStreak, 0);

const progress = {
  currentDailyStreak: 2,
  dailyResults: {
    '2025-12-25': { score: 5, correct: 5, total: 5 },
    '2025-12-26': { score: 2, correct: 2, total: 5, completedAt: '2025-12-26T10:00:00.000Z' },
    '2025-12-30': { score: 1, correct: 1, total: 5, completedAt: '2025-12-30T10:00:00.000Z' },
    '2025-12-31': { score: 3, correct: 3, total: 5, completedAt: '2025-12-31T10:00:00.000Z' },
    '2026-01-01': { score: 5, correct: 5, total: 5, completedAt: '2026-01-01T10:00:00.000Z' },
    '2026-01-02': { score: 'invalid', total: 5 }
  }
};
const summary = stats.summarize(progress, '2026-01-01');
assert.equal(summary.today.score, 5);
assert.equal(summary.yesterday.score, 3);
assert.equal(summary.sevenDayCompletedDays, 4, 'the rolling week includes only valid completed daily results');
assert.equal(summary.sevenDayAverage, 2.75, 'the average spans the seven calendar dates ending today');
assert.equal(summary.currentStreak, 2);

const text = stats.shareText(progress, '2026-01-01', 'https://example.test/history.html');
assert.match(text, /Today: 5\/5/);
assert.match(text, /Yesterday: 3\/5/);
assert.match(text, /7-day average: 2\.8\/5 \(4 days played\)/);
assert.match(text, /Current streak: 2 days/);
assert.match(text, /https:\/\/example\.test\/history\.html/);
assert.doesNotMatch(text, /Paddy|DH\d{3}/, 'share text contains no card titles or IDs');

assert.match(stats.shareText({}, '2026-01-01'), /Yesterday: no result/);
console.log('PASS local daily score summaries, date boundaries, weekly averages, streak and spoiler-free share text');
