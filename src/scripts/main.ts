// Runs once per visit (Astro keeps this module alive across page changes).
import { lenis, scrollToTopNow } from './smooth-scroll';
import { config } from './gl/config';
import { GLApp, webglAvailable } from './gl/App';
import { initPageTransition, takeReturn, runReturnFlight } from './gl/effects/pageTransition';
import { revealText } from './split-text';
import { initStrip, destroyStrip } from './strip';
import { initCursor } from './cursor';
import { initEmailCopy } from './email-copy';
import { initTheme } from './theme';
import { initNamePhotos } from './name-photos';
import { initRoleRotator } from './role-rotator';
import { initTextLens } from './text-lens';
import { initProjectVideos, destroyProjectVideos } from './project-videos';

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const inFrame = window.self !== window.top;
const canvas = document.querySelector<HTMLCanvasElement>('canvas.gl-canvas');

let app: GLApp | null = null;
if (canvas && webglAvailable() && !reduceMotion && !(config.disableInFrames && inFrame)) {
  try {
    app = new GLApp(canvas);
  } catch (err) {
    console.warn('WebGL effects turned off:', err);
    app = null;
  }
}

function markGL() {
  document.documentElement.classList.toggle('gl-on', !!app);
}

if (app) initPageTransition(app);
initCursor();
initEmailCopy();
initTheme();

document.addEventListener('astro:before-swap', () => {
  destroyStrip();
  destroyProjectVideos();
});

// Astro copies <html> attributes from the new page on navigation, so re-apply the class.
document.addEventListener('astro:after-swap', () => {
  markGL();
  if (!app?.flying) scrollToTopNow();
});

let first = true;
document.addEventListener('astro:page-load', () => {
  markGL();
  const home = document.documentElement.dataset.page === 'home';
  if (lenis) home ? lenis.stop() : lenis.start();
  // Coming back from a project with "Back to home": the hero flies back into its card.
  const ret = app ? takeReturn() : null;
  app?.sync();
  initStrip(app, ret?.slug);
  if (app && ret) runReturnFlight(app, ret);
  initNamePhotos();
  initRoleRotator();
  initTextLens();
  initProjectVideos();
  // Text fades up on the first visit and on ordinary page changes.
  // After the card flight, the transition reveals the text itself.
  const arrivingByFlight = !!app?.flying;
  if (!reduceMotion && !arrivingByFlight) revealText(document, first ? 0.15 : 0);
  first = false;
});
