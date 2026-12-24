/* Mini Futbol — ekran, idarəetmə, səs və onlayn otaq (PeerJS).
   Otaq sahibi oyunu aparır, qonaqlar öz hərəkətini gözləmədən görür (proqnoz) və gələn vəziyyətlə düzəlir. */
'use strict';
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const PFX = 'tnt-futbol-v2-', NAMES = ['Murad', 'Leyla', 'Orxan', 'Nigar'], TEAM = ['Qırmızı', 'Mavi'], FILL = ['#e5484d', '#3f7fff'], DARK = ['#7d1c22', '#173f94'];
const STEP = 1000 / FB.HZ, AWAY = 6000, FORFEIT = 25000;
const store = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let toastT; function toast(t) { const el = $('toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 2600); }
const onl = t => { $('onl').textContent = t; };

/* ---------- qaydalar ---------- */
const OPT = {
  fmt: ['Oyunçu sayı', { 1: '1 × 1 (2 nəfər)', 2: '2 × 2 (4 nəfər)' }],
  time: ['Oyunun ümumi vaxtı', { 3: '3 dəq', 5: '5 dəq', 10: '10 dəq' }],
  goals: ['Qələbə üçün qol sayı', { 0: 'Limitsiz', 3: '3', 5: '5', 10: '10' }],
  tie: ['Hesab bərabər olsa', { 0: 'Heç-heçə', 1: 'Qızıl qol' }],
  size: ['Meydançanın ölçüsü', { 0: 'Kiçik', 1: 'Orta', 2: 'Böyük' }],
  surf: ['Örtük', { 0: 'Ot', 1: 'Parket', 2: 'Buz' }],
  kick: ['Zərbənin gücü', { 0: 'Zəif', 1: 'Normal', 2: 'Güclü' }],
  swap: ['2-ci taymda tərəflər', { 1: 'Dəyişir', 0: 'Dəyişmir' }],
  lvl: ['Botların gücü', { 0: 'Asan', 1: 'Orta', 2: 'Çətin' }]
};
const readR = o => { const r = FB.cfg(o), l = Number(o && o.lvl); r.lvl = [0, 1, 2].includes(l) ? l : 1; return r; };
let R; try { R = readR(JSON.parse(store.get('futbol-rules') || '{}')); } catch (e) { R = readR({}); }
document.querySelectorAll('.seg').forEach(el => {
  const k = el.dataset.k, [t, v] = OPT[k], ord = k === 'swap' ? [1, 0] : Object.keys(v);
  el.setAttribute('role', 'radiogroup'); el.setAttribute('aria-label', t);
  el.innerHTML = `<span>${t}</span><div>${ord.map(x => `<label><input type="radio" name="r-${k}" value="${x}"><b>${v[x]}</b></label>`).join('')}</div>`;
  el.addEventListener('change', e => {
    const x = Number(e.target.value);
    if (k === 'fmt' && x === 1 && isHost && lobby.length > 2) { toast('Otaqda 2 nəfərdən çox oyunçu var'); showR(); return; }
    R[k] = x; store.set('futbol-rules', JSON.stringify(R)); showR();
    if (isHost && !M) { if (k === 'fmt') seatAll(); broadcast(); showLobby(); }
  });
});
function showR() {
  Object.keys(OPT).forEach(k => { const i = document.querySelector(`input[name="r-${k}"][value="${R[k]}"]`); if (i) i.checked = true; });
  $('timeH').textContent = 'Hər taym ' + mmss(FB.halfT(R)) + ' dəqiqədir';
  document.querySelector('[data-k="lvl"]').hidden = isHost && R.fmt === 1;
}

/* ---------- səs ---------- */
let snd = store.get('futbol-snd') !== '0', ac = null;
function audio() { if (!snd) return null; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch (e) { ac = null; } return ac; }
function tone(f, to, d, v, type = 'sine', t = 0) { const a = audio(); if (!a) return; const o = a.createOscillator(), g = a.createGain(), s = a.currentTime + t; o.type = type; o.frequency.setValueAtTime(f, s); o.frequency.exponentialRampToValueAtTime(to, s + d); g.gain.setValueAtTime(v, s); g.gain.exponentialRampToValueAtTime(.001, s + d); o.connect(g).connect(a.destination); o.start(s); o.stop(s + d); }
function noise(d, f, v) { const a = audio(); if (!a) return; const n = a.sampleRate * d | 0, b = a.createBuffer(1, n, a.sampleRate), x = b.getChannelData(0); for (let i = 0; i < n; i++) x[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * Math.sqrt(i / n)); const s = a.createBufferSource(), q = a.createBiquadFilter(), g = a.createGain(); q.type = 'bandpass'; q.frequency.value = f; q.Q.value = .7; g.gain.value = v; s.buffer = b; s.connect(q).connect(g).connect(a.destination); s.start(); }
const SFX = { kick() { tone(190, 60, .12, .32, 'triangle'); }, post() { tone(520, 330, .07, .07, 'triangle'); }, whistle() { tone(2300, 2250, .1, .06, 'square'); tone(2350, 2200, .32, .06, 'square', .13); }, goal() { noise(1.8, 900, .32); tone(392, 392, .16, .1, 'triangle'); tone(523, 523, .16, .1, 'triangle', .15); tone(659, 659, .4, .1, 'triangle', .3); } };
function sndLabel() { $('sndB').textContent = snd ? 'Səs: açıq' : 'Səs: bağlı'; $('sndB').setAttribute('aria-pressed', snd); }
$('sndB').onclick = e => { snd = !snd; store.set('futbol-snd', snd ? '1' : '0'); sndLabel(); e.currentTarget.blur(); if (snd) SFX.kick(); }; sndLabel();

/* ---------- vəziyyət ---------- */
let key = null; try { key = sessionStorage.getItem('futbol-key'); } catch (e) {}
if (!key) { key = Array.from(crypto.getRandomValues(new Uint32Array(4)), x => x.toString(36)).join(''); try { sessionStorage.setItem('futbol-key', key); } catch (e) {} }
let mode = null, M = null, S = null;              // M: oyun (qaydalar, oyunçular, mən), S: fizika
let paused = false, acc = 0, lastT = 0, prev = [], err = [], seen = {}, reported = {}, fx = [], roll = 0;
let peer = null, isHost = false, conns = [], hostConn = null, code = null, lobby = [], lob = null, tries = 0, linkT = null, hbT = null, heard = 0, out = 0;
let n = 0, hist = [], lastSnap = 0, lastTick = -1, lag = 0;       // qonağın proqnozu
$('nm').value = store.get('futbol-name') || '';
const myName = () => { const v = $('nm').value.trim().slice(0, 14); store.set('futbol-name', v); return v || 'Oyunçu'; };
const lead = () => mode === 'bot' || isHost, inMatch = () => !!(M && S && S.ph !== 'over');
const covered = () => ['menu', 'room', 'win'].some(i => !$(i).hidden);

/* ---------- idarəetmə ---------- */
const keys = {}, MAPK = { ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', Space: 'k', KeyX: 'k' };
let joy = { x: 0, y: 0 }, kc = 0, latch = 0, padK = false, touch = matchMedia('(pointer:coarse)').matches;
const press = () => { kc++; latch = 4; const p = M && S && S.P[M.me]; if (p) p.kl = 0; audio(); };
addEventListener('keydown', e => {
  const k = MAPK[e.code]; if (!M || covered() || e.ctrlKey || e.metaKey || e.altKey) return;
  if ((e.code === 'KeyP' || e.code === 'Escape') && mode === 'bot' && !e.repeat) { setPause(!paused); return; }
  if (!k) return; e.preventDefault(); if (k === 'k' && !e.repeat && !keys[e.code]) press(); keys[e.code] = k;
});
addEventListener('keyup', e => { delete keys[e.code]; });
const release = () => { Object.keys(keys).forEach(k => delete keys[k]); joy = { x: 0, y: 0 }; padK = false; $('kickB').classList.remove('dn'); };
addEventListener('blur', release);
function localInput() {
  const h = Object.values(keys), on = c => h.includes(c) ? 1 : 0; let x = on('r') - on('l'), y = on('d') - on('u');
  if (!x && !y) { x = joy.x; y = joy.y; } const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
  if (view.rot) [x, y] = [-y, x];
  const k = on('k') || padK || latch > 0 ? 1 : 0; if (latch) latch--;
  return covered() || paused ? { x: 0, y: 0, k: 0 } : { x: Math.round(x * 1000) / 1000, y: Math.round(y * 1000) / 1000, k };
}
{ const st = $('stick'), kb = $('kickB'); let id = null, ox = 0, oy = 0;
  const put = (x, y) => { let dx = x - ox, dy = y - oy; const d = Math.hypot(dx, dy), m = 44; joy = d < 9 ? { x: 0, y: 0 } : { x: dx / d, y: dy / d }; if (d > m) { dx *= m / d; dy *= m / d; } st.style.setProperty('--dx', dx + 'px'); st.style.setProperty('--dy', dy + 'px'); };
  st.addEventListener('pointerdown', e => { if (id !== null) return; id = e.pointerId; try { st.setPointerCapture(id); } catch (x) {} const r = st.getBoundingClientRect(); ox = e.clientX; oy = e.clientY; st.style.setProperty('--ox', ox - r.left + 'px'); st.style.setProperty('--oy', oy - r.top + 'px'); put(ox, oy); e.preventDefault(); });
  st.addEventListener('pointermove', e => { if (e.pointerId === id) put(e.clientX, e.clientY); });
  const up = e => { if (e.pointerId !== id) return; id = null; joy = { x: 0, y: 0 }; ['--dx', '--dy', '--ox', '--oy'].forEach(v => st.style.removeProperty(v)); };
  st.addEventListener('pointerup', up); st.addEventListener('pointercancel', up);
  kb.addEventListener('pointerdown', e => { e.preventDefault(); try { kb.setPointerCapture(e.pointerId); } catch (x) {} padK = true; press(); kb.classList.add('dn'); });
  const ku = () => { padK = false; kb.classList.remove('dn'); }; kb.addEventListener('pointerup', ku); kb.addEventListener('pointercancel', ku);
  addEventListener('contextmenu', e => { if (touch) e.preventDefault(); });
  addEventListener('touchstart', () => { if (!touch) { touch = true; layout(); } }, { passive: true });
}

/* ---------- addımlar ---------- */
const pos = () => [S.b, ...S.P];
function remember() { prev = pos().map(o => ({ x: o.x, y: o.y })); }
function tick() {
  const guest = !lead(); if (guest && performance.now() - lastSnap > 500) return;
  if (!prev.length || prev.length !== S.P.length + 1) remember(); else pos().forEach((o, i) => { prev[i].x = o.x; prev[i].y = o.y; });
  const me = S.P[M.me], a = localInput();
  if (guest) {
    n++; hist[n % 64] = a; me.ix = a.x; me.iy = a.y; me.k = a.k; FB.step(S, true);
    if (n % 2 === 0 && hostConn && hostConn.open) tx(hostConn, { t: 'in', mid: M.mid, n, x: a.x, y: a.y, k: a.k, kc });
    return;
  }
  const before = S.nw;
  M.P.forEach((p, i) => {
    const q = S.P[i];
    if (i === M.me) { q.ix = a.x; q.iy = a.y; q.k = a.k; }
    else if (p.bot || p.off) FB.bot(S, i, M.lvl, p.mem = p.mem || {});
    else { const u = p.in; if (!u) { q.ix = q.iy = q.k = 0; return; } u.age++; q.ix = u.x; q.iy = u.y; if (u.kc !== u.kd) { u.kd = u.kc; u.latch = 4; q.kl = 0; } q.k = u.k || u.latch > 0 ? 1 : 0; if (u.latch) u.latch--; }
  });
  FB.step(S);
  if (S.nw !== before && Math.hypot(prev[0].x - S.b.x, prev[0].y - S.b.y) > 40) remember();
  if (S.P.some((p, i) => Math.hypot(prev[i + 1].x - p.x, prev[i + 1].y - p.y) > 40)) remember();
  if (isHost && (S.tick % 2 === 0 || S.nw !== before)) snap();
}
function pump() {
  const t = performance.now(), d = Math.min(250, t - lastT); lastT = t;
  if (!S || !M) return; if (paused) { acc = 0; return; }
  if (S.ph === 'over') { if (isHost && t - lastSnap > 500) { lastSnap = t; snap(); } observe(); return; }
  acc += d; while (acc >= STEP) { acc -= STEP; tick(); if (S.ph === 'over') { if (isHost) snap(); break; } }
  observe();
}
/* Gizli tabda requestAnimationFrame dayanır, ona görə addımları ayrıca axın sayır: dostların oyunu donmasın */
try { const w = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),15)'], { type: 'text/javascript' }))); w.onmessage = pump; } catch (e) { setInterval(pump, 15); }
document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'bot' && inMatch()) setPause(true); });
function setPause(p) { if (mode !== 'bot' || !inMatch()) p = false; paused = p; $('pauseB').textContent = p ? 'Davam et' : 'Fasilə'; release(); }
$('pauseB').onclick = e => { setPause(!paused); e.currentTarget.blur(); };

