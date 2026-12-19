
// ------------------------------------------------------------------ stage 6: the shipping box screen
// Use a shipping box to open it. Put things in from the bag (or take them back out). The box pays at midnight. The rules are in 05f_stage6.js.
function openShip() { setMode('ship'); }
function renderShip() {
  const panel = $('ovShip').firstElementChild, scroll = panel.scrollTop, L = $('shList'); L.innerHTML = '';
  const n = shipCount();
  $('shInfo').textContent = n ? n + (n === 1 ? ' thing is' : ' things are') + ' in the box. It pays ' + coinText(shipValue()) + ' at midnight.' : 'The box is empty. Whatever you put in is paid for at midnight.';
  const head = t => { const h = document.createElement('h3'); h.textContent = t; L.appendChild(h); };
  const note = t => { const p = document.createElement('p'); p.className = 'small'; p.textContent = t; L.appendChild(p); };
  head('In the box');
  if (!n) note('Nothing yet.');
  for (const [id, c] of ship) L.appendChild(mkRow(icon(id), itemName(id) + ' \u00d7' + c, SELL[id] + ' coins each, ' + c * SELL[id] + ' in all', [['Take back 1', () => shipTake(id, false)], c > 1 ? ['Take back all', () => shipTake(id, true)] : null].filter(Boolean)));
  head('Your bag');
  const ids = Object.keys(SELL).map(Number).filter(id => countItem(id) > 0);
  if (!ids.length) note('You have nothing the box takes. It takes the same things as the market: crops, eggs, milk, wool, truffles, bars, wine, preserves and cheese.');
  else {
    const total = ids.reduce((s, id) => s + countItem(id) * SELL[id], 0);
    L.appendChild(mkRow(icon(B.SHIPBOX), 'Ship everything', 'All of it at once, worth ' + total + ' coins.', [['Ship all (' + total + ')', shipPutAll]]));
    for (const id of ids) { const c = countItem(id);
      L.appendChild(mkRow(icon(id), itemName(id) + ' \u00d7' + c, SELL[id] + ' coins each', [['Put in 1', () => shipPut(id, false)], c > 1 ? ['Put in all (' + c * SELL[id] + ')', () => shipPut(id, true)] : null].filter(Boolean))); } }
  panel.scrollTop = scroll;
}
$('shClose').addEventListener('click', () => setMode('play'));
