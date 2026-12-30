/* BAKI YARIŞI — qrafika, idarəetmə, səs, interfeys.
   Modellər və teksturlar Blender-də hazırlanıb (assets/*.glb), məntiq sim.js-dədir. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { Timer } from 'three/addons/misc/Timer.js';
import * as S from './sim.js';

const $ = id => document.getElementById(id);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const ease = (rate, dt) => 1 - Math.exp(-rate * dt);
const TOUCH = matchMedia('(pointer:coarse)').matches || ('ontouchstart' in window && innerWidth < 1000);
const V = '?v=1';

/* ---------- yaddaş və ayarlar ---------- */
const KEY = 'yaris-1';
const DEF = { mode: 'race', diff: 1, color: 0, q: TOUCH ? 'lo' : 'hi', snd: true, cam: 0, auto: TOUCH, best: {}, wins: 0, n: 0 };
let SV = DEF;
try { SV = Object.assign({}, DEF, JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) { /* bağlı */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(SV)); } catch (e) { /* dolu */ } };
const COLORS = [['#d71920', 'Qırmızı'], ['#1f6feb', 'Göy'], ['#f2b31b', 'Sarı'], ['#1faa59', 'Yaşıl'], ['#f4f4f0', 'Ağ'], ['#7a3cff', 'Bənövşəyi']];
const BOT_NAMES = ['Murad', 'Nigar', 'Rauf', 'Aysel', 'Orxan', 'Leyla'];
const DIFF = [['Asan', [0.86, 0.88, 0.9, 0.91, 0.93]], ['Orta', [0.92, 0.94, 0.96, 0.97, 0.99]], ['Çətin', [0.97, 0.99, 1.0, 1.02, 1.04]]];
const HI = SV.q === 'hi';

/* ---------- render ---------- */
const canvas = $('cv');
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: HI, powerPreference: 'high-performance' });
} catch (e) { $('ldT').textContent = 'Bu cihazda 3D qrafika (WebGL) işləmir.'; throw e; }
renderer.setPixelRatio(Math.min(devicePixelRatio, HI ? 1.5 : 1));
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = HI;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.3, 3200);
scene.fog = new THREE.FogExp2(0xd6b49e, 0.00085);
const hemi = new THREE.HemisphereLight(0xc6d4ff, 0x6a5848, 0.7);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffc49a, 2.4);
const SUN_DIR = new THREE.Vector3(-0.937, 0.14, 0.323).normalize();   // Blender səmasındakı günəşlə eyni yön
sun.castShadow = HI;
sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 260 });
sun.shadow.bias = -0.0006;
scene.add(sun, sun.target);
window.YR = { renderer, scene, camera };

let composer = null;
if (HI) {
  composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(innerWidth / 2, innerHeight / 2), 0.55, 0.45, 0.86));
  composer.addPass(new OutputPass());
}
function resize() {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  if (composer) composer.setSize(innerWidth, innerHeight);
  drawMini();
}
addEventListener('resize', resize);

/* ---------- yükləmə ---------- */
const mgr = new THREE.LoadingManager();
const prog = {};
const bar = () => { const v = Object.values(prog); const p = v.length ? v.reduce((a, b) => a + b, 0) / 6 : 0; $('ldB').style.width = Math.round(p * 100) + '%'; };
const gl = new GLTFLoader(mgr), tl = new THREE.TextureLoader(mgr);
const loadGLB = (url, k) => new Promise((res, rej) => gl.load(url + V, res, x => { if (x.total) { prog[k] = x.loaded / x.total; bar(); } }, rej));
const loadTex = (url, k) => new Promise((res, rej) => tl.load(url + V, t => { prog[k] = 1; bar(); res(t); }, undefined, rej));

let T, world, carProto, envTex, skyTex, smokeTex;
async function load() {
  const [J, w, c, e, sk, s] = await Promise.all([
    fetch('assets/track.json' + V).then(r => r.json()).then(j => { prog.t = 1; bar(); return j; }),
    loadGLB('assets/baku.glb', 'w'), loadGLB('assets/racer.glb', 'c'), loadTex('assets/env.jpg', 'e'), loadTex('assets/sky.jpg', 'k'), loadTex('assets/smoke.png', 's')
  ]);
  T = S.makeTrack(J); world = w.scene; carProto = c.scene; envTex = e; skyTex = sk; smokeTex = s;
}

