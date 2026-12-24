import type { Game } from '../flow/game';
import { band, CENTER, HEIGHT, type Pen, TOP } from './paint';
import { drawPlatform } from './platform';
import { drawRide } from './ride';

/** 이보다 좁게 보이면 전광판이 잘린다. */
const NARROWEST = 370;
/** 화소가 아주 촘촘한 폰에서도 부드럽게 움직이도록 그림의 해상도를 제한한다. */
const SHARPEST = 2;

/** 캔버스를 화면 크기에 맞추고 지금 모습을 그린다. */
export class Stage {
  private readonly canvas: HTMLCanvasElement;
  private readonly pen: Pen;
  private readonly game: Game;

  constructor(canvas: HTMLCanvasElement, game: Game) {
    this.canvas = canvas;
    this.pen = canvas.getContext('2d', { alpha: false })!;
    this.game = game;
    this.fit();
    new ResizeObserver(() => this.fit()).observe(canvas);
    // 브라우저가 캔버스를 비웠다가 돌려주면 크기 설정부터 다시 한다.
    canvas.addEventListener('contextrestored', () => this.fit());
  }

  draw(): void {
    const { pen, game, canvas } = this;
    const { view } = game;
    const { width, height } = canvas;
    // 그림의 아래쪽을 화면 바닥에 맞춘다. 세로로 긴 화면에서는 위쪽 천장이 더 보인다.
    const scale = Math.min(height / HEIGHT, width / NARROWEST);
    pen.setTransform(scale, 0, 0, scale, width / 2 - CENTER * scale, height - HEIGHT * scale);

    if (view.screen === 'ride' || view.screen === 'arrive') {
      drawRide(pen, view, (k) => game.stationAt(k), width / scale);
    } else {
      drawPlatform(pen, view);
    }
    if (view.fade > 0) band(pen, TOP, HEIGHT - TOP, `rgba(5,7,7,${view.fade})`);
  }

  private fit(): void {
    const density = Math.min(devicePixelRatio, SHARPEST);
    this.canvas.width = Math.max(1, Math.round(this.canvas.clientWidth * density));
    this.canvas.height = Math.max(1, Math.round(this.canvas.clientHeight * density));
    this.draw();
  }
}
