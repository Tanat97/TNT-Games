/* MAFİYA — oyunun qaydaları. Yalnız otağı quranda işləyir. Hər oyunçuya yalnız onun bilməli olduğu vəziyyət göndərilir (view).
   Gedişat: kartlar → [sərbəst dəqiqə → hərəyə 30 saniyə → 15 saniyə səsvermə → hökm → gecə → səhər] → … */
(function () {
  'use strict';
  const MIN = 4, MAX = 12, TIME = { roles: 20, free: 60, turn: 30, vote: 15, verdict: 8, night: 25, dawn: 8 };
  const text = (v, n) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n);
  /* Kart bölgüsü. m mafiya, b Don, k Komissar, h Həkim, v Vətəndaş */
  function deck(n) {
    const bad = n < 7 ? 1 : n < 10 ? 2 : 3, r = [];
    for (let i = 0; i < bad; i++) r.push(n >= 10 && !i ? 'b' : 'm');
    r.push('k'); if (n >= 5) r.push('h'); while (r.length < n) r.push('v'); return r;
  }
  const bad = p => p.role === 'm' || p.role === 'b';

  class Game {
    constructor(rnd) { this.rnd = rnd || (() => crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296); this.P = []; this.no = 0; this.show = 1; this.now = 0; this.clear(); this.ph = 'lobby'; this.end = 0; }
    clear() { this.day = 0; this.q = []; this.si = 0; this.votes = {}; this.cand = null; this.kill = {}; this.heal = this.lastHeal = this.check = null; this.checks = []; this.res = null; this.win = ''; this.log = []; this.skip = {}; }
    get(id) { return this.P.find(p => p.id === id); }
    live() { return this.P.filter(p => !p.gone); }
    alive() { return this.P.filter(p => p.alive && !p.gone); }
    idle() { return this.ph === 'lobby' || this.ph === 'end'; }
    setup(o) { if (this.idle()) this.show = o.show ? 1 : 0; }
    add(id, name) {
      if (!this.idle() || this.live().length >= MAX) return null;
      const b = text(name, 20) || 'Oyunçu'; let nm = b, q = 2; while (this.live().some(p => p.name === nm)) nm = b.slice(0, 17) + ' ' + q++;
      const p = { id, name: nm, away: false, gone: false, mic: false, role: '', alive: false, ready: false }; this.P.push(p); return p;
    }
    remove(id) {
      const p = this.get(id); if (!p || p.gone) return; p.gone = true;
      if (this.idle()) { if (this.ph === 'lobby') this.P = this.P.filter(x => x !== p); return; }
      if (!p.alive) return; p.alive = false; this.log.push({ d: this.day, t: 'left', id });
      if (this.over()) return this.finish(); if (this.ph === 'turn' && this.q[this.si] === id) this.nextTurn();
    }
    canStart() { const L = this.live(); return this.idle() && L.length >= MIN && L.every(p => p.mic && !p.away); }
    start(now) {
      if (!this.canStart()) return false; this.now = now; this.P = this.live(); this.clear(); this.no++;
      this.mix(this.P); const r = this.mix(deck(this.P.length)); this.P.forEach((p, i) => { p.role = r[i]; p.alive = true; p.ready = false; }); this.go('roles'); return true;
    }
    mix(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(this.rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
    stop() { if (!this.idle()) { this.win = ''; this.ph = 'end'; this.end = 0; } }
    lobby() { if (this.ph !== 'end') return; this.P = this.live(); this.P.forEach(p => { p.role = ''; p.alive = false; }); this.clear(); this.ph = 'lobby'; this.end = 0; }
    go(ph) { this.ph = ph; this.end = this.now + TIME[ph] * 1000; }
    over() { const L = this.alive(), m = L.filter(bad).length; this.win = !m ? 'town' : m * 2 >= L.length ? 'mafia' : ''; return !!this.win; }
    finish() { this.ph = 'end'; this.end = 0; }

    tick(now) { this.now = now; if (this.idle() || now < this.end) return false; this.next(); return true; }
    next() {
      const ph = this.ph;
      if (ph === 'roles') this.morning();
      else if (ph === 'free') { const L = this.alive(), k = (this.day - 1) % L.length; this.q = L.slice(k).concat(L.slice(0, k)).map(p => p.id); this.si = -1; this.nextTurn(); }
      else if (ph === 'turn') this.nextTurn();
      else if (ph === 'vote') this.tally();
      else if (ph === 'verdict') { if (this.over()) return this.finish(); this.kill = {}; this.heal = this.check = null; this.go('night'); }
      else if (ph === 'night') this.dawn();
      else if (ph === 'dawn') { if (this.over()) return this.finish(); this.morning(); }
    }
    morning() { this.day++; this.res = null; this.skip = {}; this.go('free'); }
    nextTurn() {
      do this.si++; while (this.si < this.q.length && !(p => p && p.alive && !p.gone && !p.away)(this.get(this.q[this.si])));
      if (this.si < this.q.length) return this.go('turn'); this.votes = {}; this.cand = null; this.go('vote');
    }
    /* '0' = heç kim. Bərabərlikdə yalnız bərabər qalanlar arasında bir dəfə təkrar səs verilir */
    tally() {
      const c = {}, L = this.alive().filter(p => this.votes[p.id]); L.forEach(p => { const v = this.votes[p.id]; c[v] = (c[v] || 0) + 1; });
      const votes = L.map(p => [p.id, this.votes[p.id]]), top = Math.max(0, ...Object.values(c)), T = Object.keys(c).filter(k => c[k] === top && (k === '0' || (this.get(k) || {}).alive));
      if (top && T.length > 1 && !T.includes('0') && !this.cand) { this.cand = T; this.first = votes; this.votes = {}; return this.go('vote'); }
      const out = top && T.length === 1 && T[0] !== '0' ? this.get(T[0]) : null; if (out) out.alive = false;
      this.res = { id: out ? out.id : null, tie: T.length > 1, none: !top, votes }; this.log.push({ d: this.day, t: 'vote', id: this.res.id, votes }); this.go('verdict');
    }
    /* Mafiyanın seçimi: ən çox səs, bərabərlikdə Donun seçimi, Don yoxdursa təsadüf */
    target() {
      const c = {}, L = this.alive().filter(p => bad(p) && this.kill[p.id]); if (!L.length) return null; L.forEach(p => { c[this.kill[p.id]] = (c[this.kill[p.id]] || 0) + 1; });
      const top = Math.max(...Object.values(c)), T = Object.keys(c).filter(k => c[k] === top), don = L.find(p => p.role === 'b');
      return don && T.includes(this.kill[don.id]) ? this.kill[don.id] : T[Math.floor(this.rnd() * T.length)];
    }
    dawn() {
      const id = this.target(), p = id && this.get(id), doc = this.alive().some(x => x.role === 'h'), dead = p && p.alive && !(doc && this.heal === id);
      this.lastHeal = doc ? this.heal : null; if (dead) p.alive = false;
      this.res = { id: dead ? id : null }; this.log.push({ d: this.day, t: 'night', id: this.res.id }); this.go('dawn');
    }

    act(id, m, now) {
      const p = this.get(id); if (!p || p.gone || !m) return false; this.now = now; const t = typeof m.id === 'string' ? this.get(m.id) : null, ok = t && t.alive && !t.gone;
      if (m.a === 'mic') { const v = !!m.on; if (p.mic === v) return false; p.mic = v; return true; }
      if (!p.alive) return false;
      if (this.ph === 'roles' && m.a === 'ready') { if (p.ready) return false; p.ready = true; if (this.alive().every(x => x.ready || x.away)) this.end = Math.min(this.end, now + 3000); return true; }
      if (this.ph === 'free' && m.a === 'skip') { this.skip[id] = !this.skip[id]; if (this.alive().every(x => this.skip[x.id] || x.away)) this.next(); return true; }
      if (this.ph === 'turn' && m.a === 'done' && this.q[this.si] === id) { this.nextTurn(); return true; }
      if (this.ph === 'vote' && m.a === 'vote') { if (m.id !== '0' && (!ok || t === p || this.cand && !this.cand.includes(m.id))) return false; this.votes[id] = m.id; return true; }
      if (this.ph !== 'night' || !ok || m.a !== 'night') return false;
      if (bad(p)) { if (bad(t)) return false; this.kill[id] = m.id; return true; }
      if (p.role === 'h') { if (m.id === this.lastHeal) return false; this.heal = m.id; return true; }
      if (p.role === 'k') { if (this.check || t === p) return false; this.check = m.id; this.checks.push([this.day, m.id, t.role === 'm' ? 1 : 0]); return true; }   // Don təmiz görünür
      return false;
    }

    /* a danışanda b eşidirmi? */
    hears(a, b) {
      if (this.idle()) return true; if (a.gone || b.gone) return false;
      if (this.ph === 'free' || this.ph === 'verdict') return a.alive;
      if (this.ph === 'turn') return a.alive && a.id === this.q[this.si];
      if (this.ph === 'night') return a.alive ? b.alive && bad(a) && bad(b) : !b.alive;
      return false;
    }
    view(now, id) {
      const me = this.get(id) || {}, ph = this.ph, end = ph === 'end', on = !this.idle(), mob = bad(me);
      const role = p => !on && !end ? '' : end || p.id === id || mob && bad(p) || this.show && !p.alive && !p.gone ? p.role : '', O = this.P.filter(p => p.id !== id && !p.gone);
      const v = { no: this.no, ph, day: this.day, left: this.end ? Math.max(0, this.end - now) : 0, all: this.end ? TIME[ph] * 1000 : 0, show: this.show, win: end ? this.win : '',
        P: this.P.map(p => [p.id, p.name, p.alive ? 1 : 0, p.away ? 1 : 0, p.mic ? 1 : 0, role(p), p.gone ? 1 : 0]), log: this.log, res: ph === 'verdict' || ph === 'dawn' ? this.res : null };
      if (ph === 'roles') v.rd = this.alive().filter(p => p.ready).length;
      if (ph === 'free') v.sk = this.alive().filter(p => this.skip[p.id]).map(p => p.id);
      if (ph === 'turn') { v.sp = this.q[this.si]; v.q = this.q.slice(this.si + 1).filter(x => this.get(x).alive); }
      if (ph === 'vote') { v.vd = Object.keys(this.votes); v.my = this.votes[id] || ''; v.cand = this.cand; }
      if (ph === 'night' && me.alive) { if (mob) { v.mk = {}; this.alive().forEach(p => { if (bad(p) && this.kill[p.id]) v.mk[p.id] = this.kill[p.id]; }); v.my = this.kill[id] || ''; } if (me.role === 'h') { v.my = this.heal || ''; v.no2 = this.lastHeal; } if (me.role === 'k') v.my = this.check || ''; }
      if (me.role === 'k' || end) v.ck = this.checks;
      if (on) { v.say = O.filter(p => this.hears(me, p)).map(p => p.id); v.hr = O.filter(p => this.hears(p, me)).map(p => p.id); }
      return v;
    }
    save() { const o = {}; ['P', 'no', 'show', 'ph', 'end', 'day', 'q', 'si', 'votes', 'cand', 'kill', 'heal', 'lastHeal', 'check', 'checks', 'res', 'win', 'log', 'skip'].forEach(k => { o[k] = this[k]; }); o.at = this.now; return o; }
    /* Otağı quran səhifəni yeniləyibsə, itən vaxt oyundan getmir */
    static load(o, now) { const g = new Game(); Object.assign(g, o); if (g.end) g.end += Math.max(0, now - (o.at || now)) + 3000; g.now = now; return g; }
  }
  window.Mafia = { Game, deck, bad, text, MIN, MAX, TIME };
})();
