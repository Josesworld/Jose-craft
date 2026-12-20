// Bed test (after stage 7): the bed used to be a full red-and-white cube. Now it is drawn as a real bed (legs, frame, mattress, pillow, blanket) and is only 9/16 of a block high,
// so Jose can walk up onto it like a step. This test checks the numbers, walking and jumping onto it, landing on it, bumping his head under it, sleeping in it and carrying it.
// Run with: node tests/bed.js   (opens index.html in headless Chrome; prints PASS or FAIL for each check)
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

  // ---- the test field (x 40-64, z 64-80): flat grass, top at y 23, nothing on it. The bed goes at x 50, z 72 (it fills x 50-51, z 72-73); Jose walks at it from the east (x 53.5), heading west.
  await ev(() => {
    const J = window.__jose, B = J.B;
    const rnd = Math.random; Math.random = () => .4321; try { J.newWorld(); } finally { Math.random = rnd; }          // the same island every run
    J.S.started = true; J.setMode('play'); J.S.time = 600; J.opts.third = false; J.opts.autojump = true; J.step(5);
    window.__flat = () => { for (let x = 40; x <= 64; x++) for (let z = 64; z <= 80; z++) { for (let y = 24; y <= 30; y++) J.setBlock(x, y, z, B.AIR); J.setBlock(x, 23, z, B.AIR); for (let y = 1; y <= 21; y++) J.setBlock(x, y, z, B.DIRT); J.setBlock(x, 22, z, B.GRASS); } J.setBlock(50, 23, 72, B.BED); };
    window.__put = (x, y, z, yaw) => { const P = J.P; P.x = x; P.y = y; P.z = z; P.vx = P.vy = P.vz = 0; P.yaw = yaw; P.pitch = 0; P.onGround = false; J.input.keys.clear(); J.input.jumpBtn = false; J.input.stick = [0, 0]; J.step(3); };
    // walk west for n frames (stick pushed forward), optionally with Jump held, and report where he was: the highest he got while standing on the bed, and where he ended
    window.__walk = (n, jump) => { const P = J.P; J.input.stick = [0, -1]; J.input.jumpBtn = !!jump; let onBed = 0, top = 0;
      for (let i = 0; i < n; i++) { J.step(1); if (P.onGround && P.x > 50 && P.x < 51 && P.z > 72 && P.z < 73 && P.y > 23.4) { onBed++; top = P.y; } }
      J.input.stick = [0, 0]; J.input.jumpBtn = false; J.step(30); return { onBed, top: +top.toFixed(4), x: +P.x.toFixed(2), y: +P.y.toFixed(4), z: +P.z.toFixed(2), onGround: P.onGround }; };
  });

  // ---- what a bed is
  const info = await ev(() => { const J = window.__jose, d = J.BD[J.B.BED], pos = (n) => J.T[n].join(','), seen = {}, clash = [];
    for (const n of Object.keys(J.T)) { const k = J.T[n].join(','); if (seen[k] && seen[k] !== n && /^bed/.test(n)) clash.push([n, seen[k]]); seen[k] = seen[k] || n; if (/^bed/.test(n)) seen[k] = n; }
    const names = Object.keys(J.T).filter(n => ['bedTop', 'bedSide', 'bedPillow', 'bedIcon'].includes(n)), at = {}; for (const n of Object.keys(J.T)) { const k = J.T[n].join(','); (at[k] = at[k] || []).push(n); }
    const shared = Object.values(at).filter(l => l.length > 1 && l.some(n => /^bed/.test(n)));
    return { low: d.low, opaque: d.opaque, solid: d.solid, shape: d.shape, icon: d.icon, names, shared, pillow: pos('bedPillow'), iconAt: pos('bedIcon') }; });
  check('a bed is 9/16 of a block high, solid, and not a see-through-blocking cube (so the floor under its legs is drawn)', info.low === 9 / 16 && info.solid === true && info.opaque === false && info.shape === 'bed', info);
  check('the bed has its own four pictures (top, side, pillow, hotbar icon) and none shares a place in the picture sheet with another tile', info.names.length === 4 && info.shared.length === 0 && info.icon === 'bedIcon', info);

  // ---- walking into it
  const flat = () => ev(() => window.__flat());
  await flat();
  const blocked = await ev(() => { const J = window.__jose; J.opts.autojump = false; window.__put(53.5, 23, 72.5, -Math.PI / 2); const r = window.__walk(45, false); J.opts.autojump = true; return r; });
  check('without autojump, walking into the bed stops him at its side (it is still in the way from the floor)', blocked.onBed === 0 && blocked.x > 51.2 && blocked.y === 23, blocked);
  const hop = await ev(() => { window.__put(53.5, 23, 72.5, -Math.PI / 2); return window.__walk(70, false); });
  check('with autojump he is not stopped by the bed: he hops it and carries on to the far side, back on the floor (a hop is longer than the one block bed)', hop.x < 49.8 && hop.y === 23 && hop.onGround, hop);
  const jumped = await ev(() => { const J = window.__jose; J.opts.autojump = false; window.__put(52.4, 23, 72.5, -Math.PI / 2); const r = window.__walk(40, true); J.opts.autojump = true; return r; });
  check('with autojump off, Jump while walking at the bed takes him up and over it: he touches down on top of it (y 23.5625) on the way', jumped.onBed > 0 && jumped.top === 23.5625, jumped);
  const drop = await ev(() => { const J = window.__jose, P = J.P; window.__put(50.5, 27, 72.5, 0); let landed = null; for (let i = 0; i < 60 && !landed; i++) { J.step(1); if (P.onGround) landed = { y: P.y, vy: P.vy, frames: i }; } J.step(20); return { landed, y: P.y, onGround: P.onGround }; });
  check('dropping onto the bed lands him on its top (y 23.5625) and he stays there', drop.landed && drop.landed.y === 23.5625 && drop.y === 23.5625 && drop.onGround === true, drop);
  const stand = await ev(() => { const J = window.__jose, P = J.P; window.__put(50.5, 23.5625, 72.5, 0); J.step(30); return { y: P.y, onGround: P.onGround, hitsTop: J.hits(50.5, 23.5625, 72.5), hitsInside: J.hits(50.5, 23.55, 72.5), hitsFloor: J.hits(50.5, 23, 72.5), hitsNext: J.hits(49.6, 23.5625, 72.5) }; });
  check('standing on the bed he rests at 23.5625; one hair lower is inside the bed, the floor beside it is blocked at floor height, a clear spot beside it is free',
    stand.y === 23.5625 && stand.onGround && !stand.hitsTop && stand.hitsInside && stand.hitsFloor && !stand.hitsNext, stand);
  const head = await ev(() => { const J = window.__jose; J.setBlock(50, 24, 72, J.B.BED); const r = { under: J.hits(50.5, 23, 72.5), beside: J.hits(52.5, 23, 72.5) }; J.setBlock(50, 24, 72, J.B.AIR); return r; });
  check('a bed at head height still bumps his head when he is under it (a bed above is not a step)', head.under === true && head.beside === false, head);

  // ---- carrying a bed: dig it up, it goes in the bag, and it can be put down again (here by setting it, the way the game does when it places a block)
  const carry = await ev(() => { const J = window.__jose, B = J.B, before = J.countItem(B.BED);
    window.__put(53.5, 23, 72.5, -Math.PI / 2); J.P.pitch = -.35; J.step(3); const t = J.target, was = t && t.b === B.BED;
    J.breakBlock(50, 23, 72); const after = J.countItem(B.BED), gone = J.get(50, 23, 72) === B.AIR;
    J.setBlock(46, 23, 72, B.BED); J.step(2); return { was, before, after, gone, placed: J.get(46, 23, 72) === B.BED }; });
  check('a bed can still be dug up and put down somewhere else', carry.was && carry.after === carry.before + 1 && carry.gone && carry.placed, carry);

  // ---- sleeping: Use on the bed after 6 pm sleeps until 7 am; before that he is told it is too early
  const sleep = await ev(() => { const J = window.__jose, P = J.P, S = J.S, B = J.B; J.setBlock(50, 23, 72, B.BED); J.selectSlot(0);
    window.__put(52.5, 23, 72.5, -Math.PI / 2); const aim = () => { const e = [P.x, P.y + 1.62, P.z], dx = 50.5 - e[0], dy = 23.3 - e[1], dz = 72.5 - e[2]; P.yaw = Math.atan2(dx, dz); P.pitch = Math.atan2(dy, Math.hypot(dx, dz)); J.step(2); };
    aim(); const aimed = J.target && J.target.b === B.BED;
    S.time = 700; J.placeBlock(); const early = S.sleepT; S.time = 1200; J.placeBlock(); const started = S.sleepT > 0; for (let i = 0; i < 90; i++) J.step(1);
    return { aimed, early, started, time: S.time, wake: S.time % 1440, sleepT: S.sleepT }; });
  check('aiming at the bed sees it; Use at 11:40 am does nothing, Use at 8 pm puts him to sleep and he wakes at about 7 am the next morning',
    sleep.aimed && sleep.early === 0 && sleep.started && sleep.wake >= 420 && sleep.wake < 440 && sleep.time > 1440 && sleep.sleepT === 0, sleep);

  // ---- Jose's own cabin: the bed in the north-west corner is the new low bed and he can hop onto it from the room
  const cabin = await ev(() => { const J = window.__jose, P = J.P, B = J.B; const rnd = Math.random; Math.random = () => .4321; try { J.newWorld(); } finally { Math.random = rnd; }
    J.S.started = true; J.setMode('play'); J.S.time = 600; J.opts.third = false; J.opts.autojump = true; J.step(5);
    const there = J.get(62, 23, 52) === B.BED; window.__put(62.5, 23, 54.5, Math.PI); J.input.stick = [0, -1]; let onBed = 0;
    for (let i = 0; i < 40; i++) { J.step(1); if (P.onGround && P.y > 23.5) onBed++; } J.input.stick = [0, 0]; J.step(20);
    return { there, onBed, y: P.y, z: +P.z.toFixed(2), onGround: P.onGround }; });
  check('the bed in the cabin corner is there, and walking at it from the room puts Jose on top of it, against the north wall', cabin.there && cabin.onBed > 0 && cabin.y === 23.5625 && cabin.onGround, cabin);

  check('no page errors', errs.length === 0, errs.slice(0, 3));
  console.log(`\n${pass} passed, ${fail} failed`);
  await b.close(); process.exit(fail ? 1 : 0);
})();
