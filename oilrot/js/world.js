// Rendering: assets, level build, lights, fog, water, particles, post-processing.
import * as THREE from 'three';
import { Timer } from 'three/addons/misc/Timer.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { PROPS, GATE, SAFEHOUSE, rotXZ } from './level.js?v=3';
import { SURVIVORS } from './config.js?v=3';
import { AVATARS, ZOMBIE_LOOKS, prepClips, makeTemplate, instantiate } from './humans.js?v=3';

const A = 'assets/';

// ---- height + distance fog (ground mist) patched into three's fog chunks ----
THREE.ShaderChunk.fog_pars_vertex = '#ifdef USE_FOG\n varying float vFogDepth; varying vec3 vFogWorld;\n#endif';
THREE.ShaderChunk.fog_vertex = `#ifdef USE_FOG
  vFogDepth = - mvPosition.z;
  vFogWorld = ( inverse( viewMatrix ) * mvPosition ).xyz;
#endif`;
THREE.ShaderChunk.fog_pars_fragment = `#ifdef USE_FOG
  uniform vec3 fogColor; varying float vFogDepth; varying vec3 vFogWorld;
  #ifdef FOG_EXP2
    uniform float fogDensity;
  #else
    uniform float fogNear; uniform float fogFar;
  #endif
#endif`;
THREE.ShaderChunk.fog_fragment = `#ifdef USE_FOG
  #ifdef FOG_EXP2
    float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
    float fh = exp( - max( vFogWorld.y, 0.0 ) * 0.09 );
    fogFactor *= mix( 0.6, 1.0, fh );
    float mist = ( 1.0 - exp( - vFogDepth * 0.045 ) ) * exp( - max( vFogWorld.y, 0.0 ) * 0.9 ) * 0.38 * step( -0.6, vFogWorld.y );
    fogFactor = clamp( fogFactor + mist, 0.0, 1.0 );
  #else
    float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
  #endif
  gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`;

// break texture tiling on big surfaces: second rotated sample + world-space macro variation
function antiTile(mat, strength = 1) {
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWPosAT;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWPosAT = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vWPosAT;
      float hAT(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float nAT(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
        return mix(mix(hAT(i), hAT(i+vec2(1,0)), f.x), mix(hAT(i+vec2(0,1)), hAT(i+vec2(1,1)), f.x), f.y); }`)
      .replace('#include <map_fragment>', `#ifdef USE_MAP
        vec2 uvA = vMapUv; vec2 uvB = mat2(0.8, -0.6, 0.6, 0.8) * vMapUv * 0.43 + 0.17;
        float sel = smoothstep(0.35, 0.65, nAT(vWPosAT.xz * 0.045));
        vec4 texelColor = mix(texture2D(map, uvA), texture2D(map, uvB), sel);
        float macro = mix(0.62, 1.18, nAT(vWPosAT.xz * 0.018) * 0.6 + nAT(vWPosAT.xz * 0.07) * 0.4);
        texelColor.rgb *= mix(1.0, macro, ${strength.toFixed(2)});
        diffuseColor *= texelColor;
      #endif`);
  };
  mat.needsUpdate = true;
}

export const QUALITY = {
  low: { pr: 0.75, shadow: 1024, bloom: false, msaa: 0, lights: 4, fx: 0.5 },
  medium: { pr: 1.0, shadow: 2048, bloom: true, msaa: 2, lights: 6, fx: 0.8 },
  high: { pr: 1.0, shadow: 2048, bloom: true, msaa: 4, lights: 8, fx: 1 },
  ultra: { pr: 1.25, shadow: 4096, bloom: true, msaa: 4, lights: 10, fx: 1 },
};

