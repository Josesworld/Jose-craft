// Climb-out test (bug fix after stage 7): Jose could not get out of water onto a bank, because swimming (Jump held) only lifted him until his knees were
// out of the water, 0.4 of a block short of a bank that is level with the water. Now Jump held in water next to a bank he can reach hops him out (see findBank in 05_play.js).
// Run with: node tests/climb.js   (opens index.html in headless Chrome; prints PASS or FAIL for each check)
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

  // ---- the test field (x 40-64, z 64-80): flat grass (top at y 23) with a water basin in x 56-60, z 70-74 and a bank on its west side (x 55). Kinds of basin:
  //   pondLevel  water cells y 19-22 (surface 23.0), bank top 23.0 (level with the water)       pondHigh  the west bank is one block higher (top 24.0)       pondTall  two blocks higher (25.0: too high)
  //   seaLevel   1 block of water (cell y 18, surface 19.0) over sand, sand bank top 19.0        seaHigh   west bank top 20.0       seaDeep  3 blocks of water (cells y 16-18), level bank
  await ev(() => {
    const J = window.__jose, B = J.B;
    const rnd = Math.random; Math.random = () => .4321; try { J.newWorld(); } finally { Math.random = rnd; }          // the same island every run (the dice are pinned), so the land round the test field never changes
    J.S.started = true; J.setMode('play'); J.S.time = 600; J.opts.third = false; J.opts.autojump = true; J.step(5);
    window.__rig = kind => {
      for (let x = 40; x <= 64; x++) for (let z = 64; z <= 80; z++) { for (let y = 15; y <= 30; y++) J.setBlock(x, y, z, B.AIR); for (let y = 1; y <= 14; y++) J.setBlock(x, y, z, B.STONE); }
      if (kind.startsWith('pond')) {
        for (let x = 40; x <= 64; x++) for (let z = 64; z <= 80; z++) { for (let y = 15; y <= 21; y++) J.setBlock(x, y, z, B.DIRT); J.setBlock(x, 22, z, B.GRASS); }
        for (let x = 56; x <= 60; x++) for (let z = 70; z <= 74; z++) for (let y = 19; y <= 22; y++) J.setBlock(x, y, z, B.WATER);
        if (kind === 'pondHigh' || kind === 'pondTall') for (let x = 40; x <= 55; x++) for (let z = 64; z <= 80; z++) J.setBlock(x, 23, z, B.GRASS);       // the whole west side is one block higher
        if (kind === 'pondTall') for (let x = 40; x <= 55; x++) for (let z = 64; z <= 80; z++) J.setBlock(x, 24, z, B.GRASS);
      } else {
        for (let x = 40; x <= 64; x++) for (let z = 64; z <= 80; z++) for (let y = 15; y <= 17; y++) J.setBlock(x, y, z, B.SAND);
        for (let x = 40; x <= 55; x++) for (let z = 64; z <= 80; z++) { J.setBlock(x, 18, z, B.SAND); if (kind === 'seaHigh') J.setBlock(x, 19, z, B.SAND); }
        for (let x = 56; x <= 64; x++) for (let z = 64; z <= 80; z++) { J.setBlock(x, 18, z, B.WATER); if (kind === 'seaDeep') { J.setBlock(x, 17, z, B.WATER); J.setBlock(x, 16, z, B.WATER); } }
      }
    };
    // put Jose in the water: x, y (his feet), z, the way he faces. Nothing pressed.
    window.__put = (x, y, z, yaw) => { const P = J.P; P.x = x; P.y = y; P.z = z; P.vx = P.vy = P.vz = 0; P.yaw = yaw; P.pitch = 0; P.climb = null; P.onGround = false; J.input.keys.clear(); J.input.jumpBtn = false; J.input.stick = [0, 0]; J.step(3); };
    // what Jose is doing now. standing = on the ground, out of the water, with solid ground under the middle of him (not just the lip of the bank)
    window.__state = () => { const P = J.P, below = J.get(Math.floor(P.x), Math.floor(P.y - .05), Math.floor(P.z));
      return { x: +P.x.toFixed(2), y: +P.y.toFixed(2), z: +P.z.toFixed(2), inWater: P.inWater, standing: P.onGround && !P.inWater && J.BD[below].solid && J.hits(P.x, P.y - .05, P.z), below: J.BD[below].name, climb: !!P.climb }; };
    // a pretend gamepad (the real one is not there in headless Chrome): button A and the left stick
    window.__pad = { connected: true, buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), axes: [0, 0, 0, 0] };
    window.__padOn = (a, up) => { if (a === null) { delete navigator.getGamepads; return; } navigator.getGamepads = () => [window.__pad]; window.__pad.buttons[0] = { pressed: !!a, value: a ? 1 : 0 }; window.__pad.axes = [0, up ? -1 : 0, 0, 0]; };
  });
  const W = -Math.PI / 2, E = Math.PI / 2;                       // yaw: facing west (the bank) or east (away from it)
  // press things for n frames, then let go and let him settle for 40 frames
  const press = (how, n) => ev(([how, n]) => { const J = window.__jose, I = J.input; let seen = false;
    if (how === 'button') I.jumpBtn = true;                                 // the touch Jump button alone
    if (how === 'buttonStick') { I.jumpBtn = true; I.stick = [0, -1]; }     // touch: Jump button and the stick pushed forward
    if (how === 'buttonAway') { I.jumpBtn = true; I.stick = [0, 1]; }       // touch: Jump button and the stick pushed backwards
    if (how === 'pad') window.__padOn(true, false); if (how === 'padStick') window.__padOn(true, true);
    for (let i = 0; i < n; i++) { J.step(1); if (J.P.climb) seen = true; }
    I.jumpBtn = false; I.stick = [0, 0]; window.__padOn(null); J.step(40); return Object.assign(window.__state(), { climbSeen: seen }); }, [how, n]);
  // the same with real keyboard keys (the page's own key handler)
  const keys = async (list, n) => { await ev(() => 0); for (const k of list) await p.keyboard.down(k); const r = await ev(n => { const J = window.__jose; let seen = false; for (let i = 0; i < n; i++) { J.step(1); if (J.P.climb) seen = true; } return seen; }, n);
    for (const k of list) await p.keyboard.up(k); return ev(seen => { const J = window.__jose; J.step(40); return Object.assign(window.__state(), { climbSeen: seen }); }, r); };
  const trial = async (kind, y, yaw, how, n = 60, z = 72.5, x = 56.5) => { await ev(([kind, x, y, z, yaw]) => { window.__rig(kind); window.__put(x, y, z, yaw); }, [kind, x, y, z, yaw]); return Array.isArray(how) ? keys(how, n) : press(how, n); };

  // ---- 0. the cause: swimming alone stops 0.4 of a block short of the bank
  const base = await ev(() => { const J = window.__jose; return { ok: typeof J.findBank === 'function', reach: J.CLIMB_REACH, air: J.B.AIR }; });
  check('the climb-out helper is there (findBank, reach 1.7 blocks)', base.ok && base.reach === 1.7 && base.air === 0, base);
  const none = await ev(() => { const J = window.__jose; window.__rig('pondLevel'); window.__put(58.5, 22, 72.5, 0); return J.findBank(1, 0, false); });
  check('in open water, 2.5 blocks from any bank, there is nothing to climb onto', none === null, none);
  const near = await ev(() => { const J = window.__jose; window.__rig('pondLevel'); window.__put(56.5, 22, 72.5, -Math.PI / 2); return J.findBank(-1, 0, true); });
  check('next to a level bank the helper finds the bank top (y 23) with the middle of Jose on the ground', near && near.y === 23 && near.x < 56 && near.x > 55, near);

  // ---- 1. a pond with a level bank (the bank top is level with the water surface)
  let r = await trial('pondLevel', 22.2, W, 'button');
  check('pond, bank level with the water: Jump button alone, facing the bank, gets Jose out', r.standing && r.y === 23 && r.x < 56 && r.climbSeen, r);
  r = await trial('pondLevel', 22.2, W, 'buttonStick');
  check('pond, level bank: Jump button with the stick pushed at the bank gets him out and he walks on', r.standing && r.x < 54 && r.y === 23, r);
  r = await trial('pondLevel', 22.2, E, 'button');
  check('pond, level bank: Jump alone while looking away from the bank still gets him out', r.standing && r.x < 56 && r.y === 23, r);
  r = await trial('pondLevel', 19, W, 'button', 90);
  check('pond: holding Jump from the bottom (3 blocks down) swims up and then hops out', r.standing && r.x < 56 && r.y === 23, r);
  r = await trial('pondLevel', 22.2, W, ['Space']);
  check('pond, level bank: the Space key (real key press) gets him out', r.standing && r.x < 56 && r.y === 23, r);

  // ---- 2. a pond whose bank is one block higher than the water
  r = await trial('pondHigh', 22.2, W, ['Space', 'KeyW'], 30);
  check('pond, bank one block higher: Space and W get him out on top of it (y 24)', r.standing && r.y === 24 && r.x < 56, r);
  r = await trial('pondHigh', 22.2, W, 'button');
  check('pond, bank one block higher: Jump button alone gets him out (y 24)', r.standing && r.y === 24 && r.x < 56, r);
  r = await trial('pondHigh', 22.2, W, 'padStick', 30);
  check('pond, bank one block higher: gamepad A with the left stick forward gets him out (y 24)', r.standing && r.y === 24 && r.x < 55.5, r);
  r = await trial('pondLevel', 22.2, E, 'pad');
  check('pond, level bank: gamepad A alone gets him out', r.standing && r.y === 23 && r.x < 56, r);
  r = await trial('pondTall', 22.2, W, 'buttonStick', 90);
  check('a bank two blocks higher is too high: Jose stays in the water (no hop is started)', r.inWater && r.x > 55.9 && !r.climbSeen, r);

  // ---- 3. the sea shore
  r = await trial('seaLevel', 18, W, 'button');
  check('sea, level shore, standing on the bottom in 1 block of water: Jump gets him out (y 19)', r.standing && r.y === 19 && r.x < 56, r);
  r = await trial('seaHigh', 18, W, 'button');
  check('sea, shore one block higher than the water: Jump gets him out (y 20)', r.standing && r.y === 20 && r.x < 56, r);
  r = await trial('seaHigh', 18, W, 'buttonStick');
  check('sea, shore one block higher: Jump button with the stick gets him out and he walks on', r.standing && r.y === 20 && r.x < 54, r);
  r = await trial('seaDeep', 16, W, 'buttonStick', 90);
  check('sea, 3 blocks deep: holding Jump swims up and hops onto the level shore', r.standing && r.y === 19 && r.x < 54, r);
  r = await trial('seaDeep', 16, E, 'pad', 90, 72.5, 57.2);
  check('sea, 3 blocks deep and 1.2 blocks from the shore, looking away: gamepad A alone still gets him out onto it', r.standing && r.y === 19 && r.x < 56, r);

  // ---- 4. things that must stay the same
  const away = await trial('pondLevel', 22.2, W, 'buttonAway', 20);
  check('pushing the stick away from the bank with Jump held swims away from it (no hop back onto the bank)', away.x > 57.2 && away.climb === false && !away.climbSeen, away);
  const swim = await ev(() => { const J = window.__jose, P = J.P; window.__rig('pondLevel'); window.__put(58.5, 21, 72.5, -Math.PI / 2); J.input.jumpBtn = true; let lo = 99, hi = 0, climb = false, wet = 0;
    for (let i = 0; i < 90; i++) { J.step(1); lo = Math.min(lo, i > 30 ? P.y : 99); hi = Math.max(hi, P.y); climb = climb || !!P.climb; if (P.inWater) wet++; }
    J.input.jumpBtn = false; for (let i = 0; i < 90; i++) J.step(1); return { lo: +lo.toFixed(2), hi: +hi.toFixed(2), climb, wet, sunk: +P.y.toFixed(2), sunkWater: P.inWater }; });
  check('swimming in open water is as before: Jump holds him at the surface (about 22.6), no hop, and letting go sinks him to the bottom (y 19)', swim.lo > 22.3 && swim.hi < 22.95 && !swim.climb && swim.wet > 40 && swim.sunk < 19.1 && swim.sunkWater, swim);
  const land = await ev(() => { const J = window.__jose, P = J.P; window.__rig('pondLevel'); window.__put(52.5, 23, 72.5, -Math.PI / 2); for (let i = 0; i < 20; i++) J.step(1); let hi = 0; J.input.jumpBtn = true; for (let i = 0; i < 40; i++) { J.step(1); hi = Math.max(hi, P.y); } J.input.jumpBtn = false; return { hi: +hi.toFixed(2), climb: !!P.climb }; });
  check('a jump on dry land is as before (about 1.5 blocks high in this frame rate) and starts no climb', land.hi > 24.4 && land.hi < 24.7 && !land.climb, land);
  const stepUp = await ev(() => { const J = window.__jose, P = J.P; window.__rig('pondLevel'); J.setBlock(52, 23, 72, J.B.GRASS); window.__put(54.5, 23, 72.5, -Math.PI / 2); J.input.stick = [0, -1]; let hi = 0; for (let i = 0; i < 40; i++) { J.step(1); hi = Math.max(hi, P.y); } J.input.stick = [0, 0]; return { hi: +hi.toFixed(2) }; });
  check('auto-jump over a one block step on dry land still works (walks up onto a block one higher)', stepUp.hi >= 24, stepUp);

  // ---- 5. the winter ice
  const ice = await ev(() => { const J = window.__jose, P = J.P; window.__rig('pondLevel'); J.setIce(true); const n = J.get(57, 22, 72) === J.B.ICE; window.__put(56.5, 20, 72.5, -Math.PI / 2); J.input.jumpBtn = true; J.input.stick = [0, -1]; let hi = 0, seen = false;
    for (let i = 0; i < 90; i++) { J.step(1); hi = Math.max(hi, P.y); if (P.climb) seen = true; } J.input.jumpBtn = false; J.input.stick = [0, 0]; return { frozen: n, hi: +hi.toFixed(2), seen, still: J.get(56, 22, 72) === J.B.ICE, x: +P.x.toFixed(2) }; });
  check('under the pond ice Jose cannot swim up through it, and no hop is started', ice.frozen && ice.hi < 20.3 && !ice.seen && ice.still, ice);
  const hole = await ev(() => { const J = window.__jose, P = J.P; window.__rig('pondLevel'); J.setIce(true); J.breakBlock(57, 22, 72); const w = J.get(57, 22, 72) === J.B.WATER;
    window.__put(57.5, 22.2, 72.5, -Math.PI / 2); J.input.jumpBtn = true; for (let i = 0; i < 60; i++) J.step(1); J.input.jumpBtn = false; J.step(40); return Object.assign(window.__state(), { hole: w }); });
  check('a hole dug in the ice: Jose in the hole holding Jump climbs out onto the ice', hole.hole && hole.standing && hole.y === 23 && hole.below === 'Ice', hole);
  const walkIce = await ev(() => { const J = window.__jose, P = J.P; window.__rig('pondLevel'); J.setIce(true); window.__put(56.7, 23, 72.5, Math.PI / 2); for (let i = 0; i < 10; i++) J.step(1); J.input.stick = [0, -1]; let wet = 0, lo = 99, hi = 0;
    for (let i = 0; i < 40; i++) { J.step(1); if (P.inWater) wet++; lo = Math.min(lo, P.y); hi = Math.max(hi, P.y); } J.input.stick = [0, 0]; return { wet, lo: +lo.toFixed(2), hi: +hi.toFixed(2), x: +P.x.toFixed(2) }; });
  check('walking right across the frozen pond is as before (on the ice the whole way, never in the water, no hop)', walkIce.wet === 0 && walkIce.lo >= 22.99 && walkIce.hi < 23.01 && walkIce.x > 60.5, walkIce);

  // ---- 6. the fishing rod
  const rod = await ev(() => { const J = window.__jose, P = J.P; window.__rig('pondLevel'); J.inv.fill(null); J.addItem(J.ROD, 1); J.selectSlot(0); J.S.fish = null; J.setSeason(0, 2);
    window.__put(58.5, 22.2, 72.5, 0); J.step(2); const aim = (x, y, z) => { const e = [P.x, P.y + 1.62, P.z], dx = x - e[0], dy = y - e[1], dz = z - e[2]; P.yaw = Math.atan2(dx, dz); P.pitch = Math.atan2(dy, Math.hypot(dx, dz)); J.step(2); };
    aim(58.5, 22.5, 74.5); J.placeBlock(); const inWaterCast = !!J.S.fish; J.S.fish = null;                       // in the water: no cast
    window.__put(56.5, 22.2, 72.5, -Math.PI / 2); J.input.jumpBtn = true; for (let i = 0; i < 60; i++) J.step(1); J.input.jumpBtn = false; J.step(40);   // climb out
    const out = window.__state(); P.x = 55.5; P.z = 72.5; P.y = 23; P.vx = P.vz = 0; J.step(3); aim(58.5, 22.6, 72.5); J.placeBlock(); const cast = J.S.fish ? { sea: J.S.fish.sea, phase: J.S.fish.phase } : null; J.S.fish = null;
    return { inWaterCast, out, cast }; });
  check('the fishing rod: no cast from inside the water, then after climbing out it casts into the pond', !rod.inWaterCast && rod.out.standing && rod.cast && rod.cast.sea === false && rod.cast.phase === 0, rod);

  // ---- 7. the game's own pond and sea shores (a world made with a fixed dice roll so every run is the same)
  const world = await ev(() => { const J = window.__jose, B = J.B; const rnd = Math.random; Math.random = () => .4321; try { J.newWorld(); } finally { Math.random = rnd; } J.setMode('play'); J.S.time = 600; J.setSeason(0, 2); J.step(5);
    const SEA = J.SEA, solid = (x, y, z) => J.BD[J.get(x, y, z)].solid, air3 = (x, y, z) => [0, 1, 2].every(k => J.get(x, y + k, z) === B.AIR);
    const out = { sea: [], pond: [], spots: {} }, taken = []; const far = (x, z) => taken.every(t => Math.hypot(t[0] - x, t[1] - z) > 3);
    // natural sea shore: a water cell at sea level with a free column above it, next to a land column whose top is level with the water (top 19) or one block higher (top 20)
    for (const lvl of ['level', 'high']) { out.spots[lvl] = [];
      for (let x = 2; x < 126 && out.spots[lvl].length < 8; x++) for (let z = 2; z < 126 && out.spots[lvl].length < 8; z++) {
        if (J.get(x, SEA, z) !== B.WATER || !air3(x, SEA + 1, z) || !far(x, z) || Math.hypot(x - 74, z - 67) < 9) continue;
        for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, nz = z + dz, top = lvl === 'level' ? SEA : SEA + 1;
          if (solid(nx, top, nz) && air3(nx, top + 1, nz) && !solid(nx, top + 1, nz) && J.get(nx, top, nz) !== B.WATER && (lvl === 'level' || solid(nx, SEA, nz))) {
            let y = SEA; while (J.get(x, y - 1, z) === B.WATER) y--; if (y < SEA - 3) continue; out.spots[lvl].push([x, y, z, dx, dz]); taken.push([x, z]); break; } } } }
    return out; });
  // how: 'away' = Jump alone, looking away from the shore. 'facing' = Jump alone, looking at it. 'toward' = looking at the shore with the stick pushed at it. The spot [x, y, z, dx, dz]: a water cell on the bottom (y), and the shore is at (+dx, +dz).
  const shoreTry = async (list, how) => { const res = []; for (const [x, y, z, dx, dz] of list) res.push(await ev(([x, y, z, dx, dz, how]) => { window.__put(x + .5, y, z + .5, how === 'away' ? Math.atan2(-dx, -dz) : Math.atan2(dx, dz)); const J = window.__jose, I = J.input; I.jumpBtn = true; if (how === 'toward') I.stick = [0, -1]; let seen = false;
    for (let i = 0; i < 120; i++) { J.step(1); if (J.P.climb) seen = true; if (J.P.onGround && !J.P.inWater && J.P.climb === null && seen) break; } I.jumpBtn = false; I.stick = [0, 0]; J.step(40); return Object.assign(window.__state(), { at: [x, y, z], seen }); }, [x, y, z, dx, dz, how])); return res; };
  check('the generated island has natural sea shores of both kinds to try (at least 5 level with the water, at least 5 one block higher; up to 8 of each are used)', world.spots.level.length >= 5 && world.spots.high.length >= 5, { level: world.spots.level.length, high: world.spots.high.length });
  let rs = await shoreTry(world.spots.level, 'away');
  check('every natural sea shore found that is level with the water: Jump alone, looking away from the shore, gets Jose out', rs.length === world.spots.level.length && rs.every(s => s.standing), rs.filter(s => !s.standing));
  rs = await shoreTry(world.spots.high, 'away');
  check('every natural sea shore found that is one block higher than the water: Jump alone gets Jose out', rs.length === world.spots.high.length && rs.every(s => s.standing), rs.filter(s => !s.standing));
  rs = await shoreTry(world.spots.level.concat(world.spots.high), 'toward');
  check('the same shores with the stick pushed at the shore and Jump held: out every time', rs.length === world.spots.level.length + world.spots.high.length && rs.every(s => s.standing), rs.filter(s => !s.standing));
  const pond = await ev(() => { const J = window.__jose, B = J.B, out = [];     // the pond at (74, 67): from the middle, walk west, east, north and south to its last water cell
    for (const [dx, dz] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) { let x = 74, z = 67; while (J.get(x + dx, 22, z + dz) === B.WATER) { x += dx; z += dz; } out.push([x, z, dx, dz, J.get(x + dx, 22, z + dz), J.get(x + dx, 23, z + dz)]); }
    return out; });
  check('the generated pond has water cells on all four sides next to a bank', pond.length === 4 && pond.every(q => q[4] !== 0 && q[5] === 0), pond);
  const pr = (await shoreTry(pond.map(q => [q[0], 22, q[1], q[2], q[3]]), 'facing')).concat(await shoreTry(pond.map(q => [q[0], 22, q[1], q[2], q[3]]), 'toward'));
  check('the generated pond, all four edges, with Jump alone and with Jump and the stick: Jose gets out onto the bank (y 23) every time (8 tries)', pr.length === 8 && pr.every(s => s.standing && s.y === 23), pr.filter(s => !(s.standing && s.y === 23)));

  console.log('\nerrors:', errs.length ? errs : 'none'); check('no page errors', errs.length === 0);
  console.log(`\n${pass} passed, ${fail} failed`);
  await b.close(); process.exit(fail ? 1 : 0);
})().catch(e => { console.error('TEST CRASH', e); process.exit(2); });
