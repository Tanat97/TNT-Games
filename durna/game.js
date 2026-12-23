// Oyun mühərriki: hərəkət, işıq, dialoq, dəftər, ittiham.
{
const $ = id => document.getElementById(id), KEY = 'durna-yuvasi-1';
const fresh = () => ({ ch: 0, clues: [], ded: [], talked: [], seen: [], asked: [], row: 1, x: RW * 2 + 210, hints: 0, tries: 0, g: Date.now(), done: 0, won: S?.won || 0 });
let S; S = fresh(); let mode = 'title', busy = true, T = 0, dir = 1, moving = false, target = null, fade = 0, near = null, shadow = null, nextShadow = 20;
const cam = { x: RW * 2.5, y: 200, vh: 1650 }, keys = {};
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = s => String(s).replace(/[&<>"']/g, m => `&#${m.charCodeAt(0)};`);
const roomIx = id => ROOMS.findIndex(r => r[0] === id), has = id => S.clues.includes(id);
const saved = () => { try { const s = JSON.parse(localStorage.getItem(KEY)); return s && s.ch > 0 && !s.done ? { ...fresh(), ...s } : null; } catch { return null; } };
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
// Platforma (app.js, SAVES) bu qeydi hesabda saxlayır: g oyunun başlama vaxtı, done bitib, won ilk həll reytinqə yazılıb
const finish = level => { S.done = 1; if (!S.won) { S.won = 1; try { window.TNT?.report('durna', { result: 'win', mode: 'bot', level }); } catch {} } save(); };

/* ---------- Səs ---------- */
let ac, out, muted = false, pianoAt = 0, tickAt = 0;
function audio() {
  if (ac) return; const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
  ac = new A(); out = ac.createGain(); out.gain.value = muted ? 0 : .8; out.connect(ac.destination);
  const buf = ac.createBuffer(1, ac.sampleRate * 4, ac.sampleRate), d = buf.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) d[i] = l = l * .97 + (Math.random() * 2 - 1) * .06;
  const n = ac.createBufferSource(); n.buffer = buf; n.loop = true; const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 420; f.Q.value = 1.6; const g = ac.createGain(); g.gain.value = .5;
  const lfo = ac.createOscillator(), lg = ac.createGain(); lfo.frequency.value = .09; lg.gain.value = 230; lfo.connect(lg).connect(f.frequency); lfo.start(); n.connect(f).connect(g).connect(out); n.start();
  for (const h of [55, 55.4, 82.4]) { const o = ac.createOscillator(), og = ac.createGain(); o.type = 'triangle'; o.frequency.value = h; og.gain.value = .022; o.connect(og).connect(out); o.start(); }
}
function note(f, v = .1, len = 1.6, type = 'sine', when = 0) { if (!ac) return; const t = ac.currentTime + when, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len + .05); }
const sfx = { clue: () => [440, 523, 659].forEach((f, i) => note(f, .09, 1.4, 'sine', i * .11)), doom: () => { [55, 58.3, 82].forEach(f => note(f, .22, 4, 'sawtooth')); note(880, .04, 3); }, click: () => note(620, .03, .07, 'triangle'), step: () => note(70 + Math.random() * 20, .07, .09, 'triangle'), creak: () => { for (let i = 0; i < 6; i++) note(150 + i * 13, .025, .16, 'sawtooth', i * .09); }, bad: () => { note(185, .08, .5, 'triangle'); note(174, .08, .7, 'triangle', .12); } };

/* ---------- Dünya ---------- */
const cv = $('view'), c = cv.getContext('2d'), lc = document.createElement('canvas'), L = lc.getContext('2d');
let W = 1, H = 1, dpr = 1;
const fit = () => { dpr = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; lc.width = Math.ceil(W / 3); lc.height = Math.ceil(H / 3); };
addEventListener('resize', fit); fit();
const RH2 = RH + GAP, WORLD = RW * 5;
const art = ROOMS.map(([id]) => { const k = document.createElement('canvas'); k.width = RW * 2; k.height = RH * 2; const x = k.getContext('2d'); x.scale(2, 2); wallpaper(x, id); ROOM[id](x); return k; });
const flakes = Array.from({ length: 170 }, () => [Math.random(), Math.random(), .4 + Math.random(), Math.random() * 6]);
const people = () => { const t = TALK[mode === 'title' ? 1 : S.ch]; if (!t) return []; return Object.entries(t).map(([id, d]) => { const i = roomIx(d.at[0]); return { id, d, row: i / 5 | 0, x: i % 5 * RW + d.at[1] }; }); };
const spots = () => SPOTS.filter(s => S.ch >= s.from && S.ch <= (s.to || 9)).map(s => { const i = roomIx(s.room); return { ...s, row: i / 5 | 0, wx: i % 5 * RW + s.x }; });
const objects = () => {
  const o = spots().map(s => ({ kind: 'spot', row: s.row, x: s.wx, n: s.n, s, done: S.seen.includes(s.id), minor: !s.clue }));
  for (const p of people()) o.push({ kind: 'npc', row: p.row, x: p.x, n: PEOPLE[p.id].n, id: p.id, done: S.talked.includes(p.id) });
  o.push({ kind: 'clock', row: 1, x: RW * 2 + 115, n: 'Böyük saat', done: !ready() });
  for (const r of [0, 1, 2]) o.push({ kind: 'stairs', row: r, x: RW * 2 + 270, n: 'Pilləkən', done: true, minor: true });
  return o;
};
const need = () => NEED[S.ch] || { clues: [], talk: 0 };
const ready = () => S.ch > 0 && need().clues.every(has) && S.talked.length >= need().talk;

function outside(vw, vh, x0, y0) {
  const gy = RH2 + RH; box(c, x0, y0, vw, vh, grad(c, 0, -900, 0, gy, '#0c1230', '#24386a', '#6d88b5'));
  const mx = cam.x * .5; oval(c, mx + 1750, -560, 92, 92, 'rgba(220,232,255,.12)'); oval(c, mx + 1750, -560, 62, 62, '#eef3ff'); oval(c, mx + 1732, -574, 12, 9, '#d3dcf2'); oval(c, mx + 1770, -545, 17, 12, '#d3dcf2');
  const ridge = (k, base, amp, col, lit, step) => { const o = cam.x * k, r = rnd(base * -7 + 5000); for (let x = -2400; x < 5200; x += step) { const h = amp * (.6 + r() * .6), X = x + o; poly(c, [[X - step, base + 500], [X, base - h], [X + step * 1.1, base + 500]], col); poly(c, [[X, base - h], [X + step * .2, base - h * .55], [X + step * .06, base - h * .4], [X + step * .3, base], [X + step * 1.1, base + 500]], lit); } };
  ridge(.55, 120, 480, '#5b76a8', '#425a8c', 520); ridge(.3, 330, 420, '#3f5788', '#2c406d', 380);
  shape(c, `M-1400 ${gy}V${gy - 70}C-900 ${gy - 130} -400 ${gy - 40} 0 ${gy - 26}V${gy}ZM${WORLD} ${gy}V${gy - 34}C${WORLD + 500} ${gy - 30} ${WORLD + 900} ${gy - 150} ${WORLD + 1500} ${gy - 80}V${gy}Z`, '#b9cbe4');
  for (const [x, h] of [[-130, 330], [-300, 250], [-470, 370], [WORLD + 150, 350], [WORLD + 330, 260], [WORLD + 520, 390]]) { box(c, x - 7, gy - 70, 14, 60, '#1c1c2e'); for (let i = 0; i < 4; i++) { const w = 82 - i * 17, y = gy - 40 - i * h / 5; poly(c, [[x - w, y], [x, y - h / 2.8], [x + w, y]], '#1d2c46'); poly(c, [[x - w * .85, y - 6], [x, y - h / 2.8], [x + w * .25, y - h / 6]], '#a9bedd'); } }
  box(c, -3000, gy, 9000, 1500, '#1a1419'); shape(c, `M-1400 ${gy + 14}V${gy - 8}H-20V${gy + 12}ZM${WORLD + 20} ${gy + 12}V${gy - 8}H${WORLD + 1500}V${gy + 14}Z`, '#dbe6f4');
  // dam
  box(c, 380, -330, 80, 240, '#3a2229'); box(c, 366, -346, 108, 20, '#56343c'); shape(c, 'M362 -346C380 -370 460 -370 478 -346Z', '#eef4fb'); box(c, 2080, -300, 80, 220, '#3a2229'); box(c, 2066, -316, 108, 20, '#56343c'); shape(c, 'M2062 -316C2080 -340 2160 -340 2178 -316Z', '#eef4fb');
  if (!calm) for (let i = 0; i < 6; i++) { const k = (T * .12 + i / 6) % 1; oval(c, 420 + k * 130, -360 - k * 230, 14 + k * 46, 10 + k * 34, `rgba(190,205,230,${.24 * (1 - k)})`); }
  poly(c, [[-90, -20], [240, -250], [WORLD - 240, -250], [WORLD + 90, -20]], '#2f1c26'); poly(c, [[-90, -34], [240, -264], [WORLD - 240, -264], [WORLD + 90, -34], [WORLD - 60, -60], [WORLD - 300, -214], [2000, -200], [1500, -222], [900, -198], [300, -212], [40, -56]], '#e6eef8');
  poly(c, [[1080, -40], [1080, -230], [1300, -390], [1520, -230], [1520, -40]], '#43252f'); poly(c, [[1050, -214], [1300, -404], [1550, -214], [1550, -238], [1300, -436], [1050, -238]], '#eef4fb'); rbox(c, 1236, -236, 128, 150, 64, '#1b1016'); rbox(c, 1244, -228, 112, 134, 56, '#ffcf86'); craneFig(c, 1296, -112, 2.1, '#43252f'); box(c, 1230, -84, 140, 10, '#eef4fb');
  box(c, -100, -26, WORLD + 200, 26, '#4b2b33'); box(c, -100, -26, WORLD + 200, 6, '#eef4fb');
}
function draw(dt) {
  const as = W / H, vh = mode === 'title' ? (as < 1 ? 2000 : Math.max(2000, 2760 / as)) : Math.max(420, 400 / as);
  let tx, ty; if (mode === 'title') { tx = RW * 2.5; ty = RH2 * 3 + 40 - vh / 2; } else { const vw = vh * as; tx = S.x; if (vw < WORLD + 200) tx = Math.max(vw / 2 - 60, Math.min(WORLD + 60 - vw / 2, tx)); ty = S.row * RH2 + RH / 2 + (vh > 600 ? vh * .1 : 6); }
  const k = calm ? 1 : Math.min(1, dt * 3.2); cam.x += (tx - cam.x) * k; cam.y += (ty - cam.y) * k; cam.vh += (vh - cam.vh) * k;
  const z = H / cam.vh, vw = W / z, x0 = cam.x - vw / 2, y0 = cam.y - cam.vh / 2; cam.z = z; cam.x0 = x0; cam.y0 = y0;
  c.setTransform(dpr * z, 0, 0, dpr * z, -x0 * z * dpr, -y0 * z * dpr);
  outside(vw, cam.vh, x0, y0);
  const vis = []; ROOMS.forEach(([id], i) => { const x = i % 5 * RW, y = (i / 5 | 0) * RH2; if (x < x0 + vw && x + RW > x0 && y < y0 + cam.vh && y + RH > y0) vis.push([id, i, x, y]); });
  box(c, -20, 0, WORLD + 40, RH2 * 3, '#1d1015');
  const ppl = people();
  for (const [id, i, x, y] of vis) {
    c.drawImage(art[i], x, y, RW, RH);
    c.save(); c.translate(x, y); c.beginPath(); c.rect(0, 0, RW, RH); c.clip();
    for (const [wx, wy, w, h] of WINDOWS[id] || []) { c.fillStyle = 'rgba(255,255,255,.85)'; for (let f = 0; f < 26; f++) { const q = flakes[f + i], X = wx + ((q[0] * w * 3 + T * 13 * q[2]) % w), Y = wy + ((q[1] * h + T * 34 * q[2]) % h); c.fillRect(X, Y, 1.8, 1.8); } }
    dynamicProps(c, id, S, T); c.restore();
  }
  for (let r = 0; r < 3; r++) { const y = r * RH2; box(c, -20, y + RH, WORLD + 40, GAP, '#2a171c'); box(c, -20, y + RH, WORLD + 40, 4, '#7a4c3a'); box(c, -20, y + RH2 - 4, WORLD + 40, 4, '#140a0e'); for (let i = 0; i <= 5; i++) { const x = i * RW, e = i === 0 || i === 5; if (e) box(c, x - 14, y, 28, RH, '#33202a'); else { box(c, x - 9, y, 18, 84, '#33202a'); box(c, x - 13, y + 82, 26, 8, '#8a5a3c'); box(c, x - 13, y + 90, 5, 172, '#4a2a22'); box(c, x + 8, y + 90, 5, 172, '#6b4030'); } } }
  ppl.forEach((p, i) => { const face = mode === 'play' && p.row === S.row && Math.abs(S.x - p.x) < 170 ? Math.sign(S.x - p.x) || 1 : i % 2 ? 1 : -1; person(c, PEOPLE[p.id].look, p.x, p.row * RH2 + FEET, p.id === 'nigar' && p.d.at[1] >= 400 ? -1 : face, 0, T + i * 1.7); });
  if (shadow) { c.globalAlpha = Math.max(0, Math.min(1, shadow.life * 1.6)) * .85; person(c, { ...PEOPLE.mirze.look, glasses: 0 }, shadow.x, shadow.row * RH2 + FEET - 5, shadow.dir, 1, T * .5, { sil: '#07050b', noShadow: 1 }); c.globalAlpha = 1; }
  if (mode === 'play') { c.globalAlpha = 1 - fade; person(c, ME, S.x, S.row * RH2 + FEET + 2, dir, moving, T, { lamp: 1 }); c.globalAlpha = 1; }
  // işıq
  const q = lc.height / H; L.setTransform(1, 0, 0, 1, 0, 0); L.globalCompositeOperation = 'source-over'; box(L, 0, 0, lc.width, lc.height, '#a9b2d6');
  L.setTransform(q * z, 0, 0, q * z, -x0 * z * q, -y0 * z * q); box(L, -20, 0, WORLD + 40, RH2 * 3, '#3a3350'); box(L, -3000, RH2 + RH + 14, 2980, 2000, '#4a4458'); box(L, WORLD + 20, RH2 + RH + 14, 3000, 2000, '#4a4458');
  L.globalCompositeOperation = 'lighter';
  const glow = (x, y, r, col, a) => { const g = L.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(.45, `rgba(${col},${a * .5})`); g.addColorStop(1, `rgba(${col},0)`); L.fillStyle = g; L.fillRect(x - r, y - r, r * 2, r * 2); };
  const grim = mode === 'title' ? 1 : 1 - Math.max(0, S.ch - 1) * .07;
  for (const [id, i, x, y] of vis) { L.save(); L.beginPath(); L.rect(x - 9, y, RW + 18, RH); L.clip(); for (const [lx, ly, r, col] of LIGHTS[id]) { const fl = calm ? 1 : .94 + Math.sin(T * 7 + i * 3) * .03 + Math.sin(T * 17.3 + i) * .025; glow(x + lx, y + ly, r * 1.25, col, .95 * fl * grim); } for (const [wx, wy, w, h] of WINDOWS[id] || []) glow(x + wx + w / 2, y + wy + h / 2, h * 1.1, '110,145,210', .6); L.restore(); }
  if (mode === 'play') { L.save(); L.beginPath(); L.rect(-20, S.row * RH2, WORLD + 40, RH); L.clip(); glow(S.x + dir * 34, S.row * RH2 + 205, 190, '255,205,140', .8 * (1 - fade)); L.restore(); }
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'multiply'; c.imageSmoothingEnabled = true; c.drawImage(lc, 0, 0, cv.width, cv.height); c.globalCompositeOperation = 'source-over';
  // qar (yalnız bayırda)
  c.setTransform(dpr, 0, 0, dpr, 0, 0); c.fillStyle = '#fff'; const sx = x => (x - x0) * z, sy = y => (y - y0) * z;
  c.save(); c.beginPath(); c.rect(0, 0, W, Math.max(0, sy(-30))); c.rect(0, 0, Math.max(0, sx(-22)), sy(RH2 + RH)); c.rect(sx(WORLD + 22), 0, W, sy(RH2 + RH)); c.clip();
  for (const f of flakes) { const X = (f[0] * W + Math.sin(T * .6 + f[3]) * 22 + T * 26 * f[2]) % W, Y = (f[1] * H + T * 58 * f[2]) % H; c.globalAlpha = .35 + f[2] * .35; c.beginPath(); c.arc(X, Y, f[2] * 2, 0, TAU); c.fill(); } c.restore(); c.globalAlpha = 1;
  // işarələr
  if (mode === 'play' && !busy) for (const o of objects()) {
    if (o.row !== S.row) continue; const X = sx(o.x), y = o.kind === 'npc' ? 118 : o.kind === 'clock' ? 60 : 150, Y = sy(o.row * RH2 + y); if (X < -40 || X > W + 40) continue;
    const n = near && near.x === o.x && near.kind === o.kind, a = o.done ? .3 : .75 + Math.sin(T * 3 + o.x) * .25; if (o.done && !n) continue;
    const s = n ? 9 : 6; c.globalAlpha = n ? 1 : a * (o.minor ? .5 : 1); poly(c, [[X, Y - s * 1.5], [X + s, Y], [X, Y + s * 1.5], [X - s, Y]], n ? '#ffe3a3' : '#fff6e4'); c.globalAlpha = 1;
  }
  const v = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .45, W / 2, H / 2, Math.max(W, H) * .75); v.addColorStop(0, 'rgba(10,4,12,0)'); v.addColorStop(1, 'rgba(10,4,12,.55)'); if (mode === 'play') box(c, 0, 0, W, H, v);
}

