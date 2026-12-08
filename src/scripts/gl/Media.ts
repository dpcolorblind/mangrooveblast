// One WebGL plane drawn in place of one <img data-gl>.
import * as THREE from 'three';
import { config } from './config';
import { mediaVertex, mediaFragment } from './shaders';

const geometry = new THREE.PlaneGeometry(1, 1, 48, 24);
const textureCache = new Map<string, THREE.Texture>();

export type Rect = { x: number; y: number; width: number; height: number };

function loadTexture(img: HTMLImageElement): THREE.Texture {
  const key = img.currentSrc || img.src;
  let tex = textureCache.get(key);
  if (tex) return tex;
  tex = new THREE.Texture(img);
  tex.colorSpace = THREE.NoColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  const ready = () => {
    tex!.needsUpdate = true;
  };
  if (img.complete && img.naturalWidth) ready();
  else img.addEventListener('load', ready, { once: true });
  textureCache.set(key, tex);
  return tex;
}

export class Media {
  el: HTMLImageElement;
  mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  /** 'tracked' follows its <img>; 'free' is positioned by hand (during the page transition). */
  mode: 'tracked' | 'free' = 'tracked';
  rect: Rect = { x: 0, y: 0, width: 0, height: 0 };
  offsetY = 0;
  /** Smoothed hover amount and cursor position, for the ripple. */
  hover = 0;
  mouse = new THREE.Vector2(0.5, 0.5);

  constructor(el: HTMLImageElement) {
    this.el = el;
    const tex = loadTexture(el);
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
        uImageSize: { value: new THREE.Vector2(el.naturalWidth || el.width || 1, el.naturalHeight || el.height || 1) },
        uAlpha: { value: 1 },
        uMouse: { value: this.mouse },
        uHoverAmt: { value: 0 },
        uRippleStrength: { value: config.ripple.strength },
        uRippleFreq: { value: config.ripple.frequency },
        uRippleSpeed: { value: config.ripple.speed },
        uBulge: { value: config.ripple.bulge },
      },
    });
    if (!el.naturalWidth) {
      el.addEventListener(
        'load',
        () => material.uniforms.uImageSize.value.set(el.naturalWidth, el.naturalHeight),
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
  }
}
