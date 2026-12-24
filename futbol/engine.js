/* Mini Futbol — fizika, qaydalar və botlar. DOM yoxdur: həm oyun, həm də test bu faylı işlədir.
   Saniyədə 60 addım. Koordinatların başlanğıcı meydançanın mərkəzidir.
   Komanda 0 = qırmızı, 1 = mavi. S.dir[t] = komandanın hücum istiqaməti (+1 sağa, -1 sola). */
(function (root) {
  'use strict';
  var HZ = 60, PR = 15, BR = 10, POST = 7, MX = 50, MY = 32, DEPTH = 34, CIRC = 72;
  var SIZE = [{ w: 300, h: 145, g: 54 }, { w: 370, h: 175, g: 64 }, { w: 460, h: 215, g: 74 }];
  /* Örtük: oyunçunun sürəti hər yerdə eynidir, dəyişən ətalət və topun diyirlənməsidir */
  var SURF = [{ acc: .1, pd: .96, bd: .99 }, { acc: .125, pd: .95, bd: .986 }, { acc: .055, pd: .978, bd: .9945 }];
  var KICK = [3.8, 5, 6.3];
  var T = { count: 180, goal: 150, half: 300, wait: 480, golden: 180 * HZ, stuck: 900 };
  var RULES = { fmt: [1, 2], time: [3, 5, 10], goals: [0, 3, 5, 10], tie: [0, 1], size: [0, 1, 2], surf: [0, 1, 2], kick: [0, 1, 2], swap: [1, 0] };
  var DEF = { fmt: 1, time: 5, goals: 0, tie: 1, size: 1, surf: 0, kick: 1, swap: 1 };
  var PH = ['count', 'kick', 'play', 'goal', 'half', 'over'];

  function cfg(o) { var r = {}; Object.keys(RULES).forEach(function (k) { var v = Number(o && o[k]); r[k] = RULES[k].indexOf(v) >= 0 ? v : DEF[k]; }); return r; }
  var GEO = SIZE.map(function (s) { return [{ w: s.w, h: s.h, g: Math.round(s.g * .72) }, s]; });     // 1 × 1 oyunda qapı kiçikdir
  function geo(c) { return GEO[c.size][c.fmt - 1]; }
  function disc(x, y) { return { x: x, y: y, vx: 0, vy: 0 }; }

  function create(o, teams) {
    var c = cfg(o), S = { c: c, tick: 0, ph: 'count', pt: 0, per: 1, clk: 0, sc: [0, 0], dir: [1, -1], ko: 0, b: disc(0, 0), win: -2, ff: 0, last: -1, prev: -1, goals: [], nk: 0, nb: 0, nw: 0, still: 0, ax: 0, ay: 0 };
    S.P = teams.map(function (t) { var p = disc(0, 0); p.team = t; p.ix = p.iy = 0; p.k = p.kl = 0; return p; });
    place(S); return S;
  }
  function place(S) {
    var f = geo(S.c), n = [0, 0];
    S.b = disc(0, 0); S.still = 0; S.ax = S.ay = 0; S.last = S.prev = -1;
    S.P.forEach(function (p) {
      var j = n[p.team]++, d = S.dir[p.team];
      p.x = -d * f.w * (j ? .7 : S.ko === p.team ? .3 : .45); p.y = S.c.fmt === 2 ? (j ? 45 : -30) * d : 0; p.vx = p.vy = 0; p.kl = 0;
    });
  }
  function go(S, ph) { S.ph = ph; S.pt = 0; }
  function halfT(c) { return c.time * 30 * HZ; }                 // ümumi vaxt iki tayma bərabər bölünür
  function limit(S) { return S.per === 3 ? T.golden : halfT(S.c); }
  function finish(S) { S.win = S.sc[0] === S.sc[1] ? -1 : S.sc[0] > S.sc[1] ? 0 : 1; S.nw++; go(S, 'over'); }
  function forfeit(S, team) { if (S.ph === 'over') return; S.win = 1 - team; S.ff = 1; S.nw++; go(S, 'over'); }
  function endPeriod(S) {
    if (S.per === 1) { S.nw++; go(S, 'half'); return; }
    if (S.per === 2 && S.sc[0] === S.sc[1] && S.c.tie) { S.nw++; go(S, 'half'); return; }
    finish(S);
  }
  function nextPeriod(S) {
    S.per++; S.clk = 0; S.ko = S.per === 2 ? 1 : 0;
    if (S.c.swap) S.dir = [-S.dir[0], -S.dir[1]];
    place(S); go(S, 'count');
  }
  function goal(S, team) {
    S.sc[team]++; var by = S.last, og = 0;
    if (by >= 0 && S.P[by].team !== team) { if (S.prev >= 0 && S.P[S.prev].team === team) by = S.prev; else og = 1; }
    S.goals.push({ t: team, by: by, og: og, per: S.per, clk: S.clk }); S.ko = 1 - team; S.nw++; go(S, 'goal');
  }
  function touch(S, i) { if (S.last !== i) { S.prev = S.last; S.last = i; } }

  function hit(a, ia, b, ib) {                    // iki dairənin toqquşması
    var dx = a.x - b.x, dy = a.y - b.y, R = a.r + b.r, d2 = dx * dx + dy * dy; if (d2 >= R * R) return 0;
    var d = Math.sqrt(d2); if (d < 1e-6) { dx = 1; dy = 0; d = 1; } var nx = dx / d, ny = dy / d, o = R - d, s = ia + ib;
    a.x += nx * o * ia / s; a.y += ny * o * ia / s; b.x -= nx * o * ib / s; b.y -= ny * o * ib / s;
    var v = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny; if (v >= 0) return .001;
    var j = -v * 1.25; a.vx += nx * j * ia / s; a.vy += ny * j * ia / s; b.vx -= nx * j * ib / s; b.vy -= ny * j * ib / s; return -v;
  }

  /* pred = true: qonağın brauzerində proqnoz — qol, saat və mərhələ dəyişmir */
  function step(S, pred) {
    S.tick++;
    if (S.ph === 'over') return;
    S.pt++;
    if (!pred) {
      if (S.ph === 'goal' && S.pt >= T.goal) {
        if (S.per === 3 || (S.c.goals && Math.max(S.sc[0], S.sc[1]) >= S.c.goals)) { finish(S); return; }
        place(S); go(S, 'kick');
      } else if (S.ph === 'half' && S.pt >= T.half) nextPeriod(S);
      else if (S.ph === 'count' && S.pt >= T.count) { S.nw++; go(S, 'kick'); }
      else if (S.ph === 'kick' && S.pt >= T.wait) go(S, 'play');
    }
    if (S.ph === 'count' || S.ph === 'half') return;
    var f = geo(S.c), m = SURF[S.c.surf], b = S.b, P = S.P, i, j, p, q, d;
    b.r = BR;
    for (i = 0; i < P.length; i++) {
      p = P[i]; p.r = PR; var ix = p.ix, iy = p.iy, l = Math.hypot(ix, iy); if (l > 1) { ix /= l; iy /= l; }
      if (!p.k) p.kl = 0;
      if (p.k && !p.kl && S.ph !== 'goal') {
        var dx = b.x - p.x, dy = b.y - p.y; d = Math.hypot(dx, dy) || 1;
        if (d - PR - BR < 4) { b.vx += dx / d * KICK[S.c.kick]; b.vy += dy / d * KICK[S.c.kick]; p.kl = 1; S.nk++; touch(S, i); }
      }
      var a = m.acc * (p.k && !p.kl ? .75 : 1); p.vx = (p.vx + ix * a) * m.pd; p.vy = (p.vy + iy * a) * m.pd; p.x += p.vx; p.y += p.vy;
    }
    d = Math.hypot(b.vx, b.vy); if (d > 11) { b.vx *= 11 / d; b.vy *= 11 / d; }
    b.x += b.vx; b.y += b.vy; b.vx *= m.bd; b.vy *= m.bd;
    for (i = 0; i < P.length; i++) for (j = i + 1; j < P.length; j++) hit(P[i], .5, P[j], .5);
    for (i = 0; i < P.length; i++) if (hit(P[i], .5, b, 1)) touch(S, i);
    /* dirəklər */
    for (var sx = -1; sx < 2; sx += 2) for (var sy = -1; sy < 2; sy += 2) {
      var o = { x: sx * f.w, y: sy * f.g, vx: 0, vy: 0, r: POST };
      for (i = 0; i < P.length; i++) { hit(P[i], 1, o, 0); }
      if (hit(b, 1, o, 0) > .6) S.nb++;
    }
    /* oyunçular: xəttdən kənara çıxa bilər, hasardan yox */
    for (i = 0; i < P.length; i++) {
      p = P[i]; var X = f.w + MX - PR, Y = f.h + MY - PR;
      if (p.x > X) { p.x = X; if (p.vx > 0) p.vx = 0; } if (p.x < -X) { p.x = -X; if (p.vx < 0) p.vx = 0; }
      if (p.y > Y) { p.y = Y; if (p.vy > 0) p.vy = 0; } if (p.y < -Y) { p.y = -Y; if (p.vy < 0) p.vy = 0; }
      if (S.ph === 'kick') {                     // top oyuna girənə qədər hər kəs öz yarısında
        q = S.dir[p.team]; var lim = p.team === S.ko ? 0 : -PR;
        if (p.x * q > lim) { p.x = lim * q; if (p.vx * q > 0) p.vx = 0; }
        if (p.team !== S.ko) { d = Math.hypot(p.x, p.y); if (d < CIRC + PR) { if (d < 1) { p.x = -q; p.y = 0; d = 1; } p.x *= (CIRC + PR) / d; p.y *= (CIRC + PR) / d; p.vx *= .5; p.vy *= .5; } }
      }
    }
    /* top: xətlərdən qayıdır, qapıya girir */
    var inG = Math.abs(b.y) < f.g, s = b.x < 0 ? -1 : 1;
    if (Math.abs(b.x) > f.w && (inG || Math.abs(b.x) > f.w + BR)) {
      if (Math.abs(b.y) > f.g - BR) { b.y = (b.y < 0 ? -1 : 1) * (f.g - BR); b.vy *= -.3; }
      if (Math.abs(b.x) > f.w + DEPTH - BR) { b.x = s * (f.w + DEPTH - BR); b.vx *= -.15; b.vy *= .6; }
    } else if (!inG && Math.abs(b.x) > f.w - BR) { b.x = s * (f.w - BR); if (b.vx * s > 0) { if (b.vx * s > .8) S.nb++; b.vx *= -.62; } }
    if (Math.abs(b.y) > f.h - BR && Math.abs(b.x) <= f.w) { q = b.y < 0 ? -1 : 1; b.y = q * (f.h - BR); if (b.vy * q > 0) { if (b.vy * q > .8) S.nb++; b.vy *= -.62; } }
    if (pred) return;
    if (S.ph === 'kick' && (b.x || b.y)) go(S, 'play');
    if (S.ph !== 'play') return;
    S.clk++;
    if (Math.abs(b.x) > f.w + BR) { goal(S, S.dir[0] === s ? 0 : 1); return; }
    if (Math.hypot(b.x - S.ax, b.y - S.ay) > 28) { S.ax = b.x; S.ay = b.y; S.still = 0; }
    else if (++S.still > T.stuck) { S.ko = 1 - S.ko; S.nw++; place(S); go(S, 'kick'); }
    if (S.clk >= limit(S)) endPeriod(S);
  }

  /* ---------- botlar: 0 asan, 1 orta, 2 çətin ---------- */
  var LV = [{ d: 17, n: 46, m: .72, sh: .55 }, { d: 12, n: 24, m: .84, sh: .8 }, { d: 3, n: 5, m: 1, sh: .8 }];
  function bot(S, i, level, M, rnd) {            // M: botun yaddaşı {} — zəng edən saxlayır
    rnd = rnd || Math.random; var p = S.P[i], L = LV[level], b = S.b, f = geo(S.c), bd = SURF[S.c.surf].bd;
    if (M.w > 0) { M.w--; } else { M.w = L.d + (rnd() * L.d * .5 | 0); think(); }
    p.ix = M.ix; p.iy = M.iy; p.k = 0;
    /* zərbə qərarı hər addımda, çünki top ayaqda bir an qalır */
    var dx = b.x - p.x, dy = b.y - p.y, d = Math.hypot(dx, dy) || 1, q = S.dir[p.team];
    if (M.cd > 0) M.cd--;
    if (d < PR + BR + 3.5 && !(M.cd > 0) && (S.ph === 'play' || S.ph === 'kick')) {
      var ux = dx / d, uy = dy / d, vx = b.vx + ux * KICK[S.c.kick], vy = b.vy + uy * KICK[S.c.kick], go_ = false;
      var gd = f.w - b.x * q;                    // rəqib qapısına məsafə
      if (vx * q > .5) {
        var y = b.y + vy / (vx * q) * gd, y2 = y; if (Math.abs(y) > f.h) y2 = (y > 0 ? 1 : -1) * 2 * f.h - y;
        if (Math.abs(y) < f.g - 9 + L.n * .3 && gd < f.w * L.sh) go_ = true;
        else if (level === 2 && Math.abs(y2) < f.g - 14 && gd < f.w * .8) go_ = true;   // bortdan qaytarma
        var near = S.P.some(function (o) { return o.team !== p.team && Math.hypot(o.x - b.x, o.y - b.y) < 48; });
        if (ux * q > .35 && (b.x * q < -f.w * .45 || (near && S.c.fmt === 2 && b.x * q < f.w * .3))) go_ = true;                      // uzaqlaşdır
        if (S.ph === 'kick' && ux * q > .5) go_ = true;
      }
      if (S.still > 240) go_ = go_ || rnd() < .1;
      if (go_) { p.k = 1; M.cd = 14 + L.d; }
    }
    function think() {
      var q = S.dir[p.team], di = Math.hypot(b.x - p.x, b.y - p.y), t = Math.min(level ? 45 : 20, di / 2.6), k = (1 - Math.pow(bd, t)) / (1 - bd);
      var X = clamp(b.x + b.vx * k, f.w - BR), Y = clamp(b.y + b.vy * k, f.h - BR), sup = false;
      var cost = function (o) { return Math.hypot(o.x - X, o.y - Y) + ((o.x - X) * q > 0 ? 70 : 0); }, mine = cost(p);
      S.P.forEach(function (o, j) { if (j !== i && o.team === p.team && cost(o) + (j < i ? -6 : 6) < mine) sup = true; });
      if (S.ph === 'kick' && S.ko !== p.team) return move(-q * f.w * (sup || S.c.fmt === 1 ? .82 : .4), 0);
      if (sup) {                                 // yoldaş topdadır: qapı ilə topun arasında dur
        var adv = b.x * q > 0 ? .58 : .4, tx = -q * f.w + (X + q * f.w) * adv, ty = Y * (b.x * q > 0 ? -.35 : .55);
        return move(tx, ty);
      }
      /* təkəm və rəqib topa daha yaxındır: qapını bağla */
      var foe = 1e9; S.P.forEach(function (o) { if (o.team !== p.team) foe = Math.min(foe, Math.hypot(o.x - X, o.y - Y) + ((o.x - X) * q < 0 ? 70 : 0)); });
      if (S.c.fmt === 1 && level && foe + 12 < mine && Math.hypot(b.x - p.x, b.y - p.y) > 50) {
        var hx = -q * (f.w - 6) - X, hy = -Y, hl = Math.hypot(hx, hy) || 1, hd = Math.max(Math.min(hl, 60), hl * .5); return move(X + hx / hl * hd, Y + hy / hl * hd);
      }
      /* nişan: qapının rəqiblərdən uzaq küncü */
      var gy = 0; if (level) { var best = -1; [-.55, 0, .55].forEach(function (a) { var y = a * f.g, m = 1e9; S.P.forEach(function (o) { if (o.team !== p.team) m = Math.min(m, Math.abs(o.y - y) + Math.abs(o.x - q * f.w) * .25); }); if (m > best) { best = m; gy = y; } }); }
      gy += (rnd() - .5) * 2 * L.n;
      var ax = q * (f.w + 10) - X, ay = gy - Y, al = Math.hypot(ax, ay) || 1; ax /= al; ay /= al;
      var rx = p.x - X, ry = p.y - Y, along = rx * ax + ry * ay, side = rx * -ay + ry * ax, sg = side < 0 ? -1 : 1;
      if (S.still > 300 && rnd() < .5) return move(X + (rnd() - .5) * 120, Y + (rnd() - .5) * 120);
      if (along > -8) {                          // topun yanlış tərəfindəyik: ətrafından dolan
        if (Math.abs(Y) > f.h - 40 && Y * -(ax * sg) < 0) sg = -sg * (Math.abs(side) > 20 ? -1 : 1);
        return move(X - ax * 36 - ay * sg * 34, Y - ay * 36 + ax * sg * 34);
      }
      if (Math.abs(side) < 9 + L.n * .12) return move(X + ax * 30, Y + ay * 30);     // düz arxasındayıq: topu apar
      move(X - ax * 27, Y - ay * 27);
    }
    function move(tx, ty) {
      tx = clamp(tx, f.w + MX - PR); ty = clamp(ty, f.h + MY - PR);
      var dx = tx - p.x - p.vx * 9, dy = ty - p.y - p.vy * 9, d = Math.hypot(dx, dy);
      if (d < 4) { M.ix = M.iy = 0; return; } d = L.m / d; M.ix = dx * d; M.iy = dy * d;
    }
  }
  function clamp(v, m) { return v > m ? m : v < -m ? -m : v; }

  /* ---------- şəbəkə: vəziyyəti yığcam massivə çevir / yoxlayaraq geri aç ---------- */
  function r3(v) { return Math.round(v * 1000) / 1000; }
  function pack(S) {
    return [S.tick, PH.indexOf(S.ph), S.pt, S.per, S.clk, S.sc[0], S.sc[1], S.dir[0], S.ko, S.win, S.ff, S.nk, S.nb, S.nw, S.last, S.prev, r3(S.b.x), r3(S.b.y), r3(S.b.vx), r3(S.b.vy),
      S.P.map(function (p) { return [r3(p.x), r3(p.y), r3(p.vx), r3(p.vy), r3(p.ix), r3(p.iy), p.k ? 1 : 0, p.kl ? 1 : 0]; }), S.goals.map(function (g) { return [g.t, g.by, g.og, g.per, g.clk]; })];
  }
  function num(v, a, b) { v = Number(v); return v >= a && v <= b ? v : v > b ? b : a; }
  function int(v, a, b) { return Math.floor(num(v, a, b)); }
  function unpack(a, c, teams) {
    if (!Array.isArray(a) || a.length < 22 || !Array.isArray(a[20]) || a[20].length !== teams.length || !Array.isArray(a[21])) return null;
    var n = teams.length - 1, d = Number(a[7]) < 0 ? -1 : 1, D = 2000, S = { c: c, tick: int(a[0], 0, 1e9), ph: PH[int(a[1], 0, 5)], pt: int(a[2], 0, 1e9), per: int(a[3], 1, 3), clk: int(a[4], 0, 1e6), sc: [int(a[5], 0, 999), int(a[6], 0, 999)], dir: [d, -d], ko: int(a[8], 0, 1), win: int(a[9], -2, 1), ff: int(a[10], 0, 1), nk: int(a[11], 0, 1e9), nb: int(a[12], 0, 1e9), nw: int(a[13], 0, 1e9), last: int(a[14], -1, n), prev: int(a[15], -1, n), still: 0, ax: 0, ay: 0 };
    S.b = { x: num(a[16], -D, D), y: num(a[17], -D, D), vx: num(a[18], -20, 20), vy: num(a[19], -20, 20) };
    S.P = a[20].map(function (p, i) { p = Array.isArray(p) ? p : []; return { team: teams[i], x: num(p[0], -D, D), y: num(p[1], -D, D), vx: num(p[2], -20, 20), vy: num(p[3], -20, 20), ix: num(p[4], -1, 1), iy: num(p[5], -1, 1), k: p[6] ? 1 : 0, kl: p[7] ? 1 : 0 }; });
    S.goals = a[21].slice(0, 200).map(function (g) { g = Array.isArray(g) ? g : []; return { t: int(g[0], 0, 1), by: int(g[1], -1, n), og: int(g[2], 0, 1), per: int(g[3], 1, 3), clk: int(g[4], 0, 1e6) }; });
    return S;
  }

  root.FB = { HZ: HZ, PR: PR, BR: BR, POST: POST, MX: MX, MY: MY, DEPTH: DEPTH, CIRC: CIRC, geo: geo, RULES: RULES, DEF: DEF, T: T, cfg: cfg, halfT: halfT, create: create, step: step, bot: bot, limit: limit, forfeit: forfeit, pack: pack, unpack: unpack };
})(typeof window !== 'undefined' ? window : globalThis);
