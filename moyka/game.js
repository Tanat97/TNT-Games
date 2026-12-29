/* MOYKA — oyunun gedişi: idarəetmə, işçilər, maşınların hərəkəti, onlayn otaq və yaddaş. */
(function () {
  'use strict';
  const MY = window.MY, D = MY.D, Sim = MY.Sim, G = MY.G, N = MY.Net;
  const KEY = 'moyka-1' + (window.name || '');
  const touch = matchMedia('(pointer:coarse)').matches || ('ontouchstart' in window && innerWidth < 900);
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const Game = MY.Game = { touch, started: false, zoom: 1, inp: { x: 0, z: 0, work: false, sticky: false, target: null }, me: { x: 0, z: 5.5, ry: Math.PI, bay: -1, tool: '', moving: false }, rem: {}, view: null, S: null };
  const TOOLS = ['', 'water', 'foam', 'brush', 'dry', 'vac', 'wax'];
  let own = null, played = 0, saveT = 0, last = 0, netT = 0, castRv = 0, castT = 0, stateT = 0, guestS = null, guestV = null, guestEv = [];

  /* ---------- yaddaş ---------- */
  function read() { try { const o = JSON.parse(localStorage.getItem(KEY)); if (!o || !o.d) return null; played = +o.n || 0; return JSON.parse(o.d); } catch (e) { return null; } }
  function save() { if (!own) return; own.S.seen = Date.now(); try { localStorage.setItem(KEY, JSON.stringify({ n: Math.round(played), at: Date.now(), d: JSON.stringify(own.S) })); } catch (e) { /* dolu və ya bağlı */ } saveT = 0; }
  Game.save = save;

  /* Hazırda göstərilən biznes: öz (tək və ya otaq sahibi) və ya dostunuzun (qonaq) */
  const guest = () => N.on && !N.host;
  const S = () => guest() ? guestS : own.S;
  Game.cur = S;
  const host = () => !guest();

  /* ---------- səs ---------- */
  const Sfx = Game.Sfx = (() => {
    let A = null, out = null, on = true, noise = null, ng = null;
    try { on = localStorage.getItem('moyka-snd') !== '0'; } catch (e) { /* bağlı */ }
    const wake = () => { if (A) { if (A.state === 'suspended') A.resume(); return; } try { A = new (window.AudioContext || window.webkitAudioContext)(); out = A.createGain(); out.gain.value = on ? 0.6 : 0; out.connect(A.destination);
      const b = A.createBuffer(1, A.sampleRate, A.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      noise = A.createBufferSource(); noise.buffer = b; noise.loop = true; const f = A.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2400; f.Q.value = 0.6; ng = A.createGain(); ng.gain.value = 0; noise.connect(f); f.connect(ng); ng.connect(out); noise.start(); } catch (e) { A = null; } };
    const tone = (f, t0, len, type, v) => { const o = A.createOscillator(), g = A.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, A.currentTime + t0); g.gain.setValueAtTime(0.0001, A.currentTime + t0); g.gain.exponentialRampToValueAtTime(v || 0.25, A.currentTime + t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, A.currentTime + t0 + len); o.connect(g); g.connect(out); o.start(A.currentTime + t0); o.stop(A.currentTime + t0 + len + 0.05); };
    const play = k => { if (!A || !on) return; try {
      if (k === 'cash') { tone(1318, 0, 0.12, 'square', 0.12); tone(1760, 0.08, 0.25, 'square', 0.12); }
      else if (k === 'click') tone(660, 0, 0.06, 'triangle', 0.15);
      else if (k === 'buy') { tone(523, 0, 0.1, 'triangle', 0.2); tone(784, 0.08, 0.18, 'triangle', 0.2); }
      else if (k === 'star') [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.09, 0.25, 'triangle', 0.2));
      else if (k === 'angry') { tone(180, 0, 0.25, 'sawtooth', 0.12); tone(140, 0.12, 0.3, 'sawtooth', 0.12); }
      else if (k === 'arrive') { tone(440, 0, 0.12, 'sine', 0.12); tone(554, 0.13, 0.15, 'sine', 0.12); }
      else if (k === 'stage') tone(880, 0, 0.07, 'sine', 0.1);
      else if (k === 'no') tone(220, 0, 0.15, 'square', 0.1);
    } catch (e) { /* səs yoxdur */ } };
    const spray = v => { if (ng && A) ng.gain.setTargetAtTime(on ? v : 0, A.currentTime, 0.06); };
    return { wake, play, spray, get on() { return on; }, toggle() { on = !on; try { localStorage.setItem('moyka-snd', on ? '1' : '0'); } catch (e) { /* bağlı */ } if (out) out.gain.value = on ? 0.6 : 0; return on; } };
  })();

  /* ---------- açılış ---------- */
  Game.boot = () => {
    G.init(document.getElementById('cv'));
    let q = touch ? 1 : 2; if (navigator.deviceMemory && navigator.deviceMemory <= 3) q = 0;
    try { const s = localStorage.getItem('moyka-q'); if (s != null && s !== '') q = clamp(+s | 0, 0, 2); } catch (e) { /* bağlı */ }
    G.setQ(q);
    const saved = read(); own = Sim.create(saved, Date.now()); Game.isNew = !saved;
    Game.away = saved ? own.offline(Date.now()) : (own.S.seen = Date.now(), null);
    own.day(Date.now()); own.ev.length = 0;
    input(); requestAnimationFrame(t => { last = t; frame(t); });
    setInterval(() => { if (own && host()) save(); }, 8000);
    addEventListener('pagehide', save); document.addEventListener('visibilitychange', () => { if (document.hidden) { save(); Game.inp.work = false; Game.inp.sticky = false; keys.clear(); } });
  };
  Game.setQ = q => { G.setQ(q); try { localStorage.setItem('moyka-q', q); } catch (e) { /* bağlı */ } };

  /* ---------- alış və digər əmrlər (qonaq otaq sahibindən istəyir) ---------- */
  Game.buy = id => {
    if (guest()) { N.ask({ q: 'buy', id }); return; }
    const r = own.buy(id); afterBuy(r, -1); if (r.ok) save();
  };
  function afterBuy(r, who) {
    if (who >= 0) { N.to(who, { msg: r.msg, ok: r.ok }); if (!r.ok) return; }
    MY.UI.bought(r, who < 0);
  }
  Game.claim = () => { if (guest()) return 0; const v = own.claim(); if (v) { save(); MY.UI.toast(`Gündəlik bonus: +${v}₼`); Sfx.play('cash'); } return v; };

  /* ---------- idarəetmə ---------- */
  const keys = new Set();
  function input() {
    const cv = document.getElementById('cv');
    addEventListener('keydown', e => {
      if (e.target.tagName === 'INPUT') return; const k = e.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'ц', 'ф', 'ы', 'в'].includes(k)) { keys.add(k); Game.inp.target = null; Game.inp.sticky = false; e.preventDefault(); }
      if (k === ' ' || k === 'e') { if (!e.repeat) { Game.press(true); } e.preventDefault(); }
      if (k === 'b' || k === 'm') MY.UI.key(k);
    });
    addEventListener('keyup', e => { const k = e.key.toLowerCase(); keys.delete(k); if (k === ' ' || k === 'e') Game.press(false); });
    // toxunuş: sürüşdürmək — joystik, qısa toxunmaq — oraya get (maşına toxunsanız, yanına gedib yuyursunuz)
    let st = null;
    cv.addEventListener('pointerdown', e => { if (!Game.started) return; Sfx.wake(); st = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), drag: false }; try { cv.setPointerCapture(e.pointerId); } catch (x) { /* köhnə brauzer */ } });
    cv.addEventListener('pointermove', e => {
      if (!st || e.pointerId !== st.id) return; const dx = e.clientX - st.x, dy = e.clientY - st.y, L = Math.hypot(dx, dy);
      if (!st.drag && L > 14 && e.pointerType !== 'mouse') { st.drag = true; Game.inp.target = null; Game.inp.sticky = false; }
      if (st.drag) { const m = Math.min(L, 60), k = L ? m / L : 0; Game.inp.x = dx * k / 60; Game.inp.z = dy * k / 60; MY.UI.stick(st.x, st.y, dx * k, dy * k); }
    });
    const up = e => { if (!st || e.pointerId !== st.id) return; if (!st.drag && performance.now() - st.t < 450) tap(e.clientX, e.clientY); st = null; Game.inp.x = Game.inp.z = 0; MY.UI.stick(null); };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('wheel', e => { e.preventDefault(); Game.zoom = clamp(Game.zoom * (e.deltaY > 0 ? 1.08 : 0.93), 0.6, 1.5); }, { passive: false });
  }
  function tap(sx, sy) {
    const p = G.ground(sx, sy); if (!p) return; const V = Game.view; let best = null;
    if (V) V.b.forEach((y, i) => { if (y[0] !== 2 || !y[2]) return; const C = D.CARS[y[2][1]]; if (Math.abs(p.x - D.SLOTS[i]) < C.W / 2 + 0.9 && Math.abs(p.z - D.BAY_Z) < C.L / 2 + 0.9) best = i; });
    let t;
    if (best != null) { const C = D.CARS[V.b[best][2][1]], side = Game.me.x < D.SLOTS[best] ? -1 : 1; let x = D.SLOTS[best] + side * (C.W / 2 + 0.55); if (Math.abs(x) > 8.1) x = D.SLOTS[best] - side * (C.W / 2 + 0.55); const sz = [-0.7, 0.7, -1.4, 1.4][(N.on ? N.me : 0) % 4]; t = { x, z: clamp(sz, -C.L / 2 + 0.6, C.L / 2 - 0.6), work: best }; }
    else t = { x: p.x, z: p.z };
    Game.inp.target = t; Game.inp.path = route(Game.me, t);
    Game.inp.sticky = false; Sfx.play('click');
  }
  /* Binaya sütunların arasından girib-çıxmaq üçün ara nöqtələr */
  function route(me, t) {
    const inB = q => Math.abs(q.z) < 4.1 && Math.abs(q.x) < 8.6, ez = q => q.z >= 0 ? 4.9 : -4.9;
    if (inB(t) && !inB(me)) return [{ x: t.x, z: ez(me) }];
    if (!inB(t) && inB(me)) return [{ x: me.x, z: ez(t) }];
    if (inB(t) && inB(me) && Math.abs(t.x - me.x) > 1.2) return [{ x: me.x, z: 4.9 }, { x: t.x, z: 4.9 }];
    return [];
  }
  /* İş düyməsi: basıb saxlamaq — işləyir; qısa toxunmaq — maşın bitənə qədər özü işləyir */
  let pressAt = 0;
  Game.press = down => {
    Sfx.wake();
    if (down) { pressAt = performance.now(); if (Game.inp.sticky) { Game.inp.sticky = false; Game.inp.work = false; pressAt = 0; return; } Game.inp.work = true; }
    else { if (!pressAt) return; if (performance.now() - pressAt < 280 && Game.me.bay >= 0) Game.inp.sticky = true; else Game.inp.sticky = false; Game.inp.work = Game.inp.sticky; pressAt = 0; }
  };

  /* ---------- hərəkət ---------- */
  function carRects(V) {
    const out = []; if (!V) return out;
    V.b.forEach((y, i) => { if (!y[2] || y[0] === 0) return; const C = D.CARS[y[2][1]], p = carPos(i, y[0], y[1], C); out.push([p.x - C.W / 2 - 0.25, p.z - C.L / 2 - 0.25, p.x + C.W / 2 + 0.25, p.z + C.L / 2 + 0.25]); });
    return out;
  }
  function move(dt) {
    const me = Game.me, I = Game.inp, s = S(); let vx = 0, vz = 0;
    if (keys.has('w') || keys.has('arrowup') || keys.has('ц')) vz -= 1; if (keys.has('s') || keys.has('arrowdown') || keys.has('ы')) vz += 1;
    if (keys.has('a') || keys.has('arrowleft') || keys.has('ф')) vx -= 1; if (keys.has('d') || keys.has('arrowright') || keys.has('в')) vx += 1;
    vx += I.x; vz += I.z;
    if (I.target && !vx && !vz) { const w = I.path && I.path.length ? I.path[0] : I.target, dx = w.x - me.x, dz = w.z - me.z, L = Math.hypot(dx, dz); if (L < 0.15) { if (w !== I.target) I.path.shift(); else { if (I.target.work != null) { I.sticky = true; I.work = true; } I.target = null; } } else { vx = dx / L; vz = dz / L; if (L < 0.6 && w === I.target) { vx *= L / 0.6; vz *= L / 0.6; } } }
    const L = Math.hypot(vx, vz); if (L > 1) { vx /= L; vz /= L; }
    const sp = 4.4 * Sim.power(s, 'boots');
    me.moving = L > 0.05;
    if (me.moving) {
      if (I.sticky && L > 0.3 && !I.target) { I.sticky = false; I.work = false; }
      let nx = me.x + vx * sp * dt, nz = me.z + vz * sp * dt;
      nx = clamp(nx, -19.4, 19.4); nz = clamp(nz, -8.6, 9.6);
      const rs = G.colliders.concat(carRects(Game.view)), r = 0.32;
      rs.forEach(b => { if (nx > b[0] - r && nx < b[2] + r && nz > b[1] - r && nz < b[3] + r) { const pushL = nx - (b[0] - r), pushR = b[2] + r - nx, pushU = nz - (b[1] - r), pushD = b[3] + r - nz, m = Math.min(pushL, pushR, pushU, pushD); if (m === pushL) nx = b[0] - r; else if (m === pushR) nx = b[2] + r; else if (m === pushU) nz = b[1] - r; else nz = b[3] + r; } });
      if (I.target && Math.hypot(nx - me.x, nz - me.z) < sp * dt * 0.2) { I.stuck = (I.stuck || 0) + dt; if (I.stuck > 0.6) { I.target = null; I.stuck = 0; } } else I.stuck = 0;
      me.x = nx; me.z = nz; me.ry = Math.atan2(vx, vz);
    }
    // ən yaxın işlənən maşın
    me.bay = -1; me.tool = ''; const V = Game.view;
    if (V) { let bd = 9; V.b.forEach((y, i) => { if (y[0] !== 2 || !y[2]) return; const C = D.CARS[y[2][1]], dx = Math.max(0, Math.abs(me.x - D.SLOTS[i]) - C.W / 2), dz = Math.max(0, Math.abs(me.z - D.BAY_Z) - C.L / 2), d = Math.hypot(dx, dz); if (d <= D.REACH && d < bd) { bd = d; me.bay = i; } }); }
    if (me.bay >= 0) { const c = V.b[me.bay][2], st = c[6].split(','); me.tool = D.STAGES[st[Math.min(c[4], st.length - 1)]].tool; if (I.work && !me.moving) me.ry = Math.atan2(D.SLOTS[me.bay] - me.x, clamp(me.z, -1.5, 1.5) - me.z + 0.0001); }
    if (I.sticky && me.bay < 0 && !I.target) { I.sticky = false; I.work = false; }
  }

  /* ---------- maşın yolu: girib-çıxma ---------- */
  const bez = (a, b, c, t) => (1 - t) * (1 - t) * a + 2 * (1 - t) * t * b + t * t * c;
  const ease = t => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  function carPos(i, ph, t, C) {
    const x = D.SLOTS[i];
    if (ph === 1) { const k = ease(clamp(t / D.IN_T, 0, 1)), k2 = Math.min(1, k + 0.02); const px = bez(14, x, x, k), pz = bez(8.3, 8.3, 0, k), qx = bez(14, x, x, k2), qz = bez(8.3, 8.3, 0, k2); return { x: px, z: pz, ry: Math.atan2(qx - px, qz - pz) || Math.PI }; }
    if (ph === 3) { const k = ease(clamp(t / D.OUT_T, 0, 1)), k2 = Math.min(1, k + 0.02); const px = bez(x, x, -24, k), pz = bez(0, -8.3, -8.3, k), qx = bez(x, x, -24, k2), qz = bez(0, -8.3, -8.3, k2); return { x: px, z: pz, ry: Math.atan2(qx - px, qz - pz) }; }
    return { x, z: D.BAY_Z, ry: Math.PI };
  }
  Game.carPos = carPos;

  /* ---------- kadr ---------- */
  const cars = {}, qcars = {}, workers = {};
  let tunCar = null;
  function frame(t) {
    requestAnimationFrame(frame);
    const rdt = Math.min(0.5, (t - last) / 1000 || 0), dt = Math.min(0.1, rdt); last = t;   // yavaş cihazda da oyun vaxtı düz gedir
    if (!own) return;
    const now = Date.now();
    if (Game.started) move(dt);
    const me = Game.me, working = Game.started && Game.inp.work && me.bay >= 0 && !me.moving;
    // simulyasiya (tək və ya otaq sahibi)
    if (host()) {
      const ps = [{ seat: N.on ? N.me : 0, x: me.x, z: me.z, work: working, bay: me.bay }];
      if (N.on) Object.entries(Game.rem).forEach(([i, r]) => ps.push({ seat: +i, x: r.x, z: r.z, work: r.work, bay: r.bay }));
      if (Game.started) { for (let r = rdt; r > 1e-4; r -= 0.05) own.tick(Math.min(0.05, r), ps, now); played += rdt; }
      Game.view = own.view();
      const ev = own.ev.splice(0);
      if (N.on) {
        netT += dt; castT += dt;
        if (netT > 0.12) { netT = 0; N.flow({ v: Game.view }); }
        if ((own.rv !== castRv && castT > 0.25) || ev.length) { if (own.rv !== castRv) { castRv = own.rv; castT = 0; N.cast({ S: own.S, ev: ev.length ? ev : undefined }); } else N.cast({ ev }); }
      }
      ev.forEach(onEv);
      if (ev.some(e => e.k === 'pay' || e.k === 'buy' || e.k === 'workday')) { clearTimeout(saveT); saveT = setTimeout(save, 1500); }
    } else {
      if (guestV) { guestV.b.forEach(y => { y[1] += rdt; }); Game.view = guestV; }
      guestEv.splice(0).forEach(onEv);
    }
    if (N.on) { stateT += dt; if (stateT > 0.09) { stateT = 0; N.state([+me.x.toFixed(2), +me.z.toFixed(2), +me.ry.toFixed(2), working ? 1 : 0, me.bay, TOOLS.indexOf(me.tool)]); } }
    const s = S(); if (!s) { G.frame(dt, t / 1000); return; }
    G.build(s.br[s.cur], s);
    drawCars(dt); drawWorkers(dt, working);
    Sfx.spray(working && (me.tool === 'water' || me.tool === 'dry') ? 0.22 : working && me.tool === 'vac' ? 0.15 : 0);
    G.follow(me.x, me.z, (innerWidth < innerHeight ? 24 : innerHeight < 520 ? 15.5 : 18) * Game.zoom, !Game.camOk); Game.camOk = true;
    G.frame(dt, t / 1000);
    MY.UI.frame(dt);
  }
  function onEv(e) {
    const UI = MY.UI;
    if (e.k === 'pay') { const y = Game.view && Game.view.b[e.b]; Sfx.play('cash'); UI.pop(D.SLOTS[e.b], 2.6, 0, `+${e.v + e.tip}₼`, e.tip ? `bəxşiş ${e.tip}₼` : ''); G.sparkle(D.SLOTS[e.b], 1.2, 0); }
    else if (e.k === 'tun') UI.pop(G.tunX || 13, 3.6, -0.5, `+${e.v}₼`, 'avtomat');
    else if (e.k === 'angry') { Sfx.play('angry'); UI.toast(e.q ? 'Növbədəki müştəri gözləməkdən yorulub getdi' : 'Müştəri gözləyə bilmədi, maşını yuyulmamış apardı', 'bad'); }
    else if (e.k === 'arrive') Sfx.play('arrive');
    else if (e.k === 'stage') Sfx.play('stage');
    else if (e.k === 'nostock') UI.toast('Şampun qurtarıb: köpük çox yavaş gedir. Mağazadan şampun alın', 'bad');
    else if (e.k === 'auto') UI.toast('Avtomatik sifariş: 40 ölçü şampun alındı (30₼)');
    else if (e.k === 'workday') { UI.workday(e.n); report(1); }
    else if (e.k === 'task') { Sfx.play('star'); UI.toast(`Tapşırıq tamamlandı: +${e.v}₼`); }
    else if (e.k === 'day') UI.newDay();
    else if (e.k === 'buy') { if (e.open) report(2); if (e.star) { Sfx.play('star'); UI.toast(`Moykanız ${e.star} ulduz oldu! Daha çox və bahalı maşın gələcək`); } }
    else if (e.k === 'move') { Game.me.x = 0; Game.me.z = 5.5; Game.camOk = false; }
  }
  function report(level) { try { if (window.TNT) TNT.report('moyka', { result: 'win', mode: N.on && N.seats.filter(Boolean).length > 1 ? 'online' : 'bot', level }); } catch (e) { /* ayrıca açılıb */ } }

  function dropCar(g) { if (!g) return; G.scene.remove(g); const u = g.userData; [u.paint, u.dirt, u.fm].forEach(m => m && m.dispose()); }
  function drawCars(dt) {
    const V = Game.view; if (!V) return; const seen = {};
    V.b.forEach((y, i) => {
      if (!y[2] || y[0] === 0) return; const c = y[2], id = c[0]; seen[id] = 1;
      let g = cars[id]; if (!g && qcars[id]) { g = cars[id] = qcars[id]; delete qcars[id]; } if (!g) { g = cars[id] = G.car(c[1], c[2]); G.scene.add(g); }
      const C = D.CARS[c[1]], p = carPos(i, y[0], y[1], C); g.position.set(p.x, 0, p.z); g.rotation.y = p.ry;
      G.carLook(g, c[3], c[6].split(','), y[0] === 3 ? 99 : c[4], c[5]);
    });
    Object.keys(cars).forEach(id => { if (!seen[id]) { dropCar(cars[id]); delete cars[id]; } });
    // növbə: yolun kənarında gözləyən maşınlar
    const qs = {};
    V.q.forEach((q, k) => { const id = q[0]; qs[id] = 1; let g = qcars[id]; if (!g) { g = qcars[id] = G.car(q[1], q[2]); G.scene.add(g); G.carLook(g, q[3], D.BASE_STAGES, 0, 0); g.position.set(30, 0, 8.3); } const tx = 16 + k * 5.6; g.position.x += (tx - g.position.x) * Math.min(1, dt * 3); g.position.z = 8.3; g.rotation.y = -Math.PI / 2; });
    Object.keys(qcars).forEach(id => { if (!qs[id]) { dropCar(qcars[id]); delete qcars[id]; } });
    // avtomat tunel
    if (G.tunX != null) { if (!tunCar) { tunCar = G.car(1, 4); G.scene.add(tunCar); } const k = (V.tn || 0) / D.TUN_T; tunCar.visible = true; tunCar.position.set(G.tunX, 0, 5 - k * 12); tunCar.rotation.y = Math.PI; G.carLook(tunCar, 2, D.BASE_STAGES, Math.min(4, Math.floor(k * 5)), (k * 5) % 1); }
    else if (tunCar) tunCar.visible = false;
  }
  function drawWorkers(dt, working) {
    const all = [{ seat: N.on ? N.me : 0, x: Game.me.x, z: Game.me.z, ry: Game.me.ry, work: working, bay: Game.me.bay, tool: Game.me.tool, moving: Game.me.moving, me: true }];
    if (N.on) Object.entries(Game.rem).forEach(([i, r]) => { if (N.seats[i]) all.push(Object.assign({ seat: +i }, r)); });
    const seen = {};
    all.forEach(w => {
      seen[w.seat] = 1; let g = workers[w.seat]; if (!g) { g = workers[w.seat] = G.worker(w.seat); G.scene.add(g); }
      if (!w.me) { const dx = w.x - g.position.x, dz = w.z - g.position.z; w.moving = Math.hypot(dx, dz) > 0.02; g.position.x += dx * Math.min(1, dt * 12); g.position.z += dz * Math.min(1, dt * 12); let dr = w.ry - g.rotation.y; dr = Math.atan2(Math.sin(dr), Math.cos(dr)); g.rotation.y += dr * Math.min(1, dt * 12); }
      else { g.position.set(w.x, 0, w.z); let dr = w.ry - g.rotation.y; dr = Math.atan2(Math.sin(dr), Math.cos(dr)); g.rotation.y += dr * Math.min(1, dt * 14); }
      G.workerPose(g, w.moving, w.work, w.tool, dt);
      if (w.work && w.bay >= 0 && w.tool) { const f = { x: g.position.x + Math.sin(g.rotation.y) * 0.6, y: 1.0, z: g.position.z + Math.cos(g.rotation.y) * 0.6 }; G.spray(f, { x: D.SLOTS[w.bay], z: clamp(g.position.z, -1.8, 1.8) }, w.tool, dt); }
      g.userData.label = (w.me ? 'Siz' : (N.seats[w.seat] || {}).name) || '';
    });
    Object.keys(workers).forEach(i => { if (!seen[i]) { G.scene.remove(workers[i]); delete workers[i]; } });
    Game.workers = workers;
  }

  /* ---------- onlayn otaq ---------- */
  Game.leave = () => { N.leave(); backHome(); };
  function backHome() { guestS = guestV = null; Object.keys(Game.rem).forEach(k => delete Game.rem[k]); Game.view = own.view(); Game.me.x = 0; Game.me.z = 5.5; Game.camOk = false; MY.UI.room(true); }
  N.hooks = {
    status(s) { MY.UI.status(s); },
    room(fresh) {
      if (fresh) { try { if (window.TNT) TNT.room('#' + N.code); } catch (e) { /* ayrıca */ } if (!N.host) { save(); Game.waitW = true; N.ask({ q: 'full' }); } else castRv = 0; }
      Object.keys(Game.rem).forEach(i => { if (!N.seats[i] || +i === N.me) delete Game.rem[i]; });
      MY.UI.room(fresh);
    },
    state(i, a) { Game.rem[i] = { x: a[0], z: a[1], ry: a[2], work: !!a[3], bay: a[4] | 0, tool: TOOLS[a[5] | 0] || '' }; if (a[4] < 0) Game.rem[i].bay = -1; },
    ask(m, i) {
      if (!N.host) return;
      if (m.q === 'full') N.to(i, { S: own.S, v: own.view() });
      else if (m.q === 'buy') { const r = own.buy(String(m.id || '').slice(0, 20)); if (r.ok) save(); afterBuy(r, i); if (r.ok) MY.UI.toast(`${(N.seats[i] || {}).name || 'Dostunuz'} aldı: ${r.msg}`); }
    },
    world(m) {
      if (N.host) return;
      if (m.S) { guestS = Sim.sane(m.S); if (Game.waitW) { Game.waitW = false; Game.me.x = (N.me - 1.5) * 2; Game.me.z = 5.5; Game.camOk = false; MY.UI.room(false); } }
      if (m.v) guestV = m.v;
      if (m.ev) guestEv.push(...m.ev);
      if (m.msg) { if (m.ok) MY.UI.bought({ ok: true, msg: m.msg }, true); else MY.UI.toast(m.msg, 'bad'); }
    },
    seat(what, name) { MY.UI.seat(what, name); },
    end(why, was) { backHome(); MY.UI.ended(why, was); }
  };
})();
