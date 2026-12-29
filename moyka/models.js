/* MOYKA 2 — 3D modellər: maşın (yuyulan səthi ilə), adamlar, əl alətləri. Hamısı kodla qurulur, kənar fayl yoxdur. */
(function () {
  'use strict';
  const T = window.THREE, MY = window.MY, D = MY.D;
  const PI = Math.PI, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const M = MY.M = {};
  const mats = {};
  const col = c => new T.Color(c);
  /* material keşi: eyni rəng və parametrlər bir dəfə yaradılır */
  M.mat = (c, o) => { o = o || {}; const k = c + JSON.stringify(o); if (mats[k]) return mats[k]; const m = new T.MeshStandardMaterial({ color: col(c), roughness: o.r == null ? 0.7 : o.r, metalness: o.m || 0, side: o.d ? T.DoubleSide : T.FrontSide, emissive: o.e ? col(o.e) : new T.Color(0), emissiveIntensity: o.ei == null ? 1 : o.ei, transparent: !!o.t, opacity: o.t || 1 }); if (o.env != null) m.envMapIntensity = o.env; return (mats[k] = m); };
  const mesh = (g, m, x, y, z) => { const o = new T.Mesh(g, m); o.position.set(x || 0, y || 0, z || 0); o.castShadow = true; o.receiveShadow = true; return o; };
  const box = (w, h, d, m, x, y, z) => mesh(new T.BoxGeometry(w, h, d), m, x, y, z);
  const cyl = (a, b, h, m, x, y, z, s) => mesh(new T.CylinderGeometry(a, b, h, s || 20), m, x, y, z);
  const sph = (r, m, x, y, z, s) => mesh(new T.SphereGeometry(r, s || 18, Math.max(8, (s || 18) * 0.7 | 0)), m, x, y, z);
  M.box = box; M.cyl = cyl; M.sph = sph; M.mesh = mesh;
  M.canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

  /* ================= MAŞIN =================
     Gövdə parametrik səthdir: u — arxadan önə (0..1), v — sol sırtdan damın üstündən sağ sırta (0..1).
     Eyni (u,v) həm teksturanın, həm də palçıq/köpük şəbəkəsinin (sim.js) koordinatıdır. */
  const SILL = 0.3, AX = [0.17, 0.82], WR = 0.33;
  function shape(def) {
    const L = def.L, W = def.W, P = def.p, belt0 = Math.min(def.H * 0.64, 1.02);
    const prof = u => { u = clamp(u, 0, 1); for (let i = 1; i < P.length; i++) if (u <= P[i][0]) { const a = P[i - 1], b = P[i], t = (u - a[0]) / (b[0] - a[0]); return lerp(a[1], b[1], t * t * (3 - 2 * t) * 0.35 + t * 0.65); } return P[P.length - 1][1]; };
    const e = u => Math.abs(u * 2 - 1);
    /* uclarda profil sırt hündürlüyünə enir: bamper üzü şaquli olur */
    const top = u => { const k = clamp((1 - e(u)) / 0.03, 0, 1); return SILL + (prof(u) - SILL) * Math.sqrt(k); };
    const hw = u => W / 2 * (0.8 + 0.2 * Math.pow(Math.max(0, 1 - Math.pow(e(u), 4)), 1 / 4)) * (1 - 0.05 * e(u) * e(u));
    const belt = u => Math.min(top(u) - 0.02, belt0 + (u > 0.5 ? -0.03 : 0.02) * e(u));
    /* yarım kəsik (sol): sırtdan dama qədər nöqtələr */
    function half(u) {
      const t = top(u), b = belt(u), h = hw(u), up = t - b, rw = up > 0.12 ? 0.74 : 0.97, pts = [];
      pts.push([-h * 0.96, SILL], [-h * 1.0, SILL + 0.12], [-h, (SILL + b) * 0.5], [-h * 0.99, b - 0.04], [-h * 0.97, b]);
      if (up > 0.12) { pts.push([-h * lerp(0.97, rw, 0.5), b + up * 0.55], [-h * rw, t - 0.05], [-h * rw * 0.85, t - 0.01]); }
      else pts.push([-h * 0.85, t - 0.005]);
      pts.push([-h * 0.4, t], [0, t]);
      let len = 0; const acc = [0]; for (let i = 1; i < pts.length; i++) { len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); acc.push(len); }
      return { pts, acc, len };
    }
    /* (u,v) → yerli nöqtə; maşının önü +z */
    function pos(u, v, out) {
      const H = half(u), right = v > 0.5, s = right ? (1 - v) * 2 : v * 2, want = s * H.len; let i = 1; while (i < H.acc.length - 1 && H.acc[i] < want) i++;
      const a = H.pts[i - 1], b = H.pts[i], k = (want - H.acc[i - 1]) / Math.max(1e-6, H.acc[i] - H.acc[i - 1]);
      out[0] = lerp(a[0], b[0], k) * (right ? -1 : 1); out[1] = lerp(a[1], b[1], k); out[2] = (u - 0.5) * L; return out;
    }
    return { def, L, W, top, belt, hw, pos, half };
  }
  M.shape = shape;
  const shapes = {}, geos = {};
  M.shapeOf = ty => shapes[ty] || (shapes[ty] = shape(D.CARS[ty]));
  /* gövdənin həndəsəsi (hər maşın tipinə bir dəfə) */
  function bodyGeo(ty, off) {
    const k = ty + ':' + off; if (geos[k]) return geos[k];
    const S = M.shapeOf(ty), NU = 72, NV = 44, pos = [], uv = [], idx = [], p = [0, 0, 0];
    for (let i = 0; i <= NU; i++) { const u = i / NU; for (let j = 0; j <= NV; j++) { const v = j / NV; S.pos(u, v, p); pos.push(p[0], p[1], p[2]); uv.push(u, v); } }
    for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) { const a = i * (NV + 1) + j, b = a + NV + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    if (off) { const P = g.attributes.position, N = g.attributes.normal; for (let i = 0; i < P.count; i++) P.setXYZ(i, P.getX(i) + N.getX(i) * off, P.getY(i) + N.getY(i) * off, P.getZ(i) + N.getZ(i) * off); }
    g.computeBoundingSphere(); g.computeBoundingBox();
    return (geos[k] = g);
  }
  /* teksturanın sinifləri: 0 rəng, 1 şüşə, 2 plastik, 3 fara, 4 stop, 5 təkər yuvası, 6 nömrə, 7 tikiş */
  const TW = 256, TH = 128, cls = {};
  function classes(ty) {
    if (cls[ty]) return cls[ty];
    const S = M.shapeOf(ty), def = S.def, out = new Uint8Array(TW * TH), p = [0, 0, 0], g0 = def.glass[0], g1 = def.glass[1];
    for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) {
      const u = (x + 0.5) / TW, v = (y + 0.5) / TH; S.pos(u, v, p); const ax = Math.abs(p[0]), h = S.hw(u), t = S.top(u), b = S.belt(u), side = ax > h * 0.9;
      const slope = Math.abs(S.top(u + 0.01) - S.top(u - 0.01)) / 0.02 / def.L; let c = 0;
      if (p[1] < 0.43 && (u < 0.05 || u > 0.95)) c = 2;
      else if (side && p[1] < 0.42) c = 2;
      if (side) for (const a of AX) { const dz = p[2] - (a - 0.5) * def.L, dy = p[1] - WR; if (dz * dz + dy * dy < 0.43 * 0.43) c = 5; }
      if (p[1] > b + 0.05 && u > g0 - 0.12 && u < g1 + 0.1) {
        const sideUp = ax > h * 0.62 && p[1] < t - 0.05;
        if (sideUp && u > g0 && u < g1) c = Math.abs(u - (g0 + g1) / 2) < 0.012 ? 0 : 1;
        else if (!sideUp && slope > 0.32 && ax < h * 0.68) c = 1;
      }
      if (u > 0.955 && p[1] > b - 0.27 && p[1] < b - 0.08 && ax > h * 0.42) c = 3;
      if (u < 0.04 && p[1] > b - 0.24 && p[1] < b - 0.06 && ax > h * 0.42) c = 4;
      if ((u > 0.975 || u < 0.025) && ax < 0.24 && p[1] > 0.36 && p[1] < 0.5) c = 6;
      if (c === 0 && side && p[1] < b && p[1] > 0.45 && (Math.abs(u - g0 - 0.02) < 0.005 || Math.abs(u - (g0 + g1) / 2) < 0.005 || Math.abs(u - g1 + 0.01) < 0.005)) c = 7;
      out[y * TW + x] = c;
    }
    return (cls[ty] = out);
  }
  /* rəng və kələ-kötürlük teksturaları */
  function paintTex(ty, color) {
    const c = classes(ty), cv = M.canvas(TW, TH), rm = M.canvas(TW, TH), x = cv.getContext('2d'), y = rm.getContext('2d'), A = x.createImageData(TW, TH), B = y.createImageData(TW, TH);
    const pc = col(color), pr = pc.r * 255, pg = pc.g * 255, pb = pc.b * 255;
    const C = [[pr, pg, pb], [14, 20, 26], [34, 35, 38], [235, 238, 240], [190, 20, 22], [10, 10, 11], [236, 236, 230], [pr * 0.55, pg * 0.55, pb * 0.55]];
    const RM = [[0, 90, 120], [0, 10, 40], [0, 170, 0], [0, 30, 120], [0, 40, 40], [0, 220, 0], [0, 120, 0], [0, 120, 90]];   // g kələ-kötürlük, b metal
    for (let i = 0; i < TW * TH; i++) { const k = c[i], q = C[k], r = RM[k], n = i * 4; A.data[n] = q[0]; A.data[n + 1] = q[1]; A.data[n + 2] = q[2]; A.data[n + 3] = 255; B.data[n] = 255; B.data[n + 1] = r[1]; B.data[n + 2] = r[2]; B.data[n + 3] = 255; }
    x.putImageData(A, 0, 0); y.putImageData(B, 0, 0);
    const t1 = new T.CanvasTexture(cv), t2 = new T.CanvasTexture(rm); t1.flipY = t2.flipY = false; t1.encoding = T.sRGBEncoding; t1.anisotropy = t2.anisotropy = 4;
    return [t1, t2];
  }

  /* palçıq, köpük və damcı naxışları (bütün maşınlar üçün ortaq) */
  let pats = null;
  function patterns() {
    if (pats) return pats; const W = TW, H = TH, r = MY.Sim.rng(77);
    const mk = f => { const c = M.canvas(W, H); f(c.getContext('2d')); return c; };
    const grime = mk(x => {
      x.fillStyle = '#4f4131'; x.fillRect(0, 0, W, H);
      for (let i = 0; i < 6000; i++) { const v = r(); x.fillStyle = `rgba(${v < 0.5 ? '52,44,33' : '128,114,92'},${0.15 + r() * 0.3})`; x.fillRect(r() * W, r() * H, 1 + r() * 1.5, 1 + r() * 1.5); }
      for (let i = 0; i < 140; i++) { const a = r() * W, b = r() * H, s = 2 + r() * 6; x.fillStyle = `rgba(58,48,36,${0.25 + r() * 0.35})`; x.beginPath(); x.ellipse(a, b, s * 1.6, s * 0.7, 0, 0, 7); x.fill(); }
      for (let i = 0; i < 120; i++) { x.strokeStyle = `rgba(${r() < 0.5 ? '48,40,30' : '140,126,104'},${0.25 + r() * 0.3})`; x.lineWidth = 0.6 + r() * 0.8; const a = r() * W, b = r() * H; x.beginPath(); x.moveTo(a, b); x.lineTo(a + (r() - 0.5) * 3, b + (b < H / 2 ? -1 : 1) * (4 + r() * 12)); x.stroke(); }
    });
    const foam = mk(x => { x.fillStyle = '#eef2f6'; x.fillRect(0, 0, W, H); for (let i = 0; i < 900; i++) { const a = r() * W, b = r() * H, s = 1 + r() * 3.2; const gr = x.createRadialGradient(a - s * 0.3, b - s * 0.3, 0, a, b, s); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.7, 'rgba(236,241,247,.9)'); gr.addColorStop(1, 'rgba(196,206,218,.9)'); x.fillStyle = gr; x.beginPath(); x.arc(a, b, s, 0, 7); x.fill(); } });
    const drops = mk(x => { x.clearRect(0, 0, W, H); for (let i = 0; i < 700; i++) { const a = r() * W, b = r() * H, s = 0.5 + r() * 1.5; x.fillStyle = `rgba(235,245,255,${0.35 + r() * 0.45})`; x.beginPath(); x.ellipse(a, b, s * 0.7, s, 0, 0, 7); x.fill(); } });
    return (pats = { grime, foam, drops, mask: M.canvas(D.NU, D.NV), mid: M.canvas(D.NU * 2, D.NV * 2), tmp: M.canvas(W, H) });
  }
  /* Üst qatın şəkli şəbəkədən: palçıq + köpük + damcılar */
  M.drawLayer = (car) => {
    const P = patterns(), g = car.grid, x = car.lay.getContext('2d'), mx = P.mask.getContext('2d'), tx = P.tmp.getContext('2d'), NC = D.NU * D.NV;
    const img = car.img || (car.img = mx.createImageData(D.NU, D.NV)), a = img.data;
    const layer = (fn, pat, op) => {
      for (let n = 0; n < NC; n++) { const q = n * 4; a[q] = a[q + 1] = a[q + 2] = 255; a[q + 3] = fn(n); }
      mx.putImageData(img, 0, 0); const mid = P.mid.getContext('2d'); mid.globalCompositeOperation = 'copy'; mid.imageSmoothingEnabled = true; mid.drawImage(P.mask, 0, 0, P.mid.width, P.mid.height); tx.globalCompositeOperation = 'copy'; tx.imageSmoothingEnabled = true; tx.drawImage(P.mid, 0, 0, TW, TH); tx.globalCompositeOperation = 'source-in'; tx.drawImage(pat, 0, 0); x.globalCompositeOperation = op || 'source-over'; x.drawImage(P.tmp, 0, 0);
    };
    x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, TW, TH);
    layer(n => { const d = g.d[n]; return d < 0.03 ? 0 : Math.min(255, (d < 0.4 ? d * 1.7 : 0.68 + (d - 0.4) * 0.55) * 255); }, P.grime);
    layer(n => g.w[n] * 150, P.drops);
    layer(n => Math.min(255, g.f[n] * 420), P.foam);
    car.layTex.needsUpdate = true;
    // işarə qatı: hələ kirli qalan yerlər (narıncı), kir yoxdursa yaş yerlər (mavi)
    if (car.hint) {
      const rm = MY.Sim.reach(g.ty); let dirty = 0, wet = 0; for (let n = D.NU; n < NC - D.NU; n++) { if (rm && !rm[n]) continue; if (g.d[n] >= 0.18) dirty++; if (g.w[n] >= 0.3 && g.f[n] < 0.12) wet++; }
      const mode = dirty > 0 ? 1 : wet > NC * 0.02 ? 2 : 0; car.hintMode = mode;
      for (let n = 0; n < NC; n++) { const q = n * 4; a[q] = a[q + 1] = a[q + 2] = 255; a[q + 3] = n < D.NU || n >= NC - D.NU || (rm && !rm[n]) ? 0 : mode === 1 ? (g.d[n] >= 0.18 ? 255 : Math.min(140, g.d[n] / 0.18 * 140)) : mode === 2 ? (g.w[n] >= 0.3 && g.f[n] < 0.12 ? 220 : 0) : 0; }
      mx.putImageData(img, 0, 0); const hc = car.hintC.getContext('2d'); hc.globalCompositeOperation = 'copy'; hc.imageSmoothingEnabled = true; hc.drawImage(P.mask, 0, 0, car.hintC.width, car.hintC.height);
      hc.globalCompositeOperation = 'source-in'; hc.fillStyle = mode === 2 ? '#5fd0ff' : '#ff9a1f'; hc.fillRect(0, 0, car.hintC.width, car.hintC.height);
      car.hint.material.map.needsUpdate = true;
    }
    let wx = 0, wt = 0; for (let n = 0; n < NC; n += 3) { wx += g.x[n]; wt += g.w[n]; } wx /= NC / 3; wt /= NC / 3;
    car.body.material.clearcoatRoughness = lerp(0.16, 0.02, wx); car.body.material.roughness = lerp(0.45, 0.28, Math.max(wx, wt * 0.6));
    g.tires.forEach((t, i) => { const w = car.wheels[i]; if (w) { w.userData.tire.material.roughness = lerp(0.92, 0.35, t); w.userData.tire.material.color.setScalar(lerp(0.065, 0.025, t)); } });
  };

  const tireGeo = () => geos.tire || (geos.tire = (() => { const g = new T.CylinderGeometry(WR, WR, 0.22, 28, 1); g.rotateZ(PI / 2); return g; })());
  let rimTex = null;
  function rimMat() {
    if (rimTex) return rimTex; const c = M.canvas(128, 128), x = c.getContext('2d');
    x.fillStyle = '#16171a'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#b9bec5'; x.beginPath(); x.arc(64, 64, 46, 0, 7); x.fill(); x.fillStyle = '#2a2c30';
    for (let i = 0; i < 5; i++) { x.save(); x.translate(64, 64); x.rotate(i * PI * 2 / 5); x.beginPath(); x.moveTo(-10, -14); x.lineTo(10, -14); x.lineTo(16, -42); x.lineTo(-16, -42); x.fill(); x.restore(); }
    x.fillStyle = '#8d939a'; x.beginPath(); x.arc(64, 64, 12, 0, 7); x.fill();
    const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return (rimTex = new T.MeshStandardMaterial({ map: t, metalness: 0.75, roughness: 0.35 }));
  }
  /* Maşın: {group, body, lay (canvas), wheels, grid} */
  M.car = (ty, color, grid) => {
    const def = D.CARS[ty], S = M.shapeOf(ty), g = new T.Group(), [map, rm] = paintTex(ty, D.COLORS[color] || 0x888888);
    const bm = new T.MeshPhysicalMaterial({ map, roughnessMap: rm, metalnessMap: rm, roughness: 1, metalness: 1, clearcoat: 0.9, clearcoatRoughness: 0.12, envMapIntensity: 1.25 });
    const body = mesh(bodyGeo(ty, 0), bm); g.add(body);
    const lay = M.canvas(TW, TH), layTex = new T.CanvasTexture(lay); layTex.flipY = false; layTex.encoding = T.sRGBEncoding;
    const ov = new T.Mesh(bodyGeo(ty, 0.006), new T.MeshStandardMaterial({ map: layTex, transparent: true, roughness: 0.85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); ov.renderOrder = 2; g.add(ov);
    // altlıq (alt hissənin kölgəsi) və içərinin qaranlığı
    const under = box(def.W * 0.86, 0.06, def.L * 0.94, M.mat('#111214', { r: 1 }), 0, SILL - 0.02, 0); g.add(under);
    const wheels = [];
    [[AX[0], -1], [AX[0], 1], [AX[1], -1], [AX[1], 1]].forEach(([a, s], i) => {
      const w = new T.Group(), tm = new T.MeshStandardMaterial({ color: col(0x111111), roughness: 0.92 }), tire = mesh(tireGeo(), tm); w.add(tire);
      const rim = new T.Mesh(new T.CircleGeometry(WR * 0.68, 28), rimMat()); rim.rotation.y = s * PI / 2; rim.position.x = s * 0.112; w.add(rim);
      w.position.set(s * (S.hw(a) - 0.09), WR, (a - 0.5) * def.L); w.userData = { tire, i, kind: 'wheel' }; tire.userData = { kind: 'wheel', i }; g.add(w); wheels.push(w);
    });
    // güzgülər
    [-1, 1].forEach(s => { const mr = box(0.16, 0.1, 0.08, M.mat('#1a1b1e', { r: 0.4 }), s * (S.hw(0.66) + 0.06), S.belt(0.66) + 0.06, (0.66 - 0.5) * def.L); g.add(mr); });
    body.userData = { kind: 'body' };
    const hintC = M.canvas(D.NU * 4, D.NV * 4), hintT = new T.CanvasTexture(hintC); hintT.flipY = false;
    const hint = new T.Mesh(bodyGeo(ty, 0.014), new T.MeshBasicMaterial({ map: hintT, transparent: true, opacity: 0.4, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4 })); hint.renderOrder = 3; hint.raycast = () => { }; g.add(hint);
    const car = { group: g, body, ov, lay, layTex, wheels, grid, def, ty, L: def.L, P: MY.Sim.perim(def), hint, hintC, hintMode: 0 };
    if (grid) M.drawLayer(car);
    return car;
  };
  M.disposeCar = car => { car.body.material.map.dispose(); car.body.material.roughnessMap.dispose(); car.body.material.dispose(); car.layTex.dispose(); car.ov.material.dispose(); if (car.hint) { car.hint.material.map.dispose(); car.hint.material.dispose(); } car.wheels.forEach(w => w.userData.tire.material.dispose()); };

  /* ================= ADAM ================= */
  const SKIN = ['#f1c7a5', '#e0ac87', '#c68b62', '#a26a45', '#7d4e32', '#f5d2b8'], HAIR = ['#1d1714', '#3b2a1e', '#6b4a2e', '#8f6a45', '#b9b4ad', '#2a2a2a'], SHIRT = ['#2d4f7a', '#8a2f3a', '#e6e2d8', '#3b6b4c', '#5b5f66', '#c9a243', '#1f2228', '#7a4b8c', '#4a7fb0', '#d66a3b'], PANTS = ['#2c3340', '#1f2226', '#4b5568', '#5a4a3a', '#2f3a2c', '#7a7366'];
  M.look = n => { const r = MY.Sim.rng(n | 0); const p = a => a[Math.floor(r() * a.length)]; return { s: p(SKIN), h: p(HAIR), c: p(SHIRT), l: p(PANTS), bald: r() < 0.12, long: r() < 0.3, h2: 0.94 + r() * 0.12, big: 0.92 + r() * 0.2 }; };
  M.human = (look, shirt) => {
    const o = look, g = new T.Group(), sk = M.mat(o.s, { r: 0.6 }), sh = M.mat(shirt || o.c, { r: 0.85 }), pa = M.mat(o.l, { r: 0.9 }), hr = M.mat(o.h, { r: 0.8 }), shoe = M.mat('#1b1b1d', { r: 0.6 });
    const body = new T.Group(); g.add(body);
    const torso = mesh(new T.CylinderGeometry(0.19 * o.big, 0.16 * o.big, 0.58, 14), sh, 0, 1.2, 0); torso.scale.z = 0.62; body.add(torso);
    const hips = mesh(new T.CylinderGeometry(0.165 * o.big, 0.17 * o.big, 0.16, 14), pa, 0, 0.88, 0); hips.scale.z = 0.65; body.add(hips);
    const sho = sph(0.075, sh, 0, 0, 0); [-1, 1].forEach(s => { const q = sho.clone(); q.position.set(s * 0.2 * o.big, 1.44, 0); body.add(q); });
    body.add(cyl(0.05, 0.055, 0.1, sk, 0, 1.53, 0));
    const head = new T.Group(); head.position.set(0, 1.66, 0); body.add(head);
    const hd = sph(0.105, sk, 0, 0, 0, 20); hd.scale.set(0.92, 1.12, 1); head.add(hd);
    if (!o.bald) { const hc = mesh(new T.SphereGeometry(0.112, 18, 10, 0, PI * 2, 0, o.long ? PI * 0.62 : PI * 0.45), hr, 0, 0.012, -0.008); hc.scale.set(0.95, 1.1, 1.05); head.add(hc); if (o.long) { const b = box(0.2, 0.22, 0.06, hr, 0, -0.07, -0.08); head.add(b); } }
    [-1, 1].forEach(s => { const e = sph(0.012, M.mat('#16120f', { r: 0.3 }), s * 0.035, 0.015, 0.097, 8); head.add(e); });
    head.add(sph(0.018, sk, 0, -0.015, 0.103, 8));
    const P = { head };
    [-1, 1].forEach(s => {
      const a = new T.Group(); a.position.set(s * 0.22 * o.big, 1.44, 0); const up = cyl(0.052, 0.045, 0.3, sh, 0, -0.15, 0, 10); a.add(up);
      const fo = new T.Group(); fo.position.y = -0.3; fo.add(cyl(0.042, 0.036, 0.27, sk, 0, -0.135, 0, 10)); fo.add(sph(0.045, sk, 0, -0.3, 0.01, 10)); a.add(fo); a.userData.fo = fo; body.add(a);
      const l = new T.Group(); l.position.set(s * 0.09, 0.86, 0); l.add(cyl(0.075, 0.06, 0.44, pa, 0, -0.22, 0, 12));
      const kn = new T.Group(); kn.position.y = -0.44; kn.add(cyl(0.058, 0.045, 0.4, pa, 0, -0.2, 0, 12)); const f = box(0.1, 0.07, 0.25, shoe, 0, -0.42, 0.05); kn.add(f); l.add(kn); l.userData.kn = kn; body.add(l);
      P[s < 0 ? 'la' : 'ra'] = a; P[s < 0 ? 'll' : 'rl'] = l;
    });
    g.scale.setScalar(o.h2); g.userData.p = P; g.userData.body = body;
    return g;
  };
  /* duruş: walk, idle, sit, work (əlində alət), carry */
  M.pose = (g, t, k) => {
    const P = g.userData.p, b = g.userData.body, w = k === 'walk' || k === 'carry', s = Math.sin(t * 7.2) * (w ? 0.5 : 0);
    P.ll.rotation.x = k === 'sit' ? -1.45 : s; P.rl.rotation.x = k === 'sit' ? -1.45 : -s; P.ll.userData.kn.rotation.x = k === 'sit' ? 1.45 : w ? Math.max(0, -s) * 0.9 : 0; P.rl.userData.kn.rotation.x = k === 'sit' ? 1.45 : w ? Math.max(0, s) * 0.9 : 0;
    P.la.rotation.x = k === 'carry' ? -1.1 : -s * 0.8; P.ra.rotation.x = k === 'carry' ? -1.1 : k === 'work' ? -1.25 + Math.sin(t * 9) * 0.06 : s * 0.8;
    P.la.rotation.z = k === 'carry' ? -0.25 : -0.08; P.ra.rotation.z = k === 'carry' ? 0.25 : 0.08; P.la.userData.fo.rotation.x = k === 'carry' ? -0.5 : -0.15; P.ra.userData.fo.rotation.x = k === 'work' ? -0.3 : k === 'carry' ? -0.5 : -0.15;
    b.position.y = k === 'sit' ? -0.42 : w ? Math.abs(Math.cos(t * 7.2)) * 0.03 : Math.sin(t * 1.6) * 0.004; P.head.rotation.y = k === 'idle' ? Math.sin(t * 0.4) * 0.35 : 0;
  };

  /* ================= ƏL ALƏTLƏRİ =================
     Kamera önündə (birinci şəxs) və rəfdə eyni model. Ucun yeri userData.tip (yerli) */
  M.tool = (k, lv) => {
    const g = new T.Group(), dark = M.mat('#1d1f24', { r: 0.5 }), steel = M.mat('#c5c9ce', { r: 0.3, m: 0.85 }), yel = M.mat('#f2b51d', { r: 0.5 }), red = M.mat('#c8332b', { r: 0.45 }), blue = M.mat('#2c6fc9', { r: 0.6 });
    let tip = [0, 0, -0.5];
    if (k === 'water') {
      g.add(box(0.05, 0.13, 0.05, dark, 0, -0.06, 0.03)); g.add(box(0.06, 0.06, 0.2, lv >= 1 ? (lv >= 2 ? yel : red) : M.mat('#2f8f4a', { r: 0.5 }), 0, 0.02, -0.04));
      const len = [0.18, 0.55, 0.7, 0.85][lv] || 0.5, lance = cyl(0.011, 0.011, len, steel, 0, 0.03, -0.14 - len / 2, 8); lance.rotation.x = PI / 2; g.add(lance);
      const nz = cyl(0.018, 0.022, 0.05, lv >= 1 ? dark : M.mat('#d9c34a', { r: 0.5, m: 0.6 }), 0, 0.03, -0.16 - len, 10); nz.rotation.x = PI / 2; g.add(nz); tip = [0, 0.03, -0.19 - len];
      const hose = cyl(0.016, 0.016, 0.5, lv >= 1 ? dark : M.mat('#2f8f4a', { r: 0.6 }), 0, -0.3, 0.05, 8); hose.rotation.x = 0.25; g.add(hose);
    } else if (k === 'foam') {
      if (lv === 0) { g.add(cyl(0.06, 0.065, 0.22, M.mat('#e9eef2', { r: 0.4 }), 0, -0.05, 0)); g.add(cyl(0.025, 0.03, 0.06, blue, 0, 0.09, 0)); const n = box(0.02, 0.02, 0.12, blue, 0, 0.12, -0.06); g.add(n); tip = [0, 0.12, -0.13]; }
      else { g.add(box(0.05, 0.13, 0.05, dark, 0, -0.06, 0.03)); g.add(box(0.06, 0.06, 0.16, dark, 0, 0.02, -0.04)); const bt = cyl(0.055, 0.055, 0.2, M.mat('#dfe8ee', { r: 0.25, t: 0.85 }), 0, 0.12, -0.22); g.add(bt); const lq = cyl(0.05, 0.05, 0.12, M.mat('#c94fa6', { r: 0.3 }), 0, 0.08, -0.22); g.add(lq);
        const len = lv >= 2 ? 0.55 : 0.3, l = cyl(0.014, 0.014, len, steel, 0, 0.03, -0.14 - len / 2, 8); l.rotation.x = PI / 2; g.add(l); const nz = cyl(0.03, 0.05, 0.08, dark, 0, 0.03, -0.18 - len, 12); nz.rotation.x = PI / 2; g.add(nz); tip = [0, 0.03, -0.22 - len]; }
    } else if (k === 'sponge') {
      if (lv === 0) { const s = box(0.15, 0.07, 0.1, yel, 0, 0, -0.08); g.add(s); g.add(box(0.15, 0.02, 0.1, M.mat('#2f7d3e', { r: 0.9 }), 0, -0.045, -0.08)); }
      else if (lv === 1) { const m = sph(0.085, M.mat('#3b86d9', { r: 1 }), 0, 0, -0.08, 14); m.scale.set(1.15, 0.7, 1.4); g.add(m); }
      else { g.add(cyl(0.02, 0.02, 0.4, dark, 0, 0, 0.05)); const br = cyl(0.09, 0.09, 0.22, M.mat('#2e6fd0', { r: 1 }), 0, 0.02, -0.18, 16); br.rotation.z = PI / 2; g.add(br); g.userData.spin = br; }
      tip = [0, 0, -0.16];
    } else if (k === 'dry') {
      if (lv <= 1) { const t = box(0.2, 0.04, 0.16, M.mat(lv ? '#6a4fc9' : '#c9c0a8', { r: 1 }), 0, 0, -0.06); g.add(t); const f = box(0.2, 0.15, 0.03, M.mat(lv ? '#6a4fc9' : '#c9c0a8', { r: 1 }), 0, -0.08, 0.02); g.add(f); tip = [0, 0, -0.14]; }
      else { g.add(box(0.05, 0.13, 0.05, dark, 0, -0.06, 0.03)); g.add(cyl(0.06, 0.06, 0.22, M.mat('#e2e5ea', { r: 0.4 }), 0, 0.03, -0.06)).rotation.x = PI / 2; const n = cyl(0.03, 0.045, 0.18, dark, 0, 0.03, -0.26, 12); n.rotation.x = PI / 2; g.add(n); tip = [0, 0.03, -0.36]; }
    } else if (k === 'wax') {
      if (lv === 0) { const p = cyl(0.07, 0.07, 0.04, M.mat('#f0e6c8', { r: 1 }), 0, 0, -0.08, 18); p.rotation.x = PI / 2; g.add(p); g.add(cyl(0.05, 0.05, 0.03, M.mat('#e0a82a', { r: 0.6 }), 0, 0, -0.04, 14)).rotation.x = PI / 2; }
      else { g.add(box(0.08, 0.08, 0.22, M.mat('#d8dde2', { r: 0.4 }), 0, 0.02, 0)); const p = cyl(0.1, 0.1, 0.05, M.mat('#e8e0c2', { r: 1 }), 0, 0, -0.14, 20); p.rotation.x = PI / 2; g.add(p); g.userData.spin = p; }
      tip = [0, 0, -0.16];
    } else if (k === 'tire') {
      g.add(cyl(0.045, 0.05, 0.2, M.mat('#20242c', { r: 0.4 }), 0, -0.04, 0)); g.add(box(0.03, 0.05, 0.05, yel, 0, 0.09, -0.02)); g.add(box(0.016, 0.016, 0.07, yel, 0, 0.1, -0.07)); tip = [0, 0.1, -0.11];
    }
    g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = false; } });
    g.userData.tip = new T.Vector3(tip[0], tip[1], tip[2]); g.userData.k = k; g.userData.lv = lv;
    return g;
  };
  /* birinci şəxsdə qol */
  M.arm = (skin, sleeve) => { const g = new T.Group(); const fa = cyl(0.038, 0.045, 0.34, M.mat(sleeve, { r: 0.9 }), 0, 0, 0.17, 12); fa.rotation.x = PI / 2; g.add(fa); const h = box(0.08, 0.05, 0.1, M.mat(skin, { r: 0.6 }), 0, -0.01, -0.03); g.add(h); g.traverse(o => { o.castShadow = false; }); return g; };

  /* ================= ZİBİL ================= */
  M.trash = i => {
    const g = new T.Group(), k = i % 4;
    if (k === 0) { const t = new T.TorusGeometry(0.28, 0.12, 10, 22); for (let j = 0; j < 2; j++) { const m = mesh(t, M.mat('#161616', { r: 0.95 }), 0, 0.12 + j * 0.24, 0); m.rotation.x = PI / 2; g.add(m); } }
    else if (k === 1) { const m = sph(0.34, M.mat('#1c1f22', { r: 0.35 }), 0, 0.3, 0, 14); m.scale.set(1, 0.85, 0.9); g.add(m); g.add(cyl(0.05, 0.08, 0.14, M.mat('#1c1f22', { r: 0.35 }), 0, 0.62, 0, 8)); }
    else if (k === 2) { g.add(box(0.55, 0.42, 0.45, M.mat('#a8814f', { r: 0.95 }), 0, 0.21, 0)); g.add(box(0.5, 0.3, 0.42, M.mat('#9a7547', { r: 0.95 }), 0.05, 0.57, 0.02)).rotation.y = 0.3; }
    else { for (let j = 0; j < 3; j++) g.add(box(1.0, 0.06, 0.12, M.mat('#8a6a45', { r: 0.95 }), 0, 0.1, -0.35 + j * 0.35)); for (let j = 0; j < 3; j++) g.add(box(0.12, 0.08, 0.95, M.mat('#7a5c3a', { r: 0.95 }), -0.4 + j * 0.4, 0.03, 0)); g.rotation.z = 0.08; }
    return g;
  };
})();
