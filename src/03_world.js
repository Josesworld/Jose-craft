
// ------------------------------------------------------------------ world: 128 x 128 island, 64 high
// stage 8: the world is 256 wide. The farm island is still the western 128 x 128 (FX is its width); the east half holds the sea, the new island and the bridge (03b_town.js).
const WX = 256, FX = 128, WZ = 128, WY = 64, SEA = 18, CS = 16, NCX = WX / CS, NCZ = WZ / CS;
let world = new Uint8Array(WX * WY * WZ);
const idx = (x, y, z) => (x * WZ + z) * WY + y;
const inb = (x, y, z) => x >= 0 && z >= 0 && y >= 0 && x < WX && z < WZ && y < WY;
// torch light: one byte per block, 0 (dark) to LMAX (the torch itself). The rules are in 05c_craft.js.
const LMAX = 12, light = new Uint8Array(WX * WY * WZ), torches = new Set();
const lightAt = (x, y, z) => inb(x, y, z) ? light[(x * WZ + z) * WY + y] : 0;
function get(x, y, z) { if (y < 0) return B.BEDROCK; if (y >= WY) return B.AIR; if (x < 0 || z < 0 || x >= WX || z >= WZ) return y <= SEA ? B.OUT : B.AIR; return world[(x * WZ + z) * WY + y]; }
const S = { mode: 'title', time: 420, seed: 1, spawn: [64.5, 23, 62.5], started: false, eye: [0, 0, 0], dir: [0, 0, 1], cam: [0, 0, 0], look: [0, 0, 1], camDist: 4, camWet: false, target: null, dpr: 1, back: 'title', rain: false, lastDay: 0, cal0: 0, sleepT: 0, sleepDone: false, money: 200 };
const opts = { third: true, autojump: true, sound: true, sens: 1, far: 'far', test: false };       // test: unlimited items and cash (05h_testmode.js)

// silver (down to y 11) and gold (down to y 8) hide in short veins in the deep stone. Worlds saved before stage 4 get them added when they load.
function addDeepOres(r) {
  const g = (x, y, z) => inb(x, y, z) ? world[idx(x, y, z)] : B.AIR;
  const vein = (ore, tries, ymax, len) => { for (let i = 0; i < tries; i++) {
    const x = r() * FX | 0, z = r() * WZ | 0, y = 1 + (r() * (ymax - 1) | 0); if (g(x, y, z) !== B.STONE) continue;
    let px = x, py = y, pz = z; const n = len + (r() * 3 | 0);
    for (let k = 0; k < n; k++) { if (g(px, py, pz) === B.STONE) world[idx(px, py, pz)] = ore; const dd = r() * 6 | 0; if (dd === 0) px++; else if (dd === 1) px--; else if (dd === 2) py++; else if (dd === 3) py--; else if (dd === 4) pz++; else pz--; } } };
  vein(B.SILVER_ORE, 420, 12, 3); vein(B.GOLD_ORE, 230, 9, 2);
}

