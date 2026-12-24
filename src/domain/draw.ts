import { pick } from './pick';
import { drawLine, drawStation, linesIn } from './range';
import { isSameStation } from './travel';
import type { Line, Range, Rng, Stop } from './types';

/** 무엇이 나올 수 있고, 어떻게 뽑는가 */
export interface Deck {
  /** 뽑힐 수 있는 노선. 승강장 전광판에 지나간다. */
  lines: Line[];
  draw: (rng: Rng) => Stop;
}

/** 가볍게와 멀리. 노선을 먼저 뽑고, 그 노선에서 역을 뽑는다. */
export function rangeDeck(lines: Line[], range: Range): Deck {
  return {
    lines: linesIn(lines, range),
    draw: (rng) => {
      const line = drawLine(lines, range, rng);
      return { line, station: drawStation(line, range, rng) };
    },
  };
}

/** 시간 안에 갈 수 있는 역들. 역을 바로 뽑는다. */
export function stopsDeck(stops: Stop[]): Deck {
  return { lines: [...new Set(stops.map(({ line }) => line))], draw: (rng) => drawStop(stops, rng) };
}

/**
 * 갈 수 있는 역 가운데 하나를 뽑는다.
 *
 * - 모든 역이 같은 확률이다. 환승역은 노선이 여럿이어도 한 역으로 센다.
 * - 환승역이 나오면 그 역을 지나는 노선 가운데 하나를 같은 확률로 고른다.
 * - 뽑을 역이 하나도 없으면 "뽑을 역이 없습니다" 오류를 낸다.
 */
export function drawStop(stops: Stop[], rng: Rng): Stop {
  const nothing = '뽑을 역이 없습니다';
  return pick(pick(groupByStation(stops), rng, nothing), rng, nothing);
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
