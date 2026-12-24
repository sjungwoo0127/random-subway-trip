import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { planRoute } from '../src/domain/route';
import type { Line } from '../src/domain/types';
import { build, loadInputs, OUTPUT } from './build-stations';
import { estimateMinutes } from './minutes';
import { type Excluded, normalizeName, type OfficialRow, type OrderedLine, reconcile } from './stations';

// 남북으로 1km씩 떨어진 네 역. 위도 0.009도는 약 1km다.
const row = (no: number, name: string, km: number, address = '서울특별시 중구'): OfficialRow => ({
  key: `A:${no}`,
  name,
  address,
  lat: 37.5 + km * 0.009,
  lon: 127,
});
const ROWS = [row(1, '가역', 0), row(2, '나(중앙)', 1), row(3, '다', 2, '경기도 고양시'), row(4, '라', 3)];
const ORDER: OrderedLine = {
  id: '1',
  name: '1호선',
  short: '1',
  color: '#0052A4',
  wait: 3,
  trips: [],
  stations: { 가: 'A:1', 나: 'A:2', 다: 'A:3', 라: 'A:4' },
  paths: [{ loop: false, stops: ['가', '나', '다', '라'] }],
};
const problemsOf = (order: Partial<OrderedLine>, rows = ROWS, excluded: Excluded[] = []) =>
  reconcile([{ ...ORDER, ...order }], rows, excluded).problems;

describe('normalizeName', () => {
  it.each([
    ['개봉역', '개봉'],
    ['신사', '신사'],
    ['광교(경기대)', '광교'],
    ['신창(순천향대)역', '신창'],
    ['서울역(경의선)', '서울역'],
    ['서울', '서울역'],
    ['4.19민주묘지', '4·19민주묘지'],
  ])('%s → %s', (official, expected) => {
    expect(normalizeName(official)).toBe(expected);
  });
});

describe('reconcile', () => {
  it('모두 맞으면 앱에서 쓸 노선을 만든다', () => {
    expect(reconcile([ORDER], ROWS, [])).toEqual({
      problems: [],
      lines: [
        {
          id: '1',
          name: '1호선',
          short: '1',
          color: '#0052A4',
          wait: 3,
          stations: [
            { name: '가', seoul: true, lat: 37.5, lon: 127 },
            { name: '나', seoul: true, lat: 37.509, lon: 127 },
            { name: '다', seoul: false, lat: 37.518, lon: 127 },
            { name: '라', seoul: true, lat: 37.527, lon: 127 },
          ],
          paths: [{ stops: [0, 1, 2, 3], loop: false, minutes: [2, 2, 2] }],
        },
      ],
    });
  });

  it('좌표는 약 10m, 시간은 0.1분까지만 남긴다', () => {
    const rows = [...ROWS.slice(0, 3), { ...ROWS[3]!, lat: 37.5270449, lon: 127.0000123 }];
    const [line] = reconcile([{ ...ORDER, trips: [{ from: '가', to: '라', minutes: 7 }] }], rows, []).lines;

    expect(line!.stations[3]).toMatchObject({ name: '라', lat: 37.527, lon: 127 });
    expect(line!.paths[0]!.minutes).toEqual([2.3, 2.3, 2.3]);
  });

  it('소요시간을 잘못 적으면 노선 이름과 함께 알린다', () => {
    expect(problemsOf({ trips: [{ from: '가', to: '하', minutes: 7 }] })).toEqual([
      '1호선 가~하: 소요시간을 적은 구간이 경로에 없습니다',
    ]);
  });

  it('대조 1: 가리키는 행이 없거나 이름이 다르면 알린다', () => {
    expect(problemsOf({ stations: { ...ORDER.stations, 라: 'A:9' } }, ROWS.slice(0, 3))).toEqual([
      '1호선 라: 공식 파일에 A:9 행이 없습니다',
    ]);
    expect(problemsOf({}, [...ROWS.slice(0, 3), row(4, '마', 3)])).toEqual([
      '1호선 라: A:4 행의 이름은 마입니다',
    ]);
  });

  it('대조 2: 쓰이지도 제외되지도 않은 행이 있으면 알린다', () => {
    const extra = [...ROWS, row(5, '새역', 4)];

    expect(problemsOf({}, extra)).toEqual(['A:5 새역: 순서표에도 제외 목록에도 없습니다']);
    expect(problemsOf({}, extra, [{ row: 'A:5', name: '새역', reason: '시험' }])).toEqual([]);
  });

  it('대조 2: 제외 목록이 낡았으면 알린다', () => {
    expect(problemsOf({}, ROWS, [{ row: 'A:8', name: '옛역', reason: '시험' }])).toEqual([
      '제외 목록의 A:8 옛역: 공식 파일에 없습니다',
    ]);
    expect(problemsOf({}, ROWS, [{ row: 'A:4', name: '라', reason: '시험' }])).toEqual([
      '제외 목록의 A:4 라: 순서표에서 쓰이고 있습니다',
    ]);
  });

  it('대조 3: 이웃한 역이 8km보다 멀면 알리고, 사유를 적은 구간은 넘어간다', () => {
    const far = [...ROWS.slice(0, 3), row(4, '라', 11)];

    expect(problemsOf({}, far)).toEqual(['1호선 다–라: 9.0km 떨어져 있습니다']);
    expect(problemsOf({ longGaps: [{ between: ['라', '다'], reason: '시험' }] }, far)).toEqual([]);
  });

  it('대조 3: 이웃한 두 역이 뒤바뀌면 가운데든 끝이든 알린다', () => {
    const swapped = (...stops: string[]) => problemsOf({ paths: [{ loop: false, stops }] });

    expect(swapped('가', '다', '나', '라')).toContain('1호선 다–나: 순서가 뒤바뀐 것 같습니다');
    expect(swapped('나', '가', '다', '라')).toContain('1호선 나–가: 순서가 뒤바뀐 것 같습니다');
    expect(swapped('가', '나', '라', '다')).toContain('1호선 라–다: 순서가 뒤바뀐 것 같습니다');
  });

  it('경로에 모르는 역이 있거나, 경로에 빠진 역이 있거나, 역이 하나뿐이면 알린다', () => {
    expect(problemsOf({ paths: [{ loop: false, stops: ['가', '나', '다', '라', '바'] }] })).toEqual([
      '1호선 바: 경로에 있지만 역 목록에 없습니다',
    ]);
    expect(problemsOf({ paths: [{ loop: false, stops: ['가', '나', '다'] }] })).toEqual([
      '1호선 라: 어느 경로에도 없습니다',
    ]);
    expect(problemsOf({ paths: [...ORDER.paths, { loop: false, stops: ['가'] }] })).toEqual([
      '1호선: 역이 하나뿐인 경로가 있습니다',
    ]);
  });
});

