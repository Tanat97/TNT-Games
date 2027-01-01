/* OILROT in the browser (TNT Games site): the same bridge the Electron build gives main.js / net.js
   (window.oilrot), built on PeerJS. The room's host opens a Peer named "tnt-oilrot-v1-<code>" and the
   others connect to it, so the site's tnt.js recognises the room: it opens team voice chat for it and
   falls back to its Firebase relay when a direct link cannot be made. Voice is never recorded. */
(function () {
  'use strict';
  if (window.oilrot) return;                     // Electron build: keep its own bridge
  const PFX = 'tnt-oilrot-v1-', LIB = 'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js', SILENT = 15000;
  const hs = {};
  const emit = (ev, ...a) => (hs[ev] || []).slice().forEach(f => { try { f(...a); } catch (e) { console.error(e); } });
  let peer = null, conns = new Map(), up = null, hb = 0, nextId = 1, code = '', gen = 0;
  const lib = () => window.Peer ? Promise.resolve(true) : new Promise(ok => { const s = document.createElement('script'); s.src = LIB; s.onload = () => ok(!!window.Peer); s.onerror = () => { s.remove(); ok(false); }; document.head.append(s); });
  const tx = (c, s) => { try { if (c && c.open) c.send(s); } catch (e) { /* close follows */ } };
  function me() { try { const u = window.parent !== window && window.parent.TNTMe && window.parent.TNTMe(); if (u && u.nick) return String(u.nick).slice(0, 16); } catch (e) { /* standalone */ } return ''; }
  function stop() {
    gen++; clearInterval(hb);
    const p = peer, cs = [...conns.values(), up].filter(Boolean); peer = up = null; conns = new Map(); code = '';
    cs.forEach(c => tx(c, '{"t":"bye"}'));
    if (p) setTimeout(() => { cs.forEach(c => { try { c.close(); } catch (e) { /* closed */ } }); try { p.destroy(); } catch (e) { /* gone */ } }, 200);
    try { if (window.TNT && TNT.room) TNT.room(null); } catch (e) { /* platform optional */ }
    return Promise.resolve();
  }
  function hostLan() {
    return new Promise(async done => {
      await stop(); const g = gen;
      if (!await lib()) return done({ ok: false, error: 'Onlayn kitabxana yüklənmədi. İnterneti yoxlayın.' });
      if (g !== gen) return done({ ok: false, error: '' });
      const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
      const open = () => {
        code = Array.from(crypto.getRandomValues(new Uint8Array(5)), x => abc[x % 32]).join('');
        const p = peer = new window.Peer(PFX + code.toLowerCase(), window.OILROT_PEER_OPTS);
        p.on('open', () => {
          if (p !== peer) return;
          hb = setInterval(() => { const n = Date.now(); conns.forEach((c, id) => { if (n - c.at > SILENT) lost(id); else tx(c, '{"t":"ping"}'); }); }, 2000);
          try { if (window.TNT && TNT.room) TNT.room('#' + code, true); } catch (e) { /* platform optional */ }
          done({ ok: true, code });
        });
        p.on('connection', c => {
          const id = 'p' + (nextId++); c.at = Date.now();
          c.on('open', () => { conns.set(id, c); emit('net:join', id); });
          c.on('data', d => { c.at = Date.now(); if (typeof d !== 'string') return; if (d === '{"t":"bye"}') return lost(id); emit('net:msg', id, d); });
          c.on('close', () => lost(id)); c.on('error', () => lost(id));
        });
        p.on('error', e => { if (p !== peer) return; if (e.type === 'unavailable-id') { try { p.destroy(); } catch (x) { /* gone */ } open(); } else if (!code || !conns.size) done({ ok: false, error: 'Onlayn otaq açılmadı (' + e.type + ').' }); });
        p.on('disconnected', () => setTimeout(() => { try { if (p === peer && !p.destroyed && p.disconnected) p.reconnect(); } catch (e) { /* later */ } }, 2000));
      };
      open();
    });
  }
  function lost(id) { const c = conns.get(id); if (!c) return; conns.delete(id); try { c.close(); } catch (e) { /* closed */ } emit('net:leave', id); }
  function joinLan(target) {
    const k = String(target || '').trim().replace(/^#/, '').toUpperCase();
    if (!/^[A-Z0-9]{5}$/.test(k)) return Promise.resolve({ ok: false, error: 'Otaq kodu 5 hərf və ya rəqəmdir.' });
    return new Promise(async done => {
      await stop(); const g = gen;
      if (!await lib()) return done({ ok: false, error: 'Onlayn kitabxana yüklənmədi. İnterneti yoxlayın.' });
      if (g !== gen) return done({ ok: false, error: '' });
      code = k; const p = peer = window.OILROT_PEER_OPTS ? new window.Peer(window.OILROT_PEER_OPTS) : new window.Peer(); let finished = false;
      const fin = r => { if (!finished) { finished = true; done(r); } };
      p.on('open', () => {
        if (p !== peer) return;
        const c = up = p.connect(PFX + k.toLowerCase(), { reliable: true, serialization: 'json' }); c.at = Date.now();
        c.on('open', () => { if (c !== up) return; hb = setInterval(() => { if (Date.now() - c.at > SILENT) { clearInterval(hb); emit('net:leave', 'host'); } else tx(c, '{"t":"ping"}'); }, 2000); fin({ ok: true }); });
        c.on('data', d => { c.at = Date.now(); if (typeof d !== 'string') return; if (d === '{"t":"bye"}') { emit('net:leave', 'host'); return; } if (d === '{"t":"ping"}') return; emit('net:msg', 'host', d); });
        c.on('close', () => { if (c === up) emit('net:leave', 'host'); }); c.on('error', () => { if (c === up) emit('net:leave', 'host'); });
        setTimeout(() => { if (!c.open) fin({ ok: false, error: 'Otağa qoşulmaq alınmadı. Kodu yoxlayın və ya bir az sonra yenidən cəhd edin.' }); }, 16000);
      });
      p.on('error', e => { if (p !== peer) return; fin({ ok: false, error: e.type === 'peer-unavailable' ? 'Bu kodla otaq tapılmadı.' : 'Onlayn əlaqə alınmadı (' + e.type + ').' }); });
    });
  }
  function send(to, s) {
    if (up) { tx(up, s); return; }
    if (to === null) conns.forEach(c => { const dc = c.dataChannel; if (!(dc && dc.bufferedAmount > 256000 && s.startsWith('{"t":"snap"'))) tx(c, s); });
    else tx(conns.get(to), s);
  }
  addEventListener('pagehide', () => { stop(); });
  window.oilrot = {
    web: true,
    info: () => Promise.resolve({ ips: [], steam: { ok: false }, web: true, nick: me() }),
    on(ev, fn) { (hs[ev] = hs[ev] || []).push(fn); return () => { hs[ev] = (hs[ev] || []).filter(f => f !== fn); }; },
    hostLan, joinLan, send, stop,
    code: () => code,
    steamHost: () => Promise.resolve({ ok: false, error: 'Steam' }), steamJoin: () => Promise.resolve({ ok: false, error: 'Steam' }), steamInvite() {},
    quit() { try { if (window.parent !== window) window.parent.history.back(); } catch (e) { /* standalone */ } }
  };
})();
