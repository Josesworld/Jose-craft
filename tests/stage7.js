// Stage 7 test: fishing, the loom and the mill, the coop and the barn, the shipping box bonus, save v7 and the upgrade from v6.
// Run with: node tests/stage7.js   (opens index.html in headless Chrome; prints PASS or FAIL for each check)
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
  const ev = async (fn, arg) => { await p.evaluate(() => { const J = window.__jose; if (J.S.mode === 'menu' && J.S.started) J.setMode('play'); }); return p.evaluate(fn, arg); };   // the page drops to the menu when the headless browser has no focus; the stage 6 test does the same

  // A flat test field west of the farm (x 44-62, z 64-82, grass on top at y 22), with a little pond (x 56-60, z 70-74: water at y 19 to 22, so above sea level)
  // and a deep "sea" shaft (x 50-54, z 70-74: open air down to water at y 17 and 18, and 18 is sea level). Helpers: __night() runs one midnight with the dice pinned; __row/__btn find rows and buttons on a screen.
  await ev(() => {
    const J = window.__jose, B = J.B;
    for (let x = 44; x <= 62; x++) for (let z = 64; z <= 82; z++) { for (let y = 23; y <= 32; y++) J.setBlock(x, y, z, B.AIR); J.setBlock(x, 22, z, B.GRASS); J.setBlock(x, 21, z, B.DIRT); }
    for (let x = 56; x <= 60; x++) for (let z = 70; z <= 74; z++) for (let y = 19; y <= 22; y++) J.setBlock(x, y, z, B.WATER);
    for (let x = 50; x <= 54; x++) for (let z = 70; z <= 74; z++) { for (let y = 19; y <= 22; y++) J.setBlock(x, y, z, B.AIR); J.setBlock(x, 18, z, B.WATER); J.setBlock(x, 17, z, B.WATER); }
    J.S.started = true; J.setMode('play'); J.S.time = 600; J.P.x = 56.5; J.P.y = 23; J.P.z = 68.5; J.opts.third = false; J.step(5); J.setSeason(0, 2);
    window.__night = () => { const r = Math.random; Math.random = () => .9; try { J.S.time += 1440; return J.checkNewDay(true); } finally { Math.random = r; } };
    window.__row = (list, title) => [...document.querySelectorAll(list + ' .mrow')].find(r => r.querySelector('b').textContent.startsWith(title));
    window.__btn = (row, label) => row && [...row.querySelectorAll('button')].find(b => b.textContent.startsWith(label));
    window.__aim = (x, y, z) => { const J = window.__jose, e = [J.P.x, J.P.y + 1.62, J.P.z], dx = x - e[0], dy = y - e[1], dz = z - e[2]; J.P.yaw = Math.atan2(dx, dz); J.P.pitch = Math.atan2(dy, Math.hypot(dx, dz)); J.step(2); };   // look at a point
  });
  const shoot = async (name, setup) => { if (setup) await ev(setup); await ev(() => window.__jose.step(6)); await p.screenshot({ path: path.join(OUT, name) }); };

  // ---- 1. the pictures
  const art = await ev(() => {
    const J = window.__jose, ctx = J.atlas.getContext('2d'), out = {}, seen = new Map(), clash = [];
    for (const [k, [c, r]] of Object.entries(J.T)) { const key = c + ',' + r; if (seen.has(key)) clash.push([k, seen.get(key)]); seen.set(key, k); }
    const opaque = n => { const [c, r] = J.T[n], d = ctx.getImageData(c * 16, r * 16, 16, 16).data; let op = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) op++; return op; };
    const names = ['loomTop', 'loomSide', 'millTop', 'millSide', 'coopTop', 'coopSide', 'barnTop', 'barnSide', 'rod', 'cloth', 'flour', 'bobber'].concat(J.FISH.map(F => 'fish_' + F.key));
    out.n = names.length; out.thin = names.filter(n => opaque(n) < 25); out.clash = clash; out.rows = names.every((n, i) => J.T[n][0] === i % 16 && J.T[n][1] === 19 + (i >> 4));
    out.items = [J.ROD, J.CLOTH, J.FLOUR, J.FISH0, J.FISH0 + 7].map(id => J.itemName(id)); out.blocks = [J.B.LOOM, J.B.MILL, J.B.COOP, J.B.BARN].map(id => J.BD[id].name);
    return out;
  });
  check('all 20 new pictures are painted on atlas rows 19 and 20 and none shares a square with another picture', art.n === 20 && !art.thin.length && !art.clash.length && art.rows, art);
  check('new items and blocks have names', art.items.join() === 'Fishing rod,Cloth,Flour,Carp,Swordfish' && art.blocks.join() === 'Loom,Mill,Coop,Barn', art);
  await ev(() => { const J = window.__jose; J.inv.fill(null); const pl = [J.B.LOOM, J.B.MILL, J.B.COOP, J.B.BARN]; pl.forEach((id, i) => J.setBlock(46 + i * 2, 23, 66, id)); J.P.x = 49.5; J.P.z = 70.5; J.P.yaw = Math.PI; J.P.pitch = -.2; J.opts.third = false; });
  await shoot('s7-blocks.png', () => { const J = window.__jose; J.P.x = 49; J.P.y = 23; J.P.z = 62.8; J.P.yaw = 0; J.P.pitch = -.12; });

  // ---- 2. recipes: all at a workbench
  const rc = await ev(() => {
    const J = window.__jose, B = J.B, out = {}, rec = o => J.RECIPES.find(r => r.out && r.out[0] === o);
    out.costs = [J.ROD, B.LOOM, B.MILL, B.COOP, B.BARN].map(id => JSON.stringify(rec(id).cost)).join(' ');
    out.bench = [J.ROD, B.LOOM, B.MILL, B.COOP, B.BARN].every(id => rec(id).bench === true);
    J.inv.fill(null); J.S.bench = false; out.noBench = J.whyNot(rec(J.ROD)); J.S.bench = true;
    J.addItem(J.STICK, 12); J.addItem(B.PLANKS, 60); J.addItem(B.STONE, 20); J.addItem(J.BAR, 7);
    out.made = [J.ROD, B.LOOM, B.MILL, B.COOP, B.BARN].map(id => J.craft(rec(id)) ? J.countItem(id) : 0).join();
    out.left = [J.STICK, B.PLANKS, B.STONE, J.BAR].map(id => J.countItem(id)).join();
    return out;
  });
  check('the rod, loom, mill, coop and barn are workbench recipes with the planned costs', rc.bench && rc.noBench === 'You need a workbench for that' &&
    rc.costs === '[[102,4],[8,2]] [[8,8],[102,4],[103,2]] [[8,10],[3,8],[103,3]] [[8,12],[102,4]] [[8,20],[3,8],[103,2]]', rc);
  check('crafting them takes the materials (12 sticks, 2+8+10+12+20 planks, 16 stone, 7 bars)', rc.made === '1,1,1,1,1' && rc.left === '0,8,4,0', rc);

  // ---- 3. fishing
  const fa = await ev(() => {
    const J = window.__jose, B = J.B, out = {}, R = Math.random; J.inv.fill(null); J.addItem(J.ROD, 1); J.selectSlot(0); J.S.rain = false; J.P.x = 58.5; J.P.y = 23; J.P.z = 67.5; J.opts.third = false;
    out.reach = [J.FISH.length, J.FISH.filter(F => !F.sea).length, J.FISH.filter(F => F.sea).length];
    // aimed at the ground: no cast, and a hint
    window.__aim(58.5, 22, 66.5); J.placeBlock(); out.groundCast = !!J.S.fish; out.groundWater = J.waterAim(9);
    // aimed at the pond: cast. The wait comes from FISH_WAIT.
    Math.random = () => 0; window.__aim(58.5, 22.9, 71.5); J.placeBlock(); const f0 = J.S.fish; out.cast = f0 && { sea: f0.sea, y: f0.y, wait: f0.wait, phase: f0.phase }; out.aimWait = J.aimText(); J.S.fish = null;
    Math.random = () => .9999; J.placeBlock(); out.waitMax = J.S.fish && J.S.fish.wait; J.S.fish = null; Math.random = R;
    // ripples: cast again, an early use reels the line in and gives nothing
    J.placeBlock(); out.casting = !!J.S.fish; J.placeBlock(); out.early = { fish: !!J.S.fish, fishItems: J.FISH.reduce((s, F, i) => s + J.countItem(J.FISH0 + i), 0) };
    return out;
  });
  check('a rod aimed at the ground or the sky does not cast; aimed at pond water it does (pond water, wait 5 to 14 seconds, label says wait)',
    fa.groundCast === false && fa.groundWater === null && fa.cast && fa.cast.sea === false && fa.cast.y === 22 && fa.cast.wait === 5 && fa.cast.phase === 0 && /Waiting for a bite/.test(fa.aimWait) && fa.waitMax > 13.99 && fa.waitMax < 14.01, fa);
  check('8 fish: 4 in the pond and 4 in the sea; using the rod before the float dips reels in with nothing caught', fa.reach.join() === '8,4,4' && fa.casting && fa.early.fish === false && fa.early.fishItems === 0, fa);
  const fb = await ev(() => {
    const J = window.__jose, B = J.B, out = {}, R = Math.random; const pondIds = [0, 1, 2, 3].map(i => J.FISH0 + i), seaIds = [4, 5, 6, 7].map(i => J.FISH0 + i);
    const cast = () => { window.__aim(58.5, 22.9, 71.5); J.placeBlock(); return J.S.fish; };
    // the bite: after the wait the float dips (phase 1), the message and the label say so
    let f = cast(); f.wait = .1; J.step(6); out.bite = f.phase; out.biteLabel = J.aimText(); out.biteToast = document.getElementById('toast').textContent; J.S.fish = null;
    // reeling in at the bite catches a pond fish; the dice picks which (lowest roll: carp, highest roll: golden carp)
    const caught = [];
    for (const roll of [0, .5, .85, .99]) { f = cast(); f.wait = .05; J.step(4); Math.random = () => roll; J.placeBlock(); Math.random = R; const got = pondIds.find(id => J.countItem(id) > 0); caught.push(got - J.FISH0); J.inv.forEach((s, i) => { if (s && s.id >= J.FISH0) J.inv[i] = null; }); }
    out.caught = caught.join(); out.afterCatch = { fish: !!J.S.fish, toast: document.getElementById('toast').textContent };
    // too slow: after the bite the fish gets away
    f = cast(); f.wait = .05; J.step(4); J.step(60); out.slow = { fish: !!J.S.fish, items: pondIds.concat(seaIds).reduce((s, id) => s + J.countItem(id), 0), toast: document.getElementById('toast').textContent };
    // the rod is put away, or Jose walks off, or a screen opens: the line comes in
    cast(); J.addItem(B.PLANKS, 1); J.selectSlot(1); J.step(2); out.putAway = !!J.S.fish; J.selectSlot(0);
    cast(); J.P.x += 20; J.fishTick(.01); out.walkOff = !!J.S.fish; J.P.x -= 20;
    cast(); J.setMode('bag'); out.bagOpen = !!J.S.fish; J.setMode('play');
    // the float is drawn: no page errors while fishing, third person too
    cast(); J.opts.third = true; J.step(8); out.drawn = !!J.S.fish; J.opts.third = false; J.S.fish = null;
    return out;
  });
  check('after the wait the float dips: bite phase, a message and the label tell Jose', fb.bite === 1 && /A BITE/.test(fb.biteLabel) && /bite/i.test(fb.biteToast), fb);
  check('reeling in at the bite catches pond fish: roll 0 carp, .5 perch, .85 trout, .99 golden carp; a message says so', fb.caught === '0,1,2,3' && fb.afterCatch.fish === false && /You caught a golden carp! A rare one!/.test(fb.afterCatch.toast), fb);
  check('after the bite Jose has under 2 seconds: too slow and the fish gets away (nothing in the bag)', fb.slow.fish === false && fb.slow.items === 0 && /Too slow/.test(fb.slow.toast), fb);
  check('the line comes in when the rod is put away, when Jose walks off, or when a screen opens', fb.putAway === false && fb.walkOff === false && fb.bagOpen === false && fb.drawn === true, fb);

  const fc = await ev(() => {
    const J = window.__jose, B = J.B, out = {}, R = Math.random; J.inv.fill(null); J.addItem(J.ROD, 1); J.selectSlot(0); J.P.x = 52.5; J.P.y = 23; J.P.z = 69.6;
    const seaIds = [4, 5, 6, 7].map(i => J.FISH0 + i), aimSea = () => window.__aim(52.5, 18.9, 72.5);
    aimSea(); out.water = J.waterAim(9); J.placeBlock(); const f = J.S.fish; out.sea = f && f.sea; out.y = f && f.y;
    const caught = [];
    for (const roll of [0, .5, .85, .99]) { aimSea(); if (!J.S.fish) J.placeBlock(); J.S.fish.wait = .05; J.step(4); Math.random = () => roll; J.placeBlock(); Math.random = R; caught.push(seaIds.findIndex(id => J.countItem(id) > 0)); J.inv.forEach((s, i) => { if (s && s.id >= J.FISH0) J.inv[i] = null; }); }
    out.caught = caught.join(); out.tooFar = (J.S.fish = null, J.P.x = 52.5, J.P.z = 60.5, window.__aim(52.5, 18.9, 72.5), J.waterAim(9));
    return out;
  });
  check('aimed at sea water (at sea level) the rod catches sea fish: sardine, sea bass, tuna, swordfish; water beyond 9 blocks is out of reach', fc.sea === true && fc.y === 18 && fc.caught === '0,1,2,3' && fc.tooFar === null, fc);

  const fd = await ev(() => {
    const J = window.__jose, B = J.B, out = {}; J.inv.fill(null); J.addItem(J.ROD, 1); J.selectSlot(0); J.P.x = 58.5; J.P.y = 23; J.P.z = 67.5; J.S.fish = null;
    // winter: the pond is frozen. The rod says so; a hole in the ice (dug with the pickaxe) can be fished
    J.setSeason(3, 1); window.__aim(58.5, 22.9, 71.5); out.ice = J.waterAim(9); J.placeBlock(); out.frozenCast = !!J.S.fish; out.frozenToast = document.getElementById('toast').textContent;
    J.breakBlock(58, 22, 71); window.__aim(58.5, 22.9, 71.5); J.placeBlock(); out.holeCast = !!J.S.fish; J.S.fish = null;
    J.setSeason(0, 2); out.thawed = J.get(58, 22, 72) === B.WATER;
    // a full bag: the fish lands on the ground
    window.__aim(58.5, 22.9, 71.5); for (let i = 1; i < J.inv.length; i++) J.inv[i] = { id: B.STONE, n: 99 }; J.placeBlock(); J.S.fish.wait = .05; J.step(4); const e0 = J.ents.length; J.placeBlock();
    out.bagFull = { fish: J.ents.length === e0 + 1 && J.ents[J.ents.length - 1].id >= J.FISH0 && J.ents[J.ents.length - 1].id < J.FISH0 + 8, toast: document.getElementById('toast').textContent };
    J.inv.fill(null); J.ents.length = 0;
    return out;
  });
  check('in winter the rod says the pond is frozen; a hole dug in the ice can be fished; spring thaws it', fd.ice && fd.ice.ice === true && fd.frozenCast === false && /frozen/.test(fd.frozenToast) && fd.holeCast === true && fd.thawed, fd);
  check('with a full bag the fish drops on the ground', fd.bagFull.fish && /bag is full/.test(fd.bagFull.toast), fd);
  await shoot('s7-fishing.png', () => { const J = window.__jose; J.inv.fill(null); J.addItem(J.ROD, 1); J.selectSlot(0); J.P.x = 58.5; J.P.y = 23; J.P.z = 66.8; J.opts.third = true; window.__aim(58.5, 22.9, 71.5); J.placeBlock(); J.S.fish.wait = 99; J.P.yaw += .5; J.step(10); });
  await shoot('s7-bite.png', () => { const J = window.__jose; J.S.fish.wait = .01; J.step(3); });
  await ev(() => { const J = window.__jose; J.S.fish = null; J.opts.third = false; });

  // ---- 4. selling fish, cloth and flour; the shipping box bonus
  const sl = await ev(() => {
    const J = window.__jose, out = {}; J.inv.fill(null); J.S.fish = null;
    out.fish = J.FISH.map((F, i) => J.SELL[J.FISH0 + i]).join(); out.cloth = J.SELL[J.CLOTH]; out.flour = J.SELL[J.FLOUR]; out.wool = J.SELL[J.WOOL];
    out.bonus = J.SHIP_BONUS; const ids = [J.FISH0, J.FISH0 + 3, J.FISH0 + 7, J.CLOTH, J.FLOUR, J.EGG, J.MILK, J.WOOL, J.GBAR]; out.prices = ids.map(id => J.shipPrice(id)).join(); out.want = ids.map(id => Math.round(J.SELL[id] * 1.1)).join();
    J.addItem(J.FISH0 + 2, 3); J.addItem(J.CLOTH, 1); J.money = 0; out.sold = J.sellEverything(); out.money = J.money;
    J.addItem(J.FISH0 + 2, 3); J.addItem(J.CLOTH, 1); J.shipPutAll(); out.shipValue = J.shipValue(); const m0 = J.money; const msg = window.__night(); out.paid = J.money - m0; out.msg = msg;
    return out;
  });
  check('fish sell for 20/35/70/200 (pond) and 18/50/120/320 (sea); cloth 200 (2.5 x wool 80); flour 200', sl.fish === '20,35,70,200,18,50,120,320' && sl.cloth === 200 && sl.flour === 200 && sl.wool === 80, sl);
  check('the market pays full price (3 trout + 1 cloth = 410), the shipping box 10% more (451) and says so', sl.sold === 410 && sl.money === 410 && sl.bonus === .1 && sl.prices === sl.want && sl.shipValue === 3 * 77 + 220 && sl.paid === 451 && /paid 451 coins for 4 things, including a 10% bonus/.test(sl.msg), sl);

  // ---- 5. the loom and the mill (machines)
  const lm = await ev(() => {
    const J = window.__jose, B = J.B, out = {}; J.inv.fill(null); J.S.rain = false; J.machines.clear();
    J.setBlock(48, 23, 68, B.LOOM); J.setBlock(50, 23, 68, B.MILL); const li = J.idx(48, 23, 68), mi = J.idx(50, 23, 68);
    out.isMach = [J.isMachine(B.LOOM), J.isMachine(B.MILL)]; out.defs = [J.MACH[B.LOOM].days, J.MACH[B.LOOM].cap, J.MACH[B.MILL].days, J.MACH[B.MILL].cap].join();
    J.addItem(J.WOOL, 5); J.addItem(J.vegOf(0), 2); J.addItem(J.vegOf(J.MILL_CROPS[0]), 4);
    out.loomRefuses = [J.loadMachine(li, J.vegOf(0), 1), J.loadMachine(li, J.EGG, 1)];                        // a turnip or an egg is not wool
    out.millRefuses = J.loadMachine(mi, J.vegOf(0), 1); out.millRefusesWool = J.loadMachine(mi, J.WOOL, 1);
    out.millTakes = J.MILL_CROPS.map(ci => J.machTakes(B.MILL, J.vegOf(ci))).join(); out.millCrops = J.MILL_CROPS.map(ci => J.CROPS[ci].key).join();
    // the loom screen, by clicks
    J.P.x = 49.5; J.P.z = 70.5; J.openMachine(48, 23, 68); out.title = document.getElementById('mcTitle').textContent; out.info = document.getElementById('mcInfo').textContent;
    out.rows = [...document.querySelectorAll('#mcList .mrow b')].map(e => e.textContent).join();
    window.__btn(window.__row('#mcList', 'Wool'), 'Load 5').click();
    out.loaded = J.machines.get(li).n; out.woolLeft = J.countItem(J.WOOL); out.aim = J.machineAim({ b: B.LOOM, x: 48, y: 23, z: 68 });
    out.busy = document.getElementById('mcList').textContent.indexOf('Cloth') >= 0;
    J.setMode('play');
    return out;
  });
  check('the loom and mill are machines (1 day, 6 at a time); the loom takes only wool, the mill only potatoes, corn and sweet potatoes',
    lm.isMach.join() === 'true,true' && lm.defs === '1,6,1,6' && typeof lm.loomRefuses[0] === 'string' && typeof lm.loomRefuses[1] === 'string' && /Mill makes/.test(lm.millRefuses) && typeof lm.millRefusesWool === 'string' && lm.millTakes === 'true,true,true' && lm.millCrops === 'potato,corn,sweetpot', lm);
  check('the loom screen: title, info, rows; a click loads 5 wool; the label says it is making cloth', lm.title === 'Loom' && /wool into cloth in 1 day/.test(lm.info) && /Worth 2\.5 times/.test(lm.info) && /Wool/.test(lm.rows) && lm.loaded === 5 && lm.woolLeft === 0 && /Loom: making cloth ×5, ready in 1 day/.test(lm.aim) && lm.busy, lm);
  const lm2 = await ev(() => {
    const J = window.__jose, B = J.B, out = {}, li = J.idx(48, 23, 68), mi = J.idx(50, 23, 68);
    out.readyBefore = J.machReady(J.machines.get(li)); window.__night(); out.ready = J.machReady(J.machines.get(li));
    J.openMachine(48, 23, 68); const row = window.__row('#mcList', 'Cloth'); out.row = row && row.querySelector('small').textContent; window.__btn(row, 'Collect').click(); out.cloth = J.countItem(J.CLOTH); out.emptyAfter = !J.machines.get(li) || J.machines.get(li).n === 0; J.setMode('play');
    // the mill makes flour from potatoes: 4 of them
    out.loadedMill = J.loadMachine(mi, J.vegOf(J.MILL_CROPS[0]), 4); window.__night(); out.collected = J.collectMachine(mi); out.flour = J.countItem(J.FLOUR);
    // breaking a working machine gives back what is inside
    J.addItem(J.WOOL, 2); J.loadMachine(li, J.WOOL, 2); J.breakBlock(48, 23, 68); out.spill = J.countItem(J.WOOL); out.gone = J.get(48, 23, 68) === B.AIR && !J.machines.has(li);
    J.inv.fill(null); return out;
  });
  check('next morning the cloth is ready (worth 200 each) and a click on Collect puts 5 cloth in the bag', lm2.readyBefore === false && lm2.ready === true && /Ready! Worth 200 coins each/.test(lm2.row) && lm2.cloth === 5 && lm2.emptyAfter, lm2);
  check('the mill grinds 4 potatoes into 4 flour in a day; a broken loom gives its wool back', lm2.loadedMill === 4 && lm2.collected === 4 && lm2.flour === 4 && lm2.spill === 2 && lm2.gone, lm2);
  await shoot('s7-mill.png', () => { const J = window.__jose; J.addItem(J.vegOf(1), 5); J.addItem(J.vegOf(5), 2); J.openMachine(50, 23, 68); });
  await ev(() => window.__jose.setMode('play'));

  // ---- 6. the coop and the barn
  const cb = await ev(() => {
    const J = window.__jose, B = J.B, out = {}; J.animals.length = 0; J.barns.clear(); J.inv.fill(null); J.S.rain = false; J.money = 9000;
    J.setBlock(46, 23, 72, B.COOP); J.setBlock(48, 23, 72, B.BARN); const ci = J.idx(46, 23, 72), bi = J.idx(48, 23, 72);
    out.cfg = JSON.stringify(J.BARNS[B.COOP]) + JSON.stringify(J.BARNS[B.BARN]);
    const tgt = (b, x, z) => ({ x, y: 23, z, b, nx: 0, ny: 0, nz: 1, t: 2 }), hold = id => { J.selectSlot(J.inv.findIndex(s => s && s.id === id)); return J.inv[J.inv.findIndex(s => s && s.id === id)]; };
    J.S.eye = [46.5, 24.6, 69]; J.S.dir = [0, 0, 1];
    // the aim label of an empty coop
    out.aimEmpty = [J.barnAim(tgt(B.COOP, 46, 72)), J.barnAim(tgt(B.BARN, 48, 72))];
    // put chickens in the coop by holding one and using the coop; a cow is refused by the coop, a chicken by the barn
    J.addItem(115, 8); J.addItem(116, 2); J.addItem(118, 1);
    for (let i = 0; i < 6; i++) { hold(115); J.S.target = tgt(B.COOP, 46, 72); J.placeBlock(); }
    out.coopIn = J.barnAnimals(ci).length; out.chickensLeft = J.countItem(115);
    hold(115); J.S.target = tgt(B.COOP, 46, 72); J.placeBlock(); out.coopFull = { n: J.barnAnimals(ci).length, left: J.countItem(115), toast: document.getElementById('toast').textContent };
    hold(116); J.S.target = tgt(B.COOP, 46, 72); J.placeBlock(); out.cowInCoop = { n: J.barnAnimals(ci).length, cows: J.countItem(116), toast: document.getElementById('toast').textContent };
    hold(115); J.S.target = tgt(B.BARN, 48, 72); J.placeBlock(); out.chickenInBarn = { n: J.barnAnimals(bi).length, toast: document.getElementById('toast').textContent };
    hold(116); J.S.target = tgt(B.BARN, 48, 72); J.placeBlock(); hold(118); J.S.target = tgt(B.BARN, 48, 72); J.placeBlock(); hold(116); J.S.target = tgt(B.BARN, 48, 72); J.placeBlock();
    out.barnIn = J.barnAnimals(bi).map(a => a.k).join(); out.total = J.animalTotal(); out.totals = [J.animals.length, J.barnTotal()];
    out.aimFull = J.barnAim(tgt(B.COOP, 46, 72));
    return out;
  });
  check('a coop holds 6 chickens, a barn 6 cows, sheep and pigs; the seventh chicken, a cow in the coop and a chicken in the barn are refused', cb.cfg === '{"name":"Coop","cap":6,"kinds":[0],"what":"chickens"}{"name":"Barn","cap":6,"kinds":[1,2,3],"what":"cows, sheep and pigs"}' &&
    cb.coopIn === 6 && cb.chickensLeft === 2 && cb.coopFull.n === 6 && cb.coopFull.left === 2 && /coop is full/.test(cb.coopFull.toast) && cb.cowInCoop.n === 6 && cb.cowInCoop.cows === 2 && /coop is for chickens/.test(cb.cowInCoop.toast) && cb.chickenInBarn.n === 0 && /barn is for cows, sheep and pigs/.test(cb.chickenInBarn.toast), cb);
  check('animals inside count towards the farm limit and the building tells what is in it', cb.barnIn === '1,2,1' && cb.total === 9 && cb.totals.join() === '0,9' && /Coop: use it to put chickens inside/.test(cb.aimEmpty[0]) && /Barn: use it to put cows, sheep and pigs inside/.test(cb.aimEmpty[1]) && /Coop: 6 of 6 inside \(use to open\)/.test(cb.aimFull), cb);

  const cf = await ev(() => {
    const J = window.__jose, B = J.B, out = {}, ci = J.idx(46, 23, 72), bi = J.idx(48, 23, 72);
    const tgt = (b, x, z) => ({ x, y: 23, z, b, nx: 0, ny: 0, nz: 1, t: 2 }), hold = id => { J.selectSlot(J.inv.findIndex(s => s && s.id === id)); };
    J.inv.fill(null); J.addItem(J.HAY, 8); hold(J.HAY);
    // hay in hand: use the coop and everyone is fed, one hay each; again: nobody is hungry
    J.S.target = tgt(B.COOP, 46, 72); J.placeBlock(); out.fed = J.barnAnimals(ci).map(a => a.fed ? 1 : 0).join(''); out.hay = J.countItem(J.HAY);
    J.placeBlock(); out.again = { hay: J.countItem(J.HAY), toast: document.getElementById('toast').textContent };
    // only as many as the hay allows: the barn has 3 animals and Jose has 2 hay left after the coop
    out.hayLeftForBarn = J.countItem(J.HAY); J.S.target = tgt(B.BARN, 48, 72); J.placeBlock(); out.barnFed = J.barnAnimals(bi).map(a => a.fed ? 1 : 0).join(''); out.hay2 = J.countItem(J.HAY);
    // the next morning: fed animals have eggs, milk or wool and the message counts them
    const msg = window.__night(); out.msg = msg; out.ready = [J.barnAnimals(ci).filter(a => a.ready).length, J.barnAnimals(bi).filter(a => a.ready).length]; out.fedAfter = J.barnAnimals(ci).every(a => !a.fed);
    out.aimReady = J.barnAim(tgt(B.COOP, 46, 72));
    return out;
  });
  check('hay in hand fed the whole coop for 6 hay; a second try feeds nobody; with 2 hay left only 2 of the 3 barn animals eat', cf.fed === '111111' && cf.hay === 2 && cf.again.hay === 2 && /eaten already/.test(cf.again.toast) && cf.hayLeftForBarn === 2 && cf.barnFed === '110' && cf.hay2 === 0, cf);
  check('overnight the fed ones have something to collect and the morning message counts them (6 + 2 = 8)', cf.ready.join() === '6,2' && /8 animals have something to collect/.test(cf.msg) && cf.fedAfter && /6 with something to collect/.test(cf.aimReady), cf);

  // the coop screen, by clicks
  await ev(() => { const J = window.__jose; J.S.barn = J.idx(46, 23, 72); J.setMode('barn'); });
  const cs = await ev(() => {
    const J = window.__jose, out = {}, ci = J.idx(46, 23, 72);
    out.mode = J.S.mode; out.open = document.getElementById('ovBarn').classList.contains('open'); out.title = document.getElementById('baTitle').textContent; out.info = document.getElementById('baInfo').textContent;
    out.rows = [...document.querySelectorAll('#baList .mrow b')].map(e => e.textContent).join();
    out.collectBtn = [...document.querySelectorAll('#baList button')].map(b => b.textContent).filter(t => /Collect|Feed/.test(t)).join();
    return out;
  });
  check('the coop screen opens in its own mode and lists Feed everyone, Collect everything and the six hens', cs.mode === 'barn' && cs.open && cs.title === 'Coop' && /Holds 6 chickens/.test(cs.info) && cs.rows === 'Feed everyone,Collect everything,Chicken,Chicken,Chicken,Chicken,Chicken,Chicken' && cs.collectBtn === 'Feed 0,Collect 6', cs);
  await shoot('s7-coop-screen.png');
  await p.locator('#baList .mrow').filter({ has: p.locator('b', { hasText: 'Collect everything' }) }).locator('button').click();
  const cc = await ev(() => {
    const J = window.__jose, out = {}, ci = J.idx(46, 23, 72);
    out.eggs = J.countItem(J.EGG); out.readyLeft = J.barnAnimals(ci).filter(a => a.ready).length; out.btn = [...document.querySelectorAll('#baList button')].map(b => b.textContent).filter(t => /Collect/.test(t)).join();
    return out;
  });
  await p.locator('#baList .mrow').filter({ has: p.locator('b', { hasText: 'Chicken' }) }).first().locator('button', { hasText: 'Take out' }).click();
  await ev(() => window.__jose.step(1));
  const ct = await ev(() => {
    const J = window.__jose, out = {}, ci = J.idx(46, 23, 72);
    out.left = J.barnAnimals(ci).length; out.chickens = J.countItem(115); out.rows = document.querySelectorAll('#baList .mrow').length;
    [...document.querySelectorAll('#baList .mrow')].find(r => /Put it inside/.test(r.querySelector('small').textContent)).querySelector('button').click(); out.after = J.barnAnimals(ci).length; out.chickensAfter = J.countItem(115);
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape' })); out.closed = J.S.mode; return out;
  });
  check('Collect everything puts the 6 eggs in the bag; Take out gives a hen back as an item; Put in returns it; Esc closes the screen', cc.eggs === 6 && cc.readyLeft === 0 && cc.btn === 'Collect 0' && ct.left === 5 && ct.chickens === 1 && ct.after === 6 && ct.chickensAfter === 0 && ct.closed === 'play', { cc, ct });

  // babies in a barn, taking out, digging up
  const bb = await ev(() => {
    const J = window.__jose, B = J.B, out = {}, R = Math.random, ci = J.idx(46, 23, 72), bi = J.idx(48, 23, 72);
    J.animals.length = 0; J.barns.clear(); J.inv.fill(null); const mk = (i, k, o) => { J.barns.get(i) || J.barns.set(i, { a: [] }); J.barns.get(i).a.push(Object.assign({ k, fed: false, ready: false, baby: 0 }, o || {})); };
    // two fed grown sheep and a full dice: a lamb is born inside; with one animal, an unfed pair, a mixed pair, a full building or an unlucky dice, nothing is
    const night = v => { const r = Math.random; Math.random = () => v; try { return J.barnsNewDay(); } finally { Math.random = r; } }, cnt = i => J.barnAnimals(i).length;
    mk(bi, 2, { fed: true }); night(0); out.single = cnt(bi); J.barns.clear();
    mk(bi, 2); mk(bi, 2); night(0); out.unfed = cnt(bi); J.barns.clear();
    mk(bi, 2, { fed: true }); mk(bi, 3, { fed: true }); night(0); out.mixed = cnt(bi); J.barns.clear();
    mk(bi, 2, { fed: true }); mk(bi, 2, { fed: true }); night(.99); out.unlucky = cnt(bi); J.barns.clear();
    for (let i = 0; i < 6; i++) mk(ci, 0, { fed: true }); night(0); out.full = cnt(ci); J.barns.clear();
    mk(bi, 2, { fed: true }); mk(bi, 2, { fed: true }); J.animals.length = 0; J.births.length = 0; const ready = night(0);
    out.born = cnt(bi); const baby = J.barnAnimals(bi)[2]; out.baby = baby && [baby.k, baby.baby, baby.fed, baby.ready]; out.ready = ready; out.births = J.births.join(); out.parents = J.barnAnimals(bi).slice(0, 2).map(a => a.ready).join();
    // a baby can't be taken out or fed; it grows up in 3 nights
    out.takeBaby = J.barnTake(bi, 2); out.stillThere = cnt(bi); const stages = []; for (let i = 0; i < 3; i++) { night(.99); stages.push(baby.baby); } out.stages = stages.join();
    J.S.barn = bi; J.setMode('barn'); const row = [...document.querySelectorAll('#baList .mrow')].filter(r => r.querySelector('b').textContent === 'Sheep'); out.grownRows = row.length; J.setMode('play');
    return out;
  });
  check('no baby inside for a single animal, an unfed pair, a mixed pair, a bad dice or a full building', bb.single === 1 && bb.unfed === 2 && bb.mixed === 2 && bb.unlucky === 2 && bb.full === 6, bb);
  check('two fed grown sheep with a lucky dice have a lamb inside: a baby with 3 nights to grow, not fed; the parents give wool; it grows up after 3 nights (2, 1, 0)',
    bb.born === 3 && bb.baby.join() === '2,3,false,false' && bb.ready === 2 && bb.births === '2' && bb.parents === 'true,true' && bb.takeBaby === false && bb.stillThere === 3 && bb.stages === '2,1,0' && bb.grownRows === 3, bb);

  const dg = await ev(() => {
    const J = window.__jose, B = J.B, out = {}, bi = J.idx(48, 23, 72); J.barns.clear(); J.animals.length = 0; J.inv.fill(null);
    J.barns.set(bi, { a: [{ k: 1, fed: false, ready: true, baby: 0 }, { k: 2, fed: true, ready: false, baby: 0 }, { k: 3, fed: false, ready: false, baby: 2 }] });
    J.breakBlock(48, 23, 72); J.step(1);
    out.gone = J.get(48, 23, 72) === B.AIR && !J.barns.has(bi); out.bag = [J.countItem(116), J.countItem(118), J.countItem(119), J.countItem(J.MILK)].join();      // a cow and a sheep come back as items, plus the milk; the piglet is let out
    out.piglet = J.animals.length === 1 && J.animals[0].k === 3 && J.animals[0].baby === 2; out.total = J.animalTotal();
    J.animals.length = 0; J.setBlock(48, 23, 72, B.BARN); return out;
  });
  check('digging up a barn gives grown animals back as items (and the milk); a baby is let out into the farm', dg.gone && dg.bag === '1,1,0,1' && dg.piglet && dg.total === 1, dg);

  // the farm limit counts animals in pens and in buildings together
  const lim = await ev(() => {
    const J = window.__jose, B = J.B, out = {}, bi = J.idx(48, 23, 72); J.barns.clear(); J.animals.length = 0; J.inv.fill(null);
    for (let i = 0; i < 14; i++) { const a = J.newAnimal(0, 45.5 + (i % 7), 23, 77.5 + (i >> 3)); a.t = 999; J.animals.push(a); }
    J.addItem(116, 4); J.selectSlot(0); J.S.eye = [46.5, 24.6, 69]; J.S.dir = [0, 0, -1];
    const tgt = { x: 48, y: 23, z: 72, b: B.BARN, nx: 0, ny: 0, nz: 1, t: 2 };
    J.S.target = tgt; J.placeBlock(); J.placeBlock(); J.placeBlock();       // 14 + 2 = 16: the third cow is refused
    out.in = J.barnAnimals(bi).length; out.total = J.animalTotal(); out.toast = document.getElementById('toast').textContent;
    J.animals.length = 0; J.barns.clear(); return out;
  });
  check('the farm limit of 16 counts pen and building animals together', lim.in === 2 && lim.total === 16 && /farm is full/.test(lim.toast), lim);

  // ---- 7. saving: v7, barns survive, and a v6 save gets a rod
  const sv = await ev(() => {
    const J = window.__jose, B = J.B, out = {}, ci = J.idx(46, 23, 72), bi = J.idx(48, 23, 72); J.barns.clear(); J.animals.length = 0; J.inv.fill(null); J.S.fish = null;
    J.barns.set(ci, { a: [{ k: 0, fed: true, ready: false, baby: 0 }, { k: 0, fed: false, ready: true, baby: 3 }] }); J.barns.set(bi, { a: [{ k: 2, fed: false, ready: true, baby: 0 }] });
    const snap = JSON.parse(JSON.stringify(J.snapshot())); out.v = snap.v; out.rowsOk = JSON.stringify(snap.barns) === JSON.stringify([[ci, [[0, 1, 0, 0], [0, 0, 1, 3]]], [bi, [[2, 0, 1, 0]]]]);
    J.barns.clear(); J.applySave(snap); out.back = [J.barnAnimals(ci).length, J.barnAnimals(bi).length, J.barnAnimals(ci)[0].fed, J.barnAnimals(ci)[1].baby, J.barnAnimals(bi)[0].ready].join();
    out.noRodForV7 = J.countItem(J.ROD); out.intro7 = !!J.S.stage7Intro;
    // a save from stage 6 (version 6, no barns): a fishing rod in the bag and the intro hint
    const old = JSON.parse(JSON.stringify(J.snapshot())); old.v = 6; delete old.barns; old.inv = old.inv.map(() => 0);
    J.applySave(old); out.oldRod = J.countItem(J.ROD); out.oldIntro = !!J.S.stage7Intro; out.oldBarns = J.barns.size;
    // a damaged save: a barn record on a block that is no barn, a cow in a coop, too many animals
    const bad = JSON.parse(JSON.stringify(J.snapshot())); bad.v = 7; bad.barns = [[J.idx(60, 23, 80), [[0, 0, 0, 0]]], [ci, [[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]]];
    J.applySave(bad); out.badBarns = J.barns.size; out.badCoop = J.barnAnimals(ci).length; out.badKinds = J.barnAnimals(ci).map(a => a.k).join('');
    J.S.stage7Intro = false; J.barns.clear(); J.inv.fill(null); return out;
  });
  check('save v7 keeps the animals inside coops and barns (kind, fed, ready, baby)', sv.v === 7 && sv.rowsOk && sv.back === '2,1,true,3,true' && sv.noRodForV7 === 0 && !sv.intro7, sv);
  check('a stage 6 save loads with a fishing rod, a one-off intro hint and no barns; a damaged barn record is cleaned up', sv.oldRod === 1 && sv.oldIntro === true && sv.oldBarns === 0 && sv.badBarns === 1 && sv.badCoop === 6 && sv.badKinds === '000000', sv);

  // ---- 8. the aim label for the rod, and stage 7 intro text
  const ms = await ev(() => {
    const J = window.__jose, out = {}; J.inv.fill(null);
    out.help = document.getElementById('ovHelp').textContent.indexOf('Fishing, loom, mill, coop and barn') >= 0; out.title = document.getElementById('ovTitle').textContent.indexOf('Stage 7') >= 0;
    out.market = (J.openMarket(), document.getElementById('mkList').textContent); J.setMode('play');
    out.marketOk = /Animals \(0 of 16\)/.test(out.market) && /coop/.test(out.market) && /barn/.test(out.market);
    return out;
  });
  check('the help page and the title mention stage 7, and the market counts animals in buildings', ms.help && ms.title && ms.marketOk, { help: ms.help, title: ms.title, marketOk: ms.marketOk });

  check('no page errors', errs.length === 0, errs);
  console.log('\n' + (errs.length ? errs.join('\n') : 'errors: none') + '\n\n' + pass + ' passed, ' + fail + ' failed');
  await b.close();
  process.exit(fail ? 1 : 0);
})();
