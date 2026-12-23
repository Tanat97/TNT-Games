// Hekayə məlumatları: personajlar, otaqlar, dəlillər, dialoqlar.
// Mətnləri dəyişmək üçün yalnız bu faylı redaktə etmək kifayətdir.

const PEOPLE = {
  elcin:  { n: 'Elçin Vəzirov', r: 'Neft varisi', bio: 'İyirmi yeddi yaşında, sürətli qayıqları və bahalı konyakı sevir. Sevirdi.',
            look: { skin: '#d9a883', hair: '#2a1a14', style: 'slick', coat: '#2f3f5f', coat2: '#f0e6d6', tie: '#b3354a', age: 0 } },
  seadet: { n: 'Səadət Mehdizadə', r: 'Yetimxana himayədarı', bio: 'Xeyriyyə məclislərinin baş qonağı. Boynundan mirvari heç vaxt düşmür.',
            look: { skin: '#e3bd9f', hair: '#c9c3c0', style: 'bun', coat: '#5b3a63', coat2: '#e9dfe6', pearls: 1, dress: 1, age: 2, lips: '#9c4452' } },
  kerim:  { n: 'Kərim Daşdəmirli', r: 'Mədən sahibi', bio: 'Yoğun səsi, ağır yumruğu var. Hər şeyin qiymətini soruşur.',
            look: { skin: '#c98f6c', hair: '#3a2d28', style: 'bald', coat: '#5a3b28', coat2: '#d8c7a6', beard: 'moustache', tie: '#2d4a3e', wide: 1, age: 1 } },
  mirze:  { n: 'Mirzə Fərrux', r: 'Məhkəmə arxivçisi', bio: 'Otuz iki il qovluqların tozunu alıb. Alçaqdan danışır, hamını dinləyir.',
            look: { skin: '#dcb596', hair: '#d9d5cf', style: 'thin', coat: '#4b5347', coat2: '#e5dcc8', beard: 'goatee', glasses: 1, tie: '#3b3f36', stoop: 1, age: 2 } },
  rauf:   { n: 'Rauf Behbud', r: 'Cərrah', bio: 'Məşhur həkimdir. Əllərini tez-tez ciblərində gizlədir.',
            look: { skin: '#d6a37e', hair: '#5a4a3f', style: 'side', coat: '#7d7364', coat2: '#f3ede0', beard: 'full', tie: '#54303a', age: 1 } },
  nigar:  { n: 'Nigar Sənan', r: 'Pianoçu', bio: 'Konsert zallarını doldurur, amma heç vaxt bis çalmır.',
            look: { skin: '#e2b595', hair: '#1d1216', style: 'long', coat: '#8d1f36', coat2: '#8d1f36', dress: 1, age: 0, lips: '#a92c40' } },
  zaman:  { n: 'Tofiq Zamanlı', r: 'İstefada olan müstəntiq', bio: 'Yüzlərlə etiraf alıb. Necə aldığını danışmağı sevmir.',
            look: { skin: '#c58d68', hair: '#77706a', style: 'crop', coat: '#2f3533', coat2: '#cfc9ba', beard: 'moustache', tie: '#1f2322', scar: 1, age: 1 } },
  qulam:  { n: 'Qulam', r: 'Ev xidmətçisi', bio: 'Cəmi bir həftədir bu evdədir. Addımlarının səsi eşidilmir.',
            look: { skin: '#d2a07b', hair: '#1f1b1a', style: 'side', coat: '#1f1d24', coat2: '#f4efe4', tie: '#f4efe4', slim: 1, age: 1 } },
};
const ME = { skin: '#d8a681', hair: '#33241d', style: 'hat', coat: '#6e4a34', coat2: '#e8dcc3', tie: '#7a2230', scarf: '#8b2c3a', long: 1, age: 1 };

const ROOMS = [
  ['rauf', 'Həkimin otağı'], ['seadet', 'Səadət xanımın otağı'], ['landing', 'Yuxarı dəhliz'], ['mirze', 'Mirzənin otağı'], ['zaman', 'Zamanlının otağı'],
  ['garden', 'Qış bağı'], ['dining', 'Yemək otağı'], ['hall', 'Vestibül'], ['library', 'Kitabxana'], ['salon', 'Musiqi salonu'],
  ['coal', 'Kömür anbarı'], ['cold', 'Soyuq otaq'], ['cellar', 'Zirzəmi'], ['kitchen', 'Mətbəx'], ['servant', 'Qulamın otağı'],
];

const POEM = [
  ['Birinci durna doydu, son qurtumunu içdi,', 'Boğazında ney susdu, qış onu yarı biçdi.'],
  ['İkinci durna yatdı, yuxusu dərin oldu,', 'Səhər açıldı, ancaq yuvası sərin oldu.'],
  ['Üçüncü durna keçdi daş qanadın altından,', 'Daş da uçmaq istədi, qopdu öz budağından.'],
  ['Dördüncü durna taxdı sinəsinə al lələk,', 'Ovçu da inandı ki, onu aparıb fələk.'],
  ['Beşinci durna çıxdı dostunun sorağına,', 'Qar örtdü izlərini, aldı öz qucağına.'],
  ['Altıncı durna susdu, yeddinci baxdı ona,', 'İkisi bir-birini gətirdi qış sonuna.'],
  ['Səkkizinci tək qaldı, düyünlədi ipini,', 'Bağladı öz əliylə nəğmənin son beytini.'],
];

