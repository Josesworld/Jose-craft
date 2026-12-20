// ------------------------------------------------------------------ stage 8: the east island, the town and Palm Street (data and pictures)
// New blocks (ids 45 to 91), their pictures (atlas rows 21 to 25) and the sign sheet (a second picture, 1024 x 1024, for shop names and house plates).
// The world is built in 03b_town.js, the rules are in 05i_town.js, the shapes of the thin blocks are in 04_gl.js.
Object.assign(B, { TARMAC: 45, ROAD_X: 46, ROAD_Z: 47, PAVING: 48,
  PINK: 49, MINT: 50, YELLOW: 51, SKY: 52, LILAC: 53, PEACH: 54, CREAM: 55, CORAL: 56, BRICK: 57, STONEBRICK: 58,
  P_GREEN: 59, P_RED: 60, P_NAVY: 61, P_GREY: 62, P_BLACK: 63, P_ORANGE: 64, P_WHITE: 65,
  ROOF_RED: 66, ROOF_SLATE: 67, ROOF_TERRA: 68, GLASS: 69, STAINED: 70, PALM_LOG: 71, PALM_LEAF: 72,
  CHAIN: 73, POLE: 74, HOOP: 75, LAMP: 76, COURT: 77, CHECKER: 78, CARPET: 79, COUNTER: 80, SHELF: 81,
  CHROME: 82, TYRE: 83, SEAT: 84, CAR_PINK: 85, CAR_LILAC: 86, CAR_CREAM: 87, AWN_RED: 88, AWN_GREEN: 89, AWN_BLUE: 90, DOORMAT_FLOOR: 91 });

// ---- pictures. Names in the order they sit in the atlas (row 21 first, 32 to a row).
const TOWN_TILES = ['tarmac', 'roadX', 'roadZ', 'paving', 'pink', 'mint', 'yellow', 'sky', 'lilac', 'peach', 'cream', 'coral', 'brick', 'stoneBrick',
  'pGreen', 'pRed', 'pNavy', 'pGrey', 'pBlack', 'pOrange', 'pWhite', 'roofRed', 'roofSlate', 'roofTerra', 'glass', 'stained', 'palmSide', 'palmTop', 'palmLeaf',
  'chain', 'pole', 'lampOn', 'hoopBoard', 'hoopRim', 'court', 'checker', 'carpet', 'counterTop', 'counterSide', 'shelf', 'chrome', 'tyre', 'tyreHub', 'seat',
  'carPink', 'carLilac', 'carCream', 'awnRed', 'awnGreen', 'awnBlue', 'doorMat', 'grave', 'lampIcon', 'hoopIcon', 'chainIcon', 'poleIcon'];
