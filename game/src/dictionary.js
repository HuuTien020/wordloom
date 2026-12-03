// The Loom's book, as a lookup, and the value of every letter. The word list lives
// in words.js; this file is the part that answers questions about it.
import { WORDS } from './words.js';
import { LENGTH_MULTIPLIER, MAX_WORD, MIN_WORD } from './config.js';

// Scrabble-like values: rare letters pay for being hard to place.
export const LETTER_VALUE = {
  A: 1, B: 3, C: 3, D: 2, E: 1, F: 4, G: 2, H: 4, I: 1, J: 8, K: 5, L: 1, M: 3,
  N: 1, O: 1, P: 3, Q: 10, R: 1, S: 1, T: 1, U: 1, V: 4, W: 4, X: 8, Y: 4, Z: 10,
};

const BOOK = new Set(WORDS);

/** True when `word` is in the book and long enough to score. */
export function isWord(word) {
  const clean = word.toUpperCase();
  return clean.length >= MIN_WORD && clean.length <= MAX_WORD && BOOK.has(clean.toLowerCase());
}

/** The book's words of `length`, for planting on a fresh board. */
export function wordsOfLength(length) {
  return WORDS.filter((word) => word.length === length);
}

/** The letters of `word`, each with its value, gold tiles doubled. */
export function letterValues(word, goldCells = new Set()) {
  return [...word].map((letter, index) => {
    const value = LETTER_VALUE[letter.toUpperCase()] ?? 1;
    return goldCells.has(index) ? value * 2 : value;
  });
}

/**
 * What a word pays before combo and thread bonuses: its letters added, times the
 * length multiplier. `goldCells` holds the positions of gold tiles in the word.
 */
export function basePoints(word, goldCells = new Set()) {
  const letters = letterValues(word, goldCells);
  const sum = letters.reduce((total, value) => total + value, 0);
  return sum * (LENGTH_MULTIPLIER[word.length] ?? 1);
}
