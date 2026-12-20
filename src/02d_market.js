
// ------------------------------------------------------------------ stage 4: market, gate, animals, silver and gold, wall torches (data and pictures)
// New blocks, items, prices, animals and all their little pictures. The rules are in 05d_market.js, the market screen in 07c_market_ui.js.
Object.assign(B, { MARKET: 26, GATE: 27, GATE_OPEN: 28, SILVER_ORE: 29, GOLD_ORE: 30, WTXP: 31, WTXM: 32, WTZP: 33, WTZM: 34 });
const HAY = 104, EGG = 105, MILK = 106, SBAR = 107, GBAR = 108;
const WTN = { [B.WTXP]: [1, 0], [B.WTXM]: [-1, 0], [B.WTZP]: [0, 1], [B.WTZM]: [0, -1] };     // which way a wall torch points away from its wall
const isWT = b => b >= B.WTXP && b <= B.WTZM;
const isTorchB = b => b === B.TORCH || isWT(b) || b === B.FURNACE || b === B.LAMP;                            // anything that gives light (a furnace glows like a torch)
const isFenceB = b => b === B.FENCE || b === B.GATE || b === B.CHAIN;                                           // a closed gate is as tall as a fence
const wtFor = (nx, nz) => nx > 0 ? B.WTXP : nx < 0 ? B.WTXM : nz > 0 ? B.WTZP : B.WTZM;

def(B.MARKET, 'Market stall', ['marketTop', 'planks', 'marketSide'], { hard: 1.4, sound: 'wood', tool: 'axe' });
def(B.GATE, 'Fence gate', 'gateWood', { opaque: false, hard: 1, sound: 'wood', shape: 'gate', icon: 'gateIcon', tool: 'axe' });
def(B.GATE_OPEN, 'Open gate', 'gateWood', { solid: false, opaque: false, hard: 1, sound: 'wood', shape: 'gate', icon: 'gateIcon', drop: B.GATE, tool: 'axe', noPlace: true });
def(B.SILVER_ORE, 'Silver ore', 'silverOre', { hard: 3.2, sound: 'stone', tool: 'pick' });
def(B.GOLD_ORE, 'Gold ore', 'goldOre', { hard: 3.6, sound: 'stone', tool: 'pick' });
[B.WTXP, B.WTXM, B.WTZP, B.WTZM].forEach(id => def(id, 'Wall torch', 'torch', { solid: false, opaque: false, hard: .05, sound: 'wood', shape: 'wtorch', icon: 'torchIcon', drop: B.TORCH, noPlace: true }));

ITEMS[HAY] = { name: 'Hay', tile: 'hay' };
ITEMS[EGG] = { name: 'Egg', tile: 'egg' };
ITEMS[MILK] = { name: 'Milk', tile: 'milk' };
ITEMS[SBAR] = { name: 'Silver bar', tile: 'barS' };
ITEMS[GBAR] = { name: 'Gold bar', tile: 'barG' };
// a tool has one picture for each level: Standard, Copper, Silver, Gold
[[HOE, 'hoe'], [CAN, 'can'], [AXE, 'axe'], [PICK, 'pick'], [SHOVEL, 'shovel']].forEach(([id, n]) => ITEMS[id].tileL = [n, n + 'C', n + 'S', n + 'G']);

// ---- prices
const SELL = { [EGG]: 40, [MILK]: 130, [BAR]: 100, [SBAR]: 250, [GBAR]: 600 };                // what the market pays for each one
CROPS.forEach((cr, ci) => SELL[vegOf(ci)] = cr.sell);
const seedCost = ci => Math.round(CROPS[ci].seedPrice / 10);                                    // the 2D game's seed price was for a packet of ten
const HAY_PRICE = 4;
const ANI = [      // w: half width, h: height (for bumping into things), aim: how fat the animal is when Jose points at it
  { key: 'chicken', name: 'Chicken', price: 300, prod: EGG, w: .17, h: .62, spd: .95, aim: .42, item: 115, face: 'chkFace' },
  { key: 'cow', name: 'Cow', price: 1000, prod: MILK, w: .42, h: 1.35, spd: .7, aim: .95, item: 116, face: 'cowFace' }];     // item: what a bought animal is in the bag (stage 6 adds sheep and pigs, see 02f)
const MAX_ANIMALS = 16;
const ANIMAL0 = 115;                                            // a bought animal is an item (115 chicken, 116 cow, 118 sheep, 119 pig, see ANI[k].item): hold it and use it to set it down inside a pen
ITEMS[ANIMAL0] = { name: 'Chicken', tile: 'chkFace' }; ITEMS[ANIMAL0 + 1] = { name: 'Cow', tile: 'cowFace' };
const animalOfItem = id => ANI.findIndex(A => A.item === id);                                  // which kind of animal is this bag item? -1 if none
const isAnimalItem = id => animalOfItem(id) >= 0;

