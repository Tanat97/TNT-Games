/* KÖZ KARVANI — drawing, sound, input and menus. The rules live in engine.js. */
(function () {
  'use strict';
  const K = window.Koz, { T, W, H, PW, PH, LEVELS } = K;
  const $ = id => document.getElementById(id);
  const cv = $('c'), g = cv.getContext('2d');
  const TEXT = {
    az: { tag: 'Gecə səhrasında çıraqlar yola çıxır. Heç kim öz işığı ilə keçə bilmir.', solo: '1 oyunçu', many: n => n + ' oyunçu', play: 'Oynayın', on: 'Səs: açıq', off: 'Səs: bağlı', lang: 'English',
      online: 'Dostlarla onlayn', nameL: 'Adınız', make: 'Otaq qurun', joinB: 'Qoşulun', codeL: 'Otaq kodu', back: 'Geri', room: 'Otaq', copy: 'Linki kopyalayın', copied: 'Link kopyalandı', startB: 'Başlayın', leaveB: 'Otaqdan çıxın', toRoom: 'Otağa qayıdın',
      onlineText: 'Otaq qurun və kodu dostlarınıza göndərin. 2–4 nəfər, hərə öz cihazında.', roomHost: 'Dostlarınız kodu yazsın və ya linki açsın. Səviyyəni siz seçirsiniz. Oyun bitənə qədər səhifəniz açıq qalmalıdır.', roomGuest: 'Otağa qoşuldunuz. Oyunu otaq sahibi başladır.',
      you: ' (siz)', owner: ', otaq sahibi', free: 'Boş yer', needOne: 'Ən azı bir dost gözlənilir…', ready: n => n + ' oyunçu hazırdır.', waitHost: 'Oyunun başlaması gözlənilir…', levelL: 'Səviyyə',
      away: n => n + ' ilə əlaqə kəsildi', awayText: 'Qayıdana qədər oyun dayanıb.', without: 'Onsuz davam edin', wonGuest: 'Növbəti səviyyəni otaq sahibi başladır.', netMenu: 'Oyun davam edir', netMenuText: 'Onlayn oyunda fasilə yoxdur: dostlarınız oynamağa davam edir.',
      net: { wait: 'Bağlantı qurulur…', nolib: 'Onlayn kitabxana yüklənmədi. İnterneti yoxlayın.', error: 'Bağlantı alınmadı. Bir az sonra yenidən cəhd edin.', badcode: 'Kod 5 simvoldan ibarət olmalıdır.', nohost: 'Bu kodla otaq tapılmadı. Otaq sahibinin səhifəsi açıq olmalıdır.', gone: 'Otaq sahibi ilə əlaqə bərpa olunmadı.', full: 'Otaq doludur (4 nəfər).', started: 'Oyun artıq başlayıb. Otaq sahibi otağa qayıdanda qoşulun.', closed: 'Otaq sahibi otağı bağladı.' },
      say: { joined: n => n + ' qoşuldu', left: n => n + ' çıxdı', lost: n => n + ' ilə əlaqə kəsildi', back: n => n + ' qayıtdı', again: () => 'Əlaqə kəsildi, yenidən qoşulur…' },
      again: 'Yenidən', pause: 'Fasilə', swap: 'Dəyişin (Q)', paused: 'Fasilə', pausedText: 'Esc: davam. R: səviyyə yenidən başlayır.', go: 'Davam edin', menu: 'Menyu', next: 'Növbəti',
      win: 'Mayak yandı!', winText: (n, t) => `Qığılcım: ${n}/3. Vaxt: ${t} san.`, end: 'Karvan çatdı!', endText: 'Bütün mayaklar yanır. Oynadığınız üçün sağ olun!',
      keys: ['A D: hərəkət, W: tullanma (oxlar da olar). Q: o biri çıraq.', '1: A D W', '2: ← → ↑', '3: J L I', '4: Numpad 4 6 8', 'Geympad da işləyir.', '◀ ▶: hərəkət, ▲: tullanma, ⇄: o biri çıraq.', 'Birlikdə oynamaq üçün klaviatura və ya geympad qoşun.'] },
    en: { tag: 'Lamps set out across the night desert. Nobody can cross by their own light.', solo: '1 player', many: n => n + ' players', play: 'Play', on: 'Sound: on', off: 'Sound: off', lang: 'Azərbaycanca',
      online: 'Play online', nameL: 'Your name', make: 'Create a room', joinB: 'Join', codeL: 'Room code', back: 'Back', room: 'Room', copy: 'Copy link', copied: 'Link copied', startB: 'Start', leaveB: 'Leave room', toRoom: 'Back to room',
      onlineText: 'Create a room and send the code to your friends. 2–4 players, each on their own device.', roomHost: 'Friends enter the code or open the link. You choose the level. Keep this page open until the game ends.', roomGuest: 'You are in the room. The host starts the game.',
      you: ' (you)', owner: ', host', free: 'Free seat', needOne: 'Waiting for at least one friend…', ready: n => n + ' players ready.', waitHost: 'Waiting for the host to start…', levelL: 'Level',
      away: n => 'Lost connection to ' + n, awayText: 'The game is on hold until they return.', without: 'Continue without them', wonGuest: 'The host starts the next level.', netMenu: 'The game goes on', netMenuText: 'There is no pause online: your friends keep playing.',
      net: { wait: 'Connecting…', nolib: 'The online library did not load. Check your internet.', error: 'Could not connect. Try again shortly.', badcode: 'The code has 5 characters.', nohost: 'No room with this code. The host must keep the page open.', gone: 'Could not reach the host again.', full: 'The room is full (4 players).', started: 'The game has started. Join when the host returns to the room.', closed: 'The host closed the room.' },
      say: { joined: n => n + ' joined', left: n => n + ' left', lost: n => 'Lost connection to ' + n, back: n => n + ' is back', again: () => 'Connection lost, reconnecting…' },
      again: 'Restart', pause: 'Pause', swap: 'Switch (Q)', paused: 'Paused', pausedText: 'Esc: continue. R: restart the level.', go: 'Continue', menu: 'Menu', next: 'Next',
      win: 'The beacon is lit!', winText: (n, t) => `Sparks: ${n}/3. Time: ${t} s.`, end: 'The caravan has arrived!', endText: 'Every beacon is burning. Thank you for playing!',
      keys: ['A D to walk, W to jump (arrows work too). Q: switch lamp.', '1: A D W', '2: ← → ↑', '3: J L I', '4: Numpad 4 6 8', 'Gamepads work too.', '◀ ▶: walk, ▲: jump, ⇄: switch lamp.', 'To play together, connect a keyboard or gamepads.'] }
  };
  const KEYS = [
    { left: 'KeyA', right: 'KeyD', jump: 'KeyW' }, { left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp' },
    { left: 'KeyJ', right: 'KeyL', jump: 'KeyI' }, { left: 'Numpad4', right: 'Numpad6', jump: 'Numpad8' }
  ];
  const GLAZE = [['#2fa79b', '#17635f'], ['#c23b55', '#74203a'], ['#e0a02e', '#8c5a18'], ['#9a86d8', '#55458c']];

  // Saved progress; storage can be blocked inside a platform's frame, so failure is fine.
  const save = { open: 1, best: [], end: 0, done: [], humans: 1, lang: 'az', sound: true };
  try {
    const old = JSON.parse(localStorage.getItem('koz-karvani') || '{}');
    if (Number.isInteger(old.open)) save.open = Math.max(1, Math.min(LEVELS.length, old.open));
    if (Array.isArray(old.best)) save.best = old.best.slice(0, LEVELS.length).map(n => Math.max(0, Math.min(3, n | 0)));
    if ([1, 2, 3, 4].includes(old.humans)) save.humans = old.humans;
    if (old.end) save.end = 1;
    save.done = Array.isArray(old.done) ? [...new Set(old.done)].filter(i => Number.isInteger(i) && i >= 0 && i < LEVELS.length) : LEVELS.map((d, i) => i).filter(i => i < save.open - 1 || (save.end && i === LEVELS.length - 1));
    if (old.lang === 'en') save.lang = 'en';
    if (old.sound === false) save.sound = false;
  } catch (e) { /* start fresh */ }
  const store = () => { try { localStorage.setItem('koz-karvani', JSON.stringify(save)); } catch (e) { /* not saved */ } };

  const N = window.KozNet;
  let seq = 0, hist = [], ghost = [], err = [], wonAt = 0, netClock = 0, remote = [];     // online play
  let s = K.create(0, 2), mode = 'menu', solo = 0, chosen = save.open - 1, clock = 0;
  const down = new Set(), touch = { left: false, right: false, jump: false };
  const L = () => TEXT[save.lang], li = () => save.lang === 'az' ? 0 : 1;

  /* ---------- sound ---------- */
  let ac = null, out = null, nextNote = 0;
  function wake() {
    if (!save.sound) return;
    try {
      if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); out.gain.value = 0.5; out.connect(ac.destination); }
      if (ac.state === 'suspended') ac.resume();
    } catch (e) { ac = null; }
  }
  function tone(f, len, vol, type = 'triangle', to = f, at = 0) {
    if (!ac || !save.sound || ac.state !== 'running') return;
    const t = ac.currentTime + at, o = ac.createOscillator(), v = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
    v.gain.setValueAtTime(0.0001, t); v.gain.linearRampToValueAtTime(vol, t + 0.012); v.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(v); v.connect(out); o.start(t); o.stop(t + len + 0.02);
  }
  const SFX = {
    jump: () => tone(260, 0.13, 0.12, 'triangle', 430), land: () => tone(120, 0.07, 0.1, 'sine', 80),
    out: () => tone(500, 0.35, 0.14, 'sawtooth', 90), lit: () => { tone(330, 0.15, 0.14); tone(495, 0.25, 0.14, 'triangle', 495, 0.08); },
    spark: () => { tone(880, 0.12, 0.12); tone(1174, 0.2, 0.1, 'triangle', 1174, 0.06); }, on: () => tone(180, 0.1, 0.16, 'square', 240), off: () => tone(220, 0.1, 0.1, 'square', 150),
    fall: () => tone(300, 0.45, 0.14, 'sine', 60), dark: () => tone(200, 0.9, 0.18, 'sine', 50),
    win: () => [294, 370, 440, 587, 740].forEach((f, i) => tone(f, 0.5, 0.15, 'triangle', f, i * 0.11))
  };
  function music() {   // slow random plucks over a soft drone; nothing is composed ahead
    if (mode !== 'play' || clock < nextNote) return;
    const scale = [147, 156, 185, 196, 220, 233, 294];
    tone(scale[Math.floor(Math.random() * scale.length)], 1.4, 0.05);
    if (Math.random() < 0.3) tone(73.5, 3, 0.06, 'sine');
    nextNote = clock + 26 + Math.floor(Math.random() * 3) * 26;
  }

  /* ---------- input ---------- */
  const typed = c => KEYS.some(k => k.left === c || k.right === c || k.jump === c) || c === 'Space';
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    wake();
    if (mode === 'play') {
      if (typed(e.code)) { e.preventDefault(); down.add(e.code); }
      if (e.repeat) return;
      if (e.code === 'KeyQ') swap();
      if (e.code === 'KeyR') again();
      if (e.code === 'Escape') pause();
    } else if (mode === 'pause' && !e.repeat) {
      if (e.code === 'Escape') resume();
      if (e.code === 'KeyR') again();
    }
  });
  addEventListener('keyup', e => down.delete(e.code));
  addEventListener('blur', () => { release(); if (mode === 'play' && !N.on) pause(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { release(); if (mode === 'play' && !N.on) pause(); } });
  function release() { down.clear(); touch.left = touch.right = touch.jump = false; }
  for (const b of document.querySelectorAll('#touch button')) {
    const k = b.dataset.k;
    b.addEventListener('pointerdown', e => { e.preventDefault(); wake(); if (k === 'swap') swap(); else { touch[k] = true; try { b.setPointerCapture(e.pointerId); } catch (x) { /* fine */ } } });
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, () => { if (k !== 'swap') touch[k] = false; });
    b.addEventListener('contextmenu', e => e.preventDefault());
  }
  const padSwap = [];
  function read() {
    const inp = s.players.map(() => ({ left: false, right: false, jump: false }));
    const add = (i, k) => { if (inp[i]) for (const n of ['left', 'right', 'jump']) if (k[n]) inp[i][n] = true; };
    if (N.on) {          // online every key set drives your own lamp
      for (const k of KEYS.slice(0, 2)) add(N.me, { left: down.has(k.left), right: down.has(k.right), jump: down.has(k.jump) || down.has('Space') });
      add(N.me, touch);
    } else if (save.humans === 1) {
      for (const k of KEYS.slice(0, 2)) add(solo, { left: down.has(k.left), right: down.has(k.right), jump: down.has(k.jump) || down.has('Space') });
      add(solo, touch);
    } else KEYS.forEach((k, i) => add(i, { left: down.has(k.left), right: down.has(k.right), jump: down.has(k.jump) }));
    let pads = [];
    try { pads = [...(navigator.getGamepads ? navigator.getGamepads() : [])].filter(p => p && p.connected); } catch (e) { /* blocked */ }
    pads.forEach((p, i) => {
      const b = n => !!(p.buttons[n] && p.buttons[n].pressed), x = p.axes[0] || 0;
      add(N.on ? N.me : save.humans === 1 ? solo : i, { left: x < -0.4 || b(14), right: x > 0.4 || b(15), jump: b(0) });
      if (b(3) && !padSwap[i]) swap();
      padSwap[i] = b(3);
    });
    return inp;
  }
  function swap() { if (mode === 'play' && save.humans === 1 && !N.on) { solo = 1 - solo; tone(400, 0.08, 0.1, 'sine', 520); } }

  /* ---------- flow ---------- */
  let bits = [], shown = 0;
  const padOn = () => (N.on || save.humans === 1) && matchMedia('(pointer:coarse)').matches;
  function again() { if (!N.on) begin(s.index); else if (N.host) launch(s.index); }
  function launch(i) { chosen = i; const n = N.start(i); if (n) begin(i, n); }
  function begin(i, count) {
    s = K.create(i, count || Math.max(2, save.humans)); seq = 0; netClock = 0; hist = []; err = s.players.map(() => ({ x: 0, y: 0 })); wonAt = 0; remote = [];
    $('online').hidden = $('room').hidden = true; $('cMain').hidden = $('cAgain').hidden = $('cMenu').hidden = false; chosen = i; solo = 0; bits = []; release(); mode = 'play'; shown = 0;
    $('menu').hidden = $('card').hidden = true; $('hud').hidden = false;
    $('touch').hidden = !padOn(); document.querySelector('[data-k=swap]').hidden = N.on;
    if (document.activeElement) document.activeElement.blur();
    label();
  }
  function card(title, text, main) {
    release(); $('cTitle').textContent = title; $('cText').textContent = text; $('cMain').textContent = main;
    $('cAgain').textContent = L().again; $('cMenu').textContent = L().menu; $('card').hidden = false; $('touch').hidden = true; $('cMain').focus();
  }
  function pause() {
    mode = 'pause'; const t = L();
    if (!N.on) return card(t.paused, t.pausedText, t.go);
    card(t.netMenu, t.netMenuText, t.go); $('cAgain').hidden = !N.host; $('cMenu').textContent = N.host ? t.toRoom : t.leaveB;
  }
  function resume() { mode = 'play'; release(); $('card').hidden = true; $('touch').hidden = !padOn(); document.activeElement.blur(); }
  function menu() { mode = 'menu'; $('online').hidden = $('room').hidden = true; $('card').hidden = $('hud').hidden = $('touch').hidden = true; $('menu').hidden = false; label(); }
  function won() {
    mode = 'won';
    const n = s.sparks.filter(k => k.got).length, last = s.index === LEVELS.length - 1;
    if (last) save.end = 1;
    if (!save.done.includes(s.index)) {      // only the first time a level is finished counts
      save.done.push(s.index);
      try { if (window.TNT) window.TNT.report('koz', { result: 'win', mode: N.on ? 'online' : 'bot', level: Math.min(2, Math.floor(s.index / 4)) }); } catch (e) { /* standalone */ }
    }
    save.best[s.index] = Math.max(save.best[s.index] || 0, n);
    save.open = Math.max(save.open, Math.min(LEVELS.length, s.index + 2)); store();
    const score = L().winText(n, Math.round(s.frame / 60));
    card(last ? L().end : L().win, last ? L().endText + ' ' + score : score, last ? L().menu : L().next);
    $('cMenu').hidden = last;
    if (N.on) { $('cMenu').hidden = false; $('cMenu').textContent = N.host ? L().toRoom : L().leaveB; $('cMain').hidden = !N.host || last; $('cAgain').hidden = !N.host; if (!N.host) $('cText').textContent += ' ' + L().wonGuest; }
  }
  $('cMain').onclick = () => { if (mode === 'pause') return resume(); if (N.on) { if (mode === 'away') launch(s.index); else launch(s.index + 1); return; } $('cMenu').hidden = false; if (s.index === LEVELS.length - 1) { menu(); } else begin(s.index + 1); };
  $('cAgain').onclick = () => { $('cMenu').hidden = false; again(); };
  $('cMenu').onclick = () => { if (!N.on) menu(); else if (N.host) { N.toRoom(); showRoom(); } else { N.leave(); showOnline(); } };
  $('bPlay').onclick = () => { wake(); begin(chosen); };
  $('bAgain').onclick = () => { again(); $('bAgain').blur(); };
  $('bPause').onclick = () => { if (mode === 'play') pause(); };
  $('bSwap').onclick = () => { swap(); $('bSwap').blur(); };
  $('bSound').onclick = () => { save.sound = !save.sound; store(); wake(); label(); };
  $('bLang').onclick = () => { save.lang = save.lang === 'az' ? 'en' : 'az'; store(); label(); };

  /* ---------- online ---------- */
  let note = 0;
  function toast(t) { $('toast').textContent = t; $('toast').hidden = false; clearTimeout(note); note = setTimeout(() => { $('toast').hidden = true; }, 2600); }
  function showOnline(why) {
    menu(); const t = L(); $('menu').hidden = true; $('online').hidden = false;
    $('oTitle').textContent = t.online; $('oText').textContent = t.onlineText; $('oNameL').textContent = t.nameL; $('oCodeL').textContent = t.codeL; $('oMake').textContent = t.make; $('oJoin').textContent = t.joinB; $('oBack').textContent = t.back;
    status(why || '');
  }
  function status(k) { $('oStatus').textContent = k ? L().net[k] || '' : ''; $('oMake').disabled = $('oJoin').disabled = k === 'wait'; }
  function showRoom() {
    const t = L(); mode = 'room'; release(); for (const i of ['menu', 'online', 'card', 'hud', 'touch']) $(i).hidden = true; $('room').hidden = false;
    $('rTitle').textContent = t.room + ' ' + N.code; $('rText').textContent = N.host ? t.roomHost : t.roomGuest;
    $('rLink').value = location.origin + location.pathname + '?otaq=' + N.code; $('rCopy').textContent = t.copy; $('rStart').textContent = t.startB; $('rLeave').textContent = t.leaveB; $('rLevelL').textContent = t.levelL;
    $('rSeats').replaceChildren(...[0, 1, 2, 3].map(i => { const d = document.createElement('div'), m = N.members[i]; d.textContent = m ? m.name + (i === N.me ? t.you : '') + (i ? '' : t.owner) : t.free; d.style.borderColor = m ? GLAZE[i][0] : ''; d.className = m ? '' : 'free'; return d; }));
    $('rLevelBox').hidden = $('rStart').hidden = !N.host; $('rStart').disabled = N.members.length < 2;
    $('rLevel').replaceChildren(...LEVELS.slice(0, save.open).map((d, i) => { const o = document.createElement('option'); o.value = i; o.textContent = (i + 1) + '. ' + d.name[li()]; return o; }));
    $('rLevel').value = chosen = Math.min(chosen, save.open - 1);
    $('rStatus').textContent = !N.host ? t.waitHost : N.members.length < 2 ? t.needOne : t.ready(N.members.length);
  }
  const who = () => { const v = $('oName').value.trim().slice(0, 14); try { localStorage.setItem('koz-name', v); } catch (e) { /* not saved */ } return v || (li() ? 'Player' : 'Oyunçu'); };
  try { $('oName').value = (localStorage.getItem('koz-name') || '').slice(0, 14); } catch (e) { /* blocked */ }
  $('bOnline').onclick = () => { wake(); showOnline(); };
  $('oBack').onclick = () => { N.leave(); menu(); };
  $('oMake').onclick = () => { wake(); N.create(who()); };
  $('oJoin').onclick = () => { wake(); N.join($('oCode').value, who()); };
  $('oCode').addEventListener('keydown', e => { if (e.key === 'Enter' && !$('oJoin').disabled) $('oJoin').click(); });
  $('rLevel').onchange = () => { chosen = Number($('rLevel').value); };
  $('rStart').onclick = () => { wake(); launch(chosen); };
  $('rLeave').onclick = () => { N.leave(); showOnline(); };
  $('rCopy').onclick = () => { const f = $('rLink'); (navigator.clipboard ? navigator.clipboard.writeText(f.value) : Promise.reject()).then(() => toast(L().copied), () => { f.focus(); f.select(); toast('Ctrl+C'); }); };
  let announced = '';
  Object.assign(N.hooks, {
    status,
    toast: (k, n) => toast(L().say[k](n)),
    end: why => { if (mode !== 'menu' || !$('online').hidden) showOnline(why); },
    world: (lv, count) => { if (LEVELS[lv]) begin(lv, count); },
    room() {
      if (N.host && announced !== N.code) { announced = N.code; try { if (window.TNT) window.TNT.room('?otaq=' + N.code); } catch (e) { /* standalone */ } }
      if (!N.playing) return showRoom();
      const off = N.waiting();
      if (off.length && mode !== 'won') { mode = 'away'; card(L().away(off.join(', ')), L().awayText, L().without); $('cMain').hidden = $('cAgain').hidden = !N.host; $('cAgain').hidden = true; $('cMenu').hidden = false; $('cMenu').textContent = N.host ? L().toRoom : L().leaveB; }
      else if (!off.length && mode === 'away') resume();
    },
    /* Guest: take the host's state, then replay own buttons it has not seen yet */
    snap(data, ack, bits) {
      const drawn = s.players.map((p, i) => ({ x: p.x + err[i].x, y: p.y + err[i].y, dead: p.dead })), faces = s.players.map(p => p.step);
      if (ack === null || !Array.isArray(data) || data[0] < netClock && data[0] > 0 && netClock - data[0] < 600 || !K.unpack(s, data)) return;
      netClock = data[0]; remote = bits; wonAt = s.won ? wonAt || clock : 0;
      if (!s.won && !s.lost) for (let n = Math.max(ack + 1, seq - 40); n < seq; n++) K.step(s, inputs(hist[n % 64] || 0));
      s.events.length = 0;
      s.players.forEach((p, i) => { p.step = faces[i]; const x = drawn[i].x - p.x, y = drawn[i].y - p.y; err[i] = Math.hypot(x, y) > 90 || p.dead || drawn[i].dead ? { x: 0, y: 0 } : { x, y }; });
    }
  });
  const unbits = b => ({ left: !!(b & 1), right: !!(b & 2), jump: !!(b & 4) });
  const inputs = mine => s.players.map((p, i) => unbits(i === N.me ? mine : remote[i] || 0));
  /* One online step. The host counts for everybody, a guest only guesses ahead until the next state arrives. */
  function netStep() {
    const k = mode === 'play' ? read()[N.me] : {}, mine = (k.left ? 1 : 0) | (k.right ? 2 : 0) | (k.jump ? 4 : 0);
    if (N.host) {
      if (N.waiting().length) return;
      remote = N.take(); remote[N.me] = mine; K.step(s, inputs(mine));
      if (s.frame % 3 === 0 || s.won) N.sendSnap(K.pack(s), remote);
    } else {
      if (N.waiting().length) return;
      hist[seq % 64] = mine; const from = Math.max(0, seq - 7), b = []; for (let n = from; n <= seq; n++) b.push(hist[n % 64]);
      if (seq % 2 === 0 || (seq && hist[(seq - 1) % 64] !== mine)) N.sendInput(seq, b);
      seq++; if (!s.lost && !s.won) K.step(s, inputs(mine)); else s.events.length = 0;
      for (const e of err) { e.x *= 0.82; e.y *= 0.82; }
    }
  }

  function label() {
    const t = L(); document.documentElement.lang = save.lang;
    $('tag').textContent = t.tag; $('bPlay').textContent = t.play; $('bSound').textContent = save.sound ? t.on : t.off; $('bLang').textContent = t.lang;
    $('bAgain').textContent = t.again; $('bPause').textContent = t.pause; $('bSwap').textContent = t.swap; $('bSwap').hidden = N.on || save.humans !== 1; $('bAgain').hidden = N.on && !N.host; $('bOnline').textContent = t.online;
    $('keys').textContent = matchMedia('(pointer:coarse)').matches ? t.keys[save.humans === 1 ? 6 : 7] : save.humans === 1 ? t.keys[0] : t.keys.slice(1, save.humans + 1).join('   |   ') + '. ' + t.keys[5];
    $('title').textContent = (s.index + 1) + '. ' + s.def.name[li()]; $('hint').textContent = s.def.hint[li()];
    $('count').replaceChildren(...[1, 2, 3, 4].map(n => {
      const b = document.createElement('button'); b.textContent = n === 1 ? t.solo : t.many(n); b.setAttribute('aria-pressed', save.humans === n);
      b.onclick = () => { save.humans = n; store(); label(); $('count').children[n - 1].focus(); }; return b;
    }));
    $('levels').replaceChildren(...LEVELS.map((d, i) => {
      const b = document.createElement('button'), m = document.createElement('small'), n = save.best[i];
      b.textContent = (i + 1) + '. ' + d.name[li()]; m.textContent = n === undefined || n === null ? '···' : '✦'.repeat(n) + '·'.repeat(3 - n);
      b.append(m); b.disabled = i >= save.open; b.setAttribute('aria-pressed', i === chosen);
      b.onclick = () => { wake(); begin(i); }; return b;
    }));
  }

  /* ---------- drawing ---------- */
  const rnd = n => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
  const sky = document.createElement('canvas'); sky.width = W; sky.height = H;
  (function () {
    const c = sky.getContext('2d'), a = c.createLinearGradient(0, 0, 0, H);
    a.addColorStop(0, '#1b1440'); a.addColorStop(0.55, '#5a2a5e'); a.addColorStop(1, '#b5533f'); c.fillStyle = a; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 110; i++) { c.fillStyle = `rgba(255,236,200,${0.25 + rnd(i) * 0.6})`; const r = rnd(i + 900) * 1.4 + 0.4; c.beginPath(); c.arc(rnd(i + 200) * W, rnd(i + 500) * 300, r, 0, 7); c.fill(); }
    c.fillStyle = '#ffe3b0'; c.beginPath(); c.arc(735, 118, 36, 0, 7); c.fill(); c.fillStyle = '#2b1a4b'; c.beginPath(); c.arc(750, 108, 32, 0, 7); c.fill();
    [['#4a2452', 370, 46, 0.006], ['#37194a', 430, 34, 0.009], ['#28123c', 480, 26, 0.012]].forEach(([col, y, amp, f], n) => {
      c.fillStyle = col; c.beginPath(); c.moveTo(0, H);
      for (let x = 0; x <= W; x += 8) c.lineTo(x, y + Math.sin(x * f + n * 2.1) * amp + Math.abs(Math.sin(x * f * 0.7 + n)) * 18);
      c.lineTo(W, H); c.fill();
    });
    c.fillStyle = '#37194a'; c.fillRect(120, 330, 170, 90);      // a far caravanserai
    for (let i = 0; i < 4; i++) { c.fillStyle = '#7d3a55'; c.beginPath(); c.arc(145 + i * 40, 378, 12, Math.PI, 0); c.lineTo(157 + i * 40, 420); c.lineTo(133 + i * 40, 420); c.fill(); }
  })();
  function rock(x, y) {
    const px = x * T, py = y * T, free = (a, b) => K.tile(s, a, b) !== '#';
    g.fillStyle = rnd(x * 7 + y * 31) > 0.5 ? '#8a4a3f' : '#7f4340'; g.fillRect(px, py, T, T);
    g.strokeStyle = 'rgba(40,16,48,.35)'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(px, py + 20); g.lineTo(px + T, py + 20); const o = y % 2 ? 12 : 28; g.moveTo(px + o, py); g.lineTo(px + o, py + 20); g.moveTo(px + T - o, py + 20); g.lineTo(px + T - o, py + T); g.stroke();
    if (y > 0 && free(x, y - 1)) {        // woven edge along every walkable top
      g.fillStyle = '#e9b872'; g.fillRect(px, py, T, 9); g.fillStyle = '#a8324a';
      for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(px + i * 10, py + 8); g.lineTo(px + i * 10 + 5, py + 2); g.lineTo(px + i * 10 + 10, py + 8); g.fill(); }
    }
  }
  function flame(x, y, r, seed) {
    const w = Math.sin(clock * 0.21 + seed * 2) * r * 0.25;
    for (const [k, col] of [[1, '#ff7a2f'], [0.68, '#ffc14d'], [0.36, '#fff3c4']]) {
      g.fillStyle = col; g.beginPath(); g.moveTo(x + w * k, y - r * 2.1 * k);
      g.quadraticCurveTo(x + r * k * 1.1, y - r * 0.6 * k, x + r * 0.6 * k, y); g.quadraticCurveTo(x, y + r * 0.35, x - r * 0.6 * k, y); g.quadraticCurveTo(x - r * k * 1.1, y - r * 0.6 * k, x + w * k, y - r * 2.1 * k); g.fill();
    }
  }
  function lamp(p) {
    const x = p.x + PW / 2, b = p.y + PH, [col, dark] = GLAZE[p.id], walk = p.ground ? Math.sin(p.step * 3) * 3 : 3;
    g.strokeStyle = '#3a1a35'; g.lineWidth = 4; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x - 5, b - 7); g.lineTo(x - 5 + walk, b - 2); g.moveTo(x + 5, b - 7); g.lineTo(x + 5 - walk, b - 2); g.stroke();
    g.strokeStyle = dark; g.lineWidth = 4; g.beginPath(); g.arc(x - p.face * 11, b - 15, 6, 0, 7); g.stroke();   // handle
    g.fillStyle = col; g.beginPath(); g.moveTo(x - 6, b - 29); g.lineTo(x + 6, b - 29); g.quadraticCurveTo(x + 6, b - 24, x + 12, b - 17); g.quadraticCurveTo(x + 12, b - 5, x, b - 5); g.quadraticCurveTo(x - 12, b - 5, x - 12, b - 17); g.quadraticCurveTo(x - 6, b - 24, x - 6, b - 29); g.fill();
    g.fillStyle = dark; g.fillRect(x - 8, b - 31, 16, 4);
    g.strokeStyle = 'rgba(255,240,210,.55)'; g.lineWidth = 1.5; g.beginPath(); for (let i = -8; i <= 8; i += 4) g.lineTo(x + i, b - 8 + (i % 8 ? -2 : 1)); g.stroke();
    g.fillStyle = '#fff6df'; g.beginPath(); g.ellipse(x + p.face * 4, b - 17, 5, p.lit ? 5 : 2, 0, 0, 7); g.fill();      // one big eye
    g.fillStyle = '#2a1330'; g.beginPath(); g.arc(x + p.face * 5.5, b - 17, p.lit ? 2.4 : 1.4, 0, 7); g.fill();
    if (p.lit) flame(x, b - 31, 7, p.id);
    else { g.fillStyle = 'rgba(200,200,220,.5)'; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(x + Math.sin(clock * 0.06 + i) * 3, b - 36 - ((clock * 0.4 + i * 7) % 20), 2.2, 0, 7); g.fill(); } }
    if ((N.on ? p.id === N.me : save.humans === 1 && p.id === solo) && mode === 'play') { g.fillStyle = '#fff3c4'; const y = p.y - 26 + Math.sin(clock * 0.1) * 2; g.beginPath(); g.moveTo(x - 6, y); g.lineTo(x + 6, y); g.lineTo(x, y + 7); g.fill(); }
  }
  function nameTag(p) {
    if (!N.on || !N.members[p.id] || p.id === N.me) return;
    g.font = '600 13px "Trebuchet MS",sans-serif'; g.textAlign = 'center'; g.lineWidth = 3; g.strokeStyle = 'rgba(21,15,43,.85)'; g.fillStyle = '#f8e9cf';
    g.strokeText(N.members[p.id].name, p.x + PW / 2, p.y - 22 - p.id % 2 * 15); g.fillText(N.members[p.id].name, p.x + PW / 2, p.y - 22 - p.id % 2 * 15);
  }
  const shade = document.createElement('canvas'); shade.width = W; shade.height = H; const sh = shade.getContext('2d');
  function hole(x, y, r, a = 1) {
    const q = sh.createRadialGradient(x, y, r * 0.15, x, y, r); q.addColorStop(0, `rgba(0,0,0,${a})`); q.addColorStop(0.7, `rgba(0,0,0,${a * 0.6})`); q.addColorStop(1, 'rgba(0,0,0,0)');
    sh.fillStyle = q; sh.beginPath(); sh.arc(x, y, r, 0, 7); sh.fill();
  }
  function draw() {
    const guest = N.on && !N.host && err.length === s.players.length;
    if (guest) { ghost = s.players.map(p => [p.x, p.y]); s.players.forEach((p, i) => { p.x += err[i].x; p.y += err[i].y; }); }
    paint();
    if (guest) s.players.forEach((p, i) => { [p.x, p.y] = ghost[i]; });
  }
  function paint() {
    g.drawImage(sky, 0, 0);
    const glowCh = { 1: '#ff9f5a', 2: '#7fd6e8' };
    for (let y = 0; y < K.ROWS; y++) for (let x = 0; x < K.COLS; x++) {
      const t = s.g[y][x], px = x * T, py = y * T;
      if (t === '#') rock(x, y);
      else if (t === '1' || t === '2') {
        const on = s.active[t]; g.fillStyle = glowCh[t]; g.beginPath(); g.roundRect(px + 3, py + T - (on ? 4 : 9), T - 6, on ? 4 : 9, 3); g.fill();
        if (t === '2') { g.fillStyle = '#2a1330'; g.fillRect(px + 17, py + T - (on ? 4 : 9), 6, 9); }
      } else if (t === 'A' || t === 'B') {
        const c = t === 'A' ? 1 : 2; g.globalAlpha = s.gateOpen[t] ? 0.16 : 1; g.fillStyle = '#4b2338'; g.fillRect(px + 4, py, T - 8, T); g.strokeStyle = glowCh[c]; g.lineWidth = 3;
        g.beginPath(); g.moveTo(px + 20, py + 4); g.lineTo(px + 33, py + 20); g.lineTo(px + 20, py + 36); g.lineTo(px + 7, py + 20); g.closePath(); g.stroke(); g.globalAlpha = 1;
      } else if (t === 'r' || t === 'R' || t === 'S') {
        const c = t === 'R' ? 1 : 2, stop = t !== 'r' && s.active[c];
        if (K.tile(s, x, y - 1) === '#') { g.fillStyle = t === 'r' ? '#b9c6e6' : glowCh[c]; g.beginPath(); g.ellipse(px + 20, py + 4, 23, 9, 0, 0, 7); g.fill(); }
        if (!stop) { g.fillStyle = 'rgba(110,150,225,.13)'; g.fillRect(px, py, T, T); g.strokeStyle = 'rgba(175,210,255,.75)'; g.lineWidth = 2; g.beginPath(); for (let i = 0; i < 3; i++) { const o = (clock * 7 + rnd(x * 9 + i) * 40) % T; g.moveTo(px + 7 + i * 13, py + o); g.lineTo(px + 6 + i * 13, Math.min(py + T, py + o + 11)); } g.stroke(); }
      } else if (t === 'f') { g.fillStyle = '#4b2338'; g.beginPath(); g.moveTo(px + 4, py + 22); g.lineTo(px + 36, py + 22); g.lineTo(px + 27, py + 34); g.lineTo(px + 27, py + T); g.lineTo(px + 13, py + T); g.lineTo(px + 13, py + 34); g.fill(); flame(px + 20, py + 22, 11, 9); }
    }
    // beacon
    const bx = s.goal.x + 20, by = s.goal.y + T, ready = s.players.filter(p => K.atGoal(s, p)).length;
    g.fillStyle = '#e9b872'; g.beginPath(); g.moveTo(bx - 20, by); g.lineTo(bx - 12, by - 62); g.lineTo(bx + 12, by - 62); g.lineTo(bx + 20, by); g.fill();
    g.fillStyle = '#4b2338'; g.beginPath(); g.arc(bx, by - 18, 9, Math.PI, 0); g.lineTo(bx + 9, by); g.lineTo(bx - 9, by); g.fill(); g.fillRect(bx - 18, by - 68, 36, 7);
    s.players.forEach((p, i) => { g.fillStyle = i < ready ? '#ff7a2f' : '#8a5a55'; g.fillRect(bx - s.players.length * 4 + i * 8 + 1, by - 50, 6, 6); });
    if (s.won) flame(bx, by - 68, 20, 4);
    for (const m of s.stones) {
      const px = m.x * T, py = m.y * T; g.globalAlpha = 0.5 + m.glow * 0.5; g.fillStyle = m.glow > 0.6 ? '#d9f3ff' : '#7f8fc4'; g.beginPath(); g.roundRect(px + 2, py, T - 4, 13, 6); g.fill();
      g.strokeStyle = '#a7d9f7'; g.lineWidth = 1.5; g.beginPath(); g.arc(px + 20, py + 18, 7, 0.3, Math.PI - 0.3); g.stroke(); g.globalAlpha = 1;
    }
    for (const l of s.lifts) {
      g.strokeStyle = 'rgba(255,220,170,.35)'; g.lineWidth = 2; g.setLineDash([4, 6]); g.beginPath(); g.moveTo(l.x + 8, l.up); g.lineTo(l.x + 8, l.down); g.moveTo(l.x + l.w - 8, l.up); g.lineTo(l.x + l.w - 8, l.down); g.stroke(); g.setLineDash([]);
      g.fillStyle = '#4b2338'; g.beginPath(); g.roundRect(l.x + 1, l.y, l.w - 2, 13, 4); g.fill(); g.fillStyle = glowCh[l.ch]; g.fillRect(l.x + 6, l.y + 3, l.w - 12, 4);
    }
    for (const k of s.sparks) if (!k.got) { const r = 9 + Math.sin(clock * 0.08 + k.x) * 1.5; g.fillStyle = '#ffe28a'; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + clock * 0.012, q = i % 2 ? r * 0.4 : r; g.lineTo(k.x + Math.cos(a) * q, k.y + Math.sin(a) * q); } g.fill(); }
    for (const p of s.players) if (!p.dead) lamp(p);
    for (const b of bits) { g.globalAlpha = b.life / b.max; g.fillStyle = b.col; g.beginPath(); g.arc(b.x, b.y, b.r, 0, 7); g.fill(); } g.globalAlpha = 1;
    // night, opened up by every light
    sh.globalCompositeOperation = 'source-over'; sh.clearRect(0, 0, W, H); sh.fillStyle = `rgba(16,8,38,${s.won ? 0.12 : 0.5 + (s.lost ? 0.35 : 0)})`; sh.fillRect(0, 0, W, H); sh.globalCompositeOperation = 'destination-out';
    for (const p of s.players) if (!p.dead) hole(p.x + 13, p.y + 15, p.lit ? K.LIGHT + 25 + Math.sin(clock * 0.13 + p.id) * 4 : 55, p.lit ? 1 : 0.5);
    for (const k of s.sparks) if (!k.got) hole(k.x, k.y, 45, 0.7);
    hole(bx, by - 40, 110, 0.8);
    for (let y = 0; y < K.ROWS; y++) for (let x = 0; x < K.COLS; x++) if (s.g[y][x] === 'f') hole(x * T + 20, y * T + 15, 130);
    g.drawImage(shade, 0, 0);
    for (const p of s.players) if (!p.dead) nameTag(p);
  }
  function burst(x, y, col, n) { for (let i = 0; i < n; i++) { const m = 20 + Math.random() * 25; bits.push({ x, y, vx: (Math.random() - 0.5) * 5, vy: -Math.random() * 4, r: 1.5 + Math.random() * 2.5, col, life: m, max: m }); } }

  function tick() {
    clock++;
    if (mode === 'play' || (N.on && N.playing && mode !== 'won')) {
      if (N.on) netStep(); else K.step(s, read());
      music();
      let reset = false;
      for (const e of s.events) {
        if (SFX[e.t]) SFX[e.t]();
        if (e.t === 'spark') burst(e.x, e.y, '#ffe28a', 14);
        if (e.t === 'lit') burst(e.x, e.y, '#ff9a3c', 16);
        if (e.t === 'out') burst(e.x, e.y, '#b9c6e6', 14);
        if (e.t === 'fall') burst(e.x, H - 6, '#e9b872', 14);
        if (e.t === 'win' && (!N.on || N.host)) { burst(s.goal.x + 20, s.goal.y - 30, '#ffc14d', 60); shown = 55; }
        if (e.t === 'reset') reset = true;
      }
      if (N.on) {
        if (N.host && reset) launch(s.index);
        else if (N.host ? s.won : wonAt) { s.events.length = 0; if (!N.host && wonAt === clock - 1) burst(s.goal.x + 20, s.goal.y - 30, '#ffc14d', 60); if (N.host ? --shown <= 0 : clock - wonAt > 55) won(); else if (N.host) N.sendSnap(K.pack(s), remote); }
      } else if (reset) { const keep = solo; begin(s.index); solo = keep; }
      else if (s.won) { s.events.length = 0; if (--shown <= 0) won(); }
      $('score').textContent = '✦ ' + s.sparks.filter(k => k.got).length + '/3';
    }
    for (const b of bits) { b.x += b.vx; b.y += b.vy; b.vy += 0.12; b.life--; }
    bits = bits.filter(b => b.life > 0);
  }
  let last = 0, acc = 0;
  function pump(now) {
    acc += Math.min(N.on ? 400 : 100, Math.max(0, now - (last || now))); last = now;
    while (acc >= 1000 / 60) { acc -= 1000 / 60; tick(); }
  }
  function loop() { requestAnimationFrame(loop); pump(performance.now()); draw(); }
  // a page in the background gets few or no animation frames; online the others still need it to keep counting
  try { const w = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),16)'], { type: 'text/javascript' }))); w.onmessage = () => { if (N.on) pump(performance.now()); }; } catch (e) { /* visible play only */ }
  window.KozGame = { get state() { return s; }, get mode() { return mode; }, get solo() { return solo; }, tick, draw, begin };   // read by the tests
  label(); draw(); requestAnimationFrame(loop);
  const invite = new URLSearchParams(location.search).get('otaq');
  if (invite) { showOnline(); $('oCode').value = invite.slice(0, 5).toUpperCase(); N.join(invite, who()); }
})();
