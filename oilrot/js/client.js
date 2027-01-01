// Game client: local player, weapons, input, rendering of remote players & zombies from host snapshots.
import * as THREE from 'three';
import { Comms } from './comms.js?v=3';
import { WEAPONS, PLAYER, GRAVITY, SURVIVORS, ZOMBIES } from './config.js?v=3';
import { CollisionWorld, raySphere } from './physics.js?v=3';
import { buildColliders, PICKUPS, SAFEHOUSE, GATE, RADIO, SHORE_X, BOARD_ZONE } from './level.js?v=3';
import { aimBone, turnBone, ik2, curlFingers, armsOnly, orientHand } from './humans.js?v=3';
const UPV = new THREE.Vector3(0, 1, 0);

const ZT = ['rotter', 'tarred', 'tanker'];
const ZANIM = ['Z_Idle', 'Z_Walk', 'Z_Run', 'Z_Attack', 'Z_Death', 'Z_Hit'];
const v3 = () => new THREE.Vector3();
const FP = {   // first-person grip placement (view space)
  W_pistol: { pos: [0.1, -0.16, -0.4], yaw: 0.08 }, W_rifle: { pos: [0.1, -0.16, -0.26], yaw: 0.06 }, W_scar: { pos: [0.1, -0.165, -0.26], yaw: 0.06 },
  W_shotgun: { pos: [0.1, -0.155, -0.24], yaw: 0.06 }, W_hunting: { pos: [0.095, -0.15, -0.22], yaw: 0.05 }, W_sniper: { pos: [0.1, -0.17, -0.24], yaw: 0.05 },
};

export class Client {
  constructor(world, session, audio, ui, settings) {
    Object.assign(this, { world, session, audio, ui, settings });
    this.cw = new CollisionWorld(buildColliders());
    this.doorC = { type: 'b', x: SAFEHOUSE.x + 0.2, z: SAFEHOUSE.z + 2.5, hx: 0.72, hz: 0.12, h: 2.2 };
    this.gateC = { type: 'b', x: GATE.x, z: GATE.z, hx: 0.2, hz: GATE.width / 2, h: 3 };
    this.cw.setDynamic('door', this.doorC); this.cw.setDynamic('gate', this.gateC);
    this.me = { x: -116, y: 0, z: -9, vx: 0, vy: 0, vz: 0, yaw: Math.PI, pitch: 0, ground: true, hp: 100, st: 0, downHp: 0, char: 0 };
    this.inv = { primary: null, cur: 'pistol', ammo: { pistol: { mag: 15, res: Infinity }, smg: { mag: 30, res: 390 }, shotgun: { mag: 8, res: 72 }, scar: { mag: 20, res: 240 }, hunting: { mag: 5, res: 45 }, sniper: { mag: 5, res: 35 } }, medkits: 0 };
    this.keys = {}; this.mouse = { l: false, r: false }; this.locked = false;
    this.lastShot = 0; this.reloadT = 0; this.switchT = 0; this.shoveT = 0; this.semiReady = true;
    this.players = new Map(); this.zombies = new Map();
    this.lv = { door: 0, gate: 0, gateT: 0, finale: 0, finT: 0, boat: 0, boatX: 220, objective: 'obj_door', kills: 0 };
    this.takenPickups = new Set();
    this.time = 0; this.sendT = 0; this.shake = 0; this.damageFx = 0; this.kick = 0; this.bobT = 0; this.sway = new THREE.Vector2();
    this.holdT = 0; this.holdKind = null; this.flashOn = 1; this.ended = false; this.msgs = [];
    this.spectate = 0;
    this.setupInput();
    this.setupViewObjects();
    this.comms = new Comms(this);
    this.unsub = session.on((m) => this.onMessage(m));
  }

