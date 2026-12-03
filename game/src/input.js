// How the player picks letters: drag or tap tiles with mouse or touch, or type the
// word and let the game find the path. This file owns the pointer and the search;
// the game owns what a finished path means.
import { adjacent, neighbours } from './board.js';
import { GRID } from './config.js';

/** The cell a tile element stands for, from its data-r and data-c. */
function cellOf(element) {
  const tile = element.closest('[data-r]');
  if (tile === null) return null;
  return { r: Number(tile.dataset.r), c: Number(tile.dataset.c) };
}

/**
 * Wire the grid's pointer: press to start a word, drag or tap neighbours to grow
 * it, release to finish. `handlers` gets start(cell), move(cell) and end().
 * Returns a function that unwires it all.
 */
export function attachPointer(grid, handlers) {
  let dragging = false;

  function onDown(event) {
    const cell = cellOf(event.target);
    if (cell === null) return;
    event.preventDefault();
    dragging = true;
    handlers.start(cell);
  }

  function onOver(event) {
    if (!dragging) return;
    const cell = cellOf(event.target);
    if (cell === null) return;
    handlers.move(cell);
  }

  function onUp() {
    if (!dragging) return;
    dragging = false;
    handlers.end();
  }

  grid.addEventListener('pointerdown', onDown);
  grid.addEventListener('pointerover', onOver);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onUp);
  return () => {
    grid.removeEventListener('pointerdown', onDown);
    grid.removeEventListener('pointerover', onOver);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onUp);
  };
}

/**
 * A path through neighbouring tiles that spells `word` on `board`, or null when
 * the board holds no such path. Depth-first, so typing finds the word if it is
 * there at all.
 */
export function findPath(board, word) {
  const letters = word.toUpperCase().split('');
  const used = new Set();
  const path = [];

  function walk(index, cell) {
    const tile = board.cells[cell.r][cell.c];
    if (tile === null || tile.letter !== letters[index]) return null;
    const key = `${cell.r},${cell.c}`;
    if (used.has(key)) return null;
    used.add(key);
    path.push(cell);
    if (index === letters.length - 1) return [...path];
    for (const next of neighbours(cell)) {
      const found = walk(index + 1, next);
      if (found !== null) return found;
    }
    used.delete(key);
    path.pop();
    return null;
  }

  for (let r = 0; r < GRID; r += 1) {
    for (let c = 0; c < GRID; c += 1) {
      const found = walk(0, { r, c });
      if (found !== null) return found;
    }
  }
  return null;
}

/** True when `cell` may follow `path`: a neighbour the path does not hold yet. */
export function canFollow(path, cell) {
  if (path.length === 0) return true;
  const last = path[path.length - 1];
  if (!adjacent(last, cell)) return false;
  return !path.some((step) => step.r === cell.r && step.c === cell.c);
}
