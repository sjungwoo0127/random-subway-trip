import { describe, expect, it } from 'vitest';
import { drawStop, rangeDeck, stopsDeck } from './draw';
import { drawLine, drawStation } from './range';
import type { Line, Rng, Stop } from './types';

/** 역 이름과 위도. 위도 0.009도는 약 1km다. */
function line(name: string, stations: [string, number][]): Line {
  return {
    id: name.replace('호선', ''),
    name,
    short: name,
    color: '#000000',
    wait: 3,
    stations: stations.map(([station, lat]) => ({ name: station, seoul: lat < 37.6, lat, lon: 127 })),
    paths: [{ stops: stations.map((_, i) => i), loop: false, minutes: stations.slice(1).map(() => 2) }],
  };
}

const line2 = line('2호선', [['시청', 37.5], ['강남', 37.51], ['잠실', 37.52]]);
const line5 = line('5호선', [['양평', 37.53], ['광화문', 37.54]]);
const shinbundang = line('신분당선', [['강남', 37.512], ['판교', 37.55]]);
const gyeongui = line('경의중앙선', [['양평', 38]]);

const stopsOf = (...lines: Line[]): Stop[] => lines.flatMap((l) => l.stations.map((_, station) => ({ line: l, station })));
const ALL = stopsOf(line2, line5, shinbundang, gyeongui);

const nameOf = ({ line: l, station }: Stop) => l.stations[station]!.name;
const fullNameOf = (stop: Stop) => `${stop.line.name} ${nameOf(stop)}`;

const SMALLEST = 0;
const LARGEST = 1 - Number.EPSILON / 2; // 1보다 작은 가장 큰 수

/** 정해 둔 난수를 차례로 돌려준다. 첫 값은 역, 둘째 값은 노선을 정한다. */
function sequence(...values: number[]): Rng {
  let i = 0;
  return () => values[i++ % values.length]!;
}

/** 두 난수를 0~1에서 고르게 바꿔 가며, 무엇이 몇 번 나왔는지 센다. */
function tally(stops: Stop[], labelOf: (stop: Stop) => string, each = 60): Record<string, number> {
  const counts: Record<string, number> = {};
  for (let i = 0; i < each; i++) {
    for (let j = 0; j < each; j++) {
      const label = labelOf(drawStop(stops, sequence((i + 0.5) / each, (j + 0.5) / each)));
      counts[label] = (counts[label] ?? 0) + 1;
    }
  }
  return counts;
}

describe('drawStop', () => {
  it('모든 역이 같은 횟수로 나오고, 환승역이라고 더 자주 나오지 않는다', () => {
    const counts = tally(stopsOf(line2, line5, shinbundang), nameOf);
    expect(counts).toEqual({ 시청: 600, 강남: 600, 잠실: 600, 양평: 600, 광화문: 600, 판교: 600 });
  });

  it('환승역이 나오면 그 역을 지나는 노선끼리 같은 횟수로 나온다', () => {
    const counts = tally(ALL, fullNameOf, 70);
    expect(counts['2호선 강남']).toBe(350);
    expect(counts['신분당선 강남']).toBe(350);
    expect(counts['2호선 시청']).toBe(700);
  });

  it('이름만 같고 멀리 떨어진 역은 서로 다른 역으로 센다', () => {
    const counts = tally(ALL, fullNameOf, 70);
    expect(counts['5호선 양평']).toBe(700);
    expect(counts['경의중앙선 양평']).toBe(700);
  });

  it('받은 목록에 없는 역이나 노선은 나오지 않는다', () => {
    const near = ALL.filter((stop) => fullNameOf(stop) !== '신분당선 강남' && nameOf(stop) !== '잠실');
    const counts = tally(near, fullNameOf, 60);

    expect(Object.keys(counts).toSorted()).toEqual(near.map(fullNameOf).toSorted());
    expect(new Set(Object.values(counts))).toEqual(new Set([600]));
  });

  it('난수가 가장 작거나 커도 목록 안의 역이 나온다', () => {
    expect(fullNameOf(drawStop(ALL, () => SMALLEST))).toBe('2호선 시청');
    expect(fullNameOf(drawStop(ALL, () => LARGEST))).toBe('경의중앙선 양평');
    expect(fullNameOf(drawStop(ALL, sequence(1.5 / 7, SMALLEST)))).toBe('2호선 강남');
    expect(fullNameOf(drawStop(ALL, sequence(1.5 / 7, LARGEST)))).toBe('신분당선 강남');
  });

  it('갈 수 있는 역이 하나뿐이면 그 역이 나온다', () => {
    const only = [{ line: line2, station: 2 }];
    for (const value of [SMALLEST, 0.5, LARGEST]) expect(drawStop(only, () => value)).toBe(only[0]);
  });

  it('뽑을 역이 없으면 오류를 낸다', () => {
    expect(() => drawStop([], () => 0.5)).toThrow('뽑을 역이 없습니다');
  });
});

describe('rangeDeck', () => {
  const lines = [line2, line5, shinbundang, gyeongui];

  it('가볍게와 멀리는 노선을 먼저, 그 노선의 역을 다음에 뽑는다', () => {
    for (const range of ['near', 'far'] as const) {
      for (const [first, second] of [[0, 0], [0.4, 0.9], [0.99, 0.5]] as const) {
        const drawn = drawLine(lines, range, () => first);
        const station = drawStation(drawn, range, () => second);
        expect(rangeDeck(lines, range).draw(sequence(first, second))).toEqual({ line: drawn, station });
      }
    }
  });

  it('뽑힐 수 있는 노선을 알려준다', () => {
    expect(rangeDeck(lines, 'near').lines).toEqual([line2, line5]);
    expect(rangeDeck(lines, 'far').lines).toEqual(lines);
  });
});

describe('stopsDeck', () => {
  it('받은 역 가운데서 뽑고, 그 역들의 노선을 겹치지 않게 알려준다', () => {
    const deck = stopsDeck(ALL);
    expect(deck.lines).toEqual([line2, line5, shinbundang, gyeongui]);
    expect(deck.draw(() => 0.42)).toBe(drawStop(ALL, () => 0.42));
    expect(stopsDeck(ALL.slice(0, 3)).lines).toEqual([line2]);
  });
});
