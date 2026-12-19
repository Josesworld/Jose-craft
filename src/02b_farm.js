
// ------------------------------------------------------------------ stage 2: farming data and pictures
// New blocks, tools, seeds, crops and all their little pictures. The farming rules are in 05b_farm.js.
Object.assign(B, { BED: 18, FARM_DRY: 19, FARM_WET: 20, CROP: 21 });
const HOE = 110, CAN = 111, SEED0 = 120, VEG0 = 130;
const CAN_MAX = 20;   // a standard watering can holds 20 splashes (better cans come with tool levels in stage 3)
// Numbers from the 2D game. The season and the prices are only recorded for now: stage 4 uses them.
const CROPS = [
  { key: 'turnip',   name: 'Turnip',   season: 'spring', seedPrice: 120, days: 4,  regrow: 0, sell: 60 },
  { key: 'potato',   name: 'Potato',   season: 'spring', seedPrice: 150, days: 7,  regrow: 0, sell: 80 },
  { key: 'cucumber', name: 'Cucumber', season: 'spring', seedPrice: 200, days: 9,  regrow: 5, sell: 60 },
  { key: 'cabbage',  name: 'Cabbage',  season: 'spring', seedPrice: 500, days: 14, regrow: 0, sell: 250 },
  { key: 'tomato',   name: 'Tomato',   season: 'summer', seedPrice: 200, days: 9,  regrow: 3, sell: 60 },
  { key: 'corn',     name: 'Corn',     season: 'summer', seedPrice: 300, days: 14, regrow: 3, sell: 100 },
  { key: 'onion',    name: 'Onion',    season: 'summer', seedPrice: 150, days: 7,  regrow: 0, sell: 80 },
  { key: 'carrot',   name: 'Carrot',   season: 'autumn', seedPrice: 300, days: 7,  regrow: 0, sell: 120 }];
const cropTileName = (ci, s) => 'crop_' + CROPS[ci].key + '_' + s;

def(B.BED, 'Bed', ['bedTop', 'planks', 'bedSide'], { hard: .6, sound: 'wood' });
def(B.FARM_DRY, 'Tilled soil', ['farmDry', 'dirt', 'dirt'], { hard: .5, drop: B.DIRT });
def(B.FARM_WET, 'Watered soil', ['farmWet', 'dirt', 'dirt'], { hard: .5, drop: B.DIRT });
def(B.CROP, 'Crop', ['crop_turnip_3', 'crop_turnip_3', 'crop_turnip_3'], { solid: false, opaque: false, cross: true, hard: .05, drop: 0, sound: 'leaves' });
ITEMS[HOE] = { name: 'Hoe', tile: 'hoe', max: 1 };
ITEMS[CAN] = { name: 'Watering can', tile: 'can', max: 1 };
CROPS.forEach((cr, ci) => {
  ITEMS[SEED0 + ci] = { name: cr.name + ' seeds', tile: 'seed_' + cr.key };
  ITEMS[VEG0 + ci] = { name: cr.name, tile: 'veg_' + cr.key };
  for (let s = 0; s < 4; s++) { const n = ci * 4 + s; T[cropTileName(ci, s)] = [n % 16, 4 + (n >> 4)]; }   // atlas rows 4 and 5: four growth pictures per crop
  T['seed_' + cr.key] = [ci, 6]; T['veg_' + cr.key] = [8 + ci, 6];                                          // row 6: seed packets, then harvested crops
});
['hoe', 'can', 'farmDry', 'farmWet', 'bedTop', 'bedSide'].forEach((n, i) => T[n] = [i, 7]);               // row 7: tools, soil, bed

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
}));

// ---- seed packets: cream paper with a coloured window for each crop
const SEEDC = { turnip: '#a8479c', potato: '#c89a5a', cucumber: '#2f7d32', cabbage: '#8fd06a', tomato: '#d93a2b', corn: '#f0c23a', onion: '#d9a441', carrot: '#f08a24' };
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
paint('bedTop', (px, r) => {
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) px(x, y, (x === 0 || x === 15 || y === 15) ? '#7a2a24' : y < 6 ? pick(r, ['#f2eee4', '#e8e3d6']) : (y === 6 ? '#f2eee4' : pick(r, ['#b0392f', '#a63229', '#b8443a'])));
  for (let x = 2; x < 14; x++) { px(x, 1, '#d6d0c0'); } for (let y = 9; y < 15; y += 3) for (let x = 1; x < 15; x++) px(x, y, '#c75a4e');
});
paint('bedSide', (px, r) => {
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { let c;
    if (y < 5) c = pick(r, ['#b0392f', '#a63229', '#b8443a']); else if (y === 5) c = '#7a2a24'; else if (y < 8) c = pick(r, ['#f2eee4', '#e8e3d6']);
    else { const seam = ((y >> 2) % 2) ? 6 : 13; c = pick(r, ['#b08850', '#a8804a', '#b88f58']); if (y % 4 === 3) c = '#7a5a30'; else if (x === seam) c = '#86643a'; }
    px(x, y, c); }
});
