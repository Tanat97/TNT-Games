/* GİZLƏN QAÇ — toxunmuş dünya: ilmə toxumaları, 5 məkan, şüa, toqquşma və yol tapma.
   Hər səthin rəngi həm ekranda, həm də hesabda eyni massivdən oxunur: pipet və botlar gördüyünüz rəngi görür. */
'use strict';
const TPM = 14, TS = 64, TAU = Math.PI * 2;
const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const noise = (x, y, s = 0) => { let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

/* ---------- toxumalar: f(x, y) → '#rrggbb', y aşağıdan yuxarı ---------- */
const TEX = {};
function T(name, f, w = TS, h = TS, grain = 9) { TEX[name] = { name, f, w, h, grain, data: null }; }
function texData(name) {
  const t = TEX[name]; if (!t) throw new Error('tex ' + name);
  if (!t.data) {
    t.data = new Uint8Array(t.w * t.h * 3); let s = 0; for (const c of name) s = s * 31 + c.charCodeAt(0) | 0;
    for (let y = 0; y < t.h; y++) for (let x = 0; x < t.w; x++) { const c = hex(t.f(x, y)), g = (noise(x, y, s % 97) - .5) * t.grain; for (let k = 0; k < 3; k++) t.data[(y * t.w + x) * 3 + k] = clamp(c[k] + g, 0, 255); }
  }
  return t;
}
/* Kiçik bir ilmə: işıqlı sol, kölgəli sağ çiyin */
function knot(c, X, Y, S, r, g, b) {
  c.fillStyle = `rgb(${r | 0},${g | 0},${b | 0})`; c.fillRect(X, Y, S, S);
  c.fillStyle = 'rgba(255,255,255,.10)'; c.fillRect(X, Y, S / 2, S / 2);
  c.fillStyle = 'rgba(0,0,0,.13)'; c.fillRect(X, Y + S * .75, S, S * .25);
}
function texCanvas(name) {
  const t = texData(name), S = 4, cv = document.createElement('canvas'); cv.width = t.w * S; cv.height = t.h * S; const c = cv.getContext('2d');
  for (let y = 0; y < t.h; y++) for (let x = 0; x < t.w; x++) { const i = (y * t.w + x) * 3; knot(c, x * S, (t.h - 1 - y) * S, S, t.data[i], t.data[i + 1], t.data[i + 2]); }
  return cv;
}
const pick = (a, x, y, s) => a[Math.floor(noise(x, y, s) * a.length)];
const planks = (cols, line, w = 8, L = 32) => (x, y) => { const k = Math.floor(x / w), o = (k * 13) % L; return x % w === 0 || (y + o) % L === 0 ? line : cols[(k * 5 + Math.floor((y + o) / L) * 3) % cols.length]; };
const bricks = (cols, line, w = 16, h = 8) => (x, y) => { const r = Math.floor(y / h), X = x + (r % 2) * w / 2; return y % h === 0 || X % w === 0 ? line : pick(cols, Math.floor(X / w) % (TS / w), r, 3); };
const plain = (...cols) => (x, y) => pick(cols, x >> 1, y >> 1, 5);
/* Xalça: pilləli romb göbəklər, haşiyə. Hər xalça öz rəngləri ilə */
function rug(name, w, h, A, B, C, D, step = 7) {
  T(name, (x, y) => {
    const e = Math.min(x, y, w - 1 - x, h - 1 - y);
    if (e < 1) return D; if (e < 2) return A;
    if (e < 5) return (x + y) % 6 < 3 ? B : C; if (e === 5) return D;
    const dx = Math.abs(x - (w - 1) / 2), dy = Math.abs(y - (h - 1) / 2), m = Math.floor(dx * .8 + dy), k = m % (step * 2);
    if (k < 2) return D; if (k < step) return (Math.floor(dx) % 4 === 1 && Math.floor(dy) % 4 === 1) ? C : A; if (k < step + 2) return C;
    return Math.floor(dx + dy) % 5 === 0 ? D : B;
  }, w, h, 7);
}
rug('rug1', 44, 30, '#9e2b25', '#22406b', '#e0b65a', '#f0e2c0'); rug('rug2', 30, 44, '#1f5b57', '#b8472f', '#e9c98a', '#1d2433', 6);
rug('rug3', 44, 30, '#2a3f73', '#c98a2e', '#e8dcc3', '#7a1f2b', 5); rug('rug4', 72, 50, '#7d2430', '#2f5d50', '#d9a441', '#ead9b5', 9);
rug('rug5', 30, 44, '#d08a3a', '#6d2a3e', '#f0e0bd', '#23424a', 8); rug('rug6', 72, 44, '#28536b', '#a33a2c', '#e6c27a', '#f3e8cf', 8);
T('plaster', (x, y) => y < 18 ? (y === 17 ? '#5e2f22' : x % 16 === 0 ? '#6f3a28' : '#8a4a30') : pick(['#d9b98c', '#dbbd92', '#d6b486'], x >> 2, y >> 2, 1));
T('wood', planks(['#a8703f', '#9c6638', '#b17a48', '#94602f'], '#6e4524')); T('dark', planks(['#5d3a26', '#54331f', '#66422c'], '#3b2314'));
T('pale', planks(['#d3ab74', '#c99f66', '#dab583'], '#a07a47', 16, 64)); T('beam', (x, y) => (x + (y >> 3)) % 5 === 0 ? '#70472a' : '#85552f');
T('yarnR', (x, y) => (x + y * 2) % 7 < 2 ? '#7f1e22' : '#b8322f'); T('yarnB', (x, y) => (x + y * 2) % 7 < 2 ? '#1d3763' : '#33589a');
T('yarnY', (x, y) => (x * 2 + y) % 7 < 2 ? '#b57f1d' : '#e2ac3b'); T('yarnG', (x, y) => (x * 2 + y) % 7 < 2 ? '#24594a' : '#3b8269');
T('cloth', (x, y) => ['#b8322f', '#e2ac3b', '#f0e2c0', '#33589a', '#3b8269', '#8c3b63', '#e07b39', '#f0e2c0'][y >> 3]);
T('ceilW', (x) => x % 32 < 4 ? '#6b4327' : '#c4a47a'); T('basket', (x, y) => ((x >> 2) + (y >> 2)) % 2 ? '#b98a4b' : '#9a6c33');
T('warp', (x) => x % 2 ? '#efe3c8' : '#cdbb95');
/* çayxana */
T('tile', (x, y) => { if (y > 27) return y < 30 ? '#c8963c' : pick(['#efe3cd', '#ecdfc6'], x >> 2, y >> 2, 2); const a = Math.abs(x % 16 - 7.5) + Math.abs(y % 14 - 6.5); return a < 3 ? '#e7b954' : a < 6 ? '#f2ead8' : a < 8 ? '#2b8a8f' : '#1a5f70'; });
T('floorT', (x, y) => (x % 16 === 0 || y % 16 === 0) ? '#9a8a72' : ((x >> 4) + (y >> 4)) % 2 ? '#d8c7a6' : '#b5523c');
T('glass', (x, y) => { if (x < 2 || y < 2 || x > 39 || y > 29) return '#4a2c1a'; const a = (x - 2) % 10, b = (y - 2) % 10; if (a === 0 || b === 0 || a === b || a + b === 10) return '#5a3822'; const k = ((x - 2) / 10 | 0) + ((y - 2) / 10 | 0) + (a > b ? 1 : 0) + (a + b > 10 ? 2 : 0); return ['#d8493a', '#f0b93c', '#2f86b8', '#3f9a62'][k % 4]; }, 42, 32);
T('brass', (x, y) => y % 16 < 2 ? '#a87420' : (x + y) % 9 === 0 ? '#f3d27a' : '#d59a34'); T('cream', plain('#efe4cd', '#eadcc0'));
T('cushR', (x, y) => (x % 8 === 0 || y % 8 === 0) ? '#e0b65a' : '#a8322f'); T('cushT', (x, y) => ((x + y) % 8 < 2) ? '#f0e2c0' : '#22757a');
T('ceilC', (x, y) => { const a = Math.abs(x % 32 - 15.5) + Math.abs(y % 32 - 15.5); return a < 5 ? '#c8963c' : a > 26 ? '#8b5a34' : '#e6d3ae'; }); T('tea', plain('#8e2f16', '#9d3a1a'));
/* bağ */
T('grass', (x, y) => pick(['#6f9a3c', '#7aa644', '#648f35', '#85ae4d', '#739f3f'], x >> 1, y >> 2, 7)); T('path', (x, y) => pick(['#cfae78', '#c5a36c', '#d8ba88', '#bb965f'], x >> 2, y >> 1, 8));
T('stone', (x, y) => { const r = y >> 3, X = x + (r % 2) * 7 + (r % 3) * 3, w = 16; return y % 8 === 0 || X % w === 0 ? '#7f7565' : pick(['#b9ac96', '#a89c88', '#c5b9a3', '#b0a48c'], (X >> 4) % 4, r, 4); });
T('leaf', (x, y) => pick(['#3f7a34', '#4c8b3c', '#356b2d', '#5b9a46', '#447f38'], x >> 1, y >> 1, 9)); T('hedge', (x, y) => pick(['#2f6230', '#3a7137', '#275528', '#467f3f'], x >> 1, y >> 1, 11));
T('bark', (x, y) => (x + (y >> 2)) % 6 < 2 ? '#5a4030' : '#7b5a42'); T('nar', (x, y) => pick(['#c22b2f', '#d23a35', '#b02228'], x >> 1, y >> 1, 6)); T('hay', (x, y) => (x * 3 + y * 5) % 11 < 3 ? '#c29a3a' : '#e3bf5c');
T('crate', (x, y) => x % 16 < 2 || y % 16 < 2 ? '#7a5230' : (x % 16 + y % 16) % 16 < 2 ? '#8d6239' : '#b98a55'); T('sheet', (x, y) => y % 16 < 4 ? '#3f79a8' : y % 16 === 8 ? '#d8493a' : '#f4ecd9'); T('soil', plain('#7b5535', '#855d3b', '#6f4b2e'));
/* vağzal */
T('brick', bricks(['#a14a38', '#93402f', '#ad5642', '#8a3b2c'], '#c9b196')); T('slab', (x, y) => x % 32 === 0 || y % 32 === 0 ? '#5a626b' : pick(['#8a939b', '#828b94', '#929aa1'], x >> 2, y >> 2, 3));
T('train', (x, y) => y < 6 ? '#26303b' : y < 9 ? '#e6b04a' : y < 24 ? '#1f5d63' : y < 26 ? '#e6b04a' : y < 44 ? (x % 16 < 3 ? '#1f5d63' : y > 41 || y < 29 ? '#1f5d63' : (x + y) % 16 < 3 ? '#fff0bd' : '#f4cf73') : '#e9dcc0');
T('yellow', (x, y) => (x + y) % 16 < 8 ? '#e8b437' : '#2a2f36'); T('leather', (x, y) => y % 16 === 0 || x % 32 < 2 ? '#e0b65a' : '#7c4427'); T('leatherB', (x, y) => y % 16 < 2 ? '#c9b196' : '#2f4a6d'); T('leatherG', (x, y) => x % 16 < 2 ? '#d9a441' : '#4f6d3a');
T('iron', (x, y) => y % 32 < 3 ? '#d9a441' : '#2f3a45'); T('bench', (x, y) => y % 4 === 0 ? '#5d3a26' : '#b06f3b'); T('clock', (x, y) => { const d = Math.hypot(x - 10.5, y - 10.5); return d > 10 ? '#8a939b' : d > 8.6 ? '#26303b' : (Math.abs(x - 10.5) < 1 && y > 10 && d < 7) || (Math.abs(y - 10.5) < 1 && x > 10 && d < 5) ? '#a8322f' : '#f4ecd9'; }, 22, 22);
T('poster', (x, y) => { if (x < 1 || y < 1 || x > 20 || y > 28) return '#26303b'; const m = 9 + Math.abs(10 - x) * -.9; return y > 22 ? '#f0b93c' : y - 9 < m ? '#2a5d78' : (x - 14) ** 2 + (y - 17) ** 2 < 9 ? '#f4ecd9' : '#d9694a'; }, 22, 30); T('ceilN', (x, y) => x % 32 < 3 || y % 32 < 3 ? '#26303b' : '#54606c');
/* sualtı */
T('panel', (x, y) => { const X = x % 32, Y = y % 32; return X === 0 || Y === 0 ? '#2b5560' : (X === 3 || X === 29) && (Y === 3 || Y === 29) ? '#c9dcd6' : Y < 7 ? '#e58f4e' : pick(['#7fb0ae', '#86b7b4', '#78a8a7'], x >> 2, y >> 2, 1); });
T('grate', (x, y) => x % 8 < 2 || y % 8 < 2 ? '#476a73' : '#2c4851'); T('pipe', (x, y) => y % 32 < 4 ? '#8f4a24' : '#e58f4e'); T('pipeB', (x, y) => y % 32 < 4 ? '#1e4b63' : '#3f8bab');
T('coral', (x, y) => pick(['#e4617a', '#ef7f8f', '#d14e6a'], x >> 1, y >> 1, 2)); T('coralY', (x, y) => pick(['#f0b93c', '#f5cb62', '#dda22c'], x >> 1, y >> 1, 2)); T('sand', plain('#e0c894', '#d6bc84', '#e8d3a5'));
T('sea', (x, y) => { const d = Math.hypot(x - 13.5, y - 13.5); if (d > 13) return '#7fb0ae'; if (d > 10.5) return '#c98a3e'; const w = Math.sin(x * .7 + y * .4) > .6; return y < 7 ? '#d6bc84' : (x - 15) ** 2 / 9 + (y - 15) ** 2 / 3 < 1 ? '#f08a4b' : w ? '#3f9fc0' : '#1f6f9a'; }, 28, 28);
T('console', (x, y) => y % 16 < 8 ? '#34515c' : (x % 4 < 2 && y % 4 < 2) ? ['#f0b93c', '#e4617a', '#7fe0b8', '#f4ecd9'][Math.floor(noise(x >> 2, y >> 2, 4) * 4)] : '#23404a'); T('white', plain('#dfe9e4', '#d3e0da')); T('ceilS', (x, y) => x % 16 < 2 ? '#2b5560' : '#5f8f92');
T('kelp', (x, y) => (y + x * 2) % 8 < 3 ? '#2f7a55' : '#46a06c');

/* ---------- məkan qurucusu ---------- */
let P = null;
const Bx = (x, z, w, d, h, tex, o = {}) => { const y = o.y || 0; P.push({ k: 'b', x, y: y + h / 2, z, w, h, d, tex, fit: !!o.fit, nc: !!o.nc, shell: !!o.shell }); };
const Cy = (x, z, r, h, tex, o = {}) => { const y = o.y || 0, ax = o.ax || 'y'; P.push({ k: 'c', ax, x, z, y: ax === 'y' ? y + h / 2 : y + r, r, h, tex, nc: !!o.nc }); };
const Sp = (x, y, z, r, tex, o = {}) => { P.push({ k: 's', x, y, z, r, sy: o.sy || 1, tex, nc: !!o.nc }); };
let cur = null;
function room(H, floor, wall, ceil) {
  const W = cur.W, D = cur.D;
  Bx(0, 0, W + 1, D + 1, .5, floor, { y: -.5, shell: 1 }); if (ceil) Bx(0, 0, W + 1, D + 1, .4, ceil, { y: H, shell: 1 });
  Bx(0, -D / 2 - .25, W + 1, .5, H, wall, { shell: 1 }); Bx(0, D / 2 + .25, W + 1, .5, H, wall, { shell: 1 }); Bx(-W / 2 - .25, 0, .5, D, H, wall, { shell: 1 }); Bx(W / 2 + .25, 0, .5, D, H, wall, { shell: 1 });
}
const table = (x, z, w, d, h, top, leg) => { Bx(x, z, w, d, .1, top, { y: h - .1 }); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => Bx(x + a * (w / 2 - .1), z + b * (d / 2 - .1), .12, .12, h - .1, leg)); };
const roundT = (x, z, r, h, top, leg) => { Cy(x, z, .1, h - .08, leg); Cy(x, z, r, .08, top, { y: h - .08 }); };