// ---- new recipes, added to the crafting list
RECIPES.push(
  { out: [B.GATE, 1], cost: [[B.PLANKS, 2], [STICK, 4]], bench: true },
  { out: [B.MARKET, 1], cost: [[B.PLANKS, 10], [STICK, 4]], bench: true },
  { out: [SBAR, 1], cost: [[B.SILVER_ORE, 2], [COAL, 1]], furn: true },
  { out: [GBAR, 1], cost: [[B.GOLD_ORE, 2], [COAL, 2]], furn: true },
  { up: HOE, to: 2, cost: [[SBAR, 2]], bench: true }, { up: CAN, to: 2, cost: [[SBAR, 3]], bench: true }, { up: AXE, to: 2, cost: [[SBAR, 3]], bench: true },
  { up: PICK, to: 2, cost: [[SBAR, 3]], bench: true }, { up: SHOVEL, to: 2, cost: [[SBAR, 2]], bench: true },
  { up: HOE, to: 3, cost: [[GBAR, 3]], bench: true }, { up: CAN, to: 3, cost: [[GBAR, 4]], bench: true }, { up: AXE, to: 3, cost: [[GBAR, 4]], bench: true },
  { up: PICK, to: 3, cost: [[GBAR, 4]], bench: true }, { up: SHOVEL, to: 3, cost: [[GBAR, 3]], bench: true });

// ---- tile positions: atlas rows 10 and 11
['marketTop', 'marketSide', 'gateIcon', 'gateWood', 'silverOre', 'goldOre', 'barS', 'barG', 'hay', 'egg', 'milk', 'hoeS', 'canS', 'axeS', 'pickS', 'shovelS',
  'hoeG', 'canG', 'axeG', 'pickG', 'shovelG', 'chickenBody', 'chkFace', 'chkWing', 'chkLeg', 'comb', 'cowSide', 'cowTop', 'cowFace', 'cowNose', 'cowLeg', 'horn'].forEach((n, i) => T[n] = [i % 16, 10 + (i >> 4)]);

// ---- blocks
const AWN = ['#c4402f', '#b83a2a', '#cc4a38'], CRM = ['#f4f0e6', '#ece6d8'];
paint('marketTop', (px, r) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const w = (x >> 2) & 1;
  px(x, y, (x === 0 || x === 15 || y === 0 || y === 15) ? (w ? '#d8d2c0' : '#8e2a20') : w ? pick(r, CRM) : pick(r, AWN)); } });
paint('marketSide', (px, r) => {
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { let c;
    if (y < 5) { const w = (x >> 2) & 1; c = y === 4 ? (w ? '#cfc8b4' : '#8e2a20') : w ? pick(r, CRM) : pick(r, AWN); }
    else { const seam = ((y >> 2) % 2) ? 6 : 13; c = pick(r, ['#b08850', '#a8804a', '#b88f58']); if (y % 4 === 3) c = '#7a5a30'; else if (x === seam) c = '#86643a'; }
    px(x, y, c); }
  ddisc(px, 7.5, 10.5, 3.4, 3.4, (x, y) => (x + y) % 5 === 0 ? '#fff0a0' : y > 11 ? '#c8961a' : '#f0c23a', r);           // a gold coin on the front
  for (const [x, y] of [[7, 10], [8, 10], [7, 11], [8, 11]]) px(x, y, '#b08a1a'); });
paint('gateWood', (px, r) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) px(x, y, y % 5 === 4 ? '#7a5a30' : pick(r, ['#c8a064', '#bf9658', '#d0a86c'])); });
paint('gateIcon', px => {
  for (let y = 3; y <= 14; y++) for (const x of [1, 2, 13, 14]) px(x, y, x % 2 ? '#8a5a2b' : '#b08850');
  for (let x = 3; x <= 12; x++) for (const y of [5, 6, 10, 11]) px(x, y, y % 5 === 0 ? '#d0a86c' : '#a07840');
  for (let y = 5; y <= 11; y++) { px(7, y, '#a07840'); px(8, y, '#d0a86c'); } dline(px, 3, 11, 12, 5, '#8a5a2b'); });
oreTile('silverOre', ['#e6ecf5', '#9aa6b8']);
oreTile('goldOre', ['#f4c82a', '#c89a1a']);

// ---- items
const barPaint = (name, P) => paint(name, (px, r) => {
  for (let y = 5; y <= 10; y++) for (let x = 2; x <= 13; x++) px(x, y, y === 5 ? P[0] : y === 10 ? P[3] : x >= 12 ? P[4] : pick(r, [P[1], P[1], P[2]]));
  px(3, 6, P[5]); px(4, 6, P[5]); px(13, 5, P[4]); px(13, 10, P[3]); });
barPaint('barS', ['#f4f6fa', '#c9d0da', '#d6dce6', '#7e8a9c', '#a4aebe', '#ffffff']);
barPaint('barG', ['#fff2a8', '#f0c23a', '#f8d24e', '#a8801a', '#c89a1a', '#fffbd0']);
paint('hay', (px, r) => {
  ddisc(px, 7.5, 9, 6, 4.2, ['#e0b84a', '#d4a83a', '#ecc85a'], r);
  for (let i = 0; i < 18; i++) { const x = 2 + r() * 12 | 0, y = 5 + r() * 8 | 0; dline(px, x, y, x + (r() < .5 ? 2 : -2), y - 2, pick(r, ['#f4dc7a', '#c89a2a'])); }
  for (let y = 5; y <= 13; y++) { px(7, y, '#8a5a2b'); px(8, y, '#6b4420'); } });
