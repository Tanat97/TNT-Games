// Host-authoritative simulation: zombies, director, bots, level events. No rendering here.
import { TICK, SNAP_EVERY, ZOMBIES, PLAYER, SURVIVORS, WEAPONS } from './config.js?v=3';
import { CollisionWorld, FlowField, raySphere } from './physics.js?v=3';
import { buildColliders, BOUNDS, SPAWNS, ROUTE, PICKUPS, GATE, RADIO, BOARD_ZONE, BOAT_DOCK, SAFEHOUSE, PIER } from './level.js?v=3';

const ZT = ['rotter', 'tarred', 'tanker'];
const rnd = (a, b) => a + Math.random() * (b - a);
const dist2 = (a, b) => (a.x - b.x) ** 2 + (a.z - b.z) ** 2;

export class HostSim {
  constructor(send) {
    this.send = send;                  // send(peerId|null, msg)  null = broadcast
    this.world = new CollisionWorld(buildColliders());
    this.doorCollider = { type: 'b', x: SAFEHOUSE.x + 0.2, z: SAFEHOUSE.z + 2.5, hx: 0.72, hz: 0.12, h: 2.2 };
    this.world.setDynamic('door', this.doorCollider);
    this.gateCollider = { type: 'b', x: GATE.x, z: GATE.z, hx: 0.2, hz: GATE.width / 2, h: 3 };
    this.world.setDynamic('gate', this.gateCollider);
    this.flow = new FlowField(this.world, BOUNDS, 1);
    this.botFlow = new FlowField(this.world, BOUNDS, 1);
    this.flow.block = this.botFlow.block; // share obstacle map
    this.players = new Map();
    this.zombies = new Map();
    this.zid = 1; this.tick = 0; this.time = 0;
    this.events = [];
    this.pickups = new Map(PICKUPS.map(p => [p.id, { ...p, taken: false }]));
    this.state = 'lobby';
    this.lv = { door: false, gate: 'closed', gateT: 0, finale: false, finT: 0, boat: 0, boatX: 220, won: false, lost: false, objective: 'obj_door', kills: 0 };
    this.dir = { nextMob: 70, nextTanker: 50, nextTarred: 140, ambientCap: 22, spawnedUpTo: -130, wave: 0 };
    this.zhash = new Map();
  }

  // ---------- players ----------
  addPlayer(id, name, human = true, char = -1) {
    const used = new Set([...this.players.values()].map(p => p.char));
    if (char < 0 || used.has(char)) char = [0, 1, 2, 3].find(c => !used.has(c)) ?? 0;
    const sp = SPAWNS[this.players.size % SPAWNS.length];
    const p = { id, name, human, char, x: sp[0], y: 0, z: sp[1], yaw: Math.PI, pitch: 0, hp: PLAYER.hp, st: 'alive', downHp: 0,
      wpn: 'pistol', anim: 0, flash: 1, medkits: human ? 0 : 1, kills: 0, lastShot: 0, reviveT: 0, healT: 0, botT: 0, inZone: false };
    this.players.set(id, p);
    return p;
  }
  removePlayer(id) {
    const p = this.players.get(id); if (!p) return;
    this.players.delete(id);
    if (this.state === 'playing' && p.human) this.fillBots();
  }
  fillBots() {
    const humans = [...this.players.values()].filter(p => p.human);
    const bots = [...this.players.values()].filter(p => !p.human);
    let need = 4 - humans.length - bots.length;
    let n = 0;
    while (need-- > 0) { const id = 'bot' + (++n) + '_' + Math.floor(Math.random() * 1e4); const b = this.addPlayer(id, 'BOT', false); b.name = SURVIVORS[b.char].name; }
  }
  lobbyInfo() {
    return [...this.players.values()].map(p => ({ id: p.id, name: p.name, char: p.char, human: p.human }));
  }
  start() {
    // place players at spawns
    let i = 0;
    for (const p of this.players.values()) { const s = SPAWNS[i++ % 4]; p.x = s[0]; p.z = s[1]; }
    this.fillBots();
    i = 0; for (const p of this.players.values()) { const s = SPAWNS[i++ % 4]; p.x = s[0]; p.z = s[1]; p.yaw = Math.PI; }
    this.state = 'playing';
    this.populateAmbient(-112, -60, 14);
    this.broadcastFull();
  }
  broadcastFull() {
    this.send(null, { t: 'start', players: this.lobbyInfo(), pickups: [...this.pickups.values()].filter(p => p.taken).map(p => p.id), lv: this.lv });
  }

