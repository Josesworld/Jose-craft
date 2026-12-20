
// ------------------------------------------------------------------ hotbar, bag, messages
const hbSlots = [];
for (let i = 0; i < 9; i++) { const b = document.createElement('button'); b.type = 'button'; b.className = 'slot'; b.innerHTML = '<img alt=""><b></b>';
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); selectSlot(i); }); $('hotbar').appendChild(b); hbSlots.push(b); }
function paintSlot(el, s) { const img = el.firstChild; if (s) { const key = s.id + '_' + (s.lvl > 0 ? s.lvl : 0); if (img.dataset.id !== key) { img.src = icon(s.id, s.lvl); img.dataset.id = key; } img.style.visibility = 'visible'; el.lastChild.textContent = s.w != null ? s.w : s.n > 1 ? s.n : ''; el.title = itemLabel(s); } else { img.style.visibility = 'hidden'; img.dataset.id = ''; el.lastChild.textContent = ''; el.title = ''; } }
function renderHotbar() { for (let i = 0; i < 9; i++) { paintSlot(hbSlots[i], inv[i]); hbSlots[i].classList.toggle('sel', i === sel); } }
function selectSlot(i) { sel = (i + 9) % 9; renderHotbar(); const s = inv[sel]; showName(s ? slotLabel(s) : 'Empty hand'); }
function popSlot(id) { const i = inv.findIndex(s => s && s.id === id); if (i >= 0 && i < 9) { const el = hbSlots[i]; el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); } }
let held = -1;
function renderBag() {
  const g = $('bagGrid');
  if (g.children.length !== inv.length) { g.innerHTML = ''; const order = []; for (let i = 9; i < inv.length; i++) order.push(i); for (let i = 0; i < 9; i++) order.push(i);       // a bigger bag (stage 6) has more rows
    order.forEach((k, j) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'slot' + (j >= inv.length - 9 ? ' hot' : ''); b.dataset.slot = k; b.innerHTML = '<img alt=""><b></b>'; b.addEventListener('click', () => bagTap(k)); g.appendChild(b); }); }
  for (const b of g.children) { const k = +b.dataset.slot; paintSlot(b, inv[k]); b.classList.toggle('held', k === held); b.classList.toggle('sel', k === sel); }
  const h = held >= 0 && inv[held];
  $('bagInfo').textContent = h ? 'Holding ' + itemLabel(h) + (h.n > 1 ? ' \u00d7' + h.n : '') + '. Tap another slot to move it there.' : 'Tap an item, then tap another slot to move it. The bottom row is your hotbar.';
}
function bagTap(k) {
  if (held < 0) { if (inv[k]) held = k; }
  else { if (held !== k) moveSlot(inv, held, inv, k); held = -1; }
  renderBag(); renderHotbar();
}
// moves a stack from one slot to another: joins matching stacks (tools never join), otherwise swaps the two. Used by the bag and the chest.
function moveSlot(fromArr, fi, toArr, ti) {
  const a = fromArr[fi], b = toArr[ti], mx = a && a.id >= 100 && ITEMS[a.id].max || 99;
  if (a && b && a.id === b.id && b.n < mx) { const m = Math.min(mx - b.n, a.n); b.n += m; a.n -= m; if (a.n <= 0) fromArr[fi] = null; }
  else { fromArr[fi] = b; toArr[ti] = a; }
}
let toastT = 0, nameT = 0;
function toast(msg, secs) { const t = $('toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), (secs || 3.5) * 1000); }
function showName(s) { const n = $('itemName'); n.textContent = s; n.style.opacity = 1; clearTimeout(nameT); nameT = setTimeout(() => n.style.opacity = 0, 1400); }
function clockText() { const m = Math.floor(S.time % 1440), cal = calOf(Math.floor(S.time / 1440)); let h = Math.floor(m / 60); const mi = Math.floor(m % 60 / 10) * 10, ap = h < 12 ? 'am' : 'pm'; h = h % 12 || 12; return SEASONS[cal.s] + ' ' + cal.d + ', ' + h + ':' + String(mi).padStart(2, '0') + ' ' + ap + (S.rain ? (cal.s === 3 ? ', snow' : ', rain') : ''); }
function clockSub() { const c = calOf(Math.floor(S.time / 1440)); return 'Year ' + c.y + ' \u00b7 ' + (c.left ? c.left + (c.left === 1 ? ' day' : ' days') + ' left in ' : 'last day of ') + SEASONS[c.s]; }
const isTouchUI = () => document.body.classList.contains('touch');
function firstHints() {
  const t = isTouchUI(), pad = !!padSeen;
  const dig = t ? 'Hold Dig' : pad ? 'Hold RT' : 'Hold the left mouse button', place = t ? 'tap Place' : pad ? 'press LT' : 'right-click';
  toast("Welcome to Jose's hideout! " + dig + ' on a tree trunk to collect logs.', 6);
  setTimeout(() => S.mode === 'play' && toast('Then ' + place + ' to build with what you collect.', 5), 6500);
  setTimeout(() => S.mode === 'play' && toast("Dig mud from the pond's edge. On dry ground it grows into grass.", 6), 12500);
  farmHints(19000); craftHints(42000); S.toldCraft = true; shopHints(66000); seasonHints(92000); stage6Hints(118000); stage7Hints(146000); stage8Hints(174000);
}
function shopHints(delay) {
  const d = delay || 0, t = isTouchUI(), use = t ? 'tap Use' : padSeen ? 'press LT' : 'right-click';
  setTimeout(() => S.mode === 'play' && toast('The market stall by the cabin buys your crops and sells seeds. Aim at it and ' + use + '.', 7), d);
  setTimeout(() => S.mode === 'play' && toast('Buy a chicken or a cow at the market. Dig long grass for hay, feed them, and collect eggs and milk in the morning.', 8), d + 7500);
  setTimeout(() => S.mode === 'play' && toast('Fences keep animals in. A gate lets you walk through. Silver and gold ore hide deep underground.', 8), d + 16000);
}
function craftHints(delay) {
  const d = delay || 0, t = isTouchUI(), open = t ? 'tap Bag, then Crafting' : padSeen ? 'press X, then choose Crafting' : 'press C';
  setTimeout(() => S.mode === 'play' && toast('Logs make planks, planks make sticks and a workbench. ' + open[0].toUpperCase() + open.slice(1) + ' to craft.', 7), d);
  setTimeout(() => S.mode === 'play' && toast('Place the workbench and use it to make an axe, pickaxe, shovel, chest and fence. Tools dig faster.', 7), d + 7500);
  setTimeout(() => S.mode === 'play' && toast('Coal and a stick make torches. Copper ore hides deep in the stone: melt it into bars at a furnace (10 stone, made at the workbench) to upgrade tools.', 8), d + 15000);
}
function farmHints(delay) {
  const d = delay || 0, t = isTouchUI(), use = t ? 'tap Use' : padSeen ? 'press LT' : 'right-click';
  setTimeout(() => S.mode === 'play' && toast('Jose has a hoe, a watering can and seeds. Pick the hoe, aim at grass and ' + use + ' to till the soil.', 7), d);
  setTimeout(() => S.mode === 'play' && toast('Plant seeds on tilled soil and water them every day. Fill the can at the pond.', 7), d + 7500);
  setTimeout(() => S.mode === 'play' && toast('After 6 pm, ' + use + ' on the bed in your cabin to sleep. Watered crops grow overnight.', 7), d + 15000);
}

// ------------------------------------------------------------------ modes and menus
function openOv(id) { document.querySelectorAll('.ov').forEach(o => o.classList.toggle('open', o.id === id)); padFocus = 0; if (padSeen) updatePadFocus(); }
function setMode(m) {
  const was = S.mode; S.mode = m; document.body.dataset.mode = m;
  if (m !== 'play') { finishSleep(); S.fish = null; }                // a cast fishing line comes in when a screen opens
  input.keys.clear(); input.mouseDig = input.digBtn = input.jumpBtn = input.useHeld = false; input.stick = [0, 0];
  if (m === 'play') { openOv(null); lockPointer(); }
  else { if (document.pointerLockElement) document.exitPointerLock(); }
  if (m === 'menu') { syncMenu(); openOv('ovMenu'); if (was === 'play') save(); }
  else if (m === 'bag') { held = -1; renderBag(); openOv('ovBag'); }
  else if (m === 'craft') { renderCraft(); openOv('ovCraft'); }
  else if (m === 'chest') { chHeld = null; renderChest(); openOv('ovChest'); }
  else if (m === 'market') { renderMarket(); openOv('ovMarket'); }
  else if (m === 'machine') { renderMachine(); openOv('ovMachine'); }
  else if (m === 'ship') { renderShip(); openOv('ovShip'); }
  else if (m === 'barn') { renderBarn(); openOv('ovBarn'); }
  else if (m === 'help') { S.back = was === 'help' ? S.back : was; openOv('ovHelp'); }
  else if (m === 'title') openOv('ovTitle');
  updateClickHint();
}
function toggleView() { opts.third = !opts.third; toast(opts.third ? 'Camera: behind Jose' : "Camera: Jose's eyes", 1.6); syncMenu(); }
function syncMenu() {
  $('mView').textContent = 'Camera: ' + (opts.third ? 'behind' : 'eyes'); $('mJump').textContent = 'Auto-jump: ' + (opts.autojump ? 'on' : 'off');
  $('mTest').textContent = 'Unlimited items + cash: ' + (opts.test ? 'on' : 'off'); $('mSound').textContent = 'Sound: ' + (opts.sound ? 'on' : 'off'); $('mFar').textContent = 'View: ' + (opts.far === 'near' ? 'near (faster)' : 'far'); $('mSens').value = opts.sens;
}
const confirmBtn = (el, label, ask, fn) => { let armed = 0; el.textContent = label; el.addEventListener('click', () => { if (armed) { clearTimeout(armed); armed = 0; el.textContent = label; fn(); } else { el.textContent = ask; armed = setTimeout(() => { armed = 0; el.textContent = label; }, 3500); } }); };
$('bPlay').addEventListener('click', () => { audio(); setMode('play'); if (!S.started) { S.started = true; save(); firstHints(); }
  else if (S.farmIntro || S.craftIntro || S.shopIntro || S.seasonIntro || S.stage6Intro || S.stage7Intro || S.stage8Intro) { let d = 1500; if (S.farmIntro) { farmHints(d); d += 23000; } if (S.craftIntro) { craftHints(d); d += 23000; } if (S.shopIntro) { shopHints(d); d += 25000; } if (S.seasonIntro) { seasonHints(d); d += 26000; } if (S.stage6Intro) { stage6Hints(d); d += 27000; } if (S.stage7Intro) { stage7Hints(d); d += 21000; } if (S.stage8Intro) stage8Hints(d); S.farmIntro = S.craftIntro = S.shopIntro = S.seasonIntro = S.stage6Intro = S.stage7Intro = S.stage8Intro = false; S.toldCraft = true; save(); } });
$('bHow').addEventListener('click', () => setMode('help'));
confirmBtn($('bNew'), 'New world', 'Tap again: this replaces your saved world', () => { newWorld(); audio(); setMode('play'); firstHints(); });
$('mResume').addEventListener('click', () => setMode('play'));
$('mView').addEventListener('click', toggleView);
$('mJump').addEventListener('click', () => { opts.autojump = !opts.autojump; syncMenu(); });
$('mSound').addEventListener('click', () => { opts.sound = !opts.sound; syncMenu(); });
$('mFar').addEventListener('click', () => { opts.far = opts.far === 'near' ? 'far' : 'near'; syncMenu(); });
$('mSens').addEventListener('input', e => { opts.sens = +e.target.value; });
$('mTest').addEventListener('click', () => setTest(!opts.test));
$('mDay').addEventListener('click', skipDay);
$('mSeason').addEventListener('click', skipSeason);
$('mHome').addEventListener('click', goHome);
$('mTown').addEventListener('click', goTown);
$('mSave').addEventListener('click', () => { if (save()) toast('Saved.', 1.5); });
$('mHow').addEventListener('click', () => setMode('help'));
$('hBack').addEventListener('click', () => setMode(S.back || 'title'));
$('bagClose').addEventListener('click', () => setMode('play'));
$('mExport').addEventListener('click', () => { const txt = JSON.stringify(snapshot()); if (window.top !== window) { (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => toast('Save copied. Paste it into a new text file and name it jose-save.json to keep it.', 6), () => toast("This page can't export here. Open the game from GitHub to export saves.", 5)); return; } const blob = new Blob([txt], { type: 'application/json' }), a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'jose-hideout-3d-save.json'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000); });
$('mImport').addEventListener('click', () => $('importFile').click());
$('importFile').addEventListener('change', e => { const f = e.target.files[0]; if (!f) return; const rd = new FileReader();
  rd.onload = () => { try { applySave(JSON.parse(rd.result)); save(); syncMenu(); toast('Save loaded. Press Resume.'); } catch (err) { toast("That file isn't a Jose's Hideout 3D save."); } e.target.value = ''; }; rd.readAsText(f); });
confirmBtn($('mNew'), 'New world', 'Tap again: this wipes your world', () => { newWorld(); setMode('play'); firstHints(); });

// ------------------------------------------------------------------ saving (in this browser, plus export/import)
const SAVE_KEY = 'jose-hideout-3d-v1';
function b64(u8) { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); }
function unb64(s) { const bin = atob(s), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; }
function rleEncode() { const out = []; let prev = world[0], run = 1; for (let i = 1; i < world.length; i++) { const v = world[i]; if (v === prev && run < 255) run++; else { out.push(run, prev); prev = v; run = 1; } } out.push(run, prev); return b64(new Uint8Array(out)); }
function rleDecode(s) { const u = unb64(s), w = new Uint8Array(WX * WY * WZ); let p = 0; for (let i = 0; i + 1 < u.length; i += 2) { w.fill(u[i + 1], p, p + u[i]); p += u[i]; } if (p !== w.length && p !== w.length / 2) throw new Error('bad world'); return w; }       // a world saved before stage 8 is only the western half (the east half is added by upgradeStage8)
// A slot is saved as [item, count] or, for tools, [item, count, water in the can or null, tool level]. Saves from before stage 3 only have the short forms.
const slotOut = s => !s ? 0 : s.w != null || s.lvl > 0 ? [s.id, s.n, s.w != null ? s.w : null, s.lvl > 0 ? s.lvl : 0] : [s.id, s.n];
const slotIn = a => { if (!a) return null; const s = { id: a[0], n: a[1] }; if (a[2] != null) s.w = a[2]; if (a[3] > 0) s.lvl = a[3]; return s; };
function snapshot() { return { v: 9, barns: [...barns].filter(([i, b]) => b.a.length).map(([i, b]) => [i, b.a.map(x => [x.k, x.fed ? 1 : 0, x.ready ? 1 : 0, x.baby | 0])]), ship: [...ship], cal0: S.cal0 | 0, mach: [...machines].filter(([i, m]) => m.n > 0).map(([i, m]) => [i, m.in, m.out, m.n, m.ready]), money: S.money, animals: animals.map(a => [a.k, +a.x.toFixed(2), +a.y.toFixed(2), +a.z.toFixed(2), a.fed ? 1 : 0, a.ready ? 1 : 0, +a.hx.toFixed(1), +a.hz.toFixed(1), a.baby | 0]), game: 'jose-hideout-3d', seed: S.seed, time: S.time, spawn: S.spawn, world: rleEncode(), p: [P.x, P.y, P.z, P.yaw, P.pitch], inv: inv.map(slotOut), sel,
  farm: { crops: [...crops].map(([i, c]) => [i, c.t, c.d, c.f ? 1 : 0]), rain: !!S.rain, toldWater: !!S.toldWater },
  chests: [...chests].map(([i, c]) => [i, c.map(slotOut)]), toldCraft: !!S.toldCraft,
  active: [...active].map(([i, a]) => [i, Math.round(a.t * 10) / 10, Math.round(a.g)]),
  ents: ents.map(e => { const x = e.ex || {}; return [e.id, e.n, +e.x.toFixed(2), +e.y.toFixed(2), +e.z.toFixed(2), x.w != null ? x.w : null, x.lvl > 0 ? x.lvl : 0]; }), opts, toldMud: !!S.toldMud }; }
