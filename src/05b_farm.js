
// ------------------------------------------------------------------ stage 2: farming rules
// Hoe turns grass or dirt into tilled soil. Seeds go on tilled soil. The watering can wets the soil.
// Overnight (at midnight, or when Jose sleeps) every crop on wet soil grows one day, then the soil dries out.
const crops = new Map();            // block index -> { t: crop number, d: days it has grown }
let useCool = 0, lastHint = '', lastHintT = 0;
const isSeed = id => cropOfSeed(id) >= 0;
const isVeg = id => cropOfVeg(id) >= 0;
const isFarm = b => b === B.FARM_DRY || b === B.FARM_WET;
const xyzOf = i => { const y = i % WY, xz = (i - y) / WY, z = xz % WZ; return [(xz - z) / WZ, y, z]; };
function hint(msg) { const now = performance.now(); if (msg === lastHint && now - lastHintT < 2500) return; lastHint = msg; lastHintT = now; toast(msg, 3.2); }
const canMax = s => CAN_MAX * (1 + ((s && s.lvl) | 0));                       // 20 splashes, 40 for a copper can
const itemLabel = s => s.lvl > 0 ? LEVEL_NAMES[s.lvl] + ' ' + itemName(s.id).toLowerCase() : itemName(s.id);   // "Copper hoe"
function slotLabel(s) { return itemLabel(s) + (s.w != null ? ' (' + s.w + '/' + canMax(s) + ' water)' : s.n > 1 ? ' \u00d7' + s.n : ''); }

// ---- crops
const cropReady = c => c.d >= CROPS[c.t].days;
function cropStage(c) { return cropReady(c) ? 3 : Math.min(2, Math.floor(c.d / CROPS[c.t].days * 3)); }
function cropTileAt(i) { const c = crops.get(i); return c ? cropTileName(c.t, cropStage(c)) : cropTileName(0, 0); }
// ripe crops come off in a moment; unripe ones need a long hold, so a held button can't pull up a young plant by accident
function cropHard(x, y, z) { const c = crops.get(idx(x, y, z)); return !c || cropReady(c) ? .12 : 1.1; }
function seedBack(ci, x, y, z) { giveOrDrop(seedOf(ci), 1, x + .5, y + .5, z + .5); }
function digCrop(x, y, z) {                                   // Jose digs at the plant itself
  const i = idx(x, y, z), c = crops.get(i);
  spawnParticles(x, y, z, B.LEAVES, 6); digSound(B.LEAVES, true);
  if (!c) { setBlock(x, y, z, B.AIR); return; }
  const cr = CROPS[c.t];
  if (cropReady(c)) {
    giveOrDrop(vegOf(c.t), 1, x + .5, y + .5, z + .5); if (Math.random() < .25) seedBack(c.t, x, y, z); pickupSound();     // seeds can be bought now, so fewer come back for free
    if (cr.regrow) { c.d = cr.days - cr.regrow; markDirty(x, z); hint(cr.name + ' plants keep growing. More in ' + cr.regrow + ' watered days.'); }
    else setBlock(x, y, z, B.AIR);
  } else { seedBack(c.t, x, y, z); setBlock(x, y, z, B.AIR); }        // pulled up early: Jose gets the seed back
}
function uprootCrop(x, y, z) {                                // the soil under a plant was dug away
  const c = crops.get(idx(x, y, z)); setBlock(x, y, z, B.AIR);
  if (c) { if (cropReady(c)) giveOrDrop(vegOf(c.t), 1, x + .5, y + .5, z + .5); else seedBack(c.t, x, y, z); }
}

