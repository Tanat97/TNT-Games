/* KRAB KOLONİYASI — qrafika (three.js r128): sualtı işıq, kaustika, parıltı (bloom), dumanlı dərinlik, hissəciklər, dünya səthi */
(function () {
  'use strict';
  const K = window.K, T = window.THREE, { clamp, lerp } = K, V3 = T.Vector3;
  const phone = matchMedia('(pointer:coarse)').matches;
  const G = K.G = { phone, q: 2, mats: [], time: 0 };
  /* q: 0 yüngül, 1 orta, 2 yüksək */
  const QS = [{ px: .8, msaa: 0, sh: 0, view: 2, dec: .35, snow: 260, seg: 14 }, { px: 1.15, msaa: 4, sh: 1024, view: 3, dec: .7, snow: 450, seg: 18 }, { px: 1.75, msaa: 4, sh: 2048, view: 3, dec: 1, snow: 800, seg: 22 }];
  const lin = c => new T.Color(c).convertSRGBToLinear(); G.lin = lin;
  const U = G.U = { uT: { value: 0 }, uCaus: { value: 1 }, uGlow: { value: 1 }, uRim: { value: new T.Color(0x3388aa) }, uSun: { value: new T.Color(1, 1, 1) } };

  /* ---------- material: bir şeyder, çoxlu iş (yellənmə, öz işığı, kaustika, kənar parıltı) ---------- */
  function mat(key, o, x) {
    const m = new T.MeshStandardMaterial(Object.assign({ vertexColors: true, roughness: .72, metalness: 0, envMapIntensity: .3 }, o)); x = x || {};
    m.customProgramCacheKey = () => 'krab-' + key; m.userData.env = m.envMapIntensity;
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U);
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
        attribute vec2 fx; varying vec3 vWP; varying float vGl; uniform float uT;`).replace('#include <begin_vertex>', `#include <begin_vertex>
        vec4 kw = vec4(transformed,1.);
        #ifdef USE_INSTANCING
          kw = instanceMatrix * kw;
        #endif
        kw = modelMatrix * kw; vGl = fx.y;
        ${x.swim ? 'transformed.x += sin(uT*9. - position.z*2.4 + modelMatrix[3].x)*fx.x;' : x.walk ? 'transformed.y += max(0., sin(uT*15. + position.z*9. + step(0.,position.x)*3.14 + kw.x*2.))*fx.x; transformed.z += cos(uT*15. + position.z*9. + step(0.,position.x)*3.14 + kw.x*2.)*fx.x*.8;'
          : x.terrain ? '' : 'transformed.x += (sin(uT*1.2 + kw.x*.35 + kw.z*.2 + position.y*.7) + .4*sin(uT*2.7 + kw.z))*fx.x; transformed.z += cos(uT*.9 + kw.z*.4 + position.y*.6)*fx.x*.7;'}
        vWP = kw.xyz;`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vWP; varying float vGl; uniform float uT, uCaus, uGlow; uniform vec3 uRim, uSun;
        float kh(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
        float caus(vec2 w){ vec2 p = w*.95; p += .55*sin(p.yx*.7+vec2(uT*.5,-uT*.42)); float a = sin(p.x+1.3*sin(p.y*.8+uT*.6))+sin(p.y*1.1+1.3*sin(p.x*.9-uT*.5)); p = p.yx*1.37+3.1; float b = sin(p.x+1.2*sin(p.y*.9-uT*.7))+sin(p.y*1.05+1.4*sin(p.x*.8+uT*.45)); a = max(0.,1.-abs(a)*.8); b = max(0.,1.-abs(b)*.8); a *= a; b *= b; return a*a*.55+b*b*.4+a*b*1.1; }`)
        .replace('#include <normal_fragment_maps>', x.terrain ? `float kd = 1.-smoothstep(14.,46.,length(vWP-cameraPosition));
        float kq = vWP.x*3.1+vWP.z*1.7+2.2*sin(vWP.z*.42)+1.7*sin(vWP.x*.31+vWP.z*.1);
        vec3 kg = vec3(3.1,0.,1.7)*cos(kq)*.1*kd + vec3(kh(floor(vWP.xz*9.))-.5,0.,kh(floor(vWP.zx*9.+3.))-.5)*.22*kd;
        normal = normalize(normal - (viewMatrix*vec4(kg,0.)).xyz);
        diffuseColor.rgb *= .9 + .12*sin(kq)*kd + .2*(kh(floor(vWP.xz*13.))-.5)*kd;` : '')
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += vColor.rgb*vGl*uGlow;`)
        .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        float kup = clamp(dot(normal,(viewMatrix*vec4(0.,1.,0.,0.)).xyz)*.8+.2,0.,1.);
        reflectedLight.directDiffuse += diffuseColor.rgb*uSun*(caus(vWP.xz+vWP.y*.3)*uCaus*kup);
        reflectedLight.indirectDiffuse += uRim*pow(1.-clamp(dot(normal,geometry.viewDir),0.,1.),3.)*${x.terrain ? '.15' : '.55'};`);
    };
    G.mats.push(m); return m;
  }
  /* ---------- hissələrdən bir həndəsə yığmaq ---------- p: yer, r: dönmə, s: ölçü, c: rəng (c2: yuxarı rəng), sw: yellənmə, gl: işıq */
  const M4 = new T.Matrix4(), Qt = new T.Quaternion(), Eu = new T.Euler(), v = new V3(), N3 = new T.Matrix3();
  G.build = parts => {
    let n = 0; const L = parts.filter(Boolean).map(o => { const g = o.g.index ? o.g.toNonIndexed() : o.g; n += g.attributes.position.count; return [o, g]; });
    const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3), F = new Float32Array(n * 2); let k = 0;
    for (const [o, g] of L) {
      const s = o.s == null ? [1, 1, 1] : typeof o.s === 'number' ? [o.s, o.s, o.s] : o.s, r = o.r || [0, 0, 0], p = o.p || [0, 0, 0];
      if (o.m) M4.copy(o.m); else M4.compose(new V3(...p), Qt.setFromEuler(Eu.set(r[0], r[1], r[2])), new V3(...s)); N3.getNormalMatrix(M4);
      const a = lin(o.c || '#fff'), b = lin(o.c2 || o.c || '#fff'), gp = g.attributes.position, gn = g.attributes.normal; g.computeBoundingBox(); const y0 = g.boundingBox.min.y, yh = g.boundingBox.max.y - y0 || 1;
      for (let i = 0; i < gp.count; i++, k++) {
        const t = clamp((gp.getY(i) - y0) / yh, 0, 1); v.fromBufferAttribute(gp, i).applyMatrix4(M4); P[k * 3] = v.x; P[k * 3 + 1] = v.y; P[k * 3 + 2] = v.z;
        v.fromBufferAttribute(gn, i).applyMatrix3(N3).normalize(); N[k * 3] = v.x; N[k * 3 + 1] = v.y; N[k * 3 + 2] = v.z;
        C[k * 3] = lerp(a.r, b.r, t); C[k * 3 + 1] = lerp(a.g, b.g, t); C[k * 3 + 2] = lerp(a.b, b.b, t);
        F[k * 2] = typeof o.sw === 'function' ? o.sw(P[k * 3], P[k * 3 + 1], P[k * 3 + 2]) : (o.sw || 0); F[k * 2 + 1] = typeof o.gl === 'function' ? o.gl(t) : (o.gl || 0);
      }
    }
    const out = new T.BufferGeometry(); out.setAttribute('position', new T.BufferAttribute(P, 3)); out.setAttribute('normal', new T.BufferAttribute(N, 3)); out.setAttribute('color', new T.BufferAttribute(C, 3)); out.setAttribute('fx', new T.BufferAttribute(F, 2)); out.computeBoundingSphere(); return out;
  };

  /* ---------- səhnə ---------- */
  let R, scene, cam, sun, hemi, sky, comp, fsq, rt, bl = [], q = QS[2], lamps = [], plight, moteU, terr = new Map(), inst = {}, mood = { fog: lin('#1583a8'), top: lin('#8fe6ee'), li: 1 };
  G.init = cv => {
    R = G.R = new T.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance', stencil: false }); R.outputEncoding = T.LinearEncoding; R.toneMapping = T.NoToneMapping; R.autoClear = true; R.info.autoReset = false; cv.addEventListener('webglcontextrestored', () => { K.Game.save(); location.reload(); });
    scene = G.scene = new T.Scene(); scene.fog = new T.FogExp2(0x1583a8, .021); cam = G.cam = new T.PerspectiveCamera(52, 1, .3, 260);
    G.M = { prop: mat('prop', { side: T.DoubleSide }), hard: mat('hard', { roughness: .42, metalness: .05, envMapIntensity: .42 }), swim: mat('swim', { side: T.DoubleSide, roughness: .42, envMapIntensity: .5 }, { swim: 1 }), walk: mat('walk', { roughness: .4, envMapIntensity: .45 }, { walk: 1 }), gem: mat('gem', { roughness: .12, metalness: .25, envMapIntensity: .9, flatShading: true }), sand: mat('sand', { roughness: .95, envMapIntensity: .25 }, { terrain: 1 }) };
    G.M.flash = new T.MeshBasicMaterial({ color: new T.Color(3, 2.4, 2) });
    hemi = new T.HemisphereLight(0x9fe8ff, 0x5a4a38, .8); sun = new T.DirectionalLight(0xffffff, 1.6); sun.castShadow = true; const c = sun.shadow.camera; c.left = c.bottom = -26; c.right = c.top = 26; c.near = 5; c.far = 90; sun.shadow.bias = -.0006; sun.shadow.normalBias = .06;
    scene.add(hemi, sun, sun.target); plight = new T.PointLight(0xffd9a0, 0, 17, 1.6); scene.add(plight);
    for (let i = 0; i < (phone ? 1 : 3); i++) { const l = new T.PointLight(0x7fffe0, 0, 16, 1.5); lamps.push(l); scene.add(l); }
    /* Ətraf mühitin əksi: yaş qabığın parıltısı */
    const es = new T.Scene(), eg = new T.SphereGeometry(10, 24, 16), ec = new Float32Array(eg.attributes.position.count * 3); for (let i = 0; i < ec.length / 3; i++) { const y = eg.attributes.position.getY(i) / 10, x = eg.attributes.position.getX(i) / 10, t = clamp(y * .5 + .5, 0, 1), s = Math.pow(clamp(y * .8 + x * .5, 0, 1), 8) * 5; ec[i * 3] = .03 + t * t * .35 + s; ec[i * 3 + 1] = .08 + t * t * .8 + s; ec[i * 3 + 2] = .12 + t * t * .95 + s * .9; }
    eg.setAttribute('color', new T.BufferAttribute(ec, 3)); es.add(new T.Mesh(eg, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide }))); const pm = new T.PMREMGenerator(R); scene.environment = pm.fromScene(es, .03).texture; pm.dispose();
    /* Yuxarıdakı su səthi və dumanlı üfüq */
    sky = new T.Mesh(new T.SphereGeometry(200, 32, 20), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: mood.fog }, b: { value: mood.top }, k: { value: 1 }, uT: U.uT }, vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec3 d; uniform vec3 a,b; uniform float k,uT;
      float n(vec2 p){ return sin(p.x*3.1+uT*.7+sin(p.y*2.3+uT*.4))*sin(p.y*3.7-uT*.5+sin(p.x*1.9)); }
      void main(){ vec3 v = normalize(d); float h = max(v.y,0.); vec2 p = v.xz/(h+.25)*3.; float s = pow(max(0.,n(p)*.6+n(p*2.1+4.)*.4),3.); float up = smoothstep(.05,1.,h);
      vec3 c = mix(a,b,up*.85*k) + b*s*up*k*1.2 + vec3(1.)*pow(max(0.,dot(v,normalize(vec3(.35,1.,.25)))),40.)*k*.9; gl_FragColor = vec4(c,1.); }` })); sky.renderOrder = -10; sky.frustumCulled = false; scene.add(sky);
    makeRays(); makeParts(); makeBars(); makePost(); addEventListener('resize', size); return G;
  };
  /* ---------- işıq şüaları ---------- */
  let rays;
  function makeRays() {
    const g = new T.BufferGeometry(), P = [], A = [], n = 16; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + (i % 3), d = 8 + (i * 7 % 26), x = Math.cos(a) * d, z = Math.sin(a) * d, w = 1.2 + i % 4 * .8, dx = Math.cos(a + 1) * w, dz = Math.sin(a + 1) * w, tx = 11, tz = 8, ph = i * 1.7; const q4 = [[x - dx, -6, z - dz, 0, 0], [x + dx, -6, z + dz, 1, 0], [x + dx * .6 + tx, 30, z + dz * .6 + tz, 1, 1], [x - dx * .6 + tx, 30, z - dz * .6 + tz, 0, 1]];[0, 1, 2, 0, 2, 3].forEach(k => { P.push(q4[k][0], q4[k][1], q4[k][2]); A.push(q4[k][3], q4[k][4], ph); }); }
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('a', new T.Float32BufferAttribute(A, 3));
    rays = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { uT: U.uT, c: { value: new T.Color() } }, vertexShader: 'attribute vec3 a; varying vec3 v; varying float z; void main(){ v = a; vec4 p = modelViewMatrix*vec4(position,1.); z = -p.z; gl_Position = projectionMatrix*p; }', fragmentShader: 'varying vec3 v; varying float z; uniform float uT; uniform vec3 c; void main(){ float e = sin(v.x*3.1416); float f = e*e*smoothstep(0.,.35,v.y)*(1.-smoothstep(.55,1.,v.y)); f *= .55+.45*sin(uT*.5+v.z*2.); f *= smoothstep(3.,12.,z)*(1.-smoothstep(34.,60.,z)); gl_FragColor = vec4(c*f,1.); }' })); rays.frustumCulled = false; rays.renderOrder = 5; scene.add(rays);
  }
  /* ---------- hissəciklər: dəniz qarı (şeyderdə) və zərbə/qabarcıq (CPU) ---------- */
  let snow, pp, pn = 0; const PMAX = 420, PD = [];
  function makeParts() {
    const n = 800, P = new Float32Array(n * 3), S = new Float32Array(n); for (let i = 0; i < n; i++) { P[i * 3] = Math.random() * 60; P[i * 3 + 1] = Math.random() * 26; P[i * 3 + 2] = Math.random() * 60; S[i] = Math.random(); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('s', new T.BufferAttribute(S, 1)); moteU = { uT: U.uT, o: { value: new V3() }, c: { value: new T.Color(.6, .8, .9) }, px: { value: 1 } };
    snow = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: moteU, vertexShader: 'attribute float s; uniform float uT,px; uniform vec3 o; varying float a; void main(){ vec3 p = position; p.y -= uT*(.25+s*.35); p.x += sin(uT*.3+s*40.)*1.5; p = mod(p-o,vec3(60.,26.,60.))+o-vec3(30.,6.,30.); vec4 m = viewMatrix*vec4(p,1.); float z = -m.z; a = (.25+.75*s)*smoothstep(1.,5.,z)*(1.-smoothstep(20.,34.,z)); gl_PointSize = px*(1.2+s*2.6)*16./max(z,1.); gl_Position = projectionMatrix*m; }', fragmentShader: 'uniform vec3 c; varying float a; void main(){ float d = length(gl_PointCoord-.5); gl_FragColor = vec4(c*a*smoothstep(.5,.1,d),1.); }' })); snow.frustumCulled = false; scene.add(snow);
    const h = new T.BufferGeometry(); h.setAttribute('position', new T.BufferAttribute(new Float32Array(PMAX * 3), 3)); h.setAttribute('col', new T.BufferAttribute(new Float32Array(PMAX * 4), 4)); h.setAttribute('sz', new T.BufferAttribute(new Float32Array(PMAX), 1));
    pp = new T.Points(h, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { px: moteU.px }, vertexShader: 'attribute vec4 col; attribute float sz; uniform float px; varying vec4 v; void main(){ v = col; vec4 m = modelViewMatrix*vec4(position,1.); gl_PointSize = px*sz*26./max(-m.z,1.)*10.; gl_Position = projectionMatrix*m; }', fragmentShader: 'varying vec4 v; void main(){ float d = length(gl_PointCoord-.5); float a = smoothstep(.5,.38,d); vec3 c = v.rgb; if(v.a<0.){ a *= .18+smoothstep(.3,.48,d)*.7+smoothstep(.16,.05,length(gl_PointCoord-vec2(.34,.32))); } gl_FragColor = vec4(c,a*min(1.,abs(v.a))); }' })); pp.frustumCulled = false; pp.renderOrder = 6; scene.add(pp); for (let i = 0; i < PMAX; i++) PD.push({ t: 0 });
  }
  /* k: 'b' qabarcıq, qalanı rəngli zərrə */
  G.puff = (x, y, z, o) => { o = o || {}; const n = Math.ceil((o.n || 8) * (G.q ? 1 : .6)), c = o.c ? lin(o.c) : null; for (let i = 0; i < n; i++) { const p = PD[pn = (pn + 1) % PMAX], a = Math.random() * 6.283, s = (o.s || 3) * (.4 + Math.random() * .8); p.t = p.m = (o.t || .7) * (.6 + Math.random() * .7); p.x = x; p.y = y; p.z = z; p.vx = Math.cos(a) * s; p.vz = Math.sin(a) * s; p.vy = (o.up == null ? 2.5 : o.up) * (.4 + Math.random()); p.g = o.g == null ? -5 : o.g; p.b = !!o.b; p.sz = (o.z || .5) * (.6 + Math.random() * .8); p.r = c ? c.r * (o.e || 1) : .75; p.gg = c ? c.g * (o.e || 1) : .95; p.bb = c ? c.b * (o.e || 1) : 1; } };
  function stepParts(dt) {
    const P = pp.geometry.attributes.position, C = pp.geometry.attributes.col, S = pp.geometry.attributes.sz;
    for (let i = 0; i < PMAX; i++) { const p = PD[i]; if (p.t <= 0) { if (S.array[i]) S.array[i] = 0; continue; } p.t -= dt; const f = Math.exp(-dt * 2.4); p.vx *= f; p.vz *= f; p.vy = p.b ? lerp(p.vy, 2.2, dt * 2) : p.vy * f + p.g * dt; p.x += p.vx * dt + (p.b ? Math.sin(G.time * 5 + i) * dt * .5 : 0); p.y += p.vy * dt; p.z += p.vz * dt; const a = clamp(p.t / p.m * 1.6, 0, 1); P.setXYZ(i, p.x, p.y, p.z); C.setXYZW(i, p.r, p.gg, p.bb, p.b ? -a : a); S.array[i] = p.t > 0 ? p.sz : 0; }
    P.needsUpdate = C.needsUpdate = S.needsUpdate = true;
  }
  /* ---------- can zolaqları ---------- */
  let bars, bN = 0; const BMAX = 70;
  function makeBars() {
    const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setAttribute('o', new T.InstancedBufferAttribute(new Float32Array(BMAX * 4), 4)); g.setAttribute('h', new T.InstancedBufferAttribute(new Float32Array(BMAX * 4), 4));
    bars = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, vertexShader: 'attribute vec4 o,h; varying vec2 u; varying vec4 k; void main(){ u = position.xy; k = h; vec4 m = viewMatrix*vec4(o.xyz,1.); m.xy += position.xy*vec2(o.w,.11); gl_Position = projectionMatrix*m; }', fragmentShader: 'varying vec2 u; varying vec4 k; void main(){ vec3 c = u.x*.5+.5 < k.x ? k.yzw*(1.+.25*u.y) : vec3(.015,.03,.045); gl_FragColor = vec4(c, .92); }' })); bars.frustumCulled = false; bars.renderOrder = 20; scene.add(bars);
  }
  G.barsBegin = () => { bN = 0; }; const BC = { r: [1, .16, .1], g: [.3, .95, .25], y: [1, .68, .1], b: [.2, .7, 1] };
  G.bar = (x, y, z, w, f, c) => { if (bN >= BMAX) return; const g = bars.geometry, k = BC[c || 'r']; g.attributes.o.setXYZW(bN, x, y, z, w); g.attributes.h.setXYZW(bN, f, k[0], k[1], k[2]); bN++; };
  G.barsEnd = () => { const g = bars.geometry; g.instanceCount = bN; bars.visible = bN > 0; g.attributes.o.needsUpdate = g.attributes.h.needsUpdate = true; };

  /* ---------- son emal: parıltı, ton, vinyet ---------- */
  function makePost() {
    fsq = new T.Mesh(new T.BufferGeometry(), null); fsq.geometry.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); fsq.frustumCulled = false;
    const vs = 'varying vec2 u; void main(){ u = position.xy*.5+.5; gl_Position = vec4(position.xy,0.,1.); }', S = (f, un) => new T.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: vs, fragmentShader: 'varying vec2 u;' + f, uniforms: un });
    comp = {
      cam: new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), sc: new T.Scene(),
      br: S('uniform sampler2D t; uniform vec2 p; void main(){ vec3 c = vec3(0.); c += texture2D(t,u+p*vec2(-1.,-1.)).rgb; c += texture2D(t,u+p*vec2(1.,-1.)).rgb; c += texture2D(t,u+p*vec2(-1.,1.)).rgb; c += texture2D(t,u+p*vec2(1.,1.)).rgb; c = min(c*.25,vec3(6.)); float l = max(c.r,max(c.g,c.b)); gl_FragColor = vec4(c*smoothstep(.72,1.5,l),1.); }', { t: { value: null }, p: { value: new T.Vector2() } }),
      bu: S('uniform sampler2D t; uniform vec2 p; void main(){ vec3 c = texture2D(t,u).rgb*.227; c += (texture2D(t,u+p*1.385).rgb+texture2D(t,u-p*1.385).rgb)*.316; c += (texture2D(t,u+p*3.231).rgb+texture2D(t,u-p*3.231).rgb)*.0703; gl_FragColor = vec4(c,1.); }', { t: { value: null }, p: { value: new T.Vector2() } }),
      fin: S(`uniform sampler2D t,b1,b2; uniform float hurt,uT,dark; uniform vec2 rs;
        vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
        void main(){ vec2 q = u-.5; float r = dot(q,q); vec2 w = u + vec2(sin(u.y*14.+uT*1.1),cos(u.x*12.+uT*.9))*.0007;
        vec3 c = texture2D(t,w).rgb; c.r = mix(c.r,texture2D(t,w+q*r*.012).r,.8); c.b = mix(c.b,texture2D(t,w-q*r*.012).b,.8);
        c += texture2D(b1,u).rgb*.55 + texture2D(b2,u).rgb*.6; c *= 1.-r*(.85+dark*.4); c = mix(c,vec3(.5,.02,.01)*(.3+r),hurt*r*2.2);
        c = aces(c*.84); c = mix(vec3(dot(c,vec3(.3,.6,.1))),c,1.3); c = mix(12.92*c,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c));
        c += (fract(sin(dot(gl_FragCoord.xy+uT,vec2(12.9898,78.233)))*43758.5)-.5)*.014; gl_FragColor = vec4(c,1.); }`, { t: { value: null }, b1: { value: null }, b2: { value: null }, hurt: { value: 0 }, dark: { value: 0 }, uT: U.uT, rs: { value: new T.Vector2() } })
    }; comp.sc.add(fsq);
  }
  function pass(m, to) { fsq.material = m; R.setRenderTarget(to); R.render(comp.sc, comp.cam); }
  let noMs = 0;
  function size() {
    const w = Math.max(1, innerWidth), h = Math.max(1, innerHeight), px = Math.min(devicePixelRatio || 1, q.px), W = Math.round(w * px), H = Math.round(h * px); R.setPixelRatio(1); R.setSize(W, H, false); cam.aspect = w / h; cam.fov = w < h ? 62 : 50; cam.updateProjectionMatrix();
    [rt, ...bl].forEach(x => x && x.dispose()); const gl2 = R.capabilities.isWebGL2, hf = gl2 && (R.extensions.has('EXT_color_buffer_float') || R.extensions.has('EXT_color_buffer_half_float')), o = { minFilter: T.LinearFilter, magFilter: T.LinearFilter, format: T.RGBAFormat, type: hf ? T.HalfFloatType : T.UnsignedByteType, stencilBuffer: false };
    /* Cihaz nəyi dəstəkləyirsə onu seç: MSAA + yarım dəqiqlik → adi yarım dəqiqlik → 8 bit */
    const gl = R.getContext(), whole = t => { try { while (gl.getError()) { /* köhnə xətaları at */ } R.setRenderTarget(t); const k = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE && !gl.getError(); R.setRenderTarget(null); return k; } catch (e) { R.setRenderTarget(null); return false; } }; rt = null;
    if (q.msaa && gl2 && noMs < 1) { let n = q.msaa; try { const s = gl.getInternalformatParameter(gl.RENDERBUFFER, hf ? gl.RGBA16F : gl.RGBA8, gl.SAMPLES); n = Math.min(n, s && s.length ? s[0] : 0); } catch (e) { n = 0; } if (n > 1) { rt = new T.WebGLMultisampleRenderTarget(W, H, o); rt.samples = n; if (!whole(rt)) { rt.dispose(); rt = null; noMs = 1; } } }
    if (!rt) { rt = new T.WebGLRenderTarget(W, H, o); if (!whole(rt)) { rt.dispose(); o.type = T.UnsignedByteType; rt = new T.WebGLRenderTarget(W, H, o); } }
    bl = [4, 4, 12, 12].map(d => new T.WebGLRenderTarget(Math.max(2, W / d | 0), Math.max(2, H / d | 0), Object.assign({}, o, { depthBuffer: false }))); moteU.px.value = H / 900 * (w < h ? .75 : 1.2);
  }
  G.setQ = n => { G.q = n; q = QS[n]; R.shadowMap.enabled = !!q.sh; R.shadowMap.type = T.PCFSoftShadowMap; sun.castShadow = !!q.sh; if (q.sh) { if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } sun.shadow.mapSize.set(q.sh, q.sh); } G.mats.forEach(m => m.needsUpdate = true); snow.geometry.setDrawRange(0, q.snow); terr.forEach(t => drop(t)); terr.clear(); G.dirty = G.terrWait = true; size(); };
  G.hurt = 0;
  G.render = dt => {
    G.time += dt; U.uT.value = G.time % 3000; stepParts(dt); G.hurt = Math.max(0, G.hurt - dt * 1.6); comp.fin.uniforms.hurt.value = Math.max(G.hurt, G.low || 0);
    sky.position.copy(cam.position); moteU.o.value.copy(cam.position); R.info.reset(); R.setRenderTarget(rt); R.render(scene, cam); G.calls = R.info.render.calls; G.tris = R.info.render.triangles;
    const b = comp.bu.uniforms; comp.br.uniforms.t.value = rt.texture; comp.br.uniforms.p.value.set(1.5 / rt.width, 1.5 / rt.height); pass(comp.br, bl[0]);
    const blur = (a, z) => { b.t.value = a.texture; b.p.value.set(1 / a.width, 0); pass(comp.bu, z); b.t.value = z.texture; b.p.value.set(0, 1 / a.height); pass(comp.bu, a); }; blur(bl[0], bl[1]); b.t.value = bl[0].texture; b.p.value.set(1.5 / bl[0].width, 0); pass(comp.bu, bl[2]); blur(bl[2], bl[3]);
    const f = comp.fin.uniforms; f.t.value = rt.texture; f.b1.value = bl[0].texture; f.b2.value = bl[2].texture; pass(comp.fin, null);
  };
  /* ---------- əhval: zona + gecə/gündüz ---------- */
  const ZC = K.ZONES.map(z => ({ fog: lin(z.fog), top: lin(z.top), a: lin(z.sand), b: lin(z.sand2), li: z.li })), tc = new T.Color(), tc2 = new T.Color();
  G.mood = (x, z, night, lamplist, dt, focus) => {
    const f = K.World.zoneF(x, z), i = Math.min(4, Math.floor(f)), t = f - i, A = ZC[i], B = ZC[i + 1], k = 1 - night * .74, e = 1 - Math.exp(-dt * 2.5);
    mood.fog.lerp(tc.copy(A.fog).lerp(B.fog, t).multiplyScalar(k * (1 - night * .25)).lerp(tc2.setRGB(.004, .012, .035), night * .35), e); mood.top.lerp(tc.copy(A.top).lerp(B.top, t).multiplyScalar(k * k), e); mood.li = lerp(mood.li, lerp(A.li, B.li, t) * k, e);
    const L = mood.li; scene.fog.color.copy(mood.fog); sky.material.uniforms.k.value = .25 + L * .75; hemi.color.copy(mood.top).lerp(tc.setRGB(.6, .85, 1), .3); hemi.groundColor.copy(mood.fog).multiplyScalar(.8); hemi.intensity = .17 + L * .2;
    sun.color.setRGB(1, .97, .88).lerp(mood.top, .12 + night * .5); sun.intensity = .1 + L * .72; U.uSun.value.copy(sun.color); U.uCaus.value = L * L * .62; U.uGlow.value = .5 + (1 - L) * 2; U.uRim.value.copy(mood.fog).multiplyScalar(1.3); G.mats.forEach(m => m.envMapIntensity = m.userData.env * (.25 + L * .75));
    rays.material.uniforms.c.value.copy(mood.top).multiplyScalar(.2 * L * L); rays.position.set(Math.round(x / 16) * 16, focus.y, Math.round(z / 16) * 16); moteU.c.value.copy(mood.top).multiplyScalar(.4 + L * .5); comp.fin.uniforms.dark.value = 1 - L;
    sun.position.set(focus.x + 16, focus.y + 46, focus.z + 11); sun.target.position.copy(focus); plight.position.set(focus.x, focus.y + 2.6, focus.z); plight.intensity = (1 - L) * .9;
    lamps.forEach((l, n) => { const p = lamplist[n]; l.intensity = p ? (1 - L) * 1.3 : 0; if (p) l.position.set(p[0], p[1], p[2]); }); G.li = L;
  };
  G.sun = () => sun;
  /* ---------- dib səthi: hissə-hissə ---------- */
  function drop(m) { scene.remove(m); m.geometry.dispose(); }
  function makeTerr(cx, cz) {
    const S = K.World.C, n = q.seg, g = new T.PlaneGeometry(S, S, n, n), P = g.attributes.position, C = new Float32Array(P.count * 3), F = new Float32Array(P.count * 2), N = g.attributes.normal, c = new T.Color(), H = K.World.height, ox = (cx + .5) * S, oz = (cz + .5) * S, st = S / n;
    const hs = new Float32Array((n + 3) * (n + 3)); for (let j = 0; j < n + 3; j++) for (let i = 0; i < n + 3; i++) hs[j * (n + 3) + i] = H(cx * S + (i - 1) * st, cz * S + (j - 1) * st);
    for (let j = 0, k = 0; j <= n; j++) for (let i = 0; i <= n; i++, k++) {
      const x = cx * S + i * st, z = cz * S + j * st, o = (j + 1) * (n + 3) + i + 1, y = hs[o]; P.setXYZ(k, x - ox, y, z - oz); v.set(hs[o - 1] - hs[o + 1], 2 * st, hs[o - n - 3] - hs[o + n + 3]).normalize(); N.setXYZ(k, v.x, v.y, v.z);
      const f = K.World.zoneF(x, z), a = Math.min(4, Math.floor(f)), t = f - a, w = clamp(K.World.vn(x * .11, z * .11, 9) * 1.5 - .3 + (1 - v.y) * 3.2, 0, 1); c.copy(ZC[a].a).lerp(ZC[a + 1].a, t).lerp(tc.copy(ZC[a].b).lerp(ZC[a + 1].b, t), w); C[k * 3] = c.r; C[k * 3 + 1] = c.g; C[k * 3 + 2] = c.b;
      const lava = f > 2.5 && f < 3.6 ? K.smooth(.93, .99, 1 - Math.abs(K.World.vn(x * .09, z * .09, 17) * 2 - 1)) * (1 - Math.abs(f - 3)) : 0; if (lava > 0) { C[k * 3] = lerp(c.r, 1, lava); C[k * 3 + 1] = lerp(c.g, .2, lava); C[k * 3 + 2] = lerp(c.b, .03, lava); F[k * 2 + 1] = lava * 1.6; }
    }
    /* PlaneGeometry düzülüşü y aşağı olduğu üçün üçbucaqları özümüz qururuq */
    const I = []; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + 1, d = a + n + 1, e = d + 1; I.push(a, d, b, b, d, e); }
    g.setIndex(I); g.setAttribute('color', new T.BufferAttribute(C, 3)); g.setAttribute('fx', new T.BufferAttribute(F, 2)); g.computeBoundingSphere(); const m = new T.Mesh(g, G.M.sand); m.position.set(ox, 0, oz); m.receiveShadow = true; m.matrixAutoUpdate = false; m.updateMatrix(); scene.add(m); return m;
  }
  /* ---------- çoxaltma (instancing): hər növ bir çağırışda çəkilir ---------- */
  G.kind = (key, geo, m, cap, shadow) => { const o = new T.InstancedMesh(geo, m, cap); o.frustumCulled = false; o.castShadow = !!shadow; o.receiveShadow = true; o.instanceMatrix.setUsage(T.DynamicDrawUsage); o.setColorAt(0, new T.Color(1, 1, 1)); o.count = 0; scene.add(o); inst[key] = o; return o; };
  G.inst = inst; const D = new T.Object3D(), ic = new T.Color();
  G.put = (key, x, y, z, r, s, c, tilt) => { const o = inst[key]; if (!o || o.count >= o.instanceMatrix.count) return -1; D.position.set(x, y, z); D.rotation.set(tilt || 0, r, 0); if (typeof s === 'number') D.scale.set(s, s, s); else D.scale.set(s[0], s[1], s[2]); D.updateMatrix(); const i = o.count++; o.setMatrixAt(i, D.matrix); o.setColorAt(i, c || ic.setRGB(1, 1, 1)); return i; };
  G.flush = key => { const o = inst[key]; o.instanceMatrix.needsUpdate = true; if (o.instanceColor) o.instanceColor.needsUpdate = true; };
  const HUE = { corA: [['#ff5f7e', '#ff9d4a', '#ffd15c', '#c86bff']], corB: [['#ff7ac0', '#8d6bff', '#49d0c0', '#ffb14d']], corC: [['#ff8a5c', '#f0567a', '#8fd06a', '#5fb0ff']], anem: [['#ff7fb0', '#ffc861', '#7fe0ff', '#c89bff']], fan: [['#e0509a', '#ff9040', '#9a5be0']], grass: [['#6fc06a', '#4aa88a', '#a7c45a']], star: [['#ff8b3d', '#e8425a', '#ffd24a']], crys: [['#5fe9ff', '#b07bff', '#6fa8ff', '#ff8be0']], shard: [['#5fe9ff', '#b07bff', '#6fa8ff']], shroom: [['#49f0c8', '#5f9bff', '#c06bff']], weed: [['#7fd35a', '#4fbf86', '#b5cf4a']], kelp: [['#7f9f3a', '#5fae5a', '#9f8f3a']] }; for (const k in HUE) HUE[k] = HUE[k][0].map(lin);
  const white = [new T.Color(1, 1, 1), new T.Color(.86, .86, .9), new T.Color(1.05, .98, .9)];
  let ccx = 1e9, ccz = 1e9, rx = 1e9, rz = 1e9, stat = [];
  G.regStatic = keys => { stat = keys; };
  /* Krab hərəkət etdikcə görünən hissələri yenilə */
  G.follow = (x, z, alive, all) => {
    const S = K.World.C, cx = Math.floor(x / S), cz = Math.floor(z / S), Rr = q.view; if (cx !== ccx || cz !== ccz) { ccx = cx; ccz = cz; G.dirty = true; G.terrWait = true; }
    if (G.terrWait) { let left = all ? 99 : 2; const want = []; for (let d = 0; d <= Rr; d++) for (let i = -d; i <= d; i++) for (let j = -d; j <= d; j++) if (Math.max(Math.abs(i), Math.abs(j)) === d) want.push([cx + i, cz + j]); G.terrWait = false; for (const w of want) { const id = w[0] + ',' + w[1]; if (!terr.has(id)) { if (left-- <= 0) { G.terrWait = true; break; } terr.set(id, makeTerr(w[0], w[1])); } } terr.forEach((m, id) => { const a = id.split(','); if (Math.max(Math.abs(a[0] - cx), Math.abs(a[1] - cz)) > Rr + 1) { drop(m); terr.delete(id); } }); }
    if (Math.abs(x - rx) + Math.abs(z - rz) > 7) G.dirty = true; if (!G.dirty) return; G.dirty = false; rx = x; rz = z; const near = G.q === 2 ? 30 : 20; stat.forEach(k => inst[k].count = 0);
    for (let i = -Rr; i <= Rr; i++) for (let j = -Rr; j <= Rr; j++) {
      if (i * i + j * j > Rr * Rr + 2) continue; const c = K.World.chunk(cx + i, cz + j); for (const n of c.nodes) { if (!alive(n)) continue; const h = HUE[n.t] || white; G.put(inst[n.t + '_'] && Math.hypot(n.x - x, n.z - z) > near ? n.t + '_' : n.t, n.x, n.y - .08, n.z, n.r, n.s, h[n.h * h.length | 0]); }
      const dn = c.dec.length * q.dec; for (let k = 0; k < dn; k++) { const d = c.dec[k], h = HUE[d.t] || white; if (!alive(d, 1)) continue; G.put(d.t, d.x, d.y - .04, d.z, d.r, d.s, h[d.h * h.length | 0]); }
    }
    stat.forEach(G.flush);
  };
  G.reset = () => { terr.forEach(drop); terr.clear(); ccx = ccz = 1e9; G.dirty = true; };
  /* Yerdəki işarə halqaları */
  G.ring = (r, c, w) => { const m = new T.Mesh(new T.RingGeometry(r * (1 - (w || .12)), r, 48).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: lin(c), transparent: true, opacity: .8, depthTest: false, depthWrite: false, fog: false })); m.renderOrder = 4; return m; };
  /* Tikili kartları üçün kiçik şəkil */
  G.thumb = (geo, m, n) => { n = n || 128; const s = new T.Scene(), c = new T.PerspectiveCamera(30, 1, .1, 60), t = new T.WebGLRenderTarget(n, n, { type: T.UnsignedByteType }), o = new T.Mesh(geo, m); geo.computeBoundingBox(); const b = geo.boundingBox, z = b.getSize(new V3()).length(), ce = b.getCenter(new V3()); s.environment = scene.environment; s.add(o, new T.HemisphereLight(0xcff4ff, 0x7a6248, 1.1)); const l = new T.DirectionalLight(0xffffff, 1.7); l.position.set(3, 5, 4); s.add(l); c.position.set(ce.x + z * 1.05, ce.y + z * .85, ce.z + z * 1.35); c.lookAt(ce); const cc = U.uCaus.value; U.uCaus.value = 0; R.setClearColor(0, 0); R.setRenderTarget(t); R.clear(); R.render(s, c); const px = new Uint8Array(n * n * 4); R.readRenderTargetPixels(t, 0, 0, n, n, px); R.setRenderTarget(null); U.uCaus.value = cc; t.dispose();
    const cv = document.createElement('canvas'); cv.width = cv.height = n; const x = cv.getContext('2d'), im = x.createImageData(n, n); for (let y = 0; y < n; y++) for (let i = 0; i < n; i++) { const a = ((n - 1 - y) * n + i) * 4, d = (y * n + i) * 4; for (let k = 0; k < 3; k++) im.data[d + k] = 255 * Math.pow(px[a + k] / 255, 1 / 2.2); im.data[d + 3] = px[a + 3]; } x.putImageData(im, 0, 0); return cv.toDataURL(); };
})();