export class World {
  constructor(canvas, quality = 'high') {
    this.q = QUALITY[quality] || QUALITY.high;
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    r.setPixelRatio(Math.min(devicePixelRatio, 2) * this.q.pr);
    r.setSize(innerWidth, innerHeight);
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.15;
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x0b0d14, 0.021);
    this.camera = new THREE.PerspectiveCamera(75, innerWidth / innerHeight, 0.05, 900);
    this.fpScene = new THREE.Scene();
    this.fpCamera = new THREE.PerspectiveCamera(52, innerWidth / innerHeight, 0.01, 10);
    this.clock = new Timer();
    this.time = 0;
    this.lightSources = [];   // {pos, color, intensity, dist, flicker}
    this.animated = [];       // pumpjacks etc
    this.derrickLights = [];
    addEventListener('resize', () => this.resize());
    window.renderer = r; window.scene = this.scene;
  }
  resize() {
    const w = innerWidth, h = innerHeight;
    this.camera.aspect = this.fpCamera.aspect = w / h;
    this.camera.updateProjectionMatrix(); this.fpCamera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    if (this.composer) { this.composer.setSize(w, h); }
  }

  async load(progress = () => {}) {
    const gl = new GLTFLoader(), tl = new THREE.TextureLoader(), rl = new RGBELoader();
    const steps = [
      ['world', () => gl.loadAsync(A + 'world.glb')],
      ['anims_m', () => gl.loadAsync(A + 'humans/anims_m.glb')],
      ['anims_f', () => gl.loadAsync(A + 'humans/anims_f.glb')],
      ...Object.keys(AVATARS).map(id => ['h_' + id, () => gl.loadAsync(A + 'humans/' + id + '.glb')]),
      ['weapons', () => gl.loadAsync(A + 'weapons.glb')],
      ['guns', () => gl.loadAsync(A + 'guns.glb')],
      ['gunInfo', () => fetch(A + 'guns.json').then(r => r.json())],
      ['fp', () => gl.loadAsync(A + 'fp.glb')],
      ['fpInfo', () => fetch(A + 'fp.json').then(r => r.json())],
      ['scatter', () => gl.loadAsync(A + 'scatter.glb')],
      ['env', () => rl.loadAsync(A + 'tex/night_env.hdr')],
      ['fire', () => tl.loadAsync(A + 'tex/fire_sheet.png')],
      ['smoke', () => tl.loadAsync(A + 'tex/smoke_sheet.png')],
      ['chain', () => tl.loadAsync(A + 'tex/chainlink.png')],
      ['water', () => tl.loadAsync(A + 'tex/water_normal.png')],
    ];
    this.assets = {};
    let i = 0;
    for (const [k, f] of steps) { this.assets[k] = await f(); progress(++i / steps.length, k); }
    this.build();
  }

  build() {
    const S = this.scene, a = this.assets;
    // environment / background
    const env = a.env; env.mapping = THREE.EquirectangularReflectionMapping;
    const pm = new THREE.PMREMGenerator(this.renderer);
    this.envMap = pm.fromEquirectangular(env).texture;
    S.environment = this.envMap; S.environmentIntensity = 0.55;
    S.background = env; S.backgroundIntensity = 1.0;
    this.fpScene.environment = this.envMap; this.fpScene.environmentIntensity = 0.5;
    // lights
    const hemi = new THREE.HemisphereLight(0x3a4a6a, 0x1a140e, 0.35); S.add(hemi);
    const moon = this.moon = new THREE.DirectionalLight(0x9fb4ff, 0.75);
    moon.position.set(-45, 60, -55); moon.castShadow = true;
    moon.shadow.mapSize.set(this.q.shadow, this.q.shadow);
    const sc = moon.shadow.camera; sc.left = -45; sc.right = 45; sc.top = 45; sc.bottom = -45; sc.near = 1; sc.far = 220;
    moon.shadow.bias = -0.0004; moon.shadow.normalBias = 0.03;
    S.add(moon, moon.target);
    // light pool (point lights reassigned each frame to nearest sources)
    this.pool = [];
    for (let i = 0; i < this.q.lights; i++) { const l = new THREE.PointLight(0xffaa55, 0, 18, 1.6); S.add(l); this.pool.push(l); }
    // fp scene lights
    this.fpScene.add(new THREE.HemisphereLight(0x6a7a9a, 0x2a2016, 1.5));
    const fpd = new THREE.DirectionalLight(0xffe8d0, 1.6); fpd.position.set(-0.4, 1, 0.9); this.fpScene.add(fpd);
    this.fpFlash = new THREE.PointLight(0xffb060, 0, 3, 2); this.fpFlash.position.set(0.1, 0, -0.6); this.fpScene.add(this.fpFlash);
    this.fpScene.add(this.fpCamera);

    // collect world objects by name
    const objs = {};
    a.world.scene.traverse(o => { if (o.parent === a.world.scene) objs[o.name] = o; });
    this.objs = objs;
    const shadowify = (o, cast = true) => o.traverse(m => { if (m.isMesh) { m.castShadow = cast; m.receiveShadow = true; } });
    // terrain + road
    for (const n of ['Terrain', 'Road']) { const o = objs[n]; shadowify(o, false); S.add(o); o.traverse(m => { if (m.isMesh) antiTile(m.material, n === 'Road' ? 0.6 : 1); }); }
    objs.Road.traverse(m => { if (m.isMesh) { m.material.polygonOffset = true; m.material.polygonOffsetFactor = -2; } });
    // chain-link fence material
    const chain = a.chain; chain.wrapS = chain.wrapT = THREE.RepeatWrapping; chain.colorSpace = THREE.SRGBColorSpace;
    objs.FencePanel.traverse(m => { if (m.isMesh) m.material = new THREE.MeshStandardMaterial({ map: chain, alphaTest: 0.5, side: THREE.DoubleSide, metalness: 0.8, roughness: 0.45 }); });

    // group props by type
    const byType = {};
    for (const p of PROPS) (byType[p.t] ||= []).push(p);
    const mat = (p) => new THREE.Matrix4().compose(new THREE.Vector3(p.x, 0, p.z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), p.r * Math.PI / 2), new THREE.Vector3(1, 1, 1));
    const CONT = [0x7a2a1c, 0x1f4a7a, 0x2d6a3a, 0xc0661a, 0x9a9a92];
    const BARR = [0x1d3f8a, 0x8a1d1d, 0xb59a1a, 0x222222, 0x2d6a3a];
    const instance = (srcName, list, opts = {}) => {
      const src = objs[srcName]; if (!src) { console.warn('missing', srcName); return []; }
      src.updateMatrixWorld(true);
      const meshes = []; src.traverse(m => { if (m.isMesh) meshes.push(m); });
      const out = [];
      for (const m of meshes) {
        const local = m.matrixWorld.clone();
        const im = new THREE.InstancedMesh(m.geometry, m.material, list.length);
        im.castShadow = opts.cast !== false; im.receiveShadow = true;
        list.forEach((p, i) => {
          im.setMatrixAt(i, mat(p).multiply(local));
          if (opts.colors) im.setColorAt(i, new THREE.Color(opts.colors[(p.e ?? i) % opts.colors.length]));
        });
        im.instanceMatrix.needsUpdate = true; im.userData.local = local; im.frustumCulled = false;
        S.add(im); out.push(im);
      }
      return out;
    };
    const simple = ['SafeHouse', 'OilTank', 'Pipeline', 'CarWreck', 'Barrier', 'LampPost', 'GatePosts', 'GateBox', 'Radio', 'Seawall', 'Pier', 'FenceFrame', 'FencePanel'];
    for (const t of simple) {
      const list = t.startsWith('Fence') ? byType.Fence : byType[t];
      if (list) instance(t, list, { cast: !t.startsWith('Fence') && t !== 'Seawall' });
    }
    instance('Container', byType.Container, { colors: CONT });
    instance('Barrel', [...byType.Barrel, ...byType.FireBarrel], { colors: BARR });
    instance('Derrick', byType.Derrick);
    instance('DerrickLight', byType.Derrick, { cast: false });
    instance('LampBulb', byType.LampPost, { cast: false });
    instance('PJ_Base', byType.Pumpjack);
    // animated pumpjack parts: keep instanced, update matrices per frame
    this.pj = { list: byType.Pumpjack, beam: instance('PJ_Beam', byType.Pumpjack), crank: instance('PJ_Crank', byType.Pumpjack),
      beamPivot: objs.PJ_Beam.position.clone(), crankPivot: objs.PJ_Crank.position.clone(), phase: byType.Pumpjack.map(() => Math.random() * 6.28), mat };
    // derrick blink + lamp light sources
    for (const d of byType.Derrick) this.derrickLights.push(new THREE.Vector3(d.x, 23, d.z));
    for (const l of byType.LampPost) {
      const [ox, oz] = rotXZ(0, 1.75, l.r);   // lamp head local offset (Blender -Y 1.75 -> three +Z)
      const pos = new THREE.Vector3(l.x + ox, 7.6, l.z + oz);
      this.lightSources.push({ pos, color: new THREE.Color(0xffa04a), intensity: 45, dist: 24, flicker: Math.random() < 0.25 ? 1 : 0 });
      this.addLightCone(pos);
    }
    // fire barrels
    this.fires = [];
    for (const f of byType.FireBarrel) {
      const pos = new THREE.Vector3(f.x, 0.95, f.z);
      this.fires.push(pos);
      this.lightSources.push({ pos: pos.clone().add(new THREE.Vector3(0, 0.6, 0)), color: new THREE.Color(0xff7a2a), intensity: 35, dist: 14, flicker: 2 });
    }
    // dynamic level pieces
    const place = (name, x, z, r = 0, y = 0) => { const o = objs[name].clone(); o.position.set(x, y, z); o.rotation.y = r * Math.PI / 2; shadowify(o); S.add(o); return o; };
    const hinge = rotXZ(-0.5, 2.5, 0);
    this.door = place('SafeDoor', SAFEHOUSE.x + hinge[0], SAFEHOUSE.z + hinge[1]);
    this.gatePanel = place('GatePanel', GATE.x, GATE.z, 1);
    this.gateButton = place('GateButton', GATE.button.x, GATE.button.z, 1);
    this.radioScreen = place('RadioScreen', 127.5, 0.9, 1);
    this.boat = place('Boat', 220, 4.6, 0, -0.7); this.boat.rotation.y = -Math.PI / 2;
    this.boatLight = objs.BoatLight.clone(); this.boat.add(this.boatLight);
    this.boatSpot = new THREE.SpotLight(0xfff0d0, 0, 60, 0.35, 0.5, 1.2); this.boatSpot.position.set(0, 3, 0);
    this.boat.add(this.boatSpot); this.boatSpot.target.position.set(0, -2, -20); this.boat.add(this.boatSpot.target);
    // scatter debris (EXT_mesh_gpu_instancing from Geometry Nodes) placed as several fields
    const scatterMat = { rock: objs.Barrier ? null : null };
    const concrete = this.findMaterial('M_concrete'), rustG = this.findMaterial('M_rust_grey');
    this.rockMat = concrete.clone(); this.rockMat.color = new THREE.Color(0x4a443c);
    this.scrapMat = rustG.clone(); this.scrapMat.color = new THREE.Color(0x3a3430);
    const fields = [[-90, 6], [-30, -8], [50, 6], [80, -6]];
    a.scatter.scene.traverse(m => {
      if (!m.isMesh) return;
      m.geometry.computeBoundingBox();
      const h = m.geometry.boundingBox.max.y - m.geometry.boundingBox.min.y;
      m.material = h > 0.15 ? this.rockMat : this.scrapMat;
      m.castShadow = true; m.receiveShadow = true;
    });
    for (const [x, z] of fields) { const c = a.scatter.scene.clone(); c.position.set(x, 0, z); c.rotation.y = Math.random() * 6; c.scale.set(0.45, 0.45, 0.45); S.add(c); }
    // water
    const wn = a.water; wn.wrapS = wn.wrapT = THREE.RepeatWrapping; wn.repeat.set(60, 60);
    this.waterMat = new THREE.MeshPhysicalMaterial({ color: 0x061018, roughness: 0.12, metalness: 0.1, normalMap: wn, normalScale: new THREE.Vector2(0.8, 0.8), envMapIntensity: 3.0, clearcoat: 1.0, clearcoatRoughness: 0.05 });
    const water = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), this.waterMat);
    water.rotation.x = -Math.PI / 2; water.position.set(96.5 + 450, -1.2, 0); water.receiveShadow = true; S.add(water);
    // characters
    this.buildCharacterTemplates();
    this.buildWeapons();
    this.fx = new FX(this);
    this.setupPost();
    // boost emissive of glTF emissive materials for bloom
    S.traverse(m => { if (m.material && m.material.emissive && m.material.emissiveIntensity > 1) m.material.emissiveIntensity *= 0.6; });
  }
  findMaterial(name) {
    let f = null; this.scene.traverse(m => { if (!f && m.material && m.material.name === name) f = m.material; });
    if (!f) this.assets.world.scene.traverse(m => { if (!f && m.material && m.material.name === name) f = m.material; });
    return f || new THREE.MeshStandardMaterial({ color: 0x777777 });
  }
  addLightCone(pos) {
    if (!this.coneMat) this.coneMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      uniforms: { uColor: { value: new THREE.Color(0xffa04a) }, uStr: { value: 0.05 } },
      vertexShader: 'varying float vY; varying vec3 vN; varying vec3 vV; void main(){ vY = uv.y; vec4 mv = modelViewMatrix*vec4(position,1.); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }',
      fragmentShader: 'uniform vec3 uColor; uniform float uStr; varying float vY; varying vec3 vN; varying vec3 vV; void main(){ float rim = pow(abs(dot(vN, vV)), 1.5); float a = pow(vY, 1.6) * rim * uStr; gl_FragColor = vec4(uColor * a, a); }',
    });
    const g = new THREE.CylinderGeometry(0.25, 3.2, 7.4, 24, 1, true); g.translate(0, -3.7, 0);
    const m = new THREE.Mesh(g, this.coneMat); m.position.copy(pos); this.scene.add(m);
  }

  buildCharacterTemplates() {
    const a = this.assets;
    this.clipSets = { m: prepClips(a.anims_m, 'M'), f: prepClips(a.anims_f, 'F') };
    this.htpl = {};
    for (const [id, sex] of Object.entries(AVATARS)) this.htpl[id] = makeTemplate(a['h_' + id].scene ? a['h_' + id] : a['h_' + id], sex, this.clipSets[sex]);
    // gas tank for the exploding infected, carried on the back
    const tankMat = new THREE.MeshStandardMaterial({ color: 0x8a1a12, roughness: 0.45, metalness: 0.6 });
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.62, 20), tankMat); tank.name = 'GasTank';
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.08, 12), new THREE.MeshStandardMaterial({ color: 0x999999, metalness: 1, roughness: 0.3 })); cap.position.y = 0.35; tank.add(cap);
    this.gasTankProto = tank;
    this.templates = { rotter: ZOMBIE_LOOKS.map(k => this.htpl[k]), tarred: [this.htpl.tar], tanker: [this.htpl.tank] };
    this.survTemplate = (s) => this.htpl[s.id];
  }
  makeCharacter(tpl, variant = 0) {
    if (Array.isArray(tpl)) tpl = tpl[variant % tpl.length];
    const sex = tpl.userData.sex, P = sex.toUpperCase();
    const v = instantiate(tpl, this.clipSets[sex]);
    const A = v.actions, pick = (...n) => { for (const k of n) if (A[P + '_' + k]) return A[P + '_' + k]; };
    Object.assign(A, {
      S_Idle: pick('Idle'), S_Walk: pick('Walk'), S_Run: pick('Run'), S_Down: pick('Crouch', 'Idle'),
      Z_Idle: pick('ZIdle', 'Idle'), Z_Walk: (variant % 2 ? pick('ZWalk2', 'ZWalk') : pick('ZWalk')), Z_Run: (variant % 3 === 0 ? pick('Sprint') : pick('ZRun', 'Run')),
      Z_Attack: pick('Breathe', 'Idle'), Z_Death: pick('Breathe', 'Idle'), Z_Hit: pick('Breathe', 'Idle'),
    });
    return v;
  }
  buildWeapons() {
    this.fpWeapons = {}; this.guns = {};
    for (const o of [...this.assets.guns.scene.children]) {
      o.traverse(m => { if (m.isMesh) { const ms = Array.isArray(m.material) ? m.material : [m.material]; for (const mt of ms) { mt.envMapIntensity = 0.9; if (/glass/i.test(mt.name)) { mt.transparent = true; mt.opacity = 0.35; } } } });
      o.userData.info = this.assets.gunInfo[o.name.replace('W_', '')];
      this.guns[o.name] = o;
      const c = o.clone(); c.visible = false; c.userData.info = o.userData.info;
      c.traverse(m => { if (m.isMesh) { m.castShadow = false; m.frustumCulled = false; } });
      this.fpWeapons[o.name] = c;
    }
    this.fpRig = new THREE.Group(); this.fpCamera.add(this.fpRig);
    // first-person view models: artist-posed gloved hands on each gun, already in camera space
    this.fpViews = {};
    for (const o of [...this.assets.fp.scene.children]) {
      const key = o.name.replace('FP_', '');
      o.userData.muzzle = (this.assets.fpInfo[key] || {}).muzzle || [0.05, -0.05, -0.6];
      o.visible = false;
      o.traverse(m => { if (m.isMesh) { m.castShadow = false; m.receiveShadow = false; m.frustumCulled = false; const ms = Array.isArray(m.material) ? m.material : [m.material]; for (const mt of ms) { mt.envMapIntensity = 0.9; if (/glass|lens/i.test(mt.name)) { mt.transparent = true; mt.opacity = 0.35; } } } });
      this.fpViews['W_' + key] = o; this.fpRig.add(o);
    }
    for (const w of Object.values(this.fpWeapons)) this.fpRig.add(w);
    // muzzle flash sprite
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
    const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,240,200,1)'); gr.addColorStop(0.3, 'rgba(255,170,60,0.9)'); gr.addColorStop(1, 'rgba(255,80,0,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
    for (let i = 0; i < 6; i++) { x.save(); x.translate(32, 32); x.rotate(i / 6 * Math.PI * 2 + 0.3); x.fillStyle = 'rgba(255,200,120,0.7)'; x.beginPath(); x.moveTo(0, -2); x.lineTo(30, 0); x.lineTo(0, 2); x.fill(); x.restore(); }
    this.flashTex = new THREE.CanvasTexture(c);
    this.muzzle = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.flashTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
    this.muzzle.scale.set(0.22, 0.22, 1); this.muzzle.visible = false; this.fpRig.add(this.muzzle);
  }

  setupPost() {
    const r = this.renderer, q = this.q;
    const rt = new THREE.WebGLRenderTarget(innerWidth * r.getPixelRatio(), innerHeight * r.getPixelRatio(), { type: THREE.HalfFloatType, samples: q.msaa });
    const comp = this.composer = new EffectComposer(r, rt);
    comp.addPass(new RenderPass(this.scene, this.camera));
    const fp = new RenderPass(this.fpScene, this.fpCamera); fp.clear = false; fp.clearDepth = true; comp.addPass(fp);
    if (q.bloom) { this.bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth / 2, innerHeight / 2), 0.32, 0.45, 0.9); comp.addPass(this.bloom); }
    comp.addPass(new OutputPass());
    this.finalPass = new ShaderPass({
      uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uDamage: { value: 0 }, uDown: { value: 0 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `uniform sampler2D tDiffuse; uniform float uTime, uDamage, uDown; varying vec2 vUv;
        float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)) + uTime*7.0) * 43758.5453); }
        void main(){ vec2 c = vUv - 0.5; float d = length(c);
          float ca = 0.0015 + uDamage*0.006;
          vec3 col = vec3(texture2D(tDiffuse, vUv + c*ca).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv - c*ca).b);
          col *= smoothstep(0.95, 0.35, d);
          col += (h(vUv) - 0.5) * 0.045;
          float dmg = clamp(uDamage,0.,1.) * smoothstep(0.25, 0.75, d);
          col = mix(col, vec3(0.45,0.0,0.0), dmg*0.75);
          float g = dot(col, vec3(0.299,0.587,0.114)); col = mix(col, vec3(g)*vec3(1.0,0.55,0.5), uDown*0.7);
          gl_FragColor = vec4(col, 1.0); }`,
    });
    comp.addPass(this.finalPass);
  }

  update(dt, camPos, lv) {
    this.time += dt;
    const t = this.time;
    // pumpjacks
    const P = this.pj; const tmp = new THREE.Matrix4(), rot = new THREE.Matrix4(), tr = new THREE.Matrix4(), tri = new THREE.Matrix4();
    P.list.forEach((p, i) => {
      const ph = t * 1.6 + P.phase[i];
      const base = P.mat(p);
      const beamRot = Math.sin(ph) * 0.2;
      tr.makeTranslation(P.beamPivot.x, P.beamPivot.y, P.beamPivot.z); tri.makeTranslation(-P.beamPivot.x, -P.beamPivot.y, -P.beamPivot.z);
      rot.makeRotationX(beamRot);
      for (const im of P.beam) { tmp.copy(base).multiply(tr).multiply(rot).multiply(tri).multiply(im.userData.local); im.setMatrixAt(i, tmp); im.instanceMatrix.needsUpdate = true; }
      tr.makeTranslation(P.crankPivot.x, P.crankPivot.y, P.crankPivot.z); tri.makeTranslation(-P.crankPivot.x, -P.crankPivot.y, -P.crankPivot.z);
      rot.makeRotationX(-ph);
      for (const im of P.crank) { tmp.copy(base).multiply(tr).multiply(rot).multiply(tri).multiply(im.userData.local); im.setMatrixAt(i, tmp); im.instanceMatrix.needsUpdate = true; }
    });
    // moon shadow follows camera
    this.moon.position.set(camPos.x - 45, 60, camPos.z - 55); this.moon.target.position.set(camPos.x, 0, camPos.z);
    // assign light pool to nearest sources
    const src = this.lightSources.map(s => ({ s, d: s.pos.distanceToSquared(camPos) })).sort((a, b) => a.d - b.d);
    this.pool.forEach((l, i) => {
      const e = src[i];
      if (!e || e.d > 70 * 70) { l.intensity = 0; return; }
      const s = e.s; l.position.copy(s.pos); l.color.copy(s.color); l.distance = s.dist;
      let f = 1;
      if (s.flicker === 1) f = Math.random() < 0.04 ? 0.1 : 1;
      else if (s.flicker === 2) f = 0.75 + 0.25 * Math.sin(t * 17 + s.pos.x) * Math.sin(t * 7.3 + s.pos.z) + Math.random() * 0.1;
      const fade = Math.min(1, (70 * 70 - e.d) / 800);
      l.intensity = s.intensity * f * fade;
    });
    // water scroll
    this.waterMat.normalMap.offset.set(t * 0.01, t * 0.006);
    // level dynamics
    if (lv) {
      this.door.rotation.y = THREE.MathUtils.lerp(this.door.rotation.y, lv.door ? Math.PI * 0.55 : 0, 1 - Math.exp(-3 * dt));
      const gateOpen = lv.gate === 2 ? 1 : lv.gate === 1 ? Math.min(1, lv.gateT / 22) : 0;
      this.gatePanel.position.z = GATE.z - gateOpen * 8.2;
      this.gateButton.visible = lv.gate === 0 ? true : (Math.sin(t * 12) > 0);
      this.boat.position.x = lv.boatX; this.boat.position.y = -0.7 + Math.sin(t * 1.3) * 0.08; this.boat.rotation.z = Math.sin(t * 0.9) * 0.02;
      this.boatSpot.intensity = lv.boat > 0 ? 400 : 0;
      this.radioScreen.visible = !lv.finale || Math.sin(t * 6) > -0.6;
    }
    this.fx.update(dt, camPos);
    this.finalPass.uniforms.uTime.value = t;
  }
  render() { this.composer.render(); }
}

