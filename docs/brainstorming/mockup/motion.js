// 열차 움직임 계산. 단위는 px와 초.
window.Motion = {
  SPACING: 900,   // 역과 역 사이. 최고 속도에서도 초당 3개 미만으로 지나가 번쩍임을 피한다
  CRUISE: 2500,
  ACCEL: 1600,
  BRAKE_SEC: 8,   // 브레이크를 당긴 뒤 멈출 때까지 최소 시간
  AUTO_BRAKE_SEC: 10,

  // 멈출 자리를 역 정중앙으로 맞추고, 남은 거리에 맞춰 시간을 조금 늘린다.
  planBrake(pos, v) {
    const stop = Math.ceil((pos + (v * this.BRAKE_SEC) / 3) / this.SPACING);
    const dist = stop * this.SPACING - pos;
    return { from: pos, dist, stop, time: (3 * dist) / v };
  },

  // 남은 시간의 세제곱으로 줄어들어, 마지막 한 역을 지나는 데 전체 시간의 절반쯤 걸린다.
  brakeAt(plan, t) {
    const r = 1 - Math.min(t / plan.time, 1);
    return { pos: plan.from + plan.dist * (1 - r ** 3), v: ((3 * plan.dist) / plan.time) * r * r, done: r === 0 };
  },

  // k번째로 지나가는 역이 목록의 몇 번째인지. 종점에서는 되돌아온다.
  stopIndex(k, anchorK, anchorIndex, count) {
    const period = 2 * (count - 1);
    const i = (((anchorIndex + k - anchorK) % period) + period) % period;
    return i < count ? i : period - i;
  },
};
