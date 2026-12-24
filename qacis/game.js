/* Türmədən Qaçış — oyunun gedişi: hərəkət, baxış, toxunma, nəzarətçilər, səs, son */
'use strict';
const KEYNAME = 'qacis-1', cv = $('#cv'), show = (s, v) => { const e = $(s); if (e.hidden === !!v) e.hidden = !v; };
let mode = 'title', uiNow = null, uvOn = false, T = 0, cur = null, alert_ = 0, steps_ = 0, endT = 0, hero = null, stepN = -1, stepLv = 0;
const P = { x: 1.9, z: -2.6, yaw: Math.PI, pitch: 0, bob: 0, v: 0 }, keys = {};

/* ---------- yaddaş ---------- */
function load() { try { const o = JSON.parse(localStorage.getItem(KEYNAME)); if (o && o.seed) { Object.assign(S, o); return true; } } catch (e) {} return false; }
function save() { S.n = Object.keys(S.f).length; if (mode !== 'title') S.pos = [+P.x.toFixed(2), +P.z.toFixed(2), +P.yaw.toFixed(2)]; try { localStorage.setItem(KEYNAME, JSON.stringify(S)); } catch (e) {} }
function freshState() { const w = S.won; Object.assign(S, { v: 1, seed: 1 + Math.floor(Math.random() * 2e9), at: Date.now(), f: {}, inv: [], notes: ['nomre'], pos: null, t: 0, hints: 0, caught: 0, n: 0, won: w }); }

