/* BUTULKA — onlayn otaq (PeerJS), 12 nəfərədək. Oyunu otağı quran aparır və hər dəyişiklikdə vəziyyəti hamıya göndərir.
   Əlaqəsi kəsilən oyunçunun yeri və xalı 45 saniyə saxlanılır. */
(function () {
  'use strict';
  const { Game, text } = window.Butulka, PFX = 'tnt-butulka-v1-', LIB = 'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js', SILENT = 14000, KEEP = 45000, TRIES = 25;
  const rid = n => Array.from(crypto.getRandomValues(new Uint32Array(n)), x => x.toString(36)).join('');
  const ses = { get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { v == null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, v); } catch (e) { /* blocked */ } } };
  const KEY = 'butulka-key' + (window.name || ''), LAST = 'butulka-last' + (window.name || ''); let key = ses.get(KEY); if (!key) { key = rid(4); ses.set(KEY, key); }
  const N = window.Net = { on: false, pic: '', pics: {}, face, host: false, code: '', me: '', game: null, create, join, leave, act, react, kick, start, stop, lobby, setup, last, resume, hooks: { state() {}, status() {}, end() {}, react() {}, room() {}, pic() {} } };
  /* Profil şəkli: kiçik JPEG, yalnız bir dəfə göndərilir (hər vəziyyətlə yox) */
  const pic = v => typeof v === 'string' && v.length < 12000 && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(v) ? v : '';
  let peer = null, conns = [], up = null, timer = 0, beatT = 0, retry = 0, tries = 0, heard = 0, name = '', gen = 0, keys = {}, ban = new Set(), awayAt = {}, seq = 1, lastR = {};
  const lib = () => window.Peer ? Promise.resolve(true) : new Promise(ok => { const s = document.createElement('script'); s.src = LIB; s.onload = () => ok(!!window.Peer); s.onerror = () => { s.remove(); ok(false); }; document.head.append(s); });
  const tx = (c, m) => { try { if (c && c.open) c.send(m); } catch (e) { /* the close event follows */ } }, now = () => Date.now();
  function close() {
    clearInterval(timer); clearInterval(beatT); clearTimeout(retry); gen++; const p = peer, cs = conns.concat(up || []); peer = up = null; conns = []; keys = {}; ban = new Set(); awayAt = {};
    if (p) setTimeout(() => { cs.forEach(c => { try { c.close(); } catch (e) { /* closed */ } }); try { p.destroy(); } catch (e) { /* gone */ } }, 250);
    Object.assign(N, { on: false, host: false, code: '', me: '', game: null, pics: {} }); tries = heard = 0;
  }
  /* Oyunçu özü çıxır: yeri dərhal boşalır */
  function leave() { if (N.host) conns.forEach(c => tx(c, { t: 'bye' })); else tx(up, { t: 'bye' }); ses.set(LAST, null); close(); }
  function fail(why) { const was = N.on; if (why !== 'gone') ses.set(LAST, null); close(); N.hooks.end(why, was); }
  function last() { try { const s = JSON.parse(ses.get(LAST)); return s && now() - s.at < 600000 ? s : null; } catch (e) { return null; } }
  function keep() { if (N.on) ses.set(LAST, JSON.stringify(N.host ? { at: now(), host: 1, code: N.code, name, keys, me: N.me, seq, g: N.game.save() } : { at: now(), code: N.code, name })); }
  function resume() { const s = last(); if (!s) return; if (s.host) create(s.name, s); else join(s.code, s.name); }

  /* ---------- otağı quran ---------- */
  async function create(who, old, again) {
    if (N.on || peer) { if (old || again) close(); else leave(); } name = text(who, 20) || 'Oyunçu'; N.hooks.status('wait'); const g = gen; if (!await lib()) { if (g === gen) N.hooks.status('nolib'); return; } if (g !== gen) return;
    const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', code = old ? old.code : Array.from(crypto.getRandomValues(new Uint8Array(5)), x => abc[x % 32]).join(''), p = peer = new window.Peer(PFX + code.toLowerCase());
    p.on('open', () => {
      if (p !== peer || N.on) return; N.on = N.host = true; N.code = code;
      if (old) { N.game = Game.load(old.g, now()); keys = old.keys; N.me = old.me; seq = old.seq; N.game.P.forEach(q => { q.away = q.id !== N.me; if (q.away) awayAt[q.id] = now(); }); }
      else { N.game = new Game(); N.me = 'p0'; N.game.add('p0', name); }
      timer = setInterval(() => { if (N.game.tick(now())) push(); }, 200); beatT = setInterval(beat, 1000); N.hooks.status(''); N.pics = { [N.me]: N.pic }; N.hooks.room(); push();
    });
    p.on('connection', wire);
    p.on('error', e => {
      if (p !== peer) return;
      if (e.type === 'unavailable-id') { if (old && (again | 0) > 8) { close(); ses.set(LAST, null); N.hooks.status('error'); } else { const h = gen; setTimeout(() => { if (h === gen) create(who, old, (again | 0) + 1); }, old ? 2500 : 0); } }
      else if (!N.on) { close(); N.hooks.status('error'); }
    });
    p.on('disconnected', () => setTimeout(() => { try { if (p === peer && !p.destroyed && p.disconnected) p.reconnect(); } catch (e) { /* next time */ } }, 2000));
  }
  function show(id, v) { v = pic(v); if (N.pics[id] === v) return; N.pics[id] = v; conns.forEach(c => tx(c, { t: 'P', id, v })); N.hooks.pic(id); }
  /* Öz şəklim: hazır olanda və ya dəyişəndə */
  function face(v) { N.pic = pic(v); if (!N.on) return; if (N.host) show(N.me, N.pic); else tx(up, { t: 'P', v: N.pic }); }
  function push() { if (!N.host) return; const s = N.game.view(now()); conns.forEach(c => tx(c, { t: 'S', s, me: c.pid })); keep(); N.hooks.state(s); }
  function beat() {
    const n = now(); let ch = false; conns.slice().forEach(c => { if (n - c.at > SILENT) drop(c); else tx(c, { t: 'hb' }); });
    Object.keys(awayAt).forEach(id => { if (n - awayAt[id] > KEEP) { out(id); ch = true; } }); if (ch) push();
  }
  function out(id) { delete awayAt[id]; Object.keys(keys).forEach(k => { if (keys[k] === id) delete keys[k]; }); delete N.pics[id]; N.game.now = now(); N.game.remove(id); }
  function drop(c, bye) {
    if (!conns.includes(c)) return; conns = conns.filter(x => x !== c); try { c.close(); } catch (e) { /* closed */ }
    if (bye) out(c.pid); else { const p = N.game.get(c.pid); if (p) { p.away = true; awayAt[c.pid] = now(); } } push();
  }
  function refuse(c, why) { c.dead = true; tx(c, { t: 'no', why }); setTimeout(() => { try { c.close(); } catch (e) { /* closed */ } }, 1200); }
  function wire(c) {
    c.at = now();
    c.on('data', m => {
      if (!N.host || c.dead || !m || typeof m !== 'object') return; c.at = now(); const inn = conns.includes(c);
      if (m.t === 'bye') return drop(c, true);
      if (m.t === 'a') { if (inn && m.m && typeof m.m === 'object' && N.game.act(c.pid, m.m, now())) push(); return; }
      if (m.t === 'r') { if (inn) spread(c.pid, m.r); return; }
      if (m.t === 'P') { if (inn && now() - (c.pt || 0) > 1000) { c.pt = now(); show(c.pid, m.v); } return; }
      if (m.t !== 'hello') return;
      const k = String(m.key || '').slice(0, 60); if (k.length < 8 || k === key) return; if (ban.has(k)) return refuse(c, 'kick');
      let id = Object.prototype.hasOwnProperty.call(keys, k) ? keys[k] : null, p = id && N.game.get(id); if (p && p.gone) p = null;
      if (!p) { id = 'p' + seq++; N.game.now = now(); if (!N.game.add(id, m.name)) return refuse(c, 'full'); keys[k] = id; p = N.game.get(id); }
      p.away = false; delete awayAt[id]; const old = conns.filter(x => x.pid === id); conns = conns.filter(x => x.pid !== id); c.pid = id; conns.push(c);
      old.forEach(x => { if (x !== c) { x.dead = true; try { x.close(); } catch (e) { /* closed */ } } }); push(); Object.keys(N.pics).forEach(i => { if (N.pics[i]) tx(c, { t: 'P', id: i, v: N.pics[i] }); }); show(id, m.pic);
    });
    c.on('close', () => drop(c)); c.on('error', () => drop(c));
  }
  function spread(id, r) { r |= 0; const n = now(); if (r < 0 || r > 5 || n - (lastR[id] || 0) < 350) return; lastR[id] = n; conns.forEach(c => tx(c, { t: 'r', id, r })); N.hooks.react(id, r); }
  function kick(id) { if (!N.host || id === N.me) return; Object.keys(keys).forEach(k => { if (keys[k] === id) ban.add(k); }); const c = conns.find(x => x.pid === id); if (c) { conns = conns.filter(x => x !== c); refuse(c, 'kick'); } out(id); push(); }
  const own = f => (...a) => { if (N.host) { N.game.now = now(); f(...a); push(); } };
  function start() { own(() => N.game.start(now()))(); } function stop() { own(() => N.game.stop())(); } function lobby() { own(() => N.game.lobby())(); } function setup(o) { own(() => N.game.setup(o))(); }

  /* ---------- hamı üçün ---------- */
  function act(m) { if (N.host) { if (N.game.act(N.me, m, now())) push(); } else tx(up, { t: 'a', m }); }
  function react(r) { if (N.host) spread(N.me, r); else tx(up, { t: 'r', r }); }

  /* ---------- qonaq ---------- */
  async function join(code, who) {
    code = String(code || '').trim().toUpperCase(); if (!/^[A-Z0-9]{5}$/.test(code)) { N.hooks.status('badcode'); return; }
    if (N.on || peer) leave(); name = text(who, 20) || 'Oyunçu'; N.hooks.status('wait'); const g = gen; if (!await lib()) { if (g === gen) N.hooks.status('nolib'); return; } if (g !== gen) return;
    N.code = code; const p = peer = new window.Peer(); let first = true;
    p.on('open', () => { if (p === peer && first) { first = false; link(); beatT = setInterval(() => { if (!up) return; tx(up, { t: 'hb' }); if (heard && now() - heard > SILENT) lost(up); }, 2000); } });
    p.on('error', e => { if (p !== peer) return; if (e.type === 'peer-unavailable') { if (N.on) lost(up); else fail('nohost'); } else if (!N.on) fail('error'); });
  }
  function lost(c) { if (!c || c !== up || N.host) return; up = null; heard = 0; try { c.close(); } catch (e) { /* closed */ } if (!N.on) return fail('nohost'); if (++tries > TRIES) return fail('gone'); N.hooks.status('again'); clearTimeout(retry); retry = setTimeout(link, 1500); }
  function link() {
    if (!peer || peer.destroyed || N.host) return;
    if (peer.disconnected) { if (++tries > TRIES) return fail('gone'); try { peer.reconnect(); } catch (e) { /* next time */ } retry = setTimeout(link, 2500); return; }
    const c = up = peer.connect(PFX + N.code.toLowerCase(), { reliable: true, serialization: 'json' }); if (!c) { up = null; retry = setTimeout(link, 2500); return; } let ok = false;
    c.on('open', () => tx(c, { t: 'hello', key, name, pic: N.pic }));
    c.on('data', m => {
      if (c !== up || !m || typeof m !== 'object') return; heard = now(); ok = true;
      if (m.t === 'no') return fail(m.why === 'kick' ? 'kick' : 'full'); if (m.t === 'bye') return fail('closed');
      if (m.t === 'r') { if (N.on) N.hooks.react(String(m.id), m.r | 0); return; }
      if (m.t === 'P') { N.pics[String(m.id)] = pic(m.v); N.hooks.pic(String(m.id)); return; }
      if (m.t !== 'S' || !m.s || !Array.isArray(m.s.P) || !Array.isArray(m.s.order)) return;
      const fresh = !N.on; N.on = true; N.me = String(m.me); if (fresh || tries) N.hooks.status(''); tries = 0; if (fresh) N.hooks.room(); keep(); N.hooks.state(m.s);
    });
    c.on('close', () => lost(c)); c.on('error', () => lost(c)); setTimeout(() => { if (!ok) lost(c); }, 14000);
  }
})();
