/* PEYİN FERMASI — oyunun məntiqi (qrafikasız, node-da da işləyir).
   İnəklər yem yeyir və peyin salır, robotlar peyini toplama qutusuna daşıyır, konveyerlər
   paylayıcıya, paylayıcı isə ulduza görə satışa, kərmə presinə, biogaza və ya gübrəyə göndərir. */
import * as D from './data.js';

const rnd = (a, b) => a + Math.random() * (b - a);
const ri = (a, b) => Math.floor(rnd(a, b + 1));
const dist = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz);
const DEST = ['sale', 'press', 'biogas', 'mixer'];

/* ---------- konveyer xətti: nöqtələr üzrə yol, üstündə əşyalar s məsafəsində ---------- */
function makePath(pts) {
  const seg = []; let len = 0;
  for (let i = 1; i < pts.length; i++) { const l = dist(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1]); seg.push(l); len += l; }
  return { pts, seg, len };
}
export function pointAt(P, s) {
  let i = 0; s = Math.max(0, Math.min(P.len, s));
  while (i < P.seg.length - 1 && s > P.seg[i]) { s -= P.seg[i]; i++; }
  const a = P.pts[i], b = P.pts[i + 1], t = P.seg[i] ? s / P.seg[i] : 0;
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, Math.atan2(b[0] - a[0], b[1] - a[1])];
}

/* xətlərin həndəsəsi: toplama qutularından paylayıcıya, paylayıcıdan hər maşına düz yol */
export function geometry(L) {
  const S0 = L.sorter, G = { lines: {}, ends: {} };
  const out = (to, r0, r1) => { const dx = to[0] - S0[0], dz = to[1] - S0[1], l = Math.hypot(dx, dz), ux = dx / l, uz = dz / l; return makePath([[S0[0] + ux * r0, S0[1] + uz * r0], [to[0] - ux * r1, to[1] - uz * r1]]); };
  L.pens.forEach((p, i) => {
    const h = p.hopper, dx = S0[0] - h[0], dz = S0[1] - h[1], l = Math.hypot(dx, dz);
    G.lines['h' + i] = makePath([[h[0] + dx / l * 0.75, h[1] + dz / l * 0.75], [S0[0] - dx / l * 0.75, S0[1] - dz / l * 0.75]]);
  });
  G.lines.sale = out(L.sale, 0.85, 0.7);
  G.lines.press = out(L.pads.press, 0.85, 0.9);
  G.lines.biogas = out(L.pads.biogas, 0.85, 2.35);
  G.lines.mixer = out(L.pads.mixer, 0.85, 0.8);
  return G;
}

/* ---------- yeni oyun ---------- */
function newCow(S, p, L) {
  const pen = L.pens[p], used = new Set(); S.pens.forEach(q => q.cows.forEach(c => used.add(c.name)));
  const free = D.COW_NAMES.filter(n => !used.has(n));
  const name = free.length ? free[ri(0, free.length - 1)] : 'İnək ' + S.nid;
  return { id: S.nid++, name, col: D.COW_COLS[ri(0, D.COW_COLS.length - 1)], x: pen.c[0] + rnd(-4, 4), z: pen.c[1] + rnd(-3, 3), h: rnd(0, 6.28),
    tx: 0, tz: 0, wait: rnd(0, 3), next: rnd(8, D.DROP_EVERY), fed: false, ft: 'ot', mood: 0, st: 'idle', eat: 0, moo: rnd(20, 60), born: 0 };
}

