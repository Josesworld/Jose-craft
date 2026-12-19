(() => {
'use strict';
// Jose's Hideout 3D - stage 1. Everything is drawn by code: no image files.
const $ = id => document.getElementById(id);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const norm = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function hash2(x, z, s) { let h = Math.imul(x | 0, 374761393) + Math.imul(z | 0, 668265263) + Math.imul(s | 0, 1442695041) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; }
function vnoise(x, z, s) { const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi, u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  return lerp(lerp(hash2(xi, zi, s), hash2(xi + 1, zi, s), u), lerp(hash2(xi, zi + 1, s), hash2(xi + 1, zi + 1, s), u), v); }
function fbm(x, z, s, oct) { let t = 0, a = .5, f = 1, n = 0; for (let i = 0; i < oct; i++) { t += a * vnoise(x * f, z * f, s + i * 101); n += a; a *= .5; f *= 2; } return t / n; }

// ------------------------------------------------------------------ blocks
const B = { AIR: 0, GRASS: 1, DIRT: 2, STONE: 3, SAND: 4, WATER: 5, LOG: 6, LEAVES: 7, PLANKS: 8, MUD: 9, SPROUT: 10, COAL_ORE: 11, COPPER_ORE: 12, SAPLING: 13, BEDROCK: 14, TALLGRASS: 15, FLOWER: 16, OUT: 17 };
const COAL = 101;
const BD = [];
function def(id, name, tiles, o) { BD[id] = Object.assign({ id, name, tiles: tiles ? (typeof tiles === 'string' ? [tiles, tiles, tiles] : tiles) : null, solid: true, opaque: true, cross: false, hard: 1, drop: id, sound: 'dirt' }, o || {}); }
def(B.AIR, 'Air', null, { solid: false, opaque: false, hard: -1, drop: 0 });
def(B.GRASS, 'Grass', ['grassTop', 'dirt', 'grassSide'], { hard: .6, drop: B.DIRT, sound: 'grass' });
def(B.DIRT, 'Dirt', 'dirt', { hard: .5 });
def(B.STONE, 'Stone', 'stone', { hard: 2.2, sound: 'stone' });
def(B.SAND, 'Sand', 'sand', { hard: .5, sound: 'sand' });
def(B.WATER, 'Water', 'water', { solid: false, opaque: false, hard: -1, drop: 0 });
def(B.LOG, 'Log', ['logTop', 'logTop', 'logSide'], { hard: 1.8, sound: 'wood' });
def(B.LEAVES, 'Leaves', 'leaves', { hard: .25, drop: 0, sound: 'leaves' });
def(B.PLANKS, 'Planks', 'planks', { hard: 1.4, sound: 'wood' });
def(B.MUD, 'Mud', 'mud', { hard: .45, sound: 'mud' });
def(B.SPROUT, 'Sprouting mud', ['sproutTop', 'mud', 'sproutSide'], { hard: .45, drop: B.MUD, sound: 'mud' });
def(B.COAL_ORE, 'Coal ore', 'coalOre', { hard: 2.6, drop: COAL, sound: 'stone' });
def(B.COPPER_ORE, 'Copper ore', 'copperOre', { hard: 2.8, sound: 'stone' });
def(B.SAPLING, 'Sapling', 'sapling', { solid: false, opaque: false, cross: true, hard: .05, sound: 'leaves' });
def(B.BEDROCK, 'Bedrock', 'bedrock', { hard: -1, drop: 0, sound: 'stone' });
def(B.TALLGRASS, 'Long grass', 'tallgrass', { solid: false, opaque: false, cross: true, hard: .05, drop: 0, sound: 'leaves' });
def(B.FLOWER, 'Buttercup', 'flower', { solid: false, opaque: false, cross: true, hard: .05, sound: 'leaves' });
def(B.OUT, 'Edge', null, { hard: -1, drop: 0 });
const ITEMS = { [COAL]: { name: 'Coal', tile: 'coal' } };
const itemName = id => id >= 100 ? ITEMS[id].name : BD[id].name;
const placeable = id => id < 100 && id !== B.WATER && id !== B.OUT && id !== B.AIR && id !== B.CROP && id !== B.FARM_DRY && id !== B.FARM_WET && !BD[id].noPlace;

// ------------------------------------------------------------------ texture atlas (16x16 pixel tiles)
const TS = 16, AT = 32, TU = 1 / AT, EPS = .0006;       // the atlas is 32 x 32 tiles (512 px) since stage 5; the original pictures stay in rows 0-11 of the first 16 columns
const T = {};
['grassTop', 'grassSide', 'dirt', 'stone', 'sand', 'water', 'logSide', 'logTop', 'leaves', 'planks', 'mud', 'sproutTop', 'sproutSide', 'coalOre', 'copperOre', 'bedrock'].forEach((n, i) => T[n] = [i, 0]);
['sapling', 'tallgrass', 'flower', 'coal', 'white', 'black', 'sun', 'moon', 'sea'].forEach((n, i) => T[n] = [i, 1]);
['crack0', 'crack1', 'crack2', 'crack3', 'crack4'].forEach((n, i) => T[n] = [i, 2]);
['face', 'headSideA', 'headSideB', 'headBack', 'hair', 'beard', 'torsoFront', 'torsoBack', 'plaid', 'sleeve', 'skin', 'leg', 'jeans', 'boot', 'straw', 'hatSide'].forEach((n, i) => T[n] = [i, 3]);
const atlas = document.createElement('canvas'); atlas.width = atlas.height = TS * AT;
const actx = atlas.getContext('2d');
const hex = c => { const n = parseInt(c.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
function paint(name, fn) {
  const [tx, ty] = T[name], img = actx.createImageData(TS, TS), d = img.data, r = mulberry32(tx * 131 + ty * 1031 + 17);
  const px = (x, y, c, a) => { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= TS || y >= TS) return; if (typeof c === 'string') c = hex(c); const i = (y * TS + x) * 4; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = a == null ? 255 : a; };
  fn(px, r); actx.putImageData(img, tx * TS, ty * TS);
}
const pick = (r, a) => a[Math.floor(r() * a.length)];
const speckle = (px, r, cols, a) => { for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) px(x, y, pick(r, cols), a); };
const fill = (px, c) => { for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) px(x, y, c); };
const GREENS = ['#5fa83a', '#6cb844', '#579c34', '#74c04c', '#4f9230', '#65b03f'];
const DIRTS = ['#8a5a36', '#7a4e2e', '#96643e', '#6e4528', '#a06e46', '#845532'];
const STONES = ['#8b8b8b', '#7e7e7e', '#969696', '#737373', '#8f8f8f'];
const MUDS = ['#4a3324', '#55392a', '#3f2b1e', '#5c4030', '#4f3626'];
paint('grassTop', (px, r) => speckle(px, r, GREENS));
paint('dirt', (px, r) => { speckle(px, r, DIRTS); for (let i = 0; i < 10; i++) px(r() * 16, r() * 16, '#5e3a22'); });
paint('grassSide', (px, r) => { speckle(px, r, DIRTS); for (let x = 0; x < 16; x++) { const h = 3 + (r() * 3 | 0); for (let y = 0; y < h; y++) px(x, y, pick(r, GREENS)); } });
paint('stone', (px, r) => { speckle(px, r, STONES); for (let i = 0; i < 5; i++) { let x = r() * 16 | 0, y = r() * 16 | 0; for (let k = 0; k < 4; k++) { px(x, y, '#666666'); x += r() < .5 ? 1 : 0; y += r() < .5 ? 1 : 0; } } });
paint('sand', (px, r) => speckle(px, r, ['#e3d39a', '#dccb8f', '#ead9a4', '#d4c285']));
paint('water', (px, r) => { speckle(px, r, ['#3f76e4', '#3a6fd8', '#4580e8'], 190); for (let i = 0; i < 6; i++) { const y = r() * 16 | 0, x = r() * 12 | 0; for (let k = 0; k < 4; k++) px(x + k, y, '#6a9cf0', 200); } });
paint('logSide', (px, r) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const s = (x + ((y >> 2) & 1)) % 4; px(x, y, s === 0 ? '#4e3520' : s === 2 ? '#7d5934' : pick(r, ['#6b4a2b', '#634427'])); } });
paint('logTop', (px) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5)); px(x, y, d > 6.5 ? '#5b3f24' : (Math.floor(d) % 2 ? '#a8824e' : '#c09a62')); } });
paint('leaves', (px, r) => { speckle(px, r, ['#3d8a2c', '#357a26', '#46993a', '#2e6b20', '#4a9e3c']); for (let i = 0; i < 14; i++) px(r() * 16, r() * 16, '#25561a'); });
paint('planks', (px, r) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const seam = ((y >> 2) % 2) ? 6 : 13; let c = pick(r, ['#b08850', '#a8804a', '#b88f58']); if (y % 4 === 3) c = '#7a5a30'; else if (x === seam) c = '#86643a'; px(x, y, c); } });
paint('mud', (px, r) => { speckle(px, r, MUDS); for (let i = 0; i < 8; i++) px(r() * 16, r() * 16, '#7a5a44'); });
paint('sproutTop', (px, r) => { speckle(px, r, MUDS); for (let i = 0; i < 70; i++) px(r() * 16, r() * 16, pick(r, GREENS)); });
paint('sproutSide', (px, r) => { speckle(px, r, MUDS); for (let x = 0; x < 16; x++) { if (r() < .6) px(x, 0, pick(r, GREENS)); if (r() < .3) px(x, 1, pick(r, GREENS)); } });
const oreTile = (name, c) => paint(name, (px, r) => { speckle(px, r, STONES); for (let i = 0; i < 5; i++) { const x = 1 + r() * 13 | 0, y = 1 + r() * 13 | 0; px(x, y, c[0]); px(x + 1, y, c[1]); px(x, y + 1, c[1]); if (r() < .6) px(x + 1, y + 1, c[0]); } });
oreTile('coalOre', ['#1c1c1c', '#2e2e2e']);
oreTile('copperOre', ['#d07a3e', '#4aa58a']);
paint('bedrock', (px, r) => speckle(px, r, ['#3a3a3a', '#555555', '#222222', '#666666']));
paint('sapling', (px, r) => { for (let y = 8; y < 16; y++) px(7, y, '#5b3f24'); px(8, 12, '#5b3f24'); const L = ['#3d8a2c', '#4a9e3c', '#2e6b20'];
  [[7, 3], [6, 4], [7, 4], [8, 4], [5, 5], [6, 5], [7, 5], [8, 5], [9, 5], [6, 6], [7, 6], [8, 6], [4, 7], [5, 7], [9, 7], [10, 7], [9, 9], [10, 9], [11, 9], [10, 10], [4, 10], [5, 10], [3, 10], [4, 11]].forEach(([x, y]) => px(x, y, pick(r, L))); });
