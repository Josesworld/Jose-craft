// ------------------------------------------------------------------ stage 8: the town, Palm Street and the people (the layout)
// `layoutTown(seed, write)` is run by `addEast` on a new world (write = true: it builds) and again when a saved world is loaded (write = false: it builds nothing,
// it only registers the signs, buildings and people, which are not saved because they are the same every time). All coordinates are fixed numbers: the town sits
// in the flat middle of the island (x 147 to 234, z 20 to 107). Doors face the street. See NOTES.md, "Stage 8".
const TOWN = { write: true, buildings: [], npcs: [], lamps: 0 };
const GY = GROUND;
const tset = (x, y, z, b) => { if (TOWN.write && inb(x, y, z)) world[idx(x, y, z)] = b; };
const tfill = (x0, y0, z0, x1, y1, z1, b) => { for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) for (let z = Math.min(z0, z1); z <= Math.max(z0, z1); z++) tset(x, y, z, b); };
const flat = (x0, z0, x1, z1, b) => tfill(x0, GY, z0, x1, GY, z1, b);                    // paint the ground
const sky = (x0, z0, x1, z1, h) => tfill(x0, GY + 1, z0, x1, GY + (h || 12), z1, B.AIR);   // clear the air above a patch of ground

// ---- a building. o: x z (the lowest corner of the footprint), W (length of the front wall), D (depth), h (wall height, 5 for shops, 4 for houses), face ('S' door on the south wall, 'N', 'E' or 'W'),
// wall, corner, floor, roof ('flat' or 'gable'), roofB, windows ('shop', 'house' or 'none'), band (an awning block along the front), sign ({text, ...}), plate, name, notice, inside(api).
// It is built in local coordinates u (along the front wall, left to right as you face it) and v (depth, 0 at the front wall), mapped to the world by `m`.
const FACE_N = { S: 2, N: 3, E: 0, W: 1 };
function building(o) {
  const W = o.W, D = o.D, h = o.h || 5, face = o.face, fn = FACE_N[face];
  const sx = (face === 'S' || face === 'N') ? W : D, sz = (face === 'S' || face === 'N') ? D : W;
  const m = (u, v) => face === 'S' ? [o.x + u, o.z + D - 1 - v] : face === 'N' ? [o.x + W - 1 - u, o.z + v] : face === 'E' ? [o.x + D - 1 - v, o.z + W - 1 - u] : [o.x + v, o.z + u];
  const put = (u, v, y, b) => { const [x, z] = m(u, v); tset(x, y, z, b); };
  const API = { m, W, D, h, put: (u, v, yr, b) => put(u, v, GY + yr, b),
    box: (u0, v0, u1, v1, yr0, yr1, b) => { for (let u = Math.min(u0, u1); u <= Math.max(u0, u1); u++) for (let v = Math.min(v0, v1); v <= Math.max(v0, v1); v++) for (let y = yr0; y <= yr1; y++) put(u, v, GY + y, b); },
    torch: (u, v, yr) => put(u, v, GY + yr, B.TORCH) };
  const doorU = o.door != null ? o.door : (W - 1) >> 1, doorW = o.doorW || 1;
  const isDoor = u => u >= doorU && u < doorU + doorW;
  // floor, walls, air
  for (let u = 0; u < W; u++) for (let v = 0; v < D; v++) {
    put(u, v, GY, o.floor || B.PLANKS);
    const edge = u === 0 || u === W - 1 || v === 0 || v === D - 1, corner = (u === 0 || u === W - 1) && (v === 0 || v === D - 1);
    for (let y = GY + 1; y <= GY + h; y++) put(u, v, y, edge ? (corner && o.corner ? o.corner : o.wall) : B.AIR);
  }
  // windows
  const glass = o.glass || B.GLASS;
  if (o.windows === 'shop') {
    for (let u = 1; u < W - 1; u++) if (!isDoor(u) && !isDoor(u - 1) && !isDoor(u + 1)) for (let y = GY + 1; y <= GY + 2; y++) put(u, 0, y, glass);
    for (let v = 2; v < D - 2; v += 3) for (const u of [0, W - 1]) put(u, v, GY + 2, glass);
  } else if (o.windows === 'house') {
    for (const u of [1, W - 2]) if (!isDoor(u)) put(u, 0, GY + 2, glass);
    for (let v = 2; v < D - 1; v += 3) for (const u of [0, W - 1]) put(u, v, GY + 2, glass);
    put((W - 1) >> 1, D - 1, GY + 2, glass);
  }
  // the door: two blocks high, and a mat on the floor inside
  for (let u = doorU; u < doorU + doorW; u++) { put(u, 0, GY + 1, B.AIR); put(u, 0, GY + 2, B.AIR); put(u, 0, GY, B.DOORMAT_FLOOR); }
  if (o.band) for (let u = 0; u < W; u++) put(u, 0, GY + 3, o.band);
  // the roof
  const rb = o.roofB || B.ROOF_SLATE, top = GY + h + 1;
  if (o.roof === 'gable') { for (let k = 0; k <= D; k++) { const v0 = k - 1, v1 = D - k; if (v0 > v1) break; for (let u = -1; u <= W; u++) for (let v = v0; v <= v1; v++) put(u, v, top + k, rb); } }
  else { for (let u = 0; u < W; u++) for (let v = 0; v < D; v++) put(u, v, top, rb);
    if (o.parapet !== false) for (let u = 0; u < W; u++) for (let v = 0; v < D; v++) if (u === 0 || u === W - 1 || v === 0 || v === D - 1) put(u, v, top + 1, o.wall); }
  if (o.inside) o.inside(API);
  // signs
  const [fx, fz] = m(1, -1);
  if (o.sign) addSign(fx, GY + h - 1, fz, fn, W - 2, 2, signPic(W - 2, 2, o.sign));
  if (o.porch) {                                                             // a small porch: two posts and a roof slab over the door, a plank deck, and a front garden with a chain-link fence and a gate
    for (let u = doorU - 1; u <= doorU + 1; u++) { put(u, -1, GY, B.PLANKS); put(u, -1, GY + 3, o.porch); }
    for (const u of [doorU - 1, doorU + 1]) { put(u, -1, GY + 1, B.FENCE); put(u, -1, GY + 2, B.FENCE); }
    put(doorU, -2, GY, B.PAVING);
    for (let u = -1; u <= W; u++) if (u !== doorU) put(u, -2, GY + 1, B.CHAIN);
    for (const u of [-1, W]) put(u, -1, GY + 1, B.CHAIN);
  }
  if (o.plate) { const [px, pz] = m(doorU - 1, -1); addSign(px, GY + (o.plateY || 3), pz, fn, 3, 1, signPic(3, 1, o.plate)); }
  const xs = [m(0, 0)[0], m(W - 1, D - 1)[0]], zs = [m(0, 0)[1], m(W - 1, D - 1)[1]];
  TOWN.buildings.push({ name: o.name || (o.sign && o.sign.text) || '', notice: o.notice || '', x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs), n: fn, door: m(doorU, -1) });
  return API;
}