/* ---------- Hərəkət ---------- */
let climbing = false, stepT = 0;
function climb(d) { const r = S.row + d; if (climbing || r < 0 || r > 2) return; climbing = true; sfx.creak(); const t0 = T; const go = () => { const k = (T - t0) / .3; if (k < 1) { fade = k; requestAnimationFrame(go); } else if (k < 2) { S.row = r; fade = 2 - k; requestAnimationFrame(go); } else { S.row = r; fade = 0; climbing = false; save(); } }; go(); }
function update(dt) {
  moving = false; if (mode !== 'play' || busy || climbing) { return; }
  let v = (keys.arrowright || keys.d ? 1 : 0) - (keys.arrowleft || keys.a ? 1 : 0); if (v) target = null;
  if (target) { const gx = target.row === S.row ? target.x : RW * 2 + 270; if (Math.abs(gx - S.x) < 7) { if (target.row !== S.row) climb(Math.sign(target.row - S.row)); else { const o = target.o; target = null; if (o) act(o); } } else v = Math.sign(gx - S.x); }
  if (v && !climbing) { moving = true; dir = v; S.x = Math.max(28, Math.min(WORLD - 28, S.x + v * (keys.shift || target ? 270 : 205) * dt)); stepT += dt; if (stepT > .35) { stepT = 0; sfx.step(); } }
  const list = objects().filter(o => o.row === S.row && Math.abs(o.x - S.x) < 46).sort((a, b) => Math.abs(a.x - S.x) - Math.abs(b.x - S.x)); setNear(list[0] || null);
  if (S.ch >= 4) { nextShadow -= dt; if (nextShadow < 0) { nextShadow = 28 + Math.random() * 22; const s = S.x > WORLD / 2 ? -1 : 1; shadow = { x: S.x + s * 250, row: S.row, dir: s, life: 2.2 }; sfx.creak(); } }
}
let nearKey = '';
function setNear(o) {
  near = o; const k = o ? o.kind + o.x + S.row : ''; if (k === nearKey) return; nearKey = k; const p = $('prompt'); p.hidden = !o; if (!o) return;
  const verb = { spot: 'Bax', npc: 'Danış', clock: 'Yaxınlaş' }[o.kind];
  p.innerHTML = o.kind === 'stairs' ? `${S.row > 0 ? '<button data-d="-1">Yuxarı qalx</button>' : ''}${S.row < 2 ? '<button data-d="1">Aşağı düş</button>' : ''}` : `<button data-act>${verb}: ${esc(o.n)}</button>`;
  p.querySelectorAll('button').forEach(b => b.onclick = () => b.dataset.d ? climb(+b.dataset.d) : act(near));
}
cv.addEventListener('pointerdown', e => {
  if (mode !== 'play' || busy || climbing) return; const x = e.clientX / cam.z + cam.x0, y = e.clientY / cam.z + cam.y0, row = Math.max(0, Math.min(2, Math.floor(y / RH2)));
  const o = objects().filter(o => o.row === row && Math.abs(o.x - x) < 42 && y - row * RH2 > 40).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0];
  target = o && o.kind !== 'stairs' ? { row, x: o.x + (o.kind === 'npc' ? (S.x < o.x ? -34 : 34) : 0), o } : { row, x: Math.max(28, Math.min(WORLD - 28, x)) };
});
addEventListener('keydown', e => {
  const k = e.key.toLowerCase(); keys[k] = 1;
  if (k === 'escape') { if (!$('panel').hidden) closePanel(); else if (!$('dlg').hidden && $('dlg').querySelector('[data-bye]')) $('dlg').querySelector('[data-bye]').click(); return; }
  if (busy) { const box = !$('panel').hidden ? null : !$('card').hidden ? $('card') : !$('dlg').hidden ? $('dlg') : null; if (box && !e.repeat) { const bs = [...box.querySelectorAll('button')]; if (/^[1-9]$/.test(k) && bs[k - 1]) bs[k - 1].click(); else if (k === 'e' && bs.length === 1) bs[0].click(); } return; }
  if (mode !== 'play') return;
  if (['arrowup', 'arrowdown', ' ', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault(); if (e.repeat) return;
  if ((k === 'e' || k === 'enter' || k === ' ') && near && document.activeElement?.tagName !== 'BUTTON') { e.preventDefault(); near.kind === 'stairs' ? climb(S.row > 0 ? -1 : 1) : act(near); }
  else if (near?.kind === 'stairs' && (k === 'w' || k === 'arrowup')) climb(-1); else if (near?.kind === 'stairs' && (k === 's' || k === 'arrowdown')) climb(1);
  else if (k === 'n') notebook(); else if (k === 'm') plan(); else if (k === 'h') hint();
});
addEventListener('keyup', e => { keys[e.key.toLowerCase()] = 0; }); addEventListener('blur', () => { for (const k in keys) keys[k] = 0; });

/* ---------- Dialoq ---------- */
const face = (el, id, dead) => { const x = el.getContext('2d'), k = el.width / 200; x.setTransform(k, 0, 0, k, 0, 0); portrait(x, id ? PEOPLE[id].look : ME, dead); };
function dlg(who, text, buttons) {
  busy = true; setNear(null); const d = $('dlg'); d.hidden = false; $('who').textContent = who ? PEOPLE[who].n : 'Siz'; $('role').textContent = who ? PEOPLE[who].r : 'Müfəttiş'; $('txt').textContent = text; face($('face'), who);
  const o = $('opts'); o.innerHTML = ''; buttons.forEach(([t, f, cls]) => { const b = document.createElement('button'); b.textContent = t; if (cls === 'bye') b.dataset.bye = 1; else if (cls) b.className = cls; b.onclick = () => { sfx.click(); f(); }; o.append(b); });
  d.scrollTop = 0; o.querySelector('button')?.focus({ preventScroll: true });
}
const close = () => { $('dlg').hidden = true; busy = false; target = null; document.activeElement?.blur(); hud(); };
const say = (lines, done) => { let i = 0; const go = () => i < lines.length ? dlg(lines[i][0], lines[i++][1], [['Davam et', go, 'go']]) : done(); go(); };
let toastT; const toast = (h, t) => { const e = $('toast'); e.innerHTML = `<b>${esc(h)}</b> ${esc(t)}`; e.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => e.hidden = true, 3600); };
function addClue(id) { if (has(id)) return; S.clues.push(id); sfx.clue(); toast('Yeni dəlil:', CLUES[id].n); save(); hud(); }
function act(o) {
  if (!o) return; target = null; dir = Math.sign(o.x - S.x) || dir;
  if (o.kind === 'npc') { if (Math.abs(S.x - o.x) < 58) S.x = o.x - dir * 58; if (!S.talked.includes(o.id)) S.talked.push(o.id); save(); return menu(o.id, TALK[S.ch][o.id].hi); }
  if (o.kind === 'clock') return clock();
  const s = o.s; if (s.need && !has(s.need)) return dlg(null, s.no, [['Bağla', close, 'bye']]);
  if (!S.seen.includes(s.id)) S.seen.push(s.id); if (s.clue) addClue(s.clue); save(); dlg(null, s.t, [['Bağla', close, 'bye']]);
}
function menu(id, text) {
  const d = TALK[S.ch][id], b = d.topics.map(([q, a, clue], i) => { const k = S.ch + id + i; return [q, () => { if (!S.asked.includes(k)) S.asked.push(k); if (clue) addClue(clue); save(); menu(id, a); }, S.asked.includes(k) ? 'old' : '']; });
  if (S.clues.length) b.push(['Dəlil göstər', () => pick(id), 'alt']); b.push(['Söhbəti bitir', close, 'bye']); dlg(id, text, b);
}
function pick(id) { panel('Hansı dəlili göstərirsiniz?', `<div class="cl">${S.clues.map(k => `<button data-k="${k}"><b>${CLUES[k].n}</b><span>${CLUES[k].t}</span></button>`).join('')}</div>`, () => {}); $('body').querySelectorAll('[data-k]').forEach(b => b.onclick = () => { $('panel').hidden = true; menu(id, REACT[id]?.[b.dataset.k] || SHRUG[id]); }); }

/* ---------- Panellər ---------- */
let onClose = null;
function panel(title, html, back) { busy = true; onClose = back || null; $('ptitle').textContent = title; $('body').innerHTML = html; $('panel').hidden = false; $('body').scrollTop = 0; $('pclose').focus({ preventScroll: true }); setNear(null); }
function closePanel() { $('panel').hidden = true; if (onClose) { onClose(); onClose = null; } if ($('dlg').hidden && $('card').hidden) { busy = false; document.activeElement?.blur(); } hud(); }
$('pclose').onclick = closePanel;
const DEAD = { elcin: 1, seadet: 2, kerim: 3, mirze: 4, rauf: 5 };
let tab = 'clues', link = [];
function notebook(t) {
  if (t) tab = t; const tabs = [['clues', `Dəlillər (${S.clues.length})`], ['link', `Nəticələr (${S.ded.length}/${DEDUCTIONS.length})`], ['people', 'Şəxslər'], ['poem', 'Nəğmə']];
  let h = `<nav>${tabs.map(([k, n]) => `<button data-t="${k}" ${k === tab ? 'aria-current="true"' : ''}>${n}</button>`).join('')}</nav>`;
  if (tab === 'clues') h += S.clues.length ? `<div class="cl">${[...S.clues].reverse().map(k => `<article><b>${CLUES[k].n}</b><span>${CLUES[k].t}</span></article>`).join('')}</div>` : '<p>Dəftər hələ boşdur. Yemək otağından başlayın.</p>';
  if (tab === 'link') h += `<p>Bir-birini izah edən iki dəlil seçin. Doğru cütlük yeni nəticə açır.</p>${S.ded.map(d => DEDUCTIONS.find(x => x.id === d)).map(d => `<article class="ded"><b>${d.n}</b><span>${d.t}</span></article>`).join('')}<div class="chips">${S.clues.map(k => `<button data-l="${k}" aria-pressed="${link.includes(k)}">${CLUES[k].n}</button>`).join('')}</div><p id="lmsg" role="status"></p>`;
  if (tab === 'people') h += `<div class="ppl">${Object.entries(PEOPLE).map(([id, p]) => { const dead = S.ch >= DEAD[id]; return `<article><canvas width="200" height="240" data-f="${id}" data-dead="${dead ? 1 : ''}"></canvas><div><b>${p.n}</b><i>${p.r}${dead ? ', ölüb' : ''}</i><span>${p.bio}</span></div></article>`; }).join('')}</div>`;
  if (tab === 'poem') h += has('poem') ? `<div class="poem">${POEM.map((v, i) => `<p class="${i < Math.min(S.ch, 5) ? 'gone' : ''}">${v[0]}<br>${v[1]}</p>`).join('')}</div>` : '<p>Yemək otağının divarında çərçivədə bir yazı var. Əvvəlcə onu oxuyun.</p>';
  panel('Müfəttişin dəftəri', h); $('body').querySelectorAll('[data-t]').forEach(b => b.onclick = () => { link = []; notebook(b.dataset.t); });
  $('body').querySelectorAll('[data-f]').forEach(k => face(k, k.dataset.f, k.dataset.dead));
  $('body').querySelectorAll('[data-l]').forEach(b => b.onclick = () => { const k = b.dataset.l; link = link.includes(k) ? link.filter(x => x !== k) : [...link, k]; if (link.length === 2) { const m = tryLink(...link); link = []; notebook('link'); $('lmsg').textContent = m; } else b.setAttribute('aria-pressed', link.includes(k)); });
}
function tryLink(a, b) { const d = DEDUCTIONS.find(d => d.pairs.some(p => p.includes(a) && p.includes(b))); if (!d) { sfx.bad(); return `«${CLUES[a].n}» və «${CLUES[b].n}» arasında əlaqə görmürəm.`; } if (S.ded.includes(d.id)) return 'Bu nəticəni artıq çıxarmışam.'; S.ded.push(d.id); save(); sfx.clue(); return `Yeni nəticə: ${d.n}.`; }
function plan() {
  const here = S.row * 5 + Math.min(4, S.x / RW | 0), pp = people(); panel('Evin planı', `<p>Otağa toxunun, müfəttiş ora keçsin.</p><div class="plan">${ROOMS.map(([, n], i) => `<button data-r="${i}" ${i === here ? 'aria-current="true"' : ''}><b>${n}</b><span>${[i === here ? 'Siz buradasınız' : '', ...pp.filter(p => p.row * 5 + (p.x / RW | 0) === i).map(p => PEOPLE[p.id].n)].filter(Boolean).join(', ')}</span></button>`).join('')}</div>`);
  $('body').querySelectorAll('[data-r]').forEach(b => b.onclick = () => { const i = +b.dataset.r; closePanel(); S.row = i / 5 | 0; S.x = i % 5 * RW + 260; target = null; sfx.creak(); save(); });
}
function hint() {
  if (busy) return; S.hints++; save(); const n = need(), m = n.clues.find(k => !has(k)); let t;
  if (m) { const s = SPOTS.find(s => s.clue === m); t = s ? `Hələ baxmadığım yer: ${ROOMS[roomIx(s.room)][1].toLocaleLowerCase('az')}. «${s.n}» diqqətimi çəkir.` : HINTS[m]; }
  else if (S.talked.length < n.talk) t = 'Dəlillər yerindədir, amma hələ kifayət qədər adamla danışmamışam. Plan kimin harada olduğunu göstərir.'; else t = 'Bu fəsildə görüləcək iş qalmayıb. Vestibüldəki böyük saata yaxınlaşmalıyam.';
  dlg(null, t, [['Aydındır', close, 'bye']]);
}
function hud() { if (mode !== 'play' || !CHAPTERS[S.ch]) return; const n = need(), g = n.clues.filter(has).length; $('chn').textContent = CHAPTERS[S.ch].n; $('obj').textContent = ready() ? 'Vestibüldəki böyük saata yaxınlaşın' : `Dəlil ${g}/${n.clues.length}, söhbət ${Math.min(S.talked.length, n.talk)}/${n.talk}`; }
function clock() {
  if (!ready()) { const n = need(), l = n.clues.filter(k => !has(k)).length, t = n.talk - S.talked.length; return dlg(null, `Saat ağır-ağır vurur. Hələ tez deyil.${l > 0 ? ` Tapılmamış dəlil: ${l}.` : ''}${t > 0 ? ` Danışmalı olduğum adam: ${t}.` : ''}`.replace('Hələ tez deyil', 'Hələ vaxt deyil'), [['Bağla', close, 'bye']]); }
  if (S.ch < 5) return dlg(null, 'Bu gecəlik hər şeyi gördüm. Saatın yanında gözləsəm, vaxt irəliləyəcək.', [['Vaxtı irəli apar', () => { $('dlg').hidden = true; chapter(S.ch + 1); }, 'go'], ['Hələ yox', close, 'bye']]);
  dlg(null, 'Bütün iplər əlimdədir. Hamını bura çağırsam, geri yol olmayacaq. Əvvəlcə dəftərdəki dəlilləri tutuşdurmaq pis olmaz.', [['Hamını topla', () => { $('dlg').hidden = true; accuse(); }, 'go'], ['Hələ yox', close, 'bye']]);
}

/* ---------- Fəsil kartı ---------- */
function card(title, sub, paras, btn, done, verse) {
  busy = true; setNear(null); let i = 0; const el = $('card'); el.hidden = false;
  const go = () => { el.innerHTML = `<div><h2>${esc(title)}</h2>${sub ? `<h3>${esc(sub)}</h3>` : ''}<p>${esc(paras[i])}</p>${verse && i === 0 ? `<blockquote>${verse.map(esc).join('<br>')}</blockquote>` : ''}<button class="go">${i < paras.length - 1 ? 'Davam et' : btn}</button></div>`; el.querySelector('button').onclick = () => { sfx.click(); if (++i < paras.length) go(); else { el.hidden = true; done(); } }; el.querySelector('button').focus({ preventScroll: true }); }; go();
}
function chapter(n) {
  S.ch = n; S.talked = []; S.row = 1; S.x = RW * (n === 1 ? 1 : 2) + (n === 1 ? 120 : 215); if (n === 4) S.x = RW * 3 + 60; mode = 'play'; document.body.dataset.mode = 'play'; shadow = null; nextShadow = 14; save(); sfx.doom(); const k = CHAPTERS[n]; cam.x = S.x; cam.y = RH2 + RH / 2; cam.vh = Math.max(420, 400 * H / W);
  card(k.n, k.sub, k.p, 'Araşdırmağa başla', () => { busy = false; hud(); if (n === 1) toast('İdarə:', 'ox düymələri və E, ya da sadəcə toxunun'); }, n > 1 ? POEM[n - 1] : null); hud();
}

/* ---------- Final ---------- */
let who = null, proof = [];
function accuse() { card('Son söz', '', FINALE_INTRO, 'Adı de', () => { who = null; proof = []; accuseUI(); }); }
function accuseUI() {
  panel('Qatil kimdir?', `<div class="sus">${Object.entries(PEOPLE).map(([id, p]) => `<button data-w="${id}" aria-pressed="${who === id}"><canvas width="200" height="240"></canvas><b>${p.n}</b><i>${S.ch >= DEAD[id] ? 'Ölüb' : 'Sağdır'}</i></button>`).join('')}</div><button class="wide" data-w="stranger" aria-pressed="${who === 'stranger'}">Evdə gizlənən yad adam</button><h3>Üç sübut seçin (${proof.length}/3)</h3><div class="chips">${S.clues.map(k => `<button data-p="${k}" aria-pressed="${proof.includes(k)}">${CLUES[k].n}</button>`).join('')}</div><button class="go" id="final" ${who && proof.length === 3 ? '' : 'disabled'}>İttiham et</button>`);
  const B = $('body'), y = accuseUI.y || 0; B.scrollTop = y; accuseUI.y = 0; const re = () => { accuseUI.y = B.scrollTop; accuseUI(); };
  B.querySelectorAll('[data-w]').forEach(b => { const k = b.querySelector('canvas'); if (k) face(k, b.dataset.w, S.ch >= DEAD[b.dataset.w]); b.onclick = () => { who = b.dataset.w; re(); }; });
  B.querySelectorAll('[data-p]').forEach(b => b.onclick = () => { const k = b.dataset.p; if (proof.includes(k)) proof = proof.filter(x => x !== k); else if (proof.length < 3) proof.push(k); re(); });
  $('final').onclick = judge;
}
function judge() {
  $('panel').hidden = true; onClose = null; S.tries++; save();
  if (who !== CULPRIT) { sfx.doom(); return ending(who === 'stranger' ? 'stranger' : 'lost'); }
  const weak = proof.filter(k => !PROOF.includes(k));
  if (weak.length) return say([['zaman', 'Ölü adamı ittiham edirsiniz? Müfəttiş, siz yorulmusunuz.'], [null, `Hamı susur. «${CLUES[weak[0]].n}» bunu sübut etmir. Mənə onun ölmədiyini və ya məktubları yazdığını göstərən dəlillər lazımdır.`]], close);
  sfx.doom(); say(REVEAL, () => dlg(null, 'Qar açıq qapıdan içəri dolur. Hamı sizə baxır.', [['Onu saxla və məhkəməyə apar', () => ending('law'), 'go'], ['Qapını açıq qoy', () => ending('snow'), 'go']]));
}
function ending(id) {
  $('dlg').hidden = true; const e = ENDINGS[id], ps = e.p.map(p => p.replace('{who}', PEOPLE[who]?.n || ''));
  if (e.good) { const lv = p => p >= 15 ? 2 : p >= 9 ? 1 : 0, pts = S.ded.length * 2 + (S.tries === 1 ? 4 : 0) - Math.min(6, S.hints), r = pts >= 15 ? 'Əfsanəvi müfəttiş' : pts >= 9 ? 'Usta müfəttiş' : pts >= 4 ? 'Diqqətli müfəttiş' : 'Bəxti gətirmiş müfəttiş'; finish(lv(pts)); card(e.n, '', [...ps, `Dərəcəniz: ${r}. Dəlil: ${S.clues.length}/${Object.keys(CLUES).length}. Nəticə: ${S.ded.length}/${DEDUCTIONS.length}. İpucu: ${S.hints}. İttiham cəhdi: ${S.tries}.`], 'Baş səhifə', () => { S = fresh(); title(); }); }
  else card(e.n, '', [...ps, 'Bir şeyi gözdən qaçırdınız. Nəğməni bir də oxuyun: dördüncü durna həqiqətən nə etmişdi?'], 'Son səhərə qayıt', () => { busy = false; S.row = 1; S.x = RW * 2 + 215; save(); hud(); });
}

/* ---------- Başlanğıc ---------- */
function title() { mode = 'title'; busy = true; document.body.dataset.mode = 'title'; $('cont').hidden = !saved(); $('start').textContent = saved() ? 'Yenidən başla' : 'Oyuna başla'; }
function resume(s) { S = s; mode = 'play'; busy = false; document.body.dataset.mode = 'play'; cam.x = S.x; cam.y = S.row * RH2 + 150; cam.vh = Math.max(420, 400 * H / W); hud(); }
$('start').onclick = () => { audio(); S = fresh(); $('start').blur(); chapter(1); };
$('cont').onclick = () => { audio(); $('cont').blur(); resume(saved()); };
$('bnote').onclick = () => busy || notebook(); $('bplan').onclick = () => busy || plan(); $('bhint').onclick = hint;
$('bsnd').onclick = () => { muted = !muted; audio(); if (out) out.gain.value = muted ? 0 : .8; $('bsnd').textContent = muted ? 'Səsi aç' : 'Səsi bağla'; $('bsnd').blur(); };
let last = 0;
function frame(ms) {
  const dt = Math.min(.05, (ms - last) / 1000 || 0); last = ms; T += dt; update(dt);
  if (shadow) { shadow.x += shadow.dir * 62 * dt; shadow.life -= dt; if (shadow.life < 0) shadow = null; }
  if (ac && mode === 'play' && !document.hidden) { const cx = RW * 2 + 115, sx = RW * 4 + 380; if (T > tickAt) { tickAt = T + 1; const v = S.row === 1 ? Math.max(0, 1 - Math.abs(S.x - cx) / 700) : 0; if (v) note(1500, .035 * v, .04, 'square'); } if (T > pianoAt) { pianoAt = T + .7 + Math.random() * 1.6; const v = Math.max(.12, 1 - (Math.abs(S.x - sx) + Math.abs(S.row - 1) * 500) / 1300); if (Math.random() < .75) note([220, 261.6, 293.7, 329.6, 415.3, 440, 523.3][Math.random() * 7 | 0], .07 * v, 2.6, 'triangle'); } }
  draw(dt); requestAnimationFrame(frame);
}
try { S.won = JSON.parse(localStorage.getItem(KEY))?.won || 0; } catch {}
title(); draw(9);
requestAnimationFrame(frame);
}
