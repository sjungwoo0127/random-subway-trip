import { expect, type Page, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { rangeDeck, stopsDeck } from '../src/domain/draw';
import type { Place } from '../src/domain/place';
import { reachable } from '../src/domain/travel';
import type { Line } from '../src/domain/types';

const lines: Line[] = JSON.parse(readFileSync('src/data/lines.json', 'utf8'));

/** 시청 근처에서 위치를 허락한 폰 */
const HERE: Place = { lat: 37.5663, lon: 126.9779 };
test.use({ geolocation: { latitude: HERE.lat, longitude: HERE.lon }, permissions: ['geolocation'] });

const MINUTES = { '30분 안에': 30, '1시간 안에': 60, '1시간 30분 안에': 90, '2시간 안에': 120 };
type Time = keyof typeof MINUTES;
const RANGES = { 가볍게: 'near', 멀리: 'far' } as const;
type Choice = Time | keyof typeof RANGES;
const isTime = (choice: Choice): choice is Time => choice in MINUTES;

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

function expected(choice: Choice, luck: number, from = HERE): string {
  const deck = isTime(choice) ? stopsDeck(reachable(lines, from, MINUTES[choice])) : rangeDeck(lines, RANGES[choice]);
  const { line, station } = deck.draw(() => luck);
  const { name } = line.stations[station]!;
  return `${line.name} ${name.endsWith('역') ? name : `${name}역`}에 도착했어요`;
}

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const card = (page: Page, name: '가볍게' | '멀리' | '시간으로') => page.getByRole('button', { name: new RegExp(`^${name}`) });

async function choose(page: Page, choice: Choice): Promise<void> {
  if (!isTime(choice)) return card(page, choice).click();
  await card(page, '시간으로').click();
  await button(page, choice).click();
}

async function rideToArrival(page: Page, choice?: Choice): Promise<void> {
  if (choice) await choose(page, choice);
  await button(page, '열차 부르기').click();
  await expect(button(page, '브레이크')).toBeEnabled({ timeout: 20_000 });
  await button(page, '브레이크').click();
  await expect(button(page, '다시 뽑기')).toBeVisible({ timeout: 20_000 });
}

/** 보이는 버튼과 고르는 칸이 모두 화면 안에 있고, 손가락으로 누를 만큼 크다. */
async function expectButtonsFit(page: Page): Promise<void> {
  const { width, height } = page.viewportSize()!;
  for (const box of await Promise.all((await page.locator('button:visible, select:visible').all()).map((b) => b.boundingBox()))) {
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.y).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(width);
    expect(box!.y + box!.height).toBeLessThanOrEqual(height);
    expect(Math.min(box!.width, box!.height)).toBeGreaterThanOrEqual(44);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

for (const [choice, luck] of [['가볍게', 0.31], ['멀리', 0.72], ['1시간 30분 안에', 0.6]] as const) {
  test(`${choice}: 처음부터 도착까지 가고, 뽑힌 역에 도착한다`, async ({ page }) => {
    const errors = await open(page, luck);
    await expectButtonsFit(page);
    await rideToArrival(page, choice);

    await expect(page.getByRole('status')).toHaveText(expected(choice, luck));
    await expectButtonsFit(page);

    await button(page, '다시 뽑기').click();
    await expect(button(page, '열차 부르기')).toBeVisible();
    expect(errors).toEqual([]);
  });
}

test('시간 메뉴: 누르면 열리고, 바깥을 누르거나 Esc를 누르면 닫힌다', async ({ page }) => {
  await open(page, 0.5);
  const toggle = card(page, '시간으로');
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(button(page, '30분 안에')).toBeHidden();

  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  for (const time of Object.keys(MINUTES)) await expect(button(page, time)).toBeVisible();
  await expectButtonsFit(page);

  await page.getByRole('heading', { name: '오늘' }).click();
  await expect(button(page, '30분 안에')).toBeHidden();

  await toggle.click();
  await page.keyboard.press('Escape');
  await expect(button(page, '30분 안에')).toBeHidden();
  await expect(toggle).toBeFocused();

  await toggle.click();
  await toggle.click();
  await expect(button(page, '30분 안에')).toBeHidden();
});

test('가볍게와 멀리는 위치를 묻지 않는다', async ({ page, context }) => {
  await context.clearPermissions();
  await page.addInitScript(() => {
    navigator.geolocation.getCurrentPosition = () => console.error('위치를 물었습니다');
  });
  for (const range of ['가볍게', '멀리'] as const) {
    const errors = await open(page, 0.5);
    await choose(page, range);
    await expect(button(page, '열차 부르기')).toBeVisible();
    expect(errors).toEqual([]);
  }
});

test('출발역: 위치를 허락하지 않으면 역을 골라 거기서 떠난다', async ({ page, context }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await context.clearPermissions();
  await open(page, 0.6);
  await choose(page, '1시간 안에');
  await expect(page.getByText('지금 위치를 알 수 없어요.').first()).toBeVisible();
  await expectButtonsFit(page);

  await expect(button(page, '여기서 출발')).toBeDisabled();
  await page.getByLabel('노선').selectOption('3호선');
  await expect(button(page, '여기서 출발')).toBeDisabled();
  await page.getByLabel('출발역').selectOption('대화');
  await button(page, '여기서 출발').click();
  await rideToArrival(page);

  const daehwa = lines.find(({ name }) => name === '3호선')!.stations.find(({ name }) => name === '대화')!;
  await expect(page.getByRole('status')).toHaveText(expected('1시간 안에', 0.6, daehwa));
});

test('지하철이 닿지 않는 곳이면 까닭을 알리고, 처음으로 돌아갈 수 있다', async ({ page, context }) => {
  await context.setGeolocation({ latitude: 35.1796, longitude: 129.0756 });
  await open(page, 0.5);
  await choose(page, '2시간 안에');
  await expect(page.getByText('그 시간 안에 갈 수 있는 역이 없어요.').first()).toBeVisible();

  await button(page, '처음으로').click();
  await expect(card(page, '멀리')).toBeEnabled();
  await expect(button(page, '2시간 안에')).toBeHidden();
});

test('위치를 이 폰 밖으로 보내지 않는다', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, 0.5);
  await page.waitForLoadState('networkidle');
  const sent: string[] = [];
  page.on('request', (request) => sent.push(request.url()));
  await rideToArrival(page, '1시간 안에');

  expect(sent).toEqual([]);
});

