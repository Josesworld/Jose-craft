
// ------------------------------------------------------------------ WebGL setup
const cv = $('gl');
const gl = cv.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'high-performance' }) || cv.getContext('experimental-webgl');
if (!gl) { document.body.innerHTML = '<p style="padding:2em;font-size:18px">Sorry, this browser can\'t show 3D graphics (WebGL is switched off or not supported).</p>'; throw new Error('no webgl'); }
// aL is torch light (0 to 1) on a vertex. It adds a warm glow that the time of day can't dim: the brighter of sun and torch wins.
const VS = 'attribute vec3 aP;attribute vec2 aT;attribute float aS;attribute float aL;uniform mat4 uPV,uM;uniform vec3 uCam;uniform float uPt;varying vec2 vT;varying float vS;varying float vL;varying float vD;' +
  'void main(){vec4 w=uM*vec4(aP,1.0);gl_Position=uPV*w;vT=aT;vS=aS;vL=aL;vD=distance(w.xyz,uCam);gl_PointSize=uPt;}';
const FS = '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\nuniform sampler2D uTex;uniform vec3 uFog,uTint;uniform float uNear,uFar,uFogOn,uAlpha,uCut,uLight;varying vec2 vT;varying float vS;varying float vL;varying float vD;' +
  'void main(){vec4 t=texture2D(uTex,vT);if(t.a<uCut)discard;vec3 c=t.rgb*max(vS*uLight*uTint,vec3(1.0,.8,.5)*(.4+.6*vS)*vL);float f=clamp((vD-uNear)/(uFar-uNear),0.0,1.0)*uFogOn;gl_FragColor=vec4(mix(c,uFog,f),t.a*uAlpha);}';
function shader(type, src) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
const prog = gl.createProgram(); gl.attachShader(prog, shader(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FS));
gl.bindAttribLocation(prog, 0, 'aP'); gl.bindAttribLocation(prog, 1, 'aT'); gl.bindAttribLocation(prog, 2, 'aS'); gl.bindAttribLocation(prog, 3, 'aL'); gl.linkProgram(prog);
if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
gl.useProgram(prog);
const L = {}; ['uPV', 'uM', 'uCam', 'uPt', 'uTex', 'uFog', 'uTint', 'uNear', 'uFar', 'uFogOn', 'uAlpha', 'uCut', 'uLight'].forEach(n => L[n] = gl.getUniformLocation(prog, n));
gl.enableVertexAttribArray(0); gl.enableVertexAttribArray(1); gl.enableVertexAttribArray(2); gl.enableVertexAttribArray(3);
const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
gl.uniform1i(L.uTex, 0);
gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

