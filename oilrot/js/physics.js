// Simple 2.5D collision world: boxes and circles on XZ with a height; spatial hash for queries.
export class CollisionWorld {
  constructor(colliders, cell = 8) {
    this.cell = cell;
    this.all = [];
    this.grid = new Map();
    this.dynamic = new Map();
    for (const c of colliders) this.add(c);
  }
  key(ix, iz) { return ix * 73856093 ^ iz * 19349663; }
  bounds(c) {
    if (c.type === 'c') return [c.x - c.r, c.z - c.r, c.x + c.r, c.z + c.r];
    return [c.x - c.hx, c.z - c.hz, c.x + c.hx, c.z + c.hz];
  }
  add(c) {
    c.y0 = c.y0 || 0;
    this.all.push(c);
    const [x0, z0, x1, z1] = this.bounds(c);
    for (let ix = Math.floor(x0 / this.cell); ix <= Math.floor(x1 / this.cell); ix++)
      for (let iz = Math.floor(z0 / this.cell); iz <= Math.floor(z1 / this.cell); iz++) {
        const k = this.key(ix, iz);
        if (!this.grid.has(k)) this.grid.set(k, []);
        this.grid.get(k).push(c);
      }
  }
  // dynamic colliders (door, gate) are checked always; set enabled/position directly
  setDynamic(name, c) { if (c) { c.y0 = c.y0 || 0; this.dynamic.set(name, c); } else this.dynamic.delete(name); }
  near(x, z, r) {
    const out = new Set();
    for (let ix = Math.floor((x - r) / this.cell); ix <= Math.floor((x + r) / this.cell); ix++)
      for (let iz = Math.floor((z - r) / this.cell); iz <= Math.floor((z + r) / this.cell); iz++) {
        const l = this.grid.get(this.key(ix, iz)); if (l) for (const c of l) out.add(c);
      }
    for (const c of this.dynamic.values()) if (!c.off) out.add(c);
    return out;
  }
  // push a circle (x,z,r) at feet height y out of colliders taller than y+step. returns [x,z]
  collide(x, z, r, y = 0, step = 0.35) {
    for (let iter = 0; iter < 3; iter++) {
      let moved = false;
      for (const c of this.near(x, z, r + 1)) {
        if (c.h <= y + step || c.y0 > y + 1.7) continue;
        if (c.type === 'c') {
          const dx = x - c.x, dz = z - c.z, d = Math.hypot(dx, dz), m = c.r + r;
          if (d < m && d > 1e-6) { x = c.x + dx / d * m; z = c.z + dz / d * m; moved = true; }
        } else {
          const cx = Math.max(c.x - c.hx, Math.min(x, c.x + c.hx));
          const cz = Math.max(c.z - c.hz, Math.min(z, c.z + c.hz));
          let dx = x - cx, dz = z - cz; const d2 = dx * dx + dz * dz;
          if (d2 < r * r) {
            if (d2 > 1e-10) { const d = Math.sqrt(d2); x = cx + dx / d * r; z = cz + dz / d * r; }
            else { // centre inside box: push out along smallest axis
              const px = c.hx - Math.abs(x - c.x), pz = c.hz - Math.abs(z - c.z);
              if (px < pz) x = c.x + Math.sign(x - c.x || 1) * (c.hx + r); else z = c.z + Math.sign(z - c.z || 1) * (c.hz + r);
            }
            moved = true;
          }
        }
      }
      if (!moved) break;
    }
    return [x, z];
  }
  // highest collider top under (x,z) that is at or below y+step (to stand on barriers, barrels)
  ground(x, z, y, r = 0.2, step = 0.45) {
    let g = 0;
    for (const c of this.near(x, z, r)) {
      if (c.h > y + step || c.h > 1.6) continue;
      let inside;
      if (c.type === 'c') inside = Math.hypot(x - c.x, z - c.z) < c.r + r * 0.5;
      else inside = Math.abs(x - c.x) < c.hx + r * 0.5 && Math.abs(z - c.z) < c.hz + r * 0.5;
      if (inside && c.h > g) g = c.h;
    }
    return g;
  }
  // ray vs colliders (3D: treat each as prism from y0 to h). returns distance or Infinity, and normal
  raycast(ox, oy, oz, dx, dy, dz, maxD) {
    let best = maxD, nrm = null;
    // march through grid cells along the ray (coarse): gather candidates along the segment
    const steps = Math.ceil(maxD / (this.cell * 0.5));
    const seen = new Set();
    for (let i = 0; i <= steps; i++) {
      const t = (i / steps) * maxD;
      const px = ox + dx * t, pz = oz + dz * t;
      for (const c of this.near(px, pz, this.cell * 0.5)) {
        if (seen.has(c)) continue; seen.add(c);
        const hit = c.type === 'c' ? rayCyl(ox, oy, oz, dx, dy, dz, c) : rayBox(ox, oy, oz, dx, dy, dz, c);
        if (hit && hit.t < best) { best = hit.t; nrm = hit.n; }
      }
    }
    // ground plane
    if (dy < -1e-4) { const t = -oy / dy; if (t > 0 && t < best) { best = t; nrm = [0, 1, 0]; } }
    return { t: best, n: nrm };
  }
  los(ax, ay, az, bx, by, bz) {
    const dx = bx - ax, dy = by - ay, dz = bz - az, d = Math.hypot(dx, dy, dz);
    if (d < 1e-4) return true;
    const h = this.raycast(ax, ay, az, dx / d, dy / d, dz / d, d);
    return h.t >= d - 0.05;
  }
}

