/* BUTULKA — oyunun qaydaları. Yalnız otağı quranda işləyir, qalanları hazır vəziyyəti alır.
   Bucaqlar dərəcə ilə, yuxarıdan saat əqrəbi istiqamətində. k-cı yer k * 360 / n bucağındadır.
   Butulkanın ağzı (ön) kimə baxırsa, o cavab verir; dibi (arxa) kimə baxırsa, o soruşur. */
(function () {
  'use strict';
  const MIN = 2, MAX = 12, TIME = { idle: 30, pick: 25, ask: 90, ans: 150, judge: 30, res: 6 };
  const mod = (a, b) => ((a % b) + b) % b;
  const text = (v, n) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n);
  /* Verilən bucağa ən yaxın yer */
  const near = (ang, n) => mod(Math.round(ang / (360 / n)), n);

  class Game {
    constructor(opt, rnd) {
      this.rnd = rnd || Math.random; this.P = []; this.order = []; this.ph = 'lobby'; this.max = 20; this.mix = 3; this.no = 0;
      this.ang = 90; this.end = 0; this.used = {}; this.clear(); if (opt) this.setup(opt);
    }
    clear() { this.round = 0; this.spinner = this.asker = this.ans = this.last = null; this.kind = this.q = this.a = ''; this.res = null; this.spin = null; }
    setup(o) { if ([0, 10, 20, 30].includes(o.max)) this.max = o.max; if ([0, 1, 3].includes(o.mix)) this.mix = o.mix; }
    get(id) { return this.P.find(p => p.id === id); }
    live() { return this.P.filter(p => !p.gone); }
    busy() { return ['spin', 'pick', 'ask', 'ans', 'judge', 'res'].includes(this.ph); }
    add(id, name) {
      if (this.live().length >= MAX) return null;
      const b = text(name, 20) || 'Oyunçu'; let nm = b, q = 2; while (this.live().some(p => p.name === nm)) nm = b.slice(0, 17) + ' ' + q++;
      const p = { id, name: nm, score: 0, did: 0, away: false, gone: false }; this.P.push(p); if (!this.busy()) this.sync(); if (this.ph === 'wait') this.next(); return p;
    }
    /* Tur gedə-gedə yerlər tərpənmir: çıxan və yeni gələn oyunçular növbəti turda nəzərə alınır */
    remove(id) {
      const p = this.get(id); if (!p) return; p.gone = true;
      if (!this.busy()) { this.sync(); if (this.ph === 'idle' && (this.spinner === id || this.order.length < MIN)) this.next(); }
      else if (this.ph !== 'spin' && this.ph !== 'res' && (id === this.asker || id === this.ans)) this.next();
    }
    sync() { this.P = this.P.filter(p => !p.gone); this.order = this.order.filter(id => this.get(id)); this.P.forEach(p => { if (!this.order.includes(p.id)) this.order.push(p.id); }); }
    start(now) { if (this.live().length < MIN || !['lobby', 'end'].includes(this.ph)) return false; this.clear(); this.no++; this.P.forEach(p => { p.score = p.did = 0; }); this.now = now; this.next(); return true; }
    stop() { if (this.ph !== 'lobby' && this.ph !== 'end') { this.sync(); this.ph = 'end'; this.end = 0; } }
    lobby() { this.sync(); this.clear(); this.ph = 'lobby'; this.end = 0; }
    go(ph) { this.ph = ph; this.end = TIME[ph] ? this.now + TIME[ph] * 1000 : 0; }
    next() {
      const prev = this.ans; this.sync(); this.asker = this.ans = null; this.kind = this.q = this.a = ''; this.res = null; this.spin = null;
      if (this.max && this.round >= this.max) { this.ph = 'end'; this.end = 0; return; }
      if (this.order.length < MIN) { this.go('wait'); return; }
      if (this.mix && this.round && this.round % this.mix === 0 && this.order.length > 3 && this.mixed !== this.round) { this.mixed = this.round; this.shuffle(); }
      const ok = this.P.filter(p => !p.away), pool = ok.length ? ok : this.P;
      this.spinner = pool.some(p => p.id === prev) ? prev : pool[Math.floor(this.rnd() * pool.length)].id; this.go('idle');
    }
    shuffle() { const o = this.order; for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(this.rnd() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } }
    /* Butulkanın dayanacağı bucaq: iki oyunçunun düz arasında qalmır, hər iki ucun kimə baxdığı aydın görünür */
    target() {
      const n = this.order.length, w = 360 / n; let r;
      for (let k = 0; k < 60; k++) {
        const i = Math.floor(this.rnd() * n), s = this.rnd() < .5 ? -1 : 1, d = n % 2 ? s * w * (.2 + .1 * this.rnd()) : s * Math.min(18, w * .24) * this.rnd(), ang = mod(i * w + d, 360);
        r = { ang, ans: this.order[near(ang, n)], asker: this.order[near(ang + 180, n)] };
        const a = this.get(r.ans), b = this.get(r.asker); if (a.away || b.away || a.gone || b.gone) continue;
        if (n > 2 && r.ans === this.last && this.rnd() < .7) continue; break;
      }
      return r;
    }
    whirl(pow, dir) {
      pow = Math.max(0, Math.min(1, +pow || 0)); dir = dir < 0 ? -1 : 1; const t = this.target(), d = mod((t.ang - this.ang) * dir, 360), turns = 4 + Math.round(pow * 4);
      this.spin = { from: this.ang, to: this.ang + dir * (360 * turns + d), dur: Math.round(3800 + pow * 2200), t0: this.now }; this.ang = t.ang;
      this.asker = t.asker; this.ans = t.ans; this.last = t.ans; this.round++; this.ph = 'spin'; this.end = this.now + this.spin.dur + 700;
    }
    card(kind) {
      const L = (window.CARDS || {})[kind] || ['?'], u = this.used[kind] = this.used[kind] || []; if (u.length > L.length * .7) u.splice(0, u.length >> 1);
      let i, k = 0; do i = Math.floor(this.rnd() * L.length); while (u.includes(i) && ++k < 80); u.push(i); return L[i];
    }
    /* Oyunçunun addımı. Yalnız növbəsi olan oyunçudan və düzgün mərhələdə qəbul olunur */
    act(id, m, now) {
      this.now = now; const p = this.get(id); if (!p || p.gone || !m) return false;
      if (m.a === 'spin' && this.ph === 'idle' && id === this.spinner) { this.whirl(m.pow, m.dir); return true; }
      if (m.a === 'pick' && this.ph === 'pick' && id === this.ans && (m.kind === 'd' || m.kind === 'c')) { this.kind = m.kind; this.go('ask'); return true; }
      if (m.a === 'ask' && this.ph === 'ask' && id === this.asker) { const q = text(m.q, 200); if (!q && !m.voice) return false; this.q = q; this.go('ans'); return true; }
      if (m.a === 'ans' && this.ph === 'ans' && id === this.ans) { if (m.no) { this.finish('no'); return true; } const a = text(m.txt, 240); if (!a && !m.voice) return false; this.a = a; this.go('judge'); return true; }
      if (m.a === 'judge' && this.ph === 'judge' && id === this.asker) { this.finish(m.ok ? 'ok' : 'bad'); return true; }
      return false;
    }
    finish(how) {
      const a = this.get(this.ans), b = this.get(this.asker), pts = how === 'ok' ? this.kind === 'c' ? 2 : 1 : 0; if (a) { a.score += pts; a.did++; } if (b) b.did++;
      this.res = { how, pts }; this.go('res');
    }
    tick(now) {
      this.now = now; if (!this.end || now < this.end) return false;
      if (this.ph === 'idle') this.whirl(.4, 1);
      else if (this.ph === 'spin') { const a = this.get(this.ans), b = this.get(this.asker); if (!a || !b || a.gone || b.gone) { this.round--; this.next(); } else this.go('pick'); }
      else if (this.ph === 'pick') { this.kind = this.rnd() < .5 ? 'd' : 'c'; this.go('ask'); }
      else if (this.ph === 'ask') { this.q = this.card(this.kind); this.go('ans'); }
      else if (this.ph === 'ans') this.finish('late');
      else if (this.ph === 'judge') this.finish('ok');
      else if (this.ph === 'res') this.next();
      else return false;
      return true;
    }
    view(now) {
      const s = this.spin;
      return {
        ph: this.ph, no: this.no, round: this.round, max: this.max, mix: this.mix, left: this.end ? Math.max(0, Math.round(this.end - now)) : 0, all: (TIME[this.ph] || 0) * 1000,
        P: this.P.filter(p => !p.gone || this.order.includes(p.id)).map(p => [p.id, p.name, p.score, p.did, p.away || p.gone ? 1 : 0]), order: this.order.slice(), ang: this.ang,
        spin: this.ph === 'spin' && s ? { from: s.from, to: s.to, dur: s.dur, el: Math.max(0, Math.round(now - s.t0)) } : null,
        spinner: this.spinner, asker: this.ph === 'spin' ? null : this.asker, ans: this.ph === 'spin' ? null : this.ans, kind: this.kind, q: this.q, a: this.a, res: this.res
      };
    }
    /* Otağı quran səhifəni yeniləyibsə, oyun qaldığı turdan davam edir */
    save() { return { P: this.live(), order: this.order, round: this.round, max: this.max, mix: this.mix, no: this.no, ang: this.ang, last: this.last, ph: this.ph === 'lobby' || this.ph === 'end' ? 'lobby' : 'on' }; }
    static load(s, now) { const g = new Game(); ['P', 'order', 'round', 'max', 'mix', 'no', 'ang', 'last'].forEach(k => { g[k] = s[k]; }); g.now = now; if (s.ph === 'on') g.next(); return g; }
  }
  window.Butulka = { Game, MIN, MAX, near, mod, text };
})();
