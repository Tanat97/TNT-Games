/* MAFİYA — ekran: masa, kart, səsvermə, məcburi mikrofon və kimin kimi eşitməsi. */
(function () {
  'use strict';
  const $ = id => document.getElementById(id), N = window.Net, { MIN, MAX } = window.Mafia, { ROLES, BACK } = window.CARD, Snd = window.Sound;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const store = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* blocked */ } } };
  const COL = ['#6b3a2a', '#2f5560', '#6d5a22', '#4a3560', '#38582f', '#7a2e3f', '#31486f', '#7c4a1c', '#2e5a4c', '#5c2f55', '#4d4d2a', '#54402f'];
  let S = null, at = 0, P = {}, prev = '', ended = -1, open = false, dockKey = '', roomKey = '', peek = false, seen = -1, lastSec = -1, geo = null, heardClue = 0;
  const me = id => id === N.me, nm = id => (P[id] || {}).name || 'Oyunçu', mine = () => P[N.me] || {}, mob = r => r === 'm' || r === 'b';
  let toastT = 0; function toast(t) { $('toast').textContent = t; $('toast').classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => $('toast').classList.remove('on'), 3200); }
  const left = () => S && S.all ? Math.max(0, S.left - (performance.now() - at)) : 0;

  /* ---------- musiqi və effekt düymələri ---------- */
  let mus = store.get('mafia-mus') !== '0', snd = store.get('mafia-snd') !== '0';
  const svg = (p, off) => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}${off ? '<path d="M4 4l16 16"/>' : ''}</svg>`;
  function sndT() {
    $('bMus').innerHTML = svg('<path d="M9 18V6l10-2v12"/><circle cx="6.500" cy="18" r="2.500"/><circle cx="16.500" cy="16" r="2.500"/>', !mus); $('bSnd').innerHTML = svg('<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500z"/><path d="M15.500 9a4 4 0 0 1 0 6"/>', !snd);
    [['bMus', mus, 'Musiqi'], ['bSnd', snd, 'Səs effektləri']].forEach(x => { $(x[0]).setAttribute('aria-pressed', x[1]); $(x[0]).title = x[2] + (x[1] ? ': açıq' : ': bağlı'); $(x[0]).setAttribute('aria-label', x[2]); }); Snd.set(mus, snd);
  }
  $('bMus').onclick = () => { mus = !mus; store.set('mafia-mus', mus ? '1' : '0'); sndT(); }; $('bSnd').onclick = () => { snd = !snd; store.set('mafia-snd', snd ? '1' : '0'); sndT(); Snd.play('key'); }; sndT();
  ['pointerup', 'touchend', 'keydown'].forEach(k => addEventListener(k, () => Snd.wake(), true)); document.addEventListener('visibilitychange', () => Snd.sleep(document.hidden));

  /* ---------- səsli söhbət: mikrofon məcburidir ----------
     Səsin özünü platforma (voice.js) ötürür. Oyun mikrofonu tələb edir və fazaya görə kimin kimi eşitdiyini deyir. */
  let want = false, vgen = -1, told = null, toldAt = 0, talkAt = 0;
  const core = () => { try { const v = window.parent !== window && window.parent.TNTVoice && window.parent.TNTVoice.core; return v && !v.dead ? v : null; } catch (e) { return null; } };
  const micOn = () => { const v = core(); return !!(v && v.mic); };
  function micGo() { want = true; Snd.wake(); const v = core(); if (!v || !v.ac) { toast('Səsli söhbət qoşulur, bir az gözləyin.'); return; } vgen = v.gen; v.setMic(true).then(voice, voice); }
  function gate(v) {
    const T = window.parent.TNTVoice; if (!T.gate) return; const names = L => L.map(id => P[id] && P[id].name).filter(Boolean).sort();
    T.gate(S && S.say ? { say: names(S.say), hear: names(S.hr) } : null);
  }
  function voice() {
    const v = core(), on = micOn(), n = performance.now(); if (!N.on || !S) return;
    if (v) { gate(v); if (want && !v.mic && !v.asking && v.ac && v.gen !== vgen) { vgen = v.gen; v.setMic(true); } }
    if ((told !== on || mine().mic !== (on ? 1 : 0)) && n - toldAt > 900) { told = on; toldAt = n; N.act({ a: 'mic', on: on ? 1 : 0 }); }
    const play = !['lobby', 'end'].includes(S.ph) && mine().alive; $('mic').hidden = on || !play; $('mErr').textContent = v ? v.err : 'Səsli söhbət qoşulur…';
    /* kim danışır */
    const lv = {}; let any = false; if (v) { if (on && v.level > .07 && (!S.say || S.say.length)) lv[mine().name] = 1; v.ps.forEach(x => { if (x.lvl > .05 && v.ear) { lv[x.name] = 1; any = true; } }); }
    if (any) talkAt = n; Snd.talk(any || n - talkAt < 900 && talkAt > 0);
    document.querySelectorAll('.seat').forEach(e => e.classList.toggle('talk', !!lv[(P[e.dataset.id] || {}).name]));
    const vu = $('vu'); if (vu) vu.style.transform = `scaleX(${Math.min(1, (v ? v.level : 0) * 2.2)})`;
    air(on, !!lv[mine().name]); roomKey !== rk() && room();
  }
  function air(on, talk) {
    const a = $('air'); let t = '', c = ''; if (S && S.ph !== 'lobby' && S.ph !== 'end') {
      if (!mine().alive) t = S.ph === 'night' ? 'Sizi yalnız çıxanlar eşidir' : 'Dinləyirsiniz'; else if (!on) t = 'Mikrofon bağlıdır';
      else if (S.ph === 'night' && mob(mine().role)) { t = S.say.length ? 'Sizi yalnız mafiya eşidir' : 'Sizi heç kim eşitmir'; c = S.say.length ? 'on mob' : ''; } else if (S.say.length) { t = 'Sizi hamı eşidir'; c = 'on'; } else t = 'Sizi heç kim eşitmir';
    }
    if (a.textContent !== t) a.textContent = t; a.className = c + (talk && c ? ' talk' : '');
  }
  setInterval(voice, 150); $('mOn').onclick = micGo;

  /* ---------- profil: nikneym və şəkil platformadan gəlir ---------- */
  let prof = null, picSrc = null; const first = n => esc(([...String(n || '?')][0] || '?').toLocaleUpperCase('az'));
  const face = (id, name) => N.pics[id] ? `<img src="${esc(N.pics[id])}" alt="">` : first(name);
  function profile() {
    try { const f = window.parent !== window && window.parent.TNTMe; prof = f ? f() : null; } catch (e) { prof = null; }
    $('nmL').hidden = !!prof; $('who').hidden = !prof; if (!prof) return; $('who').querySelector('b').textContent = '@' + prof.nick;
    const w = $('who').querySelector('.face'); if (picSrc === prof.avatar) return; const src = picSrc = prof.avatar; w.innerHTML = first(prof.nick); if (!src) { N.face(''); return; }
    const im = new Image(); im.onload = () => {
      if (src !== picSrc) return; w.textContent = ''; w.append(im);
      try { const c = document.createElement('canvas'), z = c.width = c.height = 112, k = Math.max(z / im.naturalWidth, z / im.naturalHeight), iw = im.naturalWidth * k, ih = im.naturalHeight * k; c.getContext('2d').drawImage(im, (z - iw) / 2, (z - ih) / 2, iw, ih); let q = .85, v; do v = c.toDataURL('image/jpeg', q); while (v.length > 11000 && (q -= .15) > .1); N.face(v); } catch (e) { /* başqa saytdakı şəkil oxunmur: baş hərf qalır */ }
    }; im.src = src;
  }

  /* ---------- masa ---------- */
  function measure() {
    const A = $('arena'), W = A.clientWidth, H = A.clientHeight, n = Math.max(4, S ? S.P.length : 4); let w = 80, rx, ry, pts;
    for (let k = 0; k < 6; k++) {
      const h = w * 1.3; rx = Math.max(40, Math.min((W - w) / 2 - 8, H * .95)); ry = Math.max(30, (H - h) / 2 - 8);
      const per = Math.PI * (3 * (rx + ry) - Math.sqrt((3 * rx + ry) * (rx + 3 * ry))); w = Math.max(38, Math.min(112, W * .24, H * .23, (per / n - 4) / 1.3));
    }
    /* Ellips üzərində bərabər məsafə: mənim yerim aşağıdadır */
    const M = 720, len = [0]; let px = 0, py = ry; for (let i = 1; i <= M; i++) { const a = i / M * 2 * Math.PI, x = -rx * Math.sin(a), y = ry * Math.cos(a); len.push(len[i - 1] + Math.hypot(x - px, y - py)); px = x; py = y; }
    pts = Array.from({ length: S ? S.P.length : 0 }, (_, k) => { const g = len[M] * k / S.P.length; let i = 0; while (len[i] < g) i++; const a = i / M * 2 * Math.PI; return [W / 2 - rx * Math.sin(a), H / 2 + ry * Math.cos(a)]; });
    const hit = () => pts.some((p, i) => { const q = pts[(i + 1) % pts.length]; return pts.length > 1 && Math.abs(p[0] - q[0]) < w + 1 && Math.abs(p[1] - q[1]) < w * 1.3 + 1; }); while (w > 34 && hit()) w *= .98;   // qonşu kartlar bir-birini örtməsin
    geo = { W, H, w, h: w * 1.3, rx, ry, pts }; const set = (e, o) => Object.keys(o).forEach(k => e.setAttribute(k, o[k]));
    set($('tbl'), { cx: W / 2, cy: H / 2, rx: rx * .97, ry: ry * .97 }); set($('tbl2'), { cx: W / 2, cy: H / 2, rx: rx * .9, ry: ry * .9 }); set($('lamp'), { cx: W / 2, cy: H / 2, r: Math.max(rx, ry) });
    const hub = Math.max(110, rx * 2 - w - 26); A.style.setProperty('--hub', Math.min(420, hub) + 'px'); A.style.setProperty('--hf', Math.min(hub / 8.2, (ry * 2 - geo.h) / 5.8) + 'px'); A.style.setProperty('--w', w + 'px'); A.style.setProperty('--h', w * 1.3 + 'px');
  }
  const spot = id => { const i = S.P.findIndex(p => p[0] === id), n = S.P.length, m = Math.max(0, S.P.findIndex(p => p[0] === N.me)); return geo.pts[(i - m + n) % n]; };
  function canPick(id) {
    const p = P[id], r = mine().role; if (!S || !p || !p.alive || p.gone || !mine().alive) return false;
    if (S.ph === 'vote') return !me(id) && (!S.cand || S.cand.includes(id));
    if (S.ph === 'night') return mob(r) ? !mob(p.role) : r === 'k' ? !me(id) && !S.my : r === 'h' ? id !== S.no2 : false;
    return false;
  }
  function seats() {
    if (!S) return; measure(); const box = $('seats'), cnt = {}, V = S.ph === 'verdict' && S.res ? S.res.votes : []; V.forEach(v => { cnt[v[1]] = (cnt[v[1]] || 0) + 1; });
    [...box.children].forEach(e => { if (!P[e.dataset.id]) e.remove(); });
    S.P.forEach((q, i) => {
      const id = q[0], p = P[id], play = S.ph !== 'lobby'; let e = box.querySelector(`[data-id="${CSS.escape(id)}"]`);
      if (!e) { e = document.createElement('button'); e.className = 'seat'; e.dataset.id = id; box.append(e); }
      const shown = p.role && !p.gone && !(me(id) && p.alive && S.ph !== 'end'), tag = p.gone ? 'Tərk etdi' : shown ? ROLES[p.role].name : p.away ? 'Əlaqə yox' : S.ph === 'vote' && S.vd.includes(id) ? 'Səs verdi' : '', h = `<span class="ph" style="--k:${COL[i % 12]}">${face(id, p.name)}</span><b>${me(id) ? 'Siz' : esc(p.name)}</b><s>${i + 1}</s>${tag ? `<i class="${shown && mob(p.role) ? 'mf' : ''}">${tag}</i>` : ''}${cnt[id] ? `<u>${cnt[id]}</u>` : ''}`;
      if (e.h !== h) { e.h = h; e.innerHTML = h; }
      const pick = canPick(id), sel = S.my === id; e.className = 'seat' + (me(id) ? ' me' : '') + (play && S.ph !== 'end' && !p.alive ? ' dead' : '') + (p.away ? ' off' : '') + (pick ? ' pick' : '') + (sel ? ' sel' : '') + (S.sp === id ? ' sp' : ''); e.disabled = !pick; e.setAttribute('aria-label', `${i + 1}. ${p.name}${tag ? ', ' + tag : ''}`); if (pick) e.setAttribute('aria-pressed', sel); else e.removeAttribute('aria-pressed');
      const z = spot(id); e.style.left = z[0] + 'px'; e.style.top = z[1] + 'px';
    });
    /* lampa danışana çevrilir */
    const b = $('beam'), cx = geo.W / 2, cy = geo.H / 2; if (S.sp && P[S.sp]) { const z = spot(S.sp), a = Math.atan2(z[1] - cy, z[0] - cx), d = Math.hypot(z[0] - cx, z[1] - cy), k = geo.w * .85, nx = -Math.sin(a) * k, ny = Math.cos(a) * k, q = 1 + geo.h * .35 / d, ex = cx + (z[0] - cx) * q, ey = cy + (z[1] - cy) * q; b.setAttribute('d', `M${cx} ${cy}L${ex + nx} ${ey + ny}L${ex - nx} ${ey - ny}z`); b.setAttribute('class', 'on'); } else b.setAttribute('class', '');
    /* qırmızı saplar: kim kimə səs verib; gecə isə mafiyanın seçimi */
    const L = V.filter(v => v[1] !== '0').concat(S.mk ? Object.entries(S.mk) : []), key = L.join('|') + geo.W + 'x' + geo.H; if ($('strings').k !== key) {
      $('strings').k = key; $('strings').innerHTML = L.map((v, i) => { const s = spot(v[0]), t = spot(v[1]), mx = (s[0] + t[0]) / 2 * .8 + cx * .2, my = (s[1] + t[1]) / 2 * .8 + cy * .2 + 12; return `<path pathLength="1" style="animation-delay:${i * .08}s" d="M${s[0]} ${s[1]}Q${mx} ${my} ${t[0]} ${t[1]}"/><circle cx="${t[0]}" cy="${t[1]}" r="4"/>`; }).join('');
    }
  }
  $('seats').addEventListener('click', e => { const b = e.target.closest('.seat'); if (!b || !canPick(b.dataset.id)) return; Snd.play('key'); N.act({ a: S.ph === 'vote' ? 'vote' : 'night', id: b.dataset.id }); });

  /* ---------- mərkəz və panel ---------- */
  const T = { roles: 'Kartlar', free: 'Sərbəst dəqiqə', turn: 'Söz növbəsi', vote: 'Səsvermə', verdict: 'Hökm', night: 'Gecə', dawn: 'Səhər' };
  function hub() {
    let t = T[S.ph] || '', s = ''; const r = S.res;
    if (S.ph === 'free') s = 'Hamı danışa bilər'; if (S.ph === 'turn') s = me(S.sp) ? 'Söz sizindir' : nm(S.sp) + ' danışır'; if (S.ph === 'vote') { if (S.cand) t = 'Təkrar səs'; s = `Səs verdi: ${S.vd.length} / ${S.P.filter(p => p[2]).length}`; }
    if (S.ph === 'verdict') s = r.id ? nm(r.id) + ' oyundan çıxır' : r.tie ? 'Səslər bərabər qaldı' : r.none ? 'Heç kim səs vermədi' : 'Heç kim çıxmır'; if (S.ph === 'night') s = 'Şəhər yatır'; if (S.ph === 'dawn') s = r.id ? nm(r.id) + ' öldürüldü' : 'Bu gecə heç kim ölmədi';
    $('hT').textContent = t; $('hS').textContent = s; $('day').textContent = S.day ? (S.ph === 'night' ? 'Gecə ' : 'Gün ') + S.day : 'Mafiya';
  }
  function dock() {
    const m = mine(), r = m.role, k = JSON.stringify([S.no, S.ph, S.day, S.sp, S.my, S.cand, S.sk, S.mk, S.ck, S.no2, m.alive, S.res, S.q, S.ph === 'turn' ? 0 : S.P.map(p => p[2])]); if (k === dockKey) return; dockKey = k; let h = ''; const pick = S.my ? `<p class="hit">Seçiminiz: <em>${S.my === '0' ? 'heç kim' : esc(nm(S.my))}</em></p>` : '';
    const role = id => P[id] && P[id].role ? ` Kartı: <em class="${mob(P[id].role) ? 'mf' : ''}">${ROLES[P[id].role].name}</em>.` : '';
    if (S.ph === 'lobby' || S.ph === 'end') h = '';
    else if (S.ph === 'verdict') h = S.res.id ? `<h2>${me(S.res.id) ? 'Siz oyundan çıxdınız' : esc(nm(S.res.id)) + ' oyundan çıxdı'}</h2><p>Şəhər belə qərar verdi.${role(S.res.id)}</p>` : `<h2>Heç kim çıxmadı</h2><p>${S.res.tie ? 'Səslər yenə bərabər qaldı.' : S.res.none ? 'Heç kim səs vermədi.' : 'Şəhər bu gün heç kimi seçmədi.'}</p>`;
    else if (S.ph === 'dawn') h = S.res.id ? `<h2>${me(S.res.id) ? 'Bu gecə sizi öldürdülər' : esc(nm(S.res.id)) + ' səhəri görmədi'}</h2><p>${me(S.res.id) ? 'Oyunu dinləməyə davam edə bilərsiniz.' : 'Mafiya işini görüb.' + role(S.res.id)}</p>` : '<h2>Gecə sakit keçdi</h2><p>Bu gecə heç kim ölmədi. Bəs mafiya nə edirdi?</p>';
    else if (!m.alive) h = `<h2>Siz oyundan çıxmısınız</h2><p>${S.ph === 'night' ? 'Gecə yalnız çıxan oyunçularla danışa bilərsiniz.' : 'Söhbəti dinləyin. Sağ qalanlar sizi eşitmir.'}</p>`;
    else if (S.ph === 'roles') h = '<h2>Kartınıza baxın</h2><p>Kartınızı heç kimə göstərməyin.</p>';
    else if (S.ph === 'free') h = `<h2>Sərbəst söhbət</h2><p>Suallar verin, reaksiyaları dinləyin. Sonra hərəyə 30 saniyə söz veriləcək.</p><button data-a="skip" aria-pressed="${S.sk.includes(N.me)}">${S.sk.includes(N.me) ? 'Hazıram, digərləri gözlənilir' : 'Söz növbəsinə keçək'} (${S.sk.length} / ${S.P.filter(p => p[2]).length})</button>`;
    else if (S.ph === 'turn') h = me(S.sp) ? '<h2>Söz sizindir</h2><p>Bu 30 saniyə yalnız sizi eşidirlər.</p><button data-a="done" class="pri">Sözümü bitirdim</button>' : `<h2>${esc(nm(S.sp))} danışır</h2><p>${S.q[0] ? (me(S.q[0]) ? 'Növbəti söz sizindir, hazırlaşın.' : 'Növbəti: ' + esc(nm(S.q[0])) + (S.q.includes(N.me) ? `. Sizdən əvvəl ${S.q.indexOf(N.me)} nəfər var.` : '.')) : 'Bundan sonra səsvermə başlayır.'}</p>`;
    else if (S.ph === 'vote') h = `<h2>Kim mafiyadır?</h2>${pick || `<p>${S.cand ? 'Səslər bərabər oldu. İşarələnmiş oyunçulardan birini seçin.' : 'Masada şübhəli oyunçuya toxunun.'}</p>`}<button data-a="none">Heç kimə səs vermirəm</button>`;
    else if (S.ph === 'night') {
      const c = (S.ck || []).find(x => x[0] === S.day);
      if (mob(r)) h = `<h2>Hədəfi seçin</h2>${pick || '<p>Yoldaşlarınızla danışın və masada bir nəfərə toxunun.</p>'}`;
      else if (r === 'h') h = `<h2>Kimi qoruyursunuz?</h2>${pick || `<p>Masada bir nəfərə toxunun.${S.no2 && P[S.no2] && P[S.no2].alive ? ` ${me(S.no2) ? 'Özünüzü' : esc(nm(S.no2)) + ' adlı oyunçunu'} bu gecə qorumaq olmaz.` : ''}</p>`}`;
      else if (r === 'k') h = c ? `<h2>${esc(nm(c[1]))}</h2><p class="hit">${c[2] ? '<em class="mf">Mafiyadır</em>' : '<em>Mafiya deyil</em>, yoxlama belə göstərir'}</p>` : '<h2>Kimi yoxlayırsınız?</h2><p>Masada bir nəfərə toxunun. Gecədə bir yoxlama var.</p>';
      else h = '<h2>Siz yatırsınız</h2><p>Mafiya oyaqdır. Səhəri gözləyin.</p>';
    }
    $('say').innerHTML = h; $('mini').hidden = !r || !m.alive || S.ph === 'end' || S.ph === 'lobby';
  }
  $('mini').innerHTML = BACK; $('dock').addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b) return; Snd.play('key'); if (b.dataset.a === 'none') N.act({ a: 'vote', id: '0' }); else N.act({ a: b.dataset.a }); });

  /* ---------- kart ---------- */
  function deal() {
    const r = mine().role, show = S && r && (S.ph === 'roles' && mine().alive || peek && mine().alive && S.ph !== 'end'); $('deal').hidden = !show; if (!show) { $('flip').classList.remove('up'); $('flip').k = ''; return; }
    const R = ROLES[r], k = r + S.no; if ($('flip').k !== k) { $('flip').k = k; $('flip').querySelector('.bk').innerHTML = BACK; const f = $('flip').querySelector('.fr'); f.innerHTML = R.art + `<b>${R.name}</b>`; f.classList.toggle('mf', mob(r)); }
    const up = $('flip').classList.contains('up'), mates = S.P.filter(p => mob(p[5]) && !me(p[0])), al = S.P.filter(p => p[2]).length;
    $('dT').textContent = !up ? 'Kartınızı açmaq üçün toxunun' : R.side === 'Mafiya' ? 'Siz mafiyanın tərəfindəsiniz' : 'Siz şəhərin tərəfindəsiniz';
    $('dM').innerHTML = !up ? 'Ekranınızı heç kim görməsin.' : `<span class="txt">${R.txt}</span>${mob(r) ? `<br>${mates.length ? 'Yoldaşlarınız: <b>' + mates.map(p => esc(p[1])).join(', ') + '</b>' : 'Bu oyunda mafiya tək sizsiniz.'}` : ''}`;
    $('dOk').hidden = !up; $('dOk').disabled = !peek && seen === S.no; $('dOk').textContent = peek ? 'Bağla' : seen === S.no ? `Baxdı: ${S.rd} / ${al}` : 'Yadda saxladım';
  }
  $('flip').onclick = () => { $('flip').classList.toggle('up'); Snd.wake(); Snd.play('card'); deal(); };
  $('dOk').onclick = () => { if (peek) { peek = false; deal(); return; } seen = S.no; N.act({ a: 'ready' }); Snd.play('key'); deal(); }; $('mini').onclick = () => { peek = true; $('flip').classList.add('up'); Snd.play('card'); deal(); }; $('deal').onclick = e => { if (peek && e.target === $('deal')) { peek = false; deal(); } };

  /* ---------- otaq pəncərəsi: gözləmə, menyu, nəticə ---------- */
  const MIC = on => `<svg class="${on ? '' : 'no'}" viewBox="0 0 24 24" role="img" aria-label="${on ? 'Mikrofon açıqdır' : 'Mikrofon bağlıdır'}"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3"/>${on ? '' : '<path d="M4 4l16 16"/>'}</svg>`;
  const li = (p, x) => `<li class="p${me(p[0]) ? ' mine' : ''}"><span class="face" style="--k:${COL[S.P.indexOf(p) % 12]}">${face(p[0], p[1])}</span><span>${esc(p[1])}</span>${x || ''}</li>`, kickB = p => N.host && !me(p[0]) ? `<button data-kick="${esc(p[0])}" aria-label="Otaqdan çıxar: ${esc(p[1])}">✕</button>` : '';
  const journal = () => {
    const L = S.log.map(x => `<li><b>${x.t === 'night' ? 'Gecə' : 'Gün'} ${x.d}:</b> ${x.t === 'left' ? esc(nm(x.id)) + ' oyunu tərk etdi' : x.t === 'vote' ? (x.id ? esc(nm(x.id)) + ' səsvermə ilə çıxdı' : 'səsvermədə heç kim çıxmadı') : x.id ? esc(nm(x.id)) + ' öldürüldü' : 'heç kim ölmədi'}</li>`).concat((S.ck || []).map(x => `<li><b>Komissar, gecə ${x[0]}:</b> ${esc(nm(x[1]))}: ${x[2] ? 'mafiyadır' : 'mafiya deyil'}</li>`));
    return L.length ? `<details${S.ph === 'end' ? '' : ' open'}><summary>Hadisələr</summary><ul class="log">${L.join('')}</ul></details>` : '';
  };
  function micBox() { const v = core(); return micOn() ? '<div class="mic"><p>Mikrofonunuz işləyir. Danışıb yoxlayın.</p><div class="vu"><i id="vu"></i></div></div>' : `<div class="mic"><p>Mikrofonsuz oynamaq olmur.${v && v.err ? `<br><span class="bad">${esc(v.err)}</span>` : ''}</p><button class="pri" data-b="mic"${v && v.ac ? '' : ' disabled'}>${v && v.ac ? 'Mikrofonu aç' : 'Səs qoşulur…'}</button></div>`; }
  const rk = () => { const v = core(); return S ? JSON.stringify([S.ph, S.no, S.show, S.P, S.log.length, open, micOn(), v && v.err, !!(v && v.ac), Object.keys(N.pics).filter(i => N.pics[i])]) : ''; };
  function room() {
    const end = S && S.ph === 'end', lob = S && S.ph === 'lobby', show = N.on && S && (end || lob || open); $('room').hidden = !show; roomKey = rk(); if (!show) return;
    const f = document.activeElement, fk = f && $('roomC').contains(f) ? f.dataset.b || f.id : '', code = `<div class="big">${esc(N.code)}</div><button data-b="copy">Dəvət linkini kopyala</button>`, out = '<button data-b="leave">Otaqdan çıx</button>', n = S.P.filter(p => !p[6]).length;
    const sh = N.host ? `<label>Çıxan oyunçunun kartı<select id="sShow"><option value="1"${S.show ? ' selected' : ''}>Hamıya açılsın</option><option value="0"${S.show ? '' : ' selected'}>Gizli qalsın</option></select></label>` : '';
    const off = S.P.filter(p => !p[6] && (!p[4] || p[3])), why = n < MIN ? `Daha ${MIN - n} oyunçu lazımdır` : off.length ? 'Mikrofonlar gözlənilir' : '', go = t => N.host ? `<button class="pri" data-b="start"${why ? ' disabled' : ''}>${why || t}</button>` : `<p>${why ? why + '.' : 'Oyunu otağı quran başladacaq.'}</p>`;
    if (end) {
      const w = S.win; $('roomC').innerHTML = `<h2 class="won${w === 'mafia' ? ' mf' : ''}">${w === 'town' ? 'Şəhər qalib gəldi' : w === 'mafia' ? 'Mafiya qalib gəldi' : 'Oyun dayandırıldı'}</h2>${micOn() ? '' : micBox()}<ol class="one">${S.P.map(p => li(p, p[5] ? `<em class="${mob(p[5]) ? 'mf' : ''}">${ROLES[p[5]].name}${p[2] ? '' : ', çıxıb'}</em>` : '<em>yeni oyunçu</em>')).join('')}</ol>${journal()}${sh}${go('Yenidən oyna')}${out}`;
    } else if (lob) $('roomC').innerHTML = `<h2>Otaq kodu</h2>${code}${micBox()}<p>Masada ${n} / ${MAX} nəfər</p><ol>${S.P.map(p => li(p, MIC(p[4]) + kickB(p))).join('')}</ol>${sh}${go('Oyuna başla')}${out}`;
    else $('roomC').innerHTML = `<h2>Menyu</h2>${journal()}<button class="pri" data-b="back">Oyuna qayıt</button>${N.host ? `<details><summary>Oyunçu çıxar</summary><ol>${S.P.filter(p => !me(p[0]) && !p[6]).map(p => li(p, kickB(p))).join('')}</ol></details><button data-b="stop">Oyunu bitir</button>` : ''}${out}${N.host ? '<p>Otağı siz qurmusunuz: siz çıxsanız, oyun hamı üçün bağlanacaq.</p>' : ''}`;
    if (fk) { const x = $('roomC').querySelector(`[data-b="${fk}"],#${CSS.escape(fk)}`); if (x) x.focus(); }
  }
  $('roomC').addEventListener('change', e => { if (e.target.id === 'sShow') N.setup({ show: +e.target.value }); });
  $('roomC').addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return; if (b.dataset.kick) return N.kick(b.dataset.kick);
    const x = b.dataset.b; if (x === 'mic') micGo(); else if (x === 'start') N.start(); else if (x === 'back') { open = false; room(); } else if (x === 'stop') { open = false; N.stop(); }
    else if (x === 'leave') { N.leave(); home(''); }
    else if (x === 'copy') {
      let u = location.href; try { u = parent.location.href; } catch (er) { /* other origin */ } u = u.split('#')[0].split('?')[0].replace(/mafia\/(index\.html)?$/, '') + '#/oyna/mafia/' + encodeURIComponent('#' + N.code);
      try { await navigator.clipboard.writeText(u); toast('Link kopyalandı. Dostlarınıza göndərin.'); } catch (er) { toast('Link kopyalanmadı. Otaq kodunu göndərin: ' + N.code); }
    }
  });
  $('bMenu').onclick = () => { if (N.on) { open = true; room(); } }; addEventListener('keydown', e => { if (e.key === 'Escape') { if (peek) { peek = false; deal(); } else if (open) { open = false; room(); } } });

  /* ---------- saat ---------- */
  setInterval(() => {
    if (!S || !S.all) { if ($('clock').textContent) $('clock').textContent = ''; return; } const s = Math.ceil(left() / 1000), live = ['turn', 'vote', 'free', 'night', 'roles'].includes(S.ph); $('clock').textContent = live ? s : ''; $('clock').className = live && s <= 5 ? 'low' : '';
    if (s !== lastSec) { lastSec = s; if (live && s <= 5 && s > 0) Snd.play(S.ph === 'night' ? 'heart' : s % 2 ? 'tick' : 'tock'); else if (S.ph === 'vote' && s > 0) Snd.play('tick'); else if (S.ph === 'night' && s % 3 === 0 && s < 21) Snd.play('heart'); }
  }, 100);

  /* ---------- giriş ---------- */
  const TX = { wait: 'Qoşulur…', nolib: 'İnternet əlaqəsini yoxlayın və yenidən cəhd edin.', badcode: 'Otaq kodu 5 işarədən ibarətdir.', error: 'Serverə qoşulmaq alınmadı. Bir az sonra yenidən cəhd edin.', again: 'Əlaqə kəsildi, yenidən qoşulur…', nohost: 'Bu kodla açıq otaq tapılmadı.', full: 'Masa doludur: 12 nəfər oynayır.', busy: 'Oyun artıq başlayıb. Bitəndə yenidən qoşulun.', closed: 'Otağı quran oyunu bağladı.', gone: 'Otaqla əlaqə kəsildi.', kick: 'Otağı quran sizi masadan çıxardı.' };
  const who = () => { profile(); if (prof) return prof.nick; const n = $('nm').value.trim().slice(0, 20); store.set('mafia-name', n); return n || 'Oyunçu'; }, lock = v => ['bNew', 'bJoin', 'bBack'].forEach(i => { $(i).disabled = v; });
  function home(t) { profile(); try { window.parent.TNTVoice.gate(null); } catch (e) { /* ayrıca açılıb */ } S = null; P = {}; prev = dockKey = roomKey = ''; told = null; open = peek = false; ['room', 'deal', 'mic'].forEach(i => { $(i).hidden = true; }); $('seats').innerHTML = $('strings').innerHTML = $('say').innerHTML = $('hT').textContent = $('hS').textContent = $('day').textContent = $('air').textContent = ''; $('strings').k = ''; $('beam').setAttribute('class', ''); $('mini').hidden = true; $('menu').hidden = false; document.body.dataset.ph = 'menu'; Snd.mood('lobby'); $('stat').textContent = t; lock(false); const l = N.last(); $('bBack').hidden = !l; if (l) $('bBack').textContent = 'Otağa qayıt: ' + l.code; }
  N.hooks = {
    status(s) { if (N.on) { if (s === 'again') toast(TX.again); else if (!s) $('toast').classList.remove('on'); return; } $('stat').textContent = TX[s] || ''; lock(s === 'wait'); },
    end(why) { home(TX[why] || ''); }, room() { $('menu').hidden = true; lock(false); $('stat').textContent = ''; if (window.TNT) TNT.room('#' + N.code); }, pic() { if (S) { seats(); room(); } },
    state(s) {
      const fresh = !S; S = s; at = performance.now(); P = {}; s.P.forEach(p => { P[p[0]] = { name: p[1], alive: !!p[2], away: !!p[3], mic: p[4], role: p[5], gone: !!p[6] }; });
      const k = [s.no, s.ph, s.day, s.sp, !!s.cand].join(); document.body.dataset.ph = s.ph; if (s.ph === 'lobby' || s.ph === 'end') open = false;
      if (k !== prev) { if (!fresh) cue(s); prev = k; lastSec = -1; if (s.ph !== 'turn') peek = false; } Snd.mood(s.ph);
      const ck = (s.ck || []).length; if (s.ph === 'night' && ck > heardClue) Snd.play('clue'); heardClue = ck;
      hub(); seats(); dock(); deal(); room(); voice();
      if (s.ph === 'end' && ended !== s.no) { ended = s.no; const m = mine(); if (!fresh && s.win && m.role) { const w = (s.win === 'mafia') === mob(m.role); Snd.play(w ? 'win' : 'lose'); if (window.TNT) TNT.report('mafia', { result: w ? 'win' : 'loss', mode: 'online', level: 0 }); } }
    }
  };
  function cue(s) {
    const f = { roles: 'sting', free: 'match', turn: me(s.sp) ? 'you' : 'match', vote: 'sting', night: 'night', verdict: 'gavel', dawn: s.res && s.res.id ? 'shot' : 'safe' }[s.ph]; if (f) Snd.play(f);
    if (navigator.vibrate && (s.ph === 'turn' && me(s.sp) || s.ph === 'vote' && mine().alive)) try { navigator.vibrate(s.ph === 'turn' ? [60, 60, 60] : 60); } catch (e) { /* no gesture yet */ }
  }
  new ResizeObserver(() => { if (S) seats(); }).observe($('arena'));
  $('nm').value = store.get('mafia-name') || ''; $('bNew').onclick = () => N.create(who()); $('bJoin').onclick = () => N.join($('code').value, who()); $('bBack').onclick = () => N.resume(); $('code').onkeydown = e => { if (e.key === 'Enter') $('bJoin').click(); };
  addEventListener('focus', profile); home(''); const h = decodeURIComponent(location.hash.slice(1)), l = N.last(); if (/^[A-Za-z0-9]{5}$/.test(h)) { $('code').value = h.toUpperCase(); if (l && l.host && l.code === h.toUpperCase()) N.resume(); else N.join(h, who()); }
})();