TOWN_TILES.forEach((n, i) => T[n] = [i % AT, 21 + Math.floor(i / AT)]);
const c3 = (c, k) => [clamp(c[0] + k, 0, 255), clamp(c[1] + k, 0, 255), clamp(c[2] + k, 0, 255)];
const stucco = (name, base) => paint(name, (px, r) => { const c = hex(base); for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) { const v = r(); px(x, y, c3(c, v < .12 ? -14 : v > .9 ? 10 : Math.round((r() - .5) * 6))); } });
const TILE_ART = {
  tarmac: (px, r) => { for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) { const v = r(); px(x, y, c3([66, 68, 74], v < .1 ? -12 : v > .93 ? 22 : Math.round((r() - .5) * 8))); } },
  roadX: (px, r) => { TILE_ART.tarmac(px, r); for (let x = 2; x < 14; x++) for (let y = 7; y <= 8; y++) px(x, y, '#e8c53a'); },
  roadZ: (px, r) => { TILE_ART.tarmac(px, r); for (let y = 2; y < 14; y++) for (let x = 7; x <= 8; x++) px(x, y, '#e8c53a'); },
  paving: (px, r) => { for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) { const edge = x % 8 === 0 || y % 8 === 0; px(x, y, edge ? [150, 152, 156] : c3([196, 198, 202], Math.round((r() - .5) * 8))); } },
  brick: (px, r) => { for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) { const row = y >> 2, off = (row & 1) * 4, m = (y & 3) === 3 || ((x + off) & 7) === 7; px(x, y, m ? [196, 184, 168] : c3([168, 74, 58], Math.round((r() - .5) * 20))); } },
  stoneBrick: (px, r) => { for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) { const row = y >> 3, off = (row & 1) * 4, m = (y & 7) === 7 || ((x + off) & 7) === 7; px(x, y, m ? [96, 98, 104] : c3([150, 152, 158], Math.round((r() - .5) * 16))); } },
  roofRed: (px, r) => roofArt(px, r, [176, 64, 48], [120, 40, 32]), roofSlate: (px, r) => roofArt(px, r, [86, 98, 116], [52, 60, 74]), roofTerra: (px, r) => roofArt(px, r, [214, 120, 64], [150, 76, 40]),
  glass: px => { for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) { const frame = x < 2 || y < 2 || x > 13 || y > 13 || x === 7 || x === 8 || y === 7 || y === 8; if (frame) px(x, y, [250, 248, 240]);
    else if ((x + y) % 7 === 0 && x < 7 && y < 7) px(x, y, [196, 226, 246]); } },                     // a white frame with a cross; the panes are holes (see-through), with a glint
  stained: (px, r) => { const cols = ['#c0392b', '#2e6fd0', '#e0b020', '#2fa05a', '#8a3fc0']; for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) { const lead = x % 4 === 0 || y % 4 === 0; px(x, y, lead ? [40, 40, 52] : hex(cols[((x >> 2) * 3 + (y >> 2) * 2) % 5])); } },
  palmSide: (px, r) => { for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) { const ring = y % 4 === 0; px(x, y, ring ? [120, 92, 60] : c3([164, 130, 88], Math.round((r() - .5) * 14) + (x % 5 === 0 ? -10 : 0))); } },
  palmTop: (px, r) => { for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) { const d = Math.hypot(x - 7.5, y - 7.5); px(x, y, d % 4 < 1.2 ? [130, 100, 66] : [172, 138, 94]); } },
  palmLeaf: (px, r) => { for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) { const rib = x === 7 || x === 8, bladeGap = !rib && ((x * 3 + y * 5) % 11 < 3 && y > 1 && y < 14 && (y % 4 !== 0)); if (bladeGap) continue; px(x, y, rib ? [88, 120, 40] : c3([56, 148, 60], Math.round((r() - .5) * 40))); } },
  chain: px => { for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) { const d = (x + y) % 4 === 0 || (x - y + 16) % 4 === 0, top = y < 1 || y > 14 || x < 1 || x > 14; if (d || top) px(x, y, top ? [120, 124, 132] : [168, 172, 180]); } },
  pole: (px, r) => { for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) px(x, y, c3([86, 92, 100], x < 5 ? 26 : x > 11 ? -20 : 0)); },
  lampOn: px => { for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) { const d = Math.hypot(x - 7.5, y - 7.5); px(x, y, d < 4 ? [255, 250, 210] : d < 7.5 ? [250, 214, 120] : [150, 118, 50]); } },
  hoopBoard: px => { for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) { const edge = x < 1 || y < 1 || x > 14 || y > 14, box = x >= 5 && x <= 10 && y >= 7 && y <= 12 && (x === 5 || x === 10 || y === 7 || y === 12); px(x, y, edge || box ? [220, 60, 40] : [244, 246, 250]); } },
  hoopRim: px => { for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) px(x, y, [232, 104, 32]); },
  court: (px, r) => { for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) px(x, y, c3([46, 132, 150], Math.round((r() - .5) * 10))); },
  checker: px => { for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) px(x, y, ((x >> 2) + (y >> 2)) % 2 ? [236, 236, 230] : [48, 50, 56]); },
  carpet: (px, r) => { for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) { const g = (x + y) % 8 === 0 && x % 2 === 0; px(x, y, g ? [214, 170, 60] : c3([140, 26, 40], Math.round((r() - .5) * 10))); } },
  counterTop: (px, r) => { for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) px(x, y, c3([116, 76, 44], (y % 5 === 0 ? -14 : 0) + Math.round((r() - .5) * 8))); },
  counterSide: (px, r) => { for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) { const panel = x > 1 && x < 14 && y > 2 && y < 14, e = panel && (x === 2 || x === 13 || y === 3 || y === 13); px(x, y, e ? [86, 54, 30] : c3(panel ? [150, 100, 60] : [120, 78, 46], Math.round((r() - .5) * 8))); } },
  shelf: (px, r) => { const cols = ['#c0392b', '#2e6fd0', '#e0b020', '#2fa05a', '#8a3fc0', '#e8742a', '#f0e8d8']; for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) { const plank = y % 8 === 7 || y % 8 === 0 || x === 0 || x === 15; if (plank) { px(x, y, [104, 70, 40]); continue; } const k = Math.floor(x / 2) + (y >> 3) * 3; px(x, y, hex(cols[(k * 5) % 7])); } },
  chrome: (px, r) => { for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) px(x, y, c3([196, 202, 212], (x < 3 ? 34 : x > 12 ? -34 : 0) + (y === 8 ? 20 : 0))); },
  tyre: px => { for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) px(x, y, [30, 30, 34]); },
  tyreHub: px => { for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) { const d = Math.hypot(x - 7.5, y - 7.5); px(x, y, d < 2 ? [230, 200, 80] : d < 5.5 ? [206, 210, 220] : d < 6.5 ? [120, 124, 132] : [30, 30, 34]); } },
  seat: (px, r) => { for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) px(x, y, c3([156, 36, 40], (x % 8 === 0 || y % 8 === 0 ? -30 : 0) + Math.round((r() - .5) * 8))); },
  carPink: (px, r) => carArt(px, r, [236, 120, 170]), carLilac: (px, r) => carArt(px, r, [170, 132, 224]), carCream: (px, r) => carArt(px, r, [244, 232, 190]),
  awnRed: px => awnArt(px, [200, 50, 48]), awnGreen: px => awnArt(px, [48, 140, 80]), awnBlue: px => awnArt(px, [50, 100, 190]),
  doorMat: (px, r) => { for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) px(x, y, (x > 1 && x < 14 && y > 3 && y < 12) ? c3([120, 78, 40], Math.round((r() - .5) * 20)) : [90, 60, 34]); },
  grave: (px, r) => { for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) px(x, y, c3([146, 148, 152], Math.round((r() - .5) * 14) + (x === 7 || x === 8 ? 0 : 0))); },
  lampIcon: px => { for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) { const post = x >= 7 && x <= 8 && y > 5, head = Math.hypot(x - 7.5, y - 4) < 3.8; if (head) px(x, y, [252, 232, 140]); else if (post) px(x, y, [86, 92, 100]); } },
  hoopIcon: px => { for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) { const post = x >= 2 && x <= 3 && y > 1, board = x >= 4 && x <= 14 && y >= 1 && y <= 8, rim = y === 9 && x >= 6 && x <= 12; if (board) px(x, y, (x === 4 || x === 14 || y === 1 || y === 8) ? [220, 60, 40] : [244, 246, 250]); else if (rim) px(x, y, [232, 104, 32]); else if (post) px(x, y, [86, 92, 100]); } },
  chainIcon: px => { for (let y = 3; y < 13; y++) for (let x = 0; x < TS; x++) if ((x + y) % 4 === 0 || (x - y + 16) % 4 === 0 || y === 3 || y === 12) px(x, y, [168, 172, 180]); for (const x of [0, 1, 14, 15]) for (let y = 1; y < 15; y++) px(x, y, [110, 114, 122]); },
  poleIcon: px => { for (let y = 0; y < TS; y++) for (let x = 6; x <= 9; x++) px(x, y, c3([86, 92, 100], x < 8 ? 24 : -10)); } };
