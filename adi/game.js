/* ADİ ADAM — səhnə, kamera, idarəetmə, onlayn birləşmə. Matçı sim.js hesablayır, burada göstərilir */
(function () {
  'use strict';
  const T = window.THREE, { AN, clamp, wrap, lin } = A, N = A.Net, Sim = A.Sim, Nav = A.Nav, PI = Math.PI, hyp = Math.hypot, $ = id => document.getElementById(id), phone = matchMedia('(pointer:coarse)').matches;
  const ls = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } };
  const G = A.G = { on: false, phone, map: null, crowd: null, me: { x: 0, z: 0, yaw: 0, an: 0, act: null, lock: 0, ph: 0 }, V: null, W: { ph: 'intro', left: 0, it: '', n: 0, round: 1 }, cam: { y: 0, p: .22, d: 3.3, k: 3.3 }, q: ls('adi-q') == null ? (phone ? 1 : 2) : +ls('adi-q'), sens: +ls('adi-sens') || 1, spec: -1, who: {}, tgt: -1, over: null, names: {} };

  /* ---------- səhnə ---------- */
  const R = new T.WebGLRenderer({ canvas: $('cv'), antialias: true, powerPreference: 'high-performance' }); R.outputEncoding = T.sRGBEncoding; R.toneMapping = T.ACESFilmicToneMapping; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.physicallyCorrectLights = false;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(58, 1, .08, 160), sun = new T.DirectionalLight(0xffffff, 1), hemi = new T.HemisphereLight(0xffffff, 0x888888, 1); scene.add(sun, sun.target, hemi); sun.castShadow = true; sun.shadow.bias = -.0006; sun.shadow.normalBias = .03; G.R = R; G.scene = scene; G.camera = cam;
  const PX = [.8, 1.3, 2]; function size() { const w = innerWidth, h = innerHeight; R.setPixelRatio(Math.min(devicePixelRatio || 1, PX[G.q])); R.setSize(w, h, false); cam.aspect = w / h; cam.fov = w < h ? 72 : 56; cam.updateProjectionMatrix(); } addEventListener('resize', size); G.size = size;
  /* yumşaq əks: sadə otaqdan yığılmış mühit xəritəsi */
  (function () { const s = new T.Scene(), b = (x, y, z, w, h, d, c, k) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k || 1), side: T.DoubleSide })); m.position.set(x, y, z); s.add(m); }; b(0, 0, 0, 20, 10, 20, '#6f7a84'); b(0, -4.9, 0, 19, .1, 19, '#5b5148'); for (const x of [-6, 0, 6]) b(x, 4.7, 0, 2.2, .1, 14, '#fff6e4', 5); b(-9.7, 1, 0, .1, 4, 9, '#cfe6ff', 2.2); const g = new T.PMREMGenerator(R); scene.environment = g.fromScene(s, .04).texture; g.dispose(); })();
  const std = o => new T.MeshStandardMaterial(Object.assign({ vertexColors: true }, o)), MT = { flat: std({ roughness: .88, envMapIntensity: .4 }), gloss: std({ roughness: .32, envMapIntensity: .75 }), metal: std({ roughness: .36, metalness: .65, envMapIntensity: 1 }), glow: new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), glass: std({ roughness: .06, transparent: true, opacity: .22, envMapIntensity: 1.2, depthWrite: false, side: T.DoubleSide }), water: std({ roughness: .06, envMapIntensity: 1.3 }) };
  let world = null, mov = {}, items = [], drops = null, bits = [];
  const ringG = new T.RingGeometry(.4, .5, 40); ringG.rotateX(-PI / 2); const ring = new T.Mesh(ringG, new T.MeshBasicMaterial({ color: lin('#ff3b6b'), transparent: true, opacity: .95, depthWrite: false, toneMapped: false })); ring.renderOrder = 4; ring.visible = false; scene.add(ring);
  const bitG = new T.SphereGeometry(.05, 7, 5), bitM = new T.MeshStandardMaterial({ color: lin('#ff2f8a'), roughness: .3 }), ballM = new T.MeshBasicMaterial({ color: lin('#ff5aa6'), toneMapped: false });
  function dispose(o) { o.traverse(m => { if (m.geometry) m.geometry.dispose(); if (m.material && !Object.values(MT).includes(m.material)) { if (m.material.map) m.material.map.dispose(); m.material.dispose(); } }); scene.remove(o); }
  G.load = id => {
    if (world && world.id === id) return world; if (world) { dispose(world.g); Object.values(mov).forEach(o => o.isObject3D && dispose(o)); items.forEach(m => { scene.remove(m); m.geometry.dispose(); }); } mov = {}; items = []; drops = null;
    const b = world = A.build(id); b.id = id; b.done(MT); scene.add(b.g); for (const k of ['train', 'car']) if (b[k]) for (const j in b[k]) { b[k][j].done(MT); mov[j] = b[k][j].g; scene.add(mov[j]); } if (mov.t) { mov.t.position.x = mov.dl.position.x = mov.dr.position.x = -70; } if (mov.v) { mov.v.position.set(-60, 0, 14.6); mov.lb.position.copy(mov.v.position); }
    b.items.forEach(it => { const m = new T.Mesh(A.ITEMGEO(it.k), MT.gloss); m.position.set(it.x, it.y, it.z); m.rotation.y = (it.x * 7) % 1 - .5; m.castShadow = true; scene.add(m); items.push(m); });
    if (b.fount) { drops = new T.InstancedMesh(new T.SphereGeometry(.035, 5, 4), new T.MeshStandardMaterial({ color: 0xdff4fb, roughness: .1, transparent: true, opacity: .8 }), 150); drops.frustumCulled = false; b.g.add(drops); }
    const s = b.sun; sun.color.copy(lin(s.c)); sun.intensity = s.i; b.sd = s.p; hemi.color.copy(lin(b.hemi[0])); hemi.groundColor.copy(lin(b.hemi[1])); hemi.intensity = b.hemi[2]; R.toneMappingExposure = b.exp; const sk = b.sky === 'day' ? '#bfe0f2' : b.sky; scene.background = b.sky === 'day' ? A.canvas(8, 256, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#5fa9e0'); g.addColorStop(.55, '#bfe0f2'); g.addColorStop(1, '#f6e6cd'); x.fillStyle = g; x.fillRect(0, 0, w, h); }) : lin(sk); scene.fog = new T.Fog(lin(sk), b.fog[0], b.fog[1]);
    const S = [1024, 1536, 2048][G.q]; if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } sun.shadow.mapSize.set(S, S); const c = sun.shadow.camera, e = 15; c.left = -e; c.right = e; c.top = e; c.bottom = -e; c.near = 1; c.far = 60; c.updateProjectionMatrix(); Nav.set(b); return b;
  };

  /* ---------- matç ---------- */
  G.begin = o => { // host və tək oyun
    const seed = Math.random() * 1e9 | 0, m = G.load(o.map); Sim.start({ map: m, mode: o.mode, lvl: o.lvl, players: o.players, emit });
    const S = Sim.S, gd = S.P.filter(p => p.guard).map(p => p.c.id), mine = S.P.findIndex(p => p.seat === (N.on ? N.me : 0));
    N.cast(start(seed, gd)); G.info = { seed, gd, map: o.map, mode: o.mode, count: S.P.length }; enter({ k: 'start', seed, gd, map: o.map, mode: o.mode, count: S.P.length, no: Math.random() }, mine); S.P.forEach(p => { if (p.seat > 0) hello(p); }); last = {}; push(true);
  };
  const start = (seed, gd) => ({ k: 'start', seed, gd, map: world.id, mode: Sim.S.mode, count: Sim.S.P.length, no: seed });
  const hello = p => { const c = p.c; N.to(p.seat, { k: 'you', i: p.i, id: c.id, x: +c.x.toFixed(2), z: +c.z.toFixed(2), y: +c.yaw.toFixed(2) }); };
  function enter(m, i) {
    if (G.crowd) G.crowd.free(scene); G.load(m.map); G.crowd = new A.Crowd(scene, A.N, m.seed, m.gd, G.q > 1); G.mode = m.mode; G.count = m.count; G.gd = m.gd; G.on = true; G.over = null; G.V = null; G.W = { ph: 'intro', left: 4.5, it: '', n: m.count, round: 1 }; G.buf = []; G.spec = -1; G.who = null; G.tgt = -1; G.me.act = null; G.me.lock = 0; G.me.an = 0; G.i = -1; G.local = Sim.S && (!N.on || N.host); G.ff = false; bits.forEach(b => scene.remove(b.m)); bits = [];
    if (i >= 0 && G.local) { const c = Sim.S.P[i].c; place(i, c.id, c.x, c.z, c.yaw); } if (m.map === 'metro' && mov.t) { evs = null; } evs = null; A.Snd.bed(m.map); A.UI.play(m); A.Snd.play('round');
  }
  function place(i, id, x, z, y) { G.i = i; G.id = id; Object.assign(G.me, { x, z, yaw: y, an: 0, act: null, lock: 0 }); G.cam.y = y + PI; G.cam.p = .2; }
  let last = {}, pt = 0, st = 0; // paylanma: şəxsi məlumat yalnız sahibinə gedir
  function push(all) {
    const S = Sim.S; if (!S) return; const p = Sim.pub(), s = JSON.stringify(Object.assign({}, p, { left: Math.ceil(p.left) })); if (all || s !== last.s) { last.s = s; N.cast(p); G.W = p; } else { G.W.left = S.left; }
    S.P.forEach(q => { if (q.seat < 0) return; const v = Sim.priv(q), t = JSON.stringify(v); if (!all && last[q.i] === t) return; last[q.i] = t; if (q.seat === (N.on ? N.me : 0)) priv(v); else N.to(q.seat, v); });
  }
  function emit(p, m) { if (!p) { N.cast(m); event(m); if (m.k === 'out') { const q = Sim.S.P[m.i]; if (q && q.seat >= 0) who(q); } } else if (p.seat >= 0) { if (p.seat === (N.on ? N.me : 0)) event(m); else N.to(p.seat, m); } }
  /* oyundan çıxan tamaşaçı kimin kim olduğunu görür */
  function who(q) { const m = { k: 'who', L: Sim.S.P.map(p => [p.name, p.c.id, p.guard ? 1 : 0]) }; if (q.seat === (N.on ? N.me : 0)) event(m); else N.to(q.seat, m); }
  function priv(v) {
    const o = G.V; G.V = v; const m = G.me; if (v.act && (!m.act || m.act.no !== v.act.no)) { m.act = Object.assign({ t0: T0, ok: false }, v.act); m.x = v.act.x; m.z = v.act.z; m.yaw = v.act.y; m.an = v.act.an; } else if (!v.act && m.act && m.act.no > 0) { if (m.act.sp != null) { m.x = m.act.ax; m.z = m.act.az; } m.act = null; m.an = 0; } if (o && o.al && !v.al) { m.act = null; } A.UI.priv(v, o);
  }
  let T0 = 0, evs = null; const near = (x, z) => clamp(1 - hyp(x - G.me.x, z - G.me.z) / 20, .05, 1);
  function event(m) {
    const m0 = G.me;
    if (m.k === 'ev') { evs = { t: 0 }; A.Snd.play('warn'); A.Snd.play(world.id); A.UI.ev(true); }
    else if (m.k === 'dep') { if (evs) evs.dep = evs.t; } else if (m.k === 'aim') { m0.lock = 1.05; m0.yaw = m.y; m0.an = AN.aim; m0.act = null; }
    else if (m.k === 'tp') { m0.x = m.x; m0.z = m.z; }
    else if (m.k === 'snd') A.Snd.play(m.s, near(m.x, m.z) ** 2);
    else if (m.k === 'shot') { const a = pos(m.a), b = pos(m.b); if (a && b) { const v = near(a.x, a.z); A.Snd.play('shot', Math.max(.15, v)); fx(a, b, m.r); } }
    else if (m.k === 'who') { G.who = m.L; G.spec = -1; }
    A.UI.event(m); if (m.k === 'end') { G.over = m; G.who = m.L.map(p => [p.name, p.id, p.g]); }
  }
  const pos = id => G.crowd && G.crowd.L[id] ? G.crowd.L[id] : null;
  function fx(a, b, r) { const s = new T.Vector3(a.x + Math.sin(a.yaw) * .6, 1.4, a.z + Math.cos(a.yaw) * .6), e = new T.Vector3(b.x, 1.25, b.z), m = new T.Mesh(bitG, ballM); m.scale.setScalar(1.5); m.position.copy(s); scene.add(m); bits.push({ m, s, e, t: 0, d: Math.max(.05, s.distanceTo(e) / 42), r }); }
  function burst(p) { for (let i = 0; i < 16; i++) { const m = new T.Mesh(bitG, bitM); m.position.copy(p); m.scale.setScalar(.5 + Math.random() * 1.1); scene.add(m); bits.push({ m, v: new T.Vector3((Math.random() - .5) * 4, Math.random() * 3.4, (Math.random() - .5) * 4), t: 0, d: .9 }); } }
  G.send = m => { if (G.local) { const S = Sim.S; if (S && G.i >= 0) Sim.ask(S.P[G.i], m); push(false); } else N.ask(m); };
  G.leave = () => { G.on = false; Sim.S = null; if (G.crowd) { G.crowd.free(scene); G.crowd = null; } evs = null; ring.visible = false; A.Snd.bed(null); if (document.pointerLockElement) document.exitPointerLock(); };

  /* ---------- idarəetmə ---------- */
  const K = {}, stick = G.stick = { x: 0, y: 0, on: false }; let run = false;
  const typing = e => /INPUT|TEXTAREA/.test(e.target.tagName);
  addEventListener('keydown', e => { if (typing(e)) return; if (e.code === 'Tab' && G.on) e.preventDefault(); if (e.repeat) return; K[e.code] = 1; if (!G.on || A.UI.open()) { if (e.code === 'Escape') A.UI.esc(); return; } if (e.code === 'KeyE' || e.code === 'Space') { e.preventDefault(); G.act(); } else if (e.code === 'KeyF') G.fire(); else if (e.code === 'KeyQ') G.phoneToggle(); else if (e.code === 'Escape' || e.code === 'KeyP') A.UI.esc(); else if (e.code === 'ArrowRight' && G.who) G.next(1); else if (e.code === 'ArrowLeft' && G.who) G.next(-1); });
  addEventListener('keyup', e => { K[e.code] = 0; }); addEventListener('blur', () => { for (const k in K) K[k] = 0; });
  const cv = $('cv'); let drag = null, sid = null, lockT = 0; const turn = (dx, dy, k) => { G.cam.y -= dx * k * G.sens; G.cam.p = clamp(G.cam.p + dy * k * .8 * G.sens, -.25, .95); };
  cv.addEventListener('pointerdown', e => {
    A.Snd.start(); if (!G.on) return; if (e.pointerType !== 'mouse') { if (sid == null && e.clientX < innerWidth * .45 && e.clientY > innerHeight * .25) { sid = e.pointerId; stick.on = true; stick.ox = e.clientX; stick.oy = e.clientY; stick.x = stick.y = 0; A.UI.stick(e.clientX, e.clientY); } else if (!drag) drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; return; }
    if (document.pointerLockElement === cv) { if (e.button === 0) G.fire(); else if (e.button === 2) G.act(); return; } drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; if (cv.requestPointerLock && performance.now() - lockT > 1300) { try { const q = cv.requestPointerLock(); if (q && q.catch) q.catch(() => {}); } catch (x) { /* drag */ } } });
  document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement) { lockT = performance.now(); drag = null; } });
  cv.addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('pointermove', e => { if (document.pointerLockElement === cv) { turn(clamp(e.movementX, -160, 160), clamp(e.movementY, -160, 160), .0024); return; } if (e.pointerId === sid) { const dx = e.clientX - stick.ox, dy = e.clientY - stick.oy, l = hyp(dx, dy), m = Math.min(1, l / 46); stick.x = l > 9 ? dx / l * m : 0; stick.y = l > 9 ? dy / l * m : 0; A.UI.knob(dx / Math.max(1, l) * Math.min(46, l), dy / Math.max(1, l) * Math.min(46, l)); } else if (drag && e.pointerId === drag.id) { turn(e.clientX - drag.x, e.clientY - drag.y, e.pointerType === 'mouse' ? .004 : .0058); drag.x = e.clientX; drag.y = e.clientY; } });
  const up = e => { if (e.pointerId === sid) { sid = null; stick.on = false; stick.x = stick.y = 0; A.UI.stick(); } if (drag && e.pointerId === drag.id) drag = null; }; addEventListener('pointerup', up); addEventListener('pointercancel', up);
  G.run = v => { run = v; }; const live = () => G.on && G.i >= 0 && G.V && G.V.al && !G.over;
  G.phoneToggle = () => { if (!live() || G.me.act || G.me.lock > 0) return; G.me.an = G.me.an === AN.phone ? 0 : AN.phone; A.Snd.play('act'); };
  G.act = () => { if (G.who && !live()) return; const c = G.cand; if (!live() || !c || G.me.act || G.me.lock > 0) return; A.Snd.play('act'); if (c.q === 'sp') { const s = world.spots[c.i]; G.me.act = { no: -1, t0: T0, d: 99, x: s.x, z: s.z, sp: c.i, ax: s.ax, az: s.az }; G.me.x = s.x; G.me.z = s.z; G.me.yaw = s.yaw; G.me.an = AN[A.SPOTS[s.g].an]; } G.send(c); };
  G.fire = () => { if (!live() || G.tgt < 0 || G.me.lock > 0) return; if (G.V.am <= 0 || G.V.cd || G.W.ph !== 'play') { A.Snd.play('no'); return; } G.send({ q: 'fire', id: G.tgt }); };
  G.next = d => { if (!G.who) return; const L = G.who.map((w, i) => i).filter(i => { const c = pos(G.who[i][1]); return c && c.an !== AN.hide && c.an !== AN.fall; }); if (!L.length) return; const k = L.indexOf(G.spec); G.spec = L[(k + d + L.length) % L.length]; };

  function control(dt) {
    const m = G.me; if (!live()) return; if (m.lock > 0) { m.lock -= dt; if (m.lock <= 0) m.an = 0; return; } if (m.act && m.act.no === -1 && T0 - m.act.t0 > 1.3) { m.x = m.act.ax; m.z = m.act.az; m.act = null; m.an = 0; }
    let x = stick.x + (K.KeyD || K.ArrowRight ? 1 : 0) - (K.KeyA || K.ArrowLeft ? 1 : 0), y = stick.y + (K.KeyS || K.ArrowDown ? 1 : 0) - (K.KeyW || K.ArrowUp ? 1 : 0); if (A.UI.open()) x = y = 0; const l = hyp(x, y), go = l > .2;
    if (m.act) { if (go && T0 - m.act.t0 > .35 && m.act.no !== -1) { const a = m.act; m.act = null; if (a.sp != null) { m.x = a.ax; m.z = a.az; } m.an = 0; G.send({ q: 'stop' }); } return; }
    if (!go) { if (m.an === 1 || m.an === 2) m.an = 0; return; } const r = run || K.ShiftLeft || K.ShiftRight, a = Math.atan2(x, y) + G.cam.y, v = r ? A.RUN : A.WALK; const d = wrap(a - m.yaw); m.yaw = wrap(m.yaw + clamp(d, -9 * dt, 9 * dt)); const k = Math.abs(d) > 2 ? .35 : 1; m.x += Math.sin(a) * v * dt * k; m.z += Math.cos(a) * v * dt * k;
    for (let i = 0; i < A.N; i++) { if (i === G.id) continue; const o = pos(i); if (!o || o.an === AN.hide || o.an >= 3 && o.an !== AN.phone && o.an !== AN.call && o.an !== AN.look) continue; const ex = m.x - o.x, ez = m.z - o.z, e = hyp(ex, ez); if (e < .46 && e > .01) { m.x += ex / e * (.46 - e) * .3; m.z += ez / e * (.46 - e) * .3; } }
    Nav.push(m); m.an = r ? 2 : 1; m.ph += dt * (r ? 5.6 : 3.4); if (m.ph > 1.55) { m.ph = 0; A.Snd.play('step', r ? 1.6 : .8); }
  }
  /* yaxındakı mümkün əməl: əvvəl tapşırığa uyğun olan */
  function seek() {
    G.cand = null; const m = G.me, V = G.V; if (!live() || m.act || m.lock > 0) return; const L = G.crowd.L, tk = V.T, B = tk[1];
    if (B && G.W.ph === 'play') { if (B.k === 'grab') { const it = world.items[B.i]; if (it && G.W.it[B.i] !== '1' && hyp(it.x - m.x, it.z - m.z) < 1.7) { G.cand = { q: 'grab' }; G.candT = 'Götür'; return; } } else if (B.k === 'pick') { let b = -1, bd = 1.15; for (let i = 0; i < A.N; i++) { const o = L[i]; if (i === G.id || o.an === AN.hide || o.an === AN.fall) continue; const d = hyp(o.x - m.x, o.z - m.z); if (d < bd) { bd = d; b = i; } } if (b >= 0) { G.cand = { q: 'pick', id: b }; G.candT = 'Cibinə gir'; } } }
    let b = null, bd = 1.35; const g0 = tk[0] && tk[0].k === 'spot' ? tk[0].g : ''; for (const s of world.spots) { if (!A.SPOTS[s.g].t) continue; let d = Math.min(hyp(s.x - m.x, s.z - m.z), hyp(s.ax - m.x, s.az - m.z)); if (d > 1.35) continue; if (s.g === g0) d -= 1; if (d < bd && !busy(s)) { bd = d; b = s; } } if (b && (!G.cand || b.g === g0)) { G.cand = { q: 'sp', i: b.i }; G.candT = SHORT[b.g] || 'İstifadə et'; }
  }
  const SHORT = { bench: 'Otur', news: 'Oxu', board: 'Bax', ticket: 'Bilet al', vend: 'Su al', kiosk: 'Qəzet al', wall: 'Söykən', chat: 'Söhbət et', atm: 'Bankomat', cafe: 'Çay iç', fount: 'Bax', food: 'Sifariş et', shop: 'Bax', desk: 'İşlə', print: 'Çap et', water: 'Su iç', coffee: 'Kofe', sofa: 'Oxu', meet: 'Otur', white: 'Bax', view: 'Bax' };
  const busy = s => { for (let i = 0; i < A.N; i++) { if (i === G.id) continue; const o = pos(i); if (o && o.an !== AN.hide && hyp(o.x - s.x, o.z - s.z) < .35) return true; } return false; };
  /* tapşırığın yeri: ən yaxın boş yer */
  G.goal = t => { if (!t) return null; const m = G.me; if (t.k === 'spot') { let b = null, bd = 1e9; for (const s of world.spots) if (s.g === t.g) { const d = hyp(s.x - m.x, s.z - m.z) + (busy(s) ? 40 : 0); if (d < bd) { bd = d; b = s; } } return b && { x: b.x, y: 1.9, z: b.z }; } if (t.k === 'follow') { const o = pos(t.id); return o && o.an !== AN.hide ? { x: o.x, y: 2.15, z: o.z } : null; } if (t.k === 'grab') { const i = world.items[t.i]; return i && { x: i.x, y: i.y + .8, z: i.z }; } return null; };
  function aim() {
    G.tgt = -1; ring.visible = false; if (!live() || G.me.act || G.mode === 1 && !G.V.g) return; const m = G.me, L = G.crowd.L; let best = .3; for (let i = 0; i < A.N; i++) { const o = L[i]; if (i === G.id || o.an === AN.hide || o.an === AN.fall || o.mark || G.mode === 1 && G.gd.includes(i)) continue; const d = hyp(o.x - m.x, o.z - m.z); if (d > A.FIRE || d < .3) continue; const a = Math.abs(wrap(Math.atan2(o.x - cam.position.x, o.z - cam.position.z) - (G.cam.y + PI))) * (1 + d * .02) + d * .006; if (a < best && Nav.sees(m.x, m.z, o.x, o.z)) { best = a; G.tgt = i; } }
    if (G.tgt >= 0) { const o = L[G.tgt]; ring.visible = true; ring.position.set(o.x, .03, o.z); const s = 1 + Math.sin(T0 * 6) * .06; ring.scale.set(s, 1, s); }
  }

  /* ---------- hərəkətli əşyalar ---------- */
  const ease = t => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
  function moving(dt) {
    if (evs) { evs.t += dt; const t = evs.t; if (mov.t) { let x = -70 + 70 * ease((t - .3) / 4.3), o = clamp((t - 4.9) / .7, 0, 1); if (evs.dep) { const q = t - evs.dep; o = 1 - clamp(q / .6, 0, 1); x = Math.pow(Math.max(0, q - .8), 2.2) * 2.4; if (x > 75) { evs = null; x = -70; o = 0; } } mov.t.position.x = x; mov.dl.position.x = x - o * .62; mov.dr.position.x = x + o * .62; } else if (mov.v) { mov.v.position.x = mov.lb.position.x = -52 + t * 20; if (t > 6) { evs = null; mov.v.position.x = mov.lb.position.x = -60; } } else if (t > 5) evs = null; }
    if (mov.lb) mov.lb.visible = Math.sin(T0 * 17) > -.1; for (let i = 0; i < items.length; i++) items[i].visible = G.W.it[i] !== '1';
    if (drops) { const m = new T.Matrix4(); for (let i = 0; i < 150; i++) { const a = i * 2.399, up = i < 60, q = (T0 * (up ? .9 : .8) + i * .137) % 1, r = up ? q * .85 : 1.02 + q * .5, y = up ? 2.4 + 2.6 * q - 3 * q * q : 1.95 - 1.45 * q * q; m.setPosition(Math.cos(a) * r, y, Math.sin(a) * r); drops.setMatrixAt(i, m); } drops.instanceMatrix.needsUpdate = true; }
    bits = bits.filter(b => { b.t += dt; if (b.e) { const k = b.t / b.d; if (k >= 1) { scene.remove(b.m); if (b.r) burst(b.e); return false; } b.m.position.lerpVectors(b.s, b.e, k); return true; } b.v.y -= 11 * dt; b.m.position.addScaledVector(b.v, dt); if (b.m.position.y < .03) { b.m.position.y = .03; b.v.set(0, 0, 0); } if (b.t > b.d + 1.6) { scene.remove(b.m); return false; } return true; });
  }
  function camera(dt) {
    let m = G.me, h = 1.5; const free = !live(); if (free) { let o = null; if (G.who) { if (G.spec < 0 || !(o = pos(G.who[G.spec][1])) || o.an === AN.hide) { G.next(1); o = G.spec >= 0 ? pos(G.who[G.spec][1]) : null; } } if (!o && G.id != null) o = pos(G.id); if (!o) o = { x: 0, z: 2 }; m = o; }
    const c = G.cam, f = G.fol = G.fol || { x: m.x, z: m.z, y: h }; if (hyp(f.x - m.x, f.z - m.z) > 5) { f.x = m.x; f.z = m.z; } const k = 1 - Math.exp(-dt * 14); f.x += (m.x - f.x) * k; f.z += (m.z - f.z) * k; const sit = live() && m.act && [AN.sit, AN.sitread, AN.type, AN.sitdrink].includes(m.an); f.y += ((sit ? 1.2 : h) - f.y) * (1 - Math.exp(-dt * 6));
    const cy = Math.cos(c.p), dx = Math.sin(c.y) * cy, dz = Math.cos(c.y) * cy, dy = Math.sin(c.p), rx = Math.cos(c.y) * .42, rz = -Math.sin(c.y) * .42, W = world.w; let d = .45; const D = 3.4; for (; d < D; d += .1) { const x = f.x + rx + dx * d, z = f.z + rz + dz * d, y = f.y + dy * d, u = f.x + (rx * d / D) + dx * d, w = f.z + (rz * d / D) + dz * d; if (y < .25 || y > 4.6 && world.id === 'metro' || y > 3.15 && world.id === 'ofis' || x < W[0] + .25 || x > W[1] - .25 || z > W[3] - .2 || z < W[2] + (world.id === 'metro' ? -4 : .3) || world.boxes.some(b => b.h > 1.5 && b.h > y - .1 && x > b.x0 - .16 && x < b.x1 + .16 && z > b.z0 - .16 && z < b.z1 + .16 || b.h > 1.5 && b.h > y - .1 && u > b.x0 - .1 && u < b.x1 + .1 && w > b.z0 - .1 && w < b.z1 + .1)) break; }
    d = Math.min(d, D); c.k += (d - c.k) * (d < c.k ? 1 : 1 - Math.exp(-dt * 4)); cam.position.set(f.x + rx + dx * c.k, f.y + dy * c.k, f.z + rz + dz * c.k); cam.lookAt(f.x + rx - dx * 4, f.y - dy * 4, f.z + rz - dz * 4);
    const s = world.sd, fx = f.x - dx * 6, fz = f.z - dz * 6, q = 30 / 1024 * 2; const X = Math.round(fx / q) * q, Z = Math.round(fz / q) * q; sun.position.set(X + s[0] * 1.2, s[1] * 1.2, Z + s[2] * 1.2); sun.target.position.set(X, 0, Z);
  }

  /* ---------- kadr ---------- */
  function interp() { // qonaq: iki paket arasında rəvan keçid
    const B = G.buf, now = performance.now() - 170; while (B.length > 2 && B[1].t <= now) B.shift(); if (!B.length) return; const a = B[0], b = B[1] || a, k = b === a ? 0 : clamp((now - a.t) / (b.t - a.t), 0, 1.25); G.crowd.L.forEach((o, i) => { const p = a.L[i], q = b.L[i]; if (!p || !q) return; const jump = hyp(q[0] - p[0], q[1] - p[1]) > 2.5; o.x = jump ? q[0] : p[0] + (q[0] - p[0]) * k; o.z = jump ? q[1] : p[1] + (q[1] - p[1]) * k; o.yaw = p[2] + wrap(q[2] - p[2]) * Math.min(1, k); o.an = k < .5 ? p[3] : q[3]; o.mark = q[4]; });
  }
  function sim(dt) {
    const S = Sim.S; if (!S) return; if (G.i >= 0) { const m = G.me, p = S.P[G.i]; Sim.state(p, [m.x, m.z, m.yaw, m.an], true); } let n = Math.max(1, Math.ceil(dt / .06)); if (G.ff && S.ph !== 'end') { n = 60; dt = 3; } for (let i = 0; i < n; i++) Sim.step(dt / n);
    st += dt; if (st > .15) { st = 0; push(false); } pt += dt; if (pt >= .115) { pt = 0; N.snap({ s: Sim.pack() }); }
  }
  let prev = performance.now(), ct = 0, ut = 0; const bg = { t: 0 };
  function frame(now) {
    requestAnimationFrame(frame); const dt = Math.min(.1, (now - prev) / 1000); prev = now; T0 += dt; if (!world) return;
    if (G.on) {
      control(dt); if (G.local) { sim(dt); if (!Sim.S) return; Sim.S.C.forEach((c, i) => { const o = G.crowd.L[i]; o.x = c.x; o.z = c.z; o.yaw = c.yaw; o.an = c.an; o.mark = c.mark > 0; }); } else { interp(); G.W.left = Math.max(0, G.W.left - dt); if ((ct += dt) > .1 && live()) { ct = 0; const m = G.me; if (!m.act && !(m.lock > 0)) N.mine([+m.x.toFixed(2), +m.z.toFixed(2), +m.yaw.toFixed(2), m.an, 0]); } }
      if (live()) { const o = pos(G.id), m = G.me; if (o) { o.x = m.x; o.z = m.z; o.yaw = m.yaw; o.an = m.an; } } moving(dt); camera(dt); seek(); aim(); G.crowd.draw(dt, T0, live() && G.cam.k < 1 ? G.id : -1); if ((ut += dt) > .05) { ut = 0; A.UI.tick(); }
    } else idle(dt); R.render(scene, cam);
  }
  /* menyu fonu: canlı izdiham */
  let demo = null; function idle(dt) { if (!demo || demo.id !== world.id) { if (G.crowd) G.crowd.free(scene); G.crowd = new A.Crowd(scene, A.N, 77, [], G.q > 1); Sim.start({ map: world, mode: 0, lvl: 1, players: [], emit() {} }); demo = { id: world.id, S: Sim.S }; demo.S.left = 1e9; demo.S.ph = 'demo'; Sim.S = null; } Sim.S = demo.S; G.W.it = ''; Sim.useDemo(demo.S); Sim.step(dt); demo.S.C.forEach((c, i) => { const o = G.crowd.L[i]; o.x = c.x; o.z = c.z; o.yaw = c.yaw; o.an = c.an; o.mark = 0; }); Sim.S = null; moving(dt); const v = world.id === 'kuce' ? [9.5, 3.1, 9.2, -2, .9, -3] : world.id === 'metro' ? [11, 2.7, 8.2, -3, 1.1, -5] : [7.5, 2.6, 9.6, -7, .9, -3], a = Math.sin(T0 * .12) * .5; cam.position.set(v[0] + a, v[1], v[2]); cam.lookAt(v[3] + a * 2, v[4], v[5]); const s = world.sd; sun.position.set(s[0] * 1.2 + 2, s[1] * 1.2, s[2] * 1.2); sun.target.position.set(2, 0, 0); G.crowd.draw(dt, T0, -1); }
  G.home = () => { demo = null; }; G.itemKind = i => world.items[i] && world.items[i].k; G.spot = i => world.spots[i]; G.time = () => T0;
  /* tab gizli olanda brauzer kadrları dayandırır; otaq sahibinin matçı dayanmasın */
  setInterval(() => { if (!document.hidden || !G.on || !G.local || !N.on) { bg.t = performance.now(); return; } const n = performance.now(), d = Math.min(1.5, (n - bg.t) / 1000); bg.t = n; prev = n; sim(d); }, 200);

  /* ---------- onlayn ---------- */
  Object.assign(N.hooks, {
    status: k => A.UI.status(k), end: (w, was) => A.UI.lost(w, was), room: f => A.UI.room(f),
    seat: (k, name, i) => { if (N.host && Sim.S && G.on && (k === 'left' || k === 'lost')) { const p = Sim.S.P.find(q => q.seat === i); if (p) Sim.left(p); } A.UI.seat(k, name); },
    hello: i => { N.to(i, { k: 'cfg', c: A.UI.cfg }); const S = Sim.S; if (!S || !G.on || S.ph === 'end') return; const key = N.seats[i].key, p = S.P.find(q => q.key === key && q.alive && (q.seat < 0 || q.seat === i)); N.to(i, start(G.info.seed, G.info.gd)); if (p) { p.bot = false; p.seat = i; p.act = null; p.goal = null; if (p.c.an < 3) p.c.an = 0; hello(p); } else N.to(i, { k: 'who', L: S.P.map(q => [q.name, q.c.id, q.guard ? 1 : 0]) }); last = {}; push(true); },
    state: (i, a) => { const S = Sim.S; if (S && G.on) Sim.state(S.P.find(p => p.seat === i), a); }, ask: (m, i) => { const S = Sim.S; if (S && G.on) { Sim.ask(S.P.find(p => p.seat === i), m); push(false); } },
    snap: m => { if (!G.on || !m.s) return; const L = Sim.unpack(String(m.s)); if (L.length !== A.N) return; G.buf.push({ t: performance.now(), L }); if (G.buf.length === 1) interp(); if (G.buf.length > 12) G.buf.splice(0, 6); },
    world: m => { if (m.k === 'cfg') return A.UI.setCfg(m.c); if (m.k === 'start') { if (A.MAPS.some(q => q.id === m.map) && Array.isArray(m.gd)) { Sim.S = null; enter(m, -1); } return; } if (m.k === 'home') return A.UI.back(); if (!G.on) return; if (m.k === 'you') place(m.i, m.id, m.x, m.z, m.y); else if (m.k === 'st') { const l = G.W; G.W = m; if (l.ph !== m.ph) A.UI.phase(m.ph); } else if (m.k === 'me') priv(m); else event(m); }
  });
  size(); requestAnimationFrame(frame);
})();