// ch: hansı fəsildə tapılır
const CLUES = {
  poem:   { n: 'Durna nəğməsi', t: 'Yemək otağının divarında çərçivədə asılıb. Səkkiz durna bir-bir gedir. Hər beyt bir ölümü təsvir edir.' },
  cranes: { n: 'Büllur durnalar', t: 'Masanın ortasında səkkiz fiqur vardı. Hər ölümdən sonra biri yoxa çıxır. Kimsə hesab aparır.' },
  glass:  { n: 'Elçinin qədəhi', t: 'Acı badam iyi verir. Şüşədəki konyak təmizdir, deməli zəhər birbaşa qədəhə atılıb. Elçin Nigar ilə Mirzənin arasında oturmuşdu.' },
  envelopes: { n: 'Səkkiz zərf', t: 'Hər boşqabın altında bir ittiham. Altında arxiv iş nömrələri: № 114, 87, 203, 159, 176, 176, 62. Mirzə Fərruxun zərfində isə nömrə yoxdur.' },
  invite: { n: 'Dəvət məktubu', t: 'İmza: «H. Kimsəyev». Makinada yazılıb, «r» hərfi hər yerdə sətirdən bir az yuxarı sıçrayır.' },

  tea:    { n: 'Səadət xanımın fincanı', t: 'Dibində ağ, acı çöküntü var. Yuxu tozunun üç-dörd qat dozası.' },
  powder: { n: 'Həkim çantası', t: 'Yuxu tozunun qabı demək olar boşdur. Çantanın qıfılı yoxdur, qapı da gecə açıq qalıb. Onu hər kəs götürə bilərdi.' },
  hire:   { n: 'Qulamın müqaviləsi', t: 'Qulam poçtla işə götürülüb, maaşı zərfdə gəlib. Ev sahibini heç vaxt görməyib. Eyni sıçrayan «r».' },
  phone:  { n: 'Kəsilmiş telefon xətti', t: 'Naqil evin içindən, qayçı ilə səliqəli kəsilib.' },
  hatch:  { n: 'Kömür lyuku', t: 'Çöldən bir metr qar basıb, pası tərpənməyib. Evə girən yoxdur, çıxan da. Bütün otaqlar yoxlanıb, gizlənən yoxdur.' },
  tray:   { n: 'Nəzarətsiz çay', t: 'Qulamın dediyi: podnos yuxarı dəhlizdə on dəqiqə tək qalıb. Oradan Mirzə, Zamanlı və həkim keçib.' },

  statue: { n: 'Daş durna', t: 'Altmış kiloluq heykəl yuxarı dəhlizdən düz Kərimin üstünə düşüb. Hamı həmin an başqa otaqlarda idi.' },
  rope:   { n: 'Yanmış ip', t: 'Kürsüdə ucu yanmış kəndir və mum gölməçəsi. Şam ipi yavaş-yavaş yandırıb. Bunu quran adam daş düşəndə çoxdan uzaqda idi.' },
  candles:{ n: 'Şam siyahısı', t: 'Qulam hər şeyi yazır: Nigar 1, həkim 1, Zamanlı 1, Kərim 1, Mirzə 2 şam.' },
  photo:  { n: 'Pianodakı şəkil', t: 'Gənc bir kişi, arxasında: «Yusif. İş № 176». Nigar ona qarşı yalan ifadə verib, Zamanlı isə etirafı döyərək alıb. Onu asıblar.' },
  holster:{ n: 'Boş tapança qutusu', t: 'Zamanlının revolveri yoxa çıxıb. Qutunu açıq qoyduğunu özü deyir.' },

  blood:  { n: 'Kreslodakı ləkə', t: 'Bir saat keçib, ləkə hələ də al qırmızıdır. Qan qaralıb quruyardı. Bu isə yapışqandır və şirin qoxuyur.' },
  blank:  { n: 'Zamanlının revolveri', t: 'Qış bağında, dibçəkdə gizlədilib. Bir patron atılıb: ağzına kağız tıxac qoyulub. Boş atəş, gülləsiz.' },
  pills:  { n: 'Mirzənin dərmanları', t: 'Güclü ağrıkəsici və həkim arayışı: «Ən çoxu üç ay». O bunu heç kimə deməyib.' },
  onlydoc:{ n: 'Yalnız həkim toxundu', t: 'Zamanlının dediyi: atəşdən sonra Rauf heç kəsi Mirzəyə yaxın buraxmadı. Nəbzi təkcə o yoxladı.' },
  locked: { n: 'Soyuq otağın açarı', t: 'Həkim Mirzənin cəsədi olan bölməni bağlayıb və açarı özündə saxlayır. Səbəbini demir.' },

  thermos:{ n: 'İki fincanlıq termos', t: 'Rauf gecə şaxtaya iki fincan və isti çayla çıxıb. Zərbə öndən dəyib, müqavimət yoxdur. Gözlədiyi adama etibar edirmiş.' },
  nokey:  { n: 'Yox olan açar', t: 'Soyuq otağın açarı Raufun cibində deyil. Çamadan açarı yerindədir.' },
  diary:  { n: 'Həkimin dəftəri', t: '«Dedi ki, ovçu ölü quşa baxmır. Razılaşdım. Gecə üçdə, qış bağında. İsti çay aparım, orada donub.»' },
  tracks: { n: 'Yaş ayaq izləri', t: 'İzlər soyuq otağın bağlı bölməsindən ÇIXIR və pilləkənə gedir. İçəri gedən iz yoxdur.' },
  cards:  { n: 'Arxiv vərəqələri', t: 'Mirzənin çamadanında yeddi vərəqə: № 114, 87, 203, 159, 176, 176, 62. Hamısında «r» hərfi sətirdən yuxarı sıçrayır.' },
  alibi:  { n: 'Saat üçdə mətbəxdə', t: 'Nigar, Zamanlı və Qulam gecə ikidən dördə qədər bir stolun başında oturublar. Heç biri qalxmayıb.' },
};