// ---------- particles & effects ----------
class FX {
  constructor(w) {
    this.w = w; const S = w.scene;
    // flipbook fire/smoke billboards
    const mkBook = (tex, add) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      return new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending,
        uniforms: { map: { value: tex }, uTime: { value: 0 }, fogColor: { value: new THREE.Color(0x0b0d14) } },
        vertexShader: `attribute vec4 iData; uniform float uTime; varying vec2 vUv; varying float vA;
          void main(){ float ph = fract(uTime * iData.w + iData.z); float f = floor(ph * 16.0);
            vUv = (vec2(mod(f,4.0), 3.0 - floor(f/4.0)) + uv) / 4.0; vA = 1.0;
            vec4 mv = modelViewMatrix * vec4(iData.xyz * 0.0, 1.0);
            mv = viewMatrix * (modelMatrix * instanceMatrix * vec4(0.,0.,0.,1.));
            vec2 sz = vec2(instanceMatrix[0][0], instanceMatrix[1][1]);
            mv.xy += position.xy * sz;
            gl_Position = projectionMatrix * mv; }`,
        fragmentShader: add
          ? `uniform sampler2D map; varying vec2 vUv; void main(){ vec4 c = texture2D(map, vUv); float l = max(c.r, max(c.g, c.b)) * c.a;
               vec3 fire = mix(vec3(0.6,0.08,0.0), vec3(1.0,0.55,0.12), smoothstep(0.1,0.6,l)); fire = mix(fire, vec3(1.0,0.9,0.6), smoothstep(0.7,1.0,l));
               gl_FragColor = vec4(fire * l * 5.0, min(1.0, l * 1.6)); }`
          : `uniform sampler2D map; varying vec2 vUv; void main(){ vec4 c = texture2D(map, vUv); gl_FragColor = vec4(c.rgb*0.35, c.a*0.55); }`,
      });
    };
    const quad = new THREE.PlaneGeometry(1, 1); quad.translate(0, 0.5, 0);
    const fires = w.fires;
    const fireMat = mkBook(w.assets.fire, true), smokeMat = mkBook(w.assets.smoke, false);
    const mkInst = (mat, n, fn) => {
      const g = quad.clone(); const im = new THREE.InstancedMesh(g, mat, n); const data = new Float32Array(n * 4); const m = new THREE.Matrix4();
      for (let i = 0; i < n; i++) { const r = fn(i, m); data.set(r, i * 4); im.setMatrixAt(i, m); }
      g.setAttribute('iData', new THREE.InstancedBufferAttribute(data, 4)); im.frustumCulled = false; S.add(im); return im;
    };
    this.books = [fireMat, smokeMat];
    mkInst(fireMat, fires.length * 2, (i, m) => { const p = fires[i >> 1]; const s = 1.2 + (i & 1) * 0.35; m.makeScale(s, s * 1.6, 1); m.setPosition(p.x + (i & 1) * 0.1, p.y - 0.1, p.z); return [0, 0, Math.random(), 0.9 + Math.random() * 0.3]; });
    mkInst(smokeMat, fires.length, (i, m) => { const p = fires[i]; m.makeScale(2.4, 4.5, 1); m.setPosition(p.x, p.y + 1.1, p.z); return [0, 0, Math.random(), 0.18]; });
    // generic particles (sparks, blood, dust): CPU-updated points
    this.N = 3000;
    const g = new THREE.BufferGeometry();
    this.pos = new Float32Array(this.N * 3); this.col = new Float32Array(this.N * 3); this.size = new Float32Array(this.N);
    this.vel = new Float32Array(this.N * 3); this.life = new Float32Array(this.N); this.grav = new Float32Array(this.N);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.col, 3)); g.setAttribute('size', new THREE.BufferAttribute(this.size, 1));
    this.pmat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.NormalBlending, vertexColors: true,
      vertexShader: 'attribute float size; varying vec3 vC; void main(){ vC = color; vec4 mv = modelViewMatrix*vec4(position,1.); gl_PointSize = size * 300.0 / -mv.z; gl_Position = projectionMatrix*mv; }',
      fragmentShader: 'varying vec3 vC; void main(){ vec2 c = gl_PointCoord - 0.5; float d = length(c); if(d>0.5) discard; gl_FragColor = vec4(vC, smoothstep(0.5,0.1,d)); }',
    });
    this.points = new THREE.Points(g, this.pmat); this.points.frustumCulled = false; S.add(this.points);
    this.addPts = new THREE.Points(g.clone(), this.pmat.clone()); // not used; sparks drawn via color brightness
    this.pi = 0;
    // tracers
    this.tracers = [];
    const tg = new THREE.BufferGeometry(); this.tpos = new Float32Array(64 * 6); tg.setAttribute('position', new THREE.BufferAttribute(this.tpos, 3));
    this.tlife = new Float32Array(64);
    this.tmat = new THREE.LineBasicMaterial({ color: 0xffd9a0, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false });
    this.tline = new THREE.LineSegments(tg, this.tmat); this.tline.frustumCulled = false; S.add(this.tline); this.ti = 0;
    // blood decals on ground
    const dc = document.createElement('canvas'); dc.width = dc.height = 128; const x = dc.getContext('2d');
    for (let i = 0; i < 14; i++) { const r = 8 + Math.random() * 26; const gx = 64 + (Math.random() - 0.5) * 60, gy = 64 + (Math.random() - 0.5) * 60; const gr = x.createRadialGradient(gx, gy, 0, gx, gy, r); gr.addColorStop(0, 'rgba(60,4,4,0.95)'); gr.addColorStop(1, 'rgba(40,2,2,0)'); x.fillStyle = gr; x.beginPath(); x.arc(gx, gy, r, 0, 7); x.fill(); }
    const dtx = new THREE.CanvasTexture(dc); dtx.colorSpace = THREE.SRGBColorSpace;
    this.decals = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: dtx, transparent: true, depthWrite: false, roughness: 0.2, metalness: 0, polygonOffset: true, polygonOffsetFactor: -4 }), 160);
    this.decals.count = 0; this.decals.frustumCulled = false; this.decals.receiveShadow = true; S.add(this.decals); this.di = 0;
    // explosion flash light
    this.boomLight = new THREE.PointLight(0xff8a3a, 0, 30, 1.5); S.add(this.boomLight); this.boomT = 0;
    this.shotLight = new THREE.PointLight(0xffc070, 0, 10, 2); S.add(this.shotLight); this.shotT = 0;
  }
  emit(n, p, fn) {
    for (let i = 0; i < n; i++) {
      const k = this.pi = (this.pi + 1) % this.N;
      this.pos[k * 3] = p.x; this.pos[k * 3 + 1] = p.y; this.pos[k * 3 + 2] = p.z;
      fn(k, this.vel, this.col);
    }
  }
  blood(p, n = 14) {
    this.emit(n, p, (k, v, c) => { v[k * 3] = (Math.random() - 0.5) * 3; v[k * 3 + 1] = Math.random() * 2.5; v[k * 3 + 2] = (Math.random() - 0.5) * 3; c[k * 3] = 0.25; c[k * 3 + 1] = 0.01; c[k * 3 + 2] = 0.01; this.size[k] = 0.05 + Math.random() * 0.06; this.life[k] = 0.6; this.grav[k] = 9; });
  }
  sparks(p, nrm) {
    this.emit(8, p, (k, v, c) => { v[k * 3] = (nrm[0] + (Math.random() - 0.5)) * 5; v[k * 3 + 1] = (nrm[1] + Math.random()) * 4; v[k * 3 + 2] = (nrm[2] + (Math.random() - 0.5)) * 5; c[k * 3] = 3; c[k * 3 + 1] = 1.8; c[k * 3 + 2] = 0.6; this.size[k] = 0.025; this.life[k] = 0.35; this.grav[k] = 12; });
    this.emit(4, p, (k, v, c) => { v[k * 3] = nrm[0] * 0.8 + (Math.random() - 0.5) * 0.4; v[k * 3 + 1] = 0.5 + Math.random() * 0.5; v[k * 3 + 2] = nrm[2] * 0.8 + (Math.random() - 0.5) * 0.4; c[k * 3] = c[k * 3 + 1] = c[k * 3 + 2] = 0.18; this.size[k] = 0.18; this.life[k] = 0.8; this.grav[k] = -0.3; });
  }
  explosion(p) {
    this.emit(120, p, (k, v, c) => { const a = Math.random() * 6.28, u = Math.random(), s = 4 + Math.random() * 10; v[k * 3] = Math.cos(a) * s * (1 - u * 0.5); v[k * 3 + 1] = u * 9; v[k * 3 + 2] = Math.sin(a) * s * (1 - u * 0.5); c[k * 3] = 4; c[k * 3 + 1] = 1.6 + Math.random(); c[k * 3 + 2] = 0.3; this.size[k] = 0.12 + Math.random() * 0.25; this.life[k] = 0.5 + Math.random() * 0.5; this.grav[k] = 6; });
    this.emit(60, p, (k, v, c) => { v[k * 3] = (Math.random() - 0.5) * 4; v[k * 3 + 1] = 1 + Math.random() * 3; v[k * 3 + 2] = (Math.random() - 0.5) * 4; c[k * 3] = c[k * 3 + 1] = c[k * 3 + 2] = 0.08; this.size[k] = 0.9 + Math.random(); this.life[k] = 2.5; this.grav[k] = -0.4; });
    this.boomLight.position.copy(p).y += 1.5; this.boomT = 0.6;
  }
  tracer(a, b) {
    const i = this.ti = (this.ti + 1) % 64;
    this.tpos.set([a.x, a.y, a.z, b.x, b.y, b.z], i * 6); this.tlife[i] = 0.06;
    this.tline.geometry.attributes.position.needsUpdate = true;
  }
  flash(p) { this.shotLight.position.copy(p); this.shotT = 0.05; }
  decal(x, z, s = 1) {
    const i = this.di = (this.di + 1) % 160; const m = new THREE.Matrix4().compose(new THREE.Vector3(x, 0.03 + i * 0.0001, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.random() * 6.28), new THREE.Vector3(s, 1, s));
    this.decals.setMatrixAt(i, m); this.decals.instanceMatrix.needsUpdate = true; this.decals.count = Math.max(this.decals.count, i + 1);
  }
  update(dt) {
    for (const b of this.books) b.uniforms.uTime.value += dt;
    const { pos, vel, life, grav, size, N } = this;
    for (let k = 0; k < N; k++) {
      if (life[k] <= 0) { if (size[k]) { size[k] = 0; } continue; }
      life[k] -= dt;
      vel[k * 3 + 1] -= grav[k] * dt;
      pos[k * 3] += vel[k * 3] * dt; pos[k * 3 + 1] += vel[k * 3 + 1] * dt; pos[k * 3 + 2] += vel[k * 3 + 2] * dt;
      if (pos[k * 3 + 1] < 0.02) { pos[k * 3 + 1] = 0.02; vel[k * 3] *= 0.5; vel[k * 3 + 2] *= 0.5; vel[k * 3 + 1] = 0; }
      if (life[k] <= 0) size[k] = 0;
    }
    const g = this.points.geometry; g.attributes.position.needsUpdate = true; g.attributes.color.needsUpdate = true; g.attributes.size.needsUpdate = true;
    let any = false;
    for (let i = 0; i < 64; i++) { if (this.tlife[i] > 0) { this.tlife[i] -= dt; any = true; if (this.tlife[i] <= 0) this.tpos.fill(0, i * 6, i * 6 + 6); } }
    if (any) this.tline.geometry.attributes.position.needsUpdate = true;
    this.boomT -= dt; this.boomLight.intensity = Math.max(0, this.boomT) * 900;
    this.shotT -= dt; this.shotLight.intensity = this.shotT > 0 ? 30 : 0;
  }
}
