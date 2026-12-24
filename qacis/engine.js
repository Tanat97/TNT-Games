/* Türmədən Qaçış — mühərrik: teksturalar, bişirilmiş işıq, otaqlar, qapılar, toqquşma */
'use strict';
const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
function rng(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const hex = {}, rgb = c => hex[c] ||= (n => [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255].map(v => v * v))(parseInt(c.slice(1), 16));

/* ---------- teksturalar ---------- */
const FONT = '"Fira Sans Condensed","Arial Narrow",Arial,sans-serif', HAND = 'Caveat,"Segoe Print",cursive';
function canvasTex(w, h, draw, sc) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); draw(x, w, h);
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; t.sc = sc || 1;
  if (sc) t.wrapS = t.wrapT = THREE.RepeatWrapping; else if ((w & (w - 1)) || (h & (h - 1))) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; }
  t.redraw = d => { x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; d(x, w, h); t.needsUpdate = true; };
  return t;
}
const TR = rng(77);
function grain(x, w, h, n, a, big) {
  for (let i = 0; i < n; i++) { x.fillStyle = TR() < .5 ? `rgba(0,0,0,${TR() * a})` : `rgba(255,255,255,${TR() * a})`; const s = TR() * big + .6; x.fillRect(TR() * w, TR() * h, s, s); }
}
function stains(x, w, h, n, a) {
  for (let i = 0; i < n; i++) { const r = 20 + TR() * w * .2, cx = r + TR() * (w - 2 * r), cy = r + TR() * (h - 2 * r), g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, `rgba(30,24,16,${a * TR()})`); g.addColorStop(1, 'rgba(30,24,16,0)'); x.fillStyle = g; x.fillRect(cx - r, cy - r, 2 * r, 2 * r); }
}
const texs = {}, tex = (k, make) => texs[k] ||= make();
const T_ = {
  white: () => tex('white', () => canvasTex(64, 64, (x, w, h) => { x.fillStyle = '#f4f4f4'; x.fillRect(0, 0, w, h); grain(x, w, h, 260, .06, 3); }, 1)),
  conc: () => tex('conc', () => canvasTex(512, 512, (x, w, h) => { x.fillStyle = '#b9b7b0'; x.fillRect(0, 0, w, h); stains(x, w, h, 16, .35); grain(x, w, h, 5000, .12, 3); x.strokeStyle = 'rgba(40,36,30,.35)'; x.lineWidth = 1.5; for (let i = 0; i < 4; i++) { let a = 60 + TR() * 380, b = 60 + TR() * 380; x.beginPath(); x.moveTo(a, b); for (let k = 0; k < 7; k++) x.lineTo(a = clamp(a + (TR() - .5) * 80, 4, 508), b = clamp(b + (TR() - .5) * 80, 4, 508)); x.stroke(); } }, 3)),
  lino: () => tex('lino', () => canvasTex(512, 512, (x, w, h) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? '#9aa79b' : '#c9c8b6'; x.fillRect(i * 128, j * 128, 128, 128); x.fillStyle = `rgba(0,0,0,${TR() * .09})`; x.fillRect(i * 128, j * 128, 128, 128); x.strokeStyle = 'rgba(30,30,25,.5)'; x.lineWidth = 2; x.strokeRect(i * 128, j * 128, 128, 128); } stains(x, w, h, 10, .3); grain(x, w, h, 3500, .09, 3); }, 2.4)),
  tile: () => tex('tile', () => canvasTex(512, 512, (x, w, h) => { x.fillStyle = '#7d8683'; x.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const v = 218 + TR() * 26 | 0; x.fillStyle = `rgb(${v},${v},${v - 4})`; x.fillRect(i * 64 + 2, j * 64 + 2, 60, 60); x.fillStyle = 'rgba(255,255,255,.5)'; x.fillRect(i * 64 + 5, j * 64 + 5, 50, 4); } stains(x, w, h, 9, .22); }, 1.6)),
  wood: () => tex('wood', () => canvasTex(512, 512, (x, w, h) => { for (let j = 0; j < 8; j++) { const v = TR() * 26 | 0; x.fillStyle = `rgb(${196 - v},${150 - v},${104 - v})`; x.fillRect(0, j * 64, w, 64); for (let k = 0; k < 14; k++) { x.strokeStyle = `rgba(70,40,18,${.08 + TR() * .16})`; x.beginPath(); const y = j * 64 + TR() * 64; x.moveTo(0, y); x.bezierCurveTo(170, y + 6 * TR(), 340, y - 6 * TR(), 512, y); x.stroke(); } x.fillStyle = 'rgba(30,14,4,.55)'; x.fillRect(0, j * 64, w, 2); x.fillRect((j * 197) % 512, j * 64, 2, 64); } }, 1.8)),
  metal: () => tex('metal', () => canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#d6d8d8'; x.fillRect(0, 0, w, h); for (let i = 0; i < 500; i++) { x.fillStyle = `rgba(${TR() < .5 ? '0,0,0' : '255,255,255'},${TR() * .06})`; x.fillRect(0, TR() * h, w, 1); } grain(x, w, h, 500, .2, 2); }, 1)),
  brick: () => tex('brick', () => canvasTex(512, 512, (x, w, h) => { x.fillStyle = '#8b8174'; x.fillRect(0, 0, w, h); for (let j = 0; j < 16; j++) for (let i = -1; i < 8; i++) { const v = TR() * 40 | 0; x.fillStyle = `rgb(${176 - v},${116 - v},${90 - v})`; const px = i * 64 + (j % 2) * 32; x.fillRect(px + 2, j * 32 + 2, 60, 28); if (px < 0) x.fillRect(px + 514, j * 32 + 2, 60, 28); } grain(x, w, h, 5000, .14, 3); stains(x, w, h, 10, .3); }, 2)),
  asph: () => tex('asph', () => canvasTex(512, 512, (x, w, h) => { x.fillStyle = '#8d8f92'; x.fillRect(0, 0, w, h); grain(x, w, h, 14000, .25, 2.4); stains(x, w, h, 14, .3); }, 4)),
  cloth: () => tex('cloth', () => canvasTex(128, 128, (x, w, h) => { x.fillStyle = '#dcdcdc'; x.fillRect(0, 0, w, h); for (let i = 0; i < 128; i += 4) { x.fillStyle = 'rgba(0,0,0,.09)'; x.fillRect(i, 0, 2, h); x.fillRect(0, i, w, 2); } }, .5)),
  wall: (lo, hi) => tex('wall' + lo + hi, () => canvasTex(512, 512, (x, w, h) => {
    x.fillStyle = hi; x.fillRect(0, 0, w, h); const y = h * (1 - 1.35 / 3); x.fillStyle = lo; x.fillRect(0, y, w, h - y); x.fillStyle = 'rgba(20,20,15,.55)'; x.fillRect(0, y - 2, w, 5);
    stains(x, w, h, 8, .17); grain(x, w, h, 4500, .08, 3);
    for (let i = 0; i < 9; i++) { x.fillStyle = 'rgba(190,184,168,.8)'; const a = 20 + TR() * 440, b = y + 10 + TR() * (h - y - 40); x.beginPath(); for (let k = 0; k < 8; k++) x.lineTo(a + Math.cos(k / 8 * TAU) * (4 + TR() * 12), b + Math.sin(k / 8 * TAU) * (3 + TR() * 8)); x.fill(); }
    x.fillStyle = 'rgba(20,16,10,.35)'; x.fillRect(0, h - 22, w, 22);
  }, 3))
};

