/* TNT Games — Texas Hold'em mühərriki (limitsiz, turnir formatı).
   Yalnız qaydalar və bot məntiqi; ekran, vaxt və şəbəkə index.html-dədir.
   Kart = 0..51: dəyər = k >> 2 (0 = 2 … 12 = A), növ = k & 3 (0 ♠, 1 ♥, 2 ♦, 3 ♣). */
(function (root) {
  'use strict';
  const START = 1500, HANDS_PER_LEVEL = 8, AWAY_MS = 90000;
  const BLINDS = [[10, 20], [15, 30], [25, 50], [50, 100], [75, 150], [100, 200], [150, 300], [250, 500], [400, 800]];
  const CAT = ['Yüksək kart', 'Bir cüt', 'İki cüt', 'Üçlük', 'Strit', 'Fləş', 'Ful haus', 'Kare', 'Strit-fləş'];

  /* Kartlar proqnozlaşdırıla bilməsin deyə kriptoqrafik təsadüf */
  function rnd(n) {
    const a = new Uint32Array(1), lim = Math.floor(4294967296 / n) * n;
    do crypto.getRandomValues(a); while (a[0] >= lim);
    return a[0] % n;
  }
  function newDeck() {
    const d = Array.from({ length: 52 }, (_, i) => i);
    for (let i = 51; i > 0; i--) { const j = rnd(i + 1); [d[i], d[j]] = [d[j], d[i]]; }
    return d;
  }

  /* ---------- əlin gücü ---------- */
  function straight(m) {
    for (let h = 12; h >= 4; h--) if (((m >> (h - 4)) & 31) === 31) return h;
    return (m & 4111) === 4111 ? 3 : -1;             // A-2-3-4-5
  }
  /* 5–7 kart → müqayisə oluna bilən ədəd; kateqoriya = category(ədəd) */
  function score(cs) {
    const cnt = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], sm = [0, 0, 0, 0], sc = [0, 0, 0, 0];
    let mask = 0;
    for (const c of cs) { const r = c >> 2, s = c & 3; cnt[r]++; sm[s] |= 1 << r; sc[s]++; mask |= 1 << r; }
    const enc = (cat, rs) => { let v = cat; for (let i = 0; i < 5; i++) v = v * 16 + (rs[i] || 0); return v; };
    const top = (m, n, not) => { const o = []; for (let r = 12; r >= 0 && o.length < n; r--) if (m >> r & 1 && !not.includes(r)) o.push(r); return o; };
    const fs = sc.findIndex(n => n >= 5);
    if (fs >= 0) { const h = straight(sm[fs]); if (h >= 0) return enc(8, [h]); }
    const g = { 2: [], 3: [], 4: [] };
    for (let r = 12; r >= 0; r--) if (cnt[r] > 1) g[cnt[r]].push(r);
    if (g[4].length) return enc(7, [g[4][0], ...top(mask, 1, [g[4][0]])]);
    if (g[3].length && (g[3].length > 1 || g[2].length)) return enc(6, [g[3][0], Math.max(g[3].length > 1 ? g[3][1] : -1, g[2].length ? g[2][0] : -1)]);
    if (fs >= 0) return enc(5, top(sm[fs], 5, []));
    const st = straight(mask);
    if (st >= 0) return enc(4, [st]);
    if (g[3].length) return enc(3, [g[3][0], ...top(mask, 2, g[3])]);
    if (g[2].length > 1) { const p = g[2].slice(0, 2); return enc(2, [...p, ...top(mask, 1, p)]); }
    if (g[2].length) return enc(1, [g[2][0], ...top(mask, 3, g[2])]);
    return enc(0, top(mask, 5, []));
  }
  const category = v => Math.floor(v / 1048576);
  function bestFive(cs) {
    if (cs.length <= 5) return cs.slice();
    const want = score(cs), n = cs.length;
    for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) {
      const five = cs.filter((_, i) => n === 6 ? i !== a : i !== a && i !== b);
      if (score(five) === want) return five;
    }
    return cs.slice(0, 5);
  }
  function handName(hole, board) {
    if (!hole || hole.length < 2) return '';
    const cs = hole.concat(board || []);
    if (cs.length < 5) return hole[0] >> 2 === hole[1] >> 2 ? CAT[1] : '';
    const v = score(cs);
    return v === 8 * 1048576 + 12 * 65536 ? 'Royal-fləş' : CAT[category(v)];
  }

  /* ---------- oyunun gedişi ----------
     phase: deal → bet → gather → street → bet … → show → deal … → over */
  function newGame(list) {
    return {
      mid: Math.random().toString(36).slice(2, 10), seq: 0, hand: 0, phase: 'new', dealer: rnd(list.length), turn: -1, board: [], pot: 0, cur: 0,
      players: list.map(p => ({ id: p.id, name: p.name, bot: !!p.bot, chips: START, hole: null, bet: 0, total: 0, folded: false, out: false, place: 0, act: '', off: 0 }))
    };
  }
  const live = p => !p.out && !p.folded;
  const canAct = p => live(p) && p.chips > 0;
  function nextFrom(G, i, ok) { const n = G.players.length; for (let k = 1; k <= n; k++) { const j = (i + k) % n; if (ok(G.players[j])) return j; } return -1; }
  const blindsOf = hand => BLINDS[Math.min(BLINDS.length - 1, Math.floor((hand - 1) / HANDS_PER_LEVEL))];

  function post(p, n) { const k = Math.min(n, p.chips); p.chips -= k; p.bet += k; p.total += k; return k; }
  function finished(G) {
    const alive = G.players.filter(p => !p.out);
    return alive.length < 2 || !alive.some(p => !p.bot);
  }
  function startHand(G, now) {
    for (const p of G.players) if (!p.out && p.off && now - p.off > AWAY_MS) {      // uzun müddət qayıtmayan oyunçu
      p.place = G.players.filter(q => !q.out).length; p.out = true; p.chips = 0;
    }
    G.seq++; G.turn = -1; G.res = null; G.board = []; G.pot = 0; G.open = false;
    if (finished(G)) { finish(G); return; }
    G.hand++;
    G.deck = newDeck();
    for (const p of G.players) { p.bet = p.total = 0; p.act = ''; p.hole = null; p.folded = false; p.start = p.chips; p.acted = false; p.canRaise = true; }
    const inn = p => !p.out, n = G.players.filter(inn).length;
    G.dealer = nextFrom(G, G.dealer, inn);
    G.sb = n === 2 ? G.dealer : nextFrom(G, G.dealer, inn);
    G.bb = nextFrom(G, G.sb, inn);
    for (const p of G.players) if (!p.out) p.hole = [G.deck.pop(), G.deck.pop()];
    [G.sbv, G.bbv] = blindsOf(G.hand);
    post(G.players[G.sb], G.sbv); post(G.players[G.bb], G.bbv);
    G.players[G.sb].act = 'Kiçik blaynd'; G.players[G.bb].act = 'Böyük blaynd';
    G.cur = G.minR = G.bbv; G.raises = 0; G.from = G.bb; G.phase = 'deal';
    G.pot = potOf(G);
  }
  const potOf = G => G.players.reduce((s, p) => s + p.total, 0);
  function needs(G, i) {
    const p = G.players[i];
    if (!canAct(p)) return false;
    if (G.players.filter(canAct).length > 1) return p.bet < G.cur || !p.acted;
    return p.bet < Math.max(0, ...G.players.filter((q, j) => j !== i && live(q)).map(q => q.bet));
  }
  function toNext(G) {
    G.seq++; G.pot = potOf(G);
    if (G.players.filter(live).length > 1) {
      const n = G.players.length;
      for (let k = 1; k <= n; k++) { const j = (G.from + k) % n; if (needs(G, j)) { G.turn = j; G.phase = 'bet'; return; } }
    }
    G.turn = -1; G.phase = 'gather';
  }
  function legal(G, i) {
    const p = G.players[i], call = Math.min(Math.max(0, G.cur - p.bet), p.chips), max = p.bet + p.chips;
    const raise = p.canRaise && max > G.cur && G.players.some((q, j) => j !== i && canAct(q));
    return { call, raise, min: Math.min(G.cur + G.minR, max), max };
  }
  /* a = {k:'fold'|'call'|'raise', to}; 'call' borc yoxdursa «gözlə» deməkdir. Xəta mətni və ya null qaytarır. */
  function apply(G, i, a) {
    if (!G || G.phase !== 'bet') return 'İndi gediş vaxtı deyil';
    if (i !== G.turn) return 'Növbə sizdə deyil';
    const p = G.players[i], L = legal(G, i);
    if (a.k === 'fold') {
      if (!L.call) return 'Pulsuz gözləyə bilərsiniz';
      p.folded = true; p.act = 'Pas';
    } else if (a.k === 'call') {
      if (!L.call) p.act = 'Gözlədi';
      else { post(p, L.call); p.act = p.chips ? 'Bərabərləşdirdi' : 'Hamısı!'; }
    } else if (a.k === 'raise') {
      const to = Math.floor(Number(a.to));
      if (!L.raise) return 'Artırmaq mümkün deyil';
      if (!(to >= L.min && to <= L.max)) return `Artım ${L.min}–${L.max} arasında olmalıdır`;
      const inc = to - G.cur, full = inc >= G.minR, first = G.cur === 0;
      post(p, to - p.bet);
      p.act = p.chips ? (first ? 'Mərc qoydu' : 'Artırdı') : 'Hamısı!';
      G.cur = to; G.raises++;
      if (full) G.minR = inc;
      G.players.forEach((q, j) => { if (j !== i) { q.acted = false; if (full) q.canRaise = true; } });
    } else return 'Naməlum gediş';
    p.acted = true; p.canRaise = false; G.from = i;
    toNext(G);
    return null;
  }
  /* Artıq qalan (heç kimin qarşılamadığı) mərci qaytarır */
  function refund(G) {
    const s = G.players.slice().sort((a, b) => b.total - a.total), d = s[0].total - s[1].total;
    if (d > 0) { s[0].total -= d; s[0].chips += d; }
  }
  function settle(G, wins, type) {
    G.res = { type, wins };
    wins.forEach(w => { G.players[w.i].chips += w.amt; });
    const alive = G.players.filter(p => !p.out);
    const bust = alive.filter(p => p.chips === 0).sort((a, b) => a.start - b.start);
    bust.forEach((p, k) => { p.out = true; p.place = alive.length - k; });
    G.last = finished(G); G.phase = 'show';
  }
  function showdown(G) {
    const P = G.players, liv = P.map((p, i) => i).filter(i => live(P[i]));
    const sc = {}; liv.forEach(i => { sc[i] = score(P[i].hole.concat(G.board)); });
    const amt = {}; let prev = 0, paid = 0;
    const lv = [...new Set(liv.map(i => P[i].total))].sort((a, b) => a - b);
    lv.forEach((L, k) => {
      let pot = P.reduce((s, p) => s + Math.min(p.total, L) - Math.min(p.total, prev), 0);
      if (k === lv.length - 1) pot = G.pot - paid;
      paid += pot; prev = L;
      const el = liv.filter(i => P[i].total >= L), mx = Math.max(...el.map(i => sc[i])), w = [];
      let j = G.dealer; for (let n = 0; n < P.length; n++) { j = (j + 1) % P.length; if (el.includes(j) && sc[j] === mx) w.push(j); }
      const sh = Math.floor(pot / w.length); let odd = pot - sh * w.length;
      w.forEach(i => { amt[i] = (amt[i] || 0) + sh + (odd-- > 0 ? 1 : 0); });
    });
    G.open = true;
    settle(G, Object.keys(amt).map(i => ({ i: +i, amt: amt[i], name: handName(P[i].hole, G.board), best: bestFive(P[i].hole.concat(G.board)) })), 'show');
  }
  function finish(G) {
    const alive = G.players.filter(p => !p.out).sort((a, b) => b.chips - a.chips);
    alive.forEach((p, k) => { p.place = k + 1; });
    G.phase = 'over'; G.turn = -1;
  }
  /* Vaxta bağlı növbəti addım (fasilələri index.html müəyyən edir) */
  function advance(G, now) {
    if (G.phase === 'deal') { toNext(G); return; }
    if (G.phase === 'gather') {
      G.seq++; refund(G); G.pot = potOf(G);
      for (const p of G.players) { p.bet = 0; if (p.act !== 'Pas' && p.act !== 'Hamısı!') p.act = ''; p.acted = false; p.canRaise = true; }
      G.cur = 0; G.minR = G.bbv; G.raises = 0; G.from = G.dealer;
      const liv = G.players.filter(live);
      if (liv.length === 1) { settle(G, [{ i: G.players.indexOf(liv[0]), amt: G.pot, name: '', best: [] }], 'fold'); return; }
      G.open = G.players.filter(canAct).length < 2; G.phase = 'street';
      return;
    }
    if (G.phase === 'street') {
      G.seq++;
      if (G.board.length === 5) { showdown(G); return; }
      G.deck.pop();
      for (let k = G.board.length ? 1 : 3; k > 0; k--) G.board.push(G.deck.pop());
      if (!G.open) toNext(G);
      return;
    }
    if (G.phase === 'show') { if (G.last) { G.seq++; finish(G); } else startHand(G, now); }
  }

  /* Bir oyunçunun görə biləcəyi vəziyyət: dəstə və rəqiblərin bağlı kartları çıxarılır */
  function view(G, me) {
    const shown = p => !p.folded && G.open && p.hole;
    return {
      mid: G.mid, seq: G.seq, hand: G.hand, phase: G.phase, dealer: G.dealer, turn: G.turn, board: G.board.slice(), pot: G.pot, cur: G.cur, minR: G.minR,
      sbv: G.sbv, bbv: G.bbv, open: !!G.open, last: !!G.last, res: G.res || null, mi: me,
      L: G.phase === 'bet' && G.turn === me ? legal(G, me) : null,
      players: G.players.map((p, i) => ({ name: p.name, bot: p.bot, chips: p.chips, bet: p.bet, folded: p.folded, out: p.out, place: p.place, act: p.act, off: p.off ? 1 : 0, dealt: !!p.hole, hole: p.hole && (i === me || shown(p)) ? p.hole.slice() : null }))
    };
  }

  /* ---------- bot ---------- */
  function equity(hole, board, opp, iters) {
    const used = new Set(hole.concat(board)), rest = [];
    for (let c = 0; c < 52; c++) if (!used.has(c)) rest.push(c);
    const need = 5 - board.length + opp * 2; let win = 0;
    for (let t = 0; t < iters; t++) {
      for (let k = 0; k < need; k++) { const j = k + Math.floor(Math.random() * (rest.length - k)); [rest[k], rest[j]] = [rest[j], rest[k]]; }
      const b = board.concat(rest.slice(0, 5 - board.length)), my = score(hole.concat(b)); let tie = 1, ok = true;
      for (let o = 0, k = 5 - board.length; o < opp; o++, k += 2) {
        const v = score([rest[k], rest[k + 1], ...b]);
        if (v > my) { ok = false; break; }
        if (v === my) tie++;
      }
      if (ok) win += 1 / tie;
    }
    return win / iters;
  }
  /* level: 0 asan, 1 orta, 2 çətin. Bot yalnız öz kartlarını və masanı görür. */
  function botMove(G, i, level) {
    const p = G.players[i], L = legal(G, i), pre = !G.board.length, R = Math.random;
    const opp = Math.max(1, Math.min(pre ? 2 : 3, G.players.filter((q, j) => j !== i && live(q)).length));
    let eq = equity(p.hole, G.board, opp, level === 2 ? 500 : 250);
    eq += (R() - .5) * [.26, .1, .03][level];
    const fair = 1 / (opp + 1), pot = G.pot, stack = p.bet + p.chips;
    const press = L.call ? Math.min(1, L.call / (pot || 1)) : 0;                    // böyük mərc = güclü əl ehtimalı
    const real = eq - press * [.0, .07, .11][level] * (pre && G.raises === 0 ? 0 : 1);
    const raiseTo = f => {
      let to = pre ? (G.raises ? G.cur * 3 : G.bbv * (2.5 + R())) : G.cur + (pot + L.call) * f;
      to = Math.round(to / 5) * 5;
      if (to > stack * .6) to = real > fair * 1.7 ? L.max : L.min;
      return { k: 'raise', to: Math.max(L.min, Math.min(L.max, to)) };
    };
    const size = .4 + R() * .4, calm = G.raises < 2 || real > fair * 1.9;
    if (!L.call) {
      if (L.raise && real > fair * (level === 0 ? 1.7 : 1.35) && R() < [.45, .75, .85][level]) return raiseTo(size);
      if (L.raise && !pre && R() < [.03, .1, .14][level]) return raiseTo(.5);        // blef
      return { k: 'call' };
    }
    const odds = L.call / (pot + L.call), big = L.call > p.chips * .4 ? .04 : 0;
    if (L.raise && calm && real > Math.max(fair * [1.75, 1.5, 1.4][level], odds + .12) && R() < [.35, .65, .75][level]) return raiseTo(size);
    if (real > odds + [-.07, .01, .01][level] + big) return { k: 'call' };
    if (level > 0 && L.raise && G.raises < 2 && press < .5 && L.call < p.chips * .1 && R() < .05) return raiseTo(.6);
    return { k: 'fold' };
  }

  root.PK = { START, HANDS_PER_LEVEL, BLINDS, CAT, score, category, bestFive, handName, newGame, startHand, legal, apply, advance, view, equity, botMove, blindsOf };
})(typeof self !== 'undefined' ? self : this);
