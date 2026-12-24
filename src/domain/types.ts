import type { Place } from './place';

/** 가볍게(서울 1~9호선) 또는 멀리(수도권 전체) */
export type Range = 'near' | 'far';

/** 0 이상 1 미만의 난수를 돌려준다. 테스트에서는 정해진 값을 넣는다. */
export type Rng = () => number;

export interface Station extends Place {
  name: string;
  /** 도로명주소가 서울로 시작하는 역 */
  seoul: boolean;
}

export interface Path {
  /** `Line.stations`의 번호를 지나가는 순서대로 적은 것 */
  stops: number[];
  /** 2호선 본선처럼 끝과 처음이 이어지는 경로 */
  loop: boolean;
  /** `stops`의 각 역에서 다음 역까지 걸리는 시간(분). 순환 경로는 끝에서 처음으로 가는 시간까지 있다. */
  minutes: number[];
}

export interface Line {
  /** 1~9호선은 '1'~'9', 나머지는 영문 이름 */
  id: string;
  name: string;
  short: string;
  color: string;
  /** 승강장에서 열차를 기다리는 평균 시간(분) */
  wait: number;
  stations: Station[];
  paths: Path[];
}

/** 어느 노선의 어느 역. 환승역은 노선마다 하나씩 있다. */
export interface Stop {
  line: Line;
  /** `line.stations`의 번호 */
  station: number;
}
