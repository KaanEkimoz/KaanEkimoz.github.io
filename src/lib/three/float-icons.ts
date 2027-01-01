/**
 * Contact scene: my projects' icons as thick 3D tiles that float around the
 * section. They move away from the pointer, can be thrown and spring back,
 * and a click or tap opens the project.
 */
import * as THREE from 'three';
import { clamp, softDot, type Make } from './stage';

interface Options {
  icons: { name: string; src: string }[];
  /** One spot per icon: x, y and size in canvas pixels, and depth (0 is near, negative is far). */
  place(w: number, h: number): { x: number; y: number; s: number; z: number }[];
  name(text: string, x: number, y: number): void;
  open(index: number): void;
}

const Z = 40; // camera distance

export const floatIcons = (opt: Options): Make => (view, ptr, el) => {
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(28, 1, 1, 200);
  cam.position.z = Z;
  const sun = new THREE.DirectionalLight('#fff', 1.2);
  sun.position.set(-8, 12, 14);
  const hemi = new THREE.HemisphereLight('#fff', '#5a78c8', 1.1);
  const fog = (scene.fog = new THREE.Fog('#000', 46, 92));
  scene.add(sun, hemi);

  const R = 0.46, B = 0.1, sh = new THREE.Shape();
  sh.moveTo(-1 + R, -1).lineTo(1 - R, -1);
  sh.quadraticCurveTo(1, -1, 1, -1 + R).lineTo(1, 1 - R);
  sh.quadraticCurveTo(1, 1, 1 - R, 1).lineTo(-1 + R, 1);
  sh.quadraticCurveTo(-1, 1, -1, 1 - R).lineTo(-1, -1 + R);
  sh.quadraticCurveTo(-1, -1, -1 + R, -1);
  const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.24, bevelEnabled: true, bevelSize: B, bevelThickness: B, bevelSegments: 5, curveSegments: 12 });
  geo.translate(0, 0, -0.12);
  const pos = geo.attributes.position, uv = geo.attributes.uv, side = 2 * (1 + B);
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / side + 0.5, pos.getY(i) / side + 0.5);

  const dot = softDot(), flat = new THREE.PlaneGeometry(4.3, 4.3);
  const shade = new THREE.MeshBasicMaterial({ map: dot, transparent: true, depthWrite: false, fog: false });
  const tiles = opt.icons.map((ic, i) => {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;
    const g = new THREE.Group(), m = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ map, roughness: 0.6, clearcoat: 0.35, clearcoatRoughness: 0.3 }));
    const sp = new THREE.Mesh(flat, shade);
    sp.position.set(0.15, -0.55, -1.2);
    g.add(m, sp);
    g.visible = false;
    scene.add(g);
    const img = new Image();
    img.onload = () => {
      const x = c.getContext('2d')!;
      x.imageSmoothingQuality = 'high';
      x.drawImage(img, -50, -50, 356, 356); // fills see-through corners with the icon's own colour
      x.drawImage(img, 0, 0, 256, 256);
      map.needsUpdate = true;
      g.visible = true;
    };
    img.src = ic.src;
    m.userData.i = i;
    return { i, g, m, name: ic.name, home: new THREE.Vector3(), p: new THREE.Vector3(), v: new THREE.Vector3(), rx: 0, ry: 0, ph: i * 1.7, s: 1, pop: 0 };
  });
  type Tile = (typeof tiles)[number];

  let t = 0, held: Tile | null = null, placed = false, px = 1;
  const V = new THREE.Vector3(), grip = new THREE.Vector3(), P2 = new THREE.Vector2(), ray = new THREE.Raycaster();
  /** Half the visible width and height at depth z. */
  const half = (z: number) => { const s = (Z - z) * Math.tan((cam.fov * Math.PI) / 360); return [s * cam.aspect, s]; };
  const pick = () => {
    ray.setFromCamera(P2.set(ptr.x, ptr.y), cam);
    const hit = ray.intersectObjects(tiles.filter((q) => q.g.visible).map((q) => q.m))[0];
    return hit ? tiles[hit.object.userData.i as number] : null;
  };

  return {
    scene, cam,
    theme(l) {
      fog.color.set(l ? '#dfe8fb' : '#070d1c');
      hemi.intensity = l ? 1.55 : 1.25;
      sun.intensity = l ? 1.25 : 1.1;
      shade.color.set(l ? '#3a5cb8' : '#01030a');
      shade.opacity = l ? 0.3 : 0.75;
    },
    size() {
      cam.aspect = view.w / view.h;
      px = (half(0)[1] * 2) / view.h; // world units per pixel at depth 0
      const spots = opt.place(view.w, view.h);
      tiles.forEach((q, i) => {
        const o = spots[i % spots.length], [sx, sy] = half(o.z);
        q.home.set(((o.x / view.w) * 2 - 1) * sx, (1 - (o.y / view.h) * 2) * sy, o.z);
        q.s = ((o.s / side) * px * (Z - o.z)) / Z;
        if (!placed) q.p.copy(q.home).add(V.set(0, view.calm ? 0 : (-60 - i * 14) * px, 0));
      });
      placed = true;
    },
    down() {
      held = pick();
      if (!held) return false;
      const [sx, sy] = half(held.p.z);
      grip.set(held.p.x - ptr.x * sx, held.p.y - ptr.y * sy, 0);
      return true;
    },
    up(moved) {
      const q = held;
      held = null;
      if (q && !moved) opt.open(q.i);
    },
    step(dt) {
      t += dt;
      const live = ptr.on && !view.calm, k = Math.min(1, dt * 3), sway = view.calm ? 0 : 1;
      cam.position.x += ((live ? ptr.x : 0) * 0.7 - cam.position.x) * k;
      cam.position.y += ((live ? ptr.y : 0) * 0.5 - cam.position.y) * k;
      cam.lookAt(0, 0, 0);
      cam.updateMatrixWorld();
      const over = held ?? (ptr.on ? pick() : null);
      el.style.cursor = held ? 'grabbing' : over ? 'pointer' : '';
      for (const q of tiles) {
        const [sx, sy] = half(q.p.z);
        V.copy(q.home);
        V.y += Math.sin(t * 0.7 + q.ph) * 9 * px * sway;
        V.x += Math.cos(t * 0.45 + q.ph * 1.3) * 7 * px * sway;
        let stiff = 26, damp = view.calm ? 10 : 4.2;
        if (q === held) { V.set(ptr.x * sx + grip.x, ptr.y * sy + grip.y, q.home.z + 2); stiff = 260; damp = 24; }
        else if (live && !over) {
          const dx = q.p.x - ptr.x * sx, dy = q.p.y - ptr.y * sy, d = Math.hypot(dx, dy) + 0.01, f = Math.max(0, 1 - d / (150 * px)) * 60 * px;
          V.x += (dx / d) * f;
          V.y += (dy / d) * f;
        }
        q.v.addScaledVector(V.sub(q.p), stiff * dt).multiplyScalar(Math.exp(-damp * dt));
        q.p.addScaledVector(q.v, dt);
        const r = Math.min(1, dt * 7);
        q.ry += (clamp(Math.sin(t * 0.5 + q.ph) * 0.3 * sway + q.v.x * 0.07, -1.2, 1.2) - q.ry) * r;
        q.rx += (clamp(Math.cos(t * 0.6 + q.ph) * 0.2 * sway - q.v.y * 0.07, -1.2, 1.2) - q.rx) * r;
        q.pop += ((over === q ? 1 : 0) - q.pop) * Math.min(1, dt * 9);
        q.g.position.copy(q.p);
        q.g.scale.setScalar(q.s * (1 + q.pop * 0.1));
        q.m.rotation.set(q.rx, q.ry, Math.sin(t * 0.4 * sway + q.ph * 2) * 0.12);
      }
      if (over) {
        V.copy(over.p).setY(over.p.y + over.s * 1.15).project(cam);
        opt.name(over.name, ((V.x + 1) / 2) * view.w, ((1 - V.y) / 2) * view.h);
      } else opt.name('', 0, 0);
    },
  };
};
