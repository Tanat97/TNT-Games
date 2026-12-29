/* MOYKA 2 — oyunun gedişi: birinci şəxs idarəetmə, alətlər, maşınlar və müştərilər, onlayn otaq, yaddaş. */
(function () {
  'use strict';
  const T = window.THREE, MY = window.MY, D = MY.D, Sim = MY.Sim, G = MY.G, M = MY.M, N = MY.Net;
  const KEY = 'moyka-2' + (window.name || '');
  const touch = matchMedia('(pointer:coarse)').matches || ('ontouchstart' in window && innerWidth < 1000);
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, PI = Math.PI;
  const ease = (rate, dt) => 1 - Math.exp(-rate * dt);
  const Game = MY.Game = { touch, started: false, paused: true, sens: 1, inp: { x: 0, y: 0, run: 0, use: false }, me: { x: -6.75, z: 7.5, yaw: 0, pitch: -0.12, tool: '', carry: -1 }, focus: null, carInfo: null, S: null };
  const me = Game.me;
  let own = null, played = 0, guestS = null, guestV = null, lastRv = 0, castT = 0, viewT = 0, stateT = 0, hitT = 0, syncT = 0, syncI = 0, pending = [];
  const grids = {};          // qonaqda maşınların səthi: id → grid
  const guest = () => N.on && !N.host;
  const S = () => guest() ? guestS : own.S;
  Game.cur = S; Game.guest = guest;
  Game.view = () => guest() ? guestV : own.view();
  const seat = () => N.on ? N.me : 0;

  /* ---------- yaddaş ---------- */
  function read() { try { const o = JSON.parse(localStorage.getItem(KEY)); if (!o || !o.d) return null; played = +o.n || 0; return JSON.parse(o.d); } catch (e) { return null; } }
  function save() { if (!own) return; own.S.seen = Date.now(); try { localStorage.setItem(KEY, JSON.stringify({ n: Math.round(played), at: Date.now(), d: JSON.stringify(own.S) })); } catch (e) { /* dolu və ya bağlı */ } }
  Game.save = save;
  Game.reset = () => { try { localStorage.removeItem(KEY); } catch (e) { /* bağlı */ } own = Sim.create(null); own.day(Date.now()); own.ev.length = 0; played = 0; save(); Object.keys(cars).forEach(dropCar); me.tool = ''; me.carry = -1; };

  /* ---------- səs ---------- */
  const Sfx = Game.Sfx = (() => {
    let A = null, out = null, on = true, ng = null, nf = null, amb = null;
    try { on = localStorage.getItem('moyka-snd') !== '0'; } catch (e) { /* bağlı */ }
    const wake = () => {
      if (A) { if (A.state === 'suspended') A.resume(); return; }
      try {
        A = new (window.AudioContext || window.webkitAudioContext)(); out = A.createGain(); out.gain.value = on ? 0.7 : 0; out.connect(A.destination);
        const b = A.createBuffer(1, A.sampleRate * 2, A.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        const src = A.createBufferSource(); src.buffer = b; src.loop = true; nf = A.createBiquadFilter(); nf.type = 'bandpass'; nf.frequency.value = 2400; nf.Q.value = 0.7; ng = A.createGain(); ng.gain.value = 0; src.connect(nf); nf.connect(ng); ng.connect(out); src.start();
        const s2 = A.createBufferSource(); s2.buffer = b; s2.loop = true; const lf = A.createBiquadFilter(); lf.type = 'lowpass'; lf.frequency.value = 320; amb = A.createGain(); amb.gain.value = 0.035; s2.connect(lf); lf.connect(amb); amb.connect(out); s2.start();
      } catch (e) { A = null; }
    };
    const tone = (f, t0, len, type, v) => { const o = A.createOscillator(), g = A.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, A.currentTime + t0); g.gain.setValueAtTime(0.0001, A.currentTime + t0); g.gain.exponentialRampToValueAtTime(v || 0.25, A.currentTime + t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, A.currentTime + t0 + len); o.connect(g); g.connect(out); o.start(A.currentTime + t0); o.stop(A.currentTime + t0 + len + 0.05); };
    const play = k => {
      if (!A || !on) return; try {
        if (k === 'cash') { tone(1318, 0, 0.12, 'square', 0.1); tone(1760, 0.08, 0.25, 'square', 0.1); }
        else if (k === 'click') tone(660, 0, 0.05, 'triangle', 0.12);
        else if (k === 'pick') { tone(420, 0, 0.07, 'triangle', 0.18); tone(620, 0.05, 0.08, 'triangle', 0.15); }
        else if (k === 'thud') { tone(90, 0, 0.18, 'sine', 0.4); tone(60, 0.02, 0.25, 'triangle', 0.25); }
        else if (k === 'buy') { tone(523, 0, 0.1, 'triangle', 0.2); tone(784, 0.08, 0.18, 'triangle', 0.2); }
        else if (k === 'star') [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.09, 0.25, 'triangle', 0.2));
        else if (k === 'angry') { tone(180, 0, 0.25, 'sawtooth', 0.1); tone(140, 0.12, 0.3, 'sawtooth', 0.1); }
        else if (k === 'arrive') { tone(392, 0, 0.18, 'square', 0.06); tone(392, 0.25, 0.18, 'square', 0.06); }
        else if (k === 'no') tone(200, 0, 0.15, 'square', 0.09);
        else if (k === 'done') { tone(880, 0, 0.1, 'sine', 0.15); tone(1175, 0.1, 0.2, 'sine', 0.15); }
      } catch (e) { /* səs yoxdur */ }
    };
    const F = { water: [2600, 0.55], foam: [1100, 0.4], sponge: [420, 0.35], dry: [700, 0.18], blow: [3200, 0.4], wax: [300, 0.25], tire: [1800, 0.25] };
    const spray = (k) => { if (!ng || !A) return; const f = F[k]; ng.gain.setTargetAtTime(on && f ? f[1] : 0, A.currentTime, 0.05); if (f) nf.frequency.setTargetAtTime(f[0], A.currentTime, 0.05); };
    return { wake, play, spray, get on() { return on; }, toggle() { on = !on; try { localStorage.setItem('moyka-snd', on ? '1' : '0'); } catch (e) { /* bağlı */ } if (out) out.gain.value = on ? 0.7 : 0; return on; } };
  })();

  /* ---------- açılış ---------- */
  Game.boot = () => {
    G.init(document.getElementById('cv'));
    let q = touch ? 1 : 2; if (navigator.deviceMemory && navigator.deviceMemory <= 3) q = 0;
    try { const s = localStorage.getItem('moyka-q'); if (s != null && s !== '') q = clamp(+s | 0, 0, 2); Game.sens = clamp(+(localStorage.getItem('moyka-sens') || 1), 0.4, 2.2); } catch (e) { /* bağlı */ }
    G.setQ(q);
    const saved = read(); own = Sim.create(saved); Game.isNew = !saved;
    Game.away = saved ? own.offline(Date.now()) : (own.S.seen = Date.now(), null);
    own.day(Date.now()); own.ev.length = 0;
    G.build(own.S.br[own.S.cur]); rack(); trash();
    vm.group = new T.Group(); G.vScene.add(vm.group);
    input();
    let last = performance.now();
    const loop = t => { requestAnimationFrame(loop); const raw = clamp((t - last) / 1000, 0, 0.5); last = t; Game.fps = Game.fps ? Game.fps * 0.95 + 0.05 / Math.max(raw, 1e-3) : 30; try { frame(Math.min(raw, 0.1), raw); } catch (e) { console.error(e); } };
    requestAnimationFrame(loop);
    setInterval(() => { if (own && !guest()) save(); }, 8000);
    addEventListener('pagehide', save); document.addEventListener('visibilitychange', () => { if (document.hidden) { save(); release(); } });
  };
  Game.setQ = q => { G.setQ(q); try { localStorage.setItem('moyka-q', q); } catch (e) { /* bağlı */ } };
  Game.setSens = v => { Game.sens = v; try { localStorage.setItem('moyka-sens', v); } catch (e) { /* bağlı */ } };

  /* ---------- əmrlər: qonaq sahibindən istəyir ---------- */
  Game.buy = id => { if (guest()) { N.ask({ q: 'buy', id }); return; } const r = own.buy(id); MY.UI.bought(r, true); if (r.ok) save(); };
  Game.claim = () => { if (guest()) return 0; const v = own.claim(); if (v) { save(); MY.UI.toast(`Gündəlik bonus: +${v}₼`, 'g'); Sfx.play('cash'); } return v; };
  Game.deliver = i => { if (guest()) N.ask({ q: 'deliver', b: i }); else own.deliver(i); Sfx.play('done'); };

  /* ---------- idarəetmə ---------- */
  const keys = {};
  function release() { for (const k in keys) keys[k] = 0; Game.inp.x = Game.inp.y = Game.inp.run = 0; Game.inp.use = false; }
  Game.release = release;
  Game.lock = () => { if (touch) return; const cv = G.R.domElement; try { const r = cv.requestPointerLock && cv.requestPointerLock(); if (r && r.catch) r.catch(() => { }); } catch (e) { /* olmur */ } };
  Game.look = (dx, dy) => { me.yaw -= dx * 0.0023 * Game.sens; me.pitch = clamp(me.pitch - dy * 0.0023 * Game.sens, -1.45, 1.35); };
  function axes() { if (Game.stickOn) return; Game.inp.x = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0); Game.inp.y = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0); Game.inp.run = keys.ShiftLeft || keys.ShiftRight ? 1 : 0; }
  function input() {
    const cv = G.R.domElement;
    addEventListener('keydown', e => {
      if (e.target.tagName === 'INPUT' && e.target.type !== 'range') return;
      if (MY.UI.key(e)) { e.preventDefault(); return; }
      if (!Game.started || Game.paused) return;
      keys[e.code] = 1; axes();
      if (e.code === 'KeyE' && !e.repeat) Game.act();
      if (e.code === 'KeyQ' && !e.repeat) Game.holster();
      if (e.code === 'Space') { Game.inp.use = true; e.preventDefault(); }
      const n = /^Digit([1-6])$/.exec(e.code); if (n && !e.repeat) Game.quick(+n[1] - 1);
      if (/^(Arrow|Space)/.test(e.code)) e.preventDefault();
    });
    addEventListener('keyup', e => { keys[e.code] = 0; axes(); if (e.code === 'Space') Game.inp.use = false; });
    addEventListener('blur', release);
    cv.addEventListener('mousedown', e => { if (touch) return; Sfx.wake(); if (!Game.started || Game.paused) return; if (!document.pointerLockElement) Game.lock(); if (e.button === 0) Game.inp.use = true; if (e.button === 2) Game.act(); });
    addEventListener('mouseup', e => { if (e.button === 0) Game.inp.use = false; });
    // kilid yoxdursa (bəzi brauzerlər): sol düymə basılıykən sürüşdürmək də baxışı çevirir
    addEventListener('mousemove', e => { if (!Game.started || Game.paused || touch) return; if (document.pointerLockElement === cv || (e.buttons & 1)) Game.look(clamp(e.movementX, -250, 250), clamp(e.movementY, -250, 250)); });
    addEventListener('contextmenu', e => { if (Game.started) e.preventDefault(); });
    document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement !== cv && Game.started && !Game.paused && !touch) { release(); MY.UI.pauseFromLock(); } });
    // toxunuş: sol tərəfdə joystik, sağ tərəfdə baxış
    const sk = { id: null, x: 0, y: 0 }, lk = { id: null, x: 0, y: 0 };
    cv.addEventListener('pointerdown', e => {
      if (e.pointerType === 'mouse') return; e.preventDefault(); Sfx.wake(); if (!Game.started || Game.paused) return;
      if (e.clientX < innerWidth * 0.42 && sk.id == null) { sk.id = e.pointerId; sk.x = e.clientX; sk.y = e.clientY; Game.stickOn = true; MY.UI.stick(sk.x, sk.y, 0, 0); }
      else if (lk.id == null) { lk.id = e.pointerId; lk.x = e.clientX; lk.y = e.clientY; }
      try { cv.setPointerCapture(e.pointerId); } catch (x) { /* köhnə */ }
    });
    cv.addEventListener('pointermove', e => {
      if (e.pointerId === sk.id) { let dx = (e.clientX - sk.x) / 55, dy = (e.clientY - sk.y) / 55; const l = Math.hypot(dx, dy); Game.inp.run = l > 1.3 && dy < -0.5 ? 1 : 0; if (l > 1) { dx /= l; dy /= l; } Game.inp.x = Math.abs(dx) < 0.1 ? 0 : dx; Game.inp.y = Math.abs(dy) < 0.1 ? 0 : -dy; MY.UI.stick(sk.x, sk.y, dx * 40, dy * 40, Game.inp.run); }
      else if (e.pointerId === lk.id) { Game.look((e.clientX - lk.x) * 2.4, (e.clientY - lk.y) * 2.2); lk.x = e.clientX; lk.y = e.clientY; }
    });
    const up = e => { if (e.pointerId === sk.id) { sk.id = null; Game.stickOn = false; Game.inp.x = Game.inp.y = Game.inp.run = 0; MY.UI.stick(null); } if (e.pointerId === lk.id) lk.id = null; };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  }

  /* ---------- alətlər ---------- */
  const lvOf = k => { const s = S(); return s ? s.tools[k] : -1; };
  Game.has = k => lvOf(k) >= 0;
  Game.take = k => { if (me.carry >= 0 || !Game.has(k)) return; me.tool = me.tool === k ? '' : k; Sfx.play('pick'); };
  Game.holster = () => { if (me.tool) { me.tool = ''; Sfx.play('click'); } };
  Game.quick = i => { const k = D.HAND[i]; if (!k) return; if (lvOf('belt') < 0) { if (me.tool !== k) MY.UI.toast('Alət kəməri yoxdur: aləti rəfdən götürün', ''); return; } if (Game.has(k)) Game.take(k); };

  /* rəf: sahib olduğunuz alətlər asılır */
  let rackKey = '';
  function rack() {
    const s = S(); if (!s || !G.rackGroup) return; const key = D.HAND.map(k => s.tools[k]).join(',') + G.rackGroup.uuid; if (key === rackKey) return; rackKey = key;
    G.rackGroup.clear(); G.picks = G.picks.filter(p => p.userData.kind !== 'tool');
    D.HAND.forEach((k, i) => { const l = s.tools[k]; if (l < 0) return; const t = M.tool(k, l), p = G.rackSlots[i]; t.position.copy(p); t.rotation.set(-PI / 2 + 0.25, PI / 2, 0); t.scale.setScalar(1.05); G.rackGroup.add(t);
      const hb = new T.Mesh(new T.BoxGeometry(0.45, 0.8, 0.55), new T.MeshBasicMaterial({ visible: false })); hb.position.copy(p); hb.userData = { kind: 'tool', k }; G.rackGroup.add(hb); G.picks.push(hb); });
  }
  /* zibil */
  let trashObjs = [], trashKey = '';
  function trash() {
    const s = S(); if (!s) return; const b = s.br[s.cur], V = Game.view() || {}, carry = V.c || {}, key = b.site + ':' + b.trash.join('') + JSON.stringify(carry);
    if (key === trashKey) return; trashKey = key;
    trashObjs.forEach(o => { G.scene.remove(o); }); G.picks = G.picks.filter(p => p.userData.kind !== 'trash'); trashObjs = [];
    D.TRASHP.forEach(([x, z], i) => { if (b.trash[i] || carry[i] != null) return; const o = M.trash(i); o.position.set(x, 0, z); o.rotation.y = i * 1.7; G.scene.add(o); trashObjs.push(o); const hb = new T.Mesh(new T.BoxGeometry(1.1, 1, 1.1), new T.MeshBasicMaterial({ visible: false })); hb.position.set(x, 0.5, z); hb.userData = { kind: 'trash', i }; G.scene.add(hb); trashObjs.push(hb); G.picks.push(hb); });
  }

  /* ---------- maşınlar və müştərilər (görüntü) ---------- */
  const cars = {};     // id → {m (model), x, z, h, path, s, cust, ...}
  function road(id) { return [[-46 - (id % 3) * 4, 16], [-22, 16], [-20.5, 13], [-19, 11.5]]; }
  function pathLen(p) { let L = 0; for (let i = 1; i < p.length; i++) L += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return L; }
  function along(p, s, out) { for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (s <= l || i === p.length - 1) { const k = l ? clamp(s / l, 0, 1) : 1; out[0] = a[0] + (b[0] - a[0]) * k; out[1] = a[1] + (b[1] - a[1]) * k; return out; } s -= l; } out[0] = p[p.length - 1][0]; out[1] = p[p.length - 1][1]; return out; }
  const pa = [0, 0], pb = [0, 0];
  function setPath(c, pts, speed) { c.path = [[c.x, c.z]].concat(pts); c.s = 0; c.len = pathLen(c.path); c.sp = speed; }
  function gridFor(m) {
    const id = m[0]; if (!guest()) { const c = own.car(id); return c ? c.g : null; }
    if (!grids[id]) grids[id] = Sim.grid(m[4], m[3], m[1]); return grids[id];
  }
  function dropCar(id) { const c = cars[id]; if (!c) return; G.scene.remove(c.m.group); M.disposeCar(c.m); if (c.cust) { G.scene.remove(c.cust); c.cust.traverse(o => { if (o.geometry) o.geometry.dispose(); }); } delete cars[id]; delete grids[id]; }
  function ensure(id, ty, colr, look, x, z, h) {
    let c = cars[id]; if (c) return c;
    const m = M.car(ty, colr, null); m.group.position.set(x, 0, z); m.group.rotation.y = h; G.scene.add(m.group);
    m.body.userData.car = id; m.wheels.forEach(w => { w.userData.tire.userData.car = id; });
    const cust = M.human(M.look(look)); cust.visible = false; G.scene.add(cust);
    c = cars[id] = { id, m, x, z, h, path: null, s: 0, len: 0, sp: 6, cust, look, dirty: 1, drawT: 0, bay: -1, ph: -1 };
    return c;
  }
  /* mövqeyə görə maşınların və müştərilərin hərəkəti */
  function syncCars(dt, t) {
    const V = Game.view(); if (!V) return; const seen = {};
    V.q.forEach((q, k) => {
      const [id, ty, colr, look] = q; seen[id] = 1; const sp = D.QUEUE[Math.min(k, D.QUEUE.length - 1)]; let c = cars[id];
      if (!c) { const r = road(id); c = ensure(id, ty, colr, look, r[0][0], r[0][1], PI / 2); c.q = -1; }
      if (c.q !== k) { c.q = k; if (k === D.QUEUE.length - 1) setPath(c, [[sp[0], sp[1]]], 9); else { const pts = []; if (c.z > 14.5) pts.push([-22, 16], [-20.5, 13], [-19, 11.5]); pts.push([sp[0], sp[1]]); setPath(c, pts, 7); } }
    });
    V.b.forEach((y, i) => {
      const [ph, yt, m] = y; if (!m) return; const id = m[0]; seen[id] = 1; let c = cars[id];
      if (!c) { if (ph === 3) return; const r = road(id); c = ensure(id, m[1], m[2], m[7], ph >= 2 ? D.SLOTS[i] : r[0][0], ph >= 2 ? 0 : r[0][1], ph >= 2 ? PI : PI / 2); }
      c.bay = i; c.meta = m; c.yph = ph; c.yt = yt;
      if (!c.m.grid) { c.m.grid = gridFor(m); if (c.m.grid) { M.drawLayer(c.m); c.dirty = 0; } }
      const x = D.SLOTS[i];
      if (c.ph !== ph) {
        if (ph === 1) { c.q = -2; const pts = []; if (c.z > 14.5) pts.push([-22, 16], [-20.5, 13], [-19, 11.5]); pts.push([x - 3.4, 11.5], [x - 0.6, 9.6], [x, 7.2], [x, 0]); setPath(c, pts, 5.5); }
        if (ph === 3) setPath(c, [[x, -6.5], [x + 1.6, -9.3], [x + 3.4, D.EXIT_Z], [D.EXIT_X - 2.6, D.EXIT_Z], [D.EXIT_X, D.EXIT_Z + 2.5], [D.EXIT_X, 13], [D.EXIT_X + 2, 16], [80, 16]], 6.5);
        if ((ph === 2 || ph === 4) && !(c.path && c.ph === 1 && c.s < c.len - 0.2)) { c.path = null; c.x = x; c.z = 0; c.h = PI; }
        c.ph = ph;
      }
    });
    // görünməyən maşınlar: çıxıb gedənlər yolun sonuna qədər sürür
    Object.keys(cars).forEach(id => { const c = cars[id]; if (!seen[id]) { if (c.ph !== 3 || !c.path || c.s >= c.len - 0.5) dropCar(id); else c.gone = 1; } });
    // hərəkət
    Object.values(cars).forEach(c => {
      if (c.path) {
        let sp = c.sp; if (c.ph === 1 && c.yt != null) { const left = Math.max(0.6, D.IN_T - c.yt - 0.4); sp = clamp((c.len - c.s) / left, 1.2, 13); } else if (c.ph === 2) sp = 6;
        const ahead = Object.values(cars).some(o => o !== c && o.path !== null && Math.hypot(o.x - c.x, o.z - c.z) < 5.2 && Math.cos(Math.atan2(o.x - c.x, o.z - c.z) - c.h) > 0.85 && c.ph !== 3);
        if (!ahead) c.s = Math.min(c.len, c.s + sp * dt);
        along(c.path, c.s, pa); along(c.path, Math.min(c.len, c.s + 1.8), pb);
        c.x = pa[0]; c.z = pa[1]; if (Math.hypot(pb[0] - pa[0], pb[1] - pa[1]) > 0.05) { const th = Math.atan2(pb[0] - pa[0], pb[1] - pa[1]); let d = th - c.h; while (d > PI) d -= 2 * PI; while (d < -PI) d += 2 * PI; c.h += d * ease(8, dt); }
        if (c.s >= c.len - 0.01 && c.ph !== 3) c.path = null; c.spin = (c.spin || 0) + (ahead ? 0 : sp * dt / 0.33);
      }
      c.m.group.position.set(c.x, 0, c.z); c.m.group.rotation.y = c.h; c.m.wheels.forEach(w => { w.rotation.x = c.spin || 0; });
      // müştəri
      const cu = c.cust, y = c.yph; cu.visible = false;
      if (c.bay >= 0 && (y === 2 || y === 4) && !c.gone && !c.path) {
        const x = D.SLOTS[c.bay], hw = c.m.def.W / 2, door = [x - hw - 0.45, 0.35], bench = D.BENCH[c.bay], route = [door, [x - hw - 0.6, 5.6], [bench[0] - 0.4, 6.9], [bench[0], bench[1] + 0.4]], L = pathLen(route);
        let s, pose = 'walk';
        if (y === 2) { s = clamp((c.walk = (c.walk || 0) + dt) * 1.3, 0, L); if (s >= L) pose = 'sit'; }
        else { c.walk = 0; s = L - clamp(c.yt * (L / (D.WALK_T - 0.5)), 0, L); if (s <= 0.05) { pose = 'idle'; } }
        along(route, s, pa); along(route, clamp(s + (y === 2 ? 0.3 : -0.3), 0, L), pb);
        cu.visible = !(y === 4 && c.yt > D.WALK_T); cu.position.set(pa[0], pose === 'sit' ? 0.02 : 0, pa[1]);
        if (pose === 'sit') cu.rotation.y = PI; else if (Math.hypot(pb[0] - pa[0], pb[1] - pa[1]) > 0.01) cu.rotation.y = Math.atan2(pb[0] - pa[0], pb[1] - pa[1]);
        M.pose(cu, t + c.id, pose); cu.userData.at = [pa[0], pa[1]]; c.mood = c.meta[8] ? -1 : 1 - (c.meta[6] || 0) / ((Game.view() || {}).pat || D.BAY_PAT);
      } else c.walk = 0;
      // səthin şəkli
      if (c.yph === 2 && c.m.grid) { c.evT = (c.evT || 0) + dt; if (c.evT > 0.6) { c.evT = 0; c.dirty = 1; } }   // quruma görünsün
      if (c.dirty && c.m.grid) { c.drawT -= dt; if (c.drawT <= 0) { M.drawLayer(c.m); c.dirty = 0; c.drawT = 0.07; } }
      if (c.m.hint) { const on = c.yph === 2 && !!c.m.grid && c.m.hintMode > 0; c.m.hint.visible = on; if (on) c.m.hint.material.opacity = 0.3 + 0.34 * (0.5 + 0.5 * Math.sin(t * 5)); }
    });
  }
  Game.cars = cars;

  /* ---------- toqquşma ---------- */
  function boxes() {
    const out = G.cols.slice();
    Object.values(cars).forEach(c => { const d = c.m.def, a = Math.abs(Math.sin(c.h)) > 0.7, hx = (a ? d.L : d.W) / 2 + 0.05, hz = (a ? d.W : d.L) / 2 + 0.05; out.push([c.x - hx, c.z - hz, c.x + hx, c.z + hz]); });
    return out;
  }
  function collide(p, r) {
    const bx = boxes();
    for (let it = 0; it < 3; it++) for (const b of bx) {
      const cx = clamp(p.x, b[0], b[2]), cz = clamp(p.z, b[1], b[3]), dx = p.x - cx, dz = p.z - cz, d2 = dx * dx + dz * dz;
      if (d2 < r * r) { if (d2 > 1e-8) { const d = Math.sqrt(d2), k = (r - d) / d; p.x += dx * k; p.z += dz * k; } else { const l = p.x - b[0], rr = b[2] - p.x, u = p.z - b[1], w = b[3] - p.z, m = Math.min(l, rr, u, w); if (m === l) p.x = b[0] - r; else if (m === rr) p.x = b[2] + r; else if (m === u) p.z = b[1] - r; else p.z = b[3] + r; } }
    }
    p.x = clamp(p.x, -23, 23); p.z = clamp(p.z, -12.8, 15);
  }

  /* ---------- birinci şəxs alət modeli ---------- */
  const vm = { group: null, tool: null, arm: null, key: '', bob: 0, push: 0, kick: 0, wipe: 0 };
  function vmUpdate(dt, moving, using, contact) {
    const k = me.carry >= 0 ? 'carry' : me.tool, key = k + ':' + (k && k !== 'carry' ? lvOf(k) : '');
    if (key !== vm.key) {
      vm.key = key; vm.group.clear(); vm.tool = null;
      if (k === 'carry') { const t = M.trash(me.carry); t.scale.setScalar(0.55); t.position.set(0, -0.42, -0.62); vm.group.add(t); vm.tool = t; }
      else if (k) { const t = M.tool(k, lvOf(k)); vm.group.add(t); vm.tool = t; const a = M.arm('#d9a780', '#2c5d8f'); t.add(a); }
    }
    vm.group.position.copy(G.cam.position); vm.group.quaternion.copy(G.cam.quaternion);
    if (!vm.tool || k === 'carry') { if (vm.tool) vm.tool.position.y = -0.42 + Math.sin(vm.bob * 2) * 0.012; return; }
    vm.bob += dt * (moving ? 9 : 1.6); vm.kick += ((using ? 1 : 0) - vm.kick) * ease(12, dt); vm.push += ((contact ? 1 : 0) - vm.push) * ease(10, dt); vm.wipe += dt * (contact ? 9 : 0);
    const by = Math.sin(vm.bob * 2) * (moving ? 0.014 : 0.004), bx = Math.cos(vm.bob) * (moving ? 0.012 : 0.003);
    const wx = Math.cos(vm.wipe) * 0.06 * vm.push, wy = Math.sin(vm.wipe) * 0.045 * vm.push;
    const px = innerWidth < innerHeight ? 0.13 : 0.25; vm.tool.position.set(px + bx + wx, -0.27 + by + wy - vm.kick * 0.01, -0.38 - vm.push * 0.18 + vm.kick * 0.02);
    vm.tool.rotation.set(0.04 + vm.kick * 0.03 - vm.push * 0.3, -0.06, 0);
    if (vm.tool.userData.spin) vm.tool.userData.spin.rotation.x += dt * (using ? 30 : 0);
  }
  const tipW = new T.Vector3();
  function tipWorld() { if (!vm.tool) return tipW.copy(G.cam.position); vm.group.updateMatrixWorld(true); return tipW.copy(vm.tool.userData.tip).applyMatrix4(vm.tool.matrixWorld); }

  /* ---------- alətin işi: kameranın baxdığı yerə ---------- */
  const tmp = new T.Vector3(), far = new T.Vector3();
  function bodies(withWheels) { const a = []; Object.values(cars).forEach(c => { if (c.yph === 2 && c.m.grid) { a.push(c.m.body); if (withWheels) c.m.wheels.forEach(w => a.push(w.userData.tire)); } }); return a; }
  const TOOLI = { water: 0, foam: 1, sponge: 2, dry: 3, wax: 4, tire: 5 };
  const TOOLK = ['water', 'foam', 'sponge', 'dry', 'wax', 'tire'];
  function applyHit(h) {
    // h: [carId, toolIndex, u|wheel, v, rad, amt]
    const c = cars[h[0]], g = c ? c.m.grid : null; if (!g) return;
    const k = TOOLK[h[1]];
    if (k === 'tire') { const i = h[2] | 0; if (i >= 0 && i < 4) { g.tires[i] = Math.min(1, g.tires[i] + h[5]); c.dirty = 1; } return; }
    if (Sim.hit(g, k, h[2], h[3], h[4], h[5], c.m.L, c.m.P)) c.dirty = 1;
  }
  let sprayK = '', contactNow = false, usingNow = false;
  function useTool(dt) {
    contactNow = false; usingNow = false; sprayK = '';
    const k = me.tool; if (!k || me.carry >= 0 || !Game.inp.use) return;
    const s = S(), lv = lvOf(k); if (lv < 0) { me.tool = ''; return; }
    const def = D.TOOLS[k], L = def.lv[lv], pow = L[2] * Sim.tool(s, 'gloves')[2] * Sim.speedOf(s.br[s.cur]), reach = L[3], rad = L[4];
    usingNow = true; const blower = k === 'dry' && lv >= 2, spray = def.kind === 'spray' || blower;
    sprayK = blower ? 'blow' : k;
    const h = G.ray(bodies(k === 'tire'), reach + 0.4); const from = tipWorld();   // su və köpük təkərin arxasına da çatır
    if (spray) {
      G.dir(far).multiplyScalar(reach).add(G.cam.position); const to = h ? h.point : far;
      const pk = k === 'foam' ? 'foam' : k === 'tire' ? 'tire' : blower ? 'mist' : 'water';
      const rate = k === 'foam' ? 110 : blower ? 50 : k === 'tire' ? 60 : 260; vm.acc = (vm.acc || 0) + rate * dt; const n = Math.floor(vm.acc); vm.acc -= n;
      if (n) G.fx.emit(pk, from, to, n, k === 'foam' ? 0.16 : blower ? 0.25 : 0.045, k === 'foam' ? 8 : 15);
      if (h && Math.random() < dt * 30) G.fx.burst(k === 'foam' ? 'foam' : 'mist', h.point, k === 'foam' ? 2 : 3, 1.4);
    }
    if (!h) { if (!spray) sprayK = ''; return; }
    const id = h.object.userData.car, c = cars[id]; if (!c || c.yph !== 2) return;
    const dist = h.distance, fall = spray ? clamp(1.25 - dist / reach * 0.6, 0.45, 1) : 1;
    if (!spray && dist > reach) { sprayK = ''; return; }
    if (!spray) { contactNow = true; if (Math.random() < 0.3) G.fx.burst(k === 'sponge' ? 'foam' : k === 'wax' ? 'wax' : 'mist', h.point, 1, 0.6); }
    if (h.object.userData.kind === 'wheel') { if (k === 'tire') { const hit = [id, 5, h.object.userData.i, 0, 0, +(1.6 * pow * dt).toFixed(4)]; applyHit(hit); pending.push(hit); } return; }
    if (k === 'tire') return;
    if (k === 'foam' && c.m.grid && !c.m.grid.sh) { if (guest()) { if (!c.askSoap) { c.askSoap = 1; N.ask({ q: 'soap', id }); } } else { const sc = own.car(id); if (sc) own.soap(sc); } }
    const uv = h.uv; if (!uv) return;
    { const gg = c.m.grid, n = Math.min(D.NV - 1, Math.floor(uv.y * D.NV)) * D.NU + Math.min(D.NU - 1, Math.floor(uv.x * D.NU)); if (gg && (k === 'water' ? gg.d[n] > 0.15 : k === 'sponge' ? gg.d[n] > 0.06 : false) && Math.random() < dt * (k === 'water' ? 26 : 12)) G.fx.burst('mud', h.point, k === 'water' ? 4 : 2, k === 'water' ? 1.6 : 0.7); }
    const hit = [id, TOOLI[k], +uv.x.toFixed(4), +uv.y.toFixed(4), rad, +(pow * fall * dt).toFixed(4)];
    applyHit(hit); pending.push(hit);
  }

  /* ---------- baxılan şey və "E" ---------- */
  let focusT = 0;
  function look(dt) {
    focusT -= dt; if (focusT > 0) return; focusT = 0.08;
    const objs = G.picks.concat(bodies(false)), h = G.ray(objs, 4.2); let f = null;
    if (h) {
      const u = h.object.userData;
      if (u.kind === 'tool' && h.distance < 2.6) f = { kind: 'tool', k: u.k };
      else if (u.kind === 'trash' && h.distance < 2.8) f = { kind: 'trash', i: u.i };
      else if (u.kind === 'bin' && h.distance < 3.2) f = { kind: 'bin' };
      else if (u.car != null) { const c = cars[u.car]; if (c && c.yph === 2) f = { kind: 'car', id: u.car, bay: c.bay, dist: h.distance }; }
    }
    if (me.carry >= 0 && Math.hypot(me.x - D.DUMP[0], me.z - D.DUMP[1]) < 2.6) f = { kind: 'bin' };
    Game.focus = f;
    // ekrandakı maşın paneli: baxılan və ya ən yaxın maşın
    let best = f && f.kind === 'car' ? cars[f.id] : null;
    if (!best) { let bd = 7; Object.values(cars).forEach(c => { if (c.yph !== 2 || !c.m.grid) return; const d = Math.hypot(c.x - me.x, c.z - me.z); if (d < bd) { bd = d; best = c; } }); }
    Game.carInfo = best ? info(best) : null;
  }
  function info(c) {
    const m = c.meta, svc = { wax: m[5] & 1, tire: m[5] & 2 }, q = Sim.quality(c.m.grid, svc), pat = (Game.view() || {}).pat || D.BAY_PAT;
    return { id: c.id, bay: c.bay, name: D.CARS[m[1]].name, q, svc, wait: clamp(1 - m[6] / pat, 0, 1), sh: c.m.grid.sh };
  }
  Game.act = () => {
    const f = Game.focus; Sfx.wake();
    if (me.carry >= 0) {
      const bin = f && f.kind === 'bin';
      if (guest()) N.ask({ q: 'drop', bin: bin ? 1 : 0 }); else own.drop(seat(), bin);
      if (bin) { Sfx.play('thud'); G.fx.burst('dust', new T.Vector3(D.DUMP[0], 1.3, D.DUMP[1]), 14, 1.6); } else Sfx.play('click');
      me.carry = -1; return;
    }
    if (!f) return;
    if (f.kind === 'tool') { Game.take(f.k); if (me.tool === f.k) MY.UI.toast(MY.UI.toolName(f.k) + ' əlinizdədir', ''); }
    else if (f.kind === 'trash') { const ok = guest() ? (N.ask({ q: 'grab', k: f.i }), true) : own.grab(f.i, seat()); if (ok) { me.carry = f.i; me.prevTool = me.tool; Sfx.play('pick'); trashKey = ''; } }
    else if (f.kind === 'car') MY.UI.handover(f.bay);
  };

  /* ---------- oyunçunun hərəkəti ---------- */
  let stepT = 0;
  function move(dt) {
    const s = S(), sp = D.SPEED * Sim.tool(s, 'boots')[2] * (Game.inp.run ? D.RUN : 1) * (me.carry >= 0 ? 0.8 : 1), ix = Game.inp.x, iy = Game.inp.y, l = Math.min(1, Math.hypot(ix, iy));
    const sy = Math.sin(me.yaw), cy = Math.cos(me.yaw);
    // irəli: -z kameranın baxışı
    const vx = (ix * cy - iy * sy) * sp, vz = (-ix * sy - iy * cy) * sp;
    me.vx = (me.vx || 0) + (vx - (me.vx || 0)) * ease(12, dt); me.vz = (me.vz || 0) + (vz - (me.vz || 0)) * ease(12, dt);
    const p = { x: me.x + me.vx * dt, z: me.z + me.vz * dt }; collide(p, 0.3); me.x = p.x; me.z = p.z;
    const moving = l > 0.1; stepT += dt * Math.hypot(me.vx, me.vz);
    const bob = moving ? Math.sin(stepT * 2.3) * 0.035 : 0;
    G.cam.position.set(me.x, D.EYE + bob, me.z); G.cam.rotation.set(me.pitch, me.yaw, 0);
    return moving;
  }

  /* ---------- digər oyunçular ---------- */
  const rem = {};
  const SEATC = ['#2f8fd8', '#e0553a', '#3ab86a', '#d9a520'];
  function remote(i) {
    if (rem[i]) return rem[i];
    const g = M.human(M.look(1000 + i), SEATC[i]); G.scene.add(g);
    return (rem[i] = { g, x: 0, z: 0, yaw: 0, tx: 0, tz: 0, tyaw: 0, tool: -1, use: 0, carry: -1, held: null, heldK: '', t: 0 });
  }
  function remotes(dt, t) {
    for (const i in rem) { if (!N.on || !N.seats[i] || +i === N.me) { G.scene.remove(rem[i].g); delete rem[i]; continue; }
      const r = rem[i], k = ease(10, dt); r.x += (r.tx - r.x) * k; r.z += (r.tz - r.z) * k; let d = r.tyaw - r.yaw; while (d > PI) d -= 2 * PI; while (d < -PI) d += 2 * PI; r.yaw += d * k;
      const mv = Math.hypot(r.tx - r.x, r.tz - r.z) > 0.03; r.g.position.set(r.x, 0, r.z); r.g.rotation.y = r.yaw + PI;
      const hk = r.carry >= 0 ? 'c' + r.carry : r.tool >= 0 ? 't' + r.tool : '';
      if (hk !== r.heldK) { r.heldK = hk; const hand = r.g.userData.p.ra.userData.fo; if (r.held) { r.held.parent.remove(r.held); r.held = null; }
        if (r.carry >= 0) { const o = M.trash(r.carry); o.scale.setScalar(0.5); o.position.set(0, 1.1, 0.4); r.g.add(o); r.held = o; }
        else if (r.tool >= 0) { const o = M.tool(TOOLK[r.tool], Math.max(0, lvOf(TOOLK[r.tool]))); o.position.set(0, -0.32, 0); o.rotation.x = PI / 2; hand.add(o); r.held = o; } }
      M.pose(r.g, t + i, r.carry >= 0 ? 'carry' : r.use ? 'work' : mv ? 'walk' : 'idle');
      if (r.use && r.tool >= 0 && r.held && D.TOOLS[TOOLK[r.tool]].kind === 'spray' && Math.random() < 0.7) { const p = r.held.localToWorld(r.held.userData.tip.clone()); const dir = new T.Vector3(Math.sin(r.yaw + PI) * -3, -0.5 - r.pitch * 3, Math.cos(r.yaw + PI) * -3); G.fx.emit(r.tool === 1 ? 'foam' : 'water', p, p.clone().add(dir), 2, 0.08, 12); }
    }
  }
  Game.rem = rem;

  /* ---------- hadisələr ---------- */
  function events(list) {
    list.forEach(e => {
      if (e.k === 'pay') { MY.UI.paid(e); Sfx.play('cash'); if (e.stars === 5) Sfx.play('star'); }
      else if (e.k === 'angry') { Sfx.play('angry'); MY.UI.toast(e.q ? 'Növbədəki müştəri gözləməkdən bezib getdi' : 'Müştəri gözləməkdən bezdi və maşını yumadan apardı', 'r'); }
      else if (e.k === 'arrive') Sfx.play('arrive');
      else if (e.k === 'buy') { MY.UI.bought({ ok: true, msg: e.msg, star: e.star, id: e.id }, false); Sfx.play(e.star ? 'star' : 'buy'); }
      else if (e.k === 'task') { MY.UI.toast(`Tapşırıq tamam: +${e.v}₼`, 'g'); Sfx.play('cash'); }
      else if (e.k === 'workday') { MY.UI.toast(`İş günü sayıldı: cəmi ${e.n}`, 'g'); Sfx.play('star'); }
      else if (e.k === 'nostock') MY.UI.toast('Şampun qurtarıb: köpük zəif olacaq. Planşetdən alın', 'r');
      else if (e.k === 'auto') MY.UI.toast('Şampun özü sifariş edildi (30₼)', '');
      else if (e.k === 'tun') MY.UI.pop('+' + e.v + '₼', 'tun');
      else if (e.k === 'trash') { MY.UI.toast(e.left ? `Zibil atıldı. Qalıb: ${e.left}` : 'Həyət təmizdir!', 'g'); }
      else if (e.k === 'move') MY.UI.toast(D.SITES[e.i].name + ' şöbəsindəsiniz', 'g');
    });
  }

  /* ---------- kadr ---------- */
  let tt = 0, uiT = 0;
  function frame(dt, raw) {
    tt += dt; const live = Game.started && !Game.paused;
    if (live) played += dt;
    // simulyasiya (tək və ya otaq sahibi)
    if (!guest()) {
      const n = N.on ? N.seats.filter(Boolean).length : 1;
      own.tick(raw || dt, n, Date.now());
      const ev = own.ev.splice(0); if (ev.length) { events(ev); if (N.on && N.host) N.cast({ k: 'ev', e: ev }); }
    }
    const s = S(); if (!s) { G.frame(dt, false); return; }
    // dünya dəyişibsə (alış, şöbə)
    if (G.build(s.br[s.cur])) { rackKey = ''; trashKey = ''; }
    rack(); trash();
    syncCars(dt, tt);
    let moving = false;
    if (live) { moving = move(dt); useTool(dt); look(dt); }
    else { G.cam.position.set(me.x, D.EYE, me.z); G.cam.rotation.set(me.pitch, me.yaw, 0); }
    if (!usingNow) Sfx.spray(''); else Sfx.spray(sprayK);
    remotes(dt, tt);
    vmUpdate(dt, moving, usingNow && !!sprayK, contactNow);
    net(dt);
    G.frame(dt, live && !!vm.tool);
    uiT -= dt; if (uiT <= 0) { uiT = 0.1; MY.UI.tick(); }
    MY.UI.labels();
  }

  /* ---------- onlayn otaq ---------- */
  function stateArr() { return [+me.x.toFixed(2), +me.z.toFixed(2), +me.yaw.toFixed(2), +me.pitch.toFixed(2), me.tool ? TOOLI[me.tool] : -1, usingNow ? 1 : 0, me.carry]; }
  function net(dt) {
    if (!N.on) return;
    stateT -= dt; if (stateT <= 0) { stateT = 0.08; N.state(stateArr()); }
    hitT -= dt; if (hitT <= 0 && pending.length) { hitT = 0.1; const h = pending.splice(0, 200); if (guest()) N.ask({ q: 'hit', h }); else N.cast({ k: 'h', s: 0, h }); }
    if (!N.host) return;
    viewT -= dt; if (viewT <= 0) { viewT = 0.25; N.flow({ k: 'v', v: own.view() }); }
    castT -= dt; if (own.rv !== lastRv && castT <= 0) { lastRv = own.rv; castT = 0.8; N.cast({ k: 'S', S: own.dump() }); }
    syncT -= dt; if (syncT <= 0) { syncT = 4; const ys = own.R.bays.filter(y => y.car && y.ph === 2); if (ys.length) { const y = ys[syncI++ % ys.length]; N.flow({ k: 'g', id: y.car.id, b: Sim.pack(y.car.g) }); } }
  }
  Object.assign(N.hooks, {
    state: (i, a) => { const r = remote(i); r.tx = a[0]; r.tz = a[1]; r.tyaw = a[2]; r.pitch = a[3]; r.tool = a[4]; r.use = a[5]; r.carry = a[6]; if (!r.seen) { r.seen = 1; r.x = a[0]; r.z = a[1]; r.yaw = a[2]; } },
    ask: (m, i) => {
      if (!own) return;
      if (m.q === 'full') { N.to(i, { k: 'S', S: own.dump() }); N.to(i, { k: 'v', v: own.view() }); own.R.bays.forEach(y => { if (y.car) N.to(i, { k: 'g', id: y.car.id, b: Sim.pack(y.car.g) }); }); }
      else if (m.q === 'buy') { const r = own.buy(String(m.id || '')); N.to(i, { k: 'r', ok: r.ok, msg: r.msg }); if (r.ok) save(); }
      else if (m.q === 'hit' && Array.isArray(m.h)) { const h = m.h.slice(0, 300).filter(x => Array.isArray(x) && x.length === 6 && x.every(v => typeof v === 'number' && isFinite(v)) && x[1] >= 0 && x[1] <= 5 && x[4] <= 1.2 && x[5] <= 0.8); h.forEach(applyHit); if (h.length) N.cast({ k: 'h', s: i, h }); }
      else if (m.q === 'soap') { const c = own.car(m.id); if (c) { own.soap(c); N.cast({ k: 'sh', id: c.id, v: c.g.sh }); } }
      else if (m.q === 'grab') { if (!own.grab(m.k | 0, i)) N.to(i, { k: 'nograb' }); }
      else if (m.q === 'drop') own.drop(i, !!m.bin);
      else if (m.q === 'deliver') own.deliver(m.b | 0);
    },
    world: m => {
      if (m.k === 'S') { guestS = Sim.sane(m.S); }
      else if (m.k === 'v') { guestV = m.v; }
      else if (m.k === 'h' && Array.isArray(m.h)) { if (m.s !== N.me) m.h.forEach(applyHit); }
      else if (m.k === 'g') { const c = cars[m.id]; let g = c && c.m.grid; if (!g) g = grids[m.id] = grids[m.id] || Sim.grid(0, 1, c ? c.meta[1] : -1); if (Sim.unpack(g, m.b) && c) c.dirty = 1; }
      else if (m.k === 'sh') { const c = cars[m.id]; if (c && c.m.grid) c.m.grid.sh = m.v; }
      else if (m.k === 'ev') events(m.e || []);
      else if (m.k === 'r') { MY.UI.bought({ ok: m.ok, msg: m.msg }, true); }
      else if (m.k === 'nograb') { me.carry = -1; MY.UI.toast('Bunu artıq dostunuz götürüb', ''); }
    },
    seat: (k, nm, i) => { if (k === 'again') { MY.UI.toast('Əlaqə kəsildi, yenidən qoşulur…', 'r'); return; } MY.UI.toast(nm + (k === 'joined' ? ' moykaya gəldi' : k === 'left' ? ' oyundan çıxdı' : ' ilə əlaqə itdi'), k === 'joined' ? 'g' : ''); if (N.host && k !== 'joined') own.unseat(i); },
    room: fresh => { if (fresh) { try { if (window.TNT) TNT.room('#' + N.code); } catch (e) { /* ayrıca */ } if (!N.host) { Object.keys(cars).forEach(dropCar); me.carry = -1; N.ask({ q: 'full' }); } else lastRv = 0; } MY.UI.room(fresh); },
    end: (why, was) => { guestS = guestV = null; Object.keys(cars).forEach(dropCar); me.carry = -1; MY.UI.ended(why, was); },
    status: k => MY.UI.status(k)
  });
  Game.report = () => { try { if (window.TNT) TNT.report('moyka', { result: 'win', mode: N.on && N.seats.filter(Boolean).length > 1 ? 'online' : 'bot', level: Sim.starsOf(S().br[S().cur]) }); } catch (e) { /* ayrıca */ } };
})();
