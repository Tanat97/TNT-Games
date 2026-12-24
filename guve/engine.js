/* GİZLƏN QAÇ — qaydalar, kuklanın ilmələri, gizlilik hesabı və botlar. Rəsm yoxdur. */
'use strict';
const COLS = 32, ROWS = 20, CELLS = COLS * ROWS, DH = 1.25, DR = .36, BW = .74, BD = .27, POSES = ['Dik', 'Çömbəl', 'Uzan', 'Yastı'], NEEDLE = 170;
const BASE = [226, 206, 172], NAMES = ['Qotaz', 'Düymə', 'Sırıq', 'Yumaq', 'Çeşni', 'İynə', 'Pambıq', 'Tikiş', 'Saçaq', 'Boncuq', 'Keçə', 'Mitil'];
/* ---------- ilmə şəbəkəsi ---------- */
const newSkin = () => { const s = new Uint8Array(CELLS * 3); for (let i = 0; i < CELLS; i++) { const g = (i * 7 % 5) - 2; for (let k = 0; k < 3; k++) s[i * 3 + k] = BASE[k] + g * 2; } return s; };
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const packSkin = s => { let o = ''; for (let i = 0; i < s.length; i++) o += B64[s[i] >> 2]; return o; };
const unpackSkin = t => { const s = new Uint8Array(CELLS * 3); if (typeof t !== 'string' || t.length !== s.length) return null; for (let i = 0; i < s.length; i++) { const v = B64.indexOf(t[i]); if (v < 0) return null; s[i] = v << 2 | v >> 4; } return s; };
const profile = v => { const e = Math.abs(v * 2 - 1); return DR * Math.pow(Math.max(0, 1 - Math.pow(e, 5)), .42) * (1 - .1 * Math.exp(-((v - .62) ** 2) / .008)) + .015; };
/* Bədən yastıdır: BW enini, BD dərinliyini kiçildir */
/* Pozaya görə bədən nöqtəsini dünyaya keçir */
function place(p, x, y, z, dir) {
  let X = x, Y = y, Z = z;
  if (p.pose === 1) { if (dir) { X /= 1.15; Y /= .55; Z /= 1.15; } else { X *= 1.15; Y *= .55; Z *= 1.15; } }
  else if (p.pose === 2) { Y = z; Z = -y; if (!dir) { Y += .12; Z += .62; } }
  else if (p.pose === 3) { if (dir) { X /= 1.3; Z /= .3; } else { X *= 1.3; Z *= .3; } }
  const c = Math.cos(p.ry), s = Math.sin(p.ry), a = X * c + Z * s, b = -X * s + Z * c;
  if (dir) { const l = Math.hypot(a, Y, b); return [a / l, Y / l, b / l]; } return [p.x + a, p.y + Y, p.z + b];
}
function cell(p, i, j) { const f = (i + .5) / COLS * TAU, v = (j + .5) / ROWS, r = profile(v); return { pos: place(p, Math.sin(f) * r * BW, v * DH, Math.cos(f) * r * BD), nor: place(p, Math.sin(f) / BW, (v - .5) * (Math.abs(v - .5) > .42 ? 3 : .2), Math.cos(f) / BD, 1) }; }
const radius = pose => pose === 3 ? .04 : .26;
const heightOf = pose => pose === 1 ? .7 : pose === 2 ? .3 : DH;
const midY = p => p.y + (p.role ? 1 : p.pose === 1 ? .35 : p.pose === 2 ? .14 : .62);
const cdiff = (a, b) => { const r = (a[0] + b[0]) / 2, x = a[0] - b[0], y = a[1] - b[1], z = a[2] - b[2]; return Math.sqrt((2 + r / 256) * x * x + 4 * y * y + (2 + (255 - r) / 256) * z * z) / 3; };
/* Baxış nöqtəsindən kukla fondan nə qədər seçilir: 0 (görünmür) … 1 */
function expose(p, ex, ey, ez, n = 36) {
  let sum = 0, cnt = 0; const A = [0, 0, 0], B = [0, 0, 0];
  for (let k = 0; k < n * 2 && cnt < n; k++) {
    const q = k * 197 % CELLS, i = q % COLS, j = (q / COLS) | 0, c = cell(p, i, j), dx = c.pos[0] - ex, dy = c.pos[1] - ey, dz = c.pos[2] - ez, d = Math.hypot(dx, dy, dz);
    if (dx * c.nor[0] + dy * c.nor[1] + dz * c.nor[2] > -.15 * d) continue;
    const bg = colorAt(ray(ex, ey, ez, dx / d, dy / d, dz / d, 60, d + .02)), me = [p.skin[q * 3], p.skin[q * 3 + 1], p.skin[q * 3 + 2]];
    sum += Math.min(110, cdiff(bg, me)); cnt++; for (let t = 0; t < 3; t++) { A[t] += bg[t]; B[t] += me[t]; }
  }
  if (!cnt) return 0; return clamp((sum / cnt * .55 + cdiff(A.map(v => v / cnt), B.map(v => v / cnt)) * .75) / 90, 0, 1);
}
/* Ətrafdan 5 baxışın ortası: oyunçuya göstərilən "gizlilik" */
function stealth(p) {
  let s = 0, n = 0; const y = midY(p);
  for (let k = 0; k < 8; k++) { const a = k / 8 * TAU, dx = Math.sin(a), dz = Math.cos(a), h = ray(p.x, y, p.z, dx, 0, dz, 4.5), d = h ? h.t - .2 : 4.5; if (d < 1.3) continue; s += expose(p, p.x + dx * d, 1.45, p.z + dz * d, 18); n++; }
  return n ? 1 - s / n : 1;
}
/* Ən yaxın divar və ya mebel səthi */
function nearWall(p, max = 1.4) {
  let best = null; const y = p.y + .6;
  for (let k = 0; k < 16; k++) { const a = k / 16 * TAU, h = ray(p.x, y, p.z, Math.sin(a), 0, Math.cos(a), max); if (h && Math.abs(h.ny) < .3 && (!best || h.t < best.t)) best = { t: h.t, nx: h.nx, nz: h.nz, x: h.x, z: h.z, p: h.p }; }
  return best;
}
function snapFlat(p) { const w = nearWall(p, 1.1); if (!w) return false; const l = Math.hypot(w.nx, w.nz) || 1; p.x = w.x + w.nx / l * .045; p.z = w.z + w.nz / l * .045; p.ry = Math.atan2(w.nx, w.nz); return true; }

