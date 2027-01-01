/**
 * Hero scene: four small robots carry blocks and build my games and apps
 * (models.ts), in a new random order on every visit. A finished one lifts off
 * and the crew starts the next. A click or tap speeds everything up for a few
 * seconds, the celebration and the lift-off included.
 * Hold and drag sideways to turn the scene and look from any side.
 * They stand on a wide grid floor that fades into the page, so the scene has
 * no edge of its own.
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { clamp, softDot, type Make } from './stage';
import { MAX_BLOCKS, MODELS } from './models';

interface Options {
  /** Where the crew works: centre and width in canvas pixels. */
  place(w: number, h: number): { x: number; y: number; w: number };
  /** Name of the finished project, or '' to hide it. */
  name(text: string, x: number, y: number): void;
  /** The crew was told to hurry; x and y are the pointer. */
  hurry(x: number, y: number): void;
}
type Block = {
  goal: THREE.Vector3; c: THREE.Color; y: number; p: THREE.Vector3; from: THREE.Vector3; rx: number; ry: number; rz: number;
  s: number; t: number; pop: number; st: 'wait' | 'carry' | 'fly' | 'set';
};
type Phase = 'build' | 'done' | 'launch';

const CREW = 17.6; // world width of the robots' round, corner to corner
const FLOOR = 17; // radius where the floor has faded out
const U = 0.8; // block side
const HURRY = 5; // seconds one click lasts

