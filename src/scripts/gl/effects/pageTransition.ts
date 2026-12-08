// Homepage strip → project page transition (after davidfaure.eu).
//
// 1. Click a card: a ripple runs through it, it flattens out of the strip curve,
//    the other cards slide and fade out, and the page text fades.
// 2. Astro's router loads the project page. The canvas survives (transition:persist).
// 3. The clicked plane flies from its spot to the hero image, tilting, bending like
//    paper and curling at the edge, then settles flat.
// 4. It becomes the hero image, and the text fades up.
import { gsap } from 'gsap';
import { navigate } from 'astro:transitions/client';
import { config } from '../config';
import type { GLApp } from '../App';
import type { Rect } from '../Media';
import { scrollToTopNow } from '../../smooth-scroll';
import { hideText, revealText } from '../../split-text';
import { pauseStrip } from '../../strip';

let busy = false;

export function initPageTransition(app: GLApp) {
  // window + capture runs before Astro's own link handler on document.
  window.addEventListener('click', (e) => onClick(e, app), true);
  document.addEventListener('astro:after-swap', () => onAfterSwap(app));
}

function onClick(e: MouseEvent, app: GLApp) {
  if (!config.effects.pageTransition) return;
  const link = (e.target as Element | null)?.closest<HTMLAnchorElement>('a[data-gl-link]');
  if (!link || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const media = app.find(link.querySelector('img[data-gl]'));
  if (!media) return; // no plane: let the router handle it normally
  e.preventDefault();
  e.stopImmediatePropagation();
  if (busy) return;
  busy = true;

  pauseStrip();
  app.hoverLocked = true;
  media.freeze();

  const { leaveDuration } = config.transition;
  const u = media.uniforms;
  const tl = gsap.timeline({
    onComplete: () => {
      app.flying = media;
      navigate(link.href);
    },
  });

  // Ripple through the clicked card; it flattens out of the curve and loses the hover ripple.
  tl.to(u.uPulse, { value: 1, duration: leaveDuration * 0.3, ease: 'power2.out' }, 0);
  tl.to(u.uPulseTime, { value: 1, duration: leaveDuration, ease: 'none' }, 0);
  tl.to(u.uPulse, { value: 0, duration: leaveDuration * 0.7, ease: 'power2.in' }, leaveDuration * 0.3);
  tl.to(u.uWave, { value: 0, duration: leaveDuration, ease: 'power2.inOut' }, 0);
  tl.to(u.uHoverAmt, { value: 0, duration: leaveDuration * 0.6, ease: 'power2.out' }, 0);

  // Other cards slide down and fade; the page text fades.
  for (const other of app.medias) {
    if (other === media) continue;
    tl.to(other, { offsetY: 60, duration: leaveDuration, ease: 'power2.in' }, 0);
    tl.to(other.uniforms.uAlpha, { value: 0, duration: leaveDuration, ease: 'power2.in' }, 0);
  }
  const fade = [...document.querySelectorAll('.intro, .home-footer, .grid-floor')];
  if (fade.length) tl.to(fade, { opacity: 0, duration: leaveDuration * 0.8, ease: 'power1.in' }, 0);
}

function lerpRect(a: Rect, b: Rect, t: number): Rect {
  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
    width: a.width + (b.width - a.width) * t,
    height: a.height + (b.height - a.height) * t,
  };
}

function onAfterSwap(app: GLApp) {
  const media = app.flying;
  busy = false;
  app.hoverLocked = false;
  if (!media) return;

  scrollToTopNow();
  const hero = document.querySelector<HTMLImageElement>('img[data-gl-hero]');
  if (!hero) {
    // No landing spot on this page: just fade the plane out.
    app.flying = null;
    gsap.to(media.uniforms.uAlpha, { value: 0, duration: 0.4, onComplete: () => app.sync() });
    return;
  }

  // Keep the hero from getting its own plane: the flying one becomes it.
  hero.dataset.glClaimed = '';
  hideText();

  const from = { ...media.rect };
  const state = { p: 0 };
  const u = media.uniforms;
  const PI = Math.PI;
  u.uWave.value = 0;

  gsap.to(state, {
    p: 1,
    duration: config.transition.flightDuration,
    ease: 'power3.inOut',
    onUpdate: () => {
      const r = hero.getBoundingClientRect();
      media.rect = lerpRect(from, { x: r.left, y: r.top, width: r.width, height: r.height }, state.p);
      const arc = Math.sin(state.p * PI); // 0 at the ends, 1 mid-flight
      u.uBend.value = arc * 0.9;
      u.uCurl.value = arc * 0.7;
      media.mesh.rotation.x = -arc * 0.35;
      media.mesh.rotation.z = arc * 0.05;
    },
    onComplete: () => {
      media.mesh.rotation.set(0, 0, 0);
      u.uBend.value = 0;
      u.uCurl.value = 0;
      media.bind(hero);
      delete hero.dataset.glClaimed;
      app.flying = null;
    },
  });
  // Text starts fading up while the card is landing.
  gsap.delayedCall(config.transition.flightDuration * 0.55, () => revealText());
}
