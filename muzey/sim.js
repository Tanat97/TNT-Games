/* GECƏ NÖVBƏSİ — gecənin qaydaları və varlıqların davranışı. Yalnız otaq sahibində (və tək oyunda) işləyir;
   qonaqlar hazır vəziyyəti (core) və yerləri (snap) alır. Səhnəyə və səsə toxunmur, yalnız xəbər göndərir. */
(function () {
  'use strict';
  const Y = window.MZ, { clamp, wrapA, CFG, P } = Y, M = Y.Map, rnd = Math.random, pick = a => a[rnd() * a.length | 0], dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const S = Y.Sim = { on: false, n: 0, st: -1, ph: 'menu', used: [], pts: [], need: 0, it: [], M: [], pl: [null, null, null, null], shut: M.shut, dark: 0, mus: 0, lives: 0, end: '', vote: {}, hr: 0, emit() { }, sync() { } };
  const N = () => Y.NIGHTS[S.n], cur = S.cur = () => N() && N().st[S.st], live = () => S.pl.filter(Boolean), pc = S.count = () => live().length || 1, by = a => a[clamp(pc(), 1, 4) - 1];
  const hard = () => [.82, .92, 1, 1.06][clamp(pc(), 1, 4) - 1], range = r => r[0] + rnd() * (r[1] - r[0]);
  let later = []; const after = (t, f) => later.push({ t, f }), say = L => { if (L && L.length) S.emit({ k: 'say', L }); }, fx = (n, x, z, o) => S.emit(Object.assign({ k: 'fx', n, x, z }, o || {}));

  /* ---------- oyunçular ---------- */
  S.spawn = (i, nm) => ({ nm, x: Y.SPAWN[i][0], z: Y.SPAWN[i][1], yaw: -Math.PI / 2, pit: 0, v: 0, lt: 1, cr: 0, run: 0, hf: .8, dn: 0, hid: -1, carry: -1, inv: 0 });
  S.join = (i, nm) => { S.pl[i] = S.spawn(i, nm); S.sync(); };
  S.leave = i => { const p = S.pl[i]; if (!p) return; drop(p); S.pl[i] = null; delete S.vote[i]; S.sync(); if (S.on) { fallen(); votes(); } };
  function drop(p) { if (p.carry < 0) return; const o = S.it[p.carry]; p.carry = -1; if (!o) return; const c = M.near(p.x, p.z) || [Math.floor(p.x), Math.floor(p.z)]; Object.assign(o, { s: 'up', x: +(c[0] + .5).toFixed(2), z: +(c[1] + .5).toFixed(2), y: Y.hAt(c[0] + .5, c[1] + .5) + .02 }); }
  const open = p => p && !p.dn && p.hid < 0 && !M.safe(p.x, p.z);

  /* ---------- gecə ---------- */
  S.start = n => {
    Object.assign(S, { on: true, n, st: -1, ph: 'play', used: [], it: [], M: [], dark: N0(n).st[0].dark0 ? 1 : 0, mus: 0, end: '', vote: {}, hr: 0, lives: CFG.soloLives, scT: range(CFG.scareGap), faceT: -1, trg: {}, spots: null }); S.shut.bd = S.shut.vd = true; later = [];
    S.pl.forEach((p, i) => { if (p) { const q = S.spawn(i, p.nm); S.pl[i] = Object.assign(p, q); } }); stage(0); S.emit({ k: 'night', n }); after(1.6, () => say(N().say));
  };
  const N0 = n => Y.NIGHTS[n];
  function stage(i) {
    S.st = i; S.used = []; S.it = []; S.pts = []; const s = cur(); S.need = s.cnt ? by(s.cnt) : 1;
    if (s.k === 'use') { const a = s.pts.slice(); while (a.length > S.need) a.splice(rnd() * a.length | 0, 1); S.pts = a; S.need = a.length; } else if (s.k === 'vote') S.pts = s.pts.slice();
    else { const L = Y.SPOTS.slice(); if (s.at) { const q = P[s.at]; L.sort((a, b) => Math.hypot(a[0] - q[0], a[1] - q[2]) - Math.hypot(b[0] - q[0], b[1] - q[2])); } else { const to = P[s.to]; for (let k = L.length - 1; k > 0; k--) { const j = rnd() * (k + 1) | 0;[L[k], L[j]] = [L[j], L[k]]; } L.sort((a, b) => (Math.hypot(a[0] - to[0], a[1] - to[2]) < 11 ? 1 : 0) - (Math.hypot(b[0] - to[0], b[1] - to[2]) < 11 ? 1 : 0)); } for (let k = 0; k < S.need; k++) S.it.push({ t: s.it, s: 'up', x: L[k][0], y: .83, z: L[k][1] }); }
    if (s.mon0) monsters(s.mon0); S.sync();
  }
  function finish() {
    const s = cur(), e = s.end || {}; S.hr = s.hr; S.pl.forEach(p => { if (p) p.carry = -1; });
    if (e.dark != null) S.dark = e.dark; if (e.ev === 'calm' || e.ev === 'vdoor' || e.ev === 'bdoor') { S.M = []; S.mus = 0; } if (e.ev === 'bdoor') S.shut.bd = false; if (e.ev === 'vdoor') S.shut.vd = false; if (e.mon) monsters(e.mon); if (e.ev) S.emit({ k: 'stage', ev: e.ev }); say(e.say);
    S.faceT = -1; if (S.st + 1 < N().st.length) stage(S.st + 1); else win();
  }
  function win(end) { S.ph = 'win'; S.end = end || ''; S.M = []; S.mus = 0; S.dark = 0; S.sync(); S.emit({ k: 'win', n: S.n, end: S.end, nm: live().map(p => p.nm) }); }
  function progress() { S.sync(); const s = cur(), c = s.k === 'use' ? S.used.length : S.it.filter(i => i.s === 'done').length; if (c >= S.need) finish(); else if (c === S.need - 1 && S.need > 2 && S.M.length) S.faceT = 7 + rnd() * 9; }

  const mk = (k, x, z) => ({ k, x, z, yaw: 0, v: 0, s: 'roam', t: 0, h: 0, ps: rnd() * 6 | 0, cd: 2.5, pt: 0, path: null, seen: 9 });
  function monsters(k) {
    if (k === 'wax' || k === 'wax2') { const c = k === 'wax' ? by(CFG.waxCount) - (pc() === 1 ? 1 : 0) : 2; [5, 1, 3, 0, 2].slice(0, c).forEach(i => { const q = Y.WAXP[i], m = mk('wax' + i, q[0], q[1]), c2 = M.near(q[0], q[1] + (q[1] > 45 ? -1 : 1)); m.x = c2[0] + .5; m.z = c2[1] + .5; m.cd = 5; S.M.push(m); }); }
    else if (k === 'mummy') S.M.push(Object.assign(mk('mummy', 10, 40.5), { cd: 6 })); else if (k === 'lady') S.M.push(Object.assign(mk('lady', 9.9, 25.5), { cd: 6 })); else if (k === 'doll') { S.M.push(Object.assign(mk('doll', 50, 29.5), { cd: 4 })); S.mus = 1; S.musT = 12; }
    else if (k === 'kamil') { S.M.push(Object.assign(mk('kamil', 34.5, 6.5), { cd: 4 })); Y.SHEETP.slice(0, by(CFG.sheetCount)).forEach((q, i) => S.M.push(Object.assign(mk('sheet' + i, q[0], q[1]), { cd: 6 }))); }
  }

  /* ---------- hərəkət ---------- */
  function go(m, x, z, sp, dt) {
    const d = Math.hypot(x - m.x, z - m.z); if (d < .25) { m.v = 0; return d; } let tx = x, tz = z; m.pt -= dt;
    if (!M.clear(m.x, m.z, x, z)) { if (m.pt <= 0 || !m.path) { m.pt = .4; m.path = M.path(m.x, m.z, x, z); } const p = m.path; if (!p || !p.length) { m.v = 0; return p ? d : 99; } while (p.length > 1 && (Math.hypot(p[0][0] - m.x, p[0][1] - m.z) < .3 || M.clear(m.x, m.z, p[1][0], p[1][1]))) p.shift(); tx = p[0][0]; tz = p[0][1]; } else m.path = null;
    const e = Math.hypot(tx - m.x, tz - m.z) || 1, s = Math.min(sp * dt, e); m.x += (tx - m.x) / e * s; m.z += (tz - m.z) / e * s; m.v = sp; m.yaw += wrapA(Math.atan2(-(tx - m.x), -(tz - m.z)) - m.yaw) * Math.min(1, dt * 8); return d;
  }
  const base = m => m.z < 16.2;       /* zirzəmidəkilər orada qalır, yeganə yolu tutmur */
  function wander(m, sp, dt) { if (!m.to || go(m, m.to[0], m.to[1], sp, dt) < .8 || (m.wt -= dt) < 0) { m.wt = 16; const L = live().filter(p => !p.dn), p = L.length ? pick(L) : null, C = m.k === 'kamil' ? [[22, 9], [30, 10], [37, 9], [24, 13], [33, 15], [38, 14], [29, 7], [21, 15]] : Y.SPOTS.map(q => [q[0], q[1] + 1]); const A = p && rnd() < .65 ? C.filter(q => Math.hypot(q[0] - p.x, q[1] - p.z) < 17) : C; m.to = pick(A.length ? A : C); } }
  const far = m => { const L = live(), C = m.k === 'kamil' || m.k.slice(0, 5) === 'sheet' ? [[20, 9], [38, 9], [38, 15], [20, 15]] : Y.SPOTS; let b = C[0], bd = -1; C.forEach(q => { const d = Math.min(...L.map(p => Math.hypot(p.x - q[0], p.z - q[1]))); if (d > bd) { bd = d; b = q; } }); return b; };
  const watched = m => S.pl.some(p => { if (!p || p.dn || p.hid >= 0) return false; const dx = m.x - p.x, dz = m.z - p.z, d = Math.hypot(dx, dz); if (d > 26) return false; if (d > .6 && Math.abs(wrapA(Math.atan2(-dx, -dz) - p.yaw)) > p.hf + .3 / Math.max(.6, d)) return false; const nx = -dz / (d || 1) * .35, nz = dx / (d || 1) * .35; return M.los(p.x, p.z, m.x, m.z) || M.los(p.x, p.z, m.x + nx, m.z + nz) || M.los(p.x, p.z, m.x - nx, m.z - nz); });
  /* ovçu nəyi hiss edir: qaytarır {x, z, p} */
  function sense(m) {
    let best = null, bd = 1e9; S.pl.forEach(p => {
      if (!open(p) || p.inv > 0 || base(p) !== base(m) && m.k === 'kamil') return; const d = dist(p, m); let ok = false; const loud = p.v > 3.4 ? CFG.hearRun : p.v > 1.6 ? CFG.hearWalk : p.v > .3 ? 1.7 : 0;
      if (m.k === 'mummy') ok = d < loud; else if (m.k === 'lady') ok = p.lt && d < CFG.lightSee && (d < 5 || M.los(m.x, m.z, p.x, p.z)); else { const los = M.los(m.x, m.z, p.x, p.z), a = Math.abs(wrapA(Math.atan2(-(p.x - m.x), -(p.z - m.z)) - m.yaw)); ok = d < loud * .75 || los && (p.lt && d < CFG.kamilLight || a < 1 && d < (p.cr ? 3.5 : 7)); }
      if (ok && d < bd) { bd = d; best = { x: p.x, z: p.z, p }; }
    }); return best;
  }
  function hunter(m, dt) {
    const sp = CFG.speed[m.k], q = m.cd > 0 || m.s === 'back' ? null : sense(m);
    if (q) { if (m.s !== 'hunt') { m.h = 0; fx('spot', m.x, m.z, { m: m.k }); } m.s = 'hunt'; m.lx = q.x; m.lz = q.z; m.t = 0; }
    if (m.s === 'hunt') { m.h += dt; m.t += dt; const d = go(m, m.lx, m.lz, sp[1] * hard(), dt); if (m.h > CFG.chaseMax) back(m); else if (d < .7 && m.t > .4) { m.s = 'look'; m.t = 0; } else if (d === 99) back(m); }
    else if (m.s === 'look') { m.v = 0; m.t += dt; m.yaw += Math.sin(m.t * 1.6) * dt * 1.3; if (m.t > 3.4) { m.s = 'roam'; m.to = null; } }
    else if (m.s === 'back') { m.t += dt; if (go(m, m.to[0], m.to[1], sp[0] * 1.8, dt) < 1.2 || m.t > CFG.backOff) { m.s = 'roam'; m.to = null; m.cd = 2; } }
    else wander(m, sp[0], dt);
    if (m.k === 'kamil' && m.z > 15.2) { m.z = 15.2; if (m.s !== 'back') back(m); }
    touch(m);
  }
  const back = m => { m.s = 'back'; m.t = 0; const q = far(m); m.to = [q[0], q[1]]; };
  function statue(m, dt) {
    const w = watched(m); m.seen = w ? 0 : m.seen + dt; if (w || m.seen < .3 || m.cd > 0) { m.v = 0; return; } let t = null, b = 1e9; S.pl.forEach(p => { if (!p || p.dn || M.safe(p.x, p.z) || p.inv > 0 || m.k[0] === 's' && !base(p)) return; const d = dist(p, m); if (d < b) { b = d; t = p; } }); if (!t) { m.v = 0; if (m.k[0] === 's') { const h = Y.SHEETP[+m.k[5]]; go(m, h[0], h[1], CFG.speed.sheet[0], dt); } return; }
    if (t.hid >= 0 && b < 2.6) { m.v = 0; return; } if (!m.mv) { m.ps = (m.ps + 1 + (rnd() * 4 | 0)) % 6; m.mv = 1; } go(m, t.x, t.z, CFG.speed[m.k[0] === 's' ? 'sheet' : 'wax'][1] * hard(), dt); if (b < 5) m.ps = 3 + m.ps % 3; touch(m);
  }
  function doll(m, dt) {
    S.musT -= dt; if (S.musT <= 0) { S.mus = S.mus ? 0 : 1; S.musT = S.mus ? range(CFG.musicOn) : range(CFG.musicOff); m.gr = CFG.musicGrace; if (S.mus) m.s = 'roam'; S.emit({ k: 'mus', on: S.mus }); }
    const L = S.pl.filter(p => open(p) && !(p.inv > 0)); let n = null, b = 1e9; L.forEach(p => { const d = dist(p, m); if (d < b) { b = d; n = p; } });
    if (S.mus) { m.v = 0; m.t += dt; if (m.t > 4.5 && L.length && !watched(m)) { m.t = 0; const p = pick(L); for (let k = 0; k < 24; k++) { const a = rnd() * 6.28, r = 7 + rnd() * 7, c = M.near(p.x + Math.cos(a) * r, p.z + Math.sin(a) * r); if (!c) continue; const x = c[0] + .5, z = c[1] + .5, d = Math.hypot(x - p.x, z - p.z); if (d < 5 || d > 16) continue; const o = { x, z }; if (watched(o)) continue; m.x = x; m.z = z; m.path = null; fx('giggle', x, z); break; } } if (n) m.yaw += wrapA(Math.atan2(-(n.x - m.x), -(n.z - m.z)) - m.yaw) * Math.min(1, dt * 3); return; }
    m.gr -= dt; m.s = 'awake'; if (m.gr > 0 || m.cd > 0) { m.v = 0; return; } let t = null; b = 26; L.forEach(p => { if (p.v < .35) return; const d = dist(p, m); if (d < b) { b = d; t = p; } }); if (t) { go(m, t.x, t.z, CFG.speed.doll[1] * hard(), dt); touch(m, t); } else m.v = 0;
  }
  function touch(m, only) { if (m.cd > 0) return; for (let i = 0; i < 4; i++) { const p = S.pl[i]; if (!open(p) || p.inv > 0 || only && p !== only) continue; if (dist(p, m) < CFG.catchR && M.los(m.x, m.z, p.x, p.z)) { grab(p, i, m); return; } } }
  function grab(p, i, m) {
    drop(p); p.dn = 1; p.v = 0; m.cd = 5; if (m.k[0] === 'w' || m.k[0] === 's' || m.k === 'doll') { const q = far(m), c = M.near(q[0], q[1] + 1) || [q[0] | 0, q[1] | 0]; m.x = c[0] + .5; m.z = c[1] + .5; m.path = null; m.v = 0; } else back(m);
    S.emit({ k: 'catch', i, m: m.k, x: p.x, z: p.z }); S.sync();
    if (pc() === 1) { S.lives--; if (S.lives >= 0) { after(4, () => { if (S.pl[i] !== p || S.ph !== 'play') return; Object.assign(p, { dn: 0, x: Y.SPAWN[i][0], z: Y.SPAWN[i][1], inv: 5 }); S.emit({ k: 'tp', i, x: p.x, z: p.z }); S.sync(); }); return; } } fallen();
  }
  function fallen() { if (S.ph !== 'play') return; const L = live(); if (L.length && L.every(p => p.dn)) { S.ph = 'lose'; S.sync(); after(3.4, () => { S.M = []; S.mus = 0; S.sync(); S.emit({ k: 'lose', n: S.n }); }); } }
  function votes() { if (S.ph !== 'play' || !cur() || cur().k !== 'vote') return; const L = S.pl.map((p, i) => p && !p.dn ? i : -1).filter(i => i >= 0), v = L.map(i => S.vote[i]).filter(Boolean); if (!v.length || v.length < L.length) return; const a = v.filter(x => x === 'chA').length; S.hr = 6; win(a * 2 >= v.length ? 'chA' : 'chB'); }

  /* ---------- oyunçunun əməli ---------- */
  S.act = (m, i) => {
    const p = S.pl[i], s = cur(); if (!p || !m || S.ph !== 'play' || !s) return; const near = (n, r) => P[n] && Math.hypot(P[n][0] - p.x, P[n][2] - p.z) < (r || 3.4);
    if (m.a === 'unhide') { if (p.hid >= 0) { p.hid = -1; S.sync(); } return; } if (p.dn || p.hid >= 0) return;
    if (m.a === 'use' && s.k === 'use' && S.pts.includes(m.n) && !S.used.includes(m.n) && near(m.n)) { S.used.push(m.n); fx('use', P[m.n][0], P[m.n][2], { n2: m.n }); progress(); }
    else if (m.a === 'take' && p.carry < 0) { const o = S.it[m.j]; if (o && o.s === 'up' && Math.hypot(o.x - p.x, o.z - p.z) < 3) { o.s = 'held'; p.carry = m.j; fx('take', p.x, p.z); S.sync(); if (s.calm) scare('appar'); } }
    else if (m.a === 'put' && p.carry >= 0 && s.k === 'fetch' && near(s.to, 3.8)) { const o = S.it[p.carry], c = S.it.filter(x => x.s === 'done').length, D = { sarc: [8.97, .41, 42.4 + c * .42], easel: [9.2 + c * .28, .76, 27.38], mbox: [48 + Math.cos(c * 1.05 + 1) * .5, .85, 27.5 + Math.sin(c * 1.05 + 1) * .48], panel: [31.37 + c * .15, 1.18, 29.3], deck: [15.4, .87, 55.72] }[s.to]; p.carry = -1; Object.assign(o, { s: 'done', x: D[0], y: D[1], z: D[2] }); fx('put', p.x, p.z, { n2: s.to }); progress(); }
    else if (m.a === 'drop') { drop(p); S.sync(); }
    else if (m.a === 'hide' && Y.HIDE[m.h] && Math.hypot(Y.HIDE[m.h][0] - p.x, Y.HIDE[m.h][1] - p.z) < 2.4) { if (S.pl.some(q => q && q.hid === m.h)) { S.emit({ k: 'note', i, t: 'Bu şkafda artıq dostunuz var.' }); return; } if (S.M.some(q => (q.s === 'hunt' || q.v > 2.500) && dist(q, p) < 3.4 && M.los(q.x, q.z, p.x, p.z))) { S.emit({ k: 'note', i, t: 'Çox yaxındır, sizi görür!' }); return; } p.hid = m.h; fx('closet', p.x, p.z); S.sync(); }
    else if (m.a === 'rev') { const q = S.pl[m.i]; if (q && q.dn && dist(p, q) < 2.6) { q.dn = 0; q.inv = 4; S.emit({ k: 'up', i: m.i, by: i }); S.sync(); } }
    else if (m.a === 'vote' && s.k === 'vote' && s.pts.includes(m.n) && near(m.n)) { S.vote[i] = m.n; fx('use', P[m.n][0], P[m.n][2], { n2: m.n }); S.sync(); votes(); }
  };

  /* ---------- qorxu rejissoru: boş qalan anları doldurur ---------- */
  const POOL = [[], ['knock', 'steps', 'creak', 'flick', 'snap', 'appar', 'drag', 'breath'], ['creak', 'steps', 'flick', 'appar', 'slam', 'whisper', 'phone', 'breath'], ['whisper', 'sob', 'creak', 'appar', 'flick', 'slam', 'steps', 'phone'], ['giggle', 'steps', 'appar', 'flick', 'creak', 'giggle', 'slam', 'phone'], ['breath', 'knock', 'drag', 'flick', 'whisper', 'appar', 'slam', 'steps']];
  function scare(n) {
    const L = live().filter(p => !p.dn), p = L.length ? pick(L) : null; if (!p) return; if (n === 'appar') { if (M.safe(p.x, p.z)) return; for (let k = 0; k < 40; k++) { const a = p.yaw + (rnd() - .5) * 1.1, r = 6.5 + rnd() * 7, x = p.x - Math.sin(a) * r, z = p.z - Math.cos(a) * r; if (M.walk(Math.floor(x), Math.floor(z)) && M.los(p.x, p.z, x, z) && !S.M.some(m => Math.hypot(m.x - x, m.z - z) < 4)) { S.emit({ k: 'scare', n, x, z, m: N().ghost }); return; } } n = 'whisper'; }
    const a = p.yaw + Math.PI + (rnd() - .5) * 2.2, r = 3 + rnd() * 6; S.emit({ k: 'scare', n, x: p.x - Math.sin(a) * r, z: p.z - Math.cos(a) * r });
  }
  const TR = [{}, { egy: ['knockbox', 0], cent: ['snap', 0], north: ['slam', 1], port: ['whisper', 1] }, { wax: ['creak', 0], toy: ['steps', 1], egy: ['drag', 1], north: ['flick', 1] }, { port: ['whisper', 0], cent: ['sob', 1], egy: ['slam', 1], wax: ['creak', 1] }, { toy: ['giggle', 0], cent: ['giggle', 1], port: ['slam', 1], egy: ['steps', 1] }, { north: ['knock', 0], ramp: ['breath', 1], base: ['flick', 1], vault: ['breath', 2] }];

  let sT = 0;
  S.step = dt => {
    if (!S.on) return; for (let i = later.length - 1; i >= 0; i--) { later[i].t -= dt; if (later[i].t <= 0) { const f = later[i].f; later.splice(i, 1); f(); } }
    if (S.ph !== 'play') { S.M.forEach(m => { m.v = 0; }); return; } S.pl.forEach(p => { if (p && p.inv > 0) p.inv -= dt; });
    for (const m of S.M.slice()) { if (S.ph !== 'play') break; if (m.cd > 0) m.cd -= dt; if (m.k === 'doll') doll(m, dt); else if (m.k[0] === 'w' || m.k[0] === 's') { const v = m.v; statue(m, dt); if (!m.v) m.mv = 0; if (v && !m.v && m.seen === 0) fx('freeze', m.x, m.z); } else hunter(m, dt); }
    S.scT -= dt; if (S.scT <= 0) { S.scT = range(CFG.scareGap); scare(pick(POOL[S.n])); } if (S.faceT > 0) { S.faceT -= dt; if (S.faceT <= 0) { const L = S.pl.map((p, i) => open(p) ? i : -1).filter(i => i >= 0 && !S.M.some(m => m.v > 2 && dist(m, S.pl[i]) < 7)); if (L.length) S.emit({ k: 'scare', n: 'face', i: pick(L), m: N().ghost }); else S.faceT = 3; } }
    sT -= dt; if (sT <= 0) { sT = .3; S.pl.forEach(p => { if (!p) return; const id = M.id(p.x, p.z), t = TR[S.n][id]; if (t && !S.trg[id] && S.st >= t[1]) { S.trg[id] = 1; const R = Y.ROOMS[id].r; S.emit({ k: 'scare', n: t[0], x: (R[0] + R[2] + 1) / 2, z: (R[1] + R[3] + 1) / 2 }); } }); }
  };

  /* ---------- şəbəkə üçün vəziyyət ---------- */
  S.core = () => ({ n: S.n, st: S.st, ph: S.ph, used: S.used, pts: S.pts, need: S.need, it: S.it, dark: S.dark, mus: S.mus, lives: S.lives, end: S.end, vote: S.vote, hr: S.hr, shut: { bd: S.shut.bd, vd: S.shut.vd }, on: S.on, M: S.M.map(m => ({ k: m.k, x: m.x, z: m.z, yaw: m.yaw })), pl: S.pl.map(p => p ? { nm: p.nm, dn: p.dn, hid: p.hid, carry: p.carry, x: p.x, z: p.z } : 0) });
  S.apply = (c, me) => { const old = S.M, op = S.pl; Object.assign(S.shut, c.shut); ['n', 'st', 'ph', 'used', 'pts', 'need', 'it', 'dark', 'mus', 'lives', 'end', 'vote', 'hr', 'on'].forEach(k => { S[k] = c[k]; }); S.M = c.M.map(m => { const o = old.find(x => x.k === m.k); return o ? o : Object.assign(mk(m.k, m.x, m.z), { yaw: m.yaw }); }); S.pl = c.pl.map((p, i) => p ? Object.assign(op[i] || S.spawn(i, p.nm), { nm: p.nm, dn: p.dn, hid: p.hid, carry: p.carry }) : null); };
  const R2 = v => Math.round(v * 100), R3 = v => Math.round(v * 1000);
  S.snap = () => ({ m: S.M.map(m => [R2(m.x), R2(m.z), R3(m.yaw), R2(m.v), m.s === 'hunt' || m.s === 'awake' ? 1 : 0, m.ps]), l: S.pl.map(p => p ? [R2(p.x), R2(p.z), R3(p.yaw), R3(p.pit), R2(p.v), (p.lt ? 1 : 0) | (p.cr ? 2 : 0) | (p.run ? 4 : 0)] : 0), k: S.M.map(m => m.k[0] + m.k.slice(-1)).join(''), u: S.mus });
  S.unsnap = (s, me) => { if (s.k === S.M.map(m => m.k[0] + m.k.slice(-1)).join('')) s.m.forEach((a, i) => { const m = S.M[i]; m.tx = a[0] / 100; m.tz = a[1] / 100; m.ty = a[2] / 1000; m.v = a[3] / 100; m.s = a[4] ? 'hunt' : 'roam'; m.ps = a[5]; }); S.mus = s.u; s.l.forEach((a, i) => { const p = S.pl[i]; if (!a || !p || i === me) return; S.state(p, a.map((v, j) => j === 2 || j === 3 ? v / 1000 : j === 5 ? v : v / 100)); }); };
  S.state = (p, a) => { p.x = a[0]; p.z = a[1]; p.yaw = a[2]; p.pit = a[3]; p.v = a[4]; p.lt = a[5] & 1; p.cr = a[5] >> 1 & 1; p.run = a[5] >> 2 & 1; if (a[6]) p.hf = clamp(a[6], .2, 1.3); };
})();
