// The screenshot scenes behind ?shot=start|play|end. A scene fixes the seed, freezes
// the clock and plays the real rules forward, so the same seed always gives the
// same frame — and the frame is what a short game really looks like.
export function sceneParams() {
  const query = new URLSearchParams(window.location.search);
  const shot = query.get('shot');
  const seedText = query.get('seed');
  const seed = seedText === null ? null : Number(seedText);
  return {
    shot: shot === 'play' || shot === 'end' ? shot : 'start',
    seed: Number.isFinite(seed) ? seed : null,
    frozen: shot !== null,
  };
}

/** Put `game` in the scene the URL names, if it names one. */
export function stageScene(game, params) {
  if (params.shot === 'start') return;
  game.stageShot(params.shot);
}
