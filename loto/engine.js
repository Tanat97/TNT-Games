/* Loto — oyun qaydaları (ekran və şəbəkədən asılı deyil).
   90 daş; hər kart 3 sətir × 9 sütun, sətirdə 5 rəqəm, cəmi 15.
   Hamı eyni sayda kartla oynayır. Eyni daşla bitirənlər birgə qalibdir. */
(function (root) {
  'use strict';
  const MISS = [.2, .08, 0];                                  // bot daşı dərhal görməyə bilər: asan, orta, çətin
  function rnd(n) {                                           // 0..n-1, bərabər ehtimalla
    const a = new Uint32Array(1), lim = Math.floor(4294967296 / n) * n;
    do crypto.getRandomValues(a); while (a[0] >= lim);
    return a[0] % n;
  }
  function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  const col = n => n === 90 ? 8 : Math.floor(n / 10);
  const colNums = c => { const r = []; for (let n = 1; n <= 90; n++) if (col(n) === c) r.push(n); return r; };

  /* Bir oyunçunun kartları: kartlar arasında təkrar rəqəm olmur */
  function makeCards(count) {
    const pool = Array.from({ length: 9 }, (_, c) => shuffle(colNums(c))), out = [];
    for (let k = 0; k < count; k++) {
      let rows;
      for (;;) {                                              // 6 sütunda iki, 3 sütunda bir rəqəm; hər sətirdə 5
        const two = shuffle([1, 1, 1, 1, 1, 1, 0, 0, 0]), sum = [0, 0, 0];
        rows = two.map(t => { const r = shuffle([0, 1, 2]).slice(0, t + 1).sort(); r.forEach(x => sum[x]++); return r; });
        if (sum.every(s => s === 5)) break;
      }
      const card = Array(27).fill(0);
      rows.forEach((r, c) => { const ns = pool[c].splice(0, r.length).sort((a, b) => a - b); r.forEach((y, i) => { card[y * 9 + c] = ns[i]; }); });
      out.push(card);
    }
    return out;
  }

  /* opt: { cards: 1..3, goal: 'full'|'row', manual: bool, level: 0..2 } */
  function newGame(players, opt) {
    return {
      mid: Array.from({ length: 10 }, () => rnd(36).toString(36)).join(''), seq: 1, phase: 'ready', turn: 0,
      cards: Math.max(1, Math.min(3, opt.cards | 0)), goal: opt.goal === 'row' ? 'row' : 'full', manual: !!opt.manual, level: Math.max(0, Math.min(2, opt.level | 0)),
      bag: shuffle(Array.from({ length: 90 }, (_, i) => i + 1)), drawn: [], wins: [],
      players: players.map(p => ({ id: p.id, name: p.name, bot: !!p.bot, cards: makeCards(Math.max(1, Math.min(3, opt.cards | 0))), marks: [], late: [], off: 0, out: false }))
    };
  }
  /* Bir kartın məqsədə neçə daşı qalıb */
  function cardLeft(card, has, goal) {
    const r = [0, 1, 2].map(y => card.slice(y * 9, y * 9 + 9).filter(n => n && !has.has(n)).length);
    return goal === 'row' ? Math.min(...r) : r[0] + r[1] + r[2];
  }
  function left(g, p) { const h = new Set(p.marks); return Math.min(...p.cards.map(c => cardLeft(c, h, g.goal))); }

  function draw(g) {
    if (g.phase === 'ready') g.phase = 'play';
    if (g.phase !== 'play') return 0;
    g.turn++; g.seq++;
    const n = g.bag.pop() || 0; if (n) g.drawn.push(n);
    g.players.forEach(p => {
      if (n && !p.out && (p.bot || !g.manual) && p.cards.some(c => c.includes(n)))
        p.late.push({ n, at: g.turn + (p.bot && g.manual && rnd(1000) < MISS[g.level] * 1000 ? 1 + rnd(4) : 0) });
    });
    return n;
  }
  function put(g, i, n) {
    const p = g.players[i];
    p.marks.push(n); g.seq++;
    if (!g.wins.includes(i) && left(g, p) === 0) { g.wins.push(i); g.phase = 'fin'; }
  }
  /* Botlar (və avtomatik rejimdə hamı) çıxan daşı kartına qoyur */
  function auto(g) {
    g.autoTurn = g.turn;
    if (g.phase !== 'play' && g.phase !== 'fin') return;
    g.players.forEach((p, i) => {
      if (p.out) return;
      const now = p.late.filter(x => x.at <= g.turn); p.late = p.late.filter(x => x.at > g.turn);
      now.forEach(x => { if (!p.marks.includes(x.n)) put(g, i, x.n); });
    });
    g.seq++;
  }
  function mark(g, i, n) {
    const p = g.players[i];
    if (!p || p.out || !g.manual || (g.phase !== 'play' && g.phase !== 'fin')) return 'İndi işarələmək olmaz';
    if (!p.cards.some(c => c.includes(n))) return 'Bu rəqəm kartınızda yoxdur';
    if (!g.drawn.includes(n)) return n + ' hələ çıxmayıb';
    if (!p.marks.includes(n)) put(g, i, n);
    return '';
  }
  function finish(g) { if (g.phase === 'fin') { g.phase = 'over'; g.seq++; } }
  /* Oyunçu çıxdı. Bir nəfər qalıbsa, o qalib gəlir. */
  function quit(g, i) {
    const p = g.players[i]; if (!p || p.out || g.phase === 'over') return;
    p.out = true; g.seq++; g.wins = g.wins.filter(x => x !== i);
    const live = g.players.map((_, k) => k).filter(k => !g.players[k].out);
    if (live.length === 1) { g.wins = live; g.phase = 'over'; g.walk = true; }
    else if (g.phase === 'fin' && !g.wins.length) g.phase = 'play';
  }
  /* i-ci oyunçunun gördüyü vəziyyət: torbada qalan daşların sırası heç kimə göndərilmir */
  function view(g, i) {
    const me = g.players[i], over = g.phase === 'over';
    return {
      mid: g.mid, seq: g.seq, phase: g.phase, turn: g.turn, goal: g.goal, manual: g.manual, drawn: g.drawn.slice(), wins: g.wins.slice(), walk: !!g.walk, mi: i,
      cards: me.cards, marks: me.marks.slice(),
      players: g.players.map(p => ({ name: p.name, bot: p.bot, left: left(g, p), off: p.off ? 1 : 0, out: p.out })),
      show: over && !g.walk ? g.wins.map(w => { const p = g.players[w], h = new Set(p.marks); return { i: w, card: p.cards.find(c => cardLeft(c, h, g.goal) === 0), marks: p.marks.slice() }; }) : []
    };
  }
  root.LT = { newGame, makeCards, draw, auto, mark, finish, quit, view, left, cardLeft, col };
})(typeof window !== 'undefined' ? window : globalThis);
