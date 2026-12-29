/* MOYKA 2 — biznesin və maşın səthinin simulyasiyası. DOM-suz, həm brauzerdə, həm də node-da işləyir (sınaq üçün).
   Onlayn otaqda yalnız otağı quran (biznesin sahibi) hesablayır; qonaqlar onun vəziyyətini görür.
   Maşının səthi NU×NV xanadır, hər xanada 4 qat var: d palçıq, f köpük, w su, x mum (0..1). */
(function (R) {
  'use strict';
  const MY = R.MY, D = MY.D;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const pad = n => (n < 10 ? '0' : '') + n;
  const dayKey = t => { const d = new Date(t); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  const prevKey = k => { const [y, m, d] = k.split('-').map(Number); return dayKey(new Date(y, m - 1, d - 1, 12).getTime()); };
  const byId = (list, id) => list.find(x => x.id === id);
  const NC = D.NU * D.NV;

  /* təkrarlanan təsadüf: maşının toxumu eyni palçığı hər cihazda eyni çəkir */
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  /* ---------- maşının səthi ---------- */
  /* Əl çatan hüceyrələr (D.REACH, bitlər) — boşluqlar qonşularla doldurulur */
  const reachC = {};
  function reach(ty) {
    if (ty == null || ty < 0 || !D.REACH || !D.REACH[ty]) return null; if (reachC[ty]) return reachC[ty];
    let s; try { s = typeof atob === 'function' ? atob(D.REACH[ty]) : Buffer.from(D.REACH[ty], 'base64').toString('binary'); } catch (e) { return null; }
    const a = new Uint8Array(NC); for (let n = 0; n < NC; n++) a[n] = (s.charCodeAt(n >> 3) >> (n & 7)) & 1;
    const o = new Uint8Array(NC); for (let j = 0; j < D.NV; j++) for (let i = 0; i < D.NU; i++) { const n = j * D.NU + i; if (j === 0 || j === D.NV - 1) continue; const nb = (i > 0 ? a[n - 1] : 1) + (i < D.NU - 1 ? a[n + 1] : 1) + a[n - D.NU] + a[n + D.NU]; o[n] = a[n] || nb >= 3 ? 1 : 0; }
    return (reachC[ty] = o);
  }
  function grid(seed, dirt, ty) {
    const r = rng(seed), g = { d: new Float32Array(NC), f: new Float32Array(NC), w: new Float32Array(NC), x: new Float32Array(NC), tires: [0, 0, 0, 0], sh: 0, ty: ty == null ? -1 : ty }, rm = reach(g.ty);
    // bir neçə palçıq ləkəsi + aşağı hissə daha çirkli
    const blobs = []; for (let i = 0; i < 7 + dirt * 3; i++) blobs.push([r(), 0.08 + r() * 0.84, 0.05 + r() * 0.12, 0.08 + r() * 0.22]);
    for (let j = 0; j < D.NV; j++) for (let i = 0; i < D.NU; i++) {
      const u = (i + 0.5) / D.NU, v = (j + 0.5) / D.NV, low = clamp((Math.abs(v - 0.5) * 2 - 0.55) / 0.45, 0, 1), end = clamp((Math.abs(u - 0.5) * 2 - 0.75) / 0.25, 0, 1);
      let b = 0; blobs.forEach(([bu, bv, rr, k]) => { const du = (u - bu) / rr, dv = (v - bv) / (rr * 1.4), q = du * du + dv * dv; if (q < 1) b += k * (1 - q); });
      g.d[j * D.NU + i] = j === 0 || j === D.NV - 1 || (rm && !rm[j * D.NU + i]) ? 0 : clamp(0.5 + 0.1 * dirt + 0.28 * low + 0.12 * end + b + (r() - 0.5) * 0.08, 0.46, 1);   // alt kənar (görünməyən) təmiz
    }
    return g;
  }
  const NOFOAM = 0.4;   // köpüksüz palçıq bu həddən aşağı getmir (yağlı qat qalır)
  /* Alətin bir zərbəsi: (u,v) mərkəzində radiusu rad (m) olan dairəyə amt (s×güc) qədər təsir.
     car = {L, P}: uzunluq və eninə perimetr (m), xananın ölçüsünü verir */
  function hit(g, tool, u, v, rad, amt, L, P) {
    const du = rad / L * D.NU, dv = rad / P * D.NV, ci = u * D.NU - 0.5, cj = v * D.NV - 0.5;
    const i0 = Math.max(0, Math.floor(ci - du)), i1 = Math.min(D.NU - 1, Math.ceil(ci + du)), j0 = Math.max(0, Math.floor(cj - dv)), j1 = Math.min(D.NV - 1, Math.ceil(cj + dv));
    let ch = 0;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const a = (i - ci) / du, b = (j - cj) / dv, q = a * a + b * b; if (q > 1) continue;
      const k = (1 - q) * amt, n = j * D.NU + i; let d = g.d[n], f = g.f[n], w = g.w[n], x = g.x[n];
      // su: köpüklü yerdə palçığı tam aparır (köpük + yaxalama), köpüksüz yerdə əvvəl tez, sonra yavaş
      if (tool === 'water') { if (f > 0.04) { d = Math.max(0, d - 16 * k); f = Math.max(0.03, f - 5 * k); if (d < 0.05) f = Math.max(0, f - 6 * k); } else { d = d > NOFOAM ? Math.max(NOFOAM, d - 8 * k) : Math.max(0, d - 3 * k); } w = Math.min(1, w + 14 * k); }
      else if (tool === 'foam') { f = Math.min(1, f + (g.sh > 0 ? 12 : 4) * k); w = Math.min(1, w + 10 * k); d = Math.max(0, d - 1.5 * k); }
      else if (tool === 'sponge') { if (f > 0.06) d = Math.max(0, d - 9 * k); else d = Math.max(0, d - 3.2 * k); }
      else if (tool === 'dry') { if (f < 0.2) w = Math.max(0, w - 13 * k); }
      else if (tool === 'wax') { if (w < 0.45 && d < 0.2 && f < 0.15) x = Math.min(1, x + 7 * k); }
      if (d !== g.d[n] || f !== g.f[n] || w !== g.w[n] || x !== g.x[n]) { g.d[n] = d; g.f[n] = f; g.w[n] = w; g.x[n] = x; ch = 1; }
    }
    return ch;
  }
  /* Səthin vəziyyəti: təmiz, quru, mum faizləri və növbəti addım */
  function quality(g, svc) {
    let clean = 0, dry = 0, wax = 0, dirty = 0, raw = 0, foam = 0, wet = 0, dsum = 0, NQ = 0; const rm = reach(g.ty);
    // ən alt kənar sıralar (maşının altı) və əl çatmayan yerlər sayılmır
    for (let n = D.NU; n < NC - D.NU; n++) {
      if (rm && !rm[n]) continue; NQ++;
      const d = g.d[n], f = g.f[n], w = g.w[n];
      dsum += d; if (d < 0.18 && f < 0.12) clean++; if (w < 0.3) dry++; if (g.x[n] > 0.55) wax++;
      if (d >= 0.18) { dirty++; if (f < 0.06) raw++; } if (f >= 0.12) foam++; if (w >= 0.3) wet++;
    }
    NQ = NQ || 1; const q = { clean: clean / NQ, dry: dry / NQ, wax: wax / NQ, tire: (g.tires[0] + g.tires[1] + g.tires[2] + g.tires[3]) / 4, mud: dsum / NQ };
    q.score = q.clean * 0.82 + q.dry * 0.18;
    let s;
    if (raw > NQ * 0.1) s = 'foam';
    else if (dirty > NQ * 0.1 || foam > NQ * 0.1) s = 'rinse';
    else if (wet > NQ * 0.12) s = 'dry';
    else if (svc && svc.wax && q.wax < 0.75) s = 'wax';
    else if (svc && svc.tire && q.tire < 0.85) s = 'tire';
    else s = 'done';
    q.step = s; return q;
  }
  /* şəbəkə üçün: 4 qat bayt kimi */
  function pack(g) { const a = new Uint8Array(NC * 4 + 5); for (let n = 0; n < NC; n++) { a[n] = g.d[n] * 255; a[NC + n] = g.f[n] * 255; a[2 * NC + n] = g.w[n] * 255; a[3 * NC + n] = g.x[n] * 255; } g.tires.forEach((t, i) => { a[4 * NC + i] = t * 255; }); a[4 * NC + 4] = g.sh > 0 ? 1 : 0; let s = ''; for (let i = 0; i < a.length; i++) s += String.fromCharCode(a[i]); return typeof btoa === 'function' ? btoa(s) : Buffer.from(s, 'binary').toString('base64'); }
  function unpack(g, b64) {
    let s; try { s = typeof atob === 'function' ? atob(b64) : Buffer.from(b64, 'base64').toString('binary'); } catch (e) { return false; } if (s.length !== NC * 4 + 5) return false;
    for (let n = 0; n < NC; n++) { g.d[n] = s.charCodeAt(n) / 255; g.f[n] = s.charCodeAt(NC + n) / 255; g.w[n] = s.charCodeAt(2 * NC + n) / 255; g.x[n] = s.charCodeAt(3 * NC + n) / 255; }
    for (let i = 0; i < 4; i++) g.tires[i] = s.charCodeAt(4 * NC + i) / 255; g.sh = s.charCodeAt(4 * NC + 4); return true;
  }

  /* ---------- biznes ---------- */
  function newBranch(site) { return { site, fix: {}, exp: {}, deco: {}, paint: -1, trash: Array(D.TRASH_N).fill(0) }; }
  function fresh() {
    const tools = {}; D.TOOL_ORDER.forEach(k => { tools[k] = D.TOOLS[k].opt ? -1 : 0; });
    return { v: 2, money: 40, earned: 0, washed: 0, tools, stock: D.STOCK0, auto: 0, br: [newBranch(0)], cur: 0,
      d: { day: '', n: 0, today: 0, ok: 0 }, streak: 0, bonus: 0, tasks: [], seen: 0, angry: 0, tips: 0, rate: [0, 0], first: 1 };
  }
  /* Köhnə və ya zədəli yaddaşı təhlükəsiz formaya salır */
  function sane(s) {
    const f = fresh(); if (!s || typeof s !== 'object' || s.v !== 2) return f;
    const o = Object.assign(f, s); o.tools = Object.assign(fresh().tools, s.tools || {});
    D.TOOL_ORDER.forEach(k => { const L = D.TOOLS[k].lv.length, min = D.TOOLS[k].opt ? -1 : 0; o.tools[k] = clamp(Math.round(+o.tools[k] || 0), min, L - 1); });
    if (!Array.isArray(o.br) || !o.br.length) o.br = [newBranch(0)];
    o.br = o.br.slice(0, D.SITES.length).map((b, i) => Object.assign(newBranch(i), b, { site: i, fix: Object.assign({}, b && b.fix), exp: Object.assign({}, b && b.exp), deco: Object.assign({}, b && b.deco), trash: Array.from({ length: D.TRASH_N }, (_, k) => Array.isArray(b && b.trash) && b.trash[k] ? 1 : 0) }));
    o.cur = clamp(o.cur | 0, 0, o.br.length - 1); o.money = Math.max(0, Math.floor(+o.money || 0)); o.stock = Math.max(0, o.stock | 0);
    o.d = Object.assign({ day: '', n: 0, today: 0, ok: 0 }, o.d); if (!Array.isArray(o.tasks)) o.tasks = []; if (!Array.isArray(o.rate) || o.rate.length !== 2) o.rate = [0, 0];
    return o;
  }

  const prestige = b => D.FIX.concat(D.EXP, D.DECO).reduce((a, x) => a + ((b.fix[x.id] || b.exp[x.id] || b.deco[x.id]) ? x.pr : 0), 0);
  const starsOf = b => { const p = prestige(b); let s = 0; D.STAR_AT.forEach(t => { if (p >= t) s++; }); return s; };
  const baysOf = b => b.exp.bay4 ? 4 : b.exp.bay3 ? 3 : b.exp.bay2 ? 2 : 1;
  const tool = (S, k) => { const l = S.tools[k]; return l < 0 ? null : D.TOOLS[k].lv[l]; };
  const speedOf = b => (b.fix.drain ? 1.1 : 1) * (b.fix.floor ? 1.1 : 1);
  const passiveOf = b => D.PASSIVE * starsOf(b) * baysOf(b);        // saatda
  const avgPay = b => 15 * D.STAR_MULT[starsOf(b) - 1];
  const tunnelRate = b => b.exp.tunnel ? 3600 / D.TUN_T * avgPay(b) * D.TUN_PAY : 0; // saatda
  const trashLeft = b => D.TRASH_N - b.trash.filter(Boolean).length;
  const perim = T => T.W * 0.9 + 2 * (T.H - 0.32) * 0.95;            // maşının eninə uzunluğu (sırtdan sırta)

  function catalog(S) {
    const b = S.br[S.cur], st = starsOf(b), out = [];
    const has = id => !!(b.fix[id] || b.exp[id] || b.deco[id]);
    const lock = x => { if (x.req && !has(x.req)) return 'Əvvəlcə: ' + (byId(D.FIX.concat(D.EXP), x.req) || {}).name; if (x.need && !has(x.need)) return 'Əvvəlcə: ' + byId(D.EXP, x.need).name; if (x.stars && st < x.stars) return x.stars + ' ulduz lazımdır'; return ''; };
    D.FIX.forEach(x => out.push({ id: 'fix:' + x.id, cat: 'fix', name: x.name, desc: x.hand ? `${x.desc}. Qalıb: ${trashLeft(b)}` : x.desc, cost: x.cost, done: !!b.fix[x.id], lock: x.hand && !b.fix[x.id] ? 'Əl ilə: zibili götürüb qutuya aparın' : lock(x), pr: x.pr, hand: x.hand }));
    D.EXP.forEach(x => out.push({ id: 'exp:' + x.id, cat: 'exp', name: x.name, desc: x.desc, cost: x.cost, done: !!b.exp[x.id], lock: lock(x), pr: x.pr }));
    D.TOOL_ORDER.forEach(k => {
      const T = D.TOOLS[k], l = S.tools[k], nx = T.lv[l + 1], cur = l >= 0 ? T.lv[l] : null;
      const desc = T.desc && (l < 0 || k === 'belt') ? T.desc : nx ? (cur ? `${cur[0]} → ${nx[0]}: ${Math.round(nx[2] / cur[2] * 100 - 100)}% tez${nx[3] && cur[3] && nx[3] > cur[3] ? ', daha uzağa çatır' : ''}` : T.desc || '') : 'Ən yaxşısı sizdədir';
      out.push({ id: 'tool:' + k, cat: 'tool', tool: k, name: nx ? nx[0] : cur[0], cur: cur ? cur[0] : '', desc, cost: nx ? nx[1] : 0, done: !nx, lvl: l + 1, max: T.lv.length, lock: '' });
    });
    D.SUP.forEach(x => out.push({ id: 'sup:' + x.id, cat: 'sup', name: x.name, desc: x.desc, cost: x.cost, done: !!(x.once && S.auto), lock: '' }));
    D.DECO.forEach(x => out.push({ id: 'deco:' + x.id, cat: 'deco', name: x.name, desc: x.desc, cost: x.cost, done: !!b.deco[x.id], lock: '', pr: x.pr }));
    D.PAINTS.forEach((p, i) => out.push({ id: 'paint:' + i, cat: 'deco', name: 'Divar rəngi: ' + p[0], desc: 'Divarlar bu rəngə boyanır', cost: D.PAINT_COST, done: b.paint === i, lock: b.fix.walls ? '' : 'Əvvəlcə: Divarları boyayın', color: p[1] }));
    out.push({ id: 'br:0', cat: 'br', name: D.SITES[0].name, desc: S.cur === 0 ? 'Hazırda buradasınız' : 'İlk moykanız. Keçmək üçün toxunun', cost: 0, done: true, here: S.cur === 0, lock: '' });
    D.SITES.forEach((x, i) => {
      if (!i) return; const own = i < S.br.length, next = i === S.br.length; let lk = '';
      if (!own && !next) lk = 'Əvvəlcə: ' + D.SITES[i - 1].name;
      else if (next && S.d.n < x.days) lk = `${x.days} iş günü lazımdır (indi ${S.d.n})`;
      else if (next && st < x.stars) lk = `Bu moykada ${x.stars} ulduz lazımdır`;
      out.push({ id: 'br:' + i, cat: 'br', name: x.name + ' şöbəsi', desc: own ? (S.cur === i ? 'Hazırda buradasınız' : 'Açıqdır. Keçmək üçün toxunun') : 'Yeni həyət. Açılmış şöbə siz başqa yerdə olanda da qazandırır', cost: own ? 0 : x.cost, done: own, here: S.cur === i, lock: own ? '' : lk, days: x.days });
    });
    return out;
  }

  /* ---------- simulyasiya ---------- */
  function create(save) {
    const S = sane(save), self = { S, R: null, ev: [], rv: 1 };
    let uid = 1 + Math.floor(Math.random() * 1e6), frac = 0;
    const R0 = () => ({ bays: [0, 1, 2, 3].map(() => ({ ph: 0, t: 0, car: null })), q: [], spawn: 3, tun: 0, carry: {} });
    self.R = R0();
    const emit = e => { self.ev.push(e); };
    const bump = () => { self.rv++; };
    const br = () => S.br[S.cur];
    const give = v => { if (v <= 0) return; S.money += v; S.earned += v; taskAdd('earn', v); };

    function taskAdd(k, v) { S.tasks.forEach((t, i) => { if (t.k === k && !t.done) { t.got = Math.min(t.n, t.got + v); if (t.got >= t.n) { t.done = 1; const r = Math.round(t.rew * (1 + 0.25 * (starsOf(br()) - 1))); S.money += r; emit({ k: 'task', i, v: r }); } } }); }
    function newTasks() {
      const pool = D.TASKS.filter(t => !t.need || (S.tools.wax >= 0 || S.tools.tire >= 0));
      const pick = [], used = new Set();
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
      const dr = Math.random(), dirt = dr < .45 ? 1 : dr < .85 ? 2 : 3, svc = {};
      if (S.tools.wax >= 0 && Math.random() < .42) svc.wax = 1;
      if (S.tools.tire >= 0 && Math.random() < .45) svc.tire = 1;
      const seed = Math.floor(Math.random() * 2147483647);
      return { id: uid++, ty, col: Math.floor(Math.random() * D.COLORS.length), dirt, seed, svc, t: 0, look: Math.floor(Math.random() * 1e6), g: grid(seed, dirt, ty), sad: 0 };
    }
    const patience = () => (br().fix.roof ? 1.2 : 1);
    const qMax = () => br().fix.bench ? 4 : 2;
    const arriveEvery = () => { const b = br(), st = starsOf(b); return Math.max(14, (D.ARRIVE - 7 * (st - 1) - (b.fix.sign ? 10 : 0)) / (1 + 0.55 * (baysOf(b) - 1))); };
    const bayPat = () => D.BAY_PAT * patience() + (br().fix.bench ? 40 : 0);
    const qPat = () => D.Q_PAT * patience() + (br().fix.bench ? 45 : 0);
    self.bayPat = bayPat;

    /* Ödəniş: keyfiyyət, vaxt və əlavə xidmətlər */
    function bill(c) {
      const b = br(), T = D.CARS[c.ty], m = D.STAR_MULT[starsOf(b) - 1], q = quality(c.g, c.svc), late = c.t / bayPat();
      let add = 0, nadd = 0;
      if (c.svc.wax && q.wax >= 0.8) { add += D.ADD.wax[S.tools.wax >= 1 ? 1 : 0]; nadd++; }
      if (c.svc.tire && q.tire >= 0.9) { add += D.ADD.tire; nadd++; }
      const qf = q.score >= 0.92 ? 1 : q.score >= 0.8 ? 0.85 : q.score >= 0.65 ? 0.6 : 0.3;
      let stars = q.score >= 0.93 ? 5 : q.score >= 0.85 ? 4 : q.score >= 0.72 ? 3 : q.score >= 0.55 ? 2 : 1;
      if (late > 0.85 && stars > 3) stars--; if ((c.svc.wax && q.wax < 0.8) || (c.svc.tire && q.tire < 0.9)) stars = Math.max(1, stars - 1);
      const pay = Math.round((T.base * [1, 1.2, 1.4][c.dirt - 1] * qf + add + (b.fix.cafe ? D.ADD.cafe : 0)) * m);
      const tip = stars === 5 && late < 0.55 ? Math.round(pay * 0.2) : stars >= 4 && late < 0.4 ? Math.round(pay * 0.1) : 0;
      return { pay, tip, stars, nadd, q };
    }
    self.bill = bill;
    function finish(i, c) {
      const r = bill(c);
      give(r.pay + r.tip); S.washed++; S.d.today++; S.rate[0] += r.stars; S.rate[1]++;
      if (r.tip) { S.tips++; taskAdd('tip', 1); } taskAdd('wash', 1); if (r.nadd) taskAdd('addon', r.nadd); if (r.stars === 5) taskAdd('perfect', 1);
      if (!S.d.ok && S.d.today >= D.DAY_CARS) { S.d.ok = 1; S.d.n++; emit({ k: 'workday', n: S.d.n }); }
      emit({ k: 'pay', b: i, v: r.pay, tip: r.tip, stars: r.stars }); bump();
    }
    /* Maşını müştəriyə qaytarmaq (oyunçu "Təhvil ver" deyəndə) */
    self.deliver = i => { const y = self.R.bays[i]; if (!y || y.ph !== 2 || !y.car) return false; y.ph = 4; y.t = 0; y.car.res = bill(y.car); emit({ k: 'deliver', b: i }); bump(); return true; };

    /* Köpük: maşına ilk dəfə köpük vurulanda 1 ölçü şampun gedir */
    self.soap = c => {
      if (c.g.sh) return; if (S.stock <= 0 && S.auto && S.money >= 30) { S.money -= 30; S.stock += 40; emit({ k: 'auto' }); }
      if (S.stock > 0) { S.stock--; c.g.sh = 1; } else { c.g.sh = -1; emit({ k: 'nostock' }); } bump();
    };
    self.car = id => { for (const y of self.R.bays) if (y.car && y.car.id === id) return y.car; return null; };

    /* dt saniyə, n — oyunçu sayı */
    self.tick = (dt, n, now) => {
      if (now) day(now);
      const b = br(), nb = baysOf(b), Rr = self.R;
      Rr.spawn -= dt;
      if (Rr.spawn <= 0) { Rr.spawn = arriveEvery() / (1 + 0.5 * (Math.min(4, n || 1) - 1)) * (0.75 + Math.random() * 0.5); if (Rr.q.length < qMax()) { Rr.q.push({ car: pickCar(), w: 0 }); emit({ k: 'arrive' }); bump(); } }
      for (let i = 0; i < nb; i++) { const y = Rr.bays[i]; if (y.ph === 0 && Rr.q.length) { const q = Rr.q.shift(); y.ph = 1; y.t = 0; y.car = q.car; y.car.t = q.w * 0.4; bump(); } }
      Rr.q.forEach(q => { q.w += dt; }); const before = Rr.q.length; Rr.q = Rr.q.filter(q => q.w < qPat()); if (Rr.q.length < before) { S.angry++; emit({ k: 'angry', q: 1 }); bump(); }
      Rr.bays.forEach((y, i) => {
        if (i >= nb) { y.ph = 0; y.car = null; return; }
        y.t += dt;
        if (y.ph === 1 && y.t >= D.IN_T) { y.ph = 2; y.t = 0; bump(); }
        else if (y.ph === 2) { const gg = y.car.g; if (gg) for (let n = 0; n < NC; n++) if (gg.w[n] > 0 && gg.f[n] < 0.1) gg.w[n] = Math.max(0, gg.w[n] - 0.03 * dt);   // öz-özünə quruyur
          y.car.t += dt; if (y.car.t > bayPat()) { y.ph = 4; y.t = 0; y.car.sad = 1; y.car.res = null; S.angry++; emit({ k: 'angry', b: i }); bump(); } }
        else if (y.ph === 4 && y.t >= D.WALK_T + 1) { if (y.car.res) finish(i, y.car); y.ph = 3; y.t = 0; bump(); }
        else if (y.ph === 3 && y.t >= D.OUT_T) { y.ph = 0; y.t = 0; y.car = null; bump(); }
      });
      if (b.exp.tunnel) { Rr.tun += dt; if (Rr.tun >= D.TUN_T) { Rr.tun = 0; const v = Math.round(avgPay(b) * D.TUN_PAY * (0.8 + Math.random() * 0.4)); give(v); emit({ k: 'tun', v }); bump(); } }
      let pas = 0; S.br.forEach((x, i) => { if (i !== S.cur) pas += passiveOf(x) / 3600 * dt; });
      if (pas) { frac += pas; if (frac >= 1) { const v = Math.floor(frac); frac -= v; give(v); bump(); } }
    };

    /* Zibil: götürmək (seat oyunçusu daşıyır), qutuya atmaq, yerə qaytarmaq */
    self.grab = (k, seat) => { const b = br(); if (k < 0 || k >= D.TRASH_N || b.trash[k] || self.R.carry[k] != null) return false; for (const j in self.R.carry) if (self.R.carry[j] === seat) return false; self.R.carry[k] = seat; bump(); return true; };
    self.drop = (seat, bin) => {
      const b = br(); let k = -1; for (const j in self.R.carry) if (self.R.carry[j] === seat) k = +j; if (k < 0) return false;
      delete self.R.carry[k];
      if (bin) { b.trash[k] = 1; const left = trashLeft(b); emit({ k: 'trash', left }); if (!left && !b.fix.trash) { const st = starsOf(b); b.fix.trash = 1; const ns = starsOf(b); emit(Object.assign({ k: 'buy', id: 'fix:trash', msg: 'Həyət təmizləndi!' }, ns > st ? { star: ns } : {})); } }
      bump(); return true;
    };
    self.unseat = seat => { for (const j in self.R.carry) if (self.R.carry[j] === seat) { delete self.R.carry[j]; bump(); } };

    self.buy = id => {
      const [cat, k] = String(id).split(':'), b = br(), st = starsOf(b);
      const pay = c => { if (S.money < c) return false; S.money -= c; return true; };
      const done = (msg, extra) => { taskAdd('buy', 1); bump(); emit(Object.assign({ k: 'buy', id, msg }, extra)); return { ok: true, msg }; };
      const no = msg => ({ ok: false, msg });
      const it = catalog(S).find(x => x.id === id); if (!it) return no('Belə şey yoxdur');
      if (cat === 'br') {
        const i = +k; if (i < S.br.length) { if (i === S.cur) return no('Artıq buradasınız'); S.cur = i; self.R = R0(); bump(); emit({ k: 'move', i }); return { ok: true, msg: D.SITES[i].name + ' şöbəsinə keçdiniz' }; }
        if (it.lock) return no(it.lock); if (!pay(it.cost)) return no('Pul çatmır');
        S.br.push(newBranch(i)); S.cur = i; self.R = R0(); return done(D.SITES[i].name + ' şöbəsi açıldı!', { open: i, move: 1 });
      }
      if (it.done) return no('Artıq alınıb');
      if (it.lock) return no(it.lock);
      if (!pay(it.cost)) return no('Pul çatmır');
      if (cat === 'fix') b.fix[k] = 1; else if (cat === 'exp') b.exp[k] = 1; else if (cat === 'deco') b.deco[k] = 1;
      else if (cat === 'paint') b.paint = +k;
      else if (cat === 'tool') S.tools[k]++;
      else if (cat === 'sup') { const x = byId(D.SUP, k); if (x.once) S.auto = 1; else S.stock += x.add; }
      const ns = starsOf(b); return done(it.name, ns > st ? { star: ns } : {});
    };

    /* Şəbəkə üçün yığcam görünüş */
    const meta = c => [c.id, c.ty, c.col, c.dirt, c.seed, (c.svc.wax ? 1 : 0) | (c.svc.tire ? 2 : 0), +c.t.toFixed(1), c.look, c.sad, c.res ? c.res.stars : 0];
    self.view = () => {
      const Rr = self.R;
      return { b: Rr.bays.map(y => [y.ph, +y.t.toFixed(2), y.car ? meta(y.car) : 0]), q: Rr.q.map(q => [q.car.id, q.car.ty, q.car.col, q.car.look, +(q.w / qPat()).toFixed(2)]), c: Object.assign({}, Rr.carry), pat: Math.round(bayPat()) };
    };
    self.dump = () => JSON.parse(JSON.stringify(S));
    return self;
  }

  MY.Sim = { create, fresh, sane, catalog, starsOf, prestige, baysOf, tool, speedOf, passiveOf, tunnelRate, trashLeft, dayKey, prevKey, grid, reach, hit, quality, pack, unpack, perim, rng, NC };
  if (typeof module !== 'undefined') module.exports = MY;
})(typeof window !== 'undefined' ? window : globalThis);