// Tapılan əşyalar. x — otaq daxilində yer (0–520). from/to — fəsillər.
const SPOTS = [
  // Fəsil 1
  { id: 'poem', room: 'dining', x: 80, n: 'Çərçivədəki nəğmə', clue: 'poem', from: 1, t: 'Köhnə xətlə yazılmış uşaq nəğməsi. Səkkiz durna qışı keçməyə çalışır. Birinci beyt içkidən danışır… Tər alnımda soyuyur.' },
  { id: 'cranes', room: 'dining', x: 215, n: 'Büllur durnalar', clue: 'cranes', from: 1, to: 1, t: 'Axşam yeməyində bunları saymışdım: səkkiz idi. İndi yeddidir. Tozun üstündə boş bir dairə qalıb.' },
  { id: 'glass', room: 'dining', x: 350, n: 'Elçinin qədəhi', clue: 'glass', from: 1, to: 1, t: 'Acı badam iyi. Şüşədəki konyakı mən də içmişəm, deməli zəhər yalnız bu qədəhdə imiş. Oturuş vərəqəsinə baxıram: solunda Nigar, sağında Mirzə Fərrux.' },
  { id: 'envelopes', room: 'dining', x: 460, n: 'Zərflər', clue: 'envelopes', from: 1, t: 'Səkkiz zərf, səkkiz ittiham. «İki balıqçı. Sükanda siz idiniz. № 114». «On bir uşaq, bir qış. № 87». Hamısının altında iş nömrəsi var. Yox, hamısının deyil: Mirzənin zərfində nömrə yazılmayıb.' },
  { id: 'invite', room: 'hall', x: 45, n: 'Dəvət məktubu', clue: 'invite', from: 1, t: '«Sizi qeyri-adi bir məsələ ilə bağlı evimə dəvət edirəm. H. Kimsəyev». Makina xarabdır: «r» hərfi hər sözdə yuxarı sıçrayır.' },
  // Fəsil 2
  { id: 'tea', room: 'seadet', x: 170, n: 'Çay fincanı', clue: 'tea', from: 2, to: 2, t: 'Fincanın dibində ağ çöküntü. Dilimin ucuna vururam: yuxu tozu. Bir insan üçün həddən çox.' },
  { id: 'powder', room: 'rauf', x: 330, n: 'Həkim çantası', clue: 'powder', from: 2, t: 'Yuxu tozunun qabı demək olar boşdur. Qıfıl yoxdur. Həkim deyir ki, dünən dolu idi.' },
  { id: 'hire', room: 'servant', x: 390, n: 'Qulamın sandığı', clue: 'hire', from: 2, t: 'İş müqaviləsi. «Qonaqlar üçün hər şeyi hazırlayın. Mən gecikəcəyəm. H. Kimsəyev». Zərfdə bir aylıq maaş. Həmin sıçrayan «r».' },
  { id: 'phone', room: 'hall', x: 440, n: 'Telefon', clue: 'phone', from: 2, t: 'Səs yoxdur. Naqili izləyirəm: pərdənin arxasında, qayçı ilə kəsilib. Evin içindən.' },
  { id: 'hatch', room: 'coal', x: 400, n: 'Kömür lyuku', clue: 'hatch', from: 2, t: 'Evin yeganə başqa girişi. Üstündə bir metr toxunulmamış qar. Artıq bütün evi gəzdim: burada bizdən başqa heç kim yoxdur.' },
  // Fəsil 3
  { id: 'statue', room: 'hall', x: 340, n: 'Daş durna', clue: 'statue', from: 3, to: 3, t: 'Kərim Daşdəmirli daş qanadın altındadır. Heykəl yuxarı dəhlizdəki kürsüdən düşüb. Səs gələndə hamı ayrı-ayrı otaqlarda idi, mən özüm gördüm.' },
  { id: 'rope', room: 'landing', x: 400, n: 'Boş kürsü', clue: 'rope', from: 3, t: 'Kürsünün kənarında ucu qaralmış kəndir və soyumuş mum. Şam ipi yandırana qədər ən azı yarım saat keçib. Ağıllı işdir.' },
  { id: 'candles', room: 'kitchen', x: 430, n: 'Şam qutusu', clue: 'candles', from: 3, t: 'Qulam qutunun qapağında siyahı aparır. Kim neçə şam götürüb: Nigar 1, həkim 1, Zamanlı 1, Kərim 1, Mirzə 2.' },
  { id: 'photo', room: 'salon', x: 330, n: 'Pianonun qapağı', clue: 'photo', from: 3, t: 'Simlərin arasında bir şəkil gizlədilib. Gülümsəyən gənc kişi. Arxasında: «Yusif. İş № 176». Bu nömrə iki zərfdə var idi: Nigarın və Zamanlının.' },
  { id: 'holster', room: 'zaman', x: 350, n: 'Tapança qutusu', clue: 'holster', from: 3, t: 'Məxmər yuvada revolverin forması qalıb. Revolverin özü yoxdur.' },
  // Fəsil 4
  { id: 'blood', room: 'library', x: 330, n: 'Qanlı kreslo', clue: 'blood', from: 4, t: 'Barmağımı ləkəyə vururam. Bir saat keçib, amma rəngi hələ al qırmızıdır. Yapışqandır. Qoxusu… şirindir?' },
  { id: 'blank', room: 'garden', x: 420, n: 'Dibçək', clue: 'blank', from: 4, t: 'Torpaq təzə eşilib. Zamanlının revolveri! Bir gilizin ağzında yanmış kağız tıxac qalıb. Bu boş patrondur. Səsi var, gülləsi yox.' },
  { id: 'pills', room: 'mirze', x: 360, n: 'Dərman qutusu', clue: 'pills', from: 4, t: 'Ağır xəstələrə verilən ağrıkəsici. Altında qatlanmış arayış: «Ən çoxu üç ay». Yazıq qoca.' },
  { id: 'locked', room: 'cold', x: 390, n: 'Bağlı bölmə', clue: 'locked', from: 4, to: 4, t: 'Dəmir barmaqlığın arxasında ağ mələfə. Qapı bağlıdır, açar həkimdədir. Əvvəlki üç cəsəd üçün heç kim qapı bağlamamışdı.' },
  // Fəsil 5
  { id: 'thermos', room: 'garden', x: 250, n: 'Həkim Rauf', clue: 'thermos', from: 5, t: 'Qapı açıq, qar dizə qədər. Zərbə alnına dəyib, əlləri aşağıdadır: müdafiə olunmayıb. Yanında termos və iki fincan. Bu soyuqda kimə çay gətirmişdin, həkim?' },
  { id: 'nokey', room: 'garden', x: 160, n: 'Raufun paltosu', clue: 'nokey', from: 5, t: 'Cibində Mirzənin çamadanının açarı var. Dünən hamıya göstərdiyi soyuq otaq açarı isə yoxdur. Kimsə onu götürüb.' },
  { id: 'diary', room: 'rauf', x: 200, n: 'Həkimin dəftəri', clue: 'diary', from: 5, t: 'Son qeyd əsən əllə yazılıb: «Dedi ki, ovçu ölü quşa baxmır. Razılaşdım. Gecə üçdə, qış bağında. İsti çay aparım, orada donub».' },
  { id: 'tracks', room: 'cold', x: 390, n: 'Döşəmədəki izlər', clue: 'tracks', from: 5, t: 'Fənəri döşəməyə tuturam. Yaş ayaq izləri bağlı bölmədən başlayır və pilləkənə gedir. İçəri gedən iz isə yoxdur. Barmaqlığın arxasında mələfə tərpənmir.' },
  { id: 'cards', room: 'mirze', x: 170, n: 'Mirzənin çamadanı', clue: 'cards', from: 5, need: 'nokey', no: 'Çamadan bağlıdır. Açarı cəsədi yoxlayan adamda olmalıdır.', t: 'Yeddi arxiv vərəqəsi. Yeddi iş nömrəsi, hamısı zərflərdəki kimi. Və hər sözdə yuxarı sıçrayan «r».' },
  // Mühit
  { id: 'f1', room: 'hall', x: 190, n: 'Giriş qapısı', from: 1, t: 'Qapının arxasında ağ divar. Uçqun yolu bağlayıb. Kömək ən tezi üç günə gələr.' },
  { id: 'f2', room: 'library', x: 90, n: 'Kitab rəfi', from: 1, t: 'Səliqə ilə düzülmüş hüquq kitabları. Bütün səhifələr açılıb, bütün kənarlarda qeydlər var. Bu kitabxananı sevən biri qurub.' },
  { id: 'f3', room: 'salon', x: 110, n: 'Portret', from: 1, t: 'Boş çərçivə. Altındakı lövhədə: «Ev sahibi». Çərçivəyə heç vaxt şəkil qoyulmayıb.' },
  { id: 'f4', room: 'cold', x: 130, n: 'Daş masa', from: 2, t: 'Ölənləri buraya gətiririk. Nəfəsim havada donur.' },
  { id: 'f5', room: 'kitchen', x: 150, n: 'Soba', from: 1, t: 'Köz hələ istidir. Evin yeganə rahat yeri buradır.' },
  { id: 'f6', room: 'landing', x: 110, n: 'Pəncərə', from: 1, t: 'Aşağıda heç bir işıq yoxdur. Yalnız qar və öz əksim.' },
];