/* ---------- səs ---------- */
let AC = null, master = null, mute = localStorage.getItem('qacis-mute') === '1', nbuf = null;
function audio() {
  if (AC) { if (AC.state === 'suspended') AC.resume(); return; } const K = window.AudioContext || window.webkitAudioContext; if (!K) return;
  try { AC = new K(); } catch (e) { return; } master = AC.createGain(); master.gain.value = mute ? 0 : .5; master.connect(AC.destination);
  nbuf = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate); const d = nbuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const n = AC.createBufferSource(); n.buffer = nbuf; n.loop = true; const f1 = AC.createBiquadFilter(); f1.type = 'lowpass'; f1.frequency.value = 140; const g = AC.createGain(); g.gain.value = .16; n.connect(f1); f1.connect(g); g.connect(master); n.start(); [50, 100.4].forEach((q, i) => { const o = AC.createOscillator(), h = AC.createGain(); o.frequency.value = q; h.gain.value = .02 / (i + 1); o.connect(h); h.connect(master); o.start(); });
}
function tone(fr, d, o = {}) { if (!AC) return; const t = AC.currentTime + (o.at || 0), a = AC.createOscillator(), g = AC.createGain(); a.type = o.w || 'sine'; a.frequency.setValueAtTime(fr, t); if (o.to) a.frequency.exponentialRampToValueAtTime(o.to, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(o.v || .15, t + .006); g.gain.setValueAtTime(o.v || .15, t + d * .6); g.gain.exponentialRampToValueAtTime(.0005, t + d); a.connect(g); g.connect(master); a.start(t); a.stop(t + d + .02); }
function noise(d, fq, o = {}) { if (!AC) return; const t = AC.currentTime + (o.at || 0), n = AC.createBufferSource(), b = AC.createBiquadFilter(), g = AC.createGain(); n.buffer = nbuf; b.type = o.t || 'bandpass'; b.frequency.setValueAtTime(fq, t); if (o.to) b.frequency.exponentialRampToValueAtTime(o.to, t + d); b.Q.value = o.q || 1; g.gain.setValueAtTime(o.v || .3, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); n.connect(b); b.connect(g); g.connect(master); n.start(t, Math.random()); n.stop(t + d); }
const SFX = {
  tick: () => noise(.03, 3200, { v: .25 }), click: () => { noise(.05, 1800, { v: .4 }); tone(240, .05, { w: 'square', v: .04 }); }, beep: () => tone(920, .07, { w: 'square', v: .04 }), ok: () => { tone(620, .12, { v: .12 }); tone(930, .22, { v: .12, at: .1 }); }, bad: () => tone(130, .25, { w: 'sawtooth', v: .1, to: 85 }),
  item: () => { [523, 784, 1047].forEach((q, i) => tone(q, .22, { v: .09, at: i * .08, w: 'triangle' })); }, paper: () => noise(.18, 4200, { v: .16, to: 1800 }), cloth: () => noise(.3, 900, { v: .3, to: 400 }), scrape: () => noise(.13, 2600, { v: .32, q: 3, to: 1500 }), valve: () => { noise(.16, 700, { v: .4, q: 6, to: 1100 }); }, steam: () => noise(1.5, 5000, { v: .3, t: 'highpass' }), pour: () => { for (let i = 0; i < 6; i++) tone(300 + i * 60, .06, { at: i * .06, v: .06 }); },
  door: () => { noise(.7, 260, { v: .7, to: 120 }); tone(85, .5, { v: .3, to: 50, at: .45 }); noise(.12, 1500, { v: .4, at: .5 }); }, gate: () => { noise(4, 160, { v: 1, to: 80, t: 'lowpass' }); for (let i = 0; i < 10; i++) noise(.1, 900, { v: .3, at: i * .4 }); }, power: () => { tone(60, .8, { w: 'sawtooth', v: .1, to: 130 }); tone(520, .1, { at: .5 }); }, chain: () => { for (let i = 0; i < 5; i++) noise(.06, 3000 + i * 300, { v: .3, at: i * .07, q: 5 }); }, bark: () => { [0, .3].forEach(a => { tone(330, .13, { w: 'sawtooth', v: .16, to: 170, at: a }); noise(.12, 800, { v: .3, at: a }); }); },
  alarm: () => { for (let i = 0; i < 3; i++) { tone(700, .22, { w: 'square', v: .07, at: i * .44 }); tone(520, .22, { w: 'square', v: .07, at: i * .44 + .22 }); } }, step: () => noise(.07, 260 + Math.random() * 120, { v: .22, t: 'lowpass' }), morse: d => tone(700, d, { v: .16 }), win: () => [392, 494, 587, 784, 988].forEach((q, i) => tone(q, .9, { w: 'triangle', v: .1, at: i * .16 }))
};
const sfx = (k, a) => { try { SFX[k](a); } catch (e) {} };

/* ---------- pəncərələr, yazılar ---------- */
let sayT = 0;
function say(t) { const e = $('#say'); e.textContent = t; e.classList.add('on'); clearTimeout(sayT); sayT = setTimeout(() => e.classList.remove('on'), Math.max(2600, t.length * 62)); }
function toast(k) { const d = el(ITEMS[k][2] + `<span>${ITEMS[k][0]}</span>`, 'toast'); $('#toasts').append(d); setTimeout(() => d.remove(), 3200); hud(); }
function ui(title, html, o = {}) {
  const box = $('#ui'); box.innerHTML = ''; $('#say').classList.remove('on');
  const c = el(`<header><h2>${title}</h2>${o.noClose ? '' : '<button aria-label="Bağla">✕</button>'}</header><div class="body">${html}</div>`, 'card ' + (o.cls || '')); c.setAttribute('role', 'dialog'); c.setAttribute('aria-label', title); c.tabIndex = -1; box.append(c); box.hidden = false;
  const u = c.querySelector('.body'); u.title_ = title; u.noClose = o.noClose; const x = c.querySelector('header button'); if (x) x.onclick = () => closeUI(true); uiNow = u; mode = 'ui'; stopMove(); if (document.pointerLockElement) document.exitPointerLock(); c.focus({ preventScroll: true }); hud(); return u;
}
function closeUI(user) { if (lockUi || !uiNow) return; uiNow = null; $('#ui').hidden = true; $('#ui').innerHTML = ''; mode = 'play'; if (user) relock(); hud(); }
$('#ui').addEventListener('pointerdown', e => { if (e.target.id === 'ui' && uiNow && !uiNow.noClose) closeUI(true); });
let fadeCb = null, fadeT = 0;
function fade(text, cb, hold) {
  const e = $('#fade'); mode = 'fade'; stopMove(); e.hidden = false; e.firstElementChild.textContent = text; void e.offsetWidth; e.classList.add('on'); hud(); let done = false;
  const end = () => { if (done) return; done = true; clearTimeout(fadeT); e.classList.remove('on'); mode = 'play'; hud(); setTimeout(() => { if (!e.classList.contains('on')) e.hidden = true; }, 420); };
  setTimeout(() => { if (cb) cb(); fadeT = setTimeout(end, hold || 900 + text.length * 45); e.onclick = end; }, 480);
}
function hud() {
  show('#hud', mode === 'play'); const n = S.inv.length; $('#nBag').textContent = n || ''; show('#bUv', has('uv')); $('#bUv').setAttribute('aria-pressed', uvOn); if (mode !== 'play') show('#eye', false);
}
const fmt = s => { s = Math.floor(s); const h = s / 3600 | 0; return (h ? h + ':' + pad2(s / 60 % 60 | 0) : (s / 60 | 0)) + ':' + pad2(s % 60); };
function bagUI() { ui('Çanta', S.inv.length ? `<div class="list">${S.inv.map(k => `<div>${ITEMS[k][2]}<span><b>${ITEMS[k][0]}</b><p>${itemText(k)}</p></span></div>`).join('')}</div>` : '<p>Çanta boşdur.</p>'); }
function noteUI() {
  const u = ui('Dəftər', S.notes.length ? `<div class="list">${S.notes.slice().reverse().map(k => `<button data-k="${k}"><b>${NOTES[k][0]}</b></button>`).join('')}</div>` : '<p>Hələ heç nə yazılmayıb.</p>');
  u.onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; const n = NOTES[b.dataset.k], d = ui(n[0], n[1]() + '<button class="ghost bk">Dəftərə qayıt</button>', { cls: 'doc' }); paint(d); d.querySelector('.bk').onclick = noteUI; };
}
function hintUI() {
  const i = STEPS.findIndex(s => !f(s[0])); if (i < 0) return; if (i !== stepN) { stepN = i; stepLv = 0; S.hints++; }
  const u = ui('İpucu', `<p class="say">${STEPS[i][1]}</p>${stepLv ? `<p class="say">${STEPS[i][2]}</p>` : '<button class="go">Daha açıq de</button>'}`), g = u.querySelector('.go'); if (g) g.onclick = () => { stepLv = 1; S.hints++; hintUI(); };
}
function menuUI() {
  const u = ui('Fasilə', `<button class="go" data-a="c">Davam et</button><button data-a="s">${mute ? 'Səsi aç' : 'Səsi söndür'}</button><button class="ghost" data-a="n">Yenidən başla</button><p class="msg"></p>`); let sure = false;
  u.onclick = e => { const a = e.target.dataset.a; if (a === 'c') closeUI(true); if (a === 's') { mute = !mute; localStorage.setItem('qacis-mute', mute ? 1 : 0); if (master) master.gain.value = mute ? 0 : .5; e.target.textContent = mute ? 'Səsi aç' : 'Səsi söndür'; } if (a === 'n') { if (!sure) { sure = true; e.target.textContent = 'Bəli, sıfırdan başla'; u.querySelector('.msg').textContent = 'Gedişat silinəcək, kodlar dəyişəcək.'; } else restart(); } };
}
function restart() { freshState(); mode = 'title'; save(); sessionStorage.setItem('qacis-go', '1'); location.reload(); }

