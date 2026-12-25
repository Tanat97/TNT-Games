/* GİZLƏN QAÇ — səhnə, idarəetmə, boyama, səs və ekran. */
'use strict';
const $ = i => document.getElementById(i), store = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* blocked */ } } };
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const TOUCH = /[?&]touch/.test(location.search) || matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints > 1 && innerWidth < 1100;
document.body.classList.add(TOUCH ? 'touch' : 'desk');
const RDR = new THREE.WebGLRenderer({ canvas: $('cv'), antialias: true, powerPreference: 'high-performance' });
RDR.setPixelRatio(Math.min(devicePixelRatio || 1, TOUCH ? 1.6 : 2)); RDR.shadowMap.enabled = true; RDR.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(62, 1, .06, 90), sun = new THREE.DirectionalLight('#fff', 1), hemi = new THREE.HemisphereLight('#fff', '#888', 1);
scene.add(sun, sun.target, hemi, cam); sun.castShadow = true; sun.shadow.mapSize.setScalar(TOUCH ? 1536 : 3072); sun.shadow.bias = -.0006; sun.shadow.normalBias = .025;
Object.assign(sun.shadow.camera, { left: -21, right: 21, top: 18, bottom: -18, near: 1, far: 62 });
function resize() { const w = innerWidth, h = innerHeight; RDR.setSize(w, h, false); cam.aspect = w / h; cam.fov = w < h ? 74 : 62; cam.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();

/* ---------- dünya: eyni toxumalı hər şey bir həndəsədə ---------- */
const matCache = {};
function mat(name) {
  if (!matCache[name]) { const t = new THREE.CanvasTexture(texCanvas(name)); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = Math.min(8, RDR.capabilities.getMaxAnisotropy()); t.magFilter = THREE.LinearFilter; matCache[name] = new THREE.MeshLambertMaterial({ map: t }); }
  return matCache[name];
}
let world = null;
function buildWorld() {
  if (world) { scene.remove(world); world.children.forEach(m => m.geometry.dispose()); } world = new THREE.Group(); const B = {};
  for (const p of W.prims) {
    const key = p.tex + (p.shell ? '|s' : ''), b = B[key] ||= { tex: p.tex, shell: p.shell, pos: [], nor: [], uv: [] };
    let g = p.k === 'b' ? new THREE.BoxGeometry(p.w, p.h, p.d) : p.k === 's' ? new THREE.SphereGeometry(p.r, p.r < .3 ? 12 : 22, p.r < .3 ? 8 : 16) : new THREE.CylinderGeometry(p.r, p.r, p.h, p.r < .2 ? 10 : 24);
    g = g.toNonIndexed(); const A = g.attributes, mir = p.k === 'c' && p.ax !== 'y';
    for (let t = 0; t < A.position.count; t += 3) for (const o of mir ? [0, 2, 1] : [0, 1, 2]) {
      const i = t + o; let v = [A.position.getX(i), A.position.getY(i), A.position.getZ(i)], n = [A.normal.getX(i), A.normal.getY(i), A.normal.getZ(i)];
      if (p.k === 's' && p.sy !== 1) { v[1] *= p.sy; n[1] /= p.sy; const l = Math.hypot(...n); n = n.map(q => q / l); }
      if (mir) { const f = p.ax === 'x' ? a => [a[1], a[0], a[2]] : a => [a[0], a[2], a[1]]; v = f(v); n = f(n); }
      b.pos.push(v[0] + p.x, v[1] + p.y, v[2] + p.z); b.nor.push(...n); b.uv.push(...uvOf(p, v[0], v[1], v[2], n[0], n[1], n[2], p.k === 'b' ? undefined : A.uv.getX(i)));
    }
    g.dispose();
  }
  for (const k in B) { const b = B[k], g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b.nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2)); const m = new THREE.Mesh(g, mat(b.tex)); m.castShadow = !b.shell; m.receiveShadow = true; world.add(m); }
  scene.add(world); const m = W.map; scene.background = new THREE.Color(m.sky); sun.color.set(m.sun); sun.intensity = m.si * .7; hemi.color.set(m.hemi[0]); hemi.groundColor.set(m.hemi[1]); hemi.intensity = m.hemi[2] * .95; sun.position.set(10, 24, 13);
  seedPalette();
}
/* ---------- kukla və güvə ---------- */
const lam = (c, o) => new THREE.MeshLambertMaterial(Object.assign({ color: c }, o));
const bodyGeo = (() => { const q = []; for (let j = 0; j <= ROWS; j++) q.push(new THREE.Vector2(profile(j / ROWS), j / ROWS * DH)); return new THREE.LatheGeometry(q, COLS).scale(BW, 1, BD); })();
const G1 = { ear: new THREE.ConeGeometry(.075, .2, 8), foot: new THREE.SphereGeometry(.1, 10, 8), eye: new THREE.CylinderGeometry(.045, .045, .02, 14), dot: new THREE.SphereGeometry(.014, 6, 5), ball: new THREE.SphereGeometry(1, 18, 14) };
const MC = { eye: lam('#2b1a2e'), dot: lam('#f6ead0'), fur: lam('#d9c6a4'), fur2: lam('#b99a70'), wing: lam('#c7a878', { side: THREE.DoubleSide, emissive: '#4a3820' }), wing2: lam('#8f5a3c', { side: THREE.DoubleSide }), glow: new THREE.MeshBasicMaterial({ color: '#ffd873' }) };
const SCARF = ['#b3312c', '#27497a', '#e8b13c', '#1f6a66', '#8c3b63', '#d9694a', '#5b7a34', '#6a5aa8'];
const mesh = (g, m, p, x, y, z, s) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); if (s) Array.isArray(s) ? o.scale.set(...s) : o.scale.setScalar(s); o.castShadow = true; p.add(o); return o; };
function makeDoll() {
  const g = new THREE.Group(), pose = new THREE.Group(), cv = document.createElement('canvas'); cv.width = COLS * 8; cv.height = ROWS * 8; g.add(pose);
  const tex = new THREE.CanvasTexture(cv); tex.wrapS = THREE.RepeatWrapping; tex.anisotropy = 4; const body = new THREE.Mesh(bodyGeo, new THREE.MeshLambertMaterial({ map: tex, shadowSide: THREE.DoubleSide })); body.castShadow = body.receiveShadow = true; pose.add(body);
  const topM = lam('#fff'), botM = lam('#fff'), ears = [-1, 1].map(s => { const e = mesh(G1.ear, topM, pose, s * .13, DH + .02, 0, [.8, .9, .5]); e.rotation.z = -s * .4; return e; }), feet = [-1, 1].map(s => mesh(G1.foot, botM, pose, s * .11, .06, .015, [.75, .6, .75]));
  const eyes = [-1, 1].map(s => { const e = mesh(G1.eye, MC.eye, pose, s * .1, .9, .083); e.rotation.x = Math.PI / 2; e.rotation.z = -s * .13; mesh(G1.dot, MC.dot, e, .014, .014, -.012); return e; });
  return { g, pose, cv, tex, body, topM, botM, ears, feet, eyes, skinV: -1 };
}
function drawSkin(d, s) {
  const c = d.cv.getContext('2d'), a = [0, 0, 0], b = [0, 0, 0];
  for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) { const q = (j * COLS + i) * 3; knot(c, i * 8, (ROWS - 1 - j) * 8, 8, s[q], s[q + 1], s[q + 2]); if (j > ROWS - 4) for (let k = 0; k < 3; k++) a[k] += s[q + k]; if (j < 3) for (let k = 0; k < 3; k++) b[k] += s[q + k]; }
  d.tex.needsUpdate = true; const n = COLS * 3 * 255; d.topM.color.setRGB(a[0] / n, a[1] / n, a[2] / n); d.botM.color.setRGB(b[0] / n, b[1] / n, b[2] / n);
}
const wingGeo = (() => { const s = new THREE.Shape(); s.moveTo(0, 0); s.bezierCurveTo(.2, .5, .8, .6, .85, .2); s.bezierCurveTo(.85, -.1, .5, -.1, .45, -.15); s.bezierCurveTo(.6, -.5, .2, -.6, 0, -.1); return new THREE.ShapeGeometry(s, 10); })();
function makeMoth(i) {
  const g = new THREE.Group(), sc = lam(SCARF[i % 8]);
  mesh(G1.ball, MC.fur2, g, 0, .62, -.04, [.27, .42, .25]); [.42, .6, .78].forEach(y => mesh(G1.ball, MC.fur, g, 0, y, .02, [.285, .05, .265])); mesh(G1.ball, sc, g, 0, .98, 0, [.27, .09, .25]);
  const head = new THREE.Group(); head.position.y = 1.2; g.add(head); mesh(G1.ball, MC.fur, head, 0, 0, 0, [.27, .25, .25]);
  [-1, 1].forEach(s => { mesh(G1.ball, MC.eye, head, s * .13, .03, .19, [.095, .11, .07]); mesh(G1.ball, MC.dot, head, s * .13 + .03, .08, .25, .026); const a = mesh(new THREE.CylinderGeometry(.012, .02, .36, 6), MC.eye, head, s * .14, .34, .04); a.rotation.z = -s * .45; for (let k = 0; k < 4; k++) mesh(G1.ball, MC.fur2, head, s * (.1 + k * .042), .24 + k * .085, .04, [.055, .014, .02]); mesh(G1.foot, MC.eye, g, s * .12, .16, .02, [.7, 1.5, .8]); });
  const wings = [-1, 1].map(s => { const w = new THREE.Group(); w.position.set(s * .1, .85, -.2); g.add(w); const a = mesh(wingGeo, MC.wing, w, 0, 0, 0, [s, 1, 1]); mesh(wingGeo, MC.wing2, w, s * .12, .02, -.012, [s * .55, .55, 1]); a.receiveShadow = true; return w; });
  mesh(G1.ball, MC.glow, g, .36, .6, .24, .085); mesh(G1.eye, MC.eye, g, .36, .71, .24, [1.3, 2, 1.3]);
  return { g, head, wings };
}
const ME = () => Net.on ? Net.me : 0;
let V = [];
function makeActors() { V.forEach(v => { scene.remove(v.d.g, v.m.g); v.d.tex.dispose(); }); V = G.P.map((p, i) => { const v = { d: makeDoll(), m: makeMoth(i), x: p.x, y: p.y, z: p.z, ry: p.ry, wob: i, ps: [1, 1, 1, 0, 0, 0], eye: 1 }; scene.add(v.d.g, v.m.g); drawSkin(v.d, p.skin); return v; }); }
/* ---------- iplik parçaları ---------- */
const bits = Array.from({ length: 90 }, () => { const m = new THREE.Mesh(G1.foot, lam('#fff')); m.visible = false; m.scale.set(.16, .16, .6); scene.add(m); return { m, t: 0, v: [0, 0, 0] }; }); let bitI = 0;
function burst(x, y, z, col, n = 14, f = 2.2) { for (let i = 0; i < n; i++) { const b = bits[bitI = (bitI + 1) % bits.length]; b.t = 1 + Math.random() * .7; b.m.visible = true; b.m.position.set(x, y, z); b.m.material.color.set(Array.isArray(col) ? col[i % col.length] : col); b.v = [(Math.random() - .5) * f, Math.random() * f, (Math.random() - .5) * f]; b.m.rotation.set(Math.random() * 6, Math.random() * 6, 0); } }
/* ---------- səs ---------- */
let AC = null, muted = store.get('guve-mute') === '1';
const wake = () => { if (!AC) try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; } if (AC.state === 'suspended') AC.resume(); };
addEventListener('pointerdown', wake); addEventListener('keydown', wake);
function tone(f, f2, t, type = 'triangle', vol = .14, at = 0) { if (!AC || muted) return; const o = AC.createOscillator(), g = AC.createGain(), n = AC.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, n); o.frequency.exponentialRampToValueAtTime(Math.max(30, f2), n + t); g.gain.setValueAtTime(.0001, n); g.gain.exponentialRampToValueAtTime(Math.max(.0002, vol), n + .015); g.gain.exponentialRampToValueAtTime(.0001, n + t); o.connect(g).connect(AC.destination); o.start(n); o.stop(n + t + .03); }
const volAt = (x, z) => { const m = G.P[ME()]; return m ? clamp(1 - Math.hypot(m.x - x, m.z - z) / 17, .06, 1) : .5; };
const SFX = { knot: () => tone(700 + Math.random() * 250, 500, .04, 'sine', .035), bite: v => { tone(210, 70, .12, 'square', .08 * v); tone(520, 120, .1, 'sawtooth', .05 * v, .04); }, got: () => { [660, 520, 390, 260].forEach((f, i) => tone(f, f * .8, .16, 'triangle', .13, i * .09)); }, sing: v => [880, 1175, 990, 1320].forEach((f, i) => tone(f, f * 1.04, .11, 'sine', .16 * v, i * .11)), gust: v => tone(90, 320, .5, 'sawtooth', .07 * v), tick: () => tone(980, 900, .05, 'square', .04), go: () => [392, 523, 659].forEach((f, i) => tone(f, f, .16, 'triangle', .13, i * .12)), win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, f, .22, 'triangle', .13, i * .13)) };

