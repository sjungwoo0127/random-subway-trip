import type { Line } from '../domain/types';
import type { View } from '../flow/view';
import { inkOn } from './color';
import { band, box, CENTER, circle, CREAM, down, glow, HEIGHT, LEFT, lerp, type Pen, shadow, stroke, TOP, WIDTH, write } from './paint';
import { couple } from './people';
import { train } from './train';

/** 범위 고르기, 노선 뽑기, 폰 넘기기가 벌어지는 승강장 */
export function drawPlatform(c: Pen, view: View): void {
  tunnel(c, view.train);
  if (view.line && view.train > 0) train(c, view.line, view.train, view.trainDoor);
  floor(c, view);
  shadow(c, 648, 100, 0.35);
  couple(c, CENTER, 648, 236, view.clock, view.train > 0.5 ? view.line?.color : undefined);
  phone(c, view.hand);
  if (view.screen === 'line') board(c, view.board, view.flip);
}

function tunnel(c: Pen, arrived: number): void {
  band(c, 0, HEIGHT, down(c, 0, 560, '#18211f', '#0d1413', '#070b0b'));
  band(c, 196, 290, down(c, 196, 486, '#22302d', '#131c1b', '#0a100f'));
  for (let x = LEFT - 54; x < LEFT + WIDTH; x += 82) {
    box(c, x, 196, 9, 290, 'rgba(0,0,0,.28)');
    box(c, x + 9, 196, 2, 290, 'rgba(210,235,225,.06)');
  }
  for (const y of [262, 274, 292]) band(c, y, 3, 'rgba(0,0,0,.4)');

  band(c, TOP, 40 - TOP, '#0c1211');
  band(c, 36, 7, '#eef5e6');
  band(c, 43, 250, down(c, 43, 293, 'rgba(216,238,224,.26)', 'rgba(216,238,224,0)'));

  // 열차가 들어오기 직전, 터널 끝에서 전조등이 먼저 비친다.
  glow(c, 470, 390, 520 * Math.min(1, arrived * 3) * (1 - arrived), '255,240,205');
  band(c, 484, 32, '#040606');
  for (const y of [491, 503]) band(c, y, 3, '#46534f');
}

function floor(c: Pen, view: View): void {
  band(c, 512, HEIGHT - 512, down(c, 512, HEIGHT, '#525a55', '#2b302e', '#141817'));
  band(c, 512, 7, '#a7ada4');
  band(c, 519, 4, 'rgba(0,0,0,.35)');
  for (let i = -9; i < 10; i++) {
    stroke(c, [[CENTER + i * 62, 556], [CENTER + i * 150, HEIGHT]], 'rgba(0,0,0,.2)', 1.5);
  }
  for (const y of [590, 646, 730]) band(c, y, 1.5, 'rgba(0,0,0,.2)');

  band(c, 534, 20, '#c9982a');
  for (let x = LEFT + 6; x < LEFT + WIDTH; x += 13) {
    for (const y of [538, 546]) box(c, x, y, 6, 4, '#f0c65a', 2);
  }

  const light = Math.max(0, (view.train - 0.3) / 0.7);
  if (light === 0) return;
  band(c, 520, 210, down(c, 520, 730, `rgba(255,214,150,${0.26 * light})`, 'rgba(255,214,150,0)'));
  c.fillStyle = `rgba(255,232,184,${0.5 * view.trainDoor})`;
  c.beginPath();
  c.moveTo(152, 520);
  c.lineTo(238, 520);
  c.lineTo(300, 690);
  c.lineTo(90, 690);
  c.fill();
}

/** 한 사람의 손에서 다른 사람의 손으로 넘어가는 폰 */
function phone(c: Pen, passed: number): void {
  const x = lerp(107, 277, passed);
  const y = lerp(548, 557, passed) - Math.sin(Math.PI * passed) * 74;
  glow(c, x, y, 74, '190,224,255');
  c.save();
  c.translate(x, y);
  c.rotate(lerp(-0.25, 0.25, passed));
  box(c, -9, -16, 18, 32, '#0b0e10', 4);
  box(c, -7, -14, 14, 28, '#dff0ff', 3);
  c.restore();
}

function board(c: Pen, line: Line | null, flip: number): void {
  for (const x of [74, 316]) box(c, x - 2, TOP, 4, 96 - TOP, '#3a4442');
  box(c, 26, 92, 338, 152, '#05080a', 12);
  box(c, 30, 96, 330, 144, down(c, 96, 240, '#171d1f', '#0c1011'), 9);

  c.save();
  c.translate(0, 168);
  c.scale(1, Math.max(0.04, Math.abs(Math.cos(Math.PI * flip))));
  c.translate(0, -168);
  if (line) {
    circle(c, 92, 168, 40, line.color);
    write(c, line.short, 92, 171, { size: 46, max: 62, color: inkOn(line.color) });
    write(c, line.name, 150, 170, { size: 58, max: 194, color: CREAM, align: 'left' });
  } else {
    write(c, '몇 호선?', CENTER, 170, { size: 58, color: '#8f9b95' });
  }
  c.restore();

  box(c, 30, 167, 330, 2, '#05080a');
  for (const x of [30, 352]) box(c, x, 160, 8, 16, '#2b3335', 2);
}
