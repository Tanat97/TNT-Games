/* KƏLLƏ TOPU — fizika, qaydalar, supergüclər və bot. Ekrana heç nə çəkmir.
   Bir addım = 1/60 san. Hər şey S vəziyyətindən və iki oyunçunun düymələrindən asılıdır, təsadüf yoxdur:
   onlayn oyunda qonaq eyni addımları öz cihazında qabaqcadan hesablayır (game.js).
   Ölçü vahidi: meydança 1600, y yuxarı doğru artır, 0 = ot. */
(function (root) {
  'use strict';
  const W = 1600, GW = 118, GH = 240, R = 31, HR = 57, TOP = 640, HZ = 60, DT = 1 / HZ;
  const LEFT = 1, RIGHT = 2, JUMP = 4, LOW = 8, HIGH = 16, POW = [32, 64, 128];
  const PH = { READY: 0, PLAY: 1, GOAL: 2, OVER: 3 };
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

  /* sp: sürət, ju: tullanma, ki: zərbə (1 = orta) */
  const CHARS = [
    { id: 'rufet', name: 'Rüfət', sp: 1, ju: 1, ki: 1 },
    { id: 'nermin', name: 'Nərmin', sp: 1.07, ju: 1, ki: 0.94 },
    { id: 'qedir', name: 'Qədir dayı', sp: 0.93, ju: 0.98, ki: 1.1 },
    { id: 'aysel', name: 'Aysel', sp: 1, ju: 1.06, ki: 0.95 },
    { id: 'tural', name: 'Tural', sp: 0.96, ju: 1.06, ki: 0.99 },
    { id: 'leyla', name: 'Leyla', sp: 1.05, ju: 0.95, ki: 1.01 },
    { id: 'baba', name: 'Baba Həsən', sp: 0.95, ju: 0.96, ki: 1.1 },
    { id: 'robot', name: 'R-90', sp: 0.98, ju: 0.97, ki: 1.06 }
  ];
  /* cost: enerji, sec: müddət */
  const POWERS = [
    { id: 'buz', name: 'Buz', cost: 60, sec: 1.8, text: 'Rəqib donur, yerindən tərpənə bilmir.' },
    { id: 'nehenq', name: 'Nəhəng baş', cost: 40, sec: 6, text: 'Başınız böyüyür, topu vurmaq asanlaşır.' },
    { id: 'alov', name: 'Alov zərbəsi', cost: 45, sec: 6, text: 'Növbəti zərbəniz odlu olur, rəqibi yıxır.' },
    { id: 'divar', name: 'Divar', cost: 60, sec: 4, text: 'Qapınızın qarşısında divar qalxır.' },
    { id: 'qapi', name: 'Geniş qapı', cost: 50, sec: 6, text: 'Rəqibin qapısı hündürləşir.' },
    { id: 'maqnit', name: 'Maqnit', cost: 45, sec: 2.6, text: 'Top özü ayağınıza gəlir.' },
    { id: 'cirtdan', name: 'Cırtdan', cost: 45, sec: 5, text: 'Rəqib kiçilir və alçaq tullanır.' },
    { id: 'kulek', name: 'Külək', cost: 40, sec: 3.5, text: 'Güclü külək topu rəqibin qapısına aparır.' }
  ];
  const [BUZ, NEH, ALOV, DIVAR, QAPI, MAQ, CIRT, KUL] = [0, 1, 2, 3, 4, 5, 6, 7];

  const player = i => ({ x: i ? W - 430 : 430, y: 0, vx: 0, vy: 0, kt: 0, kk: 0, hit: 0, pv: 0, en: 30, hs: 1, bs: 1, st: 0, im: 0, f: [0, 0, 0, 0, 0, 0, 0, 0] });
  function make(cfg) {
    return { cfg, t: 0, ph: PH.READY, pt: 180, left: cfg.dur * HZ, gold: 0, sc: [0, 0], last: -1, gh: [GH, GH], stall: 0, pred: false,
      b: { x: W / 2, y: 380, vx: 0, vy: 0, a: 0, w: 0, fire: 0, by: -1 }, p: [player(0), player(1)] };
  }
  function kickoff(S) {
    const en = S.p.map(p => p.en); S.p = [player(0), player(1)]; S.p.forEach((p, i) => { p.en = en[i]; });
    const d = S.last < 0 ? 0 : S.last ? -1 : 1;                   // top qol buraxanın tərəfinə düşür
    S.b = { x: W / 2, y: 380, vx: d * 90, vy: 0, a: 0, w: 0, fire: 0, by: -1 }; S.gh = [GH, GH]; S.stall = 0; S.ph = PH.READY;
  }
  const headY = p => p.y + 46 * p.bs + HR * p.hs * 0.9, headR = p => HR * p.hs, dir = i => i ? -1 : 1;

  function circle(b, x, y, r, e, pvx, pvy, boost) {              // topu dairədən geri qaytarır
    const dx = b.x - x, dy = b.y - y, m = r + R, d2 = dx * dx + dy * dy; if (d2 >= m * m) return 0;
    const d = Math.sqrt(d2) || 1, nx = d2 ? dx / d : 0, ny = d2 ? dy / d : 1; b.x = x + nx * m; b.y = y + ny * m;
    const vn = (b.vx - pvx) * nx + (b.vy - pvy) * ny; if (vn >= 0) return 0.01;
    const k = -(1 + e) * vn + (boost || 0); b.vx += nx * k; b.vy += ny * k; b.w = b.w * 0.6 + (b.vx * ny - b.vy * nx) / R * 0.25; return -vn;
  }

  function usePower(S, i, slot, ev) {
    const p = S.p[i], q = S.p[1 - i], id = S.cfg.pw[i][slot], P = POWERS[id]; if (!P || p.en < P.cost || p.f[id] > 0) return;
    if (id === ALOV && S.b.fire) return; p.en -= P.cost; p.f[id] = Math.round(P.sec * HZ);
    if (id === BUZ) { q.vx *= 0.2; q.kt = 0; } ev && ev.push({ k: 'pow', i, id });
  }

  function movePlayer(S, i, bits, ev) {
    const p = S.p[i], q = S.p[1 - i], C = CHARS[S.cfg.ch[i]] || CHARS[0], d = dir(i), froz = q.f[BUZ] > 0, small = q.f[CIRT] > 0, edge = bits & ~p.pv; p.pv = bits;
    p.en = Math.min(100, p.en + 100 / (20 * HZ)); for (let k = 0; k < 8; k++) if (p.f[k] > 0) p.f[k]--;
    const hs = (p.f[NEH] ? 1.42 : 1) * (small ? 0.66 : 1), bs = small ? 0.68 : 1; p.hs += clamp(hs - p.hs, -0.05, 0.05); p.bs += clamp(bs - p.bs, -0.04, 0.04);
    if (p.im > 0) p.im--; if (p.st > 0) p.st--;
    const ok = !froz && !p.st; let want = 0;
    if (!froz) for (let k = 0; k < 3; k++) if (edge & POW[k]) usePower(S, i, k, ev);
    if (ok) {
      want = ((bits & RIGHT ? 1 : 0) - (bits & LEFT ? 1 : 0)) * 440 * C.sp;
      if (bits & JUMP && p.y <= 0) { p.vy = 1000 * C.ju * (small ? 0.8 : 1); ev && ev.push({ k: 'jump', i }); }
      if (edge & (LOW | HIGH) && p.kt <= 0) { p.kt = 20; p.kk = edge & LOW ? 0 : 1; p.hit = 0; ev && ev.push({ k: 'swing', i }); }
    }
    const a = p.st || froz ? 900 : p.y > 0 ? 3000 : 4600; p.vx += clamp(want - p.vx, -a * DT, a * DT);
    p.vy -= 2650 * DT; p.x += p.vx * DT; p.y += p.vy * DT; if (p.y <= 0) { if (p.vy < -500 && ev) ev.push({ k: 'land', i }); p.y = 0; p.vy = 0; }
    const lo = GW + 62; if (p.x < lo) { p.x = lo; p.vx = Math.max(0, p.vx); } if (p.x > W - lo) { p.x = W - lo; p.vx = Math.min(0, p.vx); }
    if (p.kt > 0) {
      p.kt--; const n = 20 - p.kt;
      if (n >= 2 && n <= 10) {
        const s = p.bs, fx = p.x + d * 52 * s, fy = p.y + 34 * s, fr = 44 * s, b = S.b;
        if (!(p.hit & 1) && S.ph === PH.PLAY && Math.hypot(b.x - fx, b.y - fy) < fr + R) {
          p.hit |= 1; const f = p.f[ALOV] > 0, k = C.ki * (f ? 1.55 : 1) * (small ? 0.82 : 1), air = p.y > 40;
          if (p.kk) { b.vx = d * 700 * k + p.vx * 0.35; b.vy = 900 * Math.min(k, 1.2); } else { b.vx = d * 1160 * k + p.vx * 0.3; b.vy = (air ? -60 : 235) + (b.y - fy) * 2; }
          b.w = -d * 14; b.by = i; b.fire = f ? 80 : 0; if (f) p.f[ALOV] = 0; p.en = Math.min(100, p.en + 4); ev && ev.push({ k: 'kick', i, x: b.x, y: b.y, f, hi: p.kk });
        }
        if (!(p.hit & 2) && !q.im && Math.hypot(q.x - fx, q.y + 40 * q.bs - fy) < fr + 30 * q.bs) {
          p.hit |= 2; q.vx = d * 560; q.vy = Math.max(q.vy, 270); q.st = 15; q.im = 75; ev && ev.push({ k: 'foul', i: 1 - i, x: q.x, y: q.y + 60 });
        }
      }
    }
  }
  function bodies(S) {
    const [a, b] = S.p, ay = headY(a), by = headY(b), m = headR(a) + headR(b), dx = b.x - a.x, dy = by - ay, d = Math.hypot(dx, dy) || 1; if (d >= m) return;
    const o = m - d;
    if (Math.abs(dy) > m * 0.72) {                                // biri o birinin başına düşür: tullanır
      const u = dy > 0 ? b : a, s = (u.x >= (u === a ? b : a).x ? 1 : -1); if (u.vy < 0) u.vy = 420; u.x += s * 3; u.vx += s * 40; u.y += o * 0.5; return;
    }
    const s = dx >= 0 ? 1 : -1; a.x -= s * o / 2; b.x += s * o / 2; const v = (a.vx + b.vx) / 2; if ((a.vx - b.vx) * s > 0) { a.vx = v; b.vx = v; }
    const lo = GW + 62; [[a, b], [b, a]].forEach(([p, q]) => { const c = clamp(p.x, lo, W - lo); q.x = clamp(q.x + c - p.x, lo, W - lo); p.x = c; });
  }

  function moveBall(S, ev) {
    const b = S.b, h = DT / 3; let snd = 0;
    if (b.fire > 0) b.fire--;
    for (let i = 0; i < 2; i++) {
      const p = S.p[i], d = dir(i);
      if (p.f[MAQ] > 0) { const dx = p.x + d * 84 - b.x, dy = p.y + 60 - b.y, m = Math.hypot(dx, dy) || 1; b.vx += (dx / m * 3400 - b.vx * 3.2) * DT; b.vy += (dy / m * 3400 + 1500 - b.vy * 3.2) * DT; }
      if (p.f[KUL] > 0) b.vx += d * 1050 * DT;
      const g = GH * (S.p[1 - i].f[QAPI] > 0 ? 1.42 : 1); S.gh[i] += clamp(g - S.gh[i], -4, 4);
    }
    for (let n = 0; n < 3; n++) {
      b.vy -= (b.fire ? 700 : 1500) * h; const dr = Math.exp(-0.16 * h); b.vx *= dr; b.vy *= dr; b.x += b.vx * h; b.y += b.vy * h; b.a += b.w * h;
      let touch = 0;
      for (let j = 0; j < 2; j++) {                                // sıra növbə ilə dəyişir: heç bir tərəfin üstünlüyü yoxdur
        const i = (j + S.t + n) & 1, p = S.p[i], hr = headR(p), hy = headY(p), up = p.vy > 100 ? 190 : 0, was = b.fire && b.by !== i;
        const low = b.y < R + 16 && p.y < 12;                       // yerdəki topu baş deyil, ayaq itələyir
        const v = low ? 0 : circle(b, p.x, hy, hr, 0.62, p.vx, p.vy, up), u = circle(b, p.x, low ? b.y : p.y + 30 * p.bs, 29 * p.bs, 0.2, p.vx, p.vy, 0); if (v || u) touch |= 1 << i;
        if (v > 60 || u > 60) {
          snd = Math.max(snd, v, u); if (was) { p.vx = -dir(i) * 620; p.vy = 330; p.st = 42; p.im = 90; b.fire = 0; ev && ev.push({ k: 'burn', i, x: p.x, y: hy }); }
          if (v > 60) ev && ev.push({ k: 'head', i, v, x: b.x, y: b.y }); b.by = i;
        }
      }
      if (b.y < R) { b.y = R; if (b.vy < 0) { if (b.vy < -160) { snd = Math.max(snd, -b.vy); ev && ev.push({ k: 'ground', v: -b.vy, x: b.x }); b.vy *= -0.7; } else b.vy = 0; b.vx *= b.vy ? 0.96 : 1; } b.vx *= Math.exp(-0.75 * h); b.w += (-b.vx / R - b.w) * 0.2; }
      if (b.y > TOP) { b.y = TOP; b.vy = -Math.abs(b.vy) * 0.6; }
      for (let i = 0; i < 2; i++) {                                // qapılar: dirək, tor, üst tir, divar
        const s = dir(i), gx = i ? W - b.x : b.x, gh = S.gh[i]; let vx = b.vx * s, x = gx;
        if (S.p[i].f[DIVAR] > 0 && x < GW + R + 10 && x > GW - 60 && b.y < gh + 70) { x = GW + R + 10; if (vx < 0) { if (vx < -120) ev && ev.push({ k: 'wall', x: i ? W - GW : GW, y: b.y }); vx *= -0.75; } }
        b.x = i ? W - x : x; b.vx = vx * s;
        if (circle(b, i ? W - GW : GW, gh, 9, 0.62, 0, 0, 0) > 60) ev && ev.push({ k: 'post', x: b.x, y: b.y });
        x = i ? W - b.x : b.x; vx = b.vx * s;
        if (x < GW && b.y > gh) { if (b.y < gh + 9 + R) { b.y = gh + 9 + R; if (b.vy < 0) b.vy *= -0.45; vx += 900 * h; } }
        else if (x < GW && b.y > gh - 9 - R) { b.y = gh - 9 - R; if (b.vy > 0) b.vy *= -0.4; }
        if (x < R) { x = R; if (vx < 0) vx *= b.y < gh ? -0.18 : -0.7; }
        if (x < GW && b.y < gh) { vx *= Math.exp(-2.4 * h); if (S.ph === PH.PLAY && !S.pred && x < GW - 12) goal(S, 1 - i, ev); }
        b.x = i ? W - x : x; b.vx = vx * s;
      }
      if (touch === 3 && b.y < 200) { b.vy = Math.max(b.vy, 640); b.y += 6; }   // iki oyunçu arasında sıxılan top yuxarı çıxır
    }
    const v = Math.hypot(b.vx, b.vy), lim = b.fire ? 2100 : 1650; if (v > lim) { b.vx *= lim / v; b.vy *= lim / v; }
    if (S.ph === PH.PLAY) { if (v < 45) S.stall++; else S.stall = 0; if (S.stall > 200) { S.stall = 0; b.vy = 760; b.vx = b.x < W / 2 ? 130 : -130; } }
    if (snd && ev) ev.push({ k: 'bump', v: snd });
  }
  function goal(S, i, ev) {
    S.sc[i]++; S.last = i; S.ph = PH.GOAL; S.pt = 135; S.p[1 - i].en = Math.min(100, S.p[1 - i].en + 18); ev && ev.push({ k: 'goal', i, own: S.b.by === 1 - i });
  }
  function step(S, b0, b1, ev) {
    S.t++;
    if (S.ph === PH.OVER) return;
    if (S.ph === PH.READY) {
      if (S.pt > 0) S.pt--; S.p[0].pv = b0; S.p[1].pv = b1; if (S.pt % 60 === 0 && ev) ev.push({ k: S.pt ? 'tick' : 'whistle', n: S.pt / 60 }); if (!S.pt) S.ph = PH.PLAY; return;
    }
    const play = S.ph === PH.PLAY, mask = play ? 255 : LEFT | RIGHT | JUMP;
    movePlayer(S, 0, b0 & mask, ev); movePlayer(S, 1, b1 & mask, ev); bodies(S); moveBall(S, ev);
    if (S.ph === PH.GOAL) {
      if (S.pt > 0) S.pt--; if (S.pt || S.pred) return; if (S.gold) return over(S, ev);
      kickoff(S); S.pt = 60; return;
    }
    if (S.left > 0) S.left--; if (S.pred) return;
    if (!S.left) {
      if (S.sc[0] !== S.sc[1] || S.gold) return over(S, ev);
      S.gold = 1; S.left = 45 * HZ; S.last = -1; kickoff(S); S.pt = 180; ev && ev.push({ k: 'gold' });
    } else if (S.left <= 5 * HZ && S.left % HZ === 0 && ev) ev.push({ k: 'last', n: S.left / HZ });
  }
  function over(S, ev) { S.ph = PH.OVER; ev && ev.push({ k: 'over' }); }

  /* ---------- şəbəkə üçün sıxılmış vəziyyət ---------- */
  const PK = ['x', 'y', 'vx', 'vy', 'kt', 'kk', 'hit', 'pv', 'en', 'hs', 'bs', 'st', 'im'], BK = ['x', 'y', 'vx', 'vy', 'a', 'w', 'fire', 'by'], r2 = v => Math.round(v * 100) / 100;
  function pack(S) { const a = [S.t, S.ph, S.pt, S.left, S.gold, S.sc[0], S.sc[1], S.last, r2(S.gh[0]), r2(S.gh[1]), S.stall]; BK.forEach(k => a.push(r2(S.b[k]))); S.p.forEach(p => { PK.forEach(k => a.push(r2(p[k]))); p.f.forEach(v => a.push(v)); }); return a; }
  const SIZE = 11 + BK.length + 2 * (PK.length + 8);
  function unpack(a, cfg) {
    const S = make(cfg); let i = 0; S.t = a[i++]; S.ph = a[i++]; S.pt = a[i++]; S.left = a[i++]; S.gold = a[i++]; S.sc = [a[i++], a[i++]]; S.last = a[i++]; S.gh = [a[i++], a[i++]]; S.stall = a[i++];
    BK.forEach(k => { S.b[k] = a[i++]; }); S.p.forEach(p => { PK.forEach(k => { p[k] = a[i++]; }); for (let k = 0; k < 8; k++) p.f[k] = a[i++]; }); return S;
  }

  /* ---------- bot ---------- */
  const LV = [{ every: 17, err: 80, look: 0.22, sp: 0.72, pow: 0.003, miss: 0.35 }, { every: 11, err: 46, look: 0.36, sp: 0.84, pow: 0.008, miss: 0.2 }, { every: 3, err: 6, look: 0.6, sp: 1, pow: 0.05, miss: 0 }];
  function Bot(i, level) {
    const L = LV[level] || LV[1], d = dir(i); let bits = 0, n = 0, slot = -1, tap = 0;
    const X = x => i ? W - x : x;                                  // öz qapısı həmişə solda
    function land(S) {                                             // topun baş hündürlüyünə düşəcəyi yer
      let x = S.b.x, y = S.b.y, vx = S.b.vx, vy = S.b.vy, t = 0; while (t < L.look * 2) { vy -= 1500 / 30; x += vx / 30; y += vy / 30; t += 1 / 30; if (x < R) { x = R; vx *= -0.7; } if (x > W - R) { x = W - R; vx *= -0.7; } if (y < 150 && vy < 0) break; } return { x: X(x), t };
    }
    return function (S) {
      if (S.ph !== PH.PLAY) { bits = 0; return 0; }
      if (n-- > 0) return tap > 0 && --tap === 0 ? bits &= ~(LOW | HIGH | POW[0] | POW[1] | POW[2]) : bits;
      n = Math.floor(L.every * (0.7 + Math.random() * 0.6)); bits = 0;
      const p = S.p[i], q = S.p[1 - i], b = S.b, px = X(p.x), bx = X(b.x), qx = X(q.x), bvx = b.vx * d, e = (Math.random() - 0.5) * L.err, dx = bx - px, near = Math.hypot(dx - 52, b.y - p.y - 34);
      const L1 = land(S); let go = px;
      const threat = bvx < -250 && bx > px - 40 || b.y > 230;
      if (bx < px - 6) go = bx - 95;                               // top arxadadır: qapıya qayıt
      else if (b.y > 170) go = L1.x - 40; else go = bx - 46;
      if (threat && bx > W * 0.5 && level > 0) go = Math.min(go, W * 0.36);
      if (S.p[i].f[DIVAR] <= 0 && bx > W * 0.7 && qx < bx) go = Math.min(go, W * 0.62);
      go = clamp(go + e, GW + 64, W - 260);
      let m = go > px + 14 ? 1 : go < px - 14 ? -1 : 0; if (m && Math.random() > L.sp) m = 0; if (m) bits |= m * d > 0 ? RIGHT : LEFT;
      if (bx < px - 6 && dx > -130 && b.y < 120 && p.y <= 0) bits |= JUMP;   // topun üstündən tullan
      if (dx > -30 && dx < 150 && b.y > p.y + 165 && b.y < 350 && (b.vy < 250) && Math.random() > L.miss) bits |= JUMP;
      if (bvx < -500 && dx > 0 && dx < 330 && b.y > 120 && b.y < 330 && Math.random() > L.miss) bits |= JUMP;
      if (near < 86 + (b.vx * d < -300 ? 40 : 0) && dx > -10 && Math.random() > L.miss * 0.6) { const block = qx > px && qx - px < 330 && q.y < 60; bits |= block && Math.random() < 0.75 || px < W * 0.32 && Math.random() < 0.5 ? HIGH : LOW; tap = 3; }
      else if (level === 2 && qx - px < 120 && qx > px && Math.random() < 0.12) { bits |= LOW; tap = 3; }
      if (p.y > 0 && p.y < 4 && level < 1) bits &= ~JUMP;
      for (let k = 0; k < 3; k++) {
        const id = S.cfg.pw[i][k]; if (p.en < POWERS[id].cost || p.f[id]) continue; let w = 0.6;
        if (id === DIVAR) w = bvx < -350 && bx < W * 0.45 ? 14 : 0; if (id === BUZ) w = dx > 0 && dx < 260 ? 5 : 0.2; if (id === ALOV) w = near < 200 ? 6 : 0; if (id === QAPI || id === KUL) w = bx > W * 0.45 && dx > 0 ? 4 : 0; if (id === MAQ) w = dx > 0 && dx < 600 ? 3 : 0;
        if (Math.random() < L.pow * w * L.every / 4) { bits |= POW[k]; tap = tap || 3; break; }
      }
      return bits;
    };
  }
  root.KT = { W, GW, GH, R, HR, TOP, HZ, DT, PH, LEFT, RIGHT, JUMP, LOW, HIGH, POW, CHARS, POWERS, SIZE, make, step, pack, unpack, Bot, headY, headR, dir, clamp };
})(typeof window !== 'undefined' ? window : globalThis);
