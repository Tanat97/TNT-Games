/* BUTULKA — ekran: masa, butulka, oyunçular, panel, səs. */
(function () {
  'use strict';
  const $ = id => document.getElementById(id), N = window.Net, { near, mod, MAX } = window.Butulka, Scene = window.Scene;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const store = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* blocked */ } } };
  const COL = ['#1f8fc0', '#d9662b', '#3f9a4d', '#b04fc4', '#c99a12', '#d84373', '#2a9d92', '#7a63e0', '#a3672f', '#5f8f1f', '#e05a4a', '#4a6fd0'], EMO = ['😂', '👏', '😮', '🔥', '❤️', '🙈'];
  let S = null, at = 0, dockKey = '', view = 0, viewTo = 0, drag = 0, held = null, lastSeat = -1, told = 0, ended = -1, names = {}, cols = {}, prevPh = '';

  /* ---------- səs ---------- */
  let ac = null, snd = store.get('butulka-snd') !== '0';
  const wake = () => { if (!snd) return; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch (e) { /* no audio */ } };
  function tone(f, d, v, type, slide) { if (!snd || !ac || ac.state !== 'running') return; const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + d); }
  const clink = () => { tone(2100, .5, .10); tone(3170, .35, .05); }, tick = v => tone(300 + v * 260, .05, .05 + v * .05, 'triangle', 140), chord = L => L.forEach((f, i) => setTimeout(() => tone(f, .35, .09, 'triangle'), i * 90));
  addEventListener('pointerdown', wake); addEventListener('keydown', wake);
  const sndT = () => { $('bSnd').textContent = snd ? 'Səs: açıq' : 'Səs: bağlı'; $('bSnd').setAttribute('aria-pressed', snd); };
  $('bSnd').onclick = () => { snd = !snd; store.set('butulka-snd', snd ? '1' : '0'); sndT(); wake(); if (snd) clink(); }; sndT();

  let toastT = 0; function toast(t) { $('toast').textContent = t; $('toast').classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => $('toast').classList.remove('on'), 3200); }
  const nm = id => names[id] || 'Oyunçu', me = id => !!id && id === N.me, col = id => cols[id] || COL[0];

  /* ---------- profil: nikneym və şəkil platformadan gəlir ---------- */
  let prof = null, picSrc = null;
  const face = (id, name) => N.pics[id] ? `<img src="${esc(N.pics[id])}" alt="">` : esc(([...String(name || '?')][0] || '?').toLocaleUpperCase('az'));
  function profile() {
    try { const f = window.parent !== window && window.parent.TNTMe; prof = f ? f() : null; } catch (e) { prof = null; }
    $('nmL').hidden = !!prof; $('who').hidden = !prof; if (!prof) return; $('who').querySelector('b').textContent = '@' + prof.nick;
    const w = $('who').querySelector('.face'); if (picSrc === prof.avatar) return; const src = picSrc = prof.avatar; w.textContent = ([...prof.nick][0] || '?').toLocaleUpperCase('az'); if (!src) { N.face(''); return; }
    const im = new Image(); im.onload = () => {
      if (src !== picSrc) return; w.textContent = ''; w.append(im);
      try { const c = document.createElement('canvas'), z = c.width = c.height = 112, k = Math.max(z / im.naturalWidth, z / im.naturalHeight), iw = im.naturalWidth * k, ih = im.naturalHeight * k; c.getContext('2d').drawImage(im, (z - iw) / 2, (z - ih) / 2, iw, ih); let q = .85, v; do v = c.toDataURL('image/jpeg', q); while (v.length > 11000 && (q -= .15) > .1); N.face(v); } catch (e) { /* başqa saytdakı şəkil oxunmur: baş hərf qalır */ }
    }; im.src = src;
  }

  /* ---------- masa ---------- */
  const seatAng = k => k * 360 / S.order.length + view;
  function seats() {
    const n = S.order.length, box = $('seats'), size = n <= 4 ? 17 : n <= 7 ? 15 : n <= 9 ? 13.5 : 12.5, R = 39.5, mine = S.order.indexOf(N.me); viewTo = mine < 0 ? 0 : 180 - mine * 360 / n;
    const A = $('arena').clientWidth || 300; $('arena').classList.toggle('tiny', A < 270); box.style.setProperty('--s', Math.round(Math.min(A * size / 100, 92)) + 'px'); box.style.setProperty('--w', Math.round(Math.min(A * .3, 2 * A * R / 100 * Math.sin(Math.PI / Math.max(3, n)) + 6)) + 'px');
    const P = Object.fromEntries(S.P.map(p => [p[0], p]));
    [...box.children].forEach(e => { if (!S.order.includes(e.dataset.id)) e.remove(); });
    S.order.forEach((id, k) => {
      let e = box.querySelector(`[data-id="${CSS.escape(id)}"]`); const p = P[id] || [id, '', 0, 0, 1];
      if (!e) { e = document.createElement('div'); e.className = 'seat'; e.dataset.id = id; e.innerHTML = '<div class="cu"></div><b></b><i></i>'; box.append(e); }
      e.style.setProperty('--k', col(id)); const fc = face(id, p[1]); if (e.fc !== fc) { e.fc = fc; e.children[0].innerHTML = fc; } e.children[1].textContent = me(id) ? 'Siz' : p[1]; e.children[2].textContent = p[2]; e.children[2].hidden = S.ph === 'lobby';
      e.className = 'seat' + (me(id) ? ' me' : '') + (p[4] ? ' off' : '') + (S.ph === 'idle' && id === S.spinner ? ' turn' : '') + (id === S.asker ? ' ask' : '') + (id === S.ans ? ' ans' : '');
      const at = Scene.place(k * 360 / n + viewTo); e.style.left = at.x + '%'; e.style.top = at.y + '%';
    });
  }
  let sec3 = null;
  function wedges() {
    if (Scene.on) { const n = S.order.length, i = S.order.indexOf(S.asker), j = S.order.indexOf(S.ans); sec3 = i < 0 || j < 0 ? null : [seatAng(i), seatAng(j), Math.min(30, 180 / n)]; return; }
    const n = S.order.length, sec = (id, c) => { const k = S.order.indexOf(id); if (k < 0) return ''; const h = Math.min(30, 180 / n), p = d => { const a = (seatAng(k) + d) * Math.PI / 180; return (28.5 * Math.sin(a)).toFixed(2) + ' ' + (-28.5 * Math.cos(a)).toFixed(2); }; return `<path class="wd" d="M0 0L${p(-h)}A28.500 28.500 0 0 1 ${p(h)}z" fill="${c}"/>`; };
    $('wedges').innerHTML = S.asker && S.ans ? sec(S.asker, '#1487c4') + sec(S.ans, '#e8402c') : '';
  }
  function angle(now) {
    if (!S.spin) return S.ang; const p = Math.min(1, (S.spin.el + now - at) / S.spin.dur); return S.spin.from + (S.spin.to - S.spin.from) * (1 - Math.pow(1 - p, 3.1));
  }
  let was = performance.now();
  function frame() {
    requestAnimationFrame(frame); if (!S) return; const now = performance.now(), dt = Math.min(1000, now - was); was = now; let dv = mod(viewTo - view + 180, 360) - 180; if (Math.abs(dv) > .05) { view += dv * (1 - Math.exp(-dt / 130)); wedges(); } else if (dv) { view = viewTo; wedges(); }
    if (!held) drag = S.ph === 'idle' || S.spin ? drag * Math.exp(-dt / 230) : 0; let a = angle(now); if (S.ph === 'idle' && S.spinner && !held) a += Math.sin(now / 260) * 2.2;
    const t = `rotate(${(a + view + drag).toFixed(2)})`; $('bottle').setAttribute('transform', t); $('shade').setAttribute('transform', t); Scene.draw(a + view + drag, sec3);
    if (S.spin && S.order.length) { const k = near(a, S.order.length), p = (S.spin.el + now - at) / S.spin.dur; if (k !== lastSeat) { lastSeat = k; if (p < 1) tick(1 - p); } if (p >= 1 && told !== S.no * 1e4 + S.round) { told = S.no * 1e4 + S.round; clink(); } }
    const b = $('bar'); if (b) { const f = S.all ? Math.max(0, S.left - now + at) / S.all : 0; b.firstChild.style.transform = `scaleX(${f.toFixed(3)})`; b.className = f < .2 ? 'low' : ''; }
  }
  requestAnimationFrame(frame);

  /* Butulkanı barmaqla fırlatmaq: buraxılan andakı sürət fırlanmanın gücünü və istiqamətini verir */
  const canSpin = () => S && S.ph === 'idle' && me(S.spinner), hit = $('hit');
  const ptr = e => { const r = $('table').getBoundingClientRect(); return Math.atan2(e.clientX - r.left - r.width / 2, r.top + r.height / 2 - e.clientY) * 180 / Math.PI; };
  hit.addEventListener('pointerdown', e => { if (!canSpin()) return; try { hit.setPointerCapture(e.pointerId); } catch (x) { /* synthetic */ } held = { a: ptr(e), v: 0, t: performance.now(), go: 0 }; });
  hit.addEventListener('pointermove', e => { if (!held) return; const a = ptr(e), d = mod(a - held.a + 180, 360) - 180, t = performance.now(), dt = Math.max(4, t - held.t); held.v = held.v * .5 + d / dt * .5; held.a = a; held.t = t; held.go += Math.abs(d); drag += d; });
  const drop = () => { if (!held) return; const h = held; held = null; if (!canSpin()) return; const v = performance.now() - h.t > 120 ? 0 : h.v; if (h.go < 6) N.act({ a: 'spin', pow: .5, dir: 1 }); else if (Math.abs(v) > .12) N.act({ a: 'spin', pow: Math.min(1, Math.abs(v) / 1.6), dir: v < 0 ? -1 : 1 }); };
  hit.addEventListener('pointerup', drop); hit.addEventListener('pointercancel', () => { held = null; });

  /* ---------- panel ---------- */
  const KN = { d: 'Doğruluq', c: 'Cəsarət' }, kn = () => `<span class="k${S.kind}">${KN[S.kind]}</span>`;
  const vs = () => `<div class="vs"><span><small>Soruşur:</small> ${me(S.asker) ? 'Siz' : esc(nm(S.asker))}</span><span><small>Cavab verir:</small> ${me(S.ans) ? 'Siz' : esc(nm(S.ans))}</span></div>`;
  let sug = []; const deal = () => { const L = window.CARDS[S.kind], o = []; while (o.length < 3) { const c = L[Math.floor(Math.random() * L.length)]; if (!o.includes(c) && !sug.includes(c)) o.push(c); } sug = o; };
  const sugs = () => sug.map((s, i) => `<button data-s="${i}">${esc(s)}</button>`).join('');
  function dock() {
    const k = [S.no, S.ph, S.round, S.spinner, S.asker, S.ans, S.kind, N.me].join('|'); if (k === dockKey) return; dockKey = k;
    const d = $('dock'), bar = '<div id="bar"><i></i></div>', q = () => S.q ? `<div class="q">${esc(S.q)}</div>` : `<div class="q">${S.kind === 'd' ? 'Sual' : 'Tapşırıq'} səslə verildi.</div>`; let h = '';
    if (S.ph === 'wait') h = '<h2>Masada tək qaldınız</h2><p>Oyun ikinci oyunçu qoşulan kimi davam edəcək. Kodu menyudan paylaşın.</p>';
    else if (S.ph === 'idle') h = bar + (me(S.spinner) ? '<h2>Növbə sizdədir</h2><p>Butulkanı barmağınızla fırladın və ya düyməni basın.</p><button id="spin" class="pri">Butulkanı fırlat</button>' : `<h2>Butulkanı ${esc(nm(S.spinner))} fırladır</h2><p>Kimə düşəcək?</p>`);
    else if (S.ph === 'spin') h = '<h2>Butulka fırlanır</h2><p>Ağzı cavab verəni, dibi soruşanı seçir.</p>';
    else if (S.ph === 'pick') h = bar + vs() + (me(S.ans) ? '<h2>Hansını seçirsiniz?</h2><div class="row two"><button class="bd" data-k="d">Doğruluq</button><button class="bc" data-k="c">Cəsarət</button></div><p>Doğruluq 1 xal, cəsarət 2 xal.</p>' : '<h2>Doğruluq, yoxsa cəsarət?</h2><p>Seçim gözlənilir.</p>');
    else if (S.ph === 'ask') {
      if (me(S.asker)) { sug = []; deal(); h = bar + vs() + `<h2>${kn()}: ${S.kind === 'd' ? 'sualınızı verin' : 'tapşırıq verin'}</h2><textarea id="txt" maxlength="200" aria-label="${S.kind === 'd' ? 'Sualınız' : 'Tapşırığınız'}" placeholder="${S.kind === 'd' ? 'Sualınızı yazın və ya aşağıdan seçin' : 'Tapşırığı yazın və ya aşağıdan seçin'}"></textarea><div class="row"><button id="send" class="pri">Göndər</button><button id="voice">Səslə dedim</button></div><div class="sug" id="sug">${sugs()}</div><button id="more">Başqa variantlar</button>`; }
      else h = bar + vs() + `<h2>${kn()} seçildi</h2><p>${S.kind === 'd' ? 'Sual hazırlanır.' : 'Tapşırıq hazırlanır.'}</p>`;
    } else if (S.ph === 'ans') {
      h = bar + vs() + `<h2>${kn()}</h2>` + q();
      if (me(S.ans)) h += S.kind === 'd' ? '<textarea id="txt" maxlength="240" aria-label="Cavabınız" placeholder="Cavabınızı yazın"></textarea><div class="row"><button id="send" class="pri">Göndər</button><button id="voice">Səslə dedim</button></div><button id="no">İmtina et</button>'
        : '<textarea id="txt" maxlength="240" aria-label="Qeyd" placeholder="Yazı ilə edirsinizsə, bura yazın"></textarea><div class="row"><button id="send" class="pri">Etdim</button><button id="no">İmtina et</button></div>';
      else h += `<p>${S.kind === 'd' ? 'Cavab gözlənilir.' : 'Tapşırıq yerinə yetirilir.'}</p>`;
    } else if (S.ph === 'judge') h = bar + vs() + q() + `<div class="an">${S.a ? esc(S.a) : S.kind === 'd' ? 'Səslə cavab verildi.' : 'Tapşırıq edildi.'}</div>` + (me(S.asker) ? '<div class="row"><button id="yes" class="pri">Qəbul edirəm</button><button id="nope">Qəbul etmirəm</button></div>' : '<p>Soruşan qərar verir.</p>');
    else if (S.ph === 'res' && S.res) h = vs() + `<h2>${{ ok: `Qəbul olundu: +${S.res.pts} xal`, bad: 'Qəbul olunmadı', no: 'İmtina edildi', late: 'Vaxt bitdi' }[S.res.how] || ''}</h2>` + q() + (S.a ? `<div class="an">${esc(S.a)}</div>` : '');
    d.innerHTML = h; d.scrollTop = 0; $('app').className = S.ph === 'ask' && me(S.asker) || S.ph === 'ans' && me(S.ans) ? 'work' : S.ph;
  }
  $('dock').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || !S) return; const v = $('txt') ? $('txt').value.trim() : '';
    if (b.id === 'spin') N.act({ a: 'spin', pow: .35 + Math.random() * .5, dir: Math.random() < .5 ? -1 : 1 });
    else if (b.dataset.k) N.act({ a: 'pick', kind: b.dataset.k });
    else if (b.dataset.s) { $('txt').value = sug[+b.dataset.s]; $('dock').scrollTop = 0; }
    else if (b.id === 'more') { deal(); $('sug').innerHTML = sugs(); }
    else if (b.id === 'send') { if (S.ph === 'ask') v ? N.act({ a: 'ask', q: v }) : (toast('Əvvəlcə yazın və ya hazır variant seçin.'), $('txt').focus()); else if (v || S.kind === 'c') N.act({ a: 'ans', txt: v, voice: !v }); else { toast('Əvvəlcə cavabınızı yazın.'); $('txt').focus(); } }
    else if (b.id === 'voice') N.act(S.ph === 'ask' ? { a: 'ask', q: '', voice: 1 } : { a: 'ans', voice: 1 });
    else if (b.id === 'no') N.act({ a: 'ans', no: 1 }); else if (b.id === 'yes') N.act({ a: 'judge', ok: 1 }); else if (b.id === 'nope') N.act({ a: 'judge', ok: 0 });
  });
  $('emo').innerHTML = EMO.map((x, i) => `<button data-r="${i}" aria-label="Reaksiya ${x}">${x}</button>`).join('');
  $('emo').onclick = e => { const b = e.target.closest('button'); if (b && N.on) N.react(+b.dataset.r); };

  /* ---------- otaq pəncərəsi: gözləmə, menyu, nəticə ---------- */
  let open = false;
  const li = (p, x) => `<li${me(p[0]) ? ' class="mine"' : ''}><s class="face" style="--k:${col(p[0])}">${face(p[0], p[1])}</s><span>${esc(p[1])}</span>${x || ''}</li>`, kickB = p => N.host && !me(p[0]) ? `<button data-kick="${esc(p[0])}" aria-label="Masadan çıxar: ${esc(p[1])}">✕</button>` : '';
  const sel = (id, L, v) => `<select id="${id}">${L.map(x => `<option value="${x[0]}"${x[0] === v ? ' selected' : ''}>${x[1]}</option>`).join('')}</select>`;
  function room() {
    const end = S && S.ph === 'end', lob = S && S.ph === 'lobby', show = N.on && S && (end || lob || open); $('room').hidden = !show; if (!show) return;
    const f = document.activeElement, fid = f && $('roomC').contains(f) ? f.id : '', code = `<div class="big">${esc(N.code)}</div><button data-b="copy">Dəvət linkini kopyala</button>`, out = '<button data-b="leave">Otaqdan çıx</button>', n = S.P.length;
    if (end) {
      const L = S.P.slice().sort((a, b) => b[2] - a[2]), top = L.length ? L[0][2] : 0;
      $('roomC').innerHTML = `<h2>Oyun bitdi</h2><p>${S.round} tur oynanıldı.</p><ol class="one">${L.map(p => li(p, `<em>${p[2]} xal</em>`).replace(/^<li( class="mine")?>/, x => p[2] === top && top ? '<li class="win">' : x)).join('')}</ol>${N.host ? '<div class="row"><button class="pri" data-b="start"' + (n < 2 ? ' disabled' : '') + '>Yenidən oyna</button><button data-b="lobby">Ayarlar</button></div>' : '<p>Yeni oyunu otağı quran başladır.</p>'}${out}`;
    } else if (lob) $('roomC').innerHTML = `<h2>Otaq kodu</h2>${code}<p>Masada ${n} / ${MAX} nəfər</p><ol>${S.P.map(p => li(p, kickB(p))).join('')}</ol>`
      + (N.host ? `<div class="row"><label>Tur sayı${sel('sMax', [[10, '10 tur'], [20, '20 tur'], [30, '30 tur'], [0, 'Limitsiz']], S.max)}</label><label>Yerlər dəyişsin${sel('sMix', [[1, 'Hər turda'], [3, '3 turdan bir'], [0, 'Dəyişməsin']], S.mix)}</label></div><button class="pri" data-b="start"${n < 2 ? ' disabled' : ''}>${n < 2 ? 'Ən azı 2 oyunçu lazımdır' : 'Oyuna başla'}</button>` : '<p>Oyunu otağı quran başladacaq.</p>') + out;
    else $('roomC').innerHTML = `<h2>Menyu</h2>${code}<ol>${S.P.map(p => li(p, `<em>${p[2]} xal</em>`)).join('')}</ol>${N.host && n > 1 ? `<details${kickOpen ? ' open' : ''}><summary>Oyunçu çıxar</summary><ol style="margin-bottom:12px">${S.P.filter(p => !me(p[0])).map(p => li(p, kickB(p))).join('')}</ol></details>` : ''}<button class="pri" data-b="back">Oyuna qayıt</button>${N.host ? '<button data-b="stop">Oyunu bitir</button>' : ''}${out}`;
    if (fid && $(fid)) $(fid).focus();
  }
  let kickOpen = false;
  $('roomC').addEventListener('toggle', e => { kickOpen = e.target.open; }, true);
  $('roomC').addEventListener('change', () => N.setup({ max: +$('sMax').value, mix: +$('sMix').value }));
  $('roomC').addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return; if (b.dataset.kick) return N.kick(b.dataset.kick);
    const x = b.dataset.b; if (x === 'start') N.start(); else if (x === 'lobby') N.lobby(); else if (x === 'back') { open = false; room(); } else if (x === 'stop') { open = false; N.stop(); }
    else if (x === 'leave') { N.leave(); home(''); }
    else if (x === 'copy') {
      let u = location.href; try { u = parent.location.href; } catch (er) { /* other origin */ } u = u.split('#')[0].split('?')[0].replace(/butulka\/(index\.html)?$/, '') + '#/oyna/butulka/' + encodeURIComponent('#' + N.code);
      try { await navigator.clipboard.writeText(u); toast('Link kopyalandı. Dostlarınıza göndərin.'); } catch (er) { toast('Link kopyalanmadı. Otaq kodunu göndərin: ' + N.code); }
    }
  });
  $('bMenu').onclick = () => { if (N.on) { open = true; kickOpen = false; room(); } };
  addEventListener('keydown', e => { if (e.key === 'Escape' && open) { open = false; room(); } });

  /* ---------- giriş ---------- */
  const TX = { wait: 'Qoşulur…', nolib: 'İnternet əlaqəsini yoxlayın və yenidən cəhd edin.', badcode: 'Otaq kodu 5 işarədən ibarətdir.', error: 'Serverə qoşulmaq alınmadı. Bir az sonra yenidən cəhd edin.', again: 'Əlaqə kəsildi, yenidən qoşulur…', nohost: 'Bu kodla açıq otaq tapılmadı.', full: 'Masa doludur: 12 nəfər oynayır.', closed: 'Otağı quran oyunu bağladı.', gone: 'Otaqla əlaqə kəsildi.', kick: 'Otağı quran sizi masadan çıxardı.' };
  const who = () => { profile(); if (prof) return prof.nick; const n = $('nm').value.trim().slice(0, 20); store.set('butulka-name', n); return n || 'Oyunçu'; };
  const lock = v => ['bNew', 'bJoin', 'bBack'].forEach(i => { $(i).disabled = v; });
  function home(t) { profile(); S = null; sec3 = null; open = false; dockKey = ''; $('dock').innerHTML = ''; $('seats').innerHTML = ''; $('wedges').innerHTML = ''; $('rnd').textContent = ''; $('room').hidden = true; $('menu').hidden = false; $('stat').textContent = t; lock(false); const l = N.last(); $('bBack').hidden = !l; if (l) $('bBack').textContent = 'Otağa qayıt: ' + l.code; }
  N.hooks = {
    status(s) { if (N.on) { if (s === 'again') toast(TX.again); else if (!s) $('toast').classList.remove('on'); return; } $('stat').textContent = TX[s] || ''; lock(s === 'wait'); },
    end(why) { home(TX[why] || ''); },
    room() { $('menu').hidden = true; lock(false); $('stat').textContent = ''; if (window.TNT) TNT.room('#' + N.code); },
    pic() { if (S) { seats(); room(); } },
    react(id, r) { const e = S && $('seats').querySelector(`[data-id="${CSS.escape(id)}"]`); if (!e || !EMO[r]) return; const p = document.createElement('span'); p.className = 'pop'; p.textContent = EMO[r]; e.append(p); setTimeout(() => p.remove(), 1600); },
    state(s) {
      const first = !S; S = s; at = performance.now(); names = {}; s.P.forEach(p => { names[p[0]] = p[1]; cols[p[0]] = COL[(parseInt(String(p[0]).slice(1), 10) || 0) % COL.length]; });
      seats(); if (first) view = viewTo; wedges(); hit.classList.toggle('can', canSpin()); dock(); room();
      $('rnd').textContent = s.round && s.ph !== 'lobby' ? s.max ? `Tur ${s.round} / ${s.max}` : `Tur ${s.round}` : '';
      if (s.ph !== prevPh) { if (s.ph === 'idle' && me(s.spinner)) chord([523, 659]); if (s.ph === 'ans' && me(s.ans) || s.ph === 'ask' && me(s.asker)) chord([440, 587]); if (s.ph === 'res' && s.res) s.res.how === 'ok' ? chord([523, 659, 784]) : chord([330, 262]); if (s.ph === 'spin') lastSeat = -1; if (navigator.vibrate && (s.ph === 'pick' && me(s.ans) || s.ph === 'idle' && me(s.spinner))) try { navigator.vibrate(60); } catch (e) { /* no gesture yet */ } prevPh = s.ph; }
      if (s.ph === 'end' && ended !== s.no) {
        ended = s.no; const m = s.P.find(p => p[0] === N.me), top = Math.max(...s.P.map(p => p[2]));
        if (!first && m && m[3] && s.round >= 5 && window.TNT) TNT.report('butulka', { result: top && m[2] === top ? 'win' : 'draw', mode: 'online', level: 0 });
      }
    }
  };
  if (Scene.init($('gl'))) document.body.classList.add('gl');
  new ResizeObserver(() => { Scene.resize($('arena').clientWidth); if (S) seats(); else Scene.draw(35, null); }).observe($('arena'));
  $('nm').value = store.get('butulka-name') || '';
  $('bNew').onclick = () => N.create(who()); $('bJoin').onclick = () => N.join($('code').value, who()); $('bBack').onclick = () => N.resume();
  $('code').onkeydown = e => { if (e.key === 'Enter') $('bJoin').click(); };
  addEventListener('focus', profile); home(''); const h = decodeURIComponent(location.hash.slice(1)), l = N.last(); if (/^[A-Za-z0-9]{5}$/.test(h)) { $('code').value = h.toUpperCase(); if (l && l.host && l.code === h.toUpperCase()) N.resume(); else N.join(h, who()); }
})();
