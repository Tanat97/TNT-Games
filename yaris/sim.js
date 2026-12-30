/* BAKI YARIŞI — oyunun məntiqi: trek, maşın fizikası, rəqiblərin sürüşü, dövrə və sıra.
   Burada heç bir qrafika yoxdur: brauzersiz də yoxlanılır (node sim.test.mjs). */

export const LAPS = 3;
const TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const wrap = a => { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; };

/* ---------- trek ----------
   track.json: pts[i] = [x, z, en, sədd məsafəsi, əyrilik]; nöqtələr arası ~2 m. */
export function makeTrack(J) {
  const n = J.pts.length, P = J.pts.map(p => ({ x: p[0], z: p[1], w: p[2], d: p[3], k: p[4] }));
  for (let i = 0; i < n; i++) {
    const a = P[(i - 1 + n) % n], b = P[(i + 1) % n];
    let tx = b.x - a.x, tz = b.z - a.z; const l = Math.hypot(tx, tz); tx /= l; tz /= l;
    // three.js koordinatında sol tərəf: (tz, -tx) — Blenderdəki +n ilə eynidir
    Object.assign(P[i], { tx, tz, nx: tz, nz: -tx });
  }
  /* yarış xətti: döngəyə içəridən girmək üçün əyriliyin hamarlanmış qiymətinə görə yana sürüşmə */
  const ks = P.map((_, i) => { let s = 0; for (let j = -14; j <= 14; j++) s += P[(i + j + 2 * n) % n].k; return s / 29; });
  P.forEach((p, i) => { p.line = clamp(ks[i] * 260, -1, 1) * (p.w / 2 - 2.2); });
  /* sürət profili: yan təcil həddi və əyləc məsafəsi (iki dövrə geriyə hesablanır ki, qapalı olsun) */
  const A_LAT = 15, BRAKE = 19, VMAX = 74;
  const v = P.map((p, i) => { const k = Math.max(Math.abs(ks[i]), Math.abs(p.k) * 0.6); return Math.min(VMAX, Math.sqrt(A_LAT / Math.max(k, 1e-4))); });
  for (let pass = 0; pass < 2; pass++) for (let i = n - 1; i >= 0; i--) { const j = (i + 1) % n; v[i] = Math.min(v[i], Math.sqrt(v[j] * v[j] + 2 * BRAKE * J.ds)); }
  P.forEach((p, i) => { p.v = v[i]; });
  return { P, n, ds: J.ds, L: J.length, start: J.start, grid: J.grid, J };
}

/* İndeksin yaxınlığında ən yaxın trek nöqtəsi (lokal axtarış, sonra lazım olsa bütün trek) */
export function locate(T, x, z, hint) {
  const { P, n } = T; let best = 1e18, bi = 0;
  const scan = (a, b) => { for (let j = a; j <= b; j++) { const i = (j + n) % n, p = P[i], d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < best) { best = d; bi = i; } } };
  if (hint == null) scan(0, n - 1); else { scan(hint - 20, hint + 20); if (best > 30 * 30) scan(0, n - 1); }
  const p = P[bi], dx = x - p.x, dz = z - p.z;
  return { i: bi, lat: dx * p.nx + dz * p.nz, along: dx * p.tx + dz * p.tz };
}

/* ---------- maşın ---------- */
export function makeCar(T, slot, opt = {}) {
  const g = T.grid[slot], loc = locate(T, g[0], g[1]);
  const p = T.P[loc.i], h = Math.atan2(p.tx, p.tz);
  const c = {
    id: slot, name: opt.name || 'Sən', ai: !!opt.ai, skill: opt.skill || 1, color: opt.color || '#d71920',
    x: g[0], z: g[1], h, vx: 0, vz: 0, yaw: 0, steer: 0, spin: 0,
    idx: loc.i, lat: loc.lat, prog: 0, lap: 0, done: false, time: 0, lapT: 0, lastLap: 0, best: 0, laps: [],
    nitro: 0.35, boost: 0, slip: 0, hit: 0, wrong: 0, stuck: 0, pref: opt.pref || 0, rb: 1,
    inp: { gas: 0, brake: 0, steer: 0, nitro: false }
  };
  // başlanğıc xəttinə qədər məsafə mənfi irəliləyiş sayılır
  let back = (T.start - loc.i + T.n) % T.n; if (back > T.n / 2) back -= T.n;
  c.prog = -(back * T.ds);
  c.prevI = loc.i;
  return c;
}

export const fwd = c => c.vx * Math.sin(c.h) + c.vz * Math.cos(c.h);
export const kmh = c => Math.round(Math.abs(fwd(c)) * 3.6);

