
// ------------------------------------------------------------------ stage 5: seasons, ice, artisan machines (data and pictures)
// New blocks, items, prices, recipes and all their little pictures. The rules are in 05e_seasons.js, the machine screen in 07d_machine_ui.js.
Object.assign(B, { KEG: 35, JAR: 36, PRESS: 37, ICE: 38 });
const SEASONS = ['Spring', 'Summer', 'Fall', 'Winter'];
const SEASON_LEN = 10;            // days in a season. A year is 4 seasons = 40 days. Every crop takes 3 days, so a crop planted on day 1 can be picked on days 4, 7 and 10.
const CHEESE = 117, WINE0 = 160, JAM0 = 180;            // item numbers: cheese, then one wine and one preserve for every crop (WINE0 + crop number, JAM0 + crop number)

// ---- the three artisan machines (numbers from the 2D game: days to make, value multiplier, how many go in at once)
const MACH = {
  [B.KEG]:   { key: 'keg',   name: 'Keg',           days: 2, mult: 3,   cap: 6, what: 'crops into wine' },
  [B.JAR]:   { key: 'jar',   name: 'Preserves jar', days: 1, mult: 2,   cap: 6, what: 'crops into preserves' },
  [B.PRESS]: { key: 'press', name: 'Cheese press',  days: 1, mult: 2.5, cap: 6, what: 'milk into cheese' } };
const isMachine = b => !!MACH[b];
const machTakes = (b, id) => MACH[b].takes ? MACH[b].takes(id) : b === B.PRESS ? id === MILK : cropOfVeg(id) >= 0;                          // what each machine accepts (stage 7: the loom and mill say so themselves)
const machMakes = (b, id) => MACH[b].makes ? MACH[b].makes(id) : b === B.KEG ? WINE0 + cropOfVeg(id) : b === B.JAR ? JAM0 + cropOfVeg(id) : CHEESE;   // and what comes out

def(B.KEG, 'Keg', ['kegTop', 'kegTop', 'kegSide'], { hard: 1.4, sound: 'wood', tool: 'axe' });
def(B.JAR, 'Preserves jar', ['jarTop', 'jarTop', 'jarSide'], { hard: 1.2, sound: 'stone', tool: 'pick' });
def(B.PRESS, 'Cheese press', ['pressTop', 'pressTop', 'pressSide'], { hard: 1.4, sound: 'wood', tool: 'axe' });
def(B.ICE, 'Ice', 'ice', { hard: .5, sound: 'stone', drop: 0, noPlace: true, tool: 'pick' });         // the pond in winter. Digging it leaves water.

ITEMS[CHEESE] = { name: 'Cheese', tile: 'cheese' };
CROPS.forEach((cr, ci) => {
  ITEMS[WINE0 + ci] = { name: cr.name + ' wine', tile: 'wine_' + cr.key };
  ITEMS[JAM0 + ci] = { name: cr.name + ' preserve', tile: 'jam_' + cr.key };
  T['wine_' + cr.key] = [ci, 15]; T['jam_' + cr.key] = [ci, 16];                                        // atlas rows 15 and 16
  SELL[WINE0 + ci] = Math.round(cr.sell * MACH[B.KEG].mult);                                           // wine sells for 3 x the crop, preserves for 2 x
  SELL[JAM0 + ci] = Math.round(cr.sell * MACH[B.JAR].mult);
});
SELL[CHEESE] = Math.round(SELL[MILK] * MACH[B.PRESS].mult);                                             // cheese sells for 2.5 x milk
['kegTop', 'kegSide', 'jarTop', 'jarSide', 'pressTop', 'pressSide', 'cheese', 'ice'].forEach((n, i) => T[n] = [i, 17]);   // atlas row 17

// ---- machines are made at a workbench from planks, stone and copper bars
RECIPES.push(
  { out: [B.KEG, 1], cost: [[B.PLANKS, 8], [BAR, 3]], bench: true },
  { out: [B.JAR, 1], cost: [[B.STONE, 6], [BAR, 2]], bench: true },
  { out: [B.PRESS, 1], cost: [[B.PLANKS, 6], [B.STONE, 4], [BAR, 3]], bench: true });

// ---- pictures
const shade = (c, f) => hex(c).map(v => Math.max(0, Math.min(255, v * f | 0)));
paint('kegTop', (px, r) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const d = Math.hypot(x - 7.5, y - 7.5);
  px(x, y, d > 7.6 ? '#5b3f24' : d > 6.3 ? '#5f6978' : d > 5.7 ? '#8e98a8' : x % 4 === 0 ? '#7a5a30' : pick(r, ['#b08850', '#a8804a', '#b88f58'])); }
  ddisc(px, 10, 6, 1.3, 1.3, '#3a2a1e', r); px(9, 5, '#6b4420'); });
