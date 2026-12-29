/* MOYKA SİMULYASİYASI — oyunun bütün rəqəmləri: alətlər, təmir, genişlənmə, şöbələr və iqtisadiyyat.
   Qayda: ilk şöbəni açmaq ən azı 3 iş günü çəkir. İş günü — moykada ən azı DAY_CARS maşın yuyulan təqvim günüdür.
   Bir gündə nə qədər çox oynansa da, iş günü sayı gündə 1-dən çox artmır. Pul da elə hesablanıb ki, tək oyunçu
   şöbə pulunu təqribən 3 günə (gündə 1–1,5 saat) yığsın; dostlarla daha tez yığılır, amma gün şərti qalır. */
(function (R) {
  'use strict';
  const MY = R.MY = R.MY || {};
  const D = MY.D = {};

  D.DAY_CARS = 15;            // iş günü sayılması üçün bir gündə yuyulan maşın
  D.OFF_CAP = 8 * 3600;       // oflayn qazanc ən çox 8 saatlıq hesablanır
  D.OFF_RATE = 0.5;           // oflayn avtomat tunel və şöbələr yarım sürətlə işləyir
  D.SLOTS = [-6.3, -2.1, 2.1, 6.3];   // 4 yuma yerinin x koordinatı
  D.BAY_Z = 0;                // maşının yuma yerində dayandığı z
  D.IN_T = 3.2; D.OUT_T = 2.6;          // maşının girib-çıxma müddəti (s)
  D.REACH = 1.45;             // oyunçu maşının kənarına bu qədər yaxın olmalıdır

  /* Ulduz: təmir, genişlənmə və bəzəklərin cəmi (nüfuz xalı). Ulduz qiymət çarpanını və müştəri axınını artırır */
  D.STAR_AT = [0, 3, 7, 12, 18];
  D.STAR_MULT = [1, 1.3, 1.65, 2.05, 2.5];

  D.CARS = [
    { id: 'hatch', name: 'Hetçbek', base: 5, L: 3.7, W: 1.75, H: 1.45, cab: [0.45, 0.62, -0.1], st: 1 },
    { id: 'sedan', name: 'Sedan', base: 7, L: 4.3, W: 1.8, H: 1.42, cab: [0.5, 0.5, -0.05], st: 1 },
    { id: 'suv', name: 'Cip', base: 10, L: 4.6, W: 1.95, H: 1.75, cab: [0.55, 0.62, -0.12], st: 2 },
    { id: 'van', name: 'Mikroavtobus', base: 12, L: 4.9, W: 1.95, H: 2.05, cab: [0.8, 0.82, -0.08], st: 3 },
    { id: 'lux', name: 'Lüks avtomobil', base: 18, L: 4.7, W: 1.95, H: 1.3, cab: [0.42, 0.42, 0.02], st: 4 }
  ];
  D.COLORS = [0xd23b3b, 0x2f6fd6, 0xf2f2f2, 0x1d1f24, 0x9aa3ad, 0xf0b429, 0x2e9e58, 0x7b4bd1, 0xe86a1c, 0x3cc2c8, 0x8a2a2a, 0xe8d9b5];

  D.STAGES = {
    rinse: { name: 'Yaxalama', tool: 'water', work: 5 },
    soap: { name: 'Köpük', tool: 'foam', work: 5 },
    scrub: { name: 'Ovma', tool: 'brush', work: 8 },
    rinse2: { name: 'Durulama', tool: 'water', work: 4 },
    dry: { name: 'Qurutma', tool: 'dry', work: 6 },
    vac: { name: 'Salonu tozsorma', tool: 'vac', work: 6, pay: 3 },
    wax: { name: 'Mum', tool: 'wax', work: 6, pay: 5 },
    polish: { name: 'Cila', tool: 'wax', work: 8, pay: 9, need: 1 }
  };
  D.BASE_STAGES = ['rinse', 'soap', 'scrub', 'rinse2', 'dry'];
  D.ADDONS = ['vac', 'wax', 'polish'];

  /* Alətlər bütün biznes üçün ortaqdır (şöbələrə də keçir). p — iş sürəti çarpanı */
  D.TOOLS = {
    water: { name: 'Su', icon: 'water', lv: [['Vedrə', 0, 1], ['Şlanq', 150, 1.7], ['Təzyiqli aparat', 1100, 2.6], ['Pro Karçer', 5200, 3.8]] },
    foam: { name: 'Köpük', icon: 'foam', lv: [['Əl sabunu', 0, 1], ['Köpük çiləyici', 240, 1.7], ['Köpük topu', 1600, 2.6], ['Köpük qapısı', 6500, 3.8]] },
    brush: { name: 'Ovma', icon: 'brush', lv: [['Köhnə əski', 0, 1], ['Süngər', 100, 1.7], ['Mikrofibra əlcək', 850, 2.6], ['Fırlanan fırça', 4200, 3.8]] },
    dry: { name: 'Qurutma', icon: 'dry', lv: [['Köhnə dəsmal', 0, 1], ['Mikrofibra dəsmal', 300, 1.7], ['Hava üfürücü', 1900, 2.6], ['Turbo qurutma', 7800, 3.8]] },
    vac: { name: 'Tozsoran', icon: 'vac', opt: true, lv: [['Tozsoran', 500, 1.4], ['Pro tozsoran', 3400, 2.4]], desc: 'Müştərilər salon təmizliyi də istəyəcək: hər maşına +3₼' },
    wax: { name: 'Mum və cila', icon: 'wax', opt: true, lv: [['Mum dəsti', 1200, 1.4], ['Cila maşını', 5600, 2.4]], desc: 'Mum +5₼, cila maşını ilə cila da +9₼' },
    boots: { name: 'Ayaqqabı', icon: 'boots', lv: [['Adi ayaqqabı', 0, 1], ['İdman ayaqqabısı', 350, 1.25], ['Pro rezin çəkmə', 1800, 1.45]], desc: 'Daha sürətli yeriyirsiniz' },
    gloves: { name: 'Əlcək', icon: 'gloves', lv: [['Çılpaq əl', 0, 1], ['Rezin əlcək', 700, 1.15], ['Pro əlcək', 3200, 1.3]], desc: 'Bütün işlər daha tez gedir' }
  };
  D.TOOL_ORDER = ['water', 'foam', 'brush', 'dry', 'vac', 'wax', 'boots', 'gloves'];

  /* Təmir: hər şöbədə ayrıca. pr — nüfuz xalı (ulduz üçün) */
  D.FIX = [
    { id: 'trash', name: 'Zibili daşıyın', desc: 'Həyətdəki köhnə təkərlər, kisələr və qutular', cost: 15, pr: 1 },
    { id: 'lights', name: 'Lampaları dəyişin', desc: 'Sınıq lampalar yanır, moyka işıqlanır', cost: 60, pr: 1 },
    { id: 'drain', name: 'Drenajı açın', desc: 'Gölməçələr yox olur, işlər 10% tez gedir', cost: 180, pr: 1 },
    { id: 'roof', name: 'Damı təmir edin', desc: 'Müştərilər 20% çox gözləyir', cost: 320, pr: 2 },
    { id: 'walls', name: 'Divarları boyayın', desc: 'Moyka təzə görünür', cost: 550, pr: 2 },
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
    { id: 'fountain', name: 'Fəvvarə', desc: 'Həyətin ortasında fəvvarə', cost: 5500, pr: 2 }
  ];
  /* Divar rəngi: təmirdən sonra seçilir (kosmetik) */
  D.PAINTS = [['Göy', 0x3b82c4], ['Yaşıl', 0x2f9e6a], ['Qırmızı', 0xc94a3d], ['Narıncı', 0xe48a2a], ['Bənövşəyi', 0x7a55c9], ['Qara', 0x2a2d34]];
  D.PAINT_COST = 250;

  D.SUP = [
    { id: 'pack', name: 'Şampun (40 maşınlıq)', desc: 'Hər maşın 1 ölçü şampun işlədir. Şampunsuz köpük çox yavaş gedir', cost: 30, add: 40 },
    { id: 'big', name: 'Şampun bidonu (160 maşınlıq)', desc: 'Toptan, daha ucuz', cost: 100, add: 160 },
    { id: 'auto', name: 'Avtomatik sifariş', desc: 'Şampun qurtaranda özü 40 ölçü alır (30₼). Bir dəfə alınır', cost: 1500, once: true }
  ];
  D.STOCK0 = 30;

  /* Şöbələr: hər birinin öz həyəti var. Açılmış, amma hazırda oynanmayan şöbə özü qazandırır */
  D.SITES = [
    { name: 'Köhnə həyət', ground: 0x77705f, grass: 0x6f8a4a, sky: 0xbcd6ea, wall: 0x9b958a },
    { name: 'Nərimanov', ground: 0x6e6e70, grass: 0x5d8f4e, sky: 0xc5dcf0, wall: 0x9a9fa6, cost: 15000, days: 3, stars: 3 },
    { name: 'Yasamal', ground: 0x75685c, grass: 0x709447, sky: 0xf2d2b0, wall: 0xa39484, cost: 40000, days: 6, stars: 4 },
    { name: 'Bulvar', ground: 0x8a8578, grass: 0x4f9a6a, sky: 0xa9d6f0, wall: 0xb8b0a0, cost: 80000, days: 9, stars: 4 },
    { name: 'Ağ Şəhər', ground: 0x8d8f94, grass: 0x5aa167, sky: 0xd8e7f5, wall: 0xc8ccd2, cost: 150000, days: 12, stars: 5 }
  ];
  D.PASSIVE = 30;             // şöbə başına saatda: 30₼ × ulduz × yuma yeri

  D.TUN_T = 40;               // avtomat tunel 40 s-də bir maşın yuyur
  D.TUN_PAY = 0.6;            // əl ilə yumanın 60%-i

  D.BONUS = [40, 70, 110, 150, 200, 260, 320];   // gündəlik bonus, ardıcıl günlərə görə

  D.TASKS = [
    { k: 'wash', n: 12, rew: 60, t: n => `${n} maşın yuyun` },
    { k: 'wash', n: 25, rew: 130, t: n => `${n} maşın yuyun` },
    { k: 'earn', n: 200, rew: 70, t: n => `${n}₼ qazanın` },
    { k: 'earn', n: 600, rew: 150, t: n => `${n}₼ qazanın` },
    { k: 'tip', n: 8, rew: 80, t: n => `${n} müştəridən bəxşiş alın` },
    { k: 'addon', n: 6, rew: 110, t: n => `${n} əlavə xidmət göstərin (salon, mum, cila)`, need: 'addon' },
    { k: 'buy', n: 2, rew: 60, t: n => `${n} şey alın və ya təmir edin` },
    { k: 'perfect', n: 5, rew: 90, t: n => `${n} maşını müştəri gözləmədən yuyun` }
  ];
})(typeof window !== 'undefined' ? window : globalThis);
