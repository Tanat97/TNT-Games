/* 3D modellər: cizgi filmi üslubu = toon işıq + qalın kontur */
const INK = '#14242b', TAU = Math.PI * 2;
const gradMap = new THREE.DataTexture(new Uint8Array([120, 185, 255, 255]), 4, 1, THREE.LuminanceFormat);
gradMap.minFilter = gradMap.magFilter = THREE.NearestFilter; gradMap.needsUpdate = true;
const mats = {}, toon = c => mats[c] ||= new THREE.MeshToonMaterial({ color: c, gradientMap: gradMap });
const flats = {}, flat = c => flats[c] ||= new THREE.MeshBasicMaterial({ color: c });
const inkMat = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });

const geos = {}, geo = (key, make) => geos[key] ||= make();
const rbox = (w, h, d, r = .06) => geo(['rb', w, h, d, r] + '', () => {
  const g = new THREE.BoxGeometry(w, h, d, 5, 5, 5), p = g.attributes.position, n = g.attributes.normal, s = [w, h, d], v = [0, 0, 0], o = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    for (let k = 0; k < 3; k++) { const H = s[k] / 2, t = Math.round((p.array[i * 3 + k] / s[k] + .5) * 5); v[k] = [-H, -H + r * .3, -H + r, H - r, H - r * .3, H][t]; }
    const c = v.map((q, k) => Math.max(-s[k] / 2 + r, Math.min(s[k] / 2 - r, q)));
    o.set(v[0] - c[0], v[1] - c[1], v[2] - c[2]).normalize();
    p.setXYZ(i, c[0] + o.x * r, c[1] + o.y * r, c[2] + o.z * r); n.setXYZ(i, o.x, o.y, o.z);
  }
  return g;
});
const ball = r => geo('sp' + r, () => new THREE.SphereGeometry(r, 24, 18));
const cyl = (a, b, h, s = 20) => geo(['cy', a, b, h, s] + '', () => new THREE.CylinderGeometry(a, b, h, s));
const caps = (r, l) => geo(['cp', r, l] + '', () => { const q = []; for (let i = 0; i <= 8; i++) { const t = -Math.PI / 2 + i / 8 * Math.PI / 2; q.push(new THREE.Vector2(Math.cos(t) * r + 1e-4, Math.sin(t) * r - l / 2)); } for (let i = 0; i <= 8; i++) { const t = i / 8 * Math.PI / 2; q.push(new THREE.Vector2(Math.cos(t) * r + 1e-4, Math.sin(t) * r + l / 2)); } return new THREE.LatheGeometry(q, 16); });
const hulls = new Map();
function hull(g, t) {
  const key = g.uuid + t; if (hulls.has(key)) return hulls.get(key);
  const h = g.clone(), p = h.attributes.position, n = g.attributes.normal, sum = {}, k = i => [0, 1, 2].map(j => Math.round(p.array[i * 3 + j] * 500)) + '';
  for (let i = 0; i < p.count; i++) { const s = sum[k(i)] ||= new THREE.Vector3(); s.x += n.getX(i); s.y += n.getY(i); s.z += n.getZ(i); }
  const ks = Array.from({ length: p.count }, (_, i) => k(i));
  for (let i = 0; i < p.count; i++) { const s = sum[ks[i]].clone().normalize().multiplyScalar(t); p.setXYZ(i, p.getX(i) + s.x, p.getY(i) + s.y, p.getZ(i) + s.z); }
  hulls.set(key, h); return h;
}
function add(parent, g, color, x = 0, y = 0, z = 0, line = .025) {
  const m = new THREE.Mesh(g, typeof color === 'string' ? toon(color) : color);
  m.position.set(x, y, z); m.castShadow = m.receiveShadow = true;
  if (line) { const h = new THREE.Mesh(hull(g, line), inkMat); h.raycast = () => {}; m.add(h); }
  parent.add(m); return m;
}
const grp = (parent, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };

