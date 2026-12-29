/* MOYKA — biznesin simulyasiyası. DOM-suz, həm brauzerdə, həm də node-da işləyir (sınaq üçün).
   Onlayn otaqda yalnız otağı quran (biznesin sahibi) hesablayır; qonaqlar onun vəziyyətini görür. */
(function (R) {
  'use strict';
  const MY = R.MY, D = MY.D;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const pad = n => (n < 10 ? '0' : '') + n;
  const dayKey = t => { const d = new Date(t); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  const prevKey = k => { const [y, m, d] = k.split('-').map(Number); return dayKey(new Date(y, m - 1, d - 1, 12).getTime()); };
  const byId = (list, id) => list.find(x => x.id === id);

  function newBranch(site) { return { site, fix: {}, exp: {}, deco: {}, paint: -1 }; }
  function fresh() {
    const tools = {}; D.TOOL_ORDER.forEach(k => { tools[k] = D.TOOLS[k].opt ? -1 : 0; });
    return { v: 1, money: 25, earned: 0, washed: 0, tools, stock: D.STOCK0, auto: 0, br: [newBranch(0)], cur: 0,
      d: { day: '', n: 0, today: 0, ok: 0 }, streak: 0, bonus: 0, tasks: [], seen: 0, angry: 0, tips: 0, first: 1 };
  }
  /* Köhnə və ya zədəli yaddaşı təhlükəsiz formaya salır */
  function sane(s) {
    const f = fresh(); if (!s || typeof s !== 'object') return f;
    const o = Object.assign(f, s); o.tools = Object.assign(fresh().tools, s.tools || {});
    D.TOOL_ORDER.forEach(k => { const L = D.TOOLS[k].lv.length, min = D.TOOLS[k].opt ? -1 : 0; o.tools[k] = clamp(Math.round(+o.tools[k] || 0), min, L - 1); });
    if (!Array.isArray(o.br) || !o.br.length) o.br = [newBranch(0)];
    o.br = o.br.slice(0, D.SITES.length).map((b, i) => Object.assign(newBranch(i), b, { site: i, fix: Object.assign({}, b && b.fix), exp: Object.assign({}, b && b.exp), deco: Object.assign({}, b && b.deco) }));
    o.cur = clamp(o.cur | 0, 0, o.br.length - 1); o.money = Math.max(0, Math.floor(+o.money || 0)); o.stock = Math.max(0, o.stock | 0);
    o.d = Object.assign({ day: '', n: 0, today: 0, ok: 0 }, o.d); if (!Array.isArray(o.tasks)) o.tasks = [];
    return o;
  }

  /* ---------- hesablamalar (UI də işlədir) ---------- */
  const prestige = b => D.FIX.concat(D.EXP, D.DECO).reduce((a, x) => a + ((b.fix[x.id] || b.exp[x.id] || b.deco[x.id]) ? x.pr : 0), 0);
  const starsOf = b => { const p = prestige(b); let s = 0; D.STAR_AT.forEach(t => { if (p >= t) s++; }); return s; };
  const baysOf = b => b.exp.bay4 ? 4 : b.exp.bay3 ? 3 : b.exp.bay2 ? 2 : 1;
  const power = (S, tool) => { const l = S.tools[tool]; return l < 0 ? 0 : D.TOOLS[tool].lv[l][2]; };
  const speedOf = b => (b.fix.drain ? 1.1 : 1) * (b.fix.floor ? 1.1 : 1);
  const passiveOf = b => D.PASSIVE * starsOf(b) * baysOf(b);        // saatda
  const avgPay = b => 8.5 * D.STAR_MULT[starsOf(b) - 1];
  const tunnelRate = b => b.exp.tunnel ? 3600 / D.TUN_T * avgPay(b) * D.TUN_PAY : 0; // saatda
  const stageWork = (c, s) => D.STAGES[s].work * (D.BASE_STAGES.includes(s) ? [1, 1.3, 1.6][c.dirt - 1] : 1);

  /* Mağaza siyahısı: hər şey öz vəziyyəti ilə (UI üçün) */
  function catalog(S) {
    const b = S.br[S.cur], st = starsOf(b), out = [];
    const lock = (x, have) => { if (x.req && !have(x.req)) return 'Əvvəlcə: ' + (byId(D.FIX.concat(D.EXP), x.req) || {}).name; if (x.need && !have(x.need)) return 'Əvvəlcə: ' + byId(D.EXP, x.need).name; if (x.stars && st < x.stars) return x.stars + ' ulduz lazımdır'; return ''; };
    const has = id => !!(b.fix[id] || b.exp[id] || b.deco[id]);
    D.FIX.forEach(x => out.push({ id: 'fix:' + x.id, cat: 'fix', name: x.name, desc: x.desc, cost: x.cost, done: !!b.fix[x.id], lock: lock(x, has), pr: x.pr }));
    D.EXP.forEach(x => out.push({ id: 'exp:' + x.id, cat: 'exp', name: x.name, desc: x.desc, cost: x.cost, done: !!b.exp[x.id], lock: lock(x, has), pr: x.pr }));
    D.TOOL_ORDER.forEach(k => {
      const T = D.TOOLS[k], l = S.tools[k], nx = T.lv[l + 1];
      out.push({ id: 'tool:' + k, cat: 'tool', name: nx ? nx[0] : T.lv[l][0], cur: l >= 0 ? T.lv[l][0] : '', desc: T.desc || (T.name + ' işi ' + (nx ? Math.round(nx[2] / Math.max(1e-9, T.lv[Math.max(0, l)][2]) * 100 - 100) + '% tez gedir' : '')), cost: nx ? nx[1] : 0, done: !nx, lvl: l + 1, max: T.lv.length - (T.opt ? 0 : 1), lock: '', icon: T.icon });
    });
    D.SUP.forEach(x => out.push({ id: 'sup:' + x.id, cat: 'sup', name: x.name, desc: x.desc, cost: x.cost, done: !!(x.once && S.auto), lock: '' }));
    D.DECO.forEach(x => out.push({ id: 'deco:' + x.id, cat: 'deco', name: x.name, desc: x.desc, cost: x.cost, done: !!b.deco[x.id], lock: '', pr: x.pr }));
    D.PAINTS.forEach((p, i) => out.push({ id: 'paint:' + i, cat: 'deco', name: 'Divar rəngi: ' + p[0], desc: 'Divarlar bu rəngə boyanır', cost: D.PAINT_COST, done: b.paint === i, lock: b.fix.walls ? '' : 'Əvvəlcə: Divarları boyayın', color: p[1] }));
    D.SITES.forEach((x, i) => {
      if (!i) return; const own = i < S.br.length, next = i === S.br.length; let lk = '';
      if (!own && !next) lk = 'Əvvəlcə: ' + D.SITES[i - 1].name;
      else if (next && S.d.n < x.days) lk = `${x.days} iş günü lazımdır (indi ${S.d.n})`;
      else if (next && st < x.stars) lk = `Bu moykada ${x.stars} ulduz lazımdır`;
      out.push({ id: 'br:' + i, cat: 'br', name: x.name + ' şöbəsi', desc: own ? (S.cur === i ? 'Hazırda buradasınız' : 'Açıqdır. Keçmək üçün toxunun') : `Yeni həyət. Açılmış şöbə siz başqa yerdə olanda da qazandırır`, cost: own ? 0 : x.cost, done: own, here: S.cur === i, lock: own ? '' : lk, days: x.days });
    });
    out.unshift({ id: 'br:0', cat: 'br', name: D.SITES[0].name, desc: S.cur === 0 ? 'Hazırda buradasınız' : 'İlk moykanız. Keçmək üçün toxunun', cost: 0, done: true, here: S.cur === 0, lock: '' });
    return out;
  }

  /* ---------- simulyasiya ---------- */
  function create(save, now) {
    const S = sane(save), self = { S, R: null, ev: [], rv: 1 };
    let uid = 1, frac = 0;
    const R0 = () => ({ bays: [0, 1, 2, 3].map(() => ({ ph: 0, t: 0, car: null })), q: [], spawn: 4, tun: { t: 0, car: null }, pas: 0 });
    self.R = R0();
    const emit = e => { self.ev.push(e); };
    const bump = () => { self.rv++; };
    const br = () => S.br[S.cur];
    const give = (v, why) => { if (v <= 0) return; S.money += v; S.earned += v; taskAdd('earn', v); };

    function taskAdd(k, v) { S.tasks.forEach((t, i) => { if (t.k === k && !t.done) { t.got = Math.min(t.n, t.got + v); if (t.got >= t.n) { t.done = 1; const r = Math.round(t.rew * (1 + 0.25 * (starsOf(br()) - 1))); S.money += r; emit({ k: 'task', i, v: r }); } } }); }
    function newTasks() {
      const pool = D.TASKS.filter(t => !t.need || (t.need === 'addon' && (S.tools.vac >= 0 || S.tools.wax >= 0)));
      const pick = []; const used = new Set();
      while (pick.length < 3 && used.size < pool.length) { const i = Math.floor(Math.random() * pool.length); if (used.has(i)) continue; used.add(i); const t = pool[i]; if (pick.some(p => p.k === t.k)) continue; pick.push(t); }
      const m = S.washed > 60 ? 1.6 : 1; S.tasks = pick.map(t => ({ k: t.k, n: Math.round(t.n * (t.k === 'buy' ? 1 : m)), got: 0, rew: Math.round(t.rew * m), done: 0 }));
    }
    function day(now) {
      const k = dayKey(now); if (S.d.day === k) return false;
      S.streak = S.d.day && prevKey(k) === S.d.day ? S.streak + 1 : 1;
      S.bonus = Math.round(D.BONUS[Math.min(S.streak, D.BONUS.length) - 1] * (1 + 0.25 * (starsOf(br()) - 1)));
      S.d = { day: k, n: S.d.n, today: 0, ok: 0 }; newTasks(); bump(); emit({ k: 'day' }); return true;
    }
    self.day = day;
    self.claim = () => { if (!S.bonus) return 0; const v = S.bonus; S.money += v; S.bonus = 0; bump(); return v; };

    /* Oflayn qazanc: avtomat tunel və digər şöbələr */
    self.offline = now => {
      const sec = Math.min(D.OFF_CAP, Math.max(0, (now - (S.seen || now)) / 1000)); S.seen = now; if (sec < 120) return null;
      let tun = tunnelRate(br()) * sec / 3600 * D.OFF_RATE, pas = 0;
      S.br.forEach((b, i) => { if (i !== S.cur) pas += passiveOf(b) * sec / 3600 * D.OFF_RATE; });
      tun = Math.floor(tun); pas = Math.floor(pas); if (tun + pas <= 0) return null;
      S.money += tun + pas; S.earned += tun + pas; bump(); return { sec, tun, pas };
    };

    function pickCar() {
      const st = starsOf(br()), pool = D.CARS.filter(c => c.st <= st), w = pool.map((c, i) => i === 1 ? 3 : c.st > 1 ? 1.4 : 2);
      let r = Math.random() * w.reduce((a, b) => a + b, 0), ty = 0; for (let i = 0; i < pool.length; i++) { r -= w[i]; if (r <= 0) { ty = D.CARS.indexOf(pool[i]); break; } }
      const dr = Math.random(), dirt = dr < .5 ? 1 : dr < .85 ? 2 : 3, st2 = D.BASE_STAGES.slice();
      if (S.tools.vac >= 0 && Math.random() < .45) st2.push('vac');
      if (S.tools.wax >= 1 && Math.random() < .35) st2.push('polish'); else if (S.tools.wax >= 0 && Math.random() < .4) st2.push('wax');
      return { id: uid++, ty, col: Math.floor(Math.random() * D.COLORS.length), dirt, st: st2, si: 0, pr: 0, t: 0, sh: -1 };
    }
    const patience = () => (br().fix.roof ? 1.2 : 1);
    const qMax = () => br().fix.bench ? 4 : 2;
    const arriveEvery = () => { const b = br(), st = starsOf(b); return Math.max(4, (24 - 3.2 * (st - 1) - (b.fix.sign ? 4 : 0)) / (1 + 0.4 * (baysOf(b) - 1))); };
    const bayPat = () => 75 * patience() + (br().fix.bench ? 20 : 0);
    const qPat = () => 50 * patience() + (br().fix.bench ? 40 : 0);

    function stageStart(c) {
      if (c.st[c.si] === 'soap' && c.sh < 0) {
        if (S.stock <= 0 && S.auto && S.money >= 30) { S.money -= 30; S.stock += 40; emit({ k: 'auto' }); }
        if (S.stock > 0) { S.stock--; c.sh = 1; } else { c.sh = 0; emit({ k: 'nostock' }); }
        bump();
      }
    }
    function finish(i, c) {
      const b = br(), T = D.CARS[c.ty], m = D.STAR_MULT[starsOf(b) - 1];
      let add = 0, nadd = 0; c.st.forEach(s => { if (D.STAGES[s].pay) { add += D.STAGES[s].pay; nadd++; } });
      const pay = Math.round((T.base * [1, 1.25, 1.5][c.dirt - 1] + add + (b.fix.cafe ? 2.5 : 0)) * m);
      const f = c.t / bayPat(), tip = f < .5 ? Math.round(pay * .2) : f < .75 ? Math.round(pay * .1) : 0;
      give(pay + tip); S.washed++; S.d.today++; if (tip) { S.tips++; taskAdd('tip', 1); }
      taskAdd('wash', 1); if (nadd) taskAdd('addon', nadd); if (f < .5) taskAdd('perfect', 1);
      if (!S.d.ok && S.d.today >= D.DAY_CARS) { S.d.ok = 1; S.d.n++; emit({ k: 'workday', n: S.d.n }); }
      emit({ k: 'pay', b: i, v: pay, tip }); bump();
    }

    /* ps: [{seat, x, z, work, bay}] — hər oyunçunun vəziyyəti. dt saniyə */
    self.tick = (dt, ps, now) => {
      if (now) day(now);
      const b = br(), nb = baysOf(b), Rr = self.R, sp = speedOf(b), gl = power(S, 'gloves');
      // yeni müştəri
      Rr.spawn -= dt;
      if (Rr.spawn <= 0) { Rr.spawn = arriveEvery() / (1 + 0.45 * (Math.min(4, ps.length || 1) - 1)) * (0.75 + Math.random() * 0.5); if (Rr.q.length < qMax()) { Rr.q.push({ car: pickCar(), w: 0 }); emit({ k: 'arrive' }); } }
      // növbə: gözləyənlər boş yerə keçir
      for (let i = 0; i < nb; i++) { const y = Rr.bays[i]; if (y.ph === 0 && Rr.q.length) { const q = Rr.q.shift(); y.ph = 1; y.t = 0; y.car = q.car; y.car.t = q.w * 0.5; } }
      Rr.q.forEach(q => { q.w += dt; }); const before = Rr.q.length; Rr.q = Rr.q.filter(q => q.w < qPat()); if (Rr.q.length < before) { S.angry++; emit({ k: 'angry', q: 1 }); }
      // yuma yerləri
      Rr.bays.forEach((y, i) => {
        if (i >= nb) { y.ph = 0; y.car = null; return; }
        y.t += dt;
        if (y.ph === 1 && y.t >= D.IN_T) { y.ph = 2; y.t = 0; stageStart(y.car); }
        else if (y.ph === 3 && y.t >= D.OUT_T) { y.ph = 0; y.t = 0; y.car = null; }
        else if (y.ph === 2) {
          const c = y.car; c.t += dt;
          if (c.t > bayPat()) { y.ph = 3; y.t = 0; S.angry++; emit({ k: 'angry', b: i }); return; }
          const s = c.st[c.si], tool = D.STAGES[s].tool; let pw = 0;
          ps.forEach(p => { if (p.work && p.bay === i && near(p, i, c)) pw += power(S, tool); });
          if (pw > 0) {
            if (s === 'soap' && c.sh === 0) pw *= 0.3;
            c.pr += pw * gl * sp * dt;
            const W = stageWork(c, s);
            if (c.pr >= W) { c.pr = 0; c.si++; if (c.si >= c.st.length) { finish(i, c); y.ph = 3; y.t = 0; } else { stageStart(c); emit({ k: 'stage', b: i }); } }
          }
        }
      });
      // avtomat tunel
      if (b.exp.tunnel) { const t = Rr.tun; t.t += dt; if (t.t >= D.TUN_T) { t.t = 0; const v = Math.round(avgPay(b) * D.TUN_PAY * (0.8 + Math.random() * 0.4)); give(v); emit({ k: 'tun', v }); bump(); } }
      // digər şöbələr
      let pas = 0; S.br.forEach((x, i) => { if (i !== S.cur) pas += passiveOf(x) / 3600 * dt; });
      if (pas) { frac += pas; if (frac >= 1) { const v = Math.floor(frac); frac -= v; give(v); bump(); Rr.pas += v; } }
    };
    function near(p, i, c) {
      const T = D.CARS[c.ty], dx = Math.max(0, Math.abs(p.x - D.SLOTS[i]) - T.W / 2), dz = Math.max(0, Math.abs(p.z - D.BAY_Z) - T.L / 2);
      return dx * dx + dz * dz <= D.REACH * D.REACH;
    }
    self.near = near;

    /* Alış: id 'fix:trash', 'tool:water', 'br:1' … Uğurlu olanda {ok:true} */
    self.buy = id => {
      const [cat, k] = String(id).split(':'), b = br(), st = starsOf(b);
      const pay = c => { if (S.money < c) return false; S.money -= c; return true; };
      const done = (msg, extra) => { taskAdd('buy', 1); bump(); emit(Object.assign({ k: 'buy', id, msg }, extra)); return { ok: true, msg }; };
      const no = msg => ({ ok: false, msg });
      const it = catalog(S).find(x => x.id === id); if (!it) return no('Belə şey yoxdur');
      if (cat === 'br') {
        const i = +k; if (i < S.br.length) { if (i === S.cur) return no('Artıq buradasınız'); S.cur = i; self.R = R0(); bump(); emit({ k: 'move', i }); return { ok: true, msg: D.SITES[i].name + ' şöbəsinə keçdiniz' }; }
        if (it.lock) return no(it.lock); if (!pay(it.cost)) return no('Pul çatmır');
        S.br.push(newBranch(i)); S.cur = i; self.R = R0(); return done(D.SITES[i].name + ' şöbəsi açıldı!', { open: i });
      }
      if (it.done && cat !== 'sup') return no('Artıq alınıb');
      if (it.done) return no('Artıq alınıb');
      if (it.lock) return no(it.lock);
      if (!pay(it.cost)) return no('Pul çatmır');
      if (cat === 'fix') b.fix[k] = 1; else if (cat === 'exp') b.exp[k] = 1; else if (cat === 'deco') b.deco[k] = 1;
      else if (cat === 'paint') b.paint = +k;
      else if (cat === 'tool') S.tools[k]++;
      else if (cat === 'sup') { const x = byId(D.SUP, k); if (x.once) S.auto = 1; else S.stock += x.add; }
      const ns = starsOf(b); return done(it.name, ns > st ? { star: ns } : {});
    };

    /* Şəbəkə üçün yığcam görünüş: yuma yerləri, növbə, tunel */
    self.view = () => {
      const Rr = self.R, car = c => c ? [c.id, c.ty, c.col, c.dirt, c.si, +(c.pr / stageWork(c, c.st[Math.min(c.si, c.st.length - 1)])).toFixed(2), c.st.join(','), +(c.t / bayPat()).toFixed(2), c.sh] : 0;
      return { b: Rr.bays.map(y => [y.ph, +y.t.toFixed(2), car(y.car)]), q: Rr.q.map(q => [q.car.id, q.car.ty, q.car.col, q.car.dirt, +(q.w / qPat()).toFixed(2)]), tn: +Rr.tun.t.toFixed(1) };
    };
    self.dump = () => JSON.parse(JSON.stringify(S));
    return self;
  }

  MY.Sim = { create, fresh, sane, catalog, starsOf, prestige, baysOf, power, passiveOf, tunnelRate, dayKey, prevKey, stageWork };
  if (typeof module !== 'undefined') module.exports = MY;
})(typeof window !== 'undefined' ? window : globalThis);
