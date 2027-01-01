// Team communication without a microphone: pings (Z) and preset voice lines (B, then 1-8).
// A line goes to the host, which puts it in the snapshot events, so every teammate hears the speaker's
// recorded radio line, sees it in the chat feed and, for pings, a marker at the spot for a few seconds.
import * as THREE from 'three';
import { SURVIVORS } from './config.js?v=3';

export const LINES = [
  { k: 'here',   az: 'Bura gəlin!',        en: 'Over here!' },
  { k: 'help',   az: 'Kömək edin!',        en: 'Help me!' },
  { k: 'zombie', az: 'Diqqət, zombi!',     en: 'Zombie, watch out!' },
  { k: 'ammo',   az: 'Patron lazımdır!',   en: 'Need ammo!' },
  { k: 'medkit', az: 'Dərman lazımdır!',   en: 'Need a medkit!' },
  { k: 'wait',   az: 'Gözləyin!',          en: 'Wait up!' },
  { k: 'go',     az: 'Gedək!',             en: "Let's go!" },
  { k: 'thanks', az: 'Sağ olun!',          en: 'Thanks!' },
];
const EXTRA = {
  ping: { az: 'Bura!', en: 'Here!' },
  item: { az: 'Bura baxın, burada bir şey var!', en: 'Look, something here!' },
  down: { az: 'Yıxıldım, qaldırın məni!', en: "I'm down, pick me up!" },
};
const text = (k, lang) => { const l = LINES.find(x => x.k === k) || EXTRA[k]; return l ? (l[lang] || l.az) : k; };
const COL = { ping: '#ffd34d', here: '#ffd34d', zombie: '#ff4d3d', item: '#5fd3ff', help: '#ff8a3d', down: '#ff8a3d' };

