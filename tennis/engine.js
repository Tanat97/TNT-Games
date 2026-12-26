/* STOLÜSTÜ TENNİS — fizika, qaydalar və bot. Ekrana heç nə çəkmir.
   Ölçülər metrlə: x — eninə, y — hündürlük, z — uzununa. 0-cı oyunçu +z, 1-ci oyunçu −z tərəfdədir.
   Qaydalar: ITTF / Table Tennis England, Laws of Table Tennis 2026-27. */
(function (root) {
  'use strict';
  const HL = 1.37, HW = 0.7625, TH = 0.76, NH = 0.1525, NO = 0.1525, R = 0.02, G = 9.81, DT = 1 / 240;
  const KD = 0.126, KM = 0.0042, E = 0.925, MU = 0.22;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
  const ball = (p, v, w) => ({ x: p[0], y: p[1], z: p[2], vx: v[0], vy: v[1], vz: v[2], wx: w[0], wy: w[1], wz: w[2] });
  const copy = b => Object.assign({}, b);

  /* Bir addım: cazibə, hava müqaviməti, Maqnus qüvvəsi, masa, tor və döşəmə. Hadisəni qaytarır. */
  function step(b, dt) {
    dt = dt || DT;
    const s = Math.sqrt(b.vx * b.vx + b.vy * b.vy + b.vz * b.vz), k = KD * s;
    const ax = KM * (b.wy * b.vz - b.wz * b.vy) - k * b.vx, ay = KM * (b.wz * b.vx - b.wx * b.vz) - k * b.vy - G, az = KM * (b.wx * b.vy - b.wy * b.vx) - k * b.vz;
    b.vx += ax * dt; b.vy += ay * dt; b.vz += az * dt;
    const ox = b.x, oy = b.y, oz = b.z; let ev = 0;
    b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
    if (oy - R >= TH && b.y - R < TH) {
      const f = (oy - R - TH) / (oy - b.y || 1e-9), x = lerp(ox, b.x, f), z = lerp(oz, b.z, f);
      if (Math.abs(x) <= HW + 0.008 && Math.abs(z) <= HL + 0.008) {
        const tx = b.vx + b.wz * R, tz = b.vz - b.wx * R, vt = Math.sqrt(tx * tx + tz * tz), vn = -b.vy;
        if (vt > 1e-6) { const j = Math.min(MU * (1 + E) * vn, 0.4 * vt), dx = -j * tx / vt, dz = -j * tz / vt; b.vx += dx; b.vz += dz; b.wx -= 1.5 / R * dz; b.wz += 1.5 / R * dx; }
        b.vy = vn * E; b.x = x; b.z = z; b.y = TH + R + b.vy * dt * (1 - f); ev = { t: 'table', side: z > 0 ? 0 : 1, x, z, v: vn };
      }
    }
    if ((oz > 0) !== (b.z > 0) && b.y > TH - R && b.y < TH + NH + R && Math.abs(b.x) < HW + NO) {
      if (b.y > TH + NH - 0.006) { b.vz *= 0.72; b.vy = Math.abs(b.vy) * 0.25 + 0.55; b.wx *= 0.4; b.y = TH + NH + R + 0.001; ev = { t: 'cord' }; }
      else { b.vz *= -0.1; b.vx *= 0.3; b.vy *= 0.35; b.wx *= 0.3; b.z = oz > 0 ? R + 0.004 : -R - 0.004; ev = { t: 'net' }; }
    }
    if (b.y < R && b.vy < 0) { ev = { t: 'floor', v: -b.vy }; b.y = R; b.vy *= -0.72; b.vx *= 0.8; b.vz *= 0.8; b.wx *= 0.5; b.wz *= 0.5; }
    return ev;
  }

  /* p nöqtəsindən hədəfə T saniyəyə çatan və toru aşan zərbəni tapır */
  function solve(p, tx, tz, T, w, margin) {
    const need = TH + NH + R + (margin === undefined ? 0.035 : margin);
    for (let n = 0; n < 22; n++, T *= 1.06) {
      const ty = TH + R; let vx = (tx - p[0]) / T, vy = (ty - p[1]) / T + G * T / 2, vz = (tz - p[2]) / T, clear = 9;
      for (let i = 0; i < 6; i++) {
        const b = { x: p[0], y: p[1], z: p[2], vx, vy, vz, wx: w[0], wy: w[1], wz: w[2] }, N = Math.round(T / DT); clear = 9;
        for (let j = 0; j < N; j++) {
          const s = Math.sqrt(b.vx * b.vx + b.vy * b.vy + b.vz * b.vz), k = KD * s, ax = KM * (b.wy * b.vz - b.wz * b.vy) - k * b.vx, ay = KM * (b.wz * b.vx - b.wx * b.vz) - k * b.vy - G, az = KM * (b.wx * b.vy - b.wy * b.vx) - k * b.vz, z0 = b.z;
          b.vx += ax * DT; b.vy += ay * DT; b.vz += az * DT; b.x += b.vx * DT; b.y += b.vy * DT; b.z += b.vz * DT;
          if ((z0 > 0) !== (b.z > 0)) clear = b.y;
        }
        vx += (tx - b.x) / T; vy += (ty - b.y) / T; vz += (tz - b.z) / T;
      }
      if (clear >= need) return { v: [vx, vy, vz], T };
    }
    return null;
  }

  /* Servis: əvvəl öz tərəfi, sonra tor üstündən rəqib tərəfi */
  function serve(side, p, o) {
    const d = side ? 1 : -1, pow = o.power, w = [d * o.top * 170, o.side * 90, 0], want = lerp(0.62, 1.12, pow); let best = null, bc = 1e9;
    for (let vz = 2.6; vz <= 7.4; vz += 0.3) for (let vy = -3.2; vy <= 1.2; vy += 0.2) {
      const b = ball(p, [0, vy, d * vz], w); let own = 0, net = 0, land = null, t = 0;
      for (; t < 330; t++) {
        const z0 = b.z, e = step(b); if (e && e.t === 'table') { if (!own) { if (e.side !== side) break; own = 1; } else { if (e.side !== side) land = e; break; } } else if (e) break;
        if ((z0 > 0) !== (b.z > 0)) net = b.y;
      }
      if (!land || net < TH + NH + R + 0.02) continue;
      const c = Math.abs(Math.abs(land.z) - want) * 2 + Math.max(0, net - TH - NH - 0.13) * 5 - vz * 0.13 * pow + vz * 0.05 * (1 - pow); if (c < bc) { bc = c; best = { vz, vy, t }; }
    }
    if (!best) return null;
    let vx = 0;
    for (let i = 0; i < 4; i++) { const b = ball(p, [vx, best.vy, d * best.vz], w); let own = 0, land = null; for (let t = 0; t < 330; t++) { const e = step(b); if (e && e.t === 'table') { if (own) { land = e; break; } own = 1; } } const x = land ? land.x : b.x; vx += (o.aim - x) / Math.max(0.3, best.t * DT); }
    return { v: [vx, best.vy, d * best.vz], w };
  }

  /* Topun side tərəfində vurulacağı an: sıçrayışdan sonra, oyunçunun rahat çatdığı yerdə */
  function plan(b0, side, landed) {
    const b = copy(b0), s = side ? -1 : 1; let on = !!landed, best = null, top = null;
    for (let i = 1; i < 480; i++) {
      const e = step(b);
      if (e) {
        if (e.t === 'table') { if (!on) { if (e.side !== side) { if (landed === null) { landed = false; continue; } return null; } on = true; continue; } break; }
        if (e.t === 'floor') break;
      }
      if (!on) { if (b.z * s > HL + 0.3 && b.y < TH) return null; continue; }
      const now = { n: i, x: b.x, y: b.y, z: b.z, vx: b.vx, vy: b.vy, vz: b.vz, wx: b.wx, wy: b.wy, wz: b.wz };
      if (b.z * s < 0) break;
      if (!top || b.y > top.y) top = now;
      if (b.z * s >= HL + 0.1 && (b.vy <= 0 || b.z * s >= HL + 0.42)) { best = now; break; }
    }
    if (!best) best = top; if (!best) return null; if (best.y < TH + 0.03) best = top;
    return best;
  }

  /* Raketin hərəkətindən zərbə. o: power 0..1, top −1..1 (yuxarı fırlanma / kəsmə), aim −1..1, off — raketin mərkəzindən uzaqlıq 0..1 */
  function shot(side, p, inb, o) {
    const d = side ? 1 : -1, high = p[1] - TH, cut = o.top < -0.15, pw = clamp(o.power, 0, 1), off = clamp(o.off || 0, 0, 1), rnd = o.rnd || Math.random;
    const inTop = inb ? inb.wx * -d : 0;                       // gələn topun yuxarı fırlanması (mənfi — kəsilmiş)
    const smash = high > 0.27 && pw > 0.55;
    let T = cut ? 0.66 : smash ? 0.24 : lerp(0.6, 0.31, pw), depth = cut ? 0.82 : lerp(0.86, 1.1, pw), tx = clamp(o.aim, -1, 1) * 0.62;
    const w = [d * (cut ? -210 * Math.min(1, -o.top + 0.2) : smash ? 60 : 45 + 250 * Math.max(0, o.top)), (o.aim || 0) * -40, 0];
    const calm = 1 - Math.min(1, Math.abs(o.top) * 1.3);
    depth += clamp(inTop, 0, 250) * 0.0005 * calm;              // yumşaq raketdə fırlanan top uzağa qaçır
    let dip = clamp(-inTop, 0, 250) * 0.0014 * calm;            // kəsilmiş topu qaldırmasanız, tora gedir
    if (!smash && !cut && high < 0.14 && pw > 0.85) depth += (pw - 0.85) * 1.6;     // alçaq topa həddən artıq güc
    const e = off * off; tx += (rnd() - 0.5) * e * 0.9; depth += (rnd() - 0.45) * e * 0.9; dip += rnd() * e * 0.25;
    if (o.miss) { if (o.miss === 'net') dip += 0.75; else if (o.miss === 'wide') tx = (tx < 0 ? -1 : 1) * (0.86 + rnd() * 0.15); else depth = 1.5 + rnd() * 0.25; }
    const r = solve(p, tx, d * depth, T, w, cut ? 0.02 : 0.03) || solve(p, tx * 0.6, d * 0.9, 0.55, [d * 60, 0, 0], 0.03) || { v: [0, 3, d * 4] };
    r.v[1] -= dip * 1.6; if (off > 0.8) r.v[2] *= 0.95;
    return { v: r.v, w, smash, cut, power: pw };
  }

  /* ---------- hesab ---------- */
  function Match(best, first) {
    const M = { best, first, pts: [0, 0], games: [0, 0], hist: [], flip: false, mid: false, exp: false, expSrv: 0, expAt: 0, over: -1, clock: 0 };
    return M;
  }
  const total = M => M.pts[0] + M.pts[1];
  function server(M) {
    const t = total(M);
    if (M.exp && M.expAt >= 0) return M.expSrv ^ ((t - M.expAt) & 1);
    if (M.exp || (M.pts[0] >= 10 && M.pts[1] >= 10)) return M.first ^ (t & 1);
    return M.first ^ ((t >> 1) & 1);
  }
  const last = M => M.games[0] + M.games[1] === M.best - 1;
  /* Xal yaz. Qayıdan: {game, match, swap, expedite} */
  function award(M, who) {
    const out = {}, was = server(M);
    if (who < 0) return out;
    M.pts[who]++;
    const a = M.pts[who], b = M.pts[1 - who];
    if (a >= 11 && a - b >= 2) {
      M.games[who]++; M.hist.push(M.pts.slice()); out.game = true;
      if (M.games[who] > M.best / 2) { M.over = who; out.match = true; return out; }
      M.pts = [0, 0]; M.first ^= 1; M.flip = !M.flip; M.mid = false; M.clock = 0; M.expAt = -1; out.swap = true; return out;
    }
    if (last(M) && !M.mid && a === 5 && b < 5) { M.mid = true; M.flip = !M.flip; out.swap = true; }
    if (!M.exp && M.clock > 600 && total(M) < 18) { M.exp = true; M.expAt = total(M); M.expSrv = 1 - was; out.expedite = true; }
    return out;
  }
  /* Oyun topu / matç topu: kimin, və ya -1 */
  function pointFor(M) {
    for (let i = 0; i < 2; i++) if (M.pts[i] >= 10 && M.pts[i] - M.pts[1 - i] >= 1) return { who: i, match: M.games[i] + 1 > M.best / 2 };
    return null;
  }

  /* ---------- bir rallinin hakimi ---------- */
  function Rally(srv) { return { srv, hit: -1, own: false, landed: false, touch: false, strokes: 0, returns: 0, done: false }; }
  function struck(r, who) { r.hit = who; r.own = false; r.landed = false; r.touch = false; r.strokes++; if (who !== r.srv) r.returns++; }
  /* Hadisədən sonra qərar: null və ya {w: qalib | -1 (təkrar), why} */
  function judge(r, ev, b) {
    if (r.done || !ev && b.y > -1 && Math.abs(b.z) < 7) return null;
    const h = r.hit, o = 1 - h, fin = (w, why) => { r.done = true; return { w, why }; };
    if (h < 0) return ev && ev.t === 'floor' ? fin(1 - r.srv, 'miss') : null;
    const sv = r.strokes === 1;
    if (ev && (ev.t === 'net' || ev.t === 'cord')) { r.touch = true; if (ev.t === 'net') r.dead = true; return null; }
    if (ev && ev.t === 'table') {
      if (sv && !r.own) { if (ev.side === h) { r.own = true; return null; } return fin(o, 'serve'); }
      if (!r.landed) {
        if (ev.side === h) return fin(o, r.dead ? 'net' : sv ? 'serve' : 'own');
        if (sv && r.touch) return fin(-1, 'let');
        r.landed = true; return null;
      }
      return fin(h, 'twice');
    }
    return fin(r.landed ? h : o, r.landed ? 'miss' : r.dead ? 'net' : 'out');
  }

  /* ---------- bot ---------- */
  const LEVELS = [
    { name: 'Asan', miss: 0.12, fast: 0.05, react: 0.30, speed: 2.1, pow: [0.0, 0.3], aim: 0.34, cut: 0.1, smash: 0.15, serve: [0.05, 0.3], fault: 0.03 },
    { name: 'Orta', miss: 0.055, fast: 0.05, react: 0.22, speed: 3.2, pow: [0.12, 0.6], aim: 0.6, cut: 0.2, smash: 0.5, serve: [0.2, 0.65], fault: 0.02 },
    { name: 'Çətin', miss: 0.018, fast: 0.035, react: 0.15, speed: 4.6, pow: [0.35, 0.92], aim: 0.92, cut: 0.22, smash: 0.85, serve: [0.45, 1], fault: 0.01 }
  ];
  function Bot(level, rnd) {
    rnd = rnd || Math.random; const L = LEVELS[level], B = { x: 0.25, y: 1.02, z: HL + 0.25, L, next: null };
    /* Top rəqibdən gələndə: harada və necə vuracağına qərar ver. dx — oyunçunun masadakı yeri (boş küncə vurmaq üçün) */
    B.think = (pl, speed, side, foeX) => {
      const s = side ? -1 : 1, lx = pl.x * s; const far = Math.abs(lx - B.x), time = pl.n * DT;
      let m = L.miss + L.fast * clamp((speed - 4.5) / 5, 0, 2) + clamp(-(pl.wx * (side ? -1 : 1)) / 250, 0, 1) * 0.04 * (level < 2 ? 1.5 : 0.6);
      const high = pl.y - TH > 0.27, cut = !high && rnd() < L.cut, p = lerp(L.pow[0], L.pow[1], rnd());
      let aim = (rnd() * 2 - 1) * L.aim; if (rnd() < 0.25 + level * 0.25) aim = -Math.sign(foeX || rnd() - 0.5) * (0.5 + rnd() * 0.5) * L.aim;
      B.next = { reach: far <= Math.max(0, time - L.react) * L.speed + 0.16, x: lx, y: pl.y, z: pl.z * s, wait: L.react * (0.7 + rnd() * 0.5),
        o: { power: high && rnd() < L.smash ? 0.95 : p, top: cut ? -0.8 : 0.25 + p * 0.75, aim, off: rnd() * 0.35, miss: rnd() < m ? ['net', 'long', 'wide'][rnd() * 3 | 0] : null, rnd } };
      return B.next;
    };
    B.move = dt => {
      const n = B.next; let tx = 0.22, ty = 1.0, tz = HL + 0.27, v = 1.6;
      if (n) { if (n.wait > 0) { n.wait -= dt; return; } tx = n.x; ty = n.y; tz = n.z; v = L.speed; }
      const dx = tx - B.x, dy = ty - B.y, dz = tz - B.z, d = Math.hypot(dx, dy, dz), k = d ? Math.min(1, v * dt / d, 0.2 + 12 * dt) : 0; B.x += dx * k; B.y += dy * k; B.z += dz * k;
    };
    B.serve = () => ({ power: lerp(L.serve[0], L.serve[1], rnd()), top: rnd() < 0.35 ? -0.7 : rnd() * 0.8, side: rnd() - 0.5, aim: (rnd() * 2 - 1) * L.aim * 0.8 * 0.62, fault: rnd() < L.fault });
    return B;
  }

  root.TT = { HL, HW, TH, NH, NO, R, G, DT, clamp, lerp, ball, copy, step, solve, serve, plan, shot, Match, server, award, total, pointFor, last, Rally, struck, judge, LEVELS, Bot };
})(window);
