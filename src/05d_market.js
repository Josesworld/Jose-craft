
// ------------------------------------------------------------------ stage 4: money, the market, animals, gates
// Data and pictures are in 02d_market.js, the market screen is in 07c_market_ui.js.
const animals = [];                                           // { k: 0 chicken / 1 cow / 2 sheep / 3 pig, x, y, z, yaw, vy, st, t, hx, hz, fed, ready, ph, amt, baby: days until grown up (0 = adult) }
const coinText = n => n + (n === 1 ? ' coin' : ' coins');
function updateCoinHud() { const el = $('coinT'); if (el && el.textContent !== String(S.money)) el.textContent = S.money; }
function addMoney(n) { S.money += n; updateCoinHud(); }
function coinSound() { tone(988, .07, .05); setTimeout(() => tone(1319, .1, .05), 70); }

// long grass gives hay a third of the time and now and then hides a seed
function grassDrop() {                                        // a seed from the long grass is always one that can be planted right now (none in winter)
  const v = Math.random(); if (v < .35) return HAY; if (v >= .40) return 0;
  const now = CROPS.map((c, ci) => ci).filter(ci => CROPS[ci].si === calNow().s); return now.length ? seedOf(now[Math.random() * now.length | 0]) : 0; }

// ---- selling and buying
function sellItem(id, all) {
  const have = countItem(id), n = all ? have : Math.min(1, have); if (!n || !SELL[id]) return 0;
  takeItem(id, n); addMoney(n * SELL[id]); renderHotbar(); coinSound();
  toast('Sold ' + n + ' ' + itemName(id).toLowerCase() + ' for ' + coinText(n * SELL[id]) + '.', 2); return n * SELL[id];
}
function sellEverything() {
  let total = 0, n = 0; for (const id of Object.keys(SELL).map(Number)) { const c = countItem(id); if (c) { takeItem(id, c); total += c * SELL[id]; n += c; } }
  if (!total) { toast('You have nothing the market buys.', 2.4); return 0; }
  addMoney(total); renderHotbar(); coinSound(); toast('Sold ' + n + (n === 1 ? ' thing' : ' things') + ' for ' + coinText(total) + '.', 2.4); return total;
}
function buyStack(id, n, unit) {                              // pays only for what fits in the bag
  if (S.money < unit) { toast('Not enough coins.', 2); return false; }
  n = Math.min(n, Math.floor(S.money / unit)); const left = addItem(id, n), got = n - left;
  if (got <= 0) { toast('Your bag is full.', 2); return false; }
  addMoney(-got * unit); coinSound(); popSlot(id); toast('Bought ' + got + ' ' + itemName(id).toLowerCase() + ' for ' + coinText(got * unit) + '.', 2); return true;
}
function buySeed(ci, n) {                                     // seeds are only for sale in their own season (like the 2D game)
  if (CROPS[ci].si !== calNow().s) { toast(CROPS[ci].name + ' seeds are only sold in ' + SEASONS[CROPS[ci].si] + '.', 2.4); return false; }
  return buyStack(seedOf(ci), n, seedCost(ci)); }
const buyHay = n => buyStack(HAY, n, HAY_PRICE);
function buyAnimal(k) {                                       // an animal is bought as an item: carry it to your pen, then use it there
  const A = ANI[k];
  if (S.money < A.price) { toast('Not enough coins. A ' + A.name.toLowerCase() + ' costs ' + A.price + '.', 2.4); return false; }
  if (addItem(A.item, 1)) { toast('Your bag is full.', 2); return false; }
  addMoney(-A.price); coinSound(); popSlot(A.item); toast('Bought a ' + A.name.toLowerCase() + '. Hold it and use it inside your pen to set it down.', 4); return true;
}
function placeAnimal(it, tg) {                                // set a bought animal down on the block Jose is aiming at
  const k = animalOf(it.id), A = ANI[k];
  if (!tg) { toast('Aim at the ground inside your pen and use it.', 2.4); return; }
  if (animals.length >= MAX_ANIMALS) { toast('Your farm is full (' + MAX_ANIMALS + ' animals).', 2.4); return; }
  const into = tg.b === B.TALLGRASS || tg.b === B.FLOWER, x = (into ? tg.x : tg.x + tg.nx) + .5, y = into ? tg.y : tg.y + tg.ny, z = (into ? tg.z : tg.z + tg.nz) + .5;
  if (animalHits(k, x, y, z) || (tg.ny < 1 && !into)) { toast('No room there. Aim at open ground.', 2.4); return; }
  animals.push(newAnimal(k, x, y, z)); it.n--; if (it.n <= 0) inv[sel] = null; renderHotbar(); placeSound(B.GRASS); P.punch = .25;
  toast(A.name + ' is out. Feed it hay each day.', 2.6);
}
function liftAnimal(a) {                                      // hold Dig on an animal to pick it up again (anything it was carrying comes too)
  const i = animals.indexOf(a); if (i < 0) return;
  if (a.baby > 0) { hint('This baby is too small to carry. It grows up in ' + a.baby + (a.baby === 1 ? ' day.' : ' days.')); return; }
  animals.splice(i, 1);
  if (a.ready) addItem(ANI[a.k].prod, 1);
  giveOrDrop(ANI[a.k].item, 1, a.x, a.y + .5, a.z); pickupSound();
}

