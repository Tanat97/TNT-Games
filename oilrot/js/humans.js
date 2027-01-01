// Realistic humans (Microsoft Rocketbox avatars, MIT) with mocap clips, plus procedural layers:
// arm IK for holding weapons, zombie reach/attack/flinch, death fall.
import * as THREE from 'three';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

export const AVATARS = { rauf: 'm', leyla: 'f', timur: 'm', aysel: 'f', z1: 'm', z2: 'm', z3: 'm', z4: 'm', z5: 'm', z6: 'm', z7: 'f', tar: 'm', tank: 'm' };
export const ZOMBIE_LOOKS = ['z1', 'z2', 'z3', 'z4', 'z5', 'z6', 'z7'];

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3(), _e = new THREE.Vector3();
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion(), _qi = new THREE.Quaternion();
const UP = new THREE.Vector3(0, 1, 0);

// keep only rotations for bones and the full root transform (bob, sway); bone translations would impose another body's proportions
export function prepClips(gltf, prefix) {
  const out = {};
  for (const c of gltf.animations) {
    const tracks = c.tracks.filter(t => {
      const [node, prop] = t.name.split('.');
      if (prop === 'scale') return false;
      if (node === 'Bip01') return true;
      return prop === 'quaternion';
    });
    const clip = new THREE.AnimationClip(c.name, c.duration, tracks);
    clip.optimize();
    out[c.name] = clip;
  }
  // reference root height (first key of idle) to correct avatars of other heights
  const idle = out[prefix + '_Idle'];
  const rp = idle && idle.tracks.find(t => t.name === 'Bip01.position');
  out._rootY = rp ? rp.values[1] : 0.9;
  return out;
}

export function boneMap(root) {
  const b = {}; root.traverse(o => { if (o.isBone) b[o.name] = o; });
  const g = (n) => b['Bip01_' + n] || b['Bip01 ' + n];
  return {
    all: b, pelvis: g('Pelvis'), spine: g('Spine'), spine1: g('Spine1'), spine2: g('Spine2'), neck: g('Neck'), head: g('Head'),
    lCla: g('L_Clavicle'), lUp: g('L_UpperArm'), lFore: g('L_Forearm'), lHand: g('L_Hand'), lFing: g('L_Finger2'),
    rCla: g('R_Clavicle'), rUp: g('R_UpperArm'), rFore: g('R_Forearm'), rHand: g('R_Hand'), rFing: g('R_Finger2'),
    lThigh: g('L_Thigh'), rThigh: g('R_Thigh'),
    fingers: { L: [0, 1, 2, 3, 4].map(i => [g(`L_Finger${i}`), g(`L_Finger${i}1`), g(`L_Finger${i}2`)]), R: [0, 1, 2, 3, 4].map(i => [g(`R_Finger${i}`), g(`R_Finger${i}1`), g(`R_Finger${i}2`)]) },
  };
}

// Builds a template: outer group at the feet facing +Z, containing the avatar scene.
export function makeTemplate(gltf, sex, clips) {
  const scene = gltf.scene;
  const root = scene.children.find(o => o.name.startsWith('AV_')) || scene.children[0];
  root.name = 'Bip01';
  scene.updateMatrixWorld(true);
  const bm = boneMap(scene);
  // facing: character's left minus right, crossed with up
  const l = bm.lThigh.getWorldPosition(new THREE.Vector3()), r = bm.rThigh.getWorldPosition(new THREE.Vector3());
  const fwd = new THREE.Vector3().subVectors(l, r).cross(UP).setY(0).normalize();
  const facing = new THREE.Group(); facing.name = 'facing';
  facing.rotation.y = Math.atan2(fwd.x, fwd.z) * -1;      // rotate so fwd -> +Z
  const lift = new THREE.Group(); lift.name = 'lift';
  lift.position.y = root.position.y - clips._rootY;        // avatar vs clip height
  scene.remove(root); lift.add(root); facing.add(lift);
  const outer = new THREE.Group(); outer.add(facing);
  outer.userData.sex = sex;
  outer.traverse(o => {
    if (o.isMesh) {
      o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false;
      const ms = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of ms) {
        if (/opacity/.test(m.name)) { m.alphaTest = 0.45; m.transparent = false; m.side = THREE.DoubleSide; }
        m.envMapIntensity = 0.55;
      }
    }
  });
  return outer;
}

