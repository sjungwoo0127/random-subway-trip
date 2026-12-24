import { describe, expect, it, vi } from 'vitest';
import lines from '../data/lines.json';
import type { Place } from '../domain/place';
import { reachable } from '../domain/travel';
import type { Stop } from '../domain/types';
import { Departure } from './departure';

const CITY_HALL: Place = { lat: 37.5663, lon: 126.9779 };
const BUSAN: Place = { lat: 35.1796, lon: 129.0756 };
const line2 = lines.find(({ name }) => name === '2호선')!;
const gangnam = line2.stations.findIndex(({ name }) => name === '강남');

function start(locate: () => Promise<Place>) {
  const go = vi.fn<(stops: Stop[]) => void>();
  return { departure: new Departure(lines, locate, go), go };
}
const denied = () => Promise.reject(new Error('위치를 알 수 없습니다'));

describe('시간 고르기', () => {
  it('지금 위치에서 그 시간 안에 갈 수 있는 역들로 떠난다', async () => {
    const { departure, go } = start(async () => CITY_HALL);
    const leaving = departure.within(60);
    expect(departure.step).toBe('locating');
    await leaving;

    expect(go).toHaveBeenCalledExactlyOnceWith(reachable(lines, CITY_HALL, 60));
    expect(departure.step).toBe('time');
  });

  it('위치를 찾는 동안 다시 눌러도 한 번만 묻고, 처음 고른 시간으로 떠난다', async () => {
    const locate = vi.fn(async () => CITY_HALL);
    const { departure, go } = start(locate);
    await Promise.all([departure.within(30), departure.within(120)]);

    expect(locate).toHaveBeenCalledOnce();
    expect(go).toHaveBeenCalledExactlyOnceWith(reachable(lines, CITY_HALL, 30));
  });

  it('시간을 다시 고를 때마다 위치를 새로 확인한다', async () => {
    const places = [CITY_HALL, line2.stations[gangnam]!];
    const { departure, go } = start(async () => places.shift()!);
    await departure.within(30);
    await departure.within(30);

    expect(go).toHaveBeenLastCalledWith(reachable(lines, line2.stations[gangnam]!, 30));
  });
});

describe('출발역 고르기', () => {
  it('위치를 알 수 없으면 출발역을 묻고, 고른 역에서 처음 고른 시간 안에 갈 수 있는 역들로 떠난다', async () => {
    const { departure, go } = start(denied);
    await departure.within(30);
    expect(departure.step).toBe('station');
    expect(departure.note).toBe('지금 위치를 알 수 없어요.');
    expect(go).not.toHaveBeenCalled();

    departure.from({ line: line2, station: gangnam });
    expect(go).toHaveBeenCalledExactlyOnceWith(reachable(lines, line2.stations[gangnam]!, 30));
    expect(departure.step).toBe('time');
  });

  it('그 시간 안에 갈 수 있는 역이 없으면 까닭을 알리고 출발역을 묻는다', async () => {
    const { departure, go } = start(async () => BUSAN);
    await departure.within(120);

    expect(departure.step).toBe('station');
    expect(departure.note).toBe('그 시간 안에 갈 수 있는 역이 없어요.');
    expect(go).not.toHaveBeenCalled();
  });

  it('시간 고르기로 돌아갈 수 있다', async () => {
    const { departure, go } = start(denied);
    await departure.within(30);
    departure.back();

    expect(departure.step).toBe('time');
    expect(departure.note).toBe('');
    expect(go).not.toHaveBeenCalled();
  });
});
