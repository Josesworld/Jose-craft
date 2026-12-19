
// ------------------------------------------------------------------ stage 5: seasons, ice and artisan machines (rules)
// The calendar counts days from S.cal0 (the day the world began, or the day an old save was upgraded). A season is SEASON_LEN days.
// Only crops of the current season grow. When a season ends, the crops of that season die. Winter freezes the pond. Machines turn crops and milk into worth-more things.

// ---- the calendar
function calOf(day) {                                           // { s: season 0-3, d: day of the season 1..SEASON_LEN, y: year, left: days left after today }
  const n = Math.max(0, day - (S.cal0 | 0)), yl = 4 * SEASON_LEN, r = n % yl;
  return { s: Math.floor(r / SEASON_LEN), d: r % SEASON_LEN + 1, y: Math.floor(n / yl) + 1, left: SEASON_LEN - (r % SEASON_LEN + 1) };
}
const calNow = () => calOf(S.lastDay);
const seasonDate = day => { const c = calOf(day); return SEASONS[c.s] + ' ' + c.d; };
const rainWaters = () => !!S.rain && calNow().s !== 3;        // winter precipitation is snow, and snow does not water the fields
function plantWhy(ci) {                                         // null if this crop can be planted today, otherwise the reason it can't
  const cr = CROPS[ci], cal = calNow();
  if (cr.si !== cal.s) return cal.s === 3 ? 'Nothing grows in winter. Keep the seeds for ' + SEASONS[cr.si] + '.' : cr.name + ' is a ' + SEASONS[cr.si] + ' crop. It would not grow in ' + SEASONS[cal.s] + '.';
  if (cal.left < GROW_DAYS) return 'Too late for ' + cr.name.toLowerCase() + ' this season. It needs ' + GROW_DAYS + ' watered days and ' + SEASONS[cal.s] + ' ends too soon.';
  return null;
}
const seasonCrops = si => CROPS.filter(c => c.si === si).map(c => c.name);

// ---- ice: in winter the open water above sea level (the pond) freezes. Dig a block of ice to make a hole.
function setIce(on) {
  let n = 0;
  for (let i = 0; i < world.length - 1; i++) {
    const y = i % WY, b = world[i]; if (y <= SEA || y >= WY - 1) continue;
    if (on ? (b === B.WATER && world[i + 1] !== B.WATER) : b === B.ICE) { const p = xyzOf(i); setBlock(p[0], p[1], p[2], on ? B.ICE : B.WATER); n++; }      // columns run upwards, so the top water block is changed after the one below it was looked at
  }
  if (on && n) { let g = 0; while (hits(P.x, P.y, P.z) && g++ < 6) P.y += 1; }                                // Jose swimming under new ice is lifted on top of it
  return n;
}

// ---- the look of the land follows the season
let lookSeason = -1;
function seasonLook(si, force) {
  if (si === lookSeason && !force) return; lookSeason = si;
  paintSeasonTiles(si); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas);
  for (const k in iconCache) delete iconCache[k];                                                              // block pictures in the hotbar and bag are drawn from the atlas, so draw them again
  for (const el of hbSlots) if (el.firstChild) el.firstChild.dataset.id = '';
  renderHotbar();
}
const seasonSky = [[1, 1, 1], [1, 1, .96], [1, .93, .86], [.9, .95, 1]];                                         // a small tint on the day light: warm in fall, cool in winter
function seasonSync() { const cal = calNow(); seasonLook(cal.s); setIce(cal.s === 3); }                          // after loading a world or jumping to a date

function changeSeason(from, to) {                               // the first morning of a new season. Returns the news.
  let died = 0; const kinds = {};
  for (const [i, c] of [...crops]) if (world[i] === B.CROP && CROPS[c.t].si !== to) { const p = xyzOf(i); setBlock(p[0], p[1], p[2], B.AIR); died++; kinds[CROPS[c.t].name] = 1; }
  seasonSync();
  let msg = SEASONS[to] + ' has begun!';
  if (died) msg += ' The ' + SEASONS[from].toLowerCase() + ' crops died: ' + died + (died === 1 ? ' plant' : ' plants') + ' gone.';
  msg += to === 3 ? ' Winter is a quiet month. The pond is frozen and nothing grows, but your machines keep working.' : ' ' + SEASONS[to] + ' seeds: ' + seasonCrops(to).join(', ') + '.';
  return msg;
}

