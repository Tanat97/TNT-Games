/* BUTULKA — 3D səhnə: taxta masa, şüşə butulka, lampa işığı və kölgələr (three.js).
   WebGL işləmirsə, init() false qaytarır və oyun sadə 2D masa ilə davam edir. */
(function () {
  'use strict';
  const RAD = Math.PI / 180, RING = 4.12, S = window.Scene = { on: false, init, draw, resize, place: a => ({ x: 50 + 39.5 * Math.sin(a * RAD), y: 50 - 39.5 * Math.cos(a * RAD) }) };
  let T, ren, scene, cam, bottle, glow, wedge = [], last = '', dirty = true;

  /* Təsadüfi küy: taxtanın damarları üçün */
  const P = new Uint8Array(512); { let s = 7; for (let i = 0; i < 512; i++) { s = (s * 16807) % 2147483647; P[i] = s & 255; } }
  const h = (x, y) => P[(P[x & 255] + y) & 511] / 255, sm = t => t * t * (3 - 2 * t);
  const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = sm(x - i), v = sm(y - j); return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v; };
  function wood(N) {
    const c = document.createElement('canvas'), b = document.createElement('canvas'); c.width = c.height = b.width = b.height = N;
    const g = c.getContext('2d'), k = b.getContext('2d'), A = g.createImageData(N, N), B = k.createImageData(N, N), PL = 7;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const fy = y / N * PL, p = Math.floor(fy), e = Math.min(fy - p, 1 - fy + p), u = x / N, r = h(p * 13, 5), w = noise(u * 3 + r * 40, fy * 1.6 + p * 9);
      const ring = .5 + .5 * Math.sin((fy * 3.2 + w * 3.4 + noise(u * 7 + r * 20, fy * 4) * .5) * 6), fib = noise(u * 26 + p * 31, fy * 95), fine = noise(u * 70 + p * 7, fy * 230);
      const pore = fib > .74 ? (fib - .74) * 1.5 : 0; let t = .5 + .075 * (ring - .5) + .13 * (w - .5) + .085 * (fine - .5) + (r - .5) * .17 - pore * .55; const gap = Math.max(0, 1 - e * PL * N / PL / 2.6 / (N / 512)); t -= gap * .5; t = Math.max(.03, t);
      const i = (y * N + x) * 4; A.data[i] = 222 * t + 8; A.data[i + 1] = 152 * Math.pow(t, 1.15) + 4; A.data[i + 2] = 100 * Math.pow(t, 1.35) + 3; A.data[i + 3] = 255;
      const q = 175 + 40 * (fine - .5) + 25 * ring - pore * 260 - gap * 170; B.data[i] = B.data[i + 1] = B.data[i + 2] = q; B.data[i + 3] = 255;
    }
    g.putImageData(A, 0, 0); k.putImageData(B, 0, 0); return [c, b];
  }
  const tex = (c, srgb) => { const t = new T.CanvasTexture(c); if (srgb) t.encoding = T.sRGBEncoding; t.anisotropy = Math.min(8, ren.capabilities.getMaxAnisotropy()); return t; };
  /* Masanın döşəməyə saldığı yumşaq kölgə */
  function soft() { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), r = g.createRadialGradient(128, 128, 40, 128, 128, 126); r.addColorStop(0, '#020a0e'); r.addColorStop(.42, '#020a0ee0'); r.addColorStop(.68, '#020a0e78'); r.addColorStop(.86, '#020a0e20'); r.addColorStop(1, '#020a0e00'); g.fillStyle = r; g.fillRect(0, 0, 256, 256); return c; }
  function label() {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d'); g.fillStyle = '#efe4c9'; g.fillRect(0, 0, 1024, 512);
    for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(110,80,40,${Math.random() * .07})`; g.fillRect(Math.random() * 1024, Math.random() * 512, 1 + Math.random() * 5, 1); }
    g.fillStyle = '#a5281f'; g.fillRect(0, 26, 1024, 40); g.fillRect(0, 446, 1024, 40); g.fillStyle = '#b98a35'; g.fillRect(0, 76, 1024, 7); g.fillRect(0, 429, 1024, 7);
    for (const x of [256, 768]) { g.fillStyle = '#17323d'; g.textAlign = 'center'; g.font = '900 150px "Sofia Sans",Arial,sans-serif'; g.fillText('TNT', x, 268); g.fillStyle = '#a5281f'; g.font = '800 58px "Sofia Sans",Arial,sans-serif'; g.fillText('BUTULKA', x, 348); g.fillStyle = '#b98a35'; g.fillRect(x - 130, 376, 260, 5); }
    return c;
  }
  /* Şüşədə əks olunan otaq: tünd divarlar, lampa və pəncərə */
  function room() {
    const s = new T.Scene(), box = (w, hh, d, x, y, z, c, k) => { const m = new T.Mesh(new T.BoxGeometry(w, hh, d), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k || 1), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
    s.add(new T.Mesh(new T.SphereGeometry(30, 24, 16), new T.MeshBasicMaterial({ color: '#1b2a30', side: T.BackSide })));
    box(9, 6, .1, -9, 13, 5, '#ffe2b8', 9); box(3, 12, .1, 16, 9, -3, '#b9dcf0', 5); box(12, 1.200, .1, 0, 9, -17, '#ffd9a0', 4); box(26, 8, .1, 0, -14, 0, '#6b3f1e', .7);
    const pm = new T.PMREMGenerator(ren), e = pm.fromScene(s, .025).texture; pm.dispose(); return e;
  }
  function init(cv) {
    T = window.THREE; if (!T) return false;
    try { ren = new T.WebGLRenderer({ canvas: cv, alpha: true, antialias: true, powerPreference: 'high-performance' }); } catch (e) { return false; }
    ren.outputEncoding = T.sRGBEncoding; ren.toneMapping = T.ACESFilmicToneMapping; ren.toneMappingExposure = 1.080; ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFShadowMap;
    scene = new T.Scene(); scene.environment = room();
    cam = new T.PerspectiveCamera(28, 1, 5, 60); const d = 21.4, tilt = 24 * RAD; cam.position.set(0, d * Math.cos(tilt), d * Math.sin(tilt)); cam.lookAt(0, 0, 0); cam.updateMatrixWorld();
    scene.add(new T.HemisphereLight('#cfe6f0', '#3a2414', .28));
    const sun = new T.SpotLight('#ffdcae', 1.700, 0, .5, .75, 0); sun.position.set(-5, 12, 3.500); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 5; sun.shadow.bias = -.0004; sun.shadow.normalBias = .02; sun.shadow.camera.near = 6; sun.shadow.camera.far = 24; scene.add(sun, sun.target);
    const [wc, wb] = wood(innerWidth < 700 ? 768 : 1024), map = tex(wc, true), bump = tex(wb), top = new T.MeshStandardMaterial({ map, bumpMap: bump, bumpScale: .012, roughnessMap: bump, roughness: .72, envMapIntensity: .55 });
    /* Masa: üst taxta, yumru kənar, ayaq */
    const R = 3, disc = new T.Mesh(new T.CircleGeometry(R - .1, 96), top); disc.rotation.x = -Math.PI / 2; disc.receiveShadow = true; scene.add(disc);
    const v = (x, y) => new T.Vector2(x, y), edge = new T.MeshStandardMaterial({ map: map.clone(), color: '#a8754e', roughness: .38, envMapIntensity: .8 }); edge.map.needsUpdate = true; edge.map.wrapS = edge.map.wrapT = T.RepeatWrapping; edge.map.repeat.set(7, .12);
    const rim = new T.Mesh(new T.LatheGeometry([v(R - .11, -.01), v(R - .1, .012), v(R - .06, .035), v(R, .05), v(R + .07, .04), v(R + .125, 0), v(R + .14, -.06), v(R + .12, -.14), v(R + .05, -.2), v(R - .1, -.23), v(R - .5, -.24)], 128), edge); rim.receiveShadow = true; scene.add(rim);
    const under = new T.Mesh(new T.CylinderGeometry(R, R, .1, 64), edge); under.position.y = -.16; scene.add(under);
    const floor = new T.Mesh(new T.PlaneGeometry(9.600, 9.600), new T.MeshBasicMaterial({ map: tex(soft()), transparent: true, opacity: .85, depthWrite: false, toneMapped: false })); floor.rotation.x = -Math.PI / 2; floor.position.set(.38, -1.500, -.1); scene.add(floor);
    /* Seçilənlərin istiqaməti: mərkəzdən kənara güclənən işıq */
    const gr = document.createElement('canvas'); gr.width = gr.height = 256; const g = gr.getContext('2d'), rg = g.createRadialGradient(128, 128, 20, 128, 128, 126); rg.addColorStop(0, '#0000'); rg.addColorStop(.75, '#ffffffb0'); rg.addColorStop(1, '#fff'); g.fillStyle = rg; g.fillRect(0, 0, 256, 256); const wt = tex(gr);
    wedge = ['#1da2ee', '#ff3b22'].map((c, i) => { const m = new T.Mesh(new T.BufferGeometry(), new T.MeshBasicMaterial({ color: c, map: wt, transparent: true, opacity: .8, depthWrite: false, toneMapped: false })); m.rotation.x = -Math.PI / 2; m.position.y = .004 + i * .001; m.visible = false; scene.add(m); return m; });
    /* Butulka: ağzı -z istiqamətinə baxır */
    bottle = new T.Group(); const inn = new T.Group(); inn.rotation.x = -Math.PI / 2; inn.position.y = .56; bottle.add(inn); scene.add(bottle);
    const prof = [[0, -1.780], [.22, -1.800], [.34, -1.880], [.44, -1.900], [.515, -1.860], [.55, -1.760], [.555, -1.600], [.545, -1.400], [.55, -1.200], [.555, .05], [.55, .25], [.525, .42], [.47, .6], [.39, .78], [.3, .95], [.235, 1.120], [.2, 1.300], [.185, 1.500], [.18, 1.640], [.185, 1.660], [.235, 1.680], [.24, 1.740], [.225, 1.780], [.2, 1.800], [.2, 1.880]];
    const curve = new T.SplineCurve(prof.map(p => v(p[0], p[1]))).getPoints(110).map(p => v(Math.max(0, p.x), p.y));
    const glass = new T.MeshPhysicalMaterial({ color: '#4fce8a', roughness: .06, metalness: 0, transmission: .96, thickness: .85, ior: 1.480, attenuationColor: new T.Color('#0a8a48'), attenuationDistance: .42, envMapIntensity: 1.500, clearcoat: 1, clearcoatRoughness: .04, specularIntensity: 1 });
    const body = new T.Mesh(new T.LatheGeometry(curve, 72), glass); body.castShadow = true; inn.add(body);
    const lb = tex(label(), true), lab = new T.Mesh(new T.CylinderGeometry(.562, .562, 1.050, 72, 1, true), new T.MeshStandardMaterial({ map: lb, roughness: .7, envMapIntensity: .5 })); lab.position.y = -.62; lab.rotation.y = -Math.PI / 2; lab.receiveShadow = true; inn.add(lab);
    const pts = []; for (let i = 0; i < 84; i++) { const a = i / 84 * 2 * Math.PI, r = i % 4 < 2 ? .285 : .262; pts.push(v(r * Math.cos(a), r * Math.sin(a))); }
    const cap = new T.Mesh(new T.ExtrudeGeometry(new T.Shape(pts), { depth: .13, bevelEnabled: true, bevelThickness: .035, bevelSize: .03, bevelSegments: 3 }), new T.MeshStandardMaterial({ color: '#d9a531', metalness: 1, roughness: .27, envMapIntensity: 1.500 })); cap.rotation.x = -Math.PI / 2; cap.position.y = 1.770; cap.castShadow = true; inn.add(cap);
    /* Şüşədən keçən işığın masaya saldığı yaşıl parıltı */
    const gc = document.createElement('canvas'); gc.width = 64; gc.height = 128; const q = gc.getContext('2d'); q.scale(1, 2); const gg = q.createRadialGradient(32, 32, 1, 32, 32, 31); gg.addColorStop(0, '#5dffae'); gg.addColorStop(.45, '#1f8a55'); gg.addColorStop(1, '#000'); q.fillStyle = gg; q.fillRect(0, 0, 64, 64);
    glow = new T.Mesh(new T.PlaneGeometry(1.300, 3.300), new T.MeshBasicMaterial({ map: tex(gc, true), blending: T.AdditiveBlending, transparent: true, opacity: .3, depthWrite: false })); glow.rotation.order = 'YXZ'; glow.rotation.x = -Math.PI / 2; glow.position.set(.32, .008, -.12); scene.add(glow);
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); }); cv.addEventListener('webglcontextrestored', () => { dirty = true; });
    if (document.fonts && document.fonts.ready) document.fonts.load('900 150px "Sofia Sans"').then(() => { lb.image = label(); lb.needsUpdate = true; dirty = true; }).catch(() => {});
    S.on = true; const u = new T.Vector3(); S.place = a => { u.set(RING * Math.sin(a * RAD), 0, -RING * Math.cos(a * RAD)).project(cam); return { x: 50 + u.x * 50, y: 50 - u.y * 50 }; };
    return true;
  }
  function resize(px) { if (!S.on || !px) return; ren.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); ren.setSize(px, px, false); dirty = true; }
  /* a: butulkanın bucağı, sec: [soruşanın bucağı, cavab verənin bucağı, yarım en] və ya null */
  function draw(a, sec) {
    if (!S.on) return; const k = a.toFixed(2) + '|' + (sec ? sec.map(x => x.toFixed(1)).join() : ''); if (k === last && !dirty) return; last = k; dirty = false;
    bottle.rotation.y = glow.rotation.y = -a * RAD;
    wedge.forEach((m, i) => { m.visible = !!sec; if (!sec) return; if (m.w !== sec[2]) { m.w = sec[2]; m.geometry.dispose(); m.geometry = new T.CircleGeometry(2.880, 40, (90 - sec[2]) * RAD, 2 * sec[2] * RAD); } m.rotation.z = -sec[i] * RAD; });
    ren.render(scene, cam);
  }
})();