// ---- trees, palms and lamps
function palm(x, z, h) {
  h = h || 6; const yt = GY + h;
  for (let y = GY + 1; y <= yt; y++) tset(x, y, z, B.PALM_LOG);
  tset(x, yt + 1, z, B.PALM_LEAF);
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { tset(x + dx, yt + 1, z + dz, B.PALM_LEAF); tset(x + dx * 2, yt + 1, z + dz * 2, B.PALM_LEAF); tset(x + dx * 3, yt, z + dz * 3, B.PALM_LEAF); tset(x + dx * 4, yt - 1, z + dz * 4, B.PALM_LEAF); }
  for (const [dx, dz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { tset(x + dx, yt + 1, z + dz, B.PALM_LEAF); tset(x + dx * 2, yt, z + dz * 2, B.PALM_LEAF); tset(x + dx * 3, yt - 1, z + dz * 3, B.PALM_LEAF); }
}
function oak(x, z, rnd) {
  const th = 4 + (rnd() * 3 | 0), top = GY + th; for (let y = GY + 1; y <= top; y++) tset(x, y, z, B.LOG);
  for (let ly = top - 2; ly <= top + 1; ly++) { const rad = ly >= top ? 1 : 2; for (let dx = -rad; dx <= rad; dx++) for (let dz = -rad; dz <= rad; dz++) { if (Math.abs(dx) === rad && Math.abs(dz) === rad && (ly === top + 1 || rnd() < .5)) continue; if (!(dx === 0 && dz === 0 && ly <= top)) tset(x + dx, ly, z + dz, B.LEAVES); } }
}
function lamp(x, z) { tset(x, GY + 1, z, B.POLE); tset(x, GY + 2, z, B.POLE); tset(x, GY + 3, z, B.POLE); tset(x, GY + 4, z, B.LAMP); TOWN.lamps++; }

// ---- the layout
function layoutTown(seed, write) {
  TOWN.write = write; TOWN.buildings.length = 0; TOWN.npcs.length = 0; TOWN.lamps = 0; SIGNS.length = 0; SIGN_WALL.clear(); signsDirty = true;
  const rnd = mulberry32(seed + 4242), xe = write ? bridgeEnds().x1 : 0;
  townStreets(xe, rnd);
  townShops(rnd);
  townChurch(rnd);
  townClose(rnd);
  townPalm(rnd);
  townCars();
  townPark(rnd);
  spawnNpcs();
}
function townStreets(xe, rnd) {
  const x0 = Math.max(xe + 1, 143), x1 = 233;
  // Main Street: tarmac z 63-65 with a line down the middle, paving z 61-62 and 66-67
  flat(x0, 63, x1, 63, B.TARMAC); flat(x0, 64, x1, 64, B.ROAD_X); flat(x0, 65, x1, 65, B.TARMAC); flat(x0, 61, x1, 62, B.PAVING); flat(x0, 66, x1, 67, B.PAVING);
  sky(x0, 61, x1, 67, 10);
  for (let x = 152; x <= 230; x += 12) { lamp(x, 62); lamp(x + 6, 66); }
  // Church Lane (x 193-195, going north from Main Street) and Palm Avenue (x 187-189, going south)
  flat(192, 20, 192, 60, B.PAVING); flat(196, 20, 196, 60, B.PAVING); flat(193, 20, 195, 60, B.TARMAC); flat(194, 20, 194, 60, B.ROAD_Z); sky(192, 20, 196, 60, 8);
  flat(186, 68, 186, 106, B.PAVING); flat(190, 68, 190, 106, B.PAVING); flat(187, 68, 189, 106, B.TARMAC); flat(188, 68, 188, 106, B.ROAD_Z); sky(186, 68, 190, 106, 8);
  for (let z = 24; z <= 56; z += 12) lamp(192, z); for (let z = 72; z <= 104; z += 12) lamp(190, z);
}
function townShops(rnd) {
  const shop = o => building(Object.assign({ h: 5, windows: 'shop', roof: 'flat' }, o));
  const SG = (text, bg, fg, edge, extra) => Object.assign({ text, bg, fg, edge }, extra || {});
  // little helpers for the insides: u runs along the front wall, v is the depth (0 = front wall)
  const back = (a, b) => { a.box(1, a.D - 2, a.W - 2, a.D - 2, 1, 2, b || B.SHELF); a.torch(2, a.D - 2, 3); a.torch(a.W - 3, a.D - 2, 3); };
  const counter = (a, u0, u1, v, stall) => { a.box(u0, v, u1, v, 1, 1, B.COUNTER); if (stall) a.put(u0 - 1, v, 1, B.MARKET); };
  const lights = a => { a.torch(1, 1, 1); a.torch(a.W - 2, 1, 1); };
  // ---------------- north side of Main Street (doors face south)
  shop({ x: 148, z: 52, W: 12, D: 9, face: 'S', wall: B.MINT, roofB: B.P_GREY, band: B.AWN_GREEN, doorW: 2, sign: SG('OXFORD FOOD & WINES', '#1f5a3a', '#f6efdc', '#d6b04a'), name: 'Oxford Food & Wines',
    notice: 'Open 7 days. Phone repairs while you wait. You will wait.', inside: a => { back(a); counter(a, 8, 9, 3, true); a.box(2, 4, 5, 4, 1, 1, B.SHELF); a.box(2, 6, 5, 6, 1, 1, B.SHELF); lights(a); } });
  shop({ x: 161, z: 52, W: 10, D: 9, face: 'S', wall: B.PEACH, roofB: B.P_GREY, band: B.AWN_RED, sign: SG('KNEAD & SEED', '#8a5a2b', '#fbeccb', '#e8c070'), name: 'Knead & Seed',
    notice: 'Artisan seeds and bread. Closed Wed and Sun. Wipe your feet.', inside: a => { back(a, B.SHELF); counter(a, 6, 7, 3, true); a.box(2, 4, 4, 4, 1, 1, B.COUNTER); lights(a); } });
  shop({ x: 172, z: 52, W: 10, D: 9, face: 'S', wall: B.CREAM, roofB: B.P_NAVY, band: B.AWN_BLUE, sign: SG('GROUND & POUND', '#3a2418', '#f4e3c8', '#c9894a', { shadow: '#000' }), name: 'Ground & Pound',
    notice: 'Coffee and cake. Closed Wed and Thu. The barista does not give his name.', inside: a => { a.box(1, a.D - 3, a.W - 2, a.D - 3, 1, 1, B.COUNTER); a.box(1, a.D - 2, a.W - 2, a.D - 2, 1, 2, B.SHELF); a.put(a.W - 3, a.D - 3, 1, B.MARKET);
      for (const [u, v] of [[2, 2], [5, 2], [2, 5], [5, 5]]) { a.put(u, v, 1, B.FENCE); a.put(u, v, 2, B.PLANKS); } lights(a); a.torch(4, a.D - 2, 3); } });
  shop({ x: 183, z: 52, W: 8, D: 9, face: 'S', wall: B.LILAC, roofB: B.P_BLACK, band: B.AWN_BLUE, sign: SG('DUSTY FINGERS\nRECORDS', '#2a1a40', '#ffe36e', '#b084ff', { shadow: '#000' }), name: 'Dusty Fingers Records',
    notice: 'Records, tapes and one very scratched copy of something.', inside: a => { back(a); for (const v of [3, 5]) a.box(2, v, a.W - 3, v, 1, 1, B.SHELF); a.put(1, 2, 1, B.MARKET); lights(a); } });
  shop({ x: 197, z: 52, W: 14, D: 9, face: 'S', wall: B.STONEBRICK, corner: B.STONEBRICK, roofB: B.P_GREY, band: B.AWN_BLUE, doorW: 2, windows: 'shop', sign: SG('THE BANK OF KINGSLEY', '#0f2f57', '#f1e3b0', '#d6b04a', { shadow: '#000' }), name: 'The Bank of Kingsley',
    notice: 'Mon to Fri. Your money is safe. That is a slogan, not a promise.', inside: a => { a.box(1, 3, a.W - 2, 3, 1, 1, B.COUNTER); a.put(3, 3, 1, B.MARKET); a.box(1, a.D - 2, 4, a.D - 2, 1, 1, B.CHEST); a.box(a.W - 5, a.D - 2, a.W - 2, a.D - 2, 1, 1, B.CHEST); a.box(5, a.D - 2, a.W - 6, a.D - 2, 1, 2, B.CHROME); lights(a); a.torch(a.W - 5, 3, 2); a.torch(4, 3, 2); } });
  shop({ x: 212, z: 52, W: 10, D: 9, face: 'S', wall: B.BRICK, roofB: B.ROOF_SLATE, band: null, sign: SG('PARISH COUNCIL', '#4a1d1d', '#f1ddb8', '#d9b66a'), name: 'Parish Council office',
    notice: 'Planning permission, bin collections and strongly worded letters.', inside: a => { a.box(2, 3, 7, 3, 1, 1, B.COUNTER); a.put(8, 3, 1, B.MARKET); a.put(2, 6, 1, B.WORKBENCH); a.put(5, 6, 1, B.WORKBENCH); a.box(1, a.D - 2, a.W - 2, a.D - 2, 1, 2, B.SHELF); lights(a); a.torch(4, a.D - 2, 3); } });
  shop({ x: 223, z: 52, W: 10, D: 9, face: 'S', wall: B.P_NAVY, roofB: B.P_BLACK, band: B.AWN_RED, floor: B.CARPET, sign: SG('PRIMARNY', '#111', '#ffffff', '#ff4fa3', { max: 40 }), name: 'Primarny',
    notice: 'Menswear, and the new hip hop collection. Open every day.', inside: a => { a.box(1, a.D - 2, a.W - 2, a.D - 2, 1, 2, B.SHELF); for (const v of [3, 5]) a.box(2, v, a.W - 3, v, 1, 1, B.SHELF); a.put(1, 2, 1, B.MARKET); lights(a); } });
  // ---------------- south side (doors face north)
  shop({ x: 148, z: 68, W: 13, D: 8, face: 'N', wall: B.P_RED, roofB: B.P_BLACK, band: B.AWN_RED, floor: B.CARPET, doorW: 2, sign: SG("BIG TONY'S CASINO", '#15151a', '#ffd23f', '#d02830'), name: "Big Tony's Casino",
    notice: 'Roulette, blackjack, the fruit machine, Skill Ball Bingo and the races on the telly. Closed Sunday morning. No reason.', inside: a => {
      for (const u of [2, 6]) { a.box(u, 3, u + 2, 4, 1, 1, B.CHECKER); } a.box(10, 2, 11, 2, 1, 2, B.CHROME); a.box(10, 4, 11, 4, 1, 2, B.CHROME); a.box(1, a.D - 2, a.W - 2, a.D - 2, 1, 2, B.CHROME);
      a.put(9, 3, 1, B.MARKET); lights(a); a.torch(4, 2, 1); a.torch(a.W - 4, a.D - 2, 3); } });
  shop({ x: 162, z: 68, W: 11, D: 8, face: 'N', wall: B.P_GREEN, roofB: B.ROOF_SLATE, band: B.AWN_GREEN, floor: B.PLANKS, sign: SG('SHENANIGANS', '#0e3b24', '#f4d675', '#e7a52b', { shadow: '#000' }), name: 'Shenanigans',
    notice: 'Irish bar. Open Wed to Sun. Closed Mon and Tue, so Arnie can eat in peace.', inside: a => { a.box(1, a.D - 3, a.W - 2, a.D - 3, 1, 1, B.COUNTER); a.put(a.W - 3, a.D - 3, 1, B.MARKET); a.box(1, a.D - 2, a.W - 2, a.D - 2, 1, 2, B.SHELF);
      for (const [u, v] of [[2, 2], [5, 2], [8, 2]]) { a.put(u, v, 1, B.FENCE); a.put(u, v, 2, B.PLANKS); } lights(a); a.torch(5, a.D - 2, 3); } });
  shop({ x: 174, z: 68, W: 10, D: 8, face: 'N', wall: B.SKY, roofB: B.P_GREY, band: B.AWN_BLUE, floor: B.CHECKER, sign: SG('THE PUMP ROOM', '#0b2e5a', '#ffffff', '#f2c230', { shadow: '#000' }), name: 'The Pump Room gym',
    notice: 'Gym. Open 23 hours a day. Shut four till five in the morning so Oli can mop.', inside: a => { for (const u of [2, 5, 7]) { a.put(u, 4, 1, B.CHROME); a.put(u, 4, 2, B.CHROME); a.put(u, 2, 1, B.TYRE); } a.box(1, a.D - 2, a.W - 2, a.D - 2, 1, 3, B.CHROME); a.put(2, 3, 1, B.COUNTER); a.put(3, 3, 1, B.MARKET); lights(a); } });
  shop({ x: 192, z: 68, W: 15, D: 8, face: 'N', wall: B.P_ORANGE, roofB: B.P_GREY, band: null, floor: B.TARMAC, doorW: 5, door: 5, sign: SG('GASSO GARAGE', '#c53a1c', '#fff4d6', '#ffd23f', { shadow: '#000' }), name: 'Gasso garage',
    notice: 'MOT, tyres and fuel. Ask for Gasso. He is not under that car.', inside: a => { a.box(1, a.D - 2, a.W - 2, a.D - 2, 1, 2, B.SHELF); a.box(2, 2, 2, 3, 1, 3, B.TYRE); a.box(a.W - 3, 2, a.W - 3, 3, 1, 3, B.TYRE); a.put(1, 1, 1, B.COUNTER); a.put(1, 2, 1, B.MARKET); a.torch(a.W - 2, 1, 1); a.torch(a.W - 2, a.D - 2, 3); a.torch(1, a.D - 2, 3); } });
  shop({ x: 208, z: 68, W: 11, D: 8, face: 'N', wall: B.P_GREY, roofB: B.P_BLACK, band: null, floor: B.COBBLE || B.STONE, sign: SG('THE IRON CHIN', '#2b2b30', '#ff9a3c', '#ff5a1f', { shadow: '#000' }), name: 'The Iron Chin',
    notice: 'Blacksmith. Open Tue, Thu and Sat only. Do not mention the shoulder.', inside: a => { a.put(2, a.D - 2, 1, B.FURNACE); a.put(4, a.D - 2, 1, B.FURNACE); a.put(6, a.D - 2, 1, B.FURNACE); a.put(8, a.D - 2, 1, B.FURNACE); a.put(3, 3, 1, B.WORKBENCH); a.put(7, 3, 1, B.CHEST); a.put(2, 3, 1, B.CHROME); a.put(5, 2, 1, B.MARKET); a.torch(1, 1, 1); a.torch(a.W - 2, 1, 1); } });
}

// ---- the church (door on the west side, facing Church Lane), its tower and the graveyard
function townChurch(rnd) {
  const a = building({ x: 199, z: 26, W: 19, D: 14, h: 7, face: 'W', wall: B.STONEBRICK, corner: B.STONEBRICK, floor: B.STONEBRICK, roof: 'gable', roofB: B.ROOF_SLATE, windows: 'none', door: 9, doorW: 2,
    name: 'The church', notice: 'Service Sunday, 9 till 11. Reverend Gloria leads the singing. Yoga studio on Mondays. Bring a mat.',
    plate: { text: 'ST. KINGSLEY\nCHURCH', bg: '#3b3430', fg: '#f1e8d2', edge: '#b9a98a' },
    inside: a => { a.box(6, 1, 7, a.D - 2, 0, 0, B.CARPET);                                   // red carpet down the middle (the aisle runs along the long way)
      for (const v of [2, 3, 4, 9, 10, 11]) for (let u = 2; u <= a.W - 5; u += 2) { a.put(u, v, 1, B.PLANKS); }
      a.box(5, a.D - 2, 8, a.D - 2, 1, 1, B.COUNTER); a.torch(4, a.D - 2, 1); a.torch(9, a.D - 2, 1);
      for (const u of [3, 9, 15]) { a.put(u, a.D - 1, 3, B.STAINED); a.put(u, a.D - 1, 4, B.STAINED); a.put(u, a.D - 1, 5, B.STAINED); a.put(u, 0, 3, B.STAINED); a.put(u, 0, 4, B.STAINED); a.put(u, 0, 5, B.STAINED); }
      for (const [u, v] of [[1, 1], [a.W - 2, 1], [1, a.D - 2], [a.W - 2, a.D - 2], [9, 5], [9, 8]]) a.torch(u, v, 1); } });
  // the path from the lane to the door
  flat(196, 34, 198, 36, B.PAVING);
  // the tower, joined to the north end (x 199-203, z 21-25)
  tfill(199, GY, 21, 203, GY, 25, B.STONEBRICK); tfill(199, GY + 1, 21, 203, GY + 11, 25, B.STONEBRICK); tfill(200, GY + 1, 22, 202, GY + 11, 24, B.AIR);
  tfill(199, GY + 12, 21, 203, GY + 12, 25, B.STONEBRICK);
  for (let x = 199; x <= 203; x++) for (let z = 21; z <= 25; z++) if (x === 199 || x === 203 || z === 21 || z === 25) { if ((x + z) % 2) tset(x, GY + 13, z, B.STONEBRICK); }
  tset(201, GY + 4, 21, B.STAINED); tset(201, GY + 5, 21, B.STAINED); tset(203, GY + 8, 23, B.GLASS); tset(199, GY + 8, 23, B.GLASS); tset(201, GY + 8, 21, B.GLASS);
  tfill(201, GY + 1, 25, 201, GY + 2, 25, B.AIR); tset(201, GY, 25, B.DOORMAT_FLOOR);                            // a way in from the church
  tfill(200, GY + 1, 22, 200, GY + 1, 22, B.TORCH);
  // the graveyard (east of the church): a low wall of chain-link fence with rows of stones
  flat(214, 24, 234, 46, B.GRASS); sky(214, 24, 234, 46, 4);
  for (let x = 214; x <= 232; x++) { tset(x, GY + 1, 24, B.CHAIN); tset(x, GY + 1, 46, B.CHAIN); } for (let z = 24; z <= 46; z++) { tset(214, GY + 1, z, B.CHAIN); tset(232, GY + 1, z, B.CHAIN); }
  tset(214, GY + 1, 35, B.AIR); tset(214, GY + 2, 35, B.AIR);                                                    // the gate (an open gap)
  for (let x = 217; x <= 229; x += 3) for (let z = 27; z <= 43; z += 4) { tset(x, GY + 1, z, B.STONEBRICK); tset(x, GY + 2, z, B.STONEBRICK); }
  flat(210, 34, 214, 36, B.PAVING);
  oak(231, 27, rnd); oak(231, 44, rnd); oak(216, 45, rnd);
}

// ---- Hideout Close: a quiet cul-de-sac of houses off Church Lane (road z 37-39, from the lane west to a turning circle)
function townClose(rnd) {
  flat(157, 37, 191, 39, B.TARMAC); flat(157, 38, 191, 38, B.ROAD_X); flat(157, 36, 191, 36, B.PAVING); flat(157, 40, 191, 40, B.PAVING); sky(157, 36, 191, 40, 8);
  for (let x = 162; x <= 186; x += 12) lamp(x, 36);
  for (let x = 156; x <= 162; x++) for (let z = 35; z <= 41; z++) if ((x - 159) * (x - 159) + (z - 38) * (z - 38) <= 13) tset(x, GY, z, B.TARMAC);   // the turning circle
  const house = (x, z, face, n, who) => building({ x, z, W: 7, D: 7, h: 4, face, wall: B.PEACH, roofB: B.ROOF_TERRA, roof: 'gable', windows: 'house', name: n + ' Hideout Close', notice: who,
    plate: { text: n, bg: '#f6f0e0', fg: '#2a2a2a', edge: '#9a8a6a' },
    inside: a => { a.put(1, a.D - 2, 1, B.BED); a.put(a.W - 2, a.D - 2, 1, B.WORKBENCH); a.put(3, a.D - 2, 1, B.CHEST); a.torch(1, 1, 1); a.torch(a.W - 2, 1, 1); } });
  const tints = [B.PEACH, B.CREAM, B.MINT, B.PINK, B.YELLOW, B.SKY];
  let n = 1;
  for (const x of [165, 174, 183]) { house(x, 29, 'S', n++, 'A quiet house. The lights are on.'); house(x, 41, 'N', n++, 'A quiet house. The lights are on.'); }
  house(148, 35, 'E', n++, 'The end house. It has the best view of the turning circle.');
  flat(155, 37, 156, 39, B.PAVING);
  // the street name board at the mouth of the Close
  tfill(191, GY + 1, 31, 191, GY + 2, 31, B.POLE); tfill(191, GY + 1, 35, 191, GY + 2, 35, B.POLE); tfill(191, GY + 3, 31, 191, GY + 3, 35, B.PLANKS);
  addSign(190, GY + 3, 31, 1, 5, 1, signPic(5, 1, { text: 'HIDEOUT CLOSE', bg: '#1f4a82', fg: '#ffffff', edge: '#ffffff', shadow: '#0a1f3a' }));
}

// ---- the park north of Hideout Close, and a few trees round the edges of the town
function townPark(rnd) {
  const taken = (x, z) => { for (const b of TOWN.buildings) if (x >= b.x0 - 1 && x <= b.x1 + 1 && z >= b.z0 - 1 && z <= b.z1 + 1) return true; return false; };
  let placed = 0;
  for (let t = 0; t < 400 && placed < 22; t++) { const x = 149 + (rnd() * 41 | 0), z = 21 + (rnd() * 7 | 0); if (taken(x, z) || (x >= 191 && x <= 197)) continue; oak(x, z, rnd); placed++; }
  for (let x = 150; x <= 188; x += 8) { tset(x, GY + 1, 33 + (x % 3), B.FLOWER); }
  flat(164, 22, 176, 22, B.PAVING); flat(170, 22, 170, 27, B.PAVING);                                          // a little path and a bench
  tset(172, GY + 1, 24, B.PLANKS); tset(173, GY + 1, 24, B.PLANKS);
}

// ---- Palm Street (south of the town, off Palm Avenue): West Coast style. Two roads (z 87-89 and z 103-105), pavements, ten pastel bungalows with porches in two rows
// (Row A z 77-83 faces road 1, Row B z 93-99 faces road 2), palm trees, chain-link gardens, a basketball half-court and a name arch over Palm Avenue.
const PALM_FOLK = [
  ['Shanice', 'Shanice lives here. She says hello to everyone and means it.'],
  ['Big Dez and Tash', 'Big Dez and Tash live here. The speakers are bigger than the sofa.'],
  ['Professor Keith', 'Professor Keith lives here. Every wall is a bookshelf.'],
  ['Nanna Pearl and Shorty Mo', 'Nanna Pearl and Shorty Mo live here. Wipe your feet. Nanna Pearl is watching.'],
  ['MC Biscuit', 'MC Biscuit lives here. Rhymes at all hours.'],
  ['Yvonne', 'Yvonne lives here. The garden is the best on the street.'],
  ['Spanner', 'Spanner lives here. There is always an engine in the front room.'],
  ['Lofty', "Lofty lives here. It is the tidiest house on Palm Street, he'll tell you."],
  ['DJ Crumble and Candice', 'DJ Crumble and Candice live here. Records in every corner.'],
  ['Mrs Adeyemi', 'Mrs Adeyemi lives here. She knows everything that happens on the street.'],
];
function townPalm(rnd) {
  const E1 = 214;
  // roads and pavements (road 1 stops at the basketball court; road 2 runs to the east shore). The avenue is laid again over the crossings so that it stays one road.
  for (const [zt, xe] of [[87, E1], [103, 233]]) { flat(143, zt, xe, zt + 2, B.TARMAC); flat(143, zt + 1, xe, zt + 1, B.ROAD_X); flat(143, zt - 1, xe, zt - 1, B.PAVING); flat(143, zt + 3, xe, zt + 3, B.PAVING); sky(143, zt - 1, xe, zt + 3, 10);
    flat(187, zt - 1, 189, zt - 1, B.TARMAC); flat(188, zt - 1, 188, zt - 1, B.ROAD_Z); if (zt === 87) { flat(187, zt + 3, 189, zt + 3, B.TARMAC); flat(188, zt + 3, 188, zt + 3, B.ROAD_Z); } }
  // lamps along both roads
  for (let x = 152; x <= 210; x += 12) if (x < 184 || x > 192) { lamp(x, 86); lamp(x + 6, 90); }
  for (let x = 152; x <= 230; x += 12) if (x < 184 || x > 192) { lamp(x, 102); lamp(x + 6, 106); }
  // ten bungalows
  const walls = [B.PINK, B.MINT, B.YELLOW, B.SKY, B.LILAC, B.PEACH, B.CREAM, B.CORAL, B.MINT, B.PINK], awns = [B.AWN_GREEN, B.AWN_RED, B.AWN_BLUE, B.AWN_RED, B.AWN_GREEN, B.AWN_BLUE, B.AWN_RED, B.AWN_GREEN, B.AWN_BLUE, B.AWN_RED];
  const extra = [a => { a.put(2, 4, 1, B.COUNTER); },                                                    // 1 Shanice: a little counter of flowers and tea
    a => { a.box(2, 4, 2, 4, 1, 2, B.CHROME); a.box(4, 4, 4, 4, 1, 2, B.CHROME); },                      // 2 the big speakers
    a => { a.box(2, 4, 2, 4, 1, 2, B.SHELF); a.box(4, 4, 4, 4, 1, 2, B.SHELF); },                        // 3 books
    a => { a.box(2, 3, 4, 4, 0, 0, B.CARPET); },                                                          // 4 a rug
    a => { a.put(2, 4, 1, B.CHROME); a.put(4, 4, 1, B.COUNTER); },                                         // 5 a microphone stand and a desk
    a => { a.put(2, 4, 1, B.FLOWER); a.put(4, 4, 1, B.FLOWER); },                                          // 6 flowers
    a => { a.put(2, 4, 1, B.TYRE); a.put(4, 4, 1, B.WORKBENCH); },                                         // 7 an engine on the bench
    a => { a.put(2, 4, 1, B.COUNTER); a.put(4, 4, 1, B.MARKET); },                                         // 8 Lofty's counter (he will buy anything he can sell on)
    a => { a.put(2, 4, 1, B.CHROME); a.put(4, 4, 1, B.CHROME); a.put(2, 4, 2, B.CHROME); a.put(4, 4, 2, B.CHROME); },   // 9 the decks
    a => { a.put(2, 4, 1, B.COUNTER); a.box(2, 3, 4, 3, 0, 0, B.CARPET); }];                              // 10 a tidy front room
  const xs = [148, 159, 170, 194, 205];
  for (let r = 0; r < 2; r++) for (let i = 0; i < 5; i++) { const k = r * 5 + i, no = k + 1, [who, line] = PALM_FOLK[k];
    building({ x: xs[i], z: r ? 93 : 77, W: 7, D: 7, h: 4, face: 'S', wall: walls[k], roof: 'flat', roofB: k % 2 ? B.P_WHITE : B.P_GREY, windows: 'house', porch: awns[k], door: 3, plateY: 4,
      name: 'No. ' + no + ' Palm Street', notice: 'No. ' + no + ' Palm Street. ' + line, plate: { text: 'No. ' + no, bg: '#fff7e6', fg: '#1e5a8a', edge: '#e9a43a' },
      inside: a => { a.put(1, a.D - 2, 1, B.BED); a.put(a.W - 2, a.D - 2, 1, B.CHEST); a.torch(1, 1, 1); a.torch(a.W - 2, 1, 1); a.torch(3, a.D - 2, 1); extra[k](a); } }); }
  // palm trees: between the front gardens, along the strip behind Row B, by the avenue
  for (let r = 0; r < 2; r++) for (const x of xs) palm(x + 8, (r ? 93 : 77) + 7, 6 + (rnd() * 2 | 0));
  for (let x = 152; x <= 210; x += 8) if ((x < 183 || x > 193) && x !== 200) palm(x, 91, 6 + (rnd() * 2 | 0));
  for (const z of [80, 96]) { palm(184, z, 7); palm(192, z, 7); }
  // the basketball half-court (x 217-229, z 80-93) with a chain-link fence two high, a gate on the west side, one hoop at the north end
  flat(215, 86, 216, 88, B.PAVING); flat(216, 79, 230, 94, B.GRASS); flat(217, 80, 229, 93, B.COURT); sky(216, 79, 230, 94, 8);
  for (let x = 216; x <= 230; x++) for (const z of [79, 94]) { tset(x, GY + 1, z, B.CHAIN); tset(x, GY + 2, z, B.CHAIN); }
  for (let z = 79; z <= 94; z++) for (const x of [216, 230]) { if (x === 216 && (z === 86 || z === 87)) continue; tset(x, GY + 1, z, B.CHAIN); tset(x, GY + 2, z, B.CHAIN); }
  tset(223, GY + 1, 81, B.POLE); tset(223, GY + 2, 81, B.POLE); tset(223, GY + 3, 81, B.HOOP);
  lamp(216, 79); lamp(230, 79); lamp(216, 94); lamp(230, 94);
  // the name arch over Palm Avenue at z 79: two posts, a two-high board, a picture on each side
  for (const x of [186, 190]) for (let y = 1; y <= 4; y++) tset(x, GY + y, 79, B.POLE);
  tfill(186, GY + 5, 79, 190, GY + 6, 79, B.PLANKS);
  const arch = { text: 'PALM STREET', bg: '#1d6fa5', fg: '#fff7e6', edge: '#ffd23f', shadow: '#0a2a45' };
  addSign(190, GY + 5, 78, 3, 5, 2, signPic(5, 2, arch)); addSign(186, GY + 5, 80, 2, 5, 2, signPic(5, 2, arch));
}

// ---- cars (blocks, so they can be walked round and, if Jose really wants, dug up): two open-top lowriders and a round cream cruiser, parked on the south side of Palm Street (road 1)
function townCars() {
  const note = (name, notice, x0, z0, x1, z1) => TOWN.buildings.push({ name, notice, x0, x1, z0, z1, n: 2, door: [x0, z0 - 1] });
  const lowrider = (x, z, body, name) => {                       // 6 long (along x), 2 wide, 2 high, with an open top: bonnet, windscreen, two seats, boot
    for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) {
      tset(x + i, GY + 1, z + j, (i === 1 || i === 4) ? B.TYRE : (i === 0 || i === 5) ? B.CHROME : body);
      tset(x + i, GY + 2, z + j, [body, body, B.GLASS, B.SEAT, B.SEAT, body][i]); }
    note(name, 'Low, shiny and absolutely not for sale.', x, z, x + 5, z + 1); };
  lowrider(162, 90, B.CAR_PINK, 'Pink lowrider'); lowrider(178, 90, B.CAR_LILAC, 'Lilac lowrider');
  const x = 194, z = 90;                                          // the cruiser: 7 long, 3 wide, 3 high, rounded at the corners, a glass cab
  for (let i = 0; i < 7; i++) for (let j = 0; j < 3; j++) {
    const corner = (i === 0 || i === 6) && (j === 0 || j === 2);
    if (!corner) tset(x + i, GY + 1, z + j, ((i === 1 || i === 5) && j !== 1) ? B.TYRE : (i === 0 || i === 6) ? B.CHROME : B.CAR_CREAM);
    if (i >= 1 && i <= 5) tset(x + i, GY + 2, z + j, (i >= 2 && i <= 4) ? (j === 1 ? (i === 3 ? B.SEAT : B.AIR) : B.GLASS) : B.CAR_CREAM);
    if (i >= 2 && i <= 4 && !(i !== 3 && j !== 1)) tset(x + i, GY + 3, z + j, B.CAR_CREAM); }
  note('Cream cruiser', 'A round, nineteen-forties kind of car. Lofty says it has never once been driven.', x, z, x + 6, z + 2);
}
