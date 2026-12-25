/* TNT Games — oyun otağında səsli söhbət.
   Səs birbaşa oyunçular arasında gedir (WebRTC, hər kəs hər kəslə); bu alınmasa, Firebase üzərindən ötürülür və dərhal silinir. Yazılmır.
   Otaq = oyunun öz onlayn otağı. Hər iştirakçı PeerJS-də "tntv-<otaq>-<yer>" adlı bir yer tutur və
   qalan yerlərdəki hər kəsə qoşulur; ona görə ayrıca siyahı və ya server lazım deyil. */
'use strict';
(function () {
  const LIB = 'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js', SLOTS = 12;
  let libP = null;
  const lib = () => window.Peer ? Promise.resolve() : libP || (libP = new Promise((ok, no) => {
    const s = document.createElement('script'); s.src = LIB; s.onload = ok;
    s.onerror = () => { libP = null; s.remove(); no(new Error('lib')); }; document.head.appendChild(s);
  }));

  /* ---------- ehtiyat səs yolu ----------
     Birbaşa səs yolu açılmayanda (məs. mobil internet) mikrofonun səsi 12 kHz-ə endirilir, IMA ADPCM ilə 4 bitə
     sıxılır və söhbətin mesaj kanalı ilə göndərilir. Kanal özü də birbaşa alınmasa, relay.js (Firebase) ilə gedir.
     Hər paket müstəqil açılır, sükut göndərilmir. */
  const RATE = 12000, PACK = 1440;
  const STEP = [7, 8, 9, 10, 11, 12, 13, 14, 16, 17, 19, 21, 23, 25, 28, 31, 34, 37, 41, 45, 50, 55, 60, 66, 73, 80, 88, 97, 107, 118, 130, 143, 157, 173, 190, 209, 230, 253, 279, 307, 337, 371, 408, 449, 494, 544, 598, 658, 724, 796, 876, 963, 1060, 1166, 1282, 1411, 1552, 1707, 1878, 2066, 2272, 2499, 2749, 3024, 3327, 3660, 4026, 4428, 4871, 5358, 5894, 6484, 7132, 7845, 8630, 9493, 10442, 11487, 12635, 13899, 15289, 16818, 18500, 20350, 22385, 24623, 27086, 29794, 32767];
  const NEXT = [-1, -1, -1, -1, 2, 4, 6, 8];
  const lim = (v, a, b) => v < a ? a : v > b ? b : v;
  const step = (s, c) => { const st = STEP[s.i]; let d = st >> 3; if (c & 4) d += st; if (c & 2) d += st >> 1; if (c & 1) d += st >> 2; s.p = lim(s.p + (c & 8 ? -d : d), -32768, 32767); s.i = lim(s.i + NEXT[c & 7], 0, 88); };
  function pack(f, s) {
    const head = { p: s.p, i: s.i }, out = new Uint8Array(f.length >> 1);
    for (let k = 0; k < f.length; k++) {
      let d = Math.round(lim(f[k], -1, 1) * 32767) - s.p, c = 0, st = STEP[s.i];
      if (d < 0) { c = 8; d = -d; } if (d >= st) { c |= 4; d -= st; } st >>= 1; if (d >= st) { c |= 2; d -= st; } st >>= 1; if (d >= st) c |= 1;
      step(s, c); out[k >> 1] |= k & 1 ? c << 4 : c;
    }
    head.d = btoa(String.fromCharCode.apply(null, out)); return head;
  }
  function unpack(m) {
    const b = atob(m.d), s = { p: lim(m.p | 0, -32768, 32767), i: lim(m.i | 0, 0, 88) }, f = new Float32Array(b.length * 2);
    for (let k = 0; k < b.length; k++) { const v = b.charCodeAt(k); step(s, v & 15); f[2 * k] = s.p / 32768; step(s, v >> 4); f[2 * k + 1] = s.p / 32768; }
    return f;
  }
  /* Mikrofonun xam səsi: AudioWorklet (oyun ağır olanda da kəsilmir), köhnə brauzerdə ScriptProcessor */
  const WORK = 'registerProcessor("tnt-cap",class extends AudioWorkletProcessor{constructor(){super();this.b=new Float32Array(2048);this.n=0}process(i){const c=i[0][0];if(c){for(let k=0;k<c.length;k++){this.b[this.n++]=c[k];if(this.n===2048){this.port.postMessage(this.b.slice());this.n=0}}}return true}})';
  async function capture(ac, src, cb) {
    let node;
    try {
      if (!ac.tntCap) ac.tntCap = ac.audioWorklet.addModule(URL.createObjectURL(new Blob([WORK], { type: 'text/javascript' })));
      await ac.tntCap; node = new AudioWorkletNode(ac, 'tnt-cap', { numberOfOutputs: 1 }); node.port.onmessage = e => cb(e.data);
    } catch (e) { node = ac.createScriptProcessor(2048, 1, 1); node.onaudioprocess = e => cb(new Float32Array(e.inputBuffer.getChannelData(0))); }
    const mute = ac.createGain(); mute.gain.value = 0; src.connect(node); node.connect(mute); mute.connect(ac.destination);
    return () => { cb = () => {}; try { src.disconnect(node); } catch (e) {} node.disconnect(); mute.disconnect(); };
  }
  /* relay.js kanalını PeerJS əlaqəsi kimi göstərir */
  function chan(p) {
    const h = {}, c = {
      relay: true, on(k, f) { (h[k] = h[k] || []).push(f); }, emit(k, a) { (h[k] || []).forEach(f => f(a)); },
      send(m) { p.send(JSON.stringify(m)); }, close() { p.close(); }, get full() { return p.waiting > 5; }
    };
    p.onmsg = s => { let a; try { a = JSON.parse(s); } catch (e) { return; } a.forEach(m => c.emit('data', m)); };
    p.onclose = () => c.emit('close'); return c;
  }
  const session = t => { try { if (navigator.audioSession) navigator.audioSession.type = t; } catch (e) {} };   // iPhone: səssiz rejimdə də eşidilsin

  /* ---------- nüvə: bir otaq, bir iştirakçı ---------- */
  class Voice {
    constructor(name, opt) {
      this.name = name; this.opt = opt; this.peer = null; this.slot = -1; this.ps = new Map(); this.pref = new Map(); this.dead = true; this.gen = 0;
      this.mic = false; this.ear = true; this.track = null; this.stream = null; this.err = ''; this.blocked = false; this.level = 0; this.links = new Set(); this.host = null; this.gate = null;
    }
    /* Oyunun qoyduğu hədd (məs. Mafiya): {say: [mənim səsimi kim alır], hear: [kimi eşidirəm]}, null = hamı hamını.
       Hər iki tərəfdə yoxlanılır; bağlı olanda qarşı tərəf mikrofonu sadəcə "bağlı" görür. */
    out(x) { return x.send && (!this.gate || this.gate.say.includes(x.name)); }
    in(x) { return x.hear && (!this.gate || this.gate.hear.includes(x.name)); }
    setGate(g) { const k = JSON.stringify(g || null); if (k === JSON.stringify(this.gate)) return; this.gate = g || null; this.sync(); }
    ch() { this.opt.onchange && this.opt.onchange(this); }
    async join(room) {
      this.leave(); this.dead = false; this.room = room; const gen = this.gen; this.err = ''; this.ch();
      try { await lib(); } catch (e) { if (gen === this.gen) { this.err = 'Səsli söhbət yüklənmədi. İnterneti yoxlayın.'; this.later(() => this.join(room), 8000); this.ch(); } return; }
      if (gen !== this.gen) return;
      this.ac = this.ac || new (window.AudioContext || window.webkitAudioContext)();
      this.ac.resume().catch(() => {});
      // Səssiz trek: mikrofon bağlı olanda da əlaqə qurulur, sonra yalnız trek dəyişdirilir
      this.quiet = this.quiet || this.ac.createMediaStreamDestination().stream;
      this.iv = setInterval(() => this.meter(), 200);
      this.claim(this.any(), gen);
    }
    later(f, ms) { const g = this.gen; setTimeout(() => { if (g === this.gen) f(); }, ms); }
    any() { return Math.floor(Math.random() * SLOTS); }
    id(i) { return 'tntv-' + this.room + '-' + i; }
    /* Boş yer təsadüfi nöqtədən axtarılır: 0-dan sıra ilə axtaranda 12 nəfər serverə ~78 dəfə qoşulurdu və server eyni
       internetdən gələnləri müvəqqəti bloklayırdı (HTTP 429) */
    claim(i, gen, n = 0) {
      if (gen !== this.gen) return;
      if (n >= SLOTS) { this.err = 'Səsli söhbətdə yer yoxdur.'; this.later(() => this.claim(this.any(), gen), 15000); this.ch(); return; }
      const p = new window.Peer(this.id(i), window.TNT && TNT.ice ? { config: TNT.ice() } : undefined); let open = false; this.peer = p; this.solo = false;
      const alone = () => { const R = window.TNTRelay; if (gen !== this.gen || open || this.peer !== p || !R || !R.ready()) return false; this.peer = null; try { p.destroy(); } catch (e) {} this.solo = true; this.seat(0, gen); return true; };
      this.later(alone, 8000);
      p.on('open', () => { if (gen !== this.gen) return p.destroy(); if (open) return; open = true; this.slot = i; this.err = ''; this.serve(i); for (let j = 0; j < SLOTS; j++) if (j !== i) this.dial(j, 0); this.ch(); });
      p.on('connection', c => this.wire(c, +String(c.peer).split('-').pop(), false));
      p.on('call', call => { const j = +String(call.peer).split('-').pop(), x = this.ps.get(j); if (!x || gen !== this.gen) return call.close(); this.media(x, call); call.answer(this.quiet); this.apply(x); });
      p.on('disconnected', () => { if (gen === this.gen && open && !p.destroyed) this.later(() => { if (!p.destroyed && p.disconnected) p.reconnect(); }, 2000); });
      p.on('error', e => {
        if (gen !== this.gen || e.type === 'peer-unavailable') return;
        if (!open) { p.destroy(); if (e.type === 'unavailable-id') this.claim((i + 1) % SLOTS, gen, n + 1); else if (!alone() && this.peer === p) this.later(() => this.claim(this.any(), gen), 5000); }
        else if (p.destroyed) { this.drop(); this.later(() => this.claim(this.any(), gen), 3000); }
      });
    }
    /* PeerJS serveri əlçatmazdırsa, yer də Firebase ilə tutulur: cavab verən varsa, həmin yer doludur */
    seat(i, gen) {
      if (gen !== this.gen) return; if (i >= SLOTS) { this.err = 'Səsli söhbətdə yer yoxdur.'; this.later(() => this.seat(0, gen), 15000); this.ch(); return; }
      let busy = false; const h = window.TNTRelay.guest(this.rid(i), 'yer', false, () => { busy = true; return false; }); this.links.add(h);
      setTimeout(() => { this.links.delete(h); h.close(); if (gen !== this.gen) return; if (busy) return this.seat(i + 1, gen);
        this.slot = i; this.err = ''; setTimeout(() => { if (gen !== this.gen) return; this.serve(i); for (let j = 0; j < SLOTS; j++) if (j !== i) this.dial(j, 0); this.ch(); }, 100); }, 1500 + Math.random() * 700);
    }
    dial(j, n) {
      if (this.dead || !this.solo && (!this.peer || this.peer.destroyed) || this.ps.has(j)) return;
      const c = this.solo ? null : this.peer.connect(this.id(j), { reliable: true, serialization: 'json', metadata: { n: this.name } }); if (c) this.wire(c, j, true, n);
      // Birbaşa mesaj kanalı 3 saniyəyə açılmasa, həmin yerə Firebase üzərindən qoşuluruq
      this.later(() => {
        const R = window.TNTRelay; if (this.dead || this.ps.has(j) || !R || !R.ready()) return;
        let took = false; const h = R.guest(this.rid(j), String(this.slot), false, p => {
          if (this.dead || this.ps.has(j)) return false;
          took = true; const x = chan(p); this.wire(x, j, true); x.emit('open'); return true;
        });
        this.links.add(h); setTimeout(() => { this.links.delete(h); if (!took) h.close(); }, 7000);
      }, this.solo ? 0 : 3000);
    }
    rid(i) { return 'tv' + i + '-' + this.room; }
    serve(i) {
      const R = window.TNTRelay; if (this.host) { this.host.close(); this.host = null; } if (!R || !R.ready()) return; const gen = this.gen;
      this.host = R.host(this.rid(i), (p, from) => { const j = +from; if (gen !== this.gen || !(j >= 0 && j < SLOTS) || j === this.slot) return p.close(); const c = chan(p); this.wire(c, j, false); c.emit('open'); });
    }
    wire(c, j, mine, n) {
      const gen = this.gen; if (!(j >= 0 && j < SLOTS) || j === this.slot) return c.close();
      let x = null;
      c.on('open', () => {
        if (gen !== this.gen) return c.close();
        // İki tərəf eyni anda zəng edibsə, hər ikisi eyni əlaqəni saxlamalıdır: böyük nömrəlinin açdığını
        const old = this.ps.get(j), by = mine ? this.slot : j;
        if (old && old.by > by && Date.now() - old.seen < 7000) return c.close();
        if (old) this.cut(old);
        x = { j, c, by, name: mine ? '' : String(c.metadata && c.metadata.n || 'Oyunçu').slice(0, 24), mic: false, ear: true, hearMe: true, hear: true, send: true, lvl: 0, live: false, seen: Date.now(), at: Date.now() - (c.relay ? 4000 : 0), told: 0, quiet: 0 };
        this.ps.set(j, x); this.recall(x); this.tell(x);
        if (mine && this.peer) { this.media(x, this.peer.call(this.id(j), this.quiet)); this.apply(x); }
        this.ch();
      });
      c.on('data', d => {
        if (!x || !d || gen !== this.gen) return; x.seen = Date.now();
        if (d.t === 'st') { const was = x.name; x.name = String(d.n || 'Oyunçu').slice(0, 24); x.mic = !!d.mic; x.ear = !!d.ear; if (!was) { this.recall(x); this.apply(x); this.vol(x); this.tell(x); } if (!was || JSON.stringify([d.mic, d.ear, d.n]) !== x.last) { x.last = JSON.stringify([d.mic, d.ear, d.n]); this.ch(); } }
        if (d.t === 'a') this.hearPack(x, d);
        if (d.t === 'tk') this.check(x);
        if (d.t === 'need') x.force = true;
        if (d.t === 'bye') { x.bye = true; this.gone(x); this.later(() => { if (x.name && ![...this.ps.values()].some(y => y.name === x.name)) dispatchEvent(new CustomEvent('tnt-left', { detail: x.name })); }, 6000); }   // səhifəni yeniləyən 6 saniyəyə qayıdır
      });
      c.on('close', () => { if (x) this.gone(x); });
      c.on('error', () => { if (x) this.gone(x); });
    }
    /* Şəxsi seçimlər (eşitmirəm / məni eşitməsin) əlaqə qırılıb qayıdanda da qalır */
    recall(x) { const p = x.name && this.pref.get(x.name); if (p) { x.hear = p.hear; x.send = p.send; } }
    gone(x) {
      if (this.ps.get(x.j) !== x) return; this.cut(x); this.ps.delete(x.j); this.ch();
      // Əlaqə təsadüfən kəsilibsə, böyük nömrəli tərəf yenidən yığır
      if (!x.bye && this.slot > x.j) [2000, 6000, 14000, 30000].forEach(ms => this.later(() => this.dial(x.j, 0), ms));
    }
    cut(x) { this.ps.delete(x.j); try { x.call && x.call.close(); } catch (e) {} try { x.c.close(); } catch (e) {} if (x.au) { x.au.srcObject = null; x.au.remove(); } if (x.src) x.src.disconnect(); if (x.lp) x.lp.disconnect(); }
    /* ---- ehtiyat yol: göndərmə ---- */
    direct(x) { const pc = x.call && x.call.peerConnection; return !!pc && /^(connected|completed)$/.test(pc.connectionState || pc.iceConnectionState); }
    spare(x) { return this.mic && x.name && this.out(x) && x.ear && (x.force || Date.now() - x.at > 4000 && !this.direct(x)); }
    feed(f) {
      const to = [...this.ps.values()].filter(x => this.spare(x)); if (!to.length) { this.pn = 0; return; }
      // Tezliyi 12 kHz-ə endir (hər nümunə öz aralığının ortalamasıdır)
      const r = RATE / this.ac.sampleRate; this.pb = this.pb || new Float32Array(PACK); this.pn = this.pn || 0;
      for (let k = 0; k < f.length; k++) {
        this.rs = (this.rs || 0) + f[k]; this.rc = (this.rc || 0) + 1; this.rp = (this.rp || 0) + r;
        if (this.rp < 1) continue; this.rp -= 1; this.pb[this.pn++] = this.rs / this.rc; this.rs = this.rc = 0;
        if (this.pn < PACK) continue; this.pn = 0;
        let e = 0; for (const v of this.pb) e += v * v; const now = Date.now(); if (Math.sqrt(e / PACK) > .004) this.loud = now;
        if (now - (this.loud || 0) > 600) continue;
        this.cs = this.cs || { p: 0, i: 0 }; const m = Object.assign({ t: 'a' }, pack(this.pb, this.cs));
        to.forEach(x => { const dc = x.c.dataChannel; if (x.c.relay ? x.c.full : dc && dc.bufferedAmount > 65536) return; try { x.c.send(m); } catch (e) {} });
      }
    }
    /* ---- ehtiyat yol: qəbul ---- */
    hearPack(x, m) {
      if (!(this.ear && this.in(x)) || typeof m.d !== 'string' || m.d.length > 8000) return;
      const ac = this.ac; if (ac.state !== 'running') { ac.resume().catch(() => {}); if (!this.blocked) { this.blocked = true; this.ch(); } return; }
      let f; try { f = unpack(m); } catch (e) { return; } if (!f.length) return;
      if (!x.lp) { x.lp = ac.createBiquadFilter(); x.lp.type = 'lowpass'; x.lp.frequency.value = 5400; x.lp.connect(ac.destination); }
      const now = ac.currentTime, fresh = !(x.pt > now + .01); if (fresh) { x.pt = now + .22; x.ls = 0; } else if (x.pt > now + 1.2) return;   // gecikmə yığılmasın
      const n = Math.round(f.length * ac.sampleRate / RATE), b = ac.createBuffer(1, n, ac.sampleRate), o = b.getChannelData(0); let pk = 0;
      for (let k = 0; k < n; k++) { const q = (k + 1) * f.length / n - 1, a = Math.floor(q), t = q - a, u = a < 0 ? x.ls : f[a]; o[k] = u + ((a + 1 < f.length ? f[a + 1] : u) - u) * t; pk = Math.max(pk, Math.abs(o[k])); }
      x.ls = f[f.length - 1]; const s = ac.createBufferSource(); s.buffer = b; s.connect(x.lp); s.start(x.pt); x.pt += n / ac.sampleRate;
      x.pl = pk; x.plT = Date.now(); x.got = (x.got | 0) + 1; if (!x.live) { x.live = true; this.ch(); }
    }
    /* Qarşı tərəf danışır, yol da "açıq" görünür, amma səs gəlmirsə, ehtiyat yolu istə */
    async check(x) {
      const pc = x.call && x.call.peerConnection; if (x.need || !pc || !this.direct(x) || !(this.ear && this.in(x))) { x.quiet = 0; return; }
      let en = null; try { (await pc.getStats()).forEach(r => { if (r.type === 'inbound-rtp' && (r.kind || r.mediaType) === 'audio' && r.totalAudioEnergy !== undefined) en = r.totalAudioEnergy; }); } catch (e) {}
      if (en === null) return; const was = x.en; x.en = en; if (was === undefined) return;
      x.quiet = en - was > 1e-6 ? 0 : x.quiet + 1;
      if (x.quiet >= 4) { x.need = true; this.vol(x); try { x.c.send({ t: 'need' }); } catch (e) {} }
    }
    media(x, call) {
      if (!call) return; x.call = call;
      call.on('stream', s => {
        if (this.ps.get(x.j) !== x || x.sid === s.id) return; x.sid = s.id;
        if (!x.au) { x.au = document.createElement('audio'); x.au.autoplay = true; x.au.setAttribute('playsinline', ''); x.au.hidden = true; document.body.appendChild(x.au); }
        x.au.srcObject = s; this.vol(x); this.play(x);
        x.src = this.ac.createMediaStreamSource(s); x.an = this.ac.createAnalyser(); x.an.fftSize = 512; x.src.connect(x.an); x.live = true; this.ch();
      });
    }
    play(x) { const p = x.au.play(); if (p) p.then(() => { if (this.blocked) { this.blocked = false; this.ch(); } }, e => { if (e.name === 'NotAllowedError') { this.blocked = true; this.ch(); } }); }
    unlock() { if (this.ac) this.ac.resume().then(() => { if (this.blocked) { this.blocked = false; this.ch(); } }, () => {}); this.ps.forEach(x => x.au && this.play(x)); }
    vol(x) { if (x.au) x.au.muted = !(this.ear && this.in(x)) || !!x.need; }
    /* Bu oyunçuya nə göndərilir: mikrofon, yoxsa səssizlik */
    apply(x) {
      const pc = x.call && x.call.peerConnection; if (!pc) return;
      const t = this.mic && x.name && this.out(x) && this.track || this.quiet.getAudioTracks()[0];
      pc.getSenders().forEach(s => s.replaceTrack(t).catch(() => {}));   // sıra ilə icra olunur, ona görə müqayisəsiz
    }
    tell(x) { try { x.c.send({ t: 'st', n: this.name, mic: this.mic && this.out(x), ear: this.ear && x.hear }); } catch (e) {} }
    sync() { this.ps.forEach(x => { this.apply(x); this.vol(x); this.tell(x); }); this.ch(); }
    async setMic(on) {
      this.unlock(); this.err = '';
      if (!on) { this.mic = false; if (this.stream) this.stream.getTracks().forEach(t => t.stop()); this.stream = this.track = null; this.uncap(); this.level = 0; session('playback'); return this.sync(); }
      if (this.mic || this.asking) return; this.asking = true; const gen = this.gen;
      try {
        session('play-and-record');
        const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
        if (gen !== this.gen) { s.getTracks().forEach(t => t.stop()); return; }
        this.stream = s; this.track = s.getAudioTracks()[0]; this.mic = true;
        this.track.onended = () => { if (this.stream === s) this.setMic(false); };
        this.ms = this.ac.createMediaStreamSource(s); this.an = this.ac.createAnalyser(); this.an.fftSize = 512; this.ms.connect(this.an);
        const ms = this.ms; capture(this.ac, ms, f => this.feed(f)).then(off => { if (this.ms === ms) this.off = off; else off(); }, e => console.warn('səs', e));
      } catch (e) {
        this.err = e.name === 'NotAllowedError' ? 'Mikrofona icazə verilməyib. Brauzerin sayt ayarlarından icazə verin.' : e.name === 'NotFoundError' ? 'Mikrofon tapılmadı.' : e.name === 'NotReadableError' ? 'Mikrofon başqa proqramda istifadə olunur.' : 'Mikrofon açılmadı.';
      } finally { this.asking = false; }
      this.sync();
    }
    uncap() { if (this.off) { this.off(); this.off = null; } if (this.ms) { this.ms.disconnect(); this.ms = null; } this.pn = 0; }
    setEar(on) { this.ear = on; if (on) this.unlock(); this.sync(); }
    setPeer(j, k, on) { const x = this.ps.get(j); if (!x) return; x[k] = on; if (x.name) this.pref.set(x.name, { hear: x.hear, send: x.send }); this.sync(); }
    meter() {
      const lv = an => { if (!an) return 0; const b = new Uint8Array(an.fftSize); an.getByteTimeDomainData(b); let m = 0; for (const v of b) m = Math.max(m, Math.abs(v - 128)); return m / 128; };
      this.level = this.mic ? lv(this.an) : 0; const now = Date.now(); this.n = (this.n | 0) + 1;
      if (this.level > .08) this.spoke = true; const tk = this.n % 5 === 0 && this.spoke; if (tk) this.spoke = false;
      this.ps.forEach(x => { x.lvl = !x.mic ? 0 : now - (x.plT || 0) < 400 ? x.pl : lv(x.an); if (now - x.told > 4900) { x.told = now; this.tell(x); }
        if (tk && this.out(x) && !this.spare(x)) try { x.c.send({ t: 'tk' }); } catch (e) {}
        if (!x.live && x.c.relay && now - x.at > 5000) { x.live = true; this.ch(); } if (now - x.seen > 20000) this.gone(x); });
      this.opt.onlevel && this.opt.onlevel(this);
    }
    drop() { [...this.ps.values()].forEach(x => this.cut(x)); this.ps.clear(); this.slot = -1; }
    leave() {
      this.gen++; clearInterval(this.iv); this.dead = true; this.gate = null;
      this.ps.forEach(x => { try { x.c.send({ t: 'bye' }); } catch (e) {} });
      if (this.stream) this.stream.getTracks().forEach(t => t.stop()); this.stream = this.track = null; this.mic = false; this.level = 0; this.blocked = false; this.err = '';
      this.uncap(); if (this.host) { this.host.close(); this.host = null; } this.links.forEach(h => h.close()); this.links.clear();
      const p = this.peer, old = [...this.ps.values()]; this.peer = null; this.ps.clear(); this.slot = -1;
      old.forEach(x => { if (x.au) { x.au.srcObject = null; x.au.remove(); } if (x.lp) x.lp.disconnect(); if (x.c.relay) x.c.close(); });
      if (p) setTimeout(() => { try { p.destroy(); } catch (e) {} }, 150);
      this.ch();
    }
  }
  window.TNTVoiceCore = Voice;

  /* ---------- görünüş: oyunun üstündəki zolaq ---------- */
  const E = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const svg = (p, off) => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}${off ? '<path d="M4 4l16 16"/>' : ''}</svg>`;
  const MIC = off => svg('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/>', off);
  const EAR = off => svg('<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/>' + (off ? '' : '<path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/>'), off);
  let v = null, open = false, key = '';
  const bar = () => document.querySelector('#player .vbar');
  function draw() {
    const b = bar(), pl = document.getElementById('player'); if (!b) return;
    if (!v || v.dead) { b.hidden = true; const p = pl.querySelector('.vpan'); if (p) p.remove(); open = false; key = ''; return; }
    const ps = [...v.ps.values()].sort((a, c) => a.j - c.j), k = JSON.stringify([v.mic, v.ear, v.err, v.blocked, v.slot < 0, open, ps.map(x => [x.j, x.name, x.mic, x.ear, x.hear, x.send, x.live])]);
    b.hidden = false; if (k === key && b.innerHTML) return; key = k;
    const focus = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.v : null;
    b.innerHTML = `<button class="vb ${v.mic ? 'on' : 'off'}" data-v="mic" aria-pressed="${v.mic}" title="${v.mic ? 'Mikrofonu bağla' : 'Mikrofonu aç'}">${MIC(!v.mic)}<span>Mikrofon</span></button>
      <button class="vb ${v.ear ? 'on' : 'off'}" data-v="ear" aria-pressed="${v.ear}" title="${v.ear ? 'Səsi bağla' : 'Səsi aç'}">${EAR(!v.ear)}<span>Səs</span></button>
      <button class="vlist" data-v="list" aria-expanded="${open}" aria-label="Səsli söhbət iştirakçıları">${v.err ? `<em class="bad">${E(v.err)}</em>` : v.blocked ? '<em class="bad">Səsi eşitmək üçün toxunun</em>' : ps.length ? ps.map(x => `<span class="vc" data-j="${x.j}" title="${E(say(x))}">${E(x.name || '…')}<i class="${x.mic ? 'on' : 'off'}">${MIC(!x.mic)}</i>${x.ear ? '' : `<i class="off">${EAR(true)}</i>`}</span>`).join('') : `<em>${v.slot < 0 ? 'Səsli söhbət qoşulur…' : 'Səsli söhbətdə hələ yalnız sizsiniz'}</em>`}</button>`;
    let p = pl.querySelector('.vpan');
    if (!open) { if (p) p.remove(); } else {
      if (!p) { p = document.createElement('div'); p.className = 'vpan'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', 'Səsli söhbət'); pl.appendChild(p); }
      p.style.top = b.offsetTop + b.offsetHeight + 'px';
      p.innerHTML = `<div class="vh"><b>Səsli söhbət</b><button data-v="list" aria-label="Bağla">×</button></div>
        ${v.err ? `<p class="bad">${E(v.err)}</p>` : ''}
        ${ps.length ? ps.map(x => `<div class="vr"><div><b>${E(x.name || '…')}</b><small>${E(say(x))}</small></div>
          <button class="vb ${x.hear ? 'on' : 'off'}" data-v="hear" data-j="${x.j}" aria-pressed="${x.hear}">${EAR(!x.hear)}<span>${x.hear ? 'Eşidirəm' : 'Eşitmirəm'}</span></button>
          <button class="vb ${x.send ? 'on' : 'off'}" data-v="send" data-j="${x.j}" aria-pressed="${x.send}">${MIC(!x.send)}<span>${x.send ? 'Məni eşitsin' : 'Məni eşitməsin'}</span></button></div>`).join('') : '<p>Otağa başqa oyunçu qoşulanda burada görünəcək.</p>'}
        <p>Yuxarıdakı düymələr hamıya aiddir, buradakılar yalnız bir oyunçuya. Mikrofonunuzun və səsinizin açıq olub-olmadığını qarşı tərəf görür. Söhbət yazılmır.</p>`;
    }
    if (focus) { const f = pl.querySelector(`[data-v="${focus}"]`); if (f) f.focus({ preventScroll: true }); }
  }
  const say = x => !x.live ? 'səs qoşulur…' : (x.mic ? 'mikrofonu açıqdır' : 'mikrofonu bağlıdır') + ', ' + (x.ear ? 'sizi eşidə bilir' : 'sizi eşitmir');
  function levels() {
    const b = bar(); if (!b || !v) return; const m = b.querySelector('[data-v=mic]'); if (m) m.classList.toggle('talk', v.level > .06);
    v.ps.forEach(x => { const c = b.querySelector(`.vc[data-j="${x.j}"]`); if (c) c.classList.toggle('talk', x.lvl > .04 && v.ear && x.hear); });
  }
  document.addEventListener('click', e => {
    const t = e.target.closest('#player [data-v]'); if (!t || !v) { if (open && !e.target.closest('.vpan')) { open = false; draw(); } return; }
    const a = t.dataset.v, j = +t.dataset.j;
    if (a === 'mic') v.setMic(!v.mic);
    else if (a === 'ear') { v.setEar(!v.ear); try { localStorage.setItem('tnt.ear', v.ear ? '1' : '0'); } catch (x) {} }
    else if (a === 'list') { if (v.blocked) v.unlock(); else { open = !open; draw(); } }
    else if (a === 'hear' || a === 'send') { const x = v.ps.get(j); if (x) v.setPeer(j, a, !x[a]); }
  });
  addEventListener('keydown', e => { if (e.key === 'Escape' && open) { open = false; draw(); } });
  /* Telefon səsi yalnız toxunuşdan sonra buraxır: oyunun içindəki istənilən toxunuş da səsi açır */
  const wake = () => { if (v && !v.dead && v.ac && (v.blocked || v.ac.state !== 'running')) v.unlock(); };
  const listen = d => { if (d && !d.tntWake) { d.tntWake = true; ['pointerup', 'touchend', 'click', 'keydown'].forEach(k => d.addEventListener(k, wake, true)); } };
  listen(document);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); });
  addEventListener('pagehide', () => { if (v) v.leave(); });

  window.TNTVoice = {
    get core() { return v; },
    join(room, name) {
      room = String(room).replace(/[^A-Za-z0-9_-]/g, ''); if (!room || !window.RTCPeerConnection || !navigator.mediaDevices) return;
      if (v && !v.dead && v.room === room) return;
      if (!v) { v = new Voice(name, { onchange: draw, onlevel: levels }); try { v.ear = localStorage.getItem('tnt.ear') !== '0'; } catch (e) {} }
      try { listen(document.querySelector('#player iframe').contentDocument); } catch (e) {}
      session('playback'); v.name = name; v.join(room);
    },
    leave() { if (v && !v.dead) v.leave(); },
    /* Oyun kimin kimi eşitdiyini idarə edir; otaqdan çıxanda hədd özü silinir */
    gate(g) { if (v && !v.dead) v.setGate(g); }
  };
})();
