/* MOYKA 2 — birinci şəxs moyka simulyatoru: oyunun bütün rəqəmləri.
   Qayda: ilk şöbəni açmaq ən azı 3 iş günü çəkir. İş günü — moykada ən azı DAY_CARS maşın yuyulan təqvim günüdür.
   Bir gündə nə qədər çox oynansa da, iş günü sayı gündə 1-dən çox artmır. */
(function (R) {
  'use strict';
  const MY = R.MY = R.MY || {};
  const D = MY.D = {};

  D.DAY_CARS = 15;            // iş günü sayılması üçün bir gündə yuyulan maşın
  D.OFF_CAP = 8 * 3600;       // oflayn qazanc ən çox 8 saatlıq hesablanır
  D.OFF_RATE = 0.5;           // oflayn avtomat tunel və şöbələr yarım sürətlə işləyir

  /* Yer: metrlə. Zal x -9..9, z -4.8..4.8. Maşınlar +z tərəfdən (küçədən) girir, -z tərəfdən çıxır */
  D.SLOTS = [-6.75, -2.25, 2.25, 6.75];
  D.HALL = { x: 9, z: 4.8, h: 4.3 };
  D.ROAD_Z = 17;              // küçə
  D.EXIT_Z = -10;             // arxa çıxış yolu
  D.EXIT_X = 18;              // yan çıxış yolu
  D.QUEUE = [[-9.5, 11.5], [-14, 11.5], [-18.5, 11.5], [-29, 16]];  // növbədə gözləyən maşınlar (sonuncu küçədə)
  D.TRASHP = [[-8.3, 4.1], [-8.25, -3.9], [0, 4.0], [-11.2, 2.5], [-12.6, -2.4], [0, -7.5], [4.5, 8.4], [10.2, -6.2], [13, -7.2]];
  D.BENCH = [[10.9, 5.6], [11.8, 5.6], [12.7, 5.6], [13.6, 5.6]];  // müştərilərin gözləmə yeri
  D.DUMP = [-11.6, -7];       // zibil qutusu
  D.RACK = [-8.75, 0];        // alət rəfi (sol divar)
  D.IN_T = 10; D.OUT_T = 12; D.WALK_T = 8;     // maşının girməsi, çıxması, müştərinin yeriməsi (s)
  D.EYE = 1.66; D.SPEED = 3.1; D.RUN = 1.6;

  /* Maşının üst qatı: NU uzunluq boyu, NV yanlardan dama qədər */
  D.NU = 52; D.NV = 34;

  /* Ulduz: təmir, genişlənmə və bəzəklərin cəmi (nüfuz xalı). Ulduz qiymət çarpanını və müştəri axınını artırır */
  D.STAR_AT = [0, 3, 7, 12, 18];
  D.STAR_MULT = [1, 1.3, 1.65, 2.05, 2.5];

  /* L uzunluq, W en, H hündürlük. p — yan profil: [u, dam hündürlüyü] nöqtələri (u=0 arxa, u=1 ön) */
  D.CARS = [
    { id: 'hatch', name: 'Hetçbek', base: 9, L: 3.95, W: 1.76, H: 1.47, st: 1, glass: [0.22, 0.66],
      p: [[0, 0.62], [0.02, 0.9], [0.06, 1.02], [0.1, 1.38], [0.2, 1.47], [0.55, 1.46], [0.66, 1.2], [0.72, 1.0], [0.9, 0.9], [0.97, 0.8], [1, 0.55]] },
    { id: 'sedan', name: 'Sedan', base: 12, L: 4.55, W: 1.82, H: 1.44, st: 1, glass: [0.27, 0.68],
      p: [[0, 0.6], [0.02, 0.92], [0.1, 1.0], [0.2, 1.05], [0.3, 1.38], [0.36, 1.44], [0.56, 1.43], [0.67, 1.12], [0.73, 0.98], [0.9, 0.9], [0.97, 0.78], [1, 0.52]] },
    { id: 'suv', name: 'Krossover', base: 18, L: 4.7, W: 1.92, H: 1.72, st: 2, glass: [0.16, 0.7],
      p: [[0, 0.72], [0.02, 1.1], [0.05, 1.22], [0.09, 1.64], [0.2, 1.72], [0.6, 1.7], [0.7, 1.36], [0.75, 1.2], [0.92, 1.12], [0.98, 0.95], [1, 0.68]] },
    { id: 'van', name: 'Mikroavtobus', base: 22, L: 5.0, W: 1.98, H: 2.05, st: 3, glass: [0.05, 0.86],
      p: [[0, 0.7], [0.015, 1.95], [0.04, 2.05], [0.8, 2.03], [0.9, 1.55], [0.94, 1.12], [0.985, 0.98], [1, 0.66]] },
    { id: 'lux', name: 'Lüks kupe', base: 32, L: 4.75, W: 1.95, H: 1.32, st: 4, glass: [0.3, 0.64],
      p: [[0, 0.56], [0.02, 0.86], [0.12, 0.93], [0.25, 0.98], [0.34, 1.26], [0.42, 1.32], [0.54, 1.3], [0.64, 1.0], [0.72, 0.88], [0.92, 0.78], [0.98, 0.66], [1, 0.48]] }
  ];
  D.COLORS = [0xb3262a, 0x1f4fa8, 0xeeeeea, 0x17181c, 0x8d949c, 0xd9a520, 0x1f6b45, 0x56308f, 0xc85a14, 0x2a8f9c, 0x5c1d1d, 0xd8ccb0, 0x3a3d44, 0x6a7f99];

  /* Alətlər: kind — spray (uzaqdan), wipe (toxunaraq). lv: [ad, qiymət, güc, çatma (m), fırça radiusu (m)]
     Bütün biznes üçün ortaqdır (şöbələrə də keçir) */
  D.TOOLS = {
    water: { name: 'Su', kind: 'spray', lv: [['Bağ şlanqı', 0, 1, 3.2, 0.75], ['Təzyiqli aparat', 450, 1.7, 3.8, 0.8], ['Pro Karçer', 2600, 2.6, 4.4, 0.88], ['Sənaye Karçeri', 7500, 3.6, 5, 0.95]] },
    foam: { name: 'Köpük', kind: 'spray', lv: [['Əl çiləyicisi', 0, 1, 2.4, 0.75], ['Köpük topu', 650, 1.8, 3.4, 0.9], ['Köpük lansı', 3200, 2.8, 4.2, 1.0]] },
    sponge: { name: 'Ovma', kind: 'wipe', lv: [['Köhnə süngər', 0, 1, 1.6, 0.55], ['Mikrofibra əlcək', 320, 1.7, 1.6, 0.62], ['Fırlanan fırça', 2500, 2.8, 1.8, 0.72]] },
    dry: { name: 'Qurutma', kind: 'wipe', lv: [['Köhnə dəsmal', 0, 1, 1.6, 0.6], ['Mikrofibra dəsmal', 380, 1.7, 1.6, 0.68], ['Hava üfürücü', 2300, 2.8, 2.6, 0.85]] },
    wax: { name: 'Mum', kind: 'wipe', opt: true, lv: [['Mum dəsti', 900, 1, 1.6, 0.6], ['Cila maşını', 4200, 2.2, 1.7, 0.7]], desc: 'Müştərilər mum da istəyəcək: hər belə maşına +8₼, cila maşını ilə +14₼' },
    tire: { name: 'Təkər', kind: 'spray', opt: true, lv: [['Təkər parıldadıcısı', 450, 1, 2.2, 0.41]], desc: 'Müştərilər təkər parıltısı da istəyəcək: hər belə maşına +4₼' },
    belt: { name: 'Kəmər', kind: 'none', opt: true, lv: [['Alət kəməri', 150, 1]], desc: 'Alətləri rəfə getmədən dəyişin: 1–6 düymələri və ya aşağıdakı panel' },
    boots: { name: 'Ayaqqabı', kind: 'none', lv: [['Adi ayaqqabı', 0, 1], ['İdman ayaqqabısı', 350, 1.2], ['Pro rezin çəkmə', 1800, 1.4]], desc: 'Daha sürətli yeriyirsiniz' },
    gloves: { name: 'Əlcək', kind: 'none', lv: [['Çılpaq əl', 0, 1], ['Rezin əlcək', 700, 1.15], ['Pro əlcək', 3200, 1.3]], desc: 'Bütün alətlər daha tez işləyir' }
  };
  D.TOOL_ORDER = ['water', 'foam', 'sponge', 'dry', 'wax', 'tire', 'belt', 'boots', 'gloves'];
  D.HAND = ['water', 'foam', 'sponge', 'dry', 'wax', 'tire'];     // əldə tutulan alətlər (rəfdə və kəmərdə)

  /* Təmir: hər şöbədə ayrıca. pr — nüfuz xalı (ulduz üçün). trash pulsuzdur: zibili əl ilə daşıyırsınız */
  D.TRASH_N = 9;
  D.FIX = [
    { id: 'trash', name: 'Zibili daşıyın', desc: 'Həyətdəki təkərləri, kisələri və qutuları zibil qutusuna atın', cost: 0, pr: 1, hand: true },
    { id: 'lights', name: 'Lampaları dəyişin', desc: 'Sınıq lampalar yanır, zal işıqlanır', cost: 60, pr: 1 },
    { id: 'drain', name: 'Drenajı açın', desc: 'Gölməçələr yox olur, işlər 10% tez gedir', cost: 180, pr: 1 },
    { id: 'roof', name: 'Damı təmir edin', desc: 'Damdan su damcılamır, müştərilər 20% çox gözləyir', cost: 320, pr: 2 },
    { id: 'walls', name: 'Divarları boyayın', desc: 'Qrafiti və qopmuş suvaq gedir', cost: 550, pr: 2 },
    { id: 'floor', name: 'Döşəməyə plitə', desc: 'Çatlı beton əvəzinə plitə, işlər 10% tez gedir', cost: 900, pr: 2, req: 'drain' },
    { id: 'sign', name: 'Neon lövhə', desc: 'Uzaqdan görünür: müştərilər daha tez-tez gəlir', cost: 1250, pr: 2, req: 'lights' },
    { id: 'bench', name: 'Gözləmə yeri', desc: 'Növbədə 4 maşın durur, müştərilər 40 s çox gözləyir', cost: 1700, pr: 1, req: 'roof' },
    { id: 'cafe', name: 'Çay köşkü', desc: 'Gözləyən müştəri çay alır: hər maşına əlavə gəlir', cost: 3200, pr: 2, req: 'bench' }
  ];
  /* Genişlənmə: yuma yerləri və avtomat tunel */
  D.EXP = [
    { id: 'bay2', name: '2-ci yuma yeri', desc: 'Eyni anda 2 maşın. Dostlarla oynayanda çox qazandırır', cost: 1500, pr: 1, req: 'trash', bays: 2 },
    { id: 'bay3', name: '3-cü yuma yeri', desc: 'Eyni anda 3 maşın', cost: 5200, pr: 1, stars: 3, need: 'bay2', bays: 3 },
    { id: 'bay4', name: '4-cü yuma yeri', desc: 'Eyni anda 4 maşın', cost: 12500, pr: 1, stars: 4, need: 'bay3', bays: 4 },
    { id: 'tunnel', name: 'Avtomat tunel', desc: 'Özü maşın yuyur, siz oyunda olmayanda da (8 saatadək) qazandırır', cost: 9000, pr: 2, stars: 3 }
  ];
  D.DECO = [
    { id: 'flowers', name: 'Gül dibçəkləri', desc: 'Girişə güllər', cost: 400, pr: 1 },
    { id: 'flags', name: 'Bayraqlar', desc: 'Yolun kənarında rəngli bayraqlar', cost: 750, pr: 1 },
    { id: 'palm', name: 'Palma ağacları', desc: 'İki palma', cost: 1600, pr: 1 },
    { id: 'fountain', name: 'Fəvvarə', desc: 'Həyətdə fəvvarə', cost: 5500, pr: 2 }
  ];
  D.PAINTS = [['Göy', 0x3b6f9e], ['Yaşıl', 0x2f7f5a], ['Qırmızı', 0xa8433a], ['Narıncı', 0xd0802f], ['Boz', 0x7c8088], ['Qara', 0x2a2d34]];
  D.PAINT_COST = 250;

  D.SUP = [
    { id: 'pack', name: 'Şampun (40 maşınlıq)', desc: 'Hər maşının köpüyü 1 ölçü şampun işlədir. Şampunsuz köpük çox zəif olur', cost: 30, add: 40 },
    { id: 'big', name: 'Şampun bidonu (160 maşınlıq)', desc: 'Toptan, daha ucuz', cost: 100, add: 160 },
    { id: 'auto', name: 'Avtomatik sifariş', desc: 'Şampun qurtaranda özü 40 ölçü alır (30₼). Bir dəfə alınır', cost: 1500, once: true }
  ];
  D.STOCK0 = 30;

  /* Şöbələr: hər birinin öz həyəti var. Açılmış, amma hazırda oynanmayan şöbə özü qazandırır */
  D.SITES = [
    { name: 'Köhnə həyət', ground: 0x6f6a5e, grass: 0x5f7a40, sky: 0xbcd3e6, wall: 0x8f8a80 },
    { name: 'Nərimanov', ground: 0x66676a, grass: 0x557f46, sky: 0xc5dcf0, wall: 0x9a9fa6, cost: 15000, days: 3, stars: 3 },
    { name: 'Yasamal', ground: 0x6e6257, grass: 0x66863f, sky: 0xf0d3b4, wall: 0xa39484, cost: 40000, days: 6, stars: 4 },
    { name: 'Bulvar', ground: 0x7f7a6e, grass: 0x4a8a5f, sky: 0xa9d0ea, wall: 0xb8b0a0, cost: 80000, days: 9, stars: 4 },
    { name: 'Ağ Şəhər', ground: 0x85878c, grass: 0x50915c, sky: 0xd8e6f3, wall: 0xc8ccd2, cost: 150000, days: 12, stars: 5 }
  ];
  D.PASSIVE = 40;             // şöbə başına saatda: 40₼ × ulduz × yuma yeri

  D.TUN_T = 40;               // avtomat tunel 40 s-də bir maşın yuyur
  D.TUN_PAY = 0.6;            // əl ilə yumanın 60%-i

  /* Müştəri: gəlmə aralığı (s), səbir (s), əlavə xidmətlər */
  D.ARRIVE = 75; D.BAY_PAT = 300; D.Q_PAT = 150;
  D.ADD = { wax: [8, 14], tire: 4, cafe: 3 };

  D.BONUS = [40, 70, 110, 150, 200, 260, 320];   // gündəlik bonus, ardıcıl günlərə görə

  D.TASKS = [
    { k: 'wash', n: 10, rew: 70, t: n => `${n} maşın yuyun` },
    { k: 'wash', n: 20, rew: 150, t: n => `${n} maşın yuyun` },
    { k: 'earn', n: 250, rew: 80, t: n => `${n}₼ qazanın` },
    { k: 'earn', n: 700, rew: 170, t: n => `${n}₼ qazanın` },
    { k: 'tip', n: 6, rew: 90, t: n => `${n} müştəridən bəxşiş alın` },
    { k: 'addon', n: 5, rew: 120, t: n => `${n} əlavə xidmət göstərin (mum, təkər)`, need: 'addon' },
    { k: 'buy', n: 2, rew: 60, t: n => `${n} şey alın və ya təmir edin` },
    { k: 'perfect', n: 5, rew: 100, t: n => `${n} maşını 5 ulduzla təhvil verin` }
  ];
  /* Hər maşın növü üçün əlin çatdığı səth hissələri (furqonun damı kimi yerlər sayılmır) */
  D.REACH = ["/v/77SGs/P//////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////v98ewoo=", "v7D/+VnQ//////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////8L+5+fBf0=", "/ff//1/3/f//////////////////////////////////////////////////////////////////////////////////////////////////+////zsAAPj//78AAID///8LAAD4//+/AACA////CwAA+P//vwAAgP///wsAAPj//78DAID//////7////////////////////////////////////////////////////////////////////////////////////////////////////9////vdd8=", "/////////v//////////////////////////////////////////////////////////////////////////////////////92/v/f//AQAAAAD8PwAAAADA/wEAAAAA/D8AAAAAwP8BAAAAAPw/AAAAAMD/AwAAAAD8HwAAAADA/wMAAAAA/B8AAAAAwP////be/////////////////////////////////////////////////////////////////////////////////////////////////+8=", "t5rlfwTQ/f///////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////3+rWf5HAN0="];
})(typeof window !== 'undefined' ? window : globalThis);
