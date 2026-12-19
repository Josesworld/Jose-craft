
// ------------------------------------------------------------------ stage 7: fishing, loom, mill, coop and barn (data and pictures)
// New blocks, items, fish, prices, recipes and all their little pictures. The rules are in 05g_stage7.js, the barn screen in 07f_barn_ui.js.
Object.assign(B, { LOOM: 41, MILL: 42, COOP: 43, BARN: 44 });
const ROD = 197, CLOTH = 198, FLOUR = 199, FISH0 = 200;         // item numbers: fishing rod, cloth, flour, then the fish (FISH0 + its place in FISH)
const SHIP_BONUS = .10;                                         // the shipping box pays this much more than the market does
const FISH_WAIT = [5, 14], BITE_WINDOW = 1.6;                   // seconds until a fish bites (shortest, longest) and how long Jose has to react to the bite

// ---- the fish. sell: coins at the market. w: how often it bites compared with the others of its water. sea: the sea (at or below sea level), otherwise the pond.
const FISH = [
  { key: 'carp', name: 'Carp', sell: 20, w: 45, sea: false },
  { key: 'perch', name: 'Perch', sell: 35, w: 35, sea: false },
  { key: 'trout', name: 'Trout', sell: 70, w: 16, sea: false },
  { key: 'goldcarp', name: 'Golden carp', sell: 200, w: 4, sea: false },
  { key: 'sardine', name: 'Sardine', sell: 18, w: 42, sea: true },
  { key: 'bass', name: 'Sea bass', sell: 50, w: 36, sea: true },
  { key: 'tuna', name: 'Tuna', sell: 120, w: 18, sea: true },
  { key: 'sword', name: 'Swordfish', sell: 320, w: 4, sea: true }];

// ---- the loom and the mill work like the keg, jar and press (see MACH in 02e_seasons.js). `takes`, `makes`, `ids`, `empty`, `inName` and `info` are extras those machines don't need.
const MILL_CROPS = ['potato', 'corn', 'sweetpot'].map(k => CROPS.findIndex(c => c.key === k));   // one for each of spring, summer and fall
MACH[B.LOOM] = { key: 'loom', name: 'Loom', days: 1, mult: 2.5, cap: 6, what: 'wool into cloth', takes: id => id === WOOL, makes: () => CLOTH, ids: () => [WOOL],
  empty: 'You have no wool. Feed a sheep and collect its wool in the morning.', inName: 'wool' };
MACH[B.MILL] = { key: 'mill', name: 'Mill', days: 1, mult: 0, cap: 6, what: 'potatoes, corn and sweet potatoes into flour', takes: id => MILL_CROPS.includes(cropOfVeg(id)), makes: () => FLOUR, ids: () => MILL_CROPS.map(vegOf),
  empty: 'You have no potatoes, corn or sweet potatoes. Grow some, then bring them here.', inName: 'crop', info: 'Grinds potatoes, corn and sweet potatoes into flour in 1 day. Holds 6 at a time.' };

// ---- the coop and the barn hold animals without any fence: up to `cap` of the kinds in `kinds` (numbers in ANI: 0 chicken, 1 cow, 2 sheep, 3 pig)
const BARNS = {
  [B.COOP]: { name: 'Coop', cap: 6, kinds: [0], what: 'chickens' },
  [B.BARN]: { name: 'Barn', cap: 6, kinds: [1, 2, 3], what: 'cows, sheep and pigs' } };
const isBarnB = b => !!BARNS[b];

def(B.LOOM, 'Loom', ['loomTop', 'loomTop', 'loomSide'], { hard: 1.4, sound: 'wood', tool: 'axe' });
def(B.MILL, 'Mill', ['millTop', 'millTop', 'millSide'], { hard: 1.6, sound: 'wood', tool: 'axe' });
def(B.COOP, 'Coop', ['coopTop', 'coopTop', 'coopSide'], { hard: 1.2, sound: 'wood', tool: 'axe' });
def(B.BARN, 'Barn', ['barnTop', 'barnTop', 'barnSide'], { hard: 1.6, sound: 'wood', tool: 'axe' });

ITEMS[ROD] = { name: 'Fishing rod', tile: 'rod', max: 1 };
ITEMS[CLOTH] = { name: 'Cloth', tile: 'cloth' };
ITEMS[FLOUR] = { name: 'Flour', tile: 'flour' };
FISH.forEach((F, i) => { ITEMS[FISH0 + i] = { name: F.name, tile: 'fish_' + F.key }; SELL[FISH0 + i] = F.sell; });
SELL[CLOTH] = Math.round(SELL[WOOL] * MACH[B.LOOM].mult);        // cloth is worth 2.5 x the wool
SELL[FLOUR] = 200;                                              // flour is worth 2 x corn, 2.5 x potatoes, 1.7 x sweet potatoes

