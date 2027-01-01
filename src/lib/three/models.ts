/**
 * What the hero's robots build: my own games and apps as small voxel models.
 * A voxel is [x, y, z, colour]; y is up, +x and +z face the camera. Keep a
 * model under MAX_BLOCKS, inside -4..4 on x and z, and around 60-100 blocks so
 * it doesn't take too long to finish.
 */
export type Voxel = [number, number, number, string];
export const MAX_BLOCKS = 170;

const square = (f: (x: number, z: number) => void, r = 1) => {
  for (let x = -r; x <= r; x++) for (let z = -r; z <= r; z++) f(x, z);
};

/** Mini Crowns: the castle the player defends. */
function miniCrowns(): Voxel[] {
  const o: Voxel[] = [], W = '#dbe4f8', D = '#b3c3ea', B = '#2f6bff', G = '#ffc63d', P = '#8a5a34';
  for (let y = 0; y < 2; y++) for (let i = -3; i <= 3; i++) for (const s of [-3, 3]) {
    if (s === 3 && i === 0) continue; // gates
    const c = (i + y) % 2 ? W : D;
    o.push([i, y, s, c]);
    if (Math.abs(i) < 3) o.push([s, y, i, c]);
  }
  for (const x of [-3, 3]) for (const z of [-3, 3]) o.push([x, 2, z, W], [x, 3, z, B]);
  o.push([0, 0, 3, P], [0, 1, 3, P], [3, 0, 0, P], [3, 1, 0, P]);
  for (let y = 0; y < 5; y++) square((x, z) => { if (x || z) o.push([x, y, z, (x + y + z) % 2 ? W : D]); });
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 0]]) o.push([x, 5, z, G]);
  return o;
}

/** Brick Game: a well with a gap, and the long piece that clears it. */
function brickGame(): Voxel[] {
  const o: Voxel[] = [], K: Record<string, string> = { c: '#22c3dd', p: '#a855f7', r: '#f0455a', o: '#ff8a3c', g: '#3ccf6e', b: '#3d7bff', y: '#ffc63d', f: '#26324f' };
  const art = ['f..y..f', 'f..y..f', 'f..y..f', 'f.....f', 'fo...bf', 'foo.bbf', 'frr.cbf', 'fgr.ccf', 'fff.fff'];
  art.forEach((row, j) => [...row].forEach((c, i) => { if (c !== '.') o.push([i - 3, art.length - 1 - j, 0, K[c]]); }));
  o.push([0, 0, 0, K.f]);
  for (let x = -3; x <= 3; x++) for (const z of [-1, 1]) o.push([x, 0, z, K.f]);
  return o;
}

/** Patimania: a cat with a purple collar. */
function patimania(): Voxel[] {
  const o: Voxel[] = [], A = '#ffa24a', B = '#f0832b', W = '#fff4e6', K = '#1b2744', P = '#ff8fa3', C = '#7b35d8';
  for (let y = 0; y < 4; y++) for (let x = -1; x <= 1; x++) for (let z = -2; z <= 1; z++) {
    if (y === 3 && z === -2) continue;
    o.push([x, y, z, y === 3 ? C : z === 1 && x === 0 ? W : (y + z) % 3 === 0 ? B : A]);
  }
  for (const x of [-1, 1]) o.push([x, 0, 2, W]);
  for (let y = 4; y < 7; y++) for (let x = -2; x <= 2; x++) for (let z = -1; z <= 2; z++) {
    if (Math.abs(x) < 2 && (z === 0 || z === 1) && y < 6) continue; // hollow head
    o.push([x, y, z, z === 2 && Math.abs(x) === 1 && y === 5 ? K : z === 2 && x === 0 && y === 4 ? P : z === 2 && y === 4 ? W : y === 6 && x === 0 ? B : A]);
  }
  for (const x of [-2, 2]) o.push([x, 7, 1, P]);
  o.push([2, 0, -2, B], [3, 0, -2, B], [3, 1, -2, B], [3, 2, -2, A], [3, 3, -2, W]);
  return o;
}

/** Draw Rush: the pencil, on the line it has just drawn. */
function drawRush(): Voxel[] {
  const o: Voxel[] = [], Y = '#ffc22e', S = '#e69a12', K = '#1b2744', R = '#ff5d6c', M = '#c3cfe6', T = '#f3cf9f', L = '#2f6bff';
  o.push([0, 0, 0, K]);
  for (const [x, z] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) o.push([x, 1, z, T]);
  for (let y = 2; y < 9; y++) square((x, z) => {
    if (!x && !z) return;
    const eye = y === 5 && ((z === 1 && x !== 0) || (x === 1 && z === -1));
    o.push([x, y, z, eye ? K : y === 2 ? T : y === 7 ? M : y === 8 ? R : x && z ? S : Y]);
  });
  for (const [x, z] of [[-4, 1], [-3, 2], [-2, 3], [0, 3], [2, 3], [3, 2], [3, 0], [2, -1]]) o.push([x, 0, z, L]);
  return o;
}

