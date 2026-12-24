import type { Sign } from '../flow/game';
import type { View } from '../flow/view';
import { BACKDROP, type Brush } from './brush';
import { drawParty, drawSweat } from './effects';
import { drawOutside } from './outside';
import { drawCouple } from './people';

/** 문이 뚫린 자리 */
const DOOR = { x: -53, y: 50, width: 106, height: 184 };
/** 문밖으로 나갈 때 다가가는 곳 */
const FOCUS = 150;

/**
 * 역 뽑기와 도착. 객실 문을 바라보다가, 문이 열리면 밖으로 걸어 나간다.
 * @param visible 화면에 보이는 그림의 폭
 */
export function drawRide(b: Brush, view: View, signAt: (k: number) => Sign, visible: number): void {
  const { camera, jolt, calm, clock } = view;
  const { pen } = b;
  const lean = calm ? 0 : view.lean;

  pen.save();
  pen.translate(b.snap(jolt / 3), 0);
  drawOutside(b, view, signAt, visible);
  if (camera < 1) {
    pen.save();
    pen.translate(0, FOCUS);
    pen.scale(1 + camera * 1.6, 1 + camera * 1.6);
    pen.translate(0, -FOCUS);
    cabin(b, view, lean + (calm ? 0 : Math.sin(clock * 2.4) * 0.04));
    pen.restore();
  }
  pen.restore();

  drawCouple(b, view, lean);
  drawSweat(b, view);
  if (view.screen === 'arrive') drawParty(b, view);
}

function cabin(b: Brush, view: View, swing: number): void {
  const { color } = view.line!;
  const slide = b.snap(view.door * 53);
  b.within(DOOR.x, DOOR.y, DOOR.width, DOOR.height, () => {
    b.sprite('door', DOOR.x - slide, DOOR.y, { color });
    b.sprite('door', slide, DOOR.y, { color, flip: true });
  });
  b.sprite('cabin', BACKDROP.x, BACKDROP.y, { color });
  b.text(view.led, 0, 26.5, { size: 8, max: 76, weight: 700, color: '#ffd46b' });
  for (const [x, delay] of [[-60, 0], [44, 0.7]] as const) {
    b.sprite('strap', x, 30, { lean: swing * (1 + delay * 0.2) * 2, pivot: 'top' });
  }
}
