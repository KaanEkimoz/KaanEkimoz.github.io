/**
 * Runs one three.js scene on a canvas: size, theme, pointer, and a loop that
 * stops while the canvas is off screen or the tab is hidden. Pages import this
 * lazily, so three.js never holds up the text.
 */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export interface Pointer {
  /** -1..1 across the canvas, y up */
  x: number;
  y: number;
  /** CSS pixels from the canvas corner */
  px: number;
  py: number;
  on: boolean;
}
export interface View {
  w: number;
  h: number;
  light: boolean;
  /** Reduced motion: no camera sway or drifting, only the action itself. */
  calm: boolean;
}
export interface Scene3D {
  scene: THREE.Scene;
  cam: THREE.PerspectiveCamera;
  theme(light: boolean): void;
  size(): void;
  step(dt: number): void;
  tap?(x: number, y: number): void;
  /** True when something was grabbed. */
  down?(): boolean;
  up?(moved: boolean): void;
  /** Dragging goes sideways only, so an up or down swipe that starts on it still scrolls the page. */
  sideways?: boolean;
}
export type Make = (view: View, ptr: Pointer, el: HTMLCanvasElement) => Scene3D;

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));

/** A white soft disc, tinted by materials for shadows and glows. */
export function softDot() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d')!;
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.45, 'rgba(255,255,255,.55)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

/** Returns the clean-up function. Throws when WebGL isn't available. */
export function mount(el: HTMLCanvasElement, make: Make, gaze: HTMLElement = el): () => void {
  const renderer = new THREE.WebGLRenderer({ canvas: el, alpha: true, antialias: true, powerPreference: 'low-power' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04);
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const isLight = () => document.documentElement.dataset.theme === 'light';
  const view: View = { w: 1, h: 1, light: isLight(), calm: still.matches };
  const ptr: Pointer = { x: 0, y: 0, px: 0, py: 0, on: false };
  const s = make(view, ptr, el);
  s.scene.environment = env.texture;
  s.scene.environmentIntensity = 0.45;
  s.theme(view.light);

  const size = () => {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) return;
    view.w = r.width;
    view.h = r.height;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, matchMedia('(pointer: coarse)').matches ? 1.75 : 2));
    renderer.setSize(r.width, r.height, false);
    s.size();
    s.cam.updateProjectionMatrix();
    renderer.render(s.scene, s.cam);
  };

  let raf = 0, last = 0, seen = false;
  const loop = (now: number) => {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    s.step(dt);
    renderer.render(s.scene, s.cam);
  };
  const toggle = () => {
    const run = seen && !document.hidden;
    if (run && !raf) { last = performance.now(); raf = requestAnimationFrame(loop); }
    if (!run && raf) { cancelAnimationFrame(raf); raf = 0; }
  };

  const off = new AbortController();
  const on = { signal: off.signal };
  const track = (x: number, y: number) => {
    const r = el.getBoundingClientRect();
    ptr.px = x - r.left;
    ptr.py = y - r.top;
    ptr.x = (ptr.px / r.width) * 2 - 1;
    ptr.y = 1 - (ptr.py / r.height) * 2;
    ptr.on = true;
  };
  let held = false, dragged = false, from = [0, 0];
  const byTouch = (e: PointerEvent) => e.pointerType === 'touch' && !s.sideways;
  if (s.sideways) el.style.touchAction = 'pan-y';
  const grab = (x: number, y: number) => { track(x, y); from = [x, y]; dragged = false; return (held = !!s.down?.()); };
  const release = (x: number, y: number) => { if (held) s.up?.((dragged = Math.hypot(x - from[0], y - from[1]) > 7)); held = false; };
  gaze.addEventListener('pointermove', (e) => track(e.clientX, e.clientY), on);
  gaze.addEventListener('pointerleave', () => { if (!held) ptr.on = false; }, on);
  el.addEventListener('pointerdown', (e) => { if (!byTouch(e) && e.button === 0 && grab(e.clientX, e.clientY)) el.setPointerCapture(e.pointerId); }, on);
  el.addEventListener('pointerup', (e) => { if (!byTouch(e)) release(e.clientX, e.clientY); if (e.pointerType === 'touch') ptr.on = false; }, on);
  el.addEventListener('pointercancel', () => { if (held) s.up?.(true); held = false; ptr.on = false; }, on);
  if (!s.sideways) {
    // A finger that lands on something drags it; anywhere else it scrolls the page.
    el.addEventListener('touchstart', (e) => { const q = e.touches[0]; if (e.touches.length === 1 && s.down && grab(q.clientX, q.clientY)) e.preventDefault(); else ptr.on = false; }, { ...on, passive: false });
    el.addEventListener('touchmove', (e) => { if (held) { e.preventDefault(); track(e.touches[0].clientX, e.touches[0].clientY); } }, { ...on, passive: false });
    el.addEventListener('touchend', (e) => { const q = e.changedTouches[0]; release(q.clientX, q.clientY); ptr.on = false; }, on);
    el.addEventListener('touchcancel', () => { if (held) s.up?.(true); held = false; ptr.on = false; }, on);
  }
  el.addEventListener('click', (e) => { if (dragged) { dragged = false; return; } track(e.clientX, e.clientY); s.tap?.(ptr.px, ptr.py); if (matchMedia('(hover: none)').matches) ptr.on = false; }, on);
  document.addEventListener('visibilitychange', toggle, on);

  const io = new IntersectionObserver((es) => { seen = es[es.length - 1].isIntersecting; toggle(); });
  io.observe(el);
  const ro = new ResizeObserver(size);
  ro.observe(el);
  const mo = new MutationObserver(() => { view.light = isLight(); s.theme(view.light); renderer.render(s.scene, s.cam); });
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  size();

  return () => {
    seen = false;
    toggle();
    off.abort();
    io.disconnect();
    ro.disconnect();
    mo.disconnect();
    s.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      m.geometry?.dispose();
      for (const k of [m.material].flat()) {
        if (!k) continue;
        (k as THREE.MeshStandardMaterial).map?.dispose();
        k.dispose();
      }
    });
    env.dispose();
    pmrem.dispose();
    renderer.dispose();
  };
}
