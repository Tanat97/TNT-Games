/* Türmədən Qaçış — əşyalar, qeydlər, maneələr */
'use strict';
const S = { v: 1, seed: 0, f: {}, inv: [], notes: [], pos: null, t: 0, hints: 0, caught: 0, won: 0, n: 0 };
const f = k => !!S.f[k];
const $ = s => document.querySelector(s), el = (h, c) => { const d = document.createElement('div'); if (c) d.className = c; d.innerHTML = h; return d; };
const svg = (vb, h, a = '') => `<svg viewBox="${vb}" ${a}>${h}</svg>`;

/* ---------- əşyalar ---------- */
const I_ = (h) => svg('0 0 48 48', h, 'fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"');
const KEY = c => I_(`<g stroke="${c}"><circle cx="15" cy="24" r="8"/><path d="M23 24h20v7M36 24v5"/></g>`), CARD = c => I_(`<rect x="6" y="12" width="36" height="24" rx="3" fill="${c}" stroke="#1b2222"/><path d="M6 19h36" stroke="#1b2222" stroke-width="5"/><path d="M12 30h10" stroke="#1b2222"/>`);
const ITEMS = {
  qasiq: ['Qaşıq', 'Alüminium yeməkxana qaşığı. Sapı itilənib, kimsə onunla uzun müddət nəsə qaşıyıb.', I_('<ellipse cx="34" cy="14" rx="7" ry="9" transform="rotate(45 34 14)"/><path d="M28 20 8 40"/>')],
  meftil: ['Polad məftil', 'Kərpicin arxasından çıxıb. Ucu qarmaq kimi əyilib, köhnə kilidlərə girər.', I_('<path d="M8 40c10-2 6-14 14-16s8-12 14-14 6 6 1 7"/>')],
  eynek: ['Eynək', 'Köhnə, yuvarlaq eynək. Çərçivəsinə «S.» hərfi cızılıb.', I_('<circle cx="14" cy="26" r="8"/><circle cx="34" cy="26" r="8"/><path d="M22 25q2-3 4 0M6 24l-3-6M42 24l3-6"/>')],
  acar1: ['Camaşırxana açarı', () => `Açara parça yarlıq bağlanıb: «Maşın 3. ${PROG[C.wash[0]]}, ${TEMP[C.wash[1]]}°, ${SPIN[C.wash[2]]} dövr».`, KEY('#d9b34c')],
  forma: ['Nəzarətçi forması', () => `Əynimdədir, uzaqdan heç kim məni tanımaz. Döş cibindən növbə vərəqi çıxdı: «${DAYS[C.day]}, gecə növbəsi».`, I_('<path d="M17 7 6 14l4 9 5-3v21h18V20l5 3 4-9L31 7q-7 6-14 0zM24 16v16"/>')],
  et: ['Bir parça ət', 'Dondurucudan götürmüşəm. Mənim üçün deyil, amma dişi olan birinin xoşuna gələr.', I_('<path d="M10 30c-4-10 8-20 20-18s12 14 4 20-20 8-24-2z"/><circle cx="29" cy="20" r="4"/>')],
  buz: ['Buz parçası', 'Kərpic boyda buz. Ortasında açar donub qalıb, sındırsam açar da əyiləcək. Əridilməlidir.', I_('<path d="M8 16 24 8l16 8v17l-16 8-16-8zM8 16l16 8 16-8M24 24v17"/>')],
  acar2: ['Kitabxana açarı', () => `Üstündə bir söz həkk olunub: «${C.word}».`, KEY('#c98f5a')],
  uv0: ['Ultrabənövşəyi fənər', 'Batareyası yoxdur. Gövdəsinə kağız sarınıb: «Batareyanı qoca saatın qarnında gizlətdim. Yeməkxana saatı dayananda onu da dayandırdım».', I_('<path d="M6 19h20l8-6h7v22h-7l-8-6H6zM14 19v10"/>')],
  uv: ['Ultrabənövşəyi fənər', 'İşləyir. Fənər düyməsi ilə yandırıb-söndürürəm. Həkim qapının kodunu divara görünməz mürəkkəblə yazır, özü tez-tez unudur.', I_('<path d="M6 19h20l8-6h7v22h-7l-8-6H6zM14 19v10" stroke="#a48bff"/>')],
  batareya: ['Batareya', 'Qoca saatın içindən çıxıb, hələ doludur. Kiçik bir fənərə yarayar.', I_('<rect x="6" y="15" width="32" height="18" rx="3"/><path d="M38 21h5v6h-5M14 24h8M18 20v8M28 24h5"/>')],
  yuxu: ['Yuxu dərmanı', 'Qatı məhlul. Etiketdə yazılıb: «Bir fincana düz 4 ml. Azı təsir etmir, çoxu təhlükəlidir».', I_('<path d="M19 6h10v8l6 8v20H13V22l6-8zM13 28h22"/>')],
  doza: ['4 ml yuxu dərmanı', 'Düz ölçülmüş doza. Dadı yoxdur, tünd çayda heç bilinməz.', I_('<path d="M17 6h14M20 6v28q4 8 8 0V6M20 24h8"/>')],
  kart: ['Sarı kart', 'Nəzarət rəisinin keçid kartı. B blokunda sarı oxuyucusu olan qapıları açır.', CARD('#e2b12f')],
  acar3: ['Direktorun açar surəti', 'Hələ istidir, qırıntısı üstündədir. Kabinetin qapısını açmalıdır.', KEY('#c9d0ce')],
  lent: ['Şəffaf lent', 'Yapışqanlı lent. Toz, kağız, hətta barmaq izi də götürür.', I_('<circle cx="22" cy="24" r="15"/><circle cx="22" cy="24" r="6"/><path d="M22 39h20v-6"/>')],
  acar4: ['Arxiv açarı', 'Seyfdən çıxıb. Yarlığında «Arxiv» yazılıb.', KEY('#8fb7a0')],
  plan: ['Ana qapının planı', () => `Direktorun əl yazısı: «Qollar bu sıra ilə çəkilir: ${C.lev.map(k => COLS[k][0].toLocaleLowerCase('az')).join(', ')}. Əvvəl barmaq izi!»`, I_('<path d="M6 10l12-4 12 4 12-4v32l-12 4-12-4-12 4zM18 6v32M30 10v32"/>')],
  iz: ['Barmaq izi', 'Lentin üstündə direktorun aydın barmaq izi var.', I_('<path d="M12 38c-4-20 2-28 12-28s16 8 12 28M18 40c-3-16 0-23 6-23s9 7 6 23M24 24v17"/>')],
  qovluq: ['Mənim işim', () => `Əsl oğrunun etirafı burada imiş, direktor onu gizlədib. Sonuncu səhifədə qeyd: «Həyət qapısının kodu gecələr ${(C.freq / 10).toFixed(1).replace('.', ',')} MHz-də ötürülür».`, I_('<path d="M5 12h14l4 5h20v22H5zM13 27h20M13 33h12"/>')],
  qayci: ['Metal qayçısı', 'Uzun saplı, ağır qayçı. Zənciri kağız kimi kəsir.', I_('<path d="M10 42 27 20M38 42 21 20M21 20c-4-6-4-10 0-14l3 8 3-8c4 4 4 8 0 14z"/>')]
};
const has = k => S.inv.includes(k), itemText = k => typeof ITEMS[k][1] === 'function' ? ITEMS[k][1]() : ITEMS[k][1];
function give(...ks) { ks.forEach((k, i) => { if (has(k)) return; S.inv.push(k); setTimeout(() => toast(k), i * 900); }); sfx('item'); save(); }
const take = (...ks) => { S.inv = S.inv.filter(k => !ks.includes(k)); };
function set(...ks) { ks.forEach(k => S.f[k] = 1); syncWorld(); save(); }