let saveWarned = false;
function save() { if (!S.started) return false; try { localStorage.setItem(SAVE_KEY, JSON.stringify(snapshot())); return true; } catch (e) { if (!saveWarned) { saveWarned = true; toast("This browser won't keep your world. Use Menu, Export save to keep a copy."); } return false; } }
function applySave(o) {
  if (!o || o.game !== 'jose-hideout-3d') throw new Error('not a save');
  world = rleDecode(o.world); S.seed = o.seed; S.time = o.time; S.spawn = o.spawn; [P.x, P.y, P.z, P.yaw, P.pitch] = o.p; P.bodyYaw = P.yaw;
  inv = (o.inv || []).map(slotIn); while (inv.length < 27) inv.push(null); sel = o.sel || 0;
  active.clear(); (o.active || []).forEach(([i, t, g]) => active.set(i, { t, g }));
  ents.length = 0; (o.ents || []).forEach(([id, n, x, y, z, w, lvl]) => { const ex = {}; if (w != null) ex.w = w; if (lvl > 0) ex.lvl = lvl;
    ents.push({ id, n, x, y, z, ex: w != null || lvl > 0 ? ex : null, vx: 0, vy: 0, vz: 0, age: 1, spin: Math.random() * 6 }); });
  chests.clear(); (o.chests || []).forEach(([i, sl]) => { if (world[i] === B.CHEST) { const c = sl.map(slotIn); while (c.length < 27) c.push(null); chests.set(i, c); } });
  S.toldCraft = !!o.toldCraft; S.craftIntro = !o.toldCraft;                // worlds from before stage 3 get the crafting hints once
  Object.assign(opts, o.opts || {}); S.toldMud = !!o.toldMud; S.started = true;
  S.lastDay = Math.floor(S.time / 1440); S.sleepT = 0; $('fade').classList.remove('on');
  crops.clear(); const f = o.farm; S.rain = !!(f && f.rain); S.toldWater = !!(f && f.toldWater);
  if (f) (f.crops || []).forEach(([i, t, d, fe]) => { if (world[i] === B.CROP && CROPS[t]) crops.set(i, { t, d, f: fe ? 1 : 0 }); });
  else upgradeOldSave();                                    // a world saved in stage 1: add the hoe, can, seeds and a bed
  animals.length = 0; S.money = 200;
  if (o.v >= 4) { S.money = o.money | 0; (o.animals || []).forEach(([k, x, y, z, fed, ready, hx, hz, baby]) => { if (ANI[k]) { const a = newAnimal(k, x, y, z); a.fed = !!fed; a.ready = !!ready; a.hx = hx; a.hz = hz; a.baby = baby | 0; animals.push(a); } }); }
  else upgradeStage4();                                     // a world saved before stage 4: some coins, silver and gold ore, a market stall
  S.cal0 = 0; machines.clear();
  if (o.v >= 5) { S.cal0 = o.cal0 | 0; (o.mach || []).forEach(([i, a, b2, n, ready]) => { if (isMachine(world[i]) && ITEMS[a] && ITEMS[b2] && n > 0) machines.set(i, { in: a, out: b2, n: Math.min(n, MACH[world[i]].cap), ready }); }); }
  else upgradeStage5();                                     // a world saved before stage 5: today becomes Spring 1
  ship.clear();
  if (o.v >= 6) (o.ship || []).forEach(([id, n]) => { if (ITEMS[id] && SELL[id] && n > 0) ship.set(id, n); });
  else upgradeStage6();                                     // a world saved before stage 6: bars are melted at a furnace now, so Jose gets one
  barns.clear(); S.fish = null;
  if (o.v >= 7) (o.barns || []).forEach(([i, list]) => { const Bd = BARNS[world[i]]; if (!Bd) return;
    const a = list.filter(([k]) => ANI[k] && Bd.kinds.includes(k)).slice(0, Bd.cap).map(([k, fed, ready, baby]) => ({ k, fed: !!fed, ready: !!ready, baby: baby | 0 })); if (a.length) barns.set(i, { a }); });
  else upgradeStage7();                                     // a world saved before stage 7: Jose gets a fishing rod
  if (o.v < 8) upgradeStage8(); else if (o.v < 9) upgradeStage8(true); else layoutTown(S.seed, false);                             // a world saved before stage 8: the east half of the world (the new island and the bridge) is built now
  lookSeason = -1; seasonSync();                            // grass colours and the frozen pond follow the date
  updateCoinHud(); resetWorldState();
  let guard = 0; while (hits(P.x, P.y, P.z) && guard++ < 70) P.y += 1;
}
function resetWorldState() { waterQ.length = 0; decay.length = 0; parts.length = 0; P.vx = P.vy = P.vz = 0; rebuildLighting(); for (const c of chunks) buildChunk(c); renderHotbar(); }
function newWorld() {
  S.seed = (Math.random() * 1e9) | 0; S.spawn = generate(S.seed); S.time = 420; inv = new Array(27).fill(null); sel = 0; active.clear(); ents.length = 0; S.toldMud = false; chests.clear(); S.craftIntro = false;
  crops.clear(); S.rain = false; S.lastDay = 0; S.sleepT = 0; S.toldWater = false; $('fade').classList.remove('on'); giveStarterKit();
  animals.length = 0; S.money = 200; if (opts.test) opts.testCash = 200; S.shopIntro = false; S.cal0 = 0; S.seasonIntro = false; S.stage6Intro = false; S.stage7Intro = false; S.stage8Intro = false; machines.clear(); ship.clear(); barns.clear(); S.fish = null; seasonSync(); updateCoinHud();
  [P.x, P.y, P.z] = S.spawn; P.yaw = P.bodyYaw = Math.PI; P.pitch = -.15; S.started = true; resetWorldState(); save();
}
addEventListener('pagehide', () => save());
document.addEventListener('visibilitychange', () => { if (document.hidden) { save(); if (S.mode === 'play' && isTouchUI()) setMode('menu'); } });
