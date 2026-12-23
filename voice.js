/* TNT Games — oyun otağında səsli söhbət.
   Səs birbaşa oyunçular arasında gedir (WebRTC, hər kəs hər kəslə), serverdə saxlanılmır və yazılmır.
   Otaq = oyunun öz onlayn otağı. Hər iştirakçı PeerJS-də "tntv-<otaq>-<yer>" adlı bir yer tutur və
   qalan yerlərdəki hər kəsə qoşulur; ona görə ayrıca siyahı və ya server lazım deyil. */
'use strict';
(function () {
  const LIB = 'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js', SLOTS = 10;
  let libP = null;
  const lib = () => window.Peer ? Promise.resolve() : libP || (libP = new Promise((ok, no) => {
    const s = document.createElement('script'); s.src = LIB; s.onload = ok;
    s.onerror = () => { libP = null; s.remove(); no(new Error('lib')); }; document.head.appendChild(s);
  }));

  /* ---------- nüvə: bir otaq, bir iştirakçı ---------- */
  class Voice {
    constructor(name, opt) {
      this.name = name; this.opt = opt; this.peer = null; this.slot = -1; this.ps = new Map(); this.pref = new Map(); this.dead = true; this.gen = 0;
      this.mic = false; this.ear = true; this.track = null; this.stream = null; this.err = ''; this.blocked = false; this.level = 0;
    }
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
      this.claim(0, gen);
    }
    later(f, ms) { const g = this.gen; setTimeout(() => { if (g === this.gen) f(); }, ms); }
    id(i) { return 'tntv-' + this.room + '-' + i; }
    claim(i, gen) {
      if (gen !== this.gen) return;
      if (i >= SLOTS) { this.err = 'Səsli söhbətdə yer yoxdur.'; this.later(() => this.claim(0, gen), 15000); this.ch(); return; }
      const p = new window.Peer(this.id(i), window.TNT && TNT.ice ? { config: TNT.ice() } : undefined); let open = false; this.peer = p;
      p.on('open', () => { if (gen !== this.gen) return p.destroy(); if (open) return; open = true; this.slot = i; this.err = ''; for (let j = 0; j < SLOTS; j++) if (j !== i) this.dial(j, 0); this.ch(); });
      p.on('connection', c => this.wire(c, +String(c.peer).split('-').pop(), false));
      p.on('call', call => { const j = +String(call.peer).split('-').pop(), x = this.ps.get(j); if (!x || gen !== this.gen) return call.close(); this.media(x, call); call.answer(this.quiet); this.apply(x); });
      p.on('disconnected', () => { if (gen === this.gen && open && !p.destroyed) this.later(() => { if (!p.destroyed && p.disconnected) p.reconnect(); }, 2000); });
      p.on('error', e => {
        if (gen !== this.gen || e.type === 'peer-unavailable') return;
        if (!open) { p.destroy(); if (e.type === 'unavailable-id') this.claim(i + 1, gen); else this.later(() => this.claim(0, gen), 5000); }
        else if (p.destroyed) { this.drop(); this.later(() => this.claim(0, gen), 3000); }
      });
    }
    dial(j, n) {
      if (this.dead || !this.peer || this.peer.destroyed || this.ps.has(j)) return;
      const c = this.peer.connect(this.id(j), { reliable: true, serialization: 'json', metadata: { n: this.name } }); if (c) this.wire(c, j, true, n);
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
        x = { j, c, by, name: mine ? '' : String(c.metadata && c.metadata.n || 'Oyunçu').slice(0, 24), mic: false, ear: true, hearMe: true, hear: true, send: true, lvl: 0, live: false, seen: Date.now() };
        this.ps.set(j, x); this.recall(x); this.tell(x);
        if (mine) { this.media(x, this.peer.call(this.id(j), this.quiet)); this.apply(x); }
        this.ch();
      });
      c.on('data', d => {
        if (!x || !d || gen !== this.gen) return; x.seen = Date.now();
        if (d.t === 'st') { const was = x.name; x.name = String(d.n || 'Oyunçu').slice(0, 24); x.mic = !!d.mic; x.ear = !!d.ear; if (!was) { this.recall(x); this.apply(x); this.vol(x); this.tell(x); } if (!was || JSON.stringify([d.mic, d.ear, d.n]) !== x.last) { x.last = JSON.stringify([d.mic, d.ear, d.n]); this.ch(); } }
        if (d.t === 'bye') { x.bye = true; this.gone(x); }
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
    cut(x) { this.ps.delete(x.j); try { x.call && x.call.close(); } catch (e) {} try { x.c.close(); } catch (e) {} if (x.au) { x.au.srcObject = null; x.au.remove(); } if (x.src) x.src.disconnect(); }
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
    unlock() { this.ac && this.ac.resume().catch(() => {}); this.ps.forEach(x => x.au && this.play(x)); }
    vol(x) { if (x.au) x.au.muted = !(this.ear && x.hear); }
    /* Bu oyunçuya nə göndərilir: mikrofon, yoxsa səssizlik */
    apply(x) {
      const pc = x.call && x.call.peerConnection; if (!pc) return;
      const t = this.mic && x.name && x.send && this.track || this.quiet.getAudioTracks()[0];
      pc.getSenders().forEach(s => s.replaceTrack(t).catch(() => {}));   // sıra ilə icra olunur, ona görə müqayisəsiz
    }
    tell(x) { try { x.c.send({ t: 'st', n: this.name, mic: this.mic && x.send, ear: this.ear && x.hear }); } catch (e) {} }
    sync() { this.ps.forEach(x => { this.apply(x); this.vol(x); this.tell(x); }); this.ch(); }
    async setMic(on) {
      this.unlock(); this.err = '';
      if (!on) { this.mic = false; if (this.stream) this.stream.getTracks().forEach(t => t.stop()); this.stream = this.track = null; if (this.ms) { this.ms.disconnect(); this.ms = null; } this.level = 0; return this.sync(); }
      if (this.mic || this.asking) return; this.asking = true; const gen = this.gen;
      try {
        const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
        if (gen !== this.gen) { s.getTracks().forEach(t => t.stop()); return; }
        this.stream = s; this.track = s.getAudioTracks()[0]; this.mic = true;
        this.track.onended = () => { if (this.stream === s) this.setMic(false); };
        this.ms = this.ac.createMediaStreamSource(s); this.an = this.ac.createAnalyser(); this.an.fftSize = 512; this.ms.connect(this.an);
      } catch (e) {
        this.err = e.name === 'NotAllowedError' ? 'Mikrofona icazə verilməyib. Brauzerin sayt ayarlarından icazə verin.' : e.name === 'NotFoundError' ? 'Mikrofon tapılmadı.' : e.name === 'NotReadableError' ? 'Mikrofon başqa proqramda istifadə olunur.' : 'Mikrofon açılmadı.';
      } finally { this.asking = false; }
      this.sync();
    }
    setEar(on) { this.ear = on; if (on) this.unlock(); this.sync(); }
    setPeer(j, k, on) { const x = this.ps.get(j); if (!x) return; x[k] = on; if (x.name) this.pref.set(x.name, { hear: x.hear, send: x.send }); this.sync(); }
    meter() {
      const lv = an => { if (!an) return 0; const b = new Uint8Array(an.fftSize); an.getByteTimeDomainData(b); let m = 0; for (const v of b) m = Math.max(m, Math.abs(v - 128)); return m / 128; };
      this.level = this.mic ? lv(this.an) : 0; const now = Date.now(); this.n = (this.n | 0) + 1;
      this.ps.forEach(x => { x.lvl = x.mic ? lv(x.an) : 0; if (this.n % 25 === 0) this.tell(x); if (now - x.seen > 20000) this.gone(x); });
      this.opt.onlevel && this.opt.onlevel(this);
    }
    drop() { [...this.ps.values()].forEach(x => this.cut(x)); this.ps.clear(); this.slot = -1; }
    leave() {
      this.gen++; clearInterval(this.iv); this.dead = true;
      this.ps.forEach(x => { try { x.c.send({ t: 'bye' }); } catch (e) {} });
      if (this.stream) this.stream.getTracks().forEach(t => t.stop()); this.stream = this.track = null; this.mic = false; this.level = 0; this.blocked = false; this.err = '';
      if (this.ms) { this.ms.disconnect(); this.ms = null; }
      const p = this.peer, old = [...this.ps.values()]; this.peer = null; this.ps.clear(); this.slot = -1;
      old.forEach(x => { if (x.au) { x.au.srcObject = null; x.au.remove(); } });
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
  addEventListener('pagehide', () => { if (v) v.leave(); });

  window.TNTVoice = {
    get core() { return v; },
    join(room, name) {
      room = String(room).replace(/[^A-Za-z0-9_-]/g, ''); if (!room || !window.RTCPeerConnection || !navigator.mediaDevices) return;
      if (v && !v.dead && v.room === room) return;
      if (!v) { v = new Voice(name, { onchange: draw, onlevel: levels }); try { v.ear = localStorage.getItem('tnt.ear') !== '0'; } catch (e) {} }
      v.name = name; v.join(room);
    },
    leave() { if (v && !v.dead) v.leave(); }
  };
})();
