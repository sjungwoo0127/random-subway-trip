import type { Line, Rng } from './types';

/**
 * 뽑힌 역에 이르기까지 지나갈 역 순서를 정한다.
 *
 * 돌려주는 함수에 0을 넣으면 뽑힌 역, -1은 바로 앞 역, 1은 다음 역의 번호가 나온다.
 *
 * - 뽑힌 역을 지나는 경로가 여럿이면 하나를 무작위로 고르고, 방향도 무작위로 고른다.
 * - 순환 경로는 끝과 처음을 이어서 돌고, 나머지는 종점에서 되돌아온다.
 * - 어느 경로에도 없는 역이면 "경로에 없는 역입니다" 오류를 낸다.
 */
export function planRoute(line: Line, target: number, rng: Rng): (k: number) => number {
  const passes = line.paths.flatMap((path) =>
    path.stops.flatMap((stop, position) => (stop === target ? [{ path, position }] : [])),
  );
  const pass = passes[Math.floor(rng() * passes.length)];
  if (!pass) throw new Error('경로에 없는 역입니다');

  const { stops, loop } = pass.path;
  const direction = rng() < 0.5 ? 1 : -1;
  const period = loop ? stops.length : 2 * (stops.length - 1);

  return (k) => {
    const i = modulo(pass.position + direction * k, period);
    return stops[i < stops.length ? i : period - i]!;
  };
}

function modulo(value: number, period: number): number {
  return ((value % period) + period) % period;
}
