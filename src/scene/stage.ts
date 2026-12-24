import type { Game } from '../flow/game';
import type { Art } from './art';
import { Brush, NIGHT } from './brush';
import { fit } from './fit';
import { drawPlatform } from './platform';
import { drawRide } from './ride';

/** 화소가 아주 촘촘한 폰에서도 부드럽게 움직이도록 그림의 해상도를 제한한다. */
const SHARPEST = 3;

/** 캔버스를 화면 크기에 맞추고 지금 모습을 그린다. */
export class Stage {
  private readonly canvas: HTMLCanvasElement;
  private readonly brush: Brush;
  private readonly game: Game;

  constructor(canvas: HTMLCanvasElement, game: Game, art: Art) {
    this.canvas = canvas;
    this.brush = new Brush(canvas.getContext('2d', { alpha: false })!, art);
    this.game = game;
    this.fit();
    new ResizeObserver(() => this.fit()).observe(canvas);
    // 브라우저가 캔버스를 비웠다가 돌려주면 크기 설정부터 다시 한다.
    canvas.addEventListener('contextrestored', () => this.fit());
  }

  draw(): void {
    const { brush, game, canvas } = this;
    const { view } = game;
    const { size, width } = fit(canvas.width, canvas.height);
    brush.begin(size, canvas.width, canvas.height);

    if (view.screen === 'ride' || view.screen === 'arrive') drawRide(brush, view, (k) => game.stationAt(k), width);
    else drawPlatform(brush, view);

    if (view.fade > 0) {
      brush.pen.globalAlpha = view.fade;
      brush.cover(NIGHT);
      brush.pen.globalAlpha = 1;
    }
  }

  private fit(): void {
    const density = Math.min(devicePixelRatio, SHARPEST);
    this.canvas.width = Math.max(1, Math.round(this.canvas.clientWidth * density));
    this.canvas.height = Math.max(1, Math.round(this.canvas.clientHeight * density));
    // 버튼 테두리도 그림과 같은 크기의 도트로 그린다.
    const { size } = fit(this.canvas.width, this.canvas.height);
    document.documentElement.style.setProperty('--dot', `${size / density}px`);
    this.draw();
  }
}
