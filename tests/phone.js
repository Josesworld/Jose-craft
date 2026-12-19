// Phone test: the game inside a sandboxed iframe on a phone-sized touch screen.
// A sandboxed iframe (no allow-same-origin) is what some phone apps and file previews use. In it, localStorage and navigator.getGamepads() throw errors,
// which is what crashed stage 4 on a phone. This test plays stages 6 and 7 there: tap Play, seasons, snow, market, machine screen, furnace, shipping box, bigger bag, fishing, coop screen, climbing out of the pond with the Jump button. No page error is allowed.
// Run with: node tests/phone.js   (needs Playwright and Chrome, like the other tests). Screenshots go to $SHOTS.
const { chromium } = require(process.env.PLAYWRIGHT || '/opt/npm-tools/node_modules/playwright');
const path = require('path'), fs = require('fs'), OUT = process.env.SHOTS || require('os').tmpdir();
const HTML = fs.readFileSync(path.resolve(__dirname, '../index.html'), 'utf8');
const http = require('http');
// a tiny local web server: / is a phone-sized page holding the game in a sandboxed iframe, /game.html is the game itself
const server = http.createServer((q, r) => { if (q.url.startsWith('/game.html')) { r.writeHead(200, { 'content-type': 'text/html' }); r.end(HTML); } else { r.writeHead(200, { 'content-type': 'text/html' });
  r.end('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><body style="margin:0"><iframe id="f" sandbox="allow-scripts" src="/game.html" style="border:0;width:100vw;height:100vh;display:block"></iframe></body>'); } });
