
// ------------------------------------------------------------------ stage 6: furnace, fertiliser, shipping box, bigger bag (rules)
// Data and pictures are in 02f_stage6.js. The animal rules (babies, breeding) are in 05d_market.js, the shop rows in 07c_market_ui.js.

// ---- furnace: ore is melted into bars while Jose stands within a few steps of one (like a workbench), or uses it
function nearBlock(id) {
  const x0 = Math.floor(P.x), y0 = Math.floor(P.y), z0 = Math.floor(P.z);
  for (let x = x0 - 4; x <= x0 + 4; x++) for (let y = y0 - 2; y <= y0 + 3; y++) for (let z = z0 - 4; z <= z0 + 4; z++) if (get(x, y, z) === id) return true;
  return false;
}
const nearFurnace = () => nearBlock(B.FURNACE);
function recipeNeed(r) { return r.bench === 'furnace' ? (S.furnace ? '' : 'furnace') : r.bench ? (S.bench ? '' : 'workbench') : ''; }      // what is missing for a recipe: '', 'workbench' or 'furnace'

// ---- fertiliser: a fertilised plant grows 2 days for every watered night (3 days become 2). Use it on a young plant, or on the soil under one.
function fertUse(it, tg) {
  if (!tg) { hint('Aim at a young plant and use the fertiliser.'); return; }
  let x = tg.x, y = tg.y, z = tg.z; if (isFarm(tg.b) && get(x, y + 1, z) === B.CROP) y++;
  const c = get(x, y, z) === B.CROP ? crops.get(idx(x, y, z)) : null;
  if (!c) { hint('Fertiliser goes on a growing plant. Plant a seed, then aim at the plant.'); return; }
  const cr = CROPS[c.t];
  if (cropReady(c)) { hint('This ' + cr.name.toLowerCase() + ' is ripe already.'); return; }
  if (c.f) { hint('This plant is fertilised already.'); return; }
  if (c.d >= cr.days - 1) { hint('This ' + cr.name.toLowerCase() + ' ripens tomorrow anyway. Save the fertiliser for a younger plant.'); return; }
  c.f = 1; it.n--; if (it.n <= 0) inv[sel] = null; renderHotbar(); markDirty(x, z); spawnParticles(x, y, z, B.LEAVES, 8); tone(660, .08, .05); P.punch = .25;
  toast(cr.name + ' fertilised. It grows 2 days for each watered night until it is ripe.', 3.4);
}
const buyFert = n => buyStack(FERT, n, FERT_PRICE);

// ---- shipping box: a chest that only takes things the market buys. Every midnight the market pays for what is inside and empties it.
const shipOk = s => !s || !!SELL[s.id];
function shipWaiting() { let total = 0; const c = chests.get(S.chest); if (c) for (const s of c) if (s && SELL[s.id]) total += s.n * SELL[s.id]; return total; }
function shipNewDay() {
  let total = 0, n = 0;
  for (const [i, c] of chests) { if (world[i] !== B.SHIPBOX) continue;
    for (let k = 0; k < c.length; k++) { const s = c[k]; if (s && SELL[s.id]) { total += s.n * SELL[s.id]; n += s.n; c[k] = null; } } }
  if (!total) return '';
  addMoney(total); return 'The shipping box paid ' + coinText(total) + ' for ' + n + (n === 1 ? ' thing' : ' things') + '.';
}

// ---- a bigger bag: the bag grows by a row of 9 slots, up to twice (27, 36, 45 slots)
const bagSize = () => 27 + BAG_STEP * (S.bagUp | 0);
function fitBag() { while (inv.length < bagSize()) inv.push(null); }
function buyBag() {
  const up = S.bagUp | 0; if (up >= BAG_MAX_UP) { toast('Your bag is as big as it gets.', 2); return false; }
  const price = BAG_PRICE[up]; if (S.money < price) { toast('Not enough coins. A bigger bag costs ' + price + '.', 2.4); return false; }
  addMoney(-price); S.bagUp = up + 1; fitBag(); coinSound(); renderHotbar(); toast('A bigger bag! It holds ' + bagSize() + ' stacks now.', 3); return true;
}

// ---- worlds saved before stage 6: nothing is lost (the old bag, crops and animals load as they were), just a one-off intro
function upgradeStage6() { S.bagUp = 0; S.stage6Intro = true; }
function stage6Hints(delay) {
  const d = delay || 0, use = isTouchUI() ? 'tap Use' : padSeen ? 'press LT' : 'right-click';
  setTimeout(() => S.mode === 'play' && toast('New: a furnace! Ore is melted into bars at a furnace now (8 stone and 2 coal at the workbench). Stand near one and open the crafting screen.', 8), d);
  setTimeout(() => S.mode === 'play' && toast('New: sheep (wool) and pigs (truffles) at the market. Two fed animals of one kind close together may have a baby. Babies grow up in 3 days.', 8), d + 8500);
  setTimeout(() => S.mode === 'play' && toast('New: a shipping box (' + use + ' on it, drop in things to sell, paid at midnight), fertiliser, a bigger bag at the market, and tool upgrades now cost coins.', 8), d + 17000);
}
