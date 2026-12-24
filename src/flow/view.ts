import type { Line } from '../domain/types';

export type Screen = 'range' | 'line' | 'pass' | 'ride' | 'arrive';

/** 지금 이 순간의 모습. 화면은 이 값을 읽어서 그리기만 한다. */
export interface View {
  screen: Screen;
  /** 이 화면의 버튼을 누를 수 있는가 */
  ready: boolean;
  /** 두 사람이 승강장에 들어온 뒤 흐른 시간(초) */
  clock: number;
  /** 지금 화면이 된 뒤 흐른 시간(초) */
  screenTime: number;
  /** 노선이 정해진 뒤 흐른 시간(초) */
  lineTime: number;
  /** 움직임 줄이기 설정이 켜져 있는가 */
  calm: boolean;

  /** 뽑힌 노선. 전광판이 멈춘 뒤에 정해진다. */
  line: Line | null;
  /** 승강장 전광판에 보이는 노선 */
  board: Line | null;
  /** 전광판 글자판이 넘어가는 정도. 0이면 멈춰 있다. */
  flip: number;

  // 아래는 0에서 1로 진행한다.
  /** 열차가 승강장에 들어온 정도 */
  train: number;
  /** 승강장에서 본 열차 문이 열린 정도 */
  trainDoor: number;
  /** 폰이 옆 사람에게 넘어간 정도 */
  hand: number;
  /** 두 사람이 열차로 걸어 들어간 정도 */
  walk: number;
  /** 화면이 어두워진 정도 */
  fade: number;
  /** 객실 문이 열린 정도 */
  door: number;
  /** 문밖으로 나간 정도 */
  camera: number;

  /** 달린 거리와 속도 */
  pos: number;
  speed: number;
  /** 브레이크를 당겼는가 */
  braking: boolean;
  /** 멈출 때의 흔들림과 손잡이의 기울기 */
  jolt: number;
  lean: number;

  /** 객실 전광판 */
  led: string;
  /** 화면 낭독기로 알릴 말 */
  message: string;
}

export function initialView(screen: Screen): View {
  return {
    screen,
    ready: true,
    clock: 0,
    screenTime: 0,
    lineTime: 0,
    calm: false,
    line: null,
    board: null,
    flip: 0,
    train: 0,
    trainDoor: 0,
    hand: 0,
    walk: 0,
    fade: 0,
    door: 0,
    camera: 0,
    pos: 0,
    speed: 0,
    braking: false,
    jolt: 0,
    lean: 0,
    led: '',
    message: '',
  };
}
