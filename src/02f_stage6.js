
// ------------------------------------------------------------------ stage 6: furnace, shipping box, sheep and pigs, fertiliser, bigger bag (data and pictures)
// New blocks, items, animals, prices, recipes and all their little pictures. The rules are in 05f_stage6.js.
Object.assign(B, { FURNACE: 39, SHIPBOX: 40 });
const FERT = 109, WOOL = 118, TRUFFLE = 119, SHEEP_ITEM = 196, PIG_ITEM = 197;     // item numbers (the sheep and the pig are items until they are set down in a pen)

def(B.FURNACE, 'Furnace', ['furnaceTop', 'furnaceTop', 'furnaceSide'], { hard: 2.2, sound: 'stone', tool: 'pick' });
def(B.SHIPBOX, 'Shipping box', ['shipTop', 'shipTop', 'shipSide'], { hard: 1.4, sound: 'wood', tool: 'axe' });

ITEMS[FERT] = { name: 'Fertiliser', tile: 'fert' };
ITEMS[WOOL] = { name: 'Wool', tile: 'wool' };
ITEMS[TRUFFLE] = { name: 'Truffle', tile: 'truffle' };
ITEMS[SHEEP_ITEM] = { name: 'Sheep', tile: 'sheepFace' };
ITEMS[PIG_ITEM] = { name: 'Pig', tile: 'pigFace' };

// ---- the two new animals (the chicken and the cow are in 02d_market.js)
ANI.push(
  { key: 'sheep', name: 'Sheep', price: 650, prod: WOOL, w: .38, h: 1.0, spd: .75, aim: .8, item: SHEEP_ITEM, face: 'sheepFace' },
  { key: 'pig', name: 'Pig', price: 900, prod: TRUFFLE, w: .36, h: .85, spd: .8, aim: .7, item: PIG_ITEM, face: 'pigFace' });
const BABY_DAYS = 3;                  // a baby grows up after this many midnights
const BREED_CHANCE = .4;              // each night, two fed adults of one kind (within BREED_DIST blocks) have a baby this often
const BREED_DIST = 6;

// ---- prices
SELL[WOOL] = 85; SELL[TRUFFLE] = 120;
const FERT_PRICE = 30;
const BAG_STEP = 9, BAG_MAX_UP = 2, BAG_PRICE = [400, 1200];    // a bigger bag adds a row of 9 slots, up to twice
const TOOL_COINS = [0, 100, 250, 600];                           // coins an upgrade to Copper, Silver and Gold costs, on top of the bars (index = level)

// ---- recipes
const SHIP_RECIPE_AT = RECIPES.findIndex(r => r.out && r.out[0] === B.MARKET);
RECIPES.splice(SHIP_RECIPE_AT + 1, 0,
  { out: [B.SHIPBOX, 1], cost: [[B.PLANKS, 10], [BAR, 1]], bench: true },
  { out: [FERT, 2], cost: [[HAY, 6]], bench: true });
RECIPES.splice(RECIPES.findIndex(r => r.out && r.out[0] === BAR), 0,
  { out: [B.FURNACE, 1], cost: [[B.STONE, 8], [COAL, 2]], bench: true });
// ore is melted at a furnace now, not at the workbench (`bench: 'furnace'`), and tool upgrades cost coins as well as bars
for (const r of RECIPES) { if (r.out && (r.out[0] === BAR || r.out[0] === SBAR || r.out[0] === GBAR)) r.bench = 'furnace'; if (r.up) r.coins = TOOL_COINS[r.to || 1]; }

// ---- tile positions: atlas rows 18 and 19
['furnaceTop', 'furnaceSide', 'shipTop', 'shipSide', 'wool', 'truffle', 'fert', 'woolSide', 'woolTop', 'sheepFace', 'sheepHead', 'sheepLeg',
  'pigSide', 'pigTop', 'pigFace', 'pigSnout'].forEach((n, i) => T[n] = [i, 18]);
['pigLeg', 'pigEar'].forEach((n, i) => T[n] = [i, 19]);

// ---- blocks
paint('furnaceTop', (px, r) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const edge = x === 0 || y === 0 || x === 15 || y === 15, d = Math.hypot(x - 7.5, y - 7.5);
  px(x, y, edge ? '#4e4e56' : d < 1.8 ? '#a8381a' : d < 3.4 ? '#1e1e22' : d < 4.4 ? '#5c5c66' : pick(r, ['#8f8f98', '#868690', '#9a9aa3', '#7c7c86'])); } });
