import { drawLine, drawStation, linesIn } from '../domain/draw';
import { accelerate, brakeAt, type BrakePlan, CRUISE_SPEED, planBrake, STATION_GAP } from '../domain/motion';
import { planRoute } from '../domain/route';
import type { Line, Range, Rng } from '../domain/types';
import { clamp, settle, smooth, Timeline } from './timeline';
import { initialView, type Screen, type View } from './view';

/** 역명판에 적힌 이름. 가렸거나 종점이면 이웃 역이 빈 글자다. */
export interface Sign {
  name: string;
  previous: string;
  next: string;
}

/** 이보다 오래 멈춰 있었으면(다른 앱에 다녀오는 등) 그동안은 흐르지 않은 것으로 친다. */
const LONGEST_FRAME = 0.05;
const AUTO_BRAKE_SECONDS = 10;
const BOARD_TURNS = 22;
/** 움직임 줄이기 설정에서 다음 역으로 바뀌는 간격 */
const CALM_SECONDS = 0.7;

/** 다섯 화면의 진행. 화면과 시계를 모르고, `tick`으로 시간을 받는다. */
export class Game {
  view: View = initialView('range');

  private readonly lines: Line[];
  private readonly rng: Rng;
  private readonly reducedMotion: () => boolean;
  private readonly timeline: Timeline;

  private range: Range = 'near';
  private riding = false;
  private rideTime = 0;
  private calmTime = 0;
  private brake: { plan: BrakePlan; time: number } | null = null;
  /** 뽑힌 역(0)과 그 앞뒤 역의 번호를 알려준다. */
  private route!: (k: number) => number;
  /** 멈출 역이 출발한 뒤 몇 번째인가. 브레이크를 당기면 정해진다. */
  private stop = 0;

  constructor(lines: Line[], rng: Rng, reducedMotion: () => boolean) {
    this.lines = lines;
    this.rng = rng;
    this.reducedMotion = reducedMotion;
    this.timeline = new Timeline(reducedMotion);
  }

  chooseRange(range: Range): void {
    if (!this.accepts('range')) return;
    this.range = range;
    const { clock } = this.view;
    this.enter('line');
    this.view.clock = clock; // 걸어 들어오는 중이었다면 그대로 이어서 걷는다.
  }

  callTrain(): void {
    if (!this.accepts('line')) return;
    const { view } = this;
    view.ready = false;

    const line = drawLine(this.lines, this.range, this.rng);
    const pool = linesIn(this.lines, this.range);
    const last = pool.indexOf(line) + BOARD_TURNS * pool.length;

    this.timeline.play(
      {
        seconds: 3.4,
        move: (p) => {
          const turned = (1 - (1 - p) ** 2.6) * BOARD_TURNS;
          view.board = pool[(last - BOARD_TURNS + Math.round(turned)) % pool.length]!;
          view.flip = p === 1 ? 0 : turned % 1;
        },
        end: () => {
          view.line = line;
          view.message = `${line.name} 열차가 들어와요`;
        },
      },
      { seconds: 0.45 },
      { seconds: 2.8, move: (p) => (view.train = settle(p)) },
      { seconds: 0.6, move: (p) => (view.trainDoor = smooth(p)) },
      {
        seconds: 0.35,
        end: () => {
          view.screen = 'pass';
          view.ready = true;
        },
      },
      { seconds: 1.1, move: (p) => (view.hand = smooth(p)) },
    );
  }

  board(): void {
    if (!this.accepts('pass')) return;
    const { view } = this;
    const line = view.line!;
    view.ready = false;

    const station = drawStation(line, this.range, this.rng);
    this.route = planRoute(line, station, this.rng);

    this.timeline.play(
      { seconds: 1.15, move: (p) => (view.walk = p) },
      { seconds: 0.28, move: (p) => (view.fade = p), end: () => this.depart() },
      { seconds: 0.28, move: (p) => (view.fade = 1 - p) },
    );
  }

  pullBrake(): void {
    if (this.accepts('ride')) this.startBraking();
  }

  redraw(): void {
    if (this.accepts('arrive')) this.enter('line');
  }

  changeRange(): void {
    if (this.accepts('arrive')) this.enter('range');
  }

  tick(seconds: number): void {
    const dt = Math.min(seconds, LONGEST_FRAME);
    const { screen, line } = this.view;
    this.view.calm = this.reducedMotion();
    this.view.clock += dt;
    this.timeline.tick(dt);
    this.view.screenTime = this.view.screen === screen ? this.view.screenTime + dt : 0;
    if (line) this.view.lineTime += dt;
    if (this.view.screen === 'ride' && this.riding) this.ride(dt);
  }

