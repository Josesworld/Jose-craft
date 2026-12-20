
// ------------------------------------------------------------------ stage 2: farming data and pictures
// New blocks, tools, seeds, crops and all their little pictures. The farming rules are in 05b_farm.js.
Object.assign(B, { BED: 18, FARM_DRY: 19, FARM_WET: 20, CROP: 21 });
const HOE = 110, CAN = 111, SEED0 = 120, VEG0 = 130, SEED1 = 140, VEG1 = 150;
const CAN_MAX = 20;   // a standard watering can holds 20 splashes (better cans come with tool levels in stage 3)
// Crops 0-7 (stage 2) keep their item numbers (seeds 120-127, harvested 130-137). The 7 crops added in stage 5 use 140-146 and 150-156,
// because 130-137 are already taken. Always go through seedOf / vegOf / cropOfSeed / cropOfVeg, never SEED0 + n.
const NCROP_A = 8;
const seedOf = ci => ci < NCROP_A ? SEED0 + ci : SEED1 + ci - NCROP_A;
const vegOf = ci => ci < NCROP_A ? VEG0 + ci : VEG1 + ci - NCROP_A;
const cropOfSeed = id => id >= SEED0 && id < SEED0 + NCROP_A ? id - SEED0 : id >= SEED1 && id < SEED1 + CROPS.length - NCROP_A ? id - SEED1 + NCROP_A : -1;
const cropOfVeg = id => id >= VEG0 && id < VEG0 + NCROP_A ? id - VEG0 : id >= VEG1 && id < VEG1 + CROPS.length - NCROP_A ? id - VEG1 + NCROP_A : -1;
// Numbers from the 2D game (season, seed price, sell value). Growing time is Jose's own choice since stage 5: EVERY crop ripens after
// GROW_DAYS watered days. The 2D game's own days and regrow days are kept in days2d / regrow2d. A crop that regrows in the 2D game still
// regrows here, faster than a fresh plant: 2D regrow of 3 or more days -> 2 days, 1 to 2 days -> 1 day.
const GROW_DAYS = 3;
const SEASON_KEYS = ['spring', 'summer', 'autumn', 'winter'];
const regrowFor = r2d => r2d >= 3 ? 2 : r2d > 0 ? 1 : 0;
const mkCrop = (key, name, season, seedPrice, days2d, regrow2d, sell, color) => ({ key, name, season, si: SEASON_KEYS.indexOf(season), seedPrice, days: GROW_DAYS, days2d, regrow: regrowFor(regrow2d), regrow2d, sell, color });
const CROPS = [
  mkCrop('turnip',   'Turnip',   'spring', 120,  4,  0, 60,  '#f4f1e4'),
  mkCrop('potato',   'Potato',   'spring', 150,  7,  0, 80,  '#c9a25e'),
  mkCrop('cucumber', 'Cucumber', 'spring', 200,  9,  5, 60,  '#3f9d4a'),
  mkCrop('cabbage',  'Cabbage',  'spring', 500,  14, 0, 250, '#a5d86b'),
  mkCrop('tomato',   'Tomato',   'summer', 200,  9,  3, 60,  '#e2452f'),
  mkCrop('corn',     'Corn',     'summer', 300,  14, 3, 100, '#f2cf3a'),
  mkCrop('onion',    'Onion',    'summer', 150,  7,  0, 80,  '#e8d3a0'),
  mkCrop('carrot',   'Carrot',   'autumn', 300,  7,  0, 120, '#ef8a2b'),
  // stage 5
  mkCrop('pineapple', 'Pineapple',    'summer', 1000, 20, 5, 500, '#e0a72c'),
  mkCrop('eggplant',  'Eggplant',     'autumn', 120,  9,  3, 80,  '#6b3fa0'),
  mkCrop('sweetpot',  'Sweet potato', 'autumn', 300,  5,  2, 120, '#b5536c'),
  mkCrop('pepper',    'Green pepper', 'autumn', 150,  7,  2, 40,  '#2f8f3a'),
  mkCrop('strawberry','Strawberry',   'spring', 150,  9,  2, 30,  '#e2334a'),
  mkCrop('pumpkin',   'Pumpkin',      'summer', 500,  15, 0, 250, '#e98a2b'),
  mkCrop('spinach',   'Spinach',      'autumn', 200,  6,  0, 80,  '#2f7a36')];
const cropTileName = (ci, s) => 'crop_' + CROPS[ci].key + '_' + s;

