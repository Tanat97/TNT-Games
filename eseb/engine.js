// Deterministic game engine: no drawing, no DOM. Level units are tiles, state units are pixels.
(function () {
  const T = 30, W = 32, H = 18, PW = 20, PH = 26;
  const MAXV = 4.2, JUMP = 10.2, GRAV = 0.55;

  // Pre-compute pixel sizes once per level.
  function prepare(L) {
    if (L.ready) return L;
    L.ids = {};
    L.o.forEach((o, i) => {
      o.px = o.x * T; o.py = o.y * T; o.pw = o.w * T; o.ph = o.h * T;
      if (o.id) L.ids[o.id] = i;
    });
    L.tr.forEach(t => {
      if (t.z) t.pz = t.z.map(v => v * T);
      t.a.forEach(a => {
        if (['mv', 'on', 'off', 'ch'].includes(a[0]) && !(a[1] in L.ids)) throw Error('Unknown object ' + a[1] + ' in ' + L.name);
      });
    });
    L.ghost = Math.max(0, ...L.o.map(o => o.k === 'g' ? o.dl : 0));
    L.ready = true;
    return L;
  }

  function init(L) {
    prepare(L);
    const m = L.m || {};
    return {
      t: 0, dead: '', win: false, keys: 0, jumps: 0, still: 0, msg: '',
      rev: !!m.rev, dark: false, wind: m.wind || 0, jm: 1, view: m.view || '', hide: false, hist: [], spd: m.spd || 1, gm: m.gm || 1,
      p: { x: L.s[0] * T, y: L.s[1] * T + T - PH, vx: 0, vy: 0, g: 1, gr: 0, jb: 0, on: -1, pj: false, sp: false, face: 1 },
      o: L.o.map(o => ({ x: o.px, y: o.py, bx: o.px, by: o.py, tx: o.px, ty: o.py, sp: 0, ch: 0, on: o.on !== false, seen: !o.inv })),
      tr: L.tr.map(() => -1), // -1 waiting, >=0 countdown, -2 done, -3 done until the zone is left
      ev: []
    };
  }

  function clone(s) {
    return { ...s, p: { ...s.p }, o: s.o.map(o => ({ ...o })), tr: s.tr.slice(), hist: s.hist.slice(), ev: [] };
  }

  const hit = (ax, ay, aw, ah, bx, by, bw, bh) => ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
  const solid = (o, q) => o.k === 'b' && q.on && !o.fake;

  function act(L, s, a) {
    const q = s.o[L.ids[a[1]]], o = L.o[L.ids[a[1]]];
    switch (a[0]) {
      case 'mv': q.tx = o.px + a[2] * T; q.ty = o.py + a[3] * T; q.sp = a[4]; s.ev.push('move'); break;
      case 'on': q.on = true; s.ev.push('move'); break;
      case 'off': q.on = false; s.ev.push('move'); break;
      case 'ch': q.ch = a[2]; break;
      case 'g': if (s.p.g !== a[1]) { s.p.g = a[1]; s.p.gr = 0; s.p.on = -1; s.ev.push('flip'); } break;
      case 'rev': s.rev = a[1]; s.ev.push('flip'); break;
      case 'dark': s.dark = a[1]; s.ev.push('flip'); break;
      case 'spd': s.spd = a[1]; s.ev.push('flip'); break;
      case 'wind': s.wind = a[1]; s.ev.push('flip'); break;
      case 'jm': s.jm = a[1]; s.ev.push('flip'); break;
      case 'view': s.view = a[1]; s.ev.push('flip'); break; // drawing only: 'x' or 'y' mirrors the screen
      case 'hide': s.hide = a[1]; s.ev.push('flip'); break; // drawing only: the player is invisible
      case 'gm': s.gm = a[1]; s.ev.push('flip'); break;
      case 'tp': s.p.x = a[1] * T; s.p.y = a[2] * T + T - PH; s.p.vx = s.p.vy = 0; s.p.on = -1; s.ev.push('flip'); break;
      case 'msg': s.msg = a[1]; break;
      default: throw Error('Unknown action ' + a[0]);
    }
  }

  function step(L, s, inp) {
    if (s.dead || s.win) return s;
    const p = s.p, m = L.m || {}, O = L.o;
    s.t++; s.ev.length = 0;

    // Triggers
    for (let i = 0; i < L.tr.length; i++) {
      const r = L.tr[i];
      if (s.tr[i] === -2) continue;
      const inside = !r.pz || hit(p.x, p.y, PW, PH, r.pz[0], r.pz[1], r.pz[2], r.pz[3]);
      if (s.tr[i] === -3) { if (!inside) s.tr[i] = -1; continue; }
      if (s.tr[i] === -1 && inside && (r.t === undefined || s.t >= r.t) && (!r.k || s.keys >= r.k) && (!r.j || s.jumps >= r.j) &&
        (r.n === undefined || s.tr[r.n] <= -2)) s.tr[i] = r.dl || 0;
      if (s.tr[i] === 0) { r.a.forEach(a => act(L, s, a)); s.tr[i] = r.rep ? -3 : -2; }
      else if (s.tr[i] > 0) s.tr[i]--;
    }

    // Shadows replay the player's own path, o.dl frames later
    if (L.ghost) {
      s.hist.push(p.x, p.y);
      if (s.hist.length > 2 * (L.ghost + 1)) s.hist.splice(0, 2);
      for (let i = 0; i < O.length; i++) if (O[i].k === 'g') {
        const q = s.o[i], h = s.hist.length - 2 * (O[i].dl + 1);
        q.on = h >= 0; if (q.on) { q.x = q.bx = s.hist[h]; q.y = q.by = s.hist[h + 1]; }
      }
    }

    // Moving objects
    for (let i = 0; i < O.length; i++) {
      const o = O[i], q = s.o[i];
      if (!q.on) continue;
      if (q.sp) {
        const dx = q.tx - q.bx, dy = q.ty - q.by, d = Math.hypot(dx, dy);
        if (d <= q.sp) { q.bx = q.tx; q.by = q.ty; q.sp = 0; }
        else { q.bx += dx / d * q.sp; q.by += dy / d * q.sp; }
      }
      if (q.ch) {
        const d = p.x + PW / 2 - (q.bx + o.pw / 2);
        q.bx += Math.sign(d) * Math.min(Math.abs(d), q.ch);
      }
      let nx = q.bx, ny = q.by;
      if (o.osc) {
        const [ox, oy, per, ph, loop] = o.osc;
        const f = (s.t / per + (ph || 0)) % 1, k = loop ? f : (1 - Math.cos(f * 2 * Math.PI)) / 2;
        nx += ox * T * k; ny += oy * T * k;
      }
      const mx = nx - q.x, my = ny - q.y;
      if (!mx && !my) continue;
      q.x = nx; q.y = ny;
      if (!solid(o, q)) continue;
      if (p.on === i) { p.x += mx; p.y += my; }
      else if (hit(p.x, p.y, PW, PH, q.x, q.y, o.pw, o.ph)) {
        if (Math.abs(my) >= Math.abs(mx)) p.y = my > 0 ? q.y + o.ph : q.y - PH;
        else p.x = mx > 0 ? q.x + o.pw : q.x - PW;
      }
    }
    for (let i = 0; i < O.length; i++) {
      const o = O[i], q = s.o[i];
      if (solid(o, q) && hit(p.x + 1, p.y + 1, PW - 2, PH - 2, q.x, q.y, o.pw, o.ph)) return die(s, 'crush');
    }

    // Player input
    let dir = (inp.r ? 1 : 0) - (inp.l ? 1 : 0);
    if (s.rev) dir = -dir;
    if (m.run) dir = p.face; // cannot stop, turns round at walls
    if (dir) p.face = dir;
    const goal = dir * MAXV * s.spd, acc = m.ice ? 0.09 : 0.65 * s.spd;
    p.vx = p.vx < goal ? Math.min(goal, p.vx + acc) : Math.max(goal, p.vx - acc);
    if (inp.j && !p.pj) p.jb = 7;
    p.pj = !!inp.j;
    if (p.jb > 0 && p.gr > 0) {
      if (m.maxj && s.jumps >= m.maxj) return die(s, 'limit');
      p.jb = 0; p.gr = 0; p.on = -1; p.sp = false; s.jumps++;
      if (m.flip) { p.g *= -1; p.vy = 0; s.ev.push('flip'); }
      else { p.vy = -JUMP * s.jm * p.g; s.ev.push('jump'); }
    } else if (p.jb > 0) p.jb--;
    if (!inp.j && !p.sp && p.vy * p.g < -4) p.vy = -4 * p.g;
    p.vy = Math.max(-19, Math.min(11, p.vy * p.g + GRAV * s.gm)) * p.g;

    // Horizontal, then vertical collision
    p.x += p.vx + s.wind;
    for (let i = 0; i < O.length; i++) {
      const o = O[i], q = s.o[i];
      if (!solid(o, q) || !hit(p.x, p.y, PW, PH, q.x, q.y, o.pw, o.ph)) continue;
      if (!q.seen) { q.seen = true; s.ev.push('bonk'); }
      p.x = p.x + PW / 2 < q.x + o.pw / 2 ? q.x - PW : q.x + o.pw;
      // Wind may be what pressed the player here: keep speed that leads away from the wall, or they could never leave it.
      if (!s.wind || p.vx * (q.x + o.pw / 2 - p.x - PW / 2) > 0) p.vx = 0;
      if (m.run) p.face = p.x + PW / 2 < q.x + o.pw / 2 ? -1 : 1;
    }
    p.y += p.vy;
    let land = -1;
    for (let i = 0; i < O.length; i++) {
      const o = O[i], q = s.o[i];
      if (!solid(o, q) || !hit(p.x, p.y, PW, PH, q.x, q.y, o.pw, o.ph)) continue;
      if (!q.seen) { q.seen = true; s.ev.push('bonk'); }
      const down = p.vy > 0;
      p.y = down ? q.y - PH : q.y + o.ph;
      if (down === (p.g > 0)) land = i;
      p.vy = 0;
    }
    if (land >= 0) { if (p.gr < 6 && p.on < 0) s.ev.push('land'); p.gr = 6; p.on = land; p.sp = false; }
    else { p.on = -1; if (p.gr > 0) p.gr--; }

    // Things you touch
    for (let i = 0; i < O.length; i++) {
      const o = O[i], q = s.o[i];
      if (!q.on || o.k === 'b') continue;
      if (o.k === 'w') {
        const r = o.pw / 2 - 4, cx = q.x + o.pw / 2, cy = q.y + o.ph / 2;
        const dx = cx - Math.max(p.x, Math.min(cx, p.x + PW)), dy = cy - Math.max(p.y, Math.min(cy, p.y + PH));
        if (dx * dx + dy * dy < r * r) return die(s, 'saw');
        continue;
      }
      const e = 'sug'.includes(o.k) ? 5 : o.k === 'k' ? -4 : 6;
      if (!hit(p.x, p.y, PW, PH, q.x + e, q.y + e, o.pw - 2 * e, o.ph - 2 * e)) continue;
      if (o.k === 's' || o.k === 'u') return die(s, 'spike');
      if (o.k === 'g') return die(s, 'ghost');
      if (o.k === 'f' || o.k === 'c') return die(s, 'fake');
      if (o.k === 'k') { q.on = false; s.keys++; s.ev.push('key'); }
      if (o.k === 't' && p.vy * p.g >= 0) { p.vy = -18 * p.g; p.sp = true; p.gr = 0; p.on = -1; s.ev.push('spring'); }
      if (o.k === 'd' && !q.sp && s.keys >= (L.need || 0)) { s.win = true; s.ev.push('win'); return s; }
    }

    if (p.y > H * T || p.y < -60) return die(s, 'fall');
    if (m.nostop) {
      s.still = Math.abs(p.vx) < 0.6 ? s.still + 1 : 0;
      if (s.t > 60 && s.still > 30) return die(s, 'still');
    }
    return s;
  }

  function die(s, why) { s.dead = why; s.ev.push('die'); return s; }

  window.LD = { T, W, H, PW, PH, init, step, clone, bot: null };
})();
