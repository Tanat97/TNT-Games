# TNT Games

Dostlarla brauzerdə oyun platforması: Şahmat, Şaşki, Nərd, Domino Telefon 3D, 8 Ball Bilyard, Rus Bilyardı, Snuker, Son Kart, Okey, Solitaire Classic, Poker, X/0, Loto, Ludo, Qutunu Bağla, Dördlük, Üçbucaq Zənciri, Rəqəm Yolu, Sudoku, Zər, Əsəb, Mini Futbol, Durna Yuvası, Köz Karvanı, Toplan və Məstan, Xaker, Gizlən qaç, Türmədən Qaçış, Himalaya dırmanış, Krab Koloniyası, Butulka, Mafiya, Stolüstü tennis, Dino Laboratoriyası, Yol Patrulu, Kəllə Topu, Adi Adam, Muzeydə gecə, Moyka, Bakı Yarışı və OILROT: Abşeron.

**Oyna:** https://tanat97.github.io/TNT-Games/

## İmkanlar
- Pulsuz qeydiyyat: ad, soyad, təkrarsız nikneym, e-poçt. Qeydiyyatsız oynamaq mümkün deyil.
- Hər oyunda ayrıca səviyyə (XP) və reytinq (Elo), ümumi və oyun üzrə reytinq cədvəlləri.
- Profil: məlumatları, e-poçtu, şifrəni dəyişmək, profil şəkli əlavə etmək / dəyişmək.
- Dostluq: nikneymlə axtarış, dostluq sorğusu, qəbul / rədd, onlayn status.
- Oyuna dost dəvəti: oyunun öz dəvət linki ilə yanaşı, "Dosta dəvət et" düyməsi dosta platformada bildiriş göndərir.
- Admin panel (`#/admin`, hesab menyusunda "⚙ Admin panel"):
  - **Analitika:** oyunçu sayı, onlayn olanlar, oyun vaxtı, seanslar, ən çox oynanılan oyunlar, gündəlik dəqiqələr, saatlara görə aktivlik, top 5 oyunçu, yeni qeydiyyatlar.
  - **İstifadəçilər:** hər oyunçunun hansı oyunda nə qədər vaxt keçirdiyi, tək və ya dostlarla daha çox oynadığı, son seansları.
  - **Məzmun:** oyun adları, alt mətnlər, mürəkkəblik, müddət, nişan, örtük şəkli, gizlətmə; oyunların və ana səhifə bölmələrinin sırası sürüşdür-yapışdır ilə; bütün sayt mətnləri.

## Admin əlavə etmək
Firebase konsolu → Firestore → `admins` kolleksiyası → **Add document**: Document ID = oyunçunun UID-i (`users` kolleksiyasındakı sənədin adı), istənilən bir sahə (məs. `nick`). Admini silmək üçün həmin sənədi silin.

## Oyun vaxtı necə hesablanır
Oyun platformada açıq və tab görünən olduqca vaxt sayılır (hər dəqiqə yazılır). Bota qarşı və ya bir cihazda oyun **"tək"**, onlayn otaqda (dəvət linki ilə) oyun **"dostlarla"** sayılır. Seanslar `plays` kolleksiyasında, oyunçu üzrə cəmlər `users/{uid}.time` sahəsində saxlanılır.

## Quruluş
| Fayl | Nə edir |
|---|---|
| `index.html` | Platformanın səhifəsi və dizaynı |
| `app.js` | Qeydiyyat, profil, dostluq, dəvət, reytinq, oyun vaxtı, sayt məzmunu (Firebase) |
| `admin.js`, `admin.css` | Admin panel: analitika, istifadəçilər, məzmun redaktoru |
| `tnt.js` | Oyunlarla platforma arasında körpü (nəticə və otaq xəbərləri) |
| `firebase-config.js` | Firebase layihəsinin veb açarı (gizli deyil) |
| `firestore.rules` | Verilənlər bazasının təhlükəsizlik qaydaları (Firebase konsolunda dərc olunub) |
| `sahmat/`, `sashki/`, `nerd/`, `domino/`, `bilyard/`, `rus/`, `snuker/`, `kart/`, `okey/`, `solitaire/`, `poker/`, `xo/`, `loto/`, `ludo/`, `qutu/`, `dord/`, `ucbucaq/`, `reqem/`, `sudoku/`, `zer/`, `eseb/`, `futbol/`, `durna/`, `koz/`, `toplan/`, `xaker/`, `guve/`, `qacis/`, `himalay/`, `krab/`, `butulka/`, `mafia/`, `tennis/`, `dino/`, `patrul/`, `kelle/`, `adi/`, `gece/`, `moyka/`, `oilrot/` | Oyunlar |

