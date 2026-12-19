// Stage 4 test: market, animals, gate, wall torch, silver and gold tools, saving, old saves.
// Run with: node tests/stage4.js   (opens index.html in headless Chrome; prints PASS or FAIL for each check)
// Needs Playwright (PLAYWRIGHT=/path/to/playwright if it is not in /opt/npm-tools) and Chrome at /usr/bin/google-chrome. Screenshots go to $SHOTS (default: the temp folder).
const { chromium } = require(process.env.PLAYWRIGHT || '/opt/npm-tools/node_modules/playwright');
const path = require('path'), OUT = process.env.SHOTS || require('os').tmpdir();
const FILE = process.env.GAME || 'file://' + path.resolve(__dirname, '../index.html');
let pass = 0, fail = 0;
const check = (name, ok, extra) => { if (ok) pass++; else fail++; console.log((ok ? 'PASS ' : 'FAIL ') + name + (extra !== undefined ? '  ' + JSON.stringify(extra) : '')); };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 960, height: 540 } });
  const errs = []; p.on('pageerror', e => errs.push('PAGEERROR ' + e.message)); p.on('console', m => { if (m.type() === 'error' && !/google|net::ERR|Failed to load resource/i.test(m.text())) errs.push('CONSOLE ' + m.text()); });
  await p.goto(FILE);
  await p.waitForFunction(() => window.__jose, null, { timeout: 30000 });
  const ev = (fn, arg) => p.evaluate(fn, arg);

  // ---- a flat, empty test field on the west side of the farm, then play mode
  await ev(() => {
    const J = window.__jose, B = J.B;
    for (let x = 44; x <= 62; x++) for (let z = 64; z <= 82; z++) { for (let y = 23; y <= 32; y++) J.setBlock(x, y, z, B.AIR); J.setBlock(x, 22, z, B.GRASS); J.setBlock(x, 21, z, B.DIRT); }
    J.S.started = true; J.setMode('play'); J.S.time = 600; J.P.x = 56.5; J.P.y = 23; J.P.z = 68.5; J.step(5);
  });

  // ---- 1. market: sell and buy
  const m1 = await ev(() => {
    const J = window.__jose, out = {};
    J.money = 100;
    J.addItem(J.VEG0, 5); J.addItem(J.VEG0 + 3, 2); J.addItem(J.EGG, 3); J.addItem(J.BAR, 1);
    out.sold1 = J.sellItem(J.VEG0, false); out.m1 = J.money;                       // 1 turnip: 45 (stage 6 prices)
    out.soldAll = J.sellItem(J.VEG0, true); out.m2 = J.money;                       // 4 more: 180
    out.all = J.sellEverything(); out.m3 = J.money;                                 // 2 cabbage 180 + 3 eggs 120 + bar 100 = 400
    out.left = J.countItem(J.VEG0) + J.countItem(J.VEG0 + 3) + J.countItem(J.EGG) + J.countItem(J.BAR);
    J.setSeason(2, 1); J.money = 1000; const s0 = J.countItem(J.SEED0 + 7); J.buySeed(7, 10); out.carrotSeeds = J.countItem(J.SEED0 + 7) - s0; out.m4 = J.money; J.setSeason(0, 1);     // carrot seed: 30 coins each
    J.buyHay(10); out.hay = J.countItem(J.HAY); out.m5 = J.money;
    J.money = 5; out.cantBuy = J.buyAnimal(0); out.mNo = J.money; return out;
  });
  check('sell 1 turnip = 45', m1.sold1 === 45 && m1.m1 === 145, m1);
  check('sell all turnips = 180', m1.soldAll === 180 && m1.m2 === 325);
  check('sell everything = 400 and bag empty of sellables', m1.all === 400 && m1.m3 === 725 && m1.left === 0, [m1.all, m1.m3, m1.left]);
  check('buy 10 carrot seeds for 300', m1.carrotSeeds === 10 && m1.m4 === 700, [m1.carrotSeeds, m1.m4]);
  check('buy 10 hay for 40', m1.hay === 10 && m1.m5 === 660, [m1.hay, m1.m5]);
  check('cannot buy chicken with 5 coins', m1.cantBuy === false && m1.mNo === 5);

  // ---- 2. the market screen with real clicks
  await ev(() => { const J = window.__jose; J.money = 1000; J.addItem(J.VEG0 + 1, 3); J.openMarket(); });
  const ui = await ev(() => ({ mode: window.__jose.S.mode, rows: document.querySelectorAll('#mkList .mrow').length, coins: document.getElementById('mkCoins').textContent, open: document.getElementById('ovMarket').classList.contains('open') }));
  check('market screen opens with rows', ui.mode === 'market' && ui.open && ui.rows >= 12, ui);
  const rowBtn = async (title, idx) => { const rows = p.locator('#mkList .mrow').filter({ has: p.locator('b', { hasText: title }) }); await rows.first().locator('button').nth(idx).click(); };
  const before = await ev(() => ({ m: window.__jose.money, s: window.__jose.countItem(window.__jose.SEED0), p: window.__jose.countItem(window.__jose.VEG0 + 1) }));
  await rowBtn('Turnip seeds', 0);
  await rowBtn('Potato \u00d7', 1);
  const after = await ev(() => ({ m: window.__jose.money, s: window.__jose.countItem(window.__jose.SEED0), p: window.__jose.countItem(window.__jose.VEG0 + 1), hud: document.getElementById('coinT').textContent }));
  check('click Buy 1 turnip seeds (-12) and Sell all potatoes (+165)', after.s === before.s + 1 && after.p === 0 && after.m === before.m - 12 + 165 && after.hud === String(after.m), [before, after]);
  await rowBtn(/^Chicken$/, 0);
  const bought = await ev(() => ({ item: window.__jose.countItem(window.__jose.ANIMAL0), m: window.__jose.money }));
  check('click Buy chicken: item in bag, 300 coins paid', bought.item === 1 && bought.m === after.m - 300, bought);
  await ev(() => window.__jose.setMode('play'));
  await p.screenshot({ path: path.join(OUT, 'stage4-market.png') });

  // ---- 3. a fence pen with a gate, and animals inside it
  await ev(() => {
    const J = window.__jose, B = J.B;
    for (let x = 49; x <= 54; x++) for (const z of [73, 78]) J.setBlock(x, 23, z, B.FENCE);
    for (let z = 73; z <= 78; z++) for (const x of [49, 54]) J.setBlock(x, 23, z, B.FENCE);
    J.setBlock(51, 23, 73, B.GATE);
  });
  const pen = await ev(() => {
    const J = window.__jose, B = J.B, out = {};
    out.gateAxis = J.get(51, 23, 73) === B.GATE;
    J.addItem(J.ANIMAL0 + 1, 1);                                                      // a cow item too
    const slot = k => J.inv.findIndex(s => s && s.id === J.ANIMAL0 + k);
    J.selectSlot(slot(0));
    J.placeAnimal(J.inv[slot(0)], { b: B.GRASS, x: 51, y: 22, z: 75, nx: 0, ny: 1, nz: 0, t: 2 });
    J.selectSlot(slot(1));
    J.placeAnimal(J.inv[slot(1)], { b: B.GRASS, x: 52, y: 22, z: 76, nx: 0, ny: 1, nz: 0, t: 2 });
    out.n = J.animals.length; out.kinds = J.animals.map(a => a.k);
    out.refuseOnFence = J.animalHits(0, 49.5, 23, 75.5);
    out.gateShutBlocks = J.animalHits(0, 51.5, 23, 73.5);
    return out;
  });
  check('chicken and cow set down in the pen', pen.n === 2 && pen.kinds.join() === '0,1', pen);
  check('fence and shut gate block animals', pen.refuseOnFence === true && pen.gateShutBlocks === true);
  const stay = await ev(() => {
    const J = window.__jose; let minX = 99, maxX = 0, minZ = 99, maxZ = 0, moved = 0, last = J.animals.map(a => [a.x, a.z]);
    for (let i = 0; i < 40; i++) { J.step(90); for (const a of J.animals) { minX = Math.min(minX, a.x); maxX = Math.max(maxX, a.x); minZ = Math.min(minZ, a.z); maxZ = Math.max(maxZ, a.z); } }
    J.animals.forEach((a, i) => moved += Math.hypot(a.x - last[i][0], a.z - last[i][1]));
    return { minX, maxX, minZ, maxZ, moved, ys: J.animals.map(a => a.y) };
  });
  check('animals wander but stay inside the shut pen for 2 minutes', stay.minX >= 50 && stay.maxX <= 54 && stay.minZ >= 74 && stay.maxZ <= 78 && stay.moved > 1, stay);
  check('animals stand on the ground (y = 23)', stay.ys.every(y => Math.abs(y - 23) < .01), stay.ys);

  // ---- 4. gate: Jose and animals can pass only when open
  const gate = await ev(() => {
    const J = window.__jose, B = J.B, out = {};
    const walk = () => { J.P.x = 51.5; J.P.y = 23; J.P.z = 71.2; J.P.vx = J.P.vz = J.P.vy = 0; J.P.yaw = 0; J.P.pitch = 0; J.input.keys.add('KeyW'); J.step(70); J.input.keys.delete('KeyW'); J.step(3); return J.P.z; };
    out.shutZ = walk();
    J.toggleGate(51, 23, 73); out.opened = J.get(51, 23, 73) === B.GATE_OPEN;
    out.openZ = walk();
    out.animalPassesOpen = !J.animalHits(0, 51.5, 23, 73.5);
    J.P.x = 51.5; J.P.z = 73.5; J.toggleGate(51, 23, 73); out.stillOpenWhileStanding = J.get(51, 23, 73) === B.GATE_OPEN;   // can't shut it on Jose
    J.P.z = 70; J.toggleGate(51, 23, 73); out.shutAgain = J.get(51, 23, 73) === B.GATE;
    return out;
  });
  check('shut gate stops Jose (z < 73)', gate.shutZ < 73, gate.shutZ);
  check('open gate lets Jose through (z > 74)', gate.opened && gate.openZ > 74, gate);
  check('open gate lets animals through; cannot shut on Jose', gate.animalPassesOpen && gate.stillOpenWhileStanding && gate.shutAgain);

  // ---- 5. feeding, an egg and milk, using real aim and the Use button
  const feed = await ev(() => {
    const J = window.__jose, B = J.B, out = {}, ch = J.animals[0];
    J.P.x = 51.5; J.P.y = 23; J.P.z = 74.8; J.P.yaw = 0;
    ch.x = 51.5; ch.z = 76.8; ch.st = 0; ch.t = 99;
    const cow0 = J.animals[1]; cow0.x = 52.9; cow0.z = 77.6; cow0.st = 0; cow0.t = 99;   // keep the cow out of the line of sight (animals wander at random)
    const eyeY = 23 + 1.62, cy = 23 + .31; J.P.pitch = Math.atan2(cy - eyeY, 2.0);
    J.step(1); out.picked = J.pickAnimal(5) === ch; out.aim = document.getElementById('aim').textContent; out.dbg = { eye: J.S.eye, dir: J.S.dir, ch: [ch.x, ch.y, ch.z], P: [J.P.x, J.P.y, J.P.z, J.P.vz], mode: J.S.mode, n: J.animals.length, idx: J.animals.indexOf(ch) };
    J.inv[8] = { id: J.HAY, n: 5 }; J.selectSlot(8); ch.st = 0; ch.t = 99; J.placeBlock(); out.fed = ch.fed; out.hayLeft = J.inv[8] ? J.inv[8].n : 0;
    J.placeBlock(); out.fedAgainHint = ch.fed && out.hayLeft === (J.inv[8] ? J.inv[8].n : 0);
    ch.x = 51.5; ch.z = 76.8; ch.st = 0;
    const cow = J.animals[1]; cow.fed = true;
    J.newDay(); out.ready = [ch.ready, cow.ready]; out.fedReset = [ch.fed, cow.fed];
    ch.x = 51.5; ch.z = 76.8; ch.st = 0; ch.t = 99; J.step(1); J.placeBlock(); out.eggs = J.countItem(J.EGG); out.readyAfter = ch.ready;
    const m0 = J.money; out.eggSold = J.sellItem(J.EGG, true); out.mDelta = J.money - m0;
    J.animalUse(cow, null); out.milk = J.countItem(J.MILK);
    return out;
  });
  check('pointing at the chicken picks it', feed.picked === true && /Chicken/.test(feed.aim), [feed.picked, feed.aim, feed.dbg]);
  check('Use with hay feeds once (5 -> 4 hay)', feed.fed === true && feed.hayLeft === 4 && feed.fedAgainHint === true, feed);
  check('next morning the fed animals have produce, fed flag resets', feed.ready.join() === 'true,true' && feed.fedReset.join() === 'false,false', feed.ready);
  check('Use collects the egg (once), egg sells for 40', feed.eggs === 1 && feed.readyAfter === false && feed.eggSold === 40 && feed.mDelta === 40, [feed.eggs, feed.eggSold]);
  check('cow gives milk', feed.milk === 1, feed.milk);

  // ---- 6. pick an animal up again by holding Dig
  const lift = await ev(() => {
    const J = window.__jose, ch = J.animals[0]; J.P.x = 51.5; J.P.z = 74.8; J.P.pitch = Math.atan2(23.31 - 24.62, 2.0); ch.x = 51.5; ch.z = 76.8; ch.t = 99; ch.st = 0; const cw = J.animals[1]; cw.x = 52.9; cw.z = 77.6; cw.t = 99; cw.st = 0;
    J.step(1); J.input.digBtn = true; for (let i = 0; i < 12; i++) { ch.x = 51.5; ch.z = 76.8; ch.t = 99; cw.x = 52.9; cw.z = 77.6; cw.t = 99; J.step(3); } J.input.digBtn = false; J.step(2);
    return { n: J.animals.length, item: J.countItem(J.ANIMAL0) };
  });
  check('holding Dig on a chicken picks it up', lift.n === 1 && lift.item === 1, lift);
  await ev(() => { const J = window.__jose; J.inv[J.inv.findIndex(s => s && s.id === J.ANIMAL0)] && J.placeAnimal(J.inv[J.inv.findIndex(s => s && s.id === J.ANIMAL0)], { b: J.B.GRASS, x: 51, y: 22, z: 75, nx: 0, ny: 1, nz: 0, t: 2 }); });

  // ---- 7. wall torch: placed on the side of a block, removed with its wall
  const wt = await ev(() => {
    const J = window.__jose, B = J.B, out = {};
    J.setBlock(46, 23, 70, B.STONE); J.setBlock(46, 24, 70, B.STONE);
    J.inv[7] = { id: B.TORCH, n: 5 }; J.selectSlot(7);
    J.P.x = 46.5; J.P.y = 23; J.P.z = 67.5; J.P.yaw = 0; J.P.pitch = 0; J.step(2);
    out.target = J.target && [J.target.x, J.target.y, J.target.z, J.target.nx, J.target.nz];
    const t0 = J.torches.size; J.placeBlock(); const id = J.get(46, 24, 69);
    out.placedId = id; out.isWall = id === B.WTZM; out.torchCount = J.torches.size - t0; out.left = J.inv[7].n;
    J.lightTick(); out.light = [J.lightAt(46, 24, 69), J.lightAt(46, 24, 67), J.lightAt(46, 24, 50)];
    J.setBlock(46, 24, 70, B.AIR);                                                         // dig the wall away
    out.gone = J.get(46, 24, 69) === B.AIR; out.torchesAfter = J.torches.size - t0; out.dropped = J.ents.some(e => e.id === B.TORCH);
    J.target && 0; return out;
  });
  check('torch aimed at a wall becomes a wall torch', wt.isWall && wt.torchCount === 1 && wt.left === 4, wt);
  check('wall torch lights its surroundings (12 at torch, fading)', wt.light[0] === 12 && wt.light[1] > 8 && wt.light[2] === 0, wt.light);
  check('digging the wall removes the torch and drops it', wt.gone && wt.torchesAfter === 0 && wt.dropped, wt);
  const ft = await ev(() => {
    const J = window.__jose, B = J.B; J.P.x = 46.5; J.P.y = 23; J.P.z = 66.5; J.P.pitch = -1.0; J.P.yaw = 0; J.step(2); const t = J.target, c0 = J.torches.size;
    J.inv[7] = { id: B.TORCH, n: 5 }; J.selectSlot(7); J.placeBlock();
    let found = 0; for (let z = 66; z < 70; z++) if (J.get(46, 23, z) === B.TORCH) found++;
    return { t: t && [t.x, t.y, t.z, t.ny], found, wallIds: [B.WTXP, B.WTXM, B.WTZP, B.WTZM] };
  });
  check('torch aimed at the ground is still a floor torch', ft.found === 1, ft);

  // ---- 8. silver and gold: bars, upgrades, bigger hoe and can
  const tools = await ev(() => {
    const J = window.__jose, B = J.B, out = { lv: {} };
    J.S.bench = true; J.S.furnace = true; J.money = 10000;                      // stage 6: bars are melted at a furnace and upgrades cost coins
    for (const id of [J.AXE, J.PICK, J.SHOVEL]) J.addItem(id, 1);
    J.addItem(J.BAR, 20); J.addItem(J.SBAR, 40); J.addItem(J.GBAR, 40);
    const ups = [J.HOE, J.CAN, J.AXE, J.PICK, J.SHOVEL];
    for (const lvl of [1, 2, 3]) { for (const id of ups) { const r = J.RECIPES.find(r => r.up === id && (r.to || 1) === lvl); if (!r) { out.missing = [id, lvl]; return out; }
        const why = J.whyNot(r); if (why) { out.why = why + ' @' + id + ',' + lvl; return out; } J.craft(r); }
      out.lv[lvl] = ups.map(id => (J.toolAt(id, lvl) || {}).lvl); }
    out.names = J.LEVEL_NAMES; out.coinsPaid = 10000 - J.money;
    // ore into bars
    J.addItem(B.SILVER_ORE, 4); J.addItem(B.GOLD_ORE, 4); J.addItem(J.COAL, 5);
    const rs = J.RECIPES.find(r => r.out && r.out[0] === J.SBAR), rg = J.RECIPES.find(r => r.out && r.out[0] === J.GBAR), s0 = J.countItem(J.SBAR), g0 = J.countItem(J.GBAR);
    J.craft(rs); J.craft(rg); out.bars = [J.countItem(J.SBAR) - s0, J.countItem(J.GBAR) - g0];
    // speeds with a gold pickaxe, silver ore needs a pickaxe
    const hold = id => { const i = J.inv.findIndex(s => s && s.id === id); if (i > 8) { const t = J.inv[8]; J.inv[8] = J.inv[i]; J.inv[i] = t; J.selectSlot(8); } else J.selectSlot(i); };
    hold(J.PICK); out.pickSpeed = J.toolMult(B.STONE); hold(J.AXE); out.axeOnStone = J.toolMult(B.STONE);
    out.oreTool = [J.BD[B.SILVER_ORE].tool, J.BD[B.GOLD_ORE].tool];
    return out;
  });
  check('every upgrade recipe works: copper, silver, gold on all five tools', tools.lv && [1, 2, 3].every(l => (tools.lv[l] || []).join() === [l, l, l, l, l].join()), tools);
  check('upgrades cost coins too: 5 tools x (100 + 250 + 600) = 4750', tools.coinsPaid === 4750, tools.coinsPaid);
  check('silver and gold ore melt into bars', tools.bars && tools.bars.join() === '1,1', tools.bars);
  check('gold pickaxe digs 7.5x, wrong tool 1x', tools.pickSpeed === 7.5 && tools.axeOnStone === 1, [tools.pickSpeed, tools.axeOnStone]);
  const area = await ev(() => {
    const J = window.__jose, B = J.B, out = {};
    const count = (id, x0, z0, r) => { let n = 0; for (let x = x0 - r; x <= x0 + r; x++) for (let z = z0 - r; z <= z0 + r; z++) if (J.get(x, 22, z) === id) n++; return n; };
    J.S.rain = false; J.step(1);
    const sel = id => { let i = J.inv.findIndex(s => s && s.id === id); if (i > 8) { const t = J.inv[8]; J.inv[8] = J.inv[i]; J.inv[i] = t; i = 8; } J.selectSlot(i); return J.inv[i]; };
    const hoe = sel(J.HOE); J.S.target = { x: 58, y: 22, z: 70, b: B.GRASS, nx: 0, ny: 1, nz: 0, t: 2 }; J.placeBlock(); out.tilled = count(B.FARM_DRY, 58, 70, 5);
    const can = sel(J.CAN); out.canMax = J.canMax(can); can.w = J.canMax(can); J.S.target = { x: 58, y: 22, z: 70, b: B.FARM_DRY, nx: 0, ny: 1, nz: 0, t: 2 }; J.placeBlock(); out.wet = count(B.FARM_WET, 58, 70, 5); out.canLeft = can.w;
    return out;
  });
  check('gold hoe tills 7 x 7 = 49, gold can holds 80 and waters 49', area.tilled === 49 && area.canMax === 80 && area.wet === 49 && area.canLeft === 31, area);

  // ---- 9. saving and loading (new format), then a world saved before stage 4
  const sv = await ev(() => {
    const J = window.__jose, out = {}; J.money = 777; J.animals[0].fed = true; J.animals[1].ready = true;
    const snap = JSON.parse(JSON.stringify(J.snapshot())); out.v = snap.v; out.animalsSaved = snap.animals.length;
    J.money = 1; J.animals.length = 0; J.applySave(snap);
    out.money = J.money; out.n = J.animals.length; out.flags = J.animals.map(a => [a.k, a.fed, a.ready]);
    out.hoeLvl = (J.toolAt(J.HOE, 3) || {}).lvl; out.gateBlock = J.get(51, 23, 73) === J.B.GATE; out.fence = J.get(49, 23, 75) === J.B.FENCE; out.shopIntro = !!J.S.shopIntro;
    return out;
  });
  check('v4 save keeps money, animals (fed / ready), levels and the pen', sv.v >= 4 && sv.money === 777 && sv.n === 2 && sv.flags[0][1] === true && sv.flags[1][2] === true && sv.hoeLvl === 3 && sv.gateBlock && sv.fence && !sv.shopIntro, sv);
  // ---- 10. pictures: a dusk screenshot of the pen, torches and the market stall
  await ev(() => {
    const J = window.__jose, B = J.B; J.setMode('play'); J.S.time = 1190;
    J.setBlock(48, 23, 72, B.STONE); J.setBlock(48, 24, 72, B.STONE); J.inv[7] = { id: B.TORCH, n: 9 }; J.selectSlot(7);
    J.P.x = 48.5; J.P.y = 23; J.P.z = 70.0; J.P.yaw = 0; J.P.pitch = 0; J.step(2); J.placeBlock();
    J.setBlock(53, 23, 72, B.TORCH); J.setBlock(50, 23, 72, B.TORCH); J.toggleGate(51, 23, 73);
    J.animals[0].x = 52.5; J.animals[0].z = 75.5; J.animals[0].ready = true; J.animals[1].x = 50.5; J.animals[1].z = 76.5;
    J.opts.third = true; J.P.x = 51.5; J.P.y = 23; J.P.z = 68.2; J.P.yaw = 0; J.P.pitch = -.22; J.P.bodyYaw = 0; J.input.keys.clear(); J.step(4);
  });
  await p.screenshot({ path: path.join(OUT, 'stage4-pen-dusk.png') });
  await ev(() => { const J = window.__jose; J.S.time = 600; J.P.x = 60.5; J.P.y = 23; J.P.z = 66.0; J.P.yaw = Math.PI; J.P.pitch = -.12; J.P.bodyYaw = Math.PI; J.step(4); });
  await p.screenshot({ path: path.join(OUT, 'stage4-market-day.png') });


  // ---- 11. a world saved before stage 4 still loads (done last: it replaces the world)
  const old = await ev(() => {
    const J = window.__jose, B = J.B, out = {}, w = J.world();
    for (let i = 0; i < w.length; i++) if (w[i] === B.SILVER_ORE || w[i] === B.GOLD_ORE) w[i] = B.STONE;     // a world from before stage 4 has neither
    J.setBlock(60, 23, 62, B.AIR);
    const snap = JSON.parse(JSON.stringify(J.snapshot())); snap.v = 3; delete snap.money; delete snap.animals;
    J.applySave(snap);
    const w2 = J.world(); let s = 0, g = 0; for (let i = 0; i < w2.length; i++) { if (w2[i] === B.SILVER_ORE) s++; else if (w2[i] === B.GOLD_ORE) g++; }
    out.silver = s; out.gold = g; out.money = J.money; out.animals = J.animals.length; out.market = J.get(60, 23, 62) === B.MARKET; out.intro = !!J.S.shopIntro; out.hoe = (J.toolAt(J.HOE, 3) || {}).lvl;
    return out;
  });
  check('v3 save upgrades: 200 coins, silver and gold ore added, market stall, intro hints', old.silver > 100 && old.gold > 50 && old.money === 200 && old.animals === 0 && old.market && old.intro && old.hoe === 3, old);

  console.log('\nerrors:', errs.length ? errs : 'none'); check('no page errors', errs.length === 0);
  console.log(`\n${pass} passed, ${fail} failed`);
  await b.close(); process.exit(fail ? 1 : 0);
})().catch(e => { console.error('TEST CRASH', e); process.exit(2); });
