// Stage 6 test: furnace, sheep and pigs with babies, shipping box, fertiliser, bigger bag, tool upgrades for coins, save v6 and the upgrade from v5.
// Run with: node tests/stage6.js   (opens index.html in headless Chrome; prints PASS or FAIL for each check)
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

  // a flat test field west of the farm, then play mode. Helpers: __night() runs one midnight with the dice pinned (no rain, no babies); __row/__btn find rows and buttons on a screen.
  await ev(() => {
    const J = window.__jose, B = J.B;
    for (let x = 44; x <= 62; x++) for (let z = 64; z <= 82; z++) { for (let y = 23; y <= 32; y++) J.setBlock(x, y, z, B.AIR); J.setBlock(x, 22, z, B.GRASS); J.setBlock(x, 21, z, B.DIRT); }
    J.S.started = true; J.setMode('play'); J.S.time = 600; J.P.x = 56.5; J.P.y = 23; J.P.z = 68.5; J.opts.third = false; J.step(5); J.setSeason(0, 2);
    window.__night = () => { const r = Math.random; Math.random = () => .9; try { J.S.time += 1440; return J.checkNewDay(true); } finally { Math.random = r; } };
    window.__row = (list, title) => [...document.querySelectorAll(list + ' .mrow')].find(r => r.querySelector('b').textContent.startsWith(title));
    window.__btn = (row, label) => row && [...row.querySelectorAll('button')].find(b => b.textContent.startsWith(label));
  });
  const shoot = async (name, setup) => { if (setup) await ev(setup); await ev(() => window.__jose.step(6)); await p.screenshot({ path: path.join(OUT, name) }); };

  // ---- 1. the pictures
  const art = await ev(() => {
    const J = window.__jose, ctx = J.atlas.getContext('2d'), out = {}, seen = new Map(); const clash = [];
    for (const [k, [c, r]] of Object.entries(J.T)) { const key = c + ',' + r; if (seen.has(key)) clash.push([k, seen.get(key)]); seen.set(key, k); }
    const opaque = n => { const [c, r] = J.T[n], d = ctx.getImageData(c * 16, r * 16, 16, 16).data; let op = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) op++; return op; };
    const names = ['furnaceTop', 'furnaceSide', 'shipTop', 'shipSide', 'fert', 'wool', 'truffle', 'sheepWool', 'sheepFace', 'sheepSkin', 'sheepLeg', 'pigSkin', 'pigFace', 'pigSnout', 'pigLeg', 'pigEar'];
    out.thin = names.filter(n => opaque(n) < 25); out.clash = clash; out.row = names.every((n, i) => J.T[n][0] === i && J.T[n][1] === 18);
    out.items = [J.FERT, J.WOOL, J.TRUFFLE, 118, 119].map(id => J.itemName(id)); out.blocks = [J.B.FURNACE, J.B.SHIPBOX].map(id => J.BD[id].name);
    return out;
  });
  check('all 16 new pictures are painted on atlas row 18 and none shares a square with another picture', !art.thin.length && !art.clash.length && art.row, art);
  check('new items and blocks have names', art.items.join() === 'Fertiliser,Wool,Truffle,Sheep,Pig' && art.blocks.join() === 'Furnace,Shipping box', art);

  // ---- 2. the furnace
  const fu = await ev(() => {
    const J = window.__jose, B = J.B, out = {}, rec = o => J.RECIPES.find(r => r.out && r.out[0] === o);
    out.barRecipes = [J.BAR, J.SBAR, J.GBAR].map(id => !!rec(id).furn && !rec(id).bench);
    J.inv.fill(null); J.addItem(B.COPPER_ORE, 4); J.addItem(J.COAL, 6); J.S.bench = true; J.S.furn = false;
    out.noFurnace = J.whyNot(rec(J.BAR));
    J.addItem(B.STONE, 10); out.recipe = JSON.stringify(rec(B.FURNACE).cost); out.made = J.craft(rec(B.FURNACE)) ? J.countItem(B.FURNACE) : 0; out.stoneLeft = J.countItem(B.STONE);
    J.setBlock(48, 23, 70, B.FURNACE); out.torch = J.torches.has(J.idx(48, 23, 70)); J.lightTick(); out.light = [J.lightAt(48, 23, 71), J.lightAt(48, 23, 74), J.lightAt(48, 23, 90)];
    // far from the furnace the bar recipe is closed, next to it it is open
    J.P.x = 56.5; J.P.z = 76.5; J.S.furn = false; J.openCraft(false); out.farFurn = J.S.furn; out.farRows = document.querySelectorAll('#recList .rec').length; out.farNote = /Needs a furnace/.test(document.getElementById('recList').innerHTML);
    J.setMode('play'); J.P.x = 48.5; J.P.z = 73.5; J.openCraft(false); out.nearFurn = J.S.furn; out.nearOk = J.whyNot(rec(J.BAR)); J.setMode('play');
    // using the furnace opens its own screen with only the three melting recipes
    J.inv.fill(null); J.addItem(B.COPPER_ORE, 4); J.addItem(J.COAL, 6); J.S.bench = false; J.S.furn = false; J.selectSlot(8);
    J.S.target = { x: 48, y: 23, z: 70, b: B.FURNACE, nx: 0, ny: 0, nz: 1, t: 2 }; J.placeBlock();
    out.mode = J.S.mode; out.title = document.getElementById('craftTitle').textContent; out.rows = [...document.querySelectorAll('#recList .rec b')].map(e => e.textContent); out.furnOnly = J.S.furnOnly;
    [...document.querySelectorAll('#recList .rec')].find(r => r.querySelector('b').textContent === 'Copper bar').click();
    out.bars = J.countItem(J.BAR); out.oreLeft = J.countItem(B.COPPER_ORE); out.coalLeft = J.countItem(J.COAL);
    out.aim = (J.S.target = { x: 48, y: 23, z: 70, b: B.FURNACE, nx: 0, ny: 0, nz: 1, t: 2 }, J.aimText());
    J.setMode('play'); out.after = J.S.furnOnly; J.openCraft(false); out.furnOnlyAfterC = J.S.furnOnly; J.setMode('play');
    return out;
  });
  check('copper, silver and gold bars are furnace recipes now (not workbench)', fu.barRecipes.join() === 'true,true,true', fu);
  check('without a furnace a bar recipe says so; the furnace is made from 10 stone at a workbench', /furnace/i.test(fu.noFurnace) && fu.recipe === '[[3,10]]' && fu.made === 1 && fu.stoneLeft === 0, fu);
  check('a furnace glows like a torch (light on the ground next to it)', fu.torch && fu.light[0] >= 10 && fu.light[1] > 0 && fu.light[2] === 0, fu.light);
  check('crafting away from the furnace shows the bar recipes closed; standing next to it opens them', fu.farFurn === false && fu.farNote && fu.nearFurn === true && fu.nearOk === '', fu);
  check('using the furnace opens its own screen with 3 recipes; a click melts 2 ore + 1 coal into a bar', fu.mode === 'craft' && fu.title === 'Furnace' && fu.rows.join() === 'Copper bar,Silver bar,Gold bar' && fu.bars === 1 && fu.oreLeft === 2 && fu.coalLeft === 5, fu);
  check('the furnace has an aim label, and the normal crafting screen shows every recipe again', /Furnace: use it/.test(fu.aim) && fu.furnOnlyAfterC === false && fu.farRows > 15, fu);

  // ---- 3. new animals: buying, feeding, products, prices
  const an = await ev(() => {
    const J = window.__jose, B = J.B, out = {}; J.animals.length = 0; J.inv.fill(null); J.money = 5000; J.S.rain = false;
    out.kinds = J.ANI.map(a => a.key + ':' + a.price + ':' + a.item).join(); out.max = J.MAX_ANIMALS;
    out.bought = [J.buyAnimal(2), J.buyAnimal(3)]; out.money = J.money; out.items = [J.countItem(118), J.countItem(119)]; out.ofItem = [J.animalOfItem(118), J.animalOfItem(119), J.animalOfItem(115), J.animalOfItem(116), J.animalOfItem(117)];
    const ground = (x, z) => ({ b: B.GRASS, x, y: 22, z, nx: 0, ny: 1, nz: 0, t: 2 });
    const slot = id => J.inv.findIndex(s => s && s.id === id);
    const hold = id => { const i = slot(id); J.selectSlot(i); return J.inv[i]; };                  // pick the item up in the hand (the rules empty the held slot)
    J.placeAnimal(hold(118), ground(50, 76)); J.placeAnimal(hold(119), ground(54, 76));
    out.out = J.animals.map(a => a.k); out.left = [J.countItem(118), J.countItem(119)];
    J.addItem(J.HAY, 4); const hay = hold(J.HAY);
    for (const a of J.animals) { a.t = 999; J.animalUse(a, hay); }
    out.fed = J.animals.map(a => a.fed); out.hayLeft = J.countItem(J.HAY);
    window.__night(); out.ready = J.animals.map(a => a.ready);
    J.inv.fill(null); for (const a of J.animals) J.animalUse(a, null); out.products = [J.countItem(J.WOOL), J.countItem(J.TRUFFLE)]; out.readyAfter = J.animals.map(a => a.ready);
    out.sell = [J.SELL[J.WOOL], J.SELL[J.TRUFFLE]]; const m0 = J.money; out.sold = J.sellEverything(); out.mDelta = J.money - m0;
    out.names = [J.itemName(J.WOOL), J.itemName(J.TRUFFLE)];
    return out;
  });
  check('4 kinds of animal: chicken 300, cow 1000, sheep 600, pig 1200; farm holds 16', an.kinds === 'chicken:300:115,cow:1000:116,sheep:600:118,pig:1200:119' && an.max === 16, an);
  check('buying a sheep and a pig costs 1800 and gives items 118 and 119 that the animal lookup knows', an.bought.join() === 'true,true' && an.money === 3200 && an.items.join() === '1,1' && an.ofItem.join() === '2,3,0,1,-1', an);
  check('a sheep and a pig can be set down in the field and eat hay', an.out.join() === '2,3' && an.left.join() === '0,0' && an.fed.join() === 'true,true' && an.hayLeft === 2, an);
  check('next morning the sheep has wool and the pig a truffle; collecting gives them (worth 80 and 160)', an.ready.join() === 'true,true' && an.products.join() === '1,1' && an.readyAfter.join() === 'false,false' && an.sell.join() === '80,160' && an.sold === 240 && an.mDelta === 240, an);

  // ---- 4. babies
  const br = await ev(() => {
    const J = window.__jose, B = J.B, out = {}, R = Math.random; J.animals.length = 0; J.inv.fill(null);
    const mk = (k, x, z, fed) => { const a = J.newAnimal(k, x, 23, z); a.fed = fed !== false; a.t = 999; J.animals.push(a); return a; };
    const dice = v => { Math.random = () => v; };
    // cases where nothing is born, even with a lucky dice
    const none = {};
    dice(0);
    mk(2, 50.5, 76.5, false); mk(2, 51.5, 76.5, false); J.animalsNewDay(); none.unfed = J.animals.length; J.animals.length = 0;
    mk(2, 50.5, 76.5); mk(3, 51.5, 76.5); J.animalsNewDay(); none.mixed = J.animals.length; J.animals.length = 0;
    mk(2, 46.5, 66.5); mk(2, 60.5, 80.5); J.animalsNewDay(); none.far = J.animals.length; J.animals.length = 0;
    mk(2, 50.5, 76.5); J.animalsNewDay(); none.single = J.animals.length; J.animals.length = 0;
    const adult = mk(2, 50.5, 76.5), kid = mk(2, 51.5, 76.5); kid.baby = 2; J.animalsNewDay(); none.withBaby = J.animals.length; J.animals.length = 0;
    for (let i = 0; i < 16; i++) mk(0, 45.5 + (i % 8) * 1.2, 65.5 + (i >> 3) * 1.2); J.animalsNewDay(); none.full = J.animals.length; J.animals.length = 0;
    dice(.99); mk(2, 50.5, 76.5); mk(2, 51.5, 76.5); J.animalsNewDay(); none.unlucky = J.animals.length; J.animals.length = 0;
    out.none = none;
    // two fed grown sheep with a lucky dice: a lamb
    dice(0); const s1 = mk(2, 50.5, 76.5), s2 = mk(2, 51.5, 76.5); const ready = J.animalsNewDay(); const baby = J.animals[2];
    out.born = J.animals.length; out.births = J.births.join(); out.baby = baby && [baby.k, baby.baby, baby.fed, baby.ready]; out.parents = [s1.ready, s2.ready, s1.fed]; out.readyCount = ready;
    out.near = baby && Math.hypot(baby.x - s1.x, baby.z - s1.z) < 2;
    // a baby can't be fed, lifted or collected; it tells Jose when it grows up
    Math.random = R; J.addItem(J.HAY, 2); const hay = J.inv.find(s => s && s.id === J.HAY); J.selectSlot(J.inv.indexOf(hay));
    J.animalUse(baby, hay); out.babyFed = baby.fed; out.hayAfter = J.countItem(J.HAY); J.liftAnimal(baby); out.stillThere = J.animals.includes(baby);
    J.animals.length = 0; J.animals.push(baby);                                              // alone in the field, so the aim ray can only meet the baby
    J.S.eye = [baby.x, baby.y + .5, baby.z - 1.5]; J.S.dir = [0, 0, 1]; J.S.target = null; out.aim = J.aimText();
    // it grows up in 3 nights and then can be fed
    const stages = []; dice(.99); for (let i = 0; i < 3; i++) { J.animalsNewDay(); stages.push(baby.baby); } out.stages = stages.join(); Math.random = R;
    J.animalUse(baby, hay); out.grownFed = baby.fed; out.grownAim = (J.S.eye = [baby.x, baby.y + .5, baby.z - 1.5], J.S.dir = [0, 0, 1], J.aimText());
    // a full day with a message
    J.animals.length = 0; J.S.rain = false; const a1 = mk(0, 50.5, 76.5), a2 = mk(0, 51.5, 76.5); Math.random = () => 0; const msg = (() => { J.S.time += 1440; return J.checkNewDay(true); })(); Math.random = R;
    out.msg = msg; out.chicks = J.animals.length; out.chickBaby = J.animals[2] && J.animals[2].baby;
    return out;
  });
  check('no baby when the pair is unfed, different kinds, far apart, alone, a baby, the farm is full or the dice says no',
    JSON.stringify(br.none) === JSON.stringify({ unfed: 2, mixed: 2, far: 2, single: 1, withBaby: 2, full: 16, unlucky: 2 }), br.none);
  check('two fed grown sheep in one pen have a lamb overnight: a baby, 3 nights to grow, not fed, next to its parents; the parents still give wool',
    br.born === 3 && br.births === '2' && br.baby.join() === '2,3,false,false' && br.parents.join() === 'true,true,false' && br.near && br.readyCount === 2, br);
  check('a baby eats no hay, cannot be picked up, and its label says when it grows up', br.babyFed === false && br.hayAfter === 2 && br.stillThere && /Baby lamb: grows up in 3 days/.test(br.aim), br);
  check('it is grown after 3 more nights (2, 1, 0) and then eats hay like the others', br.stages === '2,1,0' && br.grownFed === true && /Sheep: fed/.test(br.grownAim), br);
  check('a whole day tells Jose about the baby chick', /A baby chick was born!/.test(br.msg) && br.chicks === 3 && br.chickBaby === 3, br);

  // ---- 5. the shipping box
  const sh = await ev(() => {
    const J = window.__jose, B = J.B, out = {}, rec = o => J.RECIPES.find(r => r.out && r.out[0] === o);
    J.animals.length = 0; J.inv.fill(null); J.ship.clear(); J.money = 100; J.S.bench = true; J.S.furn = true;
    out.recipe = JSON.stringify(rec(B.SHIPBOX).cost); J.addItem(B.PLANKS, 10); J.addItem(J.BAR, 1); out.made = J.craft(rec(B.SHIPBOX)) ? J.countItem(B.SHIPBOX) : 0; out.left = J.countItem(B.PLANKS) + J.countItem(J.BAR);
    J.setBlock(50, 23, 70, B.SHIPBOX); J.inv.fill(null); J.addItem(J.VEG0 + 1, 3); J.addItem(J.EGG, 2); J.addItem(J.WOOL, 1); J.addItem(J.COAL, 2);
    J.selectSlot(8); J.S.target = { x: 50, y: 23, z: 70, b: B.SHIPBOX, nx: 0, ny: 0, nz: 1, t: 2 }; out.aimEmpty = J.aimText(); J.placeBlock();
    out.mode = J.S.mode; out.open = document.getElementById('ovShip').classList.contains('open'); out.info0 = document.getElementById('shInfo').textContent;
    out.rows0 = [...document.querySelectorAll('#shList .mrow b')].map(e => e.textContent);
    return out;
  });
  check('the shipping box is made from 10 planks and a copper bar at a workbench', sh.recipe === '[[8,10],[103,1]]' && sh.made === 1 && sh.left === 0, sh);
  check('using it opens the shipping screen listing what the market buys (not coal)', sh.mode === 'ship' && sh.open && /empty/.test(sh.info0) && sh.rows0.join() === 'Ship everything,Egg \u00d72,Potato \u00d73,Wool \u00d71', sh);
  // real clicks: put in all potatoes, 1 egg, take 1 potato back, then ship everything
  await p.locator('#shList .mrow').filter({ has: p.locator('b', { hasText: 'Potato' }) }).first().locator('button', { hasText: 'Put in all' }).click();
  await p.locator('#shList .mrow').filter({ has: p.locator('b', { hasText: 'Egg' }) }).first().locator('button', { hasText: 'Put in 1' }).click();
  const s1 = await ev(() => { const J = window.__jose; return { pool: [...J.ship].map(([id, n]) => id + ':' + n).join(), potBag: J.countItem(J.VEG0 + 1), eggBag: J.countItem(J.EGG), info: document.getElementById('shInfo').textContent, rows: [...document.querySelectorAll('#shList .mrow b')].map(e => e.textContent) }; });
  check('clicking Put in moves things from the bag to the box', s1.pool === '131:3,105:1' && s1.potBag === 0 && s1.eggBag === 1, s1);
  await p.locator('#shList .mrow').filter({ has: p.locator('b', { hasText: 'Potato' }) }).first().locator('button', { hasText: 'Take back 1' }).click();
  await p.locator('#shList .mrow').filter({ has: p.locator('b', { hasText: 'Ship everything' }) }).first().locator('button').first().click();
  const s2 = await ev(() => {
    const J = window.__jose, out = {}; out.pool = [...J.ship].map(([id, n]) => id + ':' + n).sort().join(); out.count = J.shipCount(); out.value = J.shipValue(); out.bagLeft = [J.countItem(J.VEG0 + 1), J.countItem(J.EGG), J.countItem(J.WOOL), J.countItem(J.COAL)];
    out.info = document.getElementById('shInfo').textContent; out.aim = (J.S.target = { x: 50, y: 23, z: 70, b: J.B.SHIPBOX, nx: 0, ny: 0, nz: 1, t: 2 }, J.aimText());
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape' })); out.closed = J.S.mode;
    // saving keeps the box's contents
    const snap = JSON.parse(JSON.stringify(J.snapshot())); out.v = snap.v; out.snapShip = snap.ship.length; J.ship.clear(); J.applySave(snap); out.restored = J.shipCount();
    // midnight pays
    const m0 = J.money; const msg = window.__night(); out.paid = J.money - m0; out.msg = msg; out.poolAfter = J.shipCount(); out.hud = document.getElementById('coinT').textContent === String(J.money);
    return out;
  });
  check('Take back 1 and Ship everything work; coal stays in the bag; the box holds 3 potatoes, 2 eggs and wool worth 440 (the market price 400 plus the 10% shipping bonus from stage 7)', s2.pool === '105:2,131:3,195:1' && s2.count === 6 && s2.value === 440 && s2.bagLeft.join() === '0,0,0,2' && /6 things/.test(s2.info) && /440 coins/.test(s2.info), s2);
  check('the shipping box has an aim label, closes with Esc, and its contents survive a save', /Shipping box: 6 waiting, 440 coins at midnight/.test(s2.aim) && s2.closed === 'play' && s2.v >= 6 && s2.snapShip === 3 && s2.restored === 6, s2);
  check('at midnight the box pays 440 coins, says so, and is empty; the coin counter follows', s2.paid === 440 && /The shipping box paid 440 coins for 6 things/.test(s2.msg) && s2.poolAfter === 0 && s2.hud, s2);

  // ---- 6. fertiliser: bought in the market, used on a young plant
  await ev(() => { const J = window.__jose; J.inv.fill(null); J.money = 1000; J.setSeason(0, 2); J.openMarket(); });
  await p.locator('#mkList .mrow').filter({ has: p.locator('b', { hasText: 'Fertiliser' }) }).first().locator('button', { hasText: /^Buy 1$/ }).click();
  await p.locator('#mkList .mrow').filter({ has: p.locator('b', { hasText: 'Fertiliser' }) }).first().locator('button', { hasText: 'Buy 10' }).click();
  const fe0 = await ev(() => { const J = window.__jose; return { n: J.countItem(J.FERT), money: J.money, price: J.FERT_PRICE, row: !!window.__row('#mkList', 'Fertiliser') }; });
  check('market sells fertiliser at 20 coins: Buy 1 and Buy 10 by clicking', fe0.n === 11 && fe0.money === 1000 - 20 - 200 && fe0.price === 20, fe0);
  const fe = await ev(() => {
    const J = window.__jose, B = J.B, out = {}; J.setMode('play'); J.animals.length = 0; J.S.rain = false; J.setSeason(0, 2);
    const plant = (x, z, wet, d) => { J.setBlock(x, 22, z, wet ? B.FARM_WET : B.FARM_DRY); J.setBlock(x, 23, z, B.CROP); J.crops.set(J.idx(x, 23, z), { t: 0, d: d || 0 }); return J.crops.get(J.idx(x, 23, z)); };
    const keepWet = () => { for (const [x, z] of [[50, 72], [52, 72], [54, 72]]) if (J.get(x, 23, z) === B.CROP) J.setBlock(x, 22, z, B.FARM_WET); };
    const A = plant(50, 72, true), Bc = plant(52, 72, true), C = plant(54, 72, false), ripe = plant(56, 72, true, 3);
    const slot = J.inv.findIndex(s => s && s.id === J.FERT); J.selectSlot(slot > 8 ? 0 : slot); const held = () => J.inv[J.S.sel];
    const use = (x, z, b, y) => { J.S.target = { x, y: y || 23, z, b: b || B.CROP, nx: 0, ny: 1, nz: 0, t: 2 }; J.placeBlock(); };
    const n0 = J.countItem(J.FERT);
    use(50, 72); out.usedOnA = A.f === 1; out.n1 = n0 - J.countItem(J.FERT); out.aim = (J.S.target = { x: 50, y: 23, z: 72, b: B.CROP, nx: 0, ny: 1, nz: 0, t: 2 }, J.aimText());
    use(50, 72); out.twice = n0 - J.countItem(J.FERT);                                       // already fertilised: nothing used
    use(56, 72); out.ripeUsed = n0 - J.countItem(J.FERT);                                    // already ripe: nothing used
    J.setBlock(58, 22, 72, B.FARM_WET); use(58, 72, B.FARM_WET, 22); out.soilUsed = n0 - J.countItem(J.FERT);                      // bare soil / not a plant: nothing used
    use(54, 72); out.usedOnC = C.f === 1;
    keepWet(); J.setBlock(54, 22, 72, B.FARM_DRY); window.__night(); out.night1 = [A.d, Bc.d, C.d, A.f ? 1 : 0, C.f ? 1 : 0];     // A fertilised and wet: 2 days; B plain: 1; C fertilised but dry: 0 and keeps it
    keepWet(); J.setBlock(54, 22, 72, B.FARM_WET); window.__night(); out.night2 = [A.d, Bc.d, C.d, C.f ? 1 : 0];                      // A is ripe (3: 2 + 2 is capped), B 2, C jumps 2
    out.ripeA = A.d >= J.CROPS[0].days;
    keepWet(); window.__night(); out.night3 = [Bc.d, C.d];
    return out;
  });
  check('fertiliser: used on a young plant (aim label shows it); refused on a fertilised one, a ripe one and bare soil', fe.usedOnA && fe.n1 === 1 && /fertilised/.test(fe.aim) && fe.twice === 1 && fe.ripeUsed === 1 && fe.soilUsed === 1 && fe.usedOnC, fe);
  check('a fertilised watered plant grows 2 days in one night (ripe on night 2, capped at 3); plain plants grow 1; a dry night keeps the fertiliser', fe.night1.join() === '2,1,0,0,1' && fe.night2.join() === '3,2,2,0' && fe.ripeA && fe.night3.join() === '3,3', fe);

  // ---- 7. a bigger bag
  await ev(() => { const J = window.__jose; J.inv.fill(null); J.money = 3000; J.openMarket(); });
  const bg0 = await ev(() => { const J = window.__jose; const r = window.__row('#mkList', 'Bigger bag'); return { len: J.inv.length, text: r && r.querySelector('small').textContent, btn: r && r.querySelector('button').textContent }; });
  check('the market offers a bigger bag: 27 slots now, 36 for 500', bg0.len === 27 && /27 now, 36 after/.test(bg0.text) && bg0.btn === 'Buy (500)', bg0);
  await p.locator('#mkList .mrow').filter({ has: p.locator('b', { hasText: 'Bigger bag' }) }).first().locator('button').click();
  const bg1 = await ev(() => {
    const J = window.__jose, out = {}; out.len = J.inv.length; out.money = J.money; out.nextText = window.__row('#mkList', 'Bigger bag').querySelector('small').textContent;
    J.setMode('play'); for (let i = 0; i < 35; i++) J.inv[i] = { id: J.COAL, n: 1 }; J.addItem(J.B.STONE, 1); out.stoneAt = J.inv.findIndex(s => s && s.id === J.B.STONE);
    J.setMode('bag'); const g = document.getElementById('bagGrid'); out.bagSlots = g.children.length; out.hot = [...g.children].filter(c => c.classList.contains('hot')).length; out.lastHot = g.lastChild.dataset.slot;
    J.setMode('play'); J.setBlock(53, 23, 66, J.B.CHEST); J.openChest(53, 23, 66); out.chestBag = document.getElementById('chBag').children.length; J.setMode('play');
    const snap = JSON.parse(JSON.stringify(J.snapshot())); J.inv.length = 27; J.applySave(snap); out.reloaded = J.inv.length; out.stoneKept = J.inv.findIndex(s => s && s.id === J.B.STONE);
    return out;
  });
  check('buying it costs 500, gives 36 slots; items go into the new slots; the bag and chest screens draw 36 with the hotbar still 9', bg1.len === 36 && bg1.money === 2500 && bg1.stoneAt === 35 && bg1.bagSlots === 36 && bg1.hot === 9 && bg1.lastHot === '8' && bg1.chestBag === 36 && /36 now, 45 after/.test(bg1.nextText), bg1);
  check('the bigger bag is saved and loaded with its contents', bg1.reloaded === 36 && bg1.stoneKept === 35, bg1);
  const bg2 = await ev(() => {
    const J = window.__jose, out = {}; J.openMarket(); window.__btn(window.__row('#mkList', 'Bigger bag'), 'Buy').click(); out.len = J.inv.length; out.money = J.money;
    out.row = window.__row('#mkList', 'Bigger bag'); out.note = [...document.querySelectorAll('#mkList p.small')].map(e => e.textContent).find(t => /as big as it gets/.test(t)); out.again = J.buyBag(); out.money2 = J.money;
    J.inv.length = 27; J.money = 100; out.poor = J.buyBag(); out.poorLen = J.inv.length; J.setMode('play'); return out;
  });
  check('a second bag costs 1500 for 45 slots, then there is nothing more to buy; no coins, no bag', bg2.len === 45 && bg2.money === 1000 && bg2.row === undefined && !!bg2.note && bg2.again === false && bg2.money2 === 1000 && bg2.poor === false && bg2.poorLen === 27, bg2);

  // ---- 8. tool upgrades paid in coins
  const tu = await ev(() => {
    const J = window.__jose, B = J.B, out = {}; J.inv.length = 27; J.inv.fill(null); J.giveStarterKit(); for (const id of [J.AXE, J.PICK, J.SHOVEL]) J.addItem(id, 1);
    const price = {}; for (const r of J.RECIPES.filter(r => r.up)) price[J.itemName(r.up) + ' ' + J.LEVEL_NAMES[J.upTo(r)]] = J.upgradeCoins(r);
    out.prices = price; out.count = J.RECIPES.filter(r => r.up).length;
    J.money = 5000; J.openMarket(); out.rows = [...document.querySelectorAll('#mkList .mrow b')].map(e => e.textContent).filter(t => /^(Copper|Silver|Gold) /.test(t));
    return out;
  });
  const want = { 'Hoe Copper': 400, 'Watering can Copper': 600, 'Axe Copper': 600, 'Pickaxe Copper': 600, 'Shovel Copper': 400, 'Hoe Silver': 1000, 'Watering can Silver': 1500, 'Axe Silver': 1500, 'Pickaxe Silver': 1500, 'Shovel Silver': 1000, 'Hoe Gold': 3600, 'Watering can Gold': 4800, 'Axe Gold': 4800, 'Pickaxe Gold': 4800, 'Shovel Gold': 3600 };
  check('all 15 coin prices are twice the bar value: copper 400/600, silver 1000/1500, gold 3600/4800', tu.count === 15 && JSON.stringify(tu.prices) === JSON.stringify(want), tu);
  check('the market lists the next upgrade for each tool carried (5 copper ones)', tu.rows.join() === 'Copper hoe,Copper watering can,Copper axe,Copper pickaxe,Copper shovel', tu.rows);
  await p.locator('#mkList .mrow').filter({ has: p.locator('b', { hasText: 'Copper hoe' }) }).first().locator('button', { hasText: 'Pay 400' }).click();
  await p.locator('#mkList .mrow').filter({ has: p.locator('b', { hasText: 'Copper watering can' }) }).first().locator('button', { hasText: 'Pay 600' }).click();
  const tu2 = await ev(() => {
    const J = window.__jose, out = {}; const hoe = J.inv.find(s => s && s.id === J.HOE), can = J.inv.find(s => s && s.id === J.CAN);
    out.lv = [hoe.lvl, can.lvl]; out.money = J.money; out.canW = can.w; out.canMax = J.canMax(can); out.next = [...document.querySelectorAll('#mkList .mrow b')].map(e => e.textContent).filter(t => /^(Silver) (hoe|watering)/.test(t));
    J.money = 300; const axe = J.inv.find(s => s && s.id === J.AXE); out.poor = J.buyToolUpgrade(J.RECIPES.find(r => r.up === J.AXE && J.upTo(r) === 1)); out.axeLv = axe.lvl | 0; out.poorMoney = J.money;
    J.money = 20000; for (let i = 0; i < 3; i++) for (const r of J.upgradeRecipes().filter(r => r.up === J.HOE)) J.buyToolUpgrade(r); out.hoeLv = hoe.lvl; out.hoeRows = J.upgradeRecipes().filter(r => r.up === J.HOE).length; out.goldR = J.LEVEL_R[hoe.lvl];
    J.setMode('play'); return out;
  });
  check('Pay buys a tool upgrade: hoe and can are copper, 1000 coins spent, the can is refilled to 40', tu2.lv.join() === '1,1' && tu2.money === 5000 - 1000 && tu2.canW === 40 && tu2.canMax === 40 && tu2.next.length === 2, tu2);
  check('not enough coins buys nothing; three upgrades take a hoe to gold (7 x 7) and then no row is left for it', tu2.poor === false && tu2.axeLv === 0 && tu2.poorMoney === 300 && tu2.hoeLv === 3 && tu2.hoeRows === 0 && tu2.goldR === 3, tu2);

  // ---- 9. saving: v6 round trip, and a v5 world gets a furnace once
  const sv = await ev(() => {
    const J = window.__jose, B = J.B, out = {}; J.inv.length = 27; J.inv.fill(null); J.animals.length = 0; J.ship.clear(); J.crops.clear(); J.setSeason(0, 3); J.money = 777;
    J.inv.length = 36; J.ship.set(J.EGG, 4); J.ship.set(J.WOOL, 1);
    J.setBlock(50, 22, 74, B.FARM_WET); J.setBlock(50, 23, 74, B.CROP); J.crops.set(J.idx(50, 23, 74), { t: 0, d: 1, f: 1 });
    const bb = J.newAnimal(3, 52.5, 23, 74.5); bb.baby = 2; bb.hx = 52.5; bb.hz = 74.5; J.animals.push(bb); const ad = J.newAnimal(2, 53.5, 23, 74.5); ad.fed = true; J.animals.push(ad);
    const snap = JSON.parse(JSON.stringify(J.snapshot())); out.v = snap.v; out.cropRow = snap.farm.crops.find(c => c[0] === J.idx(50, 23, 74)); out.animalRows = snap.animals.map(a => a.join()); out.ship = snap.ship;
    J.inv.length = 27; J.ship.clear(); J.crops.clear(); J.animals.length = 0; J.applySave(snap);
    out.bag = J.inv.length; out.shipBack = [J.ship.get(J.EGG), J.ship.get(J.WOOL)]; out.fert = J.crops.get(J.idx(50, 23, 74)) && J.crops.get(J.idx(50, 23, 74)).f; out.animals = J.animals.map(a => [a.k, a.baby | 0, a.fed ? 1 : 0].join(':')); out.intro = !!J.S.stage6Intro; out.furnaces = J.countItem(B.FURNACE);
    // a v5 save has no ship list, no baby numbers and crops with three numbers
    const old = JSON.parse(JSON.stringify(snap)); old.v = 5; delete old.ship; old.animals = old.animals.map(a => a.slice(0, 8)); old.farm.crops = old.farm.crops.map(c => c.slice(0, 3));
    J.inv.fill(null); J.applySave(old);
    out.oldFurnace = J.countItem(B.FURNACE); out.oldIntro = !!J.S.stage6Intro; out.oldShip = J.ship.size; out.oldBaby = J.animals.map(a => a.baby | 0).join(); out.oldCrop = J.crops.get(J.idx(50, 23, 74)).f; out.oldBag = J.inv.length;
    // a new world has no furnace, no intro and an empty box
    J.ship.set(J.EGG, 1); J.newWorld(); out.newFurnace = J.countItem(B.FURNACE); out.newIntro = !!J.S.stage6Intro; out.newShip = J.ship.size; out.newBag = J.inv.length;
    return out;
  });
  check('save keeps the shipping box, the bag size, a fertilised crop and a baby animal', sv.v >= 6 && sv.cropRow.join() === sv.cropRow[0] + ',0,1,1' && sv.ship.length === 2 && sv.bag === 36 && sv.shipBack.join() === '4,1' && sv.fert === 1 && sv.animals.join() === '3:2:0,2:0:1', sv);
  check('a world saved after stage 6 gets no free furnace or intro', sv.furnaces === 0 && sv.intro === false, sv);
  check('a v5 save loads: one furnace in the bag, a one-off intro, an empty box, grown animals, unfertilised crops', sv.oldFurnace === 1 && sv.oldIntro && sv.oldShip === 0 && sv.oldBaby === '0,0' && sv.oldCrop === 0 && sv.oldBag === 36, sv);
  check('a new world starts with no furnace, no intro, an empty box and 27 slots', sv.newFurnace === 0 && !sv.newIntro && sv.newShip === 0 && sv.newBag === 27, sv);

  // ---- 10. screenshots of the finished scene and the new screens, and frames keep rendering with all four animals and babies in view
  await ev(() => {
    const J = window.__jose, B = J.B; J.setMode('play'); J.animals.length = 0; J.inv.fill(null); J.giveStarterKit(); J.setSeason(0, 3); J.S.rain = false;
    for (let x = 44; x <= 62; x++) for (let z = 64; z <= 82; z++) { for (let y = 23; y <= 32; y++) J.setBlock(x, y, z, B.AIR); J.setBlock(x, 22, z, B.GRASS); J.setBlock(x, 21, z, B.DIRT); }
    J.setBlock(51, 23, 70, B.FURNACE); J.setBlock(53, 23, 70, B.SHIPBOX); J.setBlock(55, 23, 70, B.MARKET); J.setBlock(49, 23, 70, B.WORKBENCH);
    [[0, 49.8], [1, 51.4], [2, 53.2], [3, 54.9]].forEach(([k, x], i) => { const a = J.newAnimal(k, x, 23, 73.4); a.yaw = 3.4 + i * .2; a.t = 999; J.animals.push(a); });
    [[2, 52.4], [3, 55.9], [1, 50.4], [0, 48.4]].forEach(([k, x], i) => { const a = J.newAnimal(k, x, 23, 72.2); a.baby = 2; a.yaw = 3 + i * .2; a.t = 999; J.animals.push(a); });
    J.opts.third = false; J.S.time = 780; J.P.x = 52.5; J.P.y = 23; J.P.z = 65.5; J.P.yaw = 0; J.P.bodyYaw = 0; J.P.pitch = -.12;
  });
  await shoot('stage6-farm.png');
  await shoot('stage6-closeup.png', () => { const J = window.__jose; J.P.z = 68.8; J.P.pitch = -.16; J.P.x = 53.2; });
  await shoot('stage6-furnace-screen.png', () => { const J = window.__jose; J.inv.fill(null); J.addItem(J.B.COPPER_ORE, 4); J.addItem(J.B.SILVER_ORE, 2); J.addItem(J.COAL, 6); J.openCraft(false, true); });
  await shoot('stage6-ship-screen.png', () => { const J = window.__jose; J.setMode('play'); J.inv.fill(null); J.ship.clear(); J.addItem(J.VEG0 + 1, 12); J.addItem(J.EGG, 5); J.addItem(J.WOOL, 3); J.addItem(J.TRUFFLE, 2); J.ship.set(J.MILK, 2); J.openShip(); });
  await shoot('stage6-market-shop.png', () => { const J = window.__jose; J.setMode('play'); J.money = 1800; J.inv.length = 27; J.inv.fill(null); J.giveStarterKit(); J.openMarket(); [...document.querySelectorAll('#mkList h3')].find(h => h.textContent === 'Farm shop').scrollIntoView(); });
  await ev(() => { const J = window.__jose; J.setMode('play'); J.step(60); });

  console.log('\nerrors:', errs.length ? errs : 'none'); check('no page errors', errs.length === 0);
  console.log(`\n${pass} passed, ${fail} failed`);
  await b.close(); process.exit(fail ? 1 : 0);
})().catch(e => { console.error('TEST CRASH', e); process.exit(2); });
