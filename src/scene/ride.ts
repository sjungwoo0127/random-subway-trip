import { CRUISE_SPEED } from '../domain/motion';
import type { Sign } from '../flow/game';
import type { View } from '../flow/view';
import { drawCabin, drawDoors } from './cabin';
import { drawOutside } from './outside';
import { band, CENTER, down, HEIGHT, lerp, type Pen, shadow, TOP } from './paint';
import { couple } from './people';

const SIGN_Y = 330;

/**
 * 역 뽑기와 도착. 객실 문을 바라보다가, 문이 열리면 밖으로 걸어 나간다.
 * @param visible 화면에 보이는 그림의 폭. 넓을수록 더 다가가야 문틀이 화면 밖으로 나간다.
 */
export function drawRide(c: Pen, view: View, signAt: (k: number) => Sign, visible: number): void {
  const line = view.line!;
  const closest = Math.max(1.42, visible / 310);
  const zoom = lerp(1, closest, view.camera);
  const rumble = Math.sin(view.clock * 47) * (view.speed / CRUISE_SPEED) * 1.3;

  c.save();
  c.translate(CENTER + view.jolt, lerp(SIGN_Y, SIGN_Y - 14, view.camera) + rumble);
  c.scale(zoom, zoom);
  c.translate(-CENTER, -SIGN_Y);
  drawOutside(c, view, signAt);
  if (view.door < 1) drawDoors(c, line, view.door);
  if (view.camera < 1) drawCabin(c, view);
  c.restore();

  if (view.camera > 0) {
    shadow(c, 664, 96, 0.3 * view.camera);
    couple(c, CENTER, lerp(1040, 664, view.camera), lerp(330, 222, view.camera), view.clock, line.color);
    band(c, 640, HEIGHT - 640, down(c, 640, HEIGHT, 'rgba(9,12,12,0)', `rgba(9,12,12,${0.72 * view.camera})`));
  }
  const burst = Math.sin(Math.PI * view.door) * 0.34;
  if (burst > 0.01) band(c, TOP, HEIGHT - TOP, `rgba(255,250,232,${burst})`);
}
