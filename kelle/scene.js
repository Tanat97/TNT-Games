/* KƏLLƏ TOPU — səhnə: Bakı axşamı, stadion, qapılar, oyunçular, top və effektlər (Canvas 2D). */
(function () {
  'use strict';
  const { W, GW, GH, R, HR, PH, headY, headR, clamp } = window.KT, F = window.Faces, TAU = Math.PI * 2;
  let cv, g, w = 0, h = 0, dpr = 1, s = 1, gy = 0, port = false, camX = W / 2, back = null, crowd = null, ballTex = null, shake = 0, cheer = 0, time = 0, flash = 0, quality = 1;
  const M = 420, parts = [], trail = [], walk = [0, 0], bulge = [0, 0], wind = [];
  const rnd = (a, b) => a + Math.random() * (b - a), NEAR = 900;
  const can = (a, b) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(a)); c.height = Math.max(1, Math.ceil(b)); return c; };
  function seeded(n) { return () => (n = (n * 16807) % 2147483647) / 2147483647; }

  function layout(touch) {
    const nw = innerWidth, nh = innerHeight; w = nw; h = nh; dpr = Math.min(window.devicePixelRatio || 1, 2) * quality; cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); port = h > w * 1.05;
    if (port) { s = w >= 600 ? w / (W + 30) : w / 900; gy = h - (touch ? clamp(h * 0.36, 236, 330) : 170); }
    else { const strip = touch ? clamp(h * 0.24, 82, 150) : clamp(h * 0.17, 92, 150); s = Math.min(w / (W + 30), (h - strip) / 540); gy = h - strip; }
    paint();
  }
  /* ---------- dəyişməyən fon ---------- */
  function paint() {
    const k = s * dpr, bw = (W + M * 2) * k, bh = h * dpr, up = gy / s, dn = (h - gy) / s; back = can(bw, bh); const c = back.getContext('2d'), rr = seeded(77);
    c.scale(k, k); c.translate(M, up);                             // (0,0) = meydançanın sol ucu, ot xətti; y aşağı
    const X0 = -M, X1 = W + M, WW = X1 - X0; let q = c.createLinearGradient(0, -up, 0, -120); q.addColorStop(0, '#0f2444'); q.addColorStop(0.45, '#2f4d7a'); q.addColorStop(0.75, '#c46f5e'); q.addColorStop(1, '#ffc077'); c.fillStyle = q; c.fillRect(X0, -up, WW, up);
    for (let i = 0; i < 90; i++) { c.fillStyle = `rgba(255,255,255,${0.15 + rr() * 0.5})`; c.fillRect(X0 + rr() * WW, -up + rr() * Math.max(60, up - 520), 2, 2); }
    /* Alov Qüllələri və şəhər */
    const base = -330; q = c.createRadialGradient(W * 0.5, base, 40, W * 0.5, base, 620); q.addColorStop(0, 'rgba(255,190,110,.55)'); q.addColorStop(1, 'rgba(255,170,90,0)'); c.fillStyle = q; c.fillRect(X0, base - 620, WW, 620);
    c.fillStyle = '#3b3656'; for (let x = X0; x < X1;) { const a = 40 + rr() * 70, b = 30 + rr() * 85; c.fillRect(x, base - b, a, b + 60); x += a * 0.92; }
    c.fillStyle = 'rgba(255,214,140,.5)'; for (let i = 0; i < 170; i++) c.fillRect(X0 + rr() * WW, base - rr() * 62, 3, 4);
    const flame = (x, hh, b, lean) => { const p = new Path2D(`M${x - b} ${base + 40}C${x - b * 1.5} ${base - hh * 0.5} ${x - b * 0.6 + lean} ${base - hh * 0.8} ${x + lean} ${base - hh}C${x + b * 0.9 + lean} ${base - hh * 0.72} ${x + b * 1.35} ${base - hh * 0.4} ${x + b} ${base + 40}z`), z = c.createLinearGradient(x - b, base - hh, x + b, base); z.addColorStop(0, '#ffb25a'); z.addColorStop(0.4, '#c14f43'); z.addColorStop(1, '#3d2f55'); c.fillStyle = z; c.fill(p); c.save(); c.clip(p); c.strokeStyle = 'rgba(255,226,170,.22)'; c.lineWidth = 2; for (let y = 0; y < hh; y += 11) { c.beginPath(); c.moveTo(x - b * 2, base - y); c.lineTo(x + b * 2, base - y - 7); c.stroke(); } c.restore(); };
    flame(W * 0.5 - 118, 230, 40, 26); flame(W * 0.5 + 8, 285, 46, -14); flame(W * 0.5 + 128, 205, 38, -30);
    /* projektor dirəkləri */
    [-90, 330, W - 330, W + 90].forEach((x, i) => { const y = i % 3 ? -470 : -520; c.fillStyle = '#232942'; c.fillRect(x - 6, y, 12, -y - 260); c.fillStyle = '#1a2036'; c.fillRect(x - 62, y - 34, 124, 50); for (let a = 0; a < 5; a++) for (let b = 0; b < 2; b++) { const lx = x - 48 + a * 24, ly = y - 21 + b * 24; c.fillStyle = '#fffbe6'; c.beginPath(); c.arc(lx, ly, 9, 0, TAU); c.fill(); } const z = c.createRadialGradient(x, y - 8, 10, x, y - 8, 210); z.addColorStop(0, 'rgba(255,248,214,.62)'); z.addColorStop(1, 'rgba(255,240,190,0)'); c.fillStyle = z; c.fillRect(x - 210, y - 218, 420, 420); });
    /* tribuna */
    q = c.createLinearGradient(0, -330, 0, -90); q.addColorStop(0, '#20223c'); q.addColorStop(1, '#33365a'); c.fillStyle = q; c.fillRect(X0, -330, WW, 250); c.fillStyle = '#151830'; c.fillRect(X0, -338, WW, 12);
    crowd = [0, 1].map(n => { const o = can(bw, 260 * k), d = o.getContext('2d'), r2 = seeded(31 + n * 9); d.scale(k, k); d.translate(M, 0); for (let row = n; row < 8; row += 2) { const y = 22 + row * 27, z = 0.8 + row * 0.05; for (let x = X0 + (row % 2) * 11; x < X1; x += 22 * z) { if (r2() < 0.05) continue; const jx = x + r2() * 7, side = jx < W / 2 ? 0 : 1, fan = r2(), col = fan < 0.45 ? F.KIT[side].a : fan < 0.6 ? F.KIT[side].b : ['#f3ead8', '#5b5f86', '#f2b63c', '#3f7f6d', '#8a8fb5'][r2() * 5 | 0], lit = 0.5 + row * 0.055; d.globalAlpha = lit; d.fillStyle = col; d.beginPath(); d.ellipse(jx, y + 17 * z, 10 * z, 12 * z, 0, 0, TAU); d.fill(); d.fillStyle = ['#e9b48c', '#cf9063', '#f3cba8', '#a9714a'][r2() * 4 | 0]; d.beginPath(); d.arc(jx, y, 7.4 * z, 0, TAU); d.fill(); d.fillStyle = ['#1c1512', '#3b2417', '#6a4426', '#17171d'][r2() * 4 | 0]; d.beginPath(); d.arc(jx, y - 1.6 * z, 7.6 * z, Math.PI, TAU); d.fill(); if (r2() < 0.07) { d.fillStyle = F.KIT[side].a; d.fillRect(jx + 8, y - 22, 20, 13); d.fillStyle = '#ddd'; d.fillRect(jx + 6.5, y - 23, 2, 30); } } } return o; });
    /* reklam lövhələri */
    c.fillStyle = '#0a0f20'; c.fillRect(X0, -96, WW, 96);
    const ads = ['TNT GAMES', 'Kəllə Topu', 'BAKI', 'QOL!'], bwid = 280; c.textAlign = 'center'; c.textBaseline = 'middle'; for (let i = 0, x = X0; x < X1; i++, x += bwid) { const a = i % 4, col = ['#f2b63c', '#1d4fa0', '#0f7a63', '#b52a35'][a]; q = c.createLinearGradient(0, -90, 0, -12); q.addColorStop(0, col); q.addColorStop(1, '#0b1226'); c.fillStyle = col; c.fillRect(x + 3, -88, bwid - 6, 66); c.globalAlpha = 0.35; c.fillStyle = q; c.fillRect(x + 3, -88, bwid - 6, 66); c.globalAlpha = 1; c.fillStyle = a ? '#fff' : '#17130a'; c.font = '900 italic 36px Rubik,sans-serif'; c.fillText(ads[a], x + bwid / 2, -53); }
    /* ot: uzaq kənar 34 vahid yuxarıdan başlayır */
    q = c.createLinearGradient(0, -26, 0, dn); q.addColorStop(0, '#2f8a3b'); q.addColorStop(0.18, '#3fa348'); q.addColorStop(1, '#1b5c2c'); c.fillStyle = q; c.fillRect(X0, -26, WW, dn + 26);
    for (let i = 0; i < 24; i++) if (i % 2) { const x = X0 + i * WW / 24, x2 = x + WW / 24, c0 = W / 2, z = 1.25; c.fillStyle = 'rgba(255,255,190,.085)'; c.beginPath(); c.moveTo(x, -26); c.lineTo(x2, -26); c.lineTo(c0 + (x2 - c0) * z, dn); c.lineTo(c0 + (x - c0) * z, dn); c.fill(); }
    for (let i = 0; i < 2600; i++) { const x = X0 + rr() * WW, y = -24 + rr() * (dn + 24), l = 3 + rr() * 6; c.strokeStyle = rr() < 0.5 ? 'rgba(12,60,20,.28)' : 'rgba(170,235,130,.17)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(x, y); c.lineTo(x + rr() * 4 - 2, y - l); c.stroke(); }
    c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 5; c.beginPath(); c.moveTo(GW, -22); c.lineTo(GW - 34, dn); c.moveTo(W - GW, -22); c.lineTo(W - GW + 34, dn); c.moveTo(W / 2, -22); c.lineTo(W / 2, dn); c.stroke(); c.beginPath(); c.ellipse(W / 2, 26, 170, 44, 0, 0, TAU); c.stroke();
    q = c.createLinearGradient(0, -26, 0, 22); q.addColorStop(0, 'rgba(0,20,10,.45)'); q.addColorStop(1, 'rgba(0,20,10,0)'); c.fillStyle = q; c.fillRect(X0, -26, WW, 48);
    ballTex = makeBall(R * k * 1.4);
  }
  function makeBall(r) {
    const c = can(r * 2, r * 2), d = c.getContext('2d'); d.translate(r, r); d.scale(r, r); d.beginPath(); d.arc(0, 0, 1, 0, TAU); d.clip(); d.fillStyle = '#fbfaf5'; d.fillRect(-1, -1, 2, 2); d.fillStyle = '#20222e'; d.strokeStyle = '#8b8d98'; d.lineWidth = 0.045;
    const pent = (x, y, z, a, sq) => { d.save(); d.translate(x, y); d.rotate(a); d.scale(sq, 1); d.beginPath(); for (let i = 0; i < 5; i++) d.lineTo(Math.cos(i * TAU / 5) * z, Math.sin(i * TAU / 5) * z); d.closePath(); d.fill(); d.restore(); };
    pent(0, 0, 0.36, 0, 1); for (let i = 0; i < 5; i++) { const a = i * TAU / 5; d.beginPath(); d.moveTo(Math.cos(a) * 0.36, Math.sin(a) * 0.36); d.lineTo(Math.cos(a) * 0.68, Math.sin(a) * 0.68); d.stroke(); pent(Math.cos(a) * 0.9, Math.sin(a) * 0.9, 0.3, a + Math.PI, 0.72); d.beginPath(); d.moveTo(Math.cos(a) * 0.68, Math.sin(a) * 0.68); d.lineTo(Math.cos(a + TAU / 10) * 0.78, Math.sin(a + TAU / 10) * 0.78); d.lineTo(Math.cos(a + TAU / 5) * 0.68, Math.sin(a + TAU / 5) * 0.68); d.stroke(); } return c;
  }

  /* ---------- hissəciklər ---------- */
  function spawn(n, f) { for (let i = 0; i < n && parts.length < 260; i++) parts.push(f(i)); }
  const P = (x, y, vx, vy, l, r, c, o) => Object.assign({ x, y, vx, vy, l, m: l, r, c, gr: -900 }, o);
  /* Hadisələr: x artıq ekrandakı tərəfə çevrilmiş gəlir */
  function fx(e, S, X) {
    const x = e.x == null ? 0 : X(e.x);
    if (e.k === 'kick') { spawn(e.f ? 26 : 9, () => P(x, e.y, rnd(-300, 300), rnd(-60, 380), rnd(0.25, 0.6), rnd(3, 8), e.f ? ['#ffd34d', '#ff7a1f', '#ff3b1f'][Math.random() * 3 | 0] : '#fff', { glow: e.f })); if (e.f) shake = 12; else shake = Math.max(shake, 3); }
    if (e.k === 'ground' && e.v > 300) spawn(6, () => P(x, 4, rnd(-130, 130), rnd(60, 220), 0.4, rnd(2, 4), '#59b657'));
    if (e.k === 'land') spawn(5, () => P(X(S.p[e.i].x) + rnd(-20, 20), 3, rnd(-140, 140), rnd(40, 140), 0.35, rnd(3, 5), '#4da34f'));
    if (e.k === 'post') { spawn(10, () => P(x, e.y, rnd(-260, 260), rnd(-100, 300), 0.35, rnd(2, 4), '#ffe9a8', { glow: true })); shake = 6; }
    if (e.k === 'wall') spawn(12, () => P(x, e.y, rnd(-260, 260), rnd(-100, 260), 0.4, rnd(3, 7), '#ffb15c'));
    if (e.k === 'foul' || e.k === 'burn') { spawn(e.k === 'burn' ? 30 : 8, () => P(x, e.y, rnd(-320, 320), rnd(-60, 420), rnd(0.3, 0.7), rnd(4, 9), e.k === 'burn' ? ['#ffd34d', '#ff7a1f', '#ff3b1f'][Math.random() * 3 | 0] : '#ffe27a', { glow: true })); shake = e.k === 'burn' ? 16 : 5; }
    if (e.k === 'pow') { const col = ['#a8ecff', '#ffd34d', '#ff7a1f', '#ffb15c', '#8dff8a', '#ff6b8f', '#c79bff', '#dff6ff'][e.id], px = X(S.p[e.i].x), py = headY(S.p[e.i]); spawn(24, i => P(px, py, Math.cos(i / 24 * TAU) * 420, Math.sin(i / 24 * TAU) * 420, 0.45, 6, col, { glow: true, gr: 0 })); }
    if (e.k === 'goal') { cheer = 1; shake = 14; flash = 0.5; const gx = X(e.i ? 60 : W - 60), side = X(e.i ? 0 : W) < W / 2 ? 1 : -1; bulge[side > 0 ? 0 : 1] = 1; const col = F.KIT[e.i]; spawn(90, () => P(gx + rnd(-30, 60) * side, rnd(80, 260), rnd(60, 760) * side, rnd(250, 900), rnd(1.4, 2.6), rnd(5, 9), [col.a, col.t, '#f2b63c'][Math.random() * 3 | 0], { conf: true, gr: -620, rot: rnd(0, 6) })); }
    if (e.k === 'over') cheer = 1;
  }

  /* ---------- qapı ---------- */
  function goalBack(side, gh, k) {
    const u = (x, y) => [side ? W - x : x, -y], b = bulge[side] * 26; g.save(); const line = (...a) => { g.beginPath(); a.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...u(p[0], p[1]))); g.stroke(); };
    g.fillStyle = 'rgba(8,14,30,.3)'; g.beginPath(); [[GW, gh], [16 - b, gh - 14], [-6 - b, 0], [GW, 0]].forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...u(p[0], p[1]))); g.fill();
    g.strokeStyle = 'rgba(240,245,255,.5)'; g.lineWidth = 1.6; for (let i = 0; i <= 7; i++) { const t = i / 7; line([GW * t + (16 - b) * (1 - t), gh - 14 * (1 - t)], [GW * t + (-6 - b) * (1 - t), 0]); } for (let y = 0; y <= 11; y++) { const t = y / 11, x0 = (-6 - b * Math.sin(t * 3)) * (1 - t) + (16 - b) * t; line([x0, (gh - 14) * t], [GW, gh * t]); }
    g.strokeStyle = '#8d97ab'; g.lineWidth = 6; line([-6, 0], [16, gh - 14], [GW, gh]); g.restore();
  }
  function goalFront(side, gh, big) {
    const x = side ? W - GW : GW, d = side ? -1 : 1; g.save(); const q = g.createLinearGradient(x - 9, 0, x + 9, 0); q.addColorStop(0, '#fff'); q.addColorStop(0.55, '#e6ebf3'); q.addColorStop(1, '#8c97aa'); if (big) { g.shadowColor = '#8dff8a'; g.shadowBlur = 26; }
    g.fillStyle = q; g.fillRect(x - 8, -gh, 16, gh + 5); g.strokeStyle = '#f4f7fb'; g.lineCap = 'round'; g.lineWidth = 15; g.beginPath(); g.moveTo(x, -gh); g.lineTo(x - d * 34, -gh - 2); g.stroke(); g.restore();
  }

  /* ---------- oyunçu ---------- */
  function drawPlayer(S, i, x, y, flip, dt, cfg) {
    const p = S.p[i], q = S.p[1 - i], d = (i ? -1 : 1) * (flip ? -1 : 1), id = window.KT.CHARS[cfg.ch[i]].id, kit = F.KIT[i], v = Math.abs(p.vx), froz = q.f[0] > 0;
    if (!froz) walk[i] += v * dt * 0.034 * (p.vx * (i ? -1 : 1) < 0 ? -1 : 1);
    const cel = S.ph === PH.GOAL && S.last === i || S.ph === PH.OVER && S.sc[i] > S.sc[1 - i], sad = S.ph === PH.GOAL && S.last === 1 - i, bob = p.y < 1 ? Math.abs(Math.sin(walk[i])) * Math.min(1, v / 300) * 5 : 0, kick = p.kt > 0 ? (20 - p.kt) / 20 : -1;
    const ex = p.st || froz || sad ? 'hurt' : cel ? 'joy' : kick >= 0 ? 'yell' : 'idle', hr = headR(p), hy = 46 * p.bs + hr * 0.9;
    g.fillStyle = `rgba(4,24,12,${0.42 * (1 - clamp(y / 420, 0, 0.75))})`; g.beginPath(); g.ellipse(x, 8, (52 - clamp(y / 14, 0, 22)) * p.bs, 10 * p.bs, 0, 0, TAU); g.fill();
    g.save(); g.translate(x, -y - (cel && p.y < 1 ? Math.abs(Math.sin(time * 9)) * 16 : 0)); g.save(); g.scale(d, 1); if (p.st > 14) g.rotate(-0.35);
    F.body(g, { kit, s: p.bs * 1.03, ph: walk[i], mv: clamp(v / 320, 0, 1), air: p.y > 4, kick, cel, robot: id === 'robot' });
    const big = p.f[1] > 0, px = hr * s * dpr, sp = F.sprite(id, ex, px), z = hr * 4; g.translate(3, -hy - bob); g.rotate((cel ? Math.sin(time * 12) * 0.1 : 0) + clamp(p.vx * (i ? -1 : 1) / 440, -1, 1) * 0.06 + (kick >= 0 ? Math.sin(kick * Math.PI) * -0.12 : 0));
    if (p.f[2] > 0) { const f = g.createRadialGradient(0, 0, hr * 0.6, 0, 0, hr * 1.7); f.addColorStop(0, 'rgba(255,150,30,.75)'); f.addColorStop(1, 'rgba(255,80,20,0)'); g.fillStyle = f; g.fillRect(-hr * 2, -hr * 2, hr * 4, hr * 4); if (Math.random() < 0.6) spawn(1, () => P(x + rnd(-14, 40) * d, y + rnd(10, 40), rnd(-40, 40), rnd(90, 240), 0.5, rnd(5, 10), Math.random() < 0.5 ? '#ff8a1f' : '#ffd34d', { glow: true, gr: 200 })); }
    if (big) { g.shadowColor = '#ffd34d'; g.shadowBlur = 24; }
    g.drawImage(sp, -z / 2, -z / 2 - z * 0.05, z, z); g.shadowBlur = 0; g.restore();
    if (froz) { const H = hy + hr + 10, B = hr + 12; g.fillStyle = 'rgba(150,226,255,.46)'; g.strokeStyle = 'rgba(236,252,255,.95)'; g.lineWidth = 4; g.lineJoin = 'round'; g.beginPath(); [[-B, 4], [-B - 5, -H * 0.5], [-B * 0.7, -H], [B * 0.2, -H - 10], [B * 0.85, -H * 0.92], [B + 5, -H * 0.4], [B - 3, 4]].forEach((c, n) => g[n ? 'lineTo' : 'moveTo'](c[0], c[1])); g.closePath(); g.fill(); g.stroke(); g.lineWidth = 3; g.beginPath(); g.moveTo(-B * 0.55, -H * 0.8); g.lineTo(-B * 0.75, -H * 0.4); g.moveTo(B * 0.2, -H * 0.9); g.lineTo(-B * 0.1, -H * 0.55); g.stroke(); }
    if (p.st > 14 && !froz) for (let n = 0; n < 3; n++) { const a = time * 7 + n * TAU / 3; g.fillStyle = '#ffe27a'; g.font = '700 26px sans-serif'; g.textAlign = 'center'; g.fillText('★', Math.cos(a) * hr * 0.9, -hy - hr - 6 + Math.sin(a) * 9); }
    if (p.f[5] > 0) { g.strokeStyle = '#ff6b8f'; g.lineWidth = 4; for (let n = 0; n < 3; n++) { const t = (time * 1.6 + n / 3) % 1; g.globalAlpha = t; g.beginPath(); g.arc(d * 60, -56, 150 * (1 - t) + 20, d > 0 ? -1 : Math.PI - 1, d > 0 ? 1 : Math.PI + 1); g.stroke(); } g.globalAlpha = 1; }
    g.restore();
  }
  function drawWall(S, i, X) {
    const f = S.p[i].f[3]; if (!f) return; const x = X(i ? W - GW - 6 : GW + 6), H = S.gh[i] + 40, t = clamp((240 - f) / 12, 0, 1) * clamp(f / 12, 0, 1), hh = H * t, d = x < W / 2 ? 1 : -1; g.save(); g.globalAlpha = f < 60 && f % 12 < 6 ? 0.6 : 1; g.beginPath(); g.rect(x - 20, -hh, 40, hh + 6); g.clip();
    const q = g.createLinearGradient(x - 20 * d, 0, x + 20 * d, 0); q.addColorStop(0, '#7d3a22'); q.addColorStop(1, '#d97842'); g.fillStyle = q; g.fillRect(x - 20, -hh, 40, hh + 6); g.strokeStyle = '#4e2214'; g.lineWidth = 3; for (let r = 0, y = 6; y > -hh; y -= 20, r++) { g.beginPath(); g.moveTo(x - 20, y); g.lineTo(x + 20, y); const m = x + (r % 2 ? 7 : -7); g.moveTo(m, y); g.lineTo(m, y - 20); g.stroke(); } g.fillStyle = 'rgba(255,230,190,.35)'; g.fillRect(x + (d > 0 ? 15 : -20), -hh, 5, hh); g.restore();
  }
  function drawBall(S, x, y, a, flip) {
    const b = S.b, v = Math.hypot(b.vx, b.vy), hot = b.fire > 0; trail.push([x, y]); if (trail.length > 12) trail.shift();
    g.fillStyle = `rgba(4,24,12,${0.4 * (1 - clamp(y / 520, 0, 0.8))})`; g.beginPath(); g.ellipse(x, 8, R * (1 - clamp(y / 900, 0, 0.45)), 7, 0, 0, TAU); g.fill();
    if (v > 720 || hot) for (let i = 1; i < trail.length; i++) { const t = i / trail.length; g.fillStyle = hot ? `rgba(255,${90 + 120 * t | 0},30,${t * 0.5})` : `rgba(255,255,255,${t * 0.16})`; g.beginPath(); g.arc(trail[i][0], -trail[i][1], R * t * (hot ? 1.25 : 0.95), 0, TAU); g.fill(); }
    if (hot) { const q = g.createRadialGradient(x, -y, R * 0.5, x, -y, R * 2.4); q.addColorStop(0, 'rgba(255,190,60,.9)'); q.addColorStop(1, 'rgba(255,60,10,0)'); g.fillStyle = q; g.fillRect(x - R * 3, -y - R * 3, R * 6, R * 6); spawn(1, () => P(x, y, rnd(-60, 60), rnd(40, 200), 0.45, rnd(6, 12), Math.random() < 0.5 ? '#ff8a1f' : '#ffd34d', { glow: true, gr: 200 })); }
    g.save(); g.translate(x, -y); g.save(); g.rotate(flip ? -a : a); g.drawImage(ballTex, -R, -R, R * 2, R * 2); g.restore(); const q = g.createRadialGradient(-R * 0.35, -R * 0.45, R * 0.1, 0, 0, R); q.addColorStop(0, 'rgba(255,255,255,.55)'); q.addColorStop(0.45, 'rgba(255,255,255,0)'); q.addColorStop(1, hot ? 'rgba(190,40,0,.6)' : 'rgba(16,20,48,.62)'); g.fillStyle = q; g.beginPath(); g.arc(0, 0, R, 0, TAU); g.fill(); g.restore();
  }

  /* pose = {bx, by, ba, px: [], py: []}: ekranda göstəriləcək hamar mövqelər */
  function render(dt, S, pose, o) {
    time += dt; cheer = Math.max(0, cheer - dt * 0.35); shake *= Math.exp(-dt * 9); flash = Math.max(0, flash - dt * 1.6); bulge[0] *= Math.exp(-dt * 3); bulge[1] *= Math.exp(-dt * 3);
    const flip = o.me === 1, X = x => flip ? W - x : x, cfg = S.cfg, L = flip ? 1 : 0, bx = X(pose.bx);
    if (port && w / s < W) { const half = w / s / 2, my = X(pose.px[o.me]), t = clamp(bx * 0.6 + my * 0.4, half - 40, W - half + 40); camX += (t - camX) * (1 - Math.exp(-dt * 6)); camX = clamp(camX, my - half + 75, my + half - 75); }   // öz oyunçun həmişə ekrandadır
     else camX = W / 2;
    const k = s * dpr, sx = (Math.random() - 0.5) * shake, sy = (Math.random() - 0.5) * shake, ox = (w / 2 - camX * s) * dpr; g.setTransform(1, 0, 0, 1, 0, 0);
    if (w / s > W + M * 2) { g.fillStyle = '#0a0f20'; g.fillRect(0, 0, cv.width, cv.height); }
    g.drawImage(back, ox - M * k + sx, 0); crowd.forEach((c, n) => { const j = Math.abs(Math.sin(time * (cheer ? 11 : 1.6) + n * 1.7)) * (cheer ? 12 * cheer + 2 : 1.6); g.drawImage(c, ox - M * k + sx, (gy - (330 + j) * s) * dpr); });
    /* lövhələr tribunanın qarşısında qalır */
    const by0 = Math.round((gy - 96 * s) * dpr); g.drawImage(back, 0, by0, back.width, Math.ceil(96 * k), ox - M * k + sx, by0, back.width, Math.ceil(96 * k));
    g.setTransform(k, 0, 0, k, ox + sx * dpr, gy * dpr + sy * dpr);
    [0, 1].forEach(i => { const side = X(i ? W : 0) > W / 2 ? 1 : 0; goalBack(side, S.gh[i]); });
    const wnd = S.p[0].f[7] > 0 ? 1 : S.p[1].f[7] > 0 ? -1 : 0; if (wnd) { const d = wnd * (flip ? -1 : 1); if (wind.length < 26) wind.push({ x: d > 0 ? rnd(-200, W) : rnd(0, W + 200), y: rnd(20, 520), l: rnd(90, 240), v: rnd(900, 1700) * d, t: 0.7 }); }
    drawWall(S, 0, X); drawWall(S, 1, X);
    const order = o.me ? [0, 1] : [1, 0]; order.forEach(i => drawPlayer(S, i, X(pose.px[i]), pose.py[i], flip, dt, cfg)); drawBall(S, bx, pose.by, pose.ba, flip);
    [0, 1].forEach(i => { const side = X(i ? W : 0) > W / 2 ? 1 : 0; goalFront(side, S.gh[i], S.gh[i] > GH + 8); });
    for (let i = wind.length - 1; i >= 0; i--) { const q = wind[i]; q.x += q.v * dt; q.t -= dt; if (q.t <= 0) { wind.splice(i, 1); continue; } g.strokeStyle = `rgba(235,248,255,${q.t * 0.8})`; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(q.x, -q.y); g.quadraticCurveTo(q.x - Math.sign(q.v) * q.l * 0.5, -q.y - 14, q.x - Math.sign(q.v) * q.l, -q.y); g.stroke(); }
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i]; p.l -= dt; if (p.l <= 0) { parts.splice(i, 1); continue; } p.vy += p.gr * dt; if (p.conf) { p.vx *= Math.exp(-dt * 1.4); p.vy = Math.max(p.vy, -170); } p.x += p.vx * dt; p.y += p.vy * dt; if (p.y < 2) { p.y = 2; p.vx *= 0.8; } const a = clamp(p.l / p.m * 1.6, 0, 1); g.globalAlpha = a; g.fillStyle = p.c;
      if (p.conf) { g.save(); g.translate(p.x, -p.y); g.rotate(p.rot + time * 6); g.fillRect(-p.r, -p.r * 0.5 * Math.cos(time * 8 + p.rot), p.r * 2, p.r * Math.cos(time * 8 + p.rot)); g.restore(); } else { if (p.glow) g.globalCompositeOperation = 'lighter'; g.beginPath(); g.arc(p.x, -p.y, p.r * (p.glow ? p.l / p.m : 1), 0, TAU); g.fill(); g.globalCompositeOperation = 'source-over'; }
    } g.globalAlpha = 1;
    /* ekrandan kənar: top yuxarıda, rəqib yanda */
    const topY = (gy - pose.by * s); if (topY < -R * s) { g.setTransform(dpr, 0, 0, dpr, 0, 0); const tx = clamp(w / 2 + (bx - camX) * s, 20, w - 20); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(tx, 52); g.lineTo(tx - 9, 66); g.lineTo(tx + 9, 66); g.fill(); }
    if (port && o.live) { const q = w / 2 + (bx - camX) * s; if (q > w + 6 || q < -6) { g.setTransform(dpr, 0, 0, dpr, 0, 0); const e = q > w ? w - 22 : 22, y = gy - pose.by * s; g.fillStyle = '#fff'; g.beginPath(); g.arc(e, y, 14, 0, TAU); g.fill(); g.drawImage(ballTex, e - 12, y - 12, 24, 24); } }
    if (port && o.live) { const f = 1 - o.me, px = w / 2 + (X(pose.px[f]) - camX) * s; if (px > w + 14 || px < -14) { g.setTransform(dpr, 0, 0, dpr, 0, 0); const ax = px > w ? w - 26 : 26, ay = gy - 60 * s - pose.py[f] * s; g.fillStyle = F.KIT[f].a; g.beginPath(); g.arc(ax, ay, 19, 0, TAU); g.fill(); g.save(); g.translate(ax, ay); g.scale(px > w ? -1 : 1, 1); g.drawImage(F.sprite(window.KT.CHARS[cfg.ch[f]].id, 'idle', 32), -30, -33, 60, 60); g.restore(); } }
    if (flash > 0) { g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = `rgba(255,246,214,${flash * 0.5})`; g.fillRect(0, 0, cv.width, cv.height); }
  }
  /* Menyudakı böyük personaj */
  function hero(c, ch, kit, t) {
    const r = Math.min(c.clientWidth, c.clientHeight), z = Math.min(devicePixelRatio || 1, 2); if (!r) return; if (c.width !== Math.round(c.clientWidth * z)) { c.width = Math.round(c.clientWidth * z); c.height = Math.round(c.clientHeight * z); }
    const d = c.getContext('2d'), u = c.height / 196; d.setTransform(1, 0, 0, 1, 0, 0); d.clearRect(0, 0, c.width, c.height); d.translate(c.width / 2, c.height - 14 * u); d.scale(u, u); const id = window.KT.CHARS[ch].id, k = t < 0.33 ? t * 3 : -1;
    d.fillStyle = 'rgba(0,0,0,.35)'; d.beginPath(); d.ellipse(0, 4, 48, 8, 0, 0, TAU); d.fill(); F.body(d, { kit: F.KIT[kit], s: 1.03, ph: 0, mv: 0, air: false, kick: k, robot: id === 'robot' }); const hr = HR, b = Math.sin(t * 2.4) * 1.5; d.translate(3, -46 - hr * 0.9 + b); d.drawImage(F.sprite(id, k >= 0 ? 'yell' : 'idle', hr * u), -hr * 2, -hr * 2.2, hr * 4, hr * 4);
  }
  window.Scene = {
    init(c) { cv = c; g = c.getContext('2d', { alpha: false }); }, layout, render, fx, hero,
    clear() { parts.length = 0; trail.length = 0; wind.length = 0; cheer = 0; }, jump() { trail.length = 0; },
    slow(touch) { if (quality > 0.55) { quality *= 0.8; layout(touch); return true; } return false; }, get info() { return { s, gy, w, h, port, quality }; }
  };
})();
