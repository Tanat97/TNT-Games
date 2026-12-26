/* ADİ ADAM — insanlar: hər bədən hissəsi bir çağırışla çəkilir (instancing), pozalar sümük-sümük hesablanır */
(function () {
  'use strict';
  const T = window.THREE, { AN, rng, lin } = A, M4 = T.Matrix4, V3 = T.Vector3, PI = Math.PI, bev = (...a) => { const g = A.bev(...a); return g.index ? g.toNonIndexed() : g; };
  const W = new T.Color(1, 1, 1), W2 = k => new T.Color(k, k, k), lathe = (p, n, sz) => { const g = new T.LatheGeometry(p.map(q => new T.Vector2(q[0], q[1])), n).toNonIndexed(); g.scale(1, 1, sz || 1); return g; };
  const sph = (r, x, y, z, sx, sy, sz, n) => { const g = new T.SphereGeometry(r, n || 14, (n || 14) * .7 | 0).toNonIndexed(); g.scale(sx || 1, sy || 1, sz || 1); g.translate(x || 0, y || 0, z || 0); return g; };
  /* yuxarıdan aşağı uzanan ətraf */
  const limb = (r0, r1, L, n) => lathe([[.001, -L - r1 * .8], [r1 * .7, -L - r1 * .5], [r1, -L], [(r0 + r1) / 2 * 1.02, -L * .5], [r0, 0], [r0 * .75, r0 * .6], [.001, r0 * .9]], n || 10);
  const m = (...L) => A.merge(L.map(x => Array.isArray(x) ? x : [x, W])), dark = lin('#1a1416');
  const G = {
    torso: () => m(lathe([[.001, -.07], [.166, -.065], [.174, 0], [.168, .08], [.156, .2], [.178, .34], [.197, .44], [.16, .52], [.07, .56], [.001, .57]], 18, .66)),
    coat: () => m(lathe([[.27, -.34], [.235, -.2], [.175, 0], [.16, .18], [.178, .34], [.19, .44], [.155, .525], [.07, .565], [.001, .57]], 18, .7), [new T.BoxGeometry(.014, .8, .02).toNonIndexed().translate(0, .1, .135), W2(.55)]),
    hips: () => m(lathe([[.001, -.12], [.12, -.1], [.152, -.02], [.14, .04], [.001, .05]], 16, .7)),
    skirt: () => m(lathe([[.275, -.4], [.23, -.2], [.16, 0], [.14, .05], [.001, .08]], 18, .95)),
    head: () => m(lathe([[.001, -.13], [.052, -.12], [.05, -.02], [.001, 0]], 10), sph(.125, 0, .11, .005, .92, 1.1, .98, 18), sph(.024, 0, .095, .128, .85, 1.1, 1, 8), sph(.03, -.117, .1, 0, .5, 1, .8, 8), sph(.03, .117, .1, 0, .5, 1, .8, 8)),
    face: () => { const L = []; for (const s of [-1, 1]) { L.push([sph(.017, s * .045, .125, .114, .8, 1.15, .5, 8), dark]); const b = new T.BoxGeometry(.044, .009, .012).toNonIndexed(); b.rotateZ(-s * .12); b.translate(s * .046, .158, .113); L.push([b, dark]); } const q = new T.TorusGeometry(.026, .0055, 5, 10, PI).toNonIndexed(); q.rotateZ(PI); q.scale(1, .5, 1); q.translate(0, .058, .118); L.push([q, lin('#7a2f2a')]); return A.merge(L); },
    h0: () => m(sph(.133, 0, .135, -.012, .96, 1.02, 1.02, 18), bev(.2, .05, .09, .022).translate(0, .218, .075)), // qısa
    h1: () => { const g = sph(.142, 0, .12, -.02, 1, 1.1, 1, 18), p = g.attributes.position; for (let i = 0; i < p.count; i++) { if (p.getY(i) < .1) p.setY(i, p.getY(i) - .1); if (p.getZ(i) > .055 && p.getY(i) < .175) p.setZ(i, .045); } return m(g); }, // uzun
    h2: () => m(sph(.134, 0, .137, -.014, .96, 1.02, 1.02, 16), sph(.06, 0, .25, -.09, 1, 1, 1, 12)), // topa
    h3: () => m(sph(.13, 0, .1, -.03, .98, .8, .92, 14)), // keçəl
    cap: () => m(lathe([[.136, .14], [.137, .19], [.115, .25], [.05, .275], [.001, .278]], 18), bev(.19, .018, .13, .008).translate(0, .15, .165)),
    beanie: () => m(lathe([[.142, .115], [.146, .15], [.14, .2], [.11, .27], [.04, .31], [.001, .312]], 16), sph(.032, 0, .325, 0)),
    glas: () => { const L = []; for (const s of [-1, 1]) { const g = new T.TorusGeometry(.03, .006, 5, 14).toNonIndexed(); g.translate(s * .047, .122, .128); L.push(g, new T.BoxGeometry(.006, .008, .12).toNonIndexed().translate(s * .108, .126, .065)); } L.push(new T.BoxGeometry(.036, .007, .007).toNonIndexed().translate(0, .124, .13)); return m(...L); },
    phones: () => { const g = new T.TorusGeometry(.142, .011, 6, 18, PI).toNonIndexed(); g.translate(0, .12, 0); return m(g, sph(.045, -.135, .11, 0, .5, 1, 1, 10), sph(.045, .135, .11, 0, .5, 1, 1, 10)); },
    uarm: () => m(limb(.062, .048, .25)), farm: () => m(limb(.047, .036, .22)), hand: () => m(sph(.042, 0, -.04, .005, .75, 1.25, .95, 10)),
    thigh: () => m(limb(.088, .064, .4)), shin: () => m(limb(.063, .046, .36)), shoe: () => { const g = bev(.1, .085, .25, .035); g.translate(0, -.035, .05); return m(g, [new T.BoxGeometry(.1, .022, .24).toNonIndexed().translate(0, -.075, .05), W2(.35)]); },
    suit: () => { const v = new T.BufferGeometry(); const P = [-.055, .52, .105, .055, .52, .105, 0, .27, .121]; v.setAttribute('position', new T.BufferAttribute(new Float32Array([...P.slice(0, 3), ...P.slice(6), ...P.slice(3, 6)]), 3)); v.setAttribute('normal', new T.BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1]), 3)); v.translate(0, 0, .012); return A.merge([[v, W], [bev(.034, .2, .012, .005).translate(0, .4, .13), lin('#a02a2a')], [bev(.044, .035, .02, .006).translate(0, .505, .118), lin('#a02a2a')]]); },
    scarf: () => { const g = new T.TorusGeometry(.085, .036, 8, 18).toNonIndexed(); g.rotateX(PI / 2); g.translate(0, .545, .01); return m(g, bev(.07, .26, .03, .012).translate(.05, .4, .135)); },
    pack: () => m(bev(.29, .38, .15, .055).translate(0, .3, -.2), [bev(.22, .15, .05, .025).translate(0, .21, -.29), W2(.72)], [bev(.035, .36, .02, .008).translate(-.1, .33, .125), W2(.6)], [bev(.035, .36, .02, .008).translate(.1, .33, .125), W2(.6)]),
    sbag: () => { const s = bev(.03, .62, .012, .005); s.rotateZ(.52); s.translate(.02, .27, .136); return m(bev(.09, .2, .26, .035).translate(-.22, -.06, 0), [s, W2(.75)]); },
    vest: () => m([lathe([[.178, -.03], [.18, .1], [.166, .2], [.186, .34], [.196, .44], [.15, .535]], 18, .72), W], [lathe([[.186, .1], [.182, .15]], 18, .73), lin('#f4f6d8')], [lathe([[.185, .3], [.193, .35]], 18, .73), lin('#f4f6d8')]),
    paper: () => { const L = []; for (const s of [-1, 1]) { const g = new T.BoxGeometry(.2, .3, .006).toNonIndexed(); g.translate(s * .1, 0, 0); g.rotateY(s * .3); L.push([g, W]); for (let i = 0; i < 4; i++) { const q = new T.BoxGeometry(.15, .012, .012).toNonIndexed(); q.translate(s * .1, .09 - i * .05, 0); q.rotateY(s * .3); L.push([q, W2(.35)]); } } return A.merge(L); },
    phone: () => m([bev(.07, .135, .012, .005), lin('#15181d')], [new T.BoxGeometry(.058, .115, .004).toNonIndexed().translate(0, 0, .007), lin('#9fdcff')]),
    cup: () => m([new T.CylinderGeometry(.036, .028, .1, 12).toNonIndexed(), W], [new T.CylinderGeometry(.038, .038, .012, 12).toNonIndexed().translate(0, .052, 0), W2(.3)]),
    gun: () => m([bev(.035, .06, .24, .012).translate(0, .03, .07), lin('#ff7a1a')], [bev(.032, .11, .05, .012).translate(0, -.03, -.01), lin('#22262c')], [sph(.045, 0, .09, .04, 1, 1, 1.1, 10), lin('#38d0ff')], [new T.CylinderGeometry(.012, .012, .06, 8).rotateX(PI / 2).toNonIndexed().translate(0, .035, .2), lin('#22262c')])
  };
  const SK = ['#f0c8a4', '#e2ad84', '#c98f66', '#a56f48', '#f5d5b8', '#d9a07a'], HR = ['#1d1614', '#2c1c14', '#4a2d1b', '#7a4a26', '#a8743c', '#6d6a68', '#2a2320', '#8c3b22'], TOP = ['#c8483a', '#2f6fa8', '#3c8a63', '#e0a93a', '#6b4b8a', '#d9d4c8', '#39424e', '#d9825a', '#5f9ea0', '#8a3b52', '#e8e4da', '#4d6b3f', '#b85c8a', '#2c4a7a', '#c9b28a'], BOT = ['#2a3345', '#39424e', '#4a3b30', '#22252b', '#5a6472', '#3b4d6b', '#6e6152', '#2d3a34'], SHO = ['#1d1a18', '#f0ede6', '#5b3a24', '#a03a30', '#33373f'];
  const POS = { stand: [0, 0, 0, 0, 0, .06, .1, -.14, .06, .1, -.14, 0, .03, 0, .03] };
  /* poza: [çanaq hündürlüyü, əyilmə, dönmə, baş əyilmə, baş dönmə, sol qol x, z, dirsək, sağ qol x, z, dirsək, sol bud, diz, sağ bud, diz] */
  function pose(an, t, ph, sd) {
    const s = Math.sin, b = s(t * 1.7 + sd) * .012, S = [-.44, .06, 0, .05, 0, -.42, .06, -.75, -.42, .06, -.75, -1.5, 1.5, -1.5, 1.5];
    switch (an) {
      case AN.walk: { const q = s(ph), c = Math.cos(ph); return [Math.abs(c) * .028 - .02, .035, q * .07, 0, -q * .05, q * .52, .09, -.3 - Math.max(0, -q) * .25, -q * .52, .09, -.3 - Math.max(0, q) * .25, -q * .5, .1 + Math.max(0, c) * .75, q * .5, .1 + Math.max(0, -c) * .75]; }
      case AN.run: { const q = s(ph), c = Math.cos(ph); return [Math.abs(c) * .07 - .05, .2, q * .14, -.12, -q * .08, q * .95, .14, -1.45, -q * .95, .14, -1.45, -.2 - q * .85, .35 + Math.max(0, c) * 1.25, -.2 + q * .85, .35 + Math.max(0, -c) * 1.25]; }
      case AN.sit: return S.map((v, i) => i === 4 ? s(t * .5 + sd) * .35 : i === 3 ? .04 + b * 3 : v);
      case AN.sitread: return [-.44, .02, 0, .3, s(t * .35 + sd) * .08, -.85, -.12, -1.05, -.85, -.12, -1.05, -1.5, 1.5, -1.5, 1.5];
      case AN.sitdrink: { const k = Math.max(0, s(t * .9 + sd)); return [-.44, .06, 0, .05 - k * .2, .1, -.45, .1, -.8, -.55 - k * .6, .02, -1.1 - k * .8, -1.5, 1.5, -1.5, 1.5]; }
      case AN.type: return [-.44, .12, 0, .06, s(t * .4 + sd) * .1, -.78 + s(t * 13) * .025, -.06, -.85, -.78 + s(t * 15 + 1) * .025, -.06, -.85, -1.5, 1.5, -1.5, 1.5];
      case AN.read: return [0, 0, 0, .28, 0, -.75, -.12, -1.15, -.75, -.12, -1.15, 0, .03, 0, .03];
      case AN.phone: return [0, .03, 0, .38, 0, .05, .1, -.18, -.62, -.16, -1.55, 0, .04, .06, .1];
      case AN.call: return [0, 0, s(t * .4 + sd) * .1, .02, .16, .06, .1, -.2, -.72, .28, -2.35, -.05, .06, .06, .08];
      case AN.use: { const k = s(t * 3.1 + sd); return [0, .1, 0, .16, 0, -.75 + k * .14, 0, -.75, -.92 - k * .2, -.05, -.55, .02, .04, -.04, .06]; }
      case AN.drink: { const k = .5 + .5 * s(t * 1.3 + sd); return [0, -.02 * k, 0, .1 - .3 * k, 0, .05, .1, -.18, -.5 - k * .65, .02, -1.2 - k * .8, 0, .03, 0, .03]; }
      case AN.lean: return [-.03, -.09, 0, .12, s(t * .45 + sd) * .4, -.42, -.42, -1.45, -.42, -.42, -1.45, -.14, .1, -.55, 1.15];
      case AN.talk: { const k = s(t * 2.3 + sd), q = s(t * 1.45 + sd * 2); return [0, .02, k * .06, q * .07, q * .12, -.3 + k * .2, .12, -1.05 + q * .3, -.35 - q * .25, .14, -1.1 - k * .35, 0, .04, .02, .05]; }
      case AN.look: return [0, -.02, 0, -.12, s(t * .8 + sd) * .1, .05, .09, -.2, .05, .09, -.2, 0, .03, 0, .03];
      case AN.grab: return [-.36, .85, 0, -.2, 0, -1.3, .02, -.25, -1.5, -.02, -.2, -1.05, 1.25, -.5, 1.2];
      case AN.reach: return [-.04, .22, .2, .1, 0, .12, .1, -.3, -1.05, .02, -.4, -.2, .2, .14, .12];
      case AN.aim: return [-.02, .04, .1, 0, -.1, -1.35, -.42, -.25, -1.5, -.1, -.06, -.16, .12, .16, .1];
      default: { const P = POS.stand.slice(); P[0] = b * .4; P[4] = s(t * .37 + sd) * .3 * (s(t * .13 + sd * 3) > 0 ? 1 : .1); P[2] = s(t * .21 + sd) * .04; return P; }
    }
  }
  A.Crowd = class {
    constructor(scene, n, seed, guards, hi) {
      this.n = n; this.I = {}; this.L = []; const r = rng(seed), P = a => a[Math.floor(r() * a.length)], K = c => lin(c), mt = new T.MeshStandardMaterial({ roughness: .78, vertexColors: true, envMapIntensity: .5 }); this.g = new T.Group(); scene.add(this.g);
      const add = (k, k2, cap) => { const q = new T.InstancedMesh(G[k](), mt, cap || n); q.frustumCulled = false; q.castShadow = !/face|glas/.test(k); q.receiveShadow = hi; q.instanceMatrix.setUsage(T.DynamicDrawUsage); const c = new T.Color(1, 1, 1); for (let i = 0; i < (cap || n); i++) q.setColorAt(i, c); q.instanceColor.setUsage(T.DynamicDrawUsage); q.count = 0; this.I[k2 || k] = q; this.g.add(q); };
      Object.keys(G).forEach(k => add(k, k, /uarm|farm|hand|thigh|shin|shoe/.test(k) ? n * 2 : n));
      for (let i = 0; i < n; i++) {
        const f = r() < .48, gd = guards.includes(i), coat = !gd && r() < .22, skirt = f && !coat && r() < .35, top = K(P(TOP)), hair = f ? P(['h1', 'h1', 'h2', 'h0']) : P(['h0', 'h0', 'h0', 'h3']), hat = r() < .2 ? P(['cap', 'beanie']) : null;
        const o = { h: f ? .93 + r() * .08 : .98 + r() * .09, w: f ? .92 : 1.04, skin: K(P(SK)), hair, hc: K(P(HR)), top, bot: K(P(BOT)), sho: K(P(SHO)), slv: coat || r() < .72, coat, skirt, hat, hatc: K(P(TOP)), glas: r() < .22, phones: !hat && r() < .1, acc: gd ? 'vest' : r() < .2 ? 'pack' : r() < .28 ? 'sbag' : !f && !coat && r() < .4 ? 'suit' : r() < .22 ? 'scarf' : null, ac: K(P(TOP)), sd: r() * 9 };
        if (gd) { o.ac = K('#ff7a12'); o.top = K('#24344d'); o.bot = K('#1d2430'); o.hat = 'cap'; o.hatc = K('#1b2536'); o.phones = false; o.slv = true; } if (o.acc === 'suit') { o.slv = true; o.top = K(P(['#2a3345', '#3a3f47', '#4a3b30', '#22252b'])); o.ac = W; }
        this.L.push(Object.assign(o, { x: 0, y: 0, z: 0, yaw: 0, an: 0, ph: r() * 6, p: POS.stand.slice(), fall: 0, vis: false, mark: 0, sp: 0 }));
      }
      const bl = A.canvas(64, 64, (x, w) => { const g = x.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); g.addColorStop(0, 'rgba(0,0,0,.6)'); g.addColorStop(.55, 'rgba(0,0,0,.26)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, w, w); }), pg = new T.PlaneGeometry(.95, .8); pg.rotateX(-PI / 2); this.blob = new T.InstancedMesh(pg, new T.MeshBasicMaterial({ map: bl, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }), n); this.blob.frustumCulled = false; this.blob.renderOrder = 2; this.g.add(this.blob);
      const sg = A.merge([sph(.09, .03, .4, .13, 1, 1, .3), sph(.05, -.08, .33, .13, 1, 1, .3), sph(.045, .1, .27, .125, 1, 1, .3), sph(.06, -.04, .5, .11, 1, 1, .3), sph(.03, .02, .19, .12, 1, 1.6, .3)].map(g => [g, W])); this.splat = new T.InstancedMesh(sg, new T.MeshStandardMaterial({ color: lin('#ff2f8a'), roughness: .25 }), n); this.splat.frustumCulled = false; this.g.add(this.splat);
    }
    /* L[i]-də x, z, yaw, an, mark verilir; burada yumşaldılıb çəkilir */
    draw(dt, t, hide) {
      const I = this.I, C = {}; for (const k in I) C[k] = 0; let nb = 0, ns = 0; const R = Crowd_R, m1 = R[0], m2 = R[1], m3 = R[2], m4 = R[3], q = R[4], set = (k, mx, c) => { const i = C[k]++; I[k].setMatrixAt(i, mx); I[k].instanceColor.setXYZ(i, c.r, c.g, c.b); };
      const loc = (o, a, x, y, z, rx, ry, rz) => { q.makeRotationFromEuler(E.set(rx || 0, ry || 0, rz || 0, 'YXZ')); q.elements[12] = x; q.elements[13] = y; q.elements[14] = z; return o.multiplyMatrices(a, q); };
      for (let i = 0; i < this.n; i++) {
        const o = this.L[i]; if (o.an === AN.hide || i === hide) { o.vis = false; continue; } const mv = o.an === AN.walk || o.an === AN.run; if (mv) o.ph += dt * (o.an === AN.run ? 10.6 : 6.4); const tg = pose(o.an, t, o.ph, o.sd), k = o.vis ? 1 - Math.exp(-dt * (mv ? 16 : 9)) : 1; o.vis = true; for (let j = 0; j < 15; j++) o.p[j] += (tg[j] - o.p[j]) * k; o.fall += ((o.an === AN.fall ? 1 : 0) - o.fall) * (1 - Math.exp(-dt * 7)); const p = o.p;
        m1.makeRotationY(o.yaw); m1.scale(V.set(o.h * o.w, o.h, o.h * o.w)); m1.setPosition(o.x, 0, o.z); if (o.fall > .01) { q.makeRotationX(-1.52 * o.fall); q.elements[13] = .14 * o.fall; m1.multiply(q); }
        q.makeRotationY(o.yaw); q.setPosition(o.x, .018, o.z); this.blob.setMatrixAt(nb++, q);
        const hy = .9 + p[0]; loc(m2, m1, 0, hy, 0, 0, p[2] * .4, 0); set(o.skirt ? 'skirt' : 'hips', m2, o.skirt ? o.ac : o.bot);
        for (const s of [1, -1]) { const l = s > 0; loc(m3, m1, s * .088, hy - .03, 0, l ? p[11] : p[13], 0, s * .025); set('thigh', m3, o.skirt ? o.skin : o.bot); loc(m4, m3, 0, -.41, 0, l ? p[12] : p[14]); set('shin', m4, o.skirt ? o.skin : o.bot); loc(m3, m4, 0, -.39, 0, l ? -(p[11] + p[12]) * .55 : -(p[13] + p[14]) * .55); set('shoe', m3, o.sho); }
        loc(m2, m1, 0, hy + .02, 0, p[1], p[2], 0); set(o.coat ? 'coat' : 'torso', m2, o.top); if (o.acc) set(o.acc, m2, o.ac); if (o.mark) this.splat.setMatrixAt(ns++, m2);
        loc(m3, m2, 0, .66, .01, p[3] - p[1] * .6, p[4], 0); set('head', m3, o.skin); set('face', m3, W); if (o.hat) set(o.hat, m3, o.hatc); if (!o.hat || o.hair === 'h1') set(o.hair, m3, o.hc); if (o.glas) set('glas', m3, dark); if (o.phones) set('phones', m3, o.ac);
        for (const s of [1, -1]) { const l = s > 0; loc(m3, m2, s * .2, .45, 0, l ? p[5] : p[8], 0, s * (l ? p[6] : p[9])); set('uarm', m3, o.top); loc(m4, m3, 0, -.26, 0, l ? p[7] : p[10]); set('farm', m4, o.slv ? o.top : o.skin); loc(m3, m4, 0, -.24, 0); set('hand', m3, o.skin);
          if (!l) { if (o.an === AN.phone) { loc(m4, m3, 0, -.09, .03, -2.5, 0, 0); q.makeRotationX(PI); set('phone', m4, W); } else if (o.an === AN.call) { loc(m4, m3, .02, -.06, .02, .3, 1.4, 0); set('phone', m4, W); } else if (o.an === AN.drink || o.an === AN.sitdrink) { loc(m4, m3, 0, -.07, .045, 1.5, 0, 0); set('cup', m4, o.ac); } else if (o.an === AN.aim) { loc(m4, m3, 0, -.08, 0, 1.52, 0, 0); set('gun', m4, W); } } }
        if (o.an === AN.sitread || o.an === AN.read) { loc(m3, m2, 0, .32, .4, -.35 + PI, 0, PI); set('paper', m3, W); }
      }
      for (const k in I) { I[k].count = C[k]; I[k].instanceMatrix.needsUpdate = true; I[k].instanceColor.needsUpdate = true; I[k].visible = C[k] > 0; } this.blob.count = nb; this.blob.instanceMatrix.needsUpdate = true; this.splat.count = ns; this.splat.visible = ns > 0; this.splat.instanceMatrix.needsUpdate = true;
    }
    free(scene) { scene.remove(this.g); this.g.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.dispose) o.dispose(); }); }
  };
  const Crowd_R = [new M4(), new M4(), new M4(), new M4(), new M4()], E = new T.Euler(), V = new V3();
})();
