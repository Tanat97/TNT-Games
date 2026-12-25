/* KRAB KOLONİYASI — sonsuz dünya: eyni toxum (seed) bütün oyunçularda eyni dibi, bitkiləri və yerləri qurur */
(function () {
  'use strict';
  const K = window.K, { clamp, lerp, smooth } = K;
  let seed = 1;
  const h2 = (x, z, s) => { let n = (Math.imul(x, 374761393) + Math.imul(z, 668265263) + Math.imul(s + seed, 1274126177)) | 0; n = Math.imul(n ^ n >>> 13, 1103515245); n = Math.imul(n ^ n >>> 15, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
  const vn = (x, z, s) => { const a = Math.floor(x), b = Math.floor(z), u = x - a, v = z - b, p = u * u * (3 - 2 * u), q = v * v * (3 - 2 * v); return lerp(lerp(h2(a, b, s), h2(a + 1, b, s), p), lerp(h2(a, b + 1, s), h2(a + 1, b + 1, s), p), q); };
  const W = K.World = { C: 24, M: 90, setSeed(s) { seed = s | 0; W.seed = seed; chunks.clear(); lms.clear(); }, seed: 1, h2, vn };
  const chunks = new Map(), lms = new Map();

  /* Dalğalı sərhədli məsafə: zonaların və düşmən səviyyəsinin əsası */
  const far = W.far = (x, z) => Math.hypot(x, z) + (vn(x * .017, z * .017, 7) - .5) * 46 * smooth(30, 80, Math.hypot(x, z));
  /* 0..5 kəsr hissəsi ilə: rənglər zonalar arasında yumşaq keçir */
  W.zoneF = (x, z) => { const d = far(x, z); let v = 0; for (let i = 0; i < 5; i++) v += smooth(K.ZT[i] - 11, K.ZT[i] + 11, d); return v; };
  W.zone = (x, z) => { const d = far(x, z); let i = 0; while (i < 5 && d > K.ZT[i]) i++; return i; };
  W.tier = (x, z) => { const d = far(x, z); return d < K.ZT[4] ? W.zone(x, z) : 5 + Math.floor((d - K.ZT[4]) / 150); };
  W.level = (x, z) => 1 + Math.max(0, Math.floor((far(x, z) - 20) / 42));
  W.depth = (x, z) => Math.round(200 + Math.hypot(x, z) * 9);
  W.height = (x, z) => {
    const d = Math.hypot(x, z), f = smooth(34, 80, d);
    let y = -Math.min(d, 1400) * .045 * f + (vn(x * .35, z * .35, 1) - .5) * .22;
    if (f > 0) { const r = 1 - Math.abs(vn(x * .021, z * .021, 3) * 2 - 1); y += f * ((vn(x * .045, z * .045, 2) - .5) * 5.5 + r * r * 5 - 2 + (vn(x * .13, z * .13, 4) - .5) * 1.4); }
    return y;
  };

  /* Zonada nə bitir: [növ, çəki] */
  const MIX = [
    [['weed', 4], ['rock', 3.2], ['corA', 1.8], ['corB', 1.3], ['corC', 1.3], ['clam', .1]],
    [['kelp', 5], ['weed', 1.5], ['rock', 2.4], ['corA', .8], ['corC', .8], ['clam', .14]],
    [['bone', 4], ['rock', 2.6], ['weed', 1.6], ['corB', .7], ['clam', .2]],
    [['obs', 4], ['rock', 2.4], ['bone', .8], ['weed', .8], ['clam', .2]],
    [['crys', 4], ['obs', 1], ['corB', 1.2], ['weed', .8], ['rock', 1], ['clam', .3]],
    [['crys', 2], ['obs', 2], ['bone', 2], ['kelp', .8], ['weed', .6], ['rock', 1], ['clam', .5]]
  ].map(m => { const s = m.reduce((a, b) => a + b[1], 0); let c = 0; return m.map(x => [x[0], c += x[1] / s]); });
  /* Bəzək: [növ, çəki]; toxunulmur */
  const DEC = [
    [['grass', 5], ['peb', 2], ['star', .6], ['anem', 1.6], ['fan', 1]], [['grass', 7], ['peb', 1], ['tall', 3], ['anem', .6]], [['peb', 4], ['grass', 1.5], ['star', .5], ['fan', .4]],
    [['peb', 4], ['ember', 2.4], ['spire', 1.2]], [['shroom', 3], ['peb', 2], ['shard', 3], ['anem', .6]], [['shroom', 3.4], ['peb', 2], ['ember', .4], ['shard', 1], ['spire', .7]]
  ].map(m => { const s = m.reduce((a, b) => a + b[1], 0); let c = 0; return m.map(x => [x[0], c += x[1] / s]); });
  const roll = (m, r) => { for (const x of m) if (r < x[1]) return x[0]; return m[m.length - 1][0]; };

  W.chunk = (cx, cz) => {
    const id = cx + ',' + cz; let c = chunks.get(id); if (c) return c;
    c = { id, cx, cz, nodes: [], dec: [] }; const S = W.C;
    const near = [W.landmark(Math.floor(cx * S / W.M), Math.floor(cz * S / W.M)), W.landmark(Math.floor((cx + 1) * S / W.M), Math.floor(cz * S / W.M)), W.landmark(Math.floor(cx * S / W.M), Math.floor((cz + 1) * S / W.M)), W.landmark(Math.floor((cx + 1) * S / W.M), Math.floor((cz + 1) * S / W.M))].filter(Boolean);
    for (let i = 0; i < 16; i++) {
      const x = (cx + h2(cx * 31 + i, cz, 11)) * S, z = (cz + h2(cx, cz * 31 + i, 12)) * S, d = Math.hypot(x, z);
      if (d < 13 || near.some(l => Math.hypot(l.x - x, l.z - z) < 11)) continue;
      if (c.nodes.some(n => Math.hypot(n.x - x, n.z - z) < 2.6)) continue;
      const zn = W.zone(x, z), t = roll(MIX[zn], h2(cx * 7 + i, cz * 5, 13)), s = .8 + h2(cx + i, cz * 3, 14) * .55;
      c.nodes.push({ id: cx + '_' + cz + '_' + i, t, x, z, y: W.height(x, z), s, r: h2(cx, cz + i * 9, 15) * 6.283, h: h2(cx + i * 3, cz, 16), tier: W.tier(x, z), dmg: 0 });
    }
    for (let i = 0; i < 84; i++) {
      const x = (cx + h2(cx * 17 + i, cz, 21)) * S, z = (cz + h2(cx, cz * 17 + i, 22)) * S; if (Math.hypot(x, z) < 5) continue;
      c.dec.push({ t: roll(DEC[W.zone(x, z)], h2(cx * 3 + i, cz * 11, 23)), x, z, y: W.height(x, z), s: .65 + h2(cx + i, cz, 24) * .8, r: h2(cx, cz + i, 25) * 6.283, h: h2(cx * 5, cz + i, 26) });
    }
    if (chunks.size > 420) { const it = chunks.keys(); for (let i = 0; i < 120; i++) chunks.delete(it.next().value); }
    chunks.set(id, c); return c;
  };
  /* Hər 90 metrlik xanada bir möhtəşəm yer; ən yaxınları yuvadan bir qədər uzaqdadır */
  W.landmark = (mx, mz) => {
    const id = mx + '_' + mz; if (lms.has(id)) return lms.get(id);
    const x = (mx + .22 + h2(mx, mz, 41) * .56) * W.M, z = (mz + .22 + h2(mx, mz, 42) * .56) * W.M, d = Math.hypot(x, z); let l = null;
    if (d > 52) { const zn = W.zone(x, z), o = [['wreck', 'whale'], ['wreck', 'temple'], ['whale', 'whale', 'temple'], ['vents', 'vents', 'temple'], ['geode', 'geode', 'temple'], ['geode', 'vents', 'whale', 'temple', 'wreck']][zn]; l = { id, t: o[h2(mx, mz, 43) * o.length | 0], x, z, y: W.height(x, z), r: h2(mx, mz, 44) * 6.283, tier: W.tier(x, z) }; }
    if (lms.size > 900) lms.clear(); lms.set(id, l); return l;
  };
  /* Nadir ehtiyatın yuvaya ən yaxın zonası: yol işarəsi üçün */
  const zc = {}; W.zoneSpot = zn => { const k = seed + ':' + zn; if (zc[k]) return zc[k]; let b = null; for (let i = 0; i < 60; i++) { const a = i / 60 * 6.2832, s = Math.sin(a), c = Math.cos(a); for (let d = 50; d < (b ? b.d : 520); d += 5) if (W.zone(s * d, c * d) === zn && W.zone(s * (d + 14), c * (d + 14)) === zn) { b = { x: s * (d + 14), z: c * (d + 14), d }; break; } } return zc[k] = b; };
  W.landmarksNear = (x, z, r) => { const o = [], a = Math.floor((x - r) / W.M), b = Math.floor((x + r) / W.M), c = Math.floor((z - r) / W.M), d = Math.floor((z + r) / W.M); for (let i = a; i <= b; i++) for (let j = c; j <= d; j++) { const l = W.landmark(i, j); if (l && Math.hypot(l.x - x, l.z - z) < r) o.push(l); } return o; };
  W.nodesNear = (x, z, r, f) => { const S = W.C, a = Math.floor((x - r) / S), b = Math.floor((x + r) / S), c = Math.floor((z - r) / S), d = Math.floor((z + r) / S); for (let i = a; i <= b; i++) for (let j = c; j <= d; j++) for (const n of W.chunk(i, j).nodes) { const e = Math.hypot(n.x - x, n.z - z); if (e < r) f(n, e); } };
})();