// at: [otaq, x]. topics: [sual, cavab, dəlil?]
const TALK = {
  1: {
    seadet: { at: ['salon', 200], hi: 'Ah, müfəttiş… Bu dəhşətdir. O uşaq gözümün qabağında boğuldu.', topics: [
      ['Zərfinizdə nə yazılmışdı?', 'Böhtan! On bir uşaq… O qış çox sərt idi. Kömür pulu gecikdi. Mən nə edə bilərdim? Mirvarinin bura nə dəxli var?'],
      ['Ev sahibini tanıyırsınız?', 'Kimsəyev? Xeyr. Məktubda yazmışdı ki, yetimxanaya böyük ianə vermək istəyir.'],
      ['Yeməkdə nə gördünüz?', 'Elçin tost dedi, hamı ayağa qalxdı. Bir anlıq işıq titrədi. Sonra o, qədəhi bir nəfəsə içdi.'] ] },
    kerim: { at: ['library', 230], hi: 'Nə var? Mən adam öldürəndə zəhər işlətmərəm, bunu yazın dəftərinizə.', topics: [
      ['Üçüncü şaxtada nə olub?', 'Uçqun olub. Qapını bağlamasaydım, bütün mədən gedərdi. İçəridə səs… Külək idi. Külək!'],
      ['Elçini tanıyırdınız?', 'Mənə qırx min borcu vardı. Ölü adam borc qaytarmır, müfəttiş. Onun sağ qalması mənə lazım idi.'],
      ['Kimdən şübhələnirsiniz?', 'Xidmətçidən. İçkini o süzüb. Bir də həkimdən, əlləri yarpaq kimi əsir.'] ] },
    mirze: { at: ['library', 420], hi: 'Buyurun, müfəttiş. Bağışlayın, ayağa qalxa bilmirəm. Bu yaşda qış insanı tez yorur.', topics: [
      ['Zərfinizdə nə yazılmışdı?', 'Gənclikdə bir qovluğu itirmişəm. Ona görə bir günahsız illərlə yatıb. Düzdür, müfəttiş. Mən inkar etmirəm.'],
      ['Elçinin yanında oturmuşdunuz.', 'Bəli. Mənə qayığından danışırdı. Bilirsiniz, o iki balıqçının adını xatırlamırdı. Soruşdum, güldü.'],
      ['Bu ev haqqında nə düşünürsünüz?', 'Məhkəmə zalına oxşayır. Yalnız hakim kürsüsü boşdur.'] ] },
    rauf: { at: ['dining', 150], hi: 'Sianid. Saniyələr çəkib. Köməklik göstərməyə imkanım olmadı.', topics: [
      ['Zəhəri haradan tapmaq olar?', 'Fotoqrafların, zərgərlərin, bağbanların dolabından. Mənim çantamda yoxdur, yoxlaya bilərsiniz.'],
      ['Zərfinizdəki xəstə kim idi?', 'Bir ana. Sadə əməliyyat idi. Mən… həmin gün yorğun idim. Bəli, yazın: yorğun.'],
      ['Əlləriniz niyə əsir?', 'Soyuqdandır. İyirmi ildir soyuqdandır.'] ] },
    nigar: { at: ['salon', 400], hi: 'Çalmasam, qışqıracağam. Siz soruşun, mən çalım.', topics: [
      ['Elçinin o biri yanında siz idiniz.', 'Bilirəm nə düşünürsünüz. Mən qədəhinə baxmırdım, onun danışığından qaçmağa çalışırdım.'],
      ['Zərfinizdə nə yazılmışdı?', '«Yalan şahidlik. Bir ilgək.» Daha heç nə soruşmayın. Xahiş edirəm.'],
      ['Buranı kim seçib?', 'Məni konsert üçün çağırıblar. Yaxşı pul təklif etmişdilər. Piano köklənmişdi, bilirsiniz? Kimsə mənim gəlişimi diqqətlə hazırlayıb.'] ] },
    zaman: { at: ['hall', 390], hi: 'Həmkar. Qapını yoxladım, bayıra yol yoxdur. İçimizdən biridir.', topics: [
      ['Zərfinizdə nə var idi?', 'Köhnə bir iş. Adam etiraf etmişdi. Necə etiraf etməsi məhkəmənin işidir, mənim yox.'],
      ['Silahınız var?', 'Otağımda, qutuda. Vərdişdir. Narahat olmayın, kilidləyərəm.'],
      ['Məsləhətiniz nədir?', 'Kimin danışdığına yox, kimin dinlədiyinə baxın. Mən otuz il danışanlara baxdım və səhv etdim.'] ] },
    qulam: { at: ['kitchen', 280], hi: 'Müfəttiş. Sizə çay süzüm? Bu dəfə qarşınızda süzərəm.', topics: [
      ['Konyakı kim süzdü?', 'Mən. Hamıya eyni şüşədən. Sonra tost üçün hamı qalxdı, qədəhlər masada qaldı.'],
      ['Zərfləri kim qoyub?', 'Hazır qutuda gəlmişdi. Yazılmışdı ki, boşqabların altına qoyum. Mən açmadım. Öz adımı da orada gördüm.'],
      ['Öz zərfiniz nə barədədir?', 'Köhnə ağamın evi yandı. Açar cibimdə idi. Mən… onu tapmadığımı dedim.'] ] },
  },
  2: {
    kerim: { at: ['library', 230], hi: 'Yuxuda öldürdülər arvadı! Mən bu gecə yatmayacağam.', topics: [
      ['Gecə nə eşitdiniz?', 'Dəhlizdə addım səsi. Yavaş, sürünən. Qapını açmadım.'],
      ['Nəğməni oxumusunuz?', 'Uşaq cəfəngiyatıdır. Daş qanad! Mən ömrüm boyu daşın altında işləmişəm, müfəttiş.'] ] },
    mirze: { at: ['garden', 170], hi: 'Baxın, müfəttiş, bu bitkilər qarın içində yaşayır. Çünki kimsə onlara qulluq edib.', topics: [
      ['Gecə harada idiniz?', 'Yatmadım. Ağrılarım var. Dəhlizdə bir az gəzdim, Zamanlı ilə salamlaşdıq.'],
      ['Səadət xanım haqqında?', 'On bir uşaq. İşə xitam verilmişdi, sübut çatmamışdı. Qovluq nazik idi. Uşaqların qovluqları həmişə nazik olur.'],
      ['Kim növbəti ola bilər?', 'Nəğmə bunu bizdən yaxşı bilir.'] ] },
    rauf: { at: ['seadet', 420], hi: 'Yuxuda dayanıb. Tənəffüs iflici. Mən ona bir paket toz vermişdim. Cəmi bir paket!', topics: [
      ['Çantanız harada idi?', 'Otağımda. Qapını bağlamamışam. Kim ağlına gətirərdi ki…'],
      ['Doza nə qədər olub?', 'Ən azı üç qat. Çaya qatılıb. Acı dadı murəbbə gizlədib.'] ] },
    nigar: { at: ['salon', 400], hi: 'Səhər ona not vərəqi aparmaq istəyirdim. Qapını açdım və… əli buz kimi idi.', topics: [
      ['Gecə kimi gördünüz?', 'Heç kimi. Amma pilləkən iki dəfə cırıldadı.'],
      ['Zamanlını əvvəldən tanıyırsınız?', 'Niyə soruşursunuz? …Bir məhkəmədə görmüşəm. Uzun illər əvvəl.'] ] },
    zaman: { at: ['hall', 390], hi: 'Bütün evi axtaraq. Əgər yad adam yoxdursa, siyahı qısalır.', topics: [
      ['Gecə nə etdiniz?', 'Dəhlizdə növbə çəkdim. Mirzəni gördüm, gəzişirdi. Həkim də su içməyə düşdü.'],
      ['Ev sahibi barədə nə bilirsiniz?', 'Kimsəyev… Kimsə. Yəni heç kim. Bu ad deyil, zarafatdır.'] ] },
    qulam: { at: ['kitchen', 280], hi: 'Çayı mən dəmlədim. Bilirəm, bu necə görünür.', topics: [
      ['Çayı kim apardı?', 'Mən. Amma Səadət xanım hələ hamamda idi. Podnosu dəhlizdəki stolda on dəqiqə qoydum. Mirzə, cənab Zamanlı və həkim oradan keçdilər.', 'tray'],
      ['Ev sahibini görmüsünüz?', 'Heç vaxt. Yalnız məktublar. Otağımda sandıqdadır, baxın, gizlətmirəm.'] ] },
  },
  3: {
    mirze: { at: ['library', 420], hi: 'Daş da uçmaq istədi… Bağışlayın. Nəğmə başımdan çıxmır.', topics: [
      ['Daş düşəndə harada idiniz?', 'Burada, sizinlə üzbəüz oturmuşdum. Mənə çay uzatdınız. Unutmusunuz?'],
      ['Kərim haqqında nə bilirsiniz?', 'On dörd fəhlə. Qazıb çıxarsalar, səs yazılmış lövhəni taparlar. Tapmadılar. Axtarmadılar.'],
      ['İki şamı nəyə götürmüşdünüz?', 'Qocalar qaranlıqdan qorxur, müfəttiş. Biri tez qurtarır.'] ] },
    rauf: { at: ['hall', 400], hi: 'Ani ölüm. Üçüncü beyt. İndi növbə dördüncünündür, eləmi? Biz sadəcə gözləyirik?', topics: [
      ['Kimə etibar edirsiniz?', 'Burada yalnız bir nəfər məni mühakimə etmir. Onunla danışıram. Bir fikri var, amma hələ sizə deyə bilmərəm.'],
      ['Daş düşəndə harada idiniz?', 'Otağımda. Tək. Yəni alibim yoxdur.'] ] },
    nigar: { at: ['salon', 420], hi: 'Hər notun arasında qulaq asıram ki, evdə kim yeriyir.', topics: [
      ['Yusif kim idi?', 'Pianoda axtarmısınız… Mən on doqquz yaşında idim. Mənə dedilər ki, «onu gördüm» de. Dedim. Zamanlı kağızı qabağıma qoydu. Hər konsertdə onun üçün bir yer boş saxlayıram.'],
      ['Zamanlıdan intiqam istəyirsiniz?', 'İstəsəydim, bu qədər gözləməzdim. Mən ondan çox özümə nifrət edirəm.'] ] },
    zaman: { at: ['zaman', 200], hi: 'Revolverim yoxdur. Gülməyin. Otuz illik müstəntiqin silahını burnunun altından aparıblar.', topics: [
      ['Kim bilirdi?', 'Hamı. Birinci gecə yemək otağında özüm dedim ki, qutudadır.'],
      ['Yusifin işi haqqında danışın.', '…Qatil başqası imiş. İki il sonra bildim. Qovluğu arxivə göndərdim. Bir arxivçidən başqa heç kim oxumazdı.'] ] },
    qulam: { at: ['servant', 230], hi: 'Mən qapımı bağlayıram, müfəttiş. Bağışlayın, mən də nəğmədəyəm.', topics: [
      ['Kəndir haradandır?', 'Anbardan. Orada bir yumaq vardı. Hamı ora girə bilir.'],
      ['Şamları kim götürür?', 'Mətbəxdə qutunun üstündə yazıram. Vərdişdir. Köhnə evdən sonra odu həmişə sayıram.'] ] },
  },
  4: {
    rauf: { at: ['cold', 280], hi: 'Mirzə ölüb. Ürəyindən. Mən yoxladım. Kifayətdir.', topics: [
      ['Cəsədə baxmaq istəyirəm.', 'Olmaz! Yəni… rahat buraxın qocanı. Qapını bağlamışam, açar məndədir. Sabah hər şey aydın olacaq.'],
      ['Niyə tərləyirsiniz?', 'Mən? Burada mənfi beş dərəcədir. Siz yorulmusunuz, müfəttiş.'],
      ['O «bir nəfər» kim idi?', 'Artıq fərqi yoxdur. Səhərə qədər gözləyin. Söz verirəm, qatili tapacağıq.'] ] },
    nigar: { at: ['salon', 400], hi: 'İşıq söndü, atəş açıldı, işıq yandı. Beş dəqiqə belə çəkmədi.', topics: [
      ['Atəşdən əvvəl nə eşitdiniz?', 'Mirzə mənimlə danışırdı. Birdən dedi: «Ən yaxşı pauza finaldan əvvəlkidir». Sonra qaranlıq.'],
      ['Barıt qoxusu var idi?', 'Bəli. Amma bilirsiniz nə qəribə idi? Mən kresloya yaxın idim. Güllə səsi eşitdim, dəyən səsi yox.'] ] },
    zaman: { at: ['library', 180], hi: 'Mənim silahımdır, səsindən tanıdım. Amma mənim əlimdə deyildi.', topics: [
      ['Cəsədi kim yoxladı?', 'Yalnız həkim. Mən nəbzinə baxmaq istədim, məni itələdi. «Toxunmayın!» Otuz ildə belə əsəbi həkim görməmişəm.', 'onlydoc'],
      ['Silah haradadır?', 'Çölə ata bilməzdi. Torpaq olan yerdə axtarın. Mən olsam, dibçəyə basdırardım.'] ] },
    qulam: { at: ['kitchen', 280], hi: 'Dinamonun kəməri kəsilmişdi. Yenisini taxdım.', topics: [
      ['Kəməri kim kəsə bilərdi?', 'Şamla, ipdən asılan yüklə… Kərim ağanın daşı kimi. Əvvəlcədən qurulub. Yanında mum vardı.'],
      ['Mirzəni aşağı kim apardı?', 'Həkimlə mən. Qəribədir. Ölü adam adətən ağır olur. O isə… bilmirəm. Yumşaq idi. İsti idi.'] ] },
  },
  5: {
    nigar: { at: ['salon', 400], hi: 'Üç nəfər qaldıq. Bir-birimizə baxırıq. Nəğmədə yazıldığı kimi.', topics: [
      ['Saat üçdə harada idiniz?', 'Mətbəxdə. Qulam və Zamanlı ilə. İkidən dördə qədər heç kim stoldan qalxmadı. Bir-birimizdən qorxurduq, müfəttiş. Üçümüz də and içərik.', 'alibi'],
      ['Onda həkimi kim öldürüb?', 'Bilmirəm. Üçümüz deyilik. Siz də deyilsiniz. Onda… kim qaldı?'] ] },
    zaman: { at: ['hall', 390], hi: 'Riyaziyyat alınmır, həmkar. Canlıların hamısının alibisi var.', topics: [
      ['Nə təklif edirsiniz?', 'Mümkün olmayanı atın. Qalanı nə qədər gülünc görünsə də, yoxlayın.'],
      ['Yusif üçün peşmansınız?', 'Əgər buradan sağ çıxsam, o qovluğu özüm açdıracağam. Adımla birlikdə.'] ] },
    qulam: { at: ['kitchen', 280], hi: 'Gecə aşağıda bir qapı cırıldadı. Dedim ki, küləkdir. Zirzəmidə külək olmur.', topics: [
      ['Hansı qapı?', 'Soyuq otaq tərəfdən. Mən getmədim. Orada yalnız ölülər var axı.'],
      ['Kilerdən nəsə itib?', 'Çörək. Bir az pendir. Ölülər çörək yemir, müfəttiş.'] ] },
  },
};

