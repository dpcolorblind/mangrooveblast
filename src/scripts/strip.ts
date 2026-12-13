// The homepage project strip: an endless row of cards that moves when you scroll
// (wheel or trackpad) or drag, and drifts slowly on its own when nobody touches it.
// It moves the real <a> cards; WebGL draws them curved (see gl/shaders.ts).
import { gsap } from 'gsap';
import { config } from './gl/config';
import type { GLApp } from './gl/App';

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

type Strip = { destroy(): void; pause(): void };
let current: Strip | null = null;

export function pauseStrip() {
  current?.pause();
}

export function initStrip(app: GLApp | null, focusSlug?: string) {
  current?.destroy();
  current = null;
  const root = document.querySelector<HTMLElement>('[data-strip]');
  if (!root) return;
  const wrap = root.parentElement as HTMLElement;
  const cards = [...root.querySelectorAll<HTMLAnchorElement>('[data-strip-card]')];
  if (!cards.length) return;

  const { strip: cfg } = config;
  let step = 0; // card width + gap
  let total = 0; // one full loop
  let target = 0;
  let offset = 0;
  let idle = cfg.autoplayDelay; // seconds since the last input
  let paused = false;

  const measure = () => {
    const w = cards[0].offsetWidth;
    const style = getComputedStyle(root.closest('.home') ?? root);
    const gap = parseFloat(style.getPropertyValue('--card-gap')) || w * 0.2125;
    step = w + gap;
    total = step * cards.length;
  };
  measure();
  // Start where the Figma frame starts: first card slightly off the left edge.
  offset = target = -cards[0].offsetWidth * 0.1625;
  // Coming back from a project: center that project's card so it can fly back into it,
  // and hold the drift until the card has landed.
  if (focusSlug) {
    const i = cards.findIndex((c) => c.getAttribute('href') === `/work/${focusSlug}/`);
    if (i >= 0) {
      offset = target = (window.innerWidth - cards[0].offsetWidth) / 2 - i * step;
      idle = -config.transition.flightDuration;
    }
  }

  const place = () => {
    for (let i = 0; i < cards.length; i++) {
      let x = i * step + offset;
      x = ((((x + step) % total) + total) % total) - step;
      cards[i].style.transform = `translate3d(${x.toFixed(2)}px,0,0)`;
    }
  };
  place();

  const tick = (_t: number, deltaMs: number) => {
    const dt = Math.min(deltaMs / 1000, 0.05);
    if (paused) {
      if (app) app.speed *= 0.9;
      return;
    }
    idle += dt;
    if (!reduceMotion && !dragging && idle > cfg.autoplayDelay) {
      // ease the drift back in after input stops
      const ramp = Math.min((idle - cfg.autoplayDelay) / 1.2, 1);
      target -= cfg.autoplay * dt * ramp;
    }
    const prev = offset;
    const k = 1 - Math.pow(1 - cfg.ease, dt * 60);
    offset += (target - offset) * k;
    if (app) app.speed = (offset - prev) / (dt * 60 || 1);
    place();
  };
  // Run before the WebGL tick so the planes read this frame's positions.
  gsap.ticker.add(tick, false, true);

  // Wheel and trackpad
  const onWheel = (e: WheelEvent) => {
    if (paused) return;
    e.preventDefault();
    const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    const px = e.deltaMode === 1 ? d * 32 : d;
    target -= px * cfg.wheelFactor;
    idle = 0;
  };
  window.addEventListener('wheel', onWheel, { passive: false });

  // Drag
  let dragging = false;
  let startX = 0;
  let startTarget = 0;
  let moved = 0;
  let pointerId = -1;
  const onDown = (e: PointerEvent) => {
    if (paused || pointerId !== -1 || (e.pointerType === 'mouse' && e.button !== 0)) return;
    pointerId = e.pointerId;
    dragging = true;
    moved = 0;
    startX = e.clientX;
    startTarget = target;
    idle = 0;
    wrap.setPointerCapture(e.pointerId);
  };
  const onMove = (e: PointerEvent) => {
    if (!dragging || e.pointerId !== pointerId) return;
    const dx = e.clientX - startX;
    moved = Math.max(moved, Math.abs(dx));
    target = startTarget + dx * 1.15;
    idle = 0;
    if (app && moved > 6) app.hoverLocked = true;
  };
  const onUp = (e: PointerEvent) => {
    if (e.pointerId !== pointerId) return;
    pointerId = -1;
    dragging = false;
    if (app) app.hoverLocked = false;
    // A tap (not a drag) on the WebGL strip opens the card under the cursor.
    if (moved < 6 && app && document.documentElement.classList.contains('gl-on')) {
      const hit = app.hitTest(e.clientX, e.clientY);
      const link = hit?.media.el.closest<HTMLAnchorElement>('a[data-gl-link]');
      if (link) link.click();
    }
  };
  // With WebGL off, a drag shouldn't also open the card it ended on.
  const onClickCapture = (e: MouseEvent) => {
    if (moved >= 6) {
      e.preventDefault();
      e.stopImmediatePropagation();
      moved = 0;
    }
  };
  wrap.addEventListener('pointerdown', onDown);
  wrap.addEventListener('pointermove', onMove);
  wrap.addEventListener('pointerup', onUp);
  wrap.addEventListener('pointercancel', onUp);
  wrap.addEventListener('click', onClickCapture, true);

  // Keyboard: arrow keys move the strip, and a focused card scrolls into view.
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'ArrowRight') (target -= step, (idle = 0));
    if (e.key === 'ArrowLeft') (target += step, (idle = 0));
  };
  window.addEventListener('keydown', onKey);
  const onFocus = (e: FocusEvent) => {
    const card = (e.target as Element).closest<HTMLAnchorElement>('[data-strip-card]');
    if (!card) return;
    const r = card.getBoundingClientRect();
    target += window.innerWidth / 2 - (r.left + r.width / 2);
    idle = -2;
  };
  root.addEventListener('focusin', onFocus);

  const onResize = () => {
    const ratio = step ? offset / step : 0;
    measure();
    offset = target = ratio * step;
  };
  window.addEventListener('resize', onResize);

  current = {
    pause() {
      paused = true;
    },
    destroy() {
      gsap.ticker.remove(tick);
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onResize);
      if (app) {
        app.speed = 0;
        app.hoverLocked = false;
      }
    },
  };
}

export function destroyStrip() {
  current?.destroy();
  current = null;
}

