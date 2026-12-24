import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { locate } from './location';

type Success = Parameters<Geolocation['getCurrentPosition']>[0];
type Failure = NonNullable<Parameters<Geolocation['getCurrentPosition']>[1]>;

/** 위치를 물으면 `answer`대로 답하는 가짜 브라우저 기능 */
function geolocation(answer: (success: Success, failure: Failure) => void): Geolocation {
  return { getCurrentPosition: (success: Success, failure: Failure) => answer(success, failure) } as Geolocation;
}
const position = (accuracy: number) => ({ coords: { latitude: 37.5663, longitude: 126.9779, accuracy } }) as GeolocationPosition;

describe('locate', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('지금 있는 곳의 위도와 경도를 준다', async () => {
    const place = await locate(geolocation((success) => success(position(30))));
    expect(place).toEqual({ lat: 37.5663, lon: 126.9779 });
  });

  it('허락하지 않았거나 위치를 못 찾으면 실패한다', async () => {
    const denied = geolocation((_, failure) => failure({ code: 1, message: 'denied' } as GeolocationPositionError));
    await expect(locate(denied)).rejects.toThrow('위치를 알 수 없습니다');
  });

  it('위치 기능이 없는 브라우저에서는 실패한다', async () => {
    await expect(locate(undefined)).rejects.toThrow('위치를 알 수 없습니다');
  });

  it('오차가 2km를 넘으면 엉뚱한 역을 고르지 않도록 실패로 친다', async () => {
    await expect(locate(geolocation((success) => success(position(2000))))).resolves.toBeDefined();
    await expect(locate(geolocation((success) => success(position(2001))))).rejects.toThrow('위치를 알 수 없습니다');
  });

  it('허락을 묻는 창에 답하지 않으면 20초 뒤에 실패한다', async () => {
    const silent = locate(geolocation(() => {}));
    const settled = vi.fn();
    silent.catch(settled);

    await vi.advanceTimersByTimeAsync(19_900);
    expect(settled).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(200);
    expect(settled).toHaveBeenCalledOnce();
  });
});
