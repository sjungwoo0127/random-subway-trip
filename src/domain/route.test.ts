import { describe, expect, it } from 'vitest';
import { planRoute } from './route';
import type { Line, Path, Rng } from './types';

function line(names: string[], paths: Omit<Path, 'minutes'>[]): Line {
  return {
    id: 'x',
    name: 'x',
    short: 'x',
    color: '#000000',
    wait: 3,
    stations: names.map((name) => ({ name, seoul: true, lat: 37.5, lon: 127 })),
    paths: paths.map((path) => ({ ...path, minutes: path.stops.map(() => 2) })),
  };
}

/** 정해 둔 난수를 차례로 돌려준다. 첫 값은 경로, 둘째 값은 방향을 정한다. */
function sequence(...values: number[]): Rng {
  let i = 0;
  return () => values[i++ % values.length]!;
}
const FIRST = 0;
const LAST = 0.99;
const FORWARD = 0;
const BACKWARD = 0.99;

const straight = line(['가', '나', '다', '라'], [{ stops: [0, 1, 2, 3], loop: false }]);
const circle = line(['가', '나', '다', '라'], [{ stops: [0, 1, 2, 3], loop: true }]);
// 가-나-다 다음에 '라' 쪽과 '마' 쪽으로 갈라진다.
const forked = line(['가', '나', '다', '라', '마'], [
  { stops: [0, 1, 2, 3], loop: false },
  { stops: [0, 1, 2, 4], loop: false },
]);
// 6호선 응암처럼 한 경로에서 같은 역을 두 번 지난다.
const lasso = line(['응', '역', '구', '새'], [{ stops: [0, 1, 2, 0, 3], loop: false }]);

/** 뽑힌 역에 이르기까지 지나가는 7개 역의 이름. 마지막 글자가 뽑힌 역이다. */
function passing(target: Line, station: number, rng: Rng): string {
  const at = planRoute(target, station, rng);
  return [-6, -5, -4, -3, -2, -1, 0].map((k) => target.stations[at(k)]?.name).join('');
}

describe('planRoute', () => {
  it('뽑힌 역에서 끝나고, 종점에서는 되돌아온다', () => {
    expect(passing(straight, 2, sequence(FIRST, FORWARD))).toBe('다라다나가나다');
    expect(passing(straight, 2, sequence(FIRST, BACKWARD))).toBe('다나가나다라다');
  });

  it('순환선은 끝과 처음을 이어서 돈다', () => {
    expect(passing(circle, 1, sequence(FIRST, FORWARD))).toBe('라가나다라가나');
    expect(passing(circle, 1, sequence(FIRST, BACKWARD))).toBe('라다나가라다나');
  });

  it('갈라진 노선에서는 뽑힌 역이 있는 쪽으로 간다', () => {
    expect(passing(forked, 3, sequence(LAST, FORWARD))).toBe('라다나가나다라');
    expect(passing(forked, 4, sequence(FIRST, FORWARD))).toBe('마다나가나다마');
  });

  it('여러 경로가 지나는 역이면 난수에 따라 경로를 고른다', () => {
    expect(passing(forked, 2, sequence(FIRST, FORWARD))).toBe('다라다나가나다');
    expect(passing(forked, 2, sequence(LAST, FORWARD))).toBe('다마다나가나다');
  });

  it('뽑힌 역 다음에 올 역도 알려준다', () => {
    const at = planRoute(straight, 2, sequence(FIRST, FORWARD));
    expect(straight.stations[at(1)]?.name).toBe('라');
  });

  it('어느 노선, 역, 경로, 방향이든 이웃한 역으로만 이어진다', () => {
    let checked = 0;
    for (const target of [straight, circle, forked, lasso]) {
      const neighbors = new Set(
        target.paths.flatMap(({ stops, loop }) =>
          stops.flatMap((stop, i) => {
            const next = stops[i + 1] ?? (loop ? stops[0] : undefined);
            return next === undefined ? [] : [`${stop}-${next}`, `${next}-${stop}`];
          }),
        ),
      );
      for (const station of target.stations.keys()) {
        for (const path of [FIRST, LAST]) {
          for (const direction of [FORWARD, BACKWARD]) {
            const at = planRoute(target, station, sequence(path, direction));
            expect(at(0)).toBe(station);
            for (let k = -20; k < 5; k++) {
              expect(neighbors).toContain(`${at(k)}-${at(k + 1)}`);
              checked++;
            }
          }
        }
      }
    }
    expect(checked).toBe((4 + 4 + 5 + 4) * 4 * 25);
  });

  it('어느 경로에도 없는 역이면 오류를 낸다', () => {
    const orphan = line(['가', '나', '다'], [{ stops: [0, 1], loop: false }]);
    expect(() => planRoute(orphan, 2, sequence(0))).toThrow('경로에 없는 역입니다');
  });
});
