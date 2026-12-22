/* Qutunu Bağla (Shut the Box) — qaydalar və botlar.
   Açıq daşlar 9 bitlik maskadır: 1-ci bit = 1 rəqəmi … 9-cu bit = 9 rəqəmi. */
(function () {
  'use strict';
  var FULL = 511, HIGH = 448 /* 7, 8, 9 */, SUM = [], CNT = [];
  for (var m = 0; m < 512; m++) { var s = 0, c = 0; for (var i = 0; i < 9; i++) if (m >> i & 1) { s += i + 1; c++; } SUM.push(s); CNT.push(c); }

  function nums(m) { var r = []; for (var i = 0; i < 9; i++) if (m >> i & 1) r.push(i + 1); return r; }
  /* Açıq daşlardan cəmi total olan bütün dəstlər */
  function combos(open, total) { var r = []; for (var x = open; x; x = (x - 1) & open) if (SUM[x] === total) r.push(x); return r; }
  /* 7, 8 və 9 bağlıdırsa, bir zər atmaq da olar */
  function diceOptions(open) { return open & HIGH ? [2] : [1, 2]; }
  function odds(n) { var p = {}, a, b; if (n === 1) for (a = 1; a < 7; a++) p[a] = 1 / 6; else for (a = 1; a < 7; a++) for (b = 1; b < 7; b++) p[a + b] = (p[a + b] || 0) + 1 / 36; return p; }
  var ODDS = { 1: odds(1), 2: odds(2) };

  /* Ən yaxşı oyun: hər vəziyyətin dəyəri. target — rəqibin yekunu (null: hələ bəlli deyil) */
  var cache = {};
  function util(score, target) { return target === null ? -score : score === 0 ? 2 : score < target ? 1 : score === target ? .5 : 0; }
  function solve(target) {
    if (cache[target]) return cache[target];
    var V = [util(0, target)], D = [2];
    for (var m = 1; m < 512; m++) {
      var best = -1e9, bd = 2;
      diceOptions(m).forEach(function (n) {
        var e = 0;
        for (var t in ODDS[n]) {
          var v = -1e9; combos(m, +t).forEach(function (x) { if (V[m ^ x] > v) v = V[m ^ x]; });
          e += ODDS[n][t] * (v === -1e9 ? util(SUM[m], target) : v);
        }
        if (e > best + 1e-12) { best = e; bd = n; }
      });
      V.push(best); D.push(bd);
    }
    return cache[target] = { V: V, D: D };
  }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }

  /* level: 0 asan, 1 orta, 2 çətin */
  function botDice(open, level, target) {
    var o = diceOptions(open); if (o.length === 1) return 2;
    return level === 2 ? solve(target).D[open] : level === 1 ? (SUM[open] <= 6 ? 1 : 2) : pick(o);
  }
  function botPick(open, total, level, target) {
    var c = combos(open, total); if (!c.length) return 0;
    if (level === 0 || (level === 1 && Math.random() < .2)) return pick(c);
    if (level === 1) return c.sort(function (a, b) { return CNT[a] - CNT[b] || b - a; })[0];
    var V = solve(target).V; return c.reduce(function (a, b) { return V[open ^ b] > V[open ^ a] ? b : a; });
  }
  window.QUTU = { FULL: FULL, SUM: SUM, nums: nums, combos: combos, diceOptions: diceOptions, solve: solve, botDice: botDice, botPick: botPick, NEED: 3, MAX: 7 };
})();
