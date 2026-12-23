// Bütün qrafika burada kodla çəkilir: portretlər, fiqurlar, otaqlar.
const RW = 520, RH = 300, GAP = 26, FLOOR = 262, FEET = 286;
const TAU = Math.PI * 2;
const shade = (hex, k) => { // k<0 tünd, k>0 açıq
  const n = parseInt(hex.slice(1), 16), t = k < 0 ? 0 : 255, a = Math.abs(k);
  return '#' + [n >> 16, n >> 8 & 255, n & 255].map(v => Math.round(v + (t - v) * a).toString(16).padStart(2, '0')).join('');
};
const box = (c, x, y, w, h, f) => { c.fillStyle = f; c.fillRect(x, y, w, h); };
const rbox = (c, x, y, w, h, r, f) => { c.fillStyle = f; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
const oval = (c, x, y, a, b, f, rot = 0) => { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, a, b, rot, 0, TAU); c.fill(); };
const poly = (c, p, f) => { c.fillStyle = f; c.beginPath(); p.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.closePath(); c.fill(); };
const shape = (c, d, f) => { c.fillStyle = f; c.fill(new Path2D(d)); };
const stroke = (c, d, col, w = 2) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke(new Path2D(d)); };
const grad = (c, x0, y0, x1, y1, ...s) => { const g = c.createLinearGradient(x0, y0, x1, y1); s.forEach((v, i) => g.addColorStop(i / (s.length - 1), v)); return g; };
const rnd = s => { let a = s; return () => (a = (a * 16807) % 2147483647) / 2147483647; };

/* ---------- Portret: 200×240 ---------- */
function portrait(c, p, dead) {
  const sk = dead ? shade('#8f97a3', .15) : p.skin, sh = shade(sk, -.28), hi = shade(sk, .2), hr = p.hair, w = p.wide ? 1.12 : p.slim ? .92 : 1;
  c.save();
  box(c, 0, 0, 200, 240, grad(c, 0, 0, 200, 240, dead ? '#2c3444' : '#5a2734', dead ? '#141822' : '#200d16'));
  const g = c.createRadialGradient(40, 50, 5, 40, 50, 150); g.addColorStop(0, dead ? 'rgba(150,180,220,.3)' : 'rgba(255,196,130,.42)'); g.addColorStop(1, 'rgba(0,0,0,0)'); box(c, 0, 0, 200, 240, g);
  c.translate(100, 0); if (p.stoop) c.translate(0, 8); c.scale(w, 1);
  if (p.style === 'long') shape(c, 'M-52 90C-60 30 -30 22 0 22C34 22 60 34 54 96C52 130 66 160 50 186L-50 186C-64 160 -48 130 -52 90Z', shade(hr, -.1));
  // çiyinlər
  shape(c, 'M-92 250C-92 196 -62 184 -26 174L26 174C62 184 92 196 92 250Z', p.coat);
  shape(c, 'M26 174C62 184 92 196 92 250L30 250C44 220 40 196 26 174Z', shade(p.coat, -.35));
  if (p.dress) shape(c, 'M-34 178C-20 214 20 214 34 178L20 160L-20 160Z', sk);
  // boyun
  shape(c, 'M-20 138L20 138L24 180C10 196 -10 196 -24 180Z', sh);
  if (!p.dress) {
    shape(c, 'M-26 172L0 200L26 172L34 250L-34 250Z', p.coat2);
    shape(c, 'M-28 170L-46 188L-14 250L-2 250Z', shade(p.coat, .1)); shape(c, 'M28 170L46 188L14 250L2 250Z', shade(p.coat, -.22));
    shape(c, 'M-24 168L-4 198L-24 200Z', shade(p.coat2, .3)); shape(c, 'M24 168L4 198L24 200Z', shade(p.coat2, -.08));
    if (p.tie) shape(c, p.slim ? 'M0 198L-18 189L-18 209ZM0 198L18 189L18 209Z' : 'M-7 195L7 195L5 206L10 244L0 252L-10 244L-5 206Z', p.slim ? '#e9e2d2' : p.tie);
    if (p.scarf) { shape(c, 'M-34 164C-20 188 22 188 36 164L38 186C20 206 -20 206 -38 184Z', p.scarf); shape(c, 'M10 188L30 184L34 250L14 250Z', shade(p.scarf, -.2)); }
  }
  if (p.pearls) for (let i = -6; i <= 6; i++) { const a = i / 6; oval(c, a * 30, 200 - a * a * 24, 4.4, 4.4, '#f3e9e2'); oval(c, a * 30 - 1, 198.5 - a * a * 24, 1.5, 1.5, '#fff'); }
  // qulaqlar, baş
  oval(c, -42, 100, 8, 13, sh); oval(c, 42, 100, 8, 13, shade(sh, -.15));
  const face = 'M-42 84C-42 48 -24 36 0 36C24 36 42 48 42 84C42 118 32 136 16 148C6 155 -6 155 -16 148C-32 136 -42 118 -42 84Z';
  shape(c, face, sk);
  c.save(); c.clip(new Path2D(face));
  shape(c, 'M14 30L60 30L60 160L0 160C20 140 26 122 22 104C32 90 24 60 14 30Z', shade(sk, -.16));
  oval(c, -24, 112, 13, 9, shade(sk, dead ? 0 : .1)); if (p.lips && !dead) oval(c, -25, 112, 11, 7, 'rgba(200,80,80,.16)');
  if (p.age) { stroke(c, 'M-20 60C-8 57 8 57 20 60', sh, 1.2); stroke(c, 'M-24 122C-27 128 -25 134 -21 137M24 122C27 128 25 134 21 137', sh, 1.6); }
  if (p.age > 1) stroke(c, 'M-18 52C-6 49 8 49 18 52M-30 97C-26 101 -18 102 -12 100M12 100C18 102 26 101 30 97', sh, 1.4);
  if (p.beard === 'full') shape(c, 'M-46 96C-38 112 -28 116 -14 118C-6 114 6 114 14 118C28 116 38 112 46 96L46 170L-46 170ZM-13 130C-6 135 6 135 13 130C6 126 -6 126 -13 130Z', hr);
  c.restore();
  // gözlər
  for (const s of [-1, 1]) {
    c.save(); c.translate(s * 17, 90);
    if (dead) stroke(c, 'M-9 0C-4 4 4 4 9 0', shade(sk, -.5), 2);
    else {
      shape(c, 'M-10 1C-5 -6 5 -6 10 1C5 5 -5 5 -10 1Z', '#f4ece2'); oval(c, 1, -.5, 4.3, 4.6, '#2a1a16'); oval(c, -.6, -2, 1.3, 1.3, '#fff');
      stroke(c, 'M-10 0C-5 -7 5 -7 10 0', shade(sk, -.62), p.lips ? 2.6 : 1.9);
    }
    c.restore();
    stroke(c, s < 0 ? 'M-28 77C-22 72 -14 72 -8 76' : 'M8 76C14 72 22 72 28 77', p.style === 'bald' ? hr : shade(hr, p.age > 1 ? -.2 : 0), p.lips ? 2.6 : 4.6);
  }
  shape(c, 'M-1 88C-3 100 -10 106 -8 111C-3 115 5 115 9 111C10 105 3 100 2 88Z', shade(sk, -.13)); oval(c, -2, 106, 3.4, 4, hi);
  if (p.beard !== 'full' || 1) stroke(c, dead ? 'M-10 130C-4 129 4 129 10 131' : 'M-11 129C-4 132 4 132 11 128', p.lips && !dead ? p.lips : shade(sk, -.5), p.lips ? 5 : 2.4);
  if (p.beard === 'moustache') shape(c, 'M0 116C-8 112 -20 118 -25 127C-14 127 -6 125 0 122C6 125 14 127 25 127C20 118 8 112 0 116Z', hr);
  if (p.beard === 'full') shape(c, 'M0 115C-8 112 -18 117 -22 126C-12 125 -5 124 0 122C5 124 12 125 22 126C18 117 8 112 0 115Z', shade(hr, .08));
  if (p.beard === 'goatee') { shape(c, 'M0 116C-7 113 -16 118 -20 125C-12 125 -5 123 0 121C5 123 12 125 20 125C16 118 7 113 0 116Z', hr); shape(c, 'M-13 137C-6 134 6 134 13 137C12 156 6 172 0 178C-6 172 -12 156 -13 137Z', hr); }
  if (p.scar) stroke(c, 'M-34 96L-26 116', shade(sk, .4), 2.4);
  // saç
  const H = {
    slick: 'M-44 86C-50 40 -28 22 4 22C36 22 50 44 44 86C40 66 36 56 26 50C4 54 -22 50 -34 58C-40 66 -42 74 -44 86Z',
    side: 'M-45 88C-52 42 -30 20 2 20C38 18 52 46 45 88C42 72 38 62 34 56C14 60 -8 54 -18 44C-22 56 -38 60 -40 70Z',
    crop: 'M-43 82C-48 42 -26 26 0 26C26 26 48 42 43 82C40 66 36 54 28 50C10 45 -10 45 -28 50C-36 54 -40 66 -43 82Z',
    thin: 'M-44 92C-54 74 -46 54 -36 50C-40 64 -40 76 -40 92ZM44 92C54 74 46 54 36 50C40 64 40 76 40 92ZM-30 44C-10 28 20 30 34 46C14 38 -8 38 -30 44Z',
    bald: 'M-44 94C-50 80 -46 66 -40 62C-41 74 -40 84 -39 94ZM44 94C50 80 46 66 40 62C41 74 40 84 39 94Z',
    bun: 'M-46 96C-54 44 -30 24 0 24C30 24 54 44 46 96C42 74 34 60 16 52C4 48 -4 48 -14 52C-34 60 -42 74 -46 96Z',
    long: 'M-48 104C-56 44 -30 22 2 22C36 22 56 44 50 110C44 92 42 74 30 60C10 58 -8 50 -14 42C-20 58 -42 70 -48 104Z',
    hat: 'M-44 92C-48 74 -46 64 -42 60L42 60C46 64 48 74 44 92C41 82 40 74 38 66L-38 66C-40 74 -41 82 -44 92Z',
  };
  if (p.style === 'bun') { oval(c, 0, 18, 22, 17, shade(hr, -.1)); oval(c, -5, 14, 12, 8, shade(hr, .25)); }
  shape(c, H[p.style], hr); if (!['bald', 'thin', 'hat'].includes(p.style)) stroke(c, 'M-30 44C-18 32 -4 29 10 30', shade(hr, .28), 3);
  if (p.style === 'hat') { shape(c, 'M-36 52C-40 12 -22 4 -4 12C14 2 40 10 36 52Z', '#4a3026'); shape(c, 'M8 8C26 4 42 14 36 52L14 52C22 34 18 18 8 8Z', '#33201a'); box(c, -37, 42, 74, 11, '#1d1210'); shape(c, 'M-70 60C-40 44 40 44 70 60C40 70 -40 70 -70 60Z', '#573a2d'); shape(c, 'M-70 60C-40 70 40 70 70 60C40 76 -40 76 -70 60Z', '#2c1b16'); }
  if (p.glasses) { c.strokeStyle = '#c9a35a'; c.lineWidth = 2.4; for (const s of [-1, 1]) { c.beginPath(); c.arc(s * 17, 91, 13.5, 0, TAU); c.fillStyle = 'rgba(255,240,210,.14)'; c.fill(); c.stroke(); } stroke(c, 'M-4 90C-2 87 2 87 4 90M-30 88L-42 86M30 88L42 86', '#c9a35a', 2.2); stroke(c, 'M-24 86L-18 80', 'rgba(255,255,255,.7)', 2); }
  c.restore();
}