let BASE = '';
let pass = 0, fail = 0;
const check = (name, ok, extra) => { if (ok) pass++; else fail++; console.log((ok ? 'PASS ' : 'FAIL ') + name + (extra !== undefined ? '  ' + JSON.stringify(extra) : '')); };
(async () => {
  await new Promise(ok => server.listen(0, '127.0.0.1', ok)); BASE = 'http://127.0.0.1:' + server.address().port;
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true,
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1' });
  // what some phone apps do: the browser refuses gamepad access in a sandboxed page (this is what crashed stage 4 on a phone)
  await ctx.addInitScript(() => { navigator.getGamepads = () => { throw new DOMException('The gamepad is blocked here', 'SecurityError'); }; });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push('PAGEERROR ' + e.message)); p.on('console', m => { if (m.type() === 'error' && !/google|net::ERR|Failed to load resource/i.test(m.text())) errs.push('CONSOLE ' + m.text()); });
  await p.goto(BASE + '/');
  const fr = await (async () => { for (let i = 0; i < 100; i++) { const f = p.frames().find(x => x !== p.mainFrame()); if (f) return f; await p.waitForTimeout(100); } })();
  await fr.waitForFunction(() => window.__jose, null, { timeout: 40000 });
  const ev = (fn, arg) => fr.evaluate(fn, arg);
  // a finger tap: find the button where it is right now, touch its centre, and if the game did not react (a late layout shift can move things) look again and tap again, like a person would
  const finger = async (sel, text, done) => { for (let k = 0; k < 4; k++) { await p.waitForTimeout(250);
      if (k > 0 && await fr.evaluate(done).catch(() => false)) return k;                       // an earlier tap was handled late (the software renderer is slow): it worked
      const r = await ev(([sel, text]) => { const b = [...document.querySelectorAll(sel)].find(x => !text || x.textContent === text); if (!b) return null; b.scrollIntoView({ block: 'center' }); const q = b.getBoundingClientRect(); return [
        q.x + q.width / 2, q.y + q.height / 2]; }, [sel, text]);
      if (!r) continue; await p.touchscreen.tap(r[0], r[1]);
      try { await fr.waitForFunction(done, null, { timeout: 6000 }); return k + 1; } catch (e) { } } return (await fr.evaluate(done).catch(() => false)) ? 4 : 0; };

  const env = await ev(() => { const o = {}; try { localStorage.getItem('x'); o.storage = 'works'; } catch (e) { o.storage = e.name; } try { navigator.getGamepads(); o.pads = 'works'; } catch (e) { o.pads = e.name; }
    const c = document.createElement('canvas').getContext('webgl'); o.highp = c ? (c.getShaderPrecisionFormat(c.FRAGMENT_SHADER, c.HIGH_FLOAT) || {}).precision : null; o.maxTex = c ? c.getParameter(c.MAX_TEXTURE_SIZE) : null; return o; });
  check('the iframe really is locked down like a phone preview (storage and gamepads throw)', env.storage !== 'works' && env.pads !== 'works', env);
  check('the graphics chip handles the 512 x 512 picture sheet', env.maxTex >= 512, env);

  // tap Play with a finger
  const pre = await ev(() => ({ iw: innerWidth, ih: innerHeight, cw: document.getElementById('gl').width, vis: document.visibilityState, play: !!document.getElementById('bPlay').offsetParent }));
  const frameBox = await p.evaluate(() => { const r = document.getElementById('f').getBoundingClientRect(); return [r.width, r.height]; });
  if (pre.iw === 0 || pre.cw === 0) console.log('NOTE the game frame had no size at start', JSON.stringify({ pre, frameBox }));
  const tp = await finger('#bPlay', null, () => window.__jose.S.mode === 'play');
  const t1 = await ev(() => ({ mode: window.__jose.S.mode, touch: document.body.classList.contains('touch'), started: window.__jose.S.started }));
  check('tap Play: the game starts on the touch screen', t1.mode === 'play' && t1.touch && t1.started, { ...t1, taps: tp });

  const frameOk = () => ev(() => { const J = window.__jose, cv = document.getElementById('gl'), gl = cv.getContext('webgl'); J.step(3); const w = cv.width, h = cv.height, px = new Uint8Array(4 * 64);
    const seen = new Set(); for (const [fx, fy] of [[.2, .3], [.5, .3], [.8, .3], [.3, .6], [.7, .6], [.5, .8], [.2, .8], [.8, .8]]) { gl.readPixels(Math.floor(w * fx), Math.floor(h * fy), 4, 4, gl.RGBA, gl.UNSIGNED_BYTE, px); seen.add(px[0] + ',' + px[1] + ',' + px[2]); }
    return { colours: seen.size, w, h }; });
  await fr.waitForFunction(() => document.getElementById('gl').width > 0, null, { timeout: 8000 }).catch(() => {});
  let fo = await frameOk(); check('spring: a real picture is drawn (not blank)', fo.colours >= 3, fo);

  // seasons, snow, ice
  await ev(() => { const J = window.__jose; J.setSeason(3, 4); J.S.rain = true; J.S.time = 11 * 60; J.P.x = 74.5; J.P.z = 60.5; J.P.y = 23; J.P.yaw = 0; J.P.pitch = -.4; J.step(40); });
  fo = await frameOk(); check('winter with snow falling and ice: frames still draw', fo.colours >= 3, fo);
  const hud = await ev(() => ({ t: document.getElementById('clockT').textContent, s: document.getElementById('clockS').textContent }));
  check('top-left box on the phone shows the season', /^Winter 4/.test(hud.t) && /days left in Winter/.test(hud.s), hud);

  // market and machine screens fit a phone
  await ev(() => { const J = window.__jose; J.S.rain = false; J.setSeason(1, 3); J.setMode('play'); J.step(5); J.openMarket(); });
  const mk = await ev(() => { const r = document.querySelector('#ovMarket .panel').getBoundingClientRect(); return { w: Math.round(r.width), vw: innerWidth, rows: document.querySelectorAll('#mkList .mrow').length, open: document.getElementById('ovMarket').classList.contains('open') }; });
  check('market screen opens on the phone and fits the width', mk.open && mk.rows >= 15 && mk.w <= mk.vw, mk);
  await ev(() => { const J = window.__jose, B = J.B; J.setMode('play'); J.setBlock(62, 23, 62, B.KEG); J.inv.fill(null); J.addItem(J.vegOf(4), 5); J.addItem(J.vegOf(11), 2); J.openMachine(62, 23, 62); });
  const mc = await ev(() => { const r = document.querySelector('#ovMachine .panel').getBoundingClientRect(); return { w: Math.round(r.width), vw: innerWidth, open: document.getElementById('ovMachine').classList.contains('open'), btns: [...document.querySelectorAll('#mcList button')].map(b => b.textContent) }; });
  check('machine screen opens on the phone, fits, and has Load buttons', mc.open && mc.w <= mc.vw && mc.btns.includes('Load 1'), mc);
  // tap Load 1 with a finger, then close
  // Playwright's own tap waits until the button has stopped moving (a late-loading font can shift the layout) and then touches its centre
  const tl = await finger('#mcList button', 'Load 1', () => { const J = window.__jose, m = J.machines.get(J.idx(62, 23, 62)); return m && m.n >= 1; });
  const ld = await ev(() => { const J = window.__jose, m = J.machines.get(J.idx(62, 23, 62)); return { n: m ? m.n : 0, mode: J.S.mode, toast: document.getElementById('toast').textContent, mach: J.S.mach, bag: J.countItem(J.vegOf(4)) }; });
  check('tapping Load 1 with a finger loads one crop into the keg', ld.n === 1, { ...ld, taps: tl });
  await finger('#mcClose', null, () => window.__jose.S.mode === 'play');
  check('tapping Close returns to the game', (await ev(() => window.__jose.S.mode)) === 'play');

  // stage 6 by finger: the furnace screen, the shipping box, a bigger bag
  await ev(() => { const J = window.__jose, B = J.B; J.setSeason(0, 3); J.setMode('play'); J.step(3); J.inv.fill(null); J.addItem(B.COPPER_ORE, 2); J.addItem(J.COAL, 2); J.openCraft(false, true); });
  const fu = await ev(() => { const r = document.querySelector('#ovCraft .panel').getBoundingClientRect(); return { w: Math.round(r.width), vw: innerWidth, title: document.getElementById('craftTitle').textContent, rows: document.querySelectorAll('#recList .rec').length }; });
  check('furnace screen fits the phone and lists the 3 melting recipes', fu.title === 'Furnace' && fu.rows === 3 && fu.w <= fu.vw, fu);
  const tfu = await finger('#recList .rec', null, () => window.__jose.countItem(window.__jose.BAR) >= 1);
  check('tapping Copper bar with a finger melts 2 ore and 1 coal into a bar', (await ev(() => { const J = window.__jose; return [J.countItem(J.BAR), J.countItem(J.B.COPPER_ORE), J.countItem(J.COAL)].join(); })) === '1,0,1', { taps: tfu });
  await finger('#craftClose', null, () => window.__jose.S.mode === 'play');
  await ev(() => { const J = window.__jose; J.inv.fill(null); J.ship.clear(); J.addItem(J.EGG, 3); J.addItem(J.VEG0 + 1, 2); J.openShip(); });
  const sh = await ev(() => { const r = document.querySelector('#ovShip .panel').getBoundingClientRect(); return { w: Math.round(r.width), vw: innerWidth, open: document.getElementById('ovShip').classList.contains('open'), btns: [...document.querySelectorAll('#shList button')].map(b => b.textContent) }; });
  check('shipping box screen fits the phone and has Put in buttons', sh.open && sh.w <= sh.vw && sh.btns.includes('Put in 1'), sh);
  const tsh = await finger('#shList button', 'Put in 1', () => window.__jose.ship.size >= 1);
  check('tapping Put in 1 with a finger moves an egg into the box', (await ev(() => { const J = window.__jose; return J.ship.get(J.EGG) + ':' + J.countItem(J.EGG); })) === '1:2', { taps: tsh });
  await finger('#shClose', null, () => window.__jose.S.mode === 'play');
  await ev(() => { const J = window.__jose; J.money = 2000; J.openMarket(); });
  const tbag = await finger('#mkList button', 'Buy (500)', () => window.__jose.inv.length === 36);
  check('tapping Buy (500) on Bigger bag gives 36 slots', (await ev(() => window.__jose.inv.length)) === 36, { taps: tbag });
  await finger('#mkClose', null, () => window.__jose.S.mode === 'play');
  await finger('#tBag', null, () => window.__jose.S.mode === 'bag');
  const bag = await ev(() => { const g = document.getElementById('bagGrid'), r = document.querySelector('#ovBag .panel').getBoundingClientRect(); return { slots: g.children.length, w: Math.round(r.width), vw: innerWidth, hot: [...g.children].filter(c => c.classList.contains('hot')).length }; });
  check('the bag screen shows 36 slots (4 rows and the hotbar) and fits the phone', bag.slots === 36 && bag.hot === 9 && bag.w <= bag.vw, bag);
  await finger('#bagClose', null, () => window.__jose.S.mode === 'play');

  // stage 7 by finger: cast the fishing line with the Use button, reel in a fish, then the coop screen (collect, take out)
  await ev(() => { const J = window.__jose, B = J.B; J.setSeason(0, 3); J.S.rain = false; J.setMode('play'); J.step(3); J.inv.fill(null); J.addItem(J.ROD, 1); J.selectSlot(0); J.S.fish = null;
    let gy = 40; while (gy > 5 && !J.BD[J.get(74, gy, 61)].solid) gy--; J.P.x = 74.5; J.P.z = 61.5; J.P.y = gy + 1; J.P.vy = 0; J.opts.third = false; J.step(4);
    const e = [J.P.x, J.P.y + 1.62, J.P.z], dx = 74.5 - e[0], dy = 22.9 - e[1], dz = 67.5 - e[2]; J.P.yaw = Math.atan2(dx, dz); J.P.pitch = Math.atan2(dy, Math.hypot(dx, dz)); J.step(3); });
  const aimW = await ev(() => { const J = window.__jose, w = J.waterAim(9); return { water: !!w, ice: !!(w && w.ice), label: J.aimText(), ground: J.P.y }; });
  check('on the phone the pond is in reach of the rod', aimW.water && !aimW.ice, aimW);
  const tcast = await finger('#tPlace', null, () => { const f = window.__jose.S.fish; return !!f; });
  const cast = await ev(() => { const f = window.__jose.S.fish; return f ? { phase: f.phase, sea: f.sea, toast: document.getElementById('toast').textContent } : null; });
  check('tapping Use with a finger casts the line into the pond', cast && cast.sea === false, { ...cast, taps: tcast });
  await ev(() => { const f = window.__jose.S.fish; if (f) { f.phase = 1; f.bt = 60; } });                          // the bite itself is timed in tests/stage7.js; here the finger only has to reel it in
  const trel = await finger('#tPlace', null, () => { const J = window.__jose; return !J.S.fish && J.FISH.some((F, i) => J.countItem(J.FISH0 + i) > 0); });
  const rel = await ev(() => { const J = window.__jose; return { fish: J.FISH.map((F, i) => J.countItem(J.FISH0 + i)).join(), toast: document.getElementById('toast').textContent }; });
  check('tapping Use at the bite reels in a fish', /You caught a/.test(rel.toast) && rel.fish.split(',').some(n => +n > 0), { ...rel, taps: trel });

  await ev(() => { const J = window.__jose, B = J.B; J.setMode('play'); J.S.fish = null; J.setBlock(58, 23, 60, B.COOP); const i = J.idx(58, 23, 60); J.barns.clear(); J.inv.fill(null);
    J.barns.set(i, { a: [{ k: 0, fed: false, ready: true, baby: 0 }, { k: 0, fed: false, ready: true, baby: 0 }, { k: 0, fed: false, ready: false, baby: 0 }] }); J.S.barn = i; J.setMode('barn'); });
  const bn = await ev(() => { const r = document.querySelector('#ovBarn .panel').getBoundingClientRect(); return { w: Math.round(r.width), vw: innerWidth, open: document.getElementById('ovBarn').classList.contains('open'), title: document.getElementById('baTitle').textContent,
    btns: [...document.querySelectorAll('#baList button')].map(b => b.textContent) }; });
  check('coop screen opens on the phone, fits, and has Collect and Take out buttons', bn.open && bn.w <= bn.vw && bn.title === 'Coop' && bn.btns.includes('Collect 2') && bn.btns.includes('Take out'), bn);
  const tco = await finger('#baList button', 'Collect 2', () => window.__jose.countItem(window.__jose.EGG) === 2);
  check('tapping Collect 2 with a finger puts the 2 eggs in the bag', (await ev(() => window.__jose.countItem(window.__jose.EGG))) === 2, { taps: tco });
  const tto = await finger('#baList button', 'Take out', () => window.__jose.barnAnimals(window.__jose.idx(58, 23, 60)).length === 2);
  check('tapping Take out with a finger gives a hen back as an item', (await ev(() => { const J = window.__jose; return J.barnAnimals(J.idx(58, 23, 60)).length === 2 && J.countItem(115) === 1; })), { taps: tto });
  await finger('#baClose', null, () => window.__jose.S.mode === 'play');
  check('tapping Close returns to the game from the coop screen', (await ev(() => window.__jose.S.mode)) === 'play');
  await ev(() => { const J = window.__jose; J.barns.clear(); J.setBlock(58, 23, 60, J.B.AIR); J.inv.fill(null); });

  // climbing out of the pond by finger (the bug fix after stage 7: Jose could not get out of water). Jose is put in the real pond (74, 67) at its west edge, looking at the bank (the bank is level with the water).
  // A quick tap of the Jump button must be enough; so must a held thumb on the stick together with a held Jump button. The held fingers are real touch events (Chrome DevTools), not taps.
  const cdp = await ctx.newCDPSession(p);
  const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y, id]) => ({ x, y, id })) });
  // a watcher inside the page notes the first moment Jose stands on the bank (out of the water, on the ground, y 23, west of the pond edge at x 70), so a slow phone or a late check cannot miss it
  const intoPond = () => ev(() => { const J = window.__jose, P = J.P; J.setMode('play'); J.S.fish = null; J.inv.fill(null); J.setSeason(0, 3); J.S.rain = false; J.opts.third = false; J.input.stick = [0, 0]; J.input.jumpBtn = false;
    P.x = 70.5; P.z = 67.5; P.y = 22; P.vx = P.vy = P.vz = 0; P.yaw = -Math.PI / 2; P.pitch = -.2; P.climb = null; J.step(4); window.__out = null;
    if (!window.__watching) { window.__watching = true; (function watch() { requestAnimationFrame(watch); if (!window.__out && !P.inWater && P.onGround && P.x < 70 && P.y === 23) window.__out = { x: +P.x.toFixed(2), y: P.y }; })(); }
    return { wet: P.inWater, ground: P.onGround, x: P.x, y: P.y }; });
  const whereNow = () => ev(() => { const J = window.__jose, P = J.P; return { x: +P.x.toFixed(2), y: +P.y.toFixed(2), wet: P.inWater, ground: P.onGround, jump: J.input.jumpBtn, out: window.__out }; });
  const untilOut = async () => { let st; for (let i = 0; i < 80; i++) { await p.waitForTimeout(150); st = await whereNow(); if (st.out) break; } return st; };
  const jb = await ev(() => { const q = document.getElementById('tJump').getBoundingClientRect(); return [q.x + q.width / 2, q.y + q.height / 2]; });
  const wet0 = await intoPond();
  check('the phone test starts with Jose in the water at the west edge of the pond', wet0.wet && wet0.x === 70.5, wet0);
  await p.touchscreen.tap(jb[0], jb[1]);                                      // one quick tap, shorter than a frame
  const tapOut = await untilOut();
  check('a quick finger tap on Jump (no stick) hops Jose out of the pond onto the bank', !!tapOut.out && !tapOut.wet && tapOut.ground && tapOut.x < 70 && tapOut.y === 23, tapOut);
  await p.waitForTimeout(400); const settled = await whereNow();
  check('and the Jump button is let go again afterwards (a quick tap does not stick)', settled.jump === false, settled);
  await intoPond();
  await touch('touchStart', [[80, 600, 1]]); await touch('touchMove', [[80, 540, 1]]);             // left thumb: drag the floating stick forward (towards the bank)
  await touch('touchStart', [[80, 540, 1], [jb[0], jb[1], 2]]);                                     // right thumb: press and hold Jump
  const heldOut = await untilOut();
  await touch('touchEnd', []);
  check('a held thumb on the stick and a held thumb on Jump climbs Jose out of the pond onto the bank', !!heldOut.out && heldOut.out.x < 70, heldOut);
  await p.waitForTimeout(300); const rel2 = await whereNow();
  check('letting go of both thumbs stops him (stick and Jump released)', rel2.jump === false && (await ev(() => { const J = window.__jose; return J.input.stick[0] === 0 && J.input.stick[1] === 0; })), rel2);

  // a 10 minute stretch of play: all four seasons in a row, frames the whole way
  const run = await ev(() => { const J = window.__jose; J.setSeason(0, 1); let n = 0; for (let d = 0; d < 41; d++) { J.S.time = (J.S.lastDay + 1) * 1440 + 400; J.checkNewDay(true); J.step(2); n++; } return { days: n, date: J.seasonDate(J.S.lastDay), year: J.calNow().y }; });
  check('a whole year (41 days, every season change) runs without errors', run.days === 41 && run.date === 'Spring 2' && run.year === 2, run);

  // pictures for a human to look at. They are taken last: in this emulation a screenshot leaves the touch coordinates at half scale for every tap that follows, so no tap may come after one.
  await ev(() => { const J = window.__jose; J.setMode('play'); J.setSeason(0, 3); J.S.rain = false; J.S.time = Math.floor(J.S.time / 1440) * 1440 + 11 * 60; J.P.x = 56.5; J.P.z = 66.5; J.P.y = 23; J.P.yaw = Math.PI; J.P.pitch = -.3; J.step(30); });
  await p.screenshot({ path: path.join(OUT, 'phone-spring.png') });
  await ev(() => { const J = window.__jose; J.setSeason(3, 4); J.S.rain = true; J.P.x = 74.5; J.P.z = 60.5; J.P.yaw = 0; J.P.pitch = -.4; J.step(40); });
  await p.screenshot({ path: path.join(OUT, 'phone-winter.png') });
  await ev(() => { const J = window.__jose; J.S.rain = false; J.setSeason(1, 3); J.openMarket(); });
  await p.screenshot({ path: path.join(OUT, 'phone-market.png') });
  await ev(() => { const J = window.__jose; J.setMode('play'); J.inv.fill(null); J.addItem(J.vegOf(4), 5); J.addItem(J.vegOf(11), 2); J.machines.clear(); J.openMachine(62, 23, 62); });
  await p.screenshot({ path: path.join(OUT, 'phone-machine.png') });

  await ev(() => { const J = window.__jose; J.setMode('play'); J.inv.fill(null); J.addItem(J.EGG, 3); J.addItem(J.MILK, 2); J.shipPutAll(); J.addItem(J.WOOL, 2); J.openShip(); });
  await p.screenshot({ path: path.join(OUT, 'phone-ship.png') });
  await ev(() => { const J = window.__jose; J.setMode('play'); J.inv.fill(null); J.addItem(J.B.STONE, 99); J.addItem(J.vegOf(4), 7); J.setMode('bag'); });
  await p.screenshot({ path: path.join(OUT, 'phone-bag.png') });
  await ev(() => { const J = window.__jose; J.setMode('play'); J.inv.fill(null); J.addItem(J.ROD, 1); J.selectSlot(0); J.S.fish = null; J.setSeason(0, 3); J.S.rain = false;
    let gy = 40; while (gy > 5 && !J.BD[J.get(74, gy, 61)].solid) gy--; J.P.x = 74.5; J.P.z = 61.5; J.P.y = gy + 1; J.P.vy = 0; J.opts.third = false; J.step(4);
    const e = [J.P.x, J.P.y + 1.62, J.P.z], dx = 74.5 - e[0], dy = 22.9 - e[1], dz = 67.5 - e[2]; J.P.yaw = Math.atan2(dx, dz); J.P.pitch = Math.atan2(dy, Math.hypot(dx, dz)); J.step(3); J.placeBlock(); J.S.fish.wait = 99; J.step(30); });
  await p.screenshot({ path: path.join(OUT, 'phone-fishing.png') });
  await ev(() => { const J = window.__jose, B = J.B; J.setMode('play'); J.S.fish = null; J.setBlock(58, 23, 60, B.COOP); const i = J.idx(58, 23, 60); J.barns.clear();
    J.barns.set(i, { a: [{ k: 0, fed: false, ready: true, baby: 0 }, { k: 0, fed: false, ready: true, baby: 0 }, { k: 0, fed: false, ready: false, baby: 0 }] }); J.S.barn = i; J.setMode('barn'); });
  await p.screenshot({ path: path.join(OUT, 'phone-coop.png') });

  console.log('\nerrors:', errs.length ? errs : 'none'); check('no page errors on the phone', errs.length === 0);
  console.log(`\n${pass} passed, ${fail} failed`);
  await b.close(); server.close(); process.exit(fail ? 1 : 0);
})().catch(e => { console.error('TEST CRASH', e); process.exit(2); });
