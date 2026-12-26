/* KƏLLƏ TOPU — səslər. Fayl yoxdur, hamısı WebAudio ilə yaradılır. */
(function () {
  'use strict';
  let ac = null, out = null, nb = null, crowd = null, on = true, last = {};
  try { on = localStorage.getItem('kelle-snd') !== '0'; } catch (e) { /* blocked */ }
  function wake() {
    if (!ac) {
      const A = window.AudioContext || window.webkitAudioContext; if (!A) return; ac = new A(); out = ac.createGain(); out.gain.value = on ? 0.8 : 0; const c = ac.createDynamicsCompressor(); out.connect(c); c.connect(ac.destination);
      nb = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate); const d = nb.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) { b = b * 0.6 + (Math.random() * 2 - 1) * 0.4; d[i] = b; }
      const n = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); n.buffer = nb; n.loop = true; f.type = 'bandpass'; f.frequency.value = 620; f.Q.value = 0.5; g.gain.value = 0; n.connect(f); f.connect(g); g.connect(out); n.start(); crowd = g;
    }
    if (ac.state === 'suspended') ac.resume().catch(() => {});
  }
  const ok = (k, gap) => { if (!ac || !on || ac.state !== 'running') return false; const t = ac.currentTime; if (t - (last[k] || -9) < gap) return false; last[k] = t; return true; };
  function tone(f0, f1, len, vol, type, at) { const t = ac.currentTime + (at || 0), o = ac.createOscillator(), g = ac.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + len); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(g); g.connect(out); o.start(t); o.stop(t + len + 0.02); }
  function noise(f, q, len, vol, type, at) { const t = ac.currentTime + (at || 0), n = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); n.buffer = nb; b.type = type || 'bandpass'; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len); n.connect(b); b.connect(g); g.connect(out); n.start(t, Math.random() * 2); n.stop(t + len + 0.02); }
  const whistle = (len, at) => { tone(2350, 2300, len, 0.12, 'square', at); tone(2480, 2440, len, 0.09, 'sine', at); noise(2400, 6, len, 0.3, 'bandpass', at); };
  function swell(v, len) { if (!crowd) return; const t = ac.currentTime; crowd.gain.cancelScheduledValues(t); crowd.gain.setTargetAtTime(v, t, 0.12); crowd.gain.setTargetAtTime(0.09, t + len, 0.9); }
  const pow = [() => { tone(1800, 500, 0.5, 0.2, 'triangle'); noise(5200, 2, 0.5, 0.4, 'highpass'); }, () => tone(130, 420, 0.45, 0.35, 'sawtooth'), () => noise(700, 0.7, 0.7, 1.1), () => { [0, .07, .14].forEach(a => { tone(150, 60, 0.12, 0.5, 'square', a); }); }, () => { [523, 659, 784].forEach((f, i) => tone(f, f, 0.2, 0.2, 'triangle', i * 0.07)); }, () => tone(220, 880, 0.5, 0.2, 'sawtooth'), () => tone(1300, 260, 0.45, 0.25, 'square'), () => noise(1100, 0.5, 1.3, 1)];
  window.Sfx = {
    get on() { return on; }, wake, set(v) { on = v; try { localStorage.setItem('kelle-snd', v ? '1' : '0'); } catch (e) { /* blocked */ } if (out) out.gain.value = v ? 0.8 : 0; },
    ambient(v) { if (crowd) crowd.gain.setTargetAtTime(v ? 0.09 : 0, ac.currentTime, 0.5); },
    play(e, me) {
      if (!ac) return;
      if (e.k === 'kick' && ok('kick', 0.05)) { tone(e.f ? 240 : 190, 55, 0.16, e.f ? 0.9 : 0.6); noise(e.f ? 900 : 1700, 0.8, e.f ? 0.4 : 0.07, 0.7); }
      else if (e.k === 'head' && e.v > 170 && ok('head', 0.09)) tone(330, 130, 0.11, Math.min(0.5, e.v / 1600 + 0.12));
      else if (e.k === 'ground' && ok('ground', 0.08)) { tone(150, 60, 0.12, Math.min(0.5, e.v / 1500)); noise(900, 1, 0.05, Math.min(0.4, e.v / 1800)); }
      else if (e.k === 'post' && ok('post', 0.1)) { tone(920, 880, 0.5, 0.25, 'triangle'); tone(2210, 2150, 0.35, 0.12); swell(0.24, 0.5); }
      else if (e.k === 'wall' && ok('wall', 0.1)) tone(120, 50, 0.2, 0.7, 'square');
      else if (e.k === 'swing' && ok('sw' + e.i, 0.1)) noise(1500, 0.8, 0.09, 0.22);
      else if (e.k === 'jump' && ok('j' + e.i, 0.1)) tone(240, 430, 0.1, 0.1, 'triangle');
      else if ((e.k === 'foul' || e.k === 'burn') && ok('foul', 0.1)) { tone(170, 60, 0.22, 0.6, 'square'); noise(600, 0.8, 0.2, 0.7); }
      else if (e.k === 'pow') pow[e.id]();
      else if (e.k === 'tick' || e.k === 'last') tone(e.k === 'last' ? 990 : 660, e.k === 'last' ? 990 : 660, 0.12, 0.22, 'triangle');
      else if (e.k === 'whistle') whistle(0.34);
      else if (e.k === 'gold') { whistle(0.2); whistle(0.4, 0.28); }
      else if (e.k === 'over') { whistle(0.22); whistle(0.22, 0.32); whistle(0.8, 0.64); swell(0.5, 2); }
      else if (e.k === 'goal') { swell(0.75, 1.6); noise(3000, 0.6, 0.35, 0.5); if (e.i === me) [523, 659, 784, 1046].forEach((f, i) => tone(f, f, 0.26, 0.2, 'triangle', 0.1 + i * 0.09)); else tone(300, 150, 0.5, 0.2, 'triangle', 0.1); }
    }
  };
})();