function roofArt(px, r, a, b) { for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) { const row = y >> 2, off = (row & 1) * 4, edge = (y & 3) === 3, side = ((x + off) & 7) === 7; px(x, y, edge || side ? b : c3(a, Math.round((r() - .5) * 14))); } }
function carArt(px, r, base) { for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) px(x, y, c3(base, (y < 3 ? 22 : y > 12 ? -26 : 0) + (x === 0 || x === 15 ? -12 : 0) + Math.round((r() - .5) * 6))); }
function awnArt(px, col) { for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) px(x, y, (x >> 2) % 2 ? [246, 244, 236] : col); }
TOWN_TILES.forEach(n => { if (TILE_ART[n]) paint(n, TILE_ART[n]); });
[['pink', '#f2a7c3'], ['mint', '#a8e6cf'], ['yellow', '#f7e28b'], ['sky', '#9fd3f5'], ['lilac', '#c9b3f0'], ['peach', '#f9c09a'], ['cream', '#f6efdc'], ['coral', '#f28b82'],
  ['pGreen', '#2f6b4a'], ['pRed', '#a3261f'], ['pNavy', '#24406a'], ['pGrey', '#8a8f98'], ['pBlack', '#22252c'], ['pOrange', '#e8742a'], ['pWhite', '#f4f4f2']].forEach(([n, c]) => stucco(n, c));

