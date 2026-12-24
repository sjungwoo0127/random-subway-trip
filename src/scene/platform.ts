import type { View } from '../flow/view';
import { BACKDROP, type Brush, CREAM, INK } from './brush';
import { inkOn } from './color';
import { drawGiving, drawSnore, drawSteam, drawSurprise } from './effects';
import { drawCouple } from './people';

const CAR = { width: 222, gap: 224, y: 84 };
/** 열차 한 칸에서 창과 문의 가운데 */
const WINDOWS = [75, 147];
const DOORS = [39, 111, 183];
const RIDERS = ['bear', 'rabbit', 'penguin'];

/** 범위 고르기, 노선 뽑기, 폰 넘기기가 벌어지는 승강장 */
export function drawPlatform(b: Brush, view: View): void {
  b.sprite('platform', BACKDROP.x, BACKDROP.y);
  headlight(b, view.train);
  if (view.line && view.train > 0) train(b, view, view.line.color);
  drawSteam(b, view);
  doorLight(b, view.trainDoor);

  const saluting = view.train > 0.15 && !view.calm;
  b.sprite('keeper', 31, 161, { tag: saluting ? 'salute' : 'idle', time: view.calm ? 0 : view.clock });
  drawCouple(b, view);
  drawSurprise(b, view);
  drawGiving(b, view);
  board(b, view);
}

/** 열차가 들어오기 직전, 터널 끝에서 전조등이 먼저 비친다. */
function headlight(b: Brush, arrived: number): void {
  if (arrived === 0 || arrived > 0.9) return;
  const strength = Math.min(1, arrived * 4) * (1 - arrived);
  for (let i = 0; i < 5; i++) b.box(132 - 50 * (i + 1), 96 + i * 4, 50 * (i + 1), 66 - i * 4, `rgba(255,230,170,${0.13 * strength})`);
}

function train(b: Brush, view: View, color: string): void {
  const { train: arrived, trainDoor, clock, calm } = view;
  const offset = b.snap(620 * (1 - arrived));
  const y = CAR.y - (arrived < 0.96 && !calm && Math.floor(clock * 10) % 2 ? 1 : 0);
  const time = calm ? 0 : clock;

  for (const car of [-1, 0, 1]) {
    const x = car * CAR.gap - CAR.width / 2 + offset;
    if (x > 132 || x + CAR.width < -132) continue;
    b.sprite('train', x, y, { tag: car === -1 ? 'front' : 'car', color });
    WINDOWS.forEach((center, i) => {
      if (car === -1 && i === 0) return driver(b, x, y, time);
      const rider = RIDERS[(car + 1 + i * 2) % 3]!;
      b.within(x + center - 10, y + 15, 20, 30, () => b.sprite('rider', x + center - 12, y + 22, { tag: rider, time: time + i }));
      if (rider === 'bear' && arrived > 0.9) drawSnore(b, x + center + 12, y + 12, time);
    });
    for (const center of car === -1 ? DOORS.slice(1) : DOORS) {
      const slide = b.snap(trainDoor * 19);
      b.within(x + center - 20, y + 11, 40, 72, () => {
        b.sprite('leaf', x + center - 20 - slide, y + 11, { color });
        b.sprite('leaf', x + center + slide, y + 11, { color, flip: true });
      });
    }
  }
}

function driver(b: Brush, x: number, y: number, time: number): void {
  b.within(x + 39, y + 15, 28, 28, () => b.sprite('keeper', x + 33, y + 17, { tag: 'salute', time }));
}

/** 열린 문에서 바닥으로 쏟아지는 빛 */
function doorLight(b: Brush, open: number): void {
  if (open === 0) return;
  for (let row = 0; row < 14; row++) {
    const half = 21 + row * 2;
    b.box(-half, 172 + row * 4, half * 2, 4, `rgba(255,224,150,${0.4 * open * (1 - row / 14)})`);
  }
}

/** 위에서 내려왔다가 할 일이 끝나면 올라가는 전광판 */
function board(b: Brush, view: View): void {
  const { screen, screenTime, line, flip, calm } = view;
  if (screen === 'range' || (screen === 'pass' && (calm || screenTime > 0.4))) return;
  const hidden = screen === 'pass' ? (screenTime / 0.4) ** 2 : calm ? 0 : dropped(screenTime / 0.7);
  const y = b.snap(27 - 190 * hidden);

  for (const x of [-42, 39]) {
    b.box(x, y - 200, 3, 201, INK);
    b.box(x + 1, y - 200, 1, 201, '#6d7698');
  }
  const spinning = view.board !== null && !line;
  b.sprite('board', -60, y, { tag: spinning ? 'spin' : 'still', time: calm ? 0 : view.clock });

  const shown = line ?? view.board;
  const { pen } = b;
  pen.save();
  pen.translate(0, y + 29);
  pen.scale(1, Math.max(0.05, Math.abs(Math.cos(Math.PI * flip))));
  if (shown) {
    b.chip(-46, -13, 26, 26, shown.color);
    b.box(-45, -12, 24, 1, 'rgba(255,255,255,.45)');
    b.text(shown.short, -33, 1, { size: 15, max: 21, color: inkOn(shown.color) });
    b.text(shown.name, -15, 1, { size: 19, max: 63, color: CREAM, align: 'left' });
  } else {
    b.text('몇 호선?', 0, 1, { size: 19, color: '#ffd46b' });
  }
  pen.restore();
  b.box(-51, y + 28, 102, 1, INK);
}

/** 1에서 0으로 떨어지며 두 번 튄다. */
function dropped(p: number): number {
  if (p >= 1) return 0;
  return p < 0.55 ? 1 - (p / 0.55) ** 2 : 0.09 * (1 - ((p - 0.775) / 0.225) ** 2);
}
