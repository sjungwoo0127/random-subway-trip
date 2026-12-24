import { kilometers, type Place } from './place';
import type { Line, Station, Stop } from './types';

/** 시속 4km로 걷고, 실제 길은 직선보다 1.3배 멀다고 본다. */
const WALK_MINUTES_PER_KM = (1.3 / 4) * 60;

/** 갈아탈 때는 초속 1.2m로 걷고, 계단과 개찰구에 1.5분을 더 쓴다고 본다. */
const TRANSFER = { minutes: 1.5, minutesPerKm: 1000 / 1.2 / 60 };
/** 이름이 같으면 이 거리 안에서 같은 역으로 본다. 5호선 양평과 경의중앙선 양평은 이름만 같다. */
const SAME_STATION_KM = 1;
/** 이름이 달라도 이보다 가까우면 갈아탈 수 있다. 4호선 총신대입구와 7호선 이수가 그렇다. */
const NEXT_DOOR_KM = 0.3;
/** 출발하는 곳에서 이보다 가까운 역은 이미 와 있는 역이다. */
const ALREADY_HERE_KM = 0.3;

export function isSameStation(a: Station, b: Station): boolean {
  return a.name === b.name && kilometers(a, b) < SAME_STATION_KM;
}

/**
 * 모든 노선의 모든 역까지 걸리는 시간(분)을 어림한다. 걷기와 지하철만 쓴다.
 *
 * 역까지 걷는 시간, 열차를 기다리는 시간, 타고 가는 시간, 갈아타는 시간을 더해 가장 짧은 길을 찾는다.
 * `limit`을 넘는 역은 빼고 준다.
 */
export function travelTimes(lines: Line[], from: Place, limit = Infinity): (Stop & { minutes: number })[] {
  const nodes = lines.flatMap((line) =>
    line.stations.map((at, station) => ({
      line,
      station,
      at,
      minutes: kilometers(from, at) * WALK_MINUTES_PER_KM + line.wait,
      rides: [] as { to: number; minutes: number }[],
      done: false,
    })),
  );

  let first = 0;
  for (const line of lines) {
    for (const { stops, minutes } of line.paths) {
      minutes.forEach((time, i) => {
        const [a, b] = [first + stops[i]!, first + stops[(i + 1) % stops.length]!];
        nodes[a]!.rides.push({ to: b, minutes: time });
        nodes[b]!.rides.push({ to: a, minutes: time });
      });
    }
    first += line.stations.length;
  }

  // 가장 빨리 닿는 역부터 하나씩 확정하고, 거기서 이어지는 역의 시간을 줄여 나간다.
  for (;;) {
    const now = nodes.reduce((best, node) => (!node.done && (best.done || node.minutes < best.minutes) ? node : best));
    if (now.done || now.minutes > limit) break;
    now.done = true;
    for (const { to, minutes } of now.rides) nodes[to]!.minutes = Math.min(nodes[to]!.minutes, now.minutes + minutes);
    for (const next of nodes) {
      if (next.done || next.line === now.line) continue;
      const apart = kilometers(now.at, next.at);
      if (apart >= (now.at.name === next.at.name ? SAME_STATION_KM : NEXT_DOOR_KM)) continue;
      const transfer = TRANSFER.minutes + apart * TRANSFER.minutesPerKm + next.line.wait;
      next.minutes = Math.min(next.minutes, now.minutes + transfer);
    }
  }
  return nodes.filter(({ done }) => done).map(({ line, station, minutes }) => ({ line, station, minutes }));
}

/** 정해진 시간 안에 갈 수 있는 모든 역. 이미 와 있는 역은 뺀다. */
export function reachable(lines: Line[], from: Place, limit: number): Stop[] {
  const here = lines.flatMap(({ stations }) => stations.filter((station) => kilometers(from, station) < ALREADY_HERE_KM));
  return travelTimes(lines, from, limit)
    .filter(({ line, station }) => !here.some((at) => isSameStation(at, line.stations[station]!)))
    .map(({ line, station }) => ({ line, station }));
}
