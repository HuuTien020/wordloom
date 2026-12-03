// Wordloom boots here: one game on #app, staged for a screenshot when the URL
// names one (?shot=start|play|end&seed=1), played live otherwise.
import { createGame } from './game.js';
import { sceneParams, stageScene } from './shots.js';

const params = sceneParams();
const game = createGame(document.getElementById('app'), {
  seed: params.seed ?? undefined,
  frozen: params.frozen,
});
stageScene(game, params);