/* Bir maşını dt saniyə irəli aparır. Qaytarır: { wall: zərbənin gücü } */
export function stepCar(T, c, dt) {
  const I = c.inp, s = Math.sin(c.h), co = Math.cos(c.h);
  let vf = c.vx * s + c.vz * co, vl = c.vx * co - c.vz * s;
  const loc0 = locate(T, c.x, c.z, c.idx), p0 = T.P[loc0.i];
  const offroad = Math.abs(loc0.lat) > p0.w / 2 + 0.3;
  const nitroOn = I.nitro && c.nitro > 0.02 && vf > 5;
  if (nitroOn) c.nitro = Math.max(0, c.nitro - dt * 0.28);
  c.boost = nitroOn ? 1 : Math.max(0, c.boost - dt * 3);
  const vmax = (offroad ? 46 : 74) * c.rb + (nitroOn ? 14 : 0);
  // mühərrik: yüksək sürətdə təcil azalır
  let acc = 0;
  if (I.gas > 0) acc += I.gas * (nitroOn ? 22 : 13.5) * Math.max(0, 1 - Math.max(vf, 0) / vmax) + (vf < 0 ? I.gas * 12 : 0);
  if (I.brake > 0) acc -= vf > 0.5 ? I.brake * 24 : I.brake * 7 * (vf > -13 ? 1 : 0);
  acc -= Math.sign(vf) * (0.35 + 0.00042 * vf * vf * 9.8 / 9.8 * (offroad ? 3 : 1)) + vf * (offroad ? 0.35 : 0.012);
  vf += acc * dt;
  if (!I.gas && !I.brake && Math.abs(vf) < 0.25) vf = 0;
  // sükan: sürət artdıqca maksimal bucaq azalır, sükan rəvan dönür
  const target = clamp(I.steer, -1, 1) * 0.55 / (1 + Math.abs(vf) / 24);
  c.steer += (target - c.steer) * (1 - Math.exp(-10 * dt));
  const yawRate = vf * Math.tan(c.steer) / 2.66;
  // yan sürüşmə: tutuş çox olanda yan sürət tez sönür; bərk dönmə və əl əyləci sürüşdürür
  const want = Math.abs(yawRate * vf);                                 // lazım olan yan təcil
  const grip = offroad ? 7 : (want > 17 ? 3.2 : 9) * (I.brake > 0.5 && Math.abs(vf) > 18 && Math.abs(I.steer) > 0.4 ? 0.45 : 1);
  vl += -yawRate * vf * dt * (want > 17 ? 0.32 : 0.1);
  vl *= Math.exp(-grip * dt);
  c.h = wrap(c.h + yawRate * dt);
  c.yaw = yawRate;
  c.slip = Math.abs(vl);
  if (c.slip > 3.2 && vf > 12) c.nitro = Math.min(1, c.nitro + dt * 0.12);   // driftdən nitro yığılır
  const s2 = Math.sin(c.h), c2 = Math.cos(c.h);
  c.vx = vf * s2 + vl * c2; c.vz = vf * c2 - vl * s2;
  c.x += c.vx * dt; c.z += c.vz * dt;
  c.spin += vf * dt / 0.339;
  // səddlər
  const loc = locate(T, c.x, c.z, loc0.i), p = T.P[loc.i];
  let wall = 0;
  const lim = p.d - 1.05;
  if (Math.abs(loc.lat) > lim) {
    const sg = Math.sign(loc.lat), push = Math.abs(loc.lat) - lim;
    c.x -= p.nx * sg * push; c.z -= p.nz * sg * push;
    const vn = c.vx * p.nx + c.vz * p.nz;                               // səddə doğru sürət
    if (vn * sg > 0) {
      wall = Math.abs(vn);
      c.vx -= p.nx * vn * 1.35; c.vz -= p.nz * vn * 1.35;
      const keep = clamp(1 - wall * 0.03, 0.55, 0.97);
      c.vx *= keep; c.vz *= keep;
      // burun səddən uzağa dönsün
      const along = c.vx * p.tx + c.vz * p.tz, th = Math.atan2(p.tx * Math.sign(along || 1), p.tz * Math.sign(along || 1));
      c.h = wrap(c.h + wrap(th - c.h) * clamp(wall * 0.05, 0, 0.5));
    }
  }
  c.hit = Math.max(c.hit - dt, 0);
  if (wall > 3) c.hit = 0.4;
  // irəliləyiş, dövrə, vaxt
  let di = loc.i - c.prevI; if (di > T.n / 2) di -= T.n; if (di < -T.n / 2) di += T.n;
  c.prog += di * T.ds; c.prevI = loc.i; c.idx = loc.i; c.lat = loc.lat;
  if (!c.done) {
    c.time += dt; c.lapT += dt;
    const lap = Math.floor(c.prog / T.L) + 1;           // 0 = start xəttinə qədər, 1 = birinci dövrə
    if (lap > c.lap) {
      if (c.lap >= 1) { c.lastLap = c.lapT; c.laps.push(c.lapT); if (!c.best || c.lapT < c.best) c.best = c.lapT; }
      c.lap = lap; c.lapT = 0;
      if (c.lap > LAPS) { c.done = true; c.finishT = c.time; }
    }
  }
  // əks istiqamət
  const dirDot = c.vx * p.tx + c.vz * p.tz;
  c.wrong = dirDot < -4 ? c.wrong + dt : Math.max(0, c.wrong - dt * 2);
  c.stuck = (Math.abs(vf) < 1.5 && (I.gas > 0 || I.brake > 0)) ? c.stuck + dt : 0;
  return { wall, offroad };
}

