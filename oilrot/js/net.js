// Session: wires the local client to a host simulation (local) or to a remote host (LAN / Steam via Electron main).
import { HostSim } from './sim.js?v=3';
import { TICK } from './config.js?v=3';

const bridge = window.oilrot || null;

export class Session {
  constructor(mode, opts = {}) {
    this.mode = mode;            // 'solo' | 'host' | 'client'
    this.name = opts.name || 'Player';
    this.handlers = [];
    this.localId = 'local';
    this.acc = 0;
    this.remote = new Set();
    this.unsub = [];
    if (mode !== 'client') {
      this.sim = new HostSim((to, msg) => this.hostSend(to, msg));
      this.sim.addPlayer(this.localId, this.name, true, opts.char ?? 0);
    }
  }
  on(fn) { this.handlers.push(fn); return () => { this.handlers = this.handlers.filter(h => h !== fn); }; }
  emitLocal(msg) { for (const h of this.handlers) h(msg); }

  // --- host side ---
  hostSend(to, msg) {
    if (to === null) {
      const s = JSON.stringify(msg);
      this.emitLocal(msg);
      if (this.remote.size && bridge) bridge.send(null, s);
    } else if (to === this.localId) this.emitLocal(msg);
    else if (bridge) bridge.send(to, JSON.stringify(msg));
  }
  async startHosting(kind) {
    if (!bridge) return { ok: false, error: 'Electron bridge missing' };
    const r = kind === 'steam' ? await bridge.steamHost() : await bridge.hostLan();
    if (!r.ok) return r;
    this.unsub.push(bridge.on('net:join', (id) => { this.remote.add(id); }));
    this.unsub.push(bridge.on('net:leave', (id) => {
      this.remote.delete(id);
      const p = this.sim.players.get(id);
      if (p) { this.sim.removePlayer(id); this.hostSend(null, { t: 'lobby', players: this.sim.lobbyInfo(), note: { left: p.name } }); }
    }));
    this.unsub.push(bridge.on('net:msg', (id, data) => {
      let m; try { m = JSON.parse(data); } catch (e) { return; }
      if (m.t === 'ping') return;
      if (m.t === 'hello') {
        this.remote.add(id);
        if (this.sim.players.size >= 4 && this.sim.state === 'lobby') { bridge.send(id, JSON.stringify({ t: 'full' })); return; }
        let p;
        if (this.sim.state === 'playing') {
          const bot = [...this.sim.players.values()].find(x => !x.human);
          if (bot) { this.sim.players.delete(bot.id); p = this.sim.addPlayer(id, m.name, true, bot.char); p.x = bot.x; p.z = bot.z; p.hp = bot.hp; p.st = bot.st; }
          else { bridge.send(id, JSON.stringify({ t: 'full' })); return; }
        } else p = this.sim.addPlayer(id, m.name, true, m.char ?? -1);
        bridge.send(id, JSON.stringify({ t: 'welcome', id, state: this.sim.state }));
        this.hostSend(null, { t: 'lobby', players: this.sim.lobbyInfo(), note: { joined: p.name } });
        if (this.sim.state === 'playing') bridge.send(id, JSON.stringify({ t: 'start', players: this.sim.lobbyInfo(), lv: this.sim.lv, pickups: [] }));
        return;
      }
      this.sim.onMessage(id, m);
    }));
    return r;
  }

  // --- client side ---
  async join(kind, target) {
    if (!bridge) return { ok: false, error: 'Electron bridge missing' };
    const r = kind === 'steam' ? await bridge.steamJoin(target) : await bridge.joinLan(target);
    if (!r.ok) return r;
    this.unsub.push(bridge.on('net:msg', (id, data) => { let m; try { m = JSON.parse(data); } catch (e) { return; } if (m.t === 'welcome') this.localId = m.id; this.emitLocal(m); }));
    this.unsub.push(bridge.on('net:leave', () => this.emitLocal({ t: 'disconnected' })));
    bridge.send(null, JSON.stringify({ t: 'hello', name: this.name, char: -1 }));
    return { ok: true };
  }

  send(msg) {
    if (this.mode === 'client') { if (bridge) bridge.send(null, JSON.stringify(msg)); }
    else this.sim.onMessage(this.localId, msg);
  }
  lobbyInfo() { return this.sim ? this.sim.lobbyInfo() : null; }
  startGame() { if (this.sim) this.sim.start(); }
  update(dt) {
    if (!this.sim) return;
    this.acc += dt;
    let n = 0;
    while (this.acc >= TICK && n < 5) { this.sim.step(); this.acc -= TICK; n++; }
    if (n === 5) this.acc = 0;
  }
  async close() { for (const u of this.unsub) u(); this.unsub = []; if (bridge && this.mode !== 'solo') await bridge.stop(); }
}
