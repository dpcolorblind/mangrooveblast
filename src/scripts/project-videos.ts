// Project page videos (<video data-autoplay>): play muted while on screen, pause when off.
//
// This runs on every page change (astro:page-load in main.ts), not just once. The site
// uses Astro's ClientRouter, which runs a page's own <script> only the first time that
// page is opened in a visit, so a script inside the project page would not run again
// when you came back to it. The videos use preload="none", so without play() they
// never load: that was why they only appeared after a full browser refresh.
//
// iPhones can refuse to autoplay even muted video (Low Power Mode, data saver). When
// that happens the video shows its native play button, and the next tap anywhere on
// the page starts every video that is on screen (a tap is allowed to start playback).

/** Start loading this far before a video scrolls into view. */
const LOAD_AHEAD = '200px 0px';
/** Share of the video that must be on screen before it plays. */
const VISIBLE_SHARE = 0.25;

const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let observers: IntersectionObserver[] = [];
const onScreen = new Set<HTMLVideoElement>();
const blocked = new Set<HTMLVideoElement>();

function tryPlay(v: HTMLVideoElement) {
  v.muted = true;
  v.play().then(
    () => {
      blocked.delete(v);
      v.controls = false;
    },
    (err: DOMException) => {
      // AbortError = paused again before it started (scrolled away): not a refusal.
      if (err?.name !== 'NotAllowedError') return;
      blocked.add(v);
      v.controls = true; // native play button, so it can always be started by hand
    },
  );
}

// A tap is a user gesture: use it to start any refused video that is on screen.
function onTap() {
  blocked.forEach((v) => {
    if (onScreen.has(v)) tryPlay(v);
  });
}

export function initProjectVideos() {
  destroyProjectVideos();
  const videos = document.querySelectorAll<HTMLVideoElement>('video[data-autoplay]');
  if (!videos.length) return;
  videos.forEach((v) => {
    // Set in code too: videos that arrive through a page swap can lose the muted flag,
    // and browsers only autoplay muted video.
    v.muted = true;
    v.defaultMuted = true;
    v.playsInline = true;
    v.setAttribute('playsinline', '');
    v.setAttribute('webkit-playsinline', '');
    if (reduce) {
      v.controls = true;
      return;
    }
    // If the first play() came too early (still loading), try again once it can play.
    v.addEventListener('canplay', () => {
      if (onScreen.has(v) && v.paused) tryPlay(v);
    });
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          onScreen.add(v);
          tryPlay(v);
        } else {
          onScreen.delete(v);
          v.pause();
        }
      },
      { threshold: VISIBLE_SHARE, rootMargin: LOAD_AHEAD },
    );
    io.observe(v);
    observers.push(io);
  });
  document.addEventListener('touchend', onTap, { passive: true });
  document.addEventListener('click', onTap);
}

export function destroyProjectVideos() {
  observers.forEach((io) => io.disconnect());
  observers = [];
  onScreen.clear();
  blocked.clear();
  document.removeEventListener('touchend', onTap);
  document.removeEventListener('click', onTap);
  // stop the old page's videos before it is swapped out
  document.querySelectorAll<HTMLVideoElement>('video[data-autoplay]').forEach((v) => v.pause());
}