// Every vertex is 7 numbers: x y z, picture u v, shade, torch light. Chunk meshes are built with all 7 (st = 7);
// the small meshes (Jose, items, sky) are built with 6 and get a torch light of 0 added here.
function upload(arr, old, st) {
  if (old && old.buf) gl.deleteBuffer(old.buf);
  if (!arr.length) return { buf: null, count: 0 };
  let f;
  if (st === 7) f = new Float32Array(arr);
  else { const n = arr.length / 6; f = new Float32Array(n * 7); for (let i = 0; i < n; i++) for (let k = 0; k < 6; k++) f[i * 7 + k] = arr[i * 6 + k]; }
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, f, gl.STATIC_DRAW);
  return { buf, count: f.length / 7 };
}
function drawVB(vb, mode) {
  if (!vb || !vb.buf) return; gl.bindBuffer(gl.ARRAY_BUFFER, vb.buf);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 28, 0); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 28, 12); gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 28, 20); gl.vertexAttribPointer(3, 1, gl.FLOAT, false, 28, 24);
  gl.drawArrays(mode == null ? gl.TRIANGLES : mode, 0, vb.count);
}
// ------------------------------------------------------------------ matrices (column-major)
const M4 = () => { const m = new Float32Array(16); m[0] = m[5] = m[10] = m[15] = 1; return m; };
function mMul(a, b) { const o = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k]; o[i * 4 + j] = s; } return o; }
function mT(m, x, y, z) { m[12] += m[0] * x + m[4] * y + m[8] * z; m[13] += m[1] * x + m[5] * y + m[9] * z; m[14] += m[2] * x + m[6] * y + m[10] * z; m[15] += m[3] * x + m[7] * y + m[11] * z; return m; }
function mRY(m, a) { const c = Math.cos(a), s = Math.sin(a); for (let i = 0; i < 4; i++) { const p = m[i], q = m[8 + i]; m[i] = p * c - q * s; m[8 + i] = p * s + q * c; } return m; }
function mRX(m, a) { const c = Math.cos(a), s = Math.sin(a); for (let i = 0; i < 4; i++) { const p = m[4 + i], q = m[8 + i]; m[4 + i] = p * c + q * s; m[8 + i] = -p * s + q * c; } return m; }
function mS(m, x, y, z) { for (let i = 0; i < 4; i++) { m[i] *= x; m[4 + i] *= y; m[8 + i] *= z; } return m; }
function perspective(o, fovy, asp, n, f) { const t = 1 / Math.tan(fovy / 2); o.fill(0); o[0] = t / asp; o[5] = t; o[10] = (f + n) / (n - f); o[11] = -1; o[14] = 2 * f * n / (n - f); return o; }
function lookDir(o, e, d) {
  const f = norm(d), s = norm([f[1] * 0 - f[2] * 1, f[2] * 0 - f[0] * 0, f[0] * 1 - f[1] * 0]), u = [s[1] * f[2] - s[2] * f[1], s[2] * f[0] - s[0] * f[2], s[0] * f[1] - s[1] * f[0]];
  o[0] = s[0]; o[4] = s[1]; o[8] = s[2]; o[1] = u[0]; o[5] = u[1]; o[9] = u[2]; o[2] = -f[0]; o[6] = -f[1]; o[10] = -f[2]; o[3] = o[7] = o[11] = 0;
  o[12] = -(s[0] * e[0] + s[1] * e[1] + s[2] * e[2]); o[13] = -(u[0] * e[0] + u[1] * e[1] + u[2] * e[2]); o[14] = f[0] * e[0] + f[1] * e[1] + f[2] * e[2]; o[15] = 1; return o;
}
const IDENT = M4();

// ------------------------------------------------------------------ chunk meshes
const FACES = [
  { n: [1, 0, 0], c: [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]], s: .8 },
  { n: [-1, 0, 0], c: [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]], s: .8 },
  { n: [0, 1, 0], c: [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]], s: 1, top: 1 },
  { n: [0, -1, 0], c: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]], s: .5, bot: 1 },
  { n: [0, 0, 1], c: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]], s: .65 },
  { n: [0, 0, -1], c: [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]], s: .65 }];