// ---- tools
function groundOf(tg) { if (!tg) return null; return BD[tg.b].cross ? [tg.x, tg.y - 1, tg.z] : [tg.x, tg.y, tg.z]; }
function skyOpen(x, y, z) { for (let yy = y + 1; yy < WY; yy++) if (BD[world[idx(x, yy, z)]].opaque) return false; return true; }
function setSoil(x, y, z, b) { world[idx(x, y, z)] = b; markDirty(x, z); }
function usedTool() { P.punch = .25; renderHotbar(); }
function useFarmItem(it, tg) {                                // returns true if the held item was a farming item
  if (it.id === HOE) { hoeUse(tg, it); return true; }
  if (it.id === CAN) { canUse(it, tg); return true; }
  if (isSeed(it.id)) { plantSeed(it, tg); return true; }
  if (it.id === FERT) { fertUse(it, tg); return true; }
  if (it.id === ROD) { rodUse(it, tg); return true; }
  return false;
}
function tillOne(x, y, z) {                                   // tills one block. Returns true, or the reason it can't
  const b = get(x, y, z);
  if (isFarm(b)) return 'Already tilled. Plant seeds on it, then water them.';
  if (b !== B.GRASS && b !== B.DIRT) return 'The hoe works on grass and dirt.';
  const up = get(x, y + 1, z);
  if (up !== B.AIR && up !== B.TALLGRASS && up !== B.FLOWER) return 'Clear the space above first.';
  if (up !== B.AIR) { setBlock(x, y + 1, z, B.AIR); spawnParticles(x, y + 1, z, B.LEAVES, 4); if (up === B.TALLGRASS) { const gd = grassDrop(); if (gd) giveOrDrop(gd, 1, x + .5, y + 1.5, z + .5); } }
  setSoil(x, y, z, rainWaters() && skyOpen(x, y, z) ? B.FARM_WET : B.FARM_DRY);
  spawnParticles(x, y, z, B.DIRT, 8); return true;
}
function hoeUse(tg, it) {                                     // a copper hoe tills a 3 x 3 patch, silver 5 x 5, gold 7 x 7, a standard one a single block
  const g = groundOf(tg); if (!g) return; const r = LEVEL_R[it && it.lvl | 0] | 0; let done = 0, why = '';
  for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) { const res = tillOne(g[0] + dx, g[1], g[2] + dz); if (res === true) done++; else if (!dx && !dz) why = res; }
  if (done) { digSound(B.DIRT, true); usedTool(); } else if (why) hint(why);
}
function waterInSight(tg) {                                   // is Jose looking at the surface of some water? (the frozen pond counts: he breaks a hole in the ice to fill the can)
  const lim = tg ? tg.t + .3 : 5;
  for (let t = .3; t < lim; t += .15) { const b = get(Math.floor(S.eye[0] + S.dir[0] * t), Math.floor(S.eye[1] + S.dir[1] * t), Math.floor(S.eye[2] + S.dir[2] * t)); if (b === B.WATER || b === B.ICE) return true; }
  return false;
}
function canUse(it, tg) {                                     // a better can holds more (20, 40, 60, 80) and waters a bigger patch (one splash for each dry block)
  const mx = canMax(it); if (it.w == null) it.w = mx;
  if (waterInSight(tg)) { if (it.w >= mx) hint('The can is already full.'); else { it.w = mx; noise(.3, 1500, .14, 2); toast('Watering can filled.', 1.6); usedTool(); } return; }
  const g = groundOf(tg); if (!g) return; const [x, y, z] = g, b = get(x, y, z), r = LEVEL_R[it.lvl | 0] | 0;
  if (it.w <= 0 && b === B.FARM_DRY) { hint('The can is empty. Aim at the pond and use it to fill up.'); return; }
  let done = 0;
  for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) { if (it.w <= 0) break; const a = x + dx, c = z + dz;
    if (get(a, y, c) === B.FARM_DRY) { it.w--; done++; setSoil(a, y, c, B.FARM_WET); spawnParticles(a, y, c, B.WATER, 6); } }
  if (!done) { if (b === B.FARM_WET) hint('That soil is already watered.'); else hint(it.w > 0 ? 'Water goes on tilled soil. Use the hoe on grass or dirt first.' : 'The can is empty. Aim at the pond and use it to fill up.'); return; }
  noise(.14, 1800, .12, 2); usedTool(); showName(slotLabel(it));
  if (it.w === 0) toast('The can is empty. Fill it at the pond.', 3);
}
function plantSeed(it, tg) {
  const g = groundOf(tg); if (!g) return; const [x, y, z] = g, b = get(x, y, z);
  if (!isFarm(b)) { hint('Seeds need tilled soil. Use the hoe on grass or dirt first.'); return; }
  const up = get(x, y + 1, z); if (up !== B.AIR) { hint(up === B.CROP ? 'Something is already growing there.' : 'There is no room to plant there.'); return; }
  const ci = cropOfSeed(it.id), why = plantWhy(ci); if (why) { hint(why); return; }       // wrong season, or too late to ripen
  setBlock(x, y + 1, z, B.CROP); crops.set(idx(x, y + 1, z), { t: ci, d: 0 }); markDirty(x, z);
  it.n--; if (it.n <= 0) inv[sel] = null; renderHotbar(); placeSound(B.DIRT); P.punch = .25;
  if (!S.toldWater) { S.toldWater = true; toast('Now water it with the can. Crops only grow overnight if the soil is wet.', 5); }
}

