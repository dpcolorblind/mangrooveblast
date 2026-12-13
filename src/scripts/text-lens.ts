// Magnifying lens over text (after jesperlandberg.com/full). Works on every
// [data-text-lens] element: the homepage intro and the project page's Overview.
// Each letter is its own span. Letters near the cursor grow and are pushed outward,
// so the words under it swell like they're under glass, with no hard edges.
//
// The rotating job title builds its own letter spans (scripts/role-rotator.ts) with the
// same .lens-ch class, so it magnifies too. When its letters change, the lens notices
// and measures them again.
//
// (This replaced an SVG displacement filter, which Chrome drew as a hard-edged box
// on retina screens.)
const RADIUS = 110; // px, half the lens width
const RADIUS_Y = 60; // px, half the lens height (about a line and a half)
const STRENGTH = 0.38; // how much letters grow at the center (0.38 = 38% bigger)
const PUSH = 0.22; // how far letters are pushed out from the center, as a share of their distance

const fine = window.matchMedia('(hover: hover) and (pointer: fine)');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let cleanups: (() => void)[] = [];

// Wrap every letter in a span (words stay unbroken). The role rotator makes its own.
function splitLetters(root: HTMLElement) {
  if (root.dataset.lensSplit !== undefined) return;
  root.dataset.lensSplit = '';
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) =>
      n.parentElement?.closest('[data-role-rotator], .lens-ch') || !n.textContent?.trim()
        ? NodeFilter.FILTER_REJECT
        : NodeFilter.FILTER_ACCEPT,
  });
  const nodes: Text[] = [];
  while (walker.nextNode()) nodes.push(walker.currentNode as Text);
  for (const node of nodes) {
    const frag = document.createDocumentFragment();
    for (const part of node.textContent!.split(/(\s+)/)) {
      if (!part) continue;
      if (/^\s+$/.test(part)) {
        frag.append(document.createTextNode(' '));
        continue;
      }
      const word = document.createElement('span');
      word.className = 'lens-word';
      for (const ch of part) {
        const s = document.createElement('span');
        s.className = 'lens-ch';
        s.textContent = ch;
        word.append(s);
      }
      frag.append(word);
    }
    node.replaceWith(frag);
  }
}

// A letter's center relative to the root, ignoring transforms (the lens's own and the
// text's fade-in), so it can be measured while letters are magnified.
function centerOf(ch: HTMLElement, root: HTMLElement) {
  let x = ch.offsetWidth / 2;
  let y = ch.offsetHeight / 2;
  let node: HTMLElement | null = ch;
  while (node && node !== root) {
    x += node.offsetLeft;
    y += node.offsetTop;
    node = node.offsetParent as HTMLElement | null;
  }
  return { x, y };
}

function attach(el: HTMLElement) {
  splitLetters(el);
  // The root is the offsetParent its letters are measured against.
  if (getComputedStyle(el).position === 'static') el.style.position = 'relative';

  let chars: HTMLElement[] = [];
  let centers: { x: number; y: number }[] = [];
  let dirty = true;
  const measure = () => {
    chars = [...el.querySelectorAll<HTMLElement>('.lens-ch')];
    centers = chars.map((c) => centerOf(c, el));
    dirty = false;
  };
  // The rotating job title swaps its letters every few seconds.
  const observer = new MutationObserver(() => (dirty = true));
  observer.observe(el, { childList: true, subtree: true });

  let tx = 0;
  let ty = 0;
  let x = 0;
  let y = 0;
  let amt = 0;
  let target = 0;
  let raf = 0;

  const loop = () => {
    if (dirty) measure();
    x += (tx - x) * 0.22;
    y += (ty - y) * 0.22;
    amt += (target - amt) * 0.14;
    const resting = target === 0 && amt < 0.005;
    for (let i = 0; i < chars.length; i++) {
      const c = centers[i];
      const dx = c.x - x;
      const dy = c.y - y;
      const r2 = (dx / RADIUS) ** 2 + (dy / RADIUS_Y) ** 2;
      const fall = resting || r2 >= 1 ? 0 : (1 - r2) ** 2 * amt;
      const s = chars[i].style;
      if (fall === 0) {
        if (s.transform) s.transform = '';
        continue;
      }
      s.transform = `translate(${(dx * fall * PUSH).toFixed(2)}px, ${(dy * fall * PUSH).toFixed(2)}px) scale(${(1 + fall * STRENGTH).toFixed(3)})`;
    }
    if (resting) {
      amt = 0;
      raf = 0;
      return;
    }
    raf = requestAnimationFrame(loop);
  };
  const start = () => {
    if (!raf) raf = requestAnimationFrame(loop);
  };

  // Cursor position relative to the root's padding box (what offsetLeft/Top count from).
  const local = (e: PointerEvent) => {
    const r = el.getBoundingClientRect();
    return { lx: e.clientX - r.left - el.clientLeft, ly: e.clientY - r.top - el.clientTop };
  };
  const onEnter = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    dirty = true;
    const { lx, ly } = local(e);
    if (amt < 0.01) (x = lx), (y = ly);
    tx = lx;
    ty = ly;
    target = 1;
    start();
  };
  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    const { lx, ly } = local(e);
    tx = lx;
    ty = ly;
  };
  const onLeave = () => {
    target = 0;
    start();
  };
  const onResize = () => (dirty = true);
  el.addEventListener('pointerenter', onEnter);
  el.addEventListener('pointermove', onMove);
  el.addEventListener('pointerleave', onLeave);
  window.addEventListener('resize', onResize);

  return () => {
    cancelAnimationFrame(raf);
    observer.disconnect();
    el.querySelectorAll<HTMLElement>('.lens-ch').forEach((c) => (c.style.transform = ''));
    el.removeEventListener('pointerenter', onEnter);
    el.removeEventListener('pointermove', onMove);
    el.removeEventListener('pointerleave', onLeave);
    window.removeEventListener('resize', onResize);
  };
}

export function initTextLens() {
  cleanups.forEach((c) => c());
  cleanups = [];
  if (!fine.matches || reduceMotion.matches) return;
  document.querySelectorAll<HTMLElement>('[data-text-lens]').forEach((el) => cleanups.push(attach(el)));
}