export function instantiate(template, clips) {
  const o = SkeletonUtils.clone(template);
  const mixer = new THREE.AnimationMixer(o);
  const actions = {};
  for (const [n, c] of Object.entries(clips)) if (n[0] !== '_') actions[n] = mixer.clipAction(c);
  const bones = boneMap(o);
  const facing = o.getObjectByName('facing');
  return { o, facing, mixer, actions, bones, sex: template.userData.sex, cur: null };
}

// rotate bone (world space) so that bone->child points along dir, blended by w
export function aimBone(bone, child, dir, w = 1) {
  if (!bone || !child || w <= 0) return;
  bone.getWorldPosition(_a); child.getWorldPosition(_b);
  _c.subVectors(_b, _a); if (_c.lengthSq() < 1e-10) return; _c.normalize();
  _d.copy(dir).normalize();
  _q.setFromUnitVectors(_c, _d);
  if (w < 1) _q.slerp(_qi.identity(), 1 - w);
  bone.getWorldQuaternion(_q2); _q2.premultiply(_q);
  bone.parent.getWorldQuaternion(_q3);
  bone.quaternion.copy(_q3.invert().multiply(_q2));
  bone.updateMatrixWorld(true);
}
// rotate bone about a world axis
export function turnBone(bone, axis, ang) {
  if (!bone || !ang) return;
  _q.setFromAxisAngle(axis, ang);
  bone.getWorldQuaternion(_q2); _q2.premultiply(_q);
  bone.parent.getWorldQuaternion(_q3);
  bone.quaternion.copy(_q3.invert().multiply(_q2));
  bone.updateMatrixWorld(true);
}

// analytic two-bone IK: upper -> lower -> end reaches target, elbow bends toward pole
const _S = new THREE.Vector3(), _E = new THREE.Vector3(), _H = new THREE.Vector3(), _T = new THREE.Vector3(), _P = new THREE.Vector3();
const _DV = new THREE.Vector3(), _EL = new THREE.Vector3(), _D1 = new THREE.Vector3(), _D2 = new THREE.Vector3();
export function ik2(upper, lower, end, target, pole, w = 1) {
  if (!upper || !lower || !end) return;
  upper.getWorldPosition(_S); lower.getWorldPosition(_E); end.getWorldPosition(_H);
  const l1 = _S.distanceTo(_E), l2 = _E.distanceTo(_H);
  _T.copy(target);
  if (w < 1) _T.lerp(_H, 1 - w);
  _DV.subVectors(_T, _S); let d = _DV.length();
  d = THREE.MathUtils.clamp(d, Math.abs(l1 - l2) + 1e-3, (l1 + l2) * 0.999);
  _DV.normalize();
  const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(l1 * l1 - x * x, 0));
  _P.subVectors(pole, _S); _P.addScaledVector(_DV, -_P.dot(_DV)); if (_P.lengthSq() < 1e-8) _P.set(0, -1, 0); _P.normalize();
  _EL.copy(_S).addScaledVector(_DV, x).addScaledVector(_P, h);
  _T.copy(_S).addScaledVector(_DV, d);
  aimBone(upper, lower, _D1.subVectors(_EL, _S));
  lower.getWorldPosition(_E);
  aimBone(lower, end, _D2.subVectors(_T, _E));
}

// curl fingers around a grip: rotate each joint about the axis across the palm
export function curlFingers(bm, side, amt) {
  const f = bm.fingers[side]; if (!f[1][0] || !f[4][0]) return;
  const a = f[1][0].getWorldPosition(new THREE.Vector3()), b = f[4][0].getWorldPosition(new THREE.Vector3());
  const axis = b.sub(a).normalize(); if (side === 'L') axis.negate();
  for (let i = 1; i <= 4; i++) for (let j = 0; j < 3; j++) turnBone(f[i][j], axis, amt * (j === 0 ? 0.9 : 1.1));
  if (f[0][1]) { turnBone(f[0][1], axis, amt * 0.35); turnBone(f[0][2], axis, amt * 0.5); }
}

