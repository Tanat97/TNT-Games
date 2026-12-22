/* TNT Games — oyunlarla platforma arasında körpü.
   Həm platforma (index.html), həm də hər oyun bu faylı yükləyir.
   Oyunlar yalnız platformanın içində (qeydiyyatdan keçmiş oyunçu üçün) açılır;
   oyun bitəndə TNT.report(...), otaq yarananda TNT.room(...) platformaya xəbər verir. */
(function () {
  'use strict';
  var GAMES = {
    sahmat:  { id: 'sahmat',  name: 'Şahmat',            cx: 4, min: 20, pl: '2',     desc: 'Klassik qaydalar, gedişə 1 dəqiqə. Dostu dəvət edin və ya 3 səviyyəli bota qarşı oynayın.', added: 3 },
    sashki:  { id: 'sashki',  name: 'Şaşki',             cx: 2, min: 15, pl: '2',     desc: 'Rus şaşkisi, uçan damalarla. Vurmamağın cəzası, gedişə 20 saniyə.', added: 2 },
    domino:  { id: 'domino',  name: 'Domino Telefon 3D', cx: 2, min: 25, pl: '2 - 4', desc: 'Beşlərlə hesab, 365 xala qədər. 2×2 komanda və ya hər kəs özü üçün.', added: 1 },
    bilyard: { id: 'bilyard', name: '8 Ball Bilyard',    cx: 3, min: 10, pl: '2',     desc: 'Real fizika və fırlanma. Siçanla nişan al, kiyi arxaya çəkib burax.', added: 4 },
    nerd:    { id: 'nerd',    name: 'Nərd',              cx: 3, min: 15, pl: '2',     desc: 'Uzun nərd: 15 daş başdan, vurmaq yoxdur. Dostu dəvət edin və ya kompüterə qarşı oynayın.', added: 5 },
    kart:    { id: 'kart',    name: 'Son Kart',          cx: 1, min: 10, pl: '2 - 4', desc: 'Rəngə və ya rəqəmə uyğun kart qoy, Joker və +4 ilə rəqibləri yubat. Dostlarla onlayn və ya 1-3 kompüterə qarşı.', added: 6 },
    okey:    { id: 'okey',    name: 'Okey',              cx: 3, min: 20, pl: '2 - 4', desc: 'Klassik türk okeyi: göstərgə, okey və sahte okey. Seriya və qrupları düz, 15-ci daşı ataraq bitir. Dostlarla onlayn və ya 3 kompüterə qarşı.', added: 7 },
    rus:     { id: 'rus',     name: 'Rus Bilyardı',      cx: 4, min: 20, pl: '2',     desc: 'Piramida: 15 ağ top, sarı top və dar ciblər. Hər salınan top 1 xal, 8 xala ilk çatan qalib gəlir.', added: 8 },
    snuker:  { id: 'snuker',  name: 'Snuker',            cx: 4, min: 25, pl: '2',     desc: 'Qırmızı, sonra rəngli: sarıdan qaraya qədər. Böyük masa, real fizika və fırlanma; ən çox xal toplayan qalib gəlir.', added: 9 },
    solitaire: { id: 'solitaire', name: 'Solitaire Classic', cx: 2, min: 10, pl: '1', solo: true, desc: 'Klassik Klondayk: 52 kartı növlərə görə A-dan K-ya yığ. 1 və ya 3 kart açma, geri al, ipucu və avtomatik bitirmə.', added: 10 },
    poker:   { id: 'poker',   name: 'Poker',             cx: 3, min: 30, pl: '2 - 6', desc: 'Texas Hold\'em sakit templə: düşünməyə vaxt var. Dostlarla onlayn, 1-5 bota qarşı və ya qarışıq masada. Fişlər virtualdır.', added: 11 },
    xo:      { id: 'xo',      name: 'X/0',               cx: 1, min: 5,  pl: '2',     desc: 'Klassik 3×3 və ya 10×10 lövhədə beş ardıcıl. Dostu onlayn dəvət edin və ya 3 səviyyəli bota qarşı oynayın.', added: 12 },
    loto:    { id: 'loto',    name: 'Loto',              cx: 1, min: 8,  pl: '2 - 6', desc: 'Klassik 90 daşlıq loto: baraban fırlanır, daşlar bir-bir çıxır. Kartını hamıdan əvvəl doldur. Dostlarla onlayn və ya 1-5 bota qarşı.', added: 13 },
    ludo:    { id: 'ludo',    name: 'Ludo',              cx: 1, min: 15, pl: '2 - 4', desc: '6 at, fişkanı çıxar, rəqibləri həyətə qaytar və hamıdan əvvəl evə çat. Dostlarla onlayn və ya 1-3 bota qarşı, klassik və sürətli növ.', added: 14 },
    qutu:    { id: 'qutu',    name: 'Qutunu Bağla',      cx: 1, min: 8,  pl: '2',     desc: 'Shut the Box: zər at, cəmi düşən xala bərabər daşları bağla. Az xalla qalan qazanır, qutunu bağlayan ikiqat udur. Dostla onlayn və ya 3 səviyyəli bota qarşı.', added: 15 },
    dord:    { id: 'dord',    name: 'Dördlük',           cx: 2, min: 5,  pl: '2',     desc: 'Şaquli lövhəyə növbə ilə fişka at, dördünü yan-yana, üst-üstə və ya çəpinə düzən qazanır. Dostla onlayn, bir ekranda və ya 3 səviyyəli bota qarşı.', added: 16 },
    ucbucaq: { id: 'ucbucaq', name: 'Üçbucaq Zənciri',   cx: 2, min: 8,  pl: '2 - 4', desc: 'Rezinləri dirəklərə çək, üçbucaqları bağla və içinə öz fişkanı qoy. Ən çox üçbucaq tutan qazanır. Dostlarla onlayn və ya 1-3 bota qarşı.', added: 17 },
    reqem:   { id: 'reqem',   name: 'Rəqəm Yolu',        cx: 2, min: 5,  pl: '1 - 2', desc: 'Rəqəmli daşları boş xanaya sürüşdür, 1-dən başlayaraq sıraya düz. 3×3, 4×4 və 5×5 lövhə. Tək oyna, rekordunu yenilə və ya dostunla eyni düzülüşdə onlayn yarış.', added: 18 },
    sudoku:  { id: 'sudoku',  name: 'Sudoku',            cx: 3, min: 15, pl: '1 - 2', desc: 'Hər sətirdə, sütunda və 3×3 blokda 1-dən 9-a hər rəqəm bir dəfə. 4 çətinlik, qeydlər və izahlı ipucu. Tək oyna və ya dostunla eyni tapmacada onlayn yarış.', added: 19 },
    zer:     { id: 'zer',     name: 'Zər',               cx: 1, min: 3,  pl: '2',     desc: '1, 2 və ya 4 zər at: hər atışda cəmi çox olan qazanır, 5 xala ilk çatan oyunu udur. 3D zərlər, dostla onlayn və ya bota qarşı.', added: 20 }
  };
  var RANKS = [[1, 'Yeni başlayan'], [3, 'Həvəskar'], [5, 'Təcrübəli'], [8, 'Usta'], [12, 'Qrossmeyster']];
  function levelOf(xp) { return 1 + Math.floor(Math.sqrt((xp || 0) / 40)); }
  function xpFor(lvl) { return 40 * (lvl - 1) * (lvl - 1); }
  function rankOf(lvl) { var r = RANKS[0][1]; RANKS.forEach(function (x) { if (lvl >= x[0]) r = x[1]; }); return r; }

  var m = location.pathname.match(/\/(sahmat|sashki|domino|bilyard|nerd|kart|okey|rus|snuker|solitaire|poker|xo|loto|ludo|qutu|dord|ucbucaq|reqem|sudoku|zer)\/(index\.html)?$/);
  var gameId = m ? m[1] : null;

  /* Oyun ayrıca açılıbsa (məs. dəvət linki ilə) — platformaya yönləndir: orada giriş yoxlanılır */
  if (gameId && window.parent === window) {
    var suffix = location.search + location.hash;
    location.replace(location.pathname.replace(/[^/]*\/(index\.html)?$/, '') + '#/oyna/' + gameId + (suffix ? '/' + encodeURIComponent(suffix) : ''));
  }

  function post(msg) {
    if (window.parent !== window) { try { window.parent.postMessage(msg, location.origin); } catch (e) {} }
  }

  window.TNT = {
    GAMES: GAMES, levelOf: levelOf, xpFor: xpFor, rankOf: rankOf, game: gameId,
    /* r = { result: 'win'|'loss'|'draw', mode: 'bot'|'online', level: 0|1|2 } */
    report: function (game, r) { post({ type: 'tnt-result', game: game, result: r.result, mode: r.mode, level: r.level | 0 }); },
    /* suffix: oyunun öz dəvət hissəsi, məs. '#AB12C' və ya '?otaq=AB12C' */
    room: function (suffix) { if (gameId) post({ type: 'tnt-room', game: gameId, suffix: suffix }); }
  };
})();
