/* DİNO LABORATORİYASI — simulyasiya: yalnız otağı quran (və ya tək oynayan) hesablayır. Qrafikadan asılı deyil. */
(function () {
  'use strict';
  const { clamp, lerp, wrap, ST, CELLS } = D, R = Math.random, r1 = v => Math.round(v * 10) / 10;
  const Sim = D.Sim = { S: null, P: {}, B: {}, fresh, load, tick, act, ev() {}, players: () => Object.keys(Sim.P).length || 1, brk };
  let S, evT = 0, amb = 0, last = {}, hitAt = {}, pend = 0;
  const open = k => k === 'dome' ? S.ph === 'lab' : !!S.tech[k]; Sim.open = open;
  const inc = (k, n) => { S.cnt[k] = (S.cnt[k] || 0) + (n || 1); };
  const say = (t, k) => Sim.ev({ e: 'say', t, k: k || 'i' });
  const near = (i, x, z, d) => { const p = Sim.P[i]; return p && Math.hypot(p.x - x, p.z - z) < d; };
  const need = n => S.money >= n;
  const pay = n => { S.money = Math.round(S.money - n); };
  const earn = n => { S.money = Math.round(S.money + n); inc('earn', n); };
  const cellHp = () => 46 * (1 + .3 * (Sim.players() - 1));

  function fresh() {
    S = Sim.S = { v: 1, id: Math.random().toString(36).slice(2, 10), t: 0, ph: 'egg', money: 0, know: 0, sh: Array(CELLS).fill(100), str: 0, calm: 0, trem: 0, pow: 1, own: {}, tech: {}, din: [], items: [], hold: {}, inc: [null, null, null], dna: [], q: 0, cnt: {}, tr: [], won: 0, nid: 1, court: null, hat: 0 };
    Sim.B = {}; evT = 100; amb = 5; hitAt = {}; return S;
  }
  function load(s) {
    const b = fresh(); if (s && s.v === 1 && Array.isArray(s.sh) && s.sh.length === CELLS && Array.isArray(s.din)) Object.assign(b, JSON.parse(JSON.stringify(s)));
    S.hold = {}; S.trem = 0; S.hat = 0; S.court = null; S.din.forEach(d => { place(d, (R() - .5) * 14, -36 + (R() - .5) * 10); d.mad = 0; }); return S;
  }
  const place = (d, x, z, y) => { Sim.B[d.id] = { x, z, y: y || 0, a: R() * 6, v: 0, an: 0, t: 0, tx: x, tz: z, w: 1 + R() * 3 }; };
  function drop(k, x, z, d) { if (S.items.length > 40) { const i = S.items.findIndex(t => t.k !== 'egg'); if (i >= 0) S.items.splice(i, 1); } S.items.push({ id: S.nid++, k, x: r1(x), z: r1(z), d: d || 0 }); }
  function born(g, gen, x, z, o) {
    const used = S.din.map(d => d.nm), L = D.NAMES.filter(n => !used.includes(n)), nm = L.length ? L[Math.floor(R() * L.length)] : 'Dino ' + S.nid;
    const d = Object.assign({ id: S.nid++, g, nm, gen, st: 0, gr: 0, fd: 60, jy: 70, hp: 100, tr: 15, sick: 0, mad: 0, bl: 0, how: 'egg' }, o); S.din.push(d); place(d, x, z); see(g); return d;
  }
  function see(g) { D.traits(g).forEach(t => { if (!S.tr.includes(t)) { S.tr.push(t); if (S.tr.length > 1) { say('Yeni əlamət kataloqa yazıldı: ' + D.TRAIT[t], 'g'); S.know += 8; } } }); }

  /* ---------- yumurta ---------- */
  function brk(c, who) {
    if (S.sh[c] <= 0 || D.fixed(c)) return; S.sh[c] = 0; inc('brk'); earn(40); Sim.ev({ e: 'brk', c, i: who });
    if (S.cnt.brk % 9 === 5) { const a = R() * 6.28, r = 5.2 + R() * 2; drop('amber', Math.sin(a) * r, Math.cos(a) * r); say('Qabığın içindən kəhrəba düşdü. Mikroskopa aparın.', 'g'); }
    if (S.cnt.brk >= D.NEED && !S.hat) { S.hat = 7; S.trem = 0; Sim.ev({ e: 'hatch0' }); say('Yumurta açılır! Geri çəkilin!', 'w'); }
  }
  function tremor() {
    S.trem = 7; S.str = 45; S.pow = 0; Sim.ev({ e: 'trem' }); say('Yumurta qəzəbləndi! İşıq söndü, generatoru işə salın.', 'b');
    for (const i in Sim.P) { const p = Sim.P[i], d = Math.hypot(p.x, p.z); if (d < 7) Sim.ev({ e: 'push', i: +i, x: p.x / (d || 1) * 9, z: p.z / (d || 1) * 9 }); }
  }
  function hatch() {
    S.sh = S.sh.map((h, i) => D.fixed(i) ? h : 0); S.ph = 'lab'; S.str = 0; S.hat = 0; const g = D.newGene(R, R() < .6 ? 0 : 1); g.d = g.b; g.s = Math.max(.95, g.s);
    const d = born(g, 1, 0, 0, { fd: 45, how: 'first' }), b = Sim.B[d.id]; b.y = 1; b.leap = 3.4; b.a = Math.PI; earn(150); inc('win'); Sim.ev({ e: 'hatch', id: d.id }); say(d.nm + ' dünyaya gəldi! Bu ' + D.kind(g).toLowerCase() + ' balasıdır.', 'g');
  }

  /* ---------- oyunçunun əməlləri ---------- */
  function act(i, m) {
    const p = Sim.P[i], h = S.hold[i]; if (!p || !m) return; const role = p.role ? 1 : 0;      // 0 laborant, 1 alim
    if (m.q === 'hit') {
      const c = m.c | 0, k = S.own.tool3 ? 3 : S.own.tool2 ? 2 : S.own.tool1 ? 1 : 0, tl = clamp(m.k | 0, 0, k), T = D.TOOLS[tl]; if (S.ph !== 'egg' || c < 0 || c >= CELLS || D.fixed(c) || S.sh[c] <= 0 || S.hat || T.el && !S.pow || !near(i, 0, 0, 7)) return;
      const n = S.t; if (n - (hitAt[i] || 0) < T.r * .6) return; hitAt[i] = n;
      S.sh[c] = Math.max(0, r1(S.sh[c] - T.d * (role ? 1 : 1.25) * 100 / cellHp())); S.str = Math.min(100, S.str + T.st * (last.c === c ? 1.15 : .8) / Math.sqrt(Sim.players())); last.c = c;
      if (S.sh[c] <= 0) { S.sh[c] = .1; brk(c, i); } else Sim.ev({ e: 'hit', c, k: tl, i });
      if (S.str >= 100 && !S.trem && !S.hat) tremor(); return;
    }
    if (m.q === 'pick') { const j = S.items.findIndex(t => t.id === m.id), t = S.items[j]; if (!t || h || !near(i, t.x, t.z, 3.6)) return; S.items.splice(j, 1); S.hold[i] = { k: t.k, d: t.d }; Sim.ev({ e: 'pick', i }); return; }
    if (m.q === 'drop') { if (!h) return; delete S.hold[i]; const f = p.a || 0; let x = p.x - Math.sin(f) * 1.1, z = p.z - Math.cos(f) * 1.1; if (!D.walk(x, z, .3, open)) { x = p.x; z = p.z; } drop(h.k, x, z, h.d); return; }
    if (m.q === 'pet' || m.q === 'feed' || m.q === 'blood' || m.q === 'heal') {
      const d = S.din.find(t => t.id === m.id), b = d && Sim.B[d.id]; if (!b || !near(i, b.x, b.z, 6.5) || b.leap) return;
      if (m.q === 'pet') { if (S.t - (b.pet || -9) < 1.2) return; b.pet = S.t; d.jy = Math.min(100, d.jy + 9); d.tr = Math.min(100, d.tr + 5); inc('pet'); if (d.mad) { d.mad = Math.max(0, d.mad - 6); if (!d.mad) say(d.nm + ' sakitləşdi.', 'g'); } b.an = 4; b.t = 1.4; Sim.ev({ e: 'love', id: d.id }); if (R() < .16 && S.items.filter(t => t.k === 'scale').length < 3) { drop('scale', b.x + 1.2, b.z + .8); } }
      else if (m.q === 'feed') { if (!h || h.k !== 'meat' && h.k !== 'leaf') return; if ((h.k === 'leaf') !== !!d.g.d) { Sim.ev({ e: 'tell', i, t: d.nm + (d.g.d ? ' yalnız yarpaq yeyir.' : ' yalnız ət yeyir.') }); return; } if (d.fd > 92) { Sim.ev({ e: 'tell', i, t: d.nm + ' toxdur.' }); return; } delete S.hold[i]; eat(d, b); d.tr = Math.min(100, d.tr + 6); }
      else if (m.q === 'heal') { if (!h || h.k !== 'med' || !d.sick) return; delete S.hold[i]; d.sick = 0; d.hp = Math.min(100, d.hp + 40); d.tr = Math.min(100, d.tr + 10); inc('heal'); earn(80); Sim.ev({ e: 'love', id: d.id }); say(d.nm + ' sağaldı.', 'g'); }
      else { if (h || d.bl > 0) return; if (d.tr < 20) { Sim.ev({ e: 'tell', i, t: 'Hələ sizə inanmır. Əvvəlcə tumarlayın.' }); return; } d.bl = 60; d.jy = Math.max(0, d.jy - 6); S.hold[i] = { k: 'blood', d: { g: d.g, nm: d.nm, gen: d.gen } }; Sim.ev({ e: 'pick', i }); }
      return;
    }
    if (m.q === 'use') {
      const s = ST[m.s]; if (!s || !near(i, s.x, s.z, 4.6)) return; const err = clamp(m.err | 0, 0, 9);
      if (m.s === 'calm') { if (S.calm > 0 || !S.pow) return; S.calm = 22; if (S.ph === 'egg') S.str = Math.max(0, S.str - 45); else S.din.forEach(d => { d.jy = Math.min(100, d.jy + 8); d.mad = 0; }); Sim.ev({ e: 'lull' }); return; }
      if (m.s === 'gen') { if (S.pow) return; S.pow = 1; inc('fix'); earn(40); Sim.ev({ e: 'pow' }); say('Elektrik qayıtdı.', 'g'); return; }
      if (m.s === 'meat' || m.s === 'leaf' || m.s === 'med') { if (h) return; const c = m.s === 'med' ? 30 : 8; if (!need(c)) { Sim.ev({ e: 'tell', i, t: 'Büdcə çatmır.' }); return; } pay(c); S.hold[i] = { k: m.s, d: 0 }; Sim.ev({ e: 'pick', i }); return; }
      if (m.s === 'micro') { if (!h || !['amber', 'scale', 'blood'].includes(h.k)) return; const v = Math.round({ amber: 10, scale: 14, blood: 18 }[h.k] * (role ? 1.4 : 1) * (S.tech.auto ? 2 : 1) * (err ? .6 : 1)); delete S.hold[i]; S.know += v; earn(h.k === 'amber' ? 90 : 60); inc('an'); say('Nümunə araşdırıldı: +' + v + ' bilik', 'g'); return; }
      if (m.s === 'seq') { if (!h || h.k !== 'blood' || !h.d) return; const v = Math.round(12 * (role ? 1.4 : 1) * (S.tech.auto ? 2 : 1)); delete S.hold[i]; S.know += v; const g = h.d.g, k = JSON.stringify(g); if (!S.dna.some(x => JSON.stringify(x.g) === k)) { S.dna.push({ id: S.nid++, g, nm: h.d.nm, gen: h.d.gen, q: Math.max(40, 100 - err * 15) }); if (S.dna.length > 12) S.dna.shift(); } else { const x = S.dna.find(y => JSON.stringify(y.g) === k); x.q = Math.max(x.q, 100 - err * 15); } inc('seq'); say(h.d.nm + ' üçün DNT profili hazırdır: +' + v + ' bilik', 'g'); return; }
      if (m.s === 'comp') { if (!h || h.k !== 'dung') return; delete S.hold[i]; earn(45); S.know += 3; inc('dung'); Sim.ev({ e: 'coin', i }); return; }
      if (m.s === 'pod') {
        if (!S.tech.clone || h || !S.pow) return; const x = S.dna.find(y => y.id === m.id); if (!x || !need(200)) return; if (S.din.length + eggs() >= D.CAP) { Sim.ev({ e: 'tell', i, t: 'Gümbəzdə yer yoxdur: ən çox ' + D.CAP + ' dinozavr.' }); return; }
        pay(200); const miss = err + (R() * 100 > x.q ? 1 : 0), g = Object.assign(miss ? D.mutate(x.g, R, Math.min(3, miss), S.tech.mut) : Object.assign({}, x.g), m.sx == null ? {} : { sx: m.sx ? 1 : 0 }); inc('clone'); S.hold[i] = { k: 'egg', d: { g, gen: x.gen, how: 'clone', nm: x.nm } }; Sim.ev({ e: 'clone', i }); say(miss ? 'Klon hazırdır, amma DNT-də ' + Math.min(3, miss) + ' mutasiya var.' : 'Qüsursuz klon hazırdır. İnkubatora aparın.', miss ? 'w' : 'g'); return;
      }
      if (/^inc\d$/.test(m.s)) {
        const n = +m.s[3], e = S.inc[n]; if (n && !S.own['inc' + n]) return;
        if (!e) { if (!h || h.k !== 'egg' || !h.d) return; delete S.hold[i]; S.inc[n] = { d: h.d, p: 0, tm: 50, dr: R() < .5 ? -1 : 1 }; Sim.ev({ e: 'pick', i }); return; }
        if (m.d) { e.tm = clamp(e.tm + (m.d > 0 ? 14 : -14), 0, 100); Sim.ev({ e: 'dial', s: n }); } return;
      }
      if (m.s === 'nest') {
        if (h) return; if (!S.tech.gen || S.court) return; const a = S.din.find(d => d.id === m.a), b = S.din.find(d => d.id === m.b); if (!a || !b || a === b || !pair(a, b)) return;
        if (S.din.length + eggs() >= D.CAP) { Sim.ev({ e: 'tell', i, t: 'Gümbəzdə yer yoxdur: ən çox ' + D.CAP + ' dinozavr.' }); return; } S.court = { a: a.id, b: b.id, t: 9 }; Sim.ev({ e: 'court' }); say(a.nm + ' və ' + b.nm + ' yuvaya gedir.', 'i'); return;
      }
      if (m.s === 'gate') { if (S.din.length < 6 || gen() < 3 || S.won) return; S.won = 1; earn(1000); Sim.ev({ e: 'won' }); }
      return;
    }
    if (m.q === 'buy') { const s = D.SHOP.find(x => x.k === m.k); if (!s || S.own[s.k] || !need(s.c) || s.r && !S.own[s.r] || s.t && !S.tech[s.t] || s.ph && s.ph !== S.ph) return; pay(s.c); S.own[s.k] = 1; Sim.ev({ e: 'buy', k: s.k }); say('Alındı: ' + s.n, 'g'); return; }
    if (m.q === 'tech') { const s = D.TECH.find(x => x.k === m.k); if (!s || S.tech[s.k] || S.know < s.c || s.r && !S.tech[s.r]) return; S.know = Math.round(S.know - s.c); S.tech[s.k] = 1; Sim.ev({ e: 'tech', k: s.k }); say('Kəşf: ' + s.n, 'g'); return; }
    if (m.q === 'free') { const j = S.din.findIndex(d => d.id === m.id); if (j < 0 || !S.won || S.din.length < 2) return; const d = S.din[j]; S.din.splice(j, 1); delete Sim.B[d.id]; earn(150 + d.st * 120); say(d.nm + ' qoruğa buraxıldı.', 'g'); return; }
    if (m.q === 'emo') Sim.ev({ e: 'emo', i, k: m.k | 0 });
  }
  const eggs = () => S.inc.filter(Boolean).length + S.items.filter(t => t.k === 'egg').length + Object.values(S.hold).filter(h => h.k === 'egg').length + (S.court ? 1 : 0);
  const gen = () => Math.max(1, ...S.din.map(d => d.gen));
  /* Cütləşmə şərti: hər ikisi yetkin, erkək və dişi, tox və sizə öyrəşmiş */
  const pair = Sim.pair = (a, b) => a.st > 2 && b.st > 2 && a.g.sx !== b.g.sx && !a.sick && !b.sick && a.fd > 35 && b.fd > 35 && a.tr > 35 && b.tr > 35;
  function eat(d, b) { d.fd = Math.min(100, d.fd + 42); d.hp = Math.min(100, d.hp + 6); b.an = 2; b.t = 2.4; inc('feed'); Sim.ev({ e: 'eat', id: d.id }); if (R() < .55) b.poo = 14 + R() * 20; }

  /* ---------- zaman ---------- */
  function tick(dt) {
    if (!S) return; dt = Math.min(dt, 1.2); S.t += dt; for (const i in S.hold) if (!Sim.P[i]) { const h = S.hold[i]; delete S.hold[i]; drop(h.k, h.k === 'egg' ? 22 : 3, h.k === 'egg' ? -3 : 9, h.d); }
    if (S.calm > 0) S.calm = Math.max(0, S.calm - dt); if (S.trem > 0) S.trem = Math.max(0, S.trem - dt);
    if (S.ph === 'egg') { if (!S.hat) S.str = Math.max(0, S.str - dt * .55); else if ((S.hat -= dt) <= 0) { S.hat = 0; hatch(); } }
    else { events(dt); S.din.forEach(d => care(d, dt)); incub(dt); court(dt); robot(dt); pend += dt; if (pend > 20) { pend = 0; const g = S.din.reduce((s, d) => s + (d.jy + d.fd) / 200 * (3 + d.st * 3), 0); if (g >= 1) { earn(g); Sim.ev({ e: 'grant', n: Math.round(g) }); } } }
    S.din.forEach(d => move(d, Sim.B[d.id], dt)); quest();
  }
  function quest() { const q = D.QUEST[S.q]; if (!q) return; const f = q.f(S); if (f[0] >= f[1]) { S.q++; if (q.m) earn(q.m); Sim.ev({ e: 'quest', m: q.m, n: S.q }); } }
  function events(dt) {
    if ((evT -= dt) > 0) return; evT = (75 + R() * 60) * (S.tech.mind ? 1.35 : 1); const L = S.din.filter(d => !d.sick && !d.mad); if (!L.length || S.t < 60) return; const d = L[Math.floor(R() * L.length)], k = R();
    if (k < .35) { d.sick = 1; say(d.nm + ' xəstələndi! Dərman şkafından vaksin gətirin.', 'b'); Sim.ev({ e: 'alarm' }); }
    else if (k < .62 && S.pow) { S.pow = 0; Sim.ev({ e: 'off' }); say('Elektrik kəsildi! İnkubatorlar soyuyur, generatoru işə salın.', 'b'); }
    else if (d.jy < 75 || R() < .35) { if (d.st > 0) { d.mad = 24; say(d.nm + ' qəzəbləndi! Tumarlayın və ya layla konsolunu işə salın.', 'b'); Sim.ev({ e: 'roar', id: d.id }); } }
  }
  function care(d, dt) {
    const sl = S.tech.mind ? .72 : 1; d.fd = Math.max(0, d.fd - dt * .24 * sl); d.jy = Math.max(0, d.jy - dt * .2 * sl * (S.own.ball ? .5 : 1) * (S.items.filter(t => t.k === 'dung').length > 4 ? 1.8 : 1)); if (d.bl > 0) d.bl = Math.max(0, d.bl - dt); if (d.mad > 0) d.mad = Math.max(0, d.mad - dt);
    if (d.sick) d.hp = Math.max(8, d.hp - dt * .5); else if (d.fd < 5) d.hp = Math.max(8, d.hp - dt * .25); else d.hp = Math.min(100, d.hp + dt * .35);
    if (d.st < 3) {
      const ok = d.sick || d.fd < 12 ? 0 : d.fd > 40 && d.jy > 35 ? 1 : .5; d.gr += dt * ok * (S.tech.grow1 ? 1.35 : 1) * (S.tech.grow2 ? 1.35 : 1) / D.GROW[d.st];
      if (d.gr >= 1) { d.gr = 0; d.st++; earn(80 + 60 * d.st); S.know += 10; Sim.ev({ e: 'grow', id: d.id }); say(d.nm + ' böyüdü: indi ' + D.STAGE[d.st] + '.', 'g'); }
    }
  }
  function incub(dt) {
    S.inc.forEach((e, n) => {
      if (!e) return; e.dt = (e.dt || 0) - dt; if (e.dt <= 0) { e.dt = 7 + R() * 9; e.dr = R() < .5 ? -1 : 1; }
      e.tm = clamp(e.tm + (S.pow ? e.dr * .85 : -2.4) * dt, 0, 100); const good = e.tm > 32 && e.tm < 68; e.p += dt * (good ? 1 : .12) / 75;
      if (e.p >= 1) { S.inc[n] = null; const g = e.d.g, d = born(g, e.d.gen, -1 + R() * 2, -24, { how: e.d.how, fd: 50 }); inc('hatch'); if (e.d.how === 'clone') inc('clones'); Sim.ev({ e: 'born', id: d.id, s: n }); say(d.nm + ' çıxdı! ' + D.kind(g) + (e.d.how === 'clone' ? ', ' + e.d.nm + ' adlı dinozavrın klonu.' : ', ' + d.gen + '. nəsil.') + ' Gümbəzdə gəzir.', 'g'); }
    });
  }
  function court(dt) {
    const c = S.court; if (!c) return; const a = S.din.find(d => d.id === c.a), b = S.din.find(d => d.id === c.b); if (!a || !b) { S.court = null; return; } const n = ST.nest, A = Sim.B[a.id], B = Sim.B[b.id];
    A.tx = n.x - 3; A.tz = n.z + 1.5; B.tx = n.x + 3; B.tz = n.z + 1.5; A.w = B.w = 2; c.o = (c.o || 0) + dt; const there = Math.hypot(A.x - A.tx, A.z - A.tz) < 1.6 && Math.hypot(B.x - B.tx, B.z - B.tz) < 1.6;
    if (there || c.o > 40) { A.a = lerp(A.a, A.a + wrap(Math.PI / 2 - A.a), dt * 3); B.a = lerp(B.a, B.a + wrap(-Math.PI / 2 - B.a), dt * 3); if (!c.on) { c.on = 1; Sim.ev({ e: 'love', id: a.id }); Sim.ev({ e: 'love', id: b.id }); } c.t -= dt; if (R() < dt * .7) Sim.ev({ e: 'love', id: R() < .5 ? a.id : b.id }); }
    if (c.t <= 0) { const g = D.cross(a.g, b.g, R, S.tech.mut), gn = Math.max(a.gen, b.gen) + 1; S.court = null; a.fd -= 15; b.fd -= 15; inc('lay'); drop('egg', n.x, n.z + 2.4, { g, gen: gn, how: 'egg', nm: a.nm + ' + ' + b.nm }); Sim.ev({ e: 'lay' }); say('Yuvada yumurta var! İnkubatora aparın.', 'g'); }
  }
  let rb = 0;
  function robot(dt) {
    if (!S.own.robot || !S.pow || (rb -= dt) > 0) return; rb = 9; const L = S.din.filter(d => d.fd < 45).sort((a, b) => a.fd - b.fd)[0]; if (L && need(8)) { pay(8); eat(L, Sim.B[L.id]); Sim.ev({ e: 'bot', id: L.id }); return; }
    const i = S.items.findIndex(t => t.k === 'dung'); if (i >= 0) { const t = S.items[i]; S.items.splice(i, 1); earn(20); Sim.ev({ e: 'bot', x: t.x, z: t.z }); }
  }
  /* ---------- dinozavrın hərəkəti ---------- an: 0 sərbəst, 1 yatır, 2 yeyir, 3 nərə, 4 sevinir */
  function goal(d, b) {
    if (d.mad > 0) { let t = null, m = 40; for (const i in Sim.P) { const p = Sim.P[i], k = Math.hypot(p.x - b.x, p.z - b.z); if (k < m && D.zone(p.x, p.z) !== 'lab' && (p.z < -13 || D.zone(p.x, p.z) === 'hall')) { m = k; t = p; } } if (t) { b.tx = t.x; b.tz = t.z; b.w = .5; return; } }
    for (const i in Sim.P) { const h = S.hold[i], p = Sim.P[i]; if (h && (h.k === 'leaf' && d.g.d || h.k === 'meat' && !d.g.d) && d.fd < 80 && p.z < -10 && Math.hypot(p.x - b.x, p.z - b.z) < 16) { const a = Math.atan2(b.x - p.x, b.z - p.z), r = 1.6 + D.SIZE[d.st] * 1.3; b.tx = p.x + Math.sin(a) * r; b.tz = p.z + Math.cos(a) * r; b.w = .6; b.fol = 1; return; } }
    b.fol = 0; if (b.w > 0) return; b.w = 5 + R() * 9; if (R() < .22 && d.jy > 30 && !d.sick) { b.an = 1; b.t = 8 + R() * 8; b.tx = b.x; b.tz = b.z; return; }
    const o = D.DOME, a = R() * 6.283, r = Math.sqrt(R()) * 15; b.tx = o.x + Math.sin(a) * r; b.tz = o.z + Math.cos(a) * r; if (S.own.ball && R() < .3) { b.tx = 3; b.tz = -30; }
  }
  function move(d, b, dt) {
    if (!b) return; if (b.leap) { b.leap -= dt; if (b.leap < 1) { const k = clamp(1 - b.leap, 0, 1); b.z = -6.5 * k; b.y = lerp(1, 0, k) + Math.sin(k * Math.PI) * 1.3; } else b.an = b.leap < 2.4 ? 3 : 0; if (b.leap <= 0) { b.leap = 0; b.y = 0; b.an = 0; b.z = -6.5; b.tx = 0; b.tz = -26; b.w = 14; } b.v = 0; return; }
    b.w -= dt; if (b.t > 0) { b.t -= dt; if (b.t <= 0) b.an = 0; } if (b.poo) { b.poo -= dt; if (b.poo <= 0) { b.poo = 0; if (b.z < -17) drop('dung', b.x - Math.sin(b.a) * 1.5 * D.SIZE[d.st], b.z - Math.cos(b.a) * 1.5 * D.SIZE[d.st]); } }
    if (!S.court || S.court.a !== d.id && S.court.b !== d.id) goal(d, b); const sz = D.SIZE[d.st] * d.g.s, rad = Math.min(2, .45 + sz * .75); let gx = b.tx, gz = b.tz;
    /* Zal ilə gümbəz arasında keçidin ortasından */
    if (b.z > -17 && gz < -17 || b.z < -17.5 && gz > -13) { if (Math.abs(b.x) > 1.6 || b.z > -11 || b.z < -21) { gx = 0; gz = b.z > -17 ? -12 : -20; if (b.z > -17 && Math.hypot(b.x, b.z) < 9 && Math.abs(b.x) > 2 && b.z > -5) gx = Math.sign(b.x) * 8; } }
    const dx = gx - b.x, dz = gz - b.z, dist = Math.hypot(dx, dz), stop = b.an === 1 || b.an === 2 || b.an === 3 || b.an === 4; let v = 0;
    if (!stop && dist > .5) { const ta = Math.atan2(dx, dz), da = wrap(ta - b.a); b.a = wrap(b.a + clamp(da, -dt * 2.6, dt * 2.6)); const top = (d.mad ? 4.6 : b.fol ? 2.8 : 1.15) * (.75 + sz * .28) * (d.sick ? .5 : 1); v = top * clamp(1.15 - Math.abs(da) * .7, .15, 1) * clamp(dist / 1.5, .35, 1); }
    b.v += (v - b.v) * Math.min(1, dt * 4); if (b.v > .03) {
      const q = { x: b.x + Math.sin(b.a) * b.v * dt, z: b.z + Math.cos(b.a) * b.v * dt }; D.push(q, rad * .8); if (Math.abs(q.x) < 6 && q.z > -6 && q.z < 6) { const h = Math.hypot(q.x, q.z); if (h < 5.6) { q.x *= 5.6 / h; q.z *= 5.6 / h; } }
      for (const e of S.din) if (e !== d) { const o = Sim.B[e.id], m = rad + .45 + D.SIZE[e.st] * .6, ex = q.x - o.x, ez = q.z - o.z, l = Math.hypot(ex, ez); if (l < m && l > .01) { q.x += ex / l * (m - l) * .3; q.z += ez / l * (m - l) * .3; } }
      const r = Math.min(rad, 1.6); if (D.walk(q.x, q.z, r, open)) { b.x = q.x; b.z = q.z; } else if (D.walk(q.x, b.z, r, open)) b.x = q.x; else if (D.walk(b.x, q.z, r, open)) b.z = q.z; else { b.w = 0; if (!D.walk(b.x, b.z, r, open)) { b.x += (0 - b.x) * dt; b.z += (-30 - b.z) * dt * .2; } }
      if (Math.abs(b.x - (b.lx || 0)) + Math.abs(b.z - (b.lz || 0)) < .02 * dt) { b.stk = (b.stk || 0) + dt; if (b.stk > 2) { b.w = 0; b.stk = 0; } } else b.stk = 0; b.lx = b.x; b.lz = b.z;
    }
    if (d.mad > 0) for (const i in Sim.P) { const p = Sim.P[i], l = Math.hypot(p.x - b.x, p.z - b.z); if (l < rad + 1.1 && S.t - (b.hit || 0) > 1.6) { b.hit = S.t; b.an = 3; b.t = 1; Sim.ev({ e: 'push', i: +i, x: (p.x - b.x) / (l || 1) * 11, z: (p.z - b.z) / (l || 1) * 11 }); Sim.ev({ e: 'roar', id: d.id }); } }
  }
  /* Hər oyunçuya gedən yerlər */
  Sim.pack = () => S.din.map(d => { const b = Sim.B[d.id]; return b ? [d.id, r1(b.x * 10) / 10, r1(b.z * 10) / 10, r1(b.y * 10) / 10, r1(b.a * 10) / 10, r1(b.v * 10) / 10, b.an] : null; }).filter(Boolean);
  /* Şəbəkə üçün yüngül nüsxə: ədədlər yuvarlaqlaşır, ona görə yalnız dəyişən açarlar göndərilir */
  Sim.view = () => { const o = Object.assign({}, S), f = Math.round; delete o.t; delete o.id; o.str = f(S.str); o.calm = Math.ceil(S.calm); o.trem = S.trem > 0 ? 1 : 0; o.hat = S.hat > 0 ? 1 : 0; o.court = S.court ? { a: S.court.a, b: S.court.b } : null; o.know = f(S.know); o.sh = S.sh.map(f).map((v, i) => S.sh[i] > 0 && !v ? 1 : v); o.din = S.din.map(d => Object.assign({}, d, { gr: f(d.gr * 100) / 100, fd: f(d.fd), jy: f(d.jy), hp: f(d.hp), tr: f(d.tr), mad: d.mad > 0 ? 1 : 0, bl: Math.ceil(d.bl / 5) * 5 })); o.inc = S.inc.map(e => e && { d: e.d, p: f(e.p * 100) / 100, tm: f(e.tm) }); return o; };
  Sim.save = () => JSON.parse(JSON.stringify(Object.assign({}, S, { hold: {}, items: S.items.concat(Object.values(S.hold).filter(h => h.k === 'egg').map(h => ({ id: S.nid++, k: 'egg', x: 22, z: -3, d: h.d }))) })));
})();
