import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { Line } from '../src/domain/types';
import { type Excluded, type OfficialRow, type OrderedLine, reconcile } from './stations.ts';
import { readSheet } from './xlsx.ts';

const file = (path: string) => fileURLToPath(new URL(`../${path}`, import.meta.url));
const json = (path: string) => JSON.parse(readFileSync(file(path), 'utf8'));

export const OUTPUT = file('src/data/lines.json');

export interface Inputs {
  order: OrderedLine[];
  rows: OfficialRow[];
  excluded: Excluded[];
}

/** 천안·아산에서 연천까지, 인천공항에서 춘천까지를 감싸는 범위 */
const inMetropolitanArea = ({ lat, lon }: OfficialRow) => lat > 36.7 && lat < 38.3 && lon > 126.3 && lon < 128;

export function loadInputs(): Inputs {
  const [, ...sheet] = readSheet(readFileSync(file('data/source/stations-2026-12-22.xlsx')));
  const rows = sheet.map((cells): OfficialRow => ({
    key: `${cells.C}:${cells.A}`,
    name: cells.B!,
    address: cells.M!.trim(),
    lat: Number(cells.J),
    lon: Number(cells.K),
  }));
  return {
    order: json('data/line-order.json'),
    rows: rows.filter(inMetropolitanArea),
    excluded: json('data/excluded.json'),
  };
}

export function build({ order, rows, excluded }: Inputs): { lines: Line[]; problems: string[] } {
  return reconcile(order, rows, excluded);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { lines, problems } = build(loadInputs());
  const output = `[\n${lines.map((line) => JSON.stringify(line)).join(',\n')}\n]\n`;

  if (problems.length > 0) {
    console.error(`역 데이터가 어긋납니다 (${problems.length}건)\n${problems.map((p) => `- ${p}`).join('\n')}`);
    process.exitCode = 1;
  } else if (process.argv.includes('--check')) {
    const same = readFileSync(OUTPUT, 'utf8') === output;
    console.log(same ? `역 데이터 확인: ${lines.length}개 노선` : 'lines.json이 낡았습니다. npm run data를 돌리세요');
    process.exitCode = same ? 0 : 1;
  } else {
    writeFileSync(OUTPUT, output);
    console.log(`역 데이터 생성: ${lines.length}개 노선`);
  }
}