const UNDER = { n: [0, -1, 0], c: [[0, 1, 0], [1, 1, 0], [1, 1, 1], [0, 1, 1]], s: .6, top: 1 };
FACES.forEach(F => { const ax = [0, 1, 2].filter(a => F.n[a] === 0); F.ao = F.c.map(c => { const o = [...F.n], p = [...F.n], q = [...F.n]; o[ax[0]] += c[ax[0]] ? 1 : -1; p[ax[1]] += c[ax[1]] ? 1 : -1; q[ax[0]] += c[ax[0]] ? 1 : -1; q[ax[1]] += c[ax[1]] ? 1 : -1; return [o, p, q]; }); });
const AOS = [.5, .68, .84, 1];
const occ = (x, y, z) => { const b = get(x, y, z); return BD[b].opaque ? 1 : 0; };
function uvOf(tile) { return [tile[0] * TU + EPS, (tile[0] + 1) * TU - EPS, tile[1] * TU + EPS, (tile[1] + 1) * TU - EPS]; }
const lightCurve = l => l > 0 ? Math.pow(l / LMAX, 1.3) : 0;      // torch light level to 0..1 for the shader
function emitFace(a, x, y, z, F, tile, water, low, dk, lit) {
  const [u0, u1, v0, v1] = uvOf(tile), U = [u0, u1, u1, u0], V = [v1, v1, v0, v0], ao = [3, 3, 3, 3], lv = [0, 0, 0, 0];
  if (!water) for (let i = 0; i < 4; i++) { const [o, p, q] = F.ao[i], s1 = occ(x + o[0], y + o[1], z + o[2]), s2 = occ(x + p[0], y + p[1], z + p[2]), cr = occ(x + q[0], y + q[1], z + q[2]); ao[i] = (s1 && s2) ? 0 : 3 - (s1 + s2 + cr); }
  if (lit) {                                   // smooth torch light: average the open cells round each corner (closed cells count as the cell in front of the face)
    const ln = lightAt(x + F.n[0], y + F.n[1], z + F.n[2]);
    for (let i = 0; i < 4; i++) { let s = ln; if (F.ao) { for (const o of F.ao[i]) s += BD[get(x + o[0], y + o[1], z + o[2])].opaque ? ln : lightAt(x + o[0], y + o[1], z + o[2]); } else s = ln * 4;   // the water's underside has no corner data
      lv[i] = lightCurve(s / 4); } }
  const ord = (ao[0] + ao[2] > ao[1] + ao[3]) ? [0, 1, 3, 1, 2, 3] : [0, 1, 2, 0, 2, 3];
  for (const i of ord) { const c = F.c[i]; a.push(x + c[0], y + c[1] - (low && c[1] ? .12 : 0), z + c[2], U[i], V[i], F.s * AOS[ao[i]] * dk, lv[i]); }
}
function emitCross(a, x, y, z, tile, lit) {
  const [u0, u1, v0, v1] = uvOf(tile), lv = lit ? lightCurve(lightAt(x, y, z)) : 0;
  for (const [p0, q0, p1, q1] of [[.15, .15, .85, .85], [.85, .15, .15, .85]]) {
    const v = [[x + p0, y, z + q0, u0, v1], [x + p1, y, z + q1, u1, v1], [x + p1, y + 1, z + q1, u1, v0], [x + p0, y + 1, z + q0, u0, v0]];
    for (const i of [0, 1, 2, 0, 2, 3]) a.push(...v[i], .95, lv); for (const i of [0, 2, 1, 0, 3, 2]) a.push(...v[i], .8, lv);
  }
}
// a smaller box inside a block (for the fence, the torch and the bed). Box corners are inside the block, 0 to 1. The picture is cut out of the tile where the box sits.
// tile can also be a list [top, bottom, sides] when the faces need different pictures.
function emitBox(a, x, y, z, b0, b1, tile, lv, dk) {
  for (let f = 0; f < 6; f++) { const F = FACES[f], c0 = F.c[0], c1 = F.c[1], c2 = F.c[2];
    const [u0, u1, v0, v1] = uvOf(Array.isArray(tile[0]) ? tile[F.n[1] > 0 ? 0 : F.n[1] < 0 ? 1 : 2] : tile), du = u1 - u0, dv = v1 - v0;
    const ua = c0[0] !== c1[0] ? 0 : c0[1] !== c1[1] ? 1 : 2, va = c1[0] !== c2[0] ? 0 : c1[1] !== c2[1] ? 1 : 2;
    for (const i of [0, 1, 2, 0, 2, 3]) { const c = F.c[i], p = [b0[0] + (b1[0] - b0[0]) * c[0], b0[1] + (b1[1] - b0[1]) * c[1], b0[2] + (b1[2] - b0[2]) * c[2]];
      a.push(x + p[0], y + p[1], z + p[2], u0 + (c0[ua] ? 1 - p[ua] : p[ua]) * du, v1 - (c1[va] ? 1 - p[va] : p[va]) * dv, F.s * dk, lv); } }
}
const fenceJoins = b => b === B.FENCE || b === B.GATE || b === B.GATE_OPEN || (BD[b].solid && BD[b].opaque);
function gateAxis(x, y, z) { const j = (dx, dz) => fenceJoins(get(x + dx, y, z + dz)); return j(1, 0) || j(-1, 0) ? 0 : j(0, 1) || j(0, -1) ? 1 : 0; }    // 0: the gate spans along x, 1: along z
function emitShape(a, x, y, z, b, dk, lit) {
  const lv = lit ? lightCurve(lightAt(x, y, z)) : 0;
  if (b === B.BED) {                                                  // four legs, a frame with a white mattress, a pillow at the north end and a blanket over the rest (9/16 of a block high)
    for (const lx of [0, .875]) for (const lz of [0, .875]) emitBox(a, x, y, z, [lx, 0, lz], [lx + .125, .1875, lz + .125], T.planks, lv, dk);
    emitBox(a, x, y, z, [0, .1875, 0], [1, .4375, 1], [T.bedTop, T.planks, T.bedSide], lv, dk);
    emitBox(a, x, y, z, [.0625, .4375, .0625], [.9375, .5625, .375], [T.bedTop, T.bedPillow, T.bedPillow], lv, dk);
    emitBox(a, x, y, z, [0, .4375, .375], [1, .5625, 1], [T.bedTop, T.bedSide, T.bedSide], lv, dk);
    return; }
  if (b === B.POLE) { emitBox(a, x, y, z, [.4375, 0, .4375], [.5625, 1, .5625], T.pole, lv, dk); return; }                    // stage 8: a thin metal pole (street lamps, the hoop's post)
  if (b === B.LAMP) { emitBox(a, x, y, z, [.4375, 0, .4375], [.5625, .5, .5625], T.pole, lv, dk); emitBox(a, x, y, z, [.25, .5, .25], [.75, .92, .75], T.lampOn, 1, 1); emitBox(a, x, y, z, [.18, .92, .18], [.82, 1, .82], T.pole, lv, dk); return; }
  if (b === B.HOOP) {                                                  // a post, a white backboard on the south side of it and an orange rim in front of the board
    emitBox(a, x, y, z, [.4375, 0, .4375], [.5625, .3, .5625], T.pole, lv, dk); emitBox(a, x, y, z, [.4375, .3, .4375], [.5625, 1, .5625], T.pole, lv, dk);
    emitBox(a, x, y, z, [.05, .3, .5625], [.95, 1, .625], T.hoopBoard, lv, dk);
    for (const [lo, hi] of [[[.3, .3, .625], [.7, .35, .67]], [[.3, .3, .93], [.7, .35, .98]], [[.3, .3, .67], [.35, .35, .93]], [[.65, .3, .67], [.7, .35, .93]]]) emitBox(a, x, y, z, lo, hi, T.hoopRim, lv, dk);
    return; }
  if (b === B.CHAIN) {                                                 // a thin post with a mesh panel to each neighbouring chain-link, fence, gate or wall
    emitBox(a, x, y, z, [.4375, 0, .4375], [.5625, 1, .5625], T.pole, lv, dk);
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nb = get(x + dx, y, z + dz); if (!(nb === B.CHAIN || fenceJoins(nb))) continue;
      emitBox(a, x, y, z, [dx > 0 ? .5625 : dx < 0 ? 0 : .46875, 0, dz > 0 ? .5625 : dz < 0 ? 0 : .46875], [dx > 0 ? 1 : dx < 0 ? .4375 : .53125, 1, dz > 0 ? 1 : dz < 0 ? .4375 : .53125], T.chain, lv, dk); }
    return; }
  if (b === B.TORCH) { emitBox(a, x, y, z, [.4375, 0, .4375], [.5625, .6, .5625], T.torch, 1, 1); emitBox(a, x, y, z, [.4375, .6, .4375], [.5625, .75, .5625], T.flame, 1, 1); return; }
  if (isWT(b)) {                                                      // a torch on a wall: a stick set against the wall, with a little bracket
    const n = WTN[b], cx = .5 - n[0] * .3, cz = .5 - n[1] * .3, wx = n[0] ? (n[0] > 0 ? 0 : 1) : cx, wz = n[1] ? (n[1] > 0 ? 0 : 1) : cz;
    emitBox(a, x, y, z, [cx - .0625, .3, cz - .0625], [cx + .0625, .78, cz + .0625], T.torch, 1, 1);
    emitBox(a, x, y, z, [cx - .0625, .78, cz - .0625], [cx + .0625, .93, cz + .0625], T.flame, 1, 1);
    emitBox(a, x, y, z, [Math.min(wx, cx) - (n[0] ? 0 : .03), .3, Math.min(wz, cz) - (n[1] ? 0 : .03)], [Math.max(wx, cx) + (n[0] ? 0 : .03), .37, Math.max(wz, cz) + (n[1] ? 0 : .03)], T.planks, lv, dk);
    return; }
  if (b === B.GATE || b === B.GATE_OPEN) {                            // two posts, and between them a panel that is shut or swung open against the hinge post
    const ax = gateAxis(x, y, z), open = b === B.GATE_OPEN;
    const box = (lo, hi, tile) => emitBox(a, x, y, z, ax ? [lo[2], lo[1], lo[0]] : lo, ax ? [hi[2], hi[1], hi[0]] : hi, tile, lv, dk);
    box([0, 0, .375], [.2, 1, .625], T.planks); box([.8, 0, .375], [1, 1, .625], T.planks);
    if (!open) { box([.2, .28, .4375], [.8, .44, .5625], T.gateWood); box([.2, .66, .4375], [.8, .82, .5625], T.gateWood); box([.45, .44, .4375], [.55, .66, .5625], T.gateWood); }
    else { box([.0625, .28, .625], [.1375, .44, 1], T.gateWood); box([.0625, .66, .625], [.1375, .82, 1], T.gateWood); box([.0625, .44, .9], [.1375, .66, 1], T.gateWood); }
    return; }
  emitBox(a, x, y, z, [.375, 0, .375], [.625, 1, .625], T.planks, lv, dk);                                    // fence post
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { if (!fenceJoins(get(x + dx, y, z + dz))) continue;      // rails reach out to a neighbouring fence or wall
    for (const [r0, r1] of [[.28, .44], [.66, .82]]) {
      const lo = [dx > 0 ? .625 : dx < 0 ? 0 : .4375, r0, dz > 0 ? .625 : dz < 0 ? 0 : .4375], hi = [dx > 0 ? 1 : dx < 0 ? .375 : .5625, r1, dz > 0 ? 1 : dz < 0 ? .375 : .5625];
      emitBox(a, x, y, z, lo, hi, T.planks, lv, dk); } }
}
const chunks = []; for (let cx = 0; cx < NCX; cx++) for (let cz = 0; cz < NCZ; cz++) chunks.push({ cx, cz, o: null, w: null, dirty: true });
const chunkAt = (x, z) => chunks[(x >> 4) * NCZ + (z >> 4)];
function buildChunk(ch) {
  const o = [], w = [], x0 = ch.cx * CS, z0 = ch.cz * CS, lit = torches.size > 0;     // lit: skip all torch light maths while there are no torches
  for (let x = x0; x < x0 + CS; x++) for (let z = z0; z < z0 + CS; z++) { const base = (x * WZ + z) * WY;
    for (let y = 0; y < WY; y++) { const b = world[base + y]; if (!b) continue; const d = BD[b];
      if (d.cross) { emitCross(o, x, y, z, T[b === B.CROP ? cropTileAt(base + y) : d.tiles[0]], lit); continue; }
      const wat = b === B.WATER, low = wat && get(x, y + 1, z) !== B.WATER, dk = y < SEA ? clamp(1 - (SEA - y) * .07, .32, 1) : 1;
      if (d.shape) { emitShape(o, x, y, z, b, dk, lit); continue; }
      for (let f = 0; f < 6; f++) { const F = FACES[f], nb = get(x + F.n[0], y + F.n[1], z + F.n[2]);
        if (BD[nb].opaque || (wat && nb === B.WATER)) continue;
        const tile = T[d.tiles[F.top ? 0 : F.bot ? 1 : 2]];
        if (wat) { emitFace(w, x, y, z, F, tile, true, low, 1, lit); if (F.top) emitFace(w, x, y, z, UNDER, tile, true, low, 1, lit); }
        else emitFace(o, x, y, z, F, tile, false, false, dk, lit); } } }
  ch.o = upload(o, ch.o, 7); ch.w = upload(w, ch.w, 7); ch.dirty = false;
}
function markDirty(x, z) { const c = chunkAt(x, z); if (c) c.dirty = true; }
function rebuildDirty(max) { let n = 0; for (const c of chunks) if (c.dirty) { buildChunk(c); if (++n >= max) break; } }