/* ---------- vəziyyət ---------- */
let mode = '', yaw = 0, pitch = .25, zoom = 3.2, tool = 'brush', size = 1, colA = [179, 49, 44], colB = [246, 234, 208], recents = [], undo = [], needle = NEEDLE, pat = -1, meterT = 0, dirty = false, sentSkin = 0, sentPos = 0, stick = [0, 0], keys = {}, jumpQ = false, biteT = 0, lastT = 0, locked = false, menuOpen = false, reported = false, vy = 0;
const me = () => G.P[ME()], live = () => mode && (G.phase === 'hide' || G.phase === 'seek');
let toastT = 0; function toast(s, ms = 2200) { $('toast').textContent = s; $('toast').classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => $('toast').classList.remove('on'), ms); }
const rgb = c => `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`;
function seedPalette() {
  const area = {}; W.prims.forEach(p => { area[p.tex] = (area[p.tex] || 0) + (p.k === 'b' ? p.w * p.h + p.w * p.d + p.h * p.d : p.r * 6 * p.h || p.r * p.r * 12); }); recents = [];
  for (const n of Object.keys(area).sort((a, b) => area[b] - area[a])) { const t = texData(n), c = {}; for (let i = 0; i < t.w * t.h; i++) { const k = [0, 1, 2].map(q => t.data[i * 3 + q] >> 4).join(); c[k] = (c[k] || 0) + 1; } const top = Object.keys(c).sort((a, b) => c[b] - c[a])[0].split(',').map(x => +x * 16 + 8); if (recents.every(r => cdiff(r, top) > 14)) recents.push(top); if (recents.length > 7) break; }
  colA = recents[0]; colB = recents[1] || colB; drawCols();
}
function drawCols() { $('cols').innerHTML = recents.map((c, i) => `<button data-c="${i}" style="background:${rgb(c)}" aria-label="Rəng ${i + 1}" aria-pressed="${c === colA}"></button>`).join('') + '<label title="Başqa rəng"><input type="color" id="cIn" aria-label="Başqa rəng seç"></label>'; }
function setColor(c, isNew) { if (c !== colA) colB = colA; if (isNew) { const s = recents.find(r => cdiff(r, c) < 3); if (s) c = s; else { recents.pop(); recents.unshift(c); } } colA = c; drawCols(); }
$('cols').onclick = e => { const b = e.target.closest('[data-c]'); if (b) { setColor(recents[+b.dataset.c]); if (tool !== 'brush') setTool('brush'); } };
$('cols').addEventListener('change', e => { if (e.target.id === 'cIn') { setColor(hex(e.target.value), true); setTool('brush'); } });
function setTool(t) { tool = t; $('tools').querySelectorAll('[data-t]').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === t)); }
$('tools').querySelectorAll('[data-t]').forEach(b => { b.onclick = () => setTool(tool === b.dataset.t ? 'brush' : b.dataset.t); });
const pushUndo = () => { undo.push(me().skin.slice()); if (undo.length > 25) undo.shift(); }, touched = () => { dirty = true; drawSkin(V[ME()].d, me().skin); };
const setCell = (s, q, c) => { for (let k = 0; k < 3; k++) s[q * 3 + k] = c[k]; };
$('tSize').onclick = () => { size = (size + 1) % 4; $('tSizeN').textContent = 'Ölçü ' + (size + 1); $('dot').setAttribute('r', 2.5 + size * 2.3); };
$('tFill').onclick = () => { if (!canPaint()) return; pushUndo(); for (let q = 0; q < CELLS; q++) setCell(me().skin, q, colA.map(v => clamp(v + (noise(q, 1) - .5) * 8, 0, 255))); touched(); };
$('tPat').onclick = () => { if (!canPaint()) return; pushUndo(); pat = (pat + 1) % 5; const f = [(i, j) => j % 4 < 2, i => i % 8 < 4, (i, j) => (i % 8 < 4) !== (j % 8 < 4), (i, j) => (Math.abs(i % 16 - 7.5) + Math.abs(j % 10 - 4.5) * 1.5) % 8 < 4, (i, j) => j % 4 === 0 || (i + (j >> 2 & 1) * 4) % 8 === 0][pat]; for (let q = 0; q < CELLS; q++) setCell(me().skin, q, f(q % COLS, (q / COLS) | 0) ? colA : colB); touched(); };
$('tUndo').onclick = () => { const u = undo.pop(); if (u && canPaint()) { me().skin = u; touched(); } };
/* telefonda boya paneli yalnız "Boya" düyməsi ilə açılır ki, oyun sahəsi açıq qalsın */
let pOpen = false, zoomWas = 0;
function openPaint(v) { if (v === pOpen) return; pOpen = v; if (v) { zoomWas = zoom; zoom = Math.min(zoom, 2.2); stick = [0, 0]; } else { zoom = zoomWas; setTool('brush'); } hudT = 0; }
$('aPaint').onclick = () => openPaint(true); $('pClose').onclick = () => openPaint(false);
const canPaint = () => live() && me() && !me().role;