  // ---------- messages from clients ----------
  onMessage(id, m) {
    const p = this.players.get(id);
    if (!p) return;
    switch (m.t) {
      case 'in': if (p.st !== 'dead') { p.x = m.p[0]; p.y = m.p[1]; p.z = m.p[2]; p.yaw = m.yaw; p.pitch = m.pitch; p.anim = m.anim; p.wpn = m.w; p.flash = m.f; } break;
      case 'shot':
        this.events.push({ k: 'shot', id, w: m.w, o: m.o, e: m.e });
        this.noise(m.o[0], m.o[2], 26);
        for (const [zid, dmg, part] of m.hits || []) this.damageZombie(zid, dmg, part, p, m.o);
        break;
      case 'shove': this.shove(p); break;
      case 'comm': {
        if (!/^(ping|item|here|help|zombie|ammo|medkit|wait|go|thanks|down)$/.test(m.k) || this.time - (p.commT ?? -9) < 0.5) break;
        p.commT = this.time;
        const e = { k: 'comm', id, c: m.k };
        if (Array.isArray(m.p) && m.p.length === 3 && m.p.every(Number.isFinite)) e.p = m.p.map(v => Math.round(v * 100) / 100);
        this.events.push(e); break;
      }
      case 'use': this.use(p, m.what, m.id); break;
      case 'heal': if (p.st === 'alive' && p.medkits > 0 || m.self) { p.hp = Math.max(p.hp, 80); this.events.push({ k: 'healed', id }); } break;
      case 'medkits': p.medkits = m.n; break;
      case 'revive': { const t = this.players.get(m.target); if (t && t.st === 'down' && dist2(t, p) < 6) this.revive(t); break; }
      case 'char': if (this.state === 'lobby') { const used = [...this.players.values()].some(o => o !== p && o.char === m.c); if (!used) p.char = m.c; this.send(null, { t: 'lobby', players: this.lobbyInfo() }); } break;
    }
  }
  use(p, what, id) {
    if (p.st !== 'alive') return;
    if (what === 'door' && !this.lv.door && Math.hypot(p.x - (SAFEHOUSE.x + 0.2), p.z - (SAFEHOUSE.z + 2.5)) < 3) {
      this.lv.door = true; this.doorCollider.off = true; this.lv.objective = 'obj_road';
      this.events.push({ k: 'door' }); this.dir.nextMob = 45;
    } else if (what === 'gate' && this.lv.gate === 'closed' && Math.hypot(p.x - GATE.button.x, p.z - GATE.button.z) < 2.6) {
      this.lv.gate = 'opening'; this.lv.gateT = 0; this.lv.objective = 'obj_gate_open';
      this.events.push({ k: 'gate' }, { k: 'msg', key: 'horde' });
      this.dir.wave = 0;
    } else if (what === 'radio' && !this.lv.finale && Math.hypot(p.x - RADIO.x, p.z - RADIO.z) < 2.6) {
      this.lv.finale = true; this.lv.finT = 0; this.lv.objective = 'obj_hold';
      this.events.push({ k: 'radio' }, { k: 'msg', key: 'horde' });
      this.dir.wave = 0;
    } else if (what === 'pickup') {
      const it = this.pickups.get(id);
      if (!it || Math.hypot(p.x - it.x, p.z - it.z) > 2.6) return;
      if (it.kind === 'medkit') { if (it.taken) return; it.taken = true; p.medkits = 1; }
      // weapons and ammo piles are infinite
      this.events.push({ k: 'give', id: p.id, item: it.kind, pid: it.id, taken: it.taken });
    }
  }

