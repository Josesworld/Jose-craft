
// ------------------------------------------------------------------ stage 2: farming rules
// Hoe turns grass or dirt into tilled soil. Seeds go on tilled soil. The watering can wets the soil.
// Overnight (at midnight, or when Jose sleeps) every crop on wet soil grows one day, then the soil dries out.
const crops = new Map();            // block index -> { t: crop number, d: days it has grown }
let useCool = 0, lastHint = '', lastHintT = 0;
const isSeed = id => id >= SEED0 && id < SEED0 + CROPS.length;
const isVeg = id => id >= VEG0 && id < VEG0 + CROPS.length;
const isFarm = b => b === B.FARM_DRY || b === B.FARM_WET;
const xyzOf = i => { const y = i % WY, xz = (i - y) / WY, z = xz % WZ; return [(xz - z) / WZ, y, z]; };
function hint(msg) { const now = performance.now(); if (msg === lastHint && now - lastHintT < 2500) return; lastHint = msg; lastHintT = now; toast(msg, 3.2); }
function slotLabel(s) { return itemName(s.id) + (s.w != null ? ' (' + s.w + '/' + CAN_MAX + ' water)' : s.n > 1 ? ' \u00d7' + s.n : ''); }

// ---- crops
const cropReady = c => c.d >= CROPS[c.t].days;
function cropStage(c) { return cropReady(c) ? 3 : Math.min(2, Math.floor(c.d / CROPS[c.t].days * 3)); }
function cropTileAt(i) { const c = crops.get(i); return c ? cropTileName(c.t, cropStage(c)) : cropTileName(0, 0); }
// ripe crops come off in a moment; unripe ones need a long hold, so a held button can't pull up a young plant by accident
function cropHard(x, y, z) { const c = crops.get(idx(x, y, z)); return !c || cropReady(c) ? .12 : 1.1; }
function seedBack(ci, x, y, z) { giveOrDrop(SEED0 + ci, 1, x + .5, y + .5, z + .5); }
function digCrop(x, y, z) {                                   // Jose digs at the plant itself
  const i = idx(x, y, z), c = crops.get(i);
  spawnParticles(x, y, z, B.LEAVES, 6); digSound(B.LEAVES, true);
  if (!c) { setBlock(x, y, z, B.AIR); return; }
  const cr = CROPS[c.t];
  if (cropReady(c)) {
    giveOrDrop(VEG0 + c.t, 1, x + .5, y + .5, z + .5); if (Math.random() < .5) seedBack(c.t, x, y, z); pickupSound();
    if (cr.regrow) { c.d = cr.days - cr.regrow; markDirty(x, z); hint(cr.name + ' plants keep growing. More in ' + cr.regrow + ' watered days.'); }
    else setBlock(x, y, z, B.AIR);
  } else { seedBack(c.t, x, y, z); setBlock(x, y, z, B.AIR); }        // pulled up early: Jose gets the seed back
}
function uprootCrop(x, y, z) {                                // the soil under a plant was dug away
  const c = crops.get(idx(x, y, z)); setBlock(x, y, z, B.AIR);
  if (c) { if (cropReady(c)) giveOrDrop(VEG0 + c.t, 1, x + .5, y + .5, z + .5); else seedBack(c.t, x, y, z); }
}