/* ---------- qeydlər ---------- */
const NOTES = {
  nomre: ['Mənim nömrəm', () => `<div class="big">№ ${C.num}</div><p>Kameramın qapısında yazılıb. Burada adım yoxdur, yalnız bu rəqəmlər var.</p>`],
  mektub: ['Kərpicin arxasındakı məktub', () => '<p class="hand">Qardaş, bu məktubu tapmısansa, qaşıq da səndədir.<br>Duş otağının kodunu divarda cızıq-cızıq saxladım, yuxarıdan aşağı oxu.<br>Güzgü yalnız buğda danışır.<br>Qonşu kameradakı Səməd kişiyə hörmət elə, o bu divarları hamıdan yaxşı tanıyır.<br>Dəhlizdə gəzən nəzarətçiyə görünmə.</p>'],
  cizgi: ['Divardakı cızıqlar', () => '<canvas width="512" height="512" class="chalk" data-draw="tally"></canvas>'],
  guzgu: ['Güzgüdəki yazı', () => `<div class="fog">${[...C.mirror].join(' ')}</div><p>Yanında balaca şkaf şəkli çəkilib.</p>`],
  cedvel: ['Növbə parolları', () => `<table>${DAYS.map((d, i) => `<tr><td>${d}</td><th>${C.words[i]}</th></tr>`).join('')}</table>`],
  menyu: ['Aşpazın qeydi', () => '<p class="hand">1-ci masadan başlayaraq, sıra ilə payla!</p><p>Mətbəx pəncərəsinin yanında dörd rəngli düymə var.</p>'],
  saat: ['Yeməkxana saatı', () => '<canvas width="256" height="256" data-draw="clock"></canvas><p>Əqrəblər tərpənmir, saat çoxdan dayanıb.</p>'],
  uv: ['Gizli yazı', () => `<div class="fog uv">${[...C.uv].join(' ')}</div><p>Yanında «tibb» sözü və ox işarəsi var.</p>`],
  goz: ['Göz cədvəli', () => `<div class="eye">${C.chart.map((r, i) => `<div style="font-size:${[54, 42, 34, 29, 25, 22, 19][i]}px"><i>${i + 1}</i>${r.join(' ')}</div>`).join('')}</div>`],
  resept: ['Resept', () => `<p class="hand">Şkaf: ${C.row}</p><p>Həkimin yazısıdır. Qalan yerləri oxumaq mümkün deyil.</p>`],
  acar: ['Direktor açarının sxemi', () => `${svg('0 0 420 140', `<g>${keySvg(C.key)}</g>${C.key.map((c, i) => `<text x="${134 + i * 54}" y="132" text-anchor="middle" font-size="24" font-weight="700" fill="#8b2b22">${c}</text>`).join('')}`, 'class="keyv"')}<p>Dişlərin dərinliyi soldan sağa rəqəmlərlə yazılıb.</p>`],
  dezgah: ['Dəzgahın lövhəsi', () => `<div class="big">${C.amp} A</div><p>Açar dəzgahı düz bu qədər cərəyan tələb edir.</p>`],
  teqvim: ['Emalatxana təqvimi', () => `<div class="big">${C.bday[0]} ${MONTHS[C.bday[1] - 1]} 19${C.bday[2]}</div><p>«Direktorun ad günü» qırmızı qələmlə dairəyə alınıb. Yəqin bu tarixi çox sevir.</p>`],
  qayda: ['Arxiv qaydası', () => '<p class="hand">Məhbus nömrəsinin rəqəmlərini topla, cəm siyirtmənin nömrəsidir.</p>'],
  morze: ['Morze: rəqəmlər', () => `<div class="morse">${MORSE.map((m, i) => `<div><b>${i}</b><span>${m.replace(/\./g, '●').replace(/-/g, '▬')}</span></div>`).join('')}</div>`],
  lent: ['Radio yazısı', () => `<div class="tape">${[...C.morse].map(c => `<span>${MORSE[c].replace(/\./g, '●').replace(/-/g, '▬')}</span>`).join('')}</div><p>Həyət qapısının kodu, dörd işarə qrupu.</p>`],
  tablo: ['Hesab tablosu', () => `<div class="big led">${C.score[0]} : ${C.score[1]}</div><p>A blok və B blok. Tablonu heç kim söndürmür.</p>`]
};
[0, 1, 2, 3].forEach(i => NOTES['masa' + i] = [`${i + 1} nömrəli masa`, () => `<div class="plate" style="--c:${COLS[C.trays[i]][1]}"></div><p>${COLS[C.trays[i]][0]} boşqab.</p>`]);
function keySvg(cuts, col = '#3b4a48') { let d = 'M98 28H380L392 40L380 56'; cuts.slice().reverse().forEach((c, i) => { const a = 360 - i * 54 + 20, y = 56 + (5 - c) * 9; d += `L${a - 20} ${y}H${a - 54}`; }); return `<path fill="${col}" d="${d}L86 56V28Z"/><circle cx="50" cy="40" r="28" fill="none" stroke="${col}" stroke-width="16"/>`; }
function paint(root) { root.querySelectorAll('canvas[data-draw]').forEach(c => { const x = c.getContext('2d'); c.dataset.draw === 'tally' ? drawTally(x, 512, 512, C.tally) : drawClock(x, 256, C.clock[0], C.clock[1]); }); }
function note(id, i) { const k = i === undefined ? id : id + i, n = NOTES[k]; if (!S.notes.includes(k)) { S.notes.push(k); save(); } sfx('paper'); const u = ui(n[0], n[1](), { cls: 'doc' }); paint(u); }
const learn = k => { if (!S.notes.includes(k)) S.notes.push(k); };

