// Level 1 "Bibiheybət" layout, in three.js world coordinates (x = along the route, z = lateral, y = up).
// Props reference Blender objects in world.glb. rot is a quarter-turn count around Y (0..3).

const P = [];   // props: [type, x, z, rot, extra]
const add = (t, x, z, r = 0, e) => P.push({ t, x, z, r, e });

// ---- start: shelter ----
export const SAFEHOUSE = { x: -116, z: -10 };
add('SafeHouse', SAFEHOUSE.x, SAFEHOUSE.z, 0);
add('LampPost', -110, -4, 1);
add('CarWreck', -104, 1.5, 1);
add('Barrel', -112.5, -5.6); add('Barrel', -111.8, -6.2); add('Barrel', -112.2, -6.9);

// ---- oil field (pumpjacks both sides of road) ----
const pj = [[-98, -13, 0], [-86, 12, 2], [-74, -14, 0], [-62, 14, 2], [-50, -15, 1], [-34, 13, 0], [-96, 16, 2], [-80, -20, 0]];
for (const [x, z, r] of pj) add('Pumpjack', x, z, r);
// derricks mostly behind the fences on the slopes (visible landmarks with red lights)
for (const [x, z] of [[-105, -30], [-82, 32], [-58, -34], [-30, 36], [-5, -38], [30, 34], [60, -36], [-120, 30], [10, 30]]) add('Derrick', x, z);
// pipelines along the road sides
for (let x = -100; x <= -46; x += 6) add('Pipeline', x, -7.8, 0);
for (let x = -92; x <= -58; x += 6) add('Pipeline', x, 8.6, 0);
// wrecks and barrels on the road
add('CarWreck', -88, -1.5, 0); add('CarWreck', -71, 4.5, 1); add('CarWreck', -55, -4.5, 3); add('CarWreck', -20, -8.5, 0);
add('Barrier', -66, -1.5, 0); add('Barrier', -64.2, 0.4, 1); add('Barrier', -45, -6, 0);
for (const [x, z] of [[-95, 3], [-94.4, 3.7], [-78, -5.5], [-77.4, -5], [-78.3, -4.4], [-60, 6], [-42, 4], [-42.6, 4.6], [-28, -2]]) add('Barrel', x, z);
add('FireBarrel', -94.9, 4.6); add('FireBarrel', -59.4, 6.8); add('FireBarrel', -27.2, -1.2);
add('LampPost', -80, 5.5, 3); add('LampPost', -50, -9, 1); add('LampPost', -20, 2, 3);

// ---- tank farm / containers ----
add('OilTank', -30, -16); add('OilTank', -8, 17); add('OilTank', 4, -17);
add('Container', -18, 5, 1, 0); add('Container', -12, 7.5, 0, 1); add('Container', -12, -1, 0, 2);
add('Container', 0, 9, 1, 3); add('Container', 4, -5, 0, 0); add('Container', 8, 2, 1, 1); add('Container', -2, -10, 0, 2);
add('CarWreck', 10, -10, 1); add('Barrier', -5, 3, 1); add('Barrier', 12, 7, 0);
add('LampPost', 6, -1, 3); add('FireBarrel', -6, -6);

// ---- the gate at x = 20 (crescendo) ----
export const GATE = { x: 20, z: -4, width: 8, button: { x: 17, z: -11 }, openTime: 22 };
add('GatePosts', GATE.x, GATE.z, 1);
add('GateBox', GATE.button.x, GATE.button.z, 1);
add('LampPost', 16, -14, 1); add('LampPost', 24, 6, 3);
add('Container', 16, 12, 1, 3); add('Container', 24, 14, 0, 0);

// ---- yard toward the shore ----
const yard = [[34, -12, 0, 0], [34, -9.4, 0, 1], [40, 12, 1, 2], [48, -14, 0, 3], [54, 9, 1, 0], [62, -10, 1, 1], [66, 13, 0, 2], [74, -14, 0, 0], [80, 10, 1, 3]];
for (const [x, z, r, c] of yard) add('Container', x, z, r, c);
add('CarWreck', 38, 2, 1); add('CarWreck', 58, -2, 0); add('CarWreck', 70, 5, 1);
add('Barrier', 45, 4, 1); add('Barrier', 45, 7, 1); add('Barrier', 64, -4.5, 0); add('Barrier', 84, 3, 1); add('Barrier', 84, -3, 1);
for (const [x, z] of [[42, -4], [42.6, -4.5], [52, 6], [76, -5], [76.6, -5.6], [88, 6], [88.6, 6.6]]) add('Barrel', x, z);
add('FireBarrel', 50, -6); add('FireBarrel', 78, 6); add('FireBarrel', 90, -7);
add('LampPost', 36, -6, 1); add('LampPost', 60, 6, 3); add('LampPost', 86, -8, 1); add('LampPost', 92, 8, 3);

