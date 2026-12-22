/* X/0 — qaydalar və botlar. Lövhə: massiv, -1 boş, 0 = X, 1 = 0. */
(function () {
  'use strict';
  var BOARDS = {
    3:  { n: 3,  k: 3, need: 3, max: 7 },   // 3 qələbəyədək, ən çoxu 7 raund
    10: { n: 10, k: 5, need: 2, max: 5 }    // 2 qələbəyədək, ən çoxu 5 raund
  };
  var cache = {};
  /* Uduş verən bütün xətlər və hər xananın aid olduğu xətlər */
  function geo(n) {
    if (cache[n]) return cache[n];
    var k = BOARDS[n].k, lines = [], by = [], i, r, c;
    for (i = 0; i < n * n; i++) by.push([]);
    [[0, 1], [1, 0], [1, 1], [1, -1]].forEach(function (d) {
      for (r = 0; r < n; r++) for (c = 0; c < n; c++) {
        var er = r + d[0] * (k - 1), ec = c + d[1] * (k - 1);
        if (er >= n || ec >= n || ec < 0) continue;
        var L = [];
        for (i = 0; i < k; i++) L.push((r + d[0] * i) * n + c + d[1] * i);
        L.forEach(function (x) { by[x].push(lines.length); });
        lines.push(L);
      }
    });
    return cache[n] = { n: n, k: k, lines: lines, by: by };
  }
  function winLine(b, n) {
    var g = geo(n);
    for (var i = 0; i < g.lines.length; i++) {
      var L = g.lines[i], v = b[L[0]];
      if (v < 0) continue;
      for (var j = 1; j < L.length && b[L[j]] === v; j++);
      if (j === L.length) return L;
    }
    return null;
  }
  function empties(b) { var r = []; for (var i = 0; i < b.length; i++) if (b[i] < 0) r.push(i); return r; }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  /* p bir gedişlə qazana bilərmi — həmin xanalar */
  function wins(b, n, p) {
    var g = geo(n), out = [];
    g.lines.forEach(function (L) {
      var own = 0, e = -1;
      for (var j = 0; j < L.length; j++) { if (b[L[j]] === p) own++; else if (b[L[j]] < 0) e = L[j]; }
      if (own === g.k - 1 && e >= 0 && out.indexOf(e) < 0) out.push(e);
    });
    return out;
  }

  /* ---- 3×3: tam hesablama ---- */
  function solve(b, p, depth) {
    if (winLine(b, 3)) return depth - 10;           // əvvəlki gediş udub
    var e = empties(b); if (!e.length) return 0;
    var best = -99;
    for (var i = 0; i < e.length; i++) { b[e[i]] = p; var v = -solve(b, 1 - p, depth + 1); b[e[i]] = -1; if (v > best) best = v; }
    return best;
  }
  function perfect3(b, p) {
    var e = empties(b);
    if (e.length === 9) return pick([0, 2, 4, 6, 8]);
    var best = -99, m = [];
    e.forEach(function (i) { b[i] = p; var v = -solve(b, 1 - p, 1); b[i] = -1; if (v > best) { best = v; m = [i]; } else if (v === best) m.push(i); });
    return pick(m);
  }
  function bot3(b, p, level) {
    var w = wins(b, 3, p), t = wins(b, 3, 1 - p), R = Math.random;
    if (level === 2) return perfect3(b, p);
    if (w.length && R() < (level ? 1 : .6)) return pick(w);
    if (t.length && R() < (level ? .92 : .35)) return pick(t);
    return level && R() < .45 ? perfect3(b, p) : pick(empties(b));
  }

  /* ---- böyük lövhə: xəttlərin çəkisi + hədə axtarışı ---- */
  var ATT = [1, 10, 100, 1100, 1e5], DEF = [1, 8, 80, 900, 2e4], VAL = [0, 1, 10, 120, 1400, 0];
  function cells(b, n, p) {
    var g = geo(n), s = new Float64Array(b.length), c = (n - 1) / 2;
    g.lines.forEach(function (L) {
      var a = 0, o = 0, j;
      for (j = 0; j < L.length; j++) { if (b[L[j]] === p) a++; else if (b[L[j]] >= 0) o++; }
      if (a && o) return;
      var w = o ? DEF[o] : ATT[a];
      for (j = 0; j < L.length; j++) if (b[L[j]] < 0) s[L[j]] += w;
    });
    var out = empties(b).map(function (i) { return { i: i, s: s[i] - .1 * (Math.abs(Math.floor(i / n) - c) + Math.abs(i % n - c)) }; });
    return out.sort(function (x, y) { return y.s - x.s; });
  }
  function evalB(b, n, p) {
    var v = 0;
    geo(n).lines.forEach(function (L) {
      var a = 0, o = 0;
      for (var j = 0; j < L.length; j++) { if (b[L[j]] === p) a++; else if (b[L[j]] >= 0) o++; }
      if (a && !o) v += VAL[a] * 1.15; else if (o && !a) v -= VAL[o];
    });
    return v;
  }
  function search(b, n, p, d, al, be, root) {
    if (wins(b, n, p).length) return root ? { i: wins(b, n, p)[0], v: 1e6 + d } : 1e6 + d;
    var t = wins(b, n, 1 - p), c;
    if (t.length > 1 && !root) return -1e6 - d;
    if (t.length) c = [{ i: t[0] }];
    else {
      if (d <= 0) return evalB(b, n, p);
      c = cells(b, n, p).slice(0, root ? 10 : 7);
    }
    if (!c.length) return 0;
    var bi = c[0].i;
    for (var i = 0; i < c.length; i++) {
      b[c[i].i] = p; var v = -search(b, n, 1 - p, d - 1, -be, -al, false); b[c[i].i] = -1;
      if (v > al) { al = v; bi = c[i].i; }
      if (al >= be) break;
    }
    return root ? { i: bi, v: al } : al;
  }
  function botN(b, n, p, level) {
    var e = empties(b), c;
    if (e.length === b.length) { var h = n >> 1; return (h - Math.floor(Math.random() * 2)) * n + h - Math.floor(Math.random() * 2); }
    if (level === 2) return search(b, n, p, 4, -1e9, 1e9, true).i;
    c = cells(b, n, p);
    if (level === 1) { var top = c.filter(function (x) { return x.s >= c[0].s - Math.abs(c[0].s) * .07; }); return pick(top).i; }
    if (wins(b, n, p).length && Math.random() < .8) return wins(b, n, p)[0];
    return pick(c.slice(0, 7)).i;
  }
  window.XO = {
    BOARDS: BOARDS, winLine: winLine, empties: empties,
    /* level: 0 asan, 1 orta, 2 çətin */
    bot: function (board, n, p, level) { var b = board.slice(); return n === 3 ? bot3(b, p, level) : botN(b, n, p, level); }
  };
})();