paint('furnaceSide', (px, r) => {
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const off = (y >> 2) % 2 ? 4 : 0, mortar = y % 4 === 3 || (x + off) % 8 === 7;
    px(x, y, mortar ? '#55555c' : pick(r, ['#8f8f98', '#868690', '#9a9aa3', '#7c7c86'])); }
  for (let y = 5; y <= 15; y++) for (let x = 3; x <= 12; x++) { if (y === 5 && (x < 5 || x > 10)) continue;
    const mouth = y >= 6 && x >= 4 && x <= 11 && !(y === 6 && (x === 4 || x === 11)); if (!mouth) { px(x, y, '#25252b'); continue; }
    const d = Math.hypot(x - 7.5, (y - 14.5) * 1.15); px(x, y, d < 2 ? '#fff2a0' : d < 3.5 ? '#ffd23a' : d < 5 ? '#ff9a1f' : d < 6.4 ? '#e0541a' : '#8a2a10'); }
  px(7, 8, '#ffd23a'); px(8, 7, '#ff9a1f'); px(7, 7, '#ff9a1f'); });
paint('shipTop', (px, r) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const edge = x === 0 || y === 0 || x === 15 || y === 15;
  px(x, y, edge ? '#4a2c12' : x % 5 === 4 ? '#7a5a30' : pick(r, ['#b08850', '#a8804a', '#b88f58'])); }
  for (let y = 6; y <= 9; y++) for (let x = 3; x <= 12; x++) px(x, y, y === 6 || y === 9 ? '#6b4420' : '#1a1008'); });       // a slot to post things through
paint('shipSide', (px, r) => {
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const edge = x === 0 || y === 0 || x === 15 || y === 15, plank = y % 5 === 4;
    px(x, y, edge ? '#4a2c12' : plank ? '#7a5a30' : pick(r, ['#b08850', '#a8804a', '#b88f58'])); }
  for (let y = 5; y <= 10; y++) for (let x = 1; x <= 14; x++) px(x, y, y === 5 || y === 10 ? '#2a6a38' : pick(r, ['#3f9a52', '#3a8f4c', '#46a458']));      // a green band
  ddisc(px, 7.5, 7.5, 3.1, 3.1, (x, y) => (x + y) % 5 === 0 ? '#fff0a0' : y > 8 ? '#c8961a' : '#f0c23a', r);                                           // a gold coin on it
  px(7, 6, '#b08a1a'); px(8, 6, '#b08a1a'); px(7, 7, '#b08a1a'); px(8, 7, '#b08a1a'); px(7, 8, '#b08a1a'); px(8, 8, '#b08a1a');
  for (const [x, y] of [[1, 1], [14, 1], [1, 14], [14, 14]]) px(x, y, '#8c8c96'); });

// ---- items
paint('wool', (px, r) => {
  for (const [cx, cy, rr] of [[5.5, 9, 3.6], [10.5, 9, 3.6], [8, 6.5, 4], [8, 10.5, 4]]) ddisc(px, cx, cy, rr, rr * .9, (x, y) => y > cy + 1 ? '#d6d2c6' : x < cx - 1 ? '#faf8f2' : '#ece9df', r);
  for (const [x, y] of [[6, 6], [9, 8], [5, 10], [11, 10], [8, 12]]) { px(x, y, '#c4bfb0'); px(x + 1, y, '#d6d2c6'); } });
paint('truffle', (px, r) => {
  ddisc(px, 8, 9, 5.6, 4.4, (x, y) => y < 7 ? '#5a4636' : y > 10 ? '#241a12' : pick(r, ['#3a2a1e', '#43321f', '#32241a']), r);
  for (const [x, y] of [[5, 8], [8, 6], [10, 9], [7, 11], [11, 11], [4, 10]]) { px(x, y, '#6a5440'); px(x + 1, y + 1, '#1a120c'); } px(7, 7, '#7c6650'); });
