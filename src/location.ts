import type { Place } from './domain/place';

/** 이보다 오차가 크면 어느 역에서 출발하는지 알 수 없다. 대략적인 위치만 허락한 폰이 그렇다. */
const WIDEST_ERROR_METERS = 2_000;
/** 브라우저가 스스로 정하는 제한 시간은 허락을 묻는 동안 흐르지 않아서 따로 잰다. */
const LONGEST_WAIT_MS = 20_000;

/** 지금 있는 곳을 브라우저에 묻는다. 이 폰 안에서만 쓰고 어디로도 보내지 않는다. */
export function locate(geolocation: Geolocation | undefined): Promise<Place> {
  return new Promise((resolve, reject) => {
    const fail = () => reject(new Error('위치를 알 수 없습니다'));
    if (!geolocation) return fail();

    setTimeout(fail, LONGEST_WAIT_MS);
    geolocation.getCurrentPosition(
      ({ coords }) => (coords.accuracy > WIDEST_ERROR_METERS ? fail() : resolve({ lat: coords.latitude, lon: coords.longitude })),
      fail,
      { timeout: 10_000, maximumAge: 60_000 },
    );
  });
}
