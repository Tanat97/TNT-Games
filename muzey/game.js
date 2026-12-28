/* GECƏ NÖVBƏSİ — oyunçu: yeriş, baxış, fənər, hədəf seçimi, qəfil qorxutma və bütün səhnənin göstərilməsi */
(function () {
  'use strict';
  const T = window.THREE, Y = window.MZ, { clamp, wrapA, CFG, P } = Y, M = Y.Map, G = Y.G, B = Y.Mdl, D = Y.World, S = Y.Sim, N = Y.Net, Snd = Y.Snd, V3 = T.Vector3, PI = Math.PI;
  const g = Y.Game = { on: false, paused: false, sens: 1, foc: null, hold: null, holdT: 0, inp: { x: 0, y: 0, run: 0 }, danger: 0 };
  const me = g.me = { x: 15.6, z: 58.6, yaw: -PI / 2, pitch: 0, vx: 0, vz: 0, v: 0, bob: 0, stam: 1, tired: 0, cr: 0, lt: 1, eh: CFG.eye, shake: 0, stp: 0, sway: 0, sp: 0 };
  let cam, hands, js = null, ghost = null, snapT = 0; const mv = new Map(), pv = [null, null, null, null], pool = new Map(), dir = new V3(), tv = new V3(), eu = new T.Euler(0, 0, 0, 'YXZ');
  g.auth = () => !N.on || N.host; const my = g.my = () => S.pl[N.me]; const act = g.act = m => { if (g.auth()) S.act(m, N.me); else N.ask(m); };
  const model = k => { let h = pool.get(k); if (!h) { h = B.make(k); h.g.visible = false; G.scene.add(h.g); pool.set(k, h); } return h; };

  /* ---------- yaddaş ---------- */
  g.load = () => { try { return Object.assign({ open: 1, won: 0, done: [] }, JSON.parse(localStorage.getItem('muzey-1')) || {}); } catch (e) { return { open: 1, won: 0, done: [] }; } };
  g.save = o => { try { localStorage.setItem('muzey-1', JSON.stringify(o)); } catch (e) { /* blocked */ } };

  let veil; /* qəfil qorxutmada arxa planı örtən qaranlıq */
  g.boot = () => { cam = G.cam; D.build(); veil = new T.Mesh(new T.PlaneGeometry(9, 9), new T.MeshBasicMaterial({ color: 0x010102, fog: false })); veil.position.z = -1.25; veil.visible = false; cam.add(veil); try { const s = +localStorage.getItem('muzey-sens'); if (s) g.sens = s; } catch (e) { /* blocked */ } };
  g.begin = () => { if (hands) cam.remove(hands.g); hands = B.hands(N.me); cam.add(hands.g); g.on = true; g.paused = false; me.lt = 1; me.stam = 1; G.fx.fade = 0; };
  g.stop = () => { g.on = false; S.on = false; S.n = 0; S.M = []; S.it = []; S.ph = 'menu'; S.st = -1; S.shut.bd = S.shut.vd = true; S.dark = 0; js = null; veil.visible = false; G.scareL.intensity = 0; if (hands) { cam.remove(hands.g); hands = null; } pv.forEach((h, i) => { if (h) { G.scene.remove(h.g); pv[i] = null; } }); pool.forEach(h => { h.g.visible = false; }); mv.clear(); Snd.music(0); G.fx.danger = G.fx.hide = G.fx.down = 0; };
  g.play = n => { if (!g.auth()) return; if (!N.on) { S.pl = [S.spawn(0, g.nick || 'Siz'), null, null, null]; } S.start(n); };
  S.emit = e => { g.ev(e); if (N.host) N.cast(e); }; S.sync = () => { if (N.host) N.cast({ k: 'core', c: S.core() }); changed(); };
  function tp(x, z) { me.x = x; me.z = z; me.vx = me.vz = 0; const p = my(); if (p) { p.x = x; p.z = z; } }
  g.world = e => { try { if (e.k === 'core') { S.apply(e.c, N.me); changed(); if (e.c.on && !g.on) { const p = my(); if (p) { g.begin(); Y.UI.begin(); const s = Y.SPAWN[N.me]; tp(s[0], s[1]); me.yaw = -PI / 2; } } } else g.ev(e); } catch (x) { console.error('ev', e.k, x); } };
  let lastC = -1; function changed() { const p = my(); if (!p) return; if (p.carry !== lastC) { lastC = p.carry; if (hands) { while (hands.it.children.length) hands.it.remove(hands.it.children[0]); const o = S.it[p.carry]; if (o) { const m = B.item(o.t); m.castShadow = false; hands.it.add(m); } } } g.hold = null; g.holdT = 0; Y.UI && Y.UI.changed(); }

  /* ---------- xəbərlər ---------- */
  const hgt = (x, z) => Y.hAt(x, z) + 1.3, snd = (n, v, x, z) => Snd.play(n, v, x, hgt(x, z), z);
  g.ev = e => {
    const U = Y.UI;
    if (e.k === 'night') { g.begin(); U.begin(); const s = Y.SPAWN[N.me]; tp(s[0], s[1]); me.yaw = -PI / 2; me.pitch = 0; js = null; G.fx.fade = 1; setTimeout(() => { G.fx.fade = 0; }, 900); U.title(e.n); }
    else if (e.k === 'say') U.say(e.L);
    else if (e.k === 'fx') { snd(e.n, e.n === 'use' || e.n === 'put' ? .9 : .8, e.x, e.z); if (e.n === 'spot') { const d = Math.hypot(e.x - me.x, e.z - me.z); if (d < 16) { snd(e.m, .75, e.x, e.z); G.fx.glitch = Math.max(G.fx.glitch, .35); } } }
    else if (e.k === 'stage') { if (e.ev === 'lid') { snd('lid', 1.2, 10, 43.5); me.shake = Math.max(me.shake, .5 * clamp(1.6 - Math.hypot(me.x - 10, me.z - 43.5) / 30, 0, 1)); } if (e.ev === 'bdoor') snd('gate', 1.2, 29, 28.5); if (e.ev === 'vdoor') snd('gate', 1.2, 29, 4.5); if (e.ev === 'ladygo') { Snd.play('scratch', .8, 9.9, 2, 27.5); snd('lady', .9, 9.9, 27.5); } if (e.ev === 'waxgo') snd('wax', 1, 48, 44); if (e.ev === 'dollgo') snd('giggle', 1, 48, 27.5); if (e.ev === 'calm') Snd.play('onn', .8); else if (S.dark) { Snd.play('off', .8); G.flick = .9; } }
    else if (e.k === 'mus') { if (e.on) { S.mus = 1; } else { S.mus = 0; } U.mus(e.on); }
    else if (e.k === 'catch') { if (e.i === N.me) jump(e.m, 1); else { snd(e.m, 1.2, e.x, e.z); G.fx.glitch = .6; const p = S.pl[e.i]; if (p) U.toast(p.nm + ' tutuldu! Yanına gedib kömək edin.', 'b'); } }
    else if (e.k === 'tp') { if (e.i === N.me) { G.fx.fade = 1; setTimeout(() => { tp(e.x, e.z); me.yaw = -PI / 2; me.pitch = 0; G.fx.fade = 0; U.toast('Nəzarət otağında ayıldınız. Qalan şans: ' + S.lives, 'w'); }, 500); } }
    else if (e.k === 'up') { Snd.play('up', 1); if (e.i === N.me) U.toast((S.pl[e.by] ? S.pl[e.by].nm : 'Dostunuz') + ' sizi ayağa qaldırdı.', 'g'); }
    else if (e.k === 'note') { if (e.i === N.me) U.toast(e.t, 'w'); }
    else if (e.k === 'scare') scare(e);
    else if (e.k === 'win') { const o = g.load(), first = !o.done.includes(e.n); if (first) o.done.push(e.n); o.open = Math.max(o.open, Math.min(5, e.n + 1)); if (e.n === 5) o.won = (o.won | 0) + 1; g.save(o); Snd.play('win', 1); if (first) try { window.TNT && TNT.report('muzey', { result: 'win', mode: N.on && N.seats.filter(Boolean).length > 1 ? 'online' : 'bot', level: e.n < 3 ? 0 : e.n < 5 ? 1 : 2 }); } catch (x) { /* standalone */ } U.win(e); }
    else if (e.k === 'lose') { Snd.play('lose', 1); U.lose(e); }
  };
  function scare(e) {
    if (e.n === 'face') { if (e.i === N.me) jump(e.m, 0); return; }
    if (e.n === 'appar') { if (ghost) ghost.h.g.visible = false; if (S.M.some(m => m.k === e.m)) { snd('whisper', .7, e.x, e.z); return; } const h = model(e.m); ghost = { h, k: e.m, x: e.x, z: e.z, t: 0, s: 0 }; return; }
    if (e.n === 'flick') G.flick = 1.1; if (e.n === 'snap') D.snap = 1.2; if (e.n === 'knockbox') D.knock = 2; snd(e.n, e.n === 'whisper' || e.n === 'breath' ? 1 : .85, e.x, e.z);
  }
  /* qəfil qorxutma: varlığın üzü birbaşa kameranın qabağında */
  function jump(k, real) { if (js) js.h.g.visible = false; if (ghost) { ghost.h.g.visible = false; ghost = null; } let h = pool.get('js' + k); if (!h) { h = B.make(k); pool.set('js' + k, h); G.scene.add(h.g); if (h.f && h.scr) h.f.material = h.scr; } if (h.hol) h.hol.visible = true; h.g.visible = true; h.g.traverse(o => { o.castShadow = false; }); js = { h, k, t: 0, L: real ? 1.35 : .62, real }; if (h.b) { h.b.al.rotation.set(real ? 1.5 : 1.2, 0, -.35); h.b.ar.rotation.set(real ? 1.6 : 1.1, 0, .35); h.b.el.rotation.set(.5, 0, 0); h.b.er.rotation.set(.5, 0, 0); h.b.hd.rotation.set(.12, 0, .22); } Snd.play('sting', real ? 1.25 : 1); Snd.play(k.slice(0, 3) === 'wax' ? 'wax' : k.slice(0, 5) === 'sheet' ? 'sheet' : k, 1.1); G.fx.glitch = 1; G.fx.flash = .35; me.shake = 1; try { navigator.vibrate && navigator.vibrate(real ? [60, 40, 220] : 120); } catch (e) { /* no */ } }
  g.jump = jump;

  /* ---------- hədəf: baxılan yer ---------- */
  const PL = { use: '', put: '' };
  function focus() {
    g.foc = null; const p = my(), s = S.cur(); if (!p || p.dn || g.paused || S.ph !== 'play' || js) return; if (p.hid >= 0) { g.foc = { l: 'Şkafdan çıx', k: 'unh', a: () => act({ a: 'unhide' }) }; return; }
    cam.getWorldDirection(dir); let best = 1e9; const tl = G.phone ? 1.5 : 1, E = cam.position, add = (x, y, z, r, tol, w, f) => { tv.set(x - E.x, y - E.y, z - E.z); const d = tv.length(); if (d > r) return; const a = d < .6 ? .1 : tv.normalize().angleTo(dir); if (a > tol * tl) return; const q = a + d * .05 + w; if (q < best) { best = q; g.foc = f; } };
    S.pl.forEach((o, i) => { if (o && i !== N.me && o.dn) add(o.x, Y.hAt(o.x, o.z) + .3, o.z, 2.5, .9, -1, { l: 'Dostunuzu qaldırın', k: 'rev' + i, hold: CFG.reviveHold, a: () => act({ a: 'rev', i }) }); });
    if (s) { if (s.k === 'use') S.pts.forEach(n => { if (!S.used.includes(n)) { const q = P[n]; add(q[0], q[1] + Y.hAt(q[0], q[2]), q[2], 2.7, .5, -.2, { l: s.l, k: 'u' + n, hold: s.hold, a: () => act({ a: 'use', n }) }); } }); else if (s.k === 'vote') s.pts.forEach(n => { const q = P[n]; add(q[0], q[1] - 2.6, q[2], 2.7, .5, -.2, { l: Y.VOTE[n], k: 'v' + n, hold: s.hold, a: () => act({ a: 'vote', n }) }); }); else if (p.carry >= 0) { const q = P[s.to]; add(q[0], q[1], q[2], 3.1, .8, -.3, { l: s.l, k: 'put', hold: .7, a: () => act({ a: 'put' }) }); } else S.it.forEach((o, j) => { if (o.s === 'up') add(o.x, o.y + .06, o.z, 2.3, .55, -.2, { l: 'Götür: ' + Y.UI.IT[o.t], k: 't' + j, a: () => act({ a: 'take', j }) }); }); }
    Y.HIDE.forEach((h, i) => add(h[0], Y.hAt(h[0], h[1]) + 1.2, h[1], 2.1, .42, .25, { l: 'Şkafda gizlən', k: 'h' + i, a: () => act({ a: 'hide', h: i }) }));
  }
  g.press = down => { if (!down) { g.hold = null; g.holdT = 0; return; } const f = g.foc; if (!g.on || g.paused || !f) return; if (f.hold) { g.hold = f.k; g.holdT = 0; } else { Snd.play('click', .6); f.a(); } };
  g.light = () => { const p = my(); if (!g.on || g.paused || !p || p.dn) return; me.lt = me.lt ? 0 : 1; Snd.play('light', 1); }; g.crouch = () => { if (g.on && !g.paused) { me.cr = me.cr ? 0 : 1; Y.UI.btn(); } };
  g.lookBy = (dx, dy) => { if (!g.on || g.paused || js && js.real) return; const s = .0022 * g.sens; me.pitch = clamp(me.pitch - dy * s, -1.3, 1.3); me.yaw = wrapA(me.yaw - dx * s); me.sway = clamp(me.sway - dx * .0004, -.12, .12); me.sp = clamp(me.sp + dy * .0004, -.1, .1); };

  /* ---------- yeriş ---------- */
  const floorOf = (x, z) => { const id = M.id(x, z); return id === 'port' || id === 'toy' ? 'wood' : id === 'wax' || id === 'egy' ? 'soft' : 'hard'; };
  function walk(dt) {
    const p = my(), I = g.inp; let x = I.x, y = I.y; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } if (p.dn || p.hid >= 0 || S.ph !== 'play' || js && js.real) x = y = 0;
    const want = I.run && l > .3 && !me.cr && !me.tired; if (want && me.v > 2) { me.stam -= dt / CFG.stamina; if (me.stam <= 0) { me.stam = 0; me.tired = 1; Snd.play('breath', .5); } } else { me.stam = Math.min(1, me.stam + dt * CFG.staminaBack / CFG.stamina * (me.v < .5 ? 1.7 : 1)); if (me.tired && me.stam > .3) me.tired = 0; }
    const sp = (me.cr ? CFG.crouch : want ? CFG.run : CFG.walk) * (g.hold ? 0 : 1), s = Math.sin(me.yaw), c = Math.cos(me.yaw), k = 1 - Math.exp(-dt * 11); me.vx += ((x * c - y * s) * sp - me.vx) * k; me.vz += ((-x * s - y * c) * sp - me.vz) * k; const ox = me.x, oz = me.z; me.x += me.vx * dt; me.z += me.vz * dt; M.resolve(me, .3); me.v = Math.min(Math.hypot(me.vx, me.vz), dt > 0 ? Math.hypot(me.x - ox, me.z - oz) / dt * 1.05 : 0); if (me.v < .05) me.v = 0; me.run = want && me.v > 3.3;
    me.bob += me.v * dt * 2.1; const st = Math.floor(me.bob / PI); if (st !== me.stp && me.v > .6) { me.stp = st; Snd.play('step', me.cr ? .16 : me.run ? 1 : .5, null, 0, 0, floorOf(me.x, me.z)); }
  }

  /* ---------- göstəriş ---------- */
  const stepS = (o, v, dt, x, z, n, vol, len) => { o.sd = (o.sd || 0) + v * dt; if (o.sd > len) { o.sd = 0; Snd.play(n, vol, x, Y.hAt(x, z), z, floorOf(x, z)); } };
  function monsters(dt) {
    const auth = g.auth(), seen = {}; let dg = 0; const p = my(), safe = M.safe(me.x, me.z);
    S.M.forEach(m => {
      if (!auth && m.tx != null) { if (Math.hypot(m.tx - m.x, m.tz - m.z) > 4) { m.x = m.tx; m.z = m.tz; } const a = Math.min(1, dt * 9); m.x += (m.tx - m.x) * a; m.z += (m.tz - m.z) * a; m.yaw += wrapA(m.ty - m.yaw) * a; } const h = model(m.k), hunt = m.s === 'hunt' || m.s === 'awake', d = Math.hypot(m.x - me.x, m.z - me.z); seen[m.k] = 1; h.g.visible = d < 34; h.g.position.set(m.x, Y.hAt(m.x, m.z), m.z); h.g.rotation.y = m.yaw; const wx = m.k[0] === 'w'; if (wx) { if (h.ps !== m.ps) { h.ps = m.ps; B.wpose(h, m.ps); } const f = d < 4.5 && m.ps > 2 ? h.scr : h.calm; if (h.f.material !== f) h.f.material = f; } else if (m.k[0] !== 's') B.pose(h, m.k, m.v, hunt, dt);
      if (m.v > .2) { if (m.k === 'mummy') stepS(h, m.v, dt, m.x, m.z, 'drag', .3, 3.4); else if (wx || m.k[0] === 's') stepS(h, m.v, dt, m.x, m.z, 'creak', .75, 1.5); else if (m.k !== 'lady') stepS(h, m.v, dt, m.x, m.z, 'step', 1.3, m.k === 'doll' ? .5 : .95); }
      const act2 = wx || m.k[0] === 's' ? (m.v > 0 ? 1 : .55) : m.k === 'doll' ? (S.mus ? .45 : 1) : hunt ? 1.15 : .8; let q = clamp(1 - (d - 1.5) / 15, 0, 1) * act2; if (!M.los(m.x, m.z, me.x, me.z)) q *= .55; dg = Math.max(dg, q);
      if (m.k === 'kamil') { klamp.on = 1; klamp.x = m.x; klamp.z = m.z; klamp.y = Y.hAt(m.x, m.z) + .9; klamp.i = .9; }
    }); if (!seen.kamil) klamp.i = 0; pool.forEach((h, k) => { if (k.slice(0, 2) !== 'js' && !seen[k] && !(ghost && ghost.k === k)) h.g.visible = false; }); g.danger += ((safe || !p || p.dn ? 0 : clamp(dg, 0, 1)) - g.danger) * Math.min(1, dt * 3); G.fx.danger = g.danger;
    if (ghost) { const o = ghost, h = o.h; o.t += dt; h.g.position.set(o.x, Y.hAt(o.x, o.z), o.z); h.g.rotation.y = Math.atan2(-(me.x - o.x), -(me.z - o.z)); if (h.b && o.k.slice(0, 3) !== 'wax') B.pose(h, o.k, 0, 0, dt); const dx = o.x - me.x, dz = o.z - me.z, a = Math.abs(wrapA(Math.atan2(-dx, -dz) - me.yaw)); if (!o.s && a < .5 && o.t > .1) { o.s = 1; o.t = 0; Snd.play('appar', .9); G.fx.glitch = Math.max(G.fx.glitch, .5); } h.g.visible = o.s ? !(o.t > .55 && Math.sin(G.time * 60) > 0) : true; if (o.s && o.t > .95 || o.t > 6 || Math.hypot(dx, dz) < 2.6) { h.g.visible = false; ghost = null; G.flick = Math.max(G.flick, .3); } }
  }
  const klamp = { x: 0, y: -50, z: 0, c: '#9fd8c0', i: 0, r: 8, own: 1, pri: 4 }; G.fix.push(klamp);
  const teamL = [];
  function team(dt) {
    teamL.length = 0; S.pl.forEach((p, i) => {
      let h = pv[i]; if (!p || i === N.me) { if (h) { G.scene.remove(h.g); pv[i] = null; } return; } if (!h) { h = pv[i] = B.guard(i); h.sx = p.x; h.sz = p.z; h.yw = p.yaw; G.scene.add(h.g); } const a = Math.min(1, dt * 10); if (Math.hypot(p.x - h.sx, p.z - h.sz) > 4) { h.sx = p.x; h.sz = p.z; } h.sx += (p.x - h.sx) * a; h.sz += (p.z - h.sz) * a; h.yw += wrapA(p.yaw - h.yw) * a; h.pt = (h.pt || 0) + (p.pit - (h.pt || 0)) * a; h.g.visible = p.hid < 0; h.g.position.set(h.sx, Y.hAt(h.sx, h.sz), h.sz); h.g.rotation.y = h.yw; const o = S.it[p.carry], ik = o ? o.t : ''; if (h.ik !== ik) { h.ik = ik; while (h.item.children.length) h.item.remove(h.item.children[0]); if (ik) h.item.add(B.item(ik)); }
      B.poseGuard(h, { v: p.v, dn: p.dn, cr: p.cr, lt: p.lt, pit: h.pt, it: ik }, dt); if (p.v > .5 && !p.dn && p.hid < 0) stepS(h, p.v, dt, h.sx, h.sz, 'step', p.cr ? .2 : p.run ? 1.1 : .6, p.run ? 1.35 : .85);
      if (p.lt && !p.dn && p.hid < 0) { const c = Math.cos(h.pt), y = Y.hAt(h.sx, h.sz) + (p.cr ? .85 : 1.25); teamL.push({ x: h.sx - Math.sin(h.yw) * .45 + Math.cos(h.yw) * .22, y, z: h.sz - Math.cos(h.yw) * .45 - Math.sin(h.yw) * .22, dx: -Math.sin(h.yw) * c, dy: Math.sin(h.pt), dz: -Math.cos(h.yw) * c, d: Math.hypot(h.sx - me.x, h.sz - me.z) }); }
    }); teamL.sort((a, b) => a.d - b.d); G.team(teamL);
  }
  function camera(dt) {
    const p = my(); me.shake = Math.max(0, me.shake - dt * 1.3); const sh = me.shake * .06 + g.danger * .004, sx = (Math.random() - .5) * sh, sy = (Math.random() - .5) * sh, hid = p.hid >= 0; let x = me.x, z = me.z, eh = p.dn ? .32 : hid ? 1.5 : me.cr ? CFG.eyeLow : CFG.eye; if (hid) { const h = Y.HIDE[p.hid]; if (g.hidK !== p.hid) { g.hidK = p.hid; me.yaw = h[2]; me.pitch = 0; } const a = clamp(wrapA(me.yaw - h[2]), -.75, .75); me.yaw = wrapA(h[2] + a); x = h[0] - Math.sin(h[2]) * .46; z = h[1] - Math.cos(h[2]) * .46; me.x = h[0] - Math.sin(h[2]) * .85; me.z = h[1] - Math.cos(h[2]) * .85; } else g.hidK = -1; G.fx.hide = hid ? 1 : 0; G.fx.down = p.dn ? 1 : 0;
    me.eh += (eh - me.eh) * Math.min(1, dt * 7); const bb = Math.sin(me.bob) * clamp(me.v / 4, 0, 1.2), br = Math.sin(G.time * (1.4 + g.danger * 2)) * .006; cam.position.set(x + sx, Y.hAt(x, z) + me.eh + Math.abs(bb) * .035 + br + sy, z); eu.set(me.pitch, me.yaw, p.dn ? .55 : -bb * .006); cam.quaternion.setFromEuler(eu); let fov = 70 + (me.run ? 5 : 0) - g.danger * 4; if (js) fov = 46; fov += innerWidth < innerHeight ? 10 : 0; if (Math.abs(cam.fov - fov) > .05) { cam.fov += (fov - cam.fov) * Math.min(1, dt * 8); cam.updateProjectionMatrix(); }
    const s = G.spot, on = me.lt && !p.dn && !hid; me.sway *= Math.exp(-dt * 6); me.sp *= Math.exp(-dt * 6); const weak = g.danger > .75 ? (Math.sin(G.time * 37) * Math.sin(G.time * 11.3) > .45 ? .35 : 1) : 1; let wd = .4; while (wd < 3.6 && !M.solid(Math.floor(x - Math.sin(me.yaw) * wd), Math.floor(z - Math.cos(me.yaw) * wd))) wd += .4; const near = clamp(wd / 3.4, .32, 1); s.intensity += ((on ? 3.1 * weak * near : 0) - s.intensity) * Math.min(1, dt * 22); tv.set(.2, -.2, -.25).applyMatrix4(cam.matrixWorld); eu.set(me.pitch + me.sp - .02 + br, me.yaw + me.sway * 1.4 + Math.sin(me.bob * .5) * .008, 0); dir.set(0, 0, -1).applyEuler(eu); s.position.copy(cam.position).addScaledVector(dir, .05); s.position.y -= .12; s.target.position.copy(s.position).addScaledVector(dir, 8);
    if (js) { const o = js, h = o.h; o.t += dt; const k = clamp(o.t / .13, 0, 1), f = 1.2 - k * .78 + Math.sin(G.time * 55) * .018, hy = h.b ? ((h.b.hip.position.y + .06 + .5 + h.hy) * h.sc) : 1.62, yx = -Math.sin(me.yaw), yz = -Math.cos(me.yaw); if (o.real) me.pitch *= Math.exp(-dt * 14); const base = cam.position.y + Math.sin(me.pitch) * f; h.g.position.set(cam.position.x + yx * f + Math.sin(G.time * 47) * .02, base - hy - .02, cam.position.z + yz * f); h.g.rotation.set(0, me.yaw + PI, Math.sin(G.time * 39) * .012); veil.visible = true; G.scareL.position.set(cam.position.x + yx * .12, cam.position.y - .28, cam.position.z + yz * .12); G.scareL.intensity = 1.500 * (Math.sin(G.time * 70) > -.4 ? 1 : .2); s.intensity *= .25; G.fx.glitch = o.t < .12 || o.t > o.L - .15 ? .9 : .16; if (o.t > o.L) { h.g.visible = veil.visible = false; js = null; G.scareL.intensity = 0; if (o.real) { G.fx.flash = 0; Snd.play('fall', 1); } } }
  }
  function arms(dt) { if (!hands) return; const p = my(), v = !p.dn && p.hid < 0 && !js; hands.g.visible = v; if (!v) return; const P2 = innerWidth < innerHeight ? .62 : 1, k = Math.min(1, dt * 9), a = clamp(me.v / 3, 0, 1.4), bx = Math.sin(me.bob * .5) * .014 * a, by = -Math.abs(Math.cos(me.bob * .5)) * .016 * a, R = hands.r, L = hands.l, c = p.carry >= 0, h = g.hold; const t = [.25 * P2 + bx - me.sway * .4, -.25 + by + (me.lt ? 0 : -.07), -.44], u = c ? [-.2 * P2 + bx, -.22 + by, -.46] : h ? [-.08, -.2 + Math.sin(G.time * 9) * .015, -.5] : [-.24, -.62, -.35];['x', 'y', 'z'].forEach((q, i) => { R.position[q] += (t[i] - R.position[q]) * k; L.position[q] += (u[i] - L.position[q]) * k; }); R.rotation.set(me.sp * .6, me.sway * 1.4 + .03, 0); L.rotation.set(.12, -.1, 0); }

  /* ---------- kadr ---------- */
  const SHOT = [[33, 3.2, 47.6, 27.5, 2.6, 42], [12.8, 1.9, 48.2, 9.2, 1.2, 42.6], [48, 1.7, 45.4, 48, 1.5, 39], [7.4, 1.7, 23.4, 10.3, 1.95, 27.6], [47.2, 1.500, 25.4, 48.5, 1.2, 28.2], [35, 1.7, 31.8, 24, 1.500, 31]]; let mT = 0;
  function menuCam(dt) { mT += dt; const L = 9, i = Math.floor(mT / L) % SHOT.length, u = mT % L / L, q = SHOT[i]; const a = (u - .5) * .5, dx = q[0] - q[3], dz = q[2] - q[5], c = Math.cos(a), s = Math.sin(a); cam.position.set(q[3] + dx * c - dz * s, q[1], q[5] + dx * s + dz * c); cam.lookAt(q[3], q[4], q[5]); G.fx.fade = u > .93 || u < .04 ? 1 : 0; const f = innerWidth < innerHeight ? 72 : 56; if (Math.abs(cam.fov - f) > .1) { cam.fov = f; cam.updateProjectionMatrix(); } cam.getWorldDirection(dir); G.spot.intensity = 2.2; G.spot.position.copy(cam.position); G.spot.position.y -= .2; tv.set(-dir.z, 0, dir.x); G.spot.target.position.copy(cam.position).addScaledVector(dir, 6).addScaledVector(tv, Math.sin(G.time * .5) * 1.2); G.fx.danger = .12; }
  const send = () => { const p = my(); if (!p) return; Object.assign(p, { x: me.x, z: me.z, yaw: me.yaw, pit: me.pitch, v: me.v, lt: me.lt, cr: me.cr, run: me.run ? 1 : 0, hf: Math.atan(Math.tan(cam.fov * PI / 360) * cam.aspect) }); };
  g.state = (i, a) => { const p = S.pl[i]; if (p) S.state(p, a); };
  g.snap = s => S.unsnap(s, N.me);
  g.step = dt => {
    dt = Math.min(dt, .05); const p = my(), hush = g.paused && !N.on;
    if (g.on && p && S.n) {
      if (g.paused) g.inp.x = g.inp.y = g.inp.run = 0; if (!hush) { walk(dt); send(); if (g.auth()) S.step(dt); snapT += dt; if (N.on && snapT > .1) { snapT = 0; if (N.host) N.snap(S.snap()); else N.mine([me.x, me.z, me.yaw, me.pitch, me.v, (me.lt ? 1 : 0) | (me.cr ? 2 : 0) | (me.run ? 4 : 0), p.hf].map(v => Math.round(v * 1000) / 1000)); } }
      if (!my()) return; monsters(hush ? 0 : dt); team(dt); camera(dt); arms(dt); focus(); if (g.hold) { if (!g.foc || g.foc.k !== g.hold) { g.hold = null; g.holdT = 0; } else { g.holdT += dt; if (g.holdT >= g.foc.hold) { const f = g.foc; g.hold = null; g.holdT = 0; f.a(); } } }
      G.powerT = S.dark ? .16 : 1; const dl = S.M.find(m => m.k === 'doll'); Snd.music(S.mus && S.ph === 'play' && !hush, 48, 1.1, 27.5); Snd.ear(cam.position.x, cam.position.y, cam.position.z, me.yaw); Snd.frame(dt, { danger: g.danger, musLeft: S.musT == null ? 9 : S.musT, M: S.M.map(m => ({ k: m.k, x: m.x, y: Y.hAt(m.x, m.z), z: m.z, h: m.s === 'hunt' })) }); if (Y.UI) Y.UI.hud(dt);
    } else { menuCam(dt); G.team([]); G.powerT = .55; Snd.ear(29, 1.6, 43, 0); Snd.frame(dt, { danger: 0, M: [] }); }
    cam.updateMatrixWorld(); D.update(S, dt); G.frame(dt);
  };
  let last = 0, warm = 0, slow = 0, slowN = 0; g.loop = t => {
    requestAnimationFrame(g.loop); const dt = (t - last) / 1000; last = t; if (dt <= 0 || dt > 1) return; try { g.step(dt); } catch (e) { if (g.err !== e.message) { g.err = e.message; console.error(e); } }
    /* zəif cihazda keyfiyyət özü azalır */ warm += dt; if (warm > 4 && !document.hidden) { slow += dt; slowN++; if (slow > 3) { const f = g.fps = slowN / slow; slow = slowN = 0; if (f < 34 && !g.fixQ) { if (G.scale > .7) { G.scale -= .15; G.size(); } else if (G.q > 0) { G.scale = 1; G.setQ(G.q - 1); } } } }
  };
  /* tab gizlənəndə otaq sahibi gecəni dayandırmır */ let hd = 0; setInterval(() => { const n = performance.now(); if (document.hidden && N.on && g.on && hd) { if (N.host) { me.v = 0; send(); for (let d = Math.min(1.5, (n - hd) / 1000); d > 0; d -= .05) S.step(Math.min(.05, d)); N.snap(S.snap()); } } hd = n; }, 200);
})();