/* ---------- siçan və toxunma ---------- */
const rc = new THREE.Raycaster(), cv = $('cv'), ptr = new Map(); let pinch = 0;
const aim = (x, y) => { rc.setFromCamera({ x: x / innerWidth * 2 - 1, y: 1 - y / innerHeight * 2 }, cam); return rc.ray; };
function bodyCell(x, y) { const r = aim(x, y), h = rc.intersectObject(V[ME()].d.body)[0]; if (!h || !V[ME()].d.g.visible) return null; const o = r.origin, w = ray(o.x, o.y, o.z, r.direction.x, r.direction.y, r.direction.z, h.distance - .05); if (w) return null; return { i: Math.floor(h.uv.x * COLS) % COLS, j: Math.min(ROWS - 1, Math.floor(h.uv.y * ROWS)), d: h.distance }; }
function strokeAt(x, y) {
  const c = bodyCell(x, y); if (!c) return; const s = me().skin, R = size; let n = 0;
  for (let a = -R; a <= R; a++) for (let b = -R; b <= R; b++) {
    if (a * a + b * b > R * R + .5) continue; const j = c.j + b, i = (c.i + a + COLS) % COLS; if (j < 0 || j >= ROWS) continue; const q = j * COLS + i;
    if (tool === 'needle') { if (needle <= 0) { toast('Köçürmə ipi bitdi. Fırça ilə davam edin.'); setTool('brush'); break; } if (stroke.done.has(q)) continue; stroke.done.add(q); const p = cell(me(), i, j).pos, o = cam.position, dx = p[0] - o.x, dy = p[1] - o.y, dz = p[2] - o.z, d = Math.hypot(dx, dy, dz); setCell(s, q, colorAt(ray(o.x, o.y, o.z, dx / d, dy / d, dz / d, 60, d + .02))); needle--; n++; }
    else { if (stroke.done.has(q)) continue; stroke.done.add(q); setCell(s, q, colA); n++; }
  }
  if (n) { touched(); SFX.knot(); }
}
function pickAt(x, y) {
  const r = aim(x, y), o = r.origin, d = r.direction, b = me() && !me().role ? bodyCell(x, y) : null; let c;
  if (b) { const q = (b.j * COLS + b.i) * 3, s = me().skin; c = [s[q], s[q + 1], s[q + 2]]; } else c = colorAt(ray(o.x, o.y, o.z, d.x, d.y, d.z, 60));
  setColor(c, true); setTool('brush'); tone(620, 980, .09, 'sine', .08);
}
let stroke = null;
cv.addEventListener('pointerdown', e => {
  if (!live() || menuOpen) return; e.preventDefault(); window.focus(); if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur(); try { cv.setPointerCapture(e.pointerId); } catch (x) { /* synthetic */ }
  const p = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now(), k: 'look', touch: e.pointerType !== 'mouse' };
  if (me().role) { if (e.button === 0 && !p.touch) { if (locked) { bite(innerWidth / 2, innerHeight / 2); return; } try { const q = cv.requestPointerLock(); if (q && q.catch) q.catch(() => {}); } catch (x) { /* look by dragging */ } } }
  else if (e.button === 2) { pickAt(p.x, p.y); return; } else if (tool === 'pick') { pickAt(p.x, p.y); return; } else if (ptr.size === 0 && (!TOUCH || pOpen) && bodyCell(p.x, p.y)) { p.k = 'paint'; stroke = { done: new Set() }; pushUndo(); strokeAt(p.x, p.y); }
  ptr.set(e.pointerId, p); if (ptr.size === 2) { const [a, b] = [...ptr.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); ptr.forEach(q => { q.k = 'pinch'; }); }
});
cv.addEventListener('pointermove', e => {
  if (locked) { yaw -= e.movementX * .0026; pitch = clamp(pitch + e.movementY * .0026, -1.35, 1.35); return; }
  const p = ptr.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y;
  if (p.k === 'paint') { const n = Math.ceil(Math.hypot(dx, dy) / 7); for (let i = 1; i <= n; i++) strokeAt(p.x + dx * i / n, p.y + dy * i / n); }
  p.x = e.clientX; p.y = e.clientY;
  if (p.k === 'pinch' && ptr.size === 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a.x - b.x, a.y - b.y); zoom = clamp(zoom * pinch / Math.max(20, d), 1.5, 5); pinch = d; }
  if (p.k === 'look') { const s = p.touch ? .0062 : .005; yaw -= dx * s; pitch = clamp(pitch + dy * s, me() && me().role ? -1.35 : -.35, 1.35); }
});
const up = e => { const p = ptr.get(e.pointerId); if (!p) return; ptr.delete(e.pointerId); if (p.k === 'paint') stroke = null; if (p.k === 'look' && me() && me().role && e.type === 'pointerup' && Math.hypot(p.x - p.sx, p.y - p.sy) < 9 && performance.now() - p.t < 300 && (p.touch || !locked)) bite(p.x, p.y); if (ptr.size === 1) ptr.forEach(q => { q.k = 'look'; }); };
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('wheel', e => { e.preventDefault(); zoom = clamp(zoom * (1 + Math.sign(e.deltaY) * .1), 1.5, 5); }, { passive: false });
document.addEventListener('pointerlockchange', () => { locked = document.pointerLockElement === cv; ptr.clear(); }); const unlock = () => { if (document.pointerLockElement) document.exitPointerLock(); };
{ const s = $('stick'), k = s.firstElementChild; let id = null; const mv = e => { if (e.pointerId !== id) return; const r = s.getBoundingClientRect(), R = r.width / 2; if (!R) return; let x = (e.clientX - r.left - R) / (R * .8), y = (e.clientY - r.top - R) / (R * .8); const l = Math.max(1, Math.hypot(x, y)); x /= l; y /= l; stick = Math.hypot(x, y) < .15 ? [0, 0] : [x, y]; k.style.transform = `translate(${x * R * .6}px,${y * R * .6}px)`; }, end = e => { if (e.pointerId !== id) return; id = null; stick = [0, 0]; k.style.transform = ''; }; s.addEventListener('pointerdown', e => { e.preventDefault(); id = e.pointerId; try { s.setPointerCapture(id); } catch (x) { /* synthetic */ } mv(e); }); s.addEventListener('pointermove', mv); s.addEventListener('pointerup', end); s.addEventListener('pointercancel', end); s.addEventListener('lostpointercapture', end); }
addEventListener('keydown', e => {
  if (/^(INPUT|TEXTAREA)$/.test(e.target.tagName) || !live()) return; const k = e.code; if (/^(Arrow|Space)/.test(k)) e.preventDefault(); if (e.repeat) return; keys[k] = 1; if (menuOpen) return;
  if (k === 'Space') jumpQ = true; if (/^[1-4]$/.test(e.key)) setPose(+e.key - 1); if (k === 'KeyC') setPose((me().pose + 1) % 4); if (k === 'KeyQ' && !me().role) setTool(tool === 'pick' ? 'brush' : 'pick'); if (k === 'KeyF') act('w'); if (k === 'KeyE') act('g'); if (k === 'KeyZ') $('tUndo').click(); if (k === 'KeyP') openMenu(true);
});
addEventListener('keyup', e => { keys[e.code] = 0; }); addEventListener('blur', () => { keys = {}; });