// ---- days, rain and sleeping
function newDay() {                                           // called once at every midnight. S.lastDay is already the new day.
  const cal = calOf(S.lastDay), prev = calOf(S.lastDay - 1); let msg = '';
  if (cal.s !== prev.s) msg = changeSeason(prev.s, cal.s);    // a new season: the old season's crops die, the pond freezes or thaws
  let grew = 0, ready = 0;
  for (const [i, c] of crops) {
    if (world[i] !== B.CROP) { crops.delete(i); continue; }
    if (!cropReady(c) && CROPS[c.t].si === cal.s && world[i - 1] === B.FARM_WET) { c.d = Math.min(CROPS[c.t].days, c.d + (c.f ? 2 : 1)); c.f = 0; grew++; const p = xyzOf(i); markDirty(p[0], p[2]); }     // only this season's crops grow; fertiliser makes a plant grow 2 days in one night, once
    if (cropReady(c)) ready++;
  }
  const wasRain = S.rain; S.rain = Math.random() < .2;        // 1 day in 5 it rains (snows in winter). Rain waters every open field, snow does not.
  const wet = rainWaters();
  for (let i = 0; i < world.length; i++) { const b = world[i];
    if (b === B.FARM_WET || (wet && b === B.FARM_DRY)) { const p = xyzOf(i); world[i] = wet && skyOpen(p[0], p[1], p[2]) ? B.FARM_WET : B.FARM_DRY; markDirty(p[0], p[2]); } }
  const sn = cal.s === 3;
  const wx = S.rain ? (sn ? "It's snowing today." : "It's raining today. The rain waters every open field.") : wasRain ? (prev.s === 3 || sn ? 'The snow has stopped.' : 'The rain has stopped.') : '';
  if (wx) msg += (msg ? ' ' : '') + wx;
  if (crops.size) { msg += (msg ? ' ' : '') + (grew ? grew + (grew === 1 ? ' crop grew' : ' crops grew') + ' overnight.' : 'Nothing grew overnight. Crops need watering every day.'); if (ready) msg += ' ' + ready + ' ready to harvest.'; }
  if (cal.left === 0 && cal.s !== 3 && crops.size) msg += ' Last day of ' + SEASONS[cal.s] + '! Crops die at midnight, so harvest now.';
  const prod = animalsNewDay() + barnsNewDay(); if (prod) msg += (msg ? ' ' : '') + prod + (prod === 1 ? ' animal has' : ' animals have') + ' something to collect.';
  const mk = machinesNewDay(); if (mk) msg += (msg ? ' ' : '') + mk + (mk === 1 ? ' machine is' : ' machines are') + ' ready to collect.';
  if (births.length) msg += (msg ? ' ' : '') + births.map(k => 'A baby ' + ANI[k].kid + ' was born!').join(' ');
  const shipMsg = shipPay(); if (shipMsg) msg += (msg ? ' ' : '') + shipMsg;
  return msg;
}
function checkNewDay(quiet) {
  const day = Math.floor(S.time / 1440); let msg = '', n = 0;
  while (S.lastDay < day && n++ < 50) { S.lastDay++; msg = newDay(); }
  if (S.lastDay < day) S.lastDay = day;
  if (msg && !quiet) toast(seasonDate(S.lastDay) + '. ' + msg, 7);
  return msg;
}
function trySleep() {
  const m = S.time % 1440;
  if (m >= 300 && m < 1080) { hint('Too early to sleep. Beds work from 6 pm.'); return; }
  if (S.sleepT > 0) return; S.sleepT = 1.7; S.sleepDone = false; $('fade').classList.add('on');
}
function doSleep() {
  const day = Math.floor(S.time / 1440), m = S.time % 1440;
  S.time = (m >= 420 ? day + 1 : day) * 1440 + 420;           // wake up at 7 am
  const msg = checkNewDay(true); save();
  toast('Good morning! ' + seasonDate(Math.floor(S.time / 1440)) + '. ' + msg, 7);
}
function sleepTick(dt) {
  if (S.sleepT <= 0) return; S.sleepT -= dt;
  if (!S.sleepDone && S.sleepT < 1.05) { S.sleepDone = true; doSleep(); $('fade').classList.remove('on'); }
  if (S.sleepT <= 0) S.sleepT = 0;
}
function finishSleep() { if (S.sleepT > 0) { if (!S.sleepDone) doSleep(); S.sleepT = 0; S.sleepDone = false; $('fade').classList.remove('on'); } }

