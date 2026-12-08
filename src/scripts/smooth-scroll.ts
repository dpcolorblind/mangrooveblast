import Lenis from 'lenis';
import { gsap } from 'gsap';

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Smooth scroll. Its velocity drives the wavy cards.
export const lenis: Lenis | null = reduceMotion ? null : new Lenis({ autoRaf: false, lerp: 0.1 });

if (lenis) {
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
}

export function scrollToTopNow() {
  if (lenis) {
    lenis.scrollTo(0, { immediate: true, force: true });
    lenis.resize();
  } else {
    window.scrollTo(0, 0);
  }
}

export function scrollVelocity() {
  return lenis ? lenis.velocity : 0;
}
