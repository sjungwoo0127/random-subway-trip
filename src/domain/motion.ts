/** 거리의 단위는 화면 폭 390을 기준으로 한 그림 좌표, 시간은 초다. */

/** 역과 역 사이의 거리 */
export const STATION_GAP = 900;
/** 최고 속도. 창밖이 번쩍이지 않도록 1초에 3개 역을 넘지 않는 값이다. */
export const CRUISE_SPEED = 2500;
const ACCELERATION = 1600;
/** 브레이크를 당긴 뒤 멈출 때까지의 최소 시간 */
const BRAKE_SECONDS = 8;

export interface BrakePlan {
  from: number;
  distance: number;
  seconds: number;
  /** 몇 번째 역에 멈추는지. 멈추는 위치는 `stop * STATION_GAP`이다. */
  stop: number;
}

export function accelerate(speed: number, dt: number): number {
  return Math.min(CRUISE_SPEED, speed + ACCELERATION * dt);
}

/** 멈출 자리를 역 정중앙에 맞추고, 늘어난 거리만큼 시간을 늘린다. */
export function planBrake(pos: number, speed: number): BrakePlan {
  const stop = Math.ceil((pos + (speed * BRAKE_SECONDS) / 3) / STATION_GAP);
  const distance = stop * STATION_GAP - pos;
  return { from: pos, distance, seconds: (3 * distance) / speed, stop };
}

/**
 * 남은 거리는 남은 시간의 세제곱에 비례한다.
 * 그래서 처음에는 빠르게 줄고, 마지막 역에는 아주 천천히 다가간다.
 */
export function brakeAt(plan: BrakePlan, seconds: number): { pos: number; speed: number; done: boolean } {
  const left = 1 - Math.min(seconds / plan.seconds, 1);
  if (left === 0) return { pos: plan.stop * STATION_GAP, speed: 0, done: true };
  return {
    pos: plan.from + plan.distance * (1 - left ** 3),
    speed: ((3 * plan.distance) / plan.seconds) * left ** 2,
    done: false,
  };
}
