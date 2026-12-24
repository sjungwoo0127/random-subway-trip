export interface Step {
  seconds: number;
  /** 0에서 1까지의 진행을 받아 모습을 바꾼다. 없으면 기다리기만 한다. */
  move?: (progress: number) => void;
  /** 끝났을 때 할 일 */
  end?: () => void;
}

/** 단계를 차례로 진행한다. 새로 시작하면 하던 것은 버린다. */
export class Timeline {
  private steps: Step[] = [];
  private elapsed = 0;
  private readonly skipMotion: () => boolean;

  /** @param skipMotion 참이면 움직이는 단계를 건너뛰고 끝 모습만 보여준다. */
  constructor(skipMotion: () => boolean) {
    this.skipMotion = skipMotion;
  }

  play(...steps: Step[]): void {
    this.steps = steps;
    this.elapsed = 0;
  }

  tick(dt: number): void {
    const step = this.steps[0];
    if (!step) return;

    this.elapsed += dt;
    const skip = step.move !== undefined && this.skipMotion();
    const progress = skip ? 1 : Math.min(this.elapsed / step.seconds, 1);
    step.move?.(progress);
    if (progress < 1) return;

    this.steps.shift();
    this.elapsed = 0;
    step.end?.();
  }
}

export const smooth = (p: number) => p * p * (3 - 2 * p);
export const settle = (p: number) => 1 - (1 - p) ** 3;
export const clamp = (value: number) => Math.min(1, Math.max(0, value));