/* ---------- hərəkətlər ---------- */
function setPose(n) { const m = me(); if (!canPaint()) return; if (n === 3) { if (!snapFlat(m)) { toast('Divara və ya mebelə yaxınlaşın'); if (m.pose === 2) n = 0; else return; } } else if (m.pose === 3) { m.x += Math.sin(m.ry) * .3; m.z += Math.cos(m.ry) * .3; } m.pose = n; if (n !== 3) collide(m, radius(n), heightOf(n)); $('aPose').textContent = 'Poza: ' + POSES[n]; meterT = 0; }
function act(k) { if (!live() || menuOpen) return; if (Net.on && !Net.host) Net.send({ t: k }); else handle(k, me()); }
function handle(k, p) { if (k === 'w') doSing(p); if (k === 'g') doGust(p); if (k === 'r') p.ready = !p.ready; }
function aimed(x, y) { // nişangahda kukla varmı
  const r = aim(x, y), o = r.origin, d = r.direction; let best = null; const w = ray(o.x, o.y, o.z, d.x, d.y, d.z, 3.6), lim = w ? w.t + .3 : 3.6, at = w ? [w.x, w.y, w.z] : [o.x + d.x * 3, o.y + d.y * 3, o.z + d.z * 3];
  G.P.forEach(p => { if (p.role || Math.hypot(p.x - o.x, p.z - o.z) > 5) return; for (let q = 0; q < CELLS; q++) { const c = cell(p, q % COLS, (q / COLS) | 0).pos, dx = c[0] - o.x, dy = c[1] - o.y, dz = c[2] - o.z, t = dx * d.x + dy * d.y + dz * d.z; if (t < .1 || t > lim) continue; if (Math.hypot(dx - d.x * t, dy - d.y * t, dz - d.z * t) < .085 && (!best || t < best.t)) best = { t, id: p.id }; } });
  return { id: best ? best.id : -1, at };
}
function bite(x, y) {
  const m = me(); if (!m || !m.role || G.phase !== 'seek' || m.stun > 0 || menuOpen || biteT > 0) return; const a = aimed(x, y); biteT = .3; SFX.bite(1);
  if (Net.on && !Net.host) { if (a.id < 0) m.stun = 1.4; Net.send({ t: 'b', i: a.id, a: a.at.map(v => +v.toFixed(2)) }); } else doBite(m, a.id, ...a.at);
}
$('aBite').onclick = () => bite(innerWidth / 2, innerHeight / 2); $('aJump').onclick = () => { jumpQ = true; }; $('aPose').onclick = () => { const m = me(); if (!m) return; let n = (m.pose + 1) % 4; if (n === 3 && !nearWall(m, 1.1)) { n = 0; toast('“Yastı” pozası üçün divara yaxınlaşın'); } setPose(n); };
$('aSing').onclick = () => act('w'); $('aGust').onclick = () => act('g'); $('aReady').onclick = () => { act('r'); if (Net.on && !Net.host) me().ready = !me().ready; };

