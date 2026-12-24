import { describe, expect, it } from 'vitest';
import lines from '../data/lines.json';
import { type Deck, drawStop, rangeDeck, stopsDeck } from '../domain/draw';
import { CRUISE_SPEED, STATION_GAP } from '../domain/motion';
import { reachable } from '../domain/travel';
import type { Rng, Stop } from '../domain/types';
import { Game } from './game';

const FRAME = 1 / 60;

const NEAR = rangeDeck(lines, 'near');
const FAR = rangeDeck(lines, 'far');
/** 시청 근처에서 30분 안에 갈 수 있는 역 */
const STOPS = reachable(lines, { lat: 37.5663, lon: 126.9779 }, 30);
const HALF_HOUR = stopsDeck(STOPS);
/** 한 노선의 역들 */
const only = (name: string): Stop[] =>
  lines.filter((line) => line.name === name).flatMap((line) => line.stations.map((_, station) => ({ line, station })));

function start(rng: Rng = () => 0.5, reducedMotion = false): Game {
  return new Game(rng, () => reducedMotion);
}

/** 조건이 맞을 때까지 시간을 흘려보내고, 걸린 시간을 돌려준다. */
function until(game: Game, done: () => boolean, limit = 40): number {
  let time = 0;
  while (!done()) {
    if (time > limit) throw new Error(`${limit}초가 지나도 끝나지 않음: ${game.view.screen}`);
    game.tick(FRAME);
    time += FRAME;
  }
  return time;
}

function rideWith(rng: Rng, deck: Deck = FAR, reducedMotion = false): Game {
  const game = start(rng, reducedMotion);
  game.chooseDeck(deck);
  game.callTrain();
  until(game, () => game.view.screen === 'ride' && game.view.ready);
  return game;
}

function arriveWith(rng: Rng, deck: Deck = FAR, reducedMotion = false): Game {
  const game = rideWith(rng, deck, reducedMotion);
  game.pullBrake();
  until(game, () => game.view.screen === 'arrive');
  return game;
}

const arrivedAt = (game: Game) => game.signAt(game.view.pos / STATION_GAP).name;

describe('화면 순서', () => {
  it('범위 고르기에서 시작해 도착까지 차례로 지나간다', () => {
    const game = start();
    const screens = [game.view.screen];
    const record = () => {
      if (screens.at(-1) !== game.view.screen) screens.push(game.view.screen);
      return game.view.ready;
    };

    game.chooseDeck(NEAR);
    record();
    game.callTrain();
    until(game, record);
    game.pullBrake();
    until(game, record);

    expect(screens).toEqual(['range', 'line', 'ride', 'arrive']);
  });

  it.each([['가볍게', NEAR], ['멀리', FAR], ['30분 안', HALF_HOUR]])('%s: 뽑힌 노선의 뽑힌 역 정중앙에 도착한다', (name, deck) => {
    for (const value of [0, 0.21, 0.5, 0.77, 0.999]) {
      const rng = () => value;
      const { line, station } = deck.draw(rng);
      const game = arriveWith(rng, deck);
      if (name === '가볍게') expect(line.stations[station]!.seoul).toBe(true);

      expect(game.view.line).toBe(line);
      expect(game.view.pos % STATION_GAP).toBe(0);
      expect(arrivedAt(game)).toBe(line.stations[station]!.name);
    }
  });

  it('다시 뽑기는 같은 범위로 노선부터, 범위 바꾸기는 처음부터 시작한다', () => {
    const game = arriveWith(() => 0.999, NEAR);
    game.redraw();
    expect(game.view).toMatchObject({ screen: 'line', ready: true, line: null, board: null });

    game.callTrain();
    until(game, () => game.view.screen === 'ride' && game.view.ready);
    expect(game.view.line?.name).toBe('9호선'); // 범위가 '멀리'로 바뀌었다면 마지막 노선인 에버라인이 나온다

    game.pullBrake();
    until(game, () => game.view.screen === 'arrive');
    game.changeRange();
    expect(game.view).toMatchObject({ screen: 'range', ready: true });
  });

  it('문이 열리면 아무것도 누르지 않아도 두 사람이 타고 출발한다', () => {
    const game = start();
    game.chooseDeck(NEAR);
    game.callTrain();
    until(game, () => game.view.walk > 0);
    expect(game.view.trainDoor).toBe(1);

    const boarding = until(game, () => game.view.screen === 'ride');
    expect(boarding).toBeLessThan(2);
    expect(game.view.led).toBe(game.view.line!.name);
  });
});

