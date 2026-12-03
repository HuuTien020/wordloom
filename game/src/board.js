// The board: a grid of letter tiles, seeded with a few real words so it always
// holds a play, then refilled from above whenever a word is taken out.
import { GRID, LETTER_FREQUENCY, GOLD_CHANCE, PLANTED_WORDS, PLANT_MAX, PLANT_MIN } from './config.js';
import { randomInt, randomPick, shuffle } from './random.js';
import { wordsOfLength } from './dictionary.js';

export const EMPTY = null;

/** A fresh tile: a letter, and whether it rains in gold (worth double). */
function makeTile(letter, gold) {
  return { letter, gold };
}

function randomLetter(rng) {
  return LETTER_FREQUENCY[randomInt(rng, LETTER_FREQUENCY.length)];
}

/** The eight cells around `cell`, inside the board. */
export function neighbours(cell) {
  const found = [];
  for (let dr = -1; dr <= 1; dr += 1) {
    for (let dc = -1; dc <= 1; dc += 1) {
      if (dr === 0 && dc === 0) continue;
      const r = cell.r + dr;
      const c = cell.c + dc;
      if (r >= 0 && r < GRID && c >= 0 && c < GRID) found.push({ r, c });
    }
  }
  return found;
}

/** True when the two cells touch, sides or corners. */
export function adjacent(a, b) {
  return Math.abs(a.r - b.r) <= 1 && Math.abs(a.c - b.c) <= 1 && !(a.r === b.r && a.c === b.c);
}

/** A random walk of `length` cells that never revisits a cell. */
function randomWalk(rng, length) {
  const start = { r: randomInt(rng, GRID), c: randomInt(rng, GRID) };
  const path = [start];
  const used = new Set([`${start.r},${start.c}`]);
  while (path.length < length) {
    const last = path[path.length - 1];
    const options = shuffle(rng, neighbours(last).filter((cell) => !used.has(`${cell.r},${cell.c}`)));
    if (options.length === 0) return null;
    const next = options[0];
    used.add(`${next.r},${next.c}`);
    path.push(next);
  }
  return path;
}

/**
 * Lay `word` on `cells` as a walk, if it fits without clashing with a letter
 * already planted there. Returns the path, or null when it does not fit.
 */
function plantWord(rng, cells, word) {
  for (let attempt = 0; attempt < 40; attempt += 1) {
    const path = randomWalk(rng, word.length);
    if (path === null) continue;
    const clash = path.some((cell, index) => {
      const tile = cells[cell.r][cell.c];
      return tile !== EMPTY && tile.letter !== word[index].toUpperCase();
    });
    if (clash) continue;
    path.forEach((cell, index) => {
      cells[cell.r][cell.c] = makeTile(word[index].toUpperCase(), false);
    });
    return path;
  }
  return null;
}

/** A fresh board: `PLANTED_WORDS` real words hidden in it, the rest random letters. */
export function newBoard(rng) {
  const cells = Array.from({ length: GRID }, () => Array(GRID).fill(EMPTY));
  const planted = [];
  for (let n = 0; n < PLANTED_WORDS; n += 1) {
    const length = PLANT_MIN + randomInt(rng, PLANT_MAX - PLANT_MIN + 1);
    const word = randomPick(rng, wordsOfLength(length));
    const path = plantWord(rng, cells, word);
    if (path !== null) planted.push({ word, path });
  }
  for (let r = 0; r < GRID; r += 1) {
    for (let c = 0; c < GRID; c += 1) {
      if (cells[r][c] === EMPTY) cells[r][c] = makeTile(randomLetter(rng), rng() < GOLD_CHANCE);
    }
  }
  return { cells, planted };
}

/**
 * Take the tiles of `path` out, let the letters above fall, and rain new ones in
 * from the top. Returns the tiles that fell, for the render to animate.
 */
export function clearPath(board, path) {
  const taken = [];
  for (const cell of path) {
    taken.push(board.cells[cell.r][cell.c]);
    board.cells[cell.r][cell.c] = EMPTY;
  }
  return taken;
}

/** Drop every column down and fill the gaps at the top. Needs `rng` for new letters. */
export function refill(board, rng) {
  for (let c = 0; c < GRID; c += 1) {
    let write = GRID - 1;
    for (let r = GRID - 1; r >= 0; r -= 1) {
      if (board.cells[r][c] !== EMPTY) {
        board.cells[write][c] = board.cells[r][c];
        if (write !== r) board.cells[r][c] = EMPTY;
        write -= 1;
      }
    }
    for (let r = write; r >= 0; r -= 1) {
      board.cells[r][c] = makeTile(randomLetter(rng), rng() < GOLD_CHANCE);
    }
  }
}

/** The word spelled by `path` on `board`, as the player sees it. */
export function wordAt(board, path) {
  return path.map((cell) => board.cells[cell.r][cell.c]?.letter ?? '').join('');
}
