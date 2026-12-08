// Hover "Ian." and two photos pop in and follow the cursor with a lag, tilting as
// they move (motion after jesperlandberg.com/full, look from the Figma mockup).
import { gsap } from 'gsap';

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let cleanup: (() => void) | null = null;

export function initNamePhotos() {
  cleanup?.();
  cleanup = null;
  const trigger = document.querySelector<HTMLElement>('[data-name-trigger]');
  const layer = document.querySelector<HTMLElement>('.name-photos');
  if (!trigger || !layer) return;

  let tx = 0;
  let ty = 0;
  let x = 0;
  let y = 0;
  let rot = 0;
  let on = false;

  const show = (px: number, py: number, jump: boolean) => {
    tx = px;
    ty = py;
    if (jump || !on) {
      x = px;
      y = py;
    }
    on = true;
    layer.classList.add('is-on');
  };
  const hide = () => {
    on = false;
    layer.classList.remove('is-on');
  };

  const onEnter = (e: PointerEvent) => show(e.clientX, e.clientY, true);
  const onMove = (e: PointerEvent) => {
    tx = e.clientX;
    ty = e.clientY;
  };
  const onFocus = () => {
    const r = trigger.getBoundingClientRect();
    show(r.left + r.width / 2, r.top + r.height / 2, true);
  };
  trigger.addEventListener('pointerenter', onEnter);
  trigger.addEventListener('pointermove', onMove);
  trigger.addEventListener('pointerleave', hide);
  trigger.addEventListener('focus', onFocus);
  trigger.addEventListener('blur', hide);

  const tick = (_t: number, deltaMs: number) => {
    const k = 1 - Math.pow(1 - 0.12, (deltaMs / 1000) * 60);
    const vx = (tx - x) * k;
    x += vx;
    y += (ty - y) * k;
    // tilt with horizontal speed, easing back to straight
    const targetRot = reduceMotion ? 0 : Math.max(-14, Math.min(14, vx * 0.9));
    rot += (targetRot - rot) * 0.15;
    layer.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${rot.toFixed(2)}deg)`;
  };
  gsap.ticker.add(tick);

  cleanup = () => {
    gsap.ticker.remove(tick);
    trigger.removeEventListener('pointerenter', onEnter);
    trigger.removeEventListener('pointermove', onMove);
    trigger.removeEventListener('pointerleave', hide);
    trigger.removeEventListener('focus', onFocus);
    trigger.removeEventListener('blur', hide);
  };
}
