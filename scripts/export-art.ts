/** `art/`의 Aseprite 원본을 화면에서 쓸 그림(`src/art`)으로 내보낸다. Aseprite가 설치된 컴퓨터에서만 돌린다. */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const ASEPRITE = process.env.ASEPRITE ?? '/Applications/Aseprite.app/Contents/MacOS/aseprite';

interface Exported {
  frames: { frame: { x: number; y: number }; sourceSize: { w: number; h: number }; duration: number }[];
  meta: { frameTags: { name: string; from: number; to: number }[] };
}

const work = mkdtempSync(join(tmpdir(), 'art-'));
const sheets: Record<string, object> = {};
for (const file of readdirSync('art').filter((name) => name.endsWith('.aseprite')).toSorted()) {
  const name = file.replace('.aseprite', '');
  const data = join(work, `${name}.json`);
  execFileSync(
    ASEPRITE,
    ['-b', `art/${file}`, '--sheet-type', 'horizontal', '--sheet', `src/art/${name}.png`,
      '--data', data, '--format', 'json-array', '--list-tags'],
    { stdio: ['ignore', 'ignore', 'inherit'], timeout: 20_000 },
  );
  const { frames, meta } = JSON.parse(readFileSync(data, 'utf8')) as Exported;
  sheets[name] = {
    width: frames[0]!.sourceSize.w,
    height: frames[0]!.sourceSize.h,
    source: createHash('sha256').update(readFileSync(`art/${file}`)).digest('hex'),
    tags: Object.fromEntries(meta.frameTags.map((tag) => [tag.name, [tag.from, tag.to]])),
    frames: frames.map(({ frame, duration }) => [frame.x, frame.y, duration]),
  };
}
rmSync(work, { recursive: true });
execFileSync(ASEPRITE, ['-b', 'art/icon.aseprite', '--scale', '6', '--save-as', 'public/icon.png'], { timeout: 20_000 });
writeFileSync('src/art/sheets.json', `${JSON.stringify(sheets)}\n`);
console.log(`그림 ${Object.keys(sheets).length}개를 내보냈습니다.`);
