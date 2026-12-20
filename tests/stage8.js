// Stage 8 test: the east island, the bridge, the town and Palm Street. The checks are added step by step (see NOTES.md, "Stage 8").
// Run with: node tests/stage8.js   (opens index.html in headless Chrome; prints PASS or FAIL for each check)
// Needs Playwright (PLAYWRIGHT=/path/to/playwright if it is not in /opt/npm-tools) and Chrome at /usr/bin/google-chrome. SHOTS=/some/folder saves pictures.
const { chromium } = require(process.env.PLAYWRIGHT || '/opt/npm-tools/node_modules/playwright');
const path = require('path');
const FILE = process.env.GAME || 'file://' + path.resolve(__dirname, '../index.html');
const SHOTS = process.env.SHOTS || '';
let pass = 0, fail = 0;
const check = (name, ok, extra) => { if (ok) pass++; else fail++; console.log((ok ? 'PASS ' : 'FAIL ') + name + (extra !== undefined ? '  ' + JSON.stringify(extra) : '')); };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 960, height: 540 } });
  const errs = []; p.on('pageerror', e => errs.push('PAGEERROR ' + e.message)); p.on('console', m => { if (m.type() === 'error' && !/google|net::ERR|Failed to load resource/i.test(m.text())) errs.push('CONSOLE ' + m.text()); });
  await p.goto(FILE);
  await p.waitForFunction(() => window.__jose, null, { timeout: 30000 });
  // the page drops to the menu when the pointer lock is lost in headless Chrome, so go back to play before each step
  const ev = async (fn, arg) => { await p.evaluate(() => { const J = window.__jose; if (J.S.mode === 'menu' && J.S.started) J.setMode('play'); }); return p.evaluate(fn, arg); };
  const shot = async name => { if (SHOTS) await p.screenshot({ path: path.join(SHOTS, name + '.png') }); };

  // ---------------------------------------------------------------- step 1: the world, the island and the bridge
  await ev(() => {
    const J = window.__jose, rnd = Math.random; Math.random = () => .4321; try { J.newWorld(); } finally { Math.random = rnd; }
    J.S.started = true; J.setMode('play'); J.S.time = 600; J.opts.third = false; J.step(5);
    window.__hash = (x0, x1) => { let h = 0; for (let x = x0; x < x1; x++) for (let z = 0; z < J.WZ; z++) for (let y = 0; y < 64; y++) h = (Math.imul(h, 31) + J.get(x, y, z)) | 0; return h; };
    window.__put = (x, y, z, yaw) => { const P = J.P; P.x = x; P.y = y; P.z = z; P.vx = P.vy = P.vz = 0; P.yaw = P.bodyYaw = yaw; P.pitch = 0; P.climb = null; P.onGround = false; J.input.keys.clear(); J.input.stick = [0, 0]; J.step(3); };
    window.__walk = (key, n) => { J.input.keys.add(key); for (let i = 0; i < n; i++) J.step(1); J.input.keys.delete(key); J.step(10); return { x: +J.P.x.toFixed(2), y: +J.P.y.toFixed(2), z: +J.P.z.toFixed(2) }; };
  });
  const world = await ev(() => { const J = window.__jose; return { WX: J.WX, WZ: J.WZ, FX: J.FX, chunks: J.chunks.length, ends: J.bridgeEnds(), hashFarm: window.__hash(0, 80) }; });
  check('the world is 256 x 128 and has 128 chunks', world.WX === 256 && world.WZ === 128 && world.chunks === 128, world);
  check('the western farm island (x 0 to 79) is exactly what stage 7 made for the same dice', world.hashFarm === 671004618, world.hashFarm);
  const isl = await ev(() => { const J = window.__jose, B = J.B; const col = (x, z) => { for (let y = 63; y > 0; y--) { const b = J.get(x, y, z); if (b !== B.AIR && b !== B.WATER) return { y, b: J.BD[b].name }; } return null; };
    let land = 0, sand = 0, grass = 0; for (let x = 128; x < 256; x++) for (let z = 0; z < 128; z++) { const c = col(x, z); if (c && c.y >= 20) { land++; if (c.b === 'Sand') sand++; if (c.b === 'Grass') grass++; } }
    return { centre: col(222, 100), sea: col(250, 64), deepSea: col(250, 8), edge: col(255, 64), land, sand, grass, ore: (() => { let n = 0; for (let x = 128; x < 256; x++) for (let z = 0; z < 128; z++) for (let y = 1; y < 18; y++) { const b = J.get(x, y, z); if (b === B.COAL_ORE || b === B.COPPER_ORE) n++; } return n; })() }; });
  check('the middle of the island (south of Palm Street... open grass) is flat grass at y 22', isl.centre && isl.centre.y === 22 && isl.centre.b === 'Grass', isl.centre);
  check('the sea round the island is open water (the sea floor is below sea level)', isl.sea && isl.sea.y < 18 && isl.deepSea.y < 18, [isl.sea, isl.deepSea]);
  check('the island is big (over 6000 land columns), with a sandy shore and mostly grass', isl.land > 6000 && isl.sand > 200 && isl.grass > 5000, { land: isl.land, sand: isl.sand, grass: isl.grass });
  check('there is coal and copper in the rock under the island', isl.ore > 200, isl.ore);

  const br = await ev(() => { const J = window.__jose, B = J.B, e = J.bridgeEnds(); const out = { e, gaps: 0, rails: 0, railsMissing: 0, torches: J.torches.size, wide: 0 };
    for (let x = e.x0; x <= e.x1; x++) { let ok = true; for (let z = 62; z <= 66; z++) if (J.get(x, 22, z) !== B.PLANKS) ok = false; if (!ok) out.gaps++;
      if (x > e.x0 + 1 && x < e.x1 - 1) { if ([62, 66].every(z => J.get(x, 23, z) === B.FENCE && J.get(x, 24, z) === B.FENCE)) out.rails++; else out.railsMissing++; } }
    for (let z = 61; z <= 67; z++) if (J.get((e.x0 + e.x1) >> 1, 22, z) === B.PLANKS) out.wide++;
    out.len = e.x1 - e.x0 + 1; out.onFarm = J.get(e.x0 - 3, 22, 64) === B.GRASS; return out; });
  check('a bridge of planks 5 wide runs from the farm island to the new island with no gaps', br.e.x0 > 90 && br.e.x0 < 115 && br.e.x1 > 130 && br.len > 28 && br.gaps === 0, br);
  check('the bridge has a rail (two fences high) all along both sides', br.rails > 25 && br.railsMissing === 0 && br.wide === 5, { rails: br.rails, wide: br.wide });
  check('the bridge starts on the farm island: grass at 22 just before it', br.onFarm, br.onFarm);
  check('there are torches on the posts at the ends of the bridge', br.torches >= 4, br.torches);

  // walking across, east and back
  const e = br.e;
  await ev(([x, z]) => window.__put(x, 23, z, Math.PI / 2), [e.x0 - 3.5, 64.5]);
  const east = await ev(n => window.__walk('KeyW', n), 330);
  check('Jose can walk from the farm shore across the whole bridge to the island', east.x > e.x1 + 2 && Math.abs(east.z - 64.5) < 1.6 && east.y > 22.9 && east.y < 23.6, east);
  await shot('step1_island_end');
  const west = await ev(() => { window.__put(window.__jose.P.x, 23, 64.5, -Math.PI / 2); return window.__walk('KeyW', 360); });
  check('and back again, from the island to the farm shore', west.x < e.x0 - 1, west);
  // the rails: walking into them from the middle of the bridge does not get Jose off
  const mid = Math.round((e.x0 + e.x1) / 2) + .5;
  for (const [name, yaw, zEnd] of [['south', 0, 66], ['north', Math.PI, 63]]) {
    const r = await ev(([x, yaw]) => { window.__put(x, 23, 64.5, yaw); return window.__walk('KeyW', 120); }, [mid, yaw]);
    check('walking ' + name + ' into the rail stops Jose on the bridge, he does not hop it or fall in', Math.abs(r.z - 64.5) < 1.6 && r.y > 22.9 && r.y < 23.6, r);
    const j = await ev(([x, yaw]) => { window.__put(x, 23, 64.5, yaw); const J = window.__jose; J.input.keys.add('KeyW'); J.input.keys.add('Space'); for (let i = 0; i < 90; i++) J.step(1); J.input.keys.clear(); J.step(20); return { z: +J.P.z.toFixed(2), y: +J.P.y.toFixed(2) }; }, [mid, yaw]);
    check('jumping into the ' + name + ' rail does not get him over it either', Math.abs(j.z - 64.5) < 1.6 && j.y > 22.9 && j.y < 23.6, j);
  }

  // Go to town (the pause menu button), and the menu says so
  await ev(() => { const J = window.__jose; J.setMode('menu'); });
  check('the pause menu has a Go to town button', await p.$('#mTown') !== null);
  await p.click('#mTown'); await p.waitForTimeout(100);
  const gt = await ev(() => { const J = window.__jose; J.step(40); return { x: +J.P.x.toFixed(1), y: +J.P.y.toFixed(1), z: +J.P.z.toFixed(1), mode: J.S.mode, on: J.P.onGround }; });
  check('Go to town puts Jose on the island, standing, in play mode', gt.x > e.x1 && gt.mode === 'play' && gt.on && gt.y > 22.9 && gt.y < 23.6, gt);

  // saving: v8 round trip and an old (v7, western half only) save
  const sv = await ev(() => { const J = window.__jose, s = J.snapshot(); const before = window.__hash(128, 256), farmBefore = window.__hash(0, 80);
    const o = JSON.parse(JSON.stringify(s)); J.applySave(o); return { v: s.v, same: before === window.__hash(128, 256) && farmBefore === window.__hash(0, 80), len: s.world.length }; });
  check('save v9 keeps the whole 256 wide world (east half and farm unchanged after a round trip)', sv.v === 9 && sv.same, sv);
  const old = await ev(() => { const J = window.__jose, B = J.B;
    // an old save: only the western 128 x 128 columns, saved as format 7
    const w = []; for (let x = 0; x < 128; x++) for (let z = 0; z < 128; z++) for (let y = 0; y < 64; y++) w.push(J.get(x, y, z));
    const out = []; let prev = w[0], run = 1; for (let i = 1; i < w.length; i++) { const v = w[i]; if (v === prev && run < 255) run++; else { out.push(run, prev); prev = v; run = 1; } } out.push(run, prev);
    let s = ''; for (let i = 0; i < out.length; i += 0x8000) s += String.fromCharCode.apply(null, out.slice(i, i + 0x8000));
    const o = JSON.parse(JSON.stringify(J.snapshot())); o.v = 7; o.world = btoa(s);
    const farmBefore = window.__hash(0, 80); J.applySave(o); J.step(3);
    const e2 = J.bridgeEnds(); let gaps = 0; for (let x = e2.x0; x <= e2.x1; x++) for (let z = 62; z <= 66; z++) if (J.get(x, 22, z) !== B.PLANKS) gaps++;
    return { e: e2, gaps, farmSame: farmBefore === window.__hash(0, 80), centre: J.get(222, 22, 100) === B.GRASS, intro: J.S.stage8Intro, torches: J.torches.size }; });
  check('an old save (format 7, 128 wide) gets the east island and the bridge when it is loaded', old.e.x0 > 90 && old.e.x1 > 130 && old.gaps === 0 && old.centre, old);
  check('and the old farm island is left exactly as it was, with the one-off hint switched on', old.farmSame && old.intro === true, old);
  check('old save: the torch posts at the bridge ends are lit after loading', old.torches >= 4, old.torches);

  // a world made before stage 8 with something Jose built at the landing is not flattened over
  const keep = await ev(() => { const J = window.__jose, B = J.B, e0 = J.bridgeEnds().x0;
    const x = e0 - 5, z = 62; J.setBlock(x, 22, z, B.CHEST); J.setBlock(x, 23, z, B.WORKBENCH); const before = J.get(x, 23, z); J.addEast(J.S.seed); return { before, after: J.get(x, 23, z) === B.WORKBENCH && J.get(x, 22, z) === B.CHEST }; });
  check('the landing pad leaves a column alone when Jose has built something there', keep.after, keep);

  // ---------------------------------------------------------------- step 2: the town
  await ev(() => { const J = window.__jose, rnd = Math.random; Math.random = () => .4321; try { J.newWorld(); } finally { Math.random = rnd; } J.S.started = true; J.setMode('play'); J.S.time = 600; J.opts.third = false; J.step(5); });
  const names = ['Oxford Food & Wines', 'Knead & Seed', 'Ground & Pound', 'Dusty Fingers Records', 'The Bank of Kingsley', 'Parish Council office', 'Primarny', "Big Tony's Casino", 'Shenanigans', 'The Pump Room gym', 'Gasso garage', 'The Iron Chin', 'The church'];
  const town = await ev(n => { const J = window.__jose, T = J.TOWN; return { names: T.buildings.map(b => b.name), houses: T.buildings.filter(b => /Hideout Close/.test(b.name)).length, signs: J.SIGNS.length, alive: J.SIGNS.filter(J.signAlive).length, lamps: T.lamps, litLamps: [...J.torches].filter(i => J.world()[i] === J.B.LAMP).length }; });
  check('all thirteen town places are there by name', names.every(n => town.names.includes(n)), town.names);
  check('Hideout Close has seven houses', town.houses === 7, town.houses);
  check('every sign is alive (it has a solid wall behind it) and there are over 16 of them', town.signs > 16 && town.alive === town.signs, { signs: town.signs, alive: town.alive });
  check('the street lamps give light (they are in the torch list)', town.lamps > 20 && town.litLamps === town.lamps, { lamps: town.lamps, lit: town.litLamps });

  const ground = await ev(() => { const J = window.__jose, B = J.B; let bad = 0, n = 0; for (const b of J.TOWN.buildings) for (let x = b.x0; x <= b.x1; x++) for (let z = b.z0; z <= b.z1; z++) { n++;
      const under = J.get(x, 21, z); if (!J.BD[under].solid) bad++; } return { bad, n }; });
  check('every building stands on solid ground (nothing floats over the sea or hangs over the shore)', ground.bad === 0, ground);

  // signs go away when their wall is dug out and come back when it is rebuilt
  const sg = await ev(() => { const J = window.__jose, s = J.SIGNS[0], k = s.walls[0]; const [x, y, z] = J.xyzOf(k), old = J.get(x, y, z); const a = J.signAlive(s); J.setBlock(x, y, z, J.B.AIR); const b = J.signAlive(s); J.setBlock(x, y, z, old); return { a, b, c: J.signAlive(s) }; });
  check('a sign disappears when the wall behind it is dug away, and returns when it is put back', sg.a && !sg.b && sg.c, sg);

  // what the shops say when Jose aims at them
  const nt = await ev(() => { const J = window.__jose, b = J.TOWN.buildings.find(b => b.name === 'Knead & Seed'); return [J.townNotice({ x: b.x0, y: 23, z: b.z0 + 2, b: J.B.PEACH }), J.townNotice({ x: 100, y: 23, z: 64, b: 1 })]; });
  check('aiming at Knead & Seed shows its name and notice, and aiming elsewhere shows nothing', /Knead & Seed/.test(nt[0]) && /Wipe your feet/.test(nt[0]) && nt[1] === '', nt);

  // walking: along Main Street, and in through the doors
  const e2 = await ev(() => window.__jose.bridgeEnds());
  await ev(x => window.__put(x, 23, 64.5, Math.PI / 2), e2.x1 + 3.5);
  const ms = await ev(() => window.__walk('KeyW', 760));
  check('Jose can walk the whole length of Main Street from the bridge to the east end, past the lamps', ms.x > 228 && Math.abs(ms.z - 64.5) < 1.6, ms);
  await shot('step2_main_street');
  const doors = await ev(() => { const J = window.__jose, out = []; const dirs = [[0, 1.5708], [1, -1.5708]];
    for (const nm of ['Oxford Food & Wines', 'Knead & Seed', 'Ground & Pound', 'Dusty Fingers Records', 'The Bank of Kingsley', 'Parish Council office', 'Primarny', "Big Tony's Casino", 'Shenanigans', 'The Pump Room gym', 'Gasso garage', 'The Iron Chin', 'The church', '7 Hideout Close', '2 Hideout Close']) {
      const b = J.TOWN.buildings.find(b => b.name === nm); const [dx, dz] = [[1, 0], [-1, 0], [0, 1], [0, -1]][b.n];           // the way the door faces
      const yaw = Math.atan2(-dx, -dz);                                                                                      // look back into the building
      const fx = b.door[0] + .5 + dx * 1.6, fz = b.door[1] + .5 + dz * 1.6; window.__put(fx, 23, fz, yaw);
      J.input.keys.add('KeyW'); for (let i = 0; i < 80; i++) J.step(1); J.input.keys.delete('KeyW'); J.step(10);
      const inside = J.P.x > b.x0 + .3 && J.P.x < b.x1 + .7 && J.P.z > b.z0 + .3 && J.P.z < b.z1 + .7; out.push([nm, inside]); }
    return out; });
  for (const [nm, inside] of doors) check('Jose can walk in through the door of ' + nm, inside, nm);

  // shops have what they should: a market stall in the shops, furnaces at the blacksmith, a roof on everything
  const inn = await ev(() => { const J = window.__jose, B = J.B, cnt = (nm, id) => { const b = J.TOWN.buildings.find(b => b.name === nm); let n = 0; for (let x = b.x0; x <= b.x1; x++) for (let z = b.z0; z <= b.z1; z++) for (let y = 22; y < 30; y++) if (J.get(x, y, z) === id) n++; return n; };
    return { oxford: cnt('Oxford Food & Wines', B.MARKET), knead: cnt('Knead & Seed', B.MARKET), furnaces: cnt('The Iron Chin', B.FURNACE), bench: cnt('The Iron Chin', B.WORKBENCH), vault: cnt('The Bank of Kingsley', B.CHEST), stained: cnt('The church', B.STAINED), glass: cnt('Oxford Food & Wines', B.GLASS) }; });
  check('Oxford Food & Wines and Knead & Seed each have a market stall to sell at', inn.oxford >= 1 && inn.knead >= 1, inn);
  check('the Iron Chin has furnaces and a workbench, the bank has chests for a vault, the church has stained glass', inn.furnaces >= 3 && inn.bench >= 1 && inn.vault >= 4 && inn.stained >= 6 && inn.glass >= 8, inn);

  // saving and loading: the signs and buildings come back (they are not saved, they are the same every time)
  const ld = await ev(() => { const J = window.__jose, B = J.B; const nb = J.TOWN.buildings.length, ns = J.SIGNS.length, h = window.__hash(145, 256);
    const o = JSON.parse(JSON.stringify(J.snapshot())); J.TOWN.buildings.length = 0; J.SIGNS.length = 0; J.applySave(o); J.step(3);
    // a world saved by the first step of stage 8 (version 8: island and bridge, no town) is given the town when it is loaded
    const o8 = JSON.parse(JSON.stringify(J.snapshot())); o8.v = 8; J.applySave(o8); J.step(3);
    return { nb, nb2: J.TOWN.buildings.length, ns, ns2: J.SIGNS.length, same: h === window.__hash(145, 256) }; });
  check('after saving and loading, the buildings and signs are registered again and the town half is unchanged (also for a first-step version 8 save)', ld.nb2 === ld.nb && ld.ns2 === ld.ns && ld.same, ld);
  const old2 = await ev(() => { const J = window.__jose; return { names: J.TOWN.buildings.length, signs: J.SIGNS.length }; });
  check('an old save gets the town too (it was built when the save was upgraded)', old2.names > 18 && old2.signs > 16, old2);

  // ---------------------------------------------------------------- step 3: Palm Street
  await ev(() => { const J = window.__jose, rnd = Math.random; Math.random = () => .4321; try { J.newWorld(); } finally { Math.random = rnd; } J.S.started = true; J.setMode('play'); J.S.time = 600; J.opts.third = false; J.step(5); });
  const ps = await ev(() => { const J = window.__jose, B = J.B, T = J.TOWN, homes = T.buildings.filter(b => /^No\. \d+ Palm Street$/.test(b.name));
    const count = id => { let n = 0; for (let x = 140; x < 240; x++) for (let z = 70; z < 110; z++) for (let y = 22; y < 40; y++) if (J.get(x, y, z) === id) n++; return n; };
    const room = homes.map(b => { let bed = 0, chest = 0; for (let x = b.x0; x <= b.x1; x++) for (let z = b.z0; z <= b.z1; z++) { if (J.get(x, 23, z) === B.BED) bed++; if (J.get(x, 23, z) === B.CHEST) chest++; } return bed && chest; });
    return { homes: homes.length, nos: homes.map(b => b.name).sort().join('|'), lofty: (homes.find(b => b.name === 'No. 8 Palm Street') || {}).notice, rooms: room.every(Boolean), trunks: count(B.PALM_LOG), fronds: count(B.PALM_LEAF), court: count(B.COURT), hoop: count(B.HOOP), chain: count(B.CHAIN), tarmac: count(B.TARMAC), arch: J.SIGNS.filter(s => s.w === 5 && s.h === 2 && J.signAlive(s)).length }; });
  check('Palm Street has ten bungalows numbered 1 to 10, each with a bed and a chest', ps.homes === 10 && ps.nos.split('|').length === 10 && ps.rooms, ps);
  check('Lofty lives at No. 8 (the notice says so)', /Lofty/.test(ps.lofty || ''), ps.lofty);
  check('there are palm trees (trunks and fronds), chain-link fences, tarmac, a court and a hoop', ps.trunks > 60 && ps.fronds > 400 && ps.chain > 150 && ps.tarmac > 400 && ps.court > 150 && ps.hoop === 1, ps);
  check('the PALM STREET arch over Palm Avenue has a picture on each side', ps.arch >= 2, ps.arch);
  const owners = ['Shanice', 'Big Dez and Tash', 'Professor Keith', 'Nanna Pearl and Shorty Mo', 'MC Biscuit', 'Yvonne', 'Spanner', 'Lofty', 'DJ Crumble and Candice', 'Mrs Adeyemi'];
  const nn = await ev(o => { const J = window.__jose; return o.map((n, i) => (J.TOWN.buildings.find(b => b.name === 'No. ' + (i + 1) + ' Palm Street') || { notice: '' }).notice.includes(n)); }, owners);
  check('each house notice names the right people (as in the 2D game)', nn.every(Boolean), nn);
  // walking: down Palm Avenue under the arch, along both roads, in at the doors, in through the court gate and not through its fence
  await ev(() => window.__put(188.5, 23, 69.5, 0));
  const av = await ev(() => window.__walk('KeyW', 330));
  check('Jose can walk from Main Street down Palm Avenue, under the arch, to the south end', av.z > 100 && Math.abs(av.x - 188.5) < 2.2, av);
  await shot('step3_avenue');
  await ev(() => window.__put(146.5, 23, 88.5, Math.PI / 2));
  const r1 = await ev(() => window.__walk('KeyW', 480));
  check('Jose can walk along Palm Street (road 1) from the west end to its east end by the court', r1.x > 210 && Math.abs(r1.z - 88.5) < 1.6, r1);
  await ev(() => window.__put(146.5, 23, 104.5, Math.PI / 2));
  const r2 = await ev(() => window.__walk('KeyW', 560));
  check('and along road 2 to the east shore', r2.x > 222 && Math.abs(r2.z - 104.5) < 1.6, r2);
  const ds = await ev(() => { const J = window.__jose, out = [];
    for (const nm of ['No. 1 Palm Street', 'No. 4 Palm Street', 'No. 8 Palm Street', 'No. 10 Palm Street']) {
      const b = J.TOWN.buildings.find(b => b.name === nm); const [dx, dz] = [[1, 0], [-1, 0], [0, 1], [0, -1]][b.n]; const yaw = Math.atan2(-dx, -dz);
      window.__put(b.door[0] + .5 + dx * 2.6, 23, b.door[1] + .5 + dz * 2.6, yaw); J.input.keys.add('KeyW'); for (let i = 0; i < 90; i++) J.step(1); J.input.keys.delete('KeyW'); J.step(10);
      out.push([nm, J.P.x > b.x0 + .3 && J.P.x < b.x1 + .7 && J.P.z > b.z0 + .3 && J.P.z < b.z1 + .7]); }
    return out; });
  for (const [nm, inside] of ds) check('Jose can walk through the garden gate and the door of ' + nm, inside, nm);
  const gate = await ev(() => { window.__put(212.5, 23, 86.9, Math.PI / 2); return window.__walk('KeyW', 80); });
  check('the basketball court gate is open: Jose walks in on the court', gate.x > 219 && gate.x < 230, gate);
  const fence = await ev(() => { window.__put(212.5, 23, 83.5, Math.PI / 2); const J = window.__jose; J.input.keys.add('KeyW'); J.input.keys.add('Space'); for (let i = 0; i < 90; i++) J.step(1); J.input.keys.clear(); J.step(20); return { x: +J.P.x.toFixed(2), y: +J.P.y.toFixed(2) }; });
  check('the court fence stops Jose, even when he jumps at it', fence.x < 216.4 && fence.y < 24.5, fence);
  await ev(() => window.__put(222.5, 23, 86.5, Math.PI));
  await shot('step3_court');

  // ---------------------------------------------------------------- step 4: the people and the cars
  await ev(() => { const J = window.__jose, rnd = Math.random; Math.random = () => .4321; try { J.newWorld(); } finally { Math.random = rnd; } J.S.started = true; J.setMode('play'); J.S.time = 600; J.opts.third = false; J.step(5); });
  const pp = await ev(() => { const J = window.__jose, B = J.B, P = J.PEOPLE, N = J.NPCS; const tiles = new Set(); let missing = 0;
    for (const p of P) for (const k of ['skin', 'hair', 'face', 'side', 'shirt', 'front', 'legs']) { const t = J.T['p_' + p.id + '_' + k]; if (!t) missing++; else tiles.add(t[0] + ',' + t[1]); }
    const grounded = N.every(n => J.BD[J.get(Math.floor(n.x), Math.floor(n.y) - 1, Math.floor(n.z))].solid && !J.BD[J.get(Math.floor(n.x), Math.floor(n.y), Math.floor(n.z))].solid && !J.BD[J.get(Math.floor(n.x), Math.floor(n.y) + 1, Math.floor(n.z))].solid);
    const inShop = P.filter(p => p.at.shop).every(p => { const n = N.find(n => n.p === p), b = J.TOWN.buildings.find(b => b.name === p.at.shop); return n && b && n.x > b.x0 && n.x < b.x1 + 1 && n.z > b.z0 && n.z < b.z1 + 1; });
    const lofty = N.find(n => n.p.id === 'lofty'); const names = P.map(p => p.name);
    return { people: P.length, spawned: N.length, uniqueNames: new Set(names).size, missing, tiles: tiles.size, grounded, inShop, lofty: lofty && [lofty.x, lofty.z], shops: P.filter(p => p.at.shop).length }; });
  check('there are over 20 people, each with a different name, and every one of them is standing in the world', pp.people >= 22 && pp.spawned === pp.people && pp.uniqueNames === pp.people, pp);
  check('every person has seven pictures of their own in the atlas, none shared', pp.missing === 0 && pp.tiles === pp.people * 7, pp);
  check('everybody stands on solid ground with room for their head; the shopkeepers are inside their shops', pp.grounded && pp.inShop && pp.shops >= 9, pp);
  check('Lofty is on the basketball court', pp.lofty && pp.lofty[0] > 216 && pp.lofty[0] < 230 && pp.lofty[1] > 79 && pp.lofty[1] < 94, pp.lofty);
  // they wander about but stay near home, on the ground, never in a wall; the shopkeepers stay in
  const wd = await ev(() => { const J = window.__jose, N = J.NPCS, start = N.map(n => [n.x, n.z]); J.P.x = 100; J.P.z = 64; J.P.y = 40; J.P.flying = true; J.step(1);
    const mid = N.map(n => [n.x, n.z]); J.P.x = 190; J.P.z = 70; J.step(900);
    let far = 0, bad = 0, moved = 0; N.forEach((n, i) => { if (Math.hypot(n.x - n.hx, n.z - n.hz) > n.p.roam + 1.2) far++; if (J.BD[J.get(Math.floor(n.x), Math.floor(n.y), Math.floor(n.z))].solid || !J.BD[J.get(Math.floor(n.x), Math.floor(n.y) - 1, Math.floor(n.z))].solid) bad++; if (Math.hypot(n.x - start[i][0], n.z - start[i][1]) > .4) moved++; });
    return { far, bad, moved, n: N.length }; });
  check('after half a minute the people have wandered a bit (' + wd.moved + ' of ' + wd.n + '), none far from home, none in a wall or in the air', wd.moved >= 8 && wd.far === 0 && wd.bad === 0, wd);
  // aiming at, talking to, and walking through a person
  const tk = await ev(() => { const J = window.__jose, n = J.NPCS.find(n => n.p.id === 'lofty'); n.wait = 1e9; n.talk = 0; n.tx = n.x; n.tz = n.z; window.__put(n.x - 2.6, n.y, n.z, Math.PI / 2); J.P.flying = false; J.P.pitch = -.15; J.step(2);
    const seen = J.pickNpc(5) === n, label = J.aimText(); J.placeBlock(); const t1 = document.getElementById('toast').textContent; J.placeBlock(); const t2 = document.getElementById('toast').textContent;
    n.wait = 1e9; n.talk = 0; window.__put(n.x - 2.6, n.y, n.z, Math.PI / 2); J.P.pitch = 0; J.input.keys.add('KeyW'); for (let i = 0; i < 60; i++) { J.step(1); n.wait = 1e9; n.talk = 0; } J.input.keys.delete('KeyW'); J.step(5);
    return { seen, label, t1, t2, through: J.P.x > n.x + .8 }; });
  check('aiming at Lofty says who he is, and Use makes him say something, a new thing each time', tk.seen && /Lofty/.test(tk.label) && /^Lofty: /.test(tk.t1) && /^Lofty: /.test(tk.t2) && tk.t1 !== tk.t2, tk);
  check('people are not solid: Jose can walk straight through one (nobody can block a door)', tk.through, tk);
  await ev(() => { const J = window.__jose, n = J.NPCS.find(n => n.p.id === 'dez'); J.P.flying = false; window.__put(n.x - 3.2, n.y, n.z + .2, Math.PI / 2); J.P.pitch = -.05; J.step(30); });
  await shot('step4_big_dez');
  // the cars
  const cr = await ev(() => { const J = window.__jose, B = J.B, cnt = (id, x0, x1, z0, z1) => { let n = 0; for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) for (let y = 22; y < 30; y++) if (J.get(x, y, z) === id) n++; return n; };
    return { pink: cnt(B.CAR_PINK, 160, 170, 89, 92), lilac: cnt(B.CAR_LILAC, 176, 186, 89, 92), cream: cnt(B.CAR_CREAM, 192, 202, 89, 93), wheels: cnt(B.TYRE, 160, 202, 89, 93), seats: cnt(B.SEAT, 160, 202, 89, 93), note: J.townNotice({ x: 164, y: 23, z: 90, b: B.CAR_PINK }), note2: J.townNotice({ x: 197, y: 23, z: 91, b: B.CAR_CREAM }) }; });
  check('two open-top lowriders (pink, lilac) and a round cream cruiser are parked on Palm Street, with wheels and seats', cr.pink >= 6 && cr.lilac >= 6 && cr.cream >= 15 && cr.wheels >= 12 && cr.seats >= 5, cr);
  check('aiming at a car shows what it is', /Pink lowrider/.test(cr.note) && /never once been driven/.test(cr.note2), [cr.note, cr.note2]);
  // saving and loading: the people are put back (they are not saved)
  const sl = await ev(() => { const J = window.__jose, n0 = J.NPCS.length; const o = JSON.parse(JSON.stringify(J.snapshot())); J.NPCS.length = 0; J.applySave(o); J.step(3); const a = J.NPCS.length;
    const old = JSON.parse(JSON.stringify(J.snapshot())); old.v = 8; J.NPCS.length = 0; J.applySave(old); J.step(3); return { n0, a, b: J.NPCS.length }; });
  check('after loading a saved world (or a version 8 one) all the people are back', sl.a === sl.n0 && sl.b === sl.n0 && sl.n0 >= 22, sl);

  check('no page errors', errs.length === 0, errs.slice(0, 5));
  console.log(`\n${pass} passed, ${fail} failed`);
  await b.close(); process.exit(fail ? 1 : 0);
})();