// ------------------------------------------------------------------ small meshes: Jose, items, sky
const CHS = [.82, .82, 1, .55, .92, .7];
function boxArr(a, x0, y0, z0, x1, y1, z1, tiles, sub) {
  for (let f = 0; f < 6; f++) { const F = FACES[f], t = T[typeof tiles === 'string' ? tiles : tiles[f]]; let [u0, u1, v0, v1] = uvOf(t);
    if (sub) { const du = u1 - u0, dv = v1 - v0; u0 += du * sub[0]; u1 = u0 + du * sub[2]; v0 += dv * sub[1]; v1 = v0 + dv * sub[2]; }
    const U = [u0, u1, u1, u0], V = [v1, v1, v0, v0];
    for (const i of [0, 1, 2, 0, 2, 3]) { const c = F.c[i]; a.push(x0 + (x1 - x0) * c[0], y0 + (y1 - y0) * c[1], z0 + (z1 - z0) * c[2], U[i], V[i], CHS[f]); } }
  return a;
}
const MESH = {
  leg: upload(boxArr([], -2, -12, -2, 2, 0, 2, ['leg', 'leg', 'jeans', 'boot', 'leg', 'leg'])),
  body: upload(boxArr([], -4, 12, -2, 4, 24, 2, ['plaid', 'plaid', 'plaid', 'jeans', 'torsoFront', 'torsoBack'])),
  arm: upload(boxArr([], -2, -10, -2, 2, 2, 2, ['sleeve', 'sleeve', 'plaid', 'skin', 'sleeve', 'sleeve'])),
  head: upload(boxArr([], -4, 0, -4, 4, 8, 4, ['headSideA', 'headSideB', 'hair', 'beard', 'face', 'headBack'])),
  brim: upload(boxArr([], -6, 6.4, -6, 6, 7.4, 6, 'straw')),
  crown: upload(boxArr([], -4.4, 7.4, -4.4, 4.4, 10.4, 4.4, ['hatSide', 'hatSide', 'straw', 'straw', 'hatSide', 'hatSide'])) };