paint('fert', (px, r) => {
  for (let y = 5; y <= 14; y++) { const w = y < 8 ? 4 + (y - 5) : 7; for (let x = 8 - w; x < 8 + w && x < 16; x++) if (x >= 1) px(x, y, y === 14 ? '#6a4a28' : x < 5 ? '#c8a266' : x > 11 ? '#a68248' : pick(r, ['#b8935a', '#b08a52', '#c09a62'])); }
  for (let x = 5; x <= 10; x++) { px(x, 3, '#8a6a3a'); px(x, 4, '#a68248'); } px(7, 2, '#8a6a3a'); px(8, 2, '#8a6a3a');
  ddisc(px, 7.5, 10, 2.6, 2.6, (x, y) => (x + y) % 3 ? '#4f9d36' : '#3f8a2c', r); px(7, 9, '#6cc258'); px(8, 10, '#6cc258'); });

// ---- animals
const WOOLC = ['#f4f2ea', '#ece9df', '#faf8f2', '#e2dfd4'], SHEEPD = ['#4a4440', '#3f3a36', '#544e4a'];
paint('woolSide', (px, r) => { speckle(px, r, WOOLC); for (let i = 0; i < 9; i++) { const x = r() * 14 | 0, y = r() * 14 | 0; px(x, y, '#cfcabb'); px(x + 1, y, '#d9d5c8'); } });
paint('woolTop', (px, r) => { speckle(px, r, WOOLC); for (let i = 0; i < 9; i++) { const x = r() * 14 | 0, y = r() * 14 | 0; px(x, y, '#cfcabb'); px(x + 1, y + 1, '#d9d5c8'); } });
paint('sheepHead', (px, r) => { speckle(px, r, SHEEPD); for (let y = 0; y < 4; y++) for (let x = 0; x < 16; x++) px(x, y, pick(r, WOOLC)); });
paint('sheepFace', (px, r) => { speckle(px, r, SHEEPD); for (let y = 0; y < 5; y++) for (let x = 0; x < 16; x++) px(x, y, pick(r, WOOLC));
  for (const [x, y] of [[3, 7], [4, 7], [11, 7], [12, 7], [3, 8], [4, 8], [11, 8], [12, 8]]) px(x, y, '#f4f0e8'); for (const [x, y] of [[4, 8], [11, 8]]) px(x, y, '#141414');
  for (let y = 11; y < 15; y++) for (let x = 5; x < 11; x++) px(x, y, pick(r, ['#7a6a60', '#6e5e54'])); px(7, 12, '#2a1c16'); px(8, 12, '#2a1c16'); });
paint('sheepLeg', (px, r) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) px(x, y, y < 3 ? pick(r, WOOLC) : pick(r, SHEEPD)); });
const PINKS = ['#f0a8b0', '#e89aa4', '#f6b4bc', '#ec9fa9'];
paint('pigSide', (px, r) => speckle(px, r, PINKS));
paint('pigTop', (px, r) => { speckle(px, r, PINKS); for (const [x, y] of [[3, 4], [4, 4], [4, 5], [10, 9], [11, 9], [11, 10]]) px(x, y, '#e08894'); });
paint('pigFace', (px, r) => { speckle(px, r, PINKS); for (const [x, y] of [[3, 5], [4, 5], [3, 6], [4, 6], [11, 5], [12, 5], [11, 6], [12, 6]]) px(x, y, '#1a1410');
  for (let y = 9; y < 14; y++) for (let x = 4; x < 12; x++) px(x, y, pick(r, ['#e48c98', '#dc8490'])); px(6, 11, '#8a3a48'); px(7, 11, '#8a3a48'); px(9, 11, '#8a3a48'); px(10, 11, '#8a3a48'); });
paint('pigSnout', (px, r) => { speckle(px, r, ['#e48c98', '#dc8490', '#ec96a2']); px(5, 7, '#7a2e3c'); px(6, 7, '#7a2e3c'); px(5, 8, '#7a2e3c'); px(6, 8, '#7a2e3c'); px(10, 7, '#7a2e3c'); px(11, 7, '#7a2e3c'); px(10, 8, '#7a2e3c'); px(11, 8, '#7a2e3c'); });
paint('pigLeg', (px, r) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) px(x, y, y > 12 ? '#6a3a40' : pick(r, PINKS)); });
paint('pigEar', (px, r) => speckle(px, r, ['#e08894', '#d87c88', '#e8909c']));
