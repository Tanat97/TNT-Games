/* KÖZ KARVANI — simulation only (no drawing, no DOM), fixed 60 steps per second. */
(function (root) {
  'use strict';
  const T = 40, COLS = 24, ROWS = 14, W = COLS * T, H = ROWS * T;
  const PW = 26, PH = 30, SPEED = 3.2, GRAV = 0.5, JUMP = 10, MAXFALL = 11;
  const LIGHT = 170, STONE_GRACE = 10, COYOTE = 6, BUFFER = 7, RESPAWN = 50;

  /* Tiles: # rock, m moonstone, 1/2 plate, A/B gate (plate 1/2), r rain, R/S rain stopped by plate 1/2, f fire bowl, * spark
     Each op: [tile, x, y, w, h]. Border and a two-row floor are added first. */
  const LEVELS = [
    { name: ['İlk alov', 'First Flame'],
      hint: ['Bütün çıraqları mayaka çatdırın. Tullanın, qığılcımları toplayın.', 'Bring every lamp to the beacon. Jump, and gather sparks.'],
      ops: [['#', 8, 11, 2, 1], ['#', 12, 10, 3, 2], ['.', 17, 12, 2, 2], ['*', 9, 9], ['*', 13, 8], ['*', 18, 10]],
      start: [2, 11], goal: [21, 11] },
    { name: ['Öz işığınız', 'Your Own Light'],
      hint: ['Ay daşı çırağı yalnız YOLDAŞININ işığında saxlayır. Bir-birindən uzaqlaşmayın.', "Moonstone holds you only in your FRIEND'S light. Stay close."],
      ops: [['.', 7, 12, 10, 2], ['m', 7, 12, 10, 1], ['*', 9, 10], ['*', 12, 10], ['*', 15, 10]],
      start: [2, 11], goal: [21, 11] },
    { name: ['Çiyin-çiyinə', 'Shoulders'],
      hint: ['Divar hündürdür: yoldaşınızın başına çıxın. O biri tərəfdəki lövhə keçidi açır.', "The wall is tall: climb on your friend's head. The plate beyond opens a way."],
      ops: [['#', 11, 9, 2, 3], ['A', 11, 11, 2, 1], ['1', 16, 11], ['*', 6, 9], ['*', 11, 7], ['*', 18, 9]],
      start: [2, 11], goal: [21, 11] },
    { name: ['Qapıçılar', 'Gatekeepers'],
      hint: ['Biri lövhədə dayanır, o biri keçir. Sonra növbə dəyişir.', 'One holds the plate, the other walks through. Then trade.'],
      ops: [['1', 5, 11], ['A', 8, 1, 1, 11], ['1', 11, 11], ['2', 13, 11], ['B', 16, 1, 1, 11], ['2', 19, 11], ['*', 6, 9], ['*', 12, 9], ['*', 18, 9]],
      start: [2, 11], goal: [21, 11] },
    { name: ['Yağış', 'Rain'],
      hint: ['Yağış alovu söndürür. Od qabı onu yenidən yandırır. Mayaka yalnız yanan çıraq lazımdır.', 'Rain puts your flame out. A fire bowl lights it again. The beacon needs lit lamps.'],
      ops: [['r', 6, 1, 2, 11], ['f', 11, 11], ['1', 13, 11], ['R', 16, 1, 2, 11], ['1', 20, 11], ['*', 9, 9], ['*', 14, 9], ['*', 19, 9]],
      start: [2, 11], goal: [21, 11] },
    { name: ['Quru keçid', 'Dry Passage'],
      hint: ['Biriniz islanmalıdır. Yanan yoldaş toxunanda sönmüş çıraq yenidən alışır.', 'One of you must get wet. A lit friend relights a dark lamp by touch.'],
      ops: [['R', 7, 1, 3, 11], ['1', 12, 11], ['.', 15, 12, 5, 2], ['m', 15, 12, 5, 1], ['*', 5, 9], ['*', 13, 9], ['*', 17, 10]],
      start: [2, 11], goal: [21, 11] },
    { name: ['Qaldırıcı', 'The Lift'],
      hint: ['Lövhə basılı qaldıqca daş qalxır. Yuxarıdakı aşağıdakını unutmasın!', 'The slab rises while a plate is held. Whoever is up top, remember your friend!'],
      ops: [['#', 13, 6, 10, 6], ['1', 5, 11], ['1', 17, 5], ['*', 7, 9], ['*', 14, 4], ['*', 19, 3]],
      lifts: [{ ch: 1, x: 10, w: 3, down: 12, up: 6 }],
      start: [2, 11], goal: [21, 5] },
    { name: ['Ay pilləkəni', 'Moon Stairs'],
      hint: ['Növbə ilə qalxın: biri işıq tutur, o biri tullanır.', 'Climb in turns: one gives light, the other jumps.'],
      ops: [['m', 6, 10, 2, 1], ['m', 9, 8, 2, 1], ['m', 12, 6, 2, 1], ['#', 15, 5, 8, 7], ['*', 7, 8], ['*', 10, 6], ['*', 13, 4]],
      start: [2, 11], goal: [21, 4] },
    { name: ['Karvan yolu', 'Caravan Road'],
      hint: ['Öyrəndiyiniz hər şey bir yolda. Kim islanacaq?', 'Everything you learned on one road. Who gets wet?'],
      ops: [['.', 5, 12, 5, 2], ['m', 5, 12, 5, 1], ['1', 11, 11], ['A', 13, 1, 1, 11], ['1', 15, 11], ['S', 17, 1, 2, 11], ['2', 20, 11], ['*', 7, 10], ['*', 12, 9], ['*', 16, 9]],
      start: [2, 11], goal: [22, 11] },
    { name: ['Mayak', 'The Beacon'],
      hint: ['Son yoxuş. Birlikdə qalxın, birlikdə keçin, birlikdə yandırın.', 'The last climb. Rise together, cross together, light it together.'],
      ops: [['1', 4, 11], ['#', 9, 6, 4, 6], ['1', 11, 5], ['.', 13, 12, 5, 2], ['m', 13, 6, 5, 1], ['#', 18, 6, 5, 8], ['S', 19, 1, 2, 5], ['2', 21, 5], ['*', 5, 9], ['*', 10, 4], ['*', 15, 4]],
      lifts: [{ ch: 1, x: 6, w: 3, down: 12, up: 6 }],
      start: [2, 11], goal: [22, 5] }
  ];

  function build(def) {
    const g = [];
    for (let y = 0; y < ROWS; y++) {
      g.push([]);
      for (let x = 0; x < COLS; x++) g[y].push(x === 0 || x === COLS - 1 || y === 0 || y >= 12 ? '#' : '.');
    }
    const sparks = [];
    for (const [t, x, y, w = 1, h = 1] of def.ops) {
      if (t === '*') { sparks.push({ x: x * T + T / 2, y: y * T + T / 2, got: false }); continue; }
      for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) g[j][i] = t;
    }
    return { g, sparks };
  }

  function create(index, count) {
    const def = LEVELS[index], b = build(def);
    const s = {
      index, def, g: b.g, sparks: b.sparks, frame: 0, won: false, lost: 0, events: [],
      active: { 1: false, 2: false }, gateOpen: {}, players: [], stones: [],
      hasFire: def.ops.some(o => o[0] === 'f'),
      lifts: (def.lifts || []).map(l => ({ ch: l.ch, x: l.x * T, w: l.w * T, y: l.down * T, down: l.down * T, up: l.up * T })),
      goal: { x: def.goal[0] * T, y: def.goal[1] * T }
    };
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      if (s.g[y][x] === 'm') s.stones.push({ x, y, t: new Array(count).fill(0), glow: 0 });
    }
    for (let i = 0; i < count; i++) {
      s.players.push({ id: i, x: 0, y: 0, vx: 0, vy: 0, lit: true, ground: false, on: null, face: 1, coyote: 0, buffer: 0, held: false, dead: 0, step: 0 });
      place(s, s.players[i]);
    }
    return s;
  }

  function place(s, p) {
    p.x = s.def.start[0] * T - 20 + p.id * 32; p.y = (s.def.start[1] + 1) * T - PH;
    p.vx = p.vy = 0; p.lit = true; p.dead = 0; p.on = null; p.ground = true; p.buffer = p.coyote = 0;
  }

  const tile = (s, x, y) => x < 0 || x >= COLS || y < 0 ? '#' : y >= ROWS ? '.' : s.g[y][x];
  function solidAt(s, x, y) {
    const t = tile(s, x, y);
    return t === '#' || ((t === 'A' || t === 'B') && !s.gateOpen[t]);
  }
  function hits(s, x, y) {
    const x0 = Math.floor(x / T), x1 = Math.floor((x + PW - 0.001) / T);
    const y0 = Math.floor(y / T), y1 = Math.floor((y + PH - 0.001) / T);
    for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) if (solidAt(s, i, j)) return true;
    return false;
  }
  function touching(s, p, test) {
    const x0 = Math.floor(p.x / T), x1 = Math.floor((p.x + PW - 0.001) / T);
    const y0 = Math.floor(p.y / T), y1 = Math.floor((p.y + PH - 0.001) / T);
    for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) if (test(tile(s, i, j))) return true;
    return false;
  }
  const cx = p => p.x + PW / 2, cy = p => p.y + PH / 2;
  const alive = p => p.dead === 0;

  function moveX(s, p, dx) {
    if (!dx) return 0;
    const from = p.x;
    if (!hits(s, p.x + dx, p.y)) p.x += dx;
    else {
      const edge = dx > 0 ? Math.floor((p.x + PW - 0.001 + dx) / T) * T - PW : Math.floor((p.x + dx) / T + 1) * T;
      if (Math.abs(edge - p.x) <= Math.abs(dx) && !hits(s, edge, p.y)) p.x = edge;
    }
    return p.x - from;
  }

  /* Thin surfaces hold a lamp only from above, so nothing can ever trap or crush one. */
  function surface(s, p, from, to) {
    let best = null;
    const see = (top, x, w, ref) => {
      if (p.x + PW > x && p.x < x + w && from <= top + 2 && to >= top && (!best || top < best.top)) best = { top, ref };
    };
    for (const m of s.stones) if (m.t[p.id] > 0) see(m.y * T, m.x * T, T, null);
    for (const l of s.lifts) see(l.y, l.x, l.w, l);
    for (const q of s.players) if (q !== p && alive(q) && q.on !== p) see(q.y, q.x, PW, q);
    return best;
  }

  function moveY(s, p, dy) {
    const from = p.y;
    if (dy < 0) {
      if (!hits(s, p.x, p.y + dy)) p.y += dy;
      else { p.y = Math.floor(p.y / T) * T; if (hits(s, p.x, p.y)) p.y = from; p.vy = Math.max(0, p.vy); }
      return p.y - from;
    }
    const land = surface(s, p, p.y + PH, p.y + PH + dy);
    let ny = p.y + dy, on = null, ground = false;
    if (land) { ny = land.top - PH; on = land.ref; ground = true; }
    if (hits(s, p.x, ny)) {
      const top = Math.floor((ny + PH - 0.001) / T) * T - PH;
      ny = top >= from - 0.01 && !hits(s, p.x, top) ? top : from;
      on = null; ground = true;
    }
    p.y = ny; p.on = on; p.ground = ground;
    if (ground) p.vy = 0;
    return p.y - from;
  }

  function carry(s, base, dx, dy, depth) {
    if (depth > 4) return;
    for (const r of s.players) if (alive(r) && r.on === base && r !== base) {
      const ax = moveX(s, r, dx);
      let ay = 0;
      if (dy < 0 && !hits(s, r.x, r.y + dy)) { r.y += dy; ay = dy; }
      carry(s, r, ax, ay, depth + 1);
    }
  }

  function kill(s, p) {
    p.dead = RESPAWN; p.on = null; p.ground = false; p.vx = p.vy = 0;
    for (const q of s.players) if (q.on === p) { q.on = null; q.ground = false; }
    s.events.push({ t: 'fall', id: p.id, x: cx(p) });
  }

  function step(s, inputs) {
    s.events.length = 0;
    if (s.won) return s;
    s.frame++;
    if (s.lost > 0) { if (--s.lost === 0) s.events.push({ t: 'reset' }); return s; }

    // plates, gates
    const was = { 1: s.active[1], 2: s.active[2] };
    s.active = { 1: false, 2: false };
    for (const p of s.players) if (alive(p) && p.ground) {
      const ty = Math.floor((p.y + PH - 1) / T), c = tile(s, Math.floor(cx(p) / T), ty);
      if ((c === '1' || c === '2') && Math.abs(p.y + PH - (ty + 1) * T) < 1) s.active[c] = true;
    }
    for (const c of [1, 2]) if (was[c] !== s.active[c]) s.events.push({ t: s.active[c] ? 'on' : 'off' });
    for (const [gate, c] of [['A', 1], ['B', 2]]) {
      s.gateOpen[gate] = s.active[c] || (!!s.gateOpen[gate] && s.players.some(p => alive(p) && touching(s, p, t => t === gate)));
    }

    // light on moonstones: your own flame never counts for you
    for (const m of s.stones) {
      const mx = m.x * T + T / 2, my = m.y * T + T / 2;
      let any = false;
      const near = s.players.map(q => alive(q) && q.lit && Math.hypot(cx(q) - mx, cy(q) - my) <= LIGHT);
      for (const p of s.players) {
        if (near.some((n, j) => n && j !== p.id)) { m.t[p.id] = STONE_GRACE; any = true; }
        else if (m.t[p.id] > 0) m.t[p.id]--;
      }
      m.glow += ((any ? 1 : near.some(Boolean) ? 0.45 : 0) - m.glow) * 0.18;
    }

    // lifts
    for (const l of s.lifts) {
      const goal = s.active[l.ch] ? l.up : l.down, d = Math.max(-1.6, Math.min(1.6, goal - l.y));
      if (!d) continue;
      const riders = s.players.filter(p => alive(p) && p.on === l);
      if (d < 0 && riders.some(p => hits(s, p.x, p.y + d))) continue;
      // lamps standing on level ground over a resting lift are picked up as it starts to rise
      if (d < 0) for (const p of s.players) {
        if (alive(p) && p.on !== l && p.ground && !p.on && Math.abs(p.y + PH - l.y) < 0.01 && p.x + PW > l.x && p.x < l.x + l.w) { p.on = l; riders.push(p); }
      }
      l.y += d;
      for (const p of riders) { p.y += d; carry(s, p, 0, d, 0); }
    }

    // lamps
    for (const p of s.players) {
      if (!alive(p)) { if (--p.dead === 0) { place(s, p); s.events.push({ t: 'spawn', id: p.id }); } continue; }
      const k = inputs[p.id] || {};
      const dir = (k.right ? 1 : 0) - (k.left ? 1 : 0);
      p.vx += (dir * SPEED - p.vx) * (p.ground ? 0.45 : 0.3);
      if (Math.abs(p.vx) < 0.05) p.vx = 0;
      if (dir) { p.face = dir; p.step += Math.abs(p.vx) * 0.09; }
      if (k.jump && !p.held) p.buffer = BUFFER; else if (p.buffer) p.buffer--;
      p.held = !!k.jump;
      p.coyote = p.ground ? COYOTE : Math.max(0, p.coyote - 1);
      if (p.buffer && p.coyote) {
        p.vy = -JUMP; p.buffer = p.coyote = 0; p.ground = false; p.on = null;
        s.events.push({ t: 'jump', id: p.id });
      }
      if (!k.jump && p.vy < -4) p.vy = -4;
      p.vy = Math.min(MAXFALL, p.vy + GRAV);
      const air = !p.ground;
      const dx = moveX(s, p, p.vx);
      if (!dx && p.vx) p.vx = 0;
      const dy = moveY(s, p, p.vy);
      if (air && p.ground) s.events.push({ t: 'land', id: p.id });
      carry(s, p, dx, dy, 0);
      if (p.y > H + 10) kill(s, p);
    }

    // water, fire, touch
    for (const p of s.players) if (alive(p)) {
      if (p.lit && touching(s, p, t => t === 'r' || (t === 'R' && !s.active[1]) || (t === 'S' && !s.active[2]))) {
        p.lit = false; s.events.push({ t: 'out', id: p.id, x: cx(p), y: p.y });
      } else if (!p.lit) {
        const wet = touching(s, p, t => t === 'r' || (t === 'R' && !s.active[1]) || (t === 'S' && !s.active[2]));
        const friend = s.players.some(q => q !== p && alive(q) && q.lit && Math.abs(q.x - p.x) < PW + 3 && Math.abs(q.y - p.y) < PH + 3);
        if (!wet && (friend || touching(s, p, t => t === 'f'))) { p.lit = true; s.events.push({ t: 'lit', id: p.id, x: cx(p), y: p.y }); }
      }
      for (const k of s.sparks) if (!k.got && Math.abs(k.x - cx(p)) < 26 && Math.abs(k.y - cy(p)) < 28) {
        k.got = true; s.events.push({ t: 'spark', x: k.x, y: k.y });
      }
    }
    if (!s.hasFire && s.players.every(p => alive(p) && !p.lit)) { s.lost = 80; s.events.push({ t: 'dark' }); return s; }

    if (s.players.every(p => atGoal(s, p))) { s.won = true; s.events.push({ t: 'win' }); }
    return s;
  }

  function atGoal(s, p) {
    return alive(p) && p.lit && p.x + PW > s.goal.x - 8 && p.x < s.goal.x + T + 8 && p.y + PH > s.goal.y && p.y < s.goal.y + T;
  }

  /* Whole changing state as plain numbers, for online play. A lamp's support: -1 none, 0-3 a lamp, 10+ a lift. */
  const r2 = v => Math.round(v * 100) / 100;
  function pack(s) {
    return [s.frame, s.won ? 1 : 0, s.lost, (s.active[1] ? 1 : 0) | (s.active[2] ? 2 : 0) | (s.gateOpen.A ? 4 : 0) | (s.gateOpen.B ? 8 : 0),
      s.sparks.reduce((n, k, i) => n | (k.got ? 1 << i : 0), 0), s.lifts.map(l => r2(l.y)), s.stones.map(m => m.t.slice()),
      s.players.map(p => [r2(p.x), r2(p.y), r2(p.vx), r2(p.vy), (p.lit ? 1 : 0) | (p.ground ? 2 : 0) | (p.held ? 4 : 0) | (p.face > 0 ? 8 : 0),
        p.on ? (s.lifts.includes(p.on) ? 10 + s.lifts.indexOf(p.on) : p.on.id) : -1, p.coyote, p.buffer, p.dead])];
  }
  /* Writes a packed state into s; anything malformed is refused before a single field changes. */
  function unpack(s, a) {
    const nums = (v, n) => Array.isArray(v) && v.length === n && v.every(Number.isFinite);
    if (!Array.isArray(a) || a.length !== 8 || !nums(a.slice(0, 5), 5) || !nums(a[5], s.lifts.length)) return false;
    if (!Array.isArray(a[6]) || a[6].length !== s.stones.length || !a[6].every(t => nums(t, s.players.length))) return false;
    if (!Array.isArray(a[7]) || a[7].length !== s.players.length || !a[7].every(p => nums(p, 9) && Math.abs(p[0]) < 5000 && Math.abs(p[1]) < 5000)) return false;
    s.frame = a[0]; s.won = !!a[1]; s.lost = a[2]; s.active = { 1: !!(a[3] & 1), 2: !!(a[3] & 2) }; s.gateOpen = { A: !!(a[3] & 4), B: !!(a[3] & 8) };
    s.sparks.forEach((k, i) => { k.got = !!(a[4] >> i & 1); }); s.lifts.forEach((l, i) => { l.y = a[5][i]; }); s.stones.forEach((m, i) => { m.t = a[6][i].slice(); });
    s.players.forEach((p, i) => {
      const v = a[7][i]; [p.x, p.y, p.vx, p.vy] = v; p.lit = !!(v[4] & 1); p.ground = !!(v[4] & 2); p.held = !!(v[4] & 4); p.face = v[4] & 8 ? 1 : -1;
      p.on = v[5] >= 10 ? s.lifts[v[5] - 10] || null : v[5] >= 0 && v[5] !== i ? s.players[v[5]] || null : null; p.coyote = v[6]; p.buffer = v[7]; p.dead = v[8];
    });
    return true;
  }

  root.Koz = { pack, unpack, T, COLS, ROWS, W, H, PW, PH, LIGHT, LEVELS, build, create, step, hits, tile, atGoal };
})(typeof window !== 'undefined' ? window : globalThis);
