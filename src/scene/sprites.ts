import data from '../art/sheets.json';

/** 여러 장의 그림을 모은 한 장. frames는 [x, y, 보여줄 시간(ms)], tags는 동작마다 [처음, 끝] 장이다. */
export interface Sheet {
  width: number;
  height: number;
  source: string;
  tags: Record<string, number[]>;
  frames: number[][];
}

export type SheetName = keyof typeof data;
export const sheets: Record<SheetName, Sheet> = data;

function range(sheet: Sheet, tag: string): [number, number] {
  const found = sheet.tags[tag];
  if (!found) throw new Error(`없는 동작입니다: ${tag}`);
  return found as [number, number];
}

/** 동작 한 번에 걸리는 시간(초) */
export function secondsOf(sheet: Sheet, tag: string): number {
  const [from, to] = range(sheet, tag);
  return sheet.frames.slice(from, to + 1).reduce((sum, frame) => sum + frame[2]!, 0) / 1000;
}

/** 동작을 시작한 지 seconds초일 때 보여줄 장의 번호. 아직 시작하지 않았으면 첫 장이다. */
export function frameAt(sheet: Sheet, tag: string, seconds: number, once = false): number {
  const [from, to] = range(sheet, tag);
  const total = secondsOf(sheet, tag);
  if (once && seconds >= total) return to;

  let left = (Math.max(0, seconds) % total) * 1000;
  let index = from;
  while (index < to && left >= sheet.frames[index]![2]!) {
    left -= sheet.frames[index]![2]!;
    index++;
  }
  return index;
}
