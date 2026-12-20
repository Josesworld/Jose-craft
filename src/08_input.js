
// ------------------------------------------------------------------ keyboard and mouse
let locked = false, lockWorked = false, dragMode = false, lastTouch = 0;
const drag = { x: 0, y: 0, moved: false };
function look(dx, dy, k) { k = (k || .0026) * opts.sens; P.yaw -= dx * k; P.pitch = clamp(P.pitch - dy * k, -1.5, 1.5); }
function lockPointer() { if (isTouchUI() || dragMode || locked || !cv.requestPointerLock) return; try { const p = cv.requestPointerLock(); if (p && p.catch) p.catch(lockFail); } catch (e) { lockFail(); } }
function lockFail() { if (!lockWorked && !dragMode) { dragMode = true; toast('Hold a mouse button and drag to look around.'); } updateClickHint(); }
function updateClickHint() { $('clickHint').style.display = S.mode === 'play' && !locked && !dragMode && !isTouchUI() && !padSeen ? 'block' : 'none'; }
document.addEventListener('pointerlockchange', () => { locked = document.pointerLockElement === cv; if (locked && S.mode !== 'play') { document.exitPointerLock(); return; }   // a screen opened while the mouse was being captured: let go of it
  if (locked) lockWorked = true; else { input.mouseDig = false; input.useHeld = false; if (S.mode === 'play') setMode('menu'); } updateClickHint(); });
document.addEventListener('pointerlockerror', lockFail);
addEventListener('keydown', e => {
  if (e.target && e.target.tagName === 'INPUT') return; const c = e.code;
  if (S.mode === 'play') {
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(c)) e.preventDefault();
    input.keys.add(c);
    if (c.startsWith('Digit')) { const n = +c.slice(5); if (n >= 1 && n <= 9) selectSlot(n - 1); }
    else if (c === 'KeyE' || c === 'KeyI') setMode('bag'); else if (c === 'KeyC' && !e.repeat) openCraft(false); else if (c === 'KeyV' && !e.repeat) toggleView(); else if (c === 'KeyF' && !e.repeat) placeBlock(); else if (c === 'Escape' || c === 'KeyP') setMode('menu');
  } else if (S.mode === 'bag' || S.mode === 'chest' || S.mode === 'market' || S.mode === 'machine' || S.mode === 'ship' || S.mode === 'barn') { if (c === 'KeyE' || c === 'KeyI' || c === 'Escape') setMode('play'); }
  else if (S.mode === 'craft') { if (c === 'KeyE' || c === 'KeyI' || c === 'KeyC' || c === 'Escape') setMode('play'); }
  else if (S.mode === 'menu') { if (c === 'Escape') setMode('play'); }
  else if (S.mode === 'help') { if (c === 'Escape') setMode(S.back || 'title'); }
});
addEventListener('keyup', e => input.keys.delete(e.code));
addEventListener('blur', () => { input.keys.clear(); input.mouseDig = false; input.useHeld = false; });
cv.addEventListener('mousedown', e => {
  if (Date.now() - lastTouch < 800 || S.mode !== 'play') return; audio(); document.body.classList.remove('touch');
  if (!locked && !dragMode) { lockPointer(); return; }
  if (e.button === 0) { input.mouseDig = true; drag.x = e.clientX; drag.y = e.clientY; drag.moved = false; } else if (e.button === 2) { placeBlock(); input.useHeld = true; useCool = .35; }
});
addEventListener('mouseup', e => { if (e.button === 0) input.mouseDig = false; else if (e.button === 2) input.useHeld = false; });
addEventListener('mousemove', e => {
  if (S.mode !== 'play' || Date.now() - lastTouch < 800) return;
  if (locked) look(e.movementX, e.movementY);
  else if (dragMode && e.buttons) { if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 6) { drag.moved = true; input.mouseDig = false; } if (drag.moved) look(e.movementX, e.movementY, .004); }
});
cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('wheel', e => { if (S.mode === 'play') { e.preventDefault(); selectSlot(sel + (e.deltaY > 0 ? 1 : -1)); } }, { passive: false });

