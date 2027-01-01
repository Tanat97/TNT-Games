// Procedural Web Audio: gunfire, zombies, explosions, ambience, alarm. No audio files needed.
export class Audio {
  constructor() { this.ctx = null; this.vol = 0.8; }
  unlock() {
    if (this.ctx) { this.ctx.resume(); return; }
    this.initWith(new (window.AudioContext || window.webkitAudioContext)());
  }
  initWith(c, amb = true) {
    this.ctx = c;
    this.master = c.createGain(); this.master.gain.value = this.vol;
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
    this.master.connect(comp); comp.connect(c.destination);
    // shared noise buffer
    const len = c.sampleRate * 2; const b = c.createBuffer(1, len, c.sampleRate); const d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.noise = b;
    // reverb (synthetic impulse)
    const ir = c.createBuffer(2, c.sampleRate * 2.2, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const x = ir.getChannelData(ch); for (let i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / x.length, 3.2); }
    this.verb = c.createConvolver(); this.verb.buffer = ir; this.verbGain = c.createGain(); this.verbGain.gain.value = 0.28;
    this.verb.connect(this.verbGain); this.verbGain.connect(this.master);
    if (amb) this.ambience();
  }
  setVolume(v) { this.vol = v; if (this.master) this.master.gain.value = v; }
  setListener(pos, fwd) {
    if (!this.ctx) return; const L = this.ctx.listener;
    if (L.positionX) { L.positionX.value = pos.x; L.positionY.value = pos.y; L.positionZ.value = pos.z; L.forwardX.value = fwd.x; L.forwardY.value = fwd.y; L.forwardZ.value = fwd.z; L.upX.value = 0; L.upY.value = 1; L.upZ.value = 0; }
    else { L.setPosition(pos.x, pos.y, pos.z); L.setOrientation(fwd.x, fwd.y, fwd.z, 0, 1, 0); }
  }
  out(pos, gain = 1, verb = 0.3) {
    const c = this.ctx; const g = c.createGain(); g.gain.value = gain;
    if (pos) {
      const p = c.createPanner(); p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = 3; p.maxDistance = 200; p.rolloffFactor = 1.1;
      if (p.positionX) { p.positionX.value = pos.x; p.positionY.value = pos.y; p.positionZ.value = pos.z; } else p.setPosition(pos.x, pos.y, pos.z);
      g.connect(p); p.connect(this.master);
      if (verb) { const v = c.createGain(); v.gain.value = verb; p.connect(v); v.connect(this.verb); }
    } else { g.connect(this.master); if (verb) { const v = c.createGain(); v.gain.value = verb; g.connect(v); v.connect(this.verb); } }
    return g;
  }
  noiseSrc(dur) { const s = this.ctx.createBufferSource(); s.buffer = this.noise; s.loopStart = Math.random(); return s; }
  env(g, t, a, peak, d) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }

  shot(kind, pos, local) {
    if (!this.ctx) return; const c = this.ctx, t = c.currentTime;
    const o = this.out(pos, local ? 0.9 : 1.0, 0.45);
    const P = { pistol: [1600, 0.16, 0.9, 110], smg: [2200, 0.09, 0.7, 140], scar: [1800, 0.13, 0.95, 115], shotgun: [900, 0.32, 1.4, 70], hunting: [1250, 0.42, 1.55, 60], sniper: [1150, 0.5, 1.7, 52] }[kind] || [1500, 0.12, 0.8, 120];
    const n = this.noiseSrc(); const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(P[0] * 3, t); f.frequency.exponentialRampToValueAtTime(P[0] * 0.3, t + P[1]);
    const g = c.createGain(); this.env(g, t, 0.002, P[2], P[1]);
    n.connect(f); f.connect(g); g.connect(o); n.start(t, Math.random()); n.stop(t + P[1] + 0.05);
    // low thump
    const os = c.createOscillator(); os.type = 'sine'; os.frequency.setValueAtTime(P[3] * 1.6, t); os.frequency.exponentialRampToValueAtTime(P[3] * 0.5, t + 0.12);
    const og = c.createGain(); this.env(og, t, 0.002, P[2] * 0.8, 0.14); os.connect(og); og.connect(o); os.start(t); os.stop(t + 0.2);
    // mechanical click
    if (local) { const k = c.createOscillator(); k.type = 'square'; k.frequency.value = 3200; const kg = c.createGain(); this.env(kg, t + 0.01, 0.001, 0.05, 0.02); k.connect(kg); kg.connect(o); k.start(t); k.stop(t + 0.05); }
  }
  dry() { this.click(2000, 0.14); }
  click(freq = 1500, v = 0.15, pos = null) {
    if (!this.ctx) return; const c = this.ctx, t = c.currentTime; const o = this.out(pos, v * 8, 0.08);
    const n = this.noiseSrc(); const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 1.6;
    const g = c.createGain(); this.env(g, t, 0.0008, 1, 0.045); n.connect(f); f.connect(g); g.connect(o); n.start(t, Math.random()); n.stop(t + 0.08);
    const k = c.createOscillator(); k.type = 'square'; k.frequency.value = freq * 1.7; const kg = c.createGain(); this.env(kg, t, 0.0005, 0.25, 0.012); k.connect(kg); kg.connect(o); k.start(t); k.stop(t + 0.03);
  }
  reload(kind) { this.click(1200, 0.25); setTimeout(() => this.click(2400, 0.2), 350); setTimeout(() => this.click(900, 0.3), kind === 'shotgun' ? 250 : 900); }
  pump() { this.click(700, 0.35); setTimeout(() => this.click(1100, 0.35), 160); }
  groan(pos, pitch = 1, dur = 1.2, gain = 0.5) {
    if (!this.ctx) return; const c = this.ctx, t = c.currentTime; const o = this.out(pos, gain, 0.35);
    const os = c.createOscillator(); os.type = 'sawtooth'; const base = (70 + Math.random() * 50) * pitch;
    os.frequency.setValueAtTime(base, t); os.frequency.linearRampToValueAtTime(base * (0.7 + Math.random() * 0.5), t + dur);
    const lfo = c.createOscillator(); lfo.frequency.value = 5 + Math.random() * 6; const lg = c.createGain(); lg.gain.value = base * 0.08; lfo.connect(lg); lg.connect(os.frequency);
    const f1 = c.createBiquadFilter(); f1.type = 'bandpass'; f1.frequency.value = 500 + Math.random() * 300; f1.Q.value = 4;
    const f2 = c.createBiquadFilter(); f2.type = 'bandpass'; f2.frequency.value = 1100 + Math.random() * 500; f2.Q.value = 5;
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(1, t + 0.15); g.gain.setValueAtTime(1, t + dur * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    os.connect(f1); os.connect(f2); f1.connect(g); f2.connect(g); g.connect(o);
    const n = this.noiseSrc(); const nf = c.createBiquadFilter(); nf.type = 'bandpass'; nf.frequency.value = 900; const ng = c.createGain(); ng.gain.value = 0.3; n.connect(nf); nf.connect(ng); ng.connect(g);
    os.start(t); lfo.start(t); n.start(t, Math.random()); os.stop(t + dur); lfo.stop(t + dur); n.stop(t + dur);
  }
  scream(pos) { this.groan(pos, 2.4, 0.9, 0.9); }
  horde() { for (let i = 0; i < 10; i++) setTimeout(() => this.groan(null, 0.8 + Math.random() * 0.8, 2 + Math.random(), 0.12), i * 130); }
  flesh(pos) {
    if (!this.ctx) return; const c = this.ctx, t = c.currentTime; const o = this.out(pos, 1.6, 0.1);
    const n = this.noiseSrc(); const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900; const g = c.createGain(); this.env(g, t, 0.003, 1, 0.1);
    n.connect(f); f.connect(g); g.connect(o); n.start(t, Math.random()); n.stop(t + 0.15);
  }
  hurt() {
    if (!this.ctx) return; const c = this.ctx, t = c.currentTime; const o = this.out(null, 0.9, 0);
    const os = c.createOscillator(); os.type = 'triangle'; os.frequency.setValueAtTime(220, t); os.frequency.exponentialRampToValueAtTime(110, t + 0.2);
    const g = c.createGain(); this.env(g, t, 0.005, 0.6, 0.2); os.connect(g); g.connect(o); os.start(t); os.stop(t + 0.3); this.flesh(null);
  }
  whoosh() {
    if (!this.ctx) return; const c = this.ctx, t = c.currentTime; const o = this.out(null, 1.2, 0);
    const n = this.noiseSrc(); const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.setValueAtTime(400, t); f.frequency.exponentialRampToValueAtTime(1800, t + 0.15); f.Q.value = 2;
    const g = c.createGain(); this.env(g, t, 0.03, 1, 0.15); n.connect(f); f.connect(g); g.connect(o); n.start(t, Math.random()); n.stop(t + 0.25);
  }
  boom(pos) {
    if (!this.ctx) return; const c = this.ctx, t = c.currentTime; const o = this.out(pos, 1.2, 0.8);
    const n = this.noiseSrc(); const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(3000, t); f.frequency.exponentialRampToValueAtTime(80, t + 1.6);
    const g = c.createGain(); this.env(g, t, 0.005, 1.5, 1.8); n.connect(f); f.connect(g); g.connect(o); n.start(t); n.stop(t + 2);
    const os = c.createOscillator(); os.frequency.setValueAtTime(90, t); os.frequency.exponentialRampToValueAtTime(25, t + 0.8);
    const og = c.createGain(); this.env(og, t, 0.005, 1.6, 0.9); os.connect(og); og.connect(o); os.start(t); os.stop(t + 1);
  }
  beep(freq = 880, dur = 0.12, v = 0.2, pos = null) {
    if (!this.ctx) return; const c = this.ctx, t = c.currentTime; const o = this.out(pos, v, 0.2);
    const os = c.createOscillator(); os.type = 'square'; os.frequency.value = freq; const g = c.createGain(); this.env(g, t, 0.005, 1, dur);
    os.connect(g); g.connect(o); os.start(t); os.stop(t + dur + 0.05);
  }
  // preset team voice lines (assets/vo, radio-filtered): heard by the whole team like a radio, not positional
  async voice(url, gain = 1) {
    if (!this.ctx) return; const c = this.ctx;
    this.vo = this.vo || new Map();
    let b = this.vo.get(url);
    if (!b) { try { b = await c.decodeAudioData(await (await fetch(url)).arrayBuffer()); this.vo.set(url, b); } catch (e) { return; } }
    const t = c.currentTime, s = c.createBufferSource(); s.buffer = b;
    const g = c.createGain(); g.gain.value = 0.9 * gain; s.connect(g); g.connect(this.master); s.start(t + 0.06);
    this.beep(1400, 0.04, 0.05);
  }
  // footstep: heel and toe, filtered noise with a small body thump; heavy = zombie / running
  step(pos, heavy = false, gain = 0.3) {
    if (!this.ctx) return; const c = this.ctx, t = c.currentTime; const o = this.out(pos, gain, 0.12);
    const hit = (at, fr, v, len) => {
      const n = this.noiseSrc(); const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = fr * (0.85 + Math.random() * 0.3); f.Q.value = 1.2;
      const g = c.createGain(); this.env(g, at, 0.002, v, len); n.connect(f); f.connect(g); g.connect(o); n.start(at, Math.random() * 1.5); n.stop(at + len + 0.05);
    };
    hit(t, heavy ? 420 : 650, 1.6, heavy ? 0.09 : 0.06);
    hit(t + (heavy ? 0.06 : 0.045), heavy ? 900 : 1500, 0.45, 0.05);   // gravel / toe
    const os = c.createOscillator(); os.type = 'sine'; os.frequency.setValueAtTime(heavy ? 70 : 95, t); os.frequency.exponentialRampToValueAtTime(45, t + 0.08);
    const og = c.createGain(); this.env(og, t, 0.002, heavy ? 0.7 : 0.4, 0.08); os.connect(og); og.connect(o); os.start(t); os.stop(t + 0.12);
  }
  // zombie swing: quick whoosh then a dull thud
  swipe(pos) {
    if (!this.ctx) return; const c = this.ctx, t = c.currentTime; const o = this.out(pos, 1.6, 0.2);
    const n = this.noiseSrc(); const f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.5;
    f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(1400, t + 0.18);
    const g = c.createGain(); this.env(g, t, 0.06, 0.8, 0.14); n.connect(f); f.connect(g); g.connect(o); n.start(t, Math.random()); n.stop(t + 0.3);
  }
  // bullet on concrete / metal
  impact(pos, metal = false) {
    if (!this.ctx) return; const c = this.ctx, t = c.currentTime; const o = this.out(pos, 1.1, 0.25);
    const n = this.noiseSrc(); const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = metal ? 3200 : 1800; f.Q.value = metal ? 8 : 2;
    const g = c.createGain(); this.env(g, t, 0.001, 1, metal ? 0.18 : 0.07); n.connect(f); f.connect(g); g.connect(o); n.start(t, Math.random()); n.stop(t + 0.25);
  }
  pickup() { this.beep(660, 0.05, 0.3); setTimeout(() => this.beep(990, 0.07, 0.3), 60); }
  alarm(pos, dur = 22) {
    if (!this.ctx) return; const c = this.ctx, t = c.currentTime; const o = this.out(pos, 1.1, 0.6);
    const os = c.createOscillator(); os.type = 'sawtooth';
    for (let i = 0; i < dur * 1.2; i++) { os.frequency.setValueAtTime(520, t + i / 1.2); os.frequency.linearRampToValueAtTime(880, t + i / 1.2 + 0.4); os.frequency.linearRampToValueAtTime(520, t + (i + 1) / 1.2); }
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1800;
    const g = c.createGain(); g.gain.setValueAtTime(0.5, t); g.gain.setValueAtTime(0.5, t + dur - 0.5); g.gain.linearRampToValueAtTime(0.0001, t + dur);
    os.connect(f); f.connect(g); g.connect(o); os.start(t); os.stop(t + dur);
  }
  horn(pos) {
    if (!this.ctx) return; const c = this.ctx, t = c.currentTime; const o = this.out(pos, 1.2, 0.7);
    for (const fr of [110, 165]) { const os = c.createOscillator(); os.type = 'sawtooth'; os.frequency.value = fr; const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 600; const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.4, t + 0.2); g.gain.setValueAtTime(0.4, t + 1.6); g.gain.exponentialRampToValueAtTime(0.0001, t + 2.2); os.connect(f); f.connect(g); g.connect(o); os.start(t); os.stop(t + 2.3); }
  }
  creak(pos) {
    if (!this.ctx) return; const c = this.ctx, t = c.currentTime; const o = this.out(pos, 1.8, 0.4);
    const os = c.createOscillator(); os.type = 'sawtooth'; os.frequency.setValueAtTime(180, t); os.frequency.linearRampToValueAtTime(120, t + 0.9);
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 8;
    const g = c.createGain(); this.env(g, t, 0.05, 0.6, 0.9); os.connect(f); f.connect(g); g.connect(o); os.start(t); os.stop(t + 1.1);
  }
  ambience() {
    const c = this.ctx;
    // wind: filtered noise with slow modulation
    const n = c.createBufferSource(); n.buffer = this.noise; n.loop = true;
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 380;
    const g = c.createGain(); g.gain.value = 0.07;
    const lfo = c.createOscillator(); lfo.frequency.value = 0.07; const lg = c.createGain(); lg.gain.value = 180; lfo.connect(lg); lg.connect(f.frequency);
    n.connect(f); f.connect(g); g.connect(this.master); n.start(); lfo.start();
    // distant sea
    const s = c.createBufferSource(); s.buffer = this.noise; s.loop = true; s.playbackRate.value = 0.5;
    const sf = c.createBiquadFilter(); sf.type = 'lowpass'; sf.frequency.value = 260; this.seaGain = c.createGain(); this.seaGain.gain.value = 0.0;
    s.connect(sf); sf.connect(this.seaGain); this.seaGain.connect(this.master); s.start();
    // tension drone (music bed)
    this.drone = c.createGain(); this.drone.gain.value = 0.03; this.drone.connect(this.master);
    for (const fr of [55, 82.4, 110.5]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = fr; o.detune.value = Math.random() * 10 - 5; const lf = c.createBiquadFilter(); lf.type = 'lowpass'; lf.frequency.value = 240; o.connect(lf); lf.connect(this.drone); o.start(); }
  }
  setIntensity(x, seaNear) { if (!this.ctx) return; this.drone.gain.setTargetAtTime(0.02 + x * 0.07, this.ctx.currentTime, 0.8); this.seaGain.gain.setTargetAtTime(seaNear * 0.25, this.ctx.currentTime, 1); }
}
