import type { Line } from '../domain/types';
import type { View } from '../flow/view';
import { across, band, box, CENTER, circle, CREAM, down, LEFT, type Pen, TOP, WIDTH, write } from './paint';

const DOOR_TOP = 150;
const DOOR_HEIGHT = 552;
const LEAF = 160;

/** 창이 뚫린 객실 문 두 짝. open이 1이면 벽 속으로 완전히 들어간다. */
export function drawDoors(c: Pen, line: Line, open: number): void {
  c.save();
  c.beginPath();
  c.rect(CENTER - LEAF, DOOR_TOP, 2 * LEAF, DOOR_HEIGHT);
  c.clip();
  leaf(c, line, CENTER - LEAF - open * LEAF, 16, 155);
  leaf(c, line, CENTER + open * LEAF, 10, 0);
  c.restore();
}

function leaf(c: Pen, line: Line, x: number, windowAt: number, edgeAt: number): void {
  const pane = x + windowAt;
  const steel = new Path2D();
  steel.rect(x, DOOR_TOP, LEAF, DOOR_HEIGHT);
  steel.roundRect(pane, 186, 134, 318, 18);
  c.fillStyle = across(c, x, x + LEAF, '#5b5349', '#8d8272', '#a19684', '#6e6456');
  c.fill(steel, 'evenodd');

  c.save();
  c.beginPath();
  c.roundRect(pane, 186, 134, 318, 18);
  c.strokeStyle = '#2a2520';
  c.lineWidth = 5;
  c.stroke();
  c.clip();
  c.fillStyle = 'rgba(255,240,214,.07)';
  c.beginPath();
  c.moveTo(pane + 20, 186);
  c.lineTo(pane + 78, 186);
  c.lineTo(pane + 6, 504);
  c.lineTo(pane - 52, 504);
  c.fill();
  c.restore();

  box(c, x, 542, LEAF, 26, line.color);
  box(c, x, 568, LEAF, 3, 'rgba(0,0,0,.35)');
  const shade = down(c, DOOR_TOP, 702, 'rgba(255,226,170,.16)', 'rgba(0,0,0,0)', 'rgba(0,0,0,.45)');
  box(c, x, DOOR_TOP, LEAF, DOOR_HEIGHT, shade);
  box(c, x + edgeAt, DOOR_TOP, 5, DOOR_HEIGHT, '#15120f');
}

/** 문을 둘러싼 벽, 전광판, 노선 띠, 바닥, 손잡이 */
export function drawCabin(c: Pen, view: View): void {
  const doorLeft = CENTER - LEAF;
  const doorRight = CENTER + LEAF;
  const right = LEFT + WIDTH;
  box(c, LEFT, 100, doorLeft - LEFT, 640, across(c, LEFT, doorLeft, '#241f1b', '#3d372f', '#6a6054'));
  box(c, doorRight, 100, right - doorRight, 640, across(c, doorRight, right, '#6a6054', '#3d372f', '#241f1b'));
  box(c, doorLeft - 6, 146, 6, 560, '#191613');
  box(c, doorRight, 146, 6, 560, '#191613');

  band(c, TOP, DOOR_TOP - TOP, down(c, -40, DOOR_TOP, '#f3dcae', '#a08d6e', '#584e42'));
  band(c, 146, 6, '#191613');
  box(c, 74, 52, 242, 46, '#080a0a', 6);
  write(c, view.led, CENTER, 76, { size: 22, max: 222, weight: 700, color: '#ffe2a6' });
  box(c, 60, 121, 270, 6, view.line!.color, 3);
  for (let i = 0; i < 9; i++) circle(c, 72 + i * 30.75, 124, 5, CREAM);

  band(c, 700, 200, down(c, 700, 844, '#2d2822', '#12100e'));
  band(c, 700, 5, '#8c8069');
  const light = down(c, 705, 865, `rgba(240,250,232,${0.5 * view.door})`, 'rgba(240,250,232,0)');
  box(c, doorLeft, 705, 2 * LEAF, 160, light);

  strap(c, 34, Math.sin(view.clock * 2.4) * 0.03 + view.lean);
  strap(c, 356, Math.sin(view.clock * 2.4 + 0.7) * 0.03 + view.lean);
}

function strap(c: Pen, x: number, angle: number): void {
  c.save();
  c.translate(x, -14);
  c.rotate(angle);
  box(c, -6, TOP, 12, 104 - TOP, '#3a332c', 3);
  ring(c, 25, 9, '#e9e0cb', 0, 2 * Math.PI);
  ring(c, 29, 2, 'rgba(80,60,30,.45)', 0.3, 2.6);
  c.restore();
}

function ring(c: Pen, radius: number, width: number, color: string, from: number, to: number): void {
  c.beginPath();
  c.arc(0, 128, radius, from, to);
  c.lineWidth = width;
  c.strokeStyle = color;
  c.stroke();
}