// ------------------------------------------------------------------ touch: floating stick on the left, drag to look on the right
const tp = { stick: null, look: null, sx: 0, sy: 0, lx: 0, ly: 0 };
const stickEl = $('stick'), knob = $('knob');
function restStick() { stickEl.style.left = Math.max(90, innerWidth * .13) + 'px'; stickEl.style.top = (innerHeight - 190) + 'px'; knob.style.transform = ''; stickEl.classList.remove('on'); }
cv.addEventListener('pointerdown', e => {
  if (e.pointerType === 'mouse') return; lastTouch = Date.now(); if (!isTouchUI()) { document.body.classList.add('touch'); resize(); restStick(); updateClickHint(); }
  if (S.mode !== 'play') return; e.preventDefault(); audio();
  if (e.clientX < innerWidth * .42 && tp.stick === null) { tp.stick = e.pointerId; tp.sx = e.clientX; tp.sy = e.clientY; stickEl.style.left = e.clientX + 'px'; stickEl.style.top = e.clientY + 'px'; stickEl.classList.add('on'); }
  else if (tp.look === null) { tp.look = e.pointerId; tp.lx = e.clientX; tp.ly = e.clientY; }
  try { cv.setPointerCapture(e.pointerId); } catch (_) {}
});
cv.addEventListener('pointermove', e => {
  if (e.pointerType === 'mouse') return;
  if (e.pointerId === tp.stick) { let dx = e.clientX - tp.sx, dy = e.clientY - tp.sy; const R = 52, d = Math.hypot(dx, dy); if (d > R) { dx *= R / d; dy *= R / d; } input.stick = [dx / R, dy / R]; knob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)'; }
  else if (e.pointerId === tp.look) { look(e.clientX - tp.lx, e.clientY - tp.ly, .0055); tp.lx = e.clientX; tp.ly = e.clientY; }
});
const tEnd = e => { if (e.pointerId === tp.stick) { tp.stick = null; input.stick = [0, 0]; restStick(); } if (e.pointerId === tp.look) tp.look = null; };
cv.addEventListener('pointerup', tEnd); cv.addEventListener('pointercancel', tEnd);
function holdBtn(id, on, off) {
  const el = $(id);
  el.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); lastTouch = Date.now(); audio(); el.classList.add('on'); on(); try { el.setPointerCapture(e.pointerId); } catch (_) {} });
  const up = () => { if (!el.classList.contains('on')) return; el.classList.remove('on'); if (off) off(); };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('lostpointercapture', up);
}
holdBtn('tJump', () => { input.jumpBtn = true; input.jumpEnd = false; input.jumpSeen = false; }, () => { if (input.jumpSeen) input.jumpBtn = false; else input.jumpEnd = true; });   // a tap shorter than one frame is kept until the game has looked at it once (updatePlayer)
holdBtn('tDig', () => input.digBtn = true, () => input.digBtn = false);
holdBtn('tPlace', () => { if (S.mode === 'play') { placeBlock(); input.useHeld = true; useCool = .35; } }, () => input.useHeld = false);
holdBtn('tBag', () => setMode('bag')); holdBtn('tView', toggleView); holdBtn('tMenu', () => setMode('menu'));

