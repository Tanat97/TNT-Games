/* MOYKA 2 — ekran: göstəricilər, maşın paneli, planşet (mağaza), menyu, dialoqlar və toxunuş düymələri. */
(function () {
  'use strict';
  const MY = window.MY, D = MY.D, Sim = MY.Sim, G = MY.G, N = MY.Net, Game = MY.Game, Sfx = Game.Sfx;
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fmt = n => Math.floor(n).toLocaleString('en').replace(/,/g, ' ');
  const P = {
    tab: '<rect x="5" y="3" width="14" height="18" rx="2.5"/><path d="M10 18h4"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    water: '<path d="M12 3C8 9 6 12 6 15a6 6 0 0 0 12 0c0-3-2-6-6-12z"/>',
    foam: '<circle cx="8" cy="14" r="4"/><circle cx="15" cy="11" r="5"/><circle cx="16" cy="18" r="2.5"/><circle cx="7" cy="6" r="1.8"/>',
    sponge: '<rect x="4" y="8" width="16" height="10" rx="3"/><path d="M7 11h.01M11 13h.01M15 11h.01M9 15h.01M14 15h.01"/>',
    dry: '<path d="M3 9h11a3 3 0 1 0-3-3M3 14h15a3 3 0 1 1-3 3M3 19h7"/>',
    wax: '<circle cx="12" cy="13" r="7"/><path d="M12 6V3M9 13a3 3 0 0 1 3-3"/>',
    tire: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/>',
    belt: '<path d="M3 10h18v4H3z"/><rect x="10" y="9" width="4" height="6" rx="1"/>',
    boots: '<path d="M7 3v10l-3 3v4h16v-3l-7-3V3z"/>',
    gloves: '<path d="M7 21V11L5 8l1-1 3 3V4h2v6V3h2v7V4h2v7l2-2 1 1-3 5v6z"/>',
    hand: '<path d="M8 12V5a1.5 1.5 0 0 1 3 0v6V3.5a1.5 1.5 0 0 1 3 0V11V5a1.5 1.5 0 0 1 3 0v9a7 7 0 0 1-7 7h-.5A6 6 0 0 1 5 18l-2-4a1.5 1.5 0 0 1 2.5-1.5L8 15"/>',
    bottle: '<path d="M10 2h4v3l2 3v12a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2V8l2-3z"/><path d="M8 12h8"/>',
    car: '<path d="M3 16v-4l2-5h14l2 5v4H3z"/><circle cx="7" cy="16.5" r="2"/><circle cx="17" cy="16.5" r="2"/>',
    check: '<path d="M4 12l5 5L20 6"/>'
  };
  const ic = k => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${P[k] || P.hand}</svg>`;
  const UI = MY.UI = {};
  const toolName = k => { const s = Game.cur(), l = s ? s.tools[k] : 0; return D.TOOLS[k].lv[Math.max(0, l)][0]; };
  UI.toolName = toolName;
  const STEP = { water: ['Su ilə palçığı yaxalayın', 'water'], foam: ['Köpük vurun', 'foam'], sponge: ['Süngərlə ovun', 'sponge'], rinse: ['Su ilə yaxalayın: köpük kiri aparır', 'water'], dry: ['Qurulayın', 'dry'], wax: ['Mum çəkin', 'wax'], tire: ['Təkərləri parıldadın', 'tire'], done: ['Hazırdır: təhvil verin', 'check'] };
  document.body.classList.toggle('touch', Game.touch);

  /* ---------- göstəricilər ---------- */
  let lastMoney = -1;
  UI.tick = () => {
    const S = Game.cur(); if (!S || !Game.started) return; const b = S.br[S.cur], st = Sim.starsOf(b);
    $('site').textContent = D.SITES[b.site].name + (Game.guest() ? ` · ${(N.seats[0] || {}).name || 'dostunuz'}` : '');
    $('stars').innerHTML = '★'.repeat(st) + '<i>' + '★'.repeat(5 - st) + '</i>';
    if (S.money !== lastMoney) { $('mv').textContent = fmt(S.money); if (lastMoney >= 0 && S.money > lastMoney) { const m = $('money'); m.classList.remove('up'); void m.offsetWidth; m.classList.add('up'); } lastMoney = S.money; }
    const sk = $('stock'); if (sk.dataset.v !== String(S.stock)) { sk.dataset.v = S.stock; sk.innerHTML = ic('bottle') + `<span>${S.stock}</span>`; } sk.classList.toggle('low', S.stock <= 3);
    const d = S.d; $('dayT').innerHTML = d.ok ? `İş günü sayıldı ✓ · <b>${d.n}</b> iş günü` : `Bu gün ${d.today}/${D.DAY_CARS} maşın · <b>${d.n}</b> iş günü`; $('dayF').style.width = Math.min(100, d.today / D.DAY_CARS * 100) + '%';
    const nx = D.SITES[S.br.length]; $('bTab').classList.toggle('dot', !!(S.bonus && !Game.guest()) || !!(nx && S.d.n >= nx.days && S.money >= nx.cost && st >= nx.stars));
    // nişangah və "E"
    const f = Game.focus, me = Game.me; let txt = '';
    if (me.carry >= 0) txt = f && f.kind === 'bin' ? 'Zibil qutusuna at' : 'Yerə qoy';
    else if (f) txt = f.kind === 'tool' ? (me.tool === f.k ? 'Rəfə qoy: ' : 'Götür: ') + toolName(f.k) : f.kind === 'trash' ? 'Zibili götür' : f.kind === 'car' ? (!me.tool || (Game.carInfo && Game.carInfo.q.step === 'done') ? 'Təhvil ver' : '') : '';
    $('prompt').hidden = !txt; if (txt && $('promptT').textContent !== txt) $('promptT').textContent = txt;
    $('bAct').hidden = !txt; if (txt && $('bActT').textContent !== txt) $('bActT').textContent = txt;
    $('cross').className = (f ? 'on ' : '') + (f && f.kind === 'car' ? 'car ' : '') + (me.tool ? 'ring' : '');
    // əldəki alət
    const k = me.tool, ui = $('bUse'); if (ui.dataset.k !== k) { ui.dataset.k = k; $('bUseI').innerHTML = ic(k || 'hand'); $('bUseT').textContent = k ? D.TOOLS[k].name : 'Alət yox'; } ui.classList.toggle('off', !k || me.carry >= 0);
    belt(S); carPanel(); hint(S);
  };
  function belt(S) {
    const on = S.tools.belt >= 0, e = $('belt'); e.hidden = !on; if (!on) return;
    const key = D.HAND.map(k => S.tools[k]).join() + Game.me.tool; if (e.dataset.k === key) return; e.dataset.k = key;
    e.innerHTML = D.HAND.map((k, i) => `<button data-k="${k}" class="${Game.me.tool === k ? 'on' : ''}${S.tools[k] < 0 ? ' no' : ''}" aria-label="${esc(D.TOOLS[k].name)}"><em>${i + 1}</em>${ic(k)}</button>`).join('');
  }
  $('belt').addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (!b) return; e.preventDefault(); Game.quick(D.HAND.indexOf(b.dataset.k)); });
  function carPanel() {
    const I = Game.carInfo, e = $('carp'); e.hidden = !I; if (!I) return;
    const q = I.q, st = STEP[q.step], svc = [I.svc.wax ? 'mum' : '', I.svc.tire ? 'təkər parıltısı' : ''].filter(Boolean).join(', ');
    const row = (n, v) => `<div class="row2"><span>${n}</span><i><u style="width:${Math.round(v * 100)}%"></u></i><b>${Math.round(v * 100)}%</b></div>`;
    const h = `<h3>${I.bay + 1}. ${esc(I.name)} <small>${I.sh < 0 ? 'şampunsuz' : ''}</small></h3>${svc ? `<div class="svc">Əlavə: ${svc}</div>` : ''}${row('Təmiz', q.clean)}${row('Quru', q.dry)}${I.svc.wax ? row('Mum', q.wax) : ''}${I.svc.tire ? row('Təkər', q.tire) : ''}<div class="row2 pat${I.wait < 0.3 ? ' late' : ''}"><span>Səbir</span><i><u style="width:${Math.round(I.wait * 100)}%"></u></i><b></b></div><div class="step${q.step === 'done' ? ' ok' : ''}">${ic(st[1])}<span>${st[0]}</span></div>`;
    if (e.dataset.h !== h) { e.dataset.h = h; e.innerHTML = h; }
  }
  function hint(S) {
    const me = Game.me, I = Game.carInfo, V = Game.view() || { b: [] }; let t = '';
    const b = S.br[S.cur], anyCar = V.b.some(y => y[0] === 2);
    if (me.carry >= 0) t = 'Zibil qutusu həyətin sol arxa küncündədir';
    else if (I && I.q.step !== 'done') { const need = STEP[I.q.step][1]; if (!me.tool) t = 'Alət sol divardakı rəfdədir'; else if (need !== me.tool) t = `İndi lazımdır: ${toolName(need)}` + (S.tools[need] < 0 ? ' (planşetdən alın)' : S.tools.belt >= 0 ? '' : ' (rəfdə)'); else { const w = I.q.step === 'dry' ? 'mavi yerləri qurulayın' : I.q.step === 'foam' ? 'narıncı yerlərə köpük vurun' : I.q.step === 'rinse' || I.q.step === 'sponge' ? 'narıncı yerləri yaxalayın' : 'maşının üstündə gəzdirin'; t = (Game.touch ? 'Düyməni saxlayın: ' : 'Sol düyməni saxlayın: ') + w + ', yeriyə də bilərsiniz'; } }
    else if (I && I.q.step === 'done') t = Game.touch ? 'Maşına baxıb "Təhvil ver" düyməsini basın' : 'Maşına baxıb E basın: təhvil verin';
    else if (!anyCar && !b.fix.trash) t = 'Müştəri gələnə qədər həyətdəki zibili zibil qutusuna daşıyın';
    else if (!anyCar) t = 'Müştəri gözlənilir…';
    else t = 'Maşına yaxınlaşın';
    if ($('hint').textContent !== t) $('hint').textContent = t;
  }
  /* 3D üzərində etiketlər: maşınların səbri, dostların adları */
  const tags = {};
  function tag(k, cls) { let e = tags[k]; if (!e) { e = tags[k] = document.createElement('div'); e.className = 'tag ' + cls; $('lbl').appendChild(e); } e.dataset.on = '1'; return e; }
  UI.labels = () => {
    for (const k in tags) tags[k].dataset.on = '';
    if (Game.started && !Game.paused) {
      Object.values(Game.cars).forEach(c => {
        if (c.yph !== 2 || !c.cust.visible || !c.cust.userData.at) return; const [x, z] = c.cust.userData.at, p = G.project(x, 2.0, z); if (!p.ok) return;
        const e = tag('c' + c.id, 'cu'), w = Math.round((c.mood || 0) * 100), h = `${c.bay + 1}<i><u style="width:${w}%"></u></i>`; if (e.dataset.h !== h) { e.dataset.h = h; e.innerHTML = h; } e.classList.toggle('late', w < 30); e.style.left = p.x + 'px'; e.style.top = p.y + 'px';
      });
      for (const i in Game.rem) { const r = Game.rem[i], s = N.seats[i]; if (!s) continue; const p = G.project(r.x, 2.1, r.z); if (!p.ok) continue; const e = tag('p' + i, 'pl'); if (e.textContent !== s.name) e.textContent = s.name; e.style.left = p.x + 'px'; e.style.top = p.y + 'px'; }
    }
    for (const k in tags) { const e = tags[k], on = e.dataset.on === '1'; if (e.hidden === on) e.hidden = !on; }
  };
  UI.paid = e => {
    const c = Object.values(Game.cars).find(x => x.bay === e.b); const p = c ? G.project(c.x, 2.2, c.z) : { x: innerWidth / 2, y: innerHeight / 2, ok: true };
    UI.pop(`+${e.v + e.tip}₼`, '', p, '★'.repeat(e.stars) + (e.tip ? ` · bəxşiş ${e.tip}₼` : ''));
  };
  UI.pop = (t, cls, p, sub) => { p = p && p.ok ? p : { x: innerWidth / 2, y: innerHeight * 0.38 }; const d = document.createElement('div'); d.className = 'pop ' + (cls || ''); d.innerHTML = esc(t) + (sub ? `<small>${esc(sub)}</small>` : ''); d.style.left = p.x + 'px'; d.style.top = p.y + 'px'; $('pops').append(d); setTimeout(() => d.remove(), 1900); };
  UI.toast = (t, cls) => { const d = document.createElement('div'); d.className = 'toast ' + (cls || ''); d.textContent = t; const box = $('toasts'); box.append(d); while (box.children.length > 3) box.firstChild.remove(); setTimeout(() => d.remove(), 3600); };
  UI.stick = (x, y, dx, dy, run) => { const s = $('stick'); if (x == null) { s.hidden = true; return; } s.hidden = false; s.style.transform = `translate(${x}px,${y}px)`; s.firstElementChild.style.transform = `translate(${dx}px,${dy}px)`; s.classList.toggle('run', !!run); };

  /* ---------- təhvil vermə ---------- */
  UI.handover = bay => {
    const c = Object.values(Game.cars).find(x => x.bay === bay && x.yph === 2); if (!c) return;
    const I = Game.carInfo && Game.carInfo.bay === bay ? Game.carInfo : null, q = I ? I.q : Sim.quality(c.m.grid, {}), stars = q.score >= 0.93 ? 5 : q.score >= 0.85 ? 4 : q.score >= 0.72 ? 3 : q.score >= 0.55 ? 2 : 1;
    const bar = (n, v) => `<span>${n}</span><i><u style="width:${Math.round(v * 100)}%"></u></i><b>${Math.round(v * 100)}%</b>`;
    const svcMiss = I && ((I.svc.wax && q.wax < 0.8) || (I.svc.tire && q.tire < 0.9));
    dlg(`<h3>Maşını təhvil verirsiniz?</h3><div class="q">${bar('Təmiz', q.clean)}${bar('Quru', q.dry)}${I && I.svc.wax ? bar('Mum', q.wax) : ''}${I && I.svc.tire ? bar('Təkər', q.tire) : ''}</div>
      <p class="st5">${'★'.repeat(stars)}<i>${'★'.repeat(5 - stars)}</i></p><p class="lead">${q.score < 0.8 ? 'Maşın hələ çirklidir: müştəri az ödəyəcək və narazı qalacaq.' : svcMiss ? 'Sifariş olunan əlavə xidmət bitməyib, onun pulu ödənilməyəcək.' : 'Müştəri razı qalacaq.'}</p>
      <div class="row"><button id="hNo">Yumağa davam</button><button id="hYes" class="pri">Təhvil ver</button></div>`);
    $('hNo').onclick = () => close(); $('hYes').onclick = () => { close(); Game.deliver(bay); };
  };
  function dlg(h) { Game.release(); $('dBody').innerHTML = h; $('dlg').hidden = false; Game.paused = true; if (document.pointerLockElement) document.exitPointerLock(); }
  function close() { $('dlg').hidden = true; resume(); }
  function resume() { if (!$('menu').hidden || !$('pan').hidden || !$('dlg').hidden) return; Game.paused = false; Game.lock(); }

  /* ---------- planşet ---------- */
  const TABS = [['tool', 'Alətlər'], ['fix', 'Təmir'], ['exp', 'Genişlənmə'], ['deco', 'Bəzək'], ['sup', 'Şampun'], ['br', 'Şöbələr'], ['day', 'Gün']];
  let tab = 'tool';
  UI.tablet = (on, t) => {
    if (on === false || (on == null && !$('pan').hidden)) { $('pan').hidden = true; resume(); return; }
    if (t) tab = t; Game.release(); Game.paused = true; if (document.pointerLockElement) document.exitPointerLock(); $('pan').hidden = false; draw(); Sfx.play('click');
  };
  function draw() {
    const S = Game.cur(); if (!S) return; const cat = Sim.catalog(S), b = S.br[S.cur], st = Sim.starsOf(b), g = Game.guest();
    const can = k => cat.some(x => x.cat === k && !x.done && !x.lock && x.cost <= S.money && x.cost > 0);
    $('tabs').innerHTML = TABS.map(([k, n]) => `<button role="tab" data-t="${k}" aria-selected="${k === tab}" class="${k !== tab && (can(k) || (k === 'day' && S.bonus && !g)) ? 'dot' : ''}">${n}</button>`).join('');
    $('pTop').innerHTML = `Pul: <b>${fmt(S.money)}₼</b> · Ulduz: <b>${st}</b>/5 · Nüfuz xalı: ${Sim.prestige(b)}${g ? ' · Alışlar moyka sahibinin pulu ilədir' : ''}`;
    let h = '';
    if (tab === 'day') {
      if (S.bonus && !g) h += `<div class="bonus"><span>Gündəlik bonus: ${S.streak}-ci gün ardıcıl</span><button class="bt" data-claim="1">+${S.bonus}₼ götür</button></div>`;
      h += '<div class="sec">Bugünkü tapşırıqlar</div>' + S.tasks.map(t => { const d = D.TASKS.find(x => x.k === t.k); return `<div class="task${t.done ? ' ok' : ''}"><b>${t.done ? '✓ ' : ''}${esc(d.t(t.n))}</b><em>+${t.rew}₼</em><div class="bar"><u style="width:${t.got / t.n * 100}%"></u></div></div>`; }).join('');
      const nx = D.SITES[S.br.length], avg = S.rate[1] ? (S.rate[0] / S.rate[1]).toFixed(1) : '—';
      h += `<div class="sec">Statistika</div><div class="stat"><div><b>${S.washed}</b>yuyulan maşın</div><div><b>${fmt(S.earned)}₼</b>cəmi qazanc</div><div><b>${avg} ★</b>orta qiymət</div><div><b>${S.d.n}</b>iş günü</div><div><b>${S.tips}</b>bəxşiş</div><div><b>${S.angry}</b>narazı müştəri</div></div>`;
      if (nx) h += `<div class="sec">Növbəti şöbə: ${esc(nx.name)}</div><div class="task"><b>${S.d.n}/${nx.days} iş günü · ${st}/${nx.stars} ulduz · ${fmt(S.money)}/${fmt(nx.cost)}₼</b><em></em><div class="bar"><u style="width:${Math.min(100, S.d.n / nx.days * 100)}%"></u></div></div><p class="lead" style="grid-column:1/-1">İş günü: bir gündə ${D.DAY_CARS} maşın yuyulan gün. Gündə ən çox 1 iş günü sayılır.</p>`;
    } else {
      const list = cat.filter(x => x.cat === tab);
      if (tab === 'tool') h += '<div class="sec">Əl alətləri</div>';
      h += list.map((x, n) => {
        const lv = x.cat === 'tool' ? `<div class="lvl">${Array.from({ length: x.max }, (_, i) => `<i class="${i < x.lvl ? 'on' : ''}"></i>`).join('')}</div>` : '';
        const btn = x.cat === 'br' && x.done ? (x.here ? '<span class="pr">Buradasınız</span>' : `<button class="bt" data-id="${x.id}">Keç</button>`) : x.done ? `<span class="pr">${ic('check')}</span>` : x.hand ? '<span class="lk">Əl ilə</span>' : x.lock ? '' : `<button class="bt" data-id="${x.id}" ${x.cost > S.money ? 'disabled' : ''}>Al</button>`;
        const sec = tab === 'tool' && x.tool === 'belt' ? '<div class="sec">Əlavələr</div>' : '';
        return `${sec}<div class="it${x.done ? ' done' : ''}"><b>${x.color != null ? `<span class="sw" style="background:#${x.color.toString(16).padStart(6, '0')}"></span>` : ''}${x.cat === 'tool' ? ic(x.tool) + ' ' : ''}${esc(x.name)}</b>${lv}<p>${esc(x.desc)}</p>${x.lock && !x.done ? `<span class="lk">${esc(x.lock)}</span>` : ''}<div class="ft"><span class="pr${x.cost > S.money && !x.done ? ' no' : ''}">${x.done || !x.cost ? '' : fmt(x.cost) + '₼'}</span>${btn}</div></div>`;
      }).join('');
    }
    $('pBody').innerHTML = h;
  }
  $('tabs').onclick = e => { const b = e.target.closest('[data-t]'); if (!b) return; tab = b.dataset.t; draw(); Sfx.play('click'); };
  $('pBody').onclick = e => { const b = e.target.closest('[data-id]'); if (b) { Game.buy(b.dataset.id); return; } if (e.target.closest('[data-claim]')) { Game.claim(); draw(); } };
  $('pX').onclick = () => UI.tablet(false);
  $('pan').addEventListener('pointerdown', e => { if (e.target === $('pan')) UI.tablet(false); });
  UI.bought = (r, mine) => {
    if (!r.ok) { if (mine) { UI.toast(r.msg, 'r'); Sfx.play('no'); } return; }
    if (mine && !r.id) { Sfx.play('buy'); }
    UI.toast((r.star ? `${r.star} ulduz! ` : '') + r.msg, 'g'); if (!$('pan').hidden) draw();
  };

  /* ---------- menyu ---------- */
  const who = () => { let n = ''; try { n = (parent.TNTMe && parent.TNTMe() || {}).nick || ''; } catch (e) { /* ayrıca */ } return ($('nm').value || n || localStorage.getItem('moyka-name') || 'Oyunçu').trim().slice(0, 14); };
  function menu(on) {
    $('menu').hidden = !on; if (on) { Game.release(); Game.paused = true; if (document.pointerLockElement) document.exitPointerLock(); }
    $('go').textContent = Game.started ? 'Davam et' : Game.isNew ? 'Oynamağa başla' : 'Moykaya qayıt';
    $('lead').textContent = Game.isNew ? 'Köhnə, dağınıq moyka indi sizindir. Maşınları əl ilə yuyun: su, köpük, süngər, dəsmal. Qazancla təmir edin, alətləri yeniləyin, şəhərdə şöbələr açın.' : 'Moykanız sizi gözləyir.';
    $('snd').textContent = Sfx.on ? 'Səs: açıq' : 'Səs: bağlı'; $('qual').textContent = 'Qrafika: ' + ['aşağı', 'orta', 'yüksək'][G.q];
    room();
  }
  UI.menu = menu;
  function room() {
    $('roomBox').hidden = !N.on; $('setup').hidden = N.on;
    if (N.on) { $('codeBig').textContent = N.code; $('seats').innerHTML = [0, 1, 2, 3].map(i => { const s = N.seats[i]; return `<li class="${s ? '' : 'e'}"><i style="background:${['#2f8fd8', '#e0553a', '#3ab86a', '#d9a520'][i]}"></i>${s ? esc(s.name) + (i === N.me ? ' (siz)' : i === 0 ? ' (sahib)' : '') : 'Boş yer'}</li>`; }).join(''); }
  }
  UI.room = fresh => { room(); if (fresh) stat(N.host ? 'Otaq hazırdır. Linki və ya kodu dostlarınıza göndərin.' : 'Dostunuzun moykasına qoşuldunuz. İşə başlayın!'); };
  UI.status = k => { stat({ wait: 'Qoşulur…', nolib: 'Onlayn modul yüklənmədi. İnterneti yoxlayın.', badcode: 'Kod 5 simvoldan ibarətdir.', error: 'Otaq yaradılmadı. Yenidən cəhd edin.' }[k] || '', k && k !== 'wait'); };
  UI.ended = (why, was) => { room(); const t = { nohost: 'Bu kodla otaq tapılmadı.', full: 'Otaq doludur: 4 nəfər oynayır.', closed: 'Moyka sahibi otağı bağladı. Öz moykanıza qayıtdınız.', gone: 'Əlaqə kəsildi. Öz moykanıza qayıtdınız.', error: 'Qoşulmaq alınmadı.' }[why] || ''; stat(t, true); if (was) UI.toast(t, 'r'); };
  function stat(t, err) { $('stat').textContent = t; $('stat').className = err ? 'err' : ''; }
  UI.pauseFromLock = () => { if ($('pan').hidden && $('dlg').hidden) menu(true); };
  function play() {
    Sfx.wake(); menu(false); $('hud').hidden = false;
    if (!Game.started) { Game.started = true; first(); }
    Game.paused = false; Game.lock();
  }
  function first() {
    const S = Game.cur(); if (Game.away) { const a = Game.away; UI.toast(`Siz yoxkən qazanc: +${a.tun + a.pas}₼`, 'g'); }
    if (S && S.bonus && !Game.guest()) setTimeout(() => UI.toast('Gündəlik bonus planşetdə sizi gözləyir', 'g'), 1500);
    if (Game.isNew) setTimeout(() => UI.toast('Sol divardakı rəfdən bağ şlanqını götürün', ''), 900);
  }
  $('go').onclick = play;
  $('snd').onclick = () => { Sfx.toggle(); menu(true); };
  $('qual').onclick = () => { Game.setQ((G.q + 1) % 3); menu(true); };
  $('help').onclick = () => { const h = $('how'); h.hidden = !h.hidden; $('help').setAttribute('aria-expanded', String(!h.hidden)); };
  $('sens').value = Game.sens; $('sens').oninput = e => Game.setSens(+e.target.value);
  $('reset').onclick = () => { dlg2('<h3>Hər şeyi sıfırdan başlayaq?</h3><p class="lead">Pul, alətlər, təmir və şöbələr silinəcək. Bunu geri qaytarmaq olmur.</p><div class="row"><button id="rNo">Yox</button><button id="rYes" class="pri">Sıfırla</button></div>', () => { $('rNo').onclick = () => { $('dlg').hidden = true; }; $('rYes').onclick = () => { $('dlg').hidden = true; if (N.on) N.leave(); Game.reset(); Game.isNew = true; menu(true); UI.toast('Yeni moyka', 'g'); }; }); };
  function dlg2(h, f) { $('dBody').innerHTML = h; $('dlg').hidden = false; f(); }
  $('nm').value = (() => { try { return localStorage.getItem('moyka-name') || ''; } catch (e) { return ''; } })();
  $('nm').onchange = () => { try { localStorage.setItem('moyka-name', $('nm').value.trim()); } catch (e) { /* bağlı */ } };
  $('bNew').onclick = () => { Sfx.wake(); N.create(who()); };
  $('bJoin').onclick = () => { Sfx.wake(); N.join($('code').value, who()); };
  $('code').onkeydown = e => { if (e.key === 'Enter') $('bJoin').click(); };
  $('copyL').onclick = () => { const u = location.href.split('#')[0].split('?')[0] + '?otaq=' + N.code; try { navigator.clipboard.writeText(u); UI.toast('Link kopyalandı', 'g'); } catch (e) { UI.toast('Kod: ' + N.code, ''); } };
  $('rLeave').onclick = () => { N.leave(); room(); stat(''); };
  $('bTab').innerHTML = ic('tab') + '<span>Planşet</span>'; $('bTab').onclick = () => UI.tablet(true);
  $('bMenu').innerHTML = ic('menu') + '<span>Menyu</span>'; $('bMenu').onclick = () => menu(true);
  $('dayb').onclick = () => UI.tablet(true, 'day');
  // toxunuş düymələri
  const hold = (id, dn, up) => { const b = $(id); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); Sfx.wake(); b.classList.add('dn'); try { b.setPointerCapture(e.pointerId); } catch (x) { /* köhnə */ } dn(); }); const u = () => { b.classList.remove('dn'); if (up) up(); }; b.addEventListener('pointerup', u); b.addEventListener('pointercancel', u); b.addEventListener('contextmenu', e => e.preventDefault()); };
  hold('bUse', () => { Game.inp.use = true; }, () => { Game.inp.use = false; });
  // böyük düyməni basılı saxlayıb barmağı sürüşdürmək nişanı çevirir
  { const b = $('bUse'); let px = null, py = 0; b.addEventListener('pointerdown', e => { px = e.clientX; py = e.clientY; }); b.addEventListener('pointermove', e => { if (px == null || !Game.inp.use) return; Game.look((e.clientX - px) * 2.4, (e.clientY - py) * 2.2); px = e.clientX; py = e.clientY; }); const s = () => { px = null; }; b.addEventListener('pointerup', s); b.addEventListener('pointercancel', s); }
  hold('bAct', () => Game.act());
  UI.key = e => {
    if (e.code === 'Escape') { if (!$('dlg').hidden) { close(); return true; } if (!$('pan').hidden) { UI.tablet(false); return true; } if (Game.started && $('menu').hidden) { menu(true); return true; } if (Game.started) { play(); return true; } return false; }
    if ((e.code === 'Tab' || e.code === 'KeyT') && Game.started && $('menu').hidden && $('dlg').hidden) { UI.tablet(); return true; }
    if (!$('dlg').hidden && e.code === 'Enter') { const y = $('hYes'); if (y) y.click(); return true; }
    return false;
  };

  /* ---------- başlanğıc ---------- */
  try {
    Game.boot(); $('ldB').style.width = '100%'; menu(true); setTimeout(() => { $('load').hidden = true; }, 200);
    const q = new URLSearchParams(location.search).get('otaq') || decodeURIComponent(location.hash.slice(1)); const code = String(q || '').replace(/^#/, '').toUpperCase();
    if (/^[A-Z0-9]{5}$/.test(code)) { $('code').value = code; const t0 = Date.now(), go = () => { let p = null; try { p = parent !== window && parent.TNTMe && parent.TNTMe(); } catch (e) { /* ayrıca */ } if (p || window.parent === window || Date.now() - t0 > 2500) N.join(code, who()); else setTimeout(go, 200); }; go(); }
    window.__moyka = { G, Game, MY };
  } catch (e) { console.error(e); $('load').querySelector('span').textContent = 'Oyun açılmadı. Cihazınız 3D qrafikanı (WebGL) dəstəkləmir və ya brauzer köhnədir.'; }
})();
