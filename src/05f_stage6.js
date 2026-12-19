
// ------------------------------------------------------------------ stage 6: shipping box, fertiliser, shop upgrades (rules)
// Data and pictures are in 02f_stage6.js, the shipping screen is in 07e_ship_ui.js. Animal breeding is in 05d_market.js (animalsNewDay),
// the furnace in 05c_craft.js (whyNot) and 07b_craft_ui.js (the crafting screen).

// ---- the shipping box. Things put in any shipping box wait in one shared pool and are paid for at the next midnight, at the market's prices plus a bonus (stage 7).
const ship = new Map();                                         // item number -> how many are waiting
const shipCount = () => { let n = 0; for (const v of ship.values()) n += v; return n; };
const shipPrice = id => Math.round((SELL[id] || 0) * (1 + SHIP_BONUS));      // stage 7: the box pays a little more than the market (SHIP_BONUS in 02g_stage7.js)
const shipValue = () => { let t = 0; for (const [id, n] of ship) t += n * shipPrice(id); return t; };
function shipPut(id, all) {                                     // from the bag into the box. Returns how many went in
  const have = countItem(id), n = all ? have : Math.min(1, have); if (!n || !SELL[id]) return 0;
  takeItem(id, n); ship.set(id, (ship.get(id) || 0) + n); renderHotbar(); pickupSound(); return n;
}
function shipPutAll() { let n = 0; for (const id of Object.keys(SELL).map(Number)) n += shipPut(id, true); if (!n) toast('You have nothing the market buys.', 2.4); return n; }
function shipTake(id, all) {                                    // changed your mind: from the box back into the bag
  const have = ship.get(id) || 0, want = all ? have : Math.min(1, have); if (!want) return 0;
  const left = addItem(id, want), got = want - left; if (got <= 0) { toast('Your bag is full.', 2); return 0; }
  if (have - got <= 0) ship.delete(id); else ship.set(id, have - got); renderHotbar(); pickupSound(); return got;
}
function shipPay() {                                            // at midnight. Returns the news, or '' if the box was empty
  const n = shipCount(), total = shipValue(); if (!n) return '';
  ship.clear(); addMoney(total); coinSound();
  return 'The shipping box paid ' + coinText(total) + ' for ' + n + (n === 1 ? ' thing' : ' things') + ', including a ' + Math.round(SHIP_BONUS * 100) + '% bonus.';
}

// ---- fertiliser: use it on a young plant and, if the soil is watered, the plant grows 2 days in one night (once)
function fertUse(it, tg) {
  if (!tg || tg.b !== B.CROP) { hint('Aim at a planted crop and use the fertiliser on it.'); return; }
  const c = crops.get(idx(tg.x, tg.y, tg.z)); if (!c) return;
  if (cropReady(c)) { hint('This one is ripe already. Harvest it.'); return; }
  if (c.f) { hint('This plant is already fertilised.'); return; }
  c.f = 1; it.n--; if (it.n <= 0) inv[sel] = null; renderHotbar(); spawnParticles(tg.x, tg.y, tg.z, B.DIRT, 8); noise(.1, 2200, .1, 2); P.punch = .25;
  toast(CROPS[c.t].name + ' fertilised. Water it: tonight it grows 2 days.', 3);
}

// ---- shop upgrades: fertiliser, a bigger bag, and tool upgrades paid in coins instead of bars
const buyFert = n => buyStack(FERT, n, FERT_PRICE);
const bagStep = () => BAG_STEPS.find(([n]) => n > inv.length);   // [slots, coins] of the next bag, or undefined when the bag is as big as it gets
function buyBag() {
  const st = bagStep(); if (!st) { toast('Your bag is as big as it gets.', 2); return false; }
  if (S.money < st[1]) { toast('Not enough coins. The next bag costs ' + st[1] + '.', 2.4); return false; }
  addMoney(-st[1]); while (inv.length < st[0]) inv.push(null); coinSound(); renderHotbar(); toast('A bigger bag! You now have ' + st[0] + ' slots.', 3); return true;
}
const upgradeCoins = r => 2 * r.cost.reduce((s, [id, n]) => s + n * SELL[id], 0);          // twice what the bars would sell for
const upgradeRecipes = () => RECIPES.filter(r => r.up && toolAt(r.up, upTo(r) - 1));        // the upgrades for the tools Jose carries (the next level of each)
function buyToolUpgrade(r) {
  const s = toolAt(r.up, upTo(r) - 1); if (!s) { toast('You need a ' + LEVEL_NAMES[upTo(r) - 1].toLowerCase() + ' ' + itemName(r.up).toLowerCase() + ' to upgrade.', 2.4); return false; }
  const price = upgradeCoins(r); if (S.money < price) { toast('Not enough coins. That upgrade costs ' + price + '.', 2.4); return false; }
  addMoney(-price); s.lvl = upTo(r); if (r.up === CAN) s.w = canMax(s); coinSound(); renderHotbar();
  toast('Your ' + itemName(r.up).toLowerCase() + ' is now ' + LEVEL_NAMES[s.lvl].toLowerCase() + '.', 2.4); return true;
}

// ---- worlds saved before stage 6: bars are melted at a furnace now, so Jose gets one
function upgradeStage6() { ship.clear(); addItem(B.FURNACE, 1); S.stage6Intro = true; }
function stage6Hints(delay) {
  const d = delay || 0;
  setTimeout(() => S.mode === 'play' && toast('New: a furnace! Place it and use it to melt ore into bars. Copper, silver and gold bars are made there now, not at the workbench.', 8), d);
  setTimeout(() => S.mode === 'play' && toast('New: a shipping box (workbench). Put things in it and it pays you at midnight, so no more trips to the market.', 8), d + 8500);
  setTimeout(() => S.mode === 'play' && toast('New: sheep and pigs at the market. Two fed grown animals in one pen can have a baby. The market also sells fertiliser, a bigger bag and tool upgrades.', 9), d + 17000);
}
