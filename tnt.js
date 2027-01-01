/* TNT Games — oyunlarla platforma arasında körpü.
   Həm platforma (index.html), həm də hər oyun bu faylı yükləyir.
   Oyunlar yalnız platformanın içində (qeydiyyatdan keçmiş oyunçu üçün) açılır;
   oyun bitəndə TNT.report(...), otaq yarananda TNT.room(...) platformaya xəbər verir. */
(function () {
  'use strict';
  var GAMES = {
    sahmat:  { id: 'sahmat',  name: 'Şahmat',            cx: 4, min: 20, pl: '2',     desc: 'Klassik qaydalar, hər gedişə 1 dəqiqə. Dostunuzu dəvət edin və ya 3 səviyyəli bota qarşı oynayın.', added: 3 },
    sashki:  { id: 'sashki',  name: 'Şaşki',             cx: 2, min: 15, pl: '2',     desc: 'Rus şaşkisi: damalar uzağa gedir, vurmamağın cəzası var, hər gedişə 20 saniyə verilir.', added: 2 },
    domino:  { id: 'domino',  name: 'Domino Telefon 3D', cx: 2, min: 25, pl: '2 - 4', desc: 'Beşlərlə hesab, 365 xala qədər. 2×2 komanda ilə və ya hər kəs özü üçün.', added: 1 },
    bilyard: { id: 'bilyard', name: '8 Ball Bilyard',    cx: 3, min: 10, pl: '2',     desc: 'Real fizika və fırlanma. Nişan alın, kiyi arxaya çəkib buraxın.', added: 4 },
    nerd:    { id: 'nerd',    name: 'Nərd',              cx: 3, min: 15, pl: '2',     desc: 'Uzun nərd: 15 daş başdan başlayır, vurmaq yoxdur. Dostunuzu dəvət edin və ya kompüterə qarşı oynayın.', added: 5 },
    kart:    { id: 'kart',    name: 'Son Kart',          cx: 1, min: 10, pl: '2 - 4', desc: 'Rəngə və ya rəqəmə uyğun kart qoyun, Joker və +4 ilə rəqibləri ləngidin. Dostlarla onlayn və ya 1–3 kompüterə qarşı.', added: 6 },
    okey:    { id: 'okey',    name: 'Okey',              cx: 3, min: 20, pl: '2 - 4', desc: 'Klassik türk okeyi: göstərgə, okey və saxta okey. Seriya və qruplar düzün, 15-ci daşı ataraq əli bitirin. Dostlarla onlayn və ya 3 kompüterə qarşı.', added: 7 },
    rus:     { id: 'rus',     name: 'Rus Bilyardı',      cx: 4, min: 20, pl: '2',     desc: 'Piramida: 15 ağ top, sarı top və dar ciblər. Salınan hər top 1 xaldır, 8 xala ilk çatan qalib gəlir.', added: 8 },
    snuker:  { id: 'snuker',  name: 'Snuker',            cx: 4, min: 25, pl: '2',     desc: 'Əvvəl qırmızı, sonra rəngli toplar: sarıdan qaraya qədər. Böyük masa, real fizika və fırlanma. Ən çox xal toplayan qalib gəlir.', added: 9 },
    solitaire: { id: 'solitaire', name: 'Solitaire Classic', cx: 2, min: 10, pl: '1', solo: true, desc: 'Klassik Klondayk: 52 kartı növlərə görə tuzdan krala qədər yığın. 1 və ya 3 kart açma, geri alma, ipucu və avtomatik bitirmə.', added: 10 },
    poker:   { id: 'poker',   name: 'Poker',             cx: 3, min: 30, pl: '2 - 6', desc: 'Texas Hold\'em sakit templə: düşünməyə vaxt var. Dostlarla onlayn, 1–5 bota qarşı və ya qarışıq masada. Fişlər virtualdır.', added: 11 },
    xo:      { id: 'xo',      name: 'X/0',               cx: 1, min: 5,  pl: '2',     desc: 'Klassik 3×3 lövhədə və ya 10×10 lövhədə ardıcıl beş işarə. Dostunuzu onlayn dəvət edin və ya 3 səviyyəli bota qarşı oynayın.', added: 12 },
    loto:    { id: 'loto',    name: 'Loto',              cx: 1, min: 8,  pl: '2 - 6', desc: '90 daşlıq klassik loto: baraban fırlanır, daşlar bir-bir çıxır. Kartınızı hamıdan əvvəl doldurun. Dostlarla onlayn və ya 1–5 bota qarşı.', added: 13 },
    ludo:    { id: 'ludo',    name: 'Ludo',              cx: 1, min: 15, pl: '2 - 4', desc: '6 atın, fişkanı çıxarın, rəqibləri həyətə qaytarın və evə hamıdan əvvəl çatın. Dostlarla onlayn və ya 1–3 bota qarşı, klassik və sürətli növ.', added: 14 },
    qutu:    { id: 'qutu',    name: 'Qutunu Bağla',      cx: 1, min: 8,  pl: '2',     desc: 'Zər atın, düşən xalların cəminə bərabər daşları bağlayın. Az xalla qalan qazanır, qutunu bağlayan ikiqat udur. Dostla onlayn və ya 3 səviyyəli bota qarşı.', added: 15 },
    dord:    { id: 'dord',    name: 'Dördlük',           cx: 2, min: 5,  pl: '2',     desc: 'Şaquli lövhəyə növbə ilə fişka atın. Dördünü yan-yana, üst-üstə və ya çəpinə düzən qazanır. Dostla onlayn, bir ekranda və ya 3 səviyyəli bota qarşı.', added: 16 },
    ucbucaq: { id: 'ucbucaq', name: 'Üçbucaq Zənciri',   cx: 2, min: 8,  pl: '2 - 4', desc: 'Rezinləri dirəklərə çəkin, üçbucaqları bağlayın və içinə öz fişkanızı qoyun. Ən çox üçbucaq tutan qazanır. Dostlarla onlayn və ya 1–3 bota qarşı.', added: 17 },
    reqem:   { id: 'reqem',   name: 'Rəqəm Yolu',        cx: 2, min: 5,  pl: '1 - 2', desc: 'Rəqəmli daşları boş xanaya sürüşdürün, 1-dən başlayaraq sıraya düzün. 3×3, 4×4 və 5×5 lövhə. Tək oynayın və ya dostunuzla eyni düzülüşdə onlayn yarışın.', added: 18 },
    sudoku:  { id: 'sudoku',  name: 'Sudoku',            cx: 3, min: 15, pl: '1 - 2', desc: 'Hər sətirdə, sütunda və 3×3 blokda 1-dən 9-a qədər hər rəqəm bir dəfə yazılır. 4 çətinlik, qeydlər və izahlı ipucu. Tək oynayın və ya dostunuzla eyni tapmacada onlayn yarışın.', added: 19 },
    zer:     { id: 'zer',     name: 'Zər',               cx: 1, min: 3,  pl: '2',     desc: '1, 2 və ya 4 zər atın: hər atışda cəmi çox olan qazanır, 5 xala ilk çatan oyunu udur. 3D zərlər, dostla onlayn və ya bota qarşı.', added: 20 },
    eseb:    { id: 'eseb',    name: 'Əsəb',              cx: 5, min: 60, pl: '1', solo: true, desc: '2 sezon, 60 hiyləgər level: döşəmə yox olur, qapı qaçır, öz kölgəniz sizi qovur, ekran çevrilir. Əsəbləşməyin. Hər levelin ilk keçilişi reytinqə yazılır.', added: 21 },
    futbol:  { id: 'futbol',  name: 'Mini Futbol',       cx: 3, min: 8,  pl: '2 - 4', desc: 'Yuxarıdan görünən sürətli futbol: topu itələyin, zərbə vurun, qol atın. 3, 5 və ya 10 dəqiqəlik oyun 2 tayma bölünür, qaydaları oyunu quran seçir. 1 × 1 və 2 × 2, dostlarla onlayn və ya botlara qarşı.', added: 22 },
    durna:   { id: 'durna',   name: 'Durna Yuvası',      cx: 4, min: 45, pl: '1', solo: true, desc: 'Dedektiv hekayə: qarla kəsilmiş dağ evi, səkkiz qonaq və ölümləri əvvəlcədən deyən bir nəğmə. Dəlil toplayın, qonaqları sorğulayın, qatilin adını deyin. İlk həll reytinqə yazılır.', added: 23 },
    koz:     { id: 'koz',     name: 'Köz Karvanı',       cx: 3, min: 25, pl: '1 - 4', desc: 'Gecə səhrasında canlı çıraqlar: heç kim öz işığı ilə keçə bilmir. Bir-birinizə işıq tutun, yağışdan keçin, mayakı birlikdə yandırın. 10 səviyyə: dostlarla onlayn, bir ekranda və ya tək. Hər səviyyənin ilk keçilişi reytinqə yazılır.', added: 24 },
    toplan:  { id: 'toplan',  name: 'Toplan və Məstan',  cx: 3, min: 15, pl: '1 - 2', desc: 'Fizikalı macəra: it Toplan və pişik Məstan fırlanır, tullanır, bir-birindən yapışır və kolbasa axtarır. 12 səviyyə, basketbol, ada davası və kolbasa yarışı. Tək, bir ekranda iki nəfər və ya dostla onlayn.', added: 25 },
    xaker:   { id: 'xaker',   name: 'Xaker',             cx: 3, min: 30, pl: '1', solo: true, desc: '3D xaker macərası: robotlardan və kameralardan gizlənin, terminalları sındırın, Qara Buludun oğurladığı məlumatı geri alın. Asandan çətinə 8 missiya, 6 cür tapşırıq. Hər missiyanın ilk keçilişi reytinqə yazılır.', added: 26 },
    guve:    { id: 'guve',    name: 'Gizlən qaç',        cx: 2, min: 10, pl: '1 - 8', desc: 'Toxunmuş dünyada 3D gizlənpaç: kuklanızı ilmə-ilmə boyayıb fona qarışın və ya güvə olub gizlənənləri tapın. Tapılan da güvəyə çevrilir. 5 məkan, 8 nəfərədək onlayn və ya botlara qarşı.', added: 27 },
    qacis:   { id: 'qacis',   name: 'Türmədən Qaçış',    cx: 4, min: 45, pl: '1', solo: true, desc: '3D qaçış simulyasiyası: kameranızdan ana qapıya qədər 30-dan çox maneə. Bir yerdə tapdığınız əşya və ya kod başqa qapını açır. Nəzarətçidən gizlənin, şifrələri çözün. Kodlar hər oyunda dəyişir. İlk qaçış reytinqə yazılır.', added: 28 },
    himalay: { id: 'himalay', name: 'Himalaya dırmanış',  cx: 5, min: 60, pl: '1 - 4', desc: 'Only Up tərzində 3D dırmanış: 8848 metrlik dağ, uçan körpülər, yaklar, buzlaqlar və fırtına. Ölmək yoxdur, amma yıxılanda yolu yenidən qalxırsınız. Dağda cəmi 3 gizli düşərgə var. 4 nəfərədək onlayn: dostunuza ip atın və ya onu qayadan itələyin.', added: 29 },
    krab:    { id: 'krab',    name: 'Krab Koloniyası',   cx: 3, min: 40, pl: '1 - 4', desc: 'Okeanın dibində 3D həyatda qalma: krabınızla ehtiyat yığın, yuva və qüllələr tikin, koloniyanı böyüdün, gecə hücumlarını və nəhəngləri dəf edin. 6 dərinlik zonası, yoldaşlar, karakollar və sonu olmayan inkişaf. 4 nəfərədək onlayn, bir koloniyada.', added: 30 },
    butulka: { id: 'butulka', name: 'Butulka',           cx: 1, min: 20, pl: '2 - 12', desc: 'Doğruluq, yoxsa cəsarət? Butulkanı masada fırladın: ağzı kimə baxırsa, o cavab verir, dibi kimə baxırsa, o soruşur. Sualı özünüz yazın və ya 110 hazır kartdan seçin. Yalnız onlayn, bir masada 12 nəfərədək.', added: 31 },
    mafia:   { id: 'mafia',   name: 'Mafiya',            cx: 3, min: 30, pl: '4 - 12', desc: 'Şəhər yatır, mafiya oyaqdır. Gizli kartınızı alın, sərbəst dəqiqədə danışın, 30 saniyəlik sözünüzü deyin və 15 saniyəyə səs verin. Komissar, həkim və Don ilə səsli dedektiv oyunu. Yalnız onlayn, mikrofon məcburidir, 12 nəfərədək.', added: 32 },
    tennis:  { id: 'tennis',  name: 'Stolüstü tennis',   cx: 3, min: 10, pl: '2',     desc: 'Birinci şəxsin gözü ilə 3D stolüstü tennis: raket sizin əlinizdədir. Real top fizikası, topspin, kəsmə və smeş, rəsmi 11 xallıq qaydalar. Dostunuzla onlayn və ya 3 səviyyəli bota qarşı.', added: 33 },
    dino:    { id: 'dino',    name: 'Dino Laboratoriyası', cx: 3, min: 45, pl: '1 - 8', desc: 'Realistik 3D laboratoriya: nəhəng yumurtanı açın, çıxan dinozavrı yemləyin, müalicə edin və böyüdün. DNT-ni oxuyub klonlayın, cütləşdirib yeni nəsillər yetişdirin. Alim və ya laborant olun, tək və ya 8 nəfərədək onlayn, səsli söhbətlə.', added: 35 },
    patrul:  { id: 'patrul',  name: 'Yol Patrulu', cx: 3, min: 30, pl: '1 - 4', desc: '3D polis postu: maşınları saxlayın, sənədləri tutuşdurun, gizlədilmiş yükü tapın, qaçanı təqib edib tutun. Hər növbənin norması artır, qazancla itinizi, radarı və patrul maşınını gücləndirirsiniz. Tək və ya 4 nəfərədək birlikdə, səsli söhbətlə.', added: 36 },
    kelle:   { id: 'kelle',   name: 'Kəllə Topu', cx: 2, min: 3, pl: '2', desc: 'Böyük başlı futbolçular, 1 × 1: topa başla və ayaqla vurun, qol atın. 8 oyunçu, 8 supergüc: rəqibi dondurun, divar qaldırın, odlu zərbə vurun. Dostunuzla onlayn, istəsəniz səsli söhbətlə, və ya 3 səviyyəli bota qarşı.', added: 37 },
    adi:     { id: 'adi',     name: 'Adi Adam', cx: 2, min: 6, pl: '1 - 8', desc: 'Metro, küçə və ofisdə izdihama qarışın: NPC kimi davranın, xırda tapşırıqları gizlicə yerinə yetirin və özünü ələ verən oyunçunu boya ilə ifşa edin. Hər dəqiqə ən az xallı çıxır. 2 rejim, 8 nəfərədək onlayn və ya botlara qarşı.', added: 38 },
    gece:    { id: 'gece',    name: 'Muzeydə gecə', cx: 3, min: 15, pl: '1 - 4', desc: '3D qorxu oyunu: sizi gecə muzeydə qıfıllayıblar. İçəridə gözsüz bir varlıq gəzir və eşidir: addımınızı da, mikrofondakı səsinizi də. Elektriki qaytarın, dörd rəqəmli kodu tapın və çıxın. Silah yoxdur, qəfil qorxutma var. Tək və ya 4 nəfərədək birlikdə, səsli söhbətlə.', added: 40 },
    moyka:   { id: 'moyka',   name: 'Moyka Simulyatoru', cx: 3, min: 40, pl: '1 - 4', desc: 'Birinci şəxsdən realistik 3D moyka simulyatoru: maşınları əl ilə yuyun: su ilə palçığı yaxalayın, köpük vurun, süngərlə ovun, qurulayın. Palçıq vurduğunuz yerdən silinir. Qazancla köhnə moykanı təmir edin, Karçer, köpük lansı və fırlanan fırça alın, yeni yuma yerləri və avtomat tunel tikin, şəhərdə şöbələr açın. Tək və ya 4 nəfərədək dostlarla bir moykada.', added: 41 },
    yaris:   { id: 'yaris',   name: 'Bakı Yarışı', cx: 2, min: 10, pl: '1', solo: true, desc: 'Bakının küçələrində 3D avtoyarış: dəniz kənarındakı Bulvar, Qala divarları arasından dar döngələr və Alov qüllələrinin işığında 3 dövrə. 5 rəqibə qarşı yarış və ya vaxta qarşı, driftlə nitro yığın. Telefonda düymələrlə, kompüterdə klaviatura ilə.', added: 42 },
    peyin:   { id: 'peyin',   name: 'Peyin Ferması', cx: 2, min: 30, pl: '1 - 4', desc: 'Birinci şəxsdən 3D kənd ferması: inəklər yem yeyib peyin salır, sən kürəklə yığıb satırsan. Yemi, inəyi, robotları al, konveyer çək, paylayıcı ilə peyini ulduzuna görə kərmə presinə, biogaza və gübrəyə göndər. Tək və ya 4 nəfərədək dostlarla bir fermada, səsli söhbətlə.', added: 43 },
    oilrot:  { id: 'oilrot',  name: 'OILROT: Abşeron', cx: 3, min: 25, pl: '1 - 4', desc: 'Birinci şəxsdən 3D co-op zombi atıcısı: Abşeronun neft mədənlərində dörd nəfər sığınacaqdan çıxır, ordanı darvazada saxlayır və Xəzər sahilində qayığa çatır. 6 silah, xüsusi zombilər, botlar boş yerləri doldurur. Tək və ya 4 nəfərədək onlayn, səsli söhbət, işarə və hazır sözlərlə. Kompüter üçün: klaviatura və siçan.', added: 44 }
  };
  /* Köhnə təsvirlər: admin paneldə dəyişdirilmədən saxlanmış nüsxələr yeni mətni örtməsin */
  var OLD_DESC = [
    'Yuxarıdan görünən sürətli futbol: topu itələyin, zərbə vurun, qol atın. 3, 5 və ya 8 dəqiqəlik 2 taym, qaydaları oyunu quran seçir. 1 × 1 və 2 × 2, dostlarla onlayn və ya botlara qarşı.',
    'Gecə səhrasında canlı çıraqlar: heç kim öz işığı ilə keçə bilmir. Bir-birinizə işıq tutun, yağışdan keçin, mayakı birlikdə yandırın. 10 səviyyə, bir ekranda 1–4 oyunçu. Hər səviyyənin ilk keçilişi reytinqə yazılır.',
    'Klassik qaydalar, gedişə 1 dəqiqə. Dostu dəvət edin və ya 3 səviyyəli bota qarşı oynayın.',
    'Rus şaşkisi, uçan damalarla. Vurmamağın cəzası, gedişə 20 saniyə.',
    'Beşlərlə hesab, 365 xala qədər. 2×2 komanda və ya hər kəs özü üçün.',
    'Real fizika və fırlanma. Siçanla nişan al, kiyi arxaya çəkib burax.',
    'Uzun nərd: 15 daş başdan, vurmaq yoxdur. Dostu dəvət edin və ya kompüterə qarşı oynayın.',
    'Rəngə və ya rəqəmə uyğun kart qoy, Joker və +4 ilə rəqibləri yubat. Dostlarla onlayn və ya 1-3 kompüterə qarşı.',
    'Klassik türk okeyi: göstərgə, okey və sahte okey. Seriya və qrupları düz, 15-ci daşı ataraq bitir. Dostlarla onlayn və ya 3 kompüterə qarşı.',
    'Piramida: 15 ağ top, sarı top və dar ciblər. Hər salınan top 1 xal, 8 xala ilk çatan qalib gəlir.',
    'Qırmızı, sonra rəngli: sarıdan qaraya qədər. Böyük masa, real fizika və fırlanma; ən çox xal toplayan qalib gəlir.',
    'Klassik Klondayk: 52 kartı növlərə görə A-dan K-ya yığ. 1 və ya 3 kart açma, geri al, ipucu və avtomatik bitirmə.',
    'Texas Hold\'em sakit templə: düşünməyə vaxt var. Dostlarla onlayn, 1-5 bota qarşı və ya qarışıq masada. Fişlər virtualdır.',
    'Klassik 3×3 və ya 10×10 lövhədə beş ardıcıl. Dostu onlayn dəvət edin və ya 3 səviyyəli bota qarşı oynayın.',
    'Klassik 90 daşlıq loto: baraban fırlanır, daşlar bir-bir çıxır. Kartını hamıdan əvvəl doldur. Dostlarla onlayn və ya 1-5 bota qarşı.',
    '6 at, fişkanı çıxar, rəqibləri həyətə qaytar və hamıdan əvvəl evə çat. Dostlarla onlayn və ya 1-3 bota qarşı, klassik və sürətli növ.',
    'Shut the Box: zər at, cəmi düşən xala bərabər daşları bağla. Az xalla qalan qazanır, qutunu bağlayan ikiqat udur. Dostla onlayn və ya 3 səviyyəli bota qarşı.',
    'Şaquli lövhəyə növbə ilə fişka at, dördünü yan-yana, üst-üstə və ya çəpinə düzən qazanır. Dostla onlayn, bir ekranda və ya 3 səviyyəli bota qarşı.',
    'Rezinləri dirəklərə çək, üçbucaqları bağla və içinə öz fişkanı qoy. Ən çox üçbucaq tutan qazanır. Dostlarla onlayn və ya 1-3 bota qarşı.',
    'Rəqəmli daşları boş xanaya sürüşdür, 1-dən başlayaraq sıraya düz. 3×3, 4×4 və 5×5 lövhə. Tək oyna, rekordunu yenilə və ya dostunla eyni düzülüşdə onlayn yarış.',
    'Hər sətirdə, sütunda və 3×3 blokda 1-dən 9-a hər rəqəm bir dəfə. 4 çətinlik, qeydlər və izahlı ipucu. Tək oyna və ya dostunla eyni tapmacada onlayn yarış.',
    '1, 2 və ya 4 zər at: hər atışda cəmi çox olan qazanır, 5 xala ilk çatan oyunu udur. 3D zərlər, dostla onlayn və ya bota qarşı.',
    '30 hiyləgər level: döşəmə yox olur, tikanlar tərpənir, qapı sizdən qaçır. Qapıya çatın, əsəbləşməyin. Hər levelin ilk keçilişi reytinqə yazılır.'
  ];
  var RANKS = [[1, 'Yeni başlayan'], [3, 'Həvəskar'], [5, 'Təcrübəli'], [8, 'Usta'], [12, 'Qrossmeyster']];
  /* Rəqəmə düzgün şəkilçi: 3-cü, 6-cı, 10-cu, 20-ci; 20-yə, 40-a, 100-ə */
  function tail(n) { n = Math.abs(Math.round(n)); return n % 10 ? n % 10 : n % 100 ? n % 100 : n % 1000 ? 100 : n ? 1000 : 0; }
  function ord(n) { return n + '-' + ({ 3: 'cü', 4: 'cü', 100: 'cü', 6: 'cı', 40: 'cı', 60: 'cı', 90: 'cı', 9: 'cu', 10: 'cu', 30: 'cu', 0: 'cı' }[tail(n)] || 'ci'); }
  function dat(n, text) { return (text || n) + '-' + ({ 2: 'yə', 7: 'yə', 20: 'yə', 50: 'yə', 6: 'ya', 9: 'a', 10: 'a', 30: 'a', 40: 'a', 60: 'a', 90: 'a', 0: 'a' }[tail(n)] || 'ə'); }
  function levelOf(xp) { return 1 + Math.floor(Math.sqrt((xp || 0) / 40)); }
  function xpFor(lvl) { return 40 * (lvl - 1) * (lvl - 1); }
  function rankOf(lvl) { var r = RANKS[0][1]; RANKS.forEach(function (x) { if (lvl >= x[0]) r = x[1]; }); return r; }

  var m = location.pathname.match(/\/(sahmat|sashki|domino|bilyard|nerd|kart|okey|rus|snuker|solitaire|poker|xo|loto|ludo|qutu|dord|ucbucaq|reqem|sudoku|zer|eseb|futbol|durna|koz|toplan|xaker|guve|qacis|himalay|krab|butulka|mafia|tennis|dino|patrul|kelle|adi|gece|moyka|yaris|peyin|oilrot)\/(index\.html)?$/);
  var gameId = m ? m[1] : null;

  /* Oyun ayrıca açılıbsa (məs. dəvət linki ilə) — platformaya yönləndir: orada giriş yoxlanılır */
  if (gameId && window.parent === window) {
    var suffix = location.search + location.hash;
    location.replace(location.pathname.replace(/[^/]*\/(index\.html)?$/, '') + '#/oyna/' + gameId + (suffix ? '/' + encodeURIComponent(suffix) : ''));
  }

  function post(msg) {
    if (window.parent !== window) { try { window.parent.postMessage(msg, location.origin); } catch (e) {} }
  }

  /* ---------- onlayn əlaqə: oyunçuların bir-birini tapdığı serverlər ----------
     STUN birbaşa yol açır. Fərqli şəbəkələrdə (məs. mobil internet ↔ ev interneti) birbaşa yol çox vaxt olmur,
     onda məlumat ötürücü (TURN) serverdən keçir. TURN admin paneldən yazılır (Firestore config/turn) və
     platforma onu window.TNT_TURN-da saxlayır. PeerJS-in öz TURN ünvanları artıq işləmir. */
  function iceConfig() {
    var t = []; try { t = (window.parent !== window ? window.parent : window).TNT_TURN || []; } catch (e) {}
    return { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }].concat(t), sdpSemantics: 'unified-plan' };
  }

  /* ---------- səsli söhbət: oyunun onlayn otağını tanı ----------
     Bütün oyunlar PeerJS işlədir: otağı yaradan sabit adla Peer açır, qoşulan isə həmin ada connect() edir.
     Həmin ad hər iki tərəfdə eynidir, ona görə səs otağının adı kimi platformaya göndərilir. */
  if (gameId && window.parent !== window) {
    var vRoom = null, vT = 0;
    var enter = function (id) { clearTimeout(vT); if (vRoom !== id) { vRoom = id; post({ type: 'tnt-voice', room: id }); } };
    var bye = function (ms) { clearTimeout(vT); if (vRoom) vT = setTimeout(function () { vRoom = null; post({ type: 'tnt-voice', room: null }); }, ms); };
    /* Ehtiyat yol (relay.js): birbaşa əlaqə alınmayanda mesajlar Firebase üzərindən gedir */
    var relay = function () { try { var R = window.parent.TNTRelay; return R && R.ready() ? R : null; } catch (e) { return null; } };
    /* p kanalını c əlaqəsinin yerinə qoyur: open, send, close, dataChannel.bufferedAmount */
    var adopt = function (c, p) {
      var open = false, def = function (k, g) { Object.defineProperty(c, k, { configurable: true, get: g }); };
      def('open', function () { return open; });
      def('dataChannel', function () { return { get bufferedAmount() { return p.waiting * 10000; }, readyState: open ? 'open' : 'closed' }; });
      c.send = function (m) { if (open) p.send(JSON.stringify(m)); };
      c.close = function () { p.close(); };
      p.onmsg = function (s) { var a; try { a = JSON.parse(s); } catch (e) { return; } a.forEach(function (m) { if (open) c.emit('data', m); }); };
      p.onclose = function () { if (!open) return; open = false; c.emit('close'); };
      return function () { open = true; c.emit('open'); };
    };
    var wrap = function (P) {
      if (!P || P.tntWrapped) return P;
      var EE = P.prototype; while (!Object.prototype.hasOwnProperty.call(EE, 'emit')) EE = Object.getPrototypeOf(EE);
      EE = EE.constructor;
      var W = class extends P {
        constructor(id, o) {
          super(id, Object.assign({}, o, { config: iceConfig() }));
          var self = this, wake = function () { if (!document.hidden && !self.destroyed && self.disconnected) try { self.reconnect(); } catch (e) {} };
          // Oyunçu linki göndərmək üçün başqa tətbiqə keçib qayıdanda otaq dərhal yenidən əlçatan olsun
          document.addEventListener('visibilitychange', wake); window.addEventListener('online', wake);
          if (vRoom) bye(15000);                                   // yenidən qoşulma: otaq dərhal bağlanmasın
          if (typeof id === 'string') this.on('open', function () {
            enter(id); var R = relay(); if (!R || self.tntH || self.destroyed) return;
            self.tntH = R.host(id, function (p, gid) {
              var c = new EE(); c.peer = gid; c.connectionId = 'r' + Math.random().toString(36).slice(2); c.type = 'data'; c.metadata = null; c.provider = self;
              var go = adopt(c, p); self.superEmit('connection', c); go();
            });
          });
          this.tntT = setTimeout(function () { self.solo(); }, 7000);
          this.on('close', function () { bye(2500); });
        }
        connect(id, o) {
          var c = super.connect(id, o), t = 0;
          if (c) {
            (this.tntC = this.tntC || []).push({ c: c, id: id, n: 0 });
            var self = this, turn = false; try { turn = window.parent.TNT_TURN.length > 0; } catch (e) {}
            setTimeout(function () {
              var R = relay(); if (!R || c.open || self.destroyed) return;
              var taken = false, h = R.guest(id, self._id, !(o && o.reliable), function (p) {
                if (c.open || self.destroyed) return false;
                var pc = c.peerConnection, dc = c.dataChannel; if (dc) dc.onopen = dc.onclose = dc.onmessage = dc.onerror = null;
                if (pc) { pc.oniceconnectionstatechange = pc.onicecandidate = pc.ondatachannel = null; try { pc.close(); } catch (e) {} }
                try { self._removeConnection(c); } catch (e) {}
                taken = true; var go = adopt(c, p); setTimeout(go, 0); return true;
              });
              (self.tntR = self.tntR || []).push(h, c); c.on('open', function () { if (!taken) h.close(); });
              c.on('close', function () { if (!taken) h.close(); });
            }, this.tntSolo ? 0 : turn ? 7000 : 3000);
            setTimeout(function () { var pc = c.peerConnection; if (!c.open && pc && pc.remoteDescription && pc.signalingState !== 'closed') post({ type: 'tnt-net' }); }, 11000);
 c.on('open', function () { t = setTimeout(function () { if (c.open) enter(id); }, 800); }); c.on('close', function () { clearTimeout(t); if (vRoom === id) bye(15000); }); }
          return c;
        }
        superEmit() { return super.emit.apply(this, arguments); }
        emit(name, c) {
          if (name === 'open') { clearTimeout(this.tntT); if (this.tntSolo && this.tntOpen) return true; this.tntOpen = true; }
          // Oyuna yalnız həqiqətən açılan əlaqə verilir: yarımçıq qalanlar sonra "bağlandı" deyib oyunu pozmasın
          if (name === 'connection' && c && !c.open) { var self = this; c.once('open', function () { if (self.destroyed) return; self.superEmit('connection', c); c.emit('open'); }); return true; }
          return super.emit.apply(this, arguments);
        }
        /* PeerJS serveri əlçatmazdırsa, oyun yalnız ehtiyat yolla davam edir */
        solo() {
          if (this.tntSolo || this.tntOpen || this.destroyed || !relay()) return false;
          this.tntSolo = true; this._id = this._id || 'r' + Math.random().toString(36).slice(2); this.emit('open', this._id); return true;
        }
        get disconnected() { return this.tntSolo ? false : super.disconnected; }
        /* Otaq sahibi həmin an tapılmayıbsa (telefonu başqa tətbiqdədir), dərhal imtina etmə: təklifi bir neçə dəfə təkrar göndər */
        emitError(type, err) {
          if (type === 'peer-unavailable') {
            var self = this, x = (this.tntC || []).filter(function (y) { return !y.c.open && String(err).slice(-y.id.length) === y.id; }).pop();
            if (x && x.t) return;                                   // artıq təkrar cəhd gedir
            if (x && !x.n && x.c.peerConnection) {
              // Server ikinci dəfə "tapılmadı" cavabı vermir, ona görə cəhdləri vaxtla sayırıq
              x.t = setInterval(function () {
                var pc = x.c.peerConnection, d = pc && pc.localDescription;
                if (self.destroyed || x.c.open || !d || pc.signalingState !== 'have-local-offer') { clearInterval(x.t); x.t = 0; return; }
                if (++x.n > 7) { clearInterval(x.t); x.t = 0; self.emitError(type, err); return; }
                try { self.socket.send({ type: 'OFFER', dst: x.id, payload: { sdp: { type: d.type, sdp: d.sdp }, type: 'data', connectionId: x.c.connectionId, metadata: x.c.metadata, label: x.c.label, reliable: x.c.reliable, serialization: x.c.serialization } }); } catch (e) {}
              }, 2000);
              return;
            }
          }
          if (type === 'peer-unavailable' && (this.tntC || []).some(function (y) { return y.c.open && String(err).slice(-y.id.length) === y.id; })) return;
          if (/^(network|server-error|socket-error|socket-closed)$/.test(type)) {
            var me = this;
            if (this.tntSolo || this.solo()) { this.tntKeep = true; Promise.resolve().then(function () { me.tntKeep = false; }); return; }
          }
          return super.emitError(type, err);
        }
        destroy() {
          if (this.tntKeep) return;                                // PeerJS öz xətasına görə bağlamaq istəyir, ehtiyat yol isə işləyir
          bye(2500); clearTimeout(this.tntT);
          if (this.tntH) this.tntH.close(); (this.tntR || []).forEach(function (x) { try { x.close(); } catch (e) {} });
          return super.destroy();
        }
      };
      W.tntWrapped = true; return W;
    };
    var Cur = wrap(window.Peer);
    try { Object.defineProperty(window, 'Peer', { configurable: true, enumerable: true, get: function () { return Cur; }, set: function (P) { Cur = wrap(P); } }); } catch (e) {}
  }

  window.TNT = {
    GAMES: GAMES, levelOf: levelOf, xpFor: xpFor, rankOf: rankOf, game: gameId, ice: iceConfig, ord: ord, dat: dat, OLD_DESC: OLD_DESC,
    /* r = { result: 'win'|'loss'|'draw', mode: 'bot'|'online', level: 0|1|2 } */
    report: function (game, r) { post({ type: 'tnt-result', game: game, result: r.result, mode: r.mode, level: r.level | 0 }); },
    /* suffix: oyunun öz dəvət hissəsi, məs. '#AB12C' və ya '?otaq=AB12C' */
    room: function (suffix) { if (gameId) post({ type: 'tnt-room', game: gameId, suffix: suffix }); }
  };
})();
