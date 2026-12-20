
// ------------------------------------------------------------------ drawing a frame
const proj = new Float32Array(16), view = new Float32Array(16);
const drawM = (vb, m, mode) => { gl.uniformMatrix4fv(L.uM, false, m); drawVB(vb, mode); };
function skyState() {
  const m = S.time % 1440, ang = (m - 360) / 1440 * Math.PI * 2, sh = Math.sin(ang), Lt = smooth(-.18, .22, sh);
  let sky = mix3([.02, .03, .08], [.53, .77, .98], Lt); const du = clamp(1 - Math.abs(sh) / .28, 0, 1) * .6; sky = mix3(sky, [.98, .58, .36], du);
  let tint = mix3([.55, .62, 1], [1, 1, 1], Lt); tint = mix3(tint, [1, .82, .68], du * .5);
  const sc = seasonSky[calNow().s]; tint = [tint[0] * sc[0], tint[1] * sc[1], tint[2] * sc[2]];          // a little warmer in fall, cooler in winter
  let light = lerp(.3, 1, Lt);
  if (S.rain) { sky = mix3(sky, mix3([.03, .04, .07], [.5, .55, .6], Lt), .7); light *= .8; }     // grey, wetter days
  return { ang, sh, Lt, light, sky, tint };
}
function frustum(m) { const r = i => [m[i], m[4 + i], m[8 + i], m[12 + i]], r3 = r(3), out = [];
  for (const [a, s] of [[r(0), 1], [r(0), -1], [r(1), 1], [r(1), -1], [r(2), 1], [r(2), -1]]) out.push([r3[0] + s * a[0], r3[1] + s * a[1], r3[2] + s * a[2], r3[3] + s * a[3]]); return out; }
