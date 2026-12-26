/* DİNO LABORATORİYASI — ortaq məlumat: xəritə, alətlər, elm, genlər. Həm oyunçu, həm də simulyasiya (sim.js) bunu oxuyur. */
(function () {
  'use strict';
  const D = window.D = {};
  D.clamp = (v, a, b) => v < a ? a : v > b ? b : v; D.lerp = (a, b, t) => a + (b - a) * t;
  D.wrap = a => { while (a > Math.PI) a -= 6.28318531; while (a < -Math.PI) a += 6.28318531; return a; };
  D.rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  D.MAX = 8;
  D.COL = ['#ff8a3d', '#39b8ff', '#7ee05a', '#ff5f8e', '#ffd23f', '#a884ff', '#2fe0c0', '#ff5148'];

  /* ---------- xəritə ---------- x sağa, z cənuba; metrlə */
  const DOME = D.DOME = { x: 0, z: -38, r: 22 };
  D.ROOMS = {
    hall: { x0: -13, x1: 13, z0: -13, z1: 13, h: 10.5 }, lab: { x0: -29, x1: -14, z0: -10, z1: 6, h: 4.2 }, clone: { x0: 14, x1: 29, z0: -10, z1: 6, h: 4.2 },
    food: { x0: -13, x1: -1, z0: 14, z1: 24, h: 3.9 }, power: { x0: 1, x1: 13, z0: 14, z1: 24, h: 3.9 }
  };
  /* Keçidlər: iki otağı birləşdirən düzbucaqlılar; k — açılma şərti */
  D.GATES = [
    { id: 'lab', x0: -14.6, x1: -12.4, z0: -4, z1: 0, ax: 'x' }, { id: 'clone', x0: 12.4, x1: 14.6, z0: -4, z1: 0, ax: 'x', k: 'clone' },
    { id: 'food', x0: -9, x1: -5, z0: 12.4, z1: 14.6, ax: 'z' }, { id: 'power', x0: 5, x1: 9, z0: 12.4, z1: 14.6, ax: 'z' },
    { id: 'dome', x0: -4.5, x1: 4.5, z0: -19, z1: -12.4, ax: 'z', k: 'dome' }
  ];
  /* Stansiyalar: x, z, bucaq (ön tərəf), məsafə */
  D.ST = {
    calm: { x: -12.1, z: 5.5, a: Math.PI / 2, n: 'Layla konsolu' }, shop: { x: 12.1, z: 5.5, a: -Math.PI / 2, n: 'Təchizat terminalı' },
    micro: { x: -28, z: -6, a: Math.PI / 2, n: 'Mikroskop' }, seq: { x: -28, z: 1.5, a: Math.PI / 2, n: 'DNT sekvenatoru' }, tech: { x: -21.5, z: -9.4, a: 0, n: 'Tədqiqat lövhəsi' },
    meat: { x: -12, z: 19.5, a: Math.PI / 2, n: 'Ət soyuducusu' }, leaf: { x: -7, z: 23.2, a: Math.PI, n: 'Yarpaq qutusu' }, med: { x: -2, z: 19.5, a: -Math.PI / 2, n: 'Dərman şkafı' },
    gen: { x: 7, z: 22.6, a: Math.PI, n: 'Generator' },
    pod: { x: 21.5, z: -9, a: 0, n: 'Klon kapsulu' }, inc0: { x: 28, z: -6.5, a: -Math.PI / 2, n: 'İnkubator 1' }, inc1: { x: 28, z: -2.2, a: -Math.PI / 2, n: 'İnkubator 2' }, inc2: { x: 28, z: 2.1, a: -Math.PI / 2, n: 'İnkubator 3' },
    nest: { x: -12, z: -43, a: 0, n: 'Yuva' }, comp: { x: 8.5, z: -20.2, a: Math.PI, n: 'Kompost qurğusu' }, gate: { x: 0, z: -59, a: 0, n: 'Qoruq qapısı' }
  };
  D.EGG = { x: 0, y: 2.78, z: 0, r: 1.75 }; D.RING = { r0: 2.75, r1: 4.5, h: 1.9 }; D.RAMP = { x0: 4.3, x1: 9.6, w: 1 };
  /* Maneələr: [x, z, radius] */
  const OB = D.OB = [[0, 0, 2.35], [21.5, -9, 1.3], [-12, -43, 1.9], [7, 22.8, 1.5], [21.5, -1.6, 1.0], [-21.5, -1.8, 1.25], [0, -59.6, 1.2], [8.5, -20, 1]];
  const rr = D.rng(77); D.TREES = [];
  for (let i = 0; i < 400 && D.TREES.length < 17; i++) { const a = rr() * 6.283, r = 7 + rr() * 13.5, x = DOME.x + Math.sin(a) * r, z = DOME.z + Math.cos(a) * r; if (Math.abs(x) < 4 && z > -30 || Math.hypot(x + 12, z + 43) < 5 || Math.hypot(x - 9, z + 40) < 7.5 || Math.hypot(x, z + 59) < 4.5 || Math.hypot(x - 8.5, z + 20) < 3.5 || D.TREES.some(t => Math.hypot(t.x - x, t.z - z) < 4)) continue; D.TREES.push({ x, z, k: D.TREES.length % 3, s: .8 + rr() * .5, a: rr() * 6.283 }); }
  D.TREES.forEach(t => OB.push([t.x, t.z, t.k === 2 ? 1 : .45]));
  D.POND = { x: 9, z: -40, r: 4.6 };

  /* Nöqtə yeriməlidirmi? r — bədənin radiusu, open(k) — keçid açıqdırmı */
  D.walk = (x, z, r, open) => {
    for (const k in D.ROOMS) { const q = D.ROOMS[k]; if (x > q.x0 + r && x < q.x1 - r && z > q.z0 + r && z < q.z1 - r) return true; }
    for (const g of D.GATES) if (!g.k || open(g.k)) { const px = g.ax === 'z' ? r : 0, pz = g.ax === 'x' ? r : 0; if (x > g.x0 - (g.ax === 'x' ? r : 0) + px && x < g.x1 + (g.ax === 'x' ? r : 0) - px && z > g.z0 - (g.ax === 'z' ? r : 0) + pz && z < g.z1 + (g.ax === 'z' ? r : 0) - pz) return true; }
    return open('dome') && Math.hypot(x - DOME.x, z - DOME.z) < DOME.r - r;
  };
  D.push = (p, r, skip) => { for (let i = skip || 0; i < OB.length; i++) { const o = OB[i], dx = p.x - o[0], dz = p.z - o[1], m = o[2] + r, d = Math.hypot(dx, dz); if (d < m && d > .001) { p.x = o[0] + dx / d * m; p.z = o[1] + dz / d * m; } } };
  /* Döşəmənin hündürlüyü: yumurtanın ətrafındakı körpü və ona qalxan maili yol */
  D.floor = (x, z, y) => { const d = Math.hypot(x, z), R = D.RING, M = D.RAMP; let h = 0; if (d > R.r0 && d < R.r1 && R.h <= y + .5) h = R.h; if (x > M.x0 && x < M.x1 && Math.abs(z) < M.w) { const q = R.h * D.clamp((M.x1 - x) / (M.x1 - R.r1), 0, 1); if (q <= y + .5) h = Math.max(h, q); } return h; };
  D.under = (x, z, y) => { const M = D.RAMP; if (x <= M.x0 || x >= M.x1 || Math.abs(z) > M.w + .25) return false; const q = D.RING.h * (M.x1 - x) / (M.x1 - D.RING.r1); return q > y + .5 && q < y + 1.85; };
  D.zone = (x, z) => { for (const k in D.ROOMS) { const q = D.ROOMS[k]; if (x >= q.x0 - .5 && x <= q.x1 + .5 && z >= q.z0 - .5 && z <= q.z1 + .5) return k; } return 'dome'; };

  /* ---------- yumurta qabığı: 96 parça ---------- */
  const N = D.CELLS = 96; D.cells = [];
  for (let i = 0; i < N; i++) { const y = 1 - (i + .5) / N * 2, r = Math.sqrt(1 - y * y), a = i * 2.39996323; D.cells.push([Math.cos(a) * r, y, Math.sin(a) * r]); }
  D.fixed = i => D.cells[i][1] < -.7; D.CAN = D.cells.filter((c, i) => !D.fixed(i)).length; D.NEED = Math.round(D.CAN * .72);
  /* İstiqamətdən parça: [ən yaxın, kənara məsafə] */
  D.cellOf = (x, y, z) => { const n = .05; x += n * Math.sin(y * 17 + z * 11) + .025 * Math.sin(z * 41 + y * 23); y += n * Math.sin(z * 15 + x * 13) + .025 * Math.sin(x * 37 + z * 29); z += n * Math.sin(x * 16 + y * 12) + .025 * Math.sin(y * 43 + x * 31); let b = 9, c = 9, k = 0; for (let i = 0; i < N; i++) { const q = D.cells[i], d = (x - q[0]) ** 2 + (y - q[1]) ** 2 + (z - q[2]) ** 2; if (d < b) { c = b; b = d; k = i; } else if (d < c) c = d; } return [k, Math.sqrt(c) - Math.sqrt(b)]; };
  /* Vahid istiqamət → yumurtanın səthi */
  D.eggP = (x, y, z, s) => { const R = D.EGG.r * (s || 1), t = 1 - .17 * y - .05 * y * y; return [x * R * t, y * R * 1.33, z * R * t]; };

  /* ---------- alətlər və mağaza ---------- */
  D.TOOLS = [
    { n: 'Geoloji çəkic', d: 12, r: .46, st: 1.5 }, { n: 'Titan külüng', d: 24, r: .56, st: 2.2, cost: 250 },
    { n: 'Pnevmatik qazma', d: 9, r: .12, st: .5, cost: 500, el: 1 }, { n: 'Plazma kəsici', d: 14, r: .12, st: .3, cost: 900, el: 1 }
  ];
  D.SHOP = [
    { k: 'tool1', n: 'Titan külüng', d: 'Hər zərbə iki dəfə güclüdür. Bütün komanda alır.', c: 250 },
    { k: 'tool2', n: 'Pnevmatik qazma', d: 'Düyməni basılı saxlayın, fasiləsiz qazır. Elektrik lazımdır.', c: 500, r: 'tool1' },
    { k: 'tool3', n: 'Plazma kəsici', d: 'Ən sürətli alət, yumurtanı az narahat edir. Elektrik lazımdır.', c: 900, r: 'tool2' },
    { k: 'ball', n: 'Oyun topu', d: 'Dinozavrlar darıxmır: əhval iki dəfə yavaş düşür.', c: 300, ph: 'lab' },
    { k: 'robot', n: 'Köməkçi dron', d: 'Ən ac dinozavrı özü yemləyir və peyini yığır.', c: 900, ph: 'lab' },
    { k: 'inc1', n: 'İkinci inkubator', d: 'Eyni vaxtda daha bir yumurta yetişir.', c: 500, t: 'clone' },
    { k: 'inc2', n: 'Üçüncü inkubator', d: 'Eyni vaxtda üç yumurta yetişir.', c: 800, r: 'inc1', t: 'clone' }
  ];
  D.TECH = [
    { k: 'clone', n: 'Klonlaşdırma', d: 'Klon laboratoriyasının qapısını açır.', c: 50 }, { k: 'gen', n: 'Seleksiya', d: 'Yetkin cütdən yumurta almaq olur (gümbəzdəki yuva).', c: 90 },
    { k: 'grow1', n: 'Böyümə hormonu I', d: 'Dinozavrlar 35% tez böyüyür.', c: 40 }, { k: 'grow2', n: 'Böyümə hormonu II', d: 'Daha 35% tez.', c: 100, r: 'grow1' },
    { k: 'mind', n: 'Davranış elmi', d: 'Aclıq və əhval yavaş düşür, qəzəb tutmaları azalır.', c: 55 }, { k: 'auto', n: 'Dəqiq analiz', d: 'Hər nümunə iki dəfə çox bilik verir.', c: 60 },
    { k: 'mut', n: 'Mutagenez', d: 'Balalarda mutasiya çoxalır, işıldayan dəri yarana bilər.', c: 80, r: 'gen' }
  ];
  D.ITEM = {
    amber: { n: 'Kəhrəba nümunəsi', c: '#ffb02e' }, scale: { n: 'Pulcuq nümunəsi', c: '#7fd6a0' }, blood: { n: 'Qan nümunəsi', c: '#e0303a' }, dung: { n: 'Peyin', c: '#6d4a2c' },
    meat: { n: 'Ət', c: '#c8433a' }, leaf: { n: 'Yarpaq', c: '#5fbf3f' }, med: { n: 'Vaksin', c: '#5fd0ff' }, egg: { n: 'Dinozavr yumurtası', c: '#efe2c4' }
  };
  D.STAGE = ['körpə', 'balaca', 'gənc', 'yetkin']; D.SIZE = [.42, .78, 1.25, 1.75]; D.GROW = [140, 200, 260];

  /* ---------- genlər ----------
     b: 0 iki ayaq, 1 dörd ayaq; d: 0 ət, 1 yarpaq; s: ölçü; n: boyun; h: buynuz; c: daraq; hu: rəng; pt: 0 sadə, 1 zolaq, 2 ləkə, 3 iki rəng; gl: işıldayan; al: albinos; sx: 0 erkək, 1 dişi */
  D.TRAIT = { biped: 'İki ayaqlı', quad: 'Dörd ayaqlı', stripe: 'Zolaqlı', spot: 'Ləkəli', two: 'İki rəngli', horn: 'Buynuzlu', neck: 'Uzun boyunlu', crest: 'Daraqlı', big: 'Nəhəng', small: 'Cırtdan', glow: 'İşıldayan', albino: 'Albinos' };
  D.traits = g => { const o = [g.b ? 'quad' : 'biped']; if (g.pt) o.push(['', 'stripe', 'spot', 'two'][g.pt]); if (g.h > .5) o.push('horn'); if (g.n > .6) o.push('neck'); if (g.c > .5) o.push('crest'); if (g.s > 1.14) o.push('big'); if (g.s < .88) o.push('small'); if (g.gl) o.push('glow'); if (g.al) o.push('albino'); return o; };
  D.kind = g => g.b ? g.n > .6 ? 'Brakiozavr' : g.h > .5 ? 'Triseratops' : g.c > .5 ? 'Steqozavr' : 'Ankilozavr' : g.d ? 'Parazavrolof' : g.h > .5 ? 'Karnotavr' : g.s > 1 ? 'Tiranozavr' : 'Velosiraptor';
  const r2 = v => Math.round(v * 100) / 100; D.newGene = (R, b) => { const B = b == null ? R() < .5 ? 0 : 1 : b; return { b: B, d: B ? 1 : R() < .2 ? 1 : 0, s: r2(.9 + R() * .25), n: r2(R()), h: r2(R()), c: r2(R()), hu: r2(R()), pt: 1 + Math.floor(R() * 3), gl: 0, al: 0, sx: R() < .5 ? 0 : 1 }; };
  D.mutate = (g, R, k, tech) => { g = Object.assign({}, g); const L = ['s', 'n', 'h', 'c', 'hu', 'pt', 'x']; for (let i = 0; i < k; i++) { const q = L[Math.floor(R() * L.length)]; if (q === 's') g.s = r2(D.clamp(g.s + (R() - .5) * .5, .75, 1.35)); else if (q === 'pt') g.pt = Math.floor(R() * 4); else if (q === 'x') { if (tech && R() < .6) g.gl = 1; else if (R() < .35) g.al = 1; else g.hu = r2(R()); } else g[q] = r2(R()); } return g; };
  D.cross = (a, b, R, tech) => { const g = {}; for (const k in a) g[k] = R() < .5 ? a[k] : b[k]; ['s', 'n', 'h', 'c'].forEach(k => { if (R() < .3) g[k] = r2((a[k] + b[k]) / 2); }); g.d = g.b === a.b ? a.d : b.d; g.sx = R() < .5 ? 0 : 1; return D.mutate(g, R, R() < (tech ? .85 : .4) ? tech && R() < .5 ? 2 : 1 : 0, tech); };
  D.NAMES = ['Tuncay', 'Qaya', 'Şimşək', 'Almaz', 'Bulud', 'Xəzər', 'Günəş', 'Tufan', 'Nərgiz', 'Kəhrəba', 'Qorxmaz', 'Lalə', 'Vulkan', 'Ulduz', 'Çinar', 'Ləpə', 'Zirvə', 'Fındıq', 'Poladdiş', 'Yaqut', 'Mərcan', 'Dalğa', 'Qartal', 'Səhra'];

  /* ---------- tapşırıqlar ---------- t: mətn, w: göstərici (stansiya), f: [indi, lazım] */
  const c = (S, k) => S.cnt[k] || 0, best = S => Math.max(-1, ...S.din.map(d => d.st)), gen = S => Math.max(1, ...S.din.map(d => d.gen));
  D.QUEST = [
    { t: 'Yumurtanın qabığından 6 parça qoparın', w: 'egg', f: S => [c(S, 'brk'), 6], m: 60 },
    { t: 'Düşən kəhrəbanı götürüb mikroskopda araşdırın', w: S => S.items.some(i => i.k === 'amber') || !Object.values(S.hold).some(h => h.k === 'amber') ? 'amber' : 'micro', f: S => [c(S, 'an'), 1], m: 120 },
    { t: 'Təchizat terminalından Titan külüng alın', w: 'shop', f: S => [S.own.tool1 ? 1 : 0, 1], m: 0 },
    { t: 'Yumurtanı açın: kifayət qədər parça qoparın', w: 'egg', f: S => [Math.min(c(S, 'brk'), D.NEED), D.NEED], m: 200 },
    { t: 'Dinozavra yemək verin: ət və yarpaq yeməkxanadadır', w: S => S.din[0] && S.din[0].g.d ? 'leaf' : 'meat', f: S => [c(S, 'feed'), 1], m: 60 },
    { t: 'Dinozavrı 3 dəfə tumarlayın, sizə öyrəşsin', w: 'dino', f: S => [c(S, 'pet'), 3], m: 60 },
    { t: 'Dinozavrdan qan nümunəsi alıb DNT sekvenatoruna aparın', w: S => Object.values(S.hold).some(h => h.k === 'blood') ? 'seq' : 'dino', f: S => [S.dna.length, 1], m: 150 },
    { t: 'Dinozavr böyüsün: tox və şən saxlayın', w: 'dino', f: S => [Math.max(0, best(S)), 1], m: 150 },
    { t: 'Nümunə araşdırıb bilik toplayın və Klonlaşdırmanı kəşf edin', w: 'tech', f: S => [S.tech.clone ? 1 : 0, 1], m: 250 },
    { t: 'Klon kapsulunda dinozavrın klonunu yaradın', w: 'pod', f: S => [c(S, 'clone'), 1], m: 0 },
    { t: 'İnkubatorda istiliyi yaşıl zonada saxlayın, klon çıxsın', w: 'inc0', f: S => [c(S, 'hatch'), 1], m: 200 },
    { t: 'Seleksiyanı kəşf edin', w: 'tech', f: S => [S.tech.gen ? 1 : 0, 1], m: 150 },
    { t: 'İki dinozavrı yetkinliyə çatdırın', w: 'dino', f: S => [S.din.filter(d => d.st > 2).length, 2], m: 250 },
    { t: 'Yuvada cütləşdirib yumurtanı inkubatora aparın', w: 'nest', f: S => [c(S, 'lay'), 1], m: 250 },
    { t: 'Üçüncü nəsli yetişdirin', w: 'nest', f: S => [gen(S), 3], m: 400 },
    { t: 'Sürünü 6 dinozavra çatdırın', w: 'pod', f: S => [S.din.length, 6], m: 500 },
    { t: 'Qoruğun qapısını açın', w: 'gate', f: S => [S.won ? 1 : 0, 1], m: 0 },
    { t: 'Genom kataloqunu doldurun: 12 əlaməti tapın', w: 'nest', f: S => [S.tr.length, 12], m: 2000 }
  ];
  D.CAP = 10;
})();
