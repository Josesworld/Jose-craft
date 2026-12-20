
// ------------------------------------------------------------------ changing the world
const active = new Map();          // blocks that can change on their own: mud, dirt, grass, saplings
const GROW = new Set([B.MUD, B.SPROUT, B.DIRT, B.GRASS, B.SAPLING]);
const waterQ = [], decay = [], ents = [], parts = [];
function watchGrow(x, y, z) { if (!inb(x, y, z)) return; const i = idx(x, y, z), b = world[i]; if (GROW.has(b) && !active.has(i)) active.set(i, { t: 0, g: b === B.SAPLING ? 100 + Math.random() * 80 : 0 }); }
function setBlock(x, y, z, id) {
  if (!inb(x, y, z)) return; const i = idx(x, y, z); const old = world[i]; if (old === id) return; world[i] = id; if (SIGN_WALL.has(i)) signsDirty = true;     // a sign's wall was dug away or built
  if (old === B.CROP) crops.delete(i);                                                      // a plant that is replaced is gone
  if (isTorchB(id)) { torches.add(i); lightFlood(x, y, z); markLightBox(x, y, z); }         // a new torch (floor or wall) lights up its surroundings
  else if (isTorchB(old)) { torches.delete(i); relightAround(x, y, z); }                    // a torch that goes takes its light with it
  else if (torches.size && BD[old].opaque !== BD[id].opaque && nearTorch(x, y, z)) lightQ.push([x, y, z]);   // a wall that appears or goes changes the light
  if (y > 0 && BD[id].solid && isFarm(world[i - 1])) world[i - 1] = B.DIRT;                 // building on tilled soil packs it back to dirt
  for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) { const a = x + dx, c = z + dz; if (a >= 0 && c >= 0 && a < WX && c < WZ) markDirty(a, c); }
  for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) watchGrow(x + dx, y + dy, z + dz);
  if (id === B.AIR) waterQ.push([x, y, z, 24]);
  if (BD[old].opaque && !BD[id].opaque) detachTorches(x, y, z);                              // a wall that goes takes its wall torches with it
}
function detachTorches(x, y, z) {
  for (const t of [B.WTXP, B.WTXM, B.WTZP, B.WTZM]) { const n = WTN[t], tx = x + n[0], tz = z + n[1];
    if (get(tx, y, tz) === t) { setBlock(tx, y, tz, B.AIR); spawnItem(B.TORCH, 1, tx + .5, y + .5, tz + .5); } }
}
const N10 = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1], [1, 0, 1], [1, 0, -1], [-1, 0, 1], [-1, 0, -1]];
const wetNear = (x, y, z) => { for (const [a, b, c] of N10) { const k = get(x + a, y + b, z + c); if (k === B.WATER || k === B.ICE) return true; } return false; };   // frozen water still wets mud
const grassNear = (x, y, z) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) { const k = get(x + a, y + b, z + c); if (k === B.GRASS || k === B.SPROUT) return true; } return false; };
function growTick(step) {
  for (const [i, a] of active) {
    const y = i % WY, xz = (i - y) / WY, z = xz % WZ, x = (xz - z) / WZ, b = world[i];
    const ab = y + 1 < WY ? world[i + 1] : B.AIR, open = !BD[ab].opaque && ab !== B.WATER;
    if (b === B.MUD || b === B.SPROUT) {
      if (wetNear(x, y, z)) { active.delete(i); continue; } if (!open) continue;
      a.t += step; if (a.t >= 18) { a.t = 0; if (b === B.SPROUT) active.delete(i); setBlock(x, y, z, b === B.MUD ? B.SPROUT : B.GRASS); }
    } else if (b === B.DIRT) {
      if (!open || !grassNear(x, y, z)) { active.delete(i); continue; }
      a.t += step; if (a.t >= 30) { active.delete(i); setBlock(x, y, z, B.GRASS); }
    } else if (b === B.GRASS) {
      if (open) { active.delete(i); continue; } a.t += step; if (a.t >= 6) { active.delete(i); setBlock(x, y, z, B.DIRT); }
    } else if (b === B.SAPLING) {
      a.t += step; if (a.t >= a.g) { if (growTreeAt(x, y, z)) active.delete(i); else a.t = a.g - 20; }
    } else active.delete(i);
  }
}
function growTreeAt(x, y, z) {
  const r = Math.random, th = 4 + (r() * 3 | 0), top = y + th; if (top + 1 >= WY) return false;
  for (let i = 1; i <= th; i++) { const b = get(x, y + i, z); if (b !== B.AIR && b !== B.LEAVES && !BD[b].cross) return false; }
  if (Math.abs(P.x - x - .5) < 2.9 && Math.abs(P.z - z - .5) < 2.9 && P.y < top + 1 && P.y + PH > y) return false;  // never grow round Jose
  for (let i = 0; i < th; i++) setBlock(x, y + i, z, B.LOG);
  for (let ly = top - 3; ly <= top; ly++) { const rad = ly >= top - 1 ? 1 : 2;
    for (let dx = -rad; dx <= rad; dx++) for (let dz = -rad; dz <= rad; dz++) { if (Math.abs(dx) === rad && Math.abs(dz) === rad && (ly === top || r() < .5)) continue; const b = get(x + dx, ly, z + dz); if (b === B.AIR || BD[b].cross) setBlock(x + dx, ly, z + dz, B.LEAVES); } }
  const below = get(x, y - 1, z); if (below === B.GRASS || below === B.SPROUT || below === B.MUD) setBlock(x, y - 1, z, B.DIRT);
  return true;
}
function leafSupported(x, y, z) {
  const seen = new Set([idx(x, y, z)]), q = [[x, y, z, 0]];
  while (q.length) { const [a, b, c, d] = q.shift();
    for (const [dx, dy, dz] of N10.slice(0, 6)) { const nx = a + dx, ny = b + dy, nz = c + dz, t = get(nx, ny, nz);
      if (t === B.LOG) return true; if (t === B.LEAVES && d < 4 && inb(nx, ny, nz)) { const k = idx(nx, ny, nz); if (!seen.has(k)) { seen.add(k); q.push([nx, ny, nz, d + 1]); } } } }
  return false;
}
function scheduleLeafCheck(x, y, z) { for (let dx = -4; dx <= 4; dx++) for (let dy = -3; dy <= 6; dy++) for (let dz = -4; dz <= 4; dz++) { const a = x + dx, b = y + dy, c = z + dz; if (get(a, b, c) === B.LEAVES && !leafSupported(a, b, c)) decay.push({ x: a, y: b, z: c, t: .5 + Math.random() * 5 }); } }
function decayTick(dt) {
  for (let i = decay.length - 1; i >= 0; i--) { const d = decay[i]; d.t -= dt; if (d.t > 0) continue; decay.splice(i, 1);
    if (get(d.x, d.y, d.z) === B.LEAVES && !leafSupported(d.x, d.y, d.z)) { setBlock(d.x, d.y, d.z, B.AIR); spawnParticles(d.x, d.y, d.z, B.LEAVES, 3); if (Math.random() < .12) spawnItem(B.SAPLING, 1, d.x + .5, d.y + .5, d.z + .5); } }
}
let waterT = 0;
function waterTick(dt) {
  waterT += dt; if (waterT < .12) return; waterT = 0;
  for (let n = Math.min(waterQ.length, 14); n > 0; n--) {
    const [x, y, z, bud] = waterQ.shift(); if (!inb(x, y, z) || get(x, y, z) !== B.AIR) continue;
    let ok = get(x, y + 1, z) === B.WATER;
    if (!ok) { const below = get(x, y - 1, z); if (BD[below].solid || below === B.WATER) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nb = get(x + dx, y, z + dz); if (nb === B.WATER || nb === B.OUT) { ok = true; break; } } }
    if (!ok) continue;
    setBlock(x, y, z, B.WATER);
    if (bud > 1) { waterQ.push([x, y - 1, z, bud - 1]); for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) waterQ.push([x + dx, y, z + dz, bud - 1]); }
  }
}
function spawnItem(id, n, x, y, z, ex) { ents.push({ id, n, x, y, z, ex: ex || null, vx: (Math.random() - .5) * 2, vy: 3, vz: (Math.random() - .5) * 2, age: 0, spin: Math.random() * 6 }); }
const solidAt = (x, y, z) => BD[get(Math.floor(x), Math.floor(y), Math.floor(z))].solid;
function entTick(dt) {
  for (let i = ents.length - 1; i >= 0; i--) { const e = ents[i]; e.age += dt; e.vy -= 18 * dt;
    if (solidAt(e.x + e.vx * dt, e.y, e.z)) e.vx = 0; else e.x += e.vx * dt;
    if (solidAt(e.x, e.y, e.z + e.vz * dt)) e.vz = 0; else e.z += e.vz * dt;
    const ny = e.y + e.vy * dt; if (e.vy <= 0 && solidAt(e.x, ny - .15, e.z)) { e.vy = 0; e.y = Math.floor(ny - .15) + 1.15; e.vx *= .8; e.vz *= .8; } else e.y = ny;
    if (get(Math.floor(e.x), Math.floor(e.y), Math.floor(e.z)) === B.WATER) e.vy = Math.max(e.vy, .6);
    if (e.y < -5 || e.age > 600) { ents.splice(i, 1); continue; }
    const dx = P.x - e.x, dy = P.y + .9 - e.y, dz = P.z - e.z, d = Math.hypot(dx, dy, dz) || 1;
    if (e.age > .6 && d < 1.6) { const left = addItem(e.id, e.n, e.ex); if (left < e.n) { pickupSound(); popSlot(e.id); } if (!left) { ents.splice(i, 1); continue; } e.n = left; }
    else if (e.age > .6 && d < 3) { e.vx += dx / d * 12 * dt; e.vz += dz / d * 12 * dt; }
  }
}
function spawnParticles(x, y, z, b, n) { if (!BD[b].tiles) return; for (let i = 0; i < (n || 8); i++) parts.push({ b, x: x + .2 + Math.random() * .6, y: y + .2 + Math.random() * .6, z: z + .2 + Math.random() * .6, vx: (Math.random() - .5) * 3, vy: 1 + Math.random() * 3, vz: (Math.random() - .5) * 3, life: .5 + Math.random() * .4 }); if (parts.length > 80) parts.splice(0, parts.length - 80); }
function partTick(dt) { for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.life -= dt; if (p.life <= 0) { parts.splice(i, 1); continue; } p.vy -= 16 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (solidAt(p.x, p.y, p.z)) { p.vy = 0; p.vx *= .5; p.vz *= .5; p.y = Math.floor(p.y) + 1; } } }

