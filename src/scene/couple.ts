import type { View } from '../flow/view';
import { secondsOf, sheets } from './sprites';

/** 한 사람의 지금 모습. x는 화면 가운데에서, y는 발끝까지의 거리다. */
export interface Pose {
  tag: string;
  /** 동작을 시작한 뒤 흐른 시간(초) */
  time: number;
  once: boolean;
  x: number;
  y: number;
  /** 좌우를 뒤집는가 */
  flip: boolean;
}

/** 두 사람이 서는 자리 */
const APART = 16;
export const PLATFORM_Y = 216;
export const CABIN_Y = 231;
const DOORWAY = { x: 9, y: 165 };

const WALK_IN_SECONDS = 1.8;
const WALK_IN_FROM = 130;
const HOPS = 2;
const CHEERS = 4;

const HOP_SECONDS = HOPS * secondsOf(sheets.one, 'hop');
const CHEER_SECONDS = CHEERS * secondsOf(sheets.one, 'cheer');
const GIVE_SECONDS = secondsOf(sheets.one, 'give');

const mix = (from: number, to: number, t: number) => from + (to - from) * Math.min(1, Math.max(0, t));

/** 폰을 먼저 든 왼쪽 사람과, 넘겨받는 오른쪽 사람 */
export function couple(view: View): [Pose, Pose] {
  return [pose(view, -1), pose(view, 1)];
}

function pose(view: View, side: -1 | 1): Pose {
  const home: Pose = { tag: 'stand', time: view.calm ? 0 : view.clock, once: false, x: side * APART, y: PLATFORM_Y, flip: false };
  if (view.screen === 'ride') return riding(view, home);
  if (view.screen === 'arrive') return arrived(view, home);
  return waiting(view, home, side);
}

function waiting(view: View, home: Pose, side: -1 | 1): Pose {
  const { calm, clock, line, lineTime, hand, walk } = view;
  const mine = side === -1;
  if (walk > 0 && !calm) {
    const progress = walk / 0.75 - (mine ? 0 : 0.33); // 한 명씩 차례로 탄다.
    return { ...home, tag: 'leave', x: mix(home.x, side * DOORWAY.x, progress), y: mix(home.y, DOORWAY.y, progress) };
  }
  if (view.screen === 'pass') {
    if (hand < 1) return calm ? home : { ...home, tag: 'give', time: hand * GIVE_SECONDS, once: true, flip: !mine };
    return { ...home, tag: mine ? 'stand' : 'phone' };
  }
  if (!calm && line && lineTime < HOP_SECONDS) return { ...home, tag: 'hop', time: lineTime };
  if (!calm && clock < WALK_IN_SECONDS) {
    return { ...home, tag: 'walk', x: mix(home.x - WALK_IN_FROM, home.x, clock / WALK_IN_SECONDS) };
  }
  return { ...home, tag: mine ? 'phone' : 'stand' };
}

function riding({ camera, calm }: View, home: Pose): Pose {
  if (calm || camera === 0) return { ...home, tag: 'back', y: CABIN_Y };
  return { ...home, tag: 'leave', y: mix(CABIN_Y, PLATFORM_Y, camera) };
}

function arrived({ screenTime, calm }: View, home: Pose): Pose {
  if (calm || screenTime >= CHEER_SECONDS) return { ...home, tag: 'happy' };
  return { ...home, tag: 'cheer', time: screenTime };
}