// ---- the blocks. hard: how long to dig. Walls and roads want a pickaxe, wooden things an axe (but nothing needs a tool).
const wall = (id, name, tile, extra) => def(id, name, tile, Object.assign({ hard: 1.8, sound: 'stone', tool: 'pick' }, extra || {}));
wall(B.TARMAC, 'Tarmac', 'tarmac', { hard: 1.2 });
wall(B.ROAD_X, 'Tarmac with a line (east-west)', ['roadX', 'tarmac', 'tarmac'], { hard: 1.2 });
wall(B.ROAD_Z, 'Tarmac with a line (north-south)', ['roadZ', 'tarmac', 'tarmac'], { hard: 1.2 });
wall(B.PAVING, 'Paving', 'paving', { hard: 1.2 });
[[B.PINK, 'Pink wall', 'pink'], [B.MINT, 'Mint wall', 'mint'], [B.YELLOW, 'Yellow wall', 'yellow'], [B.SKY, 'Sky blue wall', 'sky'], [B.LILAC, 'Lilac wall', 'lilac'], [B.PEACH, 'Peach wall', 'peach'],
  [B.CREAM, 'Cream wall', 'cream'], [B.CORAL, 'Coral wall', 'coral'], [B.P_GREEN, 'Green paint', 'pGreen'], [B.P_RED, 'Red paint', 'pRed'], [B.P_NAVY, 'Navy paint', 'pNavy'], [B.P_GREY, 'Grey paint', 'pGrey'],
  [B.P_BLACK, 'Black paint', 'pBlack'], [B.P_ORANGE, 'Orange paint', 'pOrange'], [B.P_WHITE, 'White paint', 'pWhite']].forEach(([id, n, t]) => wall(id, n, t));
wall(B.BRICK, 'Brick', 'brick', { hard: 2 }); wall(B.STONEBRICK, 'Stone brick', 'stoneBrick', { hard: 2.2 });
wall(B.ROOF_RED, 'Red roof tiles', 'roofRed', { hard: 1.4 }); wall(B.ROOF_SLATE, 'Slate roof tiles', 'roofSlate', { hard: 1.4 }); wall(B.ROOF_TERRA, 'Terracotta roof tiles', 'roofTerra', { hard: 1.4 });
def(B.GLASS, 'Window', 'glass', { opaque: false, hard: .3, drop: 0, sound: 'stone' });                       // solid, but the panes are holes, so you can see in
wall(B.STAINED, 'Stained glass', 'stained', { hard: .5, drop: 0 });
def(B.PALM_LOG, 'Palm trunk', ['palmTop', 'palmTop', 'palmSide'], { hard: 1.4, sound: 'wood', tool: 'axe' });
def(B.PALM_LEAF, 'Palm fronds', 'palmLeaf', { opaque: false, hard: .25, drop: 0, sound: 'leaves' });
def(B.CHAIN, 'Chain-link fence', ['chain', 'chain', 'chain'], { opaque: false, hard: .8, sound: 'stone', tool: 'pick', shape: 'chain', icon: 'chainIcon' });
def(B.POLE, 'Metal pole', ['pole', 'pole', 'pole'], { opaque: false, hard: 1, sound: 'stone', tool: 'pick', shape: 'pole', icon: 'poleIcon' });
def(B.HOOP, 'Basketball hoop', ['pole', 'pole', 'pole'], { opaque: false, hard: 1, sound: 'stone', tool: 'pick', shape: 'hoop', icon: 'hoopIcon' });
def(B.LAMP, 'Street lamp', ['pole', 'pole', 'pole'], { opaque: false, hard: 1, sound: 'stone', tool: 'pick', shape: 'lamp', icon: 'lampIcon' });
wall(B.COURT, 'Court surface', 'court', { hard: 1.2 });
wall(B.CHECKER, 'Black and white floor', 'checker', { hard: 1.2 }); wall(B.CARPET, 'Red carpet', 'carpet', { hard: .6, sound: 'sand', tool: 'shovel' });
def(B.COUNTER, 'Counter', ['counterTop', 'counterTop', 'counterSide'], { hard: 1.2, sound: 'wood', tool: 'axe' });
def(B.SHELF, 'Shelves', ['counterTop', 'counterTop', 'shelf'], { hard: 1.2, sound: 'wood', tool: 'axe' });
wall(B.CHROME, 'Chrome', 'chrome', { hard: 1.6 }); wall(B.TYRE, 'Wheel', ['tyre', 'tyre', 'tyreHub'], { hard: 1.2 }); wall(B.SEAT, 'Car seat', 'seat', { hard: .6, sound: 'wood', tool: 'axe' });
wall(B.CAR_PINK, 'Pink car paint', 'carPink', { hard: 1.4 }); wall(B.CAR_LILAC, 'Lilac car paint', 'carLilac', { hard: 1.4 }); wall(B.CAR_CREAM, 'Cream car paint', 'carCream', { hard: 1.4 });
def(B.AWN_RED, 'Red striped awning', 'awnRed', { hard: .6, sound: 'sand', tool: 'axe' }); def(B.AWN_GREEN, 'Green striped awning', 'awnGreen', { hard: .6, sound: 'sand', tool: 'axe' });
def(B.AWN_BLUE, 'Blue striped awning', 'awnBlue', { hard: .6, sound: 'sand', tool: 'axe' });
def(B.DOORMAT_FLOOR, 'Door mat', ['doorMat', 'doorMat', 'doorMat'], { hard: .5, sound: 'sand', tool: 'shovel' });