function moveMe(dt) {
  const m = me(); if (!m) return; m.mv = 0; if (!live() || m.stun > 0 || (m.role && G.phase === 'hide')) { jumpQ = false; return; }
  let x = stick[0], z = stick[1]; if (!menuOpen) { x += (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0); z += (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0); }
  const l = Math.hypot(x, z), go = l > .1; if (go || jumpQ) if (m.pose >= 2) setPose(0);
  if (go) { const f = Math.min(1, l) / l, sp = (m.role ? 4.1 : m.pose === 1 ? 1.7 : G.phase === 'seek' ? 3 : 3.8) * dt * f, c = Math.cos(yaw), s = Math.sin(yaw), a = x * c + z * s, b = -x * s + z * c; m.x += a * sp; m.z += b * sp; m.mv = 1; if (!m.role) { let t = Math.atan2(a, b) - m.ry; t = Math.atan2(Math.sin(t), Math.cos(t)); m.ry += t * Math.min(1, dt * 12); } }
  if (m.role) m.ry = yaw + Math.PI;
  const r = m.role ? .32 : radius(m.pose), g = groundAt(m, r), on = m.y <= g + .02 && vy <= 0; if (on) { m.y = g; vy = 0; if (jumpQ) { vy = m.role ? 6.6 : 5.6; tone(300, 520, .1, 'sine', .05); } } jumpQ = false;
  if (!on || vy > 0) { vy -= 15 * dt; m.y += vy * dt; const g2 = groundAt(m, r); if (vy <= 0 && m.y < g2) { m.y = g2; vy = 0; } } m.y = clamp(m.y, 0, W.map.out ? 3.4 : 2.9);
  if (go || vy) { if (m.pose !== 3) collide(m, r, m.role ? 1.35 : heightOf(m.pose)); }
}
/* ---------- kadr ---------- */
const POSE_T = [[1, 1, 1, 0, 0, 0], [1.15, .55, 1.15, 0, 0, 0], [1, 1, 1, -Math.PI / 2, .12, .62], [1.3, 1, .3, 0, 0, 0]];
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (now - lastT) / 1000 || .016); lastT = now; if (!mode || !V.length) { if (world) idleCam(now, dt); return; }
  biteT = Math.max(0, biteT - dt); moveMe(dt); const my = me(), T = now / 1000;
  G.P.forEach((p, i) => {
    const v = V[i], mine = i === ME(), k = mine ? 1 : 1 - Math.exp(-dt * 11); if (Math.hypot(p.x - v.x, p.z - v.z) > 4) { v.x = p.x; v.z = p.z; v.y = p.y; }
    v.x += (p.x - v.x) * k; v.y += (p.y - v.y) * k; v.z += (p.z - v.z) * k; let a = p.ry - v.ry; a = Math.atan2(Math.sin(a), Math.cos(a)); v.ry += a * k; const d = v.d, m = v.m; d.g.visible = !p.role; m.g.visible = !!p.role && !mine && !(my.role && Math.hypot(v.x - my.x, v.z - my.z) < .75); v.walk = (v.walk || 0) + (p.mv ? dt * 11 : 0);
    if (!p.role) {
      const q = POSE_T[p.pose]; for (let n = 0; n < 6; n++) v.ps[n] += (q[n] - v.ps[n]) * (1 - Math.exp(-dt * 16)); const bob = p.mv ? Math.abs(Math.sin(v.walk)) * .06 : 0, singing = p.sing > 7.2; d.g.position.set(v.x, v.y + bob, v.z); d.g.rotation.y = v.ry; d.pose.scale.set(v.ps[0], v.ps[1] * (singing ? 1 + Math.sin(T * 30) * .05 : 1), v.ps[2]); d.pose.rotation.set(v.ps[3], 0, p.mv ? Math.sin(v.walk) * .07 : 0); d.pose.position.set(0, v.ps[4], v.ps[5]);
      d.feet.forEach((f, n) => { f.position.z = .015 + (p.mv ? Math.sin(v.walk + n * Math.PI) * .1 : 0); }); const open = G.phase === 'hide' || p.mv || singing || G.phase === 'end'; v.eye += ((open ? 1 : .001) - v.eye) * Math.min(1, dt * 8); d.eyes.forEach(e => { e.scale.set(v.eye, 1, v.eye); e.visible = v.eye > .05; });
    } else { m.g.position.set(v.x, v.y + .1 + Math.sin(T * 3 + v.wob) * .05, v.z); m.g.rotation.y = v.ry; const fl = p.stun > 0 ? .1 : p.mv ? Math.sin(T * 26 + v.wob) * .7 : Math.sin(T * 5 + v.wob) * .25; m.wings[0].rotation.y = fl; m.wings[1].rotation.y = -fl; m.g.rotation.z = p.stun > 0 && G.phase === 'seek' ? Math.sin(T * 22) * .12 : 0; m.head.rotation.x = Math.sin(T * 2 + v.wob) * .08; }
  });
  bits.forEach(b => { if (b.t <= 0) return; b.t -= dt; b.v[1] -= 4 * dt; b.m.position.x += b.v[0] * dt; b.m.position.y = Math.max(.03, b.m.position.y + b.v[1] * dt); b.m.position.z += b.v[2] * dt; b.m.rotation.x += dt * 4; if (b.t <= 0) b.m.visible = false; });
  if (my) { const up = !my.role && live() ? (TOUCH ? (pOpen ? .07 : .04) : innerWidth < innerHeight ? .1 : innerHeight < 480 ? .13 : .06) : 0; shift += (up - shift) * Math.min(1, dt * 8); if (shift > .002) cam.setViewOffset(innerWidth, innerHeight, 0, Math.round(innerHeight * shift), innerWidth, innerHeight); else if (cam.view) cam.clearViewOffset(); placeCam(my, dt); } hud(now); RDR.render(scene, cam);
}
let camD = 3, camY = 1, shift = 0;
function placeCam(m, dt) {
  const v = V[ME()], sp = Math.sin(pitch), cp = Math.cos(pitch);
  if (m.role) { const e = m.y + 1.35 + Math.sin(performance.now() / 180) * (m.mv ? .03 : .01); camY += (e - camY) * Math.min(1, dt * 18); if (Math.abs(e - camY) > 2) camY = e; const n = biteT > 0 ? Math.sin(biteT / .3 * Math.PI) * .2 : 0; cam.position.set(m.x, camY, m.z); cam.rotation.set(-pitch - n, yaw, 0, 'YXZ'); return; }
  const hy = m.y + (m.pose === 0 || m.pose === 3 ? .8 : .45); camY += (hy - camY) * Math.min(1, dt * 14); if (Math.abs(hy - camY) > 2) camY = hy; const dx = Math.sin(yaw) * cp, dy = sp, dz = Math.cos(yaw) * cp; let D = zoom;
  for (const [a, b] of [[0, 0], [.14, 0], [-.14, 0], [0, .14]]) { const h = ray(m.x + dz * a, camY + b, m.z - dx * a, dx, dy, dz, zoom + .3); if (h) D = Math.min(D, h.t - .22); } D = Math.max(.35, D); camD = D < camD ? D : camD + (D - camD) * Math.min(1, dt * 5);
  cam.position.set(m.x + dx * camD, Math.max(.12, camY + dy * camD), m.z + dz * camD); cam.lookAt(m.x, camY, m.z); v.d.g.visible = camD > .55;
}
function idleCam(now) { const a = now / 9000; const R = Math.min(W.map.W, W.map.D) * .34; cam.position.set(Math.sin(a) * R, 2.3, Math.cos(a) * R); cam.lookAt(Math.sin(a + 2.6) * 2, .9, Math.cos(a + 2.6) * 2); RDR.render(scene, cam); }

