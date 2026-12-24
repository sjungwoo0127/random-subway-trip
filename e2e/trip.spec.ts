import { expect, type Page, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { drawLine, drawStation } from '../src/domain/draw';
import type { Line, Range } from '../src/domain/types';

const lines: Line[] = JSON.parse(readFileSync('src/data/lines.json', 'utf8'));

/** 브라우저의 난수를 고정해, 무엇이 뽑혀야 하는지 미리 알 수 있게 한다. */
async function open(page: Page, luck: number): Promise<string[]> {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()));
  page.on('requestfailed', (request) => errors.push(`불러오지 못함: ${request.url()}`));
  await page.addInitScript((value) => {
    crypto.getRandomValues = (array) => {
      (array as unknown as Uint32Array).fill(Math.floor(value * 2 ** 32));
      return array;
    };
  }, luck);
  await page.goto('./');
  return errors;
}

function expected(range: Range, luck: number): string {
  const line = drawLine(lines, range, () => luck);
  const { name } = line.stations[drawStation(line, range, () => luck)]!;
  return `${line.name} ${name.endsWith('역') ? name : `${name}역`}에 도착했어요`;
}

const button = (page: Page, name: string) => page.getByRole('button', { name });

async function rideToArrival(page: Page, range: '가볍게' | '멀리'): Promise<void> {
  await button(page, range).click();
  await button(page, '열차 부르기').click();
  await button(page, '탑승').click({ timeout: 15_000 });
  await expect(button(page, '브레이크')).toBeEnabled({ timeout: 10_000 });
  await button(page, '브레이크').click();
  await expect(button(page, '다시 뽑기')).toBeVisible({ timeout: 20_000 });
}

/** 보이는 버튼이 모두 화면 안에 있고, 손가락으로 누를 만큼 크다. */
async function expectButtonsFit(page: Page): Promise<void> {
  const { width, height } = page.viewportSize()!;
  for (const box of await Promise.all((await page.getByRole('button').all()).map((b) => b.boundingBox()))) {
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.y).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(width);
    expect(box!.y + box!.height).toBeLessThanOrEqual(height);
    expect(Math.min(box!.width, box!.height)).toBeGreaterThanOrEqual(44);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

for (const [range, name, luck] of [['near', '가볍게', 0.31], ['far', '멀리', 0.72]] as const) {
  test(`${name}: 처음부터 도착까지 가고, 뽑힌 역에 도착한다`, async ({ page }) => {
    const errors = await open(page, luck);
    await expectButtonsFit(page);
    await rideToArrival(page, name);

    await expect(page.getByRole('status')).toHaveText(expected(range, luck));
    await expectButtonsFit(page);

    await button(page, '다시 뽑기').click();
    await expect(button(page, '열차 부르기')).toBeVisible();
    expect(errors).toEqual([]);
  });
}

test('버튼은 화면이 떠오르는 어느 순간에도 누를 만큼 크다', async ({ page }) => {
  await open(page, 0.5);
  const sizes = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('[data-screen]')].flatMap((section, _, all) => {
      for (const other of all) other.hidden = other !== section;
      const [rise] = section.getAnimations();
      rise!.pause();
      return Array.from({ length: 101 }, (_unused, i) => {
        rise!.currentTime = i * 4;
        return [...section.querySelectorAll('button')].map((element) => {
          const { width, height } = element.getBoundingClientRect();
          return { label: element.textContent!.trim(), size: Math.min(width, height) };
        });
      }).flat();
    }),
  );

  expect(sizes).toHaveLength(7 * 101);
  expect(sizes.filter(({ size }) => size < 44)).toEqual([]);
});

test('브레이크를 아래로 끌어당겨도 멈추고, 범위 바꾸기로 처음에 돌아간다', async ({ page }) => {
  await open(page, 0.5);
  await button(page, '가볍게').click();
  await button(page, '열차 부르기').click();
  await button(page, '탑승').click({ timeout: 15_000 });
  // 걸어 들어가는 동안 눌러도 소용없는 버튼을 남겨두지 않는다.
  await expect(button(page, '탑승')).toBeHidden({ timeout: 500 });
  const brake = button(page, '브레이크');
  await expect(brake).toBeEnabled({ timeout: 10_000 });

  const box = (await brake.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + 20);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2, box.y + 80, { steps: 5 });
  await expect(brake).toBeDisabled();
  await page.mouse.up();

  await button(page, '범위 바꾸기').click({ timeout: 20_000 });
  await expect(button(page, '가볍게')).toBeVisible();
});

test('키보드만으로 도착까지 간다', async ({ page, browserName }) => {
  test.skip(browserName === 'webkit', '사파리는 기본 설정에서 Tab으로 버튼에 가지 않는다');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, 0.5);

  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  for (const name of ['열차 부르기', '탑승', '브레이크', '다시 뽑기']) {
    await expect(button(page, name)).toBeFocused({ timeout: 10_000 });
    await page.keyboard.press(name === '브레이크' ? 'Space' : 'Enter');
  }
  await expect(button(page, '열차 부르기')).toBeFocused();
});

test('움직임 줄이기 설정이면 빠르게 도착한다', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, 0.72);
  const started = Date.now();
  await rideToArrival(page, '멀리');

  expect(Date.now() - started).toBeLessThan(8_000);
  await expect(page.getByRole('status')).toHaveText(expected('far', 0.72));
});

test('가만히 있어도 그림이 살아 움직이고, 움직임 줄이기 설정이면 멈춘다', async ({ page }) => {
  const picture = () => page.locator('canvas').evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL());
  await open(page, 0.5);
  await page.waitForTimeout(2_000); // 걸어 들어오는 동작이 끝난 뒤
  const seen = new Set<string>();
  for (let i = 0; i < 8; i++) {
    seen.add(await picture());
    await page.waitForTimeout(250);
  }
  expect(seen.size).toBeGreaterThanOrEqual(4);

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.waitForTimeout(200);
  const still = await picture();
  await page.waitForTimeout(1_000);
  expect(await picture()).toBe(still);
});

test('그림이 비어 있지 않고, 화면 크기가 바뀌어도 다시 채운다', async ({ page }) => {
  await open(page, 0.5);
  const corners = () =>
    page.locator('canvas').evaluate((canvas: HTMLCanvasElement) => {
      const copy = document.createElement('canvas');
      copy.width = canvas.width;
      copy.height = canvas.height;
      const pen = copy.getContext('2d')!;
      pen.drawImage(canvas, 0, 0);
      const [w, h] = [canvas.width - 1, canvas.height - 1];
      return [[0, h * 0.62], [w, h * 0.62], [0, h], [w, h], [w / 2, h * 0.75]].map(
        ([x, y]) => pen.getImageData(x!, y!, 1, 1).data.slice(0, 3).reduce((sum, v) => sum + v, 0),
      );
    });
  await expect.poll(async () => Math.min(...(await corners()))).toBeGreaterThan(0);

  const before = await page.locator('canvas').evaluate((canvas: HTMLCanvasElement) => canvas.height);
  await page.setViewportSize({ width: 844, height: 390 });
  // 크기가 바뀌기 전의 그림을 읽고 통과하지 않도록 기다린다.
  await expect.poll(() => page.locator('canvas').evaluate((canvas: HTMLCanvasElement) => canvas.height)).not.toBe(before);
  await expect.poll(async () => Math.min(...(await corners()))).toBeGreaterThan(0);
  await expectButtonsFit(page);
});
