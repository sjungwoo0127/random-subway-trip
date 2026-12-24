import { describe, expect, it } from 'vitest';
import { fit } from './fit';

/** 화면의 CSS 크기와 화소 밀도 */
const screens: [string, number, number, number][] = [
  ['아이폰 전체 화면', 390, 844, 3], ['아이폰 주소창', 390, 664, 3], ['아이폰 SE', 375, 553, 2], ['갤럭시', 360, 780, 3], ['픽셀', 412, 915, 2.625],
  ['긴 폰', 360, 880, 3], ['접는 폰 바깥 화면', 344, 882, 2.6], ['작은 폰', 360, 560, 1], ['PC', 370, 800, 1], ['PC 고해상도', 416, 900, 2], ['가로 화면', 300, 390, 3], ['낮은 창', 300, 390, 1], ['아주 낮은 창', 300, 320, 1], ['세로로 긴 창', 300, 800, 1],
];

describe('fit', () => {
  it.each(screens)('%s: 그림이 화면을 채우고 중요한 부분이 잘리지 않는다', (_, width, height, density) => {
    const { size, width: across, height: down } = fit(width * density, height * density);
    expect(across).toBeGreaterThanOrEqual(120);
    expect(down).toBeGreaterThanOrEqual(268);
    // 배경 그림의 크기보다 넓게 보이면 빈 곳이 생긴다.
    expect(across).toBeLessThanOrEqual(264);
    expect(down).toBeLessThanOrEqual(360);
    expect(across * size).toBeCloseTo(width * density, 6);
  });

  it('도트 한 칸은 화면 화소의 정수배라 고르게 보이고, 저해상도 화면에서만 반 칸을 쓴다', () => {
    expect(fit(1170, 2532).size).toBe(9);
    expect(fit(780, 1688).size).toBe(6);
    expect(fit(370, 800).size).toBe(2.5);
  });
});