function cardArr(tn) { const [u0, u1, v0, v1] = uvOf(T[tn]), v = [[-.5, -.5, 0, u0, v1], [.5, -.5, 0, u1, v1], [.5, .5, 0, u1, v0], [-.5, .5, 0, u0, v0]], a = [];
  for (const i of [0, 1, 2, 0, 2, 3]) a.push(...v[i], 1); for (const i of [0, 2, 1, 0, 3, 2]) a.push(...v[i], .8); return a; }
const itemVB = {}, partVB = {};
function itemMesh(id, lvl) { const key = id + '_' + (lvl > 0 ? lvl : 0); if (itemVB[key]) return itemVB[key]; let a;
  if (id >= 100) a = cardArr(itemTile(id, lvl));
  else if (BD[id].cross) a = cardArr(BD[id].tiles[0]);
  else if (BD[id].icon) a = cardArr(BD[id].icon);
  else { const t = BD[id].tiles; a = boxArr([], -.5, -.5, -.5, .5, .5, .5, [t[2], t[2], t[0], t[1], t[2], t[2]]); }
  return itemVB[key] = upload(a); }
function partMesh(id) { if (partVB[id]) return partVB[id]; const t = BD[id].tiles || ['white', 'white', 'white']; return partVB[id] = upload(boxArr([], -.5, -.5, -.5, .5, .5, .5, t[2], [.3, .35, .3])); }
const sunVB = upload(cardArr('sun')), moonVB = upload(cardArr('moon'));
const starVB = (() => { const a = [], r = mulberry32(99), [u0, u1, v0, v1] = uvOf(T.white), u = (u0 + u1) / 2, v = (v0 + v1) / 2;
  for (let i = 0; i < 500; i++) { const th = r() * Math.PI * 2, ph = Math.acos(r() * .95 + .05); a.push(Math.sin(ph) * Math.cos(th) * 250, Math.cos(ph) * 250, Math.sin(ph) * Math.sin(th) * 250, u, v, .4 + r() * .6); } return upload(a); })();