// ---- recipes (all at a workbench)
RECIPES.push(
  { out: [ROD, 1], cost: [[STICK, 4], [B.PLANKS, 2]], bench: true },
  { out: [B.LOOM, 1], cost: [[B.PLANKS, 8], [STICK, 4], [BAR, 2]], bench: true },
  { out: [B.MILL, 1], cost: [[B.PLANKS, 10], [B.STONE, 8], [BAR, 3]], bench: true },
  { out: [B.COOP, 1], cost: [[B.PLANKS, 12], [STICK, 4]], bench: true },
  { out: [B.BARN, 1], cost: [[B.PLANKS, 20], [B.STONE, 8], [BAR, 2]], bench: true });

// ---- tile positions: atlas rows 19 and 20
['loomTop', 'loomSide', 'millTop', 'millSide', 'coopTop', 'coopSide', 'barnTop', 'barnSide', 'rod', 'cloth', 'flour', 'bobber'].concat(FISH.map(F => 'fish_' + F.key))
  .forEach((n, i) => T[n] = [i % 16, 19 + (i >> 4)]);

// ---- blocks
const WOOD7 = ['#c09a62', '#b88f58', '#c8a46c'], STONE7 = ['#9a9ea6', '#8e9198', '#a4a8b0'];
paint('loomTop', (px, r) => {
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const edge = x < 2 || x > 13 || y < 2 || y > 13;
    px(x, y, edge ? pick(r, ['#8a5a2b', '#80522a', '#946232']) : x % 2 ? '#efe8d6' : '#ddd3bb'); }                               // threads stretched along the frame
  for (let x = 2; x <= 13; x++) { px(x, 4, '#a8362a'); px(x, 5, '#c75a4e'); px(x, 10, '#2f5aa0'); px(x, 11, '#4a78c0'); }              // two woven bands
  for (let y = 2; y <= 13; y++) px(2, y, '#6b4420'); });
paint('loomSide', (px, r) => {
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { let c = x % 2 ? '#efe8d6' : '#ddd3bb';                                  // the stretched threads
    if (x <= 1 || x >= 14) c = pick(r, ['#8a5a2b', '#80522a', '#946232']);                                                             // the two posts
    else if (y <= 1 || y >= 14) c = pick(r, ['#a07840', '#946232', '#a8804a']);                                                       // the top and bottom beams
    else if (y >= 6 && y <= 10) c = ((x + y) >> 1) % 2 ? '#c75a4e' : '#f0e4d0';                                                       // the cloth being woven
    px(x, y, c); }
  for (let x = 2; x <= 13; x++) { px(x, 5, '#8e2a20'); px(x, 11, '#8e2a20'); }
  for (let x = 5; x <= 10; x++) px(x, 13, '#6b4420'); px(4, 13, '#3a2a1e'); px(11, 13, '#3a2a1e'); });                                  // a shuttle hanging at the bottom
paint('millTop', (px, r) => {
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const d = Math.hypot(x - 7.5, y - 7.5);
    px(x, y, (x === 0 || x === 15 || y === 0 || y === 15) ? '#6b4420' : d > 6.7 ? pick(r, WOOD7) : d < 1.7 ? '#26282c' : pick(r, STONE7)); }       // a millstone in a wooden frame
  for (let a = 0; a < 6; a++) { const t = a * Math.PI / 3 + .3; for (let k = 2.4; k < 6.4; k += .6) px(7.5 + Math.cos(t) * k, 7.5 + Math.sin(t) * k, '#6e7178'); } });   // grooves
paint('millSide', (px, r) => {
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { let c = y % 4 === 3 ? '#7a5a30' : pick(r, ['#b08850', '#a8804a', '#b88f58']); if (x === 0 || x === 15) c = '#6b4420'; px(x, y, c); }
  ddisc(px, 7.5, 7.5, 5.6, 5.6, (x, y) => Math.hypot(x - 7.5, y - 7.5) < 1.5 ? '#26282c' : ((x + y) % 5 === 0 ? '#74777e' : '#9a9ea6'), r);      // the millstone, seen from the side
  ddisc(px, 7.5, 7.5, 5.6, 5.6, (x, y) => '#9a9ea6', r); ddisc(px, 7.5, 7.5, 1.6, 1.6, '#26282c', r);
  for (let i = 0; i < 8; i++) { const t = i * Math.PI / 4; px(7.5 + Math.cos(t) * 3.6, 7.5 + Math.sin(t) * 3.6, '#6e7178'); px(7.5 + Math.cos(t) * 4.6, 7.5 + Math.sin(t) * 4.6, '#6e7178'); }
  for (const [x, y] of [[3, 13], [5, 14], [8, 13], [11, 14], [12, 12], [2, 15], [9, 15]]) px(x, y, '#fbf8f0'); });                             // flour dust on the floor
