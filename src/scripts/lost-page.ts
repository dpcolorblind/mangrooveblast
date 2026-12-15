// The 404 page's mini-game (src/pages/404.astro).
// - The UFO chases the mouse on a spring and tilts into turns; its light swings behind it.
// - The first press and hold shakes the 4, 0 and 4 loose. They drop onto the grid and wander.
// - Hold the light over a digit to lift it. Let go too early and it falls back down.
// - A caught digit flies back to its place in the 404. All three back = win.
// Touch: drag with a finger. Keyboard: arrow keys move, Space beams.
// Positions are measured in pixels; sizes and speeds are for the 1433 x 663 Figma frame
// and get multiplied by `k`, the page scale.

export {}; // makes this file a module, so its names stay private

// ---- Tuning -------------------------------------------------------------------------
const WANDER_SPEED = [64, 92, 112]; // how fast each digit walks (left 4, 0, right 4)
const LIFT_SPEED = 250; // how fast the light pulls a digit up
const GRAVITY = 1900;
const FOLLOW = { stiffness: 95, damping: 14 }; // the UFO's spring: higher stiffness = closer to the mouse
const MAX_TILT = 15; // degrees
const VOLUME = 0.5; // 0 to 1
const HINT_DELAY = 1400; // ms before "Press and hold to beam" fades in
// --------------------------------------------------------------------------------------

const DIGIT_W = 56.73;
const DIGIT_H = 78.446;
const SLOT_X = [-119.6, -0.5, 118.5]; // digit centers, from the middle of the page
// The light, from the UFO's center: where it starts, how far it reaches, how wide it opens (Figma)
const BEAM = { top: 8.5, reach: 92, half: 22.6, spread: 0.568 };
const DEPTH = [0.62, 1, 0.8]; // size on the floor: smaller = further away

type Mode = 'home' | 'shake' | 'fall' | 'floor' | 'beam' | 'return';
type Digit = {
  el: SVGElement;
  ghost: SVGElement;
  mode: Mode;
  x: number; // bottom center
  y: number;
  vx: number;
  vy: number;
  rot: number;
  scale: number;
  t: number; // time in the current mode
  turnIn: number;
  from: { x: number; y: number; scale: number };
};

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const rand = (a: number, b: number) => a + Math.random() * (b - a);

// ---- Sound: small synth blips, no audio files ------------------------------------------
class Sound {
  on = true;
  private ctx: AudioContext | null = null;
  private out!: GainNode;
  private hum!: GainNode;

  constructor() {
    try {
      this.on = localStorage.getItem('sound') !== 'off';
    } catch {}
  }
  /** Browsers only allow sound after a press, so this runs on every press and release. */
  wake() {
    if (!this.ctx) {
      if (typeof AudioContext === 'undefined') return;
      const ctx = (this.ctx = new AudioContext());
      this.out = ctx.createGain();
      this.out.gain.value = this.on ? VOLUME : 0;
      this.out.connect(ctx.destination);
      // The beam: two slightly detuned low notes with a slow wobble.
      this.hum = ctx.createGain();
      this.hum.gain.value = 0;
      const soft = ctx.createBiquadFilter();
      soft.type = 'lowpass';
      soft.frequency.value = 620;
      const wobble = ctx.createOscillator();
      const wobbleAmt = ctx.createGain();
      wobble.frequency.value = 7;
      wobbleAmt.gain.value = 9;
      wobble.connect(wobbleAmt);
      for (const f of [146, 149.5, 293]) {
        const o = ctx.createOscillator();
        o.type = 'triangle';
        o.frequency.value = f;
        wobbleAmt.connect(o.frequency);
        o.connect(soft);
        o.start();
      }
      wobble.start();
      soft.connect(this.hum).connect(this.out);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
  }
  beam(on: boolean) {
    if (this.ctx) this.hum.gain.setTargetAtTime(on ? 0.11 : 0, this.ctx.currentTime, on ? 0.04 : 0.07);
  }
  private note(freq: number, at: number, length: number, gain: number, type: OscillatorType = 'square', slideTo = freq) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime + at;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slideTo !== freq) o.frequency.exponentialRampToValueAtTime(slideTo, t + length);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + length);
    o.connect(g).connect(this.out);
    o.start(t);
    o.stop(t + length);
  }
  land(strength: number) {
    this.note(150, 0, 0.12, 0.22 * strength, 'triangle', 55);
  }
  shake() {
    for (let i = 0; i < 4; i++) this.note(i % 2 ? 92 : 110, i * 0.07, 0.06, 0.07);
  }
  caught(n: number) {
    const base = [523.25, 587.33, 659.25][n] ?? 523.25;
    this.note(base, 0, 0.09, 0.07);
    this.note(base * 1.5, 0.08, 0.16, 0.07);
  }
  win() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.note(f, 0.12 + i * 0.1, i === 3 ? 0.5 : 0.13, 0.07));
  }
  toggle() {
    this.on = !this.on;
    try {
      localStorage.setItem('sound', this.on ? 'on' : 'off');
    } catch {}
    if (this.ctx) this.out.gain.setTargetAtTime(this.on ? VOLUME : 0, this.ctx.currentTime, 0.02);
  }
  close() {
    this.ctx?.close().catch(() => {});
    this.ctx = null;
  }
}

