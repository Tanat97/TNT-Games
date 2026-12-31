/* PEYİN FERMASI — onlayn otaq (PeerJS), 4 nəfərədək. Fermanı otağı quran hesablayır (sim.js) və paylayır;
   hər kəs öz fermerini özü idarə edir. Dostlar istənilən vaxt qoşula və qayıda bilər.
   Səsli söhbəti platforma (tnt.js + voice.js) bu otağın adı ilə özü açır. */
(function () {
  'use strict';
  const PFX = 'tnt-peyin-v1-', LIB = 'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js', MAX = 4, SILENT = 12000, SN = 6;
  const rid = n => Array.from(crypto.getRandomValues(new Uint32Array(n)), x => x.toString(36)).join('');
  const KEY = 'peyin1-key' + (window.name || ''); let key = null;
  try { key = sessionStorage.getItem(KEY); } catch (e) { /* blocked */ }
  if (!key) { key = rid(4); try { sessionStorage.setItem(KEY, key); } catch (e) { /* blocked */ } }
  const N = window.PNet = { on: false, host: false, code: '', me: 0, seats: [], MAX, SN, create, join, leave, state, ask, cast, to, flow, hooks: { room() {}, state() {}, ask() {}, world() {}, seat() {}, end() {}, status() {} } };
  let peer = null, conns = [], up = null, timer = 0, retry = 0, tries = 0, heard = 0, name = '', gen = 0;
  const lib = () => window.Peer ? Promise.resolve(true) : new Promise(ok => { const s = document.createElement('script'); s.src = LIB; s.onload = () => ok(!!window.Peer); s.onerror = () => { s.remove(); ok(false); }; document.head.append(s); });
  const tx = (c, m) => { try { if (c && c.open) c.send(m); } catch (e) { /* the close event follows */ } };
  const text = (v, d) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, 14) || d;
  const busy = c => c && c.dataChannel && c.dataChannel.bufferedAmount > 24000;
  const fine = a => Array.isArray(a) && a.length === SN && a.every(v => typeof v === 'number' && isFinite(v) && Math.abs(v) < 1e7);
  function close() {
    clearInterval(timer); clearTimeout(retry); gen++; const p = peer, cs = conns.concat(up || []); peer = up = null; conns = [];
    if (p) setTimeout(() => { cs.forEach(c => { try { c.close(); } catch (e) { /* closed */ } }); try { p.destroy(); } catch (e) { /* gone */ } }, 250);
    Object.assign(N, { on: false, host: false, code: '', seats: [], me: 0 }); tries = heard = 0;
  }
  function leave() { if (N.host) conns.forEach(c => tx(c, { t: 'bye' })); else tx(up, { t: 'bye' }); close(); }
  function fail(why) { const was = N.on; close(); N.hooks.end(why, was); }
  /* ---------- otaq sahibi ---------- */
  async function create(who) {
    leave(); name = text(who, 'Oyunçu'); N.hooks.status('wait'); const g = gen; if (!await lib()) { if (g === gen) N.hooks.status('nolib'); return; } if (g !== gen) return;
    const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', code = Array.from(crypto.getRandomValues(new Uint8Array(5)), x => abc[x % 32]).join(''), p = peer = new window.Peer(PFX + code.toLowerCase());
    p.on('open', () => { if (p !== peer || N.on) return; N.on = N.host = true; N.code = code; N.seats = [{ key, name }, null, null, null]; N.me = 0; timer = setInterval(beat, 1000); N.hooks.status(''); N.hooks.room(true); });
    p.on('connection', wire);
    p.on('error', e => { if (p !== peer) return; if (e.type === 'unavailable-id') create(who); else if (!N.on) { close(); N.hooks.status('error'); } });
    p.on('disconnected', () => setTimeout(() => { try { if (p === peer && !p.destroyed && p.disconnected) p.reconnect(); } catch (e) { /* next time */ } }, 2000));
  }
  const seatOf = c => N.seats.findIndex(s => s && s.key === c.key);
  function publish() { conns.forEach(c => tx(c, { t: 'meta', L: N.seats.map(s => s ? s.name : 0), me: seatOf(c) })); N.hooks.room(false); }
  function beat() { const n = Date.now(); conns.slice().forEach(c => { if (n - c.at > SILENT) drop(c); else tx(c, { t: 'hb' }); }); }
  function drop(c, bye) {
    if (!conns.includes(c)) return; conns = conns.filter(x => x !== c); try { c.close(); } catch (e) { /* closed */ }
    const i = seatOf(c), s = N.seats[i]; if (!s) return; N.seats[i] = null; N.hooks.seat(bye ? 'left' : 'lost', s.name, i); publish();
  }
  function wire(c) {
    c.at = Date.now();
    c.on('data', m => {
      if (!N.host || c.dead || !m || typeof m !== 'object') return; c.at = Date.now(); if (m.t === 'bye') return drop(c, true);
      const at = conns.includes(c) ? seatOf(c) : -1;
      if (m.t === 's') { if (at > 0 && fine(m.a)) { N.hooks.state(at, m.a); conns.forEach(o => { if (o !== c && !busy(o)) tx(o, { t: 's', i: at, a: m.a }); }); } return; }
      if (m.t === 'q') { if (at > 0 && m.m && typeof m.m === 'object') N.hooks.ask(m.m, at); return; }
      if (m.t !== 'hello') return;
      const k = String(m.key || '').slice(0, 60); if (k.length < 8 || k === key) return; let i = N.seats.findIndex(s => s && s.key === k), fresh = false;
      if (i < 0) {
        i = N.seats.indexOf(null); if (i < 0) { c.dead = true; tx(c, { t: 'no' }); setTimeout(() => { try { c.close(); } catch (e) { /* closed */ } }, 1200); return; }
        const b = text(m.name, 'Oyunçu'); let nm = b, q = 2; while (N.seats.some(s => s && s.name === nm)) nm = b.slice(0, 12) + ' ' + q++; N.seats[i] = { key: k, name: nm }; fresh = true;
      }
      const old = conns.filter(x => x.key === k); conns = conns.filter(x => x.key !== k); c.key = k; conns.push(c); old.forEach(x => { x.dead = true; try { x.close(); } catch (e) { /* closed */ } }); publish(); if (fresh) N.hooks.seat('joined', N.seats[i].name, i);
    });
    c.on('close', () => drop(c)); c.on('error', () => drop(c));
  }
  /* cast: hamıya vacib xəbər; flow: tez-tez gedən vəziyyət (yol doludursa, buraxılır) */
  function cast(m) { if (N.host) conns.forEach(c => tx(c, { t: 'w', m })); }
  function flow(m) { if (N.host) conns.forEach(c => { if (!busy(c)) tx(c, { t: 'w', m }); }); }
  function to(i, m) { const c = conns.find(x => seatOf(x) === i); if (c) tx(c, { t: 'w', m }); }
  function state(a) { if (N.host) conns.forEach(c => { if (!busy(c)) tx(c, { t: 's', i: 0, a }); }); else if (!busy(up)) tx(up, { t: 's', a }); }
  function ask(m) { tx(up, { t: 'q', m }); }
  /* ---------- qonaq ---------- */
  async function join(code, who) {
    code = String(code || '').trim().toUpperCase(); if (!/^[A-Z0-9]{5}$/.test(code)) { N.hooks.status('badcode'); return; }
    leave(); name = text(who, 'Oyunçu'); N.hooks.status('wait'); const g = gen; if (!await lib()) { if (g === gen) N.hooks.status('nolib'); return; } if (g !== gen) return;
    N.code = code; const p = peer = new window.Peer(); let first = true;
    p.on('open', () => { if (p === peer && first) { first = false; link(); timer = setInterval(() => { if (!up) return; tx(up, { t: 'hb' }); if (heard && Date.now() - heard > SILENT) lost(up); }, 2000); } });
    p.on('error', e => { if (p !== peer) return; if (e.type === 'peer-unavailable') { if (N.on) lost(up); else fail('nohost'); } else if (!N.on) fail('error'); });
  }
  function lost(c) { if (!c || c !== up || N.host) return; up = null; heard = 0; try { c.close(); } catch (e) { /* closed */ } if (!N.on) return fail('nohost'); if (++tries > 10) return fail('gone'); N.hooks.seat('again', '', -1); clearTimeout(retry); retry = setTimeout(link, 1500); }
  function link() {
    if (!peer || peer.destroyed || N.host) return;
    if (peer.disconnected) { if (++tries > 10) return fail('gone'); try { peer.reconnect(); } catch (e) { /* next time */ } retry = setTimeout(link, 2500); return; }
    const c = up = peer.connect(PFX + N.code.toLowerCase(), { reliable: true, serialization: 'json' }); if (!c) { up = null; return; } let ok = false;
    c.on('open', () => tx(c, { t: 'hello', key, name }));
    c.on('data', m => {
      if (c !== up || !m || typeof m !== 'object') return; heard = Date.now(); ok = true; tries = 0;
      if (m.t === 'hb') return; if (m.t === 'no') return fail('full'); if (m.t === 'bye') return fail('closed');
      if (m.t === 's') { if (N.on && m.i >= 0 && m.i < MAX && m.i !== N.me && fine(m.a)) N.hooks.state(m.i | 0, m.a); return; }
      if (m.t === 'w') { if (N.on && m.m && typeof m.m === 'object') N.hooks.world(m.m); return; }
      if (m.t !== 'meta' || !Array.isArray(m.L) || !(m.me >= 0 && m.me < MAX)) return; const fresh = !N.on, prev = N.seats;
      N.on = true; N.me = m.me | 0; N.seats = [0, 1, 2, 3].map(i => m.L[i] ? { name: text(m.L[i], 'Oyunçu') } : null); if (fresh) N.hooks.status('');
      if (!fresh) N.seats.forEach((s, i) => { if (i !== N.me && !!s !== !!prev[i]) N.hooks.seat(s ? 'joined' : 'left', (s || prev[i]).name, i); }); N.hooks.room(fresh); if (!fresh) ask({ q: 'full' });
    });
    c.on('close', () => lost(c)); c.on('error', () => lost(c)); setTimeout(() => { if (!ok) lost(c); }, 14000);
  }
  addEventListener('pagehide', leave);
})();
