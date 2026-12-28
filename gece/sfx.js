/* MUZEYDƏ GECƏ — səslər: snd.bin-dəki yazılar məkanda səslənir. Divar arxasındakı səs boğuq gəlir, hər zalın öz əks-sədası var. */
(function () {
  'use strict';
  const Y = window.MZ, { clamp } = Y, R = Math.random; let A = null, out, dry, wet, on = true, B = {}, ready = false, loops = {}, hb = 0, dripT = 5, lures = [];
  const Snd = Y.Snd = { get on() { return on; } }; try { on = localStorage.getItem('gece-snd') !== '0'; } catch (e) { /* blocked */ }
  /* ---------- səs paketi: IMA ADPCM, 24 kHz ---------- */
  const STEP = [7, 8, 9, 10, 11, 12, 13, 14, 16, 17, 19, 21, 23, 25, 28, 31, 34, 37, 41, 45, 50, 55, 60, 66, 73, 80, 88, 97, 107, 118, 130, 143, 157, 173, 190, 209, 230, 253, 279, 307, 337, 371, 408, 449, 494, 544, 598, 658, 724, 796, 876, 963, 1060, 1166, 1282, 1411, 1552, 1707, 1878, 2066, 2272, 2499, 2749, 3024, 3327, 3660, 4026, 4428, 4871, 5358, 5894, 6484, 7132, 7845, 8630, 9493, 10442, 11487, 12635, 13899, 15289, 16818, 18500, 20350, 22385, 24623, 27086, 29794, 32767], NEXT = [-1, -1, -1, -1, 2, 4, 6, 8];
  const raw = Promise.all([fetch('snd.json?v=1').then(r => { if (!r.ok) throw r.status; return r.json(); }), fetch('snd.bin?v=1').then(r => { if (!r.ok) throw r.status; return r.arrayBuffer(); })]).catch(e => { console.warn('səs paketi', e); return null; });
  function decode(u, loop) {
    const f = new Float32Array(u.length * 2); let p = 0, i = 30; for (let k = 0; k < f.length; k++) { const c = k & 1 ? u[k >> 1] >> 4 : u[k >> 1] & 15, st = STEP[i]; let e = st >> 3; if (c & 4) e += st; if (c & 2) e += st >> 1; if (c & 1) e += st >> 2; p = c & 8 ? Math.max(-32768, p - e) : Math.min(32767, p + e); i = clamp(i + NEXT[c & 7], 0, 88); f[k] = p / 32768; }
    const b = A.createBuffer(1, f.length, 24000); b.getChannelData(0).set(f); b.lp = !!loop; return b;
  }
  const VAR = {}; const pick = n => { const L = VAR[n]; if (!L) return B[n]; let k = R() * L.length | 0; if (L.length > 1 && k === L.last) k = (k + 1) % L.length; L.last = k; return B[L[k]]; };
  Snd.start = () => {
    if (A) { if (A.state !== 'running') A.resume().catch(() => { }); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; A = new C(); const cp = A.createDynamicsCompressor(); cp.threshold.value = -12; cp.ratio.value = 5; cp.attack.value = .002; cp.release.value = .2; cp.connect(A.destination); out = A.createGain(); out.gain.value = on ? 1 : 0; out.connect(cp); dry = A.createGain(); dry.connect(out);
    /* daş zal: ilk əks-sədalar, sonra yüksək tezliyi tez sönən quyruq */ const n = A.sampleRate * 2.6 | 0, ir = A.createBuffer(2, n, A.sampleRate); for (let c = 0; c < 2; c++) { const q = ir.getChannelData(c); let v = 0; for (let i = 0; i < n; i++) { const t = i / A.sampleRate, k = clamp(.75 - t * .32, .08, 1); v += (R() * 2 - 1 - v) * k; q[i] = v * Math.exp(-t * 2.5) * Math.min(1, t / .03) * .5; } [.013, .021, .034, .049, .067, .083].forEach((d, j) => { q[(d + c * .0017 * (j + 1)) * A.sampleRate | 0] += (j & 1 ? -1 : 1) * .55 / (j + 1.3); }); } const cv = A.createConvolver(); cv.buffer = ir; wet = A.createGain(); wet.gain.value = .5; wet.connect(cv); cv.connect(out);
    raw.then(r => { if (!r) return; const [idx, bin] = r, names = Object.keys(idx); let k = 0; const some = () => { const t = performance.now(); while (k < names.length && performance.now() - t < 12) { const n = names[k++], q = idx[n]; B[n] = decode(new Uint8Array(bin, q[0], q[1]), q[2]); const m = n.match(/^([a-z]+)\d$/); if (m) (VAR[m[1]] = VAR[m[1]] || []).push(n); } if (k < names.length) setTimeout(some, 0); else { ready = true; bed(); } }; some(); });
  };
  let bg, dr; function bed() { const L = (n, v) => { const s = A.createBufferSource(), g = A.createGain(); s.buffer = B[n]; s.loop = true; g.gain.value = 0; s.connect(g); g.connect(dry); s.start(0, R() * 4); g.gain.setTargetAtTime(v, A.currentTime, 2); return g; }; bg = L('amb', .34); dr = L('drone', 0); dr.connect(wet); }
  Snd.toggle = () => { on = !on; try { localStorage.setItem('gece-snd', on ? '1' : '0'); } catch (e) { /* blocked */ } if (out) out.gain.value = on ? 1 : 0; return on; };
  /* dinləyici = kamera */
  const L = { x: 0, y: 1.6, z: 0 }; Snd.ear = (x, y, z, yaw) => { if (!A) return; L.x = x; L.y = y; L.z = z; const l = A.listener, fx = -Math.sin(yaw), fz = -Math.cos(yaw), t = A.currentTime; if (l.positionX) { l.positionX.setTargetAtTime(x, t, .02); l.positionY.setTargetAtTime(y, t, .02); l.positionZ.setTargetAtTime(z, t, .02); l.forwardX.setTargetAtTime(fx, t, .02); l.forwardZ.setTargetAtTime(fz, t, .02); l.forwardY.value = 0; l.upY.value = 1; l.upX.value = l.upZ.value = 0; } else { l.setPosition(x, y, z); l.setOrientation(fx, 0, fz, 0, 1, 0); } };
  const hid = (x, z) => !Y.Map.los(L.x, L.z, x, z);
  function spot(x, y, z, ref) { const f = A.createBiquadFilter(), p = A.createPanner(), w = A.createGain(); f.type = 'lowpass'; f.Q.value = .3; p.panningModel = Y.G.phone ? 'equalpower' : 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = ref || 2; p.rolloffFactor = 1.2; p.maxDistance = 70; move(p, x, y, z); w.gain.value = .55; f.connect(p); p.connect(dry); p.connect(w); w.connect(wet); const o = { f, p, w, off() { try { f.disconnect(); p.disconnect(); w.disconnect(); } catch (e) { /* gone */ } } }; wall(o, x, z, 1); return o; }
  function move(p, x, y, z) { if (p.positionX) { p.positionX.value = x; p.positionY.value = y; p.positionZ.value = z; } else p.setPosition(x, y, z); }
  /* divar arxası: yüksək tezliklər udulur */
  function wall(o, x, z, now) { const h = hid(x, z), d = Math.hypot(x - L.x, z - L.z), fr = h ? clamp(1500 - d * 28, 480, 1500) : clamp(15000 - d * 330, 3500, 15000); if (now) o.f.frequency.value = fr; else o.f.frequency.setTargetAtTime(fr, A.currentTime, .15); }
  /* x verilməsə, səs "başın içində"dir */
  Snd.play = (n, v, x, y, z, o) => {
    if (!A || A.state !== 'running' || !ready || !on) return null; if (n === 'step') n = o || 'hard'; const b = pick(n); if (!b) return null; v = v == null ? 1 : v; const s = A.createBufferSource(), g = A.createGain(); s.buffer = b; s.playbackRate.value = /^(phone|mbox|gram|clock|win|lose|key|ok|alarm|buzz)$/.test(n) ? 1 : .94 + R() * .12; g.gain.value = v; s.connect(g); let q = null;
    if (x != null) { const d = Math.hypot(x - L.x, z - L.z); if (d > 60) return null; q = spot(x, y, z, /^(hard|wood|soft)$/.test(n) ? 1.3 : /^(phone|clock|mbox|gram|gate|slam|metal|buzz|screech)$/.test(n) ? 5 : n === 'lstep' ? 3 : 2.4); g.connect(q.f); } else { g.connect(dry); const w = A.createGain(); w.gain.value = .22; g.connect(w); w.connect(wet); }
    s.onended = () => { g.disconnect(); if (q) setTimeout(q.off, 60); }; s.start(); return { s, g, q };
  };
  /* uzun aldadıcı səs: vaxtı çatanda kəsilir */
  Snd.lure = (n, x, y, z, T) => { const t0 = A && A.currentTime, go = () => { if (!A || A.currentTime - t0 > T - .5) return; const h = Snd.play(n, 1.15, x, y, z); if (!h) return; const e = h.s.onended; h.s.onended = () => { e(); go(); }; const left = T - (A.currentTime - t0); h.g.gain.setTargetAtTime(0, A.currentTime + left, .12); lures.push({ q: h.q, x, z, t: A.currentTime + left }); }; go(); };
  Snd.talk = () => { Snd.play('radio', .5); };
  /* davamlı səs mənbəyi */
  function keep(k, n, x, y, z, v, ref) { if (!ready) return; let o = loops[k]; if (!o) { o = loops[k] = { q: spot(x, y, z, ref), g: A.createGain(), s: A.createBufferSource() }; o.s.buffer = B[n]; o.s.loop = true; o.g.gain.value = 0; o.s.connect(o.g); o.g.connect(o.q.f); o.s.start(); } move(o.q.p, x, y, z); o.u = 1; o.g.gain.setTargetAtTime(v, A.currentTime, .3); wall(o.q, x, z); }
  Snd.frame = (dt, st) => {
    if (!A || A.state !== 'running' || !ready) return; const t = A.currentTime, dg = st.danger; bg.gain.setTargetAtTime(.3 - dg * .12, t, .8); dr.gain.setTargetAtTime(Math.pow(dg, 1.5) * .5, t, .5); for (const k in loops) loops[k].u = 0;
    if (st.alarm) keep('alarm', 'alarm', Y.P.exit[0], 3, Y.P.exit[2], .8, 6);
    for (const k in loops) if (!loops[k].u) { const o = loops[k]; delete loops[k]; o.g.gain.setTargetAtTime(0, t, .15); setTimeout(() => { try { o.s.stop(); } catch (e) { /* done */ } o.q.off(); }, 900); }
    hb -= dt; if (dg > .25 && hb <= 0) { hb = 1.05 - dg * .5; Snd.play('heart', .25 + .75 * dg); }
    dripT -= dt; if (dripT <= 0 && st.on) { dripT = 5 + R() * 11; const p = Y.tf('base', 20 + R() * 18, 6 + R() * 9); Snd.play('drip', .8, p[0], .1, p[1]); if (R() < .3) Snd.play('rumble', .35); }
    lures = lures.filter(o => o.t > t); lures.forEach(o => wall(o.q, o.x, o.z));
  };
  Snd.state = () => A ? A.state + (ready ? '' : ', yüklənir') : 'none'; Snd.names = () => Object.keys(B); Snd.has = n => !!(B[n] || VAR[n]); Snd.ctx = () => A;
})();