function start(root: HTMLElement) {
  const $ = <T extends Element = HTMLElement>(s: string) => root.querySelector<T & Element>(s)!;
  const ufoEl = $('[data-ufo]');
  const shipEl = $<SVGElement>('[data-ship]');
  const beamEl = $<SVGElement>('[data-beam]');
  const link = $('[data-home-link]');
  const hint = $('[data-hint]');
  const win = $('[data-win]');
  const winText = $('[data-win-text]');
  const status = $('[data-status]');
  const soundBtn = $<HTMLButtonElement>('[data-sound]');
  const ghosts = [...root.querySelectorAll<SVGElement>('[data-ghost]')];
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const sound = new Sound();
  const off = new AbortController();
  const on = { signal: off.signal };

  const digits: Digit[] = [...root.querySelectorAll<SVGElement>('[data-digit]')].map((el, i) => ({
    el, ghost: ghosts[i], mode: 'home', x: 0, y: 0, vx: 0, vy: 0, rot: 0, scale: 1, t: 0, turnIn: 1,
    from: { x: 0, y: 0, scale: 1 },
  }));

  // ---- Layout ---------------------------------------------------------------------
  let W = 0;
  let H = 0;
  let k = 1;
  let slotY = 0; // bottom of the 404
  let lanes = [0, 0, 0]; // the floor height each digit walks on
  let rest = { x: 0, y: 0 }; // the UFO's place in the Figma frame
  let minY = 0;
  let maxY = 0;
  let linkBox = { l: 0, r: 0, t: 0, b: 0 };
  const slotX = (i: number) => W / 2 + SLOT_X[i] * k;
  const edge = (i: number) => Math.max(DIGIT_W * 0.5 * k * DEPTH[i] + 10, W / 2 - 600 * k);

  const ufo = { x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0, tilt: 0, swing: 0 };

  function layout() {
    const oldW = W;
    const oldH = H;
    const box = root.getBoundingClientRect();
    W = box.width;
    H = box.height;
    k = Math.min(clamp(H / 663, 0.72, 1.3), W / 440);
    root.style.setProperty('--k', String(k));
    slotY = H * 0.3622 + (DIGIT_H * k) / 2;
    rest = { x: W / 2, y: H * 0.5392 };
    const l = link.getBoundingClientRect();
    linkBox = { l: l.left - box.left, r: l.right - box.left, t: l.top - box.top + 10, b: l.bottom - box.top - 10 };
    // Two lanes behind "Back to home" and one in front, so digits never cover it.
    lanes = [linkBox.t - 62 * k, Math.min(linkBox.b + (DIGIT_H + 22) * k, H - 10), linkBox.t - 12 * k];
    minY = H * 0.24;
    maxY = Math.max(rest.y, lanes[1] - (DIGIT_H / 2 + 95) * k);

    ghosts.forEach((g, i) => (g.style.transform = `translate(${slotX(i) - (DIGIT_W * k) / 2}px, ${slotY - DIGIT_H * k}px)`));
    if (!oldW) {
      Object.assign(ufo, { x: rest.x, y: rest.y, tx: rest.x, ty: rest.y });
    } else {
      ufo.x *= W / oldW;
      ufo.y *= H / oldH;
      ufo.tx = clamp(ufo.tx * (W / oldW), 0, W);
      ufo.ty = clamp(ufo.ty * (H / oldH), minY, maxY);
    }
    digits.forEach((d, i) => {
      if (d.mode === 'home' || !oldW) {
        d.x = slotX(i);
        d.y = slotY;
      } else {
        d.x *= W / oldW;
        d.y = d.mode === 'floor' ? lanes[i] : d.y * (H / oldH);
      }
    });
  }

  // ---- Game state --------------------------------------------------------------------
  let playing = false;
  let won = false;
  let caught = 0;
  let startedAt = 0;
  let holding = false;
  const keys = new Set<string>();
  const timers: number[] = [];
  const later = (fn: () => void, ms: number) => timers.push(window.setTimeout(fn, ms));

  const showHint = (text?: string) => {
    if (text) hint.textContent = text;
    hint.classList.add('is-on');
  };
  const setMode = (d: Digit, mode: Mode) => {
    d.mode = mode;
    d.t = 0;
  };

  /** Shake the 404 loose. */
  function drop() {
    playing = true;
    won = false;
    caught = 0;
    startedAt = performance.now();
    hint.classList.remove('is-on');
    win.classList.remove('is-on');
    win.inert = true;
    status.textContent = 'The 4, 0 and 4 fell onto the floor. Use the arrow keys to move and hold Space to beam them up.';
    soundBtn.hidden = false;
    sound.shake();
    // negative time = how long each one waits its turn
    digits.forEach((d, i) => {
      setMode(d, 'shake');
      d.t = -[0.1, 0, 0.18][i];
    });
    later(() => playing && caught === 0 && showHint(hint.dataset.catch), 1700);
  }

  function fall(d: Digit, i: number) {
    setMode(d, 'fall');
    d.ghost.classList.add('is-on');
    const land = clamp(W / 2 + [-250, 70, 270][i] * k + rand(-40, 40) * k, edge(i), W - edge(i));
    const time = Math.sqrt((2 * (lanes[i] - d.y)) / (GRAVITY * k));
    d.vx = (land - d.x) / time;
    d.vy = 0;
    d.from = { x: d.x, y: d.y, scale: d.scale };
  }

  function wander(d: Digit, i: number) {
    const slow = clamp(W / 1000, 0.6, 1) * (calm ? 0.6 : 1);
    d.vx = (Math.random() < 0.5 ? -1 : 1) * WANDER_SPEED[i] * rand(0.75, 1.2) * k * slow;
    d.turnIn = rand(1.1, 2.6);
  }

  function setHolding(next: boolean) {
    if (holding === next) return;
    holding = next;
    root.classList.toggle('is-beaming', holding);
    sound.beam(holding);
    if (holding && !playing && !won) drop();
  }

  function finish() {
    playing = false;
    won = true;
    const time = ((performance.now() - startedAt) / 1000).toFixed(1);
    const text = (win.dataset.text ?? '').replace('{time}', time);
    winText.textContent = text;
    status.textContent = text;
    win.inert = false;
    win.classList.add('is-on');
    hint.classList.remove('is-on');
    sound.win();
    if (!calm) digits.forEach((d, i) => later(() => {
      d.vy = -330 * k; // a little hop, one after another
      burst(d.x, d.y - (DIGIT_H * k) / 2, 7, 150);
    }, 120 + i * 90));
  }

  // ---- Pixel bits -------------------------------------------------------------------
  function burst(x: number, y: number, count: number, reach: number) {
    if (calm) return;
    for (let n = 0; n < count; n++) {
      const bit = document.createElement('i');
      bit.className = 'bit';
      const size = Math.round(rand(3, 7) * k);
      bit.style.width = bit.style.height = `${size}px`;
      root.append(bit);
      const a = rand(-Math.PI, 0);
      const far = rand(0.4, 1) * reach * k;
      const at = (px: number, py: number) => `translate(${px.toFixed(1)}px, ${py.toFixed(1)}px)`;
      bit.animate(
        [
          { transform: at(x, y), opacity: 0.9 },
          { transform: at(x + Math.cos(a) * far, y + Math.sin(a) * far * 0.7), opacity: 0 },
        ],
        { duration: rand(380, 700), easing: 'cubic-bezier(0.23, 1, 0.32, 1)', fill: 'forwards' },
      ).onfinish = () => bit.remove();
    }
  }

  // ---- One step of the game ---------------------------------------------------------
  /** Is this digit inside the light? `slack` widens it, so a digit being lifted isn't lost too easily. */
  function inBeam(d: Digit, slack: number) {
    const h = (DIGIT_H * k * d.scale) / 2;
    const down = d.y - h - ufo.y;
    // The digit's upper part has to be in the light, not just its edge
    if (down < 6 * k || down > BEAM.reach * k + h * 0.5 + slack * k) return false;
    const center = beamX(down);
    const half = (beamHalf(down / k) + slack) * k;
    return Math.abs(d.x - center) < half;
  }
  const beamHalf = (down: number) => BEAM.half + clamp(down - BEAM.top, 0, BEAM.reach) * BEAM.spread;
  const beamX = (down: number) => ufo.x - Math.tan((ufo.swing * Math.PI) / 180) * down;

  function step(dt: number, time: number) {
    // UFO
    if (keys.size) {
      const v = 560 * k * dt;
      ufo.tx += ((keys.has('ArrowRight') ? 1 : 0) - (keys.has('ArrowLeft') ? 1 : 0)) * v;
      ufo.ty += ((keys.has('ArrowDown') ? 1 : 0) - (keys.has('ArrowUp') ? 1 : 0)) * v;
    }
    ufo.tx = clamp(ufo.tx, 30 * k, W - 30 * k);
    ufo.ty = clamp(ufo.ty, minY, maxY);
    const s = calm ? 260 : FOLLOW.stiffness;
    const c = calm ? 32 : FOLLOW.damping;
    ufo.vx += (-s * (ufo.x - ufo.tx) - c * ufo.vx) * dt;
    ufo.vy += (-s * (ufo.y - ufo.ty) - c * ufo.vy) * dt;
    ufo.x += ufo.vx * dt;
    ufo.y += ufo.vy * dt;
    const lean = calm ? 0 : clamp((ufo.vx / k) * 0.022, -MAX_TILT, MAX_TILT);
    ufo.tilt += (lean - ufo.tilt) * Math.min(1, dt * 12);
    ufo.swing += (lean * 0.8 - ufo.swing) * Math.min(1, dt * 7); // the light trails a little later

    // Digits
    digits.forEach((d, i) => {
      d.t += dt;
      const ground = lanes[i];
      switch (d.mode) {
        case 'home': {
          if (d.vy || d.y < slotY) {
            d.vy += GRAVITY * k * dt;
            d.y += d.vy * dt;
            if (d.y >= slotY) (d.y = slotY), (d.vy = 0);
          }
          break;
        }
        case 'shake': {
          if (d.t < 0) break;
          if (!calm) d.rot = Math.sin(d.t * 62) * 5 * Math.min(1, d.t * 6);
          if (d.t > 0.34) fall(d, i);
          break;
        }
        case 'fall': {
          d.vy += GRAVITY * k * dt;
          d.y += d.vy * dt;
          d.x = clamp(d.x + d.vx * dt, edge(i), W - edge(i));
          const p = clamp((d.y - d.from.y) / Math.max(1, ground - d.from.y), 0, 1);
          d.scale = Math.abs(d.from.scale - DEPTH[i]) < 0.01 ? DEPTH[i] : mix(d.from.scale, DEPTH[i], p);
          d.rot += (clamp(d.vx / k / 30, -9, 9) - d.rot) * Math.min(1, dt * 8);
          if (d.y >= ground && d.vy > 0) {
            d.y = ground;
            const hit = d.vy / k;
            d.from = { x: d.x, y: ground - 1, scale: DEPTH[i] };
            d.scale = DEPTH[i];
            if (hit > 190) {
              sound.land(clamp(hit / 900, 0.25, 1));
              burst(d.x, d.y, hit > 500 ? 7 : 3, 70 * DEPTH[i]);
            }
            if (hit > 240 && !calm) {
              d.vy *= -0.36;
              d.vx *= 0.5;
            } else {
              setMode(d, 'floor');
              d.vy = 0;
              wander(d, i);
            }
          } else if (d.t > 0.25 && holding && inBeam(d, 0)) setMode(d, 'beam');
          break;
        }
        case 'floor': {
          d.turnIn -= dt;
          if (d.turnIn < 0) wander(d, i);
          if (d.x <= edge(i)) d.vx = Math.abs(d.vx);
          if (d.x >= W - edge(i)) d.vx = -Math.abs(d.vx);
          d.x += d.vx * dt;
          // A waddle: rock side to side with tiny steps
          const walk = d.t * 9;
          d.rot = calm ? 0 : Math.sin(walk) * 4;
          d.y = ground - (calm ? 0 : Math.abs(Math.sin(walk)) * 4 * k * DEPTH[i]);
          if (holding && inBeam(d, 0)) {
            setMode(d, 'beam');
            d.vy = 0;
          }
          break;
        }
        case 'beam': {
          if (!holding || !inBeam(d, 16)) {
            d.from = { x: d.x, y: Math.min(d.y, ground - 1), scale: d.scale };
            d.vx = clamp(ufo.vx * 0.35, -200 * k, 200 * k);
            d.vy = 0;
            setMode(d, 'fall');
            break;
          }
          const h = (DIGIT_H * k * d.scale) / 2;
          const down = d.y - h - ufo.y;
          d.vy += (-LIFT_SPEED * k - d.vy) * Math.min(1, dt * 3.2);
          d.y += d.vy * dt;
          d.x += (beamX(down) - d.x) * Math.min(1, dt * 7);
          d.scale += (mix(0.2, DEPTH[i], clamp((down / k - 16) / 75, 0, 1)) - d.scale) * Math.min(1, dt * 9);
          d.rot = calm ? 0 : Math.sin(time * 9 + i) * 9;
          if (down < 18 * k) {
            setMode(d, 'return');
            d.from = { x: d.x, y: d.y, scale: d.scale };
            sound.caught(caught);
            burst(ufo.x, ufo.y, 6, 90);
            caught++;
            hint.classList.remove('is-on');
            status.textContent = `${caught} of 3 caught`;
          }
          break;
        }
        case 'return': {
          const p = clamp(d.t / 0.62, 0, 1);
          const e = 1 - Math.pow(1 - p, 4);
          d.x = mix(d.from.x, slotX(i), e);
          d.y = mix(d.from.y, slotY, e) - (calm ? 0 : Math.sin(p * Math.PI) * 26 * k);
          d.scale = mix(d.from.scale, 1, e);
          d.rot *= 1 - Math.min(1, dt * 10);
          if (p === 1) {
            Object.assign(d, { x: slotX(i), y: slotY, scale: 1, rot: 0, vx: 0, vy: 0 });
            setMode(d, 'home');
            d.ghost.classList.remove('is-on');
            if (playing && digits.every((o) => o.mode === 'home')) finish();
          }
          break;
        }
      }
    });
  }

  let lit = false;
  let overUfo = false;
  const mouse = { x: -999, y: -999 };
  function draw(time: number) {
    const bob = calm ? 0 : Math.sin(time * 1.7) * 2 * k;
    ufoEl.style.transform = `translate(${ufo.x.toFixed(2)}px, ${(ufo.y + bob).toFixed(2)}px) scale(${k.toFixed(4)})`;
    shipEl.style.transform = `rotate(${ufo.tilt.toFixed(2)}deg)`;
    beamEl.style.transform = `rotate(${ufo.swing.toFixed(2)}deg)`;
    digits.forEach((d) => {
      const w = (DIGIT_W * k) / 2;
      d.el.style.transform = `translate(${(d.x - w).toFixed(2)}px, ${(d.y - DIGIT_H * k).toFixed(2)}px) rotate(${d.rot.toFixed(2)}deg) scale(${d.scale.toFixed(4)})`;
    });
    const close = Math.hypot(mouse.x - ufo.x, mouse.y - ufo.y) < 34 * k;
    if (close !== overUfo) document.documentElement.classList.toggle('on-ufo', (overUfo = close));
    // "Back to home" lights up while the beam shines on it
    const down = (linkBox.t + linkBox.b) / 2 - ufo.y;
    const now = holding && down > BEAM.top * k && down < (BEAM.reach + 8) * k && Math.abs(beamX(down) - W / 2) < beamHalf(down / k) * k;
    if (now !== lit) link.classList.toggle('is-lit', (lit = now));
  }

  // ---- Input ------------------------------------------------------------------------
  const onControl = (e: Event) => !!(e.target as Element).closest?.('a, button');
  const aim = (e: PointerEvent) => {
    const box = root.getBoundingClientRect();
    ufo.tx = e.clientX - box.left;
    if (e.pointerType === 'mouse') (mouse.x = ufo.tx), (mouse.y = e.clientY - box.top);
    // On touch the UFO flies above the finger, so the light is where you press.
    ufo.ty = e.clientY - box.top - (e.pointerType === 'mouse' ? 0 : 90 * k);
  };
  let finger: number | null = null;
  window.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse' || e.pointerId === finger) aim(e);
  }, { ...on, passive: true });
  root.addEventListener('pointerdown', (e) => {
    if (onControl(e) || e.button !== 0 || finger !== null) return;
    finger = e.pointerId;
    aim(e);
    sound.wake();
    setHolding(true);
  }, on);
  const release = (e: PointerEvent) => {
    if (e.pointerId !== finger) return;
    finger = null;
    if (e.type === 'pointerup') sound.wake(); // phones only unlock sound on release
    setHolding(false);
  };
  window.addEventListener('pointerup', release, on);
  window.addEventListener('pointercancel', release, on);
  root.addEventListener('contextmenu', (e) => holding && !onControl(e) && e.preventDefault(), on);
  document.documentElement.addEventListener('pointerleave', () => {
    if (finger !== null) return;
    ufo.tx = rest.x;
    ufo.ty = rest.y;
  }, on);

  window.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key.startsWith('Arrow')) {
      keys.add(e.key);
      e.preventDefault();
    } else if (e.key === ' ' && !onControl(e)) {
      e.preventDefault();
      if (e.repeat) return;
      sound.wake();
      setHolding(true);
    }
  }, on);
  window.addEventListener('keyup', (e) => {
    keys.delete(e.key);
    if (e.key === ' ' && finger === null) setHolding(false);
  }, on);
  const letGo = () => {
    keys.clear();
    finger = null;
    setHolding(false);
  };
  window.addEventListener('blur', letGo, on);
  document.addEventListener('visibilitychange', () => document.hidden && letGo(), on);

  $('[data-again]').addEventListener('click', () => {
    sound.wake();
    (document.activeElement as HTMLElement | null)?.blur(); // so Space beams instead of pressing the button again
    drop();
  }, on);
  const syncSound = () => soundBtn.setAttribute('aria-pressed', String(sound.on));
  soundBtn.addEventListener('click', () => {
    sound.wake();
    sound.toggle();
    syncSound();
    soundBtn.blur();
  }, on);
  syncSound();

  // ---- Go -----------------------------------------------------------------------------
  layout();
  draw(0);
  root.classList.add('is-ready');
  window.addEventListener('resize', layout, on);
  later(() => !playing && !won && showHint(), HINT_DELAY);

  let raf = 0;
  let last = performance.now();
  const loop = (now: number) => {
    let dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    // Small steps keep the spring and the falls steady on slow screens
    while (dt > 0) {
      step(Math.min(dt, 1 / 90), now / 1000);
      dt -= 1 / 90;
    }
    draw(now / 1000);
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);

  return () => {
    cancelAnimationFrame(raf);
    timers.forEach(clearTimeout);
    off.abort();
    sound.close();
    document.documentElement.classList.remove('on-ufo');
  };
}

// Astro keeps this module alive across page changes: start on arrival, clean up on leaving.
let stop: (() => void) | null = null;
document.addEventListener('astro:page-load', () => {
  stop?.();
  const root = document.querySelector<HTMLElement>('[data-lost]');
  stop = root ? start(root) : null;
});
document.addEventListener('astro:before-swap', () => {
  stop?.();
  stop = null;
});