// ---- the sign sheet: a second picture, 1024 x 1024, where shop names and house plates are drawn with text. Each sign gets 24 pixels a block.
const SIGN_W = 1024, SIGN_H = 1024, SPB = 24;
const signSheet = document.createElement('canvas'); signSheet.width = SIGN_W; signSheet.height = SIGN_H;
const sctx = signSheet.getContext('2d');
const signPack = { x: 0, y: 0, row: 0 };
function signTexture(wB, hB, draw) {                                  // reserve a rectangle of the sheet, draw into it, return its picture coordinates
  const w = Math.round(wB * SPB), h = Math.round(hB * SPB);
  if (signPack.x + w + 2 > SIGN_W) { signPack.x = 0; signPack.y += signPack.row + 2; signPack.row = 0; }
  if (signPack.y + h > SIGN_H) throw new Error('the sign sheet is full');
  const x = signPack.x, y = signPack.y; signPack.x += w + 2; signPack.row = Math.max(signPack.row, h);
  sctx.save(); sctx.beginPath(); sctx.rect(x, y, w, h); sctx.clip(); sctx.translate(x, y); draw(sctx, w, h); sctx.restore();
  return { u0: (x + .5) / SIGN_W, v0: (y + .5) / SIGN_H, u1: (x + w - .5) / SIGN_W, v1: (y + h - .5) / SIGN_H };
}
const SIGN_FONT = '"Arial Black", "Trebuchet MS", Impact, Verdana, sans-serif';
function drawSignFace(ctx, w, h, o) {
  ctx.fillStyle = o.bg || '#222'; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = o.edge || o.fg || '#fff'; ctx.lineWidth = Math.max(2, h / 14); ctx.strokeRect(ctx.lineWidth / 2, ctx.lineWidth / 2, w - ctx.lineWidth, h - ctx.lineWidth);
  const lines = String(o.text).split('\n'), maxH = (h - 6) / lines.length;
  let fs = Math.min(maxH * .78, o.max || 999); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (; fs > 6; fs -= 1) { ctx.font = (o.weight || 'bold') + ' ' + fs + 'px ' + (o.font || SIGN_FONT); if (Math.max(...lines.map(l => ctx.measureText(l).width)) <= w - 10) break; }
  lines.forEach((l, i) => { const y = h / 2 + (i - (lines.length - 1) / 2) * (fs * 1.12);
    if (o.shadow) { ctx.fillStyle = o.shadow; ctx.fillText(l, w / 2 + 1.5, y + 1.5); }
    ctx.fillStyle = o.fg || '#fff'; ctx.fillText(l, w / 2, y); });
}
const SIGN_PIC = new Map();                                           // text + style -> picture, so that the same sign is only drawn once
function signPic(wB, hB, o) { const key = wB + 'x' + hB + JSON.stringify(o); let p = SIGN_PIC.get(key); if (!p) { p = signTexture(wB, hB, (c, w, h) => drawSignFace(c, w, h, o)); SIGN_PIC.set(key, p); } return p; }