// Dəlil göstərəndə xüsusi reaksiyalar
const REACT = {
  mirze: { envelopes: 'Nömrə yoxdur? Diqqətlisiniz. Yəqin bizim ev sahibi yorulub. (Gözlüyünü uzun-uzadı silir.)', invite: 'Köhnə makinadır. Belələri dövlət idarələrində çox olur.', poem: 'Gözəl nəğmədir. Dördüncü beyti daha çox sevirəm.', candles: 'İki şam götürmək cinayətdirsə, həbs edin.', rope: 'Səbirli adamın işidir. Səbir nadir xasiyyətdir.' },
  rauf: { powder: 'Bilirəm, çantanı bağlamalı idim. Sizcə mən bunu özümə bağışlayıram?', blood: 'Ləkəyə… niyə baxırsınız? Qan qandır!', blank: 'Boş patron? Mən… mən silahdan anlamıram.', locked: 'Açar məndə qalacaq. Bu, müzakirə olunmur.', pills: 'Hə, bilirdim. Ona görə kömək etmək istədim. Yəni… istərdim.', poem: 'Ovçu da inandı… Maraqlı misradır, deyilmi? Heç nə. Unudun.' },
  nigar: { photo: 'Onu geri verin. Xahiş edirəm.', blank: 'Bilirdim! Dəyən səs yox idi. Mən səslərdə yanılmıram.', cranes: 'Büllur… Vursan, «lya» verir. İndi hər dəfə bir səs azalır.', blood: 'Bu, teatr qrimi kimi qoxuyur. Qliserin və boya. Səhnədə belə «ölürlər».', cards: 'Yeddi işin hamısını oxuyub. Hər gecə. İllərlə…' },
  zaman: { holster: 'Hə, basın yaraya duz.', blank: 'Boş patron mənim qutumda yox idi. Bunu kimsə özü düzəldib.', photo: 'Mən onun üzünü hər gecə görürəm.', invite: 'Belə «r» görmüşəm. Rəsmi kağızlarda. Harada… yadıma düşmür.', cards: 'Bu, məhkəmə arxivinin makinasıdır! Otuz il o «r»-ə baxmışam.', tracks: 'Yalnız çıxan iz? Onda çıxan adam oraya aparılıb. Çiyində.', blood: 'Mən çox qan görmüşəm. Bu, o deyil.' },
  qulam: { hire: 'Maaşı qabaqcadan verən ağaya şübhə ilə baxmalı idim.', candles: 'Mən sadəcə sayıram. Nəticəni siz çıxarın.', blood: 'Mətbəxdən qliserin itmişdi. Əl üçün saxlayırdım.', tracks: 'İzlər kiçikdir. Yaşlı adam kimi ayağını sürüyüb.', tray: 'On dəqiqə. Ömrüm boyu o on dəqiqəni düşünəcəyəm.' },
  kerim: { envelopes: 'O nömrəni haradan bilirlər? Mənim işim bağlanıb, möhürlənib!', poem: 'Götürün onu gözümün qabağından.' },
  seadet: { envelopes: 'Bu nömrələri yalnız məhkəmədə görmüşəm. Kim onları əzbər bilər?', poem: 'Uşaqlara oxuyardım. Hər axşam. Düz on bir uşağa…' },
};
const SHRUG = { elcin: '', seadet: 'Bunun mənə aidiyyəti yoxdur.', kerim: 'Bunu niyə mənə göstərirsiniz?', mirze: 'Maraqlıdır. Dəftərinizə yazın, müfəttiş. Yazılmayan şey itir.', rauf: 'Bilmirəm. Bağışlayın, başım ağrıyır.', nigar: 'Bu barədə heç nə deyə bilmərəm.', zaman: 'Hm. Təkbaşına az şey deyir. Başqa dəlillə tutuşdurun.', qulam: 'Görməmişəm, müfəttiş.' };

