import type { Game } from '../flow/game';

/** 손잡이를 이만큼 끌어내리면 브레이크가 걸린다. */
const PULL_DISTANCE = 40;

/** 버튼과 브레이크를 게임에 잇고, 지금 화면에 맞는 버튼만 보여준다. */
export class Controls {
  private readonly root: HTMLElement;
  private readonly game: Game;
  private readonly sections: HTMLElement[];
  private readonly brake: HTMLButtonElement;
  private readonly status: HTMLElement;
  private shown = '';

  constructor(root: HTMLElement, game: Game) {
    this.root = root;
    this.game = game;
    this.sections = [...root.querySelectorAll<HTMLElement>('[data-screen]')];
    this.brake = root.querySelector<HTMLButtonElement>('.brake')!;
    this.status = root.querySelector<HTMLElement>('[role=status]')!;

    const actions: Record<string, () => void> = {
      near: () => game.chooseRange('near'),
      far: () => game.chooseRange('far'),
      call: () => game.callTrain(),
      board: () => game.board(),
      brake: () => game.pullBrake(),
      again: () => game.redraw(),
      home: () => game.changeRange(),
    };
    root.addEventListener('click', (event) => {
      const button = (event.target as Element).closest<HTMLElement>('[data-act]');
      if (!button) return;
      actions[button.dataset.act!]!();
      this.sync();
    });
    this.letBrakeBePulled();
  }

  /** 게임의 지금 모습에 버튼을 맞춘다. 달라진 것이 없으면 아무 일도 하지 않는다. */
  sync(): void {
    const { screen, ready, braking, speed, message } = this.game.view;
    const stopped = braking && speed === 0;
    const now = [screen, ready, braking, stopped, message].join();
    if (now === this.shown) return;
    this.shown = now;

    for (const section of this.sections) section.hidden = section.dataset.screen !== screen;
    // 두 버튼은 누르고 나면 화면이 바뀔 때까지 할 일이 없다.
    for (const act of ['call', 'board']) this.root.querySelector<HTMLElement>(`[data-act=${act}]`)!.hidden = !ready;
    this.brake.hidden = stopped;
    this.brake.disabled = !ready;
    if (screen !== 'ride' || braking) this.brake.style.setProperty('--pull', braking ? '1' : '0');
    if (this.status.textContent !== message) this.status.textContent = message;
    this.keepFocus();
  }

  /** 누른 버튼이 사라져도 키보드 사용자가 다음 버튼에서 이어가게 한다. */
  private keepFocus(): void {
    if (document.activeElement !== document.body) {
      const focused = document.activeElement as HTMLElement;
      if (focused.checkVisibility() && !focused.matches(':disabled')) return;
    } else if (this.shown.startsWith('range') && !this.status.dataset.started) {
      this.status.dataset.started = 'yes'; // 처음 열었을 때는 건드리지 않는다.
      return;
    }
    const next = this.sections.find((section) => !section.hidden)?.querySelector<HTMLElement>('button:enabled:not([hidden])');
    next?.focus({ preventScroll: true });
  }

  private letBrakeBePulled(): void {
    const { brake, game } = this;
    let from: number | null = null;
    const pull = (ratio: number) => brake.style.setProperty('--pull', String(ratio));

    brake.addEventListener('pointerdown', (event) => {
      if (!game.view.ready) return;
      from = event.clientY;
      brake.setPointerCapture(event.pointerId);
    });
    brake.addEventListener('pointermove', (event) => {
      if (from === null || game.view.braking) return;
      const ratio = Math.min(1, Math.max(0, (event.clientY - from) / PULL_DISTANCE));
      pull(ratio);
      if (ratio === 1) {
        game.pullBrake();
        this.sync();
      }
    });
    for (const type of ['pointerup', 'pointercancel']) {
      brake.addEventListener(type, () => {
        from = null;
        if (!game.view.braking) pull(0);
      });
    }
  }
}
