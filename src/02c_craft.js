
// ------------------------------------------------------------------ stage 3: tools, crafting, chests and torches (data and pictures)
// New blocks, items, recipes and all their little pictures. The rules are in 05c_craft.js, the screens in 07b_craft_ui.js.
Object.assign(B, { WORKBENCH: 22, FENCE: 23, TORCH: 24, CHEST: 25 });
const STICK = 102, BAR = 103, AXE = 112, PICK = 113, SHOVEL = 114;
const LEVEL_NAMES = ['Standard', 'Copper', 'Silver', 'Gold'];      // tool levels
const TOOL_SPEED = [2.5, 4, 5.5, 7.5];                              // digging speed with the matching tool, by level (bare hands are 1)
const LEVEL_R = [0, 1, 2, 3];                                       // a hoe tills and a can waters a square this far out from the aimed block: 1x1, 3x3, 5x5, 7x7

def(B.WORKBENCH, 'Workbench', ['benchTop', 'planks', 'benchSide'], { hard: 1.4, sound: 'wood' });
def(B.FENCE, 'Fence', 'planks', { opaque: false, hard: 1, sound: 'wood', shape: 'fence', icon: 'fenceIcon' });
def(B.TORCH, 'Torch', 'torch', { solid: false, opaque: false, hard: .05, sound: 'wood', shape: 'torch', icon: 'torchIcon' });
def(B.CHEST, 'Chest', ['chestTop', 'chestTop', 'chestSide'], { hard: 1.4, sound: 'wood' });
// which tool digs which block faster
[B.LOG, B.PLANKS, B.BED, B.WORKBENCH, B.FENCE, B.CHEST].forEach(id => BD[id].tool = 'axe');
[B.STONE, B.COAL_ORE, B.COPPER_ORE].forEach(id => BD[id].tool = 'pick');
[B.GRASS, B.DIRT, B.SAND, B.MUD, B.SPROUT, B.FARM_DRY, B.FARM_WET].forEach(id => BD[id].tool = 'shovel');
const TOOLKIND = { [AXE]: 'axe', [PICK]: 'pick', [SHOVEL]: 'shovel' };

ITEMS[STICK] = { name: 'Stick', tile: 'stick' };
ITEMS[BAR] = { name: 'Copper bar', tile: 'bar' };
ITEMS[AXE] = { name: 'Axe', tile: 'axe', tileC: 'axeC', max: 1 };
ITEMS[PICK] = { name: 'Pickaxe', tile: 'pick', tileC: 'pickC', max: 1 };
ITEMS[SHOVEL] = { name: 'Shovel', tile: 'shovel', tileC: 'shovelC', max: 1 };
ITEMS[HOE].tileC = 'hoeC'; ITEMS[CAN].tileC = 'canC';     // the copper picture of a tool (level 1)
const isTool = id => id === HOE || id === CAN || id === AXE || id === PICK || id === SHOVEL;

// ---- recipes. `out` is [item, how many]; `up` upgrades a standard tool to copper. `bench: true` needs a workbench, `furn: true` a furnace (stage 6: bars are melted there).
const RECIPES = [
  { out: [B.PLANKS, 4], cost: [[B.LOG, 1]] },
  { out: [STICK, 4], cost: [[B.PLANKS, 2]] },
  { out: [B.WORKBENCH, 1], cost: [[B.PLANKS, 4]] },
  { out: [B.TORCH, 4], cost: [[COAL, 1], [STICK, 1]] },
  { out: [B.CHEST, 1], cost: [[B.PLANKS, 8]], bench: true },
  { out: [B.FENCE, 3], cost: [[B.PLANKS, 2], [STICK, 4]], bench: true },
  { out: [AXE, 1], cost: [[B.PLANKS, 3], [STICK, 2]], bench: true },
  { out: [PICK, 1], cost: [[B.PLANKS, 3], [STICK, 2]], bench: true },
  { out: [SHOVEL, 1], cost: [[B.PLANKS, 1], [STICK, 2]], bench: true },
  { out: [BAR, 1], cost: [[B.COPPER_ORE, 2], [COAL, 1]], furn: true },
  { up: HOE, cost: [[BAR, 2]], bench: true },
  { up: CAN, cost: [[BAR, 3]], bench: true },
  { up: AXE, cost: [[BAR, 3]], bench: true },
  { up: PICK, cost: [[BAR, 3]], bench: true },
  { up: SHOVEL, cost: [[BAR, 2]], bench: true }];

// ---- tile positions: atlas rows 8 and 9
['benchTop', 'benchSide', 'chestTop', 'chestSide', 'torch', 'flame', 'torchIcon', 'fenceIcon', 'stick', 'bar', 'axe', 'pick', 'shovel', 'hoeC', 'canC', 'axeC',
  'pickC', 'shovelC'].forEach((n, i) => T[n] = [i % 16, 8 + (i >> 4)]);