/* ---------- Fiqur: ayaq (0,0), hündürlük ~150 ---------- */
function person(c, p, x, y, dir, walk, t, o = {}) {
  c.save(); c.translate(x, y);
  if (!o.noShadow) oval(c, 0, 1, 26, 5, 'rgba(0,0,0,.4)');
  c.scale(dir * (p.wide ? 1.12 : p.slim ? .94 : 1), 1);
  const s = walk ? Math.sin(t * 9) : 0, br = Math.sin(t * 1.8) * .7, bob = walk ? -Math.abs(Math.cos(t * 9)) * 2 : 0;
  const col = o.sil || p.coat, dk = o.sil || shade(p.coat, -.35), sk = o.sil || p.skin, hr = o.sil || p.hair, pants = o.sil || '#231b20', S = v => o.sil || v;
  const leg = k => { c.strokeStyle = k > 0 ? pants : S('#17111a'); c.lineWidth = 12; c.lineCap = 'round'; c.beginPath(); c.moveTo(k * 4, -66); c.lineTo(k * 5 + s * k * 9, -34); c.lineTo(k * 5 + s * k * 17, -7 - Math.max(0, -s * k) * 6); c.stroke(); shape(c, `M${k * 5 + s * k * 17 - 7} ${-Math.max(0, -s * k) * 6}l0 -9l10 0l8 6l0 3z`, S('#0f0a0d')); };
  if (!p.dress) { leg(-1); leg(1); }
  else { shape(c, `M-13 -92C-20 -50 ${-28 - s * 3} -20 ${-27 - s * 4} -2L${27 + s * 4} -2C${26 + s * 3} -24 18 -56 13 -92Z`, col); shape(c, `M2 -92C12 -50 10 -20 8 -2L${27 + s * 4} -2C${26 + s * 3} -24 18 -56 13 -92Z`, dk); }
  c.translate(0, bob + br * .5); if (p.stoop) { c.translate(0, -60); c.rotate(.13); c.translate(0, 60); }
  const arm = (k, sw) => { c.save(); c.translate(k * 13, -110); c.rotate(sw); c.strokeStyle = k < 0 ? dk : S(shade(p.coat, .08)); c.lineWidth = 10; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 0); c.lineTo(k * 1, 22); c.lineTo(o.lamp && k > 0 ? 14 : 3, 42); c.stroke(); oval(c, o.lamp && k > 0 ? 17 : 3, 47, 5, 5.5, sk); c.restore(); };
  arm(-1, s * .5 + .06);
  if (p.dress) shape(c, 'M-14 -118C-6 -122 6 -122 14 -118L15 -88L-15 -88Z', col);
  else {
    const hem = p.long ? -30 : -56;
    shape(c, `M-17 -114C-10 -122 10 -122 17 -114L${19 + s * 2} ${hem}L${-19 - s * 2} ${hem}Z`, col); shape(c, `M5 -121C12 -120 15 -118 17 -114L${19 + s * 2} ${hem}L8 ${hem}Z`, dk);
    shape(c, 'M0 -120L10 -119L9 -86Z', S(p.coat2)); if (p.tie) shape(c, 'M6 -117L9 -117L9 -95L7 -92Z', S(p.tie));
    if (p.long) { box(c, -18, -80, 36, 5, S('#2a1a14')); }
  }
  if (p.scarf) shape(c, 'M-11 -124L13 -124L14 -113L-12 -112ZM-9 -114L-20 ' + (-92 + s * 3) + 'L-12 -90L-3 -112Z', S(p.scarf));
  box(c, -4, -127, 9, 10, S(shade(p.skin, -.25)));
  if (p.style === 'long') shape(c, 'M-13 -142C-18 -122 -16 -108 -11 -104L0 -108L2 -140Z', hr);
  oval(c, 2, -136, 11.5, 13.5, sk); shape(c, 'M12 -139L17 -132L12 -130Z', sk); if (!o.sil) { oval(c, -2, -134, 3, 4, shade(p.skin, -.2)); oval(c, 8, -138, 1.5, 1.9, '#1a1012'); stroke(c, 'M5 -142.5L11 -142', shade(p.hair, -.1), 1.6); stroke(c, 'M8 -128L12 -128.5', p.lips || shade(p.skin, -.5), 1.6); }
  if (p.beard) shape(c, p.beard === 'full' ? 'M-3 -134C0 -128 8 -131 13 -130C15 -120 6 -116 0 -121Z' : p.beard === 'goatee' ? 'M7 -127L13 -127L10 -114ZM7 -131L14 -131L13 -129L7 -128Z' : 'M6 -131L15 -131L15 -128L6 -128Z', hr);
  const T = { bald: 'M-9 -138C-10 -132 -8 -128 -5 -126L-4 -138Z', thin: 'M-10 -142C-12 -134 -9 -128 -5 -126L-3 -140Z', hat: 'M-10 -142C-11 -134 -8 -128 -5 -126L-3 -142Z' };
  shape(c, T[p.style] || 'M12 -144C10 -154 -8 -155 -11 -143C-13 -134 -10 -127 -6 -126C-6 -134 -3 -140 2 -143C6 -142 10 -142 12 -144Z', hr);
  if (p.style === 'bun') oval(c, -10, -149, 6, 6, hr);
  if (p.pearls) for (let i = 0; i < 5; i++) oval(c, -4 + i * 3, -116 + Math.sin(i) * 1.5, 1.6, 1.6, '#f3e9e2');
  if (p.glasses && !o.sil) { c.strokeStyle = '#d8b56a'; c.lineWidth = 1.2; c.beginPath(); c.arc(9, -137, 4.2, 0, TAU); c.moveTo(5, -138); c.lineTo(-2, -137); c.stroke(); }
  if (p.style === 'hat') { shape(c, 'M-12 -146C-12 -164 -2 -164 2 -160C8 -164 15 -160 14 -146Z', S('#4a3026')); box(c, -12, -149, 26, 4, S('#1d1210')); shape(c, 'M-20 -144C-8 -150 12 -150 24 -143C12 -140 -10 -140 -20 -144Z', S('#5d3f31')); }
  arm(1, o.lamp ? -.55 + s * .08 : -s * .5 - .05);
  if (o.lamp) { c.translate(36, -72 + s); stroke(c, 'M-6 0C-6 -9 6 -9 6 0', '#1b1412', 2); rbox(c, -7, 0, 14, 18, 2, '#ffdf9a'); oval(c, 0, 10, 3, 6, '#fff6d8'); box(c, -8, -1, 16, 3, '#2a1f1a'); box(c, -8, 17, 16, 4, '#2a1f1a'); }
  c.restore();
}

