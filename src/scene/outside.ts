import { CRUISE_SPEED, STATION_GAP } from '../domain/motion';
import type { Line } from '../domain/types';
import type { Sign } from '../flow/game';
import type { View } from '../flow/view';
import { inkOn, mix } from './color';
import { band, box, CENTER, CREAM, down, glow, LEFT, lerp, type Pen, TOP, WIDTH, write } from './paint';

const WALL_WIDTH = 860;

/** 객실 창밖. 어두운 터널과, 다가왔다 지나가는 역 */
export function drawOutside(c: Pen, view: View, signAt: (k: number) => Sign): void {
  // 빠를수록 역을 어둡게 그려 번쩍이지 않게 하고, 멈춰 갈수록 밝힌다.
  const calm = 1 - Math.min(1, view.speed / (CRUISE_SPEED * 0.6));
  tunnel(c, view, calm);

  const reach = WIDTH / 2 + WALL_WIDTH / 2;
  const first = Math.ceil((view.pos - reach) / STATION_GAP);
  const last = Math.floor((view.pos + reach) / STATION_GAP);
  for (let k = first; k <= last; k++) {
    const x = CENTER + k * STATION_GAP - view.pos;
    station(c, x, calm, view.camera);
    blurredSign(c, view.line!, signAt(k), x, view.speed * 0.0045);
  }
}

function tunnel(c: Pen, view: View, calm: number): void {
  band(c, TOP, 1160, down(c, 150, 700, '#0e1817', '#070c0c'));
  repeat(view.pos, 150, (x) => {
    box(c, x, 150, 14 + view.speed * 0.02, 560, `rgba(150,190,180,${lerp(0.035, 0.09, calm)})`);
  });
  for (const y of [214, 226, 446]) band(c, y, 3, 'rgba(0,0,0,.45)');
  repeat(view.pos + 225, 450, (x) => {
    const w = 46 + view.speed * 0.07;
    box(c, x - w / 2, 184, w, 5, 'rgba(226,244,232,.75)', 2);
    glow(c, x, 187, 60 + w / 2, '190,226,210', 0.35);
  });
}

/** 달린 거리에 맞춰 일정한 간격으로 흘러가는 것들 */
function repeat(pos: number, gap: number, draw: (x: number) => void): void {
  for (let x = LEFT - gap - (pos % gap); x < LEFT + WIDTH + gap; x += gap) draw(x);
}

function station(c: Pen, center: number, calm: number, camera: number): void {
  const lit = 0.18 + 0.82 * calm;
  const x = center - WALL_WIDTH / 2;
  const w = WALL_WIDTH;

  box(c, x, TOP, w, 574 - TOP, down(c, 100, 574, mix('#121b1a', '#8fa39a', lit), mix('#101817', '#5c7068', lit)));
  if (calm > 0.2) {
    c.save();
    c.globalAlpha = 0.16 * calm;
    for (let y = 122 - 28 * 13; y < 570; y += 28) box(c, x, y, w, 1.5, '#0d1514');
    for (let i = 0; i < w; i += 56) box(c, x + i, TOP, 1.5, 574 - TOP, '#0d1514');
    c.restore();
  }
  box(c, x, 168, w, 8, mix('#2a3533', '#f8fcf0', lit));
  box(c, x, 176, w, 120, down(c, 176, 296, `rgba(240,250,232,${0.34 * lit})`, 'rgba(240,250,232,0)'));

  box(c, x, 574, w, 330, down(c, 574, 860, mix('#0c1111', '#aab0a5', lit), mix('#0a0e0e', '#5c625c', lit)));
  box(c, x, 574, w, 5, mix('#0a0e0e', '#3b4541', lit));
  c.globalAlpha = 1 - camera;
  box(c, x, 668, w, 18, mix('#2a2210', '#d6a633', lit));
  c.globalAlpha = 1;
  glow(c, center, 330, 260, '255,250,228', 0.62);
}

function blurredSign(c: Pen, line: Line, sign: Sign, x: number, smear: number): void {
  if (smear <= 1.2) return drawSign(c, line, sign, x);
  for (const step of [-2, -1, 0, 1, 2]) {
    c.globalAlpha = step ? 0.24 : 0.6;
    drawSign(c, line, sign, x + step * smear);
  }
  c.globalAlpha = 1;
}

function drawSign(c: Pen, line: Line, sign: Sign, x: number): void {
  box(c, x - 156, 262, 312, 134, '#1b2120', 8);
  box(c, x - 151, 267, 302, 124, CREAM, 4);
  write(c, sign.name, x, 318, { size: 70, max: 250, color: '#14181a' });

  box(c, x - 151, 361, 302, 30, line.color, [0, 0, 4, 4]);
  const color = inkOn(line.color);
  write(c, sign.previous, x - 122, 377, { size: 13, max: 86, weight: 700, color, align: 'left' });
  write(c, line.name, x, 377, { size: 13, max: 66, color });
  write(c, sign.next, x + 122, 377, { size: 13, max: 86, weight: 700, color, align: 'right' });
}
