import { CRUISE_SPEED, STATION_GAP } from '../domain/motion';
import type { Line } from '../domain/types';
import type { Sign } from '../flow/game';
import type { View } from '../flow/view';
import { BACKDROP, type Brush, CREAM, INK } from './brush';
import { inkOn } from './color';

/** 달린 거리의 단위와 도트 한 칸의 비율 */
const PER_DOT = 3;
const GAP = STATION_GAP / PER_DOT;
const STATION_WIDTH = 288;
const TILE = 50;
const RIDERS = ['wait-bear', 'wait-rabbit', 'wait-penguin'];

interface Box { width: number; height: number; y: number }
const SMALL: Box = { width: 104, height: 46, y: 86 };

/** 객실 창밖. 어두운 터널과, 다가왔다 지나가는 역 */
export function drawOutside(b: Brush, view: View, signAt: (k: number) => Sign, visible: number): void {
  const pos = view.pos / PER_DOT;
  // 빠를수록 역을 어둡게 그려 번쩍이지 않게 하고, 멈춰 갈수록 밝힌다.
  const calm = 1 - Math.min(1, view.speed / (CRUISE_SPEED * 0.6));
  tunnel(b, pos, view.speed);

  const reach = (BACKDROP.width + STATION_WIDTH) / 2;
  for (let k = Math.ceil((pos - reach) / GAP); k <= Math.floor((pos + reach) / GAP); k++) {
    const x = b.snap(k * GAP - pos);
    b.sprite('station', x - STATION_WIDTH / 2, BACKDROP.y);
    waiting(b, k, x, view);
    if (calm < 1) b.box(x - STATION_WIDTH / 2, BACKDROP.y, STATION_WIDTH, BACKDROP.height, `rgba(11,16,34,${0.8 * (1 - calm)})`);
    blurredSign(b, view, signAt(k), x, visible);
  }
}

function tunnel(b: Brush, pos: number, speed: number): void {
  for (let x = -BACKDROP.width / 2 - (pos % TILE); x < BACKDROP.width / 2; x += TILE) b.sprite('tunnel', b.snap(x), BACKDROP.y);
  const streak = Math.round(14 + speed * 0.022);
  for (let x = -BACKDROP.width / 2 - ((pos + 75) % 150); x < BACKDROP.width / 2 + 75; x += 150) {
    b.box(b.snap(x), 64, streak, 3, 'rgba(255,240,196,.8)');
    b.box(b.snap(x) - 3, 67, streak + 6, 2, 'rgba(255,217,138,.25)');
  }
}

/** 역마다 기다리는 동물 승객 */
function waiting(b: Brush, k: number, x: number, { clock, calm }: View): void {
  const time = calm ? 0 : clock;
  b.sprite('rider', x - 62, 155, { tag: RIDERS[k % 3], time });
  b.sprite('rider', x + 38, 155, { tag: RIDERS[(k + 1) % 3], time: time + 0.5 });
}

function blurredSign(b: Brush, view: View, sign: Sign, x: number, visible: number): void {
  const line = view.line!;
  const smear = view.speed * 0.0016;
  if (smear <= 0.5) return drawSign(b, line, sign, x, grown(view.camera, visible));
  for (const step of [-1, 0, 1]) {
    b.pen.globalAlpha = step ? 0.3 : 0.6;
    drawSign(b, line, sign, b.snap(x + step * smear), SMALL);
  }
  b.pen.globalAlpha = 1;
}

/** 문밖으로 나가면 역명판이 튀어나오듯 커져 화면을 채운다. */
function grown(camera: number, visible: number): Box {
  if (camera === 0) return SMALL;
  const p = camera < 0.8 ? (camera / 0.8) * 1.06 : 1.06 - (0.06 * (camera - 0.8)) / 0.2;
  const target = Math.min(170, visible - 10);
  const [width, height] = [104 + (target - 104) * p, 46 + 18 * p].map((v) => Math.round(v / 2) * 2) as [number, number];
  return { width, height, y: Math.round(86 - 26 * p) };
}

function drawSign(b: Brush, line: Line, sign: Sign, center: number, { width, height, y }: Box): void {
  const left = center - width / 2;
  const band = Math.round(height * 0.25);
  const color = inkOn(line.color);
  const size = Math.min(width * 0.042, 6.6);
  b.chip(left - 2, y - 2, width + 4, height + 4, INK);
  b.chip(left, y, width, height, CREAM);
  b.box(left + 1, y + height - band, width - 2, band - 1, line.color);
  b.box(left, y + height - band, width, band - 2, line.color);
  b.box(left + 2, y + 1, width - 4, 1, '#ffffff');

  const middle = y + height - band / 2;
  b.text(sign.name, center, y + (height - band) / 2 + 1, { size: height * 0.52, max: width - 16, color: INK });
  b.text(sign.previous, left + 6, middle, { size, max: width * 0.28, weight: 700, color, align: 'left' });
  // 역 이름을 가린 역명판에는 노선 이름이 이미 크게 적혀 있다.
  if (sign.name !== line.name) b.text(line.name, center, middle, { size, max: width * 0.26, color });
  b.text(sign.next, left + width - 6, middle, { size, max: width * 0.28, weight: 700, color, align: 'right' });
}
