
// ------------------------------------------------------------------ stage 7: the coop and barn screen
// Use a coop or barn with an empty hand to open it. Feed everyone, collect what they made, take an animal out or put one in. The rules are in 05g_stage7.js.
function renderBarn() {
  const i = S.barn, Bd = BARNS[world[i]], L = $('baList'), panel = $('ovBarn').firstElementChild, scroll = panel.scrollTop; L.innerHTML = '';
  if (!Bd) { $('baTitle').textContent = 'Barn'; $('baInfo').textContent = ''; return; }
  const a = barnAnimals(i), name = barnName(i);
  $('baTitle').textContent = Bd.name;
  $('baInfo').textContent = 'Holds ' + Bd.cap + ' ' + Bd.what + '. They are safe inside, so no fence is needed. Feed them hay each day and collect what they make in the morning. The farm holds ' + MAX_ANIMALS + ' animals in all (' + animalTotal() + ' now).';
  const head = t => { const h = document.createElement('h3'); h.textContent = t; L.appendChild(h); };
  const note = t => { const p = document.createElement('p'); p.className = 'small'; p.textContent = t; L.appendChild(p); };
  head('Inside (' + a.length + ' of ' + Bd.cap + ')');
  if (!a.length) note('Nobody lives here yet. Put an animal in from your bag below, or hold one and use the ' + name + '.');
  else {
    const hungry = a.filter(x => !(x.baby > 0) && !x.fed && !x.ready).length, ready = a.filter(x => x.ready).length, hay = countItem(HAY), feedN = Math.min(hungry, hay);
    L.appendChild(mkRow(icon(HAY), 'Feed everyone', hungry ? hungry + (hungry === 1 ? ' is hungry.' : ' are hungry.') + ' One hay each, and you have ' + hay + '.' : 'Nobody is hungry.',
      [['Feed ' + feedN, () => { const n = barnFeed(i); if (n) toast('Fed ' + n + (n === 1 ? ' animal.' : ' animals.') + ' They will have something tomorrow morning.', 2.6); }, !feedN]]));
    const first = a.find(x => x.ready);
    L.appendChild(mkRow(icon(ANI[(first || a[0]).k].prod), 'Collect everything', ready ? ready + ' ready: ' + (Bd.kinds.length === 1 ? 'eggs' : 'milk, wool and truffles') + ' go into your bag.' : 'Nothing is ready yet.',
      [['Collect ' + ready, () => { barnCollect(i); }, !ready]]));
    a.forEach((x, j) => { const A = ANI[x.k], baby = x.baby > 0;
      const state = baby ? 'Baby ' + A.kid + '. Grown up in ' + x.baby + (x.baby === 1 ? ' night.' : ' nights.') : x.ready ? 'Has ' + itemName(A.prod).toLowerCase() + ' ready.' : x.fed ? 'Fed. Back tomorrow.' : 'Hungry.';
      L.appendChild(mkRow(tileIcon(A.face), baby ? A.kid[0].toUpperCase() + A.kid.slice(1) : A.name, state, [['Take out', () => { barnTake(i, j); }, baby]])); });
  }
  head('Your bag');
  const ids = ANI.filter((A, k) => Bd.kinds.includes(k)).map(A => A.item).filter(id => countItem(id) > 0);
  if (!ids.length) note('You have no ' + Bd.what + ' with you. Buy some at the market.');
  for (const id of ids) { const A = ANI[animalOfItem(id)], n = countItem(id);
    L.appendChild(mkRow(tileIcon(A.face), A.name + (n > 1 ? ' \u00d7' + n : ''), 'Put it inside the ' + name + '.', [['Put in', () => { barnPut(i, inv.findIndex(s => s && s.id === id)); }, a.length >= Bd.cap]])); }
  panel.scrollTop = scroll;
}
$('baClose').addEventListener('click', () => setMode('play'));
