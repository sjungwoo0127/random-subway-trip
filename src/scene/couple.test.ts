import { describe, expect, it } from 'vitest';
import lines from '../data/lines.json';
import { Game } from '../flow/game';
import type { View } from '../flow/view';
import { couple, type Pose } from './couple';
import { sheets } from './sprites';

const FRAME = 1 / 60;
type Moment = { view: View; one: Pose; two: Pose };

/** 처음부터 도착하고 몇 초 뒤까지 진행하며 매 순간의 두 사람을 기록한다. */
function record(reducedMotion = false): Moment[] {
  const game = new Game(lines, () => 0.5, () => reducedMotion);
  const moments: Moment[] = [];
  const play = (done: (view: View) => boolean) => {
    for (let i = 0; i < 60 * 40 && !done(game.view); i++) {
      game.tick(FRAME);
      const [one, two] = couple(game.view);
      moments.push({ view: { ...game.view }, one, two });
    }
  };

  play((view) => view.clock > 1);
  game.chooseRange('far');
  play((view) => view.clock > 4);
  game.callTrain();
  play((view) => view.screen === 'pass' && view.screenTime > 2);
  game.board();
  play((view) => view.screen === 'ride' && view.ready && view.screenTime > 3);
  game.pullBrake();
  play((view) => view.screen === 'arrive' && view.screenTime > 5);
  return moments;
}

const moments = record();
const find = (when: (view: View) => boolean) => moments.find(({ view }) => when(view))!;

describe('두 사람의 동작', () => {
  it('화면 밖에서 나란히 걸어 들어와, 한 사람이 폰을 들고 선다', () => {
    const first = moments[0]!;
    expect([first.one.tag, first.two.tag]).toEqual(['walk', 'walk']);
    expect(first.two.x).toBeLessThan(-80);
    expect(first.one.x).toBeLessThan(first.two.x);

    const settled = find((view) => view.clock > 3);
    expect([settled.one.tag, settled.two.tag]).toEqual(['phone', 'stand']);
    expect(settled.one.x).toBeLessThan(0);
    expect(settled.two.x).toBe(-settled.one.x);
  });

  it('노선이 정해지면 둘 다 폴짝 뛴다', () => {
    const { one, two } = find((view) => view.lineTime > 0.1);
    expect([one.tag, two.tag]).toEqual(['hop', 'hop']);
    expect(one.time).toBeLessThan(0.2);
  });

  it('마주 보고 폰을 건네면, 다른 사람이 폰을 든다', () => {
    const giving = find((view) => view.hand > 0.3);
    expect([giving.one.tag, giving.two.tag]).toEqual(['give', 'give']);
    expect([giving.one.flip, giving.two.flip]).toEqual([false, true]);

    const given = find((view) => view.hand === 1);
    expect([given.one.tag, given.two.tag]).toEqual(['stand', 'phone']);
  });

  it('탑승하면 뒤돌아 열린 문 안으로 들어간다', () => {
    const walking = find((view) => view.walk > 0.5);
    expect([walking.one.tag, walking.two.tag]).toEqual(['leave', 'leave']);
    const inside = find((view) => view.walk === 1);
    for (const { x, y } of [inside.one, inside.two]) {
      expect(Math.abs(x)).toBeLessThan(12);
      expect(y).toBeLessThan(170);
    }
  });

  it('달리는 동안 창밖을 보고, 도착하면 돌아서서 기뻐한다', () => {
    const riding = find((view) => view.screen === 'ride' && view.ready);
    expect([riding.one.tag, riding.two.tag]).toEqual(['back', 'back']);
    expect(find((view) => view.camera > 0.5).one.tag).toBe('leave');

    const cheering = find((view) => view.screen === 'arrive' && view.screenTime > 0.3);
    expect([cheering.one.tag, cheering.two.tag]).toEqual(['cheer', 'cheer']);
    expect(moments.at(-1)!.one.tag).toBe('happy');
  });

  it('갑자기 다른 자리로 튀지 않는다', () => {
    moments.slice(1).forEach((now, i) => {
      const before = moments[i]!;
      if (before.view.screen !== now.view.screen && now.view.screen === 'ride') return; // 어두울 때 장면이 바뀐다.
      for (const who of ['one', 'two'] as const) {
        expect(Math.abs(now[who].x - before[who].x), `${now.view.screen} ${now.view.clock}`).toBeLessThan(2);
        expect(Math.abs(now[who].y - before[who].y), `${now.view.screen} ${now.view.clock}`).toBeLessThan(2);
      }
    });
  });

  it('그려 둔 동작만 부른다', () => {
    for (const { one, two } of moments) {
      expect(sheets.one.tags).toHaveProperty(one.tag);
      expect(sheets.two.tags).toHaveProperty(two.tag);
    }
  });

  it('움직임 줄이기 설정에서는 걷거나 뛰지 않고 제자리에 선다', () => {
    const calm = record(true);
    const tags = new Set(calm.flatMap(({ one, two }) => [one.tag, two.tag]));
    expect([...tags].toSorted()).toEqual(['back', 'happy', 'phone', 'stand']);
    expect(calm.every(({ one, two }) => one.time === 0 && two.time === 0)).toBe(true);
  });
});