/* ---------- ekran yazıları ---------- */
const fmt = t => { t = Math.max(0, Math.ceil(t)); return (t / 60 | 0) + ':' + String(t % 60).padStart(2, '0'); }; let hudT = 0, lastTick = 0;
const show = (id, v) => { const e = $(id); if (e.hidden === v) e.hidden = !v; }, txt = (id, s) => { const e = $(id); if (e.textContent !== s) e.textContent = s; };
function hud(now) {
  if (now - hudT < 100) return; hudT = now; const m = me(); if (!m) return; const on = live(), moth = !!m.role, hide = G.phase === 'hide', left = dolls().length;
  txt('tm', fmt(G.t)); txt('ph', hide ? 'Gizlənin' : G.phase === 'seek' ? 'Güvələr ovda' : 'Raund bitdi'); $('clock').classList.toggle('hot', on && G.t < 10); const sec = Math.ceil(G.t); if (on && sec !== lastTick && sec <= 5 && sec > 0) SFX.tick(); lastTick = sec;
  txt('left', `Raund ${G.round}/${G.rounds} · Gizlənən: ${left}`); show('ping', Net.on && !Net.host); txt('ping', Net.ping + ' ms');
  const L = G.P.map((p, i) => `<li class="${p.role ? 'moth' : ''}${i === ME() ? ' me' : ''}"><span>${esc(p.name)}</span><b>${Math.floor(p.score)}</b></li>`).join(''); if ($('list')._h !== L) { $('list')._h = L; $('list').innerHTML = L; }
  if (pOpen && (!on || moth)) openPaint(false); const act = !moth && !pOpen; show('paint', on && !moth && (!TOUCH || pOpen)); show('aPaint', TOUCH && on && act); show('aPose', on && act); show('aReady', on && act && hide); show('aSing', on && act && !hide); show('aBite', on && moth && !hide); show('aGust', on && moth && !hide); show('cross', on && moth && !hide); show('meter', on && !moth); show('stick', TOUCH && on && !pOpen && !(moth && hide)); show('aJump', TOUCH && on && !pOpen && !(moth && hide));
  txt('ndl', String(needle)); $('aReady').setAttribute('aria-pressed', m.ready); $('aSing').disabled = m.sing > 0; $('aGust').disabled = m.gust > 0 || m.stun > 0; txt('aGust', m.gust > 0 ? 'Qanad ' + Math.ceil(m.gust) : 'Qanad'); $('aBite').disabled = m.stun > 0; txt('aPose', 'Poza: ' + POSES[m.pose]);
  show('cocoon', moth && hide && !menuOpen); txt('cT', String(Math.max(0, Math.ceil(G.t))));
  txt('tip', !on ? '' : moth ? (hide ? '' : m.stun > 0 ? 'Dişinizə yun ilişdi…' : !TOUCH && !locked ? 'Klikləyin: siçanla baxış açılsın' : '') : hide ? (G.t > G.opt.hide - 12 ? (TOUCH ? (pOpen ? '' : 'Yer tapın, sonra “Boya” düyməsini açın') : 'Yer tapın, pipetlə rəng götürün və kuklanı boyayın') : G.t < 8 ? 'Tez olun, güvə oyanır!' : '') : G.opt.seek - G.t < 5 ? 'Tərpənməyin!' : '');
  if (on && !moth && now - meterT > 450) { meterT = now; const s = Math.round(stealth(m) * 100); txt('stN', s + '%'); $('stB').style.width = s + '%'; $('stB').style.background = s > 75 ? '#7fce8a' : s > 50 ? '#e8b13c' : '#e8654f'; }
}
function results(last) {
  unlock(); const R = G.P.slice().sort((a, b) => b.score - a.score), left = dolls(), m = me(); $('tab').innerHTML = R.map((p, i) => `<li class="${p === m ? 'me' : ''}"><b>${i + 1}</b><span>${esc(p.name)}</span><em>${last ? '' : p.first ? 'güvə, ' + p.got + ' ov' : p.role ? 'tapıldı' : 'gizləndi'}</em><b>${Math.floor(p.score)}</b></li>`).join('');
  $('resT').textContent = last ? (R[0] === m ? 'Siz qalib gəldiniz!' : R[0].name + ' qalib gəldi') : left.length ? 'Kuklalar gizləndi' : 'Güvələr hamını tapdı'; $('resP').textContent = last ? 'Yekun xallar' : left.length ? left.length + ' kukla tapılmadı' : 'Bir dənə də ilmə qalmadı';
  $('resG').hidden = !last; $('again').hidden = Net.on && !Net.host; $('toRoom').hidden = !(Net.on && Net.host); $('resN').textContent = last ? (Net.on && !Net.host ? 'Yeni oyunu otaq sahibi başladır.' : '') : 'Növbəti raund indi başlayır…'; $('res').hidden = false; $('cocoon').hidden = true;
  if (last && !reported) { reported = true; const place = R.findIndex(p => p === m), n = R.length, top = n >= 6 ? 3 : n >= 4 ? 2 : 1; if (place < top) SFX.win(); try { if (window.TNT) TNT.report('guve', { result: place < top ? 'win' : 'loss', mode: Net.on ? 'online' : 'bot', level: G.opt.lvl }); } catch (e) { /* standalone */ } }
}
/* ---------- hadisələr: otaq sahibində yaranır, hamıda göstərilir ---------- */
/* Kameranın arxasında ən çox yer olan istiqamət */
function openYaw(m) { let b = 0, bd = -1; for (let k = 0; k < 12; k++) { const a = k / 12 * TAU, h = ray(m.x, .9, m.z, Math.sin(a), .25, Math.cos(a), 5), d = h ? h.t : 5; if (d > bd + .2) { bd = d; b = a; } } return b; }
function newRound() {
  buildWorld(); makeActors(); undo = []; needle = NEEDLE; pat = -1; vy = 0; dirty = false; setTool('brush'); ptr.clear(); stroke = null; const m = me(); yaw = m.role ? m.ry + Math.PI : openYaw(m); pitch = m.role ? 0 : .25; zoom = 3.2; camD = 3.2; camY = m.y + 1; meterT = 0;
  $('res').hidden = true; $('menu').hidden = $('room').hidden = true; menuOpen = false; $('hud').hidden = false; window.focus(); if (document.activeElement) document.activeElement.blur(); toast(W.map.name + (m.role ? '' : ' · Siz gizlənirsiniz')); if (m.role) unlock(); SFX.go();
}
function show1(e) {
  const m = me();
  if (e.t === 'round') { if (G.round === 1) reported = false; newRound(); }
  if (e.t === 'seek') { toast(m.role ? 'Ova çıxın!' : 'Güvə gəldi! Tərpənməyin'); SFX.go(); flush(); }
  if (e.t === 'got') { const a = G.P[e.a], b = G.P[e.b]; if (!a || !b) return; burst(e.x, e.y + .7, e.z, ['#b3312c', '#f6ead0', '#27497a', '#e8b13c'], 26, 3.4); SFX.got(); if (b === m) { $('flash').classList.remove('on'); void $('flash').offsetWidth; $('flash').classList.add('on'); toast('Sizi tapdılar! İndi siz də güvəsiniz', 3000); yaw = m.ry + Math.PI; pitch = 0; vy = 0; ptr.clear(); stroke = null; } else toast(`${a === m ? 'Siz' : a.name} → ${b.name} tapıldı`); }
  if (e.t === 'miss') { burst(e.x || 0, e.y || 1, e.z || 0, '#d9c6a4', 7, 1.2); if (e.a !== ME()) SFX.bite(volAt(e.x, e.z)); }
  if (e.t === 'gust') { SFX.gust(volAt(e.x, e.z)); burst(e.x, e.y + 1, e.z, '#f6ead0', 12, 5); (e.L || []).forEach(p => burst(p[0], p[1], p[2], '#ff6a55', 5, .7)); if (e.a === ME()) toast(e.L.length ? 'Yaxında sap uçuşdu!' : 'Yaxında heç kim yoxdur'); }
  if (e.t === 'sing') { SFX.sing(volAt(e.x, e.z)); if (e.a === ME()) toast('+4 xal'); }
  if (e.t === 'end') results(false); if (e.t === 'done') results(true);
}
G.ev = e => { if (Net.on && Net.host) { if (e.t === 'round') sendGo(); else Net.all({ t: 'e', e }); } show1(e); };
function flush() { const m = me(); if (!m || !dirty) return; dirty = false; sentSkin = performance.now(); if (Net.on) { const s = packSkin(m.skin); if (Net.host) Net.all({ t: 'k', i: ME(), s }); else Net.send({ t: 'k', s }); } }
/* ---------- şəbəkə ---------- */
const r2 = v => Math.round(v * 100) / 100, num = (v, a, b) => { v = Number(v); return v >= a && v <= b ? v : (a + b) / 2; };
const goMsg = () => ({ t: 'go', id: G.id, r: G.round, R: G.rounds, m: G.map, ph: G.phase, T: r2(G.t), o: [G.opt.hide, G.opt.seek, G.opt.lvl], P: G.P.map(p => [p.name, +p.bot, p.role, +p.first, r2(p.x), r2(p.y), r2(p.z), r2(p.ry), p.pose, Math.floor(p.score)]) });
const sendGo = to => { if (to === undefined) Net.all(goMsg()); else { Net.send(goMsg(), to); G.P.forEach((p, i) => { if (!p.role) Net.send({ t: 'k', i, s: packSkin(p.skin) }, to); }); } };
function snap() { Net.all({ t: 's', id: G.id, ph: G.phase, T: r2(G.t), P: G.P.map(p => [r2(p.x), r2(p.y), r2(p.z), r2(p.ry), p.pose, p.role | (p.mv ? 2 : 0) | (p.ready ? 4 : 0), Math.floor(p.score), r2(p.stun), Math.ceil(p.gust), r2(p.sing), p.got])}, true); }
Net.hooks.msg = (m, i) => {
  if (Net.host) {
    const p = G.P[i]; if (!p || !Net.playing) return;
    if (m.t === 'p' && Array.isArray(m.a) && m.id === G.id) { if (p.stun > 1.8) return; const h = W.map; p.x = num(m.a[0], -h.W / 2, h.W / 2); p.y = num(m.a[1], 0, 4); p.z = num(m.a[2], -h.D / 2, h.D / 2); p.ry = num(m.a[3], -1e4, 1e4); p.pose = p.role ? 0 : num(m.a[4], 0, 3) | 0; p.mv = m.a[5] ? 1 : 0; }
    else if (m.t === 'k' && !p.role) { const s = unpackSkin(m.s); if (s) { p.skin = s; drawSkin(V[i].d, s); Net.all({ t: 'k', i, s: m.s }); } } else if (m.t === 'b' && Array.isArray(m.a)) doBite(p, m.i | 0, num(m.a[0], -20, 20), num(m.a[1], -2, 6), num(m.a[2], -20, 20)); else if (/^[wgr]$/.test(m.t)) handle(m.t, p);
    return;
  }
  if (m.t === 'go' && Array.isArray(m.P) && MAPS[m.m]) {
    const same = mode === 'online' && G.id === m.id && G.P.length === m.P.length; mode = 'online'; G.on = true; Object.assign(G, { id: m.id, round: m.r | 0, rounds: m.R | 0, map: m.m, phase: String(m.ph), t: +m.T || 0, opt: { hide: +m.o[0], seek: +m.o[1], lvl: m.o[2] | 0 } }); if (same) return;
    loadMap(m.m); G.P = m.P.slice(0, 8).map((a, i) => Object.assign(mkPlayer(i, String(a[0]).slice(0, 14), !!a[1]), { role: a[2] ? 1 : 0, first: !!a[3], x: +a[4] || 0, y: +a[5] || 0, z: +a[6] || 0, ry: +a[7] || 0, pose: clamp(a[8] | 0, 0, 3), score: +a[9] || 0 })); if (!me()) return; show1({ t: 'round' }); return;
  }
  if (!G.P.length || mode !== 'online') return;
  if (m.t === 's' && m.id === G.id && Array.isArray(m.P)) { G.phase = String(m.ph); G.t = +m.T || 0; m.P.forEach((a, i) => { const p = G.P[i]; if (!p) return; const was = p.role; p.role = a[5] & 1; if (i !== ME()) { p.x = +a[0] || 0; p.y = +a[1] || 0; p.z = +a[2] || 0; p.ry = +a[3] || 0; p.pose = clamp(a[4] | 0, 0, 3); p.mv = a[5] & 2 ? 1 : 0; p.ready = !!(a[5] & 4); } else if (p.role && !was) p.pose = 0; p.score = +a[6] || 0; p.stun = +a[7] || 0; p.gust = +a[8] || 0; p.sing = +a[9] || 0; p.got = a[10] | 0; }); }
  if (m.t === 'k' && G.P[m.i] && m.i !== ME()) { const s = unpackSkin(m.s); if (s) { G.P[m.i].skin = s; drawSkin(V[m.i].d, s); } } else if (m.t === 'k' && G.P[m.i] && !undo.length) { const s = unpackSkin(m.s); if (s) { G.P[m.i].skin = s; drawSkin(V[m.i].d, s); } }
  if (m.t === 'e' && m.e) { const e = m.e; if (e.t === 'got' && G.P[e.b]) { G.P[e.b].role = 1; G.P[e.b].pose = 0; G.P[e.b].stun = 2.2; } if (e.t === 'end' || e.t === 'done') G.phase = e.t; if (e.t === 'seek') G.phase = 'seek'; show1(e); }
};
/* Hesab ayrıca saatla işləyir: otaq sahibi başqa taba keçəndə də oyun dayanmır */
let simT = performance.now(), snT = 0, drT = 0;
setInterval(() => {
  const now = performance.now(); let dt = Math.min(2, (now - simT) / 1000); simT = now; if (!mode) return; const host = !Net.on || Net.host;
  if (host) {
    if (mode === 'bot' && (document.hidden || menuOpen)) return; while (dt > 0) { const d = Math.min(.05, dt); step(d); dt -= d; }
    if (now - drT > 300) { drT = now; G.P.forEach((p, i) => { if (p.dirty && V[i]) { p.dirty = false; drawSkin(V[i].d, p.skin); if (p.ai && p.ai.st === 'still') p.pub = true; } if (p.pub && Net.on) { p.pub = false; Net.all({ t: 'k', i, s: packSkin(p.skin) }); } }); }
    if (Net.on && now - snT > 95) { snT = now; snap(); }
  } else { G.t -= dt; const m = me(); if (m) { m.stun = Math.max(0, m.stun - dt); if (now - sentPos > 95 && live()) { sentPos = now; Net.send({ t: 'p', id: G.id, a: [r2(m.x), r2(m.y), r2(m.z), r2(m.ry), m.pose, m.mv] }, 0, true); } } }
  if (dirty && now - sentSkin > 1500) flush();
}, 50);