describe('입력', () => {
  it('진행 중에는 연타해도 다시 뽑지 않는다', () => {
    let draws = 0;
    const game = start(() => (draws++, 0.5));
    game.chooseDeck(FAR);
    game.callTrain();
    const once = draws;
    game.callTrain();
    until(game, () => game.view.board !== null);
    game.callTrain();
    until(game, () => {
      game.callTrain();
      return game.view.screen === 'ride';
    });
    expect(draws).toBe(once);
  });

  it('그 화면의 버튼이 아니면 무시한다', () => {
    const game = start();
    game.callTrain();
    game.pullBrake();
    game.redraw();
    game.changeRange();
    game.tick(FRAME);
    expect(game.view.screen).toBe('range');

    game.chooseDeck(NEAR);
    game.chooseDeck(FAR);
    game.pullBrake();
    game.redraw();
    game.changeRange();
    game.tick(FRAME);
    expect(game.view.screen).toBe('line');
  });

  it('최고 속도에 이르기 전에는 브레이크가 듣지 않는다', () => {
    const game = rideWith(() => 0.5);
    const early = start();
    early.chooseDeck(FAR);
    early.callTrain();
    until(early, () => early.view.speed > 0);
    early.pullBrake();
    until(early, () => early.view.ready);

    expect(early.view.speed).toBe(CRUISE_SPEED);
    expect(early.view.pos).toBeCloseTo(game.view.pos, 6);
  });
});

describe('노선 뽑기', () => {
  it('전광판이 멈추기 전에는 노선을 알려주지 않고, 뽑힌 노선에서 멈춘다', () => {
    const game = start(() => 0.3);
    game.chooseDeck(NEAR);
    game.callTrain();
    const shown = new Set<string>();
    until(game, () => {
      if (game.view.board) shown.add(game.view.board.name);
      return game.view.line !== null;
    });

    expect(shown.size).toBeGreaterThan(5);
    expect(game.view.board).toBe(game.view.line);
    expect(game.view.line).toBe(NEAR.draw(() => 0.3).line);
    expect(game.view.message).toBe('3호선 열차가 들어와요');
  });

  it('전광판에는 갈 수 있는 노선만 지나간다', () => {
    const able = new Set(STOPS.map(({ line }) => line.name));
    const game = start(() => 0.8);
    game.chooseDeck(HALF_HOUR);
    game.callTrain();
    until(game, () => {
      if (game.view.board) expect(able).toContain(game.view.board.name);
      return game.view.line !== null;
    });
    expect(game.view.line).toBe(drawStop(STOPS, () => 0.8).line);
    expect(able.size).toBeLessThan(lines.length);
  });

  it('갈 수 있는 노선이 하나뿐이어도 그 노선으로 도착한다', () => {
    expect(arriveWith(() => 0.5, stopsDeck(only('에버라인'))).view.message).toMatch(/^에버라인 .+역에 도착했어요$/);
  });
});

describe('동작에 쓰는 시간', () => {
  it('범위를 골라도 걸어 들어오던 시간은 이어지고, 다시 뽑으면 처음부터 센다', () => {
    const game = arriveWith(() => 0.5);
    game.redraw();
    expect(game.view.clock).toBe(0);

    const fresh = start();
    for (let i = 0; i < 30; i++) fresh.tick(FRAME);
    fresh.chooseDeck(NEAR);
    expect(fresh.view.clock).toBeCloseTo(0.5, 5);
  });

  it('화면이 바뀐 뒤의 시간과 노선이 정해진 뒤의 시간을 따로 센다', () => {
    const game = start();
    game.chooseDeck(FAR);
    game.callTrain();
    until(game, () => game.view.line !== null);
    expect(game.view.lineTime).toBe(0);
    until(game, () => game.view.screen === 'ride');
    expect(game.view.screenTime).toBe(0);
    expect(game.view.lineTime).toBeGreaterThan(3);

    until(game, () => game.view.screenTime >= 1);
    expect(game.view.screenTime).toBeCloseTo(1, 1);
  });

  it('열차로 다 걸어 들어간 뒤에 어두워진다', () => {
    const game = start();
    game.chooseDeck(FAR);
    game.callTrain();
    until(game, () => game.view.walk > 0);

    const walking = until(game, () => game.view.fade > 0);
    expect(game.view.walk).toBe(1);
    expect(walking).toBeGreaterThan(0.8);
    expect(walking).toBeLessThan(1.6);
  });

  it('움직임 줄이기 설정을 화면에 알려준다', () => {
    const game = start(() => 0.5, true);
    game.tick(FRAME);
    expect(game.view.calm).toBe(true);
    const lively = start();
    lively.tick(FRAME);
    expect(lively.view.calm).toBe(false);
  });
});