/* ---------- dünya ---------- */
const anim = { flames: [], water: null, lamps: [] };
function setupWorld() {
  // fon: yalnız səma və dəniz; əks olunma: şəhərin özü ilə çəkilmiş 360° panorama (ikisi də Blender-də)
  for (const t of [envTex, skyTex]) { t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace; }
  scene.background = skyTex;
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromEquirectangular(envTex).texture;
  scene.environmentIntensity = 0.85;
  pm.dispose();
  world.traverse(o => {
    if (!o.isMesh) return;
    const m = o.material;
    if (/^(Road|Verge|Kerbs|StartLine|Ground|Hill)/.test(o.name)) o.receiveShadow = HI;
    if (m && m.name === 'M_FlameGlass') { m.userData.base = m.emissiveIntensity; anim.flames.push(m); }
    if (m && m.name === 'M_Water') {
      m.roughness = 0.04; m.metalness = 0.0; m.color.set(0x0b3442); m.envMapIntensity = 1.25;
      m.normalScale.set(0.6, 0.6); m.normalMap.wrapS = m.normalMap.wrapT = THREE.RepeatWrapping; anim.water = m;
    }
    if (m && m.name === 'M_Road') { m.envMapIntensity = 0.6; }
    if (/^StartLamp(\d)/.test(o.name)) { o.material = m.clone(); anim.lamps[+o.name.slice(9) - 1] = o.material; }
    if (o.isInstancedMesh) { o.frustumCulled = true; o.computeBoundingSphere(); }
  });
  scene.add(world);
  // nöqtə işıqları: hər lampa işıq versə telefon ağırlaşar — işıq emissiya və bloom ilə görünür
}

/* ---------- maşınlar ---------- */
const blobTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  const r = g.createRadialGradient(32, 32, 4, 32, 32, 31); r.addColorStop(0, 'rgba(0,0,0,.62)'); r.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
})();
function makeCarMesh(color) {
  const root = carProto.clone(true), mats = {};
  root.traverse(o => {
    if (!o.isMesh) return;
    o.castShadow = HI;
    const ms = Array.isArray(o.material) ? o.material : [o.material];
    const nm = ms.map(m => {
      if (m.name === 'Paint' || m.name === 'Taillight' || m.name === 'Headlight') { mats[m.name] = mats[m.name] || m.clone(); return mats[m.name]; }
      return m;
    });
    o.material = Array.isArray(o.material) ? nm : nm[0];
  });
  if (mats.Paint) { mats.Paint.color.set(color); mats.Paint.color.convertSRGBToLinear && 0; }
  const wheels = ['Wheel_FL', 'Wheel_FR', 'Wheel_RL', 'Wheel_RR'].map(n => root.getObjectByName(n));
  wheels.forEach(w => { if (w) w.rotation.order = 'YXZ'; });
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 5.2), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2; blob.position.y = 0.04; blob.renderOrder = 1;
  const g = new THREE.Group(); g.add(root, blob);
  return { g, wheels, tail: mats.Taillight, head: mats.Headlight };
}

/* ---------- hissəciklər: təkər tüstüsü (Blender sprite vərəqi) və qığılcımlar ---------- */
function particles(n, opt) {
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(n * 3), life = new Float32Array(n).fill(2), size = new Float32Array(n);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aLife', new THREE.BufferAttribute(life, 1));
  geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
  const mat = new THREE.ShaderMaterial({
    uniforms: { map: { value: opt.map || null }, uScale: { value: innerHeight / 2 }, uColor: { value: new THREE.Color(opt.color || 0xffffff) } },
    vertexShader: `attribute float aLife; attribute float aSize; varying float vLife; uniform float uScale;
      void main(){ vLife=aLife; vec4 mv=modelViewMatrix*vec4(position,1.0); gl_Position=projectionMatrix*mv;
        gl_PointSize = aLife>=1.0 ? 0.0 : aSize*uScale/max(-mv.z,0.5); }`,
    fragmentShader: opt.map ? `uniform sampler2D map; varying float vLife;
      void main(){ float f=floor(vLife*15.99); vec2 cell=vec2(mod(f,4.0), 3.0-floor(f/4.0));
        vec2 uv=(cell+vec2(gl_PointCoord.x,1.0-gl_PointCoord.y))/4.0; vec4 c=texture2D(map,uv);
        float a=c.a*(1.0-vLife)*0.85; if(a<0.01) discard; gl_FragColor=vec4(mix(vec3(0.78,0.74,0.72),c.rgb,0.5),a); }`
      : `uniform vec3 uColor; varying float vLife; void main(){ vec2 d=gl_PointCoord-0.5; float a=(1.0-vLife)*smoothstep(0.5,0.1,length(d));
        gl_FragColor=vec4(uColor*(1.5-vLife),a); }`,
    transparent: true, depthWrite: false, blending: opt.add ? THREE.AdditiveBlending : THREE.NormalBlending
  });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; scene.add(pts);
  const vel = new Float32Array(n * 3), dur = new Float32Array(n).fill(1), grow = new Float32Array(n);
  let head = 0;
  return {
    mat,
    emit(x, y, z, vx, vy, vz, s, d, gr) {
      const i = head; head = (head + 1) % n;
      pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; vel[i * 3] = vx; vel[i * 3 + 1] = vy; vel[i * 3 + 2] = vz;
      life[i] = 0; size[i] = s; dur[i] = d; grow[i] = gr || 0;
    },
    update(dt, gy) {
      for (let i = 0; i < n; i++) {
        if (life[i] >= 1) continue;
        life[i] = Math.min(1, life[i] + dt / dur[i]);
        vel[i * 3 + 1] += (gy || 0) * dt;
        const k = Math.exp(-1.6 * dt); vel[i * 3] *= k; vel[i * 3 + 2] *= k;
        pos[i * 3] += vel[i * 3] * dt; pos[i * 3 + 1] += vel[i * 3 + 1] * dt; pos[i * 3 + 2] += vel[i * 3 + 2] * dt;
        if (pos[i * 3 + 1] < 0.05) { pos[i * 3 + 1] = 0.05; vel[i * 3 + 1] *= -0.3; }
        size[i] += grow[i] * dt;
      }
      geo.attributes.position.needsUpdate = geo.attributes.aLife.needsUpdate = geo.attributes.aSize.needsUpdate = true;
    }
  };
}
let smoke, sparks;

