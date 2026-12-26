/* STOLÜSTÜ TENNİS — oyunun gedişi: idarəetmə, servis, ralli, bot, onlayn, səs və ekran yazıları */
(function () {
  'use strict';
  const { HL, HW, TH, R, G: GR, DT, clamp, lerp } = TT, $ = id => document.getElementById(id), S = Scene3, N = Net;
  const TOUCH = matchMedia('(pointer:coarse)').matches; if (TOUCH) document.body.classList.add('touch');
  const store = { get: (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* blocked */ } } };
  const myName = () => { try { const m = parent.TNTMe && parent.TNTMe(); if (m && m.nick) return m.nick; } catch (e) { /* standalone */ } return store.get('tennis-name', '') || 'Siz'; };

  /* ---------- səs ---------- */
  const Snd = (() => {
    let c = null, out, nb, on = store.get('tennis-snd', '1') === '1';
    const wake = () => { if (!c) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; c = new A(); out = c.createGain(); out.gain.value = on ? 0.8 : 0; out.connect(c.destination); nb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = nb; s.loop = true; f.type = 'lowpass'; f.frequency.value = 420; g.gain.value = 0.014; s.connect(f).connect(g).connect(out); s.start(); } if (c.state === 'suspended') c.resume(); };
    const pan = x => { if (!c.createStereoPanner) return out; const p = c.createStereoPanner(); p.pan.value = clamp(x || 0, -0.8, 0.8); p.connect(out); return p; };
    const tone = (f0, f1, len, vol, x, type) => { if (!c) return; const t = c.currentTime, o = c.createOscillator(), g = c.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + len); o.connect(g).connect(pan(x)); o.start(t); o.stop(t + len); };
    const hiss = (f, q, len, vol, x, at) => { if (!c) return; const t = c.currentTime + (at || 0), s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = nb; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + len); s.connect(b).connect(g).connect(pan(x)); s.start(t, Math.random()); s.stop(t + len); };
    return {
      wake, get on() { return on; }, set(v) { on = v; store.set('tennis-snd', v ? '1' : '0'); if (out) out.gain.value = v ? 0.8 : 0; },
      hit(p, x, d) { tone(1050 + p * 260, 620, 0.055, 0.42 * d, x, 'triangle'); hiss(1900, 1.2, 0.035, 0.5 * d * (0.6 + p), x); if (p > 0.6) tone(240, 120, 0.09, 0.28 * d, x); },
      table(v, x, d) { const k = clamp(v / 4, 0.25, 1) * d; tone(1780, 1250, 0.045, 0.34 * k, x); hiss(3300, 2, 0.022, 0.4 * k, x); tone(310, 210, 0.07, 0.12 * k, x); },
      floor(v, x) { const k = clamp(v / 4, 0.1, 0.8); tone(1250, 800, 0.05, 0.2 * k, x); }, net(x) { hiss(700, 0.8, 0.12, 0.4, x); tone(180, 90, 0.12, 0.2, x); }, cord(x) { hiss(2400, 3, 0.05, 0.35, x); tone(520, 380, 0.08, 0.16, x); },
      step() { hiss(900, 0.7, 0.06, 0.05, 0); }, squeak() { tone(1900, 2500, 0.07, 0.025, 0, 'triangle'); },
      clap(k) { if (!c) return; for (let i = 0; i < 46 * k; i++) hiss(900 + Math.random() * 1600, 1.4, 0.05, 0.05 + Math.random() * 0.05, Math.random() * 1.6 - 0.8, Math.pow(Math.random(), 1.4) * 1.9 * k); }, beep() { tone(880, 880, 0.12, 0.12, 0); }
    };
  })();

  /* ---------- vəziyyət ---------- */
  const G = { mode: 'menu', me: 0, M: null, R: null, b: null, phase: 'idle', t: 0, k: 0, plan: null, rn: 0, level: 1, best: +store.get('tennis-best', 3) || 3, names: ['', ''], bot: null, paused: false, stat: null, acc: 0, ring: store.get('tennis-ring', '1') === '1' };
  const home = () => ({ x: 0.25, y: 1.0, z: HL + 0.25, tilt: 0, hold: 0, ox: 0, oy: 0, oz: 0 });
  const P = [home(), home()];                     // hər oyunçunun raketi, öz tərəfinin koordinatlarında
  const inp = { x: 0.25, y: 1.0, hist: [], keys: {}, id: null, px: 0, py: 0, flickAt: -9 };
  const sgn = s => s ? -1 : 1, toW = (s, p) => [p.x * sgn(s), p.y, p.z * sgn(s)], other = s => 1 - s;
  const now = () => performance.now() / 1000;
  const mine = () => G.mode === 'bot' || G.mode === 'net';

  /* ---------- ekran yazıları ---------- */
  let bigT = 0, toastT = 0, spdT = 0;
  function big(a, b, ms) { const e = $('big'); e.children[0].textContent = a; e.children[1].textContent = b || ''; e.classList.add('on'); clearTimeout(bigT); bigT = setTimeout(() => e.classList.remove('on'), ms || 1500); }
  function toast(s) { const e = $('toast'); e.textContent = s; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 2600); }
  let hintNow = null; function hint(s) { if (s !== hintNow) { hintNow = s; $('hint').textContent = s || ''; } }
  function speed(v, kind) { const e = $('spd'); e.textContent = Math.round(v * 3.6) + ' km/saat' + (kind ? ', ' + kind : ''); e.classList.add('on'); clearTimeout(spdT); spdT = setTimeout(() => e.classList.remove('on'), 1300); }
  function board() {
    const M = G.M; if (!M) return; const sv = TT.server(M), rows = $('sb').querySelectorAll('.r'), ord = [other(G.me), G.me], pt = TT.pointFor(M);
    ord.forEach((s, i) => { const r = rows[i]; r.className = 'r' + (s === sv ? ' srv' : '') + (pt && pt.who === s ? ' up' : ''); r.children[1].textContent = G.names[s]; r.children[2].textContent = M.best > 1 ? M.games[s] : ''; r.children[3].textContent = M.pts[s]; });
    const t = $('tag'); t.hidden = !(pt || M.exp); t.textContent = pt ? (pt.match ? 'Matç topu' : 'Oyun topu') : 'Sürətləndirmə sistemi';
    S.score({ n: ord.map(s => G.names[s]), g: ord.map(s => M.games[s]), p: ord.map(s => M.pts[s]) });
  }

  /* ---------- matç ---------- */
  function begin(mode, me, first, best) {
    G.mode = mode; G.me = me; G.M = TT.Match(best, first); G.rn = 0; G.paused = false; G.stat = { long: 0, fast: 0 }; P[0] = home(); P[1] = home(); inp.x = 0.25; inp.y = 1; inp.hist = [];
    S.view(me); S.flip(false); ['menu', 'pause', 'end'].forEach(i => { $(i).hidden = true; }); $('hud').hidden = false; document.body.classList.add('play'); $('ping').hidden = mode !== 'net'; board(); ready(1.1);
    big(TT.server(G.M) === me ? 'Servis sizindir' : 'Servis rəqibindir', '', 1500);
  }
  function startBot(level) { Snd.wake(); G.level = level; G.bot = TT.Bot(level); G.names = [myName(), 'Bot (' + ['asan', 'orta', 'çətin'][level] + ')']; begin('bot', 0, Math.random() < 0.5 ? 0 : 1, G.best); }
  function ready(wait) { const sv = TT.server(G.M); G.phase = 'ready'; G.t = 0; G.wait = wait || 0.7; G.sv = sv; G.b = null; G.plan = null; G.R = TT.Rally(sv); G.rn++; G.idle = 0; G.arm = 0; G.sent = false; if (G.bot) G.bot.next = null; board(); }
  function toss(s, msg) {
    if (G.phase !== 'ready' || s !== G.sv) return; const p = msg ? msg.p : palm(s), v = msg ? msg.v : [0.08 * sgn(s), 3.25, -0.04 * sgn(s)];
    G.phase = 'toss'; G.t = 0; G.b = TT.ball(p, v, [0, 0, 0]); G.k = 0; G.arm = 0; Snd.step();
    if (G.mode === 'net' && !msg) { N.event({ k: 'toss', r: G.rn, p, v, at: N.clock ? N.clock() : 0 }); }
    if (msg) forward(msg.at);
  }
  const pv = new THREE.Vector3(); function palm(s) { const r = S.rigs[s]; r.palm(pv); return [pv.x * sgn(s), pv.y, pv.z * sgn(s)]; }
  function forward(at) { const c = N.clock ? N.clock() : 0; let n = clamp(Math.round((c - at) / DT), 0, 72); while (n-- > 0) sim(); }

  /* Zərbə: top yeni sürətlə uçur, qarşı tərəf üçün plan qurulur */
  function strike(s, p, r, serve, remote) {
    const old = G.b; G.b = TT.ball(p, r.v, r.w); if (serve) G.R = TT.Rally(s); if (remote) { G.R.done = false; if (old) { G.blend = [old.x - p[0], old.y - p[1], old.z - p[2]]; } }
    TT.struck(G.R, s); if (G.M.exp && !serve) { /* 13-cü qaytarış: judge landed olanda yoxlanılır */ }
    G.phase = 'rally'; G.k = 0; G.plan = TT.plan(G.b, other(s), serve ? null : false); G.late = 0;
    const L = P[s], sp = Math.hypot(...r.v), pw = r.power || 0.3, side = sgn(s); L.ox = p[0] * side - L.x; L.oy = p[1] - L.y; L.oz = p[2] * side - L.z; S.rigs[s].hit(pw, r.w[0] * side > 20 ? -1 : 1); if (s === G.me) S.cam.k = 0.6 + pw;
    Snd.hit(pw, p[0], s === G.me ? 1 : 0.6); G.stat.long = Math.max(G.stat.long, G.R.strokes); G.seen = null;
    if (s === G.me) { const w = r.w[0] * -side; G.stat.fast = Math.max(G.stat.fast, sp); speed(sp, r.smash ? 'smeş' : w > 110 ? 'topspin' : w < -90 ? 'kəsmə' : ''); }
    if (G.mode === 'net' && !remote) N.event({ k: 'hit', r: G.rn, n: G.R.strokes, s: serve ? 1 : 0, p, v: r.v, w: r.w, pw, sm: r.smash ? 1 : 0, at: N.clock ? N.clock() : 0 });
    if (G.mode === 'bot' && s === G.me && G.plan) G.bot.think(G.plan, sp, 1, P[0].x);
    if (G.mode === 'bot' && s !== G.me) G.bot.next = null;
  }

  /* Oyunçunun raket sürəti: son 0.12 saniyədəki ən sürətli çəkiş */
  function flick() {
    const h = inp.hist, t = now(); let bx = 0, by = 0, bv = 0;
    for (let i = h.length - 1; i > 0 && t - h[i].t < 0.13; i--) { let j = i; while (j > 0 && h[i].t - h[j].t < 0.03) j--; const d = h[i].t - h[j].t; if (d < 0.012) continue; const x = (h[i].x - h[j].x) / d, y = (h[i].y - h[j].y) / d, v = Math.hypot(x, y); if (v > bv && v < 40) { bv = v; bx = x; by = y; } }
    return { x: bx, y: by, v: bv };
  }
  function intent(f) {
    const pw = clamp((f.v - 0.6) / 7, 0, 1); if (f.v < 0.7) return { power: 0.1, top: 0.12, aim: 0, soft: true };
    const flat = Math.abs(f.y) < Math.abs(f.x) * 0.4; return { power: pw, top: flat ? 0.3 : clamp(f.y / 2.8, -1, 1), aim: clamp(f.x / 3, -1, 1) };
  }
  function sweep(x, y) { const h = inp.hist, t = now(); let d = Math.hypot(P[G.me].x - x, P[G.me].y - y); for (let i = h.length - 1; i >= 0 && t - h[i].t < 0.15; i--) { d = Math.min(d, Math.hypot(h[i].x - x, h[i].y - y)); if (i && h[i].t - h[i - 1].t < 0.1) { const a = h[i - 1], b = h[i], ux = b.x - a.x, uy = b.y - a.y, q = ux * ux + uy * uy; if (q > 1e-9) { const k = clamp(((x - a.x) * ux + (y - a.y) * uy) / q, 0, 1); d = Math.min(d, Math.hypot(a.x + ux * k - x, a.y + uy * k - y)); } } } return d; }
  const REACH = () => (G.mode === 'net' ? 0.19 : [0.24, 0.2, 0.17][G.level]) + (TOUCH ? 0.03 : 0);
  function tryHit() {
    const s = G.me, b = G.b, side = sgn(s), n = G.plan.n; if (G.k < n - 8 || G.k > n + 24 || !G.R.landed || G.R.done) return; if (b.y < TH - 0.12) return;
    const rc = REACH(), d = sweep(b.x * side, b.y); if (d > rc) return; const f = flick(); if (f.v < 1.1 && G.k < n + 5) return;
    const o = intent(f); o.off = clamp((d - 0.05) / (rc - 0.05), 0, 1) * 0.85; if (o.soft) o.aim = clamp(-b.x * side * 0.35, -0.3, 0.3); o.aim *= side;
    strike(s, [b.x, b.y, b.z], TT.shot(s, [b.x, b.y, b.z], b, o));
  }
  function serveNow(f) {
    const s = G.me, b = G.b, side = sgn(s), o = f ? intent(f) : { power: 0.25, top: 0.15, aim: 0 }, p = [b.x, b.y, b.z];
    const r = TT.serve(s, p, { power: o.power, top: o.top, side: o.aim, aim: o.aim * 0.52 * side }) || { v: [0, -1, -4.4 * side], w: [0, 0, 0] }; r.power = o.power; strike(s, p, r, true);
  }

  /* Bir fizika addımı */
  function sim() {
    const b = G.b; if (!b) return; const ev = TT.step(b); G.k++;
    if (ev) {
      const x = b.x; if (ev.t === 'table') Snd.table(ev.v, x, 1); else if (ev.t === 'floor') Snd.floor(ev.v, x); else if (ev.t === 'net') { Snd.net(x); S.netHit(b.x, 0.03); } else if (ev.t === 'cord') { Snd.cord(x); S.netHit(b.x, 0.014); }
      if (ev.t === 'cord' && G.phase === 'rally' && G.R.hit >= 0) G.replan = true;
    }
    if (G.phase !== 'rally' && G.phase !== 'toss') return;
    const was = G.R.landed, j = TT.judge(G.R, ev, b); if (G.replan) { G.replan = false; G.plan = TT.plan(b, other(G.R.hit), G.R.strokes === 1 ? null : G.R.landed); if (G.plan) G.plan.n += G.k; if (G.mode === 'bot' && G.plan && G.R.hit === G.me) { G.bot.think(Object.assign({}, G.plan, { n: G.plan.n - G.k }), 5, 1, P[0].x); G.bot.next.wait *= 0.5; } }
    if (!was && G.R.landed && G.M.exp && G.R.hit !== G.R.srv && G.R.returns >= 13) { G.R.done = true; return rule({ w: G.R.hit, why: 'exp' }); }
    if (j) rule(j);
  }
  /* Qərarı topu gözləyən tərəf verir: onlayn oyunda yalnız onun sözü keçir */
  function rule(j) {
    if (G.mode === 'net') { const boss = G.R.hit < 0 ? G.R.srv : other(G.R.hit); if (boss !== G.me) return; N.event({ k: 'pt', r: G.rn, w: j.w, y: j.why, c: G.M.clock }); }
    finish(j);
  }
  function finish(j) {
    if (G.phase === 'dead' || G.phase === 'over') return; const M = G.M, w = j.w, I = w === G.me; G.phase = 'dead'; G.t = 0; G.wait = 1.5; G.plan = null; if (G.bot) G.bot.next = null;
    const why = { net: 'Top torda qaldı', out: 'Top masadan kənara düşdü', twice: 'Top masada iki dəfə sıçradı', serve: 'Səhv servis', own: 'Top vuranın öz tərəfinə düşdü', exp: '13 düzgün qaytarış', miss: G.R.hit < 0 ? 'Atılan top vurulmadı' : I ? 'Rəqib topa çatmadı' : 'Topa çatmadınız' }[j.why] || '';
    if (w < 0) { big('Let', 'Top tora toxundu, servis təkrarlanır', 1400); return; }
    const o = TT.award(M, w); board(); S.rigs[w].happy = 1; const long = G.R.strokes > 7; S.cheer(o.match ? 3 : o.game ? 2 : long ? 1.4 : 0.6); Snd.clap(o.match ? 2 : o.game ? 1.5 : long ? 1.1 : 0.5);
    if (o.match) { G.phase = 'over'; G.t = 0; big(I ? 'Matç sizindir' : 'Matç rəqibindir', why, 2400); done(I); return; }
    if (o.game) { G.wait = 3; const h = M.hist[M.hist.length - 1]; big(I ? 'Oyun sizindir' : 'Oyun rəqibindir', h[G.me] + ' : ' + h[other(G.me)] + '. Tərəflər dəyişir', 2600); }
    else if (o.swap) { G.wait = 2.4; big('Tərəflər dəyişir', 'Son oyunda 5 xal', 2000); }
    else if (o.expedite) { G.wait = 2.6; big('Sürətləndirmə sistemi', 'Servis hər xalda dəyişir', 2300); }
    else big(I ? 'Xal sizindir' : 'Xal rəqibindir', why, 1300);
    G.swap = !!o.swap;
  }
  let endT = 0;
  function done(I, left) {
    const M = G.M; if (G.reported) return; G.reported = true; try { if (window.TNT) TNT.report('tennis', { result: I ? 'win' : 'loss', mode: G.mode === 'net' ? 'online' : 'bot', level: G.mode === 'net' ? 1 : G.level }); } catch (e) { /* standalone */ }
    clearTimeout(endT); endT = setTimeout(() => {
      $('eT').textContent = I ? 'Qələbə' : 'Məğlubiyyət'; $('eL').textContent = left || (I ? 'Matçı ' : 'Rəqib matçı ') + Math.max(...M.games) + ' : ' + Math.min(...M.games) + (I ? ' hesabı ilə uddunuz.' : ' hesabı ilə uddu.');
      const t = $('eS'); t.textContent = ''; [G.me, other(G.me)].forEach(s => { const r = t.insertRow(); r.insertCell().textContent = G.names[s]; M.hist.forEach(h => { const c = r.insertCell(); c.textContent = h[s]; if (h[s] > h[other(s)]) c.className = 'w'; }); });
      $('eR').textContent = G.stat.long + ' zərbə'; $('eV').textContent = Math.round(G.stat.fast * 3.6) + ' km/saat'; $('eGo').textContent = 'Yenidən oyna'; $('eGo').disabled = !!left && G.mode === 'net' && !N.seats[other(G.me)]; $('eGo').hidden = $('eGo').disabled; $('end').hidden = false; document.body.classList.remove('play'); hint('');
    }, left ? 300 : 2300);
  }

  /* ---------- hər kadr ---------- */
  function frame(dt) {
    const s = G.me, L = P[s], F = P[other(s)], side = sgn(s);
    /* klaviatura */
    const K = inp.keys, kx = (K.r ? 1 : 0) - (K.l ? 1 : 0), ky = (K.u ? 1 : 0) - (K.d ? 1 : 0); if (kx || ky) { inp.x = clamp(inp.x + kx * 2.5 * dt, -1.25, 1.25); inp.y = clamp(inp.y + ky * 2.5 * dt, 0.72, 1.62); }
    if (!G.paused) { inp.hist.push({ t: now(), x: inp.x, y: inp.y }); while (inp.hist.length > 90) inp.hist.shift(); }
    if (G.paused) return;
    G.t += dt; if (G.M && (G.phase === 'rally' || G.phase === 'ready' || G.phase === 'toss' || G.phase === 'dead')) G.M.clock += dt;
    const sv = G.sv, isv = sv === s;
    if (G.phase === 'ready') {
      hint(isv ? (G.t > G.wait ? (TOUCH ? 'Topu atmaq üçün ekrana toxunun' : 'Topu atmaq üçün klikləyin') : '') : ''); if (G.t > G.wait && isv) { G.idle += dt; if (G.idle > 20) { G.auto = true; toss(s); } }
      if (G.mode === 'bot' && !isv && G.t > G.wait + 0.5) toss(sv);
    } else if (G.phase === 'toss') {
      if (isv) {
        hint('Top düşəndə raketi yuxarı, aşağı və ya yana çəkin'); const b = G.b, f = flick(); if (f.v > 1.5) { G.arm = 0.34; if (!G.af || f.v > G.af.v) G.af = f; } G.arm -= dt; if (G.click) { G.click = false; G.arm = 0.6; G.af = G.af || null; }
        if (b.vy < -0.3 && b.y < TH + 0.42 && b.y > TH + 0.05 && (G.arm > 0 || (G.auto || G.mode === 'bot' && G.level === 0) && b.y < TH + 0.13)) { const q = f.v > 1.5 ? f : G.af; G.auto = false; G.af = null; serveNow(q); }
      } else if (G.mode === 'bot' && G.b.vy < 0 && G.b.y < TH + 0.24) { const o = G.bot.serve(), p = [G.b.x, G.b.y, G.b.z], r = TT.serve(1, p, o); if (o.fault) { r.v[1] -= 0.9; r.v[2] *= 1.15; } r.power = o.power; strike(1, p, r, true); }
    } else hint(G.phase === 'wait' ? 'Rəqibin əlaqəsi kəsildi, gözləyirik' : '');
    if (G.phase !== 'toss') { G.af = null; G.click = false; }
    /* fizika */
    G.acc = Math.min(G.acc + dt, 1.5); while (G.acc >= DT) {
      G.acc -= DT; if (!G.b) continue; const b0 = G.b; sim(); if (G.b !== b0) continue;
      if (G.phase === 'rally' && G.plan && !G.R.done) { const to = other(G.R.hit); if (to === G.me) tryHit(); else if (G.mode === 'bot' && G.k === G.plan.n && G.R.landed && G.bot.next) { const B = G.bot, n = B.next, b = G.b; if (Math.hypot(-B.x - b.x, B.y - b.y) < 0.21) strike(1, [b.x, b.y, b.z], TT.shot(1, [b.x, b.y, b.z], b, n.o)); } }
      if (G.mode === 'bot') G.bot.move(DT);
    }
    if (G.phase === 'dead' && G.t > G.wait) { if (G.swap) { G.swap = false; S.flip(G.M.flip); } ready(); }
    /* raketlər */
    const pl = G.plan && G.R && other(G.R.hit) === s ? G.plan : null; let tz = HL + 0.25; const kf = 1 - Math.exp(-dt * 34);
    L.x += (inp.x - L.x) * kf; L.y += (inp.y - L.y) * kf; if (pl) { const left = (pl.n - G.k) * DT; tz = pl.z * side; if (left < 0.02 && G.b) tz = clamp(G.b.z * side, 0.6, HL + 0.75); const m = Math.hypot(pl.x * side - L.x, pl.y - L.y); if (left < 0.12 && left > -0.08 && m < REACH() * 1.1) { L.ox += (pl.x * side - L.x - L.ox) * 0.25; L.oy += (pl.y - L.y - L.oy) * 0.25; } }
    L.z += (tz - L.z) * (1 - Math.exp(-dt * (pl ? 11 : 6)));
    const f = flick(); L.tilt = clamp(f.y / 4, -0.7, 0.8); L.hold = (G.phase === 'ready' || G.phase === 'toss' && G.t < 0.1) && isv ? 1 : 0;
    if (G.mode === 'bot') { const B = G.bot; F.x = B.x; F.y = B.y; F.z = B.z; F.hold = (G.phase === 'ready' || G.phase === 'toss' && G.t < 0.1) && !isv ? 1 : 0; F.tilt = B.next ? B.next.o.top * 0.5 : 0; }
    else if (G.mode === 'net' && F.r) { const k = 1 - Math.exp(-dt * 16); F.x += (F.r[0] - F.x) * k; F.y += (F.r[1] - F.y) * k; F.z += (F.r[2] - F.z) * k; F.tilt = F.r[3]; F.hold = F.r[4]; }
    [L, F].forEach(p => { const k = Math.exp(-dt * 11); p.ox *= k; p.oy *= k; p.oz *= k; });
  }
  const look = { x: 0, y: 1, z: 0 };
  function draw(dt) {
    const menu = G.mode === 'menu', s = G.me;
    [0, 1].forEach(i => { const p = P[i], r = S.rigs[i], b = G.b; r.update(dt, { x: p.x + p.ox, y: p.y + p.oy, z: p.z + p.oz, tilt: p.tilt, hold: p.hold, hx: p.x - 0.31, hy: TH + 0.2, hz: HL + 0.2, look: b ? { x: b.x * sgn(i), y: b.y, z: b.z * sgn(i) } : { x: 0, y: 1.4, z: -2 } }); });
    let b = G.b; if (!b && (G.phase === 'ready') && G.M) { const p = palm(G.sv); b = { x: p[0], y: p[1], z: p[2], vx: 0, vy: 0, vz: 0, wx: 0, wy: 0, wz: 0, held: true }; }
    if (b && G.blend) { const q = G.blend, k = Math.exp(-dt * 22); q[0] *= k; q[1] *= k; q[2] *= k; if (Math.hypot(...q) < 0.004) G.blend = null; else b = Object.assign({}, b, { x: b.x + q[0], y: b.y + q[1], z: b.z + q[2] }); }
    S.ball(b || {}, dt, !!b && !menu); const pl = G.plan && G.R && !G.R.done && other(G.R.hit) === s && G.ring && !(G.mode === 'bot' && G.level === 2) ? G.plan : null; S.mark(pl, pl ? (pl.n - G.k) * DT : 0);
    const lk = b ? { x: b.x * sgn(s), y: b.y, z: b.z * sgn(s) } : { x: 0, y: 1, z: 0 }; look.x = lk.x; look.y = lk.y; look.z = lk.z; S.render(dt, { menu, look, rx: P[s].x, serve: G.phase === 'ready' && G.sv === s });
  }
  let lastT = 0, slow = 0, fr = 0, sendT = 0, pingT = 0;
  function tick(dt) { if (mine()) frame(dt); net(dt); }
  function loop(t) { requestAnimationFrame(loop); const dt = Math.min(0.1, (t - lastT) / 1000 || 0.016); lastT = t; tick(dt); draw(dt); fr++; slow += dt; if (slow > 2.5) { const fps = fr / slow; if (!document.hidden && G.mode !== 'menu') { if (fps < 42 && (S.q || 1) > 0.55) S.q = (S.q || 1) * 0.84; } fr = 0; slow = 0; } }
  /* Tab gizlidirsə, onlayn oyun dayanmır */
  let hidAt = 0; setInterval(() => { if (document.hidden) { const t = now(); if (G.mode === 'net' && hidAt) { let d = Math.min(1.5, t - hidAt); while (d > 0) { tick(Math.min(d, 0.05)); d -= 0.05; } } hidAt = t; } else hidAt = 0; }, 250);
  document.addEventListener('visibilitychange', () => { if (document.hidden && G.mode === 'bot' && G.phase !== 'over') pause(true); });

  /* ---------- idarəetmə ---------- */
  const cv = $('cv');
  const map = e => { const nx = e.clientX / innerWidth * 2 - 1, ny = 1 - e.clientY / innerHeight * 2; inp.x = clamp(nx * 1.3, -1.25, 1.25); inp.y = clamp(1.13 + ny * 0.68, 0.72, 1.62); };
  function press() { Snd.wake(); if (G.paused || !mine()) return; if (G.phase === 'ready' && G.sv === G.me && G.t > G.wait) toss(G.me); else if (G.phase === 'toss' && G.sv === G.me && G.t > 0.12) G.click = true; }
  cv.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') map(e); else if (inp.id === null || e.isPrimary) { inp.id = e.pointerId; inp.px = e.clientX; inp.py = e.clientY; } try { cv.setPointerCapture(e.pointerId); } catch (x) { /* synthetic */ } press(); });
  cv.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') return map(e); if (e.pointerId !== inp.id) return; const u = Math.min(innerWidth, innerHeight); inp.x = clamp(inp.x + (e.clientX - inp.px) / u * 2.6, -1.25, 1.25); inp.y = clamp(inp.y - (e.clientY - inp.py) / u * 2.1, 0.72, 1.62); inp.px = e.clientX; inp.py = e.clientY; });
  ['pointerup', 'pointercancel'].forEach(k => cv.addEventListener(k, e => { if (e.pointerId === inp.id) inp.id = null; }));
  cv.addEventListener('contextmenu', e => e.preventDefault());
  const KEY = { KeyW: 'u', ArrowUp: 'u', KeyS: 'd', ArrowDown: 'd', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r' };
  addEventListener('keydown', e => { if (e.target.tagName === 'INPUT' || !mine()) return; if (e.code === 'Escape') { if (!e.repeat) pause(!G.menuOpen); return; } if (G.menuOpen) return; const k = KEY[e.code]; if (k) { inp.keys[k] = true; e.preventDefault(); } if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) press(); } });
  addEventListener('keyup', e => { const k = KEY[e.code]; if (k) inp.keys[k] = false; }); addEventListener('blur', () => { inp.keys = {}; });

  /* ---------- onlayn ---------- */
  const num = (a, n, lim) => Array.isArray(a) && a.length === n && a.every(v => typeof v === 'number' && isFinite(v) && Math.abs(v) <= lim);
  function net(dt) {
    if (!N.on) return; sendT -= dt; if (sendT <= 0 && G.mode === 'net') { sendT = 0.05; const p = P[G.me], r = v => Math.round(v * 1000) / 1000; N.state([r(p.x + p.ox), r(p.y + p.oy), r(p.z + p.oz), r(p.tilt), p.hold, 0]); }
    pingT -= dt; if (pingT <= 0) { pingT = 1; $('ping').textContent = N.host ? '' : N.ping + ' ms'; }
    if (G.phase === 'wait' && G.mode === 'net') { G.lost += dt; if (G.lost > 30) { G.phase = 'over'; done(true, 'Rəqib oyuna qayıtmadı.'); } }
  }
  const snap = () => { const M = G.M; return { best: M.best, first: M.first, pts: M.pts, games: M.games, hist: M.hist, flip: M.flip, mid: M.mid, exp: M.exp, expSrv: M.expSrv, expAt: M.expAt, over: M.over, clock: M.clock }; };
  function hostStart() { if (!N.host || !N.seats[1]) return; const first = Math.random() < 0.5 ? 0 : 1; G.reported = false; N.event({ k: 'go', first, best: G.best }); netBegin(first, G.best); }
  function netBegin(first, best) { G.reported = false; clearTimeout(endT); G.bot = null; G.again = [false, false]; G.names = [0, 1].map(i => N.seats[i] ? N.seats[i].name : 'Rəqib'); begin('net', N.me, first, best); }
  N.hooks.state = (i, a) => { if (i !== other(G.me) || !num(a, 6, 5)) return; P[i].r = a; };
  N.hooks.event = (m, i) => {
    if (!m || i === N.me) return; const foe = other(G.me);
    if (m.k === 'go' && !N.host) return netBegin(m.first ? 1 : 0, [1, 3, 5].includes(m.best) ? m.best : 3);
    if (m.k === 'sync' && !N.host && m.M && num(m.M.pts, 2, 99) && num(m.M.games, 2, 5)) { if (G.mode !== 'net') netBegin(0, 3); Object.assign(G.M, m.M, { hist: (m.M.hist || []).filter(h => num(h, 2, 99)) }); S.flip(G.M.flip); G.rn = m.r - 1; G.phase = 'dead'; ready(1); big('Davam edirik', '', 1200); return; }
    if (m.k === 'again') { G.again[i] = true; if (G.again[0] && G.again[1]) { if (N.host) hostStart(); } else toast(G.names[i] + ' yenidən oynamaq istəyir'); return; }
    if (G.mode !== 'net') return;
    if (m.k === 'toss' && m.r === G.rn && G.sv === foe && num(m.p, 3, 6) && num(m.v, 3, 8)) { if (G.phase === 'dead') ready(); return toss(foe, { p: m.p, v: m.v, at: +m.at || 0 }); }
    if (m.k === 'toss' && m.r === G.rn + 1 && G.phase === 'dead' && num(m.p, 3, 6) && num(m.v, 3, 8)) { if (G.swap) { G.swap = false; S.flip(G.M.flip); } ready(); if (G.sv === foe) toss(foe, { p: m.p, v: m.v, at: +m.at || 0 }); return; }
    if (m.k === 'hit' && m.r === G.rn && num(m.p, 3, 6) && num(m.v, 3, 40) && num(m.w, 3, 600)) {
      if (m.s ? G.sv !== foe || G.R.strokes : G.R.hit !== G.me || G.phase !== 'rally' && G.phase !== 'toss') return;
      strike(foe, m.p, { v: m.v, w: m.w, power: clamp(+m.pw || 0, 0, 1), smash: !!m.sm }, !!m.s, true); forward(+m.at || 0); return;
    }
    if (m.k === 'pt' && m.r === G.rn && (m.w === -1 || m.w === 0 || m.w === 1)) { const boss = !G.R || G.R.hit < 0 ? G.sv : other(G.R.hit); if (boss !== foe) return; if (isFinite(m.c)) G.M.clock = +m.c; finish({ w: m.w, why: String(m.y) }); }
  };
  N.hooks.room = fresh => {
    if (fresh) { try { if (window.TNT) TNT.room('#' + N.code); } catch (e) { /* standalone */ } $('stat').textContent = ''; $('codeBig').textContent = N.code; $('setup').hidden = true; $('room').hidden = false; $('lead').textContent = N.host ? 'Linki dostunuza göndərin.' : 'Otağa qoşuldunuz.'; }
    if (G.mode === 'net') { [0, 1].forEach(i => { if (N.seats[i]) G.names[i] = N.seats[i].name; }); board(); }
  };
  let mate = null;
  N.hooks.seat = (what, name, i) => {
    if (what === 'joined' && N.host) { const k = N.seats[1] && N.seats[1].key; if (G.mode === 'net' && G.phase === 'wait' && k === mate) setTimeout(resume, 60); else { mate = k; Snd.beep(); toast(name + ' qoşuldu'); setTimeout(hostStart, 500); } }
    else if (what === 'back' && N.host && G.mode === 'net') setTimeout(resume, 60);
    else if (what === 'again') { if (G.mode === 'net' && G.phase !== 'over') { G.phase = 'wait'; G.lost = -30; G.b = null; } }
    else if (what === 'lost' && G.mode === 'net' && G.phase !== 'over') { G.phase = 'wait'; G.lost = 0; G.b = null; G.plan = null; }
    else if (what === 'left') { toast(name + ' oyundan çıxdı'); if (G.mode === 'net') gone(); }
  };
  function resume() { if (G.phase === 'over' || !G.M) return; G.phase = 'dead'; N.event({ k: 'sync', M: snap(), r: G.rn + 1 }); ready(1); big('Davam edirik', '', 1200); }
  function gone() { if (G.phase === 'over') { $('eGo').hidden = true; return; } const played = TT.total(G.M) + G.M.games[0] + G.M.games[1] > 0; G.phase = 'over'; G.b = null; if (played) done(true, 'Rəqib matçı yarımçıq tərk etdi.'); else openMenu(); }
  N.hooks.status = s => { $('stat').textContent = { wait: 'Qoşulur…', nolib: 'Onlayn hissə yüklənmədi. İnterneti yoxlayın.', error: 'Otaq açılmadı. Bir az sonra yenidən yoxlayın.', badcode: 'Otaq kodu 5 işarədən ibarətdir.' }[s] || ''; };
  N.hooks.end = (why, was) => {
    const t = { nohost: 'Bu otaq tapılmadı. Kodu yoxlayın.', full: 'Otaq doludur: artıq iki nəfər oynayır.', closed: 'Rəqib otağı bağladı.', gone: 'Otaqla əlaqə kəsildi.', error: 'Qoşulmaq alınmadı. Yenidən yoxlayın.' }[why] || '';
    if (was && G.mode === 'net' && G.phase !== 'over' && why === 'closed' && TT.total(G.M) + G.M.games[0] + G.M.games[1] > 0) { G.phase = 'over'; G.b = null; done(true, 'Rəqib matçı yarımçıq tərk etdi.'); $('stat').textContent = t; return; }
    if (G.mode === 'net' && G.phase === 'over') { $('eGo').hidden = true; toast(t); return; } openMenu(); $('stat').textContent = t;
  };

  /* ---------- menyular ---------- */
  function openMenu() { clearTimeout(endT); G.mode = 'menu'; G.phase = 'idle'; G.b = null; G.plan = null; G.M = null; G.paused = false; G.menuOpen = false; P[0] = home(); P[1] = home(); S.score(null); S.flip(false); $('hud').hidden = true; $('pause').hidden = $('end').hidden = true; $('menu').hidden = false; $('big').classList.remove('on'); document.body.classList.remove('play'); $('setup').hidden = N.on; $('room').hidden = !N.on; if (!N.on) $('lead').textContent = 'Raket sizin əlinizdədir. 11 xala birinci çatın.'; }
  function pause(v) { if (!mine() || G.phase === 'over') return; G.menuOpen = v; G.paused = v && G.mode === 'bot'; $('pause').hidden = !v; $('pLead').textContent = G.mode === 'net' ? 'Onlayn matç dayanmır. Çıxsanız, qələbə rəqibə yazılacaq.' : 'Matç dayandırılıb.'; document.body.classList.toggle('play', !v); inp.keys = {}; inp.hist = []; if (v) $('pGo').focus({ preventScroll: true }); }
  function labels() { $('snd').textContent = $('pSnd').textContent = Snd.on ? 'Səs: açıq' : 'Səs: bağlı'; $('ring').textContent = G.ring ? 'Nişan halqası: açıq' : 'Nişan halqası: bağlı'; document.querySelectorAll('#best button').forEach(b => { const on = +b.dataset.v === G.best; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); }
  $('best').onclick = e => { const b = e.target.closest('button'); if (b) { G.best = +b.dataset.v; store.set('tennis-best', G.best); labels(); } };
  $('lv').onclick = e => { const b = e.target.closest('button'); if (b) { G.reported = false; startBot(+b.dataset.v); } };
  $('bNew').onclick = () => { Snd.wake(); N.create(myName()); }; $('bJoin').onclick = () => { Snd.wake(); N.join($('code').value, myName()); };
  $('code').onkeydown = e => { if (e.key === 'Enter') $('bJoin').click(); };
  $('rLeave').onclick = () => { N.leave(); openMenu(); };
  $('copyL').onclick = async () => { const u = new URL('#' + N.code, location.href.split('?')[0].split('#')[0]).href; let ok = false; try { await navigator.clipboard.writeText(u); ok = true; } catch (e) { const i = document.createElement('input'); i.value = u; document.body.append(i); i.select(); try { ok = document.execCommand('copy'); } catch (x) { /* no */ } i.remove(); } toast(ok ? 'Link kopyalandı' : 'Link kopyalanmadı. Kodu göndərin: ' + N.code); };
  $('snd').onclick = $('pSnd').onclick = () => { Snd.wake(); Snd.set(!Snd.on); labels(); }; $('ring').onclick = () => { G.ring = !G.ring; store.set('tennis-ring', G.ring ? '1' : '0'); labels(); };
  $('bMenu').onclick = () => pause(true); $('pGo').onclick = () => pause(false);
  $('pOut').onclick = () => { const played = G.M && TT.total(G.M) + G.M.games[0] + G.M.games[1] > 0, wasNet = G.mode === 'net'; if (wasNet && played && !G.reported) { G.reported = true; try { if (window.TNT) TNT.report('tennis', { result: 'loss', mode: 'online', level: 1 }); } catch (e) { /* standalone */ } } if (N.on) N.leave(); openMenu(); };
  $('eGo').onclick = () => { if (G.mode === 'net') { G.again[G.me] = true; N.event({ k: 'again' }); if (G.again[other(G.me)]) hostStart(); $('eGo').textContent = 'Rəqib gözlənilir…'; } else { G.reported = false; startBot(G.level); } };
  $('eOut').onclick = () => { if (N.on) N.leave(); openMenu(); };

  /* ---------- başlanğıc ---------- */
  function boot() {
    S.init(cv, 0); S.onstep = i => { if (i === G.me && mine()) Snd.step(); }; labels(); openMenu(); $('load').hidden = true; requestAnimationFrame(loop);
    const code = (location.hash.match(/^#([A-Za-z0-9]{5})$/) || [])[1]; if (code) { $('code').value = code.toUpperCase(); N.join(code, myName()); }
  }
  window.TTGame = { G, P, inp, tick, draw, press, startBot };
  const fonts = document.fonts && document.fonts.load ? Promise.race([document.fonts.load('italic 800 40px "Barlow Condensed"'), new Promise(r => setTimeout(r, 1800))]).catch(() => {}) : Promise.resolve();
  Promise.all([fonts, S.load()]).then(() => setTimeout(boot, 30));
})();