  // ---------- combat ----------
  damageZombie(zid, dmg, part, by, from) {
    const z = this.zombies.get(zid); if (!z || z.dead) return;
    const def = ZOMBIES[z.type];
    let m = part === 1 ? def.head : 1;
    if (z.type === 'tarred' && part !== 2) {   // part 2 = cracks/back
      // armor in front: compare shot direction to facing
      const fx = Math.sin(z.yaw), fz = Math.cos(z.yaw);
      const sx = z.x - from[0], sz = z.z - from[2], l = Math.hypot(sx, sz) || 1;
      const front = (sx / l) * fx + (sz / l) * fz < -0.2;
      if (front && part !== 1) m *= def.frontArmor;
    }
    z.hp -= dmg * m;
    if (z.state === 'idle') this.aggro(z);
    if (z.type === 'rotter' && dmg >= 15 && Math.random() < 0.25) z.stagger = 0.35;
    if (z.hp <= 0) this.killZombie(z, by);
  }
  killZombie(z, by) {
    if (z.dead) return;
    z.dead = true; z.deadT = 0; z.anim = 4; z.hp = 0;
    this.lv.kills++;
    if (by) by.kills = (by.kills || 0) + 1;
    this.events.push({ k: 'zdie', id: z.id, t: z.type });
    if (z.type === 'tanker') this.explode(z.x, 1.0, z.z, ZOMBIES.tanker.blast, by);
  }
  explode(x, y, z, r, by) {
    this.events.push({ k: 'boom', p: [x, y, z] });
    for (const o of this.zombies.values()) {
      if (o.dead) continue;
      const d = Math.hypot(o.x - x, o.z - z);
      if (d < r) { const f = 1 - d / r; this.damageZombie(o.id, 260 * f + 40, 0, by, [x, y, z]); o.kx = (o.x - x) / (d || 1) * 9 * f; o.kz = (o.z - z) / (d || 1) * 9 * f; o.stagger = 0.8; }
    }
    for (const p of this.players.values()) {
      if (p.st === 'dead') continue;
      const d = Math.hypot(p.x - x, p.z - z);
      if (d < r) { this.hurt(p, 30 * (1 - d / r) + 6); this.events.push({ k: 'knock', id: p.id, v: [(p.x - x) / (d || 1) * 7, 4, (p.z - z) / (d || 1) * 7] }); }
    }
    this.noise(x, z, 40);
  }
  shove(p) {
    const fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw);
    for (const z of this.zombies.values()) {
      if (z.dead) continue;
      const dx = z.x - p.x, dz = z.z - p.z, d = Math.hypot(dx, dz);
      if (d > 2.3 || d < 0.01) continue;
      if ((dx * fx + dz * fz) / d < 0.45) continue;
      if (z.type === 'tarred') continue;
      z.stagger = 0.9; z.kx = dx / d * 6; z.kz = dz / d * 6; z.atkT = 0;
      this.damageZombie(z.id, 8, 0, p, [p.x, 1.4, p.z]);
    }
    this.events.push({ k: 'shove', id: p.id });
  }
  hurt(p, dmg) {
    if (p.st === 'alive') {
      p.hp -= dmg;
      if (p.hp <= 0) { p.hp = 0; p.st = 'down'; p.downHp = PLAYER.downHp; this.events.push({ k: 'down', id: p.id }, { k: 'comm', id: p.id, c: 'down', p: [Math.round(p.x * 100) / 100, 0.6, Math.round(p.z * 100) / 100] }); p.commT = this.time; }
    } else if (p.st === 'down') {
      p.downHp -= dmg * 2;
      if (p.downHp <= 0) { p.st = 'dead'; this.events.push({ k: 'dead', id: p.id }); }
    }
  }
  revive(t) { t.st = 'alive'; t.hp = 30; t.downHp = 0; this.events.push({ k: 'revived', id: t.id }); }
  noise(x, z, r) {
    for (const zz of this.zombies.values()) if (!zz.dead && zz.state === 'idle' && Math.hypot(zz.x - x, zz.z - z) < r) this.aggro(zz);
  }
  aggro(z) { z.state = 'chase'; z.groan = true; }

  // ---------- spawning ----------
  spawnZombie(type, x, z, state = 'chase') {
    const def = ZOMBIES[type];
    const zz = { id: this.zid++, type, x, z, y: 0, yaw: Math.random() * 6.28, hp: def.hp, state, speed: rnd(...def.speed), scale: rnd(...def.scale),
      atkT: 0, anim: state === 'idle' ? 0 : 2, stagger: 0, kx: 0, kz: 0, dead: false, deadT: 0, fuse: -1, wanderT: rnd(1, 5), wx: 0, wz: 0, var: Math.floor(Math.random() * 4) };
    this.zombies.set(zz.id, zz);
    if (type !== 'rotter') this.events.push({ k: 'msg', key: type });
    return zz;
  }
  alivePlayers() { return [...this.players.values()].filter(p => p.st !== 'dead'); }
  humanPlayers() { return [...this.players.values()].filter(p => p.human); }
  // find an out-of-sight walkable point at a path distance between dmin and dmax from the team
  findSpawn(dmin, dmax, ahead = true, tries = 60) {
    const team = this.alivePlayers(); if (!team.length) return null;
    const cx = team.reduce((s, p) => s + p.x, 0) / team.length;
    for (let i = 0; i < tries; i++) {
      const a = Math.random() * Math.PI * 2, r = rnd(dmin, dmax);
      let x = cx + (ahead && Math.random() < 0.7 ? Math.abs(Math.cos(a)) : Math.cos(a)) * r;
      const z = rnd(BOUNDS.z0 + 3, BOUNDS.z1 - 3);
      if (x < -122) x = -122 + Math.random() * 10;
      if (x > PIER.x0 - 2 && Math.abs(z) > 1.2) continue;
      if (!this.flow.walkable(x, z)) continue;
      const pd = this.flow.distAt(x, z);
      if (pd < dmin * 0.7 || pd > dmax * 1.6) continue;
      let seen = false;
      for (const p of team) {
        const d = Math.hypot(p.x - x, p.z - z);
        if (d < dmin * 0.6) { seen = true; break; }
        if (d < 55 && this.world.los(p.x, p.y + 1.6, p.z, x, 1.4, z)) { seen = true; break; }
      }
      if (inSafeHouse(x, z)) continue;
      if (!seen) return [x, z];
    }
    return null;
  }
  populateAmbient(x0, x1, n) {
    for (let i = 0; i < n; i++) {
      for (let k = 0; k < 20; k++) {
        const x = rnd(x0, x1), z = rnd(-20, 20);
        if (this.flow.walkable(x, z) && !inSafeHouse(x, z) && Math.hypot(x - SAFEHOUSE.x, z - SAFEHOUSE.z) > 14) { this.spawnZombie('rotter', x, z, 'idle'); break; }
      }
    }
  }
  mob(n, type = 'rotter') {
    let c = 0;
    for (let i = 0; i < n; i++) {
      if (this.zombies.size >= 72) break;
      const s = this.findSpawn(20, 48);
      if (s) { this.spawnZombie(type, s[0] + rnd(-1, 1), s[1] + rnd(-1, 1)); c++; }
    }
    return c;
  }

  // ---------- main tick ----------
  step() {
    if (this.state !== 'playing') return;
    const dt = TICK;
    this.time += dt; this.tick++;
    const team = this.alivePlayers();
    // flow fields (zombies -> players, bots -> leader)
    if (this.tick % 10 === 0) {
      this.flow.compute(team.filter(p => p.st !== 'dead').map(p => [p.x, p.z]), 110);
      const leader = this.leader();
      if (leader) this.botFlow.compute([[leader.x, leader.z]], 110);
    }
    this.director(dt);
    this.updateZombies(dt);
    this.updateBots(dt);
    this.updatePlayers(dt);
    this.updateLevel(dt);
    if (this.tick % SNAP_EVERY === 0) this.snapshot();
  }
  leader() {
    const h = this.humanPlayers().filter(p => p.st === 'alive');
    if (h.length) return h.reduce((a, b) => (routeProgress(a) > routeProgress(b) ? a : b));
    return this.alivePlayers()[0];
  }
  director(dt) {
    const d = this.dir, lv = this.lv;
    if (!lv.door) return;
    const team = this.alivePlayers(); if (!team.length) return;
    const front = Math.max(...team.map(p => p.x));
    // ambient population ahead of the team
    if (front + 70 > d.spawnedUpTo && d.spawnedUpTo < 92) {
      const x0 = Math.max(d.spawnedUpTo, front + 35), x1 = Math.min(x0 + 30, 92);
      if (x1 > x0) this.populateAmbient(x0, x1, 7);
      d.spawnedUpTo = x0 + 30;
    }
    // despawn far behind idle zombies
    for (const z of this.zombies.values()) if (!z.dead && z.x < front - 70 && z.state === 'idle') this.zombies.delete(z.id);
    if (lv.gate === 'opening') {
      d.waveT = (d.waveT ?? 0) - dt;
      if (d.waveT <= 0) { d.waveT = 4.5; this.mob(11); d.wave++; if (d.wave === 2) this.mob(1, 'tanker'); }
      return;
    }
    if (lv.finale && !lv.won) {
      const t = lv.finT;
      d.waveT = (d.waveT ?? 0) - dt;
      if (d.waveT <= 0) { d.waveT = t < 30 ? 6.5 : 5.5; this.mob(t < 30 ? 12 : 15); d.wave++; }
      if (Math.abs(t - 45) < dt || Math.abs(t - 105) < dt) this.mob(1, 'tarred');
      if (Math.floor(t / 33) !== Math.floor((t - dt) / 33)) this.mob(1, 'tanker');
      return;
    }
    d.nextMob -= dt; d.nextTanker -= dt; d.nextTarred -= dt;
    if (d.nextMob <= 0) { d.nextMob = rnd(45, 70); this.mob(Math.floor(rnd(18, 26))); this.events.push({ k: 'msg', key: 'horde' }); }
    if (d.nextTanker <= 0) { d.nextTanker = rnd(45, 70); this.mob(1, 'tanker'); }
    const tarredAlive = [...this.zombies.values()].some(z => z.type === 'tarred' && !z.dead);
    if (d.nextTarred <= 0 && front > -80 && !tarredAlive) { d.nextTarred = rnd(110, 150); this.mob(1, 'tarred'); }
    // trickle
    if (this.tick % 75 === 0 && this.zombies.size < 34) this.mob(3);
  }
  updateZombies(dt) {
    const team = this.alivePlayers();
    // spatial hash for separation
    const H = this.zhash; H.clear();
    for (const z of this.zombies.values()) { if (z.dead) continue; const k = (Math.floor(z.x / 2) * 1000 + Math.floor(z.z / 2)); if (!H.has(k)) H.set(k, []); H.get(k).push(z); }
    for (const z of this.zombies.values()) {
      if (z.dead) { z.deadT += dt; if (z.deadT > 7) this.zombies.delete(z.id); continue; }
      const def = ZOMBIES[z.type];
      // knockback
      if (z.kx || z.kz) { z.x += z.kx * dt; z.z += z.kz * dt; z.kx *= Math.exp(-6 * dt); z.kz *= Math.exp(-6 * dt); if (Math.abs(z.kx) + Math.abs(z.kz) < 0.05) z.kx = z.kz = 0; }
      if (z.stagger > 0) { z.stagger -= dt; z.anim = 5; [z.x, z.z] = this.world.collide(z.x, z.z, def.radius, 0); continue; }
      // find target
      let tgt = null, td = 1e9;
      for (const p of team) { const d = Math.hypot(p.x - z.x, p.z - z.z); if (d < td) { td = d; tgt = p; } }
      if (z.state === 'idle') {
        if (tgt && td < 14 && (td < 5 || this.world.los(z.x, 1.6, z.z, tgt.x, tgt.y + 1.6, tgt.z))) this.aggro(z);
        // wander
        z.wanderT -= dt;
        if (z.wanderT <= 0) { z.wanderT = rnd(2, 7); const a = Math.random() * 6.28; const mv = Math.random() < 0.5; z.wx = mv ? Math.sin(a) : 0; z.wz = mv ? Math.cos(a) : 0; }
        if (z.wx || z.wz) {
          const nx = z.x + z.wx * def.walk * dt, nz = z.z + z.wz * def.walk * dt;
          [z.x, z.z] = this.world.collide(nx, nz, def.radius, 0); z.yaw = lerpAngle(z.yaw, Math.atan2(z.wx, z.wz), 1 - Math.exp(-4 * dt)); z.anim = 1;
        } else z.anim = 0;
        continue;
      }
      if (!tgt) { z.anim = 0; continue; }
      const reach = def.radius + 0.75;
      // tanker fuse
      if (z.type === 'tanker') {
        if (z.fuse < 0 && td < 2.4) { z.fuse = 0.9; this.events.push({ k: 'fuse', id: z.id }); }
        if (z.fuse >= 0) { z.fuse -= dt; if (z.fuse <= 0) { this.killZombie(z, null); continue; } }
      }
      let mx = 0, mz = 0;
      if (td < reach) {
        z.anim = 3; z.atkT += dt;
        z.yaw = lerpAngle(z.yaw, Math.atan2(tgt.x - z.x, tgt.z - z.z), 1 - Math.exp(-10 * dt));
        if (z.atkT >= def.rate) {
          z.atkT = 0;
          if (def.dmg > 0) {
            this.hurt(tgt, def.dmg);
            this.events.push({ k: 'hit', id: tgt.id, z: z.id });
            if (z.type === 'tarred') { const l = td || 1; this.events.push({ k: 'knock', id: tgt.id, v: [(tgt.x - z.x) / l * 9, 3.5, (tgt.z - z.z) / l * 9] }); }
          }
        }
      } else {
        z.atkT = Math.min(z.atkT, def.rate * 0.6);
        let dir = null;
        if (td < 7 && this.world.los(z.x, 1.0, z.z, tgt.x, 1.0, tgt.z)) dir = [(tgt.x - z.x) / td, (tgt.z - z.z) / td];
        else { const f = this.flow.dir(z.x, z.z); if (f) dir = [f[0], f[1]]; else dir = [(tgt.x - z.x) / td, (tgt.z - z.z) / td]; }
        mx = dir[0] * z.speed; mz = dir[1] * z.speed;
        z.anim = 2;
        z.yaw = lerpAngle(z.yaw, Math.atan2(dir[0], dir[1]), 1 - Math.exp(-8 * dt));
      }
      // separation
      let sx = 0, sz = 0;
      const kx = Math.floor(z.x / 2), kz = Math.floor(z.z / 2);
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
        const l = H.get((kx + i) * 1000 + kz + j); if (!l) continue;
        for (const o of l) { if (o === z) continue; const dx = z.x - o.x, dz = z.z - o.z, d = dx * dx + dz * dz; const rr = (def.radius + ZOMBIES[o.type].radius) * 1.1; if (d < rr * rr && d > 1e-6) { const dd = Math.sqrt(d); sx += dx / dd * (rr - dd); sz += dz / dd * (rr - dd); } }
      }
      const nx = z.x + mx * dt + sx * 0.5, nz = z.z + mz * dt + sz * 0.5;
      [z.x, z.z] = this.world.collide(nx, nz, def.radius, 0);
      // don't push into players too much
      for (const p of team) { const dx = z.x - p.x, dz = z.z - p.z, d = Math.hypot(dx, dz), rr = def.radius + PLAYER.radius; if (d < rr && d > 1e-4) { z.x = p.x + dx / d * rr; z.z = p.z + dz / d * rr; } }
    }
  }
  updateBots(dt) {
    const leader = this.leader();
    for (const b of this.players.values()) {
      if (b.human || b.st === 'dead') continue;
      if (b.st === 'down') { b.anim = 4; continue; }
      b.botT -= dt;
      // nearest threatening zombie
      let tz = null, tdist = 1e9;
      for (const z of this.zombies.values()) {
        if (z.dead) continue; const d = Math.hypot(z.x - b.x, z.z - b.z);
        if (d < 26 && (z.state === 'chase' || d < 10) && d < tdist) { tz = z; tdist = d; }
      }
      // revive downed teammate
      let downed = null;
      for (const p of this.players.values()) if (p !== b && p.st === 'down' && dist2(p, b) < 30 * 30) { downed = p; break; }
      let goal = null, speed = PLAYER.speed;
      if (downed && (!tz || tdist > 5)) {
        const d = Math.hypot(downed.x - b.x, downed.z - b.z);
        if (d < 1.6) { b.reviveT += dt; b.anim = 0; if (b.reviveT > PLAYER.reviveTime) { this.revive(downed); b.reviveT = 0; } goal = null; }
        else { goal = [downed.x, downed.z]; b.reviveT = 0; }
      } else b.reviveT = 0;
      // board the boat in the finale
      if (this.lv.boat >= 2) goal = [rnd(BOARD_ZONE.x0 + 0.5, BOARD_ZONE.x1 - 0.3), 0];
      else if (!goal && leader && leader !== b) {
        const d = Math.hypot(leader.x - b.x, leader.z - b.z);
        if (d > 4.5) goal = [leader.x, leader.z];
        if (d > 45) { // catch up if left far behind: reappear a few metres behind the leader, out of the way
          for (let k = 0; k < 12; k++) {
            const a = leader.yaw + rnd(-0.8, 0.8), r = rnd(5, 9);
            const x = leader.x + Math.sin(a) * r, z = leader.z + Math.cos(a) * r;
            if (this.flow.walkable(x, z)) { b.x = x; b.z = z; break; }
          }
        }
      }
      if (goal) {
        let dir;
        const gd = Math.hypot(goal[0] - b.x, goal[1] - b.z);
        if (gd < 8 && this.world.los(b.x, 1, b.z, goal[0], 1, goal[1])) dir = [(goal[0] - b.x) / gd, (goal[1] - b.z) / gd];
        else { const f = this.botFlow.dir(b.x, b.z); dir = f ? [f[0], f[1]] : [(goal[0] - b.x) / gd, (goal[1] - b.z) / gd]; }
        if (gd > 0.6) {
          [b.x, b.z] = this.world.collide(b.x + dir[0] * speed * dt, b.z + dir[1] * speed * dt, PLAYER.radius, 0);
          b.anim = 2;
          if (!tz) b.yaw = lerpAngle(b.yaw, Math.atan2(-dir[0], -dir[1]), 1 - Math.exp(-6 * dt));
        }
      } else if (b.reviveT === 0) b.anim = 0;
      for (const o of this.players.values()) {
        if (o === b || o.st === 'dead') continue;
        const dx = b.x - o.x, dz = b.z - o.z, dd = Math.hypot(dx, dz);
        if (dd < 1.3 && dd > 1e-3) { const push = (1.3 - dd) * 0.5; [b.x, b.z] = this.world.collide(b.x + dx / dd * push, b.z + dz / dd * push, PLAYER.radius, 0); }
      }
      // shoot
      if (tz) {
        const aim = Math.atan2(-(tz.x - b.x), -(tz.z - b.z));
        b.yaw = lerpAngle(b.yaw, aim, 1 - Math.exp(-12 * dt));
        b.wpn = 'smg';
        if (this.time - b.lastShot > 0.14 && b.reviveT === 0 && angDiff(b.yaw, aim) < 0.25) {
          if (this.world.los(b.x, 1.5, b.z, tz.x, 1.3, tz.z)) {
            b.lastShot = this.time;
            const head = Math.random() < 0.18;
            const hit = Math.random() < (tdist < 8 ? 0.6 : 0.33);
            const o = [b.x, 1.45, b.z], e = [tz.x + rnd(-0.3, 0.3), head ? 1.65 : 1.15, tz.z + rnd(-0.3, 0.3)];
            this.events.push({ k: 'shot', id: b.id, w: 'smg', o, e, bot: 1 });
            this.noise(b.x, b.z, 20);
            if (hit) this.damageZombie(tz.id, WEAPONS.smg.dmg * 0.8, head ? 1 : 0, b, o);
          }
        }
        if (tdist < 1.6 && b.botT <= 0) { this.shove(b); b.botT = 1.2; }
      }
      // heal
      if (b.hp < 40 && b.medkits > 0 && (!tz || tdist > 10)) { b.healT += dt; if (b.healT > PLAYER.healTime) { b.hp = 80; b.medkits = 0; b.healT = 0; this.events.push({ k: 'healed', id: b.id }); } } else b.healT = 0;
    }
  }
  updatePlayers(dt) {
    for (const p of this.players.values()) {
      if (p.st === 'down') { p.downHp -= PLAYER.downDrain * dt; if (p.downHp <= 0) { p.st = 'dead'; this.events.push({ k: 'dead', id: p.id }); } }
    }
    const humans = this.humanPlayers();
    if (humans.length && humans.every(p => p.st !== 'alive') && !this.lv.won && !this.lv.lost) {
      // everyone human is down or dead: if bots alive and some human only down, keep going (bots may revive)
      const botsAlive = [...this.players.values()].some(p => !p.human && p.st === 'alive');
      if (!botsAlive || humans.every(p => p.st === 'dead')) this.finish(false);
    }
  }
  updateLevel(dt) {
    const lv = this.lv;
    if (lv.gate === 'opening') {
      lv.gateT += dt;
      if (lv.gateT >= GATE.openTime) { lv.gate = 'open'; this.gateCollider.off = true; lv.objective = 'obj_pier'; this.events.push({ k: 'gateopen' }); }
    }
    if (lv.gate === 'closed' && lv.door && this.alivePlayers().some(p => p.x > 0)) lv.objective = 'obj_gate';
    if (lv.gate === 'open' && !lv.finale && this.alivePlayers().some(p => p.x > PIER.x0)) lv.objective = 'obj_radio';
    if (lv.finale && !lv.won) {
      lv.finT += dt;
      if (lv.finT > 105 && lv.boat === 0) { lv.boat = 1; this.events.push({ k: 'msg', key: 'boat_coming' }); }
      if (lv.boat === 1) { lv.boatX = Math.max(BOAT_DOCK.x, lv.boatX - 6 * dt); if (lv.boatX <= BOAT_DOCK.x) { lv.boat = 2; lv.objective = 'obj_board'; this.events.push({ k: 'msg', key: 'boat_here' }); } }
      if (lv.boat === 2) {
        const alive = [...this.players.values()].filter(p => p.st === 'alive');
        const humansIn = alive.filter(p => p.human && inZone(p));
        if (alive.length && humansIn.length && alive.every(p => inZone(p) || (!p.human && Math.hypot(p.x - BOARD_ZONE.x0, p.z) < 12))) this.finish(true);
      }
    }
  }
  finish(win) {
    if (win) this.lv.won = true; else this.lv.lost = true;
    this.state = 'ended';
    const stats = [...this.players.values()].map(p => ({ id: p.id, name: p.name, char: p.char, kills: p.kills, st: p.st }));
    this.events.push({ k: 'end', win, stats, time: Math.floor(this.time), kills: this.lv.kills });
    this.snapshot();
  }
  snapshot() {
    const pl = [];
    for (const p of this.players.values())
      pl.push([p.id, r2(p.x), r2(p.y), r2(p.z), r2(p.yaw), r2(p.pitch), Math.round(p.hp), p.st === 'alive' ? 0 : p.st === 'down' ? 1 : 2, Math.round(p.downHp), p.wpn, p.anim, p.flash, p.char, p.medkits, p.human ? 1 : 0, p.name]);
    const zs = [];
    for (const z of this.zombies.values())
      zs.push([z.id, ZT.indexOf(z.type), r2(z.x), r2(z.z), r2(z.yaw), z.anim, Math.round(z.scale * 100), z.var, z.fuse >= 0 ? 1 : 0]);
    const lv = this.lv;
    this.send(null, { t: 'snap', tick: this.tick, time: r2(this.time), pl, z: zs, ev: this.events,
      lv: [lv.door ? 1 : 0, lv.gate === 'closed' ? 0 : lv.gate === 'opening' ? 1 : 2, r2(lv.gateT), lv.finale ? 1 : 0, r2(lv.finT), lv.boat, r2(lv.boatX), lv.objective, lv.kills] });
    this.events = [];
  }
}

