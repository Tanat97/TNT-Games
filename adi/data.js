/* ADİ ADAM — sabitlər, köməkçilər, mətnlər */
(function () {
  'use strict';
  const A = window.A = { MAX: 8, WALK: 1.5, RUN: 3.7, R: .27, N: 42, ROUND: 60, GUARD_T: 210, FIRE: 9.5 };
  A.clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  A.lerp = (a, b, t) => a + (b - a) * t;
  A.rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  A.wrap = a => { a = (a + Math.PI) % (Math.PI * 2); return (a < 0 ? a + Math.PI * 2 : a) - Math.PI; };
  A.esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* Hərəkətlər: NPC-lər və oyunçular eyni siyahıdan istifadə edir, ona görə kənardan fərqlənmir */
  A.AN = { idle: 0, walk: 1, run: 2, sit: 3, read: 4, phone: 5, call: 6, use: 7, type: 8, drink: 9, grab: 10, reach: 11, aim: 12, lean: 13, talk: 14, fall: 15, look: 16, hide: 17, sitread: 18, sitdrink: 19 };

  A.MODES = [
    { id: 0, name: 'Hamı ovçudur', note: 'Hər kəs gizlənir və axtarır. Hər dəqiqə ən az xal yığan oyundan çıxır.' },
    { id: 1, name: 'Gözətçi', note: 'Gözətçi jiletlidir və gizlənənləri tutur. Qalanlar birlikdə tapşırıq yığır.' }
  ];
  A.LVL = [{ name: 'Asan', th: 3.1, eye: .75, err: 1.5 }, { name: 'Orta', th: 2.75, eye: .95, err: 1 }, { name: 'Çətin', th: 2.45, eye: 1.1, err: .6 }];
  A.BOTS = ['Rauf', 'Günel', 'Elçin', 'Nigar', 'Tural', 'Aysel', 'Kamran', 'Leyla', 'Orxan', 'Səbinə', 'Vüqar', 'Fidan'];

  /* Yer növləri: tapşırığın mətni və orada edilən hərəkət */
  A.SPOTS = {
    bench: { t: 'Skamyada oturun', an: 'sit', d: 5 }, news: { t: 'Oturub qəzet oxuyun', an: 'sitread', d: 5 }, board: { t: 'Lövhəni oxuyun', an: 'look', d: 4 },
    ticket: { t: 'Bilet alın', an: 'use', d: 4 }, vend: { t: 'Avtomatdan su alın', an: 'use', d: 4 }, kiosk: { t: 'Köşkdən qəzet alın', an: 'use', d: 4 }, wall: { t: 'Divara söykənin', an: 'lean', d: 5 },
    chat: { t: 'Söhbətə qoşulun', an: 'talk', d: 5 }, atm: { t: 'Bankomatdan istifadə edin', an: 'use', d: 4 }, cafe: { t: 'Kafedə çay için', an: 'sitdrink', d: 5 }, fount: { t: 'Fəvvarəyə baxın', an: 'phone', d: 4 },
    food: { t: 'Dönər sifariş edin', an: 'use', d: 4 }, shop: { t: 'Vitrinə baxın', an: 'look', d: 4 }, desk: { t: 'Kompüterdə işləyin', an: 'type', d: 5 }, print: { t: 'Sənəd çap edin', an: 'use', d: 4 },
    water: { t: 'Kulerdən su için', an: 'drink', d: 4 }, coffee: { t: 'Kofe hazırlayın', an: 'use', d: 4 }, sofa: { t: 'Divanda jurnal oxuyun', an: 'sitread', d: 5 }, meet: { t: 'İclasda oturun', an: 'sit', d: 5 }, white: { t: 'Lövhəyə baxın', an: 'look', d: 4 }, view: { t: 'Pəncərədən baxın', an: 'call', d: 4 },
    door: { an: 'hide', d: 6 }, train: { an: 'hide', d: 6 }
  };
  A.ITEMS = { bag: 'Sahibsiz çantanı götürün', folder: 'Məxfi qovluğu götürün', apple: 'Dəzgahdan alma oğurlayın', wallet: 'Yerdəki pulqabını götürün', laptop: 'Noutbuku aparın' };
  A.PTS = { spot: 10, blend: 10, follow: 15, grab: 25, pick: 25, hit: 40, miss: -10 };
  A.MAPS = [
    { id: 'metro', name: 'Metro', ev: 'Qatar gəlir!', say: 'Hamı dönüb qatara baxır. Dayanın!' },
    { id: 'kuce', name: 'Küçə', ev: 'Təcili yardım keçir!', say: 'Hamı dönüb maşına baxır. Dayanın!' },
    { id: 'ofis', name: 'Ofis', ev: 'Müdir gəlir!', say: 'Hamı liftə baxır. Dayanın!' }
  ];
})();