// ---- blocks
paint('benchTop', (px, r) => {
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) px(x, y, (x === 0 || y === 0 || x === 15 || y === 15) ? '#6b4420' : y % 4 === 3 ? '#7a5a30' : pick(r, ['#c09a62', '#b88f58', '#c8a46c']));
  dline(px, 2, 4, 9, 4, '#b4bcc6'); for (let x = 2; x <= 9; x++) px(x, 5, '#7e8792'); px(10, 4, '#6b4420'); px(11, 4, '#6b4420'); px(10, 5, '#4a3020'); px(11, 5, '#4a3020');   // a saw
  dline(px, 3, 11, 11, 11, '#6b4420'); dline(px, 3, 12, 11, 12, '#8a5a2b'); for (let y = 9; y <= 13; y++) for (let x = 11; x <= 13; x++) px(x, y, x === 13 ? '#7e8792' : '#b4bcc6');    // a hammer
});
paint('benchSide', (px, r) => {
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) px(x, y, y < 4 ? pick(r, ['#c09a62', '#b88f58']) : y === 4 ? '#5b3a1a' : (y % 4 === 3 ? '#7a5a30' : pick(r, ['#a8804a', '#9a7340', '#b08850'])));
  for (let x = 0; x < 16; x++) { px(x, 0, '#6b4420'); }
  for (let y = 5; y < 16; y++) { px(0, y, '#6b4420'); px(15, y, '#6b4420'); }
  dline(px, 4, 6, 4, 12, '#b4bcc6'); dline(px, 5, 6, 5, 12, '#7e8792'); px(4, 13, '#6b4420'); px(5, 13, '#6b4420');     // a saw hanging
  px(10, 6, '#8a8a92'); px(11, 6, '#8a8a92'); px(12, 6, '#8a8a92'); dline(px, 11, 7, 11, 13, '#6b4420');            // a hammer hanging
});
paint('chestTop', (px, r) => {
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const edge = x === 0 || y === 0 || x === 15 || y === 15; px(x, y, edge ? '#4a2c12' : (x === 2 || x === 3 || x === 12 || x === 13) ? '#6e6e78' : pick(r, ['#9a6a38', '#8e6032', '#a2743e'])); }
});
paint('chestSide', (px, r) => {
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    let c = pick(r, y < 6 ? ['#9a6a38', '#8e6032', '#a2743e'] : ['#8a5a2b', '#80522a', '#946232']);
    if (x === 2 || x === 3 || x === 12 || x === 13) c = x === 2 || x === 12 ? '#8c8c96' : '#6e6e78';
    if (y === 6) c = '#3b2410'; if (x === 0 || x === 15 || y === 0 || y === 15) c = '#4a2c12';
    px(x, y, c); }
  for (let y = 5; y <= 9; y++) for (let x = 7; x <= 8; x++) px(x, y, y === 9 ? '#a8841f' : '#e8c24a'); px(7, 7, '#2a1c10'); px(8, 7, '#2a1c10');       // gold latch
});
paint('torch', (px, r) => { for (let y = 4; y < 16; y++) { px(7, y, y % 3 ? '#8a5a2b' : '#a06c38'); px(8, y, y % 3 ? '#6b4420' : '#7d5330'); } });
paint('flame', (px, r) => speckle(px, r, ['#ffd23a', '#ffb02e', '#fff2a0', '#ff9a1f']));
// flat pictures of the torch and the fence, for the hotbar and for items lying on the ground
paint('torchIcon', (px, r) => {
  for (let y = 6; y <= 14; y++) { px(7, y, '#8a5a2b'); px(8, y, '#6b4420'); }
  for (const [x, y] of [[7, 1], [6, 2], [7, 2], [8, 2], [5, 3], [6, 3], [7, 3], [8, 3], [9, 3], [6, 4], [7, 4], [8, 4], [9, 4], [7, 5], [8, 5]]) px(x, y, '#ff9a1f');
  for (const [x, y] of [[7, 2], [7, 3], [8, 3], [7, 4], [8, 4], [7, 5]]) px(x, y, '#ffd23a'); px(7, 4, '#fff2a0'); px(7, 3, '#fff2a0');
});
paint('fenceIcon', (px, r) => {
  for (let y = 3; y <= 14; y++) for (const x of [2, 3, 12, 13]) px(x, y, x % 2 ? '#8a5a2b' : '#b08850');
  for (let x = 4; x <= 11; x++) for (const y of [5, 6, 10, 11]) px(x, y, y % 5 === 0 ? '#b08850' : '#8a5a2b');
});

