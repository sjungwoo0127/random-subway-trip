import { describe, expect, it } from 'vitest';
import { accelerate, brakeAt, CRUISE_SPEED, planBrake, STATION_GAP } from './motion';

const FRAME = 1 / 60;

/** 역과 역 사이의 여러 지점에서 최고 속도로 달리다 브레이크를 당긴 경우들 */
const starts = Array.from({ length: 90 }, (_, i) => 30 * STATION_GAP + i * (STATION_GAP / 90));

describe('accelerate', () => {
  it('점점 빨라지다가 최고 속도에서 멈춘다', () => {
    let speed = 0;
    const speeds = Array.from({ length: 180 }, () => (speed = accelerate(speed, FRAME)));

    expect(speeds[0]).toBeGreaterThan(0);
    expect(speeds.every((v, i) => i === 0 || v >= speeds[i - 1]!)).toBe(true);
    expect(speeds.at(-1)).toBe(CRUISE_SPEED);
  });

  it('번쩍임을 막기 위해 최고 속도에서도 1초에 3개 역을 넘지 않는다', () => {
    expect(CRUISE_SPEED / STATION_GAP).toBeLessThanOrEqual(3);
  });
});

describe('planBrake, brakeAt', () => {
  it('어디서 당기든 역 정중앙에 멈춘다', () => {
    for (const from of starts) {
      const plan = planBrake(from, CRUISE_SPEED);
      expect(brakeAt(plan, plan.seconds)).toEqual({ pos: plan.stop * STATION_GAP, speed: 0, done: true });
    }
  });

  it('멈출 때까지 8초 이상 9.1초 이하가 걸린다', () => {
    for (const from of starts) {
      const { seconds } = planBrake(from, CRUISE_SPEED);
      expect(seconds).toBeGreaterThanOrEqual(8);
      expect(seconds).toBeLessThanOrEqual(9.1);
    }
  });

  it('당기는 순간의 위치와 속도에서 끊김 없이 이어진다', () => {
    const plan = planBrake(12_345, CRUISE_SPEED);
    const start = brakeAt(plan, 0);

    expect(start.pos).toBe(12_345);
    expect(start.speed).toBeCloseTo(CRUISE_SPEED, 6);
    expect(start.done).toBe(false);
  });

  it('감속하는 동안 다시 빨라지거나 뒤로 가지 않는다', () => {
    const plan = planBrake(12_345, CRUISE_SPEED);
    let before = brakeAt(plan, 0);
    for (let time = FRAME; time < plan.seconds + 1; time += FRAME) {
      const now = brakeAt(plan, time);
      expect(now.speed).toBeLessThanOrEqual(before.speed);
      expect(now.pos).toBeGreaterThanOrEqual(before.pos);
      before = now;
    }
    expect(before.done).toBe(true);
  });

  it('마지막 한 역을 지나는 데 전체 감속 시간의 40% 넘게 걸린다', () => {
    for (const from of starts) {
      const plan = planBrake(from, CRUISE_SPEED);
      const lastGap = (plan.stop - 1) * STATION_GAP;
      let time = 0;
      while (brakeAt(plan, time).pos < lastGap) time += FRAME;
      expect((plan.seconds - time) / plan.seconds).toBeGreaterThan(0.4);
    }
  });
});
