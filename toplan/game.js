/* Toplan və Məstan — menyu, idarəetmə, kamera, səs və onlayn otaq (PeerJS).
   Onlayn oyunda fizikanı otaq sahibi hesablayır, qonaq düymələrini göndərir və hazır səhnəni görür. */
(function () {
  'use strict';
  const $ = id => document.getElementById(id), cv = $('cv'), KEY = 'toplan-mestan', PFX = 'tnt-toplan-', esc = s => String(s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  if (!window.planck) { $('menu').querySelector('.lead').textContent = 'Oyun mühərriki yüklənmədi. İnterneti yoxlayıb səhifəni yeniləyin.'; $('bGo').disabled = true; return; }
  const { Sim, clamp, wrap } = TM, NAME = ['Toplan', 'Məstan'], N = LEVELS.length;
  const MODE = {
    adv: 'Yuvaya çatın. Hər səviyyədə bir kolbasa gizlənib. İki nəfər oynayanda hər ikisi evə çatmalıdır.',
    hoop: 'Topu rəqibin səbətinə yuxarıdan salın. 5 xala ilk çatan qazanır.',
    isle: 'Rəqibi adadan suya salın: ona pəncə ilə təpik vurun və ya tutub atın. 5 xala ilk çatan qazanır.',
    feast: '60 saniyədə daha çox kolbasa yeyən qazanır. Bərabər olsa, növbəti kolbasa həll edir.'
  };
  /* ---------- yaddaş ---------- */
  let sv; try { sv = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { sv = {}; }
  const load = () => { sv = Object.assign({ open: 1, snd: 1, kind: 0, who: '1', mode: 'adv', bot: 1 }, sv); sv.open = clamp(sv.open | 0, 1, N); sv.st = Array.from({ length: N }, (_, i) => (sv.st || [])[i] & 7); sv.tm = Array.from({ length: N }, (_, i) => +(sv.tm || [])[i] || 0); };
  load(); const store = () => { try { localStorage.setItem(KEY, JSON.stringify(sv)); } catch (e) { /* yaddaş bağlıdır */ } };
  let myName = ''; try { myName = localStorage.getItem('toplan-name') || ''; } catch (e) { /* ad yoxdur */ } $('nm').value = myName;
  const name = () => $('nm').value.trim().slice(0, 14) || 'Oyunçu';
  $('nm').onchange = () => { try { localStorage.setItem('toplan-name', name()); } catch (e) { /* yaddaş bağlıdır */ } };

  /* ---------- vəziyyət ---------- */
  let sim = null, cfg = null, cur = null, prev = null, acc = 0, live = false, paused = false, over = false, lvSel = sv.open - 1, meta = [], cam = null, tr = [], fxSeen = 0, names = null, kinds = [0, 1], T = 0, last = performance.now(), overT = 0;
  /* net: null | {host, peer, conn, code, guest, me, mid, …} */
  let net = null;
  const describe = S => S.D.map(d => ({ k: d.k, r: d.r, len: d.len, w: d.m && d.m.w, dx: d.m && d.m.dx, dy: d.m && d.m.dy, t: d.m && d.m.t, ph: d.m && d.m.ph, boat: d.m && d.m.boat }));
  function begin(c, opt) {
    cfg = c; sim = new Sim(c); meta = describe(sim); cur = prev = sim.view(); fxSeen = 0; acc = 0; tr = []; cam = null; over = false; paused = false; live = !(opt && opt.demo); overT = 0; ART.clear(); snaps = []; off = null;
    kinds = c.np === 1 ? [c.solo | 0] : [0, 1]; names = net && live ? net.names : null; release();
    if (!live) return;
    for (const id of ['menu', 'room', 'card']) $(id).hidden = true; $('hud').hidden = false; pads(); hudText = ''; const adv = c.mode === 'adv'; $('hV').hidden = adv; $('hL').hidden = !adv;
    if (!adv) { $('n0').textContent = net ? net.names[0] : c.bots && c.bots[0] != null ? 'Bot' : NAME[0]; $('n1').textContent = net ? net.names[1] : c.bots && c.bots[1] != null ? 'Bot' : NAME[1]; }
    if (adv) hint(`${LEVELS[c.lv].name}. ${LEVELS[c.lv].hint}`, 6500); else hint(MODE[c.mode], 4000);
    if (document.activeElement) document.activeElement.blur(); window.focus();
  }
  function demo() { begin({ mode: ['hoop', 'feast', 'isle'][Math.random() * 3 | 0], np: 2, bots: [1, 1], seed: Math.random() * 1e9 | 0 }, { demo: 1 }); $('hud').hidden = $('pads').hidden = true; $('hint').classList.remove('on'); }
  const seed = () => Math.random() * 1e9 | 0;
  function startLocal() {
    audio(); const two = sv.who === '2', m = sv.mode;
    if (m === 'adv') begin({ mode: m, lv: lvSel, np: two ? 2 : 1, solo: sv.kind, seed: seed() });
    else begin({ mode: m, np: 2, bots: two ? [null, null] : sv.kind ? [sv.bot, null] : [null, sv.bot], seed: seed() });
  }
  function finish() {
    over = true; overT = 0; release(); const v = cur, c = cfg, first = v.win; let me = net ? net.me : c.bots && c.bots[0] != null ? 1 : 0;
    if (c.mode === 'adv') {
      const L = LEVELS[c.lv], was = sv.st[c.lv], st = 1 | (v.got ? 2 : 0) | (v.c <= L.par ? 4 : 0); sv.st[c.lv] |= st; const best = !sv.tm[c.lv] || v.c < sv.tm[c.lv]; if (best) sv.tm[c.lv] = Math.round(v.c * 100) / 100;
      sv.open = Math.max(sv.open, Math.min(N, c.lv + 2)); store(); if (!was && window.TNT) TNT.report('toplan', { result: 'win', mode: 'bot', level: L.w });
      $('cT').textContent = c.lv === N - 1 ? 'Hamısı evdədir!' : 'Səviyyə keçildi!'; $('cS').innerHTML = [1, 2, 4].map(b => star(st & b, 46)).join('');
      $('cP').textContent = `Vaxt ${fmt(v.c)}${best ? ', yeni rekord' : `, rekord ${fmt(sv.tm[c.lv])}`}. ${v.got ? 'Kolbasa tapıldı.' : 'Kolbasa qaldı.'}${v.c <= L.par ? '' : ` Üçüncü ulduz üçün ${fmt(L.par)} vaxtına çatın.`}`;
      snd('win'); setTimeout(() => voice(kinds[0]), 350);
    } else {
      const bot = c.bots && c.bots.some(b => b != null), who = net ? net.names[first] : NAME[first], won = first === me;
      $('cT').textContent = net || bot ? (won ? 'Siz qazandınız!' : 'Uduzdunuz') : who + ' qazandı!'; $('cS').textContent = `${v.sc[0]} : ${v.sc[1]}`; $('cP').textContent = net ? `${net.names[0]} və ${net.names[1]}` : '';
      if (window.TNT) { if (net) { if (!net.rep) { net.rep = 1; TNT.report('toplan', { result: won ? 'win' : 'loss', mode: 'online', level: 1 }); } } else if (bot) TNT.report('toplan', { result: won ? 'win' : 'loss', mode: 'bot', level: sv.bot }); }
      snd(won || (!net && !bot) ? 'win' : 'lose'); setTimeout(() => voice(first), 350); ART.event({ k: 'win', x: cam ? cam.x : 0, y: cam ? cam.y - 3 : 0 }, sim.L.w);
    }
  }
  function endCard() {
    const adv = cfg.mode === 'adv', guest = net && !net.host; $('cB').hidden = $('cC').hidden = false; $('cA').disabled = !!guest;
    $('cA').textContent = guest ? 'Otaq sahibi gözlənilir…' : adv && cfg.lv < N - 1 ? 'Növbəti səviyyə' : adv ? 'Səviyyələrə bax' : 'Təkrar oyna'; $('cB').textContent = 'Yenidən keç'; $('cB').hidden = !adv || !!guest; $('cC').textContent = net ? (net.host ? 'Otağa qayıt' : 'Otaqdan çıx') : 'Menyu';
    acts = [() => { if (adv && cfg.lv < N - 1) { lvSel = cfg.lv + 1; sv.mode = 'adv'; net ? startOnline() : again(); } else if (adv) net ? toRoom() : menu(); else net ? startOnline() : again(); }, () => { lvSel = cfg.lv; net ? startOnline() : again(); }, () => net ? (net.host ? toRoom() : quit()) : menu()];
    card();
  }
  const again = () => { begin(Object.assign({}, cfg, { lv: cfg.mode === 'adv' ? lvSel : undefined, seed: seed() })); };
  let acts = [];
  function card() { $('card').hidden = false; $('pads').hidden = true; const b = $('cA').disabled ? $('cC') : $('cA'); b.focus({ preventScroll: true }); }
  $('cA').onclick = () => acts[0](); $('cB').onclick = () => acts[1](); $('cC').onclick = () => acts[2]();
  function pause() {
    if (!live || over || !$('card').hidden) return; paused = true; release(); const guest = net && !net.host, adv = cfg.mode === 'adv';
    $('cT').textContent = net ? 'Oyun davam edir' : 'Fasilə'; $('cS').textContent = ''; $('cP').textContent = net ? 'Onlayn oyunda saat dayanmır.' : adv ? LEVELS[cfg.lv].hint : MODE[cfg.mode]; $('cA').disabled = false; $('cA').textContent = 'Davam et'; $('cB').hidden = !!guest || !!(net && !adv); $('cB').textContent = 'Yenidən başla'; $('cC').textContent = net ? 'Oyundan çıx' : 'Menyu';
    acts = [resume, () => { lvSel = adv ? cfg.lv : lvSel; net ? startOnline() : again(); }, () => net ? quit() : menu()]; card();
  }
  function resume() { paused = false; $('card').hidden = true; pads(); last = performance.now(); if (document.activeElement) document.activeElement.blur(); }
  $('bMenu').onclick = e => { e.currentTarget.blur(); pause(); };
  function menu(msg) { $('card').hidden = $('room').hidden = true; $('pickA').appendChild($('pick')); $('menu').hidden = false; $('onl').textContent = msg || ''; if (cfg && cfg.mode === 'adv' && live) lvSel = Math.min(sv.open - 1, over ? cfg.lv + 1 : cfg.lv); demo(); show(); }

  /* ---------- menyu ---------- */
  const fmt = s => { s = Math.max(0, s); const m = Math.floor(s / 60), r = (Math.floor(s * 10) / 10 - m * 60); return m ? `${m}:${String(Math.floor(r)).padStart(2, '0')}` : r.toFixed(1) + ' san'; };
  const star = (on, s) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.8l3.1 6.5 7.1 1-5.2 5 1.3 7.1L12 18l-6.3 3.4L7 14.3l-5.2-5 7.1-1z" fill="${on ? '#ffc93c' : '#e6d9c4'}" stroke="${on ? '#33202a' : '#bfae97'}" stroke-width="1.8" stroke-linejoin="round"/></svg>`;
  function press(box, v) { for (const b of box.querySelectorAll('[data-v]')) b.setAttribute('aria-pressed', b.dataset.v === String(v)); }
  function show() {
    const on = sv.who === 'on', inRoom = !!net; press($('who'), sv.who); press(document.querySelector('#solo'), sv.kind); press($('mode'), sv.mode); press($('bot'), sv.bot);
    $('solo').hidden = sv.who !== '1'; $('online').hidden = !on; $('pickA').hidden = on; $('bGo').hidden = on; $('modeP').textContent = MODE[sv.mode]; $('botR').hidden = inRoom || sv.who !== '1' || sv.mode === 'adv'; $('lvls').hidden = sv.mode !== 'adv';
    lvSel = clamp(lvSel, 0, sv.open - 1); $('lvls').innerHTML = WORLDS.map((w, i) => `<div class="wr"><small>${w}</small><div>${LEVELS.map((L, j) => L.w !== i ? '' : `<button data-v="${j}" aria-pressed="${j === lvSel}"${j < sv.open ? '' : ' disabled'} aria-label="${j + 1}. ${L.name}, ${[1, 2, 4].filter(b => sv.st[j] & b).length} ulduz"><span>${j + 1}. ${L.name}</span><span style="display:flex;gap:2px">${[1, 2, 4].map(b => star(sv.st[j] & b, 15)).join('')}</span></button>`).join('')}</div></div>`).join('');
    $('bSnd').textContent = sv.snd ? 'Səs: açıq' : 'Səs: bağlı'; $('bSnd').setAttribute('aria-pressed', !!sv.snd);
    $('keys').innerHTML = sv.who === '2' ? '<div><b>Toplan:</b> <kbd>A</kbd><kbd>D</kbd> fırlan, <kbd>W</kbd> tullan, <kbd>S</kbd> tut</div><div><b>Məstan:</b> <kbd>←</kbd><kbd>→</kbd> fırlan, <kbd>↑</kbd> tullan, <kbd>↓</kbd> tut</div><div>Geympadlar: çubuq fırladır, <kbd>A</kbd> tullanır, <kbd>X</kbd> tutur.</div>'
      : '<div><kbd>←</kbd><kbd>→</kbd> və ya <kbd>A</kbd><kbd>D</kbd> fırlan</div><div><kbd>↑</kbd>, <kbd>W</kbd> və ya <kbd>Boşluq</kbd> tullan</div><div><kbd>↓</kbd>, <kbd>S</kbd> və ya <kbd>Shift</kbd> tut, saxladıqca buraxmır</div><div>Telefonda düymələr ekrandadır. Geympad da işləyir.</div>';
    if (!$('menu').hidden) document.querySelectorAll('#solo canvas').forEach((x, i) => ART.portrait(x, i));
  }
  const pick = (box, f) => box.addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (b && !b.disabled) { audio(); f(b.dataset.v); store(); show(); lobby(); const q = box.querySelector(`[data-v="${b.dataset.v}"]`); if (q) q.focus({ preventScroll: true }); } });
  pick($('who'), v => { sv.who = v; }); pick($('solo'), v => { sv.kind = +v; voice(+v); }); pick($('mode'), v => { sv.mode = v; }); pick($('bot'), v => { sv.bot = +v; }); pick($('lvls'), v => { lvSel = +v; });
  $('bGo').onclick = startLocal; $('bSnd').onclick = () => { sv.snd = sv.snd ? 0 : 1; store(); show(); audio(); snd('eat'); };
  let hT = 0, tT = 0, bT = 0;
  function hint(t, ms) { $('hint').textContent = t; $('hint').classList.add('on'); clearTimeout(hT); hT = setTimeout(() => $('hint').classList.remove('on'), ms); }
  function toast(t) { $('toast').textContent = t; $('toast').classList.add('on'); clearTimeout(tT); tT = setTimeout(() => $('toast').classList.remove('on'), 2800); }
  function big(t, ms) { const b = $('big'); b.classList.remove('on'); void b.offsetWidth; b.textContent = t; b.classList.add('on'); clearTimeout(bT); bT = setTimeout(() => b.classList.remove('on'), ms); }

  /* ---------- idarəetmə ---------- */
  const down = new Set(), K = [{ l: ['KeyA'], r: ['KeyD'], j: ['KeyW'], g: ['KeyS'] }, { l: ['ArrowLeft'], r: ['ArrowRight'], j: ['ArrowUp'], g: ['ArrowDown'] }], K1 = { l: ['KeyA', 'ArrowLeft'], r: ['KeyD', 'ArrowRight'], j: ['KeyW', 'ArrowUp', 'Space'], g: ['KeyS', 'ArrowDown', 'ShiftLeft', 'ShiftRight'] };
  const tch = [{}, {}]; let isTouch = matchMedia('(pointer:coarse)').matches;
  function release() { down.clear(); for (const t of tch) t.l = t.r = t.j = t.g = 0; document.querySelectorAll('#pads .dn').forEach(b => b.classList.remove('dn')); }
  addEventListener('keydown', e => {
    if (e.code === 'Escape' && live && !over) { e.preventDefault(); if (e.repeat) return; if ($('card').hidden) pause(); else resume(); return; }
    if (!live || !$('card').hidden || e.ctrlKey || e.metaKey || e.altKey) return; if (/^(Arrow|Space)/.test(e.code)) e.preventDefault(); down.add(e.code); audio();
  });
  addEventListener('keyup', e => { down.delete(e.code); }); addEventListener('blur', release);
  addEventListener('touchstart', () => { if (!isTouch) { isTouch = true; pads(); } }, { passive: true });
  addEventListener('contextmenu', e => { if (isTouch) e.preventDefault(); });
  document.addEventListener('visibilitychange', () => { release(); if (document.hidden && live && !net) pause(); });
  const ARR = d => `<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
  function pads() {
    const duo = cfg && cfg.np === 2 && !net && !cfg.bots, box = $('pads'), solo = net ? net.me : cfg && cfg.np === 1 ? cfg.solo : cfg && cfg.bots && cfg.bots[0] != null ? 1 : 0; duo2 = duo || (cfg && cfg.np === 2 && !net && cfg.bots && cfg.bots.every(b => b == null));
    const b = (p, k, c) => `<button class="c${c}" data-p="${p}" data-k="${k}" aria-label="${{ l: 'Sola fırlan', r: 'Sağa fırlan', j: 'Tullan', g: 'Tut' }[k]}">${k === 'l' ? ARR('M4 12a8 8 0 1 0 3-6.2M4 4v5h5') : k === 'r' ? ARR('M20 12a8 8 0 1 1-3-6.2M20 4v5h-5') : k === 'j' ? 'Tullan' : 'Tut'}</button>`;
    box.className = duo2 ? 'duo' : ''; box.innerHTML = duo2 ? [0, 1].map(p => `<div>${['l', 'r', 'g', 'j'].map(k => b(p, k, p)).join('')}</div>`).join('') : `<div>${b(0, 'l', solo)}${b(0, 'r', solo)}</div><div>${b(0, 'g', solo)}${b(0, 'j', solo)}</div>`; box.hidden = !(isTouch && live && !over && $('card').hidden);
  }
  let duo2 = false;
  const padSet = (e, v) => { const b = e.target.closest && e.target.closest('#pads button'); if (!b) return; e.preventDefault(); tch[b.dataset.p][b.dataset.k] = v; b.classList.toggle('dn', !!v); if (v) { audio(); try { b.setPointerCapture(e.pointerId); } catch (x) { /* köhnə brauzer */ } } };
  $('pads').addEventListener('pointerdown', e => padSet(e, 1)); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) $('pads').addEventListener(n, e => padSet(e, 0));
  let padStart = false;
  function gp() {
    const L = navigator.getGamepads ? Array.from(navigator.getGamepads()).filter(Boolean) : []; let st = false;
    const R = L.map(g => { const B = i => g.buttons[i] && g.buttons[i].pressed ? 1 : 0, x = Math.abs(g.axes[0]) > .25 ? g.axes[0] : 0; st = st || !!B(9); return { l: B(14) || x < 0 ? Math.max(B(14), -x) : 0, r: B(15) || x > 0 ? Math.max(B(15), x) : 0, j: B(0) || B(7), g: B(2) || B(1) || B(5) || B(6) }; });
    if (st && !padStart && live && !over) { if ($('card').hidden) pause(); else resume(); } padStart = st; return R;
  }
  function read(G, k, p) { const h = a => a.some(c => down.has(c)) ? 1 : 0, src = [{ l: h(k.l), r: h(k.r), j: h(k.j), g: h(k.g) }, tch[p], ...G], m = q => Math.max(...src.map(s => +s[q] || 0)); return { d: clamp(m('r') - m('l'), -1, 1), j: m('j') ? 1 : 0, g: m('g') ? 1 : 0 }; }
  const NO = { d: 0, j: 0, g: 0 };
  function inputs() {
    const G = gp(); if (!live || over || !$('card').hidden) return [NO, NO];
    /* İki nəfər: tək geympad varsa, o, ikinci oyunçunundur */
    if (duo2) return G.length === 1 ? [read([], K[0], 0), read(G, K[1], 1)] : [read(G.slice(0, 1), K[0], 0), read(G.slice(1, 2), K[1], 1)];
    const me = read(G, K1, 0); if (net) return net.host ? [me, net.in || NO] : [me, NO];
    return cfg.np === 1 || !cfg.bots || cfg.bots[0] == null ? [me, NO] : [NO, me];
  }

  /* ---------- səs ---------- */
  let ac = null, nb = null;
  function audio() { if (!sv.snd) return; try { if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); nb = ac.createBuffer(1, ac.sampleRate * .5, ac.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } if (ac.state === 'suspended') ac.resume(); } catch (e) { ac = null; } }
  function tone(f0, f1, d, v, type, at, lp) { const t = ac.currentTime + (at || 0), o = ac.createOscillator(), g = ac.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + d); let n = o; if (lp) { const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = lp; f.Q.value = 1.2; o.connect(f); n = f; } n.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + d + .03); }
  function noise(d, v, f, at) { const t = ac.currentTime + (at || 0), s = ac.createBufferSource(), g = ac.createGain(), q = ac.createBiquadFilter(); s.buffer = nb; q.type = 'bandpass'; q.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(q); q.connect(g); g.connect(ac.destination); s.start(t); s.stop(t + d); }
  const canSnd = () => sv.snd && ac && ac.state === 'running';
  function voice(k) { if (!canSnd()) return; if (k) { tone(520, 880, .16, .11, 'sawtooth', 0, 1300); tone(880, 420, .34, .12, 'sawtooth', .13, 1100); } else for (const a of [0, .2]) { tone(420, 130, .13, .3, 'sawtooth', a, 600); noise(.08, .16, 900, a); } }
  function snd(k, a) {
    if (!canSnd()) return;
    if (k === 'jump') tone(a ? 330 : 240, a ? 620 : 470, .11, .07, 'triangle'); else if (k === 'grab') tone(700, 900, .05, .05, 'square'); else if (k === 'eat') { tone(660, 670, .09, .11, 'triangle'); tone(990, 1000, .16, .11, 'triangle', .08); } else if (k === 'cp') { tone(520, 530, .1, .1, 'triangle'); tone(780, 790, .18, .1, 'triangle', .1); noise(.35, .05, 2600, .1); }
    else if (k === 'die') { tone(400, 70, .35, .14, 'square'); noise(.18, .14, 500); } else if (k === 'splash') { noise(.45, .3, 900); noise(.3, .16, 2400, .08); } else if (k === 'pop') tone(300, 700, .12, .09); else if (k === 'kick') { noise(.09, .3, 340); tone(180, 60, .12, .22); } else if (k === 'bnc') tone(190, 90, .09, .06 + a * .12); else if (k === 'tramp') tone(170, 560, .24, .14, 'triangle');
    else if (k === 'goal' || k === 'win') [523, 659, 784, 1047].forEach((f, i) => tone(f, f, .18, .1, 'triangle', i * .09)); else if (k === 'lose') [392, 330, 262].forEach((f, i) => tone(f, f * .97, .24, .1, 'triangle', i * .16)); else if (k === 'go') tone(880, 880, .22, .1, 'triangle');
  }
  function events(v) {
    for (const f of v.fx) {
      if (f.i <= fxSeen) continue; fxSeen = f.i; ART.event(f, sim.L.w); if (f.k === 'tramp') tr[f.a] = T; if (!live) continue;
      if (f.k === 'home') voice(kinds[f.a] || 0); else snd(f.k === 'pull' ? 'die' : f.k, f.a);
      if (f.k === 'goal') big('Xal!', 1000); if (f.k === 'go') { $('hint').classList.remove('on'); big('Başla!', 600); } if (f.k === 'pull') toast(`${NAME[f.a]} yoldaşının yanına gətirildi`);
      if (f.k === 'home' && cfg.np > 1 && v.ph !== 'over') toast(`${NAME[f.a]} evdədir, ${NAME[1 - f.a]} gözlənilir`);
    }
  }

  /* ---------- kadr ---------- */
  let hudText = '';
  function hud(v) {
    if (cfg.mode === 'adv') { const t = `${cfg.lv + 1}. ${LEVELS[cfg.lv].name}|${fmt(v.c)}|${v.got}`; if (t === hudText) return; hudText = t; $('hL').innerHTML = `<span>${cfg.lv + 1}. ${LEVELS[cfg.lv].name}</span><span>${fmt(v.c)}</span><span class="${v.got ? 'on' : 'off'}">Kolbasa ${v.got ? 1 : 0}/1</span>`; return; }
    const left = cfg.mode === 'feast' ? Math.ceil(ARENAS.feast.time - v.c) : null, t = v.sc.join() + left; if (t === hudText) return; hudText = t; $('s0').textContent = v.sc[0]; $('s1').textContent = v.sc[1]; $('hT').textContent = left == null ? '' : left > 0 ? left : 'Son!';
  }
  function mix(a, b, k) {
    const L = (x, y) => x + (y - x) * k, far = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) > 2.5;
    return Object.assign({}, b, { t: L(a.t, b.t), P: b.P.map((q, i) => { const p = a.P[i]; if (!p || p[6] !== q[6] || far(p, q)) return q; const r = q.slice(); r[0] = L(p[0], q[0]); r[1] = L(p[1], q[1]); r[2] = p[2] + wrap(q[2] - p[2]) * k; r[3] = L(p[3], q[3]); r[4] = L(p[4], q[4]); if (p[8] != null && q[8] != null) { r[8] = L(p[8], q[8]); r[9] = L(p[9], q[9]); } return r; }), D: b.D.map((q, i) => { const p = a.D[i]; return !p || far(p, q) ? q : [L(p[0], q[0]), L(p[1], q[1]), p[2] + wrap(q[2] - p[2]) * k]; }) });
  }
  let vw = 0, vh = 0, dpr = 1;
  function size() { dpr = Math.min(2, window.devicePixelRatio || 1); vw = cv.clientWidth; vh = cv.clientHeight; const w = Math.round(vw * dpr), h = Math.round(vh * dpr); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } }
  function camera(v, dt) {
    const L = sim.L; let x, y, k; const bot = isTouch && live ? ($('pads').offsetHeight || 80) : 0;
    if (L.view) { const [a, b, w, h] = L.view, top = live ? 64 : 0; k = Math.min(vw / w, (vh - top - bot * .8) / h); x = a; y = b + (bot * .8 - top) / 2 / k; if (!live) { k = Math.max(vw / w, vh / h) * .92; } }
    else {
      let F = v.P.filter(p => p[6] !== 2); if (!F.length) F = v.P; if (net && live) { const m = v.P[net.me]; F = m[6] === 2 ? F : [m]; }
      const X = F.map(p => p[0]), Y = F.map(p => p[1]), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y), base = Math.min(vh / 10.5, vw / 12);
      k = Math.max(Math.min(base, vw / (x1 - x0 + 7), (vh - bot) / (y1 - y0 + 6)), Math.min(vw, vh * 1.7) / 36); x = (x0 + x1) / 2 + (F.length < 2 ? clamp((F[0][5] || 1) * 1.6, -2, 2) : 0); y = (y0 + y1) / 2 - 1.9 + bot * .5 / k;
      const hw = vw / 2 / k; if (L.lim[1] - L.lim[0] > hw * 2) x = clamp(x, L.lim[0] + hw, L.lim[1] - hw); else x = (L.lim[0] + L.lim[1]) / 2; y = Math.min(y, L.dead - 1 - vh / 2 / k + 2.2 + bot / k);
    }
    if (!cam || Math.hypot(cam.x - x, cam.y - y) > 40) cam = { x, y, k }; else { const a = 1 - Math.exp(-dt * 5), b = 1 - Math.exp(-dt * 2.6); cam.x += (x - cam.x) * a; cam.y += (y - cam.y) * a; cam.k += (k - cam.k) * b; }
    return cam;
  }
  function tick(dt) {
    const I = inputs(); if (net && !net.host && live) return guestTick(I[0]);
    if (paused && !net) return cur;
    acc = Math.min(acc + dt, .1); while (acc >= 1 / 60) { acc -= 1 / 60; sim.P.forEach((p, i) => { if (!cfg.bots || cfg.bots[i] == null) p.in = I[i]; }); sim.step(); prev = cur; cur = sim.view(); events(cur); if (net && net.host && live) snap(); }
    if (!live && cur.ph === 'over' && cur.pt > 2) demo();
    return mix(prev, cur, acc * 60);
  }
  const loop = now => { requestAnimationFrame(loop); frame(now); };
  function frame(now) {
    const dt = clamp((now - last) / 1000, 0, .1); last = now; T += dt; size(); if (!vw || !vh) return;
    const v = tick(dt); ART.frame({ ctx: cv.getContext('2d'), W: vw, H: vh, dpr, L: sim.L, v, cam: camera(v, dt), D: meta, kinds, names, t: T, dt, arena: cfg.mode, tr, still: matchMedia('(prefers-reduced-motion:reduce)').matches });
    if (!live) return; hud(cur); if (cur.ph === 'over') { if (!over) { paused = false; $('card').hidden = true; $('pads').hidden = true; finish(); } overT += dt; if (overT > 1.3 && $('card').hidden) endCard(); }
  }

  /* ---------- onlayn otaq ---------- */
  let snaps = [], off = null, peerP = null;
  function loadPeer() { if (window.Peer) return Promise.resolve(true); return peerP = peerP || new Promise(res => { const s = document.createElement('script'); s.src = 'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js'; s.onload = () => res(!!window.Peer); s.onerror = () => { peerP = null; res(false); }; document.head.appendChild(s); }); }
  const newCode = () => { const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; return Array.from(crypto.getRandomValues(new Uint8Array(5)), x => A[x % 32]).join(''); };
  const tx = m => { const c = net && net.conn; if (c && c.open) try { m.q = ++net.q; c.send(m); } catch (e) { /* kanal bağlanır */ } };
  function close() { const n = net; if (!n) return; tx({ t: 'bye' }); net = null; clearInterval(n.iv); if (n.peer) setTimeout(() => { try { n.peer.destroy(); } catch (e) { /* bağlanıb */ } }, 300); }
  const versus = () => live && !over && net && cfg.mode !== 'adv';
  function quit(msg) { if (versus() && !net.rep && !msg && cur.ph !== 'over') { net.rep = 1; if (window.TNT) TNT.report('toplan', { result: 'loss', mode: 'online', level: 1 }); } close(); sv.who = 'on'; menu(msg); }
  function partnerLeft(txt) {
    if (versus() && !net.rep) { net.rep = 1; if (window.TNT) TNT.report('toplan', { result: 'win', mode: 'online', level: 1 }); txt += ' Texniki qələbə sizə yazıldı.'; }
    if (net.host) { net.conn = null; net.guest = null; net.in = null; toRoom(); toast(txt); } else quit(txt);
  }
  function wireBeat() { net.iv = setInterval(() => { if (!net) return; if (net.host) state(); else tx({ t: 'ping' }); if (net.conn && net.at && Date.now() - net.at > 12000) partnerLeft('Yoldaşınızla əlaqə kəsildi.'); }, 1000); }
  /* sahib */
  async function host() {
    audio(); $('onl').textContent = 'Bağlantı qurulur…'; $('bNew').disabled = $('bJoin').disabled = true; const ok = await loadPeer(); $('bNew').disabled = $('bJoin').disabled = false; if (!ok) { $('onl').textContent = 'Onlayn kitabxana yüklənmədi. İnterneti yoxlayın.'; return; }
    if (net) return; const code = newCode(), peer = new Peer(PFX + code.toLowerCase()), me = net = { host: true, me: 0, peer, code, q: 0, conn: null, guest: null, mid: 0, names: [name(), ''], ready: false };
    peer.on('open', () => { if (net !== me || me.ready) return; me.ready = true; $('onl').textContent = ''; wireBeat(); toRoom(); if (window.TNT) TNT.room('?otaq=' + code); });
    peer.on('error', e => { if (net !== me || me.ready) return; const t = e && e.type; net = null; try { peer.destroy(); } catch (x) { /* bağlanıb */ } if (t === 'unavailable-id') host(); else $('onl').textContent = 'Bağlantı qurulmadı. Yenidən cəhd edin.'; });
    peer.on('disconnected', () => setTimeout(() => { try { if (net === me && !peer.destroyed) peer.reconnect(); } catch (e) { /* növbəti cəhd */ } }, 2000));
    peer.on('connection', c => c.on('data', m => {
      if (net !== me || !m || typeof m !== 'object') return;
      if (m.t === 'hello') { if (me.conn && me.conn !== c && me.conn.open && Date.now() - me.at < 5000) { try { c.send({ t: 'full' }); } catch (e) { /* bağlanır */ } return; } if (me.conn !== c) { const o = me.conn; me.conn = c; if (o) try { o.close(); } catch (e) { /* köhnə kanal */ } me.gq = 0; } me.at = Date.now(); me.guest = String(m.n || '').trim().slice(0, 14) || 'Qonaq'; if (me.guest === me.names[0]) me.guest = me.guest.slice(0, 12) + ' 2'; me.names = [me.names[0], me.guest]; if (live) names = me.names; state(); lobby(); return; }
      if (c !== me.conn) return; me.at = Date.now();
      if (m.t === 'in' && m.q > (me.gq || 0)) { me.gq = m.q; me.in = { d: clamp(+m.d || 0, -1, 1), j: m.j ? 1 : 0, g: m.g ? 1 : 0 }; } else if (m.t === 'bye') partnerLeft('Yoldaşınız otaqdan çıxdı.');
    }).on('close', () => { if (net === me && c === me.conn) partnerLeft('Yoldaşınızla əlaqə kəsildi.'); }));
  }
  function state() { if (!net || !net.conn) return; if (live) tx({ t: 'go', mid: net.mid, c: cfg, n: net.names }); else tx({ t: 'lob', n: net.names, m: sv.mode, lv: lvSel }); }
  function toRoom() { if (cfg && live && cfg.mode === 'adv') lvSel = Math.min(cfg.lv, sv.open - 1); demo(); $('menu').hidden = $('card').hidden = true; $('room').hidden = false; $('pickB').appendChild($('pick')); show(); lobby(); state(); }
  function lobby() {
    if (!net || live) return; const h = net.host; $('codeBig').textContent = net.code; $('link').value = location.origin + location.pathname + '?otaq=' + net.code; $('r0').textContent = net.names[0] + (h ? ' (siz)' : ''); $('r1').textContent = h ? net.guest || 'Boş yer' : net.names[1] + ' (siz)';
    $('pickB').hidden = !h; $('bStart').hidden = !h; $('bStart').disabled = !net.guest; $('roomP').textContent = h ? (net.guest ? 'Yoldaşınız hazırdır. Oyunu seçib başlayın.' : 'Dostunuz bu kodu daxil etsin və ya dəvət linkini açsın. Bu səhifə oyun bitənə qədər açıq qalmalıdır.') : `Oyunu otaq sahibi seçir: ${net.sel || ''}. Başlaması gözlənilir…`;
    document.querySelectorAll('.seat canvas').forEach((x, i) => ART.portrait(x, i)); if (h) state();
  }
  function startOnline() { if (!net || !net.host || !net.guest) { if (net) toRoom(); return; } audio(); net.mid = seed(); net.rep = 0; net.in = null; net.tick = 0; const m = live && over && sv.mode !== cfg.mode ? cfg.mode : live && !over ? cfg.mode : sv.mode; begin({ mode: m, lv: m === 'adv' ? lvSel : 0, np: 2, seed: seed() }); state(); }
  function snap() { if (++net.tick % 2 || !net.conn || (net.conn.dataChannel && net.conn.dataChannel.bufferedAmount > 30000)) return; tx({ t: 's', mid: net.mid, v: cur }); }
  /* qonaq */
  async function join(code) {
    code = String(code || '').trim().toUpperCase(); if (!/^[A-Z0-9]{5}$/.test(code)) { $('onl').textContent = 'Kod 5 simvoldan ibarət olmalıdır.'; return; } if (net) return;
    audio(); $('onl').textContent = 'Otağa qoşulur…'; $('bNew').disabled = $('bJoin').disabled = true; const ok = await loadPeer(); $('bNew').disabled = $('bJoin').disabled = false; if (!ok) { $('onl').textContent = 'Onlayn kitabxana yüklənmədi. İnterneti yoxlayın.'; return; }
    if (net) return; const peer = new Peer(), me = net = { host: false, me: 1, peer, code, q: 0, conn: null, mid: 0, names: ['', name()], ls: 0 }, fail = t => { if (net === me) { net = null; clearInterval(me.iv); try { peer.destroy(); } catch (e) { /* bağlanıb */ } sv.who = 'on'; menu(t); } };
    const to = setTimeout(() => { if (net === me && !me.conn) fail('Otağa qoşulmaq alınmadı. Yenidən cəhd edin.'); }, 15000);
    peer.on('error', e => { if (net === me && !me.conn) { clearTimeout(to); fail(e && e.type === 'peer-unavailable' ? 'Bu kodla otaq tapılmadı. Otaq sahibinin səhifəsi açıq olmalıdır.' : 'Bağlantı qurulmadı. Yenidən cəhd edin.'); } });
    peer.on('open', () => {
      if (net !== me || me.opened) return; me.opened = true; const c = peer.connect(PFX + code.toLowerCase(), { reliable: false, serialization: 'json' });
      c.on('open', () => { if (net !== me) return; clearTimeout(to); me.conn = c; me.at = Date.now(); const hi = () => { if (net === me && !me.in) { tx({ t: 'hello', n: name() }); setTimeout(hi, 700); } }; hi(); wireBeat(); });
      c.on('data', m => {
        if (net !== me || !m || typeof m !== 'object') return; me.at = Date.now();
        if (m.t === 'full') return fail('Otaq doludur.'); if (m.t === 'bye') return partnerLeft('Otaq sahibi otağı bağladı.');
        const q = +m.q || 0; if (m.t === 's') { if (!live || m.mid !== me.mid || q <= me.ls || !good(m.v)) return; me.ls = q; onSnap(m.v); return; }
        if (m.t !== 'go' && m.t !== 'lob' || q <= (me.cq || 0)) return; me.cq = q; me.in = true; if (Array.isArray(m.n)) me.names = [0, 1].map(i => String(m.n[i] || 'Oyunçu').slice(0, 14));
        if (m.t === 'go') { if (m.mid === me.mid && live) { names = me.names; return; } const g = m.c || {}; if (!MODE[g.mode]) return; me.mid = m.mid; me.rep = 0; begin({ mode: g.mode, lv: clamp(g.lv | 0, 0, N - 1), np: 2, seed: 1 }); }
        else { me.sel = MODE[m.m] ? { adv: 'Macəra', hoop: 'Basketbol', isle: 'Ada davası', feast: 'Kolbasa yarışı' }[m.m] + (m.m === 'adv' ? `, ${LEVELS[clamp(m.lv | 0, 0, N - 1)].name}` : '') : ''; if (live || $('room').hidden) { demo(); $('menu').hidden = $('card').hidden = true; $('room').hidden = false; } lobby(); }
      });
      c.on('close', () => { if (net === me) partnerLeft('Otaq sahibi ilə əlaqə kəsildi.'); });
    });
  }
  const good = v => v && ['P', 'D', 'S', 'fx', 'sc'].every(k => Array.isArray(v[k])) && v.P.length === 2 && v.D.length === meta.length && v.fx.length < 20 && v.S.length < 6 && isFinite(v.t) && isFinite(v.c) && v.P.every(p => Array.isArray(p) && isFinite(p[0]) && isFinite(p[1]) && isFinite(p[2]) && isFinite(p[3])) && v.fx.every(f => f && (f.a === 0 || f.a > 0) && f.a < 9);
  function onSnap(v) { if (snaps.length && v.t <= snaps[snaps.length - 1].t) return; const o = performance.now() / 1000 - v.t; off = off == null || Math.abs(o - off) > 1 ? o : o < off ? o : off + (o - off) * .02; snaps.push(v); if (snaps.length > 40) snaps.shift(); }
  let sent = '', sentT = 0;
  function guestTick(I) {
    const now = performance.now(), s = `${I.d.toFixed(2)},${I.j},${I.g}`; if (s !== sent || now - sentT > 50) { sent = s; sentT = now; tx({ t: 'in', d: I.d, j: I.j, g: I.g }); }
    if (!snaps.length) return cur; const t = now / 1000 - off - .075; let i = snaps.length - 1; while (i > 0 && snaps[i].t > t) i--;
    const a = snaps[i], b = snaps[i + 1] || a, v = b === a ? a : mix(a, b, clamp((t - a.t) / (b.t - a.t), 0, 1)); cur = a; events(a); return v;
  }
  $('bNew').onclick = () => { $('nm').onchange(); host(); }; $('bJoin').onclick = () => { $('nm').onchange(); join($('code').value); }; $('code').onkeydown = e => { if (e.key === 'Enter') join($('code').value); };
  $('bStart').onclick = startOnline; $('bLeave').onclick = () => quit();
  $('copyL').onclick = () => { const l = $('link'); (navigator.clipboard ? navigator.clipboard.writeText(l.value) : Promise.reject()).then(() => toast('Link kopyalandı'), () => { l.select(); toast('Kopyalamaq üçün Ctrl+C basın'); }); };
  addEventListener('pagehide', () => { tx({ t: 'bye' }); });
  /* Hesabdakı irəliləyiş başqa cihazdan gələndə menyunu yenilə */
  addEventListener('storage', e => { if (e.key !== KEY || !e.newValue) return; try { sv = JSON.parse(e.newValue); load(); if (!live) show(); } catch (x) { /* pozulmuş yazı */ } });

  demo(); show(); requestAnimationFrame(loop);
  const q = new URLSearchParams(location.search).get('otaq'); if (q) { sv.who = 'on'; $('code').value = q; show(); join(q); }
  if (/[?&]test\b/.test(location.search) && /^(localhost|127\.)/.test(location.hostname)) window.DBG = { get s() { return { live, over, paused, cfg, cur, net, lvSel }; }, get sim() { return sim; }, run(n) { for (let i = 0; i < n; i++) frame(last + 1000 / 60); }, unlock() { sv.open = N; store(); show(); } };
})();
