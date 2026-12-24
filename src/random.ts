/** 0 이상 1 미만의 난수. 예측할 수 없도록 브라우저의 암호용 난수 53비트를 쓴다. */
export function secureRandom(): number {
  const [high, low] = crypto.getRandomValues(new Uint32Array(2));
  return ((high! >>> 5) * 2 ** 26 + (low! >>> 6)) / 2 ** 53;
}
