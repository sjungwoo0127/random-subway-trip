import { describe, expect, it } from 'vitest';
import { drawLine, drawStation } from './range';
import type { Line, Rng } from './types';

const SEOUL = true;
const OUTSIDE = false;

function line(id: string, name: string, stations: [string, boolean][]): Line {
  return {
    id,
    name,
    short: id,
    color: '#000000',
    wait: 3,
    stations: stations.map(([station, seoul]) => ({ name: station, seoul, lat: 37.5, lon: 127 })),
    paths: [{ stops: stations.map((_, i) => i), loop: false, minutes: stations.slice(1).map(() => 2) }],
  };
}

// 서울 밖의 역이 맨 앞과 가운데에 섞여 있다.
const line3 = line('3', '3호선', [
  ['원흥', OUTSIDE],
  ['구파발', SEOUL],
  ['지축', OUTSIDE],
  ['안국', SEOUL],
  ['옥수', SEOUL],
]);
const line2 = line('2', '2호선', [['성수', SEOUL], ['뚝섬', SEOUL]]);
const line9 = line('9', '9호선', [['노들', SEOUL]]);
// 모든 역이 서울에 있지만 1~9호선이 아니다.
const sillim = line('sillim', '신림선', [['샛강', SEOUL], ['관악산', SEOUL]]);
const gyeongchun = line('gyeongchun', '경춘선', [['상봉', SEOUL], ['춘천', OUTSIDE]]);

const LINES = [sillim, line2, line3, gyeongchun, line9];

const always = (value: number): Rng => () => value;
const SMALLEST = 0;
const LARGEST = 1 - Number.EPSILON / 2; // 1보다 작은 가장 큰 수

/** 0~1을 고르게 나눈 값을 하나씩 넣어, 무엇이 몇 번 나왔는지 센다. */
function tally<T>(times: number, draw: (rng: Rng) => T): Map<T, number> {
  const counts = new Map<T, number>();
  for (let i = 0; i < times; i++) {
    const result = draw(always((i + 0.5) / times));
    counts.set(result, (counts.get(result) ?? 0) + 1);
  }
  return counts;
}

describe('drawLine', () => {
  it('멀리: 모든 노선이 같은 횟수로 나온다', () => {
    const counts = tally(500, (rng) => drawLine(LINES, 'far', rng).name);

    expect(Object.fromEntries(counts)).toEqual({
      '2호선': 100,
      '3호선': 100,
      '9호선': 100,
      신림선: 100,
      경춘선: 100,
    });
  });

  it('가볍게: 1~9호선만 같은 횟수로 나오고, 신림선은 서울이어도 빠진다', () => {
    const counts = tally(300, (rng) => drawLine(LINES, 'near', rng).name);

    expect(Object.fromEntries(counts)).toEqual({ '2호선': 100, '3호선': 100, '9호선': 100 });
  });

  it('난수가 가장 작거나 커도 목록 안의 노선이 나온다', () => {
    expect(drawLine(LINES, 'far', always(SMALLEST))).toBe(sillim);
    expect(drawLine(LINES, 'far', always(LARGEST))).toBe(line9);
    expect(drawLine(LINES, 'near', always(SMALLEST))).toBe(line2);
    expect(drawLine(LINES, 'near', always(LARGEST))).toBe(line9);
  });

  it('뽑을 노선이 없으면 오류를 낸다', () => {
    expect(() => drawLine([], 'far', always(0.5))).toThrow('뽑을 노선이 없습니다');
    expect(() => drawLine([sillim, gyeongchun], 'near', always(0.5))).toThrow('뽑을 노선이 없습니다');
  });
});

describe('drawStation', () => {
  const nameOf = (index: number) => line3.stations[index]?.name;

  it('멀리: 노선의 모든 역이 같은 횟수로 나온다', () => {
    const counts = tally(500, (rng) => nameOf(drawStation(line3, 'far', rng)));

    expect(Object.fromEntries(counts)).toEqual({ 원흥: 100, 구파발: 100, 지축: 100, 안국: 100, 옥수: 100 });
  });

  it('가볍게: 서울에 있는 역만 같은 횟수로 나온다', () => {
    const counts = tally(300, (rng) => nameOf(drawStation(line3, 'near', rng)));

    expect(Object.fromEntries(counts)).toEqual({ 구파발: 100, 안국: 100, 옥수: 100 });
  });

  it('난수가 가장 작거나 커도, 원래 목록 기준의 번호를 돌려준다', () => {
    expect(drawStation(line3, 'far', always(SMALLEST))).toBe(0); // 원흥
    expect(drawStation(line3, 'far', always(LARGEST))).toBe(4); // 옥수
    expect(drawStation(line3, 'near', always(SMALLEST))).toBe(1); // 구파발
    expect(drawStation(line3, 'near', always(LARGEST))).toBe(4); // 옥수
  });

  it('뽑을 역이 없으면 오류를 낸다', () => {
    const empty = line('4', '4호선', []);
    const outside = line('1', '1호선', [['인천', OUTSIDE], ['신창', OUTSIDE]]);

    expect(() => drawStation(empty, 'far', always(0.5))).toThrow('뽑을 역이 없습니다');
    expect(() => drawStation(outside, 'near', always(0.5))).toThrow('뽑을 역이 없습니다');
  });
});
