// ------------------------------------------------------------------ stage 8: the east island and the bridge (the town and Palm Street are added to it in later steps)
// Everything here lives in the eastern half of the world (x 128 to 255). `addEast(seed)` is run on a new world at the end of `generate()`
// and, for a world saved before stage 8, by `upgradeStage8()` (the old world is only 128 wide, so the east half is empty until then).
// It only ever writes into the east half and a small landing pad on the farm island's east shore, so the farm stays as it was.
const ISL = { cx: 190, cz: 64, ax: 56, az: 56 };       // the east island: centre and half sizes (a rounded square with a wobbly shore)
const GROUND = 22;                                       // top block of the flat land (the farm's ground is 22 too)
const BRIDGE_Z = 64;                                     // the bridge runs east along this row: planks 5 wide, rails on the two outer rows, 3 to walk on

// surface height of one column of the east half: deep sea 3, a slope up to the beach at 19, sand up to 21, flat land 22
function eastH(x, z, seed) {
  const dx = (x - ISL.cx) / ISL.ax, dz = (z - ISL.cz) / ISL.az;
  const d3 = dx * dx * dx, e3 = dz * dz * dz; let rr = Math.pow(d3 * d3 + e3 * e3, 1 / 6);          // a rounded square: flat land out to the corners, so that the town and Palm Street fit
  rr += (fbm(x / 20, z / 20, seed + 303, 3) - .5) * .16;                       // the shore wobbles by a few blocks
  return clamp(19 + Math.floor((1 - rr) * ISL.ax), 3, GROUND);
}
// the highest block that counts as ground (trees, long grass and water don't)
const NATURAL = new Set([B.AIR, B.WATER, B.GRASS, B.DIRT, B.STONE, B.SAND, B.MUD, B.SPROUT, B.LEAVES, B.LOG, B.TALLGRASS, B.FLOWER, B.SAPLING, B.COAL_ORE, B.COPPER_ORE, B.BEDROCK]);
function colTop(x, z) {
  for (let y = WY - 1; y > 0; y--) { const b = world[idx(x, y, z)]; if (b === B.AIR || b === B.WATER || b === B.LEAVES || b === B.LOG || b === B.TALLGRASS || b === B.FLOWER || b === B.SAPLING) continue; return y; }
  return 0;
}
function coastX(z) { for (let x = FX - 1; x > 60; x--) if (colTop(x, z) >= 20) return x; return 105; }       // the first land going west from the sea

function addEast(seed) {
  const set = (x, y, z, b) => { if (inb(x, y, z)) world[idx(x, y, z)] = b; };
  const g = (x, y, z) => inb(x, y, z) ? world[idx(x, y, z)] : B.AIR;
  // 1. the sea floor and the island
  for (let x = FX; x < WX; x++) for (let z = 0; z < WZ; z++) {
    const h = eastH(x, z, seed), beach = h <= GROUND - 1;
    for (let y = 0; y <= h; y++) world[idx(x, y, z)] = y === 0 ? B.BEDROCK : y < h - 3 ? B.STONE : y < h ? (beach ? B.SAND : B.DIRT) : (beach ? B.SAND : B.GRASS);
    for (let y = h + 1; y <= SEA; y++) world[idx(x, y, z)] = B.WATER;
  }
  // 2. coal, copper, silver and gold in the rock under the island (the same kind of short veins as the farm island has)
  const r = mulberry32(seed + 808);
  const vein = (ore, tries, ymin, ymax, len) => { for (let i = 0; i < tries; i++) {
    const x = FX + (r() * (WX - FX) | 0), z = r() * WZ | 0, y = ymin + (r() * (ymax - ymin) | 0); if (g(x, y, z) !== B.STONE) continue;
    let px = x, py = y, pz = z; const n = len + (r() * 3 | 0);
    for (let k = 0; k < n; k++) { if (g(px, py, pz) === B.STONE) set(px, py, pz, ore); const dd = r() * 6 | 0; if (dd === 0) px++; else if (dd === 1) px--; else if (dd === 2) py++; else if (dd === 3) py--; else if (dd === 4) pz++; else pz--; } } };
  vein(B.COAL_ORE, 900, 3, 17, 4); vein(B.COPPER_ORE, 500, 3, 16, 3); vein(B.SILVER_ORE, 300, 1, 12, 3); vein(B.GOLD_ORE, 160, 1, 9, 2);
  buildBridge(seed);
  layoutTown(seed, true);                                                       // the town and Palm Street (03c_town.js)
}

// the bridge: a landing pad on the farm island's east shore, planks over the sea, and the way on to the island
function buildBridge(seed) {
  const set = (x, y, z, b) => { if (inb(x, y, z)) world[idx(x, y, z)] = b; };
  const z0 = BRIDGE_Z, xc = coastX(z0), xs = xc - 4;                  // xs: where the planks start (4 blocks inland from the water)
  let xin = FX; while (xin < WX - 1 && eastH(xin, z0, seed) < GROUND) xin++;       // the first column of flat island going east
  const xe = xin + 4;                                                   // and the planks end 4 blocks into the island
  // level the ground at the landing (x from xs - 7 to xs + 1) to 22, with grass on top, unless something Jose built is in the way
  for (let x = xs - 7; x <= xs + 1; x++) for (let z = z0 - 5; z <= z0 + 5; z++) {
    let ok = true; for (let y = 16; y < 40; y++) if (!NATURAL.has(world[idx(x, y, z)])) { ok = false; break; }
    if (!ok) continue;
    for (let y = GROUND + 1; y < 40; y++) set(x, y, z, B.AIR);
    for (let y = 19; y < GROUND; y++) set(x, y, z, B.DIRT);
    set(x, GROUND, z, B.GRASS);
  }
  for (let x = xs; x <= xe; x++) for (let z = z0 - 2; z <= z0 + 2; z++) set(x, GROUND, z, B.PLANKS);
  for (let x = xs + 1; x <= xe - 1; x++) for (const z of [z0 - 2, z0 + 2]) { set(x, GROUND + 1, z, B.FENCE); set(x, GROUND + 2, z, B.FENCE); }       // the rails: two fences high, because a jump can clear one (a fence is 1.5 blocks high, a jump 1.4)
  // piles under the planks every 6 blocks, down to the sea floor
  for (let x = xs + 3; x <= xe - 3; x += 6) for (const z of [z0 - 2, z0 + 2]) for (let y = GROUND - 1; y > 0; y--) { const b = world[idx(x, y, z)]; if (b === B.AIR || b === B.WATER) set(x, y, z, B.LOG); else break; }
  // a log post with a torch on top at each end of the rails
  for (const x of [xs + 1, xe - 1]) for (const z of [z0 - 2, z0 + 2]) { set(x, GROUND + 1, z, B.LOG); set(x, GROUND + 2, z, B.LOG); set(x, GROUND + 3, z, B.TORCH); }
}

// where the planks start and end (found by looking along the bridge row, so it works on a loaded world too)
function bridgeEnds() {
  let x0 = -1, x1 = -1;
  for (let x = 60; x < WX; x++) { if (world[idx(x, GROUND, BRIDGE_Z)] === B.PLANKS && world[idx(x, GROUND, BRIDGE_Z - 2)] === B.PLANKS) { if (x0 < 0) x0 = x; x1 = x; } }
  return { x0, x1 };
}
