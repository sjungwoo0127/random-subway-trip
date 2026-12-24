import { inflateRawSync } from 'node:zlib';

/** 엑셀 파일(xlsx)의 첫 시트를 읽어, 행마다 열 이름(A, B, ...)과 값을 돌려준다. */
export function readSheet(file: Buffer): Record<string, string>[] {
  const entries = unzip(file);
  const shared = [...text(entries, 'xl/sharedStrings.xml').matchAll(/<si>(.*?)<\/si>/gs)].map(([, si]) => plain(si!));

  return [...text(entries, 'xl/worksheets/sheet1.xml').matchAll(/<row[^>]*>(.*?)<\/row>/gs)].map(([, row]) => {
    const cells: Record<string, string> = {};
    for (const [, attributes, body] of row!.matchAll(/<c ([^>]*?)(?:\/>|>(.*?)<\/c>)/gs)) {
      const column = /r="([A-Z]+)/.exec(attributes!)![1]!;
      const value = /<v>(.*?)<\/v>/s.exec(body ?? '')?.[1];
      if (value === undefined) cells[column] = plain(body ?? '');
      else cells[column] = attributes!.includes('t="s"') ? shared[Number(value)]! : decode(value);
    }
    return cells;
  });
}

function text(entries: Map<string, Buffer>, name: string): string {
  const entry = entries.get(name);
  if (!entry) throw new Error(`엑셀 파일에 ${name}이 없습니다`);
  return entry.toString('utf8');
}

/** `<t>` 안의 글자만 모은다. 한 칸의 글자가 여러 조각으로 나뉘어 있기도 하다. */
function plain(xml: string): string {
  return [...xml.matchAll(/<t[^>]*>(.*?)<\/t>/gs)].map(([, t]) => decode(t!)).join('');
}

function decode(xml: string): string {
  const named: Record<string, string> = { lt: '<', gt: '>', quot: '"', apos: "'", amp: '&' };
  return xml.replace(/&(?:#(\d+)|#x([0-9a-f]+)|(\w+));/gi, (whole, decimal, hex, name) => {
    if (decimal) return String.fromCodePoint(Number(decimal));
    if (hex) return String.fromCodePoint(parseInt(hex, 16));
    return named[name] ?? whole;
  });
}

/** 압축 파일 끝에 있는 목록을 따라가며 파일을 하나씩 푼다. */
function unzip(file: Buffer): Map<string, Buffer> {
  const entries = new Map<string, Buffer>();
  const end = file.lastIndexOf(Buffer.from('PK\x05\x06', 'latin1'));
  if (end < 0) throw new Error('엑셀 파일이 아닙니다');

  let at = file.readUInt32LE(end + 16);
  for (let left = file.readUInt16LE(end + 10); left > 0; left--) {
    const method = file.readUInt16LE(at + 10);
    const size = file.readUInt32LE(at + 20);
    const nameLength = file.readUInt16LE(at + 28);
    const header = file.readUInt32LE(at + 42);
    const name = file.toString('utf8', at + 46, at + 46 + nameLength);
    const start = header + 30 + file.readUInt16LE(header + 26) + file.readUInt16LE(header + 28);
    const body = file.subarray(start, start + size);
    entries.set(name, method === 0 ? body : inflateRawSync(body));
    at += 46 + nameLength + file.readUInt16LE(at + 30) + file.readUInt16LE(at + 32);
  }
  return entries;
}