// ------------------------------------------------------------------ gamepad
const padPrev = []; let padFocus = 0, padSeen = false, padBlocked = false;
function focusables() { const o = document.querySelector('.ov.open'); return o ? [...o.querySelectorAll('button,input[type=range]')].filter(el => !el.hidden && el.offsetParent !== null) : []; }
function updatePadFocus() { document.querySelectorAll('.pf').forEach(e => e.classList.remove('pf')); const f = focusables(); if (f[padFocus]) { f[padFocus].classList.add('pf'); f[padFocus].scrollIntoView({ block: 'nearest' }); } }
function pollPad(dt) {
  // Some phone previews and embedded pages forbid gamepads and throw; if that happens, stop asking (otherwise the whole frame fails and the screen stays black)
  let list = []; if (!padBlocked && navigator.getGamepads) { try { list = navigator.getGamepads() || []; } catch (e) { padBlocked = true; } } let gp = null; for (const p of list) if (p && p.connected) { gp = p; break; }
  if (!gp) { input.pad = [0, 0]; input.padJump = input.padDig = input.padSprint = input.padUse = false; return; }
  const dz = v => Math.abs(v) < .16 ? 0 : (v - Math.sign(v) * .16) / .84;
  const now = gp.buttons.map(b => !!(b && (b.pressed || b.value > .35))), edge = i => now[i] && !padPrev[i];
  if (!padSeen && now.some(Boolean)) { padSeen = true; updateClickHint(); if (S.mode !== 'play') updatePadFocus(); }
  if (S.mode === 'play') {
    input.pad = [dz(gp.axes[0] || 0), dz(gp.axes[1] || 0)]; look(dz(gp.axes[2] || 0) * 2.8 * dt / .0026, dz(gp.axes[3] || 0) * 2.2 * dt / .0026);
    input.padJump = !!now[0]; input.padDig = !!now[7]; input.padSprint = !!now[10]; input.padUse = !!now[6];
    if (edge(6)) { placeBlock(); useCool = .35; } if (edge(4)) selectSlot(sel - 1); if (edge(5)) selectSlot(sel + 1); if (edge(3)) toggleView();
    if (edge(2)) setMode('bag'); else if (edge(9) || edge(8)) setMode('menu');
  } else {
    input.pad = [0, 0]; input.padJump = input.padDig = input.padUse = false;
    const f = focusables();
    if (f.length) { padFocus = clamp(padFocus, 0, f.length - 1); const cur = f[padFocus], slot = cur && cur.dataset.slot != null; let mv = 0;
      if (edge(12)) mv = slot ? -9 : -1; if (edge(13)) mv = slot ? 9 : 1; if (edge(14)) mv = -1; if (edge(15)) mv = 1;
      if (mv) { if (cur && cur.type === 'range' && (edge(14) || edge(15))) { cur.value = +cur.value + (edge(15) ? .1 : -.1); cur.dispatchEvent(new Event('input')); } else padFocus = clamp(padFocus + mv, 0, f.length - 1); updatePadFocus(); }
      if (edge(0) && cur) cur.click(); }
    if (edge(1) || edge(9) || ((S.mode === 'bag' || S.mode === 'chest') && edge(2))) { if (S.mode === 'bag' || S.mode === 'menu' || S.mode === 'craft' || S.mode === 'chest' || S.mode === 'market' || S.mode === 'machine' || S.mode === 'ship' || S.mode === 'barn') setMode('play'); else if (S.mode === 'help') setMode(S.back || 'title'); }
  }
  for (let i = 0; i < now.length; i++) padPrev[i] = now[i];
}
addEventListener('gamepadconnected', () => toast('Gamepad connected. Press Start for the menu.', 3));

