/* MUZEYDƏ GECƏ — gecənin qaydaları və Dinləyənin davranışı. Yalnız otaq sahibində (və tək oyunda) işləyir;
   qonaqlar hazır vəziyyəti (core) və yerləri (snap) alır. Səhnəyə və səsə toxunmur, yalnız xəbər göndərir. */
(function () {
  'use strict';
  const Y = window.MZ, { clamp, wrapA, CFG, P } = Y, M = Y.Map, rnd = Math.random, pick = a => a[rnd() * a.length | 0], dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const SS = ['roam', 'alert', 'hunt', 'search', 'back', 'check'];
  const S = Y.Sim = { on: false, n: 0, st: -1, ph: 'menu', used: [], need: 0, it: [], M: [], pl: [null, null, null, null], lives: 0, open: 0, al: 0, hr: 0, t: 0, left: [], cool: {}, emit() { }, sync() { } };
  const N = () => Y.NIGHTS[S.n], live = () => S.pl.filter(Boolean), pc = S.count = () => live().length || 1, by = a => a[clamp(pc(), 1, 4) - 1]; S.cur = () => N() && N().st[S.st]; const cur = S.cur;
  const hard = () => [.9, .96, 1, 1.05][clamp(pc(), 1, 4) - 1] * N().sp, range = r => r[0] + rnd() * (r[1] - r[0]);
  let later = [], code = '', cdT = {}; const after = (t, f) => later.push({ t, f }), say = L => { if (L && L.length) S.emit({ k: 'say', L }); }, fx = (n, x, z, o) => S.emit(Object.assign({ k: 'fx', n, x: +x.toFixed(2), z: +z.toFixed(2) }, o || {}));

  /* ---------- oyunçular ---------- */
  S.spawn = (i, nm) => ({ nm, x: Y.SPAWN[i][0], z: Y.SPAWN[i][1], yaw: -Math.PI / 2, pit: 0, v: 0, lt: 1, cr: 0, run: 0, hf: .8, vl: 0, dn: 0, hid: -1, carry: -1, inv: 0, hn: -9 });
  S.join = (i, nm) => { S.pl[i] = S.spawn(i, nm); S.sync(); };
  S.leave = i => { const p = S.pl[i]; if (!p) return; drop(p); S.pl[i] = null; S.sync(); if (S.on) fallen(); };
  function drop(p) { if (p.carry < 0) return; const o = S.it[p.carry]; p.carry = -1; if (!o) return; const c = M.near(p.x, p.z) || [Math.floor(p.x), Math.floor(p.z)]; Object.assign(o, { s: 'up', x: +(c[0] + .5).toFixed(2), z: +(c[1] + .5).toFixed(2), y: .02 }); }
  const open = p => p && !p.dn && p.hid < 0 && !M.safe(p.x, p.z);

  /* oyunçunun səsi neçə metrdən eşidilir: addım və mikrofon */
  S.voiceR = l => l > CFG.voiceMin ? Math.min(CFG.voiceMax, CFG.voiceBase + (l - CFG.voiceMin) * CFG.voiceMul) : 0;
  S.stepR = p => p.dn || p.hid >= 0 || p.v < .3 ? 0 : (p.v > 3.4 ? CFG.noiseRun : p.cr ? CFG.noiseCrouch : CFG.noiseWalk * clamp(p.v / CFG.walk, .4, 1)) * CFG.surf[Y.floor(p.x, p.z)];

  /* ---------- gecə ---------- */
  S.start = n => {
    Object.assign(S, { on: true, n, st: -1, ph: 'play', used: [], it: [], M: [], hr: 0, t: 0, open: 0, al: 0, left: [], cool: {}, lives: CFG.soloLives, scT: 14 + rnd() * 8, faceT: 55 + rnd() * 50, trg: {} }); later = []; cdT = {}; code = Array.from({ length: 4 }, () => rnd() * 10 | 0).join('');
    S.pl.forEach((p, i) => { if (p) S.pl[i] = Object.assign(p, S.spawn(i, p.nm)); }); S.M.push(Object.assign(mk('listen', Y.LAIR[0], Y.LAIR[1]), { cd: 9 })); stage(0); S.emit({ k: 'night', n }); after(1.6, () => say(Y.SAY.start));
  };
  /* əşyalar ayrı-ayrı zallara düşür */
  function spread(n, to) { const L = Y.SPOTS.map((q, i) => i); for (let k = L.length - 1; k > 0; k--) { const j = rnd() * (k + 1) | 0;[L[k], L[j]] = [L[j], L[k]]; } const out = [], cnt = {}, bad = i => Math.hypot(Y.SPOTS[i][0] - to[0], Y.SPOTS[i][1] - to[2]) < 9; for (let lim = 1; out.length < n && lim < 5; lim++) for (const i of L) { const id = Y.SPOTS[i].id; if (out.length >= n) break; if (out.includes(i) || bad(i) || (cnt[id] | 0) >= lim) continue; cnt[id] = (cnt[id] | 0) + 1; out.push(i); } return out.map(i => Y.SPOTS[i]); }
  function stage(i) {
    S.st = i; S.used = []; const s = cur(); S.need = by(s.cnt); S.it = [];
    if (s.k === 'fetch') spread(S.need, P[s.to]).forEach(q => S.it.push({ t: s.it, s: 'up', x: q[0], y: .83, z: q[1] }));
    if (s.k === 'code') { spread(4, P.pad).forEach((q, j) => S.it.push({ t: 'note', s: 'up', x: q[0], y: .83, z: q[1], i: j })); const c = N().sheets; Y.SHEETP.slice(0, c).forEach((q, j) => S.M.push(Object.assign(mk('sheet' + j, q[0], q[1]), { yaw: q[2], cd: 5, seen: 0 }))); }
    if (s.k === 'exit') S.al = CFG.exitT;
    S.sync();
  }
  function finish() { S.hr = cur().hr; S.pl.forEach(p => { if (p) p.carry = -1; }); const i = S.st + 1; stage(i); S.emit({ k: 'stage', i }); say(i === 1 ? Y.SAY.power : Y.SAY.alarm); if (i === 2) { noise(P.exit[0], P.exit[2], 90, -1, 'lure'); } }
  function win() { S.ph = 'win'; S.left = S.pl.filter(p => p && p.dn).map(p => p.nm); S.M = []; S.sync(); S.emit({ k: 'win', n: S.n, t: Math.round(S.t), left: S.left }); }

  const mk = (k, x, z) => ({ k, x, z, yaw: 0, v: 0, s: 'roam', t: 0, h: 0, ps: 0, cd: 2.5, pt: 0, path: null, seen: 9, lure: 0, p: -1 });

  /* ---------- hərəkət ---------- */
  function go(m, x, z, sp, dt) {
    const d = Math.hypot(x - m.x, z - m.z); if (d < .25) { m.v = 0; return d; } let tx = x, tz = z; m.pt -= dt;
    if (!M.clear(m.x, m.z, x, z)) { if (m.pt <= 0 || !m.path) { m.pt = .4; m.path = M.path(m.x, m.z, x, z); } const p = m.path; if (!p || !p.length) { m.v = 0; return p ? d : 99; } while (p.length > 1 && (Math.hypot(p[0][0] - m.x, p[0][1] - m.z) < .3 || M.clear(m.x, m.z, p[1][0], p[1][1]))) p.shift(); tx = p[0][0]; tz = p[0][1]; } else m.path = null;
    const e = Math.hypot(tx - m.x, tz - m.z) || 1, s = Math.min(sp * dt, e); m.x += (tx - m.x) / e * s; m.z += (tz - m.z) / e * s; m.v = sp; m.yaw += wrapA(Math.atan2(-(tx - m.x), -(tz - m.z)) - m.yaw) * Math.min(1, dt * 8); return d;
  }
  const spotNear = (x, z, r) => { for (let k = 0; k < 12; k++) { const a = rnd() * 6.28, q = r * (.4 + rnd() * .6), c = M.near(x + Math.cos(a) * q, z + Math.sin(a) * q); if (c && M.path(x, z, c[0] + .5, c[1] + .5)) return [c[0] + .5, c[1] + .5]; } const c = M.near(x, z); return c ? [c[0] + .5, c[1] + .5] : [x, z]; };
  function wander(m, sp, dt) { if (!m.to || go(m, m.to[0], m.to[1], sp, dt) < .8 || (m.wt -= dt) < 0) { m.wt = 20; const L = live().filter(p => !p.dn), p = L.length ? pick(L) : null, C = Y.SPOTS, A = p && rnd() < .5 + Math.min(.3, S.t / 1200) ? C.filter(q => Math.hypot(q[0] - p.x, q[1] - p.z) < 17) : C, q = pick(A.length ? A : C); m.to = spotNear(q[0], q[1], 1.6); } }
  const far = m => { const L = live(); let b = Y.SPOTS[0], bd = -1; Y.SPOTS.forEach(q => { const d = Math.min(...L.map(p => Math.hypot(p.x - q[0], p.z - q[1]))); if (d > bd) { bd = d; b = q; } }); return spotNear(b[0], b[1], 1.6); };
  const back = m => { m.s = 'back'; m.t = 0; m.p = -1; m.lure = 0; m.path = null; m.to = far(m); };
  const watched = m => S.pl.some(p => { if (!p || p.dn || p.hid >= 0) return false; const dx = m.x - p.x, dz = m.z - p.z, d = Math.hypot(dx, dz); if (d > 26) return false; if (d > .6 && Math.abs(wrapA(Math.atan2(-dx, -dz) - p.yaw)) > p.hf + .3 / Math.max(.6, d)) return false; const nx = -dz / (d || 1) * .35, nz = dx / (d || 1) * .35; return M.los(p.x, p.z, m.x, m.z) || M.los(p.x, p.z, m.x + nx, m.z + nz) || M.los(p.x, p.z, m.x - nx, m.z - nz); });

  /* ---------- Dinləyən ----------
     Kordur. Hər səs mənbəyi məsafəyə görə zəifləyir; yaxın və ya güclü səs ov başladır, uzaq səs yoxlamağa çağırır. */
  const earK = () => N().hear * (1 + S.st * .08 + Math.min(.3, S.t / 60 * CFG.hearGrow));
  function noise(x, z, r, pi, kind) {
    S.M.forEach(m => {
      if (m.k !== 'listen' || m.cd > 0 && kind !== 'lure' || m.s === 'back' && kind !== 'lure') return; const d = Math.hypot(m.x - x, m.z - z), e = r * (kind === 'lure' ? 1 : earK()) * (M.los(m.x, m.z, x, z) ? 1 : CFG.wallCut); if (d > e) return; const q = 1 - d / e;
      if (kind === 'lure') { const c = spotNear(x, z, 1.2); Object.assign(m, { s: 'alert', lx: c[0], lz: c[1], lure: CFG.lureT, p: -1, t: 0, cd: 0 }); fx('growl', m.x, m.z); return; }
      if (m.lure > 0 && q < .5) return;
      if (q > .42 || m.s === 'hunt') { if (m.s !== 'hunt') { m.h = 0; m.wu = CFG.windUp; fx('screech', m.x, m.z, { spot: 1 }); } Object.assign(m, { s: 'hunt', lx: x, lz: z, p: pi, t: 0, lure: 0 }); }
      else if (m.s !== 'alert' || m.t > 1) { if (m.s !== 'alert') fx('growl', m.x, m.z); const c = spotNear(x, z, Math.max(.5, (1 - q) * 3.5)); Object.assign(m, { s: 'alert', lx: c[0], lz: c[1], t: 0, p: pi }); }
    });
  }
  S.noise = noise;
  let hT = 0; function hearing(dt) { hT -= dt; if (hT > 0) return; hT = .2; S.pl.forEach((p, i) => { if (!p || p.inv > 0 || M.safe(p.x, p.z)) return; const v = S.voiceR(p.vl), r = Math.max(v, S.stepR(p)); if (r <= 0) return; if (p.hid >= 0) p.hn = S.t; noise(p.x, p.z, r, i); }); }
  function listener(m, dt) {
    const V = CFG.speed; m.t += dt;
    if (m.s === 'hunt' && m.wu > 0) { m.wu -= dt; m.v = 0; m.yaw += wrapA(Math.atan2(-(m.lx - m.x), -(m.lz - m.z)) - m.yaw) * Math.min(1, dt * 7); return; }
    if (m.s === 'hunt') { m.h += dt; const d = go(m, m.lx, m.lz, V.hunt * hard(), dt); if (m.h > CFG.chaseMax) back(m); else if (d < .7 || d === 99 || m.t > 9) search(m); }
    else if (m.s === 'alert') { const d = Math.hypot(m.lx - m.x, m.lz - m.z); if (d < .9) { m.v = 0; m.yaw += Math.sin(m.t * 1.3) * dt * 1.2; if (m.lure > 0) m.lure -= dt; else search(m); } else { const q = go(m, m.lx, m.lz, V.alert * hard() * (m.lure > 0 ? 1.35 : 1), dt); if (q === 99 || m.t > 24) search(m); } }
    else if (m.s === 'search') { if (m.t > CFG.searchT) { m.s = 'roam'; m.to = null; } else if (!m.to || go(m, m.to[0], m.to[1], V.roam * 1.1, dt) < .5) { m.v = 0; m.wt -= dt; if (m.wt < 0) { m.wt = 1 + rnd() * 1.2; m.to = spotNear(m.lx, m.lz, 3.5); } } }
    else if (m.s === 'check') { const h = Y.HIDE[m.hi], c = m.to; if (Math.hypot(c[0] - m.x, c[1] - m.z) > .5 && m.t < 8) { go(m, c[0], c[1], V.alert, dt); m.ck = 0; } else { m.v = 0; m.ck += dt; m.yaw += wrapA(Math.atan2(-(h[0] - m.x), -(h[1] - m.z)) - m.yaw) * Math.min(1, dt * 4); const i = S.pl.findIndex(p => p && p.hid === m.hi), p = S.pl[i]; if (p && m.ck > .6 && S.t - p.hn < .3) { grab(p, i, m); return; } if (m.ck > 3.6) back(m); } }
    else if (m.s === 'back') { if (go(m, m.to[0], m.to[1], V.back, dt) < 1.2 || m.t > CFG.backOff) { m.s = 'roam'; m.to = null; m.cd = 1.5; } }
    else wander(m, V.roam * (1 + S.st * .12), dt);
    touch(m);
  }
  function search(m) {
    m.s = 'search'; m.t = 0; m.wt = .8; m.to = null; m.lure = 0; fx('sniff', m.x, m.z); let hi = -1, b = 5.5; S.pl.forEach(p => { if (p && p.hid >= 0 && !p.dn) { const d = dist(p, m); if (d < b) { b = d; hi = p.hid; } } });
    if (hi >= 0 && rnd() < [0, .25, .4, .6][S.n]) { const h = Y.HIDE[hi], c = M.near(h[0] - Math.sin(h[2]) * 1.2, h[1] - Math.cos(h[2]) * 1.2); if (c) { m.s = 'check'; m.hi = hi; m.ck = 0; m.to = [c[0] + .5, c[1] + .5]; } }
  }
  /* örtülü heykəl: yalnız heç kim baxmayanda yeriyir */
  function statue(m, dt) {
    const w = watched(m); m.seen = w ? 0 : m.seen + dt; if (w || m.seen < .3 || m.cd > 0) { m.v = 0; return; } let t = null, b = 14; S.pl.forEach(p => { if (!p || p.dn || M.safe(p.x, p.z) || p.inv > 0) return; const d = dist(p, m); if (d < b) { b = d; t = p; } }); if (!t || t.hid >= 0 && b < 2.6) { m.v = 0; return; }
    if (b < 3.2 && !(m.wr > S.t)) { m.wr = S.t + 9; fx('breath', m.x, m.z); m.cd = 1.1; return; } go(m, t.x, t.z, CFG.sheet * N().sp, dt); touch(m);
  }
  function touch(m) {
    if (m.cd > 0 || m.s === 'back') return; const L = m.k === 'listen'; for (let i = 0; i < 4; i++) {
      const p = S.pl[i]; if (!p || p.dn || p.inv > 0 || M.safe(p.x, p.z)) continue; const d = dist(p, m); if (p.hid >= 0) { if (L && m.s === 'hunt' && m.p === i && S.t - p.hn < 1.5 && d < 1.8) { grab(p, i, m); return; } continue; }
      if (d < CFG.catchR && (!L || m.s === 'hunt' || p.v > .3 || d < .72) && M.los(m.x, m.z, p.x, p.z)) { grab(p, i, m); return; }
    }
  }
  function grab(p, i, m) {
    drop(p); p.dn = 1; p.v = 0; p.hid = -1; m.cd = 5; if (m.k !== 'listen') { const q = far(m); m.x = q[0]; m.z = q[1]; m.path = null; m.v = 0; } else back(m);
    S.emit({ k: 'catch', i, m: m.k, x: p.x, z: p.z }); S.sync();
    if (pc() === 1) { S.lives--; if (S.lives >= 0) { after(4, () => { if (S.pl[i] !== p || S.ph !== 'play') return; Object.assign(p, { dn: 0, x: Y.SPAWN[i][0], z: Y.SPAWN[i][1], inv: 5 }); S.emit({ k: 'tp', i, x: p.x, z: p.z }); S.sync(); }); return; } } fallen();
  }
  function fallen() { if (S.ph !== 'play') return; const L = live(); if (L.length && L.every(p => p.dn)) { S.ph = 'lose'; S.sync(); after(3.4, () => { S.M = []; S.sync(); S.emit({ k: 'lose', n: S.n }); }); } }

  /* ---------- oyunçunun əməli ---------- */
  S.act = (m, i) => {
    const p = S.pl[i], s = cur(); if (!p || !m || S.ph !== 'play' || !s) return; const near = (n, r) => P[n] && Math.hypot(P[n][0] - p.x, P[n][2] - p.z) < (r || 3.4), loud = r => { if (!M.safe(p.x, p.z)) noise(p.x, p.z, r, i); };
    if (m.a === 'unhide') { if (p.hid >= 0) { p.hid = -1; fx('closet', p.x, p.z); loud(3); S.sync(); } return; } if (p.dn || p.hid >= 0) return;
    if (m.a === 'take' && s.k === 'fetch' && p.carry < 0) { const o = S.it[m.j]; if (o && o.s === 'up' && Math.hypot(o.x - p.x, o.z - p.z) < 3) { o.s = 'held'; p.carry = m.j; fx('clunk', p.x, p.z); loud(CFG.noiseUse * .6); S.sync(); } }
    else if (m.a === 'read' && s.k === 'code') { const o = S.it[m.j]; if (o && Math.hypot(o.x - p.x, o.z - p.z) < 3) { fx('paper', p.x, p.z); if (!S.used.includes(m.j)) S.used.push(m.j); S.emit({ k: 'digit', i, j: m.j, d: +code[m.j] }); S.sync(); } }
    else if (m.a === 'code' && s.k === 'code' && near('pad', 4)) { if (String(m.v) === code) { fx('ok', P.pad[0], P.pad[2]); finish(); } else { fx('buzz', P.pad[0], P.pad[2], { bad: 1 }); S.emit({ k: 'note', i, t: 'Kod səhvdir. O bunu eşitdi!' }); noise(P.pad[0], P.pad[2], CFG.noiseBad, i); } }
    else if (m.a === 'put' && p.carry >= 0 && s.k === 'fetch' && near(s.to, 3.8)) { const o = S.it[p.carry], c = S.it.filter(x => x.s === 'done').length; p.carry = -1; Object.assign(o, { s: 'done', x: +(P.panel[0] - .23 + c * .092).toFixed(3), y: 1.18, z: +(P.panel[2] + .18).toFixed(2) }); fx('clunk', P.panel[0], P.panel[2]); loud(CFG.noiseUse); S.sync(); if (c + 1 >= S.need) finish(); }
    else if (m.a === 'lure' && Y.LURE[m.n] && !S.cool[m.n] && near(m.n)) { S.cool[m.n] = 1; cdT[m.n] = CFG.lureCd; S.emit({ k: 'lure', n: m.n }); S.sync(); after(m.n === 'pipe' ? 0 : 1.2, () => noise(P[m.n][0], P[m.n][2], CFG.lureR, -1, 'lure')); }
    else if (m.a === 'drop') { drop(p); S.sync(); }
    else if (m.a === 'hide' && Y.HIDE[m.h] && Math.hypot(Y.HIDE[m.h][0] - p.x, Y.HIDE[m.h][1] - p.z) < 2.4) { if (S.pl.some(q => q && q.hid === m.h)) { S.emit({ k: 'note', i, t: 'Bu şkafda artıq dostunuz var.' }); return; } if (S.M.some(q => q.s === 'hunt' && dist(q, p) < 2.6 && M.los(q.x, q.z, p.x, p.z))) { S.emit({ k: 'note', i, t: 'Çox yaxındır, gizlənmək olmaz!' }); return; } p.hid = m.h; p.hn = -9; fx('closet', p.x, p.z); loud(4); S.sync(); }
    else if (m.a === 'rev') { const q = S.pl[m.i]; if (q && q.dn && dist(p, q) < 2.6) { q.dn = 0; q.inv = 4; S.emit({ k: 'up', i: m.i, by: i }); S.sync(); } }
  };

  /* ---------- qorxu rejissoru: boş qalan anları doldurur ---------- */
  const POOL = [['knock', 'steps', 'creak', 'flick', 'appar', 'drag', 'breath', 'whisper', 'drip'], ['whisper', 'sob', 'appar', 'flick', 'slam', 'steps', 'giggle', 'clown', 'breath', 'creak'], ['flick', 'steps', 'whisper', 'breath']], GH = ['lady', 'mummy', 'doll', 'kamil', 'wax0', 'lady'];
  function scare(n) {
    const L = live().filter(p => !p.dn), p = L.length ? pick(L) : null; if (!p) return; if (n === 'appar') { if (M.safe(p.x, p.z)) return; for (let k = 0; k < 40; k++) { const a = p.yaw + (rnd() - .5) * 1.1, r = 6.5 + rnd() * 7, x = p.x - Math.sin(a) * r, z = p.z - Math.cos(a) * r; if (M.walk(Math.floor(x), Math.floor(z)) && M.los(p.x, p.z, x, z) && !S.M.some(m => Math.hypot(m.x - x, m.z - z) < 4)) { S.emit({ k: 'scare', n, x, z, m: pick(GH) }); return; } } n = 'whisper'; }
    if (n === 'clown') { const j = Y.tf('toy', 43.5, 31.5); if (Math.hypot(p.x - j[0], p.z - j[1]) < 12) { S.emit({ k: 'scare', n, x: j[0], z: j[1] }); return; } n = 'giggle'; }
    const a = p.yaw + Math.PI + (rnd() - .5) * 2.2, r = 3 + rnd() * 6; S.emit({ k: 'scare', n, x: p.x - Math.sin(a) * r, z: p.z - Math.cos(a) * r });
  }
  const TR = { egy: 'knockbox', cent: 'snap', toy: 'giggle', wax: 'creak', port: 'whisper', north: 'slam', base: 'breath', serv: 'steps' };

  let sT = 0;
  S.step = dt => {
    if (!S.on) return; for (let i = later.length - 1; i >= 0; i--) { later[i].t -= dt; if (later[i].t <= 0) { const f = later[i].f; later.splice(i, 1); f(); } }
    if (S.ph !== 'play') { S.M.forEach(m => { m.v = 0; }); return; } S.t += dt; S.pl.forEach(p => { if (p && p.inv > 0) p.inv -= dt; }); for (const k in cdT) if ((cdT[k] -= dt) <= 0) { delete cdT[k]; delete S.cool[k]; S.sync(); }
    hearing(dt); for (const m of S.M.slice()) { if (S.ph !== 'play') break; if (m.cd > 0) m.cd -= dt; if (m.k === 'listen') listener(m, dt); else { const v = m.v; statue(m, dt); if (v && !m.v && m.seen === 0) fx('creak', m.x, m.z); } }
    if (S.st === 2 && S.ph === 'play') { if (S.al > 0) { S.al -= dt; if (S.al <= 0) { S.al = 0; S.open = 1; S.sync(); S.emit({ k: 'open' }); say(Y.SAY.open); } } else { const L = live().filter(p => !p.dn); if (L.length && L.every(p => p.hid < 0 && Math.hypot(p.x - P.exit[0], p.z - P.exit[2]) < 3)) { win(); return; } } }
    const hot = S.M.some(m => m.s === 'hunt'); if (!hot) { S.scT -= dt; if (S.scT <= 0) { S.scT = range(CFG.scareGap); scare(pick(POOL[S.st])); } S.faceT -= dt; if (S.faceT <= 0) { const L = S.pl.map((p, i) => open(p) ? i : -1).filter(i => i >= 0 && !S.M.some(m => dist(m, S.pl[i]) < 7)); if (L.length) { S.emit({ k: 'scare', n: 'face', i: pick(L), m: pick(GH) }); S.faceT = 110 + rnd() * 90; } else S.faceT = 5; } }
    sT -= dt; if (sT <= 0) { sT = .3; S.pl.forEach(p => { if (!p) return; const id = M.id(p.x, p.z); if (TR[id] && !S.trg[id]) { S.trg[id] = 1; const R = Y.ROOMS[id].r; S.emit({ k: 'scare', n: TR[id], x: (R[0] + R[2] + 1) / 2, z: (R[1] + R[3] + 1) / 2 }); } }); }
  };
  S.code = () => code;

  /* ---------- şəbəkə üçün vəziyyət ---------- */
  const KEYS = ['n', 'st', 'ph', 'used', 'need', 'it', 'lives', 'open', 'al', 'hr', 'left', 'cool', 'on'];
  S.core = () => { const o = {}; KEYS.forEach(k => { o[k] = S[k]; }); o.M = S.M.map(m => ({ k: m.k, x: m.x, z: m.z, yaw: m.yaw })); o.pl = S.pl.map(p => p ? { nm: p.nm, dn: p.dn, hid: p.hid, carry: p.carry, x: p.x, z: p.z } : 0); return o; };
  S.apply = c => { const old = S.M, op = S.pl; KEYS.forEach(k => { S[k] = c[k]; }); S.M = c.M.map(m => old.find(x => x.k === m.k) || Object.assign(mk(m.k, m.x, m.z), { yaw: m.yaw })); S.pl = c.pl.map((p, i) => p ? Object.assign(op[i] || Object.assign(S.spawn(i, p.nm), { x: p.x, z: p.z }), { nm: p.nm, dn: p.dn, hid: p.hid, carry: p.carry }) : null); };
  const R2 = v => Math.round(v * 100), R3 = v => Math.round(v * 1000), sig = () => S.M.map(m => m.k[0] + m.k.slice(-1)).join('');
  S.snap = () => ({ m: S.M.map(m => [R2(m.x), R2(m.z), R3(m.yaw), R2(m.v), SS.indexOf(m.s)]), l: S.pl.map(p => p ? [R2(p.x), R2(p.z), R3(p.yaw), R3(p.pit), R2(p.v), (p.lt ? 1 : 0) | (p.cr ? 2 : 0) | (p.run ? 4 : 0)] : 0), k: sig(), a: Math.ceil(S.al), t: Math.round(S.t) });
  S.unsnap = (s, me) => { S.al = s.a; S.t = s.t; if (s.k === sig()) s.m.forEach((a, i) => { const m = S.M[i]; m.tx = a[0] / 100; m.tz = a[1] / 100; m.ty = a[2] / 1000; m.v = a[3] / 100; m.s = SS[a[4]] || 'roam'; }); s.l.forEach((a, i) => { const p = S.pl[i]; if (!a || !p || i === me) return; S.state(p, a.map((v, j) => j === 2 || j === 3 ? v / 1000 : j === 5 ? v : v / 100)); }); };
  S.state = (p, a) => { p.x = a[0]; p.z = a[1]; p.yaw = a[2]; p.pit = a[3]; p.v = a[4]; p.lt = a[5] & 1; p.cr = a[5] >> 1 & 1; p.run = a[5] >> 2 & 1; if (a[6]) p.hf = clamp(a[6], .2, 1.3); if (a.length > 7) p.vl = clamp(a[7], 0, 1); };
})();