/* ---------- material: işıq təpələrə bişirilib, UV fənər isə canlıdır ---------- */
const U = { uTorch: { value: new THREE.Vector4(0, 0, 0, 0) }, uTDir: { value: new THREE.Vector3(0, 0, -1) }, uFog: { value: new THREE.Color(.012, .018, .03) }, uFogD: { value: .012 } };
const VS = `attribute vec3 tint; attribute vec3 lit; varying vec2 vU; varying vec3 vC; varying vec3 vT; varying vec3 vP; varying vec3 vN; uniform vec3 uAmb;
void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; vN=normalize(mat3(modelMatrix)*normal); vU=uv; vT=tint;
#ifdef DYN
vC=tint*(lit.x>1.5?vec3(lit.x):uAmb*(.62+.38*vN.y+.18*vN.x+.12*vN.z));
#else
vC=tint*lit;
#endif
gl_Position=projectionMatrix*viewMatrix*w; }`;
const FS = `uniform sampler2D map; uniform vec4 uTorch; uniform vec3 uTDir; uniform vec3 uFog; uniform float uFogD; varying vec2 vU; varying vec3 vC; varying vec3 vT; varying vec3 vP; varying vec3 vN;
void main(){ vec4 m=texture2D(map,vU);
#ifdef CUT
if(m.a<.4) discard;
#endif
vec3 a=m.rgb*m.rgb; vec3 c=a*vC; vec3 d=vP-cameraPosition; float l=length(d);
if(uTorch.w>0.){ vec3 e=vP-uTorch.xyz; float k=length(e); e/=max(k,.001); float s=smoothstep(.8,.95,dot(e,uTDir))*max(0.,-dot(normalize(vN),e))/(1.+k*k*.18); c+=(a*vT*.6+.1)*vec3(.55,.12,1.7)*s*uTorch.w; }
c=mix(uFog,c,exp(-l*uFogD)); c=c*(1.+c*.16)/(1.+c*.72); gl_FragColor=vec4(sqrt(c),1.); }`;
const mats = new Map();
function matFor(t, cut) { const k = t.uuid + cut; if (!mats.has(k)) mats.set(k, new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: { map: { value: t }, uAmb: { value: new THREE.Vector3(1, 1, 1) }, ...U }, defines: cut ? { CUT: 1 } : {}, side: cut ? THREE.DoubleSide : THREE.FrontSide })); return mats.get(k); }
const dynMat = amb => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: { map: { value: T_.white() }, uAmb: { value: amb }, ...U }, defines: { DYN: 1 } });

