import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { frameAt, secondsOf, type SheetName, sheets } from './sprites';

const sheet = { width: 8, height: 8, source: '', tags: { still: [0, 0], run: [1, 3] }, frames: [[0, 0, 100], [8, 0, 100], [16, 0, 200], [24, 0, 100]] };

describe('frameAt', () => {
  it('장마다 정해진 시간만큼 보여주고 처음으로 돌아간다', () => {
    const at = (seconds: number) => frameAt(sheet, 'run', seconds);
    expect([0, 0.09, 0.11, 0.29, 0.31, 0.39, 0.41, 0.55].map(at)).toEqual([1, 1, 2, 2, 3, 3, 1, 2]);
  });

  it('한 번만 보여줄 때는 마지막 장에서 멈춘다', () => {
    expect(frameAt(sheet, 'run', 0.25, true)).toBe(2);
    expect(frameAt(sheet, 'run', 9, true)).toBe(3);
  });

  it('아직 시작하지 않은 동작은 첫 장이다', () => {
    expect(frameAt(sheet, 'run', -1)).toBe(1);
    expect(frameAt(sheet, 'run', -1, true)).toBe(1);
  });

  it('없는 동작을 부르면 이름을 알려준다', () => {
    expect(() => frameAt(sheet, 'fly', 0)).toThrow('없는 동작입니다: fly');
  });
});

describe('secondsOf', () => {
  it('동작 한 번에 걸리는 시간을 초로 준다', () => {
    expect(secondsOf(sheet, 'run')).toBeCloseTo(0.4, 9);
    expect(secondsOf(sheet, 'still')).toBeCloseTo(0.1, 9);
  });
});

describe('내보낸 그림', () => {
  const names = readdirSync('art').filter((file) => file.endsWith('.aseprite')).map((file) => file.replace('.aseprite', ''));

  it('원본을 고친 뒤 `npm run art`를 빠뜨리지 않았다', () => {
    expect(Object.keys(sheets).toSorted()).toEqual(names.toSorted());
    for (const name of names) {
      const hash = createHash('sha256').update(readFileSync(`art/${name}.aseprite`)).digest('hex');
      expect(sheets[name as SheetName].source, name).toBe(hash);
    }
  });

  it.each(names)('%s: 모든 장이 그림 안에 있다', (name) => {
    const { width, height, frames, tags } = sheets[name as SheetName];
    const png = readFileSync(`src/art/${name}.png`);
    const [right, bottom] = [png.readUInt32BE(16), png.readUInt32BE(20)];

    for (const [x, y, ms] of frames) {
      expect(x! + width).toBeLessThanOrEqual(right);
      expect(y! + height).toBeLessThanOrEqual(bottom);
      expect(ms).toBeGreaterThan(0);
    }
    for (const [from, to] of Object.values(tags) as number[][]) {
      expect(from).toBeLessThanOrEqual(to!);
      expect(to).toBeLessThan(frames.length);
    }
  });
});
