/* Türmədən Qaçış — türmənin planı, əşyalar və təsadüfi kodlar */
'use strict';
const DAYS = ['Bazar ertəsi', 'Çərşənbə axşamı', 'Çərşənbə', 'Cümə axşamı', 'Cümə', 'Şənbə', 'Bazar'];
const COLS = { q: ['Qırmızı', '#c8372d'], m: ['Mavi', '#2f6fb5'], s: ['Sarı', '#e2b12f'], y: ['Yaşıl', '#3d8a4c'] };
const PROG = ['Pambıq', 'Yun', 'Sintetik'], TEMP = [30, 40, 60, 90], SPIN = [400, 800, 1000, 1200];
const MORSE = ['-----', '.----', '..---', '...--', '....-', '.....', '-....', '--...', '---..', '----.'];
const MONTHS = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avqust', 'sentyabr', 'oktyabr', 'noyabr', 'dekabr'];
const LET = [...'ABDEKLMNOPRST'], pad2 = n => String(n).padStart(2, '0');

function makeCodes(seed) {
  const R = rng(seed), d = n => Math.floor(R() * n), sh = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = d(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }, dig = (n, lo = 0, m = 10 - lo) => Array.from({ length: n }, () => lo + d(m)), C = {};
  C.tally = dig(4, 1).join(''); C.mirror = dig(3).join(''); C.wash = [d(3), d(4), d(4)];
  C.day = d(7); C.words = sh(['Qartal', 'Çinar', 'Xəzər', 'Fırtına', 'Dəmir', 'Şəfəq', 'Tufan']);
  C.trays = sh(Object.keys(COLS)); C.word = ['SƏBR', 'ÜMİD', 'QAPI', 'SÜLH'][d(4)];
  const w = [...C.word]; C.books = sh([...w, ...sh([...'AKNTOYE'].filter(x => !w.includes(x))).slice(0, 8 - w.length)]);
  C.clock = [1 + d(12), d(12) * 5]; C.uv = dig(4, 1).join('');
  C.chart = [1, 2, 3, 4, 4, 4, 4].map(n => sh(LET).slice(0, n)); C.row = 4 + d(4);
  C.key = dig(5, 1, 5); if (new Set(C.key).size < 3) C.key = [2, 5, 1, 4, 3];
  C.fuses = [4, 7, 12, 15, 21, 26]; C.amp = sh(C.fuses).slice(0, 3).reduce((a, b) => a + b, 0);
  C.bday = [1 + d(28), 1 + d(12), 50 + d(10)];
  let y = 1921 + d(6); C.eras = Array.from({ length: 5 }, () => { const a = y; y += 7 + d(12); return [a, y - 1]; }); C.port = sh([0, 1, 2, 3, 4]); if (C.port.every((v, i) => v === i)) C.port.reverse();
  do C.num = dig(4, 1); while ((C.sum = C.num.reduce((a, b) => a + b, 0)) > 24); C.num = C.num.join('');
  C.freq = 890 + d(180); C.morse = dig(4).join(''); C.score = [12 + d(80), 12 + d(80)]; C.lev = sh(Object.keys(COLS));
  C.valve = [0, 1, 2].map(() => 1 + d(4)); C.lights = 0; while (!C.lights) { C.lights = 0; for (let i = 0; i < 9; i++) if (R() < .5) C.lights ^= lightMask(i); }
  C.pipe = d(1e6); return C;
}
function lightMask(i) { const x = i % 3, y = i / 3 | 0; let m = 1 << i; if (x) m |= 1 << i - 1; if (x < 2) m |= 1 << i + 1; if (y) m |= 1 << i - 3; if (y < 2) m |= 1 << i + 3; return m; }

/* ---------- lövhə rəsmləri ---------- */
const plate = (txt, bg = '#e6e0cc', fg = '#23322d') => tex('pl' + txt + bg, () => canvasTex(512, 128, (x, w, h) => { x.fillStyle = bg; x.fillRect(0, 0, w, h); x.strokeStyle = fg; x.lineWidth = 5; x.strokeRect(9, 9, w - 18, h - 18); x.fillStyle = fg; let s = 62; do x.font = `700 ${s -= 2}px ${FONT}`; while (x.measureText(txt).width > w - 56); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, w / 2, h / 2 + 3); }));
const paper = (w, h, f, bg = '#efe7d0') => canvasTex(w, h, x => { x.fillStyle = bg; x.fillRect(0, 0, w, h); grain(x, w, h, 300, .05, 3); x.fillStyle = '#22281f'; f(x, w, h); });
const tx = (x, s, px, py, size, al = 'center', f = FONT, wt = 700) => { x.font = `${wt} ${size}px ${f}`; x.textAlign = al; x.fillText(s, px, py); };
function drawTally(x, w, h, code) {
  x.clearRect(0, 0, w, h); x.strokeStyle = '#33241a'; x.lineCap = 'round'; x.lineWidth = 11; const rh = h / 4;
  [...code].forEach((c, r) => { for (let i = 0; i < +c; i++) { const g = i / 5 | 0, k = i % 5, X = 30 + g * 190, Y = r * rh + 18; x.beginPath(); if (k < 4) { x.moveTo(X + k * 30 + 3, Y); x.lineTo(X + k * 30 - 2, Y + rh - 40); } else { x.moveTo(X - 16, Y + rh - 52); x.lineTo(X + 108, Y + 10); } x.stroke(); } });
}
function drawFace(x, X, Y, s, i) { /* direktor portreti */
  const sk = ['#d9ab82', '#c9986e', '#e0b893', '#cfa07a', '#d6a884'][i], hr = ['#2b211b', '#77736c', '#3b2c20', '#1c1a1a', '#a9a49a'][i];
  x.save(); x.translate(X, Y); x.scale(s, s); x.fillStyle = ['#5d3b2c', '#30424a', '#45472f', '#4c3042', '#2f3d59'][i]; x.fillRect(-60, -80, 120, 160);
  x.fillStyle = '#1d232b'; x.beginPath(); x.ellipse(0, 86, 52, 46, 0, 0, TAU); x.fill(); x.fillStyle = '#e9e4d8'; x.beginPath(); x.moveTo(-13, 42); x.lineTo(13, 42); x.lineTo(0, 74); x.fill(); x.fillStyle = '#7c2320'; x.fillRect(-4, 48, 8, 34);
  x.fillStyle = sk; x.fillRect(-11, 20, 22, 28); x.beginPath(); x.ellipse(0, -4, 27, 35, 0, 0, TAU); x.fill(); x.fillStyle = hr; x.beginPath(); x.ellipse(0, -28, 29, 17, 0, Math.PI, TAU); x.fill(); x.fillRect(-29, -29, 6, 18); x.fillRect(23, -29, 6, 18);
  if (i % 2 === 0) { x.beginPath(); x.ellipse(0, 14, 15, 5, 0, 0, TAU); x.fill(); } if (i === 1) { x.strokeStyle = '#111'; x.lineWidth = 2.5; x.strokeRect(-20, -12, 16, 12); x.strokeRect(4, -12, 16, 12); }
  x.fillStyle = '#1a1412'; x.fillRect(-14, -8, 6, 4); x.fillRect(8, -8, 6, 4); x.fillRect(-7, 21, 14, 2.5); x.restore();
}
function drawClock(x, w, H, M, bg = '#f1ead6') {
  const r = w / 2; x.save(); x.translate(r, r); x.fillStyle = '#2a2f2d'; x.beginPath(); x.arc(0, 0, r - 2, 0, TAU); x.fill(); x.fillStyle = bg; x.beginPath(); x.arc(0, 0, r - 14, 0, TAU); x.fill(); x.fillStyle = '#1c211f'; x.textBaseline = 'middle';
  for (let i = 1; i <= 12; i++) tx(x, i, Math.sin(i / 12 * TAU) * r * .69, -Math.cos(i / 12 * TAU) * r * .69 + 2, r * .2);
  for (let i = 0; i < 60; i++) { x.save(); x.rotate(i / 60 * TAU); x.fillRect(-1, -r + 17, i % 5 ? 1.5 : 4, i % 5 ? 5 : 9); x.restore(); }
  const hd = (a, l, t) => { x.save(); x.rotate(a); x.fillRect(-t / 2, -l, t, l + 9); x.restore(); }; hd((H % 12 + M / 60) / 12 * TAU, r * .42, r * .075); hd(M / 60 * TAU, r * .72, r * .045); x.beginPath(); x.arc(0, 0, r * .06, 0, TAU); x.fill(); x.restore();
}

/* ---------- türmə ---------- */
const people = {}, lasers = [], spots = [];
let C = null, sky = null, gateGlow = null;
const target = (id, room, x, y, z, s, label, act, o) => targets.push(Object.assign({ id, room: rooms[room], x, y, z, s, label, act }, o));
/* dəyişən əşya: when() doğru olanda görünür */
function prop(id, room, x, y, z, make, when, o = {}) { const R = rooms[room], b = new Bag(R, x, y, z); make(b, T_.white(), T_.metal()); b.build(scene); dyn[id] = Object.assign({ g: b.g, R, when }, o); return b.g; }