/* ---------- otaq sahibinin hesabı ---------- */
const OPT0 = { total: 8, map: -1, rounds: 3, hide: 45, seek: 120, lvl: 1 };
const G = { on: false, phase: 'off', t: 0, round: 0, rounds: 0, map: 0, P: [], order: [], maps: [], opt: OPT0, ev: () => {}, id: 0 };
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const mkPlayer = (id, name, bot) => ({ id, name, bot, off: false, role: 0, first: false, x: 0, y: 0, z: 0, vy: 0, ry: 0, pose: 0, mv: 0, skin: newSkin(), score: 0, got: 0, stun: 0, gust: 0, sing: 0, ready: false, ai: null, wins: 0 });
const mothsFor = n => n >= 6 ? 2 : 1;
function startMatch(humans, opt) {
  G.opt = Object.assign({}, OPT0, opt); const n = clamp(Math.max(G.opt.total, humans.length), 2, 8), nm = shuffle(NAMES.slice()).filter(x => !humans.includes(x));
  G.P = Array.from({ length: n }, (_, i) => i < humans.length ? mkPlayer(i, humans[i], false) : mkPlayer(i, nm.pop(), true));
  const hs = shuffle(G.P.filter(p => !p.bot).map(p => p.id)), bs = shuffle(G.P.filter(p => p.bot).map(p => p.id));
  // tək oyunda birinci raundda oyunçu gizlənir, ikincidə axtarır
  G.order = humans.length === 1 ? [...bs.slice(0, mothsFor(n)), hs[0], ...bs.slice(mothsFor(n))] : shuffle([...hs, ...bs]);
  G.maps = []; while (G.maps.length < G.opt.rounds) G.maps.push(...(G.opt.map >= 0 ? [G.opt.map] : shuffle(MAPS.map((_, i) => i))));
  G.rounds = G.opt.rounds; G.round = 0; G.on = true; nextRound();
}
function nextRound() {
  const n = G.P.length, k = mothsFor(n); G.map = G.maps[G.round]; G.round++; G.id++; loadMap(G.map);
  const moths = Array.from({ length: k }, (_, i) => G.order[((G.round - 1) * k + i) % n]), [mx, mz] = W.map.moth;
  const spots = shuffle(W.nav.reach.slice()).filter(c => Math.hypot(W.nav.X(c % W.nav.w) - mx, W.nav.Z((c / W.nav.w) | 0) - mz) > 5); let mi = 0;
  G.P.forEach((p, i) => {
    Object.assign(p, { role: +moths.includes(p.id), pose: 0, vy: 0, mv: 0, got: 0, stun: 0, gust: 0, sing: 0, ready: false, skin: newSkin(), caught: 0, ry: Math.random() * TAU, ai: { path: [], st: 'go', t: 0, sus: {}, seen: null, paint: null } }); p.first = !!p.role;
    if (p.role) { const c = navCell(mx + mi, mz); p.x = W.nav.X(c % W.nav.w); p.z = W.nav.Z((c / W.nav.w) | 0); p.ry = Math.atan2(-p.x, -p.z); mi++; } else { const c = spots[i * 37 % spots.length]; p.x = W.nav.X(c % W.nav.w); p.z = W.nav.Z((c / W.nav.w) | 0); }
    p.y = 0;
  });
  G.phase = 'hide'; const humanHider = G.P.some(p => !p.role && !p.bot && !p.off); G.t = humanHider ? G.opt.hide : 14;
  G.ev({ t: 'round' });
}
const dolls = () => G.P.filter(p => !p.role);
function endRound(why) {
  G.phase = 'end'; G.t = 9; const left = dolls(); left.forEach(p => { p.score += 20; p.wins++; }); if (!left.length) G.P.forEach(p => { if (p.first) p.score += 10; });
  G.ev({ t: 'end', left: left.map(p => p.id), last: G.round >= G.rounds });
}
function catchDoll(m, d) {
  d.role = 1; d.caught = 1; d.pose = 0; d.stun = 2.2; d.gust = 6; if (d.y < .1) d.y = 0; d.ai = { path: [], st: 'go', t: 0, sus: {}, seen: null }; m.score += 15; m.got++; m.stun = .5;
  G.ev({ t: 'got', a: m.id, b: d.id, x: d.x, y: d.y, z: d.z }); if (!dolls().length) endRound();
}
function doBite(m, target, x, y, z) {
  if (G.phase !== 'seek' || !m.role || m.stun > 0) return; const d = G.P[target];
  if (d && !d.role && Math.hypot(d.x - m.x, d.z - m.z) < 4.6 && Math.abs(d.y - m.y) < 3) return catchDoll(m, d);
  m.stun = 1.4; G.ev({ t: 'miss', a: m.id, x, y, z });
}
function doGust(m) {
  if (G.phase !== 'seek' || !m.role || m.stun > 0 || m.gust > 0) return; m.gust = 18;
  G.ev({ t: 'gust', a: m.id, x: m.x, y: m.y, z: m.z, L: dolls().filter(d => Math.hypot(d.x - m.x, d.z - m.z) < 5.5).map(d => [+(d.x + Math.random() * 2.4 - 1.2).toFixed(1), +midY(d).toFixed(1), +(d.z + Math.random() * 2.4 - 1.2).toFixed(1)]) });
  G.P.forEach(b => { if (b.role && (b.bot || b.off) && b.ai) dolls().forEach(d => { if (Math.hypot(d.x - m.x, d.z - m.z) < 5.5) b.ai.sus[d.id] = (b.ai.sus[d.id] || 0) + .12; }); });
}
function doSing(p) {
  if (G.phase !== 'seek' || p.role || p.sing > 0) return; p.sing = 8; p.score += 4; G.ev({ t: 'sing', a: p.id, x: p.x, y: midY(p), z: p.z });
  G.P.forEach(b => { if (b.role && (b.bot || b.off) && b.ai && Math.hypot(b.x - p.x, b.z - p.z) < 10) { b.ai.path = pathTo(b.x, b.z, p.x + Math.random() * 5 - 2.5, p.z + Math.random() * 5 - 2.5); b.ai.st = 'go'; } });
}
function step(dt) {
  if (!G.on || G.phase === 'off' || G.phase === 'done') return; G.t -= dt;
  G.P.forEach(p => { p.stun = Math.max(0, p.stun - dt); p.gust = Math.max(0, p.gust - dt); p.sing = Math.max(0, p.sing - dt); });
  if (G.phase === 'hide' || G.phase === 'seek') for (const p of G.P) if ((p.bot || p.off) && (G.phase === 'hide' || G.phase === 'seek')) think(p, dt);
  if (G.phase === 'seek') dolls().forEach(p => { p.score += dt * 60 / G.opt.seek; });
  if (G.phase === 'hide') { const h = G.P.filter(p => !p.role && !p.bot && !p.off); if (h.length && G.t > 4 && h.every(p => p.ready) && G.opt.hide - G.t > 6) G.t = 4; if (G.t <= 0) { G.phase = 'seek'; G.t = G.opt.seek; G.ev({ t: 'seek' }); } }
  else if (G.phase === 'seek') { if (G.t <= 0) endRound(); }
  else if (G.phase === 'end' && G.t <= 0) { if (G.round < G.rounds) nextRound(); else { G.phase = 'done'; G.ev({ t: 'done' }); } }
}
/* ---------- botlar ---------- */
function walk(p, dt, speed) {
  const a = p.ai, w = a.path[0]; p.mv = 0; if (!w) return true; const dx = w[0] - p.x, dz = w[1] - p.z, d = Math.hypot(dx, dz), s = speed * dt;
  if (d <= s + .08) { a.path.shift(); if (d < s) { p.x = w[0]; p.z = w[1]; } return !a.path.length; }
  p.x += dx / d * s; p.z += dz / d * s; p.y = 0; let t = Math.atan2(dx, dz) - p.ry; t = Math.atan2(Math.sin(t), Math.cos(t)); p.ry += t * Math.min(1, dt * 9); p.mv = 1; return false;
}
function think(p, dt) { if (p.role) thinkMoth(p, dt); else if (p.bot) thinkDoll(p, dt); }
function thinkDoll(p, dt) {
  const a = p.ai, L = G.opt.lvl;
  if (a.st === 'go') { // yer seç: bir neçə namizəddən divara ən yaxını, başqalarından uzağı
    let best = null; for (let k = 0; k < 26; k++) { const c = W.nav.reach[Math.random() * W.nav.reach.length | 0], q = { x: W.nav.X(c % W.nav.w), y: 0, z: W.nav.Z((c / W.nav.w) | 0) }, w = nearWall(q, 1.2); if (!w || w.p.k !== 'b') continue; const tall = w.p.top > 1.2, wide = Math.max(w.p.w, w.p.d) > 1.5; if (!tall && w.p.top < .65) continue; const o = Math.min(4, ...G.P.filter(o => o !== p && !o.role).map(o => Math.hypot((o.ai && o.ai.goal ? o.ai.goal.x : o.x) - q.x, (o.ai && o.ai.goal ? o.ai.goal.z : o.z) - q.z))), s = o + (tall ? 2 : 0) + (wide ? 1.5 : 0) + Math.random() * 3 + Math.min(3, Math.hypot(q.x - W.map.moth[0], q.z - W.map.moth[1]) / 3); if (!best || s > best.s) best = Object.assign(q, { s }); }
    a.goal = best || { x: p.x, z: p.z }; a.path = pathTo(p.x, p.z, a.goal.x, a.goal.z); a.st = 'walk'; return;
  }
  if (a.st === 'walk') { if (walk(p, dt, 3.4)) { p.mv = 0; const r = Math.random(), w = nearWall(p, 1.3); p.pose = w && w.p.top < 1.25 ? 1 : r < .85 ? 3 : 0; if (w) { p.ry = Math.atan2(w.nx, w.nz); if (p.pose === 3) snapFlat(p); else { const l = Math.hypot(w.nx, w.nz) || 1; p.x = w.x + w.nx / l * .27; p.z = w.z + w.nz / l * .27; } } else if (p.pose === 3) p.pose = 1; collide(p, radius(p.pose), heightOf(p.pose)); a.st = 'paint'; a.k = 0; a.off = 0; } return; }
  if (a.st === 'paint') {
    const fx = Math.sin(p.ry), fz = Math.cos(p.ry), n = Math.ceil(dt * [55, 85, 130][L]), bad = [.3, .16, .06][L];
    for (let i = 0; i < n && a.k < CELLS; i++, a.k++) { const q = a.k * 271 % CELLS, c = cell(p, q % COLS, (q / COLS) | 0), h = ray(c.pos[0] + fx * .02, c.pos[1], c.pos[2] + fz * .02, -fx, 0, -fz, 6), col = colorAt(h), e = (Math.random() < bad ? 55 : [16, 10, 5][L]); for (let t = 0; t < 3; t++) p.skin[q * 3 + t] = clamp(col[t] + (Math.random() - .5) * e, 0, 255); }
    p.dirty = true; if (a.k >= CELLS) { a.st = 'still'; a.t = 12 + Math.random() * 25; } return;
  }
  if (G.phase === 'seek') { a.t -= dt; if (a.t < 0) { a.t = 18 + Math.random() * 30; if (Math.random() < .5) doSing(p); } }
}
function thinkMoth(m, dt) {
  const a = m.ai, L = G.opt.lvl; if (G.phase !== 'seek' || m.stun > 0) { m.mv = 0; return; }
  a.look = (a.look || 0) - dt;
  if (a.look <= 0) {
    a.look = .25; const ex = m.x, ey = m.y + 1.35, ez = m.z; let top = null;
    for (const d of G.P) { if (d.role) continue; const dx = d.x - ex, dy = midY(d) - ey, dz = d.z - ez, r = Math.hypot(dx, dy, dz); let s = a.sus[d.id] || 0; const ang = Math.abs(Math.atan2(Math.sin(Math.atan2(dx, dz) - m.ry), Math.cos(Math.atan2(dx, dz) - m.ry)));
      if (r < 11 && (ang < .95 || r < 1.3) && !ray(ex, ey, ez, dx / r, dy / r, dz / r, r - .3)) { const v = expose(d, ex, ey, ez, 22), near = 1 - r / 13; s += .25 * [.55, .85, 1.25][L] * near * (Math.max(0, v - [.42, .36, .3][L]) * 1.35 + .012 + (d.mv ? .8 : 0)); } else s -= .25 * .04;
      a.sus[d.id] = clamp(s, 0, 1.3); if (s > .55 && (!top || s > top.s)) top = { d, s, r }; }
    if (top && a.st !== 'chase') { a.st = 'chase'; a.seen = top.d.id; a.path = pathTo(m.x, m.z, top.d.x, top.d.z); a.t = 7; a.re = .8; }
  }
  if (a.st === 'chase') {
    const d = G.P[a.seen]; a.t -= dt; a.re -= dt; if (!d || d.role || a.t < 0) { if (d) a.sus[d.id] = .1; a.st = 'go'; a.path = []; return; }
    const r = Math.hypot(d.x - m.x, d.z - m.z); if (a.re <= 0) { a.re = .7; a.path = pathTo(m.x, m.z, d.x, d.z); }
    if (r < 1.7) { m.ry = Math.atan2(d.x - m.x, d.z - m.z); m.mv = 0; a.wait = (a.wait || 0) + dt; if ((a.sus[d.id] || 0) > .95 || a.wait > 1.1) { a.wait = 0; a.st = 'go'; a.path = []; if ((a.sus[d.id] || 0) > .6) doBite(m, d.id); else a.sus[d.id] = .15; } return; }
    walk(m, dt, [3.1, 3.6, 4][L]); return;
  }
  if (a.st === 'scan') { a.t -= dt; m.mv = 0; m.ry += Math.sin(a.t * 1.7) * dt * 1.5; if (a.t <= 0) a.st = 'go'; if (m.gust <= 0 && Math.random() < dt * .25) doGust(m); if (Math.random() < dt * [.09, .06, .03][L]) { const h = ray(m.x, 1, m.z, Math.sin(m.ry), -.1, Math.cos(m.ry), 2.2); if (h) doBite(m, -1, h.x, h.y, h.z); } return; }
  if (!a.path.length) { const o = W.nav.reach; let best = 0, bs = -1; a.been = a.been || []; for (let k = 0; k < 8; k++) { const c = o[Math.random() * o.length | 0], x = W.nav.X(c % W.nav.w), z = W.nav.Z((c / W.nav.w) | 0), s = Math.min(8, ...a.been.map(b => Math.hypot(b[0] - x, b[1] - z))) + Math.random() * 2; if (s > bs) { bs = s; best = [x, z]; } } a.been.push(best); if (a.been.length > 7) a.been.shift(); a.path = pathTo(m.x, m.z, best[0], best[1]); }
  if (walk(m, dt, [2.4, 2.8, 3.2][L])) { a.st = 'scan'; a.t = .8 + Math.random() * 1.4; a.path = []; }
}
