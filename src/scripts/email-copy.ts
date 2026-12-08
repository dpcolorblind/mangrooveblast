// Click the email to copy it. A Figma-style selection box shows on hover with the
// box's size ("187 × 13"), and says "Email copied" after a click (nithinaruswamy.com).
let resetTimer = 0;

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

function sizeLabel(btn: HTMLElement) {
  const r = btn.getBoundingClientRect();
  return `${Math.round(r.width)} × ${Math.round(r.height)}`;
}

export function initEmailCopy() {
  document.addEventListener('pointerover', (e) => {
    const btn = (e.target as Element).closest?.<HTMLElement>('[data-copy-email]');
    if (!btn || btn.classList.contains('is-copied')) return;
    const tag = btn.querySelector('[data-copy-tag]');
    if (tag) tag.textContent = sizeLabel(btn);
  });
  document.addEventListener('focusin', (e) => {
    const btn = (e.target as Element).closest?.<HTMLElement>('[data-copy-email]');
    const tag = btn?.querySelector('[data-copy-tag]');
    if (btn && tag && !btn.classList.contains('is-copied')) tag.textContent = sizeLabel(btn);
  });
  document.addEventListener('click', async (e) => {
    const btn = (e.target as Element).closest?.<HTMLElement>('[data-copy-email]');
    if (!btn) return;
    const email = btn.dataset.copyEmail ?? '';
    const ok = await copy(email);
    const tag = btn.querySelector('[data-copy-tag]');
    const status = btn.querySelector('[data-copy-status]');
    const msg = ok ? 'Email copied' : email;
    if (tag) tag.textContent = msg;
    if (status) status.textContent = ok ? `Email copied: ${email}` : `Copy failed. The address is ${email}`;
    btn.classList.add('is-copied');
    window.clearTimeout(resetTimer);
    resetTimer = window.setTimeout(() => {
      btn.classList.remove('is-copied');
      if (tag) tag.textContent = sizeLabel(btn);
      if (status) status.textContent = '';
    }, 1800);
  });
}