function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); draw(x, w, h); const t = new THREE.CanvasTexture(c); t.anisotropy = 4; t.redraw = d => { d(x, w, h); t.needsUpdate = true; }; return t; }
const codeLines = Array.from({ length: 40 }, () => [Math.random() * 3 | 0, 2 + Math.random() * 7, Math.random()]);
function drawCode(c, w, h, t = 0, bg = '#123b40') {
  c.fillStyle = bg; c.fillRect(0, 0, w, h); const o = Math.floor(t * 5);
  for (let i = 0; i < 11; i++) { const [ind, len, k] = codeLines[(i + o) % 40]; c.fillStyle = k < .5 ? '#ffe9c9' : k < .8 ? '#ffc545' : '#ff8a6b'; c.fillRect(14 + ind * 18, 12 + i * (h - 16) / 11, len * w / 13, h / 26); }
}

/* Baş qəhrəman: Kölgə */
function makeHacker(parent) {
  const g = grp(parent), R = { g, HOOD: '#f2452d' }, P = '#24505a';
  R.legs = [-1, 1].map(s => { const l = grp(g, s * .11, .36, 0); add(l, caps(.085, .17), P, 0, -.14, 0); add(l, rbox(.17, .12, .28, .05), '#fff3dc', 0, -.3, .04); add(l, rbox(.172, .04, .285, .015), '#ffc545', 0, -.34, .04, 0); return l; });
  const b = R.body = grp(g, 0, .36, 0);
  add(b, rbox(.46, .46, .34, .14), R.HOOD, 0, .2, 0);
  add(b, rbox(.28, .14, .06, .028), '#c9321e', 0, .1, .16, 0);
  add(b, rbox(.36, .38, .16, .07), '#1f7a78', 0, .23, -.22); add(b, rbox(.24, .15, .06, .025), '#2fa39c', 0, .16, -.31, 0);
  add(b, cyl(.012, .012, .3, 6), INK, .13, .52, -.24, 0); R.led = add(b, ball(.035), flat('#ffc545'), .13, .68, -.24, 0);
  [-.05, .05].forEach(x => add(b, cyl(.011, .011, .13, 6), '#fff3dc', x, .3, .175, 0));
  R.arms = [-1, 1].map(s => { const a = grp(b, s * .25, .33, 0); a.rotation.z = s * .22; add(a, caps(.075, .2), R.HOOD, 0, -.12, 0); add(a, ball(.075), '#f3bd94', 0, -.29, 0); return a; });
  const h = R.head = grp(b, 0, .66, 0);
  add(h, ball(.27), '#f7c7a0', 0, 0, .02, 0);
  const hoodG = geo('hood', () => new THREE.SphereGeometry(.335, 32, 20, Math.PI / 2 + .82, TAU - 1.64));
  const hm = new THREE.Mesh(hoodG, new THREE.MeshToonMaterial({ color: R.HOOD, gradientMap: gradMap, side: THREE.DoubleSide })); hm.castShadow = true; h.add(hm);
  hm.add(new THREE.Mesh(hull(hoodG, .025), inkMat));
  add(h, cyl(.001, .13, .22, 14), R.HOOD, 0, .28, -.2).rotation.x = -.95;
  const HAIR = '#2a1a1f';
  [[-.17, .17, .16, .5], [-.07, .21, .2, .2], [.05, .215, .2, -.15], [.15, .18, .17, -.5]].forEach(([x, y, z, r]) => { const c = add(h, cyl(.085, .005, .19, 8), HAIR, x, y, z, 0); c.rotation.set(-.35, 0, r); });
  R.eyes = [-1, 1].map(s => { const e = grp(h, s * .105, -.005, .262); const w = add(e, ball(.062), flat('#ffffff'), 0, 0, 0, 0); w.scale.set(.85, 1.15, .4); const k = add(e, ball(.045), flat(INK), -s * .006, -.004, .016, 0); k.scale.set(.85, 1.2, .4); add(e, ball(.016), flat('#ffffff'), .012, .025, .034, 0); return e; });
  [-1, 1].forEach(s => { const q = add(h, caps(.011, .07), HAIR, s * .11, .1, .258, 0); q.rotation.z = Math.PI / 2 + s * .22; const c = add(h, ball(.035), flat('#f79a80'), s * .17, -.085, .2, 0); c.scale.set(1, .6, .4); });
  const m = add(h, geo('smile', () => new THREE.TorusGeometry(.045, .009, 6, 12, 2.2)), flat(INK), .01, -.075, .272, 0); m.rotation.z = Math.PI + .45;
  R.pose = (t, run, type) => {
    const s = Math.sin(t * 13) * run; R.legs[0].rotation.x = s * .9; R.legs[1].rotation.x = -s * .9;
    b.position.y = .36 + Math.abs(Math.cos(t * 13)) * .05 * run + Math.sin(t * 2.2) * .008; b.rotation.x = run * .16;
    R.arms.forEach((a, i) => { a.rotation.x = type ? -1.25 + Math.sin(t * 22 + i * 2.4) * .12 : (i ? s : -s) * .9; a.rotation.z = (i ? 1 : -1) * (type ? -.12 : .22); });
    h.rotation.y = type ? Math.sin(t * .7) * .12 : 0; h.rotation.x = type ? .08 : 0;
    const bl = t % 3.4 < .12 ? .1 : 1; R.eyes.forEach(e => e.scale.y = bl); R.led.visible = t % 1 < .6;
  };
  return R;
}