  // ---------- setup ----------
  setupInput() {
    const c = this.world.renderer.domElement;
    this.onKey = (e, down) => {
      if (e.repeat && down) return;
      this.keys[e.code] = down;
      if (!down) return;
      if (!this.locked) return;
      if (this.comms && this.comms.key(e.code)) return;
      if (e.code === 'KeyR') this.startReload();
      if (e.code === 'KeyQ') this.switchWeapon(this.inv.cur === 'pistol' ? 'primary' : 'pistol');
      if (e.code === 'Digit1') this.switchWeapon('primary');
      if (e.code === 'Digit2') this.switchWeapon('pistol');
      if (e.code === 'KeyF') { this.flashOn ^= 1; this.audio.click(3000, 0.12); }
      if (e.code === 'KeyE') this.tryUse();
    };
    this._kd = (e) => this.onKey(e, true); this._ku = (e) => this.onKey(e, false);
    addEventListener('keydown', this._kd); addEventListener('keyup', this._ku);
    this._md = (e) => { if (!this.locked) return; if (e.button === 0) this.mouse.l = true; if (e.button === 2) { this.mouse.r = true; this.doShove(); } };
    this._mu = (e) => { if (e.button === 0) { this.mouse.l = false; this.semiReady = true; } if (e.button === 2) this.mouse.r = false; };
    this._mm = (e) => {
      if (!this.locked) return;
      const s = 0.0022 * (this.settings.sens || 1);
      this.me.yaw -= e.movementX * s; this.me.pitch -= e.movementY * s;
      this.me.pitch = Math.max(-1.45, Math.min(1.45, this.me.pitch));
      this.sway.x += e.movementX * 0.00025; this.sway.y += e.movementY * 0.00025;
    };
    addEventListener('mousedown', this._md); addEventListener('mouseup', this._mu); addEventListener('mousemove', this._mm);
    c.addEventListener('contextmenu', (e) => e.preventDefault());
    this._plc = () => { this.locked = document.pointerLockElement === c; if (!this.locked && !this.ended) this.ui.showPause(true); else this.ui.showPause(false); };
    document.addEventListener('pointerlockchange', this._plc);
  }
  lock() { const c = this.world.renderer.domElement; try { const p = c.requestPointerLock({ unadjustedMovement: true }); if (p && p.catch) p.catch(() => c.requestPointerLock()); } catch (e) { c.requestPointerLock(); } this.audio.unlock(); }
  dispose() {
    if (this.unsub) this.unsub();
    if (this.comms) { this.comms.dispose(); this.comms = null; }
    removeEventListener('keydown', this._kd); removeEventListener('keyup', this._ku);
    removeEventListener('mousedown', this._md); removeEventListener('mouseup', this._mu); removeEventListener('mousemove', this._mm);
    document.removeEventListener('pointerlockchange', this._plc);
    for (const z of this.zombies.values()) this.world.scene.remove(z.v.o);
    for (const p of this.players.values()) if (p.v) { this.world.scene.remove(p.v.o); this.world.scene.remove(p.tag); }
    for (const l of this.remoteFlash) { this.world.scene.remove(l); this.world.scene.remove(l.target); }
    this.world.scene.remove(this.flash, this.flash.target);
    for (const o of this.pickupObjs.values()) this.world.scene.remove(o);
  }
  setupViewObjects() {
    const W = this.world, S = W.scene;
    // local flashlight (with shadows on high/ultra)
    this.flash = new THREE.SpotLight(0xfff1dc, 16, 42, 0.42, 0.6, 1.5);
    this.flash.castShadow = W.q.shadow >= 2048; this.flash.shadow.mapSize.set(1024, 1024); this.flash.shadow.bias = -0.0005; this.flash.shadow.camera.near = 0.3;
    S.add(this.flash, this.flash.target);
    // pool of remote flashlights (no shadows)
    this.remoteFlash = [];
    for (let i = 0; i < 3; i++) { const l = new THREE.SpotLight(0xfff1dc, 0, 30, 0.42, 0.6, 1.5); S.add(l, l.target); this.remoteFlash.push(l); }
    // volumetric flashlight cone for remote players
    this.coneMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: 'varying float vY; varying vec3 vN; varying vec3 vV; void main(){ vY = uv.y; vec4 mv = modelViewMatrix*vec4(position,1.); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }',
      fragmentShader: 'varying float vY; varying vec3 vN; varying vec3 vV; void main(){ float a = pow(vY, 2.2) * pow(abs(dot(vN,vV)),1.4) * 0.12; gl_FragColor = vec4(vec3(1.0,0.93,0.82)*a, a); }',
    });
    this.coneGeo = new THREE.CylinderGeometry(0.04, 2.4, 11, 20, 1, true).translate(0, -5.5, 0).rotateX(-Math.PI / 2);
    // pickups (Blender models from weapons.glb)
    this.pickupObjs = new Map();
    for (const p of PICKUPS) {
      const isGun = !!WEAPONS[p.kind];
      const base = isGun ? W.guns[WEAPONS[p.kind].model] : W.assets.weapons.scene.getObjectByName(p.kind === 'ammo' ? 'P_Ammo' : 'P_Medkit'); if (!base) continue;
      const o = base.clone(); o.position.set(p.x, p.y, p.z); o.visible = true;
      o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } if (/^H_/.test(m.name)) m.visible = false; });
      if (isGun) { o.rotation.set(0, Math.random() * 6.28, Math.PI / 2); o.position.y += 0.05; }
      else o.rotation.y = Math.random() * 0.6;
      // hide the gloved hands that are baked into weapon meshes by scaling them out (hands are part of the joined mesh)
      if (p.kind === 'smg' || p.kind === 'shotgun') o.userData.weapon = true;
      S.add(o); this.pickupObjs.set(p.id, o);
    }
    // hands are merged into the weapon meshes, so table weapons use a version without hands: clip below grip
    this.handClip = [new THREE.Plane(new THREE.Vector3(0, 1, 0), 10)];
  }

  // ---------- network ----------
  onMessage(m) {
    if (m.t === 'start') {
      this.ended = false;
      for (const id of m.pickups || []) this.markTaken(id);
      const me = m.players.find(p => p.id === this.session.localId); if (me) this.me.char = me.char;
      return;
    }
    if (m.t === 'snap') this.applySnap(m);
  }
  applySnap(m) {
    const L = m.lv;
    Object.assign(this.lv, { door: L[0], gate: L[1], gateT: L[2], finale: L[3], finT: L[4], boat: L[5], boatX: L[6], objective: L[7], kills: L[8] });
    this.doorC.off = !!L[0]; this.gateC.off = L[1] === 2;
    const seen = new Set();
    for (const a of m.pl) {
      const [id, x, y, z, yaw, pitch, hp, st, downHp, wpn, anim, flash, char, medkits, human, name] = a;
      seen.add(id);
      if (id === this.session.localId) {
        const was = this.me.st;
        this.me.hp = hp; this.me.st = st; this.me.downHp = downHp; this.me.char = char;
        if (was !== 0 && st === 0) { this.me.hpPrev = hp; }
        if (st === 2 && was !== 2) this.ui.message(this.ui.t('lose').toLowerCase(), 3);
        continue;
      }
      let p = this.players.get(id);
      if (!p) { p = { id, x, y, z, yaw, char: -1 }; this.players.set(id, p); }
      Object.assign(p, { tx: x, ty: y, tz: z, tyaw: yaw, pitch, hp, st, downHp, wpn, anim, flash, medkits, human, name });
      if (p.char !== char) this.buildPlayerView(p, char);
    }
    for (const [id, p] of this.players) if (!seen.has(id)) { if (p.v) { this.world.scene.remove(p.v.o); this.world.scene.remove(p.tag); } this.players.delete(id); }
    const zseen = new Set();
    for (const a of m.z) {
      const [id, ti, x, z, yaw, anim, sc, vr, fuse] = a;
      zseen.add(id);
      let zz = this.zombies.get(id);
      if (!zz) zz = this.spawnZombieView(id, ZT[ti], x, z, yaw, sc / 100, vr);
      zz.tx = x; zz.tz = z; zz.tyaw = yaw; zz.fuse = fuse;
      if (zz.anim !== anim) this.setZAnim(zz, anim);
    }
    for (const [id, zz] of this.zombies) if (!zseen.has(id)) { this.world.scene.remove(zz.v.o); this.zombies.delete(id); }
    for (const e of m.ev) this.onEvent(e);
  }
  charOf(id) { if (id === this.session.localId) return this.me.char; const p = this.players.get(id); return p ? p.char : 0; }
  onEvent(e) {
    const W = this.world, A = this.audio, myId = this.session.localId;
    switch (e.k) {
      case 'comm': if (this.comms) this.comms.onEvent(e); break;
      case 'shot': if (e.id !== myId) {
        { const sp = this.players.get(e.id); if (sp) sp.combatT = performance.now(); }
        const o = new THREE.Vector3(...e.o), en = new THREE.Vector3(...e.e);
        W.fx.tracer(o, en); W.fx.flash(o); A.shot(e.w, o, false);
        if (e.bot && Math.random() < 0.5) W.fx.blood(en, 5);
      } break;
      case 'zdie': { const z = this.zombies.get(e.id); if (z) { W.fx.blood(new THREE.Vector3(z.x, 1.1, z.z), 20); W.fx.decal(z.x + (Math.random() - 0.5), z.z + (Math.random() - 0.5), 1.2 + Math.random()); if (Math.random() < 0.5) A.groan(new THREE.Vector3(z.x, 1.5, z.z), 1.4, 0.5, 0.3); } break; }
      case 'boom': { const p = new THREE.Vector3(...e.p); W.fx.explosion(p); A.boom(p); W.fx.decal(p.x, p.z, 4); const d = p.distanceTo(this.camPos()); this.shake = Math.max(this.shake, Math.max(0, 1.2 - d / 25)); break; }
      case 'hit': if (e.id === myId) { this.damageFx = Math.min(1, this.damageFx + 0.45); this.shake = Math.max(this.shake, 0.25); A.hurt(); this.ui.damageFrom(this.zombies.get(e.z), this.me); } break;
      case 'knock': if (e.id === myId) { this.me.vx += e.v[0]; this.me.vy = Math.max(this.me.vy, e.v[1]); this.me.vz += e.v[2]; this.me.ground = false; } break;
      case 'down': this.ui.message(this.nameOf(e.id) + ' ↓', 3); if (e.id === myId) this.ui.message(this.ui.t('downed'), 4); break;
      case 'dead': this.ui.message(this.nameOf(e.id) + ' ✝', 3); break;
      case 'revived': if (e.id === myId) this.ui.message('+30', 2); break;
      case 'healed': break;
      case 'door': A.creak(new THREE.Vector3(SAFEHOUSE.x, 1, SAFEHOUSE.z + 2.5)); break;
      case 'gate': A.alarm(new THREE.Vector3(GATE.x, 3, GATE.z), GATE.openTime); A.horde(); break;
      case 'gateopen': A.creak(new THREE.Vector3(GATE.x, 2, GATE.z)); break;
      case 'radio': A.beep(1200, 0.2, 0.4, new THREE.Vector3(RADIO.x, 1, RADIO.z)); setTimeout(() => A.beep(900, 0.3, 0.4, new THREE.Vector3(RADIO.x, 1, RADIO.z)), 300); break;
      case 'msg': this.ui.message(this.ui.t(e.key), 3.5, e.key === 'horde'); if (e.key === 'horde') A.horde(); if (e.key === 'boat_here' || e.key === 'boat_coming') A.horn(new THREE.Vector3(this.lv.boatX, 2, 4)); if (e.key === 'tarred') A.groan(null, 0.5, 2.5, 0.5); break;
      case 'fuse': { const z = this.zombies.get(e.id); if (z) { A.beep(1400, 0.08, 0.6, new THREE.Vector3(z.x, 1.2, z.z)); setTimeout(() => A.beep(1400, 0.08, 0.6, new THREE.Vector3(z.x, 1.2, z.z)), 250); setTimeout(() => A.beep(1800, 0.2, 0.7, new THREE.Vector3(z.x, 1.2, z.z)), 500); } break; }
      case 'give': if (e.taken) this.markTaken(e.pid); if (e.id === myId) this.receive(e.item); break;
      case 'shove': if (e.id !== myId) { const p = this.players.get(e.id); if (p) A.whoosh(); } break;
      case 'end': this.ended = true; document.exitPointerLock();
        try { if (window.TNT && TNT.report) TNT.report('oilrot', { result: e.win ? 'win' : 'loss', mode: this.session.mode === 'solo' ? 'bot' : 'online', level: 1 }); } catch (x) { /* site only */ } this.ui.showEnd(e.win, e.stats, e.time, e.kills, this.session.mode !== 'client'); break;
    }
  }
  nameOf(id) { if (id === this.session.localId) return SURVIVORS[this.me.char].name; const p = this.players.get(id); return p ? (SURVIVORS[p.char]?.name || p.name) : '?'; }
  markTaken(id) { this.takenPickups.add(id); const o = this.pickupObjs.get(id); if (o) o.visible = false; }
  receive(item) {
    const inv = this.inv;
    this.audio.pickup();
    if (WEAPONS[item] && WEAPONS[item].slot === 0) { inv.primary = item; inv.ammo[item].mag = WEAPONS[item].mag; inv.ammo[item].res = WEAPONS[item].reserve; this.switchWeapon('primary', true); }
    else if (item === 'ammo') { if (inv.primary) inv.ammo[inv.primary].res = WEAPONS[inv.primary].reserve; }
    else if (item === 'medkit') { inv.medkits = 1; this.session.send({ t: 'medkits', n: 1 }); }
    this.ui.message(this.ui.t(item), 1.5);
  }

  // ---------- views ----------
  buildPlayerView(p, char) {
    const W = this.world;
    if (p.v) { W.scene.remove(p.v.o); W.scene.remove(p.tag); }
    p.char = char;
    p.v = W.makeCharacter(W.survTemplate(SURVIVORS[char]));
    p.x = p.tx; p.y = p.ty; p.z = p.tz; p.yaw = p.tyaw;
    W.scene.add(p.v.o);
    p.v.actions.S_Idle.play(); p.v.cur = 'S_Idle';
    p.gunName = null; p.gun = null;
    // name tag
    const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d');
    x.font = 'bold 34px Segoe UI, sans-serif'; x.textAlign = 'center'; x.fillStyle = SURVIVORS[char].color; x.shadowColor = '#000'; x.shadowBlur = 6;
    x.fillText(SURVIVORS[char].name, 128, 44);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    p.tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true, opacity: 0.85 }));
    p.tag.scale.set(0.7, 0.175, 1); p.tag.renderOrder = 10; W.scene.add(p.tag);
    p.cone = new THREE.Mesh(this.coneGeo, this.coneMat); W.scene.add(p.cone);
  }
  spawnZombieView(id, type, x, z, yaw, scale, vr) {
    const W = this.world;
    const v = W.makeCharacter(W.templates[type], vr);
    v.o.scale.setScalar(scale);
    if (type === 'tarred') v.o.scale.set(scale * 1.12, scale, scale * 1.12);
    if (type === 'tanker') { const t = W.gasTankProto.clone(); v.o.add(t); v.gas = t; }
    W.scene.add(v.o);
    const zz = { id, type, x, z, tx: x, tz: z, yaw, tyaw: yaw, anim: -1, v, scale, groanT: Math.random() * 6, rate: 0.9 + Math.random() * 0.35,
      reach: type === 'rotter' ? 0.45 + Math.random() * 0.5 : 0.35, oneArm: Math.random() < 0.25, fallDir: Math.random() < 0.6 ? 1 : -1, animT: 0 };
    v.o.rotation.order = 'YXZ';
    v.o.position.set(x, 0, z); v.o.rotation.y = yaw;
    this.zombies.set(id, zz);
    this.setZAnim(zz, 0);
    return zz;
  }
  setZAnim(zz, anim) {
    const name = ZANIM[anim] || 'Z_Idle';
    const v = zz.v, act = v.actions[name];
    if (!act) return;
    const prev = v.cur ? v.actions[v.cur] : null;
    act.reset(); act.enabled = true;
    if (anim === 4) { act.setLoop(THREE.LoopOnce, 1); act.clampWhenFinished = true; }
    else if (anim === 5) { act.setLoop(THREE.LoopOnce, 1); act.clampWhenFinished = false; }
    else act.setLoop(THREE.LoopRepeat, Infinity);
    act.timeScale = anim === 2 ? zz.rate * (zz.type === 'rotter' ? 1.15 : 0.9) : anim === 1 ? zz.rate : 1;
    if (anim === 0 || anim === 1) act.time = Math.random() * act.getClip().duration;
    act.fadeIn(anim === 4 ? 0.1 : 0.22).play();
    if (prev && prev !== act) prev.fadeOut(anim === 4 ? 0.1 : 0.22);
    v.cur = name; zz.anim = anim; zz.animT = 0;
    if (anim === 3 && Math.hypot(zz.x - this.me.x, zz.z - this.me.z) < 20) this.audio.swipe(new THREE.Vector3(zz.x, 1.3, zz.z));
  }
  // procedural layer on top of mocap: reaching arms, attack swings, flinch, death fall
  poseZombie(z, dt, near) {
    const v = z.v, b = v.bones, o = v.o;
    z.animT += dt;
    if (z.anim === 4) {   // death fall
      const t = Math.min(1, z.animT / 0.7), e = t * t * (3 - 2 * t);
      o.rotation.x = -z.fallDir * e * Math.PI / 2; o.position.y = Math.sin(e * Math.PI / 2) * 0.1;
    } else { o.rotation.x = 0; }
    if (!near) return;
    o.updateMatrixWorld(true);
    const f = new THREE.Vector3(Math.sin(z.yaw), 0, Math.cos(z.yaw)), up = new THREE.Vector3(0, 1, 0);
    const left = up.clone().cross(f).normalize(), right = left.clone().negate();
    const t = z.animT;
    if (z.anim === 4) {
      const lim = f.clone().multiplyScalar(-0.3 * z.fallDir).add(up.clone().multiplyScalar(0.6));
      aimBone(b.rUp, b.rFore, lim.clone().add(right), 0.5); aimBone(b.lUp, b.lFore, lim.clone().add(left), 0.5);
      return;
    }
    if (z.anim === 3) {   // attack: raise then slam down, arms alternate
      const cyc = 0.85, ph = (t % cyc) / cyc, side = Math.floor(t / cyc) % 2;
      const raise = ph < 0.4 ? ph / 0.4 : 0, strike = ph >= 0.4 && ph < 0.65 ? (ph - 0.4) / 0.25 : ph >= 0.65 ? 1 - (ph - 0.65) / 0.35 : 0;
      const dUp = f.clone().multiplyScalar(0.5).addScaledVector(up, 0.9), dHit = f.clone().addScaledVector(up, -0.5);
      const d = dUp.clone().lerp(dHit, strike);
      const other = f.clone().addScaledVector(up, -0.1);
      const [aU, aF, aH, oU, oF, oH, sd] = side ? [b.rUp, b.rFore, b.rHand, b.lUp, b.lFore, b.lHand, right] : [b.lUp, b.lFore, b.lHand, b.rUp, b.rFore, b.rHand, left];
      turnBone(b.spine1, left, (0.15 + 0.35 * strike) * 1);
      aimBone(aU, aF, d.clone().addScaledVector(sd, 0.25), 0.9); aimBone(aF, aH, d, 0.9);
      aimBone(oU, oF, other.clone().addScaledVector(sd, -0.3), 0.6); aimBone(oF, oH, other, 0.6);
      return;
    }
    if (z.anim === 5) {   // flinch
      const k = Math.sin(Math.min(1, t / 0.35) * Math.PI);
      turnBone(b.spine1, left, -0.45 * k); turnBone(b.head, left, -0.4 * k);
    }
    // reaching arms (mostly rotters)
    const w = z.reach * (z.anim === 2 ? 1 : z.anim === 1 ? 0.8 : 0.45);
    const sway = Math.sin(t * 2.3 + z.id) * 0.08;
    const dr = f.clone().addScaledVector(up, -0.18 + sway).addScaledVector(right, 0.12).normalize();
    const dl = f.clone().addScaledVector(up, -0.22 - sway).addScaledVector(left, 0.12).normalize();
    aimBone(b.rUp, b.rFore, dr, w); aimBone(b.rFore, b.rHand, dr.clone().addScaledVector(up, -0.1), w * 0.9);
    if (!z.oneArm) { aimBone(b.lUp, b.lFore, dl, w); aimBone(b.lFore, b.lHand, dl.clone().addScaledVector(up, -0.1), w * 0.9); }
    turnBone(b.neck, left, 0.12 * w); turnBone(b.spine2, left, 0.1 * w);
  }

  // ---------- actions ----------
  weapon() { return this.inv.cur === 'pistol' ? 'pistol' : this.inv.primary || 'pistol'; }
  switchWeapon(to, force) {
    if (this.me.st !== 0 && !force) return;
    if (to === 'primary' && !this.inv.primary) return;
    if (this.inv.cur === to && !force) return;
    this.inv.cur = to; this.switchT = 0.45; this.reloadT = 0; this.audio.click(900, 0.2);
  }
  startReload() {
    const w = this.weapon(), d = WEAPONS[w], a = this.inv.ammo[w];
    if (this.reloadT > 0 || this.switchT > 0 || a.mag >= d.mag || a.res <= 0) return;
    this.reloadT = d.shell ? d.reload : d.reload; this.reloading = w;
    if (d.shell) this.audio.click(1400, 0.25); else this.audio.reload(w);
  }
  doShove() {
    if (this.me.st !== 0 || this.time < this.shoveT) return;
    this.shoveT = this.time + 0.75; this.shoveAnim = 0.35;
    this.session.send({ t: 'shove' }); this.audio.whoosh();
  }
  camPos() { return this.world.camera.position; }
  fire() {
    const w = this.weapon(), d = WEAPONS[w], a = this.inv.ammo[w];
    if (this.switchT > 0) return;
    if (this.reloadT > 0) { if (d.shell && a.mag > 0) this.reloadT = 0; else return; }
    if (this.time - this.lastShot < 60 / d.rpm) return;
    if (!d.auto && !this.semiReady) return;
    if (a.mag <= 0) { if (this.semiReady) this.audio.dry(); this.semiReady = false; this.startReload(); return; }
    this.semiReady = false; this.lastShot = this.time; a.mag--;
    const cam = this.world.camera; const o = cam.position.clone();
    const fwd = v3(); cam.getWorldDirection(fwd);
    const right = v3().crossVectors(fwd, cam.up).normalize(), up = v3().crossVectors(right, fwd);
    const moving = Math.hypot(this.me.vx, this.me.vz) > 1;
    const spread = THREE.MathUtils.degToRad(d.spread * (moving ? 1.6 : 1) * (this.me.ground ? 1 : 2) * (this.keys.ShiftLeft ? 0.6 : 1));
    const hits = new Map(); let firstEnd = null, anyHit = false;
    const tip = this.muzzleWorld();
    for (let i = 0; i < d.pellets; i++) {
      const a1 = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * Math.tan(spread);
      const dir = fwd.clone().addScaledVector(right, Math.cos(a1) * r).addScaledVector(up, Math.sin(a1) * r).normalize();
      const wh = this.cw.raycast(o.x, o.y, o.z, dir.x, dir.y, dir.z, d.range);
      const cand = [];
      for (const zz of this.zombies.values()) {
        if (zz.anim === 4) continue;
        const s = zz.scale, x = zz.x, z = zz.z;
        const spheres = [[1.62 * s, 0.17 * s, 1], [1.15 * s, 0.33 * s, 0], [0.55 * s, 0.26 * s, 0]];
        let bt = Infinity, bp = 0;
        for (const [hy, hr, pt] of spheres) {
          const t = raySphere(o.x, o.y, o.z, dir.x, dir.y, dir.z, x, hy, z, hr);
          if (t > 0 && t < bt) { bt = t; bp = pt; }
        }
        if (bt < wh.t) cand.push([bt, zz, bp]);
      }
      cand.sort((a, b) => a[0] - b[0]);
      const hitsThis = cand.slice(0, d.pierce || 1);
      let best = hitsThis.length ? hitsThis[hitsThis.length - 1][0] : wh.t;
      if ((d.pierce || 1) > 1 && hitsThis.length < (d.pierce || 1)) best = wh.t;
      const end = o.clone().addScaledVector(dir, best);
      if (!firstEnd) firstEnd = end;
      for (let hi = 0; hi < hitsThis.length; hi++) {
        const [bt, bz, part] = hitsThis[hi];
        const hitP = o.clone().addScaledVector(dir, bt);
        let pt = part;
        if (bz.type === 'tarred' && pt === 0) { const fx = Math.sin(bz.yaw), fz = Math.cos(bz.yaw); if (dir.x * fx + dir.z * fz > 0.3) pt = 2; }
        let dmg = d.dmg * Math.pow(0.75, hi); if (w === 'shotgun') dmg *= THREE.MathUtils.clamp(1.15 - bt / 30, 0.3, 1.15);
        const h = hits.get(bz.id) || [bz.id, 0, pt]; h[1] += dmg; if (pt === 1) h[2] = 1; hits.set(bz.id, h);
        this.world.fx.blood(hitP, pt === 1 ? 16 : 8); anyHit = true;
      }
      if (!hitsThis.length && wh.n && best < d.range) { this.world.fx.sparks(end, wh.n); if (i === 0 && best < 40) this.audio.impact(end, Math.random() < 0.3); }
      if (i === 0 || Math.random() < 0.3) this.world.fx.tracer(tip, end);
    }
    if (anyHit) { this.ui.hitMarker([...hits.values()].some(h => h[2] === 1)); this.audio.flesh(firstEnd); }
    this.session.send({ t: 'shot', w, o: [round(o.x), round(o.y), round(o.z)], e: [round(firstEnd.x), round(firstEnd.y), round(firstEnd.z)], hits: [...hits.values()].map(h => [h[0], Math.round(h[1] * 10) / 10, h[2]]) });
    this.audio.shot(w, null, true);
    this.world.fx.flash(tip);
    this.world.muzzle.visible = true; this.muzzleT = 0.045; this.world.muzzle.material.rotation = Math.random() * 6.28;
    this.world.fpFlash.intensity = 6;
    this.kick = Math.min(1.5, this.kick + d.kick);
    this.me.pitch = Math.min(1.45, this.me.pitch + d.kick * 0.012); this.me.yaw += (Math.random() - 0.5) * d.kick * 0.006;
    if (w === 'shotgun') setTimeout(() => this.audio.pump(), 250);
    if (a.mag === 0 && a.res > 0) setTimeout(() => this.startReload(), 250);
  }
  muzzleWorld() {
    const name = WEAPONS[this.weapon()].model; const wpn = this.world.fpViews[name];
    const p = new THREE.Vector3(...wpn.userData.muzzle);
    wpn.updateWorldMatrix(true, false);
    p.applyMatrix4(wpn.matrixWorld); // fp camera space (fpCamera is at origin)
    // transform from fp camera space to main camera space
    this.world.fpCamera.updateMatrixWorld();
    const local = p.applyMatrix4(this.world.fpCamera.matrixWorld.clone().invert());
    return local.applyMatrix4(this.world.camera.matrixWorld);
  }
  interactables() {
    const out = [], lv = this.lv;
    if (!lv.door) out.push({ kind: 'door', x: SAFEHOUSE.x + 0.2, y: 1.1, z: SAFEHOUSE.z + 2.5, label: 'obj_door' });
    if (lv.gate === 0) out.push({ kind: 'gate', x: GATE.button.x, y: 1.3, z: GATE.button.z, label: 'obj_gate' });
    if (!lv.finale && lv.gate === 2) out.push({ kind: 'radio', x: RADIO.x, y: 1.0, z: RADIO.z, label: 'obj_radio' });
    for (const p of PICKUPS) if (!this.takenPickups.has(p.id)) out.push({ kind: 'pickup', id: p.id, item: p.kind, x: p.x, y: p.y + 0.2, z: p.z, label: p.kind });
    for (const p of this.players.values()) if (p.st === 1) out.push({ kind: 'revive', id: p.id, x: p.x, y: 0.5, z: p.z, label: 'revive' });
    return out;
  }
  focusTarget() {
    if (this.me.st !== 0) return null;
    const cam = this.world.camera, f = v3(); cam.getWorldDirection(f);
    let best = null, bs = -1;
    for (const it of this.interactables()) {
      const d = Math.hypot(it.x - this.me.x, it.z - this.me.z);
      if (d > (it.kind === 'revive' ? 2.0 : 2.4)) continue;
      const dir = new THREE.Vector3(it.x - cam.position.x, it.y - cam.position.y, it.z - cam.position.z).normalize();
      const s = dir.dot(f) - d * 0.05;
      if (dir.dot(f) > 0.6 && s > bs) { bs = s; best = it; }
    }
    return best;
  }
  tryUse() {
    const it = this.focusTarget(); if (!it) return;
    if (it.kind === 'revive') return; // hold handled in update
    const me = this.me; this.session.send({ t: 'in', p: [round(me.x), round(me.y), round(me.z)], yaw: round(me.yaw), pitch: round(me.pitch), anim: 0, w: this.weapon(), f: this.flashOn });
    if (it.kind === 'pickup') {
      if (it.item === 'medkit' && this.inv.medkits > 0) return;
      this.session.send({ t: 'use', what: 'pickup', id: it.id });
    } else { this.session.send({ t: 'use', what: it.kind }); this.audio.click(600, 0.3); }
  }

  // ---------- per-frame ----------
  update(dt) {
    if (this.comms) this.comms.update(dt);
    this.time += dt;
    const me = this.me, K = this.keys, W = this.world;
    const alive = me.st === 0, down = me.st === 1, dead = me.st === 2;
    // movement
    if (alive && !this.ended) {
      let fx = 0, fz = 0;
      if (K.KeyW) fz -= 1; if (K.KeyS) fz += 1; if (K.KeyA) fx -= 1; if (K.KeyD) fx += 1;
      const l = Math.hypot(fx, fz); if (l) { fx /= l; fz /= l; }
      const sp = (K.ShiftLeft || K.ShiftRight) ? PLAYER.walk : PLAYER.speed * (this.holdT > 0 ? 0 : 1);
      const s = Math.sin(me.yaw), c = Math.cos(me.yaw);
      const wx = (fx * c + fz * s) * sp, wz = (-fx * s + fz * c) * sp;
      const acc = me.ground ? 14 : 2.5;
      me.vx += (wx - me.vx) * (1 - Math.exp(-acc * dt)); me.vz += (wz - me.vz) * (1 - Math.exp(-acc * dt));
      if (K.Space && me.ground) { me.vy = PLAYER.jump; me.ground = false; }
    } else { me.vx *= Math.exp(-10 * dt); me.vz *= Math.exp(-10 * dt); }
    me.vy -= GRAVITY * dt;
    let nx = me.x + me.vx * dt, nz = me.z + me.vz * dt; me.y += me.vy * dt;
    [nx, nz] = this.cw.collide(nx, nz, PLAYER.radius, me.y);
    me.x = nx; me.z = nz;
    const g = this.cw.ground(me.x, me.z, me.y);
    if (me.y <= g) { me.y = g; me.vy = 0; me.ground = true; } else if (me.y > g + 0.05) me.ground = false;
    // camera
    const cam = W.camera;
    const eye = down ? 0.55 : PLAYER.eye;
    const speedH = Math.hypot(me.vx, me.vz);
    if (me.ground && alive) this.bobT += speedH * dt * 1.6;
    // own footsteps (one every ~1.6 m walking, ~2.1 m running), a landing thump after a fall
    if (me.ground && alive && speedH > 0.8) { this.stepD = (this.stepD || 0) + speedH * dt; const gap = speedH > 5.5 ? 2.1 : 1.6; if (this.stepD > gap) { this.stepD = 0; this.audio.step(null, false, speedH > 5.5 ? 0.22 : 0.15); } }
    if (me.ground && this.wasAir && this.airT > 0.35) this.audio.step(null, true, 0.35);
    this.airT = me.ground ? 0 : (this.airT || 0) + dt; this.wasAir = !me.ground;
    const bob = alive ? Math.sin(this.bobT * 2) * 0.035 * Math.min(1, speedH / 5) : 0;
    this.shake = Math.max(0, this.shake - dt * 1.5);
    const sh = this.shake * this.shake * 0.08;
    if (dead) this.spectateCam(dt);
    else {
      cam.position.set(me.x + (Math.random() - 0.5) * sh, me.y + eye + bob + (Math.random() - 0.5) * sh, me.z + (Math.random() - 0.5) * sh);
      cam.rotation.set(me.pitch + this.kick * 0.02, me.yaw, down ? 0.25 : Math.sin(this.bobT) * 0.004 * speedH, 'YXZ');
    }
    this.kick *= Math.exp(-10 * dt);
    cam.updateMatrixWorld();
    // weapons
    if (this.switchT > 0) this.switchT -= dt;
    if (this.reloadT > 0) {
      this.reloadT -= dt;
      if (this.reloadT <= 0) {
        const w = this.reloading, d = WEAPONS[w], a = this.inv.ammo[w];
        if (d.shell) { if (a.res > 0 && a.mag < d.mag) { a.mag++; a.res--; this.audio.click(1400, 0.25); if (a.mag < d.mag && a.res > 0) this.reloadT = d.reload; else this.audio.pump(); } }
        else { const n = Math.min(d.mag - a.mag, a.res); a.mag += n; a.res -= n; }
      }
    }
    if (down && this.inv.cur !== 'pistol') this.inv.cur = 'pistol';
    if ((alive || down) && this.locked && this.mouse.l && !this.ended) this.fire();
    if (this.muzzleT > 0) { this.muzzleT -= dt; if (this.muzzleT <= 0) { W.muzzle.visible = false; } }
    W.fpFlash.intensity *= Math.exp(-40 * dt);
    this.updateFP(dt, speedH);
    // hold actions: revive (E), heal (4)
    this.updateHold(dt);
    // flashlight
    const fl = this.flash; fl.visible = !!this.flashOn && !dead;
    fl.position.copy(cam.position).add(new THREE.Vector3(0.15, -0.15, 0).applyQuaternion(cam.quaternion));
    const fwd = v3(); cam.getWorldDirection(fwd); fl.target.position.copy(cam.position).addScaledVector(fwd, 10);
    // remote players + zombies
    this.updateRemote(dt);
    this.updateZombies(dt);
    // pickups gentle glow spin
    for (const [id, o] of this.pickupObjs) if (o.visible && !o.userData.weapon) o.rotation.y += dt * 0.5;
    // send input
    this.sendT -= dt;
    if (this.sendT <= 0 && !dead) {
      this.sendT = 0.05;
      const anim = down ? 4 : speedH > 3.5 ? 2 : speedH > 0.5 ? 1 : 0;
      this.session.send({ t: 'in', p: [round(me.x), round(me.y), round(me.z)], yaw: round(me.yaw), pitch: round(me.pitch), anim, w: this.weapon(), f: this.flashOn });
    }
    // post fx
    this.damageFx = Math.max(0, this.damageFx - dt * 0.8);
    const lowHp = alive ? Math.max(0, (35 - me.hp) / 35) * (0.5 + 0.5 * Math.sin(this.time * 6)) * 0.5 : 0;
    W.finalPass.uniforms.uDamage.value = Math.max(this.damageFx, lowHp, down ? 0.5 : 0);
    W.finalPass.uniforms.uDown.value = down ? 1 : dead ? 0.6 : 0;
    // audio listener + intensity
    this.audio.setListener(cam.position, fwd);
    const chasing = [...this.zombies.values()].filter(z => z.anim === 2 || z.anim === 3).length;
    this.audio.setIntensity(Math.min(1, chasing / 15), Math.max(0, 1 - Math.abs(me.x - SHORE_X) / 40));
    // HUD
    this.ui.updateHud(this);
  }
  updateHold(dt) {
    const K = this.keys;
    let kind = null, target = null;
    if (this.me.st === 0 && K.KeyE) { const it = this.focusTarget(); if (it && it.kind === 'revive') { kind = 'revive'; target = it.id; } }
    if (this.me.st === 0 && K.Digit4 && this.inv.medkits > 0 && this.me.hp < 99) kind = 'heal';
    if (kind && kind === this.holdKind && target === this.holdTarget) this.holdT += dt; else { this.holdT = kind ? dt : 0; }
    this.holdKind = kind; this.holdTarget = target;
    const need = kind === 'revive' ? PLAYER.reviveTime : PLAYER.healTime;
    if (kind && this.holdT >= need) {
      if (kind === 'revive') this.session.send({ t: 'revive', target });
      else { this.inv.medkits = 0; this.session.send({ t: 'medkits', n: 0 }); this.session.send({ t: 'heal', self: true }); this.audio.pickup(); }
      this.holdT = 0; this.holdKind = null;
    }
    this.holdNeed = need;
  }
  updateFP(dt, speedH) {
    const W = this.world, name = WEAPONS[this.weapon()].model;
    for (const o of Object.values(W.fpWeapons)) o.visible = false;
    for (const [n, o] of Object.entries(W.fpViews)) o.visible = n === name && this.me.st !== 2;
    const o = W.fpViews[name]; if (!o) return;
    this.sway.multiplyScalar(Math.exp(-8 * dt));
    const bobX = Math.cos(this.bobT) * 0.01 * Math.min(1, speedH / 5), bobY = Math.abs(Math.sin(this.bobT)) * 0.012 * Math.min(1, speedH / 5);
    let dip = 0, tilt = 0;
    if (this.switchT > 0) dip = Math.sin(Math.min(1, this.switchT / 0.45) * Math.PI) * 0.25;
    if (this.reloadT > 0) { dip = 0.07; tilt = 0.35; }
    let thrust = 0;
    if (this.shoveAnim > 0) { this.shoveAnim -= dt; thrust = Math.sin((1 - this.shoveAnim / 0.35) * Math.PI); }
    o.position.set(bobX - this.sway.x - thrust * 0.04, -bobY + this.sway.y - dip - (this.me.st === 1 ? 0.05 : 0), this.kick * 0.035 - thrust * 0.12);
    o.rotation.set(this.kick * 0.035 + tilt * 0.4 + thrust * 0.2, -this.sway.x * 1.5, tilt * 0.5 - thrust * 0.4);
    W.muzzle.position.copy(new THREE.Vector3(...o.userData.muzzle).applyMatrix4(new THREE.Matrix4().compose(o.position, o.quaternion, o.scale)));
  }
  spectateCam(dt) {
    const alive = [...this.players.values()].filter(p => p.st !== 2);
    const cam = this.world.camera;
    if (!alive.length) return;
    const p = alive[this.spectate % alive.length];
    const back = new THREE.Vector3(Math.sin(p.yaw), 0, Math.cos(p.yaw)).multiplyScalar(3.2);
    cam.position.lerp(new THREE.Vector3(p.x + back.x, 2.6, p.z + back.z), 1 - Math.exp(-5 * dt));
    cam.lookAt(p.x, 1.4, p.z);
  }
  updateRemote(dt) {
    this.lastDt = dt;
    const k = 1 - Math.exp(-14 * dt);
    const camPos = this.world.camera.position;
    const lights = [...this.players.values()].filter(p => p.v && p.flash && p.st !== 2).sort((a, b) => Math.hypot(a.x - camPos.x, a.z - camPos.z) - Math.hypot(b.x - camPos.x, b.z - camPos.z));
    this.remoteFlash.forEach(l => l.intensity = 0);
    for (const p of this.players.values()) {
      if (!p.v) continue;
      if (Math.hypot(p.tx - p.x, p.tz - p.z) > 6) { p.x = p.tx; p.z = p.tz; }
      { const ox = p.x, oz = p.z;
        p.x += (p.tx - p.x) * k; p.y += (p.ty - p.y) * k; p.z += (p.tz - p.z) * k;
        const mv = Math.hypot(p.x - ox, p.z - oz), dd = Math.hypot(p.x - camPos.x, p.z - camPos.z);
        if (p.st === 0 && mv < 1 && dd < 25) { p.stepD = (p.stepD || 0) + mv; const sp = mv / Math.max(dt, 1e-3); if (p.stepD > (sp > 5.5 ? 2.1 : 1.6)) { p.stepD = 0; this.audio.step(new THREE.Vector3(p.x, 0.1, p.z), false, 0.35); } } }
      p.yaw = lerpAngle(p.yaw, p.tyaw, k);
      const o = p.v.o; o.visible = p.st !== 2;
      o.position.set(p.x, p.y, p.z); o.rotation.y = p.yaw + Math.PI;
      const want = p.st === 1 ? 'S_Down' : p.anim === 2 ? 'S_Run' : p.anim === 1 ? 'S_Walk' : 'S_Idle';
      if (p.v.cur !== want) { const a = p.v.actions[want]; a.reset().fadeIn(0.2).play(); p.v.actions[p.v.cur].fadeOut(0.2); p.v.cur = want; }
      p.v.mixer.update(dt);
      this.poseSurvivor(p);
      p.tag.position.set(p.x, p.y + 2.05, p.z); p.tag.visible = p.st !== 2 && Math.hypot(p.x - camPos.x, p.z - camPos.z) > 4;
      p.tag.material.color.set(p.st === 1 ? 0xff4444 : 0xffffff);
      // flashlight cone
      const dir = new THREE.Vector3(-Math.sin(p.yaw) * Math.cos(p.pitch), Math.sin(p.pitch), -Math.cos(p.yaw) * Math.cos(p.pitch));
      const src = new THREE.Vector3(p.x, p.y + 1.42, p.z).addScaledVector(dir, 0.95); // in front of the gun, so the beam does not burn out the holder's own hands
      p.cone.visible = !!p.flash && p.st === 0; p.cone.position.copy(src); p.cone.lookAt(src.clone().add(dir));
      const li = lights.indexOf(p);
      if (li >= 0 && li < this.remoteFlash.length && p.st === 0) { const l = this.remoteFlash[li]; l.intensity = 12; l.position.copy(src); l.target.position.copy(src).addScaledVector(dir, 8); }
    }
  }
  setTPGun(p) {
    const W = this.world, name = (WEAPONS[p.wpn] || WEAPONS.pistol).model;
    if (p.gunName === name) return;
    if (p.gun) W.scene.remove(p.gun);
    p.gun = W.guns[name].clone(); p.gun.userData.info = W.guns[name].userData.info; p.gunName = name;
    p.gun.traverse(m => { if (m.isMesh) { m.castShadow = true; m.frustumCulled = false; } });
    W.scene.add(p.gun);
  }
  // hold the weapon: spine follows pitch, gun placed in front of the chest, both arms reach it with IK
  poseSurvivor(p) {
    this.setTPGun(p);
    const v = p.v, b = v.bones, g = p.gun;
    g.visible = v.o.visible;
    if (!v.o.visible) return;
    v.o.updateMatrixWorld(true);
    const yaw = p.yaw, pitch = THREE.MathUtils.clamp(p.pitch, -1.1, 1.1);
    const fh = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw)), left = UPV.clone().cross(fh).normalize();
    turnBone(b.spine1, left, -pitch * 0.25); turnBone(b.spine2, left, -pitch * 0.3); turnBone(b.neck, left, -pitch * 0.25);
    // low ready: with no shot fired lately and no zombie close by, the gun points at the floor ahead, not at teammates
    let near = false;
    for (const z of this.zombies.values()) if (z.st !== 2 && Math.hypot(z.x - p.x, z.z - p.z) < 14) { near = true; break; }
    const alert = near || performance.now() - (p.combatT || 0) < 2500;
    p.ready = (p.ready ?? 1) + ((alert ? 1 : 0) - (p.ready ?? 1)) * Math.min(1, (this.lastDt || 0.016) * 5);
    const ap = pitch + (1 - p.ready) * -0.62;
    const f = new THREE.Vector3(-Math.sin(yaw) * Math.cos(ap), Math.sin(ap), -Math.cos(yaw) * Math.cos(ap));
    const cls = (WEAPONS[p.wpn] || WEAPONS.pistol).cls;
    this.placeGun(g, b, f, cls, p.st === 1);
    this.gripIK(b, g, cls, b.spine2.getWorldPosition(new THREE.Vector3()), f);
  }
  placeGun(g, b, f, cls, down) {
    const right = f.clone().cross(UPV).normalize(), up2 = right.clone().cross(f).normalize();
    const chest = b.spine2.getWorldPosition(new THREE.Vector3());
    const pos = cls === 'pistol' ? chest.addScaledVector(f, 0.42).addScaledVector(right, 0.05).addScaledVector(up2, 0.1)
      : chest.addScaledVector(f, 0.24).addScaledVector(right, 0.1).addScaledVector(up2, 0.02);
    g.position.copy(pos);
    g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(right, up2, f.clone().negate()));
    g.updateMatrixWorld(true);
  }
  // wrists placed so the palms sit on the grip and the fore-end; elbows bend outward/down
  gripIK(b, g, cls, chest, f) {
    const info = g.userData.info, gq = g.getWorldQuaternion(new THREE.Quaternion());
    const G = (x, y, z) => new THREE.Vector3(x, y, z).normalize().applyQuaternion(gq);
    const gx = G(1, 0, 0), gy = G(0, 1, 0), down = UPV.clone().negate();
    const ps = -1;
    // right hand on the pistol grip: knuckles forward/up along the right side, palm facing left
    const rF = G(0.12, 0.3, -0.95), rP = G(-1, 0, 0.15);
    const lF = cls === 'pistol' ? G(0.25, 0.45, -0.86) : G(0.4, 0.05, -0.92);
    const lP = cls === 'pistol' ? G(1, 0.1, 0) : G(0.35, 1, 0);
    const grip = g.localToWorld(new THREE.Vector3(0, -0.025, 0));
    const fore = g.localToWorld(cls === 'pistol' ? new THREE.Vector3(-0.012, -0.045, 0.012) : new THREE.Vector3(info.fore[0], info.fore[1] - 0.03, info.fore[2]));
    const rT = grip.clone().addScaledVector(rF, -0.075).addScaledVector(rP, -0.028);
    const lT = fore.clone().addScaledVector(lF, -0.075).addScaledVector(lP, -0.03);
    const poleR = chest.clone().addScaledVector(gx, 0.6).addScaledVector(down, 0.6);
    const poleL = chest.clone().addScaledVector(gx, -0.6).addScaledVector(down, 0.7).addScaledVector(f, 0.2);
    ik2(b.rUp, b.rFore, b.rHand, rT, poleR);
    ik2(b.lUp, b.lFore, b.lHand, lT, poleL);
    orientHand(b, 'R', rF, rP, 1.05, ps);
    orientHand(b, 'L', lF, lP, cls === 'pistol' ? 0.9 : 0.75, ps);
    this._dbg = { rT: rT.clone(), lT: lT.clone(), rS: b.rUp.getWorldPosition(new THREE.Vector3()), lS: b.lUp.getWorldPosition(new THREE.Vector3()), rH: b.rHand.getWorldPosition(new THREE.Vector3()), lH: b.lHand.getWorldPosition(new THREE.Vector3()), rE: b.rFore.getWorldPosition(new THREE.Vector3()) };
  }
  buildFPArms(char) {
    const W = this.world;
    if (this.fpArms) W.fpRig.remove(this.fpArms.o);
    const v = W.makeCharacter(W.survTemplate(SURVIVORS[char]));
    v.o.traverse(m => { if (m.isSkinnedMesh) { m.geometry = armsOnly(m); m.castShadow = false; m.receiveShadow = false; m.frustumCulled = false; } });
    v.o.rotation.y = Math.PI; v.o.updateMatrixWorld(true);
    const head = v.bones.head.getWorldPosition(new THREE.Vector3());
    v.o.position.set(-head.x, -head.y - 0.1, -head.z - 0.16);
    v.rest = []; v.o.traverse(o => { if (o.isBone) v.rest.push([o, o.quaternion.clone()]); });
    W.fpRig.add(v.o); this.fpArms = v; this.fpArmsChar = char;
  }
  updateZombies(dt) {
    const k = 1 - Math.exp(-12 * dt);
    const cp = this.world.camera.position;
    let n = 0, steps = 0;
    for (const z of this.zombies.values()) {
      if (Math.hypot(z.tx - z.x, z.tz - z.z) > 5) { z.x = z.tx; z.z = z.tz; }
      z.x += (z.tx - z.x) * k; z.z += (z.tz - z.z) * k; z.yaw = lerpAngle(z.yaw, z.tyaw, k);
      const o = z.v.o; o.position.set(z.x, 0, z.z); o.rotation.y = z.yaw;
      const d = Math.hypot(z.x - cp.x, z.z - cp.z);
      // animation LOD: far zombies update less often
      z.acc = (z.acc || 0) + dt;
      const every = d > 60 ? 0.1 : d > 30 ? 0.05 : 0;
      if (z.acc >= every) { z.v.mixer.update(z.acc); this.poseZombie(z, z.acc || dt, d < 45); z.acc = 0; }
      if (z.v.gas) {
        const b = z.v.bones.spine2; if (b) { o.updateMatrixWorld(true); const p = b.getWorldPosition(new THREE.Vector3()); o.worldToLocal(p); z.v.gas.position.set(p.x, p.y - 0.05, p.z - 0.2); z.v.gas.rotation.x = 0.12; }
        if (z.fuse) z.v.gas.scale.setScalar(1 + Math.sin(this.time * 30) * 0.06);
      }
      // footsteps of nearby walkers / runners (at most a few per frame)
      if (z.anim === 1 || z.anim === 2) {
        const mv = Math.hypot(z.x - (z.px ?? z.x), z.z - (z.pz ?? z.z)); z.stepD = (z.stepD || 0) + mv;
        if (d < 16 && z.stepD > (z.anim === 2 ? 1.9 : 1.2) && steps < 3) { z.stepD = 0; steps++; this.audio.step(new THREE.Vector3(z.x, 0.1, z.z), true, z.anim === 2 ? 0.32 : 0.18); }
      }
      z.px = z.x; z.pz = z.z;
      // groans
      z.groanT -= dt;
      if (z.groanT <= 0 && d < 35 && z.anim !== 4) { z.groanT = 3 + Math.random() * 7; if (n++ < 2) this.audio.groan(new THREE.Vector3(z.x, 1.6, z.z), z.type === 'tarred' ? 0.55 : z.anim === 2 ? 1.3 : 1, 0.8 + Math.random() * 0.8, z.anim === 2 ? 0.55 : 0.3); }
    }
  }
}

function lerpAngle(a, b, t) { let d = ((b - a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; return a + d * t; }
const round = v => Math.round(v * 100) / 100;
