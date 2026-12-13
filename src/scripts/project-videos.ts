// Project page videos (<video data-autoplay>): play muted while on screen, pause when off.
//
// This runs on every page change (astro:page-load in main.ts), not just once. The site
// uses Astro's ClientRouter, which runs a page's own <script> only the first time that
// page is opened in a visit, so a script inside the project page would not run again
// when you came back to it. The videos use preload="none", so without play() they
// never load: that was why they only appeared after a full browser refresh.
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let observers: IntersectionObserver[] = [];

export function initProjectVideos() {
  destroyProjectVideos();
  document.querySelectorAll<HTMLVideoElement>('video[data-autoplay]').forEach((v) => {
    // Set in code too: videos that arrive through a page swap can lose the muted flag,
    // and browsers only autoplay muted video.
    v.muted = true;
    v.playsInline = true;
    if (reduce) {
      v.controls = true;
      return;
    }
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) v.play().catch(() => {});
        else v.pause();
      },
      { threshold: 0.25, rootMargin: '200px 0px' }, // start loading a little before it scrolls in
    );
    io.observe(v);
    observers.push(io);
  });
}

export function destroyProjectVideos() {
  observers.forEach((io) => io.disconnect());
  observers = [];
  // stop the old page's videos before it is swapped out
  document.querySelectorAll<HTMLVideoElement>('video[data-autoplay]').forEach((v) => v.pause());
}
