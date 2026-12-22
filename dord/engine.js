/* Dördlük — qaydalar və botlar.
   Lövhə: 42 xanalıq massiv (sətir * 7 + sütun, 0-cı sətir yuxarıdadır); -1 boş, 0 qırmızı, 1 sarı. */
(function () {
  'use strict';
  var C = 7, R = 6, N = 42, LINES = [], BY = [], i, r, c;
  for (i = 0; i < N; i++) BY.push([]);
  [[0, 1], [1, 0], [1, 1], [1, -1]].forEach(function (d) {
    for (r = 0; r < R; r++) for (c = 0; c < C; c++) {
      var er = r + d[0] * 3, ec = c + d[1] * 3, L = [];
      if (er >= R || ec >= C || ec < 0) continue;
      for (i = 0; i < 4; i++) L.push((r + d[0] * i) * C + c + d[1] * i);
      L.forEach(function (x) { BY[x].push(LINES.length); });
      LINES.push(L);
    }
  });

  /* Fişkanın düşəcəyi xana; sütun doludursa -1 */
  function drop(b, col) { for (var r = R - 1; r >= 0; r--) if (b[r * C + col] < 0) return r * C + col; return -1; }
  function full(b) { for (var i = 0; i < C; i++) if (b[i] < 0) return false; return true; }
  /* Uduş verən bütün xanalar (bir gediş iki xətti birdən bağlaya bilər) və ya null */
  function winCells(b) {
    var out = [];
    LINES.forEach(function (L) {
      var v = b[L[0]];
      if (v >= 0 && b[L[1]] === v && b[L[2]] === v && b[L[3]] === v) L.forEach(function (x) { if (out.indexOf(x) < 0) out.push(x); });
    });
    return out.length ? out : null;
  }

  /* ---- axtarış: alfa-beta, dərinləşən, yaddaş cədvəli ilə ---- */
  var W = [0, 1, 6, 30, 0], WIN = 10000, SIZE = 1 << 19;
  var cnt = [new Int8Array(LINES.length), new Int8Array(LINES.length)], h = new Int8Array(C), n, score, h1, h2, stopAt, nodes, out, order;
  var Z1 = new Int32Array(N * 2), Z2 = new Int32Array(N * 2), tK, tV, tD, tF, tM;
  for (i = 0; i < N * 2; i++) { Z1[i] = Math.random() * 4294967296 | 0; Z2[i] = Math.random() * 4294967296 | 0; }

  function put(col, p, s) {            // s: 1 qoy, -1 götür
    if (s < 0) h[col]--;
    var cell = (R - 1 - h[col]) * C + col, ls = BY[cell], a = cnt[0], z = cnt[1], me = cnt[p];
    for (var j = 0; j < ls.length; j++) {
      var l = ls[j];
      score -= z[l] ? (a[l] ? 0 : -W[z[l]]) : W[a[l]];
      me[l] += s;
      score += z[l] ? (a[l] ? 0 : -W[z[l]]) : W[a[l]];
    }
    h1 ^= Z1[cell * 2 + p]; h2 ^= Z2[cell * 2 + p];
    if (s > 0) h[col]++;
    n += s;
  }
  function wins(col, p) {
    if (h[col] >= R) return false;
    var ls = BY[(R - 1 - h[col]) * C + col], me = cnt[p];
    for (var j = 0; j < ls.length; j++) if (me[ls[j]] === 3) return true;
    return false;
  }
  function search(p, depth, a, z) {
    if ((++nodes & 1023) === 0 && Date.now() > stopAt) out = true;
    if (out) return 0;
    if (n === N) return 0;
    for (var i = 0; i < C; i++) if (wins(i, p)) return WIN - n - 1;
    if (depth <= 0) return p ? -score : score;
    var k = (h1 >>> 0) % SIZE, tm = -1, a0 = a;
    if (tK[k] === h2 && tF[k]) {
      tm = tM[k];
      if (tD[k] >= depth) {
        var tv = tV[k];
        if (tF[k] === 1 || (tF[k] === 2 && tv >= z) || (tF[k] === 3 && tv <= a)) return tv;
      }
    }
    var best = -99999, bm = -1;
    for (i = -1; i < C; i++) {
      var col = i < 0 ? tm : order[i];
      if (col < 0 || h[col] >= R || (i >= 0 && col === tm)) continue;
      put(col, p, 1); var v = -search(1 - p, depth - 1, -z, -a); put(col, p, -1);
      if (out) return 0;
      if (v > best) { best = v; bm = col; if (v > a) a = v; if (a >= z) break; }
    }
    tK[k] = h2; tV[k] = best; tD[k] = depth; tM[k] = bm; tF[k] = best >= z ? 2 : best <= a0 ? 3 : 1;
    return best;
  }
  function load(b) {
    if (!tK) { tK = new Int32Array(SIZE); tV = new Int16Array(SIZE); tD = new Int8Array(SIZE); tF = new Int8Array(SIZE); tM = new Int8Array(SIZE); }
    tF.fill(0); cnt[0].fill(0); cnt[1].fill(0); h.fill(0); n = score = h1 = h2 = nodes = 0; out = false;
    for (var r = R - 1; r >= 0; r--) for (var c = 0; c < C; c++) if (b[r * C + c] >= 0) put(c, b[r * C + c], 1);
    var f = function (x, y) { return Math.random() < .5 ? [x, y] : [y, x]; };
    order = [3].concat(f(2, 4), f(1, 5), f(0, 6));
  }
  /* noise > 0 olanda hər sütun ayrıca qiymətləndirilir və qiymətə təsadüf qatılır */
  function think(b, p, maxDepth, ms, noise) {
    load(b); stopAt = Date.now() + ms;
    var free = order.filter(function (c) { return h[c] < R; }), pick = free[0];
    for (var q = 0; q < free.length; q++) if (wins(free[q], p)) return free[q];
    for (var d = noise ? maxDepth : 1; d <= Math.min(maxDepth, N - n); d++) {
      var best = -99999, bm = -1;
      for (q = 0; q < free.length; q++) {
        put(free[q], p, 1);
        var v = -search(1 - p, d - 1, -99999, noise ? 99999 : -best);
        put(free[q], p, -1);
        if (out) return pick;
        if (noise) v += (Math.random() - .5) * noise;
        if (v > best) { best = v; bm = free[q]; }
      }
      pick = bm; free.splice(free.indexOf(bm), 1); free.unshift(bm);
      if (Math.abs(best) > WIN - 100) break;      // nəticə artıq məlumdur
    }
    return pick;
  }
  function easy(b, p) {
    load(b);
    var free = order.filter(function (c) { return h[c] < R; }), i;
    for (i = 0; i < free.length; i++) if (wins(free[i], p)) return free[i];
    if (Math.random() < .65) for (i = 0; i < free.length; i++) if (wins(free[i], 1 - p)) return free[i];
    var bag = []; free.forEach(function (c) { for (var k = 0; k < 4 - Math.abs(3 - c); k++) bag.push(c); });
    return bag[Math.floor(Math.random() * bag.length)];
  }
  /* level: 0 Asan, 1 Orta (3-4 gediş irəli, bəzən səhv edir), 2 Çətin (vaxtın çatdığı qədər dərin) */
  function bot(b, p, level, ms) {
    if (level === 0) return easy(b, p);
    if (level === 1) { var left = b.filter(function (x) { return x < 0; }).length; return think(b, p, Math.min(4, left), 5000, 14); }
    return think(b, p, N, ms || 450, 0);
  }
  window.DORD = { C: C, R: R, N: N, LINES: LINES, drop: drop, full: full, winCells: winCells, bot: bot, stats: function () { return nodes; } };
})();