// İki dəlili birləşdirəndə çıxan nəticələr
const DEDUCTIONS = [
  { id: 'nohost', pairs: [['invite', 'hire']], n: 'Ev sahibi yoxdur', t: '«Kimsəyev» uydurma addır. Onu heç kim görməyib, bütün məktubları bir makina yazıb. Məktubların müəllifi qonaqların arasındadır.' },
  { id: 'inside', pairs: [['phone', 'hatch']], n: 'Qatil içimizdədir', t: 'Xətt içəridən kəsilib, evə isə heç kim girməyib. Qatil səkkiz qonaqdan biridir.' },
  { id: 'delay', pairs: [['statue', 'rope'], ['rope', 'candles']], n: 'Alibi heç nə demir', t: 'Daş şam və iplə qurulmuşdu. Qatil həmin an mənimlə üzbəüz oturub çay içə bilərdi.' },
  { id: 'fake', pairs: [['blood', 'blank']], n: 'Dördüncü ölüm tamaşadır', t: 'Boş patron və saxta qan. Həmin gecə kitabxanada heç kim güllələnməyib.' },
  { id: 'accomplice', pairs: [['onlydoc', 'diary'], ['locked', 'diary'], ['poem', 'diary'], ['thermos', 'diary'], ['blood', 'onlydoc']], n: 'Həkim yalan deyib', t: 'Rauf ölümü təsdiqlədi, çünki «ölən» onu inandırmışdı: guya birlikdə qatili tələyə salacaqdılar. Ovçu ölü quşa baxmır.' },
  { id: 'author', pairs: [['invite', 'cards'], ['envelopes', 'cards'], ['hire', 'cards']], n: 'Məktubları arxivçi yazıb', t: 'Eyni makina, eyni yeddi nömrə. Mirzənin öz zərfində nömrə yox idi, çünki onun haqqında iş heç vaxt olmayıb.' },
  { id: 'walks', pairs: [['tracks', 'nokey'], ['tracks', 'locked'], ['tracks', 'alibi']], n: 'Ölü yeriyir', t: 'Soyuq otaqdan kimsə çıxıb, açarı isə həkimdən götürüb. Sağ qalanların hamısının alibisi var.' },
];

