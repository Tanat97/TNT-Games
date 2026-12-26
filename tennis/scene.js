/* STOLÜSTÜ TENNİS — 3D səhnə (three.js r128). Bütün teksturalar və bədənlər burada kodla qurulur, kənar fayl yoxdur. */
(function (root) {
  'use strict';
  const T = root.THREE, { HL, HW, TH, NH, NO, R, clamp, lerp } = root.TT, V3 = T.Vector3;
  const PHONE = matchMedia('(pointer:coarse)').matches;
  const v3 = (x, y, z) => new V3(x, y, z);

  /* ---------- teksturalar ---------- */
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const cnv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  function tex(c, rx, ry, srgb) { const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; if (rx) t.repeat.set(rx, ry || rx); t.anisotropy = 8; if (srgb) t.encoding = T.sRGBEncoding; return t; }
  /* Kənarları bitişən küy, 0..1 */
  function noise(n, cells, oct) {
    const out = new Float32Array(n * n); let amp = 1, sum = 0;
    for (let o = 0; o < oct; o++, cells *= 2, amp *= 0.55) {
      const g = Float32Array.from({ length: cells * cells }, rnd); sum += amp;
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const fx = x / n * cells, fy = y / n * cells, ix = fx | 0, iy = fy | 0; let u = fx - ix, w = fy - iy; u = u * u * (3 - 2 * u); w = w * w * (3 - 2 * w);
        const a = g[iy * cells + ix], b = g[iy * cells + (ix + 1) % cells], c = g[(iy + 1) % cells * cells + ix], d = g[(iy + 1) % cells * cells + (ix + 1) % cells];
        out[y * n + x] += amp * (a + (b - a) * u + (c - a) * w + (a - b - c + d) * u * w);
      }
    }
    for (let i = 0; i < out.length; i++) out[i] /= sum; return out;
  }
  function normal(h, n, k) {
    const c = cnv(n, n), g = c.getContext('2d'), d = g.createImageData(n, n);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const i = y * n + x, dx = (h[y * n + (x + 1) % n] - h[y * n + (x + n - 1) % n]) * k, dy = (h[(y + 1) % n * n + x] - h[(y + n - 1) % n * n + x]) * k, l = 1 / Math.hypot(dx, dy, 1);
      d.data[i * 4] = 128 - dx * l * 127; d.data[i * 4 + 1] = 128 + dy * l * 127; d.data[i * 4 + 2] = 128 + l * 127; d.data[i * 4 + 3] = 255;
    }
    g.putImageData(d, 0, 0); return c;
  }
  function paint(h, n, f) { const c = cnv(n, n), g = c.getContext('2d'), d = g.createImageData(n, n); for (let i = 0; i < n * n; i++) { const p = f(h[i], i % n, i / n | 0); d.data[i * 4] = p[0]; d.data[i * 4 + 1] = p[1]; d.data[i * 4 + 2] = p[2]; d.data[i * 4 + 3] = p[3] === undefined ? 255 : p[3]; } g.putImageData(d, 0, 0); return c; }

  /* ---------- hamar bədən formaları: məsafə funksiyası → tor ---------- */
  function blob(prims, res, o) {
    o = o || {}; const K = o.k || 0.02, lo = [9, 9, 9], hi = [-9, -9, -9];
    prims.forEach(p => { if (p.cut) return; const r = p.e ? 0 : Math.max(p.r, p.r2 || p.r); [p.a, p.b || p.a].forEach(q => { for (let i = 0; i < 3; i++) { const e = p.e ? p.e[i] : r; lo[i] = Math.min(lo[i], q[i] - e); hi[i] = Math.max(hi[i], q[i] + e); } }); });
    const pad = res * 2.5 + K * 0.3; for (let i = 0; i < 3; i++) { lo[i] -= pad; hi[i] += pad; } if (o.lo) for (let i = 0; i < 3; i++) { lo[i] = Math.max(lo[i], o.lo[i]); hi[i] = Math.min(hi[i], o.hi[i]); }
    const one = (p, x, y, z) => {
      if (p.e) { const a = (x - p.a[0]) / p.e[0], b = (y - p.a[1]) / p.e[1], c = (z - p.a[2]) / p.e[2], k0 = Math.sqrt(a * a + b * b + c * c), a1 = a / p.e[0], b1 = b / p.e[1], c1 = c / p.e[2], k1 = Math.sqrt(a1 * a1 + b1 * b1 + c1 * c1); return k1 > 1e-6 ? k0 * (k0 - 1) / k1 : -Math.min(p.e[0], p.e[1], p.e[2]); }
      const b = p.b || p.a, bx = b[0] - p.a[0], by = b[1] - p.a[1], bz = b[2] - p.a[2], px = x - p.a[0], py = y - p.a[1], pz = z - p.a[2], q = bx * bx + by * by + bz * bz, t = q ? clamp((px * bx + py * by + pz * bz) / q, 0, 1) : 0;
      const dx = px - bx * t, dy = py - by * t, dz = pz - bz * t; return Math.sqrt(dx * dx + dy * dy + dz * dz) - (p.r2 ? p.r + (p.r2 - p.r) * t : p.r);
    };
    const f = (x, y, z) => {
      let d = 9; for (let i = 0; i < prims.length; i++) { const p = prims[i], q = one(p, x, y, z), k = p.k || K; if (p.cut) { const h = Math.max(0, k - Math.abs(-q - d)) / k; d = Math.max(d, -q) + h * h * k / 4; } else { const h = Math.max(0, k - Math.abs(q - d)) / k; d = Math.min(d, q) - h * h * k / 4; } }
      return o.disp ? d + o.disp(x, y, z) : d;
    };
    const N = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / res) + 1), [nx, ny, nz] = N, val = new Float32Array(nx * ny * nz), id = new Int32Array(nx * ny * nz).fill(-1), at = (i, j, k) => (k * ny + j) * nx + i;
    /* Səthdən uzaq 4×4×4 bloklar tək ölçü ilə doldurulur: qurulma bir neçə dəfə sürətlənir */
    const Q = 4, far = res * Q * 0.87 * 1.7 + (o.disp ? 0.008 : 0);
    for (let K0 = 0; K0 < nz; K0 += Q) for (let J0 = 0; J0 < ny; J0 += Q) for (let I0 = 0; I0 < nx; I0 += Q) {
      const c = f(lo[0] + (I0 + 1.5) * res, lo[1] + (J0 + 1.5) * res, lo[2] + (K0 + 1.5) * res), skip = Math.abs(c) > far, ke = Math.min(nz, K0 + Q), je = Math.min(ny, J0 + Q), ie = Math.min(nx, I0 + Q);
      for (let k = K0; k < ke; k++) for (let j = J0; j < je; j++) for (let i = I0; i < ie; i++) val[at(i, j, k)] = skip ? c : f(lo[0] + i * res, lo[1] + j * res, lo[2] + k * res);
    }
    const pos = [], idx = [], ED = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
    const c8 = new Float32Array(8);
    for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      let m = 0; for (let q = 0; q < 8; q++) { c8[q] = val[at(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]; if (c8[q] < 0) m++; } if (!m || m === 8) continue;
      let x = 0, y = 0, z = 0, n = 0; for (const [a, b] of ED) if ((c8[a] < 0) !== (c8[b] < 0)) { const t = c8[a] / (c8[a] - c8[b]); x += (a & 1) + ((b & 1) - (a & 1)) * t; y += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; z += (a >> 2) + ((b >> 2) - (a >> 2)) * t; n++; }
      id[at(i, j, k)] = pos.length / 3; pos.push(lo[0] + (i + x / n) * res, lo[1] + (j + y / n) * res, lo[2] + (k + z / n) * res);
    }
    const quad = (a, b, c, d, s) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (s) idx.push(a, b, c, a, c, d); else idx.push(a, c, b, a, d, c); };
    for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
      const s = val[at(i, j, k)] < 0;
      if (s !== val[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], s);
      if (s !== val[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], s);
      if (s !== val[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], s);
    }
    const nor = [], uv = [], col = [], e = res * 0.6, us = o.uv || 8, C = new T.Color();
    for (let i = 0; i < pos.length; i += 3) {
      const x = pos[i], y = pos[i + 1], z = pos[i + 2]; let a = f(x + e, y, z) - f(x - e, y, z), b = f(x, y + e, z) - f(x, y - e, z), c = f(x, y, z + e) - f(x, y, z - e); const l = 1 / (Math.hypot(a, b, c) || 1); a *= l; b *= l; c *= l; nor.push(a, b, c);
      if (Math.abs(b) > 0.8) uv.push(x * us, z * us); else uv.push((Math.abs(a) > Math.abs(c) ? z : x) * us, y * us);
      if (o.color) { C.set(o.color(x, y, z, a, b, c)).convertSRGBToLinear(); col.push(C.r, C.g, C.b); }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); if (o.color) g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setIndex(idx); return g;
  }

  const S = { rigs: [] }; let ren, scene, cam, M = {}, arena, key, led, ledC, ledT, crowd = [], trail = [], ballM, ballSh, cheer = 0, raf = 0;

  function materials() {
    const n1 = noise(256, 16, 4), n2 = noise(256, 64, 2), n3 = noise(512, 8, 5);
    const weave = new Float32Array(128 * 128); for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) weave[y * 128 + x] = 0.5 + 0.25 * Math.sin(x / 128 * Math.PI * 16) * Math.cos(y / 128 * Math.PI * 16) + 0.25 * Math.sin((x + y) / 128 * Math.PI * 16);
    const std = o => new T.MeshStandardMaterial(o);
    const skinMap = tex(paint(n1, 256, h => { const k = 226 + h * 58; return [Math.min(255, k), Math.min(255, k * 0.985), Math.min(255, k * 0.965)]; }), 2, 2, true), skinN = tex(normal(n2, 256, 1.6), 2);
    M.skin = std({ vertexColors: true, map: skinMap, normalMap: skinN, normalScale: new T.Vector2(0.35, 0.35), roughness: 0.52, envMapIntensity: 0.7 });
    M.cloth = std({ vertexColors: true, normalMap: tex(normal(weave, 128, 2.2), 4), normalScale: new T.Vector2(0.28, 0.28), roughness: 0.86, envMapIntensity: 0.5 });
    M.shoe = std({ vertexColors: true, normalMap: tex(normal(weave, 128, 2), 3), normalScale: new T.Vector2(0.4, 0.4), roughness: 0.55 });
    M.hair = std({ vertexColors: true, roughness: 0.6, normalMap: tex(normal(n2, 256, 4), 2, 1) });
    M.eye = std({ color: 0xf4f1ea, roughness: 0.15 }); M.iris = std({ color: 0x2a1a10, roughness: 0.1 });
    /* taxta */
    const wood = paint(n3, 512, (h, x, y) => { const g = 0.5 + 0.5 * Math.sin((x + h * 90) * 0.35), f = n3[(y >> 4) * 512 + x], k = 0.8 + 0.14 * g + 0.2 * (f - 0.5); return [214 * k, 168 * k, 112 * k]; });
    M.wood = std({ map: tex(wood, 5, 5, true), roughness: 0.5 }); M.woodDark = std({ map: tex(wood, 8, 8, true), color: 0x9a6a45, roughness: 0.45 });
    /* rezin: xırda nahamarlıq, istifadə izləri */
    const wear = noise(256, 6, 4), rub = (r, g, b) => tex(paint(wear, 256, (h, x, y) => { const k = 0.86 + h * 0.26 + (n2[y * 256 + x] - 0.5) * 0.06; return [r * k, g * k, b * k]; }), 7, 7, true), rough = tex(paint(wear, 256, h => { const k = 95 + h * 90; return [k, k, k]; }), 7, 7);
    M.red = std({ map: rub(196, 26, 30), roughnessMap: rough, roughness: 1, normalMap: tex(normal(n2, 256, 1.2), 14) }); M.black = std({ map: rub(26, 26, 29), roughnessMap: rough, roughness: 1, normalMap: tex(normal(n2, 256, 1.2), 14) });
    M.sponge = std({ color: 0xe0a63a, roughness: 0.95 }); M.tape = std({ color: 0x14233f, roughness: 0.6 });
    M.steel = std({ color: 0x9aa3ad, metalness: 0.85, roughness: 0.35 }); M.dark = std({ color: 0x15181d, metalness: 0.3, roughness: 0.6 }); M.tyre = std({ color: 0x121212, roughness: 0.9 });
    M.grain = normal(noise(1024, 512, 1), 1024, 1.2); M.n1 = n1; M.n2 = n2; M.n3 = n3;
  }

  /* ---------- zal ---------- */
  function buildArena() {
    arena = new T.Group(); scene.add(arena);
    const std = o => new T.MeshStandardMaterial(o), box = (w, h, d, m, x, y, z, p, sh) => { const b = new T.Mesh(new T.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = sh !== false; b.receiveShadow = true; (p || arena).add(b); return b; };
    /* döşəmə: qırmızı idman örtüyü */
    const wear = noise(1024, 5, 6), fc = paint(wear, 1024, (h, x, y) => { const k = 0.88 + h * 0.2 + (rnd() - 0.5) * 0.07; return [128 * k, 33 * k, 29 * k]; }), g = fc.getContext('2d');
    g.globalAlpha = 0.09; for (let i = 0; i < 120; i++) { g.strokeStyle = i % 3 ? '#1d0b0a' : '#e9c9c0'; g.lineWidth = 0.5 + rnd() * 2.4; g.beginPath(); const x = rnd() * 1024, y = rnd() * 1024, a = rnd() * 6.3, l = 14 + rnd() * 60; g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + 6, y + Math.sin(a) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
    const floor = new T.Mesh(new T.PlaneGeometry(9, 16), std({ map: tex(fc, 3, 5.33, true), normalMap: tex(M.grain, 3, 5.33), normalScale: new T.Vector2(0.32, 0.32), roughness: 0.46, envMapIntensity: 0.55 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; arena.add(floor);
    const out = new T.Mesh(new T.PlaneGeometry(60, 60), std({ color: 0x1b2027, roughness: 0.6 })); out.rotation.x = -Math.PI / 2; out.position.y = -0.01; out.receiveShadow = true; arena.add(out);
    const lineM = std({ color: 0xe9e4da, roughness: 0.6 }); [[0, 7.6, 8.4, 0.05], [0, -7.6, 8.4, 0.05], [4.2, 0, 0.05, 15.2], [-4.2, 0, 0.05, 15.2]].forEach(a => { const l = new T.Mesh(new T.PlaneGeometry(a[2], a[3]), lineM); l.rotation.x = -Math.PI / 2; l.position.set(a[0], 0.003, a[1]); l.receiveShadow = true; arena.add(l); });
    /* yumşaq kölgə ləkəsi (masanın altı) */
    const ao = (w, d, a, x, z, p) => { const c = cnv(128, 128), q = c.getContext('2d'), r = q.createRadialGradient(64, 64, 8, 64, 64, 64); r.addColorStop(0, `rgba(0,0,0,${a})`); r.addColorStop(0.55, `rgba(0,0,0,${a * 0.6})`); r.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = r; q.fillRect(0, 0, 128, 128); const m = new T.Mesh(new T.PlaneGeometry(w, d), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.006, z); (p || arena).add(m); return m; }; S.ao = ao;
    ao(2.7, 4.2, 0.6, 0, 0);
    /* masa */
    const table = new T.Group(); arena.add(table);
    const tw = 1024, tl = 1840, c = cnv(tw, tl), q = c.getContext('2d'), nt = tex(paint(M.n1, 256, h => { const k = rnd() * 255; return [k, k, k, 13]; }));
    q.fillStyle = '#174a86'; q.fillRect(0, 0, tw, tl); q.globalAlpha = 1; q.fillStyle = q.createPattern(nt.image, 'repeat'); q.fillRect(0, 0, tw, tl);
    for (let i = 0; i < 90; i++) { q.globalAlpha = 0.05 + rnd() * 0.05; q.fillStyle = '#dfeaf5'; q.beginPath(); q.arc(rnd() * tw, rnd() * tl, 3 + rnd() * 4, 0, 7); q.fill(); }
    q.globalAlpha = 0.045; q.lineWidth = 1; q.strokeStyle = '#fff'; for (let i = 0; i < 60; i++) { q.beginPath(); const x = rnd() * tw, y = rnd() * tl; q.moveTo(x, y); q.lineTo(x + rnd() * 160 - 80, y + rnd() * 160 - 80); q.stroke(); }
    q.globalAlpha = 0.96; q.fillStyle = '#f4f4ef'; const mm = tw / 1525; q.fillRect(0, 0, 20 * mm, tl); q.fillRect(tw - 20 * mm, 0, 20 * mm, tl); q.fillRect(0, 0, tw, 20 * mm); q.fillRect(0, tl - 20 * mm, tw, 20 * mm); q.fillRect(tw / 2 - 1.5 * mm, 0, 3 * mm, tl);
    const topM = std({ map: tex(c, 1, 1, true), normalMap: tex(M.grain, 1, 1), normalScale: new T.Vector2(0.12, 0.12), roughness: 0.4, envMapIntensity: 0.8 }), side = std({ color: 0x12335c, roughness: 0.6 });
    const top = new T.Mesh(new T.BoxGeometry(HW * 2, 0.025, HL * 2), [side, side, topM, side, side, side]); top.position.y = TH - 0.0125; top.castShadow = top.receiveShadow = true; table.add(top);
    const edge = std({ color: 0xf0f0ea, roughness: 0.6 }); [1, -1].forEach(s => { box(HW * 2 + 0.004, 0.006, 0.003, edge, 0, TH - 0.003, s * (HL + 0.0005), table, false); box(0.003, 0.006, HL * 2, edge, s * (HW + 0.0005), TH - 0.003, 0, table, false); });
    [1, -1].forEach(s => { box(0.04, 0.05, HL * 2 - 0.16, M.dark, s * (HW - 0.06), TH - 0.05, 0, table); box(HW * 2 - 0.12, 0.05, 0.04, M.dark, 0, TH - 0.05, s * (HL - 0.08), table); });
    [1, -1].forEach(s => { [1, -1].forEach(k => { box(0.05, TH - 0.1, 0.05, M.steel, k * (HW - 0.12), (TH - 0.1) / 2 + 0.05, s * (HL - 0.28), table); box(0.045, TH - 0.2, 0.045, M.steel, k * (HW - 0.12), (TH - 0.2) / 2 + 0.12, s * 0.2, table); const w = new T.Mesh(new T.CylinderGeometry(0.055, 0.055, 0.03, 20), M.tyre); w.rotation.z = Math.PI / 2; w.position.set(k * (HW - 0.12), 0.055, s * 0.2); w.castShadow = true; table.add(w); const ft = new T.Mesh(new T.CylinderGeometry(0.035, 0.04, 0.05, 16), M.tyre); ft.position.set(k * (HW - 0.12), 0.025, s * (HL - 0.28)); table.add(ft); }); box(HW * 2 - 0.24, 0.035, 0.035, M.steel, 0, 0.2, s * (HL - 0.28), table); box(HW * 2 - 0.24, 0.05, 0.05, M.steel, 0, 0.14, s * 0.2, table); });
    [1, -1].forEach(k => box(0.03, 0.03, HL * 2 - 0.6, M.steel, k * (HW - 0.12), 0.42, 0, table));
    /* tor */
    const nc = cnv(64, 64), nq = nc.getContext('2d'); nq.strokeStyle = 'rgba(18,24,34,.95)'; nq.lineWidth = 5; for (let i = 0; i <= 64; i += 16) { nq.beginPath(); nq.moveTo(i, 0); nq.lineTo(i, 64); nq.moveTo(0, i); nq.lineTo(64, i); nq.stroke(); }
    const nw = (HW + NO) * 2, net = new T.Mesh(new T.PlaneGeometry(nw, NH - 0.012, 40, 4), new T.MeshStandardMaterial({ map: tex(nc, nw / 0.036, NH / 0.036, true), transparent: true, side: T.DoubleSide, roughness: 0.9, alphaTest: 0.12 })); net.position.y = TH + (NH - 0.012) / 2; net.castShadow = true; table.add(net); S.net = net; S.netBase = net.geometry.attributes.position.array.slice();
    S.band = box(nw, 0.015, 0.007, std({ color: 0xf6f6f2, roughness: 0.8 }), 0, TH + NH - 0.0075, 0, table);
    [1, -1].forEach(k => { const p = new T.Mesh(new T.CylinderGeometry(0.009, 0.009, NH + 0.05, 14), M.dark); p.position.set(k * (HW + NO), TH + NH / 2 - 0.02, 0); p.castShadow = true; table.add(p); box(NO + 0.03, 0.02, 0.05, M.dark, k * (HW + NO / 2), TH - 0.045, 0, table); box(0.06, 0.012, 0.06, M.dark, k * (HW - 0.02), TH + 0.006, 0, table); });
    /* reklam lövhələri */
    const sign = (txt, bg, fg) => { const s = cnv(512, 160), x = s.getContext('2d'); x.fillStyle = bg; x.fillRect(0, 0, 512, 160); x.fillStyle = fg; x.font = '800 italic 78px "Barlow Condensed",Arial Narrow,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, 256, 84); return std({ map: tex(s, 1, 1, true), roughness: 0.7 }); };
    const A = sign('TNT GAMES', '#0c2342', '#eef2f6'), B = sign('STOLÜSTÜ TENNİS', '#0c2342', '#f2b63c'), sd = std({ color: 0x0b1d36, roughness: 0.8 });
    const board = (x, z, ry, m) => { const b = new T.Mesh(new T.BoxGeometry(2.24, 0.72, 0.04), [sd, sd, sd, sd, m, m]); b.position.set(x, 0.37, z); b.rotation.y = ry; b.castShadow = b.receiveShadow = true; arena.add(b); };
    for (let i = 0; i < 4; i++) [1, -1].forEach(s => board((i - 1.5) * 2.26, s * 8, 0, i % 2 ? A : B)); for (let i = 0; i < 7; i++) [1, -1].forEach(s => board(s * 4.55, (i - 3) * 2.26, Math.PI / 2, i % 2 ? A : B));
    /* hakim masası və oyunçu yeşikləri */
    const um = std({ color: 0x20304a, roughness: 0.7 }); box(0.9, 0.7, 0.5, um, 3.3, 0.35, 0); box(1, 0.03, 0.6, M.woodDark, 3.3, 0.715, 0);
    [1, -1].forEach(s => { box(0.5, 0.42, 0.4, sd, -3.6 * s, 0.21, s * 5.6); const tw2 = box(0.42, 0.03, 0.3, std({ color: s > 0 ? 0xe9edf2 : 0xf2b63c, roughness: 1 }), -3.6 * s, 0.43, s * 5.6); tw2.rotation.y = 0.2; });
    /* canlı hesab ekranları */
    ledC = cnv(512, 160); ledT = new T.CanvasTexture(ledC); ledT.encoding = T.sRGBEncoding; const lm = new T.MeshBasicMaterial({ map: ledT, toneMapped: false, color: 0xb8b8b8 });
    [1, -1].forEach(s => [1, -1].forEach(k => { const p = new T.Mesh(new T.PlaneGeometry(2.6, 0.81), lm); p.position.set(k * 3.8, 1.35, s * 8.6); p.rotation.y = s > 0 ? Math.PI : 0; arena.add(p); box(2.7, 0.91, 0.08, M.dark, k * 3.8, 1.35, s * 8.65, arena, false); }));
    /* tribuna və tamaşaçılar */
    const st = std({ color: 0x20262f, roughness: 0.9 }), spots = []; const row = (n, w, f) => { for (let r = 0; r < 6; r++) for (let i = 0; i < n; i++) if (rnd() < 0.86) spots.push(f((i - (n - 1) / 2) * w + (rnd() - 0.5) * 0.14, r)); };
    for (let r = 0; r < 6; r++) { const h = 0.75 + r * 0.42; [1, -1].forEach(s => { box(13, h, 0.85, st, 0, h / 2, s * (10 + r * 0.85), arena, false); box(0.85, h, 18, st, s * (7 + r * 0.85), h / 2, 0, arena, false); }); }
    [1, -1].forEach(s => { row(22, 0.58, (u, r) => [u, 0.75 + r * 0.42, s * (10 + r * 0.85), s > 0 ? 0 : Math.PI]); row(30, 0.58, (u, r) => [s * (7 + r * 0.85), 0.75 + r * 0.42, u, s > 0 ? Math.PI / 2 : -Math.PI / 2]); });
    const bodyG = blob([{ a: [-0.13, 0.42, 0], b: [0.13, 0.42, 0], r: 0.08 }, { a: [0, 0.22, 0], e: [0.18, 0.26, 0.13] }, { a: [-0.1, 0.05, 0], b: [-0.11, 0.03, -0.36], r: 0.075 }, { a: [0.1, 0.05, 0], b: [0.11, 0.03, -0.36], r: 0.075 }, { a: [-0.2, 0.38, 0], b: [-0.15, 0.12, -0.22], r: 0.05 }, { a: [0.2, 0.38, 0], b: [0.15, 0.12, -0.22], r: 0.05 }], 0.05, { k: 0.05 });
    const headG = blob([{ a: [0, 0.63, -0.01], e: [0.082, 0.115, 0.1] }, { a: [0, 0.47, 0], b: [0, 0.56, 0], r: 0.05 }], 0.035, { k: 0.03, color: (x, y, z) => y > 0.67 || (z > 0.03 && y > 0.58) ? '#2a1d16' : '#d9a582' });
    const bi = new T.InstancedMesh(bodyG, std({ roughness: 0.95 }), spots.length), hi = new T.InstancedMesh(headG, std({ roughness: 0.8, vertexColors: true }), spots.length), pal = ['#7b2d2d', '#2c4a72', '#d8d4ca', '#3b3f46', '#a87b32', '#2f5a48', '#8a94a3', '#1f2733', '#b5543a'], C = new T.Color();
    spots.forEach((s, i) => { C.set(pal[rnd() * pal.length | 0]).convertSRGBToLinear(); bi.setColorAt(i, C); const k = 0.6 + rnd() * 0.4; C.setRGB(k, k, k); hi.setColorAt(i, C); }); bi.frustumCulled = hi.frustumCulled = false; arena.add(bi, hi); crowd = { spots, bi, hi, ph: spots.map(() => rnd() * 6.3), last: -9 }; seat(0);
    /* işıq fermaları */
    const lamp = new T.MeshBasicMaterial({ color: 0xfff6e6 }); [-2.4, 2.4].forEach(x => { box(0.12, 0.12, 12, M.dark, x, 6.6, 0, arena, false); for (let z = -4.5; z <= 4.5; z += 3) { box(0.7, 0.16, 0.5, M.dark, x, 6.45, z, arena, false); const l = new T.Mesh(new T.PlaneGeometry(0.6, 0.4), lamp); l.rotation.x = Math.PI / 2; l.position.set(x, 6.36, z); arena.add(l); } });
  }
  const seatM = new T.Matrix4(), seatQ = new T.Quaternion(), UP = new V3(0, 1, 0), ONE = new V3(1, 1, 1);
  function seat(t) { const c = crowd; c.spots.forEach((s, i) => { const j = cheer > 0 ? Math.max(0, Math.sin(t * 9 + c.ph[i])) * 0.14 * Math.min(1, cheer) : 0; seatQ.setFromAxisAngle(UP, s[3] + Math.sin(t * 0.6 + c.ph[i]) * 0.12); seatM.compose(v3(s[0], s[1] + j, s[2]), seatQ, ONE); c.bi.setMatrixAt(i, seatM); c.hi.setMatrixAt(i, seatM); }); c.bi.instanceMatrix.needsUpdate = c.hi.instanceMatrix.needsUpdate = true; }

  /* ---------- raket ---------- */
  function racket() {
    const g = new T.Group(), out = (r, cut) => { const s = new T.Shape(), n = 48; for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + 0.36 + (Math.PI * 2 - 0.72) * i / n, x = Math.cos(a) * 0.0755 * r, y = Math.sin(a) * 0.0795 * r; i ? s.lineTo(x, y) : s.moveTo(x, y); } if (!cut) { s.lineTo(-0.0135, -0.089); s.lineTo(0.0135, -0.089); } s.closePath(); return s; };
    const ex = (sh, d, z, m) => { const e = new T.Mesh(new T.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false, curveSegments: 4 }), m); e.position.z = z; e.castShadow = true; e.receiveShadow = true; g.add(e); };
    ex(out(1), 0.0058, -0.0029, M.wood); ex(out(0.985, 1), 0.0019, 0.0029, M.sponge); ex(out(0.985, 1), 0.0019, 0.0048, M.red); ex(out(0.985, 1), 0.0019, -0.0048, M.sponge); ex(out(0.985, 1), 0.0019, -0.0067, M.black);
    const h = new T.Mesh(new T.CylinderGeometry(0.0135, 0.0165, 0.102, 20), M.woodDark); h.scale.z = 0.78; h.position.y = -0.132; h.castShadow = true; g.add(h);
    [1, -1].forEach(s => { const st = new T.Mesh(new T.BoxGeometry(0.006, 0.1, 0.0015), M.tape); st.position.set(0, -0.132, s * 0.0118); st.rotation.x = -s * 0.012; g.add(st); }); return g;
  }

  /* ---------- oyunçu ---------- */
  const shade = (hex, k) => '#' + new T.Color(hex).multiplyScalar(k).getHexString();
  function gripHand(sk) {
    const nail = '#e8b7a0', kn = shade(sk, 0.93), F = [];
    [-0.1, -0.12, -0.139].forEach((y, i) => { const r = 0.0088 - i * 0.0006; F.push({ a: [-0.012, y, -0.027], b: [-0.028, y - 0.001, -0.008], r }, { a: [-0.028, y - 0.001, -0.008], b: [-0.019, y - 0.002, 0.017], r: r * 0.96 }, { a: [-0.019, y - 0.002, 0.017], b: [0.003, y - 0.002, 0.021], r: r * 0.88 }); });
    F.push({ a: [-0.006, -0.088, -0.026], b: [-0.024, -0.067, -0.019], r: 0.0092 }, { a: [-0.024, -0.067, -0.019], b: [-0.031, -0.044, -0.0145], r: 0.0082 });
    F.push({ a: [0.018, -0.128, -0.018], b: [0.027, -0.1, 0.002], r: 0.0125, r2: 0.0108 }, { a: [0.027, -0.1, 0.002], b: [0.012, -0.078, 0.0175], r: 0.0102, r2: 0.0092 });
    F.push({ a: [0.002, -0.118, -0.028], e: [0.026, 0.037, 0.0125], k: 0.012 }, { a: [0.004, -0.15, -0.026], b: [0.012, -0.215, -0.022], r: 0.021, r2: 0.0245, k: 0.02 });
    return blob(F, 0.0036, { k: 0.0065, uv: 14, color: (x, y, z) => Math.hypot(x - 0.0115, y + 0.0755, z - 0.0265) < 0.0065 ? nail : Math.hypot(x - 0.004, (y + 0.12) * 0.32, z - 0.03) < 0.0055 ? nail : (Math.abs(x + 0.028) < 0.006 && z < 0) ? kn : sk });
  }
  function openHand(sk) {
    const F = [{ a: [0, 0, 0.03], b: [0, -0.002, -0.02], r: 0.0235, r2: 0.022, k: 0.02 }, { a: [0, -0.003, -0.058], e: [0.041, 0.0125, 0.045], k: 0.015 }], L = [0.066, 0.076, 0.071, 0.056];
    L.forEach((l, i) => { const x = -0.029 + i * 0.0195, d = (i - 1.5) * 0.05, r = i === 3 ? 0.0075 : 0.0088, z0 = -0.092 + Math.abs(i - 1.2) * 0.004; F.push({ a: [x, -0.002, z0], b: [x + d * l * 0.5, 0.001, z0 - l * 0.52], r }, { a: [x + d * l * 0.5, 0.001, z0 - l * 0.52], b: [x + d * l, 0.009, z0 - l], r: r * 0.95, r2: r * 0.8 }); });
    F.push({ a: [0.03, -0.002, -0.03], b: [0.056, 0.004, -0.062], r: 0.0125, r2: 0.0105 }, { a: [0.056, 0.004, -0.062], b: [0.068, 0.012, -0.09], r: 0.0102, r2: 0.0085 });
    return blob(F, 0.004, { k: 0.007, uv: 14, color: (x, y, z) => y > 0.004 && z > -0.1 && z < -0.02 ? shade(sk, 1.04) : sk });
  }
  function head(o, sk) {
    const g = new T.Group(), add = (geo, m, p) => { const q = new T.Mesh(geo, m); q.castShadow = true; q.receiveShadow = true; if (p) q.position.set(...p); g.add(q); return q; }, lip = '#b4695a', brow = o.hair;
    add(blob([{ a: [0, 0.065, 0.012], e: [0.0745, 0.092, 0.094] }, { a: [0, 0.0, -0.018], e: [0.058, 0.078, 0.07], k: 0.04 }, { a: [0, -0.062, -0.062], r: 0.0165, k: 0.03 }, { a: [-0.038, 0.052, -0.068], b: [0.038, 0.052, -0.068], r: 0.0125, k: 0.02 }, { a: [0, 0.04, -0.082], b: [0, 0.007, -0.102], r: 0.0068, r2: 0.0098, k: 0.012 }, { a: [-0.011, 0.004, -0.09], b: [0.011, 0.004, -0.09], r: 0.0068, k: 0.008 }, { a: [-0.04, 0.008, -0.055], r: 0.021, k: 0.03 }, { a: [0.04, 0.008, -0.055], r: 0.021, k: 0.03 }, { cut: 1, a: [-0.031, 0.034, -0.094], r: 0.0125, k: 0.012 }, { cut: 1, a: [0.031, 0.034, -0.094], r: 0.0125, k: 0.012 }, { a: [-0.017, -0.0265, -0.078], b: [0.017, -0.0265, -0.078], r: 0.0062, k: 0.006 }, { a: [-0.014, -0.035, -0.077], b: [0.014, -0.035, -0.077], r: 0.0066, k: 0.004 }, { a: [-0.076, 0.022, 0.012], e: [0.009, 0.03, 0.017], k: 0.008 }, { a: [0.076, 0.022, 0.012], e: [0.009, 0.03, 0.017], k: 0.008 }, { a: [0, -0.03, 0.03], b: [0, -0.17, 0.045], r: 0.05, r2: 0.058, k: 0.035 }], 0.0048, { k: 0.012, uv: 9, color: (x, y, z) => z < -0.07 && Math.abs(x) < 0.022 && y < -0.021 && y > -0.041 ? lip : z < -0.045 && y < 0.0 && y > -0.075 && o.beard ? shade(sk, 0.8) : Math.abs(x) < 0.05 && Math.abs(x) > 0.012 && Math.abs(y - 0.054 + Math.abs(x) * 0.06) < 0.0052 && z < -0.055 ? brow : sk }), M.skin);
    add(blob([{ a: [0, 0.075, 0.017], e: [0.082, 0.098, 0.1] }, { a: [-0.02, 0.15, -0.035], b: [0.035, 0.155, -0.03], r: 0.024, k: 0.03 }, { cut: 1, a: [0, 0.01, -0.11], e: [0.072, 0.088, 0.1], k: 0.012 }, { cut: 1, a: [0, -0.075, 0.0], e: [0.14, 0.085, 0.14], k: 0.012 }, { cut: 1, a: [-0.08, 0.02, -0.01], r: 0.032, k: 0.01 }, { cut: 1, a: [0.08, 0.02, -0.01], r: 0.032, k: 0.01 }], 0.0055, { k: 0.02, uv: 12, disp: (x, y, z) => Math.sin(x * 190 + z * 60) * Math.sin(z * 150 + y * 70) * 0.0022, color: (x, y, z) => shade(o.hair, 0.85 + 0.35 * Math.abs(Math.sin(x * 170 + z * 50))) }), M.hair);
    [-1, 1].forEach(s => { add(new T.SphereGeometry(0.0122, 18, 14), M.eye, [s * 0.031, 0.034, -0.0785]); add(new T.SphereGeometry(0.0062, 14, 10), M.iris, [s * 0.031, 0.0335, -0.0862]); });
    return g;
  }
  const hidden = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  const _x = v3(), _y = v3(), _z = v3(), _m = new T.Matrix4(), _a = v3(), _b = v3();
  /* parça: A-dan B-yə, "qabaq" istiqaməti f */
  function bone(o, A, B, f, L) { _y.subVectors(B, A); const l = _y.length(); _y.multiplyScalar(1 / (l || 1)); _x.crossVectors(_y, f).normalize(); _z.crossVectors(_x, _y); _m.makeBasis(_x, _y, _z); o.quaternion.setFromRotationMatrix(_m); o.position.copy(A); o.scale.y = l / L; }
  function joint(A, B, l1, l2, pole, out) { _a.subVectors(B, A); const d = clamp(_a.length(), 0.05, 9), k = d > (l1 + l2) * 0.995 ? d / (l1 + l2) / 0.995 : 1, a = l1 * k, b = l2 * k; _a.multiplyScalar(1 / d); const p = (a * a - b * b + d * d) / (2 * d), h = Math.sqrt(Math.max(0, a * a - p * p)); _b.copy(pole).addScaledVector(_a, -pole.dot(_a)).normalize(); return out.copy(A).addScaledVector(_a, p).addScaledVector(_b, h); }

  const GEO = {}, HEAD = {};
  class Rig {
    constructor(side, o) {
      this.side = side; this.o = o; const g = this.g = new T.Group(); if (side) g.rotation.y = Math.PI; scene.add(g); const sk = o.skin, wr = (x, y, z) => Math.sin(y * 85 + x * 40 + Math.sin(z * 50)) * Math.sin(x * 55 - z * 65) * 0.0022;
      const geo = (k, f) => GEO[side + k] || (GEO[side + k] = f()), put = (geo, m, p) => { const q = new T.Mesh(geo, m); q.castShadow = q.receiveShadow = true; (p || g).add(q); return q; };
      this.racket = racket(); g.add(this.racket); put(geo('grip', () => gripHand(sk)), M.skin, this.racket);
      this.lh = new T.Group(); g.add(this.lh); put(geo('open', () => openHand(sk)), M.skin, this.lh);
      const upG = geo('upG', () => blob([{ a: [0, 0, 0], b: [0, 0.29, 0], r: 0.047, r2: 0.036 }, { a: [0, 0.13, -0.012], e: [0.04, 0.085, 0.042] }], 0.0085, { k: 0.02, color: () => sk }));
      const slG = geo('slG', () => blob([{ a: [0, -0.02, 0], b: [0, 0.17, 0], r: 0.066, r2: 0.061 }, { cut: 1, a: [0, 0.21, 0], b: [0, 0.3, 0], r: 0.052 }], 0.009, { k: 0.012, disp: (x, y, z) => wr(x, y, z) * 0.7, color: (x, y) => y > 0.198 ? o.trim : y > 0.165 ? shade(o.shirt, 0.9) : o.shirt }));
      const slS = geo('slS', () => blob([{ a: [0, -0.02, 0], b: [0, 0.1, 0], r: 0.058, r2: 0.054 }, { cut: 1, a: [0, 0.14, 0], b: [0, 0.24, 0], r: 0.047 }], 0.007, { k: 0.01, disp: (x, y, z) => wr(x, y, z), color: (x, y) => y > 0.128 ? o.trim : o.shirt }));
      const foG = geo('foG', () => blob([{ a: [0, 0, 0], b: [0, 0.25, 0], r: 0.038, r2: 0.0245 }, { a: [0, 0.075, 0], e: [0.044, 0.085, 0.04] }], 0.0075, { k: 0.02, color: () => sk }));
      const thG = geo('thG', () => blob([{ a: [0, 0.14, 0], b: [0, 0.42, 0], r: 0.072, r2: 0.053 }], 0.013, { k: 0.02, color: () => sk }));
      const shG = geo('shG', () => blob([{ a: [0, 0.02, 0], b: [0, 0.27, 0], r: 0.098, r2: 0.094 }, { cut: 1, a: [0, 0.33, 0], b: [0, 0.5, 0], r: 0.08 }], 0.012, { k: 0.015, disp: (x, y, z) => wr(x, y, z) * 1.1, color: (x, y, z) => Math.abs(z) < 0.016 && Math.abs(x) > 0.05 ? o.trim : o.shorts }));
      const caG = geo('caG', () => blob([{ a: [0, 0, 0], b: [0, 0.41, 0], r: 0.05, r2: 0.033 }, { a: [0, 0.13, 0.022], e: [0.05, 0.12, 0.05] }, { a: [0, 0.0, -0.018], e: [0.038, 0.045, 0.038] }], 0.0095, { k: 0.03, color: () => sk }));
      const soG = geo('soG', () => blob([{ a: [0, 0.27, 0], b: [0, 0.41, 0], r: 0.044, r2: 0.04 }], 0.0085, { disp: (x, y) => Math.sin(y * 260) * 0.0011, color: (x, y) => y < 0.262 ? o.trim : '#eceeea' }));
      const foot = geo('foot', () => blob([{ a: [0, 0.052, 0.05], e: [0.037, 0.045, 0.046] }, { a: [0, 0.05, -0.02], e: [0.041, 0.042, 0.075], k: 0.03 }, { a: [0, 0.036, -0.115], e: [0.046, 0.032, 0.07], k: 0.03 }, { a: [0, 0.09, 0.03], b: [0, 0.075, 0.03], r: 0.043, k: 0.025 }, { a: [0, 0.014, 0.05], e: [0.042, 0.016, 0.052], k: 0.01 }, { a: [0, 0.014, -0.05], e: [0.045, 0.015, 0.13], k: 0.01 }, { cut: 1, a: [0, 0.16, 0.03], r: 0.036, k: 0.01 }], 0.0062, { k: 0.015, uv: 10, color: (x, y, z) => y < 0.02 ? (y < 0.007 ? '#a8713c' : '#f3f3ef') : y < 0.03 && z < -0.12 ? '#f3f3ef' : Math.abs(x) > 0.022 && Math.abs(z + 0.02 + (y - 0.05) * 0.9) < 0.011 ? o.trim : Math.abs(x) > 0.022 && Math.abs(z - 0.012 + (y - 0.05) * 0.9) < 0.007 ? o.trim : Math.abs(x) < 0.016 && z < -0.005 && z > -0.1 && y > 0.05 ? (Math.sin(z * 420) > 0.1 ? '#ffffff' : shade(o.shoe, 0.75)) : o.shoe }));
      const limb = (a, b) => [0, 1].map(() => { const p = new T.Group(); a.forEach(x => put(x[0], x[1], p)); g.add(p); const q = new T.Group(); b.forEach(x => put(x[0], x[1], q)); g.add(q); return [p, q]; });
      this.arms = limb(o.self ? [[upG, M.skin], [slS, M.cloth]] : [[upG, M.skin], [slG, M.cloth]], [[foG, M.skin]]); this.legs = limb([[thG, M.skin], [shG, M.cloth]], [[caG, M.skin], [soG, M.cloth]]);
      this.feet = [0, 1].map(() => { const f = new T.Group(); put(foot, M.shoe, f); g.add(f); const s = S.ao(0.22, 0.42, 0.5, 0, 0, f); s.position.y = 0.007; return f; });
      const tg = this.torso = new T.Group(); g.add(tg);
      put(geo('torso', () => blob([{ a: [0, 0.03, 0], e: [0.158, 0.13, 0.118], k: 0.05 }, { a: [0, 0.18, 0], e: [0.138, 0.15, 0.1], k: 0.06 }, { a: [0, 0.36, 0], e: [0.168, 0.18, 0.118], k: 0.06 }, { a: [-0.145, 0.475, 0.01], b: [0.145, 0.475, 0.01], r: 0.056, k: 0.05 }, { a: [0, 0.53, 0.01], e: [0.075, 0.05, 0.062], k: 0.04 }], 0.0125, { k: 0.05, uv: 9, disp: (x, y, z) => wr(x, y, z) * 0.35 + Math.sin(y * 46 + x * 14 + Math.sin(x * 21) * 1.2) * 0.0022 * Math.max(0, 1 - Math.abs(y - 0.14) * 5), color: (x, y, z, a, b, c) => y < 0.035 ? o.shorts : y > 0.553 ? o.trim : (z < 0 && Math.abs(y - 0.34 - x * 0.35) < 0.03) ? o.trim : (Math.abs(a) > 0.86 ? shade(o.shirt, 0.72) : o.shirt) })), M.cloth, tg);
      this.head = (HEAD[side] || (HEAD[side] = head(o, sk))).clone(); g.add(this.head);
      if (o.self) { [tg, this.head].forEach(x => x.traverse(m => { if (m.isMesh) m.material = hidden; })); this.torso.traverse(m => { m.receiveShadow = false; }); }
      this.q = new T.Quaternion(); this.step = [0, 0]; this.fp = null; this.t = rnd() * 9; this.sw = 0; this.swv = 0; this.fh = 1; this.bx = 0.12; this.bz = HL + 0.86; this.hold = 0; this.tp = v3(); this.tilt = 0; this.happy = 0;
    }
    hit(power, top) { this.swv = 3.2 + power * 3.6; this.swt = top; }
    /* st: {x,y,z} raketin yerli yeri, hold: 0..1 servis topu ovucda, tilt */
    update(dt, st) {
      const o = this.o, self = o.self; this.t += dt; const breathe = Math.sin(this.t * 2.1) * 0.006;
      const bx = st.x * 0.72 - 0.13, bz = st.z + (self ? 0.6 : 0.62), k = 1 - Math.exp(-dt * 9); this.bx += (bx - this.bx) * k; this.bz += (Math.max(HL + 0.32, bz) - this.bz) * k;
      this.fh += ((st.x - this.bx > (this.fh > 0.5 ? -0.05 : 0.05) ? 1 : 0) - this.fh) * (1 - Math.exp(-dt * 16)); this.tilt += ((st.tilt || 0) - this.tilt) * k; this.hold += ((st.hold || 0) - this.hold) * (1 - Math.exp(-dt * 10));
      this.swv += (-this.sw * 190 - this.swv * 17) * dt; this.sw += this.swv * dt; const sw = this.sw;
      /* raket */
      const f = this.fh, h = _a.set(lerp(0.62, -0.62, f), -0.42 - 0.12 * this.hold, 0.52), F = _b.set(lerp(0.12, -0.12, f) * 0.5, -this.tilt * 0.75 - sw * 1.2, -1).normalize(); h.addScaledVector(F, -h.dot(F)).normalize();
      const Y = _y.copy(h).negate(), Z = _z.copy(F); if (f < 0.5) Z.negate(); const X = _x.crossVectors(Y, Z); _m.makeBasis(X, Y, Z); this.q.setFromRotationMatrix(_m); this.racket.quaternion.slerp(this.q, 1 - Math.exp(-dt * 22));
      const rk = this.racket; rk.position.set(st.x - sw * lerp(-0.5, 0.5, f), st.y + sw * 0.75 * (this.swt < 0 ? -0.8 : 1), st.z - sw * 1.5); rk.updateMatrix();
      const wrist = v3(0.012, -0.212, -0.022).applyMatrix4(rk.matrix);
      /* gövdə */
      const reach = Math.max(0, 1.02 - st.y) * 0.22, hipY = (self ? 0.88 : 0.82) - reach + breathe + this.happy * 0.05, lean = (self ? 0.24 : 0.36) + reach * 0.5, yaw = clamp((this.bx - st.x + 0.1) * 0.55, -0.5, 0.5) + sw * 1.2;
      const hip = v3(this.bx, hipY, this.bz); this.torso.position.copy(hip); this.torso.rotation.set(-lean, yaw, 0, 'YXZ'); this.torso.updateMatrix();
      const sh = s => { const q = v3(s * (self ? 0.235 : 0.185), 0.485, 0).applyMatrix4(this.torso.matrix); if (self) { q.z = this.bz + 0.06; q.y -= 0.12; } return q; }, La = self ? 0.35 : 0.29, Lb = self ? 0.31 : 0.25;
      const nk = v3(0, 0.655, -0.03).applyMatrix4(this.torso.matrix); this.head.position.set(nk.x, nk.y + 0.015, nk.z - 0.02); const lk = st.look; if (lk) { const dx = lk.x - nk.x, dy = lk.y - nk.y, dz = lk.z - nk.z; this.head.rotation.set(clamp(Math.atan2(dy, Math.hypot(dx, dz)), -0.5, 0.35), clamp(Math.atan2(-dx, -dz), -0.7, 0.7), 0, 'YXZ'); }
      /* sağ qol */
      const el = v3(); let A = sh(1); joint(A, wrist, La, Lb, _z.set(0.55 - (1 - f) * 0.2, -0.75, 0.35).clone(), el); bone(this.arms[0][0], A, el, v3(0, 0, -1), 0.29); bone(this.arms[0][1], el, wrist, v3(1, 0, 0), 0.25);
      /* sol qol: sərbəst əl, servisdə topu tutur */
      const H = this.hold, lx = lerp(this.bx - 0.27, st.hx || 0, H), ly = lerp(hipY + 0.2 + sw * 0.4 + breathe * 2 + this.happy * 0.35, st.hy || 1, H), lz = lerp(this.bz - 0.36, st.hz || 1.6, H);
      this.lh.position.set(lx, ly, lz); this.lh.rotation.set(lerp(0.25, 0, H), lerp(-0.5, -0.25, H), lerp(-1.15, 0, H), 'YXZ'); this.lh.updateMatrix(); const lw = v3(0, 0, 0.022).applyMatrix4(this.lh.matrix); A = sh(-1); joint(A, lw, La, Lb, v3(-0.6, -0.8, 0.3), el); bone(this.arms[1][0], A, el, v3(0, 0, -1), 0.29); bone(this.arms[1][1], el, lw, v3(1, 0, 0), 0.25);
      /* ayaqlar: yer dəyişəndə addım atır */
      const want = [[this.bx + 0.2, this.bz - (self ? 0.4 : 0.06)], [this.bx - 0.19, this.bz - (self ? 0.56 : 0.24)]]; if (!this.fp) this.fp = want.map(w => ({ x: w[0], z: w[1], fx: w[0], fz: w[1], t: 1, y: 0 }));
      this.fp.forEach((p, i) => {
        const d = Math.hypot(want[i][0] - p.x, want[i][1] - p.z);
        if (p.t >= 1) { const o2 = this.fp[1 - i]; if (d > 0.07 && (o2.t >= 1 || d > 0.35)) { p.fx = p.x; p.fz = p.z; p.t = 0; p.d = d; } }
        if (p.t < 1) { p.t = Math.min(1, p.t + dt / 0.17); const e = p.t * p.t * (3 - 2 * p.t); p.x = lerp(p.fx, want[i][0], e); p.z = lerp(p.fz, want[i][1], e); p.y = Math.sin(p.t * Math.PI) * Math.min(0.07, 0.03 + p.d * 0.1); if (p.t === 1 && S.onstep) S.onstep(this.side); }
        const ft = this.feet[i], s = i ? -1 : 1, heel = p.y * 2.2; ft.position.set(p.x, p.y + this.happy * 0.04, p.z); ft.rotation.set(-heel, -s * (self ? 0.13 : 0.28), 0, 'YXZ'); ft.children[1].position.y = 0.007 - p.y; ft.children[1].material.opacity = 1 - p.y * 8;
        const ank = v3(0, 0.1, 0.03).applyEuler(ft.rotation).add(ft.position), hj = v3(hip.x + s * 0.095, hipY - 0.02, hip.z), kn = joint(hj, ank, 0.42, 0.41, v3(s * 0.25, 0, -1), el); bone(this.legs[i][0], hj, kn, v3(0, 0, 1), 0.42); bone(this.legs[i][1], kn, ank, v3(0, 0, 1).applyAxisAngle(UP, -s * 0.2), 0.41);
      });
      this.happy *= Math.exp(-dt * 1.6);
    }
    palm(out) { return out.set(0, 0.0305, -0.066).applyMatrix4(this.lh.matrix); }
  }

  /* ---------- ətraf işığı ---------- */
  function envMap() {
    const s = new T.Scene(), b = (w, h, d, c, x, y, z) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color: c, side: T.DoubleSide })); m.position.set(x, y, z); s.add(m); };
    b(20, 10, 24, new T.Color(0.13, 0.145, 0.18), 0, 4, 0); b(12, 0.1, 18, new T.Color(0.22, 0.07, 0.06), 0, -0.9, 0); [-2.4, 2.4].forEach(x => { for (let z = -4.5; z <= 4.5; z += 3) b(1.1, 0.1, 0.8, new T.Color(17, 16, 14), x, 6.4, z); });
    const p = new T.PMREMGenerator(ren), t = p.fromScene(s, 0.03).texture; p.dispose(); return t;
  }

  S.init = function (canvas, me) {
    ren = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); ren.outputEncoding = T.sRGBEncoding; ren.toneMapping = T.ACESFilmicToneMapping; ren.toneMappingExposure = 1.02; ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFSoftShadowMap;
    scene = new T.Scene(); scene.background = new T.Color(0x07090d); scene.fog = new T.Fog(0x07090d, 9, 24); scene.environment = envMap();
    cam = new T.PerspectiveCamera(70, 1, 0.04, 60); materials(); buildArena();
    scene.add(new T.HemisphereLight(0xdfe8f5, 0x5a2320, 0.24));
    key = new T.SpotLight(0xfff1dc, 1.5, 0, 0.62, 0.5); key.position.set(1.3, 6.3, 0.9); key.target.position.set(0, 0.4, 0); key.castShadow = true; key.shadow.mapSize.set(PHONE ? 1024 : 2048, PHONE ? 1024 : 2048); key.shadow.camera.near = 2.5; key.shadow.camera.far = 9; key.shadow.bias = -0.00035; key.shadow.normalBias = 0.006; key.shadow.radius = 2.4; scene.add(key, key.target);
    const fill = new T.SpotLight(0xd6e4ff, 0.5, 0, 0.8, 0.7); fill.position.set(-2.6, 6, -3); fill.target.position.set(0, 0.5, 0); scene.add(fill, fill.target); const fill2 = new T.SpotLight(0xffe9d0, 0.42, 0, 0.8, 0.7); fill2.position.set(-2.4, 6, 4); fill2.target.position.set(0, 0.6, 0); scene.add(fill2, fill2.target);
    /* top */
    const bc = cnv(512, 256), q = bc.getContext('2d'); q.fillStyle = '#fbfaf5'; q.fillRect(0, 0, 512, 256); q.fillStyle = '#d2452f'; q.textAlign = 'center'; q.font = '800 italic 40px "Barlow Condensed",Arial,sans-serif'; [128, 384].forEach(x => { q.fillText('TNT', x, 128); q.font = '18px Arial'; q.fillText('★★★ 40+', x, 152); q.font = '800 italic 40px "Barlow Condensed",Arial,sans-serif'; }); q.fillStyle = 'rgba(120,110,95,.35)'; q.fillRect(0, 126, 512, 1.5);
    ballM = new T.Mesh(new T.SphereGeometry(R, 32, 22), new T.MeshStandardMaterial({ map: tex(bc, 1, 1, true), roughness: 0.38, emissive: 0xffffff, emissiveIntensity: 0.13 })); ballM.castShadow = true; scene.add(ballM); ballSh = S.ao(0.11, 0.11, 0.55, 0, 0, scene); ballSh.renderOrder = 2;
    for (let i = 0; i < 9; i++) { const m = new T.Mesh(new T.SphereGeometry(R * (1 - i * 0.07), 12, 8), new T.MeshBasicMaterial({ color: 0xfff4dd, transparent: true, opacity: 0.2 * (1 - i / 9), depthWrite: false })); m.visible = false; scene.add(m); trail.push(m); }
    S.view(me || 0); S.score(null); S.ready = true;
  };
  const LOOK = [
    { skin: '#d9a07c', hair: '#2b1c13', shirt: '#1d4f91', trim: '#f2f2ec', shorts: '#14233f', shoe: '#e9ecef' },
    { skin: '#c98e68', hair: '#17110d', shirt: '#b3262c', trim: '#f4e9d8', shorts: '#17191e', shoe: '#22262e', beard: true }
  ];
  /* me — hansı tərəfin gözü ilə baxırıq */
  S.view = function (me) {
    if (S.me === me && S.rigs.length) return; S.rigs.forEach(r => scene.remove(r.g)); S.me = me;
    S.rigs = [0, 1].map(i => new Rig(i, Object.assign({ self: i === me }, LOOK[i])));
  };
  S.flip = f => { if (arena) arena.rotation.y = f ? Math.PI : 0; };
  S.cheer = v => { cheer = Math.max(cheer, v); };
  S.score = function (d) {
    const q = ledC.getContext('2d'); q.fillStyle = '#070b12'; q.fillRect(0, 0, 512, 160); q.font = '800 58px "Barlow Condensed",Arial Narrow,sans-serif'; q.textBaseline = 'middle';
    if (!d) { q.fillStyle = '#f2b63c'; q.textAlign = 'center'; q.fillText('TNT GAMES', 256, 84); } else [0, 1].forEach(i => { const y = 44 + i * 74; q.textAlign = 'left'; q.fillStyle = '#e8edf3'; q.fillText(d.n[i], 18, y, 290); q.textAlign = 'center'; q.fillStyle = '#f2b63c'; q.fillText(d.g[i], 358, y); q.fillStyle = '#fff'; q.fillText(d.p[i], 450, y); });
    q.fillStyle = 'rgba(0,0,0,.28)'; for (let y = 0; y < 160; y += 4) q.fillRect(0, y, 512, 1.4); ledT.needsUpdate = true;
  };
  /* Topun yeri və fırlanması (dünya koordinatları) */
  const qd = new T.Quaternion(), ax = v3(); let tp = [];
  S.ball = function (b, dt, vis) {
    ballM.visible = vis; if (!vis) { ballSh.visible = false; trail.forEach(m => { m.visible = false; }); tp = []; return; }
    ballM.position.set(b.x, b.y, b.z); const w = Math.hypot(b.wx, b.wy, b.wz); if (w > 0.01) { ax.set(b.wx / w, b.wy / w, b.wz / w); qd.setFromAxisAngle(ax, Math.min(1.2, w * dt)); ballM.quaternion.premultiply(qd); }
    const on = Math.abs(b.x) < HW && Math.abs(b.z) < HL && b.y > TH, h = b.y - (on ? TH : 0); ballSh.visible = h < 1; ballSh.position.set(b.x, (on ? TH : 0) + 0.0035, b.z); ballSh.material.opacity = clamp(0.95 - h * 1.7, 0.12, 1); ballSh.scale.setScalar(0.7 + h * 1.6);
    const v = Math.hypot(b.vx, b.vy, b.vz); tp.unshift([b.x, b.y, b.z]); if (tp.length > 60) tp.pop();
    trail.forEach((m, i) => { const a = 0.007 * (i + 1); m.visible = v > 5.5 && tp.length > 2 && !b.held; if (m.visible) m.position.set(b.x - b.vx * a, b.y - b.vy * a, b.z - b.vz * a); });
  };
  /* Topun qarşılanacağı yeri göstərən halqa */
  let ring; S.mark = function (p, left) {
    if (!ring) { ring = new T.Mesh(new T.RingGeometry(0.076, 0.082, 48), new T.MeshBasicMaterial({ color: 0xf2b63c, transparent: true, depthWrite: false, depthTest: false, side: T.DoubleSide })); ring.renderOrder = 5; scene.add(ring); }
    ring.visible = !!p && left > -0.05; if (!ring.visible) return; ring.position.set(p.x, p.y, p.z); ring.quaternion.copy(cam.quaternion); ring.scale.setScalar(1 + clamp(left, 0, 0.6) * 1.5); ring.material.opacity = clamp(0.85 - left, 0.25, 0.8);
  };
  let nk = 0, nx = 0; S.netHit = (x, p) => { nk = p; nx = x; raf = 0; };
  function shakeNet(dt) { if (nk < 0.002 && !S.nd) return; raf += dt; nk *= Math.exp(-dt * 6); const p = S.net.geometry.attributes.position, b = S.netBase; for (let i = 0; i < p.count; i++) { const x = b[i * 3], e = Math.exp(-(x - nx) * (x - nx) * 14) * (1 - Math.abs(x) / 0.93); p.array[i * 3 + 2] = Math.sin(raf * 34) * nk * e; } p.needsUpdate = true; S.nd = nk > 0.002; }
  /* Kamera: oyunçunun gözü. mode: play | menu */
  const C = { pitch: -0.55, yaw: 0, x: 0.05, y: 1.62, z: 2.35, k: 0, fov: 70 }; S.cam = C;
  S.render = function (dt, o) {
    const w = innerWidth, h = innerHeight, asp = w / h; const dpr = Math.min(devicePixelRatio || 1, PHONE ? 1.75 : 2) * (S.q || 1);
    if (S.sz !== w + 'x' + h + dpr) { S.sz = w + 'x' + h + dpr; ren.setPixelRatio(dpr); ren.setSize(w, h, false); }
    const me = S.rigs[S.me], s = S.me ? -1 : 1, port = asp < 0.8, k = 1 - Math.exp(-dt * 7), now = performance.now() / 1000;
    if (o.menu) { const a = now * 0.07 + 0.7; cam.position.set(Math.sin(a) * 3.6, 1.95 + Math.sin(a * 0.7) * 0.25, Math.cos(a) * 3.9); cam.lookAt(port ? 0 : 0.0, port ? 0.35 : 0.8, 0); cam.fov = port ? 72 : 48; C.k = 0; }
    else {
      C.x += (me.bx + 0.04 - C.x) * k; C.z += (me.bz + (port ? 0.34 : 0.16) - C.z) * k; const lk = o.look || { x: 0, y: 1, z: 0 };
      const up = clamp((lk.y - 1.45) * 0.35, 0, 0.35), far = clamp(-lk.z * 0.03, -0.05, 0.05); C.pitch += ((port ? -0.52 : -0.555) + up + far - (o.serve ? 0.05 : 0) - C.pitch) * k; C.yaw += (clamp(-(lk.x - C.x) * 0.035 + C.x * 0.1, -0.16, 0.16) - C.yaw) * k; C.k *= Math.exp(-dt * 9);
      const br = Math.sin(now * 1.9) * 0.004; cam.position.set(s * C.x, C.y + (port ? 0.1 : 0) + br - C.k * 0.02, s * C.z); cam.rotation.set(C.pitch - C.k * 0.012, C.yaw + (S.me ? Math.PI : 0), 0, 'YXZ'); cam.fov = port ? 82 : clamp(78 - (asp - 1.4) * 8, 66, 79);
    }
    cam.aspect = asp; cam.updateProjectionMatrix(); me.g.visible = !o.menu; cheer = Math.max(0, cheer - dt * 0.55); if (now - crowd.last > (cheer > 0 ? 0.03 : 0.12)) { crowd.last = now; seat(now); } shakeNet(dt); ren.render(scene, cam);
  };
  root.Scene3 = S;
})(window);
