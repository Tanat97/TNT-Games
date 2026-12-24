/* Oyun dövrəsi, idarəetmə, interfeys */
const $ = id => document.getElementById(id), show = (id, on = true) => { $(id).hidden = !on; };
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---- Yaddaş ---- */
/* Pul saxlanmır: qazanılan cəm (earned) və alınan avadanlıqdan hesablanır ki, platforma cihazları birləşdirə bilsin */
const SAVE = 'xaker-1', COST = [150, 300, 500];
let save = { stars: [], earned: 0, up: { speed: 0, proxy: 0, emp: 0, help: 0 }, mute: false };
try { const s = JSON.parse(localStorage.getItem(SAVE)); if (s) save = { ...save, ...s, up: { ...save.up, ...s.up } }; } catch (e) {}
const money = () => Math.max(0, save.earned - Object.values(save.up).reduce((s, l) => s + COST.slice(0, l).reduce((a, b) => a + b, 0), 0));
const store = () => { try { localStorage.setItem(SAVE, JSON.stringify(save)); } catch (e) {} };
const UPS = {
  speed: ['Sürətli krossovka', 'Hər səviyyə qaçışı 10% sürətləndirir'],
  proxy: ['Proksi zənciri', 'Hər səviyyə izlənməni 13% yavaşladır'],
  emp: ['EMP cihazı', 'Hər səviyyə missiyaya bir EMP əlavə edir'],
  help: ['Köməkçi proqram', 'Hər səviyyə missiyaya bir ipucu əlavə edir']
};

/* ---- Səs ---- */
let ac, mus = 0;
function sfx(n) {
  if (!ac || save.mute) return;
  const S = { key: [[520, 0, .04]], tick: [[330, 0, .06]], ok: [[660, 0, .08], [990, .07, .12]], win: [[523, 0, .1], [659, .1, .1], [784, .2, .1], [1046, .3, .25]], err: [[180, 0, .16, 'sawtooth'], [140, .1, .2, 'sawtooth']], chip: [[880, 0, .06], [1320, .06, .14]], see: [[740, 0, .09, 'square'], [740, .13, .09, 'square']], emp: [[900, 0, .5, 'sine', 90]], lose: [[392, 0, .18, 'triangle'], [330, .18, .18, 'triangle'], [247, .36, .4, 'triangle']] };
  const l = n[0] === 'n' ? [[262 * 2 ** ([0, 2, 4, 5, 7, 9, 11, 12, 14][n[1]] / 12), 0, .25, 'triangle']] : S[n];
  l.forEach(([f, d, len, type = 'square', to]) => tone(f, ac.currentTime + d, len, type, .05, to));
}
function tone(f, t, len, type, vol, to) { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0005, t + len); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len + .02); }
let musT = 0;
setInterval(() => {
  if (!ac || save.mute || document.hidden || ac.state !== 'running') return;
  if (musT < ac.currentTime) musT = ac.currentTime + .05;
  while (musT < ac.currentTime + .5) {
    const s = mus++, bar = (s >> 4) % 4, root = [146.8, 116.5, 130.8, 110][bar], tense = mode === 'play' && G && G.trace > 45;
    if (s % 4 === 0 || (tense && s % 2 === 0)) tone(root / 2, musT, .22, 'triangle', .07);
    if ([0, 3, 6, 10, 12].includes(s % 16)) tone(root * [2, 2.4, 3, 4, 3.6][(s * 7 + bar) % 5], musT, .3, 'triangle', .02);
    musT += tense ? .13 : .17;
  }
}, 150);
const wake = () => { try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch (e) {} };
addEventListener('pointerdown', wake); addEventListener('keydown', wake);

