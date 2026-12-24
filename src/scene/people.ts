import type { View } from '../flow/view';
import type { Brush } from './brush';
import { couple } from './couple';

/** 노선이 정해지기 전의 목도리 색 */
const SCARF = '#e2574f';
/** 그림 안에서 발끝과 몸 가운데의 위치 */
const FOOT = 54;
const MIDDLE = 22;

/** 두 사람을 그린다. lean은 열차가 속도를 바꿀 때 몸이 쏠리는 정도다. */
export function drawCouple(b: Brush, view: View, lean = 0): void {
  couple(view).forEach((pose, i) => {
    const { tag, time, once, flip } = pose;
    const [x, y] = [Math.round(pose.x), Math.round(pose.y)];
    // 달리는 동안 번갈아 덜컹인다.
    const bump = view.speed > 300 && !view.calm && Math.floor(view.clock * 7 + i) % 2 === 0 ? 1 : 0;
    if (tag !== 'hop' && tag !== 'cheer') shade(b, x, y);
    b.sprite(i === 0 ? 'one' : 'two', x - MIDDLE, y - FOOT - bump, {
      tag, time, once, flip, lean, color: i === 0 ? (view.line?.color ?? SCARF) : undefined,
    });
  });
}

function shade(b: Brush, x: number, y: number): void {
  b.box(x - 13, y - 1, 26, 2, 'rgba(20,14,34,.35)');
  b.box(x - 10, y + 1, 20, 1, 'rgba(20,14,34,.35)');
}