// ------------------------------------------------------------------ Jose
const PW = .3, PH = 1.8, PXS = 1.8 / 32;
const P = { x: 64.5, y: 23, z: 62.5, vx: 0, vy: 0, vz: 0, yaw: Math.PI, pitch: -.15, onGround: false, inWater: false, climb: null, bodyYaw: Math.PI, walkPhase: 0, walkAmt: 0, punch: 0 };
function hits(x, y, z) { const x0 = Math.floor(x - PW), x1 = Math.floor(x + PW - 1e-4), y0 = Math.floor(y), y1 = Math.floor(y + PH - 1e-4), z0 = Math.floor(z - PW), z1 = Math.floor(z + PW - 1e-4);
  for (let a = x0; a <= x1; a++) for (let b = y0; b <= y1; b++) for (let c = z0; c <= z1; c++) {
    const d = BD[get(a, b, c)]; if (d.solid && (!d.low || y < b + d.low)) return true;       // a bed is only 9/16 of a block high: from above it is just a step
    if (y < b + .5 && isFenceB(get(a, b - 1, c))) return true; }         // a fence (or a shut gate) is a block and a half high: too tall to hop over
  return false; }
function moveAxis(ax, d) {
  if (!d) return; const p = [P.x, P.y, P.z]; p[ax] += d; if (!hits(p[0], p[1], p[2])) { P.x = p[0]; P.y = p[1]; P.z = p[2]; return; }
  if (ax === 0) { P.x = d > 0 ? Math.floor(P.x + PW + d) - PW - 1e-3 : Math.floor(P.x - PW + d) + 1 + PW + 1e-3; P.vx = 0; }
  else if (ax === 2) { P.z = d > 0 ? Math.floor(P.z + PW + d) - PW - 1e-3 : Math.floor(P.z - PW + d) + 1 + PW + 1e-3; P.vz = 0; }
  else { if (d > 0) P.y = Math.floor(P.y + PH + d) - PH - 1e-3; else { P.y = Math.floor(P.y + d) + (lowTop(P.y + d) || (onFencePost(P.y + d) ? .5 : 1)); for (let g = 0; g < 3 && hits(P.x, P.y, P.z); g++) P.y += .5; P.onGround = true; } P.vy = 0; }
}
function lowTop(ny) {                                     // landing on a bed: how far above the block's floor its top is (0 when what he lands on is a whole block)
  const fy = Math.floor(ny); let top = 0;
  for (let a = Math.floor(P.x - PW); a <= Math.floor(P.x + PW - 1e-4); a++) for (let c = Math.floor(P.z - PW); c <= Math.floor(P.z + PW - 1e-4); c++) { const d = BD[get(a, fy, c)]; if (!d.solid) continue; if (!d.low) return 0; if (ny < fy + d.low) top = Math.max(top, d.low); }
  return top;
}
function onFencePost(ny) {                                // landing on a fence: its top is half a block above the block it stands in
  const fy = Math.floor(ny); if (ny >= fy + .5) return false; let fence = false;
  for (let a = Math.floor(P.x - PW); a <= Math.floor(P.x + PW - 1e-4); a++) for (let c = Math.floor(P.z - PW); c <= Math.floor(P.z + PW - 1e-4); c++) { if (BD[get(a, fy, c)].solid) return false; if (isFenceB(get(a, fy - 1, c))) fence = true; }
  return fence;
}
const input = { keys: new Set(), mouseDig: false, digBtn: false, jumpBtn: false, jumpEnd: false, jumpSeen: true, stick: [0, 0], pad: [0, 0], padJump: false, padDig: false, padSprint: false, useHeld: false, padUse: false };
// ---- climbing out of water. Swimming (Jump held) only lifts Jose until his knees clear the water, which is 0.4 of a block short of a bank that is level
// with the water, and the land "hop up a step" does not work in water. So when Jump is held in water next to a bank he can reach, he gets a hop onto it and is
// steered onto it until he lands (`P.climb`). Works for the keyboard, the touch Jump button and the gamepad because they all end up as `jump` in updatePlayer.
const CLIMB_REACH = 1.7, CLIMB_MIN = .35, CLIMB_SPEED = 3.4, CLIMB_TIME = 1;
const inWaterNow = () => get(Math.floor(P.x), Math.floor(P.y + .4), Math.floor(P.z)) === B.WATER;
// Looks for a place to stand within reach: the top of a block 0.35 to 1.7 above Jose's feet, with room for Jose, whose feet will be out of the water.
// `wx, wz` is the way he is pushing (unit length) or, when the stick is still, the way the camera looks. A bank on the side he pushes towards wins; one behind him is ignored while he pushes.
function findBank(wx, wz, pushing) {
  let best = null, bestScore = 1e9;
  for (let Y = Math.ceil(P.y + CLIMB_MIN), top = Math.floor(P.y + CLIMB_REACH); Y <= top; Y++) {
    for (let h = P.y + .4; ; h += .4) { const hh = Math.min(h, Y); if (hits(P.x, hh, P.z)) return best; if (hh >= Y) break; }      // ice or a roof over him: no way up to this height or any higher one
    for (let k = 0; k < 8; k++) {
      const dx = Math.sin(k * Math.PI / 4), dz = Math.cos(k * Math.PI / 4), dot = dx * wx + dz * wz; if (pushing && dot < -.3) continue;
      for (const s of [.65, 1, 1.35]) {
        const tx = P.x + dx * s, tz = P.z + dz * s;
        if (hits(tx, Y, tz) || !hits(tx, Y - .06, tz) || get(Math.floor(tx), Y, Math.floor(tz)) === B.WATER || !BD[get(Math.floor(tx), Y - 1, Math.floor(tz))].solid) continue;     // needs room to stand, solid ground right under the middle of him (not just the lip), and no more water at his feet
        const score = s + 1.5 * (1 - dot) + .05 * (Y - Math.ceil(P.y + CLIMB_MIN)); if (score < bestScore) { bestScore = score; best = { x: tx, y: Y, z: tz }; }
        break; }
    }
  }
  return best;
}
function updatePlayer(dt) {
  const k = input.keys; let fx = 0, fz = 0;
  if (k.has('KeyW') || k.has('ArrowUp')) fz += 1; if (k.has('KeyS') || k.has('ArrowDown')) fz -= 1; if (k.has('KeyD') || k.has('ArrowRight')) fx += 1; if (k.has('KeyA') || k.has('ArrowLeft')) fx -= 1;
  fx += input.stick[0] + input.pad[0]; fz -= input.stick[1] + input.pad[1];
  if (S.sleepT > 0) { fx = fz = 0; }                       // Jose stands still while he sleeps
  let len = Math.hypot(fx, fz); if (len > 1) { fx /= len; fz /= len; len = 1; }
  const sy = Math.sin(P.yaw), cy = Math.cos(P.yaw), wx = sy * fz - cy * fx, wz = cy * fz + sy * fx;
  const sprint = k.has('ShiftLeft') || k.has('ShiftRight') || input.padSprint;
  const inW = get(Math.floor(P.x), Math.floor(P.y + .4), Math.floor(P.z)) === B.WATER; P.inWater = inW;
  const sp = (sprint ? 5.8 : 4.3) * (inW ? .55 : 1), f = 1 - Math.exp(-(P.onGround ? 14 : inW ? 5 : 3.5) * dt);
  P.vx += (wx * sp - P.vx) * f; P.vz += (wz * sp - P.vz) * f;
  const jump = k.has('Space') || input.jumpBtn || input.padJump; input.jumpSeen = true;
  if (inW && jump && !P.climb) { const pushing = len > .3, l = Math.hypot(wx, wz) || 1, bank = findBank(pushing ? wx / l : Math.sin(P.yaw), pushing ? wz / l : Math.cos(P.yaw), pushing);
    if (bank) { P.climb = { x: bank.x, y: bank.y, z: bank.z, t: CLIMB_TIME }; P.vy = Math.sqrt(2 * 25 * (bank.y - P.y + .3)); P.onGround = false; } }     // the hop out: the same gravity as a jump on land
  if (P.climb) { const c = P.climb, ex = c.x - P.x, ez = c.z - P.z, d = Math.hypot(ex, ez), v = d > .03 ? Math.min(CLIMB_SPEED, d * 8) / d : 0;
    if (d > 3 || Math.abs(P.y - c.y) > 4) P.climb = null; else { P.vx = ex * v; P.vz = ez * v; } }                                                  // steered onto the bank; a far-away target (teleport, loaded save) is dropped
  if (P.climb) P.vy = Math.max(P.vy - 25 * dt, -40);                                           // while hopping out, the water does not hold him back
  else if (inW) { P.vy -= 9 * dt; P.vy *= Math.exp(-2.5 * dt); if (jump) P.vy = Math.min(P.vy + 24 * dt, 3.6); }
  else { P.vy = Math.max(P.vy - 25 * dt, -40); if (jump && P.onGround) { P.vy = 8.4; P.onGround = false; } }
  if (opts.autojump && P.onGround && !inW && len > .3) { const l = Math.hypot(wx, wz) || 1, px = P.x + wx / l * .55, pz = P.z + wz / l * .55;
    if (solidAt(px, P.y + .5, pz) && !isFenceB(get(Math.floor(px), Math.floor(P.y + .5), Math.floor(pz))) && !solidAt(px, P.y + 1.5, pz) && !solidAt(px, P.y + 2.5, pz) && !solidAt(P.x, P.y + 2.5, P.z)) P.vy = 8.4; }
  P.onGround = false;
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(P.vx), Math.abs(P.vy), Math.abs(P.vz)) * dt / .4)), s = dt / steps;
  for (let i = 0; i < steps; i++) { moveAxis(0, P.vx * s); moveAxis(1, P.vy * s); moveAxis(2, P.vz * s); }
  P.x = clamp(P.x, .31, WX - .31); P.z = clamp(P.z, .31, WZ - .31);
  if (input.jumpEnd) input.jumpBtn = input.jumpEnd = false;                                  // a very quick tap on the touch Jump button has now been seen for one whole frame
  if (P.climb) { P.climb.t -= dt; if (P.onGround || P.climb.t <= 0 || (P.vy <= 0 && inWaterNow())) P.climb = null; }      // landed on the bank, ran out of time, or fell back in: he can press Jump and try again
  if (P.y < -8) { [P.x, P.y, P.z] = S.spawn; P.vx = P.vy = P.vz = 0; P.climb = null; toast('Whoops. Back home.'); }
}
function animJose(dt) {
  const hs = Math.hypot(P.vx, P.vz);
  P.walkAmt = lerp(P.walkAmt, clamp(hs / 4.3, 0, 1), 1 - Math.exp(-10 * dt)); P.walkPhase += hs * dt * 2.4;
  let tgt = P.bodyYaw; if (hs > .5) tgt = Math.atan2(P.vx, P.vz); if (dig.on || P.punch > 0) tgt = P.yaw;
  P.bodyYaw += angDiff(tgt, P.bodyYaw) * (1 - Math.exp(-12 * dt)); P.punch = Math.max(0, P.punch - dt);
}
function computeCam(tt) {
  const d = [Math.sin(P.yaw) * Math.cos(P.pitch), Math.sin(P.pitch), Math.cos(P.yaw) * Math.cos(P.pitch)], eye = [P.x, P.y + 1.62, P.z];
  S.eye = eye; S.dir = d;
  if (S.mode === 'title') { const a = tt * .07 + .6, c = [64.5, 25, 60]; S.cam = [c[0] + Math.sin(a) * 20, c[1] + 10, c[2] + Math.cos(a) * 20]; S.look = norm([c[0] - S.cam[0], c[1] - S.cam[1], c[2] - S.cam[2]]); S.camDist = 9; }
  else if (opts.third) { let dist = 4.2; for (let t = .3; t <= 4.2; t += .1) if (BD[get(Math.floor(eye[0] - d[0] * t), Math.floor(eye[1] - d[1] * t), Math.floor(eye[2] - d[2] * t))].opaque) { dist = Math.max(.25, t - .3); break; }
    S.cam = [eye[0] - d[0] * dist, eye[1] - d[1] * dist, eye[2] - d[2] * dist]; S.look = d; S.camDist = dist; }
  else { S.cam = eye; S.look = d; S.camDist = 0; }
  S.camWet = get(Math.floor(S.cam[0]), Math.floor(S.cam[1]), Math.floor(S.cam[2])) === B.WATER;
}
function raycast(ox, oy, oz, dx, dy, dz, maxd) {
  let x = Math.floor(ox), y = Math.floor(oy), z = Math.floor(oz); const sx = dx > 0 ? 1 : -1, sy = dy > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1;
  const tdx = dx ? Math.abs(1 / dx) : 1e9, tdy = dy ? Math.abs(1 / dy) : 1e9, tdz = dz ? Math.abs(1 / dz) : 1e9;
  let tmx = dx ? (sx > 0 ? x + 1 - ox : ox - x) * tdx : 1e9, tmy = dy ? (sy > 0 ? y + 1 - oy : oy - y) * tdy : 1e9, tmz = dz ? (sz > 0 ? z + 1 - oz : oz - z) * tdz : 1e9, nx = 0, ny = 0, nz = 0, t = 0;
  for (let i = 0; i < 64; i++) { const b = get(x, y, z); if (b === B.OUT) return null; if (b !== B.AIR && b !== B.WATER) return { x, y, z, nx, ny, nz, b, t };
    if (tmx < tmy && tmx < tmz) { x += sx; t = tmx; tmx += tdx; nx = -sx; ny = 0; nz = 0; } else if (tmy < tmz) { y += sy; t = tmy; tmy += tdy; nx = 0; ny = -sy; nz = 0; } else { z += sz; t = tmz; tmz += tdz; nx = 0; ny = 0; nz = -sz; }
    if (t > maxd) return null; }
  return null;
}
// ------------------------------------------------------------------ digging and building
const dig = { x: 0, y: 0, z: 0, p: 0, on: false, snd: 0 };
function updateDig(dt) {
  const tg = S.target, want = input.mouseDig || input.digBtn || input.padDig;
  const an = want ? pickAnimal(tg ? tg.t + .3 : 5) : null;                                // holding Dig on an animal picks it up
  for (const a of animals) if (a !== an) a.lift = 0;
  if (an) { dig.on = true; dig.p = 0; an.lift = (an.lift || 0) + dt; if (an.lift >= .8) { an.lift = 0; liftAnimal(an); dig.on = false; } return; }
  if (!want || !tg) { dig.on = false; dig.p = 0; return; }
  if (!dig.on || dig.x !== tg.x || dig.y !== tg.y || dig.z !== tg.z) { dig.on = true; dig.x = tg.x; dig.y = tg.y; dig.z = tg.z; dig.p = 0; dig.warned = false; }
  const hd = tg.b === B.CROP ? cropHard(tg.x, tg.y, tg.z) : BD[tg.b].hard; if (hd < 0) { if (!dig.warned) { toast("That's bedrock. It won't budge."); dig.warned = true; } return; }
  dig.p += dt * toolMult(tg.b) / Math.max(hd, .05); dig.snd -= dt; if (dig.snd <= 0) { digSound(tg.b, false); dig.snd = .22; }
  if (dig.p >= 1) { breakBlock(tg.x, tg.y, tg.z); dig.on = false; dig.p = 0; S.target = null; }
}
function giveOrDrop(id, n, x, y, z) { const left = addItem(id, n); if (left > 0) { spawnItem(id, left, x, y, z); toast('Your bag is full.'); } else popSlot(id); }
function breakBlock(x, y, z) {
  const b = get(x, y, z), d = BD[b]; if (b === B.CROP) { digCrop(x, y, z); return; }
  if (b === B.CHEST) dropChest(x, y, z);                                                   // whatever was inside spills out
  if (b === B.ICE) { setBlock(x, y, z, B.WATER); spawnParticles(x, y, z, b, 10); digSound(b, true); return; }      // a hole in the ice: the pond underneath is still there
  if (isMachine(b)) spillMachine(x, y, z);                                                 // a machine that is broken gives back what is inside it
  if (isBarnB(b)) spillBarn(x, y, z);                                                      // so does a coop or barn: the animals and what they made come back
  setBlock(x, y, z, B.AIR); spawnParticles(x, y, z, b); digSound(b, true);
  let drop = d.drop; if (b === B.LEAVES && Math.random() < .2) drop = B.SAPLING;
  if (b === B.TALLGRASS) drop = grassDrop();                                               // long grass gives hay, and sometimes hides a seed
  if (drop) giveOrDrop(drop, 1, x + .5, y + .5, z + .5);
  const up = get(x, y + 1, z); if (up === B.CROP) uprootCrop(x, y + 1, z); else if (up === B.TORCH) { setBlock(x, y + 1, z, B.AIR); giveOrDrop(B.TORCH, 1, x + .5, y + 1.5, z + .5); } else if (BD[up].cross) { setBlock(x, y + 1, z, B.AIR); if (BD[up].drop) giveOrDrop(BD[up].drop, 1, x + .5, y + 1.5, z + .5); }
  if (b === B.LOG) scheduleLeafCheck(x, y, z);
  if (b === B.MUD && !S.toldMud) { S.toldMud = true; toast('Mud! Put it on dry ground away from water and watch it turn into grass.', 5); }
}
// "Use" button: sleeps in a bed, does the farming jobs (hoe, watering can, seeds), or places a block
function placeBlock() {
  if (S.sleepT > 0) return;
  const tg = S.target, it = inv[sel];
  const np = pickNpc(tg ? tg.t + .3 : 5);                                                 // a person in front of whatever is behind them
  if (np) { npcUse(np); return; }
  const an = pickAnimal(tg ? tg.t + .3 : 5);                                              // an animal in front of whatever is behind it
  if (an) { animalUse(an, it); return; }
  if (it && it.id === ROD && (S.fish || waterAim(FISH_REACH))) { rodUse(it, tg); return; }          // a rod aimed at water casts, whatever lies behind the water
  if (tg && tg.b === B.BED && !(it && it.id === B.BED)) { trySleep(); return; }
  if (tg && tg.b === B.WORKBENCH && !(it && it.id === B.WORKBENCH)) { openCraft(true); return; }
  if (tg && tg.b === B.CHEST && !(it && it.id === B.CHEST)) { openChest(tg.x, tg.y, tg.z); return; }
  if (tg && tg.b === B.MARKET && !(it && it.id === B.MARKET)) { openMarket(); return; }
  if (tg && tg.b === B.FURNACE && !(it && it.id === B.FURNACE)) { openCraft(false, true); return; }
  if (tg && tg.b === B.SHIPBOX && !(it && it.id === B.SHIPBOX)) { openShip(); return; }
  if (tg && isMachine(tg.b) && !(it && it.id === tg.b)) { openMachine(tg.x, tg.y, tg.z); return; }
  if (tg && isBarnB(tg.b) && !(it && it.id === tg.b)) { barnUse(tg, it); return; }
  if (tg && (tg.b === B.GATE || tg.b === B.GATE_OPEN) && !(it && it.id === B.GATE)) { toggleGate(tg.x, tg.y, tg.z); return; }
  if (it && useFarmItem(it, tg)) return;
  if (it && isAnimalItem(it.id)) { placeAnimal(it, tg); return; }
  if (!tg) return;
  if (!it) { toast('Pick something from your hotbar to place.'); return; }
  if (!placeable(it.id)) { toast(it.id === HAY ? 'Hold hay and use it on an animal to feed it.' : SELL[it.id] ? 'Sell your ' + itemName(it.id).toLowerCase() + ' at the market stall, or ship it from a shipping box.' : TOOLKIND[it.id] ? 'Hold Dig to use the ' + itemName(it.id).toLowerCase() + ' on ' + (TOOLKIND[it.id] === 'axe' ? 'wood' : TOOLKIND[it.id] === 'pick' ? 'stone and ore' : 'dirt, grass, sand and mud') + '.' : itemName(it.id) + " can't be placed. It's for crafting."); return; }
  let x = tg.x + tg.nx, y = tg.y + tg.ny, z = tg.z + tg.nz;
  if (tg.b === B.TALLGRASS) { x = tg.x; y = tg.y; z = tg.z; }
  if (!inb(x, y, z)) return; const cur = get(x, y, z); if (cur !== B.AIR && cur !== B.WATER && cur !== B.TALLGRASS) return;
  let id = it.id;
  if (BD[id].cross) { const below = get(x, y - 1, z); if (cur === B.WATER || ![B.GRASS, B.DIRT, B.MUD, B.SPROUT].includes(below)) { toast('Plant it on grass, dirt or mud.'); return; } }
  else if (id === B.TORCH) {
    if (tg.b !== B.TALLGRASS && (tg.nx || tg.nz)) {                                       // aimed at the side of a block: a torch on the wall
      if (cur !== B.AIR || !BD[tg.b].solid || !BD[tg.b].opaque) { toast('Wall torches go on the side of a solid block.'); return; }
      id = wtFor(tg.nx, tg.nz); }
    else if (cur === B.WATER || !BD[get(x, y - 1, z)].solid) { toast('Torches stand on solid ground, or hang on the side of a block.'); return; } }
  else if (BD[id].solid && x + 1 > P.x - PW && x < P.x + PW && y + 1 > P.y && y < P.y + PH && z + 1 > P.z - PW && z < P.z + PW) return;
  setBlock(x, y, z, id); it.n--; if (it.n <= 0) inv[sel] = null; renderHotbar(); placeSound(id); P.punch = .25;
}