/* ---- Render ---- */
const renderer = new THREE.WebGLRenderer({ canvas: $('cv'), antialias: true });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
let dpr = Math.min(devicePixelRatio || 1, 2), VW = 1, VH = 1;
const hub = buildHub(), cam = new THREE.PerspectiveCamera(38, 1, .1, 120);
function resize() {
  VW = innerWidth; VH = innerHeight; renderer.setPixelRatio(dpr); renderer.setSize(VW, VH, false);
  const wide = VW > 860; hub.cam.aspect = cam.aspect = VW / VH; hub.cam.fov = wide ? 34 : VW / VH < .75 ? 46 : 38;
  hub.cam.setViewOffset(VW, VH, wide ? -VW * .17 : 0, VH * (wide ? .08 : .2), VW, VH);
  cam.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

/* ---- Vəziyyət ---- */
let mode = 'hub', G = null, sel = 0, T = 0, cur = null;
const unlocked = i => i === 0 || save.stars[i - 1] > 0;
sel = Math.min(MISSIONS.length - 1, MISSIONS.findIndex((_, i) => unlocked(i) && !save.stars[i])); if (sel < 0) sel = 0;
const starRow = n => `<span class="stars" aria-label="${n} ulduz">${[1, 2, 3].map(i => `<svg viewBox="0 0 24 24" class="${i <= n ? 'on' : ''}"><path d="M12 2l3 6.6 7.2.8-5.4 4.8 1.6 7.1L12 17.6 5.6 21.3l1.6-7.1L1.8 9.4 9 8.6z"/></svg>`).join('')}</span>`;

function drawHub() {
  $('cash').textContent = money();
  $('cards').innerHTML = MISSIONS.map((m, i) => `<button class="card${i === sel ? ' sel' : ''}" data-i="${i}" ${unlocked(i) ? '' : 'disabled'} style="--a:${m.pal.sky};--b:${m.pal.wall};--c:${m.pal.top}"><i></i><b>${i + 1}. ${m.name}</b>${unlocked(i) ? starRow(save.stars[i] || 0) : '<span class="lk">Bağlıdır</span>'}</button>`).join('');
  const m = MISSIONS[sel];
  $('mname').textContent = m.name; $('mplace').textContent = m.place; $('mbrief').textContent = m.brief;
  $('mdiff').innerHTML = `Çətinlik <span class="dots" aria-label="5-dən ${m.diff}">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= m.diff ? 'on' : ''}"></i>`).join('')}</span>`;
  $('mloot').textContent = `Terminal: ${m.hacks.length}`;
}
$('cards').onclick = e => { const b = e.target.closest('.card'); if (b && !b.disabled) { sel = +b.dataset.i; sfx('key'); drawHub(); $('cards').children[sel].focus({ preventScroll: true }); } };
$('go').onclick = () => start(sel);
function toHub() { mode = 'hub'; G = null; closeHack(); ['hud', 'end', 'pause'].forEach(i => show(i, false)); show('hub'); drawHub(); $('cards').children[sel].scrollIntoView({ inline: 'center', block: 'nearest' }); }

function drawShop() {
  $('cash2').textContent = money();
  $('ups').innerHTML = Object.entries(UPS).map(([k, [n, d]]) => { const l = save.up[k], c = COST[l]; return `<li><div><b>${n}</b><p>${d}</p><span class="dots">${[0, 1, 2].map(i => `<i class="${i < l ? 'on' : ''}"></i>`).join('')}</span></div><button data-k="${k}" ${c === undefined || c > money() ? 'disabled' : ''}>${c === undefined ? 'Tam' : c + ' ₿'}</button></li>`; }).join('');
}
$('shopb').onclick = () => { drawShop(); show('shop'); $('shopx').focus(); };
$('shopx').onclick = () => { show('shop', false); drawHub(); };
$('ups').onclick = e => { const b = e.target.closest('button'); if (!b) return; const k = b.dataset.k, c = COST[save.up[k]]; if (c > money()) return; save.up[k]++; store(); sfx('win'); drawShop(); };
const drawMute = () => document.querySelectorAll('.mute').forEach(b => b.textContent = save.mute ? 'Səs: yox' : 'Səs: var');
document.querySelectorAll('.mute').forEach(b => b.onclick = () => { save.mute = !save.mute; store(); drawMute(); }); drawMute();

/* ---- Missiya ---- */
function start(i) {
  sel = i; const m = MISSIONS[i], L = buildLevel(m);
  G = { m, L, x: L.start[0], y: L.start[1], a: 0, run: 0, trace: 0, peak: 0, chips: 0, done: 0, t: 0, emp: 1 + save.up.emp, help: 1 + save.up.help, empT: 0, zap: 0, zoom: 0, seen: false, sees: 0 };
  mode = 'play'; ['hub', 'end', 'pause', 'shop'].forEach(k => show(k, false)); show('hud');
  $('hname').textContent = m.name; hudAll();
  toast(i === 0 ? 'WASD, oxlar və ya barmağınızla sürüşdürərək hərəkət edin' : 'Sarı ox sizi terminala aparır', i ? 3200 : 7000);
  if (document.activeElement) document.activeElement.blur();
}
function hudAll() {
  const n = G.m.hacks.length; $('obj').textContent = G.done < n ? `Terminalları sındırın: ${G.done} / ${n}` : 'Sarı işığa, çıxışa qaçın!';
  $('chipn').textContent = `Çip: ${G.chips} / ${G.L.chips.length}`; $('empb').textContent = `EMP (${G.emp})`; $('empb').disabled = !G.emp; $('hintb').textContent = `İpucu (${G.help})`; $('hintb').disabled = !G.help;
}
let toastT; function toast(t, ms = 3200) { const e = $('toast'); e.textContent = t; e.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => e.hidden = true, ms); }
function trace(n) { if (!G) return; G.trace = Math.max(0, G.trace + (n > 0 ? n * (1 - .13 * save.up.proxy) : n)); G.peak = Math.max(G.peak, G.trace); if (G.trace >= 100 && mode !== 'end') lose(); }

const keys = {}, KM = { KeyW: 'u', ArrowUp: 'u', KeyS: 'd', ArrowDown: 'd', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r' };
addEventListener('keydown', e => {
  if (mode === 'hack') { if (e.key === 'Escape') return closeHack(true); cur && cur.key(e); return; }
  if (mode === 'hub') { if (e.key === 'Escape') show('shop', false); return; }
  if (e.key === 'Escape') { if (mode === 'play') pause(true); else if (mode === 'pause') pause(false); return; }
  if (mode !== 'play') return;
  if (KM[e.code]) { keys[KM[e.code]] = 1; e.preventDefault(); }
  if ((e.code === 'KeyE' || e.code === 'Enter' || e.code === 'Space') && e.target.tagName !== 'BUTTON') { e.preventDefault(); act(); }
  if (e.code === 'KeyQ') emp();
});
addEventListener('keyup', e => { if (KM[e.code]) keys[KM[e.code]] = 0; });
addEventListener('blur', () => { for (const k in keys) keys[k] = 0; });
let joy = null; const cv = $('cv');
cv.addEventListener('pointerdown', e => { if (mode !== 'play') return; joy = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }; try { cv.setPointerCapture(e.pointerId); } catch (_) {} const s = $('stick'); s.hidden = false; s.style.left = e.clientX + 'px'; s.style.top = e.clientY + 'px'; s.firstElementChild.style.transform = ''; });
cv.addEventListener('pointermove', e => { if (!joy || e.pointerId !== joy.id) return; let x = e.clientX - joy.x, y = e.clientY - joy.y; const l = Math.hypot(x, y), k = l > 44 ? 44 / l : 1; joy.dx = x * k / 44; joy.dy = y * k / 44; $('stick').firstElementChild.style.transform = `translate(${x * k}px,${y * k}px)`; });
const joyEnd = () => { joy = null; $('stick').hidden = true; }; cv.addEventListener('pointerup', joyEnd); cv.addEventListener('pointercancel', joyEnd);
$('actb').onclick = () => act(); $('empb').onclick = () => { emp(); $('empb').blur(); }; $('pauseb').onclick = () => pause(true); $('resume').onclick = () => pause(false); $('restart').onclick = () => start(sel); $('quit').onclick = toHub;
function pause(on) { mode = on ? 'pause' : 'play'; show('pause', on); if (on) $('resume').focus(); else document.activeElement.blur(); }
document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'play') pause(true); });

const nearTerm = () => G.L.terms.find(t => !t.ok && Math.hypot(t.x - G.x, t.y - G.y) < 1.45);
function act() { const t = mode === 'play' && nearTerm(); if (t) openHack(t); }
function emp() {
  if (mode !== 'play' || !G.emp) return; G.emp--; G.empT = .001; sfx('emp'); hudAll();
  G.L.guards.forEach(g => { if (Math.hypot(g.x - G.x, g.y - G.y) < 5.5) g.stun = 6; }); toast('EMP: yaxındakı mühafizə 6 saniyə söndü');
}

/* ---- Sındırma pəncərəsi ---- */
function openHack(t) {
  mode = 'hack'; for (const k in keys) keys[k] = 0; joyEnd(); G.term = t; const [k, lv] = G.m.hacks[t.n - 1];
  G.chain = k === 'boss' ? ['lock', 'caesar', 'memory'] : [k]; G.stage = 0; G.lv = lv; show('hack'); stage();
}
function stage() {
  const k = G.chain[G.stage], me = G, body = $('hbody'); if (cur && cur.stop) cur.stop(); cur = null;
  $('htitle').textContent = (G.chain.length > 1 ? `DİV, qat ${G.stage + 1} / 3: ` : '') + HACK_INFO[k][0]; $('hinfo').textContent = HACK_INFO[k][1]; $('hsay').textContent = '';
  const el = document.createElement('div'); el.className = 'hk ' + k; body.replaceChildren(el);
  cur = HACKS[k](el, G.lv, {
    sfx, say: s => $('hsay').textContent = s, err: n => { if (G !== me) return; sfx('err'); trace(n); $('hack').classList.remove('shake'); void $('hack').offsetWidth; $('hack').classList.add('shake'); },
    win: () => { sfx('win'); $('hsay').textContent = 'Giriş açıldı!'; setTimeout(() => { if (G !== me || mode !== 'hack') return; if (++G.stage < G.chain.length) stage(); else hacked(); }, 650); }
  });
}
function hacked() {
  const t = G.term; closeHack(); mode = 'play'; t.done(); G.done++;
  let op = false; G.L.doors.forEach(d => { if (d.n === t.n) { d.open = op = true; G.L.solid[d.y][d.x] = G.L.blind[d.y][d.x] = false; } });
  const all = G.done === G.m.hacks.length; if (all) { G.L.exit.beam.visible = true; G.L.exit.pad.material.color.set('#ffc545'); }
  toast(all ? 'Bütün terminallar açıldı. Çıxışa qaçın!' : op ? 'Yeni qapı açıldı' : 'Terminal sındırıldı'); hudAll();
}
function closeHack(back) { if (cur && cur.stop) cur.stop(); cur = null; $('hbody').replaceChildren(); show('hack', false); if (back && G) { mode = 'play'; toast('Bağlantı kəsildi'); } if (document.activeElement) document.activeElement.blur(); }
$('hackx').onclick = () => closeHack(true);
$('hintb').onclick = () => { if (!cur || !G.help) return; G.help--; hudAll(); cur.hint(); };

/* ---- Nəticə ---- */
function lose() { closeHack(); mode = 'end'; sfx('lose'); endPanel(false); }
function win() {
  mode = 'end'; sfx('win'); const clean = G.peak < 50, all = G.chips === G.L.chips.length, st = 1 + clean + all, old = save.stars[sel] || 0;
  const pay = Math.round((60 + sel * 30) * (old ? .4 : 1)) + G.chips * 25 + (clean ? 40 : 0);
  save.earned += pay; save.stars[sel] = Math.max(old, st); store();
  if (!old && window.TNT) TNT.report('xaker', { result: 'win', mode: 'bot', level: sel < 3 ? 0 : sel < 6 ? 1 : 2 });   // hər missiyanın ilk keçilişi endPanel(true, st, pay, clean, all);
}
function endPanel(ok, st, pay, clean, all) {
  const last = sel === MISSIONS.length - 1; $('end').className = 'modal ' + (ok ? 'ok' : 'bad');
  $('etitle').textContent = ok ? (last ? 'DİV söndü. Şəhər azaddır!' : 'Missiya tamamlandı') : 'Sizi tapdılar!';
  $('ebody').innerHTML = ok ? `${starRow(st)}<ul><li class="y">Bütün terminallar sındırıldı</li><li class="${clean ? 'y' : ''}">İzlənmə 50%-dən aşağı (ən çoxu ${Math.round(G.peak)}%)</li><li class="${all ? 'y' : ''}">Çiplər: ${G.chips} / ${G.L.chips.length}</li></ul><p class="pay">+${pay} ₿</p><p class="tip"><b>Real həyatda:</b> ${G.m.tip}</p>` : '<p>İzlənmə 100%-ə çatdı. Robotların qırmızı işığından uzaq durun, kameranın dönməsini gözləyin, çətin yerdə EMP işlədin. Bazada avadanlığınızı da gücləndirə bilərsiniz.</p>';
  $('nextb').textContent = ok && !last ? 'Növbəti missiya' : ok ? 'Yenidən oyna' : 'Yenidən cəhd et'; $('nextb').onclick = () => start(ok && !last ? sel + 1 : sel);
  setTimeout(() => { if (mode === 'end') { show('end'); $('nextb').focus(); } }, ok ? 900 : 700);
}
$('baseb').onclick = () => { if (save.stars[sel] && sel < MISSIONS.length - 1) sel++; toHub(); };

/* ---- Simulyasiya ---- */
const blind = (x, y) => { const r = G.L.blind[Math.round(y)]; return !r || r[Math.round(x)] !== false; };
const ray = (x, y, a, R) => { const c = Math.cos(a), s = Math.sin(a); let d = .1; while (d < R && !blind(x + c * d, y + s * d)) d += .1; return Math.min(d, R); };
const adiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const solid = (x, y) => { const r = .27; for (const [a, b] of [[-r, -r], [r, -r], [-r, r], [r, r]]) { const q = G.L.solid[Math.round(y + b)]; if (!q || q[Math.round(x + a)] !== false) return true; } return false; };

function step(dt) {
  const L = G.L; G.t += dt;
  let vx = (keys.r | 0) - (keys.l | 0), vy = (keys.d | 0) - (keys.u | 0); if (joy && !vx && !vy) { vx = joy.dx; vy = joy.dy; }
  const l = Math.hypot(vx, vy), sp = 3.3 * (1 + .1 * save.up.speed); if (l > 1) { vx /= l; vy /= l; }
  G.run += ((l > .12 ? Math.min(1, l) : 0) - G.run) * Math.min(1, dt * 12);
  if (l > .12) {
    const nx = G.x + vx * sp * dt, ny = G.y + vy * sp * dt; if (!solid(nx, G.y)) G.x = nx; else slide('y', vx, vy, dt); if (!solid(G.x, ny)) G.y = ny; else slide('x', vx, vy, dt);
    G.a += adiff(Math.atan2(vx, vy), G.a) * Math.min(1, dt * 14);
  }
  let seen = false; const im = v => Math.min(1, dt * v);
  for (const g of L.guards) {
    g.see = false; if (g.stun > 0) { g.stun -= dt; continue; }
    const dx = G.x - g.x, dy = G.y - g.y, D = Math.hypot(dx, dy), ang = Math.atan2(dy, dx);
    g.see = g.k === 'drone' ? D < 1.4 : D < g.fan.range && (D < .55 || Math.abs(adiff(ang, g.a)) < g.fan.half) && ray(g.x, g.y, ang, D) >= D - .15;
    if (g.see) { seen = true; trace(dt * (g.k === 'cam' ? 34 : 42)); if (mode !== 'play') return; }
    if (g.k === 'cam') { if (g.see) g.a += adiff(ang, g.a) * im(2); else g.a += adiff(g.base + Math.sin(G.t * .75 + g.x) * .85, g.a) * im(3); }
    else if (g.see && g.k === 'bot') g.a += adiff(ang, g.a) * im(5);
    else if (g.wait > 0) g.wait -= dt;
    else {
      const p = g.p[(g.i + 1) % g.p.length], ex = p[0] - g.x, ey = p[1] - g.y, d = Math.hypot(ex, ey), want = Math.atan2(ey, ex), s = g.v * dt;
      if (d < .02) { g.i = (g.i + 1) % g.p.length; g.wait = .35; } else { const q = adiff(want, g.a); g.a += q * im(5); if (Math.abs(q) < .5 || g.k === 'drone') { g.x += ex / d * Math.min(s, d); g.y += ey / d * Math.min(s, d); } }
    }
  }
  if (seen && !G.seen) sfx('see'); G.seen = seen;
  G.zap -= dt;
  for (const z of L.lasers) { z.on = (G.t + z.ph) % 3 < 1.6; z.b.visible = z.on; if (z.on && G.zap <= 0 && Math.abs(z.x - G.x) < .55 && Math.abs(z.y - G.y) < .55 && (z.b.parent.rotation.y ? Math.abs(z.x - G.x) : Math.abs(z.y - G.y)) < .3) { G.zap = 1; sfx('err'); toast('Lazerə toxundunuz! Sönməsini gözləyin'); trace(26); if (mode !== 'play') return; } }
  if (!seen) trace(-3 * dt);
  L.chips.forEach(c => { if (!c.got && Math.hypot(c.x - G.x, c.y - G.y) < .6) { c.got = true; c.g.visible = false; G.chips++; sfx('chip'); hudAll(); } });
  if (G.done === G.m.hacks.length && Math.hypot(L.exit.x - G.x, L.exit.y - G.y) < .55) win();
}
/* küncə ilişəndə tunelə yumşaq yönəlt */
function slide(ax, vx, vy, dt) { if (ax === 'y' && Math.abs(vy) < .2) { const c = Math.round(G.y), s = Math.sign(vx); if (G.L.solid[c]?.[Math.round(G.x + s * .6)] === false) G.y += Math.sign(c - G.y) * Math.min(Math.abs(c - G.y), dt * 2); } if (ax === 'x' && Math.abs(vx) < .2) { const c = Math.round(G.x), s = Math.sign(vy); if (G.L.solid[Math.round(G.y + s * .6)]?.[c] === false) G.x += Math.sign(c - G.x) * Math.min(Math.abs(c - G.x), dt * 2); } }

/* ən yaxın çatıla bilən hədəfə yol: ox bu yolu göstərir */
function route() {
  const L = G.L, all = G.done === G.m.hacks.length, k0 = Math.round(G.y) * L.W + Math.round(G.x), prev = new Map([[k0, -1]]), q = [k0];
  for (let i = 0; i < q.length; i++) {
    const k = q[i], x = k % L.W, y = k / L.W | 0;
    if (all ? x === L.exit.x && y === L.exit.y : L.terms.some(t => !t.ok && Math.abs(t.x - x) + Math.abs(t.y - y) === 1)) { const p = []; for (let j = k; j !== -1; j = prev.get(j)) p.unshift([j % L.W, j / L.W | 0]); return p; }
    for (const d of [1, -1, L.W, -L.W]) { const j = k + d; if (!prev.has(j) && L.solid[j / L.W | 0]?.[j % L.W] === false) { prev.set(j, k); q.push(j); } }
  }
  return [];
}

function draw(dt) {
  const L = G.L, me = L.me; me.g.position.set(G.x, 0, G.y); me.g.rotation.y = G.a; me.pose(T, mode === 'play' ? G.run : 0, mode === 'hack');
  if (mode === 'hack' && G.term) me.g.rotation.y = Math.atan2(G.term.x - G.x, G.term.y - G.y);
  if (mode === 'end' && G.done === G.m.hacks.length && G.trace < 100) { me.g.position.y = Math.min(3, (G.fly = (G.fly || 0) + dt * 2.5)); me.g.rotation.y = T * 6; }
  for (const g of L.guards) {
    const M = g.m, st = g.stun > 0; M.g.position.set(g.x, 0, g.y); M.bang.visible = !!g.see; M.bang.position.x = g.see ? Math.sin(T * 40) * .03 : 0;
    if (g.k === 'bot') { M.g.rotation.y = Math.PI / 2 - g.a; M.b.rotation.z = st ? .35 : Math.sin(T * 5 + g.v) * .03; M.wheel.rotation.x += st || g.wait > 0 ? 0 : dt * 6; M.eye.material.color.set(st ? '#55696d' : '#f2452d'); }
    if (g.k === 'cam') M.b.rotation.set(st ? .8 : .3, Math.PI / 2 - g.a, 0, 'YXZ');
    if (g.k === 'drone') { M.b.position.y = (st ? .5 : 1.75) + Math.sin(T * 3) * .06; if (!st) M.rot.forEach((r, i) => r.rotation.y = T * 30 + i); M.g.children[1].visible = M.spot.visible = !st; }
    if (g.fan) {
      const f = g.fan, p = f.q.geometry.attributes.position; f.q.visible = !st; f.q.material.color.set(g.see ? '#ff1f1f' : '#ff6a3d');
      if (!st) { p.setXYZ(0, g.x, 0, g.y); for (let i = 0; i <= f.n; i++) { const a = g.a - f.half + i / f.n * f.half * 2, d = ray(g.x, g.y, a, f.range); p.setXYZ(i + 1, g.x + Math.cos(a) * d, 0, g.y + Math.sin(a) * d); } p.needsUpdate = true; }
    }
  }
  L.doors.forEach(d => { const y = d.open ? -.62 : .5; d.d.position.y += (y - d.d.position.y) * Math.min(1, dt * 5); });
  L.chips.forEach((c, i) => { c.b.rotation.y = T * 2 + i; c.b.position.y = .48 + Math.sin(T * 3 + i) * .07; });
  L.terms.forEach((t, i) => { if (!t.ok) { t.mark.position.y = 1.7 + Math.sin(T * 3 + i) * .08; if ((frame + i) % 6 === 0) t.tex.redraw((c, w, h) => drawCode(c, w, h, T)); } });
  if (frame % 8 === 0) L.leds.forEach((x, i) => x.visible = Math.sin(T * 6 + i * 1.7) > -.5);
  if (G.empT) { G.empT += dt * 1.6; L.emp.visible = G.empT < 1; L.emp.position.set(G.x, .3, G.y); const s = G.empT * 5.5; L.emp.scale.set(s, s, 1); if (G.empT > 1) G.empT = 0; }
  if (!G.path || frame % 8 === 0) G.path = route(); const tg = G.path[Math.min(2, G.path.length - 1)]; L.arrow.visible = mode === 'play' && !!tg && !nearTerm(); L.arrow.position.set(G.x, 0, G.y); if (tg) L.arrow.rotation.y += adiff(Math.atan2(tg[0] - G.x, tg[1] - G.y), L.arrow.rotation.y) * Math.min(1, dt * 8);
  // kamera
  G.zoom += ((mode === 'hack' ? .62 : 1) - G.zoom) * Math.min(1, dt * (still ? 60 : 3)); const a = VW / VH, far = (a < .8 ? 16 : a < 1.2 ? 15 : 13.5) * (1 + (1 - Math.min(1, G.zoom)) * 1.1 * (G.done || G.t > 1.5 ? -.38 : 1));
  const hw = Math.min(L.W / 2 - .5, Math.max(1.2, far * a * .345 * .72)), cx = Math.max(hw, Math.min(L.W - 1 - hw, G.x)), cy = Math.max(3, Math.min(L.H - 3.2, G.y));
  G.cx = G.cx === undefined ? cx : G.cx + (cx - G.cx) * Math.min(1, dt * 5); G.cy = G.cy === undefined ? cy : G.cy + (cy - G.cy) * Math.min(1, dt * 5);
  const sh = G.seen && mode === 'play' && !still ? Math.sin(T * 60) * .04 : 0;
  cam.position.set(G.cx + sh, far * .83, G.cy + far * .6); cam.lookAt(G.cx + sh, 0, G.cy + .1);
  L.sun.position.set(G.cx - 6, 14, G.cy + 5); L.sun.target.position.set(G.cx, 0, G.cy);
  // HUD
  const tr = Math.min(100, G.trace); document.querySelectorAll('.tbar i').forEach(b => b.style.width = tr + '%'); document.querySelectorAll('.tval').forEach(b => b.textContent = Math.round(tr) + '%');
  show('hud', mode !== 'hack'); $('hud').classList.toggle('hot', G.seen || tr > 70); show('actb', mode === 'play' && !!nearTerm());
}

let last = 0, frame = 0, slow = 0;
function tickAll(dt) {
  T += dt; frame++;
  if (mode === 'play') step(dt);
  if (mode === 'hack') { trace(dt * G.m.rate); if (cur && cur.tick) cur.tick(dt); }
  if (G) { draw(dt); renderer.render(G.L.S, cam); } else { hub.step(T, still); renderer.render(hub.S, hub.cam); }
}
function loop(now) {
  requestAnimationFrame(loop); const raw = (now - last) / 1000; last = now; tickAll(Math.min(.05, raw));
  if (raw < .2) { slow = slow * .97 + raw * .03; if (slow > .03 && dpr > .8 && frame > 90) { dpr = Math.max(.75, dpr * .75); slow = 0; frame = 0; resize(); } }
}
drawHub(); show('load', false); show('hub'); requestAnimationFrame(loop);
