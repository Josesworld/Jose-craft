
// ------------------------------------------------------------------ stage 3: rules for tools, crafting, chests and torch light
// The recipes and pictures are in 02c_craft.js, the crafting and chest screens in 07b_craft_ui.js.

// ---- digging faster with the right tool: an axe on wood, a pickaxe on stone and ore, a shovel on dirt, grass, sand and mud
function toolMult(b) {
  const it = inv[sel], k = it && TOOLKIND[it.id]; if (!k || BD[b].tool !== k) return 1;
  return TOOL_SPEED[it.lvl | 0] || 1;
}

// ---- crafting
const countItem = id => { let n = 0; for (const s of inv) if (s && s.id === id) n += s.n; return n; };
function takeItem(id, n) { if (opts.test) return; for (let i = 0; i < inv.length && n > 0; i++) { const s = inv[i]; if (s && s.id === id) { const k = Math.min(s.n, n); s.n -= k; n -= k; if (s.n <= 0) inv[i] = null; } } }
const toolAt = (id, lvl) => inv.find(s => s && s.id === id && (s.lvl | 0) === lvl);          // the tool of that kind and level, if Jose carries it
const plainTool = id => toolAt(id, 0);
const upTo = r => r.to || 1;                                                    // the level an upgrade recipe makes (1 copper, 2 silver, 3 gold)
const recipeOut = r => r.up || r.out[0];
const recipeTitle = r => r.up ? LEVEL_NAMES[upTo(r)] + ' ' + itemName(r.up).toLowerCase() : itemName(r.out[0]) + (r.out[1] > 1 ? ' \u00d7' + r.out[1] : '');
function whyNot(r) {                                                            // '' when Jose can make it right now
  if (r.bench && !S.bench) return 'You need a workbench for that';
  if (r.furn && !S.furn) return 'You need a furnace for that';
  if (r.up && !toolAt(r.up, upTo(r) - 1)) return 'You need a ' + LEVEL_NAMES[upTo(r) - 1].toLowerCase() + ' ' + itemName(r.up).toLowerCase() + ' to upgrade';
  if (!opts.test) for (const [id, n] of r.cost) if (countItem(id) < n) return 'Not enough ' + itemName(id).toLowerCase();       // test mode: crafting and upgrades are free
  return '';
}
function craft(r) {
  const why = whyNot(r); if (why) { toast(why + '.', 2.4); return false; }
  for (const [id, n] of r.cost) takeItem(id, n);
  if (r.up) { const s = toolAt(r.up, upTo(r) - 1); s.lvl = upTo(r); if (r.up === CAN) s.w = canMax(s); toast('Your ' + itemName(r.up).toLowerCase() + ' is now ' + LEVEL_NAMES[s.lvl].toLowerCase() + '.', 2.4); }
  else { const [id, n] = r.out, left = addItem(id, n); if (left > 0) { spawnItem(id, left, P.x, P.y + 1, P.z); toast('Your bag is full. The rest is on the ground.'); } else toast('Made ' + recipeTitle(r).toLowerCase() + '.', 1.8); }
  pickupSound(); renderHotbar(); return true;
}

// ---- chests: 27 slots each, kept by block index like crops
const chests = new Map();
const extrasOf = s => { if (s.w == null && !(s.lvl > 0)) return null; const e = {}; if (s.w != null) e.w = s.w; if (s.lvl > 0) e.lvl = s.lvl; return e; };
function dropChest(x, y, z) {                                                   // a chest that is dug up spills what is inside
  const i = idx(x, y, z), c = chests.get(i); if (!c) return;
  for (const s of c) if (s) spawnItem(s.id, s.n, x + .5, y + .5, z + .5, extrasOf(s));
  chests.delete(i);
}

// ---- torch light. A torch is level LMAX; each block away is one level less; solid blocks stop it.
// Chunk meshes read the `light` array when they are built (see emitFace in 04_gl.js), so a change marks the chunks round it dirty.
const N6 = N10.slice(0, 6), lightQ = [];
function lightFlood(sx, sy, sz) {                                               // spread light from a torch (keeps the brighter value where two torches meet)
  const q = [sx, sy, sz, LMAX], i0 = idx(sx, sy, sz); if (light[i0] < LMAX) light[i0] = LMAX;
  for (let h = 0; h < q.length; h += 4) { const x = q[h], y = q[h + 1], z = q[h + 2], l = q[h + 3] - 1; if (l <= 0) continue;
    for (const [dx, dy, dz] of N6) { const nx = x + dx, ny = y + dy, nz = z + dz; if (!inb(nx, ny, nz)) continue;
      const i = idx(nx, ny, nz); if (BD[world[i]].opaque || light[i] >= l) continue; light[i] = l; q.push(nx, ny, nz, l); } }
}
function markLightBox(x, y, z) {                                                // rebuild the chunks the light reaches
  const R = LMAX + 1;
  for (let a = Math.max(0, x - R) >> 4; a <= Math.min(WX - 1, x + R) >> 4; a++) for (let c = Math.max(0, z - R) >> 4; c <= Math.min(WZ - 1, z + R) >> 4; c++) chunks[a * NCZ + c].dirty = true;
}
function relightAround(cx, cy, cz) {                                            // wipe the light near a change, then spread it again from every torch that can reach
  const R = LMAX, x0 = Math.max(0, cx - R), x1 = Math.min(WX - 1, cx + R), y0 = Math.max(0, cy - R), y1 = Math.min(WY - 1, cy + R), z0 = Math.max(0, cz - R), z1 = Math.min(WZ - 1, cz + R);
  for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) { const b = (x * WZ + z) * WY; light.fill(0, b + y0, b + y1 + 1); }
  for (const i of torches) { const [tx, ty, tz] = xyzOf(i); if (Math.abs(tx - cx) <= 2 * R && Math.abs(ty - cy) <= 2 * R && Math.abs(tz - cz) <= 2 * R) lightFlood(tx, ty, tz); }
  markLightBox(cx, cy, cz);
}
function nearTorch(x, y, z) { for (const i of torches) { const [tx, ty, tz] = xyzOf(i); if (Math.abs(tx - x) <= LMAX && Math.abs(ty - y) <= LMAX && Math.abs(tz - z) <= LMAX) return true; } return false; }
function lightTick() { for (let n = 0; n < 2 && lightQ.length; n++) { const [x, y, z] = lightQ.shift(); relightAround(x, y, z); } }
function rebuildLighting() {                                                    // after a world is made or loaded: find the torches and light everything
  torches.clear(); light.fill(0); lightQ.length = 0;
  for (let i = 0; i < world.length; i++) if (isTorchB(world[i])) torches.add(i);
  for (const i of torches) { const [x, y, z] = xyzOf(i); lightFlood(x, y, z); }
}