/* Arakəsmə: d = 'x' uzununa, 'z' eninə; üstündə hər iki tərəfdən xalça/şəkil asıla bilər */
const part = (x, z, len, d, h, tex, art, aw = 2.2, ah = 1.6, ay = .7) => { const X = d === 'x'; Bx(x, z, X ? len : .3, X ? .3 : len, h, tex); if (art) [-1, 1].forEach(s => Bx(X ? x : x + s * .17, X ? z + s * .17 : z, X ? aw : .06, X ? .06 : aw, ah, art, { y: ay, fit: 1 })); };
const loom = (x, z, t) => { [-1.35, 1.35].forEach(a => Bx(x + a, z, .2, .3, 2.7, 'beam')); Bx(x, z, 2.9, .26, .22, 'beam', { y: 2.6 }); Bx(x, z, 2.5, .26, .22, 'beam', { y: .15 }); Bx(x, z, 2.4, .08, 1.3, t, { y: .35, fit: 1 }); Bx(x, z, 2.4, .05, .95, 'warp', { y: 1.65 }); Bx(x, z + 1.1, 1.8, .4, .45, 'dark'); };
const hang = (x, z, t, d = 'x', post = 'beam') => { const X = d === 'x'; [-1.2, 1.2].forEach(a => Bx(X ? x + a : x, X ? z : z + a, .14, .14, 2.1, post)); Bx(x, z, X ? 2.54 : .1, X ? .1 : 2.54, .1, post, { y: 2.1 }); Bx(x, z, X ? 2.2 : .07, X ? .07 : 2.2, 1.9, t, { y: .14, fit: 1 }); };
const teaSet = (x, z, i) => { roundT(x, z, .8, .8, 'pale', 'dark'); Cy(x + .1, z, .13, .3, 'brass', { y: .8 }); Cy(x + .42, z + .1, .06, .15, 'tea', { y: .8, nc: 1 }); [[1.25, .2], [-1.2, -.35], [.1, 1.3]].forEach(([a, b], k) => Cy(x + a, z + b, .3, .48, (i + k) % 2 ? 'cushR' : 'cushT')); };
const tree = (x, z, i) => { Cy(x, z, .24, 1.7, 'bark'); Sp(x, 2.5, z, 1.25, 'leaf', { sy: .85 }); Sp(x + .7, 2.2, z + .4, .75, 'leaf'); Sp(x - .65, 2.3, z - .35, .8, 'leaf'); for (let k = 0; k < 5; k++) { const a = k * 1.26 + i; Sp(x + Math.cos(a) * 1.12, 2 + (k % 3) * .35, z + Math.sin(a) * 1.12, .15, 'nar', { nc: 1 }); } };
const bench = (x, z) => { Bx(x, z, 2.4, .6, .12, 'bench', { y: .42 }); Bx(x, z + .28, 2.4, .1, .6, 'bench', { y: .54 }); [-1, 1].forEach(s => Bx(x + s, z, .12, .5, .42, 'iron')); };
const tank = (x, z) => { Bx(x, z, 3, 1.6, .5, 'white'); Bx(x, z, 2.8, 1.4, .12, 'sand', { y: .5 }); [[-1, .1, .34, 'coral'], [-.3, -.3, .28, 'coralY'], [.4, .2, .4, 'coral'], [1.05, -.2, .27, 'coralY']].forEach(([a, b, r, t]) => Sp(x + a, .62 + r * .8, z + b, r, t)); Cy(x - .6, z + .35, .09, 1.4, 'kelp', { y: .6 }); };
/* Böyüdülmüş məkanlara əlavə otaqlar və əşyalar (yeni ölçülü koordinatlarla) */
const EXTRA = {
  emal() {
    part(0, -4.8, 6, 'z', 2.8, 'plaster', 'rug5', 2.2, 2.2, .3); part(-11.4, -.4, 7.2, 'x', 2.8, 'plaster', 'rug3', 3, 2, .4); part(10.6, .6, 5.2, 'x', 2.8, 'plaster', 'rug1', 3, 2, .4); part(-3.4, 8.9, 5.2, 'z', 2.8, 'plaster', 'rug2', 2.1, 2.2, .3);
    loom(-9.6, 5.2, 'rug3'); loom(4.2, -8, 'rug1'); hang(-4.4, -4.2, 'rug2', 'z'); hang(3.8, -1.6, 'rug5'); hang(12.4, -7.2, 'rug2', 'z'); hang(4.4, 6.6, 'rug3', 'z');
    Bx(10, 7.6, 2.4, 1.5, .8, 'cloth'); Bx(10, 7.6, 2, 1.2, .5, 'yarnG', { y: .8 }); Bx(-13.9, -9.6, 1.6, 2.4, 1.3, 'crate'); Bx(-13.9, -7.6, 1.2, 1, .8, 'crate'); Bx(6.8, 10.9, 2, .9, 1.5, 'dark');
    [[-12.6, 'rug5'], [12.8, 'rug2']].forEach(([x, t]) => Bx(x, -11.45, 2.1, .1, 3, t, { y: .7, fit: 1 })); [[-6.4, 'rug1'], [10.4, 'rug1']].forEach(([x, t]) => Bx(x, 11.45, 3.4, .1, 2.3, t, { y: 1, fit: 1 })); Bx(14.95, 8, .1, 2.2, 3.1, 'rug5', { y: .7, fit: 1 }); Bx(14.95, -8.4, .1, 2.2, 3.1, 'rug5', { y: .7, fit: 1 });
    Bx(9.4, -4.4, 3.8, 5.4, .03, 'rug6', { fit: 1, nc: 1 }); Bx(-10, 7.6, 5.4, 3.4, .03, 'rug6', { fit: 1, nc: 1 });
  },
  cay() {
    part(10.4, -4.6, 8.2, 'x', 2.9, 'tile', 'glass', 3, 1.7, .9); part(-6.1, 7.6, 5, 'z', 2.9, 'tile', 'rug2', 2.1, 2.2, .3); part(-9.2, -4.6, 5, 'x', 2.9, 'tile', 'rug3', 3, 2, .4); part(6.1, 8, 3.6, 'z', 2.9, 'tile', 'rug5', 2.1, 2.2, .3); part(0, -1.2, 4.4, 'x', 2.2, 'cream', 'rug1', 3, 1.7, .25);
    [[9.8, -8.4], [10.8, 5], [-10.4, 5], [-4.6, .8]].forEach(([x, z], i) => teaSet(x, z, i));
    Bx(-3.6, -11, 3.4, 1.9, .5, 'dark'); [-1.1, 0, 1.1].forEach((a, i) => Bx(-3.6 + a, -11.7, 1, .4, .75, i % 2 ? 'cushT' : 'cushR', { y: .5 })); Bx(4, -11.2, 2.6, 1.4, .5, 'dark'); Bx(4, -11.65, 2.4, .4, .75, 'cushR', { y: .5 });
    Bx(9.4, 11.4, 2.6, 1.1, 1.9, 'dark'); Bx(13.8, -7.2, 1.2, 2.4, 1.1, 'cushT'); Bx(-14.1, 1, .7, 2.6, 1.9, 'dark'); Cy(-13.6, -3.6, .4, 1, 'yarnB'); Cy(13.7, -2.6, .42, 1.1, 'brass'); [[13.4, 2.6], [-13.4, 3.6]].forEach(([x, z]) => { Cy(x, z, .38, .7, 'yarnR'); Sp(x, 1.25, z, .6, 'leaf', { sy: 1.1 }); });
    [-12.4, 12.4].forEach(x => Bx(x, -11.95, 2.6, .1, 1.7, 'glass', { y: 2.2, fit: 1 })); [-9.4].forEach(x => Bx(x, 11.95, 3.2, .1, 2.2, 'rug6', { y: .8, fit: 1 })); Bx(14.45, 7, .1, 2.2, 3, 'rug2', { y: .6, fit: 1 });
    Bx(9.9, -8.4, 5.2, 3.6, .03, 'rug4', { fit: 1, nc: 1 }); Bx(-10.4, 5, 5.2, 3.6, .03, 'rug4', { fit: 1, nc: 1 });
  },
  nar() {
    [[-16, -5.6], [3.6, -12], [-3.2, -11.4], [16, 4.8], [-4.6, 12], [11.6, 12], [-16, 7.4], [16, -12], [4.4, 2.6]].forEach(([x, z], i) => tree(x, z, i));
    [[-5.4, 1.4, 5, .9], [4, -7.6, .9, 4.6], [-12.4, 6, .9, 4.4], [12.4, 5, 4.4, .9], [-10.6, 11, 4, .9]].forEach(([x, z, w, d]) => Bx(x, z, w, d, 1.5, 'hedge'));
    [[12.8, -1, 5, .5], [-11, -6.8, 5.4, .5], [6.4, 11, .5, 4]].forEach(([x, z, w, d]) => Bx(x, z, w, d, 1.75, 'stone'));
    Bx(16.2, -7.6, 2.8, 2.6, 2.2, 'pale'); Bx(16.2, -7.6, 3.2, 3, .15, 'cloth', { y: 2.2 }); hang(-7.6, -3.9, 'rug1'); hang(-15, -1.2, 'rug5', 'z'); hang(10.4, -7, 'rug3');
    [[-16.6, 12.2, .9], [15.8, 1.2, .9], [15, 1.4, .7], [-1.9, -12.6, .8], [6.6, -5.6, .8], [-7, 9.8, .8]].forEach(([x, z, s]) => Bx(x, z, s, s, .8, 'crate')); [[9.4, 3.2, 0], [9.4, 4.5, 0], [9.4, 3.85, 1.05]].forEach(([x, z, y]) => Cy(x, z, .62, 1.6, 'hay', { ax: 'x', y })); Cy(-16.4, 4, .62, 1.4, 'hay', { ax: 'z' });
    Bx(9.2, -.4, 13.9, 2.4, .03, 'path', { nc: 1 });
  },
  vagzal() {
    Bx(0, -7.6, 36, .5, .03, 'yellow', { nc: 1 }); Bx(14.7, -9.7, 6.2, 2.8, 3.1, 'train', { y: .3 }); Bx(14.7, -9.7, 5.8, 2.4, .3, 'iron'); Bx(14.7, -9.7, 6.4, 3, .16, 'iron', { y: 3.4 });
    part(-12, 3.4, 5.6, 'z', 3, 'brick', 'poster', 1.6, 2.1, .5); part(7.4, 4.4, 5.6, 'x', 3, 'brick', 'rug2', 1.6, 2.1, .5); part(12, -3.4, 4.8, 'z', 3, 'brick', 'poster', 1.6, 2.1, .5); part(-5.2, -3.6, 5, 'x', 3, 'brick', 'rug5', 1.6, 2.1, .5); part(3.4, 9, 4.8, 'z', 3, 'brick', 'poster', 1.6, 2.1, .5);
    bench(-15, 1.6); bench(-15, 5); bench(15, 3.4); bench(3, -3.4); bench(8, 7.4); bench(-4.4, 8.2);
    Bx(-17.4, 3.4, 1, 3.4, 2, 'leatherG'); Bx(-12.6, 10.9, 2.6, 1, 2, 'leatherB'); Bx(17.4, -1.6, 1, 3, 2, 'leatherG'); [[17.3, 7], [-17.3, -2.4]].forEach(([x, z]) => Bx(x, z, 1.1, 1.1, 1.9, 'iron'));
    [[-9.4, -5, 1.1, .8, .9, 'leather'], [-8.4, -5.1, .8, .7, .6, 'leatherG'], [9.4, -5.4, 1.2, .8, .8, 'leatherB'], [9.4, -5.4, .9, .6, .5, 'leather', .8], [5.4, 5.3, .9, .7, .7, 'leather'], [-10.9, 2.2, .8, 1.1, .8, 'leatherB'], [15.6, .4, .9, .7, .7, 'leather'], [-15.4, -5.4, 1.1, .8, .9, 'leatherG']].forEach(([x, z, w, d, h, t, y]) => Bx(x, z, w, d, h, t, { y }));
    [-16, 6].forEach((x, i) => Bx(x, 11.44, 1.6, .08, 2.1, i ? 'poster' : 'rug5', { y: 1.1, fit: 1 })); [-5, 7].forEach(z => Bx(17.95, z + 1, .1, 1.6, 2.1, 'poster', { y: 1.1, fit: 1 })); [-3.6, 7].forEach(z => Bx(-17.95, z, .1, 1.6, 2.1, 'rug2', { y: 1.1, fit: 1 }));
  },
  deniz() {
    part(-10.8, .4, 8.4, 'x', 2.8, 'panel', 'rug3', 3, 2, .4); part(4, -8.4, 7.2, 'z', 2.8, 'panel', 'sea', 2, 2, .5); part(11.8, 2.2, 6.4, 'x', 2.8, 'panel', 'sea', 2, 2, .5); part(3.6, 9.6, 4.8, 'z', 2.8, 'panel', 'rug5', 2.1, 2.2, .3); part(-4.4, -7.2, 4.4, 'z', 2.8, 'panel', 'rug2', 2.1, 2.2, .3);
    tank(-9.6, -8.4); tank(-1, 8.2); Bx(10, -8.6, 3.4, .9, .95, 'console'); Bx(10, -8.6, 3.5, 1, .08, 'white', { y: .95 }); Bx(-14, 4, 1.1, 3, 1.8, 'white'); Bx(-13.6, -3, 1.6, 1.6, 1, 'crate'); Bx(-13.7, -3, 1, 1, .8, 'white', { y: 1 });
    Bx(8.2, 10.6, 2.4, 1.6, .5, 'cushT'); Bx(8.2, 11.3, 2.4, .3, 1.2, 'cushR'); Bx(12.6, 10.8, 1.4, 1.6, 1.1, 'crate'); [[-7.4, -2, 'pipe'], [-6.4, -1.9, 'pipeB'], [8.6, -4.2, 'kelp'], [13.6, -6.4, 'pipeB'], [13.6, -5.4, 'pipe'], [-12.4, 10.6, 'pipe']].forEach(([x, z, t]) => Cy(x, z, .42, 1.2, t)); Cy(6, .2, .45, 4, 'pipe'); Cy(-6.2, 3, .45, 4, 'pipeB');
    [-11.4, 12.4].forEach(x => Bx(x, -11.95, 2, .1, 2, 'sea', { y: 1.5, fit: 1 })); [-11, 0, 12].forEach(x => Bx(x, 11.95, 2, .1, 2, 'sea', { y: 1.5, fit: 1 })); Bx(-14.95, 9.4, .1, 2, 2, 'sea', { y: 1.5, fit: 1 });
    Bx(9.6, -5.2, 4.4, 3, .03, 'rug6', { fit: 1, nc: 1 }); Bx(-10, 4, 4.4, 3, .03, 'rug6', { fit: 1, nc: 1 });
  }
};
/* Köhnə plandakı əşyaları qrup-qrup yeni ölçüyə yay: divara söykənən divarda qalır, qalanı mütənasib aralanır */
function spread(m) {
  const [ow, od] = m.o, kx = m.W / ow, kz = m.D / od, L = P.filter(p => !p.shell), g = L.map((_, i) => i), find = i => g[i] === i ? i : (g[i] = find(g[i]));
  const box = p => { const x = p.k === 'b' ? p.w / 2 : p.k === 'c' && p.ax === 'x' ? p.h / 2 : p.r, z = p.k === 'b' ? p.d / 2 : p.k === 'c' && p.ax === 'z' ? p.h / 2 : p.r; return [p.x - x, p.x + x, p.z - z, p.z + z]; }, B = L.map(box), mat = p => p.k === 'b' && p.h < .05 && p.y < .1;
  for (let i = 0; i < L.length; i++) for (let j = 0; j < i; j++) { if (mat(L[i]) || mat(L[j])) continue; const a = B[i], b = B[j], e = .22; if (a[0] < b[1] + e && b[0] < a[1] + e && a[2] < b[3] + e && b[2] < a[3] + e) g[find(i)] = find(j); }
  const C = {}; L.forEach((p, i) => { const r = find(i), c = C[r] ||= [1e9, -1e9, 1e9, -1e9]; for (let k = 0; k < 4; k++) c[k] = k % 2 ? Math.max(c[k], B[i][k]) : Math.min(c[k], B[i][k]); });
  const shift = (a, b, o, n, k) => a < -o / 2 + .8 ? (o - n) / 2 : b > o / 2 - .8 ? (n - o) / 2 : (a + b) / 2 * (k - 1);
  L.forEach((p, i) => { if (mat(p) && !p.fit) { p.x *= kx; p.z *= kz; p.w *= kx; p.d *= kz; return; } const c = C[find(i)]; p.x += shift(c[0], c[1], ow, m.W, kx); p.z += shift(c[2], c[3], od, m.D, kz); });
}