/* ---------- idarəetmə ---------- */
let joy = null, look = null, mouse = null, noLock = false;
const touchOn = () => document.body.classList.add('touch'); if (matchMedia('(pointer:coarse)').matches) touchOn();
function stopMove() { for (const k in keys) keys[k] = 0; joy = look = mouse = null; $('#stick').hidden = true; }
function relock() { if (document.body.classList.contains('touch') || noLock || document.pointerLockElement || !cv.requestPointerLock) return; try { const p = cv.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (e) { noLock = true; } }
const turn = (dx, dy, k) => { P.yaw -= dx * k; P.pitch = clamp(P.pitch - dy * k, -1.35, 1.35); };
cv.addEventListener('pointerdown', e => {
  audio(); if (mode !== 'play') return; e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (_) {}
  const o = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now(), m: 0, dx: 0, dy: 0 };
  if (e.pointerType === 'mouse') { mouse = o; return; } touchOn();
  if (e.clientX < innerWidth * .45 && !joy) joy = o; else if (!look) look = o;
});
cv.addEventListener('pointermove', e => {
  if (mode !== 'play') return;
  if (document.pointerLockElement === cv) { if (Math.abs(e.movementX) < 300) turn(e.movementX, e.movementY, .0022); return; }
  for (const o of [joy, look, mouse]) {
    if (!o || o.id !== e.pointerId) continue; const dx = e.clientX - o.x, dy = e.clientY - o.y; o.m = Math.max(o.m, Math.hypot(e.clientX - o.sx, e.clientY - o.sy));
    if (o === joy) { let x = e.clientX - o.sx, y = e.clientY - o.sy; const l = Math.hypot(x, y), k = l > 50 ? 50 / l : 1; o.dx = x * k / 50; o.dy = y * k / 50; if (o.m > 8) { const s = $('#stick'); s.hidden = false; s.style.left = o.sx + 'px'; s.style.top = o.sy + 'px'; s.firstElementChild.style.transform = `translate(${x * k}px,${y * k}px)`; } }
    else { turn(-dx, -dy, o === mouse ? .0045 : .0062 * Math.min(1.3, 700 / Math.max(420, Math.min(innerWidth, innerHeight) * 1.5))); o.x = e.clientX; o.y = e.clientY; }
  }
});
function ptrUp(e) {
  for (const o of [joy, look, mouse]) if (o && o.id === e.pointerId) {
    const tap = e.type === 'pointerup' && o.m < 10 && performance.now() - o.t < 350, was = o; if (o === joy) { joy = null; $('#stick').hidden = true; } if (o === look) look = null; if (o === mouse) mouse = null;
    if (tap && mode === 'play') { if (document.pointerLockElement === cv) act(cur); else { const t = pick(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); if (t) act(t); else if (was.id !== undefined && e.pointerType === 'mouse') relock(); } }
  }
}
cv.addEventListener('pointerup', ptrUp); cv.addEventListener('pointercancel', ptrUp); cv.addEventListener('contextmenu', e => e.preventDefault());
const KM = { KeyW: 'u', ArrowUp: 'u', KeyS: 'd', ArrowDown: 'd', KeyA: 'l', KeyD: 'r', ArrowLeft: 'tl', ArrowRight: 'tr', ShiftLeft: 'run', ShiftRight: 'run' };
addEventListener('keydown', e => {
  audio(); if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (mode === 'ui') { if (e.key === 'Escape') { if (!uiNow.noClose) { e.preventDefault(); closeUI(true); } } else if (uiNow.key) uiNow.key(e); return; }
  if (mode !== 'play') return; if (KM[e.code]) { keys[KM[e.code]] = 1; e.preventDefault(); return; } if (e.repeat) return;
  if (e.code === 'KeyE' || e.code === 'Enter' || e.code === 'Space') { if (document.activeElement && document.activeElement.tagName === 'BUTTON') document.activeElement.blur(); e.preventDefault(); act(cur); } else if (e.code === 'KeyF') toggleUv(); else if (e.code === 'KeyI' || e.code === 'Tab') { e.preventDefault(); bagUI(); } else if (e.code === 'KeyN') noteUI(); else if (e.code === 'KeyH') hintUI(); else if (e.key === 'Escape') menuUI();
});
addEventListener('keyup', e => { if (KM[e.code]) keys[KM[e.code]] = 0; if (uiNow && uiNow.keyup) uiNow.keyup(e); }); addEventListener('blur', stopMove);
document.addEventListener('visibilitychange', () => { if (document.hidden) { stopMove(); if (mode === 'play') save(); if (AC) AC.suspend(); } else if (AC) AC.resume(); });
function toggleUv() { if (!has('uv')) return; uvOn = !uvOn; sfx('click'); hud(); }
$('#bBag').onclick = bagUI; $('#bNote').onclick = noteUI; $('#bHint').onclick = hintUI; $('#bMenu').onclick = menuUI; $('#bUv').onclick = toggleUv; $('#act').onclick = () => act(cur);