/* ---------- menyu və otaq ---------- */
const OPT = Object.assign({}, OPT0); try { const o = JSON.parse(store.get('guve-opt') || '{}'); for (const k in OPT) if (Number.isFinite(o[k])) OPT[k] = o[k]; } catch (e) { /* default */ }
const OPTS = [['total', 'Oyunçu', [[4, '4'], [5, '5'], [6, '6'], [7, '7'], [8, '8']]], ['map', 'Məkan', [[-1, 'Hər raund başqa'], ...MAPS.map((m, i) => [i, m.name])]], ['rounds', 'Raund', [[2, '2'], [3, '3'], [4, '4'], [5, '5']]], ['hide', 'Boyama', [[30, '30 san'], [45, '45 san'], [75, '75 san'], [120, '2 dəq']]], ['seek', 'Axtarış', [[90, '90 san'], [120, '2 dəq'], [180, '3 dəq']]], ['lvl', 'Botlar', [[0, 'Asan'], [1, 'Orta'], [2, 'Çətin']]]];
OPTS.forEach(([k, , v]) => { if (!v.some(x => x[0] === OPT[k])) OPT[k] = OPT0[k]; });
let hostOpt = null;
function drawOpts() { ['optA', 'optB'].forEach(id => { const o = id === 'optB' && Net.on && !Net.host ? hostOpt || OPT : OPT; $(id).innerHTML = OPTS.map(([k, n, v]) => `<div class="opt"><span>${n}</span><div>${v.map(([x, l]) => `<button data-k="${k}" data-v="${x}" aria-pressed="${o[k] === x}">${l}</button>`).join('')}</div></div>`).join(''); }); $('optB').classList.toggle('ro', Net.on && !Net.host); $('optS').textContent = OPT.total + ' oyunçu, ' + OPT.rounds + ' raund, ' + (OPT.map < 0 ? 'hər raund başqa məkan' : MAPS[OPT.map].name); }
['optA', 'optB'].forEach(id => { $(id).onclick = e => { const b = e.target.closest('[data-k]'); if (!b || (Net.on && !Net.host)) return; OPT[b.dataset.k] = +b.dataset.v; store.set('guve-opt', JSON.stringify(OPT)); drawOpts(); if (Net.host) { Net.all({ t: 'o', o: OPT }); drawRoom(); } }; });
const myName = () => { const v = $('nm').value.replace(/\s+/g, ' ').trim().slice(0, 14); store.set('guve-name', v); return v || 'Oyunçu'; }; $('nm').value = (store.get('guve-name') || '').slice(0, 14);
function openMenu(v) { menuOpen = v; $('menu').hidden = !v; $('resume').hidden = !mode; $('setup').hidden = !!mode && Net.on; if (v) { unlock(); keys = {}; } $('stat').textContent = v && Net.on ? 'Onlayn oyun davam edir.' : ''; if (mode && Net.on) { $('resume').textContent = 'Oyuna qayıt'; } leaveB.hidden = !(mode && Net.on); }
const leaveB = document.createElement('button'); leaveB.textContent = 'Otaqdan çıx'; leaveB.hidden = true; leaveB.style.width = '100%'; $('resume').after(leaveB); leaveB.onclick = () => { Net.leave(); toMenu(); };
$('menuB').onclick = () => openMenu(true); $('resume').onclick = () => openMenu(false);
$('sndB').onclick = () => { muted = !muted; store.set('guve-mute', muted ? '1' : ''); sndUi(); }; const sndUi = () => { $('sndB').firstElementChild.textContent = 'Səs: ' + (muted ? 'bağlı' : 'açıq'); $('sndB').setAttribute('aria-pressed', !muted); }; sndUi();
function toMenu(why) { cam.clearViewOffset(); shift = 0; mode = ''; G.on = false; G.phase = 'off'; V.forEach(v => { scene.remove(v.d.g, v.m.g); }); V = []; G.P = []; ['hud', 'res', 'room', 'cocoon'].forEach(i => { $(i).hidden = true; }); unlock(); menuOpen = false; openMenu(true); menuOpen = false; $('stat').textContent = why || ''; drawOpts(); }
$('bBot').onclick = () => { if (Net.on) Net.leave(); mode = 'bot'; startMatch([myName()], OPT); }; $('bNew').onclick = () => Net.create(myName()); $('bJoin').onclick = () => Net.join($('code').value, myName()); $('code').onkeydown = e => { if (e.key === 'Enter') $('bJoin').click(); };
$('toMenu').onclick = () => { if (Net.on) Net.leave(); toMenu(); }; $('again').onclick = () => { if (Net.on) hostStart(); else startMatch([myName()], OPT); };
$('toRoom').onclick = () => { Net.lock(false); Net.all({ t: 'room' }); backRoom(); };
function backRoom() { cam.clearViewOffset(); shift = 0; mode = ''; G.on = false; G.phase = 'off'; V.forEach(v => { scene.remove(v.d.g, v.m.g); }); V = []; G.P = []; ['hud', 'res', 'menu', 'cocoon'].forEach(i => { $(i).hidden = true; }); drawRoom(); }
function hostStart() { Net.lock(false); if (Net.seats.length < 1) return; mode = 'online'; Net.playing = true; startMatch(Net.seats.map(s => s.name), OPT); Net.lock(true); }
$('rStart').onclick = hostStart; $('rLeave').onclick = () => { Net.leave(); toMenu(); };
$('copyL').onclick = async () => { let ok = false; try { await navigator.clipboard.writeText($('link').value); ok = true; } catch (e) { $('link').select(); try { ok = document.execCommand('copy'); } catch (x) { /* manual */ } } $('copyL').textContent = ok ? 'Kopyalandı' : 'Linki seçib kopyalayın'; setTimeout(() => { $('copyL').textContent = 'Linki kopyala'; }, 2000); };
let announced = '';
function drawRoom() {
  if (!Net.on || mode) return; $('menu').hidden = true; $('room').hidden = false; $('codeBig').textContent = Net.code; $('link').value = location.origin + location.pathname + '?otaq=' + Net.code; const o = Net.host ? OPT : hostOpt || OPT, n = Math.max(o.total, Net.seats.length);
  $('roomP').textContent = Net.host ? 'Dostlarınız kodu yazsın və ya linki açsın. 8 nəfərə qədər qoşula bilər, boş yerləri botlar tutur.' : 'Otağa qoşuldunuz. Oyunu otaq sahibi başladır.';
  $('seats').innerHTML = Array.from({ length: n }, (_, i) => Net.seats[i] ? `<li>${esc(Net.seats[i].name)}${i === Net.me ? ' (siz)' : ''}${i === 0 ? ' · sahib' : ''}</li>` : '<li class="free">Bot</li>').join(''); $('rStart').hidden = !Net.host; drawOpts();
  if (Net.host && announced !== Net.code) { announced = Net.code; try { if (window.TNT) TNT.room('?otaq=' + Net.code); } catch (e) { /* standalone */ } }
}
const WHY = { nolib: 'Onlayn kitabxana yüklənmədi. İnterneti yoxlayın.', error: 'Bağlantı alınmadı. Bir az sonra yenidən cəhd edin.', badcode: 'Kod 5 simvoldan ibarət olmalıdır.', nohost: 'Bu kodla otaq tapılmadı. Otaq sahibinin səhifəsi açıq olmalıdır.', full: 'Otaq doludur: 8 oyunçu var.', started: 'Oyun artıq başlayıb. Bitəndən sonra yenidən qoşulun.', closed: 'Otaq sahibi otağı bağladı.', gone: 'Otaqla əlaqə kəsildi.', wait: 'Bağlantı qurulur…' };
Net.hooks.status = s => { $('stat').textContent = WHY[s] || ''; $('bNew').disabled = $('bJoin').disabled = s === 'wait'; };
Net.hooks.end = w => { $('bNew').disabled = $('bJoin').disabled = false; toMenu(WHY[w] || ''); }; Net.hooks.room = () => { if (!mode) drawRoom(); };
Net.hooks.seat = (k, n, i) => {
  if (k === 'joined') toast(n + ' qoşuldu'); if (k === 'left' || k === 'lost') toast(n + (k === 'left' ? ' otaqdan çıxdı' : ' ilə əlaqə kəsildi')); if (k === 'again') toast('Əlaqə bərpa olunur…'); if (k === 'back') toast(n + ' qayıtdı');
  if (Net.host && G.P[i] && mode) { if (k === 'lost' || k === 'left') { G.P[i].off = true; G.P[i].mv = 0; if (G.P[i].ai) G.P[i].ai.path = []; } if (k === 'back') G.P[i].off = false; }
  if (Net.host && k === 'sync') { Net.send({ t: 'o', o: OPT }, i); if (mode) sendGo(i); }
};
{ const base = Net.hooks.msg; Net.hooks.msg = (m, i) => { if (!Net.host && m.t === 'o' && m.o) { hostOpt = Object.assign({}, OPT0); for (const k in hostOpt) if (Number.isFinite(m.o[k])) hostOpt[k] = m.o[k]; drawRoom(); return; } if (!Net.host && m.t === 'room') { backRoom(); return; } base(m, i); }; }

loadMap(Math.random() * MAPS.length | 0); buildWorld(); drawOpts(); setTool('brush'); $('load').hidden = true; requestAnimationFrame(frame);
{ const c = new URLSearchParams(location.search).get('otaq'); if (c) { $('code').value = c.toUpperCase().slice(0, 5); Net.join(c, myName()); } }
