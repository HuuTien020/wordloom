// Tiny sounds, made with the Web Audio oscillator, so the game needs no audio
// files at all. Everything is behind `enabled`, and the first sound waits for a
// player gesture, the way browsers require.
let context = null;
let enabled = true;

export function setSoundEnabled(on) {
  enabled = on;
}

export function soundEnabled() {
  return enabled;
}

function audio() {
  if (!enabled) return null;
  try {
    if (context === null) context = new (window.AudioContext || window.webkitAudioContext)();
    if (context.state === 'suspended') void context.resume();
    return context;
  } catch {
    return null;
  }
}

function tone(freq, seconds, type = 'sine', when = 0, loud = 0.08) {
  const ctx = audio();
  if (ctx === null) return;
  const start = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(loud, start + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  osc.connect(gain).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + seconds + 0.05);
}

/** A soft tick as a tile joins the word. */
export function soundSelect() {
  tone(620, 0.06, 'triangle', 0, 0.05);
}

/** Two notes up: a word scored. */
export function soundWord() {
  tone(523, 0.1, 'sine', 0, 0.09);
  tone(784, 0.16, 'sine', 0.07, 0.09);
}

/** A low buzz: the word is not in the book. */
export function soundMiss() {
  tone(160, 0.18, 'sawtooth', 0, 0.05);
}

/** A little arpeggio: the level rose. */
export function soundLevel() {
  tone(523, 0.1, 'triangle', 0, 0.08);
  tone(659, 0.1, 'triangle', 0.08, 0.08);
  tone(784, 0.18, 'triangle', 0.16, 0.09);
}

/** A short tick as the last seconds run out. */
export function soundTick() {
  tone(880, 0.05, 'square', 0, 0.03);
}
