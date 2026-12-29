/* MOYKA 2 — qrafika: render, işıq, mühit, həyət və zal, damcılar, ekrana proyeksiya. */
(function () {
  'use strict';
  const T = window.THREE, MY = window.MY, D = MY.D, M = MY.M;
  const PI = Math.PI;
  const G = MY.G = { q: 1 };
  let R = null, scene = null, cam = null, vScene = null, sun = null, hemi = null, hallL = [], world = null, worldKey = '', pmrem = null, envRT = null, sky = null;
  const tex = {};

  /* ---------- teksturalar (kodla çəkilir) ---------- */
  const rnd = MY.Sim.rng(4242);
  function ctex(k, w, h, fn, rep) {
    if (tex[k]) return tex[k]; const c = M.canvas(w, h), x = c.getContext('2d'); fn(x, w, h); const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = R ? Math.min(8, R.capabilities.getMaxAnisotropy()) : 4;
    if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return (tex[k] = t);
  }
  const noise = (x, w, h, n, c, a0, a1, s0, s1) => { for (let i = 0; i < n; i++) { x.fillStyle = `rgba(${c},${a0 + rnd() * (a1 - a0)})`; const s = s0 + rnd() * (s1 - s0); x.fillRect(rnd() * w, rnd() * h, s, s); } };
  const concrete = cracked => ctex('conc' + cracked, 512, 512, (x, w, h) => {
    x.fillStyle = '#7a766f'; x.fillRect(0, 0, w, h); noise(x, w, h, 9000, '60,58,54', 0.05, 0.25, 1, 3); noise(x, w, h, 5000, '190,186,178', 0.05, 0.2, 1, 2);
    for (let i = 0; i < 14; i++) { const g = x.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, 'rgba(40,36,30,.35)'); g.addColorStop(1, 'rgba(40,36,30,0)'); x.save(); x.translate(rnd() * w, rnd() * h); x.scale(30 + rnd() * 90, 20 + rnd() * 70); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 1, 0, 7); x.fill(); x.restore(); }
    x.strokeStyle = 'rgba(60,58,55,.55)'; x.lineWidth = 2; x.beginPath(); x.moveTo(0, 256); x.lineTo(512, 256); x.moveTo(256, 0); x.lineTo(256, 512); x.stroke();
    if (cracked) { x.strokeStyle = 'rgba(30,28,25,.75)'; for (let i = 0; i < 10; i++) { x.lineWidth = 1 + rnd() * 1.5; x.beginPath(); let a = rnd() * w, b = rnd() * h; x.moveTo(a, b); for (let j = 0; j < 9; j++) { a += (rnd() - 0.5) * 50; b += (rnd() - 0.5) * 50; x.lineTo(a, b); } x.stroke(); } }
  }, [6, 3]);
  const tiles = () => ctex('tiles', 512, 512, (x, w, h) => { x.fillStyle = '#5c5f63'; x.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const v = 150 + rnd() * 20 | 0; x.fillStyle = `rgb(${v},${v + 2},${v + 5})`; x.fillRect(i * 64 + 2, j * 64 + 2, 60, 60); } noise(x, w, h, 3000, '90,90,95', 0.05, 0.2, 1, 2); }, [9, 5]);
  const asphalt = () => ctex('asph', 512, 512, (x, w, h) => { x.fillStyle = '#4a4b4d'; x.fillRect(0, 0, w, h); noise(x, w, h, 16000, '25,25,27', 0.1, 0.4, 1, 2.5); noise(x, w, h, 8000, '120,120,118', 0.08, 0.3, 1, 2); for (let i = 0; i < 6; i++) { x.strokeStyle = 'rgba(25,25,25,.4)'; x.lineWidth = 1 + rnd() * 2; x.beginPath(); x.moveTo(rnd() * w, rnd() * h); x.lineTo(rnd() * w, rnd() * h); x.stroke(); } }, [10, 10]);
  const grass = () => ctex('grass', 256, 256, (x, w, h) => { x.fillStyle = '#5b7a3c'; x.fillRect(0, 0, w, h); noise(x, w, h, 8000, '40,70,25', 0.2, 0.6, 1, 3); noise(x, w, h, 4000, '130,160,80', 0.15, 0.4, 1, 2); }, [16, 16]);
  function wallTex(color, graffiti) {
    return ctex('wall' + color + graffiti, 512, 256, (x, w, h) => {
      const c = new T.Color(color); x.fillStyle = '#' + c.getHexString(); x.fillRect(0, 0, w, h); noise(x, w, h, 6000, '0,0,0', 0.03, 0.12, 1, 3); noise(x, w, h, 3000, '255,255,255', 0.03, 0.1, 1, 2);
      const g = x.createLinearGradient(0, h * 0.7, 0, h); g.addColorStop(0, 'rgba(40,32,25,0)'); g.addColorStop(1, `rgba(40,32,25,${graffiti ? 0.6 : 0.25})`); x.fillStyle = g; x.fillRect(0, 0, w, h);
      if (graffiti) {
        for (let i = 0; i < 9; i++) { x.fillStyle = `rgba(${150 + rnd() * 50 | 0},${140 + rnd() * 40 | 0},${120 + rnd() * 30 | 0},.9)`; x.beginPath(); x.ellipse(rnd() * w, rnd() * h, 10 + rnd() * 40, 8 + rnd() * 25, rnd() * 3, 0, 7); x.fill(); }
        const words = ['TNT', 'BAKU', 'XYZ', '777', 'KRAL']; x.font = '900 46px Impact,Arial Black,sans-serif'; x.lineWidth = 4;
        for (let i = 0; i < 4; i++) { x.save(); x.translate(40 + rnd() * (w - 140), 70 + rnd() * (h - 100)); x.rotate((rnd() - 0.5) * 0.4); x.fillStyle = ['#d23b6a', '#2fa3d6', '#e5c22b', '#5cc46a'][i]; x.strokeStyle = '#111'; x.strokeText(words[i], 0, 0); x.fillText(words[i], 0, 0); x.restore(); }
      }
    }, [2, 1]);
  }
  const facade = k => ctex('fac' + k, 256, 512, (x, w, h) => { const base = ['#b9a892', '#9aa3ad', '#c8b8a0', '#8d8174'][k % 4]; x.fillStyle = base; x.fillRect(0, 0, w, h); noise(x, w, h, 3000, '0,0,0', 0.03, 0.1, 1, 3); for (let i = 0; i < 4; i++) for (let j = 0; j < 9; j++) { const lit = rnd() < 0.2; x.fillStyle = lit ? '#e8d9a8' : `rgb(${40 + rnd() * 30 | 0},${55 + rnd() * 30 | 0},${70 + rnd() * 30 | 0})`; x.fillRect(18 + i * 60, 20 + j * 55, 36, 34); x.fillStyle = 'rgba(255,255,255,.25)'; x.fillRect(18 + i * 60, 52 + j * 55, 36, 3); } }, [1, 1]);
  const sprite = () => ctex('spr', 64, 64, (x, w, h) => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.45, 'rgba(255,255,255,.65)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); });
  function signTex(text, neon, sub) {
    return ctex('sign' + text + neon, 512, 128, (x, w, h) => {
      x.fillStyle = neon ? '#10131a' : '#d8d2c2'; x.fillRect(0, 0, w, h); if (!neon) noise(x, w, h, 4000, '90,80,60', 0.05, 0.25, 1, 3);
      x.font = '900 84px Rubik,Arial Black,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
      if (neon) { x.shadowColor = '#38e1ff'; x.shadowBlur = 24; x.fillStyle = '#9af1ff'; x.fillText(text, w / 2, h / 2 - (sub ? 8 : 0)); x.shadowBlur = 0; }
      else { x.fillStyle = 'rgba(160,40,30,.55)'; x.fillText(text, w / 2, h / 2 - (sub ? 8 : 0)); }
      if (sub) { x.font = '700 24px Rubik,Arial,sans-serif'; x.fillStyle = neon ? '#ffd34d' : 'rgba(60,60,60,.6)'; x.shadowBlur = 0; x.fillText(sub, w / 2, h - 18); }
    });
  }

  /* ---------- açılış ---------- */
  G.init = cv => {
    R = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
    R.outputEncoding = T.sRGBEncoding; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 0.78; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.autoClear = false;
    scene = new T.Scene(); cam = new T.PerspectiveCamera(72, 1, 0.05, 260); cam.rotation.order = 'YXZ'; scene.add(cam);
    vScene = new T.Scene(); vScene.add(new T.HemisphereLight(0xdfeeff, 0x50463c, 0.9)); const vl = new T.DirectionalLight(0xffffff, 0.9); vl.position.set(1, 2, 1.5); vScene.add(vl);
    hemi = new T.HemisphereLight(0xcfe4ff, 0x6a5f50, 0.4); scene.add(hemi);
    sun = new T.DirectionalLight(0xfff1dc, 1.5); sun.position.set(-18, 30, 14); sun.castShadow = true; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
    const sc = sun.shadow.camera; sc.left = -26; sc.right = 26; sc.top = 22; sc.bottom = -22; sc.near = 1; sc.far = 90; scene.add(sun); scene.add(sun.target);
    for (let i = 0; i < 2; i++) { const l = new T.PointLight(0xf4f7ff, 0, 16, 1.6); l.position.set(i ? 4.5 : -4.5, 3.8, 0); scene.add(l); hallL.push(l); }
    pmrem = new T.PMREMGenerator(R);
    G.R = R; G.scene = scene; G.cam = cam; G.vScene = vScene;
    G.fx = fx(); scene.add(G.fx.obj);
    addEventListener('resize', size); size();
    R.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); }, false);
  };
  function size() { const w = innerWidth, h = innerHeight; R.setPixelRatio(Math.min(devicePixelRatio || 1, [1, 1.25, 1.5][G.q])); R.setSize(w, h, false); cam.aspect = w / h; cam.fov = w / h < 0.8 ? 80 : 72; cam.updateProjectionMatrix(); }
  G.size = size;
  G.setQ = q => { G.q = q; if (!R) return; R.shadowMap.enabled = q > 0; sun.shadow.mapSize.set(q >= 2 ? 2048 : 1024, q >= 2 ? 2048 : 1024); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } scene.traverse(o => { if (o.material) o.material.needsUpdate = true; }); size(); };

  /* göy və əks olunma xəritəsi */
  function setSky(site) {
    const S = D.SITES[site], c = new T.Color(S.sky);
    const t = ctex('sky' + site, 32, 256, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); const top = c.clone().lerp(new T.Color(0x4f87c8), 0.55), hz = c.clone().lerp(new T.Color(0xffffff), 0.35); g.addColorStop(0, '#' + top.getHexString()); g.addColorStop(0.48, '#' + hz.getHexString()); g.addColorStop(0.52, '#8f8f88'); g.addColorStop(1, '#55534f'); x.fillStyle = g; x.fillRect(0, 0, w, h); });
    if (!sky) { sky = new T.Mesh(new T.SphereGeometry(200, 24, 16), new T.MeshBasicMaterial({ map: t, side: T.BackSide, fog: false, depthWrite: false })); scene.add(sky); } else sky.material.map = t;
    scene.fog = new T.Fog(c.clone().lerp(new T.Color(0xffffff), 0.2), 60, 190);
    // əks olunma: göy + parlaq panellər
    const es = new T.Scene(); es.add(new T.Mesh(new T.SphereGeometry(50, 24, 16), new T.MeshBasicMaterial({ map: t, side: T.BackSide })));
    const pm = new T.MeshBasicMaterial({ color: 0xffffff }); [[-8, 9, 0], [8, 9, 3], [0, 10, -8]].forEach(p => { const m = new T.Mesh(new T.PlaneGeometry(10, 1.2), pm); m.position.set(p[0], p[1], p[2]); m.lookAt(0, 0, 0); es.add(m); });
    const gnd = new T.Mesh(new T.PlaneGeometry(100, 100), new T.MeshBasicMaterial({ color: 0x55524c })); gnd.rotation.x = -PI / 2; gnd.position.y = -1; es.add(gnd);
    if (envRT) envRT.dispose(); envRT = pmrem.fromScene(es, 0.02); scene.environment = envRT.texture;
  }

  /* ---------- həyət və zal ---------- */
  G.cols = []; G.picks = []; G.flick = [];
  const add = (o, p) => { (p || world).add(o); return o; };
  const col = (x0, z0, x1, z1) => G.cols.push([Math.min(x0, x1), Math.min(z0, z1), Math.max(x0, x1), Math.max(z0, z1)]);
  const plane = (w, h, m, x, y, z, rx) => { const o = new T.Mesh(new T.PlaneGeometry(w, h), m); o.position.set(x, y, z); o.rotation.x = rx == null ? -PI / 2 : rx; o.receiveShadow = true; return o; };
  G.worldKey = b => JSON.stringify([b.site, b.fix, b.exp, b.deco, b.paint]);
  G.build = (b) => {
    const key = G.worldKey(b); if (key === worldKey) return false; const siteChanged = !world || world.userData.site !== b.site; worldKey = key;
    if (world) { scene.remove(world); world.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
    world = new T.Group(); world.userData.site = b.site; scene.add(world); G.cols = []; G.picks = []; G.flick = [];
    if (siteChanged) setSky(b.site);
    const S = D.SITES[b.site], F = b.fix, E = b.exp, nb = MY.Sim.baysOf(b), mm = M.mat, HX = D.HALL.x, HZ = D.HALL.z, HH = D.HALL.h;
    // yer
    const ag = new T.MeshStandardMaterial({ map: asphalt(), color: new T.Color(S.ground).lerp(new T.Color(0xffffff), 0.35), roughness: 0.92 });
    add(plane(70, 40, ag, 0, 0, 0.5));
    const gr = new T.MeshStandardMaterial({ map: grass(), color: new T.Color(S.grass).lerp(new T.Color(0xffffff), 0.3), roughness: 1 });
    add(plane(240, 240, gr, 0, -0.02, 0));
    // küçə
    const road = new T.MeshStandardMaterial({ map: asphalt(), color: 0x7a7b7e, roughness: 0.85 }); add(plane(240, 5.2, road, 0, 0.012, D.ROAD_Z));
    const lm = mm('#e9e6da', { r: 0.6 }); for (let x = -60; x < 60; x += 4) add(plane(2, 0.14, lm, x, 0.02, D.ROAD_Z));
    const sw = mm('#9d9a93', { r: 0.9 }); add(M.box(240, 0.16, 1.6, sw, 0, 0.08, D.ROAD_Z + 3.4)); [[-60, -23.2], [-18.5, 16.2], [19.8, 60]].forEach(([a, c]) => add(M.box(c - a, 0.16, 1.2, sw, (a + c) / 2, 0.08, D.ROAD_Z - 3.2)));
    // küçənin o tayı: binalar
    for (let i = 0; i < 9; i++) { const w = 9 + (i % 3) * 3, h = 9 + ((i * 7) % 5) * 3.5, x = -52 + i * 13; const fm = new T.MeshStandardMaterial({ map: facade(i), roughness: 0.85 }); fm.map.repeat.set(w / 12, h / 22); const o = M.box(w, h, 8, fm, x, h / 2, D.ROAD_Z + 10 + (i % 2) * 2); o.castShadow = false; add(o); }
    for (let i = 0; i < 5; i++) { const o = M.box(14, 7 + i * 2, 8, new T.MeshStandardMaterial({ map: facade(i + 2), roughness: 0.9 }), -30 + i * 15, (7 + i * 2) / 2, -20); o.castShadow = false; add(o); }
    // hasar
    const fen = mm('#6d7073', { r: 0.5, m: 0.6 }); add(M.box(48, 2, 0.08, fen, 0, 1, -13.2)); add(M.box(0.08, 2, 27, fen, -23.5, 1, 0.3)); add(M.box(0.08, 2, 27, fen, 23.5, 1, 0.3)); col(-30, -14, 30, -13.1); col(-24, -14, -23.4, 14); col(23.4, -14, 24, 14);
    for (let x = -22; x < 23; x += 3) add(M.cyl(0.04, 0.04, 2.1, fen, x, 1.05, -13.2, 6));
    // küçə lampaları
    [-16, 0, 16].forEach(x => { add(M.cyl(0.07, 0.09, 6, mm('#3c3f44', { r: 0.4, m: 0.7 }), x, 3, D.ROAD_Z - 3.6, 8)); add(M.box(0.25, 0.12, 1.2, mm('#3c3f44', { r: 0.4, m: 0.7 }), x, 5.95, D.ROAD_Z - 3.1)); });
    // yol nişanları: arxa çıxış
    const yl = mm('#e2c13a', { r: 0.7 }); for (let x = -8; x < D.EXIT_X; x += 3) add(plane(1.6, 0.12, yl, x, 0.02, D.EXIT_Z));

    // ---- zal: döşəmə ----
    const fl = F.floor ? new T.MeshStandardMaterial({ map: tiles(), roughness: 0.35, envMapIntensity: 0.8 }) : new T.MeshStandardMaterial({ map: concrete(true), roughness: 0.75 });
    add(plane(HX * 2, HZ * 2, fl, 0, 0.015, 0));
    D.SLOTS.forEach((x, i) => {
      add(plane(0.3, HZ * 1.6, mm('#1a1b1d', { r: 0.6, m: 0.5 }), x, 0.022, 0));                       // drenaj
      [-1, 1].forEach(s => add(plane(0.1, HZ * 2 - 0.4, mm(i < nb ? '#e8c53a' : '#8a7a3a', { r: 0.7 }), x + s * 2.05, 0.022, 0)));
    });
    if (!F.drain) { const pm = new T.MeshStandardMaterial({ color: 0x1f1e1b, roughness: 0.1, metalness: 0, transparent: true, opacity: 0.45, envMapIntensity: 0.6 }); [[-5.2, 2.3, 1.1], [-7.6, -3, 0.8], [-3.1, -1.4, 0.7], [1.4, 3.2, 0.9], [5.5, -2.4, 1.2], [-6.2, 6.5, 1.5], [3, 8, 1.1]].forEach(([x, z, r]) => { const p = new T.Mesh(new T.CircleGeometry(r, 24), pm); p.rotation.x = -PI / 2; p.position.set(x, 0.026, z); p.scale.y = 0.65; p.receiveShadow = true; add(p); }); }
    // sütunlar
    const st = mm(F.walls ? '#d9dbde' : '#7d7f82', { r: 0.45, m: 0.6 });
    [-HX, -4.5, 0, 4.5, HX].forEach(x => [-HZ, HZ].forEach(z => { add(M.box(0.26, HH, 0.26, st, x, HH / 2, z)); col(x - 0.18, z - 0.18, x + 0.18, z + 0.18); }));
    // yan divarlar
    const wc = b.paint >= 0 ? D.PAINTS[b.paint][1] : S.wall, wm = new T.MeshStandardMaterial({ map: wallTex(F.walls ? wc : 0x8b857a, !F.walls), roughness: 0.92 });
    [-1, 1].forEach(s => { add(M.box(0.25, HH, HZ * 2, wm, s * (HX + 0.1), HH / 2, 0)); col(s * HX - 0.15, -HZ, s * (HX + 0.3), HZ); });
    // dam
    const rf = mm(F.roof ? '#c9ccd0' : '#7f7a72', { r: 0.6, m: F.roof ? 0.5 : 0.2 }), holes = F.roof ? [] : [[1, 2], [5, 4], [7, 1]];
    for (let i = 0; i < 9; i++) for (let j = 0; j < 5; j++) { if (holes.some(h => h[0] === i && h[1] === j)) continue; const p = M.box(2.0, 0.12, 1.92, rf, -HX + 1 + i * 2, HH + 0.06, -HZ + 0.96 + j * 1.92); if (!F.roof && (i + j) % 4 === 1) p.rotation.z = 0.04; add(p); }
    for (let i = 0; i < 5; i++) add(M.box(HX * 2 + 0.3, 0.22, 0.12, mm('#4b4e52', { r: 0.4, m: 0.7 }), 0, HH - 0.12, -HZ + i * HZ / 2));
    // ön və arxa lövhə
    const fas = mm(F.walls ? '#2f3a4c' : '#6a655c', { r: 0.6 }); [-1, 1].forEach(s => add(M.box(HX * 2 + 0.6, 0.8, 0.2, fas, 0, HH + 0.3, s * (HZ + 0.12))));
    const sg = new T.Mesh(new T.PlaneGeometry(5.4, 1.35), new T.MeshStandardMaterial({ map: signTex('MOYKA', !!F.sign, F.sign ? '24/7 · ƏL İLƏ YUMA' : ''), emissive: F.sign ? 0xffffff : 0x000000, emissiveMap: F.sign ? signTex('MOYKA', true, '24/7 · ƏL İLƏ YUMA') : null, emissiveIntensity: F.sign ? 1.3 : 0, roughness: 0.6 }));
    sg.position.set(0, HH + 1.15, HZ + 0.25); add(sg); add(M.box(5.6, 1.5, 0.12, mm('#22262d', { r: 0.5 }), 0, HH + 1.15, HZ + 0.16));
    // işıqlar
    D.SLOTS.forEach((x, i) => [-1.6, 1.6].forEach((z, k) => {
      const broken = !F.lights && ((i + k) % 2 === 0), m = new T.MeshStandardMaterial({ color: 0xeeeeee, emissive: 0xf6f9ff, emissiveIntensity: broken ? 0 : 1.6, roughness: 0.4 });
      const tube = M.box(0.16, 0.06, 1.5, m, x, HH - 0.25, z); tube.castShadow = false; add(tube); if (!F.lights && i === 1 && k === 1) G.flick.push(m);
    }));
    hallL.forEach(l => { l.intensity = F.lights ? 0.55 : 0.2; });
    // nömrələr
    D.SLOTS.forEach((x, i) => { const t = ctex('num' + i + (i < nb), 128, 128, (q, w, h) => { q.fillStyle = i < nb ? '#2f6fd0' : '#555'; q.beginPath(); q.arc(64, 64, 58, 0, 7); q.fill(); q.fillStyle = '#fff'; q.font = '900 80px Rubik,Arial'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(i + 1, 64, 68); }); const p = new T.Mesh(new T.PlaneGeometry(0.7, 0.7), new T.MeshStandardMaterial({ map: t, roughness: 0.5 })); p.position.set(x, HH - 0.6, HZ + 0.02); p.rotation.y = 0; add(p); });
    // bağlı yuma yerləri: lent və köhnə əşyalar
    for (let i = nb; i < 4; i++) {
      const x = D.SLOTS[i], tape = mm('#f2c21b', { r: 0.6 });
      [-HZ + 0.3, HZ - 0.3].forEach(z => { add(M.box(3.8, 0.08, 0.04, tape, x, 0.95, z)); [-1.9, 1.9].forEach(dx => add(M.cyl(0.05, 0.07, 1.0, mm('#e04a2a', { r: 0.6 }), x + dx, 0.5, z, 8))); });
      add(M.box(1.2, 0.9, 1.0, mm('#7a5c3a', { r: 0.95 }), x - 0.6, 0.45, -1.4)); add(M.box(0.9, 0.6, 0.9, mm('#8f6c45', { r: 0.95 }), x + 0.5, 0.3, 1.1)); const tr = M.trash(0); tr.position.set(x + 0.8, 0, -2.6); add(tr);
      col(x - 2.0, -HZ + 0.1, x + 2.0, HZ - 0.1);
    }
    // alət rəfi
    const rx = D.RACK[0], rz = D.RACK[1];
    add(M.box(0.06, 1.5, 3.9, mm('#c9b48e', { r: 0.9 }), rx + 0.14, 1.35, rz));
    add(M.box(0.3, 0.04, 3.9, mm('#5f6368', { r: 0.4, m: 0.6 }), rx + 0.28, 0.62, rz));
    for (let i = 0; i < 3; i++) add(M.cyl(0.25, 0.25, 0.7, mm(['#2a6fd6', '#d84a3a', '#2a9a5a'][i], { r: 0.5 }), rx + 0.35, 0.35, rz + 1.2 - i * 0.6, 14));
    const rt = ctex('rack', 256, 64, (q, w, h) => { q.fillStyle = '#20242b'; q.fillRect(0, 0, w, h); q.fillStyle = '#ffd34d'; q.font = '800 30px Rubik,Arial'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('ALƏTLƏR', w / 2, h / 2); });
    const rs = new T.Mesh(new T.PlaneGeometry(1.4, 0.35), new T.MeshStandardMaterial({ map: rt })); rs.position.set(rx + 0.18, 2.3, rz); rs.rotation.y = PI / 2; add(rs);
    G.rackSlots = D.HAND.map((k, i) => new T.Vector3(rx + 0.3, 1.45, rz - 1.55 + i * 0.62));
    G.rackGroup = add(new T.Group());
    // ofis
    const om = new T.MeshStandardMaterial({ map: wallTex(F.walls ? (b.paint >= 0 ? D.PAINTS[b.paint][1] : S.wall) : 0x9a9488, !F.walls), roughness: 0.9 });
    add(M.box(5.2, 3.2, 7.2, om, 12, 1.6, 0)); add(M.box(5.6, 0.2, 7.6, mm('#3c3f44', { r: 0.6 }), 12, 3.3, 0)); col(9.35, -3.65, 14.65, 3.65);
    const gl = mm('#1e2a35', { r: 0.05, m: 0.3, env: 1.5 }); add(M.box(0.05, 1.2, 3.0, gl, 9.38, 1.6, -1.2)); add(M.box(2.2, 1.2, 0.05, gl, 12.6, 1.6, 3.62)); add(M.box(1.0, 2.1, 0.05, mm('#5a3e2a', { r: 0.7 }), 10.6, 1.05, 3.63));
    const ot = ctex('office', 256, 64, (q, w, h) => { q.fillStyle = '#f2f2ee'; q.fillRect(0, 0, w, h); q.fillStyle = '#20242b'; q.font = '800 34px Rubik,Arial'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('KASSA', w / 2, h / 2); }); const os = new T.Mesh(new T.PlaneGeometry(1.4, 0.35), new T.MeshStandardMaterial({ map: ot })); os.position.set(12, 2.7, 3.62); add(os);
    // gözləmə yeri
    if (F.bench) {
      add(M.box(4.4, 0.1, 2.2, mm('#2f3a4c', { r: 0.5 }), 12.25, 2.7, 5.4)); [10.2, 14.3].forEach(x => add(M.cyl(0.05, 0.05, 2.7, mm('#555a60', { r: 0.4, m: 0.7 }), x, 1.35, 6.4, 8)));
      add(M.box(3.8, 0.08, 0.5, mm('#9a6a3a', { r: 0.7 }), 12.25, 0.45, 5.6)); add(M.box(3.8, 0.5, 0.06, mm('#9a6a3a', { r: 0.7 }), 12.25, 0.75, 5.33));
    } else { D.BENCH.slice(0, 2).forEach(([x, z]) => { add(M.box(0.45, 0.05, 0.45, mm('#e6e6e6', { r: 0.6 }), x, 0.45, z)); add(M.box(0.45, 0.45, 0.05, mm('#e6e6e6', { r: 0.6 }), x, 0.7, z - 0.22)); }); }
    col(10.3, 5.2, 14.3, 5.9);
    if (F.cafe) { add(M.box(2, 2.3, 1.6, mm('#c94a3a', { r: 0.6 }), 15.7, 1.15, 5.2)); add(M.box(2.4, 0.1, 2.0, mm('#f2f2ee', { r: 0.6 }), 15.7, 2.4, 5.4)); const ct = signTex('ÇAY', true, ''); const cs = new T.Mesh(new T.PlaneGeometry(1.6, 0.4), new T.MeshStandardMaterial({ map: ct, emissive: 0xffffff, emissiveMap: ct, emissiveIntensity: 1 })); cs.position.set(15.7, 2.65, 6.41); add(cs); col(14.7, 4.4, 16.7, 6.0); }
    // zibil qutusu
    const [dx, dz] = D.DUMP; add(M.box(1.8, 1.2, 1.1, mm('#2f6b3f', { r: 0.6, m: 0.3 }), dx, 0.62, dz)); const lid = M.box(1.86, 0.08, 1.16, mm('#244f30', { r: 0.6 }), dx, 1.27, dz - 0.05); lid.rotation.x = -0.25; add(lid);
    const bin = M.box(2, 1.4, 1.3, new T.MeshBasicMaterial({ visible: false }), dx, 0.7, dz); bin.userData = { kind: 'bin' }; add(bin); G.picks.push(bin); col(dx - 0.95, dz - 0.6, dx + 0.95, dz + 0.6);
    // avtomat tunel
    if (E.tunnel) {
      const tm = mm('#d8dde3', { r: 0.4, m: 0.5 }); add(M.box(0.3, 3.6, 12, tm, -19.4, 1.8, 0)); add(M.box(0.3, 3.6, 12, tm, -14.6, 1.8, 0)); add(M.box(5.1, 0.3, 12, mm('#2f6fd0', { r: 0.5 }), -17, 3.75, 0)); col(-19.7, -6, -14.3, 6);
      G.brushes = [-2.2, 2.2].map(z => { const br = M.cyl(0.55, 0.55, 2.6, mm('#2e7be0', { r: 1 }), -17, 1.6, z, 16); add(br); return br; });
      const tt = signTex('AVTOMAT', true, 'TUNEL'); const ts = new T.Mesh(new T.PlaneGeometry(3.6, 0.9), new T.MeshStandardMaterial({ map: tt, emissive: 0xffffff, emissiveMap: tt, emissiveIntensity: 1 })); ts.position.set(-17, 4.4, 6.05); add(ts);
    } else G.brushes = null;
    // bəzəklər
    if (b.deco.flowers) [[-HX - 0.5, HZ + 1], [HX + 0.5, HZ + 1], [9.6, 4.2]].forEach(([x, z]) => { add(M.cyl(0.35, 0.28, 0.5, mm('#a5552f', { r: 0.8 }), x, 0.25, z, 12)); for (let k = 0; k < 6; k++) add(M.sph(0.12, mm(['#e2365b', '#f2c21b', '#f0f0f0'][k % 3], { r: 0.8 }), x + Math.cos(k) * 0.18, 0.6 + (k % 2) * 0.08, z + Math.sin(k) * 0.18, 8)); col(x - 0.4, z - 0.4, x + 0.4, z + 0.4); });
    if (b.deco.flags) for (let x = -21; x <= 21; x += 6) { if (Math.abs(x) < 9.5) continue; add(M.cyl(0.04, 0.04, 4, mm('#cfd3d8', { r: 0.4, m: 0.7 }), x, 2, 15.2, 6)); const f = M.box(0.02, 0.6, 0.9, mm(['#e2365b', '#2f6fd0', '#f2c21b', '#2a9a5a'][(x / 6 + 4) & 3], { r: 0.8 }), x, 3.6, 15.65); add(f); }
    if (b.deco.palm) [[-19.5, 11], [20, 9]].forEach(([x, z]) => { add(M.cyl(0.16, 0.24, 5, mm('#8a6a45', { r: 0.95 }), x, 2.5, z, 8)); for (let k = 0; k < 7; k++) { const l = M.box(0.5, 0.05, 2.4, mm('#3f8a3a', { r: 0.8, d: 1 }), x, 4.9, z); l.rotation.y = k * 0.9; l.rotation.x = 0.4; l.translateZ(1.0); add(l); } col(x - 0.3, z - 0.3, x + 0.3, z + 0.3); });
    if (b.deco.fountain) { const fx0 = -16, fz = 9; add(M.cyl(1.6, 1.7, 0.5, mm('#c9c4b8', { r: 0.7 }), fx0, 0.25, fz, 24)); const w = M.cyl(1.45, 1.45, 0.05, mm('#3f87b8', { r: 0.05, t: 0.85, env: 1.5 }), fx0, 0.47, fz, 24); add(w); add(M.cyl(0.2, 0.25, 1.4, mm('#c9c4b8', { r: 0.7 }), fx0, 0.9, fz, 12)); col(fx0 - 1.7, fz - 1.7, fx0 + 1.7, fz + 1.7); G.fountain = new T.Vector3(fx0, 1.6, fz); } else G.fountain = null;
    // ağaclar
    [[-21, -10], [-10, -11.5], [6, -11.6], [21, -10], [21, 3]].forEach(([x, z]) => { add(M.cyl(0.18, 0.25, 2.6, mm('#5a4030', { r: 0.95 }), x, 1.3, z, 8)); add(M.sph(1.6, mm('#3e6b34', { r: 0.95 }), x, 3.4, z, 10)); add(M.sph(1.1, mm('#4b7a3a', { r: 0.95 }), x + 0.7, 4.2, z + 0.3, 10)); col(x - 0.3, z - 0.3, x + 0.3, z + 0.3); });
    // kölgələri yalnız yaxın şeylər salsın
    world.traverse(o => { if (o.isMesh && o.position.length() > 40) o.castShadow = false; });
    return true;
  };

  /* ---------- damcılar, köpük, buğ ---------- */
  function fx() {
    const N = 900, pos = new Float32Array(N * 3), colr = new Float32Array(N * 3), size = new Float32Array(N), P = [];
    for (let i = 0; i < N; i++) { P.push({ x: 0, y: -99, z: 0, vx: 0, vy: 0, vz: 0, l: 0, k: 0, s: 0 }); pos[i * 3 + 1] = -99; }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('color', new T.BufferAttribute(colr, 3)); g.setAttribute('size', new T.BufferAttribute(size, 1));
    const m = new T.ShaderMaterial({ uniforms: { map: { value: sprite() }, scale: { value: 400 } }, vertexColors: true, transparent: true, depthWrite: false,
      vertexShader: 'uniform float scale; attribute float size; varying vec3 vC; void main(){ vC = color; vec4 mv = modelViewMatrix * vec4(position,1.0); gl_PointSize = size * scale / -mv.z; gl_Position = projectionMatrix * mv; }',
      fragmentShader: 'uniform sampler2D map; varying vec3 vC; void main(){ vec4 t = texture2D(map, gl_PointCoord); if (t.a < 0.02) discard; gl_FragColor = vec4(vC, t.a * 0.85); }' });
    const obj = new T.Points(g, m); obj.frustumCulled = false; obj.renderOrder = 3;
    let at = 0;
    const KIND = { water: [0.78, 0.88, 1, 0.05, 0.25], foam: [1, 1, 1, 0.1, 0.8], mist: [0.92, 0.96, 1, 0.22, 0.04], dust: [0.75, 0.72, 0.68, 0.12, 0.2], mud: [0.36, 0.29, 0.21, 0.05, 0.9], wax: [1, 0.95, 0.75, 0.05, 0.3], tire: [0.3, 0.3, 0.32, 0.04, 0.4], drip: [0.8, 0.88, 1, 0.03, 1] };
    /* from → to istiqamətində n hissəcik */
    function emit(k, from, to, n, spread, speed) {
      const K = KIND[k]; const dx = to.x - from.x, dy = to.y - from.y, dz = to.z - from.z, L = Math.hypot(dx, dy, dz) || 1, sp = speed || 14;
      for (let i = 0; i < n; i++) {
        const p = P[at]; at = (at + 1) % N; const j = spread || 0.06;
        p.x = from.x; p.y = from.y; p.z = from.z; p.vx = (dx / L + (Math.random() - 0.5) * j) * sp; p.vy = (dy / L + (Math.random() - 0.5) * j) * sp + (k === 'water' ? 0.6 : 0); p.vz = (dz / L + (Math.random() - 0.5) * j) * sp;
        p.l = L / sp * (0.85 + Math.random() * 0.3); p.k = k; p.s = K[3] * (0.7 + Math.random() * 0.6); p.g = K[4]; p.c = K;
        if (Math.random() < 0.35) { p.x += p.vx * Math.random() * 0.02; p.y += p.vy * Math.random() * 0.02; p.z += p.vz * Math.random() * 0.02; }
      }
    }
    function burst(k, at0, n, sp) { for (let i = 0; i < n; i++) { const p = P[at]; at = (at + 1) % N; const K = KIND[k]; p.x = at0.x; p.y = at0.y; p.z = at0.z; const a = Math.random() * PI * 2, u = Math.random(); p.vx = Math.cos(a) * sp * u; p.vz = Math.sin(a) * sp * u; p.vy = sp * (0.3 + Math.random() * 0.7); p.l = 0.25 + Math.random() * 0.45; p.k = k; p.s = K[3] * (0.6 + Math.random()); p.g = K[4]; p.c = K; } }
    function update(dt) {
      for (let i = 0; i < N; i++) {
        const p = P[i], q = i * 3; if (p.l <= 0) { if (pos[q + 1] !== -99) { pos[q + 1] = -99; size[i] = 0; } continue; }
        p.l -= dt; p.vy -= 9.8 * p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < 0.02) { p.y = 0.02; p.vy *= -0.2; p.vx *= 0.5; p.vz *= 0.5; }
        if (p.k === 'mist') p.s += dt * 0.3;
        pos[q] = p.x; pos[q + 1] = p.y; pos[q + 2] = p.z; colr[q] = p.c[0]; colr[q + 1] = p.c[1]; colr[q + 2] = p.c[2]; size[i] = p.s * Math.min(1, p.l * 6);
      }
      g.attributes.position.needsUpdate = true; g.attributes.color.needsUpdate = true; g.attributes.size.needsUpdate = true; m.uniforms.scale.value = innerHeight * Math.min(devicePixelRatio || 1, 1.5) * 0.9;
    }
    return { obj, emit, burst, update };
  }

  /* ---------- kadr ---------- */
  let t0 = 0;
  G.frame = (dt, vm) => {
    t0 += dt;
    G.fx.update(dt);
    G.flick.forEach(m => { m.emissiveIntensity = Math.random() < 0.08 ? 0 : (Math.sin(t0 * 23) > -0.6 ? 1.6 : 0.2); });
    if (G.brushes) G.brushes.forEach((b, i) => { b.rotation.y += dt * (i ? 6 : -6); });
    if (G.fountain && Math.random() < 0.6) G.fx.burst('drip', G.fountain, 2, 2.2);
    // günəş kölgəsi oyunçunu izləyir
    sun.position.set(cam.position.x - 18, 30, cam.position.z + 14); sun.target.position.set(cam.position.x, 0, cam.position.z);
    R.clear(); R.render(scene, cam);
    if (vm) { R.clearDepth(); R.render(vScene, cam); }
  };
  const v3 = new T.Vector3();
  G.project = (x, y, z) => { v3.set(x, y, z).project(cam); return { x: (v3.x + 1) / 2 * innerWidth, y: (1 - v3.y) / 2 * innerHeight, ok: v3.z < 1 && v3.z > -1 && Math.abs(v3.x) < 1.1 && Math.abs(v3.y) < 1.1 }; };
  const ray = new T.Raycaster(), c0 = new T.Vector2(0, 0);
  /* kameranın ortasından şüa: ən yaxın kəsişmə */
  G.ray = (objs, far) => { ray.setFromCamera(c0, cam); ray.far = far || 6; const h = ray.intersectObjects(objs, true); return h[0] || null; };
  G.dir = out => cam.getWorldDirection(out);
})();