function boxVisible(p, x0, y0, z0, x1, y1, z1) { for (const q of p) if (q[0] * (q[0] > 0 ? x1 : x0) + q[1] * (q[1] > 0 ? y1 : y0) + q[2] * (q[2] > 0 ? z1 : z0) + q[3] < 0) return false; return true; }
function billboard(pos, size) { const m = new Float32Array(16); m[0] = view[0] * size; m[1] = view[4] * size; m[2] = view[8] * size; m[4] = view[1] * size; m[5] = view[5] * size; m[6] = view[9] * size; m[8] = view[2]; m[9] = view[6]; m[10] = view[10]; m[12] = pos[0]; m[13] = pos[1]; m[14] = pos[2]; m[15] = 1; return m; }
function render(tt) {
  gl.viewport(0, 0, cv.width, cv.height);
  const sk = skyState(), far = opts.far === 'near' ? 56 : 100;
  let fog = sk.sky, near = far * .45, ffar = far;
  if (S.camWet) { fog = [.06, .2, .42]; near = 1; ffar = 18; }
  gl.clearColor(fog[0], fog[1], fog[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  perspective(proj, 70 * Math.PI / 180, cv.width / cv.height, .05, 500); lookDir(view, S.cam, S.look);
  const PV = mMul(proj, view), fr = frustum(PV), cam = S.cam;
  gl.uniformMatrix4fv(L.uPV, false, PV); gl.uniform3fv(L.uCam, cam); gl.uniform3fv(L.uFog, fog); gl.uniform1f(L.uNear, near); gl.uniform1f(L.uFar, ffar); gl.uniform1f(L.uPt, 1);
  // sky: stars, sun, moon
  gl.disable(gl.CULL_FACE); gl.depthMask(false); gl.enable(gl.BLEND);
  gl.uniform1f(L.uFogOn, 0); gl.uniform1f(L.uLight, 1); gl.uniform3fv(L.uTint, [1, 1, 1]); gl.uniform1f(L.uCut, .1);
  if (!S.camWet && !S.rain) {
    const night = 1 - sk.Lt; if (night > .03) { const m = M4(); mT(m, cam[0], cam[1], cam[2]); gl.uniform1f(L.uAlpha, night * .9); gl.uniform1f(L.uPt, Math.max(1, 1.6 * S.dpr)); drawM(starVB, m, gl.POINTS); gl.uniform1f(L.uPt, 1); }
    gl.uniform1f(L.uAlpha, 1); const sd = norm([Math.cos(sk.ang), Math.sin(sk.ang), .3]);
    drawM(sunVB, billboard([cam[0] + sd[0] * 300, cam[1] + sd[1] * 300, cam[2] + sd[2] * 300], 38));
    drawM(moonVB, billboard([cam[0] - sd[0] * 300, cam[1] - sd[1] * 300, cam[2] - sd[2] * 300], 26));
  }
  // solid world
  gl.depthMask(true); gl.disable(gl.BLEND); gl.enable(gl.CULL_FACE);
  gl.uniform1f(L.uFogOn, 1); gl.uniform1f(L.uLight, sk.light); gl.uniform3fv(L.uTint, sk.tint); gl.uniform1f(L.uAlpha, 1); gl.uniform1f(L.uCut, .5);
  gl.uniformMatrix4fv(L.uM, false, IDENT);
  const vis = [];
  for (const c of chunks) { const x0 = c.cx * CS, z0 = c.cz * CS; if (Math.hypot(x0 + 8 - cam[0], z0 + 8 - cam[2]) > ffar + 24) continue; if (!boxVisible(fr, x0, 0, z0, x0 + CS, WY, z0 + CS)) continue; vis.push(c); drawVB(c.o); }
  drawVB(seaVB); drawSigns();
  for (const e of ents) { const m = M4(); mT(m, e.x, e.y + Math.sin(tt * 2 + e.spin) * .06, e.z); mRY(m, tt * 1.5 + e.spin); mS(m, .26, .26, .26); drawM(itemMesh(e.id, e.ex && e.ex.lvl), m); }
  for (const a of animals) if (Math.hypot(a.x - cam[0], a.z - cam[2]) < ffar + 10) drawAnimal(a, tt);
  for (const n of NPCS) if (Math.hypot(n.x - cam[0], n.z - cam[2]) < ffar + 10) drawNpc(n, tt);
  for (const [i, m] of machines) if (machReady(m) && world[i] !== B.AIR) { const p = xyzOf(i); if (Math.hypot(p[0] - cam[0], p[2] - cam[2]) > 40) continue;       // a finished machine shows what is inside, floating above it
    const mm = M4(); mT(mm, p[0] + .5, p[1] + 1.45 + Math.sin(tt * 2.2 + i) * .08, p[2] + .5); mRY(mm, tt * 1.5); mS(mm, .36, .36, .36); drawM(itemMesh(m.out), mm); }
  const fl = S.mode === 'play' ? fishLine(tt) : null;                                      // the fishing float and the line to it
  if (fl) { const m = M4(); mT(m, fl.bob[0], fl.bob[1], fl.bob[2]); mS(m, .22, .22, .22); drawM(bobberVB, m);
    const [u0, u1, v0, v1] = uvOf(T.white), u = (u0 + u1) / 2, v = (v0 + v1) / 2;
    fishLineVB = upload([fl.tip[0], fl.tip[1], fl.tip[2], u, v, 1, fl.bob[0], fl.bob[1] + .1, fl.bob[2], u, v, 1], fishLineVB); drawM(fishLineVB, IDENT, gl.LINES); }
  for (const p of parts) { const m = M4(); mT(m, p.x, p.y, p.z); mS(m, .11, .11, .11); drawM(partMesh(p.b), m); }
  if (S.mode === 'title' || (opts.third && S.camDist > .8)) drawJose(tt);
  // what Jose is pointing at
  const tg = S.mode === 'play' ? S.target : null;
  if (tg) { gl.enable(gl.BLEND); const m = M4(); mT(m, tg.x, tg.y, tg.z); if (BD[tg.b].low) mS(m, 1, BD[tg.b].low, 1); gl.uniform1f(L.uAlpha, .6); drawM(lineVB, m, gl.LINES);
    if (dig.on && dig.p > 0) { gl.uniform1f(L.uAlpha, 1); gl.uniform1f(L.uCut, .05); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-1, -1); gl.depthMask(false); drawM(crackVB[Math.min(4, Math.floor(dig.p * 5))], m); gl.depthMask(true); gl.disable(gl.POLYGON_OFFSET_FILL); }
    gl.uniform1f(L.uAlpha, 1); gl.disable(gl.BLEND); }
  // water last, see-through
  gl.enable(gl.BLEND); gl.depthMask(false); gl.uniform1f(L.uCut, 0); gl.uniformMatrix4fv(L.uM, false, IDENT);
  for (const c of vis) drawVB(c.w);
  if (S.rain && !S.camWet && rainHere(cam)) {
    gl.uniform1f(L.uFogOn, 0); gl.uniform1f(L.uLight, 1); gl.uniform1f(L.uAlpha, .75); gl.uniform1f(L.uCut, .05); gl.uniform3fv(L.uTint, [.85, .92, 1]);
    if (calNow().s === 3) { gl.uniform3fv(L.uTint, [1, 1, 1]); gl.uniform1f(L.uAlpha, .95); gl.uniform1f(L.uPt, Math.max(2, 2.6 * S.dpr));         // winter: slow white flakes instead of rain streaks
      const f = (tt * 3.5) % 22; for (const k of [0, 22]) { const m = M4(); mT(m, cam[0] + Math.sin(tt * .6) * .8, cam[1] - 11 - f + k, cam[2]); drawM(rainVB, m, gl.POINTS); } gl.uniform1f(L.uPt, 1); }
    else { const f = (tt * 20) % 22; for (const k of [0, 22]) { const m = M4(); mT(m, cam[0], cam[1] - 11 - f + k, cam[2]); drawM(rainVB, m, gl.LINES); } }
    gl.uniform1f(L.uAlpha, 1);
  }
  gl.depthMask(true); gl.disable(gl.BLEND);
}
function drawAnimal(a, tt) {
  const base = M4(); mT(base, a.x, a.y, a.z); mRY(base, a.yaw); if (a.baby > 0) mS(base, .6, .6, .6);                // a baby is a smaller copy
  const part = (vb, x, y, z, rx) => { const m = new Float32Array(base); mT(m, x, y, z); if (rx) mRX(m, rx); drawM(vb, m); }, sw = Math.sin(a.ph) * .7 * a.amt;
  if (a.k === 0) { const M = AM.chicken, bob = Math.abs(Math.sin(a.ph * .5)) * .03 * a.amt;
    for (const k of ['body', 'tail', 'wingR', 'wingL']) part(M[k], 0, 0, 0);
    for (const k of ['head', 'beak', 'comb']) part(M[k], 0, bob, 0);
    part(M.leg, -.06, .2, 0, sw); part(M.leg, .06, .2, 0, -sw);
  } else if (a.k === 1) { const M = AM.cow;
    for (const k of ['body', 'head', 'nose', 'udder', 'hornL', 'hornR', 'tail']) part(M[k], 0, 0, 0);
    part(M.leg, -.2, .55, .38, sw); part(M.leg, .2, .55, .38, -sw); part(M.leg, -.2, .55, -.38, -sw); part(M.leg, .2, .55, -.38, sw);
  } else if (a.k === 2) { const M = AM.sheep;
    for (const k of ['body', 'head', 'earL', 'earR', 'tail']) part(M[k], 0, 0, 0);
    part(M.leg, -.17, .5, .27, sw); part(M.leg, .17, .5, .27, -sw); part(M.leg, -.17, .5, -.27, -sw); part(M.leg, .17, .5, -.27, sw);
  } else { const M = AM.pig;
    for (const k of ['body', 'head', 'snout', 'earL', 'earR', 'tail']) part(M[k], 0, 0, 0);
    part(M.leg, -.15, .36, .28, sw); part(M.leg, .15, .36, .28, -sw); part(M.leg, -.15, .36, -.28, -sw); part(M.leg, .15, .36, -.28, sw); }
  if (a.ready) { const A = ANI[a.k], m = M4(); mT(m, a.x, a.y + A.h + .4 + Math.sin(tt * 3) * .07, a.z); mRY(m, tt * 2); mS(m, .34, .34, .34); drawM(itemMesh(A.prod), m); }   // a floating egg or milk bottle: ready to collect
}
function drawJose(tt) {
  const base = M4(); mT(base, P.x, P.y, P.z); mRY(base, P.bodyYaw); mS(base, PXS, PXS, PXS);
  const sw = Math.sin(P.walkPhase) * .75 * P.walkAmt;
  let armR = -sw; if (dig.on && S.mode === 'play') armR = -1.3 - Math.abs(Math.sin(tt * 14)) * .7; else if (P.punch > 0) armR = -1.4 * Math.sin(P.punch / .25 * Math.PI);
  const part = (vb, x, y, z, rx) => { const m = new Float32Array(base); mT(m, x, y, z); if (rx) mRX(m, rx); drawM(vb, m); return m; };
  part(MESH.leg, -2, 12, 0, sw); part(MESH.leg, 2, 12, 0, -sw); drawM(MESH.body, base);
  part(MESH.arm, 6, 22, 0, sw); const ra = part(MESH.arm, -6, 22, 0, armR);
  const it = inv[sel]; if (it && S.mode !== 'title') { const m = new Float32Array(ra); mT(m, 0, -9.5, 2.8); mRY(m, .6); mS(m, 4, 4, 4); drawM(itemMesh(it.id, it.lvl), m); }
  const hm = new Float32Array(base); mT(hm, 0, 24, 0); mRY(hm, clamp(angDiff(P.yaw, P.bodyYaw), -1, 1)); mRX(hm, clamp(-P.pitch * .7, -.6, .6));
  drawM(MESH.head, hm); drawM(MESH.brim, hm); drawM(MESH.crown, hm);
}
// ------------------------------------------------------------------ sounds (made on the fly, no files)
let AC = null;
function audio() { if (!AC) { const C = window.AudioContext || window.webkitAudioContext; if (C) try { AC = new C(); } catch (e) {} } if (AC && AC.state === 'suspended') AC.resume().catch(() => {}); return AC; }
const SND = { grass: [700, .25], dirt: [600, .3], mud: [380, .35], sand: [1600, .22], stone: [2400, .22], wood: [1100, .3], leaves: [3200, .16] };
function noise(dur, freq, vol, q) {
  if (!opts.sound || !AC || AC.state !== 'running') return;
  const n = Math.max(1, Math.floor(AC.sampleRate * dur)), buf = AC.createBuffer(1, n, AC.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2);
  const s = AC.createBufferSource(); s.buffer = buf; const f = AC.createBiquadFilter(); f.type = q ? 'bandpass' : 'lowpass'; f.frequency.value = freq; if (q) f.Q.value = q;
  const g = AC.createGain(); g.gain.value = vol; s.connect(f); f.connect(g); g.connect(AC.destination); s.start();
}
function tone(freq, dur, vol) {
  if (!opts.sound || !AC || AC.state !== 'running') return; const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime;
  o.type = 'square'; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(freq * 1.5, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur); o.connect(g); g.connect(AC.destination); o.start(); o.stop(t + dur);
}
function digSound(b, done) { const s = SND[BD[b].sound] || SND.dirt; noise(done ? .18 : .07, s[0], done ? s[1] * 1.3 : s[1], BD[b].sound === 'wood' ? 3 : 0); }
function placeSound(b) { const s = SND[BD[b].sound] || SND.dirt; noise(.1, s[0] * .7, s[1] * 1.2); }
function pickupSound() { tone(660, .09, .06); }