/* ---------- həndəsə torbası ---------- */
const m4 = new THREE.Matrix4(), v3 = new THREE.Vector3(), eul = new THREE.Euler();
const G_ = {}, geo = (k, f) => G_[k] ||= f();
const cylG = (a, b, h, s = 16) => geo(['c', a, b, h, s] + '', () => new THREE.CylinderGeometry(a, b, h, s));
const sphG = (r, s = 16) => geo(['s', r, s] + '', () => new THREE.SphereGeometry(r, s, s * .75 | 0));
class Bag {
  constructor(room, x = 0, y = 0, z = 0, mat) { this.room = room; this.p = [x, y, z]; this.b = new Map(); this.g = new THREE.Group(); this.g.position.set(x, y, z); this.mat = mat; }
  batch(t, cut) { const k = t.uuid + !!cut; if (!this.b.has(k)) this.b.set(k, { t, cut: !!cut, p: [], n: [], u: [], c: [], e: [], i: [] }); return this.b.get(k); }
  /* ox: 0=x 1=y 2=z normalı; a,b — digər iki oxda aralıq (dövri ardıcıllıqla) */
  face(ax, sg, at, a0, a1, b0, b1, t, col, seg = .5, em = 0, xf) {
    const B = this.batch(t), u = (ax + 1) % 3, v = (ax + 2) % 3, nu = clamp(Math.ceil((a1 - a0) / seg), 1, 60), nv = clamp(Math.ceil((b1 - b0) / seg), 1, 60), s = B.p.length / 3, c = rgb(col), n = [0, 0, 0]; n[ax] = sg;
    const nn = xf ? v3.set(...n).transformDirection(xf).toArray() : n;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const q = [0, 0, 0]; q[ax] = at; q[u] = lerp(a0, a1, i / nu); q[v] = lerp(b0, b1, j / nv);
      const w = [q[0] + this.p[0], q[1] + this.p[1], q[2] + this.p[2]];
      B.u.push((ax === 0 ? w[2] : w[0]) / t.sc, (ax === 1 ? w[2] : w[1]) / t.sc);
      if (xf) { v3.set(...q).applyMatrix4(xf); B.p.push(v3.x, v3.y, v3.z); } else B.p.push(...q);
      B.n.push(...nn); B.c.push(...c); B.e.push(em);
      if (i < nu && j < nv) { const a = s + j * (nu + 1) + i, d = a + nu + 1; sg > 0 ? B.i.push(a, a + 1, d + 1, a, d + 1, d) : B.i.push(a, d + 1, a + 1, a, d, d + 1); }
    }
  }
  box(x, y, z, w, h, d, t, col, o = {}) {
    const lo = [x - w / 2, y, z - d / 2], hi = [x + w / 2, y + h, z + d / 2]; let xf = null;
    if (o.ry || o.rx || o.rz) { const c = new THREE.Matrix4().makeTranslation(x, y + h / 2, z), r = new THREE.Matrix4().makeRotationFromEuler(eul.set(o.rx || 0, o.ry || 0, o.rz || 0)); xf = c.clone().multiply(r).multiply(new THREE.Matrix4().makeTranslation(-x, -y - h / 2, -z)); }
    for (let ax = 0; ax < 3; ax++) for (const sg of [1, -1]) { if (ax === 1 && sg < 0 && y + this.p[1] < .02) continue; const u = (ax + 1) % 3, v = (ax + 2) % 3; this.face(ax, sg, sg > 0 ? hi[ax] : lo[ax], lo[u], hi[u], lo[v], hi[v], t, col, o.seg || .6, o.em || 0, xf); }
    if (o.solid) solid(lo[0] + this.p[0], lo[2] + this.p[2], hi[0] + this.p[0], hi[2] + this.p[2], y + h + this.p[1], this.room);
    else if (o.occ && this.room) this.room.occ.push([lo[0], lo[1], lo[2], hi[0], hi[1], hi[2]]);
    return this;
  }
  geo(g, x, y, z, t, col, o = {}) {
    const B = this.batch(t, o.cut), s = B.p.length / 3, p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv, c = rgb(col), sc = o.s || [1, 1, 1];
    m4.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(eul.set(o.rx || 0, o.ry || 0, o.rz || 0, 'YXZ')), new THREE.Vector3(...sc)); const nm = new THREE.Matrix3().getNormalMatrix(m4);
    for (let i = 0; i < p.count; i++) { v3.fromBufferAttribute(p, i).applyMatrix4(m4); B.p.push(v3.x, v3.y, v3.z); v3.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); B.n.push(v3.x, v3.y, v3.z); B.u.push(uv.getX(i), uv.getY(i)); B.c.push(...c); B.e.push(o.em || 0); }
    if (g.index) for (let i = 0; i < g.index.count; i++) B.i.push(s + g.index.getX(i)); else for (let i = 0; i < p.count; i++) B.i.push(s + i);
    return this;
  }
  cyl(x, y, z, a, b, h, t, col, o) { return this.geo(cylG(a, b, h, (o && o.n) || 16), x, y + h / 2, z, t, col, o); }
  sph(x, y, z, r, t, col, o) { return this.geo(sphG(r), x, y, z, t, col, o); }
  /* lövhə: f — hansı tərəfə baxır (n,s,e,w) */
  sign(x, y, z, w, h, f, t, o = {}) { const ry = { s: 0, e: Math.PI / 2, n: Math.PI, w: -Math.PI / 2, u: 0 }[f]; return this.geo(geo('pl', () => new THREE.PlaneGeometry(1, 1)), x, y, z, t, o.col || '#ffffff', { ry: o.ry === undefined ? ry : o.ry, rx: f === 'u' ? -Math.PI / 2 : 0, rz: o.rz || 0, s: [w, h, 1], em: o.em, cut: o.cut }); }
  build(parent) {
    for (const B of this.b.values()) {
      const g = new THREE.BufferGeometry(), L = new Float32Array(B.p.length);
      for (let i = 0; i < B.e.length; i++) {
        if (B.e[i]) { L[i * 3] = L[i * 3 + 1] = L[i * 3 + 2] = B.e[i]; continue; }
        if (this.mat || !this.room) { L[i * 3] = 1; continue; }
        const k = i * 3, l = bake(this.room, B.p[k] + this.p[0], B.p[k + 1] + this.p[1], B.p[k + 2] + this.p[2], B.n[k], B.n[k + 1], B.n[k + 2]); L[k] = l[0]; L[k + 1] = l[1]; L[k + 2] = l[2];
      }
      const A = (n, a, s) => g.setAttribute(n, new THREE.BufferAttribute(a instanceof Float32Array ? a : new Float32Array(a), s));
      A('position', B.p, 3); A('normal', B.n, 3); A('uv', B.u, 2); A('tint', B.c, 3); A('lit', L, 3); g.setIndex(B.i);
      this.g.add(new THREE.Mesh(g, this.mat || matFor(B.t, B.cut)));
    }
    this.b.clear(); if (parent) parent.add(this.g); return this;
  }
}