function corpse(c, p, x, y) { // üzüüstə / arxası üstə uzanmış
  c.save(); c.translate(x, y); oval(c, 0, 2, 74, 6, 'rgba(0,0,0,.4)');
  c.translate(-66, -9); c.rotate(-Math.PI / 2); c.translate(0, 0); c.scale(.8, 1); c.rotate(Math.PI); c.translate(0, 142);
  person(c, { ...p, skin: '#a9adb5' }, 0, -142 + 142, 1, 0, 0, { noShadow: 1 }); c.restore();
}

function craneFig(c, x, y, s, col) { c.save(); c.translate(x, y); c.scale(s, s); shape(c, 'M-10 0L10 0L8 -3L-8 -3Z', col); stroke(c, 'M-1 -3L-1 -14M3 -3L2 -14', col, 1.4); shape(c, 'M-14 -18C-8 -26 6 -26 9 -19C6 -12 -6 -11 -14 -18Z', col); stroke(c, 'M8 -20C15 -26 6 -34 11 -40', col, 2.4); shape(c, 'M9 -42L21 -38L11 -37Z', col); c.restore(); }

/* ---------- Otaqlar ---------- */
const PAL = { // divar, panel, döşəmə
  rauf: ['#4a5a58', '#3a2a26', '#5a4030'], seadet: ['#6d4660', '#4b2c3c', '#5c4034'], landing: ['#5d2a34', '#3d1f22', '#573a2c'], mirze: ['#4f5640', '#36291f', '#574030'], zaman: ['#3f4a5e', '#2c2a30', '#503a2e'],
  garden: ['#33505a', '#2d3f42', '#5b5a58'], dining: ['#7a2a35', '#43201f', '#5e3c2a'], hall: ['#6a2c38', '#43221f', '#61402d'], library: ['#3e4a3c', '#3b2419', '#59392a'], salon: ['#2f5560', '#3a2524', '#60402e'],
  coal: ['#3a3536', '#302b2d', '#38322f'], cold: ['#4a5966', '#3d4955', '#525c64'], cellar: ['#4b4144', '#3c3336', '#463d3b'], kitchen: ['#7c6a55', '#54443a', '#6a4a3a'], servant: ['#5c5550', '#443b38', '#4f3f35'],
};
const LIGHTS = { // x, y, radius, rəng
  rauf: [[415, 170, 210, '255,205,140']], seadet: [[165, 165, 200, '255,190,150']], landing: [[60, 110, 190, '255,190,130'], [470, 110, 190, '255,190,130']], mirze: [[430, 160, 210, '255,205,140']], zaman: [[430, 160, 210, '255,200,140']],
  garden: [[260, 60, 300, '120,165,215']], dining: [[260, 95, 300, '255,200,135']], hall: [[260, 60, 320, '255,195,130']], library: [[175, 235, 250, '255,150,80'], [460, 150, 190, '255,205,140']], salon: [[290, 80, 300, '255,205,150']],
  coal: [[80, 90, 170, '255,180,110']], cold: [[260, 50, 260, '150,190,225']], cellar: [[130, 90, 210, '255,185,120']], kitchen: [[150, 220, 220, '255,140,75'], [340, 80, 240, '255,205,145']], servant: [[330, 150, 200, '255,195,130']],
};
const WINDOWS = { rauf: [[60, 70, 80, 130]], seadet: [[400, 70, 80, 130]], landing: [[70, 60, 80, 140]], mirze: [[60, 70, 80, 130]], zaman: [[60, 70, 80, 130]], garden: [[20, 30, 480, 200]], dining: [[270, 55, 70, 130]], hall: [], library: [[385, 55, 60, 110]], salon: [[210, 50, 90, 140]] };

