// DOM UI: menus, lobby, HUD, pause, end screen. Azerbaijani / English.
import { STR, SURVIVORS, WEAPONS } from './config.js?v=3';

const $ = (s) => document.querySelector(s);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };

export class UI {
  constructor(settings) {
    this.settings = settings;
    this.msgT = 0;
    this.handlers = {};
    this.hitT = 0;
  }
  t(k) { return (STR[this.settings.lang] || STR.az)[k] ?? k; }
  on(name, fn) { this.handlers[name] = fn; }
  fire(name, ...a) { if (this.handlers[name]) this.handlers[name](...a); }
  show(id) { for (const s of document.querySelectorAll('.screen')) s.classList.toggle('on', s.id === id); }

  loading(p, label) { $('#loadbar i').style.width = Math.round(p * 100) + '%'; $('#loadlabel').textContent = label || ''; }

  async creditsMenu() {
    const m = $('#menu'); m.innerHTML = '';
    m.append(el('div', 'logo small', `<h1>${this.t('title')}</h1><h2>${this.t('credits')}</h2>`));
    let txt = ''; try { txt = await (await fetch('CREDITS.md')).text(); } catch (e) { txt = 'CREDITS.md'; }
    const pre = el('pre', 'credits'); pre.textContent = txt.split('---')[0].replace(/[#*]/g, '').trim();
    pre.style.cssText = 'max-height:58vh;overflow:auto;white-space:pre-wrap;text-align:left;font-size:13px;line-height:1.45;max-width:900px;margin:0 auto;opacity:.85';
    m.append(pre);
    const col = el('div', 'col'); const b = el('button', 'sub', this.t('back')); b.onclick = () => this.menu(); col.append(b); m.append(col);
    this.show('menu');
  }
  menu() {
    const m = $('#menu'); m.innerHTML = '';
    m.append(el('div', 'logo', `<h1>${this.t('title')}</h1><h2>${this.t('subtitle')}</h2>`));
    const col = el('div', 'col');
    const btn = (k, fn, sub) => { const b = el('button', sub ? 'sub' : '', this.t(k)); b.onclick = () => { this.fire('click'); fn(); }; col.append(b); return b; };
    btn('solo', () => this.fire('solo'));
    if (this.web) {
      btn('webHost', () => this.fire('hostLan'));
      btn('webJoin', () => this.joinMenu());
    } else {
      btn('host', () => this.hostMenu());
      btn('join', () => this.joinMenu());
    }
    btn('settings', () => this.settingsMenu('menu'));
    btn('credits', () => this.creditsMenu(), true);
    if (!this.web) btn('quit', () => this.fire('quit'));
    m.append(col);
    m.append(el('div', 'status', ''));
    m.append(el('div', 'foot', this.t('hint_controls')));
    this.show('menu');
  }
  hostMenu() {
    const m = $('#menu'); m.innerHTML = '';
    m.append(el('div', 'logo small', `<h1>${this.t('title')}</h1><h2>${this.t('host')}</h2>`));
    const col = el('div', 'col');
    const b1 = el('button', '', this.t('hostSteam')); b1.onclick = () => this.fire('hostSteam');
    const b2 = el('button', '', this.t('hostLan')); b2.onclick = () => this.fire('hostLan');
    const b3 = el('button', 'sub', this.t('back')); b3.onclick = () => this.menu();
    col.append(b1, b2, b3); m.append(col); m.append(el('div', 'status', ''));
  }
  joinMenu() {
    const m = $('#menu'); m.innerHTML = '';
    m.append(el('div', 'logo small', `<h1>${this.t('title')}</h1><h2>${this.t('join')}</h2>`));
    const col = el('div', 'col');
    if (this.web) {
      col.append(el('p', 'note', this.t('codeNote')));
      const inp = el('input'); inp.placeholder = this.t('roomCode'); inp.maxLength = 5; inp.style.textTransform = 'uppercase'; inp.style.letterSpacing = '4px'; inp.style.textAlign = 'center';
      const b = el('button', '', this.t('connect')); b.onclick = () => this.fire('joinIp', inp.value.trim().toUpperCase());
      inp.onkeydown = (e) => { if (e.key === 'Enter') b.click(); };
      const back = el('button', 'sub', this.t('back')); back.onclick = () => this.menu();
      col.append(inp, b, back); m.append(col); m.append(el('div', 'status', '')); setTimeout(() => inp.focus(), 50);
      return;
    }
    col.append(el('p', 'note', this.settings.lang === 'az' ? 'Steam dostunun dəvətini qəbul edəndə oyun avtomatik qoşulur.' : 'Accepting a Steam friend invite joins automatically.'));
    const inp = el('input'); inp.placeholder = this.t('ip'); inp.value = this.settings.lastIp || '';
    const b = el('button', '', this.t('connect')); b.onclick = () => { this.settings.lastIp = inp.value.trim(); this.fire('saveSettings'); this.fire('joinIp', inp.value.trim()); };
    const back = el('button', 'sub', this.t('back')); back.onclick = () => this.menu();
    col.append(inp, b, back); m.append(col); m.append(el('div', 'status', ''));
  }
  status(text) { const s = document.querySelector('.screen.on .status'); if (s) s.textContent = text; }
  settingsMenu(from) {
    const m = from === 'pause' ? $('#pausebox') : $('#menu'); m.innerHTML = '';
    if (from !== 'pause') m.append(el('div', 'logo small', `<h1>${this.t('title')}</h1><h2>${this.t('settings')}</h2>`));
    const col = el('div', 'col form');
    const row = (label, input) => { const r = el('label', 'row'); r.append(el('span', '', label), input); col.append(r); };
    const q = el('select'); for (const k of ['low', 'medium', 'high', 'ultra']) { const o = el('option', '', this.t(k)); o.value = k; q.append(o); } q.value = this.settings.quality;
    const sens = el('input'); sens.type = 'range'; sens.min = 0.2; sens.max = 3; sens.step = 0.05; sens.value = this.settings.sens;
    const vol = el('input'); vol.type = 'range'; vol.min = 0; vol.max = 1; vol.step = 0.05; vol.value = this.settings.volume;
    const lang = el('select'); for (const [k, n] of [['az', 'Azərbaycanca'], ['en', 'English']]) { const o = el('option', '', n); o.value = k; lang.append(o); } lang.value = this.settings.lang;
    const name = el('input'); name.value = this.settings.name; name.maxLength = 16;
    row(this.t('graphics'), q); row(this.t('sens'), sens); row(this.t('volume'), vol); row(this.t('language'), lang); row(this.settings.lang === 'az' ? 'Ad' : 'Name', name);
    const save = el('button', '', 'OK');
    save.onclick = () => {
      const qChanged = q.value !== this.settings.quality;
      Object.assign(this.settings, { quality: q.value, sens: +sens.value, volume: +vol.value, lang: lang.value, name: name.value || 'Player' });
      this.fire('saveSettings', qChanged);
      if (from === 'pause') this.showPause(true); else this.menu();
    };
    col.append(save);
    col.append(el('p', 'note', this.settings.lang === 'az' ? 'Qrafika dəyişikliyi oyunu yenidən açanda tətbiq olunur.' : 'Graphics changes apply after restarting the game.'));
    m.append(col);
  }
  lobby(info) {
    const { players, isHost, mode, ips, myId } = info;
    const m = $('#lobby'); m.innerHTML = '';
    m.append(el('h2', '', this.t('lobby')));
    if (mode === 'lan' && this.web && info.code) {
      const box = el('div', 'roomcode', `<span>${this.t('roomCode')}</span><b>${info.code}</b>`);
      if (isHost) { const cp = el('button', 'sub', this.t('copyLink')); cp.onclick = () => this.fire('copyLink'); box.append(cp); }
      m.append(box); m.append(el('p', 'note', this.t('voiceNote')));
    } else if (mode === 'lan' && ips) m.append(el('p', 'note', `${this.t('hostIp')}: <b>${ips.join(', ') || '127.0.0.1'}</b> (port 27555)`));
    if (mode === 'steam') { const b = el('button', 'sub', this.t('invite')); b.onclick = () => this.fire('invite'); m.append(b); }
    m.append(el('p', 'note', this.t('pickSurvivor')));
    const grid = el('div', 'cards');
    const mine = players.find(p => p.id === myId);
    SURVIVORS.forEach((s, i) => {
      const owner = players.find(p => p.char === i && p.human);
      const c = el('div', 'card' + (mine && mine.char === i ? ' mine' : '') + (owner && owner !== mine ? ' taken' : ''));
      c.style.setProperty('--c', s.color);
      c.innerHTML = `<div class="face" style="background:${s.color}"></div><b>${s.name}</b><small>${s.role[this.settings.lang]}</small><em>${owner ? owner.name : ''}</em>`;
      c.onclick = () => { if (!owner) this.fire('pickChar', i); };
      grid.append(c);
    });
    m.append(grid);
    m.append(el('p', 'note', `${players.filter(p => p.human).length}/4 · ${this.t('bots')}`));
    if (isHost) { const b = el('button', '', this.t('start')); b.onclick = () => this.fire('start'); m.append(b); }
    else m.append(el('p', 'note', this.t('waiting')));
    const back = el('button', 'sub', this.t('back')); back.onclick = () => this.fire('leave'); m.append(back);
    this.show('lobby');
  }
  showPause(on) {
    const p = $('#pause');
    if (!on) { p.classList.remove('on'); return; }
    if (!document.querySelector('#hud.on')) return;
    const box = $('#pausebox'); box.innerHTML = '';
    box.append(el('h2', '', this.t('paused')));
    const b = (k, fn) => { const x = el('button', '', this.t(k)); x.onclick = fn; box.append(x); };
    b('resume', () => this.fire('resume'));
    b('settings', () => this.settingsMenu('pause'));
    if (this.isHost) b('restart', () => this.fire('restart'));
    b('menu', () => this.fire('toMenu'));
    b('quit', () => this.fire('quit'));
    box.append(el('p', 'note', this.t('hint_controls')));
    p.classList.add('on');
  }
  showEnd(win, stats, time, kills, isHost) {
    const e = $('#end'); e.innerHTML = '';
    e.append(el('h1', win ? 'win' : 'lose', this.t(win ? 'win' : 'lose')));
    const tb = el('table');
    tb.innerHTML = `<tr><th></th><th>${this.t('kills')}</th></tr>` + stats.map(s => `<tr><td style="color:${SURVIVORS[s.char]?.color}">${SURVIVORS[s.char]?.name} <small>${s.name !== SURVIVORS[s.char]?.name ? s.name : ''}</small></td><td>${s.kills}</td></tr>`).join('');
    e.append(tb, el('p', 'note', `${this.t('time')}: ${Math.floor(time / 60)}:${String(time % 60).padStart(2, '0')} · ${this.t('kills')}: ${kills}`));
    if (isHost) { const r = el('button', '', this.t('restart')); r.onclick = () => this.fire('restart'); e.append(r); }
    const m = el('button', 'sub', this.t('menu')); m.onclick = () => this.fire('toMenu'); e.append(m);
    e.classList.add('on');
  }
  hideEnd() { $('#end').classList.remove('on'); }
  message(text, dur = 3, big = false) {
    const box = $('#msgs'); const d = el('div', big ? 'big' : '', text); box.append(d);
    setTimeout(() => d.classList.add('out'), dur * 1000); setTimeout(() => d.remove(), dur * 1000 + 600);
    while (box.children.length > 4) box.firstChild.remove();
  }
  hitMarker(head) { const h = $('#hit'); h.className = head ? 'on head' : 'on'; clearTimeout(this._hm); this._hm = setTimeout(() => h.className = '', 90); }
  damageFrom(z, me) {
    if (!z) return;
    const a = Math.atan2(z.x - me.x, z.z - me.z) - (me.yaw + Math.PI);
    const d = el('div', 'dmg'); d.style.transform = `rotate(${-a}rad)`; $('#dmgind').append(d); setTimeout(() => d.remove(), 900);
  }
  updateHud(c) {
    const me = c.me, inv = c.inv, w = c.weapon(), a = inv.ammo[w];
    // team
    const team = [{ name: (SURVIVORS[me.char] || SURVIVORS[0]).name, char: me.char, hp: me.hp, st: me.st, downHp: me.downHp, medkits: inv.medkits, me: true }, ...[...c.players.values()].filter(p => p.char >= 0).map(p => ({ name: SURVIVORS[p.char].name, char: p.char, hp: p.hp, st: p.st, downHp: p.downHp, medkits: p.medkits, bot: !p.human, pname: p.name }))];
    const html = team.map(p => {
      const pct = p.st === 1 ? p.downHp / 3 : p.hp;
      const col = p.st === 2 ? '#444' : p.st === 1 ? '#c22' : pct > 60 ? '#3c9' : pct > 30 ? '#db3' : '#d33';
      return `<div class="tm${p.me ? ' me' : ''}${p.st === 2 ? ' dead' : ''}"><span class="nm" style="color:${SURVIVORS[p.char].color}">${p.name}${p.bot ? ' <small>BOT</small>' : ''}</span><span class="kit">${p.medkits ? '✚' : ''}</span><div class="bar"><i style="width:${Math.max(0, Math.min(100, pct))}%;background:${col}"></i></div></div>`;
    }).join('');
    if (html !== this._teamHtml) { $('#team').innerHTML = html; this._teamHtml = html; }
    const ammoTxt = `<b>${a.mag}</b><span>/ ${a.res === Infinity ? '∞' : a.res}</span><em>${this.t(w)}</em>`;
    if (ammoTxt !== this._ammo) { $('#ammo').innerHTML = ammoTxt; this._ammo = ammoTxt; }
    const obj = this.t(c.lv.objective) + (c.lv.gate === 1 ? ` · ${Math.max(0, Math.ceil(22 - c.lv.gateT))}s` : '') + (c.lv.finale && c.lv.boat < 2 ? ` · ${Math.max(0, Math.ceil(130 - c.lv.finT))}s` : '');
    if (obj !== this._obj) { $('#objective').textContent = obj; this._obj = obj; }
    // prompt
    const it = c.focusTarget();
    let pr = '';
    if (it) {
      if (it.kind === 'pickup') pr = `${this.t('take')}: ${this.t(it.item)} [E]`;
      else if (it.kind === 'revive') pr = this.t('revive');
      else pr = this.t(it.label);
    } else if (inv.medkits && me.hp < 60 && me.st === 0) pr = this.t('heal');
    if (me.st === 1) pr = this.t('downed');
    if (pr !== this._pr) { $('#prompt').textContent = pr; this._pr = pr; }
    const hold = c.holdKind ? Math.min(1, c.holdT / c.holdNeed) : 0;
    $('#hold').style.display = hold > 0 ? 'block' : 'none';
    $('#hold i').style.width = (hold * 100) + '%';
    $('#cross').style.opacity = c.reloadT > 0 || c.switchT > 0 ? 0.3 : 1;
  }
}
