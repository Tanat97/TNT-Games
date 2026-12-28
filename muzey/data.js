/* GECƏ NÖVBƏSİ — muzeyin planı, gecələr, ssenari və bütün tənzimləmələr.
   Plan 1 metrlik xanalardan ibarətdir: divar, yol tapma, görünüş xətti və toqquşma eyni plandan hesablanır. */
(function () {
  'use strict';
  const Y = window.MZ = { MAX: 4, W: 58, H: 66 };
  Y.clamp = (v, a, b) => v < a ? a : v > b ? b : v; Y.lerp = (a, b, t) => a + (b - a) * t;
  Y.wrapA = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };

  /* ---------- tənzimləmələr ---------- */
  Y.CFG = {
    walk: 2.7, run: 4.7, crouch: 1.35, stamina: 5.5, staminaBack: .6, eye: 1.64, eyeLow: 1.0,
    reviveHold: 3, soloLives: 2, backOff: 11, chaseMax: 20,
    hearRun: 17, hearWalk: 4.5, lightSee: 19, catchR: 1.05,
    speed: { mummy: [1.5, 3.5], wax: [3.3, 3.3], sheet: [3, 3], lady: [1.7, 4.0], doll: [0, 6.2], kamil: [1.8, 4.0] },
    waxCount: [3, 3, 4, 5], sheetCount: [1, 2, 3, 3], kamilLight: 10, musicOn: [7, 13], musicOff: [3.2, 4.6], musicGrace: .75, scareGap: [20, 38]
  };

  /* ---------- otaqlar: [x0, z0, x1, z1] daxil olmaqla ---------- */
  Y.ROOMS = {
    vault: { n: 'Kamera', r: [26, 1, 31, 3], h: 2.6, f: 'conc', w: 'conc', c: '#6a6f6c' },
    base: { n: 'Zirzəmi', r: [18, 5, 39, 15], h: 2.8, f: 'conc', w: 'conc', c: '#5d6462' },
    ramp: { n: 'Zirzəmi yolu', r: [28, 16, 29, 27], h: 2.6, f: 'conc', w: 'conc', c: '#5a5f60' },
    port: { n: 'Portretlər zalı', r: [2, 21, 17, 34], h: 4.6, f: 'wood', w: 'damask', c: '#5b1f27' },
    north: { n: 'Cəngavər dəhlizi', r: [20, 29, 37, 33], h: 4.2, f: 'tile', w: 'plaster', c: '#4b5a52' },
    toy: { n: 'Oyuncaqlar zalı', r: [40, 21, 55, 34], h: 4.2, f: 'wood', w: 'stripe', c: '#8a7a5a' },
    egy: { n: 'Misir zalı', r: [2, 37, 17, 50], h: 4.8, f: 'sand', w: 'stone', c: '#a98a55' },
    cent: { n: 'Mərkəzi zal', r: [20, 36, 37, 49], h: 6.6, f: 'tile', w: 'plaster', c: '#6b6a5e' },
    wax: { n: 'Mum fiqurlar zalı', r: [40, 37, 55, 50], h: 4.4, f: 'carpet', w: 'damask', c: '#3a2430' },
    lobby: { n: 'Foye', r: [22, 52, 35, 63], h: 4.8, f: 'tile', w: 'plaster', c: '#6e5f48' },
    guard: { n: 'Nəzarət otağı', r: [12, 55, 19, 62], h: 2.9, f: 'lino', w: 'plaster', c: '#56645f' }
  };
  /* keçidlər: divarın içindən açılan yerlər; d — bağlana bilən qapının adı */
  Y.GAPS = [
    [28, 4, 29, 4, 'vd'], [28, 28, 29, 28, 'bd'], [18, 31, 19, 32], [38, 31, 39, 32], [28, 34, 29, 35],
    [8, 35, 9, 36], [48, 35, 49, 36], [18, 43, 19, 44], [38, 43, 39, 44], [28, 50, 29, 51], [20, 58, 21, 59]
  ];
  Y.hAt = (x, z) => z >= 28 || x < 18 || x > 40 ? 0 : z <= 16 ? -2.6 : (x > 27 && x < 31 ? -2.6 * (28 - z) / 12 : 0);

  /* ---------- adlı yerlər [x, hündürlük, z] ---------- */
  Y.P = {
    pLobby: [22.12, 1.4, 55.5], pCent: [37.88, 1.4, 39.5], pEgy: [2.12, 1.4, 48.5], sarc: [10, 1.15, 43.5],
    w1: [43.5, 1.3, 40.5], w2: [52.5, 1.3, 40.5], w3: [48, 1.3, 48.4],
    cLobby: [35.88, 1.3, 57.5], cEgy: [12.5, 1.3, 37.12], cPort: [2.12, 1.3, 32.5], cToy: [55.88, 1.3, 32.5], cNorth: [22.5, 1.3, 33.88], cMain: [55.88, 1.3, 44],
    r1: [5.5, 1.7, 21.15], r2: [13.5, 1.7, 21.15], r3: [2.15, 1.7, 27.5], easel: [9.9, 1.35, 27.35],
    t1: [44, .9, 24.5], t2: [52, .9, 25], t3: [43.5, .9, 31.5], mbox: [48, 1.1, 27.5],
    panel: [31.6, 1.4, 29.12], v1: [18.12, 1.2, 9.5], v2: [39.88, 1.2, 12.5], v3: [22.5, 1.2, 15.88],
    chA: [26.15, 1.3, 2.4], chB: [31.85, 1.3, 2.4], deck: [15.2, 1.0, 55.75]
  };
  /* əşya qoyulan kiçik postamentlər */
  Y.SPOTS = [[24.5, 62.5], [33.5, 53.6], [21.2, 47.6], [36.6, 47.6], [21.2, 37.4], [36.6, 37.2], [3.6, 38.4], [16.2, 49.4], [4, 49.6], [41.4, 49.4], [54.4, 49.2], [54.4, 38.3], [3.4, 22.6], [16.4, 33.4], [16.4, 22.6], [41.4, 22.6], [54.5, 22.4], [54.4, 30.2], [21, 29.9], [36.8, 33.1]];
  /* gizlənmək üçün şkaflar: [x, z, baxış bucağı] */
  Y.HIDE = [[23.2, 52.75, Math.PI], [20.75, 42, -Math.PI / 2], [37.2, 45.5, Math.PI / 2], [5.5, 37.75, Math.PI], [16.2, 38, Math.PI], [41.6, 37.75, Math.PI], [51, 50.2, 0], [2.8, 24.5, -Math.PI / 2], [17.3, 26.4, Math.PI / 2], [41, 34.2, 0], [55.2, 27, Math.PI / 2], [34.5, 29.75, Math.PI], [39.2, 9.4, Math.PI / 2], [18.8, 13.5, -Math.PI / 2]];
  Y.WAXP = [[43.5, 40.5, 2.6], [48, 39.4, 3.14], [52.5, 40.5, -2.6], [43.2, 46.8, .8], [48, 48.4, 0], [52.8, 46.8, -.8]];
  Y.SHEETP = [[22.5, 8.5, 2], [35.5, 10.5, -2], [31.5, 14, 0]];
  Y.SPAWN = [[15.6, 58.6], [17.2, 58.6], [15.6, 60.2], [17.2, 60.2]];
  Y.COL = ['#7fb4ff', '#ffc46b', '#8fe0a0', '#e79adf'];

  /* ---------- gecələr ----------
     use: bütün nöqtələri işlət · fetch: əşyaları tap və apar · vote: son seçim
     cnt: 1, 2, 3, 4 oyunçu üçün say */
  const D = 'Nərgiz xanım', K = 'Kamil, 1987';
  const tape = (at, hr) => ({ k: 'fetch', it: 'tape', g: 'Kaseti nəzarət otağındakı maqnitofona aparın', at, cnt: [1, 1, 1, 1], to: 'deck', l: 'Kaseti qoş', hr, calm: 1 });
  Y.NIGHTS = [null,
    { n: 'Sarkofaq', rule: 'Mumiya səsə gəlir. Qaçmayın, əyilib sakit yeriyin.', brief: 'Misir zalında gecələr tıqqıltı eşidilir.', ghost: 'mummy',
      say: [[D, 'Axşamınız xeyir. Mən muzeyin direktoru Nərgiz Qədirovayam. Bu gecədən növbə sizindir.'], [D, 'Üç qoruma saatını qeyd edin: foyedə, mərkəzi zalda və Misir zalında. Plan sizdədir.'], [D, 'Bir də... binadan səs gəlsə, fikir verməyin. Köhnə binadır.']],
      st: [
        { k: 'use', g: 'Qoruma saatlarını qeyd edin', pts: ['pLobby', 'pCent', 'pEgy'], cnt: [3, 3, 3, 3], l: 'Saatı qeyd et', hold: 1.2, hr: 1, end: { ev: 'lid', mon: 'mummy', dark: 1, say: [[D, 'Bu nə səs idi? Kameralar söndü!'], [D, 'Sarkofaqın üstündəki skarabeylər yoxdur. Atam deyirdi ki, onlar olmasa, qapaq bağlı qalmır.'], [D, 'Skarabeyləri tapıb yerinə qoyun. O sizi görmür, amma eşidir.']] } },
        { k: 'fetch', it: 'scarab', g: 'Skarabeyləri tapıb sarkofaqa qoyun', cnt: [3, 4, 5, 6], to: 'sarc', l: 'Skarabeyi qoy', hr: 5, end: { ev: 'calm', dark: 0, say: [[D, 'Səs kəsildi. Qapaq yerindədir... Sağ olun.'], [D, 'Sarkofaqın yanında bir kaset var? Onu mənə verin. Dinləmək lazım deyil.']] } },
        tape('sarc', 6)],
      tape: 'Mən gecə nəzarətçisi Kamil Səfərov. 12 noyabr 1987. Bu gün sarkofaqdakı skarabeyləri yoxladım. Onlar saxtadır, boyanmış gipsdir. Əslini kim götürüb? Səhər direktor Rüstəm Qədirovdan soruşacağam.' },
    { n: 'Mum zalı', rule: 'Mum fiqurlar yalnız heç kim baxmayanda tərpənir. Gözünüzü çəkməyin.', brief: 'Fiqurların sayı düz gəlmir.', ghost: 'wax0',
      say: [[D, 'İkinci gecəniz. Dünənki kaset barədə heç kimə danışmamısınız, elədir?'], [D, 'Mum zalında temperatur qalxıb. Üç fiquru yoxlayın, əriməsinlər.']],
      st: [
        { k: 'use', g: 'Mum zalında üç fiquru yoxlayın', pts: ['w1', 'w2', 'w3'], cnt: [3, 3, 3, 3], l: 'Fiqura bax', hold: 1.6, hr: 1, end: { ev: 'waxgo', mon: 'wax', dark: 1, say: [[D, 'Altı fiqur olmalıdır. Kamerada isə beşini görürəm.'], [D, 'Onlar isti olanda tərpənir! Zallardakı soyuducuları işə salın.'], [D, 'Üzünüzü onlardan çevirməyin. Növbə ilə baxın.']] } },
        { k: 'use', g: 'Zallardakı soyuducuları işə salın', pts: ['cLobby', 'cEgy', 'cPort', 'cToy', 'cNorth'], cnt: [3, 4, 4, 5], l: 'Soyuducunu yandır', hold: 2.4, hr: 4, end: { say: [[D, 'Bina soyuyur. İndi mum zalındakı baş soyuducu qalıb. Tez olun!']] } },
        { k: 'use', g: 'Mum zalında baş soyuducunu işə salın', pts: ['cMain'], cnt: [1, 1, 1, 1], l: 'Baş soyuducunu yandır', hold: 5, hr: 5, end: { ev: 'calm', dark: 0, say: [[D, 'Dondular. Hamısı yerindədir... Beşincinin əlində bir şey var.']] } },
        tape('w3', 6)],
      tape: 'Kamil Səfərov, 19 noyabr 1987. Direktor dedi ki, yanılıram. Bu gün isə mum zalına yeni fiqur gətirdi. Fiqurun üstündə mənim formam var idi. Mənim nömrəm. Mənim üzüm.' },
    { n: 'Portretlər', rule: 'Portretdəki xanım işığa gəlir. Yaxınlaşanda fənəri söndürüb gizlənin.', brief: 'Şəkillərin gözləri sizi izləyir.', ghost: 'lady',
      say: [[D, 'Yaxşı ki, qayıtmısınız. Əvvəlkilər üçüncü gecəyə qalmırdı.'], [D, 'Portretlər zalında üç çərçivə əyilib. Düzəldin. Uzun müddət gözlərinə baxmayın.']],
      st: [
        { k: 'use', g: 'Portretlər zalında üç çərçivəni düzəldin', pts: ['r1', 'r2', 'r3'], cnt: [3, 3, 3, 3], l: 'Çərçivəni düzəlt', hold: 1.8, hr: 1, end: { ev: 'ladygo', mon: 'lady', dark: 1, say: [[D, 'Böyük portret... Çərçivə boşdur!'], [D, 'O, işığı sevir. Çünki illərdir qaranlıqdadır.'], [D, 'Kətan cırılıb, parçaları tapıb çərçivədə birləşdirin. Nəfəsini eşidəndə fənəri söndürün!']] } },
        { k: 'fetch', it: 'canvas', g: 'Kətan parçalarını tapıb boş çərçivəyə gətirin', cnt: [3, 4, 5, 6], to: 'easel', l: 'Parçanı yerinə qoy', hr: 5, end: { ev: 'calm', dark: 0, say: [[D, 'Çərçivəyə qayıtdı. Atam onu özü çəkdirmişdi. Anamdır.'], [D, 'Çərçivənin arxasında bir kaset də var, elə deyil?']] } },
        tape('easel', 6)],
      tape: 'Kamil Səfərov, 2 dekabr 1987. Hər şeyi anladım. Rüstəm əsl eksponatları satır, yerinə saxtasını qoyur. Əsl əşyalar isə evə qayıtmaq istəyir. Gecələr onlar oğurlanmış yoldaşlarını axtarır. Biz onların səsini eşidirik.' },
    { n: 'Oyuncaqlar', rule: 'Musiqi çalanda yeriyin. Musiqi susanda tam donun.', brief: 'Musiqi qutusu özü çalmağa başlayıb.', ghost: 'doll',
      say: [[D, 'Bu gecə mənə zəng etməyin. Sadəcə... işinizi görün.'], [D, 'Oyuncaqlar zalında bir neçə oyuncaq özü işləyir. Söndürün, səsi küçəyə çıxır.']],
      st: [
        { k: 'use', g: 'Öz-özünə işləyən üç oyuncağı söndürün', pts: ['t1', 't2', 't3'], cnt: [3, 3, 3, 3], l: 'Oyuncağı söndür', hold: 1.4, hr: 1, end: { ev: 'dollgo', mon: 'doll', dark: 1, say: [['Kukla', '{ad}, gəl oynayaq. Musiqi susanda kim tərpənsə, o uduzur.'], [D, 'Musiqi qutusunu bağlamaq lazımdır, amma çarxları yoxdur. Tapın onları!']] } },
        { k: 'fetch', it: 'gear', g: 'Çarxları tapıb musiqi qutusuna qoyun', cnt: [3, 4, 5, 6], to: 'mbox', l: 'Çarxı tax', hr: 5, end: { ev: 'calm', dark: 0, say: [['Kukla', 'Yaxşı oynadınız. Kamil əmi də yaxşı oynayırdı.'], [D, 'Kamil... O adı haradan bilir?']] } },
        tape('mbox', 6)],
      tape: 'Kamil Səfərov, 9 dekabr 1987. Rüstəmin balaca qızı Nərgiz bu gün kuklası ilə yanıma gəldi. Dedi ki, atası zirzəmidə yeni otaq hördürür, qapısı yalnız çöldən bağlanır. Sabah gecə ora enəcəyəm. Kasetləri gizlədirəm. Kim tapsa, məni axtarsın.' },
    { n: 'Zirzəmi', rule: 'O həm eşidir, həm də işığı görür. Örtüklü heykəllərə isə baxın.', brief: 'Zirzəminin qapısı 39 ildir bağlıdır.', ghost: 'kamil',
      say: [[D, 'Kasetlərin hamısını dinləmisiniz. Bilirəm.'], [D, 'Mən onda altı yaşında idim. Atamın qapını bağladığını gördüm və heç kimə demədim.'], [D, 'Zirzəminin qapısı elektriklə açılır. Qoruyucuları tapın. Bunu bitirək.']],
      st: [
        { k: 'fetch', it: 'fuse', g: 'Qoruyucuları tapıb dəhlizdəki lövhəyə taxın', cnt: [2, 3, 4, 4], to: 'panel', l: 'Qoruyucunu tax', hr: 2, mon0: 'wax2', dark0: 1, end: { ev: 'bdoor', mon: 'kamil', dark: 1, say: [[D, 'Qapı açıldı. Kameranın üç kilidi var, üçü də zirzəmidədir.'], [K, 'Kim var orada?.. Rüstəm? Sənsən?']] } },
        { k: 'use', g: 'Zirzəmidə kameranın üç kilidini açın', pts: ['v1', 'v2', 'v3'], cnt: [3, 3, 3, 3], l: 'Kilidi çevir', hold: 3.2, hr: 5, end: { ev: 'vdoor', dark: 1, say: [[K, 'Siz Rüstəm deyilsiniz... Fənəriniz var. Siz də nəzarətçisiniz.'], [K, 'Otuz doqquz il növbədəyəm. Məni burax. Ya da qapını bağla, bu bina bir də oyanmasın.']] } },
        { k: 'vote', g: 'Kamerada seçim edin: Kamili buraxın və ya qapını bağlayın', pts: ['chA', 'chB'], hold: 2, hr: 6 }],
      tape: '' }
  ];
  Y.VOTE = { chA: 'Kamili burax', chB: 'Qapını bağla' };
  Y.ENDS = {
    chA: { n: 'Səhər', t: 'Qapı axıradək açılır. Kamil papağını çıxarır, sizə baş əyir və pilləkənlə yuxarı qalxır. Addım səsləri foyedə kəsilir. Səhər polis kamerada nəzarətçi formasını və beş kaseti tapır. Nərgiz xanım bildiyi hər şeyi danışır, oğurlanmış eksponatlar evə qayıdır. O gündən muzeydə gecələr yalnız saatın səsi eşidilir.' },
    chB: { n: 'Daimi növbə', t: 'Kilid şaqqıldayır, içəridən daha səs gəlmir. Nərgiz xanım sizə təşəkkür edir və kasetləri yandırır. Bir həftə sonra foyedə yeni şəkil asılır: "Ən sadiq nəzarətçilərimiz". Şəkildə {adlar} gülümsəyir. Gecələr isə onların gözləri dəhlizə baxanları izləyir.' }
  };

  /* ---------- plandan hesablanan xəritə ---------- */
  const W = Y.W, H = Y.H, ids = Object.keys(Y.ROOMS), M = Y.Map = { room: new Int8Array(W * H).fill(-1), ceil: new Float32Array(W * H), prop: new Uint8Array(W * H), box: [], shut: { bd: true, vd: true }, ids };
  const at = M.at = (x, z) => x < 0 || z < 0 || x >= W || z >= H ? -1 : M.room[z * W + x];
  ids.forEach((id, i) => { const o = Y.ROOMS[id], r = o.r; for (let z = r[1]; z <= r[3]; z++) for (let x = r[0]; x <= r[2]; x++) { M.room[z * W + x] = i; M.ceil[z * W + x] = o.h; } });
  M.door = new Int8Array(W * H); M.gap = new Uint8Array(W * H);
  Y.GAPS.forEach(g => { for (let z = g[1]; z <= g[3]; z++) for (let x = g[0]; x <= g[2]; x++) { const k = z * W + x; let near = -1; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0], [0, 2], [0, -2]]) { const q = at(x + a, z + b); if (q >= 0 && !M.gap[(z + b) * W + x + a]) { near = q; break; } } M.room[k] = near; M.gap[k] = 1; M.ceil[k] = 2.55; if (g[4]) M.door[k] = g[4] === 'bd' ? 1 : 2; } });
  M.id = (x, z) => ids[at(Math.floor(x), Math.floor(z))] || '';
  M.solid = (x, z) => { const k = z * W + x; if (at(x, z) < 0) return true; const d = M.door[k]; return d === 1 ? M.shut.bd : d === 2 ? M.shut.vd : false; };
  /* əşya qutusu: t=1 hündürdür və görünüşü kəsir */
  M.add = (x0, z0, x1, z1, t) => { M.box.push([x0, z0, x1, z1, t | 0]); for (let z = Math.floor(z0 + .2); z <= Math.floor(z1 - .2); z++) for (let x = Math.floor(x0 + .2); x <= Math.floor(x1 - .2); x++) if (at(x, z) >= 0) M.prop[z * W + x] = Math.max(M.prop[z * W + x], 1 + (t | 0)); };
  M.los = (ax, az, bx, bz) => { const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / .22); for (let i = 1; i < n; i++) { const t = i / n, x = Math.floor(ax + (bx - ax) * t), z = Math.floor(az + (bz - az) * t); if (M.solid(x, z)) return false; } return true; };
  /* dairəni divar və əşyalardan kənara itələyir */
  M.resolve = (o, r) => {
    const cx = Math.floor(o.x), cz = Math.floor(o.z), push = (x0, z0, x1, z1) => { const px = Y.clamp(o.x, x0, x1), pz = Y.clamp(o.z, z0, z1), dx = o.x - px, dz = o.z - pz, d = Math.hypot(dx, dz); if (d >= r) return; if (d > 1e-4) { o.x = px + dx / d * r; o.z = pz + dz / d * r; return; } const e = [o.x - x0, x1 - o.x, o.z - z0, z1 - o.z], m = e.indexOf(Math.min(...e)); if (m === 0) o.x = x0 - r; else if (m === 1) o.x = x1 + r; else if (m === 2) o.z = z0 - r; else o.z = z1 + r; };
    for (const b of M.box) if (o.x > b[0] - r && o.x < b[2] + r && o.z > b[1] - r && o.z < b[3] + r) push(b[0], b[1], b[2], b[3]);
    for (let z = cz - 1; z <= cz + 1; z++) for (let x = cx - 1; x <= cx + 1; x++) if (M.solid(x, z)) push(x, z, x + 1, z + 1);
  };
  /* varlıqlar nəzarət otağına girmir: ora təhlükəsizdir */
  const gi = ids.indexOf('guard'); M.safe = (x, z) => at(Math.floor(x), Math.floor(z)) === gi && x < 21;
  M.walk = (x, z) => !M.solid(x, z) && !M.prop[z * W + x] && at(x, z) !== gi && !(x <= 21 && z >= 58 && z <= 59);
  const from = new Int32Array(W * H), que = new Int32Array(W * H);
  M.near = (x, z) => { x = Math.floor(x); z = Math.floor(z); if (M.walk(x, z)) return [x, z]; for (let r = 1; r < 7; r++) for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if (Math.max(Math.abs(a), Math.abs(b)) === r && M.walk(x + a, z + b)) return [x + a, z + b]; return null; };
  M.path = (ax, az, bx, bz) => {
    const s = M.near(ax, az), e = M.near(bx, bz); if (!s || !e) return null; const S = s[1] * W + s[0], E = e[1] * W + e[0]; from.fill(-1); from[S] = S; que[0] = S; let h = 0, t = 1;
    while (h < t && from[E] < 0) { const k = que[h++], x = k % W, z = k / W | 0; for (let i = 0; i < 4; i++) { const nx = x + (i === 0 ? 1 : i === 1 ? -1 : 0), nz = z + (i === 2 ? 1 : i === 3 ? -1 : 0), q = nz * W + nx; if (nx < 0 || nz < 0 || nx >= W || nz >= H || from[q] >= 0 || !M.walk(nx, nz)) continue; from[q] = k; que[t++] = q; } }
    if (from[E] < 0) return null; const out = []; for (let k = E; k !== S; k = from[k]) out.push([k % W + .5, (k / W | 0) + .5]); return out.reverse();
  };
  M.clear = (ax, az, bx, bz) => { const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / .2), nx = -(bz - az) / (d || 1) * .32, nz = (bx - ax) / (d || 1) * .32; for (let i = 0; i <= n; i++) { const x = ax + (bx - ax) * i / n, z = az + (bz - az) * i / n; if (!M.walk(Math.floor(x + nx), Math.floor(z + nz)) || !M.walk(Math.floor(x - nx), Math.floor(z - nz))) return false; } return true; };
})();
