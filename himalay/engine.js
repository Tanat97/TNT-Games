/* HİMALAYA DIRMANIŞ — dağ (toxumdan qurulur, hamıda eynidir) və fizika. Qrafikadan asılı deyil.
   1 vahid = 15 m. Bütün hərəkətli maneələr otağın ümumi saatından (t) hesablanır, ona görə onlayn sinxrondur. */
(function (root) {
  'use strict';
  const U = 15, TOP = 8848 / U, R = 0.35, H = 1.75, RUN = 6.4, G = 23, JUMP = 9.2, DT = 1 / 120, CRUMB = 0.75, BACK = 3.5;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, TAU = Math.PI * 2;

  /* ---------- dağın səthi: z = wall(x, y) ---------- */
  function hash(i, j) { let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; }
  function noise(x, y) { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v - 0.5; }
  const halfW = y => 35 - 25 * Math.pow(clamp(y / TOP, 0, 1), 1.4);
  const GX = 150, GS = 5, NX = GX * 2 / GS + 1, NY = Math.ceil(TOP / GS) + 1, grid = new Float32Array(NX * NY);
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
    const x = i * GS - GX, y = j * GS, k = y / TOP, side = Math.max(0, Math.abs(x) - halfW(y) - 6), peak = TOP - side * 1.35;
    grid[j * NX + i] = -0.22 * y - x * x * (0.0012 + 0.012 * k * k * k) + noise(x / 21 + 40, y / 21 + 9) * 5 + noise(x / 8 + 7, y / 8 + 70) * 2.4 + noise(x / 60 + 3, y / 60) * 12 * Math.min(1, side / 25) - Math.max(0, y - peak) * 1.1;
  }
  function wall(x, y) {
    const fx = clamp((x + GX) / GS, 0, NX - 1.001), fy = clamp(y / GS, 0, NY - 1.001), i = fx | 0, j = fy | 0, u = fx - i, v = fy - j, o = j * NX + i;
    return (grid[o] * (1 - u) + grid[o + 1] * u) * (1 - v) + (grid[o + NX] * (1 - u) + grid[o + NX + 1] * u) * v;
  }

  /* ---------- xəritə ---------- */
  function build() {
    let s = 8848; const rnd = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const rr = (a, b) => a + (b - a) * rnd(), boxes = [], haz = [], path = [], camps = [], deco = [];
    const ZONES = [
      { y: 0, n: 'Şerpa kəndi', D: 0.7, pool: ['crate', 'slab', 'small', 'yak', 'plank', 'crate', 'mover', 'small', 'log'] },
      { y: 72, n: 'Rododendron meşəsi', D: 0.77, pool: ['log', 'small', 'bridge', 'pend', 'crumb', 'slab', 'mover', 'log', 'yak', 'crumb'] },
      { y: 155, n: 'Monastır qayaları', D: 0.81, pool: ['wheel', 'small', 'rotor', 'pend', 'crumb', 'mover', 'slab', 'wheel', 'plank', 'small'] },
      { y: 240, n: 'Buzlaq', D: 0.83, ice: 1, pool: ['ice', 'ladder', 'slope', 'drop', 'small', 'ice', 'crumb', 'mover', 'gapball'] },
      { y: 325, n: 'Khumbu buz şəlaləsi', D: 0.86, ice: 1, pool: ['crumb', 'ladder', 'slope', 'gapball', 'ice', 'mover', 'drop', 'crumb', 'rotor', 'small'] },
      { y: 410, n: 'Fırtına divarı', D: 0.85, wind: 9, ice: 1, pool: ['small', 'mover', 'gapball', 'ladder', 'slab', 'pend', 'crumb', 'small', 'ice'] },
      { y: 8000 / U, n: 'Ölüm zonası', D: 0.89, wind: 11, ice: 1, pool: ['crumb', 'slope', 'pend', 'small', 'mover', 'ladder', 'rotor', 'gapball', 'small', 'wheel'] }
    ];
    const zoneAt = y => { let z = ZONES[0]; ZONES.forEach(q => { if (y >= q.y) z = q; }); return z; };
    let ex = -30, ey = 0, ez = 5, dir = 1, D = 0.6, Z = ZONES[0], side = false, sidePath = null;
    const reach = dy => RUN * (JUMP + Math.sqrt(Math.max(1, JUMP * JUMP - 2 * G * dy))) / G;
    function box(o) { const b = Object.assign({ id: boxes.length, yaw: 0, pitch: 0, roll: 0, hy: 0.35, seed: rnd() }, o); b.rad = Math.hypot(b.hx, b.hy, b.hz); boxes.push(b); return b; }
    /* Üstü (x, top, z) nöqtəsində olan lövhə; exit növbəti tullanışın başlanğıcıdır */
    function at(kind, x, top, z, len, dep, o) {
      o = o || {}; const hy = o.hy || 0.35, b = box(Object.assign({ kind, x, y: top - hy, z, hx: len / 2, hy, hz: dep / 2 }, o));
      const n = { b: b.id, inn: [o.long ? -dir * (len / 2 - 0.5) : 0, 0], out: [o.long ? dir * (len / 2 - 0.4) : 0, 0] };
      (side ? sidePath : path).push(n); ex = x + dir * len / 2; ey = top; ez = z; return b;
    }
    function put(kind, len, dep, o) {
      o = o || {}; if (!o.long && kind !== 'camp' && kind !== 'summit') { const f = 1 - 0.27 * ey / TOP; len *= f; dep *= f; }
      const dy = o.dy === undefined ? rr(0.95, 1.35) : o.dy, top = ey + dy, g = (o.gap === undefined ? reach(Math.max(dy, 0)) * D * rr(0.88, 1.04) : o.gap) + 0.35; let gx = g, x = 0, z = 0;
      for (let k = 0; k < 4; k++) { x = ex + dir * (gx + len / 2); z = Math.max(wall(x, top), wall(x - len / 2, top), wall(x + len / 2, top)) + dep / 2 - 0.25 + (o.off || 0); const dz = Math.max(0, Math.abs(z - ez) - dep * 0.25); gx = Math.sqrt(Math.max(0.6, g * g - dz * dz)); }
      const q = Object.assign({}, o); delete q.dy; delete q.gap; delete q.off; return at(kind, x, top, z, len, dep, q);
    }
    const rock = () => Z.ice ? 'snow' : Z === ZONES[2] ? 'stone' : 'rock';
    const K = {
      crate() { put('crate', 1.5, 1.5, { hy: 0.75, yaw: rr(-0.3, 0.3) }); },
      slab() { put(rock(), rr(2.2, 3), rr(2, 2.6), { hy: 0.45 }); },
      small() { put(rock(), rr(1.05, 1.3), rr(1.05, 1.3), { hy: rr(0.7, 1.5), yaw: rr(-0.4, 0.4) }); },
      plank() { put('plank', 5.5, 0.62, { hy: 0.12, long: 1, off: 0.8, gap: 1.6, dy: 0.55 }); },
      ladder() { put('ladder', 7.5, 0.6, { hy: 0.1, long: 1, off: 1, gap: 1.7, dy: 0.5, roll: 0 }); },
      log() { put('log', 5, 0.64, { hy: 0.32, long: 1, off: 0.7, gap: 1.9, dy: 0.8 }); },
      ice() { put('ice', rr(2.4, 3.2), 2.2, { hy: 0.5, ice: 1 }); },
      slope() { put('ice', 3.8, 3, { hy: 0.4, ice: 1, pitch: 0.2, gap: reach(1) * D * 0.82 }); },
      crumb() { for (let k = 0; k < 2; k++) put(Z.ice ? 'cice' : 'cwood', 1.7, 1.6, { hy: 0.16, crumb: 1 }); },
      wheel() { put('wheel', 2.5, 2.5, { hy: 0.4, spin: (rnd() < 0.5 ? -1 : 1) * rr(0.9, 1.4), off: 0.7 }); },
      mover() {
        const v = rnd(), per = rr(3.6, 4.6), ph = rnd();
        if (v < 0.55) put('mover', 2, 1.8, { hy: 0.2, mv: [1.9, 0, 0, per, ph], gap: reach(1.1) * D * 0.86 });
        else put('mover', 2, 1.8, { hy: 0.2, mv: [0, 0, 2.2, per, ph], off: 2.2, gap: reach(1.1) * D * 0.7 });
      },
      bridge() { for (let k = 0; k < 6; k++) put('plank', 1, 1.7, { hy: 0.1, off: 1, gap: k ? (k === 3 ? 2.9 : 0.55) : 2, dy: k ? 0.05 : 0.5, mv: [0, 0.22, 0, 2.4, k * 0.17], bridge: k }); },
      yak() { const b = put('grass', 9, 3.7, { hy: 0.5, long: 1, dy: 0.9 }); haz.push({ k: 'yak', x: b.x, y: b.y + 0.5, z: b.z - 0.65, ax: 2.9, per: rr(6, 7.5), ph: rnd(), r: 0.85 }); },
      rotor() { const b = put(rock(), 5.4, 4.6, { hy: 0.45, long: 1 }); haz.push({ k: 'rotor', x: b.x, y: b.y + 0.45, z: b.z, len: 2.7, spin: (rnd() < 0.5 ? -1 : 1) * (1.5 + D * 0.8), ph: rnd() * TAU, r: 0.16 }); },
      pend() { const b = put(rock(), 2.6, 2.4, { hy: 0.45 }); haz.push({ k: 'pend', x: b.x, y: b.y + 8.6, z: b.z + 0.2, len: 7.1, amp: 0.75, per: rr(2.7, 3.3), ph: rnd(), r: 0.75 }); },
      drop() { const b = put('ice', 2.5, 2.3, { hy: 0.5, ice: 1 }); haz.push({ k: 'drop', x: b.x, y0: b.y + 8, y1: b.y + 0.8, z: b.z, hang: 1.7, v: 13, per: rr(3, 3.6), ph: rnd(), r: 0.5 }); },
      gapball() { const px = ex, py = ey, pz = ez, b = put(rock(), 2.2, 2.2, { hy: 0.45 }); haz.push({ k: 'drop', ball: 1, x: (px + b.x - b.hx * dir) / 2, y0: py + 13, y1: py - 9, z: (pz + b.z) / 2, hang: 0, v: 11, per: rr(2.9, 3.4), ph: rnd(), r: 1 }); }
    };
    /* Leqin sonu: bura çatan yuxarı qalxıb geri dönür */
    let turnN = 0;
    function turn(campNo) {
      const c = put(rock(), 3.4, 3, { hy: 0.5, dy: 0.9 }), top = c.y + c.hy; deco.push({ k: 'flags', x: c.x, y: top, z: c.z - 1.3 });
      if (campNo) camp(campNo, c);
      const old = dir, zc = c.z; let v = turnN++ % 3; dir = -dir;
      if (v === 0) {
        const cz = zc + 1.9, rad = 2.7;
        for (let k = 1; k <= 4; k++) { const a = k * Math.PI / 2, x = c.x + Math.sin(a) * rad * old, y = top + k * 1.3, z = Math.max(cz - Math.cos(a) * rad + (k === 4 ? 0.7 : 0), wall(x, y) + 0.7); at(rock(), x, y, z, k === 4 ? 1.9 : 1.45, k === 4 ? 1.9 : 1.45, { hy: 0.3, ice: Z.ice && k === 2 ? 1 : 0 }); }
      } else if (v === 1) {
        const y = top + 2.55; at('lift', c.x, y, zc + 3.4, 2.1, 2, { hy: 0.2, mv: [0, 2.6, 0, 5.6, rnd()] });
        const x = c.x + dir * 3.6, t2 = top + 5.6; at(rock(), x, t2, wall(x, t2) + 1.4 + 0.9, 2.2, 2.6, { hy: 0.45 });
      } else {
        at('tent', c.x, top - 0.1, zc + 3.7, 2.3, 2.3, { hy: 0.3, bounce: 14.2 });
        const x = c.x + dir * 3, t2 = top + 3.35; at(rock(), x, t2, Math.max(wall(x, t2) + 1.4, zc + 1), 2, 2.4, { hy: 0.4 });
      }
    }
    /* Gizli düşərgə: yolun əks tərəfində, qayanın arxasında; tək işarəsi daş qalağıdır */
    function camp(no, c) {
      const keep = [ex, ey, ez]; side = true; sidePath = []; const from = path.length - 1; deco.push({ k: 'cairn', x: c.x + dir * 1.2, y: c.y + c.hy, z: c.z + 1 });
      put(rock(), 1.25, 1.25, { hy: 1, dy: -0.7, gap: 2.9 }); put(rock(), 1.15, 1.15, { hy: 1.1, dy: -0.8, gap: 3.1 }); put(rock(), 1.15, 1.15, { hy: 0.9, dy: -0.6, gap: 3.2 });
      const b = put('camp', 4.6, 3.6, { hy: 0.6, dy: -0.8, gap: 2.6 }), top = b.y + b.hy;
      box({ kind: rock(), x: b.x + 0.4 * dir, y: top + 0.7, z: b.z + 3.6, hx: 3.4, hy: 3.1, hz: 1, yaw: 0.12, deco: 1 });
      camps.push({ no, b: b.id, x: b.x, y: top, z: b.z + 0.7, m: Math.round(top * U), from, path: sidePath }); side = false; [ex, ey, ez] = keep;
    }
    const want = [2850 / U, 5500 / U, 7600 / U]; let last = '', bag = [], leg = 0; K.slab(); K.crate();
    while (ey < TOP - 1.4) {
      Z = zoneAt(ey); D = Z.D + (ey / TOP) * 0.03; const W = halfW(ey), pool = Z.pool;
      if (ex * dir > W - 4 && leg > 1 && ey < TOP - 9) { const n = camps.length; leg = 0; turn(n < 3 && ey > want[n] ? n + 1 : 0); K.slab(); continue; }
      if (ex * dir > W + 3) { dir = -dir; leg = 0; }
      if (ey > TOP - 9) { put('snow', 1.3, 1.3, { hy: 0.9, dy: Math.min(1.3, TOP - ey - 0.9) }); continue; }
      if (!bag.length) { bag = pool.slice(); for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; } if (bag[bag.length - 1] === last) bag.reverse(); }
      last = bag.pop(); if (!pool.includes(last)) { bag = []; continue; }
      K[last](); leg++;
    }
    const top = put('summit', 7, 5.5, { hy: 0.8, dy: TOP - ey, gap: 2.8 });
    /* hündürlüyə görə axtarış */
    const CELL = 6, cells = []; boxes.forEach(b => { const e = b.rad + (b.mv ? Math.abs(b.mv[1]) : 0) + 2; for (let j = Math.max(0, Math.floor((b.y - e) / CELL)); j <= Math.floor((b.y + e) / CELL); j++) (cells[j] = cells[j] || []).push(b); });
    const hc = []; haz.forEach((h, i) => { h.id = i; const a = h.k === 'drop' ? h.y1 - 3 : h.y - (h.len && h.k === 'pend' ? h.len : 0) - 3, e = h.k === 'drop' ? h.y0 + 3 : h.y + 3; for (let j = Math.max(0, Math.floor(a / CELL)); j <= Math.floor(e / CELL); j++) (hc[j] = hc[j] || []).push(h); });
    return { boxes, haz, path, camps, deco, zones: ZONES, zoneAt, summit: top, near: y => cells[Math.floor(y / CELL)] || [], hazNear: y => hc[Math.floor(y / CELL)] || [], start: { x: -30, y: 0, z: wall(-30, 0) + 9 } };
  }

  /* ---------- hərəkətli lövhələrin vəziyyəti ---------- */
  function matrix(p, r, y, m) { const a = Math.cos(p), b = Math.sin(p), c = Math.cos(y), d = Math.sin(y), e = Math.cos(r), f = Math.sin(r); m[0] = c * e + d * f * b; m[1] = d * e * b - c * f; m[2] = a * d; m[3] = a * f; m[4] = a * e; m[5] = -b; m[6] = c * f * b - d * e; m[7] = d * f + c * e * b; m[8] = a * c; return m; }
  const dyn = b => b.mv || b.spin;
  function pose(b, t, slot) {
    const key = slot ? '_q' : '_p'; let P = b[key]; if (P && (!dyn(b) || P.t === t)) return P;
    if (!P) P = b[key] = { t, x: b.x, y: b.y, z: b.z, m: new Float64Array(9) };
    P.t = t; if (b.mv) { const s = Math.sin(TAU * (t / b.mv[3] + b.mv[4])); P.x = b.x + b.mv[0] * s; P.y = b.y + b.mv[1] * s; P.z = b.z + b.mv[2] * s; }
    matrix(b.pitch, b.roll, b.yaw + (b.spin ? b.spin * t : 0), P.m); return P;
  }
  function solid(b, cr, t) { if (!b.crumb) return true; const s = cr[b.id]; if (s === undefined) return true; const d = t - s; if (d > CRUMB + BACK || d < -1) { delete cr[b.id]; return true; } return d < CRUMB; }
  /* maneənin mərkəzi; null = hazırda yoxdur */
  function hazPos(h, t, o) {
    if (h.k === 'yak') { const a = TAU * (t / h.per + h.ph); o.x = h.x + Math.sin(a) * h.ax; o.y = h.y + 0.85; o.z = h.z; o.d = Math.cos(a) > 0 ? 1 : -1; return o; }
    if (h.k === 'pend') { const a = h.amp * Math.sin(TAU * (t / h.per + h.ph)); o.x = h.x; o.y = h.y - Math.cos(a) * h.len; o.z = h.z + Math.sin(a) * h.len; o.a = a; return o; }
    if (h.k === 'rotor') { o.x = h.x; o.y = h.y + 0.5; o.z = h.z; o.a = h.ph + h.spin * t; return o; }
    let u = (t / h.per + h.ph) % 1; if (u < 0) u++; u *= h.per; o.x = h.x; o.z = h.z; o.y = h.y0; o.hang = u < h.hang; if (o.hang) { o.s = u / h.hang; return o; } o.y = h.y0 - (u - h.hang) * h.v; return o.y < h.y1 ? null : o;
  }
  /* küləyin gücü: 8 saniyədən bir 2.4 s əsir; xəbərdarlıq 1.2 s əvvəl gəlir */
  function wind(W, y, t) { const z = W.zoneAt(y); if (!z.wind || y > TOP - 0.5) return { a: 0, warn: 0, dir: 0 }; const n = Math.floor(t / 8), u = t - n * 8, dir = hash(n, 77) < 0.5 ? -1 : 1; return { dir, warn: u > 4.4 && u < 5.6 ? 1 : 0, a: u >= 5.6 ? dir * z.wind * Math.min(1, (u - 5.6) * 3, (8 - u) * 3) : 0 }; }

  function player(x, y, z) { return { x, y, z, vx: 0, vy: 0, vz: 0, px: 0, py: 0, pz: 0, on: false, gb: -1, coy: 0, buf: 0, stun: 0, imm: 0, face: 0, jmp: false, mant: false, slide: false, wy: y, wt: 0, rope: null, ev: [] }; }
  const K0 = [0.35, 0.9, 1.4], tmp = {};
  function knock(p, dx, dz, pow, up, why) { const l = Math.hypot(dx, dz) || 1; p.vx = dx / l * pow; p.vz = dz / l * pow; p.vy = up; p.on = false; p.coy = 0; p.jmp = false; p.stun = 0.55; p.imm = 0.7; p.ev.push(why); }
  function leave(p) { p.vx += p.px; p.vz += p.pz; p.vy += Math.max(0, p.py); p.px = p.py = p.pz = 0; p.on = false; }

  /* Bir addım. i = {x, z (dünya istiqaməti), jump (basılı), hit (indicə basıldı)}, env = {cr, others} */
  function step(W, p, i, t, dt, env) {
    p.imm = Math.max(0, p.imm - dt); p.stun = Math.max(0, p.stun - dt); if (i.hit) p.buf = 0.13; else p.buf -= dt;
    if (p.rope) {                                                  // dost iplə çəkir
      const r = p.rope; r.t += dt; const u = Math.min(1, r.t / r.d), e = u * u * (3 - 2 * u); p.x = r.x0 + (r.x - r.x0) * e; p.z = r.z0 + (r.z - r.z0) * e; p.y = r.y0 + (r.y - r.y0) * e + Math.sin(u * Math.PI) * 1.6; p.vx = p.vy = p.vz = 0; p.on = false;
      if (u >= 1) { p.rope = null; p.stun = 0; p.imm = 0.5; p.y += 0.15; } return;
    }
    const was = p.on; let surf = null;
    if (p.on && p.gb >= 0) {
      const b = W.boxes[p.gb]; surf = b;
      if (!solid(b, env.cr, t)) leave(p);
      else if (dyn(b)) {
        const A = pose(b, t - dt, 1), m = A.m, X = p.x - A.x, Y = p.y - A.y, Q = p.z - A.z, lx = m[0] * X + m[3] * Y + m[6] * Q, ly = m[1] * X + m[4] * Y + m[7] * Q, lz = m[2] * X + m[5] * Y + m[8] * Q, B = pose(b, t), n = B.m;
        const nx = B.x + n[0] * lx + n[1] * ly + n[2] * lz, ny = B.y + n[3] * lx + n[4] * ly + n[5] * lz, nz = B.z + n[6] * lx + n[7] * ly + n[8] * lz;
        p.px = (nx - p.x) / dt; p.py = (ny - p.y) / dt; p.pz = (nz - p.z) / dt; p.x = nx; p.y = ny; p.z = nz;
      } else p.px = p.py = p.pz = 0;
    } else if (p.on && p.gb === -3 && p.head) { p.px = p.head.vx || 0; p.pz = p.head.vz || 0; p.py = 0; p.x += p.px * dt; p.z += p.pz * dt; }
    else p.px = p.py = p.pz = 0;
    /* üfüqi idarə */
    let mx = i.x, mz = i.z; const ml = Math.hypot(mx, mz); if (ml > 1) { mx /= ml; mz /= ml; }
    const ice = p.on && surf && surf.ice, w = wind(W, p.y, t); let acc = p.on ? (ice ? (ml > 0.1 ? 13 : 3) : 62) : p.slide ? 7 : ml > 0.1 ? 24 : 7; if (p.stun > 0) { acc = p.on && !ice ? 14 : 2; mx = mz = 0; }
    let tx = mx * RUN, tz = mz * RUN; if (p.on) tx += w.a * (ice ? 0.22 : 0.13); else p.vx += w.a * dt;
    const ax = tx - p.vx, az = tz - p.vz, al = Math.hypot(ax, az), st = Math.min(al, acc * dt); if (al > 1e-6) { p.vx += ax / al * st; p.vz += az / al * st; }
    if (ml > 0.1 && p.stun <= 0) p.face = Math.atan2(mx, mz);
    /* tullanış */
    if (p.on) p.coy = 0.1; else p.coy -= dt;
    if (p.buf > 0 && p.coy > 0 && p.stun <= 0) { if (p.on) leave(p); p.vy = Math.max(0, p.vy) + JUMP; p.on = false; p.coy = p.buf = 0; p.jmp = true; p.ev.push('jump'); }
    p.vy -= G * dt; if (p.jmp && !i.jump && p.vy > 3) p.vy -= G * 1.5 * dt; if (p.vy < 0) p.jmp = false; p.vy = Math.max(p.vy, p.slide ? -27 : -40);
    const impact = p.vy; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
    p.on = false; p.slide = false; let gb = -1, touch = false;
    /* lövhələr */
    const L = W.near(p.y + 0.8);
    for (let pass = 0; pass < 2; pass++) for (let q = 0; q < L.length; q++) {
      const b = L[q], P = pose(b, t), ddx = p.x - P.x, ddy = p.y + 0.87 - P.y, ddz = p.z - P.z, lim = b.rad + 1.3; if (ddx * ddx + ddy * ddy + ddz * ddz > lim * lim || !solid(b, env.cr, t)) continue;
      const m = P.m;
      for (let k = 0; k < 3; k++) {
        const X = p.x - P.x, Y = p.y + K0[k] - P.y, Q = p.z - P.z, lx = m[0] * X + m[3] * Y + m[6] * Q, ly = m[1] * X + m[4] * Y + m[7] * Q, lz = m[2] * X + m[5] * Y + m[8] * Q;
        let dx = lx - clamp(lx, -b.hx, b.hx), dy = ly - clamp(ly, -b.hy, b.hy), dz = lz - clamp(lz, -b.hz, b.hz), d = dx * dx + dy * dy + dz * dz, pen; if (d >= R * R) continue;
        if (d > 1e-9) { d = Math.sqrt(d); pen = R - d; dx /= d; dy /= d; dz /= d; }
        else { const fx = b.hx - Math.abs(lx), fz = b.hz - Math.abs(lz), fu = (b.hy - ly) * (k ? 1 : 0.4), fd = b.hy + ly, f = Math.min(fx, fz, fu, fd); dx = dy = dz = 0; if (f === fu) { dy = 1; pen = R + b.hy - ly; } else if (f === fd) { dy = -1; pen = R + fd; } else if (f === fx) { dx = Math.sign(lx) || 1; pen = R + fx; } else { dz = Math.sign(lz) || 1; pen = R + fz; } }
        const nx = m[0] * dx + m[1] * dy + m[2] * dz, ny = m[3] * dx + m[4] * dy + m[5] * dz, nz = m[6] * dx + m[7] * dy + m[8] * dz;
        let bx = 0, by = 0, bz = 0; if (dyn(b)) { const A = pose(b, t - dt, 1); bx = (P.x - A.x) / dt; by = (P.y - A.y) / dt; bz = (P.z - A.z) / dt; }
        if (k === 0 && ny > 0.6) {
          p.y += pen / ny; if (p.vy - (was ? 0 : by) > 0.6) continue;
          if (b.bounce) { p.vy = b.bounce; p.on = false; p.jmp = false; p.coy = 0; p.mant = false; p.ev.push('bounce'); gb = -9; continue; }
          if (gb === -9) continue;
          if (b.ice && ny < 0.995) { p.vx += nx * ny * G * 0.6 * dt; p.vz += nz * ny * G * 0.6 * dt; }
          if (!was && !p.on && dyn(b)) { p.vx -= bx; p.vz -= bz; }
          p.vy = 0; p.on = true; gb = b.id; if (b.crumb && env.cr[b.id] === undefined) { env.cr[b.id] = t; p.ev.push('crumb:' + b.id); }
          continue;
        }
        touch = true; p.x += nx * pen; p.y += ny * pen; p.z += nz * pen; const vn = (p.vx - bx) * nx + (p.vy - by) * ny + (p.vz - bz) * nz; if (vn < 0) { p.vx -= nx * vn; p.vy -= ny * vn; p.vz -= nz * vn; }
        /* kənardan azacıq aşağıdasınızsa, dırmanıb çıxırsınız */
        const up = P.y + b.hy - p.y; if (!was && !p.mant && !b.bounce && !b.pitch && ny < 0.6 && ny > -0.3 && up > 0.02 && up < 0.5 && p.vy < 2 && p.stun <= 0 && -(nx * mx + nz * mz) > 0.3) { p.mant = true; p.vy = Math.sqrt(2 * G * (up + 0.14)) + Math.max(0, by); p.ev.push('mantle'); }
      }
    }
    /* dağın səthi */
    for (let k = 0; k < 3; k += 2) {
      const y = p.y + K0[k]; if (y > TOP + 0.6) { const lim = wall(p.x, TOP) - 3; if (p.z < lim) { p.z = lim; p.vz = Math.max(0, p.vz); } continue; }
      const f = p.z - wall(p.x, y); if (f > R + 1.5) continue; const e = 0.6, gx = -(wall(p.x + e, y) - wall(p.x - e, y)) / (2 * e), gy = -(wall(p.x, y + e) - wall(p.x, y - e)) / (2 * e), l = 1 / Math.sqrt(1 + gx * gx + gy * gy), pen = R - f * l; if (pen <= 0) continue;
      p.x += gx * l * pen; p.y += gy * l * pen; p.z += l * pen; const vn = (p.vx * gx + p.vy * gy + p.vz) * l; if (vn < 0) { p.vx -= gx * l * vn; p.vy -= gy * l * vn; p.vz -= l * vn; } if (!p.on) p.slide = true;
    }
    if (p.y <= 0) { p.y = 0; if (p.vy <= 0) { p.vy = 0; p.on = true; p.slide = false; if (gb < 0) gb = -2; } }
    p.x = clamp(p.x, -100, 100); p.z = Math.min(p.z, 70);
    /* dostlar: başının üstündə durmaq olar, yandan isə itələşirsiniz */
    const O = env.others; if (O) for (let q = 0; q < O.length; q++) {
      const o = O[q], dx = p.x - o.x, dz = p.z - o.z, d = Math.hypot(dx, dz), dy = p.y - o.y; if (d > 0.72 || dy > H + 0.02 || dy < -H) continue;
      if (dy > H - 0.55 && p.vy <= 0.5) { p.y = o.y + H; p.vy = 0; if (!p.on) { p.on = true; gb = -3; p.head = o; } }
      else if (Math.abs(dy) < H - 0.4) { const u = d > 0.02 ? 1 / d : 0, s = Math.min(0.5 * (0.72 - d), 2.5 * dt); p.x += (u ? dx * u : 1) * s; p.z += dz * u * s; }
    }
    /* qaya ilə dağ arasında pərçim olub: ayağının altı yer sayılır ki, tullanıb çıxa bilsin */
    if ((p.on && gb !== -4) || Math.abs(p.y - p.wy) > 0.6) { p.wy = p.y; p.wt = 0; } else if (touch || p.slide) { p.wt += dt; if (p.wt > 0.7) { p.on = true; p.vy = 0; gb = -4; p.wt = 0.7; } }
    if (p.on) { p.gb = gb; p.mant = false; if (!was) { p.ev.push('land:' + Math.round(-impact)); if (impact < -21) p.stun = Math.max(p.stun, 0.6); } } else if (was && gb !== -9 && p.vy <= 0.01) leave(p);
    if (!p.on) p.gb = -1;
    /* maneələr */
    if (p.imm <= 0) { const Hz = W.hazNear(p.y + 0.8); for (let q = 0; q < Hz.length; q++) {
      const h = Hz[q], o = hazPos(h, t, tmp); if (!o || o.hang) continue;
      if (h.k === 'rotor') {
        const cx = Math.sin(o.a), cz = Math.cos(o.a), X = p.x - o.x, Q = p.z - o.z, s = clamp(X * cx + Q * cz, -h.len, h.len), d = Math.hypot(X - cx * s, Q - cz * s); if (d > R + h.r || p.y > o.y + h.r || p.y + H < o.y - h.r) continue;
        const v = Math.sign(s) * Math.sign(h.spin); knock(p, cz * v * 1 + cx * Math.sign(s) * 0.35, -cx * v + cz * Math.sign(s) * 0.35, 8.5, 4.5, 'hit'); break;
      }
      const X = p.x - o.x, Q = p.z - o.z, Y = p.y + clamp(o.y - p.y, R, H - R) - o.y, rr = h.r + R * 0.85; if (X * X + Q * Q + Y * Y > rr * rr) continue;
      if (h.k === 'yak') knock(p, X || o.d, Q + 0.9, 9, 5, 'yak'); else if (h.k === 'pend') { const c = Math.cos(TAU * (t / h.per + h.ph)); knock(p, X * 0.4, Math.sign(c), 9.5, 4, 'hit'); } else knock(p, X * 0.6, Math.abs(Q) + 0.8, h.ball ? 8 : 6, 2, h.ball ? 'ball' : 'icicle'); break;
    } }
  }
  root.HE = { U, TOP, R, H, RUN, G, JUMP, DT, CRUMB, BACK, GX, GS, NX, NY, grid, wall, halfW, hash, noise, build, pose, solid, hazPos, wind, player, step, knock, clamp };
})(typeof window === 'undefined' ? globalThis : window);