// ---- animals
function newAnimal(k, x, y, z, baby) { return { k, x, y, z, yaw: Math.random() * 6.283, vy: 0, st: 0, t: Math.random() * 2, hx: x, hz: z, fed: false, ready: false, ph: Math.random() * 6, amt: 0, baby: baby | 0 }; }
function animalHits(k, x, y, z) {                              // does an animal of this kind at this spot bump into something? (blocks, fences, shut gates, water)
  const A = ANI[k], x0 = Math.floor(x - A.w), x1 = Math.floor(x + A.w - 1e-4), z0 = Math.floor(z - A.w), z1 = Math.floor(z + A.w - 1e-4), y0 = Math.floor(y), y1 = Math.floor(y + A.h - 1e-4);
  for (let a = x0; a <= x1; a++) for (let c = z0; c <= z1; c++) {
    if (get(a, y0 - 1, c) === B.WATER) return true;            // never wade out over water
    for (let b = y0; b <= y1; b++) { const t = get(a, b, c);
      if (BD[t].solid || t === B.WATER) return true;
      if (y < b + .5 && isFenceB(get(a, b - 1, c))) return true; } }   // a fence is a block and a half high
  return false;
}
function animalTick(dt) {
  for (const a of animals) {
    const A = ANI[a.k]; a.t -= dt;
    if (a.t <= 0) {
      if (Math.hypot(a.x - a.hx, a.z - a.hz) > 10) { a.yaw = Math.atan2(a.hx - a.x, a.hz - a.z); a.st = 1; a.t = 1.5 + Math.random() * 2; }      // wandered too far from home: head back
      else if (Math.random() < .55) { a.yaw = Math.random() * 6.283; a.st = 1; a.t = 1 + Math.random() * 2.5; }
      else { a.st = 0; a.t = 1 + Math.random() * 4; } }
    let moved = false;
    if (a.st === 1) { const s = A.spd * dt, nx = a.x + Math.sin(a.yaw) * s, nz = a.z + Math.cos(a.yaw) * s;
      if (!animalHits(a.k, nx, a.y, nz)) { a.x = nx; a.z = nz; moved = true; }
      else if (!animalHits(a.k, nx, a.y, a.z)) { a.x = nx; moved = true; }
      else if (!animalHits(a.k, a.x, a.y, nz)) { a.z = nz; moved = true; }
      else { a.st = 0; a.t = .3 + Math.random() * .8; a.yaw += 2 + Math.random() * 2; } }       // blocked: stop, then pick another way
    if (animalHits(a.k, a.x, a.y, a.z)) { for (let g = 0; g < 4 && animalHits(a.k, a.x, a.y, a.z); g++) a.y += 1; }     // something was built on top of it: pop up
    else if (!animalHits(a.k, a.x, a.y - .05, a.z)) { a.vy = Math.max(a.vy - 18 * dt, -20); a.y += a.vy * dt; if (animalHits(a.k, a.x, a.y, a.z)) { a.y = Math.floor(a.y) + 1; a.vy = 0; } }
    else a.vy = 0;
    if (a.y < -5) { a.y = P.y + 1; a.x = a.hx; a.z = a.hz; }
    a.amt += ((moved ? 1 : 0) - a.amt) * Math.min(1, dt * 8); a.ph += dt * 7 * a.amt;
  }
}
// every midnight: babies get a day older, fed adults have their egg, milk, wool or truffle ready, and two fed adults of one kind that are
// close together may have a baby. Returns how many animals have something ready; the births and the babies growing up are in animalNews().
let newsBorn = 0, newsGrown = 0;
function animalsNewDay() {
  let n = 0; newsBorn = newsGrown = 0;
  for (const a of animals) if (a.baby > 0) { a.baby--; if (a.baby <= 0) { a.baby = 0; newsGrown++; } }                     // babies that were here yesterday
  const fedAdults = {}; for (const a of animals) if (a.fed && !(a.baby > 0)) (fedAdults[a.k] = fedAdults[a.k] || []).push(a);
  const pairs = [];
  for (const k in fedAdults) { const list = fedAdults[k].slice();
    while (list.length >= 2) { const a = list.shift(), j = list.findIndex(b => Math.hypot(a.x - b.x, a.z - b.z) <= BREED_DIST); if (j < 0) continue; const b = list.splice(j, 1)[0]; if (Math.random() < BREED_CHANCE) pairs.push([a, b]); } }
  for (const a of animals) { if (a.fed) { a.fed = false; if (!(a.baby > 0)) a.ready = true; } if (a.ready) n++; }
  for (const [a, b] of pairs) { if (animals.length >= MAX_ANIMALS) break; newsBorn++;
    let x = a.x + .5, z = a.z + .5; if (animalHits(a.k, x, a.y, z)) { x = b.x; z = b.z; if (animalHits(a.k, x, a.y, z)) { x = a.x; z = a.z; } }
    const baby = newAnimal(a.k, x, a.y, z, BABY_DAYS); baby.hx = a.hx; baby.hz = a.hz; animals.push(baby); }
  return n;
}
function animalNews() {
  const bits = []; if (newsBorn) bits.push(newsBorn === 1 ? 'A baby animal was born!' : newsBorn + ' baby animals were born!'); if (newsGrown) bits.push(newsGrown === 1 ? 'A baby grew up.' : newsGrown + ' babies grew up.');
  newsBorn = newsGrown = 0; return bits.join(' ');
}
function pickAnimal(maxd) {                                    // the animal Jose is pointing at (nearer than maxd), or null
  let best = null, bt = maxd; const e = S.eye, d = S.dir;
  for (const a of animals) { const A = ANI[a.k], sc = a.baby > 0 ? .6 : 1, vx = a.x - e[0], vy = a.y + A.h * .5 * sc - e[1], vz = a.z - e[2], t = vx * d[0] + vy * d[1] + vz * d[2];
    if (t < .2 || t > bt) continue; const ar = A.aim * sc; if (vx * vx + vy * vy + vz * vz - t * t < ar * ar) { best = a; bt = t; } }
  return best;
}
function animalUse(a, it) {
  const A = ANI[a.k], nm = A.name.toLowerCase(), prod = itemName(A.prod).toLowerCase();
  if (a.baby > 0) { hint('This baby ' + nm + ' is too young to be fed. It grows up in ' + a.baby + (a.baby === 1 ? ' day.' : ' days.')); return; }
  if (a.ready) { if (addItem(A.prod, 1)) { toast('Your bag is full.'); return; } a.ready = false; pickupSound(); popSlot(A.prod); P.punch = .25; toast('Collected ' + prod + ' from the ' + nm + '. Sell it at the market.', 2.6); return; }
  if (it && it.id === HAY) {
    if (a.fed) { hint('This ' + nm + ' has eaten already. Come back tomorrow.'); return; }
    it.n--; if (it.n <= 0) inv[sel] = null; renderHotbar(); a.fed = true; tone(520, .08, .05); P.punch = .25; toast('Fed the ' + nm + '. It will have ' + prod + ' tomorrow morning.' + (animals.some(o => o !== a && o.k === a.k && o.fed && !(o.baby > 0) && Math.hypot(o.x - a.x, o.z - a.z) <= BREED_DIST) ? ' A baby may be on the way!' : ''), 3.4); return; }
  hint(a.fed ? 'This ' + nm + ' is fed. It will have ' + prod + ' tomorrow morning.' : 'This ' + nm + ' is hungry. Hold hay and use it on the ' + nm + '.');
}