function makeBot(parent) {
  const g = grp(parent), b = grp(g, 0, .28, 0), R = { g, b };
  R.wheel = add(g, cyl(.17, .17, .22, 18), INK, 0, .17, 0, 0); R.wheel.rotation.z = Math.PI / 2; add(R.wheel, cyl(.08, .08, .24, 12), '#ffc545', 0, 0, 0, 0);
  add(b, rbox(.62, .56, .5, .18), '#fff3dc', 0, .32, 0); add(b, rbox(.64, .1, .52, .04), '#2b3f46', 0, .14, 0, 0);
  add(b, rbox(.46, .22, .1, .045), INK, 0, .4, .23, 0);
  R.eye = add(b, ball(.07), new THREE.MeshBasicMaterial({ color: '#f2452d' }), 0, .4, .275, 0); R.eye.scale.set(1.5, .8, .4);
  add(b, cyl(.015, .015, .16, 6), INK, .15, .66, 0, 0); add(b, ball(.05), '#f2452d', .15, .76, 0, .015);
  [-1, 1].forEach(s => { add(b, ball(.1), '#5b7a80', s * .34, .28, 0); add(b, caps(.055, .14), '#fff3dc', s * .38, .13, .03); });
  R.bang = makeBang(g, 1.5); return R;
}
function makeBang(g, y) { const s = grp(g, 0, y, 0); add(s, cyl(.09, .045, .28, 10), '#f2452d', 0, .1, 0, .03); add(s, ball(.06), '#f2452d', 0, -.14, 0, .03); s.visible = false; return s; }
function makeDrone(parent) {
  const g = grp(parent), b = grp(g, 0, 1.75, 0), R = { g, b, rot: [] };
  add(b, rbox(.44, .2, .44, .09), '#ffc545'); add(b, ball(.12), INK, 0, -.09, 0, 0); add(b, ball(.06), flat('#f2452d'), 0, -.17, 0, 0);
  [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([x, z]) => { const a = add(b, caps(.03, .3), INK, x * .25, .05, z * .25, 0); a.rotation.set(z * Math.PI / 2 * .7, 0, -x * Math.PI / 2 * .7); R.rot.push(add(b, rbox(.36, .02, .06, .008), '#fff3dc', x * .36, .14, z * .36, .012)); });
  const c = new THREE.Mesh(new THREE.ConeGeometry(1.35, 1.62, 28, 1, true), new THREE.MeshBasicMaterial({ color: '#ffef9f', transparent: true, opacity: .2, depthWrite: false, side: THREE.DoubleSide })); c.position.y = .82; g.add(c);
  R.spot = new THREE.Mesh(new THREE.CircleGeometry(1.35, 32), new THREE.MeshBasicMaterial({ color: '#ff6a3d', transparent: true, opacity: .42, depthWrite: false })); R.spot.rotation.x = -Math.PI / 2; R.spot.position.y = .035; g.add(R.spot);
  R.bang = makeBang(g, 2.3); return R;
}
function makeCam(parent) {
  const g = grp(parent), R = { g }; add(g, cyl(.05, .07, 1.35, 10), '#2b3f46', 0, .67, 0); add(g, cyl(.16, .18, .08, 16), '#2b3f46', 0, .04, 0);
  const b = R.b = grp(g, 0, 1.42, 0); add(b, rbox(.24, .22, .42, .07), '#fff3dc', 0, 0, .06); add(b, cyl(.08, .08, .08, 14), INK, 0, 0, .3, 0).rotation.x = Math.PI / 2;
  R.eye = add(b, ball(.05), flat('#f2452d'), 0, 0, .33, 0); R.bang = makeBang(g, 1.95); return R;
}

