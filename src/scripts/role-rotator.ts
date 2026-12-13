// "Web Designer" → "Graphic Designer" → "Print Designer" → "Lottie Animator", looping.
// Each change scrambles: random letters settle into the next word from left to right
// (the same effect as the email label, after nithinaruswamy.com). Letters still
// scrambling are blurred and come into focus as they settle, while the box eases to
// the new word's width (after karthikdesigns.co). Words come from data-roles.
const INTERVAL = 4000; // ms each word stays
const TICK = 40; // ms between scramble frames
const STEPS = 14; // frames per change (~0.55s)
const GLYPHS = 'abcdefghijklmnopqrstuvwxyz'; // random letters are lowercase only
const BLUR = 3; // px blur on letters that are still scrambling

let timer = 0;

// Each letter is its own span so the text lens (scripts/text-lens.ts) can magnify it.
// Spaces become non-breaking, since a span holding a plain space would collapse.
const letter = (ch: string, style = '') =>
  `<span class="lens-ch"${style ? ` style="${style}"` : ''}>${ch === ' ' ? '&nbsp;' : ch}</span>`;
const letters = (word: string) => [...word].map((c) => letter(c)).join('');
let scrambleId = 0;

export function initRoleRotator() {
  window.clearInterval(timer);
  window.clearInterval(scrambleId);
  const el = document.querySelector<HTMLElement>('[data-role-rotator]');
  const text = el?.querySelector<HTMLElement>('.role-text');
  if (!el || !text) return;
  const roles = (el.dataset.roles ?? '').split('|').map((r) => r.trim()).filter(Boolean);
  if (roles.length < 2) return;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Screen readers get the whole list once instead of a word that keeps changing.
  el.setAttribute('role', 'text');
  el.setAttribute('aria-label', roles.join(', '));
  text.setAttribute('aria-hidden', 'true');
  let index = 0;

  // Measure a word's width in the role's own font.
  const measure = (word: string) => {
    const probe = document.createElement('span');
    probe.className = 'role-text';
    probe.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap';
    probe.textContent = word;
    el.appendChild(probe);
    const w = probe.getBoundingClientRect().width;
    probe.remove();
    return w;
  };
  el.style.width = `${measure(roles[0])}px`;

  text.innerHTML = letters(roles[0]);

  const scramble = (from: string, to: string) => {
    window.clearInterval(scrambleId);
    if (reduceMotion) {
      text.innerHTML = letters(to);
      return;
    }
    let step = 0;
    scrambleId = window.setInterval(() => {
      step++;
      const t = Math.min(step / STEPS, 1);
      const len = Math.round(from.length + (to.length - from.length) * t);
      const fixed = Math.floor(to.length * t);
      if (step >= STEPS) {
        text.innerHTML = letters(to);
        window.clearInterval(scrambleId);
        return;
      }
      // Settled letters are sharp; the scrambling ones blur more the further they are
      // from the settled part, so the word sharpens from left to right.
      let html = letters(to.slice(0, fixed));
      for (let i = fixed; i < len; i++) {
        const ch = to[i] === ' ' ? ' ' : GLYPHS[(Math.random() * GLYPHS.length) | 0];
        const blur = Math.min(1, (i - fixed + 1) / 3) * BLUR;
        html += letter(ch, `filter:blur(${blur.toFixed(1)}px);opacity:${(1 - blur / (BLUR * 2.2)).toFixed(2)}`);
      }
      text.innerHTML = html;
    }, TICK);
  };

  const next = () => {
    if (document.hidden || !el.isConnected) return;
    const from = roles[index];
    index = (index + 1) % roles.length;
    const to = roles[index];
    el.style.width = `${measure(to)}px`;
    scramble(from, to);
  };

  timer = window.setInterval(next, INTERVAL);
  // Re-measure if the font size changes (resize across the mobile breakpoint).
  const onResize = () => {
    if (el.isConnected) el.style.width = `${measure(roles[index])}px`;
  };
  window.addEventListener('resize', onResize);
  document.addEventListener(
    'astro:before-swap',
    () => {
      window.clearInterval(timer);
      window.clearInterval(scrambleId);
      window.removeEventListener('resize', onResize);
    },
    { once: true },
  );
}
