/** 이보다 좁거나 낮게 보이면 전광판이나 사람이 잘린다. */
const NARROWEST = 122;
const SHORTEST = 270;
/** 배경 그림의 크기. 이보다 넓게 보이면 가장자리가 빈다. */
export const BACKDROP_SIZE = { width: 264, height: 360 };

/** 화면(화소 단위)에 맞는 도트 한 칸의 크기와, 그때 보이는 그림의 범위 */
export function fit(width: number, height: number): { size: number; width: number; height: number } {
  const largest = Math.min(width / NARROWEST, height / SHORTEST);
  const even = largest >= 4 ? Math.floor(largest) : Math.floor(largest * 2) / 2;
  // 저해상도의 작은 창에서는 고른 도트보다 빈 곳 없이 채우는 것이 먼저다.
  const size = Math.max(even, width / BACKDROP_SIZE.width, height / BACKDROP_SIZE.height);
  return { size, width: width / size, height: height / size };
}