const PROPS = {
  t(g, x, y) { add(g, rbox(.96, .09, .96, .03), '#c98a52', 0, .5, 0); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => add(g, cyl(.04, .04, .46, 8), '#7d4f2d', a * .38, .23, b * .38, 0)); if ((x + y) % 2) { add(g, rbox(.44, .03, .3, .012), '#37545c', 0, .565, .08, .012); const s = add(g, rbox(.44, .3, .03, .012), '#37545c', 0, .72, -.1, .012); s.rotation.x = -.2; add(s, rbox(.38, .24, .01, .004), flat('#8fdcd2'), 0, 0, .016, 0); } else { add(g, cyl(.07, .055, .13, 12), '#fff3dc', .2, .61, .1, .015); add(g, rbox(.3, .06, .22, .02), '#f2452d', -.18, .58, -.1, .015); add(g, rbox(.28, .05, .2, .02), '#ffc545', -.16, .635, -.09, .015); } },
  p(g, x, y) { add(g, cyl(.24, .17, .34, 14), '#d9643f', 0, .17, 0); add(g, cyl(.26, .26, .07, 14), '#f08a5c', 0, .35, 0); const c = (x * 7 + y) % 2 ? '#3f9b5f' : '#2f8a6b'; add(g, ball(.3), c, 0, .68, 0); add(g, ball(.2), c, .2, .58, .12); add(g, ball(.2), '#5cb56f', -.17, .82, .08); },
  s(g, x, y, W) { add(g, rbox(.92, 1.3, .8, .06), '#2b4a54', 0, .65, 0); for (let i = 0; i < 5; i++) { add(g, rbox(.76, .17, .04, .012), '#17323a', 0, .2 + i * .225, .4, 0); [0, 1, 2].forEach(k => { const l = add(g, rbox(.07, .06, .02, .008), flat(['#ffc545', '#8fdcd2', '#f2452d'][(i + k + x) % 3]), -.28 + k * .13, .2 + i * .225, .425, 0); W.leds.push(l); }); } }
};

function makeTerminal(parent, n) {
  const g = grp(parent), R = { g };
  add(g, rbox(.7, .5, .5, .07), '#37545c', 0, .25, 0); add(g, rbox(.86, .1, .62, .04), '#fff3dc', 0, .53, .03);
  const s = grp(g, 0, .88, -.08); s.rotation.x = -.25; R.frame = add(s, rbox(.88, .62, .1, .05), '#f2452d');
  R.tex = canvasTex(256, 180, (c, w, h) => drawCode(c, w, h)); const p = new THREE.Mesh(new THREE.PlaneGeometry(.74, .48), new THREE.MeshBasicMaterial({ map: R.tex })); p.position.z = .056; s.add(p);
  const m = R.mark = grp(g, 0, 1.75, 0);
  const t = canvasTex(128, 128, c => { c.beginPath(); c.arc(64, 64, 56, 0, 7); c.fillStyle = '#f2452d'; c.fill(); c.lineWidth = 10; c.strokeStyle = INK; c.stroke(); c.fillStyle = '#fff'; c.font = '800 76px Rubik, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(n, 64, 70); });
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t })); sp.scale.setScalar(.6); m.add(sp);
  R.done = () => { R.frame.material = toon('#35a7a0'); m.visible = false; R.ok = true; R.tex.redraw((c, w, h) => { c.fillStyle = '#35a7a0'; c.fillRect(0, 0, w, h); c.strokeStyle = '#fff'; c.lineWidth = 22; c.beginPath(); c.moveTo(80, 92); c.lineTo(115, 128); c.lineTo(180, 54); c.stroke(); }); };
  return R;
}

