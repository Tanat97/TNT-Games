// 30 levels. Units are tiles: the screen is 32 x 18, floor top is y=13, ceiling bottom is y=3.
// Object kinds: b block, s spike, w saw, u bullet, t spring, k key, d door, f deadly fake door, c deadly cup.
// Block flags: inv = invisible until touched, fake = looks solid but is not.
(function () {
  const F = 13;
  const B = (x, y, w, h, id, more) => ({ k: 'b', x, y, w, h, id, ...more });
  const fl = (a, b, id) => B(a, F, b - a, 5, id);
  const S = (x, w, id, y = F - 0.6, dir = 'u') => ({ k: 's', x, y, w, h: 0.6, id, dir });
  const hid = (x, w, id) => S(x, w, id, F + 0.1);              // spikes hidden in the floor
  const up = id => ['mv', id, 0, -0.7, 5];
  const CS = (x, w, id, y = 3) => S(x, w, id, y, 'd');         // ceiling spikes
  const D = (x, y = F, more) => ({ k: 'd', x, y: y - 1.8, w: 1.3, h: 1.8, id: 'd', ...more });
  const K = (x, y) => ({ k: 'k', x, y, w: 0.8, h: 0.8, id: 'k' });
  const Z = (x, w = 1) => [x, -2, w, 22];
  const drop = (id, sp = 14) => ['mv', id, 0, 14, sp];         // far below the screen, so nobody can ride it and survive
  const room = [B(0, 0, 32, 3), B(0, 0, 1, 18), B(31, 0, 1, 18)];
  const L = (name, say, o, tr = [], more = {}) => ({ name, say, s: [2, 12], o: [...room, ...o], tr, ...more });

  LD.kit = { B, fl, S, hid, up, CS, D, K, Z, drop, L }; // shared with levels2.js

  LD.LEVELS = [
    // ---- 1-5
    L('Asan level', 'Sağa gedin. Vəssalam.',
      [fl(0, 14), fl(14, 17, 'p'), fl(17, 32), D(28)],
      [{ z: Z(13.4), a: [drop('p', 16)] }]),
    L('Eyni level', 'Artıq hər şeyi bilirsiniz.',
      [fl(0, 19), fl(19, 22, 'p'), fl(22, 25), fl(25, 27, 'q'), fl(27, 32), D(28.5)],
      [{ z: Z(17.7), a: [drop('p')] }, { z: Z(23.8), a: [drop('q')] }]),
    L('Üstündən tullanın', 'Tikanlar tərpənmir. Söz.',
      [fl(0, 32), S(10, 2, 's'), S(19, 1.5), hid(22.5, 1.5, 'a'), hid(26.3, 1.2, 'b'), D(28.5)],
      [{ z: [8.2, 3, 3, 8.9], a: [['mv', 's', 3.5, 0, 8]] }, { z: [18.5, 3, 3, 8.9], a: [up('a')] }, { z: Z(25), a: [up('b')] }]),
    L('Utancaq qapı', 'Qapını qorxutmayın.',
      [fl(0, 12), fl(12, 15, 'p'), fl(15, 32), hid(6, 1.5, 'a'), D(28)],
      [{ z: Z(25.5), a: [['mv', 'd', -25.8, 0, 16], ['msg', 'Qapı sizdən qorxdu.']] }, { n: 0, z: Z(15.6), a: [drop('p')] }, { n: 0, z: Z(8.5), a: [up('a')] }]),
    L('Tavan möhkəmdir', 'Yuxarı baxmağa ehtiyac yoxdur.',
      [fl(0, 32), B(8, 0, 3, 3, 'a'), B(15, 0, 4, 3, 'b'), B(22, 0, 2, 3, 'c'), hid(26, 1.3, 's'), D(29)],
      [{ z: Z(7.5), a: [['mv', 'a', 0, 10, 14]] }, { n: 0, dl: 45, a: [['mv', 'a', 0, 0, 4]] },
       { z: Z(15.5), a: [['mv', 'b', 0, 10, 14]] }, { n: 2, dl: 45, a: [['mv', 'b', 0, 0, 4]] },
       { z: Z(24.6), a: [['mv', 'c', 0, 10, 16], up('s')] }]),
    // ---- 6-10
    L('Açar', 'Əvvəl açarı götürün.',
      [fl(0, 14), fl(14, 19, 'p'), fl(19, 23), fl(23, 25, 'q'), fl(25, 32), B(10, 10.5, 3, 0.6), B(15, 8.2, 3, 0.6), K(16.2, 7), D(28)],
      [{ k: 1, a: [drop('p')] }, { k: 1, z: Z(21.6), a: [drop('q')] }], { need: 1 }),
    L('Heç nə yoxdur', 'Gördüyünüzə inanın.',
      [fl(0, 8), fl(15, 19), fl(21, 32), B(10.5, 12, 2.5, 0.6, 'a', { inv: true }), B(18.5, 9.6, 2, 1, 'b', { inv: true }), B(25, 10.8, 1, 2.2, 'c', { inv: true }), D(28)]),
    L('Etibarlı daşlar', 'Yarısı həqiqidir.',
      [fl(0, 6), fl(26, 32),
       B(7.5, 12, 2, 0.6), B(11, 12, 2, 0.6, 'x1', { fake: true }), B(14.5, 12, 2, 0.6), B(18, 12, 2, 0.6, 'x2', { fake: true }), B(21.5, 12, 2, 0.6, 'e'),
       B(7.5, 9.5, 2, 0.6, 'x3', { fake: true }), B(11, 9.5, 2, 0.6), B(14.5, 9.5, 2, 0.6, 'x4', { fake: true }), B(18, 9.5, 2, 0.6), B(21.5, 9.5, 2, 0.6, 'x5', { fake: true }), D(29)],
      [{ z: [21.5, 11, 2, 1.2], dl: 14, a: [drop('e', 9)] }]),
    L('Sol haradadır?', 'Barmaqlarınıza güvənməyin.',
      [fl(0, 12), fl(15, 24.5), fl(24.5, 26.5, 'p'), fl(26.5, 32), S(19, 1.3), D(29)],
      [{ z: Z(8), a: [['rev', true], ['msg', 'Sol sağdır. Sağ soldur.']] }, { z: Z(22), a: [['rev', false], ['msg', 'Yaxşı, qaytardım.']] }, { z: Z(23.3), a: [drop('p')] }]),
    L('Batut', 'Batutlar əyləncəlidir!',
      [fl(0, 20), B(20, 8, 12, 10), { k: 't', x: 8, y: 12.5, w: 1.5, h: 0.5, id: 't1' }, { k: 't', x: 17, y: 12.5, w: 1.5, h: 0.5, id: 't2' },
       CS(6, 6), S(24, 1.3, 'a', 8.1), D(28.5, 8)],
      [{ z: [22.4, 3, 1, 5], a: [up('a')] }]),
    // ---- 11-15
    L('Yuxarı düşmək', 'Nyuton burada işləmir.',
      [fl(0, 18), fl(21, 32), CS(13, 2), S(22.5, 1.7), CS(25.5, 2.5), D(29.4, 4.8)],
      [{ z: Z(8), a: [['g', -1]] }, { z: Z(18), a: [['g', 1]] }, { z: Z(25.4), a: [['g', -1]] }]),
    L('İki qapı', 'Birini seçin.',
      [fl(0, 18), fl(18, 21, 'p'), fl(21, 32), { k: 'f', x: 14, y: 11.2, w: 1.3, h: 1.8, id: 'f' }, D(28)],
      [{ z: Z(24.6), a: [['off', 'f'], ['mv', 'd', -14, 0, 24], ['msg', 'İndi o birisi düzdür.']] }, { n: 0, z: Z(21.8), a: [drop('p')] }]),
    L('Qaçın', 'Arxaya baxmayın.',
      [fl(0, 9), fl(11, 15), fl(18, 32), hid(21, 1.2, 'a'), B(24.5, 11.2, 1, 1.8), { k: 'w', x: -4, y: 10.8, w: 2.4, h: 2.4, id: 'w' }, D(29)],
      [{ t: 30, a: [['ch', 'w', 3.5]] }, { z: Z(19.4), a: [up('a')] }], { s: [4, 12] }),
    L('Tələsməyin', 'Vaxtınız çoxdur.',
      [...Array.from({ length: 9 }, (_, i) => fl(i * 3, i * 3 + 3, 'f' + i)), fl(27, 32), D(29)],
      [...Array.from({ length: 9 }, (_, i) => ({ t: 50 + i * 24, a: [drop('f' + i, 10)] })), { z: Z(17.4), a: [drop('f6', 16)] }]),
    L('Buz', 'Əyləc yoxdur.',
      [fl(0, 8.5), fl(10.5, 32), S(15, 1), B(19, 11.6, 1, 1.4), hid(24, 1.5, 'a'), D(29)],
      [{ z: Z(20.8), a: [up('a')] }], { m: { ice: true } }),
    // ---- 16-20
    L('İşıq pulu ödənməyib', 'Yaxşı baxın, yadda saxlayın.',
      [fl(0, 8), fl(10, 14), fl(17, 23.5), fl(23.5, 25.5, 'p'), fl(25.5, 32), S(20, 1.3), D(28.5)],
      [{ t: 70, a: [['dark', true]] }, { z: Z(22.3), a: [drop('p')] }]),
    L('Lift', 'Rahat dayanın, aparıram.',
      [fl(0, 8), fl(24, 32), B(9, 12.6, 3, 0.6, 'l'), B(18, 11.2, 2, 0.6, 'e'), CS(8, 16), D(28.5)],
      [{ z: [9, 11, 3, 1.5], a: [['mv', 'l', 11, 0, 2.4]] }, { n: 0, z: Z(15), a: [['mv', 'l', 6, -10, 3.6], ['msg', 'Son dayanacaq: tikanlar.']] }, { z: [18, 10, 2, 1.4], dl: 22, a: [drop('e', 9)] }]),
    L('Otaq kiçilir', 'Klaustrofobiyanız var?',
      [fl(0, 8), fl(11, 32), B(1, -9, 30, 12, 'c'), B(15, 11, 2, 2), S(20.5, 1.3), hid(24.5, 1.2, 'a'), D(29)],
      [{ t: 25, a: [['mv', 'c', 0, 9.8, 1]] }, { z: Z(22.8), a: [up('a')] }]),
    L('Poçt', 'Sizə göndərişlər var.',
      [fl(0, 14), fl(17, 32), { k: 'u', x: 31, y: 12.2, w: 1, h: 0.6, osc: [-31, 0, 150, 0.3, 1] }, { k: 'u', x: 31, y: 10.3, w: 1, h: 0.6, osc: [-31, 0, 120, 0.7, 1] },
       { k: 'u', x: -1, y: 12.2, w: 1, h: 0.6, id: 'r' }, D(29)],
      [{ z: Z(19), a: [['mv', 'r', 34, 0, 9]] }]),
    L('Tavandakı açar', 'Yenə yuxarı düşürük.',
      [fl(0, 12), fl(19, 32), CS(13, 1.7), K(17, 3.3), CS(18.8, 1.2, 'a', 2.3), S(23.5, 1.2), D(28.5)],
      [{ z: Z(10), rep: 1, a: [['g', -1]] }, { z: Z(20.2), rep: 1, a: [['g', 1]] }, { k: 1, a: [['mv', 'a', 0, 0.7, 5]] }], { need: 1 }),
    // ---- 21-25
    L('Qapı idman edir', 'Bu dəfə tutacaqsınız.',
      [fl(0, 12), fl(12, 15, 'p'), fl(15, 32), B(20.5, 10.6, 2.2, 0.6, 'a', { on: false }), B(16, 8.4, 3, 0.6, 'b', { on: false }), hid(8.5, 1.2, 's'), D(28)],
      [{ z: Z(25.2), a: [['mv', 'd', -25, 0, 18]] }, { n: 0, z: Z(5.6), a: [['mv', 'd', 0, 0, 18], drop('p'), up('s'), ['msg', 'Az qaldı!']] },
       { n: 1, z: Z(25.2), a: [['mv', 'd', -11.1, -4.6, 18], ['on', 'a'], ['on', 'b'], ['msg', 'İndi yuxarıdayam.']] }]),
    L('Arxanızdakı qapı', 'Qapı lap yanınızdadır.',
      [fl(0, 10), fl(10, 13, 'p'), fl(13, 16), fl(18, 32), B(3.4, 3, 0.6, 10, 'w'), hid(20.5, 1.2, 'a'), K(28, 11.8), { k: 'w', x: 35, y: 11, w: 2, h: 2, id: 'z' }, D(1.6)],
      [{ k: 1, a: [['off', 'w'], drop('p'), up('a'), ['ch', 'z', 3.4], ['msg', 'İndi geri. Tez.']] }], { need: 1, s: [5, 12] }),
    L('Ay', 'Yüngül tullanın.',
      [fl(0, 8), fl(12.5, 18), fl(21.5, 32), CS(1, 30), hid(25.5, 1.5, 'a'), D(29)],
      [{ z: Z(16), a: [['gm', 1], ['msg', 'Yerə xoş gəldiniz.']] }, { z: Z(24), a: [up('a')] }], { m: { gm: 0.35 } }),
    L('Tullanmaq xarabdır', 'Düymə başqa iş görür.',
      [fl(0, 7), fl(10, 32), CS(15, 2), S(23.5, 2.5), S(18.5, 1.2), CS(27.5, 1.2, 'a', 2.3), D(29.5)],
      [{ z: Z(24.5), a: [['mv', 'a', 0, 0.7, 5]] }], { m: { flip: true } }),
    L('Qəhvə', 'Beş fincan içmisiniz.',
      [fl(0, 10), fl(14, 24.5), fl(24.5, 26.5, 'p'), fl(26.5, 32), S(18.5, 1.8), D(29)],
      [{ z: Z(21.5), a: [['spd', 0.65], ['msg', 'Qəhvə bitdi.']] }, { z: Z(23.4), a: [drop('p')] }], { m: { spd: 1.8 } }),
    // ---- 26-30
    L('Asan level (yenə)', 'Sağa gedin. Vəssalam.',
      [fl(0, 4.2), fl(4.2, 6.5, 'z'), fl(6.5, 17), fl(17, 20, 'p'), fl(20, 25), fl(25, 27.4, 'q'), fl(27.4, 32), D(28)],
      [{ z: Z(3.5), a: [drop('z')] }, { z: [13, 3, 4, 8.7], a: [drop('p')] }, { z: Z(24), a: [drop('q')] }]),
    L('Təbriklər!', 'Oyunu bitirdiniz! Kuboku götürün.',
      [fl(0, 18), fl(18, 21, 'p'), fl(21, 32), { k: 'c', x: 14, y: 11.5, w: 1.5, h: 1.5, id: 'c' }, D(2, F, { on: false })],
      [{ z: Z(28), a: [['on', 'd'], ['ch', 'c', 2], drop('p'), ['msg', 'Kubok sizi bəyəndi.']] }]),
    L('Dayanmayın', 'Dayansanız, ölərsiniz.',
      [fl(0, 8), fl(10.5, 19), fl(22, 24.2), fl(24.2, 26.2, 'p'), fl(26.2, 32), S(14.5, 1.2), { k: 'w', x: 16.7, y: 5, w: 1.6, h: 1.6, osc: [0, 6.5, 100, 0] }, D(29)],
      [{ z: Z(22.8), a: [drop('p')] }], { m: { nostop: true } }),
    L('Hamısı birdən', 'Buna layiqsiniz.',
      [fl(0, 9), fl(11, 16), fl(21, 32), CS(18.5, 1.3), S(25.3, 1.3), D(29)],
      [{ z: Z(6), a: [['rev', true]] }, { z: Z(13.5), a: [['g', -1]] }, { z: Z(22), a: [['g', 1], ['rev', false], ['dark', true], ['msg', 'Gecəniz xeyrə.']] }]),
    L('Son level', 'Lap az qaldı. Doğrudan.',
      [fl(0, 8), fl(8, 11, 'p'), fl(11, 15), fl(15, 18, 'q'), fl(18, 32), hid(21.5, 1.2, 'a'), B(5, 0, 2.5, 3, 'c'), D(28.5)],
      [{ z: Z(6.6), a: [drop('p')] }, { z: Z(26.6), a: [['tp', 2, 12], drop('q'), up('a'), ['rev', true], ['msg', 'Zarafat edirdim :)']] },
       { n: 1, z: Z(25.8), a: [['mv', 'd', -26.8, 0, 18], ['rev', false], ['msg', 'Son dəfə, söz.']] },
       { n: 2, z: Z(7), a: [['mv', 'c', 0, 10, 14]] }, { n: 3, dl: 50, a: [['mv', 'c', 0, 0, 4]] }])
  ];
})();