// point the hand (wrist->knuckles) along fDir, roll it so the palm faces palmDir, then curl the fingers toward the palm
const _oa = new THREE.Vector3(), _ob = new THREE.Vector3(), _on = new THREE.Vector3(), _op = new THREE.Vector3(), _ox = new THREE.Vector3();
export function orientHand(bm, side, fDir, palmDir, curl, palmSign = 1) {
  const hand = side === 'R' ? bm.rHand : bm.lHand, mid = side === 'R' ? bm.rFing : bm.lFing, f = bm.fingers[side];
  if (!hand || !mid || !f[1][0] || !f[4][0]) return;
  aimBone(hand, mid, fDir);
  hand.getWorldPosition(_oa); mid.getWorldPosition(_ob); const a = _ob.sub(_oa).normalize().clone();
  f[1][0].getWorldPosition(_oa); f[4][0].getWorldPosition(_ox); const across = _ox.sub(_oa).normalize();
  _on.crossVectors(a, across).multiplyScalar(palmSign).normalize();    // current palm normal
  _op.copy(palmDir).addScaledVector(a, -palmDir.dot(a)).normalize();                             // wanted, in the same plane
  let ang = Math.acos(THREE.MathUtils.clamp(_on.dot(_op), -1, 1));
  if (_ox.crossVectors(_on, _op).dot(a) < 0) ang = -ang;
  turnBone(hand, a, ang);
  // curl: rotate joints so finger tips move toward the palm
  const axis = new THREE.Vector3().crossVectors(a, _op).normalize();
  for (let i = 1; i <= 4; i++) for (let j = 0; j < 3; j++) turnBone(f[i][j], axis, curl * (j === 0 ? 0.85 : 1.05));
  if (f[0][1]) { turnBone(f[0][1], axis, curl * 0.3); turnBone(f[0][2], axis, curl * 0.45); }
}

// keep only triangles whose vertices belong to arm bones (for first-person arms)
export function armsOnly(mesh) {
  const g = mesh.geometry.clone();
  const sk = mesh.skeleton, si = g.attributes.skinIndex, sw = g.attributes.skinWeight;
  const armSet = new Set();
  sk.bones.forEach((b, i) => { if (/(Clavicle|UpperArm|Forearm|Hand|Finger)/.test(b.name)) armSet.add(i); });
  const upSet = new Set(); sk.bones.forEach((b, i) => { if (/(Clavicle|UpperArm)/.test(b.name)) upSet.add(i); });
  const keepV = new Uint8Array(si.count);
  for (let v = 0; v < si.count; v++) {
    let arm = 0, up = 0;
    for (let k = 0; k < 4; k++) { const bi = si.getComponent(v, k), w = sw.getComponent(v, k); if (armSet.has(bi)) arm += w; if (upSet.has(bi)) up += w; }
    keepV[v] = arm > 0.6 && up < 0.6 ? 1 : 0;
  }
  const idx = g.index.array, out = [];
  const groups = g.groups.length ? g.groups : [{ start: 0, count: idx.length, materialIndex: 0 }];
  const newGroups = [];
  for (const gr of groups) {
    const st = out.length;
    for (let i = gr.start; i < gr.start + gr.count; i += 3) if (keepV[idx[i]] && keepV[idx[i + 1]] && keepV[idx[i + 2]]) out.push(idx[i], idx[i + 1], idx[i + 2]);
    newGroups.push({ start: st, count: out.length - st, materialIndex: gr.materialIndex });
  }
  g.setIndex(out); g.clearGroups(); for (const gr of newGroups) g.addGroup(gr.start, gr.count, gr.materialIndex);
  return g;
}
