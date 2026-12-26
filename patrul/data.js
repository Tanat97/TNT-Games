/* YOL PATRULU — məlumatlar: yolun həndəsəsi, maşın növləri, pozuntular, adlar, avadanlıq */
(function () {
  'use strict';
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, sm = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
  const rng = s => { s = s >>> 0 || 1; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  const wrapA = a => { while (a > Math.PI) a -= 6.283185307; while (a < -Math.PI) a += 6.283185307; return a; };
  const Y = window.Y = { clamp, lerp, sm, rng, wrapA, MAX: 4, COL: ['#4da3ff', '#ffb52e', '#5fd98a', '#ff6fa5'] };

  /* ---------- yol: qapalı halqa ----------
     s: halqa boyunca məsafə, l: ortadakı bariyerdən sağa məsafə. Post s = SC nöqtəsindədir (x = 0, z = 0). */
  const A = 420, R = 130, RAW = 2 * A + 2 * Math.PI * R, N = 1024;
  function raw(d) {
    if (d < A) return [-210 + d, 0]; d -= A;
    if (d < Math.PI * R) { const a = d / R; return [210 + R * Math.sin(a), -R + R * Math.cos(a)]; } d -= Math.PI * R;
    if (d < A) { const k = Math.sin(d / A * Math.PI); return [210 - d, -2 * R + 44 * k * k]; } d -= A;
    const a = d / R; return [-210 - R * Math.sin(a), -R - R * Math.cos(a)];
  }
  const RX = new Float32Array(N + 1), RZ = new Float32Array(N + 1), TX = new Float32Array(N + 1), TZ = new Float32Array(N + 1); let LEN = 0;
  (function () { const M = 8192, P = [], D = [0]; for (let i = 0; i <= M; i++) { P.push(raw(Math.min(RAW - 1e-6, i / M * RAW))); if (i) D.push(D[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); } LEN = D[M]; let k = 0; for (let i = 0; i <= N; i++) { const d = i / N * LEN; while (k < M - 1 && D[k + 1] < d) k++; const t = (d - D[k]) / (D[k + 1] - D[k]); RX[i] = lerp(P[k][0], P[k + 1][0], t); RZ[i] = lerp(P[k][1], P[k + 1][1], t); } for (let i = 0; i <= N; i++) { const a = (i - 2 + N) % N, b = (i + 2) % N, x = RX[b] - RX[a], z = RZ[b] - RZ[a], q = Math.hypot(x, z); TX[i] = x / q; TZ[i] = z / q; } })();
  const wrapS = s => (s % LEN + LEN) % LEN, dS = (a, b) => { let d = wrapS(a - b); return d > LEN / 2 ? d - LEN : d; };
  function road(s, l, o) { o = o || {}; const f = wrapS(s) / LEN * N, i = Math.min(N - 1, f | 0), t = f - i, tx = lerp(TX[i], TX[i + 1], t), tz = lerp(TZ[i], TZ[i + 1], t); o.x = lerp(RX[i], RX[i + 1], t) - tz * l; o.z = lerp(RZ[i], RZ[i + 1], t) + tx * l; o.tx = tx; o.tz = tz; o.yaw = Math.atan2(-tz, tx); return o; }
  function proj(x, z, o) { o = o || {}; let b = 1e9, k = 0; for (let i = 0; i < N; i += 16) { const d = (RX[i] - x) ** 2 + (RZ[i] - z) ** 2; if (d < b) { b = d; k = i; } } b = 1e9; let m = k; for (let j = k - 16; j <= k + 16; j++) { const i = (j + N) % N, d = (RX[i] - x) ** 2 + (RZ[i] - z) ** 2; if (d < b) { b = d; m = i; } } const dx = x - RX[m], dz = z - RZ[m]; o.s = wrapS(m / N * LEN + dx * TX[m] + dz * TZ[m]); o.l = -dx * TZ[m] + dz * TX[m]; return o; }
  Object.assign(Y, { LEN, road, proj, wrapS, dS, SC: 210, LANE: [2.6, 6.1], BAY: [192, 208, 224], BAYL: 11.6 });

  /* ---------- relyef ---------- */
  const nr = rng(77), nt = new Float32Array(4096); for (let i = 0; i < 4096; i++) nt[i] = nr();
  const n2 = (x, y) => { const X = Math.floor(x), Z = Math.floor(y); let u = x - X, v = y - Z; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const q = (a, b) => nt[(a & 63) + ((b & 63) << 6)]; return lerp(lerp(q(X, Z), q(X + 1, Z), u), lerp(q(X, Z + 1), q(X + 1, Z + 1), u), v); };
  Y.n2 = n2; const pq = {};
  /* düz meydança: post və bölmə */
  Y.PAD = { x0: -52, x1: 52, z1: 46 };
  Y.hAt = (x, z) => { proj(x, z, pq); const P = Y.PAD, out = Math.max(0, Math.abs(pq.l) - (pq.l > 0 ? 13 : 12)), pad = Math.hypot(Math.max(0, P.x0 - x, x - P.x1), Math.max(0, -z, z - P.z1)), d = Math.min(out, pad); if (d <= 0) return 0; const f = n2(x * .013 + 9, z * .013 + 4) * .65 + n2(x * .04, z * .04) * .25 + n2(x * .11, z * .11) * .1, k = pq.l < 0 ? .5 : 1; return sm(0, 60, d) * (f * 17 - 3.5) * k + sm(70, 260, d) * 46 * k * (.5 + f); };

  /* ---------- maşın növləri ---------- (metr; x irəli, y yuxarı, z sağa) */
  const T = Y.TYPES = {
    sedan: { n: 'Sedan', L: 4.72, W: 1.86, wb: 2.76, R: .335, sill: .27, hf: .74, hb: .97, dk: 1.05, dr: .98, c1: .98, r2: .22, r3: -1.02, c4: -1.72, roof: 1.45, sq: 6, xb: -.28 },
    jiq: { n: 'Köhnə sedan', L: 4.12, W: 1.62, wb: 2.42, R: .3, sill: .3, hf: .83, hb: .95, dk: .97, dr: .9, c1: .72, r2: .3, r3: -.98, c4: -1.3, roof: 1.43, sq: 16, xb: -.22, chrome: 1 },
    suv: { n: 'Yolsuzluq', L: 4.75, W: 1.94, wb: 2.82, R: .39, sill: .38, hf: .98, hb: 1.16, dk: 1.17, dr: 1.12, c1: 1.02, r2: .42, r3: -1.86, c4: -2.18, roof: 1.79, sq: 8, xb: -.3, hatch: 1 },
    van: { n: 'Mikroavtobus', L: 5.05, W: 1.96, wb: 3.1, R: .35, sill: .32, hf: .98, hb: 1.2, dk: 1.2, dr: 1.16, c1: 1.72, r2: .92, r3: -2.34, c4: -2.42, roof: 2.12, sq: 12, xb: .12, hatch: 1 },
    sport: { n: 'Kupe', L: 4.48, W: 1.9, wb: 2.62, R: .345, sill: .22, hf: .64, hb: .88, dk: .97, dr: .93, c1: .72, r2: -.08, r3: -.82, c4: -1.78, roof: 1.27, sq: 5, xb: -.5 }
  };
  T.taxi = Object.assign({}, T.sedan, { n: 'Taksi' }); T.police = Object.assign({}, T.sedan, { n: 'Patrul' });
  for (const k in T) { const t = T[k]; t.k = k; t.xf = t.L / 2 - (t.L - t.wb) * .46; t.xr = t.xf - t.wb; t.dx0 = Math.min(t.c1 - .1, t.xf - t.R - .13); t.dx2 = t.xr + (k === 'van' ? .1 : .12); }
  Y.PAINT = [['Ağ', '#e9ebea'], ['Qara', '#15171b'], ['Boz', '#7d848c'], ['Qırmızı', '#b3141c'], ['Göy', '#1f4fa8'], ['Yaşıl', '#1f6b43'], ['Sarı', '#e2a916'], ['Narıncı', '#d3581a'], ['Bənövşəyi', '#4f2a86']];

  /* ---------- pozuntular ---------- w: 1 cərimə, 2 həbs */
  Y.VIOL = {
    lic: { n: 'Vəsiqənin vaxtı bitib', w: 1, f: 40 }, insp: { n: 'Texniki baxışın vaxtı bitib', w: 1, f: 40 }, speed: { n: 'Sürət həddi aşılıb', w: 1, f: 60 }, lamp: { n: 'Fara yanmır', w: 1, f: 30 },
    plate: { n: 'Nömrə sənədə uyğun deyil', w: 2 }, color: { n: 'Maşının rəngi sənədə uyğun deyil', w: 2 }, wanted: { n: 'Axtarışdadır', w: 2 }, drunk: { n: 'Sərxoşdur', w: 2 }, contra: { n: 'Qaçaq mal gizlədib', w: 2 }, gun: { n: 'Qanunsuz silah gizlədib', w: 2 }
  };
  Y.FINES = ['lic', 'insp', 'speed', 'lamp'];
  Y.ITEMS = { contra: { n: 'Möhürlü bağlama', v: 90, viol: 'contra' }, phones: { n: 'Oğurlanmış telefonlar', v: 80, viol: 'contra' }, caviar: { n: 'Qaçaq kürü', v: 110, viol: 'contra' }, gun: { n: 'Qanunsuz silah', v: 120, viol: 'gun' }, cash: { n: 'Pul bağlaması', v: 60, viol: 'contra', cash: 1 } };
  /* Axtarış yerləri: açılmalı hissə (1 sol ön, 2 sağ ön, 3 sol arxa, 4 sağ arxa qapı, 5 baqaj, 6 kapot), sürücü düşməlidirmi */
  Y.SPOTS = { glove: { n: 'Əlcək qutusu', o: 2 }, seat: { n: 'Sürücü oturacağının altı', o: 1, out: 1 }, radio: { n: 'Maqnitolanın arxası', o: 2, out: 1 }, rear: { n: 'Arxa oturacaq', o: 4 }, trunk: { n: 'Baqaj', o: 5 }, spare: { n: 'Ehtiyat təkərin altı', o: 5 }, hood: { n: 'Mühərrik bölməsi', o: 6 } };
  Y.PARTS = ['', 'Sol ön qapı', 'Sağ ön qapı', 'Sol arxa qapı', 'Sağ arxa qapı', 'Baqaj', 'Kapot'];

  /* ---------- adlar və sözlər ---------- */
  Y.M = ['Rəşad', 'Elçin', 'Tural', 'Vüsal', 'Kamran', 'Orxan', 'Samir', 'Fuad', 'Nicat', 'Ramil', 'Emin', 'Zaur', 'Anar', 'Cavid', 'Pərviz', 'Ruslan', 'Eldar', 'Namiq']; Y.F = ['Aysel', 'Günay', 'Leyla', 'Nigar', 'Sevinc', 'Aytən', 'Lalə', 'Zəhra', 'Fidan', 'Könül'];
  Y.S = ['Məmmədov', 'Əliyev', 'Hüseynov', 'Quliyev', 'Həsənov', 'Abbasov', 'İsmayılov', 'Rzayev', 'Kərimov', 'Nəsirov', 'Cəfərov', 'Babayev', 'Səfərov', 'Mustafayev', 'Qasımov', 'Vəliyev'];
  Y.SAY = {
    hi: ['Salam, komandir. Nəsə olub?', 'Tələsirəm, xahiş edirəm tez olun.', 'Toydan gəlirəm, ailə gözləyir.', 'Mən heç nə eləməmişəm!', 'Yenə mən? Axı niyə həmişə mən?', 'Buyurun, qulaq asıram.'],
    docs: ['Buyurun, hamısı qaydasındadır.', 'Sənədlər burada olmalı idi… hə, budur.', 'Yavaş baxın, təzədir.'],
    out: ['Yaxşı, düşürəm…', 'Belim ağrıyır, amma düşürəm.', 'Bu ki lazım deyil…'], drunk: ['Mən bir udum… kompot içmişəm.', 'Yol niyə yellənir, komandir?'], sober: ['İçki nədir, komandir, çay içirəm.', 'Üfürürəm, buyurun.'],
    fine: ['Bu ayın üçüncü cəriməsidir!', 'Yaxşı, düz deyirsiniz.', 'Arvad məni öldürəcək…'], free: ['Sağ olun, uğurlu növbə!', 'Allah köməyiniz olsun!', 'Çox sağ olun, komandir!'], found: ['Bu mənim deyil!', 'Maşını dünən almışam, xəbərim yoxdur!', 'Qardaşımındır, vallah!'], run: ['Tuta bilməzsiniz!', 'Əlvida, komandir!'], shoot: ['Yaxın gəlməyin!'], up: ['Atmayın! Təslim oluram!', 'Yaxşı, yaxşı, qazandınız!'], arrest: ['Vəkilimi istəyirəm!', 'Siz səhv edirsiniz!']
  };
  /* ---------- bölmənin avadanlığı ---------- */
  Y.UP = {
    dog: { n: 'İtin təlimi', d: 'Alabaş izi daha dəqiq və tez tapır', c: [260, 480] }, search: { n: 'Axtarış dəsti', d: 'Gizli yerləri tez yoxlayırsınız', c: [220, 420] }, radar: { n: 'Radar', d: 'Yaxınlaşan maşının sürəti görünür', c: [180] },
    vest: { n: 'Zirehli jilet', d: 'Güllədən daha az zərər alırsınız', c: [300, 560] }, spike: { n: 'Tikanlı lent', d: 'Qaçan maşının qabağına sərilir, təkərləri partladır', c: [340] }, motor: { n: 'Mühərrik', d: 'Patrul maşını daha sürətli və möhkəmdir', c: [420, 780] }, gun: { n: 'Taser batareyası', d: 'Taser tez dolur və uzağa çatır', c: [240, 460] }, desk: { n: 'Ekspert masası', d: 'Hər sübut 50% artıq pul gətirir', c: [500] }
  };
  Y.WX = { clear: 'Açıq hava', fog: 'Duman', rain: 'Yağış' };
  Y.date = (t, d) => { const x = new Date(t + d * 864e5), p = v => String(v).padStart(2, '0'); return p(x.getDate()) + '.' + p(x.getMonth() + 1) + '.' + x.getFullYear(); };
})();