paint('tallgrass', (px, r) => { for (let b = 0; b < 7; b++) { let x = 1 + r() * 14 | 0; const h = 6 + r() * 9 | 0; for (let k = 0; k < h; k++) { px(x, 15 - k, pick(r, GREENS)); if (r() < .25) x += r() < .5 ? 1 : -1; } } });
paint('flower', (px) => { for (let y = 7; y < 16; y++) px(8, y, '#3f8a2c'); [[7, 12], [6, 11], [9, 13], [10, 12]].forEach(([x, y]) => px(x, y, '#4f9e3c'));
  [[8, 3], [7, 4], [9, 4], [6, 5], [10, 5], [7, 6], [9, 6], [8, 7]].forEach(([x, y]) => px(x, y, '#f4d03a')); [[7, 5], [8, 5], [9, 5], [8, 4], [8, 6]].forEach(([x, y]) => px(x, y, '#f6a623')); });
paint('coal', (px, r) => { for (let y = 4; y < 13; y++) for (let x = 3; x < 13; x++) if (Math.hypot(x - 7.5, (y - 8.5) * 1.2) < 4.6 + r() * .8) px(x, y, pick(r, ['#1c1c1c', '#2a2a2a', '#353535', '#121212'])); px(6, 6, '#5a5a5a'); px(7, 6, '#4a4a4a'); });
paint('white', px => fill(px, '#ffffff'));
paint('black', px => fill(px, '#141414'));
paint('sun', px => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const d = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5)); if (d < 7.6) px(x, y, d < 4.5 ? '#fff8d0' : d < 6.5 ? '#ffe680' : '#ffd24a'); } });
paint('moon', (px, r) => { for (let y = 2; y < 14; y++) for (let x = 2; x < 14; x++) px(x, y, pick(r, ['#e8eef8', '#dfe6f2', '#f2f5fb'])); [[5, 5], [6, 5], [5, 6], [9, 9], [10, 9], [9, 10], [10, 10], [10, 4]].forEach(([x, y]) => px(x, y, '#b8c2d4')); });
paint('sea', px => fill(px, '#2f63c0'));
for (let s = 0; s < 5; s++) paint('crack' + s, (px, r) => { const n = 7 + s * 10; let x = 8, y = 8; for (let i = 0; i < n; i++) { px(x, y, '#000000', 160); const d = r() * 4 | 0; x = clamp(x + [1, -1, 0, 0][d], 0, 15); y = clamp(y + [0, 0, 1, -1][d], 0, 15); if (r() < .12) { x = r() * 16 | 0; y = r() * 16 | 0; } } });

