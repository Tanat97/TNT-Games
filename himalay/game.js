/* HİMALAYA DIRMANIŞ — oyunun gedişi: idarə, kamera, dostlar, düşərgələr, ekran */
(function () {
  'use strict';
  const E = window.HE, N = window.Net, $ = id => document.getElementById(id), { DT, TOP, clamp } = E, PCOL = window.HScene.PLAYER, TAU = Math.PI * 2, m15 = y => Math.max(0, Math.round(y * 15));
  const store = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* blocked */ } } };
  /* camp: tapılan düşərgə (0–3), best: ən yüksək metr, won: zirvə sayı, rec: ən yaxşı vaxt (s), run: cari ekspedisiya */
  const SV = 'himalay-1', num = v => Number.isFinite(+v) && +v > 0 ? +v : 0;
  function load() { let o = {}; try { o = JSON.parse(store.get(SV)) || {}; } catch (e) { /* new */ } const r = o.run || {}; return { camp: clamp(num(o.camp) | 0, 0, 3), best: num(o.best), won: num(o.won) | 0, rec: num(o.rec), at: num(o.at), run: { id: num(r.id), time: num(r.time), falls: num(r.falls) | 0, lost: num(r.lost) } }; }
  /* Taymer tez-tez yalnız bu cihaza yazılır (RT), hesaba isə düşərgədə, yıxılanda və çıxanda (SV) */
  const RT = 'himalay-run', live = () => store.set(RT, JSON.stringify(sv.run)), run0 = () => ({ id: Date.now(), time: 0, falls: 0, lost: 0 });
  function resume() { const o = load(); if (!o.run.id) o.run.id = Date.now(); try { const r = JSON.parse(store.get(RT)) || {}; if (r.id === o.run.id && num(r.time) > o.run.time) o.run = { id: r.id, time: num(r.time), falls: num(r.falls) | 0, lost: num(r.lost) }; } catch (e) { /* none */ } return o; }
  let sv = resume(); const save = () => { store.set(SV, JSON.stringify(sv)); live(); };
  const touch = matchMedia('(pointer:coarse)').matches || new URLSearchParams(location.search).has('touch'); document.body.classList.toggle('touch', touch);
  const W = E.build(), V = window.HScene.create($('cv'), W, touch), me = E.player(W.start.x, W.start.y, W.start.z), env = { cr: {}, others: [] }, hero = V.climber(PCOL[0]); V.S.add(hero.root);
  let t = 0, acc = 0, last = performance.now(), playing = false, menuOpen = true, yaw = 0.35, pitch = 0.32, dist = 7, look = 0, shake = 0, prev = { x: me.x, y: me.y, z: me.z }, peak = 0, falling = 0, zone = -1, done = false, color = 0, bestLive = sv.best;
  const others = [null, null, null, null], links = [];

  /* ---------- səs ---------- */
  let AC = null, windG = null, mute = store.get('himalay-mute') === '1';
  function audio() {
    if (AC) { if (AC.state === 'suspended') AC.resume(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return; try { AC = new A(); } catch (e) { return; }
    const b = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate), d = b.getChannelData(0); let v = 0; for (let i = 0; i < d.length; i++) { v = v * 0.97 + (Math.random() * 2 - 1) * 0.03; d[i] = v * 6; } AC.noise = b;
    const s = AC.createBufferSource(), f = AC.createBiquadFilter(); s.buffer = b; s.loop = true; f.type = 'bandpass'; f.frequency.value = 480; f.Q.value = 0.6; windG = AC.createGain(); windG.gain.value = 0; s.connect(f).connect(windG).connect(AC.destination); s.start(); AC.wf = f;
  }
  function tone(f0, f1, d, g, type, at) { if (!AC || mute) return; const c = AC.currentTime + (at || 0), o = AC.createOscillator(), a = AC.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f0, c); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), c + d); a.gain.setValueAtTime(g, c); a.gain.exponentialRampToValueAtTime(0.0001, c + d); o.connect(a).connect(AC.destination); o.start(c); o.stop(c + d); }
  function hiss(fr, d, g) { if (!AC || mute) return; const c = AC.currentTime, s = AC.createBufferSource(), f = AC.createBiquadFilter(), a = AC.createGain(); s.buffer = AC.noise; f.type = 'bandpass'; f.frequency.value = fr; a.gain.setValueAtTime(g, c); a.gain.exponentialRampToValueAtTime(0.0001, c + d); s.connect(f).connect(a).connect(AC.destination); s.start(c, Math.random()); s.stop(c + d); }
  const bells = (l, g) => l.forEach((f, i) => { tone(f, f * 0.995, 1.6, g, 'sine', i * 0.16); tone(f * 2.76, f * 2.7, 0.7, g * 0.3, 'sine', i * 0.16); });
  const sfx = { jump() { tone(260, 430, 0.12, 0.07, 'triangle'); hiss(900, 0.1, 0.12); }, land(v) { hiss(320, 0.14, Math.min(0.7, v / 25)); if (v > 18) tone(110, 45, 0.3, 0.3); }, hit() { tone(170, 60, 0.22, 0.3, 'square'); hiss(700, 0.2, 0.5); }, crack() { hiss(2300, 0.25, 0.5); }, bounce() { tone(150, 520, 0.28, 0.16, 'triangle'); }, push() { hiss(600, 0.15, 0.4); tone(300, 180, 0.12, 0.12, 'triangle'); }, rope() { tone(500, 1100, 0.3, 0.08, 'sawtooth'); hiss(1800, 0.3, 0.2); }, camp() { bells([392, 523, 659], 0.16); }, win() { bells([392, 523, 659, 784, 1047, 1319], 0.17); } };

  /* ---------- ekran yazıları ---------- */
  function toast(s) { const d = document.createElement('div'); d.textContent = s; $('toasts').append(d); while ($('toasts').children.length > 3) $('toasts').firstChild.remove(); setTimeout(() => { d.className = 'out'; setTimeout(() => d.remove(), 450); }, 3400); }
  let bigT = 0; function big(a, b, ms) { const el = $('big'); el.textContent = a; if (b) { const s = document.createElement('small'); s.textContent = b; el.append(s); } el.className = 'on'; clearTimeout(bigT); bigT = setTimeout(() => { el.className = ''; }, ms || 2600); }
  const hms = s => { s = Math.round(s); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s % 60).padStart(2, '0'); };
  const hms1 = s => { const t = Math.floor(s * 10 + 1e-6); return hms(Math.floor(t / 10)) + ',' + t % 10; };
  const OUCH = ['Dağ yerindədir. Siz də yerinizdəsiniz, sadəcə aşağıda.', 'Yolu artıq tanıyırsınız.', 'Şerpalar bunu görmədi. Yəqin ki.', 'Dərindən nəfəs alın. Yenidən.', 'Cazibə qüvvəsi bu gün də işləyir.', 'Yaxşı xəbər: ora qalxmağı bacarırsınız.'];

  /* ---------- idarə ---------- */
  const keys = {}, inp = { x: 0, z: 0, jump: false, hit: false }, stick = { id: null, x: 0, y: 0, dx: 0, dy: 0 }; let drag = null, jb = false;
  const typing = () => /INPUT|TEXTAREA/.test((document.activeElement || {}).tagName || '');
  addEventListener('keydown', e => {
    if (typing()) return; if (e.code === 'Escape' && !document.pointerLockElement) { if (!$('wins').hidden) { $('wBack').click(); return; } if ($('win').hidden) menuOpen ? playing && start() : openMenu(); return; }
    if (menuOpen) return; if (/^(Space|Arrow)/.test(e.code)) e.preventDefault(); if (e.repeat) return; keys[e.code] = true; if (e.code === 'Space') inp.hit = true; if (e.code === 'KeyF') push(); if (e.code === 'KeyE') rope();
  });
  addEventListener('keyup', e => { keys[e.code] = false; });
  function letGo() { Object.keys(keys).forEach(k => { keys[k] = false; }); stick.id = null; stick.dx = stick.dy = 0; $('stick').hidden = true; drag = null; jb = false; inp.hit = inp.jump = false; inp.x = inp.z = 0; }
  addEventListener('blur', letGo);
  const cv = $('cv'), turn = (dx, dy, k) => { yaw -= dx * k; pitch = clamp(pitch + dy * k, -0.75, 1.35); look = 1.6; };
  cv.addEventListener('pointerdown', e => {
    if (menuOpen) return; audio();
    if (e.pointerType !== 'touch') { if (document.pointerLockElement === cv) { if (e.button === 0) push(); return; } try { const r = cv.requestPointerLock(); if (r && r.catch) r.catch(() => {}); } catch (x) { /* drag instead */ } drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; return; }
    e.preventDefault(); if (e.clientX < innerWidth * 0.45 && stick.id === null) { stick.id = e.pointerId; stick.x = e.clientX; stick.y = e.clientY; const s = $('stick'); s.hidden = false; s.style.left = e.clientX + 'px'; s.style.top = e.clientY + 'px'; s.firstElementChild.style.transform = ''; } else if (!drag) drag = { id: e.pointerId, x: e.clientX, y: e.clientY }; else return; try { cv.setPointerCapture(e.pointerId); } catch (x) { /* gone */ }
  });
  addEventListener('pointermove', e => {
    if (document.pointerLockElement === cv) { if (Math.abs(e.movementX) < 400 && Math.abs(e.movementY) < 400) turn(e.movementX, e.movementY, 0.0024); return; }
    if (e.pointerId === stick.id) { let dx = e.clientX - stick.x, dy = e.clientY - stick.y; const l = Math.hypot(dx, dy), q = 50; if (l > q) { dx *= q / l; dy *= q / l; } const k = Math.max(0, Math.min(1, (Math.hypot(dx, dy) / q - 0.14) / 0.6)), a = Math.hypot(dx, dy) || 1; stick.dx = dx / a * k; stick.dy = dy / a * k; $('stick').firstElementChild.style.transform = `translate(${dx}px,${dy}px)`; }
    else if (drag && e.pointerId === drag.id) { turn(e.clientX - drag.x, e.clientY - drag.y, e.pointerType === 'touch' ? 0.0062 : 0.005); drag.x = e.clientX; drag.y = e.clientY; }
  });
  const lift = e => { if (e.pointerId === stick.id) { stick.id = null; stick.dx = stick.dy = 0; $('stick').hidden = true; } if (drag && e.pointerId === drag.id) drag = null; }; addEventListener('pointerup', lift); addEventListener('pointercancel', lift);
  cv.addEventListener('contextmenu', e => e.preventDefault()); let wheelD = 7; cv.addEventListener('wheel', e => { wheelD = clamp(wheelD + Math.sign(e.deltaY) * 0.6, 4, 11); }, { passive: true });
  const J = $('aJump'); J.addEventListener('pointerdown', e => { e.preventDefault(); audio(); jb = true; inp.hit = true; try { J.setPointerCapture(e.pointerId); } catch (x) { /* gone */ } }); ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(n => J.addEventListener(n, () => { jb = false; }));
  $('aPush').addEventListener('pointerdown', e => { e.preventDefault(); push(); }); $('aRope').addEventListener('pointerdown', e => { e.preventDefault(); rope(); });
  document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && playing && !menuOpen && !touch && $('win').hidden && document.hasFocus()) openMenu(); });
  function read() { let x = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + stick.dx, y = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) - stick.dy; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } const s = Math.sin(yaw), c = Math.cos(yaw); inp.x = x * c - y * s; inp.z = -x * s - y * c; inp.jump = !!keys.Space || jb; }

  /* ---------- itələmək və ip ---------- */
  let pushCd = 0, ropeCd = 0, armed = 0, pushA = 0;
  const alive = () => others.filter(o => o && o.n);
  function push() {
    if (!N.on || pushCd > 0 || me.stun > 0 || menuOpen) return; pushCd = 1.1; pushA = 0.3; sfx.push(); const fx = Math.sin(me.face), fz = Math.cos(me.face); let b = null, bd = 2.3;
    alive().forEach(o => { const dx = o.x - me.x, dz = o.z - me.z, d = Math.hypot(dx, dz); if (d < bd && Math.abs(o.y - me.y) < 1.6 && (d < 0.8 || (dx * fx + dz * fz) / d > 0.2)) { b = o; bd = d; } });
    if (b) { const dx = b.x - me.x, dz = b.z - me.z, l = Math.hypot(dx, dz); N.event({ k: 'push', to: b.i, dx: l > 0.1 ? dx / l : fx, dz: l > 0.1 ? dz / l : fz }); V.puff(b.x, b.y + 1, b.z, 8, 2.5); }
  }
  function target() { let b = null, bd = 15; alive().forEach(o => { const d = Math.hypot(o.x - me.x, o.y - me.y, o.z - me.z); if (d < bd && !(o.fl & 8) && o.y < me.y + 0.5 && (me.y - o.y > 1 || o.vy < -6)) { b = o; bd = d; } }); return b; }
  function rope() { if (!N.on || ropeCd > 0 || menuOpen) return; if (!me.on) { toast('İp atmaq üçün möhkəm yerdə dayanın'); return; } armed = 1.5; fire(true); if (armed > 0) toast('İp hazırdır: aşağıda dost axtarılır'); }
  function fire() { if (!me.on || me.gb === -4) return; const o = target(); if (!o) return; armed = 0; ropeCd = 5; N.event({ k: 'rope', to: o.i }); link(N.me, o.i); sfx.rope(); toast(o.name + ' iplə çəkilir'); }
  const link = (a, b) => { links.push({ a, b, t: 1.5 }); };
  const at = i => i === N.me ? me : others[i];

  /* ---------- dostlar ---------- */
  function seats() {
    N.seats.forEach((s, i) => { let o = others[i]; if (N.on && s && i !== N.me) { if (!o || o.name !== s.name) { if (o) gone(i); o = others[i] = { i, name: s.name, n: 0, buf: [], x: 0, y: -99, z: 0, vx: 0, vy: 0, vz: 0, face: 0, fl: 0, body: V.climber(PCOL[i]), tag: V.label(s.name, PCOL[i]), dot: document.createElement('em') }; o.dot.style.background = PCOL[i]; $('bar').append(o.dot); V.S.add(o.body.root, o.tag); o.body.root.visible = o.tag.visible = false; } } else if (o) gone(i); });
    if (!N.on) others.forEach((o, i) => { if (o) gone(i); });
    if (color !== N.me) { color = N.me; const h = V.climber(PCOL[color]); V.S.remove(hero.root); hero.dispose(); Object.assign(hero, h); V.S.add(hero.root); }
    const on = N.on; $('aPush').hidden = $('aRope').hidden = !on; $('bRoom').hidden = !on; $('roomBox').hidden = !on; $('setup').hidden = on; $('codeBig').textContent = N.code; const cnt = N.seats.filter(Boolean).length; $('bRoom').textContent = `Otaq ${N.code}, ${cnt} nəfər`;
    $('seats').textContent = ''; N.seats.forEach((s, i) => { if (!s) return; const li = document.createElement('li'), d = document.createElement('i'), sp = document.createElement('span'); d.style.background = PCOL[i]; sp.id = 'sm' + i; li.append(d, s.name + (i === N.me ? ' (siz)' : ''), sp); $('seats').append(li); }); label();
  }
  function gone(i) { const o = others[i]; others[i] = null; if (!o) return; V.S.remove(o.body.root, o.tag); o.body.dispose(); o.tag.material.map.dispose(); o.tag.material.dispose(); o.dot.remove(); if (me.head === o) me.head = null; }
  N.hooks.room = fresh => { if (fresh) { t = N.clock ? N.clock() : 0; env.cr = {}; if (N.host && window.TNT) TNT.room('#' + N.code); else if (window.TNT) TNT.room('#' + N.code); } seats(); if (fresh) { if (N.host) { $('stat').textContent = ''; toast('Otaq hazırdır. Linki dostlarınıza göndərin.'); if (!menuOpen) openMenu(); } else start(); } };
  N.hooks.state = (i, a) => { const o = others[i]; if (!o) return; const s = { r: performance.now() / 1000, x: a[0], y: a[1], z: a[2], vx: a[3], vy: a[4], vz: a[5], f: a[6], fl: a[7] | 0 }; if (!o.n) { Object.assign(o, { x: s.x, y: s.y, z: s.z }); } o.n++; o.buf.push(s); if (o.buf.length > 12) o.buf.shift(); };
  N.hooks.event = (m, from) => {
    const o = others[from]; if (!o) return;
    if (m.k === 'cr') { const b = W.boxes[m.id]; if (b && b.crumb && env.cr[m.id] === undefined) env.cr[m.id] = t; return; }
    if (m.k === 'win') { big(o.name + ' zirvədədir!', '8848 metr', 4000); sfx.win(); return; } if (m.k === 'camp') { toast(o.name + ' gizli düşərgə tapdı'); return; }
    if (m.to !== N.me) { if (m.k === 'rope' && others[m.to]) link(from, m.to); else if (m.k === 'push' && others[m.to]) V.puff(others[m.to].x, others[m.to].y + 1, others[m.to].z, 8, 2.5); return; }
    if (!playing) return;
    if (m.k === 'push') { const dx = +m.dx, dz = +m.dz; if (me.imm > 0 || me.rope || !isFinite(dx + dz) || Math.hypot(o.x - me.x, o.y - me.y, o.z - me.z) > 6) return; E.knock(me, dx, dz, 8.8, 3.8, 'pushed'); toast(o.name + ' sizi itələdi'); V.puff(me.x, me.y + 1, me.z, 8, 2.5); }
    if (m.k === 'rope') { const d = Math.hypot(o.x - me.x, o.y - me.y, o.z - me.z); if (d > 24 || me.rope) return; me.rope = { x0: me.x, y0: me.y, z0: me.z, x: o.x, y: o.y, z: o.z, t: 0, d: 0.55 + d / 18, from }; link(from, N.me); sfx.rope(); toast(o.name + ' sizi iplə çəkir'); }
  };
  N.hooks.seat = (k, name) => { const T = { joined: ' dağa gəldi', left: ' otaqdan çıxdı', lost: ' ilə əlaqə kəsildi' }; toast(k === 'again' ? 'Əlaqə kəsildi, yenidən qoşulur…' : name + T[k]); };
  const WHY = { full: 'Otaq doludur: ən çoxu 4 nəfər.', nohost: 'Bu kodla otaq tapılmadı. Kodu yoxlayın.', closed: 'Otağı quran çıxdı.', gone: 'Otaqla əlaqə kəsildi.', error: 'Qoşulmaq alınmadı. İnterneti yoxlayıb yenidən cəhd edin.', wait: 'Qoşulur…', nolib: 'Onlayn hissə yüklənmədi. İnterneti yoxlayın.', badcode: 'Kod 5 simvoldan ibarətdir.' };
  N.hooks.end = (w, was) => { seats(); env.cr = {}; if (was) { toast(WHY[w] + ' Tək davam edirsiniz.'); } else $('stat').textContent = WHY[w] || ''; };
  N.hooks.status = s => { $('stat').textContent = WHY[s] || ''; const b = s === 'wait'; $('bNew').disabled = $('bJoin').disabled = b; };
  function remote(dt) {
    const now = performance.now() / 1000 - 0.13; env.others = [];
    others.forEach(o => {
      if (!o || !o.n) return; const B = o.buf; while (B.length > 2 && B[1].r <= now) B.shift(); const a = B[0], b = B[1]; let x, y, z, f = a.f, fl = a.fl, vy = a.vy;
      if (b && now >= a.r) { const u = clamp((now - a.r) / Math.max(0.001, b.r - a.r), 0, 1); if (Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) > 12) { x = b.x; y = b.y; z = b.z; } else { x = a.x + (b.x - a.x) * u; y = a.y + (b.y - a.y) * u; z = a.z + (b.z - a.z) * u; } f = b.f; fl = b.fl; vy = b.vy; } else { const e = clamp(now - a.r, 0, 0.25); x = a.x + a.vx * e; y = a.y + (a.fl & 1 ? 0 : a.vy * e); z = a.z + a.vz * e; }
      const q = 1 / Math.max(dt, 0.004), k = 0.35; o.vx += (clamp((x - o.x) * q, -30, 30) - o.vx) * k; o.vz += (clamp((z - o.z) * q, -30, 30) - o.vz) * k; o.vy = vy; o.x = x; o.y = y; o.z = z; o.face = f; o.fl = fl; if (!(fl & 8)) env.others.push(o);
      o.body.root.visible = o.tag.visible = true; o.body.update({ x, y, z, vx: o.vx, vy, vz: o.vz, face: f, on: !!(fl & 1), stun: !!(fl & 4), rope: !!(fl & 8), push: !!(fl & 16), arm: !!(fl & 32) }, dt); o.tag.position.set(x, y + 2.25, z);
    });
  }

  /* ---------- düşərgə, zirvə, menyu ---------- */
  function spawn(no) { const c = no && W.camps[no - 1]; Object.assign(me, E.player(c ? c.x : W.start.x, c ? c.y + 0.05 : 0, c ? c.z : W.start.z)); me.ev = []; me.face = Math.PI; prev = { x: me.x, y: me.y, z: me.z }; peak = me.y; falling = 0; yaw = c ? 0.2 : 0.35; pitch = 0.3; dist = 5; }
  function label() { $('go').textContent = playing ? 'Oyuna qayıt' : sv.camp ? `${TNT_ord(sv.camp)} düşərgədən davam et` : 'Dırmanışa başla'; $('fresh').hidden = !playing && !sv.camp; $('snd').textContent = mute ? 'Səsi aç' : 'Səsi bağla'; }
  const TNT_ord = n => window.TNT && TNT.ord ? TNT.ord(n) : n + '-ci';
  function openMenu() { menuOpen = true; letGo(); if (document.pointerLockElement) document.exitPointerLock(); $('menu').hidden = false; $('hud').hidden = true; label(); }
  function start() { audio(); if (!playing) { playing = true; if (!sv.at) sv.at = Date.now(); save(); spawn(sv.camp); big('8848 m', sv.camp ? 'Düşərgədən davam edirsiniz' : 'Zirvə yuxarıdadır. Yol da ordadır.'); } menuOpen = false; $('menu').hidden = true; $('hud').hidden = false; last = performance.now(); if (document.activeElement) document.activeElement.blur(); if (!touch) try { const r = cv.requestPointerLock(); if (r && r.catch) r.catch(() => {}); } catch (e) { /* click later */ } }
  $('go').onclick = () => { if (!playing && !N.on && $('code').value.length === 5 && location.hash) $('bJoin').click(); else start(); }; $('bMenu').onclick = openMenu; $('bRoom').onclick = openMenu;
  let sure = 0; $('fresh').onclick = () => { if (!sure) { sure = setTimeout(() => { sure = 0; $('fresh').textContent = 'Aşağıdan yenidən başla'; }, 3500); $('fresh').textContent = 'Düşərgələr silinəcək. Əminsiniz? Yenə basın.'; return; } clearTimeout(sure); sure = 0; $('fresh').textContent = 'Aşağıdan yenidən başla'; fresh(); };
  function fresh() { sv.camp = 0; sv.at = Date.now(); sv.run = run0(); save(); done = false; playing = false; start(); }
  $('bCamp').onclick = () => { if (sv.camp) { spawn(sv.camp); $('bCamp').blur(); toast('Düşərgəyə qayıtdınız'); } };
  $('snd').onclick = () => { mute = !mute; store.set('himalay-mute', mute ? '1' : '0'); label(); };
  $('nm').value = store.get('himalay-name') || ''; $('nm').onchange = () => store.set('himalay-name', $('nm').value.trim());
  $('bNew').onclick = () => { audio(); N.create($('nm').value); }; $('bJoin').onclick = () => { audio(); N.join($('code').value, $('nm').value); }; $('rLeave').onclick = () => { N.leave(); seats(); env.cr = {}; toast('Otaqdan çıxdınız'); };
  $('code').addEventListener('keydown', e => { if (e.key === 'Enter') $('bJoin').click(); });
  $('copyL').onclick = async () => { const u = new URL('#' + N.code, location.href.split('?')[0].split('#')[0]).href; let ok = false; try { await navigator.clipboard.writeText(u); ok = true; } catch (e) { const i = document.createElement('input'); i.value = u; document.body.append(i); i.select(); try { ok = document.execCommand('copy'); } catch (x) { /* no */ } i.remove(); } toast(ok ? 'Link kopyalandı' : 'Link kopyalanmadı. Dostunuza kodu deyin: ' + N.code); };
  $('wStay').onclick = () => { $('win').hidden = true; menuOpen = false; start(); }; $('wNew').onclick = () => { $('win').hidden = true; fresh(); };
  /* Qaliblər: siyahını platforma hesablardan oxuyur */
  const getWins = () => { const f = window.parent !== window && window.parent.TNTWinners; return f ? f('himalay') : Promise.reject(new Error('platform')); };
  async function place(s) { const el = $('wR'); el.textContent = ''; try { const L = await getWins(), i = L.findIndex(x => x.me); if (i >= 0) el.textContent = L[i].sec < s - 0.05 ? `Ən yaxşı vaxtınız ${hms1(L[i].sec)}, qaliblər arasında ${TNT_ord(i + 1)} yer.` : `Bu, ən yaxşı vaxtınızdır. Qaliblər arasında ${TNT_ord(i + 1)} yer.`; } catch (e) { /* the list button shows the error */ } }
  let winsN = 0; async function showWins() {
    const n = ++winsN, ol = $('wL2'), st = $('wS'); $('wins').hidden = false; ol.textContent = ''; st.textContent = 'Yüklənir…'; $('wBack').focus();
    try { const L = await getWins(); if (n !== winsN) return; st.textContent = L.length ? '' : 'Zirvəyə hələ heç kim çatmayıb. Birinci siz olun.'; L.forEach((x, i) => { const li = document.createElement('li'), a = document.createElement('span'), b = document.createElement('span'), c = document.createElement('b'); a.textContent = i + 1 + '.'; b.textContent = x.name + (x.me ? ' (siz)' : ''); c.textContent = hms1(x.sec); if (x.me) li.className = 'me'; li.append(a, b, c); ol.append(li); }); }
    catch (e) { if (n === winsN) st.textContent = 'Siyahı yüklənmədi. İnterneti yoxlayıb yenidən açın.'; }
  }
  $('bWins').onclick = $('wWins').onclick = showWins; $('wBack').onclick = () => { winsN++; $('wins').hidden = true; };
  function summit() {
    done = true; sv.won++; const s = sv.run.time; sv.rec = sv.rec ? Math.min(sv.rec, s) : s; sv.best = 8848; $('wT').textContent = hms1(s); $('wF').textContent = sv.run.falls; $('wL').textContent = Math.round(sv.run.lost) + ' m';
    try { if (window.TNT) TNT.report('himalay', { result: 'win', mode: N.on && alive().length ? 'online' : 'bot', level: 2 }); } catch (e) { /* standalone */ }
    if (N.on) N.event({ k: 'win' }); sfx.win(); for (let i = 0; i < 5; i++) setTimeout(() => V.puff(me.x, me.y + 2, me.z, 16, 5, ['#2f6fc4', '#ffffff', '#cf3a2f', '#3f9a55', '#eec23a'][i]), i * 260);
    sv.camp = 0; sv.at = Date.now(); sv.run = run0(); save(); $('tim').textContent = hms1(s); place(s); big('Zirvə!', '8848 metr', 2600);
    setTimeout(() => { letGo(); $('win').hidden = false; menuOpen = true; $('hud').hidden = true; if (document.pointerLockElement) document.exitPointerLock(); }, 2700);
  }

  /* ---------- addım ---------- */
  function events() {
    for (const e of me.ev) {
      const [k, v] = e.split(':');
      if (k === 'jump') sfx.jump(); else if (k === 'bounce') { sfx.bounce(); hero.squash(); } else if (k === 'crumb') { sfx.crack(); V.puff(me.x, me.y, me.z, 6, 1.5); if (N.on) N.event({ k: 'cr', id: +v }); }
      else if (k === 'land') { sfx.land(+v); if (+v > 5) hero.squash(); if (+v > 9) V.puff(me.x, me.y + 0.1, me.z, Math.min(16, +v), 2.4); if (+v > 20) shake = 0.5; }
      else if (k === 'hit' || k === 'yak' || k === 'ball' || k === 'icicle' || k === 'pushed') { sfx.hit(); shake = 0.45; V.puff(me.x, me.y + 1, me.z, 10, 3); if (k === 'yak') toast('Yak yol vermir'); }
    }
    me.ev.length = 0;
  }
  function tick() {
    prev.x = me.x; prev.y = me.y; prev.z = me.z; t += DT; if (me.rope) { const o = others[me.rope.from]; if (o) { me.rope.x = o.x; me.rope.y = o.y; me.rope.z = o.z; } }
    E.step(W, me, menuOpen ? { x: 0, z: 0 } : inp, t, DT, env); inp.hit = false; if (!done) sv.run.time += DT; if (me.ev.length) events();
    if (me.on && me.gb !== -4) {
      const lost = (peak - me.y) * 15; if (lost > 90 && me.stun < 0.2 || lost > 90 && me.y <= 0) { if (!done) { sv.run.falls++; sv.run.lost += lost; } big('−' + Math.round(lost) + ' m', OUCH[Math.floor(Math.random() * OUCH.length)], 3200); peak = me.y; save(); } else if (lost < 90) peak = Math.max(peak, me.y);
      if (me.y * 15 > bestLive && !done) { bestLive = me.y * 15; }
      const c = W.camps.find(q => q.b === me.gb); if (c && c.no > sv.camp && !done) { sv.camp = c.no; sv.at = Date.now(); sv.best = Math.round(bestLive); save(); sfx.camp(); big(TNT_ord(c.no) + ' düşərgə', c.m + ' m. Hündürlük saxlanıldı.', 3600); if (N.on) N.event({ k: 'camp' }); }
      if (me.gb === W.summit.id && !done) summit();
      const z = W.zones.indexOf(W.zoneAt(me.y)); if (z > zone) { if (zone >= 0) big(W.zones[z].n, m15(W.zones[z].y) + ' m', 2600); zone = z; }
    }
    if (armed > 0) { armed -= DT; fire(); } pushCd -= DT; ropeCd -= DT; pushA -= DT;
  }
  let sendT = 0, hudT = 0, liveT = 0, slow = 0, frames = 0, fsum = 0; const v3 = { x: 0, y: 0, z: 0 }, cq = { x: 0, y: 0, z: 0 };
  function frame(now) {
    requestAnimationFrame(frame); const dt = Math.min(0.1, Math.max(0.001, (now - last) / 1000)); last = now; const run = playing && (!menuOpen || N.on);
    if (N.on && N.clock) { const d = N.clock() - t - acc; if (Math.abs(d) > 0.3) t += d; else t += d * Math.min(1, dt * 1.5) * 0.5; }
    read(); if (run) { acc += dt; let n = 0; while (acc >= DT && n++ < 14) { tick(); acc -= DT; } if (n >= 14) acc = 0; } else if (!playing) { t += dt; acc = 0; }
    remote(dt); const u = clamp(acc / DT, 0, 1), jump = Math.hypot(me.x - prev.x, me.y - prev.y, me.z - prev.z) > 3; v3.x = jump ? me.x : prev.x + (me.x - prev.x) * u; v3.y = jump ? me.y : prev.y + (me.y - prev.y) * u; v3.z = jump ? me.z : prev.z + (me.z - prev.z) * u;
    hero.root.visible = playing; hero.update({ x: v3.x, y: v3.y, z: v3.z, vx: me.vx, vy: me.vy, vz: me.vz, face: me.face, on: me.on || me.coy > 0.04, stun: me.stun > 0, rope: !!me.rope, push: pushA > 0, arm: armed > 0 }, dt);
    links.forEach(l => { l.t -= dt; }); while (links.length && links[0].t <= 0) links.shift(); for (let i = 0; i < 4; i++) { const l = links[i], a = l && at(l.a), b = l && at(l.b); V.rope(i, a && b ? { x: a.x, y: a.y + 1.3, z: a.z } : null, b && { x: b.x, y: b.y + 1.5, z: b.z }); }
    camera(dt); const w = E.wind(W, me.y, t); V.draw({ t: t - DT + acc, dt, me: playing ? { x: v3.x, y: v3.y, z: v3.z, rope: me.rope } : { x: V.cam.position.x, y: V.cam.position.y, z: V.cam.position.z, rope: 1 }, cr: env.cr, saved: sv.camp, wind: w });
    const g = $('gust'); g.className = !run || menuOpen ? '' : w.a ? (w.dir * Math.cos(yaw) > 0 ? 'r' : 'l') : w.warn ? 'warn' : '';
    if (AC) { const k = clamp(me.y / TOP, 0, 1), v = mute ? 0 : (playing ? 0.03 + k * 0.09 : 0.04) + (w.a ? 0.35 : w.warn ? 0.12 : 0) + clamp(-me.vy / 40, 0, 1) * 0.35; windG.gain.setTargetAtTime(v, AC.currentTime, 0.15); AC.wf.frequency.setTargetAtTime(420 + (w.a ? 500 : 0) + clamp(-me.vy, 0, 40) * 14, AC.currentTime, 0.2); }
    sendT -= dt; if (N.on && playing && sendT <= 0) { sendT = 0.066; const r = v => Math.round(v * 100) / 100; N.state([r(me.x), r(me.y), r(me.z), r(me.vx), r(me.vy), r(me.vz), r(me.face), (me.on ? 1 : 0) | (me.stun > 0 ? 4 : 0) | (me.rope ? 8 : 0) | (pushA > 0 ? 16 : 0) | (armed > 0 ? 32 : 0), r(t)]); }
    hudT -= dt; if (hudT <= 0 && playing) hud();
    if (!document.hidden && playing) { frames++; fsum += dt; if (frames >= 90) { if (fsum / frames > 0.026) { if (++slow > 1) { V.lower(); slow = 0; } } else slow = 0; frames = fsum = 0; } }
  }
  function hud() {
    hudT = 0.1; if (!done) { $('tim').textContent = hms(Math.floor(sv.run.time)); if (sv.run.time - liveT > 2 || sv.run.time < liveT) { liveT = sv.run.time; live(); } } $('altN').textContent = m15(me.y); $('altB').textContent = 'Rekord ' + Math.round(Math.max(bestLive, sv.best)) + ' m'; $('barF').style.height = clamp(me.y / TOP, 0, 1) * 100 + '%'; alive().forEach(o => { o.dot.style.bottom = clamp(o.y / TOP, 0, 1) * 100 + '%'; });
    const c = sv.camp && W.camps[sv.camp - 1]; $('bCamp').hidden = !(c && me.on && me.y < c.y - 6 && !done); if (c) $('bCamp').textContent = `Düşərgəyə qayıt (${c.m} m)`; $('aPush').classList.toggle('cd', pushCd > 0); $('aRope').classList.toggle('cd', ropeCd > 0); $('aRope').classList.toggle('arm', armed > 0);
    if (menuOpen) N.seats.forEach((s, i) => { const el = $('sm' + i), o = at(i); if (s && el && o) el.textContent = m15(o.y) + ' m'; });
  }
  function camera(dt) {
    const c = V.cam; if (!playing) { const a = t * 0.05, y = 60 + Math.sin(a) * 30; c.position.set(Math.sin(a * 1.3) * 26 + 6, y, E.wall(0, y) + 44); c.lookAt(-12, y + 26, E.wall(0, y + 26)); c.updateMatrixWorld(); return; }
    look -= dt; const sp = Math.hypot(me.vx, me.vz); if (touch && look < 0 && stick.id !== null && sp > 3 && me.on) { const d = Math.atan2(Math.sin(Math.atan2(-me.vx, -me.vz) - yaw), Math.cos(Math.atan2(-me.vx, -me.vz) - yaw)); if (Math.abs(d) < 2) yaw += d * dt * 0.7; }
    const k = Math.min(1, dt * 16); cq.x += (v3.x - cq.x) * k; cq.z += (v3.z - cq.z) * k; cq.y += (v3.y - cq.y) * Math.min(1, dt * (me.vy < -12 ? 30 : 11)); if (Math.hypot(cq.x - v3.x, cq.y - v3.y, cq.z - v3.z) > 5) { cq.x = v3.x; cq.y = v3.y; cq.z = v3.z; }
    const tx = cq.x, ty = cq.y + 1.55, tz = cq.z, cp = Math.cos(pitch), dx = Math.sin(yaw) * cp, dy = Math.sin(pitch), dz = Math.cos(yaw) * cp, f = V.free(tx, ty, tz, dx, dy, dz, wheelD * (innerWidth < innerHeight ? 1.2 : 1), t); dist = f < dist ? f : dist + (f - dist) * Math.min(1, dt * 4);
    shake = Math.max(0, shake - dt); const s = shake * 0.25; c.position.set(tx + dx * dist + (Math.random() - 0.5) * s, ty + dy * dist + (Math.random() - 0.5) * s, tz + dz * dist); c.lookAt(tx, ty, tz); hero.root.visible = dist > 1.1; c.updateMatrixWorld();
  }
  W.zones.slice(1).forEach(z => { const s = document.createElement('s'); s.style.bottom = z.y / TOP * 100 + '%'; $('bar').append(s); });
  addEventListener('resize', V.size); addEventListener('orientationchange', () => setTimeout(V.size, 250));
  addEventListener('pagehide', () => { if (playing) { sv.best = Math.round(Math.max(sv.best, bestLive)); save(); } });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { letGo(); if (playing) { sv.best = Math.round(Math.max(sv.best, bestLive)); save(); } if (AC) AC.suspend(); } else { last = performance.now(); if (AC) AC.resume(); } });
  addEventListener('storage', e => { if (e.key === SV && !playing) { sv = resume(); label(); } });
  const code = (location.hash.match(/^#([A-Za-z0-9]{5})$/) || [])[1]; if (code) { $('code').value = code.toUpperCase(); $('lead').textContent = `Dostunuz sizi ${code.toUpperCase()} otağına çağırır.`; }
  label(); if (code) $('go').textContent = 'Dostunuza qoşul'; $('menu').hidden = false; $('load').hidden = true; requestAnimationFrame(frame);
  if (location.hostname === 'localhost') window.__H = { E, W, V, me, env, others, inp, keys, spawn, start, get t() { return t; }, get sv() { return sv; }, get playing() { return playing; }, setYaw(y, p) { yaw = y; pitch = p; look = 9; } };
})();