/* Hadisələr: səs, xəbər, nəticə */
function observe() {
  if (seen.mid !== M.mid) seen = { mid: M.mid, nk: S.nk, nb: S.nb, nw: S.nw, g: S.goals.length };
  if (S.nk > seen.nk) { seen.nk = S.nk; SFX.kick(); if (!calm) fx.push({ r: 1, x: S.b.x, y: S.b.y, t: performance.now() }); }
  if (S.nb > seen.nb) { seen.nb = S.nb; SFX.post(); }
  if (S.goals.length > seen.g) {
    seen.g = S.goals.length; SFX.goal(); const g = S.goals[seen.g - 1], el = $('sc' + g.t); el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');
    if (!calm) for (let i = 0; i < 46; i++) { const a = Math.random() * 6.3, v = 40 + Math.random() * 210; fx.push({ x: S.b.x, y: S.b.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: performance.now(), c: i % 3 ? FILL[g.t] : '#fff' }); }
  } else if (S.nw > seen.nw) SFX.whistle();
  seen.nw = S.nw;
  if (S.ph === 'over' && !seen.over) { seen.over = 1; finish(); }
}
const mmss = t => { const s = Math.max(0, Math.ceil(t / FB.HZ)); return (s / 60 | 0) + ':' + String(s % 60).padStart(2, '0'); };
const perName = p => p === 3 ? 'Qızıl qol' : p + '-ci taym';
const nameOf = i => i >= 0 && M.P[i] ? M.P[i].name : '';
function heading() { const d = S.dir[M.P[M.me].team]; return view.rot ? (d > 0 ? 'yuxarı' : 'aşağı') : d > 0 ? 'sağa' : 'sola'; }
function banner() {
  if (paused) return ['Fasilə', 'Davam etmək üçün “Davam et” düyməsini basın'];
  if (!lead() && performance.now() - lastSnap > 1500 && S.ph !== 'over') return ['', 'Otaq sahibi ilə əlaqə gözlənilir…'];
  const my = M.P[M.me].team;
  if (S.ph === 'count') return [String(Math.max(1, Math.ceil((FB.T.count - S.pt) / 60))), `${perName(S.per)}. ${TEAM[my]} komandadasınız, ${heading()} hücum edirsiniz`];
  if (S.ph === 'kick') return ['', S.ko === my ? 'Topu komandanız oyuna salır' : 'Topu rəqib oyuna salır'];
  if (S.ph === 'goal') { const g = S.goals[S.goals.length - 1]; return ['Qol!', g ? (g.og ? 'Öz qapısına: ' : '') + (nameOf(g.by) || TEAM[g.t]) : '']; }
  if (S.ph === 'half') return S.per === 1 ? ['1-ci taym bitdi', `Hesab ${S.sc[0]} : ${S.sc[1]}${S.c.swap ? '. Komandalar tərəflərini dəyişir' : ''}`] : ['Qızıl qol', 'İlk qol oyunu bitirir. Əlavə vaxt 3 dəqiqədir'];
  return ['', ''];
}
let shown = '';
function hud() {
  const c = M ? M.c : R, per = S ? S.per : 1, left = S ? FB.limit(S) - S.clk : FB.halfT(c), b = S && S.ph !== 'over' ? banner() : ['', ''];
  const s = [S ? S.sc : '0,0', mmss(left), perName(per), b, left < 30 * 60, M && M.mid].join('|'); if (s === shown) return; shown = s;
  $('sc0').textContent = S ? S.sc[0] : 0; $('sc1').textContent = S ? S.sc[1] : 0; $('clock').textContent = mmss(left); $('per').textContent = perName(per);
  document.querySelector('.ck').classList.toggle('low', !!S && left < 30 * 60);
  $('msg').classList.toggle('on', !!(b[0] || b[1])); if (b[0] || b[1]) $('msg').innerHTML = esc(b[0]) + (b[1] ? `<small>${esc(b[1])}</small>` : '');
}