paint('kegSide', (px, r) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
  const band = y === 2 || y === 3 || y === 12 || y === 13;
  px(x, y, band ? (y === 2 || y === 12 ? '#8e98a8' : '#5f6978') : x % 4 === 3 ? '#6b4420' : pick(r, ['#a8804a', '#b08850', '#9a7340'])); }
  for (let y = 7; y <= 10; y++) for (let x = 6; x <= 9; x++) px(x, y, y === 7 || x === 6 ? '#3a2a1e' : '#2a1c12');                    // the tap hole
  px(7, 8, '#d8b048'); px(8, 8, '#c89a30'); px(7, 9, '#c89a30'); px(8, 9, '#a87a1c'); });
paint('jarTop', (px, r) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const d = Math.hypot(x - 7.5, y - 7.5);
  px(x, y, d > 7.6 ? '#7a8a96' : d > 6.4 ? '#a8bcc8' : d > 5.2 ? '#9a5a28' : pick(r, ['#c8803c', '#b87333', '#d08a46'])); }
  ddisc(px, 7.5, 7.5, 1.6, 1.6, '#e8b070', r); px(7, 7, '#fff0c8'); });
paint('jarSide', (px, r) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
  let c = pick(r, ['#cfe6ee', '#c4dde6', '#d6ecf3']);
  if (y < 3) c = y === 2 ? '#8a5420' : pick(r, ['#c8803c', '#b87333']);                                                                    // the copper lid
  else if (y >= 5 && y <= 13 && x >= 2 && x <= 13) c = pick(r, ['#b02a48', '#a02440', '#c03556']);                                         // jam inside the glass
  if (x === 0 || x === 15) c = '#8fb4c0'; if (y === 15) c = '#7a9aa8'; px(x, y, c); }
  for (const [x, y] of [[5, 7], [9, 9], [6, 11], [11, 12], [10, 6]]) px(x, y, '#e06080'); for (let y = 4; y <= 12; y++) px(3, y, '#e4f4fa'); });
paint('pressTop', (px, r) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const d = Math.hypot(x - 7.5, y - 7.5);
  px(x, y, d < 2 ? '#3a4250' : d < 3.2 ? '#aeb8c4' : d < 5.6 ? '#7e8792' : (x === 0 || x === 15 || y === 0 || y === 15) ? '#6b4420' : y % 4 === 3 ? '#7a5a30' : pick(r, ['#c09a62', '#b88f58', '#c8a46c'])); }
  px(7, 7, '#d8dee6'); });
paint('pressSide', (px, r) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
  let c = y % 4 === 3 ? '#7a5a30' : pick(r, ['#a8804a', '#9a7340', '#b08850']);
  if (x <= 1 || x >= 14) c = pick(r, ['#6b4420', '#5b3a1a']);                                                                              // the posts
  else if (y >= 4 && y <= 5) c = y === 4 ? '#aeb8c4' : '#6a7480';                                                                          // the iron plate
  else if (y >= 6 && y <= 11) c = (x + y) % 5 === 0 ? '#fff0a0' : y === 11 ? '#c8961a' : pick(r, ['#f4cc4e', '#eec040', '#f8d460']);        // a wheel of cheese
  px(x, y, c); }
  px(5, 8, '#c89a1a'); px(10, 9, '#c89a1a'); px(7, 10, '#c89a1a'); });
paint('cheese', (px, r) => { for (let y = 5; y <= 13; y++) { const w = Math.round((y - 4) * 1.5) + 1; for (let x = 2; x < 2 + w && x < 14; x++) px(x, y, x >= 2 + w - 2 ? '#d89a2a' : y === 13 ? '#b8801a' : pick(r, ['#f4cc4e', '#eec040', '#f8d460'])); }
  for (const [x, y] of [[5, 9], [7, 11], [4, 12], [8, 8]]) px(x, y, '#c89a1a'); });
paint('ice', (px, r) => { speckle(px, r, ['#bfe4f5', '#b0daf0', '#cdeefb']); for (let i = 0; i < 5; i++) { const x = r() * 12 | 0, y = r() * 14 | 0; dline(px, x, y, x + 3, y + 1, '#eaf8ff'); }
  for (let i = 0; i < 3; i++) { const x = r() * 12 | 0, y = r() * 12 | 0; dline(px, x, y, x + 2, y + 3, '#8cc4e0'); } });
