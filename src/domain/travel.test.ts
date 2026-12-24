import { describe, expect, it } from 'vitest';
import data from '../data/lines.json';
import type { Place } from './place';
import { isSameStation, reachable, travelTimes } from './travel';
import type { Line } from './types';

/** 기준점에서 북쪽과 동쪽으로 몇 km 떨어진 곳 */
const at = (north: number, east = 0): Place => ({ lat: 37.5 + north / 111.195, lon: 127 + east / 88.215 });

interface Sketch {
  wait?: number;
  loop?: boolean;
  minutes: number[];
}

function line(name: string, stations: [string, Place][], { wait = 3, loop = false, minutes }: Sketch): Line {
  return {
    id: name,
    name,
    short: name,
    color: '#000000',
    wait,
    stations: stations.map(([station, place]) => ({ name: station, seoul: true, ...place })),
    paths: [{ stops: stations.map((_, i) => i), loop, minutes }],
  };
}

const HERE = at(0);
const WALK = 19.5; // 직선 1km를 걷는 시간(분). 시속 4km로, 길은 직선보다 1.3배 멀다.

/** 역 이름마다 걸리는 시간 */
function times(lines: Line[], from = HERE): Record<string, number> {
  return Object.fromEntries(
    travelTimes(lines, from).map(({ line: { name }, station, minutes }, _, all) => {
      const { name: stop } = lines.find((l) => l.name === name)!.stations[station]!;
      const shared = all.filter((other) => other.line.stations[other.station]!.name === stop).length > 1;
      return [shared ? `${name} ${stop}` : stop, Math.round(minutes * 10) / 10];
    }),
  );
}
const namesOf = (stops: ReturnType<typeof reachable>) => stops.map((stop) => stop.line.stations[stop.station]!.name);

// 1km 앞에 '가'가 있고, 북쪽으로 이어진다.
const north = line('북', [['가', at(1)], ['나', at(3)], ['다', at(5)]], { minutes: [4, 5] });

describe('travelTimes', () => {
  it('역까지 걷고, 열차를 기다렸다가, 타고 가는 시간을 더한다', () => {
    expect(times([north])).toEqual({ 가: WALK + 3, 나: WALK + 3 + 4, 다: WALK + 3 + 4 + 5 });
  });

  it('더 먼 역까지 걸어가서 타는 편이 빠르면 그렇게 한다', () => {
    // '가'에서 타면 '다'까지 한 시간이 걸리지만, 반대쪽 노선은 금방 간다.
    const slow = line('느린', [['가', at(0.4)], ['다', at(9)]], { minutes: [60] });
    const fast = line('빠른', [['바', at(-1)], ['사', at(-9)]], { wait: 1, minutes: [8] });

    expect(times([slow, fast])).toEqual({ 가: 10.8, 다: 70.8, 바: 20.5, 사: 28.5 });
  });

  it('순환선은 가까운 쪽으로 돈다', () => {
    const ring = line('순환', [['가', at(1)], ['나', at(20)], ['다', at(40)], ['라', at(21)]], { loop: true, minutes: [10, 10, 10, 2] });
    const { 가, 나, 다, 라 } = times([ring]);

    expect([나! - 가!, 라! - 가!, 다! - 가!]).toEqual([10, 2, 12]);
  });

  it('갈아탈 때는 걷는 시간과 다음 열차를 기다리는 시간을 더한다', () => {
    const cross = line('동', [['나', at(3, 0.216)], ['마', at(3, 9)]], { wait: 6, minutes: [7] });
    const found = times([north, cross]);

    // 216m를 초속 1.2m로 걷고(3분), 계단과 개찰구에 1.5분을 쓴다.
    expect(found['동 나']).toBe(found['북 나']! + 3 + 1.5 + 6);
    expect(found['마']).toBe(found['동 나']! + 7);
  });

  it('이름이 같아도 멀리 떨어진 역으로는 갈아타지 않는다', () => {
    const elsewhere = line('먼', [['나', at(53)], ['마', at(60)]], { minutes: [7] });
    expect(times([north, elsewhere])['마']).toBeGreaterThan(53 * WALK);
  });

  it('이름이 달라도 바로 붙어 있으면 갈아탄다', () => {
    const next = line('옆', [['이수', at(3, 0.2)], ['마', at(3, 9)]], { minutes: [7] });
    expect(times([north, next])['마']).toBeLessThan(60);
  });

  it('제한 시간을 주면 그 안에 닿는 역만, 같은 시간으로 준다', () => {
    const all = travelTimes([north], HERE);
    expect(travelTimes([north], HERE, all[1]!.minutes)).toEqual(all.slice(0, 2));
  });

  it('이름이 다르고 300m보다 멀면 갈아타지 않는다', () => {
    const next = line('옆', [['이수', at(3, 0.4)], ['마', at(3, 9)]], { minutes: [7] });
    expect(times([north, next])['마']).toBeGreaterThan(60);
  });
});

