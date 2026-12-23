/* Toplan və Məstan — səviyyələr və arenalar.
   Koordinatlar metrlə, y aşağıya artır (y = -3 üç metr yuxarıdır).
   g: torpağın üst xətti [x,y,x,y,…]   b: blok [x,y,en,hündürlük,növ]   sp: tikan [x,y,en]   tramp: batut [x,y,en,güc]
   mv: hərəkətli lövhə   robo: tozsoran   ball: yumaq [x,y,r]   crate: yeşik [x,y,ölçü]   swing: yelləncək [x,y,uzunluq]
   saw: tərəzi lövhə [x,y,uzunluq]   fan: hava axını [x,alt y,en,hündürlük,güc]   cp: dayanacaqlar   exit: yuva   saus: kolbasa */
(function (root) {
  'use strict';
  root.WORLDS = ['Həyət', 'Damlar', 'Sahil'];
  root.LEVELS = [
    { name: 'İlk addım', w: 0, par: 22, start: [2, 0], exit: [39, -1.2], saus: [21, -4.4], lim: [-3, 44], dead: 7, cp: [[19, -1]],
      hint: 'Meyl verin, sonra tullanın: pəncələr sizi başınız baxan tərəfə atır.',
      g: [[-3, 0, 9, 0, 12, -1, 24, -1], [26.6, -1, 31, 0, 34, 0, 36, -1.2, 44, -1.2]], b: [[15, -2, 2.4, 1, 'log']] },
    { name: 'Çuxurlar', w: 0, par: 28, start: [1, 0], exit: [49, -1], saus: [29.3, 1.2], lim: [-3, 54], dead: 7, cp: [[20.5, -1]],
      hint: 'Uzağa atılmaq üçün çox meyl verin. Kolbasa bəzən aşağıda olur.',
      g: [[-3, 0, 8, 0], [11, 0, 15, 0, 17, -1, 23, -1], [26, 0, 27.4, 2.6, 31, 2.6, 31.4, .6, 36, 0], [39.4, -.6, 43, -.6], [46, -1, 54, -1]], sp: [[12.6, 0, 1.2]] },
    { name: 'Batut', w: 0, par: 30, start: [1, 0], exit: [44, -7], saus: [23.5, -9.6], lim: [-3, 49], dead: 7, cp: [[17, -4.5]],
      hint: 'Batut sizi yuxarı atır. Havada fırlanmaq olar.',
      g: [[-3, 0, 13, 0], [13, -4.5, 21, -4.5], [26, -4.5, 33, -4.5], [36.5, -7, 49, -7]], tramp: [[9.5, 0, 2.4, 15.5], [22.2, -3, 2.6, 15.5], [30, -4.5, 2, 13]], b: [[21, -3, 5, 11, 'soil']], sp: [[5, 0, 1.2]] },
    { name: 'Nəhəng yumaq', w: 0, par: 36, start: [1, 0], exit: [55, 0], saus: [40.4, -5.6], lim: [-3, 60], dead: 7, cp: [[21, 0], [36, -1]],
      hint: 'Yumağı itələyin, üstünə çıxın. O sizi tikanların üstündən keçirər.',
      g: [[-3, 0, 6, 0, 8, -1.2, 11, 0, 24, 0], [27, 0, 34, -1, 43, -1], [46, 0, 60, 0]], sp: [[14, 0, 1.6], [29, -.29, 1.1], [49.5, 0, 1.6]], ball: [[9.6, -3, 1.05], [38, -3, 1.05]], b: [[39, -4.6, 3, .5, 'log']] },

    { name: 'Damdan dama', w: 1, par: 34, start: [1, 0], exit: [51, -4], saus: [24.6, -7.4], lim: [-3, 56], dead: 9, cp: [[20, -2], [36, -1.5]],
      hint: 'Divara dirənib pəncələri açsanız, divardan da tullanarsınız.',
      g: [[-3, 0, 7, 0], [10, -1, 15, -1], [18, -2, 27, -2], [30.4, .4, 32, .4, 34, -1.5, 39, -1.5], [42.4, -2.4, 45, -2.4], [48, -4, 56, -4]], b: [[23.6, -4.4, 2, 2.4, 'chim'], [12.2, -2.1, 1, 1.1, 'chim']], thick: 14 },
    { name: 'Yelləncək', w: 1, par: 42, start: [1, 0], exit: [55, -2], saus: [46.2, -5.6], lim: [-3, 60], dead: 9, cp: [[19, -1], [37, -1]],
      hint: 'Tutmaq düyməsini saxlayın, yellənin və buraxın.',
      g: [[-3, 0, 7.5, 0], [15.5, -1, 22, -1], [32, -1, 40, -1], [49.5, -2, 60, -2]], swing: [[11.4, -6.4, 4], [25.2, -7.2, 4], [29.2, -7.2, 4], [44.6, -7.6, 4.2]], thick: 14 },
    { name: 'Asma lövhələr', w: 1, par: 44, start: [1, 0], exit: [56, -6], saus: [31, -9.4], lim: [-3, 61], dead: 9, cp: [[20.5, -2], [38, -5]],
      hint: 'Lövhənin yaxınlaşmasını gözləyin.',
      g: [[-3, 0, 6, 0], [18, -2, 24, -2], [35, -5, 41, -5], [53, -6, 61, -6]], mv: [{ x: 8, y: 0, w: 3, dx: 5.4, dy: -1, t: 7 }, { x: 27, y: -1.4, w: 3, dx: 4.6, dy: -4, t: 8 }, { x: 43.4, y: -5, w: 2.8, dx: 0, dy: -2.4, t: 5 }, { x: 47, y: -5.4, w: 2.8, dx: 3.2, dy: 0, t: 5, ph: 1 }], thick: 14 },
    { name: 'Tozsoranlar', w: 1, par: 42, start: [1, 0], exit: [56, -3], saus: [35.6, -5], lim: [-3, 61], dead: 9, cp: [[20, 0], [40, -2]],
      hint: 'İt də, pişik də tozsorandan qorxur. Üstündən tullanın.',
      g: [[-3, 0, 24, 0], [32, 0, 34, 0, 36, -2, 43, -2], [46, -3, 61, -3]], robo: [{ x: 7, y: -.4, dx: 7, t: 7 }, { x: 47.5, y: -3.4, dx: 5, t: 5 }], saw: [[28, -.2, 6]], sp: [[16.4, 0, 1.2]], b: [[34.6, -4.2, 2, .4, 'log']], thick: 14 },

    { name: 'Körpü', w: 2, par: 40, start: [1, 0], exit: [55, -1], saus: [22.7, -5.4], lim: [-3, 60], dead: 4.4, water: 3, cp: [[19, 0], [38, -.6]],
      hint: 'Su soyuqdur. Yeşikləri itələyib pillə düzəldə bilərsiniz.',
      g: [[-3, 0, 8, 0]], b: [[10.6, 0, 3, .5, 'pier'], [16.4, 0, 9, .5, 'pier'], [36, -.6, 5, .5, 'pier'], [50, -1, 10, .5, 'pier'], [21.6, -4.2, 2.2, .4, 'pier'], [44.6, -1.6, 2.4, .5, 'pier']], crate: [[20.2, -.7, 1.3]],
      mv: [{ x: 28, y: .4, w: 3.2, dx: 0, dy: -.9, t: 3.4, boat: 1 }, { x: 32, y: .2, w: 3, dx: .8, dy: -.7, t: 4, ph: 2, boat: 1 }] },
    { name: 'Neft buruğu', w: 2, par: 52, start: [1, 0], exit: [16.5, -17], saus: [1.4, -13.2], lim: [-3, 22], dead: 4.4, water: 3, cp: [[16, -6], [4.5, -11.4]],
      hint: 'Yuxarı! Yel çarxının havası sizi qaldırır.',
      g: [[-3, 0, 12, 0]], b: [[6.6, -1.8, 3, .4, 'steel'], [10.6, -3.8, 2.8, .4, 'steel'], [14, -6, 5, .4, 'steel'], [2.6, -11.4, 5, .4, 'steel'], [9.6, -13, 2.6, .4, 'steel'], [0, -12.4, 1.8, .4, 'steel'], [13.4, -15.2, 1.8, .4, 'steel'], [14.4, -17, 7, .4, 'steel']],
      mv: [{ x: 11, y: -7.4, w: 2.8, dx: -2, dy: -2.6, t: 6 }], fan: [[14.2, 0, 3.6, 4, 44]] },
    { name: 'Xəzri küləyi', w: 2, par: 46, start: [1, 0], exit: [57, -5], saus: [27.5, -10.2], lim: [-3, 62], dead: 4.4, water: 3, cp: [[21, -4], [38, -3]],
      hint: 'Hava axınında uçun, amma çıxanda meyl verin.',
      g: [[-3, 0, 8, 0]], fan: [[9, 2.6, 4, 8.5, 34], [25.6, 2.6, 4, 13, 34], [44, 2.6, 3.4, 9, 34]], b: [[17, -4, 7, .5, 'pier'], [14, -2.6, 2.4, .5, 'pier'], [32, -3, 9, .5, 'pier'], [49.4, -4, 2.6, .5, 'pier'], [54, -5, 8, .5, 'pier']], sp: [[34.4, -3, 1.2]] },
    { name: 'Evə doğru', w: 2, par: 70, start: [1, 0], exit: [87, -4], saus: [50.9, -6.6], lim: [-3, 92], dead: 4.4, water: 3, cp: [[19, 0], [36, -1], [55, -3], [71, -3]],
      hint: 'Hamısı bir yerdə. Evdə isti yer gözləyir.',
      g: [[-3, 0, 6, 0, 8, -1, 10, -1]], b: [[15, 0, 10, .5, 'pier'], [33, -1, 6, .5, 'pier'], [48, -3, 10, .5, 'pier'], [68, -3, 6, .5, 'pier'], [83, -4, 9, .5, 'pier'], [49.8, -5.5, 2.2, .4, 'pier']], robo: [{ x: 20.6, y: -.4, dx: 3.2, t: 4 }], swing: [[29, -6.8, 4]], saw: [[43.4, -1.6, 6]],
      mv: [{ x: 61, y: -2.6, w: 3, dx: 4, dy: -.8, t: 6 }], fan: [[76, 2.6, 4, 9.5, 34]], tramp: [[11.4, 1.6, 2.2, 13.5]], crate: [[36.8, -2, 1.2]], sp: [[52.6, -3, 1.2]] }
  ];

  root.ARENAS = {
    hoop: { name: 'Basketbol', w: 0, lim: [-9.6, 9.6], ceil: -13, dead: 20, start: [[-3.6, -1], [3.6, -1]], g: [[-9.6, -1.1, -8.2, -.5, -6, 0, 6, 0, 8.2, -.5, 9.6, -1.1]], ball: [[0, -4.4, .5, 'bb']], hoop: { board: 9.45, rim: 7.2, y: -3.3 }, view: [0, -4, 19.6, 10.6] },
    isle: { name: 'Ada davası', w: 2, open: 1, lim: [-15, 15], dead: 6.2, water: 4.6, half: 6, start: [[-3.2, -1], [3.2, -1]], b: [[-6, 0, 12, 1.4, 'isle'], [-6.4, -3.3, 2.8, .45, 'pier'], [3.6, -3.3, 2.8, .45, 'pier']], view: [0, -1.4, 19, 13] },
    feast: { name: 'Kolbasa yarışı', w: 1, lim: [-10, 10], ceil: -13, dead: 20, time: 60, start: [[-3, -1], [3, -1]], g: [[-10, 0, 10, 0]], b: [[-8, -2.2, 3, .4, 'log'], [5, -2.2, 3, .4, 'log'], [-1.8, -4, 3.6, .4, 'log'], [-1, -1.1, 2, 1.1, 'chim']], tramp: [[-9.9, 0, 1.6, 13], [8.3, 0, 1.6, 13]],
      spots: [[-6.5, -3.1], [6.5, -3.1], [0, -4.9], [0, -2.1], [-4.4, -.8], [4.4, -.8], [-9.1, -5.2], [9.1, -5.2], [-4, -5.6], [4, -5.6]], view: [0, -3.9, 20.4, 11.4] }
  };
})(typeof window !== 'undefined' ? window : globalThis);
