// ------------------------------------------------------------------ stage 8: the people (rules: standing, wandering, drawing, talking)
// Who they are and their pictures are in 02i_people.js. People are not saved and not solid (Jose can walk through them so nobody can ever block a door):
// they are put back at home by `spawnNpcs()` (called from layoutTown, so a new world and a loaded world both have them).
const NPCS = [];
const standY = (x, z, y0) => {                                  // the height Jose-sized people stand at in column (x, z): on the highest solid block with two free blocks above it, searching down from y0
  const cx = Math.floor(x), cz = Math.floor(z); if (cx < 0 || cz < 0 || cx >= WX || cz >= WZ) return -1;
  for (let y = Math.min(y0 == null ? GROUND + 4 : y0, WY - 3); y > 1; y--) if (BD[world[idx(cx, y, cz)]].solid && !BD[world[idx(cx, y + 1, cz)]].solid && !BD[world[idx(cx, y + 2, cz)]].solid) return y + 1;
  return -1;
};
const npcCan = (x, z, y) => { const yy = standY(x, z, Math.floor(y) + 1); return yy >= 0 && Math.abs(yy - y) <= 1.01 && !BD[world[idx(Math.floor(x), yy, Math.floor(z))]].solid; };
function spawnNpcs() {
  NPCS.length = 0;
  for (const p of PEOPLE) {
    let x, z;
    if (p.at && p.at.shop) { const b = TOWN.buildings.find(b => b.name === p.at.shop); if (!b) continue; const cx = (b.x0 + b.x1 + 1) / 2, cz = (b.z0 + b.z1 + 1) / 2, d = [[1, 0], [-1, 0], [0, 1], [0, -1]][b.n];
      x = d[0] ? (d[0] > 0 ? b.x0 + p.at.back : b.x1 + 1 - p.at.back) : cx; z = d[1] ? (d[1] > 0 ? b.z0 + p.at.back : b.z1 + 1 - p.at.back) : cz; x += .5; z += .5; if (d[0]) z = cz; else x = cx; }
    else { x = p.at[0]; z = p.at[1]; }
    let y = standY(x, z); let best = null;                          // the spot may be taken by a lamp or a counter: look for the nearest free place
    for (let r = 0; r <= 4 && !best; r++) for (let dx = -r; dx <= r && !best; dx++) for (let dz = -r; dz <= r && !best; dz++) { if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
      const tx = Math.floor(x) + dx + .5, tz = Math.floor(z) + dz + .5, ty = standY(tx, tz); if (ty >= 0 && !BD[world[idx(Math.floor(tx), ty, Math.floor(tz))]].solid) best = [tx, ty, tz]; }
    if (!best) continue; [x, y, z] = best;
    NPCS.push({ p, x, y, z, hx: x, hz: z, yaw: Math.random() * 6.28, head: 0, tx: x, tz: z, wait: 1 + Math.random() * 4, ph: 0, amt: 0, k: Math.floor(Math.random() * p.lines.length), talk: 0 });
  }
  TOWN.npcs = NPCS;
}
function npcTick(dt) {
  if (S.mode !== 'play' && S.mode !== 'title') return;
  for (const n of NPCS) {
    const dxp = P.x - n.x, dzp = P.z - n.z, dp = Math.hypot(dxp, dzp); if (dp > 70) { n.amt *= .9; continue; }
    if (n.talk > 0) n.talk -= dt;
    const moving = Math.hypot(n.tx - n.x, n.tz - n.z) > .15;
    if (moving && n.talk <= 0) {
      const sp = (n.p.speed || 1.1) * dt, d = Math.hypot(n.tx - n.x, n.tz - n.z), nx = n.x + (n.tx - n.x) / d * Math.min(sp, d), nz = n.z + (n.tz - n.z) / d * Math.min(sp, d);
      if (npcCan(nx, nz, n.y)) { n.x = nx; n.z = nz; n.y = standY(nx, nz, Math.floor(n.y) + 1); const want = Math.atan2(n.tx - n.x, n.tz - n.z); n.yaw += angDiff(want, n.yaw) * Math.min(1, dt * 8); n.amt = Math.min(1, n.amt + dt * 5); n.ph += dt * 7; }
      else { n.tx = n.x; n.tz = n.z; n.wait = .5 + Math.random() * 2; }
    } else {
      n.amt = Math.max(0, n.amt - dt * 6); n.wait -= dt;
      if (dp < 4 && S.mode === 'play') n.yaw += angDiff(Math.atan2(dxp, dzp), n.yaw) * Math.min(1, dt * 4);          // looks at Jose when he comes close
      if (n.wait <= 0 && n.talk <= 0) { n.wait = 2 + Math.random() * 5; const a = Math.random() * 6.28, r = Math.random() * n.p.roam; n.tx = n.hx + Math.cos(a) * r; n.tz = n.hz + Math.sin(a) * r; }
    }
    const look = dp < 6 ? angDiff(Math.atan2(dxp, dzp), n.yaw) : 0; n.head += (clamp(look, -.9, .9) - n.head) * Math.min(1, dt * 6);
  }
}
function pickNpc(maxd) {                                         // the person Jose is pointing at (nearer than maxd), or null
  let best = null, bt = maxd; const e = S.eye, d = S.dir;
  for (const n of NPCS) { const s = n.p.size || [1, 1], vx = n.x - e[0], vy = n.y + .95 * s[1] - e[1], vz = n.z - e[2], t = vx * d[0] + vy * d[1] + vz * d[2];
    if (t < .2 || t > bt) continue; const r = .55 * Math.max(s[0], s[1]); if (vx * vx + vy * vy + vz * vz - t * t < r * r) { best = n; bt = t; } }
  return best;
}
function npcUse(n) {                                              // "Use" on a person: they turn round, wave and say the next thing on their list
  n.k = (n.k + 1) % n.p.lines.length; n.talk = 3; n.wait = 4; n.tx = n.x; n.tz = n.z; n.yaw = Math.atan2(P.x - n.x, P.z - n.z);
  toast(n.p.name + ': ' + n.p.lines[n.k], 6);
}
const NPC_MESH = new Map();
function npcMesh(p) {
  let M = NPC_MESH.get(p.id); if (M) return M; const t = k => 'p_' + p.id + '_' + k;
  M = { leg: upload(boxArr([], -2, -12, -2, 2, 0, 2, t('legs'))),
    body: upload(boxArr([], -4, 12, -2, 4, 24, 2, [t('shirt'), t('shirt'), t('shirt'), t('legs'), t('front'), t('shirt')])),
    arm: upload(boxArr([], -2, -10, -2, 2, 2, 2, [t('shirt'), t('shirt'), t('shirt'), t('skin'), t('shirt'), t('shirt')])),
    head: upload(boxArr([], -4, 0, -4, 4, 8, 4, [t('side'), t('side'), t('hair'), t('skin'), t('face'), t('hair')])) };
  NPC_MESH.set(p.id, M); return M;
}
function drawNpc(n, tt) {
  const M = npcMesh(n.p), s = n.p.size || [1, 1], base = M4(); mT(base, n.x, n.y, n.z); mRY(base, n.yaw); mS(base, PXS * s[0], PXS * s[1], PXS * s[0]);
  const sw = Math.sin(n.ph) * .75 * n.amt, part = (vb, x, y, z, rx) => { const m = new Float32Array(base); mT(m, x, y, z); if (rx) mRX(m, rx); drawM(vb, m); };
  part(M.leg, -2, 12, 0, sw); part(M.leg, 2, 12, 0, -sw); drawM(M.body, base);
  part(M.arm, 6, 22, 0, sw); part(M.arm, -6, 22, 0, n.talk > 0 ? -2.5 + Math.sin(tt * 9) * .4 : -sw);           // the right arm waves while they talk
  const hm = new Float32Array(base); mT(hm, 0, 24, 0); mRY(hm, n.head); drawM(M.head, hm);
}
