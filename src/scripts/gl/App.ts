// The WebGL scene: one renderer on the persistent canvas, one plane per <img data-gl>.
import * as THREE from 'three';
import { gsap } from 'gsap';
import { config, isTouch } from './config';
import { Media } from './Media';

const FOV = 35;
const SAMPLES = 12;

export class GLApp {
  renderer: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(FOV, 1, 10, 10000);
  medias = new Set<Media>();
  /** The plane currently flying between pages (owned by the page transition). */
  flying: Media | null = null;
  /** Strip card under the cursor (hit-tested against the curved, drawn shape). */
  hovered: Media | null = null;
  /** Strip speed in px per frame, set by the strip. */
  speed = 0;
  /** While true, hover is ignored (during a drag or the page transition). */
  hoverLocked = false;
  private pointer = { x: -1, y: -1, inside: false };
  private vw = 0;
  private vh = 0;
  private time = 0;
  private v = new THREE.Vector3();

  constructor(canvas: HTMLCanvasElement) {
    const antialias = isTouch ? config.touch.antialias : true;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, isTouch ? config.touch.maxPixelRatio : 2));
    this.renderer.setClearColor(0x000000, 0);

    this.resize();
    window.addEventListener('resize', () => this.resize());
    window.addEventListener(
      'pointermove',
      (e) => {
        this.pointer.x = e.clientX;
        this.pointer.y = e.clientY;
        this.pointer.inside = e.pointerType === 'mouse' || e.pointerType === 'pen';
      },
      { passive: true },
    );
    document.documentElement.addEventListener('pointerleave', () => (this.pointer.inside = false));
    gsap.ticker.add((_t, deltaMs) => this.tick(deltaMs / 1000));
  }

  resize() {
    this.vw = window.innerWidth;
    this.vh = window.innerHeight;
    this.renderer.setSize(this.vw, this.vh, false);
    // Place the camera so that 1 unit = 1 CSS pixel at z = 0.
    this.camera.aspect = this.vw / this.vh;
    this.camera.position.z = this.vh / 2 / Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    this.camera.updateProjectionMatrix();
    for (const m of this.medias) m.uniforms.uViewport.value.set(this.vw, this.vh);
  }

  private add(media: Media) {
    media.uniforms.uViewport.value.set(this.vw, this.vh);
    this.medias.add(media);
    this.scene.add(media.mesh);
  }

  /** Match planes to the <img data-gl> elements on the current page. */
  sync() {
    for (const m of [...this.medias]) {
      if (m !== this.flying && !document.contains(m.el)) {
        m.dispose();
        this.medias.delete(m);
      }
    }
    // Project page images and videos (.shot) get a plane too, so they ripple on hover.
    // Not on touch screens: there is no hover, and iPhones won't play a hidden video.
    if (!isTouch || config.touch.glProjectShots) document
      .querySelectorAll<HTMLImageElement | HTMLVideoElement>(
        '.project .content img.shot:not([data-gl]), .project .content video.shot:not([data-gl])',
      )
      .forEach((el) => {
        el.dataset.gl = 'shot';
      });
    const bound = new Set<Element>([...this.medias].map((m) => m.el));
    document.querySelectorAll<HTMLImageElement | HTMLVideoElement>('img[data-gl], video[data-gl]').forEach((el) => {
      if (bound.has(el) || el.dataset.glClaimed !== undefined) return;
      this.add(new Media(el));
    });
  }

  find(el: Element | null) {
    for (const m of this.medias) if (m.el === el) return m;
    return null;
  }

  /** Screen position of a point (u, v) on a card, including the strip curve. */
  private project(m: Media, u: number, v: number) {
    const w = m.mesh.scale.x;
    const h = m.mesh.scale.y;
    const x = m.mesh.position.x + (u - 0.5) * w;
    const y = m.mesh.position.y + (v - 0.5) * h;
    const nx = x / this.vw;
    const z = nx * nx * config.strip.cylinder * this.vw * m.uniforms.uWave.value;
    this.v.set(x, y, z).project(this.camera);
    return { x: (this.v.x + 1) * 0.5 * this.vw, y: (1 - this.v.y) * 0.5 * this.vh };
  }

  /** Which card is under a screen point, and where on it (uv). */
  hitTest(px: number, py: number): { media: Media; u: number; v: number } | null {
    for (const m of this.medias) {
      if (!m.hoverable || !m.mesh.visible || m === this.flying) continue;
      if (!m.isCard || m.uniforms.uWave.value < 0.5) {
        // Flat plane (project page): a plain rectangle test.
        const r = m.rect;
        const y = r.y + m.offsetY;
        if (px >= r.x && px <= r.x + r.width && py >= y && py <= y + r.height) {
          return { media: m, u: (px - r.x) / r.width, v: 1 - (py - y) / r.height };
        }
        continue;
      }
      // Walk along the card: find the column under the cursor, then check its top and bottom.
      let prev = this.project(m, 0, 0.5);
      for (let i = 1; i <= SAMPLES; i++) {
        const u1 = i / SAMPLES;
        const cur = this.project(m, u1, 0.5);
        if (px >= prev.x && px <= cur.x) {
          const t = (px - prev.x) / Math.max(cur.x - prev.x, 0.0001);
          const u = (i - 1 + t) / SAMPLES;
          const top = this.project(m, u, 1).y;
          const bottom = this.project(m, u, 0).y;
          if (py >= top && py <= bottom) return { media: m, u, v: (bottom - py) / (bottom - top) };
          break;
        }
        prev = cur;
      }
    }
    return null;
  }

  private updateHover() {
    if (isTouch) return; // no cursor to hover with
    const hit = !this.hoverLocked && this.pointer.inside ? this.hitTest(this.pointer.x, this.pointer.y) : null;
    const next = hit?.media ?? null;
    if (next !== this.hovered) {
      this.hovered = next;
      window.dispatchEvent(new CustomEvent('gl:hover', { detail: { link: next?.el.closest('a') ?? null } }));
    }
    for (const m of this.medias) {
      if (!m.hoverable || m === this.flying) continue;
      const target = config.effects.hoverRipple && m === next ? 1 : 0;
      m.hover += (target - m.hover) * 0.07;
      if (hit && m === next) {
        m.mouse.x += (hit.u - m.mouse.x) * 0.25;
        m.mouse.y += (hit.v - m.mouse.y) * 0.25;
      }
      m.uniforms.uHoverAmt.value = m.hover;
    }
  }

  private tick(dt: number) {
    this.time += dt;
    for (const m of this.medias) {
      m.uniforms.uTime.value = this.time;
      m.uniforms.uSpeed.value = this.speed;
      m.update(this.vw, this.vh);
    }
    this.updateHover();
    this.renderer.render(this.scene, this.camera);
  }
}

export function webglAvailable() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}
