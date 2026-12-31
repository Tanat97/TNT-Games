/* PEYİN FERMASI — qrafika, birinci şəxs idarəetmə, səs, interfeys.
   Modellər, teksturlar və hissəcik şəkilləri Blender-də hazırlanıb (assets/), məntiq sim.js-dədir. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { Timer } from 'three/addons/misc/Timer.js';
import * as D from './data.js';
import * as Sim from './sim.js';

const $ = id => document.getElementById(id);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const ease = (rate, dt) => 1 - Math.exp(-rate * dt);
const PI = Math.PI;
const TOUCH = matchMedia('(pointer:coarse)').matches || ('ontouchstart' in window && innerWidth < 1000);
document.body.classList.toggle('touch', TOUCH);
const V = '?v=4';
const fmt = v => (Math.round(v * 10) / 10).toLocaleString('az').replace(/\u00a0/g, ' ');
const money = v => Math.floor(v).toLocaleString('az').replace(/\u00a0/g, ' ');
const stars = n => '★'.repeat(n);

/* ---------- ayarlar və yaddaş ---------- */
const SKEY = 'peyin-set', KEY = 'peyin-1';
const SV = Object.assign({ snd: true, q: 'hi', sens: 1 }, (() => { try { return JSON.parse(localStorage.getItem(SKEY)) || {}; } catch (e) { return {}; } })());
const saveSV = () => { try { localStorage.setItem(SKEY, JSON.stringify(SV)); } catch (e) { /* bağlı */ } };
const HI = SV.q === 'hi', SH = true;      // kölgə hər iki rejimdə var; yüksək rejimdə əlavə bloom və 2048 kölgə xəritəsi
const PR_MAX = Math.min(devicePixelRatio || 1, HI ? 2 : 1.5);
let pr = PR_MAX;
let played = 0;
function readSave() { try { const o = JSON.parse(localStorage.getItem(KEY)); if (!o || !o.d) return null; played = +o.n || 0; return JSON.parse(o.d); } catch (e) { return null; } }

/* ---------- render ---------- */
const canvas = $('cv');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); }
catch (e) { $('ldT').textContent = 'Bu cihazda 3D qrafika (WebGL) işləmir.'; throw e; }
renderer.setPixelRatio(pr);
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = SH;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.05, 1500);
scene.add(camera);
// alətlər (araba, kürək) ayrıca səhnədə çəkilir: dünya həndəsəsi heç vaxt onların içindən keçmir
const vmScene = new THREE.Scene(), vmCam = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.02, 20);
vmScene.add(vmCam);
function fitFov() {
  // portret ekranda üfüqi görüş bucağı çox daralmasın (hasar, inək ekranı doldurmasın)
  const a = innerWidth / innerHeight, hf = 64 * PI / 180;
  const v = a >= 1 ? 70 : clamp(2 * Math.atan(Math.tan(hf / 2) / a) * 180 / PI, 70, 88);
  for (const c of [camera, vmCam]) { c.aspect = a; c.fov = v; c.updateProjectionMatrix(); }
}
fitFov();
const FOG_DAY = new THREE.Color(0xc9d6dc), FOG_NIGHT = new THREE.Color(0x2a3850), FOG_DAWN = new THREE.Color(0xe8c8a8);
scene.fog = new THREE.FogExp2(FOG_DAY.clone(), 0.0011);
const hemi = new THREE.HemisphereLight(0xcfe0ff, 0x5a5236, 0.75);
scene.add(hemi);
const vmHemi = new THREE.HemisphereLight(0xcfe0ff, 0x5a5236, 0.75), vmSun = new THREE.DirectionalLight(0xffe2b8, 2.6);
vmScene.add(vmHemi, vmSun, vmSun.target);
const sun = new THREE.DirectionalLight(0xffe2b8, 2.6);
const SUN0 = new THREE.Vector3(0.76, 0.375, -0.532).normalize();     // Blender-dəki günəşlə eyni (render_farm.py)
sun.castShadow = SH;
sun.shadow.mapSize.set(HI ? 2048 : 1024, HI ? 2048 : 1024);
Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 140 });
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; sun.shadow.radius = 3;
scene.add(sun, sun.target);
window.PF = { renderer, scene, camera, vmScene, vmCam };
let composer = null;
if (HI) {
  const rt = new THREE.WebGLRenderTarget(innerWidth * pr, innerHeight * pr, { samples: 4, type: THREE.HalfFloatType });
  composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, camera));
  const vp = new RenderPass(vmScene, vmCam); vp.clear = false; vp.clearDepth = true; composer.addPass(vp);
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(innerWidth / 2, innerHeight / 2), 0.45, 0.4, 0.9));
  composer.addPass(new OutputPass());
}
addEventListener('resize', () => {
  fitFov();
  renderer.setSize(innerWidth, innerHeight); if (composer) { composer.setPixelRatio(pr); composer.setSize(innerWidth, innerHeight); }
});

/* ---------- yükləmə ---------- */
const prog = {};
const bar = () => { const v = Object.values(prog); $('ldB').style.width = Math.round(v.reduce((a, b) => a + b, 0) / 8 * 100) + '%'; };
const gl = new GLTFLoader(), tl = new THREE.TextureLoader();
const loadGLB = (u, k) => new Promise((res, rej) => gl.load(u + V, g => { prog[k] = 1; bar(); res(g); }, x => { if (x.total) { prog[k] = x.loaded / x.total; bar(); } }, rej));
const loadTex = (u, k) => new Promise((res, rej) => tl.load(u + V, t => { prog[k] = 1; bar(); res(t); }, undefined, rej));
let L, farmG, propsG, T = {};
async function load() {
  const r = await Promise.all([
    fetch('assets/farm.json' + V).then(x => x.json()).then(j => { prog.j = 1; bar(); return j; }),
    loadGLB('assets/farm.glb', 'f'), loadGLB('assets/props.glb', 'p'),
    loadTex('assets/env.jpg', 'e'), loadTex('assets/sky.jpg', 's'), loadTex('assets/puff.png', 'u'), loadTex('assets/fly.png', 'y'), loadTex('assets/heart.png', 'h')
  ]);
  [L, farmG, propsG, T.env, T.sky, T.puff, T.fly, T.heart] = r;
}

/* ---------- prototiplər ---------- */
const P = {};
function setupProtos() {
  for (const o of propsG.scene.children) { o.position.set(0, 0, 0); P[o.name] = o; }
  propsG.scene.traverse(o => { if (o.isMesh) { o.castShadow = SH; o.receiveShadow = SH; } });
}
const part = (root, n) => root.getObjectByName(n);
function clone(name, tint) {
  const o = P[name].clone(true);
  if (tint) o.traverse(m => { if (m.isMesh && m.material && m.material.name === 'M_Paint') { m.material = m.material.clone(); m.material.color.set(tint); } });
  return o;
}
/* bir prototipin hissələrindən InstancedMesh qurur: bir növ = bir çəkiliş.
   sub verilibsə yalnız o alt obyekt (məs. Belt_Surf), verilməyibsə alt obyektlərsiz gövdə */
const SUB = /_(Surf|Feed|Load|Ram|Bricks|Drum|Rotor|Sign|Face|Body|Head|Tail|Leg_[FB][LR])$/;
function makeInst(name, max, sub) {
  const root = P[name], node = sub && sub !== name ? root.getObjectByName(sub) : root, meshes = [], tmp = new THREE.Matrix4();
  root.updateMatrixWorld(true);
  const walk = o => {
    if (o !== node && SUB.test(o.name) && !(o.isMesh && o.parent && o.parent.name === o.name.replace(/_\d+$/, ''))) return;
    if (o.isMesh) {
      const m = new THREE.InstancedMesh(o.geometry, o.material, max);
      m.count = 0; m.castShadow = SH; m.receiveShadow = SH; m.frustumCulled = false;
      m.userData.local = tmp.copy(root.matrixWorld).invert().multiply(o.matrixWorld).clone();
      meshes.push(m); scene.add(m);
    }
    o.children.forEach(walk);
  };
  walk(node);
  const M = new THREE.Matrix4();
  return {
    meshes, n: 0,
    set(i, mat) { for (const m of meshes) { M.multiplyMatrices(mat, m.userData.local); m.setMatrixAt(i, M); } },
    done(n) { this.n = n; for (const m of meshes) { m.count = n; m.instanceMatrix.needsUpdate = true; } }
  };
}
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1), _up = new THREE.Vector3(0, 1, 0);
const mat4 = (x, y, z, ry, sx = 1, sy = sx, sz = sx) => { _e.set(0, ry, 0); _q.setFromEuler(_e); return _m.compose(_v.set(x, y, z), _q, _s.set(sx, sy, sz)); };

/* ---------- mətnli lövhələr (canvas tekstura) ---------- */
function signTex(lines, w = 512, h = 192, bg = '#f2ead8') {
  // 2x çözünürlük: yaxından da kəskin oxunsun
  const k = 2, c = document.createElement('canvas'); c.width = w * k; c.height = h * k; const g = c.getContext('2d'); g.scale(k, k);
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  g.strokeStyle = '#5a4020'; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  lines.forEach(([t, size, col], i) => { g.fillStyle = col || '#3a2810'; g.font = `900 ${size}px Rubik, Arial, sans-serif`; g.fillText(t, w / 2, h * (i + 0.5) / lines.length + (lines.length === 1 ? 0 : 4)); });
  // Blender lövhələrinin UV-si glTF qaydasındadır (V aşağıdan yuxarı deyil): kətan çevrilmədən yüklənir, yoxsa yazı tərs çıxır
  const tx = new THREE.CanvasTexture(c); tx.flipY = false; tx.colorSpace = THREE.SRGBColorSpace;
  tx.anisotropy = renderer && renderer.capabilities ? renderer.capabilities.getMaxAnisotropy() : 4; return tx;
}
function setFace(obj, faceName, lines, w, h) {
  const f = part(obj, faceName); if (!f) return;
  f.material = new THREE.MeshStandardMaterial({ map: signTex(lines, w, h), roughness: 0.8 });
}