// ---- artisan machines. m = { in: the crop going in, out: what comes out, n: how many, ready: the day it is done }
const machines = new Map();
const machReady = m => m.n > 0 && S.lastDay >= m.ready;
function machInfo(i) { const b = world[i]; return isMachine(b) ? MACH[b] : null; }
function loadMachine(i, id, n) {                                // put n of id into the machine. Returns the number loaded, or a reason (string)
  const M = machInfo(i); if (!M) return 'That is not a machine.';
  if (!machTakes(world[i], id)) return M.name + ' makes ' + M.what + '.';
  let m = machines.get(i); if (!m) { m = { in: 0, out: 0, n: 0, ready: 0 }; machines.set(i, m); }
  if (m.n > 0 && machReady(m)) return 'Collect what is ready first.';
  if (m.n > 0 && m.in !== id) return 'It is busy making something else.';
  const k = Math.min(n, M.cap - m.n, countItem(id)); if (k <= 0) return m.n >= M.cap ? 'It is full: ' + M.cap + ' at a time.' : 'You have none to load.';
  takeItem(id, k); if (m.n === 0) { m.in = id; m.out = machMakes(world[i], id); m.ready = S.lastDay + M.days; } m.n += k; renderHotbar(); tone(520, .08, .05); return k;
}
function collectMachine(i) {                                    // take out what is ready. Returns how many were collected
  const m = machines.get(i); if (!m || !machReady(m)) return 0;
  const out = m.out, left = addItem(out, m.n), got = m.n - left; m.n = left; if (m.n <= 0) { m.n = 0; m.in = m.out = 0; }
  if (got) { popSlot(out); coinSound(); } else toast('Your bag is full.', 2);
  return got;
}
function spillMachine(x, y, z) {                                // a machine is dug up: Jose gets the product (if done) or the things he put in (if not)
  const i = idx(x, y, z), m = machines.get(i); machines.delete(i); if (!m || m.n <= 0) return;
  giveOrDrop(machReady(m) ? m.out : m.in, m.n, x + .5, y + .5, z + .5);
}
function machinesNewDay() {                                     // forget machines whose block is gone, and count the ones finishing today
  let done = 0; for (const [i, m] of machines) { if (!isMachine(world[i]) || m.n <= 0) { machines.delete(i); continue; } if (m.ready === S.lastDay) done++; }
  return done;
}
function machineAim(tg) {
  const M = MACH[tg.b], m = machines.get(idx(tg.x, tg.y, tg.z));
  if (!m || m.n <= 0) return M.name + ': use it to turn ' + M.what;
  const name = itemName(m.out).toLowerCase() + (m.n > 1 ? ' \u00d7' + m.n : '');
  if (machReady(m)) return M.name + ': ' + name + ' ready (use to collect)';
  const d = m.ready - S.lastDay; return M.name + ': making ' + name + ', ready in ' + d + (d === 1 ? ' day' : ' days');
}

// ---- worlds saved before stage 5 begin their calendar on the day they are loaded
function upgradeStage5() { S.cal0 = S.lastDay; S.seasonIntro = true; machines.clear(); }
function seasonHints(delay) {
  const d = delay || 0, use = isTouchUI() ? 'tap Use' : padSeen ? 'press LT' : 'right-click';
  setTimeout(() => S.mode === 'play' && toast('New: seasons! Spring, Summer, Fall and Winter, ' + SEASON_LEN + ' days each. It is ' + seasonDate(S.lastDay) + ' now. The date is in the top-left box.', 8), d);
  setTimeout(() => S.mode === 'play' && toast('Only the current season\'s crops grow, and they die when the season ends. Seeds are sold in their own season. Ripening takes 3 watered days.', 8), d + 8500);
  setTimeout(() => S.mode === 'play' && toast('New: a keg (wine), a preserves jar and a cheese press at the workbench. Put crops or milk in, come back later, and sell the results for more.', 8), d + 17000);
}
