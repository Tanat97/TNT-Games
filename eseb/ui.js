// Drawing, input, sound, menus and saved progress.
{
  const { T, W, H, PW, PH, LEVELS } = LD, VW = W * T, VH = H * T;
  const $ = id => document.getElementById(id), cv = $('c'), g = cv.getContext('2d');
  // One palette per five levels: [air, ground, danger, accent, body, eyes]
  const PAL = [
    ['#ffb52e', '#7a2a12', '#fff4d6', '#d9301a'], ['#f2705b', '#4a1030', '#ffe9d9', '#ffd23f'], ['#57b8c9', '#123a52', '#ffffff', '#ff5a3c'],
    ['#b8a1d9', '#33204f', '#fff6e0', '#ff4f6d'], ['#f5d9a8', '#8a3b1e', '#2b1410', '#1f7a8c'], ['#d62839', '#1f0a12', '#ffe3e0', '#ffc21a', '#ffe3e0', '#1f0a12'],
    // Season 2; the last two are the player's body and eyes
    ['#e9e4d4', '#1d2b53', '#e4572e', '#e4572e'], ['#3f7d6e', '#12211f', '#ffd9c2', '#ff8552', '#fff3e6', '#12211f'], ['#f08a9b', '#5a1238', '#fffbe8', '#ffe14d'],
    ['#2f4b8f', '#0d1430', '#ffe9b8', '#ff6b5e', '#fff3d6', '#0d1430'], ['#c9c24a', '#3b3a10', '#fffef0', '#c2331f'], ['#241a24', '#d43a2c', '#fff0dc', '#ffc21a', '#fff0dc', '#241a24']
  ];
  const TAUNT = {
    spike: ['Tikan. Klassika.', 'Sivri idi, hə?', 'Gözləriniz bağlı oynayırsınız?', 'Tikan 1, siz 0.'],
    fall: ['Döşəməyə güvəndiniz?', 'Aşağıda heç nə yoxdur.', 'Uçmağı bacarmırsınız.', 'Sağ olun, çuxur ac idi.'],
    crush: ['Yastı oldunuz.', 'Tavan salam göndərdi.', 'Çox yavaş.'],
    saw: ['Mişar daha sürətlidir.', 'İndi sizdən iki dənədir.'],
    fake: ['Hər parıldayan qızıl deyil.', 'İnandınız?', 'Buna kim inanar?'],
    ghost: ['Özünüzə uduzdunuz.', 'Kölgəniz sizdən sürətlidir.', 'Keçmişiniz sizi tutdu.'],
    limit: ['Limit bitdi.', 'Saymağı bacarırsınız?'],
    still: ['Dayanmayın dedik.', 'Oxumağı bacarırsınız?']
  };

  // ---- Saved progress (works without storage too)
  const PER = 30; // levels in a season
  let save = { max: 0, max2: 0, sea: 0, done: [], deaths: 0, mute: false };
  try { const v = JSON.parse(localStorage.getItem('eseb30')); if (v && Array.isArray(v.done)) save = { ...save, ...v }; } catch (e) { }
  save.max = Math.max(0, Math.min(PER - 1, save.max | 0)); save.max2 = Math.max(0, Math.min(PER - 1, save.max2 | 0)); save.sea = save.sea ? 1 : 0;
  const top = sea => sea ? save.max2 : save.max;
  const store = () => { try { localStorage.setItem('eseb30', JSON.stringify(save)); } catch (e) { } };

  // Progress made on another device: the platform writes the merged copy to storage
  addEventListener('storage', e => {
    if (e.key !== 'eseb30' || !e.newValue) return;
    try {
      const v = JSON.parse(e.newValue);
      save.max = Math.max(save.max, Math.min(PER - 1, v.max | 0)); save.max2 = Math.max(save.max2, Math.min(PER - 1, v.max2 | 0)); save.deaths = Math.max(save.deaths, v.deaths | 0);
      save.done = [...new Set([...save.done, ...(v.done || [])])];
      if (mode === 'menu') menu();
    } catch (x) { }
  });

  // ---- Sound
  let ac = null;
  const wake = () => { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume().catch(() => { }); } catch (e) { } };
  function beep(f1, f2, d, type = 'square', v = 0.06) {
    if (!ac || save.mute || ac.state !== 'running') return;
    const o = ac.createOscillator(), a = ac.createGain(), t = ac.currentTime;
    o.type = type; o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(f2, t + d);
    a.gain.setValueAtTime(v, t); a.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(a).connect(ac.destination); o.start(t); o.stop(t + d);
  }
  const SND = {
    jump: () => beep(260, 520, 0.12), move: () => beep(110, 50, 0.18, 'sawtooth'), flip: () => beep(700, 180, 0.25, 'triangle', 0.1), key: () => beep(700, 1400, 0.18),
    spring: () => beep(180, 900, 0.25), bonk: () => beep(160, 80, 0.08), die: () => beep(420, 40, 0.4, 'sawtooth', 0.09), win: () => { beep(520, 780, 0.12); setTimeout(() => beep(780, 1170, 0.2), 110); }
  };

  // ---- Game state
  let mode = 'menu', n = 0, L = LEVELS[0], s = LD.init(L), wait = 0, tries = 0, note = '', noteT = 0, shake = 0, parts = [], frame = 0, last = 0, acc = 0, botI = 0;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  function load(i, fresh) {
    n = i; L = LEVELS[i]; s = LD.init(L); wait = 0; parts = []; botI = 0; shake = 0; jq = false;
    if (fresh) { tries = 0; note = ''; noteT = 0; }
    $('skip').hidden = tries < 25;
  }
  function show(m) {
    mode = m; $('menu').hidden = m !== 'menu'; $('end').hidden = m !== 'end'; $('bar').hidden = m !== 'play';
    $('pads').hidden = m !== 'play' || !touch; clearKeys();
    if (m === 'menu') menu();
    if (document.activeElement) document.activeElement.blur();
  }
  function start(i) { wake(); load(i, true); show('play'); }
  function menu() {
    const sea = save.sea, from = sea * PER, m = top(sea);
    $('menu').classList.toggle('two', !!sea);
    ['s1', 's2'].forEach((id, i) => $(id).setAttribute('aria-pressed', i === sea));
    $('grid').innerHTML = LEVELS.slice(from, from + PER).map((l, i) => `<button data-i="${from + i}" ${i > m ? 'disabled' : ''} class="${save.done.includes(from + i) ? 'done' : ''}" aria-label="Level ${i + 1}">${i + 1}</button>`).join('');
    $('play').textContent = m || save.done.includes(from) ? 'Davam et: level ' + (m + 1) : 'Oyna';
    $('lead').textContent = sea ? 'Yeni 30 level. Kölgəniz sizi qovur, ekran çevrilir, tullanışlar sayılır.' : '30 level. Hər birində bir qapı var. Sadəcə ona çatın.';
    $('stat').textContent = save.deaths ? 'İndiyə qədər ' + save.deaths + ' dəfə ölmüsünüz.' : 'Hələ ölməmisiniz. Hələ.';
  }
  function advance(won) {
    if (won && !save.done.includes(n)) {
      save.done.push(n);
      // The first clear of each level counts as one win; later levels are worth more. Skips and deaths are not reported.
      if (window.TNT) TNT.report('eseb', { result: 'win', mode: 'bot', level: Math.min(2, Math.floor(n / 10)) });
    }
    const sea = n / PER | 0, i = n % PER;
    if (i + 1 < PER) { if (sea) save.max2 = Math.max(save.max2, i + 1); else save.max = Math.max(save.max, i + 1); store(); load(n + 1, true); }
    else {
      store(); show('end');
      const left = PER - save.done.filter(d => (d / PER | 0) === sea).length;
      $('endT').textContent = sea ? 'Bu dəfə doğrudan bitdi.' : 'Bitdi. Doğrudan?';
      $('nextS').hidden = !!sea;
      $('score').textContent = `Cəmi ${save.deaths} dəfə öldünüz. ` + (left ? `Amma ${left} leveli keçmədən atlamısınız. Biz bilirik.` : 'Gedin, su için, dincəlin. Buna layiqsiniz.') + (sea ? '' : ' 2-ci sezon isə sizi gözləyir.');
    }
  }
  function tick() {
    frame++;
    if (noteT > 0) noteT--;
    if (shake > 0) shake--;
    parts.forEach(q => { q.x += q.vx; q.y += q.vy; q.vy += 0.4; q.l--; }); parts = parts.filter(q => q.l > 0);
    if (wait > 0) { if (--wait === 0) { if (s.win) advance(true); else load(n); } return; }
    const inp = LD.bot ? LD.bot[botI++] || {} : { l: K.l.size > 0, r: K.r.size > 0, j: K.j.size > 0 || jq };
    jq = false;
    const before = s.msg; LD.step(L, s, inp);
    if (s.msg !== before) { note = s.msg; noteT = 170; }
    s.ev.forEach(e => SND[e] && SND[e]());
    if (s.dead) {
      wait = 38; tries++; save.deaths++; store(); shake = calm.matches ? 0 : 12;
      const a = TAUNT[s.dead]; note = a[Math.random() * a.length | 0]; noteT = 110;
      for (let i = 0; i < 16; i++) parts.push({ x: s.p.x + 10, y: Math.min(VH - 8, s.p.y + 12), vx: Math.random() * 10 - 5, vy: -Math.random() * 9, l: 36, r: 3 + Math.random() * 6 });
    } else if (s.win) wait = 34;
  }

  // ---- Drawing
  function resize() {
    const k = Math.min(innerWidth / VW, innerHeight / VH), d = Math.min(3, devicePixelRatio || 1);
    cv.style.width = VW * k + 'px'; cv.style.height = VH * k + 'px';
    cv.width = Math.max(1, Math.round(VW * k * d)); cv.height = Math.max(1, Math.round(VH * k * d));
  }
  const rect = (x, y, w, h) => g.fillRect(x, y, w, h);
  function text(t, x, y, size, col, align = 'left', a = 1, edge) {
    g.globalAlpha = a; g.fillStyle = col; g.textAlign = align; g.font = `900 ${size}px "Segoe UI","Trebuchet MS",Roboto,sans-serif`; if (edge) { g.strokeStyle = edge; g.lineWidth = 8; g.lineJoin = 'round'; g.strokeText(t, x, y); } g.fillText(t, x, y); g.globalAlpha = 1;
  }
  function thing(o, q, P) {
    const { x, y } = q, w = o.pw, h = o.ph;
    if (o.k === 's') {
      const c = Math.max(1, Math.round(w / 15)), dw = w / c; g.fillStyle = P[2]; g.beginPath();
      for (let i = 0; i < c; i++) {
        const a = x + i * dw;
        if (o.dir === 'd') { g.moveTo(a, y); g.lineTo(a + dw, y); g.lineTo(a + dw / 2, y + h); }
        else { g.moveTo(a, y + h); g.lineTo(a + dw, y + h); g.lineTo(a + dw / 2, y); }
      }
      g.fill();
    } else if (o.k === 'w') {
      g.save(); g.translate(x + w / 2, y + h / 2); g.rotate(frame * 0.2); g.fillStyle = P[2]; g.beginPath();
      for (let i = 0; i < 24; i++) { const r = i % 2 ? w / 2 : w / 2 - 7, a = i * Math.PI / 12; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
      g.fill(); g.fillStyle = P[1]; g.beginPath(); g.arc(0, 0, w / 7, 0, 7); g.fill(); g.restore();
    } else if (o.k === 'u') {
      const right = o.id === 'r'; g.fillStyle = P[2]; g.beginPath();
      if (right) { g.moveTo(x, y); g.lineTo(x + w * .6, y); g.lineTo(x + w, y + h / 2); g.lineTo(x + w * .6, y + h); g.lineTo(x, y + h); }
      else { g.moveTo(x + w, y); g.lineTo(x + w * .4, y); g.lineTo(x, y + h / 2); g.lineTo(x + w * .4, y + h); g.lineTo(x + w, y + h); }
      g.fill(); g.fillStyle = P[3]; rect(right ? x : x + w - 6, y, 6, h);
    } else if (o.k === 't') {
      g.fillStyle = P[3]; rect(x, y, w, 5); g.fillStyle = P[1]; rect(x + 8, y + 5, 5, h - 5); rect(x + w - 13, y + 5, 5, h - 5);
    } else if (o.k === 'k') {
      const b = Math.sin(frame * .08) * 3; g.strokeStyle = P[2]; g.lineWidth = 5; g.beginPath(); g.arc(x + 7, y + 10 + b, 6, 0, 7); g.moveTo(x + 13, y + 10 + b); g.lineTo(x + 27, y + 10 + b); g.lineTo(x + 27, y + 18 + b); g.stroke();
    } else if (o.k === 'g') {
      g.globalAlpha = 0.6; g.fillStyle = P[3]; g.beginPath(); g.roundRect(x, y + 4, w, h - 4, 5); g.moveTo(x + 1, y + 8); g.lineTo(x, y); g.lineTo(x + 7, y + 4); g.moveTo(x + w - 1, y + 8); g.lineTo(x + w, y); g.lineTo(x + w - 7, y + 4); g.fill();
      g.globalAlpha = 1; g.fillStyle = P[2]; rect(x + 5, y + 10, 4, 4); rect(x + 12, y + 10, 4, 4);
    } else if (o.k === 'd' || o.k === 'f') {
      const lock = o.k === 'd' && s.keys < (L.need || 0);
      g.fillStyle = P[1]; rect(x - 4, y - 4, w + 8, h + 4); g.fillStyle = lock ? P[1] : P[2]; rect(x, y, w, h);
      if (lock) { g.fillStyle = P[2]; g.beginPath(); g.arc(x + w / 2, y + h / 2 - 4, 6, 0, 7); g.fill(); rect(x + w / 2 - 3, y + h / 2 - 2, 6, 14); }
      else { g.fillStyle = P[3]; g.beginPath(); g.arc(x + w - 9, y + h / 2, 4, 0, 7); g.fill(); }
    } else if (o.k === 'c') {
      g.fillStyle = P[3]; g.beginPath(); g.moveTo(x + 5, y); g.lineTo(x + w - 5, y); g.lineTo(x + w - 12, y + 25); g.lineTo(x + 12, y + 25); g.fill();
      rect(x + w / 2 - 3, y + 24, 6, 12); rect(x + 9, y + 36, w - 18, 9); g.strokeStyle = P[3]; g.lineWidth = 4; g.strokeRect(x + 1, y + 4, w - 2, 11);
      if (q.ch) { g.fillStyle = '#fff'; rect(x + 13, y + 7, 7, 8); rect(x + 25, y + 7, 7, 8); g.fillStyle = '#000'; const e = s.p.x > x ? 3 : 0; rect(x + 13 + e, y + 10, 4, 5); rect(x + 25 + e, y + 10, 4, 5); }
    }
  }
  function hero(P) {
    const p = s.p, run = Math.abs(p.vx) > 0.5 && p.on >= 0, air = p.on < 0, leg = run ? Math.sin(frame * .6) * 4 : 0;
    g.save(); g.translate(p.x + PW / 2, p.y + PH / 2); g.scale(p.face, p.g);
    if (s.win) { const k = wait / 34; g.scale(k, k); }
    const ink = P[4] || '#1c0d12', eye = P[5] || '#fff';
    g.fillStyle = ink; rect(-7, 7, 5, 6 + Math.min(0, leg)); rect(2, 7, 5, 6 + Math.min(0, -leg));
    g.beginPath(); g.roundRect(-10, -9, 20, 18, 5); g.fill();
    g.beginPath(); g.moveTo(-9, -5); g.lineTo(-10, -13); g.lineTo(-3, -9); g.moveTo(9, -5); g.lineTo(10, -13); g.lineTo(3, -9); g.fill();
    g.fillStyle = eye; const blink = frame % 170 < 6 ? 1 : air ? 7 : 5; rect(-2, -4, 4, blink); rect(4, -4, 4, blink);
    g.restore();
  }
  function draw() {
    const P = PAL[n / 5 | 0], k = cv.width / VW, snap = v => Math.round(v * k) / k; // whole device pixels, so floor seams never give a trap away
    g.setTransform(k, 0, 0, k, 0, 0); g.fillStyle = P[0]; rect(0, 0, VW, VH);
    if (shake) g.translate(snap((Math.random() - .5) * shake), snap((Math.random() - .5) * shake));
    text(n % PER + 1, VW / 2, 330, 230, P[1], 'center', 0.09);
    text(L.say, VW / 2, 175, 24, P[4] || P[1], 'center', 0.85);
    g.save();
    if (s.view === 'x') { g.translate(VW, 0); g.scale(-1, 1); } else if (s.view === 'y') { g.translate(0, VH); g.scale(1, -1); }
    L.o.forEach((o, i) => { if (o.k !== 'b' && s.o[i].on) thing(o, s.o[i], P); });
    if (!s.dead && !(s.hide && frame % 100 > 7)) hero(P); // when hidden, a glimpse every 1.7 s
    g.fillStyle = P[1];
    L.o.forEach((o, i) => { const q = s.o[i]; if (o.k === 'b' && q.on && q.seen) { const a = snap(q.x), b = snap(q.y); rect(a, b, snap(q.x + o.pw) - a, snap(q.y + o.ph) - b); } });
    if (s.dark) {
      const x = s.p.x + PW / 2, y = s.p.y + PH / 2, r = g.createRadialGradient(x, y, 38, x, y, 88);
      r.addColorStop(0, 'rgba(8,4,12,0)'); r.addColorStop(1, 'rgb(8,4,12)'); g.fillStyle = r; rect(-20, -20, VW + 40, VH + 40);
    }
    g.fillStyle = P[4] || '#1c0d12'; parts.forEach(q => rect(q.x - q.r / 2, q.y - q.r / 2, q.r, q.r));
    g.restore();
    text(`${n % PER + 1}. ${L.name}`, 20, 40, 22, '#fff');
    if (L.m && L.m.maxj) text(`Tullanış: ${L.m.maxj - s.jumps}`, 150, 68, 17, '#fff');
    text(`Ölüm: ${save.deaths}`, 20, 68, 17, '#fff');
    if (noteT > 0) text(note, VW / 2, 480, 28, '#fff', 'center', Math.min(1, noteT / 20), P[1]);
  }

  // ---- Input. Sets keep two sources for one direction (key + touch) from cancelling each other.
  const K = { l: new Set(), r: new Set(), j: new Set() }; let jq = false;
  function clearKeys() { K.l.clear(); K.r.clear(); K.j.clear(); jq = false; document.querySelectorAll('#pads .down').forEach(b => b.classList.remove('down')); }
  const MAP = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'j', KeyW: 'j', Space: 'j' };
  let touch = matchMedia('(pointer: coarse)').matches;
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    wake();
    if (mode !== 'play') return;
    const k = MAP[e.code];
    if (k) { e.preventDefault(); if (!e.repeat) { K[k].add(e.code); if (k === 'j') jq = true; } }
    else if (e.repeat) return;
    else if (e.code === 'KeyR') load(n);
    else if (e.code === 'Escape') show('menu');
    else if (e.code === 'KeyM') mute();
  });
  addEventListener('keyup', e => { const k = MAP[e.code]; if (k) K[k].delete(e.code); });
  addEventListener('blur', clearKeys);
  document.addEventListener('visibilitychange', clearKeys);
  addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('pointerdown', e => { wake(); if (e.pointerType === 'touch' && !touch) { touch = true; $('pads').hidden = mode !== 'play'; } }, true);
  [['pl', 'l'], ['pr', 'r'], ['pj', 'j']].forEach(([id, k]) => {
    const b = $(id), off = e => { K[k].delete(e.pointerId); if (!K[k].size) b.classList.remove('down'); };
    b.addEventListener('pointerdown', e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (x) { } K[k].add(e.pointerId); if (k === 'j') jq = true; b.classList.add('down'); });
    b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('lostpointercapture', off);
  });
  function mute() { save.mute = !save.mute; store(); label(); }
  function label() { $('mute').textContent = save.mute ? 'Səs: yox' : 'Səs: var'; $('mute').setAttribute('aria-pressed', save.mute); }
  $('play').onclick = () => start(save.sea * PER + top(save.sea));
  ['s1', 's2'].forEach((id, i) => { $(id).onclick = () => { save.sea = i; store(); menu(); }; });
  $('nextS').onclick = () => { save.sea = 1; store(); show('menu'); };
  $('grid').onclick = e => { const b = e.target.closest('button'); if (b && !b.disabled) start(+b.dataset.i); };
  $('again').onclick = e => { e.currentTarget.blur(); load(n); };
  $('mute').onclick = e => { e.currentTarget.blur(); mute(); };
  $('back').onclick = () => show('menu');
  $('home').onclick = () => show('menu');
  $('skip').onclick = e => { e.currentTarget.blur(); advance(false); };
  addEventListener('resize', resize);

  function loop(t) {
    requestAnimationFrame(loop);
    acc = Math.min(100, acc + t - last); last = t;
    while (acc >= 1000 / 60) { acc -= 1000 / 60; if (mode === 'play') tick(); }
    if (mode === 'play') draw();
  }
  LD.ui = { start, tick, draw, get: () => ({ mode, n, s, tries, save, wait }) }; // used by the tests
  resize(); label(); show('menu'); requestAnimationFrame(t => { last = t; loop(t); });
}