// a wine bottle and a jar of preserves for every crop, tinted with the crop's own colour
CROPS.forEach(cr => {
  paint('wine_' + cr.key, (px, r) => { const G = shade(cr.color, .55), Gd = shade(cr.color, .34), Gl = shade(cr.color, .85);
    for (let y = 7; y <= 14; y++) for (let x = 5; x <= 10; x++) px(x, y, x === 5 ? Gl : x === 10 ? Gd : G);
    for (let y = 3; y <= 6; y++) for (let x = 7; x <= 8; x++) px(x, y, x === 7 ? G : Gd); px(6, 6, G); px(9, 6, Gd);
    for (const [x, y, c] of [[7, 1, '#c8a070'], [8, 1, '#a88050'], [7, 2, '#c8a070'], [8, 2, '#a88050']]) px(x, y, c);
    for (let y = 9; y <= 12; y++) for (let x = 6; x <= 9; x++) px(x, y, '#f1e8cf'); for (const [x, y] of [[7, 10], [8, 10], [7, 11], [8, 11]]) px(x, y, cr.color); px(5, 8, '#ffffff'); });
  paint('jam_' + cr.key, (px, r) => { for (let y = 6; y <= 14; y++) for (let x = 4; x <= 11; x++) px(x, y, (x === 4 || x === 11 || y === 14 || y === 6) ? '#8fb4c0' : '#dcedf3');
    for (let y = 8; y <= 13; y++) for (let x = 5; x <= 10; x++) px(x, y, pick(r, [cr.color, shade(cr.color, .85), shade(cr.color, 1.12)]));
    for (const [x, y] of [[6, 9], [9, 11], [7, 12]]) px(x, y, shade(cr.color, 1.35));
    for (let y = 3; y <= 5; y++) for (let x = 4; x <= 11; x++) px(x, y, ((x >> 1) + y) % 2 ? '#c0392b' : '#f6f0e6'); px(5, 7, '#ffffff'); px(5, 8, '#ffffff'); });
});

// ---- the look of each season: grass, leaves and long grass change colour. Spring is the picture painted in 02_blocks.js.
const SPAL = [
  { grass: GREENS, leaves: ['#3d8a2c', '#357a26', '#46993a', '#2e6b20', '#4a9e3c'], dot: '#25561a', tall: GREENS },
  { grass: ['#4f9a30', '#5aa638', '#478c2a', '#63b03c', '#3f8426', '#55a032'], leaves: ['#2f7d24', '#2a6e20', '#388a2c', '#255f1b', '#3a9030'], dot: '#1d4a14', tall: ['#4f9a30', '#5aa638', '#478c2a', '#63b03c'] },
  { grass: ['#8a9a3a', '#9aa844', '#7e8c34', '#a8a64a', '#8b8a30', '#b0a050'], leaves: ['#c8641e', '#d8782a', '#b4501a', '#e0a030', '#a8401a', '#cf8a22'], dot: '#7a2e12', tall: ['#a89a4a', '#b8a850', '#9a8c3c', '#c4b05a'] },
  { grass: ['#f2f6fa', '#e8eef5', '#fafcff', '#dde6f0', '#eef3f8', '#d6e2ee'], leaves: ['#dfe9ef', '#cfdde6', '#e8f0f5', '#b8ccd8', '#c4d6e0'], dot: '#5a7c4a', tall: ['#d8c9a0', '#e4d8b4', '#cdbd90', '#eee6cc'] }];
function paintSeasonTiles(si) {
  const P = SPAL[si];
  paint('grassTop', (px, r) => { speckle(px, r, P.grass); if (si === 3) for (let i = 0; i < 6; i++) px(r() * 16, r() * 16, '#a8c8a0'); });
  paint('grassSide', (px, r) => { speckle(px, r, DIRTS); for (let x = 0; x < 16; x++) { const h = 3 + (r() * 3 | 0); for (let y = 0; y < h; y++) px(x, y, pick(r, P.grass)); } });
  paint('leaves', (px, r) => { speckle(px, r, P.leaves); for (let i = 0; i < 14; i++) px(r() * 16, r() * 16, P.dot); });
  paint('tallgrass', (px, r) => { for (let b = 0; b < 7; b++) { let x = 1 + r() * 14 | 0; const h = 6 + r() * 9 | 0; for (let k = 0; k < h; k++) { px(x, 15 - k, pick(r, P.tall)); if (r() < .25) x += r() < .5 ? 1 : -1; } } });
}