function lights(scene, warm = '#fff0d8') {
  scene.add(new THREE.HemisphereLight('#ffffff', '#b9a6a0', .44));
  const d = new THREE.DirectionalLight(warm, .54); d.castShadow = true; d.shadow.mapSize.set(2048, 2048); const c = d.shadow.camera; c.left = c.bottom = -13; c.right = c.top = 13; c.near = 1; c.far = 45; d.shadow.bias = -.0008; d.shadow.normalBias = .03;
  scene.add(d, d.target); return d;
}
const winTex = (() => { let t; return () => t ||= canvasTex(64, 128, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); for (let y = 0; y < 8; y++) for (let x = 0; x < 4; x++) { c.fillStyle = Math.random() < .4 ? '#ffe28a' : '#b9a9a4'; c.fillRect(6 + x * 14, 6 + y * 15, 9, 9); } }); })();
function city(scene, color, n, place) {
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ map: winTex(), color }), n), M = new THREE.Matrix4();
  for (let i = 0; i < n; i++) { const [x, y, z, w, h] = place(i); M.makeScale(w, h, w); M.setPosition(x, y + h / 2, z); m.setMatrixAt(i, M); }
  m.frustumCulled = false; scene.add(m);
}

function buildLevel(m) {
  const S = new THREE.Scene(), H = m.map.length, W = m.map[0].length, P = m.pal;
  S.background = new THREE.Color(P.sky); S.fog = new THREE.Fog(P.sky, 22, 62);
  const L = { S, W, H, sun: lights(S), solid: [], blind: [], terms: [], doors: [], lasers: [], chips: [], guards: [], leds: [] };
  add(S, new THREE.BoxGeometry(W + .7, 1.4, H + .7), P.wall, W / 2 - .5, -.72, H / 2 - .5, .08);
  const ft = canvasTex(128, 128, c => { c.fillStyle = P.f1; c.fillRect(0, 0, 128, 128); c.fillStyle = P.f2; c.fillRect(0, 0, 64, 64); c.fillRect(64, 64, 64, 64); }); ft.wrapS = ft.wrapT = THREE.RepeatWrapping; ft.repeat.set(W / 2, H / 2);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshToonMaterial({ map: ft, gradientMap: gradMap })); fl.rotation.x = -Math.PI / 2; fl.position.set(W / 2 - .5, 0, H / 2 - .5); fl.receiveShadow = true; S.add(fl);
  const walls = [], strips = [], isW = (x, y) => (m.map[y] || '')[x] === '#';
  for (let y = 0; y < H; y++) {
    L.solid.push([]); L.blind.push([]);
    for (let x = 0; x < W; x++) {
      const c = m.map[y][x]; let solid = '#stp1234abcd'.includes(c), blind = '#s1234abcd'.includes(c);
      L.solid[y][x] = solid; L.blind[y][x] = blind;
      if (c === '#') { walls.push([x, y]); [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([a, b]) => isW(x + a, y + b) || strips.push([x + a * .5, y + b * .5, a])); continue; }
      if (c === '.') continue;
      const g = grp(S, x, 0, y);
      if (PROPS[c]) PROPS[c](g, x, y, L);
      else if (c === 'S') L.start = [x, y];
      else if (/\d/.test(c)) {
        const t = makeTerminal(g, c); Object.assign(t, { x, y, n: +c }); L.terms[c - 1] = t;
        const f = [[0, 1], [1, 0], [-1, 0], [0, -1]].find(([a, b]) => '.*'.includes((m.map[y + b] || '')[x + a] || '#')) || [0, 1]; g.rotation.y = Math.atan2(f[0], f[1]);
      }
      else if (/[abcd]/.test(c)) { const hz = isW(x - 1, y) && isW(x + 1, y), d = add(g, rbox(1, 1.05, .3, .05), '#ffc545', 0, .5, 0, .035); if (!hz) g.rotation.y = Math.PI / 2; [-1, 1].forEach(s => { add(d, rbox(.8, .14, .02, .006), INK, 0, .1, s * .15, 0); add(d, ball(.09), flat('#f2452d'), 0, -.2, s * .15, 0); }); L.doors.push({ n: ' abcd'.indexOf(c), x, y, d, open: false }); }
      else if (c === 'l') { const hz = isW(x - 1, y) && isW(x + 1, y); if (!hz) g.rotation.y = Math.PI / 2; [-1, 1].forEach(s => add(g, rbox(.12, 1, .2, .04), '#2b3f46', s * .46, .5, 0)); const b = grp(g); [.2, .5, .8].forEach(h => add(b, rbox(.86, .045, .045, .02), flat('#ff2f1f'), 0, h, 0, 0)); L.lasers.push({ x, y, b, ph: (x * 3 + y) % 3 }); }
      else if (c === '*') { const b = grp(g, 0, .45, 0); add(b, rbox(.34, .42, .08, .03), '#ffc545', 0, 0, 0, .03); [-1, 1].forEach(s => add(b, rbox(.2, .16, .02, .006), '#c9861f', 0, .06, s * .042, 0)); L.chips.push({ x, y, b, g }); }
      else if (c === 'E') {
        const ring = add(g, cyl(.48, .52, .08, 28), '#2b3f46', 0, .04, 0, .03); L.exit = { x, y, pad: add(ring, cyl(.38, .38, .03, 28), new THREE.MeshBasicMaterial({ color: '#8b9a98' }), 0, .05, 0, 0) };
        L.exit.beam = new THREE.Mesh(new THREE.CylinderGeometry(.4, .4, 3, 24, 1, true), new THREE.MeshBasicMaterial({ color: '#ffc545', transparent: true, opacity: .4, side: THREE.DoubleSide, depthWrite: false })); L.exit.beam.position.y = 1.5; L.exit.beam.visible = false; g.add(L.exit.beam);
      }
    }
  }
  const inst = (g, mat, list, f) => { const I = new THREE.InstancedMesh(g, mat, list.length), o = new THREE.Object3D(); list.forEach((a, i) => { o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); f(o, a); o.updateMatrix(); I.setMatrixAt(i, o.matrix); }); I.castShadow = I.receiveShadow = true; I.frustumCulled = false; S.add(I); return I; };
  inst(new THREE.BoxGeometry(1, 1, 1), toon(P.wall), walls, (o, a) => o.position.set(a[0], .5, a[1]));
  inst(new THREE.BoxGeometry(1.001, .07, 1.001), toon(P.top), walls, (o, a) => o.position.set(a[0], 1.03, a[1]));
  inst(new THREE.BoxGeometry(1.06, .075, .06), flat(INK), strips, (o, a) => { o.position.set(a[0], 1.04, a[1]); o.rotation.y = a[2] ? Math.PI / 2 : 0; }).castShadow = false;
  city(S, P.city, 150, i => { const a = i * 2.4, r = 6 + Math.sqrt(i) * 4.4; return [W / 2 + Math.cos(a) * r, -26, H / 2 + Math.sin(a) * r, 2.4 + (i * 7 % 5) * .5, 8 + (i * 13 % 11) * 1.1]; });

  const fan = (range, half) => { const n = 26, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((n + 2) * 3), 3)); const ix = []; for (let i = 0; i < n; i++) ix.push(0, i + 2, i + 1); g.setIndex(ix); const q = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#ff6a3d', transparent: true, opacity: .45, depthWrite: false, side: THREE.DoubleSide })); q.position.y = .03; q.frustumCulled = false; S.add(q); return { q, n, range, half }; };
  (m.bots || []).forEach(p => L.guards.push({ k: 'bot', p, i: 0, x: p[0][0], y: p[0][1], a: 0, wait: 0, stun: 0, m: makeBot(S), fan: fan(4, .52), v: 1.25 + m.diff * .1 }));
  (m.cams || []).forEach(c => L.guards.push({ k: 'cam', x: c.x, y: c.y, base: c.d * Math.PI / 180, a: 0, stun: 0, m: makeCam(S), fan: fan(5.2, .38) }));
  (m.drones || []).forEach(p => L.guards.push({ k: 'drone', p, i: 0, x: p[0][0], y: p[0][1], a: 0, wait: 0, stun: 0, m: makeDrone(S), v: 1.35 }));
  L.me = makeHacker(S); L.me.g.scale.setScalar(.92);
  L.arrow = grp(S); const ar = add(L.arrow, cyl(.001, .16, .3, 4), '#ffc545', 0, .06, .85, .03); ar.rotation.x = Math.PI / 2; ar.scale.set(1, 1, .4);
  L.emp = new THREE.Mesh(new THREE.TorusGeometry(1, .06, 8, 48), flat('#8fdcd2')); L.emp.rotation.x = Math.PI / 2; L.emp.visible = false; S.add(L.emp);
  return L;
}