/* ---------- işıq ---------- */
const JIT = [[-.22, 0, -.1], [.22, 0, .1], [.05, 0, -.22], [-.05, 0, .22]], lOut = [0, 0, 0];
function blocked(o, ax, ay, az, bx, by, bz) {
  let t0 = 0, t1 = 1; const p = [ax, ay, az], d = [bx - ax, by - ay, bz - az];
  for (let k = 0; k < 3; k++) { if (Math.abs(d[k]) < 1e-6) { if (p[k] < o[k] || p[k] > o[k + 3]) return false; continue; } let a = (o[k] - p[k]) / d[k], b = (o[k + 3] - p[k]) / d[k]; if (a > b) { const q = a; a = b; b = q; } if (a > t0) t0 = a; if (b < t1) t1 = b; if (t0 >= t1) return false; }
  return true;
}
function bake(R, x, y, z, nx, ny, nz) {
  const o = lOut, A = R.amb; let ao = 1; const ex = x + nx * .04, ey = y + ny * .04, ez = z + nz * .04;
  const dx = Math.min(x - R.x0, R.x1 - x), dz = Math.min(z - R.z0, R.z1 - z), dy = R.sky ? y : Math.min(y, R.h - y), q = d => 1 - .42 * Math.exp(-Math.max(0, d) / .28);
  if (Math.abs(nx) < .5) ao *= q(dx); if (Math.abs(nz) < .5) ao *= q(dz); if (Math.abs(ny) < .5) ao *= q(dy);
  if (ny > .5 && y < .05 || Math.abs(ny) < .5 && (dx < .02 || dz < .02)) for (const b of R.occ) {
    const a = Math.max(b[0] - ex, 0, ex - b[3]), c = Math.max(b[1] - ey, 0, ey - b[4]), e = Math.max(b[2] - ez, 0, ez - b[5]), D = Math.sqrt(a * a + c * c + e * e); if (D < 1) ao *= 1 - .5 * Math.exp(-D / .22);
  }
  const hemi = (.8 + .2 * ny) * ao; o[0] = A[0] * hemi; o[1] = A[1] * hemi; o[2] = A[2] * hemi;
  for (const L of R.lamps) {
    let vis = 0;
    for (const j of JIT) { const lx = L.x + j[0], lz = L.z + j[2]; let hit = false; for (const b of R.occ) if (blocked(b, ex, ey, ez, lx, L.y, lz)) { hit = true; break; } if (!hit) vis += .25; }
    const ax = L.x - x, ay = L.y - y, az = L.z - z, d2 = ax * ax + ay * ay + az * az, d = Math.sqrt(d2), nl = Math.max(0, (nx * ax + ny * ay + nz * az) / d * .85 + .15), k = L.i * (nl * vis / (d2 + .7) + .012 * ao);
    o[0] += L.c[0] * k; o[1] += L.c[1] * k; o[2] += L.c[2] * k;
  }
  if (R.sun) { const s = R.sun; let hit = false; for (const b of R.occ) if (blocked(b, ex, ey, ez, ex + s.d[0] * 30, ey + s.d[1] * 30, ez + s.d[2] * 30)) { hit = true; break; } if (!hit) { const k = Math.max(0, nx * s.d[0] + ny * s.d[1] + nz * s.d[2]); for (let c = 0; c < 3; c++) o[c] += s.c[c] * k; } }
  return o;
}
function lightAt(R, x, y, z, out) {
  let r = R.amb[0], g = R.amb[1], b = R.amb[2];
  for (const L of R.lamps) { const d2 = (L.x - x) ** 2 + (L.y - y) ** 2 + (L.z - z) ** 2, k = L.i * .75 / (d2 + 1.6); r += L.c[0] * k; g += L.c[1] * k; b += L.c[2] * k; }
  if (R.sun) { r += R.sun.c[0] * .7; g += R.sun.c[1] * .7; b += R.sun.c[2] * .7; }
  return out.set(r, g, b);
}

