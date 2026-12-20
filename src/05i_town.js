// ------------------------------------------------------------------ stage 8: the east island, the town and Palm Street (rules)
// The island and the bridge are built by 03b_town.js. This file has what happens in the game: getting there, old saves and the first-time hints.
function upgradeStage8(again) {                              // a world saved before stage 8 only has the farm island: build the east half, the bridge and the town now
  if (again) {                                               // a world saved by the first step of stage 8 (island and bridge, no town): the east half is made again, it has not been played on
    const lim = FX * WZ * WY; world.fill(B.AIR, lim);
    for (const k of [...crops.keys()]) if (k >= lim) crops.delete(k);
    for (const k of [...chests.keys()]) if (k >= lim) chests.delete(k);
  }
  addEast(S.seed); if (!again) S.stage8Intro = true;
}
function goTown() {                                          // Test options: stand at the end of the bridge, on the new island
  const e = bridgeEnds(); if (e.x1 < 0) { toast('There is no bridge in this world.', 3); return; }
  [P.x, P.y, P.z] = [e.x1 + 4.5, GROUND + 1, BRIDGE_Z + .5]; P.yaw = P.bodyYaw = Math.PI / 2; P.vx = P.vy = P.vz = 0; P.climb = null; P.onGround = false;
  setMode('play'); toast('The new island.', 2);
}
function stage8Hints(delay) {
  const d = delay || 0;
  setTimeout(() => S.mode === 'play' && toast('New: a bridge on the east shore of the farm island leads to a new island with the town, and Palm Street is south of it, down Palm Avenue. Menu, Test options, Go to town takes you there quickly.', 10), d);
}

// ---- signs: pictures hung flat on a wall (not blocks). They live on the sign sheet (02h_town.js) and are drawn in one extra mesh after the chunks.
// A sign is { x, y, z, n, w, h, pic, walls }: x y z is the air cell just in front of the wall at the sign's left end (left as seen by someone looking at it),
// n is the way it faces (0 +x, 1 -x, 2 +z, 3 -z), w and h are its size in blocks. It is hidden when the wall behind it has been dug away.
const SIGNS = [], SIGN_WALL = new Set();
const SIGN_N = [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]], SIGN_R = [[0, 0, -1], [0, 0, 1], [1, 0, 0], [-1, 0, 0]];       // the way it faces and the way it reads (left to right)
let signVB = null, signsDirty = true, signTex = null, signSheetUp = false;
function addSign(x, y, z, n, w, h, pic) {
  const s = { x, y, z, n, w, h, pic, walls: [] }, r = SIGN_R[n], nn = SIGN_N[n];
  for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) { const wx = x + r[0] * i - nn[0], wy = y + j, wz = z + r[2] * i - nn[2]; if (inb(wx, wy, wz)) { const k = idx(wx, wy, wz); s.walls.push(k); SIGN_WALL.add(k); } }
  SIGNS.push(s); signsDirty = true; return s;
}
const signAlive = s => s.walls.length > 0 && s.walls.every(k => BD[world[k]].solid);       // every block behind it is still a wall
function buildSigns() {
  signsDirty = false; const a = [], lit = torches.size > 0;
  for (const s of SIGNS) { if (!signAlive(s)) continue;
    const n = s.n, r = SIGN_R[n], nn = SIGN_N[n]; let px, pz;
    if (n === 2) { px = s.x; pz = s.z + .02; } else if (n === 3) { px = s.x + 1; pz = s.z + 1 - .02; } else if (n === 0) { px = s.x + .02; pz = s.z + 1; } else { px = s.x + 1 - .02; pz = s.z; }
    const y0 = s.y, y1 = s.y + s.h, ex = r[0] * s.w, ez = r[2] * s.w, lv = lit ? lightCurve(lightAt(s.x, s.y, s.z)) : 0, p = s.pic;
    const v = [[px, y0, pz, p.u0, p.v1], [px + ex, y0, pz + ez, p.u1, p.v1], [px + ex, y1, pz + ez, p.u1, p.v0], [px, y1, pz, p.u0, p.v0]];
    for (const i of [0, 1, 2, 0, 2, 3]) a.push(v[i][0], v[i][1], v[i][2], v[i][3], v[i][4], .95, lv); }
  signVB = upload(a, signVB, 7);
}
function drawSigns() {
  if (signsDirty) buildSigns();
  if (!signVB || !signVB.buf) return;
  if (!signTex) { signTex = gl.createTexture(); signSheetUp = false; }
  gl.bindTexture(gl.TEXTURE_2D, signTex);
  if (!signSheetUp) { signSheetUp = true; gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, signSheet);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); }
  drawVB(signVB); gl.bindTexture(gl.TEXTURE_2D, tex);
}
const signSheetChanged = () => { signSheetUp = false; };                // call after drawing a new sign on the sheet, so that it is sent to the graphics card again

// ---- what the shop says: aiming at a wall or window of a town building shows its name and its notice (the notices come from the 2D game)
function townNotice(tg) {
  if (tg.y > GROUND + 14) return '';
  for (const b of TOWN.buildings) if (tg.x >= b.x0 && tg.x <= b.x1 && tg.z >= b.z0 && tg.z <= b.z1) return b.notice ? b.name + ': ' + b.notice : b.name;
  return '';
}