/* ---------- dünya ---------- */
// torpaq sahələri ayrıca düzbucaqlı deyil: otun içinə yumşaq, nizamsız kənarla qarışır (splat maska)
function splatMud(ground, patches) {
  if (!ground || !patches.length) return;
  const N = 512, E = 80, px = 2 * E / N, a = new Float32Array(N * N), b = new Float32Array(N * N), bx = new THREE.Box3();
  for (const o of patches) {
    o.updateWorldMatrix(true, false); bx.setFromObject(o);
    const i0 = Math.max(0, Math.floor((bx.min.x + E) / px)), i1 = Math.min(N - 1, Math.ceil((bx.max.x + E) / px));
    const j0 = Math.max(0, Math.floor((bx.min.z + E) / px)), j1 = Math.min(N - 1, Math.ceil((bx.max.z + E) / px));
    for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) a[j * N + i] = 1;
    o.visible = false;
  }
  const blur = (s, d, r, h) => { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let t = 0, n = 0; for (let k = -r; k <= r; k++) { const u = h ? x + k : y + k; if (u < 0 || u >= N) continue; t += h ? s[y * N + u] : s[u * N + x]; n++; } d[y * N + x] = t / n; } };
  for (let p = 0; p < 2; p++) { blur(a, b, 4, true); blur(b, a, 4, false); }
  const data = new Uint8Array(N * N * 4);
  for (let k = 0; k < N * N; k++) { const v = Math.round(a[k] * 255); data[k * 4] = data[k * 4 + 1] = data[k * 4 + 2] = v; data[k * 4 + 3] = 255; }
  const mask = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
  mask.magFilter = mask.minFilter = THREE.LinearFilter; mask.needsUpdate = true;
  const pm = patches[0].material, mud = pm.map, mudN = pm.normalMap;
  const gm = ground.material;
  gm.onBeforeCompile = sh => {
    sh.uniforms.uMask = { value: mask }; sh.uniforms.uMud = { value: mud }; sh.uniforms.uMudN = { value: mudN || mud };
    sh.vertexShader = 'varying vec3 vGW;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n  vGW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = 'varying vec3 vGW;\nuniform sampler2D uMask, uMud, uMudN;\n' + sh.fragmentShader
      .replace('#include <map_fragment>', `#include <map_fragment>
  vec2 mUv = (vGW.xz + ${E.toFixed(1)}) / ${(2 * E).toFixed(1)};
  float mk = texture2D(uMask, mUv).r;
  float nz = texture2D(uMud, vGW.xz * 0.045).g + texture2D(uMud, vGW.xz * 0.19).r * 0.6;
  mk = smoothstep(0.38, 0.62, mk + (nz - 0.55) * 0.42);
  if (any(lessThan(mUv, vec2(0.0))) || any(greaterThan(mUv, vec2(1.0)))) mk = 0.0;
  vec3 mudC = texture2D(uMud, vGW.xz / 3.0).rgb;
  diffuseColor.rgb = mix(diffuseColor.rgb, mudC, mk);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n  roughnessFactor = mix(roughnessFactor, 0.86, mk);');
  };
  gm.needsUpdate = true;
}

const anim = { windows: [], warm: [], belts: [], tuft: null };
const colliders = { circ: [], box: [], seg: [], pc: [], pb: [] };
function setupWorld() {
  for (const t of [T.env, T.sky]) { t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace; }
  scene.background = T.sky;
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromEquirectangular(T.env).texture;
  scene.environmentIntensity = 0.7;
  vmScene.environment = scene.environment;
  pm.dispose();
  const W = farmG.scene;
  let ground = null; const patches = [];
  W.children.filter(o => /^P_/.test(o.name)).forEach(o => W.remove(o));     // Blender prototipləri (instancing mənbəyi)
  W.traverse(o => {
    if (!o.isMesh) return;
    const nm = o.material && o.material.name;
    if (/^(Ground|Lane|Yard|Road|Pad_|Path_|PenMud|GateMud)/.test(o.name)) { o.receiveShadow = SH; if (o.name === 'Ground') ground = o; else patches.push(o); }
    else if (!/Mountains/.test(o.name)) { o.castShadow = SH; o.receiveShadow = SH; }
    if (nm === 'M_Window') anim.windows.push(o.material);
    if (o.isInstancedMesh) {
      o.frustumCulled = false;
      const isTree = /Walnut|Poplar/.test(nm || '') || /Walnut|Poplar/.test(o.name) || /WalnutLeaf|PoplarLeaf|Bark/.test(nm || '');
      if (/^M_Tuft/.test(nm || '')) { o.castShadow = false; o.receiveShadow = SH; anim.tuft = o; }
      if (isTree || nm === 'M_Hay' || nm === 'M_Rock') {
        const r = nm === 'M_Hay' ? 1.0 : nm === 'M_Rock' ? 0.4 : 0.45;
        for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, _m); _v.setFromMatrixPosition(_m); if (Math.abs(_v.x) < 80 && Math.abs(_v.z) < 80) colliders.circ.push({ x: _v.x, z: _v.z, r }); }
      }
    }
  });  splatMud(ground, patches);

  scene.add(W);
  const box = (c, w, d) => colliders.box.push({ x0: c[0] - w / 2, x1: c[0] + w / 2, z0: c[1] - d / 2, z1: c[1] + d / 2 });
  box(L.barn, 12.3, 9.3); box(L.house, 10.2, 7.2); box([L.house[0], L.house[1] + 4.2], 10.2, 1.4);
  colliders.circ.push({ x: L.well[0], z: L.well[1], r: 1.0 });
}

/* ---------- oyun vəziyyəti ---------- */
let G, S, A;          // Sim, state, actions

/* ---------- onlayn: 4 nəfərədək bir fermada ----------
   Fermanı otağı quran hesablayır (sim.js) və hər 0,3 saniyədə hamıya göndərir. Qonaq öz fermerini idarə edir,
   arabası özünə məxsusdur; yığmaq, satmaq, almaq kimi əməlləri əvvəl öz nüsxəsində göstərir, sonra otaq sahibinə
   göndərir. Səsli söhbəti platforma bu otağın adı ilə özü açır (tnt.js, voice.js). */
const N = window.PNet || { on: false, host: false, seats: [], hooks: {} };
const guest = () => N.on && !N.host;
let own = null, RG = null, myBar = [], hostBars = {}, Aguest = null, snapT = 0, stT = 0, wKey = '', wT = 0;
const gone = new Map();      // qonağın indicə yığdığı peyinlər: köhnə snapshot onları geri qaytarmasın
const BAR_F = new Set(['collect', 'sell', 'toHopper', 'fromHopper']);
const OK_F = new Set(['collect', 'sell', 'toHopper', 'fromHopper', 'fill', 'pet', 'setFeed', 'buyFeed', 'buyCow', 'sellCow', 'buyPen', 'buyPenItem', 'buyRobot', 'build', 'upgrade', 'setRoute', 'spread', 'sellBags']);
const SEATC = ['#2f8fd8', '#e0553a', '#3ab86a', '#d9a520'];
const packS = () => JSON.stringify(S, (k, v) => typeof v === 'number' ? Math.round(v * 100) / 100 : k === 'barrow' ? [] : v);
const okArg = v => typeof v === 'number' ? isFinite(v) : typeof v === 'string' ? v.length < 30 : typeof v === 'boolean' ? true : Array.isArray(v) && v.length <= 60 && v.every(x => typeof x === 'number' && isFinite(x));
function hostRun(i, f, a) {
  if (!OK_F.has(f) || !Array.isArray(a) || a.length > 3 || !a.every(okArg)) return;
  const bar = BAR_F.has(f); let keep = null;
  if (bar) { keep = S.barrow; S.barrow = hostBars[i] || (hostBars[i] = []); }
  try { A[f](...a); } catch (e) { console.warn('qonaq əməli', f, e); }
  if (bar) { hostBars[i] = S.barrow; S.barrow = keep; N.to(i, { k: 'bar', b: hostBars[i] }); }
  save();
}
function guestActs() {
  const P = {};
  for (const f of Object.keys(own.A)) P[f] = (...a) => {
    if (!RG) return false;
    RG.S.barrow = myBar; let r = false;
    try { r = RG.act[f](...a); } catch (e) { r = false; }
    myBar = RG.S.barrow; S.barrow = myBar;
    if (OK_F.has(f) && r) { N.ask({ q: 'a', f, a }); if (f === 'collect') a[0].forEach(id => gone.set(id, Date.now())); }
    return r;
  };
  return P;
}
function takeSnap(js) {
  let s; try { s = JSON.parse(js); } catch (e) { return; }
  if (!s || !Array.isArray(s.pens) || !s.stock) return;
  const t = RG ? RG.S.t : null;
  const now = Date.now(); for (const [id, t] of gone) if (now - t > 2500) gone.delete(id);
  if (gone.size && Array.isArray(s.pats)) s.pats = s.pats.filter(q => !gone.has(q.id));
  s.barrow = myBar; RG = Sim.create(L, s);
  if (G !== RG) { const keep = G && G !== own.G ? G.ev : []; RG.ev.push(...keep); }
  const first = G === own.G; G = RG; S = RG.S; A = Aguest || (Aguest = guestActs());
  if (first) resetEnts();
  if (t != null && Math.abs(S.t - t) < 2) S.t = t;      // heyvan animasiyası sıçramasın
}
function worldKey() { return S.pens.map(p => [p.own, p.conveyor, p.big, p.grow, p.autofeed].map(Number).join('')).join('|') + JSON.stringify(S.b) + (S.robo2 ? 1 : 0); }
function resetEnts() {
  for (const e of ents.cows.values()) scene.remove(e.o); ents.cows.clear();
  for (const e of ents.robots.values()) scene.remove(e.o); ents.robots.clear();
  beltKey = ''; refreshWorld(); wKey = worldKey();
}
function backHome() {
  myBar = []; RG = null; Aguest = null; hostBars = {};
  if (own && S !== own.S) { G = own.G; S = own.S; A = own.A; resetEnts(); }
  for (const i of [...remotes.keys()]) dropRemote(i);
}
/* digər oyunçular: sadə fermer fiquru, əlində araba, başının üstündə adı */
const remotes = new Map();
function nameTag(t, col) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d');
  g.fillStyle = 'rgba(20,16,8,.7)'; g.beginPath(); g.roundRect(4, 8, 248, 48, 18); g.fill();
  g.fillStyle = col; g.beginPath(); g.arc(30, 32, 9, 0, 7); g.fill();
  g.fillStyle = '#fff'; g.font = '700 28px Rubik, Arial, sans-serif'; g.textBaseline = 'middle'; g.fillText(t.slice(0, 14), 48, 33);
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, depthTest: false, transparent: true })); sp.scale.set(1.6, 0.4, 1); sp.renderOrder = 5; return sp;
}
function remote(i) {
  let r = remotes.get(i); if (r) return r;
  const col = SEATC[i] || '#888', o = new THREE.Group();
  const cloth = new THREE.MeshStandardMaterial({ color: col, roughness: 0.8 }), skin = new THREE.MeshStandardMaterial({ color: 0xd9a37a, roughness: 0.7 });
  const denim = new THREE.MeshStandardMaterial({ color: 0x3a4a6a, roughness: 0.9 }), straw = new THREE.MeshStandardMaterial({ color: 0xd8b860, roughness: 0.85 });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.26, 0.55, 4, 12), cloth); body.position.y = 1.1;
  const legs = [-0.12, 0.12].map(x => { const l = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.55, 3, 8), denim); l.position.set(x, 0.42, 0); return l; });
  const arms = [-0.33, 0.33].map(x => { const a = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.45, 3, 8), cloth); a.position.set(x, 1.05, -0.22); a.rotation.x = -1.1; return a; });
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 12), skin); head.position.y = 1.62;
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.36, 0.03, 20), straw); brim.position.y = 1.74;
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.18, 0.16, 16), straw); crown.position.y = 1.83;
  o.add(body, ...legs, ...arms, head, brim, crown);
  o.traverse(m => { if (m.isMesh) { m.castShadow = SH; m.receiveShadow = SH; } });
  const bw = clone('Barrow'); bw.rotation.y = PI; bw.position.set(0, 0, -1.0); o.add(bw);
  const bl = part(bw, 'Barrow_Load');
  const seat = N.seats[i]; const tag = nameTag(seat ? seat.name : 'Oyunçu', col); tag.position.y = 2.25; o.add(tag);
  scene.add(o);
  r = { o, legs, bl, tag, x: 0, z: 0, yaw: 0, tx: 0, tz: 0, tyaw: 0, n: 0, seen: 0, ph: 0, name: seat ? seat.name : '' };
  remotes.set(i, r); return r;
}
function dropRemote(i) { const r = remotes.get(i); if (r) { scene.remove(r.o); remotes.delete(i); } }
function syncRemotes(dt) {
  for (const [i, r] of remotes) {
    if (!N.on || !N.seats[i] || i === N.me) { dropRemote(i); continue; }
    if (N.seats[i].name !== r.name) { r.o.remove(r.tag); r.tag = nameTag(N.seats[i].name, SEATC[i]); r.tag.position.y = 2.25; r.o.add(r.tag); r.name = N.seats[i].name; }
    const k = ease(12, dt), ox = r.x, oz = r.z;
    r.x += (r.tx - r.x) * k; r.z += (r.tz - r.z) * k;
    let d = r.tyaw - r.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); r.yaw += d * k;
    const mv = Math.hypot(r.x - ox, r.z - oz) / Math.max(dt, 1e-3); r.ph += dt * (mv > 0.3 ? 9 : 0);
    r.legs[0].rotation.x = Math.sin(r.ph) * 0.5 * (mv > 0.3 ? 1 : 0); r.legs[1].rotation.x = -r.legs[0].rotation.x;
    r.o.position.set(r.x, 0, r.z); r.o.rotation.y = r.yaw;
    if (r.bl) { r.bl.visible = r.n > 0; r.bl.scale.set(1, Math.max(0.05, Math.min(1, r.n / 12)) * 1.4, 1); }
  }
}
function net(dt) {
  if (!N.on) return;
  stT -= dt; if (stT <= 0) { stT = 0.08; N.state([+me.x.toFixed(2), +me.z.toFixed(2), +me.yaw.toFixed(2), +me.pitch.toFixed(2), S.barrow.length, me.scoop > 0.5 ? 1 : 0]); }
  if (!N.host) return;
  snapT -= dt; if (snapT <= 0) { snapT = 0.3; N.flow({ k: 'S', s: packS() }); }
}
const ents = { cows: new Map(), robots: new Map(), pens: [], machines: {}, markers: {}, sale: null, sorter: null, belts: {}, lamps: [] };
let patInst = [], itemInst, beltFrame, beltSurf, fencePost, fenceRail;

function penGeo(i) { return L.pens[i]; }
function buildStatic() {
  // qəbul məntəqəsi, paylayıcı yeri, lampalar
  const sp = clone('SalePoint'); sp.position.set(L.sale[0], 0, L.sale[1]); scene.add(sp); ents.sale = sp;
  setFace(sp, 'Sale_Sign', [['QƏBUL MƏNTƏQƏSİ', 50], [D.VAL.slice(1).map((v, i) => (i + 1) + '★ ' + v + '₼').join('   '), 30, '#7a4a10']], 1024, 300);
  colliders.box.push({ x0: L.sale[0] - 1.8, x1: L.sale[0] + 1.8, z0: L.sale[1] - 1.0, z1: L.sale[1] + 0.2 });
  for (const [x, z] of L.lamps) { const l = clone('LampPost'); l.position.set(x, 0, z); l.rotation.y = x < 0 ? PI / 2 : -PI / 2; scene.add(l); colliders.circ.push({ x, z, r: 0.2 }); }
  P.LampPost.traverse(o => { if (o.isMesh && o.material.name === 'M_Warm') anim.warm.push(o.material); });
  // fence, pat, belt instance pools
  fencePost = makeInst('FencePost', 200); fenceRail = makeInst('FenceRail', 200);
  patInst = ['Pat1', 'Pat2', 'Pat3'].map(n => makeInst(n, 200));
  itemInst = makeInst('Pat2', 300);
  beltFrame = makeInst('Belt', 260, 'Belt'); beltSurf = makeInst('Belt', 260, 'Belt_Surf');
  const bm = beltSurf.meshes[0] && beltSurf.meshes[0].material;
  if (bm && bm.map) { bm.map.wrapS = bm.map.wrapT = THREE.RepeatWrapping; anim.beltMat = bm; }
  for (const m of patInst.concat([itemInst])) m.meshes.forEach(x => { x.castShadow = SH; x.receiveShadow = SH; });
}

/* otlaqlar: hasar, yemlik, suluq, toplama qutusu, satılıq lövhəsi */
function buildPens() {
  let np = 0, nr = 0;
  colliders.seg = []; colliders.pc = []; colliders.pb = [];
  ents.pens.forEach(e => e && e.g && scene.remove(e.g));
  ents.pens = [];
  L.pens.forEach((pg, i) => {
    const pen = S.pens[i], g = new THREE.Group(), e = { g };
    const [cx, cz] = pg.c, hw = pg.w / 2, hd = pg.d / 2, gx = pg.gate[0];
    if (pen.own) {
      const C = [[cx - hw, cz - hd], [cx + hw, cz - hd], [cx + hw, cz + hd], [cx - hw, cz + hd]];
      for (let s = 0; s < 4; s++) {
        const a = C[s], b = C[(s + 1) % 4], len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(len / 2), ux = (b[0] - a[0]) / len, uz = (b[1] - a[1]) / len;
        const gateSide = Math.abs(a[0] - gx) < 0.1 && Math.abs(b[0] - gx) < 0.1;
        for (let k = 0; k < n; k++) {
          const x = a[0] + ux * len * k / n, z = a[1] + uz * len * k / n, x2 = a[0] + ux * len * (k + 1) / n, z2 = a[1] + uz * len * (k + 1) / n;
          fencePost.set(np++, mat4(x, 0, z, 0));
          const inGate = gateSide && Math.abs((z + z2) / 2 - pg.gate[1]) < 1.6;
          if (!inGate) {
            const ang = Math.atan2(-(z2 - z), x2 - x);
            fenceRail.set(nr++, mat4(x, 0, z, ang, len / n / 2, 1, 1));
            colliders.seg.push([x, z, x2, z2]);
          }
        }
      }
      const tr = clone('Trough'); tr.position.set(pg.trough[0], 0, pg.trough[1]); g.add(tr); e.trough = tr; e.feed = part(tr, 'Trough_Feed');
      colliders.pb.push({ x0: pg.trough[0] - 1.05, x1: pg.trough[0] + 1.05, z0: pg.trough[1] - 0.4, z1: pg.trough[1] + 0.4 });
      const wt = clone('WaterTrough'); wt.position.set(pg.water[0], 0, pg.water[1]); wt.rotation.y = PI / 2; g.add(wt);
      const hp = clone('Hopper'); hp.position.set(pg.hopper[0], 0, pg.hopper[1]); hp.rotation.y = gx < 0 ? PI / 2 : -PI / 2; g.add(hp); e.hopper = hp; e.load = part(hp, 'Hopper_Load');
      colliders.pc.push({ x: pg.hopper[0], z: pg.hopper[1], r: 0.85 });
    } else {
      const sb = clone('SignBoard'); sb.position.set(gx + (gx < 0 ? 0.9 : -0.9), 0, pg.gate[1]); sb.rotation.y = gx < 0 ? PI / 2 : -PI / 2; g.add(sb); e.sign = sb;
      setFace(sb, 'SignBoard_Face', [['SATILIR', 64, '#8a2a10'], [`${money(D.PEN_PRICE[i])}₼ · səviyyə ${D.PEN_LVL[i]}`, 40]], 512, 192);
    }
    scene.add(g); ents.pens.push(e);
  });
  fencePost.done(np); fenceRail.done(nr);
}

/* tikililər: tikilməyibsə, yerində lövhə dayanır */
const MNAME = { press: 'Press', mixer: 'Mixer', biogas: 'Biogas', windmill: 'Windmill' };
const MCOL = { press: '#3f7d3a', mixer: '#c8742a', biogas: '#5a7a8a', windmill: '#a03a2a', sorter: '#d6a21e' };
function faceSorter(x, z) { const dx = L.sorter[0] - x, dz = L.sorter[1] - z, l = Math.hypot(dx, dz); return Math.atan2(-dx / l, -dz / l); }
function buildMachines() {
  for (const k of ['sorter', 'press', 'mixer', 'biogas', 'windmill']) {
    const pos = k === 'sorter' ? L.sorter : L.pads[k];
    const have = S.b[k], e = ents.machines[k];
    if (have && !e) {
      if (ents.markers[k]) { scene.remove(ents.markers[k]); ents.markers[k] = null; }
      const o = clone(k === 'sorter' ? 'Sorter' : MNAME[k], MCOL[k]);
      o.position.set(pos[0], 0, pos[1]);
      o.rotation.y = k === 'windmill' ? 0 : k === 'sorter' ? 0 : faceSorter(pos[0], pos[1]);
      scene.add(o);
      ents.machines[k] = { o, ram: part(o, 'Press_Ram'), drum: part(o, 'Mixer_Drum'), rotor: part(o, 'Windmill_Rotor'), bricks: part(o, 'Press_Bricks'), t: 0 };
      if (ents.machines[k].bricks) ents.machines[k].bricks.visible = false;
      colliders.circ.push({ x: pos[0], z: pos[1], r: { sorter: 1.0, press: 1.3, mixer: 1.2, biogas: 2.5, windmill: 1.6 }[k], m: k });
      if (k === 'biogas') { const gen = new THREE.Vector3(3.6, 0, 0).applyAxisAngle(_up, o.rotation.y); colliders.circ.push({ x: pos[0] + gen.x, z: pos[1] + gen.z, r: 0.9, m: k }); }
    } else if (!have && !ents.markers[k]) {
      const b = D.BUILD[k], sb = clone('SignBoard');
      sb.position.set(pos[0], 0, pos[1] + (k === 'sorter' ? 0 : 1.5)); sb.rotation.y = 0; scene.add(sb);
      setFace(sb, 'SignBoard_Face', [['TİKİNTİ YERİ', 34, '#6a5a3c'], [b.name, 52], [`${money(b.price)}₼ · səviyyə ${b.lvl}`, 34, '#7a4a10']], 512, 220);
      ents.markers[k] = sb;
    }
  }
}

/* konveyerlər: xətt açıqdırsa 1 m-lik seqmentlərlə düzülür */
let beltKey = '';
function buildBelts() {
  const on = k => k[0] === 'h' ? S.pens[+k[1]].conveyor && S.b.sorter : k === 'sale' ? S.b.sorter : S.b[k];
  const keys = Object.keys(G.G.lines).filter(on), key = keys.join(',');
  if (key === beltKey) return; beltKey = key;
  let n = 0;
  for (const k of keys) {
    const Pth = G.G.lines[k];
    for (let s = 0; s < Pth.len - 0.01; s += 1) {
      const [x, z, h] = Sim.pointAt(Pth, s), seg = Math.min(1, Pth.len - s);
      const m = mat4(x, 0, z, h, 1, 1, seg);
      beltFrame.set(n, m); beltSurf.set(n, m); n++;
    }
  }
  beltFrame.done(n); beltSurf.done(n);
}

/* ---------- inəklər ---------- */
function makeCow(c) {
  const o = P.Cow.clone(true); let hide = null; P.Cow.traverse(m => { if (!hide && m.isMesh && m.material.name === 'M_Hide') hide = m.material; }); const mat = hide.clone();
  mat.color.set(c.col);
  o.traverse(m => { if (m.isMesh && m.material.name === 'M_Hide') m.material = mat; });
  const legs = ['FL', 'FR', 'BL', 'BR'].map(n => part(o, 'Cow_Leg_' + n));
  const e = { o, head: part(o, 'Cow_Head'), tail: part(o, 'Cow_Tail'), legs, ph: Math.random() * 6, px: c.x, pz: c.z, hd: 0 };
  e.headRx = e.head ? e.head.rotation.x : 0;
  o.position.set(c.x, 0, c.z); o.rotation.y = c.h;
  const s = 0.92 + (c.id % 5) * 0.035; o.scale.setScalar(s);
  scene.add(o); return e;
}
function syncCows(dt) {
  const seen = new Set();
  S.pens.forEach(pen => pen.cows.forEach(c => {
    seen.add(c.id); let e = ents.cows.get(c.id);
    if (!e) { e = makeCow(c); ents.cows.set(c.id, e); }
    let nx = c.x, nz = c.z;
    if (guest()) { const k = ease(5, dt); nx = e.px + (c.x - e.px) * k; nz = e.pz + (c.z - e.pz) * k; }     // qonaqda hamar hərəkət
    const mv = Math.hypot(nx - e.px, nz - e.pz) / Math.max(dt, 1e-3); e.px = nx; e.pz = nz;
    e.o.position.set(nx, 0, nz);
    let d = c.h - e.o.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); e.o.rotation.y += d * ease(10, dt);
    const walking = mv > 0.08; e.ph += dt * (walking ? 5.5 * Math.min(1.6, mv / 0.55) : 0);
    const sw = walking ? Math.sin(e.ph) * 0.42 : 0;
    if (e.legs[0]) { e.legs[0].rotation.x = sw; e.legs[3].rotation.x = sw; e.legs[1].rotation.x = -sw; e.legs[2].rotation.x = -sw; }
    const grazing = c.st === 'eat' || (c.st === 'idle' && (c.id + Math.floor(S.t / 6)) % 3 === 0);
    e.hd += ((grazing ? 0.75 : 0) - e.hd) * ease(3, dt);
    if (e.head) e.head.rotation.x = e.headRx + e.hd + (grazing ? Math.sin(S.t * 3 + c.id) * 0.05 : 0);
    if (e.tail) e.tail.rotation.z = Math.sin(S.t * 2.2 + c.id * 1.7) * 0.25;
    if (c.mood > 0 && Math.random() < dt * 0.35) fx.heart(c.x, 2.0, c.z);
  }));
  for (const [id, e] of ents.cows) if (!seen.has(id)) { scene.remove(e.o); ents.cows.delete(id); }
}

/* ---------- robotlar ---------- */
function syncRobots(dt) {
  const seen = new Set();
  for (const r of S.robots) {
    seen.add(r.id); let e = ents.robots.get(r.id);
    if (!e) {
      const o = clone('Robot', S.robo2 ? '#e0a020' : '#f2c230'), load = P.Pat1.clone(true); load.scale.setScalar(0.55); load.position.set(0, 0.42, 0.5); o.add(load);
      e = { o, load }; scene.add(o); ents.robots.set(r.id, e);
    }
    if (e.x === undefined || !guest()) { e.x = r.x; e.z = r.z; e.h = r.h; } else { const k = ease(6, 1 / 60); e.x += (r.x - e.x) * k; e.z += (r.z - e.z) * k; let d = r.h - e.h; d = Math.atan2(Math.sin(d), Math.cos(d)); e.h += d * k; }
    e.o.position.set(e.x, r.moving ? Math.abs(Math.sin(S.t * 14 + r.id)) * 0.02 : 0, e.z);
    e.o.rotation.y = e.h; e.load.visible = r.load.length > 0;
  }
  for (const [id, e] of ents.robots) if (!seen.has(id)) { scene.remove(e.o); ents.robots.delete(id); }
}

/* ---------- peyinlər və konveyer üstündəki əşyalar ---------- */
function syncPats() {
  const n = [0, 0, 0];
  for (const q of S.pats) {
    const k = q.id % 3, s = q.t < 0.35 ? 0.3 + q.t * 2 : 1, sy = q.t < 0.35 ? s * 1.4 : 1;
    patInst[k].set(n[k]++, mat4(q.x, 0.005, q.z, q.id * 2.3, s * (0.85 + q.st * 0.05), sy * (0.8 + q.st * 0.08), s * (0.85 + q.st * 0.05)));
  }
  patInst.forEach((m, k) => m.done(n[k]));
  let ni = 0;
  for (const k in S.items) {
    const a = S.items[k], Pth = G.G.lines[k]; if (!a || !Pth) continue;
    for (const it of a) { const [x, z, h] = Sim.pointAt(Pth, it.s); itemInst.set(ni++, mat4(x, 0.62, z, h + it.st, 0.5)); }
  }
  itemInst.done(ni);
}

/* ---------- yemlik, qutu, maşın animasiyası ---------- */
function syncPenProps() {
  ents.pens.forEach((e, i) => {
    const pen = S.pens[i];
    if (e.feed) { const f = pen.trough / D.TROUGH_CAP[pen.big ? 1 : 0]; e.feed.visible = f > 0.01; e.feed.position.y = 0.18 + 0.26 * clamp(f, 0, 1); }
    if (e.load) { const f = pen.hop.length / D.HOPPER_CAP; e.load.visible = f > 0; e.load.position.y = 0.95 + 0.25 * f; }
  });
}
function syncMachines(dt) {
  const st = S.status || {};
  const pr = ents.machines.press;
  if (pr && pr.ram) { pr.t += dt * (st.press === 'run' ? 1 : 0); const ph = (S.prog.press / 5); const k = st.press === 'run' ? Math.max(0, Math.sin(ph * PI * 2 - PI / 2)) : 0; pr.ram.position.y = 1.38 - 0.5 * k; }
  if (pr && pr.bricks) { pr.bt = Math.max(0, (pr.bt || 0) - dt); pr.bricks.visible = pr.bt > 0; }
  const mx = ents.machines.mixer; if (mx && mx.drum) mx.drum.rotation.x += dt * (st.mixer === 'run' ? 2.4 : 0);
  const wm = ents.machines.windmill; if (wm && wm.rotor) wm.rotor.rotation.z += dt * (1.6 + Math.sin(S.t * 0.3) * 0.5);
  const bg = ents.machines.biogas;
  if (bg && st.biogas === 'run' && Math.random() < dt * 6) { _v.set(-2.6, 3.75, -1.4); bg.o.localToWorld(_v); fx.flame(_v.x, _v.y, _v.z); }
}

/* ---------- hissəciklər: toz/buxar, milçəklər, ürəkciklər ---------- */
const fx = (() => {
  const puffs = [], hearts = [], flies = [];
  const pool = (arr, n, make) => { for (let i = 0; i < n; i++) { const s = make(); s.visible = false; scene.add(s); arr.push({ s, t: 9, life: 1 }); } };
  let ready = false;
  function init() {
    T.puff.colorSpace = THREE.SRGBColorSpace;
    pool(puffs, 36, () => { const tx = T.puff.clone(); tx.repeat.set(0.25, 0.25); tx.needsUpdate = true; return new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, transparent: true, depthWrite: false, fog: true })); });
    T.heart.colorSpace = THREE.SRGBColorSpace;
    pool(hearts, 14, () => new THREE.Sprite(new THREE.SpriteMaterial({ map: T.heart, transparent: true, depthWrite: false })));
    T.fly.colorSpace = THREE.SRGBColorSpace;
    const fm = new THREE.SpriteMaterial({ map: T.fly, transparent: true, depthWrite: false });
    for (let i = 0; i < 30; i++) { const s = new THREE.Sprite(fm); s.scale.setScalar(0.06); s.visible = false; scene.add(s); flies.push({ s, a: Math.random() * 6, r: 0.2 + Math.random() * 0.25, h: 0.2 + Math.random() * 0.3, sp: 3 + Math.random() * 4 }); }
    ready = true;
  }
  const take = arr => { let b = arr[0]; for (const p of arr) if (p.t >= p.life) return p; else if (p.t / p.life > b.t / b.life) b = p; return b; };
  function puff(x, y, z, o = {}) {
    if (!ready) return; const p = take(puffs);
    Object.assign(p, { t: 0, life: o.life || 1.6, x, y, z, vy: o.vy ?? 0.5, vx: (Math.random() - 0.5) * 0.3, vz: (Math.random() - 0.5) * 0.3, sz: o.size || 0.8, grow: o.grow ?? 1.2, op: o.op ?? 0.7 });
    p.s.material.color.set(o.col || 0xffffff); p.s.material.blending = o.add ? THREE.AdditiveBlending : THREE.NormalBlending; p.s.visible = true;
  }
  return {
    init,
    puff,
    flame: (x, y, z) => puff(x, y, z, { col: 0xff9a3a, add: true, life: 0.7, vy: 1.4, size: 0.35, grow: 0.6, op: 0.9 }),
    heart(x, y, z) { if (!ready) return; const p = take(hearts); Object.assign(p, { t: 0, life: 1.4, x: x + (Math.random() - 0.5) * 0.6, y, z: z + (Math.random() - 0.5) * 0.6 }); p.s.visible = true; },
    update(dt) {
      if (!ready) return;
      for (const p of puffs) {
        if (p.t >= p.life) { p.s.visible = false; continue; }
        p.t += dt; const k = p.t / p.life, f = Math.min(15, Math.floor(k * 16));
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        p.s.position.set(p.x, p.y, p.z); p.s.scale.setScalar(p.sz * (1 + k * p.grow));
        p.s.material.map.offset.set((f % 4) * 0.25, 0.75 - Math.floor(f / 4) * 0.25); p.s.material.opacity = p.op * (1 - k * k);
      }
      for (const p of hearts) {
        if (p.t >= p.life) { p.s.visible = false; continue; }
        p.t += dt; const k = p.t / p.life; p.s.position.set(p.x, p.y + k * 0.9, p.z); p.s.scale.setScalar(0.28 * (k < 0.2 ? k / 0.2 : 1)); p.s.material.opacity = 1 - k * k;
      }
      // milçəklər: oyunçuya ən yaxın, 4 saniyədən köhnə peyinlərin üstündə
      const near = S.pats.filter(q => q.t > 4).map(q => [q, (q.x - me.x) ** 2 + (q.z - me.z) ** 2]).filter(a => a[1] < 900).sort((a, b) => a[1] - b[1]).slice(0, 10);
      flies.forEach((f, i) => {
        const q = near[Math.floor(i / 3)];
        if (!q) { f.s.visible = false; return; }
        f.a += dt * f.sp; const pt = q[0];
        f.s.visible = true; f.s.position.set(pt.x + Math.cos(f.a) * f.r, f.h + Math.sin(f.a * 2.3) * 0.08, pt.z + Math.sin(f.a * 1.3) * f.r);
      });
    }
  };
})();

/* ---------- səs (sintez, fayl yoxdur) ---------- */
const Sfx = (() => {
  let A = null, out = null, nb = null;
  function wake() {
    if (A) { if (A.state === 'suspended') A.resume(); return; }
    try {
      A = new (window.AudioContext || window.webkitAudioContext)(); out = A.createGain(); out.gain.value = SV.snd ? 0.6 : 0; out.connect(A.destination);
      nb = A.createBuffer(1, A.sampleRate, A.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      ambient();
    } catch (e) { A = null; }
  }
  const vol = (x, z) => x === undefined ? 1 : clamp(1 - Math.hypot(x - me.x, z - me.z) / 30, 0, 1);
  function noise(dur, f0, q, g0, t0 = 0, type = 'lowpass') {
    const s = A.createBufferSource(); s.buffer = nb; const f = A.createBiquadFilter(); f.type = type; f.frequency.value = f0; f.Q.value = q;
    const g = A.createGain(), t = A.currentTime + t0; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(g0, t + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05); return f;
  }
  function tone(f0, f1, dur, type, g0, t0 = 0) {
    const o = A.createOscillator(), g = A.createGain(), t = A.currentTime + t0; o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(g0, t + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t + dur); o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.05);
  }
  function ambient() {
    // quşlar və külək: təsadüfi cik-cik
    setInterval(() => {
      if (!A || !SV.snd || document.hidden) return;
      const night = S && (S.clock < 0.24 || S.clock > 0.8);
      if (night) { if (Math.random() < 0.5) for (let i = 0; i < 3; i++) tone(4200, 4000, 0.04, 'sine', 0.025, i * 0.09); return; }
      if (Math.random() < 0.6) { const f = 2400 + Math.random() * 1800; for (let i = 0; i < 2 + Math.floor(Math.random() * 3); i++) tone(f, f * 1.25, 0.09, 'sine', 0.035, i * 0.13); }
    }, 1700);
  }
  return {
    wake,
    set(on) { SV.snd = on; saveSV(); if (out) out.gain.value = on ? 0.6 : 0; },
    moo(x, z, hungry) {
      if (!A) return; const v = vol(x, z) * 0.5; if (v < 0.02) return;
      const o = A.createOscillator(), f = A.createBiquadFilter(), f2 = A.createBiquadFilter(), g = A.createGain(), t = A.currentTime, p = 95 + Math.random() * 30, dur = hungry ? 1.6 : 1.2;
      o.type = 'sawtooth'; o.frequency.setValueAtTime(p * 0.9, t); o.frequency.linearRampToValueAtTime(p * 1.15, t + 0.3); o.frequency.linearRampToValueAtTime(p * 0.8, t + dur);
      f.type = 'bandpass'; f.frequency.setValueAtTime(450, t); f.frequency.linearRampToValueAtTime(750, t + 0.35); f.frequency.linearRampToValueAtTime(380, t + dur); f.Q.value = 3;
      f2.type = 'lowpass'; f2.frequency.value = 1400;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.15); g.gain.setValueAtTime(v, t + dur - 0.3); g.gain.linearRampToValueAtTime(0, t + dur);
      o.connect(f); f.connect(f2); f2.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.05);
    },
    splat(x, z) { if (!A) return; const v = vol(x, z); if (v < 0.03) return; noise(0.18, 600, 0.8, 0.35 * v); tone(140, 60, 0.15, 'sine', 0.25 * v); },
    scoop() { if (!A) return; noise(0.22, 2400, 1.2, 0.18, 0, 'bandpass'); noise(0.12, 500, 1, 0.25, 0.12); },
    cash() { if (!A) return; tone(1320, 1320, 0.12, 'triangle', 0.18); tone(1760, 1760, 0.2, 'triangle', 0.16, 0.08); },
    coin() { if (!A) return; tone(2000, 2400, 0.07, 'triangle', 0.08); },
    thump(x, z) { if (!A) return; const v = vol(x, z); if (v < 0.05) return; tone(90, 40, 0.25, 'sine', 0.4 * v); noise(0.15, 300, 1, 0.2 * v); },
    pour() { if (!A) return; noise(0.7, 900, 0.7, 0.18); },
    buy() { if (!A) return; tone(660, 660, 0.1, 'square', 0.06); tone(990, 990, 0.16, 'square', 0.06, 0.1); },
    lvl() { if (!A) return;[523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.22, 'triangle', 0.16, i * 0.11)); },
    nope() { if (!A) return; tone(220, 160, 0.18, 'square', 0.06); },
    bot(x, z) { if (!A) return; const v = vol(x, z); if (v < 0.1) return; tone(900, 1300, 0.06, 'square', 0.03 * v); }
  };
})();

/* ---------- oyunçu: birinci şəxs ---------- */
const me = { x: 0, z: 9, yaw: PI, pitch: -0.18, bob: 0, scoop: 0 };
const inp = { x: 0, y: 0, run: 0, use: false };
window.PF.__me = me; window.PF.sim = () => G; window.PF.A = () => A; window.PF.__inp = inp; window.PF.__t = () => [target && target.kind, useT];
const keys = {};
let started = false, paused = true, panOpen = false;
function look(dx, dy) { me.yaw -= dx * 0.0023 * SV.sens; me.pitch = clamp(me.pitch - dy * 0.0023 * SV.sens, -1.4, 1.3); }
function axes() { inp.x = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0); inp.y = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0); inp.run = keys.ShiftLeft || keys.ShiftRight ? 1 : 0; }
function release() { for (const k in keys) keys[k] = 0; inp.x = inp.y = inp.run = 0; inp.use = false; }
const lock = () => { if (TOUCH) return; try { const r = canvas.requestPointerLock && canvas.requestPointerLock(); if (r && r.catch) r.catch(() => {}); } catch (e) { /* olmur */ } };

function collide(nx, nz) {
  const R = 0.45;
  for (const c of colliders.circ.concat(colliders.pc)) { const dx = nx - c.x, dz = nz - c.z, d = Math.hypot(dx, dz), m = c.r + R; if (d < m && d > 1e-4) { nx = c.x + dx / d * m; nz = c.z + dz / d * m; } }
  for (const e of ents.cows.values()) { const dx = nx - e.px, dz = nz - e.pz, d = Math.hypot(dx, dz), m = 0.75 + R; if (d < m && d > 1e-4) { nx = e.px + dx / d * m; nz = e.pz + dz / d * m; } }
  for (const b of colliders.box.concat(colliders.pb)) {
    if (nx > b.x0 - R && nx < b.x1 + R && nz > b.z0 - R && nz < b.z1 + R) {
      const pl = [nx - (b.x0 - R), (b.x1 + R) - nx, nz - (b.z0 - R), (b.z1 + R) - nz], k = pl.indexOf(Math.min(...pl));
      if (k === 0) nx = b.x0 - R; else if (k === 1) nx = b.x1 + R; else if (k === 2) nz = b.z0 - R; else nz = b.z1 + R;
    }
  }
  for (const [x1, z1, x2, z2] of colliders.seg) {
    const sx = x2 - x1, sz = z2 - z1, l2 = sx * sx + sz * sz, t = clamp(((nx - x1) * sx + (nz - z1) * sz) / l2, 0, 1), px = x1 + sx * t, pz = z1 + sz * t, dx = nx - px, dz = nz - pz, d = Math.hypot(dx, dz);
    if (d < 0.6 && d > 1e-4) { nx = px + dx / d * 0.6; nz = pz + dz / d * 0.6; }
  }
  return [clamp(nx, -75, 75), clamp(nz, -75, 75)];
}
function move(dt) {
  if (paused || panOpen) return;
  const mud = (Math.abs(me.x) < 10 && me.z > -40 && me.z < 6) || (Math.abs(me.x) < 3 && me.z > 6);
  const l = Math.hypot(inp.x, inp.y);
  if (l < 0.06) { return; }
  const sp = (inp.run || (TOUCH && l > 0.97) ? 5.6 : 3.4) * (S.boots && mud ? 1.25 : 1) * (TOUCH ? Math.min(1, l) : 1);
  const fx_ = inp.x / l, fy = inp.y / l;
  const s = Math.sin(me.yaw), c = Math.cos(me.yaw);
  const vx = (-s * fy + c * fx_) * sp, vz = (-c * fy - s * fx_) * sp;
  [me.x, me.z] = collide(me.x + vx * dt, me.z + vz * dt);
  const moving = Math.hypot(vx, vz) > 0.2; me.bob += dt * (moving ? (inp.run ? 11 : 8) : 0);
}

/* ---------- əl arabası və kürək (görünən alətlər) ---------- */
let vmBarrow, vmLoad, vmShovel;
function setupViewModel() {
  vmBarrow = clone('Barrow'); vmBarrow.rotation.y = PI; vmBarrow.position.set(0, -1.25, -1.45);
  vmLoad = part(vmBarrow, 'Barrow_Load'); vmCam.add(vmBarrow);
  vmShovel = clone('Shovel'); vmShovel.position.set(0.5, -0.78, -0.62); vmShovel.rotation.set(-0.5, -0.25, -0.35); vmCam.add(vmShovel);
  [vmBarrow, vmShovel].forEach(o => o.traverse(m => { if (m.isMesh) { m.castShadow = false; m.receiveShadow = false; } }));
}
function syncViewModel(dt) {
  const f = S.barrow.length / A.cap();
  vmLoad.visible = f > 0; vmLoad.scale.set(1, Math.max(0.05, f) * 1.4, 1);
  const b = Math.sin(me.bob) * 0.02, b2 = Math.abs(Math.cos(me.bob)) * 0.015;
  vmBarrow.position.set(b, -1.25 + b2, -1.45);
  me.scoop = Math.max(0, me.scoop - dt * 3.2); const k = Math.sin(me.scoop * PI);
  vmShovel.position.set(0.5 - k * 0.25, -0.78 - k * 0.2 + b2, -0.62 - k * 0.3);
  vmShovel.rotation.set(-0.5 - k * 0.9, -0.25 + k * 0.3, -0.35 + k * 0.2);
}

/* ---------- hədəf seçmə və əməllər ---------- */
let target = null, useT = 0;
const _f = new THREE.Vector3(), _p = new THREE.Vector3();
function aimAt(x, y, z, maxD) {
  _p.set(x - camera.position.x, y - camera.position.y, z - camera.position.z);
  const d = _p.length(); if (d > maxD) return -1;
  return _p.normalize().dot(_f) - d * 0.012;
}
function findTarget() {
  camera.getWorldDirection(_f);
  let best = null, bs = 0.86;
  const cand = (kind, x, y, z, maxD, extra, thr = 0.86) => { const s = aimAt(x, y, z, maxD); if (s > Math.max(bs, thr)) { bs = s; best = Object.assign({ kind, x, y, z }, extra); } };
  const hf = Math.hypot(_f.x, _f.z) || 1, hx = _f.x / hf, hz = _f.z / hf;
  for (const q of S.pats) {
    const dx = q.x - me.x, dz = q.z - me.z, d = Math.hypot(dx, dz); if (d > 2.3) continue;
    const hd = d < 0.35 ? 1 : (dx * hx + dz * hz) / d; if (hd < 0.72) continue;
    const sc = 0.88 + hd * 0.06 - d * 0.03 + Math.max(0, aimAt(q.x, 0.05, q.z, 3)) * 0.04;
    if (sc > bs) { bs = sc; best = { kind: 'pat', x: q.x, y: 0.05, z: q.z, id: q.id, st: q.st }; }
  }
  S.pens.forEach((pen, i) => {
    if (!pen.own) { const pg = L.pens[i]; cand('pen', pg.gate[0], 1.2, pg.gate[1], 4, { p: i }, 0.8); return; }
    for (const c of pen.cows) if (Math.abs(c.x - me.x) < 4 && Math.abs(c.z - me.z) < 4) cand('cow', c.x, 1.1, c.z, 3.2, { id: c.id, c, p: i }, 0.84);
    const pg = L.pens[i];
    cand('trough', pg.trough[0], 0.4, pg.trough[1], 2.8, { p: i }, 0.8);
    cand('hopper', pg.hopper[0], 1.1, pg.hopper[1], 2.8, { p: i }, 0.8);
  });
  cand('sale', L.sale[0], 1.0, L.sale[1] - 0.4, 3.6, {}, 0.72);
  for (const k of ['sorter', 'press', 'mixer', 'biogas', 'windmill']) {
    const pos = k === 'sorter' ? L.sorter : L.pads[k];
    if (S.b[k]) cand('machine', pos[0], 1.2, pos[1], k === 'biogas' ? 6 : 4, { m: k }, 0.8);
    else cand('marker', pos[0], 1.2, pos[1] + (k === 'sorter' ? 0 : 1.5), 4, { m: k }, 0.8);
  }
  for (const r of S.robots) if (Math.abs(r.x - me.x) < 4 && Math.abs(r.z - me.z) < 4) cand('robot', r.x, 0.6, r.z, 3, { r }, 0.86);
  return best;
}
function promptFor(t) {
  if (!t) return null;
  const pen = t.p !== undefined ? S.pens[t.p] : null;
  switch (t.kind) {
    case 'pat': return S.barrow.length >= A.cap() ? ['Araba doludur', 'Dolu', true] : [`Yığ ${stars(t.st)} · ${D.VAL[t.st]}₼`, 'Yığ'];
    case 'cow': { const c = t.c; return c.mood > D.PET_TIME - 8 ? [`${c.name} razıdır`, 'Sığalla', true] : [`Sığalla: ${c.name}`, 'Sığalla']; }
    case 'trough': { const cap = D.TROUGH_CAP[pen.big ? 1 : 0], have = Math.floor(S.stock[pen.feed]); return pen.trough >= cap - 0.5 ? ['Yemlik doludur', 'Dolu', true] : have < 1 ? [`${D.FEEDS[pen.feed].name} qurtarıb: planşetdən al`, 'Al'] : [`Yem tök: ${D.FEEDS[pen.feed].name} (${have})`, 'Yem tök']; }
    case 'hopper': return pen.hop.length && S.barrow.length < A.cap() ? [`Qutunu boşalt (${pen.hop.length})`, 'Götür'] : S.barrow.length ? [`Qutuya tök (${S.barrow.length})`, 'Tök'] : ['Toplama qutusu boşdur', 'Boş', true];
    case 'sale': { if (!S.barrow.length) return ['Arabada peyin yoxdur', 'Sat', true]; const v = S.barrow.reduce((a, s) => a + D.VAL[s], 0); return [`Sat: ${S.barrow.length} peyin · ${v}₼`, 'Sat']; }
    case 'machine': return [`${D.BUILD[t.m].name}: planşetdə bax`, 'Bax'];
    case 'marker': return [`Tik: ${D.BUILD[t.m].name} · ${money(D.BUILD[t.m].price)}₼`, 'Tik'];
    case 'pen': return [`Otlaq satılır: ${money(D.PEN_PRICE[t.p])}₼`, 'Al'];
    case 'robot': return [`Robot: ${t.r.load.length ? 'peyin daşıyır' : 'peyin axtarır'}`, '—', true];
  }
  return null;
}
function act(t, repeat) {
  if (!t) return false;
  const pen = t.p !== undefined ? S.pens[t.p] : null;
  switch (t.kind) {
    case 'pat': {
      if (S.barrow.length >= A.cap()) { if (!repeat) { hint('Araba doludur. Yarddakı Qəbul məntəqəsinə apar və sat.'); Sfx.nope(); } return false; }
      let ids = [t.id];
      if (S.shovel) ids = S.pats.filter(q => Math.hypot(q.x - t.x, q.z - t.z) < 1.3).map(q => q.id);
      const n = A.collect(ids); if (n) { me.scoop = 1; Sfx.scoop(); fx.puff(t.x, 0.15, t.z, { col: 0x8a6a48, life: 0.8, vy: 0.3, size: 0.45, op: 0.6 }); }
      return n > 0;
    }
    case 'cow': if (A.pet(t.id)) { for (let i = 0; i < 4; i++) fx.heart(t.c.x, 2.0, t.c.z); Sfx.moo(t.c.x, t.c.z); return true; } return false;
    case 'trough': { const n = A.fill(t.p); if (n) { Sfx.pour(); toast(`Yemliyə ${n} porsiya ${D.FEEDS[pen.feed].name.toLowerCase()} töküldü`); return true; } if (S.stock[pen.feed] < 1) openPan('shop'); return false; }
    case 'hopper': { if (pen.hop.length && S.barrow.length < A.cap()) { const n = A.fromHopper(t.p); if (n) { Sfx.scoop(); me.scoop = 1; } return n > 0; } const n = A.toHopper(t.p); if (n) Sfx.pour(); return n > 0; }
    case 'sale': { const r = A.sell(); if (r) { Sfx.cash(); pop(`+${r.v}₼`, L.sale[0], 1.8, L.sale[1]); fx.puff(L.sale[0], 1.6, L.sale[1] - 0.4, { col: 0x8a6a48, size: 0.6 }); return true; } Sfx.nope(); return false; }
    case 'machine': openPan(t.m === 'sorter' ? 'farm' : 'build'); return false;
    case 'marker': openPan('build'); return false;
    case 'pen': openPan('build'); return false;
  }
  return false;
}

/* ---------- interfeys: HUD, toast, pop, hint, etiket ---------- */
function toast(t, cls) { const d = document.createElement('div'); d.textContent = t; if (cls) d.className = cls; $('toasts').append(d); setTimeout(() => d.remove(), 3200); while ($('toasts').children.length > 3) $('toasts').firstChild.remove(); }
function pop(t, x, y, z) {
  _p.set(x, y, z).project(camera); if (_p.z > 1 || Math.abs(_p.x) > 1.1 || Math.abs(_p.y) > 1.1) return false;
  const b = document.createElement('b'); b.textContent = t; b.style.left = ((_p.x + 1) / 2 * innerWidth) + 'px'; b.style.top = ((1 - _p.y) / 2 * innerHeight) + 'px';
  $('pops').append(b); setTimeout(() => b.remove(), 1300); return true;
}
let hintT = 0;
function hint(t) { $('hint').textContent = t; $('hint').classList.add('on'); hintT = 5; }
let lastMoney = 0;
function hud() {
  $('mv').textContent = money(S.money);
  if (S.money > lastMoney + 0.5) { $('money').classList.remove('up'); void $('money').offsetWidth; $('money').classList.add('up'); }
  lastMoney = S.money;
  $('lv').textContent = S.lvl;
  const a = D.xpFor(S.lvl), b = D.xpFor(S.lvl + 1); $('lvF').style.width = S.lvl >= D.MAX_LVL ? '100%' : clamp((S.xp - a) / (b - a) * 100, 0, 100) + '%';
  const h = Math.floor(S.clock * 24), m = Math.floor((S.clock * 24 - h) * 60); $('clT').textContent = (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m;
  $('rBarV').textContent = S.barrow.length + '/' + A.cap(); $('rBar').classList.toggle('full', S.barrow.length >= A.cap());
  const feed = Math.floor(D.FEED_KEYS.reduce((s, k) => s + S.stock[k], 0)); $('rFeedV').textContent = feed; $('rFeed').classList.toggle('low', feed < 6);
  $('rPow').hidden = !(S.b.biogas || S.b.windmill); $('rPowV').textContent = Math.floor(S.power) + ' kVt';
  $('rBag').hidden = !S.b.mixer && !S.bags; $('rBagV').textContent = S.bags;
}
function label(t) {
  const el = $('lbl');
  if (!t || !['cow', 'pat', 'machine', 'trough', 'hopper', 'robot'].includes(t.kind)) { el.innerHTML = ''; return; }
  let html = '';
  if (t.kind === 'cow') { const c = t.c; html = `${c.name}${c.mood > 0 ? ' ❤' : ''}<small>${!c.fed && c.next <= 0 ? 'Acdır: yemlik boşdur' : c.st === 'eat' ? 'Yeyir' : c.fed ? 'Toxdur' : 'Otlayır'}</small>`; }
  else if (t.kind === 'pat') html = `<span class="st">${stars(t.st)}</span><small>${D.STAR_NAME[t.st]} peyin · ${D.VAL[t.st]}₼</small>`;
  else if (t.kind === 'trough') { const pen = S.pens[t.p]; html = `Yemlik: ${Math.floor(pen.trough)}/${D.TROUGH_CAP[pen.big ? 1 : 0]}<small>${D.FEEDS[pen.feed].name}${pen.autofeed ? ' · avto' : ''}</small>`; }
  else if (t.kind === 'hopper') { const pen = S.pens[t.p]; html = `Toplama qutusu: ${pen.hop.length}/${D.HOPPER_CAP}<small>${pen.conveyor && S.b.sorter ? 'Konveyer işləyir' : 'Konveyer yoxdur'}</small>`; }
  else if (t.kind === 'robot') html = `Kürəkçi robot<small>${t.r.load.length}/${S.robo2 ? 4 : 2} peyin</small>`;
  else if (t.kind === 'machine') {
    const st = (S.status || {})[t.m], b = S.buf[t.m];
    const word = { run: 'İşləyir', idle: 'Gözləyir', nopower: 'Elektrik yoxdur', nostraw: 'Saman qurtarıb' }[st] || 'İşləyir';
    html = `${D.BUILD[t.m].name}<small>${t.m === 'sorter' ? 'Ulduza görə paylayır' : t.m === 'windmill' ? 'Elektrik: ' + Math.floor(S.power) + ' kVt' : word + (b ? ' · növbədə ' + b.length : '')}</small>`;
  }
  _p.set(t.x, t.y + (t.kind === 'cow' ? 1.0 : t.kind === 'pat' ? 0.45 : 1.2), t.z).project(camera);
  if (_p.z > 1) { el.innerHTML = ''; return; }
  el.innerHTML = `<div style="left:${(_p.x + 1) / 2 * innerWidth}px;top:${(1 - _p.y) / 2 * innerHeight}px">${html}</div>`;
}

/* ---------- planşet ---------- */
let tab = 'farm';
const TABS = [['farm', 'Ferma'], ['shop', 'Mağaza'], ['build', 'Tikinti'], ['rank', 'Reytinq']];
function openPan(t) { if (t) tab = t; panOpen = true; release(); if (document.pointerLockElement) document.exitPointerLock(); $('pan').hidden = false; renderPan(); }
function closePan() { panOpen = false; $('pan').hidden = true; if (started && !paused) lock(); }
const btn = (id, label, ok, cls = 'buy') => `<button class="${cls}" data-a="${id}" ${ok ? '' : 'disabled'}>${label}</button>`;
function item(title, desc, right, cls = '') { return `<div class="it ${cls}"><div class="tx"><b>${title}</b><small>${desc}</small></div>${right}</div>`; }
function renderPan() {
  $('tabs').innerHTML = TABS.map(([k, n]) => `<button role="tab" data-t="${k}" aria-selected="${k === tab}">${n}</button>`).join('');
  const sc = $('pBody').scrollTop; let h = '';
  const lv = S.lvl, M = S.money;
  if (tab === 'farm') {
    h += `<div class="grid2"><div class="card2"><small>Pul</small><b>${money(M)}₼</b></div><div class="card2"><small>Ümumi qazanc</small><b>${money(S.earned)}₼</b></div><div class="card2"><small>Satılan peyin</small><b>${money(S.stats.sold)}</b></div><div class="card2"><small>İnək</small><b>${A.cowCount()}</b></div>${S.stats.kerme ? `<div class="card2"><small>Kərmə</small><b>${S.stats.kerme}</b></div>` : ''}${S.b.biogas || S.b.windmill ? `<div class="card2"><small>Elektrik</small><b>${Math.floor(S.power)}/${D.BATTERY} kVt</b></div>` : ''}</div>`;
    S.pens.forEach((pen, i) => {
      if (!pen.own) return;
      h += `<h3>Otlaq ${i + 1} · ${pen.cows.length}/${D.PEN_CAP[pen.grow ? 1 : 0]} inək</h3>`;
      h += `<p class="note">Yemlik: ${Math.floor(pen.trough)}/${D.TROUGH_CAP[pen.big ? 1 : 0]}${pen.autofeed ? ' (avto)' : ''} · qutu: ${pen.hop.length}/${D.HOPPER_CAP}${pen.fert > 0 ? ` · gübrə ${Math.ceil(pen.fert / 60)} dəq` : ''}</p>`;
      h += `<div class="seg">${D.FEED_KEYS.map(k => `<button data-a="feed:${i}:${k}" class="${pen.feed === k ? 'on' : ''}" ${lv >= D.FEEDS[k].lvl ? '' : 'disabled'}>${D.FEEDS[k].name} ${D.FEEDS[k].st.join('–')}★${lv >= D.FEEDS[k].lvl ? '' : ' · səv. ' + D.FEEDS[k].lvl}</button>`).join('')}${S.bags ? `<button data-a="spread:${i}">Gübrə səp</button>` : ''}</div>`;
      h += pen.cows.map(c => `<div class="it"><div class="tx"><b>${c.name}${c.mood > 0 ? ' ❤' : ''}</b><small>${!c.fed && c.next <= 0 ? 'Acdır' : c.fed ? 'Toxdur' : 'Otlayır'}</small></div>${A.cowCount() > 1 ? btn(`sellcow:${i}:${c.id}`, `Sat ${money(D.cowPrice(A.cowCount()) * 0.5)}₼`, true, 'buy') : ''}</div>`).join('');
    });
    if (S.b.sorter) {
      h += '<h3>Paylayıcı: hansı ulduz hara gedir</h3><p class="note">Zəif peyini biogaza, qızılı kərmə presinə göndərmək sərfəlidir. Maşın yoxdursa və ya doludursa, peyin satışa gedir.</p>';
      for (let st = 1; st <= 5; st++) h += `<div class="route"><span class="st">${stars(st)}</span><div class="seg">${[['sale', 'Satış'], ['press', 'Pres'], ['biogas', 'Biogaz'], ['mixer', 'Gübrə']].map(([k, n]) => `<button data-a="route:${st}:${k}" class="${S.route[st] === k ? 'on' : ''}" ${k === 'sale' || S.b[k] ? '' : 'disabled'}>${n}</button>`).join('')}</div></div>`;
    }
    if (S.b.mixer || S.bags) h += `<h3>Gübrə: ${S.bags} kisə</h3><div class="seg"><button data-a="auto" class="${S.autoSpread ? 'on' : ''}">Avto-səp ${S.autoSpread ? 'açıq' : 'bağlı'}</button>${S.bags ? `<button data-a="sellbags">Hamısını sat (${S.bags * 20}₼)</button>` : ''}</div>`;
  } else if (tab === 'shop') {
    h += '<h3>Yem (anbara gedir)</h3>';
    for (const k of D.FEED_KEYS) {
      const f = D.FEEDS[k], ok = lv >= f.lvl;
      h += item(`${f.name} · ${f.st.join('–')}★`, ok ? `Anbarda ${Math.floor(S.stock[k])} porsiya · porsiyası ${fmt(f.price)}₼` : `Səviyyə ${f.lvl}-də açılır`, ok ? `<div class="seg">${btn(`buyfeed:${k}:10`, `10 · ${fmt(f.price * 10)}₼`, M >= f.price * 10)}${btn(`buyfeed:${k}:50`, `50 · ${fmt(f.price * 50)}₼`, M >= f.price * 50)}</div>` : '', ok ? '' : 'lock');
    }
    h += '<h3>İnəklər</h3>';
    const cp = D.cowPrice(A.cowCount());
    S.pens.forEach((pen, i) => { if (pen.own) { const full = pen.cows.length >= D.PEN_CAP[pen.grow ? 1 : 0]; h += item(`Otlaq ${i + 1}-ə inək`, full ? 'Otlaq doludur: Tikintidə genişləndir' : `${pen.cows.length}/${D.PEN_CAP[pen.grow ? 1 : 0]} · hər inək təxminən 34 saniyədə bir peyin salır`, btn(`cow:${i}`, `${money(cp)}₼`, !full && M >= cp)); } });
    h += '<h3>Alətlər</h3>';
    const bl = S.barrowLvl + 1;
    h += item(`Əl arabası: ${D.BARROW[S.barrowLvl]} yer`, bl < D.BARROW.length ? `Növbəti: ${D.BARROW[bl]} yer` : 'Ən böyük araba', bl < D.BARROW.length ? btn('up:barrow', `${money(D.BARROW_PRICE[bl])}₼`, M >= D.BARROW_PRICE[bl]) : '<span class="tag">✓</span>', bl < D.BARROW.length ? '' : 'done');
    for (const k of ['shovel', 'boots', 'robo2']) { const u = D.UPGRADES[k]; h += item(u.name, lv >= u.lvl ? u.desc : `Səviyyə ${u.lvl}-də açılır`, S[k] ? '<span class="tag">✓ var</span>' : btn('up:' + k, `${money(u.price)}₼`, lv >= u.lvl && M >= u.price), S[k] ? 'done' : lv >= u.lvl ? '' : 'lock'); }
  } else if (tab === 'build') {
    h += '<h3>Tikililər</h3>';
    for (const k of ['sorter', 'windmill', 'press', 'biogas', 'mixer']) { const b = D.BUILD[k]; h += item(b.name, lv >= b.lvl ? b.desc : `Səviyyə ${b.lvl}-də açılır. ${b.desc}`, S.b[k] ? '<span class="tag">✓ tikilib</span>' : btn('build:' + k, `${money(b.price)}₼`, lv >= b.lvl && M >= b.price), S.b[k] ? 'done' : lv >= b.lvl ? '' : 'lock'); }
    S.pens.forEach((pen, i) => {
      if (!pen.own) { h += `<h3>Otlaq ${i + 1}</h3>` + item('Otlağı al', lv >= D.PEN_LVL[i] ? '20×14 m, hasar, yemlik, suluq, toplama qutusu və 1 inək' : `Səviyyə ${D.PEN_LVL[i]}-də açılır`, btn('pen:' + i, `${money(D.PEN_PRICE[i])}₼`, lv >= D.PEN_LVL[i] && M >= D.PEN_PRICE[i]), lv >= D.PEN_LVL[i] ? '' : 'lock'); return; }
      h += `<h3>Otlaq ${i + 1}</h3>`;
      const nr = S.robots.filter(r => r.p === i).length, rp = D.robotPrice(nr);
      h += item(`Kürəkçi robot (${nr}/3)`, lv >= 2 ? 'Otlaqdakı peyini toplama qutusuna daşıyır.' : 'Səviyyə 2-də açılır', rp ? btn('robot:' + i, `${money(rp)}₼`, lv >= 2 && M >= rp) : '<span class="tag">✓ 3 robot</span>', rp ? (lv >= 2 ? '' : 'lock') : 'done');
      for (const k of ['conveyor', 'autofeed', 'bigtrough', 'grow']) {
        const it = D.PEN_ITEMS[k], has = pen[k === 'bigtrough' ? 'big' : k], needOk = !it.need || S.b[it.need];
        h += item(it.name, lv < it.lvl ? `Səviyyə ${it.lvl}-də açılır` : !needOk ? 'Əvvəl paylayıcı tik' : it.desc, has ? '<span class="tag">✓</span>' : btn(`pi:${i}:${k}`, `${money(it.price)}₼`, lv >= it.lvl && needOk && M >= it.price), has ? 'done' : lv >= it.lvl && needOk ? '' : 'lock');
      }
    });
  } else if (tab === 'rank') {
    h += '<h3>Rayon reytinqi: ümumi qazanc</h3><p class="note">Qonşu fermalar da böyüyür. Birinci yerə çıx.</p>';
    const list = D.RIVALS.map((r, i) => ({ n: r[0], v: S.rivals[i] })).concat([{ n: 'Sənin fermən', v: S.earned, me: true }]).sort((a, b) => b.v - a.v);
    h += list.map((r, i) => `<div class="rank ${r.me ? 'me' : ''}"><i>${i + 1}</i><span>${r.me ? 'Sənin fermən' : r.n}</span><b>${money(r.v)}₼</b></div>`).join('');
  }
  $('pBody').innerHTML = h; $('pBody').scrollTop = sc;
}
function panAction(a) {
  const [k, x, y] = a.split(':'); let ok = false, msg = '';
  if (k === 'feed') ok = A.setFeed(+x, y);
  else if (k === 'spread') { ok = A.spread(+x); msg = ok ? `Otlaq ${+x + 1}-ə gübrə səpildi: 5 dəqiqə +1★` : ''; }
  else if (k === 'route') ok = A.setRoute(+x, y);
  else if (k === 'auto') { S.autoSpread = !S.autoSpread; ok = true; if (guest()) N.ask({ q: 'auto', v: S.autoSpread }); }
  else if (k === 'sellbags') { const v = A.sellBags(); ok = v > 0; if (ok) { Sfx.cash(); msg = `Gübrə satıldı: +${v}₼`; } }
  else if (k === 'buyfeed') { ok = A.buyFeed(x, +y); if (ok) msg = `${y} porsiya ${D.FEEDS[x].name.toLowerCase()} anbara gəldi`; }
  else if (k === 'cow') { ok = A.buyCow(+x); if (ok) msg = 'Yeni inək darvazadan girir'; }
  else if (k === 'sellcow') { ok = A.sellCow(+x, +y); if (ok) { Sfx.cash(); msg = 'İnək satıldı'; } }
  else if (k === 'up') { ok = A.upgrade(x); if (ok) msg = x === 'barrow' ? `Yeni araba: ${A.cap()} yer` : D.UPGRADES[x].name + ' alındı'; }
  else if (k === 'build') { ok = A.build(x); if (ok) msg = D.BUILD[x].name + ' tikildi'; }
  else if (k === 'pen') { ok = A.buyPen(+x); if (ok) msg = `Otlaq ${+x + 1} sənindir`; }
  else if (k === 'robot') { ok = A.buyRobot(+x); if (ok) msg = 'Robot işə başladı'; }
  else if (k === 'pi') { ok = A.buyPenItem(+x, y); if (ok) msg = D.PEN_ITEMS[y].name + ' quraşdırıldı'; }
  if (ok) { if (['buyfeed', 'cow', 'up', 'build', 'pen', 'robot', 'pi'].includes(k)) Sfx.buy(); if (msg) toast(msg); refreshWorld(); save(); } else Sfx.nope();
  renderPan();
}
function refreshWorld() { buildPens(); buildMachines(); buildBelts(); }

/* ---------- hadisələr (sim → səs, hissəcik, toast) ---------- */
let beltCash = 0, beltCashT = 0;
function events() {
  if (N.on && N.host && G.ev.length) N.cast({ k: 'ev', e: G.ev.slice(0, 60) });
  for (const e of G.ev) {
    if (e.k === 'drop') { const q = S.pats.find(p => p.id === e.id); if (q) { Sfx.splat(q.x, q.z); fx.puff(q.x, 0.2, q.z, { col: 0xd8d0c0, life: 2.2, vy: 0.25, size: 0.35, op: 0.35 }); } }
    else if (e.k === 'moo') { for (const pen of S.pens) { const c = pen.cows.find(c => c.id === e.id); if (c) { Sfx.moo(c.x, c.z, e.hungry); if (e.hungry && Math.hypot(c.x - me.x, c.z - me.z) < 25) hint(`${c.name} acdır: yemlik boşdur. Yemliyə yaxınlaşıb yem tök.`); } } }
    else if (e.k === 'cash') { if (e.why === 'belt' || e.why === 'grid') { beltCash += e.v; } else if (e.why === 'kerme') { const m = ents.machines.press; if (m) { m.bt = 1.2; pop(`+${e.v}₼`, m.o.position.x, 2.6, m.o.position.z); Sfx.thump(m.o.position.x, m.o.position.z); fx.puff(m.o.position.x, 1.0, m.o.position.z, { col: 0x9a8060, size: 0.7 }); } } }
    else if (e.k === 'lvl') { Sfx.lvl(); toast(`Səviyyə ${e.l}! ${unlocks(e.l)}`, 'gold'); if (!guest()) try { if (window.TNT) TNT.report('peyin', { result: 'win', mode: N.on && N.seats.filter(Boolean).length > 1 ? 'online' : 'bot', level: e.l }); } catch (x) { /* ayrıca */ } }
    else if (e.k === 'hop') { const pg = L.pens[e.p]; Sfx.bot(pg.hopper[0], pg.hopper[1]); fx.puff(pg.hopper[0], 1.4, pg.hopper[1], { col: 0x8a6a48, size: 0.4, life: 0.8, op: 0.5 }); }
    else if (e.k === 'gift') toast(`Qonşu ${e.n} porsiya saman gətirdi. Yemliyə tök.`, 'gold');
    else if (e.k === 'bag') { const m = ents.machines.mixer; if (m) pop('+1 kisə', m.o.position.x, 2.2, m.o.position.z); }
    else if (e.k === 'spread') { const pg = L.pens[e.p]; for (let i = 0; i < 6; i++) fx.puff(pg.c[0] + (Math.random() - 0.5) * 14, 0.3, pg.c[1] + (Math.random() - 0.5) * 9, { col: 0x9a8a5a, size: 1.2, op: 0.4 }); }
  }
  G.ev.length = 0;
}
function unlocks(l) {
  const u = [];
  for (const k in D.FEEDS) if (D.FEEDS[k].lvl === l) u.push(D.FEEDS[k].name);
  for (const k in D.BUILD) if (D.BUILD[k].lvl === l) u.push(D.BUILD[k].name);
  for (const k in D.PEN_ITEMS) if (D.PEN_ITEMS[k].lvl === l) u.push(D.PEN_ITEMS[k].name);
  for (const k in D.UPGRADES) if (D.UPGRADES[k].lvl === l) u.push(D.UPGRADES[k].name);
  D.PEN_LVL.forEach((v, i) => { if (v === l && i) u.push(`Otlaq ${i + 1}`); });
  if (l === 2) u.push('Robot');
  return u.length ? 'Açıldı: ' + u.join(', ') : '';
}

/* ---------- gecə-gündüz ---------- */
const _c = new THREE.Color();
function daylight() {
  const a = (S.clock - 0.25) * PI * 2, el = Math.sin(a);           // 06:00 çıxır, 18:00 batır
  const day = clamp(el * 3 + 0.25, 0, 1), dawn = clamp(1 - Math.abs(el) * 4, 0, 1) * (el > -0.2 ? 1 : 0);
  _v.set(Math.cos(a) * 0.8, Math.max(0.08, el), -0.45).normalize();
  sun.position.set(me.x + _v.x * 60, _v.y * 60, me.z + _v.z * 60); sun.target.position.set(me.x, 0, me.z);
  // gecə də oynanılır: ay işığı (soyuq, zəif günəş) və güclü ətraf işıq
  sun.intensity = 0.7 + 1.9 * day; sun.color.setHex(0xffe2b8).lerp(_c.setHex(0xff9a5a), dawn * 0.7).lerp(_c.setHex(0x9fb4e8), 1 - day);
  hemi.intensity = 0.55 + 0.25 * day; hemi.color.setHex(0xcfe0ff).lerp(_c.setHex(0x8a9ad0), 1 - day);
  scene.backgroundIntensity = 0.3 + 0.7 * day; scene.environmentIntensity = 0.4 + 0.3 * day;
  vmSun.position.copy(sun.position); vmSun.target.position.copy(sun.target.position); vmSun.intensity = sun.intensity; vmSun.color.copy(sun.color);
  vmHemi.intensity = hemi.intensity; vmHemi.color.copy(hemi.color); vmScene.environmentIntensity = scene.environmentIntensity;
  scene.fog.color.copy(FOG_NIGHT).lerp(FOG_DAY, day).lerp(FOG_DAWN, dawn * 0.5);
  const night = 1 - day, glow = night > 0.35 ? 1 : 0;
  renderer.toneMappingExposure = 1.0 + 0.25 * night;
  anim.windows.forEach(m => { m.emissive.setHex(0xffc070); m.emissiveIntensity = 2.5 * glow; });
  anim.warm.forEach(m => { m.emissiveIntensity = 1.2 + 5 * night; });
  // səhər dumanı: 05:00–08:00 arası duman qalınlaşır (Blender renderindəki həcmli duman kimi)
  const morning = clamp(1 - Math.abs(S.clock - 0.27) / 0.06, 0, 1);
  scene.fog.density = 0.0011 + 0.0026 * morning;
}

/* ---------- toxunma idarəetməsi ---------- */
function setupInput() {
  addEventListener('keydown', e => {
    if (e.code === 'Tab') { e.preventDefault(); if (started) panOpen ? closePan() : openPan(); return; }
    if (e.code === 'Escape') { if (panOpen) closePan(); return; }
    if (paused || panOpen) return;
    keys[e.code] = 1; axes();
    if (e.code === 'KeyE' || e.code === 'Space') { if (!inp.use) { inp.use = true; useT = 0; } e.preventDefault(); }
  });
  addEventListener('keyup', e => { keys[e.code] = 0; axes(); if (e.code === 'KeyE' || e.code === 'Space') inp.use = false; });
  canvas.addEventListener('mousedown', e => { if (TOUCH) return; Sfx.wake(); if (!started || paused || panOpen) return; if (!document.pointerLockElement) { lock(); return; } if (e.button === 0) { inp.use = true; useT = 0; } });
  addEventListener('mouseup', () => { if (!TOUCH) inp.use = false; });
  addEventListener('mousemove', e => { if (!started || paused || panOpen || TOUCH) return; if (document.pointerLockElement === canvas) look(clamp(e.movementX, -250, 250), clamp(e.movementY, -250, 250)); });
  document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement !== canvas && started && !paused && !panOpen && !TOUCH) { release(); showMenu(); } });
  // telefon: solda joystik, sağda baxış
  const sk = { id: null, x: 0, y: 0 }, lk = { id: null, x: 0, y: 0 };
  canvas.addEventListener('pointerdown', e => {
    if (!TOUCH) return; Sfx.wake(); if (paused || panOpen) return;
    if (e.clientX < innerWidth * 0.42 && sk.id === null) { sk.id = e.pointerId; sk.x = e.clientX; sk.y = e.clientY; const s = $('stick'); s.hidden = false; s.style.left = sk.x + 'px'; s.style.top = sk.y + 'px'; s.firstElementChild.style.transform = ''; }
    else if (lk.id === null) { lk.id = e.pointerId; lk.x = e.clientX; lk.y = e.clientY; }
  });
  canvas.addEventListener('pointermove', e => {
    if (e.pointerId === sk.id) { let dx = e.clientX - sk.x, dy = e.clientY - sk.y; const l = Math.hypot(dx, dy), m = 55; if (l > m) { dx *= m / l; dy *= m / l; } inp.x = dx / m; inp.y = -dy / m; $('stick').firstElementChild.style.transform = `translate(${dx}px,${dy}px)`; }
    if (e.pointerId === lk.id) { look((e.clientX - lk.x) * 1.5, (e.clientY - lk.y) * 1.5); lk.x = e.clientX; lk.y = e.clientY; }
  });
  const up = e => { if (e.pointerId === sk.id) { sk.id = null; inp.x = inp.y = 0; $('stick').hidden = true; } if (e.pointerId === lk.id) lk.id = null; };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  const ba = $('bAct');
  ba.addEventListener('pointerdown', e => { e.preventDefault(); Sfx.wake(); inp.use = true; useT = 0; });
  ba.addEventListener('pointerup', () => { inp.use = false; }); ba.addEventListener('pointercancel', () => { inp.use = false; }); ba.addEventListener('pointerleave', () => { inp.use = false; });
  $('bTab').onclick = () => { Sfx.wake(); openPan(); };
  $('bMenu').onclick = () => { release(); if (document.pointerLockElement) document.exitPointerLock(); showMenu(); };
  $('pX').onclick = closePan;
  $('pan').addEventListener('click', e => { if (e.target === $('pan')) closePan(); const t = e.target.closest('[data-t]'); if (t) { tab = t.dataset.t; renderPan(); } const a = e.target.closest('[data-a]'); if (a && !a.disabled) panAction(a.dataset.a); });
}

/* ---------- onlayn otaq: şəbəkə hadisələri ---------- */
Object.assign(N.hooks, {
  state: (i, a) => { const r = remote(i); r.tx = a[0]; r.tz = a[1]; r.tyaw = a[2]; r.n = a[4]; if (!r.seen) { r.seen = 1; r.x = a[0]; r.z = a[1]; r.yaw = a[2]; } },
  ask: (m, i) => {
    if (!N.host || !S) return;
    if (m.q === 'full') { N.to(i, { k: 'S', s: packS() }); N.to(i, { k: 'bar', b: hostBars[i] || [] }); }
    else if (m.q === 'a') hostRun(i, String(m.f), m.a);
    else if (m.q === 'auto') S.autoSpread = !!m.v;
  },
  world: m => {
    if (m.k === 'S' && typeof m.s === 'string' && m.s.length < 400000) takeSnap(m.s);
    else if (m.k === 'ev' && Array.isArray(m.e) && G === RG) G.ev.push(...m.e.slice(0, 60).filter(e => e && typeof e.k === 'string'));
    else if (m.k === 'bar' && Array.isArray(m.b)) { myBar = m.b.slice(0, 60).filter(v => v >= 1 && v <= 5).map(v => v | 0); if (RG) RG.S.barrow = myBar; if (S && S !== own.S) S.barrow = myBar; }
  },
  seat: (k, nm, i) => {
    if (k === 'again') { toast('Əlaqə kəsildi, yenidən qoşulur…', 'bad'); return; }
    toast(nm + (k === 'joined' ? ' fermaya gəldi' : k === 'left' ? ' oyundan çıxdı' : ' ilə əlaqə itdi'), k === 'joined' ? 'gold' : '');
    if (k !== 'joined') { dropRemote(i); if (N.host) delete hostBars[i]; }
    roomUI();
  },
  room: fresh => {
    if (fresh) { try { if (window.TNT && TNT.room) TNT.room('#' + N.code, true); } catch (e) { /* ayrıca */ } }      // platformanın Dəvət et düyməsi bu kodu göndərir
    if (fresh && !N.host) { backHome(); myBar = []; N.ask({ q: 'full' }); }
    roomUI(); if (fresh) roomStat(N.host ? 'Otaq hazırdır. Linki və ya kodu dostlarına göndər. Səsli söhbət otaqda özü açılır.' : 'Dostunun fermasına qoşuldun. Səsli söhbət özü açılır.');
  },
  end: (why, was) => {
    backHome(); roomUI();
    const t = { nohost: 'Bu kodla otaq tapılmadı.', full: 'Otaq doludur: 4 nəfər oynayır.', closed: 'Ferma sahibi otağı bağladı. Öz fermana qayıtdın.', gone: 'Əlaqə kəsildi. Öz fermana qayıtdın.', error: 'Qoşulmaq alınmadı.' }[why] || '';
    roomStat(t, true); if (was && t) toast(t, 'bad');
  },
  status: k => roomStat({ wait: 'Qoşulur…', nolib: 'Onlayn modul yüklənmədi. İnterneti yoxla.', badcode: 'Kod 5 simvoldan ibarətdir.', error: 'Otaq yaradılmadı. Yenidən cəhd et.' }[k] || '', k && k !== 'wait')
});
function who() { try { const u = window.parent !== window && window.parent.TNTMe && window.parent.TNTMe(); if (u && u.nick) return String(u.nick); } catch (e) { /* ayrıca */ } return 'Fermer'; }
function roomStat(t, err) { const e = $('rStat'); if (e) { e.textContent = t || ''; e.className = err ? 'err' : ''; } }
function roomUI() {
  if (!$('roomBox')) return;
  $('roomBox').hidden = !N.on; $('setup').hidden = N.on;
  if (N.on) { $('codeBig').textContent = N.code; $('seats').innerHTML = [0, 1, 2, 3].map(i => { const s = N.seats[i]; return `<li class="${s ? '' : 'e'}"><i style="background:${SEATC[i]}"></i>${s ? esc(s.name) + (i === N.me ? ' (sən)' : i === 0 ? ' (ferma sahibi)' : '') : 'Boş yer'}</li>`; }).join(''); }
}
const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function setupRoom() {
  $('bNew').onclick = () => { Sfx.wake(); N.create && N.create(who()); };
  $('bJoin').onclick = () => { Sfx.wake(); N.join && N.join($('code').value, who()); };
  $('code').onkeydown = e => { if (e.key === 'Enter') $('bJoin').click(); };
  $('copyL').onclick = () => { const u = location.href.split('#')[0].split('?')[0] + '?otaq=' + N.code; try { navigator.clipboard.writeText(u).then(() => toast('Link kopyalandı'), () => toast('Kod: ' + N.code)); } catch (e) { toast('Kod: ' + N.code); } };
  $('rLeave').onclick = () => { N.leave(); backHome(); roomUI(); roomStat(''); };
  roomUI();
  // dəvət linki: ?otaq=KOD və ya #KOD
  const q = new URLSearchParams(location.search).get('otaq') || decodeURIComponent(location.hash.slice(1)); const code = String(q || '').replace(/^#/, '').toUpperCase();
  if (/^[A-Z0-9]{5}$/.test(code)) { $('code').value = code; const t0 = Date.now(), go = () => { let p = null; try { p = window.parent !== window && window.parent.TNTMe && window.parent.TNTMe(); } catch (e) { /* ayrıca */ } if (p || window.parent === window || Date.now() - t0 > 2500) N.join(code, who()); else setTimeout(go, 200); }; go(); }
}

/* ---------- menyu ---------- */
function showMenu() {
  paused = true; $('menu').hidden = false; $('hud').hidden = true;
  $('go').textContent = started ? 'Davam et' : (S && S.earned > 0 ? 'Fermaya qayıt' : 'Fermaya get');
  $('snd').textContent = SV.snd ? 'Səs: açıq' : 'Səs: bağlı'; $('qual').textContent = HI ? 'Qrafika: yüksək' : 'Qrafika: sürətli';
  $('stat').textContent = guest() ? 'Dostunun fermasındasan' : S && S.earned > 0 ? `Səviyyə ${S.lvl} · ${A.cowCount()} inək · ümumi qazanc ${money(S.earned)}₼` : '';
  roomUI();
  $('sens').value = SV.sens;
}
function setupMenu() {
  $('go').onclick = () => { Sfx.wake(); $('menu').hidden = true; $('hud').hidden = false; paused = false; started = true; lock(); if (!S.tut) hint(TOUCH ? 'Otlaqdakı peyinə yaxınlaş, sağdakı düymə ilə yığ.' : 'Otlaqdakı peyinə yaxınlaş və E bas (və ya klik et).'); };
  $('snd').onclick = () => { Sfx.set(!SV.snd); showMenu(); };
  $('qual').onclick = () => { SV.q = HI ? 'lo' : 'hi'; saveSV(); save(); location.reload(); };
  $('help').onclick = () => { const h = $('how'); h.hidden = !h.hidden; $('help').setAttribute('aria-expanded', String(!h.hidden)); };
  $('sens').oninput = e => { SV.sens = +e.target.value; saveSV(); };
  $('reset').onclick = () => {
    $('dBody').innerHTML = '<h2>Fermanı sıfırdan başlayaq?</h2><p class="lead">Pul, inəklər, robotlar və tikililər silinəcək. Bunu geri qaytarmaq olmur.</p><button class="pri" id="rY">Bəli, sıfırla</button><button id="rN">Xeyr</button>';
    $('dlg').hidden = false; $('rN').onclick = () => { $('dlg').hidden = true; };
    $('rY').onclick = () => { try { localStorage.removeItem(KEY); } catch (e) { /* bağlı */ } location.reload(); };
  };
}

/* ---------- yaddaş ---------- */
function save() { if (!S || (own && S !== own.S)) return; S.seen = Date.now(); try { localStorage.setItem(KEY, JSON.stringify({ n: Math.round(played), at: Date.now(), d: JSON.stringify(S) })); } catch (e) { /* dolu */ } }
addEventListener('pagehide', save);
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
window.TNTLeave = save;

/* ---------- əsas dövrə ---------- */
const timer = new Timer();
let hudT = 0, saveT = 0, panT = 0, tutT = 0;
let perfT = 0, perfN = 0, perfS = 0;
function adapt(dt) {
  // kəskinlik: telefon yavaşlayanda piksel sıxlığı azalır, rahat işləyəndə geri qalxır
  perfS += dt; perfN++; perfT += dt; if (perfT < 2) return;
  const avg = perfS / perfN; perfT = perfS = perfN = 0;
  let np = pr;
  if (avg > 1 / 38 && pr > 1) np = Math.max(1, pr - 0.25);
  else if (avg < 1 / 57 && pr < PR_MAX) np = Math.min(PR_MAX, pr + 0.25);
  if (np !== pr) { pr = np; renderer.setPixelRatio(pr); renderer.setSize(innerWidth, innerHeight); if (composer) { composer.setPixelRatio(pr); composer.setSize(innerWidth, innerHeight); } }
}
function frame() {
  timer.update(); const dt = clamp(timer.getDelta(), 0, 0.1);
  if (!paused && !document.hidden) adapt(dt);
  if (S && guest()) { if (S !== own.S) { S.t += dt; S.clock = (S.clock + dt / 480) % 1; } }       // qonaq: ferma otaq sahibindədir
  else if (S && (!paused || (N.on && N.host))) { G.tick(dt); if (!paused) played += dt; }
  if (S) {
    move(dt);
    camera.position.set(me.x, 1.68 + Math.sin(me.bob * 2) * 0.03, me.z);
    camera.rotation.set(me.pitch, me.yaw, 0, 'YXZ');
    vmCam.position.copy(camera.position); vmCam.quaternion.copy(camera.quaternion);
    syncCows(dt); syncRobots(dt); syncPats(); syncPenProps(); syncMachines(dt); syncViewModel(dt); syncRemotes(dt); net(dt);
    wT -= dt; if (wT <= 0) { wT = 0.5; const k = worldKey(); if (k !== wKey) { wKey = k; refreshWorld(); } }
    if (anim.beltMat) anim.beltMat.map.offset.y -= dt * D.BELT_SPEED;
    fx.update(dt); daylight(); events();
    if (!paused && !panOpen) {
      target = findTarget(); const pr = promptFor(target);
      $('cross').classList.toggle('on', !!pr && !pr[2]);
      if (pr) { $('prompt').hidden = false; $('promptT').textContent = pr[0]; $('bActT').textContent = pr[1]; $('bAct').classList.toggle('off', !!pr[2]); }
      else { $('prompt').hidden = true; $('bActT').textContent = '—'; $('bAct').classList.add('off'); }
      label(target);
      if (inp.use) { useT -= dt; if (useT <= 0) { const did = act(target, useT < 0); useT = did && (target.kind === 'pat' || target.kind === 'hopper') ? 0.32 : 9; if (!did && target && target.kind !== 'pat') inp.use = false; } }
    } else { $('lbl').innerHTML = ''; }
    hudT -= dt; if (hudT <= 0) { hudT = 0.15; hud(); }
    if (panOpen) { panT -= dt; if (panT <= 0) { panT = 1; renderPan(); } }
    beltCashT -= dt; if (beltCashT <= 0) { beltCashT = 8; if (beltCash >= 1) { toast(`Konveyer və elektrik satışı: +${money(beltCash)}₼`); Sfx.coin(); } beltCash = 0; }
    hintT -= dt; if (hintT <= 0) $('hint').classList.remove('on');
    tutT -= dt; if (tutT <= 0 && started && !paused) { tutT = 25; tutor(); }
    saveT -= dt; if (saveT <= 0) { saveT = 5; save(); }
    if (G.ev.length === 0 && S.stats) buildBelts();
  }
  if (composer) composer.render();
  else { renderer.render(scene, camera); renderer.autoClear = false; renderer.clearDepth(); renderer.render(vmScene, vmCam); renderer.autoClear = true; }
}
function tutor() {
  if (S.tut === 0) hint('Otlaqdakı peyinlərə yaxınlaş və yığ.');
  else if (S.tut === 1) hint(S.barrow.length ? 'İndi peyini yarddakı Qəbul məntəqəsinə apar və sat.' : 'Peyin yığ, sonra Qəbul məntəqəsində sat.');
  else if (S.tut === 2) hint('Yemliyi doldur: inəklər yemləndikcə peyin salır. Yemi planşetdən alırsan.');
  else if (S.lvl >= 2 && !S.robots.length) hint('Planşetdə Tikinti: kürəkçi robot al, peyini özü toplasın.');
  else if (S.lvl >= 3 && !S.b.sorter) hint('Paylayıcı tik və otlağa konveyer çək: toplama qutusu özü boşalsın.');
  else if (D.FEED_KEYS.every(k => S.stock[k] < 5)) hint('Anbarda yem azdır. Planşetdə Mağaza bölməsindən al.');
}

/* ---------- başla ---------- */
async function start() {
  setupInput(); setupMenu();
  try { await load(); } catch (e) { console.error(e); $('ldT').textContent = 'Fayllar yüklənmədi. İnterneti yoxlayıb səhifəni yeniləyin.'; return; }
  setupProtos(); setupWorld();
  const saved = readSave();
  G = Sim.create(L, saved); S = G.S; A = G.act; own = { G, S, A };
  buildStatic(); buildPens(); buildMachines(); buildBelts(); setupViewModel(); fx.init(); wKey = worldKey();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { buildPensSigns(); });
  me.x = L.spawn[0]; me.z = L.spawn[1]; me.yaw = 0;
  if (saved && saved.seen) {
    const away = (Date.now() - saved.seen) / 1000;
    if (away > 90 && (S.robots.length || S.pens.some(p => p.conveyor))) {
      const r = G.catchUp(away);
      if (r.v > 0) { $('dBody').innerHTML = `<h2>Sən yoxkən</h2><p class="lead">Robotlar və konveyerlər ${Math.round(r.sec * 2 / 60)} dəqiqə işlədi: <b>+${money(r.v)}₼</b>.</p><button class="pri" id="dOk">Əla</button>`; $('dlg').hidden = false; $('dOk').onclick = () => { $('dlg').hidden = true; }; }
    }
  }
  timer.connect && timer.connect(document);
  renderer.setAnimationLoop(frame);
  $('load').hidden = true;
  showMenu(); setupRoom();
}
function buildPensSigns() { refreshWorldSigns(); }
function refreshWorldSigns() {
  // şrift yüklənəndən sonra lövhələri yenidən çək
  for (const k in ents.markers) if (ents.markers[k]) { scene.remove(ents.markers[k]); ents.markers[k] = null; }
  buildMachines(); buildPens();
  if (ents.sale) setFace(ents.sale, 'Sale_Sign', [['QƏBUL MƏNTƏQƏSİ', 50], [D.VAL.slice(1).map((v, i) => (i + 1) + '★ ' + v + '₼').join('   '), 30, '#7a4a10']], 1024, 300);
}
start();
