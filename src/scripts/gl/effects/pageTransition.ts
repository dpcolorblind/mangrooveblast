// Homepage strip → project page transition (after davidfaure.eu).
//
// 1. Click a card: a ripple runs through it, it flattens out of the strip curve,
//    the other cards slide and fade out, and the page text fades.
// 2. Astro's router loads the project page. The canvas survives (transition:persist).
// 3. The clicked plane flies from its spot to the hero image, tilting, bending like
//    paper and curling at the edge, then settles flat.
// 4. It becomes the hero image, and the text fades up.
//
// Going back home ("Back to home" or the browser's back button) runs it backwards:
// if the hero has been scrolled away the page scrolls up first, the project text fades,
// the hero flies back into its card in the strip, the card curves back into the strip,
// and the others fade in.
import { gsap } from 'gsap';
import { navigate } from 'astro:transitions/client';
import { config } from '../config';
import type { GLApp } from '../App';
import type { Media, Rect } from '../Media';
import { scrollToTopNow, scrollToTopSmooth } from '../../smooth-scroll';
import { hideText, revealText } from '../../split-text';
import { pauseStrip } from '../../strip';

let busy = false;

/** Set while the hero is flying back to the homepage strip. */
type Return = { media: Media; slug: string };
let returning: Return | null = null;

export function initPageTransition(app: GLApp) {
  // window + capture runs before Astro's own link handler on document.
  window.addEventListener('click', (e) => onClick(e, app), true);
  // Every way of leaving a project for the homepage (link or back button) passes through here.
  document.addEventListener('astro:before-preparation', (e) => onBeforePreparation(e, app));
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
  // The return flight starts on page-load, once the strip has placed its cards.
  if (returning) return;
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

// ---------------------------------------------------------------------------
// Backwards: project page → homepage strip

type PreparationEvent = Event & { from: URL; to: URL; loader: () => Promise<void> };

function onBeforePreparation(event: Event, app: GLApp) {
  const e = event as PreparationEvent;
  if (!config.effects.pageTransition || busy) return;
  const fromProject = /^\/work\/[^/]+\/?$/.test(e.from.pathname);
  const toHome = e.to.pathname === '/' || e.to.pathname === '';
  if (!fromProject || !toHome) return;
  const media = app.find(document.querySelector('img[data-gl-hero]'));
  const slug = e.from.pathname.split('/').filter(Boolean)[1];
  if (!media || !slug) return; // no plane: plain page change

  busy = true;
  app.hoverLocked = true;
  const load = e.loader;
  // Run the leave animation first, then let Astro load the homepage.
  e.loader = async () => {
    await leaveProject(app, media);
    app.flying = media;
    returning = { media, slug };
    await load();
  };
}

async function leaveProject(app: GLApp, media: Media) {
  // If the hero has been scrolled out of full view, scroll back up first.
  const hero = media.el.getBoundingClientRect();
  if (hero.top < 0 || hero.bottom > window.innerHeight) await scrollToTopSmooth();
  media.freeze();

  // Project text fades out; the hero stays where it is, ready to fly.
  const { leaveDuration } = config.transition;
  // everything on the page except the hero, whatever the project's own layout is
  const fade = [...document.querySelectorAll('.side-inner, .content > :not(.hero), .site-footer')];
  await new Promise<void>((resolve) => {
    if (!fade.length) return void gsap.delayedCall(leaveDuration * 0.5, resolve);
    gsap.to(fade, { opacity: 0, y: -12, duration: leaveDuration, ease: 'power2.in', stagger: 0.04, onComplete: resolve });
  });
  void app;
}

/** On the homepage, before planes are made: take the return flight, if one is coming. */
export function takeReturn(): (Return & { card: HTMLImageElement | null }) | null {
  if (!returning) return null;
  const card = document.querySelector<HTMLImageElement>(`a[data-strip-card][href="/work/${returning.slug}/"] img[data-gl]`);
  // Keep the card from getting its own plane: the returning one becomes it.
  if (card) card.dataset.glClaimed = '';
  return { ...returning, card };
}

/** Fly the hero back into its card (the forward flight played in reverse). */
export function runReturnFlight(app: GLApp, ret: Return & { card: HTMLImageElement | null }) {
  const { media, card } = ret;
  returning = null;
  const u = media.uniforms;
  const done = () => {
    app.flying = null;
    app.hoverLocked = false;
    busy = false;
  };
  if (!card) {
    gsap.to(u.uAlpha, { value: 0, duration: 0.4, onComplete: () => (done(), app.sync()) });
    return;
  }

  const { flightDuration } = config.transition;
  const from = { ...media.rect };
  const state = { p: 0 };
  const PI = Math.PI;

  // The other cards and the page text wait, then come in as the card lands.
  const others = [...app.medias].filter((m) => m !== media && m.isCard);
  for (const m of others) {
    m.uniforms.uAlpha.value = 0;
    m.offsetY = 60;
  }
  hideText();
  const extras = [...document.querySelectorAll('.home-footer, .grid-floor')];
  if (extras.length) gsap.set(extras, { opacity: 0 });

  gsap.to(state, {
    p: 1,
    duration: flightDuration,
    ease: 'power3.inOut',
    onUpdate: () => {
      const r = card.getBoundingClientRect();
      media.rect = lerpRect(from, { x: r.left, y: r.top, width: r.width, height: r.height }, state.p);
      const arc = Math.sin(state.p * PI);
      u.uBend.value = arc * 0.9;
      u.uCurl.value = arc * 0.7;
      media.mesh.rotation.x = arc * 0.35; // tilts the other way going back
      media.mesh.rotation.z = -arc * 0.05;
      // ease back into the strip's curve over the last part of the flight
      const t = Math.min(Math.max((state.p - 0.55) / 0.45, 0), 1);
      u.uWave.value = t * t * (3 - 2 * t);
    },
    onComplete: () => {
      media.mesh.rotation.set(0, 0, 0);
      u.uBend.value = 0;
      u.uCurl.value = 0;
      media.bind(card);
      delete card.dataset.glClaimed;
      done();
      // a small ripple as it settles, like the click on the way out
      u.uPulseTime.value = 0;
      gsap.timeline()
        .to(u.uPulse, { value: 0.6, duration: 0.15, ease: 'power2.out' }, 0)
        .to(u.uPulseTime, { value: 1, duration: 0.55, ease: 'none' }, 0)
        .to(u.uPulse, { value: 0, duration: 0.4, ease: 'power2.in' }, 0.15);
    },
  });

  const inAt = flightDuration * 0.5;
  others.forEach((m, i) => {
    gsap.to(m.uniforms.uAlpha, { value: 1, duration: 0.6, ease: 'power2.out', delay: inAt + i * 0.03 });
    gsap.to(m, { offsetY: 0, duration: 0.8, ease: 'power3.out', delay: inAt + i * 0.03 });
  });
  gsap.delayedCall(inAt, () => {
    revealText();
    if (extras.length) gsap.to(extras, { opacity: 1, duration: 0.6, ease: 'power2.out' });
  });
}