/* ---------- başlanğıc və son ---------- */
const rid = () => Math.random().toString(36).slice(2, 10);
function enter() {
  prev = []; err = []; fx = []; acc = 0; paused = false; release(); latch = 0; lastT = performance.now();
  ['menu', 'room', 'win'].forEach(i => { $(i).hidden = true; }); $('pauseB').hidden = mode !== 'bot'; $('pauseB').textContent = 'Fasilə'; $('ping').hidden = lead();
  if (document.activeElement) document.activeElement.blur(); try { window.focus(); } catch (e) {} layout();
}
function begin(P) {
  M = { mid: rid(), c: FB.cfg(R), lvl: R.lvl, P: P.map(p => Object.assign({ human: !p.bot }, p)), me: P.findIndex(p => p.key === key) };
  S = FB.create(M.c, P.map(p => p.team)); enter(); if (isHost) sendMatch();
}
function startBots() {
  leave(); audio(); mode = 'bot'; const nm = NAMES.slice();
  begin((R.fmt === 1 ? [0, 1] : [0, 0, 1, 1]).map((team, i) => i ? { name: nm.shift(), bot: true, team } : { key, name: myName(), team }));
}
function report(r) {
  if (!M || reported[M.mid]) return; reported[M.mid] = 1;
  const my = M.P[M.me].team, on = mode === 'online' && M.P.some(p => p.human && p.team !== my);
  if (window.TNT) TNT.report('futbol', { result: r, mode: on ? 'online' : 'bot', level: on ? 1 : M.lvl });
}
function finish() {
  const my = M.P[M.me].team, r = S.win < 0 ? 'draw' : S.win === my ? 'win' : 'loss'; report(r);
  $('winT').textContent = { win: 'Qələbə!', loss: 'Məğlubiyyət', draw: 'Heç-heçə' }[r];
  $('winSc').innerHTML = `<span class="c0">${S.sc[0]}</span> : <span class="c1">${S.sc[1]}</span>`;
  $('winP').textContent = S.ff ? 'Texniki nəticə: rəqib komandanın oyunçuları oyundan çıxdı.' : S.win < 0 ? 'Hesab bərabər qaldı.' : TEAM[S.win] + ' komanda qazandı' + (S.per === 3 ? ', qızıl qol ilə.' : '.');
  $('winG').innerHTML = S.goals.length ? [0, 1].map(t => `<div>${S.goals.filter(g => g.t === t).map(g => `${esc(nameOf(g.by) || TEAM[t])}${g.og ? ' (öz qapısına)' : ''} ${Math.floor(((g.per - 1) * FB.halfT(M.c) + g.clk) / 3600) + 1}′`).join('<br>')}</div>`).join('') : '';
  $('again').hidden = $('toRoom').hidden = false; if (mode === 'bot') $('toRoom').hidden = true; else if (!isHost) { $('again').hidden = $('toRoom').hidden = true; $('winP').textContent += ' Yeni oyunu otaq sahibi başladır.'; }
  $('pauseB').hidden = true; const m = M.mid; setTimeout(() => { if (M && M.mid === m && $('menu').hidden) $('win').hidden = false; }, 900);
}
function leave() { if (inMatch()) report('loss'); closeNet(); M = S = null; mode = null; paused = false; $('win').hidden = true; $('pauseB').hidden = $('ping').hidden = true; layout(); }
function openMenu() {
  if (mode === 'bot') setPause(true); release(); onl(''); $('rulesA').appendChild($('rules')); showR();
  $('close').hidden = !inMatch(); $('warn').textContent = inMatch() ? 'Oyun davam edir. Yeni oyuna başlasanız, bu oyun məğlubiyyət sayılacaq.' : ''; $('menu').hidden = false; $('menu').scrollTop = 0;
}
$('menuB').onclick = e => { e.currentTarget.blur(); if (S && S.ph === 'over') leave(); if (!M && !$('room').hidden) return; openMenu(); };
$('close').onclick = () => { $('menu').hidden = true; if (mode === 'bot') setPause(false); if (S && S.ph === 'over') $('win').hidden = false; $('close').blur(); };
$('mBot').onclick = startBots;
$('winMenu').onclick = () => { leave(); openMenu(); };
$('again').onclick = () => { if (mode === 'bot') startBots(); else { trim(); if (canStart()) startOnline(); else toRoom(); } };
$('toRoom').onclick = () => toRoom();