const seaVB = (() => { const a = [], [u0, u1, v0, v1] = uvOf(T.sea), u = (u0 + u1) / 2, v = (v0 + v1) / 2, y = SEA + .88, F = 700;
  const rect = (x0, z0, x1, z1) => { const p = [[x0, z1], [x1, z1], [x1, z0], [x0, z0]]; for (const i of [0, 1, 2, 0, 2, 3]) a.push(p[i][0], y, p[i][1], u, v, 1); };
  rect(-F, -F, WX + F, 0); rect(-F, WZ, WX + F, WZ + F); rect(-F, 0, 0, WZ); rect(WX, 0, WX + F, WZ); return upload(a); })();
const lineVB = (() => { const a = [], [u0, u1, v0, v1] = uvOf(T.black), u = (u0 + u1) / 2, v = (v0 + v1) / 2, lo = -.004, hi = 1.004, P8 = [];
  for (let i = 0; i < 8; i++) P8.push([i & 1 ? hi : lo, i & 2 ? hi : lo, i & 4 ? hi : lo]);
  for (const [i, j] of [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]]) a.push(...P8[i], u, v, 1, ...P8[j], u, v, 1); return upload(a); })();
const bobberVB = upload(boxArr([], -.5, -.5, -.5, .5, .5, .5, 'bobber'));        // the fishing float (stage 7)
let fishLineVB = null;                                                           // the line from the rod to the float, rebuilt every frame while fishing
const crackVB = [0, 1, 2, 3, 4].map(s => upload(boxArr([], -.002, -.002, -.002, 1.002, 1.002, 1.002, 'crack' + s)));
// rain: short falling streaks inside a box round the camera (drawn twice, one box above the other, so it can loop)
const rainVB = (() => { const a = [], r = mulberry32(5), [u0, u1, v0, v1] = uvOf(T.white), u = (u0 + u1) / 2, v = (v0 + v1) / 2;
  for (let i = 0; i < 700; i++) { const x = (r() - .5) * 30, z = (r() - .5) * 30, y = r() * 22; a.push(x, y, z, u, v, .8, x - .06, y - 1.3, z, u, v, 1); } return upload(a); })();