def(B.BED, 'Bed', ['bedTop', 'planks', 'bedSide'], { hard: .6, sound: 'wood', opaque: false, shape: 'bed', low: 9 / 16, icon: 'bedIcon' });   // low: a bed is only 9/16 of a block high, so Jose can walk up onto it
def(B.FARM_DRY, 'Tilled soil', ['farmDry', 'dirt', 'dirt'], { hard: .5, drop: B.DIRT });
def(B.FARM_WET, 'Watered soil', ['farmWet', 'dirt', 'dirt'], { hard: .5, drop: B.DIRT });
def(B.CROP, 'Crop', ['crop_turnip_3', 'crop_turnip_3', 'crop_turnip_3'], { solid: false, opaque: false, cross: true, hard: .05, drop: 0, sound: 'leaves' });
ITEMS[HOE] = { name: 'Hoe', tile: 'hoe', max: 1 };
ITEMS[CAN] = { name: 'Watering can', tile: 'can', max: 1 };
CROPS.forEach((cr, ci) => {
  ITEMS[seedOf(ci)] = { name: cr.name + ' seeds', tile: 'seed_' + cr.key };
  ITEMS[vegOf(ci)] = { name: cr.name, tile: 'veg_' + cr.key };
  const a = ci < NCROP_A, k = a ? ci : ci - NCROP_A;
  for (let s = 0; s < 4; s++) { const n = k * 4 + s; T[cropTileName(ci, s)] = [n % 16, (a ? 4 : 12) + (n >> 4)]; }   // four growth pictures per crop: atlas rows 4-5 (first 8 crops), rows 12-13 (stage 5 crops)
  T['seed_' + cr.key] = [k, a ? 6 : 14]; T['veg_' + cr.key] = [8 + k, a ? 6 : 14];                                  // seed packets, then harvested crops: row 6, or row 14 for the stage 5 crops
});
['hoe', 'can', 'farmDry', 'farmWet', 'bedTop', 'bedSide', 'bedPillow', 'bedIcon'].forEach((n, i) => T[n] = [i, 7]);               // row 7: tools, soil, bed

// ---- drawing helpers
const LG = ['#4f9d36', '#5db045', '#3f8a2c', '#6cc258'];
const dline = (px, x0, y0, x1, y1, c) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1; for (let i = 0; i <= n; i++) px(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), c); };
const ddisc = (px, cx, cy, rx, ry, cols, r) => { for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) { const dx = (x - cx) / rx, dy = (y - cy) / ry; if (dx * dx + dy * dy <= 1) px(x, y, typeof cols === 'function' ? cols(x, y) : typeof cols === 'string' ? cols : pick(r, cols)); } };