/* ---------- onlayn otaq ---------- */
let peerP = null;
function loadPeer() {
  if (window.Peer) return Promise.resolve(true);
  return peerP = peerP || new Promise(res => { const s = document.createElement('script'); s.src = 'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js'; s.onload = () => res(!!window.Peer); s.onerror = () => { peerP = null; res(false); }; document.head.appendChild(s); });
}
const newCode = () => { const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; return Array.from(crypto.getRandomValues(new Uint8Array(5)), x => A[x % 32]).join(''); };
/* Kanal sırasızdır (gecikən paket yenisini saxlamasın), ona görə hər mesajın nömrəsi var */
function tx(c, m) { m.q = ++out; try { if (c.open) c.send(m); } catch (e) {} }
function closeNet() {
  clearInterval(hbT); clearTimeout(linkT); const p = peer, all = isHost ? conns : hostConn ? [hostConn] : [];
  all.forEach(c => tx(c, { t: 'bye' }));
  peer = null; conns = []; isHost = false; hostConn = null; lobby = []; lob = null; tries = 0; heard = 0; $('room').hidden = true;
  if (p) setTimeout(() => { try { p.destroy(); } catch (e) {} }, all.length ? 400 : 0);
}
const cnt = t => lobby.filter(x => x.team === t).length;
function seatAll() { const L = lobby.slice(); lobby = []; L.forEach(x => { if (cnt(x.team) >= R.fmt) x.team = 1 - x.team; lobby.push(x); }); }
function setTeam(k, t) { const x = lobby.find(o => o.key === k); if (!x || x.team === t || cnt(t) >= R.fmt || M) return; x.team = t; broadcast(); showLobby(); }
const canStart = () => isHost && lobby.length >= 2 && lobby.length <= R.fmt * 2;
function trim() { lobby = lobby.filter(x => x.key === key || conns.some(c => c.key === x.key)); seatAll(); }
function toRoom() { M = S = null; trim(); $('win').hidden = true; $('ping').hidden = true; broadcast(); showLobby(); }
const lobMsg = k => ({ t: 'lob', c: R, L: lobby.map(x => ({ name: x.name, team: x.team })), mi: lobby.findIndex(x => x.key === k) });
function matchMsg(k) { return { t: 'm', mid: M.mid, c: M.c, lvl: M.lvl, me: M.P.findIndex(p => p.key === k), P: M.P.map(p => ({ name: p.name, bot: !!p.bot, team: p.team, off: !!p.off })) }; }
function sendState(c) { if (!c.key) return; if (M) { if (M.P.some(p => p.key === c.key)) tx(c, matchMsg(c.key)); } else tx(c, lobMsg(c.key)); }
function broadcast() { conns.forEach(sendState); }
const sendMatch = broadcast;
function snap() {
  lastSnap = performance.now(); const a = FB.pack(S);
  conns.forEach(c => { const p = c.key && M.P.find(x => x.key === c.key); if (!p || !c.open || (c.dataChannel && c.dataChannel.bufferedAmount > 24000)) return; tx(c, { t: 's', mid: M.mid, a: p.in ? p.in.n + p.in.age : -1, s: a }); });
}
function showLobby() {
  $('menu').hidden = true; $('codeBig').textContent = code; $('link').value = location.origin + location.pathname + '?otaq=' + code;
  if (isHost) $('rulesB').appendChild($('rules')); showR(); $('rulesB').hidden = !isHost;
  const L = isHost ? lobMsg(key) : lob; if (!L) return; const c = L.c, bots = c.fmt === 2 && L.L.length > 1;
  $('roomP').textContent = isHost ? 'Dostunuz bu kodu daxil etsin və ya dəvət linkini açsın. Qaydaları siz təyin edirsiniz, səhifəniz oyun bitənə qədər açıq qalmalıdır.' : 'Otağa qoşuldunuz. Qaydaları otaq sahibi təyin edir və oyunu o başladır.';
  [0, 1].forEach(t => {
    const P = L.L.map((x, i) => [x, i]).filter(x => x[0].team === t), mine = L.L[L.mi] && L.L[L.mi].team === t;
    $('tm' + t).innerHTML = `<h3>${TEAM[t]}</h3>` + P.map(([x, i]) => `<div>${esc(x.name)}${i === L.mi ? ' (siz)' : ''}${i ? '' : ', otaq sahibi'}</div>`).join('') + Array.from({ length: Math.max(0, c.fmt - P.length) }, () => `<div class="free">${bots ? 'Bot' : 'Boş yer'}</div>`).join('') + (!mine && P.length < c.fmt ? `<button data-t="${t}">Komandaya keç</button>` : '');
  });
  $('roomO').hidden = isHost; $('roomO').innerHTML = Object.keys(OPT).filter(k => k !== 'lvl' || c.fmt === 2).map(k => `<span>${OPT[k][0]}: <b>${OPT[k][1][c[k]]}${k === 'time' ? ' (2 × ' + mmss(FB.halfT(c)) + ')' : ''}</b></span>`).join('');
  $('shuf').hidden = $('startB').hidden = !isHost; $('shuf').disabled = L.L.length < 2; $('startB').disabled = !canStart();
  $('roomS').textContent = !isHost ? 'Oyunun başlaması gözlənilir…' : L.L.length < 2 ? 'Ən azı bir dost gözlənilir…' : R.fmt === 2 && L.L.length < 4 ? `${L.L.length} oyunçu hazırdır. Boş yerləri botlar tutacaq.` : 'Hamı hazırdır.';
  $('room').hidden = false;
}
document.querySelector('.teams').addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (!b) return; const t = Number(b.dataset.t); if (isHost) setTeam(key, t); else if (hostConn) tx(hostConn, { t: 'team', v: t }); });
$('shuf').onclick = () => { const T = Array.from({ length: R.fmt * 2 }, (_, i) => i % 2).slice(0, Math.max(2, lobby.length)); for (let i = T.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [T[i], T[j]] = [T[j], T[i]]; } lobby.forEach((x, i) => { x.team = T[i]; }); broadcast(); showLobby(); };
function startOnline() {
  if (!canStart()) return; const nm = NAMES.slice(), P = lobby.map(x => ({ key: x.key, name: x.name, team: x.team }));
  if (R.fmt === 1 && P[0].team === P[1].team) P[1].team = 1 - P[0].team;
  [0, 1].forEach(t => { while (P.filter(p => p.team === t).length < R.fmt) P.push({ name: nm.shift(), bot: true, team: t }); }); begin(P);
}
$('startB').onclick = startOnline;
$('roomMenu').onclick = () => { leave(); openMenu(); };
$('copyL').onclick = () => { const l = $('link'); (navigator.clipboard ? navigator.clipboard.writeText(l.value) : Promise.reject()).then(() => toast('Link kopyalandı'), () => { l.select(); toast('Kopyalamaq üçün Ctrl+C basın'); }); };