Yeni oyun əlavə etmək üçün: oyunu ayrıca qovluğa qoyun, sonuna `<script src="../tnt.js"></script>` əlavə edin, oyun bitəndə `TNT.report('id', {result, mode, level})`, onlayn otaq yarananda `TNT.room('#KOD')` çağırın, sonra `tnt.js`-dəki `GAMES` siyahısına və `app.js`-dəki `cover()` funksiyasına əlavə edin.

## Dizayn və mətn qaydaları

- Mobil versiya (≤860px): aşağıda menyu, axtarış başlığın altında, oyun tam ekranda açılır. Stillər `index.html`-in sonundakı "mobil və planşet" bölməsindədir.
- Yeni oyun əlavə edəndə onu `app.js`-də `CATS` (oyun növü süzgəci) siyahısına da yazın. Üfüqi telefon ekranına sığmırsa, `PORTRAIT` siyahısına əlavə edin.
- Oyunçuya həmişə "siz" ilə müraciət olunur. Dəyişən rəqəmə şəkilçi `TNT.ord(n)` (3-cü, 6-cı) və `TNT.dat(n)` (20-yə, 40-a) ilə yazılır.
- Fayl dəyişəndə `?v=N` nömrəsini artırın.
- Oyun öz levelini və ya rekordunu `localStorage`-də saxlayırsa, açarını `app.js`-də `SAVES` siyahısına yazın. Platforma onu hesabda (`users.saves`) saxlayır və bütün cihazlarda birləşdirir.
- Oyunçunun nikneymi və profil şəkli oyunun içində `parent.TNTMe()` ilə alınır: `{nick, avatar}` və ya `null` (nümunə: `butulka/game.js`).
- Səsli söhbət: `voice.js` (platforma) və `tnt.js` (oyunun PeerJS otağını özü tanıyır). Yeni onlayn oyunda otağı yaradan `new Peer('<sabit ad>-<kod>')`, qoşulan isə `peer.connect(<həmin ad>)` işlədirsə, səs əlavə kod yazmadan qoşulur. Səs birbaşa oyunçular arasında gedir, serverdə saxlanılmır.
- Oyun kimin kimi eşitdiyini məhdudlaşdıra bilər: `parent.TNTVoice.gate({say: [nikneymlər], hear: [nikneymlər]})`, hamı üçün açmaq `gate(null)` (nümunə: `mafia/game.js`).
- Onlayn əlaqə: PeerJS-in standart TURN serverləri artıq işləmir. Fərqli şəbəkələrdəki oyunçular üçün TURN məlumatı admin paneldə "Onlayn əlaqə" bölməsindən yazılır (Firestore `config/turn`) və `tnt.js` onu bütün oyunlara, `voice.js` isə səsli söhbətə qoşur.
- Ehtiyat yol: birbaşa əlaqə ~3 saniyəyə alınmasa (məs. mobil internet), oyunun mesajları Firebase Realtime Database üzərindən gedir (`relay.js`, qaydalar `database.rules.json`). Oyunların kodunda əlavə iş lazım deyil. Səsli söhbət də eyni qaydada: birbaşa səs yolu alınmasa, sıxılmış səs (12 kHz ADPCM, danışan zaman ~8 KB/s) bu yolla ötürülür. TURN yazılsa, səs keyfiyyəti daha yaxşı olur və Firebase trafiki az işlənir.

## Moyka Simulyatoru (moyka/)

