import type { Art } from './art';
import { BACKDROP_SIZE } from './fit';
import { frameAt, type SheetName, sheets } from './sprites';

/** 그림 좌표는 도트 한 칸이 1이다. x는 화면 가운데가 0, y는 화면 바닥이 280이다. */
export const BOTTOM = 280;
/** 배경 그림의 왼쪽 위 */
export const BACKDROP = { x: -132, y: -80, ...BACKDROP_SIZE };

export const INK = '#2a2038';
export const CREAM = '#fff4e0';
export const NIGHT = '#0b1022';

const FONT = '"Apple SD Gothic Neo", Pretendard, "Noto Sans KR", sans-serif';

interface SpriteOptions {
  tag?: string;
  time?: number;
  once?: boolean;
  flip?: boolean;
  /** 노선 색 */
  color?: string;
  /** 기울기. 한 줄 멀어질 때마다 옆으로 밀리는 칸 수 */
  lean?: number;
  /** 기울 때 움직이지 않는 쪽 */
  pivot?: 'top' | 'bottom';
}

interface TextStyle {
  size: number;
  /** 이보다 넓으면 글자를 줄인다. */
  max?: number;
  weight?: number;
  color: string;
  align?: CanvasTextAlign;
}

export class Brush {
  readonly pen: CanvasRenderingContext2D;
  private readonly art: Art;
  private unit = 1;

  constructor(pen: CanvasRenderingContext2D, art: Art) {
    this.pen = pen;
    this.art = art;
  }

  /** 새 장면을 시작한다. unit은 도트 한 칸의 화면 화소 수다. */
  begin(unit: number, width: number, height: number): void {
    this.unit = unit;
    this.pen.setTransform(unit, 0, 0, unit, Math.round(width / 2), Math.round(height - BOTTOM * unit));
    this.pen.imageSmoothingEnabled = false;
  }

  /** 천천히 흐르는 것도 끊기지 않도록, 도트 칸이 아니라 화면 화소에 맞춘다. */
  snap(value: number): number {
    return Math.round(value * this.unit) / this.unit;
  }

  sprite(name: SheetName, x: number, y: number, options: SpriteOptions = {}): void {
    const { tag, time = 0, once, flip, color, lean = 0, pivot = 'bottom' } = options;
    const sheet = sheets[name];
    const { width, height, frames } = sheet;
    const [fromX, fromY] = frames[tag ? frameAt(sheet, tag, time, once) : 0]! as [number, number];
    const picture = this.art.picture(name, color);
    const { pen } = this;

    if (flip) {
      pen.save();
      pen.translate(x + width, y);
      pen.scale(-1, 1);
    }
    const [left, top] = flip ? [0, 0] : [x, y];
    const push = (row: number) => Math.round(lean * (pivot === 'top' ? row : height - row)) * (flip ? -1 : 1);
    for (let row = 0, end = 0; row < height; row = end) {
      const shift = push(row);
      while (end < height && push(end) === shift) end++;
      pen.drawImage(picture, fromX, fromY + row, width, end - row, left + shift, top + row, width, end - row);
    }
    if (flip) pen.restore();
  }

  box(x: number, y: number, width: number, height: number, color: string): void {
    this.pen.fillStyle = color;
    this.pen.fillRect(x, y, width, height);
  }

  /** 모서리를 한 칸씩 깎은 네모 */
  chip(x: number, y: number, width: number, height: number, color: string): void {
    this.box(x + 1, y, width - 2, height, color);
    this.box(x, y + 1, width, height - 2, color);
  }

  /** 화면 전체를 덮는다. */
  cover(color: string): void {
    this.box(BACKDROP.x, BACKDROP.y, BACKDROP.width, BACKDROP.height, color);
  }

  within(x: number, y: number, width: number, height: number, draw: () => void): void {
    this.pen.save();
    this.pen.beginPath();
    this.pen.rect(x, y, width, height);
    this.pen.clip();
    draw();
    this.pen.restore();
  }

  text(words: string, x: number, y: number, style: TextStyle): void {
    const { size, max = Infinity, weight = 800, color, align = 'center' } = style;
    const { pen } = this;
    pen.font = `${weight} ${size}px ${FONT}`;
    const { width } = pen.measureText(words);
    if (width > max) pen.font = `${weight} ${(size * max) / width}px ${FONT}`;
    pen.fillStyle = color;
    pen.textAlign = align;
    pen.textBaseline = 'middle';
    pen.fillText(words, x, y);
  }
}
