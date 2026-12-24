import { describe, expect, it } from 'vitest';
import lines from '../data/lines.json';
import { contrast, inkOn, mix } from './color';

describe('contrast', () => {
  it('흰색과 검은색은 21:1, 같은 색은 1:1이다', () => {
    expect(contrast('#ffffff', '#000000')).toBeCloseTo(21, 5);
    expect(contrast('#00A84D', '#00A84D')).toBe(1);
  });
});

describe('inkOn', () => {
  it.each(lines.map(({ name, color }) => [name, color]))('%s 색 위의 글자는 4:1 이상으로 읽힌다', (_, color) => {
    expect(contrast(color, inkOn(color))).toBeGreaterThanOrEqual(4);
  });

  it('어두운 색에는 흰 글자, 밝은 색에는 먹색 글자를 쓴다', () => {
    expect(inkOn('#0052A4')).toBe('#ffffff');
    expect(inkOn('#F5A200')).toBe('#111111');
  });
});

describe('mix', () => {
  it('두 색 사이를 잇고, 범위를 벗어나면 양 끝 색을 쓴다', () => {
    expect(mix('#000000', '#ffffff', 0.5)).toBe('#808080');
    expect(mix('#102030', '#ffffff', -1)).toBe('#102030');
    expect(mix('#102030', '#ffffff', 2)).toBe('#ffffff');
  });
});
