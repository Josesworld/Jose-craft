// ---- test options (pause menu): unlimited items and cash, next day, next season, go home
// Unlimited items and cash (`opts.test`, saved with the world's options) does five things:
//   1. coins are kept at TEST_CASH (999999) in every screen (market, shipping box and so on),
//   2. while Jose is playing, every stack in the bag is topped up to a full stack (the watering can is topped up with water too),
//   3. if he uses up the last of what is in his hand (the last block, seed packet or hay), the stack comes straight back,
//   4. crafting and upgrades are free (`whyNot` in 05c_craft.js does not look at the cost),
//   5. `takeItem` takes nothing, so machines, the shipping box, the barn and the market never use anything up.
// Turning it off puts the coins back to what they were when it was turned on (`opts.testCash`). The bag keeps whatever it holds.
const TEST_CASH = 999999;
const stackMax = id => id >= 100 && ITEMS[id].max || 99;                          // the same rule as addItem
let testHeld = null;                                                                // the stack Jose held at the end of the last frame (to put it back if he uses the last one)
function testTopUp() {                                                              // called at the end of every frame
  if (!opts.test) { testHeld = null; return; }
  if (S.money < TEST_CASH) { S.money = TEST_CASH; updateCoinHud(); }
  if (S.mode !== 'play') { testHeld = null; return; }                               // in the bag and chest screens stacks are moved about: leave them alone
  let changed = false;
  if (testHeld && testHeld.sel === sel && !inv[sel]) { inv[sel] = Object.assign({}, testHeld.s); changed = true; }
  for (const s of inv) { if (!s) continue; const mx = stackMax(s.id);
    if (s.n < mx) { s.n = mx; changed = true; }
    if (s.id === CAN && s.w != null && s.w < canMax(s)) { s.w = canMax(s); changed = true; } }
  if (changed) renderHotbar();
  testHeld = inv[sel] ? { sel, s: Object.assign({}, inv[sel]) } : null;
}
function setTest(on) {
  on = !!on; if (on === !!opts.test) return;
  opts.test = on;
  if (on) { opts.testCash = S.money; testTopUp(); toast('Unlimited items and cash are on. Your bag stays full, crafting is free and the coins never run out.', 4.5); }
  else { if (opts.testCash != null) S.money = opts.testCash; delete opts.testCash; testHeld = null; updateCoinHud(); toast('Unlimited items and cash are off. Your coins are back to ' + S.money + '.', 4.5); }
  syncMenu(); save();
}
function skipDays(n) {                                                              // n real nights in a row: the same newDay() work as sleeping, waking at 7 am each time
  let msg = ''; for (let i = 0; i < n; i++) { S.time = (Math.floor(S.time / 1440) + 1) * 1440 + 420; msg = checkNewDay(true); }
  S.fish = null; save(); return msg;
}
function skipDay() { const msg = skipDays(1); setMode('play'); toast('Next morning. ' + seasonDate(S.lastDay) + '. ' + msg, 7); }
function skipSeason() { const msg = skipDays(calNow().left + 1); setMode('play'); toast('A new season. ' + seasonDate(S.lastDay) + '. ' + msg, 7); }       // to day 1 of the next season
function goHome() { [P.x, P.y, P.z] = S.spawn; P.vx = P.vy = P.vz = 0; P.climb = null; P.onGround = false; setMode('play'); toast('Back home.', 2); }
