/* Toplan və Məstan — fizika və qaydalar (ekransız işləyir).
   Fizika: planck.js (Box2D). Ölçü vahidi metrdir, y aşağıya doğru artır.
   Hər oyunçu iki cisimdir: gövdə və gövdənin oxu boyunca açılan pəncələr. Tullanmaq = pəncələri açıb nəyisə itələmək. */
(function (root) {
  'use strict';
  const pl = root.planck, V = (x, y) => new pl.Vec2(x, y);
  const DT = 1 / 120, G = 20, KICK = 10.6, EXT = 0.6, WIN = 5, TAU = Math.PI * 2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const wrap = a => { a = (a + Math.PI) % TAU; return (a < 0 ? a + TAU : a) - Math.PI; };
  const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

  /* cfg = { mode:'adv'|'hoop'|'isle'|'feast', lv, np:1|2, bots:[null|0|1|2, ...], seed, solo:0|1 (tək oyunda hansı heyvan) } */
  class Sim {
    constructor(cfg) {
      this.cfg = cfg; this.mode = cfg.mode; this.rnd = rng(cfg.seed || 1);
      this.L = cfg.mode === 'adv' ? root.LEVELS[cfg.lv] : root.ARENAS[cfg.mode];
      this.w = new pl.World({ gravity: V(0, G), allowSleep: false });
      this.t = 0; this.clock = 0; this.sc = [0, 0]; this.fx = []; this.fxId = 0; this.cp = -1; this.D = []; this.kills = [];
      this.ph = cfg.mode === 'adv' ? 'play' : 'ready'; this.pt = 0; this.win = null; this.got = false; this.deaths = 0; this.moved = cfg.mode !== 'adv';
      this.build(); this.P = [];
      for (let i = 0; i < cfg.np; i++) this.addPlayer(i);
      if (cfg.mode === 'feast') { this.S = []; this.drop(); this.drop(); }
      else this.S = this.L.saus ? [{ x: this.L.saus[0], y: this.L.saus[1], on: 1 }] : [];
      this.w.on('begin-contact', c => this.touch(c));
    }
    ev(k, x, y, a) { this.fx.push({ i: ++this.fxId, k, x, y, a: a || 0 }); if (this.fx.length > 10) this.fx.shift(); }

    /* ---------- səhnə ---------- */
    stat(shape, x, y, u, fr) { const b = this.w.createBody({ type: 'static', position: V(x, y), userData: u || {} }); b.createFixture(shape, { friction: fr == null ? .9 : fr, restitution: 0 }); return b; }
    box(x, y, w, h, u, fr) { return this.stat(new pl.Box(w / 2, h / 2), x + w / 2, y + h / 2, u, fr); }
    dyn(k, b, o) { const d = Object.assign({ k, b }, o); b.setUserData(Object.assign(b.getUserData() || {}, { d })); this.D.push(d); return d; }
    build() {
      const L = this.L, w = this.w;
      for (const g of L.g || []) for (let i = 0; i + 3 < g.length; i += 2) {
        const [x1, y1, x2, y2] = g.slice(i, i + 4); if (x2 - x1 < .01) continue; const bot = Math.max(y1, y2) + (L.thick || 12);
        this.stat(new pl.Polygon([V(x1, y1), V(x2, y2), V(x2, bot), V(x1, bot)]), 0, 0);
      }
      for (const b of L.b || []) this.box(b[0], b[1], b[2], b[3]);
      for (const s of L.sp || []) this.box(s[0] + .15, s[1] - .42, s[2] - .3, .42, { kill: 1 });
      for (const m of L.mv || []) this.dyn('mv', this.kin(m, m.w, .5), { m });
      for (const m of L.robo || []) { const b = this.kin(m, 1.3, .4); b.getUserData().kill = 1; this.dyn('robo', b, { m }); }
      for (const o of L.ball || []) { const b = this.body(o[0], o[1], new pl.Circle(o[2]), { density: o[3] === 'bb' ? .32 : .16, friction: .8, restitution: o[3] === 'bb' ? .72 : .25 }); b.setAngularDamping(.4); this.dyn(o[3] || 'yarn', b, { r: o[2], grab: 1, home: [o[0], o[1]] }); }
      for (const o of L.crate || []) this.dyn('crate', this.body(o[0], o[1], new pl.Box(o[2] / 2, o[2] / 2), { density: .5, friction: .7 }), { r: o[2], grab: 1, home: [o[0], o[1]] });
      for (const o of L.swing || []) {
        const b = w.createBody({ type: 'dynamic', position: V(o[0], o[1]), angularDamping: .15 });
        b.createFixture(new pl.Circle(V(0, o[2]), .3), { density: 1.6, filterMaskBits: 0 }); b.createFixture(new pl.Box(.05, o[2] / 2, V(0, o[2] / 2), 0), { density: .1, filterMaskBits: 0 });
        w.createJoint(new pl.RevoluteJoint({}, this.ground(), b, V(o[0], o[1]))); this.dyn('swing', b, { len: o[2], grab: 1 });
      }
      for (const o of L.saw || []) {
        const b = this.body(o[0], o[1], new pl.Box(o[2] / 2, .15), { density: .6, friction: .95 }); b.setAngularDamping(1.5);
        w.createJoint(new pl.RevoluteJoint({ enableLimit: true, lowerAngle: -.32, upperAngle: .32 }, this.ground(), b, V(o[0], o[1]))); this.dyn('saw', b, { len: o[2] });
      }
      this.tr = (L.tramp || []).map(o => ({ b: this.box(o[0], o[1] - .4, o[2], .4), pw: o[3] || 15, cd: 0, x: o[0], y: o[1] - .4, w: o[2] }));
      const [a, z] = L.lim; if (!L.open) { this.box(a - 1, -60, 1, 90, {}, 0); this.box(z, -60, 1, 90, {}, 0); }
      if (L.ceil != null) this.box(a, L.ceil - 1, z - a, 1, {}, 0);
      if (this.mode === 'hoop') for (const s of [-1, 1]) {
        const h = L.hoop; this.stat(new pl.Box(.15, .9), s * (h.board), h.y - .8, {}, .3).getFixtureList().setRestitution(.4);
        this.stat(new pl.Circle(.09), s * h.rim, h.y, {}, .3).getFixtureList().setRestitution(.3);
      }
    }
    ground() { return this.gb || (this.gb = this.w.createBody()); }
    body(x, y, shape, f) { const b = this.w.createBody({ type: 'dynamic', position: V(x, y), bullet: true }); b.createFixture(shape, f); return b; }
    kin(m, w, h) { const b = this.w.createBody({ type: 'kinematic', position: V(...this.at(m, 0)), userData: {} }); b.createFixture(new pl.Box(w / 2, h / 2, V(0, h / 2), 0), { friction: 1 }); return b; }
    at(m, t) { const k = (1 - Math.cos(t / m.t * TAU + (m.ph || 0))) / 2; return [m.x + (m.dx || 0) * k, m.y + (m.dy || 0) * k]; }

    /* ---------- oyunçu ---------- */
    addPlayer(i) {
      const f = { density: .72, friction: .55, restitution: .05 }, b = this.w.createBody({ type: 'dynamic', bullet: true, position: V(0, 0) }), u = { p: i };
      b.createFixture(new pl.Box(.31, .36), f); b.createFixture(new pl.Circle(V(0, -.4), .36), f); b.createFixture(new pl.Circle(V(0, .34), .31), f); b.setUserData(u);
      const l = this.w.createBody({ type: 'dynamic', bullet: true, position: V(0, .55) }); l.setUserData({ p: i, foot: 1 });
      for (const s of [-1, 1]) l.createFixture(new pl.Circle(V(s * .15, 0), .17), { density: .9, friction: 1.3, restitution: 0 });
      const j = this.w.createJoint(new pl.PrismaticJoint({ enableLimit: true, lowerTranslation: 0, upperTranslation: EXT, enableMotor: true, collideConnected: false }, b, l, V(0, .55), V(0, 1)));
      const p = { i, b, l, j, in: { d: 0, j: 0, g: 0 }, st: 'on', dt: 0, dir: i ? -1 : 1, jt: 9, hold: null, hc: 0, off: 0, kc: 0, ai: { t: 0, a: 0, j: 0 } };
      this.P.push(p); this.place(p);
    }
    spawn(i) {
      const L = this.L; if (this.mode !== 'adv') return [L.start[i][0], L.start[i][1]];
      const c = this.cp < 0 ? L.start : L.cp[this.cp]; return [c[0] + (this.cfg.np > 1 ? (i ? .7 : -.7) : 0), c[1] - 1];
    }
    place(p) {
      this.letGo(p); const [x, y] = this.spawn(p.i), z = V(0, 0);
      for (const b of [p.b, p.l]) { b.setActive(true); b.setTransform(V(x, y + (b === p.l ? .55 : 0)), 0); b.setLinearVelocity(z); b.setAngularVelocity(0); }
      p.st = 'on'; p.dt = 0; p.off = 0; p.jt = 9; if (this.mode !== 'adv') p.dir = p.i ? -1 : 1;
    }
    letGo(p) { if (p.hold) { this.w.destroyJoint(p.hold.j); p.hold = null; } }
    freeOf(p) { this.letGo(p); for (const q of this.P) if (q.hold && q.hold.q === p) this.letGo(q); }
    die(p, k) {
      if (p.st !== 'on' || this.ph === 'over') return; const c = p.b.getPosition();
      this.ev(k || 'die', c.x, c.y, p.i); this.freeOf(p); p.st = 'dead'; p.dt = 1; p.b.setActive(false); p.l.setActive(false);
      if (this.mode === 'adv') { if (k !== 'pull') this.deaths++; }
      else if (this.mode === 'isle' && this.ph === 'play' && this.cfg.np > 1) this.point(1 - p.i, c);
    }
    touch(c) {
      const a = c.getFixtureA().getBody(), b = c.getFixtureB().getBody(), A = a.getUserData() || {}, B = b.getUserData() || {};
      if (A.p != null && B.kill) this.kills.push(A.p); if (B.p != null && A.kill) this.kills.push(B.p);
      const k = (F, o, O) => { const p = this.P[F.p]; if (F.foot && p && p.jt < .14 && !p.kc) { if (O.p != null && O.p !== F.p) { p.kc = .3; (this.kq = this.kq || []).push([p, this.P[O.p]]); } } };
      k(A, b, B); k(B, a, A);
      const ball = A.d && A.d.k === 'bb' ? a : B.d && B.d.k === 'bb' ? b : null; if (ball) { const v = ball.getLinearVelocity().length(), q = ball.getPosition(); if (v > 4) this.ev('bnc', q.x, q.y, Math.min(1, v / 14)); }
    }
    onGround(p) { for (let c = p.l.getContactList(); c; c = c.next) if (c.contact.isTouching() && c.other !== p.b) return true; return false; }
    hand(p) { return p.b.getWorldPoint(V(0, -.78)); }
    /* Tutula bilən ən yaxın nöqtə: yoldaş, top, yeşik, yelləncək halqası */
    reach(p) {
      const h = this.hand(p); let best = null, bd = .62;
      const tryAt = (pt, b, q) => { const d = Math.hypot(pt.x - h.x, pt.y - h.y); if (d < bd) { bd = d; best = { b, q, x: pt.x, y: pt.y }; } };
      for (const d of this.D) if (d.grab) {
        if (d.k === 'swing') { const c = d.b.getWorldPoint(V(0, d.len)); tryAt(c, d.b); continue; }
        const l = d.b.getLocalPoint(h); let q;
        if (d.k === 'crate') q = V(clamp(l.x, -d.r / 2, d.r / 2), clamp(l.y, -d.r / 2, d.r / 2)); else { const n = Math.hypot(l.x, l.y) || 1, k = Math.min(1, d.r / n); q = V(l.x * k, l.y * k); }
        tryAt(d.b.getWorldPoint(q), d.b);
      }
      for (const q of this.P) if (q !== p && q.st === 'on') { const l = q.b.getLocalPoint(h), y = clamp(l.y, -.4, .4), n = Math.hypot(l.x, l.y - y) || 1, k = Math.min(1, .3 / n); tryAt(q.b.getWorldPoint(V(l.x * k, y + (l.y - y) * k)), q.b, q); }
      return best;
    }
    control(p) {
      const I = p.in, b = p.b, m = b.getMass() + p.l.getMass(), w = b.getAngularVelocity(), d = clamp(I.d, -1, 1);
      if (d) p.dir = d > 0 ? 1 : -1;
      const gr = p.gr = this.onGround(p), T = d ? clamp((d * 7.6 - w) * 4, -1, 1) * (p.hold ? 16 : 22) : clamp(-w * .7, -4, 4);
      b.applyTorque(T, true); p.kc = Math.max(0, p.kc - DT); p.hc = Math.max(0, p.hc - DT);
      if (I.j) { if (p.jt > 8) { p.jt = 0; if (gr) { const c = b.getPosition(); this.ev('jump', c.x, c.y, p.i); } } p.jt = Math.min(8, p.jt + DT); } else p.jt = 9;
      p.j.setMotorSpeed(I.j ? KICK : -7); p.j.setMaxMotorForce(I.j ? 170 : 40);
      if (!I.g) { this.letGo(p); p.gu = 0; }
      else if (!p.hold && !p.hc && !p.gu) {
        const r = this.reach(p);
        if (r) { p.hold = { j: this.w.createJoint(new pl.RevoluteJoint({ collideConnected: !r.q }, b, r.b, V(r.x, r.y))), b: r.b, q: r.q, t: 0 }; this.ev('grab', r.x, r.y, p.i); }
      }
      if (p.hold) {
        p.hold.t += DT; const u = p.hold.b.getUserData();
        if (d && u && u.d && u.d.k === 'swing') b.applyForceToCenter(V(d * m * 9, 0), true);
        if (p.hold.q && this.mode !== 'adv' && p.hold.t > 1.6) { this.letGo(p); p.hc = 1.2; p.gu = 1; }
      }
    }
    fans(b, m) { const c = b.getPosition(), v = b.getLinearVelocity(); for (const f of this.L.fan || []) if (c.x > f[0] && c.x < f[0] + f[2] && c.y > f[1] - f[3] && c.y < f[1] && v.y > -8) b.applyForceToCenter(V(0, -m * (f[4] || 34)), true); }

    /* ---------- addım (1/60 san) ---------- */
    step() { for (let i = 0; i < 2; i++) this.sub(); }
    sub() {
      this.t += DT; this.pt += DT; const L = this.L, freeze = this.ph === 'ready' || this.ph === 'over';
      if (this.ph === 'ready' && this.pt > 1.5) { this.ph = 'play'; this.pt = 0; this.ev('go', 0, 0); }
      if (this.ph === 'goal' && this.pt > 1.5) this.restart();
      for (const p of this.P) { const k = this.cfg.bots && this.cfg.bots[p.i]; if (k != null && p.st === 'on') Bot(this, p, k); if (freeze) p.in = { d: 0, j: 0, g: 0 }; if (p.in.d || p.in.j) this.moved = true; }
      if (this.ph === 'play' && this.moved) this.clock += DT;
      for (const d of this.D) if (d.m) { const c = d.b.getPosition(), q = this.at(d.m, this.t); d.b.setLinearVelocity(V((q[0] - c.x) / DT, (q[1] - c.y) / DT)); }
      for (const p of this.P) if (p.st === 'on') { this.control(p); this.fans(p.b, p.b.getMass()); this.fans(p.l, p.l.getMass()); }
      for (const d of this.D) if (d.r) this.fans(d.b, d.b.getMass());
      this.w.step(DT, 8, 4);
      if (this.kq) { for (const [p, q] of this.kq) if (q.st === 'on') { const a = p.b.getAngle(), k = this.mode === 'adv' ? 3 : 6.5, c = q.b.getPosition(); q.b.applyLinearImpulse(V(-Math.sin(a) * k * q.b.getMass(), Math.cos(a) * k * q.b.getMass() - 1.4), c, true); this.ev('kick', c.x, c.y, p.i); } this.kq = null; }
      for (const i of this.kills) this.die(this.P[i]); this.kills.length = 0;
      for (const t of this.tr) this.bounce(t);
      for (const p of this.P) this.live(p);
      for (const d of this.D) if (d.home && d.b.getPosition().y > L.dead + 1) this.reset(d);
      this['m_' + this.mode]();
    }
    reset(d) { for (const p of this.P) if (p.hold && p.hold.b === d.b) this.letGo(p); d.b.setTransform(V(d.home[0], d.home[1]), 0); d.b.setLinearVelocity(V(0, 0)); d.b.setAngularVelocity(0); }
    bounce(t) {
      t.cd -= DT; if (t.cd > 0) return;
      for (let c = t.b.getContactList(); c; c = c.next) if (c.contact.isTouching()) {
        const o = c.other, u = o.getUserData() || {}; if (o.getPosition().y > t.y) continue;
        const v = o.getLinearVelocity(), up = b => b.setLinearVelocity(V(b.getLinearVelocity().x, -t.pw));
        if (u.p != null) { const p = this.P[u.p]; if (p.st !== 'on') continue; up(p.b); up(p.l); p.b.setAngularVelocity(p.b.getAngularVelocity() * .5); } else if (v.y > -1) up(o); else continue;
        t.cd = .18; this.ev('tramp', t.x + t.w / 2, t.y, this.tr.indexOf(t)); return;
      }
    }
    live(p) {
      if (p.st === 'dead') { p.dt -= DT; if (p.dt <= 0 && this.ph !== 'over') { this.place(p); const c = p.b.getPosition(); this.ev('pop', c.x, c.y, p.i); } return; }
      if (p.st !== 'on') return; const c = p.b.getPosition();
      if (c.y > this.L.dead || (this.L.open && (c.x < this.L.lim[0] || c.x > this.L.lim[1]))) return this.die(p, this.L.water ? 'splash' : 'die');
      if (!isFinite(c.x + c.y)) return this.die(p);
    }
    eat(s) { return this.P.find(p => p.st === 'on' && Math.min(...[-.5, .3].map(k => { const c = p.b.getWorldPoint(V(0, k)); return Math.hypot(c.x - s.x, c.y - s.y); })) < .85); }
    m_adv() {
      const L = this.L; if (this.ph !== 'play') return;
      for (const s of this.S) if (s.on) { const p = this.eat(s); if (p) { s.on = 0; this.got = true; this.ev('eat', s.x, s.y, p.i); } }
      for (const p of this.P) if (p.st === 'on') {
        const c = p.b.getPosition();
        (L.cp || []).forEach((q, i) => { if (i > this.cp && Math.abs(c.x - q[0]) < 1.3 && c.y < q[1] + .5 && c.y > q[1] - 3.2) { this.cp = i; this.ev('cp', q[0], q[1], p.i); } });
        if (Math.hypot(c.x - L.exit[0], c.y - (L.exit[1] - .8)) < 1.1) { this.freeOf(p); p.st = 'home'; p.b.setActive(false); p.l.setActive(false); this.ev('home', L.exit[0], L.exit[1] - 1, p.i); }
      }
      if (this.P.every(p => p.st === 'home')) { this.ph = 'over'; this.pt = 0; return; }
      /* Geridə qalan yoldaş uzaqdadırsa, son dayanacağa gətirilir */
      if (this.P.length > 1 && this.cp >= 0) for (const p of this.P) {
        const q = this.P[1 - p.i], a = p.b.getPosition(), b = q.b.getPosition(), c = L.cp[this.cp];
        const far = q.st !== 'dead' && Math.hypot(a.x - b.x, (a.y - b.y) * 1.6) > 24 && Math.hypot(a.x - b.x, a.y - b.y) > Math.hypot(c[0] - b.x, c[1] - b.y) + 4;
        p.off = p.st === 'on' && far ? p.off + DT : 0; if (p.off > 2.5) this.die(p, 'pull');
      }
    }
    point(i, c) {
      this.sc[i]++; this.ev('goal', c.x, c.y, i);
      if (this.sc[i] >= WIN) { this.ph = 'over'; this.win = i; } else this.ph = 'goal'; this.pt = 0;
    }
    restart() {
      this.ph = 'ready'; this.pt = .5; for (const p of this.P) { this.freeOf(p); this.place(p); }
      for (const d of this.D) if (d.home) this.reset(d);
    }
    m_hoop() {
      const d = this.D[0], c = d.b.getPosition(), h = this.L.hoop;
      if (this.ph === 'play') {
        if (d.py != null && d.py < h.y + .15 && c.y >= h.y + .15) for (const s of [-1, 1]) if (s * c.x > h.rim && s * c.x < h.board) { this.point(s > 0 ? 0 : 1, c); break; }
        d.idle = d.b.getLinearVelocity().length() < .15 && c.y < -1.2 && !this.P.some(p => p.hold && p.hold.b === d.b) ? (d.idle || 0) + DT : 0; if (d.idle > 3) { this.reset(d); d.idle = 0; }
      }
      d.py = c.y;
    }
    m_isle() {}
    drop() {
      const A = this.L.spots, free = A.filter(a => !this.S.some(s => s.on && s.x === a[0] && s.y === a[1]) && this.P.every(p => { const c = p.b.getPosition(); return Math.hypot(c.x - a[0], c.y - a[1]) > 2.5; }));
      const a = (free.length ? free : A)[Math.floor(this.rnd() * (free.length || A.length))], o = this.S.find(s => !s.on); if (o) Object.assign(o, { x: a[0], y: a[1], on: 1 }); else this.S.push({ x: a[0], y: a[1], on: 1 });
    }
    m_feast() {
      if (this.ph !== 'play') return;
      for (const s of this.S) if (s.on) { const p = this.eat(s); if (p) { s.on = 0; this.sc[p.i]++; this.ev('eat', s.x, s.y, p.i); this.drop(); } }
      if (this.clock >= this.L.time && this.sc[0] !== this.sc[1]) { this.ph = 'over'; this.pt = 0; this.win = this.sc[0] > this.sc[1] ? 0 : 1; }
    }

    /* ---------- ekran və şəbəkə üçün şəkil ---------- */
    view() {
      const r = v => Math.round(v * 1000) / 1000, ST = { on: 0, dead: 1, home: 2 };
      return {
        t: r(this.t), c: r(this.clock), ph: this.ph, pt: r(this.pt), sc: this.sc.slice(), win: this.win, cp: this.cp, got: this.got ? 1 : 0, de: this.deaths,
        P: this.P.map(p => { const c = p.b.getPosition(), h = p.hold ? p.hold.j.getAnchorA() : null; return [r(c.x), r(c.y), r(p.b.getAngle()), r(clamp(p.j.getJointTranslation(), 0, EXT)), r(p.b.getAngularVelocity()), p.dir, ST[p.st], p.in.g ? 1 : 0, h ? r(h.x) : null, h ? r(h.y) : null]; }),
        D: this.D.map(d => { const c = d.b.getPosition(); return [r(c.x), r(c.y), r(d.b.getAngle())]; }),
        S: this.S.map(s => [s.x, s.y, s.on]), fx: this.fx.slice()
      };
    }
  }

  /* ---------- bot: istənilən meylə fırlanır, yerə dəyəndə pəncələri açır ---------- */
  const BL = [{ re: .26, no: .38, kk: .5 }, { re: .13, no: .16, kk: .85 }, { re: .05, no: .04, kk: 1 }];
  function Bot(S, p, lv) {
    const A = p.ai, B = BL[lv], c = p.b.getPosition(), v = p.b.getLinearVelocity(), a = wrap(p.b.getAngle()), w = p.b.getAngularVelocity(), q = S.P[1 - p.i], I = { d: 0, j: 0, g: 0 };
    if ((A.t -= DT) <= 0) {
      A.t = B.re * (.7 + S.rnd() * .6); A.k = A.l = null; A.g = A.nj = 0; let tx = c.x, ty = c.y;
      if (S.mode === 'hoop') {
        const s = p.i ? -1 : 1, b = S.D[0].b.getPosition(), hx = s * (S.L.hoop.board + S.L.hoop.rim) / 2, held = p.hold && p.hold.b === S.D[0].b;
        if (held) { tx = hx - s * .5; A.g = p.hold.t < 6; if (Math.abs(hx - c.x) < 1) tx = hx - s * 3; }
        else { tx = b.x - s * (s * (b.x - c.x) > .2 ? .7 : 1.8); A.g = lv > 0 && Math.hypot(b.x - c.x, b.y - c.y) < 1.7 && !p.hc; 
          /* Yerdəki topu götürmək üçün başını topa tərəf əyir */
          if ((lv > 0 || S.rnd() < .3) && b.y > -1.9 && c.y > b.y - 1.3 && Math.abs(b.x - c.x) < 1.7 && !p.hc) { A.k = Math.sign(b.x - c.x) * 1.8; A.nj = 1; A.g = 1; } }
      } else if (S.mode === 'feast') {
        const s = S.S.filter(o => o.on).sort((m, n) => Math.hypot(m.x - c.x, (m.y - c.y) * 1.5) - Math.hypot(n.x - c.x, (n.y - c.y) * 1.5))[0];
        if (s) {
          tx = s.x; ty = s.y; const e = Math.sign(Math.abs(s.x) > 1 ? s.x : c.x) || 1, low = c.y > -2.7, x = e * c.x;
          /* Yuxarıdakı kolbasa: əvvəl yan lövhəyə, oradan ortaya; ±9 batutla */
          if (Math.abs(s.x) < 9 && s.y < -2.5 && low) { tx = e * 4; if (x > 3.2 && x < 4.7) A.l = e * .4; }
          else if (Math.abs(s.x) < 5 && s.y < -4 && c.y > -4.4 && x > 3) { tx = e * 5.4; if (x < 6.2) A.l = -e * (Math.abs(s.x) > 1 ? .25 : .5); }
        }
      }
      else if (S.mode === 'isle') {
        const o = q.b.getPosition(), dx = o.x - c.x, E = S.L.half; tx = Math.abs(o.x) > E - 2.4 ? o.x - Math.sign(o.x) * 1.2 : o.x;
        if (Math.abs(c.x + v.x * [.15, .3, .4][lv]) > E - 1) tx = 0;
        else if (q.st === 'on' && Math.abs(dx) < 1.75 && Math.abs(o.y - c.y) < 1.2 && S.rnd() < B.kk) A.k = -Math.sign(dx) * 1.25; else if (q.st !== 'on') tx = 0;
      } else { tx = c.x + 5; }
      /* Dörd saniyə yerində qalıbsa, bir az kənara gedir */
      if (A.sx == null || Math.abs(c.x - A.sx) > 1.6) { A.sx = c.x; A.st = S.t; } else if (S.t - A.st > 4) { A.esc = S.t + .9; A.ex = (S.rnd() < .5 ? -1 : 1) * 5; A.sx = null; }
      if (S.t < A.esc) { tx = c.x + (Math.abs(c.x + A.ex) > (S.L.half || 9) - 1 ? -A.ex : A.ex); A.k = A.l = null; }
      A.dx = tx - c.x; A.n = (S.rnd() - .5) * B.no * 2;
    }
    let want = A.k != null ? A.k : A.l != null && p.gr ? A.l + A.n * .4 : clamp(A.dx * .32, -.62, .62) + A.n; if (!p.gr && A.k == null) want = clamp(A.dx * .1, -.25, .25);
    const e = wrap(want - a), u = e - w * .1; if (Math.abs(u) > .1) I.d = clamp(u * 3, -1, 1);
    if (A.j > 0) { A.j -= DT; I.j = 1; } else if (A.j > -.12) A.j -= DT;
    else if (A.nj) A.j = -.12; else if (A.k != null ? Math.abs(e) < .35 : p.gr && Math.abs(e) < .3 && (Math.abs(A.dx) > .35 || A.l != null || S.mode === 'hoop')) { A.j = .16; I.j = 1; }
    if (S.mode === 'hoop' && A.g && p.hold && p.hold.b === S.D[0].b) {
      /* Topu elə anda buraxır ki, uçuşun sonu səbətə düşsün */
      const o = p.hold.b, b = o.getPosition(), u = o.getLinearVelocity(), h = S.L.hoop, q = u.y * u.y - 2 * G * (b.y - h.y), s = p.i ? -1 : 1;
      if (q > 0) { const x = s * (b.x + u.x * (Math.sqrt(q) - u.y) / G); if (x > h.rim + .45 && x < h.board - .3 && S.rnd() < [.05, .16, .6][lv]) { A.g = 0; p.hc = .5; } }
    }
    I.g = A.g ? 1 : 0; p.in = I;
  }

  root.TM = { Sim, DT, EXT, WIN, wrap, clamp, rng };
})(typeof window !== 'undefined' ? window : globalThis);