/* ---------- səs ---------- */
const Sfx = (() => {
  let A = null, out, eng, eng2, ef, eg, sq, sg, wd, wg;
  const wake = () => {
    if (A) { if (A.state === 'suspended') A.resume(); return; }
    try {
      A = new (window.AudioContext || window.webkitAudioContext)(); out = A.createGain(); out.gain.value = SV.snd ? 0.8 : 0; out.connect(A.destination);
      eng = A.createOscillator(); eng.type = 'sawtooth'; eng2 = A.createOscillator(); eng2.type = 'square';
      ef = A.createBiquadFilter(); ef.type = 'lowpass'; ef.frequency.value = 700; ef.Q.value = 3; eg = A.createGain(); eg.gain.value = 0;
      eng.connect(ef); eng2.connect(ef); ef.connect(eg); eg.connect(out); eng.start(); eng2.start();
      const b = A.createBuffer(1, A.sampleRate * 2, A.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const n1 = A.createBufferSource(); n1.buffer = b; n1.loop = true; const bp = A.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1800; bp.Q.value = 6;
      sg = A.createGain(); sg.gain.value = 0; n1.connect(bp); bp.connect(sg); sg.connect(out); n1.start();
      const n2 = A.createBufferSource(); n2.buffer = b; n2.loop = true; const lp = A.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 500;
      wg = A.createGain(); wg.gain.value = 0; n2.connect(lp); lp.connect(wg); wg.connect(out); n2.start();
    } catch (e) { A = null; }
  };
  const tone = (f, t0, len, type, v) => { if (!A || !SV.snd) return; const o = A.createOscillator(), g = A.createGain(); o.type = type || 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, A.currentTime + t0); g.gain.exponentialRampToValueAtTime(v || 0.2, A.currentTime + t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, A.currentTime + t0 + len); o.connect(g); g.connect(out); o.start(A.currentTime + t0); o.stop(A.currentTime + t0 + len + 0.05); };
  const G = [0, 13, 24, 35, 47, 59, 90];
  return {
    wake, tone,
    engine(c, gas, on) {
      if (!A) return; const v = Math.abs(S.fwd(c)); let g = 1; while (g < 6 && v > G[g]) g++;
      const r = clamp((v - G[g - 1]) / (G[g] - G[g - 1]), 0, 1), rpm = on ? 0.18 + 0.82 * r : 0.15 + gas * 0.5;
      const f = 48 + rpm * 125 + (c.boost ? 20 : 0), t = A.currentTime;
      eng.frequency.setTargetAtTime(f, t, 0.05); eng2.frequency.setTargetAtTime(f * 0.5, t, 0.05);
      ef.frequency.setTargetAtTime(400 + rpm * 1400 + gas * 600, t, 0.08);
      eg.gain.setTargetAtTime(0.07 + gas * 0.07, t, 0.1);
      sg.gain.setTargetAtTime(clamp((c.slip - 3) / 7, 0, 1) * 0.16, t, 0.05);
      wg.gain.setTargetAtTime(clamp(v / 70, 0, 1) * 0.12, t, 0.2);
    },
    hush() { if (A) { const t = A.currentTime; eg.gain.setTargetAtTime(0, t, 0.1); sg.gain.setTargetAtTime(0, t, 0.05); wg.gain.setTargetAtTime(0, t, 0.1); } },
    thud(f) { tone(70 + f, 0, 0.22, 'triangle', clamp(f / 30, 0.1, 0.45)); tone(140, 0.01, 0.1, 'square', clamp(f / 60, 0.03, 0.15)); },
    beep(hi) { tone(hi ? 880 : 440, 0, hi ? 0.5 : 0.22, 'square', 0.12); },
    toggle() { SV.snd = !SV.snd; save(); if (out) out.gain.value = SV.snd ? 0.8 : 0; return SV.snd; }
  };
})();

