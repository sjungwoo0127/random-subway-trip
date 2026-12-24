import { box, circle, type Pen, stroke } from './paint';

interface Look {
  coat: string;
  shade: string;
  hair: string;
  skin: string;
  leg: string;
  shoe: string;
  scarf: string;
}

const ONE: Look = {
  coat: '#39424a', shade: '#232a30', hair: '#14110f', skin: '#c99b7c', leg: '#171b1f', shoe: '#0c0e10', scarf: '#8d3b32',
};
const OTHER: Look = {
  coat: '#a9825a', shade: '#7c5c3d', hair: '#2a1a12', skin: '#d6a788', leg: '#22262a', shoe: '#0f1113', scarf: '#ece3d0',
};

/** 손을 맞잡은 두 사람의 뒷모습. 한 사람의 목도리는 뽑힌 노선의 색을 따른다. */
export function couple(c: Pen, x: number, foot: number, height: number, clock: number, scarf = ONE.scarf): void {
  const sway = Math.sin(clock * 1.1) * 0.8;
  person(c, x - height * 0.2 + sway, foot, height, { ...ONE, scarf }, 1, false);
  person(c, x + height * 0.18 - sway, foot + height * 0.012, height * 0.93, OTHER, -1, true);
}

/** @param inner 상대가 있는 쪽. 1이면 오른쪽, -1이면 왼쪽이다. */
function person(c: Pen, x: number, foot: number, height: number, look: Look, inner: 1 | -1, bob: boolean): void {
  const u = (v: number) => v * height;
  c.save();
  c.translate(x, foot - height);

  for (const side of [-1, 1]) {
    box(c, u(0.05) * side - u(0.036), u(0.6), u(0.072), u(0.37), look.leg, u(0.015));
    box(c, u(0.052) * side - u(0.044), u(0.95), u(0.088), u(0.045), look.shoe, [u(0.02), u(0.02), u(0.008), u(0.008)]);
  }
  arm(c, u, -inner, look.shade, [0.115, 0.158, 0.15], 0.53);
  coat(c, u, look);
  arm(c, u, inner, look.coat, [0.118, 0.165, 0.19], 0.525);
  circle(c, u(0.193) * inner, u(0.556), u(0.026), look.skin);

  box(c, -u(0.03), u(0.11), u(0.06), u(0.07), look.skin);
  hair(c, u, look.hair, bob);
  box(c, -u(0.068), u(0.142), u(0.136), u(0.044), look.scarf, u(0.022));
  box(c, u(0.018), u(0.165), u(0.042), u(0.15), look.scarf, u(0.01));
  c.restore();
}

type Unit = (v: number) => number;

function arm(c: Pen, u: Unit, side: number, color: string, [a, b, d]: [number, number, number], hand: number): void {
  stroke(c, [[u(a) * side, u(0.24)], [u(b) * side, u(0.395)], [u(d) * side, u(hand)]], color, u(0.066));
}

function coat(c: Pen, u: Unit, look: Look): void {
  const shape = new Path2D();
  shape.moveTo(-u(0.045), u(0.155));
  shape.bezierCurveTo(-u(0.1), u(0.165), -u(0.142), u(0.19), -u(0.142), u(0.26));
  shape.lineTo(-u(0.15), u(0.655));
  shape.quadraticCurveTo(0, u(0.69), u(0.15), u(0.655));
  shape.lineTo(u(0.142), u(0.26));
  shape.bezierCurveTo(u(0.142), u(0.19), u(0.1), u(0.165), u(0.045), u(0.155));
  c.fillStyle = look.coat;
  c.fill(shape);

  c.save();
  c.clip(shape);
  c.fillStyle = look.shade;
  c.beginPath();
  c.moveTo(u(0.05), 0);
  c.quadraticCurveTo(u(0.02), u(0.4), u(0.07), u(0.75));
  c.lineTo(u(0.3), u(0.75));
  c.lineTo(u(0.3), 0);
  c.fill();
  stroke(c, [[0, u(0.46)], [0, u(0.7)]], look.shade, u(0.008));
  c.restore();
}

function hair(c: Pen, u: Unit, color: string, bob: boolean): void {
  c.fillStyle = color;
  c.beginPath();
  if (bob) {
    c.moveTo(-u(0.074), u(0.15));
    c.bezierCurveTo(-u(0.098), u(0.03), -u(0.05), 0, 0, 0);
    c.bezierCurveTo(u(0.05), 0, u(0.098), u(0.03), u(0.074), u(0.15));
    c.quadraticCurveTo(0, u(0.168), -u(0.074), u(0.15));
  } else {
    c.ellipse(0, u(0.066), u(0.062), u(0.068), 0, 0, 2 * Math.PI);
  }
  c.fill();
}
