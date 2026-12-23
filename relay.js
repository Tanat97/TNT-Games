/* TNT Games — onlayn oyunun ehtiyat yolu.
   Birbaşa (WebRTC) əlaqə alınmayanda, məs. telefon mobil internetdə olanda, oyunun mesajları Firebase
   Realtime Database üzərindən gedir. tnt.js bunu oyunun PeerJS əlaqəsinin yerinə qoyur, oyun fərqi görmür.
   relay/<otaq>/<qonaq>/ : hi → ok → go (salamlaşma), g/ (qonaqdan), h/ (otaq sahibindən). Oxunan mesaj dərhal silinir. */
'use strict';
(function () {
  const live = new Set(); let db = null;
  const key = s => String(s).toLowerCase().replace(/[^a-z0-9_-]/g, '-').slice(0, 60);
  function base() {
    if (!db) db = firebase.database();
    db.goOnline(); return db.ref('relay');
  }
  /* Bir əlaqə: mesajları 40 ms-lik dəstələrlə yazır */
  function pipe(node, out, inp, loose) {
    let buf = [], t = 0, dead = false, wait = 0; const offs = [];
    const flush = () => { t = 0; if (dead || !buf.length) return; const s = '[' + buf.join(',') + ']'; buf = []; wait++; node.child(out).push().set(s).catch(() => {}).then(() => { wait--; }); };
    const p = {
      onmsg: null, onclose: null,
      get waiting() { return wait; },
      send(json) { if (dead || (loose && wait > 4)) return; buf.push(json); if (!t) t = setTimeout(flush, 40); },
      read() { const r = node.child(inp), f = r.on('child_added', s => { const v = s.val(); s.ref.remove().catch(() => {}); if (!dead && p.onmsg && typeof v === 'string') p.onmsg(v); }); offs.push(() => r.off('child_added', f)); },
      end() { if (dead) return; dead = true; clearTimeout(t); offs.forEach(f => f()); live.delete(p); try { if (p.onclose) p.onclose(); } catch (e) { console.warn('relay', e); } },
      close() { if (dead) return; if (buf.length) flush(); setTimeout(() => node.remove().catch(() => {}), 300); p.end(); }
    };
    live.add(p); return p;
  }
  window.TNTRelay = {
    ready: () => !!(window.TNT_FIREBASE && TNT_FIREBASE.databaseURL && window.firebase && firebase.database && firebase.auth().currentUser),
    /* Otaq sahibi: qonaq gələndə onpipe(p) */
    host(room, onpipe) {
      const ref = base().child(key(room)), pipes = new Set(), con = db.ref('.info/connected'); let stopped = false;
      const cf = con.on('value', s => { if (s.val()) ref.onDisconnect().remove().catch(() => {}); });
      let add = null;
      ref.remove().catch(e => console.warn('relay', e)).then(() => {
        if (stopped) return;
        add = ref.on('child_added', s => {
          const node = s.ref, go = node.child('go'), hi = node.child('hi'); let p = null;
          node.child('ok').set(1).catch(() => {});
          // Firebase keşdə olan dəyəri dərhal (on() qayıtmamış) verir, ona görə dinləyicilər əvvəlcədən adlandırılır
          const gf = x => {
            if (!x.val() || p) return; go.off('value', gf);
            p = pipe(node, 'h', 'g', x.val() === 2); pipes.add(p);
            const hf = y => { if (y.val() === null) { hi.off('value', hf); pipes.delete(p); p.end(); } }; hi.on('value', hf);
            hi.once('value').then(y => { if (y.val() === null) return p.end(); onpipe(p, String(y.val())); p.read(); }, () => p.end());
          };
          go.on('value', gf);
        }, e => console.warn('relay', e));
      });
      const stop = { close() { if (stopped) return; stopped = true; live.delete(stop); con.off('value', cf); if (add) ref.off('child_added', add); pipes.forEach(p => p.close()); setTimeout(() => { ref.onDisconnect().cancel().catch(() => {}); ref.remove().catch(() => {}); }, 400); } };
      live.add(stop); return stop;
    },
    /* Qonaq: take(p) true qaytarsa, bu yol seçilir */
    guest(room, id, loose, take) {
      const node = base().child(key(room)).push(), hi = node.child('hi'), ok = node.child('ok'); let p = null, done = false;
      node.onDisconnect().remove().catch(() => {});
      const quit = () => { if (done) return; done = true; live.delete(h); hi.off('value', hf); ok.off('value', of); };
      const h = { close() { if (done) return; quit(); node.remove().catch(() => {}); } };
      live.add(h);
      // Otaq sahibi hələ gəlməyibsə və ya otağı təzələyibsə, "hi" silinir: yenidən yazırıq
      const hf = s => { if (s.val() !== null) return; if (p) { quit(); p.end(); } else setTimeout(() => { if (!done && !p) hi.set(String(id).slice(0, 80)).catch(e => console.warn('relay', e)); }, 300); };
      const of = s => {
        if (!s.val() || p || done) return;
        const q = pipe(node, 'g', 'h', loose);
        if (!take(q)) { q.close(); quit(); return; }
        p = q; const c = p.close; p.close = () => { quit(); c(); };
        node.child('go').set(loose ? 2 : 1).catch(() => {}); p.read();
      };
      hi.on('value', hf); ok.on('value', of);
      return h;
    },
    stop() { [...live].forEach(x => x.close()); if (db) setTimeout(() => { if (!live.size) db.goOffline(); }, 2500); }
  };
})();
