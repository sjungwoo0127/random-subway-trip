import { isSameStation } from './travel';
import type { Rng, Stop } from './types';

/**
 * 갈 수 있는 역 가운데 하나를 뽑는다.
 *
 * - 모든 역이 같은 확률이다. 환승역은 노선이 여럿이어도 한 역으로 센다.
 * - 환승역이 나오면 그 역을 지나는 노선 가운데 하나를 같은 확률로 고른다.
 * - 뽑을 역이 하나도 없으면 "뽑을 역이 없습니다" 오류를 낸다.
 */
export function drawStop(stops: Stop[], rng: Rng): Stop {
  if (stops.length === 0) throw new Error('뽑을 역이 없습니다');
  return pick(pick(groupByStation(stops), rng), rng);
}

function groupByStation(stops: Stop[]): Stop[][] {
  const groups: Stop[][] = [];
  for (const stop of stops) {
    const group = groups.find(([known]) => isSameStation(stationOf(known!), stationOf(stop)));
    if (group) group.push(stop);
    else groups.push([stop]);
  }
  return groups;
}

const stationOf = ({ line, station }: Stop) => line.stations[station]!;

const pick = <T>(candidates: T[], rng: Rng): T => candidates[Math.floor(rng() * candidates.length)]!;