paint('egg', px => { ddisc(px, 7.5, 9, 3.7, 4.7, (x, y) => x < 6 ? '#f4ece0' : x > 9 ? '#d8cbb8' : '#f8f3ea'); px(6, 6, '#ffffff'); px(6, 7, '#ffffff'); });
paint('milk', px => {
  for (let y = 6; y <= 14; y++) for (let x = 4; x <= 11; x++) px(x, y, x === 4 || x === 11 ? '#c9d6e4' : y < 8 ? '#dfe8f2' : '#fbfcfe');
  for (let y = 3; y <= 5; y++) for (let x = 6; x <= 9; x++) px(x, y, x === 6 || x === 9 ? '#c9d6e4' : '#dfe8f2');
  for (let x = 5; x <= 10; x++) { px(x, 2, '#c0392b'); px(x, 1, '#a02e22'); } px(5, 9, '#ffffff'); px(5, 10, '#ffffff'); });
const HEAD_SI = ['#f4f6fa', '#c9d0da', '#8e98a8'], HEAD_GO = ['#fff0a0', '#f0c23a', '#a8801a'];
paintHoe('hoeS', HEAD_SI); paintAxe('axeS', HEAD_SI); paintPick('pickS', HEAD_SI); paintShovel('shovelS', HEAD_SI);
paintCan('canS', ['#d6dce6', '#b4bccb', '#8e98a8', '#f4f6fa', '#5a6578']);
paintHoe('hoeG', HEAD_GO); paintAxe('axeG', HEAD_GO); paintPick('pickG', HEAD_GO); paintShovel('shovelG', HEAD_GO);
paintCan('canG', ['#f5d56a', '#e0b030', '#b08a1a', '#fff0a0', '#7a5c10']);

// ---- animals
paint('chickenBody', (px, r) => speckle(px, r, ['#f6f3ec', '#efebe2', '#fbf9f4', '#e8e3d8']));
paint('chkFace', (px, r) => { speckle(px, r, ['#f6f3ec', '#efebe2', '#fbf9f4']); for (const [x, y] of [[3, 5], [4, 5], [3, 6], [4, 6], [11, 5], [12, 5], [11, 6], [12, 6]]) px(x, y, '#1a1410'); for (let x = 6; x <= 9; x++) px(x, 12, '#d8382c'); });
paint('chkWing', (px, r) => { speckle(px, r, ['#e6e1d6', '#dcd6c8', '#eee9de']); for (let x = 0; x < 16; x++) { px(x, 15, '#bdb6a4'); px(x, 14, '#cdc6b4'); } });
paint('chkLeg', (px, r) => speckle(px, r, ['#e8a02a', '#d8901c', '#f0b040']));
paint('comb', (px, r) => speckle(px, r, ['#d8382c', '#c42f24', '#e04a3a']));
const COWD = ['#3a2a22', '#2e211b', '#45322a'];
const cowPatches = (px, r, list) => { for (const [x0, y0, w, h] of list) for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) if (!((x === x0 || x === x0 + w - 1) && (y === y0 || y === y0 + h - 1))) px(x, y, pick(r, COWD)); };
paint('cowSide', (px, r) => { speckle(px, r, ['#f4f1ea', '#ece8df', '#f8f6f0']); cowPatches(px, r, [[2, 3, 5, 4], [9, 6, 6, 5], [4, 11, 5, 4]]); });
paint('cowTop', (px, r) => { speckle(px, r, ['#f4f1ea', '#ece8df', '#f8f6f0']); cowPatches(px, r, [[1, 2, 6, 6], [9, 9, 6, 5], [10, 1, 4, 4]]); });
paint('cowFace', (px, r) => { speckle(px, r, ['#f4f1ea', '#ece8df']);
  for (let y = 0; y < 5; y++) for (let x = 0; x < 16; x++) if (x < 5 || x > 10) px(x, y, pick(r, COWD));
  for (const [x, y] of [[3, 6], [4, 6], [11, 6], [12, 6]]) px(x, y, '#141414');
  for (let y = 10; y < 16; y++) for (let x = 3; x < 13; x++) px(x, y, pick(r, ['#e8a0a0', '#dc9494', '#f0b0b0'])); px(5, 12, '#7a3a3a'); px(10, 12, '#7a3a3a'); });
paint('cowNose', (px, r) => speckle(px, r, ['#e8a0a0', '#dc9494', '#f0b0b0']));
paint('cowLeg', (px, r) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) px(x, y, y > 11 ? '#3a2a22' : pick(r, ['#f4f1ea', '#ece8df'])); });
paint('horn', (px, r) => speckle(px, r, ['#e8dcc0', '#d8caa6']));