paint('coopTop', (px, r) => { speckle(px, r, ['#d8b44a', '#c8a03a', '#e4c25a']); for (let y = 3; y < 16; y += 4) for (let x = 0; x < 16; x++) px(x, y, '#a88028');
  for (let x = 0; x < 16; x++) { px(x, 0, '#8a5a2b'); px(x, 15, '#8a5a2b'); } for (let y = 0; y < 16; y++) { px(0, y, '#8a5a2b'); px(15, y, '#8a5a2b'); } });
paint('coopSide', (px, r) => {
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { let c = x % 4 === 3 ? '#7a5a30' : pick(r, ['#c8a064', '#bf9658', '#d0a86c']);
    if (y <= 3) c = y === 3 ? '#a88028' : pick(r, ['#d8b44a', '#c8a03a', '#e4c25a']); px(x, y, c); }                                       // a thatched edge on top
  ddisc(px, 7.5, 9.5, 3.3, 3.3, (x, y) => Math.hypot(x - 7.5, y - 9.5) > 2.4 ? '#6b4420' : '#2a1c12', r);                              // a round hatch for the hens
  for (let x = 5; x <= 10; x++) px(x, 13, '#e8c85a'); for (let x = 3; x <= 12; x++) px(x, 14, '#8a5a2b'); dline(px, 4, 14, 11, 14, '#6b4420'); });   // a little straw and a ramp
paint('barnTop', (px, r) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
  px(x, y, (x === 0 || x === 15 || y === 0 || y === 15) ? '#e8e0d0' : y % 4 === 3 ? '#7a2018' : pick(r, ['#a8322a', '#b0382e', '#a02c24'])); }
  for (let x = 1; x < 15; x++) { px(x, 7, '#5a1810'); px(x, 8, '#c8483a'); } });                                                              // the ridge of the roof
paint('barnSide', (px, r) => {
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) px(x, y, x % 3 === 2 ? '#8e2a20' : pick(r, ['#b8382c', '#c0402f', '#b0342a']));
  for (let x = 0; x < 16; x++) { px(x, 0, '#e8e0d0'); px(x, 1, '#d4ccbc'); }
  for (let y = 5; y <= 15; y++) for (let x = 3; x <= 12; x++) { const edge = x === 3 || x === 12 || y === 5; px(x, y, edge ? '#f0e8d8' : '#7a2018'); }       // a big door with a white frame
  dline(px, 4, 6, 11, 15, '#f0e8d8'); dline(px, 11, 6, 4, 15, '#f0e8d8'); for (let y = 6; y <= 15; y++) { px(7, y, '#f0e8d8'); px(8, y, '#f0e8d8'); } });

// ---- items
paint('rod', px => {
  dline(px, 1, 14, 11, 3, '#8a5a2b'); dline(px, 2, 14, 12, 3, '#6b4420'); px(12, 2, '#6b4420'); px(13, 2, '#6b4420');                       // the rod
  dline(px, 14, 3, 14, 10, '#e4e8ee');                                                                                                  // the line
  for (const [x, y] of [[13, 11], [14, 11], [15, 11], [13, 12], [14, 12], [15, 12]]) px(x, y, y === 11 ? '#d8382c' : '#f6f2ea');      // the float
  ddisc(px, 4.5, 11.5, 1.8, 1.8, '#8e98a8'); px(4, 11, '#c9d0da'); });
paint('cloth', (px, r) => {
  for (let y = 9; y <= 13; y++) for (let x = 2; x <= 13; x++) px(x, y, y === 13 ? '#2f5aa0' : x % 3 === 0 ? '#6a96d8' : '#4a78c0');
  for (let y = 6; y <= 8; y++) for (let x = 3; x <= 12; x++) px(x, y, y === 8 ? '#8e2a20' : x % 3 === 1 ? '#e07a6e' : '#c75a4e');
  for (let y = 3; y <= 5; y++) for (let x = 4; x <= 11; x++) px(x, y, y === 5 ? '#cfc6ae' : x % 3 === 2 ? '#fffaf0' : '#efe8d6'); px(2, 13, '#2f5aa0'); });
paint('flour', (px, r) => {
  for (let y = 5; y <= 14; y++) { const w = y < 7 ? 3 : 5; for (let x = 8 - w; x < 8 + w; x++) px(x, y, x < 5 ? '#e4dcc8' : x > 10 ? '#cfc6ae' : pick(r, ['#fbf8f0', '#f4efe2', '#f8f4ea'])); }
  for (let x = 5; x <= 10; x++) { px(x, 5, '#a88028'); px(x, 6, '#c8a03a'); }                                                           // the tied neck
  for (const [x, y] of [[7, 9], [8, 9], [7, 10], [8, 10], [6, 11], [9, 11], [7, 12], [8, 12]]) px(x, y, '#d8b44a'); px(7, 8, '#d8b44a'); px(8, 8, '#d8b44a'); });   // an ear of wheat