/* ---------- maneələrin pəncərələri ---------- */
/* Hərflər və rəqəmlər üçün təkərli kilid */
function wheels(title, sets, start, check, intro, ok) {
  const v = start.slice(), u = ui(title, `<p>${intro}</p><div class="wheels">${sets.map((s, i) => `<div><button data-u="${i}" aria-label="${i + 1}-ci təkər, irəli">▲</button><b></b><button data-d="${i}" aria-label="${i + 1}-ci təkər, geri">▼</button></div>`).join('')}</div><button class="go">Aç</button>`);
  const dr = () => u.querySelectorAll('.wheels b').forEach((b, i) => b.textContent = sets[i][v[i]]); dr();
  u.onclick = e => { const a = e.target.dataset; if (a.u || a.d) { const i = +(a.u || a.d), n = sets[i].length; v[i] = (v[i] + (a.u ? 1 : n - 1)) % n; sfx('tick'); dr(); } if (e.target.className === 'go') check(v.map((x, i) => sets[i][x])) ? win(ok) : bad(u); };
}
const DG = [...'0123456789'];
function win(cb, wait = 350) { sfx('ok'); const u = $('#ui .card'); if (u) u.classList.add('good'); lockUi = true; setTimeout(() => { lockUi = false; closeUI(); cb(); }, wait); }
function bad(u, msg) { sfx('bad'); u.classList.remove('shake'); void u.offsetWidth; u.classList.add('shake'); if (msg) { const m = u.querySelector('.msg'); if (m) m.textContent = msg; } }
function keypad(title, code, ok, intro = 'Dörd rəqəmli kod') {
  let v = ''; const u = ui(title, `<p>${intro}</p><div class="lcd" aria-live="polite"></div><div class="keys">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button data-k="${n}">${n}</button>`).join('')}<button data-k="x" aria-label="Sil">⌫</button><button data-k="0">0</button><button data-k="ok" class="yes">Aç</button></div>`);
  const dr = () => u.querySelector('.lcd').textContent = v.padEnd(code.length, '–').split('').join(' '); dr();
  const press = k => { if (lockUi) return; if (k === 'x') v = v.slice(0, -1); else if (k === 'ok') { if (v === code) return win(ok); v = ''; dr(); return bad(u); } else if (v.length < code.length) v += k; sfx('beep'); dr(); };
  u.onclick = e => { const k = e.target.dataset.k; if (k) press(k); }; u.key = e => { if (/^\d$/.test(e.key)) press(e.key); else if (e.key === 'Backspace') press('x'); else if (e.key === 'Enter') { e.preventDefault(); press('ok'); } };
}
function talk(who, text, opts) { const u = ui(who, `<p class="say">${text}</p><div class="opts">${opts.map((o, i) => `<button data-i="${i}">${o[0]}</button>`).join('')}</div>`, { cls: 'talk' }); u.onclick = e => { const i = e.target.dataset.i; if (i === undefined) return; closeUI(); if (opts[i][1]) opts[i][1](); }; }

const A = {
  dosek() { set('spoon'); give('qasiq'); sfx('cloth'); },
  kerpic() {
    if (!has('qasiq')) return say('Kərpicin ətrafındakı suvaq ovulur, dırnaqla qaşımaq isə olmur. İti bir şey lazımdır.');
    let p = 0, noise = 0; const u = ui('Laxlayan kərpic', '<p>Qaşıqla suvağı qaşıyın. Çox tələssəniz, səsə nəzarətçi oyanacaq.</p><label>Suvaq</label><div class="bar"><i></i></div><label>Səs</label><div class="bar red"><i></i></div><button class="go big">Qaşı</button><p class="msg"></p>'), [a, b] = u.querySelectorAll('.bar i');
    u.tick = dt => { noise = Math.max(0, noise - dt * 34); a.style.width = p + '%'; b.style.width = noise + '%'; };
    u.querySelector('.go').onclick = () => { if (lockUi) return; p += 9; noise += 21; sfx('scrape'); if (noise >= 100) { p = Math.max(0, p - 45); noise = 50; return bad(u, 'Dəhlizdə addım səsi! Bir az gözləyin.'); } if (p >= 100) win(() => { set('brick'); give('meftil'); learn('mektub'); setTimeout(() => note('mektub'), 60); }); };
  },
  kamera() {
    if (!has('meftil')) return say('Köhnə, mexaniki kilid. Nazik və möhkəm bir məftil olsaydı, aça bilərdim.');
    let n = 0, x = 0, d = 1, z = 30; const W = [26, 22, 19, 16], u = ui('Kamera kilidi', `<p>Nişan yaşıl hissəyə çatanda sancağı qaldırın.</p><div class="pins">${'<i></i>'.repeat(4)}</div><div class="track"><s></s><em></em></div><button class="go big">Qaldır</button>`), zn = u.querySelector('s'), mk = u.querySelector('em');
    const dr = () => { u.querySelectorAll('.pins i').forEach((p, i) => p.classList.toggle('on', i < n)); z = 6 + Math.random() * (88 - W[Math.min(3, n)]); zn.style.left = z + '%'; zn.style.width = W[Math.min(3, n)] + '%'; }; dr();
    u.tick = dt => { x += d * dt * (52 + n * 13); if (x > 100) { x = 100; d = -1; } if (x < 0) { x = 0; d = 1; } mk.style.left = x + '%'; };
    u.querySelector('.go').onclick = () => { if (lockUi) return; if (x >= z - 1 && x <= z + W[n] + 1) { n++; sfx('click'); if (n > 3) { u.querySelectorAll('.pins i').forEach(p => p.classList.add('on')); win(() => { take('qasiq', 'meftil'); set('cell'); sfx('door'); }); } else dr(); } else { n = Math.max(0, n - 1); bad(u); dr(); } };
  },
  dusKod() { keypad('Duş otağı', C.tally, () => { set('shower'); sfx('door'); }); },
  klapan() {
    const g = C.valve.slice(), N = ['İsti su', 'Soyuq su', 'Buxar']; if (g.every(v => v === 3)) g[0] = 1;
    /* hər klapan özünü və qonşusunu artırır: həll olunan vəziyyətə salırıq */
    if ((g[0] + g[1] + g[2] - 9) % 2) g[2] = (g[2] + 1) % 6; if (g.every(v => v === 3)) g[0] = 5;
    const u = ui('Su klapanları', `<p>Üç əqrəb də yaşıl hissədə dayanmalıdır. Hər klapan yanındakına da təsir edir.</p><div class="gauges">${N.map((n, i) => `<div>${svg('0 0 100 70', `<path d="M10 60A40 40 0 0 1 90 60" fill="none" stroke="#7d8683" stroke-width="9"/><path d="M50 20A40 40 0 0 1 ${50 + 40 * Math.sin(.42)} ${60 - 40 * Math.cos(.42)}" transform="rotate(${18 - 12} 50 60)" fill="none" stroke="#5fae6e" stroke-width="9"/><path class="nd" d="M50 60V24" stroke="#c8372d" stroke-width="4" stroke-linecap="round"/><circle cx="50" cy="60" r="6" fill="#1b2222"/>`)}<span>${n}</span><button data-i="${i}">Çevir</button></div>`).join('')}</div>`);
    const dr = () => u.querySelectorAll('.nd').forEach((n, i) => n.setAttribute('transform', `rotate(${(g[i] - 2.5) * 36} 50 60)`)); dr();
    u.onclick = e => { const i = e.target.dataset.i; if (i === undefined || lockUi) return; g[i] = (g[i] + 1) % 6; g[(+i + 1) % 3] = (g[(+i + 1) % 3] + 1) % 6; sfx('valve'); dr(); if (g.every(v => v === 3)) win(() => { set('steam'); sfx('steam'); say('İsti su gəldi, otaq buğla doldu.'); }, 700); };
  },
  skaf() { wheels('Şkafın kilidi', [DG, DG, DG], [0, 0, 0], v => v.join('') === C.mirror, 'Üç təkərli asma kilid.', () => { set('locker'); give('eynek'); }); },
  samed() {
    if (f('samed')) return talk('Səməd', 'Eynək üçün sağ ol, oğul. Mən buranın hər daşını tanıyıram. Tələsmə, gördüyünü yadda saxla: bir qapının açarı həmişə başqa qapının arxasındadır.', [['Sağ olun, Səməd kişi']]);
    if (has('eynek')) return talk('Səməd', 'Eynəyim! Bir ildir dünyanı duman içində görürəm. Al, bu da camaşırxananın açarı. Orada işləyəndə özümə saxlamışdım. Yarlığını da oxu, itirmə.', [['Açarı götür', () => { take('eynek'); set('samed'); give('acar1'); }]]);
    talk('Səməd', 'Kimsən? Yaxın gəl, səni görmürəm. Eynəyimi duş otağında, şkafda bağlayıblar. Onu gətirsən, borclu qalmaram.', [['Tapmağa çalışaram']]);
  },
  camasQ() { if (!has('acar1')) return say('Camaşırxana bağlıdır. Adi açar lazımdır.'); set('laundry'); sfx('door'); },
  masin() {
    const v = [0, 0, 0], O = [PROG, TEMP.map(t => t + '°'), SPIN], u = ui('3 nömrəli maşın', `<p>İçində nəzarətçi forması var, qapağı isə proqram bitməyincə açılmır.</p><div class="dials">${['Parça', 'İstilik', 'Dövr'].map((n, i) => `<div><span>${n}</span><button data-i="${i}"></button></div>`).join('')}</div><button class="go">İşə sal</button><p class="msg"></p>`);
    const dr = () => u.querySelectorAll('.dials button').forEach((b, i) => b.textContent = O[i][v[i]]); dr();
    u.onclick = e => { if (lockUi) return; const i = e.target.dataset.i; if (i !== undefined) { v[i] = (v[i] + 1) % O[i].length; sfx('tick'); dr(); } if (e.target.className === 'go') v.every((x, i) => x === C.wash[i]) ? (sfx('steam'), win(() => { take('acar1'); set('uniform'); give('forma'); }, 900)) : bad(u, 'Maşın bir dəfə cingildədi və dayandı. Proqram səhvdir.'); };
  },
  parol() {
    const o = C.words.map((w, i) => [w, () => i === C.day ? (set('pass'), sfx('door'), say('Nəzarətçi: «Düzdür. Keç, yeməkxana açıqdır».')) : (S.caught++, fade('Nəzarətçi: «Parolu bilmirsən? Get, növbəni öyrən».', () => put(3, 5, 0)))]);
    talk('Nəzarətçi', 'Dayan. Səni bu növbədə görməmişəm. Bu gecənin parolu nədir?', [...o, ['Bir azdan gələrəm']]);
  },
  jaluz() { colorSeq('Mətbəx pəncərəsi', 'Düymələri düzgün sıra ilə basın.', C.trays, () => { set('shutter'); sfx('door'); }); },
  qaz() { pipes(() => { set('gas'); sfx('steam'); say('Qaz sobaya çatdı, göy alov yandı.'); }); },
  dondur() { set('ice'); give('buz', 'et'); },
  soba() { if (!has('buz')) return say(f('gas') ? 'Alov yanır. Üstünə qoymağa bir şey yoxdur.' : 'Qaz sobasıdır, alov yoxdur. Qaz gəlmir.'); if (!f('gas')) return say('Buzu burada əritmək olar, amma qaz gəlmir. Borulara baxmaq lazımdır.'); fade('Buz qazanda yavaş-yavaş əriyir…', () => { take('buz'); set('melt'); give('acar2'); }); sfx('steam'); },
  kitabQ() { if (!has('acar2')) return say('Kitabxana. Taxta qapı, kiçik mis kilid.'); set('library'); sfx('door'); },
  kitab() {
    let v = ''; const w = C.word, u = ui('Hərfli kitablar', `<p>Səkkiz kitab, səkkiz hərf. Bəziləri azca çölə çəkilir.</p><div class="lcd"></div><div class="books">${C.books.map((l, i) => `<button data-l="${l}" style="--c:${['#7b2d26', '#2f4a5c', '#445a3a', '#8b6a34'][i % 4]}">${l}</button>`).join('')}</div>`), dr = () => u.querySelector('.lcd').textContent = v.padEnd(w.length, '–').split('').join(' '); dr();
    u.onclick = e => { const l = e.target.dataset.l; if (!l || lockUi || e.target.classList.contains('out')) return; v += l; sfx('tick'); e.target.classList.add('out'); dr(); if (v.length === w.length) { if (v === w) win(() => { set('books'); take('acar2'); if (has('batareya')) { take('batareya'); give('uv'); say('Batareya fənərə düz gəldi.'); } else give('uv0'); }); else { v = ''; bad(u); setTimeout(() => { u.querySelectorAll('.out').forEach(b => b.classList.remove('out')); dr(); }, 300); } } };
  },
  saat() {
    let h = 12, m = 0; const u = ui('Qoca saat', '<p>Saat işləmir, amma əqrəbləri əllə çevirmək olur. Aşağıda balaca qapısı var.</p><canvas width="256" height="256"></canvas><div class="row"><button data-a="h">Saat +1</button><button data-a="m">Dəqiqə +5</button></div><button class="go">Kəfkiri çək</button>'), x = u.querySelector('canvas').getContext('2d'), dr = () => { x.clearRect(0, 0, 256, 256); drawClock(x, 256, h, m); }; dr();
    u.onclick = e => { const a = e.target.dataset.a; if (a === 'h') h = h % 12 + 1; if (a === 'm') m = (m + 5) % 60; if (a) { sfx('tick'); dr(); } if (e.target.className === 'go' && !lockUi) h === C.clock[0] && m === C.clock[1] ? win(() => { set('clock'); if (has('uv0')) { take('uv0'); give('uv'); say('Batareya fənərə düz gəldi.'); } else give('batareya'); }) : bad(u); };
  },
  tibbKod() { keypad('Tibb otağı', C.uv, () => { set('infirm'); sfx('door'); }); },
  derman() { wheels('Dərman şkafı', [LET, LET, LET, LET], [0, 0, 0, 0], v => v.join('') === C.chart[C.row - 1].join(''), 'Dörd hərfli kilid.', () => { set('cab'); give('yuxu'); }); },
  olcu() {
    if (!has('yuxu')) return say('İki ölçü qabı: 5 ml və 3 ml. Ölçməyə hələ heç nə yoxdur.');
    let a = 0, b = 0; const u = ui('Ölçü qabları', '<p>Lazım olan doza etiketdə yazılıb. Böyük qabda qalmalıdır.</p><div class="jugs"><div><div class="jug" style="height:150px"><i></i></div><b></b></div><div><div class="jug" style="height:90px"><i></i></div><b></b></div></div><div class="row"><button data-a="fa">5-liyi doldur</button><button data-a="fb">3-lüyü doldur</button><button data-a="ab">5 → 3 tök</button><button data-a="ba">3 → 5 tök</button><button data-a="ea">5-liyi boşalt</button><button data-a="eb">3-lüyü boşalt</button></div><button class="go">Dozanı götür</button><p class="msg"></p>');
    const dr = () => { const j = u.querySelectorAll('.jug i'), t = u.querySelectorAll('.jugs b'); j[0].style.height = a / 5 * 100 + '%'; j[1].style.height = b / 3 * 100 + '%'; t[0].textContent = a + ' / 5 ml'; t[1].textContent = b + ' / 3 ml'; }; dr();
    u.onclick = e => { if (lockUi) return; const k = e.target.dataset.a; if (k) { if (k === 'fa') a = 5; if (k === 'fb') b = 3; if (k === 'ea') a = 0; if (k === 'eb') b = 0; if (k === 'ab') { const q = Math.min(a, 3 - b); a -= q; b += q; } if (k === 'ba') { const q = Math.min(b, 5 - a); b -= q; a += q; } sfx('pour'); dr(); } if (e.target.className === 'go') a === 4 ? win(() => { take('yuxu'); set('dose'); give('doza'); }) : bad(u, `Böyük qabda ${a} ml var, bu doza deyil.`); };
  },
  termos() { if (!has('doza')) return say('Nəzarət postuna aparılacaq tünd çay. Hər gecə növbətçi bundan içir.'); take('doza'); set('tea'); sfx('pour'); fade('Çay postdakı növbətçiyə aparıldı. Az sonra qapının arxasından xorultu eşidildi…', () => { sfx('door'); }); },
  postQ() { say(has('doza') ? 'İçəridə növbətçi oyaqdır. Onun çayı isə hələ buradadır, arabanın üstündə.' : 'Qapı içəridən açılır, növbətçi isə oyaqdır. Arabadakı çay ona gedəcək.'); },
  kart() {
    let p = 0, t = 0, hold = false, st = 0, nx = 1.6; const u = ui('Yatan nəzarətçi', '<p>Kartı kəmərindən yavaşca çəkin. Tərpənəndə dərhal buraxın.</p><div class="sleep">Yatır</div><div class="bar"><i></i></div><button class="go big">Basıb saxla</button><p class="msg"></p>'), s = u.querySelector('.sleep'), g = u.querySelector('.go');
    const dn = e => { hold = true; if (e.pointerId !== undefined) try { g.setPointerCapture(e.pointerId); } catch (_) {} }, up = () => hold = false; g.onpointerdown = dn; g.onpointerup = g.onpointercancel = g.onlostpointercapture = up; g.oncontextmenu = e => e.preventDefault(); u.key = e => { if (e.code === 'Space' || e.key === 'Enter') { e.preventDefault(); hold = true; } }; u.keyup = up;
    u.tick = dt => { if (lockUi) return; t += dt; if (st === 0 && t > nx) { st = 1; t = 0; s.textContent = 'Nəfəsi dəyişir…'; s.className = 'sleep warn'; } else if (st === 1 && t > .75) { st = 2; t = 0; s.textContent = 'Tərpənir!'; s.className = 'sleep hot'; } else if (st === 2 && t > 1.1) { st = 0; t = 0; nx = 1.1 + Math.random() * 1.6; s.textContent = 'Yatır'; s.className = 'sleep'; }
      if (hold) { p += dt * 21; if (st === 2) { p = Math.max(0, p - 40); hold = false; bad(u, 'Əlini kəmərinə atdı, sonra yenə yatdı.'); } } u.querySelector('.bar i').style.width = Math.min(100, p) + '%'; if (p >= 100) win(() => { set('card'); give('kart'); }); };
  },
  lazer() {
    let m = C.lights; const u = ui('Lazer lövhəsi', `<p>Bütün lampalar sönməlidir. Hər düymə qonşularını da dəyişir.</p><div class="lights">${Array.from({ length: 9 }, (_, i) => `<button data-i="${i}" aria-label="Lampa ${i + 1}"></button>`).join('')}</div><button class="ghost" data-r="1">Əvvəlki vəziyyət</button>`), dr = () => u.querySelectorAll('.lights button').forEach((b, i) => { b.classList.toggle('on', m >> i & 1); b.setAttribute('aria-pressed', !!(m >> i & 1)); }); dr();
    u.onclick = e => { if (lockUi) return; const d = e.target.dataset; if (d.r) { m = C.lights; dr(); } if (d.i === undefined) return; m ^= lightMask(+d.i); sfx('click'); dr(); if (!m) win(() => { set('lasers'); sfx('power'); say('B blokundakı lazerlər söndü.'); }); };
  },
  postbQ() { set('postb'); sfx('door'); },
  elektrikQ() { if (!has('kart')) return say('Sarı kart oxuyucusu var.'); set('elec'); sfx('beep'); sfx('door'); },
  emalQ() { if (!has('kart')) return say('Sarı kart oxuyucusu var.'); set('work'); sfx('beep'); sfx('door'); },
  qoruyucu() {
    const on = new Set(), u = ui('Elektrik lövhəsi', `<p>Emalatxana xəttində üç yuva boşdur. Qoruyucuların cəmi dəzgahın tələb etdiyi cərəyana bərabər olmalıdır.</p><div class="lcd"></div><div class="fuses">${C.fuses.map(a => `<button data-a="${a}">${a} A</button>`).join('')}</div><button class="go">Qoş</button><p class="msg"></p>`);
    const sum = () => [...on].reduce((a, b) => a + b, 0), dr = () => { u.querySelector('.lcd').textContent = sum() + ' A'; u.querySelectorAll('.fuses button').forEach(b => { b.classList.toggle('on', on.has(+b.dataset.a)); b.setAttribute('aria-pressed', on.has(+b.dataset.a)); }); }; dr();
    u.onclick = e => { if (lockUi) return; const a = +e.target.dataset.a; if (a) { on.has(a) ? on.delete(a) : on.size < 3 ? on.add(a) : bad(u, 'Cəmi üç yuva var.'); sfx('click'); dr(); } if (e.target.className === 'go') on.size === 3 && sum() === C.amp ? win(() => { set('fuses'); sfx('power'); say('Divarın o biri tərəfində dəzgah uğuldadı.'); }) : bad(u, on.size < 3 ? 'Üç yuvanın hamısı dolmalıdır.' : 'Qığılcım çıxdı, xətt açıldı. Cərəyan düz gəlmir.'); };
  },
  dezgah() {
    if (!f('fuses')) { learn('dezgah'); save(); return say(`Açar dəzgahı işləmir, cərəyan gəlmir. Lövhəsində «${C.amp} A» yazılıb. Elektrik otağı yaxındadır.`); }
    const v = [3, 3, 3, 3, 3], u = ui('Açar dəzgahı', `<p>Açar pəstahı yerindədir. Hər dişin dərinliyini seçin.</p>${svg('0 0 420 110', '', 'class="keyv"')}<div class="wheels sm">${v.map((_, i) => `<div><button data-u="${i}" aria-label="${i + 1}-ci diş, artır">▲</button><b></b><button data-d="${i}" aria-label="${i + 1}-ci diş, azalt">▼</button></div>`).join('')}</div><button class="go">Kəs</button><p class="msg"></p>`);
    const dr = () => { u.querySelector('.keyv').innerHTML = keySvg(v, '#c9d0ce'); u.querySelectorAll('.wheels b').forEach((b, i) => b.textContent = v[i]); }; dr();
    u.onclick = e => { if (lockUi) return; const d = e.target.dataset; if (d.u) v[d.u] = v[d.u] % 5 + 1; if (d.d) v[d.d] = (v[d.d] + 3) % 5 + 1; if (d.u || d.d) { sfx('tick'); dr(); } if (e.target.className === 'go') { sfx('scrape'); v.join() === C.key.join() ? win(() => { set('key'); give('acar3'); }, 700) : bad(u, 'Kəsildi, amma dişləri sxemə uyğun deyil. Pəstahı dəyişdim.'); } };
  },
  lent() { set('tape'); give('lent'); },
  direktorQ() { if (!has('acar3')) return say('Direktorun kabineti. Kilidin açar sxemini harasa asmalıdırlar, surətini çıxarmaq olar.'); take('acar3'); set('office'); sfx('door'); },
  portret(e) { portSeq.push(e); sfx('click'); const i = portSeq.length - 1; if (portSeq[i] !== i) { portSeq = e === 0 ? [0] : []; if (e !== 0) sfx('bad'); return say(e === 0 ? 'Çərçivə çıqqıldadı.' : 'Çərçivələr geri qayıtdı. Sıra düz deyil.'); } if (i === 4) { portSeq = []; set('port'); sfx('door'); return say('Dəniz mənzərəsi yana sürüşdü, arxasından seyf çıxdı.'); } say('Çərçivə içəri girdi və çıqqıldadı.'); },
  stekan() { if (!has('lent')) return say('Direktorun stəkanı. Üstündə aydın barmaq izi var, götürməyə yapışqanlı bir şey lazımdır.'); take('lent'); set('print'); give('iz'); },
  seyf() {
    let v = 0, k = 0; const q = [], T = [C.bday[0], C.bday[1], C.bday[2]], u = ui('Seyf', `<p>Üç ədədli kombinasiya. Diski çevirin və hər ədədi təsdiqləyin.</p><div class="lcd"></div><div class="dial">${svg('0 0 200 200', `<circle cx="100" cy="100" r="92" fill="#2a3132"/><g class="dg">${Array.from({ length: 60 }, (_, i) => `<path d="M100 ${i % 5 ? 18 : 14}V26" stroke="#e8e3d0" stroke-width="${i % 5 ? 1 : 2.4}" transform="rotate(${i * 6} 100 100)"/>${i % 10 ? '' : `<text x="100" y="42" text-anchor="middle" fill="#e8e3d0" font-size="14" transform="rotate(${i * 6} 100 100)">${i}</text>`}`).join('')}<circle cx="100" cy="100" r="44" fill="#9aa3a1"/><path d="M100 62v76M62 100h76" stroke="#6a7371" stroke-width="9" stroke-linecap="round"/></g><path d="M100 14l-8-14h16z" fill="#e2b12f"/>`)}</div><div class="row four"><button data-n="-5">−5</button><button data-n="-1">−1</button><button data-n="1">+1</button><button data-n="5">+5</button></div><button class="go">Ədədi təsdiqlə</button>`);
    const dr = () => { u.querySelector('.dg').style.transform = `rotate(${-v * 6}deg)`; u.querySelector('.lcd').textContent = [0, 1, 2].map(i => i < q.length ? pad2(q[i]) : i === q.length ? pad2(((v % 60) + 60) % 60) : '––').join(' · '); }; dr();
    u.onclick = e => { if (lockUi) return; const n = +e.target.dataset.n; if (n) { v += n; sfx('tick'); dr(); } if (e.target.className === 'go') { q.push(((v % 60) + 60) % 60); sfx('click'); if (q.length < 3) return dr(); if (q.join() === T.join()) win(() => { set('safe'); give('acar4', 'plan'); }); else { q.length = 0; dr(); bad(u); } } };
    const D = u.querySelector('.dial'); let la = null; const ang = e => { const r = D.getBoundingClientRect(); return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2); };
    D.onpointerdown = e => { la = ang(e); k = 0; try { D.setPointerCapture(e.pointerId); } catch (_) {} }; D.onpointermove = e => { if (la === null || lockUi) return; let a = ang(e), dA = a - la; if (dA > Math.PI) dA -= TAU; if (dA < -Math.PI) dA += TAU; la = a; k -= dA / TAU * 60; const s = Math.trunc(k); if (s) { v += s; k -= s; sfx('tick'); dr(); } }; D.onpointerup = D.onpointercancel = () => la = null;
  },
  arxivQ() { if (!has('acar4')) return say('Arxiv. Bütün qovluqlar buradadır, mənimki də. Qapı bağlıdır.'); take('acar4'); set('archive'); sfx('door'); },
  arxiv() { const u = ui('Qovluq siyirtmələri', `<p>İyirmi dörd siyirtmə. Birində mənim işim var.</p><div class="drawers">${Array.from({ length: 24 }, (_, i) => `<button data-n="${i + 1}">${i + 1}</button>`).join('')}</div><p class="msg"></p>`); u.onclick = e => { const n = +e.target.dataset.n; if (!n || lockUi) return; if (n === C.sum) win(() => { set('file'); give('qovluq'); learn('nomre'); }); else { e.target.disabled = true; bad(u, 'Bu siyirtmədə başqalarının işləri var.'); } }; },
  radio() {
    if (!f('file')) return say('Köhnə radio xışıldayır. Tezliyi bilməyəndə dinləməyin mənası yoxdur.');
    let v = f('radio') ? C.freq : 980, seq = [], t = 0, si = 0, on = false, okd = f('radio'); const u = ui('Radio', '<p>Tezliyi seçin və siqnalı dinləyin.</p><div class="lcd"></div><input type="range" min="880" max="1080" step="1" aria-label="Tezlik"><div class="row"><button data-n="-1">−0,1</button><button data-n="1">+0,1</button></div><canvas width="480" height="90" class="wave"></canvas><div class="tape live"></div><p class="msg"></p>'), r = u.querySelector('input'), cv = u.querySelector('.wave').getContext('2d'), tp = u.querySelector('.tape');
    [...C.morse].forEach(c => { [...MORSE[c]].forEach(x => seq.push([x, x === '.' ? .16 : .48], [' ', .16])); seq.push(['/', .65]); }); seq.push(['#', 1.6]); let out = '', w = 0;
    const dr = () => { r.value = v; u.querySelector('.lcd').textContent = (v / 10).toFixed(1).replace('.', ',') + ' MHz'; }; dr(); r.oninput = () => { v = +r.value; si = t = 0; seq.forEach(s => s.done = 0); out = ''; tp.innerHTML = ''; dr(); };
    u.onclick = e => { const n = +e.target.dataset.n; if (n) { v = clamp(v + n, 880, 1080); si = t = 0; seq.forEach(s => s.done = 0); out = ''; tp.innerHTML = ''; dr(); } };
    u.tick = dt => { w += dt; const hit = v === C.freq, near = Math.max(0, 1 - Math.abs(v - C.freq) / 12); on = false; if (hit) { t += dt; const s = seq[si]; on = s[0] === '.' || s[0] === '-'; if (!s.done) { s.done = 1; if (on) { sfx('morse', s[1]); out += s[0] === '.' ? '●' : '▬'; } if (s[0] === '/') out += ' '; tp.innerHTML = out.trim().split(' ').map(x => `<span>${x}</span>`).join(''); } if (t > s[1]) { t = 0; s.done = 0; si++; if (si >= seq.length) { si = 0; out = ''; if (!okd) { okd = true; learn('lent'); set('radio'); u.querySelector('.msg').textContent = 'Siqnal təkrarlanır. Dəftərə yazdım.'; } } } }
      cv.fillStyle = '#0f1c1a'; cv.fillRect(0, 0, 480, 90); cv.strokeStyle = hit ? '#7df0b4' : '#c9b06a'; cv.lineWidth = 2; cv.beginPath(); for (let x = 0; x <= 480; x += 4) { const n = (Math.random() - .5) * (hit ? 6 : 52 - near * 34), y = 45 + n + (hit ? (on ? Math.sin(x * .16 + w * 40) * 28 : 0) : Math.sin(x * .1 + w * 20) * 24 * near); cv.lineTo(x, y); } cv.stroke(); };
  },
  heyetKod() { keypad('Həyət qapısı', C.morse, () => { set('radio', 'yard'); sfx('door'); }); },
  qutu() { wheels('Alət qutusu', [DG, DG, DG, DG], [0, 0, 0, 0], v => v.join('') === C.score.join(''), 'Dörd rəqəmli kilid. Qapağa top şəkli yapışdırılıb.', () => { set('tool'); give('qayci'); }); },
  it() { if (!has('et')) return say('İt hırıldayır və yolu kəsir. Acdır, gözünü əllərimdən çəkmir.'); take('et'); set('dog'); sfx('bark'); say('İt əti qapıb kənara çəkildi, quyruğunu bulayır.'); },
  zencir() { if (!has('qayci')) return say('Yoğun zəncir və asma kilid. Əl ilə açılmaz, kəsmək lazımdır.'); take('qayci'); set('chain'); sfx('chain'); },
  skaner() { if (!has('iz')) return say('Oxuyucu direktorun barmaq izini istəyir.'); take('iz'); set('scan'); sfx('power'); say('Yaşıl işıq yandı: «Xoş gəlmisiniz, cənab direktor».'); },
  qollar() { if (!f('scan')) return say('Dörd qol kilidlidir. Pultda yazılıb: «Əvvəl barmaq izi».'); colorSeq('Ana qapının qolları', 'Dörd qol. Səhv sıra bütün mexanizmi geri qaytarır.', C.lev, () => { set('gate'); sfx('gate'); say('Yer titrədi. Ana qapı açılır!'); }, 1); }
};
let portSeq = [], lockUi = false;
function colorSeq(title, intro, seq, ok, lever) {
  let n = 0; const u = ui(title, `<p>${intro}</p><div class="colors${lever ? ' lev' : ''}">${Object.entries(COLS).map(([k, c]) => `<button data-c="${k}" style="--c:${c[1]}"><i></i><span>${c[0]}</span></button>`).join('')}</div><div class="pins">${'<i></i>'.repeat(4)}</div>`);
  const dr = () => u.querySelectorAll('.pins i').forEach((p, i) => p.classList.toggle('on', i < n));
  u.onclick = e => { const b = e.target.closest('[data-c]'); if (!b || lockUi || b.classList.contains('dn')) return; if (b.dataset.c === seq[n]) { n++; b.classList.add('dn'); sfx(lever ? 'chain' : 'click'); dr(); if (n === seq.length) win(ok, 600); } else { n = 0; u.querySelectorAll('.dn').forEach(x => x.classList.remove('dn')); dr(); bad(u); } };
}
/* Borular: 4×4, giriş solda yuxarı, çıxış sağda aşağı */
function pipes(ok) {
  const R = rng(C.pipe), N = 4, path = [[0, 0]], seen = new Set(['0,0']);
  (function go() { const [x, y] = path[path.length - 1]; if (x === N - 1 && y === N - 1) return true; const d = [[1, 0], [0, 1], [-1, 0], [0, -1]].sort(() => R() - .5); for (const [a, b] of d) { const q = [x + a, y + b], k = q + ''; if (q[0] < 0 || q[1] < 0 || q[0] >= N || q[1] >= N || seen.has(k)) continue; seen.add(k); path.push(q); if (go()) return true; path.pop(); } return false; })();
  const base = Array.from({ length: 16 }, () => [3, 5, 3, 7][R() * 4 | 0]), dirOf = (a, b) => b[0] > a[0] ? 1 : b[0] < a[0] ? 3 : b[1] > a[1] ? 2 : 0; /* bitlər: 0 yuxarı, 1 sağ, 2 aşağı, 3 sol */
  path.forEach((p, i) => { base[p[1] * N + p[0]] = 1 << (i ? dirOf(p, path[i - 1]) : 3) | 1 << (i < path.length - 1 ? dirOf(p, path[i + 1]) : 1); });
  const rotM = (m, k) => { for (; k > 0; k--) m = (m << 1 | m >> 3) & 15; return m; }, rot = base.map(() => R() * 4 | 0), wet = () => { const w = new Set(), st = []; if (rotM(base[0], rot[0]) & 8) { w.add(0); st.push(0); } while (st.length) { const c = st.pop(), m = rotM(base[c], rot[c]), x = c % N, y = c / N | 0;[[0, -1], [1, 0], [0, 1], [-1, 0]].forEach(([a, b], d) => { const X = x + a, Y = y + b, q = Y * N + X; if (!(m >> d & 1) || X < 0 || Y < 0 || X >= N || Y >= N || w.has(q)) return; if (rotM(base[q], rot[q]) >> (d + 2) % 4 & 1) { w.add(q); st.push(q); } }); } return w; }, done = () => wet().has(15) && rotM(base[15], rot[15]) & 2;
  if (done()) rot[0]++; const shown = rot.slice();
  const u = ui('Qaz boruları', `<p>Boruları çevirin: qaz sol yuxarıdan sağ aşağıya, sobaya çatmalıdır.</p><div class="pipes">${base.map((m, i) => `<button data-i="${i}" aria-label="Boru ${i + 1}">${svg('0 0 60 60', [[30, 0], [60, 30], [30, 60], [0, 30]].filter((_, d) => m >> d & 1).map(p => `<path d="M30 30L${p}"/>`).join('') + '<circle cx="30" cy="30" r="7"/>')}</button>`).join('')}</div>`);
  const dr = () => { const w = wet(); u.querySelectorAll('.pipes button').forEach((b, i) => { b.firstElementChild.style.transform = `rotate(${shown[i] * 90}deg)`; b.classList.toggle('on', w.has(i)); }); }; dr();
  u.solve = () => base.map((m, i) => { for (let k = 0; k < 4; k++) if (rotM(m, rot[i] + k) === m) return k; });
  u.onclick = e => { const b = e.target.closest('[data-i]'); if (!b || lockUi) return; const i = +b.dataset.i; rot[i] = (rot[i] + 1) % 4; shown[i]++; sfx('valve'); dr(); if (done()) win(ok, 700); };
}

/* ---------- ipucular: hər addım üçün əvvəl eyham, sonra açıq kömək ---------- */
const STEPS = [
  ['spoon', 'Kameraya diqqətlə baxın. Çarpayı düz yığılmayıb.', 'Döşəyi qaldırın, altında bir şey var.'],
  ['brick', 'Çarpayının ayaq tərəfində divar tam bütöv deyil.', 'Laxlayan kərpicin suvağını qaşıqla qaşıyın.'],
  ['cell', 'Məftil köhnə kilid üçün yaxşı alətdir.', 'Kamera qapısının kilidini məftillə açın.'],
  ['shower', 'Məktub duş otağının kodundan danışır. Cızıqlar sizin kameranızdadır.', 'Kamera divarındakı hər sıranın cızıqlarını sayın: dörd sıra, dörd rəqəm. Dəhlizdə nəzarətçinin arxasınca gedin, önünə çıxmayın.'],
  ['steam', 'Güzgü buğda danışır. Buğ üçün isti su lazımdır.', 'Klapanları çevirib üç əqrəbi də yaşıla gətirin.'],
  ['locker', 'Güzgüyə indi baxın.', 'Güzgüdəki üç rəqəmi duş otağındakı kilidli şkafa yığın.'],
  ['samed', 'Eynəyin sahibi sizi qonşu kamerada gözləyir.', 'Eynəyi 14 nömrəli kameradakı Səmədə verin.'],
  ['laundry', 'Yeni açarın yarlığını oxuyun.', 'Kameranızın qarşısındakı camaşırxananı açın.'],
  ['uniform', 'Açarın yarlığında yazılanlar təkcə ünvan deyil.', 'Çantada açarın yarlığına baxın və 3 nömrəli maşını elə qurun.'],
  ['pass', 'Forma cibində növbə vərəqi var, parollar isə dəhlizdəki lövhədədir.', 'Çantada formaya baxıb günü öyrənin, lövhədə həmin günün parolunu tapın və yeməkxana qarşısındakı nəzarətçiyə deyin.'],
  ['shutter', 'Aşpazın qeydi masaların sırasından danışır.', 'Masalardakı boşqabların rənglərini 1-dən 4-ə qədər sıra ilə düymələrə basın.'],
  ['ice', 'Mətbəxdə soyuq bir yer var.', 'Dondurucunu açın.'],
  ['gas', 'Sobaya qaz gəlmir, sarı lövhəyə baxın.', 'Boruları çevirib sol yuxarını sağ aşağı ilə birləşdirin.'],
  ['melt', 'Buzun içindəkini almaq üçün istilik lazımdır.', 'Buzu qaz sobasında əridin.'],
  ['library', 'Ərimiş açar hansı qapınındır?', 'Dəhlizdəki kitabxana qapısını açın.'],
  ['books', 'Açarın üstündə bir söz var. Kitabların üstündə isə hərflər.', 'Hərfli kitabları açardakı söz alınacaq sıra ilə çəkin.'],
  ['clock', 'Yeməkxana saatı heç vaxt dəyişmir.', 'Kitabxanadakı qoca saatı yeməkxana saatının vaxtına qurun.'],
  ['infirm', 'Görünməz yazını yalnız bənövşəyi işıq göstərir.', 'Fənəri yandırın, tibb otağının sol tərəfindəki dəhliz divarına baxın.'],
  ['cab', 'Həkimin masasındakı resept bir sətir nömrəsi göstərir.', 'Göz cədvəlində reseptdəki nömrəli sətri tapın, dörd hərfi şkafa yığın.'],
  ['dose', 'Doza etiketdə yazılıb: düz 4 ml.', '5-liyi doldurun, 3-lüyə tökün, 3-lüyü boşaldın, qalan 2-ni 3-lüyə tökün, 5-liyi yenə doldurub 3-lüyü tamamlayın.'],
  ['tea', 'Növbətçi hər gecə çay içir.', 'Dozanı nəzarət postunun yanındakı arabada olan termosa tökün.'],
  ['card', 'Postda növbətçi yatır, kəmərində isə kart var.', 'Kartı yavaşca çəkin, tərpənəndə buraxın.'],
  ['lasers', 'B blokuna çıxmazdan əvvəl postdakı lövhəyə baxın.', 'Lazer lövhəsində bütün lampaları söndürün. Alınmasa, «Əvvəlki vəziyyət» düyməsi ilə yenidən başlayın.'],
  ['fuses', 'Emalatxanadakı dəzgah nə qədər cərəyan istəyir?', 'Dəzgahın lövhəsindəki amperi oxuyun, elektrik otağında cəmi ona bərabər üç qoruyucu taxın.'],
  ['key', 'Direktorun açarının sxemi nəzarət postunda asılıb.', 'Postdakı sxemdə beş rəqəm var. Açar dəzgahında dişləri o rəqəmlərə qurun.'],
  ['tape', 'Emalatxanada gələcəkdə yapışacaq bir şey var.', 'Emalatxanadakı masadan şəffaf lenti götürün.'],
  ['office', 'Yeni açar isti-isti işə yarayır.', 'B blokunda direktorun kabinetini açın.'],
  ['port', 'Beş direktor, beş dövr. Tarix sıra sevir.', 'Portretlərə ən köhnə ildən ən yeni ilə doğru basın.'],
  ['safe', 'Direktor hansı tarixi unutmaz?', 'Emalatxanadakı təqvimdə ad günü var: gün, ay və ilin son iki rəqəmi.'],
  ['print', 'Stəkanda direktordan nəsə qalıb.', 'Şəffaf lentlə stəkandakı barmaq izini götürün.'],
  ['archive', 'Seyfdəki açarın yarlığını oxuyun.', 'B blokunun sonundakı arxivi açın.'],
  ['file', 'Arxivin öz qaydası var, divarda yazılıb.', 'Kameranızın qapısındakı nömrənin rəqəmlərini toplayın və həmin siyirtməni açın.'],
  ['radio', 'Qovluğun sonuncu səhifəsində tezlik yazılıb.', 'Nəzarət postundakı radionu qovluqdakı tezliyə sazlayın.'],
  ['yard', 'Radio Morze ilə danışır. Cədvəl arxivdədir.', 'Dəftərdəki radio yazısını Morze cədvəli ilə rəqəmə çevirin və həyət qapısına yığın.'],
  ['tool', 'Alət qutusunun qapağında top şəkli var.', 'Hesab tablosundakı iki ədədi yan-yana alət qutusuna yığın. Qutu həyətin sağ tərəfindədir.'],
  ['dog', 'İt acdır.', 'Dondurucudan götürdüyünüz əti itə verin.'],
  ['chain', 'Zənciri kəsmək üçün alətiniz var.', 'Metal qayçısı ilə zənciri kəsin.'],
  ['scan', 'Oxuyucu direktoru gözləyir.', 'Barmaq izini oxuyucuya tutun.'],
  ['gate', 'Seyfdən çıxan plan elə bu an üçündür.', 'Qolları plandakı rəng sırası ilə çəkin.'],
  ['won', 'Qapı açıqdır!', 'Ana qapıdan çıxın.']
];
/* qapı → bayraq və açılmamış olanda hərəkət */
const DOORACT = { kamera: ['cell'], dus: ['shower', 'Duş otağının kodunu yığ', () => A.dusKod()], camas: ['laundry', 'Camaşırxana qapısını aç', () => A.camasQ()], yemek: ['pass', 'Yeməkxana qapısını yoxla', () => say('Bağlıdır. Buraya nəzarətçinin icazəsi ilə keçirlər.')], metbex: ['shutter'], kitab: ['library', 'Kitabxana qapısını aç', () => A.kitabQ()], tibb: ['infirm', 'Tibb otağının kodunu yığ', () => A.tibbKod()], post: ['tea', 'Nəzarət postunun qapısını yoxla', () => A.postQ()], postb: ['postb', 'B blokunun qapısını aç', () => A.postbQ()], elektrik: ['elec', 'Elektrik otağını aç', () => A.elektrikQ()], emal: ['work', 'Emalatxananı aç', () => A.emalQ()], direktor: ['office', 'Direktorun kabinetini aç', () => A.direktorQ()], arxiv: ['archive', 'Arxivi aç', () => A.arxivQ()], heyet: ['yard', 'Həyət qapısının kodunu yığ', () => A.heyetKod()], zencir: ['chain'], ana: ['gate'], k13: ['-'], k14: ['-'] };