// ---- crops growing in the soil: picture 0 is a sprout, 3 is ripe
function paintCrop(ci, s) {
  const key = CROPS[ci].key;
  paint(cropTileName(ci, s), (px, r) => {
    const G = () => pick(r, LG);
    const blade = (x, h, lean, b0) => { let xx = x; const base = b0 == null ? 15 : b0; for (let k = 0; k < h; k++) { px(xx, base - k, G()); if (lean && k % 2 === 1) xx += lean; } };
    const tuft = (n, hmax, spread, lean, b0) => { for (let i = 0; i < n; i++) { const t = n > 1 ? i / (n - 1) : .5, c = t - .5;
      blade(Math.round(7.5 - spread / 2 + t * spread), Math.max(2, Math.round(hmax * (1 - Math.abs(c) * .7) * (.85 + r() * .25))), c * lean > .25 ? 1 : c * lean < -.25 ? -1 : 0, b0); } };
    const stake = h => { for (let k = 0; k < h; k++) px(7, 15 - k, k % 4 === 3 ? '#6b4420' : '#8a5a2b'); };
    const leaf = (cx, cy) => { ddisc(px, cx, cy, 1.8, 1.3, LG, r); px(cx, cy, '#2e6b20'); };
    const sprout = () => { blade(7, 3, 0); blade(9, 2, 0); };
    if (key === 'turnip') {
      if (s === 0) sprout();
      else { if (s === 3) ddisc(px, 7.5, 13.2, 3.3, 2.7, (x, y) => y < 13 ? '#a8479c' : y < 14 ? '#d6b0d2' : '#f1ecf4', r);
        tuft([0, 3, 5, 5][s], [0, 5, 7, 5][s], [0, 4, 7, 7][s], 1.4, s === 3 ? 11 : 15); }
    } else if (key === 'carrot') {
      if (s === 0) sprout();
      else { if (s === 3) { for (const [x, y] of [[7, 14], [8, 14], [6, 15], [7, 15], [8, 15], [9, 15]]) px(x, y, '#f08a24'); px(7, 14, '#ffa94d'); }
        tuft([0, 3, 5, 6][s], [0, 5, 8, 9][s], [0, 4, 7, 8][s], 1.8, s === 3 ? 13 : 15);
        if (s > 1) for (let i = 0; i < 10; i++) px(4 + r() * 8, 15 - [0, 5, 8, 9][s] + 1 + r() * 4, G()); }
    } else if (key === 'potato') {
      if (s === 0) sprout();
      else { if (s === 3) { ddisc(px, 4.6, 14.2, 1.9, 1.2, ['#c89a5a', '#b88a4c'], r); ddisc(px, 11, 14.4, 2, 1.2, ['#c89a5a', '#d3a566'], r); }
        tuft([0, 4, 6, 7][s], [0, 5, 7, 8][s], [0, 6, 9, 10][s], 2, 15);
        if (s === 3) for (const [x, y] of [[4, 9], [10, 8], [7, 6], [6, 10], [9, 11]]) { px(x, y, '#f4f0e8'); px(x + 1, y, '#f6d860'); } }
    } else if (key === 'onion') {
      if (s === 0) { blade(7, 4, 0); blade(8, 3, 0); }
      else { if (s === 3) ddisc(px, 7.5, 13.3, 3.1, 2.5, (x, y) => y < 12 ? '#f0d9a0' : '#d9a441', r);
        tuft([0, 3, 5, 6][s], [0, 6, 10, 11][s], [0, 3, 5, 5][s], 0, s === 3 ? 12 : 15); }
    } else if (key === 'cabbage') {
      if (s === 0) { blade(7, 2, 0); blade(8, 3, 0); }
      else if (s === 1) { ddisc(px, 7.5, 13.5, 3.6, 2.2, LG, r); blade(7, 5, 0); }
      else if (s === 2) { ddisc(px, 7.5, 12.4, 5, 3.6, LG, r); dline(px, 7, 15, 7, 11, '#8fd06a'); dline(px, 7, 13, 4, 11, '#8fd06a'); dline(px, 8, 13, 11, 11, '#8fd06a'); }
      else { ddisc(px, 7.5, 10, 7, 5.6, ['#4f9d36', '#3f8a2c', '#5db045'], r);
        ddisc(px, 7.5, 10, 5.4, 4.6, ['#9bd873', '#8fd06a', '#a8e07f'], r);
        dline(px, 7, 5, 7, 14, '#c6efae'); dline(px, 8, 6, 8, 13, '#c6efae'); dline(px, 4, 8, 7, 10, '#c6efae'); dline(px, 11, 8, 8, 10, '#c6efae'); }
    } else if (key === 'cucumber') {
      stake([3, 8, 12, 13][s]);
      const L = [[[5, 13], [9, 14]], [[5, 12], [9, 10], [5, 7]], [[4, 12], [10, 11], [5, 8], [10, 6], [6, 3]], [[5, 3], [10, 4], [4, 7], [11, 7], [7, 1]]][s];
      L.forEach(([x, y]) => leaf(x, y));
      if (s === 3) { ddisc(px, 3.5, 12, 1.3, 3, '#1f6b3a', r); px(3, 10, '#8fe07a'); px(3, 11, '#8fe07a'); ddisc(px, 12, 11, 1.3, 3, '#1f6b3a', r); px(12, 9, '#8fe07a'); px(12, 10, '#8fe07a'); ddisc(px, 9.3, 13.5, 1.1, 1.8, '#1f6b3a', r); px(9, 12, '#8fe07a'); }
    } else if (key === 'tomato') {
      stake([3, 7, 11, 13][s]);
      const L = [[[6, 13], [9, 13]], [[5, 11], [9, 9], [6, 6]], [[4, 12], [10, 11], [5, 8], [10, 7], [6, 4], [9, 3]], [[4, 12], [10, 11], [5, 8], [10, 7], [6, 4], [9, 3]]][s];
      L.forEach(([x, y]) => leaf(x, y));
      if (s === 3) for (const [x, y] of [[4.5, 10], [10.5, 9], [6, 6.5], [10, 4.5]]) { ddisc(px, x, y, 1.6, 1.6, '#d93a2b', r); px(x - 1, y - 1, '#f58a7a'); px(x, y - 2, '#3f8a2c'); }
    } else if (key === 'corn') {
      if (s === 0) sprout();
      else { const h = [0, 7, 11, 14][s];
        for (let k = 0; k < h; k++) { px(7, 15 - k, '#5ea34a'); px(8, 15 - k, '#4f9d36'); }
        const lv = [[0], [10, 8], [13, 10, 7], [13, 10, 7]][s];
        lv.forEach((y, j) => { const sd = j % 2 ? 1 : -1, x1 = sd > 0 ? 13 : 2; dline(px, sd > 0 ? 8 : 7, y, x1, y - 1, G()); dline(px, x1, y - 1, sd > 0 ? 14 : 1, y + 2, G()); dline(px, sd > 0 ? 8 : 7, y + 1, x1 - sd, y, G()); });
        if (s === 3) { ddisc(px, 5, 8, 1.3, 2.7, '#f0c23a', r); px(5, 11, '#5ea34a'); px(4, 11, '#5ea34a'); ddisc(px, 11, 6, 1.3, 2.7, '#f0c23a', r); px(11, 9, '#5ea34a'); px(12, 9, '#5ea34a');
          px(7, 0, '#d9b96a'); px(8, 0, '#d9b96a'); px(6, 1, '#d9b96a'); px(9, 1, '#d9b96a'); px(7, 1, '#d9b96a'); px(8, 1, '#d9b96a'); } }
    // ---- stage 5 crops
    } else if (key === 'pineapple') {                              // a spiky rosette that grows a golden fruit with a green crown
      const PG = ['#5f9a3a', '#6fae44', '#4f8630'], spike = (x0, y0, x1, y1) => dline(px, x0, y0, x1, y1, pick(r, PG));
      if (s === 0) { spike(7, 15, 6, 12); spike(8, 15, 9, 12); spike(7, 15, 7, 11); }
      else {
        const tips = [[[2, 11], [4, 9], [6, 8], [9, 8], [11, 9], [13, 11]], [[1, 10], [3, 7], [5, 5], [7, 4], [9, 5], [11, 7], [13, 10], [14, 12]], [[1, 12], [3, 10], [12, 10], [14, 12], [2, 14], [13, 14]]][s - 1];
        tips.forEach(([x, y]) => spike(x < 8 ? 7 : 8, 15, x, y));
        if (s === 2) ddisc(px, 7.5, 9, 1.6, 2.6, ['#b0cc50', '#c8d86a'], r);
        if (s === 3) {
          ddisc(px, 7.5, 9.8, 3.5, 4.6, (x, y) => (x + y) % 3 === 0 ? '#d99f1c' : '#efc03a', r);
          for (const [x, y] of [[6, 7], [9, 8], [7, 10], [9, 12], [6, 12]]) px(x, y, '#a8741a');
          dline(px, 7, 5, 4, 1, pick(r, PG)); dline(px, 8, 5, 8, 0, pick(r, PG)); dline(px, 8, 5, 11, 1, pick(r, PG)); dline(px, 7, 5, 6, 0, pick(r, PG)); dline(px, 8, 5, 10, 0, pick(r, PG)); } }
    } else if (key === 'eggplant') {                               // a bushy plant with glossy purple fruit hanging from it
      if (s === 0) sprout();
      else {
        for (let k = 0; k < [0, 6, 10, 12][s]; k++) px(7, 15 - k, '#3f8a2c');
        [[], [[5, 12], [9, 11]], [[4, 12], [10, 11], [5, 8], [10, 7], [7, 4]], [[3, 13], [11, 12], [4, 7], [11, 6], [7, 3]]][s].forEach(([x, y]) => leaf(x, y));
        if (s === 2) for (const [x, y] of [[8, 3], [7, 4], [9, 4]]) px(x, y, '#c9a8e8');
        if (s === 3) for (const [x, y] of [[4.6, 10.4], [11.4, 9.4]]) { ddisc(px, x, y, 1.7, 3, (xx, yy) => yy < y - 1.5 ? '#7c52b3' : xx < x ? '#6b3fa0' : '#52298a', r);
          px(Math.round(x), Math.round(y - 3.3), '#3f8a2c'); px(Math.round(x) - 1, Math.round(y - 2.6), '#3f8a2c'); px(Math.round(x - 1), Math.round(y - 1), '#a98ad6'); } }
    } else if (key === 'sweetpot') {                               // low creeping vines with heart-shaped leaves and pink-purple tubers at the soil
      if (s === 0) sprout();
      else {
        if (s >= 2) { dline(px, 1, 13, 7, 11, '#8aa848'); dline(px, 7, 11, 14, 13, '#8aa848'); }
        [[], [[5, 13], [10, 13], [7, 10]], [[3, 13], [7, 10], [12, 13], [9, 7], [5, 8]], [[3, 10], [7, 7], [12, 10], [9, 4], [5, 5]]][s].forEach(([x, y]) => { ddisc(px, x, y, 2.1, 1.7, LG, r); px(x, y, '#9a4a6a'); });
        if (s === 3) { ddisc(px, 4.6, 14.2, 2.5, 1.2, ['#b5536c', '#a8456a'], r); ddisc(px, 11, 14.4, 2.7, 1.1, ['#b5536c', '#c45e7a'], r); ddisc(px, 7.6, 14.9, 2, 1, '#c45e7a', r); px(4, 13, '#e08aa0'); px(11, 14, '#e08aa0'); dline(px, 7, 11, 7, 14, '#8aa848'); } }
    } else if (key === 'pepper') {                                 // a leafy bush with shiny green peppers
      if (s === 0) sprout();
      else {
        for (let k = 0; k < [0, 5, 9, 12][s]; k++) px(7, 15 - k, '#3f8a2c');
        [[], [[5, 12], [9, 11]], [[4, 12], [10, 11], [5, 8], [10, 7], [7, 4]], [[4, 12], [10, 11], [5, 7], [10, 6], [7, 3]]][s].forEach(([x, y]) => leaf(x, y));
        if (s === 2) { px(6, 6, '#f4f0e8'); px(9, 5, '#f4f0e8'); px(6, 7, '#f6d860'); }
        if (s === 3) for (const [x, y] of [[4.4, 9.8], [10.8, 8.8], [7.8, 12.2]]) { ddisc(px, x, y, 1.5, 2.7, (xx) => xx < x ? '#9be85a' : '#5db045', r); px(Math.round(x), Math.round(y - 3.2), '#2e6b20'); px(Math.round(x - 1), Math.round(y - 1), '#d4f6b0'); } }
    } else if (key === 'strawberry') {                             // a low clump of three-part leaves, white flowers, then red berries
      if (s === 0) sprout();
      else {
        [[], [[5, 13], [9, 13], [7, 11]], [[4, 13], [10, 13], [7, 10], [5, 10], [10, 10]], [[3, 13], [11, 13], [7, 9], [4, 10], [11, 10]]][s].forEach(([x, y]) => leaf(x, y));
        if (s === 2) for (const [x, y] of [[4, 8], [11, 8]]) { px(x, y, '#fffaf0'); px(x + 1, y, '#fffaf0'); px(x, y + 1, '#fffaf0'); px(x + 1, y + 1, '#f4d03a'); }
        if (s === 3) for (const [x, y] of [[4.5, 12.4], [10.5, 12.4], [7.5, 13.6], [3, 8.6], [12, 8.6]]) { ddisc(px, x, y, 1.6, 1.8, (xx, yy) => yy > y + .8 ? '#c42538' : '#e2334a', r); px(Math.round(x), Math.round(y - 2), '#3f8a2c'); px(Math.round(x - 1), Math.round(y), '#f6d860'); px(Math.round(x + 1), Math.round(y + 1), '#f6d860'); } }
    } else if (key === 'pumpkin') {                                // creeping vines with big leaves, then a fat orange pumpkin
      if (s === 0) sprout();
      else {
        dline(px, 1, 14, 14, 14, '#4f9d36');
        [[], [[4, 12], [11, 12]], [[3, 12], [7, 9], [12, 12], [10, 7]], [[2, 12], [13, 12], [3, 6], [12, 5]]][s].forEach(([x, y]) => { ddisc(px, x, y, 2.6, 1.8, LG, r); px(x, y, '#2e6b20'); });
        if (s === 2) ddisc(px, 7.5, 13, 2.4, 1.9, ['#b8cc5a', '#a8bc4a'], r);
        if (s === 3) { ddisc(px, 7.5, 10.4, 5.6, 4.4, (x) => x === 5 || x === 8 || x === 11 ? '#c8641a' : x < 7 ? '#f09a3a' : '#e98a2b', r);
          px(6, 7, '#fbc070'); px(5, 8, '#fbc070'); px(7, 5, '#3f6f2a'); px(8, 5, '#3f6f2a'); px(8, 4, '#3f6f2a'); px(9, 3, '#3f6f2a'); } }
    } else if (key === 'spinach') {                                // a rosette of dark, crinkly leaves that grows lush
      const SG = ['#2f7a36', '#38873f', '#276a2e'];
      if (s === 0) { blade(7, 3, 0); blade(8, 2, 0); }
      else [[], [[5, 13, 2.4, 1.7], [10, 13, 2.4, 1.7], [7.5, 11, 2, 2.6]], [[4, 13, 3, 2], [11, 13, 3, 2], [7.5, 9, 2.6, 3.4], [5, 10, 2, 2.8], [10, 10, 2, 2.8]], [[3.5, 12.5, 3.7, 2.5], [12, 12.5, 3.7, 2.5], [7.5, 7.5, 3, 5], [4, 8.5, 2.4, 3.6], [11.5, 8.5, 2.4, 3.6]]][s].forEach(([x, y, rx, ry]) => {
        ddisc(px, x, y, rx, ry, SG, r); dline(px, Math.round(x), Math.round(y - ry + 1), Math.round(x), Math.round(y + ry - 1), '#6cc258'); });
    }
  });
}
CROPS.forEach((c, ci) => { for (let s = 0; s < 4; s++) paintCrop(ci, s); });

