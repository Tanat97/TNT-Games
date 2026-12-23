/* TNT Games — admin panel: analitika, istifadəçilər, məzmun redaktoru (sürüşdür-yapışdır).
   Yalnız admins/{uid} sənədi olan hesablar görür; Firestore qaydaları da bunu yoxlayır. */
'use strict';
(function () {
  let aTab = 'stats', period = 30, uSort = 'time', uQ = '', cache = null, draft = null, dirty = false;

  /* ---------- köməkçilər ---------- */
  const DAY = 864e5;
  const fmt = sec => { sec = Math.round(sec || 0); const m = Math.round(sec / 60); if (m < 60) return (sec && m === 0 ? '<1' : m) + ' dəq'; const h = Math.floor(m / 60); return h + ' saat ' + (m % 60 ? (m % 60) + ' dəq' : ''); };
  const num = n => (n || 0).toLocaleString('az');
  const ms = t => t ? (t.toMillis ? t.toMillis() : +t) : 0;
  const dkey = d => d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  const dlabel = d => d.getDate() + '.' + String(d.getMonth() + 1).padStart(2, '0');
  const ago = t => { if (!t) return '—'; const s = (Date.now() - t) / 1000; if (s < 150) return '<span class="online">onlayn</span>'; if (s < 3600) return Math.round(s / 60) + ' dəq əvvəl'; if (s < DAY / 1000) return Math.round(s / 3600) + ' saat əvvəl'; return Math.round(s / 86400) + ' gün əvvəl'; };
  const ut = (u, g) => { const t = (u.time && u.time[g]) || {}; return { solo: t.solo || 0, online: t.online || 0, n: t.n || 0, sec: (t.solo || 0) + (t.online || 0) }; };
  function utot(u) { const r = { solo: 0, online: 0, n: 0, sec: 0, top: null, topSec: 0 }; ALL.forEach(g => { const t = ut(u, g); r.solo += t.solo; r.online += t.online; r.n += t.n; r.sec += t.sec; if (t.sec > r.topSec) { r.topSec = t.sec; r.top = g; } }); return r; }
  const pref = t => !t.sec ? '<span class="muted">—</span>' : t.online > t.solo ? '<span class="pill or">Dostlarla</span>' : '<span class="pill bl">Tək</span>';
  const gname = g => G[g] ? G[g].name : g;

  /* ---------- məlumat ---------- */
  async function load(force) {
    if (cache && !force && Date.now() - cache.at < 60000) return cache;
    const since = new Date(Date.now() - 90 * DAY);
    const [us, ps, pv] = await Promise.all([
      db.collection('users').get(),
      db.collection('plays').where('start', '>=', since).orderBy('start', 'desc').limit(8000).get(),
      db.collection('priv').get().catch(() => null)
    ]);
    const priv = {}; if (pv) pv.docs.forEach(d => priv[d.id] = d.data());
    const users = us.docs.map(d => Object.assign({ uid: d.id }, d.data({ serverTimestamps: 'estimate' }), { email: (priv[d.id] || {}).email || '' }));
    users.forEach(u => people[u.uid] = u);
    const plays = ps.docs.map(d => { const x = d.data({ serverTimestamps: 'estimate' }); return Object.assign({ id: d.id }, x, { st: ms(x.start) || Date.now() }); });
    cache = { users, plays, at: Date.now() };
    return cache;
  }

  /* ---------- görünüş ---------- */
  window.vAdmin = async function (el) {
    if (!me) { el.innerHTML = needLogin('Admin paneli'); return; }
    if (!isAdmin) { el.innerHTML = '<div class="panel empty">' + ico.lock + '<h2>Bu bölmə yalnız admin üçündür</h2><p>Hesabınızın admin icazəsi yoxdur.</p></div>'; return; }
    el.innerHTML = `<div class="adm"><div class="sec"><h2>⚙ Admin paneli</h2><button class="btn ghost xs" id="admRef">↻ Yenilə</button></div>
      <div class="tabs adm-tabs">${[['stats', '📊 Analitika'], ['users', '👥 İstifadəçilər'], ['content', '✏️ Məzmun'], ['net', '🌐 Onlayn əlaqə']].map(([k, n]) => `<button data-atab="${k}" class="${aTab === k ? 'on' : ''}">${n}</button>`).join('')}</div>
      <div id="admV"><div class="panel empty">Yüklənir…</div></div></div>`;
    $('#admRef').onclick = () => { cache = null; draw(); };
    el.querySelectorAll('[data-atab]').forEach(b => b.onclick = () => {
      if (aTab === 'content' && dirty && !confirm('Yadda saxlanmamış dəyişikliklər itəcək. Davam edilsin?')) return;
      if (aTab === 'content') { draft = null; dirty = false; }
      aTab = b.dataset.atab; el.querySelectorAll('[data-atab]').forEach(x => x.classList.toggle('on', x === b)); draw();
    });
    draw();
  };
  async function draw() {
    const v = $('#admV'); if (!v) return;
    try {
      if (aTab === 'content') return drawContent(v);
      if (aTab === 'net') return drawNet(v);
      const d = await load();
      if (aTab === 'stats') drawStats(v, d); else drawUsers(v, d);
    } catch (e) { console.error(e); v.innerHTML = `<div class="panel empty">Xəta: ${esc(errText(e))}<p class="muted">Firestore qaydalarında admin icazəsini yoxlayın.</p></div>`; }
  }

  /* ---------- 🌐 Onlayn əlaqə: ötürücü server ---------- */
  /* İki uc arasında yalnız ötürücü ilə real mesaj göndərir. Uğurda millisaniyə qaytarır */
  async function testTurn(servers) {
    const c = { iceServers: servers, iceTransportPolicy: 'relay' }, A = new RTCPeerConnection(c), B = new RTCPeerConnection(c), t0 = performance.now();
    try {
      A.onicecandidate = e => e.candidate && B.addIceCandidate(e.candidate).catch(() => {}); B.onicecandidate = e => e.candidate && A.addIceCandidate(e.candidate).catch(() => {});
      const ch = A.createDataChannel('t'); ch.onopen = () => ch.send('1');
      const got = new Promise((ok, no) => { B.ondatachannel = e => { e.channel.onmessage = () => ok(); }; setTimeout(() => no(new Error('Ötürücü server cavab vermədi. Məlumatı düzgün köçürdüyünüzü yoxlayın.')), 15000); });
      await A.setLocalDescription(await A.createOffer()); await B.setRemoteDescription(A.localDescription);
      await B.setLocalDescription(await B.createAnswer()); await A.setRemoteDescription(B.localDescription);
      await got; return Math.round(performance.now() - t0);
    } finally { A.close(); B.close(); }
  }
  async function drawNet(v) {
    const d = await db.doc('config/turn').get(), text = d.exists ? d.data().text || '' : '';
    v.innerHTML = `<div class="panel"><h3>Ötürücü server (TURN)</h3>
      <p>Oyunçular fərqli şəbəkələrdə olanda (məsələn, biri mobil internetdə, digəri evdə) onlayn oyun və səsli söhbət bu server üzərindən qoşulur.</p>
      <p><b>Vəziyyət:</b> <span id="nSt">${text ? 'qoşulub' : 'qoşulmayıb'}</span></p>
      <label class="fld">Xidmətin verdiyi məlumatı bura yapışdırın<textarea id="nTx" rows="7" style="display:block;width:100%;margin-top:6px;padding:10px;border:1.5px solid var(--line);border-radius:12px;background:var(--bg);color:var(--ink);font:14px/1.5 monospace" spellcheck="false" autocomplete="off" placeholder="API linki, yaxud server ünvanı, username və password">${esc(text)}</textarea></label>
      <p class="muted small">Pulsuz hesab: <a href="https://www.metered.ca/tools/openrelay/" target="_blank" rel="noopener">Metered Open Relay</a> və ya <a href="https://www.expressturn.com/" target="_blank" rel="noopener">ExpressTURN</a>.</p>
      <p class="muted small">Bu məlumat oyunçuların brauzerinə göndərilir, ona görə yalnız ötürücü xidmətin məlumatını yazın, öz şifrənizi yox.</p>
      <div class="row"><button class="btn" id="nGo">Yoxla və yadda saxla</button> ${text ? '<button class="btn ghost" id="nDel">Sil</button>' : ''}</div></div>`;
    const st = (t, bad) => { $('#nSt').textContent = t; $('#nSt').style.color = bad ? '#c81e4f' : ''; };
    $('#nGo').onclick = async () => {
      const b = $('#nGo'), tx = $('#nTx').value.trim(); b.disabled = true; st('yoxlanılır…');
      try {
        const s = await parseTurn(tx); if (!s.length) throw new Error('Server ünvanı, username və ya password tapılmadı.');
        const ms = await testTurn(s); await db.doc('config/turn').set({ text: tx, updated: FV.serverTimestamp() });
        window.TNT_TURN = s; localStorage.setItem('tnt.turn', JSON.stringify(s)); st(`işləyir və yadda saxlandı (${ms} ms)`); toast('Ötürücü server qoşuldu', 'Oyunçular səhifəni yeniləyəndə tətbiq olunacaq.');
      } catch (e) { st(e.message || errText(e), true); }
      b.disabled = false;
    };
    if ($('#nDel')) $('#nDel').onclick = async () => { if (!confirm('Ötürücü server silinsin? Fərqli şəbəkələrdəki oyunçular qoşula bilməyəcək.')) return; await db.doc('config/turn').delete(); window.TNT_TURN = []; localStorage.removeItem('tnt.turn'); drawNet(v); };
  }

  /* ---------- qrafik parçaları ---------- */
  function columns(items, opts) {
    // items: [{label, v, tip}] — dikey sütunlar, sıfırdan başlayır
    const max = Math.max(1, ...items.map(x => x.v));
    const every = Math.ceil(items.length / (opts.labels || 10));
    return `<div class="cols" style="--h:${opts.h || 170}px"><div class="cmax muted small">${esc(opts.fmtMax ? opts.fmtMax(max) : max)}</div>
      <div class="cbars">${items.map((x, i) => `<div class="cb" data-tip="${esc(x.tip)}"><i style="height:${x.v ? Math.max(2, x.v / max * 100) : 0}%"></i><span>${i % every === 0 ? esc(x.label) : ''}</span></div>`).join('')}</div></div>`;
  }
  function hbars(rows, legend) {
    // rows: [{name, a (tək), b (dostlarla), right, tip}] — üfüqi yığılmış zolaqlar
    const max = Math.max(1, ...rows.map(r => r.a + r.b));
    return (legend ? `<div class="legend"><span><i class="sw bl"></i>Tək (bot / bir cihaz)</span><span><i class="sw or"></i>Dostlarla (onlayn)</span></div>` : '') +
      `<div class="hb">${rows.map(r => `<div class="hr" data-tip="${esc(r.tip)}"><div class="hn">${esc(r.name)}</div>
        <div class="ht"><i class="bl" style="width:${r.a / max * 100}%"></i>${r.b ? `<i class="or" style="width:${r.b / max * 100}%"></i>` : ''}</div><div class="hv">${r.right}</div></div>`).join('')}</div>`;
  }
  const kpi = (v, l, sub) => `<div class="kpi panel"><b>${v}</b><span>${l}</span>${sub ? `<small class="muted">${sub}</small>` : ''}</div>`;

  /* ---------- 📊 Analitika ---------- */
  function drawStats(v, d) {
    const now = Date.now(), from = now - period * DAY, users = d.users, plays = d.plays.filter(p => p.st >= from);
    // ümumi (bütün dövr) — istifadəçi sənədlərindəki toplu vaxt
    const life = {}; ALL.forEach(g => life[g] = { solo: 0, online: 0, n: 0, players: 0, played: 0, wins: 0 });
    users.forEach(u => ALL.forEach(g => { const t = ut(u, g), s = stat(u, g); const L = life[g]; L.solo += t.solo; L.online += t.online; L.n += t.n; L.played += s.played; L.wins += s.wins; if (t.sec || s.played) L.players++; }));
    // seçilmiş dövr — seanslardan
    const per = {}; ALL.forEach(g => per[g] = { solo: 0, online: 0, n: 0, uids: new Set() });
    plays.forEach(p => { const P = per[p.g]; if (!P) return; P.solo += p.solo || 0; P.online += p.online || 0; P.n++; P.uids.add(p.uid); });
    const pSec = plays.reduce((a, p) => a + (p.sec || 0), 0), pSolo = plays.reduce((a, p) => a + (p.solo || 0), 0), pOn = pSec - pSolo;
    const lifeSec = ALL.reduce((a, g) => a + life[g].solo + life[g].online, 0);
    const activeUsers = new Set(plays.map(p => p.uid)).size;
    const online = users.filter(u => now - ms(u.lastSeen) < 150000).length, today = users.filter(u => now - ms(u.lastSeen) < DAY).length;
    const newU = users.filter(u => ms(u.created) >= from).length, finished = ALL.reduce((a, g) => a + life[g].played, 0);

    // günlər
    const days = []; for (let i = period - 1; i >= 0; i--) { const dt = new Date(now - i * DAY); days.push({ k: dkey(dt), d: dt, sec: 0, n: 0, reg: 0 }); }
    const di = {}; days.forEach((x, i) => di[x.k] = i);
    plays.forEach(p => { const i = di[dkey(new Date(p.st))]; if (i !== undefined) { days[i].sec += p.sec || 0; days[i].n++; } });
    users.forEach(u => { const c = ms(u.created); if (c >= from) { const i = di[dkey(new Date(c))]; if (i !== undefined) days[i].reg++; } });
    // saatlar
    const hours = Array.from({ length: 24 }, (_, h) => ({ h, sec: 0 }));
    plays.forEach(p => { hours[new Date(p.st).getHours()].sec += p.sec || 0; });
    // reytinqlər
    const byGameLife = ORDER.map(g => ({ g, ...life[g], sec: life[g].solo + life[g].online })).sort((a, b) => b.sec - a.sec || b.played - a.played);
    const tops = users.map(u => ({ u, t: utot(u), p: totals(u) }));
    const topTime = tops.filter(x => x.t.sec).sort((a, b) => b.t.sec - a.t.sec).slice(0, 5);
    const topPlayed = tops.filter(x => x.p.played).sort((a, b) => b.p.played - a.p.played || b.p.wins - a.p.wins).slice(0, 5);
    const topPeriod = Object.entries(plays.reduce((a, p) => (a[p.uid] = (a[p.uid] || 0) + (p.sec || 0), a), {})).sort((a, b) => b[1] - a[1]).slice(0, 5);
    const peak = hours.reduce((a, b) => b.sec > a.sec ? b : a, hours[0]);
    const urow = (u, right, sub, i) => `<div class="trow" data-uinfo="${u.uid}"><span class="tpos">${i + 1}</span>${avatar(u, 'sm')}<div class="tn"><b>${esc(fullName(u))}</b><span class="muted small">@${esc(u.nick)}${sub ? ' · ' + sub : ''}</span></div><b class="tv">${right}</b></div>`;

    v.innerHTML = `
      <div class="filters"><span class="muted small">Dövr:</span>${[7, 30, 90].map(p => `<button class="chip${period === p ? ' on' : ''}" data-per="${p}">Son ${p} gün</button>`).join('')}
        <span class="muted small hide-sm" style="margin-left:auto">Yeniləndi: ${new Date(d.at).toLocaleTimeString('az')}</span></div>
      <div class="kpis">
        ${kpi(num(users.length), 'Qeydiyyatlı oyunçu', `+${newU} son ${period} gündə`)}
        ${kpi(num(online), 'İndi onlayn', `${today} nəfər son 24 saatda`)}
        ${kpi(fmt(pSec), `Oyun vaxtı (${period} gün)`, `Ümumi: ${fmt(lifeSec)}`)}
        ${kpi(num(plays.length), `Oyun seansı (${period} gün)`, `Orta seans: ${fmt(plays.length ? pSec / plays.length : 0)}`)}
        ${kpi(num(activeUsers), `Aktiv oyunçu (${period} gün)`, users.length ? Math.round(activeUsers / users.length * 100) + '% qeydiyyatlılardan' : '')}
        ${kpi(num(finished), 'Bitmiş oyun (nəticəli)', 'Bota və onlayn rəqibə qarşı')}
      </div>
      <div class="agrid">
        <div class="panel"><h3>Ən çox oynanılan oyunlar <span class="muted small">· bütün dövr, dəqiqə ilə</span></h3>
          ${hbars(byGameLife.map(x => ({ name: gname(x.g) + (G[x.g].hidden ? ' (gizli)' : ''), a: x.solo, b: x.online, right: fmt(x.sec), tip: `${gname(x.g)}: ${fmt(x.sec)} · tək ${fmt(x.solo)} · dostlarla ${fmt(x.online)} · ${x.n} seans · ${x.players} oyunçu` })), true)}</div>
        <div class="panel"><h3>Tək və dostlarla <span class="muted small">· son ${period} gün</span></h3>
          <div class="split2"><div><b>${fmt(pSolo)}</b><span><i class="sw bl"></i>Tək · ${pSec ? Math.round(pSolo / pSec * 100) : 0}%</span></div><div><b>${fmt(pOn)}</b><span><i class="sw or"></i>Dostlarla · ${pSec ? Math.round(pOn / pSec * 100) : 0}%</span></div></div>
          <div class="ht big" data-tip="Tək ${fmt(pSolo)} · Dostlarla ${fmt(pOn)}"><i class="bl" style="width:${pSec ? pSolo / pSec * 100 : 50}%"></i><i class="or" style="width:${pSec ? pOn / pSec * 100 : 50}%"></i></div>
          <h3 class="mt">Ən aktiv saat</h3><p class="big-num">${pSec ? String(peak.h).padStart(2, '0') + ':00 – ' + String((peak.h + 1) % 24).padStart(2, '0') + ':00' : '—'}</p></div>
      </div>
      <div class="panel mt2"><h3>Gündəlik oyun dəqiqələri <span class="muted small">· son ${period} gün</span></h3>
        ${columns(days.map(x => ({ label: dlabel(x.d), v: Math.round(x.sec / 60), tip: `${dlabel(x.d)}: ${fmt(x.sec)} · ${x.n} seans` })), { fmtMax: m => m + ' dəq', labels: 10 })}</div>
      <div class="agrid mt2">
        <div class="panel"><h3>Ən çox oynayan 5 oyunçu <span class="muted small">· vaxta görə, bütün dövr</span></h3>
          <div class="tlist">${topTime.map((x, i) => urow(x.u, fmt(x.t.sec), (x.t.top ? gname(x.t.top) : '') + ' · ' + (x.t.online > x.t.solo ? 'dostlarla' : 'tək'), i)).join('') || '<div class="empty">Hələ məlumat yoxdur.</div>'}</div></div>
        <div class="panel"><h3>Ən çox oyun bitirən 5 oyunçu</h3>
          <div class="tlist">${topPlayed.map((x, i) => urow(x.u, x.p.played + ' oyun', x.p.wins + ' qələbə · ★ ' + x.p.level, i)).join('') || '<div class="empty">Hələ məlumat yoxdur.</div>'}</div></div>
        <div class="panel"><h3>Son ${period} günün liderləri <span class="muted small">· vaxta görə</span></h3>
          <div class="tlist">${topPeriod.map(([uid, sec], i) => { const u = users.find(x => x.uid === uid); return u ? urow(u, fmt(sec), '', i) : ''; }).join('') || '<div class="empty">Bu dövrdə oyun yoxdur.</div>'}</div></div>
        <div class="panel"><h3>Saatlara görə aktivlik <span class="muted small">· son ${period} gün</span></h3>
          ${columns(hours.map(x => ({ label: String(x.h), v: Math.round(x.sec / 60), tip: `${String(x.h).padStart(2, '0')}:00 – ${String(x.h).padStart(2, '0')}:59: ${fmt(x.sec)}` })), { fmtMax: m => m + ' dəq', labels: 8, h: 140 })}</div>
      </div>
      <div class="panel mt2"><h3>Yeni qeydiyyatlar <span class="muted small">· son ${period} gün</span></h3>
        ${columns(days.map(x => ({ label: dlabel(x.d), v: x.reg, tip: `${dlabel(x.d)}: ${x.reg} yeni oyunçu` })), { labels: 10, h: 120 })}</div>
      <div class="panel mt2"><h3>Oyunlar üzrə cədvəl</h3><div class="tscroll"><table class="atable"><thead><tr><th>Oyun</th><th>Ümumi vaxt</th><th>Tək</th><th>Dostlarla</th><th>Seans</th><th>Orta seans</th><th>Oyunçu</th><th>Bitmiş oyun</th><th>Son ${period} gün</th></tr></thead><tbody>
        ${byGameLife.map(x => { const P = per[x.g]; return `<tr><td><b>${esc(gname(x.g))}</b>${G[x.g].hidden ? ' <span class="pill gr">gizli</span>' : ''}</td><td>${fmt(x.sec)}</td><td>${fmt(x.solo)}</td><td>${fmt(x.online)}</td><td>${num(x.n)}</td><td>${fmt(x.n ? x.sec / x.n : 0)}</td><td>${num(x.players)}</td><td>${num(x.played)}</td><td>${fmt(P.solo + P.online)} · ${P.uids.size} oyunçu</td></tr>`; }).join('')}</tbody></table></div></div>`;
    v.querySelectorAll('[data-per]').forEach(b => b.onclick = () => { period = +b.dataset.per; drawStats(v, d); });
  }

  /* ---------- 👥 İstifadəçilər ---------- */
  function drawUsers(v, d) {
    const now = Date.now();
    let rows = d.users.map(u => ({ u, t: utot(u), p: totals(u) }));
    const q = uQ.toLowerCase();
    if (q) rows = rows.filter(x => [x.u.nick, x.u.first, x.u.last, x.u.email].some(s => String(s || '').toLowerCase().includes(q)));
    const S = { time: (a, b) => b.t.sec - a.t.sec, played: (a, b) => b.p.played - a.p.played, level: (a, b) => b.p.xp - a.p.xp, seen: (a, b) => ms(b.u.lastSeen) - ms(a.u.lastSeen), created: (a, b) => ms(b.u.created) - ms(a.u.created), online: (a, b) => b.t.online - a.t.online, solo: (a, b) => b.t.solo - a.t.solo };
    rows.sort(S[uSort]);
    v.innerHTML = `<div class="filters"><input class="inp" id="uQ" placeholder="Ad, nikneym və ya e-poçt ilə axtar…" value="${esc(uQ)}" style="max-width:320px">
        <label class="muted small">Sırala:</label><select id="uS" class="inp" style="width:auto">${[['time', 'Oyun vaxtı'], ['played', 'Bitmiş oyun'], ['level', 'Səviyyə'], ['online', 'Dostlarla vaxt'], ['solo', 'Tək vaxt'], ['seen', 'Son aktivlik'], ['created', 'Qeydiyyat tarixi']].map(([k, n]) => `<option value="${k}"${uSort === k ? ' selected' : ''}>${n}</option>`).join('')}</select>
        <span class="muted small" style="margin-left:auto">${rows.length} / ${d.users.length} oyunçu</span></div>
      <div class="panel"><div class="tscroll"><table class="atable users"><thead><tr><th>Oyunçu</th><th>Oyun vaxtı</th><th>Tək / Dostlarla</th><th>Daha çox</th><th>Sevimli oyun</th><th>Bitmiş oyun</th><th>Səviyyə</th><th>Son aktivlik</th><th>Qeydiyyat</th></tr></thead><tbody>
      ${rows.map(({ u, t, p }) => `<tr data-uinfo="${u.uid}" class="click"><td><div class="pl">${avatar(u, 'sm')}<div><b>${esc(fullName(u))}</b><div class="muted small">@${esc(u.nick)}${u.email ? ' · ' + esc(u.email) : ''}</div></div></div></td>
        <td><b>${fmt(t.sec)}</b><div class="muted small">${t.n} seans</div></td>
        <td style="min-width:130px"><div class="ht sm" data-tip="Tək ${fmt(t.solo)} · Dostlarla ${fmt(t.online)}">${t.sec ? `<i class="bl" style="width:${t.solo / t.sec * 100}%"></i><i class="or" style="width:${t.online / t.sec * 100}%"></i>` : ''}</div><div class="muted small">${fmt(t.solo)} / ${fmt(t.online)}</div></td>
        <td>${pref(t)}</td><td>${t.top ? esc(gname(t.top)) : '<span class="muted">—</span>'}</td>
        <td>${p.played}<div class="muted small">${p.wins}Q · ${p.draws}H · ${p.losses}M</div></td>
        <td><span class="badge">★ ${p.level}</span></td><td>${ago(ms(u.lastSeen))}</td><td class="muted small">${u.created ? new Date(ms(u.created)).toLocaleDateString('az') : '—'}</td></tr>`).join('') || '<tr><td colspan="9" class="empty">Oyunçu tapılmadı.</td></tr>'}
      </tbody></table></div></div>`;
    let tm = 0;
    $('#uQ').oninput = e => { clearTimeout(tm); tm = setTimeout(() => { uQ = e.target.value; drawUsers(v, d); const i = $('#uQ'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 250); };
    $('#uS').onchange = e => { uSort = e.target.value; drawUsers(v, d); };
  }
  function userModal(uid) {
    const d = cache; if (!d) return; const u = d.users.find(x => x.uid === uid); if (!u) return;
    const t = utot(u), p = totals(u), plays = d.plays.filter(x => x.uid === uid).slice(0, 15);
    modal(`<div class="umodal"><div class="pl">${avatar(u, 'lg')}<div><h3 style="margin:0">${esc(fullName(u))}</h3><div class="muted">@${esc(u.nick)}${u.email ? ' · ' + esc(u.email) : ''}</div>
        <div class="muted small">Qeydiyyat: ${u.created ? new Date(ms(u.created)).toLocaleString('az') : '—'} · Son aktivlik: ${ago(ms(u.lastSeen))}</div></div></div>
      <div class="kpis sm">${kpi(fmt(t.sec), 'Ümumi oyun vaxtı', t.n + ' seans')}${kpi(fmt(t.solo), 'Tək', t.sec ? Math.round(t.solo / t.sec * 100) + '%' : '')}${kpi(fmt(t.online), 'Dostlarla', t.sec ? Math.round(t.online / t.sec * 100) + '%' : '')}${kpi('★ ' + p.level, 'Ümumi səviyyə', p.played + ' oyun · ' + p.rating + ' reytinq')}</div>
      <p><b>Üstünlük:</b> ${!t.sec ? 'hələ oyun vaxtı yoxdur' : t.online > t.solo ? 'daha çox <b>dostları ilə</b> oynayır' : 'daha çox <b>tək</b> (bota qarşı) oynayır'}${t.top ? ` · ən çox <b>${esc(gname(t.top))}</b>` : ''}.</p>
      <div class="tscroll"><table class="atable"><thead><tr><th>Oyun</th><th>Vaxt</th><th>Tək</th><th>Dostlarla</th><th>Seans</th><th>Oyun</th><th>Q/H/M</th><th>Səviyyə</th><th>Reytinq</th></tr></thead><tbody>
        ${ORDER.map(g => { const x = ut(u, g), s = stat(u, g); return `<tr><td><b>${esc(gname(g))}</b></td><td>${fmt(x.sec)}</td><td>${fmt(x.solo)}</td><td>${fmt(x.online)}</td><td>${x.n}</td><td>${s.played}</td><td>${s.wins}/${s.draws}/${s.losses}</td><td>★ ${TNT.levelOf(s.xp)}</td><td>${s.rating}</td></tr>`; }).join('')}</tbody></table></div>
      <h3 class="mt">Son seanslar</h3>${plays.length ? `<div class="tscroll"><table class="atable"><thead><tr><th>Tarix</th><th>Oyun</th><th>Müddət</th><th>Rejim</th></tr></thead><tbody>${plays.map(x => `<tr><td class="muted small">${new Date(x.st).toLocaleString('az')}</td><td>${esc(gname(x.g))}</td><td>${fmt(x.sec)}</td><td>${(x.online || 0) > (x.solo || 0) ? '<span class="pill or">Dostlarla</span>' : '<span class="pill bl">Tək</span>'}</td></tr>`).join('')}</tbody></table></div>` : '<div class="muted">Son 90 gündə seans yoxdur.</div>'}
      <p style="margin-top:14px"><a class="btn ghost xs" href="#/u/${u.uid}">Açıq profilə bax</a></p></div>`);
    $('#mBox').classList.add('xwide');
  }

  /* ---------- ✏️ Məzmun (sürüşdür-yapışdır) ---------- */
  function mkDraft() {
    return {
      games: ORDER.map(id => ({ id, name: G[id].name, desc: G[id].desc, cx: G[id].cx, min: G[id].min, pl: String(G[id].pl), hidden: !!G[id].hidden, badge: G[id].badge || '', img: G[id].img || '' })),
      sections: SECTS.map(x => ({ id: x.id, title: x.title, on: x.on !== false })),
      text: Object.assign({}, TXT)
    };
  }
  const TEXT_LABELS = {
    title: 'Brauzer tabının adı', brand: 'Loqo — böyük yazı', brandSub: 'Loqo — kiçik yazı', heroTitle: 'Banner başlığı', heroText: 'Banner mətni', heroBtn: 'Banner düyməsi',
    playBtn: '“Oyna” düyməsi', search: 'Axtarış sahəsi', navHome: 'Menyu: Ana səhifə', navGames: 'Menyu: Oyunlar', navRating: 'Menyu: Reytinq', navFriends: 'Menyu: Dostlar', allGames: 'Oyunlar səhifəsinin başlığı', footer: 'Alt yazı (footer)'
  };
  function drawContent(v) {
    if (!draft) { draft = mkDraft(); dirty = false; }
    const handle = '<button type="button" class="drag" aria-label="Sürüşdürərək yerini dəyiş (və ya ↑ ↓ düymələri)" title="Sürüşdür">⠿</button>';
    v.innerHTML = `<div class="savebar panel"><span id="dState" class="muted">${dirty ? '● Yadda saxlanmamış dəyişikliklər var' : 'Dəyişiklik yoxdur'}</span>
        <button class="btn ghost xs" id="cReset">Standarta qaytar</button><button class="btn ghost xs" id="cUndo">Ləğv et</button><button class="btn xs" id="cSave">Yadda saxla</button></div>
      <div class="cgrid">
        <div class="panel"><h3>Oyunlar <span class="muted small">· sırasını dəyişmək üçün ⠿ tutub sürüşdürün</span></h3>
          <div class="srt" id="gList">${draft.games.map(g => `<div class="srt-i${g.hidden ? ' off' : ''}" data-id="${g.id}">
            <div class="srt-h">${handle}<div class="mini">${g.img ? `<img class="cimg" src="${esc(g.img)}" alt="">` : cover(g.id)}</div><div class="srt-t"><b>${esc(g.name)}</b><span class="muted small">${g.hidden ? 'Gizlidir' : 'Görünür'}${g.badge ? ' · ' + esc(g.badge) : ''}</span></div><button type="button" class="btn ghost xs" data-open>Redaktə</button></div>
            <div class="srt-b" hidden>
              <label>Oyunun adı</label><input class="inp" data-k="name" value="${esc(g.name)}" maxlength="40">
              <label>Alt mətn (təsvir)</label><textarea class="inp" data-k="desc" rows="3" maxlength="300">${esc(g.desc)}</textarea>
              <div class="three"><div><label>Mürəkkəblik</label><select class="inp" data-k="cx">${[1, 2, 3, 4, 5].map(n => `<option${+g.cx === n ? ' selected' : ''}>${n}</option>`).join('')}</select></div>
                <div><label>Müddət (dəq)</label><input class="inp" type="number" min="1" max="600" data-k="min" value="${esc(g.min)}"></div>
                <div><label>Oyunçu sayı</label><input class="inp" data-k="pl" value="${esc(g.pl)}" maxlength="10"></div></div>
              <label>Nişan (məs. "Yeni", "Populyar" — boş qoysanız görünməz)</label><input class="inp" data-k="badge" value="${esc(g.badge)}" maxlength="16">
              <label>Örtük şəkli</label><div class="row2"><label class="btn ghost xs" style="cursor:pointer">Şəkil seç<input type="file" accept="image/*" data-img hidden></label>${g.img ? '<button type="button" class="btn ghost xs danger" data-noimg>Standart şəklə qaytar</button>' : '<span class="muted small">Standart rəsm istifadə olunur</span>'}</div>
              <label class="chk"><input type="checkbox" data-k="hidden"${g.hidden ? ' checked' : ''}> Oyunu gizlət (oyunçular görməyəcək)</label>
            </div></div>`).join('')}</div></div>
        <div>
          <div class="panel"><h3>Ana səhifə bölmələri <span class="muted small">· sıra və başlıq</span></h3>
            <div class="srt" id="sList">${draft.sections.map(x => `<div class="srt-i${x.on ? '' : ' off'}" data-id="${x.id}"><div class="srt-h">${handle}
              ${x.id === 'hero' ? `<div class="srt-t"><b>Giriş banneri</b><span class="muted small">Yalnız qonaqlara görünür; mətni aşağıda</span></div>` : `<input class="inp" data-sk="title" value="${esc(x.title)}" maxlength="40">`}
              <label class="sw-t" title="Göstər / gizlət"><input type="checkbox" data-sk="on"${x.on ? ' checked' : ''}><i></i></label></div></div>`).join('')}</div></div>
          <div class="panel mt2"><h3>Sayt mətnləri</h3>
            ${Object.keys(TEXT_LABELS).map(k => `<label>${TEXT_LABELS[k]}</label>${k === 'heroText' ? `<textarea class="inp" data-tk="${k}" rows="3" maxlength="400">${esc(draft.text[k])}</textarea>` : `<input class="inp" data-tk="${k}" value="${esc(draft.text[k])}" maxlength="${k === 'footer' || k === 'heroTitle' ? 120 : 40}">`}`).join('')}
          </div>
        </div>
      </div>`;
    const mark = () => { dirty = true; $('#dState').textContent = '● Yadda saxlanmamış dəyişikliklər var'; $('#dState').className = 'warn'; };
    const gOf = el => draft.games.find(g => g.id === el.closest('.srt-i').dataset.id);
    v.querySelectorAll('#gList [data-k]').forEach(inp => inp.addEventListener(inp.type === 'checkbox' || inp.tagName === 'SELECT' ? 'change' : 'input', () => {
      const g = gOf(inp), k = inp.dataset.k; g[k] = inp.type === 'checkbox' ? inp.checked : (k === 'cx' || k === 'min') ? +inp.value || 1 : inp.value;
      const it = inp.closest('.srt-i'); if (k === 'name') it.querySelector('.srt-t b').textContent = inp.value;
      if (k === 'hidden' || k === 'badge') { it.classList.toggle('off', g.hidden); it.querySelector('.srt-t span').textContent = (g.hidden ? 'Gizlidir' : 'Görünür') + (g.badge ? ' · ' + g.badge : ''); }
      mark();
    }));
    v.querySelectorAll('[data-open]').forEach(b => b.onclick = () => { const body = b.closest('.srt-i').querySelector('.srt-b'); body.hidden = !body.hidden; b.textContent = body.hidden ? 'Redaktə' : 'Bağla'; });
    v.querySelectorAll('[data-img]').forEach(inp => inp.onchange = () => resizeImg(inp.files[0], 640, 440, url => { gOf(inp).img = url; mark(); drawContent(v); reopen(v, gOf(inp).id); }));
    v.querySelectorAll('[data-noimg]').forEach(b => b.onclick = () => { const g = gOf(b); g.img = ''; mark(); drawContent(v); reopen(v, g.id); });
    v.querySelectorAll('#sList [data-sk]').forEach(inp => inp.addEventListener(inp.type === 'checkbox' ? 'change' : 'input', () => {
      const x = draft.sections.find(s => s.id === inp.closest('.srt-i').dataset.id); if (inp.type === 'checkbox') { x.on = inp.checked; inp.closest('.srt-i').classList.toggle('off', !x.on); } else x.title = inp.value; mark();
    }));
    v.querySelectorAll('[data-tk]').forEach(inp => inp.addEventListener('input', () => { draft.text[inp.dataset.tk] = inp.value; mark(); }));
    sortable($('#gList'), () => { const o = [...$('#gList').children].map(x => x.dataset.id); draft.games.sort((a, b) => o.indexOf(a.id) - o.indexOf(b.id)); mark(); });
    sortable($('#sList'), () => { const o = [...$('#sList').children].map(x => x.dataset.id); draft.sections.sort((a, b) => o.indexOf(a.id) - o.indexOf(b.id)); mark(); });
    $('#cUndo').onclick = () => { draft = null; drawContent(v); };
    $('#cReset').onclick = () => {
      if (!confirm('Bütün oyun adları, mətnlər və sıra standart vəziyyətə qaytarılsın? (Yadda saxla basandan sonra tətbiq olunur)')) return;
      draft = { games: ALL.slice().sort((a, b) => G0[b].added - G0[a].added).map(id => ({ id, name: G0[id].name, desc: G0[id].desc, cx: G0[id].cx, min: G0[id].min, pl: String(G0[id].pl), hidden: false, badge: '', img: '' })), sections: SECT_DEF.map(x => Object.assign({}, x)), text: Object.assign({}, TEXT_DEF) };
      drawContent(v); mark();
    };
    $('#cSave').onclick = async () => {
      const b = $('#cSave'); b.disabled = true;
      try {
        const data = { games: draft.games, sections: draft.sections, text: draft.text, updated: FV.serverTimestamp(), by: me.uid };
        if (JSON.stringify(data).length > 950000) throw new Error('Şəkillər çox böyükdür — bir neçəsini standart rəsmə qaytarın.');
        await db.doc('config/site').set(data);
        dirty = false; draft = null; toast('Yadda saxlandı', 'Dəyişikliklər bütün oyunçular üçün dərhal tətbiq olundu.'); drawContent(v);
      } catch (e) { toast('Yadda saxlanmadı', errText(e)); b.disabled = false; }
    };
  }
  function reopen(v, id) { const it = v.querySelector(`#gList .srt-i[data-id="${id}"]`); if (it) { it.querySelector('.srt-b').hidden = false; it.querySelector('[data-open]').textContent = 'Bağla'; } }
  function resizeImg(file, W, H, cb) {
    if (!file || !/^image\//.test(file.type)) return toast('Şəkil faylı seçin');
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; const k = Math.max(W / img.width, H / img.height), w = img.width * k, h = img.height * k;
      c.getContext('2d').drawImage(img, (W - w) / 2, (H - h) / 2, w, h); URL.revokeObjectURL(url); cb(c.toDataURL('image/jpeg', .8)); };
    img.onerror = () => toast('Şəkil oxunmadı'); img.src = url;
  }
  /* Siyahı elementlərini siçan və ya barmaqla sürüşdürüb yerini dəyişmək; klaviatura: ⠿ üzərində ↑ ↓ */
  function sortable(list, onEnd) {
    list.addEventListener('pointerdown', e => {
      const h = e.target.closest('.drag'); if (!h || !list.contains(h) || e.button > 0) return;
      const item = h.closest('.srt-i'); e.preventDefault();
      item.classList.add('dragging'); list.classList.add('sorting');
      const move = ev => {
        const sibs = [...list.children].filter(x => x !== item);
        const after = sibs.find(x => { const r = x.getBoundingClientRect(); return ev.clientY < r.top + r.height / 2; });
        if (after) { if (item.nextElementSibling !== after) list.insertBefore(item, after); } else if (list.lastElementChild !== item) list.appendChild(item);
      };
      // element DOM-da yerini dəyişəndə "pointer capture" itir — ona görə hadisələri bütün sənəddə dinləyirik
      const up = () => { item.classList.remove('dragging'); list.classList.remove('sorting'); document.removeEventListener('pointermove', move); document.removeEventListener('pointerup', up); document.removeEventListener('pointercancel', up); onEnd(); };
      document.addEventListener('pointermove', move); document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up);
    });
    list.addEventListener('keydown', e => {
      const h = e.target.closest('.drag'); if (!h || !['ArrowUp', 'ArrowDown'].includes(e.key)) return;
      e.preventDefault(); const it = h.closest('.srt-i');
      if (e.key === 'ArrowUp' && it.previousElementSibling) list.insertBefore(it, it.previousElementSibling);
      if (e.key === 'ArrowDown' && it.nextElementSibling) list.insertBefore(it.nextElementSibling, it);
      h.focus(); onEnd();
    });
  }

  /* ---------- hover tooltip + kliklər ---------- */
  const tip = document.createElement('div'); tip.className = 'vtip'; tip.hidden = true; document.body.appendChild(tip);
  document.addEventListener('pointermove', e => {
    const t = e.target.closest && e.target.closest('[data-tip]');
    if (!t || !t.dataset.tip) { tip.hidden = true; return; }
    tip.textContent = t.dataset.tip; tip.hidden = false;
    const x = Math.min(e.clientX + 14, innerWidth - tip.offsetWidth - 8), y = e.clientY - tip.offsetHeight - 12;
    tip.style.left = x + 'px'; tip.style.top = (y < 6 ? e.clientY + 18 : y) + 'px';
  });
  document.addEventListener('click', e => { const r = e.target.closest('[data-uinfo]'); if (r && isAdmin && location.hash.startsWith('#/admin')) userModal(r.dataset.uinfo); });
  addEventListener('beforeunload', e => { if (dirty && location.hash.startsWith('#/admin')) { e.preventDefault(); e.returnValue = ''; } });
})();
