/* KƏLLƏ TOPU — personajların başı və forması. Hamısı kodla çəkilir, üz sağa baxır, vahid = başın radiusu. */
(function () {
  'use strict';
  const TAU = Math.PI * 2, INK = '#16131c';
  const KIT = [{ a: '#e23b3b', b: '#8f1622', t: '#fff4e2' }, { a: '#2f7fe8', b: '#123f8f', t: '#eaf4ff' }];
  const LOOK = {
    rufet: { skin: ['#f0bd94', '#d2935f', '#8f5632'], hair: '#1d1512', eye: '#4a2d17', brow: 1 },
    nermin: { skin: ['#f8d2b3', '#e2a67c', '#a0623f'], hair: '#5a2f1a', eye: '#3f6b3a', fem: 1 },
    qedir: { skin: ['#eab58b', '#c88554', '#83492a'], hair: '#2a211d', eye: '#3a2415', brow: 1.5 },
    aysel: { skin: ['#e5ad80', '#c2814f', '#7c4526'], hair: '#2b1510', eye: '#3a2012', fem: 1 },
    tural: { skin: ['#f6cba6', '#dba070', '#985c38'], hair: '#b5642a', eye: '#35678f', brow: 1.1 },
    leyla: { skin: ['#fbdac0', '#e6b18b', '#a86c4c'], hair: '#15131b', eye: '#2e2018', fem: 1 },
    baba: { skin: ['#f0c19c', '#cf946a', '#8b5638'], hair: '#eceae4', eye: '#53656f', brow: 1.7 },
    robot: { skin: ['#eef3f7', '#a9b6c3', '#566373'], hair: '#39434f', eye: '#5df2ff' }
  };
  const ell = (g, x, y, a, b, r) => { g.beginPath(); g.ellipse(x, y, a, b, r || 0, 0, TAU); };
  const poly = (g, d) => new Path2D(d);

  function hairBack(g, id, L) {
    g.fillStyle = L.hair;
    if (id === 'nermin') { ell(g, -1.02, -0.18, 0.5, 0.3, -0.5); g.fill(); g.fill(poly(g, 'M-1.1-.35C-1.75-.3-1.75.55-1.35.85-1.5.4-1.1.3-.85.05z')); g.fillStyle = '#f2b63c'; ell(g, -0.86, -0.36, 0.13, 0.18, 0.5); g.fill(); }
    if (id === 'aysel') { const n = 15; for (let i = 0; i < n; i++) { const a = 1.9 + i / (n - 1) * 3.5; ell(g, Math.cos(a) * 1.02 - 0.06, Math.sin(a) * 1.02 - 0.05, 0.36, 0.36); g.fill(); } }
    if (id === 'leyla') g.fill(poly(g, 'M.2-1.1C-.7-1.35-1.3-.7-1.24.1-1.22.6-1.18.86-1.02 1.0-.7 1.12-.3 1.0-.3.7L.2-.4z'));
  }
  function hairFront(g, id, L) {
    const grd = (c1, c2) => { const q = g.createLinearGradient(-0.4, -1.2, 0.1, 0.1); q.addColorStop(0, c1); q.addColorStop(1, c2); return q; };
    if (id === 'rufet') { g.fillStyle = grd('#4a3a31', L.hair); g.fill(poly(g, 'M.9-.42C.86-1.1.2-1.28-.3-1.12-.95-1.0-1.12-.4-1.0.12L-.8.16C-.76-.1-.74-.3-.62-.44-.3-.3.1-.66.42-.62.62-.6.8-.56.9-.42z')); g.fillStyle = 'rgba(40,26,20,.2)'; g.fill(poly(g, 'M-.76.1C-.7.8-.1 1.02.3.99.7.95.88.6.9.36.7.5.62.46.44.46.2.46.1.62-.1.5-.4.4-.6.3-.76.1z')); }
    if (id === 'nermin') { g.fillStyle = grd('#96573a', L.hair); g.fill(poly(g, 'M.86-.5C.7-1.15-.1-1.28-.6-1.0-1.05-.7-1.1-.2-.98.14L-.8.1C-.7-.3-.4-.62.1-.66.4-.68.7-.66.86-.5z')); g.strokeStyle = '#f2b63c'; g.lineWidth = 0.15; g.beginPath(); g.moveTo(-0.93, -0.28); g.quadraticCurveTo(-0.1, -0.88, 0.88, -0.56); g.stroke(); }
    if (id === 'aysel') { g.fillStyle = grd('#5c3020', L.hair); [[-0.78, -0.4, .3], [-0.55, -0.72, .33], [-0.2, -0.9, .33], [0.18, -0.92, .32], [0.52, -0.78, .27], [-0.88, -0.05, .24]].forEach(c => { ell(g, c[0], c[1], c[2], c[2]); g.fill(); }); g.strokeStyle = 'rgba(255,190,140,.22)'; g.lineWidth = 0.04; [[-0.5, -0.8], [-0.15, -0.98], [0.2, -1], [0.52, -0.84], [-0.8, -0.48]].forEach(c => { g.beginPath(); g.arc(c[0], c[1], 0.17, 3.5, 5.6); g.stroke(); }); }
    if (id === 'tural') { g.fillStyle = 'rgba(120,66,30,.4)'; g.fill(poly(g, 'M.7-.74C.2-1.1-1.0-1.05-.98.12L-.8.14C-.72-.4-.3-.7.7-.74z')); g.fillStyle = grd('#eb9a4e', '#a5541f'); g.fill(poly(g, 'M.76-.72C.9-1.0 .8-1.3.62-1.42.6-1.3.5-1.24.42-1.2.42-1.4.3-1.54.12-1.6.14-1.46.04-1.36-.06-1.32-.14-1.48-.3-1.54-.5-1.5-.42-1.4-.46-1.28-.54-1.2-.7-1.26-.86-1.22-.98-1.08-.8-1.06-.8-.9-.86-.76-.5-.96.1-.98.76-.72z')); }
    if (id === 'leyla') { g.fillStyle = grd('#474052', L.hair); g.fill(poly(g, 'M.92-.24C1.0-1.0.3-1.3-.3-1.16-1.0-1.0-1.24-.4-1.12.5-1.0.6-.8.5-.74.3-.7 0-.66-.16-.56-.3-.1-.16.5-.16.92-.24z')); g.strokeStyle = 'rgba(255,255,255,.16)'; g.lineWidth = 0.07; g.beginPath(); g.arc(-0.1, -0.1, 0.92, 3.9, 5.3); g.stroke(); }
    if (id === 'qedir') { g.fillStyle = L.hair; g.fill(poly(g, 'M-.98-.3C-1.06 0-1.0.2-.9.3L-.74.2-.7-.36z')); const q = g.createLinearGradient(0, -1.35, 0, -0.35); q.addColorStop(0, '#8b7b68'); q.addColorStop(1, '#463b31'); g.fillStyle = q; g.fill(poly(g, 'M-1.12-.4C-1.3-.9-.7-1.36.1-1.32.8-1.3 1.2-.96 1.16-.62 1.0-.5.9-.5.84-.5.2-.66-.6-.6-1.12-.4z')); g.fillStyle = '#332a22'; g.fill(poly(g, 'M.34-.62C.8-.76 1.3-.66 1.5-.42 1.2-.4.8-.42.4-.46z')); g.strokeStyle = 'rgba(255,240,215,.16)'; g.lineWidth = 0.03; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(-0.8 + i * 0.3, -1.12 + Math.abs(i - 3) * 0.05); g.lineTo(-0.86 + i * 0.33, -0.6); g.stroke(); } }
    if (id === 'baba') { const q = g.createLinearGradient(-1, -1.5, 0.8, -0.5); q.addColorStop(0, '#5d4a40'); q.addColorStop(0.5, '#3a2c26'); q.addColorStop(1, '#201815'); g.fillStyle = q; g.fill(poly(g, 'M-1.0-.42C-1.1-1.0-1.0-1.5-.86-1.62-.3-1.78.5-1.76.8-1.56.96-1.3 1.0-.9.94-.52.3-.68-.4-.64-1.0-.42z')); g.fillStyle = 'rgba(255,235,215,.13)'; for (let i = 0; i < 46; i++) { const x = -0.88 + (i * 0.37 % 1.7), y = -1.55 + (i * 0.223 % 0.88); ell(g, x, y, 0.06, 0.045, i); g.fill(); } }
  }
  function features(g, id, L, ex) {
    const hurt = ex === 'hurt', yell = ex === 'yell', joy = ex === 'joy';
    /* qulaq */
    g.fillStyle = L.skin[1]; ell(g, -0.5, 0.12, 0.17, 0.25, -0.15); g.fill(); g.strokeStyle = L.skin[2]; g.lineWidth = 0.045; g.beginPath(); g.arc(-0.49, 0.12, 0.11, 1.9, 5.2); g.stroke();
    /* yanaq */
    g.fillStyle = L.fem ? 'rgba(236,92,92,.22)' : 'rgba(200,80,50,.13)'; ell(g, 0.12, 0.36, 0.24, 0.15); g.fill();
    /* gözlər */
    [[0.24, 0.2], [0.7, 0.155]].forEach(([x, w], i) => {
      const y = 0.0;
      if (hurt || joy) { g.strokeStyle = INK; g.lineWidth = 0.07; g.lineCap = 'round'; g.beginPath(); if (joy) g.arc(x, y + 0.08, w * 0.8, Math.PI + 0.3, TAU - 0.3); else { g.moveTo(x - w * 0.8, y - 0.09); g.lineTo(x + w * 0.4, y + 0.02); g.lineTo(x - w * 0.8, y + 0.12); } g.stroke(); }
      else {
        g.fillStyle = 'rgba(70,30,15,.2)'; ell(g, x, y - 0.01, w * 1.22, 0.25); g.fill(); g.fillStyle = '#fbf8f3'; ell(g, x, y, w, 0.2); g.fill();
        g.save(); ell(g, x, y, w, 0.2); g.clip(); g.fillStyle = L.eye; ell(g, x + w * 0.34, y + 0.02, 0.112, 0.125); g.fill(); g.fillStyle = '#0c0808'; ell(g, x + w * 0.37, y + 0.02, 0.06, 0.068); g.fill(); g.fillStyle = 'rgba(30,14,10,.32)'; g.fillRect(x - w, y - 0.22, w * 2, 0.1); g.restore();
        g.fillStyle = '#fff'; ell(g, x + w * 0.24, y - 0.045, 0.036, 0.036); g.fill(); g.strokeStyle = INK; g.lineWidth = L.fem ? 0.065 : 0.045; g.lineCap = 'round'; g.beginPath(); g.ellipse(x, y, w, 0.2, 0, Math.PI + 0.15, TAU - 0.1); g.stroke();
        if (L.fem) { g.beginPath(); g.moveTo(x - w * (i ? -0.9 : 0.92), y - 0.07); g.lineTo(x - w * (i ? -1.3 : 1.35), y - 0.17); g.stroke(); }
      }
      if (id !== 'leyla') { g.strokeStyle = id === 'baba' ? '#dcd9d2' : L.hair; g.lineWidth = 0.075 * (L.brow || 0.75); g.lineCap = 'round'; const t = yell ? 0.1 : hurt ? -0.1 : 0.03; g.beginPath(); g.moveTo(x - w * 1.05, -0.29 - (i ? -t : t)); g.quadraticCurveTo(x, -0.38, x + w * 1.05, -0.28 + (i ? -t : t)); g.stroke(); }
    });
    /* burun */
    const nq = g.createLinearGradient(0.4, 0, 0.75, 0.3); nq.addColorStop(0, L.skin[0]); nq.addColorStop(1, L.skin[1]); g.fillStyle = nq; const big = id === 'qedir' || id === 'baba' ? 1.25 : L.fem ? 0.82 : 1; ell(g, 0.54, 0.24, 0.13 * big, 0.115 * big); g.fill(); g.strokeStyle = L.skin[2]; g.globalAlpha = 0.55; g.lineWidth = 0.035; g.beginPath(); g.arc(0.54, 0.24, 0.12 * big, 0.5, 2.6); g.stroke(); g.globalAlpha = 1;
    /* ağız */
    if (yell || joy) { g.fillStyle = '#4b1016'; g.beginPath(); g.moveTo(0.2, 0.5); g.quadraticCurveTo(0.5, 0.44, 0.78, 0.49); g.quadraticCurveTo(0.72, 0.84, 0.48, 0.84); g.quadraticCurveTo(0.24, 0.8, 0.2, 0.5); g.fill(); g.fillStyle = '#fff'; g.fill(poly(g, 'M.25.51Q.5.46.74.5L.71.59Q.5.55.28.6z')); g.fillStyle = '#d65360'; ell(g, 0.49, 0.77, 0.14, 0.07); g.fill(); }
    else if (hurt) { g.strokeStyle = '#5b1c1c'; g.lineWidth = 0.06; g.beginPath(); g.moveTo(0.28, 0.64); g.quadraticCurveTo(0.38, 0.52, 0.48, 0.62); g.quadraticCurveTo(0.58, 0.7, 0.7, 0.58); g.stroke(); }
    else { g.strokeStyle = L.fem ? '#b8404a' : '#7d3a2c'; g.lineWidth = L.fem ? 0.085 : 0.055; g.lineCap = 'round'; g.beginPath(); g.moveTo(0.3, 0.57); g.quadraticCurveTo(0.52, 0.68, 0.74, 0.53); g.stroke(); }
    if (id === 'qedir') { g.fillStyle = '#231a16'; g.fill(poly(g, 'M.54.36C.3.3.12.42-.02.6.2.58.36.6.54.5.7.6.86.56 1.0.52.92.38.74.3.54.36z')); }
    if (id === 'baba') { g.fillStyle = '#f1efe9'; g.fill(poly(g, 'M-.62.2C-.6.8-.3 1.3.2 1.36.7 1.34.98.9.96.42.86.5.8.46.76.4.6.32.42.32.3.42.0.56-.3.5-.62.2z')); if (yell || joy) { g.fillStyle = '#4b1016'; ell(g, 0.52, 0.64, 0.2, 0.15); g.fill(); } else { g.strokeStyle = '#a56a56'; g.lineWidth = 0.06; g.beginPath(); g.moveTo(0.36, 0.6); g.quadraticCurveTo(0.54, 0.66, 0.7, 0.57); g.stroke(); } g.strokeStyle = 'rgba(130,125,118,.4)'; g.lineWidth = 0.03; [-0.3, -0.05, 0.2, 0.45, 0.7].forEach(x => { g.beginPath(); g.moveTo(x, 0.85); g.quadraticCurveTo(x + 0.04, 1.0, x + 0.02 + (0.2 - x) * 0.2, 1.16); g.stroke(); }); g.fillStyle = nq; ell(g, 0.54, 0.24, 0.16, 0.14); g.fill(); }
    if (id === 'leyla' && !hurt) { g.strokeStyle = '#c92f55'; g.lineWidth = 0.06; g.fillStyle = 'rgba(190,225,255,.2)'; [[0.22, 0.27], [0.73, 0.21]].forEach(([x, w]) => { ell(g, x, 0.0, w, 0.27); g.fill(); g.stroke(); }); g.beginPath(); g.moveTo(-0.05, -0.02); g.lineTo(-0.5, 0); g.stroke(); }
  }
  function robot(g, ex) {
    let q = g.createLinearGradient(-0.7, -1, 0.6, 1); q.addColorStop(0, '#f6fafc'); q.addColorStop(0.5, '#a9b7c5'); q.addColorStop(1, '#4f5d6d');
    g.strokeStyle = '#6b7886'; g.lineWidth = 0.08; g.beginPath(); g.moveTo(-0.2, -0.9); g.lineTo(-0.34, -1.4); g.stroke(); g.fillStyle = ex === 'hurt' ? '#ff4d3d' : '#ffb52e'; ell(g, -0.35, -1.45, 0.12, 0.12); g.fill();
    g.fillStyle = q; g.beginPath(); g.moveTo(-0.6, -0.92); g.quadraticCurveTo(0.2, -1.12, 0.74, -0.74); g.quadraticCurveTo(1.1, -0.2, 0.98, 0.4); g.quadraticCurveTo(0.8, 0.98, 0.2, 1); g.quadraticCurveTo(-0.7, 1.04, -0.94, 0.4); g.quadraticCurveTo(-1.14, -0.5, -0.6, -0.92); g.fill();
    g.fillStyle = '#7d8b9a'; ell(g, -0.58, 0.1, 0.25, 0.3); g.fill(); g.fillStyle = '#505d6b'; ell(g, -0.56, 0.1, 0.14, 0.18); g.fill();
    g.fillStyle = '#0d1722'; g.beginPath(); g.moveTo(-0.14, -0.36); g.quadraticCurveTo(0.5, -0.44, 0.96, -0.3); g.quadraticCurveTo(1.05, 0, 0.98, 0.24); g.quadraticCurveTo(0.4, 0.34, -0.14, 0.22); g.closePath(); g.fill();
    const c = ex === 'hurt' ? '#ff5a4a' : ex === 'joy' ? '#8dff8a' : '#5df2ff'; g.shadowColor = c; g.shadowBlur = 12; g.strokeStyle = g.fillStyle = c; g.lineWidth = 0.09; g.lineCap = 'round';
    [0.26, 0.7].forEach(x => { if (ex === 'joy') { g.beginPath(); g.arc(x, 0.05, 0.13, Math.PI, TAU); g.stroke(); } else if (ex === 'hurt') { g.beginPath(); g.moveTo(x - 0.1, -0.13); g.lineTo(x + 0.1, 0.09); g.moveTo(x + 0.1, -0.13); g.lineTo(x - 0.1, 0.09); g.stroke(); } else { ell(g, x, -0.03, 0.12, ex === 'yell' ? 0.07 : 0.15); g.fill(); } }); g.shadowBlur = 0;
    g.fillStyle = '#33404d'; g.beginPath(); g.moveTo(0.1, 0.5); g.lineTo(0.82, 0.46); g.lineTo(0.76, ex === 'yell' || ex === 'joy' ? 0.82 : 0.66); g.lineTo(0.14, ex === 'yell' || ex === 'joy' ? 0.86 : 0.7); g.closePath(); g.fill(); g.strokeStyle = '#9fb0bf'; g.lineWidth = 0.035; [0.26, 0.42, 0.58].forEach(x => { g.beginPath(); g.moveTo(x, 0.5); g.lineTo(x, 0.68); g.stroke(); });
    g.fillStyle = 'rgba(255,255,255,.5)'; ell(g, -0.3, -0.66, 0.34, 0.12, -0.35); g.fill(); g.fillStyle = '#6b7886'; [[-0.74, -0.42], [-0.7, 0.6], [0.0, 0.84]].forEach(p => { ell(g, p[0], p[1], 0.05, 0.05); g.fill(); });
  }
  function draw(g, id, r, ex) {
    const L = LOOK[id]; g.save(); g.scale(r, r); g.lineJoin = 'round';
    if (id === 'robot') { robot(g, ex); g.restore(); return; }
    hairBack(g, id, L);
    const q = g.createRadialGradient(0.22, -0.4, 0.1, 0.02, 0, 1.12); q.addColorStop(0, L.skin[0]); q.addColorStop(0.62, L.skin[1]); q.addColorStop(1, L.skin[2]);
    g.fillStyle = q; g.beginPath(); g.moveTo(0.1, -1); g.bezierCurveTo(0.75, -1, 0.98, -0.5, 0.96, 0); g.bezierCurveTo(0.96, 0.6, 0.72, 1, 0.24, 1); g.bezierCurveTo(-0.4, 1, -0.98, 0.7, -0.98, 0); g.bezierCurveTo(-0.98, -0.62, -0.5, -1, 0.1, -1); g.fill();
    features(g, id, L, ex); hairFront(g, id, L);
    g.restore();
  }
  /* Hazır şəkillər: hər personaj və ifadə bir dəfə çəkilir */
  const cache = new Map();
  function sprite(id, ex, px) {
    px = Math.ceil(px / 16) * 16; const k = id + ex + px; let c = cache.get(k); if (c) return c;
    if (cache.size > 60) cache.clear(); c = document.createElement('canvas'); c.width = c.height = Math.ceil(px * 4); const g = c.getContext('2d'); g.translate(c.width / 2, c.height / 2 + px * 0.2); draw(g, id, px, ex); cache.set(k, c); return c;
  }
  /* Bədən: kiçik gövdə, qollar, ayaqlar. o = {run, kick 0..1, air, kit, cel} — vahid piksel, ayaq altı (0,0), sağa baxır */
  function body(g, o) {
    const K = o.kit, s = o.s, run = Math.sin(o.ph), rb = Math.cos(o.ph), mv = o.mv; g.save(); g.scale(s, s); g.lineCap = g.lineJoin = 'round';
    const leg = (hx, a, dark) => {
      const l = 27, kx = hx + Math.sin(a) * l * 0.55, ky = -30 + Math.cos(a) * l * 0.55, fx = hx + Math.sin(a) * l, fy = -30 + Math.cos(a) * l;
      g.strokeStyle = dark ? '#a8683f' : '#d79a6c'; if (o.robot) g.strokeStyle = dark ? '#6d7a88' : '#aab7c4'; g.lineWidth = 11; g.beginPath(); g.moveTo(hx, -30); g.lineTo(kx, ky); g.stroke(); g.strokeStyle = dark ? K.b : K.a; g.lineWidth = 12; g.beginPath(); g.moveTo(kx, ky); g.lineTo(fx, fy - 2); g.stroke();
      g.save(); g.translate(fx, fy); g.rotate(-a * 0.75); const q = g.createLinearGradient(0, -10, 0, 6); q.addColorStop(0, dark ? '#3a3a44' : '#f7e65a'); q.addColorStop(1, dark ? '#1b1b22' : '#c98f12'); g.fillStyle = q; g.beginPath(); g.moveTo(-9, -8); g.quadraticCurveTo(2, -12, 9, -5); g.quadraticCurveTo(24, -4, 24, 3); g.lineTo(-9, 3); g.closePath(); g.fill(); g.fillStyle = '#14141a'; g.fillRect(-9, 2, 32, 2.6); g.restore();
    };
    const k = o.kick, ka = k < 0 ? 0 : k < 0.2 ? -1.1 * (k / 0.2) : k < 0.5 ? -1.1 + 2.9 * ((k - 0.2) / 0.3) : 1.8 * (1 - (k - 0.5) / 0.5);
    const a1 = o.air ? 0.55 : run * 0.75 * mv, a2 = o.air ? -0.5 : -run * 0.75 * mv;
    const arm = (sx, a, dark) => { g.strokeStyle = dark ? K.b : K.a; g.lineWidth = 11; g.beginPath(); g.moveTo(sx, -55); const ex = sx + Math.sin(a) * 12, ey = -55 + Math.cos(a) * 12; g.lineTo(ex, ey); g.stroke(); g.strokeStyle = o.robot ? '#aab7c4' : dark ? '#a8683f' : '#d79a6c'; g.lineWidth = 9; g.beginPath(); g.moveTo(ex, ey); g.lineTo(ex + Math.sin(a + 0.6) * 11, ey + Math.cos(a + 0.6) * 11); g.stroke(); };
    const cel = o.cel ? 2.6 + Math.sin(o.ph * 2) * 0.2 : 0; arm(8, o.cel ? cel : o.air ? 2 : 0.2 + run * 0.9 * mv, true); leg(-3, a2, true);
    const q = g.createLinearGradient(-20, -62, 22, -26); q.addColorStop(0, K.a); q.addColorStop(1, K.b); g.fillStyle = q; g.beginPath(); g.moveTo(-17, -62); g.lineTo(17, -62); g.quadraticCurveTo(23, -44, 18, -28 - rb * mv); g.lineTo(-18, -28 + rb * mv); g.quadraticCurveTo(-23, -46, -17, -62); g.fill(); g.fillStyle = K.t; g.globalAlpha = 0.9; g.fillRect(-19.5, -50, 40, 5); g.globalAlpha = 1;
    g.fillStyle = '#f5f1ea'; g.beginPath(); g.moveTo(-19, -34); g.lineTo(19, -34); g.lineTo(18, -22); g.lineTo(2, -22); g.lineTo(0, -27); g.lineTo(-3, -22); g.lineTo(-18, -22); g.closePath(); g.fill(); leg(5, k >= 0 ? ka : a1, false); arm(-9, o.cel ? -cel : o.air ? -1.6 : k >= 0 ? -1.2 : -0.15 - run * 0.9 * mv, false); g.restore();
  }
  window.Faces = { KIT, sprite, draw, body };
})();
