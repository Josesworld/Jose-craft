// Stage 5 test: seasons, 15 crops, ice, artisan machines (keg, jar, press), save v5 and the upgrade from v4.
// Run with: node tests/stage5.js   (opens index.html in headless Chrome; prints PASS or FAIL for each check)
// Needs Playwright (PLAYWRIGHT=/path/to/playwright if it is not in /opt/npm-tools) and Chrome at /usr/bin/google-chrome. Screenshots go to $SHOTS (default: the temp folder).
const { chromium } = require(process.env.PLAYWRIGHT || '/opt/npm-tools/node_modules/playwright');
const path = require('path'), fs = require('fs'), OUT = process.env.SHOTS || require('os').tmpdir();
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
    J.S.started = true; J.setMode('play'); J.S.time = 600; J.P.x = 56.5; J.P.y = 23; J.P.z = 68.5; J.step(5);
  });

  // ---- 1. the pictures: 15 crops with 4 growth tiles each, no two tiles on the same atlas square
  const art = await ev(() => {
    const J = window.__jose, out = {}, ctx = J.atlas.getContext('2d'), seen = new Map(); let clash = [], out32 = [];
    for (const [k, [c, r]] of Object.entries(J.T)) { const key = c + ',' + r; if (seen.has(key)) clash.push([k, seen.get(key)]); seen.set(key, k); if (c >= 32 || r >= 32) out32.push(k); }
    const sig = n => { const [c, r] = J.T[n], d = ctx.getImageData(c * 16, r * 16, 16, 16).data; let s = 0, op = 0; for (let i = 0; i < d.length; i += 4) { if (d[i + 3]) op++; s = (s * 31 + d[i] * 3 + d[i + 1] * 5 + d[i + 2] * 7 + d[i + 3]) | 0; } return [s, op]; };
    out.crops = J.CROPS.length; out.badCrops = [];
    J.CROPS.forEach((cr, ci) => { const sigs = [0, 1, 2, 3].map(s => sig(J.cropTileName(ci, s))); if (new Set(sigs.map(x => x[0])).size < 4 || sigs.some(x => x[1] < 3)) out.badCrops.push(cr.key);
      for (const n of ['seed_' + cr.key, 'veg_' + cr.key, 'wine_' + cr.key, 'jam_' + cr.key]) if (sig(n)[1] < 20) out.badCrops.push(n); });
    out.badTiles = ['kegTop', 'kegSide', 'jarTop', 'jarSide', 'pressTop', 'pressSide', 'cheese', 'ice'].filter(n => sig(n)[1] < 200 && n !== 'cheese');
    out.clash = clash; out.out32 = out32; out.atlas = J.atlas.width;
    out.perSeason = [0, 1, 2, 3].map(s => J.CROPS.filter(c => c.si === s).length);
    out.days = [...new Set(J.CROPS.map(c => c.days))];
    return out;
  });
  check('15 crops, each with 4 different growth pictures, seed, crop, wine and jam pictures', art.crops === 15 && !art.badCrops.length, art);
  check('machine and ice pictures painted; no two pictures share an atlas square', !art.badTiles.length && !art.clash.length && !art.out32.length && art.atlas === 512, art);
  check('5 crops in each of spring, summer, fall; none in winter; every crop ripens in 3 days', art.perSeason.join() === '5,5,5,0' && art.days.join() === '3', art.perSeason);

  // ---- 2. the calendar
  const cal = await ev(() => {
    const J = window.__jose, out = {}; J.setSeason(0, 1);
    const at = n => { const c = J.calOf(J.S.cal0 + n); return c.s + ':' + c.d + ':' + c.y + ':' + c.left; };
    out.dates = [0, 9, 10, 19, 20, 29, 30, 39, 40, 80].map(at);
    out.len = J.SEASON_LEN; out.text = J.seasonDate(J.S.lastDay); out.clock = J.clockText(); out.sub = J.clockSub();
    J.setSeason(2, 4); out.fall4 = J.seasonDate(J.S.lastDay) + ' / ' + J.clockSub(); J.setSeason(3, 10); out.last = J.clockSub(); J.setSeason(0, 1);
    return out;
  });
  check('calendar: 10-day seasons, a 40-day year, dates count right', cal.dates.join() === '0:1:1:9,0:10:1:0,1:1:1:9,1:10:1:0,2:1:1:9,2:10:1:0,3:1:1:9,3:10:1:0,0:1:2:9,0:1:3:9' && cal.len === 10, cal);
  check('top-left box shows the season and day, and years and days left', /^Spring 1, \d+:\d\d (am|pm)$/.test(cal.clock) && cal.sub === 'Year 1 \u00b7 9 days left in Spring' && cal.fall4 === 'Fall 4 / Year 1 \u00b7 6 days left in Fall' && cal.last === 'Year 1 \u00b7 last day of Winter', cal);

  // ---- 3. planting: right season, in time; ripening takes 3 watered days; harvest and regrow
  const grow = await ev(() => {
    const J = window.__jose, B = J.B, out = {}; J.setSeason(0, 1); J.S.rain = false;
    const plot = (x, z) => { J.setBlock(x, 22, z, B.FARM_WET); J.setBlock(x, 23, z, B.AIR); };
    const plant = (ci, x, z) => { plot(x, z); J.inv.fill(null); J.addItem(J.seedOf(ci), 1); J.selectSlot(0); J.S.target = { x, y: 22, z, b: B.FARM_WET, nx: 0, ny: 1, nz: 0, t: 2 }; J.placeBlock(); return J.get(x, 23, z) === B.CROP; };
    out.turnip = plant(0, 50, 70); out.tomatoSpring = plant(4, 51, 70); out.tomatoWhy = J.plantWhy(4); out.strawberry = plant(12, 52, 70);
    J.setSeason(0, 7); out.day7 = J.plantWhy(0); J.setSeason(0, 8); out.day8 = J.plantWhy(0); J.setSeason(0, 3);
    const day = () => { for (const [x, z] of [[50, 70], [52, 70]]) if (J.get(x, 23, z) === B.CROP) J.setBlock(x, 22, z, B.FARM_WET); J.S.time += 1440; J.checkNewDay(); };
    const c0 = J.crops.get(J.idx(50, 23, 70)); out.d0 = c0.d;
    day(); out.d1 = c0.d; day(); out.d2 = c0.d; out.readyEarly = c0.d >= 3; day(); out.d3 = c0.d; out.ready = c0.d >= J.CROPS[0].days;
    out.strawD = J.crops.get(J.idx(52, 23, 70)).d;
    // harvest the strawberry: it grows again after 1 more day
    J.inv.fill(null); J.breakBlock(52, 23, 70); out.berry = J.countItem(J.vegOf(12)); const sc = J.crops.get(J.idx(52, 23, 70)); out.berryAgain = !!sc; out.berryD = sc && sc.d;
    J.setBlock(52, 22, 70, B.FARM_WET); J.S.time += 1440; J.checkNewDay(); out.berryRipe = sc && sc.d >= 3;
    return out;
  });
  check('planting: spring seeds in spring, not tomato; late in the season is refused', grow.turnip && !grow.tomatoSpring && /summer crop/i.test(grow.tomatoWhy) && grow.strawberry && grow.day7 === null && /too late/i.test(grow.day8), grow);
  check('a crop ripens after 3 watered days (not 2) and a strawberry regrows in 1 day', grow.d0 === 0 && grow.d1 === 1 && grow.d2 === 2 && !grow.readyEarly && grow.d3 === 3 && grow.ready && grow.strawD === 3 && grow.berry === 1 && grow.berryAgain && grow.berryD === 2 && grow.berryRipe, grow);

  // ---- 4. only this season's crops grow; the old season's crops die at season change
  const die = await ev(() => {
    const J = window.__jose, B = J.B, out = {}; J.setSeason(0, 10); J.S.rain = false;
    const put = (ci, x, z) => { J.setBlock(x, 22, z, B.FARM_WET); J.setBlock(x, 23, z, B.CROP); J.crops.set(J.idx(x, 23, z), { t: ci, d: 1 }); };
    put(0, 50, 72); put(8, 52, 72); put(4, 54, 72);                   // a turnip (spring), a pineapple (summer) and a tomato (summer)
    J.setSeason(0, 5); J.setBlock(50, 22, 72, B.FARM_WET); J.setBlock(52, 22, 72, B.FARM_WET); J.setBlock(54, 22, 72, B.FARM_WET);
    J.S.time += 1440; J.checkNewDay(); out.grewSpring = J.crops.get(J.idx(50, 23, 72)).d; out.wrongSeasonD = J.crops.get(J.idx(52, 23, 72)).d;
    out.aim = (() => { J.S.target = { x: 52, y: 23, z: 72, b: B.CROP, nx: 0, ny: 1, nz: 0, t: 2 }; return J.aimText(); })();
    // the last day of spring: the warning at dawn, then midnight
    J.setSeason(0, 9); J.S.time = (J.S.lastDay + 1) * 1440 + 5; out.warn = J.checkNewDay(true);
    const before = J.crops.size; J.S.time = (J.S.lastDay + 1) * 1440 + 5; const msg = J.checkNewDay(true);
    out.cal = J.seasonDate(J.S.lastDay); out.msg = msg; out.before = before; out.after = J.crops.size; out.turnipBlock = J.get(50, 23, 72); out.pineappleBlock = J.get(52, 23, 72); out.tomatoBlock = J.get(54, 23, 72);
    return out;
  });
  check('only the current season grows: spring turnip grew, summer pineapple did not', die.grewSpring === 2 && die.wrongSeasonD === 1 && /wrong season/i.test(die.aim), die);
  check('on the last day of spring there is a warning', /Last day of Spring/.test(die.warn), die);
  check('when spring ends the spring crop dies, the summer ones live, and the news says so', die.cal === 'Summer 1' && /Summer has begun/.test(die.msg) && /died/.test(die.msg) && die.turnipBlock === 0 && die.before === 5 && die.after === 2 && die.pineappleBlock === 21 && die.tomatoBlock === 21, die);

  // ---- 5. market: seeds only in their own season, grass seeds too
  const mk = await ev(() => {
    const J = window.__jose, out = {}; J.setSeason(1, 2); J.money = 1000; J.inv.fill(null);
    out.tomato = J.buySeed(4, 1); out.tomatoN = J.countItem(J.seedOf(4)); const m = J.money; out.turnip = J.buySeed(0, 1); out.turnipN = J.countItem(J.seedOf(0)); out.mSame = J.money === m;
    out.pineapple = J.buySeed(8, 1); out.pineN = J.countItem(J.seedOf(8)); out.pineCost = 1000 - J.money - 20 > -1 ? 1000 - J.money : 0;
    J.setMode('market'); const rows = [...document.querySelectorAll('#mkList .mrow')].filter(r => r.querySelector('b').textContent.endsWith('seeds'));
    out.first5 = rows.slice(0, 5).map(r => r.querySelector('b').textContent); out.firstButtons = rows.slice(0, 5).map(r => r.querySelectorAll('button').length); out.restButtons = rows.slice(5).map(r => r.querySelectorAll('button').length);
    out.rows = rows.length; J.setMode('play');
    const seen = new Set(); for (let i = 0; i < 4000; i++) { const g = J.grassDrop(); if (g >= J.SEED0 && g < J.SEED0 + 8 || g >= 140 && g < 147) seen.add(J.CROPS[J.cropOfSeed(g)].si); }
    out.grassSeasons = [...seen]; J.setSeason(3, 3); let w = 0; for (let i = 0; i < 4000; i++) { const g = J.grassDrop(); if (J.cropOfSeed(g) >= 0) w++; } out.winterSeeds = w;
    J.setMode('market'); out.winterNote = document.getElementById('mkList').textContent.includes('No seeds in winter'); J.setMode('play'); J.buySeed(0, 1); out.winterBuy = J.countItem(J.seedOf(0));
    J.setSeason(0, 1); return out;
  });
  check('summer: tomato and pineapple seeds can be bought, turnip seeds cannot (no coins taken)', mk.tomato && mk.tomatoN === 1 && !mk.turnip && mk.turnipN === 0 && mk.mSame && mk.pineapple && mk.pineN === 1, mk);
  check('market lists the 5 in-season seeds first (with buttons); the others have none; 15 rows', mk.rows === 15 && mk.firstButtons.every(n => n === 2) && mk.restButtons.every(n => n === 0) && mk.first5.includes('Pineapple seeds') && mk.first5.includes('Tomato seeds'), mk);
  check('long grass only gives seeds of the current season, and none in winter; the market explains winter', mk.grassSeasons.length === 1 && mk.grassSeasons[0] === 1 && mk.winterSeeds === 0 && mk.winterNote && mk.winterBuy === 0, mk);

  // ---- 6. winter and ice
  const ice = await ev(() => {
    const J = window.__jose, B = J.B, out = {}, w = J.world(); J.setSeason(0, 1);
    const count = id => { let n = 0; for (let i = 0; i < w.length; i++) if (w[i] === id) n++; return n; };
    const topWater = () => { let n = 0; for (let i = 0; i < w.length - 1; i++) if (w[i] === B.WATER && i % 64 > 18 && w[i + 1] !== B.WATER && w[i + 1] !== B.ICE) n++; return n; };
    out.water0 = count(B.WATER); out.top0 = topWater(); out.ice0 = count(B.ICE);
    J.P.x = 74.5; J.P.z = 67.5; J.P.y = 21.2;                          // Jose is in the pond when it freezes
    J.setSeason(3, 1); out.ice1 = count(B.ICE); out.top1 = topWater(); out.water1 = count(B.WATER); out.lifted = J.P.y; out.stuck = J.hits(J.P.x, J.P.y, J.P.z);
    const ci = J.xyzOf(w.indexOf(B.ICE)); out.iceAt = ci;
    J.S.eye = [ci[0] + .5, ci[1] + 2.5, ci[2] + .5]; J.S.dir = [0, -1, 0]; out.canFill = J.waterInSight(null);
    J.inv.fill(null); J.breakBlock(ci[0], ci[1], ci[2]); out.hole = J.get(ci[0], ci[1], ci[2]) === B.WATER; out.noDrop = J.inv.every(s => !s);
    J.S.rain = true; out.snowWaters = J.rainWaters(); out.clock = J.clockText(); out.mudWet = (() => { const [x, y, z] = [ci[0] + 1, ci[1], ci[2]]; return true; })();
    J.S.rain = false; J.setSeason(0, 1); out.ice2 = count(B.ICE); out.water2 = count(B.WATER); J.S.rain = true; out.springRainWaters = J.rainWaters(); out.springClock = J.clockText(); J.S.rain = false;
    return out;
  });
  check('winter freezes the pond (top water becomes ice, deeper water stays), spring thaws it back', ice.ice0 === 0 && ice.top0 > 20 && ice.ice1 === ice.top0 && ice.top1 === 0 && ice.ice2 === 0 && ice.water2 === ice.water0, ice);
  check('Jose in the pond is lifted on top of the new ice; the can still fills at the ice; a block dug leaves a hole', ice.lifted >= 22.9 && !ice.stuck && ice.canFill && ice.hole && ice.noDrop, ice);
  check('winter weather is snow (no watering); spring weather is rain', !ice.snowWaters && /, snow$/.test(ice.clock) && ice.springRainWaters && /, rain$/.test(ice.springClock), ice);

  // ---- 7. winter kills crops, nothing can be planted, machines still work
  const win = await ev(() => {
    const J = window.__jose, B = J.B, out = {}; J.setSeason(2, 10); J.S.rain = false;
    J.setBlock(50, 22, 74, B.FARM_WET); J.setBlock(50, 23, 74, B.CROP); J.crops.set(J.idx(50, 23, 74), { t: 7, d: 3 });             // a ripe carrot on the last day of fall
    J.S.time = (J.S.lastDay + 1) * 1440 + 5; const msg = J.checkNewDay(true);
    out.date = J.seasonDate(J.S.lastDay); out.msg = msg; out.gone = J.get(50, 23, 74) === B.AIR && !J.crops.has(J.idx(50, 23, 74)); out.iced = (() => { const w = J.world(); let n = 0; for (let i = 0; i < w.length; i++) if (w[i] === B.ICE) n++; return n; })();
    out.why = J.plantWhy(0); out.growth = J.CROPS.filter((c, ci) => J.plantWhy(ci) === null).length;
    J.setSeason(3, 10); out.last = J.clockSub(); J.S.time = (J.S.lastDay + 1) * 1440 + 5; const m2 = J.checkNewDay(true);
    out.spring = J.seasonDate(J.S.lastDay); out.thaw = /Spring has begun/.test(m2) && /seeds:/.test(m2); out.year = J.calNow().y;
    return out;
  });
  check('fall ends: winter begins, the ripe carrot dies, the pond freezes, the news says winter is quiet', win.date === 'Winter 1' && /Winter has begun/.test(win.msg) && /quiet/.test(win.msg) && win.gone && win.iced > 20 && /winter/i.test(win.why) && win.growth === 0, win);
  check('winter ends: spring of year 2 begins and the seeds are named', win.spring === 'Spring 1' && win.year === 2 && win.thaw, win);

  // ---- 8. artisan machines
  const mc = await ev(() => {
    const J = window.__jose, B = J.B, out = {}; J.setSeason(0, 1); J.inv.fill(null); J.S.rain = false;
    const veg = ci => J.vegOf(ci);
    const place = (b, x) => { J.setBlock(x, 23, 76, b); return J.idx(x, 23, 76); };
    const keg = place(B.KEG, 48), jar = place(B.JAR, 50), press = place(B.PRESS, 52);
    out.sell = { wine: J.SELL[J.WINE0 + 4], jam: J.SELL[J.JAM0 + 4], cheese: J.SELL[J.CHEESE], tomato: J.SELL[veg(4)], pineapple: [J.SELL[J.WINE0 + 8], J.SELL[J.JAM0 + 8]] };
    J.addItem(veg(4), 9); J.addItem(J.MILK, 3); J.addItem(veg(0), 2);
    out.cap = J.loadMachine(keg, veg(4), 9); out.tomatoLeft = J.countItem(veg(4)); out.kegMilk = J.loadMachine(keg, J.MILK, 1); out.pressTomato = J.loadMachine(press, veg(4), 1);
    out.otherBusy = J.loadMachine(keg, veg(0), 1); out.full = J.loadMachine(keg, veg(4), 1);
    out.jarLoad = J.loadMachine(jar, veg(4), 3); out.pressLoad = J.loadMachine(press, J.MILK, 3);
    out.aimBusy = (() => { J.S.target = { x: 48, y: 23, z: 76, b: B.KEG, nx: 0, ny: 1, nz: 0, t: 2 }; return J.aimText(); })();
    out.ready0 = [keg, jar, press].map(i => J.machReady(J.machines.get(i)));
    const day = () => { J.S.time += 1440; return J.checkNewDay(true); };
    const m1 = day(); out.ready1 = [keg, jar, press].map(i => J.machReady(J.machines.get(i))); out.msg1 = m1;           // jar and press (1 day) ready, keg (2 days) not
    out.collectKegEarly = J.collectMachine(keg); const jamGot = J.collectMachine(jar); out.jam = J.countItem(J.JAM0 + 4); const cheeseGot = J.collectMachine(press); out.cheese = J.countItem(J.CHEESE);
    const m2 = day(); out.ready2 = J.machReady(J.machines.get(keg)); out.msg2 = m2; out.wine = (J.collectMachine(keg), J.countItem(J.WINE0 + 4));
    out.empty = J.machines.size === 0 || [...J.machines.values()].every(m => m.n === 0);
    out.aimEmpty = J.aimText();
    // the products sell for 3x, 2x and 2.5x
    J.takeItem(veg(0), 2); const m0 = J.money; J.sellEverything(); out.earned = J.money - m0; out.left = J.countItem(J.WINE0 + 4) + J.countItem(J.JAM0 + 4) + J.countItem(J.CHEESE);
    return out;
  });
  check('machine prices: wine 3x, preserves 2x, cheese 2.5x of the crop (milk 130 -> 325)', mc.sell.wine === 120 && mc.sell.jam === 80 && mc.sell.cheese === 325 && mc.sell.tomato === 40 && mc.sell.pineapple.join() === '360,240', mc.sell);
  check('loading: 6 at a time, right things only, one kind at a time', mc.cap === 6 && mc.tomatoLeft === 3 && /wine|crops/.test(mc.kegMilk) && /milk|cheese/.test(mc.pressTomato) && /busy/.test(mc.otherBusy) && /full/.test(mc.full) && mc.jarLoad === 3 && mc.pressLoad === 3, mc);
  check('keg takes 2 days, jar and press 1 day; collecting gives the right things', mc.ready0.every(x => !x) && mc.ready1.join() === 'false,true,true' && mc.collectKegEarly === 0 && mc.jam === 3 && mc.cheese === 3 && mc.ready2 && mc.wine === 6 && /machine/.test(mc.msg1) && /machine/.test(mc.msg2) && /making/.test(mc.aimBusy), mc);
  check('selling the products pays 6x120 + 3x80 + 3x325 = 1935 and the bag is clear', mc.earned === 1935 && mc.left === 0 && /use it to turn/.test(mc.aimEmpty), mc);

  // ---- 9. machines are craftable, work in winter, spill when broken, the screen works
  const m3 = await ev(() => {
    const J = window.__jose, B = J.B, out = {}; J.inv.fill(null); J.S.bench = true;
    for (const b of [B.KEG, B.JAR, B.PRESS]) { const r = J.RECIPES.find(r => r.out && r.out[0] === b); out['rec' + b] = !!r && !J.whyNot(r) === false; }
    J.addItem(B.PLANKS, 30); J.addItem(B.STONE, 30); J.addItem(J.BAR, 10);
    out.made = [B.KEG, B.JAR, B.PRESS].map(b => { const r = J.RECIPES.find(r => r.out && r.out[0] === b); return J.craft(r) && J.countItem(b); });
    out.planksLeft = J.countItem(B.PLANKS); out.barsLeft = J.countItem(J.BAR);
    J.setSeason(3, 2); J.setBlock(48, 23, 78, B.KEG); const keg = J.idx(48, 23, 78); J.addItem(J.vegOf(1), 4); out.loadWinter = J.loadMachine(keg, J.vegOf(1), 4);
    J.S.time += 1440 * 2; J.checkNewDay(true); out.readyWinter = J.machReady(J.machines.get(keg));
    // the screen
    J.P.x = 48.5; J.P.z = 80.5; J.P.y = 23; J.S.target = { x: 48, y: 23, z: 78, b: B.KEG, nx: 0, ny: 0, nz: 1, t: 2 }; J.inv.fill(null); J.selectSlot(8); J.placeBlock();
    out.mode = J.S.mode; out.open = document.getElementById('ovMachine').classList.contains('open'); out.title = document.getElementById('mcTitle').textContent;
    out.collectBtn = [...document.querySelectorAll('#mcList button')].map(b => b.textContent);
    [...document.querySelectorAll('#mcList button')].find(b => b.textContent === 'Collect').click(); out.gotWine = J.countItem(J.WINE0 + 1); out.screenStill = J.S.mode;
    J.addItem(J.vegOf(2), 2); J.renderMachine(); const loadBtn = [...document.querySelectorAll('#mcList button')].find(b => b.textContent === 'Load 1'); loadBtn && loadBtn.click(); out.loadedByClick = J.machines.get(keg).n;
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape' })); out.closed = J.S.mode;
    // breaking a working machine gives back the crop; breaking a finished one gives the product
    J.inv.fill(null); J.breakBlock(48, 23, 78); out.backCrop = J.countItem(J.vegOf(2)); out.kegItem = J.countItem(B.KEG); out.machGone = J.machines.size;
    J.setBlock(48, 23, 78, B.JAR); J.addItem(J.vegOf(0), 1); J.loadMachine(J.idx(48, 23, 78), J.vegOf(0), 1); J.S.time += 1440; J.checkNewDay(true); J.inv.fill(null); J.breakBlock(48, 23, 78); out.backJam = J.countItem(J.JAM0);
    J.setSeason(0, 1); return out;
  });
  check('keg, jar and press are made at the workbench from planks, stone and copper bars', m3.made.join() === '1,1,1' && m3.planksLeft === 30 - 8 - 6 && m3.barsLeft === 10 - 3 - 2 - 3, m3);
  check('machines keep working in winter', m3.loadWinter === 4 && m3.readyWinter, m3);
  check('the machine screen opens, collects and loads by clicking, closes with Esc', m3.mode === 'machine' && m3.open && m3.title === 'Keg' && m3.collectBtn.includes('Collect') && m3.gotWine === 4 && m3.screenStill === 'machine' && m3.loadedByClick === 1 && m3.closed === 'play', m3);
  check('digging a machine returns the crop (still working) or the product (ready)', m3.backCrop === 1 && m3.kegItem === 1 && m3.machGone === 0 && m3.backJam === 1, m3);
  await p.screenshot({ path: path.join(OUT, 'stage5-machine-done.png') });

  // ---- 10. look of the seasons, and screenshots
  const look = await ev(() => {
    const J = window.__jose, ctx = J.atlas.getContext('2d'), out = {};
    const sig = n => { const [c, r] = J.T[n], d = ctx.getImageData(c * 16, r * 16, 16, 16).data; let s = 0; for (let i = 0; i < d.length; i++) s = (s * 31 + d[i]) | 0; return s; };
    J.setSeason(0, 1); const sp = ['grassTop', 'leaves', 'tallgrass'].map(sig); J.setSeason(1, 1); const su = ['grassTop', 'leaves', 'tallgrass'].map(sig); J.setSeason(2, 1); const fa = ['grassTop', 'leaves', 'tallgrass'].map(sig); J.setSeason(3, 1); const wi = ['grassTop', 'leaves', 'tallgrass'].map(sig); J.setSeason(0, 1); const sp2 = ['grassTop', 'leaves', 'tallgrass'].map(sig);
    out.allDiffer = [0, 1, 2].every(k => new Set([sp[k], su[k], fa[k], wi[k]]).size === 4); out.backToSpring = sp.join() === sp2.join();
    return out;
  });
  check('grass, leaves and long grass change colour with the season, and spring comes back exactly', look.allDiffer && look.backToSpring, look);
  const shoot = async (name, fn) => { await ev(fn); await ev(() => window.__jose.step(40)); await p.screenshot({ path: path.join(OUT, name) }); };
  await shoot('stage5-spring.png', () => { const J = window.__jose; J.setSeason(0, 3); J.S.time = Math.floor(J.S.time / 1440) * 1440 + 660; J.P.x = 56.5; J.P.z = 66.5; J.P.yaw = Math.PI; J.P.pitch = -.35; J.S.rain = false; });
  await shoot('stage5-fall.png', () => { const J = window.__jose; J.setSeason(2, 5); });
  await shoot('stage5-winter-pond.png', () => { const J = window.__jose; J.setSeason(3, 4); J.P.x = 70.5; J.P.z = 62.5; J.P.y = 23.1; J.P.yaw = Math.PI * 1.15; J.P.pitch = -.3; J.S.rain = true; });
  await ev(() => { const J = window.__jose; J.S.rain = false; J.setSeason(0, 1); });

  // ---- 11. saving: v5 round trip, and a v4 world upgrades to Spring 1
  const sv = await ev(() => {
    const J = window.__jose, B = J.B, out = {}; J.inv.fill(null); J.setSeason(2, 6); J.S.rain = false;
    J.setBlock(48, 23, 80, B.JAR); const i = J.idx(48, 23, 80); J.addItem(J.vegOf(7), 3); J.loadMachine(i, J.vegOf(7), 3);
    J.setBlock(50, 22, 80, B.FARM_WET); J.setBlock(50, 23, 80, B.CROP); J.crops.set(J.idx(50, 23, 80), { t: 9, d: 2 });
    const snap = JSON.parse(JSON.stringify(J.snapshot())); out.v = snap.v; out.cal0 = snap.cal0 === J.S.cal0; out.mach = snap.mach;
    J.machines.clear(); J.crops.clear(); J.S.cal0 = 0; J.applySave(snap);
    const m = J.machines.get(i); out.restored = !!m && m.n === 3 && m.in === J.vegOf(7) && m.out === J.JAM0 + 7; out.date = J.seasonDate(J.S.lastDay); out.crop = (J.crops.get(J.idx(50, 23, 80)) || {}).d; out.intro = !!J.S.seasonIntro;
    // an old v4 save: no calendar, and a fall crop in the ground
    const old = JSON.parse(JSON.stringify(snap)); old.v = 4; delete old.cal0; delete old.mach; J.applySave(old);
    out.oldDate = J.seasonDate(J.S.lastDay); out.oldIntro = !!J.S.seasonIntro; out.oldMach = J.machines.size; out.oldCropKept = J.crops.has(J.idx(50, 23, 80)); out.oldGrass = J.cal0 === undefined;
    // a world saved in winter loads with the pond frozen
    J.setSeason(3, 2); const ws = JSON.parse(JSON.stringify(J.snapshot())); J.setSeason(0, 1); const w = J.world(); let ni = 0; for (let k = 0; k < w.length; k++) if (w[k] === B.ICE) ni++; out.iceBefore = ni;
    J.applySave(ws); ni = 0; const w2 = J.world(); for (let k = 0; k < w2.length; k++) if (w2[k] === B.ICE) ni++; out.iceAfter = ni; out.winterDate = J.seasonDate(J.S.lastDay);
    J.setSeason(0, 1); return out;
  });
  check('save v6 (the stage 5 data inside it) keeps the calendar, machines and crops', sv.v === 6 && sv.cal0 && sv.mach.length === 1 && sv.restored && sv.date === 'Fall 6' && sv.crop === 2 && !sv.intro, sv);
  check('a v4 save loads as Spring 1, with the intro hint, no machines, and keeps its crops', sv.oldDate === 'Spring 1' && sv.oldIntro && sv.oldMach === 0 && sv.oldCropKept, sv);
  check('a world saved in winter loads with the pond frozen', sv.iceBefore === 0 && sv.iceAfter > 20 && sv.winterDate === 'Winter 2', sv);

  // ---- 12. a new world starts in Spring 1 with a normal pond
  const nw = await ev(() => { const J = window.__jose; J.setSeason(3, 5); J.newWorld(); const w = J.world(); let ice = 0; for (let k = 0; k < w.length; k++) if (w[k] === J.B.ICE) ice++; return { date: J.seasonDate(J.S.lastDay), cal0: J.S.cal0, ice, seeds: J.inv.filter(Boolean).map(s => s.id) }; });
  check('a new world starts at Spring 1 and the starter seeds are spring crops', nw.date === 'Spring 1' && nw.cal0 === 0 && nw.ice === 0 && nw.seeds.includes(120) && nw.seeds.includes(121), nw);

  // frames keep rendering with machines, snow and ice in view
  await ev(() => { const J = window.__jose, B = J.B; J.setBlock(60, 23, 66, B.KEG); J.setSeason(3, 2); J.S.rain = true; J.step(60); J.S.rain = false; J.setSeason(0, 1); });

  console.log('\nerrors:', errs.length ? errs : 'none'); check('no page errors', errs.length === 0);
  console.log(`\n${pass} passed, ${fail} failed`);
  await b.close(); process.exit(fail ? 1 : 0);
})().catch(e => { console.error('TEST CRASH', e); process.exit(2); });
