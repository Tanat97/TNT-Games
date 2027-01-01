// OILROT: Absheron — boot, menus and main loop.
import * as THREE from 'three';
import { Timer } from 'three/addons/misc/Timer.js';
import { World } from './world.js?v=3';
import { Session } from './net.js?v=3';
import { Client } from './client.js?v=3';
import { Audio } from './audio.js?v=3';
import { UI } from './ui.js?v=3';

const bridge = window.oilrot || null;
const DEF = { quality: 'high', sens: 1, volume: 0.8, lang: 'az', name: 'Player', lastIp: '' };
const settings = Object.assign({}, DEF, JSON.parse(localStorage.getItem('oilrot.settings') || '{}'));
const save = () => localStorage.setItem('oilrot.settings', JSON.stringify(settings));
const info = bridge ? await bridge.info() : { ips: [], steam: { ok: false } };
const params = new URLSearchParams(location.search);
const autotest = params.get('autotest') || info.autotest;
if (info.quality) settings.quality = info.quality;
if (info.steam && info.steam.ok && settings.name === 'Player' && info.steam.name) settings.name = info.steam.name;
if (info.web && info.nick) settings.name = info.nick;

const ui = new UI(settings);
ui.web = !!info.web;
const audio = new Audio(); audio.setVolume(settings.volume);
const world = new World(document.getElementById('c'), settings.quality);
let session = null, client = null, playing = false;
const clickToPlay = document.getElementById('clicktoplay');

await world.load((p, k) => ui.loading(p, k));
world.camera.position.set(-98, 3, 10); world.camera.lookAt(-80, 2, -8);

// --------- flow ---------
function showLobby() {
  const players = session.sim ? session.sim.lobbyInfo() : (session.lastLobby || []);
  ui.isHost = session.mode !== 'client';
  ui.lobby({ players, isHost: ui.isHost, mode: session.kind, ips: info.ips, myId: session.localId, code: info.web && bridge.code ? bridge.code() : '' });
}
async function newSession(mode, kind) {
  if (session) { await session.close(); }
  teardownGame();
  session = new Session(mode, { name: settings.name, char: 0 });
  session.kind = kind;
  session.on((m) => {
    if (m.t === 'lobby') { session.lastLobby = m.players; if (m.note) ui.message(m.note.joined ? `${m.note.joined} ${ui.t('joined')}` : `${m.note.left} ${ui.t('left')}`, 3); if (!playing) showLobby(); }
    if (m.t === 'welcome' && m.state === 'lobby') showLobby();
    if (m.t === 'start') beginGame();
    if (m.t === 'full') { ui.menu(); ui.status('Full'); }
    if (m.t === 'disconnected') { ui.message('Disconnected', 4); toMenu(); }
  });
  return session;
}
function beginGame() {
  if (playing) return;
  ui.hideEnd();
  client = new Client(world, session, audio, ui, settings);
  // the 'start' message that triggered this was already dispatched before client subscribed: replay essentials
  const me = (session.sim ? session.sim.lobbyInfo() : session.lastLobby || []).find(p => p.id === session.localId);
  if (me) client.me.char = me.char;
  playing = true;
  ui.show('hud');
  if (!autotest) { clickToPlay.style.display = 'block'; }
}
function teardownGame() {
  if (client) { client.dispose(); client = null; }
  playing = false;
  for (const w of Object.values(world.fpWeapons || {})) w.visible = false;
}
async function toMenu() {
  document.exitPointerLock?.();
  ui.showPause(false); ui.hideEnd();
  if (session) { await session.close(); session = null; }
  teardownGame();
  ui.menu();
}
clickToPlay.onclick = () => { clickToPlay.style.display = 'none'; client && client.lock(); };
document.getElementById('c').addEventListener('click', () => { if (playing && client && !client.locked && !client.ended && !document.getElementById('pause').classList.contains('on')) { clickToPlay.style.display = 'none'; client.lock(); } });

