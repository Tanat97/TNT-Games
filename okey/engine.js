/* Okey — qayda mühərriki (brauzerdə və Node testlərində işləyir).
   Daş: { id, c: 0..3 (sarı, mavi, qara, qırmızı), n: 1..13 } və ya saxta okey { id, f: 1 }.
   Okey = göstərgə ilə eyni rəng, bir böyük rəqəm (13-dən sonra 1). Saxta okey okeyin yerini tutur. */
(function (root) {
  'use strict';
  const CN = ['Sarı', 'Mavi', 'Qara', 'Qırmızı'];
  const START = 20;

  function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; }
  const clone = o => JSON.parse(JSON.stringify(o));

  function newSet() {
    const d = []; let id = 0;
    for (let k = 0; k < 2; k++) for (let c = 0; c < 4; c++) for (let n = 1; n <= 13; n++) d.push({ id: id++, c, n });
    d.push({ id: id++, f: 1 }); d.push({ id: id++, f: 1 });
    return d;
  }
  const okeyOf = ind => ({ c: ind.c, n: ind.n === 13 ? 1 : ind.n + 1 });
  const isWild = (t, ok) => !t.f && t.c === ok.c && t.n === ok.n;
  const eff = (t, ok) => t.f ? { c: ok.c, n: ok.n } : { c: t.c, n: t.n };
  const name = (t, ok) => t.f ? 'Saxta okey' : CN[t.c] + ' ' + t.n + (ok && isWild(t, ok) ? ' (okey)' : '');

  /* ---------- kombinasiyalar ---------- */
  function counts(tiles, ok) {
    const cnt = [0, 1, 2, 3].map(() => new Array(15).fill(0)); let J = 0;
    for (const t of tiles) { if (isWild(t, ok)) J++; else { const e = eff(t, ok); cnt[e.c][e.n]++; } }
    return { cnt, J };
  }
  function keyOf(cnt, J) { let s = ''; for (let c = 0; c < 4; c++) for (let n = 1; n <= 13; n++) s += cnt[c][n]; return s + J; }
  function firstTile(cnt) { for (let c = 0; c < 4; c++) for (let n = 1; n <= 13; n++) if (cnt[c][n]) return [c, n]; return null; }

  /* (c,n) daşını ehtiva edən bütün dəstləri sadalayır. (c,n) ən kiçik qalan daşdır.
     Seriya: eyni rəng, ardıcıl, 3+ daş; 1 ya əvvəldə (1-2-3), ya da 13-dən sonra (12-13-1) ola bilər, 13-1-2 olmaz.
     Qrup: eyni rəqəm, fərqli rənglər, 3-4 daş. Okey (J) istənilən daşın yerini tutur. */
  function eachSet(cnt, J, c, n, cb, full) {
    const others = [0, 1, 2, 3].filter(o => o !== c);
    for (let m = 0; m < 27; m++) {
      let x = m, ok = true, jk = 0; const reals = [[c, n]];
      for (const o of others) {
        const s = x % 3; x = (x / 3) | 0;
        if (s === 1) { if (!cnt[o][n]) { ok = false; break; } reals.push([o, n]); } else if (s === 2) jk++;
      }
      if (!ok) continue;
      const size = reals.length + jk;
      if (size < 3 || size > 4 || jk > J) continue;
      cb(reals, jk);
    }
    const P = n === 1 ? [1, 14] : [n];
    for (const p of P) {
      const sMin = p === 14 ? 2 : Math.max(1, p - J);
      for (let s = sMin; s <= p; s++) {
        const av = [], miss = [];
        let bad = false;
        for (let q = s; q < p; q++) { const i = q === 14 ? 1 : q; if (cnt[c][i]) av.push(q); else miss.push(q); }
        if (miss.length > J) continue;
        for (let e = p; e <= Math.min(14, s + 12); e++) {
          if (e > p) { const i = e === 14 ? 1 : e; if (cnt[c][i]) av.push(e); else miss.push(e); }
          if (miss.length > J) { bad = true; break; }
          if (e - s + 1 < 3) continue;
          const emit = repl => {
            const reals = [[c, n]];
            for (const q of av) if (repl.indexOf(q) < 0) reals.push([c, q === 14 ? 1 : q]);
            cb(reals, miss.length + repl.length, { run: [s, e] });
          };
          emit([]);
          const extra = J - miss.length;
          if (full && extra >= 1) for (let a = 0; a < av.length; a++) { emit([av[a]]); if (extra >= 2) for (let b = a + 1; b < av.length; b++) emit([av[a], av[b]]); }
        }
        if (bad) continue;
      }
    }
  }

  function partAll(cnt, J, memo) {
    const f = firstTile(cnt);
    if (!f) return J === 0;
    const k = keyOf(cnt, J);
    if (memo.has(k)) return memo.get(k);
    let res = false;
    eachSet(cnt, J, f[0], f[1], (reals, jk) => {
      if (res) return;
      for (const [a, b] of reals) cnt[a][b]--;
      if (partAll(cnt, J - jk, memo)) res = true;
      for (const [a, b] of reals) cnt[a][b]++;
    }, true);
    memo.set(k, res);
    return res;
  }
  /* 14 daş tam dəstlərə bölünürmü? */
  function winSets(tiles, ok) { if (tiles.length !== 14) return false; const { cnt, J } = counts(tiles, ok); return partAll(cnt, J, new Map()); }
  /* 7 cüt (eyni rəng və rəqəm), okey çatmayan daşın yerinə */
  function pairInfo(tiles, ok) {
    const { cnt, J } = counts(tiles, ok); let pairs = 0, singles = 0;
    for (let c = 0; c < 4; c++) for (let n = 1; n <= 13; n++) { pairs += cnt[c][n] >> 1; singles += cnt[c][n] & 1; }
    const use = Math.min(J, singles);
    return { pairs: pairs + use + ((J - use) >> 1), singles, J };
  }
  function winPairs(tiles, ok) { if (tiles.length !== 14) return false; const p = pairInfo(tiles, ok); return p.pairs === 7; }

  /* Bot üçün əlin dəyəri: dəstlərdə olan daş 3, yarımçıq cüt (2 daş) 2.2, artıq okey 2.6 */
  function best(cnt, J, memo) {
    const f = firstTile(cnt);
    if (!f) return { v: J * 2.6, ch: null };
    const k = keyOf(cnt, J);
    const m = memo.get(k); if (m) return m;
    const [c, n] = f;
    cnt[c][n]--;
    let bv = best(cnt, J, memo).v, bc = { t: 'd', reals: [[c, n]], jk: 0 };
    cnt[c][n]++;
    eachSet(cnt, J, c, n, (reals, jk) => {
      for (const [a, b] of reals) cnt[a][b]--;
      const v = best(cnt, J - jk, memo).v + (reals.length + jk) * 3;
      for (const [a, b] of reals) cnt[a][b]++;
      if (v > bv) { bv = v; bc = { t: 's', reals: reals.map(r => r.slice()), jk }; }
    }, false);
    const partners = [];
    if (n + 1 <= 13) partners.push([c, n + 1]);
    if (n + 2 <= 13) partners.push([c, n + 2]);
    if (n === 1) { partners.push([c, 13]); partners.push([c, 12]); }
    for (let o = 0; o < 4; o++) if (o !== c) partners.push([o, n]);
    for (const [a, b] of partners) {
      if (!cnt[a][b]) continue;
      cnt[c][n]--; cnt[a][b]--;
      const v = best(cnt, J, memo).v + 2.2;
      cnt[c][n]++; cnt[a][b]++;
      if (v > bv) { bv = v; bc = { t: 'p', reals: [[c, n], [a, b]], jk: 0 }; }
    }
    const r = { v: bv, ch: bc };
    memo.set(k, r);
    return r;
  }
  function handValue(tiles, ok, memo, pairsToo) {
    const { cnt, J } = counts(tiles, ok);
    let v = best(cnt, J, memo || new Map()).v;
    if (pairsToo) { const p = pairInfo(tiles, ok); if (p.pairs >= 5) v = Math.max(v, p.pairs * 6.1); }
    return v;
  }

  /* İstakaya düzmək: dəstlər, sonra yarımçıqlar, sonra tək daşlar. Qaytarır: daş id-lərinin qrupları */
  function arrangeSets(tiles, ok) {
    const { cnt, J } = counts(tiles, ok), memo = new Map();
    best(cnt, J, memo);
    const pool = {}, wild = [];
    for (const t of tiles) { if (isWild(t, ok)) wild.push(t.id); else { const e = eff(t, ok), k = e.c + ':' + e.n; (pool[k] = pool[k] || []).push(t.id); } }
    const sets = [], protos = [], dead = [];
    let j = J;
    for (;;) {
      const f = firstTile(cnt); if (!f) break;
      const r = memo.get(keyOf(cnt, j)) || best(cnt, j, memo);
      const ch = r.ch; if (!ch) break;
      for (const [a, b] of ch.reals) cnt[a][b]--;
      j -= ch.jk;
      const ids = ch.reals.map(([a, b]) => ({ c: a, n: b }));
      if (ch.t === 's') sets.push({ reals: ids, jk: ch.jk }); else if (ch.t === 'p') protos.push(ids); else dead.push(ids[0]);
    }
    const take = x => pool[x.c + ':' + x.n].shift();
    const out = [];
    for (const s of sets) {
      // order: run by number, group by color; jokers fill gaps
      const sameColor = s.reals.every(r => r.c === s.reals[0].c) && s.reals.length > 1 && new Set(s.reals.map(r => r.n)).size === s.reals.length;
      if (sameColor) {
        const c = s.reals[0].c;
        let ns = s.reals.map(r => r.n);
        // decide 1 high or low
        const hasHigh = ns.includes(1) && (ns.includes(13) || ns.includes(12)) && !ns.includes(2);
        const pos = ns.map(x => x === 1 && hasHigh ? 14 : x).sort((a, b) => a - b);
        let jk = s.jk; const g = [];
        for (let q = pos[0]; q <= pos[pos.length - 1]; q++) {
          if (pos.includes(q)) g.push(take({ c, n: q === 14 ? 1 : q })); else { g.push(wild.shift()); jk--; }
        }
        let end = pos[pos.length - 1];
        while (jk-- > 0) { if (end < 14) { g.push(wild.shift()); end++; } else g.unshift(wild.shift()); }
        out.push(g);
      } else {
        const g = s.reals.sort((a, b) => a.c - b.c).map(take);
        for (let k = 0; k < s.jk; k++) g.push(wild.shift());
        out.push(g);
      }
    }
    for (const p of protos) out.push(p.sort((a, b) => a.c - b.c || a.n - b.n).map(take));
    if (wild.length) out.push(wild.splice(0));
    const rest = dead.sort((a, b) => a.c - b.c || a.n - b.n).map(take);
    if (rest.length) out.push(rest);
    return out.map(g => g.filter(x => x != null)).filter(g => g.length);
  }
  function arrangePairs(tiles, ok) {
    const groups = {}, wild = [];
    for (const t of tiles) { if (isWild(t, ok)) wild.push(t.id); else { const e = eff(t, ok), k = e.c * 20 + e.n; (groups[k] = groups[k] || []).push(t.id); } }
    const keys = Object.keys(groups).map(Number).sort((a, b) => a - b);
    const out = [], singles = [];
    for (const k of keys) { const g = groups[k]; while (g.length >= 2) out.push(g.splice(0, 2)); if (g.length) singles.push(g[0]); }
    for (const s of singles) out.push(wild.length ? [s, wild.shift()] : [s]);
    if (wild.length) out.push(wild);
    return out;
  }

  /* ---------- oyun vəziyyəti ---------- */
  function newGame(list) {
    return { players: list.map(p => ({ id: p.id, name: p.name, bot: !!p.bot, hand: [], score: START })), round: 0, match: 1, dealer: Math.random() * list.length | 0, phase: 'lobby', seq: 0 };
  }
  function newRound(G) {
    if (G.matchOver) { G.players.forEach(p => { p.score = START; }); G.match++; G.matchOver = false; G.round = 0; }
    G.round++;
    const deck = shuffle(newSet());
    let ii = deck.findIndex(t => !t.f);
    G.ind = deck.splice(ii, 1)[0];
    G.ok = okeyOf(G.ind);
    G.dealer = (G.dealer + 1) % 4;
    const st = (G.dealer + 1) % 4;
    G.players.forEach((p, i) => { p.hand = deck.splice(0, i === st ? 15 : 14); });
    G.deck = deck; G.disc = [[], [], [], []];
    G.turn = st; G.stage = 'discard'; G.played = [false, false, false, false]; G.shown = [false, false, false, false];
    G.phase = 'play'; G.win = null; G.took = null; G.last = null;
    G.msg = TNT.ord(G.round) + ' əl başladı · Okey: ' + name(G.ok);
    G.seq++;
  }
  const hasInd = (G, h) => h.some(t => !t.f && t.c === G.ind.c && t.n === G.ind.n);
  function canShow(G, p) { return G.phase === 'play' && G.turn === p && !G.played[p] && !G.shown[p] && hasInd(G, G.players[p].hand); }
  function finishKind(G, rest) {
    const pr = winPairs(rest, G.ok), st = winSets(rest, G.ok);
    return pr ? 'pairs' : st ? 'sets' : null;
  }
  function apply(G, pid, a) {
    if (!G || G.phase !== 'play') return 'Əl bitib';
    const p = G.players.findIndex(x => x.id === pid);
    if (p < 0) return 'Siz bu oyunda deyilsiniz';
    if (p !== G.turn) return 'Növbə sizdə deyil';
    const P = G.players[p], nm = P.name;
    if (!a || typeof a !== 'object') return 'Naməlum gediş';
    if (a.k === 'show') {
      if (!canShow(G, p)) return 'Göstərgəni yalnız ilk növbənizdə, daş atmazdan əvvəl göstərə bilərsiniz';
      G.shown[p] = true;
      G.players.forEach((q, i) => { if (i !== p) q.score -= 1; });
      G.msg = nm + ' göstərgəni göstərdi · digərlərindən 1 xal düşdü'; G.last = { p, ev: 'show' };
      G.seq++; return null;
    }
    if (a.k === 'draw') {
      if (G.stage !== 'draw') return 'Əvvəlcə daş atın';
      let t;
      if (a.from === 'disc') {
        const L = (p + 3) % 4, d = G.disc[L];
        if (!d.length) return 'Soldakı oyunçunun atdığı daş yoxdur';
        t = d.pop(); G.msg = nm + ' atılan daşı götürdü: ' + name(t, G.ok);
      } else {
        if (!G.deck.length) return 'Ortada daş qalmayıb';
        t = G.deck.shift(); G.msg = nm + ' ortadan daş çəkdi';
      }
      P.hand.push(t); G.took = t.id; G.stage = 'discard'; G.last = { p, ev: 'draw', from: a.from === 'disc' ? 'disc' : 'deck', id: t.id };
      G.seq++; return null;
    }
    if (a.k === 'discard' || a.k === 'finish') {
      if (G.stage !== 'discard') return 'Əvvəlcə daş çəkin';
      const i = P.hand.findIndex(t => t.id === a.id);
      if (i < 0) return 'Daş tapılmadı';
      const t = P.hand[i];
      if (a.k === 'finish') {
        const rest = P.hand.filter((_, j) => j !== i);
        const kind = finishKind(G, rest);
        if (!kind) return 'Bu daşla əl bitmir — qalan 14 daş tam dəstlər və ya 7 cüt olmalıdır';
        const okeyFin = isWild(t, G.ok);
        let pts = 2; if (kind === 'pairs') pts *= 2; if (okeyFin) pts *= 2;
        P.hand = rest;
        G.players.forEach((q, j) => { if (j !== p) q.score -= pts; });
        G.phase = 'over'; G.win = { p, pts, kind, okey: okeyFin, tile: t, hand: clone(rest) };
        G.msg = nm + ' əli bitirdi' + (kind === 'pairs' ? ' (cütlərlə)' : '') + (okeyFin ? ' — okey ataraq' : '') + ' · digərlərindən ' + pts + ' xal düşdü';
        G.last = { p, ev: 'finish' };
        endMatchCheck(G);
        G.seq++; return null;
      }
      P.hand.splice(i, 1); G.disc[p].push(t); G.played[p] = true; G.took = null;
      G.msg = nm + ' atdı: ' + name(t, G.ok); G.last = { p, ev: 'discard', id: t.id };
      if (!G.deck.length) {
        G.phase = 'over'; G.win = { p: -1, pts: 0 }; G.msg += ' · ortada daş qalmadı, əl heç-heçə bitdi'; endMatchCheck(G);
      } else { G.turn = (p + 1) % 4; G.stage = 'draw'; }
      G.seq++; return null;
    }
    return 'Naməlum gediş';
  }
  function endMatchCheck(G) {
    if (G.players.some(q => q.score <= 0)) {
      G.phase = 'over'; G.matchOver = true;
      if (!G.win) G.win = { p: -1, pts: 0 };
      const mx = Math.max(...G.players.map(q => q.score));
      G.champ = G.players.map((q, i) => q.score === mx ? i : -1).filter(i => i >= 0);
    }
  }
  /* hər oyunçu yalnız öz daşlarını görür */
  function view(G, pid) {
    const V = clone(Object.assign({}, G, { deck: null }));
    V.deckN = G.deck ? G.deck.length : 0;
    V.players.forEach(p => { p.n = p.hand.length; if (p.id !== pid) p.hand = null; });
    V.disc = (G.disc || [[], [], [], []]).map(d => ({ n: d.length, top: d[d.length - 1] || null, prev: d[d.length - 2] || null }));
    return V;
  }

  /* ---------- bot ---------- */
  function botMove(G, p, L) {
    const P = G.players[p], h = P.hand, ok = G.ok;
    if (canShow(G, p)) return { k: 'show' };
    const memo = new Map(), pairsToo = L >= 1;
    if (G.stage === 'draw') {
      const left = G.disc[(p + 3) % 4], t = left[left.length - 1];
      if (t && G.deck.length) {
        const h2 = h.concat([t]);
        for (let i = 0; i < h2.length; i++) { if (h2[i].id === t.id) continue; if (finishKind(G, h2.filter((_, j) => j !== i))) return { k: 'draw', from: 'disc' }; }
        if (isWild(t, ok) && L >= 1) return { k: 'draw', from: 'disc' };
        const cur = handValue(h, ok, memo, pairsToo);
        let bestV = -1e9;
        for (let i = 0; i < h2.length; i++) { if (h2[i].id === t.id) continue; const v = handValue(h2.filter((_, j) => j !== i), ok, memo, pairsToo); if (v > bestV) bestV = v; }
        const need = L === 0 ? 3 : L === 1 ? 2 : 1.5;
        if (bestV - cur >= need && (L > 0 || Math.random() < .6)) return { k: 'draw', from: 'disc' };
      }
      if (!G.deck.length && t) return { k: 'draw', from: 'disc' };
      return { k: 'draw', from: 'deck' };
    }
    // discard stage: finish if possible (prefer okey / pairs for double)
    let fin = null, finScore = -1;
    for (let i = 0; i < h.length; i++) {
      const rest = h.filter((_, j) => j !== i), kind = finishKind(G, rest);
      if (!kind) continue;
      const sc = (kind === 'pairs' ? 2 : 1) * (isWild(h[i], ok) ? 2 : 1);
      if (sc > finScore) { finScore = sc; fin = h[i]; }
      if (L === 0) break;
    }
    if (fin) return { k: 'finish', id: fin.id };
    let pick = null, bv = -1e9;
    const noise = L === 0 ? 5 : L === 1 ? .6 : 0;
    for (let i = 0; i < h.length; i++) {
      const t = h[i];
      let v = handValue(h.filter((_, j) => j !== i), ok, memo, pairsToo) + Math.random() * noise;
      if (isWild(t, ok)) v -= 50;
      if (L === 2) {
        const seen = G.disc.reduce((s, d) => s + d.filter(x => !x.f && !t.f && x.c === t.c && x.n === t.n).length, 0);
        v += seen * .4;
        if (!t.f && !isWild(t, ok)) v += (t.n === 1 || t.n === 13) ? .2 : 0;
      }
      if (v > bv) { bv = v; pick = t; }
    }
    return { k: 'discard', id: pick.id };
  }

  const API = { CN, START, newSet, okeyOf, isWild, eff, name, counts, winSets, winPairs, pairInfo, handValue, arrangeSets, arrangePairs, newGame, newRound, apply, view, botMove, canShow, finishKind, shuffle, clone };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.OK = API;
})(typeof window !== 'undefined' ? window : globalThis);