const r2 = v => Math.round(v * 100) / 100;
function lerpAngle(a, b, t) { let d = ((b - a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; return a + d * t; }
function angDiff(a, b) { return Math.abs(((b - a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI); }
function inZone(p) { return p.x > BOARD_ZONE.x0 && p.x < BOARD_ZONE.x1 + 0.5 && p.z > BOARD_ZONE.z0 && p.z < BOARD_ZONE.z1; }
function inSafeHouse(x, z) { return Math.abs(x - SAFEHOUSE.x) < 4.5 && Math.abs(z - SAFEHOUSE.z) < 3.5; }
export function routeProgress(p) {
  let best = 0, bd = 1e9, acc = 0;
  for (let i = 0; i < ROUTE.length - 1; i++) {
    const [ax, az] = ROUTE[i], [bx, bz] = ROUTE[i + 1];
    const vx = bx - ax, vz = bz - az, l2 = vx * vx + vz * vz, l = Math.sqrt(l2);
    const t = Math.max(0, Math.min(1, ((p.x - ax) * vx + (p.z - az) * vz) / l2));
    const d = Math.hypot(p.x - (ax + vx * t), p.z - (az + vz * t));
    if (d < bd) { bd = d; best = acc + t * l; }
    acc += l;
  }
  return best;
}
