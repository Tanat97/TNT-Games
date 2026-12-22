/* Rəqəm Yolu — rəqəmli sürüşmə tapmacasının qaydaları (interfeysdən asılı deyil).
   Lövhə: n×n uzunluqda massiv, 0 — boş xana. Həll: 1, 2, 3 … və sağ aşağı küncdə boş xana. */
(function (root) {
  'use strict';
  const goal = n => Array.from({ length: n * n }, (_, i) => (i + 1) % (n * n));
  const solved = b => b.every((v, i) => v === (i + 1) % b.length);
  const placed = b => b.filter((v, i) => v && v === i + 1).length;

  /* i xanasındakı daşı boş xanaya tərəf itələyəndə yerindən tərpənən xanalar (boş xanaya ən yaxından başlayaraq).
     Daş boş xana ilə eyni sətirdə və ya sütunda deyilsə — null. */
  function line(b, n, i) {
    const g = b.indexOf(0);
    if (!Number.isInteger(i) || i < 0 || i >= b.length || i === g) return null;
    const row = (i / n | 0) === (g / n | 0), col = i % n === g % n;
    if (!row && !col) return null;
    const d = (i > g ? 1 : -1) * (row ? 1 : n), out = [];
    for (let k = g + d; ; k += d) { out.push(k); if (k === i) return out; }
  }
  function slide(b, n, i) {
    const L = line(b, n, i); if (!L) return null;
    const r = b.slice(); let g = b.indexOf(0);
    L.forEach(k => { r[g] = b[k]; g = k; }); r[g] = 0; return r;
  }

  /* Düzülüşlərin düz yarısı həll olunmur: inversiyaların sayı (cüt ölçüdə boş xananın sətri ilə birlikdə) bunu göstərir */
  function solvable(b, n) {
    const a = b.filter(Boolean); let inv = 0;
    for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) if (a[i] > a[j]) inv++;
    return n % 2 ? inv % 2 === 0 : (inv + n - 1 - (b.indexOf(0) / n | 0)) % 2 === 0;
  }
  const dist = (b, n) => b.reduce((s, v, i) => v ? s + Math.abs(((v - 1) / n | 0) - (i / n | 0)) + Math.abs((v - 1) % n - i % n) : s, 0);
  const MIN = { 3: 10, 4: 28, 5: 60 };                  // çox asan düzülüş verməsin
  function shuffle(n, rnd = Math.random) {
    for (;;) {
      const b = goal(n);
      for (let i = b.length - 1; i > 0; i--) { const j = rnd() * (i + 1) | 0; [b[i], b[j]] = [b[j], b[i]]; }
      if (!solvable(b, n)) { const [x, y] = b.map((v, i) => i).filter(i => b[i]); [b[x], b[y]] = [b[y], b[x]]; }
      if (dist(b, n) >= MIN[n]) return b;
    }
  }
  root.YOL = { goal, solved, placed, line, slide, solvable, dist, shuffle };
})(typeof window === 'undefined' ? globalThis : window);
