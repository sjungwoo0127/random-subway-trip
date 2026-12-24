/** 이보다 좁거나 낮게 보이면 전광판이나 사람이 잘린다. */
const NARROWEST = 122;
const SHORTEST = 270;

/** 화면(화소 단위)에 맞는 도트 한 칸의 크기와, 그때 보이는 그림의 범위 */
export function fit(width: number, height: number): { size: number; width: number; height: number } {
  const largest = Math.min(width / NARROWEST, height / SHORTEST);
  const size = largest >= 4 ? Math.floor(largest) : Math.max(1, Math.floor(largest * 2)) / 2;
  return { size, width: width / size, height: height / size };
}