export function fresh(L) {
  const S = {
    v: 1, money: 40, xp: 0, lvl: 1, t: 0, clock: 0.3, earned: 0, nid: 1,
    stock: { saman: 20, ot: 30, yonca: 0, quvve: 0 },
    pens: L.pens.map((_, i) => ({ own: i === 0, feed: 'ot', trough: i === 0 ? 14 : 0, big: false, autofeed: false, conveyor: false, grow: false, fert: 0, hop: [], cows: [] })),
    pats: [], robots: [], barrow: [], barrowLvl: 0, shovel: false, robo2: false, boots: false,
    b: { sorter: false, windmill: false, press: false, biogas: false, mixer: false },
    route: [null, 'biogas', 'sale', 'sale', 'press', 'press'],
    items: {}, buf: { press: [], biogas: [], mixer: [] }, prog: { press: 0, biogas: 0, mixer: 0, wind: 0 },
    power: 0, bags: 0, autoSpread: false,
    rivals: D.RIVALS.map(r => r[1]),
    stats: { pats: 0, sold: 0, kerme: 0, kwh: 0, bags: 0, pets: 0, cows: 3 },
    tut: 0
  };
  for (let k = 0; k < 3; k++) S.pens[0].cows.push(newCow(S, 0, L));
  // birinci gün: otlaqda bir neçə hazır peyin var, oyunçu dərhal nə edəcəyini görür
  for (let k = 0; k < 5; k++) S.pats.push({ id: S.nid++, p: 0, x: L.pens[0].c[0] + rnd(-6, 6), z: L.pens[0].c[1] + rnd(-4, 4), st: ri(1, 3), t: 999 });
  return S;
}

/* köhnə yaddaşı bu versiyaya uyğunlaşdırır */
function fix(S, L) {
  const F = fresh(L);
  for (const k in F) if (S[k] === undefined) S[k] = F[k];
  for (const k in F.b) if (S.b[k] === undefined) S.b[k] = false;
  for (const k in F.stock) if (S.stock[k] === undefined) S.stock[k] = 0;
  for (const k in F.buf) if (!Array.isArray(S.buf[k])) S.buf[k] = [];
  for (const k in F.prog) if (S.prog[k] === undefined) S.prog[k] = 0;
  for (const k in F.stats) if (S.stats[k] === undefined) S.stats[k] = 0;
  while (S.pens.length < L.pens.length) S.pens.push(F.pens[S.pens.length]);
  while (S.rivals.length < D.RIVALS.length) S.rivals.push(D.RIVALS[S.rivals.length][1]);
  return S;
}

