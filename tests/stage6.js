// Stage 6 test: furnace, sheep and pigs, babies and breeding, shipping box, fertiliser, bigger bag, new prices, save v6 and the upgrade from v5.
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

  // a flat test field west of the farm, then play mode
  await ev(() => {
    const J = window.__jose, B = J.B;
    for (let x = 44; x <= 62; x++) for (let z = 64; z <= 82; z++) { for (let y = 23; y <= 32; y++) J.setBlock(x, y, z, B.AIR); J.setBlock(x, 22, z, B.GRASS); J.setBlock(x, 21, z, B.DIRT); }
    J.S.started = true; J.setMode('play'); J.S.time = 600; J.P.x = 52.5; J.P.y = 23; J.P.z = 66.5; J.P.yaw = 0; J.P.pitch = 0; J.step(5);
  });

  // ---- 1. pictures
  const art = await ev(() => {
    const J = window.__jose, ctx = J.atlas.getContext('2d'), seen = new Map(), clash = [], names = ['furnaceTop', 'furnaceSide', 'shipTop', 'shipSide', 'wool', 'truffle', 'fert', 'woolSide', 'woolTop', 'sheepFace', 'sheepHead', 'sheepLeg', 'pigSide', 'pigTop', 'pigFace', 'pigSnout', 'pigLeg', 'pigEar'];
    for (const [k, [c, r]] of Object.entries(J.T)) { const key = c + ',' + r; if (seen.has(key)) clash.push([k, seen.get(key)]); seen.set(key, k); }
    const opaque = n => { const [c, r] = J.T[n], d = ctx.getImageData(c * 16, r * 16, 16, 16).data; let o = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) o++; return o; };
    const o = {}; names.forEach(n => o[n] = opaque(n));
    return { o, clash, rows: [...new Set(names.map(n => J.T[n][1]))], items: ['wool', 'truffle', 'fert'].map(n => o[n]), solid: names.filter(n => !['wool', 'truffle', 'fert'].includes(n)).map(n => o[n]) };
  });
  check('new pictures are painted: blocks and animal skins fill their square, items have a shape', art.solid.every(n => n === 256) && art.items.every(n => n > 25 && n < 256) && !art.clash.length, art);
  check('stage 6 tiles live in atlas rows 18 and 19', art.rows.join() === '18,19', art.rows);

  // ---- 2. furnace
  const fu = await ev(() => {
    const J = window.__jose, B = J.B, out = {}, R = J.RECIPES;
    const rf = R.find(r => r.out && r.out[0] === B.FURNACE), rb = R.find(r => r.out && r.out[0] === J.BAR), rs = R.find(r => r.out && r.out[0] === J.SBAR), rg = R.find(r => r.out && r.out[0] === J.GBAR);
    out.furnaceRecipe = rf && rf.cost.map(c => c.join(':')).join() + ' bench=' + rf.bench; out.bars = [rb.bench, rs.bench, rg.bench]; out.benchBars = R.filter(r => r.bench === 'furnace').length;
    J.S.bench = true; J.S.furnace = false; J.addItem(B.COPPER_ORE, 4); J.addItem(J.COAL, 6);
    out.whyNoFurnace = J.whyNot(rb);
    J.setBlock(52, 23, 69, B.FURNACE); J.step(1);
    out.light = [J.lightAt(52, 23, 68), J.lightAt(52, 24, 69), J.lightAt(52, 23, 82)];           // a furnace glows like a torch (13 blocks away it is dark)
    J.P.x = 52.5; J.P.z = 66.5; out.near = J.nearFurnace(); J.P.x = 60.5; J.P.z = 80.5; out.far = J.nearFurnace(); J.P.x = 52.5; J.P.z = 66.5;
    J.openCraft(false); out.sFurnace = J.S.furnace; out.whyNowOk = J.whyNot(rb);
    const c0 = J.countItem(J.BAR); J.craft(rb); out.barMade = J.countItem(J.BAR) - c0;
    J.setMode('play'); J.setBlock(52, 23, 69, B.AIR); out.lightGone = J.lightAt(52, 23, 68);
    out.tool = J.BD[B.FURNACE].tool; return out;
  });
  check('furnace recipe: 8 stone + 2 coal at a workbench; the three bar recipes need a furnace', /^3:8,101:2 bench=true$/.test(fu.furnaceRecipe) && fu.bars.join() === 'furnace,furnace,furnace' && fu.benchBars === 3, fu);
  check('without a furnace the workbench says so; within a few steps of one, a bar can be made', /furnace/.test(fu.whyNoFurnace) && fu.near === true && fu.far === false && fu.sFurnace === true && fu.whyNowOk === '' && fu.barMade === 1, fu);
  check('a furnace gives light like a torch, and takes it away when removed; dug with a pickaxe', fu.light[0] >= 10 && fu.light[1] >= 10 && fu.light[2] === 0 && fu.lightGone === 0 && fu.tool === 'pick', fu);
  // use the furnace block, then click the copper bar recipe for real
  await ev(() => { const J = window.__jose, B = J.B; J.S.bench = false; J.setBlock(52, 23, 69, B.FURNACE); J.addItem(B.COPPER_ORE, 2); J.S.target = { x: 52, y: 23, z: 69, nx: 0, ny: 0, nz: -1, b: B.FURNACE, t: 2 }; J.inv.fill(null); J.addItem(B.COPPER_ORE, 2); J.addItem(J.COAL, 1); J.selectSlot(8); J.placeBlock(); });
  const fs = await ev(() => ({ mode: window.__jose.S.mode, title: document.getElementById('craftTitle').textContent, furnace: window.__jose.S.furnace, bench: window.__jose.S.bench }));
  check('Use on a furnace opens the crafting screen titled Furnace', fs.mode === 'craft' && fs.title === 'Furnace' && fs.furnace && !fs.bench, fs);
  await p.locator('#recList .rec').filter({ has: p.locator('b', { hasText: /^Copper bar$/ }) }).first().click();
  const fc = await ev(() => ({ bars: window.__jose.countItem(window.__jose.BAR), ore: window.__jose.countItem(window.__jose.B.COPPER_ORE), coal: window.__jose.countItem(window.__jose.COAL), note: [...document.querySelectorAll('#recList .rec')].find(r => /Workbench|workbench/.test(r.textContent)) ? 'has workbench note' : '' }));
  check('clicking Copper bar at the furnace melts 2 ore + 1 coal into a bar', fc.bars === 1 && fc.ore === 0 && fc.coal === 0, fc);
  await ev(() => { const J = window.__jose; J.setMode('play'); J.setBlock(52, 23, 69, J.B.AIR); });

  // ---- 3. sheep and pigs
  const an = await ev(() => {
    const J = window.__jose, B = J.B, out = {}; J.animals.length = 0; J.inv.fill(null); J.money = 5000; J.S.furnace = false;
    out.kinds = J.ANI.map(a => a.key + ':' + a.price + ':' + a.prod); out.sell = [J.SELL[J.WOOL], J.SELL[J.TRUFFLE]]; out.max = 16;
    out.buySheep = J.buyAnimal(2); out.buyPig = J.buyAnimal(3); out.items = [J.countItem(J.SHEEP_ITEM), J.countItem(J.PIG_ITEM)]; out.money = J.money;
    out.animalOf = [J.animalOf(115), J.animalOf(116), J.animalOf(196), J.animalOf(197), J.animalOf(5)];
    for (const [k, x] of [[2, 54], [3, 58]]) { const i = J.inv.findIndex(s => s && s.id === J.ANI[k].item); J.selectSlot(i); J.placeAnimal(J.inv[i], { x: x, y: 22, z: 70, nx: 0, ny: 1, nz: 0, b: B.GRASS, t: 3 }); }
    out.placed = J.animals.map(a => a.k); out.left = [J.countItem(J.SHEEP_ITEM), J.countItem(J.PIG_ITEM)];
    J.animals.forEach(a => { a.st = 0; a.t = 1e9; });
    J.addItem(J.HAY, 4); const hay = () => { const i = J.inv.findIndex(s => s && s.id === J.HAY); J.selectSlot(i); return J.inv[i]; };
    for (const a of J.animals) J.animalUse(a, hay());
    out.fed = J.animals.map(a => a.fed); out.hayLeft = J.countItem(J.HAY);
    J.animalsNewDay(); out.ready = J.animals.map(a => a.ready);
    for (const a of J.animals) J.animalUse(a, null);
    out.products = [J.countItem(J.WOOL), J.countItem(J.TRUFFLE)];
    out.sellAll = J.sellEverything(); return out;
  });
  check('four animals now: chicken, cow, sheep (650, wool) and pig (900, truffle); the farm holds 16', an.kinds.join() === 'chicken:300:105,cow:1000:106,sheep:650:118,pig:900:119' && an.sell.join() === '85,120' && an.max === 16, an);
  check('buy a sheep and a pig, set them down, feed them, collect wool and a truffle next morning', an.buySheep && an.buyPig && an.items.join() === '1,1' && an.money === 5000 - 650 - 900 && an.placed.join() === '2,3' && an.left.join() === '0,0' && an.fed.join() === 'true,true' && an.ready.join() === 'true,true' && an.products.join() === '1,1' && an.sellAll === 205, an);
  check('animal items map to their kind', an.animalOf.join() === '0,1,2,3,-1', an.animalOf);

  // ---- 4. babies
  const ba = await ev(() => {
    const J = window.__jose, out = {}, rnd = Math.random; J.animals.length = 0; J.inv.fill(null);
    const mk = (k, x, z, fed) => { const a = J.newAnimal(k, x, 23, z); a.fed = fed; a.st = 0; a.t = 1e9; J.animals.push(a); return a; };
    // two fed chickens close together: a baby (the dice are loaded: 0 is below the 40% chance)
    const c1 = mk(0, 50.5, 70.5, true), c2 = mk(0, 52.5, 70.5, true);
    Math.random = () => 0; const ready = J.animalsNewDay(); Math.random = rnd;
    out.count = J.animals.length; const baby = J.animals[2]; out.baby = baby && [baby.k, baby.baby, baby.fed, baby.ready]; out.parentsReady = [c1.ready, c2.ready, ready]; out.news = J.animalNews();
    out.newsAgain = J.animalNews();
    // the same dice, but far apart, or one hungry, or different kinds: no baby
    J.animals.length = 0; mk(0, 48.5, 70.5, true); mk(0, 48.5 + 8, 70.5, true); Math.random = () => 0; J.animalsNewDay(); Math.random = rnd; out.far = J.animals.length;
    J.animals.length = 0; mk(0, 50.5, 70.5, true); mk(0, 51.5, 70.5, false); Math.random = () => 0; J.animalsNewDay(); Math.random = rnd; out.hungry = J.animals.length;
    J.animals.length = 0; mk(0, 50.5, 70.5, true); mk(1, 51.5, 70.5, true); Math.random = () => 0; J.animalsNewDay(); Math.random = rnd; out.mixed = J.animals.length;
    // the dice say no (0.99 is above 40%)
    J.animals.length = 0; mk(2, 50.5, 70.5, true); mk(2, 51.5, 70.5, true); Math.random = () => .99; J.animalsNewDay(); Math.random = rnd; out.noLuck = J.animals.length;
    // a baby: cannot be fed, cannot be carried, gives nothing, grows up after 3 midnights, then behaves like an adult
    J.animals.length = 0; const m1 = mk(3, 50.5, 70.5, true), m2 = mk(3, 51.5, 70.5, true); Math.random = () => 0; J.animalsNewDay(); Math.random = rnd; J.animalNews();
    const pig = J.animals[2]; J.addItem(J.HAY, 3); const hi = J.inv.findIndex(s => s && s.id === J.HAY); J.selectSlot(hi);
    J.animalUse(pig, J.inv[hi]); out.babyFed = pig.fed; out.hay = J.countItem(J.HAY);
    J.liftAnimal(pig); out.babyLifted = !J.animals.includes(pig); out.pigItems = J.countItem(J.PIG_ITEM);
    m1.fed = true; J.animalsNewDay(); out.days1 = pig.baby; J.animalsNewDay(); out.days2 = pig.baby; const g0 = J.animals.length; J.animalsNewDay(); out.grown = [pig.baby, J.animalNews(), g0];
    pig.fed = false; J.animalUse(pig, J.inv[hi]); out.adultFeeds = pig.fed; J.animalsNewDay(); out.adultReady = pig.ready;
    // the farm holds at most 16 animals
    J.animals.length = 0; for (let i = 0; i < 15; i++) mk(0, 46.5 + (i % 5), 74.5 + (i / 5 | 0), true); Math.random = () => 0; J.animalsNewDay(); Math.random = rnd; out.cap = J.animals.length;
    J.animals.length = 0; return out;
  });
  check('two fed chickens close together have a baby (dice loaded): it starts at 3 days, not fed, nothing to collect', ba.count === 3 && ba.baby.join() === '0,3,false,false' && ba.parentsReady.join() === 'true,true,2' && /baby animal was born/.test(ba.news) && ba.newsAgain === '', ba);
  check('no baby when the pair is far apart, one is hungry, they are different kinds, or the dice say no', ba.far === 2 && ba.hungry === 2 && ba.mixed === 2 && ba.noLuck === 2, ba);
  check('a baby cannot be fed or carried; it grows up after 3 midnights, then it can be fed and gives its product', ba.babyFed === false && ba.hay === 3 && ba.babyLifted === false && ba.pigItems === 0 && ba.days1 === 2 && ba.days2 === 1 && ba.grown[0] === 0 && /grew up/.test(ba.grown[1]) && ba.adultFeeds === true && ba.adultReady === true, ba);
  check('the farm never holds more than 16 animals', ba.cap === 16, ba.cap);

  // ---- 5. what Jose sees when he points at a baby, and the screenshots
  const aim = await ev(() => {
    const J = window.__jose, B = J.B, out = {}; J.animals.length = 0; J.opts.third = false;
    const a = J.newAnimal(1, 52.5, 23, 70.5, 2); a.st = 0; a.t = 1e9; J.animals.push(a);
    J.P.x = 52.5; J.P.y = 23; J.P.z = 67.5; J.P.yaw = 0; J.P.pitch = 0; J.step(2);
    const A = J.ANI[1], ty = a.y + A.h * .5 * .6; J.P.pitch = Math.atan2(ty - J.S.eye[1], 3); J.step(2);
    out.aim = J.aimText(); out.pick = J.pickAnimal(5) === a; J.animals.length = 0; J.opts.third = true; return out;
  });
  check('pointing at a baby cow says it is a baby and when it grows up', aim.pick && /^Baby cow: grows up in 2 days$/.test(aim.aim), aim);
  await ev(() => {
    const J = window.__jose, B = J.B; J.S.time = 1190; J.animals.length = 0;
    J.setBlock(49, 23, 71, B.FURNACE); J.setBlock(51, 23, 71, B.SHIPBOX);
    const mk = (k, x, z, baby, ready) => { const a = J.newAnimal(k, x, 23, z, baby); a.st = 0; a.t = 1e9; a.yaw = 2.6; a.ready = !!ready; J.animals.push(a); return a; };
    mk(2, 55.5, 70.5, 0, true); mk(3, 57.5, 70.5, 0, true); mk(3, 56.6, 69.4, 3); mk(2, 54.6, 69.2, 3); mk(0, 53.8, 68.4, 3);
    J.opts.third = true; J.P.x = 53.5; J.P.y = 23; J.P.z = 65.2; J.P.yaw = 0; J.P.pitch = -.12; J.P.bodyYaw = 0; J.input.keys.clear(); J.step(6);
  });
  await p.screenshot({ path: path.join(OUT, 'stage6-farm-dusk.png') });
  await ev(() => { const J = window.__jose; J.S.time = 700; J.animals.length = 0; J.P.x = 55.5; J.P.z = 66.5; J.P.pitch = -.2;
    const mk = (k, x, z, baby, yaw) => { const a = J.newAnimal(k, x, 23, z, baby); a.st = 0; a.t = 1e9; a.yaw = yaw; J.animals.push(a); };
    mk(2, 54.3, 69.3, 0, 2.7); mk(3, 56.6, 69.3, 0, 3.6); mk(2, 53.7, 68, 3, 3.4); mk(3, 57.3, 68, 3, 2.9); J.step(5); });
  await p.screenshot({ path: path.join(OUT, 'stage6-sheep-pigs-day.png') });
  await ev(() => { const J = window.__jose; J.animals.length = 0; J.setBlock(49, 23, 71, J.B.AIR); J.setBlock(51, 23, 71, J.B.AIR); J.S.time = 600; J.step(2); });

  // ---- 6. shipping box
  await ev(() => { const J = window.__jose, B = J.B; J.inv.fill(null); J.money = 100; J.addItem(J.HOE, 1); J.addItem(J.VEG0, 3, null); J.addItem(J.EGG, 2); J.addItem(J.WOOL, 1); J.addItem(J.COAL, 4);
    J.setBlock(54, 23, 68, B.SHIPBOX); J.S.target = { x: 54, y: 23, z: 68, nx: 0, ny: 0, nz: -1, b: B.SHIPBOX, t: 2 }; J.selectSlot(0); J.placeBlock(); });
  const sb0 = await ev(() => { const J = window.__jose; return { mode: J.S.mode, title: document.getElementById('chTitle').textContent, info: document.getElementById('chInfo').textContent, recipe: !!J.RECIPES.find(r => r.out && r.out[0] === J.B.SHIPBOX), slot: J.chests.has(J.idx(54, 23, 68)) }; });
  check('Use on a shipping box opens the chest screen titled Shipping box; the recipe exists', sb0.mode === 'chest' && sb0.title === 'Shipping box' && /sold at midnight/.test(sb0.info) && sb0.recipe && sb0.slot, sb0);
  const slotOf = async id => ev(i => window.__jose.inv.findIndex(s => s && s.id === i), id);
  const tap = async k => p.locator('#ovChest button[data-k="' + k + '"]').click();
  await tap('b' + await slotOf(await ev(() => window.__jose.VEG0))); await tap('c0');                         // turnips go in
  await tap('b' + await slotOf(await ev(() => window.__jose.EGG))); await tap('c1');                         // eggs go in
  await tap('b' + await slotOf(await ev(() => window.__jose.HOE))); await tap('c2');                         // a hoe is refused
  await tap('b' + await slotOf(await ev(() => window.__jose.COAL))); await tap('c3');                        // coal is refused: the market does not buy it
  const sb1 = await ev(() => { const J = window.__jose, c = J.chests.get(J.idx(54, 23, 68)); return { box: c.map(s => s && s.id + 'x' + s.n).filter(Boolean), toast: document.getElementById('toast').textContent, info: document.getElementById('chInfo').textContent, hoeKept: J.countItem(J.HOE), coal: J.countItem(J.COAL) }; });
  check('the box takes turnips and eggs but refuses a hoe and coal', sb1.box.join() === '130x3,105x2' && /only takes things the market buys/.test(sb1.toast) && sb1.hoeKept === 1 && sb1.coal === 4, sb1);
  check('the chest screen tells how much is waiting (3 x 45 + 2 x 40 = 215)', /215 coins/.test(sb1.info), sb1.info);
  // swap trick: tapping a box slot and then a bag slot that holds coal must not smuggle coal into the box
  await tap('c0'); await tap('b' + await slotOf(await ev(() => window.__jose.COAL)));
  const sb2 = await ev(() => { const J = window.__jose, c = J.chests.get(J.idx(54, 23, 68)); return { box: c.map(s => s && s.id + 'x' + s.n).filter(Boolean), coalInBox: c.some(s => s && s.id === J.COAL) }; });
  check('swapping a box slot with a bag slot cannot put unsellable things in the box', !sb2.coalInBox && sb2.box.join() === '130x3,105x2', sb2);
  await ev(() => { const J = window.__jose; J.setMode('play'); });
  const pay = await ev(() => { const J = window.__jose, out = {}, rnd = Math.random; Math.random = () => .9; J.money = 100; J.S.time = (J.S.lastDay + 1) * 1440 + 5; out.msg = J.checkNewDay(true); Math.random = rnd;
    out.money = J.money; out.left = J.chests.get(J.idx(54, 23, 68)).filter(Boolean).length; return out; });
  check('at midnight the market pays for what is in the box (215 coins) and empties it', pay.money === 315 && pay.left === 0 && /shipping box paid 215 coins for 5 things/.test(pay.msg), pay);
  const sb3 = await ev(() => { const J = window.__jose, B = J.B, out = {}; const c = J.chests.get(J.idx(54, 23, 68)); c[0] = { id: J.VEG0, n: 4 }; c[5] = { id: J.WOOL, n: 2 };
    const snap = JSON.parse(JSON.stringify(J.snapshot())); J.chests.clear(); J.applySave(snap); const c2 = J.chests.get(J.idx(54, 23, 68)); out.restored = c2 && c2.map(s => s && s.id + 'x' + s.n).filter(Boolean);
    out.shipPending = J.shipWaiting === undefined; J.ents.length = 0; J.breakBlock(54, 23, 68); out.spilled = J.ents.map(e => e.id + 'x' + e.n).sort(); out.chestGone = !J.chests.has(J.idx(54, 23, 68)); return out; });
  check('a box keeps its contents in a save, and spills them when dug up', sb3.restored.join() === '130x4,118x2' && sb3.spilled.join() === '118x2,130x4' && sb3.chestGone, sb3);

  // ---- 7. fertiliser
  const fe = await ev(() => {
    const J = window.__jose, B = J.B, out = {}, rnd = Math.random; J.setMode('play'); J.inv.fill(null); J.money = 1000;
    const soil = (x, z, t, d) => { J.setBlock(x, 22, z, B.FARM_WET); J.setBlock(x, 23, z, B.CROP); J.crops.set(J.idx(x, 23, z), { t, d: d || 0 }); };
    const night = () => { Math.random = () => .9; J.newDay(); Math.random = rnd; for (const x of [47, 48]) J.setBlock(x, 22, 76, B.FARM_WET); };
    soil(47, 76, 0, 0); soil(48, 76, 0, 0);                                                           // two turnips, one will be fertilised
    J.buyFert(3); out.bought = [J.countItem(J.FERT), J.money];
    const i = J.inv.findIndex(s => s && s.id === J.FERT); J.selectSlot(i); const slot = J.inv[i];
    J.S.target = { x: 47, y: 23, z: 76, nx: 0, ny: 0, nz: 1, b: B.CROP, t: 2 }; J.placeBlock();                // use it on the plant
    out.f = J.crops.get(J.idx(47, 23, 76)).f; out.left = J.countItem(J.FERT); out.aim = (J.S.target = { x: 47, y: 23, z: 76, b: B.CROP, t: 2 }, J.aimText());
    J.S.target = { x: 47, y: 23, z: 76, nx: 0, ny: 0, nz: 1, b: B.CROP, t: 2 }; J.placeBlock(); out.twice = J.countItem(J.FERT);                                     // already fertilised
    J.S.target = { x: 48, y: 22, z: 76, nx: 0, ny: 1, nz: 0, b: B.FARM_WET, t: 2 };                                                                           // aiming at the soil under the other plant works too
    night(); out.d1 = [J.crops.get(J.idx(47, 23, 76)).d, J.crops.get(J.idx(48, 23, 76)).d];
    J.S.target = { x: 47, y: 23, z: 76, nx: 0, ny: 0, nz: 1, b: B.CROP, t: 2 }; J.placeBlock(); out.tooLate = J.countItem(J.FERT);                                // 2 of 3 days: it ripens tomorrow anyway
    night(); out.d2 = [J.crops.get(J.idx(47, 23, 76)).d, J.crops.get(J.idx(48, 23, 76)).d];
    night(); out.d3 = [J.crops.get(J.idx(47, 23, 76)).d, J.crops.get(J.idx(48, 23, 76)).d];
    // a regrowing plant loses the fertiliser when it is harvested
    soil(49, 76, 2, 0); J.crops.get(J.idx(49, 23, 76)).d = 3; J.crops.get(J.idx(49, 23, 76)).f = 1; J.breakBlock(49, 23, 76); const c = J.crops.get(J.idx(49, 23, 76)); out.regrow = c && [c.d, !!c.f];
    // fertiliser on something that is not a plant
    J.S.target = { x: 50, y: 22, z: 76, nx: 0, ny: 1, nz: 0, b: B.GRASS, t: 2 }; const before = J.countItem(J.FERT); J.placeBlock(); out.notPlant = J.countItem(J.FERT) === before;
    // made from hay at a workbench
    J.S.bench = true; J.addItem(J.HAY, 6); const r = J.RECIPES.find(r => r.out && r.out[0] === J.FERT); const f0 = J.countItem(J.FERT); J.craft(r); out.crafted = J.countItem(J.FERT) - f0; out.hayAfter = J.countItem(J.HAY);
    // saved with the plant
    soil(51, 76, 1, 1); J.crops.get(J.idx(51, 23, 76)).f = 1; const snap = JSON.parse(JSON.stringify(J.snapshot())); J.crops.clear(); J.applySave(snap); out.saved = (J.crops.get(J.idx(51, 23, 76)) || {}).f === 1 && !J.crops.get(J.idx(48, 23, 76)).f;
    return out;
  });
  check('buy fertiliser at 30 coins, use it on a plant (or the soil under it): marked, one used, aim label says so', fe.bought.join() === '3,910' && fe.f === 1 && fe.left === 2 && /fertilised/.test(fe.aim) && fe.twice === 2, fe);
  check('a fertilised turnip is ripe after 2 nights, a plain one needs 3; late fertiliser is refused', fe.d1.join() === '2,1' && fe.tooLate === 2 && fe.d2.join() === '3,2' && fe.d3.join() === '3,3', fe);
  check('a harvested regrowing plant is no longer fertilised; fertiliser is not used on grass; 6 hay make 2 fertiliser; the mark is saved', fe.regrow && fe.regrow[0] === 1 && fe.regrow[1] === false && fe.notPlant && fe.crafted === 2 && fe.hayAfter === 0 && fe.saved, fe);

  // ---- 8. bigger bag
  const bg = await ev(() => {
    const J = window.__jose, B = J.B, out = {}; J.inv.fill(null); J.money = 2000; out.start = [J.inv.length, J.bagSize(), J.S.bagUp];
    for (let i = 0; i < 27; i++) J.inv[i] = { id: J.HAY, n: 99 }; out.fullLeft = J.addItem(J.COAL, 3);
    J.buyBag(); out.one = [J.inv.length, J.money, J.S.bagUp]; out.fits = [J.addItem(J.COAL, 3), J.inv[27] && J.inv[27].n];
    J.buyBag(); out.two = [J.inv.length, J.money, J.S.bagUp]; const m = J.money; out.third = [J.buyBag(), J.money === m];
    J.inv[40] = { id: J.COAL, n: 7 }; J.setMode('bag'); out.grid = document.getElementById('bagGrid').children.length; out.hot = document.querySelectorAll('#bagGrid .slot.hot').length; J.setMode('play');
    J.chests.set(J.idx(54, 23, 68), new Array(27).fill(null)); J.setBlock(54, 23, 68, B.CHEST); J.openChest(54, 23, 68); out.chBag = document.getElementById('chBag').children.length; J.setMode('play'); J.setBlock(54, 23, 68, B.AIR);
    const snap = JSON.parse(JSON.stringify(J.snapshot())); out.snap = [snap.v, snap.bagUp]; J.inv.length = 27; J.S.bagUp = 0; J.applySave(snap); out.restored = [J.inv.length, J.S.bagUp, J.inv[40] && J.inv[40].n];
    return out;
  });
  check('the bag starts at 27 slots and a full bag leaves the rest on the floor', bg.start.join() === '27,27,0' && bg.fullLeft === 3, bg);
  check('a bigger bag costs 400 then 1200, adds 9 slots each time (27, 36, 45) and then stops', bg.one.join() === '36,1600,1' && bg.fits[0] === 0 && bg.fits[1] === 3 && bg.two.join() === '45,400,2' && bg.third.join() === 'false,true', bg);
  check('the bag screen and the chest screen draw all 45 slots; the hotbar row stays last', bg.grid === 45 && bg.hot === 9 && bg.chBag === 45, bg);
  check('the bigger bag and what is in its last slots survive a save (v6)', bg.snap.join() === '6,2' && bg.restored.join() === '45,2,7', bg);
  // the market shop rows, with real clicks
  await ev(() => { const J = window.__jose; J.inv.fill(null); J.S.bagUp = 0; J.inv.length = 27; J.money = 1500; J.openMarket(); });
  const rowBtn = async (title, idx) => { const rows = p.locator('#mkList .mrow').filter({ has: p.locator('b', { hasText: title }) }); await rows.first().locator('button').nth(idx).click(); };
  await rowBtn(/^Fertiliser$/, 1); await rowBtn(/^Bigger bag$/, 0);
  const mk = await ev(() => { const J = window.__jose; return { fert: J.countItem(J.FERT), money: J.money, bag: J.inv.length, rows: [...document.querySelectorAll('#mkList .mrow b')].map(b => b.textContent).filter(t => /Fertiliser|Bigger bag|^Sheep$|^Pig$/.test(t)), text: document.getElementById('mkList').textContent.includes('Babies:') }; });
  check('the market has a Shop section: Buy 10 fertiliser (300) and a bigger bag (400) by clicking; sheep and pigs are for sale', mk.fert === 10 && mk.money === 1500 - 300 - 400 && mk.bag === 36 && mk.rows.length >= 4 && mk.text, mk);
  await p.screenshot({ path: path.join(OUT, 'stage6-market.png') });
  await ev(() => { const J = window.__jose; J.setMode('bag'); });
  await p.screenshot({ path: path.join(OUT, 'stage6-bag.png') });
  await ev(() => { const J = window.__jose; J.setMode('play'); J.S.bagUp = 0; J.inv.length = 27; });

  // ---- 9. prices
  const pr = await ev(() => {
    const J = window.__jose, out = { bad: [], old: [] };
    J.CROPS.forEach((cr, ci) => { const seed = Math.round(cr.seedPrice / 10); if (!(cr.sell > seed)) out.bad.push(cr.key + ' sells below its seed'); if (!(cr.sell < cr.sell2d)) out.old.push(cr.key); if (cr.sell > 120) out.bad.push(cr.key + ' too high'); if (J.SELL[J.vegOf(ci)] !== cr.sell) out.bad.push(cr.key + ' SELL mismatch'); });
    out.table = J.CROPS.map(c => c.key + ':' + c.sell).join(' '); out.coins = J.TOOL_COINS; out.wine = [J.SELL[J.WINE0 + 8], J.SELL[J.JAM0 + 8]];
    J.S.bench = true; J.S.furnace = true; J.inv.fill(null); J.addItem(J.HOE, 1); J.addItem(J.BAR, 5); J.money = 99; const r = J.RECIPES.find(r => r.up === J.HOE && !r.to);
    out.poor = J.whyNot(r); J.money = 100; out.rich = J.whyNot(r); const c = J.craft(r); out.paid = J.money; out.lvl = J.toolAt(J.HOE, 1) && 1;
    return out;
  });
  check('every crop pays more than its seed costs, less than before, never more than 120', !pr.bad.length && !pr.old.length, pr);
  check('tool upgrades: copper 100, silver 250, gold 600 coins on top of the bars; 99 coins is not enough for a copper hoe', pr.coins.join() === '0,100,250,600' && /Not enough coins/.test(pr.poor) && pr.rich === '' && pr.paid === 0 && pr.lvl === 1, pr);

  // ---- 10. saves: v6 round trip with babies, and a v5 world still loads
  const sv = await ev(() => {
    const J = window.__jose, B = J.B, out = {}; J.animals.length = 0; J.inv.fill(null); J.S.bagUp = 0; J.inv.length = 27;
    const mk = (k, x, baby) => { const a = J.newAnimal(k, x, 23, 74.5, baby); a.st = 0; a.t = 1e9; J.animals.push(a); return a; }; mk(2, 50.5, 0).fed = true; mk(3, 52.5, 2); const rd = mk(2, 54.5, 3); rd.ready = true;
    const snap = JSON.parse(JSON.stringify(J.snapshot())); out.v = snap.v; out.animals = snap.animals.map(a => a[8]);
    J.animals.length = 0; J.applySave(snap); out.back = J.animals.map(a => [a.k, a.baby, a.fed, a.ready]);
    // a world saved by stage 5 (no bagUp, short animal and crop arrays, v 5)
    const old = JSON.parse(JSON.stringify(snap)); old.v = 5; delete old.bagUp; old.animals = old.animals.map(a => a.slice(0, 8)); J.applySave(old);
    out.old = [J.S.bagUp, J.inv.length, J.S.stage6Intro === true, J.animals.length, J.animals.every(a => !(a.baby > 0)), J.animals[0].fed];
    // a world from the very first stages
    const older = JSON.parse(JSON.stringify(snap)); older.v = 3; delete older.bagUp; delete older.money; delete older.animals; J.applySave(older); out.older = [J.S.bagUp, J.inv.length, J.S.stage6Intro === true, J.S.shopIntro === true];
    J.S.stage6Intro = false; J.S.shopIntro = false; return out;
  });
  check('save v6 keeps babies (days left), fed and ready flags; a baby never has a product waiting', sv.v === 6 && sv.animals.join() === '0,2,3' && JSON.stringify(sv.back) === JSON.stringify([[2, 0, true, false], [3, 2, false, false], [2, 3, false, false]]), sv);
  check('a v5 save loads with the old bag, no babies, and a one-off intro; v3 saves still load too', sv.old.join() === '0,27,true,3,true,true' && sv.older.join() === '0,27,true,true', sv);

  // ---- 11. a day of new-world play: nothing throws while animals, boxes and furnaces stand in view
  await ev(() => { const J = window.__jose, B = J.B; J.setMode('play'); J.animals.length = 0; J.setBlock(52, 23, 72, B.FURNACE); J.setBlock(54, 23, 72, B.SHIPBOX);
    for (let k = 0; k < 4; k++) { const a = J.newAnimal(k, 50.5 + k, 23, 74.5, k % 2 ? 3 : 0); J.animals.push(a); } J.S.time = 1100; J.step(240); });
  const live = await ev(() => ({ n: window.__jose.animals.length, y: window.__jose.animals.map(a => Math.round(a.y)) }));
  check('animals of all four kinds wander for 8 seconds without trouble', live.n === 4 && live.y.every(y => y >= 22 && y <= 25), live);

  console.log('\nerrors:', errs.length ? errs : 'none'); check('no page errors', errs.length === 0);
  console.log(`\n${pass} passed, ${fail} failed`);
  await b.close(); process.exit(fail ? 1 : 0);
})().catch(e => { console.error('TEST CRASH', e); process.exit(2); });
