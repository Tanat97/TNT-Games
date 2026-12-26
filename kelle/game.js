/* KƏLLƏ TOPU — matçın gedişi, idarəetmə, menyular və onlayn oyun.
   Onlayn: otaq sahibi matçı hesablayır, 20 dəfə/san vəziyyəti göndərir. Qonaq öz düymələrini nömrələyib göndərir və
   gələn vəziyyətin üstündə hələ cavabı gəlməmiş düymələri yenidən hesablayır, ona görə öz oyunçusu gecikmir. */
(function () {
  'use strict';
  const K = window.KT, N = window.Net, S2 = window.Scene, X = window.Sfx, { PH, CHARS, POWERS, clamp } = K, $ = id => document.getElementById(id), now = () => performance.now() / 1000;
  const TOUCH = matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints > 0 && innerWidth < 1100; document.body.classList.toggle('touch', TOUCH);
  const ICON = [
    '<path d="M12 2v20M3.3 7l17.4 10M20.7 7L3.3 17M9 3.5l3 3 3-3M9 20.5l3-3 3 3"/>', '<circle cx="12" cy="12" r="5"/><path d="M12 1.5v3M12 19.5v3M1.5 12h3M19.5 12h3M4.6 4.6l2 2M17.4 17.4l2 2M19.4 4.6l-2 2M6.6 17.4l-2 2"/>',
    '<path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-2 1-3.500 2-4.500 0 2 1 3 2 3C10 8 10 5 12 2z"/>', '<path d="M3 5h18v14H3zM3 12h18M9 5v7M15 12v7"/>', '<path d="M4 21V8h16v13M9 5l3-3 3 3M12 2v9"/>',
    '<path d="M5 3v9a7 7 0 0 0 14 0V3h-4.500v9a2.500 2.500 0 0 1-5 0V3zM5 7h4.500M14.500 7H19"/>', '<path d="M4 4l6 6M10 5v5H5M20 20l-6-6M14 19v-5h5"/>', '<path d="M2 9h12a3 3 0 1 0-3-3M2 13h17a3 3 0 1 1-3 3M2 17h8a2.500 2.500 0 1 1-2.500 2.500"/>'];
  const icon = i => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[i]}</svg>`;
  const load = () => { let o = {}; try { o = JSON.parse(localStorage.getItem('kelle-set')) || {}; } catch (e) { /* first visit */ } const p = Array.isArray(o.pw) ? [...new Set(o.pw.filter(v => Number.isInteger(v) && POWERS[v]))].slice(0, 3) : []; [0, 2, 3].forEach(v => { if (p.length < 3 && !p.includes(v)) p.push(v); }); return { ch: CHARS[o.ch] ? o.ch : 0, pw: p, dur: [60, 90, 180].includes(o.dur) ? o.dur : 90 }; };
  const set = load(), save = () => { try { localStorage.setItem('kelle-set', JSON.stringify(set)); } catch (e) { /* blocked */ } };
  const G = { mode: 'menu', S: null, me: 0, level: 1, bots: [], names: ['', ''], paused: false, acc: 0, reported: false, again: [false, false], loads: [null, null], wait: 0, over: false };
  const demoCfg = () => ({ dur: 9999, ch: [Math.random() * 8 | 0, Math.random() * 8 | 0], pw: [[0, 1, 2], [3, 4, 7]] });
  function myName() { try { const m = window.parent !== window && parent.TNTMe && parent.TNTMe(); if (m && m.nick) return m.nick; } catch (e) { /* standalone */ } try { return localStorage.getItem('kelle-name') || 'Siz'; } catch (e) { return 'Siz'; } }
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ---------- mövqelər: addımlar arasında hamar göstərmək ---------- */
  let prev = null; const err = { bx: 0, by: 0, px: [0, 0], py: [0, 0] };
  const snapPose = S => ({ bx: S.b.x, by: S.b.y, ba: S.b.a, px: [S.p[0].x, S.p[1].x], py: [S.p[0].y, S.p[1].y] });
  function pose(a) {
    const c = snapPose(G.S), p = prev || c, mix = (u, v) => Math.abs(v - u) > 200 ? v : u + (v - u) * a;
    return { bx: mix(p.bx, c.bx) + err.bx, by: Math.max(K.R, mix(p.by, c.by) + err.by), ba: mix(p.ba, c.ba), px: [0, 1].map(i => mix(p.px[i], c.px[i]) + err.px[i]), py: [0, 1].map(i => Math.max(0, mix(p.py[i], c.py[i]) + err.py[i])) };
  }

  /* ---------- düymələr ---------- */
  const keys = {}, ptr = new Map(); let tapBits = 0;
  const KEY = { ArrowLeft: 1, KeyA: 1, ArrowRight: 2, KeyD: 2, ArrowUp: 4, KeyW: 4, Space: 4, KeyX: 8, KeyJ: 8, KeyC: 16, KeyK: 16, Digit1: 32, Digit2: 64, Digit3: 128, Numpad1: 32, Numpad2: 64, Numpad3: 128 };
  const live = () => G.mode === 'bot' || G.mode === 'net';
  /* Basılıb dərhal buraxılan düymə də bir addım sayılsın deyə tapBits saxlanılır. Ekran çevrilibsə, sağ-sol dəyişir. */
  function bits() { let b = tapBits; tapBits = 0; if (!G.paused && $('pause').hidden) { Object.values(keys).forEach(v => { b |= v; }); ptr.forEach(v => { b |= v; }); } else b = 0; if ((b & 3) === 3) b &= ~3; if (G.me === 1) b = b & ~3 | (b & 1 ? 2 : 0) | (b & 2 ? 1 : 0); return b; }
  addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT' || !live() || e.ctrlKey || e.metaKey || e.altKey) return; if (e.code === 'Escape') { if (!e.repeat) pause($('pause').hidden); return; }
    if (!$('pause').hidden || !$('end').hidden) return; const k = KEY[e.code]; if (k) { e.preventDefault(); if (!e.repeat) { keys[e.code] = k; tapBits |= k; } }
  });
  addEventListener('keyup', e => { delete keys[e.code]; }); addEventListener('blur', drop);
  function drop() { Object.keys(keys).forEach(k => delete keys[k]); ptr.clear(); lit(); }
  /* Barmaq: ən yaxın düymə tutulur, kənara bir az çıxsa da işləyir */
  let rects = []; function measure() { rects = [...document.querySelectorAll('#padL button,#padR button')].map(el => { const r = el.getBoundingClientRect(); return { el, b: +el.dataset.b, l: r.left, r: r.right, t: r.top, d: r.bottom, w: r.width }; }).filter(r => r.w); }
  function at(x, y, slop) { let best = 0, bd = slop; rects.forEach(q => { const d = Math.hypot(Math.max(q.l - x, 0, x - q.r), Math.max(q.t - y, 0, y - q.d)); if (d < bd) { bd = d; best = q.b; } }); return best; }
  function lit() { let b = 0; ptr.forEach(v => { b |= v; }); rects.forEach(q => q.el.classList.toggle('on', !!(b & q.b))); }
  addEventListener('pointerdown', e => { X.wake(); if (!live() || e.pointerType === 'mouse' && !TOUCH || !$('pause').hidden || !$('end').hidden || e.target.closest('#bMenu,#pw')) return; const b = at(e.clientX, e.clientY, 26); if (b) { e.preventDefault(); ptr.set(e.pointerId, b); tapBits |= b; lit(); } });
  addEventListener('pointermove', e => { const o = ptr.get(e.pointerId); if (o === undefined) return; const b = at(e.clientX, e.clientY, 60), n = o & 3 ? (b & 3 ? b : o) : b && !(b & 3) ? b : o; if (n !== o) { ptr.set(e.pointerId, n); tapBits |= n; lit(); } });
  ['pointerup', 'pointercancel'].forEach(k => addEventListener(k, e => { if (ptr.delete(e.pointerId)) lit(); }));
  document.addEventListener('contextmenu', e => { if (e.target.tagName !== 'INPUT') e.preventDefault(); }); document.addEventListener('touchmove', e => { if (live() && $('pause').hidden && $('end').hidden) e.preventDefault(); }, { passive: false });
  $('pw').addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (b && live()) { e.preventDefault(); X.wake(); tapBits |= K.POW[+b.dataset.i]; } });

  /* ---------- yazılar ---------- */
  let bigT = 0, toastT = 0;
  function big(a, b, ms) { const el = $('big'); el.firstElementChild.textContent = a; el.lastElementChild.textContent = b || ''; el.classList.add('on'); clearTimeout(bigT); bigT = setTimeout(() => el.classList.remove('on'), ms || 900); }
  function toast(t) { if (!t) return; $('toast').textContent = t; $('toast').classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => $('toast').classList.remove('on'), 3000); }
  const say = {};
  function txt(id, v) { if (say[id] !== v) { say[id] = v; $(id).textContent = v; } }
  function board() { const m = G.me; [0, 1].forEach(j => { const i = j ? 1 - m : m; txt('n' + j, G.names[i]); $('s' + j).className = 'c' + i; }); }
  function hud() {
    const S = G.S, m = G.me; txt('s0', S.sc[m]); txt('s1', S.sc[1 - m]); const t = Math.ceil(S.left / K.HZ); txt('clk', (t / 60 | 0) + ':' + String(t % 60).padStart(2, '0')); $('clk').classList.toggle('hot', !!S.gold || t <= 10);
    const p = S.p[m]; pwEl.forEach((el, k) => { const id = S.cfg.pw[m][k], P = POWERS[id], act = p.f[id] > 0; el.classList.toggle('ok', p.en >= P.cost && !act); el.classList.toggle('act', act); const f = Math.round((act ? p.f[id] / (P.sec * K.HZ) : Math.min(1, p.en / P.cost)) * 40) / 40; if (el._f !== f) { el._f = f; el.style.setProperty('--f', f); } });
  }
  let pwEl = [];
  function hudInit() { const L = G.S.cfg.pw[G.me]; $('pw').innerHTML = L.map((id, k) => `<button data-i="${k}" aria-label="${POWERS[id].name}" title="${POWERS[id].name}">${icon(id)}<kbd>${k + 1}</kbd></button>`).join(''); pwEl = [...$('pw').children]; board(); hud(); }

  /* ---------- hadisələr: səs, effekt, yazı ---------- */
  function onEvent(e) {
    const S = G.S; if (G.mode === 'menu') { if (e.k !== 'pow') S2.fx(e, S, x => x); return; }
    X.play(e, G.me); S2.fx(e, S, x => G.me ? K.W - x : x);
    if (e.k === 'tick') big(String(e.n), S.gold ? 'Qızıl qol: ilk qol matçı bitirir' : '', 700);
    else if (e.k === 'whistle') big('Başla!', '', 600);
    else if (e.k === 'goal') big('QOL!', e.own ? 'Öz qapısına: ' + G.names[1 - e.i] : G.names[e.i], 1700);
    else if (e.k === 'gold') big('Qızıl qol', 'Heç-heçə. İlk qol matçı bitirir', 1600);
    else if (e.k === 'pow' && e.i !== G.me) toast(G.names[e.i] + ': ' + POWERS[e.id].name);
    else if (e.k === 'over') setTimeout(() => { if (G.S === S || G.S && G.S.ph === PH.OVER) finish(); }, 1500);
  }

  /* ---------- matç ---------- */
  function begin(mode, cfg, me) {
    G.mode = mode; G.me = me; G.S = K.make(cfg); G.paused = false; G.over = false; G.acc = 0; G.reported = false; G.again = [false, false]; prev = null; Object.assign(err, { bx: 0, by: 0, px: [0, 0], py: [0, 0] });
    q = []; qLow = []; lastIn = 0; ack = 0; pend = []; unsent = []; seq = 0; sentBits = -1; snapN = 0; heard = now(); stalled = false; evs = [];
    S2.clear(); $('menu').hidden = $('end').hidden = $('pause').hidden = true; $('hud').hidden = false; $('ping').hidden = mode !== 'net'; hudInit(); measure(); drop(); X.ambient(true); if (document.activeElement) document.activeElement.blur(); big('3', '', 700);
  }
  function startBot(level) {
    let c = Math.random() * 7 | 0; if (c >= set.ch) c++; G.level = level; G.names = [myName(), CHARS[c].name]; const pw = [0, 1, 2, 3, 4, 5, 6, 7].sort(() => Math.random() - 0.5).slice(0, 3); G.bots = [null, K.Bot(1, level)]; begin('bot', { dur: set.dur, ch: [set.ch, c], pw: [set.pw.slice(), pw] }, 0);
  }
  function report(result) { if (G.reported) return; G.reported = true; try { if (window.TNT) TNT.report('kelle', { result, mode: G.mode === 'net' ? 'online' : 'bot', level: G.mode === 'net' ? 1 : G.level }); } catch (e) { /* standalone */ } }
  function finish(note) {
    if (G.over || !live()) return; G.over = true; const S = G.S, m = G.me, a = S.sc[m], b = S.sc[1 - m], r = note ? 'win' : a > b ? 'win' : a < b ? 'loss' : 'draw'; report(r); drop();
    $('eT').textContent = { win: 'Qalib gəldiniz!', loss: 'Məğlub oldunuz', draw: 'Heç-heçə' }[r]; $('eS').innerHTML = `<span>${esc(G.names[m])}</span><b>${a} : ${b}</b><span>${esc(G.names[1 - m])}</span>`; $('eL').textContent = note || (S.gold && r !== 'draw' ? 'Matçı qızıl qol həll etdi.' : ''); $('eL').hidden = !$('eL').textContent;
    $('eGo').hidden = G.mode === 'net' && !N.on || !!note; $('eGo').textContent = G.again[1 - m] ? 'Razıyam, yenidən' : 'Yenidən oyna'; $('pause').hidden = true; $('end').hidden = false; if (!$('eGo').hidden) $('eGo').focus({ preventScroll: true });
  }

  /* ---------- onlayn: otaq sahibi ---------- */
  let q = [], qLow = [], lastIn = 0, ack = 0, snapN = 0, heard = 0, stalled = false, evs = [];
  function guestBits() {                                           // qonağın növbədəki düymələri; növbə uzananda sıxılır
    if (!q.length) { qLow.push(0); if (qLow.length > 60) qLow.shift(); return lastIn & 31; }
    qLow.push(q.length); if (qLow.length > 60) qLow.shift(); let x = q.shift(), b = x[1]; ack = x[0];
    const low = qLow.length >= 60 ? Math.min(...qLow) : 0; let n = q.length > 12 ? q.length - 4 : low > 2 ? 1 : 0; if (low > 2) qLow = [];
    while (n-- > 0 && q.length) { x = q.shift(); ack = x[0]; b = b & 252 | x[1]; } lastIn = x[1]; return b;
  }
  /* ---------- onlayn: qonaq ---------- */
  let pend = [], unsent = [], seq = 0, sentBits = -1, sinceSend = 0;
  function send(force) { if (!unsent.length || !force && unsent.length < 3) return; const L = unsent.slice(0, 80); if (N.state([L[0][0]].concat(L.map(x => x[1])))) unsent = unsent.slice(L.length); }
  function onSnap(a) {
    if (a.length !== K.SIZE + 1) return; const old = G.S, was = snapPose(old), S = K.unpack(a.slice(1), old.cfg); if (S.t < G.snapT) return; G.snapT = S.t; heard = now(); const done = a[0]; pend = pend.filter(x => x[0] > done);
    S.pred = true; const foe = S.p[0].pv; pend.forEach(x => K.step(S, foe & 31, x[1], null)); G.S = S; const c = snapPose(S);
    const fix = (o, n, e, lim) => { const d = o - n + e; return Math.abs(d) > lim ? 0 : d; };
    err.bx = fix(was.bx, c.bx, err.bx, 260); err.by = fix(was.by, c.by, err.by, 260); if (!err.bx || !err.by) S2.jump(); [0, 1].forEach(i => { err.px[i] = fix(was.px[i], c.px[i], err.px[i], 240); err.py[i] = fix(was.py[i], c.py[i], err.py[i], 200); }); if (prev) { const d = { bx: c.bx - was.bx, by: c.by - was.by, px: [0, 1].map(i => c.px[i] - was.px[i]), py: [0, 1].map(i => c.py[i] - was.py[i]) }; prev.bx += d.bx; prev.by += d.by; [0, 1].forEach(i => { prev.px[i] += d.px[i]; prev.py[i] += d.py[i]; }); }
  }
  /* Qonaqda yalnız öz hərəkətlərinin səsi dərhal gəlir, qalan hər şeyi otaq sahibi elan edir */
  const OWN = { jump: 1, swing: 1, kick: 1, land: 1 }, SHARE = ['goal', 'gold', 'over', 'whistle', 'tick', 'last', 'pow', 'foul', 'burn', 'post', 'wall', 'kick', 'swing'];

  function tick() {
    const S = G.S; if (G.mode === 'net' && !N.host) {
      if (pend.length > 90) { send(true); return; } prev = snapPose(S); const b = S.ph === PH.OVER ? 0 : bits(), ev = []; pend.push([++seq, b]); unsent.push([seq, b]); send(b !== sentBits); sentBits = b; K.step(S, S.p[0].pv & 31, b, ev);
      ev.forEach(e => { if (OWN[e.k] && e.i === 1 || e.k === 'ground' || e.k === 'head') onEvent(e); }); return;
    }
    prev = snapPose(S); const ev = []; let a, b;
    if (G.mode === 'menu') { a = G.bots[0](S); b = G.bots[1](S); } else { a = bits(); b = G.mode === 'net' ? guestBits() : G.bots[1](S); }
    K.step(S, a, b, ev); ev.forEach(onEvent);
    if (G.mode === 'net') { ev.forEach(e => { if (SHARE.includes(e.k) && !(e.i === 1 && OWN[e.k])) evs.push(e); }); if (evs.length) { N.event({ k: 'ev', L: evs.slice(0, 20) }); evs = []; } if (++snapN >= 3) { snapN = 0; N.state([ack].concat(K.pack(S))); } }
  }
  function step(dt) {
    if (!G.S || G.paused) return; const net = G.mode === 'net';
    if (net && !G.over && G.S.ph !== PH.OVER) {                    // rəqibdən xəbər yoxdursa, matç dayanır
      const quiet = now() - heard; if (quiet > 1.6 !== stalled) { stalled = !stalled; if (stalled) big('Gözləyin', 'Rəqiblə əlaqə zəifdir', 60000); else big('Davam edirik', '', 800); } if (stalled) { if (!N.host) send(true); if (quiet > 30) finish('Rəqib oyuna qayıtmadı.'); return; }
    }
    G.acc = Math.min(G.acc + dt, net ? 0.5 : 0.12); while (G.acc >= K.DT) { G.acc -= K.DT; tick(); }
    const k = Math.exp(-dt * 11); err.bx *= k; err.by *= k; [0, 1].forEach(i => { err.px[i] *= k; err.py[i] *= k; });
  }
  let last = 0, fr = 0, ft = 0, pingT = 0, heroT = 9;
  function loop(ms) {
    requestAnimationFrame(loop); const dt = Math.min(0.5, (ms - last) / 1000 || 0.016), vd = Math.min(dt, 0.05); last = ms; step(dt);
    if (G.S) S2.render(G.paused ? 0 : vd, G.S, pose(G.paused ? 1 : clamp(G.acc / K.DT, 0, 1)), { me: G.me, live: live() }); if (live()) { hud(); pingT -= dt; if (pingT <= 0) { pingT = 1; if (G.mode === 'net') { $('ping').textContent = N.host ? '' : N.ping + ' ms'; $('ping').classList.toggle('bad', N.ping > 160); } } } else if (!$('menu').hidden) { heroT += vd; S2.hero($('hero'), set.ch, N.on && !N.host ? 1 : 0, heroT); if (heroT > 40) heroT = 0.4; }
    fr++; ft += dt; if (ft > 2.5) { if (!document.hidden && live() && fr / ft < 42) S2.slow(TOUCH); fr = 0; ft = 0; }
  }
  /* Tab gizli olanda onlayn matç dayanmır */
  let hid = 0; setInterval(() => { if (document.hidden && G.mode === 'net') { const t = now(); if (hid) { let d = Math.min(1.5, t - hid); while (d > 0) { step(Math.min(d, 0.1)); d -= 0.1; } } hid = t; } else hid = 0; }, 200);
  document.addEventListener('visibilitychange', () => { last = performance.now(); if (document.hidden) { drop(); if (G.mode === 'bot' && !G.over && G.S.ph !== PH.OVER) pause(true); } });

  /* ---------- onlayn: otaq və mesajlar ---------- */
  const okLoad = m => ({ ch: CHARS[m.ch] ? m.ch | 0 : 0, pw: Array.isArray(m.pw) && m.pw.length === 3 && new Set(m.pw).size === 3 && m.pw.every(v => Number.isInteger(v) && POWERS[v]) ? m.pw.slice() : [0, 2, 3] });
  const myLoad = () => ({ k: 'load', ch: set.ch, pw: set.pw });
  let goT = 0;
  function hostStart() { clearTimeout(goT); goT = setTimeout(() => { if (!N.host || !N.seats[1] || !G.loads[1] || G.mode === 'net' && !G.over) return; const g = G.loads[1], cfg = { dur: set.dur, ch: [set.ch, g.ch], pw: [set.pw.slice(), g.pw] }; N.event({ k: 'go', cfg }); netBegin(cfg); }, 900); }
  function netBegin(cfg) { G.names = [0, 1].map(i => N.seats[i] ? N.seats[i].name : 'Rəqib'); G.snapT = -1; G.fresh = false; begin('net', cfg, N.me); }
  N.hooks.state = (i, a) => {
    if (G.mode !== 'net' || !G.S) return; if (!N.host) { if (i === 0) onSnap(a); return; }
    heard = now(); let s = a[0]; for (let k = 1; k < a.length; k++, s++) { const top = q.length ? q[q.length - 1][0] : ack; if (s > top && Number.isInteger(a[k])) q.push([s, a[k] & 255]); } if (q.length > 240) q = q.slice(-60);
  };
  N.hooks.event = (m, i) => {
    if (!m || i === N.me) return;
    if (m.k === 'load' && N.host) { G.loads[1] = okLoad(m); if (G.mode !== 'net' || G.over && G.fresh) hostStart(); return; }
    if (m.k === 'go' && !N.host && m.cfg && Array.isArray(m.cfg.ch) && Array.isArray(m.cfg.pw)) { const a = [0, 1].map(n => okLoad({ ch: m.cfg.ch[n], pw: m.cfg.pw[n] })); return netBegin({ dur: [60, 90, 180].includes(m.cfg.dur) ? m.cfg.dur : 90, ch: a.map(x => x.ch), pw: a.map(x => x.pw) }); }
    if (m.k === 'sync' && !N.host && m.cfg) { if (G.mode !== 'net') { const a = [0, 1].map(n => okLoad({ ch: m.cfg.ch[n], pw: m.cfg.pw[n] })); netBegin({ dur: +m.cfg.dur || 90, ch: a.map(x => x.ch), pw: a.map(x => x.pw) }); } G.snapT = -1; heard = now(); pend = []; unsent = []; return; }   // köhnə düymələr artıq lazım deyil
    if (m.k === 'again') { G.again[i] = true; if (m.ld) G.loads[i] = okLoad(m.ld); if (G.again[N.me]) { if (N.host) hostStart(); } else { toast(N.seats[i] ? N.seats[i].name + ' yenidən oynamaq istəyir' : ''); $('eGo').textContent = 'Razıyam, yenidən'; } return; }
    if (m.k === 'ev' && G.mode === 'net' && !N.host && Array.isArray(m.L)) m.L.slice(0, 20).forEach(e => { if (!e || !SHARE.includes(e.k) || e.i != null && e.i !== 0 && e.i !== 1 || e.k === 'pow' && !POWERS[e.id]) return; if (e.k === 'goal') G.S.last = e.i; onEvent(e); });
  };
  N.hooks.room = fresh => {
    if (fresh) { G.loads = [null, null]; try { if (window.TNT) TNT.room('#' + N.code); } catch (e) { /* standalone */ } $('stat').textContent = ''; roomView(); if (!N.host) N.event(myLoad()); }
    if (G.mode === 'net') { [0, 1].forEach(i => { if (N.seats[i]) G.names[i] = N.seats[i].name; }); board(); } else roomView();
  };
  function roomView() { $('setup').hidden = N.on; $('room').hidden = !N.on; if (!N.on) return; $('codeBig').textContent = N.code; const f = N.seats[1 - N.me]; $('rText').textContent = f ? f.name + ' buradadır, matç indi başlayır.' : 'Linki və ya kodu dostunuza göndərin. O qoşulan kimi matç başlayır.'; }
  N.hooks.seat = (what, name) => {
    if (what === 'joined' && N.host) {
      const k = N.seats[1].key, same = k === G.mate; G.mate = k; G.fresh = !same; if (G.mode === 'net' && !G.over && same) return resume();
      if (G.mode === 'net' && !G.over) finish('Rəqib oyuna qayıtmadı.'); toast(name + ' qoşuldu'); X.play({ k: 'tick' });
    } else if (what === 'back' && N.host && G.mode === 'net' && !G.over) resume();
    else if (what === 'left' || what === 'lost') { if (what === 'left') G.mate = null; G.loads[1] = N.host ? null : G.loads[1]; G.again = [false, false]; if (what === 'left' || G.over || G.mode !== 'net') { toast(name + ' oyundan çıxdı'); gone(); } }
  };
  /* Rəqib həmin matça qayıtdı: düymə nömrələri sıfırdan qəbul edilir */
  function resume() { q = []; ack = 0; lastIn = 0; setTimeout(() => N.event({ k: 'sync', cfg: G.S.cfg }), 60); }
  function gone() { if (G.mode !== 'net') { roomView(); return; } if (G.over) { $('eGo').hidden = true; return; } if (G.S.ph === PH.OVER) return finish(); if (G.S.sc[0] + G.S.sc[1] || G.S.left < (G.S.cfg.dur - 10) * K.HZ) finish('Rəqib matçı yarımçıq tərk etdi.'); else openMenu(); $('big').classList.remove('on'); }
  N.hooks.status = s => { $('stat').textContent = { wait: 'Qoşulur…', nolib: 'Onlayn hissə yüklənmədi. İnterneti yoxlayın.', error: 'Otaq açılmadı. Bir az sonra yenidən yoxlayın.', badcode: 'Otaq kodu 5 işarədən ibarətdir.' }[s] || ''; };
  N.hooks.end = (why, was) => {
    const t = { nohost: 'Bu otaq tapılmadı. Kodu yoxlayın.', full: 'Otaq doludur: artıq iki nəfər oynayır.', closed: 'Rəqib otağı bağladı.', gone: 'Otaqla əlaqə kəsildi.', error: 'Qoşulmaq alınmadı. Yenidən yoxlayın.' }[why] || '';
    if (was && G.mode === 'net') { if (why === 'closed' || G.over) { gone(); toast(t); if (G.mode === 'menu') { roomView(); $('stat').textContent = t; } return; } } openMenu(); $('stat').textContent = t;
  };

  /* ---------- menyu ---------- */
  function openMenu() {
    G.mode = 'menu'; G.me = 0; G.over = false; G.paused = false; G.S = K.make(demoCfg()); G.S.pt = 1; G.bots = [K.Bot(0, 1), K.Bot(1, 1)]; prev = null; Object.assign(err, { bx: 0, by: 0, px: [0, 0], py: [0, 0] }); S2.clear(); X.ambient(false); $('hud').hidden = $('pause').hidden = $('end').hidden = true; $('menu').hidden = false; $('big').classList.remove('on'); roomView(); drop();
  }
  function pause(v) { if (!live() || G.over || G.S.ph === PH.OVER) return; drop(); G.paused = v && G.mode === 'bot'; $('pause').hidden = !v; $('pLead').textContent = G.mode === 'net' ? 'Onlayn matç dayanmır. Çıxsanız, qələbə rəqibə yazılacaq.' : 'Matç dayandırılıb.'; if (v) $('pGo').focus({ preventScroll: true }); }
  function paintMenu() {
    const C = CHARS[set.ch]; $('cName').textContent = C.name; [C.sp, C.ju, C.ki].forEach((v, i) => { const el = $('cStat').querySelectorAll('i')[i]; el.style.width = clamp((v - 0.88) / 0.24 * 100, 12, 100) + '%'; }); $('dur').querySelectorAll('button').forEach(b => { const on = +b.dataset.v === set.dur; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    $('pGrid').querySelectorAll('button').forEach(b => { const on = set.pw.includes(+b.dataset.i); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); $('pCnt').textContent = `(${set.pw.length} / 3 seçilib)`; $('snd').textContent = $('pSnd').textContent = X.on ? 'Səs: açıq' : 'Səs: bağlı';
  }
  $('pGrid').innerHTML = POWERS.map((p, i) => `<button data-i="${i}">${icon(i)}${p.name}</button>`).join(''); $('pInfo').textContent = 'Yenisini seçəndə ən əvvəl seçdiyiniz çıxır.';
  /* Həmişə tam 3 güc seçili qalır: yenisi ən köhnəni əvəz edir */
  $('pGrid').onclick = e => { const b = e.target.closest('button'); if (!b) return; const i = +b.dataset.i; if (!set.pw.includes(i)) { set.pw.shift(); set.pw.push(i); } $('pInfo').textContent = POWERS[i].name + ': ' + POWERS[i].text; changed(); };
  function changed() { save(); paintMenu(); if (N.on && !N.host) N.event(myLoad()); }
  const turn = d => { set.ch = (set.ch + d + CHARS.length) % CHARS.length; heroT = 0; changed(); }; $('cPrev').onclick = () => turn(-1); $('cNext').onclick = () => turn(1);
  $('dur').onclick = e => { const b = e.target.closest('button'); if (b) { set.dur = +b.dataset.v; changed(); } };
  $('lv').onclick = e => { const b = e.target.closest('button'); if (b) { X.wake(); startBot(+b.dataset.v); } };
  $('bNew').onclick = () => { X.wake(); N.create(myName()); }; $('bJoin').onclick = () => { X.wake(); N.join($('code').value, myName()); }; $('code').onkeydown = e => { if (e.key === 'Enter') $('bJoin').click(); };
  $('rLeave').onclick = () => { N.leave(); openMenu(); };
  $('copyL').onclick = async () => { const u = new URL('#' + N.code, location.href.split('?')[0].split('#')[0]).href; let ok = false; try { await navigator.clipboard.writeText(u); ok = true; } catch (e) { const i = document.createElement('input'); i.value = u; document.body.append(i); i.select(); try { ok = document.execCommand('copy'); } catch (x) { /* no */ } i.remove(); } toast(ok ? 'Link kopyalandı' : 'Link kopyalanmadı. Kodu göndərin: ' + N.code); };
  $('snd').onclick = $('pSnd').onclick = () => { X.wake(); X.set(!X.on); paintMenu(); };
  $('bMenu').onclick = () => pause(true); $('pGo').onclick = () => pause(false);
  $('pOut').onclick = () => { if (G.mode === 'net' && (G.S.sc[0] + G.S.sc[1] || G.S.left < (G.S.cfg.dur - 10) * K.HZ)) report('loss'); if (N.on) N.leave(); openMenu(); };
  $('eGo').onclick = () => { if (G.mode !== 'net') return startBot(G.level); G.again[G.me] = true; N.event({ k: 'again', ld: { ch: set.ch, pw: set.pw } }); $('eGo').textContent = 'Rəqib gözlənilir…'; if (N.host && G.again[1]) hostStart(); };
  $('eOut').onclick = () => { if (N.on) N.leave(); openMenu(); };

  /* ---------- başlanğıc ---------- */
  let rz = 0; const relay = () => { S2.layout(TOUCH); measure(); }; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(relay, 60); });
  function boot() { S2.init($('cv')); relay(); paintMenu(); openMenu(); requestAnimationFrame(loop); const c = (location.hash.match(/^#([A-Za-z0-9]{5})$/) || [])[1]; if (c) { $('code').value = c.toUpperCase(); N.join(c, myName()); } }
  window.KTGame = { G, set, startBot, step, bits, err, get net() { return { q: q.length, pend: pend.length, unsent: unsent.length, seq, ack }; } };
  (document.fonts && document.fonts.load ? Promise.race([document.fonts.load('italic 900 36px Rubik', 'KƏLLƏ TOPU'), new Promise(r => setTimeout(r, 1500))]).catch(() => {}) : Promise.resolve()).then(boot);
})();
