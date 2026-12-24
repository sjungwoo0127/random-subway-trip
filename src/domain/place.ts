export interface Place {
  /** 위도 */
  lat: number;
  /** 경도 */
  lon: number;
}

const rad = (degrees: number) => (degrees * Math.PI) / 180;

/** 두 곳 사이의 직선거리 */
export function kilometers(a: Place, b: Place): number {
  const h =
    Math.sin(rad(b.lat - a.lat) / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lon - a.lon) / 2) ** 2;
  return 12_742 * Math.asin(Math.sqrt(h));
}