// ---- gates
function toggleGate(x, y, z) {
  const closing = get(x, y, z) === B.GATE_OPEN;
  if (closing) {                                               // a shut gate is solid: not while Jose or an animal stands in it
    if (x + 1 > P.x - PW && x < P.x + PW && y + 1 > P.y && y < P.y + PH && z + 1 > P.z - PW && z < P.z + PW) { hint('Step out of the gateway first.'); return; }
    for (const a of animals) { const A = ANI[a.k]; if (x + 1 > a.x - A.w && x < a.x + A.w && y + 1 > a.y && y < a.y + A.h && z + 1 > a.z - A.w && z < a.z + A.w) { hint('An animal is in the gateway.'); return; } } }
  setBlock(x, y, z, closing ? B.GATE : B.GATE_OPEN); placeSound(B.GATE); P.punch = .25;
}

// ---- worlds saved before stage 4: some coins, the deep ores, and a market stall near the cabin
function upgradeStage4() {
  S.money = 200; addDeepOres(mulberry32((S.seed | 0) + 4242));
  let placed = false;
  for (const [x, z] of [[60, 62], [59, 62], [60, 63], [59, 61], [61, 63]]) { const b = get(x, 23, z);
    if ((b === B.AIR || b === B.TALLGRASS || b === B.FLOWER) && BD[get(x, 22, z)].solid) { world[idx(x, 23, z)] = B.MARKET; placed = true; break; } }
  if (!placed) addItem(B.MARKET, 1);
  S.shopIntro = true;
}
