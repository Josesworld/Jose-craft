// Test-options test (after stage 7): the pause menu has a "Test options" group: unlimited items and cash (on/off), Next day, Next season and Go home (see 05h_testmode.js).
// Run with: node tests/testmode.js   (opens index.html in headless Chrome; prints PASS or FAIL for each check)
// Needs Playwright (PLAYWRIGHT=/path/to/playwright if it is not in /opt/npm-tools) and Chrome at /usr/bin/google-chrome.
const { chromium } = require(process.env.PLAYWRIGHT || '/opt/npm-tools/node_modules/playwright');
const path = require('path');
const FILE = process.env.GAME || 'file://' + path.resolve(__dirname, '../index.html');
let pass = 0, fail = 0;
const check = (name, ok, extra) => { if (ok) pass++; else fail++; console.log((ok ? 'PASS ' : 'FAIL ') + name + (extra !== undefined ? '  ' + JSON.stringify(extra) : '')); };
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 960, height: 540 } });
  const errs = []; p.on('pageerror', e => errs.push('PAGEERROR ' + e.message)); p.on('console', m => { if (m.type() === 'error' && !/google|net::ERR|Failed to load resource/i.test(m.text())) errs.push('CONSOLE ' + m.text()); });
  await p.goto(FILE);
  await p.waitForFunction(() => window.__jose, null, { timeout: 30000 });
  const ev = async (fn, arg) => { await p.evaluate(() => { const J = window.__jose; if (J.S.mode === 'menu' && J.S.started) J.setMode('play'); }); return p.evaluate(fn, arg); };   // the page drops to the menu when the headless browser has no focus
  const menu = () => p.evaluate(() => window.__jose.setMode('menu'));

  await ev(() => {
    const J = window.__jose, B = J.B;
    const rnd = Math.random; Math.random = () => .4321; try { J.newWorld(); } finally { Math.random = rnd; }
    J.S.started = true; J.setMode('play'); J.S.time = 600; J.opts.third = false; J.setSeason(0, 3); J.step(5);
    // the test field: flat grass, nothing on it (x 40-64, z 64-80)
    for (let x = 40; x <= 64; x++) for (let z = 64; z <= 80; z++) { for (let y = 23; y <= 30; y++) J.setBlock(x, y, z, B.AIR); for (let y = 1; y <= 21; y++) J.setBlock(x, y, z, B.DIRT); J.setBlock(x, 22, z, B.GRASS); }
    window.__aim = (x, y, z) => { J.S.target = { x, y, z, b: J.get(x, y, z), nx: 0, ny: 1, nz: 0, t: 2 }; };
  });

  // ---- the menu
  await menu();
  const ui = await p.evaluate(() => { const o = {}, box = id => { const r = document.getElementById(id).getBoundingClientRect(); return r.width > 0 && r.height > 0; };
    o.label = document.getElementById('mTest').textContent; o.shown = ['mTest', 'mDay', 'mSeason', 'mHome'].every(box); o.mode = window.__jose.S.mode; return o; });
  check('the pause menu has the test buttons (unlimited items + cash, next day, next season, go home) and unlimited starts off', ui.shown && ui.label === 'Unlimited items + cash: off' && ui.mode === 'menu', ui);

  // ---- turning unlimited on, by really clicking the button
  const before = await p.evaluate(() => window.__jose.S.money);
  await p.click('#mTest');
  const on = await p.evaluate(() => { const J = window.__jose; J.step(2); return { test: J.opts.test, label: document.getElementById('mTest').textContent, money: J.S.money, was: J.opts.testCash, hud: document.getElementById('coinT').textContent }; });
  check('clicking the button turns it on: the label says on, coins jump to 999999, the old coins are remembered', on.test === true && on.label === 'Unlimited items + cash: on' && on.money === 999999 && on.was === before && on.hud === '999999', { before, on });
  await ev(() => window.__jose.setMode('play'));

  const spend = await ev(() => { const J = window.__jose; const ok = J.buySeed(1, 10); const after = J.S.money; J.step(2); return { ok, after, later: J.S.money, seeds: J.countItem(J.seedOf(1)) }; });
  check('spending coins (buying 10 seed packets) is paid for and the coins are back to 999999 a moment later', spend.ok && spend.after < 999999 && spend.later === 999999 && spend.seeds >= 10, spend);

  const hand = await ev(() => { const J = window.__jose, B = J.B; J.inv.fill(null); J.inv[0] = { id: B.DIRT, n: 1 }; J.selectSlot(0); J.step(2); window.__aim(50, 22, 70); J.placeBlock(); const placed = J.get(50, 23, 70) === B.DIRT; J.step(2);
    J.inv[0] = { id: B.BED, n: 1 }; J.selectSlot(0); J.step(2); window.__aim(52, 22, 70); J.placeBlock(); const bed = J.get(52, 23, 70) === B.BED; J.step(2);
    return { placed, bed, dirt: J.inv[0] && [J.inv[0].id === B.BED, J.inv[0].n] }; });
  check('placing the last block in his hand (a bed, a single one) puts a full stack back in his hand', hand.placed && hand.bed && hand.dirt && hand.dirt[0] === true && hand.dirt[1] === 99, hand);

  const bag = await ev(() => { const J = window.__jose, B = J.B; J.inv.fill(null); J.inv[5] = { id: B.STONE, n: 3 }; J.inv[1] = { id: J.CAN, n: 1, w: 0 }; J.step(2); const play = { stone: J.inv[5].n, water: J.inv[1].w, max: J.canMax(J.inv[1]) };
    J.setMode('bag'); J.inv[6] = { id: B.SAND, n: 5 }; J.step(3); const inBag = J.inv[6].n; const money = J.S.money; J.setMode('play'); J.step(2); return { play, inBag, money, sand: J.inv[6].n }; });
  check('every stack in the bag is topped up while he plays (and the watering can gets its water), but a stack is left alone while the bag screen is open', bag.play.stone === 99 && bag.play.water === bag.play.max && bag.inBag === 5 && bag.money === 999999 && bag.sand === 99, bag);

  const craft = await ev(() => { const J = window.__jose, B = J.B; J.inv.fill(null); const r = J.RECIPES.find(r => r.out && r.out[0] === B.PLANKS && !r.bench && !r.furn); const free = J.whyNot(r);
    J.opts.test = false; const paid = J.whyNot(r); J.opts.test = true;
    const made = J.craft(r), planks = J.countItem(B.PLANKS);
    J.inv.fill(null); J.addItem(B.DIRT, 10); J.takeItem(B.DIRT, 5); const kept = J.countItem(B.DIRT); J.opts.test = false; J.takeItem(B.DIRT, 5); const taken = J.countItem(B.DIRT); J.opts.test = true;
    return { free, paid, made, planks, kept, taken }; });
  check('crafting is free with an empty bag (and costs materials when unlimited is off), and takeItem takes nothing while it is on', craft.free === '' && /^Not enough/.test(craft.paid) && craft.made === true && craft.planks > 0 && craft.kept === 10 && craft.taken === 5, craft);

  // ---- next day: a real night
  const day = await ev(() => { const J = window.__jose, B = J.B; J.inv.fill(null); J.setSeason(0, 3); J.S.time = 780;
    J.setBlock(56, 22, 70, B.FARM_WET); J.setBlock(56, 23, 70, B.AIR); J.addItem(J.seedOf(0), 1); J.selectSlot(0); window.__aim(56, 22, 70); J.placeBlock(); const planted = J.get(56, 23, 70) === B.CROP;
    const c0 = J.calNow(), d0 = J.crops.get(J.idx(56, 23, 70)).d; J.setMode('menu'); return { planted, c0, d0 }; });
  await p.click('#mDay');
  const day2 = await p.evaluate(() => { const J = window.__jose, c = J.calNow(); return { c, mode: J.S.mode, morning: J.S.time % 1440, crop: J.crops.get(J.idx(56, 23, 70)), rain: !!J.S.rain, soilBlock: J.get(56, 22, 70), dry: J.B.FARM_DRY, wet: J.B.FARM_WET }; });
  check('Next day: it is 7 am on the next date, the crop on watered soil grew a day and the soil dried, and the game is running again',
    day.planted && day.d0 === 0 && day2.c.d === day.c0.d + 1 && day2.morning >= 420 && day2.morning < 440 && day2.crop && day2.crop.d === 1 && (day2.soilBlock === day2.dry || (day2.rain && day2.soilBlock === day2.wet)) && day2.mode === 'play', { day, day2 });

  // ---- next season, round the whole year
  const seasons = [];
  for (let i = 0; i < 4; i++) { await p.evaluate(() => window.__jose.setMode('menu')); await p.click('#mSeason'); seasons.push(await p.evaluate(() => { const J = window.__jose, c = J.calNow(); return [c.s, c.d, c.y, J.S.mode, J.S.time % 1440]; })); }
  check('Next season goes to day 1 of the next season every time: summer, fall, winter, then spring of year 2, at 7 am, back in the game',
    JSON.stringify(seasons.map(a => a.slice(0, 4))) === JSON.stringify([[1, 1, 1, 'play'], [2, 1, 1, 'play'], [3, 1, 1, 'play'], [0, 1, 2, 'play']]) && seasons.every(a => a[4] >= 420 && a[4] < 440), seasons);
  const crop = await ev(() => { const J = window.__jose; return { block: J.get(56, 23, 70), crop: J.B.CROP, tracked: J.crops.has(J.idx(56, 23, 70)) }; });
  check('the spring turnip did not survive the change of season (the same news as a real night would give)', crop.block !== crop.crop && !crop.tracked, crop);

  // ---- go home
  await p.evaluate(() => { const J = window.__jose; J.P.x = 45.5; J.P.y = 23; J.P.z = 66.5; J.setMode('menu'); });
  await p.click('#mHome');
  const home = await p.evaluate(() => { const J = window.__jose; J.step(2); return { x: +J.P.x.toFixed(1), z: +J.P.z.toFixed(1), spawn: J.S.spawn.map(v => +v.toFixed(1)), mode: J.S.mode }; });
  check('Go home puts Jose back at the start and closes the menu', home.x === home.spawn[0] && home.z === home.spawn[2] && home.mode === 'play', home);

  // ---- it is saved with the world, a new world keeps it, and turning it off gives the coins back
  const saved = await ev(() => { const J = window.__jose, snap = JSON.parse(JSON.stringify(J.snapshot())); const inSave = snap.opts.test === true; J.opts.test = false; J.applySave(snap); return { inSave, afterLoad: J.opts.test }; });
  check('"unlimited" is saved with the world and comes back when it is loaded', saved.inSave === true && saved.afterLoad === true, saved);
  const nw = await ev(() => { const J = window.__jose; const rnd = Math.random; Math.random = () => .4321; try { J.newWorld(); } finally { Math.random = rnd; } J.S.started = true; J.setMode('play'); J.step(3); return { test: J.opts.test, money: J.S.money, was: J.opts.testCash }; });
  check('a new world while it is on starts with full cash and remembers the real 200 coins', nw.test === true && nw.money === 999999 && nw.was === 200, nw);
  await menu(); await p.click('#mTest');
  const off = await p.evaluate(() => { const J = window.__jose; J.step(3); return { test: J.opts.test, money: J.S.money, was: J.opts.testCash, label: document.getElementById('mTest').textContent }; });
  check('turning it off puts the coins back to what they were (200) and the label says off', off.test === false && off.money === 200 && off.was === undefined && off.label === 'Unlimited items + cash: off', off);
  const norm = await ev(() => { const J = window.__jose, B = J.B; J.inv.fill(null); J.inv[0] = { id: B.DIRT, n: 2 }; J.selectSlot(0); window.__aim(58, 22, 70); J.placeBlock(); J.step(3); const r = J.RECIPES.find(r => r.out && r.out[0] === B.PLANKS && !r.bench && !r.furn);
    return { left: J.inv[0] && J.inv[0].n, why: J.whyNot(r), money: J.S.money }; });
  check('with it off the game is normal again: blocks run out, crafting needs materials, coins stay put', norm.left === 1 && /^Not enough/.test(norm.why) && norm.money === 200, norm);

  // ---- on a phone: a real finger tap on the buttons
  const ctx = await b.newContext({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const q = await ctx.newPage(); q.on('pageerror', e => errs.push('PAGEERROR ' + e.message));
  await q.goto(FILE); await q.waitForFunction(() => window.__jose, null, { timeout: 30000 });
  await q.evaluate(() => { const J = window.__jose; const rnd = Math.random; Math.random = () => .4321; try { J.newWorld(); } finally { Math.random = rnd; } J.S.started = true; J.setMode('play'); J.step(3); J.setMode('menu'); });
  const tap = async sel => { await q.evaluate(sel => document.querySelector(sel).scrollIntoView({ block: 'center' }), sel); const r = await q.evaluate(sel => { const b = document.querySelector(sel).getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2, b.left >= 0 && b.right <= innerWidth]; }, sel); await q.touchscreen.tap(r[0], r[1]); await q.waitForTimeout(250); return r[2]; };
  const fits = await tap('#mTest');
  const t1 = await q.evaluate(() => ({ test: window.__jose.opts.test, label: document.getElementById('mTest').textContent, width: document.getElementById('mTest').getBoundingClientRect().width }));
  check('on a phone a finger tap on the button turns unlimited on, and the button fits the screen', fits && t1.test === true && t1.label === 'Unlimited items + cash: on' && t1.width < 390, t1);
  await tap('#mTest');
  const t2 = await q.evaluate(() => ({ test: window.__jose.opts.test, money: window.__jose.S.money }));
  check('a second tap turns it off and the coins are back to 200', t2.test === false && t2.money === 200, t2);
  const rowsFit = await q.evaluate(() => ['mDay', 'mSeason', 'mHome'].map(id => { const b = document.getElementById(id).getBoundingClientRect(); return b.left >= 0 && b.right <= innerWidth && b.height > 30; }));
  check('Next day, Next season and Go home all fit on the phone screen', rowsFit.every(Boolean), rowsFit);

  check('no page errors', errs.length === 0, errs.slice(0, 3));
  console.log(`\n${pass} passed, ${fail} failed`);
  await b.close(); process.exit(fail ? 1 : 0);
})();
