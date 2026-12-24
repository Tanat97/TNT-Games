/* Xəritə işarələri: # divar, . döşəmə, S başlanğıc, E çıxış, * data çipi, l lazer,
   1-4 terminal, a-d həmin terminalın açdığı qapı, s server, t masa, p dibçək.
   bots/drones: gəzinti nöqtələri [x, y]; cams: d = baxış bucağı (0 sağ, 90 aşağı). */
const MISSIONS = [
  {
    name: 'Kafe şəbəkəsi', place: 'Sahil kafesi', diff: 1, rate: .3,
    brief: 'Salam, Kölgə! Mən Firuzə nənə. Qara Bulud korporasiyası kafenin routerindən qonaqların məlumatını oğurlayır. Routerin kodunu tapın və qapını açın.',
    tip: 'Zavod parolunu dəyişməyən routerlər ən asan hədəfdir. Evdəki routerin parolunu bu gün dəyişin.',
    pal: { sky: '#ffb88a', f1: '#f3d9ae', f2: '#e9c893', wall: '#c9573f', top: '#ffe9c9', city: '#d97b5e' },
    hacks: [['code', 1]],
    map: `
##############
#S..t..#....*#
#...t..#.tt..#
#......#.tt..#
#.tt...a.....#
#.tt...#...p.#
#....1.#....E#
#*.....#.....#
#p.....#....p#
##############`
  },
  {
    name: 'Gecə kitabxanası', place: 'Köhnə kitabxana', diff: 1, rate: .35,
    brief: 'Kitabxanaçı Raufun kompüterində silinmiş arxiv var. İçəridə bir mühafizə robotu gəzir: qırmızı işığına düşməyin, rəflərin arxasında gizlənin.',
    tip: 'Heyvanın adı və il qoşulmuş parol bir neçə saniyəyə tapılır. Uzun, təsadüfi parol və parol meneceri istifadə edin.',
    pal: { sky: '#7fb7b2', f1: '#d9c7a3', f2: '#ccb68c', wall: '#2f6f73', top: '#bfe3d6', city: '#4d8f8e' },
    hacks: [['pipe', 1], ['shell', 1]],
    bots: [[[6, 1], [12, 1], [12, 6], [6, 6]]],
    map: `
##################
#S...#.......#..*#
#....#.sss.s.#...#
#....#.......a...#
#..........1.#...#
#.ss.#.sss.s.#...#
#....#.......#.2.#
#p...#########...#
##b#######.......#
#..*#*......s.s..#
#E..#....p.......#
##################`
  },
  {
    name: 'Bulvarın gözləri', place: 'Dənizkənarı bulvar', diff: 2, rate: .4,
    brief: 'Bulvardakı kameralar gəzənlərin üzünü tanıyır. Kameralar sağa-sola dönür: vaxtını gözləyin, keçin və şifrəli mesajı oxuyun.',
    tip: 'Hərfləri sürüşdürən Sezar şifrəsi 2000 il əvvəl işləyirdi. Bu gün mesajları uçdan-uca şifrələnmə qoruyur.',
    pal: { sky: '#f7a072', f1: '#a8d5c8', f2: '#94c8ba', wall: '#efe2c4', top: '#ffffff', city: '#c8694f' },
    hacks: [['caesar', 1], ['lock', 1]],
    bots: [[[1, 11], [13, 11]]],
    cams: [{ x: 7, y: 1, d: 45 }, { x: 18, y: 7, d: 235 }],
    map: `
####################
#S....#......#....*#
#.....#..pp..#.....#
#..p..#..pp..#..p..#
#............a.....#
#.....#..pp..#.....#
#..p..#..pp..#..2..#
#.....#......#.....#
#####.#..1...####b##
#*........p...#....#
#....p........#....#
#.............#...E#
####################`
  },
  {
    name: 'Şüşə ofis', place: 'Qara Bulud ofisi', diff: 3, rate: .45,
    brief: 'Bura onların ofisidir. Lazer qapıları yanıb-sönür, sönəndə keçin. Üç terminalı da sındırın, müqavilələrin surətini götürün.',
    tip: 'Ofisdə kilidlənməmiş kompüter açıq qapı deməkdir. Masadan duranda ekranı kilidləyin: Windows + L.',
    pal: { sky: '#8ecae0', f1: '#f2ead8', f2: '#e4d9c0', wall: '#e8573a', top: '#ffd9b8', city: '#4f94ad' },
    hacks: [['code', 2], ['pipe', 2], ['memory', 1]],
    bots: [[[6, 7], [12, 7], [12, 9], [6, 9]], [[14, 1], [18, 1], [18, 4], [14, 4]]],
    map: `
####################
#S...#....t..#....*#
#....#.tt.t..#.tt..#
#....l.tt....a.tt..#
#....#....t..#.....#
#.tt.#.1..t..#...2.#
#.tt.####l######.###
#....#.......#.....#
#....#.ttt.3.#.p...#
#..*.b.......l.....#
#....#.ttt.t.#...p.#
#p...#..*....###c###
######........#...E#
####################`
  },
  {
    name: 'Bankın seyfi', place: 'Xəzər Bankı', diff: 3, rate: .5,
    brief: 'Qara Bulud oğurladığı datanı bankın seyfində saxlayır. Pula toxunmuruq, yalnız insanların datasını geri alırıq. Robotlar ikidir, kameralar da.',
    tip: 'Bank heç vaxt telefonda SMS kodunu soruşmur. Soruşan varsa, dələduzdur: zəngi kəsin.',
    pal: { sky: '#f0c36a', f1: '#dfe7d8', f2: '#cbd8c4', wall: '#1f5a5e', top: '#f0d28a', city: '#c4913f' },
    hacks: [['caesar', 2], ['lock', 2], ['shell', 2]],
    bots: [[[1, 7], [9, 7], [9, 11], [1, 11]], [[15, 1], [20, 1], [20, 5], [15, 5]]],
    cams: [{ x: 7, y: 1, d: 45 }, { x: 11, y: 12, d: -50 }],
    map: `
######################
#S....#.......#.....*#
#.....#.s.s.s.#.ss.s.#
#.p...l.......a......#
#.....#.s.s.s.#.ss.s.#
#.....#....1..#......#
###.########.#####l###
#.........#......#...#
#.ttttt.p.#.p..p.#.2.#
#.........l......b...#
#.ttttt...#..3...#...#
#........*#......#####
#p.......p#......c..E#
######################`
  },
  {
    name: 'Buzlu data mərkəzi', place: 'Yeraltı serverlər', diff: 4, rate: .5,
    brief: 'Buludun ürəyi yerin altındadır. Dron divarın üstündən uçur, onun işıq dairəsindən uzaq durun. Çətin yerdə EMP işlədin.',
    tip: '3-2-1 qaydası: datanın 3 nüsxəsi, 2 fərqli daşıyıcıda, 1-i başqa yerdə. Ehtiyat nüsxə fidyə virusunu gücsüz edir.',
    pal: { sky: '#5fa9c4', f1: '#d5ecf2', f2: '#bcdde6', wall: '#20566e', top: '#a9e2ec', city: '#3c7f9a' },
    hacks: [['pipe', 3], ['memory', 2], ['code', 3]],
    bots: [[[1, 7], [20, 7], [20, 9], [1, 9]], [[20, 11], [12, 11]], [[15, 1], [20, 1], [20, 3], [15, 3]]],
    drones: [[[11, 14], [19, 14]]],
    map: `
######################
#S..#..*......#......#
#...#.sssssss.#.ssss.#
#...l.........a......#
#...#.sssssss.#.ssss.#
#...#........1#....2.#
#.###############b####
#....................#
#.sss.sss.ss.sss.sss.#
#.........*..........#
#.sss.sss.ss.sss.sss.#
#..........l.........#
#######c########.#####
#E......#3.......*...#
#.......#............#
######################`
  },
  {
    name: 'Teleqüllə siqnalı', place: 'Teleqüllənin zirvəsi', diff: 4, rate: .55,
    brief: 'Qüllədən bütün şəhərə saxta xəbər yayılır. Siqnalı kəsin. Dronlar üçdür və burada gizlənməyə az yer var. Tələsməyin, Kölgə.',
    tip: 'Xəbəri paylaşmazdan əvvəl ikinci mənbədə yoxlayın. Saxta xəbər tələsməyinizə güvənir.',
    pal: { sky: '#e8775a', f1: '#f7dcc0', f2: '#eccaa6', wall: '#7c2f3e', top: '#ffc79c', city: '#a9483f' },
    hacks: [['lock', 3], ['caesar', 3], ['shell', 3]],
    bots: [[[9, 11], [14, 11], [14, 7], [9, 7]]],
    drones: [[[2, 8], [14, 8]], [[9, 1], [12, 5]], [[9, 14], [17, 14]]],
    cams: [{ x: 14, y: 1, d: 45 }],
    map: `
####################
#S.....#....*#.....#
#......l.....#..1..#
#..##..#..##.l.....#
#..##..#..##.#.....#
#......#.....###a###
####l#####.###.....#
#......p.......##..#
#.*.............#..#
#..##..##..##...l..#
#..2#..##..##...#.*#
#......p........####
###b########l#######
#......#...........#
#......c....3....*.#
#E.....#...........#
####################`
  },
  {
    name: 'DİV-in nüvəsi', place: 'Süni intellektin yuvası', diff: 5, rate: .55,
    brief: 'Hər şeyin arxasında DİV adlı süni intellekt dayanır. Dörd terminal, sonuncusu üç qatlı müdafiədir. Onu söndürün və hamı azad olsun. Sizə inanıram, Kölgə.',
    tip: 'Ən güclü müdafiə bir divar deyil, bir neçə qatdır: parol, iki addımlı giriş, yeniləmələr və diqqətli insan.',
    pal: { sky: '#c93f34', f1: '#e6d3c4', f2: '#d5bca9', wall: '#26343a', top: '#ff8a5c', city: '#7d2a2a' },
    hacks: [['code', 3], ['pipe', 3], ['memory', 3], ['boss', 3]],
    bots: [[[6, 1], [13, 1], [13, 3], [6, 3]], [[15, 1], [22, 1], [22, 3], [15, 3]], [[14, 9], [14, 7], [8, 7], [8, 9]], [[16, 7], [22, 7], [22, 9], [16, 9]]],
    drones: [[[9, 14], [21, 14]]],
    cams: [{ x: 6, y: 7, d: 135 }],
    map: `
########################
#S...#........#.......*#
#....#.ss..ss.#.s.s.s..#
#....l........l........#
#....#.ss..ss.#.s.s.s..#
#....#......1.#......2.#
##.#####a###########b###
#......#.......#.......#
#.tt.t.#.ss.ss.#.ss.ss.#
#......l.......l.......#
#.tt.t.#.ss.ss.#.ss.ss.#
#*.....#.......#...3...#
#########c##########l###
#......d....s....s.....#
#..E...#..........*....#
#......#....4.s..s.....#
########################`
  }
];
MISSIONS.forEach(m => m.map = m.map.trim().split('\n'));