// animals (stage 4): boxes in block units, facing +z. Legs hang from a pivot at the top so they can swing.
const AM = {
  chicken: { body: upload(boxArr([], -.14, .2, -.2, .14, .42, .2, 'chickenBody')),
    head: upload(boxArr([], -.08, .38, .1, .08, .58, .26, ['chickenBody', 'chickenBody', 'chickenBody', 'chickenBody', 'chkFace', 'chickenBody'])),
    beak: upload(boxArr([], -.035, .44, .26, .035, .5, .34, 'chkLeg')), comb: upload(boxArr([], -.015, .58, .12, .015, .65, .24, 'comb')),
    tail: upload(boxArr([], -.04, .3, -.27, .04, .52, -.2, 'chickenBody')),
    wingR: upload(boxArr([], .14, .24, -.12, .17, .4, .12, 'chkWing')), wingL: upload(boxArr([], -.17, .24, -.12, -.14, .4, .12, 'chkWing')),
    leg: upload(boxArr([], -.02, -.2, -.02, .02, 0, .02, 'chkLeg')) },
  cow: { body: upload(boxArr([], -.3, .55, -.5, .3, 1.05, .5, ['cowSide', 'cowSide', 'cowTop', 'cowSide', 'cowSide', 'cowSide'])),
    head: upload(boxArr([], -.2, .85, .5, .2, 1.25, .8, ['cowSide', 'cowSide', 'cowSide', 'cowSide', 'cowFace', 'cowSide'])),
    nose: upload(boxArr([], -.14, .85, .8, .14, 1, .86, 'cowNose')), udder: upload(boxArr([], -.1, .47, -.2, .1, .55, .05, 'cowNose')),
    hornL: upload(boxArr([], -.26, 1.22, .55, -.2, 1.34, .6, 'horn')), hornR: upload(boxArr([], .2, 1.22, .55, .26, 1.34, .6, 'horn')),
    tail: upload(boxArr([], -.03, .6, -.56, .03, 1, -.5, 'cowLeg')),
    leg: upload(boxArr([], -.07, -.55, -.07, .07, 0, .07, 'cowLeg')) },
  // stage 6: sheep and pigs, built the same way
  sheep: { body: upload(boxArr([], -.3, .5, -.42, .3, 1, .42, 'sheepWool')),
    head: upload(boxArr([], -.15, .78, .4, .15, 1.08, .7, ['sheepSkin', 'sheepSkin', 'sheepWool', 'sheepSkin', 'sheepFace', 'sheepSkin'])),
    earL: upload(boxArr([], -.25, .93, .5, -.15, .99, .62, 'sheepSkin')), earR: upload(boxArr([], .15, .93, .5, .25, .99, .62, 'sheepSkin')),
    tail: upload(boxArr([], -.06, .75, -.5, .06, .9, -.42, 'sheepWool')),
    leg: upload(boxArr([], -.06, -.5, -.06, .06, 0, .06, 'sheepLeg')) },
  pig: { body: upload(boxArr([], -.26, .36, -.4, .26, .8, .4, 'pigSkin')),
    head: upload(boxArr([], -.2, .44, .4, .2, .84, .68, ['pigSkin', 'pigSkin', 'pigSkin', 'pigSkin', 'pigFace', 'pigSkin'])),
    snout: upload(boxArr([], -.11, .5, .68, .11, .66, .76, 'pigSnout')),
    earL: upload(boxArr([], -.2, .82, .46, -.08, .9, .58, 'pigEar')), earR: upload(boxArr([], .08, .82, .46, .2, .9, .58, 'pigEar')),
    tail: upload(boxArr([], -.03, .6, -.46, .03, .72, -.4, 'pigSkin')),
    leg: upload(boxArr([], -.07, -.36, -.07, .07, 0, .07, 'pigLeg')) } };