/* ---------- yarış vəziyyəti ---------- */
let cars = [], meshes = [], player = null, phase = 'menu', countT = 0, goT = 0, paused = true, shake = 0, lastMsg = '';
const camPos = new THREE.Vector3(), camLook = new THREE.Vector3();

function startRace() {
  meshes.forEach(m => scene.remove(m.g)); meshes = [];
  const solo = SV.mode === 'tt';
  const slots = solo ? [5] : [0, 1, 2, 3, 4, 5];
  const me = solo ? 5 : 3;                                           // oyunçu 4-cü sırada başlayır
  const skills = DIFF[SV.diff][1].slice();
  const palette = ['#1f6feb', '#f2b31b', '#1faa59', '#f4f4f0', '#7a3cff', '#ff6a00', '#d71920'].filter(c => c !== COLORS[SV.color][0]);
  let b = 0;
  cars = slots.map((s, k) => {
    if (s === me) return S.makeCar(T, s, { name: 'Sən', color: COLORS[SV.color][0] });
    const sk = skills[skills.length - 1 - b];
    return S.makeCar(T, s, { ai: true, name: BOT_NAMES[b], color: palette[b++ % palette.length], skill: sk, pref: ((k % 3) - 1) * 1.1 });
  });
  player = cars.find(c => !c.ai);
  meshes = cars.map(c => { const m = makeCarMesh(c.color); scene.add(m.g); return m; });
  syncMeshes(0);
  phase = 'count'; countT = 0; goT = 0; paused = false; lastMsg = '';
  anim.lamps.forEach(m => { if (m) m.emissiveIntensity = 0; });
  const p = player; camPos.set(p.x - Math.sin(p.h) * 9, 3.2, p.z - Math.cos(p.h) * 9); camLook.set(p.x, 1, p.z);
  $('menu').hidden = true; $('res').hidden = true; $('hud').hidden = false;
  $('lapsN').textContent = S.LAPS; $('posN').textContent = cars.length;
  $('posBox').hidden = solo; $('board').hidden = solo;
  SV.n++; save();
  drawMini();
}

function syncMeshes(dt) {
  cars.forEach((c, i) => {
    const m = meshes[i]; m.g.position.set(c.x, 0, c.z); m.g.rotation.y = c.h;
    // gövdə: təcil və dönmədə bir az əyilir
    const body = m.g.children[0];
    body.rotation.z += (clamp(-c.yaw * Math.abs(S.fwd(c)) * 0.004, -0.06, 0.06) - body.rotation.z) * ease(8, dt || 1);
    body.rotation.x += (clamp((c.inp.brake - c.inp.gas * 0.5) * 0.02, -0.02, 0.03) - body.rotation.x) * ease(6, dt || 1);
    m.wheels.forEach((w, k) => { if (!w) return; w.rotation.x = c.spin; if (k < 2) w.rotation.y = c.steer; });
    if (m.tail) m.tail.emissiveIntensity = c.inp.brake > 0.1 ? 7 : 2.2;
  });
}

/* ---------- idarəetmə ---------- */
const keys = {};
addEventListener('keydown', e => {
  keys[e.code] = true; Sfx.wake();
  if (e.code === 'KeyC') cycleCam();
  if (e.code === 'KeyR' && phase === 'race') S.respawn(T, player);
  if ((e.code === 'Escape' || e.code === 'KeyP') && (phase === 'race' || phase === 'count')) togglePause();
  if (/Arrow|Space/.test(e.code)) e.preventDefault();
});
addEventListener('keyup', e => { keys[e.code] = false; });
const touchState = { l: 0, r: 0, gas: 0, brake: 0, nitro: 0 };
document.querySelectorAll('[data-t]').forEach(b => {
  const k = b.dataset.t;
  const on = e => { e.preventDefault(); Sfx.wake(); touchState[k] = 1; b.classList.add('on'); try { b.setPointerCapture(e.pointerId); } catch (x) { /* yox */ } };
  const off = e => { touchState[k] = 0; b.classList.remove('on'); };
  b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('lostpointercapture', off);
});
let steerIn = 0;
function readInput(dt) {
  const L = keys.ArrowLeft || keys.KeyA || touchState.l, R = keys.ArrowRight || keys.KeyD || touchState.r;
  const target = (L ? 1 : 0) - (R ? 1 : 0);
  steerIn += (target - steerIn) * Math.min(1, dt * (target ? 7 : 10));
  const brake = keys.ArrowDown || keys.KeyS || keys.Space || touchState.brake ? 1 : 0;
  let gas = keys.ArrowUp || keys.KeyW || touchState.gas ? 1 : 0;
  if (SV.auto && TOUCH && !brake) gas = 1;
  player.inp.gas = gas; player.inp.brake = brake; player.inp.steer = steerIn;
  player.inp.nitro = !!(keys.ShiftLeft || keys.ShiftRight || keys.KeyN || touchState.nitro);
}
function cycleCam() { SV.cam = (SV.cam + 1) % 3; save(); flash(['Arxa kamera', 'Yaxın kamera', 'Kapot kamerası'][SV.cam]); }

