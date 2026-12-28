/* MUZEYDƏ GECƏ — muzeyin planı, çətinliklər və bütün tənzimləmələr.
   Hər zalın mebeli öz yerli koordinatlarında qurulur (r), sonra döndərilib (k) plandakı yerinə (o) qoyulur.
   Plan 1 metrlik xanalardır: divar, yol tapma, görünüş xətti və səsin divardan keçməsi eyni plandan hesablanır. */
(function () {
  'use strict';
  const Y = window.MZ = { MAX: 4, W: 64, H: 60 }, PI = Math.PI;
  Y.clamp = (v, a, b) => v < a ? a : v > b ? b : v; Y.lerp = (a, b, t) => a + (b - a) * t;
  Y.wrapA = a => { while (a > PI) a -= 2 * PI; while (a < -PI) a += 2 * PI; return a; };

  /* ---------- tənzimləmələr ---------- */
  Y.CFG = {
    walk: 2.6, run: 4.7, crouch: 1.3, stamina: 5, staminaBack: .55, eye: 1.64, eyeLow: 1.0,
    reviveHold: 3, soloLives: 2, catchR: 1.05,
    /* səsin çatdığı məsafə, metr */
    noiseRun: 15, noiseWalk: 5.2, noiseCrouch: 1.3, noiseUse: 6, noiseBad: 34, wallCut: .62, surf: { wood: 1.25, soft: .7, hard: 1 },
    /* mikrofon: bundan zəif səs sayılmır; pıçıltı təxminən 4-6 m, adi danışıq 9-14 m, qışqırıq 24 m */
    voiceMin: .05, voiceBase: 3.5, voiceMul: 34, voiceMax: 24,
    speed: { roam: 1.35, alert: 2.7, hunt: 4.35, back: 3.2 }, hearGrow: .035, windUp: .85, /* qışqırıb sonra qaçır: oyunçuya reaksiya vaxtı */ chaseMax: 16, searchT: 7, backOff: 12,
    lureT: 9, lureCd: 45, lureR: 46, sheet: 2.15, exitT: 32, scareGap: [17, 34]
  };

  /* ---------- zallar: r — yerli düzbucaqlı, k — dönmə (0, 1 = saat əqrəbi, 2 = 180°, 3 = əks), o — plandakı künc ---------- */
  const RM = {
    cent: { n: 'Mərkəzi zal', r: [20, 36, 37, 49], k: 0, o: [23, 24], h: 6.6, f: 'tile', w: 'plaster', c: '#56625f' },
    toy: { n: 'Oyuncaqlar zalı', r: [40, 21, 55, 34], k: 2, o: [5, 29], h: 4.2, f: 'wood', w: 'stripe', c: '#6f7a5e' },
    port: { n: 'Portretlər zalı', r: [2, 21, 17, 34], k: 2, o: [43, 29], h: 4.6, f: 'wood', w: 'damask', c: '#22403f' },
    egy: { n: 'Misir zalı', r: [2, 37, 17, 50], k: 1, o: [5, 11], h: 4.8, f: 'sand', w: 'stone', c: '#a98a55' },
    wax: { n: 'Mum fiqurlar zalı', r: [40, 37, 55, 50], k: 3, o: [45, 11], h: 4.4, f: 'carpet', w: 'damask', c: '#3a2430' },
    north: { n: 'Cəngavər dəhlizi', r: [20, 29, 37, 33], k: 0, o: [23, 15], h: 4.2, f: 'tile', w: 'plaster', c: '#4a4f5e' },
    base: { n: 'Anbar', r: [18, 5, 39, 15], k: 0, o: [21, 2], h: 2.8, f: 'conc', w: 'conc', c: '#5d6462' },
    lobby: { n: 'Foye', r: [22, 52, 35, 63], k: 0, o: [25, 42], h: 4.8, f: 'tile', w: 'plaster', c: '#5a5a55' },
    guard: { n: 'Nəzarət otağı', r: [12, 55, 19, 62], k: 0, o: [15, 45], h: 2.9, f: 'lino', w: 'plaster', c: '#56645f' },
    serv: { n: 'Xidməti keçid', r: [41, 48, 54, 49], k: 0, o: [41, 48], h: 2.5, f: 'conc', w: 'conc', c: '#4f5556' },
    serv2: { n: '', r: [53, 45, 54, 47], k: 0, o: [53, 45], h: 2.5, f: 'conc', w: 'conc', c: '#4f5556' }
  };
  Y.ROOMS = {}; Y.hAt = () => 0;
  for (const id in RM) { const q = RM[id], w = q.r[2] - q.r[0] + 1, h = q.r[3] - q.r[1] + 1, W = q.k & 1 ? h : w, H = q.k & 1 ? w : h; Y.ROOMS[id] = Object.assign({ L: q.r, k: q.k, w, h0: h, a: [0, -PI / 2, PI, PI / 2][q.k] }, { n: q.n, h: q.h, f: q.f, w0: w, c: q.c, w: q.w }, { r: [q.o[0], q.o[1], q.o[0] + W - 1, q.o[1] + H - 1] }); }
  /* yerli nöqtə -> plan */
  Y.tf = (id, x, z) => { const o = Y.ROOMS[id], a = x - o.L[0], b = z - o.L[1], w = o.w0, h = o.h0; const p = o.k === 0 ? [a, b] : o.k === 1 ? [h - b, a] : o.k === 2 ? [w - a, h - b] : [b, w - a]; return [p[0] + o.r[0], p[1] + o.r[1]]; };
  /* qrupun yeri: mesh yerli koordinatlarla qurulur, qrup onu döndərib yerinə qoyur */
  Y.org = id => { const o = Y.tf(id, 0, 0); return [o[0], o[1], Y.ROOMS[id].a]; };

  /* keçidlər: [x0, z0, x1, z1] */
  Y.GAPS = [[21, 31, 22, 32], [41, 31, 42, 32], [31, 20, 32, 23], [31, 38, 32, 41], [11, 27, 12, 28], [51, 27, 52, 28], [19, 17, 22, 18], [41, 17, 44, 18], [31, 13, 32, 14], [23, 48, 24, 49], [39, 48, 40, 49], [53, 43, 54, 44]];

  /* ---------- adlı yerlər [x, hündürlük, z] ---------- */
  const at = (id, x, y, z) => { const p = Y.tf(id, x, z); return [p[0], y, p[1]]; };
  Y.P = { panel: at('north', 31.6, 1.4, 29.12), pad: at('lobby', 31.1, 1.4, 63.88), exit: at('lobby', 29, 1.4, 62.9), phone: at('north', 34.6, .95, 33.55), mbox: at('toy', 48, 1.1, 27.5), clock: at('lobby', 22.6, 1.5, 53.6), gram: at('port', 9.9, 1.05, 30.2), pipe: at('base', 24.2, 1, 14.5) };
  /* aldadıcı səslər: ad, səs, müddət */
  Y.LURE = { phone: { l: 'Telefonu çaldır', s: 'phone', n: 'Telefon' }, mbox: { l: 'Musiqi qutusunu qur', s: 'mbox', n: 'Musiqi qutusu' }, clock: { l: 'Saatı çaldır', s: 'clock', n: 'Böyük saat' }, gram: { l: 'Qrammofonu işə sal', s: 'gram', n: 'Qrammofon' }, pipe: { l: 'Yeşiyi aşır', s: 'metal', n: 'Metal yeşik' } };
  const map = (L, f) => L.map(([id, x, z, a]) => { const p = Y.tf(id, x, z); return f(p, a, id); });
  /* əşya qoyulan postamentlər */
  Y.SPOTS = map([['lobby', 24.5, 62.5], ['lobby', 33.5, 53.6], ['cent', 21.2, 47.6], ['cent', 36.6, 47.6], ['cent', 21.2, 37.4], ['cent', 36.6, 37.2], ['egy', 3.6, 38.4], ['egy', 16.2, 49.4], ['egy', 4, 49.6], ['wax', 41.4, 49.4], ['wax', 54.4, 49.2], ['wax', 54.4, 38.3], ['port', 3.4, 22.6], ['port', 16.4, 33.4], ['port', 16.4, 22.6], ['toy', 41.4, 22.6], ['toy', 54.5, 22.4], ['toy', 54.4, 30.2], ['north', 21, 29.9], ['north', 36.8, 33.1], ['base', 38.6, 15.3], ['base', 19, 8.6], ['base', 30.5, 11.2]], (p, a, id) => Object.assign([+p[0].toFixed(2), +p[1].toFixed(2)], { id }));
  Y.HIDE = map([['lobby', 23.2, 52.75, PI], ['cent', 20.75, 42, -PI / 2], ['cent', 37.2, 45.5, PI / 2], ['egy', 5.5, 37.75, PI], ['egy', 16.2, 38, PI], ['wax', 41.6, 37.75, PI], ['wax', 51, 50.2, 0], ['port', 2.8, 24.5, -PI / 2], ['port', 17.3, 26.4, PI / 2], ['toy', 41, 34.2, 0], ['toy', 55.2, 27, PI / 2], ['north', 34.5, 29.75, PI], ['base', 39.2, 9.4, PI / 2], ['base', 18.8, 13.5, -PI / 2]], (p, a, id) => [p[0], p[1], Y.wrapA(a + Y.ROOMS[id].a)]);
  Y.SHEETP = map([['cent', 26, 46.8, 2], ['north', 22.4, 33, 0], ['wax', 45.3, 48.6, 0]], (p, a, id) => [p[0], p[1], a + Y.ROOMS[id].a]);
  Y.WAXL = [[43.5, 40.5, 2.6], [48, 39.4, 3.14], [52.5, 40.5, -2.6], [43.2, 46.8, .8], [48, 48.4, 0], [52.8, 46.8, -.8]];
  Y.SPAWN = map([['guard', 15.6, 58.6], ['guard', 17.2, 58.6], ['guard', 15.6, 60.2], ['guard', 17.2, 60.2]], p => p);
  Y.LAIR = Y.tf('base', 34, 10.5);
  Y.COL = ['#7fb4ff', '#ffc46b', '#8fe0a0', '#e79adf'];
  Y.ROM = ['I', 'II', 'III', 'IV'];

  /* ---------- gecələr (çətinliklər) ----------  cnt: 1, 2, 3, 4 oyunçu üçün say */
  const D = 'Rasiya, mühafizə', ST = f => [
    { k: 'fetch', it: 'fuse', g: 'Qoruyucuları tapıb Cəngavər dəhlizindəki lövhəyə taxın', cnt: f, to: 'panel', l: 'Qoruyucunu tax', hr: 2 },
    { k: 'code', g: 'Dörd kod vərəqini tapın, kodu foyedəki kilidə yazın', cnt: [4, 4, 4, 4], to: 'pad', hr: 4 },
    { k: 'exit', g: 'Qapı açılana qədər sağ qalın, sonra hamınız qapıya qaçın', cnt: [1, 1, 1, 1], to: 'exit', hr: 6 }];
  Y.NIGHTS = [null,
    { n: 'Sakit', hear: .8, sp: .9, sheets: 0, hint: 1, brief: 'O zəif eşidir, planda lazımi zallar göstərilir. Tanışlıq üçün.', st: ST([2, 3, 3, 4]) },
    { n: 'Qaranlıq', hear: 1, sp: 1, sheets: 1, hint: 1, brief: 'Əsl gecə. İşıq gələndən sonra örtülü heykəl də tərpənir.', st: ST([3, 4, 5, 6]) },
    { n: 'Kabus', hear: 1.25, sp: 1.1, sheets: 3, hint: 0, brief: 'O pıçıltını da eşidir, plan ipucu vermir, heykəllər üçdür.', st: ST([3, 4, 5, 6]) }];
  Y.SAY = {
    start: [[D, 'Eşidirsiniz? Muzey bağlanıb, siz içəridə qalmısınız. Giriş qapısı elektriksiz açılmır.'], [D, 'Dəhlizdəki lövhədən qoruyucular çıxarılıb. Tapıb yerinə taxın.'], [D, 'Bir də... yavaş danışın. Orada sizdən başqa biri də var. O görmür, amma hər şeyi eşidir.']],
    power: [[D, 'İşıq gəldi! Qapının kodunu köhnə nəzarətçi dörd vərəqə bölüb, zallarda gizlədib.'], [D, 'Rəqəmi yalnız vərəqi tapan görür. Bir-birinizə deyin, amma pıçıltı ilə.']],
    alarm: [[D, 'Kod düzdür, amma siqnalizasiya işə düşdü! Qapı yavaş açılır.'], [D, 'O, siqnala gəlir! Gizlənin, ya da başqa zalda səs salıb onu uzaqlaşdırın!']],
    open: [[D, 'Qapı açıqdır! Hamınız qaçın!']]
  };

  /* ---------- plandan hesablanan xəritə ---------- */
  const W = Y.W, H = Y.H, ids = Object.keys(Y.ROOMS), M = Y.Map = { room: new Int8Array(W * H).fill(-1), ceil: new Float32Array(W * H), prop: new Uint8Array(W * H), box: [], ids };
  const cell = M.at = (x, z) => x < 0 || z < 0 || x >= W || z >= H ? -1 : M.room[z * W + x];
  ids.forEach((id, i) => { const o = Y.ROOMS[id], r = o.r; for (let z = r[1]; z <= r[3]; z++) for (let x = r[0]; x <= r[2]; x++) { M.room[z * W + x] = i; M.ceil[z * W + x] = o.h; } });
  M.gap = new Uint8Array(W * H);
  Y.GAPS.forEach(g => { const al = cell(g[0] - 1, g[1]) >= 0, N = []; for (let z = g[1]; z <= g[3]; z++) for (let x = g[0]; x <= g[2]; x++) N.push([x, z, (al ? (x - g[0]) * 2 > g[2] - g[0] : (z - g[1]) * 2 > g[3] - g[1]) ? cell(al ? g[2] + 1 : x, al ? z : g[3] + 1) : cell(al ? g[0] - 1 : x, al ? z : g[1] - 1)]); N.forEach(([x, z, q]) => { const k = z * W + x; M.room[k] = q; M.gap[k] = 1; M.ceil[k] = 2.5; }); });
  M.id = (x, z) => ids[cell(Math.floor(x), Math.floor(z))] || '';
  Y.floor = (x, z) => { const f = (Y.ROOMS[M.id(x, z)] || {}).f; return f === 'wood' ? 'wood' : f === 'carpet' || f === 'sand' ? 'soft' : 'hard'; };
  M.solid = (x, z) => cell(x, z) < 0;
  /* əşya qutusu */
  M.add = (x0, z0, x1, z1, t) => { M.box.push([x0, z0, x1, z1, t | 0]); for (let z = Math.floor(z0 + .2); z <= Math.floor(z1 - .2); z++) for (let x = Math.floor(x0 + .2); x <= Math.floor(x1 - .2); x++) if (cell(x, z) >= 0) M.prop[z * W + x] = Math.max(M.prop[z * W + x], 1 + (t | 0)); };
  M.los = (ax, az, bx, bz) => { const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / .22); for (let i = 1; i < n; i++) { const t = i / n; if (M.solid(Math.floor(ax + (bx - ax) * t), Math.floor(az + (bz - az) * t))) return false; } return true; };
  /* dairəni divar və əşyalardan kənara itələyir */
  M.resolve = (o, r) => {
    const cx = Math.floor(o.x), cz = Math.floor(o.z), push = (x0, z0, x1, z1) => { const px = Y.clamp(o.x, x0, x1), pz = Y.clamp(o.z, z0, z1), dx = o.x - px, dz = o.z - pz, d = Math.hypot(dx, dz); if (d >= r) return; if (d > 1e-4) { o.x = px + dx / d * r; o.z = pz + dz / d * r; return; } const e = [o.x - x0, x1 - o.x, o.z - z0, z1 - o.z], m = e.indexOf(Math.min(...e)); if (m === 0) o.x = x0 - r; else if (m === 1) o.x = x1 + r; else if (m === 2) o.z = z0 - r; else o.z = z1 + r; };
    for (const b of M.box) if (o.x > b[0] - r && o.x < b[2] + r && o.z > b[1] - r && o.z < b[3] + r) push(b[0], b[1], b[2], b[3]);
    for (let z = cz - 1; z <= cz + 1; z++) for (let x = cx - 1; x <= cx + 1; x++) if (M.solid(x, z)) push(x, z, x + 1, z + 1);
  };
  /* nəzarət otağına heç nə girmir */
  const gi = ids.indexOf('guard'); M.safe = (x, z) => cell(Math.floor(x), Math.floor(z)) === gi;
  M.walk = (x, z) => !M.solid(x, z) && !M.prop[z * W + x] && cell(x, z) !== gi && !(x <= 24 && z >= 48 && z <= 49);
  const from = new Int32Array(W * H), que = new Int32Array(W * H);
  M.near = (x, z) => { x = Math.floor(x); z = Math.floor(z); if (M.walk(x, z)) return [x, z]; for (let r = 1; r < 9; r++) for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if (Math.max(Math.abs(a), Math.abs(b)) === r && M.walk(x + a, z + b)) return [x + a, z + b]; return null; };
  M.path = (ax, az, bx, bz) => {
    const s = M.near(ax, az), e = M.near(bx, bz); if (!s || !e) return null; const S = s[1] * W + s[0], E = e[1] * W + e[0]; from.fill(-1); from[S] = S; que[0] = S; let h = 0, t = 1;
    while (h < t && from[E] < 0) { const k = que[h++], x = k % W, z = k / W | 0; for (let i = 0; i < 4; i++) { const nx = x + (i === 0 ? 1 : i === 1 ? -1 : 0), nz = z + (i === 2 ? 1 : i === 3 ? -1 : 0), q = nz * W + nx; if (nx < 0 || nz < 0 || nx >= W || nz >= H || from[q] >= 0 || !M.walk(nx, nz)) continue; from[q] = k; que[t++] = q; } }
    if (from[E] < 0) return null; const out = []; for (let k = E; k !== S; k = from[k]) out.push([k % W + .5, (k / W | 0) + .5]); return out.reverse();
  };
  M.clear = (ax, az, bx, bz) => { const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / .2), nx = -(bz - az) / (d || 1) * .32, nz = (bx - ax) / (d || 1) * .32; for (let i = 0; i <= n; i++) { const x = ax + (bx - ax) * i / n, z = az + (bz - az) * i / n; if (!M.walk(Math.floor(x + nx), Math.floor(z + nz)) || !M.walk(Math.floor(x - nx), Math.floor(z - nz))) return false; } return true; };
})();
