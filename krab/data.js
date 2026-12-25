/* KRAB KOLONİYASI — oyunun rəqəmləri və mətnləri: ehtiyatlar, tikililər, düşmənlər, güclənmələr, tapşırıqlar */
(function () {
  'use strict';
  const K = window.K = {};
  /* ---------- köməkçilər ---------- */
  K.clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  K.lerp = (a, b, t) => a + (b - a) * t;
  K.smooth = (a, b, x) => { const t = K.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  K.turn = (a, b, t) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return a + d * t; };
  K.rnd = (a, b) => a + Math.random() * (b - a);
  K.pick = a => a[Math.random() * a.length | 0];
  K.fmt = n => n >= 1e6 ? (n / 1e6).toFixed(1).replace('.', ',') + 'M' : n >= 1e4 ? (n / 1e3).toFixed(1).replace('.', ',') + 'K' : String(Math.floor(n));

  /* ---------- ehtiyatlar ---------- */
  K.R = ['food', 'stone', 'coral', 'bone', 'obs', 'crys'];
  K.RES = {
    food: { n: 'Yem', c: '#8ddb5c' }, stone: { n: 'Daş', c: '#b9c4c9' }, coral: { n: 'Mərcan', c: '#ff7a6b' },
    bone: { n: 'Sümük', c: '#f2e7c9' }, obs: { n: 'Obsidian', c: '#a45cff' }, crys: { n: 'Kristal', c: '#4fe3ff' }, pearl: { n: 'İnci', c: '#fff2f6' }
  };
  K.RZ = { bone: 2, obs: 3, crys: 4 };                                                    // nadir ehtiyat → zona
  /* ---------- dərinlik zonaları ---------- */
  K.ZT = [75, 150, 235, 330, 430];
  K.ZONES = [
    { n: 'Mərcan bağı', fog: '#0f7ba6', top: '#8fe6ee', sand: '#d2a866', sand2: '#a57c48', li: 1 },
    { n: 'Yosun meşəsi', fog: '#16695f', top: '#a6e8a8', sand: '#97a263', sand2: '#5f7546', li: .85 },
    { n: 'Sümük çölü', fog: '#2c5680', top: '#a9cdec', sand: '#bfae98', sand2: '#8d8078', li: .68 },
    { n: 'Vulkan yarğanı', fog: '#4b2230', top: '#c9745a', sand: '#4a3d40', sand2: '#2b2327', li: .52 },
    { n: 'Kristal uçurum', fog: '#2c2570', top: '#7f7be8', sand: '#575389', sand2: '#36325f', li: .45 },
    { n: 'Dibsiz qaranlıq', fog: '#081a33', top: '#1f4d78', sand: '#33404f', sand2: '#1c2632', li: .32 }
  ];
  /* ---------- dünyadakı obyektlər ---------- r: ehtiyat, a: miqdar, hp: neçə zərbə, rad: toqquşma */
  K.NODES = {
    weed: { n: 'Yosun', r: 'food', a: 3, hp: 1, rad: 0 }, kelp: { n: 'Dəniz kələmi', r: 'food', a: 7, hp: 2, rad: .3 },
    rock: { n: 'Daş', r: 'stone', a: 5, hp: 3, rad: 1 }, corA: { n: 'Budaqlı mərcan', r: 'coral', a: 5, hp: 2, rad: .6 },
    corB: { n: 'Boru mərcan', r: 'coral', a: 6, hp: 3, rad: .7 }, corC: { n: 'Lövhə mərcan', r: 'coral', a: 5, hp: 2, rad: .8 },
    bone: { n: 'Sümük', r: 'bone', a: 4, hp: 3, rad: .7 }, obs: { n: 'Obsidian', r: 'obs', a: 4, hp: 4, rad: .8 },
    crys: { n: 'Kristal', r: 'crys', a: 4, hp: 4, rad: .7 }, clam: { n: 'İnci balıqqulağı', r: 'pearl', a: 2, hp: 3, rad: .8 }
  };
  /* ---------- tikililər ---------- lv: yuvanın tələb olunan səviyyəsi */
  K.B = {
    burrow: { n: 'Sığınacaq', d: 'Koloniyada 3 krablıq yer açır.', lv: 1, r: 1.5, hp: 120, c: { stone: 15, coral: 5 } },
    farm: { n: 'Yosun tarlası', d: 'Fermerlər burada yem yetişdirir.', lv: 1, r: 1.9, hp: 90, c: { stone: 10, coral: 6 } },
    quarry: { n: 'Daş ocağı', d: 'Yığıcılar burada daş çıxarır.', lv: 1, r: 1.8, hp: 140, c: { stone: 12, coral: 15 } },
    reef: { n: 'Mərcan şitilliyi', d: 'Yığıcılar burada mərcan böyüdür.', lv: 1, r: 1.8, hp: 100, c: { stone: 22, food: 15 } },
    spike: { n: 'Tikan qülləsi', d: 'Yaxınlaşan düşmənə iynə atır.', lv: 1, r: 1.1, hp: 160, c: { stone: 22, coral: 14 } },
    wall: { n: 'Mərcan divar', d: 'Düşmənin yolunu kəsir.', lv: 1, r: 1, hp: 260, c: { stone: 8 } },
    store: { n: 'Anbar', d: 'Hər ehtiyatın yerini artırır.', lv: 1, r: 1.6, hp: 150, c: { stone: 30, coral: 12 } },
    shop: { n: 'Emalatxana', d: 'Qısqac, qabıq və ayaqları daha yüksək səviyyəyə qaldırmağa imkan verir.', lv: 2, r: 1.7, hp: 160, c: { stone: 40, coral: 30 } },
    lamp: { n: 'Nur mərcanı', d: 'Ətrafı işıqlandırır, yaxındakı krabları sağaldır.', lv: 2, r: .8, hp: 90, c: { coral: 26, food: 10 } },
    hatch: { n: 'Körpəxana', d: 'Yeni krablar daha tez doğulur.', lv: 2, r: 1.7, hp: 120, c: { stone: 35, food: 40 } },
    fort: { n: 'Keşikçi qalası', d: 'Keşikçilərin canını və zərbəsini artırır.', lv: 3, r: 1.8, hp: 260, c: { stone: 60, bone: 14 } },
    jelly: { n: 'Meduza qülləsi', d: 'Ətrafdakı bütün düşmənləri cərəyanla vurur və yavaşıdır.', lv: 3, r: 1.1, hp: 170, c: { coral: 45, bone: 12 } },
    shrine: { n: 'İnci məbədi', d: 'Hər səhər inci verir, qazanılan təcrübəni artırır.', lv: 4, r: 1.7, hp: 200, c: { bone: 35, obs: 20 } },
    cannon: { n: 'Buxar topu', d: 'Uzağa atır, partlayışı bir neçə düşmənə dəyir.', lv: 5, r: 1.4, hp: 220, c: { obs: 40, crys: 18 } }
  };
  K.BK = Object.keys(K.B);
  const mul = (c, m) => { const o = {}; for (const k in c) o[k] = Math.ceil(c[k] * m); return o; };
  K.costB = (t, l) => mul(K.B[t].c, l <= 1 ? 1 : 1.2 * Math.pow(1.62, l - 1));       // l: alınacaq səviyyə
  K.hpB = (t, l) => Math.round(K.B[t].hp * Math.pow(1.35, l - 1));
  K.costNest = l => {                                                                     // l → l+1
    const c = { stone: Math.ceil(55 * Math.pow(1.66, l - 1)), coral: Math.ceil(38 * Math.pow(1.66, l - 1)) };
    if (l >= 2) c.bone = Math.ceil(14 * Math.pow(1.6, l - 2)); if (l >= 3) c.obs = Math.ceil(14 * Math.pow(1.6, l - 3)); if (l >= 4) c.crys = Math.ceil(14 * Math.pow(1.6, l - 4)); return c;
  };
  K.nestR = l => 16 + 3 * Math.min(l, 9);
  K.nestHp = l => Math.round(500 * Math.pow(1.35, l - 1));
  K.cap = (l, st) => Math.round(200 * Math.pow(1.62, l - 1) + st.reduce((s, x) => s + 110 * Math.pow(1.5, x - 1), 0));
  K.prodMul = l => Math.pow(1.36, l - 1);

  /* ---------- düşmənlər ---------- ai: m (yaxın), c (atılma), a (ətrafına zərbə), r (uzaqdan) */
  K.E = [
    { id: 'shrimp', n: 'Talançı karides', hp: 22, dmg: 5, sp: 4.2, r: 1.7, xp: 6, food: 2, ai: 'm', y: .3, rad: .6, z: [0, 1, 2] },
    { id: 'cuda', n: 'Barrakuda', hp: 30, dmg: 9, sp: 5.6, r: 5, xp: 10, food: 4, ai: 'c', y: 1, rad: .7, z: [0, 1, 2, 5] },
    { id: 'jelly', n: 'Zəhərli meduza', hp: 36, dmg: 8, sp: 2, r: 3, xp: 11, food: 2, ai: 'a', y: 1.6, rad: .8, z: [1, 2, 4] },
    { id: 'eel', n: 'Mureyn ilanbalığı', hp: 48, dmg: 13, sp: 5, r: 4.6, xp: 16, food: 5, ai: 'c', y: .7, rad: .7, z: [1, 2, 3] },
    { id: 'urchin', n: 'Tikan atan kirpi', hp: 52, dmg: 10, sp: 2.4, r: 12, xp: 17, food: 3, ai: 'r', y: .6, rad: .9, z: [2, 3, 4] },
    { id: 'lobster', n: 'Zirehli xərçəng', hp: 110, dmg: 17, sp: 3.6, r: 2.4, xp: 28, food: 8, ai: 'm', y: .4, rad: 1, z: [3, 4, 5] },
    { id: 'angler', n: 'Fənərli balıq', hp: 80, dmg: 19, sp: 5.4, r: 5, xp: 30, food: 7, ai: 'c', y: 1.2, rad: 1, z: [4, 5] },
    { id: 'squid', n: 'Mürəkkəb kalmarı', hp: 74, dmg: 16, sp: 4, r: 13, xp: 32, food: 7, ai: 'r', y: 1.6, rad: .9, z: [5] },
    { id: 'bcrab', n: 'Zirehli kral', hp: 620, dmg: 24, sp: 3.4, r: 4, xp: 160, food: 40, ai: 'm', y: 0, rad: 2.4, boss: 1, z: [] },
    { id: 'bangler', n: 'Dərinlik fənəri', hp: 700, dmg: 28, sp: 5, r: 8, xp: 190, food: 45, ai: 'c', y: 2, rad: 2.4, boss: 1, z: [] },
    { id: 'kraken', n: 'Kraken', hp: 900, dmg: 26, sp: 2.8, r: 15, xp: 240, food: 60, ai: 'r', y: 2.4, rad: 2.6, boss: 1, z: [] },
    { id: 'gold', n: 'Qızıl balıq', hp: 26, dmg: 0, sp: 7, r: 0, xp: 25, food: 5, ai: 'f', y: 1.2, rad: .7, z: [] }
  ];
  K.GUARD = 50;
  K.eHp = (k, l) => Math.round(K.E[k].hp * (1 + .24 * (l - 1)) * Math.pow(1.02, l - 1));
  K.eDmg = (k, l) => K.E[k].dmg * (1 + .13 * (l - 1));

  /* ---------- krabın avadanlığı ---------- */
  K.GEAR = {
    claw: { n: 'Qısqac', d: 'Zərbə və yığım gücü', c: { stone: 12, coral: 8 } },
    shell: { n: 'Qabıq', d: 'Can və təzyiqə dözüm', c: { stone: 14, coral: 6 } },
    legs: { n: 'Ayaqlar', d: 'Sürət və sıçrayış', c: { coral: 12, food: 12 } },
    bag: { n: 'Kisə', d: 'Üstünüzdə daşıdığınız yük', c: { food: 14, coral: 8 } }
  };
  K.costG = (g, l) => {                                                                    // l → l+1
    const c = mul(K.GEAR[g].c, Math.pow(1.55, l - 1)); if (l >= 3) c.bone = Math.ceil(6 * Math.pow(1.5, l - 3)); if (l >= 5) c.obs = Math.ceil(7 * Math.pow(1.5, l - 5)); if (l >= 7) c.crys = Math.ceil(8 * Math.pow(1.5, l - 7)); return c;
  };
  K.xpFor = l => Math.round(36 * Math.pow(l, 1.45));
  /* Qabıq dəyişəndə seçilən güclər: hər biri sonsuz sayda yığılır */
  K.PERK = {
    dmg: ['Kəskin qısqac', '+12% zərbə gücü'], hp: ['Qalın qabıq', '+18 can'], spd: ['Cəld ayaqlar', '+5% sürət'], gat: ['Bacarıqlı yığıcı', '+20% ehtiyat yığımı'],
    bag: ['Geniş kisə', '+15 yük yeri'], reg: ['Tez sağalma', 'Saniyədə +0,6 can'], crit: ['Zəif nöqtə', '+7% ikiqat zərbə şansı'], leech: ['Can alan', 'Vurduğunuz zərbənin 3%-i can olur'],
    cool: ['Çevik sinir', 'Bacarıqlar 9% tez dolur'], wave: ['Güclü dalğa', 'Dalğa zərbəsi +25%'], hung: ['Az yeyən', 'Aclıq 12% yavaş artır'], thorn: ['Tikanlı bel', 'Sizi vuran +5 zədə alır'], xp: ['Maraqlı krab', '+8% təcrübə']
  };
  K.PETS = {
    horse: { n: 'Dəniz atı', d: 'Yığdığınız ehtiyatı artırır', c: '#ffc44d' }, puffer: { n: 'Şarbalığı', d: 'Yaxındakı düşmənə tikan atır', c: '#ffe07a' },
    turtle: { n: 'Dəniz tısbağası', d: 'Sizi zaman-zaman sağaldır', c: '#69d08c' }, ray: { n: 'Skat', d: 'Sürətinizi artırır', c: '#7fb4ff' }
  };
  K.PK = Object.keys(K.PETS);
  K.SKINS = [
    { n: 'Mərcan', a: '#ff5a2c', b: '#ffb27a', p: 0 }, { n: 'Dəniz mavisi', a: '#1f7fe0', b: '#9fdcff', p: 15 }, { n: 'Yosun', a: '#4a9c3b', b: '#d6ef8f', p: 15 }, { n: 'Bənövşə', a: '#8a3fd1', b: '#f0b0ff', p: 25 },
    { n: 'Gecə', a: '#23283c', b: '#5fe6ff', p: 40 }, { n: 'Mərmər', a: '#efe6d8', b: '#c08a5a', p: 40 }, { n: 'Yaqut', a: '#c3123c', b: '#ff9ab0', p: 60 }, { n: 'Qızıl', a: '#e0a016', b: '#fff0a8', p: 120 }
  ];
  K.HATS = [
    { n: 'Sadə qabıq', p: 0 }, { n: 'Aktiniya', p: 20 }, { n: 'Dəniz ulduzu', p: 20 }, { n: 'İlbiz evi', p: 35 }, { n: 'Kapitan papağı', p: 60 }, { n: 'Kristal daraq', p: 80 }, { n: 'Tac', p: 150 }
  ];
  /* ---------- möhtəşəm yerlər ---------- */
  K.LM = {
    wreck: { n: 'Batmış gəmi', out: { stone: 1, coral: 1 } }, whale: { n: 'Balina sümükləri', out: { bone: 1 } }, vents: { n: 'Buxar bacaları', out: { obs: 1 } },
    temple: { n: 'Unudulmuş məbəd', out: { bone: .6, obs: .6 } }, geode: { n: 'Kristal mağara', out: { crys: 1 } }
  };
  /* ---------- tapşırıqlar ---------- */
  K.TUT = [
    { t: '10 yem yığın', h: d => d ? 'Yosunun yanında zərbə düyməsini basıb saxlayın' : 'Yosunun yanında siçanın sol düyməsini basıb saxlayın', k: 'g_food', n: 10 },
    { t: '15 daş yığın', h: () => 'Boz qayalar yuvanın ətrafındadır', k: 'g_stone', n: 15 },
    { t: '10 mərcan yığın', h: () => 'Rəngli mərcanları qısqacla qırın', k: 'g_coral', n: 10 },
    { t: 'Yükü yuvaya gətirin', h: () => 'Yuvaya yaxınlaşanda kisə özü boşalır', k: 'drop', n: 1 },
    { t: 'Sığınacaq tikin', h: () => '"Tikinti" düyməsi ilə yuvanın yanında yer seçin', k: 'b_burrow', n: 1 },
    { t: 'Yosun tarlası tikin', h: () => 'Koloniya özü yem yetişdirsin', k: 'b_farm', n: 1 },
    { t: 'Qısqacı gücləndirin', h: () => '"Krab" bölməsindən', k: 'gear', n: 1 },
    { t: 'Tikan qülləsi tikin', h: () => 'Gecə düşmənlər yuvaya hücum edir', k: 'b_spike', n: 1 },
    { t: 'Bir gecə dözün', h: () => 'Yuvanı səhərə qədər qoruyun', k: 'night', n: 1 },
    { t: 'Yuvanı 2-ci səviyyəyə qaldırın', h: () => '"Koloniya" bölməsindən', k: 'nest', n: 1 },
    { t: 'Uzaqda bir sandıq açın', h: () => 'Xəritədəki qızılı işarələrə baxın', k: 'chest', n: 1 }
  ];
  K.QUEST = [
    { k: 'g_food', t: n => n + ' yem yığın', n: 30 }, { k: 'g_stone', t: n => n + ' daş yığın', n: 35 }, { k: 'g_coral', t: n => n + ' mərcan yığın', n: 30 }, { k: 'g_bone', t: n => n + ' sümük yığın', n: 14, lv: 4 },
    { k: 'g_obs', t: n => n + ' obsidian yığın', n: 12, lv: 8 }, { k: 'g_crys', t: n => n + ' kristal yığın', n: 12, lv: 11 }, { k: 'kill', t: n => n + ' düşmən məğlub edin', n: 10 }, { k: 'build', t: n => n + ' tikili qurun və ya gücləndirin', n: 3, s: .35 },
    { k: 'chest', t: n => n + ' sandıq açın', n: 1, s: .15, lv: 3 }, { k: 'night', t: n => n + ' gecə dözün', n: 1, s: .15 }, { k: 'boss', t: n => n + ' nəhəng məğlub edin', n: 1, s: 0, lv: 5 }, { k: 'rescue', t: n => n + ' azmış krabı evə gətirin', n: 1, s: .15, lv: 2 }
  ];
  /* Nailiyyətlər: hər pillədən sonra növbətisi açılır */
  K.ACH = [
    ['gath', 'Yığıcı', 'ehtiyat yığın', 100, 3], ['kill', 'Döyüşçü', 'düşmən məğlub edin', 15, 3], ['boss', 'Nəhəng ovçusu', 'nəhəng məğlub edin', 1, 2.5], ['build', 'Memar', 'dəfə tikin və ya gücləndirin', 5, 2.4],
    ['night', 'Gecə keşikçisi', 'gecə dözün', 3, 2.2], ['chest', 'Xəzinə axtaran', 'sandıq açın', 2, 2.2], ['far', 'Dərinlik səyyahı', 'metr dərinə enin', 100, 1.8], ['rescue', 'Xilaskar', 'krabı evə gətirin', 1, 2.5]
  ];
  K.achAt = (a, i) => Math.round(a[3] * Math.pow(a[4], i));
})();
