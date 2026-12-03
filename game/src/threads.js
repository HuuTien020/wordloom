// The Loom's threads: every word you weave leaves a glowing thread across the tiles
// it used. Cross an old thread with your next word and the word pays double for
// every crossing. Threads fade after a few later words, so you keep weaving.
import { THREAD_LIFE_WORDS, THREAD_MAX_COUNTED } from './config.js';

/** No threads yet: a round starts with a bare loom. */
export function newThreads() {
  return [];
}

/**
 * Lay a thread along `path`. `word` is kept for the score popup. Every older
 * thread grows one word older; the oldest fade out.
 */
export function addThread(threads, path, word) {
  for (const thread of threads) thread.age += 1;
  threads.push({ cells: path.map((cell) => ({ r: cell.r, c: cell.c })), word, age: 0 });
  return threads.filter((thread) => thread.age < THREAD_LIFE_WORDS);
}

/**
 * How many of `path`'s cells lie on a living thread. Each crossing doubles the
 * word's points, up to the cap. A cell shared by two threads still counts once.
 */
export function crossings(threads, path) {
  const onThread = new Set();
  for (const thread of threads) {
    for (const cell of thread.cells) onThread.add(`${cell.r},${cell.c}`);
  }
  let count = 0;
  for (const cell of path) {
    if (onThread.has(`${cell.r},${cell.c}`)) count += 1;
  }
  return Math.min(count, THREAD_MAX_COUNTED);
}