const MAPS = [
  { id: 'emal', name: 'Xalça emalatxanası', W: 30, D: 23, o: [20, 15], sky: '#3a2418', sun: '#ffe2b0', si: .75, hemi: ['#fff0d8', '#8a5a3c', .72], moth: [13, 10], build() {
    room(4.4, 'wood', 'plaster', 'ceilW');
    [[-6.5, 'rug1'], [-1, 'rug3'], [4.5, 'rug1']].forEach(([x, t]) => Bx(x, -7.45, 3.6, .1, 2.4, t, { y: 1.1, fit: 1 }));
    [[-3.6, 'rug2'], [1.4, 'rug5']].forEach(([z, t]) => Bx(-9.95, z, .1, 2.2, 3.1, t, { y: .7, fit: 1 })); Bx(9.95, -2, .1, 2.2, 3.1, 'rug2', { y: .7, fit: 1 }); Bx(3.5, 7.45, 3.4, .1, 2.4, 'rug3', { y: 1, fit: 1 });
    Bx(0, 1.6, 5.2, 3.6, .03, 'rug4', { fit: 1, nc: 1 });
    [[-5.8, -3.2], [5.6, -3]].forEach(([x, z], i) => { Bx(x - 1.35, z, .2, .3, 2.7, 'beam'); Bx(x + 1.35, z, .2, .3, 2.7, 'beam'); Bx(x, z, 2.9, .26, .22, 'beam', { y: 2.6 }); Bx(x, z, 2.5, .26, .22, 'beam', { y: .15 }); Bx(x, z, 2.4, .08, 1.3, i ? 'rug3' : 'rug1', { y: .35, fit: 1 }); Bx(x, z, 2.4, .05, .95, 'warp', { y: 1.65 }); Bx(x, z + 1.1, 1.8, .4, .45, 'dark'); });
    [['yarnR', 0, 0], ['cloth', .74, 0], ['yarnB', .37, .62], ['yarnG', 1.48, 0]].forEach(([t, dx, y]) => Cy(-8.9 + dx, 5.4, .36, 2.8, t, { ax: 'z', y }));
    [[8.8, 1.8, 'yarnY'], [9.2, 2.9, 'yarnR'], [8.7, 3.8, 'yarnB']].forEach(([x, z, t]) => Cy(x, z, .33, 2.5, t));
    Bx(-1.6, -6.7, 3.4, .8, .12, 'dark', { y: .9 }); Bx(-3.2, -6.7, .12, .8, .9, 'dark'); Bx(0, -6.7, .12, .8, .9, 'dark');
    [[-2.6, 'cloth'], [-1.7, 'yarnG'], [-.7, 'cloth']].forEach(([x, t]) => { Bx(x, -6.75, .75, .6, .5, t, { y: 0 }); Bx(x, -6.75, .75, .6, .34, t, { y: 1.02 }); });
    [[-3.2, 4.9], [2.2, 5.6], [7.2, -6.2]].forEach(([x, z], i) => { Cy(x, z, .62, .5, 'basket'); [['yarnR', -.25, .1], ['yarnY', .24, .18], ['yarnB', 0, -.26], ['yarnG', .02, .02]].forEach(([t, a, b], k) => Sp(x + a, .62 + (k === 3 ? .24 : 0), z + b, .25, t)); });
    table(4.6, 2.6, 2.4, 1.2, .85, 'pale', 'dark'); Bx(4.1, 2.6, .7, .5, .22, 'cloth', { y: .85 }); Bx(-5.2, 1.6, 1, 1, 1, 'crate'); Bx(-5.1, 2.7, .8, .8, .8, 'crate'); Bx(-5.2, 1.6, .7, .7, .6, 'crate', { y: 1 });
    Bx(0, 7.1, 2.6, .8, 1.9, 'dark'); Bx(-6, 7.05, 1.4, .9, 1.1, 'cloth');
  } },
  { id: 'cay', name: 'Çayxana', W: 29, D: 24, o: [19, 16], sky: '#274a4f', sun: '#fff0cc', si: .7, hemi: ['#fff6e2', '#8d6b50', .78], moth: [-12.6, 10.4], build() {
    room(4.2, 'floorT', 'tile', 'ceilC');
    [-5.4, 0, 5.4].forEach(x => Bx(x, -7.95, 3, .1, 1.7, 'glass', { y: 2.2, fit: 1 })); [-3, 3].forEach(z => Bx(9.45, z, .1, 2.2, 1.7, 'glass', { y: 2.2, fit: 1 }));
    [[-4, -3], [4, -3], [-4, 3.2], [4, 3.2]].forEach(([x, z]) => { Bx(x, z, .8, .8, .3, 'brass'); Cy(x, z, .3, 3.9, 'cream', { y: .3 }); });
    [[-6.6, -.2], [0, -4.6], [0, 2.8], [6.9, .3]].forEach(([x, z], i) => { roundT(x, z, .8, .8, 'pale', 'dark'); Cy(x + .1, z, .13, .3, 'brass', { y: .8 }); [[.42, .1], [-.38, .25], [.05, -.45]].forEach(([a, b]) => Cy(x + a, z + b, .06, .15, 'tea', { y: .8, nc: 1 })); [[1.25, .2], [-1.2, -.35], [.1, 1.3]].forEach(([a, b], k) => Cy(x + a, z + b, .3, .48, (i + k) % 2 ? 'cushR' : 'cushT')); });
    Bx(0, 7.1, 7.4, 1.7, .5, 'dark'); [-2.9, -1.4, .1, 1.6, 3].forEach((x, i) => Bx(x, 7.6, 1.2, .4, .75, i % 2 ? 'cushR' : 'cushT', { y: .5 })); Bx(0, 7, 4.4, 1.1, .04, 'rug1', { y: .5, fit: 1, nc: 1 });
    Bx(-8.2, -5.4, 1.1, 4, 1.05, 'dark'); Bx(-8.2, -5.4, 1.3, 4.2, .08, 'pale', { y: 1.05 }); Cy(-8.2, -6.2, .22, .2, 'brass', { y: 1.13 }); Sp(-8.2, 1.72, -6.2, .42, 'brass'); Cy(-8.2, -6.2, .16, .3, 'brass', { y: 2.05 }); [-4.9, -4.5, -4.1].forEach(z => Cy(-8.2, z, .08, .2, 'tea', { y: 1.13, nc: 1 }));
    Bx(-9.35, 2.4, .25, 3.2, 1.2, 'dark', { y: 1.2 }); Bx(8.5, 6.4, 1.6, 1.6, 1.4, 'cushT'); Bx(8.7, 5, 1, 1, .8, 'cushR'); Bx(8.6, -6.6, 1.4, 2, .9, 'crate'); Cy(6.9, -7.1, .4, 1, 'yarnB'); Cy(5.9, -7.3, .36, .8, 'brass'); Bx(0, -.9, 4.6, 2.6, .03, 'rug6', { fit: 1, nc: 1 });
    [[-6, 5.6], [5.8, 5.4]].forEach(([x, z]) => { Cy(x, z, .38, .7, 'yarnR'); Sp(x, 1.25, z, .6, 'leaf', { sy: 1.1 }); });
  } },
  { id: 'nar', name: 'Nar bağı', W: 36, D: 27, o: [24, 18], sky: '#a9d8ea', out: 1, sun: '#fff2c8', si: .95, hemi: ['#e4f4ff', '#8fa058', .68], moth: [0, 11.8], build() {
    room(2.4, 'grass', 'stone'); Bx(0, 1.8, 3, 14, .04, 'path', { nc: 1 }); Bx(-5, -1, 8, 2.2, .03, 'path', { nc: 1 });
    [[-9, -6], [-5, -6.4], [6, -6.2], [9.6, -3], [-9.6, 1.8], [-6, 5.4], [6.4, 4.8], [9.4, 6.6], [3.6, -1.4]].forEach(([x, z], i) => { Cy(x, z, .24, 1.7, 'bark'); Sp(x, 2.5, z, 1.25, 'leaf', { sy: .85 }); Sp(x + .7, 2.2, z + .4, .75, 'leaf'); Sp(x - .65, 2.3, z - .35, .8, 'leaf');
      for (let k = 0; k < 6; k++) { const a = k * 1.05 + i; Sp(x + Math.cos(a) * 1.12, 2 + (k % 3) * .35, z + Math.sin(a) * 1.12, .15, 'nar', { nc: 1 }); } });
    [[-11.3, -3, 1.2, 5], [11.3, 2, 1.2, 4.4]].forEach(([x, z, w, d]) => Bx(x, z, w, d, 1.5, 'hedge')); [[-2.8, -8.3, 5, 1.2], [4.8, 8.3, 5, 1.2], [-7.6, 8.3, 4, 1.2]].forEach(([x, z, w, d]) => Bx(x, z, w, d, 1.4, 'hedge'));
    Cy(-2.9, -3.6, .95, .85, 'stone'); Bx(-3.75, -3.6, .15, .15, 2.3, 'beam'); Bx(-2.05, -3.6, .15, .15, 2.3, 'beam'); Bx(-2.9, -3.6, 2.3, 1.3, .12, 'cloth', { y: 2.3 });
    [[8, 1.2], [9, 1.3], [8.5, 1.25, .8], [-3.2, 4.4], [-9.8, 7.6]].forEach(([x, z, y = 0]) => { Bx(x, z, .9, .9, .8, 'crate', { y }); if (y || x < 0) for (let k = 0; k < 4; k++) Sp(x + (k % 2 - .5) * .4, y + .88, z + ((k >> 1) - .5) * .4, .17, 'nar', { nc: 1 }); });
    [[2.8, 5.6, 0], [2.8, 6.9, 0], [2.8, 6.25, 1.05]].forEach(([x, z, y]) => Cy(x, z, .62, 1.6, 'hay', { ax: 'x', y })); Cy(-8.2, -2.8, .62, 1.4, 'hay', { ax: 'z' });
    Bx(5.6, 1.6, .12, .12, 2.1, 'beam'); Bx(5.6, -4, .12, .12, 2.1, 'beam'); Bx(5.6, -2.6, .06, 1.7, 1.5, 'sheet', { y: .55 }); Bx(5.6, -.5, .06, 1.9, 1.5, 'rug2', { y: .55, fit: 1 }); Bx(5.6, -1.2, .05, 5.6, .04, 'warp', { y: 2.06, nc: 1 });
    Bx(-6.4, 2.6, 2.2, 1.2, .5, 'pale', { y: .5 }); Cy(-7.2, 3.3, .5, .14, 'dark', { ax: 'z' }); Cy(-5.6, 3.3, .5, .14, 'dark', { ax: 'z' }); Sp(-6.4, 1.1, 2.6, .5, 'nar', { sy: .5 }); Bx(8.2, -7.6, 2.4, 1.8, .3, 'soil'); [7.4, 8.2, 9].forEach(x => Sp(x, .55, -7.6, .36, 'hedge'));
  } },
  { id: 'vagzal', name: 'Gecə vağzalı', W: 36, D: 23, o: [24, 15], sky: '#141c2c', sun: '#cfe0ff', si: .55, hemi: ['#f3e6cf', '#4a566b', .78], moth: [-15.6, 9.6], build() {
    room(5, 'slab', 'brick', 'ceilN'); Bx(1.5, -5.7, 17, 2.8, 3.1, 'train', { y: .3 }); Bx(1.5, -5.7, 16.6, 2.4, .3, 'iron'); Bx(1.5, -5.7, 17.2, 3, .16, 'iron', { y: 3.4 });
    [-8, -2.7, 2.7, 8].forEach(x => { Bx(x, 0, .8, .8, .5, 'iron'); Cy(x, 0, .26, 4.5, 'iron', { y: .5 }); }); Cy(0, 7.42, .8, .1, 'cream', { ax: 'z', y: 2.9 }); Bx(0, 7.36, 1.5, .06, 1.5, 'clock', { y: 2.95, fit: 1 });
    [[-5.4, .1], [5.4, .1], [0, 3.4]].forEach(([x, z]) => { Bx(x, z, 2.4, .6, .12, 'bench', { y: .42 }); Bx(x, z + .28, 2.4, .1, .6, 'bench', { y: .54 }); [-1, 1].forEach(s => Bx(x + s, z, .12, .5, .42, 'iron')); });
    [[-10.8, 0, 1.1, .7, .8, 'leather'], [-10.8, .02, .9, .6, .5, 'leatherB', .8], [-10.7, 1.1, .8, 1, .6, 'leatherG'], [10.6, 4.6, 1.2, .8, .9, 'leather'], [10.5, 3.6, .9, .7, .7, 'leatherG'], [10.7, 4.6, .8, .6, .45, 'leatherB', .9], [3.4, 6.6, 1, .7, .7, 'leatherB'], [4.5, 6.6, .8, .7, 1, 'leather'], [2.7, 1.3, .9, .6, .6, 'leatherG'], [-2.8, -1.2, .7, .9, .7, 'leather']].forEach(([x, z, w, d, h, t, y]) => Bx(x, z, w, d, h, t, { y }));
    Bx(8.4, 6.3, 3, 2.2, 2.9, 'dark'); Bx(8.4, 5.14, 1.8, .1, 1.1, 'glass', { y: 1.3, fit: 1 }); Bx(8.4, 6.3, 3.4, 2.6, .15, 'cloth', { y: 2.9 });
    [[-9.5, 0], [-6.6, 1], [-3.6, 2], [5.4, 0]].forEach(([x, k]) => Bx(x, 7.44, 1.6, .08, 2.1, k === 1 ? 'rug2' : 'poster', { y: 1.1, fit: 1 }));
    Bx(-11.4, -4.6, 1, 3.4, 1.2, 'crate'); Bx(-11.4, -5.4, .9, 1, .8, 'crate', { y: 1.2 }); Bx(-5, 6.7, 1.5, 1.1, .9, 'crate'); Cy(-7.4, 6.8, .4, 1, 'pipeB'); Cy(11.3, -4.4, .45, 1.1, 'leatherG'); Cy(11.2, -3.3, .4, .9, 'pipe'); Bx(-5.6, 3.7, 2.4, 1.2, .3, 'pale', { y: .3 }); Bx(-5.9, 3.7, 1, .9, .6, 'leather', { y: .6 }); [-1, 1].forEach(s => Cy(-5.6 + s * .8, 3.7, .16, 1.1, 'iron', { ax: 'z' }));
  } },
  { id: 'deniz', name: 'Sualtı stansiya', W: 30, D: 24, o: [20, 16], sky: '#0f3a4a', sun: '#d6fff4', si: .65, hemi: ['#e2fbf5', '#3e6f7a', .78], moth: [12.6, -10.2], build() {
    room(4, 'grate', 'panel', 'ceilS'); [-6.5, -2, 2.5, 7].forEach(x => Bx(x, -7.95, 2, .1, 2, 'sea', { y: 1.5, fit: 1 })); [-4, 0, 4].forEach(z => Bx(-9.95, z, .1, 2, 2, 'sea', { y: 1.5, fit: 1 })); [-5, 5].forEach(x => Bx(x, 7.95, 2, .1, 2, 'sea', { y: 1.5, fit: 1 }));
    [[-9.4, -7.4, 'pipe'], [9.4, 7.4, 'pipe'], [-9.4, 7.4, 'pipeB'], [4.8, -7.5, 'pipeB'], [5.5, -7.5, 'pipe']].forEach(([x, z, t]) => Cy(x, z, .3, 4, t)); Cy(9.55, -1, .28, 9, 'pipe', { ax: 'z', y: .25 }); Cy(9.6, -1, .22, 9, 'pipeB', { ax: 'z', y: 1 });
    [[-4.6, -2.6], [4.4, 2.6]].forEach(([x, z], i) => { Bx(x, z, 3, 1.6, .5, 'white'); Bx(x, z, 2.8, 1.4, .12, 'sand', { y: .5 }); [[-1, .1, .34, 'coral'], [-.3, -.3, .28, 'coralY'], [.4, .2, .4, 'coral'], [1.05, -.2, .27, 'coralY']].forEach(([a, b, r, t]) => Sp(x + a, .62 + r * .8, z + b, r, t)); Cy(x - .6, z + .35, .09, 1.4, 'kelp', { y: .6 }); Cy(x + .85, z + .3, .08, 1.1, 'kelp', { y: .6 }); });
    [[0, -5.2, 3.4, .9], [-6.6, 4.8, .9, 3]].forEach(([x, z, w, d]) => { Bx(x, z, w, d, .95, 'console'); Bx(x, z, w + .1, d + .1, .08, 'white', { y: .95 }); });
    Cy(0, 1, 1.1, 2.6, 'pipeB'); Cy(0, 1, 1.35, .3, 'iron'); Cy(0, 1, 1.35, .3, 'iron', { y: 2.4 }); Bx(4.2, -2.8, 1.2, 1.2, 1.1, 'crate'); Bx(5.4, -2.6, .9, .9, .8, 'crate'); Bx(4.4, -2.8, .8, .8, .7, 'white', { y: 1.1 });
    [[-1.8, 6.9, 'pipe'], [-.9, 7.2, 'pipeB'], [.1, 7, 'kelp'], [1.2, 7.2, 'pipe']].forEach(([x, z, t]) => Cy(x, z, .42, 1.2, t)); Bx(8.4, 5, 1.8, 1, 1.9, 'white'); Bx(8.4, 3.4, 1.4, .8, .5, 'cushT'); Bx(-8.9, -4.6, 1.2, 1.8, .8, 'panel'); Sp(-8.9, 1.2, -4.6, .42, 'coralY');
    [[-2.8, 3.6], [6.8, -.4]].forEach(([x, z]) => roundT(x, z, .7, .75, 'white', 'iron')); [[-3.8, 3.7, 'coral'], [-2.7, 4.7, 'coralY'], [6.8, .8, 'coral']].forEach(([x, z, t]) => Cy(x, z, .3, .45, t)); Bx(-3, .4, 3, 4.4, .03, 'rug5', { fit: 1, nc: 1 });
  } }
];