function wallpaper(c, id) {
  const [w, pn, fl] = PAL[id], base = ['coal', 'cold', 'cellar'].includes(id);
  box(c, 0, 0, RW, RH, grad(c, 0, 0, 0, FLOOR, shade(w, -.12), w));
  if (base) { const r = rnd(id.length * 977); for (let y = 0; y < 11; y++) for (let x = -1; x < 10; x++) { c.globalAlpha = .1 + r() * .25; rbox(c, x * 58 + (y % 2) * 29 + 2, y * 24 + 2, 54, 20, 4, r() > .5 ? '#000' : '#fff2e0'); } c.globalAlpha = 1; box(c, 0, 0, RW, FLOOR, w + '99'); }
  else if (id !== 'garden') {
    c.globalAlpha = .16; for (let x = 0; x < RW; x += 26) for (let y = 14; y < 190; y += 34) { const yy = y + (x / 26 % 2) * 17; shape(c, `M${x + 13} ${yy}c7 7 7 11 0 18c-7 -7 -7 -11 0 -18z`, '#ffe9c9'); } c.globalAlpha = 1;
    box(c, 0, 196, RW, FLOOR - 196, grad(c, 0, 196, 0, FLOOR, shade(pn, .1), pn)); box(c, 0, 194, RW, 5, shade(pn, .25)); box(c, 0, 199, RW, 2, shade(pn, -.4));
    for (let x = 10; x < RW; x += 64) { box(c, x, 208, 50, 44, shade(pn, -.25)); box(c, x + 3, 211, 47, 41, shade(pn, .06)); }
    box(c, 0, 0, RW, 9, shade(pn, .2)); box(c, 0, 9, RW, 3, shade(pn, -.4));
  }
  box(c, 0, FLOOR - 7, RW, 7, shade(pn, .16)); box(c, 0, FLOOR, RW, RH - FLOOR, grad(c, 0, FLOOR, 0, RH, shade(fl, -.3), fl));
  for (let i = -6; i < 24; i++) stroke(c, `M${260 + (i - 9) * 34} ${FLOOR}L${260 + (i - 9) * 48} ${RH}`, shade(fl, -.42), 1.3);
  for (const y of [270, 282]) box(c, 0, y, RW, 1, shade(fl, -.35));
}
function win(c, x, y, w, h, curtain) {
  box(c, x - 7, y - 7, w + 14, h + 14, '#2a1a18'); box(c, x, y, w, h, grad(c, 0, y, 0, y + h, '#22365c', '#6f8fb4'));
  shape(c, `M${x} ${y + h * .75}L${x + w * .3} ${y + h * .5}L${x + w * .5} ${y + h * .68}L${x + w * .8} ${y + h * .42}L${x + w} ${y + h * .62}V${y + h}H${x}Z`, '#a9c0d6'); shape(c, `M${x + w * .8} ${y + h * .42}L${x + w} ${y + h * .62}V${y + h}H${x + w * .6}Z`, '#7d98b6');
  box(c, x + w / 2 - 2, y, 4, h, '#2a1a18'); box(c, x, y + h * .4, w, 4, '#2a1a18'); box(c, x - 10, y + h + 5, w + 20, 6, '#4a3029'); shape(c, `M${x} ${y + h + 1}C${x + w * .3} ${y + h - 9} ${x + w * .7} ${y + h - 6} ${x + w} ${y + h + 1}Z`, '#e8f0f7');
  if (curtain) { const d = shade(curtain, -.3); for (const s of [0, 1]) { const X = s ? x + w + 16 : x - 16, k = s ? -1 : 1; shape(c, `M${X} ${y - 16}H${X + k * 36}C${X + k * 34} ${y + h * .4} ${X + k * 14} ${y + h * .6} ${X + k * 16} ${y + h + 40}H${X - k * 4}Z`, curtain); stroke(c, `M${X + k * 10} ${y - 10}C${X + k * 10} ${y + h * .5} ${X + k * 4} ${y + h * .7} ${X + k * 5} ${y + h + 36}M${X + k * 24} ${y - 10}C${X + k * 22} ${y + h * .3} ${X + k * 12} ${y + h * .5} ${X + k * 11} ${y + h + 20}`, d, 3); } box(c, x - 24, y - 20, w + 48, 7, '#8a6338'); }
}
const lampT = (c, x, y, col = '#d98a4f') => { box(c, x - 2, y, 4, 26, '#7a5a30'); oval(c, x, y + 26, 11, 3, '#7a5a30'); poly(c, [[x - 9, y - 22], [x + 9, y - 22], [x + 18, y + 2], [x - 18, y + 2]], grad(c, x - 18, 0, x + 18, 0, '#ffe2a8', col)); };
const sconce = (c, x, y) => { stroke(c, `M${x} ${y + 24}v-14`, '#8a6338', 5); shape(c, `M${x - 9} ${y - 8}h18l-4 18h-10z`, '#ffe6b0'); };
const table = (c, x, w, y, col = '#5b3524') => { box(c, x + 6, y, 7, 280 - y, shade(col, -.35)); box(c, x + w - 13, y, 7, 280 - y, shade(col, -.35)); rbox(c, x, y - 7, w, 9, 2, shade(col, .15)); box(c, x + 4, y + 2, w - 8, 9, shade(col, -.15)); };
function bed(c, x, w, col, y = 224) { box(c, x, y - 60, 10, 116, '#3b2018'); rbox(c, x + 2, y - 56, 12, 80, 4, '#5c3424'); box(c, x + w - 8, y - 14, 8, 70, '#3b2018'); box(c, x + 8, y + 26, w - 14, 14, '#4a2a1d'); rbox(c, x + 10, y, w - 18, 30, 8, '#e6dccb'); shape(c, `M${x + 60} ${y - 4}H${x + w - 10}V${y + 40}H${x + 64}C${x + 52} ${y + 20} ${x + 54} ${y + 6} ${x + 60} ${y - 4}Z`, col); shape(c, `M${x + 60} ${y + 18}H${x + w - 10}V${y + 40}H${x + 64}Z`, shade(col, -.28)); rbox(c, x + 16, y - 14, 44, 20, 9, '#f6eee0'); }
function wardrobe(c, x, w = 80, col = '#4c2c1f') { box(c, x, 84, w, 190, shade(col, -.2)); box(c, x - 5, 78, w + 10, 10, shade(col, .2)); for (const i of [0, 1]) { rbox(c, x + 5 + i * (w / 2 - 2), 94, w / 2 - 8, 160, 2, col); rbox(c, x + 9 + i * (w / 2 - 2), 100, w / 2 - 16, 66, 8, shade(col, .1)); rbox(c, x + 9 + i * (w / 2 - 2), 174, w / 2 - 16, 74, 2, shade(col, -.12)); oval(c, x + w / 2 - 5 + i * 10, 172, 2.4, 2.4, '#d8ab5c'); } }
const rug = (c, x, w, col) => { oval(c, x, 284, w, 11, shade(col, -.2)); oval(c, x, 283, w - 10, 8, col); c.strokeStyle = '#e8c890'; c.lineWidth = 1.4; c.beginPath(); c.ellipse(x, 283, w - 22, 6, 0, 0, TAU); c.stroke(); };
const chair = (c, x, k, col = '#5a2f22') => { box(c, x - 3, 172, 6, 60, col); rbox(c, x - 4 + (k < 0 ? -26 : 0), 226, 34, 8, 3, '#8e3540'); box(c, x - 3, 232, 5, 48, shade(col, -.3)); box(c, x + k * 24 - 2, 232, 5, 48, shade(col, -.3)); rbox(c, x - 5, 166, 10, 30, 4, shade(col, .12)); };
function stairs(c, x0, x1, y0, y1, col) { const n = 13; for (let i = 0; i < n; i++) { const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n, w = (x1 - x0) / n; box(c, x, y - (y0 - y1) / n, w + 1, y0 - y + (y0 - y1) / n, shade(col, -.35)); box(c, x, y - (y0 - y1) / n, w + 3, 5, shade(col, .25)); box(c, x + w * .5, y - 62, 3, 44, '#2c1712'); } stroke(c, `M${x0 + 4} ${y0 - 64}L${x1} ${y1 - 64}`, '#8b5a36', 7); rbox(c, x0 - 6, y0 - 84, 13, 84, 2, '#5b3424'); oval(c, x0, y0 - 89, 9, 9, '#b98246'); }