function buildWorld() {
  const W = T_.white(), M = T_.metal(), WD = T_.wood(), CL = T_.cloth(), GR = ['#5f7f70', '#d4d0bd'], neon = '#dff0d8', warm = '#ffc27a';
  addRoom('cell', 'Kamera 12', [0, -5.3, 3.4, -.3], { wall: GR, floor: 'conc', amb: [.045, .06, .09] }); lamp(rooms.cell, 1.7, -2.5, '#ffbe78', 4.4, { bulb: 1, y: 2.45 });
  addRoom('cell13', '', [3.7, -5.3, 6.7, -.3], { wall: GR, floor: 'conc', amb: [.04, .055, .08] }); rooms.cell13.lamps.push({ x: 5.2, y: 2.5, z: -4.9, c: rgb('#7fa8e0'), i: 1 });
  addRoom('cell14', '', [7, -5.3, 10, -.3], { wall: GR, floor: 'conc', amb: [.05, .055, .07] }); lamp(rooms.cell14, 8.5, -2.4, '#ffbe78', 4.4, { bulb: 1, y: 2.45 });
  addRoom('koridor', 'A bloku', [0, 0, 23, 3], { wall: GR, floor: 'lino', amb: [.055, .07, .065] }); [2.5, 8.5, 14.5, 20.5].forEach(x => lamp(rooms.koridor, x, 1.5, neon, 4.6));
  addRoom('dus', 'Duş otağı', [10.3, -5.3, 16.3, -.3], { wall: ['#6f9ea0', '#d7dcd6'], floor: 'tile', fc: '#a9c4c2', amb: [.05, .08, .085] }); lamp(rooms.dus, 13.3, -2.6, '#c9f1ee', 5.4);
  addRoom('tibb', 'Tibb otağı', [16.6, -6.3, 23, -.3], { wall: ['#a9c5bd', '#ecebe2'], floor: 'tile', fc: '#dfe8e2', amb: [.09, .1, .1] }); lamp(rooms.tibb, 18.4, -3.3, '#eef6ff', 4.6, { along: 1 }); lamp(rooms.tibb, 21.4, -3.3, '#eef6ff', 4.6, { along: 1 });
  addRoom('camas', 'Camaşırxana', [0, 3.3, 6, 8.8], { wall: ['#7d8f6a', '#dcd6bb'], floor: 'tile', fc: '#c5c4b0', amb: [.07, .065, .05] }); lamp(rooms.camas, 3, 6, warm, 6.2);
  addRoom('kitab', 'Kitabxana', [6.3, 3.3, 13.3, 9.8], { wall: ['#6b4a36', '#d8c7a0'], floor: 'wood', fc: '#b98f68', amb: [.055, .042, .03] }); lamp(rooms.kitab, 8.4, 6.6, '#ffb765', 4.6, { bulb: 1, y: 2.4 }); lamp(rooms.kitab, 11.4, 6.2, '#ffb765', 4.6, { bulb: 1, y: 2.4 });
  addRoom('yemek', 'Yeməkxana', [13.6, 3.3, 23, 11], { wall: ['#c08a45', '#e2dabf'], floor: 'lino', fc: '#e6d6bd', amb: [.07, .065, .055] }); lamp(rooms.yemek, 15.9, 7.1, '#fff0cf', 5.6, { along: 1 }); lamp(rooms.yemek, 20.6, 7.1, '#fff0cf', 5.6, { along: 1 });
  addRoom('metbex', 'Mətbəx', [13.6, 11.3, 23, 16], { wall: ['#9fb0ab', '#e6e6dc'], floor: 'tile', amb: [.07, .075, .075] }); lamp(rooms.metbex, 16, 13.6, '#f4fbff', 5); lamp(rooms.metbex, 20.6, 13.6, '#f4fbff', 5);
  addRoom('post', 'Nəzarət postu', [23.3, -2, 29.3, 4.5], { wall: ['#33485e', '#b9c0bd'], floor: 'lino', fc: '#a9b3b6', amb: [.05, .065, .085] }); lamp(rooms.post, 26.3, 1.8, '#ffcf96', 4.2); rooms.post.lamps.push({ x: 26.3, y: 1.6, z: -1.1, c: rgb('#6fc3ff'), i: 1.1 });
  addRoom('korb', 'B bloku', [29.6, -6, 32.6, 16.3], { wall: ['#7a4b45', '#cbc3b4'], floor: 'lino', fc: '#d8bfb0', amb: [.06, .05, .05] }); [-3.6, 1.6, 7, 12.4].forEach(z => lamp(rooms.korb, 31.1, z, '#ffe2bd', 4.4, { along: 1 }));
  addRoom('elektrik', 'Elektrik otağı', [32.9, -6, 37.5, -.5], { wall: ['#5b5f58', '#a7a99e'], floor: 'conc', amb: [.045, .045, .04] }); lamp(rooms.elektrik, 35.2, -3.2, '#ffd36b', 4.6, { bulb: 1, y: 2.5 });
  addRoom('emal', 'Emalatxana', [32.9, 3.6, 40.5, 10], { wall: ['#5a6a78', '#cfc9b8'], floor: 'conc', amb: [.06, .055, .05] }); lamp(rooms.emal, 34.9, 6.8, '#ffd9a0', 5); lamp(rooms.emal, 38.4, 6.8, '#ffd9a0', 5);
  addRoom('direktor', 'Direktorun kabineti', [23.3, 4.8, 29.3, 10.5], { wall: ['#4c2c22', '#8f9b76'], floor: 'wood', fc: '#8d5d3f', amb: [.055, .045, .035] }); lamp(rooms.direktor, 26.3, 7.6, '#ffc887', 6.4, { bulb: 1, y: 2.5 });
  addRoom('arxiv', 'Arxiv', [23.3, 10.8, 29.3, 16.3], { wall: ['#6a6d5a', '#c4bda2'], floor: 'conc', amb: [.045, .045, .04] }); lamp(rooms.arxiv, 26.3, 13.5, '#ffe0a8', 5.2);
  addRoom('heyet', 'Həyət', [20, 16.6, 46, 40], { brick: 1, wc: '#a99a90', floor: 'asph', fc: '#b9bdc2', sky: 1, h: 6, amb: [.05, .07, .11], sun: { d: [-.45, .75, -.48], c: [.075, .115, .19] } });
  addRoom('qapi', 'Nəzarət-buraxılış məntəqəsi', [29, 40.3, 37, 48], { brick: 1, wc: '#a99a90', floor: 'asph', fc: '#c4c4c0', sky: 1, h: 6, amb: [.05, .065, .1], sun: { d: [-.45, .75, -.48], c: [.07, .1, .16] } });
  addRoom('azad', '', [-80, 48.3, 146, 170], { brick: 1, wc: '#a99a90', floor: 'asph', fc: '#8f9488', sky: 1, h: 6, noWall: ['x+', 'x-', 'z-', 'z+'], amb: [.3, .25, .25], sun: { d: [.2, .5, .8], c: [1.25, .8, .5] } });

  addDoor('kamera', 'koridor', 'cell', 'z', -.15, 1.7, { kind: 'bars', see: true, dir: -1 });
  addDoor('k13', 'koridor', 'cell13', 'z', -.15, 5.2, { kind: 'bars', see: true }); addDoor('k14', 'koridor', 'cell14', 'z', -.15, 8.5, { kind: 'bars', see: true });
  addDoor('dus', 'koridor', 'dus', 'z', -.15, 12, { pad: [1, 1] }); addDoor('tibb', 'koridor', 'tibb', 'z', -.15, 20, { pad: [1, 1], col: '#c9d3cd' });
  addDoor('camas', 'koridor', 'camas', 'z', 3.15, 3, { col: '#8a7a4c' }); addDoor('kitab', 'koridor', 'kitab', 'z', 3.15, 8, { kind: 'wood', swing: -1.75 });
  addDoor('yemek', 'koridor', 'yemek', 'z', 3.15, 18.3, { w: 1.5 }); addDoor('metbex', 'yemek', 'metbex', 'z', 11.15, 18.3, { kind: 'shutter', w: 1.6 });
  addDoor('post', 'koridor', 'post', 'x', 23.15, 1.5, { col: '#3e566f' }); addDoor('postb', 'post', 'korb', 'x', 29.45, 1.5, { col: '#3e566f' });
  addDoor('elektrik', 'korb', 'elektrik', 'x', 32.75, -3, { col: '#b08c35' }); addDoor('emal', 'korb', 'emal', 'x', 32.75, 5.5, { col: '#55646f' });
  addDoor('direktor', 'korb', 'direktor', 'x', 29.45, 7.6, { kind: 'wood', swing: -1.75 }); addDoor('arxiv', 'korb', 'arxiv', 'x', 29.45, 13.5, {});
  addDoor('heyet', 'korb', 'heyet', 'z', 16.45, 31.1, { pad: [-1, 1], w: 1.2 }); addDoor('zencir', 'heyet', 'qapi', 'z', 40.15, 33, { kind: 'bars', see: true, w: 2, dbl: 1, h: 2.6 });
  addDoor('ana', 'qapi', 'azad', 'z', 48.15, 33, { kind: 'gate', w: 4.4, dbl: 1, h: 4 });

  /* köməkçi mebel */
  const table = (b, x, z, w, d, c = '#9a7a55', h = .75) => { b.box(x, h - .05, z, w, .05, d, WD, c, { occ: 1 }); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([i, j]) => b.box(x + i * (w / 2 - .06), 0, z + j * (d / 2 - .06), .05, h - .05, .05, M, '#4b5250')); solid(x - w / 2, z - d / 2, x + w / 2, z + d / 2, h, null); };
  const chair = (b, x, z, ry, c = '#54605c') => { const r = (u, v) => [x + Math.cos(ry) * u + Math.sin(ry) * v, z - Math.sin(ry) * u + Math.cos(ry) * v]; let p = r(0, 0); b.box(p[0], .43, p[1], .42, .04, .42, M, c, { ry }); p = r(0, -.2); b.box(p[0], .55, p[1], .42, .4, .035, M, c, { ry }); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([i, j]) => { p = r(i * .18, j * .18); b.box(p[0], 0, p[1], .03, .43, .03, M, '#303634', { ry }); }); solid(x - .2, z - .2, x + .2, z + .2, .9, null); };
  const bed = (b, x, z, bl, open) => { [[-.42, -.95], [.42, -.95], [-.42, .95], [.42, .95]].forEach(([i, j]) => b.box(x + i, 0, z + j, .05, j < 0 ? .95 : .7, .05, M, '#5c6864')); b.box(x, .36, z, .88, .05, 1.94, M, '#5c6864', { occ: 1 }); [.6, .85].forEach(y => b.box(x, y, z - .95, .84, .04, .04, M, '#5c6864')); if (!open) { b.box(x, .41, z, .82, .13, 1.86, CL, '#c8c0a4'); b.box(x, .53, z + .3, .86, .035, 1.25, CL, bl); b.geo(sphG(.2), x, .57, z - .7, CL, '#e2ddcb', { s: [1.5, .4, .9] }); } solid(x - .44, z - .98, x + .44, z + .98, .55, null); };
  const shelfBooks = (b, x, z, ry, w, seed) => { /* rəf: kitablar +z tərəfə baxır */ const r = rng(seed), P = (u, v) => [x + Math.cos(ry) * u + Math.sin(ry) * v, z - Math.sin(ry) * u + Math.cos(ry) * v], sw = Math.abs(Math.cos(ry)) > .5; [[-w / 2, .04], [w / 2, .04]].forEach(([u, t]) => { const p = P(u, 0); b.box(p[0], 0, p[1], t, 2.2, .34, WD, '#6d4a30', { ry }); }); { const p = P(0, -.16); b.box(p[0], 0, p[1], w, 2.2, .02, WD, '#553822', { ry }); } for (let k = 0; k < 6; k++) { let p = P(0, 0); b.box(p[0], .06 + k * .42, p[1], w, .03, .32, WD, '#7a5436', { ry }); if (k > 4) break; for (let u = -w / 2 + .05; u < w / 2 - .08;) { const t = .028 + r() * .035, h = .24 + r() * .11; if (r() < .9) { p = P(u + t / 2, .02); b.box(p[0], .09 + k * .42, p[1], t - .003, h, .2 + r() * .05, W, ['#7b2d26', '#2f4a5c', '#445a3a', '#8b6a34', '#5a3a55', '#b7a57f', '#29302f'][r() * 7 | 0], { ry, seg: 1 }); } u += t; } } const e = sw ? [w / 2, .17, w / 2, .1] : [.17, w / 2, .1, w / 2]; solid(x - e[0], z - e[1], x + e[0], z + e[1], 2.2, null); b.room.occ.push([x - e[2], 0, z - e[3], x + e[2], 2.2, z + e[3]]); };
  const name = (t, room, x, y, z, f, w = 1.3) => rooms[room].bag.sign(x, y, z, w, w / 4, f, plate(t));

  /* --- Kamera 12 --- */
  let b = rooms.cell.bag; prop('bedA', 'cell', .5, 0, -4.1, k => bed2(k, 0), () => !f('spoon')); prop('bedB', 'cell', .5, 0, -4.1, k => bed2(k, 1), () => f('spoon'));
  function bed2(k, up) { [[-.42, -.95], [.42, -.95], [-.42, .95], [.42, .95]].forEach(([i, j]) => k.box(i, 0, j, .05, j < 0 ? .95 : .7, .05, M, '#5c6864')); k.box(0, .36, 0, .88, .05, 1.94, M, '#5c6864'); [.6, .85].forEach(y => k.box(0, y, -.95, .84, .04, .04, M, '#5c6864')); if (!up) { k.box(0, .41, 0, .82, .13, 1.86, CL, '#c8c0a4'); k.box(0, .53, .3, .86, .035, 1.25, CL, '#7d8a86'); } else { k.box(-.22, .62, 0, .13, .8, 1.86, CL, '#c8c0a4', { rz: .25 }); } k.geo(sphG(.2), up ? .1 : 0, up ? .47 : .57, -.7, CL, '#e2ddcb', { s: [1.5, .4, .9] }); }
  solid(.06, -5.08, .94, -3.12, .55, null); rooms.cell.occ.push([.1, 0, -5.02, .9, .36, -3.18]);
  target('dosek', 'cell', .6, .6, -4, .55, () => f('spoon') ? null : 'Döşəyi qaldır', A.dosek);
  table(b, 2.95, -4.75, .8, .6, '#8f7a5e'); b.cyl(2.8, .75, -4.8, .04, .034, .1, M, '#c9ccc8'); b.box(3.05, .75, -4.7, .2, .03, .28, W, '#6b2f2a', { ry: .3 }); chair(b, 2.75, -4.1, Math.PI);
  b.cyl(2.95, 0, -1.1, .16, .2, .4, W, '#e6e6df'); b.box(3.2, .3, -1.1, .22, .55, .4, W, '#dcdcd4'); b.cyl(2.95, .4, -1.1, .2, .19, .05, W, '#cfcfc6'); solid(2.75, -1.32, 3.4, -.88, .8, null);
  b.box(3.18, .78, -2.1, .42, .12, .5, W, '#e2e2da'); b.cyl(3.3, .9, -2.1, .015, .015, .16, M, '#aab0b0'); b.box(3.22, .4, -2.1, .06, .4, .06, M, '#8c9290'); solid(2.98, -2.36, 3.4, -1.84, .9, null);
  /* pəncərə və ay işığı */
  b.box(1.7, 1.95, -5.28, 1, .7, .05, W, '#7fa6d8', { em: .75 }); for (let i = 0; i < 6; i++) b.cyl(1.28 + i * .168, 1.95, -5.22, .016, .016, .7, M, '#2c3432', { n: 6 }); b.box(1.7, 1.9, -5.24, 1.12, .06, .14, W, '#a9a99c');
  const beam = tex('beam', () => canvasTex(256, 256, x => { x.clearRect(0, 0, 256, 256); for (let i = 0; i < 5; i++) { const g = x.createLinearGradient(0, 20, 0, 240); g.addColorStop(0, 'rgba(150,190,255,0)'); g.addColorStop(.3, 'rgba(150,190,255,.6)'); g.addColorStop(1, 'rgba(150,190,255,0)'); x.fillStyle = g; x.fillRect(18 + i * 46, 0, 34, 256); } }));
  const mb = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.7), new THREE.MeshBasicMaterial({ map: beam, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: .5 })); mb.rotation.x = -Math.PI / 2; mb.rotation.z = .12; mb.position.set(1.9, .012, -3.1); b.g.add(mb);
  const tally = canvasTex(512, 512, (x, w, h) => drawTally(x, w, h, C.tally)); tally.generateMipmaps = false; tally.minFilter = THREE.LinearFilter; b.sign(3.39, 1.93, -3.1, 1.1, 1.1, 'w', tally, { cut: 1 });
  target('cizgi', 'cell', 3.38, 1.9, -3.1, .5, () => 'Divardakı cızıqlara bax', () => note('cizgi'));
  prop('kerA', 'cell', .02, .95, -1.9, k => { k.box(0, 0, 0, .06, .16, .32, T_.conc(), '#c9b79c'); k.box(.005, -.02, 0, .045, .2, .36, W, '#40392f'); }, () => !f('brick'));
  prop('kerB', 'cell', 0, .95, -1.9, k => { k.box(.012, 0, 0, .02, .16, .32, W, '#0c0b0a', { em: .001 }); k.box(.3, -.95, .1, .16, .1, .3, T_.brick(), '#c9a58c', { ry: .5 }); }, () => f('brick'));
  target('kerpic', 'cell', .05, 1.03, -1.9, .22, () => f('brick') ? null : 'Laxlayan kərpicə bax', A.kerpic);
  rooms.koridor.bag.sign(2.75, 1.65, .01, .62, .16, 's', plate('№ ' + C.num, '#d9d3bd')); target('nomre', 'koridor', 2.75, 1.65, .02, .2, () => 'Kamera nömrəsinə bax', () => note('nomre'));
  target('kamera', 'cell', 1.7, 1.1, -.15, .4, () => f('cell') ? null : 'Kamera qapısının kilidinə bax', A.kamera, { reach: 2.2 });

  /* --- 13 və 14 --- */
  b = rooms.cell13.bag; bed(b, 4.25, -4.1, '#6f7a5e'); table(b, 6.2, -4.8, .7, .6);
  b = rooms.cell14.bag; bed(b, 7.55, -4.1, '#7a5e52'); table(b, 9.5, -4.8, .7, .6); [0, 1, 2, 3].forEach(i => b.box(9.3 + i * .09, .75, -4.85, .06, .22, .16, W, ['#7b2d26', '#2f4a5c', '#8b6a34', '#445a3a'][i]));
  const sm = people.samed = person({ shirt: '#8b9196', pants: '#5c6268', skin: '#c99872', hair: '#c9c6bf', beard: 1 }); sm.g.position.set(8.5, 0, -.95); sm.R = rooms.cell14; scene.add(sm.g);
  target('samed', 'koridor', 8.5, 1.35, -.4, .5, () => 'Qoca məhbusla danış', A.samed, { reach: 2.3 });

  /* --- A bloku --- */
  b = rooms.koridor.bag; name('Duş otağı', 'koridor', 12, 2.45, .02, 's'); name('Tibb otağı', 'koridor', 20, 2.45, .02, 's'); name('Camaşırxana', 'koridor', 3, 2.45, 2.98, 'n'); name('Kitabxana', 'koridor', 8, 2.45, 2.98, 'n'); name('Yeməkxana', 'koridor', 18.3, 2.45, 2.98, 'n'); name('Nəzarət postu', 'koridor', 22.98, 2.45, 1.5, 'w'); [[1.7, '12'], [5.2, '13'], [8.5, '14']].forEach(([x, n]) => rooms.koridor.bag.sign(x, 2.45, .02, .5, .125, 's', plate(n)));
  for (let i = 0; i < 2; i++) b.geo(cylG(.045, .045, 23, 10), 11.5, 2.86 - i * .13, .1 + i * .02, M, i ? '#8a5a3a' : '#7d8683', { rz: Math.PI / 2 });
  b.sign(11, 1.6, 2.985, 1.1, .82, 'n', paper(512, 384, x => { tx(x, 'Növbə parolları', 256, 48, 38); x.fillRect(30, 62, 452, 3); DAYS.forEach((d, i) => { tx(x, d, 44, 104 + i * 42, 31, 'left', FONT, 500); tx(x, C.words[i], 468, 104 + i * 42, 31, 'right'); }); })); target('cedvel', 'koridor', 11, 1.6, 2.98, .45, () => 'Elan lövhəsini oxu', () => note('cedvel'));
  const uv = canvasTex(512, 256, x => { x.clearRect(0, 0, 512, 256); x.fillStyle = '#fff'; tx(x, 'tibb →', 256, 80, 70, 'center', HAND); tx(x, [...C.uv].join(' '), 256, 200, 130, 'center', HAND); });
  dyn.uvtext = { g: new THREE.Mesh(new THREE.PlaneGeometry(1.3, .65), new THREE.MeshBasicMaterial({ map: uv, color: '#8dffd0', transparent: true, depthWrite: false })), R: rooms.koridor, when: () => uvOn }; dyn.uvtext.g.position.set(17.2, 1.55, .02); scene.add(dyn.uvtext.g);
  target('uvyazi', 'koridor', 17.2, 1.55, .03, .4, () => uvOn ? 'Gizli yazını oxu' : null, () => note('uv'));
  b.box(21.6, .72, 2.6, .8, .04, .5, M, '#b9bfbd', { occ: 1 }); b.box(21.6, .3, 2.6, .8, .03, .5, M, '#9aa19f'); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([i, j]) => { b.box(21.6 + i * .37, .06, 2.6 + j * .22, .03, .8, .03, M, '#8a918f'); b.sph(21.6 + i * .37, .045, 2.6 + j * .22, .045, W, '#22262a'); }); solid(21.2, 2.35, 22, 2.85, .8, null);
  b.cyl(21.6, .76, 2.55, .075, .08, .27, M, '#a63a2c'); b.cyl(21.6, 1.03, 2.55, .045, .06, .06, M, '#d8dad4'); b.cyl(21.85, .76, 2.6, .045, .032, .07, W, '#f0efe6'); 
  target('termos', 'koridor', 21.6, .95, 2.55, .25, () => f('tea') ? null : 'Çay termosuna bax', A.termos);
  const pt = people.patrol = person({ guard: 1, shirt: '#2f4766', pants: '#1f2c40', skin: '#cf9d78', hair: '#2a201a' }); pt.R = rooms.koridor; pt.g.position.set(14, 0, 1.5); scene.add(pt.g);
  const ck = people.check = person({ guard: 1, shirt: '#2f4766', pants: '#1f2c40', skin: '#d9ab88', hair: '#4a3626' }); ck.R = rooms.koridor; ck.g.position.set(17.1, 0, 2.5); ck.g.rotation.y = Math.PI; scene.add(ck.g); ck.s = solid(16.85, 2.25, 17.35, 2.75, 1.8, null, { see: true });
  target('growl', 'koridor', 17.1, 1.4, 2.5, .4, () => f('uniform') && !f('pass') ? 'Nəzarətçi ilə danış' : null, A.parol, { reach: 2.6 });

  /* --- Duş --- */
  b = rooms.dus.bag; [11.3, 12.8, 14.3, 15.7].forEach((x, i) => { b.cyl(x, .9, -5.24, .02, .02, 1.4, M, '#c3c9c8', { n: 8 }); b.geo(cylG(.02, .02, .35, 8), x, 2.3, -5.08, M, '#c3c9c8', { rx: Math.PI / 2 }); b.geo(cylG(.05, .1, .08, 14), x, 2.25, -4.9, M, '#aeb6b5'); if (i < 3) b.box(x + .72, .15, -4.85, .05, 1.75, .9, W, '#8fb0b0', { solid: 1 }); });
  b.box(10.38, .95, -3, .12, .95, 1.5, M, '#59706f'); [-3.45, -3, -2.55].forEach((z, i) => { b.geo(geo('valve', () => new THREE.TorusGeometry(.1, .018, 8, 20)), 10.5, 1.2, z, M, ['#b83a30', '#2f6fb5', '#d5a52e'][i], { ry: Math.PI / 2 }); b.geo(cylG(.09, .09, .04, 20), 10.45, 1.65, z, W, '#f0ede0', { rz: Math.PI / 2 }); b.box(10.48, 1.65, z, .01, .07, .012, W, '#b02a20'); });
  target('klapan', 'dus', 10.5, 1.4, -3, .5, () => f('steam') ? null : 'Su klapanlarına bax', A.klapan);
  dyn.mirrorA = { g: sg('dus', 16.28, 1.6, -2.6, 1.5, .8, 'w', canvasTex(256, 128, x => { const g = x.createLinearGradient(0, 0, 256, 128); g.addColorStop(0, '#5d7c82'); g.addColorStop(.5, '#a9c5c8'); g.addColorStop(1, '#5a777d'); x.fillStyle = g; x.fillRect(0, 0, 256, 128); })), R: rooms.dus, when: () => !f('steam') };
  dyn.mirrorB = { g: sg('dus', 16.28, 1.6, -2.6, 1.5, .8, 'w', canvasTex(512, 256, x => { x.fillStyle = '#cfdcdd'; x.fillRect(0, 0, 512, 256); grain(x, 512, 256, 900, .08, 5); x.fillStyle = '#4c666c'; tx(x, [...C.mirror].join('  '), 256, 175, 150, 'center', HAND); })), R: rooms.dus, when: () => f('steam') };
  function sg(room, x, y, z, w, h, d, t, o) { const k = new Bag(rooms[room]); k.sign(x, y, z, w, h, d, t, o); k.build(scene); return k.g; }
  b.box(16.285, 1.14, -2.6, .02, .92, 1.6, M, '#5e6b6a'); target('guzgu', 'dus', 16.25, 1.6, -2.6, .5, () => f('steam') ? 'Buğlanmış güzgüyə bax' : 'Güzgüyə bax', () => f('steam') ? note('guzgu') : say('Güzgüdə yağlı barmaq izləri görünür. Buğ olsaydı, bəlkə yazı üzə çıxardı.'));
  [-3.1, -2.1].forEach(z => { b.box(16.05, .75, z, .5, .14, .55, W, '#eceee8'); b.cyl(16.2, .89, z, .014, .014, .17, M, '#c0c6c5'); b.box(16.15, .3, z, .07, .45, .07, M, '#a9b0af'); }); solid(15.8, -3.4, 16.3, -1.8, .9, rooms.dus);
  b.box(13.3, .42, -2.5, 1.8, .05, .35, WD, '#b08b62', { occ: 1 }); [-.75, .75].forEach(i => b.box(13.3 + i, 0, -2.5, .06, .42, .3, M, '#55605e')); solid(12.4, -2.7, 14.2, -2.3, .47, null);
  for (let i = 0; i < 4; i++) { const x = 13.7 + i * .52; b.box(x, 0, -.56, .5, 1.85, .46, M, ['#5f7d86', '#587580', '#5f7d86', '#587580'][i]); b.box(x, 1.5, -.8, .28, .02, .012, W, '#1c2628'); b.box(x, 1.56, -.8, .28, .02, .012, W, '#1c2628'); b.box(x + .17, .95, -.81, .04, .1, .04, M, '#c4a24a'); } solid(13.45, -.8, 15.52, -.3, 1.85, rooms.dus);
  target('skaf', 'dus', 14.74, 1.05, -.85, .3, () => f('locker') ? null : 'Kilidli şkafa bax', A.skaf);
  dyn.steam = { g: new THREE.Group(), R: rooms.dus, when: () => f('steam') }; for (let i = 0; i < 7; i++) { const s = halo(rooms.dus, 11 + i * .75, 1 + (i % 3) * .6, -4.4 + (i % 2) * 1.2, '#cfe6e6', 2.4, .13); dyn.steam.g.add(s); } scene.add(dyn.steam.g);

  /* --- Camaşırxana --- */
  b = rooms.camas.bag; [.9, 2, 3.1].forEach((x, i) => { b.box(x, 0, 8.4, .95, 1.15, .76, M, '#dfe1da'); b.geo(cylG(.29, .29, .05, 28), x, .58, 8.01, M, '#8c9694', { rx: Math.PI / 2 }); b.geo(cylG(.23, .23, .06, 28), x, .58, 8, W, i === 2 ? '#31434d' : '#1c262b', { rx: Math.PI / 2 }); b.box(x, .96, 8.01, .8, .13, .03, W, '#3c4846'); [-.25, 0, .25].forEach(u => b.geo(cylG(.035, .035, .04, 12), x + u, 1.025, 7.99, M, '#d5a52e', { rx: Math.PI / 2 })); b.sign(x, 1.3, 8.78, .4, .1, 'n', plate('№ ' + (i + 1))); }); solid(.4, 8, 3.6, 8.8, 1.15, rooms.camas);
  target('masin', 'camas', 3.1, .8, 7.98, .4, () => f('uniform') ? null : '3 nömrəli maşına bax', A.masin);
  table(b, 1.1, 5.6, 1.7, .8, '#c2b18e'); for (let i = 0; i < 5; i++) b.box(.7, .75 + i * .05, 5.6, .6, .045, .45, CL, ['#d9d5c4', '#b9c6c4', '#d9d5c4', '#c7bfa2', '#b9c6c4'][i]); b.box(1.5, .75, 5.6, .26, .1, .14, M, '#444b4a'); 
  b.geo(cylG(.008, .008, 5.8, 5), 3.1, 2.2, 4.9, W, '#ddd8c8', { rz: Math.PI / 2 }); [[4.3, '#cfcab8'], [5.3, '#9fb0b3']].forEach(([x, c]) => b.box(x, 1.05, 4.9, .82, 1.14, .02, CL, c)); 
  b.box(5.3, 0, 7.9, .9, .75, .9, CL, '#8d7a4f', { solid: 1 }); b.geo(sphG(.4), 5.3, .75, 7.9, CL, '#d2cdbb', { s: [1, .5, 1] }); 

  /* --- Yeməkxana --- */
  b = rooms.yemek.bag; const T4 = [[15.8, 5.6], [20.8, 5.6], [15.8, 8.9], [20.8, 8.9]]; T4.forEach(([x, z], i) => { table(b, x, z, 2.2, .8, '#c9b48c'); [-.72, .72].forEach(k => { b.box(x, .42, z + k, 2.1, .05, .28, WD, '#a5895f', { occ: 1 }); [-.9, .9].forEach(u => b.box(x + u, 0, z + k, .05, .42, .22, M, '#4b5250')); solid(x - 1.05, z + k - .14, x + 1.05, z + k + .14, .47, null); });
    b.box(x, .75, z, .5, .02, .36, M, '#8f9693'); b.cyl(x, .77, z, .15, .1, .035, W, COLS[C.trays[i]][1], { n: 24 }); b.cyl(x, .785, z, .1, .1, .03, W, '#e9dcb8'); b.box(x + .2, .77, z, .02, .01, .2, M, '#d5d9d8');
    b.box(x - .7, .75, z, .04, .32, .04, M, '#4b5250'); b.sign(x - .7, 1.15, z - .022, .22, .22, 'n', tex('n' + i, () => numTex(i + 1))); b.sign(x - .7, 1.15, z + .022, .22, .22, 's', tex('n' + i, () => numTex(i + 1)));
    target('masa' + i, 'yemek', x, .85, z, .35, () => (i + 1) + ' nömrəli masaya bax', () => note('masa', i)); });
  function numTex(n) { return paper(128, 128, x => { x.textBaseline = 'middle'; tx(x, n, 64, 70, 100); }); }
  b.sign(22.98, 2.1, 7.2, .7, .7, 'w', canvasTex(256, 256, (x, w) => { x.fillStyle = '#e2dabf'; x.fillRect(0, 0, w, w); drawClock(x, w, C.clock[0], C.clock[1]); })); target('saat', 'yemek', 22.95, 2.1, 7.2, .4, () => 'Dayanmış saata bax', () => note('saat'), { reach: 4 });
  name('Mətbəx', 'yemek', 18.3, 2.45, 10.98, 'n'); b.box(19.75, 1.1, 10.95, .62, .42, .08, M, '#2c3432'); Object.values(COLS).forEach((c, i) => b.geo(cylG(.05, .05, .05, 16), 19.54 + i * .14, 1.31, 10.9, W, c[1], { rx: Math.PI / 2 }));
  target('pancer', 'yemek', 19.75, 1.31, 10.88, .3, () => f('shutter') ? null : 'Dörd rəngli düyməyə bax', A.jaluz);
  b.sign(14.8, 1.7, 10.98, 1, .75, 'n', paper(512, 384, x => { tx(x, 'Bu gün menyuda', 256, 70, 46); tx(x, '1-ci masadan başlayaraq,', 256, 170, 38, 'center', HAND, 700); tx(x, 'sıra ilə payla!', 256, 222, 38, 'center', HAND, 700); tx(x, 'Aşpaz', 256, 320, 34); })); target('menyu', 'yemek', 14.8, 1.7, 10.95, .4, () => 'Aşpazın qeydini oxu', () => note('menyu'));

  /* --- Mətbəx --- */
  b = rooms.metbex.bag; b.box(17, 0, 15.6, 1.6, .88, .7, M, '#cfd4d2', { solid: 1 }); b.box(17, .12, 15.23, 1.3, .55, .03, W, '#262d2d'); [[-.4, -.13], [.4, -.13], [-.4, .17], [.4, .17]].forEach(([i, j]) => b.cyl(17 + i, .88, 15.6 + j, .12, .12, .02, M, '#2a2f2f')); b.cyl(17.4, .9, 15.47, .17, .16, .16, M, '#aab1b0'); b.box(17, 1.9, 15.6, 1.7, .5, .75, M, '#b8bebc'); b.box(17, 2.4, 15.7, .5, .6, .5, M, '#a9b0ae');
  target('soba', 'metbex', 17, 1, 15.35, .45, () => f('melt') ? null : 'Qaz sobasına bax', A.soba);
  dyn.fire = { g: new THREE.Group(), R: rooms.metbex, when: () => f('gas') }; for (let i = 0; i < 8; i++) { const m = new THREE.Mesh(new THREE.ConeGeometry(.022, .07, 6), new THREE.MeshBasicMaterial({ color: '#5fa8ff' })); m.position.set(16.6 + Math.cos(i / 8 * TAU) * .1, .93, 15.47 + Math.sin(i / 8 * TAU) * .1); dyn.fire.g.add(m); } scene.add(dyn.fire.g);
  b.box(21.9, 0, 15.5, 1.5, .95, .85, M, '#e4e7e4', { solid: 1 }); b.box(21.9, .95, 15.5, 1.54, .07, .89, M, '#cdd3d1'); b.box(21.9, .8, 15.05, .3, .04, .05, M, '#666e6d'); b.sign(21.9, .5, 15.06, .5, .125, 'n', plate('Dondurucu', '#dfe9ee', '#28506b'));
  target('dondur', 'metbex', 21.9, .95, 15.2, .5, () => f('ice') ? null : 'Dondurucunu aç', A.dondur);
  b.box(13.7, 1, 13.8, .14, .9, .9, M, '#c7a233'); b.geo(cylG(.03, .03, 1.1, 8), 13.75, 2.4, 13.8, M, '#c7a233'); b.box(13.78, 1.1, 13.8, .02, .7, .7, W, '#2d3533'); target('qaz', 'metbex', 13.8, 1.45, 13.8, .4, () => f('gas') ? null : 'Qaz boru lövhəsinə bax', A.qaz);
  b.box(18.3, 0, 13.9, 2.2, .9, .8, M, '#bfc6c4', { solid: 1 }); b.box(18.3, .9, 13.9, 2.3, .04, .9, WD, '#d3ba8c'); [[17.6, .17], [18, .13], [19, .2]].forEach(([x, r]) => { b.cyl(x, .94, 13.9, r, r * .9, r * 1.1, M, '#a4abaa'); b.cyl(x, .94 + r * 1.1, 13.9, r * 1.02, r * 1.02, .015, M, '#8b9291'); }); for (let i = 0; i < 6; i++) { b.cyl(14.5 + i * .42, 1.62, 15.9, .012, .012, .14, M, '#777f7e'); b.cyl(14.5 + i * .42, 1.42, 15.88, .12, .1, .2, M, i % 2 ? '#a9683f' : '#aab1b0'); } b.box(15.1, 1.76, 15.9, 2.9, .04, .05, M, '#666e6d'); b.box(14.7, 0, 15.6, 2, .88, .7, M, '#cfd4d2', { solid: 1 });

  /* --- Kitabxana --- */
  b = rooms.kitab.bag; shelfBooks(b, 6.5, 5, Math.PI / 2, 2.6, 3); shelfBooks(b, 6.5, 8, Math.PI / 2, 2.6, 4); shelfBooks(b, 7.9, 9.6, Math.PI, 2, 5); shelfBooks(b, 12.2, 9.6, Math.PI, 2, 6); shelfBooks(b, 10.6, 3.5, 0, 2, 7); shelfBooks(b, 9.7, 6.4, 0, 1.6, 8); shelfBooks(b, 9.7, 6.05, Math.PI, 1.6, 9);
  b.box(10.05, 0, 9.62, 1.9, .95, .33, WD, '#6d4a30', { solid: 1 }); b.box(10.05, 1.5, 9.62, 1.9, .7, .33, WD, '#6d4a30'); b.box(10.05, .95, 9.76, 1.9, .55, .05, WD, '#3a2516');
  C.books.forEach((l, i) => { const x = 10.05 + .77 - i * .22; b.box(x, .95, 9.6, .19, .44, .26, W, ['#7b2d26', '#2f4a5c', '#445a3a', '#8b6a34'][i % 4]); b.sign(x, 1.2, 9.462, .15, .15, 'n', tex('bk' + l, () => canvasTex(64, 64, x => { x.clearRect(0, 0, 64, 64); x.fillStyle = '#f0d58a'; x.textBaseline = 'middle'; tx(x, l, 32, 36, 54); })), { cut: 1, em: .9 }); });
  target('kitab', 'kitab', 10.05, 1.2, 9.45, .5, () => f('books') ? null : 'Hərfli kitablara bax', A.kitab);
  b.box(13.05, 0, 7.6, .42, 2.1, .56, WD, '#5a3520', { solid: 1 }); b.box(13.05, 2.1, 7.6, .48, .1, .64, WD, '#472817'); b.box(12.83, .3, 7.6, .02, .95, .36, W, '#1d1510'); b.cyl(12.81, .5, 7.6, .07, .07, .015, M, '#e0b64c', { rz: Math.PI / 2 }); b.sign(12.83, 1.72, 7.6, .44, .44, 'w', canvasTex(256, 256, (x, w) => { x.fillStyle = '#5a3520'; x.fillRect(0, 0, w, w); drawClock(x, w, 12, 0); })); 
  target('qocasaat', 'kitab', 12.8, 1.6, 7.6, .45, () => f('clock') ? null : 'Qoca saata bax', A.saat);
  table(b, 11.6, 8, 1.2, .7, '#8a5f3e'); b.cyl(11.3, .75, 8, .09, .1, .03, M, '#2f4a3c'); b.cyl(11.3, .78, 8, .012, .012, .25, M, '#c8a24a'); b.cyl(11.3, 1.02, 8, .07, .16, .12, W, '#3f7a57', { em: .8 }); b.box(11.75, .75, 8.05, .34, .03, .25, W, '#efe7d0', { ry: .2 });

  /* --- Tibb otağı --- */
  b = rooms.tibb.bag; b.sign(19.6, 1.65, -6.28, .8, 1.2, 's', canvasTex(512, 768, x => { x.fillStyle = '#fbfaf3'; x.fillRect(0, 0, 512, 768); x.fillStyle = '#16191a'; let y = 0; C.chart.forEach((r, i) => { const s = [150, 112, 88, 72, 60, 50, 42][i]; y += s * .82 + 22; tx(x, r.join(i ? ' ' : ''), 270, y, s, 'center', 'Arial'); x.fillStyle = '#b02a20'; tx(x, i + 1, 40, y - 4, 26); x.fillStyle = '#16191a'; }); }), { em: 1 }); target('cedvelgoz', 'tibb', 19.6, 1.65, -6.25, .5, () => 'Göz cədvəlinə bax', () => note('goz'), { reach: 3 });
  [[22.3, -4.9], [22.3, -2.9]].forEach(([x, z]) => { b.box(x, .5, z, .95, .16, 1.0, CL, '#e8ebe6'); b.box(x, .34, z, 1, .16, 1.05, M, '#9fb0ac', { occ: 1 }); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([i, j]) => b.box(x + i * .45, 0, z + j * .47, .05, .34, .05, M, '#8a9a97')); solid(x - .5, z - .53, x + .5, z + .53, .7, null); b.geo(sphG(.18), x + .28, .7, z, CL, '#ffffff', { s: [.8, .4, 1.5] }); });
  b.box(16.86, 0, -3.6, .5, 1.95, 1.1, M, '#e9ece8', { solid: 1 }); [-.27, .27].forEach(k => b.box(17.12, 1, -3.6 + k, .02, .8, .46, W, '#7fa3a5')); b.box(17.13, .92, -3.6, .04, .1, .3, M, '#8d7a3a'); b.box(17.12, 1.5, -3.6, .025, .26, .08, W, '#c23a30'); b.box(17.12, 1.59, -3.6, .025, .08, .26, W, '#c23a30');
  target('derman', 'tibb', 17.15, 1.05, -3.6, .45, () => f('cab') ? null : 'Dərman şkafına bax', A.derman);
  table(b, 17.9, -5.9, 1.6, .7, '#cfd6d2', .85); b.cyl(17.6, .85, -5.9, .07, .07, .26, W, '#9fd0d8', { n: 20 }); b.cyl(17.9, .85, -5.9, .055, .055, .17, W, '#9fd0d8', { n: 20 }); b.cyl(18.3, .85, -5.85, .035, .06, .14, W, '#d9a24c'); target('olcu', 'tibb', 17.75, 1, -5.9, .4, () => f('dose') ? null : 'Ölçü qablarına bax', A.olcu);
  table(b, 21.9, -.85, 1.3, .65, '#a88a62'); chair(b, 21.9, -1.5, 0); b.sign(21.8, .756, -.85, .3, .4, 'u', paper(256, 340, x => { tx(x, 'Resept', 128, 60, 44); tx(x, 'Şkaf: ' + C.row, 128, 160, 60, 'center', HAND); }), { rz: 0 }); target('resept', 'tibb', 21.8, .8, -.85, .3, () => 'Resepti oxu', () => note('resept'));

  /* --- Nəzarət postu --- */
  b = rooms.post.bag; table(b, 26.3, -1.45, 3.2, .8, '#6d7a80'); const mon = (x, y, s) => { b.box(x, y, -1.65, .62, .42, .08, W, '#14181a'); b.sign(x, y + .21, -1.605, .56, .36, 's', tex('mon' + s, () => canvasTex(256, 160, (c, w, h) => { const r = rng(s * 91); c.fillStyle = '#0d2630'; c.fillRect(0, 0, w, h); c.strokeStyle = '#5fb0c0'; c.lineWidth = 2; c.beginPath(); [[0, 0, 80, 50], [w, 0, w - 80, 50], [0, h, 80, h - 45], [w, h, w - 80, h - 45]].forEach(q => { c.moveTo(q[0], q[1]); c.lineTo(q[2], q[3]); }); c.strokeRect(80, 50, w - 160, h - 95); c.stroke(); for (let i = 0; i < 5; i++) { c.fillStyle = `rgba(120,210,220,${r() * .4})`; c.fillRect(r() * w, r() * h, 10 + r() * 40, 6 + r() * 30); } c.fillStyle = '#e6574a'; c.beginPath(); c.arc(16, 16, 6, 0, TAU); c.fill(); c.fillStyle = '#cfeef2'; tx(c, 'KAM ' + s, 244, 24, 20, 'right'); })), { em: 1.6 }); };
  [25.2, 25.9, 26.6, 27.3].forEach((x, i) => { mon(x, .82, i + 1); mon(x, 1.32, i + 5); });
  const gd = people.sleep = person({ guard: 1, shirt: '#2f4766', pants: '#1f2c40', skin: '#c58f6c', hair: '#2a201a' }); gd.R = rooms.post; gd.g.position.set(26.3, -.42, -.55); gd.g.rotation.y = Math.PI; gd.legs.forEach(l => l.rotation.x = -1.45); gd.body.rotation.x = .62; gd.head.rotation.x = .5; gd.arms.forEach((a, i) => { a.rotation.x = -1.35; a.rotation.z = (i ? -1 : 1) * .35; a.fore.rotation.x = -.5; }); scene.add(gd.g); chair(b, 26.3, -.42, Math.PI, '#2b3133'); solid(26, -.9, 26.6, -.1, 1.3, null);
  target('kart', 'post', 26.5, .75, -.4, .4, () => f('card') ? null : 'Yatan nəzarətçinin kartına bax', A.kart);
  b.box(28.5, 1.1, -1.95, .8, .8, .09, M, '#39464c'); for (let i = 0; i < 9; i++) b.geo(cylG(.055, .055, .04, 14), 28.3 + i % 3 * .2, 1.3 + (i / 3 | 0) * .2, -1.89, W, C.lights >> i & 1 ? '#d23c2e' : '#3f8a5a', { rx: Math.PI / 2, em: .8 }); target('lazer', 'post', 28.5, 1.5, -1.88, .45, () => f('lasers') ? null : 'Lazer lövhəsinə bax', A.lazer);
  b.box(24.6, .9, 4.35, 1.6, .05, .3, WD, '#6d4a30'); b.box(24.6, .95, 4.33, .7, .36, .22, W, '#4a3024'); b.box(24.75, 1.03, 4.21, .3, .2, .01, W, '#e0c98c', { em: .8 }); b.geo(cylG(.09, .09, .02, 18), 24.42, 1.13, 4.21, W, '#1d1613', { rx: Math.PI / 2 }); b.cyl(24.9, 1.31, 4.35, .006, .006, .6, M, '#cccccc', { rz: .2, n: 5 }); target('radio', 'post', 24.6, 1.12, 4.2, .4, () => f('radio') ? 'Radionu yenidən dinlə' : 'Radionu sazla', A.radio);
  b.sign(27.4, 1.6, 4.48, .9, .6, 'n', paper(512, 340, x => { tx(x, 'Direktorun açarı', 256, 60, 42); drawKey(x, 60, 170, 390, C.key); }, '#dfe6e2')); target('acarsekil', 'post', 27.4, 1.6, 4.46, .4, () => 'Açar sxeminə bax', () => note('acar'));

  /* --- B bloku --- */
  b = rooms.korb.bag; name('Elektrik otağı', 'korb', 32.58, 2.45, -3, 'w'); name('Emalatxana', 'korb', 32.58, 2.45, 5.5, 'w'); name('Direktor', 'korb', 29.62, 2.45, 7.6, 'e'); name('Arxiv', 'korb', 29.62, 2.45, 13.5, 'e'); name('Həyət', 'korb', 31.1, 2.45, 16.28, 'n'); name('Nəzarət postu', 'korb', 29.62, 2.45, 1.5, 'e');
  [-.1, 3.1].forEach(z => { for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(cylG(.008, .008, 3, 5), new THREE.MeshBasicMaterial({ color: '#ff3b2a', transparent: true, blending: THREE.AdditiveBlending })); m.rotation.z = Math.PI / 2; m.position.set(31.1, .3 + i * .42, z); const h = new THREE.Mesh(cylG(.035, .035, 3, 6), new THREE.MeshBasicMaterial({ color: '#ff2a1a', transparent: true, opacity: .22, blending: THREE.AdditiveBlending, depthWrite: false })); m.add(h); scene.add(m); lasers.push(m); } [29.65, 32.55].forEach(x => b.box(x, .15, z, .08, 2, .12, M, '#22282a')); lasers.push({ s: solid(29.6, z - .06, 32.6, z + .06, 2.2, null, { see: true }) }); });
  target('ana-lazer', 'korb', 31.1, 1.2, 3.1, .6, () => f('lasers') ? null : 'Lazer şüalarına bax', () => say('Şüalara toxunsam, həyəcan siqnalı işə düşəcək. Söndürmə lövhəsi nəzarət postundadır.'));

  /* --- Elektrik --- */
  b = rooms.elektrik.bag; b.box(37.4, .5, -3.2, .2, 1.7, 1.9, M, '#6d756f'); b.box(37.29, 1, -3.2, .02, .9, 1.2, W, '#1f2523'); for (let i = 0; i < 6; i++) b.box(37.27, 1.2, -3.65 + i * .18, .04, .3, .1, W, '#d8cfae'); b.box(37.28, 1.68, -3.2, .02, .14, .5, W, '#c23a30', { em: .6 }); target('qoruyucu', 'elektrik', 37.25, 1.35, -3.2, .5, () => f('fuses') ? null : 'Elektrik lövhəsinə bax', A.qoruyucu);
  b.box(33.6, 0, -5.4, 1.1, 1.5, .9, M, '#7a8a5c', { solid: 1 }); b.box(35.4, 0, -5.5, 1.6, 1.1, .8, M, '#5d6a72', { solid: 1 }); for (let i = 0; i < 4; i++) b.geo(cylG(.05, .05, 4.6, 8), 35.2, 2.8 - i * .12, -5.9, M, ['#a33a2c', '#2d2f31', '#c79a30', '#3c6a8c'][i], { rz: Math.PI / 2 }); b.sign(33.6, 1, -4.94, .4, .4, 's', canvasTex(128, 128, x => { x.fillStyle = '#e2b12f'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#15181a'; x.beginPath(); [[72, 12], [34, 72], [60, 72], [50, 116], [94, 52], [66, 52]].forEach(p => x.lineTo(...p)); x.fill(); }));

  /* --- Emalatxana --- */
  b = rooms.emal.bag; b.box(39.9, 0, 6.8, 1.0, .9, 1.6, M, '#4c6b58', { solid: 1 }); b.box(40, .9, 6.6, .5, .55, .6, M, '#5a7d67'); b.geo(cylG(.13, .13, .05, 22), 39.72, 1.1, 6.6, M, '#c9cdcb', { rz: Math.PI / 2 }); b.box(39.5, .9, 7.25, .25, .12, .3, M, '#33403a'); b.sign(39.39, .5, 6.8, .6, .3, 'w', canvasTex(256, 128, x => { x.fillStyle = '#d8d3bf'; x.fillRect(0, 0, 256, 128); x.fillStyle = '#23322d'; tx(x, 'Açar dəzgahı', 128, 50, 34); tx(x, `Cərəyan: ${C.amp} A`, 128, 100, 38); })); target('dezgah', 'emal', 39.5, 1.05, 6.8, .55, () => f('key') ? null : 'Açar dəzgahına bax', A.dezgah);
  b.sign(36, 1.7, 3.62, .75, .95, 's', paper(384, 486, x => { x.fillStyle = '#a7382d'; x.fillRect(0, 0, 384, 96); x.fillStyle = '#fff'; const m = MONTHS[C.bday[1] - 1]; tx(x, m[0].toLocaleUpperCase('az') + m.slice(1), 192, 66, 54); x.fillStyle = '#22281f'; for (let i = 0; i < 30; i++) tx(x, i + 1, 50 + i % 7 * 47, 140 + (i / 7 | 0) * 46, 27, 'center', FONT, 500); const i = C.bday[0] - 1; x.strokeStyle = '#c22a1f'; x.lineWidth = 5; x.beginPath(); x.ellipse(50 + i % 7 * 47, 131 + (i / 7 | 0) * 46, 24, 21, .2, 0, TAU); x.stroke(); x.fillStyle = '#c22a1f'; tx(x, 'Direktorun ad günü!', 192, 400, 40, 'center', HAND); tx(x, `doğulub: 19${C.bday[2]}`, 192, 446, 38, 'center', HAND); })); target('teqvim', 'emal', 36, 1.7, 3.65, .45, () => 'Divar təqviminə bax', () => note('teqvim'));
  table(b, 36, 9.6, 3, .7, '#8c6d49', .9); b.box(35.2, .9, 9.6, .5, .25, .3, M, '#a63a2c'); b.box(36.9, .9, 9.6, .3, .22, .22, M, '#3c5a70'); b.box(36, 1.5, 9.95, 2.6, .9, .04, WD, '#a5835a'); [[35, .5], [35.4, .4], [35.8, .55], [36.4, .35], [36.8, .5]].forEach(([x, l], i) => { b.box(x, 1.65, 9.9, .04, l, .04, i % 2 ? WD : M, i % 2 ? '#c08a4e' : '#8f9896'); b.box(x, 1.65 + l, 9.9, .16, .07, .05, M, '#5c6664'); });
  prop('lentA', 'emal', 36.05, .93, 9.5, k => k.geo(geo('lent', () => new THREE.TorusGeometry(.055, .028, 8, 22)), 0, 0, 0, W, '#e8d9a0', { rx: Math.PI / 2 }), () => !f('tape')); target('lent', 'emal', 36.05, .95, 9.5, .25, () => f('tape') ? null : 'Şəffaf lenti götür', A.lent);
  b.box(35, 0, 6.9, 1.5, .85, .8, WD, '#8c6d49', { solid: 1 }); b.box(35.3, .85, 6.9, .3, .18, .2, M, '#44606e'); b.box(34.7, .85, 6.9, .5, .03, .3, M, '#9aa3a1', { ry: .4 });

  /* --- Direktor --- */
  b = rooms.direktor.bag; b.face(1, 1, .012, 6.4, 9.2, 24.4, 28, CL, '#6d2a26', .3); b.face(1, 1, .014, 6.55, 9.05, 24.55, 27.85, CL, '#84382f', .3);
  b.box(25.4, 0, 7.8, .85, .76, 1.9, WD, '#6d3d25', { solid: 1 }); b.box(25.4, .76, 7.8, .95, .05, 2, WD, '#5a2f1b'); chair(b, 24.5, 7.8, Math.PI / 2, '#3a2018'); b.cyl(25.35, .81, 8.5, .1, .11, .03, M, '#c8a24a'); b.cyl(25.35, .84, 8.5, .012, .012, .28, M, '#c8a24a'); b.cyl(25.35, 1.1, 8.5, .08, .17, .13, W, '#3f7a57', { em: .9 }); b.box(25.45, .81, 7.75, .3, .02, .4, W, '#efe7d0');
  b.cyl(25.5, .81, 7.15, .04, .034, .11, W, '#cfe5ea', { n: 20 }); target('stekan', 'direktor', 25.5, .88, 7.15, .22, () => f('print') ? null : 'Stəkana bax', A.stekan);
  C.port.forEach((e, i) => { const x = 24.3 + i; b.box(x, 1.3, 4.83, .66, .92, .05, WD, '#b5893f'); b.sign(x, 1.82, 4.862, .56, .7, 's', canvasTex(256, 320, c => drawFace(c, 128, 160, 2.15, i))); b.sign(x, 1.375, 4.862, .5, .125, 's', plate(`${C.eras[e][0]}–${C.eras[e][1]}`, '#d8b65a', '#2a1c0c')); target('port' + i, 'direktor', x, 1.7, 4.88, .28, () => f('port') ? null : `Portret: ${C.eras[e][0]}–${C.eras[e][1]}`, () => A.portret(e)); });
  prop('sekil', 'direktor', 23.33, 1.2, 9.4, k => { k.box(0, 0, 0, .05, .75, 1, WD, '#b5893f'); k.sign(.03, .375, 0, .88, .62, 'e', canvasTex(256, 180, x => { const g = x.createLinearGradient(0, 0, 0, 180); g.addColorStop(0, '#e8b98a'); g.addColorStop(.55, '#d98d6a'); g.addColorStop(.56, '#3d6f86'); g.addColorStop(1, '#1f4256'); x.fillStyle = g; x.fillRect(0, 0, 256, 180); x.fillStyle = '#f6e6bf'; x.beginPath(); x.arc(170, 84, 18, 0, TAU); x.fill(); x.fillStyle = '#2d3a35'; x.beginPath(); x.moveTo(0, 100); x.lineTo(60, 60); x.lineTo(120, 100); x.fill(); })); }, () => !f('port')); target('sekil', 'direktor', 23.4, 1.57, 9.4, .4, () => f('port') ? null : 'Dəniz mənzərəsinə bax', () => say('Şəkil divara möhkəm bağlanıb, arxasından zəif uğultu gəlir. Onu nəsə buraxmalıdır. Portretlərin üstündə toz yoxdur, tez-tez basılıblar.'));
  b.box(23.32, 1.22, 9.4, .06, .68, .68, M, '#4c5557'); b.geo(cylG(.13, .13, .05, 24), 23.38, 1.56, 9.32, M, '#c9cdcb', { rz: Math.PI / 2 }); b.box(23.38, 1.45, 9.62, .05, .2, .05, M, '#d8b45a'); target('seyf', 'direktor', 23.42, 1.56, 9.4, .35, () => f('port') && !f('safe') ? 'Seyfə bax' : null, A.seyf);
  shelfBooks(b, 28.2, 10.3, Math.PI, 1.8, 21); b.cyl(23.7, 0, 5.4, .16, .12, .35, W, '#8a4a30'); for (let i = 0; i < 9; i++) b.geo(sphG(.16), 23.7 + Math.cos(i * 2.4) * .18, .6 + i * .07, 5.4 + Math.sin(i * 2.4) * .18, W, i % 2 ? '#3f6a3d' : '#51804a', { s: [.5, 1.2, .3], ry: i * 2.4 }); solid(23.5, 5.2, 23.9, 5.6, 1, null);

  /* --- Arxiv --- */
  b = rooms.arxiv.bag; for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { const n = j * 6 + i + 1, z = 15.45 - i * .8; b.box(23.62, j * .55, z, .6, .54, .78, M, ['#6e7f72', '#66776a'][(i + j) % 2]); b.box(23.94, j * .55 + .14, z, .03, .04, .2, M, '#c4a24a'); b.sign(23.925, j * .55 + .36, z, .24, .12, 'e', tex('dr' + n, () => canvasTex(128, 64, x => { x.fillStyle = '#efe7d0'; x.fillRect(0, 0, 128, 64); x.fillStyle = '#22281f'; x.textBaseline = 'middle'; tx(x, n, 64, 35, 52); }))); } solid(23.3, 11, 23.95, 15.9, 2.2, rooms.arxiv);
  target('siyirtme', 'arxiv', 23.95, 1.2, 13.4, 1.1, () => f('file') ? null : 'Qovluq siyirtmələrinə bax', A.arxiv, { reach: 2.8 });
  b.sign(26.3, 1.7, 10.82, 1.1, .55, 's', paper(512, 256, x => { tx(x, 'Qovluq necə tapılır?', 256, 60, 42); tx(x, 'Məhbus nömrəsinin rəqəmlərini', 256, 136, 40, 'center', HAND); tx(x, 'topla, cəm siyirtmənin nömrəsidir', 256, 186, 40, 'center', HAND); })); target('qayda', 'arxiv', 26.3, 1.7, 10.85, .45, () => 'Arxiv qaydasını oxu', () => note('qayda'));
  b.sign(26.3, 1.65, 16.28, 1.1, 1.1, 'n', paper(512, 512, x => { tx(x, 'Morze: rəqəmlər', 256, 54, 42); MORSE.forEach((m, i) => { const X = i < 5 ? 40 : 280, Y = 120 + i % 5 * 80; tx(x, i, X, Y, 52, 'left'); [...m].forEach((c, k) => { x.beginPath(); c === '.' ? x.arc(X + 60 + k * 32, Y - 16, 7, 0, TAU) : x.rect(X + 47 + k * 32, Y - 21, 26, 10); x.fill(); }); }); })); target('morze', 'arxiv', 26.3, 1.65, 16.25, .5, () => 'Morze cədvəlinə bax', () => note('morze'));
  table(b, 27.6, 13.5, 1, 1.4, '#7d6a4c'); for (let i = 0; i < 4; i++) b.box(27.5, .75 + i * .04, 13.2, .3, .035, .4, W, ['#c9b487', '#bda678', '#d3c096', '#c9b487'][i], { ry: i * .15 });

  /* --- Həyət --- */
  b = rooms.heyet.bag; const yl = (x, z, i) => { lamp(rooms.heyet, x, z, '#ffc98a', i, { hide: 1, y: 3.4 }); b.sph(x, 3.35, z, .11, W, '#ffd9a0', { em: 6 }); halo(rooms.heyet, x, 3.35, z, '#ffc98a', 2.4, .6); };
  yl(31.1, 17.2, 7); yl(33, 39.4, 9); b.cyl(31.1, 3.4, 16.9, .03, .03, .1, M, '#333333'); 
  for (const [x, z, w, d] of [[33, 16.65, 26, .1], [33, 39.95, 26, .1]]) for (let i = 0; i < 3; i++) b.box(x, 6.05 + i * .16, z, w, .015, .015, M, '#9aa3a6', { seg: 3 }); for (const x of [20.05, 45.95]) for (let i = 0; i < 3; i++) b.box(x, 6.05 + i * .16, 28.3, .015, .015, 23.4, M, '#9aa3a6', { seg: 3 });
  /* basketbol və tablo */
  b.face(1, 1, .01, 22, 34, 21.4, 21.48, W, '#d8d8cf', 2); b.face(1, 1, .01, 22, 34, 28.4, 28.48, W, '#d8d8cf', 2); b.cyl(21.2, 0, 28, .06, .06, 3.2, M, '#6d7677', { n: 8 }); b.box(21.6, 2.8, 28, .05, .9, 1.5, W, '#d9dad2'); b.geo(geo('hoop', () => new THREE.TorusGeometry(.23, .015, 6, 22)), 21.88, 2.95, 28, M, '#d2582c', { rx: Math.PI / 2 }); solid(21.05, 27.85, 21.35, 28.15, 3, rooms.heyet);
  b.box(20.12, 1.5, 24.4, .16, 1.1, 2.4, W, '#15191b'); b.sign(20.21, 2.05, 24.4, 2.2, .95, 'e', canvasTex(512, 220, x => { x.fillStyle = '#101416'; x.fillRect(0, 0, 512, 220); x.fillStyle = '#ffb13c'; tx(x, C.score[0], 130, 170, 150, 'center', 'Consolas,monospace'); tx(x, C.score[1], 382, 170, 150, 'center', 'Consolas,monospace'); tx(x, ':', 256, 155, 120); x.fillStyle = '#d7d9d2'; tx(x, 'A blok', 130, 40, 30); tx(x, 'B blok', 382, 40, 30); }), { em: 2 }); target('tablo', 'heyet', 20.25, 2.05, 24.4, .9, () => 'Hesab tablosuna bax', () => note('tablo'), { reach: 6 });
  /* örtüklər və konteynerlər */
  const cont = (x, z, w, d, h, c) => { b.box(x, 0, z, w, h, d, M, c, { solid: 1, seg: .8 }); const n = Math.round(Math.max(w, d) / .4); for (let i = 0; i < n; i++) { const u = (i + .5) / n - .5; w > d ? [-1, 1].forEach(s => b.box(x + u * w, .1, z + s * d / 2, .14, h - .2, .06, M, c)) : [-1, 1].forEach(s => b.box(x + s * w / 2, .1, z + u * d, .06, h - .2, .14, M, c)); } };
  cont(28.5, 22.5, 1.6, 3.6, 2.2, '#4f6f63'); cont(37.5, 24, 3.6, 1.6, 2.2, '#8a5a3a'); cont(33, 29.5, 3.8, 1.6, 2.2, '#465d74'); cont(26, 34, 3.6, 1.6, 2.2, '#8a5a3a'); cont(40.5, 33, 1.6, 3.8, 2.2, '#4f6f63'); [[36.2, 21.2], [30.6, 33.2], [35.8, 35], [43, 28.5]].forEach(([x, z], i) => { b.box(x, 0, z, .9, .9, .9, WD, '#9c7a50', { solid: 1, ry: 0 }); b.box(x + .1, .9, z, .6, .6, .6, WD, '#a5835a', { ry: .3 + i }); });
  /* alət qutusu */
  b.box(45, 0, 23, .8, .7, 1.4, M, '#a63a2c', { solid: 1 }); b.box(45, .7, 23, .84, .06, 1.44, M, '#7f2c22'); b.box(44.58, .45, 23, .04, .16, .14, M, '#d8b45a'); b.box(45.2, 2.6, 23, 1.5, .06, 3, M, '#5a6466'); [21.6, 24.4].forEach(z => b.box(44.55, 0, z, .06, 2.6, .06, M, '#5a6466')); target('qutu', 'heyet', 44.7, .7, 23, .45, () => f('tool') ? null : 'Alət qutusuna bax', A.qutu);
  /* qüllələr və işıq dirəkləri */
  [[20.6, 39.4], [45.4, 39.4]].forEach(([x, z], i) => { b.box(x, 0, z, 1.1, 7, 1.1, T_.brick(), '#9a8a80', { seg: 1.4 }); b.box(x, 7, z, 2.2, .15, 2.2, M, '#47514f'); b.box(x, 7.15, z, 1.8, 1.7, 1.8, W, '#c9a45c', { em: .55 }); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, c]) => b.box(x + a * .9, 7.15, z + c * .9, .14, 1.7, .14, M, '#2f3736')); b.box(x, 8.85, z, 2.5, .2, 2.5, M, '#2f3736'); solid(x - .55, z - .55, x + .55, z + .55, 7, null);
    const sp = { ph: i * 2.6, i, from: new THREE.Vector3(x + (i ? -1 : 1), 8.2, z - 1), x: 0, z: 0 }; sp.disc = new THREE.Mesh(new THREE.CircleGeometry(2.1, 36), new THREE.MeshBasicMaterial({ map: haloTex(), color: '#fff2c4', transparent: true, opacity: .95, blending: THREE.AdditiveBlending, depthWrite: false })); sp.disc.rotation.x = -Math.PI / 2; sp.disc.scale.set(1.45, 1.45, 1); sp.cone = new THREE.Mesh(new THREE.CylinderGeometry(.12, 1.9, 1, 26, 1, true).translate(0, -.5, 0), new THREE.MeshBasicMaterial({ color: '#fff0c0', transparent: true, opacity: .085, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); sp.cone.position.copy(sp.from); scene.add(sp.disc, sp.cone); spots.push(sp); });
  name('Çıxış', 'heyet', 33, 2.95, 39.98, 'n', 1.6);
  const dg = people.dog = dogMesh(); dg.R = rooms.heyet; dg.g.position.set(33, 0, 38.6); dg.g.rotation.y = Math.PI; scene.add(dg.g); dg.s = solid(31.6, 38.2, 34.4, 38.9, 1, null, { see: true }); target('it', 'heyet', 33, .7, 38.6, .5, () => f('dog') ? null : 'Gözətçi itinə yaxınlaş', A.it, { reach: 3 });
  b.box(32.2, 0, 39.7, .5, .5, .5, WD, '#6d4a30'); 
  prop('zencirA', 'heyet', 33, 1.05, 40.02, k => { for (let i = 0; i < 7; i++) k.geo(geo('ln', () => new THREE.TorusGeometry(.035, .011, 6, 12)), -.18 + i * .06, Math.sin(i / 6 * Math.PI) * -.07, 0, M, '#c0c5c4', { ry: i % 2 ? Math.PI / 2 : 0 }); k.box(0, -.22, 0, .1, .11, .05, M, '#c4a24a'); }, () => !f('chain')); target('zencir', 'heyet', 33, 1.05, 40, .4, () => f('chain') ? null : f('dog') ? 'Zəncirə bax' : null, A.zencir);

  /* --- Buraxılış məntəqəsi --- */
  b = rooms.qapi.bag; [[29.4, 47.5], [36.6, 47.5]].forEach(([x, z]) => { lamp(rooms.qapi, x, z - .3, '#ffd6a0', 9, { hide: 1, y: 4 }); b.sph(x, 4, z, .12, W, '#ffd9a0', { em: 6 }); halo(rooms.qapi, x, 4, z, '#ffc98a', 2.6, .6); });
  b.box(30.2, 0, 47.6, .3, 1.15, .3, M, '#39464c', { solid: 1 }); b.box(30.2, 1.15, 47.55, .36, .08, .32, W, '#101416'); b.sign(30.2, 1.236, 47.55, .22, .22, 'u', canvasTex(128, 128, x => { x.fillStyle = '#0d2a22'; x.fillRect(0, 0, 128, 128); x.strokeStyle = '#6df0b0'; x.lineWidth = 4; for (let i = 0; i < 5; i++) { x.beginPath(); x.ellipse(64, 72, 10 + i * 9, 14 + i * 10, 0, Math.PI * .95, TAU + .15); x.stroke(); } }), { em: 1.8 }); target('skaner', 'qapi', 30.2, 1.25, 47.5, .35, () => f('scan') ? null : 'Barmaq izi oxuyucusuna bax', A.skaner);
  b.box(35.8, 0, 47.4, 1.2, .95, .55, M, '#39464c', { solid: 1 }); Object.keys(COLS).forEach((k, i) => { b.geo(cylG(.015, .015, .28, 8), 35.4 + i * .27, 1.08, 47.35, M, '#c9cdcb', { rx: -.3 }); b.sph(35.4 + i * .27, 1.22, 47.31, .045, W, COLS[k][1]); }); target('qollar', 'qapi', 35.8, 1.15, 47.25, .5, () => f('gate') ? null : 'Qapı qollarına bax', A.qollar);
  b.box(29.6, 0, 42.5, 1.1, 2.4, 2, M, '#51626a', { solid: 1 }); b.box(30.16, 1.1, 42.5, .03, .8, 1.5, W, '#e0b768', { em: .5 }); for (let i = 0; i < 10; i++) b.face(1, 1, .012, 44.8, 45.2, 30.2 + i * .56, 30.2 + i * .56 + .28, W, '#d9b23a', 1);

  /* --- Azadlıq --- */
  b = rooms.azad.bag; b.face(1, 1, .01, 48.3, 170, 30.9, 35.1, T_.asph(), '#6f7174', 2); for (let i = 0; i < 38; i++) b.face(1, 1, .02, 50 + i * 3, 51.6 + i * 3, 32.92, 33.08, W, '#e8e2c8', 2); b.face(2, 1, 48.3, -80, 30.8, 0, 6, T_.brick(), '#a99a90', 1.4); b.face(2, 1, 48.3, 35.2, 146, 0, 6, T_.brick(), '#a99a90', 1.4); b.face(2, 1, 48.3, 30.8, 35.2, 4, 6, T_.brick(), '#a99a90', 1.4); solid(8, 48.1, 30.8, 48.3, 6, null); solid(35.2, 48.1, 58, 48.3, 6, null);
  const tr = rng(5); for (let i = 0; i < 40; i++) { const s = i % 2 ? 1 : -1, x = 33 + s * (4 + tr() * 17), z = 53 + tr() * 54, h = 1.6 + tr() * 1.6; b.cyl(x, 0, z, .07, .12, h, WD, '#5a4430', { n: 7 }); [0, 1, 2].forEach(k => b.geo(geo('tc', () => new THREE.ConeGeometry(1, 1.5, 8)), x, h + k * .75, z, W, ['#3d5a42', '#486a4a', '#557a53'][k], { s: [1.1 - k * .26, 1, 1.1 - k * .26] })); }
  solid(27, 48.3, 27.2, 110, 6, null); solid(38.8, 48.3, 39, 110, 6, null); 

  for (const k in rooms) shell(rooms[k]); for (const k in rooms) rooms[k].bag.build(); for (const k in doors) buildDoor(doors[k]);
  buildSky();
}
function drawKey(x, X, Y, w, cuts, col = '#3b4a48') {
  x.save(); x.translate(X, Y); x.fillStyle = col; const s = w / 390; x.scale(s, s); x.beginPath(); x.arc(45, 20, 45, 0, TAU); x.arc(38, 20, 17, 0, TAU, true); x.fill(); x.fillRect(86, 0, 14, 40);
  x.beginPath(); x.moveTo(98, 8); x.lineTo(380, 8); x.lineTo(392, 20); x.lineTo(380, 36); cuts.slice().reverse().forEach((c, i) => { const a = 360 - i * 54, d = 36 + (5 - c) * 11; x.lineTo(a, d); x.lineTo(a - 34, d); }); x.lineTo(98, 36); x.fill();
  x.fillStyle = '#8b2b22'; cuts.forEach((c, i) => tx(x, c, 360 - (4 - i) * 54 - 17, 128, 30)); x.restore();
}
function buildSky() {
  const g = sky = new THREE.Group(); g.day = { value: 0 };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(150, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { k: g.day }, vertexShader: 'varying vec3 p; void main(){ p=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform float k; varying vec3 p; void main(){ float h=clamp(p.y,0.,1.); float s=max(0.,dot(normalize(p),normalize(vec3(.12,.05,1.)))); vec3 n=mix(vec3(.10,.15,.25),vec3(.015,.03,.075),pow(h,.45)); vec3 d=mix(vec3(1.,.66,.38),vec3(.24,.4,.62),pow(h,.42))+vec3(1.,.6,.25)*pow(s,60.)*.8+vec3(.5,.22,.08)*pow(s,6.)*.6; gl_FragColor=vec4(mix(n,d,k),1.); }' }));
  dome.renderOrder = -5; g.add(dome); const r = rng(9), P = []; for (let i = 0; i < 700; i++) { const a = r() * TAU, e = Math.asin(.06 + r() * .94); P.push(Math.cos(a) * Math.cos(e) * 140, Math.sin(e) * 140, Math.sin(a) * Math.cos(e) * 140); }
  const sgm = new THREE.BufferGeometry(); sgm.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.stars = new THREE.Points(sgm, new THREE.PointsMaterial({ color: '#dfe8ff', size: 1.5, sizeAttenuation: false, transparent: true })); g.add(g.stars);
  g.moon = new THREE.Mesh(new THREE.CircleGeometry(5, 32), new THREE.MeshBasicMaterial({ color: '#f3efd9', transparent: true })); g.moon.position.set(-60, 85, -70); g.moon.lookAt(0, 0, 0); g.add(g.moon); const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: '#9db8e8', transparent: true, opacity: .4, blending: THREE.AdditiveBlending, depthWrite: false })); h.scale.set(46, 46, 1); h.position.copy(g.moon.position); g.add(h);
  const hill = new THREE.Shape(); hill.moveTo(-200, -5); for (let i = -200; i <= 200; i += 8) hill.lineTo(i, 6 + Math.sin(i * .05) * 4 + Math.sin(i * .13 + 1) * 2); hill.lineTo(200, -5); g.hills = new THREE.Mesh(new THREE.ShapeGeometry(hill), new THREE.MeshBasicMaterial({ color: '#1a2433' })); g.hills.position.set(33, 0, 135); g.hills.rotation.y = Math.PI; g.add(g.hills); scene.add(g);
}