/* ---------- həndəsə ---------- */
const W = { map: null, prims: [], solids: [], nav: null };
function loadMap(i) {
  const m = MAPS[i]; P = []; cur = m; m.build(); spread(m); EXTRA[m.id](); W.map = m; W.prims = P; P = null;
  W.prims.forEach(p => {
    if (p.k === 'b') p.e = [p.w / 2, p.h / 2, p.d / 2]; else if (p.k === 's') p.e = [p.r, p.r * p.sy, p.r]; else p.e = p.ax === 'y' ? [p.r, p.h / 2, p.r] : p.ax === 'x' ? [p.h / 2, p.r, p.r] : [p.r, p.r, p.h / 2];
    p.top = p.y + p.e[1]; p.bot = p.y - p.e[1]; p.rnd = p.k === 's' || (p.k === 'c' && p.ax === 'y');
    const t = texData(p.tex); p.t = t; p.rep = p.k === 'b' ? 0 : Math.max(.25, Math.round(TAU * p.r * TPM / TS * 4) / 4);
  });
  W.solids = W.prims.filter(p => !p.nc && !p.shell); W.nav = null; buildNav(); return m;
}
/* Səthin toxuma koordinatı (təkrarla ölçülmüş). Mesh qurulanda da bu işləyir */
function uvOf(p, lx, ly, lz, nx, ny, nz, u0) {
  if (p.k === 'b') {
    const [a, b, c] = p.e; let u, v, w, h; const ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz);
    if (ax > ay && ax > az) { u = nx > 0 ? c - lz : lz + c; v = ly + b; w = c * 2; h = b * 2; } else if (ay > az) { u = lx + a; v = ny > 0 ? c - lz : lz + c; w = a * 2; h = c * 2; } else { u = nz > 0 ? lx + a : a - lx; v = ly + b; w = a * 2; h = b * 2; }
    return p.fit ? [u / w, v / h] : [u * TPM / TS, v * TPM / TS];
  }
  if (p.k === 's') { let u = u0; if (u === undefined) { u = Math.atan2(lz, -lx) / TAU; if (u < 0) u++; } return [u * p.rep, (1 - Math.acos(clamp(ly / p.e[1], -1, 1)) / Math.PI) * Math.PI * p.r * TPM / TS]; }
  const [x, y, z, n] = p.ax === 'y' ? [lx, ly, lz, ny] : p.ax === 'x' ? [ly, lx, lz, nx] : [lx, lz, ly, nz];
  if (Math.abs(n) > .7) return [(x + p.r) * TPM / TS, (z + p.r) * TPM / TS];
  let u = u0; if (u === undefined) { u = Math.atan2(x, z) / TAU; if (u < 0) u++; } return [u * p.rep, (y + p.h / 2) * TPM / TS];
}
const HIT = { t: 0, p: null, nx: 0, ny: 0, nz: 0, x: 0, y: 0, z: 0 };
function ray(ox, oy, oz, dx, dy, dz, max, min = 0) {
  let best = max, bp = null, bx = 0, by = 0, bz = 0; const O = [0, 0, 0], D = [dx, dy, dz], q = [ox, oy, oz];
  for (const p of W.prims) {
    O[0] = q[0] - p.x; O[1] = q[1] - p.y; O[2] = q[2] - p.z;
    let t0 = -1e9, t1 = 1e9, ax = 0, sg = 0, ok = true; const e = p.e;
    for (let k = 0; k < 3; k++) {
      if (Math.abs(D[k]) < 1e-9) { if (Math.abs(O[k]) > e[k]) { ok = false; break; } continue; }
      let a = (-e[k] - O[k]) / D[k], b = (e[k] - O[k]) / D[k], s = -1; if (a > b) { const c = a; a = b; b = c; s = 1; }
      if (a > t0) { t0 = a; ax = k; sg = s; } if (b < t1) t1 = b; if (t0 > t1) { ok = false; break; }
    }
    if (!ok || t1 < min || t0 > best) continue;
    if (p.k === 'b') { if (t0 > min && t0 < best) { best = t0; bp = p; bx = by = bz = 0; if (ax === 0) bx = sg; else if (ax === 1) by = sg; else bz = sg; } continue; }
    if (p.k === 's') {
      const s = p.sy, oy2 = O[1] / s, dy2 = D[1] / s, A = D[0] * D[0] + dy2 * dy2 + D[2] * D[2], B = O[0] * D[0] + oy2 * dy2 + O[2] * D[2], C = O[0] * O[0] + oy2 * oy2 + O[2] * O[2] - p.r * p.r, d = B * B - A * C; if (d < 0) continue;
      const t = (-B - Math.sqrt(d)) / A; if (t > min && t < best) { best = t; bp = p; bx = (O[0] + D[0] * t) / p.r; by = (oy2 + dy2 * t) / p.r / s; bz = (O[2] + D[2] * t) / p.r; const l = Math.hypot(bx, by, bz); bx /= l; by /= l; bz /= l; } continue;
    }
    const a = p.ax === 'y' ? 1 : p.ax === 'x' ? 0 : 2, i = (a + 1) % 3, j = (a + 2) % 3;
    if (ax === a && t0 > min && t0 < best) { const u = O[i] + D[i] * t0, v = O[j] + D[j] * t0; if (u * u + v * v <= p.r * p.r) { best = t0; bp = p; const n = [0, 0, 0]; n[a] = sg; bx = n[0]; by = n[1]; bz = n[2]; continue; } }
    const A = D[i] * D[i] + D[j] * D[j], B = O[i] * D[i] + O[j] * D[j], C = O[i] * O[i] + O[j] * O[j] - p.r * p.r, d = B * B - A * C; if (d < 0 || A < 1e-9) continue;
    const t = (-B - Math.sqrt(d)) / A; if (t > min && t < best && Math.abs(O[a] + D[a] * t) <= e[a]) { best = t; bp = p; const n = [0, 0, 0]; n[i] = (O[i] + D[i] * t) / p.r; n[j] = (O[j] + D[j] * t) / p.r; bx = n[0]; by = n[1]; bz = n[2]; }
  }
  if (!bp) return null;
  HIT.t = best; HIT.p = bp; HIT.nx = bx; HIT.ny = by; HIT.nz = bz; HIT.x = ox + dx * best; HIT.y = oy + dy * best; HIT.z = oz + dz * best; return HIT;
}
const skyRGB = () => hex(W.map.sky);
function colorAt(h) {
  if (!h) return skyRGB(); const p = h.p, t = p.t, [u, v] = uvOf(p, h.x - p.x, h.y - p.y, h.z - p.z, h.nx, h.ny, h.nz);
  const X = p.fit ? clamp(Math.floor(u * t.w), 0, t.w - 1) : ((Math.floor(u * TS) % t.w) + t.w) % t.w, Y = p.fit ? clamp(Math.floor(v * t.h), 0, t.h - 1) : ((Math.floor(v * TS) % t.h) + t.h) % t.h, i = (Y * t.w + X) * 3;
  return [t.data[i], t.data[i + 1], t.data[i + 2]];
}
/* ---------- toqquşma ---------- */
function collide(b, r, h) {
  const step = .3;
  for (let pass = 0; pass < 2; pass++) for (const p of W.solids) {
    if (b.y + step >= p.top || b.y + h <= p.bot) continue;
    const dx = b.x - p.x, dz = b.z - p.z;
    if (p.rnd) { const R = p.r + r, d = Math.hypot(dx, dz); if (d < R) { if (d < 1e-4) b.x += R; else { b.x = p.x + dx / d * R; b.z = p.z + dz / d * R; } } continue; }
    const ex = p.e[0], ez = p.e[2], cx = clamp(dx, -ex, ex), cz = clamp(dz, -ez, ez), qx = dx - cx, qz = dz - cz, d2 = qx * qx + qz * qz;
    if (d2 > r * r) continue;
    if (d2 > 1e-8) { const d = Math.sqrt(d2); b.x += qx / d * (r - d); b.z += qz / d * (r - d); } else { const px = ex + r - Math.abs(dx), pz = ez + r - Math.abs(dz); if (px < pz) b.x += dx < 0 ? -px : px; else b.z += dz < 0 ? -pz : pz; }
  }
  b.x = clamp(b.x, -W.map.W / 2 + r, W.map.W / 2 - r); b.z = clamp(b.z, -W.map.D / 2 + r, W.map.D / 2 - r);
}
function groundAt(b, r) {
  let g = 0; for (const p of W.solids) { if (p.top > b.y + .32 || p.top <= g) continue; const dx = Math.abs(b.x - p.x), dz = Math.abs(b.z - p.z); if (p.rnd ? Math.hypot(dx, dz) < p.r + r * .5 : dx < p.e[0] + r * .5 && dz < p.e[2] + r * .5) g = p.top; }
  return g;
}
/* ---------- yol tapma: 0,5 m-lik şəbəkə, yalnız döşəmə ---------- */
function buildNav() {
  const n = { s: .5 }, m = W.map; n.w = Math.floor(m.W / n.s) - 1; n.h = Math.floor(m.D / n.s) - 1; n.free = new Uint8Array(n.w * n.h);
  const X = i => -m.W / 2 + (i + 1) * n.s, Z = j => -m.D / 2 + (j + 1) * n.s; n.X = X; n.Z = Z;
  for (let j = 0; j < n.h; j++) for (let i = 0; i < n.w; i++) {
    const x = X(i), z = Z(j); n.free[j * n.w + i] = +!W.solids.some(p => p.top > .3 && p.bot < 1.35 && (p.rnd ? Math.hypot(x - p.x, z - p.z) < p.r + .38 : Math.hypot(Math.max(0, Math.abs(x - p.x) - p.e[0]), Math.max(0, Math.abs(z - p.z) - p.e[2])) < .38));
  }
  W.nav = n; const s = navCell(m.moth[0], m.moth[1]), d = flood(s); n.reach = []; d.forEach((v, i) => { if (v >= 0) n.reach.push(i); });
}
function navCell(x, z) {
  const n = W.nav, i0 = clamp(Math.round((x + W.map.W / 2) / n.s) - 1, 0, n.w - 1), j0 = clamp(Math.round((z + W.map.D / 2) / n.s) - 1, 0, n.h - 1);
  for (let r = 0; r < 12; r++) { let b = -1, bd = 1e9; for (let j = j0 - r; j <= j0 + r; j++) for (let i = i0 - r; i <= i0 + r; i++) { if (i < 0 || j < 0 || i >= n.w || j >= n.h || !n.free[j * n.w + i]) continue; const d = (i - i0) ** 2 + (j - j0) ** 2; if (d < bd) { bd = d; b = j * n.w + i; } } if (b >= 0) return b; }
  return 0;
}
function flood(s) {
  const n = W.nav, d = new Int16Array(n.w * n.h).fill(-1), q = [s]; d[s] = 0;
  for (let k = 0; k < q.length; k++) { const c = q[k], x = c % n.w, y = (c / n.w) | 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + a, Y = y + b, e = Y * n.w + X; if (X < 0 || Y < 0 || X >= n.w || Y >= n.h || !n.free[e] || d[e] >= 0) continue; d[e] = d[c] + 1; q.push(e); } }
  return d;
}
function pathTo(x0, z0, x1, z1) {
  const n = W.nav, a = navCell(x0, z0), b = navCell(x1, z1), d = flood(b); if (d[a] < 0) return []; const out = []; let c = a;
  while (d[c] > 0) { const x = c % n.w, y = (c / n.w) | 0; let best = -1, bd = d[c]; for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const X = x + i, Y = y + j; if (X < 0 || Y < 0 || X >= n.w || Y >= n.h) continue; const e = Y * n.w + X; if (d[e] < 0 || (i && j && (!n.free[y * n.w + X] || !n.free[Y * n.w + x]))) continue; if (d[e] < bd) { bd = d[e]; best = e; } } if (best < 0) break; c = best; out.push([n.X(c % n.w), n.Z((c / n.w) | 0)]); }
  return out;
}
