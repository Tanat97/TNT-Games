/* MOYKA — 3D səhnə (three.js r128): həyət, bina, maşınlar, işçilər, su və köpük.
   Səhnə yalnız göstərir; nə olduğunu sim.js və game.js deyir. */
(function () {
  'use strict';
  const MY = window.MY, D = MY.D, T = window.THREE;
  const G = MY.G = { q: 1 };
  let ren, scene, cam, sun, hemi, statics = null, sig = '', cv;
  const cache = {}, mats = {};
  const mat = (c, o) => { const k = c + JSON.stringify(o || {}); return mats[k] || (mats[k] = new T.MeshLambertMaterial(Object.assign({ color: c }, o))); };
  const box = (w, h, d) => cache['b' + w + h + d] || (cache['b' + w + h + d] = new T.BoxGeometry(w, h, d));
  const cyl = (a, b, h, n) => cache['c' + a + b + h + n] || (cache['c' + a + b + h + n] = new T.CylinderGeometry(a, b, h, n || 12));
  const sph = (r, n) => cache['s' + r + n] || (cache['s' + r + n] = new T.SphereGeometry(r, n || 10, Math.max(6, (n || 10) * 0.7 | 0)));
  function mesh(g, m, x, y, z, p) { const o = new T.Mesh(g, m); o.position.set(x || 0, y || 0, z || 0); if (p) p.add(o); o.castShadow = o.receiveShadow = G.q > 0; return o; }
  const B = (p, w, h, d, c, x, y, z, o) => mesh(box(w, h, d), typeof c === 'number' ? mat(c, o) : c, x, y + h / 2, z, p);

  /* kətan teksturaları: plitə, çatlı beton, lövhə yazısı */
  function tex(key, w, h, draw, rep) {
    if (cache[key]) return cache[key];
    const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4; if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return (cache[key] = t);
  }
  const tiles = () => tex('tiles', 128, 128, (x, w) => { x.fillStyle = '#d9dde2'; x.fillRect(0, 0, w, w); x.strokeStyle = '#a9b0b8'; x.lineWidth = 3; for (let i = 0; i <= 4; i++) { x.beginPath(); x.moveTo(i * 32, 0); x.lineTo(i * 32, w); x.moveTo(0, i * 32); x.lineTo(w, i * 32); x.stroke(); } }, [6, 3]);
  const cracked = () => tex('crk', 256, 256, (x, w) => {
    x.fillStyle = '#7d7a72'; x.fillRect(0, 0, w, w); for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(${40 + Math.random() * 60 | 0},${40 + Math.random() * 50 | 0},30,${Math.random() * 0.25})`; x.fillRect(Math.random() * w, Math.random() * w, 3 + Math.random() * 8, 3 + Math.random() * 8); }
    x.strokeStyle = 'rgba(30,28,24,.8)'; x.lineWidth = 2; for (let k = 0; k < 7; k++) { x.beginPath(); let px = Math.random() * w, py = Math.random() * w; x.moveTo(px, py); for (let j = 0; j < 6; j++) { px += (Math.random() - .5) * 60; py += (Math.random() - .5) * 60; x.lineTo(px, py); } x.stroke(); }
  }, [3, 2]);
  const asphalt = () => tex('asp', 128, 128, (x, w) => { x.fillStyle = '#3c3e42'; x.fillRect(0, 0, w, w); for (let i = 0; i < 500; i++) { x.fillStyle = `rgba(255,255,255,${Math.random() * .06})`; x.fillRect(Math.random() * w, Math.random() * w, 2, 2); } }, [12, 1]);
  function signTex(text, col) {
    return tex('sg' + text + col, 512, 128, (x, w, h) => {
      x.fillStyle = '#16131f'; x.fillRect(0, 0, w, h); x.font = '900 78px Rubik, Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.shadowColor = col; x.shadowBlur = 28; x.fillStyle = col; x.fillText(text, w / 2, h / 2 + 4); x.shadowBlur = 0; x.fillStyle = '#fff'; x.globalAlpha = .55; x.fillText(text, w / 2, h / 2 + 4);
    });
  }

  G.init = canvas => {
    cv = canvas;
    ren = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    ren.outputEncoding = T.sRGBEncoding; ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFSoftShadowMap;
    scene = new T.Scene(); G.scene = scene;
    cam = new T.PerspectiveCamera(45, 1, 0.5, 220); G.cam = cam;
    hemi = new T.HemisphereLight(0xe8f2ff, 0x6b5f4a, 0.75); scene.add(hemi);
    sun = new T.DirectionalLight(0xfff1dc, 0.85); sun.position.set(-14, 26, 16); sun.castShadow = true;
    const sc = sun.shadow.camera; sc.left = -26; sc.right = 26; sc.top = 22; sc.bottom = -22; sc.near = 1; sc.far = 80; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.0006;
    scene.add(sun); scene.add(sun.target);
    G.fx = new T.Group(); scene.add(G.fx);
    water.init(); foamFx.init();
    addEventListener('resize', size); size();
  };
  function size() { const w = cv.clientWidth || innerWidth, h = cv.clientHeight || innerHeight; ren.setPixelRatio(Math.min(devicePixelRatio || 1, G.q >= 2 ? 2 : G.q ? 1.5 : 1)); ren.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
  G.size = size;
  G.setQ = q => { G.q = q; ren.shadowMap.enabled = q > 0; sun.castShadow = q > 0; size(); sig = ''; };

  /* ---------- statik mühit: şöbənin vəziyyətinə görə qurulur ---------- */
  G.colliders = [];
  G.build = (b, S) => {
    const s = JSON.stringify([b.site, b.fix, b.exp, b.deco, b.paint, G.q]); if (s === sig) return; sig = s;
    if (statics) scene.remove(statics);
    const g = statics = new T.Group(), site = D.SITES[b.site], cols = G.colliders = [];
    const col = (x, z, w, d) => cols.push([x - w / 2, z - d / 2, x + w / 2, z + d / 2]);
    scene.background = new T.Color(site.sky); scene.fog = new T.Fog(site.sky, 55, 120);
    hemi.intensity = b.fix.lights ? 0.8 : 0.66;
    // torpaq, çəmən, yollar
    const gr = mesh(new T.PlaneGeometry(160, 120), mat(site.grass), 0, 0, 0, g); gr.rotation.x = -Math.PI / 2; gr.castShadow = false;
    const lot = mesh(new T.PlaneGeometry(40, 26), mat(site.ground), 0, 0.01, -1, g); lot.rotation.x = -Math.PI / 2;
    const road = (z) => { const r = mesh(new T.PlaneGeometry(160, 6), new T.MeshLambertMaterial({ map: asphalt() }), 0, 0.02, z, g); r.rotation.x = -Math.PI / 2; for (let x = -76; x < 80; x += 6) { const l = mesh(box(2.6, 0.02, 0.18), mat(0xf4f1e6), x, 0.035, z, g); l.castShadow = false; } };
    road(11); road(-11);
    // bina zolağı (döşəmə)
    const fl = mesh(new T.PlaneGeometry(17.2, 8), b.fix.floor ? new T.MeshLambertMaterial({ map: tiles() }) : new T.MeshLambertMaterial({ map: cracked() }), 0, 0.03, 0, g); fl.rotation.x = -Math.PI / 2;
    // divarlar: arxa yox (maşın arxadan çıxır), yan divarlar və sütunlar
    const wallC = b.fix.walls ? (b.paint >= 0 ? D.PAINTS[b.paint][1] : 0x3b82c4) : site.wall, trim = b.fix.walls ? 0xf3f5f7 : 0x6f6a60;
    [-8.6, 8.6].forEach(x => { B(g, 0.4, 3.6, 8, wallC, x, 0, 0); col(x, 0, 0.6, 8); if (!b.fix.walls) for (let i = 0; i < 4; i++) B(g, 0.05, 0.4 + Math.random() * 1.2, 0.6 + Math.random() * 1.6, 0x4a4438, x + (x < 0 ? 0.22 : -0.22), Math.random() * 2, -3 + Math.random() * 6); });
    [-4.2, 0, 4.2].forEach(x => { B(g, 0.35, 3.6, 0.35, trim, x, 0, 3.8); B(g, 0.35, 3.6, 0.35, trim, x, 0, -3.8); col(x, 3.8, 0.45, 0.45); col(x, -3.8, 0.45, 0.45); });
    [-8.6, 8.6].forEach(x => { B(g, 0.45, 3.65, 0.45, trim, x, 0, 3.8); B(g, 0.45, 3.65, 0.45, trim, x, 0, -3.8); });
    // dam
    // dam yarımşəffafdır: kamera yuxarıdan baxır, içəridəki maşın görünməlidir
    const roofM = new T.MeshLambertMaterial({ color: b.fix.roof ? 0xe9ecef : 0x8d8a82, transparent: true, opacity: 0.32, depthWrite: false });
    for (let i = 0; i < 8; i++) {
      const hole = !b.fix.roof && (i === 2 || i === 5 || i === 6); if (hole && i !== 5) continue;
      const p = B(g, 2.2, 0.18, 8.6, roofM, -7.7 + i * 2.2, 3.6, 0); p.castShadow = false; if (hole) { p.rotation.z = 0.35; p.position.y = 3.2; }
    }
    B(g, 17.8, 0.5, 0.3, b.fix.walls ? wallC : 0x777267, 0, 3.6, 4.2);
    // lampalar
    D.SLOTS.forEach((x, i) => { const on = b.fix.lights || i === 1; const l = B(g, 1.8, 0.08, 0.5, 0xffffff, x, 3.5, 0, { emissive: on ? 0xfff6d8 : 0x111111 }); l.castShadow = false; });
    // yuma yerləri: açılmamışlar taxta ilə bağlıdır
    const nb = MY.Sim.baysOf(b);
    D.SLOTS.forEach((x, i) => {
      if (i < nb) {
        B(g, 0.5, 0.04, 6.2, 0x2a2d31, x, 0.03, 0); // drenaj barmaqlığı
        B(g, 0.3, 1.1, 0.3, 0xd64a3c, x + 1.85, 0, -3.3); const reel = mesh(cyl(0.32, 0.32, 0.22, 14), mat(0xf2c230), x + 1.85, 1.25, -3.3, g); reel.rotation.x = Math.PI / 2;
      } else {
        for (let k = 0; k < 3; k++) { const p = B(g, 3.8, 0.25, 0.12, 0x8a6a45, x, 0.4 + k * 0.6, 3.6); p.rotation.z = (k - 1) * 0.06; }
        B(g, 1.2, 0.5, 1, 0x6f6a5d, x - 0.8, 0, 0.5); B(g, 0.8, 0.35, 0.8, 0x857f70, x + 0.9, 0, -1.2); col(x, 0, 4, 8);
      }
    });
    if (!b.fix.drain) [[-5.6, 1.3], [-1.6, -1.8], [3, 2], [6.8, -0.6], [-7.5, 6]].forEach(([x, z]) => { const p = mesh(new T.CircleGeometry(0.6 + Math.random() * 0.5, 18), new T.MeshLambertMaterial({ color: 0x3a4a52, transparent: true, opacity: 0.6 }), x, 0.045, z, g); p.rotation.x = -Math.PI / 2; p.castShadow = false; });
    // zibil
    if (!b.fix.trash) [[-12, 4], [11, 5.5], [-10, -5], [12.5, -4.5], [-3.5, 6.5], [4.5, 7]].forEach(([x, z], k) => {
      const t = mesh(new T.TorusGeometry(0.42, 0.18, 8, 14), mat(0x1e1e1e), x, 0.2, z, g); t.rotation.x = Math.PI / 2;
      const t2 = mesh(new T.TorusGeometry(0.42, 0.18, 8, 14), mat(0x1e1e1e), x + 0.2, 0.55, z + 0.1, g); t2.rotation.x = Math.PI / 2 + 0.2;
      mesh(sph(0.5, 8), mat(0x24262b), x + 0.9, 0.35, z - 0.4, g).scale.set(1, 0.8, 1.1);
      B(g, 0.8, 0.6, 0.6, 0xa77a4a, x - 0.9, 0, z + 0.4).rotation.y = k; col(x, z, 2.6, 1.8);
    });
    // lövhə
    if (b.fix.sign) { const sg = new T.Mesh(box(5.2, 1.3, 0.25), [mat(0x16131f), mat(0x16131f), mat(0x16131f), mat(0x16131f), new T.MeshBasicMaterial({ map: signTex('MOYKA', '#38e1ff') }), mat(0x16131f)]); sg.position.set(0, 4.75, -3.9); g.add(sg); B(g, 0.12, 0.8, 0.12, 0x333333, -1.8, 3.7, -3.9); B(g, 0.12, 0.8, 0.12, 0x333333, 1.8, 3.7, -3.9); }
    else { const old = B(g, 2.6, 0.7, 0.1, 0x9c8f78, -5.4, 3.75, 4.36); old.rotation.z = -0.2; }
    // gözləmə yeri və çay köşkü
    if (b.fix.bench) { [-14, -11.6].forEach(x => { B(g, 1.9, 0.12, 0.6, 0x9a6a3c, x, 0.45, 6.2); B(g, 0.1, 0.45, 0.5, 0x333, x - 0.8, 0, 6.2); B(g, 0.1, 0.45, 0.5, 0x333, x + 0.8, 0, 6.2); col(x, 6.2, 2, 0.8); }); B(g, 5.6, 0.12, 2.2, 0xe2563f, -12.8, 2.5, 6.2); [-15.4, -10.2].forEach(x => B(g, 0.12, 2.5, 0.12, 0x444, x, 0, 6.9)); }
    if (b.fix.cafe) { B(g, 2.6, 2.2, 2, 0xf3e3c2, -14.5, 0, 1.5); B(g, 3, 0.2, 2.4, 0x8a3324, -14.5, 2.2, 1.5); const ct = new T.Mesh(box(2.2, 0.6, 0.1), new T.MeshBasicMaterial({ map: signTex('ÇAY', '#ffb347') })); ct.position.set(-14.5, 2.75, 2.55); g.add(ct); col(-14.5, 1.5, 2.8, 2.2); }
    // avtomat tunel
    if (b.exp.tunnel) { B(g, 3.6, 3.2, 9, 0xdde3e8, 13.2, 0, -0.5, {}); B(g, 3.9, 0.4, 9.2, 0x2f7fd0, 13.2, 3.2, -0.5); B(g, 2.8, 0.06, 9.2, 0x2b2e33, 13.2, 0.02, -0.5); const s2 = new T.Mesh(box(3, 0.7, 0.1), new T.MeshBasicMaterial({ map: signTex('AVTO', '#7dff8a') })); s2.position.set(13.2, 3.9, 4.2); g.add(s2); col(13.2, -0.5, 3.8, 9.2); G.tunX = 13.2; } else G.tunX = null;
    // bəzəklər
    if (b.deco.flowers) [-9.6, 9.6].forEach(x => { mesh(cyl(0.45, 0.35, 0.6, 12), mat(0xb5653a), x, 0.3, 4.8, g); [0xff5f8e, 0xffd23f, 0xff8a3d].forEach((c, k) => mesh(sph(0.22, 8), mat(c), x - 0.2 + k * 0.2, 0.75, 4.8 + (k - 1) * 0.12, g)); col(x, 4.8, 1, 1); });
    if (b.deco.flags) for (let x = -18; x <= 18; x += 4) { if (Math.abs(x) < 9) continue; B(g, 0.08, 3.4, 0.08, 0xcccccc, x, 0, 8.4); B(g, 0.05, 0.6, 0.9, [0xe8402c, 0x2f6fd6, 0x2e9e58, 0xf0b429][(x / 4 + 9) % 4 | 0], x, 2.7, 8.85); }
    if (b.deco.palm) [[-17, -2], [17.5, 6]].forEach(([x, z]) => { const tr = mesh(cyl(0.18, 0.28, 4.2, 8), mat(0x8a6a45), x, 2.1, z, g); tr.rotation.z = 0.08; for (let k = 0; k < 6; k++) { const l = mesh(box(2.6, 0.06, 0.5), mat(0x2f8f45), x + Math.cos(k) * 1.1, 4.2, z + Math.sin(k) * 1.1, g); l.rotation.y = -k; l.rotation.z = -0.35; } col(x, z, 0.8, 0.8); });
    if (b.deco.fountain) { mesh(cyl(1.6, 1.8, 0.6, 20), mat(0xc9ced4), 0, 0.3, 7.8, g); const w = mesh(cyl(1.4, 1.4, 0.1, 20), new T.MeshLambertMaterial({ color: 0x5ec8f0, transparent: true, opacity: 0.8 }), 0, 0.62, 7.8, g); w.castShadow = false; mesh(cyl(0.2, 0.3, 1.4, 10), mat(0xc9ced4), 0, 1, 7.8, g); G.fount = mesh(sph(0.35, 10), new T.MeshLambertMaterial({ color: 0xbfefff, transparent: true, opacity: 0.7 }), 0, 1.9, 7.8, g); col(0, 7.8, 3.4, 3.4); } else G.fount = null;
    // fon binaları
    const rnd = (i => () => (i = (i * 9301 + 49297) % 233280) / 233280)(b.site * 77 + 3);
    for (let i = 0; i < 14; i++) { const x = -60 + i * 9 + rnd() * 3, h = 5 + rnd() * 14, z = -24 - rnd() * 8; B(g, 6 + rnd() * 3, h, 6, [0xd9cbb4, 0xbfc7d1, 0xe3d6c8, 0xa9b4bf, 0xcfb8a0][i % 5], x, 0, z); }
    for (let i = 0; i < 10; i++) { const x = -55 + i * 12, z = 20 + rnd() * 6; mesh(cyl(0.2, 0.25, 2, 6), mat(0x6d4c33), x, 1, z, g); mesh(sph(1.4, 8), mat(0x3f7f3a), x, 2.8, z, g); }
    // hasar: həyətin kənarları
    [[-20, 0, 0.4, 26], [20, 0, 0.4, 26]].forEach(([x, z, w, d]) => col(x, z, w, d));
    scene.add(g);
  };

  /* ---------- maşın ---------- */
  const carMats = {};
  function carMat(ci) { return carMats[ci] || (carMats[ci] = new T.MeshPhongMaterial({ color: D.COLORS[ci], shininess: 30, specular: 0x222222 })); }
  G.car = (ty, ci) => {
    const C = D.CARS[ty], g = new T.Group(), body = new T.Group(); g.add(body);
    const pm = carMat(ci).clone(); g.userData.paint = pm;
    const hb = C.H * 0.5, bot = 0.32;
    mesh(box(C.W, hb, C.L), pm, 0, bot + hb / 2, 0, body);
    const cl = C.L * C.cab[0], ch = C.H * C.cab[1] * 0.62;
    const cab = mesh(box(C.W * 0.86, ch, cl), pm, 0, bot + hb + ch / 2, C.L * C.cab[2], body);
    const glass = mat(0x24313d, {});
    mesh(box(C.W * 0.88, ch * 0.72, cl * 0.9), glass, 0, bot + hb + ch * 0.45, C.L * C.cab[2], body).scale.set(1.01, 1, 1.02);
    cab.castShadow = true;
    mesh(box(C.W * 0.9, 0.12, 0.08), mat(0xfff6c8, { emissive: 0x665a30 }), 0, bot + hb * 0.7, C.L / 2 + 0.01, body);
    mesh(box(C.W * 0.9, 0.1, 0.08), mat(0xc22a2a, { emissive: 0x330000 }), 0, bot + hb * 0.75, -C.L / 2 - 0.01, body);
    [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([sx, sz]) => { const w = mesh(cyl(0.36, 0.36, 0.26, 12), mat(0x1b1b1d), sx * (C.W / 2 - 0.08), 0.36, sz * (C.L / 2 - 0.75), g); w.rotation.z = Math.PI / 2; });
    // çirk qatı
    const dm = new T.MeshLambertMaterial({ color: 0x6b4f2e, transparent: true, opacity: 0.6, depthWrite: false });
    const d1 = mesh(box(C.W + 0.04, hb + 0.04, C.L + 0.04), dm, 0, bot + hb / 2, 0, body), d2 = mesh(box(C.W * 0.86 + 0.04, ch + 0.03, cl + 0.03), dm, 0, bot + hb + ch / 2, C.L * C.cab[2], body);
    d1.castShadow = d2.castShadow = false;
    // köpük
    const fm = new T.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 0.95 }), foam = new T.Group(); body.add(foam);
    for (let i = 0; i < 26; i++) { const top = i < 12, f = mesh(sph(0.28 + Math.random() * 0.18, 7), fm, top ? (Math.random() - .5) * C.W * 0.8 : (i % 2 ? 1 : -1) * C.W / 2, top ? bot + hb + (Math.abs((Math.random() - .5) * C.L) < cl / 2 ? ch : 0) + 0.05 : bot + 0.2 + Math.random() * hb * 0.8, (Math.random() - .5) * C.L * 0.9, foam); f.castShadow = false; }
    g.userData = { paint: pm, dirt: dm, foam, fm, C, ty, ci };
    return g;
  };
  /* Maşının görünüşü: yuma mərhələsinə görə çirk, köpük, yaşlıq və parıltı */
  G.carLook = (g, dirt, st, si, pr) => {
    const u = g.userData, d0 = 0.25 + dirt * 0.22; let dd = d0, foam = 0, shine = 0, wet = 0;
    const s = st[Math.min(si, st.length - 1)], done = si >= st.length, idx = D.BASE_STAGES.indexOf(s);
    if (done || idx < 0) { dd = 0; shine = 1; }
    else if (s === 'rinse') { dd = d0 * (1 - 0.35 * pr); wet = pr; }
    else if (s === 'soap') { dd = d0 * 0.65; foam = pr; wet = 1; }
    else if (s === 'scrub') { dd = d0 * 0.65 * (1 - 0.88 * pr); foam = 1; wet = 1; }
    else if (s === 'rinse2') { dd = d0 * 0.08 * (1 - pr); foam = 1 - pr; wet = 1; }
    else if (s === 'dry') { dd = 0; wet = 1 - pr; shine = pr * 0.6; }
    u.dirt.opacity = Math.min(0.85, dd); u.dirt.visible = dd > 0.02;
    u.foam.visible = foam > 0.02; u.foam.children.forEach((f, i) => { const k = Math.max(0, Math.min(1, foam * 26 - i * 0.6)); f.scale.setScalar(0.2 + 0.8 * k); f.visible = k > 0.05; });
    u.paint.shininess = 20 + wet * 60 + shine * 90; u.paint.specular.setScalar(0.1 + wet * 0.3 + shine * 0.45);
  };

  /* ---------- işçi ---------- */
  const SEAT = [0xf08a24, 0x2f80ed, 0x27ae60, 0x9b51e0];
  G.seatColor = i => SEAT[i % 4];
  G.worker = seat => {
    const g = new T.Group(), c = SEAT[seat % 4], skin = mat(0xe8b48c), dark = mat(new T.Color(c).multiplyScalar(0.6).getHex());
    const legL = mesh(box(0.22, 0.75, 0.24), mat(0x2b3a55), -0.14, 0.38, 0, g), legR = mesh(box(0.22, 0.75, 0.24), mat(0x2b3a55), 0.14, 0.38, 0, g);
    mesh(box(0.56, 0.72, 0.34), mat(c), 0, 1.12, 0, g);
    mesh(box(0.58, 0.1, 0.36), dark, 0, 0.8, 0, g);
    mesh(sph(0.24, 12), skin, 0, 1.72, 0, g);
    const cap = mesh(cyl(0.25, 0.26, 0.14, 12), dark, 0, 1.9, 0, g); mesh(box(0.3, 0.04, 0.22), dark, 0, 1.86, 0.2, g);
    const armL = new T.Group(), armR = new T.Group(); armL.position.set(-0.36, 1.42, 0); armR.position.set(0.36, 1.42, 0); g.add(armL, armR);
    mesh(box(0.16, 0.62, 0.18), mat(c), 0, -0.3, 0, armL); mesh(box(0.16, 0.62, 0.18), mat(c), 0, -0.3, 0, armR);
    mesh(sph(0.1, 8), skin, 0, -0.64, 0, armL); mesh(sph(0.1, 8), skin, 0, -0.64, 0, armR);
    // alətlər (sağ əldə)
    const tools = {}, hand = new T.Group(); hand.position.set(0, -0.66, 0.05); armR.add(hand);
    tools.water = new T.Group(); mesh(box(0.08, 0.08, 0.5), mat(0x222222), 0, 0, 0.22, tools.water); mesh(box(0.1, 0.2, 0.1), mat(0xf2c230), 0, -0.1, 0, tools.water);
    tools.foam = new T.Group(); mesh(cyl(0.12, 0.12, 0.34, 10), mat(0xffffff), 0, 0.05, 0.12, tools.foam).rotation.x = Math.PI / 2; mesh(box(0.06, 0.06, 0.3), mat(0x2f6fd6), 0, 0, 0.42, tools.foam);
    tools.brush = new T.Group(); mesh(box(0.26, 0.14, 0.18), mat(0xf6d23a), 0, 0, 0.12, tools.brush);
    tools.dry = new T.Group(); mesh(box(0.34, 0.04, 0.4), mat(0x3cc2c8), 0, 0, 0.18, tools.dry);
    tools.vac = new T.Group(); mesh(cyl(0.05, 0.05, 0.6, 8), mat(0x333333), 0, 0, 0.25, tools.vac).rotation.x = Math.PI / 2; mesh(box(0.22, 0.06, 0.1), mat(0xd64a3c), 0, 0, 0.55, tools.vac);
    tools.wax = new T.Group(); mesh(cyl(0.2, 0.2, 0.1, 14), mat(0xe8e2d0), 0, 0, 0.2, tools.wax).rotation.x = Math.PI / 2;
    Object.values(tools).forEach(t => { t.visible = false; hand.add(t); });
    g.userData = { legL, legR, armL, armR, tools, cap, ph: 0 };
    return g;
  };
  G.workerPose = (g, moving, working, tool, dt) => {
    const u = g.userData; u.ph += dt * (moving ? 10 : working ? 14 : 2);
    const sw = moving ? Math.sin(u.ph) * 0.6 : 0;
    u.legL.rotation.x = sw; u.legR.rotation.x = -sw; u.armL.rotation.x = -sw * 0.8;
    u.armR.rotation.x = working ? -1.25 + Math.sin(u.ph) * (tool === 'brush' || tool === 'dry' || tool === 'wax' ? 0.35 : 0.06) : sw * 0.8;
    u.armR.rotation.z = working && (tool === 'brush' || tool === 'dry' || tool === 'wax') ? Math.cos(u.ph) * 0.3 : 0;
    Object.entries(u.tools).forEach(([k, t]) => { t.visible = k === tool; });
  };

  /* ---------- su şırnağı və köpük hissəcikləri ---------- */
  const water = {
    n: 260, pts: null, a: [], init() {
      const g = new T.BufferGeometry(), p = new Float32Array(this.n * 3); g.setAttribute('position', new T.BufferAttribute(p, 3));
      this.pts = new T.Points(g, new T.PointsMaterial({ color: 0xbfe9ff, size: 0.12, transparent: true, opacity: 0.85, depthWrite: false })); this.pts.frustumCulled = false; scene.add(this.pts);
      for (let i = 0; i < this.n; i++) this.a.push({ x: 0, y: -9, z: 0, vx: 0, vy: 0, vz: 0, l: 0 });
    }, k: 0,
    emit(x, y, z, tx, tz, n, kind) {
      for (let j = 0; j < n; j++) {
        const p = this.a[this.k = (this.k + 1) % this.n], dx = tx - x, dz = tz - z, L = Math.hypot(dx, dz) || 1, sp = kind === 'dry' ? 5 : 9;
        p.x = x; p.y = y; p.z = z; p.vx = dx / L * sp + (Math.random() - .5) * 1.6; p.vz = dz / L * sp + (Math.random() - .5) * 1.6; p.vy = (Math.random() - .3) * 1.5; p.l = 0.35 + Math.random() * 0.15;
      }
    },
    step(dt) { const p = this.pts.geometry.attributes.position; this.a.forEach((q, i) => { if (q.l > 0) { q.l -= dt; q.vy -= 12 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; if (q.y < 0.05) { q.y = 0.05; q.vy *= -0.2; q.vx *= 0.5; q.vz *= 0.5; } } else q.y = -9; p.setXYZ(i, q.x, q.y, q.z); }); p.needsUpdate = true; }
  };
  const foamFx = {
    n: 120, pts: null, a: [], k: 0, init() {
      const g = new T.BufferGeometry(), p = new Float32Array(this.n * 3); g.setAttribute('position', new T.BufferAttribute(p, 3));
      this.pts = new T.Points(g, new T.PointsMaterial({ color: 0xffffff, size: 0.22, transparent: true, opacity: 0.9, depthWrite: false })); this.pts.frustumCulled = false; scene.add(this.pts);
      for (let i = 0; i < this.n; i++) this.a.push({ x: 0, y: -9, z: 0, vx: 0, vy: 0, vz: 0, l: 0 });
    },
    emit(x, y, z, tx, tz, n) { for (let j = 0; j < n; j++) { const p = this.a[this.k = (this.k + 1) % this.n], dx = tx - x, dz = tz - z, L = Math.hypot(dx, dz) || 1; p.x = x; p.y = y; p.z = z; p.vx = dx / L * 4 + (Math.random() - .5); p.vz = dz / L * 4 + (Math.random() - .5); p.vy = Math.random() * 1.2; p.l = 0.5; } },
    step(dt) { const p = this.pts.geometry.attributes.position; this.a.forEach((q, i) => { if (q.l > 0) { q.l -= dt; q.vy -= 3 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; } else q.y = -9; p.setXYZ(i, q.x, q.y, q.z); }); p.needsUpdate = true; }
  };
  G.spray = (from, to, tool, dt) => {
    const n = Math.max(1, Math.round(dt * (G.q ? 90 : 45)));
    if (tool === 'water' || tool === 'dry') water.emit(from.x, from.y, from.z, to.x, to.z, tool === 'dry' ? Math.ceil(n / 3) : n, tool);
    else if (tool === 'foam') foamFx.emit(from.x, from.y, from.z, to.x, to.z, Math.ceil(n / 2));
  };
  /* Parıltı: yuyulmuş maşının üstündə ulduzcuqlar */
  const sparks = [];
  G.sparkle = (x, y, z) => { for (let i = 0; i < 14; i++) { const s = new T.Mesh(sph(0.07, 6), new T.MeshBasicMaterial({ color: 0xfff6a8, transparent: true })); s.position.set(x + (Math.random() - .5) * 2, y + Math.random(), z + (Math.random() - .5) * 3.5); s.userData.l = 1; G.fx.add(s); sparks.push(s); } };

  G.frame = (dt, t) => {
    water.step(dt); foamFx.step(dt);
    for (let i = sparks.length - 1; i >= 0; i--) { const s = sparks[i]; s.userData.l -= dt; s.position.y += dt * 0.8; s.material.opacity = Math.max(0, s.userData.l); if (s.userData.l <= 0) { G.fx.remove(s); s.material.dispose(); sparks.splice(i, 1); } }
    if (G.fount) G.fount.scale.setScalar(1 + Math.sin(t * 6) * 0.15);
    ren.render(scene, cam);
  };
  G.follow = (x, z, dist, snap) => {
    const tx = x, ty = 0, tz = z + 0.5, cx = tx, cy = dist * 1.05, cz = tz + dist * 0.72;
    const k = snap ? 1 : 0.12; cam.position.x += (cx - cam.position.x) * k; cam.position.y += (cy - cam.position.y) * k; cam.position.z += (cz - cam.position.z) * k;
    cam.lookAt(cam.position.x, ty + 0.8, cam.position.z - dist * 0.72);
    sun.position.set(cam.position.x - 14, 26, cam.position.z - dist * 0.72 + 16); sun.target.position.set(cam.position.x, 0, cam.position.z - dist * 0.72);
  };
  /* Ekran koordinatı (DOM etiketləri üçün) */
  const v3 = new T.Vector3();
  G.project = (x, y, z) => { v3.set(x, y, z).project(cam); const w = cv.clientWidth, h = cv.clientHeight; return { x: (v3.x + 1) / 2 * w, y: (1 - v3.y) / 2 * h, ok: v3.z < 1 && v3.z > -1 }; };
  /* Ekrana toxunuş → yer müstəvisində nöqtə */
  const rc = new T.Raycaster(), pl = new T.Plane(new T.Vector3(0, 1, 0), 0), hit = new T.Vector3();
  G.ground = (sx, sy) => { const r = cv.getBoundingClientRect(); rc.setFromCamera({ x: (sx - r.left) / r.width * 2 - 1, y: -((sy - r.top) / r.height) * 2 + 1 }, cam); return rc.ray.intersectPlane(pl, hit) ? { x: hit.x, z: hit.z } : null; };
})();
