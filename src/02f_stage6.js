
// ------------------------------------------------------------------ stage 6: furnace, shipping box, sheep and pigs, shop upgrades (data and pictures)
// New blocks, items, animals, prices and all their little pictures. The rules are in 05f_stage6.js, the shipping screen in 07e_ship_ui.js.
Object.assign(B, { FURNACE: 39, SHIPBOX: 40 });
const FERT = 109, WOOL = 195, TRUFFLE = 196;                    // item numbers: fertiliser, wool, truffle (a bought sheep is item 118, a pig 119, see ANI)
const FERT_PRICE = 20;
const BAG_STEPS = [[36, 500], [45, 1500]];                      // [slots, coins]: the bag starts at 27 slots and can grow twice
const BIRTH_CHANCE = .5, GROW_NIGHTS = 3;                       // two fed grown animals of one kind in the same pen have a baby overnight half the time; a baby grows up in 3 nights

def(B.FURNACE, 'Furnace', ['furnaceTop', 'furnaceTop', 'furnaceSide'], { hard: 2.2, sound: 'stone', tool: 'pick' });
def(B.SHIPBOX, 'Shipping box', ['shipTop', 'shipTop', 'shipSide'], { hard: 1.4, sound: 'wood', tool: 'axe' });

ITEMS[FERT] = { name: 'Fertiliser', tile: 'fert' };
ITEMS[WOOL] = { name: 'Wool', tile: 'wool' };
ITEMS[TRUFFLE] = { name: 'Truffle', tile: 'truffle' };
ITEMS[118] = { name: 'Sheep', tile: 'sheepFace' }; ITEMS[119] = { name: 'Pig', tile: 'pigFace' };
SELL[WOOL] = 80; SELL[TRUFFLE] = 160;

// ---- sheep and pigs join the chicken and the cow (each pays back its price in about 7 to 8 days, like the others)
ANI.forEach((A, k) => { A.kid = ['chick', 'calf'][k]; });
ANI.push(
  { key: 'sheep', name: 'Sheep', price: 600, prod: WOOL, w: .34, h: 1.1, spd: .75, aim: .8, item: 118, face: 'sheepFace', kid: 'lamb' },
  { key: 'pig', name: 'Pig', price: 1200, prod: TRUFFLE, w: .34, h: .9, spd: .8, aim: .75, item: 119, face: 'pigFace', kid: 'piglet' });

// ---- recipes: the furnace and the shipping box are made at a workbench. (Copper, silver and gold bars moved to the furnace: see `furn: true` in 02c and 02d.)
RECIPES.push(
  { out: [B.FURNACE, 1], cost: [[B.STONE, 10]], bench: true },
  { out: [B.SHIPBOX, 1], cost: [[B.PLANKS, 10], [BAR, 1]], bench: true });

// ---- tile positions: atlas row 18
['furnaceTop', 'furnaceSide', 'shipTop', 'shipSide', 'fert', 'wool', 'truffle', 'sheepWool', 'sheepFace', 'sheepSkin', 'sheepLeg', 'pigSkin', 'pigFace', 'pigSnout', 'pigLeg', 'pigEar']
  .forEach((n, i) => T[n] = [i, 18]);

// ---- blocks
paint('furnaceTop', (px, r) => {
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) px(x, y, (x < 2 || x > 13 || y < 2 || y > 13) ? pick(r, ['#8e9198', '#868991', '#969aa1']) : pick(r, ['#6e7178', '#666970', '#74777e']));
  for (let y = 6; y <= 9; y++) for (let x = 6; x <= 9; x++) px(x, y, y === 6 || x === 6 ? '#16171a' : '#26282c');                  // the flue
  px(7, 8, '#6a4a34'); px(8, 9, '#6a4a34'); px(8, 7, '#4a3a30'); });
paint('furnaceSide', (px, r) => {
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const joint = (x + ((y >> 2) % 2) * 4) % 8 === 0; px(x, y, y % 4 === 3 || joint ? '#5a5d64' : pick(r, ['#8e9198', '#868991', '#969aa1'])); }
  for (let x = 3; x <= 12; x++) px(x, 6, '#4a4d54');                                                                          // the lintel over the mouth
  for (let y = 7; y <= 14; y++) for (let x = 3; x <= 12; x++) if (y > 7 || (x >= 5 && x <= 10)) px(x, y, '#1b1918');           // the dark mouth
  for (let y = 9; y <= 14; y++) for (let x = 4; x <= 11; x++) { const d = Math.abs(x - 7.5) + (14 - y) * .55; px(x, y, d < 1.6 ? '#fff2a0' : d < 3 ? '#ffd23a' : d < 4.6 ? '#ff9a1f' : '#c8501a'); } });   // the fire
paint('shipTop', (px, r) => {
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const edge = x < 2 || x > 13 || y < 2 || y > 13;
    px(x, y, edge ? pick(r, ['#8a5a2b', '#80522a', '#946232']) : '#2a1c12'); }
  for (let y = 4; y <= 11; y++) for (let x = 4; x <= 11; x++) px(x, y, y < 6 ? '#3a2a1c' : (x + y) % 5 === 0 ? '#5a9a3a' : (x * 3 + y) % 7 === 0 ? '#e8a030' : '#3a2a1c');   // a peek at what is inside
  for (let x = 2; x <= 13; x++) { px(x, 2, '#b88f58'); px(x, 13, '#6b4420'); } });
