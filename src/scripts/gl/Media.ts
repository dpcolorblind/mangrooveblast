// One WebGL plane drawn in place of one <img data-gl> or <video data-gl>.
import * as THREE from 'three';
import { config } from './config';
import { mediaVertex, mediaFragment } from './shaders';

const geometry = new THREE.PlaneGeometry(1, 1, 48, 24);
const textureCache = new Map<string, THREE.Texture>();

export type Rect = { x: number; y: number; width: number; height: number };

// SVGs are vector: draw them onto a canvas big enough for the largest size they're
// shown at (the project hero, on a retina screen), so they stay sharp in WebGL.
// Raster images (PNG, JPG) are used as they are.
const SVG_TEXTURE_WIDTH = 2048;

function isSvg(img: HTMLImageElement) {
  return /\.svg(\?|#|$)/i.test(img.currentSrc || img.src);
}

function svgToCanvas(img: HTMLImageElement) {
  const ratio = (img.naturalHeight || img.height || 3) / (img.naturalWidth || img.width || 4);
  const canvas = document.createElement('canvas');
  canvas.width = SVG_TEXTURE_WIDTH;
  canvas.height = Math.round(SVG_TEXTURE_WIDTH * ratio);
  canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas;
}

function loadTexture(img: HTMLImageElement): THREE.Texture {
  const key = img.currentSrc || img.src;
  let tex = textureCache.get(key);
  if (tex) return tex;
  const svg = isSvg(img);
  tex = svg ? new THREE.CanvasTexture(document.createElement('canvas')) : new THREE.Texture(img);
  tex.colorSpace = THREE.NoColorSpace;
  if (svg) {
    // big texture shown small: mipmaps keep it crisp instead of shimmering
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.anisotropy = 8;
  } else {
    tex.minFilter = THREE.LinearFilter;
    tex.generateMipmaps = false;
  }
  const ready = () => {
    if (svg) tex!.image = svgToCanvas(img);
    tex!.needsUpdate = true;
  };
  if (img.complete && img.naturalWidth) ready();
  else img.addEventListener('load', ready, { once: true });
  textureCache.set(key, tex);
  return tex;
}

// Videos: until the first frame has loaded, the plane shows the video's poster image;
// then it switches to a VideoTexture, which three.js refreshes on every new video frame.
function posterTexture(video: HTMLVideoElement): THREE.Texture {
  const img = new Image();
  const tex = new THREE.Texture(img);
  tex.colorSpace = THREE.NoColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  img.addEventListener('load', () => (tex.needsUpdate = true), { once: true });
  if (video.poster) img.src = video.poster;
  return tex;
}

function videoTexture(video: HTMLVideoElement): THREE.VideoTexture {
  const tex = new THREE.VideoTexture(video);
  tex.colorSpace = THREE.NoColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  return tex;
}

export class Media {
  el: HTMLImageElement | HTMLVideoElement;
  private videoTex: THREE.VideoTexture | null = null;
  mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  /** 'tracked' follows its <img>; 'free' is positioned by hand (during the page transition). */
  mode: 'tracked' | 'free' = 'tracked';
  rect: Rect = { x: 0, y: 0, width: 0, height: 0 };
  offsetY = 0;
  /** Smoothed hover amount and cursor position, for the ripple. */
  hover = 0;
  mouse = new THREE.Vector2(0.5, 0.5);

  constructor(el: HTMLImageElement | HTMLVideoElement) {
    this.el = el;
    const video = el instanceof HTMLVideoElement ? el : null;
    const img = video ? null : (el as HTMLImageElement);
    const tex = video ? posterTexture(video) : loadTexture(img!);
    const size = video
      ? [video.videoWidth || Number(video.getAttribute('width')) || 16, video.videoHeight || Number(video.getAttribute('height')) || 10]
      : [img!.naturalWidth || img!.width || 1, img!.naturalHeight || img!.height || 1];
    const isCard = el.dataset.gl === 'card';

    const material = new THREE.ShaderMaterial({
      vertexShader: mediaVertex,
      fragmentShader: mediaFragment,
      transparent: true,
      uniforms: {
        uTime: { value: 0 },
        uViewport: { value: new THREE.Vector2(window.innerWidth, window.innerHeight) },
        uPlaneSize: { value: new THREE.Vector2(1, 1) },
        uWave: { value: isCard && config.effects.stripCurve ? 1 : 0 },
        uSpeed: { value: 0 },
        uIdleWave: { value: config.strip.idleWave },
        uSpeedWave: { value: config.strip.speedWave },
        uMaxSpeed: { value: config.strip.maxSpeed },
        uCylinder: { value: config.strip.cylinder },
        uBend: { value: 0 },
        uCurl: { value: 0 },
        uPulse: { value: 0 },
        uPulseTime: { value: 0 },
        uTexture: { value: tex },
        uImageSize: { value: new THREE.Vector2(size[0], size[1]) },
        uAlpha: { value: 1 },
        uMouse: { value: this.mouse },
        uHoverAmt: { value: 0 },
        uRippleStrength: { value: config.ripple.strength },
        uRippleFreq: { value: config.ripple.frequency },
        uRippleSpeed: { value: config.ripple.speed },
        uBulge: { value: config.ripple.bulge },
        uEdgeWave: { value: config.ripple.edgeWave },
        uEdgeFreq: { value: config.ripple.edgeFrequency },
        uEdgeSpeed: { value: config.ripple.edgeSpeed },
      },
    });
    if (video) {
      const useVideo = () => {
        this.videoTex = videoTexture(video);
        material.uniforms.uTexture.value = this.videoTex;
        material.uniforms.uImageSize.value.set(video.videoWidth, video.videoHeight);
      };
      if (video.readyState >= 2) useVideo();
      else video.addEventListener('loadeddata', useVideo, { once: true });
    } else if (!img!.naturalWidth) {
      img!.addEventListener(
        'load',
        () => material.uniforms.uImageSize.value.set(img!.naturalWidth, img!.naturalHeight),
        { once: true },
      );
    }

    this.mesh = new THREE.Mesh(geometry, material);
    this.mesh.frustumCulled = false;
  }

  get uniforms() {
    return this.mesh.material.uniforms;
  }

  get isCard() {
    return this.el.dataset.gl === 'card' && this.mode === 'tracked';
  }

  /** Any plane that follows its <img> (strip card, project hero, project image) can be hovered. */
  get hoverable() {
    return this.mode === 'tracked';
  }

  /** Re-attach this plane to another <img> (the project hero after the flight). */
  bind(el: HTMLImageElement) {
    this.el = el;
    this.mode = 'tracked';
    this.offsetY = 0;
    this.hover = 0;
    this.uniforms.uHoverAmt.value = 0;
    this.uniforms.uWave.value = el.dataset.gl === 'card' && config.effects.stripCurve ? 1 : 0;
  }

  /** Stop following the <img> and stay where it is on screen. */
  freeze() {
    this.rect = this.measure();
    this.mode = 'free';
  }

  measure(): Rect {
    const r = this.el.getBoundingClientRect();
    return { x: r.left, y: r.top, width: r.width, height: r.height };
  }

  update(vw: number, vh: number) {
    const r = this.mode === 'tracked' ? this.measure() : this.rect;
    if (this.mode === 'tracked') this.rect = r;
    // Strip cards stay drawn a bit past the screen edges, because the curve pulls them inward.
    const margin = this.isCard ? vw * 0.4 : 200;
    const visible =
      r.width > 0 &&
      r.y + r.height + this.offsetY > -200 &&
      r.y + this.offsetY < vh + 200 &&
      r.x + r.width > -margin &&
      r.x < vw + margin;
    this.mesh.visible = visible;
    if (!visible) return;
    this.mesh.scale.set(r.width, r.height, 1);
    this.mesh.position.x = r.x + r.width / 2 - vw / 2;
    this.mesh.position.y = -(r.y + this.offsetY + r.height / 2) + vh / 2;
    this.uniforms.uPlaneSize.value.set(r.width, r.height);
  }

  dispose() {
    this.mesh.removeFromParent();
    this.mesh.material.dispose();
    this.videoTex?.dispose();
  }
}
