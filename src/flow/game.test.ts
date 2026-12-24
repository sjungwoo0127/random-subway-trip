import { describe, expect, it } from 'vitest';
import lines from '../data/lines.json';
import { drawLine, drawStation } from '../domain/draw';
import { CRUISE_SPEED, STATION_GAP } from '../domain/motion';
import type { Range, Rng } from '../domain/types';
import { Game } from './game';

const FRAME = 1 / 60;

function start(rng: Rng = () => 0.5, reducedMotion = false): Game {
  return new Game(lines, rng, () => reducedMotion);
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

function rideWith(rng: Rng, range: Range = 'far', reducedMotion = false): Game {
  const game = start(rng, reducedMotion);
  game.chooseRange(range);
  game.callTrain();
  until(game, () => game.view.screen === 'pass');
  game.board();
  until(game, () => game.view.screen === 'ride' && game.view.ready);
  return game;
}

function arriveWith(rng: Rng, range: Range = 'far', reducedMotion = false): Game {
  const game = rideWith(rng, range, reducedMotion);
  game.pullBrake();
  until(game, () => game.view.screen === 'arrive');
  return game;
}

const arrivedAt = (game: Game) => game.stationAt(game.view.pos / STATION_GAP).name;

describe('화면 순서', () => {
  it('범위 고르기에서 시작해 도착까지 차례로 지나간다', () => {
    const game = start();
    const screens = [game.view.screen];
    const record = () => {
      if (screens.at(-1) !== game.view.screen) screens.push(game.view.screen);
      return game.view.ready;
    };

    game.chooseRange('near');
    record();
    game.callTrain();
    until(game, record);
    game.board();
    until(game, record);
    game.pullBrake();
    until(game, record);

    expect(screens).toEqual(['range', 'line', 'pass', 'ride', 'arrive']);
  });

  it.each(['near', 'far'] as const)('%s: 뽑힌 노선의 뽑힌 역 정중앙에 도착한다', (range) => {
    for (const value of [0, 0.21, 0.5, 0.77, 0.999]) {
      const rng = () => value;
      const line = drawLine(lines, range, rng);
      const station = line.stations[drawStation(line, range, rng)]!;
      const game = arriveWith(rng, range);

      expect(game.view.line).toBe(line);
      expect(game.view.pos % STATION_GAP).toBe(0);
      expect(arrivedAt(game)).toBe(station.name);
      if (range === 'near') expect(station.seoul).toBe(true);
    }
  });

  it('다시 뽑기는 같은 범위로 노선부터, 범위 바꾸기는 처음부터 시작한다', () => {
    const game = arriveWith(() => 0.999, 'near');
    game.redraw();
    expect(game.view).toMatchObject({ screen: 'line', ready: true, line: null, board: null });

    game.callTrain();
    until(game, () => game.view.screen === 'pass');
    expect(game.view.line?.name).toBe('9호선'); // 범위가 '멀리'로 바뀌었다면 마지막 노선인 에버라인이 나온다

    game.board();
    until(game, () => game.view.ready);
    game.pullBrake();
    until(game, () => game.view.screen === 'arrive');
    game.changeRange();
    expect(game.view).toMatchObject({ screen: 'range', ready: true });
  });
});

describe('입력', () => {
  it('진행 중에는 연타해도 다시 뽑지 않는다', () => {
    let draws = 0;
    const game = start(() => (draws++, 0.5));
    game.chooseRange('far');
    game.callTrain();
    const once = draws;
    game.callTrain();
    until(game, () => game.view.board !== null);
    game.callTrain();
    expect(draws).toBe(once);

    until(game, () => game.view.screen === 'pass');
    game.board();
    const boarded = draws;
    game.board();
    expect(draws).toBe(boarded);
  });

  it('그 화면의 버튼이 아니면 무시한다', () => {
    const game = start();
    game.callTrain();
    game.board();
    game.pullBrake();
    game.redraw();
    game.changeRange();
    game.tick(FRAME);
    expect(game.view.screen).toBe('range');

    game.chooseRange('near');
    game.chooseRange('far');
    game.board();
    game.redraw();
    game.changeRange();
    game.tick(FRAME);
    expect(game.view.screen).toBe('line');
  });

  it('최고 속도에 이르기 전에는 브레이크가 듣지 않는다', () => {
    const game = rideWith(() => 0.5);
    const early = start();
    early.chooseRange('far');
    early.callTrain();
    until(early, () => early.view.screen === 'pass');
    early.board();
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
    game.chooseRange('near');
    game.callTrain();
    const shown = new Set<string>();
    until(game, () => {
      if (game.view.board) shown.add(game.view.board.name);
      return game.view.line !== null;
    });

    expect(shown.size).toBeGreaterThan(5);
    expect(game.view.board).toBe(game.view.line);
    expect(game.view.line).toBe(drawLine(lines, 'near', () => 0.3));
    expect(game.view.message).toBe('3호선 열차가 들어와요');
  });
});

describe('폰 넘기기', () => {
  it('폰이 넘어가는 동안에도, 다 넘어간 뒤에도 탑승할 수 있다', () => {
    for (const wait of [0.5, 2]) {
      const game = start();
      game.chooseRange('near');
      game.callTrain();
      until(game, () => game.view.screen === 'pass');
      const from = game.view.clock;
      until(game, () => game.view.clock - from >= wait);
      if (wait === 2) expect(game.view.hand).toBe(1);
      else expect(game.view.hand).toBeLessThan(1);

      game.board();
      until(game, () => game.view.screen === 'ride');
      expect(game.view.led).toBe('출발합니다');
    }
  });
});

describe('동작에 쓰는 시간', () => {
  it('범위를 골라도 걸어 들어오던 시간은 이어지고, 다시 뽑으면 처음부터 센다', () => {
    const game = arriveWith(() => 0.5);
    game.redraw();
    expect(game.view.clock).toBe(0);

    const fresh = start();
    for (let i = 0; i < 30; i++) fresh.tick(FRAME);
    fresh.chooseRange('near');
    expect(fresh.view.clock).toBeCloseTo(0.5, 5);
  });

  it('화면이 바뀐 뒤의 시간과 노선이 정해진 뒤의 시간을 따로 센다', () => {
    const game = start();
    game.chooseRange('far');
    game.callTrain();
    until(game, () => game.view.line !== null);
    expect(game.view.lineTime).toBe(0);
    until(game, () => game.view.screen === 'pass');
    expect(game.view.screenTime).toBe(0);
    expect(game.view.lineTime).toBeGreaterThan(3);

    until(game, () => game.view.screenTime >= 1);
    expect(game.view.screenTime).toBeCloseTo(1, 1);
  });

  it('탑승을 누르면 열차로 다 걸어 들어간 뒤에 어두워진다', () => {
    const game = start();
    game.chooseRange('far');
    game.callTrain();
    until(game, () => game.view.screen === 'pass');
    game.board();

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

  it('브레이크를 당겨도 창밖에 보이는 역의 이름은 바뀌지 않는다', () => {
    const game = rideWith(() => 0.42);
    const here = Math.round(game.view.pos / STATION_GAP);
    const before = game.stationAt(here);
    game.pullBrake();

    expect(game.stationAt(here).name).toBe(before.name);
  });

  it('멈추기 전 마지막 여섯 역은 실제로 이웃한 역이다', () => {
    const game = arriveWith(() => 0.42);
    const line = game.view.line!;
    const stop = game.view.pos / STATION_GAP;
    const pairs = line.paths.flatMap(({ stops, loop }) =>
      stops.map((s, i) => [s, stops[i + 1] ?? (loop ? stops[0] : s)].map((n) => line.stations[n!]!.name).toSorted().join()),
    );

    for (let k = stop - 6; k < stop; k++) {
      expect(pairs).toContain([game.stationAt(k).name, game.stationAt(k + 1).name].toSorted().join());
    }
  });

  it('멈출 때까지 전광판에 역 이름이 나오지 않고, 멈춘 뒤에야 도착한 역을 알린다', () => {
    const game = start(() => 0.42);
    game.chooseRange('far');
    game.callTrain();
    until(game, () => game.view.screen === 'pass');
    game.board();
    until(game, () => game.view.screen === 'ride');

    const shown = new Set<string>();
    until(game, () => {
      game.pullBrake();
      shown.add(game.view.led);
      return game.view.braking && game.view.speed === 0;
    });
    expect([...shown]).toEqual(['출발합니다', '어디서 내릴까?']);
    until(game, () => game.view.screen === 'arrive');

    expect(game.view.led).toBe(`${arrivedAt(game)}입니다`);
    expect(game.view.message).toBe(`${game.view.line!.name} ${arrivedAt(game)}역에 도착했어요`);
  });

  it('창밖의 역명판은 뽑힌 역에만 이름이 있고, 이웃 역은 멈춘 뒤에 나타난다', () => {
    const game = rideWith(() => 0.42);
    const seen = () => {
      const near = Math.round(game.view.pos / STATION_GAP);
      return [near - 1, near, near + 1].map((k) => game.signAt(k));
    };
    const hidden = { name: '?', previous: '', next: '' };
    for (let i = 0; i < 60; i++) {
      game.tick(FRAME);
      expect(seen()).toEqual([hidden, hidden, hidden]);
    }

    game.pullBrake();
    const signs = new Map<string, object>();
    until(game, () => {
      if (game.view.speed > 0) for (const sign of seen()) signs.set(sign.name, sign);
      return game.view.speed === 0;
    });
    const name = arrivedAt(game);
    expect([...signs.values()]).toEqual([hidden, { name, previous: '', next: '' }]);

    const stop = game.view.pos / STATION_GAP;
    expect(game.signAt(stop)).toEqual(game.stationAt(stop));
    expect(game.signAt(stop).previous).not.toBe('');
    expect(game.signAt(stop - 1)).toEqual(hidden);
  });

  it('서울역에 도착하면 "서울역역"이라고 하지 않는다', () => {
    const airport = lines.find(({ name }) => name === '공항철도')!;
    const values = [(lines.indexOf(airport) + 0.5) / lines.length, 0]; // 노선, 역 순서
    let i = 0;
    const game = arriveWith(() => values[i++] ?? 0);

    expect(game.view.message).toBe('공항철도 서울역에 도착했어요');
    // 종점이라 역명판에는 이웃 역이 하나만 있다.
    const sign = game.stationAt(game.view.pos / STATION_GAP);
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
    const game = rideWith(() => 0.42, 'far', true);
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
    const game = rideWith(() => 0.42, 'far', true);
    game.pullBrake();
    expect(until(game, () => game.view.screen === 'arrive')).toBeLessThan(1);

    expect(arrivedAt(game)).toBe(arrivedAt(arriveWith(() => 0.42)));
  });

  it('누르지 않으면 10초 뒤에 스스로 도착한다', () => {
    const game = rideWith(() => 0.42, 'far', true);
    expect(until(game, () => game.view.screen === 'arrive')).toBeLessThan(11);
  });
});
