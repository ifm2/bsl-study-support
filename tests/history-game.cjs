const assert = require('node:assert/strict');
require('../history-game.js');
const game = globalThis.BSLHistoryGame;

const cards = Array.from({ length: 25 }, (_, i) => ({ id: `DH${String(i + 1).padStart(3, '0')}`, year: 1000 + i * 10, datePrecision: 'Year', gameplayEligible: true }));
const drafts = [{ id: 'draft', year: 100, gameplayEligible: false }];

assert.deepEqual(game.LENGTHS, [5, 10, 15, 20]);
assert.equal(game.eligibleCards([...cards, cards[0], ...drafts]).length, 25);
const impreciseCards = [
  { id: 'year', year: 1700, datePrecision: 'Year', gameplayEligible: true },
  { id: 'exact', year: 1800, datePrecision: 'Exact', gameplayEligible: true },
  { id: 'circa', year: 1900, datePrecision: 'Circa', gameplayEligible: true },
  { id: 'range', year: 1950, datePrecision: 'Range', gameplayEligible: true },
  { id: 'missing', year: 2000, datePrecision: '', gameplayEligible: true }
];
assert.deepEqual(game.yearPrecisionCards(impreciseCards).map(card => card.id), ['year', 'exact']);
assert.equal(game.selectDeck([...cards.slice(0, 4), ...impreciseCards.slice(2)], 5).reason, 'insufficient-cards');
assert.equal(game.createDailyDeck([...cards.slice(0, 5), ...impreciseCards.slice(2)], '2026-01-01').reason, 'insufficient-cards');
assert.equal(game.selectDeck(cards, 5, () => 0).cards.length, 5);
assert.equal(game.selectDeck(cards, 6).reason, 'invalid-length');
assert.equal(game.selectDeck(cards.slice(0, 3), 5).reason, 'insufficient-cards');
for (const n of game.LENGTHS) {
  const selected = game.selectTimelineDeck(cards, n, () => 0);
  assert.equal(selected.ok, true);
  assert.equal(selected.challenges.length, n);
  assert.equal(selected.cards.length, n + 1);
  assert.equal(selected.anchor.id, selected.cards[0].id);
}
const shortTimeline = game.selectTimelineDeck(cards.slice(0, 5), 5);
assert.equal(shortTimeline.reason, 'insufficient-cards');
assert.equal(shortTimeline.requested, 6);

for (const [difference, expected] of [[0,100],[1,80],[5,80],[6,60],[10,60],[11,40],[25,40],[26,20],[50,20],[51,0]]) {
  assert.equal(game.scoreYearGuess(1900 + difference, 1900).points, expected, `difference ${difference}`);
}
assert.equal(game.scoreYearGuess('not a year', 1900).valid, false);

const timeline = game.createTimeline({ id: 'a', year: 1880 });
const after = game.placeCard(timeline, { id: 'b', year: 1900 }, 1);
assert.equal(after.correct, true);
const between = game.placeCard([...timeline, { id: 'c', year: 2000 }], { id: 'd', year: 1900 }, 1);
assert.equal(between.correct, true);
const misplaced = game.placeCard(timeline, { id: 'e', year: 1900 }, 0);
assert.equal(misplaced.correct, false);
assert.deepEqual(misplaced.timeline.map(card => card.year), [1880, 1900]);
const sameYear = [{ year: 1880 }, { year: 1900 }, { year: 1900 }, { year: 2000 }];
assert.equal(game.insertionIsCorrect(sameYear, { year: 1900 }, 1), true);
assert.equal(game.insertionIsCorrect(sameYear, { year: 1900 }, 3), true);

assert.equal(game.getLondonDate(new Date('2026-01-01T00:30:00Z')), '2026-01-01');
const dailyA = game.createDailyDeck(cards, '2026-01-01');
const dailyB = game.createDailyDeck([...cards].reverse(), '2026-01-01');
assert.equal(dailyA.ok, true);
assert.deepEqual([dailyA.anchor.id, ...dailyA.challenges.map(c => c.id)], [dailyB.anchor.id, ...dailyB.challenges.map(c => c.id)]);
assert.equal(new Set([dailyA.anchor.id, ...dailyA.challenges.map(c => c.id)]).size, 6);
assert.equal(game.createDailyDeck(cards.slice(0, 5), '2026-01-01').reason, 'insufficient-cards');
for (const n of game.LENGTHS) {
  const dailyLength = game.createDailyDeck(cards, '2026-01-01', n);
  assert.equal(dailyLength.ok, true);
  assert.equal(dailyLength.challenges.length, n);
}
const filterCards = cards.map((card, index) => ({
  ...card,
  categories: index % 2 ? ['Technology'] : ['Language', 'People'],
  difficulty: index % 3 === 0 ? 1 : 2
}));
const filteredDaily = game.createDailyDeck(filterCards, '2026-01-01', 5, { categories: ['Technology', 'Language'], difficulty: 1 });
const filteredDailyReversed = game.createDailyDeck([...filterCards].reverse(), '2026-01-01', 5, { categories: ['Language', 'Technology'], difficulty: '1' });
assert.equal(filteredDaily.ok, true);
assert.deepEqual([filteredDaily.anchor.id, ...filteredDaily.challenges.map(card => card.id)], [filteredDailyReversed.anchor.id, ...filteredDailyReversed.challenges.map(card => card.id)], 'filtered daily selection is independent of input and category order');
assert.equal(filteredDaily.challenges.length, 5);
assert.ok([filteredDaily.anchor, ...filteredDaily.challenges].every(card => card.difficulty === 1 && card.categories.some(category => ['Technology', 'Language'].includes(category))));
assert.equal(game.createDailyDeck(filterCards, '2026-01-01', 5, { categories: ['Arts'] }).reason, 'insufficient-cards');
assert.equal(game.createDailyDeck(filterCards, '2026-01-01', 6).reason, 'invalid-length');