/* Baza: hakerin otağı, pəncərədə Bakı */
function buildHub() {
  const S = new THREE.Scene(); S.background = new THREE.Color('#ffb077'); const sun = lights(S, '#ffe0b8'); sun.position.set(5, 8, 7); sun.target.position.set(0, 0, 0);
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(90, 40), new THREE.MeshBasicMaterial({ map: canvasTex(16, 256, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#ee6a4c'); g.addColorStop(.55, '#ff9e63'); g.addColorStop(1, '#ffd98f'); c.fillStyle = g; c.fillRect(0, 0, w, h); }) })); sky.position.set(0, 8, -34); S.add(sky);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(3.4, 48), flat('#fff0b8')); disc.position.set(-7.5, 5.4, -33); S.add(disc);
  city(S, '#d8694f', 44, i => [-26 + i * 1.22, -6, -26 - (i * 5 % 3), 1.5 + (i * 7 % 4) * .3, 5.5 + (i * 11 % 7) * .75]);
  city(S, '#a8433c', 34, i => [-19 + i * 1.18, -6, -17 - (i * 5 % 3), 1.3 + (i * 7 % 4) * .25, 4 + (i * 13 % 6) * .6]);
  // Alov Qüllələri
  const fl = geo('flame', () => { const q = []; for (let i = 0; i <= 20; i++) { const t = i / 20; q.push(new THREE.Vector2(Math.max(.001, (.62 + .5 * Math.sin(t * 2.6)) * Math.pow(1 - t, .55) * 1.25), t * 9)); } const g = new THREE.LatheGeometry(q, 24), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = p.getY(i) / 9; p.setX(i, p.getX(i) + Math.sin(t * 2.4) * .9 * t); } g.computeVertexNormals(); return g; });
  const F = [[3.4, 1, 0], [5.9, 1.18, 2.2], [8.2, .9, 3.6]].map(([x, s, r]) => { const f = add(S, fl, '#2f8f94', x, -3.4, -21, .09); f.scale.setScalar(s); f.rotation.y = r; f.castShadow = false; for (let i = 1; i < 9; i++) { const t = i / 9, rr = (.62 + .5 * Math.sin(t * 2.6)) * Math.pow(1 - t, .55) * 1.25; const b = add(f, geo('fb' + i, () => new THREE.CylinderGeometry(rr * 1.015, rr * 1.03, .12, 24, 1, true)), flat('#ffd27a'), Math.sin(t * 2.4) * .9 * t, t * 9, 0, 0); b.castShadow = false; } return f; });
  // otaq
  const fm = add(S, new THREE.BoxGeometry(24, .3, 9), '#1f5a5e', 0, -.15, .2, 0); fm.castShadow = false;
  const wall = '#175055'; const w = (a, b, x, y) => add(S, new THREE.BoxGeometry(a, b, .3), wall, x, y, -3.2, 0);
  w(24, 1, 0, .5); w(24, 3, 0, 6.4); w(6, 6, -9.4, 3); w(6, 6, 9.6, 3); [-2.1, 2.3].forEach(x => add(S, rbox(.16, 4, .2, .05), '#fff3dc', x, 2.95, -3.2, .03)); add(S, rbox(13.2, .16, .6, .05), '#fff3dc', .1, 1.02, -3, .03); add(S, rbox(13.2, .16, .3, .05), '#fff3dc', .1, 4.9, -3.1, .03);
  const rug = add(S, cyl(2.5, 2.5, .04, 48), '#c9402b', .1, .02, .2, .02); add(rug, cyl(2.1, 2.1, .01, 48), '#ffc98a', 0, .025, 0, 0); add(rug, cyl(1.9, 1.9, .012, 48), '#a8301f', 0, .027, 0, 0);
  const D = grp(S, 0, 0, 0); D.rotation.y = .3;
  // masa və monitorlar: qəhrəman +x tərəfə baxır
  add(D, rbox(1.15, .1, 2.9, .04), '#c98a52', 1.05, 1.02, 0, .03); [[.6, -1.3], [1.5, -1.3], [.6, 1.3], [1.5, 1.3]].forEach(([x, z]) => add(D, cyl(.05, .04, 1, 10), '#7d4f2d', x, .5, z));
  const tex = canvasTex(256, 160, (c, w, h) => drawCode(c, w, h));
  [[1.38, -.95, .45], [1.5, 0, 0], [1.38, .95, -.45]].forEach(([x, z, r]) => { const s = grp(D, x, 1.6, z); s.rotation.y = -Math.PI / 2 - r; add(s, rbox(.98, .66, .07, .03), '#fff3dc'); const p = new THREE.Mesh(new THREE.PlaneGeometry(.88, .56), new THREE.MeshBasicMaterial({ map: tex })); p.position.z = .04; s.add(p); add(s, cyl(.04, .04, .3, 8), INK, 0, -.42, -.03, 0); add(s, cyl(.16, .18, .03, 16), INK, 0, -.52, -.03, 0); });
  add(D, rbox(.28, .05, .8, .02), '#37545c', .72, 1.09, 0, .015); const mug = add(D, cyl(.09, .075, .2, 16), '#f2452d', .75, 1.17, 1.05, .02); add(mug, geo('ear', () => new THREE.TorusGeometry(.055, .018, 8, 16)), '#f2452d', 0, 0, .1, .012).rotation.y = Math.PI / 2;
  // kreslo
  add(D, rbox(.72, .14, .7, .06), '#2b3f46', 0, .52, 0); add(D, rbox(.14, .95, .66, .06), '#2b3f46', -.42, 1.1, 0); add(D, rbox(.05, .6, .3, .02), '#ffc545', -.33, 1.15, 0, 0); add(D, cyl(.05, .05, .36, 10), INK, 0, .3, 0, 0); add(D, cyl(.34, .38, .07, 20), INK, 0, .09, 0, 0);
  const me = makeHacker(D); me.g.rotation.y = Math.PI / 2; me.g.position.set(0, .3, 0); me.g.scale.setScalar(1.3);
  // rəflər, bitki, server, pişik
  const pl = grp(S, -3.1, 0, -1.7); pl.scale.setScalar(1.7); PROPS.p(pl, 1, 1); const rk = grp(S, 4.1, 0, -1.9); rk.scale.setScalar(1.55); const leds = []; PROPS.s(rk, 0, 0, { leds });
  const cat = grp(S, -1.45, 1.1, -2.85); cat.rotation.y = .35; cat.scale.setScalar(1.2); add(cat, ball(.24), '#f0a04b', 0, .24, -.1).scale.set(1, 1, 1.2); const ch = grp(cat, 0, .55, .12); add(ch, ball(.19), '#f0a04b'); [-1, 1].forEach(s => { add(ch, cyl(.001, .075, .14, 8), '#f0a04b', s * .11, .19, 0, .018).rotation.z = -s * .2; add(ch, ball(.032), flat(INK), s * .075, .02, .175, 0); }); add(ch, ball(.022), flat('#d9566a'), 0, -.03, .19, 0); [-1, 1].forEach(s => add(cat, ball(.075), '#fff3dc', s * .11, .06, .16, .018)); const tail = grp(cat, 0, .16, -.34); add(tail, caps(.045, .34), '#f0a04b', 0, .2, 0);
  const cam = new THREE.PerspectiveCamera(34, 1, .1, 120);
  return { S, cam, step(t, still) { me.pose(t, 0, true); me.head.rotation.y = -1 + Math.sin(t * .5) * .18; me.legs.forEach(l => { l.rotation.x = -1.3; }); tex.redraw((c, w, h) => drawCode(c, w, h, t)); tail.rotation.z = Math.sin(t * 2) * .5; ch.rotation.z = Math.sin(t * .8) * .12; leds.forEach((l, i) => l.visible = Math.sin(t * 5 + i * 2) > -.5); const k = still ? 0 : Math.sin(t * .25) * .5; cam.position.set(1.1 + k, 2.7, 8.6); cam.lookAt(.35, 1.75, -1); } };
}