const NEED = {
  1: { clues: ['poem', 'cranes', 'glass', 'envelopes', 'invite'], talk: 4 },
  2: { clues: ['tea', 'powder', 'hire', 'phone', 'hatch', 'tray'], talk: 3 },
  3: { clues: ['statue', 'rope', 'candles', 'photo', 'holster'], talk: 3 },
  4: { clues: ['blood', 'blank', 'pills', 'locked', 'onlydoc'], talk: 3 },
  5: { clues: ['thermos', 'nokey', 'diary', 'tracks', 'cards', 'alibi'], talk: 3 },
};
const HINTS = { tray: 'Qulamdan çayı kimin apardığını soruş (mətbəx).', onlydoc: 'Zamanlıdan cəsədi kimin yoxladığını soruş (kitabxana).', alibi: 'Nigardan saat üçdə harada olduğunu soruş (musiqi salonu).' };

const CHAPTERS = {
  1: { n: 'Birinci gecə', sub: 'Son qurtum', p: [
    'Dağların başında, uçqunların arasında bir ev var. Adına «Durna yuvası» deyirlər. Sizi oraya bir məktub çağırıb: «Qeyri-adi bir məsələ var. Sizin gözünüz lazımdır.»',
    'Səkkiz qonaq, bir masa, ev sahibinin boş kreslosu. Boşqabların altında səkkiz zərf. Hər zərfdə bir ölüm və bir ad.',
    'Elçin Vəzirov güldü: «Gözəl zarafatdır! Ev sahibinin sağlığına!» Qədəhini başına çəkdi. Bir saniyə sonra masanın üstünə yıxıldı.',
    'Bayırda uçqun yolu bağladı. Siz müfəttişsiniz. Səhərə qədər hamı sizə baxacaq.'] },
  2: { n: 'İkinci gün', sub: 'Dərin yuxu', p: [
    'Səhər saat səkkizdə Nigar Sənanın qışqırığı evi oyatdı.',
    'Səadət xanım yatağında uzanmışdı. Saçı daranmış, mirvarisi boynunda. Sanki yatırdı. Büllur durnalar isə altı idi.'] },
  3: { n: 'İkinci axşam', sub: 'Daş qanad', p: [
    'Siz kitabxanada Mirzə Fərruxla çay içirdiniz. Qar pəncərəni döyürdü.',
    'Birdən ev silkələndi. Vestibüldə daş durna parçalanmışdı. Altında Kərim Daşdəmirli qalmışdı.',
    'Qulam pıçıldadı: «Müfəttiş… masada beş durna qalıb.»'] },
  4: { n: 'Üçüncü gecə', sub: 'Al lələk', p: [
    'Hamı kitabxanaya yığışmışdı. «Bir yerdə olsaq, təhlükəsizdir», dedi Zamanlı.',
    'Saat on birdə işıq söndü. Atəş. Qışqırıq. Kresloya dəyən bir şeyin boğuq səsi…',
    'İşıq yananda Mirzə Fərrux kresloda oturmuşdu. Başı sinəsinə düşmüş, sinəsi qıpqırmızı. Həkim Rauf onun üstünə atıldı: «Ölüb! Yaxın gəlməyin!»',
    'Onu soyuq otağa apardılar. Dörd durna qaldı.'] },
  5: { n: 'Dördüncü səhər', sub: 'Qarda izlər', p: [
    'Sübh tezdən evə şaxta doldu. Qış bağının qapısı açıq qalmışdı.',
    'Həkim Rauf Behbud qarın içində uzanmışdı. Kirpiklərinə qar qonmuşdu.',
    'Üç durna. Üç canlı qonaq. Və siz. Nəğmənin sonu yaxındır, bu gün adı deməlisiniz.'] },
};
const FINALE_INTRO = ['Hamını vestibülə çağırırsınız. Nigar pilləkəndə oturub. Zamanlı qapını tutub. Qulam fənəri qaldırır.', 'Saat vurur. Evdə bir nəfər bu səsi gülümsəyərək dinləyir. İndi adını deyin.'];