// ---- items
paint('stick', px => { for (let k = 0; k < 11; k++) { px(2 + k, 14 - k, '#8a5a2b'); px(3 + k, 14 - k, '#6b4420'); } });
paint('bar', (px, r) => {
  for (let y = 5; y <= 10; y++) for (let x = 2; x <= 13; x++) px(x, y, y === 5 ? '#f0b080' : y === 10 ? '#8a4a22' : x >= 12 ? '#a85a2c' : pick(r, ['#d07a3e', '#c8743a', '#d8854a']));
  px(3, 6, '#f6c8a0'); px(4, 6, '#f6c8a0'); px(13, 5, '#a85a2c'); px(13, 10, '#6a3818');
});
const HEAD_STD = ['#d8dee6', '#b4bcc6', '#7e8792'], HEAD_CU = ['#f0b080', '#d07a3e', '#8a4a22'];
const toolHandle = px => { for (let k = 0; k < 10; k++) { px(2 + k, 14 - k, '#8a5a2b'); px(3 + k, 14 - k, '#6b4420'); } };
function paintHoe(name, H) { paint(name, px => { toolHandle(px);
  for (const [x, y] of [[8, 3], [9, 2], [10, 2], [11, 2], [12, 2], [12, 3], [12, 4], [12, 5], [11, 3]]) px(x, y, H[1]);
  for (const [x, y] of [[8, 4], [12, 6], [11, 4], [10, 3]]) px(x, y, H[2]); px(9, 3, H[0]); px(10, 2, H[0]); }); }
function paintAxe(name, H) { paint(name, px => { toolHandle(px);
  const rows = { 1: [11, 13], 2: [10, 14], 3: [9, 14], 4: [9, 14], 5: [10, 14], 6: [11, 13] };
  for (const y in rows) for (let x = rows[y][0]; x <= rows[y][1]; x++) px(x, +y, x >= 14 ? H[0] : x <= 10 ? H[2] : H[1]);
  px(12, 2, H[0]); px(12, 3, H[0]); });
}
function paintPick(name, H) { paint(name, px => { dline(px, 4, 14, 8, 3, '#8a5a2b'); dline(px, 5, 14, 9, 3, '#6b4420');
  for (const [x, y] of [[3, 5], [3, 4], [4, 3], [5, 2], [6, 1], [7, 1], [8, 1], [9, 1], [10, 1], [11, 2], [12, 3], [13, 4], [13, 5]]) px(x, y, H[1]);
  for (const [x, y] of [[4, 5], [4, 4], [5, 3], [6, 2], [7, 2], [8, 2], [9, 2], [10, 2], [11, 3], [12, 4], [12, 5]]) px(x, y, H[2]);
  for (const [x, y] of [[6, 1], [7, 1], [8, 1], [9, 1]]) px(x, y, H[0]); }); }
function paintShovel(name, H) { paint(name, px => { dline(px, 2, 14, 9, 7, '#8a5a2b'); dline(px, 3, 14, 10, 7, '#6b4420');
  ddisc(px, 11.5, 4.5, 2.8, 3.8, (x, y) => x <= 10 ? H[2] : x >= 13 ? H[0] : H[1]);
  px(9, 7, '#6b4420'); px(10, 8, '#6b4420'); px(8, 8, '#8a5a2b'); px(9, 9, '#8a5a2b'); }); }
function paintCan(name, P) { paint(name, px => {
  for (let y = 6; y < 14; y++) for (let x = 3; x < 11; x++) px(x, y, x < 5 ? P[0] : x > 8 ? P[2] : P[1]);
  for (let x = 3; x < 11; x++) { px(x, 5, P[3]); px(x, 14, P[4]); }
  dline(px, 11, 10, 14, 5, P[1]); dline(px, 11, 11, 14, 6, P[2]);
  for (const [x, y] of [[13, 4], [14, 4], [15, 4], [15, 5], [14, 3]]) px(x, y, P[4]);
  for (let y = 6; y < 12; y++) px(2, y, '#6b4420'); px(3, 5, '#6b4420'); px(3, 12, '#6b4420'); px(1, 7, '#6b4420'); px(1, 10, '#6b4420');
  px(15, 8, '#6a9cf0'); px(14, 10, '#6a9cf0'); px(15, 12, '#6a9cf0'); }); }
paintAxe('axe', HEAD_STD); paintAxe('axeC', HEAD_CU); paintPick('pick', HEAD_STD); paintPick('pickC', HEAD_CU);
paintShovel('shovel', HEAD_STD); paintShovel('shovelC', HEAD_CU); paintHoe('hoeC', HEAD_CU);
paintCan('canC', ['#e0955a', '#c8743a', '#a05828', '#f0b080', '#7a3e1c']);
