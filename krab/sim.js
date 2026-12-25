/* KRAB KOLONİYASI — koloniyanın və düşmənlərin hesablanması. Tək oyunda bu cihazda, onlaynda otağı quranın cihazında işləyir.
   Qonaqlar yalnız istək göndərir (req) və nəticəni (emit) alır. */
(function () {
  'use strict';
  const K = window.K, W = K.World, N = K.Net, { clamp, rnd, pick } = K, hyp = Math.hypot;
  const DAY = K.DAY = 190, NIGHT = K.NIGHT = 80, LEN = K.LEN = DAY + NIGHT;
  const M = K.Sim = { S: null, E: [], G: [], P: [], fresh, load, dump, step, req, rates, cap, emit: null, full, apply, night: () => M.S.t >= DAY, danger: 1 };
  let shots = [], eid = 1, tick = 0, snapT = 0, colT = 0, bV = 0, sentV = -1, wave = null, spawnT = 0, evT = 60, gone = new Map(), clockT = 0, outMul = [];
  M.gone = gone;
  function fresh(seed) { return { seed: seed || (Math.random() * 2e9 | 0), t: 0, night: 0, stock: { food: 20, stone: 0, coral: 0, bone: 0, obs: 0, crys: 0 }, pop: 3, jobs: { farm: 2, haul: 1, guard: 0 }, nest: { l: 1, hp: K.nestHp(1) }, b: [], out: [], open: [], threat: 0, ev: null, bid: 1 }; }
  /* Yaddaş: qısa mətn kimi (bazada iç-içə massiv saxlamaq olmur) */
  function dump(S) { return { seed: S.seed, t: Math.round(S.t), night: S.night, st: K.R.map(r => Math.floor(S.stock[r])).join(), pop: S.pop, jobs: [S.jobs.farm, S.jobs.haul, S.jobs.guard].join(), nl: S.nest.l, nh: Math.round(S.nest.hp), b: S.b.map(packB).join(';'), out: S.out.join(), open: S.open.join(), th: S.threat }; }
  const packB = b => [K.BK.indexOf(b.t), Math.round(b.x * 10), Math.round(b.z * 10), b.l, Math.round(b.hp), b.a | 0, b.i].join();
  const unB = s => { const v = String(s).split(',').map(Number), t = K.BK[v[0]]; return t && v.every(isFinite) ? { t, x: v[1] / 10, z: v[2] / 10, l: clamp(v[3] | 0, 1, 99), hp: v[4], a: v[5] | 0, i: v[6] | 0, cd: 0 } : null; };
  function load(d) {
    const S = fresh(d.seed | 0), n = v => Math.max(0, +v || 0), st = String(d.st || '').split(','), j = String(d.jobs || '').split(',');
    S.t = n(d.t) % LEN; S.night = n(d.night) | 0; K.R.forEach((r, i) => S.stock[r] = n(st[i])); S.pop = Math.max(1, n(d.pop) | 0); S.jobs = { farm: n(j[0]) | 0, haul: n(j[1]) | 0, guard: n(j[2]) | 0 }; S.nest = { l: Math.max(1, d.nl | 0), hp: n(d.nh) || 100 };
    S.b = String(d.b || '').split(';').filter(Boolean).map(unB).filter(Boolean); S.bid = S.b.reduce((a, b) => Math.max(a, b.i + 1), 1); S.out = String(d.out || '').split(',').filter(Boolean); S.open = String(d.open || '').split(',').filter(Boolean); S.threat = n(d.th); return S;
  }
  M.start = S => { M.S = S; M.E = []; M.G = []; shots = []; gone.clear(); wave = null; bV++; evT = 70; W.setSeed(S.seed); fixJobs(); if (S.t >= DAY) startNight(); };
  const cnt = (t, S) => (S || M.S).b.filter(b => b.t === t), maxL = (t, S) => cnt(t, S).reduce((a, b) => Math.max(a, b.l), 0); M.maxL = maxL; M.cnt = cnt;
  function cap() { return K.cap(M.S.nest.l, cnt('store').map(b => b.l)); }
  M.popCap = () => 4 + M.S.nest.l * 2 + cnt('burrow').reduce((s, b) => s + 3 * b.l, 0);
  /* Saniyəlik gəlir */
  function rates() {
    const S = M.S, o = { food: 0, stone: 0, coral: 0, bone: 0, obs: 0, crys: 0 }, sum = t => cnt(t).reduce((s, b) => s + K.prodMul(b.l), 0), hungry = S.stock.food < 1 ? .5 : 1;
    const slots = 2, f = cnt('farm').length * slots, h = (cnt('quarry').length + cnt('reef').length) * slots, sf = f ? .3 + .7 * Math.min(1, S.jobs.farm / f) : 0, sh = h ? .3 + .7 * Math.min(1, S.jobs.haul / h) : 0;
    o.food = sum('farm') * .5 * sf; o.stone = sum('quarry') * .34 * sh * hungry; o.coral = sum('reef') * .3 * sh * hungry; o.farmSlots = f; o.haulSlots = h;
    S.out.forEach(id => { const q = id.split('_'), l = W.landmark(+q[0], +q[1]); if (!l) return; const k = K.LM[l.t].out, m = .16 * (1 + l.tier * .3) * hungry; for (const r in k) o[r] += k[r] * m; });
    o.eat = S.pop * .028; o.food -= o.eat; return o;
  }
  function fixJobs() { const S = M.S, j = S.jobs; let s = j.farm + j.haul + j.guard; while (s > S.pop) { const k = j.haul ? 'haul' : j.farm ? 'farm' : 'guard'; j[k]--; s--; } while (s < S.pop) { const r = rates(); j[j.farm < r.farmSlots ? 'farm' : j.haul < r.haulSlots ? 'haul' : j.guard < S.pop * .4 ? 'guard' : 'farm']++; s++; } }
  const emit = e => { if (N.host) N.cast({ e: 'v', v: e }); M.emit(e, true); }; const addS = (r, n) => { const S = M.S; S.stock[r] = clamp(S.stock[r] + n, 0, Math.max(S.stock[r], cap())); };
  const can = c => Object.keys(c).every(r => M.S.stock[r] >= c[r]), pay = c => { for (const r in c) M.S.stock[r] -= c[r]; }; M.can = can;
  const alive = () => M.P.filter(p => p && p.on && !p.dead);

  /* ---------- oyunçuların istəkləri ---------- */
  M.canPlace = (t, x, z) => { const S = M.S, r = K.B[t].r, d = hyp(x, z); return d > 3.5 + r && d < K.nestR(S.nest.l) && !S.b.some(b => hyp(b.x - x, b.z - z) < (t === 'wall' && b.t === 'wall' ? 1.75 : r + K.B[b.t].r + .15)); };
  function req(m, from) {
    const S = M.S, num = v => typeof v === 'number' && isFinite(v) ? v : 0; if (!S) return;
    if (m.q === 'full') return N.to(from, full());
    if (m.q === 'dep') { const o = {}; let any = 0; K.R.forEach(r => { const n = clamp(num(m.r && m.r[r]), 0, 1e5); if (n) { addS(r, n); o[r] = n; any += n; } }); if (any) { colT = 9; emit({ k: 'dep', by: from, r: o }); } return; }
    if (m.q === 'hit') { (Array.isArray(m.i) ? m.i : []).slice(0, 20).forEach(id => { const e = M.E.find(x => x.id === id); if (e) hurt(e, clamp(num(m.d), 0, 1e6), from, num(m.x), num(m.z), num(m.s)); }); return; }
    if (m.q === 'take') { const id = String(m.n).slice(0, 24); gone.set(id, 170); emit({ k: 'gone', n: id, by: from }); return; }
    if (m.q === 'build') {
      const d = K.B[m.t]; if (!d) return; const x = Math.round(num(m.x) * 10) / 10, z = Math.round(num(m.z) * 10) / 10, c = K.costB(m.t, 1); if (S.nest.l < d.lv || !M.canPlace(m.t, x, z) || !can(c)) return emit({ k: 'no', to: from });
      pay(c); S.b.push({ t: m.t, x, z, l: 1, hp: K.hpB(m.t, 1), a: num(m.a) & 7, i: S.bid++, cd: 0 }); changed(); return emit({ k: 'built', t: m.t, x, z, by: from });
    }
    if (m.q === 'up') { const b = S.b.find(o => o.i === m.i); if (!b) return; const c = K.costB(b.t, b.l + 1); if (b.l >= S.nest.l + 1 || !can(c)) return emit({ k: 'no', to: from }); pay(c); b.l++; b.hp = K.hpB(b.t, b.l); changed(); return emit({ k: 'upg', t: b.t, x: b.x, z: b.z, l: b.l, by: from }); }
    if (m.q === 'fix') { const b = S.b.find(o => o.i === m.i); if (!b) return; const n = Math.ceil((1 - b.hp / K.hpB(b.t, b.l)) * 10 * b.l); if (n > 0 && can({ stone: n })) { pay({ stone: n }); b.hp = K.hpB(b.t, b.l); changed(); emit({ k: 'fix', x: b.x, z: b.z }); } return; }
    if (m.q === 'fixall') { let n = 0; for (const b of S.b) { const c = Math.ceil((1 - b.hp / K.hpB(b.t, b.l)) * 10 * b.l); if (c > 0 && S.stock.stone >= c) { S.stock.stone -= c; b.hp = K.hpB(b.t, b.l); n++; } } const q = Math.ceil((1 - S.nest.hp / K.nestHp(S.nest.l)) * 25 * S.nest.l); if (q > 0 && S.stock.stone >= q) { S.stock.stone -= q; S.nest.hp = K.nestHp(S.nest.l); n++; } if (n) { changed(); emit({ k: 'fix', x: 0, z: 0 }); } return; }
    if (m.q === 'del') { const i = S.b.findIndex(o => o.i === m.i); if (i < 0) return; const b = S.b[i], c = K.costB(b.t, b.l); for (const r in c) addS(r, Math.floor(c[r] * .5)); S.b.splice(i, 1); changed(); return emit({ k: 'del', x: b.x, z: b.z }); }
    if (m.q === 'nest') { const c = K.costNest(S.nest.l); if (!can(c)) return emit({ k: 'no', to: from }); pay(c); S.nest.l++; S.nest.hp = K.nestHp(S.nest.l); changed(); return emit({ k: 'nest', l: S.nest.l, by: from }); }
    if (m.q === 'job') { const j = S.jobs, a = m.j, d = m.d > 0 ? 1 : -1; if (!(a in j)) return; const o = ['haul', 'farm', 'guard'].filter(k => k !== a).sort((x, y) => j[y] - j[x])[0]; if (d > 0 ? j[o] > 0 : j[a] > 0) { j[a] += d; j[o] -= d; colT = 9; } return; }
    if (m.q === 'pay') { const c = {}; K.R.forEach(r => { const n = num(m.c && m.c[r]); if (n > 0) c[r] = n; }); if (!can(c)) return emit({ k: 'no', to: from }); pay(c); colT = 9; return emit({ k: 'paid', to: from, tag: String(m.tag) }); }
    if (m.q === 'open') { const q = String(m.l).split('_'), l = W.landmark(q[0] | 0, q[1] | 0); if (!l || S.open.includes(l.id)) return; S.open.push(l.id); if (S.open.length > 400) S.open.shift(); colT = 9; return emit({ k: 'chest', x: l.x, z: l.z, tier: l.tier, by: from }); }
    if (m.q === 'out') { const q = String(m.l).split('_'), l = W.landmark(q[0] | 0, q[1] | 0), c = l && K.costOut(l.tier); if (!l || S.out.includes(l.id) || S.out.length >= S.nest.l || !can(c)) return emit({ k: 'no', to: from }); pay(c); S.out.push(l.id); colT = 9; return emit({ k: 'out', n: K.LM[l.t].n, x: l.x, z: l.z, by: from }); }
    if (m.q === 'ev') { const e = S.ev; if (!e || e.id !== m.id) return; if (e.k === 'chest') { S.ev = null; colT = 9; emit({ k: 'chest', x: e.x, z: e.z, tier: e.tier, by: from, sea: 1 }); } else if (e.k === 'lost' && e.by == null) { e.by = from; colT = 9; emit({ k: 'found', by: from }); } return; }
  }
  K.costOut = t => ({ stone: Math.ceil(40 * Math.pow(1.45, t)), coral: Math.ceil(30 * Math.pow(1.45, t)) });
  const changed = () => { bV++; colT = 9; fixJobs(); K.G.dirty = true; };

  /* ---------- düşmən yaratmaq və vurmaq ---------- */
  function spawn(k, x, z, l, o) { const h = K.eHp(k, l), e = Object.assign({ id: eid++, k, x, z, r: rnd(0, 6.28), l, hp: h, mhp: h, st: 0, cd: rnd(.4, 1.4), w: 0, hx: x, hz: z, vx: 0, vz: 0, slow: 0, age: 0 }, o); M.E.push(e); return e; }
  M.spawn = spawn;
  function hurt(e, d, by, kx, kz, slow) {
    if (e.hp <= 0) return; e.hp -= d; e.mad = by; if (slow) e.slow = Math.max(e.slow, slow); const h = K.E[e.k].boss ? .12 : 1; e.vx += (kx || 0) * h; e.vz += (kz || 0) * h;
    if (e.hp <= 0) { M.E.splice(M.E.indexOf(e), 1); if (K.E[e.k].boss) M.S.threat += .3; emit({ k: 'kill', id: e.id, e: e.k, l: e.l, x: r1(e.x), z: r1(e.z), by: by == null ? -1 : by }); }
  }
  const r1 = v => Math.round(v * 10) / 10;
  function hitPlayer(p, d, e) { emit({ k: 'hurt', to: p.i, d: Math.round(d * 10) / 10, id: e ? e.id : 0, x: r1(e ? e.x : p.x), z: r1(e ? e.z : p.z) }); }
  function hitB(b, d) { b.hp -= d; b.hot = 1; if (b.hp <= 0) { M.S.b.splice(M.S.b.indexOf(b), 1); changed(); emit({ k: 'broke', t: b.t, x: b.x, z: b.z }); } }
  function hitNest(d) {
    const S = M.S; S.nest.hp -= d; if (S.nest.hp > 0) return; S.nest.hp = K.nestHp(S.nest.l) * .5; K.R.forEach(r => S.stock[r] = Math.floor(S.stock[r] * .7)); S.threat = Math.max(0, S.threat - 2); wave = null; M.E = M.E.filter(e => !e.wave); S.t = LEN - 4; S.lostN = 1; colT = 9; emit({ k: 'fall' });
  }

  /* ---------- gecə ---------- */
  function startNight() {
    const S = M.S, np = Math.max(1, alive().length), th = S.threat, dirs = [rnd(0, 6.28)]; if (th > 3) dirs.push(dirs[0] + rnd(1.6, 3)); if (th > 8) dirs.push(dirs[0] - rnd(1.2, 2.6));
    wave = { left: Math.round((4 + th * 1.7) * (1 + .5 * (np - 1))), t: 3, gap: 0, dirs, l: 1 + Math.floor(th * .6) }; wave.left = Math.min(wave.left, 70); wave.gap = (NIGHT - 26) / wave.left; S.lostN = 0; const boss = (S.night + 1) % 5 === 0; wave.boss = boss; emit({ k: 'night', n: S.night + 1, boss, d: dirs.map(r1) });
  }
  function dawn() { const S = M.S; M.E = M.E.filter(e => !e.wave || K.E[e.k].boss); wave = null; if (!S.lostN) { S.night++; S.threat += 1; } emit({ k: 'dawn', n: S.night, ok: !S.lostN, pearl: cnt('shrine').reduce((s, b) => s + 1 + b.l, 0) }); S.lostN = 0; colT = 9; }
  const kinds = th => { const o = [0, 0, 1]; if (th > 2) o.push(1, 2); if (th > 4) o.push(3, 4); if (th > 7) o.push(5, 5, 3); if (th > 11) o.push(6, 6); if (th > 15) o.push(7, 7, 5); return o; };
  function stepWave(dt) {
    if (!wave) return; const S = M.S, R = K.nestR(S.nest.l) + 22; wave.t -= dt;
    if (wave.boss && S.t > DAY + 12) { wave.boss = false; const a = pick(wave.dirs), n = Math.floor((S.night + 1) / 5) - 1, k = 8 + n % 3, e = spawn(k, Math.sin(a) * R, Math.cos(a) * R, Math.max(1, 1 + Math.floor(S.threat * .32)), { wave: 1 }); e.hp = e.mhp = Math.round(e.mhp * (1 + .6 * (Math.max(1, alive().length) - 1)) * (n < 1 ? .55 : 1)); emit({ k: 'boss', e: k }); }
    if (wave.left > 0 && wave.t <= 0 && M.E.length < 46) { wave.t = wave.gap * rnd(.7, 1.3); wave.left--; const a = pick(wave.dirs) + rnd(-.3, .3); spawn(pick(kinds(S.threat)), Math.sin(a) * R, Math.cos(a) * R, wave.l + (Math.random() < .2 ? 1 : 0), { wave: 1 }); }
  }
  /* ---------- açıq dənizdə rast gələnlər ---------- */
  function stepWild(dt) {
    spawnT -= dt; if (spawnT > 0) return; spawnT = 1.4; const S = M.S, ps = alive(), nR = K.nestR(S.nest.l) + 14;
    M.E = M.E.filter(e => e.wave || e.keep || ps.some(p => hyp(p.x - e.x, p.z - e.z) < 62));
    for (const p of ps) {
      const T = W.tier(p.x, p.z), near = M.E.filter(e => !e.wave && hyp(e.x - p.x, e.z - p.z) < 44).length, want = Math.min(11, 3 + T * 1.2 + (M.night() ? 3 : 0)); if (near >= want || M.E.length > 50) continue;
      const a = rnd(0, 6.28), d = rnd(24, 36), x = p.x + Math.sin(a) * d, z = p.z + Math.cos(a) * d; if (hyp(x, z) < nR || ps.some(q => hyp(q.x - x, q.z - z) < 20)) continue;
      const zn = W.zone(x, z), ks = K.E.map((e, i) => i).filter(i => K.E[i].z.includes(zn)); const l = W.level(x, z); spawn(pick(ks), x, z, Math.max(1, l + (Math.random() < .15 ? 1 : 0)));
      if (Math.random() < .3) spawn(pick(ks), x + 2, z + 2, l);
    }
    for (const p of ps) for (const l of W.landmarksNear(p.x, p.z, 40)) { if (S.open.includes(l.id) || M.E.some(e => e.keep === l.id) || M['g' + l.id] > clockT) continue; M['g' + l.id] = clockT + 240; const zn = W.zone(l.x, l.z), ks = K.E.map((e, i) => i).filter(i => K.E[i].z.includes(zn)), n = 3 + Math.min(3, l.tier >> 1), L = W.level(l.x, l.z) + 1; for (let i = 0; i < n; i++) spawn(pick(ks), l.x + Math.sin(i * 2.1) * 5, l.z + Math.cos(i * 2.1) * 5, L, { keep: l.id }); }
  }
  /* ---------- təsadüfi hadisələr ---------- */
  function stepEv(dt) {
    const S = M.S, e = S.ev;
    if (e) {
      e.t -= dt; if (e.k === 'lost' && e.by != null) { const p = M.P[e.by]; if (!p || !p.on || p.dead) e.by = null; else { const d = hyp(p.x - e.x, p.z - e.z); if (d > 1.8) { const s = Math.min(d - 1.6, 9 * dt); e.x += (p.x - e.x) / d * s; e.z += (p.z - e.z) / d * s; } if (hyp(e.x, e.z) < 9) { if (S.pop < M.popCap() + 3) S.pop++; fixJobs(); emit({ k: 'saved', by: e.by }); S.ev = null; colT = 9; return; } } }
      if (e.t <= 0) { S.ev = null; colT = 9; if (e.k === 'trader') emit({ k: 'evend', e: e.k }); } return;
    }
    evT -= dt; if (evT > 0 || !alive().length) return; evT = rnd(55, 100); const p = pick(alive()), a = rnd(0, 6.28), d = rnd(26, 46); let x = p.x + Math.sin(a) * d, z = p.z + Math.cos(a) * d; const o = ['chest', 'lost', 'bloom', 'gold', 'trader'], k = M.night() ? pick(['chest', 'gold']) : pick(o);
    if (k === 'gold') { const g = rnd(12, 18); spawn(11, p.x + Math.sin(a) * g, p.z + Math.cos(a) * g, Math.max(1, W.level(p.x, p.z)), { ttl: 40 }); return emit({ k: 'ev', e: k, x: r1(p.x + Math.sin(a) * g), z: r1(p.z + Math.cos(a) * g) }); }
    if (k === 'trader') { const b = rnd(0, 6.28), r = 6.5; x = Math.sin(b) * r; z = Math.cos(b) * r; for (let i = 0; i < 12 && S.b.some(q => hyp(q.x - x, q.z - z) < 3); i++) { x = Math.sin(b + i * .5) * r; z = Math.cos(b + i * .5) * r; } }
    if (k === 'bloom') { x = p.x + Math.sin(a) * 14; z = p.z + Math.cos(a) * 14; }
    S.ev = { k, id: Math.random() * 1e9 | 0, x: r1(x), z: r1(z), t: k === 'bloom' ? 40 : 110, tier: W.tier(x, z), by: null }; colT = 9; emit({ k: 'ev', e: k, x: S.ev.x, z: S.ev.z, id: S.ev.id });
  }

  /* ---------- düşmənin ağlı ---------- */
  function stepE(e, dt) {
    const d = K.E[e.k], S = M.S, ps = alive(); e.age += dt; e.slow = Math.max(0, e.slow - dt); if (e.ttl && e.age > e.ttl) { M.E.splice(M.E.indexOf(e), 1); return; }
    const spd = d.sp * (1 + Math.min(.35, e.l * .012)) * (e.slow > 0 ? .5 : 1); let tx = e.hx, tz = e.hz, tr = 0, T = null, best = 1e9, go = false;
    for (const p of ps) { const q = hyp(p.x - e.x, p.z - e.z), rg = d.ai === 'f' ? 10 : d.boss ? 16 : e.wave ? 8 : e.mad != null && e.mad === p.i ? 22 : M.night() ? 13 : 10; if (q < rg && q < best && (e.wave || d.ai === 'f' || hyp(p.x, p.z) > K.nestR(S.nest.l) * .8)) { best = q; T = { p }; tx = p.x; tz = p.z; tr = .7; } }
    if (d.ai !== 'f') for (const g of M.G) { const q = hyp(g.x - e.x, g.z - e.z); if (q < 5 && q < best * .8) { best = q; T = { g }; tx = g.x; tz = g.z; tr = .4; } }
    if (e.wave && !T) { let bb = null, bq = 3.2; for (const b of S.b) { const q = hyp(b.x - e.x, b.z - e.z) - K.B[b.t].r - d.rad; if (q < bq) { bq = q; bb = b; } } if (bb) { T = { b: bb }; tx = bb.x; tz = bb.z; tr = K.B[bb.t].r; } else { T = { n: 1 }; tx = tz = 0; tr = 2.9; } best = hyp(tx - e.x, tz - e.z); }
    const dx = tx - e.x, dz = tz - e.z, D = hyp(dx, dz) || 1, gap = D - tr - d.rad * .5;
    if (d.ai === 'f') { if (T) { e.r = K.turn(e.r, Math.atan2(-dx, -dz), 1 - Math.exp(-dt * 6)); go = true; } else { e.r += Math.sin(e.age) * dt; go = e.age % 4 < 2; } if (go) { const s = spd * (T ? 1 : .35); e.x += Math.sin(e.r) * s * dt; e.z += Math.cos(e.r) * s * dt; } move(e, dt, d); return; }
    e.cd -= dt;
    if (e.st === 1) {                                             // hazırlıq: qaçmaq üçün vaxt
      e.w -= dt; if (e.w <= 0) { e.st = 0; strike(e, d, T, ps, tr); } else if (e.w > .22 && T) { const a = Math.atan2(dx, dz); e.r = K.turn(e.r, a, 1 - Math.exp(-dt * 7)); }
    } else if (e.st === 2) {                                      // atılma
      e.w -= dt; const s = (d.boss ? 15 : 17) * dt; e.x += Math.sin(e.r) * s; e.z += Math.cos(e.r) * s; bite(e, d, ps, 1); if (e.w <= 0) { e.st = 0; e.cd = rnd(1.1, 1.9); }
    } else if (T) {
      const a = Math.atan2(dx, dz); e.r = K.turn(e.r, a, 1 - Math.exp(-dt * 5)); const want = d.ai === 'r' ? d.r * .7 : d.ai === 'c' ? d.r * .6 : d.ai === 'a' ? d.r * .55 : d.r * .55;
      if (gap > want) { e.x += Math.sin(e.r) * spd * dt; e.z += Math.cos(e.r) * spd * dt; } else if (d.ai === 'r' && gap < d.r * .3) { e.x -= Math.sin(e.r) * spd * .6 * dt; e.z -= Math.cos(e.r) * spd * .6 * dt; }
      if (e.cd <= 0 && gap < d.r * .92) { e.st = 1; e.alt = d.boss ? pick(d.id === 'bcrab' ? ['m', 'a', 'c'] : d.id === 'bangler' ? ['c', 'a'] : ['r', 'r', 'a']) : d.ai; e.w = { m: .5, c: .62, a: .85, r: .7 }[e.alt] * (d.boss ? 1.25 : 1); }
    } else { const h = hyp(e.hx - e.x, e.hz - e.z); if (h > 7) e.r = K.turn(e.r, Math.atan2(e.hx - e.x, e.hz - e.z), 1 - Math.exp(-dt * 2)); else e.r += Math.sin(e.age * .7 + e.id) * dt * 1.2; const s = spd * .3; e.x += Math.sin(e.r) * s * dt; e.z += Math.cos(e.r) * s * dt; e.mad = null; }
    move(e, dt, d);
  }
  function move(e, dt, d) {
    e.x += e.vx * dt; e.z += e.vz * dt; const f = Math.exp(-dt * 7); e.vx *= f; e.vz *= f;
    for (const o of M.E) if (o !== e) { const x = e.x - o.x, z = e.z - o.z, r = d.rad + K.E[o.k].rad, q = x * x + z * z; if (q < r * r && q > 1e-4) { const l = Math.sqrt(q), s = (r - l) * .35 * (K.E[o.k].boss ? 1 : .6); e.x += x / l * s; e.z += z / l * s; } }
    if (d.ai !== 'f') for (const b of M.S.b) { const x = e.x - b.x, z = e.z - b.z, r = K.B[b.t].r + d.rad * .6, q = x * x + z * z; if (q < r * r && q > 1e-4) { const l = Math.sqrt(q); e.x = b.x + x / l * r; e.z = b.z + z / l * r; } }
    const q = hyp(e.x, e.z), nr = 2.8 + d.rad * .5; if (q < nr) { e.x = e.x / (q || 1) * nr; e.z = e.z / (q || 1) * nr; }
  }
  function strike(e, d, T, ps, tr) {
    const D = K.eDmg(e.k, e.l); e.cd = rnd(1, 1.7);
    if (e.alt === 'c') { e.st = 2; e.w = d.boss ? .55 : .32; e.hitS = {}; return; }
    if (e.alt === 'a') { const r = d.boss ? 6.2 : d.r; emit({ k: 'boom', x: r1(e.x), z: r1(e.z), r, c: e.k === 2 ? '#d58bff' : '#ff6a3c' }); area(e.x, e.z, r, D, e); return; }
    if (e.alt === 'r') { const t = T && (T.p || T.g || T.b) || { x: 0, z: 0 }, n = d.boss ? 5 : 1, a0 = Math.atan2(t.x - e.x, t.z - e.z), y = d.y + W.height(e.x, e.z); for (let i = 0; i < n; i++) { const a = a0 + (i - (n - 1) / 2) * .26, s = d.boss ? 10 : 11.5, o = { x: e.x + Math.sin(a) * d.rad, z: e.z + Math.cos(a) * d.rad, vx: Math.sin(a) * s, vz: Math.cos(a) * s, t: 1.7, d: D, e }; shots.push(o); emit({ k: 'shot', x: r1(o.x), z: r1(o.z), y: r1(y), vx: r1(o.vx), vz: r1(o.vz), c: e.k === 4 ? '#ff9ae8' : '#8a6bff' }); } return; }
    e.hitS = {}; bite(e, d, ps, 0, d.r + .5);
  }
  function bite(e, d, ps, once, rg) {
    const D = K.eDmg(e.k, e.l), R = rg || d.rad + 1.1, fx = e.x + (rg ? Math.sin(e.r) * rg * .35 : 0), fz = e.z + (rg ? Math.cos(e.r) * rg * .35 : 0); e.hitS = e.hitS || {};
    for (const p of ps) if (!e.hitS['p' + p.i] && hyp(p.x - fx, p.z - fz) < R + .3) { e.hitS['p' + p.i] = 1; hitPlayer(p, D, e); }
    for (const g of M.G.slice()) if (!e.hitS['g' + g.id] && hyp(g.x - fx, g.z - fz) < R) { e.hitS['g' + g.id] = 1; hitG(g, D); }
    if (e.wave) { for (const b of M.S.b.slice()) if (!e.hitS['b' + b.i] && hyp(b.x - fx, b.z - fz) < R + K.B[b.t].r) { e.hitS['b' + b.i] = 1; hitB(b, D * 1.4); } if (!e.hitS.n && hyp(fx, fz) < R + 2.9) { e.hitS.n = 1; hitNest(D * 1.4); } }
  }
  function area(x, z, r, D, e) { alive().forEach(p => { if (hyp(p.x - x, p.z - z) < r + .3) hitPlayer(p, D, e); }); M.G.slice().forEach(g => { if (hyp(g.x - x, g.z - z) < r) hitG(g, D); }); if (e.wave) { M.S.b.slice().forEach(b => { if (hyp(b.x - x, b.z - z) < r + K.B[b.t].r) hitB(b, D); }); if (hyp(x, z) < r + 2.9) hitNest(D); } }
  function stepShots(dt) {
    shots = shots.filter(o => {
      o.x += o.vx * dt; o.z += o.vz * dt; o.t -= dt; if (o.t <= 0) return false; for (const p of alive()) if (hyp(p.x - o.x, p.z - o.z) < 1) { hitPlayer(p, o.d, o.e); return false; } for (const g of M.G) if (hyp(g.x - o.x, g.z - o.z) < .8) { hitG(g, o.d); return false; }
      if (o.e.wave) { for (const b of M.S.b) if (hyp(b.x - o.x, b.z - o.z) < K.B[b.t].r) { hitB(b, o.d); return false; } if (hyp(o.x, o.z) < 2.9) { hitNest(o.d); return false; } } return true;
    });
  }
  /* ---------- keşikçilər ---------- */
  let gT = 0; const fortL = () => cnt('fort').reduce((s, b) => s + b.l, 0), gHp = () => 45 * Math.pow(1.16, M.S.nest.l - 1) * (1 + .3 * fortL()), gDmg = () => 5 * Math.pow(1.17, M.S.nest.l - 1) * (1 + .25 * fortL());
  function hitG(g, d) { g.hp -= d; if (g.hp <= 0) { M.G.splice(M.G.indexOf(g), 1); gT = Math.max(gT, 9); emit({ k: 'gdie', x: r1(g.x), z: r1(g.z) }); } }
  function stepG(dt) {
    const S = M.S, want = Math.min(24, S.jobs.guard); gT -= dt; if (M.G.length < want && gT <= 0) { gT = 1.2; const a = rnd(0, 6.28), h = gHp(); M.G.push({ id: eid++, x: Math.sin(a) * 3.4, z: Math.cos(a) * 3.4, r: a, hp: h, mhp: h, cd: 0, n: rnd(0, 6.28), s: 0 }); } while (M.G.length > want) M.G.pop();
    const R = K.nestR(S.nest.l); M.G.forEach((g, i) => {
      let T = null, b = 13; for (const e of M.E) { if (hyp(e.x, e.z) > R + 12 || e.k === 11) continue; const q = hyp(e.x - g.x, e.z - g.z); if (q < b) { b = q; T = e; } } g.cd -= dt; g.hp = Math.min(gHp(), g.hp + dt * 1.5); let tx, tz, stop = .6;
      if (T) { tx = T.x; tz = T.z; stop = 1.1 + K.E[T.k].rad; if (b < stop + .5 && g.cd <= 0) { g.cd = .8; g.hit = .25; hurt(T, gDmg(), null, 0, 0); } } else { const a = g.n + clockT * .06 + i * 6.283 / Math.max(1, M.G.length); tx = Math.sin(a) * R * .62; tz = Math.cos(a) * R * .62; }
      const dx = tx - g.x, dz = tz - g.z, d = hyp(dx, dz); g.s = 0; if (d > stop) { const s = Math.min(T ? 5.4 : 2.6, d * 2) * dt; g.x += dx / d * s; g.z += dz / d * s; g.s = 1; } if (d > .3) g.r = K.turn(g.r, Math.atan2(dx, dz), 1 - Math.exp(-dt * 6));
      for (const o of S.b) { const x = g.x - o.x, z = g.z - o.z, r = K.B[o.t].r + .35, q = hyp(x, z); if (q < r && q > .01) { g.x = o.x + x / q * r + z / q * .04; g.z = o.z + z / q * r - x / q * .04; } } const q = hyp(g.x, g.z); if (q < 3.2) { g.x = g.x / (q || 1) * 3.2; g.z = g.z / (q || 1) * 3.2; }
    });
  }
  /* ---------- qüllələr ---------- */
  function stepT(dt) {
    for (const b of M.S.b) {
      const k = b.t; if (k !== 'spike' && k !== 'jelly' && k !== 'cannon') continue; b.cd -= dt; if (b.cd > 0) continue; const R = k === 'spike' ? 13 + b.l * .3 : k === 'jelly' ? 7.5 + b.l * .25 : 18, pw = Math.pow(1.32, b.l - 1); let T = null, q = R;
      for (const e of M.E) { if (e.k === 11) continue; const d = hyp(e.x - b.x, e.z - b.z); if (d < q) { q = d; T = e; } } if (!T) { b.cd = .25; continue; }
      if (k === 'spike') { b.cd = .95; emit({ k: 'zap', a: 0, x: b.x, z: b.z, X: r1(T.x), Z: r1(T.z) }); hurt(T, 8 * pw, null, 0, 0); }
      else if (k === 'jelly') { b.cd = 1.7; emit({ k: 'zap', a: 1, x: b.x, z: b.z, r: R }); M.E.slice().forEach(e => { if (hyp(e.x - b.x, e.z - b.z) < R) hurt(e, 6 * pw, null, 0, 0, 1.2); }); }
      else { b.cd = 3; emit({ k: 'zap', a: 2, x: b.x, z: b.z, X: r1(T.x), Z: r1(T.z) }); const x = T.x, z = T.z; M.E.slice().forEach(e => { if (hyp(e.x - x, e.z - z) < 3.6) hurt(e, 34 * pw, null, 0, 0); }); }
    }
  }
  /* ---------- iqtisadiyyat: saniyədə bir ---------- */
  let birth = 0;
  function eco(k) {
    const S = M.S, r = rates(); K.R.forEach(x => addS(x, r[x] * k)); const c = M.popCap(), h = cnt('hatch').reduce((s, b) => s + b.l, 0), need = 8 + S.pop * 1.5;
    if (S.pop < c && S.stock.food >= need + 4) { birth += k * (1 + h * .5); if (birth >= 24) { birth = 0; S.stock.food -= need; S.pop++; fixJobs(); emit({ k: 'born', n: S.pop }); } } M.birth = S.pop < c ? birth / 24 : 0;
    const nh = K.nestHp(S.nest.l); if (!M.night()) { S.nest.hp = Math.min(nh, S.nest.hp + nh * .006 * k); for (const b of S.b) b.hp = Math.min(K.hpB(b.t, b.l), b.hp + K.hpB(b.t, b.l) * .003 * k); }
    gone.forEach((t, id) => { if (t - k <= 0) { gone.delete(id); emit({ k: 'back', n: id }); } else gone.set(id, t - k); });
  }
  M.offline = (S, sec) => { const s0 = Object.assign({}, S.stock); M.S = S; W.setSeed(S.seed); const r = rates(); K.R.forEach(x => { const v = r[x] * sec * .5; if (v > 0) S.stock[x] = Math.max(S.stock[x], Math.min(cap(), S.stock[x] + v)); }); const o = {}; K.R.forEach(x => { const v = Math.floor(S.stock[x] - s0[x]); if (v > 0) o[x] = v; }); return o; };

  /* ---------- paylaşma ---------- */
  const colony = all => { const S = M.S, o = { e: 'c', t: r1(S.t), n: S.night, s: K.R.map(r => Math.floor(S.stock[r])), p: S.pop, j: [S.jobs.farm, S.jobs.haul, S.jobs.guard], nl: S.nest.l, nh: Math.round(S.nest.hp), ev: S.ev ? Object.assign({}, S.ev, { x: r1(S.ev.x), z: r1(S.ev.z), t: Math.round(S.ev.t) }) : 0, o: S.out, br: Math.round((M.birth || 0) * 100) }; if (all || sentV !== bV || M.night()) { o.b = S.b.map(packB).join(';'); o.op = S.open; } return o; };
  function full() { const o = colony(true); o.e = 'full'; o.seed = M.S.seed; o.g = [...gone.keys()]; return o; }
  function apply(m) {                                             // qonaq: gələn vəziyyəti qəbul et
    const S = M.S; if (m.e === 'full') { M.S = fresh(m.seed); M.E = []; M.G = []; gone.clear(); (m.g || []).forEach(x => gone.set(x, 999)); W.setSeed(m.seed); return applyC(m, M.S); } if (m.e === 'c' && S) applyC(m, S);
  }
  function applyC(m, S) { S.t = +m.t || 0; S.night = m.n | 0; K.R.forEach((r, i) => S.stock[r] = +m.s[i] || 0); S.pop = m.p | 0; S.jobs = { farm: m.j[0] | 0, haul: m.j[1] | 0, guard: m.j[2] | 0 }; const l = S.nest.l; S.nest.l = Math.max(1, m.nl | 0); S.nest.hp = +m.nh || 0; S.ev = m.ev || null; S.out = (m.o || []).map(String); M.birth = (m.br || 0) / 100; if (m.op) S.open = m.op.map(String); if (typeof m.b === 'string') { const n = S.b.length; S.b = m.b.split(';').filter(Boolean).map(unB).filter(Boolean); if (n !== S.b.length || l !== S.nest.l) K.G.dirty = true; } }
  /* Düşmənlər və keşikçilər bir düz siyahıda: [id, növ, x, z, dönmə, can %, vəziyyət, səviyyə]… */
  M.pack = () => { const o = []; M.E.forEach(e => o.push(e.id, e.k, Math.round(e.x * 20), Math.round(e.z * 20), Math.round((e.r % 6.2832) * 50), Math.ceil(e.hp / e.mhp * 100), e.st === 1 ? ({ m: 1, c: 2, a: 3, r: 4 }[e.alt] || 1) : 0, e.l)); M.G.forEach(g => o.push(g.id, K.GUARD, Math.round(g.x * 20), Math.round(g.z * 20), Math.round((g.r % 6.2832) * 50), Math.ceil(g.hp / g.mhp * 100), g.s, 0)); return o; };

  function step(dt) {
    const S = M.S; if (!S) return; clockT += dt; const n0 = M.night(); S.t += dt; if (!n0 && M.night()) startNight(); if (S.t >= LEN) { S.t -= LEN; dawn(); }
    stepWave(dt); stepWild(dt); stepEv(dt); for (const e of M.E.slice()) if (e.hp > 0 && M.E.includes(e)) stepE(e, dt); stepShots(dt); stepG(dt); stepT(dt); tick += dt; if (tick >= 1) { eco(tick); tick = 0; }
    if (N.host) { snapT += dt; colT += dt; if (snapT > .12) { snapT = 0; N.flow({ e: 'e', a: M.pack() }); } if (colT >= 1) { colT = 0; (sentV !== bV ? N.cast : N.flow)(colony()); sentV = bV; } }
  }
})();