// ------------------------------------------------------------------ main loop
function resize() { const dpr = Math.min(devicePixelRatio || 1, isTouchUI() ? 1.5 : 2); cv.width = Math.round(innerWidth * dpr); cv.height = Math.round(innerHeight * dpr); S.dpr = dpr; restStick(); }
addEventListener('resize', resize);
let last = performance.now(), tt = 0, growAcc = 0, saveAcc = 0, hudAcc = 0, aimShown = '';
function step(dt) {
  tt += dt; pollPad(dt);
  if (S.mode === 'play') {
    S.time += dt * 2;                      // 2 game minutes a second: a day is 12 minutes
    checkNewDay(); sleepTick(dt);          // crops grow and the weather changes at midnight
    updatePlayer(dt); computeCam(tt);
    S.target = raycast(S.eye[0], S.eye[1], S.eye[2], S.dir[0], S.dir[1], S.dir[2], 5);
    useCool -= dt; if ((input.useHeld || input.padUse) && useCool <= 0 && inv[sel] && (inv[sel].id === HOE || inv[sel].id === CAN)) { placeBlock(); useCool = .2; }   // hold to keep tilling or watering
    updateDig(dt); waterTick(dt); decayTick(dt); lightTick(); entTick(dt); animalTick(dt); npcTick(dt); fishTick(dt); animJose(dt);
    const aim = aimText(); if (aim !== aimShown) { aimShown = aim; $('aim').textContent = aim; }
    growAcc += dt; if (growAcc >= .5) { growTick(growAcc); growAcc = 0; }
    saveAcc += dt; if (saveAcc > 40) { saveAcc = 0; save(); }
  } else computeCam(tt);
  testTopUp(); partTick(dt); rebuildDirty(S.mode === 'play' ? 4 : 64);
  hudAcc += dt; if (hudAcc > .25) { hudAcc = 0; $('clockT').textContent = clockText(); $('clockS').textContent = clockSub(); $('wet').style.display = S.camWet && S.mode === 'play' ? 'block' : 'none'; updateCoinHud(); }
}
function frame(now) { requestAnimationFrame(frame); const dt = Math.min(.1, (now - last) / 1000); last = now; step(dt); render(tt); }
// for testing: window.__jose lets a test drive the game without a screen
window.__jose = { S, P, B, get, setBlock, get inv() { return inv; }, step: n => { for (let i = 0; i < n; i++) step(1 / 30); render(tt); }, setMode, input, opts, active, newWorld, placeBlock, selectSlot, addItem, get target() { return S.target; },
  crops, CROPS, HOE, CAN, SEED0, VEG0, idx, rainHere, newDay, checkNewDay, snapshot, applySave, atlas, giveStarterKit,
  ITEMS, BD, RECIPES, STICK, BAR, AXE, PICK, SHOVEL, COAL, craft, whyNot, countItem, openCraft, openChest, chests, torches, light, lightAt, lightTick, rebuildLighting, toolMult, canMax, chunks, buildChunk, ents, dig, world: () => world,
  animals, ANI, SELL, HAY, EGG, MILK, SBAR, GBAR, ANIMAL0, LEVEL_NAMES, LEVEL_R, toolAt, sellItem, sellEverything, buySeed, buyHay, buyAnimal, placeAnimal, liftAnimal, openMarket, animalUse, animalTick, animalHits, pickAnimal, animalsNewDay,
  toggleGate, wtFor, takeItem, upgradeStage4, addDeepOres, setTest, testTopUp, skipDays, skipDay, skipSeason, goHome, TEST_CASH,
  SEASONS, SEASON_LEN, GROW_DAYS, calOf, calNow, seasonDate, seasonSync, setIce, changeSeason, seedOf, vegOf, cropOfSeed, cropOfVeg, plantWhy, rainWaters, MACH, machines, loadMachine, collectMachine, openMachine, renderMachine, machReady, machMakes, machTakes, isMachine, WINE0, JAM0, CHEESE, upgradeStage5, SEA, rainVB,
  T, cropTileName, breakBlock, waterInSight, machineAim, aimText, clockText, clockSub, grassDrop, xyzOf, spillMachine, machinesNewDay, seasonLook, hits, itemName,
  FERT, WOOL, TRUFFLE, FERT_PRICE, BAG_STEPS, BIRTH_CHANCE, GROW_NIGHTS, MAX_ANIMALS, ship, shipCount, shipValue, shipPut, shipPutAll, shipTake, shipPay, openShip, renderShip, fertUse, buyFert, bagStep, buyBag, upgradeCoins, upgradeRecipes, buyToolUpgrade,
  upgradeStage6, animalOfItem, nearFurnace, nearBench, renderMarket, renderCraft, get births() { return births; }, upTo, recipeTitle, newAnimal,
  ROD, CLOTH, FLOUR, FISH0, FISH, FISH_WAIT, BITE_WINDOW, SHIP_BONUS, MILL_CROPS, BARNS, isBarnB, barns, barnAnimals, barnTotal, animalTotal, barnPut, barnFeed, barnCollect, barnTake, barnUse, barnAim, barnsNewDay, spillBarn, renderBarn, upgradeStage7,
  waterAim, rodUse, fishTick, fishCatch, pickFish, fishLine, shipPrice, findBank, CLIMB_REACH,
  WX, WZ, FX, ISL, GROUND, BRIDGE_Z, eastH, coastX, colTop, bridgeEnds, addEast, upgradeStage8, goTown, TOWN, NPCS, PEOPLE, spawnNpcs, standY, pickNpc, npcUse, npcTick, SIGNS, signAlive, townNotice, layoutTown, SIGN_WALL,
  setSeason: (si, day) => { S.cal0 = S.lastDay - (si * SEASON_LEN + (day || 1) - 1); seasonSync(); }, get money() { return S.money; }, set money(v) { S.money = v; updateCoinHud(); } };

// ------------------------------------------------------------------ start
if (matchMedia('(pointer: coarse)').matches) document.body.classList.add('touch');
resize();
function start(d) {
  let loaded = false;
  try { if (d && d.world) { applySave(d); loaded = true; } } catch (e) { loaded = false; }
  if (!loaded) try { const s = localStorage.getItem(SAVE_KEY); if (s) { applySave(JSON.parse(s)); loaded = true; } } catch (e) { loaded = false; }
  if (!loaded) { S.seed = (Math.random() * 1e9) | 0; S.spawn = generate(S.seed); [P.x, P.y, P.z] = S.spawn; giveStarterKit(); resetWorldState(); }
  if (loaded) { $('bPlay').textContent = 'Continue'; $('bNew').hidden = false; }
  renderHotbar(); syncMenu(); setMode('title');
  try { window.claude && window.claude.hot && window.claude.hot.snapshot(() => S.started ? snapshot() : {}); } catch (e) {}
}
const hot = window.claude && window.claude.hot;
if (hot && hot.ready) hot.ready(start); else start(hot && hot.data || {});
requestAnimationFrame(frame);
})();