const memory = new Map();
const storage = { getItem: key => memory.get(key) || null, setItem: (key, value) => memory.set(key, value), removeItem: key => memory.delete(key) };
assert.equal(game.saveProgress({ gamesCompleted: 2 }, storage), true);
assert.equal(game.getProgress(storage).gamesCompleted, 2);
memory.set(game.STORAGE_KEY, JSON.stringify({
  version: game.STORAGE_VERSION,
  gamesCompleted: 'many', yearGuesses: -2, exactGuesses: 3.5, lastDailyDate: 'yesterday',
  dailyResults: null, preferences: 'not-an-object', gamesByMode: [],
  cardStats: { valid: { attempts: 2, correct: 1, incorrect: 1 }, bad: 'invalid' },
  categoryStats: null
}));
const sanitized = game.getProgress(storage);
assert.equal(sanitized.gamesCompleted, 0);
assert.equal(sanitized.yearGuesses, 0);
assert.equal(sanitized.exactGuesses, 0);
assert.equal(sanitized.lastDailyDate, '');
assert.deepEqual(sanitized.dailyResults, {});
assert.deepEqual(sanitized.preferences, {});
assert.deepEqual(sanitized.gamesByMode, {});
assert.deepEqual(sanitized.cardStats.valid, { attempts: 2, correct: 1, incorrect: 1 });
assert.equal(sanitized.cardStats.bad, undefined);
assert.deepEqual(sanitized.categoryStats, {});
memory.set(game.STORAGE_KEY, JSON.stringify({ version: game.STORAGE_VERSION, dailyResults: 'oops', preferences: null, cardStats: 42, categoryStats: [], gamesByMode: { daily: 'x' }, lastDailyDate: '2027-02-30' }));
const malformedNested = game.getProgress(storage);
assert.deepEqual(malformedNested.dailyResults, {});
assert.deepEqual(malformedNested.preferences, {});
assert.deepEqual(malformedNested.cardStats, {});
assert.deepEqual(malformedNested.categoryStats, {});
assert.equal(malformedNested.gamesByMode.daily, 0);
assert.equal(malformedNested.lastDailyDate, '');
memory.set(game.STORAGE_KEY, '{broken');
assert.equal(game.getProgress(storage).gamesCompleted, 0);
assert.equal(game.resetProgress(storage), true);
const failingStorage = { getItem() { throw Error('disabled'); }, setItem() { throw Error('disabled'); }, removeItem() { throw Error('disabled'); } };
assert.equal(game.getProgress(failingStorage).version, game.STORAGE_VERSION);
assert.equal(game.saveProgress({}, failingStorage), false);
assert.equal(game.resetProgress(failingStorage), false);

let progress = game.emptyProgress();
progress = game.recordYearGuess(progress, game.scoreYearGuess(1900, 1900));
assert.equal(progress.exactGuesses, 1);
progress = game.recordYearGuess(progress, game.scoreYearGuess(1901, 1900), { id: 'DH-YEAR', categories: ['History'], year: 1900 });
assert.deepEqual(progress.cardStats['DH-YEAR'], { attempts: 1, correct: 0, incorrect: 1 });
assert.deepEqual(progress.categoryStats.History, { attempts: 1, correct: 0, incorrect: 1 });
assert.equal(progress.placementsAttempted, 0);
progress = game.recordDailyResult(progress, '2026-01-01', { score: 3 });
assert.equal(game.recordDailyResult(progress, '2026-01-01', { score: 1 }), progress);
assert.equal(progress.dailyResults['2026-01-01'].score, 3);

progress = game.recordGameCompleted(progress, 'guess-year', { score: 320 });
progress = game.recordGameCompleted(progress, 'solo', { score: 4 });
assert.equal(progress.gamesCompleted, 2);
assert.equal(progress.gamesByMode['guess-year'], 1);
assert.equal(progress.bestYearScore, 320);
assert.equal(progress.bestSoloScore, 4);
progress = game.recordPlacement(progress, { id: 'DH001', categories: ['Language', 'People'] }, true);
progress = game.recordPlacement(progress, { id: 'DH001', categories: ['Language'] }, false);
assert.deepEqual(progress.cardStats.DH001, { attempts: 2, correct: 1, incorrect: 1 });
assert.deepEqual(progress.categoryStats.Language, { attempts: 2, correct: 1, incorrect: 1 });
assert.deepEqual(progress.categoryStats.People, { attempts: 1, correct: 1, incorrect: 0 });
assert.equal(progress.placementsAttempted, 2);
assert.equal(progress.placementsCorrect, 1);
progress = game.recordDailyCompletion(progress, '2027-01-01', { score: 3 }, new Date('2027-01-01T12:00:00Z'));
progress = game.recordDailyCompletion(progress, '2027-01-02', { score: 5 }, new Date('2027-01-02T12:00:00Z'));
assert.equal(progress.currentDailyStreak, 2);
assert.equal(progress.bestDailyStreak, 2);
const afterToday = progress;
progress = game.recordDailyCompletion(progress, '2027-01-02', { score: 1 }, new Date('2027-01-02T13:00:00Z'));
assert.equal(progress, afterToday);
progress = game.recordDailyCompletion(progress, '2027-01-04', { score: 4 }, new Date('2027-01-04T12:00:00Z'));
assert.equal(progress.currentDailyStreak, 1);
assert.equal(progress.bestDailyStreak, 2);
progress = game.setPreference(progress, 'hintsEnabled', false);
assert.equal(progress.preferences.hintsEnabled, false);

console.log('PASS history game logic, same-year placement, daily determinism and local progress');