/* ---------- dünya ---------- */
const scene = new THREE.Scene(), rooms = {}, doors = {}, solids = [], targets = [], dyn = {};
function solid(x0, z0, x1, z1, h, room, extra) { const s = Object.assign({ x0, z0, x1, z1, h, on: true }, extra); solids.push(s); if (room && !(extra && extra.noOcc)) room.occ.push([x0, 0, z0, x1, h, z1]); return s; }
const roomAt = (x, z, m = .16) => { for (const k in rooms) { const r = rooms[k]; if (x > r.x0 - m && x < r.x1 + m && z > r.z0 - m && z < r.z1 + m) return r; } return null; };
function addRoom(id, name, r, o) {
  const R = rooms[id] = Object.assign({ id, name, x0: r[0], z0: r[1], x1: r[2], z1: r[3], h: 3, occ: [], holes: [], doors: [], lamps: [], amb: [.1, .1, .1] }, o);
  R.bag = new Bag(R); scene.add(R.bag.g); return R;
}
function lamp(R, x, z, c, i, o = {}) {
  const y = o.y || R.h - .12; R.lamps.push({ x, y: y - .1, z, c: rgb(c), i });
  if (o.hide) return; const b = R.bag;
  if (o.bulb) { b.cyl(x, y + .02, z, .012, .012, R.h - y - .02, T_.white(), '#222222', { n: 6 }); b.sph(x, y - .02, z, .06, T_.white(), c, { em: 5 }); }
  else { const w = o.along ? .16 : 1.2, d = o.along ? 1.2 : .16; b.box(x, y + .03, z, w + .1, .07, d + .1, T_.metal(), '#8c9290'); b.box(x, y - .015, z, w, .045, d, T_.white(), c, { em: 4.2 }); }
  halo(R, x, y, z, c, o.bulb ? .7 : 1.5);
}
const haloTex = () => tex('halo', () => canvasTex(128, 128, (x) => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,.85)'); g.addColorStop(.25, 'rgba(255,255,255,.28)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); }));
function halo(R, x, y, z, c, s, op = .5) { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: c, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false })); m.position.set(x, y, z); m.scale.set(s, s, 1); R.bag.g.add(m); return m; }