// Finalda "kim" sualına düzgün cavab və onu sübut edən dəlillər
const CULPRIT = 'mirze';
const PROOF = ['blood', 'blank', 'tracks', 'diary', 'cards', 'nokey', 'thermos', 'onlydoc', 'locked', 'envelopes'];

const REVEAL = [
  [null, '«Mirzə Fərrux», deyirsiniz. Zamanlı başını bulayır: «O, ölüb axı.» Siz fənəri götürüb zirzəmiyə enirsiniz.'],
  [null, 'Barmaqlığın arxasında mələfə. Zamanlı qıfılı sındırır. Siz mələfəni çəkirsiniz. Altında iki yastıq və bir palto.'],
  [null, 'Arxada, qaranlıqda, kimsə alçaqdan əl çalır.'],
  ['mirze', 'Afərin, müfəttiş. Mən sizi hakim kimi çağırmışdım. Bilirdim ki, bu işi yazan bir göz lazımdır.'],
  ['mirze', 'Otuz iki il qovluqları rəfə düzdüm. «Sübut çatmır.» «İşə xitam verilsin.» On bir uşaq, on dörd fəhlə, iki balıqçı, bir ana, Yusif… Hamısı tozun altında. Hər gecə onları oxuyurdum.'],
  ['mirze', 'Həkimlər mənə üç ay verdi. Düşündüm ki, üç ayda yeddi işi bağlamaq olar. Bu evi aldım, yeddi məktub yazdım. Səkkizincini özüm üçün: ölü adama heç kim şübhə etmir.'],
  ['mirze', 'Rauf mənə inandı. Dedim ki, birlikdə tələ quraq. O, mənə isti çay gətirmişdi. Bilirsiniz… yalnız ona görə təəssüf edirəm.'],
  ['nigar', 'Siz Yusifin qovluğunu oxumusunuz. Onu niyə ortaya çıxarmadınız? O sağ olanda niyə susdunuz?'],
  [null, 'Mirzənin üzü ilk dəfə dəyişir. Əlində dörddəbir dolu şüşə var. Cavab vermir.'],
  ['mirze', 'Nəğmənin son beyti qalıb. İcazə verin, onu özüm yazım. Qar gözəl yağır. Sadəcə qapını açıq qoyun, müfəttiş.'],
];

const ENDINGS = {
  law: { n: 'Qanunun səsi', good: 1, p: ['Şüşəni əlindən alırsınız. «Xeyr, Mirzə. Siz qovluqları gizlətdiyiniz üçün onlar öldü. İndi hər şey ucadan oxunacaq.»', 'Üç gün sonra yol açıldı. Məhkəmədə yeddi köhnə iş yenidən açıldı. Nigar Yusifin adını təmizləyən ifadəni verdi. Zamanlı onun yanında dayandı.', 'Mirzə hökmü gözləmədi, yazda xəstəxanada sakitcə öldü. Onun qovluğuna ilk dəfə nömrə yazıldı.', 'Masanızda üç büllur durna durur. Pəncərəyə tərəf düzmüsünüz.'] },
  snow: { n: 'Son beyt', good: 1, p: ['Heç nə demirsiniz. Mirzə paltosunu düymələyir və qapıdan çıxır. Qar onun izlərini bir dəqiqədə örtür.', 'Zamanlı soruşur: «Protokola nə yazaq?» Siz uzun müddət susursunuz.', 'Üç gün sonra kömək gəldi. Yeddi qovluğu şəhərə apardınız, amma səkkizincini yazmağa əliniz gəlmədi.', 'Bəzi gecələr, külək qalxanda, birinin sizdən soruşduğunu eşidirsiniz: «Siz də sübut çatmır dediniz?»'] },
  lost: { n: 'Nəğmə bitdi', p: ['«{who}», deyirsiniz. Onu otağa bağladılar. Hamı rahat nəfəs aldı.', 'Gecə yarısı işıq söndü. Zirzəmidə bir qapı cırıldadı. Yavaş, sürünən addımlar pilləkəni qalxdı.', 'Üç gün sonra gələnlər evi boş tapdılar. Masada bir dənə də durna yox idi. Yalnız nəğmə, son beytinin altında təzə mürəkkəblə yazılmış söz: «İş bağlandı».'] },
  stranger: { n: 'Nəğmə bitdi', p: ['«Evdə gizlənən yad adam var», deyirsiniz. Bütün gecə evi axtardınız. Heç kim tapılmadı.', 'Siz çöldən gələni axtaranda, o çoxdan içəridə idi.', 'Üç gün sonra gələnlər evi boş tapdılar. Masada bir dənə də durna yox idi.'] },
};