Birinci şəxsdən 3D moyka simulyatoru, 1–4 oyunçu (bot yoxdur). Bütün rəqəmlər `moyka/data.js`-dədir, biznesin və maşın səthinin hesabı `moyka/sim.js`-də (DOM-suz).
- Yuma: maşının səthi xanalara bölünüb, hər xanada palçıq, köpük, su və mum qatı var. Alət kameranın baxdığı yerə təsir edir: su palçığı yaxalayır, köpük vurulur, süngər köpüklü yerdə palçığı tam silir, su köpüyü aparır, dəsmal qurudur. Sonra maşın "Təhvil ver" ilə qaytarılır, ödəniş təmizlik və vaxta görədir.
- Alətlər sol divardakı rəfdən götürülür, "Alət kəməri" ilə hər yerdən dəyişilir. Mağaza oyundakı planşetdədir.
- Zibil: həyətdəki zibili əl ilə zibil qutusuna daşımaq ilk təmirdir.
- Şöbə: bir gündə `DAY_CARS` (15) maşın yuyulan təqvim günü "iş günü" sayılır, gündə ən çox 1. İlk şöbəyə 3 iş günü + 3 ulduz + 15 000₼ lazımdır.
- Oflayn: avtomat tunel və digər şöbələr oyunçu yoxkən 8 saatadək yarım sürətlə qazandırır.
- Onlayn: otağı quran biznesin sahibidir və hesablayır (`moyka/net.js`, PeerJS). Alətlərin zərbələri hamıya ötürülür, maşının səthi hər 4 saniyədə yenilənir.
- Yaddaş: `moyka-2` (`app.js` SAVES). Köhnə versiyanın yaddaşı `moyka-1` idi.

## Bakı Yarışı (yaris/)

3D küçə yarışı, 1 oyunçu: 5 bota qarşı və ya vaxta qarşı, 3 dövrə. Məntiq `yaris/sim.js`-dədir (DOM-suz: fizika, rəqiblər, dövrə və sıra), qrafika və interfeys `yaris/game.js`-də (three.js 0.170, import map ilə).
- Trek: 2,7 km, Bulvar, Qala divarları arasındakı döngələr, Alov qüllələri. Modellər, teksturlar, 360° panorama və tüstü sprite-ları Blender 5.3-də skriptlə hazırlanıb (`assets/`), trekin nöqtələri `assets/track.json`-dadır.
- İdarə: klaviatura və ya toxunma düymələri (avto-qaz), driftlə nitro yığılır. Telefonda yalnız yatay ekranda oynanılır.
- Yaddaş: `yaris-1` (`app.js` SAVES): ayarlar, rejimlər üzrə rekord dövrə, qələbələr.

## OILROT: Abşeron (oilrot/)

Birinci şəxsdən 3D co-op zombi atıcısı, 1–4 oyunçu, boş yerləri botlar doldurur. Kompüter üçündür (klaviatura və siçan). Eyni oyunun Steam üçün Windows versiyası ayrıca yığılır; bu qovluq onun sayt nüsxəsidir.
- Onlayn: otağı quran oyunu hesablayır (`js/sim.js`), qalanlar ona qoşulur. Sayt körpüsü `js/webbridge.js`: PeerJS adı `tnt-oilrot-v1-<kod>`, ona görə səsli söhbət və Firebase ehtiyat yolu platformadan özü qoşulur. Dəvət linki `?otaq=KOD`.
- Səsli söhbət: saytın səs zolağı, oyunun içində V mikrofonu açır və bağlayır. Mikrofon yalnız açılanda istənir, söhbət yazılmır.
- Mikrofonsuz əlaqə: Z nişan alınan yerə işarə qoyur (zombiyə, əşyaya və ya yerə), B hazır sözlər siyahısını açır (1–8). Sözlər `assets/vo/` qovluğundadır: eSpeak NG ilə Azərbaycan dilində sintez olunub, radio filtrindən keçirilib, hər qəhrəmanın öz səsi var.
- Qrafika: Blender modelləri, insanlar Microsoft Rocketbox (MIT), silahlar Poly Haven (CC0) və CC BY 4.0 müəllifləri. Tam siyahı `oilrot/CREDITS.md` faylında və oyunun menyusundadır.
- three.js 0.170 CDN-dən yüklənir.