// ---- harvested crops (what Jose carries and, in stage 4, sells)
CROPS.forEach(cr => paint('veg_' + cr.key, (px, r) => {
  const key = cr.key;
  if (key === 'turnip') { dline(px, 7, 5, 5, 1, '#4f9d36'); dline(px, 8, 5, 8, 0, '#5db045'); dline(px, 9, 5, 11, 2, '#4f9d36');
    ddisc(px, 7.5, 9.5, 4.4, 3.9, (x, y) => y < 9 ? '#a8479c' : y < 10 ? '#d6b0d2' : '#f1ecf4', r); px(7, 14, '#e8e0ea'); px(8, 14, '#e8e0ea'); }
  else if (key === 'potato') { ddisc(px, 7.5, 9, 5.4, 3.8, ['#c89a5a', '#b88a4c', '#d3a566'], r); for (const [x, y] of [[5, 8], [9, 10], [7, 7], [10, 8]]) px(x, y, '#8a6334'); }
  else if (key === 'cucumber') { for (let i = 0; i <= 12; i++) ddisc(px, 3 + i * .8, 12 - i * .65, 1.7, 1.7, i % 3 ? '#2f7d32' : '#3b9340', r); dline(px, 4, 11, 11, 5, '#7fd06b'); }
  else if (key === 'cabbage') { ddisc(px, 7.5, 8.5, 6.3, 5.8, ['#4f9d36', '#5db045'], r); ddisc(px, 7.5, 8.5, 5, 4.6, ['#9bd873', '#8fd06a', '#a8e07f'], r); dline(px, 7, 4, 7, 13, '#c6efae'); dline(px, 4, 7, 7, 9, '#c6efae'); dline(px, 11, 7, 8, 9, '#c6efae'); }
  else if (key === 'tomato') { ddisc(px, 7.5, 9, 5.2, 4.6, '#d93a2b', r); ddisc(px, 5.5, 7, 1.4, 1.1, '#f58a7a', r); for (const [x, y] of [[7, 4], [6, 5], [8, 5], [7, 5], [9, 4], [5, 4], [7, 3]]) px(x, y, '#3f8a2c'); }
  else if (key === 'corn') { ddisc(px, 7.5, 7.5, 3.1, 6.2, (x, y) => (x + y) % 2 ? '#f0c23a' : '#e3b02a', r); ddisc(px, 4.2, 10.5, 1.6, 4.6, '#5ea34a', r); ddisc(px, 10.8, 10.5, 1.6, 4.6, '#4f9d36', r); dline(px, 7, 14, 7, 12, '#5ea34a'); }
  else if (key === 'onion') { ddisc(px, 7.5, 10, 4.7, 4, (x, y) => y < 8 ? '#e8c46a' : '#d9a441', r); dline(px, 7, 6, 7, 2, '#e8e0b0'); dline(px, 8, 6, 8, 2, '#e8e0b0'); px(7, 1, '#7ab35a'); px(8, 1, '#7ab35a'); px(7, 14, '#c89a5a'); px(8, 14, '#c89a5a'); }
  else if (key === 'carrot') { for (let y = 5; y <= 14; y++) { const half = (14 - y) * .3 + .4; for (let x = Math.round(7.5 - half); x <= Math.round(7.5 + half); x++) px(x, y, (y + x) % 4 === 0 ? '#d9741a' : '#f08a24'); }
    dline(px, 7, 4, 5, 0, '#4f9d36'); dline(px, 8, 4, 8, 0, '#5db045'); dline(px, 9, 4, 11, 1, '#4f9d36'); }
  else if (key === 'pineapple') { ddisc(px, 7.5, 10, 4.3, 4.8, (x, y) => (x + y) % 3 === 0 ? '#d99f1c' : '#efc03a', r); for (const [x, y] of [[6, 8], [9, 9], [7, 11], [10, 12], [5, 12], [8, 14]]) px(x, y, '#a8741a');
    for (const [x1, y1, x0] of [[4, 1, 7], [8, 0, 8], [11, 1, 8], [6, 0, 7], [10, 0, 8]]) dline(px, x0, 5, x1, y1, pick(r, ['#5f9a3a', '#6fae44', '#4f8630'])); }
  else if (key === 'eggplant') { ddisc(px, 7.5, 9.8, 3.5, 5.6, (x, y) => y < 6 ? '#7c52b3' : x < 7 ? '#6b3fa0' : '#52298a', r); px(6, 8, '#b494dc'); px(6, 9, '#b494dc'); px(6, 10, '#a98ad6');
    ddisc(px, 7.5, 4.4, 2.8, 1.5, '#3f8a2c', r); for (const [x, y] of [[7, 2], [8, 2], [8, 1], [9, 1]]) px(x, y, '#3f8a2c'); }
  else if (key === 'sweetpot') { for (let i = 0; i <= 11; i++) ddisc(px, 2.8 + i * .95, 11.6 - i * .5, 3.4 - Math.abs(i - 5) * .38, 3.1 - Math.abs(i - 5) * .34, (x, y) => (x + y) % 4 === 0 ? '#9a4560' : y < 8 + (13 - x) * 0 && (x + y) % 5 === 1 ? '#d27a92' : '#b5536c', r);
    for (const [x, y] of [[6, 8], [7, 8], [9, 6]]) px(x, y, '#e08aa0'); px(14, 5, '#e8d0c0'); px(15, 4, '#e8d0c0'); px(1, 12, '#e8d0c0'); }
  else if (key === 'pepper') { ddisc(px, 7.5, 9.5, 3.9, 4.6, (x) => x < 7 ? '#8fe05a' : '#5db045', r); ddisc(px, 7.5, 13, 2.2, 2.2, '#5db045', r); for (const [x, y] of [[7, 3], [8, 3], [8, 4], [7, 4], [6, 4]]) px(x, y, '#2e6b20');
    px(6, 7, '#d4f6b0'); px(6, 8, '#d4f6b0'); px(6, 9, '#c0ee90'); }
  else if (key === 'strawberry') { ddisc(px, 7.5, 9.8, 4.5, 4.7, (x, y) => y > 12 ? '#b81f30' : y < 8 ? '#e84a5c' : '#e2334a', r); ddisc(px, 7.5, 13.4, 2.2, 1.6, '#c42538', r);
    for (const [x, y] of [[5, 8], [8, 7], [10, 9], [6, 11], [9, 12], [7, 14]]) px(x, y, '#f6d860'); for (const [x0, y0, x1, y1] of [[4, 4, 7, 6], [11, 4, 8, 6], [7, 2, 7, 6], [5, 6, 7, 6], [10, 6, 8, 6]]) dline(px, x0, y0, x1, y1, '#3f8a2c'); }
  else if (key === 'pumpkin') { ddisc(px, 7.5, 9.8, 6.2, 4.7, (x) => x === 4 || x === 7 || x === 11 ? '#c8641a' : x < 7 ? '#f09a3a' : '#e98a2b', r); ddisc(px, 7.5, 9.8, 3.4, 4.7, (x) => x === 7 ? '#c8641a' : '#f5a448', r);
    px(5, 7, '#fbc070'); px(5, 8, '#fbc070'); for (const [x, y] of [[7, 5], [8, 5], [8, 4], [9, 3], [8, 3]]) px(x, y, '#3f6f2a'); }
  else if (key === 'spinach') { for (const [x, y, rx, ry] of [[4.8, 8.5, 3.1, 5], [10.6, 8.5, 3.1, 5], [7.5, 7, 3.1, 5.6]]) { ddisc(px, x, y, rx, ry, ['#2f7a36', '#38873f', '#276a2e'], r); dline(px, Math.round(x), Math.round(y - ry + 1), Math.round(x), Math.round(y + ry - 1), '#6cc258'); }
    for (const [x, y] of [[7, 13], [8, 13], [7, 14], [8, 14], [6, 14], [9, 14]]) px(x, y, '#a8c86a'); }
}));

