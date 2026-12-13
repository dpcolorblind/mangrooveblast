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

/** Smooth scroll to the top; resolves when it gets there. */
export function scrollToTopSmooth(): Promise<void> {
  const y = window.scrollY;
  if (y < 1) return Promise.resolve();
  const duration = Math.min(0.6 + y / 3000, 1.3);
  return new Promise((resolve) => {
    if (lenis) {
      lenis.scrollTo(0, {
        duration,
        easing: (t: number) => 1 - Math.pow(1 - t, 4),
        force: true,
        lock: true,
        onComplete: () => resolve(),
      });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      const check = () => (window.scrollY < 1 ? resolve() : requestAnimationFrame(check));
      requestAnimationFrame(check);
    }
    // never hang the navigation
    setTimeout(resolve, duration * 1000 + 400);
  });
}

export function scrollVelocity() {
  return lenis ? lenis.velocity : 0;
}
