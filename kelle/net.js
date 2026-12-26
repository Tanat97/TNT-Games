/* KƏLLƏ TOPU — onlayn otaq (PeerJS), 2 nəfər. Matçı otaq sahibi hesablayır və vəziyyəti göndərir;
   qonaq düymələrini göndərir, öz hərəkətini isə gözləmədən qabaqcadan hesablayır (game.js). */
(function () {
  'use strict';
  const PFX = 'tnt-kelle-v1-', LIB = 'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js', MAX = 2, SILENT = 9000;
  const rid = n => Array.from(crypto.getRandomValues(new Uint32Array(n)), x => x.toString(36)).join('');
  const KEY = 'kelle-key' + (window.name || ''); let key = null;
  try { key = sessionStorage.getItem(KEY); } catch (e) { /* blocked */ }
  if (!key) { key = rid(4); try { sessionStorage.setItem(KEY, key); } catch (e) { /* blocked */ } }
  const N = window.Net = { on: false, host: false, code: '', me: 0, seats: [], ping: 0, clock: null, MAX, create, join, leave, state, event, hooks: { room() {}, state() {}, event() {}, seat() {}, end() {}, status() {} } };
  let peer = null, conns = [], up = null, timer = 0, retry = 0, tries = 0, heard = 0, name = '', gen = 0, off = 0, rtt = 1e9, base = 0, latest = [];
  const lib = () => window.Peer ? Promise.resolve(true) : new Promise(ok => { const s = document.createElement('script'); s.src = LIB; s.onload = () => ok(!!window.Peer); s.onerror = () => { s.remove(); ok(false); }; document.head.append(s); });
  const tx = (c, m) => { try { if (c && c.open) c.send(m); } catch (e) { /* the close event follows */ } };
  const text = (v, d) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, 14) || d;
  const busy = c => c && c.dataChannel && c.dataChannel.bufferedAmount > 20000, now = () => performance.now() / 1000;
  const fine = a => Array.isArray(a) && a.length > 0 && a.length <= 90 && a.every(v => typeof v === 'number' && isFinite(v) && Math.abs(v) < 1e7);
  function close() {
    clearInterval(timer); clearTimeout(retry); gen++; const p = peer, cs = conns.concat(up || []); peer = up = null; conns = []; latest = []; rtt = 1e9;
    if (p) setTimeout(() => { cs.forEach(c => { try { c.close(); } catch (e) { /* closed */ } }); try { p.destroy(); } catch (e) { /* gone */ } }, 250);
    Object.assign(N, { on: false, host: false, code: '', seats: [], me: 0, ping: 0, clock: null }); tries = heard = 0;
  }
  function leave() { if (N.host) conns.forEach(c => tx(c, { t: 'bye' })); else tx(up, { t: 'bye' }); close(); }
  function fail(why) { const was = N.on; close(); N.hooks.end(why, was); }
  /* ---------- otaq sahibi ---------- */
  async function create(who) {
    leave(); name = text(who, 'Oyunçu'); N.hooks.status('wait'); const g = gen; if (!await lib()) { if (g === gen) N.hooks.status('nolib'); return; } if (g !== gen) return;
    const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', code = Array.from(crypto.getRandomValues(new Uint8Array(5)), x => abc[x % 32]).join(''), p = peer = new window.Peer(PFX + code.toLowerCase());
    p.on('open', () => { if (p !== peer || N.on) return; N.on = N.host = true; N.code = code; N.seats = [{ key, name }, null]; N.me = 0; base = now(); N.clock = () => now() - base; timer = setInterval(beat, 1000); N.hooks.status(''); N.hooks.room(true); });
    p.on('connection', wire);
    p.on('error', e => { if (p !== peer) return; if (e.type === 'unavailable-id') create(who); else if (!N.on) { close(); N.hooks.status('error'); } });
    p.on('disconnected', () => setTimeout(() => { try { if (p === peer && !p.destroyed && p.disconnected) p.reconnect(); } catch (e) { /* next time */ } }, 2000));
  }
  const seatOf = c => N.seats.findIndex(s => s && s.key === c.key);
  function publish() { conns.forEach(c => tx(c, { t: 'meta', L: N.seats.map(s => s ? s.name : 0), me: seatOf(c) })); N.hooks.room(false); }
  function beat() { const n = Date.now(); conns.slice().forEach(c => { if (n - c.at > SILENT) drop(c); else tx(c, { t: 'hb' }); }); }
  function drop(c, bye) {
    if (!conns.includes(c)) return; conns = conns.filter(x => x !== c); try { c.close(); } catch (e) { /* closed */ }
    const i = seatOf(c), s = N.seats[i]; if (!s) return; N.seats[i] = null; latest[i] = null; N.hooks.seat(bye ? 'left' : 'lost', s.name, i); publish();
  }
  function wire(c) {
    c.at = Date.now();
    c.on('data', m => {
      if (!N.host || c.dead || !m || typeof m !== 'object') return; c.at = Date.now();
      if (m.t === 'ping') return tx(c, { t: 'pong', v: Number(m.v) || 0, c: now() - base }); if (m.t === 'bye') return drop(c, true);
      const at = conns.includes(c) ? seatOf(c) : -1;
      if (m.t === 's') { if (at > 0 && fine(m.a)) { latest[at] = m.a; N.hooks.state(at, m.a); } return; }
      if (m.t === 'e') { if (at > 0) { spread(m, at); N.hooks.event(m, at); } return; }
      if (m.t !== 'hello') return;
      const k = String(m.key || '').slice(0, 60); if (k.length < 8 || k === key) return; let i = N.seats.findIndex(s => s && s.key === k);
      if (i < 0) {
        i = N.seats.indexOf(null); if (i < 0) { c.dead = true; tx(c, { t: 'no' }); setTimeout(() => { try { c.close(); } catch (e) { /* closed */ } }, 1200); return; }
        const b = text(m.name, 'Oyunçu'); let nm = b, q = 2; while (N.seats.some(s => s && s.name === nm)) nm = b.slice(0, 12) + ' ' + q++; N.seats[i] = { key: k, name: nm }; N.hooks.seat('joined', nm, i);
      }
      const old = conns.filter(x => x.key === k); conns = conns.filter(x => x.key !== k); c.key = k; conns.push(c); old.forEach(x => { x.dead = true; try { x.close(); } catch (e) { /* closed */ } }); publish(); if (old.length) N.hooks.seat('back', '', i);
    });
    c.on('close', () => drop(c)); c.on('error', () => drop(c));
  }
  function spread(m, from) { const o = Object.assign({}, m, { t: 'e', from }); conns.forEach(c => { if (seatOf(c) !== from) tx(c, o); }); }
  /* Öz vəziyyətin: qonaq göndərir, otaq sahibi hamınınkını bir mesajda paylayır */
  function state(a) {
    if (!N.host) { if (!up || !up.open || busy(up)) return false; tx(up, { t: 's', a }); return true; }
    latest[0] = a; const all = []; latest.forEach((v, i) => { if (v) all.push([i, v]); }); conns.forEach(c => { if (!busy(c)) { const me = seatOf(c), L = all.filter(x => x[0] !== me); if (L.length) tx(c, { t: 'S', L }); } }); for (let i = 1; i < MAX; i++) latest[i] = null;
  }
  function event(m) { if (N.host) spread(m, 0); else tx(up, Object.assign({}, m, { t: 'e' })); }
  /* ---------- qonaq ---------- */
  async function join(code, who) {
    code = String(code || '').trim().toUpperCase(); if (!/^[A-Z0-9]{5}$/.test(code)) { N.hooks.status('badcode'); return; }
    leave(); name = text(who, 'Oyunçu'); N.hooks.status('wait'); const g = gen; if (!await lib()) { if (g === gen) N.hooks.status('nolib'); return; } if (g !== gen) return;
    N.code = code; const p = peer = new window.Peer(); let first = true;
    p.on('open', () => { if (p === peer && first) { first = false; link(); timer = setInterval(() => { if (!up) return; ask(); if (heard && Date.now() - heard > SILENT) lost(up); }, 1000); } });
    p.on('error', e => { if (p !== peer) return; if (e.type === 'peer-unavailable') { if (N.on) lost(up); else fail('nohost'); } else if (!N.on) fail('error'); });
  }
  const ask = () => tx(up, { t: 'ping', v: now() });
  function lost(c) { if (!c || c !== up || N.host) return; up = null; heard = 0; try { c.close(); } catch (e) { /* closed */ } if (!N.on) return fail('nohost'); if (++tries > 10) return fail('gone'); N.hooks.seat('again', '', -1); clearTimeout(retry); retry = setTimeout(link, 1500); }
  function link() {
    if (!peer || peer.destroyed || N.host) return;
    if (peer.disconnected) { if (++tries > 10) return fail('gone'); try { peer.reconnect(); } catch (e) { /* next time */ } retry = setTimeout(link, 2500); return; }
    const c = up = peer.connect(PFX + N.code.toLowerCase(), { reliable: true, serialization: 'json' }); if (!c) { up = null; return; } let ok = false;
    c.on('open', () => { tx(c, { t: 'hello', key, name }); if (c === up) ask(); });
    c.on('data', m => {
      if (c !== up || !m || typeof m !== 'object') return; heard = Date.now(); ok = true; tries = 0;
      if (m.t === 'hb') return;
      if (m.t === 'pong') { const n = now(), d = n - Number(m.v), k = Number(m.c); if (!(d >= 0 && d < 30) || !isFinite(k)) return; N.ping = Math.round(d * 1000); rtt = rtt * 1.05 + 0.001; if (d <= rtt || !N.clock) { rtt = d; off = k + d / 2 - n; } N.clock = () => now() + off; return; }
      if (m.t === 'no') return fail('full'); if (m.t === 'bye') return fail('closed');
      if (m.t === 'S') { if (N.on && Array.isArray(m.L)) m.L.forEach(x => { if (Array.isArray(x) && x[0] >= 0 && x[0] < MAX && x[0] !== N.me && fine(x[1])) N.hooks.state(x[0] | 0, x[1]); }); return; }
      if (m.t === 'e') { if (N.on && m.from >= 0 && m.from < MAX) N.hooks.event(m, m.from | 0); return; }
      if (m.t !== 'meta' || !Array.isArray(m.L) || !(m.me >= 0 && m.me < MAX)) return; const fresh = !N.on, prev = N.seats;
      N.on = true; N.me = m.me | 0; N.seats = [0, 1].map(i => m.L[i] ? { name: text(m.L[i], 'Oyunçu') } : null); if (fresh) N.hooks.status('');
      if (!fresh) N.seats.forEach((s, i) => { if (i !== N.me && !!s !== !!prev[i]) N.hooks.seat(s ? 'joined' : 'left', (s || prev[i]).name, i); }); N.hooks.room(fresh);
    });
    c.on('close', () => lost(c)); c.on('error', () => lost(c)); setTimeout(() => { if (!ok) lost(c); }, 14000);
  }
  addEventListener('pagehide', leave);
})();
