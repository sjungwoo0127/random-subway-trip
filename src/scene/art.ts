import { mix } from './color';
import { type SheetName, sheets } from './sprites';

const files = import.meta.glob<string>('../art/*.png', { eager: true, query: '?inline', import: 'default' });

/** 원본에서 분홍 계열로 칠한 자리는 노선 색으로 바꿔 그린다. */
const LINE_COLORS: [string, (color: string) => string][] = [
  ['255,0,255', (color) => color],
  ['176,0,176', (color) => mix(color, '#2a2038', 0.35)],
  ['255,128,255', (color) => mix(color, '#ffffff', 0.45)],
];

export type Picture = CanvasImageSource;

/** 도트 그림 모음. 노선 색을 입힌 그림은 한 번 만들어 다시 쓴다. */
export class Art {
  private readonly images: Record<string, HTMLImageElement>;
  private readonly painted = new Map<string, Picture>();

  private constructor(images: Record<string, HTMLImageElement>) {
    this.images = images;
  }

  static async load(): Promise<Art> {
    const names = Object.keys(sheets);
    const images = await Promise.all(
      names.map(async (name) => {
        const image = new Image();
        image.src = files[`../art/${name}.png`]!;
        await image.decode();
        return image;
      }),
    );
    return new Art(Object.fromEntries(names.map((name, i) => [name, images[i]!])));
  }

  picture(name: SheetName, color?: string): Picture {
    const image = this.images[name]!;
    if (!color) return image;
    const key = `${name}${color}`;
    const ready = this.painted.get(key) ?? recolor(image, color);
    this.painted.set(key, ready);
    return ready;
  }
}

function recolor(image: HTMLImageElement, color: string): Picture {
  const canvas = document.createElement('canvas');
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const pen = canvas.getContext('2d', { willReadFrequently: true })!;
  pen.drawImage(image, 0, 0);

  const colors = new Map(LINE_COLORS.map(([from, to]) => {
    const hex = to(color);
    return [from, [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))];
  }));
  const pixels = pen.getImageData(0, 0, canvas.width, canvas.height);
  for (let i = 0; i < pixels.data.length; i += 4) {
    const found = colors.get(`${pixels.data[i]},${pixels.data[i + 1]},${pixels.data[i + 2]}`);
    if (found) pixels.data.set(found, i);
  }
  pen.putImageData(pixels, 0, 0);
  return canvas;
}