export function create(L, saved) {
  const S = saved ? fix(saved, L) : fresh(L);
  const G = geometry(L);
  const ev = [];
  const me = { S, L, G, ev, tick, act: {} };
  const emit = (k, o) => { if (ev.length < 200) ev.push(Object.assign({ k }, o)); };

  /* ---------- pul və təcrübə ---------- */
  function gain(v, why) {
    if (v <= 0) return;
    S.money += v; S.earned += v; S.xp += v;
    while (S.lvl < D.MAX_LVL && S.xp >= D.xpFor(S.lvl + 1)) { S.lvl++; emit('lvl', { l: S.lvl }); }
    if (why) emit('cash', { v, why });
  }
  const spend = v => { if (S.money + 1e-9 < v) return false; S.money -= v; return true; };
  me.gain = gain;

  /* ---------- inəklər ---------- */
  // inəklər bir-birinin içinə girməsin: yaxın olanları yana itələ (yeyən inək yerində qalır)
  function separate(cows) {
    for (let i = 0; i < cows.length; i++) for (let j = i + 1; j < cows.length; j++) {
      const a = cows[i], b = cows[j]; let dx = b.x - a.x, dz = b.z - a.z; if (Math.hypot(dx, dz) < 1e-3) { dx = 0.01 * ((j % 3) - 1 || 1); dz = 0.007; } const d = Math.hypot(dx, dz);
      // uzunsov bədən: baş-quyruq istiqamətində daha uzaq dur
      const ax = Math.abs(dx * Math.sin(a.h) + dz * Math.cos(a.h)) / d, min = 1.15 + 0.8 * ax;
      if (d >= min) continue;
      const push = (min - d), ux = dx / d, uz = dz / d, pr = q => q.st === 'eat' ? 3 : q.st === 'toTrough' ? 2 : 1, pa = pr(a), pb = pr(b), wa = pa > pb ? 0 : pa < pb ? 1 : 0.5, wb = 1 - wa;
      a.x -= ux * push * wa; a.z -= uz * push * wa; b.x += ux * push * wb; b.z += uz * push * wb;
    }
  }
  function cowTick(c, p, dt) {
    const P = L.pens[p], pen = S.pens[p], hw = P.w / 2 - 1.1, hd = P.d / 2 - 1.1;
    c.next -= dt; c.mood = Math.max(0, c.mood - dt); c.moo -= dt;
    const trough = [P.trough[0], P.trough[1] + 1.45];      // baş yemliyin üstündə, içində deyil
    if (c.st === 'eat') { c.eat -= dt; if (c.eat <= 0) { c.st = 'idle'; c.wait = rnd(1, 4); } return; }
    if (!c.fed && c.next < 12 && pen.trough > 0 && c.st !== 'toTrough') {
      // yemlikdə iki yer var: tutulubsa, inək bir az gözləyir
      const slot = [-0.62, 0.62].find(o => !pen.cows.some(q => q !== c && (q.st === 'eat' || q.st === 'toTrough') && Math.abs(q.tx - (P.trough[0] + o)) < 0.3));
      if (slot !== undefined) { c.st = 'toTrough'; c.tx = P.trough[0] + slot; c.tz = trough[1]; c.tt = 0; }
    }
    if (c.st === 'toTrough' && (c.tt = (c.tt || 0) + dt) > 25) { c.st = 'idle'; c.wait = rnd(1, 3); }     // ilişib qalmasın
    if (c.st === 'toTrough' || c.st === 'walk') {
      const dx = c.tx - c.x, dz = c.tz - c.z, l = Math.hypot(dx, dz), sp = (c.st === 'toTrough' ? 0.9 : 0.55) * dt;
      if (l < (c.st === 'toTrough' ? 0.45 : 0.25)) {
        if (c.st === 'toTrough') {
          if (pen.trough > 0) { pen.trough = Math.max(0, pen.trough - 1); c.fed = true; c.ft = pen.feed; c.st = 'eat'; c.eat = 5; c.h = Math.PI; emit('eat', { id: c.id }); }
          else { c.st = 'idle'; c.wait = 2; }
        } else { c.st = 'idle'; c.wait = rnd(2, 7); }
      } else {
        const want = Math.atan2(dx, dz); let d = want - c.h; d = Math.atan2(Math.sin(d), Math.cos(d));
        c.h += Math.max(-2.2 * dt, Math.min(2.2 * dt, d));
        if (Math.abs(d) < 1.2) { const st = Math.min(sp, l); c.x += Math.sin(c.h) * st; c.z += Math.cos(c.h) * st; }
      }
    } else if (c.st === 'idle') {
      c.wait -= dt;
      if (c.wait <= 0) {
        c.st = 'walk'; c.tx = P.c[0] + rnd(-hw, hw); c.tz = P.c[1] + rnd(-hd, hd);
        if (Math.abs(c.tx - P.trough[0]) < 1.8 && c.tz < P.trough[1] + 1.8) c.tz = P.trough[1] + 1.9 + rnd(0, 2);   // yemliyin içinə girmə
      }
    }
    c.x = Math.max(P.c[0] - hw - 0.4, Math.min(P.c[0] + hw + 0.4, c.x));
    c.z = Math.max(P.c[1] - hd - 0.6, Math.min(P.c[1] + hd + 0.4, c.z));
    if (c.next <= 0) {
      if (c.fed) {
        const pats = S.pats.filter(q => q.p === p).length;
        if (pats < D.MAX_PATS) {
          const f = D.FEEDS[c.ft] || D.FEEDS.ot;
          let st = ri(f.st[0], f.st[1]) + (c.mood > 0 ? 1 : 0) + (pen.fert > 0 ? 1 : 0);
          st = Math.max(1, Math.min(5, st));
          const bx = c.x - Math.sin(c.h) * 1.05, bz = c.z - Math.cos(c.h) * 1.05;
          const pt = { id: S.nid++, p, x: Math.max(P.c[0] - P.w / 2 + 0.5, Math.min(P.c[0] + P.w / 2 - 0.5, bx)), z: Math.max(P.c[1] - P.d / 2 + 0.5, Math.min(P.c[1] + P.d / 2 - 0.5, bz)), st, t: 0 };
          S.pats.push(pt); emit('drop', { id: pt.id, cow: c.id });
        }
        c.fed = false; c.next = D.DROP_EVERY * rnd(0.85, 1.15);
      } else {
        c.next = 0;
        if (c.moo <= 0) { c.moo = rnd(14, 26); emit('moo', { id: c.id, hungry: true }); }
      }
    }
    if (c.moo <= 0) { c.moo = rnd(30, 80); emit('moo', { id: c.id }); }
  }

  /* ---------- robotlar ---------- */
  function robotTick(r, dt) {
    const P = L.pens[r.p], pen = S.pens[r.p], cap = S.robo2 ? 4 : 2, sp = (S.robo2 ? 2.4 : 1.6) * dt;
    const dep = [P.gate[0] + (P.gate[0] < 0 ? -0.75 : 0.75), P.hopper[1]];
    let tx, tz;
    if (r.load.length < cap) {
      let t = S.pats.find(q => q.id === r.tgt);
      if (!t) {
        const taken = new Set(S.robots.filter(o => o !== r).map(o => o.tgt)); let best = null, bd = 1e9;
        for (const q of S.pats) if (q.p === r.p && !taken.has(q.id) && q.t > 2) { const d = dist(r.x, r.z, q.x, q.z); if (d < bd) { bd = d; best = q; } }
        t = best; r.tgt = t ? t.id : -1;
      }
      if (t) { tx = t.x; tz = t.z; if (dist(r.x, r.z, tx, tz) < 0.55) { r.load.push(t.st); S.pats.splice(S.pats.indexOf(t), 1); r.tgt = -1; emit('rpick', { id: r.id, pat: t.id }); return; } }
    }
    if (tx === undefined) {
      if (r.load.length) {
        tx = dep[0]; tz = dep[1];
        if (dist(r.x, r.z, tx, tz) < 0.4) {
          if (pen.hop.length < D.HOPPER_CAP) { pen.hop.push(r.load.shift()); emit('hop', { p: r.p, from: [r.x, r.z] }); r.wait = 0.5; }
          return;
        }
      } else { tx = dep[0] + (P.gate[0] < 0 ? -1.4 : 1.4); tz = dep[1] - 1.2 - (r.id % 3) * 0.9; if (dist(r.x, r.z, tx, tz) < 0.3) return; }
    }
    if (r.wait > 0) { r.wait -= dt; return; }
    const want = Math.atan2(tx - r.x, tz - r.z); let d = want - r.h; d = Math.atan2(Math.sin(d), Math.cos(d));
    r.h += Math.max(-6 * dt, Math.min(6 * dt, d));
    if (Math.abs(d) < 0.9) { const st = Math.min(sp, Math.hypot(tx - r.x, tz - r.z)); r.x += Math.sin(r.h) * st; r.z += Math.cos(r.h) * st; }
    r.moving = 1;
  }

  /* ---------- konveyerlər və maşınlar ---------- */
  const lineOn = k => k[0] === 'h' ? S.pens[+k[1]].conveyor && S.b.sorter : k === 'sale' ? S.b.sorter : S.b[k];
  function put(k, st) { (S.items[k] = S.items[k] || []).push({ st, s: 0 }); }
  function room(k) { const a = S.items[k]; return !a || !a.length || a[a.length - 1].s > 0.42; }
  function route(st) {
    let d = S.route[st] || 'sale';
    if (d !== 'sale' && (!S.b[d] || S.buf[d].length >= 12)) d = 'sale';
    return d;
  }
  function arrive(k, st) {
    if (k[0] === 'h') { put(route(st), st); emit('sort', { st }); return; }
    if (k === 'sale') { S.stats.sold++; gain(D.VAL[st], 'belt'); return; }
    S.buf[k].push(st);
  }
  function lines(dt) {
    for (const k in G.lines) {
      const a = S.items[k]; if (!a || !a.length) continue;
      const P = G.lines[k], on = lineOn(k);
      if (!on) { a.forEach(it => arrive('sale', it.st)); a.length = 0; continue; }
      for (let i = 0; i < a.length; i++) {
        const lim = i === 0 ? P.len : a[i - 1].s - 0.42;
        a[i].s = Math.min(lim, a[i].s + D.BELT_SPEED * dt);
      }
      while (a.length && a[0].s >= P.len - 1e-6) arrive(k, a.shift().st);
    }
    S.pens.forEach((pen, i) => {
      if (!pen.hop.length || !lineOn('h' + i)) return;
      pen.hopT = (pen.hopT || 0) - dt;
      if (pen.hopT <= 0 && room('h' + i)) { put('h' + i, pen.hop.shift()); pen.hopT = 0.6; }
    });
  }
  function power(v) {
    S.power += v; S.stats.kwh += Math.max(0, v);
    if (S.power > D.BATTERY) { const x = S.power - D.BATTERY; S.power = D.BATTERY; gain(x * D.POWER_SELL, 'grid'); }
  }
  function machines(dt) {
    S.status = {};
    if (S.b.windmill) { S.prog.wind += dt; if (S.prog.wind >= 15) { S.prog.wind -= 15; power(1); } }
    if (S.b.biogas) {
      if (S.buf.biogas.length) { S.prog.biogas += dt; S.status.biogas = 'run'; if (S.prog.biogas >= 3) { S.prog.biogas = 0; const st = S.buf.biogas.shift(); power(st + 1); emit('gas', { v: st + 1 }); } }
      else S.status.biogas = 'idle';
    }
    if (S.b.press) {
      if (S.buf.press.length >= 3) {
        if (S.power >= 1) { S.prog.press += dt; S.status.press = 'run'; if (S.prog.press >= 5) { S.prog.press = 0; const g = S.buf.press.splice(0, 3); S.power -= 1; const v = Math.round(g.reduce((a, s) => a + D.VAL[s], 0) * 1.6); S.stats.kerme++; gain(v, 'kerme'); emit('kerme', { v }); } }
        else S.status.press = 'nopower';
      } else S.status.press = 'idle';
    }
    if (S.b.mixer) {
      if (S.buf.mixer.length >= 2) {
        if (S.stock.saman < 1) S.status.mixer = 'nostraw';
        else if (S.power < 1) S.status.mixer = 'nopower';
        else {
          S.prog.mixer += dt; S.status.mixer = 'run';
          if (S.prog.mixer >= 6) { S.prog.mixer = 0; S.buf.mixer.splice(0, 2); S.stock.saman -= 1; S.power -= 1; S.bags++; S.stats.bags++; emit('bag', {}); if (S.autoSpread) autoSpread(); }
        }
      } else S.status.mixer = 'idle';
    }
  }
  function autoSpread() {
    let best = -1, bf = 1e9;
    S.pens.forEach((p, i) => { if (p.own && p.cows.length && p.fert < bf) { bf = p.fert; best = i; } });
    if (best >= 0 && bf < D.FERT_TIME * 0.5 && S.bags > 0) { S.bags--; S.pens[best].fert += D.FERT_TIME; emit('spread', { p: best }); }
  }

  /* ---------- bir addım ---------- */
  function tick(dt) {
    dt = Math.min(dt, 1);
    S.t += dt; S.clock = (S.clock + dt / 480) % 1;
    S.pens.forEach((pen, p) => {
      if (!pen.own) return;
      pen.fert = Math.max(0, pen.fert - dt);
      if (pen.autofeed && pen.trough < 3) refill(p, true);
      pen.cows.forEach(c => cowTick(c, p, dt));
      separate(pen.cows);
      const P = L.pens[p];
      for (const c of pen.cows) {          // yemlik maneədir: gövdə onun içində dayanmır
        const dx = c.x - P.trough[0], dz = c.z - P.trough[1];
        if (Math.abs(dx) < 1.5 && Math.abs(dz) < 0.95) { if (c.st !== 'toTrough' && Math.abs(dx) / 1.5 > Math.abs(dz) / 0.95) c.x = P.trough[0] + Math.sign(dx) * 1.5; else c.z = P.trough[1] + (dz < 0 && c.st !== 'toTrough' ? -0.95 : 0.95); }
      }
    });
    for (const q of S.pats) q.t += dt;
    for (const r of S.robots) { r.moving = 0; robotTick(r, dt); }
    lines(dt);
    machines(dt);
    S.rivals = S.rivals.map((v, i) => v + D.RIVALS[i][2] * dt * (1 + S.lvl * 0.08));
    if (S.autoSpread && S.b.mixer && S.bags > 0 && (S.t % 5) < dt) autoSpread();
    // ilişib qalmamaq üçün: yem də, pul da qurtaranda qonşu saman gətirir
    if ((S.t % 10) < dt && S.money < D.FEEDS.saman.price * 10 && D.FEED_KEYS.every(k => S.stock[k] < 1) && S.pens.every(p => !p.own || p.trough < 1) && !S.pats.length && !S.barrow.length) {
      S.stock.saman += 15; emit('gift', { n: 15 });
    }
  }

  /* ---------- oyunçunun əməlləri (hər biri nəticə qaytarır) ---------- */
  const A = me.act;
  const cap = () => D.BARROW[S.barrowLvl];
  A.cap = cap;
  A.collect = ids => {
    let n = 0;
    for (const id of ids) {
      if (S.barrow.length >= cap()) break;
      const i = S.pats.findIndex(q => q.id === id); if (i < 0) continue;
      S.barrow.push(S.pats[i].st); S.pats.splice(i, 1); n++; S.stats.pats++;
    }
    if (n && S.tut === 0) S.tut = 1;
    return n;
  };
  A.sell = () => {
    if (!S.barrow.length) return null;
    const v = S.barrow.reduce((a, s) => a + D.VAL[s], 0), n = S.barrow.length;
    S.barrow = []; S.stats.sold += n; gain(v, 'sell');
    if (S.tut === 1) S.tut = 2;
    return { v, n };
  };
  A.toHopper = p => {
    const pen = S.pens[p]; let n = 0;
    while (S.barrow.length && pen.hop.length < D.HOPPER_CAP) { pen.hop.push(S.barrow.shift()); n++; }
    return n;
  };
  A.fromHopper = p => {
    const pen = S.pens[p]; let n = 0;
    while (pen.hop.length && S.barrow.length < cap()) { S.barrow.push(pen.hop.shift()); n++; }
    return n;
  };
  function refill(p, auto) {
    const pen = S.pens[p], c = D.TROUGH_CAP[pen.big ? 1 : 0], want = Math.floor(c - pen.trough), have = Math.floor(S.stock[pen.feed] || 0), n = Math.min(want, have);
    if (n <= 0) return 0;
    S.stock[pen.feed] -= n; pen.trough += n;
    if (!auto && S.tut === 2) S.tut = 3;
    return n;
  }
  A.fill = p => refill(p, false);
  A.pet = id => {
    for (const pen of S.pens) for (const c of pen.cows) if (c.id === id) {
      if (c.mood > D.PET_TIME - 8) return false;
      const was = c.mood > 0; c.mood = D.PET_TIME; S.stats.pets++; if (!was) gain(1);
      return true;
    }
    return false;
  };
  A.setFeed = (p, k) => { if (D.FEEDS[k] && S.lvl >= D.FEEDS[k].lvl) { S.pens[p].feed = k; return true; } return false; };
  A.buyFeed = (k, n) => { const f = D.FEEDS[k]; if (!f || S.lvl < f.lvl) return false; const c = Math.round(f.price * n * 100) / 100; if (!spend(c)) return false; S.stock[k] += n; return true; };
  A.cowCount = () => S.pens.reduce((a, p) => a + p.cows.length, 0);
  A.buyCow = p => {
    const pen = S.pens[p]; if (!pen.own || pen.cows.length >= D.PEN_CAP[pen.grow ? 1 : 0]) return false;
    if (!spend(D.cowPrice(A.cowCount()))) return false;
    const c = newCow(S, p, L); c.x = L.pens[p].gate[0] + (L.pens[p].gate[0] < 0 ? -1.5 : 1.5); c.z = L.pens[p].gate[1]; c.born = 1;
    pen.cows.push(c); S.stats.cows++; emit('cow', { id: c.id, p }); return true;
  };
  A.sellCow = (p, id) => {
    const pen = S.pens[p], i = pen.cows.findIndex(c => c.id === id); if (i < 0 || A.cowCount() <= 1) return false;
    pen.cows.splice(i, 1); gain(Math.round(D.cowPrice(A.cowCount()) * 0.5)); return true;
  };
  A.buyPen = p => {
    const pen = S.pens[p]; if (pen.own || S.lvl < D.PEN_LVL[p]) return false;
    if (!spend(D.PEN_PRICE[p])) return false;
    pen.own = true; pen.trough = 10; pen.cows.push(newCow(S, p, L)); emit('pen', { p }); return true;
  };
  A.buyPenItem = (p, k) => {
    const it = D.PEN_ITEMS[k], pen = S.pens[p];
    if (!it || !pen.own || pen[k === 'bigtrough' ? 'big' : k] || S.lvl < it.lvl || (it.need && !S.b[it.need])) return false;
    if (!spend(it.price)) return false;
    pen[k === 'bigtrough' ? 'big' : k] = true; emit('built', { k, p }); return true;
  };
  A.buyRobot = p => {
    const pen = S.pens[p], k = S.robots.filter(r => r.p === p).length, pr = D.robotPrice(k);
    if (!pen.own || !pr || S.lvl < 2) return false;
    if (!spend(pr)) return false;
    const P = L.pens[p];
    S.robots.push({ id: S.nid++, p, x: P.gate[0] + (P.gate[0] < 0 ? -2 : 2), z: P.hopper[1] - 2, h: 0, load: [], tgt: -1, wait: 0 });
    emit('robot', { p }); return true;
  };
  A.build = k => {
    const b = D.BUILD[k]; if (!b || S.b[k] || S.lvl < b.lvl) return false;
    if (!spend(b.price)) return false;
    S.b[k] = true; emit('built', { k }); return true;
  };
  A.upgrade = k => {
    if (k === 'barrow') { const n = S.barrowLvl + 1; if (n >= D.BARROW.length || !spend(D.BARROW_PRICE[n])) return false; S.barrowLvl = n; return true; }
    const u = D.UPGRADES[k]; if (!u || S[k] || S.lvl < u.lvl || !spend(u.price)) return false;
    S[k] = true; return true;
  };
  A.setRoute = (st, d) => { if (DEST.includes(d)) { S.route[st] = d; return true; } return false; };
  A.spread = p => { if (S.bags < 1 || !S.pens[p].own) return false; S.bags--; S.pens[p].fert += D.FERT_TIME; emit('spread', { p }); return true; };
  A.sellBags = () => { if (!S.bags) return 0; const v = S.bags * 20; S.bags = 0; gain(v, 'bags'); return v; };

  /* oyunçu yoxkən: 2 saata qədər, yarı sürətlə (inəklər yavaş yeyir) */
  me.catchUp = sec => {
    sec = Math.min(sec, 7200) * 0.5; const before = S.earned, pats = S.stats.sold; let left = sec;
    while (left > 0) { tick(Math.min(1, left)); left -= 1; }
    ev.length = 0;
    return { v: Math.round(S.earned - before), n: S.stats.sold - pats, sec };
  };
  return me;
}