// ---- shore: seawall, pier, radio, boat ----
export const SHORE_X = 95;
export const PIER = { x0: 95, x1: 131, halfW: 1.75 };
export const RADIO = { x: 127.5, z: 0.9 };
export const BOAT_DOCK = { x: 134.5, z: 4.6 };
export const BOARD_ZONE = { x0: 129, x1: 131.2, z0: -1.8, z1: 1.8 };
add('Seawall', SHORE_X, 0);
add('Pier', SHORE_X, 0, 3);
add('Radio', RADIO.x, RADIO.z, 1);
add('LampPost', 110, 1.4, 0); add('LampPost', 128, -1.4, 2);

// ---- fence line across the corridor at the gate ----
for (let z = -21; z <= GATE.z - GATE.width / 2 - 1.5; z += 3) add('Fence', GATE.x, z, 1);
for (let z = GATE.z + GATE.width / 2 + 1.5; z <= 21.5; z += 3) add('Fence', GATE.x, z, 1);
// ---- corridor fences ----
for (let x = -125; x <= 92; x += 3) { add('Fence', x, -22.5, 0); add('Fence', x, 22.5, 0); }

export const PROPS = P;

// ---- pickups ----
export const PICKUPS = [
  { id: 'w1', kind: 'smg', x: -118.2, z: -11.7, y: 0.95 },
  { id: 'w2', kind: 'shotgun', x: -116.8, z: -11.7, y: 0.95 },
  { id: 'a1', kind: 'ammo', x: -115.4, z: -11.6, y: 0.95 },
  { id: 'm1', kind: 'medkit', x: -119.5, z: -9.0, y: 0.05 }, { id: 'm2', kind: 'medkit', x: -119.5, z: -9.6, y: 0.05 },
  { id: 'm3', kind: 'medkit', x: -119.5, z: -10.2, y: 0.05 }, { id: 'm4', kind: 'medkit', x: -119.5, z: -10.8, y: 0.05 },
  { id: 'a2', kind: 'ammo', x: 14, z: -12, y: 0.0 },
  { id: 'w3', kind: 'shotgun', x: 13, z: -13, y: 0.0 },
  { id: 'a3', kind: 'ammo', x: 92, z: -2, y: 0.0 },
  { id: 'm5', kind: 'medkit', x: 92, z: 0, y: 0.0 }, { id: 'm6', kind: 'medkit', x: 92, z: 1, y: 0.0 },
  { id: 'w4', kind: 'smg', x: 92, z: 2, y: 0.0 },
  { id: 'w5', kind: 'hunting', x: -114.9, z: -11.4, y: 0.0 },
  { id: 'w6', kind: 'scar', x: 14.2, z: -13.2, y: 0.0 },
  { id: 'w7', kind: 'sniper', x: 93.3, z: 2.2, y: 0.0 },
];

// spawn positions inside the shelter
export const SPAWNS = [[-117.5, -9], [-116, -9.2], [-114.5, -9], [-116, -8]];

// route (for the director's progress and bots): polyline of [x, z]
export const ROUTE = [[-116, -7], [-116, -4], [-100, 1], [-70, 3], [-40, -3], [-10, -4], [10, -4], [GATE.x - 3, GATE.z], [GATE.x + 4, GATE.z], [50, 1], [75, 1], [93, 0], [110, 0], [128, 0]];

// bounds of walkable area for nav grid
export const BOUNDS = { x0: -130, x1: 134, z0: -26, z1: 26 };

