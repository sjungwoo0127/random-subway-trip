// 시안 A. 막차: 차가운 터널, 따뜻한 객실, 불 켜진 역명판
window.SkinNight = (() => {
  const { lerp, clamp, mix, inkOn, box, fade, glow, text, line, couple } = Draw;
  const S = Motion.SPACING;
  const CREAM = '#f7f4e8';

  const people = (scarf) => [
    { coat: '#39424a', shade: '#232a30', hair: '#14110f', skin: '#c99b7c', leg: '#171b1f', shoe: '#0c0e10', scarf },
    { coat: '#a9825a', shade: '#7c5c3d', hair: '#2a1a12', skin: '#d6a788', leg: '#22262a', shoe: '#0f1113', scarf: '#ece3d0' },
  ];

  function bullet(c, l, x, y, r) {
    c.beginPath();
    c.arc(x, y, r, 0, 7);
    c.fillStyle = l.color;
    c.fill();
    text(c, l.short, x, y + r * 0.06, { px: r * 1.15, color: inkOn(l.color) });
  }

  function board(c, s) {
    for (const x of [74, 316]) box(c, x - 2, 0, 4, 96, '#3a4442');
    box(c, 26, 92, 338, 152, '#05080a', 12);
    box(c, 30, 96, 330, 144, fade(c, 0, 96, 0, 240, '#171d1f', '#0c1011'), 9);
    c.save();
    c.translate(0, 168);
    c.scale(1, Math.max(0.04, Math.abs(Math.cos(Math.PI * s.flip))));
    c.translate(0, -168);
    const l = s.shown;
    if (l) {
      bullet(c, l, 92, 168, 40);
      text(c, l.name, 150, 170, { px: 58, max: 194, color: CREAM, align: 'left' });
    } else {
      text(c, '몇 호선?', 195, 170, { px: 58, color: '#8f9b95' });
    }
    c.restore();
    box(c, 30, 167, 330, 2, '#05080a');
    for (const x of [30, 352]) box(c, x, 160, 8, 16, '#2b3335', 2);
  }

  function train(c, s) {
    const ox = lerp(1720, 0, s.train);
    const l = s.line;
    if (s.train > 0 && s.train < 0.9) glow(c, -770 + ox, 400, 420, '255,240,205', 0.7);
    for (const k of [-1, 0, 1]) {
      const x = -115 + k * 626 + ox;
      if (x > 420 || x < -660) continue;
      box(c, x + 6, 486, 608, 18, '#07090a');
      box(c, x, 232, 620, 258, fade(c, 0, 232, 0, 490, '#5d6462', '#c3c7c0', '#a7aca5', '#6c726e'), k < 0 ? [70, 10, 6, 24] : 10);
      box(c, x, 408, 620, 34, l.color);
      box(c, x, 442, 620, 4, mix(l.color, '#000000', 0.45));
      box(c, x + 20, 240, 580, 5, mix(l.color, '#ffffff', 0.2), 2);
      for (const wx of [168, 368]) {
        box(c, x + wx - 3, 279, 90, 104, '#3c4240', 13);
        box(c, x + wx, 282, 84, 98, fade(c, 0, 282, 0, 380, '#fff1cd', '#f3c27c'), 10);
        c.save();
        c.beginPath();
        c.roundRect(x + wx, 282, 84, 98, 10);
        c.clip();
        c.fillStyle = 'rgba(70,42,20,.5)';
        for (const [hx, r] of [[22, 11], [58, 12]]) {
          c.beginPath();
          c.arc(x + wx + hx, 350, r, 0, 7);
          c.fill();
          box(c, x + wx + hx - r * 1.7, 364, r * 3.4, 30, 'rgba(70,42,20,.5)', 10);
        }
        c.restore();
      }
      for (const dx of [110, 310, 510]) {
        const d = x + dx;
        box(c, d - 50, 256, 100, 234, '#2c3130', 6);
        box(c, d - 46, 260, 92, 228, fade(c, 0, 260, 0, 488, '#fff6dc', '#ffdb9c', '#d79a55'));
        line(c, [[d + 18, 262], [d + 18, 486]], '#b78b52', 3);
        c.save();
        c.beginPath();
        c.rect(d - 46, 260, 92, 228);
        c.clip();
        for (const side of [-1, 1]) {
          const lx = (side < 0 ? d - 46 : d) + side * s.trainDoor * 42;
          box(c, lx, 260, 46, 228, fade(c, lx, 0, lx + 46, 0, '#9da39d', '#c9cdc6', '#969c96'));
          box(c, lx + 8, 280, 30, 96, fade(c, 0, 280, 0, 376, '#fdeec9', '#eeb970'), 8);
          box(c, lx, 408, 46, 34, l.color);
          box(c, side < 0 ? lx + 44 : lx, 260, 2, 228, '#3a403d');
        }
        c.restore();
      }
    }
  }

  function platform(c, s) {
    box(c, 0, 0, 390, 844, fade(c, 0, 0, 0, 560, '#18211f', '#0d1413', '#070b0b'));
    box(c, 0, 196, 390, 290, fade(c, 0, 196, 0, 486, '#22302d', '#131c1b', '#0a100f'));
    for (let x = -20; x < 400; x += 82) {
      box(c, x, 196, 9, 290, 'rgba(0,0,0,.28)');
      box(c, x + 9, 196, 2, 290, 'rgba(210,235,225,.06)');
    }
    for (const y of [262, 274, 292]) box(c, 0, y, 390, 3, 'rgba(0,0,0,.4)');
    box(c, 0, 0, 390, 40, '#0c1211');
    box(c, -10, 36, 410, 7, '#eef5e6', 3);
    box(c, 0, 43, 390, 250, fade(c, 0, 43, 0, 293, 'rgba(216,238,224,.26)', 'rgba(216,238,224,0)'));
    if (s.train > 0) glow(c, 430, 390, 460 * Math.min(1, s.train * 3) * (1 - s.train), '255,240,205');
    box(c, 0, 484, 390, 32, '#040606');
    for (const y of [491, 503]) box(c, 0, y, 390, 3, '#46534f');
    if (s.train > 0 && s.line) train(c, s);
    box(c, 0, 512, 390, 332, fade(c, 0, 512, 0, 844, '#525a55', '#2b302e', '#141817'));
    box(c, 0, 512, 390, 7, '#a7ada4');
    box(c, 0, 519, 390, 4, 'rgba(0,0,0,.35)');
    for (let i = -7; i < 8; i++) line(c, [[195 + i * 62, 556], [195 + i * 150, 844]], 'rgba(0,0,0,.2)', 1.5);
    for (const y of [590, 646, 730]) box(c, 0, y, 390, 1.5, 'rgba(0,0,0,.2)');
    box(c, 0, 534, 390, 20, '#c9982a');
    for (let x = 6; x < 390; x += 13) for (const y of [540, 548]) box(c, x, y - 2, 6, 4, '#f0c65a', 2);
    if (s.train > 0.3) {
      const a = clamp((s.train - 0.3) / 0.7);
      box(c, 0, 520, 390, 210, fade(c, 0, 520, 0, 730, `rgba(255,214,150,${0.26 * a})`, 'rgba(255,214,150,0)'));
      c.fillStyle = `rgba(255,232,184,${0.5 * s.trainDoor})`;
      c.beginPath();
      c.moveTo(152, 520); c.lineTo(238, 520); c.lineTo(300, 690); c.lineTo(90, 690);
      c.fill();
    }
    c.fillStyle = 'rgba(0,0,0,.35)';
    c.beginPath();
    c.ellipse(193, 648, 100, 9, 0, 0, 7);
    c.fill();
    const [one, two] = people(s.line && s.train > 0.5 ? s.line.color : '#8d3b32');
    couple(c, 195, 648, 236, one, two, Math.sin(s.t * 1.1) * 0.8);
    const px = lerp(107, 277, s.hand);
    const py = lerp(548, 557, s.hand) - Math.sin(Math.PI * s.hand) * 74;
    glow(c, px, py, 74, '190,224,255');
    c.save();
    c.translate(px, py);
    c.rotate(lerp(-0.25, 0.25, s.hand));
    box(c, -9, -16, 18, 32, '#0b0e10', 4);
    box(c, -7, -14, 14, 28, '#dff0ff', 3);
    c.restore();
    if (s.screen === 'line') board(c, s);
  }

  function sign(c, s, cx, stop, alpha) {
    const l = s.line;
    c.globalAlpha = alpha;
    box(c, cx - 156, 262, 312, 134, '#1b2120', 8);
    box(c, cx - 151, 267, 302, 124, CREAM, 4);
    text(c, stop.name, cx, 318, { px: 70, max: 250, color: '#14181a' });
    box(c, cx - 151, 361, 302, 30, l.color, [0, 0, 4, 4]);
    const ink = inkOn(l.color);
    if (stop.prev) text(c, stop.prev, cx - 122, 377, { px: 13, max: 92, weight: 700, color: ink, align: 'left' });
    if (stop.next) text(c, stop.next, cx + 122, 377, { px: 13, max: 92, weight: 700, color: ink, align: 'right' });
    text(c, l.name, cx, 377, { px: 13, max: 66, color: ink });
    c.globalAlpha = 1;
  }

  function outside(c, s) {
    const calm = 1 - clamp(s.v / 1500);
    box(c, -90, 100, 570, 800, fade(c, 0, 150, 0, 700, '#0e1817', '#070c0c'));
    const rib = 150;
    for (let x = -(((s.pos % rib) + rib) % rib) - rib; x < 480; x += rib) {
      box(c, x, 150, 14 + s.v * 0.02, 560, `rgba(150,190,180,${lerp(0.035, 0.09, calm)})`);
    }
    for (const y of [214, 226, 446]) box(c, -90, y, 570, 3, 'rgba(0,0,0,.45)');
    const gap = 450;
    for (let x = -((((s.pos + 225) % gap) + gap) % gap); x < 900; x += gap) {
      const w = 46 + s.v * 0.07;
      box(c, x - w / 2, 184, w, 5, 'rgba(226,244,232,.75)', 2);
      glow(c, x, 187, 60 + w / 2, '190,226,210', 0.35);
    }
    for (let k = Math.floor((s.pos - 640) / S); k <= Math.ceil((s.pos + 640) / S); k++) {
      const cx = 195 + k * S - s.pos;
      if (cx < -520 || cx > 910) continue;
      const lit = 0.18 + 0.82 * calm;
      const x = cx - 350;
      box(c, x, 100, 700, 474, fade(c, 0, 100, 0, 574, mix('#121b1a', '#8fa39a', lit), mix('#101817', '#5c7068', lit)));
      if (calm > 0.2) {
        c.save();
        c.globalAlpha = 0.16 * calm;
        for (let y = 122; y < 570; y += 28) box(c, x, y, 700, 1.5, '#0d1514');
        for (let i = 0; i < 700; i += 56) box(c, x + i, 100, 1.5, 474, '#0d1514');
        c.restore();
      }
      box(c, x, 168, 700, 8, mix('#2a3533', '#f8fcf0', lit));
      box(c, x, 176, 700, 120, fade(c, 0, 176, 0, 296, `rgba(240,250,232,${0.34 * lit})`, 'rgba(240,250,232,0)'));
      box(c, x, 574, 700, 330, fade(c, 0, 574, 0, 860, mix('#0c1111', '#aab0a5', lit), mix('#0a0e0e', '#5c625c', lit)));
      box(c, x, 574, 700, 5, mix('#0a0e0e', '#3b4541', lit));
      c.globalAlpha = 1 - s.cam;
      box(c, x, 668, 700, 18, mix('#2a2210', '#d6a633', lit));
      c.globalAlpha = 1;
      glow(c, cx, 330, 260, '255,250,228', 0.62);
      const stop = s.stopAt(k);
      const smear = s.v * 0.0045;
      if (smear > 1.2) for (const j of [-2, -1, 0, 1, 2]) sign(c, s, cx + j * smear, stop, j ? 0.24 : 0.6);
      else sign(c, s, cx, stop, 1);
    }
  }

  function doors(c, s) {
    c.save();
    c.beginPath();
    c.rect(35, 150, 320, 552);
    c.clip();
    for (const side of [-1, 1]) {
      const x = (side < 0 ? 35 : 195) + side * s.door * 160;
      const leaf = new Path2D();
      leaf.rect(x, 150, 160, 552);
      leaf.roundRect(side < 0 ? x + 16 : x + 10, 186, 134, 318, 18);
      c.fillStyle = fade(c, x, 0, x + 160, 0, '#5b5349', '#8d8272', '#a19684', '#6e6456');
      c.fill(leaf, 'evenodd');
      const wx = side < 0 ? x + 16 : x + 10;
      c.strokeStyle = '#2a2520';
      c.lineWidth = 5;
      c.beginPath();
      c.roundRect(wx, 186, 134, 318, 18);
      c.stroke();
      c.save();
      c.clip();
      c.fillStyle = 'rgba(255,240,214,.07)';
      c.beginPath();
      c.moveTo(wx + 20, 186); c.lineTo(wx + 78, 186); c.lineTo(wx + 6, 504); c.lineTo(wx - 52, 504);
      c.fill();
      c.restore();
      box(c, x, 542, 160, 26, s.line.color);
      box(c, x, 568, 160, 3, 'rgba(0,0,0,.35)');
      box(c, x, 150, 160, 552, fade(c, 0, 150, 0, 702, 'rgba(255,226,170,.16)', 'rgba(0,0,0,0)', 'rgba(0,0,0,.45)'));
      box(c, side < 0 ? x + 155 : x, 150, 5, 552, '#15120f');
    }
    c.restore();
  }

  function cabin(c, s) {
    for (const [x, a, b] of [[-90, '#2b2621', '#6a6054'], [355, '#6a6054', '#2b2621']]) {
      box(c, x, 100, 125, 640, fade(c, x, 0, x + 125, 0, a, b));
      box(c, x < 0 ? 29 : 355, 146, 6, 560, '#191613');
    }
    box(c, -90, -90, 570, 240, fade(c, 0, -40, 0, 150, '#f3dcae', '#a08d6e', '#584e42'));
    box(c, -90, 146, 570, 6, '#191613');
    box(c, 74, 52, 242, 46, '#080a0a', 6);
    text(c, s.led, 195, 76, { px: 22, max: 222, weight: 700, color: '#ffe2a6' });
    box(c, 60, 121, 270, 6, s.line.color, 3);
    for (let i = 0; i < 9; i++) {
      c.beginPath();
      c.arc(72 + i * 30.75, 124, 5, 0, 7);
      c.fillStyle = CREAM;
      c.fill();
    }
    box(c, -90, 700, 570, 200, fade(c, 0, 700, 0, 844, '#2d2822', '#12100e'));
    box(c, -90, 700, 570, 5, '#8c8069');
    box(c, 35, 705, 320, 160, fade(c, 0, 705, 0, 865, `rgba(240,250,232,${0.5 * s.door})`, 'rgba(240,250,232,0)'));
    for (const [x, ph] of [[34, 0], [356, 0.7]]) {
      c.save();
      c.translate(x, -14);
      c.rotate(Math.sin(s.t * 2.4 + ph) * 0.03 + s.lean);
      box(c, -6, 0, 12, 104, '#3a332c', 3);
      c.beginPath();
      c.arc(0, 128, 25, 0, 7);
      c.lineWidth = 9;
      c.strokeStyle = '#e9e0cb';
      c.stroke();
      c.beginPath();
      c.arc(0, 128, 29, 0.3, 2.6);
      c.lineWidth = 2;
      c.strokeStyle = 'rgba(80,60,30,.45)';
      c.stroke();
      c.restore();
    }
  }

  function ride(c, s) {
    c.save();
    const z = lerp(1, 1.42, s.cam);
    const jolt = s.v / Motion.CRUISE;
    c.translate(195 + s.settle, lerp(330, 316, s.cam) + Math.sin(s.t * 47) * jolt * 1.3);
    c.scale(z, z);
    c.translate(-195, -330);
    outside(c, s);
    if (s.door < 1) doors(c, s);
    if (s.cam < 1) cabin(c, s);
    c.restore();
    if (s.cam > 0) {
      const [one, two] = people(s.line.color);
      c.fillStyle = `rgba(0,0,0,${0.3 * s.cam})`;
      c.beginPath();
      c.ellipse(193, 664, 96, 8, 0, 0, 7);
      c.fill();
      couple(c, 195, lerp(1040, 664, s.cam), lerp(330, 222, s.cam), one, two, Math.sin(s.t * 1.1) * 0.8);
      box(c, 0, 640, 390, 204, fade(c, 0, 640, 0, 844, 'rgba(9,12,12,0)', `rgba(9,12,12,${0.72 * s.cam})`));
    }
    const burst = Math.sin(Math.PI * clamp(s.door)) * 0.34;
    if (burst > 0.01) box(c, 0, 0, 390, 844, `rgba(255,250,232,${burst})`);
  }

  return { key: 'night', platform, ride };
})();