const ROOM = {
  rauf(c) { win(c, 60, 70, 80, 130, '#8c4a3c'); table(c, 160, 78, 226); box(c, 180, 211, 40, 6, '#eadfc8'); box(c, 184, 207, 40, 5, '#8b3440'); table(c, 288, 86, 232); wardrobe(c, 250 - 14, 1); shape(c, 'M306 224V200C306 192 356 192 356 200V224Z', '#3a221b'); stroke(c, 'M322 195C322 184 340 184 340 195', '#7a5136', 4); box(c, 306, 206, 50, 4, '#7a5136'); oval(c, 331, 209, 4, 4, '#d8ab5c'); bed(c, 384, 128, '#54736e'); lampT(c, 415, 176 - 24); rbox(c, 170, 70, 70, 84, 2, '#8a6338'); rbox(c, 176, 76, 58, 72, 0, '#e4d6b8'); stroke(c, 'M205 84v36M195 94c-6 14 4 20 10 24c6 -4 16 -10 10 -24M205 120l-8 22M205 120l8 22', '#7c4238', 2); },
  seadet(c) { win(c, 400, 70, 80, 130, '#a05c74'); shape(c, 'M200 60C250 24 330 24 380 60L370 72C330 50 250 50 210 72Z', '#8a5270'); shape(c, 'M200 60C214 130 200 190 192 262H214C224 180 226 120 214 68Z', '#9c6483'); bed(c, 212, 168, '#a86a86'); table(c, 142, 58, 224); rbox(c, 30, 90, 66, 90, 33, '#b98d4c'); rbox(c, 36, 96, 54, 78, 27, grad(c, 36, 96, 90, 174, '#b7c7d4', '#5c7084')); table(c, 20, 88, 226, '#6b3d3a'); for (const [x, h, f] of [[34, 16, '#cf9ab0'], [48, 11, '#d8b56a'], [60, 20, '#7fa6a8'], [88, 13, '#cf9ab0']]) rbox(c, x, 219 - h, 9, h, 3, f); },
  landing(c) { win(c, 70, 60, 80, 140, '#8c2d3c'); sconce(c, 30, 110); sconce(c, 475, 110); rug(c, 260, 230, '#8c2d3c'); for (let x = 200; x < 345; x += 14) box(c, x, 206, 5, 60, '#2c1712'); rbox(c, 192, 198, 160, 8, 3, '#8b5a36'); box(c, 192, 200, 9, 74, '#5b3424'); box(c, 344, 200, 9, 74, '#5b3424'); box(c, 204, 264, 138, 12, '#120a0c'); rbox(c, 220, 60, 90, 70, 2, '#8a6338'); box(c, 227, 67, 76, 56, grad(c, 0, 67, 0, 123, '#4b6c8c', '#d5b8a0')); shape(c, 'M227 112C250 96 270 108 303 94V123H227Z', '#3c4a48'); craneFig(c, 262, 112, .7, '#f3ece0'); box(c, 374, 226, 52, 48, '#8a8588'); box(c, 368, 218, 64, 10, '#aaa5a6'); box(c, 402, 228, 24, 46, '#6c676c'); },
  mirze(c) { win(c, 60, 70, 80, 130, '#6b6f45'); bed(c, 200, 126, '#6d7250'); table(c, 336, 130, 226); rbox(c, 146, 238, 56, 38, 4, '#6b452c'); box(c, 146, 252, 56, 3, '#3b2418'); box(c, 158, 238, 5, 38, '#3b2418'); box(c, 186, 238, 5, 38, '#3b2418'); stroke(c, 'M166 237C166 229 182 229 182 237', '#3b2418', 4); lampT(c, 430, 192 - 0); rbox(c, 350, 209, 12, 11, 2, '#b9703c'); rbox(c, 366, 206, 9, 14, 2, '#e9e2d2'); rbox(c, 330, 80, 150, 60, 1, '#4c2c1f'); for (let i = 0; i < 15; i++) rbox(c, 336 + i * 9.4, 88 + (i * 7 % 9), 8, 46 - (i * 7 % 9), 1, ['#8c7650', '#6c7a5c', '#8c4a3c', '#b8a679'][i % 4]); },
  zaman(c) { win(c, 60, 70, 80, 130, '#39465f'); bed(c, 170, 130, '#4d5d7c'); table(c, 312, 84, 228); rbox(c, 326, 207, 50, 14, 2, '#3a221b'); poly(c, [[326, 207], [376, 207], [370, 186], [332, 186]], '#5b3a2c'); poly(c, [[331, 205], [371, 205], [367, 189], [335, 189]], '#7d2a38'); lampT(c, 430, 176); table(c, 404, 52, 208); wardrobe(c, 462, 52); rbox(c, 312, 80, 74, 56, 2, '#2c2a30'); for (let i = 0; i < 3; i++) { oval(c, 330 + i * 19, 116, 7, 7, '#d8ab5c'); poly(c, [[325 + i * 19, 92], [335 + i * 19, 92], [333 + i * 19, 110], [327 + i * 19, 110]], ['#8c2d3c', '#4d7c74', '#8c2d3c'][i]); } },
  garden(c) { win(c, 20, 30, 480, 200); for (let i = 1; i < 6; i++) box(c, 20 + i * 80 - 3, 30, 6, 200, '#213236'); box(c, 0, 0, RW, 26, '#213236'); box(c, 0, 232, RW, 24, '#3c4e50'); const r = rnd(41); for (const [x, s, k] of [[60, 1.2, 0], [340, 1, 1], [470, 1.3, 0]]) { for (let i = 0; i < 11; i++) { const a = -2.7 + i * .23, l = (60 + r() * 50) * s, X = x + Math.cos(a) * l, Y = 236 + Math.sin(a) * l; stroke(c, `M${x} 240Q${(x + X) / 2} ${Y - 14} ${X} ${Y}`, ['#3f6b4c', '#2f5540', '#5a8455'][i % 3], 6); if (k && i % 3 == 0) oval(c, X, Y, 6, 6, '#d06a78'); } shape(c, `M${x - 22} 236H${x + 22}L${x + 15} 276H${x - 15}Z`, '#a35a3c'); box(c, x - 25, 232, 50, 8, '#bc6d49'); shape(c, `M${x + 4} 240H${x + 22}L${x + 15} 276H${x + 4}Z`, '#7f422d'); } shape(c, 'M400 240H440L434 276H406Z', '#8f8a80'); box(c, 396, 234, 48, 8, '#aaa59a'); oval(c, 420, 235, 20, 4, '#2c211d'); rbox(c, 130, 236, 110, 7, 2, '#5b4636'); rbox(c, 130, 206, 110, 7, 2, '#5b4636'); rbox(c, 130, 218, 110, 7, 2, '#5b4636'); for (const x of [138, 226]) box(c, x, 206, 5, 70, '#2a2220'); },
  dining(c) { win(c, 270, 55, 70, 130, '#8d3a44'); rbox(c, 44, 60, 76, 112, 2, '#b98d4c'); rbox(c, 51, 67, 62, 98, 0, '#eadfc4'); craneFig(c, 80, 96, .5, '#54303a'); for (let i = 0; i < 8; i++) box(c, 59, 104 + i * 7, 46 - (i % 3) * 5, 2, '#7a6656'); rbox(c, 400, 110, 100, 150, 2, '#4a2a1d'); box(c, 396, 104, 108, 9, '#6b3d2a'); for (let y = 124; y < 200; y += 32) { box(c, 406, y + 22, 88, 4, '#7a4a32'); for (let i = 0; i < 4; i++) oval(c, 418 + i * 21, y + 12, 9, 10, i % 2 ? '#d9cdb6' : '#8fa5ad'); } stroke(c, 'M260 0V40', '#8a6338', 3); stroke(c, 'M200 62C210 84 310 84 320 62M230 62C240 74 280 74 290 62', '#b98d4c', 4); for (const x of [200, 230, 290, 320]) { box(c, x - 3, 48, 6, 14, '#f4ead4'); oval(c, x, 42, 3, 6, '#fff0b8'); } for (const [x, k] of [[150, 1], [390, -1]]) chair(c, x, k); shape(c, 'M136 208H404L410 262H130Z', '#efe6d6'); shape(c, 'M136 218H404L410 262H130Z', '#cbbdac'); stroke(c, 'M170 220L166 260M230 220L228 260M300 220L303 260M360 220L364 260', '#ab9c8e', 2); oval(c, 270, 208, 134, 7, '#fbf4e6'); for (const x of [165, 300, 385]) { oval(c, x, 206, 14, 3, '#cfd8dc'); box(c, x + 18, 192, 2, 13, '#cfe0e6'); oval(c, x + 19, 190, 4, 6, 'rgba(200,225,235,.7)'); } },
  hall(c) { box(c, 0, 0, 1, 1, '#000'); rbox(c, 148, 92, 88, 170, 4, '#2b1713'); rbox(c, 154, 98, 37, 164, 2, '#6b3d2a'); rbox(c, 193, 98, 37, 164, 2, '#5a3022'); for (const x of [160, 199]) { rbox(c, x, 108, 25, 58, 12, '#6f8fb4'); rbox(c, x, 178, 25, 70, 2, '#492619'); } oval(c, 187, 184, 3, 3, '#d8ab5c'); oval(c, 197, 184, 3, 3, '#d8ab5c'); stairs(c, 256, 500, 262, 20, '#6b3d2a'); table(c, 12, 62, 224); rbox(c, 28, 214, 30, 4, 1, '#f2e8d2'); oval(c, 50, 213, 4, 3, '#a02c3c'); rbox(c, 92, 76, 46, 190, 3, '#4a2a1d'); shape(c, 'M88 78C92 56 138 56 142 78Z', '#6b3d2a'); oval(c, 115, 104, 18, 18, '#d8ab5c'); oval(c, 115, 104, 15, 15, '#f6ecd6'); rbox(c, 102, 134, 26, 92, 2, '#1d100d'); table(c, 414, 56, 222); shape(c, 'M424 214C424 204 460 204 460 214Z', '#17121a'); stroke(c, 'M424 199C430 193 454 193 460 199', '#17121a', 6); oval(c, 442, 209, 5, 4, '#d8ab5c'); stroke(c, 'M260 0V26', '#8a6338', 3); shape(c, 'M240 26H280L270 50H250Z', '#ffe6b0'); rug(c, 250, 200, '#7b2836'); },
  library(c) { box(c, 6, 28, 118, 236, '#2f1b13'); const r = rnd(77); for (let y = 36; y < 250; y += 36) { let x = 11; while (x < 112) { const w = 5 + r() * 6, h = 22 + r() * 8; box(c, x, y + 30 - h, w, h, ['#8c4a3c', '#6c7a5c', '#b8a679', '#54606e', '#7a3344', '#4c5a48'][r() * 6 | 0]); x += w + 1; } box(c, 8, y + 30, 114, 5, '#5b3626'); } rbox(c, 136, 150, 84, 116, 2, '#8a7f78'); box(c, 128, 142, 100, 11, '#a89c92'); rbox(c, 150, 180, 56, 84, 20, '#120a09'); shape(c, 'M160 262C156 236 172 234 172 214C184 224 182 236 188 232C200 246 198 256 194 262Z', '#f08a3c'); shape(c, 'M168 262C166 246 176 246 177 234C186 244 188 254 184 262Z', '#ffd98a'); stroke(c, 'M156 262L200 256M158 256L198 263', '#4a2a1d', 6); rbox(c, 148, 60, 62, 72, 2, '#b98d4c'); box(c, 154, 66, 50, 60, '#38433b'); craneFig(c, 178, 118, .9, '#c9c0ae'); win(c, 385, 55, 60, 110, '#5c3a2a'); chairArm(c, 325, '#7a3a2c'); table(c, 432, 74, 222); lampT(c, 462, 190); rbox(c, 440, 209, 12, 6, 1, '#f2e8d2'); rug(c, 330, 120, '#6d3a34'); chairArm(c, 325, '#7a3a2c'); },
  salon(c) { win(c, 210, 50, 90, 140, '#a88748'); rbox(c, 72, 66, 76, 100, 2, '#b98d4c'); box(c, 80, 74, 60, 84, '#1c1418'); box(c, 94, 169, 32, 7, '#d8ab5c'); rbox(c, 150 - 118 + 8, 196, 128, 40, 12, '#8e3540'); rbox(c, 34, 222, 140, 34, 9, '#a5444f'); box(c, 44, 256, 7, 20, '#2c1712'); box(c, 158, 256, 7, 20, '#2c1712'); shape(c, 'M270 196H400C404 196 406 200 406 204V228H270Z', '#1a1216'); shape(c, 'M274 192C286 130 350 112 392 128L398 192Z', '#2a1d22'); stroke(c, 'M330 192L356 122', '#d8ab5c', 2); rbox(c, 392, 206, 26, 11, 2, '#f4ead8'); box(c, 392, 206, 26, 3, '#1a1216'); box(c, 282, 228, 9, 50, '#120b0e'); box(c, 388, 228, 9, 50, '#120b0e'); shape(c, 'M278 214H398V218H278Z', '#3b2a30'); rbox(c, 436, 232, 40, 10, 3, '#8e3540'); box(c, 442, 242, 5, 36, '#2c1712'); box(c, 465, 242, 5, 36, '#2c1712'); rug(c, 330, 150, '#9a7a44'); stroke(c, 'M290 0V24', '#8a6338', 3); shape(c, 'M264 24H316L302 44H278Z', '#ffe6b0'); },
  coal(c) { shape(c, 'M10 276C50 180 120 170 190 210C230 226 260 254 280 276Z', '#17130f'); const r = rnd(9); for (let i = 0; i < 60; i++) { const x = 40 + r() * 210, y = 276 - r() * 78 * Math.sin((x - 10) / 270 * 3.1); poly(c, [[x, y], [x + 11, y - 6], [x + 18, y + 3], [x + 8, y + 9]], ['#2d2621', '#0f0c0a', '#443a33'][i % 3]); } stroke(c, 'M290 270L322 150', '#8a6338', 5); shape(c, 'M278 262L298 268L292 286C276 288 272 276 278 262Z', '#77808a'); rbox(c, 350, 60, 100, 76, 3, '#2a2220'); rbox(c, 356, 66, 88, 64, 2, '#75503a'); stroke(c, 'M356 98H444M378 66V130M422 66V130', '#33241d', 4); shape(c, 'M356 66H444V74C430 82 420 72 404 80C388 86 372 74 356 80Z', '#e8f0f7'); poly(c, [[366, 136], [434, 136], [470, 276], [410, 276]], '#3f3833'); stroke(c, 'M80 0V74', '#2c2422', 3); oval(c, 80, 84, 8, 10, '#ffe6b0'); },
  cold(c) { for (const x of [60, 210]) { box(c, x, 226, 14, 52, '#6b7a86'); box(c, x + 104 - 28, 226, 14, 52, '#6b7a86'); rbox(c, x - 14, 214, 118, 14, 2, '#9fb0bc'); box(c, x - 14, 222, 118, 6, '#74858f'); } box(c, 316, 20, 150, 244, '#1c242c'); rbox(c, 330, 218, 122, 12, 2, '#8797a3'); box(c, 338, 230, 10, 32, '#5c6a76'); box(c, 434, 230, 10, 32, '#5c6a76'); stroke(c, 'M20 26H300', '#2c353d', 6); for (const x of [60, 120, 180, 240]) stroke(c, `M${x} 26V48C${x} 60 ${x + 12} 58 ${x + 11} 50`, '#93a3af', 3); for (let x = 0; x < 300; x += 17) shape(c, `M${x} 0H${x + 11}L${x + 5} ${10 + x * 7 % 15}Z`, '#cfe0ec'); },
  cellar(c) { stairs(c, 256, 500, 262, 20, '#5b4a42'); for (const [x, y] of [[40, 232], [94, 232], [67, 186]]) { oval(c, x, y, 26, 26, '#4a2f20'); oval(c, x, y, 21, 21, '#75503a'); stroke(c, `M${x - 20} ${y}H${x + 20}M${x} ${y - 20}V${y + 20}`, '#33241d', 2); oval(c, x, y, 3.5, 3.5, '#2a1a14'); } rbox(c, 150, 170, 74, 96, 3, '#3c4046'); oval(c, 187, 206, 24, 24, '#23262b'); oval(c, 187, 206, 15, 15, '#8a5a36'); stroke(c, 'M187 206L200 192', '#d8ab5c', 3); box(c, 158, 244, 58, 10, '#23262b'); stroke(c, 'M130 0V70', '#2c2422', 3); oval(c, 130, 84, 8, 10, '#ffe6b0'); },
  kitchen(c) { for (let x = 0; x < RW; x += 24) for (let y = 120; y < 196; y += 24) rbox(c, x + 1, y + 1, 22, 22, 2, (x + y) / 24 % 2 ? '#b9a88c' : '#a08d74'); rbox(c, 90, 158, 124, 114, 4, '#2c2a2e'); rbox(c, 104, 190, 60, 50, 6, '#0f0b0a'); shape(c, 'M112 236C110 216 126 216 128 204C140 214 142 222 146 216C156 226 156 232 152 236Z', '#f08a3c'); box(c, 84, 152, 136, 9, '#49464c'); box(c, 110, 0, 40, 100, '#3a383d'); shape(c, 'M90 100H170L182 122H78Z', '#49464c'); rbox(c, 178, 128, 32, 24, 4, '#b9703c'); stroke(c, 'M210 134C224 130 222 144 210 146', '#b9703c', 4); stroke(c, 'M250 60H480', '#3b2418', 5); for (const [x, s] of [[270, 15], [308, 19], [350, 14], [388, 17]]) { stroke(c, `M${x} 60V84`, '#5b3a2c', 4); oval(c, x, 84 + s, s, s, '#a8602f'); oval(c, x - 4, 80 + s, s * .6, s * .55, '#d08a4c'); } table(c, 250, 230, 222, '#7a5136'); rbox(c, 412, 202, 40, 14, 2, '#8a6338'); for (let i = 0; i < 4; i++) box(c, 418 + i * 8, 190, 5, 14, '#f4ead4'); oval(c, 350, 212, 22, 7, '#d9cdb6'); for (const [x, f] of [[340, '#b34a3a'], [352, '#c98a3c'], [362, '#8f3a34']]) oval(c, x, 206, 8, 8, f); },
  servant(c) { bed(c, 60, 130, '#7c6f66'); box(c, 0, 60, RW, 4, '#362d2a'); for (const x of [262, 292]) stroke(c, `M${x} 64V76`, '#8a6338', 4); shape(c, 'M250 76H276L284 170H242Z', '#1f1d24'); rbox(c, 352, 232, 84, 44, 4, '#5b3a2c'); shape(c, 'M350 234C352 212 436 212 438 234Z', '#7a5136'); box(c, 386, 222, 14, 16, '#d8ab5c'); for (const x of [364, 420]) box(c, x, 216, 6, 60, '#33241d'); table(c, 306, 38, 206); lampT(c, 324, 174); rbox(c, 456, 110, 40, 50, 2, '#e4d6b8'); for (let i = 0; i < 6; i++) box(c, 461, 117 + i * 7, 30 - i % 3 * 6, 2, '#7a6656'); },
};
function chairArm(c, x, col) { rbox(c, x - 34, 166, 68, 80, 18, shade(col, -.18)); rbox(c, x - 27, 173, 54, 60, 13, col); rbox(c, x - 40, 214, 18, 50, 8, shade(col, .08)); rbox(c, x + 22, 214, 18, 50, 8, shade(col, -.28)); rbox(c, x - 24, 230, 48, 18, 6, shade(col, .12)); box(c, x - 24, 246, 48, 18, shade(col, -.34)); box(c, x - 34, 264, 7, 12, '#1d100d'); box(c, x + 27, 264, 7, 12, '#1d100d'); }