export class Comms {
  constructor(client) {
    this.c = client; this.open = false; this.last = 0; this.marks = [];
    const hud = document.getElementById('hud');
    this.wheel = document.createElement('div'); this.wheel.id = 'qwheel'; hud.append(this.wheel);
    this.feed = document.createElement('div'); this.feed.id = 'qfeed'; hud.append(this.feed);
    this.layer = document.createElement('div'); this.layer.id = 'qmarks'; hud.append(this.layer);
    this.draw();
  }
  get lang() { return this.c.settings.lang || 'az'; }
  draw() {
    this.wheel.classList.toggle('on', this.open);
    this.wheel.innerHTML = `<b>${this.lang === 'az' ? 'Hazır sözlər' : 'Quick lines'}</b>` + LINES.map((l, i) => `<div><kbd>${i + 1}</kbd>${l[this.lang] || l.az}</div>`).join('')
      + `<small>${this.lang === 'az' ? 'Z: nişan aldığın yerə işarə · V: mikrofon' : 'Z: ping where you aim · V: microphone'}</small>`;
  }
  // returns true when the key was used here (so digits don't switch weapons while the list is open)
  key(code) {
    if (code === 'KeyB') { this.open = !this.open; this.draw(); return true; }
    if (code === 'KeyZ') { this.ping(); return true; }
    if (code === 'KeyV') { this.mic(); return true; }
    if (this.open && /^Digit[1-8]$/.test(code)) { this.say(LINES[+code.slice(5) - 1].k); this.open = false; this.draw(); return true; }
    if (this.open && code === 'Escape') { this.open = false; this.draw(); return true; }
    return false;
  }
  mic() {
    try {
      const V = window.parent !== window && window.parent.TNTVoice;
      const v = V && V.core;
      if (!v || v.dead) { this.c.ui.message(this.lang === 'az' ? 'Səsli söhbət onlayn otaqda işləyir' : 'Voice chat works in an online room', 2.5); return; }
      v.setMic(!v.mic);
      setTimeout(() => this.c.ui.message(v.err ? v.err : (v.mic ? (this.lang === 'az' ? 'Mikrofon açıqdır' : 'Microphone on') : (this.lang === 'az' ? 'Mikrofon bağlıdır' : 'Microphone off')), 2.5), 400);
    } catch (e) { this.c.ui.message(this.lang === 'az' ? 'Səsli söhbət bu səhifədə yoxdur' : 'Voice chat is not available here', 2.5); }
  }
  ok() { const n = performance.now(); if (n - this.last < 900) return false; this.last = n; return true; }
  say(k, pos) {
    if (!this.ok()) return;
    const m = { t: 'comm', k };
    if (pos) m.p = [+pos.x.toFixed(2), +pos.y.toFixed(2), +pos.z.toFixed(2)];
    this.c.session.send(m);
  }
  ping() {
    const cam = this.c.world.camera, o = cam.position, d = new THREE.Vector3(); cam.getWorldDirection(d);
    const wh = this.c.cw.raycast(o.x, o.y, o.z, d.x, d.y, d.z, 80);
    let best = wh.t, kind = 'ping';
    for (const z of this.c.zombies.values()) {
      if (z.anim === 4) continue;
      const v = new THREE.Vector3(z.x - o.x, 1.2 * (z.scale || 1) - o.y, z.z - o.z), t = v.dot(d);
      if (t > 0 && t < best && v.lengthSq() - t * t < 0.9 * 0.9) { best = t; kind = 'zombie'; }
    }
    for (const u of this.c.interactables()) {
      if (u.kind !== 'pickup') continue;
      const v = new THREE.Vector3(u.x - o.x, u.y - o.y, u.z - o.z), t = v.dot(d);
      if (t > 0 && t < best + 1 && v.lengthSq() - t * t < 0.7 * 0.7) { best = t; kind = 'item'; }
    }
    const p = o.clone().addScaledVector(d, Math.min(best, 80) - 0.2);
    this.say(kind, p);
  }
  // host-relayed event {k:'comm', id, c, p}
  onEvent(e) {
    const ch = this.c.charOf ? this.c.charOf(e.id) : 0;
    const who = this.c.nameOf(e.id), line = text(e.c, this.lang);
    this.c.audio.voice(`assets/vo/${ch}_${e.c}.mp3`, e.id === this.c.session.localId ? 0.75 : 1);
    const row = document.createElement('div');
    row.innerHTML = `<b style="color:${(SURVIVORS[ch] || SURVIVORS[0]).color}">${who}:</b> ${line}`;
    this.feed.append(row); setTimeout(() => row.remove(), 6000);
    while (this.feed.children.length > 5) this.feed.firstChild.remove();
    if (e.p) {
      const el = document.createElement('div'); el.className = 'qmark'; el.style.setProperty('--c', COL[e.c] || '#ffd34d');
      el.innerHTML = `<i></i><span>${who}</span><em></em>`; this.layer.append(el);
      this.marks.push({ el, pos: new THREE.Vector3(...e.p), t: 7 });
    }
  }
  update(dt) {
    const cam = this.c.world.camera, W = innerWidth, H = innerHeight, v = new THREE.Vector3();
    this.marks = this.marks.filter(m => {
      m.t -= dt; if (m.t <= 0) { m.el.remove(); return false; }
      v.copy(m.pos).project(cam);
      const behind = v.z > 1;
      let x = (v.x * 0.5 + 0.5) * W, y = (-v.y * 0.5 + 0.5) * H;
      if (behind) { x = W - x; y = H - 40; }
      x = Math.max(30, Math.min(W - 30, x)); y = Math.max(40, Math.min(H - 40, y));
      m.el.style.transform = `translate(${x}px, ${y}px)`;
      m.el.style.opacity = Math.min(1, m.t / 0.6);
      m.el.querySelector('em').textContent = Math.round(m.pos.distanceTo(cam.position)) + ' m';
      return true;
    });
  }
  dispose() { this.wheel.remove(); this.feed.remove(); this.layer.remove(); }
}