/* Qapı: wall — 'x' (divar x sabitdir) və ya 'z' */
function addDoor(id, a, b, wall, at, c, o = {}) {
  const D = doors[id] = Object.assign({ id, a: rooms[a], b: rooms[b], wall, at, c, w: 1.1, h: 2.15, kind: 'metal', k: 0, open: false, see: false }, o);
  [D.a, D.b].forEach(R => { R.holes.push({ wall, at, c, w: D.w, h: D.h }); R.doors.push(D); });
  const X = wall === 'x'; D.x = X ? at : c; D.z = X ? c : at; const hw = D.w / 2;
  D.s = X ? solid(at - .12, c - hw, at + .12, c + hw, D.h, null, { see: D.see, door: D }) : solid(c - hw, at - .12, c + hw, at + .12, D.h, null, { see: D.see, door: D });
  return D;
}
function buildDoor(D) {
  const X = D.wall === 'x', hw = D.w / 2, M = T_.metal(), W = T_.white(), fr = D.frame || '#3b4442';
  const B = (bag, u, y, n, wu, h, dn, t, col, o) => X ? bag.box(n, y, u, dn, h, wu, t, col, o) : bag.box(u, y, n, wu, h, dn, t, col, o);
  D.fr = new Bag(D.a, D.x, 0, D.z); [-1, 1].forEach(s => B(D.fr, s * (hw - .02), 0, 0, .08, D.h, .36, M, fr)); B(D.fr, 0, D.h - .06, 0, D.w + .04, .1, .36, M, fr); D.fr.face(1, 1, .004, ...(X ? [-hw, hw, -.16, .16] : [-.16, .16, -hw, hw]), T_.conc(), '#777777'); D.fr.build(scene);
  const leaves = D.dbl ? [-1, 1] : [0]; D.leaf = leaves.map(sd => {
    const lw = D.dbl ? hw : D.w, off = D.dbl ? sd * hw / 2 : 0, piv = D.swing ? -hw : 0, L = new Bag(D.a, D.x + (X ? 0 : off + piv), 0, D.z + (X ? off + piv : 0)), sh = -piv, w = lw - (D.dbl ? .02 : .1), hh = D.h - .08;
    if (D.kind === 'bars') { const n = Math.max(4, Math.round(w / .135)); for (let i = 0; i <= n; i++) { const u = -w / 2 + i / n * w; L.geo(cylG(.017, .017, hh, 7), X ? 0 : u + sh, hh / 2 + .02, X ? u + sh : 0, M, D.col || '#5a6563'); } [.05, 1.02, hh - .06].forEach(y => B(L, sh, y, 0, w, .06, .045, M, D.col || '#4a5452')); B(L, sh + w / 2 - .1, .92, 0, .18, .26, .07, M, '#8f8a5c'); }
    else if (D.kind === 'wood') { B(L, sh, .02, 0, w, hh, .055, T_.wood(), '#8a5a3a'); [[.25, .75], [1.15, .8]].forEach(([y, h]) => B(L, sh, y, 0, w - .32, h, .075, T_.wood(), '#6d4128')); [-1, 1].forEach(s => L.sph(X ? s * .07 : sh + w / 2 - .1, 1.02, X ? sh + w / 2 - .1 : s * .07, .035, M, '#d8b45a')); }
    else if (D.kind === 'shutter') { for (let i = 0; i < 14; i++) B(L, 0, .02 + i * hh / 14, 0, w, hh / 14 - .015, .05 + (i % 2) * .015, M, '#8e9694'); B(L, 0, 0, 0, w, .07, .09, M, '#c39a34'); }
    else if (D.kind === 'gate') { B(L, 0, .02, 0, w, hh, .1, M, '#3f4b4c'); for (let i = 0; i < 4; i++) B(L, 0, .15 + i * hh / 4, 0, w - .12, .1, .17, M, '#2b3435'); for (let i = 0; i < 5; i++) B(L, -w / 2 + .2 + i * (w - .4) / 4, .02, 0, .08, hh, .15, M, '#4b5859'); }
    else { B(L, sh, .02, 0, w, hh, .06, M, D.col || '#5c6f6b'); B(L, sh, .3, 0, w - .24, .08, .085, M, '#46544f'); B(L, sh, hh - .35, 0, w - .24, .08, .085, M, '#46544f'); B(L, sh, 1.45, 0, .34, .24, .075, W, '#0d1412'); [-1, 1].forEach(s => B(L, sh + w / 2 - .14, .95, s * .05, .05, .22, .05, M, '#b9bdb8')); }
    L.build(scene); return { L, sd };
  });
  /* kod paneli */
  if (D.pad) { const [side, dir] = D.pad, u = D.c + dir * (hw + .22), n = D.at + side * .16, P = new Bag(side > 0 ? (X ? (D.a.x0 > D.at ? D.a : D.b) : (D.a.z0 > D.at ? D.a : D.b)) : (X ? (D.a.x0 > D.at ? D.b : D.a) : (D.a.z0 > D.at ? D.b : D.a)), X ? n : u, 1.2, X ? u : n);
    B(P, 0, 0, 0, .2, .3, .05, M, '#23292a'); P.sign(X ? side * .027 : 0, .15, X ? 0 : side * .027, .17, .27, X ? (side > 0 ? 'e' : 'w') : (side > 0 ? 's' : 'n'), tex('pad', () => canvasTex(128, 256, x => { x.fillStyle = '#1b2122'; x.fillRect(0, 0, 128, 256); x.fillStyle = '#9fd0a0'; x.fillRect(12, 14, 104, 40); x.font = '700 30px Arial'; x.textAlign = 'center'; for (let i = 0; i < 12; i++) { const a = i % 3 * 36 + 28, b = (i / 3 | 0) * 46 + 88; x.fillStyle = '#d5d2c4'; x.fillRect(a - 14, b - 18, 28, 36); x.fillStyle = '#1b2122'; x.fillText('123456789*0#'[i], a, b + 11); } })), { em: 1.1 }); P.build(P.room.bag.g); P.g.parent.updateMatrixWorld(); }
}
function placeDoor(D) {
  const X = D.wall === 'x', k = D.k * D.k * (3 - 2 * D.k);
  D.leaf.forEach(({ L, sd }) => {
    if (D.kind === 'shutter') { L.g.position.y = k * (D.h - .12); L.g.visible = k < .98; }
    else if (D.swing) L.g.rotation.y = k * D.swing;
    else { const m = k * (D.dbl ? sd * D.w / 2 * .98 : D.w * .98 * (D.dir || 1)); L.g.position[X ? 'z' : 'x'] = (X ? D.z : D.x) + (D.dbl ? sd * D.w / 4 : 0) + m; if (!D.dbl) L.g.visible = k < .97 || D.kind === 'bars'; }
  });
  D.s.on = D.k < .55;
}
/* Otağın qabığı: döşəmə, tavan, qapı yeri kəsilmiş divarlar */
function shell(R) {
  const b = R.bag, { x0, x1, z0, z1, h } = R, wt = R.brick ? T_.brick() : T_.wall(...R.wall), wc = R.wc || '#ffffff', fs = R.sky ? .95 : .34;
  b.face(1, 1, 0, z0, z1, x0, x1, T_[R.floor](), R.fc || '#ffffff', fs);
  if (!R.sky) b.face(1, -1, h, z0, z1, x0, x1, T_.conc(), R.cc || '#c9c9c4', .8);
  const seg = R.sky ? 1.1 : .42;
  for (const [wall, at, sg, a0, a1] of [['x', x0, 1, z0, z1], ['x', x1, -1, z0, z1], ['z', z0, 1, x0, x1], ['z', z1, -1, x0, x1]]) {
    if (R.noWall && R.noWall.includes(wall + (sg > 0 ? '+' : '-'))) continue;
    const hs = R.holes.filter(q => q.wall === wall && Math.abs(q.at - at) < .3).sort((p, q) => p.c - q.c);
    const put = (a, c, y0, y1) => { if (c - a < .01 || y1 - y0 < .01) return; wall === 'x' ? b.face(0, sg, at, y0, y1, a, c, wt, wc, seg) : b.face(2, sg, at, a, c, y0, y1, wt, wc, seg); if (y0 < .1) { const o = -sg * .15; wall === 'x' ? solid(Math.min(at, at + o), a, Math.max(at, at + o), c, h, null) : solid(a, Math.min(at, at + o), c, Math.max(at, at + o), h, null); } };
    let p = a0 - .15; for (const q of hs) { put(p, q.c - q.w / 2, 0, h); put(q.c - q.w / 2, q.c + q.w / 2, q.h, h); p = q.c + q.w / 2; } put(p, a1 + .15, 0, h);
  }
}

