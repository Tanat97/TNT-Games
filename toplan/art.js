/* Toplan və Məstan — rəsm. Hər şey vektordur, xarici şəkil yoxdur. Dünya vahidi metrdir. */
(function (root) {
  'use strict';
  const { clamp, rng } = root.TM, TAU = Math.PI * 2;
  const TH = [
    { sky: ['#63b8f2', '#c4ecff', '#f4fbe4'], far: '#a9dba0', mid: '#7cc56d', near: '#58ab4b', soil: '#9a6236', soil2: '#7d4c27', top: '#5fc23a', top2: '#3f9a26', dust: '#e9ffd9' },
    { sky: ['#3b2f6e', '#d9607a', '#ffc27d'], far: '#7d4377', mid: '#5b3468', near: '#432a57', soil: '#a65a4a', soil2: '#8a4539', top: '#e2844f', top2: '#b3552f', dust: '#ffe0bd' },
    { sky: ['#2fa3c7', '#9fe0e4', '#fff0cd'], far: '#79c3cf', mid: '#4fa9ba', near: '#2f8ca3', soil: '#e6c48a', soil2: '#cfa566', top: '#f6e0ae', top2: '#d9b679', dust: '#fff7df' }
  ];
  const PET = [
    { c: '#f3e3c8', d: '#d9bf98', s: '#9b5b32', belly: '#fffaf0', col: '#e5383b', tag: '#ffd23f' },
    { c: '#f08a2c', d: '#c9641a', s: '#b9540f', belly: '#ffe7c7', col: '#129a8f', tag: '#e9f7f5' }
  ];
  const INK = '#33202a';
  let c, T = 0;
  const circ = (x, y, r) => { c.beginPath(); c.arc(x, y, r, 0, TAU); }, ell = (x, y, a, b, r) => { c.beginPath(); c.ellipse(x, y, a, b, r || 0, 0, TAU); };
  const rr = (x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2)); };
  const line = (w, col, ...p) => { c.lineWidth = w; c.strokeStyle = col; c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.stroke(); };

  /* ---------- heyvan ---------- */
  function limb(x1, y1, x2, y2, w, col, out) { const mx = (x1 + x2) / 2 + (y2 - y1) * .12, my = (y1 + y2) / 2 - (x2 - x1) * .12; for (const [k, q] of [[w + .07, out], [w, col]]) { c.lineWidth = k; c.strokeStyle = q; c.beginPath(); c.moveTo(x1, y1); c.quadraticCurveTo(mx, my, x2, y2); c.stroke(); } }
  /* p = [x, y, bucaq, açılma, fırlanma, istiqamət, hal, tutur, hx, hy] */
  function pet(k, p, t) {
    const P = PET[k], dir = p[5] || 1, e = p[3], w = clamp(p[4], -9, 9) * dir, cat = k === 1; c.save(); c.translate(p[0], p[1]); c.rotate(p[2]); c.lineCap = c.lineJoin = 'round';
    let hx = null, hy; if (p[8] != null) { const dx = p[8] - p[0], dy = p[9] - p[1], C = Math.cos(-p[2]), S = Math.sin(-p[2]); hx = dx * C - dy * S; hy = dx * S + dy * C; }
    c.scale(dir, 1); if (hx != null) hx *= dir;
    const sw = Math.sin(t * 7 + k * 2) * .05, fy = .55 + e;
    /* quyruq */
    const tx = -.62 - w * .02, ty = cat ? -.28 + w * .05 : .02 + w * .05;
    for (const [q, col] of [[cat ? .2 : .22, INK], [cat ? .13 : .15, cat ? P.c : P.s]]) { c.lineWidth = q; c.strokeStyle = col; c.beginPath(); c.moveTo(-.22, .4); if (cat) c.bezierCurveTo(-.72, .5, -.4 + sw, .05, tx, ty + sw); else c.quadraticCurveTo(-.55, .38, tx + .03, ty + sw * 2); c.stroke(); }
    /* arxa əl və ayaq */
    limb(-.13, .38, -.17, fy - .03, .19, P.d, INK); c.fillStyle = INK; ell(-.12, fy + .05, .2, .135); c.fill(); c.fillStyle = P.d; ell(-.12, fy + .05, .165, .1); c.fill();
    const up = p[7] ? 1 : 0, ax = hx != null ? hx : up ? .16 : .46 + sw, ay = hx != null ? hy : up ? -1.02 : -.02 + w * .03;
    limb(-.16, -.02, hx != null ? hx : up ? -.2 : -.44, ay + (hx != null ? .02 : 0), .16, P.d, INK);
    /* gövdə */
    c.fillStyle = INK; rr(-.375, -.5, .75, 1.19, .37); c.fill(); c.fillStyle = P.c; rr(-.335, -.46, .67, 1.11, .33); c.fill();
    c.save(); rr(-.335, -.46, .67, 1.11, .33); c.clip();
    if (cat) { c.fillStyle = P.s; for (const y of [.0, .19, .38]) { c.beginPath(); c.moveTo(-.36, y - .05); c.lineTo(-.1, y + .02); c.lineTo(-.36, y + .08); c.fill(); } } else { c.fillStyle = P.s; ell(-.24, .22, .24, .27, .3); c.fill(); }
    c.fillStyle = P.belly; ell(.13, .3, .2, .33); c.fill(); c.restore();
    /* ön ayaq */
    limb(.12, .4, .13, fy - .03, .19, P.c, INK); c.fillStyle = INK; ell(.18, fy + .05, .2, .135); c.fill(); c.fillStyle = cat ? P.belly : P.c; ell(.18, fy + .05, .165, .1); c.fill();
    /* baş */
    c.save(); c.translate(.03, -.52); c.rotate(clamp(-w * .012, -.12, .12));
    if (cat) { for (const s of [-1, 1]) { c.fillStyle = P.c; c.strokeStyle = INK; c.lineWidth = .05; c.beginPath(); c.moveTo(s * .37, -.1); c.lineTo(s * .33, -.52); c.lineTo(s * .06, -.34); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#ffb9a8'; c.beginPath(); c.moveTo(s * .3, -.24); c.lineTo(s * .29, -.42); c.lineTo(s * .15, -.32); c.fill(); } }
    c.fillStyle = INK; ell(0, 0, .43, .385); c.fill(); c.fillStyle = P.c; ell(0, 0, .39, .345); c.fill();
    c.save(); ell(0, 0, .39, .345); c.clip(); c.fillStyle = P.s;
    if (cat) { for (const x of [-.1, .03, .16]) { c.beginPath(); c.moveTo(x - .04, -.36); c.lineTo(x + .04, -.36); c.lineTo(x, -.17); c.fill(); } for (const y of [-.02, .11]) { c.beginPath(); c.moveTo(-.4, y - .04); c.lineTo(-.24, y + .01); c.lineTo(-.4, y + .05); c.fill(); } } else { ell(-.16, -.1, .19, .22, .3); c.fill(); }
    c.fillStyle = P.belly; ell(.13, .16, cat ? .2 : .25, cat ? .13 : .17); c.fill(); c.restore();
    if (!cat) { const f = clamp(w * .09, -.7, .7); for (const s of [-1, 1]) { c.save(); c.translate(s * .3, -.2); c.rotate(s * .25 + f); c.fillStyle = INK; ell(s * .06, .17, .145, .275); c.fill(); c.fillStyle = P.s; ell(s * .06, .17, .108, .235); c.fill(); c.restore(); } }
    /* üz */
    const bl = (t + k * 1.7) % 3.4 < .12 && p[6] !== 1;
    for (const x of [-.04, .24]) {
      if (p[6] === 1) { line(.05, INK, x - .06, -.12, x + .06, 0); line(.05, INK, x + .06, -.12, x - .06, 0); continue; }
      if (bl) { line(.045, INK, x - .07, -.05, x + .07, -.05); continue; }
      c.fillStyle = '#fff'; ell(x, -.06, .095, .115); c.fill(); c.strokeStyle = INK; c.lineWidth = .025; c.stroke(); c.fillStyle = cat ? '#1c7a4a' : INK; ell(x + .03, -.05, .055, .075); c.fill(); if (cat) { c.fillStyle = INK; ell(x + .03, -.05, .025, .07); c.fill(); } c.fillStyle = '#fff'; circ(x + .045, -.08, .02); c.fill();
    }
    c.fillStyle = cat ? '#e8697a' : INK; ell(.13, .075, cat ? .05 : .085, cat ? .035 : .06); c.fill();
    const op = e > .2 || p[6] === 1; c.lineWidth = .035; c.strokeStyle = INK;
    if (op) { c.fillStyle = '#8d2437'; c.beginPath(); c.arc(.13, .17, .085, 0, Math.PI); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#ff8fa0'; ell(.13, .225, .045, .025); c.fill(); }
    else { c.beginPath(); c.arc(.07, .15, .06, .2, Math.PI - .2); c.stroke(); c.beginPath(); c.arc(.19, .15, .06, .2, Math.PI - .2); c.stroke(); }
    if (cat) { for (const s of [[.27, .1, .5, .05], [.27, .14, .5, .17], [-.02, .12, -.24, .09], [-.02, .16, -.22, .21]]) line(.022, INK, ...s); }
    c.restore();
    /* boyunbağı və ön əl */
    c.lineWidth = .1; c.strokeStyle = P.col; c.beginPath(); c.moveTo(-.29, -.2); c.quadraticCurveTo(.04, -.07, .32, -.2); c.stroke(); c.fillStyle = P.tag; c.strokeStyle = INK; c.lineWidth = .025; circ(.1, -.075, .07); c.fill(); c.stroke();
    limb(.18, -.0, ax, ay, .16, P.c, INK); c.fillStyle = INK; circ(ax, ay, .13); c.fill(); c.fillStyle = cat ? P.belly : P.c; circ(ax, ay, .095); c.fill();
    c.restore();
  }

  /* ---------- əşyalar ---------- */
  function sausage(x, y, t) {
    c.save(); c.translate(x, y + Math.sin(t * 2.6 + x) * .1); c.fillStyle = '#fff6c955'; circ(0, 0, .72 + Math.sin(t * 3) * .05); c.fill(); c.rotate(-.5 + Math.sin(t * 1.7) * .12); c.lineCap = 'round';
    for (const [w, col] of [[.46, INK], [.37, '#c8402f']]) { c.lineWidth = w; c.strokeStyle = col; c.beginPath(); c.moveTo(-.38, -.04); c.quadraticCurveTo(0, .2, .38, -.04); c.stroke(); }
    line(.07, INK, -.56, -.12, -.68, -.2); line(.07, INK, .56, -.12, .68, -.2);
    c.lineWidth = .06; c.strokeStyle = '#ff9d7d'; c.beginPath(); c.moveTo(-.34, -.1); c.quadraticCurveTo(-.1, .03, .1, .02); c.stroke();
    for (const x1 of [-.18, .04, .26]) line(.045, '#7d1f1a', x1 - .03, .0, x1 + .05, .16 - Math.abs(x1) * .3); c.restore();
  }
  function home(x, y, w, t) {
    c.save(); c.translate(x, y); c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = .07;
    c.fillStyle = '#ffe6a344'; circ(0, -.9, 1.7 + Math.sin(t * 2) * .08); c.fill();
    c.fillStyle = '#f7efe0'; rr(-1.05, -1.5, 2.1, 1.5, .08); c.fill(); c.stroke();
    for (const yy of [-1.1, -.72, -.34]) line(.03, '#d8c7a8', -1, yy, 1, yy);
    c.strokeStyle = INK; c.lineWidth = .07; c.fillStyle = '#d6453d'; c.beginPath(); c.moveTo(-1.35, -1.38); c.lineTo(0, -2.5); c.lineTo(1.35, -1.38); c.lineTo(1.15, -1.18); c.lineTo(0, -2.1); c.lineTo(-1.15, -1.18); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#4b2a26'; c.beginPath(); c.moveTo(-.55, 0); c.lineTo(-.55, -.72); c.arc(0, -.72, .55, Math.PI, 0); c.lineTo(.55, 0); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#ffb84a'; c.beginPath(); c.moveTo(-.4, 0); c.lineTo(-.4, -.68); c.arc(0, -.68, .4, Math.PI, 0); c.lineTo(.4, 0); c.fill();
    c.fillStyle = INK; const pw = (a, b) => { ell(a, b + .05, .1, .08); c.fill(); for (const q of [-1, 0, 1]) { circ(a + q * .085, b - .06 - (q ? 0 : .035), .038); c.fill(); } }; pw(0, -1.62); c.restore();
  }
  function hydrant(x, y, on, t) {
    c.save(); c.translate(x, y); c.strokeStyle = INK; c.lineWidth = .06; c.lineJoin = 'round'; c.fillStyle = on ? '#e5383b' : '#a9a3a6';
    rr(-.42, -.62, .84, .24, .08); c.fill(); c.stroke(); rr(-.25, -.95, .5, .95, .1); c.fill(); c.stroke(); rr(-.36, -.14, .72, .14, .04); c.fill(); c.stroke(); c.beginPath(); c.arc(0, -.93, .27, Math.PI, 0); c.closePath(); c.fill(); c.stroke(); circ(0, -.5, .13); c.fillStyle = on ? '#ffd23f' : '#d3ced0'; c.fill(); c.stroke();
    if (on) { c.lineCap = 'round'; for (let i = 0; i < 4; i++) { const k = (t * 1.3 + i / 4) % 1; c.fillStyle = `rgba(120,205,245,${1 - k})`; for (const s of [-1, 1]) { circ(s * (.45 + k * .7), -.5 - Math.sin(k * 2.6) * .5 + k * .5, .07); c.fill(); } } } c.restore();
  }
  function thorns(x, y, w) {
    c.fillStyle = '#2c4a34'; c.strokeStyle = INK; c.lineWidth = .05; c.lineJoin = 'round'; const n = Math.round(w / .3); c.beginPath(); c.moveTo(x, y + .06);
    for (let i = 0; i < n; i++) { const a = x + i * w / n, d = w / n; c.lineTo(a + d * .5 + (i % 2 ? .05 : -.05), y - (i % 2 ? .48 : .62)); c.lineTo(a + d, y - .1); } c.lineTo(x + w, y + .06); c.closePath(); c.fill(); c.stroke();
    for (let i = 0; i < n; i += 2) { c.fillStyle = '#e8486b'; circ(x + (i + .8) * w / n, y - .18, .09); c.fill(); }
  }
  function plank(x, y, w, h, kind) {
    const K = { log: ['#b97a43', '#8f5a2e'], pier: ['#c99a62', '#9d713f'], steel: ['#d9633b', '#a8431f'], chim: ['#b75a48', '#8d4032'], isle: ['#e6c48a', '#cfa566'], soil: ['#9a6236', '#7d4c27'] }[kind] || ['#b97a43', '#8f5a2e'];
    c.lineWidth = .06; c.strokeStyle = INK;
    if (kind === 'pier') for (let a = x + .5; a < x + w - .2; a += Math.max(1.6, w - 1)) if (y > -2.2) { c.fillStyle = '#7f5a35'; c.fillRect(a - .13, y + h - .1, .26, 8); }
    if (kind === 'isle') { c.fillStyle = K[0]; c.beginPath(); c.moveTo(x, y + .1); c.lineTo(x + w, y + .1); c.quadraticCurveTo(x + w - .3, y + h + .3, x + w - 3, y + h + .8); c.quadraticCurveTo(x + w / 2, y + h + 2, x + 3, y + h + .8); c.quadraticCurveTo(x + .3, y + h + .3, x, y + .1); c.fill(); c.stroke(); c.fillStyle = '#5fc23a'; rr(x - .1, y, w + .2, .42, .2); c.fill(); c.stroke(); return; }
    c.fillStyle = K[0]; rr(x, y, w, h, kind === 'chim' || kind === 'soil' ? .06 : .16); c.fill(); c.stroke();
    if (kind === 'chim') { for (let r = 0, b = y + .3; b < y + h - .05; b += .3, r++) { line(.03, K[1], x + .06, b, x + w - .06, b); for (let a = x + (r % 2 ? .3 : .6); a < x + w - .1; a += .6) line(.03, K[1], a, b, a, Math.min(b + .3, y + h - .05)); } c.fillStyle = K[1]; c.strokeStyle = INK; c.lineWidth = .06; rr(x - .1, y, w + .2, .22, .05); c.fill(); c.stroke(); }
    else if (kind === 'steel') { for (let a = x + .1; a < x + w - .3; a += .4) line(.05, K[1], a, y + h - .06, a + .2, y + .06, a + .4, y + h - .06); }
    else if (kind !== 'soil') { for (let a = x + .7; a < x + w - .2; a += .8) line(.035, K[1], a, y + .06, a, y + h - .06); }
  }
  function vacuum(x, y, dir, t) {
    c.save(); c.translate(x, y); c.strokeStyle = INK; c.lineWidth = .06; c.fillStyle = '#3f4657'; rr(-.65, .02, 1.3, .38, .16); c.fill(); c.stroke(); c.fillStyle = '#dfe6f0'; rr(-.55, -.1, 1.1, .26, .13); c.fill(); c.stroke();
    c.fillStyle = Math.sin(t * 8) > 0 ? '#ff3b3b' : '#8d1f1f'; circ(dir * .3, .02, .09); c.fill(); c.stroke(); for (const s of [-1, 1]) { const a = t * 14 * s; line(.04, '#f5b83d', s * .62, .38, s * .62 + Math.cos(a) * .25, .38); } c.restore();
  }
  function thing(o, d, t) {
    const [x, y, a] = d; c.lineCap = c.lineJoin = 'round';
    if (o.k === 'mv') { if (o.boat) { c.save(); c.translate(x, y); c.strokeStyle = INK; c.lineWidth = .06; c.fillStyle = '#fbf4e4'; c.beginPath(); c.moveTo(-o.w / 2, 0); c.lineTo(o.w / 2, 0); c.quadraticCurveTo(o.w / 2 - .2, .85, o.w / 2 - .8, .9); c.lineTo(-o.w / 2 + .8, .9); c.quadraticCurveTo(-o.w / 2 + .2, .85, -o.w / 2, 0); c.fill(); c.stroke(); c.fillStyle = '#d6453d'; rr(-o.w / 2 - .06, -.02, o.w + .12, .24, .1); c.fill(); c.stroke(); c.restore(); } else { if (o.dy && Math.abs(o.dy) >= Math.abs(o.dx || 0) || true) for (const s of [-1, 1]) line(.045, '#0004', x + s * (o.w / 2 - .25), y, x + s * .1, y - 1.5, x, y - 30); plank(x - o.w / 2, y, o.w, .5, 'log'); } return; }
    if (o.k === 'robo') { const v = Math.sin(t / o.t * TAU + (o.ph || 0)); vacuum(x, y, v >= 0 ? 1 : -1, t); return; }
    c.save();
    if (o.k === 'swing') { c.translate(x, y); c.fillStyle = INK; circ(0, 0, .14); c.fill(); c.rotate(a); line(.09, '#e8d6b0', 0, 0, 0, o.len - .3); c.strokeStyle = INK; c.lineWidth = .24; circ(0, o.len, .3); c.stroke(); c.strokeStyle = '#ffd23f'; c.lineWidth = .15; c.stroke(); c.restore(); return; }
    c.translate(x, y);
    if (o.k === 'saw') { c.fillStyle = '#7b8292'; c.strokeStyle = INK; c.lineWidth = .06; c.beginPath(); c.moveTo(0, 0); c.lineTo(.5, 1.3); c.lineTo(-.5, 1.3); c.closePath(); c.fill(); c.stroke(); c.rotate(a); plank(-o.len / 2, -.15, o.len, .3, 'log'); c.fillStyle = '#ffd23f'; circ(0, 0, .12); c.fill(); }
    else if (o.k === 'crate') { c.rotate(a); const r = o.r / 2; c.strokeStyle = INK; c.lineWidth = .07; c.fillStyle = '#d29a55'; rr(-r, -r, r * 2, r * 2, .08); c.fill(); c.stroke(); line(.12, '#a56f33', -r + .15, -r + .15, r - .15, r - .15); line(.12, '#a56f33', r - .15, -r + .15, -r + .15, r - .15); c.strokeStyle = '#a56f33'; c.lineWidth = .12; c.strokeRect(-r + .13, -r + .13, r * 2 - .26, r * 2 - .26); }
    else if (o.k === 'bb') { c.rotate(a); const r = o.r; c.fillStyle = '#f08a24'; circ(0, 0, r); c.fill(); c.strokeStyle = INK; c.lineWidth = .05; c.stroke(); line(.045, INK, -r, 0, r, 0); line(.045, INK, 0, -r, 0, r); c.beginPath(); c.arc(-r * 1.25, 0, r, -.9, .9); c.stroke(); c.beginPath(); c.arc(r * 1.25, 0, r, Math.PI - .9, Math.PI + .9); c.stroke(); c.fillStyle = '#fff5'; ell(-r * .35, -r * .45, r * .25, r * .14, -.6); }
    else { c.rotate(a); const r = o.r; c.fillStyle = '#d64d8b'; circ(0, 0, r); c.fill(); c.strokeStyle = INK; c.lineWidth = .06; c.stroke(); c.save(); circ(0, 0, r - .03); c.clip(); c.strokeStyle = '#a92f67'; c.lineWidth = .06; for (let i = -3; i < 4; i++) { ell(i * .28, 0, r * .8, r * 1.15, .5); c.stroke(); } c.strokeStyle = '#f58fbb'; for (let i = -2; i < 3; i++) { ell(0, i * .3, r * 1.15, r * .6, -.4); c.stroke(); } c.restore(); }
    c.restore();
  }

  /* ---------- torpaq, dam, qum ---------- */
  function ground(L, th, vx0, vx1) {
    for (const g of L.g || []) {
      const x0 = g[0], x1 = g[g.length - 2]; if (x1 < vx0 - 1 || x0 > vx1 + 1) continue; const bot = 26, R = rng(Math.round(x0 * 7 + 99));
      c.beginPath(); c.moveTo(x0, bot); for (let i = 0; i < g.length; i += 2) c.lineTo(g[i], g[i + 1]); c.lineTo(x1, bot); c.closePath(); c.fillStyle = th.soil; c.fill(); c.strokeStyle = INK; c.lineWidth = .08; c.lineJoin = 'round'; c.stroke();
      const top = x => { for (let i = 0; i + 3 < g.length; i += 2) if (x >= g[i] && x <= g[i + 2]) return g[i + 1] + (g[i + 3] - g[i + 1]) * (x - g[i]) / (g[i + 2] - g[i] || 1); return g[1]; };
      c.save(); c.beginPath(); c.moveTo(x0, bot); for (let i = 0; i < g.length; i += 2) c.lineTo(g[i], g[i + 1]); c.lineTo(x1, bot); c.clip();
      if (L.w === 1) {
        for (let x = x0 + .7, i = 0; x < x1 - 1.1; x += 1.9, i++) for (let y = Math.ceil(Math.max(...g.filter((_, k) => k % 2))) + 1.3, j = 0; y < 14; y += 2.3, j++) { const lit = R() < .55; if (x < vx0 - 2 || x > vx1 + 1) continue; c.fillStyle = lit ? '#ffd98a' : '#5a2f3f'; c.strokeStyle = th.soil2; c.lineWidth = .1; c.beginPath(); c.moveTo(x, y + 1.3); c.lineTo(x, y + .4); c.arc(x + .45, y + .4, .45, Math.PI, 0); c.lineTo(x + .9, y + 1.3); c.closePath(); c.fill(); c.stroke(); line(.05, th.soil2, x + .45, y, x + .45, y + 1.3); }
      } else for (let i = 0, n = (x1 - x0) * 5; i < n; i++) { const x = x0 + R() * (x1 - x0), y = top(x) + .7 + R() * 8, r = .05 + R() * .13; if (x < vx0 || x > vx1) continue; c.fillStyle = th.soil2; ell(x, y, r * 1.3, r, R() * 3); c.fill(); }
      c.restore();
      const path = o => { c.beginPath(); c.moveTo(g[0], g[1] + o); for (let i = 2; i < g.length; i += 2) c.lineTo(g[i], g[i + 1] + o); }; c.lineCap = 'round';
      c.lineWidth = .44; c.strokeStyle = INK; path(.15); c.stroke(); c.lineWidth = .32; c.strokeStyle = th.top2; path(.15); c.stroke(); c.lineWidth = .17; c.strokeStyle = th.top; path(.08); c.stroke();
      for (let x = x0 + .3; x < x1 - .2; x += .45 + R() * .8) {
        const y = top(x), q = R(); if (x < vx0 || x > vx1) continue;
        if (L.w === 0) { line(.05, th.top2, x - .08, y + .02, x - .13, y - .17); line(.05, th.top2, x, y, x, y - .24); line(.05, th.top2, x + .08, y + .02, x + .14, y - .15); if (q < .2) { c.fillStyle = ['#ffd23f', '#ff7b9c', '#fff'][Math.floor(q * 15)]; for (let a = 0; a < 5; a++) { circ(x + Math.cos(a * 1.257) * .07, y - .3 + Math.sin(a * 1.257) * .07, .05); c.fill(); } c.fillStyle = '#e98a1e'; circ(x, y - .3, .045); c.fill(); } }
        else if (L.w === 1) line(.04, th.top2, x, y, x, y + .22);
        else if (q < .12) { c.fillStyle = '#ff9d7d'; c.beginPath(); c.arc(x, y + .02, .12, Math.PI, 0); c.fill(); }
      }
    }
  }

  /* ---------- fon ---------- */
  function hills(W, H, base, amp, len, off, col) { c.fillStyle = col; c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W + 16; x += 16) c.lineTo(x, base - amp * (Math.sin((x + off) / len) * .6 + Math.sin((x + off) / len * 2.3 + 1) * .4)); c.lineTo(W, H); c.fill(); }
  function repeat(W, off, step, f) { const s = Math.floor(off / step); for (let i = s - 1; i * step - off < W + step; i++) f(i * step - off, i); }
  function sky(W, H, th, w, cx, t) {
    const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, th.sky[0]); g.addColorStop(.62, th.sky[1]); g.addColorStop(1, th.sky[2]); c.fillStyle = g; c.fillRect(0, 0, W, H); const u = Math.min(W, H) / 100, hz = H * .74;
    c.fillStyle = w === 1 ? '#ffe2a8' : '#fff6d0'; circ(W * .78, H * (w === 1 ? .5 : .2), u * 9); c.fill();
    repeat(W, cx * u * .5 + t * u * .6, u * 62, (x, i) => { const y = H * (.12 + (Math.abs(i * 37) % 5) * .05); c.fillStyle = w === 1 ? '#ffffff2e' : '#ffffffd9'; c.beginPath(); for (const [a, b, r] of [[0, 0, 6], [9, -3, 9], [19, 0, 6]]) { c.moveTo(x + (a + r) * u, y + b * u); c.arc(x + a * u, y + b * u, r * u, 0, TAU); } c.roundRect(x - 6 * u, y - u, 31 * u, 7 * u, 3.5 * u); c.fill(); });
    if (w === 0) { hills(W, H, hz - u * 6, u * 9, u * 40, cx * u * .9, th.far); hills(W, H, hz + u * 4, u * 7, u * 27, cx * u * 1.8, th.mid); repeat(W, cx * u * 2.8, u * 34, (x, i) => { const s = u * (1 + (Math.abs(i * 13) % 4) * .15), y = hz + u * 10; c.fillStyle = '#7a5434'; c.fillRect(x - s, y - 9 * s, 2 * s, 14 * s); c.fillStyle = th.near; for (const [a, b, r] of [[0, -15, 8], [-6, -10, 6], [6, -10, 6]]) { circ(x + a * s, y + b * s, r * s); c.fill(); } }); hills(W, H, hz + u * 13, u * 3, u * 22, cx * u * 2.8, th.near); }
    else if (w === 1) {
      repeat(W, cx * u * .7, u * 190, x => { c.fillStyle = th.far; for (const [a, h, k] of [[0, 52, 1], [15, 62, -1], [31, 48, 1]]) { c.beginPath(); c.moveTo(x + a * u, H); c.bezierCurveTo(x + (a - 4) * u, hz - h * .5 * u, x + (a + 1) * u, hz - h * .8 * u, x + (a + 6 * (k > 0 ? 1 : .8)) * u, hz - h * u); c.bezierCurveTo(x + (a + 13) * u, hz - h * .6 * u, x + (a + 14) * u, hz - h * .3 * u, x + (a + 12) * u, H); c.fill(); } });
      repeat(W, cx * u * 1.5, u * 110, x => { c.fillStyle = th.mid; c.fillRect(x, hz - u * 30, u * 15, H); c.fillRect(x + u * 13, hz - u * 27, u * 7, H); rr(x - u, hz - u * 32, u * 17, u * 4, u); c.fill(); c.fillStyle = th.sky[2]; for (let j = 0; j < 4; j++) c.fillRect(x + u * 6.5, hz - u * (23 - j * 6), u * 1.6, u * 2.6); });
      repeat(W, cx * u * 2.5, u * 17, (x, i) => { const h = u * (8 + (Math.abs(i * 29) % 7) * 2.4); c.fillStyle = th.near; c.fillRect(x, hz + u * 6 - h, u * 17.3, H); if (i % 3 === 0) { c.beginPath(); c.arc(x + u * 8, hz + u * 6 - h, u * 5, Math.PI, 0); c.fill(); } c.fillStyle = '#ffc97a'; if (i % 2) c.fillRect(x + u * 4, hz + u * 10 - h, u * 2, u * 3); else c.fillRect(x + u * 10, hz + u * 13 - h, u * 2, u * 3); });
    } else {
      c.fillStyle = th.far; c.fillRect(0, hz - u * 8, W, H); repeat(W, cx * u * .9, u * 120, x => { c.strokeStyle = th.mid; c.lineCap = 'round'; c.lineWidth = u * 1.1; const y = hz + u * 2; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 7 * u, y - 34 * u); c.lineTo(x + 14 * u, y); c.moveTo(x + 2 * u, y - 10 * u); c.lineTo(x + 11 * u, y - 14 * u); c.moveTo(x + 12 * u, y - 10 * u); c.lineTo(x + 3.5 * u, y - 16 * u); c.moveTo(x + 4.5 * u, y - 22 * u); c.lineTo(x + 9 * u, y - 25 * u); c.moveTo(x - 5 * u, y); c.lineTo(x + 20 * u, y); c.stroke(); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(x + 66 * u, y + 2 * u); c.lineTo(x + 66 * u, y - 15 * u); c.lineTo(x + 76 * u, y); c.fill(); c.fillStyle = th.near; c.beginPath(); c.moveTo(x + 58 * u, y + 2 * u); c.lineTo(x + 78 * u, y + 2 * u); c.lineTo(x + 74 * u, y + 6 * u); c.lineTo(x + 61 * u, y + 6 * u); c.fill(); });
      for (let j = 0; j < 3; j++) hills(W, H, hz + u * (6 + j * 8), u * 1.2, u * (7 + j * 3), cx * u * (1.6 + j) + t * u * (4 + j * 3), [th.mid, '#3f9cb0', th.near][j]);
    }
  }

  /* ---------- zərrəciklər ---------- */
  const parts = []; let shake = 0;
  function burst(x, y, n, col, v, up, r) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, s = v * (.3 + Math.random()); parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - (up || 0), r: (r || .12) * (.6 + Math.random() * .8), l: 1, d: 1.2 + Math.random() * 1.2, c: Array.isArray(col) ? col[i % col.length] : col }); } if (parts.length > 320) parts.splice(0, parts.length - 320); }
  const CONF = ['#ffd23f', '#e5383b', '#129a8f', '#fff', '#f08a2c'];
  function event(f, w) {
    const th = TH[w];
    if (f.k === 'jump') burst(f.x, f.y + .8, 7, th.dust, 2, .5, .13); else if (f.k === 'eat') burst(f.x, f.y, 18, ['#ffd23f', '#c8402f', '#fff'], 5, 2); else if (f.k === 'die' || f.k === 'pull') { burst(f.x, f.y, 22, [PET[f.a].c, PET[f.a].s, '#fff'], 6, 3, .15); shake = .3; } else if (f.k === 'splash') { burst(f.x, f.y - 1.4, 30, ['#bff0fa', '#fff', '#6cc8dc'], 5, 8, .15); shake = .15; } else if (f.k === 'kick') { burst(f.x, f.y, 14, ['#fff', '#ffd23f'], 6, 1, .13); shake = .2; } else if (f.k === 'tramp') burst(f.x, f.y, 8, '#fff', 3, 3, .1); else if (f.k === 'goal' || f.k === 'home') { burst(f.x, f.y, 40, CONF, 8, 5, .13); shake = f.k === 'goal' ? .25 : 0; } else if (f.k === 'cp') burst(f.x, f.y - .8, 18, ['#7fd3f5', '#fff'], 4, 4); else if (f.k === 'pop') burst(f.x, f.y, 12, '#fff', 3.5, 0, .16); else if (f.k === 'win') burst(f.x, f.y, 60, CONF, 11, 7, .15);
  }

  /* ---------- bütöv kadr ---------- */
  function hoopAt(h, s, front) {
    const x = s * h.rim, X = s * h.board, y = h.y; c.lineCap = 'round';
    if (!front) { c.fillStyle = '#fff'; c.strokeStyle = INK; c.lineWidth = .07; rr(X - .17, y - 1.75, .34, 1.95, .06); c.fill(); c.stroke(); c.fillStyle = s < 0 ? '#e5383b' : '#129a8f'; c.fillRect(X - .08, y - 1.2, .16, .8); c.strokeStyle = '#ffffffd0'; c.lineWidth = .05; for (let i = 0; i <= 4; i++) { const a = x + (X - x) * (i / 4) * .92, b = x + (X - x) * (.18 + .56 * i / 4); line(.05, '#ffffffd0', a, y, b, y + 1.15); } for (const q of [.35, .75]) line(.05, '#ffffffd0', x + (X - x) * .14 * q, y + q * 1.1, X - (X - x) * (.08 + .24 * q), y + q * 1.1); }
    else { line(.2, INK, x, y, X - s * .15, y); line(.12, s < 0 ? '#ff5b5e' : '#22c1b4', x, y, X - s * .15, y); }
  }
  /* o = { ctx, W, H, L, v, cam:{x,y,k}, D:[{k,r,len,w,…}], kinds:[0,1], names:[…]|null, t, dt } */
  function frame(o) {
    c = o.ctx; T = o.t; const { W, H, L, v, cam } = o, th = TH[L.w], k = cam.k; c.setTransform(o.dpr, 0, 0, o.dpr, 0, 0); c.globalAlpha = 1; c.lineCap = c.lineJoin = 'round';
    sky(W, H, th, L.w, cam.x * .35, T); shake = Math.max(0, shake - o.dt); const sx = o.still ? 0 : shake * Math.sin(T * 90) * 10, sy = o.still ? 0 : shake * Math.cos(T * 77) * 8;
    c.save(); c.translate(W / 2 + sx, H / 2 + sy); c.scale(k, k); c.translate(-cam.x, -cam.y); const vx0 = cam.x - W / 2 / k, vx1 = cam.x + W / 2 / k, seen = (x, w) => x + w > vx0 - 1 && x < vx1 + 1;
    if (o.arena === 'hoop') for (const s of [-1, 1]) { c.fillStyle = '#7a5434'; c.strokeStyle = INK; c.lineWidth = .08; c.beginPath(); c.moveTo(s * 9.6, .2); c.lineTo(s * 9.6, -9); c.quadraticCurveTo(s * 9.4, -11, s * 8.6, -13); c.lineTo(s * 40, -13); c.lineTo(s * 40, .2); c.fill(); c.stroke(); c.fillStyle = th.near; for (const [a, b, r] of [[9.4, -12.4, 1.6], [11.4, -11.2, 1.7], [7.8, -13.6, 1.7], [13.4, -11.6, 2], [16, -12, 2.4], [20, -12, 3]]) { circ(s * a, b, r); c.fill(); } }
    if (o.arena === 'feast') for (const s of [-1, 1]) { c.save(); c.translate(s > 0 ? 10 : -40, -30); c.fillStyle = '#8a4539'; c.strokeStyle = INK; c.lineWidth = .08; c.fillRect(0, 0, 30, 40); c.strokeRect(0, 0, 30, 40); c.restore(); }
    for (const f of L.fan || []) if (seen(f[0], f[2])) { const [x, y, w, h] = f, b = Math.min(y, L.water || y) - .1; c.strokeStyle = '#fff'; for (let i = 0; i < 9; i++) { const q = (T * .7 + i * .37) % 1, xx = x + w * ((i * .618) % 1), yy = b - q * h; c.globalAlpha = Math.sin(q * Math.PI) * .75; c.lineWidth = .07; c.beginPath(); c.moveTo(xx, yy); c.bezierCurveTo(xx + .25, yy - .4, xx - .25, yy - .8, xx, yy - 1.3); c.stroke(); } c.globalAlpha = 1; c.fillStyle = '#5a6476'; c.strokeStyle = INK; c.lineWidth = .06; rr(x, b - .1, w, .45, .15); c.fill(); c.stroke(); const cx = x + w / 2, l = Math.cos(T * 18) * w * .4; line(.14, '#ffd23f', cx - l, b - .2, cx + l, b - .2); }
    if (L.exit && seen(L.exit[0] - 2, 4)) home(L.exit[0], L.exit[1], L.w, T);
    for (const b of L.b || []) if (seen(b[0], b[2])) plank(...b);
    if (o.arena === 'hoop') { hoopAt(L.hoop, -1); hoopAt(L.hoop, 1); }
    ground(L, th, vx0, vx1);
    (L.cp || []).forEach((q, i) => { if (seen(q[0] - 1, 2)) hydrant(q[0], q[1], i <= v.cp, T); });
    for (const s of L.sp || []) if (seen(s[0], s[2])) thorns(...s);
    (L.tramp || []).forEach((q, i) => { if (!seen(q[0], q[2])) return; const sq = Math.max(0, 1 - (T - (o.tr && o.tr[i] || -9)) * 4) * .22; c.strokeStyle = INK; c.lineWidth = .06; for (const a of [q[0] + .2, q[0] + q[2] - .2]) line(.12, INK, a, q[1], a, q[1] - .3); c.fillStyle = '#ff5c8a'; rr(q[0], q[1] - .42 + sq, q[2], .26, .13); c.fill(); c.strokeStyle = INK; c.lineWidth = .06; c.stroke(); c.fillStyle = '#fff'; for (let a = q[0] + .3; a < q[0] + q[2] - .3; a += .5) c.fillRect(a, q[1] - .36 + sq, .2, .14); });
    o.D.forEach((d, i) => { if (v.D[i] && seen(v.D[i][0] - 5, 10)) thing(d, v.D[i], v.t); });
    if (o.arena === 'hoop') { hoopAt(L.hoop, -1, 1); hoopAt(L.hoop, 1, 1); }
    for (const s of v.S) if (s[2] && seen(s[0], 1)) sausage(s[0], s[1], T);
    v.P.forEach((p, i) => { if (p[6] === 0) { pet(o.kinds[i], p, T); if (o.names) { c.save(); c.translate(p[0], p[1] - 1.55); c.scale(1 / k, 1 / k); c.font = '800 13px Nunito,sans-serif'; c.textAlign = 'center'; c.lineWidth = 4; c.strokeStyle = INK; c.strokeText(o.names[i], 0, 0); c.fillStyle = '#fff'; c.fillText(o.names[i], 0, 0); c.restore(); } } });
    if (L.water != null) { const y = L.water; for (const [d, col, s] of [[0, '#2f9fbcc8', 1], [.45, '#1f7f9fd0', -1]]) { c.fillStyle = col; c.beginPath(); c.moveTo(vx0 - 1, 60); for (let x = Math.floor(vx0) - 1; x < vx1 + 1.5; x += .5) c.lineTo(x, y + d + Math.sin(x * 1.3 + T * 2 * s) * .13); c.lineTo(vx1 + 1, 60); c.fill(); } }
    for (let i = parts.length; i--;) { const p = parts[i]; p.l -= p.d * o.dt; if (p.l <= 0) { parts.splice(i, 1); continue; } p.vy += 14 * o.dt; p.x += p.vx * o.dt; p.y += p.vy * o.dt; c.globalAlpha = Math.min(1, p.l * 2); c.fillStyle = p.c; circ(p.x, p.y, p.r); c.fill(); } c.globalAlpha = 1;
    /* ekrandan kənarda qalan oyunçuya ox */
    c.restore(); v.P.forEach((p, i) => { if (p[6]) return; const x = (p[0] - cam.x) * k + W / 2, y = (p[1] - cam.y) * k + H / 2; if (x > -10 && x < W + 10 && y > -20 && y < H + 20) return; const X = clamp(x, 28, W - 28), Y = clamp(y, 76, H - 28); c.save(); c.translate(X, Y); c.fillStyle = PET[o.kinds[i]].col; circ(0, 0, 17); c.fill(); c.rotate(Math.atan2(y - Y, x - X)); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(10, 0); c.lineTo(-5, -8); c.lineTo(-5, 8); c.fill(); c.restore(); });
  }
  /* Menyu üçün portret */
  function portrait(cv, k) { const d = Math.min(2, root.devicePixelRatio || 1), w = cv.clientWidth || 96, h = cv.clientHeight || 96; cv.width = w * d; cv.height = h * d; c = cv.getContext('2d'); c.setTransform(d * h / 1.86, 0, 0, d * h / 1.86, w * d / 2 + 3 * d, h * d * .585); pet(k, [0, 0, 0, 0, 0, k ? -1 : 1, 0, 0, null, null], 1); }
  root.ART = { frame, event, portrait, TH, clear() { parts.length = 0; shake = 0; } };
})(window);