test('버튼은 화면이 떠오르는 어느 순간에도 누를 만큼 크다', async ({ page }) => {
  await open(page, 0.5);
  const sizes = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('[data-screen]')].flatMap((section, _, all) => {
      for (const other of all) other.hidden = other !== section;
      for (const menu of section.querySelectorAll<HTMLElement>('.menu')) menu.hidden = false;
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

  expect(sizes).toHaveLength(13 * 101);
  expect(sizes.filter(({ size }) => size < 44)).toEqual([]);
});

test('브레이크를 아래로 끌어당겨도 멈추고, 범위 바꾸기로 처음에 돌아간다', async ({ page }) => {
  await open(page, 0.5);
  await choose(page, '가볍게');
  await button(page, '열차 부르기').click();
  // 열차가 오고 타는 동안 눌러도 소용없는 버튼을 남겨두지 않는다.
  await expect(page.locator('button:visible')).toHaveCount(0, { timeout: 500 });
  const brake = button(page, '브레이크');
  await expect(brake).toBeEnabled({ timeout: 20_000 });

  const box = (await brake.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + 20);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2, box.y + 80, { steps: 5 });
  await expect(brake).toBeDisabled();
  await page.mouse.up();

  await button(page, '범위 바꾸기').click({ timeout: 20_000 });
  await expect(card(page, '가볍게')).toBeVisible();
});

test('키보드만으로 도착까지 간다', async ({ page, browserName }) => {
  test.skip(browserName === 'webkit', '사파리는 기본 설정에서 Tab으로 버튼에 가지 않는다');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page, 0.5);

  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  for (const name of ['열차 부르기', '브레이크', '다시 뽑기']) {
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
  await expect(page.getByRole('status')).toHaveText(expected('멀리', 0.72));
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