// Jose, from the 2D game: full beard, straw hat, red plaid shirt with braces, work jeans, brown boots
const SK = ['#e0ae84', '#c48f66', '#f2cba6'], HR = '#5a3b26', HRD = '#3f2818', PL = ['#a23b32', '#7d2a25', '#c75a4e', '#5e1f1b'], BR = '#3a2a1e', JN = ['#3d4f73', '#2c3a57', '#566b99'], BT = ['#4a3020', '#2e1c10'], HT = ['#8a5a2b', '#6b4420', '#b9824a'];
const hairC = r => r() < .3 ? HRD : HR;
const plaidC = (x, y) => { const a = x % 8 < 2, b = y % 8 < 2; if (a && b) return PL[3]; if (a || b) return PL[1]; if (x % 8 === 5 || y % 8 === 5) return PL[2]; return PL[0]; };
paint('face', (px, r) => { fill(px, SK[0]);
  for (let y = 0; y < 4; y++) for (let x = 0; x < 16; x++) px(x, y, hairC(r));
  for (let y = 4; y < 9; y++) { px(0, y, HR); px(15, y, HR); if (y > 6) { px(1, y, HR); px(14, y, HR); } }
  for (let x = 3; x < 7; x++) px(x, 5, HRD); for (let x = 9; x < 13; x++) px(x, 5, HRD);
  [[3, 6], [4, 6], [5, 6], [3, 7], [4, 7], [5, 7], [10, 6], [11, 6], [12, 6], [10, 7], [11, 7], [12, 7]].forEach(([x, y]) => px(x, y, '#f4f0e8'));
  [[4, 6], [4, 7], [11, 6], [11, 7]].forEach(([x, y]) => px(x, y, '#2a1c12'));
  [[7, 8], [8, 8], [7, 9], [8, 9]].forEach(([x, y]) => px(x, y, SK[1]));
  for (let y = 9; y < 16; y++) for (let x = 0; x < 16; x++) { if (y === 9 && x > 3 && x < 12) continue; px(x, y, hairC(r)); }
  for (let x = 4; x < 12; x++) px(x, 10, HRD);
  for (let x = 6; x < 10; x++) { px(x, 11, '#c46a58'); px(x, 12, '#7a3a30'); } });