function sheetBody(c, x, y, w = 110) { shape(c, `M${x - w / 2} ${y}C${x - w / 2} ${y - 24} ${x - w / 2 + 22} ${y - 28} ${x - w / 2 + 28} ${y - 15}C${x} ${y - 24} ${x + 20} ${y - 13} ${x + w / 2 - 12} ${y - 17}L${x + w / 2} ${y}L${x + w / 2 - 6} ${y + 13}L${x - 10} ${y + 9}L${x - w / 2 + 6} ${y + 15}Z`, '#dfe6ea'); shape(c, `M${x - w / 2} ${y - 4}C${x} ${y - 9} ${x + 20} ${y - 2} ${x + w / 2} ${y - 4}V${y}L${x + w / 2 - 6} ${y + 13}L${x - 10} ${y + 9}L${x - w / 2 + 6} ${y + 15}Z`, '#a9b6bf'); }

// Fəsildən asılı əşyalar
function dynamicProps(c, id, S, t) {
  const ch = Math.min(S.ch, 5);
  if (id === 'dining') {
    for (let i = 0; i < 8 - ch; i++) craneFig(c, 200 + i * 13, 206, .42, i % 2 ? '#d5ecf4' : '#f4fbff');
    if (ch === 1) { const p = PEOPLE.elcin.look; shape(c, 'M330 262C322 226 332 206 352 200C372 196 388 208 392 262Z', p.coat); shape(c, 'M366 200C382 204 390 226 392 262H372Z', shade(p.coat, -.35)); stroke(c, 'M344 212C330 214 318 210 308 206', p.coat, 11); oval(c, 304, 204, 6, 5, '#a9adb5'); oval(c, 338, 197, 14, 11, '#a9adb5', -.3); shape(c, 'M328 194C328 180 350 180 353 194C350 202 344 192 328 194Z', p.hair); oval(c, 322, 206, 9, 2.4, '#8c4a24'); }
    for (let i = 0; i < 4; i++) { c.save(); c.translate(430 + i * 17, 204); c.rotate(-.1 + i * .06); box(c, -8, -5, 16, 10, '#f2e8d2'); stroke(c, 'M-8 -5L0 1L8 -5', '#b09a7c', 1); oval(c, 0, 1, 2, 2, '#a02c3c'); c.restore(); }
  }
  if (id === 'hall') {
    const a = Math.sin(t * 3.14) * .22; c.save(); c.translate(115, 138); c.rotate(a); box(c, -1, 0, 2, 58, '#d8ab5c'); oval(c, 0, 62, 8, 8, '#e8bd6c'); c.restore();
    const h = S.ch * 1.2; stroke(c, `M115 104L${115 + Math.sin(h) * 8} ${104 - Math.cos(h) * 8}M115 104L${115 + Math.sin(t * .1) * 12} ${104 - Math.cos(t * .1) * 12}`, '#1d100d', 1.8);
    if (S.ch >= 3) { if (S.ch === 3) corpse(c, PEOPLE.kerim.look, 340, 284); shape(c, 'M312 284C304 262 330 246 356 250C376 254 384 270 378 284Z', '#a5a1a6'); shape(c, 'M346 249C376 254 384 270 378 284H352C362 270 360 258 346 249Z', '#77727a'); stroke(c, 'M376 280C396 282 402 272 414 280', '#a5a1a6', 7); poly(c, [[296, 285], [306, 274], [316, 286]], '#8a858c'); poly(c, [[416, 286], [424, 277], [432, 286]], '#8a858c'); }
  }
  if (id === 'landing') { if (S.ch < 3) craneFig(c, 398, 218, 1.9, '#aaa5a6'); else { stroke(c, 'M420 218C430 224 424 236 432 246', '#b89a64', 3); oval(c, 386, 217, 10, 3, '#f0e4c8'); box(c, 383, 209, 6, 8, '#f0e4c8'); } }
  if (id === 'seadet') { oval(c, 170, 217, 13, 3, '#f0e8dc'); shape(c, 'M161 206H179L175 217H165Z', '#e4c9d2'); stroke(c, 'M179 208C185 208 184 214 177 214', '#e4c9d2', 2); if (S.ch === 2) { oval(c, 250, 206, 13, 10, '#b9b6bd'); shape(c, 'M236 204C234 190 262 188 263 202C254 196 244 196 236 204Z', '#c9c3c0'); shape(c, 'M262 206C290 196 340 206 366 216V228H262Z', '#a86a86'); } }
  if (id === 'zaman' && S.ch < 3) stroke(c, 'M338 197H358L362 204', '#1b1b20', 5);
  if (id === 'library' && S.ch >= 4) { shape(c, 'M308 196C312 184 334 182 342 194C350 206 340 214 344 226C336 222 334 236 328 230C318 232 322 216 312 214C304 208 304 202 308 196Z', '#c3182c'); oval(c, 318, 198, 4, 2.4, '#ee6a72'); }
  if (id === 'garden' && S.ch >= 4) stroke(c, 'M408 233L418 226L432 230', '#26262c', 5);
  if (id === 'garden' && S.ch >= 5) { shape(c, 'M60 300C80 262 160 250 250 266C330 260 400 282 440 300Z', '#dfe9f2'); if (S.ch === 5) corpse(c, PEOPLE.rauf.look, 250, 280); shape(c, 'M200 292C230 278 290 282 330 292Z', '#eef5fa'); rbox(c, 322, 262, 11, 24, 3, '#a03a46'); shape(c, 'M340 276H352L350 286H342Z', '#e4d6b8'); shape(c, 'M356 278H368L366 287H358Z', '#e4d6b8'); shape(c, 'M140 262C150 246 176 246 184 262L190 280H134Z', '#7d7364'); }
  if (id === 'cold') {
    if (S.ch >= 2) sheetBody(c, 105, 210); if (S.ch >= 3) sheetBody(c, 252, 210);
    if (S.ch >= 4) { sheetBody(c, 180, 268); sheetBody(c, 391, 214); for (let x = 322; x < 466; x += 16) box(c, x, 20, 5, 242, '#66727e'); box(c, 316, 20, 150, 7, '#7d8a96'); box(c, 316, 130, 150, 6, '#7d8a96'); rbox(c, 384, 124, 16, 20, 3, '#c79a4c'); }
    if (S.ch >= 5) for (let i = 0; i < 9; i++) oval(c, 400 + i * 14, 270 + (i % 2) * 9, 6, 2.6, 'rgba(210,235,250,.75)', .1);
  }
}
