
// ------------------------------------------------------------------ stage 5: the machine screen
// Use a keg, preserves jar or cheese press to open it. Load crops (or milk), collect what is ready. The rules are in 05e_seasons.js.
function openMachine(x, y, z) { S.mach = idx(x, y, z); setMode('machine'); }
function renderMachine() {
  const i = S.mach, M = machInfo(i), L = $('mcList'), panel = $('ovMachine').firstElementChild, scroll = panel.scrollTop; L.innerHTML = '';
  if (!M) { $('mcTitle').textContent = 'Machine'; $('mcInfo').textContent = ''; return; }
  const b = world[i], m = machines.get(i), busy = m && m.n > 0;
  $('mcTitle').textContent = M.name;
  $('mcInfo').textContent = M.info || 'Turns ' + M.what + ' in ' + M.days + (M.days === 1 ? ' day' : ' days') + '. Worth ' + M.mult + ' times as much. Holds ' + M.cap + ' at a time.';
  const head = t => { const h = document.createElement('h3'); h.textContent = t; L.appendChild(h); };
  head(busy ? 'Inside' : 'Empty');
  if (busy) {
    const d = m.ready - S.lastDay, name = itemName(m.out) + ' \u00d7' + m.n;
    if (machReady(m)) L.appendChild(mkRow(icon(m.out), name, 'Ready! Worth ' + SELL[m.out] + ' coins each at the market.', [['Collect', () => { collectMachine(i); }]]));
    else L.appendChild(mkRow(icon(m.out), name, 'Ready in ' + d + (d === 1 ? ' day' : ' days') + '. Each is worth ' + SELL[m.out] + ' coins.', []));
  } else { const p = document.createElement('p'); p.className = 'small'; p.textContent = 'Nothing inside. Load something from your bag.'; L.appendChild(p); }
  head('Load from your bag');
  const ids = M.ids ? M.ids() : b === B.PRESS ? [MILK] : CROPS.map((c, ci) => vegOf(ci)), have = ids.filter(id => countItem(id) > 0);
  if (!have.length) { const p = document.createElement('p'); p.className = 'small'; p.textContent = M.empty || (b === B.PRESS ? 'You have no milk. Feed a cow and collect its milk in the morning.' : 'You have no crops. Harvest some, then bring them here.'); L.appendChild(p); }
  const room = M.cap - (busy ? m.n : 0), blocked = busy && (machReady(m));
  for (const id of have) { const n = countItem(id), k = Math.min(n, room), out = machMakes(b, id), same = !busy || m.in === id;
    const go = cnt => () => { const r = loadMachine(i, id, cnt); if (typeof r === 'string') toast(r, 2.4); else toast('Loaded ' + r + ' ' + itemName(id).toLowerCase() + '.', 1.6); };
    L.appendChild(mkRow(icon(id), itemName(id) + ' \u00d7' + n, 'Makes ' + itemName(out).toLowerCase() + ', worth ' + SELL[out] + ' each (the ' + (M.inName || (b === B.PRESS ? 'milk' : 'crop')) + ' sells for ' + SELL[id] + ').',
      [['Load 1', go(1), blocked || !same || room < 1], k > 1 ? ['Load ' + k, go(k), blocked || !same] : null].filter(Boolean))); }
  panel.scrollTop = scroll;
}
$('mcClose').addEventListener('click', () => setMode('play'));