// ---- starter kit, and the upgrade for worlds saved before stage 2
function giveStarterKit() {
  addItem(HOE, 1); addItem(CAN, 1); const c = inv.find(s => s && s.id === CAN); if (c) c.w = CAN_MAX;
  addItem(SEED0, 6); addItem(SEED0 + 1, 4);
}
function upgradeOldSave() {
  giveStarterKit();
  if (get(62, 23, 52) === B.AIR) world[idx(62, 23, 52)] = B.BED; else addItem(B.BED, 1);
  S.farmIntro = true;
}

// ---- what Jose is looking at, shown under the crosshair
function aimText() {
  const tg = S.target, an = pickAnimal(tg ? tg.t + .3 : 5);
  if (S.fish) return S.fish.phase ? 'A BITE! Use the rod now!' : 'Waiting for a bite...';
  const np = pickNpc(tg ? tg.t + .3 : 5); if (np) return np.p.name + ': use to talk';
  if (an) { const A = ANI[an.k]; if (an.baby > 0) return 'Baby ' + A.kid + ': grows up in ' + an.baby + (an.baby === 1 ? ' day' : ' days'); return an.ready ? A.name + ': has ' + itemName(A.prod).toLowerCase() + ' (use to collect)' : an.fed ? A.name + ': fed, back tomorrow' : A.name + ': hungry (use hay)'; }
  if (!tg) return '';
  if (tg.b === B.CROP) { const c = crops.get(idx(tg.x, tg.y, tg.z)); if (!c) return ''; const cr = CROPS[c.t];
    return cropReady(c) ? cr.name + ': ready to harvest' : cr.si !== calNow().s ? cr.name + ': wrong season, it will not grow (' + SEASONS[cr.si] + ' crop)' : cr.name + ': day ' + c.d + ' of ' + cr.days + (c.f ? ', fertilised' : '') + (get(tg.x, tg.y - 1, tg.z) === B.FARM_WET ? '' : ' (needs water)'); }
  if (isMachine(tg.b)) return machineAim(tg);
  if (isBarnB(tg.b)) return barnAim(tg);
  if (tg.b === B.ICE) return 'Ice: dig it to open the pond';
  if (tg.b === B.FARM_DRY) return 'Dry soil';
  if (tg.b === B.FARM_WET) return 'Watered soil';
  if (tg.b === B.BED) return 'Bed: use it to sleep after 6 pm';
  if (tg.b === B.WORKBENCH) return 'Workbench: use it to craft';
  if (tg.b === B.CHEST) return 'Chest: use it to open';
  if (tg.b === B.MARKET) return 'Market: use it to buy and sell';
  if (tg.b === B.FURNACE) return 'Furnace: use it to melt ore into bars';
  if (tg.b === B.SHIPBOX) return ship.size ? 'Shipping box: ' + shipCount() + ' waiting, ' + shipValue() + ' coins at midnight (' + Math.round(SHIP_BONUS * 100) + '% bonus)' : 'Shipping box: use it to ship things, paid at midnight';
  if (tg.b === B.GATE) return 'Gate: use it to open';
  if (tg.b === B.GATE_OPEN) return 'Gate: use it to close';
  return townNotice(tg);
}
function rainHere(cam) {                                      // rain shows unless Jose is roofed in (under a tree edge it keeps falling round him)
  const cx = Math.floor(cam[0]), cz = Math.floor(cam[2]);
  for (const [dx, dz] of [[0, 0], [3, 0], [-3, 0], [0, 3], [0, -3]]) { const x = cx + dx, z = cz + dz; if (x < 0 || z < 0 || x >= WX || z >= WZ) return true;
    let open = true; for (let y = Math.floor(cam[1]) + 1; y < WY; y++) if (BD[world[idx(x, y, z)]].opaque) { open = false; break; } if (open) return true; }
  return false;
}
