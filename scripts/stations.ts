import { kilometers, type Place } from '../src/domain/place.ts';
import type { Line } from '../src/domain/types';
import { timeSegments, type Trip } from './minutes.ts';

/** 공식 역 파일의 한 행 */
export interface OfficialRow extends Place {
  /** 노선번호와 역번호를 이은 값. 예: `I4102:1010` */
  key: string;
  name: string;
  address: string;
}

/** 사람이 적은 노선별 역 순서 */
export interface OrderedLine {
  id: string;
  name: string;
  short: string;
  color: string;
  /** 낮 시간 운행 간격의 절반을 어림한 값(분) */
  wait: number;
  /** 시간표에서 확인한 소요시간 */
  trips: Trip[];
  /** 화면에 보일 역 이름과 공식 파일의 행 */
  stations: Record<string, string>;
  paths: { loop: boolean; stops: string[] }[];
  /** 실제로 8km보다 멀리 떨어진 이웃 역 */
  longGaps?: { between: [string, string]; reason: string }[];
}

export interface Excluded {
  row: string;
  name: string;
  reason: string;
}

const MAX_GAP_KM = 8;

/** 괄호 안의 글자, 공백, 끝의 "역"을 뺀다. 서울역만 "역"을 남긴다. */
export function normalizeName(official: string): string {
  const name = official.replace(/\([^)]*\)|\s/g, '').replaceAll('.', '·');
  return name === '서울' || name === '서울역' ? '서울역' : name.replace(/(?<=.)역$/, '');
}

/**
 * 순서표를 공식 파일과 대조해 앱에서 쓸 노선을 만든다.
 * 어긋난 곳은 고치지 않고 모두 `problems`에 담아 돌려준다.
 *
 * 1. 순서표의 모든 역이 가리키는 행이 공식 파일에 있고 이름이 같다.
 * 2. 공식 파일의 모든 행이 순서표에서 쓰였거나 제외 목록에 있다.
 * 3. 이웃한 두 역이 8km 넘게 떨어져 있지 않고, 자리를 맞바꿔도 경로가 짧아지지 않는다.
 * 4. 소요시간을 적은 구간이 경로에 있고, 시간이 거리에 걸맞다.
 */
export function reconcile(
  order: OrderedLine[],
  rows: OfficialRow[],
  excluded: Excluded[],
): { lines: Line[]; problems: string[] } {
  const official = Map.groupBy(rows, (row) => row.key);
  const problems = new Set<string>();
  const used = new Set<string>();

  const lines = order.map((line): Line => {
    const found = new Map<string, OfficialRow>();
    for (const [name, key] of Object.entries(line.stations)) {
      const candidates = official.get(key);
      const match = candidates?.find((row) => normalizeName(row.name) === name);
      used.add(key);
      if (match) found.set(name, match);
      else if (!candidates) problems.add(`${line.name} ${name}: 공식 파일에 ${key} 행이 없습니다`);
      else problems.add(`${line.name} ${name}: ${key} 행의 이름은 ${normalizeName(candidates[0]!.name)}입니다`);
    }
    const timed = timeSegments(line, (a, b) => gapBetween(found.get(a), found.get(b)));
    for (const problem of [...checkPaths(line), ...checkGeography(line, found), ...timed.problems]) {
      problems.add(`${line.name}${problem}`);
    }

    const names = Object.keys(line.stations);
    return {
      id: line.id,
      name: line.name,
      short: line.short,
      color: line.color,
      wait: line.wait,
      stations: names.map((name) => {
        const { address, lat, lon } = found.get(name) ?? { address: '', lat: 0, lon: 0 };
        return { name, seoul: address.startsWith('서울'), lat: round(lat, 4), lon: round(lon, 4) };
      }),
      paths: line.paths.map(({ loop, stops }, i) => ({
        stops: stops.map((stop) => names.indexOf(stop)),
        loop,
        minutes: timed.minutes[i]!.map((time) => round(time, 1)),
      })),
    };
  });

  const excludedKeys = new Set(excluded.map(({ row }) => row));
  for (const [key, [row]] of official) {
    if (!used.has(key) && !excludedKeys.has(key)) {
      problems.add(`${key} ${row!.name}: 순서표에도 제외 목록에도 없습니다`);
    }
  }
  for (const { row, name } of excluded) {
    if (!official.has(row)) problems.add(`제외 목록의 ${row} ${name}: 공식 파일에 없습니다`);
    else if (used.has(row)) problems.add(`제외 목록의 ${row} ${name}: 순서표에서 쓰이고 있습니다`);
  }
  return { lines, problems: [...problems] };
}

function checkPaths(line: OrderedLine): string[] {
  const listed = new Set(Object.keys(line.stations));
  const visited = new Set(line.paths.flatMap(({ stops }) => stops));
  return [
    ...[...visited].filter((stop) => !listed.has(stop)).map((stop) => ` ${stop}: 경로에 있지만 역 목록에 없습니다`),
    ...[...listed].filter((stop) => !visited.has(stop)).map((stop) => ` ${stop}: 어느 경로에도 없습니다`),
    ...(line.paths.some(({ stops }) => stops.length < 2) ? [': 역이 하나뿐인 경로가 있습니다'] : []),
  ];
}

function checkGeography(line: OrderedLine, found: Map<string, OfficialRow>): string[] {
  const problems: string[] = [];
  const allowed = new Set(line.longGaps?.map(({ between }) => between.toSorted().join()));

  for (const { loop, stops } of line.paths) {
    const known = stops.flatMap((stop) => (found.has(stop) ? [{ stop, at: found.get(stop)! }] : []));
    const pick = (i: number) => known[loop ? (i + known.length) % known.length : i];

    for (let i = 0; i < known.length - (loop ? 0 : 1); i++) {
      const [before, a, b, after] = [pick(i - 1), pick(i)!, pick(i + 1)!, pick(i + 2)];
      const gap = gapBetween(a.at, b.at);
      if (gap > MAX_GAP_KM && !allowed.has([a.stop, b.stop].toSorted().join())) {
        problems.push(` ${a.stop}–${b.stop}: ${gap.toFixed(1)}km 떨어져 있습니다`);
      }
      const now = gapBetween(before?.at, a.at) + gapBetween(b.at, after?.at);
      const swapped = gapBetween(before?.at, b.at) + gapBetween(a.at, after?.at);
      if (now > swapped + 1e-6) problems.push(` ${a.stop}–${b.stop}: 순서가 뒤바뀐 것 같습니다`);
    }
  }
  return problems;
}

const round = (value: number, digits: number) => Number(value.toFixed(digits));

/** 두 역 사이의 직선거리(km). 한쪽이 없으면(종점 바깥) 0이다. */
function gapBetween(a: Place | undefined, b: Place | undefined): number {
  return a && b ? kilometers(a, b) : 0;
}
