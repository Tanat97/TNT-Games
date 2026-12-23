/* KÖZ KARVANI — onlayn otaq (PeerJS). Otağı quran oyunu hesablayır, qalanları düymələrini göndərir və
   vəziyyəti alır. Bu faylda rəsm yoxdur: oyuna yalnız hooks vasitəsilə xəbər verilir. */
(function () {
  'use strict';
  const PFX = 'tnt-koz-v1-', LIB = 'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js', MAX = 4, SILENT = 6000;
  const rid = n => Array.from(crypto.getRandomValues(new Uint32Array(n)), x => x.toString(36)).join('');
  let key = null;
  try { key = sessionStorage.getItem('koz-key'); } catch (e) { /* blocked */ }
  if (!key) { key = rid(4); try { sessionStorage.setItem('koz-key', key); } catch (e) { /* blocked */ } }

  const N = window.KozNet = {
    on: false, host: false, code: '', me: 0, members: [], playing: false,
    hooks: { room() {}, world() {}, snap() {}, end() {}, toast() {}, status() {} },
    create, join, leave, start, toRoom, sendInput, sendSnap, take, waiting, ping: 0
  };
  let peer = null, conns = [], up = null, seats = [], timer = 0, retry = 0, tries = 0, heard = 0, name = '', run = 0, level = 0, out = 0, seen = 0, gen = 0;

  function lib() {
    if (window.Peer) return Promise.resolve(true);
    return new Promise(ok => { const s = document.createElement('script'); s.src = LIB; s.onload = () => ok(!!window.Peer); s.onerror = () => { s.remove(); ok(false); }; document.head.append(s); });
  }
  const tx = (c, m) => { try { if (c && c.open) c.send(m); } catch (e) { /* the close event follows */ } };
  const text = (v, d) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, 14) || d;
  const int = (v, lo, hi) => { v = Math.floor(Number(v)); return v >= lo && v <= hi ? v : null; };

  function close() {
    clearInterval(timer); clearTimeout(retry); gen++;
    const p = peer, cs = conns.concat(up || []); peer = up = null; conns = []; seats = [];
    // give the goodbye message a moment to leave
    if (p) setTimeout(() => { cs.forEach(c => { try { c.close(); } catch (e) { /* closed */ } }); try { p.destroy(); } catch (e) { /* gone */ } }, 250);
    N.on = N.host = N.playing = false; N.code = ''; N.members = []; N.me = 0; run = level = out = seen = tries = heard = 0;
  }
  function leave() { if (N.host) conns.forEach(c => tx(c, { t: 'bye' })); else tx(up, { t: 'bye' }); close(); }
  function fail(why) { close(); N.hooks.end(why); }

  /* ---------- host ---------- */
  async function create(who) {
    leave(); name = text(who, 'Oyunçu'); N.hooks.status('wait'); const g = gen;
    if (!await lib()) { if (g === gen) N.hooks.status('nolib'); return; }
    if (g !== gen) return;
    const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', code = Array.from(crypto.getRandomValues(new Uint8Array(5)), x => abc[x % 32]).join('');
    const p = peer = new window.Peer(PFX + code.toLowerCase());
    p.on('open', () => {
      if (p !== peer || N.on) return;
      N.on = N.host = true; N.code = code; seats = [{ key, name, off: 0, q: [], last: 0, n: -1 }]; run = Date.now() % 1e9; publish(); N.hooks.status('');
      timer = setInterval(hostBeat, 1000);
    });
    p.on('connection', wire);
    p.on('error', e => { if (p !== peer) return; if (e.type === 'unavailable-id') create(who); else if (!N.on) { close(); N.hooks.status('error'); } });
    p.on('disconnected', () => setTimeout(() => { try { if (p === peer && !p.destroyed && p.disconnected) p.reconnect(); } catch (e) { /* next time */ } }, 2000));
  }
  function meta(c) { return { t: 'meta', q: ++out, L: seats.map(s => ({ n: s.name, o: s.off ? 1 : 0 })), me: seats.findIndex(s => s.key === c.key), p: N.playing ? 1 : 0, r: run, lv: level }; }
  function publish() {
    N.members = seats.map(s => ({ name: s.name, off: !!s.off })); N.me = seats.findIndex(s => s.key === key);
    conns.forEach(c => tx(c, meta(c))); N.hooks.room();
  }
  function hostBeat() {
    const now = Date.now();
    conns.slice().forEach(c => { if (now - c.at > SILENT) drop(c, false); else tx(c, meta(c)); });
  }
  function drop(c, bye) {
    if (!conns.includes(c)) return;
    conns = conns.filter(x => x !== c); try { c.close(); } catch (e) { /* closed */ }
    const s = seats.find(x => x.key === c.key); if (!s) return;
    if (N.playing) { s.off = Date.now(); s.q = []; s.last = 0; } else seats = seats.filter(x => x !== s);
    N.hooks.toast(bye ? 'left' : 'lost', s.name); publish();
  }
  function wire(c) {
    c.at = Date.now();
    c.on('data', m => {
      if (!N.host || c.dead || !m || typeof m !== 'object') return;
      c.at = Date.now();
      if (m.t === 'ping') return tx(c, { t: 'pong', v: Number(m.v) || 0 });
      if (m.t === 'bye') return drop(c, true);
      if (m.t === 'in') {
        const s = conns.includes(c) && seats.find(x => x.key === c.key), n = int(m.n, 0, 1e9);
        if (!s || !N.playing || m.r !== run || n === null || !Array.isArray(m.b)) return;
        // each message repeats the last few inputs, so a lost packet costs nothing
        m.b.slice(-12).forEach((b, i, all) => { const k = n - all.length + 1 + i; if (k > s.top) { s.top = k; s.q.push({ n: k, b: int(b, 0, 7) || 0 }); } });
        while (s.q.length > 8) { const old = s.q.shift(); s.q[0].b |= old.b & 4; }
        return;
      }
      if (m.t !== 'hello') return;
      const k = String(m.key || '').slice(0, 60); if (k.length < 8 || k === key) return;
      let s = seats.find(x => x.key === k);
      const refuse = why => { c.dead = true; [0, 250, 500, 750].forEach(t => setTimeout(tx, t, c, { t: 'no', w: why })); setTimeout(() => { try { c.close(); } catch (e) { /* closed */ } }, 1500); };
      if (!s && N.playing) return refuse('started');
      if (!s && seats.length >= MAX) return refuse('full');
      if (!s) {
        const base = text(m.name, 'Oyunçu'); let nm = base, i = 2;
        while (seats.some(x => x.name === nm)) nm = base.slice(0, 12) + ' ' + i++;
        s = { key: k, name: nm }; seats.push(s); N.hooks.toast('joined', nm);
      } else if (s.off) N.hooks.toast('back', s.name);
      Object.assign(s, { off: 0, q: [], last: 0, n: -1, top: -1 });
      const old = conns.filter(x => x.key === k); conns = conns.filter(x => x.key !== k); c.key = k; conns.push(c);
      old.forEach(x => { x.dead = true; try { x.close(); } catch (e) { /* closed */ } });
      publish();
    });
    c.on('close', () => drop(c, false));
    c.on('error', () => drop(c, false));
  }
  /* Starts a level for everybody still in the room */
  function start(lv) {
    if (!N.host) return 0;
    seats = seats.filter(s => !s.off);
    if (seats.length < 2) { toRoom(); return 0; }
    seats.forEach(s => { s.q = []; s.last = 0; s.n = s.top = -1; });
    N.playing = true; level = lv; run++; publish(); return seats.length;
  }
  function toRoom() { if (!N.host) return; N.playing = false; seats = seats.filter(s => !s.off); publish(); }
  /* One simulation step worth of remote buttons (bits: 1 left, 2 right, 4 jump) */
  function take() {
    return seats.map(s => {
      if (s.key === key || s.off) return 0;
      const x = s.q.shift(); if (x) { s.n = x.n; s.last = x.b; }
      return s.last;
    });
  }
  function waiting() { return N.members.filter(m => m.off).map(m => m.name); }
  function sendSnap(state, bits) {
    conns.forEach(c => {
      const s = seats.find(x => x.key === c.key), d = c.dataChannel;
      if (s && !(d && d.bufferedAmount > 24000)) tx(c, { t: 's', r: run, a: s.n, s: state, b: bits });
    });
  }

  /* ---------- guest ---------- */
  async function join(code, who) {
    code = String(code || '').trim().toUpperCase();
    if (!/^[A-Z0-9]{5}$/.test(code)) { N.hooks.status('badcode'); return; }
    leave(); name = text(who, 'Oyunçu'); N.hooks.status('wait'); const g = gen;
    if (!await lib()) { if (g === gen) N.hooks.status('nolib'); return; }
    if (g !== gen) return;
    N.code = code; const p = peer = new window.Peer(); let first = true;
    p.on('open', () => { if (p === peer && first) { first = false; link(); timer = setInterval(guestBeat, 1000); } });
    p.on('error', e => {
      if (p !== peer) return;
      if (e.type === 'peer-unavailable') { if (N.on) lost(up); else fail('nohost'); } else if (!N.on) fail('error');
    });
  }
  function guestBeat() { if (!up) return; tx(up, { t: 'ping', v: performance.now() }); if (heard && Date.now() - heard > SILENT) lost(up); }
  function lost(c) {
    if (!c || c !== up || N.host) return;
    up = null; heard = 0; try { c.close(); } catch (e) { /* closed */ }
    if (!N.on) return fail('nohost');
    if (++tries > 12) return fail('gone');
    N.hooks.toast('again', ''); clearTimeout(retry); retry = setTimeout(link, 1500);
  }
  function link() {
    if (!peer || peer.destroyed || N.host) return;
    if (peer.disconnected) { if (++tries > 12) return fail('gone'); try { peer.reconnect(); } catch (e) { /* next time */ } retry = setTimeout(link, 2500); return; }
    const c = up = peer.connect(PFX + N.code.toLowerCase(), { reliable: false, serialization: 'json' });
    if (!c) { up = null; return; }
    let ok = false; seen = 0;
    c.on('open', () => tx(c, { t: 'hello', key, name }));
    c.on('data', m => {
      if (c !== up || !m || typeof m !== 'object') return;
      heard = Date.now(); ok = true; tries = 0;
      if (m.t === 'pong') { N.ping = Math.max(0, Math.min(9999, Math.round(performance.now() - Number(m.v)))) || 0; return; }
      if (m.t === 'no') return fail(m.w === 'full' ? 'full' : 'started');
      if (m.t === 'bye') return fail('closed');
      if (m.t === 's') { if (N.playing && m.r === run) N.hooks.snap(m.s, int(m.a, -1, 1e9), Array.isArray(m.b) ? m.b.slice(0, MAX).map(b => int(b, 0, 7) || 0) : []); return; }
      if (m.t !== 'meta' || !(Number(m.q) > seen) || !Array.isArray(m.L)) return;
      seen = Number(m.q);
      const L = m.L.slice(0, MAX).map(x => ({ name: text(x && x.n, 'Oyunçu'), off: !!(x && x.o) })), me = int(m.me, 0, L.length - 1), lv = int(m.lv, 0, 99);
      if (me === null || lv === null) return;
      const fresh = !N.on, before = JSON.stringify([N.members, N.playing, N.me]);
      N.on = true; N.members = L; N.me = me; if (fresh) N.hooks.status('');
      const playing = !!m.p, again = playing && (m.r !== run || !N.playing);
      N.playing = playing; run = m.r; level = lv;
      if (again) N.hooks.world(lv, L.length);
      if (fresh || before !== JSON.stringify([N.members, N.playing, N.me])) N.hooks.room();
    });
    c.on('close', () => lost(c)); c.on('error', () => lost(c));
    setTimeout(() => { if (!ok) lost(c); }, 12000);
  }
  function sendInput(n, bits) { const d = up && up.dataChannel; if (!(d && d.bufferedAmount > 24000)) tx(up, { t: 'in', r: run, n, b: bits }); }

  addEventListener('pagehide', leave);
})();
