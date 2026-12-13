// Turn effects on or off and tune them here.

/** True on touch screens without a mouse (phones, tablets). */
export const isTouch = window.matchMedia('(hover: none), (pointer: coarse)').matches;
export const config = {
  effects: {
    stripCurve: true, // project strip curves like the inside of a cylinder (jesperlandberg.com)
    hoverRipple: true, // liquid ripple under the cursor on a hovered card (jesperlandberg.com)
    pageTransition: true, // card flies into the project page hero (davidfaure.eu)
  },

  strip: {
    cylinder: 0.55, // how much cards toward the screen edges curve toward you (0 = flat)
    idleWave: 3, // px the top and bottom edges ripple when the strip is still
    speedWave: 0.75, // extra px of ripple per px/frame of strip speed
    maxSpeed: 40, // caps how hard a fast drag can bend the cards
    autoplay: 28, // px per second the strip drifts when nobody is touching it
    autoplayDelay: 1.2, // seconds after a drag or scroll before the drift resumes
    wheelFactor: 0.9, // how far one wheel/trackpad step moves the strip
    ease: 0.085, // how quickly the strip catches up with input (lower = smoother)
  },

  ripple: {
    strength: 0.022, // how far the image is pushed by the ripple
    frequency: 36, // ring count
    speed: 5, // how fast the rings travel outward
    bulge: 0.14, // lens bulge under the cursor
    edgeWave: 9, // px the card's edges bend near the cursor (0 = straight edges)
    edgeFrequency: 14, // waves across the card
    edgeSpeed: 4, // how fast the edge waves travel
  },

  // Phones and tablets (touch screens, no mouse). Settings that keep them smooth.
  touch: {
    maxPixelRatio: 1.5, // WebGL resolution cap (desktop uses 2); higher = sharper but slower
    antialias: false, // smoothing of plane edges; costs a lot on phones
    glProjectShots: false, // false = project page videos/images show as normal HTML (they play reliably on iPhone)
    dragEase: 0.35, // how tightly the strip follows your finger while dragging (desktop uses strip.ease)
    flick: 12, // how far the strip keeps gliding after you let go of a fast swipe (0 = stops at your finger)
  },

  transition: {
    leaveDuration: 0.55, // ripple + other cards fading out, before the page changes
    flightDuration: 1.2, // card flying to the project page hero
  },

  // Stacki (and other editors) show the site inside a frame. Turning WebGL off there
  // keeps the real <img> tags visible so you can select and edit them.
  disableInFrames: true,
};
