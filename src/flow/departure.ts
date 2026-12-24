import type { Place } from '../domain/place';
import { reachable } from '../domain/travel';
import type { Line, Stop } from '../domain/types';

/** 떠나기 전의 준비: 시간을 고르고, 출발하는 곳을 알아내, 갈 수 있는 역들을 정한다. */
export class Departure {
  step: 'time' | 'locating' | 'station' = 'time';
  /** 출발역을 직접 골라야 하는 까닭 */
  note = '';

  private readonly lines: Line[];
  private readonly locate: () => Promise<Place>;
  private readonly go: (stops: Stop[]) => void;
  private minutes = 0;

  constructor(lines: Line[], locate: () => Promise<Place>, go: (stops: Stop[]) => void) {
    this.lines = lines;
    this.locate = locate;
    this.go = go;
  }

  /** 지금 위치에서 이 시간 안에 갈 수 있는 역들로 떠난다. */
  async within(minutes: number): Promise<void> {
    if (this.step !== 'time') return;
    this.minutes = minutes;
    this.step = 'locating';
    let place: Place;
    try {
      place = await this.locate();
    } catch {
      this.ask('지금 위치를 알 수 없어요.');
      return;
    }
    this.leave(place);
  }

  /** 직접 고른 역에서 출발한다. */
  from({ line, station }: Stop): void {
    this.leave(line.stations[station]!);
  }

  back(): void {
    this.step = 'time';
    this.note = '';
  }

  private leave(place: Place): void {
    const stops = reachable(this.lines, place, this.minutes);
    if (stops.length === 0) return this.ask('그 시간 안에 갈 수 있는 역이 없어요.');
    this.back();
    this.go(stops);
  }

  private ask(note: string): void {
    this.step = 'station';
    this.note = note;
  }
}
