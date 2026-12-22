/* Üçbucaq Zənciri (Chain Triangle Chess / Triggle) — oyun qaydaları (ekran və şəbəkədən asılı deyil).
   Lövhə: hər tərəfində 4 dirək olan altıbucaqlı — 37 dirək, 90 parça, 54 üçbucaq, 48 rezin yeri.
   Rezin düz xətt üzrə düz 4 dirəyi tutur, yəni 3 qonşu parçanı örtür. */
(function (root) {
  'use strict';
  const R = 3, SPAN = 4, PIECES = 21, DIRS = [[1, 0], [0, 1], [1, -1]];
  const PEGS = [], PI = {}, SEGS = [], SI = {}, BANDS = [], TRIS = [];
  for (let r = -R; r <= R; r++) for (let q = -R; q <= R; q++) if (Math.abs(q + r) <= R) { PI[q + ',' + r] = PEGS.length; PEGS.push([q, r]); }
  const at = (q, r) => { const i = PI[q + ',' + r]; return i === undefined ? -1 : i; };
  const seg = (a, b) => SI[Math.min(a, b) + '-' + Math.max(a, b)];
  PEGS.forEach(([q, r], a) => DIRS.forEach(d => { const b = at(q + d[0], r + d[1]); if (b >= 0) { SI[Math.min(a, b) + '-' + Math.max(a, b)] = SEGS.length; SEGS.push([a, b]); } }));
  DIRS.forEach((d, k) => PEGS.forEach(([q, r]) => {
    const p = Array.from({ length: SPAN }, (_, j) => at(q + d[0] * j, r + d[1] * j)); if (p.includes(-1)) return;
    BANDS.push({ d: k, p, s: [0, 1, 2].map(j => seg(p[j], p[j + 1])) });
  }));
  for (let r = -R - 1; r <= R; r++) for (let q = -R - 1; q <= R; q++) [[[0, 0], [1, 0], [0, 1]], [[1, 0], [0, 1], [1, 1]]].forEach((c, up) => {
    const p = c.map(o => at(q + o[0], r + o[1])); if (!p.includes(-1)) TRIS.push({ p, s: [seg(p[0], p[1]), seg(p[0], p[2]), seg(p[1], p[2])], up: !!up });
  });
  const SEGT = SEGS.map((_, s) => TRIS.map((t, i) => t.s.includes(s) ? i : -1).filter(i => i >= 0));   // parçaya söykənən üçbucaqlar
  const xy = i => { const [q, r] = PEGS[i]; return [q + r / 2, r * Math.sqrt(3) / 2]; };

  function rnd(n) {                                           // 0..n-1, bərabər ehtimalla
    const a = new Uint32Array(1), lim = Math.floor(4294967296 / n) * n;
    do crypto.getRandomValues(a); while (a[0] >= lim);
    return a[0] % n;
  }

  /* ---------- lövhənin iş nüsxəsi: örtülmüş parçalar, tutulmuş dirəklər, üçbucaqların hazır tərəfləri ---------- */
  function board(bands) {
    const w = { cov: new Uint8Array(SEGS.length), peg: new Uint8Array(PEGS.length), side: new Uint8Array(TRIS.length), n: 0 };
    bands.forEach(b => lay(w, b)); return w;
  }
  function lay(w, b) {                                        // rezini çəkir, yeni bağlanan üçbucaqları qaytarır
    const done = [], B = BANDS[b]; w.n++;
    for (const p of B.p) w.peg[p]++;
    for (const s of B.s) if (++w.cov[s] === 1) for (const t of SEGT[s]) if (++w.side[t] === 3) done.push(t);
    return done;
  }
  function lift(w, b) {
    const B = BANDS[b]; w.n--;
    for (const p of B.p) w.peg[p]--;
    for (const s of B.s) if (--w.cov[s] === 0) for (const t of SEGT[s]) w.side[t]--;
  }
  /* Rezin ən azı bir çəkilmiş rezinə toxunmalı və öz xəttində ən azı bir yeni parça örtməlidir. İlk rezin sərbəstdir. */
  function fits(w, b) {
    const B = BANDS[b]; if (w.cov[B.s[0]] && w.cov[B.s[1]] && w.cov[B.s[2]]) return false;
    return !w.n || !!(w.peg[B.p[0]] || w.peg[B.p[1]] || w.peg[B.p[2]] || w.peg[B.p[3]]);
  }
  const legal = w => BANDS.map((_, b) => b).filter(b => fits(w, b));
  const moves = g => legal(board(g.bands.map(x => x[0])));    // g.bands: [[rezin, oyunçu], ...]
  const closes = (g, b) => lay(board(g.bands.map(x => x[0])), b);

  /* opt: { free: rezin limitsizdir; level: 0..2 }. Qutudakı say: iki nəfərə 10, üç-dörd nəfərə 12 rezin. */
  const SEATS = { 2: [0, 2], 3: [0, 1, 2], 4: [0, 1, 2, 3] };
  function newGame(players, opt) {
    const cs = SEATS[players.length], left = opt.free ? -1 : players.length === 2 ? 10 : 12;
    return {
      mid: Array.from({ length: 10 }, () => rnd(36).toString(36)).join(''), seq: 1, n: 0, phase: 'move', turn: rnd(players.length),
      free: !!opt.free, level: Math.max(0, Math.min(2, opt.level | 0)), tops: [], end: '', bands: [], own: TRIS.map(() => -1), log: [],
      players: players.map((p, i) => ({ id: p.id, name: p.name, bot: !!p.bot, c: cs[i], pts: 0, left, off: 0, idle: 0, out: false }))
    };
  }
  const live = g => g.players.map((_, k) => k).filter(k => !g.players[k].out);
  function finish(g, why) {
    const L = live(g), mx = Math.max(...L.map(i => g.players[i].pts)); g.phase = 'over'; g.end = why;
    g.tops = L.filter(i => g.players[i].pts === mx); g.seq++;
  }
  function next(g) {                                          // rezini qalan növbəti oyunçu
    for (let k = 1; k <= g.players.length; k++) { const j = (g.turn + k) % g.players.length, p = g.players[j]; if (!p.out && p.left !== 0) { g.turn = j; return; } }
    finish(g, 'bands');
  }
  function put(g, i, b) {
    if (g.phase !== 'move' || g.turn !== i) return 'İndi növbə sizdə deyil';
    if (!BANDS[b]) return 'Belə rezin yeri yoxdur';
    const w = board(g.bands.map(x => x[0])); if (!fits(w, b)) return 'Bu rezini bura çəkmək olmaz';
    const p = g.players[i], t = lay(w, b).slice(0, PIECES - p.pts);   // 21 fişkadan artıq qoymaq olmaz
    g.bands.push([b, i]); t.forEach(x => { g.own[x] = i; }); p.pts += t.length; if (p.left > 0) p.left--;
    g.log.push({ n: ++g.n, i, b, t }); if (g.log.length > 8) g.log.shift(); g.seq++;
    if (p.pts >= PIECES) finish(g, 'pieces'); else if (w.side.every(x => x === 3)) finish(g, 'full'); else next(g);
    return '';
  }
  /* Oyunçu çıxdı: fişkaları lövhədə qalır. Bir nəfər qalıbsa, o qalib gəlir. */
  function quit(g, i) {
    const p = g.players[i]; if (!p || p.out || g.phase === 'over') return;
    p.out = true; g.seq++;
    if (live(g).length === 1) finish(g, 'walk'); else if (g.turn === i) next(g);
  }

  /* ---------- bot ----------
     0: çox vaxt təsadüfi; 1: bu gedişdə ən çox üçbucağı götürür; 2: bir neçə gediş qabağı hesablayır */
  function pick(g, i, level, ms) {
    const L = level === undefined ? g.level : level, w = board(g.bands.map(x => x[0])), all = legal(w); if (!all.length) return -1;
    for (let k = all.length - 1; k > 0; k--) { const j = rnd(k + 1); [all[k], all[j]] = [all[j], all[k]]; }
    if (!w.n || (L === 0 && rnd(100) < 60)) return all[0];
    const gain = b => { const n = lay(w, b).length; lift(w, b); return n; };
    if (L < 2) return all.map(b => [b, gain(b)]).sort((a, b) => b[1] - a[1])[0][0];
    const N = g.players.length, pts = g.players.map(p => p.pts), left = g.players.map(p => p.left), stop = Date.now() + (ms || 260); let cnt = 0, late = false;
    const after = t => { for (let k = 1; k <= N; k++) { const j = (t + k) % N; if (!g.players[j].out && left[j] !== 0) return j; } return -1; };
    function step(t, b, d, al, be) {                          // t oyunçusunun b gedişinin dəyəri (bizim baxışımızdan)
      const s = t === i ? 1 : -1, k = Math.min(lay(w, b).length, PIECES - pts[t]); let v = s * k;
      pts[t] += k; if (left[t] > 0) left[t]--;
      if (pts[t] >= PIECES) v += s * 60; else if (d > 1) { const u = after(t); if (u >= 0) v += best(u, d - 1, al - v, be - v); }
      if (left[t] >= 0) left[t]++; pts[t] -= k; lift(w, b); return v;
    }
    function best(t, d, al, be) {
      if (!(++cnt & 255) && Date.now() > stop) late = true; if (late) return 0;
      const ml = []; for (let b = 0; b < BANDS.length; b++) if (fits(w, b)) ml.push([b, gain(b)]); if (!ml.length) return 0;
      ml.sort((a, b) => b[1] - a[1]); let v = t === i ? -1e9 : 1e9;
      for (const m of ml) {
        const x = step(t, m[0], d, al, be);
        if (t === i) { if (x > v) v = x; if (v > al) al = v; } else { if (x < v) v = x; if (v < be) be = v; }
        if (al >= be || late) break;
      }
      return v;
    }
    let order = all.map(b => [b, gain(b)]).sort((a, b) => b[1] - a[1]), res = order[0][0];
    for (let d = 2; d <= 12; d++) {
      let al = -1e9; const sc = [];
      for (const [b] of order) { const v = step(i, b, d, al, 1e9); if (late) break; sc.push([b, v]); if (v > al) al = v; }
      if (late) break;
      let top = sc[0]; for (const x of sc) if (x[1] > top[1]) top = x;
      res = top[0]; order = [top, ...sc.filter(x => x !== top)];
    }
    return res;
  }

  function view(g, i) {
    return {
      mid: g.mid, seq: g.seq, n: g.n, phase: g.phase, turn: g.turn, free: g.free, tops: g.tops.slice(), end: g.end, mi: i,
      bands: g.bands.map(x => x.slice()), own: g.own.slice(), log: g.log.slice(),
      players: g.players.map(p => ({ name: p.name, bot: p.bot, c: p.c, pts: p.pts, left: p.left, off: p.off ? 1 : 0, out: p.out }))
    };
  }
  root.UB = { newGame, put, quit, pick, view, moves, closes, xy, PEGS, SEGS, BANDS, TRIS, PIECES };
})(typeof window !== 'undefined' ? window : globalThis);