/* ---------- toxunma ---------- */
const eye = new THREE.Vector3(), ray = new THREE.Vector3(), vt = new THREE.Vector3();
function clearLine(ax, ay, az, bx, by, bz) {
  for (const s of solids) { if (!s.on || s.see) continue; if (bx > s.x0 - .1 && bx < s.x1 + .1 && bz > s.z0 - .1 && bz < s.z1 + .1) continue; if (blocked([s.x0, 0, s.z0, s.x1, s.h, s.z1], ax, ay, az, bx, by, bz)) return false; }
  return true;
}
function pick(nx, ny) {
  ray.set(nx, ny, .5).unproject(cam).sub(cam.position).normalize(); let best = null, bs = 9;
  for (const t of targets) {
    vt.set(t.x, t.y, t.z).sub(cam.position); const d = vt.length(); if (Math.hypot(vt.x, vt.z) > (t.reach || 2.1)) continue;
    const sz = Math.atan2(t.s, Math.max(.35, d)), a = Math.acos(clamp(vt.dot(ray) / d, -1, 1)); if (a > sz + .12) continue; const sc = a - sz * .55; if (sc >= bs) continue;
    if (!t.label() || !clearLine(cam.position.x, cam.position.y, cam.position.z, t.x, t.y, t.z)) continue; bs = sc; best = t;
  }
  return best;
}
function act(t) { if (mode !== 'play' || !t || !t.label()) return; const before = mode; t.act(); if (before === mode) hud(); }

