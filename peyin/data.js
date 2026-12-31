/* PEYİN FERMASI — sabitlər: yem, qiymətlər, tikililər, səviyyələr, adlar. Məntiq sim.js-dədir. */

export const VAL = [0, 2, 4, 7, 11, 18];                 // peyinin ulduza görə qiyməti, ₼
export const STAR_NAME = ['', 'Zəif', 'Adi', 'Yaxşı', 'Əla', 'Qızıl'];

/* yem: hər peyin bir porsiya yeyir; ulduz aralığı yemdən asılıdır */
export const FEEDS = {
  saman: { name: 'Saman', price: 0.5, st: [1, 2], lvl: 1, col: '#c9a14e' },
  ot:    { name: 'Ot', price: 1.5, st: [2, 3], lvl: 1, col: '#7fa83a' },
  yonca: { name: 'Yonca', price: 3, st: [3, 4], lvl: 4, col: '#4f9a3a' },
  quvve: { name: 'Qüvvəli yem', price: 6, st: [4, 5], lvl: 8, col: '#c8742a' }
};
export const FEED_KEYS = ['saman', 'ot', 'yonca', 'quvve'];

export const DROP_EVERY = 34;          // saniyə: tox inək bu qədər vaxtda bir peyin salır
export const PET_TIME = 150;           // sığallanmış inək bu qədər saniyə +1 ulduz verir
export const FERT_TIME = 300;          // gübrə səpilmiş otlaq bu qədər saniyə +1 ulduz verir
export const MAX_PATS = 40;            // bir otlaqda yerdə ən çox peyin
export const TROUGH_CAP = [20, 40];    // yemliyin tutumu (adi, böyük)
export const HOPPER_CAP = 30;          // toplama qutusunun tutumu
export const BELT_SPEED = 1.1;         // m/s
export const POWER_SELL = 1.2;         // artıq 1 kVt elektrik şəbəkəyə satılanda, ₼
export const BATTERY = 60;             // kVt saxlama tutumu

export const BARROW = [6, 12, 24, 48];          // əl arabasının tutumu
export const BARROW_PRICE = [0, 150, 600, 2000];

/* otlaqlar (sahələr): birincisi pulsuzdur */
export const PEN_PRICE = [0, 400, 1500, 5000];
export const PEN_LVL = [1, 3, 6, 9];
export const PEN_CAP = [6, 10];                  // inək yeri; genişləndirmə 10-a qaldırır
export const PEN_GROW_PRICE = 450;

export const cowPrice = n => Math.round(60 * Math.pow(1.32, Math.max(0, n - 3)) / 5) * 5;     // n: indi neçə inək var
export const robotPrice = k => [120, 320, 750][k] || 0;                                       // k: bu otlaqdakı robot sayı

/* tikililər: lvl açılır, qiymət, tək dəfə */
export const BUILD = {
  sorter:   { name: 'Paylayıcı', lvl: 3, price: 250, desc: 'Toplama qutularından gələn peyini ulduzuna görə satışa və ya maşınlara göndərir. Konveyerlər bunsuz işləmir.' },
  windmill: { name: 'Külək dəyirmanı', lvl: 4, price: 600, desc: 'Hər 15 saniyədə 1 kVt elektrik verir. Pulsuz, amma zəif.' },
  press:    { name: 'Kərmə presi', lvl: 5, price: 800, desc: '3 peyindən 1 kərmə sıxır: qiyməti üç peyinin cəmindən 1,6 dəfə çoxdur. Hər kərməyə 1 kVt gedir.' },
  biogas:   { name: 'Biogaz qurğusu', lvl: 6, price: 1200, desc: 'Peyindən elektrik: hər peyin ulduzundan 1 çox kVt verir. Artıq elektrik şəbəkəyə satılır.' },
  mixer:    { name: 'Gübrə qarışdırıcısı', lvl: 7, price: 1000, desc: '2 peyin + 1 porsiya samandan 1 kisə gübrə. Gübrəni otlağa səpəndə inəklər 5 dəqiqə +1 ulduzlu peyin salır.' }
};

/* hər otlağa ayrıca alınan şeylər */
export const PEN_ITEMS = {
  conveyor: { name: 'Konveyer', lvl: 3, price: 150, need: 'sorter', desc: 'Toplama qutusunu paylayıcıya bağlayır.' },
  autofeed: { name: 'Avto-yemlik', lvl: 3, price: 200, desc: 'Yemlik boşalanda anbardakı yemdən özü doldurulur.' },
  bigtrough: { name: 'Böyük yemlik', lvl: 2, price: 120, desc: 'Yemlik 40 porsiya tutur.' },
  grow: { name: 'Tövləni genişləndir', lvl: 5, price: PEN_GROW_PRICE, desc: 'Otlaqda 10 inəyə yer.' }
};

export const UPGRADES = {
  barrow: { name: 'Əl arabası', desc: 'Daha çox peyin daşıyırsan.' },
  shovel: { name: 'Geniş kürək', lvl: 2, price: 300, desc: 'Bir dəfəyə yanındakı bütün peyinləri götürür (1,3 m).' },
  robo2:  { name: 'Robotlar MK2', lvl: 6, price: 900, desc: 'Robotlar 1,5 dəfə sürətli gedir və bir dəfəyə 4 peyin daşıyır.' },
  boots:  { name: 'Rezin çəkmə', lvl: 2, price: 90, desc: 'Palçıqda 25% tez yeriyirsən.' }
};

export const xpFor = l => Math.round(80 * Math.pow(l - 1, 2.1));      // l səviyyəsinə çatmaq üçün ümumi XP
export const MAX_LVL = 15;

export const COW_NAMES = ['Maral', 'Qaşqa', 'Xallı', 'Sarıqız', 'Bəyaz', 'Qaragöz', 'Nərgiz', 'Ağcan', 'Ceyran', 'Göyçək', 'Zərif', 'Lalə', 'Qumru', 'Bənövşə', 'Pəri', 'Gülsüm', 'Durna', 'Sona', 'Mehri', 'Şirin', 'Telli', 'Xumar', 'Ulduz', 'Səadət', 'Qönçə', 'Dilbər', 'Tükəz', 'Narınc', 'Bahar', 'Fındıq', 'Kəklik', 'Ayna', 'Şəlalə', 'Gülnar', 'Çiçək', 'Badam', 'Pambıq', 'Mələk', 'Səba', 'Xanım'];
/* inək rəngi: dəri teksturası ağ fonda qara ləkələrdir; rəng onu vurur */
export const COW_COLS = ['#ffffff', '#ffffff', '#e8d2b4', '#c98f62', '#a8a29a', '#8a5634', '#fff2dc'];

/* rayon reytinqi: uydurma qonşu fermalar */
export const RIVALS = [
  ['Səməd dayının həyəti', 300, 0.35], ['Gülbəniz xalanın tövləsi', 900, 0.6], ['Kəndin Ulduzu', 2500, 1.1],
  ['Rəşid kişinin ferması', 6000, 1.9], ['Dağətəyi Süd', 14000, 3.2], ['Böyük Tövlə', 32000, 5.5], ['Qızılbulaq Aqro', 80000, 9]
];
