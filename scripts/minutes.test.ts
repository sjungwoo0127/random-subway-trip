import { describe, expect, it } from 'vitest';
import { estimateMinutes, timeSegments, type Trip } from './minutes';

const straight = { loop: false, stops: ['가', '나', '다', '라'] };
const forked = { loop: false, stops: ['가', '나', '마'] };
const circle = { loop: true, stops: ['가', '나', '다', '라'] };

/** 모든 이웃 역이 1km씩 떨어져 있다. */
const even = () => 1;
const EACH = estimateMinutes(1);

const time = (paths: { loop: boolean; stops: string[] }[], trips: Trip[], gap: (a: string, b: string) => number = even) =>
  timeSegments({ paths, trips }, gap);

describe('estimateMinutes', () => {
  it('멀수록 오래 걸리지만, 길게 달리는 구간은 1km당 시간이 짧다', () => {
    expect(estimateMinutes(1)).toBeCloseTo(2, 1);
    expect(estimateMinutes(10)).toBeGreaterThan(estimateMinutes(5));
    expect(estimateMinutes(10)).toBeLessThan(2 * estimateMinutes(5));
  });

  it('공식 표정속도(정차시간 포함)와 비슷하다: 평균 1.1km 간격인 2호선은 시속 32.5km', () => {
    const kmh = (1.13 / estimateMinutes(1.1)) * 60;
    expect(kmh).toBeGreaterThan(30);
    expect(kmh).toBeLessThan(35);
  });
});

describe('timeSegments', () => {
  it('소요시간을 모르면 거리로 어림한다', () => {
    expect(time([straight], [])).toEqual({ minutes: [[EACH, EACH, EACH]], problems: [] });
  });

  it('소요시간을 알면 합이 같도록, 먼 구간에 더 많이 나눈다', () => {
    const { minutes, problems } = time([straight], [{ from: '가', to: '라', minutes: 9 }], (a) => (a === '나' ? 3 : 1));
    const [first, middle, last] = minutes[0]!;

    expect(problems).toEqual([]);
    expect(first! + middle! + last!).toBeCloseTo(9, 9);
    expect(middle).toBeGreaterThan(first!);
    expect(last).toBe(first);
  });

  it('순환선은 처음 역으로 돌아오는 구간까지 센다', () => {
    const { minutes, problems } = time([circle], [{ from: '가', to: '가', minutes: 10 }]);

    expect(problems).toEqual([]);
    expect(minutes).toEqual([[2.5, 2.5, 2.5, 2.5]]);
  });

  it('갈라진 노선에서 겹치는 구간은 먼저 정한 시간을 그대로 쓰고, 나머지만 나눈다', () => {
    const { minutes, problems } = time([straight, forked], [
      { from: '가', to: '라', minutes: 6.6 },
      { from: '가', to: '마', minutes: 4.6 },
    ]);

    expect(problems).toEqual([]);
    expect(minutes[0]![0]).toBeCloseTo(2.2, 9);
    expect(minutes[1]![0]).toBe(minutes[0]![0]);
    expect(minutes[1]![1]).toBeCloseTo(2.4, 9);
  });

  it('경로에 없는 구간이나 거꾸로 적은 구간이면 알린다', () => {
    const problem = (from: string, to: string) => time([straight], [{ from, to, minutes: 6 }]).problems;

    expect(problem('가', '하')).toEqual([' 가~하: 소요시간을 적은 구간이 경로에 없습니다']);
    expect(problem('다', '나')).toEqual([' 다~나: 소요시간을 적은 구간이 경로에 없습니다']);
  });

  it('거리에 비해 너무 짧거나 긴 소요시간이면 알린다', () => {
    const problem = (minutes: number) => time([straight], [{ from: '가', to: '라', minutes }]).problems;

    expect(problem(60)).toEqual([' 가~라: 소요시간이 거리로 어림한 값의 10.1배입니다']);
    expect(problem(1)).toEqual([' 가~라: 소요시간이 거리로 어림한 값의 0.2배입니다']);
    expect(problem(6)).toEqual([]);
  });

  it('이미 시간이 다 정해진 구간을 또 적으면 알린다', () => {
    const { problems } = time([straight], [
      { from: '가', to: '라', minutes: 6 },
      { from: '가', to: '나', minutes: 2 },
    ]);
    expect(problems).toEqual([' 가~나: 소요시간이 이미 정해진 구간입니다']);
  });
});