function generate(seed) {
  world = new Uint8Array(WX * WY * WZ);
  const r = mulberry32(seed), H = new Int16Array(WX * WZ), cx = 64, cz = 64;
  const set = (x, y, z, b) => { if (inb(x, y, z)) world[idx(x, y, z)] = b; };
  const g = (x, y, z) => inb(x, y, z) ? world[idx(x, y, z)] : B.AIR;
  for (let x = 0; x < FX; x++) for (let z = 0; z < WZ; z++) {
    const d = Math.hypot(x - cx, z - cz) / 64;
    let h = 21 + (fbm(x / 48, z / 48, seed, 4) - .5) * 14 + (fbm(x / 13, z / 13, seed + 50, 3) - .5) * 3;
    const md = Math.hypot(x - 34, z - 36); h += Math.pow(Math.max(0, 1 - md / 26), 1.5) * 19 * (.75 + .5 * fbm(x / 9, z / 9, seed + 9, 2));
    h -= Math.max(0, d - .6) * 60;
    const fd = Math.hypot(x - cx, z - cz), ft = clamp((fd - 16) / 10, 0, 1); h = lerp(22, h, ft * ft * (3 - 2 * ft));
    h = clamp(Math.round(h), 3, WY - 14); H[x * WZ + z] = h;
    const beach = h <= SEA + 1, bare = h >= 34;
    for (let y = 0; y <= h; y++) { let b; if (y === 0) b = B.BEDROCK; else if (y < h - 3) b = B.STONE; else if (y < h) b = beach ? B.SAND : bare ? B.STONE : B.DIRT; else b = beach ? B.SAND : bare ? B.STONE : B.GRASS; world[idx(x, y, z)] = b; }
    for (let y = h + 1; y <= SEA; y++) world[idx(x, y, z)] = B.WATER;
  }
  // coal and copper veins in the stone
  for (let i = 0; i < 1300; i++) {
    const x = r() * FX | 0, z = r() * WZ | 0, top = H[x * WZ + z]; if (top < 6) continue;
    const y = 1 + (r() * (top - 4) | 0); if (g(x, y, z) !== B.STONE) continue;
    const ore = (y < 17 && r() < .45) ? B.COPPER_ORE : B.COAL_ORE; let px = x, py = y, pz = z; const n = 3 + (r() * 4 | 0);
    for (let k = 0; k < n; k++) { if (g(px, py, pz) === B.STONE) set(px, py, pz, ore); const dd = r() * 6 | 0; if (dd === 0) px++; else if (dd === 1) px--; else if (dd === 2) py++; else if (dd === 3) py--; else if (dd === 4) pz++; else pz--; }
  }
  addDeepOres(r);
  // the pond, with a muddy bank
  const PX = 74, PZ = 67;
  for (let x = PX - 6; x <= PX + 6; x++) for (let z = PZ - 6; z <= PZ + 6; z++) {
    const d = Math.hypot(x - PX, z - PZ);
    if (d < 4.3) { set(x, 22, z, B.WATER); set(x, 21, z, d < 3.3 ? B.WATER : B.MUD); set(x, 20, z, B.MUD); if (d < 3.3) set(x, 19, z, B.MUD); }
    else if (d < 5.4) { set(x, 22, z, B.MUD); set(x, 21, z, B.MUD); }
  }
  // Jose's hideout: a little log cabin north of where he starts
  for (let x = 60; x <= 68; x++) for (let z = 50; z <= 58; z++) for (let y = 23; y <= 27; y++) set(x, y, z, B.AIR);
  for (let x = 61; x <= 67; x++) for (let z = 51; z <= 57; z++) {
    set(x, 22, z, B.PLANKS);
    const edge = x === 61 || x === 67 || z === 51 || z === 57, corner = (x === 61 || x === 67) && (z === 51 || z === 57);
    if (edge) for (let y = 23; y <= 25; y++) set(x, y, z, corner ? B.LOG : B.PLANKS);
  }
  for (let x = 60; x <= 68; x++) for (let z = 50; z <= 58; z++) set(x, 26, z, (x === 60 || x === 68 || z === 50 || z === 58) ? B.LOG : B.PLANKS);
  set(64, 23, 57, B.AIR); set(64, 24, 57, B.AIR);
  [[61, 24, 54], [67, 24, 54], [63, 24, 51], [65, 24, 51]].forEach(([a, b, c]) => set(a, b, c, B.AIR));
  set(62, 23, 58, B.FLOWER); set(66, 23, 58, B.FLOWER);
  set(62, 23, 52, B.BED);                    // Jose's bed, in the north-west corner of the cabin
  set(60, 23, 62, B.MARKET);                 // the market stall, a few steps west of where Jose starts
  // trees
  const treeAt = (x, y, z) => {
    const th = 4 + (r() * 3 | 0); for (let i = 0; i < th; i++) set(x, y + i, z, B.LOG); const top = y + th;
    for (let ly = top - 3; ly <= top; ly++) { const rad = ly >= top - 1 ? 1 : 2;
      for (let dx = -rad; dx <= rad; dx++) for (let dz = -rad; dz <= rad; dz++) { if (Math.abs(dx) === rad && Math.abs(dz) === rad && (ly === top || r() < .5)) continue; const b = g(x + dx, ly, z + dz); if (b === B.AIR || BD[b].cross) set(x + dx, ly, z + dz, B.LEAVES); } }
    if (g(x, y - 1, z) === B.GRASS) set(x, y - 1, z, B.DIRT);
  };
  const nearLog = (x, z, y) => { for (let dx = -3; dx <= 3; dx++) for (let dz = -3; dz <= 3; dz++) for (let dy = -2; dy <= 6; dy++) if (g(x + dx, y + dy, z + dz) === B.LOG) return true; return false; };
  const tryTree = (x, z) => { const y = H[x * WZ + z]; if (g(x, y, z) !== B.GRASS || g(x, y + 1, z) !== B.AIR || y <= SEA + 1 || y >= 33 || nearLog(x, z, y)) return; treeAt(x, y + 1, z); };
  [[55, 60], [57, 47], [72, 48], [53, 72]].forEach(([x, z]) => tryTree(x, z));
  for (let i = 0; i < 2600; i++) { const x = 2 + r() * (FX - 4) | 0, z = 2 + r() * (WZ - 4) | 0; if (Math.hypot(x - cx, z - cz) < 18) continue; if (r() < (fbm(x / 26, z / 26, seed + 77, 3) - .38) * 1.1) tryTree(x, z); }
  // boulders to collect stone from
  const boulder = (x, z, ore) => { const y = H[x * WZ + z] + 1; if (g(x, y - 1, z) !== B.GRASS || g(x, y, z) !== B.AIR) return; set(x, y, z, ore ? B.COAL_ORE : B.STONE); const n = r() * 4 | 0;
    for (let k = 0; k < n; k++) { const dx = (r() * 3 | 0) - 1, dz = (r() * 3 | 0) - 1, yy = H[(x + dx) * WZ + (z + dz)] + 1; if (Math.abs(yy - y) <= 1 && g(x + dx, yy, z + dz) === B.AIR) set(x + dx, yy, z + dz, r() < .15 ? B.COAL_ORE : B.STONE); } };
  [[50, 66, false], [78, 56, true], [58, 77, false]].forEach(([x, z, o]) => boulder(x, z, o));
  for (let i = 0; i < 40; i++) { const x = 4 + r() * (FX - 8) | 0, z = 4 + r() * (WZ - 8) | 0; if (Math.hypot(x - cx, z - cz) > 20) boulder(x, z, r() < .25); }
  // long grass and buttercups
  for (let x = 1; x < FX - 1; x++) for (let z = 1; z < WZ - 1; z++) {
    const y = H[x * WZ + z]; if (g(x, y, z) !== B.GRASS || g(x, y + 1, z) !== B.AIR) continue;
    const fd = Math.hypot(x - cx, z - cz), pg = fd < 12 ? .02 : fd < 17 ? .05 : .12, v = r();
    if (v < .015) set(x, y + 1, z, B.FLOWER); else if (v < .015 + pg) set(x, y + 1, z, B.TALLGRASS);
  }
  addEast(seed);                             // stage 8: the sea, the new island and the bridge in the eastern half
  return [64.5, 23, 62.5];
}

// ------------------------------------------------------------------ inventory
let inv = new Array(27).fill(null), sel = 0;
// `ex` is for tools: { lvl, w } (tool level, water in the can). A tool never stacks with another.
function addItem(id, n, ex) {
  const mx = id >= 100 && ITEMS[id].max || 99;      // tools don't stack
  for (let i = 0; i < inv.length && n > 0; i++) { const s = inv[i]; if (s && s.id === id && s.n < mx) { const k = Math.min(mx - s.n, n); s.n += k; n -= k; } }
  for (let i = 0; i < inv.length && n > 0; i++) if (!inv[i]) { const k = Math.min(mx, n); inv[i] = Object.assign({ id, n: k }, ex || {}); n -= k; }
  renderHotbar(); if (S.mode === 'bag') renderBag(); return n;
}
