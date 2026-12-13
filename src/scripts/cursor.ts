// Custom cursor (after leeannpica.com).
// - A 6px dot sits exactly on the pointer.
// - A 38px ring chases it on a spring (it overshoots a little and settles).
// - Moving fast stretches the ring into an oval that turns toward the direction of
//   travel, like a comet; slowing down springs it back to a circle.
// - Over links and buttons the ring grows a little; pressing squashes it.
// - Over a project card it grows into a filled "View" circle (lucasmuro.com.au).
// Mouse and trackpad only; off with reduced motion and on narrow screens.
const fine = window.matchMedia('(hover: hover) and (pointer: fine)');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

const BASE = 38; // ring size, px
const BIG = 78; // "View" circle size, px
const LINK_SCALE = 1.45; // ring size over links and buttons

/** A damped spring: k = stiffness, c = damping. */
class Spring {
  x: number;
  t: number;
  v = 0;
  constructor(x: number, private k: number, private c: number) {
    this.x = x;
    this.t = x;
  }
  step(dt: number) {
    const a = -this.k * (this.x - this.t) - this.c * this.v;
    this.v += a * dt;
    this.x += this.v * dt;
    return this.x;
  }
}

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

export function initCursor() {
  const ring = document.querySelector<HTMLElement>('.cursor-ring');
  const dot = document.querySelector<HTMLElement>('.cursor-dot');
  const label = document.querySelector<HTMLElement>('.cursor-label');
  if (!ring || !dot || !label || !fine.matches || reduceMotion.matches) return;

  const root = document.documentElement;
  const enabled = () => window.innerWidth > 680;
  let mx = -100;
  let my = -100;
  let shown = false;
  let overLink = false; // a link or button
  let overProject = false; // a project link in the HTML (WebGL off)
  let overGL = false; // a card drawn by WebGL

  const px = new Spring(mx, 420, 32);
  const py = new Spring(my, 420, 32);
  const scale = new Spring(1, 300, 18); // link grow + click squash
  const big = new Spring(0, 260, 26); // 0 = ring, 1 = "View" circle
  let angle = 0;

  const show = (on: boolean) => {
    ring.classList.toggle('is-hidden', !on);
    dot.classList.toggle('is-hidden', !on);
  };
  const setBig = () => {
    const on = overProject || overGL;
    big.t = on ? 1 : 0;
    ring.classList.toggle('is-big', on);
    dot.classList.toggle('is-big', on);
  };

  window.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType !== 'mouse') return;
      mx = e.clientX;
      my = e.clientY;
      if (!shown) {
        px.x = px.t = mx;
        py.x = py.t = my;
        px.v = py.v = 0;
        shown = true;
        show(true);
      }
    },
    { passive: true },
  );
  root.addEventListener('pointerleave', () => {
    shown = false;
    show(false);
  });
  document.addEventListener('pointerover', (e) => {
    const el = e.target as Element;
    overProject = !!el.closest?.('a[data-gl-link]');
    overLink = !overProject && !!el.closest?.('a, button, [role="button"], [data-name-trigger]');
    setBig();
  });
  window.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse') scale.v -= 9; // squash, then bounce back
  });
  window.addEventListener('gl:hover', (e) => {
    overGL = !!(e as CustomEvent).detail?.link;
    setBig();
  });
  const sync = () => document.documentElement.classList.toggle('has-cursor', enabled());
  sync();
  window.addEventListener('resize', sync);

  // Astro replaces the <html> attributes on every page change, which dropped the
  // has-cursor class and hid the cursor after opening a project. Carry it over.
  document.addEventListener('astro:before-swap', (e) => {
    const doc = (e as unknown as { newDocument: Document }).newDocument;
    doc.documentElement.classList.toggle('has-cursor', enabled());
  });
  document.addEventListener('astro:after-swap', () => {
    sync();
    overLink = overProject = overGL = false;
    setBig();
  });

  let last = performance.now();
  const loop = (now: number) => {
    const dt = Math.min((now - last) / 1000, 1 / 30) || 1 / 60;
    last = now;

    px.t = mx;
    py.t = my;
    px.step(dt);
    py.step(dt);
    scale.t = overLink ? LINK_SCALE : 1;
    scale.step(dt);
    big.step(dt);
    const b = clamp(big.x, 0, 1);

    // Speed and direction of the ring
    const speed = Math.hypot(px.v, py.v);
    const dir = Math.atan(Math.tan(Math.atan2(py.v, px.v))); // folded to ±90°: an oval looks the same both ways
    const stretch = clamp(speed / 2600, 0, 0.55) * (1 - b);

    const size = BASE * scale.x * (1 - b) + BIG * b;
    const w = Math.max(4, size * (1 + stretch * 1.8));
    const h = Math.max(4, size);

    // Turn toward the direction of travel; hold the angle when nearly still,
    // and straighten out for the "View" circle.
    const goal = b > 0.5 ? 0 : speed < 40 ? angle : dir;
    let diff = goal - angle;
    diff -= Math.PI * Math.round(diff / Math.PI);
    angle += diff * Math.min(1, dt * 22);

    ring.style.width = `${w.toFixed(1)}px`;
    ring.style.height = `${h.toFixed(1)}px`;
    ring.style.margin = `${(-h / 2).toFixed(1)}px 0 0 ${(-w / 2).toFixed(1)}px`;
    ring.style.transform = `translate3d(${px.x.toFixed(1)}px, ${py.x.toFixed(1)}px, 0) rotate(${angle.toFixed(3)}rad)`;
    label.style.transform = `rotate(${(-angle).toFixed(3)}rad)`;
    dot.style.transform = `translate3d(${mx}px, ${my}px, 0)`;

    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
