
// ------------------------------------------------------------------ stage 3: the crafting screen and the chest screen
// The rules (recipes, craft(), chests) are in 05c_craft.js.
function nearBench() {                                       // a workbench within a few steps counts, so C and the Bag button work next to one
  const x0 = Math.floor(P.x), y0 = Math.floor(P.y), z0 = Math.floor(P.z);
  for (let x = x0 - 4; x <= x0 + 4; x++) for (let y = y0 - 2; y <= y0 + 3; y++) for (let z = z0 - 4; z <= z0 + 4; z++) if (get(x, y, z) === B.WORKBENCH) return true;
  return false;
}
function openCraft(bench, furnace) { S.bench = !!bench || nearBench(); S.furnace = !!furnace || nearFurnace(); setMode('craft'); }
function renderCraft() {
  $('craftTitle').textContent = S.bench ? (S.furnace ? 'Workbench and furnace' : 'Workbench') : S.furnace ? 'Furnace' : 'Crafting';
  $('craftSub').textContent = S.bench || S.furnace ? 'Tap a recipe to make it.' + (S.bench && !S.furnace ? ' Ore is melted into bars at a furnace.' : S.furnace && !S.bench ? ' Everything else is made at a workbench.' : '') : 'By hand you can make planks, sticks, a workbench and torches. Stand next to a workbench (or a furnace for bars), or use one, for the rest.';
  const L = $('recList'), panel = L.parentNode, scroll = panel.scrollTop; L.innerHTML = '';
  RECIPES.forEach(r => {
    const why = whyNot(r), b = document.createElement('button'); b.type = 'button'; b.className = 'rec' + (why ? ' no' : '');
    const need = r.cost.map(([id, n]) => { const have = countItem(id); return '<span class="' + (have >= n ? 'ok' : 'miss') + '">' + n + ' ' + itemName(id).toLowerCase() + ' (have ' + have + ')</span>'; }).concat(r.coins ? ['<span class="' + (S.money >= r.coins ? 'ok' : 'miss') + '">' + r.coins + ' coins (have ' + S.money + ')</span>'] : []).join(', ');
    const note = recipeNeed(r) ? ' <em>Needs a ' + recipeNeed(r) + '.</em>' : r.up && !toolAt(r.up, upTo(r) - 1) ? ' <em>Needs a ' + LEVEL_NAMES[upTo(r) - 1].toLowerCase() + ' ' + itemName(r.up).toLowerCase() + ' in your bag.</em>' : '';
    b.innerHTML = '<img alt=""><span><b></b><small></small></span>';
    b.firstChild.src = icon(recipeOut(r), r.up ? upTo(r) : 0); b.querySelector('b').textContent = recipeTitle(r); b.querySelector('small').innerHTML = need + note;
    b.addEventListener('click', () => { craft(r); renderCraft(); if (padSeen) updatePadFocus(); });
    L.appendChild(b); });
  panel.scrollTop = scroll;
}
$('bagCraft').addEventListener('click', () => openCraft(false));
$('craftClose').addEventListener('click', () => setMode('play'));

// ---- chest: the chest's 27 slots on top, Jose's bag and hotbar below. Tap an item, then tap where it goes.
let chHeld = null;                                           // 'c5' is chest slot 5, 'b12' is bag slot 12
function openChest(x, y, z) { const i = idx(x, y, z); if (!chests.has(i)) chests.set(i, new Array(27).fill(null)); S.chest = i; setMode('chest'); }
const chRef = k => [k[0] === 'c' ? chests.get(S.chest) : inv, +k.slice(1)];
function renderChest() {
  const g = $('chGrid'), bg = $('chBag'), cs = chests.get(S.chest);
  if (!cs) { setMode('play'); return; }
  const ship = world[S.chest] === B.SHIPBOX; $('chTitle').textContent = ship ? 'Shipping box' : 'Chest';
  const mk = (parent, k, cls) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'slot' + cls; b.dataset.k = k; b.dataset.slot = k; b.innerHTML = '<img alt=""><b></b>'; b.addEventListener('click', () => chestTap(k)); parent.appendChild(b); };
  if (!g.children.length) for (let i = 0; i < 27; i++) mk(g, 'c' + i, '');
  if (bg.children.length !== inv.length) { bg.innerHTML = '';                                                    // the bag part is drawn again when a bigger bag was bought
    const order = []; for (let i = 9; i < inv.length; i++) order.push(i); for (let i = 0; i < 9; i++) order.push(i);
    order.forEach((n, j) => mk(bg, 'b' + n, j >= inv.length - 9 ? ' hot' : '')); }
  for (const grid of [g, bg]) for (const b of grid.children) { const [arr, i] = chRef(b.dataset.k); paintSlot(b, arr[i]); b.classList.toggle('held', b.dataset.k === chHeld); b.classList.toggle('sel', b.dataset.k === 'b' + sel); }
  const h = chHeld && chRef(chHeld)[0][chRef(chHeld)[1]];
  $('chInfo').textContent = h ? 'Holding ' + itemLabel(h) + (h.n > 1 ? ' \u00d7' + h.n : '') + '. Tap another slot to move it there.' : ship ? (shipWaiting() ? 'Waiting to be paid at midnight: ' + coinText(shipWaiting()) + '. ' : '') + 'Put in anything the market buys. It is sold at midnight.' : 'Tap an item, then tap a slot to move it. Chest on top, your bag below.';
}
function chestTap(k) {
  const [arr, i] = chRef(k);
  if (chHeld === null) { if (arr[i]) chHeld = k; }
  else { if (chHeld !== k) { const [fa, fi] = chRef(chHeld);
      if (world[S.chest] === B.SHIPBOX && (k[0] !== chHeld[0]) && !shipOk(k[0] === 'c' ? fa[fi] : arr[i])) toast('The shipping box only takes things the market buys.', 2.4);       // what goes into the box (also the item swapped into it) must be sellable
      else moveSlot(fa, fi, arr, i); } chHeld = null; }
  renderChest(); renderHotbar();
}
$('chClose').addEventListener('click', () => setMode('play'));