/* ---------- personajlar ---------- */
function person(o) {
  const amb = new THREE.Vector3(1, 1, 1), mat = dynMat(amb), W = T_.white(), g = new THREE.Group(), P = { g, amb, t: 0 }, bag = (px, py, pz, par) => { const b = new Bag(null, px, py, pz, mat); b.par = par; return b; }, fin = b => { b.build(b.par); return b.g; };
  const cap = (b, x, y, z, r, l, c, opt) => { b.geo(cylG(r, r * .86, l, 14), x, y - l / 2, z, W, c, opt); b.sph(x, y, z, r, W, c); b.sph(x, y - l, z, r * .87, W, c); };
  P.legs = [-1, 1].map(s => { const b = bag(s * .1, .88, 0, g); cap(b, 0, -.04, 0, .088, .7, o.pants); b.box(0, -.88, .05, .13, .1, .29, W, '#1a1b1d'); return fin(b); });
  P.body = new THREE.Group(); P.body.position.y = .88; g.add(P.body);
  const t = bag(0, 0, 0, P.body); t.geo(cylG(.2, .165, .5, 18), 0, .27, 0, W, o.shirt, { s: [1, 1, .68] }); t.sph(0, .5, 0, .2, W, o.shirt, { s: [1.06, .5, .68] }); t.sph(0, .03, 0, .167, W, o.pants, { s: [1, .6, .72] }); t.cyl(0, .02, 0, .172, .172, .05, W, '#17181a', { s: [1, 1, .72] }); t.cyl(0, .54, 0, .058, .065, .12, W, o.skin);
  if (o.guard) { t.box(0, .03, .125, .06, .045, .02, W, '#d9b34c'); t.box(-.09, .38, .131, .05, .06, .012, W, '#e3c25c'); [-1, 1].forEach(s => { t.box(s * .17, .53, 0, .1, .02, .11, W, '#d9b34c'); t.box(s * .085, .33, .128, .09, .008, .012, W, '#0f1726'); }); t.box(0, .24, .135, .024, .27, .01, W, '#0f1521'); t.box(.17, .0, .05, .05, .13, .08, W, '#101214'); }
  else { t.box(0, .22, .134, .012, .28, .008, W, '#3a3f45'); t.box(.08, .36, .132, .09, .035, .008, W, '#e8e4d4'); }
  fin(t);
  P.arms = [-1, 1].map(s => { const b = bag(s * .245, .49, 0, P.body); cap(b, 0, 0, 0, .062, .27, o.shirt); fin(b); const f = bag(0, -.29, 0, b.g); cap(f, 0, 0, 0, .05, .22, o.sleeve || o.shirt); f.sph(0, -.27, .005, .052, W, o.skin, { s: [.8, 1.15, 1] }); b.g.fore = fin(f); return b.g; });
  const h = bag(0, .68, 0, P.body); h.sph(0, .1, 0, .125, W, o.skin, { s: [.92, 1.12, 1] }); h.sph(0, .02, .03, .088, W, o.skin); h.sph(0, .08, .122, .022, W, o.skin, { s: [.8, 1.3, 1] }); [-1, 1].forEach(s => { h.sph(s * .044, .118, .105, .019, W, '#f2efe6'); h.sph(s * .044, .117, .119, .0105, W, '#1c140f'); h.box(s * .046, .15, .112, .048, .01, .014, W, o.hair, { rz: s * -.1 }); h.sph(s * .117, .09, -.005, .026, W, o.skin, { s: [.5, 1.2, .8] }); }); h.box(0, .03, .112, .045, .008, .01, W, '#8a4f44');
  if (o.guard) { h.cyl(0, .19, -.005, .135, .125, .045, W, '#0f1726'); h.cyl(0, .225, -.01, .175, .14, .05, W, o.shirt); h.geo(cylG(.12, .12, .012, 20), 0, .195, .075, W, '#0a0d12', { rx: .22 }); h.box(0, .2, .132, .035, .035, .012, W, '#e3c25c'); h.sph(0, .1, -.02, .127, W, o.hair, { s: [.93, 1.05, .95] }); }
  else h.sph(0, .135, -.022, .13, W, o.hair, { s: [.95, 1, .97] });
  if (o.beard) { h.sph(0, -.005, .055, .085, W, o.hair, { s: [1, 1.1, .85] }); h.box(0, .047, .118, .075, .018, .02, W, o.hair); }
  P.head = fin(h);
  P.pose = (t, run = 0) => { const s = Math.sin(t) * run; P.legs[0].rotation.x = s * .62; P.legs[1].rotation.x = -s * .62; P.arms.forEach((a, i) => { a.rotation.x = (i ? s : -s) * .5; a.rotation.z = (i ? 1 : -1) * .1; a.fore.rotation.x = -.18 - run * .25; }); P.body.position.y = .88 + Math.abs(Math.cos(t)) * .025 * run; P.body.scale.y = 1 + Math.sin(P.t * 1.7) * .006; };
  P.pose(0); return P;
}
function dogMesh() {
  const amb = new THREE.Vector3(1, 1, 1), mat = dynMat(amb), W = T_.white(), g = new THREE.Group(), D = { g, amb }, C = '#7a4e2c', K = '#241a15', mk = (x, y, z, p, f) => { const b = new Bag(null, x, y, z, mat); f(b); b.build(p); return b.g; };
  D.body = mk(0, .52, 0, g, b => { b.geo(cylG(.15, .13, .56, 14), 0, 0, 0, W, C, { rx: Math.PI / 2 }); b.sph(0, 0, .28, .155, W, C); b.sph(0, 0, -.28, .135, W, K); b.box(0, .1, 0, .16, .06, .5, W, K); b.geo(cylG(.085, .11, .26, 12), 0, .16, .36, W, C, { rx: .6 }); b.geo(cylG(.093, .1, .04, 12), 0, .14, .35, W, '#a32a22', { rx: .6 }); });
  D.head = mk(0, .3, .46, D.body, b => { b.sph(0, 0, 0, .11, W, C, { s: [1, .95, 1.1] }); b.geo(cylG(.04, .065, .16, 10), 0, -.03, .14, W, K, { rx: Math.PI / 2 }); b.sph(0, -.02, .22, .024, W, '#0a0808'); [-1, 1].forEach(s => { b.geo(cylG(.004, .045, .13, 6), s * .065, .12, -.03, W, K, { rx: -.1 }); b.sph(s * .045, .035, .092, .015, W, '#f3c14b'); }); });
  D.tail = mk(0, .06, -.36, D.body, b => b.geo(cylG(.02, .035, .3, 8), 0, .07, -.1, W, K, { rx: -1.0 }));
  D.legs = [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([x, z]) => mk(x * .08, .46, z * .24, g, b => { b.geo(cylG(.05, .03, .42, 8), 0, -.21, 0, W, C); b.sph(0, -.43, .02, .042, W, K, { s: [1, .6, 1.3] }); }));
  return D;
}