/* ---------- dünya vəziyyəti ---------- */
function syncWorld(now) {
  for (const k in DOORACT) { const D = doors[k]; D.open = f(DOORACT[k][0]); if (now) D.k = D.open ? 1 : 0; }
  lasers.forEach(l => l.s ? l.s.on = !f('lasers') : l.visible = !f('lasers')); people.sleep.off = !f('tea');
  const dg = people.dog; if (f('dog')) { dg.g.position.set(30.4, 0, 38.8); dg.g.rotation.y = 1.9; dg.s.on = false; }
}
function put(x, z, yaw) { P.x = x; P.z = z; P.yaw = yaw; P.pitch = 0; alert_ = 0; }
function collide() {
  for (let n = 0; n < 3; n++) for (const s of solids) { if (!s.on) continue; const cx = clamp(P.x, s.x0, s.x1), cz = clamp(P.z, s.z0, s.z1), dx = P.x - cx, dz = P.z - cz, d = dx * dx + dz * dz; if (d >= .0729) continue;
    if (d > 1e-9) { const l = Math.sqrt(d); P.x = cx + dx / l * .27; P.z = cz + dz / l * .27; } else { const q = [P.x - s.x0, s.x1 - P.x, P.z - s.z0, s.z1 - P.z], m = Math.min(...q), i = q.indexOf(m); if (i === 0) P.x = s.x0 - .27; if (i === 1) P.x = s.x1 + .27; if (i === 2) P.z = s.z0 - .27; if (i === 3) P.z = s.z1 + .27; } }
}
function caught(text, x, z, yaw) { (caught.log = caught.log || []).push([P.x.toFixed(1), P.z.toFixed(1)] + ''); S.caught++; sfx('alarm'); alert_ = 0; fade(text, () => { put(x, z, yaw); save(); }); }
const angd = (a, b) => { let d = (a - b) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
const pat = { dir: -1, wait: 0, yaw: -Math.PI / 2 };
function guards(dt) {
  const G = people.patrol, near = Math.hypot(G.g.position.x - P.x, G.g.position.z - P.z); G.t += dt; let run = 0;
  if (f('cell')) { const want = pat.dir > 0 ? Math.PI / 2 : -Math.PI / 2, dy = angd(want, pat.yaw); if (pat.wait > 0) pat.wait -= dt; else if (Math.abs(dy) > .05) pat.yaw += Math.sign(dy) * Math.min(Math.abs(dy), dt * 2.2); else if (!(f('uniform') && near < 1.1)) { G.g.position.x += pat.dir * dt * 1.35; run = 1; G.w = (G.w || 0) + dt * 6.6; if (pat.dir < 0 ? G.g.position.x < 1.2 : G.g.position.x > 21) { pat.dir *= -1; pat.wait = 1.6; } } }
  G.g.rotation.y = pat.yaw; G.pose(G.w || 0, run); let see = 0; const inK = P.z > -.12 && P.z < 3.1 && P.x < 23.1;
  if (!f('uniform') && f('cell') && inK) {
    const a = Math.atan2(P.x - G.g.position.x, P.z - G.g.position.z); if (near < 10 && Math.abs(angd(a, pat.yaw)) < .95 || near < 1) see = near < 4 ? 2.6 : 1.5; if (Math.hypot(P.x - 17.1, P.z - 2.5) < 3.9) see = Math.max(see, 1.8);
  }
  let spot = false; const R = roomAt(P.x, P.z); if (R && R.id === 'heyet') for (const s of spots) if (Math.hypot(P.x - s.x, P.z - s.z) < 1.75 && !(P.x > 42.4 && P.z > 21.4 && P.z < 24.6) && clearLine(P.x, 1.5, P.z, s.from.x, s.from.y, s.from.z)) spot = true;
  if (spot) see = 2.4;
  alert_ = see ? alert_ + see * dt : Math.max(0, alert_ - dt * .8); show('#eye', alert_ > .03); $('#eye').lastElementChild.style.width = Math.min(100, alert_ * 100) + '%'; $('#alarm').style.opacity = Math.min(.8, alert_ * .8);
  if (alert_ >= 1) { $('#alarm').style.opacity = 0; spot ? caught('Projektor sizi tapdı. Nəzarətçilər sizi həyətin girişinə qaytardı.', 31.1, 17.5, Math.PI) : caught('Nəzarətçi sizi gördü və kameranıza qaytardı.', 1.7, -2.4, Math.PI); }
}
function play(dt) {
  S.t += dt; let mx = (keys.r | 0) - (keys.l | 0), mz = (keys.d | 0) - (keys.u | 0); P.yaw += ((keys.tl | 0) - (keys.tr | 0)) * dt * 2.1; let sp = keys.run ? 4.1 : 2.7; if (joy && joy.m > 8 && !mx && !mz) { mx = joy.dx; mz = joy.dy; sp = 3.4; }
  const l = Math.hypot(mx, mz); if (l > 1) { mx /= l; mz /= l; } const s = Math.sin(P.yaw), c = Math.cos(P.yaw), k = Math.min(1, dt * 12); P.vx = lerp(P.vx || 0, (mx * c + mz * s) * sp, k); P.vz = lerp(P.vz || 0, (-mx * s + mz * c) * sp, k);
  const ox = P.x, oz = P.z, n = Math.ceil(Math.hypot(P.vx, P.vz) * dt / .12) || 1; for (let i = 0; i < n; i++) { P.x += P.vx * dt / n; P.z += P.vz * dt / n; collide(); }
  const v = Math.hypot(P.x - ox, P.z - oz) / Math.max(dt, .001); P.v = lerp(P.v, v, Math.min(1, dt * 10)); P.bob += v * dt * 2.6; if ((steps_ += v * dt) > (keys.run ? 1.5 : 1.15)) { steps_ = 0; sfx('step'); }
  guards(dt); if (mode !== 'play') return; if (f('gate') && P.z > 51.5) return ending();
  cur = pick(0, 0); const lb = cur && cur.label(), a = $('#act'); show('#act', !!lb); if (lb && a.lastElementChild.textContent !== lb) a.lastElementChild.textContent = lb; $('#cross').classList.toggle('on', !!lb);
}

/* ---------- son ---------- */
function ending() {
  mode = 'end'; endT = 0; S.f.won = 1; const first = !S.won; S.won++; sfx('win'); stopMove(); if (document.pointerLockElement) document.exitPointerLock(); uvOn = false; cur = null; save(); hud();
  if (!hero) { hero = person({ shirt: '#2f4766', pants: '#1f2c40', skin: '#d3a27e', hair: '#241a14' }); scene.add(hero.g); } hero.g.position.set(P.x, 0, P.z);
  if (first && window.TNT) TNT.report('qacis', { result: 'win', mode: 'bot', level: 2 });   // ilk qaçış reytinqə yazılır
}
function endPanel() {
  const u = ui('Azadlıq!', `<p class="say">Ana qapı arxada qaldı. Əlinizdə qovluq var, səhər onu hamı oxuyacaq.</p><div class="stats"><div><b>${fmt(S.t)}</b>vaxt</div><div><b>${S.caught}</b>dəfə tutuldunuz</div><div><b>${S.hints}</b>ipucu</div></div><button class="go">Yenidən qaç</button><p>Yeni oyunda bütün kodlar dəyişir.</p>`, { noClose: true }); u.querySelector('.go').onclick = restart; mode = 'over';
}

/* ---------- çəkiliş ---------- */
let renderer, cam, dpr = 1, slow = 0, frame = 0;
function resize() { renderer.setPixelRatio(dpr); renderer.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.fov = cam.aspect < .8 ? 80 : cam.aspect < 1.3 ? 74 : 66; cam.updateProjectionMatrix(); }
function visible(R) { const set = new Set(R ? [R] : []); let q = [...set]; for (let i = 0; i < 4 && q.length; i++) { const n = []; for (const r of q) for (const D of r.doors) if (D.k > .01 || D.see) { const o = D.a === r ? D.b : D.a; if (!set.has(o)) { set.add(o); n.push(o); } } q = n; } return set; }
function draw(dt) {
  T += dt; frame++;
  for (const k in doors) { const D = doors[k], to = D.open ? 1 : 0; if (D.k !== to || !D.init) { D.init = 1; const s = dt / (D.kind === 'gate' ? 4 : .9); D.k = to > D.k ? Math.min(1, D.k + s) : Math.max(0, D.k - s); placeDoor(D); } }
  spots.forEach(s => { const t = T * .85 + 40; s.x = 32.5 + 9 * Math.sin(t * .23 + s.ph); s.z = 28.4 + 7.2 * Math.sin(t * .31 + s.ph * 1.7); s.disc.position.set(s.x, .035, s.z); vt.set(s.x, 0, s.z).sub(s.from); const l = vt.length(); s.cone.scale.set(1, l, 1); s.cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), vt.divideScalar(l)); });
  let R;
  if (mode === 'title') { cam.position.set(2.75 + Math.sin(T * .16) * .2, 1.5, -.85); cam.lookAt(.35, 1.05, -4.3 + Math.cos(T * .13) * .3); R = rooms.cell; }
  else if (mode === 'end' || mode === 'over') { endT += dt; const h = hero.g.position; h.z += dt * (h.z < 104 ? 3.6 : 0); h.x = lerp(h.x, 33.8, Math.min(1, dt)); hero.t += dt; hero.pose(T * 10, h.z < 104 ? 1.25 : 0); hero.g.rotation.y = 0; const k = Math.min(1, endT / 7), e = k * k * (3 - 2 * k); cam.position.set(33.8 - 1.4 - e * 2.6, 1.9 + e * 4.4, h.z - 3.4 - e * 6); cam.lookAt(33.8, 1.3 + e * .8, h.z + 3 + e * 9); R = rooms.azad; if (endT > 6 && mode === 'end') endPanel(); }
  else { const b = Math.min(1, P.v / 2.7); cam.position.set(P.x, 1.62 + Math.sin(P.bob * 2) * .022 * b, P.z); cam.rotation.set(P.pitch, P.yaw, Math.sin(P.bob) * .003 * b, 'YXZ'); R = roomAt(P.x, P.z); }
  cam.updateMatrixWorld(); const vis = visible(R); if (R) visible.last = vis; const V = R ? vis : visible.last || vis;
  for (const k in rooms) rooms[k].bag.g.visible = V.has(rooms[k]);
  for (const k in doors) { const D = doors[k], on = V.has(D.a) || V.has(D.b); D.fr.g.visible = on; D.leaf.forEach(l => { l.L.g.visible = on && !(D.k > .97 && !D.swing && D.kind !== 'bars'); }); }
  for (const k in dyn) dyn[k].g.visible = V.has(dyn[k].R) && !!dyn[k].when();
  const yard = V.has(rooms.heyet); spots.forEach(s => s.disc.visible = s.cone.visible = yard); const kb = V.has(rooms.korb) && !f('lasers'); lasers.forEach(l => { if (!l.s) l.visible = kb; });
  for (const k in people) { const p = people[k]; p.g.visible = V.has(p.R) && !p.off; if (!p.g.visible) continue; const q = p.g.position; lightAt(p.R, q.x, 1.3, q.z, p.amb); if (k !== 'patrol' && p.pose && k !== 'sleep') { p.t += dt; p.pose(0); if (!p.g.near || mode === 'play') { const d = Math.hypot(P.x - q.x, P.z - q.z), a = d < 5 && mode !== 'title' ? clamp(angd(Math.atan2(P.x - q.x, P.z - q.z), p.g.rotation.y), -1.1, 1.1) : 0; p.head.rotation.y = lerp(p.head.rotation.y, a, Math.min(1, dt * 4)); } } }
  if (people.sleep.g.visible) people.sleep.body.scale.y = 1 + Math.sin(T * 1.5) * .015; const dg = people.dog; if (dg.g.visible) { dg.tail.rotation.z = Math.sin(T * (f('dog') ? 14 : 2)) * (f('dog') ? .6 : .12); dg.head.rotation.y = Math.sin(T * .8) * .25; dg.head.rotation.x = f('dog') ? .5 + Math.sin(T * 9) * .08 : 0; }
  if (hero && (mode === 'end' || mode === 'over')) lightAt(rooms.azad, hero.g.position.x, 1.3, hero.g.position.z, hero.amb).multiplyScalar(1.3);
  U.uTorch.value.set(cam.position.x, cam.position.y, cam.position.z, uvOn ? 1 : 0); cam.getWorldDirection(U.uTDir.value);
  if (uvOn) { const g = dyn.uvtext.g; vt.copy(g.position).sub(cam.position); const d = vt.length(); g.material.opacity = clamp((vt.dot(U.uTDir.value) / d - .82) * 9, 0, 1) * clamp(2 - d / 3.5, 0, 1); }
  const day = f('gate') ? 1 : 0; sky.day.value += clamp(day - sky.day.value, -dt * .25, dt * .25); const dv = sky.day.value; sky.stars.material.opacity = 1 - dv; sky.moon.material.opacity = 1 - dv * .7; sky.position.set(cam.position.x, 0, cam.position.z); sky.hills.position.set(33 - cam.position.x, 0, 146 - cam.position.z > 20 ? Math.min(140, 146 - cam.position.z) : 20); sky.hills.material.color.setRGB(lerp(.1, .42, dv), lerp(.14, .33, dv), lerp(.2, .36, dv)); sky.visible = V.has(rooms.heyet) || V.has(rooms.qapi) || V.has(rooms.azad);
  U.uFog.value.setRGB(lerp(.012, .55, dv), lerp(.018, .33, dv), lerp(.03, .2, dv)); renderer.render(scene, cam);
}
let last = 0;
function tick(dt) { if (mode === 'play') play(dt); if (mode === 'ui' && uiNow && uiNow.tick) uiNow.tick(dt); draw(dt); }
function loop(now) {
  requestAnimationFrame(loop); const raw = Math.max(0, (now - last) / 1000); last = now; tick(Math.min(.05, raw)); if (raw < .2) { slow = slow * .97 + raw * .03; if (slow > .028 && dpr > .75 && frame > 120) { dpr = Math.max(.7, dpr * .8); slow = 0; frame = 0; resize(); } }
}
function start() { $('#title').hidden = true; audio(); const p = S.pos; if (p) { put(p[0], p[1], p[2]); mode = 'play'; hud(); relock(); } else { relock(); fade('Gecə saat üç. Dəhlizdə bir nəzarətçinin addımları eşidilir. Kameranın qapısı bağlıdır, amma bu otaqda nəsə düz deyil.', () => { put(1.9, -2.6, .75); }, 4200); } }

