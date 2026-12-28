(function (root) {
  'use strict';

  // Challenge lengths count all displayed event cards, including a timeline's starting anchor.
  const LENGTHS = [6, 10, 15, 20];
  const DEFAULT_THRESHOLDS = [
    { maxDifference: 0, points: 100 },
    { maxDifference: 5, points: 80 },
    { maxDifference: 10, points: 60 },
    { maxDifference: 25, points: 40 },
    { maxDifference: 50, points: 20 },
    { maxDifference: Infinity, points: 0 }
  ];
  const STORAGE_KEY = 'bslHistoryProgress';
  const STORAGE_VERSION = 1;
  const EXACT_YEAR_PRECISIONS = new Set(['year', 'exact']);

  function eligibleCards(cards) {
    const seen = new Set();
    return (cards || []).filter(card => {
      if (!card || !card.gameplayEligible || !card.id || !Number.isInteger(Number(card.year))) return false;
      const id = String(card.id);
      if (seen.has(id)) return false;
      seen.add(id);
      return true;
    });
  }

  function yearPrecisionCards(cards) {
    return eligibleCards(cards).filter(card => {
      const precision = String(card.datePrecision || '').trim().toLowerCase();
      if (!precision) return false;
      return EXACT_YEAR_PRECISIONS.has(precision);
    });
  }

  function shuffle(items, random = Math.random) {
    const result = [...items];
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }

  function selectDeck(cards, length, random = Math.random) {
    if (!LENGTHS.includes(Number(length))) return { ok: false, reason: 'invalid-length', cards: [] };
    const eligible = yearPrecisionCards(cards);
    if (eligible.length < Number(length)) return { ok: false, reason: 'insufficient-cards', requested: Number(length), available: eligible.length, cards: [] };
    return { ok: true, cards: shuffle(eligible, random).slice(0, Number(length)) };
  }

  function selectTimelineDeck(cards, totalCount, random = Math.random) {
    if (!LENGTHS.includes(Number(totalCount))) return { ok: false, reason: 'invalid-length', cards: [] };
    const needed = Number(totalCount);
    const eligible = yearPrecisionCards(cards);
    if (eligible.length < needed) return { ok: false, reason: 'insufficient-cards', requested: needed, totalCount: Number(totalCount), available: eligible.length, cards: [] };
    const selected = shuffle(eligible, random).slice(0, needed);
    return { ok: true, anchor: selected[0], challenges: selected.slice(1), cards: selected };
  }

  function filterDailyCards(cards, filters = {}) {
    const selectedCategories = new Set(Array.isArray(filters.categories) ? filters.categories.map(String) : []);
    const selectedDifficulty = filters.difficulty === undefined || filters.difficulty === null || String(filters.difficulty).trim() === ''
      ? ''
      : String(filters.difficulty).trim();
    return yearPrecisionCards(cards).filter(card => {
      const categoryMatch = !selectedCategories.size || (card.categories || []).some(category => selectedCategories.has(String(category)));
      const difficultyMatch = !selectedDifficulty || String(card.difficulty) === selectedDifficulty;
      return categoryMatch && difficultyMatch;
    });
  }

  function scoreYearGuess(guess, year, thresholds = DEFAULT_THRESHOLDS) {
    const guessedYear = Number(guess);
    const correctYear = Number(year);
    if (!Number.isInteger(guessedYear) || !Number.isInteger(correctYear)) return { valid: false, points: 0, difference: null };
    const difference = Math.abs(guessedYear - correctYear);
    const sorted = [...thresholds].sort((a, b) => a.maxDifference - b.maxDifference);
    const match = sorted.find(item => difference <= item.maxDifference);
    return { valid: true, guessedYear, correctYear, difference, points: match ? match.points : 0 };
  }

  function createTimeline(anchor) {
    if (!anchor || !Number.isInteger(Number(anchor.year))) throw new TypeError('A valid anchor card is required.');
    return [anchor];
  }

  function insertionIsCorrect(timeline, card, position) {
    if (!Array.isArray(timeline) || !card || !Number.isInteger(position) || position < 0 || position > timeline.length) return false;
    const year = Number(card.year);
    if (!Number.isInteger(year) || timeline.some(item => !Number.isInteger(Number(item.year)))) return false;
    const previous = timeline[position - 1];
    const next = timeline[position];
    return (!previous || Number(previous.year) <= year) && (!next || year <= Number(next.year));
  }

  function placeCard(timeline, card, position) {
    const correct = insertionIsCorrect(timeline, card, position);
    const nextTimeline = [...timeline];
    const correctPosition = nextTimeline.findIndex(item => Number(item.year) > Number(card.year));
    const actualPosition = correctPosition === -1 ? nextTimeline.length : correctPosition;
    nextTimeline.splice(actualPosition, 0, card);
    return { correct, timeline: nextTimeline, correctPosition: actualPosition };
  }

  function compactPlacementAttempts(previous, nextMessage) {
    const messages = Array.isArray(previous) ? previous.map(String) : [];
    let message = String(nextMessage || '').trim();
    if (!message) return messages;
    const between = message.match(/^Not between (.+) and (.+)$/);
    if (between) {
      const [, lowerYear, upperYear] = between;
      const afterIndex = messages.indexOf(`Not after ${upperYear}`);
      const beforeIndex = messages.indexOf(`Not before ${lowerYear}`);
      if (afterIndex >= 0) {
        messages.splice(afterIndex, 1);
        message = `Not after ${lowerYear}`;
      } else if (beforeIndex >= 0) {
        messages.splice(beforeIndex, 1);
        message = `Not before ${upperYear}`;
      }
    }
    const bound = message.match(/^Not (after|before) (.+)$/);
    if (bound) {
      const [, direction, year] = bound;
      const prefix = `Not ${direction} `;
      const existingIndex = messages.findIndex(item => item.startsWith(prefix));
      if (existingIndex >= 0) {
        const previousYear = messages[existingIndex].slice(prefix.length);
        const currentNumber = Number(year);
        const previousNumber = Number(previousYear);
        if (Number.isFinite(currentNumber) && Number.isFinite(previousNumber)) {
          const tighter = direction === 'after' ? currentNumber < previousNumber : currentNumber > previousNumber;
          if (tighter) messages[existingIndex] = message;
        } else if (messages[existingIndex] !== message) {
          messages.push(message);
        }
        return messages;
      }
    }
    if (!messages.includes(message)) messages.push(message);
    return messages;
  }

  function getLondonDate(now = new Date()) {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Europe/London', year: 'numeric', month: '2-digit', day: '2-digit'
    }).formatToParts(now);
    const values = Object.fromEntries(parts.map(part => [part.type, part.value]));
    return `${values.year}-${values.month}-${values.day}`;
  }

  function seededRandom(seedText) {
    let state = 2166136261;
    for (let i = 0; i < seedText.length; i++) {
      state ^= seedText.charCodeAt(i);
      state = Math.imul(state, 16777619);
    }
    return function () {
      state += 0x6D2B79F5;
      let value = state;
      value = Math.imul(value ^ (value >>> 15), value | 1);
      value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
      return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
    };
  }

  function createDailyDeck(cards, date = getLondonDate()) {
    const totalCount = 6;
    const eligible = yearPrecisionCards(cards).sort((a, b) => String(a.id) < String(b.id) ? -1 : String(a.id) > String(b.id) ? 1 : 0);
    if (eligible.length < totalCount) return { ok: false, reason: 'insufficient-cards', requested: totalCount, available: eligible.length, cards: [] };
    const chosen = shuffle(eligible, seededRandom(`${date}|${eligible.map(card => card.id).join('|')}`)).slice(0, totalCount);
    return { ok: true, date, anchor: chosen[0], challenges: chosen.slice(1), cards: chosen };
  }

  function emptyProgress() {
    return {
      version: STORAGE_VERSION, gamesCompleted: 0, gamesByMode: {},
      yearGuesses: 0, exactGuesses: 0, totalYearError: 0, bestYearScore: 0,
      placementsAttempted: 0, placementsCorrect: 0, bestSoloScore: 0,
      cardStats: {}, categoryStats: {}, dailyResults: {}, currentDailyStreak: 0,
      bestDailyStreak: 0, lastDailyDate: '', preferences: {}
    };
  }

  function safeCounter(value) {
    return Number.isInteger(value) && value >= 0 ? value : 0;
  }

  function safeStatsMap(value) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
    const result = {};
    for (const [key, raw] of Object.entries(value)) {
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) continue;
      result[key] = {
        attempts: safeCounter(raw.attempts),
        correct: safeCounter(raw.correct),
        incorrect: safeCounter(raw.incorrect)
      };
    }
    return result;
  }

  function safeObjectMap(value) {
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  }

  function sanitizeProgress(parsed) {
    const defaults = emptyProgress();
    const progress = { ...defaults, ...parsed, version: STORAGE_VERSION };
    for (const key of ['gamesCompleted','yearGuesses','exactGuesses','totalYearError','bestYearScore','placementsAttempted','placementsCorrect','bestSoloScore','currentDailyStreak','bestDailyStreak']) {
      progress[key] = safeCounter(parsed[key]);
    }
    progress.gamesByMode = {};
    for (const [mode, count] of Object.entries(safeObjectMap(parsed.gamesByMode))) progress.gamesByMode[mode] = safeCounter(count);
    progress.cardStats = safeStatsMap(parsed.cardStats);
    progress.categoryStats = safeStatsMap(parsed.categoryStats);
    progress.dailyResults = safeObjectMap(parsed.dailyResults);
    progress.preferences = safeObjectMap(parsed.preferences);
    const dateText = parsed.lastDailyDate;
    const date = typeof dateText === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateText) ? new Date(`${dateText}T00:00:00Z`) : null;
    progress.lastDailyDate = date && !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === dateText ? dateText : '';
    return progress;
  }

  function getProgress(storage) {
    try {
      const target = storage === undefined ? root.localStorage : storage;
      const parsed = JSON.parse(target.getItem(STORAGE_KEY));
      if (!parsed || parsed.version !== STORAGE_VERSION || typeof parsed !== 'object') return emptyProgress();
      return sanitizeProgress(parsed);
    } catch (_) { return emptyProgress(); }
  }

  function saveProgress(progress, storage) {
    try {
      const target = storage === undefined ? root.localStorage : storage;
      target.setItem(STORAGE_KEY, JSON.stringify({ ...emptyProgress(), ...progress, version: STORAGE_VERSION }));
      return true;
    } catch (_) { return false; }
  }

  function resetProgress(storage) {
    try { (storage === undefined ? root.localStorage : storage).removeItem(STORAGE_KEY); return true; }
    catch (_) { return false; }
  }

  function recordYearGuess(progress, outcome, card) {
    if (!outcome || !outcome.valid) return progress;
    const next = {
      ...progress,
      gamesCompleted: progress.gamesCompleted || 0,
      yearGuesses: (progress.yearGuesses || 0) + 1,
      exactGuesses: (progress.exactGuesses || 0) + (outcome.difference === 0 ? 1 : 0),
      totalYearError: (progress.totalYearError || 0) + outcome.difference,
      bestYearScore: Math.max(progress.bestYearScore || 0, outcome.points)
    };
    return card ? recordCardAttempt(next, card, outcome.difference === 0) : next;
  }

  function recordGameCompleted(progress, mode, result = {}) {
    const gamesByMode = { ...(progress.gamesByMode || {}) };
    gamesByMode[mode] = (gamesByMode[mode] || 0) + 1;
    const next = { ...progress, gamesCompleted: (progress.gamesCompleted || 0) + 1, gamesByMode };
    if (mode === 'guess-year') next.bestYearScore = Math.max(next.bestYearScore || 0, Number(result.score) || 0);
    if (mode === 'solo' || mode === 'custom' || mode === 'daily') next.bestSoloScore = Math.max(next.bestSoloScore || 0, Number(result.score) || 0);
    return next;
  }

  function recordPlacement(progress, card, correct) {
    return recordCardAttempt(progress, card, correct, true);
  }

  function recordCardAttempt(progress, card, correct, placement = false) {
    const cardStats = { ...(progress.cardStats || {}) };
    const id = String(card?.id || '');
    if (id) {
      const stat = cardStats[id] || { attempts: 0, correct: 0, incorrect: 0 };
      cardStats[id] = { attempts: stat.attempts + 1, correct: stat.correct + (correct ? 1 : 0), incorrect: stat.incorrect + (correct ? 0 : 1) };
    }
    const categoryStats = { ...(progress.categoryStats || {}) };
    for (const category of new Set(card?.categories || [])) {
      const stat = categoryStats[category] || { attempts: 0, correct: 0, incorrect: 0 };
      categoryStats[category] = { attempts: stat.attempts + 1, correct: stat.correct + (correct ? 1 : 0), incorrect: stat.incorrect + (correct ? 0 : 1) };
    }
    return {
      ...progress, cardStats, categoryStats,
      ...(placement ? {
        placementsAttempted: (progress.placementsAttempted || 0) + 1,
        placementsCorrect: (progress.placementsCorrect || 0) + (correct ? 1 : 0)
      } : {})
    };
  }

  function recordDailyCompletion(progress, date, result, now = new Date()) {
    if (progress.dailyResults?.[date]) return progress;
    const previousDate = progress.lastDailyDate;
    const previousUtcDay = previousDate ? Date.parse(`${previousDate}T12:00:00Z`) : NaN;
    const currentUtcDay = Date.parse(`${date}T12:00:00Z`);
    const consecutive = Number.isFinite(previousUtcDay) && currentUtcDay - previousUtcDay === 86400000;
    const currentDailyStreak = consecutive ? (progress.currentDailyStreak || 0) + 1 : 1;
    const dailyResults = { ...(progress.dailyResults || {}), [date]: { ...result, completedAt: now.toISOString() } };
    return {
      ...progress, dailyResults, lastDailyDate: date, currentDailyStreak,
      bestDailyStreak: Math.max(progress.bestDailyStreak || 0, currentDailyStreak),
      gamesCompleted: (progress.gamesCompleted || 0) + 1,
      gamesByMode: { ...(progress.gamesByMode || {}), daily: ((progress.gamesByMode || {}).daily || 0) + 1 },
      bestSoloScore: Math.max(progress.bestSoloScore || 0, Number(result?.score) || 0)
    };
  }

  function setPreference(progress, key, value) {
    if (typeof key !== 'string' || !key) return progress;
    return { ...progress, preferences: { ...(progress.preferences || {}), [key]: value } };
  }

  function recordDailyResult(progress, date, result) {
    const dailyResults = { ...(progress.dailyResults || {}) };
    if (dailyResults[date]) return progress;
    dailyResults[date] = { ...result, completedAt: new Date().toISOString() };
    return { ...progress, dailyResults };
  }

  root.BSLHistoryGame = {
    LENGTHS, DEFAULT_THRESHOLDS, STORAGE_KEY, STORAGE_VERSION,
    eligibleCards, yearPrecisionCards, selectDeck, selectTimelineDeck, scoreYearGuess, createTimeline, insertionIsCorrect, placeCard, compactPlacementAttempts,
    getLondonDate, createDailyDeck, filterDailyCards, emptyProgress, getProgress, saveProgress, resetProgress,
    recordYearGuess, recordGameCompleted, recordCardAttempt, recordPlacement, recordDailyCompletion, setPreference, recordDailyResult
  };
})(typeof window !== 'undefined' ? window : globalThis);
