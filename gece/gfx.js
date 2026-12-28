/* MUZEYDƏ GECƏ — render: işıqlar, fakturalar, həndəsə qurucusu, köhnə kamera effekti */
(function () {
  'use strict';
  const T = window.THREE, Y = window.MZ, { clamp } = Y;
  const phone = matchMedia('(pointer:coarse)').matches || innerWidth < 700;
  const G = Y.G = { phone, q: phone ? 1 : 2, time: 0, scale: 1, bright: 1, fx: { danger: 0, glitch: 0, flash: 0, fade: 0, hide: 0, down: 0 } };
  try { const q = localStorage.getItem('gece-q'); if (q !== null) G.q = clamp(+q | 0, 0, 2); const b = +localStorage.getItem('gece-br'); if (b) G.bright = clamp(b, .6, 2); } catch (e) { /* blocked */ }

  /* ---------- rənglər və materiallar ---------- */
  const cc = {}; const col = G.col = c => cc[c] || (cc[c] = new T.Color(c).convertSRGBToLinear());
  const mats = {};
  G.mat = (k, o) => mats[k] || (mats[k] = (() => { const p = Object.assign({ vertexColors: true }, o || {}); const r = p.roughness == null ? .85 : p.roughness; if (phone) { delete p.roughness; delete p.metalness; const s = clamp((1 - r) * .11, 0, .09); p.specular = new T.Color(s, s, s); p.shininess = 8 + (1 - r) * 70; return new T.MeshPhongMaterial(p); } return new T.MeshStandardMaterial(p); })());
  G.glow = (c, i) => new T.MeshBasicMaterial({ color: col(c).clone().multiplyScalar(i || 1) });

  /* ---------- kətan fakturaları ---------- */
  let sd = 7; const rnd = G.rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; }; G.seed = s => { sd = (s * 7919 + 13) % 2147483647 || 7; };
  G.canvas = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };
  G.tex = (c, rep) => { const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = phone ? 2 : 8; if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; } return t; };
  function noise(x, w, h, n, a, lo, hi) { for (let i = 0; i < n; i++) { const v = rnd() > .5 ? hi : lo; x.fillStyle = `rgba(${v},${v},${v},${rnd() * a})`; const s = 1 + rnd() * 3; x.fillRect(rnd() * w, rnd() * h, s, s); } }
  function stain(x, w, h, n, c, a) { for (let i = 0; i < n; i++) { const px = rnd() * w, py = rnd() * h, r = 20 + rnd() * 90, g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, `rgba(${c},${a * rnd()})`); g.addColorStop(1, `rgba(${c},0)`); x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2); } }
  const S = 512, TX = {
    tile(x) { for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const d = (i + j) & 1; x.fillStyle = d ? '#3a3b3c' : '#a39c8c'; x.fillRect(i * 128, j * 128, 128, 128); x.save(); x.beginPath(); x.rect(i * 128, j * 128, 128, 128); x.clip(); x.strokeStyle = d ? '#77777733' : '#5f584a44'; for (let k = 0; k < 5; k++) { x.lineWidth = 1 + rnd() * 2; x.beginPath(); let px = i * 128 + rnd() * 128, py = j * 128; x.moveTo(px, py); for (let s = 0; s < 6; s++) { px += (rnd() - .5) * 60; py += 24; x.lineTo(px, py); } x.stroke(); } x.restore(); x.strokeStyle = '#17181899'; x.lineWidth = 3; x.strokeRect(i * 128, j * 128, 128, 128); } noise(x, S, S, 3500, .12, 0, 255); stain(x, S, S, 12, '20,18,14', .35); },
    wood(x) { for (let i = 0; i < 8; i++) for (let j = -1; j < 3; j++) { const o = (i % 3) * 90, b = 70 + rnd() * 34; x.fillStyle = `rgb(${b},${b * .62 | 0},${b * .38 | 0})`; x.fillRect(i * 64, j * 200 + o, 64, 200); x.strokeStyle = '#1d110999'; x.lineWidth = 2; x.strokeRect(i * 64, j * 200 + o, 64, 200); for (let k = 0; k < 6; k++) { x.strokeStyle = `rgba(25,14,6,${.1 + rnd() * .2})`; x.lineWidth = 1; const p = i * 64 + 6 + rnd() * 52; x.beginPath(); x.moveTo(p, j * 200 + o); x.bezierCurveTo(p + 6, j * 200 + o + 60, p - 6, j * 200 + o + 130, p + 3, j * 200 + o + 200); x.stroke(); } } noise(x, S, S, 2500, .1, 0, 200); stain(x, S, S, 8, '10,6,4', .35); },
    sand(x) { x.fillStyle = '#8d7650'; x.fillRect(0, 0, S, S); for (let j = 0; j < 4; j++) for (let i = -1; i < 3; i++) { const o = (j & 1) * 90, b = 120 + rnd() * 30; x.fillStyle = `rgb(${b},${b * .83 | 0},${b * .58 | 0})`; x.fillRect(i * 256 + o + 2, j * 128 + 2, 252, 124); } noise(x, S, S, 7000, .16, 30, 230); stain(x, S, S, 14, '45,30,12', .35); },
    carpet(x) { x.fillStyle = '#5b1620'; x.fillRect(0, 0, S, S); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const cx = i * 128 + 64, cy = j * 128 + 64; x.strokeStyle = '#a87a3a88'; x.lineWidth = 5; x.beginPath(); x.moveTo(cx, cy - 46); x.quadraticCurveTo(cx + 14, cy - 14, cx + 46, cy); x.quadraticCurveTo(cx + 14, cy + 14, cx, cy + 46); x.quadraticCurveTo(cx - 14, cy + 14, cx - 46, cy); x.quadraticCurveTo(cx - 14, cy - 14, cx, cy - 46); x.stroke(); x.fillStyle = '#2a0a1088'; x.beginPath(); x.ellipse(cx, cy, 12, 12, 0, 0, 7); x.fill(); } noise(x, S, S, 16000, .2, 0, 150); stain(x, S, S, 7, '15,4,6', .45); },
    lino(x) { x.fillStyle = '#5d6a5c'; x.fillRect(0, 0, S, S); noise(x, S, S, 9000, .22, 10, 220); x.strokeStyle = '#2b332a'; x.lineWidth = 3; for (let i = 0; i < 3; i++) { x.strokeRect(i * 256, -4, 256, S + 8); } stain(x, S, S, 10, '15,18,12', .4); },
    conc(x) { x.fillStyle = '#7d807c'; x.fillRect(0, 0, S, S); noise(x, S, S, 12000, .15, 10, 230); stain(x, S, S, 22, '22,24,20', .4); stain(x, S, S, 6, '86,60,34', .25); x.strokeStyle = '#2526247a'; x.lineWidth = 2; for (let k = 0; k < 5; k++) { let px = rnd() * S, py = rnd() * S; x.beginPath(); x.moveTo(px, py); for (let s = 0; s < 9; s++) { px += (rnd() - .4) * 46; py += (rnd() - .4) * 46; x.lineTo(px, py); } x.stroke(); } },
    plaster(x) { x.fillStyle = '#d6d1c6'; x.fillRect(0, 0, S, S); noise(x, S, S, 9000, .09, 60, 255); stain(x, S, S, 16, '50,44,32', .28); x.strokeStyle = '#5a54483d'; x.lineWidth = 1.500; for (let k = 0; k < 6; k++) { let px = rnd() * S, py = rnd() * S; x.beginPath(); x.moveTo(px, py); for (let s = 0; s < 8; s++) { px += (rnd() - .5) * 40; py += rnd() * 34; x.lineTo(px, py); } x.stroke(); } },
    damask(x) { x.fillStyle = '#cfc6c0'; x.fillRect(0, 0, S, S); x.fillStyle = '#8f8580'; for (let j = -1; j < 5; j++) for (let i = -1; i < 5; i++) { const cx = i * 128 + (j & 1) * 64, cy = j * 128 + 64; x.beginPath(); x.moveTo(cx, cy - 54); x.bezierCurveTo(cx + 46, cy - 20, cx + 30, cy + 26, cx, cy + 50); x.bezierCurveTo(cx - 30, cy + 26, cx - 46, cy - 20, cx, cy - 54); x.fill(); x.save(); x.fillStyle = '#cfc6c0'; x.beginPath(); x.moveTo(cx, cy - 26); x.bezierCurveTo(cx + 18, cy - 6, cx + 12, cy + 12, cx, cy + 26); x.bezierCurveTo(cx - 12, cy + 12, cx - 18, cy - 6, cx, cy - 26); x.fill(); x.restore(); } noise(x, S, S, 8000, .1, 0, 255); stain(x, S, S, 14, '20,12,10', .4); },
    stripe(x) { for (let i = 0; i < 8; i++) { x.fillStyle = i & 1 ? '#d8cfba' : '#a9b3a4'; x.fillRect(i * 64, 0, 64, S); } noise(x, S, S, 8000, .1, 0, 255); stain(x, S, S, 14, '40,30,16', .35); },
    stone(x) { x.fillStyle = '#6d5b3c'; x.fillRect(0, 0, S, S); for (let j = 0; j < 4; j++) for (let i = -1; i < 3; i++) { const o = (j & 1) * 110, b = 176 + rnd() * 40; x.fillStyle = `rgb(${b},${b * .9 | 0},${b * .74 | 0})`; x.fillRect(i * 220 + o + 3, j * 128 + 3, 214, 122); } x.strokeStyle = '#5a452599'; x.lineWidth = 5; const y = 170; for (let i = 0; i < 9; i++) { const a = 24 + i * 56, k = i % 5; x.beginPath(); if (k === 0) { x.ellipse(a, y, 17, 9, 0, 0, 7); x.moveTo(a + 4, y); x.arc(a, y, 4, 0, 7); x.moveTo(a - 12, y + 10); x.lineTo(a - 18, y + 28); } else if (k === 1) { x.arc(a, y - 12, 9, 0, 7); x.moveTo(a, y - 3); x.lineTo(a, y + 26); x.moveTo(a - 13, y + 6); x.lineTo(a + 13, y + 6); } else if (k === 2) { for (let q = 0; q < 3; q++) { x.moveTo(a - 18, y - 12 + q * 14); for (let r = 0; r < 4; r++) x.lineTo(a - 12 + r * 11, y - 12 + q * 14 + (r & 1 ? 5 : -5)); } } else if (k === 3) { x.moveTo(a - 14, y + 24); x.quadraticCurveTo(a - 16, y - 8, a + 4, y - 12); x.lineTo(a + 15, y - 6); x.lineTo(a + 4, y); x.quadraticCurveTo(a + 8, y + 16, a + 2, y + 24); x.closePath(); } else { x.moveTo(a - 14, y + 24); x.lineTo(a, y - 16); x.lineTo(a + 14, y + 24); x.closePath(); } x.stroke(); } noise(x, S, S, 9000, .13, 20, 240); stain(x, S, S, 14, '50,34,14', .35); }
  };
  const tc = {}; G.surf = k => tc[k] || (tc[k] = (G.seed(k.length * 31 + k.charCodeAt(0)), G.tex(G.canvas(S, S, TX[k]), true)));

  /* ---------- həndəsə qurucusu: çoxlu hissə bir obyektdə ---------- */
  const m4 = new T.Matrix4(), qt = new T.Quaternion(), eu = new T.Euler(), v = new T.Vector3(), sc = new T.Vector3(1, 1, 1), nm = new T.Matrix3(), pc = {};
  const prim = (k, f) => pc[k] || (pc[k] = f());
  class Geo {
    constructor() { this.p = []; this.n = []; this.c = []; this.u = []; this.i = []; }
    add(g, c, x, y, z, rx, ry, rz, sx, sy, sz) {
      const b = this.p.length / 3, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, k = col(c); m4.compose(v.set(x || 0, y || 0, z || 0), qt.setFromEuler(eu.set(rx || 0, ry || 0, rz || 0)), sc.set(sx == null ? 1 : sx, sy == null ? 1 : sy, sz == null ? 1 : sz)); nm.getNormalMatrix(m4);
      for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m4); this.p.push(v.x, v.y, v.z); v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); this.n.push(v.x, v.y, v.z); this.c.push(k.r, k.g, k.b); this.u.push(U ? U.getX(i) : 0, U ? U.getY(i) : 0); }
      if (g.index) for (let i = 0; i < g.index.count; i++) this.i.push(b + g.index.getX(i)); else for (let i = 0; i < P.count; i++) this.i.push(b + i); return this;
    }
    box(x, y, z, w, h, d, c, rx, ry, rz) { return this.add(prim('b', () => new T.BoxGeometry(1, 1, 1)), c, x, y, z, rx, ry, rz, w, h, d); }
    cyl(x, y, z, a, b, h, c, rx, ry, rz, s) { return this.add(prim('c' + (a / (b || 1)).toFixed(2) + (s || 12), () => new T.CylinderGeometry(b ? a / b : 1, b ? 1 : 0, 1, s || 12)), c, x, y, z, rx, ry, rz, b || a, h, b || a); }
    sph(x, y, z, a, b, d, c, rx, ry, rz, s) { return this.add(prim('s' + (s || 14), () => new T.SphereGeometry(1, s || 14, Math.max(6, (s || 14) * .7 | 0))), c, x, y, z, rx, ry, rz, a, b == null ? a : b, d == null ? a : d); }
    tor(x, y, z, r, t, c, rx, ry, rz, arc) { return this.add(prim('t' + (t / r).toFixed(3) + (arc || 7).toFixed(1), () => new T.TorusGeometry(1, t / r, 7, 20, arc || Math.PI * 2)), c, x, y, z, rx, ry, rz, r, r, r); }
    lat(x, y, z, pts, c, s, rx, ry, rz, sx, sz) { return this.add(new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), s || 16), c, x, y, z, rx, ry, rz, sx == null ? 1 : sx, 1, sz == null ? 1 : sz); }
    quad(a, b, c, d, n, k, uv) { const i = this.p.length / 3, q = col(k); [a, b, c, d].forEach((p, j) => { this.p.push(...p); this.n.push(...n); this.c.push(q.r, q.g, q.b); this.u.push(uv[j][0], uv[j][1]); }); this.i.push(i, i + 1, i + 2, i, i + 2, i + 3); return this; }
    done() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2)); g.setIndex(this.i); g.computeBoundingSphere(); return g; }
    mesh(m, sh) { const o = new T.Mesh(this.done(), m || G.mat('prop')); o.castShadow = sh !== false; o.receiveShadow = true; return o; }
  }
  G.Geo = Geo;

  /* ---------- səhnə ---------- */
  let ren, rt, post, pcam, psc; const fixL = [], teamL = [];
  G.fix = [];                                              /* zalların zəif lampaları: {x,y,z,c,i,r,on} */
  G.init = cv => {
    ren = G.ren = new T.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance' }); ren.outputEncoding = T.sRGBEncoding; ren.toneMapping = T.ACESFilmicToneMapping; ren.toneMappingExposure = 1.25; ren.shadowMap.enabled = G.q > 0; ren.shadowMap.type = T.PCFSoftShadowMap;
    const sc = G.scene = new T.Scene(); sc.background = new T.Color(0x010203); sc.fog = new T.FogExp2(0x020406, .034); G.cam = new T.PerspectiveCamera(70, 1, .06, 60); sc.add(G.cam);
    G.hemi = new T.HemisphereLight(0x5b7394, 0x1b1712, .16); sc.add(G.hemi);
    const s = G.spot = new T.SpotLight(0xffe8c4, 0, 24, .46, .62, 1.25); s.castShadow = G.q > 0; s.shadow.mapSize.set(G.q > 1 ? 1024 : 512, G.q > 1 ? 1024 : 512); s.shadow.camera.near = .25; s.shadow.camera.far = 24; s.shadow.bias = -.002; s.shadow.normalBias = .02; sc.add(s, s.target);
    for (let i = 0; i < (phone ? 1 : 3); i++) { const t = new T.SpotLight(0xffe8c4, 0, 18, .45, .7, 1.3); sc.add(t, t.target); teamL.push(t); }
    for (let i = 0; i < (phone ? 2 : 4); i++) { const p = new T.PointLight(0xffffff, 0, 10, 1.6); sc.add(p); fixL.push({ p, f: null, k: 0 }); }
    G.scareL = new T.PointLight(0xcfe0ff, 0, 4, 1.2); sc.add(G.scareL);
    /* fənər işığında uçan toz */
    const n = phone ? 90 : 220, a = new Float32Array(n * 3); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 8; const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(a, 3)); G.dust = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { t: { value: 0 }, c: { value: new T.Vector3() }, d: { value: new T.Vector3() }, i: { value: 0 }, s: { value: 1 } }, vertexShader: 'uniform float t,s;uniform vec3 c,d;varying float a;void main(){vec3 p=position+vec3(sin(t*.2+position.y*3.)*.3,t*.03,cos(t*.17+position.x*3.)*.3);p=mod(p-c,8.)-4.+c;vec3 q=p-c;float l=length(q);a=smoothstep(.86,.97,dot(q/l,d))*smoothstep(4.,1.,l)*smoothstep(.2,.7,l);vec4 m=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=s*3.2/max(.3,-m.z);}', fragmentShader: 'uniform float i;varying float a;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(1.,.9,.72)*a*i*smoothstep(.5,.1,r)*.5,1.);}' })); G.dust.frustumCulled = false; sc.add(G.dust);
    psc = new T.Scene(); pcam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    post = new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { m: { value: null }, t: { value: 0 }, r: { value: new T.Vector2(1, 1) }, b: { value: 1 }, dg: { value: 0 }, gl: { value: 0 }, fl: { value: 0 }, fd: { value: 0 }, hd: { value: 0 }, dn: { value: 0 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `precision highp float;varying vec2 u;uniform sampler2D m;uniform float t,b,dg,gl,fl,fd,hd,dn;uniform vec2 r;
      float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
      void main(){vec2 q=u-.5;float R=dot(q,q);vec2 p=u+q*R*.06;float ln=floor(p.y*90.);float j=step(.93-gl*.5,h(vec2(ln,floor(t*14.))))*gl;p.x+=(h(vec2(ln,floor(t*18.)))-.5)*.09*j+sin(p.y*7.+t*3.)*.004*dg;
      float k=.0012+R*.006+gl*.012+dg*.002;vec3 c=vec3(texture2D(m,p+vec2(k,0.)).r,texture2D(m,p).g,texture2D(m,p-vec2(k,0.)).b);
      c=pow(max(c,0.),vec3(1./b));float l=dot(c,vec3(.3,.59,.11));c=mix(c,vec3(l)*vec3(.82,.95,1.),.22+dn*.6+dg*.15);
      float g=h(floor(u*r*.75)+fract(t)*91.7)-.5;c+=g*(.055+gl*.2+dg*.03)*(1.-l*.6);c*=.96+.04*sin(u.y*r.y*1.4);c*=1.-R*(.95+dg*.9+dn*1.2);
      if(hd>0.){float s=smoothstep(.36,.44,abs(fract(u.y*9.)-.5));c*=mix(1.,s*.85+.03,hd);c*=mix(1.,smoothstep(.5,.3,abs(q.x)),hd);}
      c=mix(c,vec3(.86,.92,1.),fl);c*=1.-fd;gl_FragColor=vec4(c,1.);}` }); psc.add(new T.Mesh(new T.PlaneGeometry(2, 2), post)); G.post = post.uniforms;
    G.size(); addEventListener('resize', G.size); document.addEventListener('visibilitychange', () => { G.hid = document.hidden; });
  };
  G.size = () => { const w = Math.max(2, innerWidth), h = Math.max(2, innerHeight), d = Math.min(devicePixelRatio || 1, [1, 1.35, 1.6][G.q]) * G.scale * [.62, .74, .86][G.q]; ren.setPixelRatio(1); ren.setSize(Math.round(w * Math.min(devicePixelRatio || 1, 1.5)), Math.round(h * Math.min(devicePixelRatio || 1, 1.5)), false); const a = Math.max(2, Math.round(w * d)), b = Math.max(2, Math.round(h * d)); if (rt) rt.dispose(); const o = { encoding: T.sRGBEncoding, minFilter: T.LinearFilter, magFilter: T.LinearFilter }; rt = !phone && G.q > 1 && ren.capabilities.isWebGL2 ? new T.WebGLMultisampleRenderTarget(a, b, o) : new T.WebGLRenderTarget(a, b, o); post.uniforms.m.value = rt.texture; post.uniforms.r.value.set(a, b); G.cam.aspect = w / h; G.cam.updateProjectionMatrix(); G.dust.material.uniforms.s.value = b / 420; };
  G.setQ = (q, keep) => { G.q = q; if (keep) try { localStorage.setItem('gece-q', q); } catch (e) { /* blocked */ } const s = q > 0; if (ren.shadowMap.enabled !== s) { ren.shadowMap.enabled = s; G.spot.castShadow = s; G.scene.traverse(o => { if (o.material) [].concat(o.material).forEach(m => { m.needsUpdate = true; }); }); } G.size(); };

  /* ən yaxın lampalar az sayda real işığa paylanır; dəyişəndə yavaş-yavaş sönüb yanır */
  const c3 = new T.Vector3(); let lt = 0;
  function fixtures(dt) {
    const c = G.cam.position; lt -= dt; if (lt <= 0) { lt = .25; const L = G.fix.filter(f => f.i > 0).map(f => { f.d = Math.hypot(f.x - c.x, f.z - c.z) - (f.pri || 0); return f; }).sort((a, b) => a.d - b.d).slice(0, fixL.length); fixL.forEach(s => { s.want = L.includes(s.f) ? s.f : null; }); L.forEach(f => { if (!fixL.some(s => s.want === f)) { const s = fixL.find(x => !x.want); if (s) s.want = f; } }); }
    fixL.forEach(s => { if (s.f !== s.want) { s.k -= dt * 4; if (s.k <= 0) { s.k = 0; s.f = s.want; if (s.f) { s.p.color.copy(col(s.f.c)); s.p.distance = s.f.r; } } } else s.k = Math.min(1, s.k + dt * 3); if (s.f) { s.p.position.set(s.f.x, s.f.y, s.f.z); const fl = s.f.fl ? (Math.sin(G.time * 31 + s.f.x) * Math.sin(G.time * 13.7) > .35 ? .25 : 1) : 1; s.p.intensity = s.f.i * s.k * fl * (s.f.own ? 1 : G.power); } else s.p.intensity = 0; });
  }
  G.power = 1; G.powerT = 1; G.flick = 0;
  G.team = L => { teamL.forEach((t, i) => { const o = L[i]; if (!o) { t.intensity = 0; return; } t.intensity = 1.6; t.position.set(o.x, o.y, o.z); t.target.position.set(o.x + o.dx * 6, o.y + o.dy * 6, o.z + o.dz * 6); }); };
  G.frame = dt => {
    G.time += dt; const f = G.fx, u = post.uniforms; G.flick = Math.max(0, G.flick - dt); const fk = G.flick > 0 ? (Math.sin(G.time * 47) * Math.sin(G.time * 21) > 0 ? 1 : .08) : 1; G.power += (G.powerT * fk - G.power) * Math.min(1, dt * (G.flick > 0 ? 26 : 5)); fixtures(dt);
    f.glitch = Math.max(0, f.glitch - dt * 1.3); f.flash = Math.max(0, f.flash - dt * 3.2); u.t.value = G.time % 97; u.b.value = G.bright * 1.12; u.dg.value += (f.danger - u.dg.value) * Math.min(1, dt * 4); u.gl.value = clamp(f.glitch, 0, 1); u.fl.value = clamp(f.flash, 0, .55); u.fd.value += (f.fade - u.fd.value) * Math.min(1, dt * 5); u.hd.value += (f.hide - u.hd.value) * Math.min(1, dt * 7); u.dn.value += (f.down - u.dn.value) * Math.min(1, dt * 3);
    const d = G.dust.material.uniforms; d.t.value = G.time; d.c.value.copy(G.cam.position); G.cam.getWorldDirection(c3); d.d.value.copy(c3); d.i.value = Math.min(1, G.spot.intensity / 2);
    ren.setRenderTarget(rt); ren.render(G.scene, G.cam); ren.setRenderTarget(null); ren.render(psc, pcam);
  };
})();