describe('실제 데이터', () => {
  const { lines, problems } = build(loadInputs());
  const find = (name: string): Line => lines.find((line) => line.name === name)!;
  const names = (line: Line) => line.stations.map((station) => station.name);

  it('공식 파일과 어긋나는 곳이 없다', () => {
    expect(problems).toEqual([]);
  });

  it('저장된 lines.json이 지금 만든 결과와 같다', () => {
    expect(JSON.parse(readFileSync(OUTPUT, 'utf8'))).toEqual(lines);
  });

  it('23개 노선이 있고, 가볍게의 대상인 1~9호선이 모두 있다', () => {
    expect(lines).toHaveLength(23);
    expect(new Set(lines.map((line) => line.id)).size).toBe(23);
    expect(lines.slice(0, 9).map((line) => line.id)).toEqual(['1', '2', '3', '4', '5', '6', '7', '8', '9']);
  });

  it('공식 파일의 조각을 그대로 묶으면 생기는 오류가 없다', () => {
    expect(names(find('1호선'))).not.toContain('한남');
    expect(names(find('경의중앙선'))).toContain('한남');
    expect(names(find('2호선'))).toContain('까치산');
    expect(names(find('공항철도'))[0]).toBe('서울역');
  });

  it('독산역은 가산디지털단지역과 금천구청역 사이에 있다', () => {
    const line = find('1호선');
    const at = planRoute(line, names(line).indexOf('독산'), () => 0);
    expect([at(-1), at(0), at(1)].map((i) => names(line)[i])).toEqual(['가산디지털단지', '독산', '금천구청']);
  });

  it('2호선 본선은 43개 역의 순환선이다', () => {
    expect(find('2호선').paths[0]).toMatchObject({ loop: true, stops: { length: 43 }, minutes: { length: 43 } });
  });

  it('이웃한 모든 역 사이에 시간이 있고, 노선이 갈라져도 같은 구간은 같은 시간이다', () => {
    for (const line of lines) {
      const seen = new Map<string, number>();
      for (const { stops, loop, minutes } of line.paths) {
        expect(minutes, line.name).toHaveLength(loop ? stops.length : stops.length - 1);
        minutes.forEach((time, i) => {
          const segment = [stops[i], stops[(i + 1) % stops.length]].toSorted().join();
          expect(time, `${line.name} ${segment}`).toBeGreaterThanOrEqual(estimateMinutes(0));
          expect(seen.get(segment) ?? time).toBe(time);
          seen.set(segment, time);
        });
      }
    }
  });

  // 서울교통공사가 공개한 표정속도(2026-09-03)와 구간 길이로 구한 시간
  it.each([
    ['2호선', '성수', '신설동', 5.4, 36],
    ['3호선', '지축', '오금', 38.2, 34],
    ['5호선', '방화', '강동', 40.5, 32.8],
    ['7호선', '장암', '온수', 46.9, 32.3],
  ])('%s %s~%s: 공식 표정속도로 구한 시간과 맞는다', (name, from, to, kilometers, speed) => {
    const line = find(name);
    const path = line.paths.find(({ stops }) => [from, to].every((stop) => stops.includes(names(line).indexOf(stop))))!;
    const [start, end] = [from, to].map((stop) => path.stops.indexOf(names(line).indexOf(stop)));
    const minutes = path.minutes.slice(start, end).reduce((total, time) => total + time, 0);

    const official = (kilometers / speed) * 60;
    expect(Math.abs(minutes - official) / official).toBeLessThan(0.1);
  });
});
