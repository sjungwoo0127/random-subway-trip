/** 시간표에서 확인한, 두 역 사이의 소요시간. 정차시간까지 넣은 값이다. */
export interface Trip {
  from: string;
  to: string;
  minutes: number;
}

export interface TimedLine {
  paths: { loop: boolean; stops: string[] }[];
  trips: Trip[];
}

/** 소요시간이 거리로 어림한 값과 이보다 크게 다르면 잘못 적은 것으로 본다. */
const PLAUSIBLE = { least: 0.7, most: 1.5 };

/**
 * 이웃한 두 역을 가는 데 걸리는 시간을 직선거리로 어림한다. 역에 서 있는 30초가 들어 있다.
 * 서울교통공사 1~8호선 267개 구간의 공식 운행시간에 맞춘 식이고, 1.5km를 넘는 부분은 최고 속도로 달린다고 본다.
 */
export function estimateMinutes(kilometers: number): number {
  return 0.9 + 1.09 * Math.min(kilometers, 1.5) + 0.65 * Math.max(0, kilometers - 1.5);
}

/**
 * 경로마다 이웃한 역 사이의 시간(분)을 정한다.
 * 소요시간을 아는 구간은 합이 그 값과 같도록 거리에 따라 나누고, 모르는 구간은 거리로 어림한다.
 * 여러 구간이 겹치면 먼저 적은 쪽을 따른다.
 */
export function timeSegments(
  { paths, trips }: TimedLine,
  kilometers: (a: string, b: string) => number,
): { minutes: number[][]; problems: string[] } {
  const known = new Map<string, number>();
  const problems: string[] = [];
  const estimate = ([a, b]: Segment) => estimateMinutes(kilometers(a, b));

  for (const { from, to, minutes } of trips) {
    const segments = paths.map((path) => between(path, from, to)).find((found) => found.length > 0);
    if (!segments) {
      problems.push(` ${from}~${to}: 소요시간을 적은 구간이 경로에 없습니다`);
      continue;
    }
    const free = segments.filter((segment) => !known.has(keyOf(segment)));
    if (free.length === 0) {
      problems.push(` ${from}~${to}: 소요시간이 이미 정해진 구간입니다`);
      continue;
    }
    const left = minutes - sum(segments.map((segment) => known.get(keyOf(segment)) ?? 0));
    const ratio = left / sum(free.map(estimate));
    if (ratio < PLAUSIBLE.least || ratio > PLAUSIBLE.most) {
      problems.push(` ${from}~${to}: 소요시간이 거리로 어림한 값의 ${ratio.toFixed(1)}배입니다`);
    }
    for (const segment of free) known.set(keyOf(segment), estimate(segment) * ratio);
  }

  return {
    minutes: paths.map((path) => segmentsOf(path).map((segment) => known.get(keyOf(segment)) ?? estimate(segment))),
    problems,
  };
}

type Segment = [string, string];

const keyOf = (segment: Segment) => segment.toSorted().join();
const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);

function segmentsOf({ loop, stops }: { loop: boolean; stops: string[] }): Segment[] {
  const visited = loop ? [...stops, stops[0]!] : stops;
  return visited.slice(1).map((stop, i) => [visited[i]!, stop]);
}

function between(path: { loop: boolean; stops: string[] }, from: string, to: string): Segment[] {
  const segments = segmentsOf(path);
  const start = segments.findIndex(([a]) => a === from);
  const end = segments.findLastIndex(([, b]) => b === to);
  return start < 0 ? [] : segments.slice(start, end + 1);
}