function rayBox(ox, oy, oz, dx, dy, dz, c) {
  const mn = [c.x - c.hx, c.y0, c.z - c.hz], mx = [c.x + c.hx, c.h, c.z + c.hz];
  const o = [ox, oy, oz], d = [dx, dy, dz];
  let t0 = -Infinity, t1 = Infinity, ax = -1, sgn = 0;
  for (let i = 0; i < 3; i++) {
    if (Math.abs(d[i]) < 1e-9) { if (o[i] < mn[i] || o[i] > mx[i]) return null; continue; }
    let a = (mn[i] - o[i]) / d[i], b = (mx[i] - o[i]) / d[i], s = -1;
    if (a > b) { const tmp = a; a = b; b = tmp; s = 1; }
    if (a > t0) { t0 = a; ax = i; sgn = s; }
    if (b < t1) t1 = b;
    if (t0 > t1) return null;
  }
  if (t1 < 0) return null;
  if (t0 < 0) return null; // inside
  const n = [0, 0, 0]; n[ax] = sgn;
  return { t: t0, n };
}

function rayCyl(ox, oy, oz, dx, dy, dz, c) {
  const fx = ox - c.x, fz = oz - c.z;
  const a = dx * dx + dz * dz; if (a < 1e-9) return null;
  const b = 2 * (fx * dx + fz * dz), cc = fx * fx + fz * fz - c.r * c.r;
  const disc = b * b - 4 * a * cc; if (disc < 0) return null;
  const t = (-b - Math.sqrt(disc)) / (2 * a);
  if (t < 0) return null;
  const y = oy + dy * t; if (y < c.y0 || y > c.h) return null;
  const nx = (fx + dx * t) / c.r, nz = (fz + dz * t) / c.r;
  return { t, n: [nx, 0, nz] };
}

// ray vs sphere helper (zombie hit boxes)
export function raySphere(ox, oy, oz, dx, dy, dz, cx, cy, cz, r) {
  const fx = ox - cx, fy = oy - cy, fz = oz - cz;
  const b = fx * dx + fy * dy + fz * dz, c = fx * fx + fy * fy + fz * fz - r * r;
  const disc = b * b - c; if (disc < 0) return -1;
  const t = -b - Math.sqrt(disc);
  return t > 0 ? t : -1;
}

// Flow field over a grid: BFS distance from target cells; agents step toward lower distance.
export class FlowField {
  constructor(world, bounds, cell = 1) {
    this.b = bounds; this.cell = cell;
    this.w = Math.ceil((bounds.x1 - bounds.x0) / cell); this.h = Math.ceil((bounds.z1 - bounds.z0) / cell);
    this.block = new Uint8Array(this.w * this.h);
    this.world = world;
    this.rebuildBlock();
    this.dist = new Float32Array(this.w * this.h).fill(1e9);
    this.queue = new Int32Array(this.w * this.h * 2);
  }
  rebuildBlock() {
    const { w, h, b, cell } = this;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const x = b.x0 + (i + 0.5) * cell, z = b.z0 + (j + 0.5) * cell;
      let bl = 0;
      for (const c of this.world.near(x, z, 1)) {
        if (c.h < 0.5) continue;
        if (c.type === 'c') { if (Math.hypot(x - c.x, z - c.z) < c.r + 0.25) { bl = 1; break; } }
        else if (Math.abs(x - c.x) < c.hx + 0.25 && Math.abs(z - c.z) < c.hz + 0.25) { bl = 1; break; }
      }
      this.block[j * w + i] = bl;
    }
  }
  idx(x, z) {
    const i = Math.floor((x - this.b.x0) / this.cell), j = Math.floor((z - this.b.z0) / this.cell);
    if (i < 0 || j < 0 || i >= this.w || j >= this.h) return -1;
    return j * this.w + i;
  }
  compute(targets, maxDist = 90) {
    const { w, h, dist, block, queue } = this;
    dist.fill(1e9);
    let qh = 0, qt = 0;
    for (const [x, z] of targets) { const k = this.idx(x, z); if (k >= 0) { dist[k] = 0; queue[qt++] = k; } }
    const D = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];
    // Dijkstra-lite: BFS with relaxation (good enough on uniform grid)
    while (qh < qt) {
      const k = queue[qh++]; const i = k % w, j = (k / w) | 0; const d0 = dist[k];
      if (d0 > maxDist) continue;
      for (const [di, dj, c] of D) {
        const ni = i + di, nj = j + dj; if (ni < 0 || nj < 0 || ni >= w || nj >= h) continue;
        const nk = nj * w + ni; if (block[nk]) continue;
        if (di && dj && (block[j * w + ni] || block[nj * w + i])) continue;
        const nd = d0 + c; if (nd < dist[nk] - 0.01) { dist[nk] = nd; if (qt < queue.length) queue[qt++] = nk; }
      }
      if (qh > queue.length - 16) break;
    }
  }
  // direction toward decreasing distance from world position
  dir(x, z) {
    const k = this.idx(x, z); if (k < 0) return null;
    const { w, h, dist } = this; const i = k % w, j = (k / w) | 0;
    let best = dist[k], bx = 0, bz = 0;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      if (!di && !dj) continue; const ni = i + di, nj = j + dj; if (ni < 0 || nj < 0 || ni >= w || nj >= h) continue;
      const d = dist[nj * w + ni]; if (d < best) { best = d; bx = di; bz = dj; }
    }
    if (!bx && !bz) return null;
    const l = Math.hypot(bx, bz); return [bx / l, bz / l, dist[k]];
  }
  distAt(x, z) { const k = this.idx(x, z); return k < 0 ? 1e9 : this.dist[k]; }
  walkable(x, z) { const k = this.idx(x, z); return k >= 0 && !this.block[k]; }
}
