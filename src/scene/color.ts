type Rgb = [number, number, number];

const parse = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb;

/** 두 색을 섞는다. t가 0이면 a, 1이면 b다. */
export function mix(a: string, b: string, t: number): string {
  const [from, to, ratio] = [parse(a), parse(b), Math.min(1, Math.max(0, t))];
  return `#${from.map((v, i) => Math.round(v + (to[i]! - v) * ratio).toString(16).padStart(2, '0')).join('')}`;
}

function luminance(hex: string): number {
  const [r, g, b] = parse(hex).map((value) => {
    const v = value / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  }) as Rgb;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** 두 색의 명도 대비. 1(같은 색)부터 21(흰색과 검은색)까지다. */
export function contrast(a: string, b: string): number {
  const [bright, dark] = [luminance(a), luminance(b)].toSorted((x, y) => y - x) as [number, number];
  return (bright + 0.05) / (dark + 0.05);
}

/** 이 색 위에 쓸 글자색. 흰색과 먹색 중 더 잘 읽히는 쪽이다. */
export function inkOn(background: string): string {
  return contrast(background, '#ffffff') >= contrast(background, '#111111') ? '#ffffff' : '#111111';
}
