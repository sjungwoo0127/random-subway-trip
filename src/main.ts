import lines from './data/lines.json';
import { Game } from './flow/game';
import { secureRandom } from './random';
import { Art } from './scene/art';
import { Stage } from './scene/stage';
import { Controls } from './ui/controls';

const root = document.querySelector('main')!;
const calm = matchMedia('(prefers-reduced-motion: reduce)');

const game = new Game(lines, secureRandom, () => calm.matches);
const controls = new Controls(root, game);
const stage = new Stage(root.querySelector('canvas')!, game, await Art.load());

let last = performance.now();
requestAnimationFrame(function frame(now) {
  game.tick(Math.max(0, now - last) / 1000);
  last = now;
  controls.sync();
  stage.draw();
  requestAnimationFrame(frame);
});