paint('bobber', px => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) px(x, y, y < 7 ? '#d8382c' : y === 7 ? '#3a2a1e' : '#f6f2ea'); });

// ---- the fish: a side view, head on the left, tail on the right
const FISH_LOOK = {
  carp:     { back: '#a88030', body: '#c9a24a', belly: '#ecdcaa', fin: '#a8782a', cx: 7, rx: 5, ry: 3, scale: 1 },
  perch:    { back: '#5a7a2a', body: '#7a9a3a', belly: '#dce4a8', fin: '#e07a2a', cx: 7, rx: 4.6, ry: 3, stripes: '#33481a' },
  trout:    { back: '#6a8088', body: '#8aa0a8', belly: '#ecece4', fin: '#7a8e96', cx: 7, rx: 5.4, ry: 2.8, stripe: '#e89aa0', spots: '#2a3a40' },
  goldcarp: { back: '#e8a812', body: '#ffc926', belly: '#fff0a0', fin: '#ff9a1f', cx: 7, rx: 5, ry: 3.2, shine: true },
  sardine:  { back: '#3e5e82', body: '#aab8c8', belly: '#eef2f6', fin: '#6a86a4', cx: 7.5, rx: 5.6, ry: 2.2 },
  bass:     { back: '#4a5a68', body: '#6a7a8a', belly: '#d0d8dc', fin: '#4a5a68', cx: 7, rx: 5.2, ry: 3.4, stripes: '#3a4854' },
  tuna:     { back: '#1e3a64', body: '#5a7ea0', belly: '#d8e4ec', fin: '#1e3a64', cx: 7.5, rx: 5.6, ry: 3.4, finlet: '#f0d030' },
  sword:    { back: '#34508a', body: '#5a78a8', belly: '#c8d4e0', fin: '#34508a', cx: 9, rx: 4.2, ry: 2.5, bill: true } };
FISH.forEach(F => { const o = FISH_LOOK[F.key]; paint('fish_' + F.key, (px, r) => {
  const cx = o.cx, cy = 9, rx = o.rx, ry = o.ry, tx = Math.round(cx + rx - 1);
  for (let k = 0; k <= 3; k++) for (let d = -(k + 1); d <= k + 1; d++) px(tx + k, cy + d, d === 0 || k === 3 ? o.fin : o.back);                      // the tail fans out to the right
  for (let x = Math.round(cx - 2); x <= Math.round(cx + 1); x++) px(x, Math.round(cy - ry) - 1, o.fin); px(Math.round(cx - 1), Math.round(cy - ry) - 2, o.fin); px(Math.round(cx), Math.round(cy - ry) - 2, o.fin);   // the back fin
  ddisc(px, cx, cy, rx, ry, (x, y) => y < cy - ry * .45 ? o.back : y > cy + ry * .4 ? o.belly : o.body, r);                                 // the body: dark back, light belly
  if (o.stripes) for (let x = Math.round(cx - 1); x <= Math.round(cx + rx - 2); x += 2) for (let y = Math.round(cy - ry + .6); y <= Math.round(cy + ry * .4); y++) px(x, y, o.stripes);
  if (o.stripe) for (let x = Math.round(cx - rx + 3); x <= Math.round(cx + rx - 1); x++) px(x, cy, o.stripe);
  if (o.spots) for (const [dx, dy] of [[-1, -1], [1, -1], [3, -1], [0, 1], [2, 1]]) px(Math.round(cx + dx), cy + dy, o.spots);
  if (o.finlet) for (let k = 0; k < 3; k++) px(Math.round(cx + rx - 3 + k), cy + (k % 2 ? 2 : -3), o.finlet);
  if (o.shine) { px(Math.round(cx), cy - 2, '#fffbd0'); px(Math.round(cx + 2), cy - 1, '#fffbd0'); px(Math.round(cx - 2), cy, '#fffbd0'); }
  if (o.bill) dline(px, Math.round(cx - rx) - 5, cy - 1, Math.round(cx - rx) + 1, cy - 1, '#8a98a8');                                        // the swordfish's long sword
  const ex = Math.round(cx - rx + 1.6); px(ex, cy - 1, '#fbfbfb'); px(ex + 1, cy - 1, '#101010'); px(ex + 2, cy, '#5a3a2a');                   // the eye and the gill
  px(Math.round(cx - 1), Math.round(cy + ry), o.fin); px(Math.round(cx), Math.round(cy + ry) + 1, o.fin); }); });
