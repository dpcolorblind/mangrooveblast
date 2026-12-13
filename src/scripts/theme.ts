// Light / dark switch. Starts dark (data-theme="dark" in Base.astro), remembers each visitor's choice.
const root = document.documentElement;

function current() {
  return root.dataset.theme === 'dark' ? 'dark' : 'light';
}

function syncButton() {
  document.querySelectorAll('[data-theme-toggle]').forEach((b) => b.setAttribute('aria-pressed', String(current() === 'dark')));
}

export function initTheme() {
  document.addEventListener('click', (e) => {
    if (!(e.target as Element).closest?.('[data-theme-toggle]')) return;
    const next = current() === 'dark' ? 'light' : 'dark';
    if (next === 'dark') root.dataset.theme = 'dark';
    else delete root.dataset.theme;
    try {
      localStorage.setItem('theme', next);
    } catch {}
    syncButton();
  });
  // Astro replaces <html> attributes on page change: carry the theme over.
  document.addEventListener('astro:before-swap', (e) => {
    const doc = (e as unknown as { newDocument: Document }).newDocument;
    if (current() === 'dark') doc.documentElement.dataset.theme = 'dark';
    else delete doc.documentElement.dataset.theme;
  });
  document.addEventListener('astro:page-load', syncButton);
  syncButton();
}
