import type { Line, Range, Rng } from './types';

const NEAR_LINE_IDS = new Set(['1', '2', '3', '4', '5', '6', '7', '8', '9']);

/** 범위에 드는 노선. 순서는 받은 그대로다. */
export function linesIn(lines: Line[], range: Range): Line[] {
  return range === 'far' ? lines : lines.filter((line) => NEAR_LINE_IDS.has(line.id));
}

/**
 * 노선 하나를 뽑는다. 대상 노선은 모두 같은 확률이다.
 *
 * - far: 받은 노선 전부
 * - near: 1~9호선만. 신림선처럼 모든 역이 서울에 있어도 1~9호선이 아니면 빠진다.
 * - 대상이 하나도 없으면 "뽑을 노선이 없습니다" 오류를 낸다.
 */
export function drawLine(lines: Line[], range: Range, rng: Rng): Line {
  return pick(linesIn(lines, range), rng, '뽑을 노선이 없습니다');
}

/**
 * 뽑힌 노선에서 역 하나를 뽑아 `line.stations`의 번호로 돌려준다. 대상 역은 모두 같은 확률이다.
 *
 * - far: 그 노선의 모든 역
 * - near: 서울에 있는 역만. 번호는 걸러낸 목록이 아니라 원래 목록 기준이다.
 * - 대상이 하나도 없으면 "뽑을 역이 없습니다" 오류를 낸다.
 */
export function drawStation(line: Line, range: Range, rng: Rng): number {
  const candidates = line.stations.flatMap((station, index) =>
    range === 'far' || station.seoul ? [index] : [],
  );
  return pick(candidates, rng, '뽑을 역이 없습니다');
}

function pick<T>(candidates: T[], rng: Rng, emptyMessage: string): T {
  const picked = candidates[Math.floor(rng() * candidates.length)];
  if (picked === undefined) throw new Error(emptyMessage);
  return picked;
}
