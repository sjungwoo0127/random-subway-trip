/** 가볍게(서울 1~9호선) 또는 멀리(수도권 전체) */
export type Range = 'near' | 'far';

/** 0 이상 1 미만의 난수를 돌려준다. 테스트에서는 정해진 값을 넣는다. */
export type Rng = () => number;

export interface Station {
  name: string;
  /** 도로명주소가 서울로 시작하는 역 */
  seoul: boolean;
}

export interface Path {
  /** `Line.stations`의 번호를 지나가는 순서대로 적은 것 */
  stops: number[];
  /** 2호선 본선처럼 끝과 처음이 이어지는 경로 */
  loop: boolean;
}

export interface Line {
  /** 1~9호선은 '1'~'9', 나머지는 영문 이름 */
  id: string;
  name: string;
  short: string;
  color: string;
  stations: Station[];
  paths: Path[];
}
