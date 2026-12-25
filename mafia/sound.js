/* MAFİYA — musiqi və səslər. Hamısı brauzerdə yaranır, hazır fayl yoxdur.
   Musiqi: yavaş "dedektiv" cazı, re minor: kontrabas, fırça, vibrafon, sürdinli truba. Fazaya görə alətlər dəyişir.
   Kimsə danışanda musiqi özü sakitləşir (duck). */
(function () {
  'use strict';
  const hz = m => 440 * Math.pow(2, (m - 69) / 12), rnd = (a, b) => a + Math.random() * (b - a);
  const BEAT = 60 / 72, SW = .64;                      // sviŋ: ikinci səkkizlik gecikir
  /* 8 xanəlik dövr: [bas notları], [vibrafon akkordu] */
  const BARS = [
    [[38, 41, 45, 48], [57, 60, 64, 65]], [[50, 48, 45, 41], [57, 60, 64, 65]], [[34, 38, 41, 45], [57, 62, 65, 69]], [[33, 37, 40, 43], [55, 58, 61, 64]],
    [[43, 46, 50, 53], [58, 62, 65, 69]], [[38, 45, 41, 40], [57, 60, 64, 65]], [[40, 43, 46, 50], [55, 58, 62, 64]], [[33, 45, 43, 37], [55, 58, 61, 65]]
  ];
  /* Trubanın frazaları: [vuruş, not, uzunluq] */
  const LICKS = [
    [[1, 69, 1.5], [2.64, 72, .4], [3, 74, 2.6], [6, 72, .6], [6.64, 69, 1.8]], [[.64, 77, .4], [1, 76, .9], [2, 74, .6], [2.64, 72, .4], [3, 69, 3]],
    [[2, 65, .6], [2.64, 67, .4], [3, 68, .3], [3.3, 69, 2.4], [6.64, 65, .4], [7, 62, 1.6]], [[0, 74, 2.4], [3, 73, .8], [4, 70, 1.6], [6, 69, 2]]
  ];
  /* Alət səviyyələri fazaya görə */
  const MIX = {
    lobby: { bass: .5, vib: .26, brush: .16, horn: .2, pad: 0, rain: .05 }, roles: { bass: .34, vib: .2, brush: 0, horn: 0, pad: .12, rain: .07 },
    free: { bass: .4, vib: .17, brush: .13, horn: .08, pad: 0, rain: .03 }, turn: { bass: .34, vib: .1, brush: .09, horn: 0, pad: 0, rain: .03 },
    vote: { bass: .5, vib: 0, brush: .05, horn: 0, pad: .22, rain: .02 }, verdict: { bass: 0, vib: .12, brush: 0, horn: 0, pad: .2, rain: .05 },
    night: { bass: .16, vib: .15, brush: 0, horn: .06, pad: .2, rain: .24 }, dawn: { bass: 0, vib: .16, brush: 0, horn: .1, pad: .1, rain: .1 }, end: { bass: .5, vib: .26, brush: .16, horn: .22, pad: 0, rain: .04 }
  };
  let ac = null, out, mus, duck, fx, wet, L = {}, noise, timer = 0, next = 0, beat = 0, ph = 'lobby', lick = null, music = true, sound = true, talk = false, pads = null;

  function setup(ctx) {
    ac = ctx; const lim = ac.createDynamicsCompressor(); lim.threshold.value = -14; lim.ratio.value = 6; lim.connect(ac.destination);
    out = ac.createGain(); out.connect(lim); duck = ac.createGain(); duck.connect(out); mus = ac.createGain(); mus.gain.value = 0; mus.connect(duck); fx = ac.createGain(); fx.connect(out);
    noise = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const n = Math.floor(ac.sampleRate * 2.6), ir = ac.createBuffer(2, n, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const b = ir.getChannelData(c); let y = 0; for (let i = 0; i < n; i++) { const k = i / n; y += (Math.random() * 2 - 1 - y) * (.5 - .42 * k); b[i] = y * Math.pow(1 - k, 3.2); } }
    wet = ac.createConvolver(); wet.buffer = ir; const wg = ac.createGain(); wg.gain.value = .55; wet.connect(wg); wg.connect(out);
    Object.keys(MIX.lobby).forEach(k => { L[k] = ac.createGain(); L[k].gain.value = MIX[ph][k]; L[k].connect(mus); });
    const send = ac.createGain(); send.gain.value = .5; L.vib.connect(send); L.horn.connect(send); L.pad.connect(send); const s2 = ac.createGain(); mus.gain.value = 0; send.connect(s2); s2.connect(wet); L.send = s2; s2.gain.value = 0;
    rain(); pad();
  }
  function rain() {
    const s = ac.createBufferSource(), hp = ac.createBiquadFilter(), lp = ac.createBiquadFilter(), g = ac.createGain(), o = ac.createOscillator(), og = ac.createGain(); s.buffer = noise; s.loop = true; hp.type = 'highpass'; hp.frequency.value = 500; lp.type = 'lowpass'; lp.frequency.value = 5200;
    g.gain.value = .3; o.frequency.value = .11; og.gain.value = .09; o.connect(og); og.connect(g.gain); s.connect(hp); hp.connect(lp); lp.connect(g); g.connect(L.rain); s.start(); o.start();
  }
  function pad() {
    pads = [38, 45, 53, 56].map((m, i) => { const o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(), t = ac.createOscillator(), tg = ac.createGain(); o.type = 'sawtooth'; o.frequency.value = hz(m); o.detune.value = i * 5 - 7; f.type = 'lowpass'; f.frequency.value = 420; g.gain.value = .12; t.frequency.value = .13 + i * .07; tg.gain.value = .07; t.connect(tg); tg.connect(g.gain); o.connect(f); f.connect(g); g.connect(L.pad); o.start(); t.start(); return o; });
  }
  const env = (g, t, a, v, d) => { g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); };
  function osc(type, f, t, d, v, a, to, slide) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + d); env(g, t, a, v, d); o.connect(g); g.connect(to); o.start(t); o.stop(t + a + d + .05); return o; }
  function hiss(t, d, v, type, f, q, to, slide, a) { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; b.type = type; b.frequency.setValueAtTime(f, t); if (slide) b.frequency.exponentialRampToValueAtTime(slide, t + d); b.Q.value = q; env(g, t, a || .004, v, d); s.connect(b); b.connect(g); g.connect(to); s.start(t, rnd(0, 2)); s.stop(t + d + (a || 0) + .1); }

  /* ---------- alətlər ---------- */
  function bass(m, t, v) { const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(900, t); lp.frequency.exponentialRampToValueAtTime(220, t + .35); lp.connect(L.bass); osc('triangle', hz(m), t, 1.05, .62 * v, .012, lp); osc('sine', hz(m), t, .9, .5 * v, .008, lp); osc('sine', hz(m + 12), t, .3, .12 * v, .006, lp); hiss(t, .03, .10 * v, 'bandpass', 1300, 2, L.bass); }
  function vib(m, t, v) { const tr = ac.createGain(), o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = 4.6; g.gain.value = .28; tr.gain.value = .72; o.connect(g); g.connect(tr.gain); tr.connect(L.vib); o.start(t); o.stop(t + 3.6); osc('sine', hz(m), t, 3.2, .3 * v, .006, tr); osc('sine', hz(m) * 4, t, .7, .06 * v, .004, tr); }
  function horn(m, t, d) {
    const o = ac.createOscillator(), bp = ac.createBiquadFilter(), lp = ac.createBiquadFilter(), g = ac.createGain(), v = ac.createOscillator(), vg = ac.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(hz(m) * .975, t); o.frequency.linearRampToValueAtTime(hz(m), t + .09); v.frequency.value = 5.1; vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(hz(m) * .009, t + Math.min(d, .9)); v.connect(vg); vg.connect(o.frequency);
    bp.type = 'peaking'; bp.frequency.value = 1350; bp.Q.value = 2.2; bp.gain.value = 11; lp.type = 'lowpass'; lp.frequency.value = 2100; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.16, t + .07); g.gain.setValueAtTime(.16, t + Math.max(.08, d * .6)); g.gain.exponentialRampToValueAtTime(.0001, t + d + .15); o.connect(bp); bp.connect(lp); lp.connect(g); g.connect(L.horn); o.start(t); v.start(t); o.stop(t + d + .2); v.stop(t + d + .2);
  }
  function step(t) {
    const bar = BARS[Math.floor(beat / 4) % 8], b = beat % 4, sp = BEAT, vote = ph === 'vote';
    if (vote) { bass(b % 2 ? 38 : 37 + (b ? 0 : 1), t, .9); bass(38, t + SW * sp, .35); }
    else if (ph !== 'night' || b === 0) { bass(bar[0][b], t, b % 2 ? .85 : 1); if (Math.random() < .13) bass(bar[0][b] + 7, t + SW * sp, .4); }
    if (b === 0 || b === 2 && Math.random() < .3) { const at = b ? t + SW * sp : t + (Math.random() < .4 ? SW * sp : 0), c = bar[1]; (ph === 'night' ? [c[Math.floor(rnd(0, 4))] + 12] : c).forEach((m, i) => vib(m, at + i * .018, ph === 'night' ? 1.3 : .8)); }
    hiss(t, b % 2 ? .22 : .5, b % 2 ? .5 : .2, 'bandpass', b % 2 ? 3200 : 2300, .7, L.brush, 0, .05); hiss(t, .09, .22, 'highpass', 8200, .5, L.brush); if (b % 2) hiss(t + SW * sp, .05, .16, 'highpass', 8200, .5, L.brush);
    if (beat % 16 === 0) lick = Math.random() < .75 ? LICKS[Math.floor(Math.random() * LICKS.length)] : null;
    if (lick && MIX[ph].horn) lick.forEach(n => { if (Math.floor(n[0]) === beat % 16) horn(n[1], t + (n[0] % 1) * sp, n[2] * sp); });
    if (Math.random() < .5) hiss(t + rnd(0, sp), .008, rnd(.05, .2), 'highpass', 3000, 1, L.brush);   // val cızıltısı
    beat++;
  }
  function run() { if (!ac || ac.state !== 'running') return; if (next < ac.currentTime) next = ac.currentTime + .05; while (next < ac.currentTime + .7) { if (music) step(next); next += BEAT; } }
  function levels() { if (!ac) return; const t = ac.currentTime; mus.gain.setTargetAtTime(music ? .85 : 0, t, .5); L.send.gain.setTargetAtTime(music ? talk ? .35 : .8 : 0, t, .4); duck.gain.setTargetAtTime(talk ? .38 : 1, t, talk ? .15 : .8); fx.gain.setTargetAtTime(sound ? .9 : 0, t, .02); }

  /* ---------- effektlər ---------- */
  const both = () => { const g = ac.createGain(); g.connect(fx); const s = ac.createGain(); s.gain.value = sound ? .7 : 0; g.connect(s); s.connect(wet); return g; };
  const FX = {
    /* kilsə zəngi: gecə */
    bell(t) { const o = both(); [[1, .5, 5], [2, .3, 4], [2.4, .22, 3.2], [3, .16, 2.4], [4.5, .09, 1.5], [5.33, .06, 1]].forEach(x => osc('sine', 98 * x[0], t, x[2], x[1] * .7, .004, o)); hiss(t, .05, .12, 'bandpass', 1800, 1, o); },
    night(t) { FX.bell(t); FX.bell(t + 2.1); FX.thunder(t + 3.4); },
    thunder(t) { const o = both(); hiss(t, 3.2, .8, 'lowpass', 260, .8, o, 50, .12); hiss(t + .25, 1.6, .5, 'lowpass', 500, .8, o, 70, .03); },
    /* susduruculu güllə və əks-səda */
    shot(t) { const o = both(); hiss(t, .32, 1.25, 'lowpass', 2600, .8, o, 160, .001); osc('sine', 130, t, .32, .8, .002, o, 38); hiss(t + .42, .06, .12, 'highpass', 4200, 2, o); osc('sine', 3900, t + .9, .1, .05, .001, o); osc('sine', 4300, t + 1.06, .08, .035, .001, o); },
    safe(t) { const o = both(); [62, 65, 69, 74].forEach((m, i) => osc('sine', hz(m + 12), t + i * .16, 1.8, .13, .01, o)); },
    /* çəkic: hökm */
    gavel(t) { const o = both(); [0, .28].forEach(d => { osc('triangle', 210, t + d, .13, .9, .001, o, 90); hiss(t + d, .05, .7, 'bandpass', 1100, 1.4, o); }); },
    sting(t) { const o = both(), f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(2400, t); f.frequency.exponentialRampToValueAtTime(300, t + 1.8); f.connect(o); [38, 44, 50, 53, 56].forEach(m => osc('sawtooth', hz(m), t, 1.9, .11, .01, f)); },
    card(t) { const o = both(); hiss(t, .16, .5, 'bandpass', 900, .8, o, 4200, .05); hiss(t + .2, .03, .6, 'lowpass', 1600, 1, o); },
    /* kibrit: söz növbəti oyunçuya keçir */
    match(t) { const o = both(); hiss(t, .12, .4, 'highpass', 3000, 1, o, 0, .02); hiss(t + .13, .6, .32, 'bandpass', 1500, .6, o, 500, .06); },
    you(t) { FX.match(t); const o = both(); [57, 62, 65].forEach((m, i) => osc('sine', hz(m + 12), t + .1 + i * .11, 1, .17, .006, o)); },
    tick(t) { osc('square', 1900, t, .03, .07, .001, fx, 1300); hiss(t, .02, .22, 'bandpass', 2800, 3, fx); },
    tock(t) { osc('square', 1300, t, .035, .09, .001, fx, 900); hiss(t, .025, .26, 'bandpass', 1900, 3, fx); },
    /* yazı makinası: seçim edildi */
    key(t) { hiss(t, .025, .5, 'bandpass', 2100, 1.5, fx); osc('triangle', 330, t, .04, .22, .001, fx, 180); },
    clue(t) { const o = both(); [69, 73, 76, 80].forEach((m, i) => osc('sine', hz(m), t + i * .13, 1.5, .14, .005, o)); },
    heart(t) { [0, .24].forEach((d, i) => osc('sine', 62, t + d, .2, i ? .5 : .7, .01, fx, 40)); },
    win(t) { const o = both(); [[62, 65, 69], [58, 62, 65], [62, 66, 69, 74]].forEach((c, i) => c.forEach(m => osc('triangle', hz(m), t + i * .5, i === 2 ? 2.4 : .7, .14, .02, o))); },
    lose(t) { const o = both(); [[62, 65, 69], [61, 64, 67], [50, 56, 59, 62]].forEach((c, i) => c.forEach(m => osc('triangle', hz(m), t + i * .5, i === 2 ? 2.6 : .7, .14, .02, o))); }
  };
  window.Sound = {
    FX: Object.keys(FX), get on() { return !!ac && ac.state === 'running'; },
    /* Brauzer səsi yalnız toxunuşdan sonra buraxır */
    wake() { try { if (!ac) { setup(new (window.AudioContext || window.webkitAudioContext)()); levels(); } if (ac.state !== 'running') ac.resume().catch(() => {}); if (!timer) timer = setInterval(run, 200); } catch (e) { console.warn('səs', e); } },
    play(k) { if (ac && ac.state === 'running' && sound && FX[k]) FX[k](ac.currentTime + .02); },
    mood(p) { if (p === ph || !MIX[p]) return; ph = p; if (ac) Object.keys(MIX[p]).forEach(k => L[k].gain.setTargetAtTime(MIX[p][k], ac.currentTime, .9)); },
    set(m, s) { music = m; sound = s; levels(); }, talk(v) { if (v !== talk) { talk = v; levels(); } }, sleep(v) { if (ac) (v ? ac.suspend() : ac.resume()).catch(() => {}); },
    /* Yalnız yoxlama üçün: musiqini yaddaşda yazır */
    render(ctx, mood, sec, k) { const keep = ac; ph = mood; setup(ctx); mus.gain.value = .85; L.send.gain.value = .8; Object.keys(MIX[ph]).forEach(q => { L[q].gain.value = MIX[ph][q]; }); beat = 0; if (k) { mus.gain.value = 0; L.send.gain.value = 0; FX[k](.05); } else for (let t = .05; t < sec; t += BEAT) step(t); ac = keep; return ctx.startRendering(); }
  };
})();