export const buildSite = (opt: Options): Make => (view, ptr, el) => {
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(20, 1, 1, 400);
  const world = new THREE.Group();
  const hemi = new THREE.HemisphereLight('#cfe0ff', '#24345f', 1);
  const sun = new THREE.DirectionalLight('#fff', 2);
  sun.position.set(-9, 17, 8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.radius = 3;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 14, bottom: -11, far: 50 });
  scene.add(world, hemi, sun);

  // Floor: grid lines that fade with distance, a soft wash of light, and the outline of the building plot
  const pts: number[] = [], cols: number[] = [];
  const line = (x0: number, z0: number, x1: number, z1: number, a?: number) => {
    for (const [x, z] of [[x0, z0], [x1, z1]]) {
      pts.push(x, 0.012, z);
      cols.push(1, 1, 1, a ?? Math.pow(clamp(1 - Math.hypot(x, z) / FLOOR), 1.3));
    }
  };
  for (let i = -FLOOR; i <= FLOOR; i++) for (let j = -FLOOR; j < FLOOR; j++) { line(i, j, i, j + 1); line(j, i, j + 1, i); }
  const lines = (from: number) => new THREE.BufferGeometry()
    .setAttribute('position', new THREE.Float32BufferAttribute(pts.slice(from * 3), 3))
    .setAttribute('color', new THREE.Float32BufferAttribute(cols.slice(from * 4), 4));
  const gridMat = new THREE.LineBasicMaterial({ transparent: true, vertexColors: true, depthWrite: false });
  const grid = new THREE.LineSegments(lines(0), gridMat);
  const own = pts.length / 3, e = 4;
  for (const s of [-e, e]) { line(-e, s, e, s, 1); line(s, -e, s, e, 1); }
  const plotMat = new THREE.LineBasicMaterial({ transparent: true, depthWrite: false });
  const plot = new THREE.LineSegments(lines(own), plotMat);
  const shadeMat = new THREE.ShadowMaterial({ depthWrite: false });
  const base = new THREE.Mesh(new THREE.PlaneGeometry(26, 26), shadeMat);
  base.rotation.x = -Math.PI / 2;
  base.receiveShadow = true;
  const blobMat = new THREE.MeshBasicMaterial({ map: softDot(), transparent: true, depthWrite: false });
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(FLOOR * 2, FLOOR * 2), blobMat);
  blob.rotation.x = -Math.PI / 2;
  blob.position.y = -0.02;
  const mesh = new THREE.InstancedMesh(new RoundedBoxGeometry(U, U, U, 2, 0.09), new THREE.MeshStandardMaterial({ roughness: 0.38, envMapIntensity: 0.55 }), MAX_BLOCKS);
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  world.add(blob, base, grid, plot, mesh);

  // Shuffled again after every round, without the same project twice in a row
  const order: typeof MODELS = [];
  let now = MODELS[0];
  const next = () => {
    if (!order.length) {
      order.push(...MODELS);
      for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
      if (order[order.length - 1] === now) order.reverse();
    }
    now = order.pop()!;
  };
  let az = Math.PI / 4, spin = 0, lean = 0, grip: number | null = null; // view angle, its speed, pointer lean, last drag x
  let beat = 0, blocks: Block[] = [], top = 1, phase: Phase = 'build', clock = 0, t = 0, hurry = 0, named = false;
  const load = () => {
    next();
    const seen = new Map(now.build().map((b) => [b.slice(0, 3).join(), b]));
    blocks = [...seen.values()].slice(0, MAX_BLOCKS).map(([x, y, z, c]) => ({
      goal: new THREE.Vector3(x * U, (y + 0.5) * U, z * U), c: new THREE.Color(c), y,
      p: new THREE.Vector3(), from: new THREE.Vector3(), rx: 0, ry: 0, rz: 0, s: 0, t: 0, pop: 0, st: 'wait',
    }));
    blocks.sort((a, b) => a.y - b.y);
    top = blocks[blocks.length - 1].goal.y + U;
    blocks.forEach((b, i) => mesh.setColorAt(i, b.c));
    mesh.instanceColor!.needsUpdate = true;
    mesh.count = blocks.length;
  };
  load();

  // Robots
  const eyeMat = new THREE.MeshBasicMaterial({ color: '#8ff0ff' });
  const faceMat = new THREE.MeshStandardMaterial({ color: '#0a1224', roughness: 0.2 });
  const dark = new THREE.MeshStandardMaterial({ color: '#1b2744', roughness: 0.6 });
  const bodyGeo = new RoundedBoxGeometry(1.15, 0.95, 0.95, 4, 0.26), faceGeo = new RoundedBoxGeometry(0.88, 0.52, 0.12, 3, 0.06);
  const eyeGeo = new THREE.CapsuleGeometry(0.065, 0.11, 4, 10), armGeo = new THREE.CylinderGeometry(0.09, 0.09, 1.34, 10).rotateZ(Math.PI / 2), footGeo = new RoundedBoxGeometry(0.34, 0.24, 0.5, 2, 0.1);
  const bots = ['#3d7bff', '#22c3dd', '#818cf8', '#ff8a5c'].map((col, i) => {
    const g = new THREE.Group(), body = new THREE.Group();
    const add = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, to: THREE.Group = body) => {
      const o = new THREE.Mesh(geo, mat);
      o.position.set(x, y, z);
      o.castShadow = mat !== eyeMat;
      to.add(o);
      return o;
    };
    add(bodyGeo, new THREE.MeshStandardMaterial({ color: col, roughness: 0.35, envMapIntensity: 0.7 }), 0, 0.78, 0);
    add(faceGeo, faceMat, 0, 0.84, 0.46);
    add(armGeo, dark, 0, 0.78, 0);
    const eyes = [-0.19, 0.19].map((x) => add(eyeGeo, eyeMat, x, 0.85, 0.53));
    const feet = [-0.27, 0.27].map((x) => add(footGeo, dark, x, 0.13, 0.04, g));
    g.add(body);
    g.scale.setScalar(1.22);
    world.add(g);
    const home = Math.PI / 4 + (i * Math.PI) / 2;
    return { g, body, eyes, feet, home, a: home, goal: home, st: 'idle' as 'idle' | 'pick' | 'go' | 'toss' | 'back', t: i * 0.35, load: [] as Block[], yaw: 0, step: i, blink: i * 0.9, kick: 0, lane: 5.15 + (i % 2) * 0.35 };
  });
  type Bot = (typeof bots)[number];

  /** Points on a rounded square around the model. */
  const ring = (a: number, r: number): [number, number] => {
    const q = r / Math.pow(Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))), 0.72);
    return [Math.cos(a) * q, Math.sin(a) * q];
  };
  const turn = (a: number, b: number) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

  /** Next three blocks: lowest layers first, then the ones closest to the robot's corner. */
  const takeJob = (b: Bot) => {
    const open = blocks.filter((k) => k.st === 'wait');
    if (!open.length) return [];
    const [hx, hz] = ring(b.home, 4), low = open[0].y;
    const far = (k: Block) => k.y * 9 + Math.hypot(k.goal.x - hx, k.goal.z - hz);
    return open.filter((k) => k.y <= low + 1).sort((p, q) => far(p) - far(q)).slice(0, 3);
  };

  const V = new THREE.Vector3(), Q = new THREE.Quaternion(), M = new THREE.Matrix4(), SC = new THREE.Vector3(), E = new THREE.Euler(), look = new THREE.Vector3();
  const ray = new THREE.Raycaster(), P2 = new THREE.Vector2(), floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), -1.2);
  /** Is the pointer over the crew or the model? */
  const over = () => {
    const { x, y, w } = spot, dx = Math.abs(ptr.px - x), up = y - ptr.py;
    return dx / (w * 0.5) + Math.abs(up) / (w * 0.34) < 1 || (dx < w * 0.2 && up > 0 && up < w * 0.62);
  };
  let spot = { x: 0, y: 0, w: 1 };

  const bot = (b: Bot, dt: number, gaze: boolean) => {
    b.t += dt;
    let moving = false, face: number | null = null;
    if (b.st === 'idle' && phase === 'build' && b.t > 0.25) {
      b.load = takeJob(b);
      if (b.load.length) {
        for (const k of b.load) k.st = 'carry';
        b.st = 'pick';
        b.t = 0;
      }
    } else if (b.st === 'pick' && b.t > 0.45) {
      const k = b.load[0].goal, a = Math.hypot(k.x, k.z) < 0.5 ? b.home + 0.5 : Math.atan2(k.z, k.x);
      b.goal = b.home + clamp(turn(b.home, a), -0.72, 0.72);
      b.st = 'go';
      b.t = 0;
    } else if (b.st === 'go' || b.st === 'back') {
      const diff = turn(b.a, b.st === 'go' ? b.goal : b.home);
      b.a += Math.sign(diff) * Math.min(Math.abs(diff), dt * 0.95);
      moving = Math.abs(diff) > 0.02;
      if (moving) {
        const [x0, z0] = ring(b.a, b.lane), [x1, z1] = ring(b.a + Math.sign(diff) * 0.05, b.lane);
        face = Math.atan2(x1 - x0, z1 - z0);
      } else {
        b.st = b.st === 'go' ? 'toss' : 'idle';
        b.t = 0;
      }
    } else if (b.st === 'toss' && b.t > 0.24) {
      const k = b.load.shift();
      if (k) { k.st = 'fly'; k.t = 0; k.from.copy(k.p); b.kick = 1; } else b.st = 'back';
      b.t = 0;
    }

    const [x, z] = ring(b.a, b.lane), party = phase !== 'build';
    if (face === null) {
      if (b.st === 'idle' && gaze && !party) face = Math.atan2(look.x - x, look.z - z);
      else face = b.st === 'idle' || b.st === 'pick' || party ? az : Math.atan2(-x, -z);
    }
    b.yaw += turn(b.yaw, face) * Math.min(1, dt * 9);
    if (moving) b.step += dt * 13;
    b.kick = Math.max(0, b.kick - dt * 4);
    const hop = party ? Math.abs(Math.sin(beat * 7 + b.home * 3)) * (view.calm ? 0.2 : 0.55) : 0;
    b.g.position.set(x, hop, z);
    b.g.rotation.y = b.yaw;
    b.body.position.y = moving ? Math.abs(Math.sin(b.step)) * 0.09 : Math.sin(t * 2.4 + b.home) * 0.02;
    b.body.rotation.set((moving ? hurry * 0.16 : 0) - b.kick * 0.22, 0, moving ? Math.sin(b.step) * 0.06 : 0);
    b.feet.forEach((f, i) => {
      const a = b.step + i * Math.PI;
      f.position.z = 0.04 + (moving ? Math.sin(a) * 0.2 : 0);
      f.position.y = 0.13 + (moving ? Math.max(0, Math.cos(a)) * 0.12 : 0);
    });
    b.blink += dt;
    for (const e of b.eyes) e.scale.y = b.blink % 3.4 < 0.12 ? 0.12 : 1;
    b.load.forEach((k, i) => {
      k.s = Math.min(1, k.s + dt * 5);
      k.p.set(x, hop + b.body.position.y * 1.22 + 1.55 + U / 2 + i * U * 0.98, z);
      k.ry = b.yaw;
      k.rz = b.body.rotation.z * (1 + i * 0.5);
    });
  };

  const sim = (dt: number, gaze: boolean) => {
    clock += dt;
    beat += dt;
    for (const b of bots) bot(b, dt, gaze);
    let placed = 0;
    for (const k of blocks) {
      if (k.st === 'fly') {
        k.t = Math.min(1, k.t + dt / 0.5);
        k.p.lerpVectors(k.from, k.goal, k.t);
        k.p.y += Math.sin(k.t * Math.PI) * (1.6 + k.goal.y * 0.12);
        k.rx = k.t * Math.PI * 2;
        if (k.t === 1) { k.st = 'set'; k.pop = 1; k.rx = k.ry = k.rz = 0; }
      } else if (k.st === 'set') {
        k.pop = Math.max(0, k.pop - dt * 4);
        placed++;
      }
    }
    // Ease off when a model is finished, so it can be seen; another click hurries this part too.
    if (phase === 'build' && placed === blocks.length) { phase = 'done'; clock = 0; hurry = Math.min(hurry, 1); }
    else if (phase === 'done' && clock > 3.6) { phase = 'launch'; clock = 0; }
    else if (phase === 'launch' && clock > 2.2) { phase = 'build'; clock = 0; load(); bots.forEach((b, i) => { b.st = 'back'; b.t = -i * 0.2; }); }
  };

  const draw = () => {
    const up = phase === 'launch', far = up && !view.calm;
    const lift = (far ? Math.pow(clock / 2.2, 2.6) * 15 : 0) + (phase === 'done' ? Math.sin(clamp(clock / 0.5) * Math.PI) * 0.35 : 0);
    const size = up ? 1 - clamp((clock - 1.35) / 0.8) : 1, spin = far ? clock * clock * 0.9 : 0, cs = Math.cos(spin), sn = Math.sin(spin);
    blocks.forEach((k, i) => {
      const s = k.st === 'wait' ? 0 : k.s * (1 + Math.sin(k.pop * Math.PI) * 0.16) * size;
      V.copy(k.p);
      if (phase !== 'build') V.set((V.x * cs + V.z * sn) * size, V.y * size + lift, (V.z * cs - V.x * sn) * size);
      mesh.setMatrixAt(i, M.compose(V, Q.setFromEuler(E.set(k.rx, k.ry + spin, k.rz)), SC.setScalar(Math.max(1e-4, s))));
    });
    mesh.instanceMatrix.needsUpdate = true;
  };

  // Open on a site that is already busy.
  for (let i = 0; i < 200; i++) sim(0.05, false);

  return {
    scene, cam,
    theme(l) {
      gridMat.color.set(l ? '#2459e8' : '#7aa2ff');
      gridMat.opacity = l ? 0.3 : 0.24;
      plotMat.color.set(l ? '#2459e8' : '#5b8cff');
      plotMat.opacity = l ? 0.55 : 0.7;
      shadeMat.color.set(l ? '#2a4690' : '#000');
      shadeMat.opacity = l ? 0.28 : 0.5;
      hemi.intensity = l ? 1.15 : 0.55;
      sun.intensity = l ? 1.9 : 2;
      blobMat.color.set(l ? '#ffffff' : '#1d4fd8');
      blobMat.opacity = l ? 0.75 : 0.3;
    },
    size() {
      spot = opt.place(view.w, view.h);
      cam.aspect = view.w / view.h;
      const across = (CREW * view.w) / spot.w;
      cam.userData.d = across / (2 * Math.tan((cam.fov * Math.PI) / 360) * cam.aspect);
      cam.setViewOffset(view.w, view.h, view.w / 2 - spot.x, view.h / 2 - spot.y, view.w, view.h);
    },
    sideways: true,
    down() {
      if (!over()) return false;
      grip = ptr.px;
      spin = 0;
      return true;
    },
    up(moved) {
      grip = null;
      if (!moved || view.calm) spin = 0;
    },
    tap(x, y) {
      if (!over()) return;
      hurry = Math.min(3, Math.ceil(hurry) + 1);
      opt.hurry(x, y);
    },
    step(dt) {
      t += dt;
      // The near side follows the pointer while held, then the turn runs out.
      if (grip !== null) {
        const d = (grip - ptr.px) / (spot.w * 0.32);
        grip = ptr.px;
        az += d;
        spin += (d / Math.max(dt, 0.004) - spin) * Math.min(1, dt * 14);
      } else {
        az += spin * dt;
        spin *= Math.exp(-2.6 * dt);
      }
      if (grip === null) lean += ((ptr.on && !view.calm ? clamp(ptr.x, -1, 1) * 0.1 : 0) - lean) * Math.min(1, dt * 4);
      const a = az + lean + (view.calm ? 0 : Math.sin(t * 0.12) * 0.07), tilt = 0.56, d = cam.userData.d;
      cam.position.set(Math.sin(a) * Math.cos(tilt) * d, Math.sin(tilt) * d, Math.cos(a) * Math.cos(tilt) * d);
      cam.lookAt(0, 0, 0);
      cam.updateMatrixWorld();
      el.style.cursor = grip !== null ? 'grabbing' : ptr.on && over() ? 'grab' : '';
      let gaze = false;
      if (ptr.on) { ray.setFromCamera(P2.set(ptr.x, ptr.y), cam); gaze = !!ray.ray.intersectPlane(floor, look); }

      // Each click adds speed; the crew calms down one level every few seconds.
      hurry = Math.max(0, hurry - dt / HURRY);
      const level = Math.ceil(hurry), pace = [1, 2.4, 3.8, 5.4][level], parts = Math.ceil((dt * pace) / 0.04);
      for (let i = 0; i < parts; i++) sim((dt * pace) / parts, gaze);
      draw();

      const show = phase === 'done' && clock > 0.15;
      if (show || named) {
        V.set(0, top + 0.9, 0).project(cam);
        opt.name(show ? now.name : '', ((V.x + 1) / 2) * view.w, ((1 - V.y) / 2) * view.h);
      }
      named = show;
    },
  };
};