// ---- seed packets: cream paper with a coloured window for each crop
const SEEDC = { turnip: '#a8479c', potato: '#c89a5a', cucumber: '#2f7d32', cabbage: '#8fd06a', tomato: '#d93a2b', corn: '#f0c23a', onion: '#d9a441', carrot: '#f08a24',
  pineapple: '#e0a72c', eggplant: '#6b3fa0', sweetpot: '#b5536c', pepper: '#5db045', strawberry: '#e2334a', pumpkin: '#e98a2b', spinach: '#2f7a36' };
CROPS.forEach(cr => paint('seed_' + cr.key, (px, r) => {
  for (let y = 2; y <= 14; y++) for (let x = 4; x <= 11; x++) px(x, y, (x === 4 || x === 11 || y === 14) ? '#9a8a68' : '#e8dcc0');
  for (let x = 4; x <= 11; x++) { px(x, 2, '#9a8a68'); px(x, 3, '#c9bb98'); }
  for (let y = 5; y <= 9; y++) for (let x = 6; x <= 9; x++) px(x, y, SEEDC[cr.key]);
  px(6, 5, '#ffffff'); px(5, 12, '#6b4420'); px(7, 12, '#6b4420'); px(9, 12, '#6b4420'); px(6, 11, '#8a5a2b'); px(8, 11, '#8a5a2b'); px(10, 11, '#8a5a2b');
}));

