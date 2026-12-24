/** 그림 좌표는 폭 390, 높이 844를 기준으로 한다. 화면 비율이 달라도 비지 않도록 바깥까지 그린다. */
export const HEIGHT = 844;
export const CENTER = 195;
export const LEFT = -130;
export const WIDTH = 650;
export const TOP = -260;

export const CREAM = '#f7f4e8';
export type Pen = CanvasRenderingContext2D;
type Fill = string | CanvasGradient;

const FONT = '"Apple SD Gothic Neo", Pretendard, "Noto Sans KR", sans-serif';

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export function box(c: Pen, x: number, y: number, w: number, h: number, fill: Fill, radius: number | number[] = 0): void {
  c.beginPath();
  c.roundRect(x, y, w, h, radius);
  c.fillStyle = fill;
  c.fill();
}

/** 좌우 끝까지 이어지는 띠 */
export const band = (c: Pen, y: number, h: number, fill: Fill) => box(c, LEFT, y, WIDTH, h, fill);

/** 위에서 아래로 바뀌는 색 */
export function down(c: Pen, from: number, to: number, ...colors: string[]): CanvasGradient {
  return spread(c.createLinearGradient(0, from, 0, to), colors);
}

/** 왼쪽에서 오른쪽으로 바뀌는 색 */
export function across(c: Pen, from: number, to: number, ...colors: string[]): CanvasGradient {
  return spread(c.createLinearGradient(from, 0, to, 0), colors);
}

function spread(gradient: CanvasGradient, colors: string[]): CanvasGradient {
  colors.forEach((color, i) => gradient.addColorStop(i / (colors.length - 1), color));
  return gradient;
}

/** 번지는 빛. 색은 "255,240,205"처럼 적는다. */
export function glow(c: Pen, x: number, y: number, radius: number, rgb: string, squash = 1): void {
  if (radius <= 0) return;
  c.save();
  c.translate(x, y);
  c.scale(1, squash);
  const light = c.createRadialGradient(0, 0, 0, 0, 0, radius);
  light.addColorStop(0, `rgba(${rgb},.55)`);
  light.addColorStop(0.45, `rgba(${rgb},.16)`);
  light.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = light;
  c.fillRect(-radius, -radius, 2 * radius, 2 * radius);
  c.restore();
}

export function circle(c: Pen, x: number, y: number, radius: number, fill: Fill): void {
  c.beginPath();
  c.arc(x, y, radius, 0, 2 * Math.PI);
  c.fillStyle = fill;
  c.fill();
}

export function shadow(c: Pen, y: number, radius: number, darkness: number): void {
  c.beginPath();
  c.ellipse(CENTER - 2, y, radius, 9, 0, 0, 2 * Math.PI);
  c.fillStyle = `rgba(0,0,0,${darkness})`;
  c.fill();
}

export function stroke(c: Pen, points: [number, number][], color: string, width: number): void {
  c.beginPath();
  points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.strokeStyle = color;
  c.lineWidth = width;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.stroke();
}

interface TextStyle {
  size: number;
  /** 이보다 넓으면 글자를 줄인다. */
  max?: number;
  weight?: number;
  color: string;
  align?: CanvasTextAlign;
}

export function write(c: Pen, words: string, x: number, y: number, style: TextStyle): void {
  const { size, max = Infinity, weight = 800, color, align = 'center' } = style;
  c.font = `${weight} ${size}px ${FONT}`;
  const { width } = c.measureText(words);
  if (width > max) c.font = `${weight} ${(size * max) / width}px ${FONT}`;
  c.fillStyle = color;
  c.textAlign = align;
  c.textBaseline = 'middle';
  c.fillText(words, x, y);
}