/* ---------- kamera ---------- */
const tmpV = new THREE.Vector3();
function updateCamera(dt) {
  const p = player, f = S.fwd(p), sp = Math.abs(f), sx = Math.sin(p.h), cz = Math.cos(p.h);
  const cfg = [[7.6, 2.7, 1.25], [5.4, 1.95, 1.0], [-1.25, 1.18, 1.05]][SV.cam];
  const back = cfg[0] + sp * 0.03, up = cfg[1];
  tmpV.set(p.x - sx * back, up, p.z - cz * back);
  if (SV.cam === 2) camPos.copy(tmpV); else camPos.lerp(tmpV, ease(9, dt));
  const look = SV.cam === 2 ? 30 : 7;
  tmpV.set(p.x + sx * look, cfg[2], p.z + cz * look);
  camLook.lerp(tmpV, ease(SV.cam === 2 ? 30 : 12, dt));
  camera.position.copy(camPos);
  if (shake > 0) { camera.position.x += (Math.random() - 0.5) * shake; camera.position.y += (Math.random() - 0.5) * shake; shake = Math.max(0, shake - dt * 2.5); }
  camera.lookAt(camLook);
  const fov = 60 + sp * 0.16 + (p.boost ? 7 : 0);
  if (Math.abs(camera.fov - fov) > 0.05) { camera.fov += (fov - camera.fov) * ease(4, dt); camera.updateProjectionMatrix(); }
  // kölgə kamerası oyunçunu izləyir
  sun.position.set(p.x + SUN_DIR.x * 120, SUN_DIR.y * 120 + 8, p.z + SUN_DIR.z * 120);
  sun.target.position.set(p.x, 0, p.z);
}

/* ---------- interfeys ---------- */
let flashT = 0;
function flash(t, s = 1.4) { $('msg').textContent = t; $('msg').classList.add('on'); flashT = s; }
const mini = $('mini'), mctx = mini.getContext('2d');
let mb = null;
function drawMini() {
  if (!T) return;
  const r = devicePixelRatio || 1, W = mini.clientWidth || 150, H = mini.clientHeight || 90;
  mini.width = W * r; mini.height = H * r;
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; T.P.forEach(p => { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); });
  const sc = Math.min((W - 14) / (x1 - x0), (H - 14) / (z1 - z0));
  mb = { r, sc, ox: (W - (x1 - x0) * sc) / 2 - x0 * sc, oz: (H - (z1 - z0) * sc) / 2 - z0 * sc };
}
function paintMini() {
  if (!mb) return; const { r, sc, ox, oz } = mb; const c = mctx;
  c.setTransform(r, 0, 0, r, 0, 0); c.clearRect(0, 0, mini.width, mini.height);
  c.lineJoin = 'round'; c.beginPath(); T.P.forEach((p, i) => { if (i % 4) return; const X = ox + p.x * sc, Z = oz + p.z * sc; i ? c.lineTo(X, Z) : c.moveTo(X, Z); }); c.closePath();
  c.strokeStyle = 'rgba(0,0,0,.55)'; c.lineWidth = 6; c.stroke(); c.strokeStyle = '#e9edf3'; c.lineWidth = 3; c.stroke();
  const s0 = T.P[T.start]; c.fillStyle = '#ffcf4a'; c.fillRect(ox + s0.x * sc - 1.5, oz + s0.z * sc - 4, 3, 8);
  cars.forEach(k => { c.beginPath(); c.arc(ox + k.x * sc, oz + k.z * sc, k === player ? 4.5 : 3.2, 0, 7); c.fillStyle = k.color; c.fill(); c.lineWidth = 1.5; c.strokeStyle = '#0e1522'; c.stroke(); });
}
let hudT = 0;
function updateHud(dt) {
  hudT -= dt; const p = player;
  $('spd').textContent = S.kmh(p);
  $('nit').style.width = Math.round(p.nitro * 100) + '%';
  $('nitroB').classList.toggle('ready', p.nitro > 0.15);
  if (hudT > 0) return; hudT = 0.1;
  const ord = S.order(cars), pos = ord.indexOf(p) + 1;
  $('posV').textContent = pos;
  $('lapV').textContent = clamp(p.lap, 1, S.LAPS);
  $('lapT').textContent = S.fmt(p.lap >= 1 ? p.lapT : 0);
  const rec = SV.best[SV.mode];
  $('bestT').textContent = S.fmt(p.best || rec || null);
  $('board').innerHTML = ord.map((c, i) => `<li class="${c === p ? 'me' : ''}"><b>${i + 1}</b><i style="background:${c.color}"></i>${c.name}</li>`).join('');
  paintMini();
}

