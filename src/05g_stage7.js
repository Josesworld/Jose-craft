
// ------------------------------------------------------------------ stage 7: fishing, the coop and the barn (rules)
// Data and pictures are in 02g_stage7.js, the barn screen is in 07f_barn_ui.js. The loom and the mill are machines: see MACH (02e, 02g) and 05e_seasons.js.
// The shipping box bonus is in 05f_stage6.js (shipPrice).
const useWord = () => isTouchUI() ? 'tap Use' : padSeen ? 'press LT' : 'right-click';

// ---- fishing. Hold the rod, aim at water and use it to cast. After a few seconds the float dips: use the rod again within a moment to reel the fish in.
// S.fish is null, or { x, y, z: the water block, t: seconds waiting, wait: seconds until the bite, phase: 0 waiting / 1 biting, bt: time left to react, sea }.
const FISH_REACH = 9, FISH_LEAVE = 12;                          // how far Jose can cast, and how far he can walk away before the line comes in
S.fish = null;
function waterAim(maxd) {                                       // the first water (or ice) along Jose's line of sight, before any solid block. null if he is not looking at water
  const e = S.eye, d = S.dir;
  for (let t = .3; t < maxd; t += .1) { const x = Math.floor(e[0] + d[0] * t), y = Math.floor(e[1] + d[1] * t), z = Math.floor(e[2] + d[2] * t), b = get(x, y, z);
    if (b === B.WATER) return { x, y, z };
    if (b === B.ICE) return { x, y, z, ice: true };
    if (BD[b].solid) return null; }
  return null;
}
function rodUse(it, tg) {
  const f = S.fish;
  if (f) {
    if (f.phase === 1) { fishCatch(); return; }
    S.fish = null; toast('Reeled in too early. Wait for the float to dip, then ' + useWord() + '.', 3.2); return; }
  if (P.inWater || S.camWet) { hint('Climb out of the water to fish.'); return; }
  const w = waterAim(FISH_REACH);
  if (!w) { hint('Aim at the water and ' + useWord() + ' to cast the line.'); return; }
  if (w.ice) { hint('The pond is frozen. Dig a hole in the ice with a pickaxe first, or fish in the sea.'); return; }
  S.fish = { x: w.x, y: w.y, z: w.z, t: 0, wait: FISH_WAIT[0] + Math.random() * (FISH_WAIT[1] - FISH_WAIT[0]), phase: 0, bt: 0, sea: w.y <= SEA };
  noise(.2, 1400, .12, 2); P.punch = .25; toast('Cast! Wait for the float to dip, then ' + useWord() + ' to reel in.', 3.5);
}
function fishTick(dt) {
  const f = S.fish; if (!f) return;
  const it = inv[sel];
  if (!it || it.id !== ROD || S.sleepT > 0) { S.fish = null; return; }                                  // the rod was put away: the line comes in
  if (get(f.x, f.y, f.z) !== B.WATER || Math.hypot(P.x - f.x - .5, P.z - f.z - .5) > FISH_LEAVE) { S.fish = null; toast('The line came in.', 2); return; }
  if (f.phase === 0) { f.t += dt; if (f.t >= f.wait) { f.phase = 1; f.bt = BITE_WINDOW; tone(880, .12, .07); noise(.18, 1800, .12, 2); toast('A bite! ' + useWord()[0].toUpperCase() + useWord().slice(1) + ' now!', 1.6); } }
  else { f.bt -= dt; if (f.bt <= 0) { S.fish = null; toast('Too slow. The fish got away.', 2.4); } }
}
function pickFish(sea) {                                        // a fish number, picked by how often each one bites in this water
  const ids = FISH.map((F, i) => i).filter(i => FISH[i].sea === sea); let v = Math.random() * ids.reduce((s, i) => s + FISH[i].w, 0);
  for (const i of ids) { v -= FISH[i].w; if (v < 0) return i; }
  return ids[0];
}
function fishCatch() {
  const f = S.fish; S.fish = null; if (!f) return null;
  const i = pickFish(f.sea), id = FISH0 + i, F = FISH[i];
  if (addItem(id, 1)) { spawnItem(id, 1, P.x, P.y + 1, P.z); toast('Your bag is full. The fish is on the ground.', 3); }
  else { popSlot(id); pickupSound(); toast('You caught a ' + F.name.toLowerCase() + (F.w <= 4 ? '! A rare one!' : '!') + ' It sells for ' + coinText(F.sell) + '.', 3.2); }
  noise(.25, 1200, .14, 2); P.punch = .25; return i;
}
function fishLine(t) {                                          // where the line is drawn: from Jose's rod to the float (null when not fishing). t is the time, so the float can bob
  const f = S.fish; if (!f) return null; const sy = Math.sin(P.yaw), cy = Math.cos(P.yaw), bite = f.phase === 1;
  return { tip: [P.x + sy * .7 - cy * .35, P.y + 1.5, P.z + cy * .7 + sy * .35], bob: [f.x + .5, f.y + .9 + (bite ? -.1 + Math.sin(t * 40) * .03 : Math.sin(t * 2.2) * .015), f.z + .5], bite };
}