async function boot() {
  const had = load(); if (!had) freshState(); if (f('won')) { freshState(); save(); } if (!S.notes.includes('nomre')) S.notes.unshift('nomre'); C = makeCodes(S.seed);
  try { await Promise.race([Promise.all([document.fonts.load('700 40px Caveat', 'əığşç'), document.fonts.load('700 40px "Fira Sans Condensed"', 'əığşç')]), new Promise(r => setTimeout(r, 2500))]); } catch (e) {}
  renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' }); dpr = Math.min(devicePixelRatio || 1, matchMedia('(pointer:coarse)').matches ? 1.6 : 2); cam = new THREE.PerspectiveCamera(66, 1, .05, 320);
  buildWorld();
  for (const k in DOORACT) { const d = DOORACT[k], D = doors[k]; if (d[1]) target('q' + k, D.a.id, D.x, 1.2, D.z, .5, () => f(d[0]) ? null : d[1], d[2], { reach: 2 }); }
  syncWorld(true); addEventListener('resize', resize); resize();
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); save(); $('#load').textContent = 'Qrafika dayandı, səhifə yenilənir…'; $('#load').hidden = false; setTimeout(() => location.reload(), 800); });
  setInterval(() => { if (mode === 'play') save(); }, 5000);
  const prog = had && S.n > 0; $('#go').textContent = prog ? 'Davam et' : 'Başla'; show('#fresh', prog); $('#go').onclick = start; let sure = false; $('#fresh').onclick = () => { if (sure) restart(); else { sure = true; $('#fresh').textContent = 'Gedişat silinsin?'; } };
  draw(.016); $('#load').hidden = true; if (sessionStorage.getItem('qacis-go')) { sessionStorage.removeItem('qacis-go'); start(); } else $('#title').hidden = false; requestAnimationFrame(t => { last = t; loop(t); });
}
boot().catch(e => { console.error(e); $('#load').hidden = false; $('#load').textContent = 'Oyun açılmadı. Brauzerdə WebGL (3D qrafika) aktiv olmalıdır. Səhifəni yeniləyin və ya başqa brauzerdə açın.'; });