/* ---------- əsas dövrə ---------- */
const timer = new Timer();
let fps = 60, simAcc = 0;
const STEP = 1 / 120;
renderer.setAnimationLoop(() => {
  timer.update(); const dt = clamp(timer.getDelta(), 0, 0.1);
  fps += (1 / Math.max(dt, 1e-3) - fps) * 0.05;
  if (anim.water) { anim.water.normalMap.offset.x += dt * 0.012; anim.water.normalMap.offset.y += dt * 0.007; }
  anim.t = (anim.t || 0) + dt; anim.flames.forEach((m, i) => { m.emissiveIntensity = m.userData.base * (0.8 + 0.2 * Math.sin(anim.t * 2.3 + i) * Math.sin(anim.t * 3.7)); });
  if (T && player && !paused) frame(dt);
  else if (T && phase === 'menu') menuOrbit(dt);
  if (smoke) { smoke.update(paused ? 0 : dt, 0.6); sparks.update(paused ? 0 : dt, -9); }
  if (composer) composer.render(); else renderer.render(scene, camera);
});

let orbitA = 0;
function menuOrbit(dt) {
  orbitA += dt * 0.05;
  const p = T.P[(T.start + 40) % T.n];
  camera.position.set(p.x + Math.cos(orbitA) * 70, 26, p.z + Math.sin(orbitA) * 70 + 20);
  camera.lookAt(p.x - 120, 30, p.z - 120);
}

function frame(dt) {
  if (phase === 'count') {
    countT += dt;
    const lit = Math.min(5, Math.floor(countT / 0.8));
    anim.lamps.forEach((m, i) => { if (m) m.emissiveIntensity = i < lit ? 9 : 0; });
    const shown = countT < 4.6 ? String(Math.max(1, 5 - lit)) : '';
    if (lit !== frame.lit) { frame.lit = lit; if (lit >= 1 && lit <= 5) Sfx.beep(false); }
    if (countT > 4.6) {
      phase = 'race'; anim.lamps.forEach(m => { if (m) m.emissiveIntensity = 0; }); Sfx.beep(true); flash('GET!', 1.0);
    } else { $('msg').textContent = lit ? '●'.repeat(lit) : 'Hazır ol'; $('msg').classList.add('on'); flashT = 0.2; }
    readInput(dt);
    Sfx.engine(player, player.inp.gas, false);
    updateCamera(dt); syncMeshes(dt); updateHud(dt);
    return;
  }
  readInput(dt);
  simAcc += dt;
  let walls = 0;
  while (simAcc >= STEP) {
    simAcc -= STEP;
    for (const c of cars) {
      if (c.done && c !== player) { c.inp.gas = 0; c.inp.brake = 0.4; c.inp.steer *= 0.9; }
      else if (c.ai) S.drive(T, c, cars, player);
      if (c === player && c.done) { S.drive(T, c, cars, null); c.inp.gas *= 0.4; }
      const r = S.stepCar(T, c, STEP);
      if (r.wall > 3) {
        const m = meshes[cars.indexOf(c)];
        for (let k = 0; k < 10; k++) sparks.emit(c.x + Math.sin(c.h) * 1.5, 0.6, c.z + Math.cos(c.h) * 1.5, (Math.random() - 0.5) * 9, 2 + Math.random() * 4, (Math.random() - 0.5) * 9, 0.22, 0.35 + Math.random() * 0.2);
        if (c === player) { walls = Math.max(walls, r.wall); }
      }
    }
    for (const h of S.collide(cars)) {
      if (h.f > 2) for (let k = 0; k < 6; k++) sparks.emit(h.x, 0.7, h.z, (Math.random() - 0.5) * 7, 2 + Math.random() * 3, (Math.random() - 0.5) * 7, 0.2, 0.3);
      if ((h.a === player || h.b === player) && h.f > 2) { shake = Math.max(shake, clamp(h.f * 0.04, 0, 0.35)); Sfx.thud(h.f); }
    }
  }
  if (walls) { shake = Math.max(shake, clamp(walls * 0.03, 0.05, 0.5)); Sfx.thud(walls); }
  // tüstü: arxa təkərlərdən, sürüşəndə və bərk əyləcdə
  const smokeMax = HI ? 1 : 0.5;
  cars.forEach(c => {
    const vf = S.fwd(c);
    const hard = (c.slip > 3.2 && Math.abs(vf) > 8) || (c.inp.brake > 0.5 && vf > 25) || (phase === 'race' && c.time < 1.2 && c.inp.gas > 0);
    if (!hard || Math.random() > smokeMax * (c === player ? 1 : 0.5)) return;
    const sx = Math.sin(c.h), cz = Math.cos(c.h);
    for (const side of [-0.8, 0.8]) {
      const x = c.x - sx * 1.35 + cz * side, z = c.z - cz * 1.35 - sx * side;
      smoke.emit(x, 0.35, z, -c.vx * 0.15 + (Math.random() - 0.5), 0.6 + Math.random() * 0.5, -c.vz * 0.15 + (Math.random() - 0.5), 1.6, 1.4 + Math.random() * 0.6, 2.4);
    }
  });
  // nitro alovu: arxa işıqdan qısa qığılcım
  cars.forEach(c => { if (c.boost && Math.random() < 0.7) { const sx = Math.sin(c.h), cz = Math.cos(c.h); sparks.emit(c.x - sx * 2.3, 0.4, c.z - cz * 2.3, -sx * 6 + c.vx * 0.8, 0.2, -cz * 6 + c.vz * 0.8, 0.3, 0.18); } });
  // mesajlar
  const p = player;
  if (p.wrong > 1.2) { if (lastMsg !== 'w') { lastMsg = 'w'; } flash('Əks istiqamət! R — trekə qayıt', 0.3); }
  if (p.lap === S.LAPS && lastMsg !== 'last' && !p.done && p.lapT < 2) { lastMsg = 'last'; flash('Son dövrə!', 2); }
  if (p.lap === 2 && lastMsg !== 'l2' && p.lapT < 2) { lastMsg = 'l2'; flash('Dövrə: ' + S.fmt(p.lastLap), 2.2); }
  if (p.stuck > 2.5) { S.respawn(T, p); flash('Trekə qaytarıldın', 1.2); }
  flashT -= dt; if (flashT <= 0) $('msg').classList.remove('on');
  Sfx.engine(p, p.inp.gas, true);
  updateCamera(dt); syncMeshes(dt); updateHud(dt);
  if (p.done && phase === 'race') { phase = 'done'; setTimeout(showResults, 1600); }
}

