/* MOYKA — ekran: göstəricilər, iş düyməsi, mağaza, tapşırıqlar, menyu və dialoqlar. */
(function () {
  'use strict';
  const MY = window.MY, D = MY.D, Sim = MY.Sim, G = MY.G, N = MY.Net, Game = MY.Game, Sfx = Game.Sfx;
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fmt = n => Math.floor(n).toLocaleString('az').replace(/,/g, ' ');
  const ord = n => window.TNT && TNT.ord ? TNT.ord(n) : n + '-ci';
  const P = {
    shop: '<path d="M3 4h2l2.4 11h11L21 7H6.2"/><circle cx="9" cy="19.5" r="1.5"/><circle cx="17" cy="19.5" r="1.5"/>',
    task: '<path d="M9 6h11M9 12h11M9 18h11"/><path d="M3.5 6l1.5 1.5L7.5 5M3.5 12l1.5 1.5L7.5 11M3.5 18l1.5 1.5 2.5-2.5"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    water: '<path d="M12 3C8 9 6 12 6 15a6 6 0 0 0 12 0c0-3-2-6-6-12z"/>',
    foam: '<circle cx="8" cy="14" r="4"/><circle cx="15" cy="11" r="5"/><circle cx="16" cy="18" r="2.5"/><circle cx="7" cy="6" r="1.8"/>',
    brush: '<rect x="4" y="9" width="16" height="9" rx="3"/><path d="M8 9V6M12 9V5M16 9V6"/>',
    dry: '<path d="M3 9h11a3 3 0 1 0-3-3M3 14h15a3 3 0 1 1-3 3M3 19h7"/>',
    vac: '<path d="M5 20h6a3 3 0 0 0 0-6H8"/><path d="M8 14V4h3M13 4l6 3"/><circle cx="17" cy="18" r="2"/>',
    wax: '<circle cx="12" cy="13" r="7"/><path d="M12 6V3M9 13a3 3 0 0 1 3-3"/>',
    boots: '<path d="M7 3v10l-3 3v4h16v-3l-7-3V3z"/>',
    gloves: '<path d="M7 21V11L5 8l1-1 3 3V4h2v6V3h2v7V4h2v7l2-2 1 1-3 5v6z"/>',
    star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
    hand: '<path d="M8 12V5a1.5 1.5 0 0 1 3 0v6V3.5a1.5 1.5 0 0 1 3 0V11V5a1.5 1.5 0 0 1 3 0v9a7 7 0 0 1-7 7h-.5A6 6 0 0 1 5 18l-2-4a1.5 1.5 0 0 1 2.5-1.5L8 15"/>',
    bottle: '<path d="M10 2h4v3l2 3v12a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2V8l2-3z"/><path d="M8 12h8"/>',
    car: '<path d="M3 16v-4l2-5h14l2 5v4H3z"/><circle cx="7" cy="16.5" r="2"/><circle cx="17" cy="16.5" r="2"/>'
  };
  const ic = k => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${P[k] || P.hand}</svg>`;
  const UI = MY.UI = {};
  let panel = null, tab = 'fix', toastN = 0;

  /* ---------- göstəricilər ---------- */
  let lastMoney = -1;
  function hud() {
    const S = Game.cur(); if (!S) return; const b = S.br[S.cur], st = Sim.starsOf(b);
    $('site').textContent = D.SITES[b.site].name + (N.on && !N.host ? ` (${(N.seats[0] || {}).name || 'dostunuz'})` : '');
    $('stars').innerHTML = '★'.repeat(st) + '<i>' + '★'.repeat(5 - st) + '</i>';
    if (S.money !== lastMoney) { $('mv').textContent = fmt(S.money); if (lastMoney >= 0 && S.money > lastMoney) { const m = $('money'); m.classList.remove('up'); void m.offsetWidth; m.classList.add('up'); } lastMoney = S.money; }
    const sk = $('stock'); if (sk.dataset.v !== String(S.stock)) { sk.dataset.v = S.stock; sk.innerHTML = ic('bottle') + `<span>${S.stock}</span>`; } sk.classList.toggle('low', S.stock <= 3);
    const d = S.d, need = D.DAY_CARS, nx = D.SITES[S.br.length];
    $('dayT').innerHTML = d.ok ? `Bugünkü iş günü sayıldı ✓ · <b>${d.n}</b> iş günü` : `Bu gün: ${d.today}/${need} maşın · <b>${d.n}</b> iş günü`;
    $('dayF').style.width = Math.min(100, d.today / need * 100) + '%';
    $('bTask').classList.toggle('dot', !!(S.bonus && !(N.on && !N.host)) || (nx && S.d.n >= nx.days && S.money >= nx.cost && st >= nx.stars));
  }
  /* iş düyməsi: yaxındakı maşının mərhələsi */
  function act() {
    const me = Game.me, V = Game.view, b = $('act'); let txt = 'Maşına yaxınlaşın', icon = 'car', prog = 0;
    if (me.bay >= 0 && V && V.b[me.bay][2]) { const c = V.b[me.bay][2], st = c[6].split(','), s = st[Math.min(c[4], st.length - 1)]; txt = D.STAGES[s].name; icon = D.STAGES[s].tool; prog = c[5]; }
    else if (V && V.b.some(y => y[0] === 2)) { txt = 'Maşına toxunun və ya yaxınlaşın'; }
    else txt = 'Müştəri gözlənilir';
    const on = Game.inp.work && me.bay >= 0;
    b.classList.toggle('on', on); b.classList.toggle('off', me.bay < 0); b.classList.toggle('stk', Game.inp.sticky && me.bay >= 0);
    if (b.dataset.i !== icon) { b.dataset.i = icon; $('actI').innerHTML = ic(icon); }
    if ($('actT').textContent !== txt) $('actT').textContent = txt;
    $('actR').style.strokeDashoffset = 289 * (1 - prog);
  }
  /* 3D üzərində etiketlər: yuma yerləri və oyunçu adları */
  const tags = {};
  function tag(k, cls) { let e = tags[k]; if (!e) { e = tags[k] = document.createElement('div'); e.className = 'tag ' + cls; $('lbl').appendChild(e); } e.dataset.on = '1'; return e; }
  function labels() {
    Object.values(tags).forEach(e => { e.dataset.on = ''; });
    const V = Game.view;
    if (V && Game.started) V.b.forEach((y, i) => {
      if (y[0] !== 2 || !y[2]) return; const c = y[2], st = c[6].split(','), s = st[Math.min(c[4], st.length - 1)], C = D.CARS[c[1]], p = G.project(D.SLOTS[i], C.H + 1.25, 0); if (!p.ok) return;
      const e = tag('b' + i, 'bay'), ads = st.filter(x => D.STAGES[x].pay).map(x => D.STAGES[x].name).join(', ');
      const h = `${esc(D.STAGES[s].name)} <span class="ad">${c[4] + 1}/${st.length}</span><small>${esc(C.name)}${ads ? ' · ' + esc(ads) : ''}</small><i><u style="width:${c[5] * 100}%"></u></i><span class="pat${c[7] > 0.75 ? ' late' : ''}"><u style="width:${Math.max(0, 100 - c[7] * 100)}%"></u></span>`;
      if (e.dataset.h !== h) { e.dataset.h = h; e.innerHTML = h; } e.style.left = p.x + 'px'; e.style.top = p.y + 'px';
    });
    if (Game.workers && Game.started) Object.entries(Game.workers).forEach(([i, g]) => { const nm = g.userData.label; if (!nm || (!N.on && nm === 'Siz')) return; const p = G.project(g.position.x, 2.35, g.position.z); if (!p.ok) return; const e = tag('p' + i, 'pl' + (nm === 'Siz' ? ' me' : '')); if (e.textContent !== nm) e.textContent = nm; e.style.left = p.x + 'px'; e.style.top = p.y + 'px'; });
    Object.values(tags).forEach(e => { e.hidden = !e.dataset.on; });
  }
  const pops = [];
  UI.pop = (x, y, z, t, sub) => { const e = document.createElement('div'); e.className = 'pop'; e.innerHTML = esc(t) + (sub ? `<small>${esc(sub)}</small>` : ''); $('pops').appendChild(e); pops.push({ e, x, y, z, l: 1.4 }); };
  UI.frame = dt => {
    if (!Game.started) return; hud(); act(); labels();
    for (let i = pops.length - 1; i >= 0; i--) { const p = pops[i]; p.l -= dt; const s = G.project(p.x, p.y, p.z); p.e.style.left = s.x + 'px'; p.e.style.top = s.y + 'px'; if (p.l <= 0) { p.e.remove(); pops.splice(i, 1); } }
    if (panel && (panelT += dt) > 0.5) { panelT = 0; draw(); }
  };
  let panelT = 0;
  UI.toast = (t, kind) => { const e = document.createElement('div'); e.className = 'toast' + (kind ? ' ' + kind : ''); e.textContent = t; const box = $('toasts'); box.appendChild(e); while (box.children.length > 3) box.firstChild.remove(); setTimeout(() => e.remove(), 3600); };
  UI.stick = (x, y, dx, dy) => { const s = $('stick'); if (x == null) { s.hidden = true; return; } s.hidden = false; s.style.left = x + 'px'; s.style.top = y + 'px'; s.firstElementChild.style.transform = `translate(${dx}px,${dy}px)`; };

  /* ---------- panel: mağaza və tapşırıqlar ---------- */
  const TABS = [['fix', 'Təmir'], ['tool', 'Alətlər'], ['exp', 'Genişlənmə'], ['sup', 'Şampun'], ['deco', 'Bəzək'], ['br', 'Şöbələr']];
  function open(which, t) { panel = which; if (t) tab = t; $('pan').hidden = false; Sfx.play('click'); draw(true); }
  function close() { panel = null; $('pan').hidden = true; }
  UI.close = close;
  let lastSig = '';
  function draw(force) {
    const S = Game.cur(); if (!S || !panel) return;
    const sig = JSON.stringify([panel, tab, S.money, S.stock, S.br.length, S.cur, S.tools, S.br[S.cur], S.d, S.tasks, S.bonus, S.auto]); if (!force && sig === lastSig) return; lastSig = sig;
    const guest = N.on && !N.host;
    if (panel === 'shop') {
      const all = Sim.catalog(S), can = c => all.some(x => x.cat === c && !x.done && !x.lock && x.cost <= S.money && x.cost > 0);
      $('tabs').innerHTML = TABS.map(([k, n]) => `<button role="tab" data-t="${k}" aria-selected="${k === tab}" class="${can(k) && k !== tab ? 'dot' : ''}">${n}</button>`).join('');
      $('pTop').innerHTML = `Pul: <b>${fmt(S.money)}₼</b>${guest ? ' · Dostunuzun moykasıdır, alınan şey onun moykasına gedir' : ''}`;
      const list = all.filter(x => x.cat === tab || (tab === 'deco' && x.cat === 'deco'));
      $('pBody').innerHTML = list.map(x => {
        const btn = x.cat === 'br' && x.done ? (x.here ? '<button disabled>Buradasınız</button>' : `<button data-b="${x.id}">Keç</button>`)
          : x.done ? '<button disabled>✓ Alınıb</button>'
          : `<button data-b="${x.id}" ${x.lock || S.money < x.cost ? 'disabled' : ''}>${fmt(x.cost)}₼</button>`;
        const lv = x.cat === 'tool' ? `<div class="lvl">${Array.from({ length: x.max }, (_, i) => `<i class="${i < x.lvl - (D.TOOLS[x.id.slice(5)].opt ? 0 : 1) ? 'on' : ''}"></i>`).join('')}</div>` : '';
        const cur = x.cat === 'tool' ? `<span class="cur">${x.cur ? 'İndi: ' + esc(x.cur) : 'Hələ yoxdur'}</span>` : '';
        return `<div class="it${x.done ? ' done' : ''}${x.here ? ' here' : ''}"><h3>${x.color != null ? `<i class="sw" style="background:#${x.color.toString(16).padStart(6, '0')}"></i>` : ''}${x.cat === 'tool' ? ic(x.icon) + ' ' : ''}${esc(x.name)}${x.pr && !x.done ? ` <small style="color:var(--gold)">+${x.pr} ulduz xalı</small>` : ''}</h3>${cur}<p>${esc(x.desc)}</p>${x.lock && !x.done ? `<p class="lk">${esc(x.lock)}</p>` : ''}${lv}${btn}</div>`;
      }).join('');
    } else {
      $('tabs').innerHTML = '<button role="tab" aria-selected="true">Tapşırıqlar və şöbələr</button>';
      const b = S.br[S.cur], st = Sim.starsOf(b), pr = Sim.prestige(b), nx = D.SITES[S.br.length], nextStar = D.STAR_AT[st];
      $('pTop').innerHTML = ''; let h = '';
      if (S.bonus && !guest) h += `<div class="box"><h3>Gündəlik bonus: ${ord(S.streak)} gün ardıcıl</h3><p>Hər gün gəlsəniz, bonus böyüyür.</p><button class="bigb" data-claim>+${S.bonus}₼ götür</button></div>`;
      h += `<div class="box"><h3>İş günləri: ${S.d.n}</h3><p>Bir gündə ${D.DAY_CARS} maşın yuyanda o gün iş günü sayılır. Gündə ən çox 1 iş günü yazılır.</p><div class="bar"><u style="width:${Math.min(100, S.d.today / D.DAY_CARS * 100)}%"></u></div><p style="margin-top:4px">Bu gün: ${S.d.today}/${D.DAY_CARS} maşın${S.d.ok ? ' ✓' : ''}</p></div>`;
      if (nx) {
        const y = (ok, t, v) => `<span class="${ok ? 'y' : 'n'}">${ok ? '✓' : '○'} ${t}<b>${v}</b></span>`;
        h += `<div class="box"><h3>Növbəti şöbə: ${esc(nx.name)}</h3><p>Açılmış şöbə siz başqa yerdə olanda da qazandırır, alətləriniz də ora keçir.</p><div class="req">${y(S.d.n >= nx.days, 'İş günü', ` ${S.d.n}/${nx.days}`)}${y(st >= nx.stars, 'Bu moykada ulduz', ` ${st}/${nx.stars}`)}${y(S.money >= nx.cost, 'Pul', ` ${fmt(S.money)}/${fmt(nx.cost)}₼`)}</div>${S.d.n >= nx.days && st >= nx.stars && S.money >= nx.cost ? `<button class="bigb" data-b="br:${S.br.length}">Şöbəni aç: ${fmt(nx.cost)}₼</button>` : ''}</div>`;
      } else h += '<div class="box"><h3>Bütün şöbələr açılıb</h3><p>Moyka şəbəkəniz tamamdır. Hər şöbəni 5 ulduza çatdırın.</p></div>';
      h += `<div class="box"><h3>Ulduz: ${st}/5</h3><p>${st < 5 ? `Növbəti ulduz üçün ${nextStar - pr} xal lazımdır. Xal təmir, genişlənmə və bəzəklərdən gəlir.` : 'Maksimum ulduz.'} Ulduz artanda müştəri çox gəlir, bahalı maşınlar gəlir, hər yuma baha olur.</p></div>`;
      h += '<h3 style="margin:4px 2px 0;font-size:15px">Bugünkü tapşırıqlar</h3>' + S.tasks.map(t => { const d = D.TASKS.find(x => x.k === t.k); return `<div class="task${t.done ? ' ok' : ''}"><b>${t.done ? '✓ ' : ''}${esc(d.t(t.n))}</b><em>+${t.rew}₼</em><div class="bar"><u style="width:${t.got / t.n * 100}%"></u></div></div>`; }).join('');
      h += `<div class="stats"><div><b>${fmt(S.washed)}</b>yuyulan maşın</div><div><b>${fmt(S.earned)}₼</b>ümumi qazanc</div><div><b>${fmt(S.tips)}</b>bəxşiş</div><div><b>${S.br.length}</b>şöbə</div></div>`;
      $('pBody').innerHTML = h;
    }
  }
  $('pBody').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.b) { Sfx.wake(); Game.buy(b.dataset.b); } else if (b.hasAttribute('data-claim')) Game.claim(); draw(true); };
  $('tabs').onclick = e => { const b = e.target.closest('[data-t]'); if (b) { tab = b.dataset.t; Sfx.play('click'); draw(true); } };
  $('pX').onclick = close;
  UI.bought = (r, mine) => {
    if (!r.ok) { Sfx.play('no'); UI.toast(r.msg, 'bad'); return; }
    Sfx.play('buy'); if (mine) UI.toast(r.msg + (r.msg.endsWith('!') ? '' : ' ✓'), 'good'); draw(true);
    if (/şöbəsi açıldı/.test(r.msg)) close(), dlg(`<h2>${esc(r.msg)}</h2><p class="lead">Yeni həyət sizi gözləyir: yenə köhnə və dağınıqdır, amma alətləriniz sizinlədir. Köhnə moyka isə siz burada olanda da qazandırır.</p><button class="pri" data-x>Başlayaq</button>`);
  };
  UI.key = k => { if (!Game.started) return; if (k === 'b') panel === 'shop' ? close() : open('shop'); if (k === 'm') menu(true); };

  /* ---------- dialoq ---------- */
  function dlg(h) { $('dBody').innerHTML = h; $('dlg').hidden = false; const b = $('dBody').querySelector('[data-x]'); if (b) b.focus(); }
  function shut() { $('dlg').hidden = true; }
  $('dBody').onclick = e => { const b = e.target.closest('button'); if (!b) return; Sfx.wake(); if (b.hasAttribute('data-help')) return help(); if (b.hasAttribute('data-claim')) Game.claim(); shut(); };
  function help() {
    dlg(`<h2>Necə oynanılır</h2><ul class="help">
      <li><b>Maşın yuyun:</b> maşına yaxınlaşın və iş düyməsini basıb saxlayın. Bir dəfə qısa toxunsanız, maşın bitənə qədər özünüz işləyirsiniz. Maşına toxunsanız, işçiniz yanına gedib işə başlayır.</li>
      <li><b>Mərhələlər:</b> yaxalama, köpük, ovma, durulama, qurutma. Alət özü seçilir. Tozsoran və mum alsanız, müştərilər əlavə xidmət də istəyəcək.</li>
      <li><b>Tez yuyun:</b> müştəri gözləyə bilmirsə, gedir. Tez yuyulan maşına bəxşiş verilir.</li>
      <li><b>Təmir edin:</b> zibili daşıyın, damı, divarları, döşəməni düzəldin. Hər təmir ulduz xalı verir. Ulduz artanda müştəri çox gəlir və daha çox ödəyir.</li>
      <li><b>Alətlər:</b> vedrədən Karçerə, əskidən fırlanan fırçaya. Hər alət işi sürətləndirir.</li>
      <li><b>Şöbə açın:</b> bir gündə ${D.DAY_CARS} maşın yuyanda iş günü sayılır. İlk şöbə üçün 3 iş günü, ulduz və pul lazımdır. Ən tezi 3-cü gün açılır.</li>
      <li><b>Dostlarla:</b> menyuda "Dostları öz moykama çağır" düyməsini basın, kodu və ya linki göndərin. 4 nəfərədək bir moykada işləyirsiniz, qazanc ortaqdır.</li>
      <li><b>İdarə:</b> kompüterdə W A S D və ya oxlar, iş üçün Boşluq. B — mağaza. Telefonda ekranı sürüşdürün və ya toxunun.</li>
    </ul><button class="pri" data-x>Aydındır</button>`);
  }
  UI.workday = n => { Sfx.play('star'); const S = Game.cur(), nx = S && D.SITES[S.br.length]; UI.toast(`Bugünkü iş günü sayıldı: cəmi ${n} iş günü${nx && n < nx.days ? `. ${nx.name} şöbəsinə ${nx.days - n} gün qalıb` : ''}`, 'good'); };
  UI.newDay = () => { if (Game.started && Game.cur() && Game.cur().bonus && !(N.on && !N.host)) UI.toast('Yeni gün başladı: gündəlik bonus və yeni tapşırıqlar var', 'good'); };
  function gifts() {
    if (N.on && !N.host) return; const a = Game.away, S = Game.cur(); Game.away = null;
    if (Game.isNew) { Game.isNew = false; dlg(`<h2>Moykanız hazırdır… demək olar</h2><p class="lead">Köhnə, dağınıq bir həyət aldınız: dam deşikdir, lampalar sınıb, hər yer zibildir. Əlinizdə vedrə və əski var. İlk müştərilər artıq gəlir!</p><p class="lead">Maşını yuyun, qazandığınız pulla moykanı təmir edin, alətləri yeniləyin, sonra şöbə açın.</p><button class="pri" data-x>İşə başla</button><button data-help>Necə oynanılır</button>`); return; }
    let h = '';
    if (a) { const hr = a.sec / 3600; h += `<p class="lead">Siz olmayanda (${hr >= 1 ? Math.floor(hr) + ' saat' : Math.round(a.sec / 60) + ' dəqiqə'}) ${a.tun ? `avtomat tunel <b>${fmt(a.tun)}₼</b>` : ''}${a.tun && a.pas ? ', ' : ''}${a.pas ? `şöbələriniz <b>${fmt(a.pas)}₼</b>` : ''} qazandı.</p>`; }
    if (S.bonus) h += `<p class="lead">Gündəlik bonus: ${ord(S.streak)} gün ardıcıl.</p><button class="pri" data-claim>+${S.bonus}₼ götür</button>`;
    if (h) dlg(`<h2>Xoş gəldiniz</h2>${h}${S.bonus ? '' : '<button class="pri" data-x>Davam et</button>'}`);
  }

  /* ---------- menyu və otaq ---------- */
  function menu(show) { $('menu').hidden = !show; $('hud').hidden = show || !Game.started; if (show) { close(); texts(); room(false); } }
  UI.menu = menu;
  function texts() {
    const S = Game.cur(), st = S ? Sim.starsOf(S.br[S.cur]) : 1;
    $('lead').textContent = N.on && !N.host ? 'Dostunuzun moykasındasınız. Qazanc onun moykasına gedir.' : Game.started ? `${S.br.length} şöbə · ${st} ulduz · ${fmt(S.money)}₼` : (S && S.washed ? `Moykanız sizi gözləyir: ${fmt(S.washed)} maşın yuyulub, ${S.br.length} şöbə.` : 'Köhnə, dağınıq moykadan başlayın, onu şəhərin ən yaxşı moyka şəbəkəsinə çevirin.');
    $('go').textContent = Game.waitW ? 'Dostunuzun moykası yüklənir…' : Game.started ? 'Davam et' : (S && S.washed ? 'Davam et' : 'Başla');
    $('snd').textContent = Sfx.on ? 'Səs: açıq' : 'Səs: bağlı'; $('qual').textContent = 'Qrafika: ' + ['aşağı', 'orta', 'yüksək'][G.q];
  }
  function room() {
    $('roomBox').hidden = !N.on; $('setup').hidden = N.on;
    if (N.on) { $('codeBig').textContent = N.code; $('seats').innerHTML = [0, 1, 2, 3].map(i => { const s = N.seats[i]; return `<li class="${s ? '' : 'e'}"><i style="background:#${G.seatColor(i).toString(16).padStart(6, '0')}"></i>${s ? esc(s.name) + (i === N.me ? ' (siz)' : i === 0 ? ' (sahib)' : '') : 'Boş yer'}</li>`; }).join(''); }
    texts();
  }
  UI.room = fresh => { room(); if (fresh && N.on && !N.host) $('stat').textContent = 'Qoşuldunuz! Dostunuzun moykası yüklənir…'; if (!N.on) $('stat').textContent = $('stat').textContent; if (!Game.waitW && N.on && !N.host && fresh === false && !$('menu').hidden) $('stat').textContent = 'Dostunuzun moykasına qoşuldunuz. Davam edin.'; };
  UI.status = s => { $('stat').textContent = { wait: 'Qoşulur…', nolib: 'Onlayn əlaqə yüklənmədi. İnterneti yoxlayın.', error: 'Əlaqə alınmadı. Yenidən cəhd edin.', badcode: 'Otaq kodu 5 hərf və ya rəqəmdir.', '': '' }[s] ?? ''; };
  UI.seat = (what, name) => { if (what === 'joined') UI.toast(`${name} moykaya gəldi`, 'good'); else if (what === 'left') UI.toast(`${name} çıxdı`); else if (what === 'lost') UI.toast(`${name} ilə əlaqə kəsildi`, 'bad'); else if (what === 'again') UI.toast('Əlaqə bərpa olunur…'); room(); };
  UI.ended = (why, was) => { room(); const t = { nohost: 'Bu kodla otaq tapılmadı.', full: 'Otaq doludur: 4 nəfər oynayır.', closed: 'Moyka sahibi otağı bağladı. Öz moykanıza qayıtdınız.', gone: 'Əlaqə kəsildi. Öz moykanıza qayıtdınız.', error: 'Əlaqə alınmadı. Yenidən cəhd edin.' }[why] || ''; $('stat').textContent = t; if (was && Game.started && t) UI.toast(t, 'bad'); };

  /* ---------- qurulma ---------- */
  $('bShop').innerHTML = ic('shop') + '<span>Mağaza</span>'; $('bTask').innerHTML = ic('task') + '<span>Tapşırıq</span>'; $('bMenu').innerHTML = ic('menu') + '<span>Menyu</span>';
  $('bShop').onclick = () => panel === 'shop' ? close() : open('shop'); $('bTask').onclick = () => panel === 'task' ? close() : open('task'); $('bMenu').onclick = () => { Sfx.play('click'); menu(true); };
  $('dayb').onclick = () => open('task');
  const a = $('act');
  a.addEventListener('pointerdown', e => { e.preventDefault(); try { a.setPointerCapture(e.pointerId); } catch (x) { /* köhnə brauzer */ } Game.press(true); });
  ['pointerup', 'pointercancel'].forEach(t => a.addEventListener(t, () => Game.press(false)));
  addEventListener('contextmenu', e => { if (e.target.tagName !== 'INPUT') e.preventDefault(); });
  addEventListener('keydown', e => { if (e.key === 'Escape') { if (!$('dlg').hidden) return shut(); if (panel) return close(); if (Game.started) menu($('menu').hidden); } });
  function go() { if (Game.waitW) return; Sfx.wake(); Game.started = true; menu(false); Game.camOk = false; gifts(); }
  $('go').onclick = go; $('snd').onclick = () => { Sfx.wake(); Sfx.toggle(); texts(); }; $('qual').onclick = () => { Game.setQ((G.q + 1) % 3); texts(); }; $('help').onclick = help;
  const nm = $('nm');
  try { let n = localStorage.getItem('moyka-name') || ''; if (!n) { const me = parent !== window && parent.TNTMe && parent.TNTMe(); if (me && me.nick) n = me.nick; } nm.value = n; } catch (e) { /* bağlı */ }
  const who = () => { const n = nm.value.trim(); try { if (n) localStorage.setItem('moyka-name', n); } catch (e) { /* bağlı */ } return n; };
  $('bNew').onclick = () => { Sfx.wake(); N.create(who()); }; $('bJoin').onclick = () => { Sfx.wake(); N.join($('code').value, who()); }; $('code').onkeydown = e => { if (e.key === 'Enter') $('bJoin').click(); };
  $('rLeave').onclick = () => { Game.leave(); $('stat').textContent = 'Otaqdan çıxdınız. Öz moykanızdasınız.'; texts(); };
  $('copyL').onclick = async () => { let b = location.href; try { b = parent.location.href; } catch (e) { /* başqa ünvan */ } const u = b.split('#')[0].split('?')[0].replace(/moyka\/(index\.html)?$/, '') + '#/oyna/moyka/' + encodeURIComponent('#' + N.code); try { await navigator.clipboard.writeText(u); $('stat').textContent = 'Link kopyalandı. Dostunuza göndərin.'; } catch (e) { $('stat').textContent = 'Kopyalamaq olmadı. Kodu deyin: ' + N.code; } };
  // dostunuzun moykası yüklənəndə menyu özü bağlanır
  const waitLoop = setInterval(() => { if (Game.started) return; texts(); }, 500);
  Game.boot(); $('load').hidden = true; menu(true);
  const h = decodeURIComponent(location.hash.slice(1)); if (/^[A-Za-z0-9]{5}$/.test(h)) { $('code').value = h.toUpperCase(); N.join(h, who()); }
  void waitLoop;
})();
