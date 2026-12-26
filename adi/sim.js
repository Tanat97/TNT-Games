/* ADİ ADAM — matçın hesablanması: NPC-lər, botlar, tapşırıqlar, ifşa. Yalnız otaq sahibində (və ya tək oyunda) işləyir.
   Botlar kimin oyunçu olduğunu bilmir: onlar da sizin kimi yalnız hərəkətlərə baxıb şübhələnir (tell). */
(function () {
  'use strict';
  const { AN, clamp, wrap, rng } = A, hyp = Math.hypot, R = Math.random, rr = (a, b) => a + R() * (b - a), pick = a => a[Math.floor(R() * a.length)];
  const Sim = A.Sim = { S: null }; let M, S, grid, gw, gh;

  /* ---------- xəritə: tor, toqquşma, görünmə ---------- */
  const CELL = .5;
  const Nav = A.Nav = {
    set(map) {
      M = map; const [x0, x1, z0, z1] = M.w; gw = Math.ceil((x1 - x0) / CELL); gh = Math.ceil((z1 - z0) / CELL); grid = new Uint8Array(gw * gh);
      for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) { const x = x0 + (i + .5) * CELL, z = z0 + (j + .5) * CELL; if (x < x0 + .3 || x > x1 - .3 || z < z0 + .3 || z > z1 - .3 || M.boxes.some(b => { const dx = Math.max(b.x0 - x, 0, x - b.x1), dz = Math.max(b.z0 - z, 0, z - b.z1); return dx * dx + dz * dz < .1; })) grid[j * gw + i] = 1; }
      /* yalnız ən böyük bağlı sahə istifadə olunur: heç kim qapalı küncə düşmür */
      const reg = new Int16Array(gw * gh), size = [0]; let n = 0; for (let s = 0; s < grid.length; s++) if (!grid[s] && !reg[s]) { n++; size[n] = 0; const q = [s]; reg[s] = n; while (q.length) { const c = q.pop(), i = c % gw; size[n]++; [i ? c - 1 : -1, i < gw - 1 ? c + 1 : -1, c - gw, c + gw].forEach(d => { if (d >= 0 && d < grid.length && !grid[d] && !reg[d]) { reg[d] = n; q.push(d); } }); } }
      const best = size.indexOf(Math.max(...size)); for (let i = 0; i < grid.length; i++) if (reg[i] !== best) grid[i] = 1;
      M.spots.forEach((s, i) => { s.i = i; s.fx = Math.sin(s.yaw); s.fz = Math.cos(s.yaw); const k = s.sit ? .75 : 0, c = Nav.free(s.x + s.fx * k, s.z + s.fz * k), p = Nav.pos(c); s.ax = p[0]; s.az = p[1]; });
    },
    cell(x, z) { return clamp(Math.floor((z - M.w[2]) / CELL), 0, gh - 1) * gw + clamp(Math.floor((x - M.w[0]) / CELL), 0, gw - 1); },
    pos(c) { return [M.w[0] + (c % gw + .5) * CELL, M.w[2] + (Math.floor(c / gw) + .5) * CELL]; },
    free(x, z) { let c = Nav.cell(x, z); if (!grid[c]) return c; const ci = c % gw, cj = Math.floor(c / gw); let b = c, bd = 1e9; for (let r = 1; r < 9 && bd > 1e8; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const X = ci + i, Y = cj + j; if (X < 0 || Y < 0 || X >= gw || Y >= gh || grid[Y * gw + X]) continue; const p = Nav.pos(Y * gw + X), d = hyp(p[0] - x, p[1] - z); if (d < bd) { bd = d; b = Y * gw + X; } } return b; },
    clear(x0, z0, x1, z1) { const n = Math.ceil(hyp(x1 - x0, z1 - z0) / .2); for (let i = 0; i <= n; i++) if (grid[Nav.cell(x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n)]) return false; return true; },
    path(x0, z0, x1, z1) {
      const s = Nav.free(x0, z0), e = Nav.free(x1, z1), g = new Float32Array(gw * gh).fill(1e9), from = new Int32Array(gw * gh).fill(-1), H = [], ex = e % gw, ey = Math.floor(e / gw);
      const h = c => { const dx = Math.abs(c % gw - ex), dy = Math.abs(Math.floor(c / gw) - ey); return Math.max(dx, dy) + .414 * Math.min(dx, dy); };
      const push = (c, f) => { let i = H.length; H.push([f, c]); while (i) { const p = i - 1 >> 1; if (H[p][0] <= f) break; H[i] = H[p]; i = p; } H[i] = [f, c]; };
      const pop = () => { const t = H[0], l = H.pop(); if (H.length) { let i = 0; for (;;) { let k = i * 2 + 1; if (k >= H.length) break; if (k + 1 < H.length && H[k + 1][0] < H[k][0]) k++; if (H[k][0] >= l[0]) break; H[i] = H[k]; i = k; } H[i] = l; } return t[1]; };
      g[s] = 0; push(s, h(s)); while (H.length) { const c = pop(); if (c === e) break; const ci = c % gw, cj = Math.floor(c / gw); for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { if (!i && !j) continue; const X = ci + i, Y = cj + j; if (X < 0 || Y < 0 || X >= gw || Y >= gh) continue; const d = Y * gw + X; if (grid[d] || i && j && (grid[cj * gw + X] || grid[Y * gw + ci])) continue; const v = g[c] + (i && j ? 1.414 : 1); if (v < g[d] - 1e-4) { g[d] = v; from[d] = c; push(d, v + h(d)); } } }
      if (from[e] < 0 && s !== e) return null; const raw = []; for (let c = e; c >= 0; c = from[c]) raw.push(Nav.pos(c)); raw.reverse();
      const out = []; let i = 0; while (i < raw.length - 1) { let k = Math.min(raw.length - 1, i + 24); while (k > i + 1 && !Nav.clear(raw[i][0], raw[i][1], raw[k][0], raw[k][1])) k--; out.push(raw[k]); i = k; } if (!out.length) out.push(raw[0]); return out;
    },
    /* dairə ilə qutuların toqquşması */
    push(p) { for (let k = 0; k < 2; k++) for (const b of M.boxes) { const nx = clamp(p.x, b.x0, b.x1), nz = clamp(p.z, b.z0, b.z1), dx = p.x - nx, dz = p.z - nz, d = dx * dx + dz * dz; if (d >= A.R * A.R) continue; if (d > 1e-7) { const l = Math.sqrt(d); p.x = nx + dx / l * A.R; p.z = nz + dz / l * A.R; } else { const e = [p.x - b.x0, b.x1 - p.x, p.z - b.z0, b.z1 - p.z], m = e.indexOf(Math.min(...e)); if (m === 0) p.x = b.x0 - A.R; else if (m === 1) p.x = b.x1 + A.R; else if (m === 2) p.z = b.z0 - A.R; else p.z = b.z1 + A.R; } } p.x = clamp(p.x, M.w[0] + .3, M.w[1] - .3); p.z = clamp(p.z, M.w[2] + .3, M.w[3] - .3); },
    sees(x0, z0, x1, z1) { const dx = x1 - x0, dz = z1 - z0; return !M.boxes.some(b => { if (b.h < 1.5) return false; let a = 0, c = 1; for (const [o, d, lo, hi] of [[x0, dx, b.x0, b.x1], [z0, dz, b.z0, b.z1]]) { if (Math.abs(d) < 1e-6) { if (o < lo || o > hi) return false; continue; } let t0 = (lo - o) / d, t1 = (hi - o) / d; if (t0 > t1) [t0, t1] = [t1, t0]; a = Math.max(a, t0); c = Math.min(c, t1); if (a > c) return false; } return true; }); },
    rnd() { let c; do c = Math.floor(R() * grid.length); while (grid[c]); return Nav.pos(c); }
  };

  /* ---------- başlanğıc ---------- */
  Sim.start = o => {
    Nav.set(o.map); const n = A.N, C = [], spots = M.spots; spots.forEach(s => s.by = -1);
    S = Sim.S = { ph: 'intro', left: 4.5, round: 1, mode: o.mode, lvl: A.LVL[o.lvl], C, P: [], t: 0, frz: 0, fs: 0, evT: rr(16, 24), ev: 0, items: M.items.map(() => 0), fast: false, done: 0, quota: 0, emit: o.emit, train: 0 };
    for (let i = 0; i < n; i++) { const p = Nav.rnd(); C.push({ id: i, x: p[0], z: p[1], yaw: rr(-3, 3), an: 0, pl: -1, st: 'think', t: R() * 2, path: null, sp: -1, run: 0, still: 0, acc: 0, ly: 0, mv: 0, react: 0, tell: 0, mark: 0 }); }
    C.forEach(c => { if (R() < .55) { const s = freeSpot(); if (s) { sitDown(c, s); c.st = 'spot'; c.t = rr(1, 9); snapTo(c, s); } } });
    const ids = C.map(c => c.id).sort(() => R() - .5); let gi = [];
    if (S.mode === 1) { const G = o.players.length >= 6 ? 2 : 1, want = o.players.map((p, i) => i).filter(i => o.players[i].want === 1), rest = o.players.map((p, i) => i).filter(i => o.players[i].want !== 1).sort((a, b) => (o.players[a].want === 2) - (o.players[b].want === 2) || R() - .5); gi = want.sort(() => R() - .5).concat(rest).slice(0, G); }
    o.players.forEach((q, i) => {
      const c = C[ids[i]]; leave(c); c.pl = i; c.st = 'p'; c.an = 0; if (c.x === undefined) c.x = 0; const f = Nav.pos(Nav.free(c.x, c.z)); c.x = f[0]; c.z = f[1]; c.tx = c.x; c.tz = c.z; c.tl = 0; const g = gi.includes(i);
      S.P.push({ i, name: q.name, seat: q.seat, key: q.key || '', bot: q.seat < 0, guard: g, alive: true, score: 0, total: 0, tasks: 0, hits: 0, ammo: S.mode ? (g ? 6 : 0) : 3, cd: 0, T: [null, null], act: null, fire: null, last: 0, rob: {}, c, sus: {}, goal: null, B: { wait: rr(1, 4), hunt: rr(15, 28) }, foll: 0 });
    });
    if (S.mode === 1) { S.quota = Math.round(S.P.filter(p => !p.guard).length * ({ metro: 15, kuce: 12.5 }[M.id] || 13)); }
    S.P.forEach(p => { if (!p.guard) { newTask(p, 0); newTask(p, 1); } }); return S;
  };
  const alive = () => S.P.filter(p => p.alive);
  const pub = Sim.pub = () => ({ k: 'st', ph: S.ph, left: +S.left.toFixed(1), n: alive().length, hid: S.P.filter(p => p.alive && !p.guard).length, round: S.round, done: S.done, quota: S.quota, frz: S.frz > 0 ? 1 : 0, it: S.items.map(t => t > 0 ? 1 : 0).join(''), tr: S.train });
  Sim.priv = p => ({ k: 'me', s: p.score, am: p.ammo, cd: p.cd > 0 ? 1 : 0, al: p.alive ? 1 : 0, g: p.guard ? 1 : 0, id: p.c.id, T: p.T.map(t => t && { k: t.k, g: t.g || 0, id: t.id == null ? -1 : t.id, n: t.n || 0, p: Math.floor((t.p || 0) * 2) / 2, d: t.d || 0, i: t.i == null ? -1 : t.i, no: t.no }), act: p.act ? { x: +p.act.x.toFixed(2), z: +p.act.z.toFixed(2), y: +p.act.yaw.toFixed(2), an: p.act.an, d: p.act.d, no: p.act.no, sp: p.act.sp, ax: +p.act.ax.toFixed(2), az: +p.act.az.toFixed(2) } : null, tk: p.tasks });

  /* ---------- yerlər ---------- */
  const usable = s => s.by < 0 && (s.g !== 'train' || S.train);
  function freeSpot(f) { const L = M.spots.filter(s => usable(s) && s.g !== 'train' && (!f || f(s))); return L.length ? pick(L) : null; }
  function sitDown(c, s) { leave(c); s.by = c.id; c.sp = s.i; }
  function leave(c) { if (c.sp >= 0) { const s = M.spots[c.sp]; if (s.by === c.id) s.by = -1; if (c.in) { c.x = s.ax; c.z = s.az; } c.sp = -1; } c.in = false; }
  function snapTo(c, s) { c.x = s.x; c.z = s.z; c.yaw = s.yaw; c.an = AN[A.SPOTS[s.g].an]; c.in = true; }

  /* ---------- tapşırıqlar ---------- */
  let no = 0; const npcOK = c => c.an !== AN.hide && c.an !== AN.fall;
  function newTask(p, slot) {
    const old = p.T[slot]; let t;
    if (slot === 0) { const r = R(); if (r < .2) { const L = S.C.filter(c => c !== p.c && c.pl < 0 && npcOK(c) && c.an !== AN.sit); t = { k: 'follow', id: pick(L).id, d: 6, p: 0 }; } else if (r < .33) t = { k: 'blend', d: 5, p: 0, n: 2 }; else { const G = [...new Set(M.spots.map(s => s.g))].filter(g => A.SPOTS[g].t && !(old && old.g === g)); t = { k: 'spot', g: pick(G) }; } }
    else { const it = S.items.map((v, i) => i).filter(i => !S.items[i] && !(old && old.i === i)); t = it.length && R() < .6 ? { k: 'grab', i: pick(it) } : { k: 'pick' }; }
    t.no = ++no; p.T[slot] = t;
  }
  function gain(p, slot, extra) {
    const t = p.T[slot]; p.tasks++; const pts = S.mode ? (slot ? 2 : 1) : A.PTS[t.k] + (extra || 0); p.score += pts; p.total += pts; p.last = S.t; if (S.mode && !p.guard) S.done += pts; S.emit(p, { k: 'got', pts, t: t.k, extra: extra ? 1 : 0 }); newTask(p, slot);
    if (S.mode && S.done >= S.quota && S.ph === 'play') finish('quota');
  }
  /* yaxınlıqda baş verən şübhəli hərəkət */
  const tell = (c, v) => { c.tell += v; };
  Sim.ask = (p, m) => {
    if (!p || !p.alive || S.ph === 'end' || !m) return; const c = p.c;
    if (m.q === 'stop') { if (p.act) endAct(p); return; }
    if (p.fire || c.an === AN.fall) return;
    if (m.q === 'fire') { const v = S.C[m.id | 0]; if (S.ph !== 'play' || !v || v === c || p.ammo <= 0 || p.cd > 0 || S.mode === 1 && !p.guard) return; endAct(p); p.fire = { id: v.id, t: .5, hold: 1.05 }; c.yaw = Math.atan2(v.x - c.x, v.z - c.z); c.an = AN.aim; p.ammo--; S.emit(p, { k: 'aim', y: +c.yaw.toFixed(2) }); return; }
    if (p.act || S.ph !== 'play' && m.q !== 'sp') return;
    if (m.q === 'sp') { const s = M.spots[m.i | 0]; if (!s || !A.SPOTS[s.g].t) return; if (s.by >= 0 && !S.C[s.by].in) { const o = S.C[s.by]; leave(o); o.path = null; o.st = 'think'; o.t = rr(.4, 1.5); o.an = 0; } if (!usable(s)) return S.emit(p, { k: 'no', w: 'busy' }); if (Math.min(hyp(c.x - s.ax, c.z - s.az), hyp(c.x - s.x, c.z - s.z)) > 2.2) return; sitDown(c, s); c.in = true; begin(p, { k: 'sp', sp: s.i, x: s.x, z: s.z, yaw: s.yaw, an: AN[A.SPOTS[s.g].an], d: A.SPOTS[s.g].d, ax: s.ax, az: s.az }); }
    else if (m.q === 'grab') { const t = p.T[1]; if (!t || t.k !== 'grab') return; const it = M.items[t.i]; if (S.items[t.i] > 0) { newTask(p, 1); return S.emit(p, { k: 'no', w: 'gone' }); } if (hyp(c.x - it.x, c.z - it.z) > 2.3) return; begin(p, { k: 'grab', i: t.i, x: c.x, z: c.z, yaw: Math.atan2(it.x - c.x, it.z - c.z), an: AN.grab, d: 1.3, ax: c.x, az: c.z }); tell(c, 1.2); }
    else if (m.q === 'pick') { const t = p.T[1], v = S.C[m.id | 0]; if (!t || t.k !== 'pick' || !v || v === c || !npcOK(v) || hyp(c.x - v.x, c.z - v.z) > 2.2) return; if (p.rob[v.id] > S.t) return S.emit(p, { k: 'no', w: 'robbed' }); begin(p, { k: 'pick', id: v.id, x: c.x, z: c.z, yaw: Math.atan2(v.x - c.x, v.z - c.z), an: AN.reach, d: 1, ax: c.x, az: c.z }); tell(c, .8); }
  };
  function begin(p, a) { a.no = ++no; a.t = 0; p.act = a; const c = p.c; c.x = a.x; c.z = a.z; c.yaw = a.yaw; c.an = a.an; c.tl = 0; }
  function endAct(p) { const a = p.act, c = p.c; if (!a) return; p.act = null; if (a.k === 'sp') { leave(c); c.x = a.ax; c.z = a.az; } c.an = 0; c.tl = 0; }
  function acts(p, dt) {
    const c = p.c, a = p.act;
    if (p.fire) { const f = p.fire; f.hold -= dt; const v = S.C[f.id]; if (f.t > 0) { f.t -= dt; c.yaw = Math.atan2(v.x - c.x, v.z - c.z); if (f.t <= 0) shoot(p, v); } if (f.hold <= 0) { p.fire = null; c.an = 0; } }
    if (a) {
      a.t += dt; if (a.t >= a.d && !a.ok) {
        a.ok = true;
        if (a.k === 'sp') { const t = p.T[0]; if (S.ph === 'play' && t && t.k === 'spot' && t.g === M.spots[a.sp].g) gain(p, 0); }
        else if (a.k === 'grab') { if (S.items[a.i] <= 0) { S.items[a.i] = 18; tell(c, 1.6); S.emit(null, { k: 'snd', s: 'grab', x: +c.x.toFixed(1), z: +c.z.toFixed(1) }); gain(p, 1); } else { newTask(p, 1); S.emit(p, { k: 'no', w: 'gone' }); } endAct(p); }
        else { const v = S.C[a.id]; if (hyp(v.x - c.x, v.z - c.z) < 2.6 && npcOK(v)) { p.rob[v.id] = S.t + 45; tell(c, 1.2); const q = v.pl >= 0 && S.P[v.pl]; if (q && q.alive) S.emit(q, { k: 'no', w: 'pocket' }); gain(p, 1, q && q.alive && !S.mode ? 10 : 0); } else S.emit(p, { k: 'no', w: 'far' }); endAct(p); }
      }
    }
    if (S.ph !== 'play' || p.guard) return;
    const t = p.T[0]; if (t && t.k === 'follow') { const v = S.C[t.id]; if (v.an === AN.hide || v.an === AN.fall) { t.gone = (t.gone || 0) + dt; if (t.gone > 2) newTask(p, 0); } else if (hyp(v.x - c.x, v.z - c.z) < 3.6) { t.p += dt; if (t.p >= t.d) gain(p, 0); } }
    else if (t && t.k === 'blend') { let n = 0; if (c.an !== AN.walk && c.an !== AN.run) for (const v of S.C) if (v !== c && npcOK(v) && hyp(v.x - c.x, v.z - c.z) < 2.8) n++; if (n >= t.n) { t.p += dt; if (t.p >= t.d) gain(p, 0); } else t.p = Math.max(0, t.p - dt); }
  }
  function shoot(p, v) {
    const c = p.c, ok = hyp(v.x - c.x, v.z - c.z) < A.FIRE + 1.5 && v.an !== AN.hide && v.an !== AN.fall && Nav.sees(c.x, c.z, v.x, v.z), q = ok && v.pl >= 0 ? S.P[v.pl] : null, hit = !!(q && q.alive && !(S.mode && q.guard));
    p.cd = S.mode ? 2.2 : 3.5; S.emit(null, { k: 'shot', a: c.id, b: v.id, r: ok ? (hit ? 2 : 1) : 0 });
    if (!ok) { S.emit(p, { k: 'no', w: 'miss' }); return; } tell(c, 3.2);
    if (hit) { p.hits++; p.ammo++; if (!S.mode) { p.score += A.PTS.hit; p.total += A.PTS.hit; p.last = S.t; } S.emit(p, { k: 'got', pts: S.mode ? 0 : A.PTS.hit, t: 'hit' }); out(q, 'shot', p); }
    else { v.mark = 25; leave(v); v.path = null; v.st = 'fallen'; v.t = 3.2; v.an = AN.fall; p.score = Math.max(0, p.score + (S.mode ? 0 : A.PTS.miss)); S.emit(p, { k: 'no', w: 'npc' }); S.P.forEach(b => { delete b.sus[v.id]; b.clean = b.clean || {}; b.clean[v.id] = 1; }); if (S.mode && !alive().some(g => g.guard && g.ammo > 0)) finish('ammo'); }
  }
  function out(p, why, by) {
    endAct(p); p.fire = null; const n = S.mode ? S.P.filter(q => q.alive && !q.guard).length : alive().length; p.alive = false; p.rank = n; p.why = why; const c = p.c; c.an = AN.fall; c.st = 'dead'; c.t = 3.5; c.pl = -1; leave(c);
    S.emit(null, { k: 'out', i: p.i, name: p.name, id: c.id, why, by: by ? by.name : '', bi: by ? by.i : -1 });
    if (S.ph === 'end') return; if (S.mode) { if (!S.P.some(q => q.alive && !q.guard)) finish('caught'); } else if (alive().length <= 1) finish('last');
  }
  function finish(why) {
    if (S.ph === 'end') return; S.ph = 'end'; S.left = 0; const P = S.P; let L;
    if (S.mode) { const g = why === 'caught' || why === 'time'; L = P.slice().sort((a, b) => b.guard === a.guard ? (b.alive - a.alive) || b.total - a.total : a.guard === g ? -1 : 1).map(p => ({ p, win: p.guard === g })); }
    else { alive().forEach(p => p.rank = 1); L = P.slice().sort((a, b) => a.rank - b.rank).map(p => ({ p, win: p.rank <= (P.length >= 6 ? 3 : P.length >= 4 ? 2 : 1) })); }
    S.emit(null, { k: 'end', why, mode: S.mode, L: L.map(({ p, win }) => ({ i: p.i, name: p.name, seat: p.seat, bot: p.bot ? 1 : 0, g: p.guard ? 1 : 0, win: win ? 1 : 0, rank: p.rank || 0, al: p.alive ? 1 : 0, h: p.hits, t: p.tasks, s: p.total, id: p.c.id })) });
  }
  Sim.left = p => { if (p.alive && S.ph !== 'end') { p.bot = true; p.seat = -1; p.goal = null; p.B = { wait: 1, hunt: 6 }; endAct(p); } };

  /* ---------- yeriş ---------- */
  function go(c, x, z, run) { c.path = Nav.path(c.x, c.z, x, z); c.run = run || 0; c.pt = 0; return !!c.path; }
  function walk(c, dt) {
    if (!c.path || !c.path.length) return true; const q = c.path[0], dx = q[0] - c.x, dz = q[1] - c.z, d = hyp(dx, dz), v = c.run > 0 ? A.RUN : A.WALK * (.94 + (c.id * 7 % 13) / 100); c.pt += dt; if (c.run > 0 && c.run < 50) c.run = Math.max(0, c.run - dt);
    if (d < .12 || c.path.length > 1 && d < .35) { c.path.shift(); return !c.path.length; }
    turn(c, Math.atan2(dx, dz), dt, 7); let sx = 0, sz = 0; for (const o of S.C) { if (o === c || o.an === AN.hide || o.in) continue; const ex = c.x - o.x, ez = c.z - o.z, e = ex * ex + ez * ez; if (e < .42 && e > 1e-5) { const l = Math.sqrt(e), k = (.65 - l) * 1.8; sx += ex / l * k - ez / l * k * .7; sz += ez / l * k + ex / l * k * .7; } }
    const st = Math.min(v * dt, d); c.x += dx / d * st + sx * dt; c.z += dz / d * st + sz * dt; Nav.push(c); c.an = c.run > 0 ? AN.run : AN.walk;
    c.sk = (c.sk || 0) + dt; if (c.sk > .9) { if (hyp(c.x - (c.qx || 0), c.z - (c.qz || 0)) < .3) { c.jam = (c.jam || 0) + 1; const e = c.path[c.path.length - 1]; if (c.jam > 3) { const f = Nav.pos(Nav.free(c.x + rr(-1, 1), c.z + rr(-1, 1))); c.path.unshift(f); c.jam = 0; } else { const f = Nav.pos(Nav.free(c.x, c.z)), P = Nav.path(f[0], f[1], e[0], e[1]); if (P) { P.unshift(f); c.path = P; } } } else c.jam = 0; c.sk = 0; c.qx = c.x; c.qz = c.z; }
    if (c.pt > 40) { c.path = null; return true; } return false;
  }
  function turn(c, y, dt, k) { const d = wrap(y - c.yaw); c.yaw = wrap(c.yaw + clamp(d, -k * dt, k * dt)); }
  const look = (c, dt) => { turn(c, Math.atan2(M.src.x - c.x, M.src.z - c.z), dt, 5); };

  /* ---------- NPC ---------- */
  function npc(c, dt) {
    if (c.mark > 0) c.mark -= dt; c.t -= dt;
    if (c.st === 'dead') { if (c.t <= 0) c.an = AN.hide; return; }
    if (c.st === 'fallen') { if (c.t <= 0) { c.st = 'think'; c.t = .6; c.an = 0; } return; }
    if (S.frz > 0 && c.st !== 'spot') { if (S.fs > c.react) { c.an = c.look; look(c, dt); return; } }
    if (c.st === 'go') {
      if (walk(c, dt)) { const s = c.sp >= 0 ? M.spots[c.sp] : null; if (s && (s.g !== 'train' || S.train)) { c.st = 'in'; c.t = .35; c.fx = c.x; c.fz = c.z; } else { leave(c); c.st = 'idle'; c.t = rr(.8, 5); c.an = R() < .4 ? AN.phone : R() < .2 ? AN.call : 0; if (c.an) c.t += 3; } }
    } else if (c.st === 'in') { const s = M.spots[c.sp], k = 1 - Math.max(0, c.t) / .35; c.x = c.fx + (s.x - c.fx) * k; c.z = c.fz + (s.z - c.fz) * k; turn(c, s.yaw, dt, 9); if (c.t <= 0) { snapTo(c, s); c.st = 'spot'; c.t = A.SPOTS[s.g].d * rr(.9, 2.8); } }
    else if (c.st === 'spot') { const s = M.spots[c.sp]; if (s.g === 'train' && !S.train) c.t = Math.max(c.t, 1); if (c.t <= 0 && (s.g !== 'train' || S.train)) { leave(c); c.an = 0; c.st = 'think'; c.t = rr(0, .5); } }
    else if (c.t <= 0) {
      let s = null; if (S.train && R() < .3) s = pick(M.spots.filter(x => x.g === 'train' && x.by < 0).concat(null)); if (!s && R() < .74) s = freeSpot(); const p = s ? [s.ax, s.az] : Nav.rnd(), run = R() < .05 ? rr(1, 2.6) : 0;
      if (go(c, p[0], p[1], run)) { if (s) { s.by = c.id; c.sp = s.i; c.in = false; } c.st = 'go'; } else c.t = 1;
    }
  }

  /* ---------- bot ---------- */
  function bot(p, dt) {
    const c = p.c, B = p.B, L = S.lvl; if (p.fire) return; B.wait -= dt; B.hunt -= dt; if (p.cd > 0 && !S.mode) B.hunt = Math.max(B.hunt, 1);
    if (S.frz > 0 && !p.act) { if (B.rf == null) B.rf = rr(.3, 1.2) + (R() < .22 * L.err ? 1.3 : 0); if (S.fs > B.rf) { c.an = 0; look(c, dt); return; } } else if (S.frz <= 0) B.rf = null;
    /* şübhəli birini tut */
    if (p.ammo > 0 && S.ph === 'play' && (!S.mode || p.guard)) {
      if (p.goal && p.goal.k === 'hunt') {
        const v = S.C[p.goal.id]; p.goal.t += dt; if (p.goal.t > 11 || v.an === AN.hide || v.an === AN.fall) { p.goal = null; delete p.sus[v.id]; B.wait = .5; return; }
        const d = hyp(v.x - c.x, v.z - c.z); if (d < 7.2 && Nav.sees(c.x, c.z, v.x, v.z)) { p.goal.aim = (p.goal.aim || 0) + dt; turn(c, Math.atan2(v.x - c.x, v.z - c.z), dt, 6); if (d < 4.5) c.an = 0; else walk(c, dt); if (p.goal.aim > p.goal.need && p.cd <= 0) { const id = v.id; p.goal = null; delete p.sus[id]; B.hunt = rr(5, 11); B.wait = 1.4; Sim.ask(p, { q: 'fire', id }); } return; }
        p.goal.r = (p.goal.r || 0) - dt; if (p.goal.r <= 0) { p.goal.r = .8; go(c, v.x, v.z, p.guard && d > 9 ? 99 : 0); } walk(c, dt); return;
      }
      if (B.hunt <= 0 && p.cd <= 0) { let b = -1, bs = L.th * (S.mode ? .85 : 1); for (const k in p.sus) if (p.sus[k] > bs && !(p.clean && p.clean[k])) { bs = p.sus[k]; b = +k; } if (b >= 0) { endAct(p); p.goal = { k: 'hunt', id: b, t: 0, need: rr(.5, 1.2) * (.6 + L.err * .5) }; return; } B.hunt = .7; }
    }
    if (p.act) { if (p.act.ok || p.act.t > 14) { B.lin = (B.lin == null ? rr(.1, 1.8) * (.5 + L.err * .5) : B.lin) - dt; if (B.lin <= 0) { B.lin = null; endAct(p); p.goal = null; B.wait = rr(.1, .8); } } return; }
    const g = p.goal; if (!g) { if (B.wait > 0) { c.an = c.an === AN.phone ? AN.phone : 0; return; } plan(p); return; }
    if (g.k === 'follow') { const v = S.C[g.id], t = p.T[0]; if (!t || t.no !== g.no) { p.goal = null; B.wait = rr(.3, 1.4); return; } g.r = (g.r || 0) - dt; const d = hyp(v.x - c.x, v.z - c.z); if (d < 2.8) { c.an = 0; c.path = null; return; } if (g.r <= 0) { g.r = 1.1; go(c, v.x, v.z, 0); } walk(c, dt); return; }
    if (g.k === 'pick') { const v = S.C[g.id]; g.t = (g.t || 0) + dt; if (g.t > 14 || !npcOK(v)) { p.goal = null; return; } const d = hyp(v.x - c.x, v.z - c.z); if (d < 1.5) { Sim.ask(p, { q: 'pick', id: g.id }); p.goal = null; B.wait = rr(.3, 1); return; } g.r = (g.r || 0) - dt; if (g.r <= 0) { g.r = .7; go(c, v.x, v.z, 0); } walk(c, dt); return; }
    if (!walk(c, dt)) return;
    if (g.k === 'spot') { const s = M.spots[g.sp]; if (usable(s)) { Sim.ask(p, { q: 'sp', i: g.sp }); if (!p.act) p.goal = null; } else { p.goal = null; B.wait = rr(.4, 1.6); c.an = 0; } }
    else if (g.k === 'grab') { Sim.ask(p, { q: 'grab' }); p.goal = null; B.wait = rr(.2, 1); }
    else { c.an = AN.phone; p.goal = null; B.wait = g.k === 'blend' ? 5.6 : rr(.5, 3); }
  }
  function plan(p) {
    const c = p.c, L = S.lvl, late = !S.mode && S.left < 16 && p.score < 20, near = (f, n) => M.spots.filter(f).map(s => [hyp(s.x - c.x, s.z - c.z), s]).sort((a, b) => a[0] - b[0]).slice(0, n || 3), run = R() < .13 * L.err || late ? rr(1, 2.6) : 0; let g = null, x, z;
    if (p.guard || R() < .07) { const q = Nav.rnd(); x = q[0]; z = q[1]; g = { k: 'roam' }; }
    else if (p.T[1] && R() < (late ? .75 : .36)) { const t = p.T[1]; if (t.k === 'grab' && S.items[t.i] <= 0) { const it = M.items[t.i], f = Nav.pos(Nav.free(it.x, it.z)); x = f[0]; z = f[1]; g = { k: 'grab' }; } else if (t.k === 'grab') newTask(p, 1); else { const V = S.C.filter(v => v !== c && npcOK(v) && !(p.rob[v.id] > S.t)).map(v => [hyp(v.x - c.x, v.z - c.z), v.id]).sort((a, b) => a[0] - b[0]); if (V.length) { p.goal = { k: 'pick', id: V[Math.floor(R() * Math.min(5, V.length))][1] }; return; } } }
    if (!g && p.T[0]) { const t = p.T[0]; if (t.k === 'follow') { p.goal = { k: 'follow', id: t.id, no: t.no }; return; } if (t.k === 'blend') { const V = S.C.filter(v => v !== c && v.in && npcOK(v) && S.C.some(w => w !== v && w !== c && w.in && npcOK(w) && hyp(w.x - v.x, w.z - v.z) < 1.7)); const v = V.length ? pick(V) : c, f = Nav.pos(Nav.free(v.x + rr(-1.2, 1.2), v.z + rr(-1.2, 1.2))); x = f[0]; z = f[1]; g = { k: 'blend' }; } else { const o = near(s => s.g === t.g && s.by < 0); if (o.length) { const s = pick(o)[1]; x = s.ax; z = s.az; g = { k: 'spot', sp: s.i }; } } }
    if (!g || !go(c, x, z, run)) { p.B.wait = .6; c.an = 0; return; } p.goal = g;
  }

  /* ---------- müşahidə: hamıya eyni ölçü ---------- */
  let ot = 0;
  function watch(dt) {
    for (const c of S.C) { const mv = c.an === AN.walk || c.an === AN.run, dy = Math.abs(wrap(c.yaw - c.ly)); c.ly = c.yaw; c.acc = c.acc * Math.exp(-dt * 1.1) + (mv ? dy : 0); c.still = c.an === 0 && !(S.frz > 0) ? c.still + dt : 0; let v = 0; if (c.an === AN.run) v += .55; if (S.frz > 0 && S.fs > 1.5 && mv) v += 1.7; if (mv && c.acc > 3) v += .7; if (c.still > 6) v += .28; c.tell += v * dt; }
    if ((ot += dt) < .25) return; const T = S.C.filter(c => c.tell > 0 && npcOK(c));
    for (const p of S.P) { if (!p.alive || !p.bot || S.mode && !p.guard) continue; const o = p.c; if (R() < .035 * ot * S.lvl.err) { const v = pick(S.C); if (v !== o && npcOK(v) && hyp(v.x - o.x, v.z - o.z) < 9 && Nav.sees(o.x, o.z, v.x, v.z)) p.sus[v.id] = (p.sus[v.id] || 0) + rr(1.5, 4); } for (const k in p.sus) if ((p.sus[k] -= .07 * ot) <= 0) delete p.sus[k]; for (const c of T) { if (c === o) continue; const dx = c.x - o.x, dz = c.z - o.z, d = hyp(dx, dz); if (d > 13 || Math.abs(wrap(Math.atan2(dx, dz) - o.yaw)) > 1.9 && d > 3 || !Nav.sees(o.x, o.z, c.x, c.z)) continue; p.sus[c.id] = Math.min(12, (p.sus[c.id] || 0) + c.tell * S.lvl.eye * rr(.6, 1.3) * (1 - d / 22)); } }
    for (const c of S.C) c.tell = 0; ot = 0;
  }

  /* ---------- hadisə: hamı donur ---------- */
  function events(dt) {
    if (S.ev > 0) { S.ev -= dt; if (S.ev <= 0) { S.frz = 3.4; S.fs = 0; S.C.forEach(c => { c.react = rr(.15, .95); c.look = R() < .5 ? AN.look : 0; }); } }
    else if (S.frz > 0) { S.frz -= dt; S.fs += dt; if (S.frz <= 0 && M.id === 'metro') S.train = 11; }
    else { if (S.train > 0) { S.train = Math.max(0, S.train - dt); if (!S.train) { S.emit(null, { k: 'dep' }); S.C.forEach(c => { if (c.sp >= 0 && M.spots[c.sp].g === 'train' && c.st !== 'spot') { leave(c); c.st = 'think'; c.t = .5; c.an = 0; } }); } } if ((S.evT -= dt) <= 0 && S.ph === 'play' && !S.train) { S.evT = rr(24, 34); S.ev = 1.4; S.emit(null, { k: 'ev' }); } }
  }
  Sim.step = dt => {
    if (!S || S.ph === 'end') { if (S) S.C.forEach(c => { if (c.pl < 0) npc(c, dt); }); return; }
    S.t += dt; S.left -= dt; events(dt); for (let i = 0; i < S.items.length; i++) if (S.items[i] > 0) S.items[i] -= dt;
    for (const c of S.C) if (c.pl < 0) npc(c, dt);
    for (const p of S.P) { if (!p.alive || S.ph === 'end') continue; if (p.cd > 0) p.cd -= dt; if (p.bot) { const c = p.c; if (!p.act && !p.fire && (c.an === AN.walk || c.an === AN.run)) c.an = 0; bot(p, dt); } else { const c = p.c; if (c.tl > 0 && !p.act && !p.fire) { const k = Math.min(1, dt / c.tl); c.x += (c.tx - c.x) * k; c.z += (c.tz - c.z) * k; c.tl -= dt; } } if (p.alive) acts(p, dt); }
    watch(dt);
    if (S.left <= 0 && S.ph !== 'end') {
      if (S.ph === 'intro') { S.ph = 'play'; S.left = S.mode ? A.GUARD_T : A.ROUND; S.emit(null, { k: 'go' }); }
      else if (S.mode) finish('time');
      else { const L = alive().sort((a, b) => a.score - b.score || (b.last || 1e9) - (a.last || 1e9)); out(L[0], 'low'); if (S.ph !== 'end') { S.round++; S.left = A.ROUND; alive().forEach(p => { p.score = 0; p.last = 0; p.ammo = 3; }); S.emit(null, { k: 'round', n: S.round, min: L[0].score }); } }
    }
  };
  /* canlı oyunçunun yeri: a = [x, z, istiqamət, hərəkət, no] */
  Sim.state = (p, a, direct) => {
    if (!p || !p.alive || p.act || p.fire) return; const c = p.c; if (hyp(a[0] - c.x, a[1] - c.z) > 4) { S.emit(p, { k: 'tp', x: c.x, z: c.z }); return; }
    c.yaw = a[2]; const an = a[3] | 0; c.an = an === 1 || an === 2 || an === 5 ? an : 0; if (direct) { c.x = a[0]; c.z = a[1]; } else { const q = { x: a[0], z: a[1] }; Nav.push(q); c.tx = q.x; c.tz = q.z; c.tl = .13; }
  };
  Sim.useDemo = s => { S = s; };
  /* 6 simvolla bir nəfər: x, z (2+2), istiqamət, hərəkət */
  const CH = 35, code = v => String.fromCharCode(CH + v);
  Sim.pack = () => { let s = ''; for (const c of S.C) { const x = clamp(Math.round((c.x + 32) * 128), 0, 8190), z = clamp(Math.round((c.z + 32) * 128), 0, 8190); s += code(x % 91) + code(Math.floor(x / 91)) + code(z % 91) + code(Math.floor(z / 91)) + code(Math.round((wrap(c.yaw) + Math.PI) / 6.2832 * 90) % 90) + code(c.an + (c.mark > 0 ? 40 : 0)); } return s; };
  Sim.unpack = s => { const o = [], g = i => s.charCodeAt(i) - CH; for (let i = 0; i + 5 < s.length; i += 6) { const a = g(i + 5); o.push([(g(i) + g(i + 1) * 91) / 128 - 32, (g(i + 2) + g(i + 3) * 91) / 128 - 32, g(i + 4) / 90 * 6.2832 - Math.PI, a % 40, a >= 40 ? 1 : 0]); } return o; };
})();