// ---- tools
function groundOf(tg) { if (!tg) return null; return BD[tg.b].cross ? [tg.x, tg.y - 1, tg.z] : [tg.x, tg.y, tg.z]; }
function skyOpen(x, y, z) { for (let yy = y + 1; yy < WY; yy++) if (BD[world[idx(x, yy, z)]].opaque) return false; return true; }
function setSoil(x, y, z, b) { world[idx(x, y, z)] = b; markDirty(x, z); }
function usedTool() { P.punch = .25; renderHotbar(); }
function useFarmItem(it, tg) {                                // returns true if the held item was a farming item
  if (it.id === HOE) { hoeUse(tg); return true; }
  if (it.id === CAN) { canUse(it, tg); return true; }
  if (isSeed(it.id)) { plantSeed(it, tg); return true; }
  return false;
}
function hoeUse(tg) {
  const g = groundOf(tg); if (!g) return; const [x, y, z] = g, b = get(x, y, z);
  if (isFarm(b)) { hint('Already tilled. Plant seeds on it, then water them.'); return; }
  if (b !== B.GRASS && b !== B.DIRT) { hint('The hoe works on grass and dirt.'); return; }
  const up = get(x, y + 1, z);
  if (up !== B.AIR && up !== B.TALLGRASS && up !== B.FLOWER) { hint('Clear the space above first.'); return; }
  if (up !== B.AIR) { setBlock(x, y + 1, z, B.AIR); spawnParticles(x, y + 1, z, B.LEAVES, 4); if (up === B.TALLGRASS && Math.random() < .12) giveOrDrop(SEED0 + (Math.random() * CROPS.length | 0), 1, x + .5, y + 1.5, z + .5); }
  setSoil(x, y, z, S.rain && skyOpen(x, y, z) ? B.FARM_WET : B.FARM_DRY);
  spawnParticles(x, y, z, B.DIRT, 8); digSound(B.DIRT, true); usedTool();
}
function waterInSight(tg) {                                   // is Jose looking at the surface of some water?
  const lim = tg ? tg.t + .3 : 5;
  for (let t = .3; t < lim; t += .15) if (get(Math.floor(S.eye[0] + S.dir[0] * t), Math.floor(S.eye[1] + S.dir[1] * t), Math.floor(S.eye[2] + S.dir[2] * t)) === B.WATER) return true;
  return false;
}
function canUse(it, tg) {
  if (it.w == null) it.w = CAN_MAX;
  if (waterInSight(tg)) { if (it.w >= CAN_MAX) hint('The can is already full.'); else { it.w = CAN_MAX; noise(.3, 1500, .14, 2); toast('Watering can filled.', 1.6); usedTool(); } return; }
  const g = groundOf(tg); if (!g) return; const [x, y, z] = g, b = get(x, y, z);
  if (b === B.FARM_WET) { hint('That soil is already watered.'); return; }
  if (b !== B.FARM_DRY) { hint(it.w > 0 ? 'Water goes on tilled soil. Use the hoe on grass or dirt first.' : 'The can is empty. Aim at the pond and use it to fill up.'); return; }
  if (it.w <= 0) { hint('The can is empty. Aim at the pond and use it to fill up.'); return; }
  it.w--; setSoil(x, y, z, B.FARM_WET); spawnParticles(x, y, z, B.WATER, 6); noise(.14, 1800, .12, 2); usedTool(); showName(slotLabel(it));
  if (it.w === 0) toast('The can is empty. Fill it at the pond.', 3);
}
function plantSeed(it, tg) {
  const g = groundOf(tg); if (!g) return; const [x, y, z] = g, b = get(x, y, z);
  if (!isFarm(b)) { hint('Seeds need tilled soil. Use the hoe on grass or dirt first.'); return; }
  const up = get(x, y + 1, z); if (up !== B.AIR) { hint(up === B.CROP ? 'Something is already growing there.' : 'There is no room to plant there.'); return; }
  const ci = it.id - SEED0; setBlock(x, y + 1, z, B.CROP); crops.set(idx(x, y + 1, z), { t: ci, d: 0 }); markDirty(x, z);
  it.n--; if (it.n <= 0) inv[sel] = null; renderHotbar(); placeSound(B.DIRT); P.punch = .25;
  if (!S.toldWater) { S.toldWater = true; toast('Now water it with the can. Crops only grow overnight if the soil is wet.', 5); }
}

// ---- days, rain and sleeping
function newDay() {                                           // called once at every midnight
  let grew = 0, ready = 0;
  for (const [i, c] of crops) {
    if (world[i] !== B.CROP) { crops.delete(i); continue; }
    if (!cropReady(c) && world[i - 1] === B.FARM_WET) { c.d++; grew++; const p = xyzOf(i); markDirty(p[0], p[2]); }
    if (cropReady(c)) ready++;
  }
  const wasRain = S.rain; S.rain = Math.random() < .2;        // 1 day in 5 it rains and waters every open field
  for (let i = 0; i < world.length; i++) { const b = world[i];
    if (b === B.FARM_WET || (S.rain && b === B.FARM_DRY)) { const p = xyzOf(i); world[i] = S.rain && skyOpen(p[0], p[1], p[2]) ? B.FARM_WET : B.FARM_DRY; markDirty(p[0], p[2]); } }
  let msg = S.rain ? "It's raining today. The rain waters every open field." : wasRain ? 'The rain has stopped.' : '';
  if (crops.size) { msg += (msg ? ' ' : '') + (grew ? grew + (grew === 1 ? ' crop grew' : ' crops grew') + ' overnight.' : 'Nothing grew overnight. Crops need watering every day.'); if (ready) msg += ' ' + ready + ' ready to harvest.'; }
  return msg;
}
function checkNewDay(quiet) {
  const day = Math.floor(S.time / 1440); let msg = '', n = 0;
  while (S.lastDay < day && n++ < 50) { S.lastDay++; msg = newDay(); }
  if (S.lastDay < day) S.lastDay = day;
  if (msg && !quiet) toast('Day ' + (S.lastDay + 1) + '. ' + msg, 6);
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
  toast('Good morning! Day ' + (Math.floor(S.time / 1440) + 1) + '. ' + msg, 6);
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
  const tg = S.target; if (!tg) return '';
  if (tg.b === B.CROP) { const c = crops.get(idx(tg.x, tg.y, tg.z)); if (!c) return ''; const cr = CROPS[c.t];
    return cropReady(c) ? cr.name + ': ready to harvest' : cr.name + ': day ' + c.d + ' of ' + cr.days + (get(tg.x, tg.y - 1, tg.z) === B.FARM_WET ? '' : ' (needs water)'); }
  if (tg.b === B.FARM_DRY) return 'Dry soil';
  if (tg.b === B.FARM_WET) return 'Watered soil';
  if (tg.b === B.BED) return 'Bed: use it to sleep after 6 pm';
  return '';
}
function rainHere(cam) {                                      // rain shows unless Jose is roofed in (under a tree edge it keeps falling round him)
  const cx = Math.floor(cam[0]), cz = Math.floor(cam[2]);
  for (const [dx, dz] of [[0, 0], [3, 0], [-3, 0], [0, 3], [0, -3]]) { const x = cx + dx, z = cz + dz; if (x < 0 || z < 0 || x >= WX || z >= WZ) return true;
    let open = true; for (let y = Math.floor(cam[1]) + 1; y < WY; y++) if (BD[world[idx(x, y, z)]].opaque) { open = false; break; } if (open) return true; }
  return false;
}