// colliders per prop type (local, before rotation): boxes {x,z,hx,hz,h} or circles {x,z,r,h}
export const SHAPES = {
  Barrel: [{ x: 0, z: 0, r: 0.32, h: 0.9 }],
  FireBarrel: [{ x: 0, z: 0, r: 0.32, h: 0.9 }],
  Container: [{ x: 0, z: 0, hx: 3.05, hz: 1.24, h: 2.6 }],
  CarWreck: [{ x: 0, z: 0, hx: 0.88, hz: 2.2, h: 1.45 }],
  Barrier: [{ x: 0, z: 0, hx: 1.5, hz: 0.3, h: 0.82 }],
  Pipeline: [{ x: 0, z: 0, hx: 3.0, hz: 0.5, h: 1.5 }],
  OilTank: [{ x: 0, z: 0, r: 6.1, h: 9 }],
  Pumpjack: [{ x: 0, z: -0.6, hx: 1.2, hz: 4.6, h: 2.5 }],
  Derrick: [{ x: 0, z: 0, hx: 3, hz: 3, h: 22 }],
  LampPost: [{ x: 0, z: 0, r: 0.25, h: 8 }],
  GateBox: [{ x: 0, z: 0, hx: 0.3, hz: 0.2, h: 1.6 }],
  GatePosts: [{ x: -4.3, z: 0, hx: 0.2, hz: 0.2, h: 3.2 }, { x: 4.3, z: 0, hx: 0.2, hz: 0.2, h: 3.2 }],
  Radio: [{ x: 0, z: 0, hx: 0.6, hz: 0.3, h: 1.0 }],
  SafeHouse: [
    { x: 0, z: -2.5, hx: 3.6, hz: 0.12, h: 3 }, { x: -3.5, z: 0, hx: 0.12, hz: 2.6, h: 3 }, { x: 3.5, z: 0, hx: 0.12, hz: 2.6, h: 3 },
    { x: -2.0, z: 2.5, hx: 1.5, hz: 0.12, h: 3 }, { x: 2.2, z: 2.5, hx: 1.3, hz: 0.12, h: 3 },
    { x: -1.8, z: -1.6, hx: 1.2, hz: 0.5, h: 0.9 }, { x: -3.2, z: 0.5, hx: 0.25, hz: 1.0, h: 2.4 },
  ],
};

// static walls that are not props: corridor edges, water, gate fence line, level ends
export const WALLS = [
  { x: -17, z: -23.5, hx: 112, hz: 1, h: 5 }, { x: -17, z: 23.5, hx: 112, hz: 1, h: 5 },
  { x: -127, z: 0, hx: 1, hz: 24, h: 5 },
  // water (everything past the seawall except the pier deck)
  { x: 160, z: -40, hx: 64, hz: 40 - PIER.halfW, h: 5 }, { x: 160, z: 40, hx: 64, hz: 40 - PIER.halfW, h: 5 },
  { x: 132.2, z: 0, hx: 0.3, hz: 2, h: 1.2 },
  // fence line across the corridor at the gate, leaving the gate opening
  { x: GATE.x, z: (-22.5 + (GATE.z - GATE.width / 2)) / 2, hx: 0.15, hz: ((GATE.z - GATE.width / 2) + 22.5) / 2, h: 3 },
  { x: GATE.x, z: ((GATE.z + GATE.width / 2) + 22.5) / 2, hx: 0.15, hz: (22.5 - (GATE.z + GATE.width / 2)) / 2, h: 3 },
];

export function rotXZ(x, z, r) {
  switch (((r % 4) + 4) % 4) {
    case 0: return [x, z];
    case 1: return [z, -x];
    case 2: return [-x, -z];
    default: return [-z, x];
  }
}

export function buildColliders() {
  const out = [];
  for (const p of PROPS) {
    const shapes = SHAPES[p.t]; if (!shapes) continue;
    for (const s of shapes) {
      const [ox, oz] = rotXZ(s.x, s.z, p.r);
      if (s.r !== undefined) out.push({ type: 'c', x: p.x + ox, z: p.z + oz, r: s.r, h: s.h });
      else {
        const sw = (p.r % 2) === 1;
        out.push({ type: 'b', x: p.x + ox, z: p.z + oz, hx: sw ? s.hz : s.hx, hz: sw ? s.hx : s.hz, h: s.h });
      }
    }
  }
  for (const w of WALLS) out.push({ type: 'b', ...w });
  return out;
}
