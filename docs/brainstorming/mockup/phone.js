// 폰 한 대: 화면 전환과 시간 흐름. 그림은 skin이 맡는다.
window.Phone = class {
  static calm = matchMedia('(prefers-reduced-motion: reduce)');

  constructor(root, skin, still) {
    this.skin = skin;
    root.classList.add('phone', skin.key);
    root.innerHTML = Phone.markup;
    this.root = root;
    this.canvas = root.querySelector('canvas');
    this.say = root.querySelector('[aria-live]');
    this.lever = root.querySelector('.lever');
    const dpr = still ? 2 : Math.min(devicePixelRatio || 1, 3);
    this.canvas.width = 390 * dpr;
    this.canvas.height = 844 * dpr;
    this.c = this.canvas.getContext('2d');
    this.c.scale(dpr, dpr);
    this.run = 0;
    this.pool = LINES.near;
    this.reset('range');
    if (still) {
      root.inert = true;
      Object.assign(this.s, still(this));
      this.show(this.s.screen);
      // 한 번만 그리는 화면이라, 브라우저가 캔버스를 비우면 다시 그려야 한다.
      const paint = () => {
        this.c.setTransform(dpr, 0, 0, dpr, 0, 0);
        this.draw();
      };
      this.canvas.addEventListener('contextrestored', paint);
      requestAnimationFrame(() => requestAnimationFrame(paint));
      return;
    }
    root.addEventListener('click', (e) => {
      const act = e.target.closest('[data-act]')?.dataset.act;
      if (act) this[act]();
    });
    this.bindLever();
    let last = 0;
    const frame = (now) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      if (this.visible) this.tick(dt);
      requestAnimationFrame(frame);
    };
    new IntersectionObserver(([e]) => (this.visible = e.isIntersecting)).observe(root);
    requestAnimationFrame(frame);
  }

  reset(screen) {
    this.run++;
    this.tweens = [];
    this.plan = null;
    this.s = {
      screen, t: 0, line: null, shown: null, flip: 0, wash: 0, train: 0, trainDoor: 0, hand: 0,
      pos: 0, v: 0, door: 0, cam: 0, settle: 0, lean: 0, led: '', stopAt: (k) => this.stopAt(k),
    };
    this.root.style.removeProperty('--on-field');
    this.show(screen);
  }

  show(screen) {
    this.s.screen = screen;
    for (const el of this.root.querySelectorAll('[data-screen]')) el.hidden = el.dataset.screen !== screen;
    this.root.querySelector('[data-act=call]').disabled = false;
  }

  // 끝나면 이어지는 애니메이션. 중간에 처음으로 돌아가면 이어지지 않는다.
  tween(sec, fn, ease = (x) => x) {
    const run = this.run;
    if (Phone.calm.matches) sec = Math.min(sec, 0.01);
    return new Promise((done) => {
      this.tweens.push({ t: 0, sec, fn, ease, done: () => run === this.run && done() });
    });
  }

  near() { this.pool = LINES.near; this.reset('line'); }
  far() { this.pool = [...LINES.near, ...LINES.farOnly]; this.reset('line'); }
  again() { this.reset('line'); }
  home() { this.reset('range'); }

  async call() {
    this.root.querySelector('[data-act=call]').disabled = true;
    const s = this.s;
    const pick = this.pool[Math.floor(Math.random() * this.pool.length)];
    const turns = 22;
    const start = this.pool.indexOf(pick) - turns;
    const n = this.pool.length;
    const at = (i) => this.pool[(((start + i) % n) + n) % n];
    await this.tween(3.4, (p) => {
      const x = p * turns;
      s.shown = at(Math.min(Math.floor(x + 0.5), turns));
      s.flip = p === 1 ? 0 : x % 1;
    }, (x) => 1 - (1 - x) ** 2.6);
    s.line = pick;
    this.say.textContent = `${pick.name} 열차가 들어와요`;
    this.root.style.setProperty('--on-field', Draw.inkOn(pick.color));
    await this.tween(0.45, () => {});
    this.tween(1.6, (p) => (s.wash = p), (x) => x * x * (3 - 2 * x));
    await this.tween(2.8, (p) => (s.train = p), (x) => 1 - (1 - x) ** 3);
    await this.tween(0.6, (p) => (s.trainDoor = p), (x) => x * x * (3 - 2 * x));
    await this.tween(0.35, () => {});
    this.show('pass');
    await this.tween(1.1, (p) => (s.hand = p), (x) => x * x * (3 - 2 * x));
  }

  async board() {
    const s = this.s;
    this.root.classList.add('blink');
    await this.tween(0.28, () => {});
    this.root.classList.remove('blink');
    this.target = Math.floor(Math.random() * s.line.stops.length);
    this.anchor = { k: 0, i: Math.floor(Math.random() * s.line.stops.length) };
    this.before = null;
    s.pos = 450;
    s.led = '출발합니다';
    this.rideT = 0;
    this.lever.disabled = true;
    this.lever.style.setProperty('--pull', '0px');
    this.show('ride');
  }

  brake() {
    if (this.plan || this.lever.disabled || this.s.screen !== 'ride') return;
    const s = this.s;
    this.lever.disabled = true;
    this.lever.style.setProperty('--pull', '44px');
    this.plan = Motion.planBrake(s.pos, Math.max(s.v, 1));
    this.brakeT = 0;
    // 이미 창밖에 보이는 역까지는 이름을 유지하고, 그다음부터 뽑힌 역으로 이어지게 한다.
    this.before = { ...this.anchor, until: Math.floor((s.pos + 520) / Motion.SPACING) };
    this.anchor = { k: this.plan.stop, i: this.target };
  }

  stopAt(k) {
    const { stops } = this.s.line;
    const a = this.before && k <= this.before.until ? this.before : this.anchor;
    const i = Motion.stopIndex(k, a.k, a.i, stops.length);
    return { name: stops[i], prev: stops[i - 1], next: stops[i + 1] };
  }

  async arrive() {
    const s = this.s;
    const { name } = this.stopAt(this.plan.stop);
    this.plan = null;
    s.v = 0;
    this.show('stopping');
    await this.tween(0.75, (p) => {
      s.settle = Math.sin(p * 13) * 6 * (1 - p) ** 2;
      s.lean = Math.sin(p * 13) * 0.09 * (1 - p) ** 2;
    });
    s.led = `${name}입니다`;
    await this.tween(0.45, () => {});
    this.tween(1.2, (p) => (s.door = p), (x) => x * x * (3 - 2 * x));
    await this.tween(0.55, () => {});
    await this.tween(1.3, (p) => (s.cam = p), (x) => x * x * (3 - 2 * x));
    this.say.textContent = `${s.line.name} ${name.endsWith('역') ? name : `${name}역`}에 도착했어요`;
    this.show('arrive');
  }

  tick(dt) {
    const s = this.s;
    s.t += dt;
    for (const w of [...this.tweens]) {
      w.t += dt;
      const p = Math.min(w.t / w.sec, 1);
      w.fn(p === 1 ? 1 : w.ease(p));
      if (p === 1) {
        this.tweens.splice(this.tweens.indexOf(w), 1);
        w.done();
      }
    }
    if (s.screen === 'ride') this.moveTrain(dt);
    this.draw();
  }

  moveTrain(dt) {
    const s = this.s;
    this.rideT += dt;
    if (Phone.calm.matches) return this.moveCalmly(dt);
    if (this.plan) {
      this.brakeT += dt;
      const now = Motion.brakeAt(this.plan, this.brakeT);
      s.pos = now.pos;
      s.v = now.v;
      s.lean = 0.12 * Math.min(1, this.brakeT * 2) * (now.v / Motion.CRUISE + 0.15);
      if (now.done) return void this.arrive();
    } else {
      s.v = Math.min(Motion.CRUISE, s.v + Motion.ACCEL * dt);
      s.pos += s.v * dt;
      s.lean = s.v < Motion.CRUISE ? -0.1 : s.lean * 0.94;
      if (s.v === Motion.CRUISE) this.lever.disabled = false;
      if (this.rideT > Motion.AUTO_BRAKE_SEC) this.brake();
    }
    // 다가오는 역을 미리 알려주면 김이 새므로, 이미 지난 역만 보여준다.
    if (this.rideT > 1) s.led = `지난 역 ${this.stopAt(Math.floor(s.pos / Motion.SPACING)).name}`;
  }

  // 움직임 줄이기 설정: 질주 대신 역 이름만 차례로 바뀐다.
  moveCalmly(dt) {
    const s = this.s;
    s.v = 0;
    this.lever.disabled = Boolean(this.plan);
    this.calmT = (this.calmT ?? 0) + dt;
    if (!this.plan && this.rideT > Motion.AUTO_BRAKE_SEC) this.brake();
    if (this.calmT < 0.7) return;
    this.calmT = 0;
    if (this.plan) {
      s.pos = this.plan.stop * Motion.SPACING;
      return void this.arrive();
    }
    s.pos = (Math.round(s.pos / Motion.SPACING) + 1) * Motion.SPACING;
    s.led = `이번 역 ${this.stopAt(s.pos / Motion.SPACING).name}`;
  }

  bindLever() {
    let from = null;
    this.lever.addEventListener('pointerdown', (e) => {
      if (this.lever.disabled) return;
      from = e.clientY;
      this.lever.setPointerCapture(e.pointerId);
    });
    this.lever.addEventListener('pointermove', (e) => {
      if (from === null || this.plan) return;
      const pull = Draw.clamp(e.clientY - from, 0, 44);
      this.lever.style.setProperty('--pull', `${pull}px`);
      if (pull >= 40) this.brake();
    });
    for (const type of ['pointerup', 'pointercancel']) this.lever.addEventListener(type, () => (from = null));
  }

  draw() {
    const riding = ['ride', 'stopping', 'arrive'].includes(this.s.screen);
    this.c.clearRect(0, 0, 390, 844);
    this.skin[riding ? 'ride' : 'platform'](this.c, this.s);
  }

  static markup = `
    <canvas aria-hidden="true"></canvas>
    <div class="ui" data-screen="range">
      <h3>오늘,<br>어디서 내릴까?</h3>
      <div class="choices">
        <button data-act="near"><b>가볍게</b><span>서울 안에서</span>
          <svg viewBox="0 0 130 16" aria-hidden="true"><path d="M8 8H66"/><circle cx="8" cy="8" r="5"/><circle cx="37" cy="8" r="5"/><circle cx="66" cy="8" r="5"/></svg></button>
        <button data-act="far"><b>멀리</b><span>수도권 전체</span>
          <svg viewBox="0 0 130 16" aria-hidden="true"><path d="M8 8H150"/><circle cx="8" cy="8" r="5"/><circle cx="37" cy="8" r="5"/><circle cx="66" cy="8" r="5"/><circle cx="95" cy="8" r="5"/><circle cx="124" cy="8" r="5"/></svg></button>
      </div>
    </div>
    <div class="ui" data-screen="line"><button class="main" data-act="call">열차 부르기</button></div>
    <div class="ui" data-screen="pass"><h3>이제<br>옆 사람 차례</h3><button class="main" data-act="board">탑승</button></div>
    <div class="ui" data-screen="ride"><button class="lever" data-act="brake"><span>브레이크</span></button></div>
    <div class="ui" data-screen="stopping"></div>
    <div class="ui" data-screen="arrive">
      <button class="main" data-act="again">다시 뽑기</button>
      <button class="sub" data-act="home">범위 바꾸기</button>
    </div>
    <p class="sr" aria-live="polite"></p>`;
};