ui.on('click', () => audio.unlock());
ui.on('solo', async () => { await newSession('solo', 'solo'); showLobby(); });
ui.on('hostLan', async () => {
  await newSession('host', 'lan'); ui.status('...');
  const r = await session.startHosting('lan'); if (!r.ok) { ui.hostMenu(); ui.status(r.error); return; }
  showLobby();
});
ui.on('hostSteam', async () => {
  await newSession('host', 'steam'); ui.status('...');
  const r = await session.startHosting('steam'); if (!r.ok) { ui.hostMenu(); ui.status(ui.t('noSteam') + ' ' + (r.error || '')); return; }
  showLobby(); bridge.steamInvite();
});
ui.on('invite', () => bridge && bridge.steamInvite());
ui.on('copyLink', () => {
  const k = bridge && bridge.code ? bridge.code() : ''; if (!k) return;
  let u = location.href.split('#')[0].split('?')[0] + '?otaq=' + k;
  try { if (window.parent !== window) u = window.parent.location.href.split('#')[0].split('?')[0] + '#/oyna/oilrot/' + encodeURIComponent('?otaq=' + k); } catch (e) { /* standalone */ }
  try { navigator.clipboard.writeText(u).then(() => ui.message(ui.t('linkCopied'), 2), () => ui.message(k, 4)); } catch (e) { ui.message(k, 4); }
});
ui.on('joinIp', async (ip) => {
  if (!ip) return;
  await newSession('client', 'lan'); ui.status(ui.t('connecting'));
  const r = await session.join('lan', ip); if (!r.ok) { ui.joinMenu(); ui.status(r.error); }
});
if (bridge) bridge.on('steam:invited', async (lobbyId) => {
  await toMenu(); await newSession('client', 'steam'); ui.status(ui.t('connecting'));
  const r = await session.join('steam', lobbyId); if (!r.ok) { ui.joinMenu(); ui.status(r.error); }
});
ui.on('pickChar', (i) => { if (session.sim && session.sim.state === 'lobby') { const p = session.sim.players.get(session.localId); if (!session.sim.lobbyInfo().some(x => x.char === i && x.id !== session.localId)) p.char = i; session.hostSend(null, { t: 'lobby', players: session.sim.lobbyInfo() }); showLobby(); } else session.send({ t: 'char', c: i }); });
ui.on('start', () => { audio.unlock(); session.startGame(); });
ui.on('leave', () => toMenu());
ui.on('resume', () => { ui.showPause(false); client && client.lock(); });
ui.on('restart', async () => {
  if (!session || session.mode === 'client') return;
  const humans = session.sim.humanPlayers().map(p => ({ id: p.id, name: p.name, char: p.char }));
  const s = session; const { HostSim } = await import('./sim.js?v=3');
  s.sim = new HostSim((to, msg) => s.hostSend(to, msg));
  for (const h of humans) s.sim.addPlayer(h.id, h.name, true, h.char);
  teardownGame(); ui.showPause(false); ui.hideEnd();
  s.startGame();
});
ui.on('toMenu', () => toMenu());
ui.on('quit', () => { if (bridge) bridge.quit(); else window.close(); });
ui.on('saveSettings', () => { save(); audio.setVolume(settings.volume); });

// rAF stops in a hidden tab: a host must keep simulating for the others, so step it from a timer then
let hiddenTick = 0, hiddenLast = 0;
document.addEventListener('visibilitychange', () => {
  clearInterval(hiddenTick); hiddenTick = 0;
  if (document.hidden) { hiddenLast = performance.now(); hiddenTick = setInterval(() => { const n = performance.now(); let dt = Math.min(1.5, (n - hiddenLast) / 1000); hiddenLast = n; if (session && session.mode !== 'client') while (dt > 0) { session.update(Math.min(0.05, dt)); dt -= 0.05; } }, 50); }
});
window.__game = { get client() { return client; }, get session() { return session; }, ui };
// --------- loop ---------
const timer = new Timer();
let fpsAcc = 0, fpsN = 0; window.__fps = 0;
const menuCam = { t: 0 };
world.renderer.setAnimationLoop(() => {
  timer.update();
  const dt = Math.min(0.1, Math.max(0, timer.getDelta()));
  fpsAcc += dt; fpsN++; if (fpsAcc > 1) { window.__fps = Math.round(fpsN / fpsAcc); fpsAcc = 0; fpsN = 0; }
  if (session) session.update(dt);
  if (playing && client) client.update(dt);
  else { // menu flyover
    menuCam.t += dt * 0.04;
    world.camera.position.set(-95 + Math.sin(menuCam.t) * 20, 4 + Math.sin(menuCam.t * 0.7), 6 + Math.cos(menuCam.t) * 6);
    world.camera.lookAt(-70, 3, -6); world.camera.updateMatrixWorld();
  }
  world.update(dt, world.camera.position, playing && client ? client.lv : null);
  world.render();
});

if (autotest === 'menu') { ui.menu(); setTimeout(async () => { await bridge.screenshot('/home/user/oilrot/preview/m1_menu.png'); await newSession('solo', 'solo'); showLobby(); setTimeout(async () => { await bridge.screenshot('/home/user/oilrot/preview/m2_lobby.png'); bridge.quit(); }, 1500); }, 6000); }
else if (autotest === 'host' || autotest === 'join') { const { runNetTest } = await import('./autotest.js?v=3'); runNetTest({ ui, newSession, getClient: () => client, getSession: () => session, bridge, mode: autotest }); }
else if (autotest) { const { runAutotest } = await import('./autotest.js?v=3'); runAutotest({ world, ui, audio, settings, newSession, getClient: () => client, getSession: () => session, bridge, mode: autotest }); }
else {
  ui.menu();
  if (info.web) {
    if (matchMedia('(pointer: coarse)').matches && !matchMedia('(pointer: fine)').matches) ui.status(ui.t('touchNote'));
    const q = (new URLSearchParams(location.search).get('otaq') || decodeURIComponent(location.hash.slice(1)) || '').replace(/^#/, '').toUpperCase();
    if (/^[A-Z0-9]{5}$/.test(q)) { await newSession('client', 'lan'); ui.status(ui.t('connecting')); const r = await session.join('lan', q); if (!r.ok) { ui.joinMenu(); ui.status(r.error); } }
  }
  if (info.connectLobby && bridge) { await newSession('client', 'steam'); ui.status(ui.t('connecting')); const r = await session.join('steam', info.connectLobby); if (!r.ok) { ui.joinMenu(); ui.status(r.error); } }
}