describe('역 뽑기', () => {
  it('브레이크를 당기는 시점은 결과를 바꾸지 않는다', () => {
    const results = [0, 0.4, 1.3, 2.7].map((wait) => {
      const game = rideWith(() => 0.42);
      const from = game.view.clock;
      until(game, () => game.view.clock - from >= wait);
      game.pullBrake();
      until(game, () => game.view.screen === 'arrive');
      return arrivedAt(game);
    });

    expect(new Set(results).size).toBe(1);
  });

  it('10초 동안 당기지 않으면 스스로 감속해 도착한다', () => {
    const game = rideWith(() => 0.42);
    const cruising = until(game, () => game.view.speed < CRUISE_SPEED);

    expect(cruising).toBeGreaterThan(8);
    expect(cruising).toBeLessThan(10);
    until(game, () => game.view.screen === 'arrive');
    expect(arrivedAt(game)).toBe(arrivedAt(arriveWith(() => 0.42)));
  });

  it('출발부터 멈출 때까지 전광판에는 몇 호선인지만 나오고, 멈춘 뒤에야 도착한 역을 알린다', () => {
    const game = start(() => 0.42);
    game.chooseDeck(FAR);
    game.callTrain();
    until(game, () => game.view.screen === 'ride');

    const shown = new Set<string>();
    until(game, () => {
      game.pullBrake();
      shown.add(game.view.led);
      return game.view.braking && game.view.speed === 0;
    });
    expect([...shown]).toEqual([game.view.line!.name]);
    until(game, () => game.view.screen === 'arrive');

    expect(game.view.led).toBe(`${arrivedAt(game)}입니다`);
    expect(game.view.message).toBe(`${game.view.line!.name} ${arrivedAt(game)}역에 도착했어요`);
  });

  it('창밖의 역명판에는 출발할 때부터 몇 호선인지만 나오고, 뽑힌 역에서만 역 이름이 나온다', () => {
    const game = start(() => 0.42);
    game.chooseDeck(FAR);
    game.callTrain();
    until(game, () => game.view.screen === 'ride');
    const seen = () => {
      const near = Math.round(game.view.pos / STATION_GAP);
      return [near - 1, near, near + 1].map((k) => game.signAt(k));
    };
    const hidden = { name: game.view.line!.name, previous: '', next: '' };
    until(game, () => {
      expect(seen()).toEqual([hidden, hidden, hidden]);
      return game.view.ready && game.view.screenTime > 4;
    });

    game.pullBrake();
    const signs = new Map<string, object>();
    until(game, () => {
      if (game.view.speed > 0) for (const sign of seen()) signs.set(sign.name, sign);
      return game.view.speed === 0;
    });
    const name = arrivedAt(game);
    expect([...signs.values()]).toEqual([hidden, { name, previous: '', next: '' }]);

    const stop = game.view.pos / STATION_GAP;
    const { stations, paths } = game.view.line!;
    const around = paths.flatMap(({ stops }) => {
      const at = stops.findIndex((station) => stations[station]!.name === name);
      return at < 0 ? [] : [stops[at - 1], stops[at + 1]].map((station) => stations[station!]!.name);
    });
    const { previous, next } = game.signAt(stop);
    expect([previous, next].toSorted()).toEqual(around.toSorted());
    expect(game.signAt(stop - 1)).toEqual(hidden);
  });

  it('서울역에 도착하면 "서울역역"이라고 하지 않는다', () => {
    const game = arriveWith(() => 0, stopsDeck(only('공항철도').slice(0, 1)));

    expect(game.view.message).toBe('공항철도 서울역에 도착했어요');
    // 종점이라 역명판에는 이웃 역이 하나만 있다.
    const sign = game.signAt(game.view.pos / STATION_GAP);
    expect([sign.previous, sign.next].filter(Boolean)).toEqual(['공덕']);
  });
});

describe('시간', () => {
  it('다른 앱에 다녀와도 그 자리에서 이어 달린다', () => {
    const game = rideWith(() => 0.42);
    const before = game.view.pos;
    game.tick(60);

    expect(game.view.pos - before).toBeLessThanOrEqual(CRUISE_SPEED * 0.05 + 1e-9);
  });
});

describe('움직임 줄이기', () => {
  it('달리지 않고 0.7초마다 다음 역으로 바뀐다', () => {
    const game = rideWith(() => 0.42, FAR, true);
    const places: number[] = [];
    until(game, () => {
      expect(game.view.speed).toBe(0);
      if (places.at(-1) !== game.view.pos) places.push(game.view.pos);
      return places.length === 6;
    });
    places.forEach((pos, i) => expect(pos).toBe(places[0]! + i * STATION_GAP));
    const last = game.view.clock;
    until(game, () => places.at(-1) !== game.view.pos);

    expect(game.view.clock - last).toBeCloseTo(0.7, 1);
  });

  it('브레이크를 누르면 바로 멈추고, 결과는 평소와 같다', () => {
    const game = rideWith(() => 0.42, FAR, true);
    game.pullBrake();
    expect(until(game, () => game.view.screen === 'arrive')).toBeLessThan(1);

    expect(arrivedAt(game)).toBe(arrivedAt(arriveWith(() => 0.42)));
  });

  it('누르지 않으면 10초 뒤에 스스로 도착한다', () => {
    const game = rideWith(() => 0.42, FAR, true);
    expect(until(game, () => game.view.screen === 'arrive')).toBeLessThan(11);
  });
});