const headSide = (name, flip) => paint(name, (px, r) => { const P = (x, y, c) => px(flip ? 15 - x : x, y, c); fill(px, SK[0]);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (y < 4 || (x >= 10 && y < 12)) P(x, y, hairC(r));
  for (let y = 9; y < 16; y++) for (let x = 0; x < 10; x++) P(x, y, hairC(r));
  for (let y = 4; y < 9; y++) for (let x = 7; x < 10; x++) P(x, y, HR);
  P(5, 6, SK[1]); P(5, 7, SK[1]); P(6, 7, SK[1]); });
headSide('headSideA', false); headSide('headSideB', true);
paint('headBack', (px, r) => speckle(px, r, [HR, HR, HRD]));
paint('hair', (px, r) => speckle(px, r, [HR, HR, HRD]));
paint('beard', (px, r) => speckle(px, r, [HR, HRD]));
const belt = px => { for (let x = 0; x < 16; x++) { px(x, 14, BT[1]); px(x, 15, BT[1]); } [[7, 14], [8, 14], [7, 15], [8, 15]].forEach(([x, y]) => px(x, y, '#d0b060')); };
paint('torsoFront', px => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) px(x, y, plaidC(x, y)); for (let y = 0; y < 14; y++) [3, 4, 11, 12].forEach(x => px(x, y, BR)); [3, 7, 11].forEach(y => px(8, y, '#e8dcc8')); belt(px); });
paint('torsoBack', px => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) px(x, y, plaidC(x, y)); for (let y = 0; y < 14; y++) { const a = Math.round(2 + y * .45); px(a, y, BR); px(a + 1, y, BR); px(14 - a, y, BR); px(13 - a, y, BR); } belt(px); });
paint('plaid', px => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) px(x, y, plaidC(x, y)); });
paint('sleeve', px => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) px(x, y, y < 11 ? plaidC(x * 2, y) : y === 11 ? PL[3] : SK[(x + y) % 3 ? 0 : 2]); });
paint('skin', (px, r) => speckle(px, r, [SK[0], SK[0], SK[2]]));
paint('leg', (px, r) => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) px(x, y, y < 12 ? (x === 7 ? JN[1] : pick(r, [JN[0], JN[0], JN[2]])) : y === 15 ? BT[1] : BT[0]); });
paint('jeans', (px, r) => speckle(px, r, [JN[0], JN[0], JN[1], JN[2]]));
paint('boot', (px, r) => speckle(px, r, [BT[0], BT[0], BT[1]]));
const strawC = (x, y) => (x + y) % 4 === 0 ? HT[1] : (x - y + 16) % 4 === 0 ? HT[2] : HT[0];
paint('straw', px => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) px(x, y, strawC(x, y)); });
paint('hatSide', px => { for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) px(x, y, y >= 10 ? '#3a2a1e' : strawC(x, y)); });