paint('shipSide', (px, r) => {
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { let c = y % 4 === 3 ? '#7a5a30' : pick(r, ['#b08850', '#a8804a', '#b88f58']); if (x === 0 || x === 15) c = '#6b4420'; px(x, y, c); }
  for (let y = 3; y <= 12; y++) for (let x = 3; x <= 12; x++) px(x, y, y === 3 || y === 12 ? '#8e2a20' : '#c4402f');                // a red label
  for (let y = 4; y <= 7; y++) for (let x = 7; x <= 8; x++) px(x, y, '#fff6e0');                                              // an arrow pointing down
  for (let x = 5; x <= 10; x++) px(x, 8, '#fff6e0'); for (let x = 6; x <= 9; x++) px(x, 9, '#fff6e0'); for (let x = 7; x <= 8; x++) px(x, 10, '#fff6e0'); });

// ---- items
paint('fert', (px, r) => {
  for (let y = 5; y <= 14; y++) { const w = y < 7 ? 3 : 5; for (let x = 8 - w; x < 8 + w; x++) px(x, y, x < 5 ? '#b08850' : x > 10 ? '#7a5a30' : pick(r, ['#c09a62', '#b88f58', '#c8a46c'])); }
  for (let x = 5; x <= 10; x++) { px(x, 5, '#6b4420'); px(x, 6, '#8a5a2b'); }                                                  // the tied neck of the sack
  for (const [x, y] of [[7, 3], [8, 3], [6, 2], [9, 2], [7, 4], [8, 4]]) px(x, y, '#5a9a3a');                                  // a little sprout
  for (let y = 9; y <= 12; y++) for (let x = 6; x <= 9; x++) px(x, y, (x + y) % 2 ? '#5a9a3a' : '#3d7a2a'); });
paint('wool', (px, r) => {
  ddisc(px, 7.5, 8.5, 5.8, 4.8, (x, y) => x + y < 10 ? '#ffffff' : y > 10 || x > 9 ? '#d4d8e0' : '#f4f6fa');
  for (const [x, y, rr] of [[4, 6, 2], [8, 5, 2.4], [11, 7, 2], [6, 10, 2.2], [10, 11, 2]]) ddisc(px, x, y, rr, rr, (a, b) => a + b < x + y ? '#ffffff' : '#e4e8ef'); });
paint('truffle', (px, r) => {
  ddisc(px, 7.5, 9, 5.2, 4.4, ['#3a2a22', '#2e211b', '#45322a'], r);
  for (const [x, y] of [[5, 7], [8, 6], [10, 9], [6, 11], [9, 12], [4, 10]]) { px(x, y, '#5a443a'); px(x + 1, y, '#5a443a'); }
  for (const [x, y] of [[7, 8], [8, 10], [6, 9]]) px(x, y, '#1c1410'); px(5, 6, '#6a5448'); px(6, 6, '#6a5448'); });

// ---- sheep: a woolly body, a dark face, dark legs
paint('sheepWool', (px, r) => speckle(px, r, ['#f4f1ea', '#ebe7de', '#fbf9f4', '#e2ded3']));
paint('sheepSkin', (px, r) => speckle(px, r, ['#3a3430', '#322c28', '#443d38']));
paint('sheepFace', (px, r) => { speckle(px, r, ['#3a3430', '#322c28', '#443d38']);
  for (const [x, y] of [[3, 5], [4, 5], [3, 6], [4, 6], [11, 5], [12, 5], [11, 6], [12, 6]]) px(x, y, '#e8e0cc'); for (const [x, y] of [[4, 6], [11, 6]]) px(x, y, '#141414');
  for (let x = 6; x <= 9; x++) px(x, 11, '#6a5a52'); });
paint('sheepLeg', (px, r) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) px(x, y, y > 12 ? '#1c1816' : pick(r, ['#3a3430', '#322c28'])); });

// ---- pig: pink body, a flat snout, floppy ears
paint('pigSkin', (px, r) => speckle(px, r, ['#f0a6a6', '#e89a9a', '#f6b4b4', '#ec9e9e']));
paint('pigFace', (px, r) => { speckle(px, r, ['#f0a6a6', '#e89a9a', '#f6b4b4']);
  for (const [x, y] of [[3, 5], [4, 5], [3, 6], [4, 6], [11, 5], [12, 5], [11, 6], [12, 6]]) px(x, y, '#2a1a1a'); for (const [x, y] of [[3, 5], [11, 5]]) px(x, y, '#ffffff'); });
paint('pigSnout', (px, r) => { speckle(px, r, ['#e48888', '#da7c7c', '#ec9494']); for (const [x, y] of [[4, 6], [5, 6], [4, 7], [5, 7], [10, 6], [11, 6], [10, 7], [11, 7]]) px(x, y, '#8a3a3a'); });
paint('pigLeg', (px, r) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) px(x, y, y > 12 ? '#5a3a3a' : pick(r, ['#ec9e9e', '#e89a9a'])); });
paint('pigEar', (px, r) => speckle(px, r, ['#dc8484', '#d27a7a', '#e48e8e']));
