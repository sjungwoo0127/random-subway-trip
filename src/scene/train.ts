import type { Line } from '../domain/types';
import { mix } from './color';
import { across, box, circle, down, glow, LEFT, lerp, type Pen, stroke, WIDTH } from './paint';

const CAR_WIDTH = 620;

/** 승강장에 들어오는 열차. arrived는 0(보이지 않음)에서 1(정차)로 간다. */
export function train(c: Pen, line: Line, arrived: number, doorOpen: number): void {
  const offset = lerp(1860, 0, arrived);
  if (arrived > 0 && arrived < 0.9) glow(c, offset - 770, 400, 420, '255,240,205', 0.7);

  for (const car of [-1, 0, 1]) {
    const x = car * (CAR_WIDTH + 6) - 115 + offset;
    if (x > LEFT + WIDTH || x + CAR_WIDTH < LEFT) continue;
    body(c, x, line, car === -1);
    for (const window of [168, 368]) seats(c, x + window);
    for (const door of [110, 310, 510]) doors(c, x + door, line, doorOpen);
  }
}

function body(c: Pen, x: number, line: Line, front: boolean): void {
  box(c, x + 6, 486, 608, 18, '#07090a');
  const steel = down(c, 232, 490, '#5d6462', '#c3c7c0', '#a7aca5', '#6c726e');
  box(c, x, 232, CAR_WIDTH, 258, steel, front ? [70, 10, 6, 24] : 10);
  box(c, x, 408, CAR_WIDTH, 34, line.color);
  box(c, x, 442, CAR_WIDTH, 4, mix(line.color, '#000000', 0.45));
  box(c, x + 20, 240, 580, 5, mix(line.color, '#ffffff', 0.2), 2);
}

function seats(c: Pen, x: number): void {
  box(c, x - 3, 279, 90, 104, '#3c4240', 13);
  box(c, x, 282, 84, 98, down(c, 282, 380, '#fff1cd', '#f3c27c'), 10);
  c.save();
  c.beginPath();
  c.roundRect(x, 282, 84, 98, 10);
  c.clip();
  const passenger = 'rgba(70,42,20,.5)';
  for (const [head, radius] of [[22, 11], [58, 12]] as const) {
    circle(c, x + head, 350, radius, passenger);
    box(c, x + head - radius * 1.7, 364, radius * 3.4, 30, passenger, 10);
  }
  c.restore();
}

function doors(c: Pen, center: number, line: Line, open: number): void {
  box(c, center - 50, 256, 100, 234, '#2c3130', 6);
  box(c, center - 46, 260, 92, 228, down(c, 260, 488, '#fff6dc', '#ffdb9c', '#d79a55'));
  stroke(c, [[center + 18, 262], [center + 18, 486]], '#b78b52', 3);

  c.save();
  c.beginPath();
  c.rect(center - 46, 260, 92, 228);
  c.clip();
  for (const side of [-1, 1]) {
    const x = (side < 0 ? center - 46 : center) + side * open * 42;
    box(c, x, 260, 46, 228, across(c, x, x + 46, '#9da39d', '#c9cdc6', '#969c96'));
    box(c, x + 8, 280, 30, 96, down(c, 280, 376, '#fdeec9', '#eeb970'), 8);
    box(c, x, 408, 46, 34, line.color);
    box(c, side < 0 ? x + 44 : x, 260, 2, 228, '#3a403d');
  }
  c.restore();
}
