/* Sudoku — qaydalar, tapmaca hazırlanması və məntiqi həll (interfeysdən asılı deyil).
   Lövhə: 81 ədədlik massiv, 0 — boş xana. Namizədlər bit maskasıdır: v rəqəmi → 1 << (v - 1).
   Tapmaca yalnız aşağıdakı məntiqi üsullarla axıra qədər həll olunursa qəbul edilir. Bu üsullar
   heç bir həlli itirmir, ona görə belə tapmacanın həlli həm təkdir, həm də təxmin tələb etmir. */
(function (root) {
  'use strict';
  const ALL = 511, R = i => i / 9 | 0, C = i => i % 9, B = i => (R(i) / 3 | 0) * 3 + (C(i) / 3 | 0);
  const N = [...Array(9).keys()], CELLS = [...Array(81).keys()];
  const UNITS = [R, C, B].flatMap(f => N.map(k => CELLS.filter(i => f(i) === k)));      // 0-8 sətir, 9-17 sütun, 18-26 blok
  const PEERS = CELLS.map(i => CELLS.filter(j => j !== i && (R(i) === R(j) || C(i) === C(j) || B(i) === B(j))));
  const SEES = PEERS.map(p => new Set(p));
  const bit = v => 1 << (v - 1);
  const POP = Array.from({ length: 512 }, (_, m) => { let n = 0; for (; m; m &= m - 1) n++; return n; });
  const digits = m => N.map(k => k + 1).filter(v => m & bit(v));
  const low = m => 32 - Math.clz32(m & -m);
  const comb = (a, k) => k === 0 ? [[]] : a.flatMap((x, i) => comb(a.slice(i + 1), k - 1).map(r => [x, ...r]));

  /* ---------- qaydalar ---------- */
  const conflicts = b => { const s = new Set(); CELLS.forEach(i => { if (b[i] && PEERS[i].some(j => b[j] === b[i])) s.add(i); }); return s; };
  const solved = b => b.every(Boolean) && !conflicts(b).size;
  const marks = b => CELLS.map(i => b[i] ? 0 : PEERS[i].reduce((m, j) => b[j] ? m & ~bit(b[j]) : m, ALL));

  /* Bütün həllər (ən çoxu limit qədər) */
  function solve(b, limit = 2, rnd) {
    const out = [], w = b.slice(), u = new Array(27).fill(0);
    for (const i of CELLS) if (w[i]) { const m = bit(w[i]); if ((u[R(i)] | u[9 + C(i)] | u[18 + B(i)]) & m) return out; u[R(i)] |= m; u[9 + C(i)] |= m; u[18 + B(i)] |= m; }
    (function go() {
      let at = -1, am = 0, n = 10;
      for (let i = 0; i < 81 && n > 1; i++) if (!w[i]) { const m = ALL & ~(u[R(i)] | u[9 + C(i)] | u[18 + B(i)]); if (POP[m] < n) { n = POP[m]; at = i; am = m; } }
      if (at < 0) { out.push(w.slice()); return out.length >= limit; }
      const d = digits(am); if (rnd) mix(d, rnd);
      for (const v of d) {
        const m = bit(v), a = R(at), c = 9 + C(at), k = 18 + B(at);
        w[at] = v; u[a] |= m; u[c] |= m; u[k] |= m;
        if (go()) return true;
        w[at] = 0; u[a] &= ~m; u[c] &= ~m; u[k] &= ~m;
      }
      return false;
    })();
    return out;
  }

  /* ---------- məntiqi üsullar ----------
     Hər üsul tapılan bütün addımları qaytarır: { t, cells, d (rəqəmlərin maskası), u, set: [xana, rəqəm] və ya cut: [[xana, maska]] } */
  const cutOf = (c, list, m) => list.filter(i => c[i] & m).map(i => [i, c[i] & m]);
  const push = (o, s) => { if (s.set || s.cut.length) o.push(s); };
  function hidden1(c, from, to) {
    const o = [];
    for (let u = from; u < to; u++) { let one = 0, more = 0; for (const i of UNITS[u]) { more |= one & c[i]; one |= c[i]; } for (const v of digits(one & ~more)) { const i = UNITS[u].find(i => c[i] & bit(v)); o.push({ t: 'hidden1', cells: [i], d: bit(v), u, set: [i, v] }); } }
    return o;
  }
  const naked1 = c => CELLS.filter(i => POP[c[i]] === 1).map(i => ({ t: 'naked1', cells: [i], d: c[i], set: [i, low(c[i])] }));
  function locked(c) {                                    // blok ↔ sətir / sütun kəsişməsi
    const o = [];
    for (let k = 18; k < 27; k++) for (let l = 0; l < 18; l++) {
      const both = UNITS[k].filter(i => UNITS[l].includes(i)); if (!both.length) continue;
      for (const [u, w] of [[k, l], [l, k]]) {
        const m = both.reduce((a, i) => a | c[i], 0) & ~UNITS[u].reduce((a, i) => both.includes(i) ? a : a | c[i], 0);
        for (const v of digits(m)) push(o, { t: 'locked', cells: both.filter(i => c[i] & bit(v)), d: bit(v), u, w, cut: cutOf(c, UNITS[w].filter(i => !both.includes(i)), bit(v)) });
      }
    }
    return o;
  }
  const nakedN = k => c => {
    const o = [];
    UNITS.forEach((U, u) => { for (const s of comb(U.filter(i => c[i] && POP[c[i]] <= k), k)) { const m = s.reduce((a, i) => a | c[i], 0); if (POP[m] === k) push(o, { t: 'naked' + k, cells: s, d: m, u, cut: cutOf(c, U.filter(i => !s.includes(i)), m) }); } });
    return o;
  };
  const hiddenN = k => c => {
    const o = [];
    UNITS.forEach((U, u) => {
      const at = N.map(d => U.filter(i => c[i] & 1 << d));
      for (const s of comb(N.filter(d => at[d].length > 1 && at[d].length <= k), k)) {
        const cells = U.filter(i => s.some(d => c[i] & 1 << d)); if (cells.length !== k) continue;
        const m = s.reduce((a, d) => a | 1 << d, 0); push(o, { t: 'hidden' + k, cells, d: m, u, cut: cutOf(c, cells, ALL & ~m) });
      }
    });
    return o;
  };
  const fish = k => c => {                                // k = 2: X-qanad, k = 3: qılıncbalığı
    const o = [];
    for (const row of [true, false]) for (let d = 0; d < 9; d++) {
      const base = row ? 0 : 9, cross = row ? 9 : 0, F = row ? C : R;
      const at = N.map(l => UNITS[base + l].filter(i => c[i] & 1 << d));
      for (const s of comb(N.filter(l => at[l].length > 1 && at[l].length <= k), k)) {
        const cells = s.flatMap(l => at[l]), x = [...new Set(cells.map(F))].sort(); if (x.length !== k) continue;
        push(o, { t: 'fish' + k, cells, d: 1 << d, row, lines: s, x, cut: cutOf(c, x.flatMap(q => UNITS[cross + q]).filter(i => !cells.includes(i)), 1 << d) });
      }
    }
    return o;
  };
  function wing(c) {                                      // XY-qanad
    const o = [], two = CELLS.filter(i => POP[c[i]] === 2);
    for (const p of two) for (const [a, b] of comb(two.filter(i => SEES[p].has(i) && POP[c[i] & c[p]] === 1), 2)) {
      const z = c[a] & c[b] & ~c[p]; if (!z || (c[a] & c[p]) === (c[b] & c[p])) continue;
      push(o, { t: 'wing', cells: [p, a, b], d: z, cut: cutOf(c, PEERS[a].filter(i => SEES[b].has(i) && i !== p), z) });
    }
    return o;
  }
  /* [ad, hansı pillədən, axtarış]. Pillə 0: tək namizəd və ya bir yer; 2: cütlər və kəsişmələr; 3: qanadlar və balıqlar */
  const HOW = [
    ['hidden1', 0, c => hidden1(c, 18, 27)], ['hidden1', 0, c => hidden1(c, 0, 18)], ['naked1', 0, naked1],
    ['locked', 2, locked], ['naked2', 2, nakedN(2)], ['hidden2', 2, hiddenN(2)], ['naked3', 2, nakedN(3)],
    ['fish2', 3, fish(2)], ['wing', 3, wing], ['hidden3', 3, hiddenN(3)], ['fish3', 3, fish(3)], ['naked4', 3, nakedN(4)]
  ];
  function put(b, c, i, v) { b[i] = v; c[i] = 0; for (const j of PEERS[i]) c[j] &= ~bit(v); }
  const cut = (c, s) => s.cut.forEach(([i, m]) => { c[i] &= ~m; });

  /* Lövhəni ən çoxu max pilləsinin üsulları ilə həll edir. Lazım olan ən yüksək pilləni, alınmasa -1 qaytarır */
  function grade(src, max = 3) {
    const b = src.slice(), c = marks(b); let top = 0;
    for (;;) {
      if (b.every(Boolean)) return conflicts(b).size ? -1 : top;
      let hit = false;
      for (const [, lv, f] of HOW) {
        if (lv > max) break;
        const s = f(c); if (!s.length) continue;
        hit = true; top = Math.max(top, lv);
        if (lv) cut(c, s[0]); else for (const x of s) if (!b[x.set[0]] && c[x.set[0]] & bit(x.set[1])) put(b, c, ...x.set);
        break;
      }
      if (!hit) return -1;
    }
  }

  /* Növbəti rəqəm və ona aparan addımlar. Lövhədə səhv olmamalıdır. Lazımsız addımlar atılır */
  const same = (a, b) => a.t === b.t && a.d === b.d && a.u === b.u && a.w === b.w && a.cells.join() === b.cells.join();
  const find = (c, s) => { for (const [t, , f] of HOW) if (t === s.t) { const r = f(c).find(x => same(x, s)); if (r) return r; } return null; };
  function hint(b) {
    const c0 = marks(b), c = c0.slice(), pre = [];
    for (;;) {
      let s = null; for (const [, , f] of HOW) { s = f(c)[0]; if (s) break; }
      if (!s) return null;
      if (s.cut) { pre.push(s); cut(c, s); continue; }
      let keep = pre;
      for (let k = pre.length - 1; k >= 0; k--) {
        const less = keep.filter(x => x !== pre[k]), q = c0.slice();
        if (less.every(x => { const r = find(q, x); if (r) cut(q, r); return r; }) && find(q, s)) keep = less;
      }
      return { cell: s.set[0], v: s.set[1], steps: [...keep, s] };
    }
  }

  /* ---------- tapmacanın hazırlanması ---------- */
  function mix(a, rnd) { for (let i = a.length - 1; i > 0; i--) { const j = rnd() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; }
  /* Çətinlik: 0 asan, 1 orta, 2 çətin, 3 ekspert. min — verilən rəqəmlərin ən az sayı, need — mütləq lazım olan pillə */
  const LEVELS = [{ min: 40, need: 0 }, { min: 30, need: 0 }, { min: 24, need: 2 }, { min: 22, need: 3 }];
  function make(level, rnd = Math.random) {
    const L = LEVELS[level];
    for (;;) {
      const g = solve(new Array(81).fill(0), 1, rnd)[0]; let n = 81;
      for (const i of mix([...Array(41).keys()], rnd)) {  // ənənəvi simmetriya: xana mərkəzə görə əksi ilə birlikdə silinir
        const j = 80 - i, k = i === j ? 1 : 2; if (n - k < L.min) continue;
        const a = g[i], z = g[j]; g[i] = g[j] = 0;
        if (grade(g, L.need) < 0) { g[i] = a; g[j] = z; } else n -= k;
      }
      if (n <= L.min + (level < 2 ? 2 : 12) && grade(g, L.need) === L.need) return g;
    }
  }
  root.SUDOKU = { R, C, B, UNITS, PEERS, bit, digits, conflicts, solved, marks, solve, grade, hint, make, LEVELS };
})(typeof window === 'undefined' ? globalThis : window);
