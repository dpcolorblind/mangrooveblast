// Click the email to copy it. A Figma-style selection box shows on hover with a
// label, and the label scrambles into "Email copied" after a click (nithinaruswamy.com).
const HOVER_LABEL = 'Click to steal my email';
const COPIED_LABEL = 'Email copied';
let resetTimer = 0;
const GLYPHS = 'abcdefghijklmnopqrstuvwxyz0123456789·×@';

// Scramble from the current label to the new one (nithinaruswamy.com): random
// characters settle into the new text from left to right, about half a second.
function scramble(tag: Element, to: string) {
  const from = tag.textContent ?? '';
  const steps = 13;
  let step = 0;
  const prev = (tag as HTMLElement & { _scr?: number })._scr;
  if (prev) window.clearInterval(prev);
  const id = window.setInterval(() => {
    step++;
    const len = Math.round(from.length + (to.length - from.length) * Math.min(step / steps, 1));
    const fixed = Math.floor((to.length * step) / steps);
    let out = to.slice(0, fixed);
    for (let i = fixed; i < len; i++) out += to[i] === ' ' ? ' ' : GLYPHS[(Math.random() * GLYPHS.length) | 0];
    tag.textContent = step >= steps ? to : out;
    if (step >= steps) window.clearInterval(id);
  }, 40);
  (tag as HTMLElement & { _scr?: number })._scr = id;
}

async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;opacity:0;pointer-events:none';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch {}
    ta.remove();
    return ok;
  }
}

function hoverLabel(_btn: HTMLElement) {
  return HOVER_LABEL;
}

export function initEmailCopy() {
  document.addEventListener('pointerover', (e) => {
    const btn = (e.target as Element).closest?.<HTMLElement>('[data-copy-email]');
    if (!btn || btn.classList.contains('is-copied')) return;
    const tag = btn.querySelector('[data-copy-tag]');
    if (tag) tag.textContent = hoverLabel(btn);
  });
  document.addEventListener('focusin', (e) => {
    const btn = (e.target as Element).closest?.<HTMLElement>('[data-copy-email]');
    const tag = btn?.querySelector('[data-copy-tag]');
    if (btn && tag && !btn.classList.contains('is-copied')) tag.textContent = hoverLabel(btn);
  });
  document.addEventListener('click', async (e) => {
    const btn = (e.target as Element).closest?.<HTMLElement>('[data-copy-email]');
    if (!btn) return;
    const email = btn.dataset.copyEmail ?? '';
    const ok = await copy(email);
    const tag = btn.querySelector('[data-copy-tag]');
    const status = btn.querySelector('[data-copy-status]');
    const msg = ok ? COPIED_LABEL : email;
    if (tag) scramble(tag, msg);
    if (status) status.textContent = ok ? `Email copied: ${email}` : `Copy failed. The address is ${email}`;
    btn.classList.add('is-copied');
    window.clearTimeout(resetTimer);
    resetTimer = window.setTimeout(() => {
      btn.classList.remove('is-copied');
      if (tag) scramble(tag, hoverLabel(btn));
      if (status) status.textContent = '';
    }, 1800);
  });
}
