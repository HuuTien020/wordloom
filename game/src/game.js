// The game itself: the round, the score, the combo and the threads. The board, the
// input and the render are other files'; this one decides what a move means.
import {
  COMBO_MAX, COMBO_WINDOW_MS, LEVEL_BONUS_SECONDS, LEVEL_EVERY_WORDS,
  MIN_WORD, ROUND_SECONDS,
} from './config.js';
import { newBoard, clearPath, refill, wordAt } from './board.js';
import { addThread, crossings, newThreads } from './threads.js';
import { basePoints, isWord } from './dictionary.js';
import { WORDS } from './words.js';
import { attachPointer, canFollow, findPath } from './input.js';
import { createRenderer } from './render.js';
import {
  setSoundEnabled, soundEnabled, soundLevel, soundMiss, soundSelect, soundTick, soundWord,
} from './sound.js';
import { mulberry32, shuffle } from './random.js';

const BEST_KEY = 'wordloom-best';

/** The seconds left, never below zero. */
function timeLeftOf(game) {
  return Math.max(0, (game.endsAt - Date.now()) / 1000);
}

export function createGame(root, options = {}) {
  const rng = mulberry32(options.seed ?? (Date.now() % 2147483647));
  const frozen = options.frozen === true; // screenshot scenes never run the clock
  const game = {
    screen: 'title',
    board: newBoard(rng),
    threads: newThreads(),
    path: [],
    typed: '',
    score: 0,
    best: Number(localStorage.getItem(BEST_KEY) ?? 0) || 0,
    level: 1,
    wordsWoven: 0,
    combo: 0,
    bestCombo: 0,
    lastWordAt: 0,
    comboDeadline: 0,
    found: [],
    longest: '',
    endsAt: 0,
    timeMax: ROUND_SECONDS,
    paused: false,
    sound: soundEnabled(),
    tickedSecond: -1,
  };

  const render = createRenderer(root, {
    play: () => startRound(),
    submit: () => submitPath(),
    clear: () => clearSelection(),
    toggleSound: () => {
      game.sound = !game.sound;
      setSoundEnabled(game.sound);
      drawAll();
    },
    showHelp: () => {
      if (game.screen === 'play') pauseRound(true);
      render.showHelp();
    },
    closeHelp: () => {
      if (game.screen === 'play' && game.paused) resumeRound();
      else render.showTitle(game.best);
      drawAll();
    },
    togglePause: () => {
      if (game.screen !== 'play') return;
      if (game.paused) resumeRound();
      else pauseRound(true);
    },
  });

  attachPointer(render.grid, {
    start: (cell) => {
      if (game.screen !== 'play' || game.paused) return;
      game.path = [cell];
      game.typed = '';
      soundSelect();
      drawAll();
    },
    move: (cell) => {
      if (game.screen !== 'play' || game.paused || game.path.length === 0) return;
      if (canFollow(game.path, cell)) {
        game.path.push(cell);
        soundSelect();
        drawAll();
      }
    },
    end: () => {
      if (game.screen !== 'play' || game.paused || game.path.length === 0) return;
      submitPath();
    },
  });

  function threadCells() {
    const cells = new Set();
    for (const thread of game.threads) {
      for (const cell of thread.cells) cells.add(`${cell.r},${cell.c}`);
    }
    return cells;
  }

  function currentWord() {
    if (game.typed !== '') return game.typed;
    return wordAt(game.board, game.path);
  }

  /** What the word on the bar would pay, with combo and threads, as a line. */
  function previewPoints(word, path) {
    const goldCells = new Set();
    path.forEach((cell, index) => {
      if (game.board.cells[cell.r][cell.c]?.gold) goldCells.add(index);
    });
    const base = basePoints(word, goldCells);
    const cross = crossings(game.threads, path);
    const combo = game.combo > 0 && Date.now() < game.comboDeadline ? game.combo + 1 : 1;
    const mult = Math.min(combo, COMBO_MAX);
    const total = base * mult * 2 ** cross;
    const parts = [`${base} base`];
    if (mult > 1) parts.push(`combo ×${mult}`);
    if (cross > 0) parts.push(`thread ×${2 ** cross}`);
    return `+${total} points (${parts.join(' · ')})`;
  }

  function drawAll() {
    render.drawBoard(game.board, threadCells());
    render.drawOverlay(game.threads, game.path);
    render.drawPath(game.path);
    const word = currentWord();
    const state = word === '' ? 'empty' : word.length < MIN_WORD ? 'short' : isWord(word) ? 'ok' : 'no';
    render.drawWord(word, state, state === 'ok' ? previewPoints(word, game.path) : '');
    render.drawHud({
      score: game.score,
      best: game.best,
      level: game.level,
      combo: game.combo,
      timeLeft: game.screen === 'play' ? timeLeftOf(game) : ROUND_SECONDS,
      timeMax: game.timeMax,
      sound: game.sound,
      paused: game.paused,
    });
    render.drawFound(game.found, game.longest, game.bestCombo);
  }

  function startRound() {
    game.board = newBoard(rng);
    game.threads = newThreads();
    game.path = [];
    game.typed = '';
    game.score = 0;
    game.level = 1;
    game.wordsWoven = 0;
    game.combo = 0;
    game.bestCombo = 0;
    game.lastWordAt = 0;
    game.comboDeadline = 0;
    game.found = [];
    game.longest = '';
    game.timeMax = ROUND_SECONDS;
    game.endsAt = Date.now() + ROUND_SECONDS * 1000;
    game.paused = false;
    game.screen = 'play';
    game.tickedSecond = -1;
    render.showPlay();
    render.setMessage('Weave your first word — the Loom is waiting.', '');
    drawAll();
  }

  function submitPath() {
    const word = currentWord();
    const path = [...game.path];
    if (word.length < MIN_WORD) {
      render.setMessage(`"${word}" is too short — words need ${MIN_WORD} letters or more.`, 'bad');
      soundMiss();
      return;
    }
    if (!isWord(word)) {
      render.setMessage(`"${word}" is not in the Loom's book of words.`, 'bad');
      soundMiss();
      return;
    }
    const goldCells = new Set();
    path.forEach((cell, index) => {
      if (game.board.cells[cell.r][cell.c]?.gold) goldCells.add(index);
    });
    const base = basePoints(word, goldCells);
    const now = Date.now();
    const keepsCombo = game.combo > 0 && now < game.comboDeadline;
    game.combo = keepsCombo ? Math.min(game.combo + 1, COMBO_MAX) : 1;
    game.bestCombo = Math.max(game.bestCombo, game.combo);
    game.comboDeadline = now + COMBO_WINDOW_MS;
    const cross = crossings(game.threads, path);
    const mult = Math.min(game.combo, COMBO_MAX);
    const points = base * mult * 2 ** cross;
    game.score += points;
    game.wordsWoven += 1;
    game.found.push({ word, points });
    if (word.length > game.longest.length) game.longest = word;
    game.threads = addThread(game.threads, path, word);
    const lastCell = path[path.length - 1];
    render.popTiles(path);
    render.floatPoints(lastCell, `+${points}`);
    clearPath(game.board, path);
    refill(game.board, rng);
    game.path = [];
    game.typed = '';
    soundWord();
    const bits = [`"${word}" weaves ${points} points`];
    if (cross > 0) bits.push(`crossed ${cross} thread${cross > 1 ? 's' : ''} — doubled`);
    if (mult > 1) bits.push(`combo ×${mult}`);
    render.setMessage(`${bits.join(' · ')}.`, 'good');
    if (game.wordsWoven % LEVEL_EVERY_WORDS === 0) {
      game.level += 1;
      game.endsAt += LEVEL_BONUS_SECONDS * 1000;
      game.timeMax += LEVEL_BONUS_SECONDS;
      render.setMessage(`Level ${game.level}! The Loom grants +${LEVEL_BONUS_SECONDS} seconds.`, 'good');
      soundLevel();
    }
    drawAll();
  }

  function clearSelection() {
    game.path = [];
    game.typed = '';
    drawAll();
  }

  function pauseRound(show) {
    if (game.screen !== 'play' || game.paused) return;
    game.paused = true;
    if (show) render.showPause();
    drawAll();
  }

  function resumeRound() {
    if (!game.paused) return;
    game.paused = false;
    render.showPlay();
    drawAll();
  }

  function endRound() {
    game.screen = 'end';
    game.path = [];
    const newBest = game.score > game.best;
    if (newBest) {
      game.best = game.score;
      localStorage.setItem(BEST_KEY, String(game.best));
    }
    render.showEnd({
      score: game.score,
      best: game.best,
      newBest,
      words: game.wordsWoven,
      longest: game.longest,
      bestCombo: game.bestCombo,
      level: game.level,
      found: game.found,
    });
    drawAll();
  }

  // ---- keyboard: type the word, Enter to weave, Backspace to undo ----
  document.addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (game.screen === 'title' && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      startRound();
      return;
    }
    if (game.screen === 'end' && event.key === 'Enter') {
      event.preventDefault();
      startRound();
      return;
    }
    // Escape pauses when there is nothing picked, clears the pick otherwise,
    // and resumes while paused. ('P' stays a letter you can type.) Pausing is
    // tracked by game.paused, not by the screen: the screen stays 'play'
    // under the pause overlay.
    if (event.key === 'Escape') {
      if (game.screen !== 'play') return;
      if (game.paused) {
        resumeRound();
        return;
      }
      if (game.path.length > 0) {
        clearSelection();
        return;
      }
      pauseRound(true);
      return;
    }
    if (game.screen !== 'play') return;
    if (game.paused) return;
    if (event.key === 'Enter') {
      event.preventDefault();
      submitPath();
      return;
    }
    if (event.key === 'Backspace') {
      event.preventDefault();
      if (game.typed !== '') {
        game.typed = game.typed.slice(0, -1);
        game.path = game.typed === '' ? [] : findPath(game.board, game.typed) ?? [];
      } else {
        game.path = game.path.slice(0, -1);
      }
      drawAll();
      return;
    }
    if (/^[a-zA-Z]$/.test(event.key)) {
      const next = (game.typed !== '' ? game.typed : wordAt(game.board, game.path)) + event.key.toLowerCase();
      const path = findPath(game.board, next);
      if (path !== null) {
        game.typed = next;
        game.path = path;
        soundSelect();
        drawAll();
      } else {
        render.setMessage(`No path on the board spells "${next.toUpperCase()}".`, 'bad');
      }
    }
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && game.screen === 'play' && !game.paused && !frozen) pauseRound(true);
  });

  // ---- the clock ----
  window.setInterval(() => {
    if (game.screen !== 'play' || game.paused || frozen) return;
    const left = timeLeftOf(game);
    if (left <= 10.5 && left > 0) {
      const whole = Math.ceil(left);
      if (whole !== game.tickedSecond) {
        game.tickedSecond = whole;
        soundTick();
      }
    }
    if (left <= 0) {
      endRound();
      return;
    }
    if (game.combo > 0 && Date.now() >= game.comboDeadline) {
      game.combo = 0;
      drawAll();
      return;
    }
    drawAll();
  }, 200);

  // ---- screenshot scenes: play the real rules forward, seeded ----
  // The first word the board holds, found by trying the book's short words.
  function findAnyWord() {
    const candidates = shuffle(rng, WORDS.filter((word) => word.length >= 3 && word.length <= 5));
    for (const word of candidates) {
      const path = findPath(game.board, word);
      if (path !== null) return { word, path };
    }
    return null;
  }

  // Weave `count` words the autopilot finds, then leave the game as it stands.
  function autoplay(count) {
    for (let n = 0; n < count; n += 1) {
      const found = findAnyWord();
      if (found === null) return;
      game.path = found.path;
      game.typed = '';
      submitPath();
    }
  }

  /**
   * Put the game in the named scene for a screenshot: 'start' is the title,
   * 'play' a round in progress with a word half-picked, 'end' a finished round.
   * The clock is frozen in these scenes, so the frame never changes.
   */
  function stageShot(name) {
    if (name === 'play') {
      startRound();
      autoplay(3);
      game.endsAt = Date.now() + 47 * 1000;
      game.combo = 2;
      game.comboDeadline = Date.now() + 60000;
      const next = findAnyWord();
      if (next !== null) {
        // A whole word, mid-pick: the bar shows it green with its points.
        game.path = next.path;
        game.typed = '';
      }
      drawAll();
      return;
    }
    if (name === 'end') {
      startRound();
      autoplay(6);
      endRound();
      return;
    }
    render.showTitle(game.best);
    drawAll();
  }

  // The title screen, over a fresh board, is where every visit starts.
  render.showTitle(game.best);
  drawAll();
  game.stageShot = stageShot;
  return game;
}
