import { gsap } from 'gsap';

const escapeHtml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Wraps each letter of [data-split] headings in a span, keeping <br> line breaks.
export function splitText(root: ParentNode = document) {
  const els = root.querySelectorAll<HTMLElement>('[data-split]:not([data-split-done])');
  els.forEach((el) => {
    const label = el.textContent?.trim() ?? '';
    const lines = el.innerHTML.split(/<br[^>]*>/i);
    el.innerHTML = lines
      .map((line) => {
        const tmp = document.createElement('div');
        tmp.innerHTML = line;
        const text = tmp.textContent ?? '';
        const words = text.split(/(\s+)/).map((part) =>
          /^\s+$/.test(part)
            ? ' '
            : `<span style="display:inline-block;white-space:nowrap">${[...part]
                .map((c) => `<span class="split-char">${escapeHtml(c)}</span>`)
                .join('')}</span>`,
        );
        return `<span class="split-line" aria-hidden="true">${words.join('')}</span>`;
      })
      .join('');
    el.setAttribute('aria-label', label);
    el.dataset.splitDone = '';
  });
}

// Hide letters below their line, ready to rise.
export function hideText(root: ParentNode = document) {
  splitText(root);
  const chars = root.querySelectorAll('[data-split] .split-char');
  const reveals = root.querySelectorAll('[data-reveal]');
  if (chars.length) gsap.set(chars, { yPercent: 110 });
  if (reveals.length) gsap.set(reveals, { opacity: 0, y: 24 });
}

// Letters rise in one by one, then supporting text fades up.
export function revealText(root: ParentNode = document, delay = 0) {
  splitText(root);
  const tl = gsap.timeline({ delay });
  const chars = root.querySelectorAll('[data-split] .split-char');
  const reveals = root.querySelectorAll('[data-reveal]');
  if (chars.length) tl.fromTo(
    chars,
    { yPercent: 110 },
    { yPercent: 0, duration: 0.9, ease: 'power3.out', stagger: 0.022 },
  );
  if (reveals.length) tl.fromTo(
    reveals,
    { opacity: 0, y: 24 },
    { opacity: 1, y: 0, duration: 0.8, ease: 'power2.out', stagger: 0.08 },
    '-=0.6',
  );
  return tl;
}
