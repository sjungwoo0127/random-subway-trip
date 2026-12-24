// 두 시안이 함께 쓰는 캔버스 그리기 도구
window.Draw = (() => {
  const FONT = '"Apple SD Gothic Neo", Pretendard, "Noto Sans KR", sans-serif';
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, t) => {
    const [p, q] = [rgb(a), rgb(b)];
    return '#' + p.map((v, i) => Math.round(lerp(v, q[i], clamp(t))).toString(16).padStart(2, '0')).join('');
  };
  const luminance = (h) => {
    const [r, g, b] = rgb(h).map((v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  // 흰색과 먹색 중 대비가 큰 쪽
  const inkOn = (h) => (1.05 / (luminance(h) + 0.05) >= (luminance(h) + 0.05) / 0.056 ? '#ffffff' : '#111111');

  const box = (c, x, y, w, h, fill, r = 0) => {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fillStyle = fill;
    c.fill();
  };
  const fade = (c, x0, y0, x1, y1, ...stops) => {
    const g = c.createLinearGradient(x0, y0, x1, y1);
    stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s));
    return g;
  };
  const glow = (c, x, y, r, color, squash = 1) => {
    c.save();
    c.translate(x, y);
    c.scale(1, squash);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, r);
    g.addColorStop(0, `rgba(${color},.55)`);
    g.addColorStop(0.45, `rgba(${color},.16)`);
    g.addColorStop(1, `rgba(${color},0)`);
    c.fillStyle = g;
    c.fillRect(-r, -r, 2 * r, 2 * r);
    c.restore();
  };
  const text = (c, str, x, y, { px, max = Infinity, weight = 800, color = '#111', align = 'center' }) => {
    c.font = `${weight} ${px}px ${FONT}`;
    const w = c.measureText(str).width;
    if (w > max) c.font = `${weight} ${(px * max) / w}px ${FONT}`;
    c.fillStyle = color;
    c.textAlign = align;
    c.textBaseline = 'middle';
    c.fillText(str, x, y);
  };
  const line = (c, pts, color, width, cap = 'round') => {
    c.beginPath();
    pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.strokeStyle = color;
    c.lineWidth = width;
    c.lineCap = cap;
    c.lineJoin = 'round';
    c.stroke();
  };

  // 뒷모습 한 사람. x는 몸 중심, foot은 발끝 높이, h는 키.
  const person = (c, x, foot, h, t, { bob = false, inner = 1, sway = 0 } = {}) => {
    const u = (v) => v * h;
    c.save();
    c.translate(x + sway, foot - h);
    for (const s of [-1, 1]) {
      box(c, u(0.05) * s - u(0.036), u(0.6), u(0.072), u(0.37), t.leg, u(0.015));
      box(c, u(0.052) * s - u(0.044), u(0.95), u(0.088), u(0.045), t.shoe, [u(0.02), u(0.02), u(0.008), u(0.008)]);
    }
    line(c, [[-u(0.115) * inner, u(0.24)], [-u(0.158) * inner, u(0.4)], [-u(0.15) * inner, u(0.53)]], t.shade, u(0.066));
    const coat = new Path2D();
    coat.moveTo(-u(0.045), u(0.155));
    coat.bezierCurveTo(-u(0.1), u(0.165), -u(0.142), u(0.19), -u(0.142), u(0.26));
    coat.lineTo(-u(0.15), u(0.655));
    coat.quadraticCurveTo(0, u(0.69), u(0.15), u(0.655));
    coat.lineTo(u(0.142), u(0.26));
    coat.bezierCurveTo(u(0.142), u(0.19), u(0.1), u(0.165), u(0.045), u(0.155));
    c.fillStyle = t.coat;
    c.fill(coat);
    c.save();
    c.clip(coat);
    c.fillStyle = t.shade;
    c.beginPath();
    c.moveTo(u(0.05), 0);
    c.quadraticCurveTo(u(0.02), u(0.4), u(0.07), u(0.75));
    c.lineTo(u(0.3), u(0.75));
    c.lineTo(u(0.3), 0);
    c.fill();
    line(c, [[0, u(0.46)], [0, u(0.7)]], t.shade, u(0.008));
    c.restore();
    line(c, [[u(0.118) * inner, u(0.24)], [u(0.165) * inner, u(0.39)], [u(0.19) * inner, u(0.525)]], t.coat, u(0.066));
    c.fillStyle = t.skin;
    c.beginPath();
    c.arc(u(0.193) * inner, u(0.556), u(0.026), 0, 7);
    c.fill();
    box(c, -u(0.03), u(0.11), u(0.06), u(0.07), t.skin);
    c.fillStyle = t.hair;
    c.beginPath();
    if (bob) {
      c.moveTo(-u(0.074), u(0.15));
      c.bezierCurveTo(-u(0.098), u(0.03), -u(0.05), 0, 0, 0);
      c.bezierCurveTo(u(0.05), 0, u(0.098), u(0.03), u(0.074), u(0.15));
      c.quadraticCurveTo(0, u(0.168), -u(0.074), u(0.15));
    } else {
      c.ellipse(0, u(0.066), u(0.062), u(0.068), 0, 0, 7);
    }
    c.fill();
    box(c, -u(0.068), u(0.142), u(0.136), u(0.044), t.scarf, u(0.022));
    box(c, u(0.018), u(0.165), u(0.042), u(0.15), t.scarf, u(0.01));
    c.restore();
  };

  // 손을 맞잡은 두 사람. 안쪽 팔이 서로를 향한다.
  const couple = (c, x, foot, h, one, two, sway = 0) => {
    person(c, x - h * 0.2, foot, h, one, { inner: 1, sway });
    person(c, x + h * 0.18, foot + h * 0.012, h * 0.93, two, { bob: true, inner: -1, sway: -sway });
  };

  return { lerp, clamp, mix, inkOn, box, fade, glow, text, line, couple };
})();
