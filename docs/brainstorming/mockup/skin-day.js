// 시안 B. 낮 열차: 점자블록 노랑으로 시작해 뽑힌 노선 색이 화면을 덮는 포스터
window.SkinDay = (() => {
  const { lerp, clamp, mix, inkOn, box, text, line, couple } = Draw;
  const S = Motion.SPACING;
  const YELLOW = '#ffcf24';
  const INK = '#141414';
  const WHITE = '#ffffff';

  const people = [
    { coat: '#f4f1ea', shade: '#d5d0c4', hair: INK, skin: '#e0aa86', leg: '#2b2f36', shoe: INK, scarf: '#e8452c' },
    { coat: '#2f4fd0', shade: '#2139a0', hair: '#5a2e1a', skin: '#efbd9b', leg: '#f4f1ea', shoe: INK, scarf: YELLOW },
  ];

  const skyline = [[0, 70, 150], [66, 46, 96], [108, 84, 206], [188, 58, 122], [242, 40, 176], [278, 92, 88], [366, 60, 158], [422, 78, 110]];
  function city(c, offset, base, scale, color, lit) {
    const span = 500 * scale;
    for (let x0 = -((offset % span) + span) % span - span; x0 < 480; x0 += span) {
      for (const [x, w, h] of skyline) {
        const [bx, bw, bh] = [x0 + x * scale, w * scale, h * scale];
        if (bx > 480 || bx + bw < -90) continue;
        box(c, bx, base - bh, bw + 0.5, bh + 1, color);
        if (lit) for (let y = base - bh + 14; y < base - 14; y += 22) box(c, bx + 10, y, bw - 20, 8, lit);
      }
    }
  }

  function bullet(c, l, x, y, r, ring) {
    c.beginPath();
    c.arc(x, y, r, 0, 7);
    c.fillStyle = l.color;
    c.fill();
    if (ring) {
      c.lineWidth = r * 0.14;
      c.strokeStyle = ring;
      c.stroke();
    }
    text(c, l.short, x, y + r * 0.06, { px: r * 1.2, weight: 900, color: inkOn(l.color) });
  }

  function board(c, s) {
    for (const x of [74, 316]) box(c, x - 4, 0, 8, 90, INK);
    box(c, 20, 84, 350, 168, INK, 14);
    c.save();
    c.translate(0, 168);
    c.scale(1, Math.max(0.04, Math.abs(Math.cos(Math.PI * s.flip))));
    c.translate(0, -168);
    const l = s.shown;
    if (l) {
      box(c, 32, 96, 326, 144, l.color, 6);
      text(c, l.name, 195, 171, { px: 96, max: 292, weight: 900, color: inkOn(l.color) });
    } else {
      box(c, 32, 96, 326, 144, WHITE, 6);
      text(c, '몇 호선?', 195, 171, { px: 80, max: 292, weight: 900, color: INK });
    }
    c.restore();
    box(c, 20, 166, 350, 4, INK);
  }

  function train(c, s) {
    const ox = lerp(1720, 0, s.train);
    const l = s.line;
    for (const k of [-1, 0, 1]) {
      const x = -115 + k * 626 + ox;
      if (x > 420 || x < -660) continue;
      box(c, x + 10, 482, 600, 22, INK);
      box(c, x, 226, 620, 264, WHITE, k < 0 ? [96, 8, 0, 30] : 8);
      box(c, x, 446, 620, 44, '#dcdcd6', k < 0 ? [0, 0, 0, 30] : 0);
      box(c, x, 404, 620, 42, l.color);
      box(c, x + 30, 226, 560, 10, INK, 4);
      for (const wx of [168, 368]) {
        box(c, x + wx, 272, 84, 104, INK, 12);
        c.fillStyle = '#3a3a3a';
        c.beginPath();
        c.moveTo(x + wx + 44, 272); c.lineTo(x + wx + 72, 272); c.lineTo(x + wx + 30, 376); c.lineTo(x + wx + 2, 376);
        c.fill();
      }
      for (const dx of [110, 310, 510]) {
        const d = x + dx;
        box(c, d - 50, 252, 100, 238, INK, [6, 6, 0, 0]);
        box(c, d - 45, 257, 90, 233, YELLOW);
        box(c, d + 16, 257, 5, 233, INK);
        c.save();
        c.beginPath();
        c.rect(d - 45, 257, 90, 233);
        c.clip();
        for (const side of [-1, 1]) {
          const lx = (side < 0 ? d - 45 : d) + side * s.trainDoor * 41;
          box(c, lx, 257, 45, 233, side < 0 ? '#f3f3ee' : '#e2e2db');
          box(c, lx + 8, 278, 29, 98, INK, 7);
          box(c, lx, 404, 45, 42, l.color);
          box(c, side < 0 ? lx + 43 : lx, 257, 2, 233, INK);
        }
        c.restore();
      }
    }
  }

  function platform(c, s) {
    const field = s.line ? mix(YELLOW, s.line.color, s.wash) : YELLOW;
    box(c, 0, 0, 390, 844, field);
    c.beginPath();
    c.arc(318, 300, 62, 0, 7);
    c.fillStyle = mix(field, WHITE, 0.55);
    c.fill();
    city(c, 60, 480, 1, mix(field, INK, 0.12), null);
    city(c, 330, 480, 0.72, mix(field, INK, 0.24), null);
    box(c, 0, 474, 390, 44, INK);
    for (let x = 8; x < 390; x += 36) box(c, x, 494, 20, 6, '#4a4a4a');
    if (s.train > 0 && s.line) train(c, s);
    box(c, 0, 512, 390, 332, WHITE);
    box(c, 0, 512, 390, 12, '#d4d4cd');
    box(c, 0, 536, 390, 26, YELLOW);
    for (let x = 8; x < 390; x += 18) for (const y of [543, 555]) {
      c.beginPath();
      c.arc(x, y, 3.2, 0, 7);
      c.fillStyle = '#d49f00';
      c.fill();
    }
    c.fillStyle = '#dededa';
    c.beginPath();
    c.moveTo(108, 650); c.lineTo(290, 650); c.lineTo(390, 704); c.lineTo(190, 704);
    c.fill();
    couple(c, 195, 652, 238, people[0], people[1], Math.sin(s.t * 1.1) * 0.8);
    const px = lerp(106, 278, s.hand);
    const py = lerp(552, 562, s.hand) - Math.sin(Math.PI * s.hand) * 80;
    c.save();
    c.translate(px, py);
    c.rotate(lerp(-0.25, 0.25, s.hand));
    box(c, -13, -23, 26, 46, INK, 6);
    box(c, -9, -19, 18, 38, YELLOW, 3);
    c.restore();
    if (s.screen === 'line') board(c, s);
  }

  function station(c, s, cx, stop) {
    const l = s.line;
    const x = cx - 340;
    box(c, x, 100, 680, 490, YELLOW);
    box(c, x, 100, 680, 62, INK);
    for (const px of [-300, 292]) box(c, cx + px, 160, 16, 430, INK);
    text(c, stop.name, cx, 330, { px: 116, max: 250, weight: 900, color: INK });
    box(c, x, 414, 680, 34, l.color);
    const ink = inkOn(l.color);
    if (stop.prev) text(c, stop.prev, cx - 124, 432, { px: 14, max: 92, weight: 800, color: ink, align: 'left' });
    if (stop.next) text(c, stop.next, cx + 124, 432, { px: 14, max: 92, weight: 800, color: ink, align: 'right' });
    text(c, l.name, cx, 432, { px: 14, max: 66, weight: 900, color: ink });
    box(c, x, 590, 680, 320, WHITE);
    box(c, x, 590, 680, 8, '#d4d4cd');
    const a = c.globalAlpha;
    c.globalAlpha = a * (1 - s.cam);
    box(c, x, 662, 680, 22, '#e9b900');
    c.globalAlpha = a;
  }

  function outside(c, s) {
    box(c, -90, 100, 570, 800, '#bfe3f5');
    c.beginPath();
    c.arc(300 - (s.pos * 0.004) % 60, 236, 40, 0, 7);
    c.fillStyle = WHITE;
    c.fill();
    city(c, s.pos * 0.06, 590, 1.25, '#a3d0e6', null);
    city(c, s.pos * 0.2, 590, 1, '#86bad4', '#a3d0e6');
    box(c, -90, 560, 570, 340, '#e8e8e2');
    box(c, -90, 556, 570, 10, INK);
    for (let k = Math.floor((s.pos - 640) / S); k <= Math.ceil((s.pos + 640) / S); k++) {
      const cx = 195 + k * S - s.pos;
      if (cx < -520 || cx > 910) continue;
      const smear = s.v * 0.0045;
      if (smear > 1.2) {
        for (const j of [-2, -1, 0, 1, 2]) {
          c.globalAlpha = j ? 0.26 : 0.7;
          station(c, s, cx + j * smear, s.stopAt(k));
        }
        c.globalAlpha = 1;
      } else station(c, s, cx, s.stopAt(k));
    }
  }

  function doors(c, s) {
    c.save();
    c.beginPath();
    c.rect(29, 150, 332, 552);
    c.clip();
    for (const side of [-1, 1]) {
      const x = (side < 0 ? 29 : 195) + side * s.door * 166;
      const wx = side < 0 ? x + 16 : x + 8;
      const leaf = new Path2D();
      leaf.rect(x, 150, 166, 552);
      leaf.roundRect(wx, 178, 142, 372, 16);
      c.fillStyle = side < 0 ? WHITE : '#ececE6';
      c.fill(leaf, 'evenodd');
      c.lineWidth = 7;
      c.strokeStyle = INK;
      c.beginPath();
      c.roundRect(wx, 178, 142, 372, 16);
      c.stroke();
      box(c, side < 0 ? x + 134 : x + 20, 590, 12, 56, INK, 6);
      box(c, side < 0 ? x + 162 : x, 150, 4, 552, INK);
    }
    c.restore();
  }

  function cabin(c, s) {
    const l = s.line;
    const deep = mix(l.color, INK, 0.22);
    box(c, -90, 100, 119, 640, l.color);
    box(c, 361, 100, 119, 640, deep);
    box(c, -90, -90, 570, 240, l.color);
    for (const x of [23, 361]) box(c, x, 144, 6, 562, INK);
    box(c, 23, 144, 344, 6, INK);
    box(c, 29, 44, 332, 74, INK, 8);
    bullet(c, l, 70, 81, 23, WHITE);
    text(c, s.led, 106, 82, { px: 28, max: 240, weight: 800, color: WHITE, align: 'left' });
    box(c, -90, 700, 570, 200, INK);
  }

  function ride(c, s) {
    c.save();
    const z = lerp(1, 1.36, s.cam);
    const jolt = s.v / Motion.CRUISE;
    c.translate(195 + s.settle, lerp(330, 306, s.cam) + Math.sin(s.t * 47) * jolt * 1.6);
    c.scale(z, z);
    c.translate(-195, -330);
    outside(c, s);
    if (s.door < 1) doors(c, s);
    if (s.cam < 1) cabin(c, s);
    c.restore();
    if (s.cam > 0) {
      couple(c, 195, lerp(1040, 668, s.cam), lerp(330, 204, s.cam), people[0], people[1], Math.sin(s.t * 1.1) * 0.8);
    }
  }

  return { key: 'day', platform, ride };
})();
