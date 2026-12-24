import type { View } from '../flow/view';
import type { Brush } from './brush';
import { secondsOf, sheets } from './sprites';

/** 효과 그림의 절반 크기 */
const HALF = 8;
const PAPER = ['#ff7f95', '#ffd46b', '#7cc47f', '#58b0e8', '#fff4e0'];
const PIECES = 90;
const PARTY_SECONDS = 4;

function effect(b: Brush, tag: string, x: number, y: number, time: number, once = true): void {
  if (time < 0 || (once && time >= secondsOf(sheets.effect, tag))) return;
  b.sprite('effect', Math.round(x) - HALF, Math.round(y) - HALF, { tag, time, once });
}

/** 노선이 정해진 순간 머리 위에 뜨는 느낌표 */
export function drawSurprise(b: Brush, { lineTime, calm }: View): void {
  if (calm || lineTime === 0) return;
  effect(b, 'bang', -16, 158, lineTime);
  effect(b, 'bang', 16, 160, lineTime - 0.08);
}

/** 폰이 건너갈 때의 반짝임 */
export function drawGiving(b: Brush, { hand, calm }: View): void {
  if (calm || hand <= 0.3 || hand >= 1) return;
  effect(b, 'sparkle', 0, 186, (hand - 0.3) * 0.7);
  effect(b, 'sparkle', 7, 180, (hand - 0.5) * 0.7);
}

/** 열차가 멈추면서 내뿜는 김 */
export function drawSteam(b: Brush, { train, trainDoor, calm }: View): void {
  if (calm || train < 0.985) return;
  const time = trainDoor * 0.5 + (train - 0.985) * 8;
  for (const x of [-34, 34, -58, 58]) effect(b, 'puff', x, 162, time - Math.abs(x) * 0.002);
}

export function drawSnore(b: Brush, x: number, y: number, time: number): void {
  effect(b, 'snore', x, y, time, false);
}

/** 급히 멈출 때의 땀방울 */
export function drawSweat(b: Brush, { braking, speed, clock, calm }: View): void {
  if (calm || !braking || speed < 200) return;
  effect(b, 'sweat', -33, 190, clock % 0.9);
  effect(b, 'sweat', 34, 192, (clock + 0.4) % 0.9);
}

/** 도착을 축하하는 색종이와 하트 */
export function drawParty(b: Brush, { screenTime, calm, line }: View): void {
  if (calm) return;
  if (screenTime < PARTY_SECONDS) {
    for (let i = 0; i < PIECES; i++) confetti(b, i, screenTime, line!.color);
  }
  for (let i = 0; i < 3; i++) {
    const time = (screenTime - 0.5 + i * 0.7) % 2.1;
    if (screenTime < 0.5 + (2 - i) * 0.7) continue;
    // 역명판을 가리지 않도록 양옆으로 퍼진다.
    const drift = [-1, 1, 0][i]! * (4 + time * 14);
    effect(b, 'heart', drift + Math.sin(time * 4 + i) * 2, 164 - time * 11, Math.min(time, 0.3), false);
  }
}

function confetti(b: Brush, i: number, time: number, color: string): void {
  // 번호마다 늘 같은 길로 날아간다.
  const dice = (n: number) => ((Math.sin(i * 12.9898 + n * 78.233) * 43758.5453) % 1 + 1) % 1;
  const side = i % 2 ? 1 : -1;
  const slow = 1 - Math.exp(-2.2 * time);
  const x = side * (70 - (30 + dice(1) * 95) * slow) + Math.sin(time * (3 + dice(2) * 3) + i) * 3;
  const y = 170 - (70 + dice(3) * 100) * slow + 26 * time * time * (0.6 + dice(4) * 0.6);
  const turned = Math.floor(time * 7 + dice(5) * 4) % 3;
  b.box(Math.round(x), Math.round(y), [3, 3, 1][turned]!, [2, 3, 3][turned]!, i % 6 === 5 ? color : PAPER[i % 5]!);
}
