/* GÜVƏ GƏLDİ — onlayn otaq (PeerJS), 8 nəfərədək. Otağı quran oyunu hesablayır; mesajların mənasını game.js bilir. */
(function () {
  'use strict';
  const PFX = 'tnt-guve-v1-', LIB = 'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js', MAX = 8, SILENT = 9000;
  const rid = n => Array.from(crypto.getRandomValues(new Uint32Array(n)), x => x.toString(36)).join('');
  const KEY = 'guve-key' + (window.name || ''); let key = null;
  try { key = sessionStorage.getItem(KEY); } catch (e) { /* blocked */ }
  if (!key) { key = rid(4); try { sessionStorage.setItem(KEY, key); } catch (e) { /* blocked */ } }
  const N = window.Net = { on: false, host: false, code: '', me: 0, seats: [], playing: false, ping: 0, MAX, create, join, leave, send, all, lock, hooks: { room() {}, msg() {}, seat() {}, end() {}, status() {} } };
  let peer = null, conns = [], up = null, timer = 0, retry = 0, tries = 0, heard = 0, name = '', gen = 0;
  const lib = () => window.Peer ? Promise.resolve(true) : new Promise(ok => { const s = document.createElement('script'); s.src = LIB; s.onload = () => ok(!!window.Peer); s.onerror = () => { s.remove(); ok(false); }; document.head.append(s); });
  const tx = (c, m) => { try { if (c && c.open) c.send(m); } catch (e) { /* the close event follows */ } };
  const text = (v, d) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, 14) || d;
  const busy = c => c && c.dataChannel && c.dataChannel.bufferedAmount > 30000;
  function close() {
    clearInterval(timer); clearTimeout(retry); gen++; const p = peer, cs = conns.concat(up || []); peer = up = null; conns = [];
    if (p) setTimeout(() => { cs.forEach(c => { try { c.close(); } catch (e) { /* closed */ } }); try { p.destroy(); } catch (e) { /* gone */ } }, 250);
    Object.assign(N, { on: false, host: false, playing: false, code: '', seats: [], me: 0, ping: 0 }); tries = heard = 0;
  }
  function leave() { if (N.host) conns.forEach(c => tx(c, { t: 'bye' })); else tx(up, { t: 'bye' }); close(); }
  function fail(why) { close(); N.hooks.end(why); }
  /* ---------- otaq sahibi ---------- */
  async function create(who) {
    leave(); name = text(who, 'Oyunçu'); N.hooks.status('wait'); const g = gen; if (!await lib()) { if (g === gen) N.hooks.status('nolib'); return; } if (g !== gen) return;
    const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', code = Array.from(crypto.getRandomValues(new Uint8Array(5)), x => abc[x % 32]).join(''), p = peer = new window.Peer(PFX + code.toLowerCase());
    p.on('open', () => { if (p !== peer || N.on) return; N.on = N.host = true; N.code = code; N.seats = [{ key, name, off: false }]; N.me = 0; timer = setInterval(beat, 1000); N.hooks.status(''); N.hooks.room(); });
    p.on('connection', wire);
    p.on('error', e => { if (p !== peer) return; if (e.type === 'unavailable-id') create(who); else if (!N.on) { close(); N.hooks.status('error'); } });
    p.on('disconnected', () => setTimeout(() => { try { if (p === peer && !p.destroyed && p.disconnected) p.reconnect(); } catch (e) { /* next time */ } }, 2000));
  }
  const seatOf = c => N.seats.findIndex(s => s.key === c.key);
  function meta(c) { return { t: 'meta', L: N.seats.map(s => [s.name, s.off ? 1 : 0]), me: seatOf(c), p: N.playing ? 1 : 0 }; }
  function publish() { conns.forEach(c => tx(c, meta(c))); N.hooks.room(); }
  function beat() { const now = Date.now(); conns.slice().forEach(c => { if (now - c.at > SILENT) drop(c); else tx(c, { t: 'hb' }); }); }
  function drop(c, bye) {
    if (!conns.includes(c)) return; conns = conns.filter(x => x !== c); try { c.close(); } catch (e) { /* closed */ }
    const i = seatOf(c), s = N.seats[i]; if (!s) return; if (N.playing) s.off = true; else N.seats.splice(i, 1);
    N.hooks.seat(bye ? 'left' : 'lost', s.name, i); publish();
  }
  function wire(c) {
    c.at = Date.now();
    c.on('data', m => {
      if (!N.host || c.dead || !m || typeof m !== 'object') return; c.at = Date.now();
      if (m.t === 'ping') return tx(c, { t: 'pong', v: Number(m.v) || 0 }); if (m.t === 'bye') return drop(c, true);
      if (m.t !== 'hello') { const i = conns.includes(c) ? seatOf(c) : -1; if (i > 0) N.hooks.msg(m, i); return; }
      const k = String(m.key || '').slice(0, 60); if (k.length < 8 || k === key) return; let i = N.seats.findIndex(s => s.key === k);
      const no = w => { c.dead = true; tx(c, { t: 'no', w }); setTimeout(() => { try { c.close(); } catch (e) { /* closed */ } }, 1200); };
      if (i < 0 && N.playing) return no('started'); if (i < 0 && N.seats.length >= MAX) return no('full');
      if (i < 0) { const base = text(m.name, 'Oyunçu'); let nm = base, q = 2; while (N.seats.some(s => s.name === nm)) nm = base.slice(0, 12) + ' ' + q++; i = N.seats.push({ key: k, name: nm, off: false }) - 1; N.hooks.seat('joined', nm, i); } else if (N.seats[i].off) N.hooks.seat('back', N.seats[i].name, i);
      N.seats[i].off = false; const old = conns.filter(x => x.key === k); conns = conns.filter(x => x.key !== k); c.key = k; conns.push(c); old.forEach(x => { x.dead = true; try { x.close(); } catch (e) { /* closed */ } });
      publish(); N.hooks.seat('sync', N.seats[i].name, i);
    });
    c.on('close', () => drop(c)); c.on('error', () => drop(c));
  }
  /* Oyun gedəndə yerlər sabitdir; otağa qayıdanda çıxanlar silinir */
  function lock(v) { N.playing = v; if (N.host) { if (!v) N.seats = N.seats.filter(s => !s.off); publish(); } }
  function all(m, loose) { conns.forEach(c => { if (!(loose && busy(c))) tx(c, m); }); }
  function send(m, seat, loose) { const c = N.host ? conns.find(c => seatOf(c) === seat) : up; if (!(loose && busy(c))) tx(c, m); }
  /* ---------- qonaq ---------- */
  async function join(code, who) {
    code = String(code || '').trim().toUpperCase(); if (!/^[A-Z0-9]{5}$/.test(code)) { N.hooks.status('badcode'); return; }
    leave(); name = text(who, 'Oyunçu'); N.hooks.status('wait'); const g = gen; if (!await lib()) { if (g === gen) N.hooks.status('nolib'); return; } if (g !== gen) return;
    N.code = code; const p = peer = new window.Peer(); let first = true;
    p.on('open', () => { if (p === peer && first) { first = false; link(); timer = setInterval(() => { if (!up) return; tx(up, { t: 'ping', v: performance.now() }); if (heard && Date.now() - heard > SILENT) lost(up); }, 1000); } });
    p.on('error', e => { if (p !== peer) return; if (e.type === 'peer-unavailable') { if (N.on) lost(up); else fail('nohost'); } else if (!N.on) fail('error'); });
  }
  function lost(c) { if (!c || c !== up || N.host) return; up = null; heard = 0; try { c.close(); } catch (e) { /* closed */ } if (!N.on) return fail('nohost'); if (++tries > 12) return fail('gone'); N.hooks.seat('again', '', -1); clearTimeout(retry); retry = setTimeout(link, 1500); }
  function link() {
    if (!peer || peer.destroyed || N.host) return;
    if (peer.disconnected) { if (++tries > 12) return fail('gone'); try { peer.reconnect(); } catch (e) { /* next time */ } retry = setTimeout(link, 2500); return; }
    const c = up = peer.connect(PFX + N.code.toLowerCase(), { reliable: true, serialization: 'json' }); if (!c) { up = null; return; } let ok = false;
    c.on('open', () => tx(c, { t: 'hello', key, name }));
    c.on('data', m => {
      if (c !== up || !m || typeof m !== 'object') return; heard = Date.now(); ok = true; tries = 0;
      if (m.t === 'hb') return; if (m.t === 'pong') { N.ping = clamp(Math.round(performance.now() - Number(m.v)), 0, 9999) || 0; return; }
      if (m.t === 'no') return fail(m.w === 'full' ? 'full' : 'started'); if (m.t === 'bye') return fail('closed');
      if (m.t !== 'meta') { if (N.on) N.hooks.msg(m, 0); return; }
      if (!Array.isArray(m.L) || !(m.me >= 0 && m.me < m.L.length)) return; const fresh = !N.on;
      N.on = true; N.seats = m.L.slice(0, MAX).map(x => ({ name: text(x && x[0], 'Oyunçu'), off: !!(x && x[1]) })); N.me = m.me | 0; N.playing = !!m.p; if (fresh) N.hooks.status(''); N.hooks.room();
    });
    c.on('close', () => lost(c)); c.on('error', () => lost(c)); setTimeout(() => { if (!ok) lost(c); }, 14000);
  }
  addEventListener('pagehide', leave);
})();
