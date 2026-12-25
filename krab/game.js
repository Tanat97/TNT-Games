/* KRAB KOLONİYASI — oyunçunun krabı, idarəetmə, görüntü və əsas dövr */
(function () {
  'use strict';
  const K = window.K, G = K.G, W = K.World, N = K.Net, Sim = K.Sim, Sfx = K.Sfx, Mo = K.Models, T = window.THREE, { clamp, lerp, rnd, smooth } = K, hyp = Math.hypot, H = (x, z) => W.height(x, z);
  const KEY = 'krab-1' + (window.name || ''), touch = matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window && innerWidth < 900;
  const Game = K.Game = { P: null, me: null, touch, paused: true, started: false, build: null, req, pay, stats, save, count, addXp, gearMax, start, migrate, players, ctx: null, act, eat, wave: doWave, dash: doDash, shield: doShield, openBuild, placeBuild, stopBuild, rotBuild, marks, views: null, gene: () => migrateGain() };
  const newP = () => ({ lvl: 1, xp: 0, pk: {}, g: { claw: 1, shell: 1, legs: 1, bag: 1 }, pearl: 0, skin: 0, hat: 0, os: [0], oh: [0], pets: {}, pet: '', tut: 0, tc: 0, q: [], st: {}, ach: {}, day: '', streak: 0, gene: 0, pend: 0 });
  let P = null, own = null, played = 0, crab = null, petM = null, stTime = 0, saveT = 0;
  const me = Game.me = { x: 0, z: 5, y: 0, r: 0, vx: 0, vz: 0, v: 0, hp: 100, hung: 100, bag: {}, atk: 0, atkT: 0, struck: false, dashT: 0, dashCd: 0, inv: 0, waveCd: 0, shT: 0, shCd: 0, dead: 0, calm: 9, seq: 0, sw: 0, petCd: 0 };

  /* ---------- yaddaş ---------- */
  function read() { try { const o = JSON.parse(localStorage.getItem(KEY)), d = o && JSON.parse(o.d); if (!d || !d.p) return null; return { n: +o.n || 0, at: +o.at || 0, p: Object.assign(newP(), d.p, { g: Object.assign(newP().g, d.p.g) }), w: d.w }; } catch (e) { return null; } }
  function save() { if (!P || !own) return; try { localStorage.setItem(KEY, JSON.stringify({ n: Math.round(played), at: Date.now(), d: JSON.stringify({ p: P, w: Sim.dump(own) }) })); } catch (e) { /* full or blocked */ } saveT = 0; }

  /* ---------- göstəricilər ---------- */
  const pk = k => P.pk[k] | 0, petL = k => P.pet === k ? P.pets[k] | 0 : 0, geneM = () => 1 + .06 * P.gene;
  function stats() {
    const g = P.g; return {
      dmg: 10 * Math.pow(1.2, g.claw - 1) * (1 + .12 * pk('dmg')) * geneM(), hp: Math.round((90 + 6 * P.lvl + 18 * pk('hp')) * Math.pow(1.12, g.shell - 1)), sp: Math.min(12.5, 6.4 * (1 + .035 * Math.min(12, g.legs - 1)) * (1 + .05 * pk('spd')) * (1 + (petL('ray') ? .06 + .02 * petL('ray') : 0))),
      bag: 40 + 20 * (g.bag - 1) + 15 * pk('bag'), gat: (1 + .14 * (g.claw - 1) + .2 * pk('gat') + (petL('horse') ? .1 + .08 * petL('horse') : 0)) * geneM(), reg: 1 + .6 * pk('reg'), crit: .05 + .07 * pk('crit'), leech: .03 * pk('leech'), cool: Math.pow(.91, pk('cool')), wave: 1.7 * (1 + .25 * pk('wave')), hung: Math.pow(.88, pk('hung')), xp: (1 + .08 * pk('xp')) * geneM(), press: g.shell
    };
  }
  function gearMax() { return 3 + 2 * Sim.maxL('shop'); }
  K.pressReq = t => t < 2 ? 1 : t === 2 ? 2 : t === 3 ? 4 : t === 4 ? 6 : 8 + (t - 5) * 2;
  const bagN = () => K.R.reduce((s, r) => s + (me.bag[r] || 0), 0); Game.bagN = bagN;
  function req(m) { if (N.on && !N.host) N.ask(m); else Sim.req(m, N.me); }
  const waits = {}; let wid = 0; function pay(c, f) { if (!Sim.can(c)) { Sfx.play('no'); K.UI.toast('Ehtiyat çatmır'); return; } const tag = N.me + '-' + ++wid; waits[tag] = f; req({ q: 'pay', c, tag }); }

  /* ---------- təcrübə, tapşırıqlar, nailiyyətlər ---------- */
  function addXp(n) { P.xp += n * stats().xp * (1 + .1 * Sim.maxL('shrine')); let up = 0; while (P.xp >= K.xpFor(P.lvl)) { P.xp -= K.xpFor(P.lvl); P.lvl++; P.pend++; up++; } if (up) { me.hp = stats().hp; Sfx.play('level'); G.puff(me.x, me.y + 1, me.z, { n: 40, c: '#ffd77a', e: 2.5, s: 5, z: .7, t: 1.1 }); K.UI.big('Səviyyə ' + P.lvl, 'Qabığınızı dəyişib yeni güc seçin'); K.UI.dirty(); save(); } }
  function pearls(n) { P.pearl += n; K.UI.float(me.x, me.y + 2.4, me.z, '+' + n + ' inci', 'p'); K.UI.dirty(); } Game.pearls = pearls;
  function count(k, n) { n = n || 1; P.st[k] = (P.st[k] || 0) + n; const t = K.TUT[P.tut]; if (t && t.k === k) { P.tc += n; tut(); } P.q.forEach(q => { if (q.k === k && q.c < q.n) { q.c = Math.min(q.n, q.c + n); if (q.c >= q.n) { Sfx.play('coin'); K.UI.toast('Tapşırıq hazırdır: mükafatı götürün', 'g'); } } }); ach(); K.UI.dirty(); }
  function tut() {
    for (let i = 0; i < 20; i++) {
      const t = K.TUT[P.tut]; if (!t) return; const S = Sim.S; if (P.tc < t.n) { if (t.k.startsWith('b_') && S.b.some(b => b.t === t.k.slice(2)) || t.k === 'nest' && S.nest.l > 1 || t.k === 'night' && S.night > 0 || t.k === 'gear' && Object.values(P.g).some(v => v > 1) || (P.st[t.k] || 0) >= t.n * 3) P.tc = t.n; else return; }
      P.tut++; P.tc = 0; Sfx.play('coin'); addXp(14 + P.tut * 4); pearls(P.tut % 3 === 0 ? 3 : 1); K.UI.toast('Hazırdır: ' + t.t, 'g');
    }
  }
  const newQ = () => { const o = K.QUEST.filter(q => (q.lv || 1) <= P.lvl && !P.q.some(x => x.k === q.k)), q = K.pick(o), s = q.s == null ? .16 : q.s, n = Math.max(1, Math.round(q.n * (1 + s * (P.lvl - 1)))); return { k: q.k, n, c: 0, x: Math.round(30 + P.lvl * 11), p: 2 + Math.floor(P.lvl / 5) + (s < .2 && q.n === 1 ? 2 : 0) }; };
  const fillQ = () => { while (P.q.length < 3) P.q.push(newQ()); }; Game.claim = i => { const q = P.q[i]; if (!q || q.c < q.n) return; P.q.splice(i, 1); pearls(q.p); addXp(q.x); Sfx.play('chest'); fillQ(); count('quest'); save(); }; Game.skip = i => { P.q.splice(i, 1); fillQ(); };
  function ach() { K.ACH.forEach(a => { const v = P.st[a[0]] || 0; let i = P.ach[a[0]] | 0; while (v >= K.achAt(a, i)) { i++; P.ach[a[0]] = i; pearls(3 + i * 2); K.UI.toast('Nailiyyət: ' + a[1] + ' ' + i, 'g'); Sfx.play('level'); } }); }

  /* ---------- başlamaq ---------- */
  function start(w) {                                               // w: öz dünyası; qonaqda dünya sonra gəlir
    if (w) { Sim.start(w); } G.reset(); clearViews(); me.x = [0, 2.6, -2.6, 0][N.on ? N.me : 0]; me.z = me.x ? 6 : N.on && N.me ? 8 : 5.2; me.r = Math.PI; me.vx = me.vz = 0; me.dead = 0; me.hp = Math.min(me.hp, stats().hp); me.y = H(me.x, me.z); tut(); K.UI.dirty(); cam.x = me.x; cam.z = me.z; cam.y = me.y;
  }
  const own0 = seed => { const S = Sim.fresh(seed); S.stock.food += P.gene * 40; S.stock.stone += P.gene * 40; S.stock.coral += P.gene * 40; return S; };
  function migrateGain() { const S = own; return S && S.nest.l >= 6 && S.night >= 12 ? Math.floor(S.nest.l - 4 + S.night / 10) : 0; }
  function migrate() { const g = migrateGain(); if (!g || N.on) return; P.gene += g; count('migr'); own = own0(); me.bag = {}; start(own); save(); K.UI.big('Yeni sahil', '+' + g + ' irsi güc. Koloniyanı yenidən qurun'); Sfx.play('level'); }

  /* ---------- hadisələr (sim → oyunçu) ---------- */
  const pfx = (x, z, o, h) => G.puff(x, H(x, z) + (h || 1), z, o), dist = (x, z) => hyp(x - me.x, z - me.z), vol = (x, z) => 1 - dist(x, z) / 45, snd = (k, x, z) => { if (dist(x, z) < 42) Sfx.play(k, vol(x, z)); }, who = i => i === N.me ? 'Siz' : (N.seats[i] || {}).name || 'Dostunuz', guest = () => N.on && !N.host;
  const shots = [], flashes = []; let shakeT = 0; const shake = v => { shakeT = Math.max(shakeT, v); };
  function onEv(e) {
    if (!e || typeof e !== 'object' || !P) return; const UI = K.UI, mine = e.to === N.me || e.by === N.me;
    switch (e.k) {
      case 'gone': if (guest()) Sim.gone.set(e.n, 999); G.dirty = true; break;
      case 'back': if (guest()) Sim.gone.delete(e.n); G.dirty = true; break;
      case 'no': if (mine) { Sfx.play('no'); UI.toast('Bu alınmadı: ehtiyat çatmır və ya yer uyğun deyil'); } break;
      case 'paid': if (mine && waits[e.tag]) { const f = waits[e.tag]; delete waits[e.tag]; f(); UI.dirty(); } break;
      case 'built': pfx(e.x, e.z, { n: 26, c: '#ffe0a8', s: 4, t: .9 }, .4); pfx(e.x, e.z, { n: 12, b: 1, s: 2 }); snd('build', e.x, e.z); if (mine) { count('build'); count('b_' + e.t); addXp(8); } else UI.toast(who(e.by) + ' tikdi: ' + K.B[e.t].n); G.dirty = true; UI.dirty(); break;
      case 'upg': pfx(e.x, e.z, { n: 30, c: '#7dffd8', e: 2, s: 4, t: 1 }); snd('build', e.x, e.z); if (mine) { count('build'); addXp(8 + e.l * 6); } else UI.toast(who(e.by) + ' gücləndirdi: ' + K.B[e.t].n + ' ' + e.l); UI.dirty(); break;
      case 'nest': pfx(0, 0, { n: 70, c: '#ffd77a', e: 2.2, s: 8, t: 1.6, up: 6 }, 2); Sfx.play('level'); UI.big('Yuva: səviyyə ' + e.l, newB(e.l)); count('nest'); addXp(30 * e.l); G.dirty = true; UI.dirty(); save(); break;
      case 'fix': pfx(e.x, e.z, { n: 16, c: '#b8ffd0' }); snd('build', e.x, e.z); break; case 'del': pfx(e.x, e.z, { n: 24, c: '#cbb9a0' }, .5); snd('brk', e.x, e.z); G.dirty = true; UI.dirty(); break;
      case 'broke': pfx(e.x, e.z, { n: 34, c: '#ff8f7a', s: 5 }, .6); snd('boom', e.x, e.z); UI.toast('Dağıldı: ' + K.B[e.t].n, 'r'); G.dirty = true; UI.dirty(); break;
      case 'fall': UI.big('Yuva dağıldı', 'Ehtiyatın bir hissəsi itdi. Koloniya yenidən qalxır'); Sfx.play('boom'); shake(1); break;
      case 'night': Sfx.play('night'); UI.big(ord(e.n) + ' gecə', e.boss ? 'Dərinlikdən nəhəng gəlir' : 'Yuvanı qoruyun'); raid = e.d || []; break;
      case 'boss': Sfx.play('boss'); UI.big(K.E[e.e].n, 'Nəhəng yaxınlaşır'); shake(.6); break;
      case 'dawn': raid = []; Sfx.play('dawn'); if (e.ok) { count('night'); UI.big('Səhər açıldı', e.n + ' gecəyə dözdünüz'); addXp(24 + e.n * 5); pearls(1 + (e.n % 5 === 0 ? 5 : 0) + (e.pearl | 0)); if (e.n % 5 === 0) report(e.n); } else UI.big('Səhər açıldı', 'Yuvanı təmir edin və hazırlaşın'); save(); break;
      case 'born': pfx(0, 3, { n: 14, c: '#ffb48a', b: 0 }); UI.toast('Yeni krab doğuldu. Koloniya: ' + e.n, 'g'); Sfx.play('coin'); break;
      case 'saved': UI.toast('Azmış krab koloniyaya qoşuldu', 'g'); Sfx.play('level'); if (mine) { count('rescue'); addXp(40); pearls(2); } break;
      case 'found': if (mine) UI.toast('Krab arxanızca gəlir. Onu yuvaya aparın', 'g'); break;
      case 'ev': evNote(e); break; case 'evend': UI.toast('Tacir ahtapot getdi'); break;
      case 'dep': if (!mine) break; break;
      case 'out': pfx(e.x, e.z, { n: 40, c: '#7dffd8', e: 2, s: 6 }); UI.big('Karakol quruldu', e.n); Sfx.play('level'); if (mine) addXp(60); UI.dirty(); break;
      case 'chest': pfx(e.x, e.z, { n: 50, c: '#ffd24a', e: 2.4, s: 5, up: 6, t: 1.2 }); snd('chest', e.x, e.z); if (dist(e.x, e.z) < 26) loot(e); break;
      case 'kill': kill(e); break; case 'hurt': if (e.to === N.me) hurtMe(e); break; case 'gdie': pfx(e.x, e.z, { n: 14, c: '#c9d2d8' }); break;
      case 'boom': flashes.push({ x: e.x, z: e.z, r: e.r, t: .35, m: .35, c: e.c }); pfx(e.x, e.z, { n: 26, c: e.c, e: 2, s: e.r * 1.6, up: 1 }, .6); snd('shock', e.x, e.z); break;
      case 'shot': shots.push({ x: e.x, y: e.y, z: e.z, vx: e.vx, vz: e.vz, t: 1.7, c: G.lin(e.c) }); snd('zap', e.x, e.z); break;
      case 'zap': zap(e); break;
    }
  }
  const ord = n => window.TNT && TNT.ord ? TNT.ord(n) : n + '-ci'; Game.ord = ord;
  const newB = l => { const n = K.BK.filter(k => K.B[k].lv === l).map(k => K.B[k].n); return n.length ? 'Yeni tikili: ' + n.join(', ') : 'Koloniyanın ərazisi böyüdü'; };
  const report = n => { try { if (window.TNT) TNT.report('krab', { result: 'win', mode: N.on && N.seats.filter(Boolean).length > 1 ? 'online' : 'bot', level: n >= 20 ? 2 : n >= 10 ? 1 : 0 }); } catch (e) { /* standalone */ } };
  let raid = [], evSeen = 0, orbs = []; Game.raid = () => raid;
  function evNote(e) { const s = { chest: 'Yaxınlığa sandıq düşdü', lost: 'Azmış krab kömək istəyir', bloom: 'Plankton yağışı: parıltıları yığın', gold: 'Qızıl balıq göründü, tez tutun', trader: 'Tacir ahtapot yuvaya gəldi' }[e.e]; if (s) { K.UI.toast(s, 'g'); Sfx.play('coin'); } }
  function loot(e) { const s = stats(), t = e.tier | 0; pearls(3 + t * 2 + (Math.random() * 3 | 0)); count('chest'); addXp(35 + t * 30); const r = K.R.slice(1, 2 + Math.min(4, 1 + t)); for (let i = 0; i < 3; i++) give(K.pick(r), Math.round(rnd(6, 12) * (1 + t * .4) * Math.min(2.5, s.gat)), e.x, e.z); if (!e.sea && Math.random() < .34 || !e.sea && t > 1 && !Object.keys(P.pets).length) { const k = K.pick(K.PK); P.pets[k] = (P.pets[k] | 0) + 1; if (!P.pet) { P.pet = k; setPet(); } K.UI.big('Yoldaş: ' + K.PETS[k].n, P.pets[k] > 1 ? 'Səviyyə ' + P.pets[k] : K.PETS[k].d); } save(); }
  function give(r, n, x, z) { const f = Math.max(0, stats().bag - bagN()), k = Math.min(n, f); if (r === 'pearl') { pearls(n); return; } if (k < n && !me.fullT) { me.fullT = 16; K.UI.toast('Kisə doludur. Yükü yuvaya aparın', 'r'); } if (k <= 0) return; me.bag[r] = (me.bag[r] || 0) + k; count('g_' + r, k); count('gath', k); K.UI.float(x, H(x, z) + 1.4, z, '+' + k + ' ' + K.RES[r].n.toLocaleLowerCase('az'), r); for (let i = 0; i < Math.min(6, k); i++) orbs.push({ x: x + rnd(-.5, .5), y: H(x, z) + rnd(.4, 1.4), z: z + rnd(-.5, .5), vx: rnd(-3, 3), vy: rnd(2, 5), vz: rnd(-3, 3), t: 0, c: G.lin(K.RES[r].c) }); }
  function kill(e) {
    const d = K.E[e.e], v = views.get(e.id); if (!d) return; const y = H(e.x, e.z) + d.y; G.puff(e.x, y, e.z, { n: d.boss ? 90 : 22, c: '#ff8a6a', e: 1.4, s: d.boss ? 9 : 4.5 }); G.puff(e.x, y, e.z, { n: d.boss ? 40 : 10, b: 1, s: 2.5, t: 1.4 }); snd('kill', e.x, e.z); if (v) { scene.remove(v.m); views.delete(e.id); } if (d.boss) { shake(1); Sfx.play('level'); }
    if (dist(e.x, e.z) > 34) return; const own1 = e.by === N.me, m = own1 || d.boss ? 1 : .45; addXp(d.xp * (1 + .22 * (e.l - 1)) * m); if (own1) count('kill'); if (d.boss) { count('boss'); pearls(10 + e.l); save(); } if (e.e === 11) { if (own1) pearls(3 + (Math.random() * 3 | 0)); } else if (own1) { give('food', Math.max(1, Math.round(d.food * .6)), e.x, e.z); if (Math.random() < .05) pearls(1); }
  }
  function hurtMe(e) {
    if (me.dead || me.inv > 0) { if (!me.dead) K.UI.float(me.x, me.y + 2, me.z, 'Yayındı', 'w'); return; }
    if (me.shT > 0) { Sfx.play('shield'); K.UI.float(me.x, me.y + 2, me.z, 'Qorundu', 'w'); if (e.id) req({ q: 'hit', i: [e.id], d: stats().dmg * .6 }); return; }
    const d = Math.max(1, +e.d || 0); me.hp -= d; me.calm = 0; G.hurt = Math.min(1, .35 + d / 60); shake(.35); Sfx.play('hurt'); K.UI.float(me.x, me.y + 2, me.z, '-' + Math.round(d), 'r'); G.puff(me.x, me.y + .8, me.z, { n: 10, c: '#ff6a4a' }); if (pk('thorn') && e.id) req({ q: 'hit', i: [e.id], d: 5 * pk('thorn') * (1 + P.lvl * .1) }); if (navigator.vibrate && touch) try { navigator.vibrate(30); } catch (x) { /* optional */ } if (me.hp <= 0) die();
  }
  function die() { me.hp = 0; me.dead = 5; me.shT = 0; Sfx.play('die'); let l = 0; K.R.forEach(r => { const n = Math.ceil((me.bag[r] || 0) / 2); me.bag[r] = (me.bag[r] || 0) - n; l += n; }); K.UI.big('Məğlub oldunuz', l ? 'Yükün yarısı itdi. Yuvaya qayıdırsınız' : 'Yuvaya qayıdırsınız'); count('dead'); stopBuild(); }
  function zap(e) {
    const y = H(e.x, e.z) + 2; if (e.a === 1) { flashes.push({ x: e.x, z: e.z, r: e.r, t: .4, m: .4, c: '#8fe0ff' }); snd('shock', e.x, e.z); return; } const Y = H(e.X, e.Z) + .9; beams.push({ a: [e.x, y, e.z], b: [e.X, Y, e.Z], t: .16, c: e.a === 2 ? '#ff9a3a' : '#ffe9b0', w: e.a === 2 ? .22 : .07 }); snd(e.a === 2 ? 'boom' : 'zap', e.x, e.z); G.puff(e.X, Y, e.Z, { n: e.a === 2 ? 40 : 6, c: e.a === 2 ? '#ff7a2a' : '#ffe9b0', e: 2, s: e.a === 2 ? 7 : 3 }); if (e.a === 2) flashes.push({ x: e.X, z: e.Z, r: 3.6, t: .3, m: .3, c: '#ff8a3a' });
  }

  /* ---------- hücum və bacarıqlar ---------- */
  const inp = Game.inp = { x: 0, z: 0, atk: false, mx: 0, my: 0 }; let keys = {};
  const enemyNear = (r, x, z) => { let b = null, q = r; views.forEach(v => { if (v.k === K.GUARD) return; const d = hyp(v.x - (x == null ? me.x : x), v.z - (z == null ? me.z : z)) - K.E[v.k].rad; if (d < q) { q = d; b = v; } }); return b; };
  const alive = (n, dec) => { if (dec) { const S = Sim.S; return !(hyp(n.x, n.z) < 4 || S.b.some(b => hyp(b.x - n.x, b.z - n.z) < K.B[b.t].r)); } return !Sim.gone.has(n.id) && !Sim.S.b.some(b => hyp(b.x - n.x, b.z - n.z) < K.B[b.t].r + 1); };
  const nodeNear = r => { let b = null, q = r; W.nodesNear(me.x, me.z, r + 1.5, (n, d) => { d -= K.NODES[n.t].rad * n.s; if (d < q && alive(n)) { q = d; b = n; } }); return b; };
  function strike() {
    const s = stats(), hits = [], cr = Math.random() < s.crit, d = s.dmg * rnd(.9, 1.1) * (cr ? 2 : 1), fx = Math.sin(me.aim), fz = Math.cos(me.aim); let any = false;
    views.forEach(v => { if (v.k === K.GUARD) return; const dx = v.x - me.x, dz = v.z - me.z, q = hyp(dx, dz), R = K.E[v.k].rad; if (q - R < 2.7 && (dx * fx + dz * fz) / (q || 1) > (q - R < 1 ? -.2 : .25)) { hits.push(v.id); hitFx(v, d, cr); } });
    if (hits.length) { any = true; req({ q: 'hit', i: hits, d, x: fx * 5, z: fz * 5 }); if (s.leech) me.hp = Math.min(s.hp, me.hp + d * s.leech); Sfx.play('hit'); shake(cr ? .22 : .1); }
    if (!hits.length || !enemyNear(3)) { const n = me.node && alive(me.node) ? me.node : nodeNear(2.3); if (n && hyp(n.x - me.x, n.z - me.z) < 4) { any = true; const t = K.NODES[n.t]; n.dmg += 1 + (P.g.claw - 1) * .28; G.puff(n.x, n.y + .7, n.z, { n: 9, c: t.r === 'pearl' ? '#ffd9ec' : K.RES[t.r].c, s: 3.4, t: .6 }); Sfx.play('chip'); bump = { n, t: .18 }; if (n.dmg >= t.hp * (1 + n.tier * .12)) { n.dmg = 0; Sfx.play('brk'); G.puff(n.x, n.y + .6, n.z, { n: 20, c: K.RES[t.r].c, s: 4.5 }); Sim.gone.set(n.id, 170); G.dirty = true; req({ q: 'take', n: n.id }); const m = t.r === 'pearl' ? 1 : s.gat; give(t.r, Math.max(1, Math.round(t.a * n.s * (1 + n.tier * .22) * m)), n.x, n.z); addXp(2 + n.tier); me.node = null; } } }
    if (!any) Sfx.play('swing');
  }
  let bump = null;
  function hitFx(v, d, cr) { v.fl = .09; v.hp = Math.max(1, v.hp - d / K.eHp(v.k, v.l) * 100); K.UI.float(v.x, v.y + K.E[v.k].rad + .8, v.z, Math.round(d) + (cr ? '!' : ''), cr ? 'c' : 'd'); G.puff(v.x, v.y + .3, v.z, { n: cr ? 14 : 7, c: '#ffd9b0', e: 1.6, s: 4, t: .4 }); }
  function doDash() { if (me.dead || me.dashCd > 0 || Game.paused) return; const s = stats(); me.dashT = .2; me.inv = .36; me.dashCd = 1.9 * s.cool; const m = hyp(me.ix || 0, me.iz || 0); me.dx = m > .1 ? me.ix / m : Math.sin(me.r); me.dz = m > .1 ? me.iz / m : Math.cos(me.r); Sfx.play('dash'); G.puff(me.x, me.y + .3, me.z, { n: 14, b: 1, s: 3 }); G.puff(me.x, me.y + .1, me.z, { n: 10, c: '#d9c79a', s: 3, t: .5 }); }
  function doWave() { if (P.lvl < 3) return K.UI.toast('Dalğa zərbəsi 3-cü səviyyədə açılır'); if (me.dead || me.waveCd > 0 || Game.paused) return; const s = stats(), R = 5.8, d = s.dmg * s.wave, L = []; me.waveCd = 8.5 * s.cool; me.atk = .4; views.forEach(v => { if (v.k === K.GUARD) return; const q = hyp(v.x - me.x, v.z - me.z); if (q < R + K.E[v.k].rad) { L.push(v); hitFx(v, d); } }); L.slice(0, 20).forEach(v => { const q = hyp(v.x - me.x, v.z - me.z) || 1; req({ q: 'hit', i: [v.id], d, x: (v.x - me.x) / q * 17, z: (v.z - me.z) / q * 17, s: 1.5 }); }); flashes.push({ x: me.x, z: me.z, r: R, t: .45, m: .45, c: '#8ff5ff' }); G.puff(me.x, me.y + .4, me.z, { n: 60, c: '#9ff5ff', e: 1.6, s: 11, up: 1, t: .7 }); G.puff(me.x, me.y + .4, me.z, { n: 24, b: 1, s: 7, t: 1.3 }); Sfx.play('wave'); shake(.6); me.seq |= 0; me.waveFx = 1; }
  function doShield() { if (P.lvl < 6) return K.UI.toast('Qabığa çəkilmək 6-cı səviyyədə açılır'); if (me.dead || me.shCd > 0 || Game.paused) return; me.shT = 3; me.shCd = 17 * stats().cool; Sfx.play('shield'); }
  function eat() { if (me.dead || Game.paused) return; if (me.hung > 96 && me.hp >= stats().hp) return K.UI.toast('Hələ ac deyilsiniz'); const n = 4, near = hyp(me.x, me.z) < K.nestR(Sim.S.nest.l), f = () => { me.hung = Math.min(100, me.hung + 32); me.hp = Math.min(stats().hp, me.hp + stats().hp * .14); Sfx.play('eat'); G.puff(me.x, me.y + 1, me.z, { n: 12, c: '#a8f07a' }); K.UI.dirty(); }; if ((me.bag.food || 0) >= n) { me.bag.food -= n; f(); } else if (near && Sim.S.stock.food >= n) pay({ food: n }, f); else { Sfx.play('no'); K.UI.toast('Yanınızda yem yoxdur'); } }

  /* ---------- tikinti rejimi ---------- */
  let ghost = null, gRing = null;
  function openBuild(t) { stopBuild(); const m = new T.Mesh(Mo.bld(t), new T.MeshBasicMaterial({ color: 0x55ffcc, transparent: true, opacity: .45, depthWrite: false })); scene.add(m); const f = K.B[t].r + 2.6; let x = me.x + Math.sin(me.r) * f, z = me.z + Math.cos(me.r) * f, R = K.nestR(Sim.S.nest.l) - 1; for (let i = 0; i < 60 && !Sim.canPlace(t, x, z); i++) { const a = i * .6 + Math.atan2(me.x, me.z), d = Math.min(R, 6 + i * .3); x = Math.sin(a) * d; z = Math.cos(a) * d; } ghost = m; Game.build = { t, x, z, a: 0 }; K.UI.building(true); }
  function stopBuild() { if (ghost) scene.remove(ghost); ghost = null; if (Game.build) { Game.build = null; K.UI.building(false); } }
  function rotBuild() { if (Game.build) Game.build.a = (Game.build.a + 1) & 7; }
  function placeBuild() { const b = Game.build; if (!b) return; if (!Sim.can(K.costB(b.t, 1))) { Sfx.play('no'); return K.UI.toast('Ehtiyat çatmır'); } if (!Sim.canPlace(b.t, b.x, b.z)) { Sfx.play('no'); return K.UI.toast('Bura tikmək olmur'); } req({ q: 'build', t: b.t, x: b.x, z: b.z, a: b.a }); if (b.t === 'wall') { const a = b.a * Math.PI / 4; b.x += Math.cos(a) * 1.9; b.z -= Math.sin(a) * 1.9; } else stopBuild(); }
  const ray = new T.Raycaster(), pt = new T.Vector2(), hitP = new T.Vector3(); function ground(px, py) { pt.set(px / innerWidth * 2 - 1, 1 - py / innerHeight * 2); ray.setFromCamera(pt, G.cam); let t = 4; for (let i = 0; i < 90; i++) { ray.ray.at(t, hitP); const d = hitP.y - H(hitP.x, hitP.z); if (d < .05) return hitP; t += Math.max(.1, d * .7); if (t > 90) return null; } return null; }

  /* ---------- görüntü: düşmənlər, tikililər, yerlər ---------- */
  let scene, cam = { x: 0, y: 0, z: 0, yaw: .5, pitch: .66, dist: 14, sh: 0 }; Game.camera = cam; const views = Game.views = new Map(), bv = new Map(), lv = new Map(), rem = {}, beams = [];
  function clearViews() { views.forEach(v => v.m && scene.remove(v.m)); views.clear(); bv.forEach(o => scene.remove(o.m)); bv.clear(); lv.forEach(o => { scene.remove(o.m); if (o.f) scene.remove(o.f); }); lv.clear(); orbs = []; shots.length = 0; raid = []; }
  function snap(a, far) {
    const seen = new Set(); for (let i = 0; i + 7 < a.length; i += 8) {
      const id = a[i], k = a[i + 1], x = a[i + 2] / 20, z = a[i + 3] / 20, r = a[i + 4] / 50; if (k !== K.GUARD && !K.E[k]) continue; seen.add(id); let v = views.get(id);
      if (!v) { v = { id, k, x, z, r, y: 0, hp: 100, fl: 0, g: 0, m: null }; if (k !== K.GUARD) { v.m = new T.Mesh(Mo.enemy(k), Mo.eMat(k)); v.m.castShadow = true; v.mat = v.m.material; scene.add(v.m); } views.set(id, v); } v.tx = x; v.tz = z; v.tr = r; if (v.fl <= 0 || a[i + 5] < v.hp) v.hp = a[i + 5]; v.st = a[i + 6]; v.l = a[i + 7]; if (!v.st) v.sT = 0;
    } views.forEach((v, id) => { if (!seen.has(id)) { if (v.m) scene.remove(v.m); views.delete(id); } });
  }
  /* Yerə oturan işarələr */
  const decals = []; let dn = 0; function decal(x, z, r, c, a, mode, rot, len) {
    let d = decals[dn]; if (!d) { const nu = 28, nv = 4, g = new T.BufferGeometry(), I = [], UV = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) UV.push(i / nu, j / nv); for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const p = i * (nv + 1) + j; I.push(p, p + 1, p + nv + 1, p + 1, p + nv + 2, p + nv + 1); } g.setIndex(I); g.setAttribute('uv', new T.Float32BufferAttribute(UV, 2)); g.setAttribute('position', new T.BufferAttribute(new Float32Array((nu + 1) * (nv + 1) * 3), 3)); const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { c: { value: new T.Color() }, a: { value: 1 }, k: { value: 0 } }, vertexShader: 'varying vec2 u; void main(){ u = uv; vec4 p = modelViewMatrix*vec4(position,1.); p.z += .35; gl_Position = projectionMatrix*p; }', fragmentShader: 'varying vec2 u; uniform vec3 c; uniform float a,k; void main(){ float e = k < .5 ? smoothstep(.86,.95,u.y)+.22*u.y : smoothstep(.36,.46,abs(u.y-.5))+.28*(1.-u.x)+.1; gl_FragColor = vec4(c*1.5, a*e); }' }); d = decals[dn] = new T.Mesh(g, m); d.frustumCulled = false; d.renderOrder = 3; scene.add(d); }
    dn++; d.visible = true; const p = d.geometry.attributes.position, uv = d.geometry.attributes.uv, S = Math.sin(rot || 0), C = Math.cos(rot || 0); for (let i = 0; i < p.count; i++) { const u = uv.getX(i), v = uv.getY(i); let X, Z; if (mode) { const w = (v - .5) * r * 2, l = u * len; X = x + S * l + C * w; Z = z + C * l - S * w; } else { const an = u * 6.2832; X = x + Math.sin(an) * r * v; Z = z + Math.cos(an) * r * v; } p.setXYZ(i, X, H(X, Z) + .1, Z); } p.needsUpdate = true; d.material.uniforms.c.value.set(c).convertSRGBToLinear(); d.material.uniforms.a.value = a; d.material.uniforms.k.value = mode ? 1 : 0;
  }
  let beamM = []; function drawBeams(dt) { for (let i = beams.length - 1; i >= 0; i--) if ((beams[i].t -= dt) <= 0) beams.splice(i, 1); for (let i = 0; i < Math.max(beams.length, beamM.length); i++) { let m = beamM[i]; const b = beams[i]; if (!m) { m = beamM[i] = new T.Mesh(new T.CylinderGeometry(1, 1, 1, 6, 1, true), new T.MeshBasicMaterial({ transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false })); scene.add(m); } m.visible = !!b; if (!b) continue; const A = new T.Vector3(...b.a), D = new T.Vector3(...b.b).sub(A), l = D.length(); m.position.copy(A).addScaledVector(D, .5); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), D.normalize()); m.scale.set(b.w, l, b.w); m.material.color.copy(G.lin(b.c)).multiplyScalar(3); } }
  function drawEnemies(dt) {
    const f = 1 - Math.exp(-dt * (guest() ? 11 : 24)); G.barsBegin(); const gi = G.inst.guard; gi.count = 0; let boss = null;
    views.forEach(v => {
      if (hyp(v.tx - v.x, v.tz - v.z) > 8) { v.x = v.tx; v.z = v.tz; } v.x = lerp(v.x, v.tx, f); v.z = lerp(v.z, v.tz, f); v.r = K.turn(v.r, v.tr, f); v.g = Math.min(1, v.g + dt * 3); v.fl -= dt;
      if (v.k === K.GUARD) { v.y = H(v.x, v.z); G.put('guard', v.x, v.y, v.z, v.r, 1.15 * v.g); if (v.hp < 99) G.bar(v.x, v.y + 1.4, v.z, .45, v.hp / 100, 'b'); return; }
      const d = K.E[v.k], big = d.boss ? 1 : 1 + Math.min(.45, (v.l - 1) * .02); v.y = H(v.x, v.z) + d.y * big + (d.ai === 'm' ? 0 : Math.sin(G.time * 1.7 + v.id) * .18); const m = v.m; m.position.set(v.x, v.y, v.z); m.rotation.set(v.st ? -.18 : 0, v.r, 0); m.scale.setScalar(big * v.g * (v.fl > 0 ? 1.1 : 1)); m.material = v.fl > .02 ? G.M.flash : v.mat;
      if (v.hp < 100 && !d.boss) G.bar(v.x, v.y + d.rad + .75, v.z, .4 + d.rad * .35, v.hp / 100); if (d.boss) boss = v;
      if (v.st) { v.sT = (v.sT || 0) + dt; const p = Math.min(1, v.sT / .55), a = .35 + .55 * p; if (v.st === 2) decal(v.x, v.z, d.rad + .4, '#ff3a1a', a, 1, v.r, d.boss ? 9 : 6.2); else if (v.st === 3) { const R = d.boss ? 6.2 : d.r; decal(v.x, v.z, R, '#ff3a1a', a); decal(v.x, v.z, R * p, '#ff8a3a', .5); } else if (v.st === 1) decal(v.x + Math.sin(v.r) * d.r * .4, v.z + Math.cos(v.r) * d.r * .4, d.r + .6, '#ff3a1a', a); else decal(v.x, v.z, .35, '#ff3a1a', a, 1, v.r, 8); }
    }); Game.bossV = boss; G.flush('guard');
  }
  let col = [];
  function drawColony(dt) {
    const S = Sim.S, seen = new Set(), nl = S.nest.l; if (!nest) { nest = new T.Mesh(Mo.bld('nest'), G.M.hard); nest.castShadow = nest.receiveShadow = true; scene.add(nest); } nest.scale.setScalar(lerp(nest.scale.x, 1 + Math.min(.36, (nl - 1) * .05), .06)); nest.position.set(0, H(0, 0), 0);
    const nh = S.nest.hp / K.nestHp(nl); if (nh < .995) G.bar(0, nest.position.y + 5.6, 0, 1.8, nh, nh < .4 ? 'r' : 'g');
    for (const b of S.b) { let o = bv.get(b.i); if (!o) { const m = new T.Mesh(Mo.bld(b.t), Mo.bldMat(b.t)); m.castShadow = m.receiveShadow = true; m.position.set(b.x, H(b.x, b.z), b.z); m.rotation.y = b.t === 'wall' ? b.a * Math.PI / 4 : b.a ? b.a * Math.PI / 4 : Math.atan2(b.x, b.z); scene.add(m); o = { m, g: 0, l: b.l }; bv.set(b.i, o); } if (o.l !== b.l) { o.l = b.l; o.g = .5; } seen.add(b.i); o.g = Math.min(1, o.g + dt * 2.2); const s = (1 + Math.min(.28, (b.l - 1) * .045)) * (o.g < 1 ? .3 + .7 * (1 + Math.sin(o.g * 9) * .18 * (1 - o.g)) * smooth(0, .6, o.g) : 1); o.m.scale.setScalar(s); if (b.t === 'cannon') { const e = enemyNear(18, b.x, b.z); if (e) o.m.rotation.y = K.turn(o.m.rotation.y, Math.atan2(e.x - b.x, e.z - b.z), .08); } const h = b.hp / K.hpB(b.t, b.l); if (h < .985) G.bar(b.x, o.m.position.y + 2.6, b.z, .7, h, h < .4 ? 'r' : 'y'); }
    bv.forEach((o, i) => { if (!seen.has(i)) { scene.remove(o.m); bv.delete(i); } });
    /* İşçi krablar: yalnız görüntü, hər cihaz özü tərpədir */
    const n = Math.min(26, S.pop - S.jobs.guard); while (col.length < n) col.push({ x: rnd(-3, 3), z: 3.5 + rnd(0, 1), r: 0, w: rnd(0, 2), t: null, c: G.lin(K.pick(['#ffb38a', '#ff9d7a', '#ffd08a', '#ff8f9a', '#c9a0ff', '#8fd0ff'])), g: 0 }); if (col.length > n) col.length = Math.max(0, n); G.inst.col.count = 0;
    if (hyp(me.x, me.z) < 70) col.forEach((c, i) => { c.g = Math.min(1, c.g + dt); c.w -= dt; if (!c.t && c.w <= 0) { const w = S.b.filter(b => ['farm', 'quarry', 'reef', 'hatch', 'shop'].includes(b.t)), b = Math.random() < .65 && w.length ? K.pick(w) : null, a = rnd(0, 6.28), q = b ? K.B[b.t].r + .5 : rnd(3.6, 6 + nl); c.t = [(b ? b.x : 0) + Math.sin(a) * q, (b ? b.z : 0) + Math.cos(a) * q]; c.w = 9; } let mv = 0; if (c.t) { const dx = c.t[0] - c.x, dz = c.t[1] - c.z, d = hyp(dx, dz); if (d < .3 || c.w <= 0) { c.t = null; c.w = rnd(1, 4); } else { mv = 1; const s = 2.3 * dt; c.x += dx / d * s; c.z += dz / d * s; c.r = K.turn(c.r, Math.atan2(dx, dz) + 1.3, 1 - Math.exp(-dt * 6)); } } for (const b of S.b) { const x = c.x - b.x, z = c.z - b.z, r = K.B[b.t].r + .2, q = hyp(x, z); if (q < r && q > .01) { c.x = b.x + x / q * r + z / q * .05; c.z = b.z + z / q * r - x / q * .05; } } const q = hyp(c.x, c.z); if (q < 3.3) { c.x = c.x / (q || 1) * 3.3 + c.z / (q || 1) * .05; c.z = c.z / (q || 1) * 3.3; } G.put('col', c.x, H(c.x, c.z), c.z, c.r, c.g * (mv ? 1 : .98), c.c); });
    const e = S.ev; if (e && e.k === 'lost') { ev.x = lerp(ev.id === e.id ? ev.x : e.x, e.x, .12); ev.z = lerp(ev.id === e.id ? ev.z : e.z, e.z, .12); ev.id = e.id; G.put('col', ev.x, H(ev.x, ev.z), ev.z, G.time, 1.2, G.lin('#ffe26a')); } G.flush('col');
  }
  const ev = {}; let nest = null;
  function drawPlaces(dt) {
    const S = Sim.S; G.inst.chest.count = 0; const near = W.landmarksNear(me.x, me.z, 80), seen = new Set();
    for (const l of near) { seen.add(l.id); let o = lv.get(l.id); if (!o) { const m = new T.Mesh(Mo.lm(l.t), l.t === 'geode' ? G.M.gem : G.M.prop); m.position.set(l.x, l.y - .15, l.z); m.rotation.y = l.r; m.castShadow = m.receiveShadow = true; scene.add(m); o = { m, l, s: 0 }; lv.set(l.id, o); } if (!S.open.includes(l.id)) G.put('chest', l.x, l.y + .35, l.z, l.r + .5, 1); if (S.out.includes(l.id) && !o.f) { o.f = new T.Mesh(Mo.bld('fort'), G.M.prop); o.f.position.set(l.x, l.y, l.z); o.f.castShadow = true; scene.add(o.f); }
      if (l.t === 'vents') { o.s -= dt; if (o.s < 0) { o.s = .12; const q = K.pick([[0, -4, 4.6], [4, 1, 3.2], [-4, 0, 3.8], [2, 5, 2.4]]), c = Math.cos(l.r), s = Math.sin(l.r); G.puff(l.x + q[0] * c + q[1] * s, l.y + q[2], l.z - q[0] * s + q[1] * c, { n: 1, b: 1, s: .6, t: 2.4, z: 1.6 }); } } if (dist(l.x, l.z) < 40 && !(seenL.has(l.id))) { seenL.add(l.id); if (!S.open.includes(l.id)) K.UI.big(K.LM[l.t].n, 'Sandığı keşikçilər qoruyur'); } }
    lv.forEach((o, id) => { if (!seen.has(id)) { scene.remove(o.m); if (o.f) scene.remove(o.f); lv.delete(id); } });
    const e = S.ev; if (e && e.k === 'chest') { G.put('chest', e.x, H(e.x, e.z) + Math.max(0, (e.t - 106) * 5), e.z, .6, 1); if (Math.random() < dt * 5) G.puff(e.x, H(e.x, e.z) + 1, e.z, { n: 1, b: 1, s: .5, t: 2 }); } G.flush('chest');
    if (e && e.k === 'trader') { if (!trader) { trader = new T.Mesh(Mo.enemy(10), G.M.prop); trader.castShadow = true; scene.add(trader); } trader.visible = true; trader.scale.setScalar(.34); trader.position.set(e.x, H(e.x, e.z) + .95 + Math.sin(G.time * 1.6) * .08, e.z); trader.rotation.y = Math.atan2(me.x - e.x, me.z - e.z); } else if (trader) trader.visible = false;
    if (e && e.k === 'bloom' && evSeen !== e.id) { evSeen = e.id; for (let i = 0; i < 18; i++) { const a = rnd(0, 6.28), d = rnd(1, 11); blooms.push({ x: e.x + Math.sin(a) * d, z: e.z + Math.cos(a) * d, y: rnd(7, 16), t: 42, c: G.lin(K.pick(['#8dff9a', '#7fe8ff', '#ffd86a'])) }); } }
  }
  const seenL = new Set(), blooms = []; let trader = null;
  function drawOrbs(dt) {
    const o = G.inst.orb; o.count = 0;
    for (let i = orbs.length - 1; i >= 0; i--) { const b = orbs[i]; b.t += dt; if (b.t < .3) { b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; } else { const f = 1 - Math.exp(-dt * (6 + b.t * 14)); b.x = lerp(b.x, me.x, f); b.y = lerp(b.y, me.y + .8, f); b.z = lerp(b.z, me.z, f); } if (b.t > .9) { orbs.splice(i, 1); continue; } G.put('orb', b.x, b.y, b.z, 0, .8, b.c); }
    for (let i = blooms.length - 1; i >= 0; i--) { const b = blooms[i], g = H(b.x, b.z) + 1; b.t -= dt; b.y = Math.max(0, b.y - dt * 1.6); if (b.t <= 0) { blooms.splice(i, 1); continue; } if (b.y < 1.5 && dist(b.x, b.z) < 2) { blooms.splice(i, 1); addXp(5 + P.lvl); give('food', 2, b.x, b.z); me.hung = Math.min(100, me.hung + 4); Sfx.play('coin'); continue; } G.put('orb', b.x + Math.sin(G.time + i) * .3, g + b.y, b.z, 0, 1.3 + Math.sin(G.time * 4 + i) * .2, b.c); }
    for (let i = shots.length - 1; i >= 0; i--) { const s = shots[i]; s.t -= dt; s.x += s.vx * dt; s.z += s.vz * dt; s.y = lerp(s.y, H(s.x, s.z) + .9, .1); if (s.t <= 0 || dist(s.x, s.z) < .9 && !me.dead) { shots.splice(i, 1); G.puff(s.x, s.y, s.z, { n: 8, c: '#d9a0ff', e: 1.5 }); continue; } G.put('orb', s.x, s.y, s.z, 0, 1.7, s.c); } G.flush('orb');
    for (let i = flashes.length - 1; i >= 0; i--) { const f = flashes[i]; f.t -= dt; if (f.t <= 0) { flashes.splice(i, 1); continue; } const k = 1 - f.t / f.m; decal(f.x, f.z, f.r * (1 - Math.pow(1 - k, 3)), f.c, 1 - k); }
  }
  /* Balıq dəstələri və uzaqdan keçən balina */
  const sch = []; let whale = null;
  function drawLife(dt) {
    const o = G.inst.fishy; o.count = 0; if (!sch.length) for (let s = 0; s < 5; s++) { const c = [['#ffb14d'], ['#6fd0ff'], ['#ff7a9a'], ['#ffe26a'], ['#9affc8']][s].map(G.lin)[0]; sch.push({ x: rnd(-30, 30), z: rnd(-30, 30), a: rnd(0, 6), h: rnd(2.5, 6), c, f: Array.from({ length: G.phone ? 12 : 20 }, () => [rnd(-1.8, 1.8), rnd(-.9, .9), rnd(-2.2, 2.2), rnd(0, 6)]) }); }
    sch.forEach((s, i) => { s.a += Math.sin(G.time * .3 + i * 2) * dt * .5; s.x += Math.sin(s.a) * dt * 2.2; s.z += Math.cos(s.a) * dt * 2.2; if (hyp(s.x - me.x, s.z - me.z) > 48) { const a = rnd(0, 6.28); s.x = me.x + Math.sin(a) * 42; s.z = me.z + Math.cos(a) * 42; s.a = a + Math.PI + rnd(-.7, .7); } const y = H(s.x, s.z) + s.h, S = Math.sin(s.a), C = Math.cos(s.a); s.f.forEach(f => { const q = Math.sin(G.time * 1.4 + f[3]) * .3; G.put('fishy', s.x + S * f[2] + C * (f[0] + q), y + f[1] + q * .4, s.z + C * f[2] - S * (f[0] + q), s.a + Math.sin(G.time * 2 + f[3]) * .15, .34, s.c); }); }); G.flush('fishy');
    if (!whale) { whale = new T.Mesh(Mo.whale(), G.M.prop); scene.add(whale); whale.t = 25; } whale.t += dt; const p = whale.t % 150, k = p / 46; whale.visible = k < 1; if (whale.visible) { whale.position.set(me.x * .2 + (k - .5) * 130 + (whale.ox || 0), 17 + Math.sin(p * .4) * 1.5 + me.y, (whale.oz || 0) - 16 + k * 12); whale.rotation.set(Math.cos(p * .4) * .05, Math.PI / 2 - .1, 0); } else { whale.ox = me.x * .8; whale.oz = me.z; }
  }
  /* Digər oyunçular */
  function players() { const o = [{ i: N.me, x: me.x, z: me.z, me: 1, name: 'Siz', hp: me.hp / stats().hp, dead: me.dead > 0 }]; for (const i in rem) if (N.seats[i]) o.push({ i: +i, x: rem[i].x, z: rem[i].z, r: rem[i], name: N.seats[i].name, hp: rem[i].hp, dead: rem[i].dead, l: rem[i].l }); return o; }
  function setPet() { if (petM) scene.remove(petM); petM = null; if (P.pet && K.PETS[P.pet]) { petM = mkPet(P.pet); } } Game.setPet = setPet; const mkPet = k => { const m = new T.Mesh(Mo.pet(k), G.M.swim); m.castShadow = true; m.position.set(me.x, me.y + 2, me.z); scene.add(m); return m; };
  const setCrab = Game.setCrab = () => { if (crab) crab.gone(); crab = Mo.Crab(P.skin, P.hat); scene.add(crab.g); };
  const movePet = (m, x, y, z, r, t, dt, o) => { const a = r + 2.4, q = 1.7; m.position.x = lerp(m.position.x, x + Math.sin(a) * q, 1 - Math.exp(-dt * 4)); m.position.z = lerp(m.position.z, z + Math.cos(a) * q, 1 - Math.exp(-dt * 4)); m.position.y = lerp(m.position.y, y + 1.9 + Math.sin(t * 2) * .15, 1 - Math.exp(-dt * 4)); m.rotation.y = K.turn(m.rotation.y, r, 1 - Math.exp(-dt * 4)); };
  function pose(c, x, z, r, dead) { const y = H(x, z), s = Math.sin(r), k = Math.cos(r); c.g.position.set(x, y + (c.lift || 0), z); c.g.rotation.order = 'YXZ'; c.g.rotation.y = r; c.g.rotation.x = lerp(c.g.rotation.x, -Math.atan((H(x + s * .8, z + k * .8) - H(x - s * .8, z - k * .8)) / 1.6), .2); c.g.rotation.z = lerp(c.g.rotation.z, Math.atan((H(x + k * .8, z - s * .8) - H(x - k * .8, z + s * .8)) / 1.6), .2); return y; }
  function onState(i, a) { let r = rem[i]; if (!r) r = rem[i] = { x: a[0] / 20, z: a[1] / 20, r: a[2] / 50, crab: null, atk: 0, seq: a[9], sk: -1, ht: -1, pt: 0 }; r.tx = a[0] / 20; r.tz = a[1] / 20; r.tr = a[2] / 50; r.dead = !!(a[3] & 1); r.sh = !!(a[3] & 4); r.hp = clamp(a[4] / 100, 0, 1); r.l = a[5] | 0; const sk = clamp(a[6] | 0, 0, K.SKINS.length - 1), ht = clamp(a[7] | 0, 0, K.HATS.length - 1); if (sk !== r.sk || ht !== r.ht) { if (r.crab) r.crab.gone(); r.crab = Mo.Crab(sk, ht); r.sk = sk; r.ht = ht; scene.add(r.crab.g); } if (a[8] !== r.pt) { r.pt = a[8]; if (r.pet) scene.remove(r.pet); const k = K.PK[a[8] - 1]; r.pet = k ? mkPet(k) : null; } if (a[9] !== r.seq) { r.seq = a[9]; r.atk = .34; } r.v = a[10] / 10; if (a[3] & 2 && !r.wv) { flashes.push({ x: r.x, z: r.z, r: 5.8, t: .45, m: .45, c: '#8ff5ff' }); snd('wave', r.x, r.z); } r.wv = !!(a[3] & 2); r.at = Date.now(); }
  function dropRem(i) { const r = rem[i]; if (!r) return; if (r.crab) r.crab.gone(); if (r.pet) scene.remove(r.pet); if (r.bub) scene.remove(r.bub); delete rem[i]; }
  const bubble = o => { if (!o.bub) { o.bub = new T.Mesh(new T.SphereGeometry(1.55, 24, 16), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: 'varying vec3 n,v; void main(){ vec4 p = modelViewMatrix*vec4(position,1.); n = normalMatrix*normal; v = -p.xyz; gl_Position = projectionMatrix*p; }', fragmentShader: 'varying vec3 n,v; void main(){ float f = pow(1.-abs(dot(normalize(n),normalize(v))),2.); gl_FragColor = vec4(vec3(.25,.9,1.)*f*1.6,1.); }' })); scene.add(o.bub); } return o.bub; };
  function drawRem(dt) { for (const i in rem) { const r = rem[i]; if (!N.on || !N.seats[i]) { dropRem(i); continue; } const f = 1 - Math.exp(-dt * 11); if (hyp(r.tx - r.x, r.tz - r.z) > 12) { r.x = r.tx; r.z = r.tz; } r.x = lerp(r.x, r.tx, f); r.z = lerp(r.z, r.tz, f); r.r = K.turn(r.r, r.tr, f); r.atk = Math.max(0, r.atk - dt); r.y = pose(r.crab, r.x, r.z, r.r); r.crab.step(dt, r.v, r.atk > 0 ? 1 - r.atk / .34 : 0, r.dead, G.time + +i); if (r.pet) movePet(r.pet, r.x, r.y, r.z, r.r, G.time + +i, dt); if (r.sh || r.bub) { const b = bubble(r); b.visible = r.sh; b.position.set(r.x, r.y + .7, r.z); } } }

  /* ---------- oyunçunun hərəkəti ---------- */
  function push(x, z, r) { const dx = me.x - x, dz = me.z - z, q = dx * dx + dz * dz; if (q < r * r && q > 1e-5) { const l = Math.sqrt(q); me.x = x + dx / l * r; me.z = z + dz / l * r; } }
  function stepMe(dt) {
    const s = stats(), S = Sim.S; for (const k of ['dashCd', 'inv', 'waveCd', 'shT', 'shCd', 'fullT']) me[k] = Math.max(0, (me[k] || 0) - dt); me.calm += dt;
    if (me.dead) { me.dead = Math.max(0, me.dead - dt); me.v = 0; if (!me.dead) { const a = rnd(0, 6.28); me.x = Math.sin(a) * 5; me.z = Math.cos(a) * 5; me.hp = s.hp * .8; me.hung = Math.max(me.hung, 45); me.inv = 2; G.puff(me.x, H(me.x, me.z) + 1, me.z, { n: 30, b: 1, s: 4, t: 1.4 }); } me.y = H(me.x, me.z); return; }
    /* aclıq, təzyiq, sağalma */
    me.hung = Math.max(0, me.hung - dt * .36 * s.hung); const home = hyp(me.x, me.z) < K.nestR(S.nest.l), T1 = W.tier(me.x, me.z), miss = K.pressReq(T1) - s.press; me.press = Math.max(0, miss); if (miss > 0) { me.hp -= dt * miss * 2.2; me.calm = 0; } if (!me.hung) me.hp -= dt * 1.6;
    if (me.hung > 20 && me.calm > 4) me.hp += dt * (s.reg * 1.2 + (home ? s.hp * .03 : 0)); else if (pk('reg')) me.hp += dt * .6 * pk('reg'); if (S.b.some(b => b.t === 'lamp' && hyp(b.x - me.x, b.z - me.z) < 6 + b.l * .4)) me.hp += dt * s.hp * .02; me.hp = Math.min(s.hp, me.hp); if (me.hp <= 0) return die();
    const dep = Math.round(hyp(me.x, me.z)); if (dep * 2 > (P.st.far || 0)) { const v = dep * 2 - (P.st.far || 0); P.st.far = dep * 2; if (v > 0 && dep % 10 === 0) ach(); }
    /* giriş → istiqamət */
    let ix = inp.x, iz = inp.z; if (keys.KeyW || keys.ArrowUp) iz -= 1; if (keys.KeyS || keys.ArrowDown) iz += 1; if (keys.KeyA || keys.ArrowLeft) ix -= 1; if (keys.KeyD || keys.ArrowRight) ix += 1; const m = hyp(ix, iz), l = Math.min(1, m), cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw); if (m > .08) { const a = ix / m * l, b = iz / m * l; me.ix = a * cy + b * sy; me.iz = -a * sy + b * cy; } else me.ix = me.iz = 0;
    const slow = (me.atkT > 0 ? .55 : 1) * (me.shT > 0 ? .5 : 1) * (me.hung ? 1 : .8), f = 1 - Math.exp(-dt * 11); me.vx = lerp(me.vx, me.ix * s.sp * slow, f); me.vz = lerp(me.vz, me.iz * s.sp * slow, f); if (me.dashT > 0) { me.dashT -= dt; me.vx = me.dx * s.sp * 3.3; me.vz = me.dz * s.sp * 3.3; } me.x += me.vx * dt; me.z += me.vz * dt; me.v = hyp(me.vx, me.vz);
    push(0, 0, 3.1 + Math.min(.8, (S.nest.l - 1) * .12)); for (const b of S.b) push(b.x, b.z, K.B[b.t].r + .35); W.nodesNear(me.x, me.z, 3, n => { const r = K.NODES[n.t].rad; if (r > .4 && alive(n)) push(n.x, n.z, r * n.s + .45); }); for (const l2 of W.landmarksNear(me.x, me.z, 13)) { const c = Math.cos(l2.r), q = Math.sin(l2.r); K.LMC[l2.t].forEach(o => push(l2.x + o[0] * c + o[1] * q, l2.z - o[0] * q + o[1] * c, o[2] + .5)); } views.forEach(v => { if (v.k !== K.GUARD && K.E[v.k].boss) push(v.x, v.z, K.E[v.k].rad * .8); }); me.y = H(me.x, me.z);
    /* hücum: ən yaxın düşmənə, yoxdursa ən yaxın ehtiyata */
    if (inp.atk && !Game.build && me.atkT <= 0 && me.shT <= 0) { const e = enemyNear(4.6), n = e ? null : nodeNear(2.6); me.node = n; me.aim = e ? Math.atan2(e.x - me.x, e.z - me.z) : n ? Math.atan2(n.x - me.x, n.z - me.z) : inp.ray != null ? inp.ray : me.v > 1 ? Math.atan2(me.vx, me.vz) : me.r; me.atkT = .36; me.struck = false; me.seq = (me.seq + 1) % 1000; crab.side *= -1; if (e) { const d = hyp(e.x - me.x, e.z - me.z) - K.E[e.k].rad; if (d > 1.6) { me.vx += Math.sin(me.aim) * 9; me.vz += Math.cos(me.aim) * 9; } } }
    if (me.atkT > 0) { me.atkT -= dt; if (!me.struck && me.atkT < .21) { me.struck = true; strike(); } me.r = K.turn(me.r, me.aim, 1 - Math.exp(-dt * 24)); me.hold = .35; }
    else if (me.v > .6) { me.hold = Math.max(0, (me.hold || 0) - dt); if (!me.hold) { const a = Math.atan2(me.vx, me.vz), p = a + Math.PI / 2, q = a - Math.PI / 2, d1 = Math.abs(K.turn(0, p - me.r, 1)), d2 = Math.abs(K.turn(0, q - me.r, 1)); me.r = K.turn(me.r, d1 < d2 ? p : q, 1 - Math.exp(-dt * 7)); } if (Math.random() < dt * me.v * .7) G.puff(me.x, me.y + .05, me.z, { n: 2, c: '#cdbb92', s: 1, up: .8, t: .5, z: .6 }); }
    /* yuvada yükü boşalt */
    if (hyp(me.x, me.z) < 7.2 && bagN() > 0) { const r = {}; let n = 0; const sp = Sim.cap(); K.R.forEach(k => { if (me.bag[k] > 0) { const q = Math.min(me.bag[k], Math.max(0, Math.floor(sp - S.stock[k]))); if (q > 0) { r[k] = q; n += q; me.bag[k] -= q; } } }); if (n) { req({ q: 'dep', r }); count('drop'); Sfx.play('coin'); K.UI.float(me.x, me.y + 2.2, me.z, 'Anbara +' + n, 'food'); G.puff(0, H(0, 0) + 3, 0, { n: 18, c: '#ffe0a0', e: 1.5 }); } else if (!me.capT || Date.now() - me.capT > 15000) { me.capT = Date.now(); K.UI.toast('Anbar doludur. Yeni anbar tikin və ya yuvanı böyüdün', 'r'); } }
    const e = S.ev; if (e && e.k === 'lost' && e.by == null && dist(e.x, e.z) < 3.2 && !(me.evT > Date.now())) { me.evT = Date.now() + 1500; req({ q: 'ev', id: e.id }); }
    /* yoldaş */
    me.petCd -= dt; if (P.pet && me.petCd <= 0) { const L = P.pets[P.pet] | 0; if (P.pet === 'puffer') { const t = enemyNear(9); me.petCd = t ? 1.5 : .3; if (t && petM) { const d = s.dmg * (.4 + .12 * L); req({ q: 'hit', i: [t.id], d }); hitFx(t, d); beams.push({ a: petM.position.toArray(), b: [t.x, t.y, t.z], t: .14, c: '#ffe07a', w: .06 }); Sfx.play('zap'); } } else if (P.pet === 'turtle') { me.petCd = 5; if (me.hp < s.hp) { me.hp = Math.min(s.hp, me.hp + s.hp * (.03 + .012 * L)); G.puff(me.x, me.y + 1, me.z, { n: 8, c: '#8dffa8', e: 1.5 }); } } }
  }
  /* ---------- yaxındakı iş ---------- */
  function context() {
    if (me.dead || Game.build) return null; const S = Sim.S, e = S.ev; if (e && e.k === 'chest' && dist(e.x, e.z) < 3.2) return { t: 'Sandığı aç', f: () => req({ q: 'ev', id: e.id }) }; if (e && e.k === 'trader' && dist(e.x, e.z) < 4) return { t: 'Tacirlə danış', f: () => K.UI.trader(e) };
    let port = null; for (const l of W.landmarksNear(me.x, me.z, 9)) { if (dist(l.x, l.z) > 5.5 && !S.out.includes(l.id)) continue; if (!S.open.includes(l.id)) { if (enemyNear(11, l.x, l.z)) return { t: 'Keşikçiləri məğlub edin', off: 1 }; return { t: 'Sandığı aç', f: () => req({ q: 'open', l: l.id }) }; } if (!S.out.includes(l.id)) return { t: 'Karakol qur', f: () => K.UI.outpost(l) }; if (dist(l.x, l.z) < 9 && hyp(me.x, me.z) > 40) port = l; }
    let b = null, q = 1.7; for (const o of S.b) { const d = dist(o.x, o.z) - K.B[o.t].r; if (d < q) { q = d; b = o; } } if (b) return { t: K.B[b.t].n + ' ' + b.l, f: () => K.UI.bld(b.i) }; if (hyp(me.x, me.z) < 5.6) return { t: 'Yuva', f: () => K.UI.open('col') }; if (port) return { t: 'Axınla yuvaya qayıt', f: () => Game.travel(null) }; return null;
  }
  function act() { const c = Game.ctx; if (c && c.f) { Sfx.play('click'); c.f(); } }
  /* Yuvanı böyütmək üçün çatmayan nadir ehtiyat */
  const lack = Game.lack = () => { const S = Sim.S, c = K.costNest(S.nest.l); return ['bone', 'obs', 'crys'].find(r => c[r] && S.stock[r] + (me.bag[r] || 0) < c[r]); };
  /* Karakollarla yuva arasında isti axın */
  Game.travel = l => { const x = l ? l.x : 0, z = l ? l.z : 0, a = l ? 0 : rnd(0, 6.28); if (me.dead || enemyNear(9)) { Sfx.play('no'); return K.UI.toast('Yaxında düşmən var'); } G.puff(me.x, me.y + 1, me.z, { n: 50, b: 1, s: 6, t: 1.4 }); me.x = x + Math.sin(a + .8) * 6.5; me.z = z + Math.cos(a + .8) * 6.5; me.vx = me.vz = 0; me.inv = 2; me.y = H(me.x, me.z); cam.x = me.x; cam.z = me.z; cam.y = me.y; G.dirty = true; Sfx.play('wave'); G.puff(me.x, me.y + 1, me.z, { n: 50, b: 1, s: 6, t: 1.4 }); };
  /* Ekranın kənarında yol göstərən işarələr */
  function marks() { const S = Sim.S, o = [], add = (x, z, k, t, r) => { const d = dist(x, z); if (d > (r || 16)) o.push({ x, z, y: H(x, z) + 2, k, t, d }); }; add(0, 0, 'home', 'Yuva', 22); const nr = lack(); if (nr && !Sim.night() && P.tut >= 10 && K.pressReq(K.RZ[nr]) <= P.g.shell && W.zone(me.x, me.z) !== K.RZ[nr]) { const s = W.zoneSpot(K.RZ[nr]); if (s) add(s.x, s.z, 'res', K.RES[nr].n, 12); } if (S.ev && S.ev.k !== 'bloom') add(S.ev.x, S.ev.z, 'ev', { chest: 'Sandıq', lost: 'Azmış krab', trader: 'Tacir' }[S.ev.k], 6); players().forEach(p => { if (!p.me) add(p.x, p.z, 'pl', p.name, 14); }); const t = K.TUT[P.tut]; if (t && t.k === 'chest' || P.q.some(q => q.k === 'chest' && q.c < q.n) && !t) { const l = W.landmarksNear(me.x, me.z, 180).filter(l => !S.open.includes(l.id) && K.pressReq(l.tier) <= P.g.shell).sort((a, b) => dist(a.x, a.z) - dist(b.x, b.z))[0]; if (l) add(l.x, l.z, 'lm', K.LM[l.t].n, 12); } raid.forEach(a => { if (Sim.night()) { const R = K.nestR(S.nest.l) + 8; if (hyp(me.x, me.z) < R + 25) o.push({ x: Math.sin(a) * R, z: Math.cos(a) * R, y: 2, k: 'raid', t: 'Hücum', d: dist(Math.sin(a) * R, Math.cos(a) * R), hide: 1 }); } }); return o; }

  /* ---------- kamera ---------- */
  const look = new T.Vector3();
  function stepCam(dt) { const f = 1 - Math.exp(-dt * 9); cam.x = lerp(cam.x, me.x + me.vx * .12, f); cam.z = lerp(cam.z, me.z + me.vz * .12, f); cam.y = lerp(cam.y, me.y, 1 - Math.exp(-dt * 6)); shakeT = Math.max(0, shakeT - dt * 2.6); const c = G.cam, d = cam.dist, h = Math.sin(cam.pitch) * d, r = Math.cos(cam.pitch) * d, q = shakeT * shakeT * .5; let X = cam.x + Math.sin(cam.yaw) * r, Z = cam.z + Math.cos(cam.yaw) * r, Y = cam.y + 1 + h; Y = Math.max(Y, H(X, Z) + 1.2); c.position.set(X + rnd(-q, q), Y + rnd(-q, q), Z + rnd(-q, q)); look.set(cam.x, cam.y + 1.1, cam.z); c.lookAt(look); }

  /* ---------- əsas dövr ---------- */
  let last = 0, sendT = 0, hudT = 0, fpsN = 0, fpsT = 0, slow = 0, autoQ = true; const local = () => !N.on || N.host;
  function simulate(dt) { const a = []; players().forEach(p => { a[p.i] = { i: p.i, x: p.me ? me.x : rem[p.i].tx, z: p.me ? me.z : rem[p.i].tz, on: true, dead: p.dead }; }); Sim.P = a; let left = dt; while (left > 1e-4) { const s = Math.min(.05, left); Sim.step(s); left -= s; } snap(Sim.pack()); }
  function frame(t) {
    requestAnimationFrame(frame); const raw = Math.min(.25, (t - last) / 1000 || 0); last = t; if (!Sim.S || !P) return; const dt = Math.min(.05, raw), stop = Game.paused && !N.on; Game.frozen = stop;
    if (!stop) { played += raw; if (local()) simulate(Math.min(raw, .15)); if (!Game.paused || N.on) stepMe(dt); saveT += raw; if (saveT > 45) save(); } else if (!Game.started) { cam.yaw += dt * .06; }
    dn = 0; const d2 = stop ? 0 : dt; drawEnemies(stop && Game.started ? 0 : dt); drawColony(d2 || (Game.started ? 0 : dt)); drawPlaces(d2); drawOrbs(d2); drawLife(dt); drawRem(dt); drawBeams(dt); G.barsEnd();
    if (crab) { pose(crab, me.x, me.z, me.r); crab.step(dt, stop ? 0 : me.v, me.atkT > 0 ? 1 - me.atkT / .36 : 0, me.dead > 0, G.time); const s = .92 + Math.min(.3, P.lvl * .008); crab.g.scale.setScalar(s); if (petM) movePet(petM, me.x, me.y, me.z, me.r, G.time, dt); if (me.shT > 0 || me.bub) { const b = bubble(me); b.visible = me.shT > 0; b.position.set(me.x, me.y + .7, me.z); } }
    if (bump) { bump.t -= dt; if (bump.t <= 0) bump = null; }
    const b = Game.build; if (b && ghost) { if (!touch && inp.over) { const g = ground(inp.mx, inp.my); if (g) { b.x = Math.round(g.x * 4) / 4; b.z = Math.round(g.z * 4) / 4; } } const ok = Sim.canPlace(b.t, b.x, b.z) && Sim.can(K.costB(b.t, 1)); ghost.position.set(b.x, H(b.x, b.z) + .05, b.z); ghost.rotation.y = b.t === 'wall' || b.a ? b.a * Math.PI / 4 : Math.atan2(b.x, b.z); ghost.material.color.set(ok ? 0x44ffbb : 0xff3a2a); decal(b.x, b.z, K.B[b.t].r, ok ? '#5dffc8' : '#ff4a3a', .8); decal(0, 0, K.nestR(Sim.S.nest.l), '#5dd8ff', .5); }
    else if (me.node && me.atkT > 0) { const n = me.node; decal(n.x, n.z, K.NODES[n.t].rad * n.s + .5, '#ffffff', .4); } for (let i = dn; i < decals.length; i++) decals[i].visible = false;
    stepCam(stop ? dt * .5 : dt); const n = smooth(K.DAY - 12, K.DAY + 6, Sim.S.t) * (1 - smooth(K.LEN - 9, K.LEN, Sim.S.t)); const L = [[0, H(0, 0) + 4.2, 0]]; Sim.S.b.filter(b => b.t === 'lamp').sort((a, b) => dist(a.x, a.z) - dist(b.x, b.z)).slice(0, 3).forEach(b => L.unshift([b.x, H(b.x, b.z) + 1.8, b.z])); G.mood(me.x, me.z, n, L.sort((a, b) => dist(a[0], a[2]) - dist(b[0], b[2])), dt, { x: me.x, y: me.y, z: me.z, isVector3: true });
    G.follow(me.x, me.z, alive); G.low = me.hp < stats().hp * .3 && !me.dead ? .25 + .12 * Math.sin(G.time * 5) : me.press ? .2 : 0; Sfx.danger = !!enemyNear(16); Sfx.step(Sim.night(), W.zone(me.x, me.z)); G.render(dt);
    if (N.on && !Game.waitW) { sendT += dt; if (sendT > .09) { sendT = 0; const s = stats(); N.state([Math.round(me.x * 20), Math.round(me.z * 20), Math.round((me.r % 6.2832) * 50), (me.dead ? 1 : 0) | (me.waveFx ? 2 : 0) | (me.shT > 0 ? 4 : 0), Math.round(me.hp / s.hp * 100), P.lvl, P.skin, P.hat, K.PK.indexOf(P.pet) + 1, me.seq, Math.round(me.v * 10), 0]); me.waveFx = 0; } }
    hudT += dt; Game.ctx = context(); if (hudT > .1) { hudT = 0; K.UI.hud(); } K.UI.frame(dt);
    /* yavaş cihazda keyfiyyəti özü endirir */
    if (Game.started && !document.hidden) { fpsN++; fpsT += raw; if (fpsT > 2.5) { const fps = fpsN / fpsT; Game.fps = fps; fpsN = fpsT = 0; if (autoQ && G.q > 0 && fps < 33) { if (++slow >= 2) { slow = 0; G.setQ(G.q - 1); K.UI.dirty(); } } else slow = 0; } }
  }
  Game.setQ = n => { autoQ = false; try { localStorage.setItem('krab-q', n); } catch (e) { /* blocked */ } G.setQ(n); };
  /* Otağı quran başqa tətbiqə keçəndə dünya dayanmasın */
  let hidT = 0; setInterval(() => { if (!document.hidden || !N.host || !Sim.S) { hidT = 0; return; } const n = performance.now(); if (hidT) simulate(Math.min(2, (n - hidT) / 1000)); hidT = n; }, 200);

  /* ---------- klaviatura, siçan, toxunma ---------- */
  function input(cv) {
    addEventListener('keydown', e => { if (e.target.tagName === 'INPUT') return; if (e.code === 'Escape') { K.UI.esc(); return; } if (e.repeat) { if (['Space', 'ArrowUp', 'ArrowDown', 'Tab'].includes(e.code)) e.preventDefault(); return; } if (!Game.started) return; keys[e.code] = 1; const f = { Space: doDash, KeyQ: doWave, KeyR: () => Game.build ? rotBuild() : doShield(), KeyE: act, KeyF: eat, KeyB: () => K.UI.open('build'), KeyC: () => K.UI.open('col'), KeyK: () => K.UI.open('crab'), KeyM: () => K.UI.open('map'), KeyJ: () => K.UI.open('quest') }[e.code]; if (f) { e.preventDefault(); f(); } });
    addEventListener('keyup', e => { delete keys[e.code]; }); addEventListener('blur', () => { keys = {}; inp.atk = false; inp.x = inp.z = 0; });
    let rot = null, stick = null, look1 = null, pinch = 0; const pts = new Map(), aim = e => { const g = ground(e.clientX, e.clientY); inp.ray = g ? Math.atan2(g.x - me.x, g.z - me.z) : null; };
    cv.addEventListener('contextmenu', e => e.preventDefault());
    cv.addEventListener('pointerdown', e => {
      Sfx.wake(); if (!Game.started) return; try { cv.setPointerCapture(e.pointerId); } catch (x) { /* old browsers */ } if (e.pointerType === 'mouse') { inp.mx = e.clientX; inp.my = e.clientY; inp.over = true; if (e.button === 0) { if (Game.build) { placeBuild(); return; } aim(e); inp.atk = true; } else rot = [e.clientX, e.clientY]; if (e.button === 2 && Game.build) stopBuild(); return; }
      pts.set(e.pointerId, [e.clientX, e.clientY]); if (Game.build && e.clientX > innerWidth * .0 && !(e.clientX < innerWidth * .4 && e.clientY > innerHeight * .55)) { const g = ground(e.clientX, e.clientY); if (g) { Game.build.x = Math.round(g.x * 4) / 4; Game.build.z = Math.round(g.z * 4) / 4; Game.build.drag = e.pointerId; } return; }
      if (stick == null && e.clientX < innerWidth * .5) { stick = { id: e.pointerId, x: e.clientX, y: e.clientY }; K.UI.stick(stick.x, stick.y, 0, 0); } else if (look1 == null) look1 = { id: e.pointerId, x: e.clientX, y: e.clientY };
    });
    cv.addEventListener('pointermove', e => {
      if (e.pointerType === 'mouse') { inp.mx = e.clientX; inp.my = e.clientY; inp.over = true; if (inp.atk) aim(e); if (rot) { turnCam(e.clientX - rot[0], e.clientY - rot[1], .0055); rot = [e.clientX, e.clientY]; } return; } if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (Game.build && Game.build.drag === e.pointerId) { const g = ground(e.clientX, e.clientY); if (g) { Game.build.x = Math.round(g.x * 4) / 4; Game.build.z = Math.round(g.z * 4) / 4; } return; }
      if (stick && stick.id === e.pointerId) { let dx = e.clientX - stick.x, dy = e.clientY - stick.y; const m = hyp(dx, dy), R = 52; if (m > R) { if (m > R * 1.7) { stick.x += dx * (1 - R * 1.7 / m); stick.y += dy * (1 - R * 1.7 / m); } dx *= R / m; dy *= R / m; } inp.x = dx / R; inp.z = dy / R; K.UI.stick(stick.x, stick.y, dx, dy); }
      else if (look1 && look1.id === e.pointerId) { turnCam(e.clientX - look1.x, e.clientY - look1.y, .0075); look1.x = e.clientX; look1.y = e.clientY; }
    });
    const up = e => { pts.delete(e.pointerId); if (e.pointerType === 'mouse') { if (e.button === 0 || e.type === 'pointercancel') { inp.atk = false; inp.ray = null; } if (e.button !== 0) rot = null; return; } if (stick && stick.id === e.pointerId) { stick = null; inp.x = inp.z = 0; K.UI.stick(null); } if (look1 && look1.id === e.pointerId) look1 = null; if (Game.build && Game.build.drag === e.pointerId) Game.build.drag = null; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') inp.over = false; });
    addEventListener('wheel', e => { if (e.target !== cv) return; e.preventDefault(); cam.dist = clamp(cam.dist * (1 + Math.sign(e.deltaY) * .09), 8, 23); }, { passive: false }); cv.addEventListener('touchmove', e => { e.preventDefault(); if (e.touches.length === 2 && !stick) { const d = hyp(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY); if (pinch) cam.dist = clamp(cam.dist * pinch / d, 8, 23); pinch = d; } else pinch = 0; }, { passive: false }); cv.addEventListener('touchend', () => { pinch = 0; }); addEventListener('gesturestart', e => e.preventDefault());
    addEventListener('pagehide', save); document.addEventListener('visibilitychange', () => { if (document.hidden) { save(); inp.atk = false; inp.x = inp.z = 0; keys = {}; } last = performance.now(); });
  }
  function turnCam(dx, dy, k) { cam.yaw -= dx * k; cam.pitch = clamp(cam.pitch + dy * k * .7, .22, 1.25); }

  /* ---------- onlayn ---------- */
  Object.assign(N.hooks, {
    room(fresh) { const UI = K.UI; if (fresh) { if (window.TNT) TNT.room('#' + N.code); if (!N.host) { save(); Game.waitW = true; N.ask({ q: 'full' }); } } for (const i in rem) if (!N.seats[i] || +i === N.me) dropRem(i); UI.room(fresh); },
    state(i, a) { if (i !== N.me) onState(i, a); }, ask(m, from) { if (Sim.S) Sim.req(m, from); },
    world(m) { if (m.e === 'e') { if (Array.isArray(m.a) && !Game.waitW) snap(m.a); } else if (m.e === 'v') { if (!Game.waitW) onEv(m.v); } else if (m.e === 'full') { const f = Game.waitW; Sim.apply(m); if (f) { Game.waitW = false; start(null); K.UI.enter(); } G.dirty = true; K.UI.dirty(); } else { if (Sim.S && !Game.waitW) { Sim.apply(m); K.UI.dirty(1); } } },
    seat(k, name, i) { const t = { joined: ' qoşuldu', left: ' otaqdan çıxdı', lost: ' ilə əlaqə kəsildi' }[k]; K.UI.toast(k === 'again' ? 'Əlaqə bərpa olunur…' : name + t, k === 'joined' ? 'g' : ''); if (k === 'left' || k === 'lost') dropRem(i); if (k === 'joined') Sfx.play('coin'); },
    end(why, was) { for (const i in rem) dropRem(i); if (was) { Game.waitW = false; start(own); Game.paused = true; } K.UI.ended(why, was); }, status(s) { K.UI.status(s); }
  });
  Game.leave = () => { const g = guest(); N.leave(); for (const i in rem) dropRem(i); if (g) start(own); K.UI.room(true); };
  Game.host = () => own;

  /* ---------- işə salma ---------- */
  Game.boot = () => {
    const d = read(); P = Game.P = d ? d.p : newP(); played = d ? d.n : 0; own = d && d.w ? Sim.load(d.w) : own0(); Game.isNew = !d; if (d) { const sec = Math.min(8 * 3600, (Date.now() - d.at) / 1000); if (sec > 240) Game.away = { sec, r: Sim.offline(own, sec) }; }
    const cv = document.getElementById('cv'); G.init(cv); scene = G.scene; Mo.init(); let q = touch ? 1 : 2; if (navigator.deviceMemory && navigator.deviceMemory <= 3) q = 0; try { const s = localStorage.getItem('krab-q'); if (s != null && s !== '') { q = clamp(+s | 0, 0, 2); autoQ = false; } } catch (e) { /* blocked */ } G.setQ(q); Sim.emit = onEv; me.hp = stats().hp; fillQ(); setCrab(); setPet(); start(own); G.follow(me.x, me.z, alive, true); cam.dist = innerWidth < innerHeight ? 15 : 13.5; input(cv); requestAnimationFrame(t => { last = t; frame(t); });
    const day = new Date(), ds = x => x.getFullYear() + '-' + (x.getMonth() + 1) + '-' + x.getDate(), y = new Date(day - 864e5); if (P.day !== ds(day)) { P.streak = P.day === ds(y) ? P.streak + 1 : 1; Game.gift = { s: P.streak, p: 3 + Math.min(7, P.streak) * 2, day: ds(day) }; }
  };
  Game.takeGift = () => { const g = Game.gift; if (!g) return; Game.gift = null; P.day = g.day; pearls(g.p); ['food', 'stone', 'coral'].forEach(r => own.stock[r] = Math.min(Math.max(own.stock[r], 9e9 > 0 ? K.cap(own.nest.l, own.b.filter(b => b.t === 'store').map(b => b.l)) : 0), own.stock[r] + 15 + g.s * 5)); save(); };
  Game.debug = { onEv, G, cam, inp, stats, simulate, stepMe, give, strike, me, rem, ground };
})();
