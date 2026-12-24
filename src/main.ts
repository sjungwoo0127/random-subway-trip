import lines from './data/lines.json';
import { Departure } from './flow/departure';
import { Game } from './flow/game';
import { locate } from './location';
import { secureRandom } from './random';
import { Art } from './scene/art';
import { Stage } from './scene/stage';
import { Controls } from './ui/controls';
import { setUpOrigin } from './ui/origin';

const root = document.querySelector('main')!;
const calm = matchMedia('(prefers-reduced-motion: reduce)');

const game = new Game(secureRandom, () => calm.matches);
const departure = new Departure(lines, () => locate(navigator.geolocation), (stops) => game.chooseStops(stops));
const controls = new Controls(root, game, departure);
setUpOrigin(root.querySelector('form')!, lines, (stop) => departure.from(stop));
const stage = new Stage(root.querySelector('canvas')!, game, await Art.load());

let last = performance.now();
requestAnimationFrame(function frame(now) {
  game.tick(Math.max(0, now - last) / 1000);
  last = now;
  controls.sync();
  stage.draw();
  requestAnimationFrame(frame);
});
