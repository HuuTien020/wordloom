// Everything the player sees: the board, the threads, the word bar, the score and
// the screens. The game owns the state; this file only turns it into the page.
import { GRID } from './config.js';

const NS = 'http://www.w3.org/2000/svg';

/** The centre of a tile, in the overlay's 600-unit square. */
function centre(cell) {
  return { x: (cell.c + 0.5) * (600 / GRID), y: (cell.r + 0.5) * (600 / GRID) };
}

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function svgEl(tag, attrs) {
  const node = document.createElementNS(NS, tag);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  return node;
}

/** Build the whole page inside `root`. `on` carries the buttons' callbacks. */
export function createRenderer(root, on) {
  root.innerHTML = '';
  const app = el('div', 'app');
  root.appendChild(app);

  // ---- heads-up display ----
  const hud = el('header', 'hud');
  const scoreBox = el('div', 'score-box');
  scoreBox.append(el('span', 'label', 'SCORE'));
  const scoreEl = el('span', 'score', '0');
  scoreBox.append(scoreEl);
  const bestEl = el('span', 'best', 'Best 0');
  scoreBox.append(bestEl);
  hud.append(scoreBox);

  const timerBox = el('div', 'timer-box');
  const timerBar = el('div', 'timer-bar');
  const timerFill = el('div', 'timer-fill');
  timerBar.append(timerFill);
  const timerText = el('span', 'timer-text', '2:00');
  timerBox.append(timerBar, timerText);
  hud.append(timerBox);

  const levelBox = el('div', 'level-box');
  levelBox.append(el('span', 'label', 'LEVEL'));
  const levelEl = el('span', 'level', '1');
  levelBox.append(levelEl);
  const comboEl = el('span', 'combo', '');
  levelBox.append(comboEl);
  hud.append(levelBox);

  const buttons = el('div', 'hud-buttons');
  const soundButton = el('button', 'icon-button', '♪');
  soundButton.type = 'button';
  soundButton.title = 'Sound on or off';
  soundButton.setAttribute('aria-label', 'Toggle sound');
  const helpButton = el('button', 'icon-button', '?');
  helpButton.type = 'button';
  helpButton.title = 'How to play';
  helpButton.setAttribute('aria-label', 'How to play');
  const pauseButton = el('button', 'icon-button', 'II');
  pauseButton.type = 'button';
  pauseButton.title = 'Pause';
  pauseButton.setAttribute('aria-label', 'Pause');
  buttons.append(soundButton, helpButton, pauseButton);
  hud.append(buttons);
  app.append(hud);

  // ---- main: board on the left, words on the right ----
  const main = el('main', 'main');
  const boardWrap = el('section', 'board-wrap');

  const wordBar = el('div', 'word-bar');
  const wordEl = el('span', 'word', '');
  const wordHint = el('span', 'word-hint', 'Drag letters to spell a word');
  const submitButton = el('button', 'word-button', 'Weave it');
  submitButton.type = 'button';
  const clearButton = el('button', 'word-button ghost', 'Clear');
  clearButton.type = 'button';
  wordBar.append(wordEl, wordHint, submitButton, clearButton);
  boardWrap.append(wordBar);

  const gridBox = el('div', 'grid-box');
  const grid = el('div', 'grid');
  grid.setAttribute('role', 'grid');
  grid.setAttribute('aria-label', 'Letter board');
  const overlay = svgEl('svg', { class: 'overlay', viewBox: '0 0 600 600', 'aria-hidden': 'true' });
  gridBox.append(grid, overlay);
  boardWrap.append(gridBox);

  const messageEl = el('p', 'message', '');
  messageEl.setAttribute('role', 'status');
  boardWrap.append(messageEl);
  main.append(boardWrap);

  const side = el('aside', 'side');
  const foundTitle = el('h2', '', 'Words woven');
  const foundList = el('ol', 'found-list');
  const foundEmpty = el('li', 'found-empty', 'No words yet — weave your first!');
  foundList.append(foundEmpty);
  const statsBox = el('div', 'stats');
  const wordsStat = el('div', 'stat');
  wordsStat.append(el('span', 'label', 'WORDS'));
  const wordsCount = el('span', 'stat-value', '0');
  wordsStat.append(wordsCount);
  const longestStat = el('div', 'stat');
  longestStat.append(el('span', 'label', 'LONGEST'));
  const longestWord = el('span', 'stat-value', '—');
  longestStat.append(longestWord);
  const comboStat = el('div', 'stat');
  comboStat.append(el('span', 'label', 'BEST COMBO'));
  const bestCombo = el('span', 'stat-value', '×1');
  comboStat.append(bestCombo);
  statsBox.append(wordsStat, longestStat, comboStat);
  const rulesBox = el('div', 'rules');
  rulesBox.append(el('h2', '', 'How the Loom works'));
  const rules = el('ul', '');
  for (const line of [
    'Drag or tap joining letters to spell a word of 3 or more.',
    'Or type the word and the Loom finds its path.',
    'A woven word leaves a thread: cross it for double points.',
    'Words in quick succession build a combo, up to ×5.',
    'Gold letters pay double. Every 5 words: a level, and +10 seconds.',
    'Esc pauses the round — the clock stops while you think.',
  ]) rules.append(el('li', '', line));
  rulesBox.append(rules);
  side.append(foundTitle, foundList, statsBox, rulesBox);
  main.append(side);
  app.append(main);

  // ---- screens ----
  const overlayRoot = el('div', 'screens');
  app.append(overlayRoot);

  function screen(id, title) {
    const node = el('div', 'screen', '');
    node.id = id;
    node.hidden = true;
    const card = el('div', 'card');
    card.append(el('h2', '', title));
    node.append(card);
    overlayRoot.append(node);
    return { node, card };
  }

  const titleScreen = screen('screen-title', 'WORDLOOM');
  titleScreen.card.append(el('p', 'tagline', 'Weave words across the board. Cross the threads. Beat the clock.'));
  const titleRules = el('ul', 'title-rules');
  for (const line of [
    'Join neighbouring letters to spell words of 3 or more.',
    'Woven words leave glowing threads — cross one to double your points.',
    'Quick words in a row build a combo up to ×5. Gold letters pay double.',
    'You have 120 seconds. Every 5 words earns a level and +10 seconds.',
    'Esc pauses the round — the clock stops while you think.',
  ]) titleRules.append(el('li', '', line));
  titleScreen.card.append(titleRules);
  const titleBest = el('p', 'title-best', '');
  titleScreen.card.append(titleBest);
  const playButton = el('button', 'big-button', 'Play');
  playButton.type = 'button';
  titleScreen.card.append(playButton);
  titleScreen.card.append(el('p', 'fine', 'Mouse, touch or keyboard — type a word and the Loom finds its path.'));

  const helpScreen = screen('screen-help', 'How to play');
  const helpRules = el('ul', 'title-rules');
  for (const line of [
    'Drag across joining letters (sides or corners) or tap them one by one, then release — or type the word and press Enter.',
    'A word counts when it is in the Loom’s book of everyday words and has 3 or more letters.',
    'Every woven word leaves a glowing thread on its tiles. Your next word scores double for each thread it crosses (up to ×2 crossings). Threads fade after 3 words.',
    'Words woven within 8 seconds of each other build a combo: ×2, ×3, up to ×5.',
    'Gold letters are worth double. Longer words pay more: 5–6 letters ×2, 7–8 letters ×3.',
    'A round lasts 120 seconds. Every 5 words you level up and gain 10 seconds.',
    'Esc pauses the round — the clock stops while you think. The pause button does the same.',
  ]) helpRules.append(el('li', '', line));
  helpScreen.card.append(helpRules);
  const helpClose = el('button', 'big-button', 'Got it');
  helpClose.type = 'button';
  helpScreen.card.append(helpClose);

  const endScreen = screen('screen-end', 'Time!');
  const endScore = el('p', 'end-score', '0');
  endScreen.card.append(endScore);
  const endBest = el('p', 'title-best', '');
  endScreen.card.append(endBest);
  const endStats = el('div', 'end-stats');
  endScreen.card.append(endStats);
  const endWords = el('ol', 'found-list');
  endScreen.card.append(endWords);
  const againButton = el('button', 'big-button', 'Play again');
  againButton.type = 'button';
  endScreen.card.append(againButton);

  const pauseScreen = screen('screen-pause', 'Paused');
  const resumeButton = el('button', 'big-button', 'Resume');
  resumeButton.type = 'button';
  pauseScreen.card.append(resumeButton);

  // ---- wiring ----
  soundButton.addEventListener('click', () => on.toggleSound());
  helpButton.addEventListener('click', () => on.showHelp());
  pauseButton.addEventListener('click', () => on.togglePause());
  submitButton.addEventListener('click', () => on.submit());
  clearButton.addEventListener('click', () => on.clear());
  playButton.addEventListener('click', () => on.play());
  helpClose.addEventListener('click', () => on.closeHelp());
  againButton.addEventListener('click', () => on.play());
  resumeButton.addEventListener('click', () => on.togglePause());

  const tiles = [];
  for (let r = 0; r < GRID; r += 1) {
    tiles.push([]);
    for (let c = 0; c < GRID; c += 1) {
      const tile = el('button', 'tile', '');
      tile.type = 'button';
      tile.dataset.r = String(r);
      tile.dataset.c = String(c);
      tile.append(el('span', 'tile-letter', ''), el('span', 'tile-value', ''));
      grid.append(tile);
      tiles[r].push(tile);
    }
  }

  function showOnly(node) {
    for (const s of [titleScreen.node, helpScreen.node, endScreen.node, pauseScreen.node]) s.hidden = s !== node;
  }

  return {
    grid,
    /** Fill the tiles from the board: letters, gold, and the thread glow. */
    drawBoard(board, threadCells) {
      for (let r = 0; r < GRID; r += 1) {
        for (let c = 0; c < GRID; c += 1) {
          const tile = tiles[r][c];
          const data = board.cells[r][c];
          tile.querySelector('.tile-letter').textContent = data?.letter ?? '';
          tile.querySelector('.tile-value').textContent = data ? String(data.gold ? '×2' : '') : '';
          tile.classList.toggle('gold', data?.gold === true);
          tile.classList.toggle('thread', threadCells.has(`${r},${c}`));
          tile.classList.remove('sel', 'pop');
          tile.querySelector('.tile-letter').textContent = data?.letter ?? '';
        }
      }
    },
    /** Draw the threads and the word being picked, as lines over the grid. */
    drawOverlay(threads, path) {
      overlay.innerHTML = '';
      for (const thread of threads) {
        if (thread.cells.length < 2) continue;
        const points = thread.cells.map((cell) => `${centre(cell).x},${centre(cell).y}`).join(' ');
        overlay.append(svgEl('polyline', { points, class: 'thread-line faint' }));
        overlay.append(svgEl('polyline', { points, class: 'thread-line' }));
      }
      if (path.length >= 2) {
        const points = path.map((cell) => `${centre(cell).x},${centre(cell).y}`).join(' ');
        overlay.append(svgEl('polyline', { points, class: 'pick-line' }));
      }
    },
    /** Mark the picked tiles, numbered in the order they were picked. */
    drawPath(path) {
      for (const row of tiles) for (const tile of row) tile.classList.remove('sel');
      path.forEach((cell, index) => {
        const tile = tiles[cell.r][cell.c];
        tile.classList.add('sel');
        tile.dataset.order = String(index + 1);
      });
    },
    /** The word bar: the word so far, whether it counts, and what it would pay. */
    drawWord(word, state, preview) {
      wordEl.textContent = word === '' ? '…' : word;
      wordBar.classList.toggle('ok', state === 'ok');
      wordBar.classList.toggle('no', state === 'no');
      if (word === '') wordHint.textContent = 'Drag letters to spell a word';
      else if (state === 'ok') wordHint.textContent = preview;
      else if (state === 'no') wordHint.textContent = 'Not in the Loom’s book';
      else wordHint.textContent = 'Keep going — 3 letters or more';
      submitButton.disabled = state !== 'ok';
    },
    /** The score, best, level, combo and the time left. */
    drawHud(hudState) {
      scoreEl.textContent = String(hudState.score);
      bestEl.textContent = `Best ${hudState.best}`;
      levelEl.textContent = String(hudState.level);
      const total = Math.max(0, Math.ceil(hudState.timeLeft));
      const minutes = Math.floor(total / 60);
      const seconds = total % 60;
      timerText.textContent = `${minutes}:${String(seconds).padStart(2, '0')}`;
      timerFill.style.width = `${Math.max(0, Math.min(100, (hudState.timeLeft / hudState.timeMax) * 100))}%`;
      timerFill.classList.toggle('low', hudState.timeLeft <= 10);
      comboEl.textContent = hudState.combo > 1 ? `COMBO ×${hudState.combo}` : '';
      comboEl.classList.toggle('hot', hudState.combo > 1);
      soundButton.textContent = hudState.sound ? '♪' : '♪̶';
      soundButton.classList.toggle('off', !hudState.sound);
      pauseButton.textContent = hudState.paused ? '▶' : 'II';
    },
    /** A line of feedback under the board. */
    setMessage(text, kind) {
      messageEl.textContent = text;
      messageEl.className = `message${kind ? ` ${kind}` : ''}`;
    },
    /** A floating "+points" that rises and fades over the last tile picked. */
    floatPoints(cell, text) {
      const box = gridBox.getBoundingClientRect();
      const tile = tiles[cell.r][cell.c].getBoundingClientRect();
      const note = el('span', 'float-points', text);
      note.style.left = `${tile.left - box.left + tile.width / 2}px`;
      note.style.top = `${tile.top - box.top}px`;
      gridBox.append(note);
      window.setTimeout(() => note.remove(), 1400);
    },
    /** The pop of tiles just woven, then the board redraws. */
    popTiles(path) {
      for (const cell of path) tiles[cell.r][cell.c].classList.add('pop');
    },
    /** The woven-words list and the side stats. */
    drawFound(found, longest, bestComboValue) {
      foundList.innerHTML = '';
      if (found.length === 0) {
        foundList.append(el('li', 'found-empty', 'No words yet — weave your first!'));
      } else {
        for (const entry of [...found].reverse().slice(0, 8)) {
          const item = el('li', '', '');
          item.append(el('span', 'found-word', entry.word), el('span', 'found-points', `+${entry.points}`));
          foundList.append(item);
        }
      }
      wordsCount.textContent = String(found.length);
      longestWord.textContent = longest === '' ? '—' : longest;
      bestCombo.textContent = bestComboValue === 0 ? '—' : `×${bestComboValue}`;
    },
    showTitle(best) {
      titleBest.textContent = best > 0 ? `Your best score: ${best}` : 'Your first round — the Loom is waiting.';
      showOnly(titleScreen.node);
    },
    showPlay() {
      showOnly(null);
    },
    showHelp() {
      showOnly(helpScreen.node);
    },
    showEnd(stats) {
      endScore.textContent = `${stats.score} points`;
      endBest.textContent = stats.newBest ? 'A new best score!' : `Best score: ${stats.best}`;
      endStats.innerHTML = '';
      for (const [label, value] of [
        ['Words woven', String(stats.words)],
        ['Longest word', stats.longest === '' ? '—' : stats.longest],
        ['Best combo', stats.bestCombo === 0 ? '—' : `×${stats.bestCombo}`],
        ['Level reached', String(stats.level)],
      ]) {
        const item = el('div', 'end-stat');
        item.append(el('span', 'label', label), el('span', 'stat-value', value));
        endStats.append(item);
      }
      endWords.innerHTML = '';
      for (const entry of [...stats.found].sort((a, b) => b.points - a.points).slice(0, 5)) {
        const item = el('li', '', '');
        item.append(el('span', 'found-word', entry.word), el('span', 'found-points', `+${entry.points}`));
        endWords.append(item);
      }
      showOnly(endScreen.node);
    },
    showPause() {
      showOnly(pauseScreen.node);
    },
  };
}