/* ---------- nəticə ---------- */
function showResults() {
  const p = player, solo = SV.mode === 'tt';
  // bitirməyən rəqiblər üçün vaxt təxmin edilir
  cars.forEach(c => { if (!c.done) { const left = S.LAPS * T.L - c.prog; c.finishT = c.time + Math.max(0, left) / 45; c.est = true; } });
  const ord = cars.slice().sort((a, b) => a.finishT - b.finishT), pos = ord.indexOf(p) + 1;
  const rec = SV.best[SV.mode], newRec = p.best && (!rec || p.best < rec);
  if (newRec) SV.best[SV.mode] = +p.best.toFixed(3);
  if (pos === 1 && !solo) SV.wins++;
  save();
  $('resT').textContent = solo ? 'Vaxta qarşı: ' + S.fmt(p.finishT) : pos === 1 ? 'Qələbə! Bakıda birincisən' : pos + '-ci yer';
  if (!solo && pos > 1) $('resT').textContent = ({ 2: '2-ci', 3: '3-cü', 4: '4-cü', 5: '5-ci', 6: '6-cı' }[pos] || pos) + ' yer';
  $('resRows').innerHTML = ord.map((c, i) => `<tr class="${c === p ? 'me' : ''}"><td>${i + 1}</td><td><i style="background:${c.color}"></i>${c.name}</td><td>${i === 0 ? S.fmt(c.finishT) : '+' + (c.finishT - ord[0].finishT).toFixed(2)}${c.est ? '*' : ''}</td><td>${S.fmt(c.best || null)}</td></tr>`).join('');
  $('resNote').textContent = (newRec ? 'Yeni rekord dövrə: ' + S.fmt(p.best) + '. ' : rec ? 'Rekordun: ' + S.fmt(rec) + '. ' : '') + (ord.some(c => c.est) ? '* hələ bitirməyib, təxmini vaxt.' : '');
  $('res').hidden = false; $('hud').hidden = true; Sfx.hush(); paused = true;
  try { if (window.TNT) TNT.report('yaris', { result: solo ? 'win' : pos === 1 ? 'win' : 'lose', mode: 'bot', level: SV.diff + 1 }); } catch (e) { /* ayrıca açılıb */ }
}