// ---- tools
paint('hoe', px => {
  for (let k = 0; k < 10; k++) { px(2 + k, 14 - k, '#8a5a2b'); px(3 + k, 14 - k, '#6b4420'); }
  for (const [x, y] of [[8, 3], [9, 2], [10, 2], [11, 2], [12, 2], [12, 3], [12, 4], [12, 5], [11, 3]]) px(x, y, '#b4bcc6');
  for (const [x, y] of [[8, 4], [12, 6], [11, 4], [10, 3]]) px(x, y, '#7e8792');
  px(9, 3, '#d8dee6'); px(10, 2, '#d8dee6');
});
paint('can', px => {
  for (let y = 6; y < 14; y++) for (let x = 3; x < 11; x++) px(x, y, x < 5 ? '#7da0c8' : x > 8 ? '#4d6f96' : '#5f84ae');
  for (let x = 3; x < 11; x++) { px(x, 5, '#8fb0d4'); px(x, 14, '#3d5a7e'); }
  dline(px, 11, 10, 14, 5, '#5f84ae'); dline(px, 11, 11, 14, 6, '#4d6f96');
  for (const [x, y] of [[13, 4], [14, 4], [15, 4], [15, 5], [14, 3]]) px(x, y, '#3d5a7e');
  for (let y = 6; y < 12; y++) px(2, y, '#6b4420'); px(3, 5, '#6b4420'); px(3, 12, '#6b4420'); px(1, 7, '#6b4420'); px(1, 10, '#6b4420');
  px(15, 8, '#6a9cf0'); px(14, 10, '#6a9cf0'); px(15, 12, '#6a9cf0');
});

