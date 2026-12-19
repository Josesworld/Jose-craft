// Phone test: the game inside a sandboxed iframe on a phone-sized touch screen.
// A sandboxed iframe (no allow-same-origin) is what some phone apps and file previews use. In it, localStorage and navigator.getGamepads() throw errors,
// which is what crashed stage 4 on a phone. This test plays stages 5 and 6 there: tap Play, seasons, snow, market, machine screen, the bigger bag, the shipping box and the furnace screen. No page error is allowed.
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
      const r = await ev(([sel, text]) => { const b = [...document.querySelectorAll(sel)].find(x => !text || x.textContent === text); if (!b) return null; b.scrollIntoView({ block: 'nearest' }); const q = b.getBoundingClientRect(); return [q.x + q.width / 2, q.y + q.height / 2]; }, [sel, text]);
      if (!r) continue; await p.touchscreen.tap(r[0], r[1]);
      try { await fr.waitForFunction(done, null, { timeout: 2500 }); return k + 1; } catch (e) { } } return 0; };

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

  // stage 6 on the phone: buy a bigger bag with a finger, the 45-slot bag fits, a shipping box takes things by finger taps, the furnace screen fits
  await ev(() => { const J = window.__jose; J.setMode('play'); J.inv.fill(null); J.S.bagUp = 0; J.inv.length = 27; J.money = 2000; J.openMarket(); });
  const tb = await finger('#mkList button', 'Buy (400)', () => window.__jose.S.bagUp === 1);
  const tb2 = await finger('#mkList button', 'Buy (1200)', () => window.__jose.S.bagUp === 2);
  const bag = await ev(() => { const J = window.__jose; return { up: J.S.bagUp, len: J.inv.length, money: J.money }; });
  check('tapping Buy on the Bigger bag row with a finger twice: 45 slots for 1600 coins', bag.up === 2 && bag.len === 45 && bag.money === 400, { ...bag, taps: [tb, tb2] });
  await ev(() => { const J = window.__jose; J.setMode('play'); J.inv[44] = { id: J.COAL, n: 5 }; J.setMode('bag'); });
  const bs = await ev(() => { const g = document.getElementById('bagGrid'), r = document.querySelector('#ovBag .panel').getBoundingClientRect(), last = g.lastElementChild.getBoundingClientRect(); return { slots: g.children.length, w: Math.round(r.width), vw: innerWidth, rowW: Math.round(g.getBoundingClientRect().width), lastW: Math.round(last.width) }; });
  check('the 45-slot bag opens on the phone and fits the width', bs.slots === 45 && bs.w <= bs.vw && bs.rowW <= bs.vw && bs.lastW > 20, bs);
  const tc = await finger('#bagClose', null, () => window.__jose.S.mode === 'play');
  check('the Close button of the big bag is reachable by finger (the panel scrolls)', tc > 0 && (await ev(() => window.__jose.S.mode)) === 'play', tc);
  await ev(() => { const J = window.__jose, B = J.B; J.inv.fill(null); J.addItem(J.vegOf(0), 3); J.setBlock(66, 23, 60, B.SHIPBOX); J.chests.delete(J.idx(66, 23, 60)); J.openChest(66, 23, 60); });
  const slot0 = await ev(() => window.__jose.inv.findIndex(s => s));
  const t1b = await finger('#ovChest button[data-k="b' + slot0 + '"]', null, () => document.querySelector('#ovChest button[data-k="b' + window.__jose.inv.findIndex(s => s) + '"]').classList.contains('held'));
  const t2b = await finger('#ovChest button[data-k="c0"]', null, () => { const c = window.__jose.chests.get(window.__jose.S.chest); return c && c[0]; });
  const sbx = await ev(() => { const J = window.__jose, c = J.chests.get(J.S.chest), r = document.querySelector('#ovChest .panel').getBoundingClientRect(); return { box: c && c[0] && [c[0].id, c[0].n], bag: J.countItem(J.vegOf(0)), title: document.getElementById('chTitle').textContent, w: Math.round(r.width), vw: innerWidth }; });
  check('with two finger taps a stack of turnips moves into the shipping box; the box screen fits', sbx.box && sbx.box[1] === 3 && sbx.bag === 0 && sbx.title === 'Shipping box' && sbx.w <= sbx.vw, { ...sbx, taps: [t1b, t2b] });
  await finger('#chClose', null, () => window.__jose.S.mode === 'play');
  await ev(() => { const J = window.__jose; J.S.furnace = false; J.openCraft(false, true); });
  const fc = await ev(() => { const r = document.querySelector('#ovCraft .panel').getBoundingClientRect(); return { title: document.getElementById('craftTitle').textContent, w: Math.round(r.width), vw: innerWidth, rows: document.querySelectorAll('#recList .rec').length, bar: [...document.querySelectorAll('#recList .rec b')].some(b => b.textContent === 'Copper bar') }; });
  check('the furnace screen opens on the phone and fits', fc.title === 'Furnace' && fc.w <= fc.vw && fc.bar && fc.rows > 20, fc);
  await finger('#craftClose', null, () => window.__jose.S.mode === 'play');
  await ev(() => { const J = window.__jose; J.S.bagUp = 0; J.inv.length = 27; J.setBlock(66, 23, 60, J.B.AIR); });

  // a 10 minute stretch of play: all four seasons in a row, frames the whole way
  const run = await ev(() => { const J = window.__jose; J.setSeason(0, 1); let n = 0; for (let d = 0; d < 41; d++) { J.S.time = (J.S.lastDay + 1) * 1440 + 400; J.checkNewDay(true); J.step(2); n++; } return { days: n, date: J.seasonDate(J.S.lastDay), year: J.calNow().y }; });
  check('a whole year (41 days, every season change) runs without errors', run.days === 41 && run.date === 'Spring 2' && run.year === 2, run);

  // pictures for a human to look at. They are taken last: in this emulation a screenshot can leave the touch coordinates slightly off for the taps that follow.
  await ev(() => { const J = window.__jose; J.setMode('play'); J.setSeason(0, 3); J.S.rain = false; J.S.time = Math.floor(J.S.time / 1440) * 1440 + 11 * 60; J.P.x = 56.5; J.P.z = 66.5; J.P.y = 23; J.P.yaw = Math.PI; J.P.pitch = -.3; J.step(30); });
  await p.screenshot({ path: path.join(OUT, 'phone-spring.png') });
  await ev(() => { const J = window.__jose; J.setSeason(3, 4); J.S.rain = true; J.P.x = 74.5; J.P.z = 60.5; J.P.yaw = 0; J.P.pitch = -.4; J.step(40); });
  await p.screenshot({ path: path.join(OUT, 'phone-winter.png') });
  await ev(() => { const J = window.__jose; J.S.rain = false; J.setSeason(1, 3); J.openMarket(); });
  await p.screenshot({ path: path.join(OUT, 'phone-market.png') });
  await ev(() => { const J = window.__jose; J.setMode('play'); J.inv.fill(null); J.addItem(J.vegOf(4), 5); J.addItem(J.vegOf(11), 2); J.machines.clear(); J.openMachine(62, 23, 62); });
  await p.screenshot({ path: path.join(OUT, 'phone-machine.png') });

  await ev(() => { const J = window.__jose, B = J.B; J.setMode('play'); J.setSeason(0, 3); J.S.rain = false; J.S.time = Math.floor(J.S.time / 1440) * 1440 + 11 * 60; J.animals.length = 0; J.setBlock(66, 23, 66, B.FURNACE); J.setBlock(68, 23, 66, B.SHIPBOX);
    const mk = (k, x, z, baby, yaw) => { const a = J.newAnimal(k, x, 23, z, baby); a.st = 0; a.t = 1e9; a.yaw = yaw; J.animals.push(a); };
    mk(2, 65.2, 69.4, 0, 3.3); mk(3, 67.4, 69.2, 0, 2.9); mk(3, 66.2, 68.2, 3, 3.5); mk(0, 68.6, 68.8, 3, 3.0);
    J.P.x = 66.5; J.P.z = 63.2; J.P.y = 23; J.P.yaw = 0; J.P.pitch = -.2; J.P.bodyYaw = 0; J.step(30); });
  await p.screenshot({ path: path.join(OUT, 'phone-animals.png') });

  console.log('\nerrors:', errs.length ? errs : 'none'); check('no page errors on the phone', errs.length === 0);
  console.log(`\n${pass} passed, ${fail} failed`);
  await b.close(); server.close(); process.exit(fail ? 1 : 0);
})().catch(e => { console.error('TEST CRASH', e); process.exit(2); });
