import type { Rng } from './types';

/** 하나를 같은 확률로 고른다. 고를 것이 없으면 받은 말로 오류를 낸다. */
export function pick<T>(candidates: T[], rng: Rng, emptyMessage: string): T {
  const picked = candidates[Math.floor(rng() * candidates.length)];
  if (picked === undefined) throw new Error(emptyMessage);
  return picked;
}
