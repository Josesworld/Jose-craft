
// ------------------------------------------------------------------ stage 4: the market screen
// Sell crops, eggs, milk and bars. Buy seeds, hay, chickens and cows. The rules (sellItem, buySeed, buyAnimal...) are in 05d_market.js.
function openMarket() { setMode('market'); }
const tileIconCache = {};
function tileIcon(name) {                                       // a picture straight from the atlas, for things that are not items (the animals)
  if (tileIconCache[name]) return tileIconCache[name];
  const c = document.createElement('canvas'); c.width = c.height = 48; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; const [tx, ty] = T[name];
  x.drawImage(atlas, tx * 16, ty * 16, 16, 16, 0, 0, 48, 48); return tileIconCache[name] = c.toDataURL();
}
function mkRow(img, title, sub, btns) {
  const d = document.createElement('div'); d.className = 'mrow'; d.innerHTML = '<img alt=""><span><b></b><small></small></span><div class="bts"></div>';
  d.firstChild.src = img; d.querySelector('b').textContent = title; d.querySelector('small').textContent = sub;
  for (const [label, fn, off] of btns) { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn' + (off ? ' no' : ''); b.textContent = label; b.addEventListener('click', () => { fn(); if (S.mode === 'machine') renderMachine(); else renderMarket(); if (padSeen) updatePadFocus(); }); d.lastChild.appendChild(b); }
  return d;
}
function renderMarket() {
  const panel = $('ovMarket').firstElementChild, scroll = panel.scrollTop, L = $('mkList'); L.innerHTML = '';
  $('mkCoins').textContent = 'You have ' + coinText(S.money) + '.';
  const head = t => { const h = document.createElement('h3'); h.textContent = t; L.appendChild(h); };
  // selling
  head('Sell');
  const sellIds = Object.keys(SELL).map(Number).filter(id => countItem(id) > 0);
  if (!sellIds.length) { const p = document.createElement('p'); p.className = 'small'; p.textContent = 'Nothing to sell yet. The market buys crops, eggs, milk, metal bars, wine, preserves and cheese.'; L.appendChild(p); }
  else {
    const total = sellIds.reduce((s, id) => s + countItem(id) * SELL[id], 0);
    L.appendChild(mkRow(icon(GBAR), 'Sell everything', 'Everything the market buys, all in one go.', [['Sell all (' + total + ')', sellEverything]]));
    for (const id of sellIds) { const n = countItem(id);
      L.appendChild(mkRow(icon(id), itemName(id) + ' \u00d7' + n, SELL[id] + ' coins each', [['Sell 1', () => sellItem(id, false)], n > 1 ? ['Sell all (' + n * SELL[id] + ')', () => sellItem(id, true)] : null].filter(Boolean))); } }
  // seeds and hay
  head('Seeds and hay');
  const sNow = calNow().s, order = CROPS.map((c, ci) => ci).sort((a, b) => (CROPS[a].si === sNow ? 0 : 1) - (CROPS[b].si === sNow ? 0 : 1) || CROPS[a].si - CROPS[b].si || a - b);   // this season's seeds first
  if (sNow === 3) { const p = document.createElement('p'); p.className = 'small'; p.textContent = 'No seeds in winter: nothing grows in the snow. Use the quiet month for machines, mining and building. Spring comes in ' + (calNow().left + 1) + (calNow().left ? ' days.' : ' day.'); L.appendChild(p); }
  for (const ci of order) { const cr = CROPS[ci], ok = cr.si === sNow;
    L.appendChild(mkRow(icon(seedOf(ci)), cr.name + ' seeds', ok ? seedCost(ci) + ' coins each. Ripe in ' + cr.days + ' watered days and sells for ' + cr.sell + (cr.regrow ? ', then more every ' + cr.regrow + ' days.' : '.') : SEASONS[cr.si] + ' crop. Sold in ' + SEASONS[cr.si] + '.',
      ok ? [['Buy 1', () => buySeed(ci, 1), S.money < seedCost(ci)], ['Buy 10 (' + seedCost(ci) * 10 + ')', () => buySeed(ci, 10), S.money < seedCost(ci) * 10]] : [])); }
  L.appendChild(mkRow(icon(HAY), 'Hay', HAY_PRICE + ' coins each. Feeds a chicken or a cow for a day. Long grass gives it free.', [['Buy 1', () => buyHay(1), S.money < HAY_PRICE], ['Buy 10 (' + HAY_PRICE * 10 + ')', () => buyHay(10), S.money < HAY_PRICE * 10]]));
  // animals
  head('Animals (' + animals.length + ' of ' + MAX_ANIMALS + ')');
  ANI.forEach((A, k) => L.appendChild(mkRow(tileIcon(k ? 'cowFace' : 'chkFace'), A.name, A.price + ' coins. Feed it hay each day and it gives ' + itemName(A.prod).toLowerCase() + ' next morning, worth ' + SELL[A.prod] + '. You get it as an item: build a fence pen, then hold it and use it inside the pen. Hold Dig on an animal to pick it up again.',
    [['Buy', () => buyAnimal(k), S.money < A.price]])));
  panel.scrollTop = scroll;
}
$('mkClose').addEventListener('click', () => setMode('play'));
