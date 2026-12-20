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
    return { centre: col(190, 64), sea: col(250, 64), deepSea: col(250, 8), edge: col(255, 64), land, sand, grass, ore: (() => { let n = 0; for (let x = 128; x < 256; x++) for (let z = 0; z < 128; z++) for (let y = 1; y < 18; y++) { const b = J.get(x, y, z); if (b === B.COAL_ORE || b === B.COPPER_ORE) n++; } return n; })() }; });
  check('the island centre is flat grass at y 22', isl.centre && isl.centre.y === 22 && isl.centre.b === 'Grass', isl.centre);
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
  check('save v8 keeps the whole 256 wide world (east half and farm unchanged after a round trip)', sv.v === 8 && sv.same, sv);
  const old = await ev(() => { const J = window.__jose, B = J.B;
    // an old save: only the western 128 x 128 columns, saved as format 7
    const w = []; for (let x = 0; x < 128; x++) for (let z = 0; z < 128; z++) for (let y = 0; y < 64; y++) w.push(J.get(x, y, z));
    const out = []; let prev = w[0], run = 1; for (let i = 1; i < w.length; i++) { const v = w[i]; if (v === prev && run < 255) run++; else { out.push(run, prev); prev = v; run = 1; } } out.push(run, prev);
    let s = ''; for (let i = 0; i < out.length; i += 0x8000) s += String.fromCharCode.apply(null, out.slice(i, i + 0x8000));
    const o = JSON.parse(JSON.stringify(J.snapshot())); o.v = 7; o.world = btoa(s);
    const farmBefore = window.__hash(0, 80); J.applySave(o); J.step(3);
    const e2 = J.bridgeEnds(); let gaps = 0; for (let x = e2.x0; x <= e2.x1; x++) for (let z = 62; z <= 66; z++) if (J.get(x, 22, z) !== B.PLANKS) gaps++;
    return { e: e2, gaps, farmSame: farmBefore === window.__hash(0, 80), centre: J.get(190, 22, 64) === B.GRASS, intro: J.S.stage8Intro, torches: J.torches.size }; });
  check('an old save (format 7, 128 wide) gets the east island and the bridge when it is loaded', old.e.x0 > 90 && old.e.x1 > 130 && old.gaps === 0 && old.centre, old);
  check('and the old farm island is left exactly as it was, with the one-off hint switched on', old.farmSame && old.intro === true, old);
  check('old save: the torch posts at the bridge ends are lit after loading', old.torches >= 4, old.torches);

  // a world made before stage 8 with something Jose built at the landing is not flattened over
  const keep = await ev(() => { const J = window.__jose, B = J.B, e0 = J.bridgeEnds().x0;
    const x = e0 - 5, z = 62; J.setBlock(x, 22, z, B.CHEST); J.setBlock(x, 23, z, B.WORKBENCH); const before = J.get(x, 23, z); J.addEast(J.S.seed); return { before, after: J.get(x, 23, z) === B.WORKBENCH && J.get(x, 22, z) === B.CHEST }; });
  check('the landing pad leaves a column alone when Jose has built something there', keep.after, keep);

  check('no page errors', errs.length === 0, errs.slice(0, 5));
  console.log(`\n${pass} passed, ${fail} failed`);
  await b.close(); process.exit(fail ? 1 : 0);
})();