/* Maşını trekin ortasına, düz istiqamətə qaytarır */
export function respawn(T, c) {
  const p = T.P[c.idx], q = T.P[(c.idx + 3) % T.n];
  c.x = p.x + p.nx * clamp(c.lat, -2, 2); c.z = p.z + p.nz * clamp(c.lat, -2, 2);
  c.h = Math.atan2(q.x - p.x, q.z - p.z); c.vx = c.vz = 0; c.steer = 0; c.stuck = 0; c.wrong = 0;
}

/* Maşınlar arası toqquşma: dairələr, yumşaq itələmə */
export function collide(cars) {
  const out = [];
  for (let i = 0; i < cars.length; i++) for (let j = i + 1; j < cars.length; j++) {
    const a = cars[i], b = cars[j], dx = b.x - a.x, dz = b.z - a.z, d2 = dx * dx + dz * dz, R = 3.4;
    if (d2 > R * R || d2 < 1e-6) continue;
    const d = Math.sqrt(d2), nx = dx / d, nz = dz / d;
    // maşın uzunsovdur: yan-yana olanda daha yaxın dayana bilirlər
    const side = Math.abs(nx * Math.cos(a.h) - nz * Math.sin(a.h));
    const r = 2.35 + (1 - side) * 1.05;
    if (d >= r) continue;
    const push = (r - d) / 2;
    a.x -= nx * push; a.z -= nz * push; b.x += nx * push; b.z += nz * push;
    const rv = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz;
    if (rv < 0) { const imp = -rv * 0.75; a.vx -= nx * imp / 2; a.vz -= nz * imp / 2; b.vx += nx * imp / 2; b.vz += nz * imp / 2; out.push({ x: (a.x + b.x) / 2, z: (a.z + b.z) / 2, f: -rv, a, b }); }
  }
  return out;
}

/* ---------- süni rəqib ----------
   Qabaqdakı nöqtəyə baxır, yarış xəttini izləyir, sürət profilinə görə qaz/əyləc verir,
   qabaqda maşın varsa yan keçir. skill: 0.86 (asan) .. 1.03 (çətin) */
export function drive(T, c, cars, player) {
  const { P, n } = T, vf = fwd(c), sp = Math.max(vf, 0);
  const look = Math.round(5 + sp * 0.32);
  const ti = (c.idx + look) % n, t = P[ti];
  let off = t.line * 0.85 + c.pref;
  // önündəki maşından yan keç
  for (const o of cars) {
    if (o === c) continue;
    let gap = o.prog - c.prog; if (gap < -T.L / 2) gap += T.L;
    if (gap > 0 && gap < 22 && Math.abs(o.lat - c.lat) < 3.2) { off = o.lat > 0 ? o.lat - 3.8 : o.lat + 3.8; break; }
  }
  off = clamp(off, -(t.w / 2 - 1.6), t.w / 2 - 1.6);
  const tx = t.x + t.nx * off, tz = t.z + t.nz * off;
  const ang = wrap(Math.atan2(tx - c.x, tz - c.z) - c.h);
  c.inp.steer = clamp(ang * 2.6 + c.yaw * -0.05, -1, 1);
  // sürət: qabaqdakı 70 m ərzində ən aşağı icazəli sürət
  let vt = 1e9; for (let j = 0; j < 36; j++) vt = Math.min(vt, P[(c.idx + j) % n].v);
  // rezin effekti: oyunçudan geri qalan bir az sürətlənir, çox qabaqdakı yavaşıyır
  let gapP = player ? player.prog - c.prog : 0;
  c.rb = clamp(1 + gapP * 0.0004, 0.96, 1.06) * c.skill;
  vt *= c.skill * (gapP > 60 ? 1.04 : 1);
  if (vf < vt - 1.5) { c.inp.gas = 1; c.inp.brake = 0; }
  else if (vf > vt + 2.5) { c.inp.gas = 0; c.inp.brake = clamp((vf - vt) / 8, 0.3, 1); }
  else { c.inp.gas = 0.55; c.inp.brake = 0; }
  // düz yolda nitro
  c.inp.nitro = c.nitro > 0.5 && Math.abs(P[(c.idx + 40) % n].v - 74) < 1 && Math.abs(c.inp.steer) < 0.15;
  if (c.stuck > 1.6 || c.wrong > 2) respawn(T, c);
}

/* Sıra: bitirənlər bitmə vaxtına görə, qalanlar irəliləyişə görə */
export function order(cars) {
  return cars.slice().sort((a, b) => (a.done && b.done) ? a.finishT - b.finishT : a.done ? -1 : b.done ? 1 : b.prog - a.prog);
}

export const fmt = t => { if (!t && t !== 0) return '–'; const m = Math.floor(t / 60), s = t - m * 60; return m + ':' + (s < 10 ? '0' : '') + s.toFixed(2); };