// ---- the coop and the barn. Animals put inside live there: no fence needed. State: barns, block index -> { a: [ { k, fed, ready, baby } ] }.
// They count towards the farm's limit (MAX_ANIMALS) like animals in a pen. Feeding, products, babies and growing up work as in a pen (see animalsNewDay in 05d_market.js).
const barns = new Map();
const barnAnimals = i => { const b = barns.get(i); return b ? b.a : []; };
const barnTotal = () => { let n = 0; for (const b of barns.values()) n += b.a.length; return n; };
const animalTotal = () => animals.length + barnTotal();         // animals in pens plus animals in coops and barns
const barnName = i => BARNS[world[i]] ? BARNS[world[i]].name.toLowerCase() : 'barn';
function barnPut(i, si) {                                       // the animal in bag slot si goes into the building at block index i. Returns true if it did
  const it = inv[si], Bd = BARNS[world[i]]; if (!it || !Bd) return false;
  const k = animalOfItem(it.id), A = ANI[k], nm = A.name.toLowerCase();
  if (!Bd.kinds.includes(k)) { hint('The ' + barnName(i) + ' is for ' + Bd.what + '. A ' + nm + ' lives in a ' + (k === 0 ? 'coop' : 'barn') + ' or a fenced pen.'); return false; }
  const list = barnAnimals(i); if (list.length >= Bd.cap) { hint('The ' + barnName(i) + ' is full (' + Bd.cap + ' animals).'); return false; }
  if (animalTotal() >= MAX_ANIMALS) { toast('Your farm is full (' + MAX_ANIMALS + ' animals).', 2.4); return false; }
  let b = barns.get(i); if (!b) { b = { a: [] }; barns.set(i, b); } b.a.push({ k, fed: false, ready: false, baby: 0 });
  it.n--; if (it.n <= 0) inv[si] = null; renderHotbar(); if (S.mode === 'bag') renderBag(); placeSound(B.PLANKS); P.punch = .25;
  toast('The ' + nm + ' is inside the ' + barnName(i) + '. Hold hay and use the ' + barnName(i) + ' to feed everyone.', 3.6); return true;
}
function barnFeed(i) {                                          // feeds every hungry grown animal inside, one hay each as far as the hay goes. Returns how many were fed
  const hungry = barnAnimals(i).filter(x => !(x.baby > 0) && !x.fed && !x.ready), n = Math.min(hungry.length, countItem(HAY)); if (!n) return 0;
  takeItem(HAY, n); for (let j = 0; j < n; j++) hungry[j].fed = true; renderHotbar(); tone(520, .08, .05); P.punch = .25; return n;
}
function barnCollect(i) {                                       // takes every finished egg, milk, wool or truffle into the bag. Returns how many
  let got = 0;
  for (const x of barnAnimals(i)) if (x.ready) { if (addItem(ANI[x.k].prod, 1)) { toast('Your bag is full.', 2); break; } x.ready = false; got++; popSlot(ANI[x.k].prod); }
  if (got) pickupSound(); return got;
}
function barnTake(i, j) {                                       // takes animal number j out of the building and into the bag (anything it made comes too). Babies can't be carried.
  const a = barnAnimals(i), x = a[j]; if (!x) return false;
  if (x.baby > 0) { toast('A baby ' + ANI[x.k].kid + ' is too little to carry. Wait until it has grown up.', 2.8); return false; }
  if (x.ready) { if (addItem(ANI[x.k].prod, 1)) { toast('Your bag is full.', 2); return false; } x.ready = false; }
  if (addItem(ANI[x.k].item, 1)) { toast('Your bag is full.', 2); return false; }
  a.splice(j, 1); if (!a.length) barns.delete(i); pickupSound(); return true;
}
function spillBarn(x, y, z) {                                   // a coop or barn is dug up: products and grown animals come back as items, babies are let out into the farm
  const i = idx(x, y, z), a = barnAnimals(i); barns.delete(i);
  for (const an of a) {
    if (an.ready) giveOrDrop(ANI[an.k].prod, 1, x + .5, y + .5, z + .5);
    if (an.baby > 0) { const b = newAnimal(an.k, x + .5, y, z + .5); b.baby = an.baby; b.hx = x + .5; b.hz = z + .5; animals.push(b); }
    else giveOrDrop(ANI[an.k].item, 1, x + .5, y + .5, z + .5); }
}
function barnUse(tg, it) {                                      // Use on a coop or barn: an animal in hand goes in, hay in hand feeds everyone, otherwise its screen opens
  const i = idx(tg.x, tg.y, tg.z);
  if (it && isAnimalItem(it.id)) { barnPut(i, sel); return; }
  if (it && it.id === HAY && barnAnimals(i).length) {
    const n = barnFeed(i);
    if (n) toast('Fed ' + n + (n === 1 ? ' animal' : ' animals') + '. They will have something to collect tomorrow morning.', 3);
    else hint(barnAnimals(i).some(x => x.ready) ? 'Collect what is ready first (use the ' + barnName(i) + ' with an empty hand).' : 'Everyone inside has eaten already, or is a baby.');
    return; }
  S.barn = i; setMode('barn');
}
function barnAim(tg) {
  const i = idx(tg.x, tg.y, tg.z), Bd = BARNS[tg.b], a = barnAnimals(i), rdy = a.filter(x => x.ready).length;
  if (!a.length) return Bd.name + ': use it to put ' + Bd.what + ' inside';
  return Bd.name + ': ' + a.length + ' of ' + Bd.cap + ' inside' + (rdy ? ', ' + rdy + ' with something to collect' : '') + ' (use to open)';
}
function barnsNewDay() {                                        // at midnight, after animalsNewDay: babies grow up, fed animals make their product, maybe a baby is born. Returns how many have something to collect.
  let ready = 0;
  for (const [i, b] of [...barns]) {
    if (!isBarnB(world[i]) || !b.a.length) { barns.delete(i); continue; }
    const Bd = BARNS[world[i]], a = b.a;
    for (const x of a) if (x.baby > 0) x.baby--;                                                         // babies grow up (the ones born tonight start below, so they are not aged at once)
    for (const k of Bd.kinds) {                                                                           // two fed, grown animals of one kind inside: maybe a baby
      if (a.length >= Bd.cap || animalTotal() >= MAX_ANIMALS) break;
      if (a.filter(x => x.k === k && !(x.baby > 0) && x.fed).length >= 2 && Math.random() < BIRTH_CHANCE) { a.push({ k, fed: false, ready: false, baby: GROW_NIGHTS }); births.push(k); } }
    for (const x of a) { if (x.fed && !(x.baby > 0)) { x.fed = false; x.ready = true; } if (x.ready) ready++; }
  }
  return ready;
}

// ---- worlds saved before stage 7: Jose gets a fishing rod
function upgradeStage7() { barns.clear(); S.fish = null; addItem(ROD, 1); S.stage7Intro = true; }
function stage7Hints(delay) {
  const d = delay || 0;
  setTimeout(() => S.mode === 'play' && toast('New: fishing! Hold the rod, aim at the pond or the sea and ' + useWord() + ' to cast. When the float dips, ' + useWord() + ' again to reel the fish in. Fish sell at the market.', 9), d);
  setTimeout(() => S.mode === 'play' && toast('New at the workbench: a loom (wool into cloth), a mill (potatoes, corn and sweet potatoes into flour), and a coop and a barn that hold animals with no fence.', 9), d + 9500);
  setTimeout(() => S.mode === 'play' && toast('The shipping box now pays ' + Math.round(SHIP_BONUS * 100) + '% more than the market does.', 6), d + 19000);
}