async function createOnline() {
  leave(); audio(); onl('Bağlantı qurulur…');
  if (!await loadPeer()) { onl('Onlayn kitabxana yüklənmədi. İnterneti yoxlayın.'); return; }
  code = newCode(); const p = peer = new Peer(PFX + code.toLowerCase()); isHost = true;
  p.on('open', () => { if (p !== peer || mode === 'online') return; onl(''); mode = 'online'; lobby = [{ key, name: myName(), team: 0 }]; showLobby(); window.TNT && TNT.room('?otaq=' + code); hbT = setInterval(heartbeat, 1000); });
  p.on('connection', wire);
  p.on('error', e => { if (p !== peer) return; const t = e && e.type; if (t === 'unavailable-id') createOnline(); else if (mode !== 'online') { closeNet(); onl('Bağlantı xətası: ' + (t || e)); } });
  p.on('disconnected', () => { if (p === peer) setTimeout(() => { try { if (p === peer && !p.destroyed) p.reconnect(); } catch (e) {} }, 2000); });
}
let beat = 0;
function heartbeat() {
  const now = Date.now(); beat++;
  if (isHost) {
    conns.slice().forEach(c => { if (now - c.at > (inMatch() ? AWAY : 20000)) drop(c); });
    if (beat % 2 === 0) broadcast();
    if (inMatch()) [0, 1].forEach(t => { const H = M.P.filter(p => p.team === t && p.human); if (inMatch() && H.length && H.every(p => p.gone || (p.off && now - p.off > FORFEIT))) FB.forfeit(S, t); });
  } else if (hostConn) { tx(hostConn, { t: 'ping' }); if (heard && now - heard > 8000) lost(hostConn); }
}
function drop(c, bye) {
  if (!conns.includes(c)) return; conns = conns.filter(x => x !== c); try { c.close(); } catch (e) {}
  const p = M && M.P.find(x => x.key === c.key);
  if (p && inMatch()) { p.off = Date.now(); p.in = null; if (bye) p.gone = true; toast(p.name + (bye ? ' oyundan çıxdı' : ' ilə əlaqə kəsildi, yerinə bot oynayır')); broadcast(); if (bye) heartbeat(); }
  else if (!M) { lobby = lobby.filter(x => x.key !== c.key); broadcast(); showLobby(); }
}
function wire(c) {
  c.at = Date.now();
  c.on('data', m => {
    if (!isHost || !m || typeof m !== 'object') return; c.at = Date.now();
    if (m.t === 'in') {
      const p = M && m.mid === M.mid && c.key && M.P.find(x => x.key === c.key), k = Math.floor(Number(m.n)); if (!p || p.off || !(k >= 0)) return;
      const v = x => Math.max(-1, Math.min(1, Number(x) || 0)), kc = Math.floor(Number(m.kc)) || 0, u = p.in || (p.in = { n: -1, age: 0, kd: kc, latch: 0 }); if (k <= u.n) return;
      u.n = k; u.age = 0; u.x = v(m.x); u.y = v(m.y); u.k = m.k ? 1 : 0; u.kc = kc; return;
    }
    if (m.t === 'ping') { tx(c, { t: 'pong' }); return; }
    if (m.t === 'bye') { drop(c, true); return; }
    if (m.t === 'team' && c.key) { setTeam(c.key, m.v ? 1 : 0); return; }
    if (m.t !== 'hello') return;
    const k = String(m.key || '').slice(0, 60), name = String(m.name || '').trim().slice(0, 14) || 'Oyunçu'; if (k.length < 8 || k === key) return;
    const full = t => { tx(c, { t: 'full', m: t }); }, p = M && M.P.find(x => x.key === k);
    if (M && !p) return full('Oyun artıq başlayıb. Bitəndən sonra yenidən qoşulun.');
    if (p && p.gone) return full('Siz bu oyundan çıxmısınız.');
    if (!M && !lobby.some(x => x.key === k)) { if (lobby.length >= R.fmt * 2) return full(`Otaq doludur (${R.fmt * 2} nəfər)`); let nm = name, j = 2; while (lobby.some(x => x.name === nm)) nm = name.slice(0, 12) + ' ' + j++; lobby.push({ key: k, name: nm, team: cnt(0) <= cnt(1) ? 0 : 1 }); }
    c.key = k; const old = conns.filter(x => x.key === k && x !== c); conns = conns.filter(x => x.key !== k); conns.push(c); old.forEach(x => { try { x.close(); } catch (e) {} });
    if (p) { if (p.off) toast(p.name + ' qayıtdı'); p.off = 0; p.in = null; }
    broadcast(); if (!M) showLobby();
  });
  c.on('close', () => drop(c));
}
/* Şəbəkədən gələnlər: yalnız gözlənilən sahələr */
const str = (x, d) => String(x == null ? '' : x).trim().slice(0, 14) || d, list = (a, k) => (Array.isArray(a) ? a : []).slice(0, k).filter(x => x && typeof x === 'object');
function onMatch(m) {
  const P = list(m.P, 4).map(p => ({ name: str(p.name, 'Oyunçu'), bot: !!p.bot, human: !p.bot, team: p.team ? 1 : 0, off: !!p.off })), me = Math.floor(Number(m.me)); if (P.length < 2 || !P[me]) return;
  const mid = String(m.mid).slice(0, 20); if (!M || M.mid !== mid) { M = { mid, c: FB.cfg(m.c), lvl: readR({ lvl: m.lvl }).lvl, P, me }; S = FB.create(M.c, P.map(p => p.team)); n = 0; hist = []; lastTick = -1; lastSnap = 0; lag = 0; lob = lob || {}; enter(); onl(''); }
  else M.P = P;
}
function onSnap(m) {
  if (!M || m.mid !== M.mid) return; const s = FB.unpack(m.s, M.c, M.P.map(p => p.team)); if (!s || s.tick <= lastTick) return;
  const gap = performance.now() - lastSnap; lastTick = s.tick; lastSnap = performance.now(); const old = S, a = Math.floor(Number(m.a)), k = a < 0 || s.ph === 'over' ? 0 : Math.max(0, Math.min(30, n - a)), me = s.P[M.me];
  lag += (k * STEP - lag) * .08; S = s;
  for (let j = n - k + 1; j <= n; j++) { const h = hist[j % 64]; if (!h) continue; me.ix = h.x; me.iy = h.y; me.k = h.k; FB.step(S, true); }
  const jump = gap > 500 || old.ph !== s.ph && s.ph !== 'play' && s.ph !== 'goal';
  if (!prev.length || jump) { remember(); err = []; return; }
  const O = [old.b, ...old.P]; pos().forEach((o, i) => { const dx = O[i].x - o.x, dy = O[i].y - o.y; prev[i].x -= dx; prev[i].y -= dy; const e = err[i] || (err[i] = { x: 0, y: 0 }); e.x += dx; e.y += dy; if (Math.hypot(e.x, e.y) > 80) e.x = e.y = 0; });
}
function kick(t) { closeNet(); M = S = null; mode = null; $('win').hidden = $('ping').hidden = true; layout(); openMenu(); onl(t); }
function lost(c) {
  if (c !== hostConn || mode !== 'online' || isHost) return;
  hostConn = null; heard = 0; try { c.close(); } catch (e) {}
  if (!M && !lob) { kick('Otaq tapılmadı və ya otaq sahibinin səhifəsi bağlıdır.'); return; }
  if (++tries > 12) { kick('Otaq sahibi ilə əlaqə bərpa olunmadı.'); return; }
  toast('Əlaqə kəsildi, yenidən qoşulur…'); clearTimeout(linkT); linkT = setTimeout(link, 1500);
}
function link() {
  if (!peer || peer.destroyed || isHost) return;
  if (peer.disconnected) { try { peer.reconnect(); } catch (e) {} clearTimeout(linkT); linkT = setTimeout(link, 2500); if (++tries > 12) kick('Otaq sahibi ilə əlaqə bərpa olunmadı.'); return; }
  const c = hostConn = peer.connect(PFX + code.toLowerCase(), { reliable: false, serialization: 'json' }); if (!c) { hostConn = null; return; }
  let ok = false, q = 0;
  c.on('open', () => tx(c, { t: 'hello', key, name: myName() }));
  c.on('data', m => {
    if (c !== hostConn || !m || typeof m !== 'object') return; heard = Date.now(); ok = true; tries = 0;
    if (m.t === 's') { onSnap(m); return; }
    if (m.t === 'full') { kick(String(m.m || 'Otaq doludur').slice(0, 80)); return; }
    if (m.t === 'bye') { const w = inMatch() && M.P[0].team !== M.P[M.me].team; if (w) report('win'); kick('Otaq sahibi otağı bağladı.' + (w ? ' Texniki qələbə sizə yazıldı.' : '')); return; }
    if (m.t !== 'm' && m.t !== 'lob') return; const k = Number(m.q); if (!(k > q)) return; q = k;
    if (m.t === 'm') onMatch(m);
    else { M = S = null; const L = list(m.L, 4).map(x => ({ name: str(x.name, 'Oyunçu'), team: x.team ? 1 : 0 })); lob = { c: readR(m.c), L, mi: Math.floor(Number(m.mi)) }; onl(''); $('win').hidden = $('ping').hidden = true; showLobby(); }
  });
  c.on('close', () => lost(c)); setTimeout(() => { if (!ok) lost(c); }, 12000);
}
async function joinOnline(cd) {
  cd = (cd || '').trim().toUpperCase(); if (!/^[A-Z0-9]{5}$/.test(cd)) { onl('Kod 5 simvoldan ibarət olmalıdır.'); return; }
  leave(); onl('Otağa qoşulur…'); if (!await loadPeer()) { onl('Onlayn kitabxana yüklənmədi. İnterneti yoxlayın.'); return; }
  code = cd; mode = 'online'; const p = peer = new Peer(); let first = true;
  p.on('open', () => { if (p === peer && first) { first = false; link(); hbT = setInterval(heartbeat, 1000); } });
  p.on('error', e => {
    if (p !== peer) return; const t = e && e.type;
    if (t === 'peer-unavailable') { if (M || lob) { if (hostConn) lost(hostConn); } else kick('Bu kodla otaq tapılmadı. Otaq sahibinin səhifəsi açıq olmalıdır.'); }
    else if (!M && !lob) kick('Bağlantı xətası: ' + (t || e));
  });
}
$('mNew').onclick = createOnline;
$('mJoin').onclick = () => { audio(); joinOnline($('code').value); };
$('code').addEventListener('keydown', e => { if (e.key === 'Enter') joinOnline($('code').value); });