// little isometric pictures of items for the hotbar
const iconCache = {};
const itemTile = (id, lvl) => { const I = ITEMS[id]; return lvl > 0 && I.tileL ? I.tileL[Math.min(lvl, I.tileL.length - 1)] : lvl > 0 && I.tileC ? I.tileC : I.tile; };      // a tool's picture depends on its level
function icon(id, lvl) {
  const key = id + '_' + (lvl > 0 ? lvl : 0);
  if (iconCache[key]) return iconCache[key];
  const c = document.createElement('canvas'); c.width = c.height = 48; const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
  const draw = (n, a, b, cc, dd, e, f, shade) => { const [tx, ty] = T[n]; x.setTransform(a, b, cc, dd, e, f); x.drawImage(atlas, tx * 16, ty * 16, 16, 16, 0, 0, 16, 16); if (shade) { x.fillStyle = 'rgba(0,0,0,' + shade + ')'; x.fillRect(0, 0, 16, 16); } };
  const flat = id >= 100 ? itemTile(id, lvl) : BD[id].cross ? BD[id].tiles[0] : BD[id].icon;       // flat pictures: items, plants, torch, fence
  if (flat) draw(flat, 2.6, 0, 0, 2.6, 3, 3, 0);
  else { const t = BD[id].tiles, k = 1 / 16; draw(t[0], 20 * k, 10 * k, -20 * k, 10 * k, 24, 4, 0); draw(t[2], 20 * k, 10 * k, 0, 22 * k, 4, 14, .18); draw(t[2], 20 * k, -10 * k, 0, 22 * k, 24, 24, .34); }
  return iconCache[key] = c.toDataURL();
}