describe('reachable', () => {
  it('시간 안에 갈 수 있는 역만 모두 준다', () => {
    expect(namesOf(reachable([north], HERE, WALK + 3 + 4.1))).toEqual(['가', '나']);
    expect(namesOf(reachable([north], HERE, 60))).toEqual(['가', '나', '다']);
    expect(reachable([north], HERE, 10)).toEqual([]);
  });

  it('이미 와 있는 역은 어느 노선으로든 빼고, 옆 역부터 준다', () => {
    const big = line('큰', [['가', at(1.45)], ['마', at(1.45, 5)]], { minutes: [7] });
    expect(namesOf(reachable([north, big], at(1.1), 60))).toEqual(['나', '다', '마']);
  });
});

describe('isSameStation', () => {
  it('이름이 같고 1km 안에 있을 때만 같은 역이다', () => {
    const named = (name: string, km: number) => ({ name, seoul: true, ...at(km) });
    const here = named('양평', 0);
    expect(isSameStation(here, named('양평', 0.9))).toBe(true);
    expect(isSameStation(here, named('양평', 53))).toBe(false);
    expect(isSameStation(here, named('이수', 0.1))).toBe(false);
  });
});

describe('실제 노선', () => {
  const lines: Line[] = data;
  const station = (name: string, on: string) => lines.find((l) => l.name === on)!.stations.find((s) => s.name === name)!;
  const minutes = (from: Place, to: string) =>
    Math.min(...travelTimes(lines, from).filter((stop) => stop.line.stations[stop.station]!.name === to).map((stop) => stop.minutes));

  it('어느 역에서 출발해도 30분 안에 갈 수 있는 다른 역이 있다', () => {
    const stuck = lines.flatMap((l) => l.stations.filter((from) => reachable(lines, from, 30).length === 0).map((s) => `${l.name} ${s.name}`));
    expect(stuck).toEqual([]);
  }, 30_000);

  it('시간을 늘리면 갈 수 있는 역이 늘고, 줄어드는 역은 없다', () => {
    const cityHall = { lat: 37.5663, lon: 126.9779 };
    const found = [30, 60, 90, 120].map((limit) => new Set(namesOf(reachable(lines, cityHall, limit))));

    for (const [i, now] of found.slice(1).entries()) {
      expect(now.size).toBeGreaterThan(found[i]!.size);
      expect(found[i]!.isSubsetOf(now)).toBe(true);
    }
    expect(found[0]).toContain('홍대입구');
    expect(found[0]).not.toContain('수원');
    expect(found[1]).toContain('강남');
    expect(found[1]).not.toContain('춘천');
  });

  it('5호선 양평과 경의중앙선 양평을 이어진 역으로 보지 않는다', () => {
    expect(isSameStation(station('양평', '5호선'), station('양평', '경의중앙선'))).toBe(false);
    expect(isSameStation(station('서울역', '1호선'), station('서울역', '공항철도'))).toBe(true);
    // 5호선 양평에서 경의중앙선을 타고 가는 용문은 한 시간 안에 닿을 수 없다.
    expect(minutes(station('양평', '5호선'), '용문')).toBeGreaterThan(90);
  });

  it('4호선 총신대입구와 7호선 이수는 갈아탈 수 있다', () => {
    expect(minutes(station('동작', '4호선'), '남성')).toBeLessThan(20);
  });
});