/* ---------- rəsm ---------- */
const cv = $('cv'), cx = cv.getContext('2d'), bg = document.createElement('canvas'), view = { w: 0, h: 0, k: 1, rot: false, dpr: 1, id: '' };
const LOOK = [{ out: '#3b7531', a: '#4d8f3b', b: '#579b43', line: '#f2f8ea' }, { out: '#8f5d31', a: '#c68c4f', b: '#cf9759', line: '#fffaf0' }, { out: '#a9c9da', a: '#dcebf3', b: '#e6f2f8', line: '#5b93b8' }];
const X = (x, y) => view.rot ? view.w / 2 + y * view.k : view.w / 2 + x * view.k, Y = (x, y) => view.rot ? view.h / 2 - x * view.k : view.h / 2 + y * view.k;
function layout() {
  const playing = !!M; $('pad').hidden = !(touch && playing); document.body.classList.toggle('tall', touch && playing && innerHeight > innerWidth);
  const r = $('stage').getBoundingClientRect(), c = M ? M.c : R, f = FB.geo(c), dpr = Math.min(2.5, devicePixelRatio || 1); if (!r.width || !r.height) return;
  view.w = r.width; view.h = r.height; view.dpr = dpr; view.rot = r.height > r.width; const L = 2 * (f.w + FB.MX) + 6, H = 2 * (f.h + FB.MY) + 6;
  view.k = view.rot ? Math.min(view.h / L, view.w / H) : Math.min(view.w / L, view.h / H); view.id = c.size + '' + c.surf + c.fmt;
  [cv, bg].forEach(x => { x.width = Math.round(r.width * dpr); x.height = Math.round(r.height * dpr); }); pitch(f, LOOK[c.surf], c.surf);
}
const path = (g, P) => { g.beginPath(); P.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](X(...p), Y(...p))); };
function pitch(f, L, surf) {
  const g = bg.getContext('2d'), k = view.k; g.setTransform(view.dpr, 0, 0, view.dpr, 0, 0); g.fillStyle = L.out; g.fillRect(0, 0, view.w, view.h);
  const N = surf === 1 ? 14 : 10, quad = (x0, y0, x1, y1) => { path(g, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]); g.closePath(); };
  if (surf === 1) for (let i = 0; i < N; i++) { g.fillStyle = i % 2 ? L.a : L.b; quad(-f.w, -f.h + 2 * f.h * i / N, f.w, -f.h + 2 * f.h * (i + 1) / N); g.fill(); }
  else for (let i = 0; i < N; i++) { g.fillStyle = i % 2 ? L.a : L.b; quad(-f.w + 2 * f.w * i / N, -f.h, -f.w + 2 * f.w * (i + 1) / N, f.h); g.fill(); }
  g.strokeStyle = L.line; g.lineWidth = 3 * k; g.lineJoin = 'round'; quad(-f.w, -f.h, f.w, f.h); g.stroke(); path(g, [[0, -f.h], [0, f.h]]); g.stroke();
  g.beginPath(); g.arc(X(0, 0), Y(0, 0), FB.CIRC * k, 0, 7); g.stroke(); g.fillStyle = L.line; g.beginPath(); g.arc(X(0, 0), Y(0, 0), 5 * k, 0, 7); g.fill();
  [-1, 1].forEach(s => {
    g.strokeStyle = L.line; g.lineWidth = 3 * k; const d = f.w + FB.DEPTH, q = Math.min(f.h - 16, f.g + 34), z = f.w - 74; path(g, [[s * f.w, -q], [s * z, -q], [s * z, q], [s * f.w, q]]); g.stroke();
    g.fillStyle = '#0003'; quad(s * f.w, -f.g, s * d, f.g); g.fill(); g.save(); g.clip(); g.strokeStyle = surf === 2 ? '#3a647e88' : '#ffffff70'; g.lineWidth = k;
    for (let t = -f.g * 2; t < f.g * 2; t += 9) { path(g, [[s * f.w, t], [s * d, t + FB.DEPTH]]); g.stroke(); path(g, [[s * f.w, t], [s * d, t - FB.DEPTH]]); g.stroke(); } g.restore();
    g.strokeStyle = '#fff'; g.lineWidth = 3 * k; path(g, [[s * f.w, -f.g], [s * d, -f.g], [s * d, f.g], [s * f.w, f.g]]); g.stroke();
  });
}
function circle(x, y, r) { cx.beginPath(); cx.arc(x, y, r, 0, 7); }
function label(t, x, y, px, me) { cx.font = `${me ? 700 : 600} ${px}px "Sofia Sans",sans-serif`; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.lineWidth = 3.5; cx.strokeStyle = '#0b1410cc'; cx.lineJoin = 'round'; cx.strokeText(t, x, y); cx.fillStyle = me ? '#ffd23f' : '#fff'; cx.fillText(t, x, y); }
let ft = 0;
function draw(t) {
  requestAnimationFrame(draw); pump(); hud(); const dt = Math.min(.05, (t - ft) / 1000); ft = t; const k = view.k; if (!view.w) return;
  cx.setTransform(1, 0, 0, 1, 0, 0); cx.drawImage(bg, 0, 0); cx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
  const c = M ? M.c : R, f = FB.geo(c), dir = S ? S.dir : [1, -1];
  [-1, 1].forEach(s => [-1, 1].forEach(q => { const o = dir[0] === s ? 1 : 0; circle(X(s * f.w, q * f.g), Y(s * f.w, q * f.g), FB.POST * k); cx.fillStyle = FILL[o]; cx.fill(); cx.lineWidth = 2 * k; cx.strokeStyle = '#fff'; cx.stroke(); }));
  if (!S) { ball(0, 0, 0, k); return; }
  const al = paused || S.ph === 'over' ? 1 : Math.min(1, acc / STEP), dec = Math.pow(.0009, dt);
  const P = pos().map((o, i) => { const p = prev[i] || o, e = err[i]; if (e) { e.x *= dec; e.y *= dec; } return { x: p.x + (o.x - p.x) * al + (e ? e.x : 0), y: p.y + (o.y - p.y) * al + (e ? e.y : 0) }; });
  const my = M.P[M.me].team;
  if (S.ph === 'count') {                          // hücum istiqaməti
    const d = S.dir[my]; cx.strokeStyle = '#ffd23f'; cx.lineWidth = 7 * k; cx.lineCap = 'round'; cx.lineJoin = 'round';
    for (let i = 0; i < 3; i++) { cx.globalAlpha = calm ? .8 : .25 + .75 * Math.max(0, Math.sin(t / 160 - i)); const x = d * (f.w * .42 + i * 26); path(cx, [[x, -26], [x + d * 20, 0], [x, 26]]); cx.stroke(); } cx.globalAlpha = 1;
  }
  S.P.forEach((p, i) => {
    const o = P[i + 1], x = X(o.x, o.y), y = Y(o.x, o.y), r = FB.PR * k, me = i === M.me; cx.fillStyle = '#0000003d'; circle(x + 1.5 * k, y + 3 * k, r + 1 * k); cx.fill();
    if (me) { cx.strokeStyle = '#ffd23f'; cx.lineWidth = 2.5 * k; circle(x, y, r + 5.5 * k); cx.stroke(); }
    circle(x, y, r - k); cx.fillStyle = FILL[p.team]; cx.fill(); cx.lineWidth = 3 * k; cx.strokeStyle = p.k ? '#fff' : DARK[p.team]; cx.stroke();
    const num = S.P.slice(0, i + 1).filter(q => q.team === p.team).length; cx.font = `900 ${17 * k}px "Sofia Sans Condensed",sans-serif`; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillStyle = '#fff'; cx.fillText(num, x, y + 1 * k);
  });
  roll += (Math.abs(S.b.vx) + Math.abs(S.b.vy)) * dt * 5 * (S.b.vx < 0 ? -1 : 1); ball(P[0].x, P[0].y, roll, k);
  S.P.forEach((p, i) => { const o = P[i + 1]; label(M.P[i].name + (M.P[i].off ? ' (bot)' : ''), X(o.x, o.y), Y(o.x, o.y) + (FB.PR + 14) * k + 2, Math.max(11, 13 * k), i === M.me); });
  fx = fx.filter(e => t - e.t < (e.r ? 260 : 1100)); fx.forEach(e => {
    const a = Math.max(0, t - e.t) / 1000;
    if (e.r) { cx.globalAlpha = Math.max(0, 1 - a / .26); cx.strokeStyle = '#fff'; cx.lineWidth = 2.5 * k; circle(X(e.x, e.y), Y(e.x, e.y), (12 + a * 90) * k); cx.stroke(); }
    else { const s = (1 - Math.exp(-a * 3)) / 3; cx.globalAlpha = Math.max(0, 1 - a / 1.1); cx.fillStyle = e.c; const x = e.x + e.vx * s, y = e.y + e.vy * s; cx.fillRect(X(x, y) - 3 * k, Y(x, y) - 3 * k, 6 * k, 6 * k); } cx.globalAlpha = 1;
  });
  if (!lead()) $('ping').textContent = Math.round(lag) + ' ms';
}
function ball(bx, by, a, k) {
  const x = X(bx, by), y = Y(bx, by), r = FB.BR * k; cx.fillStyle = '#00000045'; circle(x + 1.5 * k, y + 3 * k, r); cx.fill(); circle(x, y, r - .8 * k); cx.fillStyle = '#fff'; cx.fill();
  cx.save(); cx.clip(); cx.fillStyle = '#1b2420'; circle(x, y, 3 * k); cx.fill(); for (let i = 0; i < 5; i++) { const q = a + i * 1.2566; circle(x + Math.cos(q) * 8.6 * k, y + Math.sin(q) * 8.6 * k, 2.5 * k); cx.fill(); } cx.restore();
  circle(x, y, r - .8 * k); cx.lineWidth = 1.6 * k; cx.strokeStyle = '#1b2420'; cx.stroke();
}
new ResizeObserver(() => layout()).observe($('stage')); addEventListener('resize', layout);
document.querySelector('#rules').addEventListener('change', () => { if (!M) layout(); });
showR(); layout(); requestAnimationFrame(draw);
const q0 = new URLSearchParams(location.search).get('otaq');
if (q0) { $('code').value = q0.toUpperCase(); joinOnline(q0); }
