// Custom cursor (from lucasmuro.com.au): a small circle that follows the mouse with
// a little lag, and grows into a "View" circle over project cards.
const fine = window.matchMedia('(pointer: fine)');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

export function initCursor() {
  const el = document.querySelector<HTMLElement>('.cursor');
  if (!el || !fine.matches || reduceMotion.matches) return;

  const root = document.documentElement;
  const enabled = () => window.innerWidth > 680;
  let tx = -100;
  let ty = -100;
  let cx = tx;
  let cy = ty;
  let shown = false;
  let overLink = false; // a project link in the HTML (WebGL off)
  let overGL = false; // a card drawn by WebGL

  const setBig = () => el.classList.toggle('is-big', overLink || overGL);

  window.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType !== 'mouse') return;
      tx = e.clientX;
      ty = e.clientY;
      if (!shown) {
        cx = tx;
        cy = ty;
        shown = true;
        el.classList.remove('is-hidden');
      }
    },
    { passive: true },
  );
  root.addEventListener('pointerleave', () => {
    shown = false;
    el.classList.add('is-hidden');
  });
  document.addEventListener('pointerover', (e) => {
    overLink = !!(e.target as Element).closest?.('a[data-gl-link]');
    setBig();
  });
  window.addEventListener('gl:hover', (e) => {
    overGL = !!(e as CustomEvent).detail?.link;
    setBig();
  });
  document.addEventListener('astro:after-swap', () => {
    overLink = false;
    overGL = false;
    setBig();
  });

  const sync = () => root.classList.toggle('has-cursor', enabled());
  sync();
  window.addEventListener('resize', sync);
  el.classList.add('is-hidden');

  const loop = () => {
    cx += (tx - cx) * 0.18;
    cy += (ty - cy) * 0.18;
    el.style.transform = `translate3d(${cx}px, ${cy}px, 0) translate(-50%, -50%)`;
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