// ---- soil and bed blocks
paint('farmDry', (px, r) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const g = y % 4; px(x, y, g < 2 ? pick(r, ['#8e5f3a', '#9a6a44', '#865734']) : pick(r, ['#5e3a22', '#68422a', '#573520'])); } });
paint('farmWet', (px, r) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const g = y % 4; px(x, y, g < 2 ? pick(r, ['#5a3a26', '#623f2a', '#533423']) : pick(r, ['#33201a', '#3a251c', '#2c1b14'])); } });
// The bed is drawn from boxes (see emitShape): four legs, a wooden frame with a white mattress, a pillow at the head (north end) and a red blanket over the rest.
// bedTop is the whole bed seen from above; every box cuts its own part out of it, so the pillow sits at the top of the picture (north) and the blanket below it.
paint('bedTop', (px, r) => {
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    let c;
    if (y < 6) c = (x >= 1 && x <= 14 && y >= 1) ? ((x === 1 || x === 14 || y === 5) ? '#d9d4c4' : pick(r, ['#f6f3ea', '#f0ece0', '#f6f3ea'])) : pick(r, ['#e8e3d6', '#e2ddce']);   // pillow on its mattress edge
    else if (y < 8) c = y === 7 ? '#d6d0c0' : pick(r, ['#f2eee4', '#e8e3d6']);                                                                                                         // sheet folded back over the blanket
    else c = (x === 0 || x === 15 || y === 15) ? '#8e2f27' : (y === 11 || y === 13) ? '#c75a4e' : pick(r, ['#b0392f', '#a63229', '#b8443a']);                                         // red blanket
    px(x, y, c); }
});
// bedSide is the bed seen from the side, by height: rows 7-8 the blanket, rows 9-10 the mattress, rows 11-12 the wooden frame
paint('bedSide', (px, r) => {
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { let c;
    if (y < 7) c = pick(r, ['#b0392f', '#a63229', '#b8443a']); else if (y === 7) c = '#c75a4e'; else if (y === 8) c = '#8e2f27';
    else if (y < 11) c = y === 10 ? '#d6d0c0' : pick(r, ['#f2eee4', '#e8e3d6']);
    else { c = pick(r, ['#b08850', '#a8804a', '#b88f58']); if (y === 12) c = '#7a5a30'; else if (x === 4 || x === 11) c = '#86643a'; }
    px(x, y, c); }
});
paint('bedPillow', (px, r) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) px(x, y, y === 15 ? '#d9d4c4' : pick(r, ['#f6f3ea', '#f0ece0', '#f6f3ea'])); });
paint('bedIcon', (px, r) => {                                                     // the bed in the hotbar: seen from the side, head board on the left
  const box = (x0, y0, x1, y1, f) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) px(x, y, f(x, y)); }, wood = () => pick(r, ['#b08850', '#a8804a', '#b88f58']);
  box(1, 12, 2, 14, () => '#8a5a2b'); box(13, 12, 14, 14, () => '#8a5a2b');                 // legs
  box(1, 10, 14, 11, (x, y) => y === 11 ? '#7a5a30' : wood());                                // frame
  box(2, 8, 14, 9, (x, y) => y === 9 ? '#d6d0c0' : '#f2eee4');                                // mattress
  box(7, 6, 14, 7, (x, y) => y === 6 ? '#c75a4e' : '#a63229');                                // blanket
  box(3, 6, 6, 7, (x, y) => y === 6 ? '#ffffff' : '#ece8dc');                                 // pillow
  box(1, 4, 2, 11, (x, y) => x === 1 ? '#c8a46c' : '#8a5a2b');                                // head board
});
