/* Ludo — oyun qaydaları (ekran və şəbəkədən asılı deyil).
   Ortaq yol 52 xanadır, hər rəngin 5 xanalıq ev yolu və finişi var.
   Fişkanın yeri onun öz gedişi ilə ölçülür: -1 həyət, 0 çıxış xanası, 0..50 ortaq yol, 51..55 ev yolu, 56 finiş. */
(function (root) {
  'use strict';
  const LEN = 52, LANE = 51, END = 56, SAFE = [0, 8, 13, 21, 26, 34, 39, 47];    // çıxış xanaları və ulduzlar
  function rnd(n) {                                           // 0..n-1, bərabər ehtimalla
    const a = new Uint32Array(1), lim = Math.floor(4294967296 / n) * n;
    do crypto.getRandomValues(a); while (a[0] >= lim);
    return a[0] % n;
  }
  const abs = (c, p) => p < 0 || p >= LANE ? -1 : (c * 13 + p) % LEN;            // ortaq yoldakı xana
  const isSafe = a => SAFE.includes(a);
  const SEATS = { 2: [0, 2], 3: [0, 1, 2], 4: [0, 1, 2, 3] };                    // iki nəfər üz-üzə oturur

  /* opt: { fast: 2 fişka, biri artıq yolda; block: qoşa fişka yolu bağlayır; level: 0..2 } */
  function newGame(players, opt) {
    const k = opt.fast ? 2 : 4, cs = SEATS[players.length];
    return {
      mid: Array.from({ length: 10 }, () => rnd(36).toString(36)).join(''), seq: 1, n: 0, phase: 'roll', turn: rnd(players.length), die: 0, sixes: 0,
      fast: !!opt.fast, block: !!opt.block, level: Math.max(0, Math.min(2, opt.level | 0)), win: -1, walk: false, log: [],
      players: players.map((p, i) => ({ id: p.id, name: p.name, bot: !!p.bot, c: cs[i], tok: Array.from({ length: k }, (_, j) => opt.fast && !j ? 0 : -1), caps: 0, off: 0, idle: 0, out: false }))
    };
  }
  function ev(g, e) { e.n = ++g.n; g.log.push(e); if (g.log.length > 12) g.log.shift(); g.seq++; }
  /* Rəqibin adi xanadakı qoşa fişkası: nə vurulur, nə də üstündən keçilir */
  function blocked(g, i, a) {
    if (!g.block || a < 0 || isSafe(a)) return false;
    return g.players.some((q, j) => j !== i && !q.out && q.tok.filter(x => abs(q.c, x) === a).length > 1);
  }
  function target(g, i, t, d) {                               // fişkanın düşəcəyi yer, gediş yoxdursa -1
    const p = g.players[i], x = p.tok[t];
    if (x === END) return -1;
    if (x < 0) return d === 6 ? 0 : -1;
    if (x + d > END) return -1;
    for (let s = 1; s <= d; s++) if (blocked(g, i, abs(p.c, x + s))) return -1;
    return x + d;
  }
  const moves = (g, i, d) => g.players[i].tok.map((_, t) => ({ t, to: target(g, i, t, d) })).filter(m => m.to >= 0);
  /* Eyni xanadakı fişkalar eyni gedişdir */
  function choices(g, i, d) { const s = new Set(); return moves(g, i, d).filter(m => { const x = g.players[i].tok[m.t]; if (s.has(x)) return false; s.add(x); return true; }); }
  function victims(g, i, to) {
    const a = abs(g.players[i].c, to); if (a < 0 || isSafe(a)) return [];
    const r = []; g.players.forEach((q, j) => { if (j !== i && !q.out) q.tok.forEach((x, t) => { if (abs(q.c, x) === a) r.push({ i: j, t }); }); });
    return r;
  }
  function next(g) {
    g.sixes = 0; g.phase = 'roll';
    do g.turn = (g.turn + 1) % g.players.length; while (g.players[g.turn].out);
  }
  function roll(g, i, force) {
    if (g.phase !== 'roll' || g.turn !== i) return 'İndi zər atmaq olmaz';
    const d = force || rnd(6) + 1, e = { k: 'roll', i, d, x: '' }; g.die = d; g.sixes = d === 6 ? g.sixes + 1 : 0;
    if (g.sixes === 3) { e.x = 'burn'; ev(g, e); next(g); }
    else if (!moves(g, i, d).length) { e.x = 'none'; ev(g, e); if (d !== 6) next(g); }
    else { g.phase = 'move'; ev(g, e); }
    return '';
  }
  function move(g, i, t) {
    if (g.phase !== 'move' || g.turn !== i) return 'İndi gediş etmək olmaz';
    const p = g.players[i], to = p.tok[t] === undefined ? -1 : target(g, i, t, g.die); if (to < 0) return 'Bu fişka ilə gediş mümkün deyil';
    const from = p.tok[t], v = victims(g, i, to); p.tok[t] = to; v.forEach(x => { g.players[x.i].tok[x.t] = -1; }); p.caps += v.length;
    const won = p.tok.every(x => x === END), more = g.die === 6 || v.length > 0 || to === END;
    ev(g, { k: 'move', i, t, from, to, v, more: more && !won });
    if (won) { g.win = i; g.phase = 'over'; } else if (more) g.phase = 'roll'; else next(g);
    return '';
  }
  /* Oyunçu çıxdı: fişkaları yoldan götürülür. Bir nəfər qalıbsa, o qalib gəlir. */
  function quit(g, i) {
    const p = g.players[i]; if (!p || p.out || g.phase === 'over') return;
    p.out = true; p.tok = p.tok.map(() => -1); g.seq++;
    const live = g.players.map((_, k) => k).filter(k => !g.players[k].out);
    if (live.length === 1) { g.win = live[0]; g.phase = 'over'; g.walk = true; } else if (g.turn === i) next(g);
  }

  /* ---------- bot ---------- */
  /* Növbəti turda bu xanada vurulma ehtimalı (təxmini) */
  function danger(g, i, a) {
    if (a < 0 || isSafe(a)) return 0;
    let safe = 1;
    g.players.forEach((q, j) => { if (j !== i && !q.out) q.tok.forEach(x => { if (x < 0) return; const w = (a - abs(q.c, x) + LEN) % LEN; if (x < LANE && w > 0 && x + w < LANE) safe *= w <= 6 ? 5 / 6 : w <= 12 ? 35 / 36 : 1; }); });
    return 1 - safe;
  }
  function score(g, i, m, L) {
    const p = g.players[i], x = p.tok[m.t], a = abs(p.c, m.to), b = abs(p.c, x), v = victims(g, i, m.to); let s = m.to / 20;
    v.forEach(q => { s += 22 + g.players[q.i].tok[q.t]; });
    if (m.to === END) s += 24; else if (m.to >= LANE && x < LANE) s += 12;
    if (x < 0) s += 20;
    if (L < 2) return s + (isSafe(a) ? 7 : 0) - (isSafe(b) ? 3 : 0);
    const pair = (at, not) => g.block && at >= 0 && !isSafe(at) && p.tok.some((y, t) => t !== not && abs(p.c, y) === at);
    const cost = y => 9 + y, stay = pair(b, m.t) ? 0 : danger(g, i, b), go = pair(a, m.t) ? 0 : danger(g, i, a);
    s += (x >= 0 ? stay * cost(x) : 0) - go * cost(m.to);
    if (pair(b, m.t)) s -= danger(g, i, b) * cost(x);         // qoşanı dağıdanda yoldaşı tək qalır
    if (x >= LANE && m.to !== END) s -= 5;                    // ev yolunda boş yerə addımlama
    return s;
  }
  function pick(g, i, level) {
    const L = level === undefined ? g.level : level, ms = choices(g, i, g.die); if (!ms.length) return -1;
    if (L === 0 && rnd(100) < 60) return ms[rnd(ms.length)].t;
    let best = null, bs = -1e9; ms.forEach(m => { const s = score(g, i, m, L) + rnd(100) / 1000; if (s > bs) { bs = s; best = m; } });
    return best.t;
  }

  const total = p => p.tok.reduce((s, x) => s + x + 1, 0);    // sıralama üçün: neçə xana gedib
  function view(g, i) {
    return {
      mid: g.mid, seq: g.seq, n: g.n, phase: g.phase, turn: g.turn, die: g.die, sixes: g.sixes, fast: g.fast, block: g.block, win: g.win, walk: g.walk, mi: i,
      moves: g.phase === 'move' ? moves(g, g.turn, g.die) : [], log: g.log.slice(),
      players: g.players.map(p => ({ name: p.name, bot: p.bot, c: p.c, tok: p.tok.slice(), caps: p.caps, off: p.off ? 1 : 0, out: p.out }))
    };
  }
  root.LD = { newGame, roll, move, moves, choices, quit, pick, view, total, abs, isSafe, blocked, LANE, END, LEN };
})(typeof window !== 'undefined' ? window : globalThis);