  /**
   * 지금 창밖에 보여줄 k번째 역명판. 멈추기 전에 결과를 짐작하지 못하도록 뽑힌 역이 아니면 이름을 가리고,
   * 뽑힌 역도 이웃 역은 멈춘 뒤에 보여준다.
   */
  signAt(k: number): Sign {
    const { braking, speed, line } = this.view;
    if (!braking || k !== this.stop) return { name: '?', previous: '', next: '' };

    const nameAt = (i: number) => line!.stations[this.route(i)]!.name;
    const name = nameAt(0);
    if (speed > 0) return { name, previous: '', next: '' };

    const [previous, next] = [nameAt(-1), nameAt(1)];
    // 종점에서 되돌아오면 앞뒤가 같은 역이다. 역명판에는 하나만 적는다.
    return { name, previous, next: next === previous ? '' : next };
  }

  private accepts(screen: Screen): boolean {
    return this.view.screen === screen && this.view.ready;
  }

  private enter(screen: Screen): void {
    this.timeline.play();
    this.brake = null;
    this.view = initialView(screen);
  }

  private depart(): void {
    const { view } = this;
    view.screen = 'ride';
    view.pos = this.reducedMotion() ? STATION_GAP : STATION_GAP / 2;
    view.led = '출발합니다';
    this.riding = true;
    this.rideTime = 0;
    this.calmTime = 0;
  }

  private startBraking(): void {
    const { view } = this;
    view.ready = false;
    view.braking = true;

    if (this.reducedMotion()) {
      this.stop = Math.round(view.pos / STATION_GAP) + 1;
      this.stopAt(this.stop);
      return;
    }
    const plan = planBrake(view.pos, view.speed);
    this.brake = { plan, time: 0 };
    this.stop = plan.stop;
  }

  private ride(dt: number): void {
    this.rideTime += dt;
    if (this.brake) this.slowDown(this.brake, dt);
    else if (this.rideTime >= AUTO_BRAKE_SECONDS) this.startBraking();
    else if (this.reducedMotion()) this.rideCalmly(dt);
    else this.speedUp(dt);
  }

  private speedUp(dt: number): void {
    const { view } = this;
    view.speed = accelerate(view.speed, dt);
    view.pos += view.speed * dt;
    view.ready = view.speed === CRUISE_SPEED;
    view.lean = view.ready ? view.lean * 0.94 : -0.1;
    if (this.rideTime > 1) view.led = '어디서 내릴까?';
  }

  private slowDown(brake: { plan: BrakePlan; time: number }, dt: number): void {
    const { view } = this;
    brake.time += dt;
    const { pos, speed, done } = brakeAt(brake.plan, brake.time);
    view.pos = pos;
    view.speed = speed;
    view.lean = 0.12 * Math.min(1, brake.time * 2) * (speed / CRUISE_SPEED + 0.15);
    if (done) this.stopAt(brake.plan.stop);
  }

  /** 질주하는 대신 역을 하나씩 바꿔 보여준다. */
  private rideCalmly(dt: number): void {
    const { view } = this;
    view.ready = true;
    this.calmTime += dt;
    if (this.calmTime < CALM_SECONDS) return;
    this.calmTime -= CALM_SECONDS;
    view.pos += STATION_GAP;
    view.led = '어디서 내릴까?';
  }

  private stopAt(stop: number): void {
    const { view } = this;
    this.riding = false;
    this.brake = null;
    view.pos = stop * STATION_GAP;
    view.speed = 0;
    const { name } = this.signAt(stop);

    this.timeline.play(
      {
        seconds: 0.75,
        move: (p) => {
          const shake = Math.sin(p * 13) * (1 - p) ** 2;
          view.jolt = shake * 6;
          view.lean = shake * 0.09;
        },
        end: () => (view.led = `${name}입니다`),
      },
      { seconds: 0.45 },
      {
        seconds: 1.85,
        move: (p) => {
          view.door = smooth(clamp((p * 1.85) / 1.2));
          view.camera = smooth(clamp((p * 1.85 - 0.55) / 1.3));
        },
        end: () => {
          view.screen = 'arrive';
          view.ready = true;
          view.message = `${view.line!.name} ${name.endsWith('역') ? name : `${name}역`}에 도착했어요`;
        },
      },
    );
  }
}