/** Vowline: a phone with the app's ring on its screen. */
function vowline(): Voxel[] {
  const o: Voxel[] = [], F = '#3a486b', S = '#141c2e', I = '#f3efe6';
  const ring = new Set(['2,6', '3,6', '5,6', '1,5', '1,4', '1,3', '2,2', '3,2', '4,2', '5,3', '5,4', '3,4']);
  for (let y = 0; y < 9; y++) for (let i = 0; i < 7; i++) {
    const edge = i === 0 || i === 6 || y === 0 || y === 8;
    o.push([i - 3, y, 0, edge ? F : ring.has(`${i},${y}`) ? I : S]);
  }
  for (let x = -2; x <= 2; x++) o.push([x, 0, -1, F], [x, 0, 1, F]);
  return o;
}

/** Orbs of The Power: the mage and five orbs. */
function orbs(): Voxel[] {
  const o: Voxel[] = [], R = '#2b3350', D = '#3b4670', E = '#8ff0ff';
  for (let y = 0; y < 2; y++) square((x, z) => { if (Math.abs(x) + Math.abs(z) < 4 && (Math.abs(x) + Math.abs(z) > 1)) o.push([x, y, z, (x + z) % 2 ? R : D]); }, 2);
  for (let y = 2; y < 7; y++) square((x, z) => { if (x || z) o.push([x, y, z, y === 5 && ((z === 1 && x !== 0) || (x === 1 && z === -1)) ? E : y === 4 ? D : R]); });
  o.push([0, 6, 0, R], [0, 7, 0, D]);
  for (const [x, y, z, c] of [[-3, 4, 1, '#ff7a2f'], [-1, 3, 4, '#3ccf6e'], [3, 3, 3, '#22c3dd'], [4, 4, -1, '#ffd23c'], [1, 7, -3, '#a855f7']] as Voxel[]) o.push([x, y, z, c]);
  return o;
}

/** Stack Runner: the ball on top of the tower it smashes through. */
function stackRunner(): Voxel[] {
  const o: Voxel[] = [], G = '#35c46a', L = '#6fe08f', K = '#1b2744', W = '#e8edf9', Y = '#ffc22e';
  for (let y = 0; y < 8; y++) o.push([0, y, 0, W]);
  for (let f = 0; f < 4; f++) square((x, z) => {
    const r = Math.abs(x) + Math.abs(z);
    if (r < 2 || r > 3) return;
    const a = (Math.atan2(z, x) / (Math.PI / 2) + 4 + f * 0.9) % 4;
    if (a < 0.7) return; // the opening turns from floor to floor
    o.push([x, f * 2, z, a > 2.9 ? K : f % 2 ? L : G]);
  }, 2);
  for (let y = 7; y < 9; y++) for (let x = 1; x <= 2; x++) for (let z = 1; z <= 2; z++) o.push([x, y, z, Y]);
  return o;
}

/** Battery Health: charged to 80%, where the app stops. */
function batteryHealth(): Voxel[] {
  const o: Voxel[] = [], G = '#2fbf71', L = '#46d98a', E = '#d3dff5', F = '#8fa3cc', W = '#ffffff';
  const leaf = new Set(['0,2', '0,3', '1,3', '0,4', '1,4', '1,5', '-1,3', '-1,2']);
  for (let y = 0; y < 8; y++) for (let x = -2; x <= 2; x++) for (let z = 0; z < 2; z++) {
    o.push([x, y, z, z && leaf.has(`${x},${y}`) ? W : y === 0 ? F : y < 6 ? ((x + y) % 2 ? G : L) : E]);
  }
  for (let x = -1; x <= 1; x++) o.push([x, 8, 0, F], [x, 8, 1, F]);
  return o;
}

export const MODELS: { name: string; build: () => Voxel[] }[] = [
  { name: 'Mini Crowns', build: miniCrowns },
  { name: 'Draw Rush', build: drawRush },
  { name: 'Vowline', build: vowline },
  { name: 'Brick Game', build: brickGame },
  { name: 'Patimania', build: patimania },
  { name: 'Orbs of The Power', build: orbs },
  { name: 'Battery Health', build: batteryHealth },
  { name: 'Stack Runner', build: stackRunner },
];
