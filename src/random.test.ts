import { afterEach, describe, expect, it, vi } from 'vitest';
import { secureRandom } from './random';

afterEach(() => vi.restoreAllMocks());

function fillWith(value: number): void {
  vi.spyOn(crypto, 'getRandomValues').mockImplementation((array) => {
    (array as unknown as Uint32Array).fill(value);
    return array;
  });
}

describe('secureRandom', () => {
  it('브라우저의 안전한 난수를 0 이상 1 미만으로 바꾼다', () => {
    fillWith(0);
    expect(secureRandom()).toBe(0);
    fillWith(0x8000_0000);
    expect(secureRandom()).toBe(0.5 + 2 ** -28);
    fillWith(0xffff_ffff);
    expect(secureRandom()).toBeLessThan(1);
    expect(secureRandom()).toBeGreaterThan(0.999_999_999);
  });
});