/* ---------- menyu ---------- */
function togglePause() {
  if (phase !== 'race' && phase !== 'count') return;
  if (paused && portrait()) return;                    // dik ekranda davam etmir
  paused = !paused; $('pause').hidden = !paused; if (paused) Sfx.hush();
}
function renderMenu() {
  document.querySelectorAll('#modeSel button').forEach(b => b.classList.toggle('on', b.dataset.v === SV.mode));
  document.querySelectorAll('#diffSel button').forEach(b => b.classList.toggle('on', +b.dataset.v === SV.diff));
  $('diffRow').hidden = SV.mode === 'tt';
  $('colSel').innerHTML = COLORS.map((c, i) => `<button data-v="${i}" class="${i === SV.color ? 'on' : ''}" style="background:${c[0]}" aria-label="${c[1]}"></button>`).join('');
  $('snd').textContent = 'Səs: ' + (SV.snd ? 'açıq' : 'bağlı');
  $('qual').textContent = 'Qrafika: ' + (SV.q === 'hi' ? 'yüksək' : 'yüngül');
  $('autoG').textContent = 'Avto-qaz: ' + (SV.auto ? 'açıq' : 'bağlı'); $('autoG').hidden = !TOUCH;
  const r = SV.best[SV.mode]; $('rec').textContent = r ? 'Ən yaxşı dövrən: ' + S.fmt(r) : '';
}
$('modeSel').onclick = e => { const b = e.target.closest('button'); if (!b) return; SV.mode = b.dataset.v; save(); renderMenu(); };
$('diffSel').onclick = e => { const b = e.target.closest('button'); if (!b) return; SV.diff = +b.dataset.v; save(); renderMenu(); };
$('colSel').onclick = e => { const b = e.target.closest('button'); if (!b) return; SV.color = +b.dataset.v; save(); renderMenu(); };
$('snd').onclick = () => { Sfx.wake(); Sfx.toggle(); renderMenu(); };
$('qual').onclick = () => { SV.q = SV.q === 'hi' ? 'lo' : 'hi'; save(); location.reload(); };
$('autoG').onclick = () => { SV.auto = !SV.auto; save(); renderMenu(); };
$('help').onclick = () => { const h = $('how'); h.hidden = !h.hidden; };
$('go').onclick = () => { Sfx.wake(); lockLandscape(); startRace(); };
$('again').onclick = () => { Sfx.wake(); startRace(); };
$('toMenu').onclick = () => { $('res').hidden = true; toMenu(); };
$('bPause').onclick = () => togglePause();
$('bCam').onclick = () => cycleCam();
$('pGo').onclick = () => togglePause();
$('pRe').onclick = () => { $('pause').hidden = true; startRace(); };
$('pMenu').onclick = () => { $('pause').hidden = true; toMenu(); };
function toMenu() {
  paused = true; phase = 'menu'; Sfx.hush(); meshes.forEach(m => scene.remove(m.g)); meshes = []; cars = []; player = null;
  $('hud').hidden = true; $('menu').hidden = false; renderMenu();
}
/* telefonda yalnız yatay: dik tutanda yarış dayanır (üstündə "telefonu çevir" ekranı) */
const portrait = () => TOUCH && matchMedia('(orientation: portrait)').matches;
matchMedia('(orientation: portrait)').addEventListener('change', () => { if (portrait() && (phase === 'race' || phase === 'count') && !paused) togglePause(); setTimeout(resize, 120); });
function lockLandscape() {
  if (!TOUCH) return;
  try {
    const go = () => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape').catch(() => {});
    if (document.fullscreenElement || !document.documentElement.requestFullscreen) go();
    else document.documentElement.requestFullscreen({ navigationUI: 'hide' }).then(go).catch(() => {});
  } catch (e) { /* iOS: kilid yoxdur, çevir ekranı qalır */ }
}
document.addEventListener('visibilitychange', () => { if (document.hidden && (phase === 'race' || phase === 'count') && !paused) togglePause(); });
document.body.classList.toggle('touch', TOUCH);

/* ---------- açılış ---------- */
load().then(() => {
  setupWorld();
  smoke = particles(HI ? 320 : 140, { map: smokeTex });
  sparks = particles(HI ? 220 : 120, { add: true, color: 0xffa040 });
  addEventListener('resize', () => { smoke.mat.uniforms.uScale.value = sparks.mat.uniforms.uScale.value = innerHeight / 2; });
  $('load').hidden = true; $('menu').hidden = false; renderMenu(); drawMini();
  window.YR.T = T; window.YR.state = () => ({ phase, cars, player, fps });
  window.YR.start = startRace;
}).catch(e => { console.error(e); $('ldT').textContent = 'Oyun yüklənmədi. İnterneti yoxlayıb səhifəni yeniləyin.'; });
